import translations from './score-titles.json';
import { chineseComposerNames } from './composers';

// Bump when an existing published score file hash is replaced so edge and
// browser metadata caches pick up the updated file URL immediately.
export const CATALOG_METADATA_VERSION = 2;

// Title and composer corrections invalidate both browser and edge search results,
// including cached empty lists. Keep score-file URLs stable for offline readers.
export function computeTitleRevision(
  titles: Record<string, unknown>,
  composers: Record<string, string>,
) {
  const data = JSON.stringify([CATALOG_METADATA_VERSION, titles, composers]);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}

export const scoreTitleRevision = computeTitleRevision(translations, chineseComposerNames);
