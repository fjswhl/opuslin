import { dimensions, type Selections } from '../catalog/discovery';
import { matchSongDetails, searchTerms } from '../catalog/search';
import studyData from '../catalog/studies.json';

export interface ScoreRow {
  number: number;
  id: string;
  composer: string;
  collection: string;
  file: string;
  metadata: string;
  object_name: string;
}

export interface DiscoveryQueryParams {
  composer: string | null;
  collection: string | null;
  selected: Selections;
  view: string | null;
  search: string;
  after: number;
  limit: number;
}

export interface DiscoverySqlPair {
  pageSql: string;
  pageBindings: unknown[];
  countSql: string;
  countBindings: unknown[];
}

export interface DiscoveryPageResult {
  rows: ScoreRow[];
  next: number | null;
  total: number;
}

const SELECT_SCORE_COLS =
  'SELECT s.number,s.id,s.composer,s.collection,s.file,s.metadata,f.object_name';

export const MAX_BIGRAM_JOINS = 4;
export const MAX_SEARCH_TERMS = 12;

export function uniqueSearchTerms(search: string): string[] {
  if (!search) return [];
  return [...new Set(searchTerms(search))];
}

const COMMON_CATALOG_BIGRAMS = new Set(['op', 'no', 'in', 'de', 'la', 'le', 'du', 'et', 'en']);

function bigramSelectivityRank(term: string): number {
  if (/^\d+$/.test(term)) return 0;
  for (let i = 0; i < term.length; i++) {
    if (term.charCodeAt(i) > 0x7f) return 1;
  }
  if (COMMON_CATALOG_BIGRAMS.has(term)) return 3;
  return 2;
}

function quoteFtsTerm(term: string): string {
  return '"' + term.replaceAll('"', '""') + '"';
}

export function buildDiscoveryQueries(params: DiscoveryQueryParams): DiscoverySqlPair | null {
  const { composer, collection, selected, view, search, after, limit } = params;

  const facets: Array<[string, string]> = [];
  for (const d of dimensions) {
    const value = selected[d];
    if (value) facets.push([d, value]);
  }
  if (view === 'compare') facets.push(['view', 'compare']);
  else if (view === 'practice') facets.push(['view', 'practice']);

  let compareGoalIds: string[] | null = null;
  if (view === 'compare' && selected.goal) {
    compareGoalIds = [
      ...new Set(
        studyData
          .filter((s) => s.comparison && s.goals.includes(selected.goal!))
          .map((s) => s.score),
      ),
    ];
    if (compareGoalIds.length === 0) return null;
  }

  const terms = search ? uniqueSearchTerms(search).slice(0, MAX_SEARCH_TERMS) : [];
  const ftsTerms = terms.filter((t) => [...t].length >= 3);
  const bigramTerms = terms
    .filter((t) => [...t].length === 2)
    .sort((a, b) => bigramSelectivityRank(a) - bigramSelectivityRank(b));
  const songMatch = search ? matchSongDetails(search) : null;
  const hasSearch = terms.length > 0 || songMatch !== null;
  const ftsQuery = ftsTerms.map(quoteFtsTerm).join(' ');

  const needsScoreTableForCount = Boolean(composer || collection || compareGoalIds);
  const appendScoreFilters = (where: string[], bindings: unknown[]) => {
    if (composer) {
      where.push('s.composer=?');
      bindings.push(composer);
    }
    if (collection) {
      where.push('s.collection=?');
      bindings.push(collection);
    }
    if (compareGoalIds) {
      where.push('s.id IN (SELECT value FROM json_each(?))');
      bindings.push(JSON.stringify(compareGoalIds));
    }
  };

  // Mode 1: Mendelssohn Songs Without Words exact-match semantics combined with search
  if (hasSearch && songMatch) {
    const cteBindings: unknown[] = [];
    let branch1: string;
    if (ftsTerms.length > 0) {
      const b1Where = ['catalog_score_search_fts MATCH ?'];
      cteBindings.push(ftsQuery);
      for (const term of terms) {
        b1Where.push('INSTR(cs.search_text,?)>0');
        cteBindings.push(term);
      }
      b1Where.push('cs.id NOT IN (SELECT value FROM json_each(?))');
      cteBindings.push(JSON.stringify(songMatch.allSongIds));
      branch1 =
        'SELECT cs.number FROM catalog_score_search_fts ' +
        'JOIN catalog_score_search cs ON cs.number=catalog_score_search_fts.rowid ' +
        'WHERE ' +
        b1Where.join(' AND ');
    } else if (bigramTerms.length > 0) {
      const joinedBigrams = bigramTerms.slice(0, MAX_BIGRAM_JOINS);
      const extraJoins: string[] = [];
      for (let i = 1; i < joinedBigrams.length; i++) {
        extraJoins.push(
          `JOIN catalog_score_search_bigrams b${i} ON b${i}.bigram=? AND b${i}.number=b0.number`,
        );
        cteBindings.push(joinedBigrams[i]);
      }
      const extraJoinSql = extraJoins.length ? ' ' + extraJoins.join(' ') : '';
      const b1Where = ['b0.bigram=?'];
      cteBindings.push(joinedBigrams[0]);
      for (const term of terms) {
        b1Where.push('INSTR(cs.search_text,?)>0');
        cteBindings.push(term);
      }
      b1Where.push('cs.id NOT IN (SELECT value FROM json_each(?))');
      cteBindings.push(JSON.stringify(songMatch.allSongIds));
      branch1 =
        `SELECT cs.number FROM catalog_score_search_bigrams b0${extraJoinSql} ` +
        'JOIN catalog_score_search cs ON cs.number=b0.number ' +
        'WHERE ' +
        b1Where.join(' AND ');
    } else {
      const b1Where: string[] = [];
      for (const term of terms) {
        b1Where.push('INSTR(cs.search_text,?)>0');
        cteBindings.push(term);
      }
      b1Where.push('cs.id NOT IN (SELECT value FROM json_each(?))');
      cteBindings.push(JSON.stringify(songMatch.allSongIds));
      branch1 = 'SELECT cs.number FROM catalog_score_search cs WHERE ' + b1Where.join(' AND ');
    }

    let cteSql = `WITH search_hits(number) AS (${branch1}`;
    if (songMatch.matchedSongIds.length > 0) {
      cteSql +=
        ' UNION SELECT cs.number FROM catalog_score_search cs WHERE cs.id IN (SELECT value FROM json_each(?))';
      cteBindings.push(JSON.stringify(songMatch.matchedSongIds));
    }
    cteSql += ') ';

    const facetJoins: string[] = [];
    const facetBindings: unknown[] = [];
    facets.forEach(([dim, val], idx) => {
      facetJoins.push(
        `JOIN catalog_score_facets f${idx} ON f${idx}.dimension=? AND f${idx}.value=? AND f${idx}.number=m.number`,
      );
      facetBindings.push(dim, val);
    });
    const facetJoinSql = facetJoins.length ? ' ' + facetJoins.join(' ') : '';

    const pageWhere: string[] = [];
    const pageTailBindings: unknown[] = [];
    appendScoreFilters(pageWhere, pageTailBindings);
    pageWhere.push('s.number>?');
    pageTailBindings.push(after, limit + 1);
    const pageSql =
      `${cteSql}${SELECT_SCORE_COLS} FROM search_hits m${facetJoinSql} ` +
      `JOIN catalog_scores s ON s.number=m.number JOIN catalog_files f ON f.path=s.file ` +
      `WHERE ${pageWhere.join(' AND ')} ORDER BY s.number LIMIT ?`;

    const countWhere: string[] = [];
    const countTailBindings: unknown[] = [];
    if (needsScoreTableForCount) appendScoreFilters(countWhere, countTailBindings);
    const countSql =
      `${cteSql}SELECT COUNT(*) AS total FROM search_hits m${facetJoinSql}` +
      (needsScoreTableForCount ? ' JOIN catalog_scores s ON s.number=m.number' : '') +
      (countWhere.length ? ' WHERE ' + countWhere.join(' AND ') : '');

    return {
      pageSql,
      pageBindings: [...cteBindings, ...facetBindings, ...pageTailBindings],
      countSql,
      countBindings: [...cteBindings, ...facetBindings, ...countTailBindings],
    };
  }

  // Mode 2: 3+ character search narrowed by FTS5 trigram index + exact INSTR verification
  if (hasSearch && ftsTerms.length > 0) {
    const facetJoins: string[] = [];
    const facetBindings: unknown[] = [];
    facets.forEach(([dim, val], idx) => {
      facetJoins.push(
        `JOIN catalog_score_facets f${idx} ON f${idx}.dimension=? AND f${idx}.value=? AND f${idx}.number=cs.number`,
      );
      facetBindings.push(dim, val);
    });
    const facetJoinSql = facetJoins.length ? ' ' + facetJoins.join(' ') : '';

    const baseWhere = ['catalog_score_search_fts MATCH ?'];
    const baseBindings: unknown[] = [ftsQuery];
    for (const term of terms) {
      baseWhere.push('INSTR(cs.search_text,?)>0');
      baseBindings.push(term);
    }

    const cursorCol =
      facets.length > 0
        ? 'f0.number'
        : composer || collection
          ? 's.number'
          : 'catalog_score_search_fts.rowid';

    const pageWhere = [...baseWhere];
    const pageTailBindings: unknown[] = [...baseBindings];
    appendScoreFilters(pageWhere, pageTailBindings);
    pageWhere.push(`${cursorCol}>?`);
    pageTailBindings.push(after, limit + 1);
    const pageSql =
      `${SELECT_SCORE_COLS} FROM catalog_score_search_fts ` +
      `JOIN catalog_score_search cs ON cs.number=catalog_score_search_fts.rowid${facetJoinSql} ` +
      `JOIN catalog_scores s ON s.number=cs.number JOIN catalog_files f ON f.path=s.file ` +
      `WHERE ${pageWhere.join(' AND ')} ORDER BY ${cursorCol} LIMIT ?`;

    const countWhere = [...baseWhere];
    const countTailBindings: unknown[] = [...baseBindings];
    if (needsScoreTableForCount) appendScoreFilters(countWhere, countTailBindings);
    const countSql =
      `SELECT COUNT(*) AS total FROM catalog_score_search_fts ` +
      `JOIN catalog_score_search cs ON cs.number=catalog_score_search_fts.rowid${facetJoinSql}` +
      (needsScoreTableForCount ? ' JOIN catalog_scores s ON s.number=cs.number' : '') +
      ` WHERE ${countWhere.join(' AND ')}`;

    return {
      pageSql,
      pageBindings: [...facetBindings, ...pageTailBindings],
      countSql,
      countBindings: [...facetBindings, ...countTailBindings],
    };
  }

  // Mode 3: Short-term search (every term < 3 chars) via bigram index or narrowed INSTR scan
  if (hasSearch) {
    if (bigramTerms.length > 0) {
      const joinedBigrams = bigramTerms.slice(0, MAX_BIGRAM_JOINS);
      const extraJoins: string[] = [];
      const joinBindings: unknown[] = [];
      for (let i = 1; i < joinedBigrams.length; i++) {
        extraJoins.push(
          `JOIN catalog_score_search_bigrams b${i} ON b${i}.bigram=? AND b${i}.number=b0.number`,
        );
        joinBindings.push(joinedBigrams[i]);
      }
      facets.forEach(([dim, val], idx) => {
        extraJoins.push(
          `JOIN catalog_score_facets f${idx} ON f${idx}.dimension=? AND f${idx}.value=? AND f${idx}.number=b0.number`,
        );
        joinBindings.push(dim, val);
      });
      const extraJoinSql = extraJoins.length ? ' ' + extraJoins.join(' ') : '';

      const baseWhere = ['b0.bigram=?'];
      const baseBindings: unknown[] = [joinedBigrams[0]];
      for (const term of terms) {
        baseWhere.push('INSTR(cs.search_text,?)>0');
        baseBindings.push(term);
      }

      const pageWhere = [...baseWhere];
      const pageTailBindings: unknown[] = [...baseBindings];
      appendScoreFilters(pageWhere, pageTailBindings);
      pageWhere.push('b0.number>?');
      pageTailBindings.push(after, limit + 1);
      const pageSql =
        `${SELECT_SCORE_COLS} FROM catalog_score_search_bigrams b0${extraJoinSql} ` +
        `JOIN catalog_score_search cs ON cs.number=b0.number ` +
        `JOIN catalog_scores s ON s.number=b0.number JOIN catalog_files f ON f.path=s.file ` +
        `WHERE ${pageWhere.join(' AND ')} ORDER BY b0.number LIMIT ?`;

      const countWhere = [...baseWhere];
      const countTailBindings: unknown[] = [...baseBindings];
      if (needsScoreTableForCount) appendScoreFilters(countWhere, countTailBindings);
      const countSql =
        `SELECT COUNT(*) AS total FROM catalog_score_search_bigrams b0${extraJoinSql} ` +
        `JOIN catalog_score_search cs ON cs.number=b0.number` +
        (needsScoreTableForCount ? ' JOIN catalog_scores s ON s.number=b0.number' : '') +
        ` WHERE ${countWhere.join(' AND ')}`;

      return {
        pageSql,
        pageBindings: [...joinBindings, ...pageTailBindings],
        countSql,
        countBindings: [...joinBindings, ...countTailBindings],
      };
    }

    if (facets.length > 0) {
      const [firstDim, firstVal] = facets[0];
      const extraJoins: string[] = [];
      const extraBindings: unknown[] = [];
      for (let i = 1; i < facets.length; i++) {
        extraJoins.push(
          `JOIN catalog_score_facets f${i} ON f${i}.dimension=? AND f${i}.value=? AND f${i}.number=f0.number`,
        );
        extraBindings.push(facets[i][0], facets[i][1]);
      }
      const extraJoinSql = extraJoins.length ? ' ' + extraJoins.join(' ') : '';

      const baseWhere = ['f0.dimension=?', 'f0.value=?'];
      const baseBindings: unknown[] = [firstDim, firstVal];
      for (const term of terms) {
        baseWhere.push('INSTR(cs.search_text,?)>0');
        baseBindings.push(term);
      }

      const pageWhere = [...baseWhere];
      const pageTailBindings: unknown[] = [...baseBindings];
      appendScoreFilters(pageWhere, pageTailBindings);
      pageWhere.push('f0.number>?');
      pageTailBindings.push(after, limit + 1);
      const pageSql =
        `${SELECT_SCORE_COLS} FROM catalog_score_facets f0${extraJoinSql} ` +
        `JOIN catalog_score_search cs ON cs.number=f0.number ` +
        `JOIN catalog_scores s ON s.number=f0.number JOIN catalog_files f ON f.path=s.file ` +
        `WHERE ${pageWhere.join(' AND ')} ORDER BY f0.number LIMIT ?`;

      const countWhere = [...baseWhere];
      const countTailBindings: unknown[] = [...baseBindings];
      if (needsScoreTableForCount) appendScoreFilters(countWhere, countTailBindings);
      const countSql =
        `SELECT COUNT(*) AS total FROM catalog_score_facets f0${extraJoinSql} ` +
        `JOIN catalog_score_search cs ON cs.number=f0.number` +
        (needsScoreTableForCount ? ' JOIN catalog_scores s ON s.number=f0.number' : '') +
        ` WHERE ${countWhere.join(' AND ')}`;

      return {
        pageSql,
        pageBindings: [...extraBindings, ...pageTailBindings],
        countSql,
        countBindings: [...extraBindings, ...countTailBindings],
      };
    }

    if (composer || collection) {
      const baseWhere: string[] = [];
      const baseBindings: unknown[] = [];
      appendScoreFilters(baseWhere, baseBindings);
      for (const term of terms) {
        baseWhere.push('INSTR(cs.search_text,?)>0');
        baseBindings.push(term);
      }
      const pageWhere = [...baseWhere, 's.number>?'];
      const pageSql =
        `${SELECT_SCORE_COLS} FROM catalog_scores s ` +
        `JOIN catalog_score_search cs ON cs.number=s.number JOIN catalog_files f ON f.path=s.file ` +
        `WHERE ${pageWhere.join(' AND ')} ORDER BY s.number LIMIT ?`;
      const countSql =
        `SELECT COUNT(*) AS total FROM catalog_scores s ` +
        `JOIN catalog_score_search cs ON cs.number=s.number WHERE ${baseWhere.join(' AND ')}`;
      return {
        pageSql,
        pageBindings: [...baseBindings, after, limit + 1],
        countSql,
        countBindings: baseBindings,
      };
    }

    const baseWhere = terms.map(() => 'INSTR(cs.search_text,?)>0');
    const baseBindings: unknown[] = [...terms];
    const pageSql =
      `${SELECT_SCORE_COLS} FROM catalog_score_search cs ` +
      `JOIN catalog_scores s ON s.number=cs.number JOIN catalog_files f ON f.path=s.file ` +
      `WHERE ${baseWhere.join(' AND ')} AND cs.number>? ORDER BY cs.number LIMIT ?`;
    const countSql = `SELECT COUNT(*) AS total FROM catalog_score_search cs WHERE ${baseWhere.join(' AND ')}`;
    return {
      pageSql,
      pageBindings: [...baseBindings, after, limit + 1],
      countSql,
      countBindings: baseBindings,
    };
  }

  // Mode 4a: Facet / view filters without search terms
  if (facets.length > 0) {
    const [firstDim, firstVal] = facets[0];
    const extraJoins: string[] = [];
    const extraBindings: unknown[] = [];
    for (let i = 1; i < facets.length; i++) {
      extraJoins.push(
        `JOIN catalog_score_facets f${i} ON f${i}.dimension=? AND f${i}.value=? AND f${i}.number=f0.number`,
      );
      extraBindings.push(facets[i][0], facets[i][1]);
    }
    const extraJoinSql = extraJoins.length ? ' ' + extraJoins.join(' ') : '';

    const pageWhere = ['f0.dimension=?', 'f0.value=?'];
    const pageTailBindings: unknown[] = [firstDim, firstVal];
    appendScoreFilters(pageWhere, pageTailBindings);
    pageWhere.push('f0.number>?');
    pageTailBindings.push(after, limit + 1);
    const pageSql =
      `${SELECT_SCORE_COLS} FROM catalog_score_facets f0${extraJoinSql} ` +
      `JOIN catalog_scores s ON s.number=f0.number JOIN catalog_files f ON f.path=s.file ` +
      `WHERE ${pageWhere.join(' AND ')} ORDER BY f0.number LIMIT ?`;

    const countWhere = ['f0.dimension=?', 'f0.value=?'];
    const countTailBindings: unknown[] = [firstDim, firstVal];
    if (needsScoreTableForCount) appendScoreFilters(countWhere, countTailBindings);
    const countSql =
      `SELECT COUNT(*) AS total FROM catalog_score_facets f0${extraJoinSql}` +
      (needsScoreTableForCount ? ' JOIN catalog_scores s ON s.number=f0.number' : '') +
      ` WHERE ${countWhere.join(' AND ')}`;

    return {
      pageSql,
      pageBindings: [...extraBindings, ...pageTailBindings],
      countSql,
      countBindings: [...extraBindings, ...countTailBindings],
    };
  }

  // Mode 4b: Punctuation-only search with zero normalized terms and no facets
  const baseWhere: string[] = [];
  const baseBindings: unknown[] = [];
  appendScoreFilters(baseWhere, baseBindings);
  const pageWhere = [...baseWhere, 's.number>?'];
  const pageSql =
    `${SELECT_SCORE_COLS} FROM catalog_scores s JOIN catalog_files f ON f.path=s.file ` +
    `WHERE ${pageWhere.join(' AND ')} ORDER BY s.number LIMIT ?`;
  const countSql = baseWhere.length
    ? `SELECT COUNT(*) AS total FROM catalog_scores s WHERE ${baseWhere.join(' AND ')}`
    : 'SELECT pieces AS total FROM catalog_total WHERE id=1';
  return {
    pageSql,
    pageBindings: [...baseBindings, after, limit + 1],
    countSql,
    countBindings: baseBindings,
  };
}

export async function discoverPage(
  db: D1Database,
  params: DiscoveryQueryParams,
): Promise<DiscoveryPageResult> {
  const queries = buildDiscoveryQueries(params);
  if (!queries) return { rows: [], next: null, total: 0 };

  const [pageResult, countResult] = await db.batch([
    db.prepare(queries.pageSql).bind(...queries.pageBindings),
    db.prepare(queries.countSql).bind(...queries.countBindings),
  ]);

  const results = pageResult.results as ScoreRow[];
  const total = (countResult.results[0] as { total?: number } | undefined)?.total;

  const hasMore = results.length > params.limit;
  const rows = hasMore ? results.slice(0, params.limit) : results;
  return {
    rows,
    next: hasMore ? rows[params.limit - 1].number : null,
    total: Number(total ?? 0),
  };
}
