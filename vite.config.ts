import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

import { listeningPages } from './scripts/listening-pages.mjs';
import { seoSitemaps } from './scripts/seo-sitemap.mjs';
import { opuslinPwa } from './scripts/pwa-build.mjs';
import { offlineDictionaries } from './scripts/offline-dictionaries.mjs';
import { scoreTitles } from './scripts/score-titles.mjs';
import { lilypondWasm } from './scripts/lilypond-wasm.mjs';
import { licenses } from './scripts/licenses.mjs';
import { earlyHints } from './scripts/early-hints.ts';
import { isAppRoute } from './src/appRoutes.ts';
import {
  isValidPlaylistCategory,
  PLAYLIST_ID_PATTERN,
  querySeedPlaylistDetail,
  querySeedPlaylistsList,
} from './worker/playlists.ts';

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

// Local preview/dev middleware mirroring worker/catalog.ts /api/catalog/playlists*
// so `vite preview` and Playwright E2E exercise the real HTTP contract without bundling
// playlists.json into the browser build. Production traffic is served from Cloudflare D1.
function previewPlaylistsApi() {
  type Req = { method?: string; url?: string };
  type Res = {
    statusCode: number;
    setHeader(name: string, value: string): void;
    end(body?: string): void;
  };
  const handler = (req: Req, res: Res, next: () => void) => {
    if (!req.url) return next();
    const parsed = new URL(req.url, 'http://localhost');
    if (
      parsed.pathname !== '/api/catalog/playlists' &&
      !parsed.pathname.startsWith('/api/catalog/playlists/')
    ) {
      return next();
    }
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      res.statusCode = 405;
      res.setHeader('Allow', 'GET, HEAD');
      res.end();
      return;
    }
    const sendJson = (status: number, body?: unknown) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.end(method === 'HEAD' || body === undefined ? undefined : JSON.stringify(body));
    };

    if (parsed.pathname === '/api/catalog/playlists') {
      const featuredParam = parsed.searchParams.get('featured');
      if (featuredParam !== null && featuredParam !== '1' && featuredParam !== '0') {
        res.statusCode = 400;
        res.end('Invalid catalog query');
        return;
      }
      const category = parsed.searchParams.get('category');
      if (category !== null && !isValidPlaylistCategory(category)) {
        res.statusCode = 400;
        res.end('Invalid catalog query');
        return;
      }
      const q = parsed.searchParams.get('q')?.trim() ?? '';
      if (q.length > 100) {
        res.statusCode = 400;
        res.end('Invalid catalog query');
        return;
      }
      sendJson(
        200,
        querySeedPlaylistsList({
          featured: featuredParam === '1',
          category: category ?? undefined,
          q: q || undefined,
        }),
      );
      return;
    }

    const id = parsed.pathname.slice('/api/catalog/playlists/'.length);
    if (!PLAYLIST_ID_PATTERN.test(id)) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    const detail = querySeedPlaylistDetail(id);
    if (!detail) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    sendJson(200, detail);
  };
  return {
    name: 'opuslin-preview-playlists-api',
    configureServer(server: { middlewares: { use: (fn: typeof handler) => void } }) {
      if (!process.env.PIANORA_CATALOG_ORIGIN) {
        server.middlewares.use(handler);
      }
    },
    configurePreviewServer(server: { middlewares: { use: (fn: typeof handler) => void } }) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig({
  plugins: [spaRoutes(), previewPlaylistsApi(), react(), tailwindcss(), lilypondWasm(), licenses(), listeningPages(), seoSitemaps(), scoreTitles(), offlineDictionaries(), opuslinPwa(), earlyHints()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  optimizeDeps: {
    exclude: ['@sightread/lilypond-wasm', 'onnxruntime-web'],
  },
  worker: {
    format: 'es',
    plugins: () => [lilypondWasm(), scoreTitles()],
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
