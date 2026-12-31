import type { AccountEnv } from './auth';

export const capacity = 512 * 1024 * 1024;
export const audioLimit = 96 * 1024 * 1024;
export const dailyLimit = 50;
export const shareLimit = 20;
const day = 86_400_000;
const parts = ['source', 'performance', 'audio', 'notation'];

type Library = { db: D1Database; bucket: R2Bucket; owner: string };

export type LegacyRow = { id: string; ready: number; audio_sha256: string | null };

export function legacyQuery(db: D1Database, owner: string) {
  return db
    .prepare(
      'SELECT id,ready,audio_sha256 FROM saved_scores WHERE user_id=? AND stored_bytes IS NULL LIMIT 9',
    )
    .bind(owner);
}

// Only the pre-quota library has null sizes. Limit the number of subrequests
// per invocation and never silently drop old objects from the accounting.
export async function measureLegacy({ db, bucket, owner }: Library, prefetched?: LegacyRow[]) {
  const rows = prefetched ?? (await legacyQuery(db, owner).all<LegacyRow>()).results;
  const batchRows = rows.slice(0, 8);
  if (batchRows.length) {
    const updates = await Promise.all(
      batchRows.map(async (row) => {
        const files = await Promise.all(
          parts.map((key) => bucket.head(owner + '/' + row.id + '/' + key)),
        );
        const [source, midi, audio, notation] = files.map((file) => file?.size ?? 0);
        const size = source + midi + (row.audio_sha256 && row.ready !== 1 ? audioLimit : audio);
        return db
          .prepare(
            'UPDATE saved_scores SET stored_bytes=?,notation_bytes=? WHERE id=? AND user_id=? AND stored_bytes IS NULL AND ready=?',
          )
          .bind(size, notation, row.id, owner, row.ready);
      }),
    );
    await db.batch(updates);
  }
  return rows.length <= 8;
}

export async function usage(db: D1Database, owner: string) {
  const row = await db
    .prepare(`SELECT
    COALESCE(SUM(stored_bytes+notation_bytes),0) AS used,
    COUNT(share_id) AS shared,
    COALESCE((SELECT saves FROM library_saves WHERE owner=?1 AND day=?2),0) AS today,
    (SELECT requested_at FROM account_closures WHERE owner=?1) AS closing,
    (SELECT processing FROM account_closures WHERE owner=?1) AS processing
    FROM saved_scores WHERE user_id=?1`)
    .bind(owner, Math.floor(Date.now() / day))
    .first();
  return { ...row, capacity, dailyLimit, shareLimit };
}

export async function reserve(
  db: D1Database,
  owner: string,
  file: {
    id: string;
    title: string;
    filename: string;
    midi: boolean;
    hash: string | null;
    label: string | null;
    size: number;
    notation: number;
  },
) {
  const now = Date.now();
  // The checks and insert share one SQLite statement, including across tabs.
  const [, selected] = await db.batch([
    db
      .prepare(`INSERT OR IGNORE INTO saved_scores
      (id,user_id,title,filename,has_performance,created_at,audio_sha256,take_label,stored_bytes,notation_bytes)
      SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10 WHERE
        NOT EXISTS(SELECT 1 FROM account_closures WHERE owner=?2)
        AND COALESCE((SELECT saves FROM library_saves WHERE owner=?2 AND day=?11),0) < ?12
        AND (SELECT COALESCE(SUM(stored_bytes+notation_bytes),0) FROM saved_scores WHERE user_id=?2)+?9+?10 <= ?13`)
      .bind(
        file.id,
        owner,
        file.title,
        file.filename,
        Number(file.midi),
        now,
        file.hash,
        file.label,
        file.size,
        file.notation,
        Math.floor(now / day),
        dailyLimit,
        capacity,
      ),
    db
      .prepare('SELECT ready,created_at FROM saved_scores WHERE id=? AND user_id=?')
      .bind(file.id, owner),
  ]);
  return (selected.results[0] as { ready: number; created_at: number } | undefined) ?? null;
}

// Retire the public link and hide the entry before removing any objects.
// Leave the tombstone on failure so a retry can finish the same deletion.
export async function removeCloudItem(
  { db, bucket, owner }: Library,
  id: string,
  staleBefore?: number,
) {
  const retired = await db
    .prepare(`UPDATE saved_scores SET ready=-2, share_id=NULL
    WHERE id=? AND user_id=? AND (ready=-2 OR (? IS NULL AND ready=1) OR (ready IN (0,-1) AND created_at<?))
    RETURNING created_at`)
    .bind(id, owner, staleBefore ?? null, staleBefore ?? null)
    .first<{ created_at: number }>();
  if (!retired) return false;
  await bucket.delete(parts.map((key) => owner + '/' + id + '/' + key));
  await db
    .prepare('DELETE FROM saved_scores WHERE id=? AND user_id=? AND ready=-2 AND created_at=?')
    .bind(id, owner, retired.created_at)
    .run();
  return true;
}

export async function maintainLibrary(env: AccountEnv) {
  const db = env.DB,
    bucket = env.PRIVATE_SCORES;
  if (!db || !bucket) return;
  const cutoff = Date.now() - day;
  const { results } = await db
    .prepare(`SELECT user_id,id FROM saved_scores WHERE ready<>1
    AND (ready=-2 OR (ready IN (0,-1) AND created_at<?)) ORDER BY created_at LIMIT 12`)
    .bind(cutoff)
    .all<{ user_id: string; id: string }>();
  for (const row of results)
    await removeCloudItem({ db, bucket, owner: row.user_id }, row.id, cutoff);
  await db
    .prepare('DELETE FROM library_saves WHERE day < ?')
    .bind(Math.floor(Date.now() / day))
    .run();
  const pending = await db
    .prepare('SELECT COUNT(*) AS total FROM account_closures')
    .first<number>('total');
  if (pending) console.warn('Account closure requests awaiting review', pending);
}
