import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chineseComposerNames } from '../catalog/composers.ts';

function readCatalogMetadataVersion(root = process.cwd()) {
  const source = readFileSync(resolve(root, 'catalog/scoreTitleRevision.ts'), 'utf8');
  const match = /\bexport\s+const\s+CATALOG_METADATA_VERSION\s*=\s*(\d+)\s*;/.exec(source);
  if (!match) {
    throw new Error('Unable to read CATALOG_METADATA_VERSION from catalog/scoreTitleRevision.ts');
  }
  return Number(match[1]);
}

export function computeBuildScoreTitleRevision(root = process.cwd()) {
  const version = readCatalogMetadataVersion(root);
  const titles = JSON.parse(readFileSync(resolve(root, 'catalog/score-titles.json'), 'utf8'));
  const data = JSON.stringify([version, titles, chineseComposerNames]);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}

// Keep catalog/score-titles.json out of the static entry and PWA core install bundles:
// 1. Precompute scoreTitleRevision at build time so callers never bundle the dictionary
//    or composer table just to attach ?titles=<rev> cache-busting query params.
// 2. Replace catalog/scoreTitlesData.ts with an asset URL fetch (?url&no-inline) so Vite
//    emits dist/assets/score-titles-<hash>.json (runtime-cached by scripts/pwa-worker.js).
export function scoreTitles() {
  const revisionFile = resolve('catalog/scoreTitleRevision.ts');
  const dataFile = resolve('catalog/scoreTitlesData.ts');
  return {
    name: 'opuslin-score-titles',
    apply: 'build',
    enforce: 'pre',
    load(id) {
      const file = resolve(id.split('?', 1)[0]);
      if (file === revisionFile) {
        const version = readCatalogMetadataVersion();
        const rev = computeBuildScoreTitleRevision();
        return [
          `export const CATALOG_METADATA_VERSION = ${version};`,
          `export const scoreTitleRevision = ${JSON.stringify(rev)};`,
        ].join('\n');
      }
      if (file === dataFile) {
        return [
          "import scoreTitlesUrl from './score-titles.json?url&no-inline';",
          'export function getInitialScoreTitles() { return null; }',
          'export async function fetchScoreTitles() {',
          '  const response = await fetch(scoreTitlesUrl);',
          "  if (!response.ok) throw new Error('Score titles HTTP ' + response.status);",
          '  return response.json();',
          '}',
        ].join('\n');
      }
    },
  };
}
