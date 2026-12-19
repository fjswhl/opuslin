import { useEffect, useState } from 'react';
import source from '../../../catalog/works/albums.json?url&no-inline';
import { chineseComposerNames } from '../../../catalog/composers';
import { editionSearchNames, matchSong } from '../../../catalog/search';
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
    id: string; name: string; en: string; order: number;
    members: { position: number; label: string }[];
  };
  aliases?: string[];
  collections?: string[];
  art?: EditionArt;
}

export function albumArt(album: Album, scoreId?: string) {
  return { scoreId, albumId: album.id, art: album.art, title: album.composer, subtitle: album.en || album.name };
}

export function albumTitle(album: Album, chinese: boolean) {
  return chinese || !album.en ? album.name : album.en;
}
export function scoreTitle(score: Edition, chinese: boolean) {
  return chinese || !score[2] ? score[1] : score[2];
}
export function trackTitle(track: Track, chinese: boolean) {
  if (chinese && track.scores[0]?.[0] === 'mutopia_509') return 'E 小调第 19 夜曲';
  if (chinese && track.scores[0]?.[0] === 'schumann_traumerei') return '梦幻曲';
  if (track.name) return chinese ? track.name : track.en || track.name;
  return scoreTitle(track.scores[0], chinese);
}
export function albumHref(album: Pick<Album, 'id'>) {
  return '/albums/' + album.id;
}
export function albumSize(album: Album) {
  return album.tracks.filter(t => t.scores.length > 0).length;
}

// Separate words, Han characters and whole numbers, so 肖邦夜曲 and Op.9 work
// across title boundaries without treating Op.90 as a match for Op.9.
export function searchTerms(text: string) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ł', 'l')
    .replace(/opus/g, 'op').replace(/\bkv(?=\W*\d)/g, 'k').replace(/平均律钢琴曲集|平均律/g, ' wtc ')
    .replace(/第一册|第1册/g, ' i ').replace(/第二册|第2册/g, ' ii ')
    .match(/\d+|[\p{Script=Han}]|[\p{Script=Latin}]+/gu) ?? [];
}

export function searchable(values: (string | undefined)[]) {
  return ' ' + searchTerms(values.join(' ')).join(' ') + ' ';
}

function indexAlbums(albums: Album[], covers: Record<string, EditionArt>) {
  const byScore = new Map<string, Album>();
  const byId = new Map<string, Album>();
  const composers = new Map<string, number>();
  const entries = albums.map(album => {
    album.art = covers[album.id];
    byId.set(album.id, album);
    for (const alias of album.aliases ?? []) byId.set(alias, album);
    const extras = [...(album.whole ?? []), ...(album.excerpt ?? [])];
    for (const [id] of extras) byScore.set(id, album);
    composers.set(album.composer, (composers.get(album.composer) ?? 0) + 1);
    const head = searchable([album.composer, chineseComposerNames[album.composer], album.name, album.en,
      ...(album.collections ?? []), ...extras.flatMap(editionSearchNames),
      album.id.startsWith('bach-wtc-') ? album.id : '']);
    const tracks = album.tracks.map(track => {
      for (const [id] of track.scores) byScore.set(id, album);
      return searchable([track.name, track.en, ...track.scores.flatMap(editionSearchNames),
        ...Object.values(track.notices ?? {}).flat()]);
    });
    return { album, head, tracks };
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
  return { byScore, byId, composers, entries, cycles };
}
export type AlbumIndex = ReturnType<typeof indexAlbums>;

export function albumSearchTerms(term: string) {
  const terms = searchTerms(term);
  const words: string[] = [];
  for (let i = 0; i < terms.length; i++) {
    const word = terms[i];
    // Keep identifiers together. A ninth étude in Op. 10 is not an Op. 9 match.
    if (/^(op|bwv|k|d|s|woo|hwv)$/.test(word) && /^\d+$/.test(terms[i+1])) {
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
  const direct: Album[] = [];
  const related: Album[] = [];
  if (words.length) {
    for (const album of index.cycles.values()) {
      if (composer && album.composer !== composer) continue;
      const head = searchable([album.composer, chineseComposerNames[album.composer], album.name, album.en]);
      if (words.every(word => head.includes(word))) direct.push(album);
    }
  }
  for (const {album, head, tracks} of index.entries) {
    if (composer && album.composer !== composer) continue;
    const songs = songTracks(album, term);
    if (songs) {
      if (songs.length) (songs.length === tracks.length ? direct : related).push(album);
      continue;
    }
    const rest = words.filter(word => !head.includes(word));
    if (!rest.length) direct.push(album);
    else if (tracks.some(track => rest.every(word => track.includes(word)))) related.push(album);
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
  ]).then(([albums, covers]) => ready = indexAlbums(albums, covers))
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

export function useScoreArtwork(pieceId?: string) {
  const { index } = useAlbumIndex(!!pieceId);
  const queue = useScoreStore(s => s.selectedPresetId === pieceId ? s.albumPlayback?.albumId : undefined);
  const album = queue ? index?.byId.get(queue) : pieceId && index?.byScore.get(pieceId);
  return album ? albumArt(album, pieceId) : undefined;
}
