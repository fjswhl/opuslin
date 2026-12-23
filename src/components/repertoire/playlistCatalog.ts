import { localizeCatalogText } from '../../../catalog/composerLocales';
import type { PlaylistCategoryId } from '../../../catalog/curatedPlaylists';
import { buildOrderedPlaylist, buildShuffledPlaylist, type PlaylistCandidate } from '../../engine/playlist';
import { composerName } from '../../engine/presets';
import { isChineseLocale, t, type Locale, type MessageKey } from '../../i18n';
import { playlistHref } from '../../navigation';
import type { AlbumPlayback } from '../../store/useScoreStore';
import type { EditionArt } from '../records/coverDesign';

export type { PlaylistCategoryId };

export interface PlaylistI18nEntry {
  title?: string;
  tagline?: string;
  description?: string;
}

export interface PlaylistCover {
  albumId: string;
  title: string;
  subtitle: string;
  art?: EditionArt;
}

export interface CuratedPlaylistTrack {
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

export interface CuratedPlaylistSummary {
  id: string;
  category: string;
  featured: boolean;
  sortOrder?: number;
  title: string;
  tagline: string;
  i18n?: Record<string, PlaylistI18nEntry>;
  accent: string;
  trackCount: number;
  composerCount: number;
  estimatedMinutes: number;
  updatedAt?: number;
  covers: readonly PlaylistCover[];
}

export interface CuratedPlaylist extends CuratedPlaylistSummary {
  description: string;
  tracks: readonly CuratedPlaylistTrack[];
  related?: readonly CuratedPlaylistSummary[];
}

export interface CuratedPlaylistListResponse {
  items: readonly CuratedPlaylistSummary[];
  total: number;
  filteredTotal: number;
  categories: readonly { id: string; count: number }[];
  uniqueTracks: number;
  source?: 'd1' | 'seed';
}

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

const CLIENT_CACHE_TTL_MS = 60_000;
const listCache = new Map<string, { expires: number; data: CuratedPlaylistListResponse }>();
const detailCache = new Map<string, { expires: number; data: CuratedPlaylist | null }>();
const inflightList = new Map<string, Promise<CuratedPlaylistListResponse>>();
const inflightDetail = new Map<string, Promise<CuratedPlaylist | null>>();

export function clearPlaylistClientCache() {
  listCache.clear();
  detailCache.clear();
}

export async function fetchCuratedPlaylists(
  query?: { featured?: boolean; category?: string; q?: string },
  signal?: AbortSignal,
): Promise<CuratedPlaylistListResponse> {
  const params = new URLSearchParams();
  if (query?.featured) params.set('featured', '1');
  if (query?.category) params.set('category', query.category);
  const q = query?.q?.trim();
  if (q) params.set('q', q);
  params.sort();
  const path = '/api/catalog/playlists' + (params.size ? '?' + params.toString() : '');

  const cached = listCache.get(path);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  let job = inflightList.get(path);
  if (!job) {
    job = fetch(path)
      .then(async (response) => {
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Playlists HTTP ' + response.status);
        }
        const data = (await response.json()) as CuratedPlaylistListResponse;
        listCache.set(path, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data });
        if (listCache.size > 32) listCache.delete(listCache.keys().next().value!);
        return data;
      })
      .finally(() => {
        inflightList.delete(path);
      });
    inflightList.set(path, job);
  }
  const result = await job;
  signal?.throwIfAborted();
  return result;
}

export async function fetchCuratedPlaylist(
  id: string,
  signal?: AbortSignal,
): Promise<CuratedPlaylist | null> {
  const cached = detailCache.get(id);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  let job = inflightDetail.get(id);
  if (!job) {
    const path = '/api/catalog/playlists/' + encodeURIComponent(id);
    job = fetch(path)
      .then(async (response) => {
        if (response.status === 404) {
          detailCache.set(id, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data: null });
          return null;
        }
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Playlist detail HTTP ' + response.status);
        }
        const data = (await response.json()) as CuratedPlaylist;
        detailCache.set(id, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data });
        if (detailCache.size > 48) detailCache.delete(detailCache.keys().next().value!);
        return data;
      })
      .finally(() => {
        inflightDetail.delete(id);
      });
    inflightDetail.set(id, job);
  }
  const result = await job;
  signal?.throwIfAborted();
  return result;
}
