import { localizeCatalogText } from '../../../catalog/composerLocales';
import type { PlaylistCategoryId } from '../../../catalog/curatedPlaylists';
import type {
  PlaylistCover,
  PlaylistDetail as CuratedPlaylist,
  PlaylistI18nEntry,
  PlaylistListResponse as CuratedPlaylistListResponse,
  PlaylistSummary as CuratedPlaylistSummary,
  PlaylistTrack as CuratedPlaylistTrack,
} from '../../../catalog/playlistTypes';
import { buildOrderedPlaylist, buildShuffledPlaylist, type PlaylistCandidate } from '../../engine/playlist';
import { composerName } from '../../engine/presets';
import { isChineseLocale, t, type Locale, type MessageKey } from '../../i18n';
import { playlistHref } from '../../navigation';
import type { AlbumPlayback } from '../../store/useScoreStore';

export type {
  PlaylistCategoryId,
  PlaylistI18nEntry,
  PlaylistCover,
  CuratedPlaylistTrack,
  CuratedPlaylistSummary,
  CuratedPlaylist,
  CuratedPlaylistListResponse,
};

export const PLAYLIST_CATEGORY_KEYS: Record<PlaylistCategoryId, MessageKey> = {
  essentials: '经典必听',
  mood: '场景心境',
  style: '风格漫游',
  learning: '学琴与亲子',
};

export function playlistCategoryLabel(category: string): string {
  if (Object.hasOwn(PLAYLIST_CATEGORY_KEYS, category)) {
    return t(PLAYLIST_CATEGORY_KEYS[category as PlaylistCategoryId]);
  }
  return category;
}

/**
 * Resolve playlist editorial copy across all 7 locales.
 * Prefers server-delivered `i18n` payloads so future admin-created playlists
 * render in every language without a frontend rebuild, and falls back cleanly
 * to the bundled dictionary or Traditional Chinese conversion when absent.
 */
export function localizePlaylistText(
  playlist: Pick<CuratedPlaylistSummary, 'title' | 'tagline' | 'i18n'> & { description?: string },
  field: 'title' | 'tagline' | 'description',
  locale: Locale,
): string {
  const base = playlist[field] ?? '';
  if (!base) return '';
  if (locale === 'zh-CN') return base;
  const serverLocalized = playlist.i18n?.[locale]?.[field];
  if (serverLocalized) return serverLocalized;
  const translated = t(base as MessageKey);
  if (translated !== base) return translated;
  if (locale === 'zh-TW') return localizeCatalogText(base, 'zh-TW');
  return playlist.i18n?.en?.[field] ?? base;
}

export function localizePlaylistTrack(track: CuratedPlaylistTrack, locale: Locale) {
  const chinese = isChineseLocale(locale);
  const title = chinese ? localizeCatalogText(track.titleZh, locale) : track.titleEn || track.titleZh;
  const secondaryTitle = chinese && track.titleEn && track.titleEn !== title ? track.titleEn : '';
  const subtitle = chinese
    ? (track.subtitleZh ? localizeCatalogText(track.subtitleZh, locale) : '')
    : (track.subtitleEn || track.subtitleZh || '');
  return {
    title,
    secondaryTitle,
    subtitle,
    artist: composerName(track.composer),
  };
}

export function formatTrackSeconds(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function buildCuratedPlaylistQueue(
  playlist: CuratedPlaylist,
  locale: Locale,
  options?: { shuffle?: boolean; startId?: string },
): { startId: string; playback: AlbumPlayback } | null {
  const candidates: PlaylistCandidate[] = playlist.tracks.map((track) => {
    const info = localizePlaylistTrack(track, locale);
    return {
      id: track.id,
      title: info.title,
      subtitle: info.artist,
      composer: track.composer,
    };
  });
  const title = localizePlaylistText(playlist, 'title', locale);
  const href = playlistHref(playlist.id);

  if (options?.shuffle) {
    const built = buildShuffledPlaylist(candidates, {
      title,
      href,
      maxSize: candidates.length,
      diversifyComposers: playlist.composerCount > 2,
      startId: options.startId,
    });
    if (!built) return null;
    return { startId: built.startId, playback: built };
  }

  const built = buildOrderedPlaylist(candidates, {
    title,
    href,
    maxSize: candidates.length,
    startId: options?.startId,
  });
  if (!built) return null;
  return { startId: built.startId, playback: built };
}

function isPlaylistSummary(value: unknown): value is CuratedPlaylistSummary {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.category === 'string' &&
    typeof item.title === 'string' &&
    Array.isArray(item.covers)
  );
}

function isPlaylistListResponse(value: unknown): value is CuratedPlaylistListResponse {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  if (
    !Array.isArray(obj.items) ||
    typeof obj.total !== 'number' ||
    !Array.isArray(obj.categories)
  ) {
    return false;
  }
  return obj.items.every(isPlaylistSummary);
}

function isPlaylistDetail(value: unknown): value is CuratedPlaylist {
  if (!isPlaylistSummary(value)) return false;
  const obj = value as unknown as Record<string, unknown>;
  if (!Array.isArray(obj.tracks)) return false;
  return obj.tracks.every(
    (track) =>
      Boolean(track) &&
      typeof track === 'object' &&
      typeof (track as Record<string, unknown>).id === 'string' &&
      typeof (track as Record<string, unknown>).composer === 'string',
  );
}

const CLIENT_CACHE_TTL_MS = 60_000;
const MAX_LIST_CACHE_ENTRIES = 32;
const MAX_DETAIL_CACHE_ENTRIES = 48;
const listCache = new Map<string, { expires: number; data: CuratedPlaylistListResponse }>();
const detailCache = new Map<string, { expires: number; data: CuratedPlaylist }>();
const inflightList = new Map<string, Promise<CuratedPlaylistListResponse>>();
const inflightDetail = new Map<string, Promise<CuratedPlaylist | null>>();
let cacheGeneration = 0;

function getCached<T>(map: Map<string, { expires: number; data: T }>, key: string): T | undefined {
  const entry = map.get(key);
  if (!entry) return undefined;
  if (entry.expires <= Date.now()) {
    map.delete(key);
    return undefined;
  }
  // Refresh LRU recency on hit.
  map.delete(key);
  map.set(key, entry);
  return entry.data;
}

function setCached<T>(
  map: Map<string, { expires: number; data: T }>,
  key: string,
  data: T,
  maxSize: number,
) {
  map.delete(key);
  map.set(key, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data });
  while (map.size > maxSize) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

export function clearPlaylistClientCache() {
  cacheGeneration += 1;
  listCache.clear();
  detailCache.clear();
  inflightList.clear();
  inflightDetail.clear();
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pianora:sw-updated', () => {
    clearPlaylistClientCache();
  });
}

export interface PlaylistFetchOptions {
  bypassCache?: boolean;
}

export async function fetchCuratedPlaylists(
  query?: { featured?: boolean; category?: string; q?: string; lang?: Locale },
  signal?: AbortSignal,
  options?: PlaylistFetchOptions,
): Promise<CuratedPlaylistListResponse> {
  signal?.throwIfAborted();
  const params = new URLSearchParams();
  if (query?.featured) params.set('featured', '1');
  if (query?.category) params.set('category', query.category);
  const q = query?.q?.trim();
  if (q) params.set('q', q);
  if (query?.lang) params.set('lang', query.lang);
  params.sort();
  const path = '/api/catalog/playlists' + (params.size ? '?' + params.toString() : '');
  const bypassCache = Boolean(options?.bypassCache);

  if (!bypassCache) {
    const cached = getCached(listCache, path);
    if (cached) return cached;
  }

  let job = !bypassCache ? inflightList.get(path) : undefined;
  if (!job) {
    const generation = cacheGeneration;
    const request = bypassCache ? fetch(path, { cache: 'reload' }) : fetch(path);
    job = request
      .then(async (response) => {
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Playlists HTTP ' + response.status);
        }
        const data: unknown = await response.json();
        if (!isPlaylistListResponse(data)) {
          throw new Error('Invalid playlists payload');
        }
        if (generation === cacheGeneration) {
          setCached(listCache, path, data, MAX_LIST_CACHE_ENTRIES);
        }
        return data;
      })
      .finally(() => {
        if (inflightList.get(path) === job) {
          inflightList.delete(path);
        }
      });
    if (!bypassCache) {
      inflightList.set(path, job);
    }
  }
  const result = await job;
  signal?.throwIfAborted();
  return result;
}

export async function fetchCuratedPlaylist(
  id: string,
  signal?: AbortSignal,
  options?: PlaylistFetchOptions,
): Promise<CuratedPlaylist | null> {
  signal?.throwIfAborted();
  const bypassCache = Boolean(options?.bypassCache);

  if (!bypassCache) {
    const cached = getCached(detailCache, id);
    if (cached) return cached;
  }

  let job = !bypassCache ? inflightDetail.get(id) : undefined;
  if (!job) {
    const generation = cacheGeneration;
    const path = '/api/catalog/playlists/' + encodeURIComponent(id);
    const request = bypassCache ? fetch(path, { cache: 'reload' }) : fetch(path);
    job = request
      .then(async (response) => {
        if (response.status === 404) {
          detailCache.delete(id);
          return null;
        }
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Playlist detail HTTP ' + response.status);
        }
        const data: unknown = await response.json();
        if (!isPlaylistDetail(data)) {
          throw new Error('Invalid playlist detail payload');
        }
        if (generation === cacheGeneration) {
          setCached(detailCache, id, data, MAX_DETAIL_CACHE_ENTRIES);
        }
        return data;
      })
      .finally(() => {
        if (inflightDetail.get(id) === job) {
          inflightDetail.delete(id);
        }
      });
    if (!bypassCache) {
      inflightDetail.set(id, job);
    }
  }
  const result = await job;
  signal?.throwIfAborted();
  return result;
}
