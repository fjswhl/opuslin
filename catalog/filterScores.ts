import { genresFor, periods } from './classification';
import { matchSong, normalizeSearch, scoreSearchNames, searchTerms } from './search';
import { chineseComposerNames } from './composers';
import { allComposerSearchAliases } from './composerLocales';
import { dimensions, type Dimension, type Selections } from './discovery';
import studyData from './studies.json';
import scoreFacts from './score-facts.json';

export interface Row {
  number: number;
  id: string;
  composer: string;
  collection: string;
  name: string;
  title: string | null;
  aliases?: string;
}
const facts: Record<
  string,
  { seconds?: number; meter?: string; key?: string; tonic?: string; style?: string }
> = scoreFacts;
export const goals = new Map<string, Set<string>>();
for (const study of studyData) {
  const entries = goals.get(study.score) ?? new Set();
  study.goals.forEach((goal) => entries.add(goal));
  goals.set(study.score, entries);
}
const keyboardOriginals = new Set([
  'short_etude',
  'clair_de_lune',
  'rosee_dargent',
  'bach_goldberg_aria',
  'bach_invention_01',
  'bach_wtc1_prelude1',
  'mozart_fantasia_k397',
  'mozart_sonata_k331_tema',
  'mozart_sonata_k545_1',
  'mozart_sonata_k545_2',
  'beethoven_fur_elise',
  'beethoven_pathetique_1',
  'beethoven_pathetique_2',
  'beethoven_pathetique_3',
  'beethoven_tempest_1',
  'schumann_op15_no1',
  'schumann_traumerei',
  'liszt_consolation_1',
  'liszt_consolation_3',
  'liszt_consolation_4',
  'debussy_arabesque_1',
  'debussy_arabesque_2',
  'satie_gnossienne_1',
  'satie_gymnopedie_1',
  'satie_gymnopedie_2',
  'satie_gymnopedie_3',
]);
const levels: Record<string, string> = {
  short_etude: 'intro',
  burgmuller_op100_3: 'intro',
  burgmuller_op100_5: 'intro',
  bach_wtc1_prelude1: 'intermediate',
  bach_invention_01: 'intermediate',
  satie_gymnopedie_1: 'intermediate',
  mozart_sonata_k545_1: 'intermediate',
  schumann_traumerei: 'intermediate',
  clair_de_lune: 'advanced',
  beethoven_pathetique_1: 'advanced',
  beethoven_tempest_1: 'advanced',
  chopin_op66: 'advanced',
};
function inFacet(row: Row, d: Dimension, value: string, title: string) {
  const fact = facts[row.id];
  switch (d) {
    case 'period':
      return periods(row.composer, title, fact?.style).includes(value);
    case 'genre':
      return genresFor(row.composer, row.name + ' ' + (row.title ?? ''), row.collection).includes(value);
    case 'goal':
      return goals.get(row.id)?.has(value);
    case 'level':
      return (levels[row.id] ?? 'unknown') === value;
    case 'duration': {
      const seconds = fact?.seconds;
      if (seconds === undefined) return value === 'unknown';
      if (seconds <= 180) return value === 'short';
      return value === (seconds <= 480 ? 'medium' : 'long');
    }
    case 'meter':
      return (fact?.meter ?? 'unknown') === value;
    case 'key':
      return (fact?.key ?? 'unknown') === value || (fact?.tonic && fact.tonic + '-' + fact.key === value);
    case 'setting': {
      if (/改编|arrang|transcri/i.test(title)) return value === 'arranged';
      if (keyboardOriginals.has(row.id) || (row.composer === 'Scarlatti' && /奏鸣曲|sonat/i.test(title)))
        return value === 'piano';
      return value === 'unknown';
    }
  }
}

export function scoreFilter(selected: Selections, search: string) {
  const terms = searchTerms(search);
  const song = matchSong(search);
  const active = dimensions.filter(d => selected[d]);
  return (row: Row) => {
    const title = [row.name, row.title, row.collection].join(' ');
    const exact = song?.(row.id);
    if (exact === false) return false;
    if (!exact && terms.length) {
      const composerName = chineseComposerNames[row.composer];
      const text = normalizeSearch(
        [title, row.composer, row.composer === 'Pianora' ? 'Opuslin 谱林 譜林' : '',
          ...allComposerSearchAliases(row.composer), row.aliases, scoreSearchNames(row.id, composerName)].join(' '),
      );
      if (!terms.every((word) => text.includes(word))) return false;
    }
    return active.every((d) => inFacet(row, d, selected[d]!, title));
  };
}
