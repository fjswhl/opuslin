import { useEffect, useState } from 'react';
import { localizeCatalogText } from '../../../catalog/composerLocales';
import { isChineseLocale, type Locale } from '../../i18n';
import { useScoreStore } from '../../store/useScoreStore';
import type { EditionArt } from '../records/coverDesign';
import type { Work } from './types';

export type Edition = Work['scores'][number];
export interface Track {
  name?: string;
  en?: string;
  page?: number;
  style?: string;
  source?: Album;
  label?: string;
  scores: Edition[];
  notices?: Record<string, [source: string, license: string]>;
}
export interface Album {
  id: string;
  composer: string;
  name: string;
  en: string;
  tracked: boolean;
  tracks: Track[];
  daCapo?: boolean;
  whole?: Edition[];
  excerpt?: Edition[];
  cycle?: {
    id: string;
    name: string;
    en: string;
    order: number;
    members: { position: number; label: string }[];
  };
  aliases?: string[];
  searchAliases?: string[];
  collections?: string[];
  art?: EditionArt;
}

export function albumArt(album: Album, scoreId?: string) {
  return {
    scoreId,
    albumId: album.id,
    art: album.art,
    title: album.composer,
    subtitle: album.en || album.name,
  };
}

function isZh(localeOrFlag: Locale | boolean): boolean {
  return typeof localeOrFlag === 'boolean' ? localeOrFlag : isChineseLocale(localeOrFlag);
}
function localizedZh(text: string, localeOrFlag: Locale | boolean): string {
  return typeof localeOrFlag === 'string' ? localizeCatalogText(text, localeOrFlag) : text;
}

export function albumTitle(album: Pick<Album, 'name' | 'en'>, locale: Locale | boolean) {
  return isZh(locale) || !album.en ? localizedZh(album.name, locale) : album.en;
}
export function scoreTitle(score: Edition, locale: Locale | boolean) {
  return isZh(locale) || !score[2] ? localizedZh(score[1], locale) : score[2];
}
export function trackTitle(track: Track, locale: Locale | boolean) {
  if (isZh(locale) && track.scores[0]?.[0] === 'mutopia_509')
    return localizedZh('E 小调第 19 夜曲', locale);
  if (isZh(locale) && track.scores[0]?.[0] === 'schumann_traumerei')
    return localizedZh('梦幻曲', locale);
  if (track.name) return isZh(locale) ? localizedZh(track.name, locale) : track.en || track.name;
  return scoreTitle(track.scores[0], locale);
}
export function albumHref(album: Pick<Album, 'id'>) {
  return '/albums/' + album.id;
}
export function albumSize(album: Album) {
  let count = 0;
  for (const track of album.tracks) if (track.scores.length > 0) count++;
  return count;
}

// Hook for albumIndex.ts to expose the full in-memory index once loaded so
// shard lookups resolve synchronously with zero network traffic.
export interface LoadedAlbumMaps {
  byId: ReadonlyMap<string, Album>;
  byScore: ReadonlyMap<string, Album>;
}
let fullIndexMaps: LoadedAlbumMaps | undefined;
export function setLoadedAlbumMaps(maps: LoadedAlbumMaps | undefined) {
  fullIndexMaps = maps;
}

// Static lookup shards for single-score and saved-list consumers so non-browse
// routes never download the full albums.json + openings.json index.
const SCORE_SHARD_COUNT = 24;
const ALBUM_SHARD_COUNT = 39;

const utf8Encoder = new TextEncoder();
export function albumShardHash(value: string): number {
  let hash = 0x811c9dc5;
  const bytes = utf8Encoder.encode(value);
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function scoreShardFile(key: string) {
  return `s${(albumShardHash(key) % SCORE_SHARD_COUNT).toString(16).padStart(2, '0')}.json`;
}
function albumShardFile(albumId: string) {
  return `a${(albumShardHash(albumId) % ALBUM_SHARD_COUNT).toString(16).padStart(2, '0')}.json`;
}

const scoreShardData = new Map<string, Record<string, string>>();
const scoreShardInflight = new Map<string, Promise<Record<string, string>>>();
const albumShardData = new Map<string, Record<string, Album>>();
const albumShardInflight = new Map<string, Promise<Record<string, Album>>>();
const albumCache = new Map<string, Album | null>();
const scoreAlbumCache = new Map<string, Album | null>();

function fetchShardJson<T>(
  file: string,
  cache: Map<string, T>,
  inflight: Map<string, Promise<T>>,
): Promise<T> {
  const hit = cache.get(file);
  if (hit) return Promise.resolve(hit);
  const existing = inflight.get(file);
  if (existing) return existing;
  const pending = import('./albumShardUrls')
    .then(({ getAlbumShardUrl }) => {
      const url = getAlbumShardUrl(file);
      if (!url) throw new Error('Missing album shard: ' + file);
      return fetch(url);
    })
    .then((response) => {
      if (!response.ok) throw Error('Album shard HTTP ' + response.status);
      return response.json() as Promise<T>;
    })
    .then((data) => {
      cache.set(file, data);
      return data;
    })
    .finally(() => {
      inflight.delete(file);
    });
  inflight.set(file, pending);
  return pending;
}

function rememberAlbum(album: Album) {
  albumCache.set(album.id, album);
  for (const track of album.tracks) {
    for (const [id] of track.scores) scoreAlbumCache.set(id, album);
  }
  if (album.whole) for (const [id] of album.whole) scoreAlbumCache.set(id, album);
  if (album.excerpt) for (const [id] of album.excerpt) scoreAlbumCache.set(id, album);
}

function peekScoreAlbum(scoreId?: string, albumId?: string): Album | null | undefined {
  if (fullIndexMaps) {
    if (albumId) return fullIndexMaps.byId.get(albumId) ?? null;
    if (scoreId) return fullIndexMaps.byScore.get(scoreId) ?? null;
    return null;
  }
  if (albumId) return albumCache.get(albumId);
  if (scoreId) return scoreAlbumCache.get(scoreId);
  return null;
}

export async function loadScoreAlbum(
  scoreId?: string,
  albumId?: string,
): Promise<Album | undefined> {
  const cached = peekScoreAlbum(scoreId, albumId);
  if (cached !== undefined) return cached ?? undefined;
  if (albumId) {
    const albumShard = await fetchShardJson(
      albumShardFile(albumId),
      albumShardData,
      albumShardInflight,
    );
    const direct = albumShard[albumId];
    if (direct) {
      rememberAlbum(direct);
      return direct;
    }
    const aliasShard = await fetchShardJson(
      scoreShardFile(albumId),
      scoreShardData,
      scoreShardInflight,
    );
    const canonicalId = aliasShard[albumId];
    if (canonicalId) {
      const targetShard = await fetchShardJson(
        albumShardFile(canonicalId),
        albumShardData,
        albumShardInflight,
      );
      const aliased = targetShard[canonicalId];
      if (aliased) {
        rememberAlbum(aliased);
        albumCache.set(albumId, aliased);
        return aliased;
      }
    }
    const cyclesShard = await fetchShardJson('cycles.json', albumShardData, albumShardInflight);
    const cycle = cyclesShard[albumId];
    if (cycle) {
      albumCache.set(albumId, cycle);
      return cycle;
    }
    albumCache.set(albumId, null);
    return undefined;
  }
  if (!scoreId) return undefined;
  const scoreShard = await fetchShardJson(
    scoreShardFile(scoreId),
    scoreShardData,
    scoreShardInflight,
  );
  const targetId = scoreShard[scoreId];
  if (!targetId) {
    scoreAlbumCache.set(scoreId, null);
    return undefined;
  }
  const existing = albumCache.get(targetId);
  if (existing !== undefined) {
    scoreAlbumCache.set(scoreId, existing);
    return existing ?? undefined;
  }
  const albumShard = await fetchShardJson(
    albumShardFile(targetId),
    albumShardData,
    albumShardInflight,
  );
  const album = albumShard[targetId];
  if (album) {
    rememberAlbum(album);
    return album;
  }
  scoreAlbumCache.set(scoreId, null);
  return undefined;
}

export function useScoreAlbum(scoreId?: string, albumId?: string): Album | undefined {
  const cached = peekScoreAlbum(scoreId, albumId);
  const key = `${albumId ?? ''}\0${scoreId ?? ''}`;
  const [resolved, setResolved] = useState<{ key: string; album?: Album }>();
  useEffect(() => {
    if ((!scoreId && !albumId) || cached !== undefined) return;
    let active = true;
    void loadScoreAlbum(scoreId, albumId).then(
      (album) => {
        if (active) setResolved({ key, album });
      },
      () => {
        if (active) setResolved({ key, album: undefined });
      },
    );
    return () => {
      active = false;
    };
  }, [scoreId, albumId, key, cached]);
  if (cached !== undefined) return cached ?? undefined;
  return resolved?.key === key ? resolved.album : undefined;
}

const EMPTY_ALBUM_MAP: ReadonlyMap<string, Album> = new Map();

export function useScoreAlbums(scoreIds: readonly string[]): ReadonlyMap<string, Album> {
  const unique = [...new Set(scoreIds.filter(Boolean))].sort();
  const key = unique.join('\0');
  const [resolved, setResolved] = useState<{ key: string; map: ReadonlyMap<string, Album> }>();
  const syncHits = new Map<string, Album>();
  const missing: string[] = [];
  for (const id of unique) {
    const cached = peekScoreAlbum(id);
    if (cached === undefined) missing.push(id);
    else if (cached) syncHits.set(id, cached);
  }
  const missingKey = missing.join('\0');
  useEffect(() => {
    if (!missingKey) return;
    let active = true;
    const ids = key.split('\0').filter(Boolean);
    void Promise.all(ids.map((id) => loadScoreAlbum(id).catch(() => undefined))).then((albums) => {
      if (!active) return;
      const next = new Map<string, Album>();
      ids.forEach((id, i) => {
        if (albums[i]) next.set(id, albums[i]!);
      });
      setResolved({ key, map: next });
    });
    return () => {
      active = false;
    };
  }, [key, missingKey]);
  if (!unique.length) return EMPTY_ALBUM_MAP;
  if (!missing.length) return syncHits;
  return resolved?.key === key ? resolved.map : syncHits;
}

export function useScoreArtwork(pieceId?: string) {
  const queue = useScoreStore((s) =>
    s.selectedPresetId === pieceId ? s.albumPlayback?.albumId : undefined,
  );
  const enabled = Boolean(queue || (pieceId && pieceId !== 'jingle_bells_romantic'));
  const album = useScoreAlbum(enabled ? pieceId : undefined, enabled ? queue : undefined);
  if (pieceId === 'jingle_bells_romantic' && !queue) {
    return {
      scoreId: 'jingle_bells_romantic',
      albumId: 'christmas-2026',
      title: 'Noël',
      subtitle: 'Jingle Bells · D♭',
    };
  }
  return album ? albumArt(album, pieceId) : undefined;
}
