import translations from './score-titles.json';
import { chineseComposerNames } from './composers';

// Bump when an existing published score file hash is replaced so edge and
// browser metadata caches pick up the updated file URL immediately.
const CATALOG_METADATA_VERSION = 2;

// Title and composer corrections invalidate both browser and edge search results,
// including cached empty lists. Keep score-file URLs stable for offline readers.
function titleRevision() {
  const data = JSON.stringify([CATALOG_METADATA_VERSION, translations, chineseComposerNames]);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}
export const scoreTitleRevision = titleRevision();

// A published edition keeps its ID, source metadata and original file.
const titles = new Map(Object.entries(translations));

// The eight books reuse local movement numbers. Compare complete catalogue
// labels before a loose search can borrow a number from a different field.
function songKey(value: string) {
  return normalizeSearch(value).replace(/[^\p{L}\p{N}/♯♭#]+/gu, '')
    .replace(/([a-g])([♯♭#])(?=[大小]调)/g, (_, note, sign) => (sign === '♭' ? '降' : '升') + note)
    .replace(/^(?:门德尔松|門德爾松|孟德爾頌|mendelssohn)/, '')
    .replace(/無詞歌|無言歌|无言歌/g, '无词歌').replace(/[冊卷]/g, '册')
    .replace(/^(无词歌|威尼斯船歌)((?:降|升)?[a-g][大小]调)$/, '$2$1')
    .replace(/^无词歌(?=op|作品)/, '').replace(/^(?:opus|作品)/, 'op')
    .replace(/^op19b/, 'op19').replace(/^op(\d+[a-z]?)(?:no|第|之)(\d+)首?$/, 'op$1/$2')
    .replace(/^第(\d+)首无词歌$/, '无词歌第$1首').replace(/^无词歌(\d+)$/, '无词歌第$1首')
    .replace(/第([1-9])(?=首|册|威尼斯船歌)/g, (_, n) => '第' + '零一二三四五六七八九'[n]);
}

const songIds = new Set<string>();
const songNames = new Map<string, Set<string>>();
for (const [id, title] of titles) {
  const aliases = title.aliases.split(' · ');
  const book = aliases.find(name => /^无词歌第.册/.test(name))?.split('册')[0];
  if (!book || !aliases.some(name => /^MWV U \d+$/.test(name))) continue;
  songIds.add(id);
  const opus = title.name.match(/Op\. \d+b?/)?.[0];
  for (const name of [...aliases, title.name, title.nameEn, title.name.split(' · Op.')[0],
    title.nameEn.split(' · Op.')[0], book + '册', opus, '无词歌', 'Songs Without Words']) {
    const key = songKey(name ?? '');
    if (!key) continue;
    const ids = songNames.get(key) ?? new Set<string>();
    ids.add(id);
    songNames.set(key, ids);
  }
}

const allSongIdList = [...songIds];

export interface SongMatchDetails {
  allSongIds: readonly string[];
  matchedSongIds: readonly string[];
}

export function matchSongDetails(term: string): SongMatchDetails | null {
  const key = songKey(term);
  const ids = songNames.get(key) ?? songNames.get(key.replace(/^无词歌/, ''));
  // A number outside this set must not fall back to a substring (U 19 vs U 190).
  const numbered = /^(?:mwvu\d+|op\d+[a-z]?(?:\/\d+)?|(?:无词歌|威尼斯船歌)第[一二三四五六七八九十0-9]+[首册])$/;
  if (!ids && !numbered.test(key)) return null;
  return {
    allSongIds: allSongIdList,
    matchedSongIds: ids ? [...ids] : [],
  };
}

// Undefined leaves other composers, editions and partial queries untouched.
export function matchSong(term: string) {
  const key = songKey(term);
  const ids = songNames.get(key) ?? songNames.get(key.replace(/^无词歌/, ''));
  // A number outside this set must not fall back to a substring (U 19 vs U 190).
  const numbered = /^(?:mwvu\d+|op\d+[a-z]?(?:\/\d+)?|(?:无词歌|威尼斯船歌)第[一二三四五六七八九十0-9]+[首册])$/;
  if (ids || numbered.test(key)) return (id: string) => songIds.has(id) ? !!ids?.has(id) : undefined;
}

export function localizeScore<T extends { id: string }>(score: T): T {
  const title = titles.get(score.id);
  return title ? { ...score, name: title.name, nameEn: title.nameEn } : score;
}

export function scoreSearchNames(id: string, composer = '') {
  const title = titles.get(id);
  // A Chinese surname and title can be typed together without a space.
  return title ? [composer + title.name, title.nameEn, title.aliases].join(' ') : '';
}

// Generated work and album entries already carry both display names.
export function editionSearchNames([id, name, en]: [string, string, string]) {
  return [name, en, titles.get(id)?.aliases];
}

// Use the same tokenization in the Worker catalog, preview shelf and saved library.
// Match unaccented names and catalog numbers such as "BWV846" and "BWV 846".
export function normalizeSearch(value: string) {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[.·_–《》-]/g, ' ')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/\s+/g, ' ');
}

export function searchTerms(query: string) {
  return normalizeSearch(query).split(' ').filter(Boolean);
}
