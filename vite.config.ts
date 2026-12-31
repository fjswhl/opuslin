import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

import { listeningPages } from './scripts/listening-pages.mjs';
import { i18nMessages } from './scripts/i18n-plugin.mjs';
import { seoSitemaps } from './scripts/seo-sitemap.mjs';
import { opuslinPwa } from './scripts/pwa-build.mjs';
import { offlineDictionaries } from './scripts/offline-dictionaries.mjs';
import { scoreTitles } from './scripts/score-titles.mjs';
import { albumSearchIndex } from './scripts/album-search-index.mjs';
import { lilypondWasm } from './scripts/lilypond-wasm.mjs';
import { licenses } from './scripts/licenses.mjs';
import { earlyHints } from './scripts/early-hints.ts';
import { isAppRoute } from './src/appRoutes.ts';
import {
  EDITORIAL_ID_PATTERN,
  isValidEditorialGenre,
  isValidEditorialSetKind,
  querySeedGuidesList,
  querySeedSetDetail,
  querySeedSetsList,
} from './worker/editorial.ts';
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

// Local preview/dev middleware mirroring worker/catalog.ts /api/catalog/{playlists,sets,guides}*
// so `vite preview` and Playwright E2E exercise the real HTTP contract without bundling
// playlists.json/sets.json/guides.json into the browser build. Production traffic is served from Cloudflare D1.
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
    const isPlaylists =
      parsed.pathname === '/api/catalog/playlists' ||
      parsed.pathname.startsWith('/api/catalog/playlists/');
    const isSets =
      parsed.pathname === '/api/catalog/sets' ||
      parsed.pathname.startsWith('/api/catalog/sets/');
    const isGuides = parsed.pathname === '/api/catalog/guides';
    if (!isPlaylists && !isSets && !isGuides) {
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

    if (parsed.pathname.startsWith('/api/catalog/playlists/')) {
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
      return;
    }

    if (parsed.pathname === '/api/catalog/sets') {
      const featuredParam = parsed.searchParams.get('featured');
      if (featuredParam !== null && featuredParam !== '1' && featuredParam !== '0') {
        res.statusCode = 400;
        res.end('Invalid catalog query');
        return;
      }
      const genre = parsed.searchParams.get('genre');
      if (genre !== null && !isValidEditorialGenre(genre)) {
        res.statusCode = 400;
        res.end('Invalid catalog query');
        return;
      }
      const kind = parsed.searchParams.get('kind');
      if (kind !== null && !isValidEditorialSetKind(kind)) {
        res.statusCode = 400;
        res.end('Invalid catalog query');
        return;
      }
      const composer = parsed.searchParams.get('composer')?.trim() ?? null;
      if (composer !== null && (!composer || composer.length > 160)) {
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
        querySeedSetsList({
          featured: featuredParam === '1',
          genre: genre ?? undefined,
          kind: kind ?? undefined,
          composer: composer ?? undefined,
          q: q || undefined,
        }),
      );
      return;
    }

    if (parsed.pathname.startsWith('/api/catalog/sets/')) {
      const id = parsed.pathname.slice('/api/catalog/sets/'.length);
      if (!EDITORIAL_ID_PATTERN.test(id)) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      const detail = querySeedSetDetail(id);
      if (!detail) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      sendJson(200, detail);
      return;
    }

    const featuredParam = parsed.searchParams.get('featured');
    if (featuredParam !== null && featuredParam !== '1' && featuredParam !== '0') {
      res.statusCode = 400;
      res.end('Invalid catalog query');
      return;
    }
    const composer = parsed.searchParams.get('composer')?.trim() ?? null;
    if (composer !== null && (!composer || composer.length > 160)) {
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
      querySeedGuidesList({
        featured: featuredParam === '1',
        composer: composer ?? undefined,
        q: q || undefined,
      }),
    );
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
  plugins: [spaRoutes(), previewPlaylistsApi(), i18nMessages(), react(), tailwindcss(), lilypondWasm(), licenses(), listeningPages(), seoSitemaps(), scoreTitles(), albumSearchIndex(), offlineDictionaries(), opuslinPwa(), earlyHints()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  optimizeDeps: {
    exclude: ['@sightread/lilypond-wasm', 'onnxruntime-web'],
  },
  worker: {
    format: 'es',
    plugins: () => [i18nMessages(), lilypondWasm(), scoreTitles()],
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
