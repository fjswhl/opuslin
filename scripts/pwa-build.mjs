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
  const warm = new Set();
  function include(target, chunk, skip = null) {
    if (!chunk || chunk.type !== 'chunk') return;
    const path = '/' + chunk.fileName;
    if (target.has(path) || skip?.has(path)) return;
    target.add(path);
    for (const css of chunk.viteMetadata?.importedCss ?? []) {
      const cssPath = '/' + css;
      if (!skip?.has(cssPath)) target.add(cssPath);
    }
    for (const dep of chunk.imports) include(target, bundle[dep], skip);
  }
  for (const entry of Object.values(bundle)) {
    if (entry.type === 'chunk' && entry.isEntry) include(core, entry);
  }
  const warmScreen = /\/components\/(Workspace|StudioPanel|records\/MyPerformances)\.tsx$/;
  for (const entry of Object.values(bundle)) {
    if (
      entry.type === 'chunk' &&
      (warmScreen.test(entry.facadeModuleId ?? '') ||
        entry.moduleIds.some((id) => warmScreen.test(id)))
    )
      include(warm, entry, core);
  }
  // Match verify-pwa.py: count each install request once, before HTTP
  // compression. The release build may contain more packs than a local one.
  const budget = 1024 * 1024;
  function measure(paths) {
    let total = 0;
    for (const path of paths) {
      const file = bundle[path.slice(1)];
      total += file
        ? Buffer.byteLength(file.type === 'chunk' ? file.code : file.source)
        : statSync('public' + path).size;
    }
    return total;
  }
  const bytes = measure(core);
  const warmBytes = measure(warm);
  const summary = `PWA install: ${bytes} bytes uncompressed (${core.size} files, must be below ${budget}); idle warm-up: ${warmBytes} bytes (${warm.size} files)`;
  if (bytes >= budget) this.error(summary);
  this.info(summary);
  const routes = APP_ROUTE_PATTERNS.map((pattern) => pattern.source);
  const config = { html, assets, runtime, core: [...core], warm: [...warm], routes };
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
