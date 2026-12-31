import type { AlbumPlayback } from '../../store/useScoreStore';

export type OpenScore = (
  id: string,
  play: boolean,
  queue?: AlbumPlayback,
  startAtScoreTime?: number,
) => void;

export interface Work {
  id: number;
  author: string;
  zh: string;
  title: string;
  cn: string;
  opus: string;
  key: string;
  style: string;
  year: string;
  aliases: string;
  groups: string[];
  parts: string[];
  partNames: string[];
  cues?: { at: number; aliases: string }[];
  supplement?: string[];
  matchedPart?: number;
  links: string[][];
  whole?: string[];
  excerpt?: string[];
  scores: [id: string, name: string, english: string][];
}

export interface WorkQuery {
  author?: string;
  term: string;
  group: string;
  state: string;
  offset: number;
  limit: number;
  id: number;
}
export type Suggestion = Pick<Work, 'id' | 'author' | 'zh'> & { score: Work['scores'][number] };
export interface Result {
  suggestions?: Suggestion[];
  rows: Work[];
  total: number;
  part: number;
  error?: boolean;
}

export function availability(work: Work) {
  if (!work.scores.length) return 'missing';
  if (!work.links.length) return 'linked';
  return work.links.every((ids) => ids.length) ? 'complete' : 'partial';
}
