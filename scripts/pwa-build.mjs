import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_ROUTE_PATTERNS } from '../src/appRoutes.ts';

// Emit the worker after Vite has produced the real HTML, route chunks and worker binaries.
// Stable public filenames get content-addressed cache keys as well.
export function opuslinPwa() {
  return {
    name: 'opuslin-pwa',
    apply: 'build',
    enforce: 'post',
    // Vite still adds preload URLs to chunks after normal generateBundle hooks.
    generateBundle: { order: 'post', handler: generateWorker },
  };
}

function generateWorker(_options, bundle) {
  const html = bundle['index.html'].source;
  const assets = Object.keys(bundle)
    .filter((name) => name.startsWith('assets/'))
    .map((name) => '/' + name);
  const runtime = {};
  for (const dir of ['audio', 'irs', 'spessa', 'ort', 'icons']) {
    const root = resolve('public', dir);
    let files;
    try {
      files = readdirSync(root);
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }
    for (const file of files.filter((f) => /\.(js|mjs|wav|png|svg)$/.test(f))) {
      runtime['/' + dir + '/' + file] = digest(readFileSync(resolve(root, file)));
    }
  }
  runtime['/manifest.webmanifest'] = digest(readFileSync('public/manifest.webmanifest'));
  // The app shell needs the wordmark and favicon. Installers fetch raster icons
  // at the appropriate size; like album art, they're cached when requested.
  const core = new Set([
    '/manifest.webmanifest',
    '/icons/opuslin.svg',
    '/icons/opuslin-signature.svg',
  ]);
  function include(chunk) {
    if (!chunk || chunk.type !== 'chunk' || core.has('/' + chunk.fileName)) return;
    core.add('/' + chunk.fileName);
    for (const css of chunk.viteMetadata?.importedCss ?? []) core.add('/' + css);
    for (const dep of chunk.imports) include(bundle[dep]);
  }
  const coreScreen = /\/components\/(Workspace|StudioPanel|records\/MyPerformances)\.tsx$/;
  for (const entry of Object.values(bundle)) {
    if (
      entry.type === 'chunk' &&
      (entry.isEntry ||
        coreScreen.test(entry.facadeModuleId ?? '') ||
        entry.moduleIds.some((id) => coreScreen.test(id)))
    )
      include(entry);
  }
  // Match verify-pwa.py: count each install request once, before HTTP
  // compression. The release build may contain more packs than a local one.
  const budget = 1024 * 1024;
  let bytes = 0;
  for (const path of core) {
    const file = bundle[path.slice(1)];
    bytes += file
      ? Buffer.byteLength(file.type === 'chunk' ? file.code : file.source)
      : statSync('public' + path).size;
  }
  const summary = `PWA install: ${bytes} bytes uncompressed (must be below ${budget})`;
  if (bytes >= budget) this.error(summary);
  this.info(summary);
  const routes = APP_ROUTE_PATTERNS.map((pattern) => pattern.source);
  const config = { html, assets, runtime, core: [...core], routes };
  const worker = readFileSync(new URL('./pwa-worker.js', import.meta.url), 'utf8');
  this.emitFile({
    type: 'asset',
    fileName: 'sw.js',
    source: 'const BUILD = ' + JSON.stringify(config) + ';\n' + worker,
  });
}

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex').slice(0, 24);
}
