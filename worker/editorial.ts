import { allComposerSearchAliases } from '../catalog/composerLocales';
import {
  GENRE_SEARCH_ALIASES,
  normalizeComposerKey,
  quoteFtsTerm,
  tokenizeSearch,
} from '../catalog/editorialSearchIndex.mjs';
import type {
  CuratedGuideItem,
  CuratedGuideListResponse,
  CuratedSetDetail,
  CuratedSetKind,
  CuratedSetListResponse,
  CuratedSetSummary,
  EditorialGuideI18nEntry,
  EditorialSetI18nEntry,
  PlaylistCover,
} from '../catalog/editorialTypes';
import seedGuidesJson from '../catalog/works/guides.json';
import seedSetsJson from '../catalog/works/sets.json';
import type { Locale } from '../src/i18n/catalog';

interface SetSummaryRow {
  id: string;
  kind: string;
  album_id: string;
  composer: string;
  genre: string;
  featured: number;
  published: number;
  sort_order: number;
  title: string;
  en_title: string;
  caption: string;
  i18n: string;
  covers: string;
  volume_count: number;
  track_count: number;
  da_capo: number;
  updated_at: number;
}

interface SetDetailRow extends SetSummaryRow {
  score_ids: string;
}

interface GuideRow {
  id: string;
  score_id: string;
  composer: string;
  album_id: string;
  album_position: number;
  featured: number;
  published: number;
  sort_order: number;
  piece_zh: string;
  piece_en: string;
  title: string;
  note: string;
  i18n: string;
  cover: string;
  updated_at: number;
}

export const EDITORIAL_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function isValidEditorialGenre(value: string): boolean {
  return /^[a-z0-9-]{1,32}$/.test(value);
}

export function isValidEditorialSetKind(value: string): value is CuratedSetKind {
  return value === 'cycle' || value === 'album';
}

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function matchesComposer(itemComposer: string, queryComposer: string): boolean {
  return normalizeComposerKey(itemComposer) === normalizeComposerKey(queryComposer);
}

function matchesSetQuery(summary: CuratedSetSummary, words: string[]): boolean {
  if (!words.length) return true;
  const parts: string[] = [
    summary.id,
    summary.albumId,
    summary.kind,
    summary.genre,
    ...(GENRE_SEARCH_ALIASES[summary.genre] ?? []),
    summary.composer,
    ...allComposerSearchAliases(summary.composer),
    summary.title,
    summary.enTitle,
    summary.caption,
  ];
  for (const entry of Object.values(summary.i18n ?? {})) {
    if (entry.title) parts.push(entry.title);
    if (entry.caption) parts.push(entry.caption);
  }
  const haystack = ' ' + tokenizeSearch(parts.join(' ')).join(' ') + ' ';
  return words.every((w) => haystack.includes(w));
}

function matchesGuideQuery(item: CuratedGuideItem, words: string[]): boolean {
  if (!words.length) return true;
  const parts: string[] = [
    item.id,
    item.scoreId,
    item.albumId,
    item.composer,
    ...allComposerSearchAliases(item.composer),
    item.pieceZh,
    item.pieceEn,
    item.title,
    item.note,
  ];
  for (const entry of Object.values(item.i18n ?? {})) {
    if (entry.title) parts.push(entry.title);
    if (entry.note) parts.push(entry.note);
    if (entry.piece) parts.push(entry.piece);
  }
  const haystack = ' ' + tokenizeSearch(parts.join(' ')).join(' ') + ' ';
  return words.every((w) => haystack.includes(w));
}

function rowToSetSummary(row: SetSummaryRow): CuratedSetSummary {
  return {
    id: row.id,
    kind: row.kind === 'album' ? 'album' : 'cycle',
    albumId: row.album_id,
    composer: row.composer,
    genre: row.genre,
    featured: Boolean(row.featured),
    sortOrder: row.sort_order,
    title: row.title,
    enTitle: row.en_title,
    caption: row.caption,
    i18n: parseJson<Record<string, EditorialSetI18nEntry>>(row.i18n, {}),
    covers: parseJson<PlaylistCover[]>(row.covers, []),
    volumeCount: row.volume_count,
    trackCount: row.track_count,
    ...(row.da_capo ? { daCapo: true } : {}),
    updatedAt: row.updated_at,
  };
}

function rowToSetDetail(row: SetDetailRow): CuratedSetDetail {
  return {
    ...rowToSetSummary(row),
    scoreIds: parseJson<string[]>(row.score_ids, []),
  };
}

function rowToGuideItem(row: GuideRow): CuratedGuideItem {
  return {
    id: row.id,
    scoreId: row.score_id,
    composer: row.composer,
    albumId: row.album_id,
    position: row.album_position,
    featured: Boolean(row.featured),
    sortOrder: row.sort_order,
    pieceZh: row.piece_zh,
    pieceEn: row.piece_en,
    title: row.title,
    note: row.note,
    i18n: parseJson<Record<string, EditorialGuideI18nEntry>>(row.i18n, {}),
    cover: parseJson<PlaylistCover>(row.cover, {
      albumId: row.album_id,
      title: row.composer,
      subtitle: '',
    }),
    updatedAt: row.updated_at,
  };
}

const seedSetRecords = (seedSetsJson as unknown as CuratedSetDetail[]).map((item, idx) => ({
  summary: {
    id: item.id,
    kind: item.kind === 'album' ? 'album' : 'cycle',
    albumId: item.albumId,
    composer: item.composer,
    genre: item.genre,
    featured: Boolean(item.featured),
    sortOrder: item.sortOrder ?? (idx + 1) * 10,
    title: item.title,
    enTitle: item.enTitle,
    caption: item.caption,
    i18n: item.i18n ?? {},
    covers: item.covers,
    volumeCount: item.volumeCount,
    trackCount: item.trackCount,
    ...(item.daCapo ? { daCapo: true } : {}),
    updatedAt: 0,
  } satisfies CuratedSetSummary,
  scoreIds: item.scoreIds,
}));

const seedGuideRecords: CuratedGuideItem[] = (seedGuidesJson as unknown as CuratedGuideItem[]).map(
  (item, idx) => ({
    id: item.id,
    scoreId: item.scoreId,
    composer: item.composer,
    albumId: item.albumId,
    position: item.position,
    featured: Boolean(item.featured),
    sortOrder: item.sortOrder ?? (idx + 1) * 10,
    pieceZh: item.pieceZh,
    pieceEn: item.pieceEn,
    title: item.title,
    note: item.note,
    i18n: item.i18n ?? {},
    cover: item.cover,
    updatedAt: 0,
  }),
);

export interface SetListQuery {
  featured?: boolean;
  genre?: string;
  composer?: string;
  kind?: CuratedSetKind;
  q?: string;
  lang?: Locale;
}

export interface GuideListQuery {
  featured?: boolean;
  composer?: string;
  q?: string;
  lang?: Locale;
}

function projectEditorialI18n<T extends { [K in F]?: string }, F extends keyof T>(
  i18n: Record<string, T> | undefined,
  fields: readonly F[],
  lang?: Locale,
): Record<string, T> {
  if (!i18n || lang === 'zh-CN') return {};
  if (!lang) return i18n;
  const out: Record<string, T> = {};
  const target = i18n[lang];
  if (target) out[lang] = target;
  if (lang !== 'en') {
    const missingField = fields.some((field) => !target?.[field]?.trim());
    if (missingField && i18n.en) {
      out.en = i18n.en;
    }
  }
  return out;
}

const SET_I18N_FIELDS = ['title', 'caption'] as const;
const GUIDE_I18N_FIELDS = ['title', 'note', 'piece'] as const;

function projectSetSummary(summary: CuratedSetSummary, lang?: Locale): CuratedSetSummary {
  if (!lang) return summary;
  return {
    ...summary,
    i18n: projectEditorialI18n(summary.i18n, SET_I18N_FIELDS, lang),
  };
}

function projectGuideItem(item: CuratedGuideItem, lang?: Locale): CuratedGuideItem {
  if (!lang) return item;
  return {
    ...item,
    i18n: projectEditorialI18n(item.i18n, GUIDE_I18N_FIELDS, lang),
  };
}

function filterSets(summaries: readonly CuratedSetSummary[], query: SetListQuery): CuratedSetSummary[] {
  const words = query.q ? tokenizeSearch(query.q) : [];
  return summaries.filter((summary) => {
    if (query.featured && !summary.featured) return false;
    if (query.genre && summary.genre !== query.genre) return false;
    if (query.kind && summary.kind !== query.kind) return false;
    if (query.composer && !matchesComposer(summary.composer, query.composer)) return false;
    return matchesSetQuery(summary, words);
  });
}

function filterGuides(items: readonly CuratedGuideItem[], query: GuideListQuery): CuratedGuideItem[] {
  const words = query.q ? tokenizeSearch(query.q) : [];
  return items.filter((item) => {
    if (query.featured && !item.featured) return false;
    if (query.composer && !matchesComposer(item.composer, query.composer)) return false;
    return matchesGuideQuery(item, words);
  });
}

export function querySeedSetsList(query: SetListQuery): CuratedSetListResponse {
  const summaries = seedSetRecords.map((r) => r.summary);
  const filtered = filterSets(summaries, query);
  return {
    items: filtered.map((summary) => projectSetSummary(summary, query.lang)),
    total: summaries.length,
    filteredTotal: filtered.length,
    source: 'seed',
  };
}

export function querySeedSetDetail(id: string): CuratedSetDetail | null {
  const found = seedSetRecords.find((r) => r.summary.id === id);
  if (!found) return null;
  return {
    ...found.summary,
    scoreIds: [...found.scoreIds],
  };
}

export function querySeedGuidesList(query: GuideListQuery): CuratedGuideListResponse {
  const filtered = filterGuides(seedGuideRecords, query);
  return {
    items: filtered.map((item) => projectGuideItem(item, query.lang)),
    total: seedGuideRecords.length,
    filteredTotal: filtered.length,
    source: 'seed',
  };
}

export const editorialSeedRevision = (() => {
  const data = JSON.stringify([seedSetsJson, seedGuidesJson]);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
})();

const SET_SUMMARY_COLS =
  'id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, da_capo, updated_at';

const SET_SUMMARY_COLS_ALIASED =
  's.id, s.kind, s.album_id, s.composer, s.genre, s.featured, s.published, s.sort_order, s.title, s.en_title, s.caption, s.i18n, s.covers, s.volume_count, s.track_count, s.da_capo, s.updated_at';

const GUIDE_COLS =
  'id, score_id, composer, album_id, album_position, featured, published, sort_order, piece_zh, piece_en, title, note, i18n, cover, updated_at';

const GUIDE_COLS_ALIASED =
  'g.id, g.score_id, g.composer, g.album_id, g.album_position, g.featured, g.published, g.sort_order, g.piece_zh, g.piece_en, g.title, g.note, g.i18n, g.cover, g.updated_at';

export function buildSetListQuery(query: SetListQuery): {
  sql: string;
  bindings: unknown[];
} {
  const words = query.q ? [...new Set(tokenizeSearch(query.q))] : [];
  const ftsTerms = words.filter((t) => [...t].length >= 3);
  const composerKey = query.composer ? normalizeComposerKey(query.composer) : undefined;

  if (words.length === 0) {
    const where = ['published = 1'];
    const bindings: unknown[] = [];
    if (query.featured) where.push('featured = 1');
    if (query.genre) {
      where.push('genre = ?');
      bindings.push(query.genre);
    }
    if (query.kind) {
      where.push('kind = ?');
      bindings.push(query.kind);
    }
    if (composerKey !== undefined) {
      where.push('composer_key = ?');
      bindings.push(composerKey);
    }
    return {
      sql: `SELECT ${SET_SUMMARY_COLS}
            FROM catalog_sets
            WHERE ${where.join(' AND ')}
            ORDER BY sort_order ASC, id ASC`,
      bindings,
    };
  }

  const where: string[] = [];
  const bindings: unknown[] = [];
  if (ftsTerms.length > 0) {
    where.push('catalog_set_search_fts MATCH ?');
    bindings.push(ftsTerms.map(quoteFtsTerm).join(' '));
  }
  for (const term of words) {
    where.push('INSTR(ss.search_text, ?) > 0');
    bindings.push(term);
  }
  where.push('s.published = 1');
  if (query.featured) where.push('s.featured = 1');
  if (query.genre) {
    where.push('s.genre = ?');
    bindings.push(query.genre);
  }
  if (query.kind) {
    where.push('s.kind = ?');
    bindings.push(query.kind);
  }
  if (composerKey !== undefined) {
    where.push('s.composer_key = ?');
    bindings.push(composerKey);
  }

  const fromClause =
    ftsTerms.length > 0
      ? `FROM catalog_set_search_fts
         JOIN catalog_set_search ss ON ss.rowid = catalog_set_search_fts.rowid
         JOIN catalog_sets s ON s.id = ss.set_id`
      : `FROM catalog_set_search ss
         JOIN catalog_sets s ON s.id = ss.set_id`;

  return {
    sql: `SELECT ${SET_SUMMARY_COLS_ALIASED}
          ${fromClause}
          WHERE ${where.join(' AND ')}
          ORDER BY s.sort_order ASC, s.id ASC`,
    bindings,
  };
}

export function buildGuideListQuery(query: GuideListQuery): {
  sql: string;
  bindings: unknown[];
} {
  const words = query.q ? [...new Set(tokenizeSearch(query.q))] : [];
  const ftsTerms = words.filter((t) => [...t].length >= 3);
  const composerKey = query.composer ? normalizeComposerKey(query.composer) : undefined;

  if (words.length === 0) {
    const where = ['published = 1'];
    const bindings: unknown[] = [];
    if (query.featured) where.push('featured = 1');
    if (composerKey !== undefined) {
      where.push('composer_key = ?');
      bindings.push(composerKey);
    }
    return {
      sql: `SELECT ${GUIDE_COLS}
            FROM catalog_guides
            WHERE ${where.join(' AND ')}
            ORDER BY sort_order ASC, id ASC`,
      bindings,
    };
  }

  const where: string[] = [];
  const bindings: unknown[] = [];
  if (ftsTerms.length > 0) {
    where.push('catalog_guide_search_fts MATCH ?');
    bindings.push(ftsTerms.map(quoteFtsTerm).join(' '));
  }
  for (const term of words) {
    where.push('INSTR(gs.search_text, ?) > 0');
    bindings.push(term);
  }
  where.push('g.published = 1');
  if (query.featured) where.push('g.featured = 1');
  if (composerKey !== undefined) {
    where.push('g.composer_key = ?');
    bindings.push(composerKey);
  }

  const fromClause =
    ftsTerms.length > 0
      ? `FROM catalog_guide_search_fts
         JOIN catalog_guide_search gs ON gs.rowid = catalog_guide_search_fts.rowid
         JOIN catalog_guides g ON g.id = gs.guide_id`
      : `FROM catalog_guide_search gs
         JOIN catalog_guides g ON g.id = gs.guide_id`;

  return {
    sql: `SELECT ${GUIDE_COLS_ALIASED}
          ${fromClause}
          WHERE ${where.join(' AND ')}
          ORDER BY g.sort_order ASC, g.id ASC`,
    bindings,
  };
}

export async function listSetsFromD1(
  db: D1Database,
  query: SetListQuery,
): Promise<CuratedSetListResponse> {
  const listQuery = buildSetListQuery(query);
  try {
    const [itemsResult, metaResult] = await db.batch([
      db.prepare(listQuery.sql).bind(...listQuery.bindings),
      db.prepare(
        `SELECT COUNT(*) AS total, EXISTS(SELECT 1 FROM catalog_sets) AS seeded
         FROM catalog_sets
         WHERE published = 1`,
      ),
    ]);

    const meta = metaResult.results[0] as { total?: number; seeded?: number } | undefined;
    if (!meta?.seeded) {
      return querySeedSetsList(query);
    }

    const items = (itemsResult.results as SetSummaryRow[]).map((row) =>
      projectSetSummary(rowToSetSummary(row), query.lang),
    );
    return {
      items,
      total: Number(meta.total ?? 0),
      filteredTotal: items.length,
      source: 'd1',
    };
  } catch {
    return querySeedSetsList(query);
  }
}

export async function getSetDetailFromD1(
  db: D1Database,
  id: string,
): Promise<CuratedSetDetail | null> {
  if (!EDITORIAL_ID_PATTERN.test(id)) return null;
  try {
    const [detailResult, seededResult] = await db.batch([
      db
        .prepare(
          `SELECT id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, score_ids, da_capo, updated_at
           FROM catalog_sets
           WHERE id = ? AND published = 1`,
        )
        .bind(id),
      db.prepare('SELECT EXISTS(SELECT 1 FROM catalog_sets) AS seeded'),
    ]);

    const row = detailResult.results[0] as SetDetailRow | undefined;
    if (!row) {
      const seededRow = seededResult.results[0] as { seeded?: number } | undefined;
      return seededRow?.seeded ? null : querySeedSetDetail(id);
    }
    return rowToSetDetail(row);
  } catch {
    return querySeedSetDetail(id);
  }
}

export async function listGuidesFromD1(
  db: D1Database,
  query: GuideListQuery,
): Promise<CuratedGuideListResponse> {
  const listQuery = buildGuideListQuery(query);
  try {
    const [itemsResult, metaResult] = await db.batch([
      db.prepare(listQuery.sql).bind(...listQuery.bindings),
      db.prepare(
        `SELECT COUNT(*) AS total, EXISTS(SELECT 1 FROM catalog_guides) AS seeded
         FROM catalog_guides
         WHERE published = 1`,
      ),
    ]);

    const meta = metaResult.results[0] as { total?: number; seeded?: number } | undefined;
    if (!meta?.seeded) {
      return querySeedGuidesList(query);
    }

    const items = (itemsResult.results as GuideRow[]).map((row) =>
      projectGuideItem(rowToGuideItem(row), query.lang),
    );
    return {
      items,
      total: Number(meta.total ?? 0),
      filteredTotal: items.length,
      source: 'd1',
    };
  } catch {
    return querySeedGuidesList(query);
  }
}
