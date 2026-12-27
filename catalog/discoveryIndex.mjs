import { genresFor, periods } from './classification.ts';
import { chineseComposerNames } from './composers.ts';
import composerLocales from './composer-locales.json' with { type: 'json' };
import scoreFacts from './score-facts.json' with { type: 'json' };
import scoreTitles from './score-titles.json' with { type: 'json' };
import studyData from './studies.json' with { type: 'json' };

const titles = new Map(Object.entries(scoreTitles));
const goalsByScore = new Map();
const comparisonScores = new Set();
for (const study of studyData) {
  const entries = goalsByScore.get(study.score) ?? new Set();
  for (const goal of study.goals) entries.add(goal);
  goalsByScore.set(study.score, entries);
  if (study.comparison) comparisonScores.add(study.score);
}

const keyboardOriginals = new Set([
  'short_etude',
  'clair_de_lune',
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

const levels = {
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

const composerSearchVariants = {
  Alkan: ['阿尔坎', '阿爾坎'],
  Szymanowski: ['希曼诺夫斯基', '希曼諾夫斯基'],
  Busoni: ['布索尼'],
  Buxtehude: ['布克斯特胡德'],
  Galuppi: ['加卢皮', '加盧皮'],
  Paradies: ['帕拉迪西', 'Paradisi', 'Pietro Domenico Paradisi'],
  Sweelinck: ['斯韦林克', '斯韋林克'],
  Blumenfeld: ['布卢门费尔德', '布盧門費爾德'],
  Daquin: ['达坎', '達坎'],
  Farrenc: ['法朗克'],
  Frescobaldi: ['弗雷斯科巴尔迪'],
  Froberger: ['弗罗伯格', '弗羅伯格'],
  Godowsky: ['戈多夫斯基'],
  Gottschalk: ['戈特沙尔克', '戈特沙爾克'],
  'Jacquet de La Guerre': ['雅凯·德·拉·盖尔', '雅凯'],
  Kosenko: ['科森科'],
  Respighi: ['雷斯皮基'],
  Rheinberger: ['赖因贝格尔', '賴因貝格爾'],
  Seixas: ['塞萨斯', '塞薩斯'],
};

function allComposerSearchAliases(id) {
  const names = [
    chineseComposerNames[id],
    composerLocales.composers['zh-TW'][id],
    composerLocales.composers.ja[id],
    composerLocales.composers.ko[id],
    ...(composerSearchVariants[id] ?? []),
  ];
  return names.filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i);
}

function scoreSearchNames(id, composer = '') {
  const title = titles.get(id);
  return title ? [composer + title.name, title.nameEn, title.aliases].join(' ') : '';
}

function normalizeSearch(value) {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[.·_–《》-]/g, ' ')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/\s+/g, ' ');
}

function parseScoreInput(score) {
  const metadata =
    typeof score.metadata === 'string'
      ? JSON.parse(score.metadata)
      : score.metadata && typeof score.metadata === 'object'
        ? score.metadata
        : score;
  const collection =
    typeof score.collection === 'string' && score.collection
      ? score.collection
      : typeof metadata.collection === 'string' && metadata.collection
        ? metadata.collection
        : '单行曲目';
  const name = typeof metadata.name === 'string' ? metadata.name : '';
  const title = typeof metadata.title === 'string' ? metadata.title : null;
  return {
    number: typeof score.number === 'number' ? score.number : undefined,
    id: score.id,
    composer: score.composer,
    collection,
    name,
    title,
    metadata,
  };
}

export function computeScoreFacets(score) {
  const { id, composer, collection, name, title } = parseScoreInput(score);
  const fullTitle = [name, title, collection].join(' ');
  const fact = scoreFacts[id];
  const seen = new Set();
  const entries = [];
  const add = (dimension, value) => {
    const key = `${dimension}\0${value}`;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push([dimension, value]);
  };

  for (const period of periods(composer, fullTitle, fact?.style)) add('period', period);
  for (const genre of genresFor(composer, name + ' ' + (title ?? ''), collection)) add('genre', genre);
  for (const goal of goalsByScore.get(id) ?? []) add('goal', goal);
  add('level', levels[id] ?? 'unknown');

  const seconds = fact?.seconds;
  if (seconds === undefined) add('duration', 'unknown');
  else if (seconds <= 180) add('duration', 'short');
  else add('duration', seconds <= 480 ? 'medium' : 'long');

  add('meter', fact?.meter ?? 'unknown');

  add('key', fact?.key ?? 'unknown');
  if (fact?.tonic && fact?.key) add('key', `${fact.tonic}-${fact.key}`);

  if (/改编|arrang|transcri/i.test(fullTitle)) add('setting', 'arranged');
  else if (keyboardOriginals.has(id) || (composer === 'Scarlatti' && /奏鸣曲|sonat/i.test(fullTitle)))
    add('setting', 'piano');
  else add('setting', 'unknown');

  if (comparisonScores.has(id)) add('view', 'compare');
  if (goalsByScore.has(id)) add('view', 'practice');

  return entries;
}

export function computeScoreSearchText(score) {
  const { id, composer, collection, name, title, metadata } = parseScoreInput(score);
  const fullTitle = [name, title, collection].join(' ');
  const composerName = chineseComposerNames[composer];
  const aliases = [
    metadata.displayName,
    metadata.displayNameEn,
    metadata.nameEn,
    metadata.credit,
    metadata.creditEn,
  ]
    .filter((v) => typeof v === 'string' && v.length > 0)
    .join(' ');
  return normalizeSearch(
    [
      fullTitle,
      composer,
      composer === 'Pianora' ? 'Opuslin 谱林 譜林' : '',
      ...allComposerSearchAliases(composer),
      aliases,
      scoreSearchNames(id, composerName),
    ].join(' '),
  );
}

export function computeScoreBigrams(searchText) {
  const seen = new Set();
  for (const token of searchText.split(' ')) {
    if (!token) continue;
    const chars = [...token];
    for (let i = 0; i < chars.length - 1; i++) {
      seen.add(chars[i] + chars[i + 1]);
    }
  }
  return [...seen];
}

const sqlString = (s) => "'" + String(s).replaceAll("'", "''") + "'";

export function scoreIndexSql(score) {
  const parsed = parseScoreInput(score);
  const facets = computeScoreFacets(parsed);
  const searchText = computeScoreSearchText(parsed);
  const bigrams = computeScoreBigrams(searchText);
  const statements = [];

  if (parsed.number !== undefined) {
    statements.push(`DELETE FROM catalog_score_facets WHERE number=${parsed.number};`);
    if (facets.length) {
      const values = facets
        .map(([d, v]) => `(${sqlString(d)},${sqlString(v)},${parsed.number})`)
        .join(',');
      statements.push(
        `INSERT OR IGNORE INTO catalog_score_facets(dimension,value,number) VALUES ${values};`,
      );
    }
    statements.push(`DELETE FROM catalog_score_search_bigrams WHERE number=${parsed.number};`);
    if (bigrams.length) {
      const values = bigrams
        .map((b) => `(${sqlString(b)},${parsed.number})`)
        .join(',');
      statements.push(
        `INSERT OR IGNORE INTO catalog_score_search_bigrams(bigram,number) VALUES ${values};`,
      );
    }
    statements.push(
      `INSERT INTO catalog_score_search(number,id,search_text) VALUES (${parsed.number},${sqlString(parsed.id)},${sqlString(searchText)}) ON CONFLICT(number) DO UPDATE SET id=excluded.id,search_text=excluded.search_text WHERE id<>excluded.id OR search_text<>excluded.search_text;`,
    );
  } else {
    const idSql = sqlString(parsed.id);
    statements.push(
      `DELETE FROM catalog_score_facets WHERE number=(SELECT number FROM catalog_scores WHERE id=${idSql});`,
    );
    if (facets.length) {
      const values = facets.map(([d, v]) => `(${sqlString(d)},${sqlString(v)})`).join(',');
      statements.push(
        `WITH f(d,v) AS (VALUES ${values}) INSERT OR IGNORE INTO catalog_score_facets(dimension,value,number) SELECT f.d,f.v,s.number FROM catalog_scores s JOIN f WHERE s.id=${idSql};`,
      );
    }
    statements.push(
      `DELETE FROM catalog_score_search_bigrams WHERE number=(SELECT number FROM catalog_scores WHERE id=${idSql});`,
    );
    if (bigrams.length) {
      const values = bigrams.map((b) => `(${sqlString(b)})`).join(',');
      statements.push(
        `WITH b(bigram) AS (VALUES ${values}) INSERT OR IGNORE INTO catalog_score_search_bigrams(bigram,number) SELECT b.bigram,s.number FROM catalog_scores s JOIN b WHERE s.id=${idSql};`,
      );
    }
    statements.push(
      `INSERT INTO catalog_score_search(number,id,search_text) SELECT number,id,${sqlString(searchText)} FROM catalog_scores WHERE id=${idSql} ON CONFLICT(number) DO UPDATE SET id=excluded.id,search_text=excluded.search_text WHERE id<>excluded.id OR search_text<>excluded.search_text;`,
    );
  }

  return statements;
}
