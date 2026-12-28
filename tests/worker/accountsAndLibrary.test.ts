import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { accountApi } from '../../worker/accounts';
import type { AccountEnv } from '../../worker/auth';
import { capacity, dailyLimit, maintainLibrary, shareLimit } from '../../worker/library';
import { sharedPerformance } from '../../worker/sharedPerformance';
import {
  createAccountD1,
  createClerkTokenFactory,
  createMemoryR2,
  type ClerkTestTokens,
} from '../helpers/cloudflare';
import { makeMinimalMidi, makeMinimalMp3 } from '../helpers/musicFixtures';

const APP_ORIGIN = 'https://opuslin.uk';

function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

async function buildMultipartRequest(
  url: string,
  form: FormData,
  headers: Record<string, string> = {},
): Promise<Request> {
  // Serialize FormData first so Content-Length is accurately set just like a real browser upload.
  const temp = new Request(url, { method: 'POST', body: form });
  const contentType = temp.headers.get('content-type')!;
  const body = new Uint8Array(await temp.arrayBuffer());
  return new Request(url, {
    method: 'POST',
    headers: {
      Origin: APP_ORIGIN,
      'Sec-Fetch-Site': 'same-origin',
      'Content-Type': contentType,
      'Content-Length': String(body.byteLength),
      ...headers,
    },
    body,
  });
}

describe('worker/accounts, library & sharedPerformance (SQLite D1 + R2 integration)', () => {
  let db: ReturnType<typeof createAccountD1>;
  let bucket: ReturnType<typeof createMemoryR2>;
  let clerk: ClerkTestTokens;
  let env: AccountEnv;
  let ownerToken: string;
  let otherToken: string;

  beforeEach(async () => {
    db = createAccountD1();
    bucket = createMemoryR2();
    clerk = await createClerkTokenFactory('clerk.opuslin.test', APP_ORIGIN);
    env = {
      DB: db,
      PRIVATE_SCORES: bucket,
      APP_ORIGIN,
      CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
      CLERK_JWT_KEY: clerk.jwtKey,
    };
    ownerToken = await clerk.sign({ sub: 'user_owner01' });
    otherToken = await clerk.sign({ sub: 'user_other02' });
  });

  it('exposes Clerk publishableKey on primary origin but disables accounts on backup origin m.opuslin.uk', async () => {
    const primary = await accountApi(new Request(`${APP_ORIGIN}/api/account/options`), env);
    expect(primary.status).toBe(200);
    expect(primary.headers.get('cache-control')).toContain('public');
    expect(primary.headers.get('cache-control')).toContain('max-age=60');
    expect(primary.headers.get('cache-control')).toContain('s-maxage=300');
    expect(await primary.json()).toEqual({ publishableKey: clerk.publishableKey });

    const backup = await accountApi(new Request('https://m.opuslin.uk/api/account/options'), env);
    expect(backup.status).toBe(200);
    expect(backup.headers.get('cache-control')).toContain('public');
    expect(await backup.json()).toEqual({ publishableKey: null });

    const backupLibrary = await accountApi(
      new Request('https://m.opuslin.uk/api/library', { headers: { Authorization: `Bearer ${ownerToken}` } }),
      env,
    );
    expect(backupLibrary.status).toBe(503);
    expect(backupLibrary.headers.get('cache-control')).toBe('private, no-store');
  });

  it('blocks cross-site fetches, foreign origins on writes, and unauthenticated requests', async () => {
    const crossSite = await accountApi(
      new Request(`${APP_ORIGIN}/api/library`, {
        headers: { 'Sec-Fetch-Site': 'cross-site', Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(crossSite.status).toBe(403);

    const wrongOriginPost = await accountApi(
      new Request(`${APP_ORIGIN}/api/library`, {
        method: 'POST',
        headers: { Origin: 'https://attacker.example', Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(wrongOriginPost.status).toBe(403);

    const unauth = await accountApi(new Request(`${APP_ORIGIN}/api/library`), env);
    expect(unauth.status).toBe(401);
  });

  it('saves, deduplicates, reads, isolates across users, and deletes private scores with MIDI takes', async () => {
    const lySource = '\\version "2.24.0"\n\\score { { c4 d e f } }';
    const midiBytes = makeMinimalMidi([{ pitch: 60 }, { pitch: 64 }]);
    const makeForm = () => {
      const form = new FormData();
      form.set('title', 'Nocturne Op. 9 No. 2');
      form.set('source', new File([lySource], 'nocturne.ly'));
      form.set('performance', new File([midiBytes], 'take.mid'));
      return form;
    };

    const created = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, makeForm(), {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(created.status).toBe(201);
    const { id, ready } = (await created.json()) as { id: string; ready: boolean };
    expect(id).toMatch(/^[a-f0-9]{64}$/);
    expect(ready).toBe(true);

    // Idempotent retry returns 200 with the same ID
    const retry = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, makeForm(), {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual({ id, ready: true });

    // Owner sees item and can download source & performance
    const ownerList = await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library`, { headers: { Authorization: `Bearer ${ownerToken}` } }),
        env,
      )
    ).json();
    expect(ownerList).toHaveLength(1);

    const downloadedSource = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/source`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(downloadedSource.status).toBe(200);
    expect(await downloadedSource.text()).toBe(lySource);

    // Other user cannot see or read owner's private files (IDOR protection)
    const otherList = await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library`, { headers: { Authorization: `Bearer ${otherToken}` } }),
        env,
      )
    ).json();
    expect(otherList).toEqual([]);

    const stolen = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/source`, {
        headers: { Authorization: `Bearer ${otherToken}` },
      }),
      env,
    );
    expect(stolen.status).toBe(404);

    // Usage reflects stored bytes and SQLite trigger-recorded daily save count
    const stats = (await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library/usage`, {
          headers: { Authorization: `Bearer ${ownerToken}` },
        }),
        env,
      )
    ).json()) as { used: number; today: number; shared: number };
    expect(stats.used).toBe(lySource.length + midiBytes.byteLength);
    expect(stats.today).toBe(1);
    expect(stats.shared).toBe(0);

    // Owner deletes item -> DB row & R2 objects removed
    const removed = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}`, {
        method: 'DELETE',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(removed.status).toBe(204);
    expect(bucket.store.size).toBe(0);
  });

  it('enforces two-phase MP3 upload integrity, byte-range streaming, XSS escaping, and share revocation/rotation', async () => {
    const mp3 = makeMinimalMp3(32);
    const mp3Sha = sha256Hex(mp3);
    const form = new FormData();
    form.set('title', '<script>alert("xss")</script> Étude');
    form.set('source', new File(['\\score { { c4 } }'], 'etude.ly'));
    form.set('performance', new File([makeMinimalMidi()], 'take.mid'));
    form.set('audio_sha256', mp3Sha);
    form.set('take_label', 'Live <Take> "1"');

    const initResp = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, form, {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(initResp.status).toBe(201);
    const { id, ready } = (await initResp.json()) as { id: string; ready: boolean };
    expect(ready).toBe(false);

    // Incomplete recording cannot be published yet
    const prematureShare = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/share`, {
        method: 'POST',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(prematureShare.status).toBe(404);

    // Wrong Content-Type rejected with 415
    const wrongMime = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/audio`, {
        method: 'PUT',
        headers: {
          Origin: APP_ORIGIN,
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'audio/wav',
          'Content-Length': String(mp3.byteLength),
        },
        body: mp3,
      }),
      env,
    );
    expect(wrongMime.status).toBe(415);

    // Upload valid MP3 -> completes entry
    const uploadResp = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/audio`, {
        method: 'PUT',
        headers: {
          Origin: APP_ORIGIN,
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'audio/mpeg',
          'Content-Length': String(mp3.byteLength),
        },
        body: mp3,
      }),
      env,
    );
    expect(uploadResp.status).toBe(200);
    expect(await uploadResp.json()).toEqual({ id, ready: true });

    // Publish share link
    const published = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/share`, {
        method: 'POST',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(published.status).toBe(200);
    const { share_id } = (await published.json()) as { share_id: string };
    expect(share_id).toMatch(/^[a-f0-9]{32}$/);

    // Public share page escapes HTML, sets strict CSP/noindex/no-referrer headers
    const sharePage = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${share_id}`, { headers: { 'Accept-Language': 'en-US' } }),
      env,
    );
    expect(sharePage.status).toBe(200);
    expect(sharePage.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(sharePage.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(sharePage.headers.get('X-Frame-Options')).toBe('DENY');
    const html = await sharePage.text();
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');

    // Recording share keeps MIDI private (404) while serving MP3 with Range support (206 & 416)
    expect(
      (await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}/performance`), env)).status,
    ).toBe(404);

    const rangeResp = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${share_id}/audio`, { headers: { Range: 'bytes=4-9' } }),
      env,
    );
    expect(rangeResp.status).toBe(206);
    expect(rangeResp.headers.get('Content-Range')).toBe('bytes 4-9/32');
    expect(new Uint8Array(await rangeResp.arrayBuffer())).toEqual(mp3.slice(4, 10));

    const badRange = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${share_id}/audio`, { headers: { Range: 'bytes=999-1000' } }),
      env,
    );
    expect(badRange.status).toBe(416);

    // Revoke share -> public audio immediately returns 404, re-publish rotates share_id
    await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/share`, {
        method: 'DELETE',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect((await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}/audio`), env)).status).toBe(404);

    const rotated = (await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library/${id}/share`, {
          method: 'POST',
          headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
        }),
        env,
      )
    ).json()) as { share_id: string };
    expect(rotated.share_id).not.toBe(share_id);
  });

  it('supports MIDI-only shares redirecting to /studio/:id and one-time notation attachment', async () => {
    const midiBytes = makeMinimalMidi([{ pitch: 67 }]);
    const form = new FormData();
    form.set('title', 'MIDI Study');
    form.set('performance', new File([midiBytes], 'study.mid'));

    const saved = (await (
      await accountApi(
        await buildMultipartRequest(`${APP_ORIGIN}/api/library`, form, {
          Authorization: `Bearer ${ownerToken}`,
        }),
        env,
      )
    ).json()) as { id: string };

    // Attach gzipped notation once
    const gz = new Uint8Array([31, 139, 8, 0, 1, 2, 3, 4]);
    const attach = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${saved.id}/notation`, {
        method: 'PUT',
        headers: {
          Origin: APP_ORIGIN,
          Authorization: `Bearer ${ownerToken}`,
          'Content-Length': String(gz.byteLength),
        },
        body: gz,
      }),
      env,
    );
    expect(attach.status).toBe(200);

    // Publish MIDI share -> /p/:shareId redirects to /studio/:shareId
    const { share_id } = (await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library/${saved.id}/share`, {
          method: 'POST',
          headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
        }),
        env,
      )
    ).json()) as { share_id: string };

    const redirect = await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}`), env);
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get('Location')).toBe(`/studio/${share_id}`);

    const publicMidi = await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}/performance`), env);
    expect(publicMidi.status).toBe(200);
    expect(publicMidi.headers.get('Content-Type')).toBe('audio/midi');
    expect(new Uint8Array(await publicMidi.arrayBuffer())).toEqual(midiBytes);

    const publicNotation = await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}/notation`), env);
    expect(publicNotation.status).toBe(200);
    expect(new Uint8Array(await publicNotation.arrayBuffer())).toEqual(gz);
  });

  it('enforces daily save limit, share limit, account closure lock, and scheduled maintenance cleanup', async () => {
    const today = Math.floor(Date.now() / 86_400_000);
    // Exhaust daily save limit (50) for owner
    db.rawDb
      .prepare('INSERT INTO library_saves(owner, day, saves) VALUES (?, ?, ?)')
      .run('user_owner01', today, dailyLimit);

    const form = new FormData();
    form.set('title', 'Over Daily Quota');
    form.set('performance', new File([makeMinimalMidi()], 'over.mid'));
    const blocked = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, form, {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(blocked.status).toBe(409);
    expect(await blocked.json()).toEqual({ code: 'library_limit' });

    // Seed 20 shared scores + 1 unshared score -> 21st share hits share_limit
    for (let i = 0; i < shareLimit + 1; i++) {
      const id = i.toString(16).padStart(64, '0');
      const share = i < shareLimit ? i.toString(16).padStart(32, 'a') : null;
      db.rawDb
        .prepare(
          'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes,share_id) VALUES (?,?,?,?,1,?,1,100,?)',
        )
        .run(id, 'user_owner01', `Track ${i}`, '', Date.now(), share);
    }
    const lastId = shareLimit.toString(16).padStart(64, '0');
    const overShare = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${lastId}/share`, {
        method: 'POST',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(overShare.status).toBe(409);
    expect(await overShare.json()).toEqual({ code: 'share_limit' });

    // Request account closure -> revokes all shares and blocks writes
    const closeResp = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/closure`, {
        method: 'POST',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(closeResp.status).toBe(202);
    const remainingShares = await db
      .prepare('SELECT COUNT(share_id) AS n FROM saved_scores WHERE user_id=?')
      .bind('user_owner01')
      .first<number>('n');
    expect(remainingShares).toBe(0);

    // Cancel closure while processing = 0
    const cancelResp = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/closure`, {
        method: 'DELETE',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(cancelResp.status).toBe(204);

    // Seed a stale incomplete upload (> 25h old) + an old library_saves row -> cron cleans both
    const staleId = 'f'.repeat(64);
    await bucket.put(`user_owner01/${staleId}/source`, 'stale');
    db.rawDb
      .prepare(
        'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes) VALUES (?,?,?,?,0,?,-1,100)',
      )
      .run(staleId, 'user_owner01', 'Stale', 'stale.ly', Date.now() - 90_000_000);
    db.rawDb
      .prepare('INSERT INTO library_saves(owner, day, saves) VALUES (?, ?, 3)')
      .run('user_old', today - 2);

    await maintainLibrary(env);

    expect(
      await db.prepare('SELECT id FROM saved_scores WHERE id=?').bind(staleId).first(),
    ).toBeNull();
    expect(await bucket.head(`user_owner01/${staleId}/source`)).toBeNull();
    expect(
      await db.prepare('SELECT * FROM library_saves WHERE owner=?').bind('user_old').first(),
    ).toBeNull();
  });

  it('uses at most 3 D1 round-trips and 1 parallel R2 upload wave on a 3-file POST /api/library save', async () => {
    let d1RoundTrips = 0;
    const batchSizes: number[] = [];
    const rawStmtMap = new WeakMap<D1PreparedStatement, D1PreparedStatement>();

    const wrapStmt = (orig: D1PreparedStatement): D1PreparedStatement => {
      const wrapped: D1PreparedStatement = {
        bind(...values: unknown[]) {
          return wrapStmt(orig.bind(...values));
        },
        first<T = Record<string, unknown>>(colName?: string) {
          d1RoundTrips++;
          return colName !== undefined ? orig.first<T>(colName) : orig.first<T>();
        },
        run<T = Record<string, unknown>>() {
          d1RoundTrips++;
          return orig.run<T>();
        },
        all<T = Record<string, unknown>>() {
          d1RoundTrips++;
          return orig.all<T>();
        },
        raw<T = unknown[]>(options?: { columnNames?: boolean }) {
          d1RoundTrips++;
          return options?.columnNames ? orig.raw<T>({ columnNames: true }) : orig.raw<T>();
        },
      } as D1PreparedStatement;
      rawStmtMap.set(wrapped, orig);
      return wrapped;
    };

    const instrumentedDb: D1Database = {
      prepare(query: string) {
        return wrapStmt(db.prepare(query));
      },
      batch<T = unknown>(statements: D1PreparedStatement[]) {
        d1RoundTrips++;
        batchSizes.push(statements.length);
        return db.batch<T>(statements.map((s) => rawStmtMap.get(s) ?? s));
      },
      exec(query: string) {
        d1RoundTrips++;
        return db.exec(query);
      },
      dump: () => db.dump(),
      withSession: () => db.withSession(),
    };

    let activePuts = 0;
    let maxConcurrentPuts = 0;
    let putWaves = 0;
    let totalPuts = 0;

    const instrumentedBucket = {
      ...bucket,
      async put(
        key: string,
        value: ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob,
        options?: R2PutOptions,
      ) {
        if (activePuts === 0) putWaves++;
        activePuts++;
        totalPuts++;
        maxConcurrentPuts = Math.max(maxConcurrentPuts, activePuts);
        try {
          await new Promise((r) => setTimeout(r, 15));
          return await bucket.put(key, value, options);
        } finally {
          activePuts--;
        }
      },
    } as unknown as R2Bucket;

    const instrumentedEnv: AccountEnv = {
      ...env,
      DB: instrumentedDb,
      PRIVATE_SCORES: instrumentedBucket,
    };

    const lySource = '\\version "2.24.0"\n\\score { { c4 d e f } }';
    const midiBytes = makeMinimalMidi([{ pitch: 60 }, { pitch: 64 }]);
    const notationGz = new Uint8Array([31, 139, 8, 0, 9, 8, 7, 6]);
    const form = new FormData();
    form.set('title', 'Parallel Save Prelude');
    form.set('source', new File([lySource], 'prelude.ly'));
    form.set('performance', new File([midiBytes], 'prelude.mid'));
    form.set('notation', new File([notationGz], 'notation.gz'));

    const res = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, form, {
        Authorization: `Bearer ${ownerToken}`,
      }),
      instrumentedEnv,
    );
    expect(res.status).toBe(201);
    const { id, ready } = (await res.json()) as { id: string; ready: boolean };
    expect(ready).toBe(true);

    // 1: coalesced write guard batch (account_closures + legacy lookup)
    // 2: reserve() batch (INSERT OR IGNORE + SELECT ready, created_at)
    // 3: final UPDATE saved_scores SET ready=1
    expect(d1RoundTrips).toBeLessThanOrEqual(3);
    expect(batchSizes).toEqual([2, 2]);
    expect(totalPuts).toBe(3);
    expect(putWaves).toBe(1);
    expect(maxConcurrentPuts).toBe(3);

    // Verify all 3 objects were written and are retrievable
    expect(await (await bucket.get(`user_owner01/${id}/source`))?.text()).toBe(lySource);
    expect(new Uint8Array(await (await bucket.get(`user_owner01/${id}/performance`))!.arrayBuffer())).toEqual(midiBytes);
    expect(new Uint8Array(await (await bucket.get(`user_owner01/${id}/notation`))!.arrayBuffer())).toEqual(notationGz);
  });

  it('uses the partial index on stored_bytes IS NULL for measureLegacy() query plan', () => {
    // Seed non-legacy and legacy rows so SQLite evaluates the partial index realistically
    for (let i = 0; i < 20; i++) {
      const id = i.toString(16).padStart(64, 'b');
      db.rawDb
        .prepare(
          'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes) VALUES (?,?,?,?,0,?,1,?)',
        )
        .run(id, 'user_owner01', `Row ${i}`, 'row.ly', Date.now() - i * 1000, i === 0 ? null : 512);
    }

    const plan = db.rawDb
      .prepare(
        'EXPLAIN QUERY PLAN SELECT id,ready,audio_sha256 FROM saved_scores WHERE user_id=? AND stored_bytes IS NULL LIMIT 9',
      )
      .all('user_owner01') as Array<{ detail: string }>;

    const details = plan.map((row) => row.detail).join('\n');
    expect(details).toMatch(/USING INDEX library_legacy_bytes/i);
    expect(details).not.toMatch(/SCAN saved_scores/i);
  });

  it('parallelizes measureLegacy() R2 head checks, batches UPDATEs, and preserves the 8-row cap', async () => {
    // Seed 9 legacy rows with stored_bytes IS NULL
    for (let i = 0; i < 9; i++) {
      const id = i.toString(16).padStart(64, 'c');
      await bucket.put(`user_owner01/${id}/source`, new Uint8Array(100 + i));
      db.rawDb
        .prepare(
          'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes) VALUES (?,?,?,?,0,?,1,NULL)',
        )
        .run(id, 'user_owner01', `Legacy ${i}`, 'legacy.ly', Date.now() - i * 1000);
    }

    let activeHeads = 0;
    let maxConcurrentHeads = 0;
    const batchSizes: number[] = [];

    const instrumentedDb: D1Database = {
      prepare: (q: string) => db.prepare(q),
      batch<T = unknown>(stmts: D1PreparedStatement[]) {
        batchSizes.push(stmts.length);
        return db.batch<T>(stmts);
      },
      exec: (q: string) => db.exec(q),
      dump: () => db.dump(),
      withSession: () => db.withSession(),
    };

    const instrumentedBucket = {
      ...bucket,
      async head(key: string) {
        activeHeads++;
        maxConcurrentHeads = Math.max(maxConcurrentHeads, activeHeads);
        try {
          await new Promise((r) => setTimeout(r, 10));
          return await bucket.head(key);
        } finally {
          activeHeads--;
        }
      },
    } as unknown as R2Bucket;

    const instrumentedEnv: AccountEnv = {
      ...env,
      DB: instrumentedDb,
      PRIVATE_SCORES: instrumentedBucket,
    };

    // First usage call hits 9 legacy rows -> measures 8 in parallel + 1 batched UPDATE, returns 503 unavailable
    const first = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/usage`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      instrumentedEnv,
    );
    expect(first.status).toBe(503);
    expect(await first.json()).toEqual({ code: 'unavailable' });
    expect(maxConcurrentHeads).toBe(32); // 8 rows * 4 parts in parallel
    expect(batchSizes).toEqual([8]);

    // Second usage call measures the remaining 9th row and succeeds with exact total
    const second = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/usage`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      instrumentedEnv,
    );
    expect(second.status).toBe(200);
    const stats = (await second.json()) as { used: number };
    const expectedTotal = Array.from({ length: 9 }, (_, i) => 100 + i).reduce((a, b) => a + b, 0);
    expect(stats.used).toBe(expectedTotal);
    expect(batchSizes).toEqual([8, 1]);
  });

  it('keeps row hidden (ready=0) if any parallel R2 upload fails and enforces 512 MiB capacity', async () => {
    let failNotation = true;
    const flakyBucket = {
      ...bucket,
      async put(
        key: string,
        value: ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob,
        options?: R2PutOptions,
      ) {
        if (failNotation && key.endsWith('/notation')) {
          throw new Error('Simulated R2 notation failure');
        }
        return bucket.put(key, value, options);
      },
    } as unknown as R2Bucket;

    const flakyEnv: AccountEnv = { ...env, PRIVATE_SCORES: flakyBucket };
    const makeForm = () => {
      const form = new FormData();
      form.set('title', 'Flaky Upload');
      form.set('source', new File(['\\score { { c4 } }'], 'flaky.ly'));
      form.set('performance', new File([makeMinimalMidi()], 'flaky.mid'));
      form.set('notation', new File([new Uint8Array([31, 139, 8, 0])], 'flaky.gz'));
      return form;
    };

    await expect(
      accountApi(
        await buildMultipartRequest(`${APP_ORIGIN}/api/library`, makeForm(), {
          Authorization: `Bearer ${ownerToken}`,
        }),
        flakyEnv,
      ),
    ).rejects.toThrow('Simulated R2 notation failure');

    // Incomplete row stays hidden from GET /api/library
    const hiddenList = await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library`, { headers: { Authorization: `Bearer ${ownerToken}` } }),
        flakyEnv,
      )
    ).json();
    expect(hiddenList).toEqual([]);

    // Retry succeeds once R2 recovers
    failNotation = false;
    const retryRes = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, makeForm(), {
        Authorization: `Bearer ${ownerToken}`,
      }),
      flakyEnv,
    );
    expect(retryRes.status).toBe(201);

    // 512 MiB capacity limit still enforced atomically inside batched reserve()
    db.rawDb
      .prepare(
        'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes) VALUES (?,?,?,?,0,?,1,?)',
      )
      .run('d'.repeat(64), 'user_owner01', 'Huge Existing', 'huge.ly', Date.now(), capacity);

    const overCapForm = new FormData();
    overCapForm.set('title', 'Over Capacity');
    overCapForm.set('source', new File(['\\score { { d4 } }'], 'over.ly'));
    const overCap = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, overCapForm, {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(overCap.status).toBe(409);
    expect(await overCap.json()).toEqual({ code: 'library_limit' });
  });

  it('serves recorded audio with one R2 call per request across /p/:shareId/audio and /api/library/:id/audio', async () => {
    const mp3 = makeMinimalMp3(32);
    const mp3Sha = sha256Hex(mp3);
    const id = 'a'.repeat(64);
    const shareId = 'b'.repeat(32);
    const audioKey = `user_owner01/${id}/audio`;
    await bucket.put(audioKey, mp3, { httpMetadata: { contentType: 'audio/mpeg' } });
    db.rawDb
      .prepare(
        'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes,audio_sha256,share_id) VALUES (?,?,?,?,1,?,1,?,?,?)',
      )
      .run(id, 'user_owner01', 'Single-GET Audio', 'audio.ly', Date.now(), mp3.byteLength, mp3Sha, shareId);

    let headCalls = 0;
    let getCalls = 0;
    let bodyCancels = 0;

    const countedBucket = {
      ...bucket,
      async head(key: string) {
        headCalls++;
        return bucket.head(key);
      },
      async get(key: string, options?: R2GetOptions) {
        getCalls++;
        const obj = await bucket.get(key, options);
        if (!obj || !('body' in obj)) return obj;
        const rawBody = obj.body;
        const wrappedBody = new Proxy(rawBody, {
          get(target, prop, receiver) {
            if (prop === 'cancel') {
              return (...args: unknown[]) => {
                bodyCancels++;
                return target.cancel(...(args as [unknown?]));
              };
            }
            const value = Reflect.get(target, prop, receiver);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
        return {
          ...obj,
          writeHttpMetadata: obj.writeHttpMetadata,
          body: wrappedBody,
        };
      },
    } as unknown as R2Bucket;

    const countedEnv: AccountEnv = { ...env, PRIVATE_SCORES: countedBucket };
    const resetCounts = () => {
      headCalls = 0;
      getCalls = 0;
      bodyCancels = 0;
    };

    const routes = [
      {
        name: '/p/:shareId/audio',
        fetch: (init?: RequestInit) =>
          sharedPerformance(new Request(`${APP_ORIGIN}/p/${shareId}/audio`, init), countedEnv),
      },
      {
        name: '/api/library/:id/audio',
        fetch: (init?: RequestInit) => {
          const headers = new Headers(init?.headers);
          headers.set('Authorization', `Bearer ${ownerToken}`);
          return accountApi(
            new Request(`${APP_ORIGIN}/api/library/${id}/audio`, { ...init, headers }),
            countedEnv,
          );
        },
      },
    ];

    const expectPrivateAudioHeaders = (res: Response) => {
      expect(res.headers.get('Cache-Control')).toBe('private, no-store');
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.headers.get('Cross-Origin-Resource-Policy')).toBe('same-origin');
      expect(res.headers.get('Content-Type')).toBe('audio/mpeg');
      expect(res.headers.get('Accept-Ranges')).toBe('bytes');
    };

    for (const route of routes) {
      // Full GET -> 0 head, 1 get, 200
      resetCounts();
      const fullRes = await route.fetch({ headers: { 'If-None-Match': '*' } });
      expect(fullRes.status).toBe(200);
      expectPrivateAudioHeaders(fullRes);
      expect(fullRes.headers.get('Content-Length')).toBe('32');
      expect(fullRes.headers.get('Content-Range')).toBeNull();
      expect(new Uint8Array(await fullRes.arrayBuffer())).toEqual(mp3);
      expect({ route: route.name, headCalls, getCalls }).toEqual({
        route: route.name,
        headCalls: 0,
        getCalls: 1,
      });

      // Valid 206 range GET -> 0 head, 1 get, 206
      resetCounts();
      const partialRes = await route.fetch({ headers: { Range: 'bytes=4-9', 'If-None-Match': '*' } });
      expect(partialRes.status).toBe(206);
      expectPrivateAudioHeaders(partialRes);
      expect(partialRes.headers.get('Content-Range')).toBe('bytes 4-9/32');
      expect(partialRes.headers.get('Content-Length')).toBe('6');
      expect(new Uint8Array(await partialRes.arrayBuffer())).toEqual(mp3.slice(4, 10));
      expect({ headCalls, getCalls }).toEqual({ headCalls: 0, getCalls: 1 });

      // Oversized end range GET -> clamped to size - 1, 0 head, 1 get
      resetCounts();
      const clampedEndRes = await route.fetch({ headers: { Range: 'bytes=24-999' } });
      expect(clampedEndRes.status).toBe(206);
      expectPrivateAudioHeaders(clampedEndRes);
      expect(clampedEndRes.headers.get('Content-Range')).toBe('bytes 24-31/32');
      expect(clampedEndRes.headers.get('Content-Length')).toBe('8');
      expect(new Uint8Array(await clampedEndRes.arrayBuffer())).toEqual(mp3.slice(24, 32));
      expect({ headCalls, getCalls }).toEqual({ headCalls: 0, getCalls: 1 });

      // Suffix range GET -> 0 head, 1 get, 206
      resetCounts();
      const suffixRes = await route.fetch({ headers: { Range: 'bytes=-10' } });
      expect(suffixRes.status).toBe(206);
      expectPrivateAudioHeaders(suffixRes);
      expect(suffixRes.headers.get('Content-Range')).toBe('bytes 22-31/32');
      expect(suffixRes.headers.get('Content-Length')).toBe('10');
      expect(new Uint8Array(await suffixRes.arrayBuffer())).toEqual(mp3.slice(22, 32));
      expect({ headCalls, getCalls }).toEqual({ headCalls: 0, getCalls: 1 });

      // Oversized suffix range GET -> clamped to offset 0, 0 head, 1 get
      resetCounts();
      const oversizedSuffixRes = await route.fetch({ headers: { Range: 'bytes=-999' } });
      expect(oversizedSuffixRes.status).toBe(206);
      expectPrivateAudioHeaders(oversizedSuffixRes);
      expect(oversizedSuffixRes.headers.get('Content-Range')).toBe('bytes 0-31/32');
      expect(oversizedSuffixRes.headers.get('Content-Length')).toBe('32');
      expect(new Uint8Array(await oversizedSuffixRes.arrayBuffer())).toEqual(mp3);
      expect({ headCalls, getCalls }).toEqual({ headCalls: 0, getCalls: 1 });

      // Out-of-bounds range GET -> 0 head, 1 get, 416, body cancelled
      resetCounts();
      const oobRes = await route.fetch({ headers: { Range: 'bytes=999-1000' } });
      expect(oobRes.status).toBe(416);
      expectPrivateAudioHeaders(oobRes);
      expect(oobRes.headers.get('Content-Range')).toBe('bytes */32');
      expect(await oobRes.text()).toBe('');
      expect({ headCalls, getCalls, bodyCancels }).toEqual({ headCalls: 0, getCalls: 1, bodyCancels: 1 });

      // Always-unsatisfiable / syntactically invalid range GET -> 1 head, 0 get, 416
      for (const badHeader of ['bytes=10-5', 'bytes=-0', 'bytes=-', 'items=0-5']) {
        resetCounts();
        const invalidRes = await route.fetch({ headers: { Range: badHeader } });
        expect(invalidRes.status).toBe(416);
        expectPrivateAudioHeaders(invalidRes);
        expect(invalidRes.headers.get('Content-Range')).toBe('bytes */32');
        expect({ badHeader, headCalls, getCalls }).toEqual({ badHeader, headCalls: 1, getCalls: 0 });
      }

      // HEAD full -> 1 head, 0 get, 200
      resetCounts();
      const headFull = await route.fetch({ method: 'HEAD' });
      expect(headFull.status).toBe(200);
      expectPrivateAudioHeaders(headFull);
      expect(headFull.headers.get('Content-Length')).toBe('32');
      expect(headFull.headers.get('Content-Range')).toBeNull();
      expect(await headFull.text()).toBe('');
      expect({ headCalls, getCalls }).toEqual({ headCalls: 1, getCalls: 0 });

      // HEAD valid range -> 1 head, 0 get, 206
      resetCounts();
      const headRange = await route.fetch({ method: 'HEAD', headers: { Range: 'bytes=4-9' } });
      expect(headRange.status).toBe(206);
      expectPrivateAudioHeaders(headRange);
      expect(headRange.headers.get('Content-Range')).toBe('bytes 4-9/32');
      expect(headRange.headers.get('Content-Length')).toBe('6');
      expect(await headRange.text()).toBe('');
      expect({ headCalls, getCalls }).toEqual({ headCalls: 1, getCalls: 0 });

      // HEAD out-of-bounds range -> 1 head, 0 get, 416
      resetCounts();
      const headOob = await route.fetch({ method: 'HEAD', headers: { Range: 'bytes=999-1000' } });
      expect(headOob.status).toBe(416);
      expectPrivateAudioHeaders(headOob);
      expect(headOob.headers.get('Content-Range')).toBe('bytes */32');
      expect({ headCalls, getCalls }).toEqual({ headCalls: 1, getCalls: 0 });
    }

    // Empty object (size === 0) ranged GET -> 0 head, 1 get, 416 with body cancelled
    await bucket.put(audioKey, new Uint8Array(0), { httpMetadata: { contentType: 'audio/mpeg' } });
    resetCounts();
    const emptyRangeRes = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${shareId}/audio`, { headers: { Range: 'bytes=0-0' } }),
      countedEnv,
    );
    expect(emptyRangeRes.status).toBe(416);
    expect(emptyRangeRes.headers.get('Content-Range')).toBe('bytes */0');
    expect({ headCalls, getCalls, bodyCancels }).toEqual({ headCalls: 0, getCalls: 1, bodyCancels: 1 });

    // Missing R2 object -> 404 with private headers (0 head/1 get on GET, 1 head/0 get on HEAD)
    await bucket.delete(audioKey);
    resetCounts();
    const missingGet = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${shareId}/audio`, { headers: { Range: 'bytes=0-3' } }),
      countedEnv,
    );
    expect(missingGet.status).toBe(404);
    expect(missingGet.headers.get('Cache-Control')).toBe('private, no-store');
    expect({ headCalls, getCalls }).toEqual({ headCalls: 0, getCalls: 1 });

    resetCounts();
    const missingHead = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${shareId}/audio`, { method: 'HEAD' }),
      countedEnv,
    );
    expect(missingHead.status).toBe(404);
    expect(missingHead.headers.get('Cache-Control')).toBe('private, no-store');
    expect({ headCalls, getCalls }).toEqual({ headCalls: 1, getCalls: 0 });
  });

  it('saves one R2 round-trip per ranged audio GET under simulated R2 latency', async () => {
    const mp3 = makeMinimalMp3(64);
    const mp3Sha = sha256Hex(mp3);
    const id = 'e'.repeat(64);
    const shareId = 'f'.repeat(32);
    const audioKey = `user_owner01/${id}/audio`;
    await bucket.put(audioKey, mp3, { httpMetadata: { contentType: 'audio/mpeg' } });
    db.rawDb
      .prepare(
        'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes,audio_sha256,share_id) VALUES (?,?,?,?,1,?,1,?,?,?)',
      )
      .run(id, 'user_owner01', 'Latency Audio', 'latency.ly', Date.now(), mp3.byteLength, mp3Sha, shareId);

    const r2DelayMs = 25;
    const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
    const delayedBucket = {
      ...bucket,
      async head(key: string) {
        await sleep(r2DelayMs);
        return bucket.head(key);
      },
      async get(key: string, options?: R2GetOptions) {
        await sleep(r2DelayMs);
        return bucket.get(key, options);
      },
    } as unknown as R2Bucket;

    const delayedEnv: AccountEnv = { ...env, PRIVATE_SCORES: delayedBucket };

    // Baseline: two sequential R2 round-trips (head + get)
    const tBefore = performance.now();
    const head = await delayedBucket.head(audioKey);
    expect(head?.size).toBe(64);
    const rawObj = await delayedBucket.get(audioKey, { range: { offset: 0, length: 16 } });
    expect(rawObj).not.toBeNull();
    const beforeMs = performance.now() - tBefore;

    // Optimized: single ranged R2 GET through sharedPerformance -> recordedAudio
    const tAfter = performance.now();
    const res = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${shareId}/audio`, { headers: { Range: 'bytes=0-15' } }),
      delayedEnv,
    );
    const afterMs = performance.now() - tAfter;

    expect(res.status).toBe(206);
    expect(res.headers.get('Content-Range')).toBe('bytes 0-15/64');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(mp3.slice(0, 16));
    expect(beforeMs).toBeGreaterThanOrEqual(r2DelayMs * 1.8);
    expect(afterMs).toBeLessThan(beforeMs - r2DelayMs * 0.5);
  });

  it('stores, isolates, validates, accounts for quota, and deletes private score annotations', async () => {
    const scoreKey = 'catalog:beethoven_moonlight_1';
    const url = `${APP_ORIGIN}/api/library/annotations?score=${encodeURIComponent(scoreKey)}`;

    // Unauthenticated rejected
    const unauth = await accountApi(new Request(url), env);
    expect(unauth.status).toBe(401);

    // Invalid scoreKey rejected
    const invalidKey = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/annotations?score=bad/key`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(invalidKey.status).toBe(400);

    // Empty initial GET returns empty document
    const initial = await accountApi(
      new Request(url, { headers: { Authorization: `Bearer ${ownerToken}` } }),
      env,
    );
    expect(initial.status).toBe(200);
    expect(await initial.json()).toEqual({ version: 1, scoreKey, updatedAt: 0, items: [] });

    // Owner saves annotations
    const payload = {
      version: 1,
      scoreKey,
      updatedAt: 1700000000000,
      items: [
        { id: 'f1', kind: 'fingering', measure: 1, digit: '5', x: 0.4, y: 0.1, updatedAt: 1700000000000 },
        { id: 'h1', kind: 'highlight', measure: 2, color: 'amber', updatedAt: 1700000000000 },
      ],
    };
    const putResp = await accountApi(
      new Request(url, {
        method: 'PUT',
        headers: {
          Origin: APP_ORIGIN,
          'Sec-Fetch-Site': 'same-origin',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify(payload),
      }),
      env,
    );
    expect(putResp.status).toBe(200);

    // Owner reads back their saved annotations
    const ownerRead = await accountApi(
      new Request(url, { headers: { Authorization: `Bearer ${ownerToken}` } }),
      env,
    );
    expect(ownerRead.status).toBe(200);
    expect(await ownerRead.json()).toEqual(payload);

    // Another user cannot see owner's annotations (strict privacy isolation)
    const otherRead = await accountApi(
      new Request(url, { headers: { Authorization: `Bearer ${otherToken}` } }),
      env,
    );
    expect(otherRead.status).toBe(200);
    expect(await otherRead.json()).toEqual({ version: 1, scoreKey, updatedAt: 0, items: [] });

    // Library usage reflects annotation bytes
    const usageResp = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/usage`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(usageResp.status).toBe(200);
    const usageBody = (await usageResp.json()) as { used: number };
    expect(usageBody.used).toBeGreaterThan(0);

    // Owner deletes annotations
    const delResp = await accountApi(
      new Request(url, {
        method: 'DELETE',
        headers: {
          Origin: APP_ORIGIN,
          'Sec-Fetch-Site': 'same-origin',
          Authorization: `Bearer ${ownerToken}`,
        },
      }),
      env,
    );
    expect(delResp.status).toBe(204);

    const afterDelete = await accountApi(
      new Request(url, { headers: { Authorization: `Bearer ${ownerToken}` } }),
      env,
    );
    expect(await afterDelete.json()).toEqual({ version: 1, scoreKey, updatedAt: 0, items: [] });
  });
});
