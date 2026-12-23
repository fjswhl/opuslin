import { allComposerSearchAliases } from '../catalog/composerLocales';
import { PLAYLIST_CATEGORIES, type PlaylistCategoryId } from '../catalog/curatedPlaylists';
import seedPlaylistsJson from '../catalog/works/playlists.json';

export interface PlaylistI18nEntry {
  title?: string;
  tagline?: string;
  description?: string;
}

export interface ServerPlaylistCover {
  albumId: string;
  title: string;
  subtitle: string;
  art?: Record<string, unknown>;
}

export interface ServerPlaylistTrack {
  id: string;
  composer: string;
  titleZh: string;
  titleEn: string;
  subtitleZh?: string;
  subtitleEn?: string;
  albumId?: string;
  position?: number;
  seconds?: number;
}

export interface ServerPlaylistSummary {
  id: string;
  category: string;
  featured: boolean;
  sortOrder: number;
  accent: string;
  title: string;
  tagline: string;
  i18n: Record<string, PlaylistI18nEntry>;
  covers: ServerPlaylistCover[];
  trackCount: number;
  composerCount: number;
  estimatedMinutes: number;
  updatedAt: number;
}

export interface ServerPlaylistDetail extends ServerPlaylistSummary {
  description: string;
  tracks: ServerPlaylistTrack[];
  related: ServerPlaylistSummary[];
}

export interface ServerPlaylistListResponse {
  items: ServerPlaylistSummary[];
  total: number;
  filteredTotal: number;
  categories: { id: string; count: number }[];
  uniqueTracks: number;
  source: 'd1' | 'seed';
}

interface PlaylistRow {
  id: string;
  category: string;
  featured: number;
  published: number;
  sort_order: number;
  accent: string;
  title: string;
  tagline: string;
  description: string;
  i18n: string;
  covers: string;
  estimated_minutes: number;
  track_count: number;
  composer_count: number;
  updated_at: number;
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
  covers: ServerPlaylistCover[];
  trackCount: number;
  composerCount: number;
  estimatedMinutes: number;
  tracks: ServerPlaylistTrack[];
}

export const PLAYLIST_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const KNOWN_CATEGORY_ORDER = PLAYLIST_CATEGORIES.map((c) => c.id);
const CATEGORY_SEARCH_ALIASES: Record<string, string[]> = {
  essentials: ['经典必听', '經典必聽', 'essentials', '定番名曲', '필수 명곡', 'klassiker', 'incontournables'],
  mood: ['场景心境', '場景心境', 'moods', 'moments', '気分', 'シーン', '무드', 'stimmung', 'humeurs'],
  style: ['风格漫游', '風格漫遊', 'styles', 'eras', 'スタイル', '스타일', 'stile'],
  learning: ['学琴与亲子', '學琴與親子', 'learning', 'family', '練習', '親子', '연습', 'lernen', 'apprentissage'],
};

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToSummary(row: PlaylistRow): ServerPlaylistSummary {
  return {
    id: row.id,
    category: row.category,
    featured: Boolean(row.featured),
    sortOrder: row.sort_order,
    accent: row.accent,
    title: row.title,
    tagline: row.tagline,
    i18n: parseJson<Record<string, PlaylistI18nEntry>>(row.i18n, {}),
    covers: parseJson<ServerPlaylistCover[]>(row.covers, []),
    trackCount: row.track_count,
    composerCount: row.composer_count,
    estimatedMinutes: row.estimated_minutes,
    updatedAt: row.updated_at,
  };
}

function rowToTrack(row: PlaylistTrackRow): ServerPlaylistTrack {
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

function tokenizeSearch(text: string): string[] {
  const norm = text
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{Script=Latin}+/gu, (word) => word.normalize('NFKD').replace(/\p{M}/gu, ''))
    .replaceAll('ł', 'l')
    .replace(/opus/g, 'op')
    .replace(/\bkv(?=\W*\d)/g, 'k');
  return (
    norm.match(
      /\d+|[\p{Script=Han}]|[\p{Script=Hiragana}\p{Script=Katakana}ー]+|[\p{Script=Hangul}]+|[\p{Script=Latin}]+/gu,
    ) ?? []
  );
}

function matchesPlaylistQuery(
  summary: ServerPlaylistSummary,
  description: string,
  tracks: readonly ServerPlaylistTrack[],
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
  for (const entry of Object.values(summary.i18n)) {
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

function buildCategoryCounts(items: readonly { category: string }[]): { id: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }
  const ordered: { id: string; count: number }[] = [];
  for (const id of KNOWN_CATEGORY_ORDER) {
    const count = counts.get(id) ?? 0;
    if (count > 0) ordered.push({ id, count });
    counts.delete(id);
  }
  for (const [id, count] of [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    ordered.push({ id, count });
  }
  return ordered;
}

function selectRelated(
  target: { id: string; category: string },
  allPublished: readonly ServerPlaylistSummary[],
): ServerPlaylistSummary[] {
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
  } satisfies ServerPlaylistSummary,
  description: item.description,
  tracks: item.tracks,
}));

export interface PlaylistListQuery {
  featured?: boolean;
  category?: string;
  q?: string;
}

export function isValidPlaylistCategory(value: string): value is PlaylistCategoryId | string {
  return /^[a-z0-9-]{1,32}$/.test(value);
}

export function querySeedPlaylistsList(query: PlaylistListQuery): ServerPlaylistListResponse {
  const words = query.q ? tokenizeSearch(query.q) : [];
  const uniqueTracks = new Set(seedRecords.flatMap((r) => r.tracks.map((tr) => tr.id))).size;
  const filtered = seedRecords.filter((rec) => {
    if (query.featured && !rec.summary.featured) return false;
    if (query.category && rec.summary.category !== query.category) return false;
    return matchesPlaylistQuery(rec.summary, rec.description, rec.tracks, words);
  });
  return {
    items: filtered.map((r) => r.summary),
    total: seedRecords.length,
    filteredTotal: filtered.length,
    categories: buildCategoryCounts(seedRecords.map((r) => r.summary)),
    uniqueTracks,
    source: 'seed',
  };
}

export function querySeedPlaylistDetail(id: string): ServerPlaylistDetail | null {
  const found = seedRecords.find((r) => r.summary.id === id);
  if (!found) return null;
  return {
    ...found.summary,
    description: found.description,
    tracks: found.tracks,
    related: selectRelated(
      found.summary,
      seedRecords.map((r) => r.summary),
    ),
  };
}

async function hasSeededPlaylistsTable(db: D1Database): Promise<boolean> {
  try {
    const count = await db.prepare('SELECT COUNT(*) AS n FROM catalog_playlists').first<number>('n');
    return typeof count === 'number' && count > 0;
  } catch {
    return false;
  }
}

export async function listPlaylistsFromD1(
  db: D1Database,
  query: PlaylistListQuery,
): Promise<ServerPlaylistListResponse> {
  if (!(await hasSeededPlaylistsTable(db))) {
    return querySeedPlaylistsList(query);
  }

  const [{ results: publishedRows }, uniqueCount] = await Promise.all([
    db
      .prepare(
        `SELECT id, category, featured, published, sort_order, accent, title, tagline, description, i18n, covers, estimated_minutes, track_count, composer_count, updated_at
         FROM catalog_playlists
         WHERE published = 1
         ORDER BY sort_order ASC, id ASC`,
      )
      .all<PlaylistRow>(),
    db
      .prepare(
        `SELECT COUNT(DISTINCT t.score_id) AS n
         FROM catalog_playlist_tracks t
         JOIN catalog_playlists p ON p.id = t.playlist_id
         WHERE p.published = 1`,
      )
      .first<number>('n'),
  ]);

  const summaries = publishedRows.map(rowToSummary);
  const words = query.q ? tokenizeSearch(query.q) : [];

  let tracksByPlaylist: Map<string, ServerPlaylistTrack[]> | null = null;
  if (words.length > 0 && publishedRows.length > 0) {
    const { results: trackRows } = await db
      .prepare(
        `SELECT t.playlist_id, t.position, t.score_id, t.composer, t.title_zh, t.title_en, t.subtitle_zh, t.subtitle_en, t.album_id, t.album_position, t.seconds
         FROM catalog_playlist_tracks t
         JOIN catalog_playlists p ON p.id = t.playlist_id
         WHERE p.published = 1
         ORDER BY t.playlist_id ASC, t.position ASC`,
      )
      .all<PlaylistTrackRow>();
    tracksByPlaylist = new Map();
    for (const row of trackRows) {
      const list = tracksByPlaylist.get(row.playlist_id);
      const track = rowToTrack(row);
      if (list) list.push(track);
      else tracksByPlaylist.set(row.playlist_id, [track]);
    }
  }

  const filtered: ServerPlaylistSummary[] = [];
  for (let i = 0; i < publishedRows.length; i++) {
    const row = publishedRows[i];
    const summary = summaries[i];
    if (query.featured && !summary.featured) continue;
    if (query.category && summary.category !== query.category) continue;
    if (words.length > 0) {
      const tracks = tracksByPlaylist?.get(summary.id) ?? [];
      if (!matchesPlaylistQuery(summary, row.description, tracks, words)) continue;
    }
    filtered.push(summary);
  }

  return {
    items: filtered,
    total: summaries.length,
    filteredTotal: filtered.length,
    categories: buildCategoryCounts(summaries),
    uniqueTracks: uniqueCount ?? 0,
    source: 'd1',
  };
}

export async function getPlaylistDetailFromD1(
  db: D1Database,
  id: string,
): Promise<ServerPlaylistDetail | null> {
  if (!PLAYLIST_ID_PATTERN.test(id)) return null;
  if (!(await hasSeededPlaylistsTable(db))) {
    return querySeedPlaylistDetail(id);
  }

  const row = await db
    .prepare(
      `SELECT id, category, featured, published, sort_order, accent, title, tagline, description, i18n, covers, estimated_minutes, track_count, composer_count, updated_at
       FROM catalog_playlists
       WHERE id = ? AND published = 1`,
    )
    .bind(id)
    .first<PlaylistRow>();
  if (!row) return null;

  const [{ results: trackRows }, { results: siblingRows }] = await Promise.all([
    db
      .prepare(
        `SELECT playlist_id, position, score_id, composer, title_zh, title_en, subtitle_zh, subtitle_en, album_id, album_position, seconds
         FROM catalog_playlist_tracks
         WHERE playlist_id = ?
         ORDER BY position ASC`,
      )
      .bind(id)
      .all<PlaylistTrackRow>(),
    db
      .prepare(
        `SELECT id, category, featured, published, sort_order, accent, title, tagline, description, i18n, covers, estimated_minutes, track_count, composer_count, updated_at
         FROM catalog_playlists
         WHERE published = 1 AND id <> ?
         ORDER BY (CASE WHEN category = ? THEN 0 WHEN featured = 1 THEN 1 ELSE 2 END) ASC, sort_order ASC, id ASC
         LIMIT 3`,
      )
      .bind(id, row.category)
      .all<PlaylistRow>(),
  ]);

  const summary = rowToSummary(row);
  return {
    ...summary,
    description: row.description,
    tracks: trackRows.map(rowToTrack),
    related: siblingRows.map(rowToSummary),
  };
}
