import { localizeCatalogText } from '../../../catalog/composerLocales';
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
} from '../../../catalog/editorialTypes';
import { formatMessage, type Locale, type MessageKey } from '../../i18n/catalog';

export type {
  CuratedSetKind,
  EditorialSetI18nEntry,
  EditorialGuideI18nEntry,
  CuratedSetSummary,
  CuratedSetDetail,
  CuratedSetListResponse,
  CuratedGuideItem,
  CuratedGuideListResponse,
  PlaylistCover,
};

export interface CuratedSetListQuery {
  featured?: boolean;
  genre?: string;
  composer?: string;
  kind?: CuratedSetKind;
  q?: string;
}

export interface CuratedGuideListQuery {
  featured?: boolean;
  composer?: string;
  q?: string;
}

const CURATED_SETS_HEADING: Record<Locale, string> = {
  'zh-CN': '精选套曲',
  'zh-TW': '精選套曲',
  en: 'Curated Complete Sets',
  ja: '厳選全曲集',
  ko: '엄선 전곡집',
  de: 'Ausgewählte Gesamtzyklen',
  fr: 'Intégrales sélectionnées',
};

export function curatedSetsHeading(locale: Locale): string {
  return CURATED_SETS_HEADING[locale] ?? CURATED_SETS_HEADING.en;
}

export function setHref(set: Pick<CuratedSetSummary, 'albumId' | 'id'>): string {
  return '/albums/' + encodeURIComponent(set.albumId || set.id);
}

export function guideHref(guide: Pick<CuratedGuideItem, 'albumId' | 'position'>): string {
  const base = '/albums/' + encodeURIComponent(guide.albumId);
  return guide.position ? `${base}?track=${guide.position}` : base;
}

/**
 * Resolve curated complete-set copy across all 7 locales.
 * Prefers server-delivered `i18n` payloads so editorial updates work in every
 * language without touching `src/i18n/*`, falling back cleanly to registered
 * dictionaries, Traditional Chinese conversion, English, or the base copy.
 */
export function localizeSetText(
  set: Pick<CuratedSetSummary, 'title' | 'enTitle' | 'caption' | 'i18n'>,
  field: 'title' | 'caption',
  locale: Locale,
): string {
  const base = set[field] ?? '';
  if (locale === 'zh-CN') {
    return base || (field === 'title' ? (set.enTitle ?? '') : '');
  }
  const serverLocalized = set.i18n?.[locale]?.[field]?.trim();
  if (serverLocalized) return serverLocalized;
  if (base) {
    const translated = formatMessage(locale, base as MessageKey);
    if (translated !== base) return translated;
  }
  if (locale === 'zh-TW') {
    return base ? localizeCatalogText(base, 'zh-TW') : field === 'title' ? (set.enTitle ?? '') : '';
  }
  const enLocalized = set.i18n?.en?.[field]?.trim();
  if (enLocalized) return enLocalized;
  if (field === 'title' && set.enTitle) return set.enTitle;
  return base;
}

/**
 * Resolve score-following listening-guide copy across all 7 locales.
 */
export function localizeGuideText(
  guide: Pick<CuratedGuideItem, 'title' | 'note' | 'pieceZh' | 'pieceEn' | 'i18n'>,
  field: 'title' | 'note' | 'piece',
  locale: Locale,
): string {
  const base = field === 'piece' ? (guide.pieceZh ?? '') : (guide[field] ?? '');
  if (locale === 'zh-CN') {
    return base || (field === 'piece' ? (guide.pieceEn ?? '') : '');
  }
  const serverLocalized = guide.i18n?.[locale]?.[field]?.trim();
  if (serverLocalized) return serverLocalized;
  if (base) {
    const translated = formatMessage(locale, base as MessageKey);
    if (translated !== base) return translated;
  }
  if (locale === 'zh-TW') {
    return base
      ? localizeCatalogText(base, 'zh-TW')
      : field === 'piece'
        ? (guide.pieceEn ?? '')
        : '';
  }
  const enLocalized = guide.i18n?.en?.[field]?.trim();
  if (enLocalized) return enLocalized;
  if (field === 'piece' && guide.pieceEn) return guide.pieceEn;
  return base;
}

function isCuratedSetListResponse(value: unknown): value is CuratedSetListResponse {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  if (!Array.isArray(obj.items) || typeof obj.total !== 'number') return false;
  if ('categories' in obj || 'uniqueTracks' in obj) return false;
  return obj.items.every(
    (item) =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as Record<string, unknown>).id === 'string' &&
      typeof (item as Record<string, unknown>).albumId === 'string' &&
      typeof (item as Record<string, unknown>).composer === 'string' &&
      Array.isArray((item as Record<string, unknown>).covers),
  );
}

function isCuratedSetDetail(value: unknown): value is CuratedSetDetail {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' && typeof obj.albumId === 'string' && Array.isArray(obj.scoreIds)
  );
}

function isCuratedGuideListResponse(value: unknown): value is CuratedGuideListResponse {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  if (!Array.isArray(obj.items) || typeof obj.total !== 'number') return false;
  if ('categories' in obj || 'uniqueTracks' in obj) return false;
  return obj.items.every(
    (item) =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as Record<string, unknown>).scoreId === 'string' &&
      typeof (item as Record<string, unknown>).albumId === 'string' &&
      Boolean((item as Record<string, unknown>).cover) &&
      typeof ((item as Record<string, unknown>).cover as Record<string, unknown>).albumId ===
        'string',
  );
}

const CLIENT_CACHE_TTL_MS = 60_000;
const setsListCache = new Map<string, { expires: number; data: CuratedSetListResponse }>();
const setDetailCache = new Map<string, { expires: number; data: CuratedSetDetail | null }>();
const guidesListCache = new Map<string, { expires: number; data: CuratedGuideListResponse }>();
const inflightSetsList = new Map<string, Promise<CuratedSetListResponse>>();
const inflightSetDetail = new Map<string, Promise<CuratedSetDetail | null>>();
const inflightGuidesList = new Map<string, Promise<CuratedGuideListResponse>>();

export function clearEditorialClientCache() {
  setsListCache.clear();
  setDetailCache.clear();
  guidesListCache.clear();
}

export async function fetchCuratedSets(
  query?: CuratedSetListQuery,
  signal?: AbortSignal,
): Promise<CuratedSetListResponse> {
  signal?.throwIfAborted();
  const params = new URLSearchParams();
  if (query?.featured) params.set('featured', '1');
  if (query?.genre) params.set('genre', query.genre);
  if (query?.composer) params.set('composer', query.composer);
  if (query?.kind) params.set('kind', query.kind);
  const q = query?.q?.trim();
  if (q) params.set('q', q);
  params.sort();
  const path = '/api/catalog/sets' + (params.size ? '?' + params.toString() : '');

  const cached = setsListCache.get(path);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  let job = inflightSetsList.get(path);
  if (!job) {
    job = fetch(path)
      .then(async (response) => {
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Sets HTTP ' + response.status);
        }
        const data: unknown = await response.json();
        if (!isCuratedSetListResponse(data)) {
          throw new Error('Invalid sets payload');
        }
        setsListCache.set(path, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data });
        if (setsListCache.size > 32) setsListCache.delete(setsListCache.keys().next().value!);
        return data;
      })
      .finally(() => {
        inflightSetsList.delete(path);
      });
    inflightSetsList.set(path, job);
  }
  const result = await job;
  signal?.throwIfAborted();
  return result;
}

export async function fetchCuratedSetDetail(
  id: string,
  signal?: AbortSignal,
): Promise<CuratedSetDetail | null> {
  signal?.throwIfAborted();
  const cached = setDetailCache.get(id);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  let job = inflightSetDetail.get(id);
  if (!job) {
    const path = '/api/catalog/sets/' + encodeURIComponent(id);
    job = fetch(path)
      .then(async (response) => {
        if (response.status === 404) {
          setDetailCache.set(id, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data: null });
          return null;
        }
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Set detail HTTP ' + response.status);
        }
        const data: unknown = await response.json();
        if (!isCuratedSetDetail(data)) {
          throw new Error('Invalid set detail payload');
        }
        setDetailCache.set(id, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data });
        if (setDetailCache.size > 48) setDetailCache.delete(setDetailCache.keys().next().value!);
        return data;
      })
      .finally(() => {
        inflightSetDetail.delete(id);
      });
    inflightSetDetail.set(id, job);
  }
  const result = await job;
  signal?.throwIfAborted();
  return result;
}

export async function fetchCuratedGuides(
  query?: CuratedGuideListQuery,
  signal?: AbortSignal,
): Promise<CuratedGuideListResponse> {
  signal?.throwIfAborted();
  const params = new URLSearchParams();
  if (query?.featured) params.set('featured', '1');
  if (query?.composer) params.set('composer', query.composer);
  const q = query?.q?.trim();
  if (q) params.set('q', q);
  params.sort();
  const path = '/api/catalog/guides' + (params.size ? '?' + params.toString() : '');

  const cached = guidesListCache.get(path);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  let job = inflightGuidesList.get(path);
  if (!job) {
    job = fetch(path)
      .then(async (response) => {
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Guides HTTP ' + response.status);
        }
        const data: unknown = await response.json();
        if (!isCuratedGuideListResponse(data)) {
          throw new Error('Invalid guides payload');
        }
        guidesListCache.set(path, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data });
        if (guidesListCache.size > 32) guidesListCache.delete(guidesListCache.keys().next().value!);
        return data;
      })
      .finally(() => {
        inflightGuidesList.delete(path);
      });
    inflightGuidesList.set(path, job);
  }
  const result = await job;
  signal?.throwIfAborted();
  return result;
}
