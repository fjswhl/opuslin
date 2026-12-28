import { allComposerSearchAliases } from '../catalog/composerLocales';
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

const GENRE_SEARCH_ALIASES: Record<string, string[]> = {
  nocturne: ['夜曲', 'nocturnes', 'ノクターン', '녹턴', 'notturno'],
  sonata: ['奏鸣曲', '奏鳴曲', 'sonatas', 'sonatina', 'sonatinas', '小奏鸣曲', '小奏鳴曲', 'ソナタ', '소나타'],
  prelude: ['前奏曲', 'preludes', 'préludes', 'プレリュード', '전주곡'],
  suite: ['组曲', '組曲', 'suites', 'partita', 'partitas', '帕蒂塔', '모음곡'],
  study: ['练习曲', '練習曲', 'etude', 'etudes', 'étude', 'études', 'エチュード', '연습곡'],
  variation: ['变奏曲', '變奏曲', 'variations', '変奏曲', '변주곡'],
  impromptu: ['即兴曲', '即興曲', 'impromptus', '즉흥곡'],
};

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeComposerKey(value: string): string {
  return value
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{Script=Latin}+/gu, (word) => word.normalize('NFKD').replace(/\p{M}/gu, ''))
    .replaceAll('ł', 'l')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesComposer(itemComposer: string, queryComposer: string): boolean {
  return normalizeComposerKey(itemComposer) === normalizeComposerKey(queryComposer);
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

const SEEDED_TABLE_TTL_MS = 5 * 60 * 1000;

export const editorialSeedRevision = (() => {
  const data = JSON.stringify([seedSetsJson, seedGuidesJson]);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
})();

interface CachedSeededState {
  expires: number;
  seeded: boolean;
}

const seededSetsCache = new WeakMap<D1Database, CachedSeededState>();
const seededGuidesCache = new WeakMap<D1Database, CachedSeededState>();

async function hasSeededSetsTable(db: D1Database): Promise<boolean> {
  const cached = seededSetsCache.get(db);
  if (cached && cached.seeded && Date.now() < cached.expires) return true;
  try {
    const count = await db.prepare('SELECT COUNT(*) AS n FROM catalog_sets').first<number>('n');
    const seeded = typeof count === 'number' && count > 0;
    if (seeded) {
      seededSetsCache.set(db, { seeded: true, expires: Date.now() + SEEDED_TABLE_TTL_MS });
    } else {
      seededSetsCache.delete(db);
    }
    return seeded;
  } catch {
    seededSetsCache.delete(db);
    return false;
  }
}

async function hasSeededGuidesTable(db: D1Database): Promise<boolean> {
  const cached = seededGuidesCache.get(db);
  if (cached && cached.seeded && Date.now() < cached.expires) return true;
  try {
    const count = await db.prepare('SELECT COUNT(*) AS n FROM catalog_guides').first<number>('n');
    const seeded = typeof count === 'number' && count > 0;
    if (seeded) {
      seededGuidesCache.set(db, { seeded: true, expires: Date.now() + SEEDED_TABLE_TTL_MS });
    } else {
      seededGuidesCache.delete(db);
    }
    return seeded;
  } catch {
    seededGuidesCache.delete(db);
    return false;
  }
}

export async function listSetsFromD1(
  db: D1Database,
  query: SetListQuery,
): Promise<CuratedSetListResponse> {
  if (!(await hasSeededSetsTable(db))) {
    return querySeedSetsList(query);
  }

  const { results } = await db
    .prepare(
      `SELECT id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, da_capo, updated_at
       FROM catalog_sets
       WHERE published = 1
       ORDER BY sort_order ASC, id ASC`,
    )
    .all<SetSummaryRow>();

  const summaries = results.map(rowToSetSummary);
  const filtered = filterSets(summaries, query);

  return {
    items: filtered.map((summary) => projectSetSummary(summary, query.lang)),
    total: summaries.length,
    filteredTotal: filtered.length,
    source: 'd1',
  };
}

export async function getSetDetailFromD1(
  db: D1Database,
  id: string,
): Promise<CuratedSetDetail | null> {
  if (!EDITORIAL_ID_PATTERN.test(id)) return null;
  if (!(await hasSeededSetsTable(db))) {
    return querySeedSetDetail(id);
  }

  const row = await db
    .prepare(
      `SELECT id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, score_ids, da_capo, updated_at
       FROM catalog_sets
       WHERE id = ? AND published = 1`,
    )
    .bind(id)
    .first<SetDetailRow>();
  if (!row) return null;

  return rowToSetDetail(row);
}

export async function listGuidesFromD1(
  db: D1Database,
  query: GuideListQuery,
): Promise<CuratedGuideListResponse> {
  if (!(await hasSeededGuidesTable(db))) {
    return querySeedGuidesList(query);
  }

  const { results } = await db
    .prepare(
      `SELECT id, score_id, composer, album_id, album_position, featured, published, sort_order, piece_zh, piece_en, title, note, i18n, cover, updated_at
       FROM catalog_guides
       WHERE published = 1
       ORDER BY sort_order ASC, id ASC`,
    )
    .all<GuideRow>();

  const items = results.map(rowToGuideItem);
  const filtered = filterGuides(items, query);

  return {
    items: filtered.map((item) => projectGuideItem(item, query.lang)),
    total: items.length,
    filteredTotal: filtered.length,
    source: 'd1',
  };
}
