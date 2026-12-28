import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { buildPrecomputedAlbumSearchIndex } from '../src/components/repertoire/albumSearchNormalize.ts';

const DEV_ENDPOINT = '/@opuslin/album-search-index.json';

export function computeBuildAlbumSearchIndex(root = process.cwd()) {
  const albums = JSON.parse(readFileSync(resolve(root, 'catalog/works/albums.json'), 'utf8'));
  const scoreTitles = JSON.parse(readFileSync(resolve(root, 'catalog/score-titles.json'), 'utf8'));
  return buildPrecomputedAlbumSearchIndex(albums, scoreTitles);
}

function writeCacheIfChanged(cacheFile, payloadJson) {
  mkdirSync(dirname(cacheFile), { recursive: true });
  try {
    if (readFileSync(cacheFile, 'utf8') === payloadJson) return;
  } catch { /* Cache file does not exist yet. */ }
  writeFileSync(cacheFile, payloadJson, 'utf8');
}

// Precompute normalized album/track/cycle search tokens at build time and emit
// dist/assets/album-search-index-<hash>.json via ?url&no-inline (runtime-cached by
// scripts/pwa-worker.js), mirroring scripts/score-titles.mjs. In Vite dev mode,
// serve the index on demand with mtime/size invalidation so local catalog edits
// stay accurate while keeping lazy fallback intact if the fetch fails.
export function albumSearchIndex() {
  const dataFile = resolve('src/components/repertoire/albumSearchData.ts');
  const cacheFile = resolve('.cache/pianora/album-search-index.json');
  const albumsFile = resolve('catalog/works/albums.json');
  const scoreTitlesFile = resolve('catalog/score-titles.json');
  let command = 'build';
  let devCacheKey = '';
  let devCacheBody = '';

  function getDevIndexJson() {
    const albumsStat = statSync(albumsFile);
    const titlesStat = statSync(scoreTitlesFile);
    const key = `${albumsStat.mtimeMs}:${albumsStat.size}:${titlesStat.mtimeMs}:${titlesStat.size}`;
    if (key !== devCacheKey) {
      devCacheBody = JSON.stringify(computeBuildAlbumSearchIndex());
      devCacheKey = key;
    }
    return devCacheBody;
  }

  return {
    name: 'opuslin-album-search-index',
    enforce: 'pre',
    configResolved(config) {
      command = config.command;
    },
    buildStart() {
      if (command !== 'build') return;
      writeCacheIfChanged(cacheFile, JSON.stringify(computeBuildAlbumSearchIndex()));
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?', 1)[0];
        if (pathname !== DEV_ENDPOINT) return next();
        const method = (req.method || 'GET').toUpperCase();
        if (method !== 'GET' && method !== 'HEAD') {
          res.statusCode = 405;
          res.setHeader('Allow', 'GET, HEAD');
          res.end();
          return;
        }
        try {
          const body = getDevIndexJson();
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(method === 'HEAD' ? undefined : body);
        } catch (error) {
          res.statusCode = 500;
          res.end(String(error));
        }
      });
    },
    load(id) {
      const file = resolve(id.split('?', 1)[0]);
      if (file !== dataFile) return;
      if (command === 'build') {
        writeCacheIfChanged(cacheFile, JSON.stringify(computeBuildAlbumSearchIndex()));
        const assetImport = relative(dirname(dataFile), cacheFile).replaceAll('\\', '/');
        return [
          `import albumSearchIndexUrl from ${JSON.stringify(`${assetImport}?url&no-inline`)};`,
          'export async function fetchAlbumSearchIndex() {',
          '  const response = await fetch(albumSearchIndexUrl);',
          "  if (!response.ok) throw new Error('Album search index HTTP ' + response.status);",
          '  return response.json();',
          '}',
        ].join('\n');
      }
      return [
        'export async function fetchAlbumSearchIndex() {',
        `  const response = await fetch(${JSON.stringify(DEV_ENDPOINT)});`,
        "  if (!response.ok) throw new Error('Album search index HTTP ' + response.status);",
        '  return response.json();',
        '}',
      ].join('\n');
    },
  };
}
