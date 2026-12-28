import { normalizeSearch } from './searchText';
import { fetchScoreTitles, getInitialScoreTitles, type ScoreTitleEntry, type ScoreTitleMap } from './scoreTitlesData';

export { normalizeSearch, searchTerms } from './searchText';
export { scoreTitleRevision } from './scoreTitleRevision';

// A published edition keeps its ID, source metadata and original file.
let titles = new Map<string, ScoreTitleEntry>();
let loaded = false;
let loading: Promise<void> | undefined;

let songIds: Set<string> | null = null;
let songNames: Map<string, Set<string>> | null = null;
let allSongIdList: readonly string[] | null = null;

function applyTitles(data: ScoreTitleMap) {
  titles = new Map(Object.entries(data));
  loaded = true;
  songIds = null;
  songNames = null;
  allSongIdList = null;
}

const initial = getInitialScoreTitles();
if (initial) applyTitles(initial);

export function hasScoreTitles() {
  return loaded;
}

export function ensureScoreTitles(): Promise<void> {
  if (loaded) return Promise.resolve();
  return (loading ??= fetchScoreTitles()
    .then((data) => {
      applyTitles(data);
    })
    .finally(() => {
      loading = undefined;
    }));
}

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

function getSongIndex() {
  if (songIds && songNames && allSongIdList) return { songIds, songNames, allSongIdList };
  const idsSet = new Set<string>();
  const namesMap = new Map<string, Set<string>>();
  for (const [id, title] of titles) {
    const aliases = title.aliases.split(' · ');
    const book = aliases.find(name => /^无词歌第.册/.test(name))?.split('册')[0];
    if (!book || !aliases.some(name => /^MWV U \d+$/.test(name))) continue;
    idsSet.add(id);
    const opus = title.name.match(/Op\. \d+b?/)?.[0];
    for (const name of [...aliases, title.name, title.nameEn, title.name.split(' · Op.')[0],
      title.nameEn.split(' · Op.')[0], book + '册', opus, '无词歌', 'Songs Without Words']) {
      const key = songKey(name ?? '');
      if (!key) continue;
      const ids = namesMap.get(key) ?? new Set<string>();
      ids.add(id);
      namesMap.set(key, ids);
    }
  }
  const idList = [...idsSet];
  if (loaded) {
    songIds = idsSet;
    songNames = namesMap;
    allSongIdList = idList;
  }
  return { songIds: idsSet, songNames: namesMap, allSongIdList: idList };
}

export interface SongMatchDetails {
  allSongIds: readonly string[];
  matchedSongIds: readonly string[];
}

export function matchSongDetails(term: string): SongMatchDetails | null {
  const { songNames: namesMap, allSongIdList: idList } = getSongIndex();
  const key = songKey(term);
  const ids = namesMap.get(key) ?? namesMap.get(key.replace(/^无词歌/, ''));
  // A number outside this set must not fall back to a substring (U 19 vs U 190).
  const numbered = /^(?:mwvu\d+|op\d+[a-z]?(?:\/\d+)?|(?:无词歌|威尼斯船歌)第[一二三四五六七八九十0-9]+[首册])$/;
  if (!ids && !numbered.test(key)) return null;
  return {
    allSongIds: idList,
    matchedSongIds: ids ? [...ids] : [],
  };
}

// Undefined leaves other composers, editions and partial queries untouched.
export function matchSong(term: string) {
  const { songIds: idsSet, songNames: namesMap } = getSongIndex();
  const key = songKey(term);
  const ids = namesMap.get(key) ?? namesMap.get(key.replace(/^无词歌/, ''));
  // A number outside this set must not fall back to a substring (U 19 vs U 190).
  const numbered = /^(?:mwvu\d+|op\d+[a-z]?(?:\/\d+)?|(?:无词歌|威尼斯船歌)第[一二三四五六七八九十0-9]+[首册])$/;
  if (ids || numbered.test(key)) return (id: string) => idsSet.has(id) ? !!ids?.has(id) : undefined;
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
export function formatEditionSearchNames(
  [, name, en]: readonly [string, string, string],
  aliases?: string,
) {
  return [name, en, aliases];
}

export function editionSearchNames(edition: readonly [string, string, string]) {
  return formatEditionSearchNames(edition, titles.get(edition[0])?.aliases);
}
