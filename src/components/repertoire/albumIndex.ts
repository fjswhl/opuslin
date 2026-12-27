import { useEffect, useState } from 'react';
import source from '../../../catalog/works/albums.json?url&no-inline';
import { allComposerSearchAliases, localizeCatalogText } from '../../../catalog/composerLocales';
import { editionSearchNames, ensureScoreTitles, matchSong } from '../../../catalog/search';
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

export function albumTitle(album: Album, locale: Locale | boolean) {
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

export function indexAlbums(albums: Album[], covers: Record<string, EditionArt>) {
  const byScore = new Map<string, Album>();
  const byId = new Map<string, Album>();
  const composers = new Map<string, number>();
  const entryByAlbum = new Map<Album, { album: Album; head: string; tracks: string[] }>();
  const entries = albums.map((album) => {
    album.art = covers[album.id];
    byId.set(album.id, album);
    for (const alias of album.aliases ?? []) byId.set(alias, album);
    const extras = [...(album.whole ?? []), ...(album.excerpt ?? [])];
    for (const [id] of extras) byScore.set(id, album);
    composers.set(album.composer, (composers.get(album.composer) ?? 0) + 1);
    const head = searchable([
      album.composer,
      ...allComposerSearchAliases(album.composer),
      album.name,
      album.en,
      ...albumSearchAliases(album),
      ...(album.collections ?? []),
      ...extras.flatMap(editionSearchNames),
      album.id.startsWith('bach-wtc-') ? album.id : '',
    ]);
    const tracks = album.tracks.map((track) => {
      for (const [id] of track.scores) byScore.set(id, album);
      return searchable([
        track.name,
        track.en,
        ...track.scores.flatMap(editionSearchNames),
        ...Object.values(track.notices ?? {}).flat(),
      ]);
    });
    const entry = { album, head, tracks };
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
  const cycleEntries = [...cycles.values()].map((album) => ({
    album,
    head: searchable([
      album.composer,
      ...allComposerSearchAliases(album.composer),
      album.name,
      album.en,
      ...albumSearchAliases(album),
    ]),
  }));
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
  const direct: Album[] = [];
  const related: Album[] = [];
  if (words.length) {
    for (const { album, head } of index.cycleEntries) {
      if (composer && album.composer !== composer) continue;
      if (words.every((word) => head.includes(word))) direct.push(album);
    }
  }
  for (const { album, head, tracks } of index.entries) {
    if (composer && album.composer !== composer) continue;
    const songs = songTracks(album, term);
    if (songs) {
      if (songs.length) (songs.length === tracks.length ? direct : related).push(album);
      continue;
    }
    const rest = words.filter((word) => !head.includes(word));
    if (!rest.length) direct.push(album);
    else if (tracks.some((track) => rest.every((word) => track.includes(word))))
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

export function useScoreArtwork(pieceId?: string) {
  const { index } = useAlbumIndex(!!pieceId && pieceId !== 'jingle_bells_romantic');
  const queue = useScoreStore((s) =>
    s.selectedPresetId === pieceId ? s.albumPlayback?.albumId : undefined,
  );
  if (pieceId === 'jingle_bells_romantic' && !queue) {
    return {
      scoreId: 'jingle_bells_romantic',
      albumId: 'christmas-2026',
      title: 'Noël',
      subtitle: 'Jingle Bells · D♭',
    };
  }
  const album = queue ? index?.byId.get(queue) : pieceId && index?.byScore.get(pieceId);
  return album ? albumArt(album, pieceId) : undefined;
}
