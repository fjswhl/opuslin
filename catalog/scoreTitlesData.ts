import translations from './score-titles.json';

export interface ScoreTitleEntry {
  name: string;
  nameEn: string;
  aliases: string;
}

export type ScoreTitleMap = Record<string, ScoreTitleEntry>;

// In Node, Vitest, dev, and Cloudflare Workers, the dictionary is available
// synchronously. Production Vite builds replace this module via scripts/score-titles.mjs
// so score-titles.json is emitted as a hashed static asset and fetched on demand.
export function getInitialScoreTitles(): ScoreTitleMap | null {
  return translations as ScoreTitleMap;
}

export async function fetchScoreTitles(): Promise<ScoreTitleMap> {
  return translations as ScoreTitleMap;
}
