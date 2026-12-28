import { useEffect, useState } from 'react';
import source from '../../../catalog/works/albums.json?url&no-inline';
import { ensureScoreTitles, matchSong } from '../../../catalog/search';
import type { EditionArt } from '../records/coverDesign';
import {
  setLoadedAlbumMaps,
  type Album,
} from './albumLookup';
import { fetchAlbumSearchIndex } from './albumSearchData';
import * as albumSearchNormalize from './albumSearchNormalize';
import type { PrecomputedAlbumSearchIndex } from './albumSearchNormalize';

export {
  albumArt,
  albumHref,
  albumShardHash,
  albumSize,
  albumTitle,
  loadScoreAlbum,
  scoreTitle,
  trackTitle,
  useScoreAlbum,
  useScoreAlbums,
  useScoreArtwork,
  type Album,
  type Edition,
  type Track,
} from './albumLookup';

export {
  searchable,
  searchTerms,
  type PrecomputedAlbumSearchIndex,
} from './albumSearchNormalize';

export interface AlbumEntry {
  album: Album;
  readonly head: string;
  readonly tracks: string[];
}

export function indexAlbums(
  albums: Album[],
  covers: Record<string, EditionArt>,
  precomputed?: PrecomputedAlbumSearchIndex | null,
) {
  const byScore = new Map<string, Album>();
  const byId = new Map<string, Album>();
  const composers = new Map<string, number>();
  const entryByAlbum = new Map<Album, AlbumEntry>();
  const preAlbums = precomputed?.albums;
  const preCycles = precomputed?.cycles;
  const entries: AlbumEntry[] = albums.map(album => {
    album.art = covers[album.id];
    byId.set(album.id, album);
    for (const alias of album.aliases ?? []) byId.set(alias, album);
    if (album.whole) for (const [id] of album.whole) byScore.set(id, album);
    if (album.excerpt) for (const [id] of album.excerpt) byScore.set(id, album);
    composers.set(album.composer, (composers.get(album.composer) ?? 0) + 1);
    for (const track of album.tracks) {
      for (const [id] of track.scores) byScore.set(id, album);
    }
    const pre = preAlbums && Object.hasOwn(preAlbums, album.id) ? preAlbums[album.id] : undefined;
    let entry: AlbumEntry;
    if (
      pre &&
      typeof pre.head === 'string' &&
      Array.isArray(pre.tracks) &&
      pre.tracks.length === album.tracks.length
    ) {
      entry = {
        album,
        head: pre.head,
        tracks: pre.tracks,
      };
    } else {
      let cachedHead: string | undefined;
      let cachedTracks: string[] | undefined;
      entry = {
        album,
        get head() {
          return cachedHead ??= albumSearchNormalize.buildAlbumHead(album);
        },
        get tracks() {
          return cachedTracks ??= albumSearchNormalize.buildAlbumTracks(album);
        },
      };
    }
    entryByAlbum.set(album, entry);
    return entry;
  });
  // A cycle reuses the source editions and notices. Keep its extra play queue
  // out of byScore and the composer shelves so each piece is counted once.
  const cycles = new Map<string, Album>();
  const sources = albums.flatMap(album => album.cycle ? [{ album, ...album.cycle }] : []);
  for (const { album, id, name, en, members } of sources.sort((a, b) => a.order - b.order)) {
    let cycle = cycles.get(id);
    if (!cycle) {
      cycle = { id, name, en, composer: album.composer, tracked: true, tracks: [], art: album.art };
      cycles.set(id, cycle);
      byId.set(id, cycle);
    }
    for (const { position, label } of members) {
      const track = album.tracks[position - 1];
      cycle.tracks.push({ ...track, source: album, label });
    }
  }
  const cycleEntries: { album: Album; readonly head: string }[] = [...cycles.values()].map(album => {
    const preHead = preCycles && Object.hasOwn(preCycles, album.id) ? preCycles[album.id] : undefined;
    if (typeof preHead === 'string') {
      return { album, head: preHead };
    }
    let cachedHead: string | undefined;
    return {
      album,
      get head() {
        return cachedHead ??= albumSearchNormalize.buildCycleHead(album);
      },
    };
  });
  return { byScore, byId, composers, entries, entryByAlbum, cycles, cycleEntries };
}
export type AlbumIndex = ReturnType<typeof indexAlbums>;

export function albumSearchTerms(term: string) {
  const terms = albumSearchNormalize.searchTerms(term);
  const words: string[] = [];
  for (let i = 0; i < terms.length; i++) {
    const word = terms[i];
    // Keep identifiers and Chinese ordinals together (Op. 10 != Op. 9, 第 1 != bare "1").
    if (/^(op|bwv|k|d|s|woo|hwv|第)$/.test(word) && /^\d+$/.test(terms[i+1])) {
      words.push(` ${word} ${terms[++i]} `);
    } else {
      words.push(/^\d+$|^i{1,2}$/.test(word) ? ' '+word+' ' : word);
    }
  }
  return words;
}

export function songTracks(album: Album, term: string) {
  if (album.cycle?.id !== 'mendelssohn-songs-without-words') return;
  const song = matchSong(term);
  if (song) return album.tracks.filter(track => track.scores.some(([id]) => song(id)));
}

export function matchAlbums(index: AlbumIndex, term: string, composer: string) {
  const words = albumSearchTerms(term);
  if (!words.length) {
    const all: Album[] = [];
    for (const { album } of index.entries) {
      if (!composer || album.composer === composer) all.push(album);
    }
    return all;
  }
  const direct: Album[] = [];
  const related: Album[] = [];
  for (const entry of index.cycleEntries) {
    const { album } = entry;
    if (composer && album.composer !== composer) continue;
    if (words.every(word => entry.head.includes(word))) direct.push(album);
  }
  for (const entry of index.entries) {
    const { album } = entry;
    if (composer && album.composer !== composer) continue;
    const songs = songTracks(album, term);
    if (songs) {
      if (songs.length) (songs.length === album.tracks.length ? direct : related).push(album);
      continue;
    }
    const head = entry.head;
    const rest = words.filter(word => !head.includes(word));
    if (!rest.length) direct.push(album);
    else if (entry.tracks.some(track => rest.every(word => track.includes(word)))) related.push(album);
  }
  return direct.concat(related);
}

// Load the musical artwork in parallel with the searchable index. A failed
// illustration download must not prevent opening or playing a score.
let ready: AlbumIndex | undefined;
let loading: Promise<AlbumIndex> | undefined;
export function loadAlbumIndex() {
  if (ready) return Promise.resolve(ready);
  return loading ??= Promise.all([
    fetch(source).then(response => {
      if (!response.ok) throw Error('Album index HTTP ' + response.status);
      return response.json();
    }),
    import('../../../catalog/works/openings.json')
      .then(data => data.default as Record<string, EditionArt>)
      .catch(() => ({})),
    ensureScoreTitles().catch(() => undefined),
    fetchAlbumSearchIndex().catch(() => null),
  ]).then(([albums, covers, _titles, precomputed]) => {
    ready = indexAlbums(albums, covers, precomputed ?? undefined);
    setLoadedAlbumMaps(ready);
    return ready;
  })
    .finally(() => { loading = undefined; });
}

export function useAlbumIndex(enabled = true) {
  const [index, setIndex] = useState(ready);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || index) return;
    if (ready) { setIndex(ready); return; }
    let active = true;
    loadAlbumIndex().then(data => { if (active) setIndex(data); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [enabled, index, attempt]);
  return {index, failed, retry() { setFailed(false); setAttempt(n => n+1); }};
}
