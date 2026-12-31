import { allComposerSearchAliases } from '../../../catalog/composerLocales';
import { editionSearchNames, formatEditionSearchNames } from '../../../catalog/search';
import type { ScoreTitleMap } from '../../../catalog/scoreTitlesData';

export type SearchableEdition = readonly [id: string, name: string, en: string];

export interface SearchableTrack {
  name?: string;
  en?: string;
  scores: readonly SearchableEdition[];
  notices?: Record<string, readonly [source: string, license: string]>;
}

export interface SearchableCycle {
  id: string;
  name: string;
  en: string;
  order: number;
}

export interface SearchableAlbum {
  id: string;
  composer: string;
  name: string;
  en: string;
  tracks: readonly SearchableTrack[];
  whole?: readonly SearchableEdition[];
  excerpt?: readonly SearchableEdition[];
  cycle?: SearchableCycle;
  aliases?: readonly string[];
  searchAliases?: readonly string[];
  collections?: readonly string[];
}

export interface PrecomputedAlbumEntry {
  head: string;
  tracks: string[];
}

export interface PrecomputedAlbumSearchIndex {
  albums: Record<string, PrecomputedAlbumEntry>;
  cycles: Record<string, string>;
}

export type EditionSearchNamesResolver = (edition: SearchableEdition) => (string | undefined)[];

export const SEARCH_SYNONYMS: readonly [RegExp, string][] = [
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
  return (tens ? CHINESE_DIGITS.indexOf(tens) : 1) * 10 + (units ? CHINESE_DIGITS.indexOf(units) : 0);
}

// Legacy redirect IDs (e.g. "bach-1af892317972") contain hex digits that must not match numeric searches.
const LEGACY_ALBUM_ID = /^[a-z0-9-]+-[0-9a-f]{12}$/;
function albumSearchAliases(album: Pick<SearchableAlbum, 'aliases' | 'searchAliases'>) {
  return [
    ...(album.aliases ?? []).filter(alias => !LEGACY_ALBUM_ID.test(alias)),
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
    .replace(/第\s*([一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])/g,
      (_, numeral: string) => ` 第 ${parseChineseNumber(numeral)} `)
    .replace(/\p{Script=Latin}+/gu, (word) => word.normalize('NFKD').replace(/\p{M}/gu, ''))
    .replaceAll('ł', 'l')
    .replace(/opus/g, 'op')
    .replace(/\bkv(?=\W*\d)/g, 'k');
  return norm.match(/\d+|[\p{Script=Han}]|[\p{Script=Hiragana}\p{Script=Katakana}ー]+|[\p{Script=Hangul}]+|[\p{Script=Latin}]+/gu) ?? [];
}

export function searchable(values: (string | undefined)[]) {
  return ' ' + searchTerms(values.join(' ')).join(' ') + ' ';
}

export function buildAlbumHead(
  album: SearchableAlbum,
  getEditionNames: EditionSearchNamesResolver = editionSearchNames,
) {
  const extras = [...(album.whole ?? []), ...(album.excerpt ?? [])];
  return searchable([
    album.composer, ...allComposerSearchAliases(album.composer), album.name, album.en,
    ...albumSearchAliases(album), ...(album.collections ?? []), ...extras.flatMap(getEditionNames),
    album.id.startsWith('bach-wtc-') ? album.id : '',
  ]);
}

export function buildAlbumTracks(
  album: SearchableAlbum,
  getEditionNames: EditionSearchNamesResolver = editionSearchNames,
) {
  return album.tracks.map(track =>
    searchable([
      track.name, track.en, ...track.scores.flatMap(getEditionNames),
      ...Object.values(track.notices ?? {}).flat(),
    ]),
  );
}

export function buildCycleHead(
  album: Pick<SearchableAlbum, 'composer' | 'name' | 'en' | 'aliases' | 'searchAliases'>,
) {
  return searchable([
    album.composer, ...allComposerSearchAliases(album.composer), album.name, album.en,
    ...albumSearchAliases(album),
  ]);
}

export function buildPrecomputedAlbumSearchIndex(
  albums: readonly SearchableAlbum[],
  scoreTitles?: ScoreTitleMap,
): PrecomputedAlbumSearchIndex {
  const getEditionNames: EditionSearchNamesResolver = scoreTitles
    ? (edition) => formatEditionSearchNames(
      edition,
      Object.hasOwn(scoreTitles, edition[0]) ? scoreTitles[edition[0]]?.aliases : undefined,
    )
    : editionSearchNames;

  const albumEntries: Record<string, PrecomputedAlbumEntry> = {};
  for (const album of albums) {
    albumEntries[album.id] = {
      head: buildAlbumHead(album, getEditionNames),
      tracks: buildAlbumTracks(album, getEditionNames),
    };
  }

  const cycles: Record<string, string> = {};
  const sources = albums.flatMap(album => album.cycle ? [{ album, ...album.cycle }] : []);
  for (const { album, id, name, en } of sources.sort((a, b) => a.order - b.order)) {
    if (!Object.hasOwn(cycles, id)) {
      cycles[id] = buildCycleHead({ composer: album.composer, name, en });
    }
  }

  return { albums: albumEntries, cycles };
}
