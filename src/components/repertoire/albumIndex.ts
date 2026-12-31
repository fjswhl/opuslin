import { useEffect, useState } from 'react';
import source from '../../../catalog/works/albums.json?url&no-inline';
import { allComposerSearchAliases } from '../../../catalog/composerLocales';
import { editionSearchNames, ensureScoreTitles, matchSong } from '../../../catalog/search';
import type { EditionArt } from '../records/coverDesign';
import { setLoadedAlbumMaps, type Album } from './albumLookup';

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

const SEARCH_SYNONYMS: readonly [RegExp, string][] = [
  [/平均律钢琴曲集|平均律鋼琴曲集|平均律|평균율|wohltemperierte/g, ' wtc '],
  [/第一册|第1册|第一冊|第1冊|第1巻|1권/g, ' i '],
  [/第二册|第2册|第二冊|第2冊|第2巻|2권/g, ' ii '],
  [/ノクターン|녹턴/g, ' nocturne '],
  [/ソナタ|소나타|klaviersonate|sonate/g, ' sonata '],
  [/プレリュード|전주곡|praludium|prelude/g, ' prelude '],
  [/エチュード|練習曲|에튀드|연습곡|etude/g, ' etude '],
  [/ワルツ|왈츠|walzer|valse/g, ' waltz '],
  [/マズルカ|마주르카/g, ' mazurka '],
  [/ポロネーズ|폴로네이즈/g, ' polonaise '],
  [/バラード|발라드/g, ' ballade '],
  [/スケルツォ|스케르초/g, ' scherzo '],
  [/即興曲|즉흥곡/g, ' impromptu '],
  [/変奏曲|變奏曲|변주곡/g, ' variation '],
  [/組曲|모음곡/g, ' suite '],
  [/フーガ|푸가|fuge/g, ' fugue '],
  [/インヴェンション|인벤션/g, ' invention '],
  [/月光|월광|mondschein/g, ' moonlight '],
  [/月の光|달빛/g, ' clair de lune '],
  [/悲愴|비창/g, ' pathetique '],
  [/幻想即興曲|환상즉흥곡/g, ' fantaisie impromptu '],
  [/トロイメライ|트로이메라이/g, ' traumerei '],
  [/エリーゼのために|엘리제를 위하여|給愛麗絲/g, ' fur elise '],
  [/ゴルトベルク|골드베르크|郭德堡/g, ' goldberg '],
  [/ジムノペディ|짐노페디/g, ' gymnopedie '],
  [/無言歌|無詞歌|무언가|lieder ohne worte/g, ' songs without words '],
  [/前奏曲/g, ' prelude '],
  [/夜曲/g, ' nocturne '],
  [/奏鳴曲/g, ' sonata '],
  [/圓舞曲/g, ' waltz '],
];

const CHINESE_DIGITS = '零一二三四五六七八九';
function parseChineseNumber(value: string) {
  const [tens, units] = value.split('十');
  if (units === undefined) return CHINESE_DIGITS.indexOf(value);
  return (
    (tens ? CHINESE_DIGITS.indexOf(tens) : 1) * 10 + (units ? CHINESE_DIGITS.indexOf(units) : 0)
  );
}

// Legacy redirect IDs (e.g. "bach-1af892317972") contain hex digits that must not match numeric searches.
const LEGACY_ALBUM_ID = /^[a-z0-9-]+-[0-9a-f]{12}$/;
function albumSearchAliases(album: Album) {
  return [
    ...(album.aliases ?? []).filter((alias) => !LEGACY_ALBUM_ID.test(alias)),
    ...(album.searchAliases ?? []),
  ];
}

// Separate words, Han characters, Kana/Hangul words and whole numbers, so CJK
// and European queries match across title boundaries without Op.90 matching Op.9.
// Fold diacritics on Latin segments only so Hangul syllables and Kana dakuten stay intact.
export function searchTerms(text: string) {
  let norm = text.normalize('NFC').toLowerCase();
  for (const [pattern, replacement] of SEARCH_SYNONYMS) norm = norm.replace(pattern, replacement);
  norm = norm
    .replace(
      /第\s*([一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])/g,
      (_, numeral: string) => ` 第 ${parseChineseNumber(numeral)} `,
    )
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

export function searchable(values: (string | undefined)[]) {
  return ' ' + searchTerms(values.join(' ')).join(' ') + ' ';
}

export interface AlbumEntry {
  album: Album;
  readonly head: string;
  readonly tracks: string[];
}

function buildAlbumHead(album: Album) {
  const extras = [...(album.whole ?? []), ...(album.excerpt ?? [])];
  return searchable([
    album.composer,
    ...allComposerSearchAliases(album.composer),
    album.name,
    album.en,
    ...albumSearchAliases(album),
    ...(album.collections ?? []),
    ...extras.flatMap(editionSearchNames),
    album.id.startsWith('bach-wtc-') ? album.id : '',
  ]);
}

function buildAlbumTracks(album: Album) {
  return album.tracks.map((track) =>
    searchable([
      track.name,
      track.en,
      ...track.scores.flatMap(editionSearchNames),
      ...Object.values(track.notices ?? {}).flat(),
    ]),
  );
}

function buildCycleHead(album: Album) {
  return searchable([
    album.composer,
    ...allComposerSearchAliases(album.composer),
    album.name,
    album.en,
    ...albumSearchAliases(album),
  ]);
}

export function indexAlbums(albums: Album[], covers: Record<string, EditionArt>) {
  const byScore = new Map<string, Album>();
  const byId = new Map<string, Album>();
  const composers = new Map<string, number>();
  const entryByAlbum = new Map<Album, AlbumEntry>();
  const entries: AlbumEntry[] = albums.map((album) => {
    album.art = covers[album.id];
    byId.set(album.id, album);
    for (const alias of album.aliases ?? []) byId.set(alias, album);
    if (album.whole) for (const [id] of album.whole) byScore.set(id, album);
    if (album.excerpt) for (const [id] of album.excerpt) byScore.set(id, album);
    composers.set(album.composer, (composers.get(album.composer) ?? 0) + 1);
    for (const track of album.tracks) {
      for (const [id] of track.scores) byScore.set(id, album);
    }
    let cachedHead: string | undefined;
    let cachedTracks: string[] | undefined;
    const entry: AlbumEntry = {
      album,
      get head() {
        if (cachedHead === undefined) cachedHead = buildAlbumHead(album);
        return cachedHead;
      },
      get tracks() {
        if (cachedTracks === undefined) cachedTracks = buildAlbumTracks(album);
        return cachedTracks;
      },
    };
    entryByAlbum.set(album, entry);
    return entry;
  });
  // A cycle reuses the source editions and notices. Keep its extra play queue
  // out of byScore and the composer shelves so each piece is counted once.
  const cycles = new Map<string, Album>();
  const sources = albums.flatMap((album) => (album.cycle ? [{ album, ...album.cycle }] : []));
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
  const cycleEntries = [...cycles.values()].map((album) => {
    let cachedHead: string | undefined;
    return {
      album,
      get head() {
        if (cachedHead === undefined) cachedHead = buildCycleHead(album);
        return cachedHead;
      },
    };
  });
  return { byScore, byId, composers, entries, entryByAlbum, cycles, cycleEntries };
}
export type AlbumIndex = ReturnType<typeof indexAlbums>;

export function albumSearchTerms(term: string) {
  const terms = searchTerms(term);
  const words: string[] = [];
  for (let i = 0; i < terms.length; i++) {
    const word = terms[i];
    // Keep identifiers and Chinese ordinals together (Op. 10 != Op. 9, 第 1 != bare "1").
    if (/^(op|bwv|k|d|s|woo|hwv|第)$/.test(word) && /^\d+$/.test(terms[i + 1])) {
      words.push(` ${word} ${terms[++i]} `);
    } else {
      words.push(/^\d+$|^i{1,2}$/.test(word) ? ' ' + word + ' ' : word);
    }
  }
  return words;
}

export function songTracks(album: Album, term: string) {
  if (album.cycle?.id !== 'mendelssohn-songs-without-words') return;
  const song = matchSong(term);
  if (song) return album.tracks.filter((track) => track.scores.some(([id]) => song(id)));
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
    if (words.every((word) => entry.head.includes(word))) direct.push(album);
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
    const rest = words.filter((word) => !head.includes(word));
    if (!rest.length) direct.push(album);
    else if (entry.tracks.some((track) => rest.every((word) => track.includes(word))))
      related.push(album);
  }
  return direct.concat(related);
}

// Load the musical artwork in parallel with the searchable index. A failed
// illustration download must not prevent opening or playing a score.
let ready: AlbumIndex | undefined;
let loading: Promise<AlbumIndex> | undefined;
export function loadAlbumIndex() {
  if (ready) return Promise.resolve(ready);
  if (!loading) {
    loading = Promise.all([
      fetch(source).then((response) => {
        if (!response.ok) throw Error('Album index HTTP ' + response.status);
        return response.json();
      }),
      import('../../../catalog/works/openings.json')
        .then((data) => data.default as Record<string, EditionArt>)
        .catch(() => ({})),
      ensureScoreTitles().catch(() => undefined),
    ])
      .then(([albums, covers]) => {
        ready = indexAlbums(albums, covers);
        setLoadedAlbumMaps(ready);
        return ready;
      })
      .finally(() => {
        loading = undefined;
      });
  }
  return loading;
}

export function useAlbumIndex(enabled = true) {
  const [index, setIndex] = useState(ready);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    void attempt;
    if (!enabled || index) return;
    if (ready) {
      setIndex(ready);
      return;
    }
    let active = true;
    loadAlbumIndex().then(
      (data) => {
        if (active) setIndex(data);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [enabled, index, attempt]);
  return {
    index,
    failed,
    retry() {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
  };
}
