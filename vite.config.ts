import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

import { listeningPages } from './scripts/listening-pages.mjs';
import { opuslinPwa } from './scripts/pwa-build.mjs';
import { offlineDictionaries } from './scripts/offline-dictionaries.mjs';
import { lilypondWasm } from './scripts/lilypond-wasm.mjs';
import { licenses } from './scripts/licenses.mjs';
import { earlyHints } from './scripts/early-hints.ts';
import { isAppRoute } from './src/appRoutes.ts';

// Support History API routes containing dots (e.g. /composers/C.%20P.%20E.%20Bach)
// in Vite dev and preview servers without intercepting static pages or missing assets.
function spaRoutes() {
  const isDedicatedStatic = (pathname: string) =>
    pathname === '/' || pathname === '/index.html' || /^\/listen\/(?:[a-z0-9_]+\/v1\/)?$/.test(pathname);
  const middleware = (req: { method?: string; url?: string; headers: Record<string, string | string[] | undefined> }, _res: unknown, next: () => void) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && req.url) {
      const accept = String(req.headers.accept ?? '');
      if (accept.includes('text/html') || accept.includes('*/*')) {
        const parsed = new URL(req.url, 'http://localhost');
        if (!isDedicatedStatic(parsed.pathname) && isAppRoute(parsed.pathname)) {
          req.url = '/index.html';
        }
      }
    }
    next();
  };
  return {
    name: 'opuslin-spa-routes',
    configureServer(server: { middlewares: { use: (fn: typeof middleware) => void } }) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server: { middlewares: { use: (fn: typeof middleware) => void } }) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [spaRoutes(), react(), tailwindcss(), lilypondWasm(), licenses(), listeningPages(), offlineDictionaries(), opuslinPwa(), earlyHints()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  optimizeDeps: {
    exclude: ['@sightread/lilypond-wasm', 'onnxruntime-web'],
  },
  worker: {
    format: 'es',
    plugins: () => [lilypondWasm()],
  },
  build: {
    target: 'es2024',
    reportCompressedSize: false,
    // Give the module graph fresh URLs after an upstream cache stored the
    // old app shell under several eight-character chunk hashes.
    rollupOptions: {
      output: {
        assetFileNames: asset => typeof asset.source !== 'string' && asset.names.some(name => name.endsWith('.mp3'))
          ? `recordings/[name]-[hash]-${asset.source.byteLength}[extname]`
          : 'assets/[name]-[hash][extname]',
        entryFileNames: 'assets/[name]-[hash:12].js',
        chunkFileNames: 'assets/[name]-[hash:12].js',
      },
    },
  },
  server: {
    proxy: Object.fromEntries(['/api/catalog/', '/presets/'].map(path => [path, {
      target: process.env.PIANORA_CATALOG_ORIGIN || 'https://opuslin.uk', changeOrigin: true,
    }])),
    host: '127.0.0.1',
    port: 5173,
  },
});
