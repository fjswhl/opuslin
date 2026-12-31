import { albums } from './featured';
import durations from '../assets/records/full/durations.json';

const durMap = durations as Record<string, number | undefined>;
export const seconds = (index: number) => durations[albums[index].score];
export const recordPath = (index: number) => 'listen/' + albums[index].score + '/v1';
export const recordHref = (index: number) => '/' + recordPath(index) + '/';
export const isPlayer = (pathname: string) => /^\/listen\/[^/]+\/v1\/?$/.test(pathname);

export function publicRecord(index: number, time?: number) {
  const url = new URL(recordHref(index), location.origin);
  if (time !== undefined) url.searchParams.set('t', String(Math.floor(time)));
  return url.href;
}

export function recordRoute(pathname: string, search = '') {
  const [rawPath, inlineQuery] = pathname.split('?');
  const normalized = rawPath.replace(/^[#/]+/, '').replace(/\/$/, '');
  const index = albums.findIndex((_, i) => recordPath(i) === normalized);
  const at = new URLSearchParams(search || inlineQuery || '').get('t') ?? '';
  const time =
    index >= 0 && /^\d{1,5}$/.test(at) && Number(at) < seconds(index) ? Number(at) : undefined;
  return { index, time };
}

const LEGACY_KEY = 'opuslin.listening.v1';
const UNIFIED_KEY = 'opuslin.recent.v2';
const LAST_KEY = 'pianora.lastPiece';
const POS_KEY = 'pianora.position.';
const MAX = 12;

export interface Bookmark {
  index: number;
  time: number;
}
export interface RecentPiece {
  scoreId: string;
  title: string;
  titleEn?: string;
  artist?: string;
  opus?: string;
  time: number;
  duration?: number;
  updatedAt: number;
}

const store = () => (typeof localStorage === 'undefined' ? null : localStorage);

export function readRecent(): Bookmark[] {
  try {
    const data = JSON.parse(store()?.getItem(LEGACY_KEY) ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.slice(0, albums.length).flatMap((item) => {
      const index = albums.findIndex((a) => a.score === item?.score);
      return index >= 0 && Number.isFinite(item.time) && item.time > 0 && item.time < seconds(index)
        ? [{ index, time: item.time }]
        : [];
    });
  } catch {
    return [];
  }
}

export function saveRecent(list: Bookmark[]) {
  try {
    const s = store();
    if (!s) return;
    if (!list.length) s.removeItem(LEGACY_KEY);
    else
      s.setItem(
        LEGACY_KEY,
        JSON.stringify(list.map(({ index, time }) => ({ score: albums[index].score, time }))),
      );
  } catch {}
}

export function readUnifiedRecent(): RecentPiece[] {
  try {
    const s = store();
    if (!s) return [];
    const raw = s.getItem(UNIFIED_KEY);
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const seen = new Set<string>();
      const out: RecentPiece[] = [];
      for (const r of parsed) {
        if (
          !r ||
          typeof r !== 'object' ||
          typeof r.scoreId !== 'string' ||
          !r.scoreId ||
          seen.has(r.scoreId) ||
          typeof r.title !== 'string' ||
          !r.title ||
          typeof r.time !== 'number' ||
          !Number.isFinite(r.time) ||
          r.time <= 0 ||
          (r.duration !== undefined &&
            (typeof r.duration !== 'number' ||
              !Number.isFinite(r.duration) ||
              r.duration <= 0 ||
              r.time >= r.duration - 0.5))
        )
          continue;
        seen.add(r.scoreId);
        out.push({
          scoreId: r.scoreId,
          title: r.title,
          titleEn: typeof r.titleEn === 'string' ? r.titleEn : undefined,
          artist: typeof r.artist === 'string' ? r.artist : undefined,
          opus: typeof r.opus === 'string' ? r.opus : undefined,
          time: r.time,
          duration: r.duration,
          updatedAt:
            typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : 0,
        });
        if (out.length >= MAX) break;
      }
      return out;
    }

    const out: RecentPiece[] = [];
    const seen = new Set<string>();
    const now = Date.now();
    try {
      const last = JSON.parse(s.getItem(LAST_KEY) || 'null');
      const pos = typeof last?.id === 'string' ? Number(s.getItem(POS_KEY + last.id)) : 0;
      if (
        typeof last?.id === 'string' &&
        typeof last.title === 'string' &&
        last.id &&
        Number.isFinite(pos) &&
        pos > 1
      ) {
        seen.add(last.id);
        const f = albums.find((a) => a.score === last.id);
        const dur = f ? durations[f.score] : undefined;
        if (!dur || pos < dur - 0.5) {
          out.push({
            scoreId: last.id,
            title: f?.title ?? last.title,
            titleEn: f?.titleEn,
            artist: f?.artist,
            opus: f?.opus,
            time: pos,
            duration: dur,
            updatedAt: now,
          });
        }
      }
    } catch {}
    for (const [i, row] of readRecent().entries()) {
      const a = albums[row.index];
      if (!a || seen.has(a.score)) continue;
      seen.add(a.score);
      out.push({
        scoreId: a.score,
        title: a.title,
        titleEn: a.titleEn,
        artist: a.artist,
        opus: a.opus,
        time: row.time,
        duration: durations[a.score],
        updatedAt: now - (i + 1) * 1000,
      });
    }
    return out.slice(0, MAX);
  } catch {
    return [];
  }
}

export function saveUnifiedRecent(list: readonly RecentPiece[]): void {
  try {
    const s = store();
    if (!s) return;
    if (!list.length) {
      s.removeItem(UNIFIED_KEY);
      s.removeItem(LEGACY_KEY);
      s.removeItem(LAST_KEY);
      return;
    }
    const trimmed = list.slice(0, MAX);
    s.setItem(UNIFIED_KEY, JSON.stringify(trimmed));
    saveRecent(
      trimmed.flatMap((row) => {
        const idx = albums.findIndex((a) => a.score === row.scoreId);
        return idx >= 0 && row.time > 0 && row.time < seconds(idx)
          ? [{ index: idx, time: row.time }]
          : [];
      }),
    );
  } catch {}
}

export function recordRecentPosition(
  entry: Omit<RecentPiece, 'updatedAt'>,
  currentList: readonly RecentPiece[] = readUnifiedRecent(),
): RecentPiece[] {
  const rest = currentList.filter((r) => r.scoreId !== entry.scoreId);
  const done = Boolean(entry.duration && entry.duration > 0 && entry.time >= entry.duration - 0.5);
  const keep = !done && Number.isFinite(entry.time) && entry.time >= 1;
  const next = keep ? [{ ...entry, updatedAt: Date.now() }, ...rest].slice(0, MAX) : rest;
  saveUnifiedRecent(next);
  try {
    const s = store();
    if (s) {
      if (keep) {
        s.setItem(POS_KEY + entry.scoreId, String(entry.time));
        s.setItem(LAST_KEY, JSON.stringify({ id: entry.scoreId, title: entry.title }));
      } else if (done) s.removeItem(POS_KEY + entry.scoreId);
    }
  } catch {}
  return next;
}

export function getSavedPosition(
  scoreId: string,
  list: readonly RecentPiece[] = readUnifiedRecent(),
): number | undefined {
  const hit = list.find((r) => r.scoreId === scoreId);
  if (hit && Number.isFinite(hit.time) && hit.time > 0) return hit.time;
  try {
    const raw = Number(store()?.getItem(POS_KEY + scoreId));
    const dur = durMap[scoreId];
    if (Number.isFinite(raw) && raw > 1 && (!dur || raw < dur - 0.5)) return raw;
  } catch {}
  return undefined;
}

export function clearUnifiedRecent(scoreId?: string): RecentPiece[] {
  if (!scoreId) {
    saveUnifiedRecent([]);
    return [];
  }
  const next = readUnifiedRecent().filter((r) => r.scoreId !== scoreId);
  saveUnifiedRecent(next);
  try {
    store()?.removeItem(POS_KEY + scoreId);
  } catch {}
  return next;
}
