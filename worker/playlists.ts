import { allComposerSearchAliases } from '../catalog/composerLocales';
import { PLAYLIST_CATEGORIES, type PlaylistCategoryId } from '../catalog/curatedPlaylists';
import {
  CATEGORY_SEARCH_ALIASES,
  quoteFtsTerm,
  tokenizeSearch,
} from '../catalog/editorialSearchIndex.mjs';
import type {
  PlaylistCover,
  PlaylistDetail,
  PlaylistI18nEntry,
  PlaylistListResponse,
  PlaylistSummary,
  PlaylistTrack,
} from '../catalog/playlistTypes';
import seedPlaylistsJson from '../catalog/works/playlists.json';
import type { Locale } from '../src/i18n/catalog';

interface PlaylistSummaryRow {
  id: string;
  category: string;
  featured: number;
  published: number;
  sort_order: number;
  accent: string;
  title: string;
  tagline: string;
  i18n: string;
  covers: string;
  estimated_minutes: number;
  track_count: number;
  composer_count: number;
  updated_at: number;
}

interface PlaylistDetailRow extends PlaylistSummaryRow {
  description: string;
}

interface PlaylistTrackRow {
  playlist_id: string;
  position: number;
  score_id: string;
  composer: string;
  title_zh: string;
  title_en: string;
  subtitle_zh: string;
  subtitle_en: string;
  album_id: string;
  album_position: number | null;
  seconds: number | null;
}

interface SeedPlaylistRaw {
  id: string;
  category: string;
  featured: boolean;
  sortOrder?: number;
  accent: string;
  title: string;
  tagline: string;
  description: string;
  i18n?: Record<string, PlaylistI18nEntry>;
  covers: PlaylistCover[];
  trackCount: number;
  composerCount: number;
  estimatedMinutes: number;
  tracks: PlaylistTrack[];
}

export const PLAYLIST_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const KNOWN_CATEGORY_ORDER = PLAYLIST_CATEGORIES.map((c) => c.id);

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function stripPlaylistEntryDescription(entry: PlaylistI18nEntry | undefined): PlaylistI18nEntry | undefined {
  if (!entry) return undefined;
  const cleaned: PlaylistI18nEntry = {};
  if (entry.title) cleaned.title = entry.title;
  if (entry.tagline) cleaned.tagline = entry.tagline;
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

function projectPlaylistSummaryI18n(
  i18n: Record<string, PlaylistI18nEntry> | undefined,
  lang?: Locale,
): Record<string, PlaylistI18nEntry> {
  if (!i18n || lang === 'zh-CN') return {};
  if (!lang) {
    const out: Record<string, PlaylistI18nEntry> = {};
    for (const [key, entry] of Object.entries(i18n)) {
      const cleaned = stripPlaylistEntryDescription(entry);
      if (cleaned) out[key] = cleaned;
    }
    return out;
  }
  const out: Record<string, PlaylistI18nEntry> = {};
  const target = stripPlaylistEntryDescription(i18n[lang]);
  if (target) out[lang] = target;
  if (lang !== 'en') {
    const missingField = !target?.title?.trim() || !target?.tagline?.trim();
    if (missingField) {
      const fallbackEn = stripPlaylistEntryDescription(i18n.en);
      if (fallbackEn) out.en = fallbackEn;
    }
  }
  return out;
}

function projectPlaylistSummary(summary: PlaylistSummary, lang?: Locale): PlaylistSummary {
  return {
    ...summary,
    i18n: projectPlaylistSummaryI18n(summary.i18n, lang),
  };
}

function rowToSummary(row: PlaylistSummaryRow): PlaylistSummary {
  return {
    id: row.id,
    category: row.category,
    featured: Boolean(row.featured),
    sortOrder: row.sort_order,
    accent: row.accent,
    title: row.title,
    tagline: row.tagline,
    i18n: parseJson<Record<string, PlaylistI18nEntry>>(row.i18n, {}),
    covers: parseJson<PlaylistCover[]>(row.covers, []),
    trackCount: row.track_count,
    composerCount: row.composer_count,
    estimatedMinutes: row.estimated_minutes,
    updatedAt: row.updated_at,
  };
}

function rowToTrack(row: PlaylistTrackRow): PlaylistTrack {
  return {
    id: row.score_id,
    composer: row.composer,
    titleZh: row.title_zh,
    titleEn: row.title_en,
    ...(row.subtitle_zh ? { subtitleZh: row.subtitle_zh } : {}),
    ...(row.subtitle_en ? { subtitleEn: row.subtitle_en } : {}),
    ...(row.album_id ? { albumId: row.album_id } : {}),
    ...(row.album_position ? { position: row.album_position } : {}),
    ...(row.seconds ? { seconds: row.seconds } : {}),
  };
}

function matchesPlaylistQuery(
  summary: PlaylistSummary,
  description: string,
  tracks: readonly PlaylistTrack[],
  words: string[],
): boolean {
  if (!words.length) return true;
  const parts: string[] = [
    summary.id,
    summary.category,
    ...(CATEGORY_SEARCH_ALIASES[summary.category] ?? []),
    summary.title,
    summary.tagline,
    description,
  ];
  for (const entry of Object.values(summary.i18n ?? {})) {
    if (entry.title) parts.push(entry.title);
    if (entry.tagline) parts.push(entry.tagline);
    if (entry.description) parts.push(entry.description);
  }
  for (const tr of tracks) {
    parts.push(
      tr.id,
      tr.titleZh,
      tr.titleEn,
      tr.subtitleZh ?? '',
      tr.subtitleEn ?? '',
      tr.composer,
      ...allComposerSearchAliases(tr.composer),
    );
  }
  const haystack = ' ' + tokenizeSearch(parts.join(' ')).join(' ') + ' ';
  return words.every((w) => haystack.includes(w));
}

function orderCategoryCounts(counts: Map<string, number>): { id: string; count: number }[] {
  const ordered: { id: string; count: number }[] = [];
  for (const id of KNOWN_CATEGORY_ORDER) {
    const count = counts.get(id) ?? 0;
    if (count > 0) ordered.push({ id, count });
    counts.delete(id);
  }
  for (const [id, count] of [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (count > 0) ordered.push({ id, count });
  }
  return ordered;
}

function buildCategoryCounts(items: readonly { category: string }[]): { id: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }
  return orderCategoryCounts(counts);
}

function buildCategoryCountsFromRows(
  rows: readonly { category: string; count: number }[],
): { categories: { id: string; count: number }[]; total: number } {
  const counts = new Map<string, number>();
  let total = 0;
  for (const row of rows) {
    const n = Number(row.count ?? 0);
    if (n > 0) {
      counts.set(row.category, (counts.get(row.category) ?? 0) + n);
      total += n;
    }
  }
  return { categories: orderCategoryCounts(counts), total };
}

function selectRelated(
  target: { id: string; category: string },
  allPublished: readonly PlaylistSummary[],
): PlaylistSummary[] {
  const same = allPublished.filter((p) => p.id !== target.id && p.category === target.category);
  const featuredOthers = allPublished.filter(
    (p) => p.id !== target.id && p.category !== target.category && p.featured,
  );
  const rest = allPublished.filter(
    (p) => p.id !== target.id && p.category !== target.category && !p.featured,
  );
  return [...same, ...featuredOthers, ...rest].slice(0, 3);
}

const seedRecords = (seedPlaylistsJson as unknown as SeedPlaylistRaw[]).map((item, idx) => ({
  summary: {
    id: item.id,
    category: item.category,
    featured: Boolean(item.featured),
    sortOrder: item.sortOrder ?? (idx + 1) * 10,
    accent: item.accent,
    title: item.title,
    tagline: item.tagline,
    i18n: item.i18n ?? {},
    covers: item.covers,
    trackCount: item.trackCount,
    composerCount: item.composerCount,
    estimatedMinutes: item.estimatedMinutes,
    updatedAt: 0,
  } satisfies PlaylistSummary,
  description: item.description,
  tracks: item.tracks,
}));

export interface PlaylistListQuery {
  featured?: boolean;
  category?: string;
  q?: string;
  lang?: Locale;
}

export function isValidPlaylistCategory(value: string): value is PlaylistCategoryId | string {
  return /^[a-z0-9-]{1,32}$/.test(value);
}

export function querySeedPlaylistsList(query: PlaylistListQuery): PlaylistListResponse {
  const words = query.q ? tokenizeSearch(query.q) : [];
  const uniqueTracks = new Set(seedRecords.flatMap((r) => r.tracks.map((tr) => tr.id))).size;
  const filtered = seedRecords.filter((rec) => {
    if (query.featured && !rec.summary.featured) return false;
    if (query.category && rec.summary.category !== query.category) return false;
    return matchesPlaylistQuery(rec.summary, rec.description, rec.tracks, words);
  });
  return {
    items: filtered.map((r) => projectPlaylistSummary(r.summary, query.lang)),
    total: seedRecords.length,
    filteredTotal: filtered.length,
    categories: buildCategoryCounts(seedRecords.map((r) => r.summary)),
    uniqueTracks,
    source: 'seed',
  };
}

export function querySeedPlaylistDetail(id: string): PlaylistDetail | null {
  const found = seedRecords.find((r) => r.summary.id === id);
  if (!found) return null;
  return {
    ...found.summary,
    description: found.description,
    tracks: found.tracks,
    related: selectRelated(
      found.summary,
      seedRecords.map((r) => r.summary),
    ).map((rel) => projectPlaylistSummary(rel)),
  };
}

const PLAYLIST_DETAIL_CACHE_TTL_MS = 30 * 1000;
const PLAYLIST_DETAIL_CACHE_MAX = 128;

export const playlistsSeedRevision = (() => {
  const data = JSON.stringify(seedPlaylistsJson);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
})();

interface CachedPlaylistDetail {
  expires: number;
  detail: PlaylistDetail;
}

const playlistDetailCache = new WeakMap<D1Database, Map<string, CachedPlaylistDetail>>();

function readPlaylistDetailCache(db: D1Database, id: string): PlaylistDetail | undefined {
  const store = playlistDetailCache.get(db);
  const entry = store?.get(id);
  if (!entry) return undefined;
  if (Date.now() >= entry.expires) {
    store!.delete(id);
    return undefined;
  }
  // True LRU: promote accessed entry to most-recently-used tail.
  store!.delete(id);
  store!.set(id, entry);
  return entry.detail;
}

function writePlaylistDetailCache(db: D1Database, id: string, detail: PlaylistDetail) {
  let store = playlistDetailCache.get(db);
  if (!store) {
    store = new Map();
    playlistDetailCache.set(db, store);
  }
  const now = Date.now();
  store.delete(id);
  if (store.size >= PLAYLIST_DETAIL_CACHE_MAX) {
    for (const [k, v] of store) {
      if (now >= v.expires) store.delete(k);
    }
    while (store.size >= PLAYLIST_DETAIL_CACHE_MAX) {
      const oldest = store.keys().next().value;
      if (oldest === undefined) break;
      store.delete(oldest);
    }
  }
  store.set(id, { expires: now + PLAYLIST_DETAIL_CACHE_TTL_MS, detail });
}

const PLAYLIST_SUMMARY_COLS =
  'id, category, featured, published, sort_order, accent, title, tagline, i18n, covers, estimated_minutes, track_count, composer_count, updated_at';

const PLAYLIST_SUMMARY_COLS_ALIASED =
  'p.id, p.category, p.featured, p.published, p.sort_order, p.accent, p.title, p.tagline, p.i18n, p.covers, p.estimated_minutes, p.track_count, p.composer_count, p.updated_at';

export function buildPlaylistListQuery(query: PlaylistListQuery): {
  sql: string;
  bindings: unknown[];
} {
  const words = query.q ? [...new Set(tokenizeSearch(query.q))] : [];
  const ftsTerms = words.filter((t) => [...t].length >= 3);

  if (words.length === 0) {
    const where = ['published = 1'];
    const bindings: unknown[] = [];
    if (query.featured) where.push('featured = 1');
    if (query.category) {
      where.push('category = ?');
      bindings.push(query.category);
    }
    return {
      sql: `SELECT ${PLAYLIST_SUMMARY_COLS}
            FROM catalog_playlists
            WHERE ${where.join(' AND ')}
            ORDER BY sort_order ASC, id ASC`,
      bindings,
    };
  }

  const where: string[] = [];
  const bindings: unknown[] = [];
  if (ftsTerms.length > 0) {
    where.push('catalog_playlist_search_fts MATCH ?');
    bindings.push(ftsTerms.map(quoteFtsTerm).join(' '));
  }
  for (const term of words) {
    where.push('INSTR(ps.search_text, ?) > 0');
    bindings.push(term);
  }
  where.push('p.published = 1');
  if (query.featured) where.push('p.featured = 1');
  if (query.category) {
    where.push('p.category = ?');
    bindings.push(query.category);
  }

  const fromClause =
    ftsTerms.length > 0
      ? `FROM catalog_playlist_search_fts
         JOIN catalog_playlist_search ps ON ps.rowid = catalog_playlist_search_fts.rowid
         JOIN catalog_playlists p ON p.id = ps.playlist_id`
      : `FROM catalog_playlist_search ps
         JOIN catalog_playlists p ON p.id = ps.playlist_id`;

  return {
    sql: `SELECT ${PLAYLIST_SUMMARY_COLS_ALIASED}
          ${fromClause}
          WHERE ${where.join(' AND ')}
          ORDER BY p.sort_order ASC, p.id ASC`,
    bindings,
  };
}

export async function listPlaylistsFromD1(
  db: D1Database,
  query: PlaylistListQuery,
): Promise<PlaylistListResponse> {
  const listQuery = buildPlaylistListQuery(query);
  try {
    const [itemsResult, categoriesResult, statsResult] = await db.batch([
      db.prepare(listQuery.sql).bind(...listQuery.bindings),
      db.prepare(
        `SELECT category, COUNT(*) AS count
         FROM catalog_playlists
         WHERE published = 1
         GROUP BY category`,
      ),
      db.prepare(
        `SELECT COALESCE((SELECT unique_tracks FROM catalog_playlist_stats WHERE id = 1), 0) AS unique_tracks,
                EXISTS(SELECT 1 FROM catalog_playlists) AS seeded`,
      ),
    ]);

    const statsRow = statsResult.results[0] as { unique_tracks?: number; seeded?: number } | undefined;
    if (!statsRow?.seeded) {
      return querySeedPlaylistsList(query);
    }

    const items = (itemsResult.results as PlaylistSummaryRow[]).map((row) =>
      projectPlaylistSummary(rowToSummary(row), query.lang),
    );
    const { categories, total } = buildCategoryCountsFromRows(
      categoriesResult.results as { category: string; count: number }[],
    );

    return {
      items,
      total,
      filteredTotal: items.length,
      categories,
      uniqueTracks: Number(statsRow.unique_tracks ?? 0),
      source: 'd1',
    };
  } catch {
    return querySeedPlaylistsList(query);
  }
}

export async function getPlaylistDetailFromD1(
  db: D1Database,
  id: string,
): Promise<PlaylistDetail | null> {
  if (!PLAYLIST_ID_PATTERN.test(id)) return null;
  const cached = readPlaylistDetailCache(db, id);
  if (cached) return cached;

  let row: PlaylistDetailRow | undefined;
  let trackRows: PlaylistTrackRow[];
  try {
    const [detailResult, tracksResult, seededResult] = await db.batch([
      db
        .prepare(
          `SELECT id, category, featured, published, sort_order, accent, title, tagline, description, i18n, covers, estimated_minutes, track_count, composer_count, updated_at
           FROM catalog_playlists
           WHERE id = ? AND published = 1`,
        )
        .bind(id),
      db
        .prepare(
          `SELECT playlist_id, position, score_id, composer, title_zh, title_en, subtitle_zh, subtitle_en, album_id, album_position, seconds
           FROM catalog_playlist_tracks
           WHERE playlist_id = ?
           ORDER BY position ASC`,
        )
        .bind(id),
      db.prepare('SELECT EXISTS(SELECT 1 FROM catalog_playlists) AS seeded'),
    ]);

    row = detailResult.results[0] as PlaylistDetailRow | undefined;
    if (!row) {
      const seededRow = seededResult.results[0] as { seeded?: number } | undefined;
      return seededRow?.seeded ? null : querySeedPlaylistDetail(id);
    }
    trackRows = tracksResult.results as PlaylistTrackRow[];
  } catch {
    return querySeedPlaylistDetail(id);
  }

  const { results: siblingRows } = await db
    .prepare(
      `SELECT ${PLAYLIST_SUMMARY_COLS}
       FROM catalog_playlists
       WHERE published = 1 AND id <> ?
       ORDER BY (CASE WHEN category = ? THEN 0 WHEN featured = 1 THEN 1 ELSE 2 END) ASC, sort_order ASC, id ASC
       LIMIT 3`,
    )
    .bind(id, row.category)
    .all<PlaylistSummaryRow>();

  const summary = rowToSummary(row);
  const detail: PlaylistDetail = {
    ...summary,
    description: row.description ?? '',
    tracks: trackRows.map(rowToTrack),
    related: siblingRows.map((sibling) => projectPlaylistSummary(rowToSummary(sibling))),
  };
  writePlaylistDetailCache(db, id, detail);
  return detail;
}
