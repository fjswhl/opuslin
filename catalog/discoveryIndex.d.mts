export interface IndexableScore {
  number?: number;
  id: string;
  composer: string;
  collection?: string | null;
  name?: string;
  title?: string | null;
  metadata?: string | Record<string, unknown>;
}

export function computeScoreFacets(score: IndexableScore): Array<[dimension: string, value: string]>;
export function computeScoreSearchText(score: IndexableScore): string;
export function computeScoreBigrams(searchText: string): string[];
export function scoreIndexSql(score: IndexableScore): string[];
