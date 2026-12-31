import { playbackMetric } from './playback';
import { pulseProxy, type PulseEnv } from './pulse';
import { catalogApi, computeWeakEtag, matchesIfNoneMatch } from './catalog';
import { sharedPerformance } from './sharedPerformance';
import { accountApi } from './accounts';
import type { AccountEnv } from './auth';
import { publicLimit } from './limits';
import { maintainLibrary } from './library';
import { applySeoToHtml, resolveRouteSeo, type RouteSeoMeta } from './seo';
import { knownPlaylistIds } from '../catalog/editorialRevision';
import { isAppRoute, isSharedStudioRoute } from '../src/appRoutes';

interface Env extends AccountEnv, PulseEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  BIG_FILES: R2Bucket;
  CATALOG: D1Database;
  PLAYBACK?: AnalyticsEngineDataset;
}

const TYPES: Record<string, string> = {
  wasm: 'application/wasm',
  onnx: 'application/octet-stream',
  sf2: 'application/octet-stream',
  sf3: 'application/octet-stream',
  dls: 'application/octet-stream',
  mjs: 'text/javascript',
};

const NO_STORE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store',
  'CDN-Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

const RECORDING_CACHE_CONTROL = 'public, max-age=31536000, immutable, no-transform';

function rangeOutsideObject(
  range: RegExpExecArray | null,
  size: number,
): boolean {
  if (!range) return false;
  const [, first, last] = range;
  if (!first) return Number(last) === 0 || size === 0;
  return Number(first) >= size || (last !== '' && Number(last) < Number(first));
}

function unsatisfiable(size: number) {
  return new Response(null, {
    status: 416,
    headers: {
      'content-range': `bytes */${size}`,
      ...NO_STORE_HEADERS,
    },
  });
}

// RFC 9110 §13.1.5: If-Range accepts a strong entity-tag (never W/) or an exact HTTP-date.
function matchesIfRange(
  ifRange: string,
  strongEtag: string | null,
  lastModified?: Date | string | null,
): boolean {
  const trimmed = ifRange.trim();
  if (!trimmed || trimmed.startsWith('W/')) return false;
  if (trimmed.startsWith('"')) {
    return strongEtag !== null && !strongEtag.startsWith('W/') && trimmed === strongEtag;
  }
  if (!lastModified) return false;
  const reqTime = Date.parse(trimmed);
  const modTime = lastModified instanceof Date ? lastModified.getTime() : Date.parse(lastModified);
  if (!Number.isFinite(reqTime) || !Number.isFinite(modTime)) return false;
  return Math.floor(modTime / 1000) === Math.floor(reqTime / 1000);
}

function computeSsrEtag(shellEtag: string, shellPath: string, meta: RouteSeoMeta): string {
  return computeWeakEtag(
    [
      shellEtag,
      shellPath,
      meta.lang,
      meta.canonicalPath,
      meta.title,
      meta.description,
      meta.image,
      meta.ogType,
      meta.robots ?? '',
      meta.ldJson ? JSON.stringify(meta.ldJson) : '',
      meta.noscriptHtml ?? '',
    ].join('\u0000'),
  );
}

// The static asset binding can ignore Range. Keep a normal first play
// streaming, and satisfy Safari probes and seeks against the same hashed file.
async function recording(request: Request, assets: Env['ASSETS'], ctx: ExecutionContext) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: { Allow: 'GET, HEAD', ...NO_STORE_HEADERS },
    });
  }
  const response = await assets.fetch(request);
  if (response.status === 304) {
    const headers = new Headers(response.headers);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', RECORDING_CACHE_CONTROL);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    return new Response(null, { status: 304, headers });
  }
  if (response.status >= 400) {
    void response.body?.cancel();
    return new Response(response.status === 404 ? 'Not Found' : null, {
      status: response.status,
      headers: NO_STORE_HEADERS,
    });
  }
  if (response.status !== 200) {
    const headers = new Headers(response.headers);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', RECORDING_CACHE_CONTROL);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    return new Response(request.method === 'HEAD' ? null : response.body, {
      status: response.status,
      headers,
    });
  }
  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', RECORDING_CACHE_CONTROL);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  if (matchesIfNoneMatch(request.headers.get('if-none-match'), headers.get('etag'))) {
    void response.body?.cancel();
    headers.delete('content-length');
    return new Response(null, { status: 304, headers });
  }
  // The binding sometimes omits Content-Length, even for a known-length
  // stream. Vite includes the exact byte count in the immutable asset URL.
  const size = Number(headers.get('content-length') ?? new URL(request.url).pathname.match(/-(\d+)\.mp3$/)?.[1]);
  if (size) headers.set('Content-Length', String(size));
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('range') ?? '');
  const validator = request.headers.get('if-range');
  const ifRangeOk = !validator || matchesIfRange(validator, headers.get('etag'), headers.get('last-modified'));
  if (!size || !range || !(range[1] || range[2]) || !ifRangeOk) {
    if (request.method === 'HEAD') {
      void response.body?.cancel();
      return new Response(null, { status: 200, headers });
    }
    return new Response(response.body, { headers });
  }
  if (rangeOutsideObject(range, size)) {
    void response.body?.cancel();
    return unsatisfiable(size);
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  if (request.method === 'HEAD') {
    void response.body?.cancel();
    return new Response(null, { status: 206, headers });
  }
  if (!response.body) {
    return new Response(null, { status: 206, headers });
  }
  if (start === 0 && end === size - 1)
    return new Response(response.body, { status: 206, headers });

  // A two-byte probe should not buffer an entire recording in the Worker.
  const part = new FixedLengthStream(end - start + 1);
  const reader = response.body.getReader();
  const writer = part.writable.getWriter();
  ctx.waitUntil((async () => {
    try {
      let offset = 0;
      while (offset <= end) {
        const { done, value } = await reader.read();
        if (done) throw Error('Incomplete recording');
        if (offset + value.length > start)
          await writer.write(value.subarray(Math.max(0, start - offset), end + 1 - offset));
        offset += value.length;
      }
      await writer.close();
    } catch (error) {
      await writer.abort(error);
    } finally {
      await reader.cancel();
    }
  })());
  return new Response(part.readable, { status: 206, headers });
}

// A native tee can queue the whole soundfont for its slower consumer. Await
// both sinks per chunk so a mobile connection never builds an object-sized queue.
function streamAndCache(
  object: R2ObjectBody,
  headers: Headers,
  key: Request,
  ctx: ExecutionContext,
) {
  const client = new FixedLengthStream(object.size);
  const fill = new FixedLengthStream(object.size);
  const clientWriter = client.writable.getWriter();
  const cacheWriter = fill.writable.getWriter();
  let caching = true;
  const cacheTask = caches.default
    .put(key, new Response(fill.readable, { headers }))
    .catch((error) => console.warn('Asset cache fill failed', error))
    .finally(async () => {
      caching = false;
      await fill.readable.cancel().catch(() => {});
    });
  ctx.waitUntil(cacheTask);
  const copy = object.body.pipeTo(
    new WritableStream<Uint8Array>({
      async write(chunk) {
        const cached =
          caching &&
          cacheWriter.write(chunk).catch(() => {
            caching = false;
          });
        await Promise.all([clientWriter.write(chunk), cached]);
      },
      async close() {
        await Promise.all([
          clientWriter.close(),
          cacheWriter.close().catch(() => {}),
        ]);
      },
    }),
  );
  ctx.waitUntil(
    copy.catch((error) =>
      Promise.allSettled([clientWriter.abort(error), cacheWriter.abort(error)]),
    ),
  );
  headers.set('x-pianora-cache', 'MISS');
  return new Response(client.readable, { headers });
}

function clerkScriptOrigin(publishableKey?: string): string | null {
  try {
    const encoded = publishableKey?.split('_')[2];
    if (!encoded) return null;
    const host = atob(encoded).replace(/\$$/, '');
    return /^[a-z0-9.-]+$/i.test(host) ? `https://${host}` : null;
  } catch {
    return null;
  }
}

const APP_PERMISSIONS_POLICY =
  'camera=(), geolocation=(), payment=(), usb=(), microphone=(self), display-capture=(self)';

const WORKER_PREFIXES = [
  '/api/',
  '/presets/',
  '/p/',
  '/recordings/',
  '/packs/',
  '/performance-packs/',
  '/soundfonts/',
  '/models/',
  '/ort/',
];

function isD1BackedSeoRoute(path: string): boolean {
  return (
    /^\/playlists\/[a-z0-9-]{1,64}\/?$/.test(path) ||
    /^\/editor\/[A-Za-z0-9_-]{1,128}\/?$/.test(path)
  );
}

export default {
  async scheduled(_event: ScheduledController, env: Env) {
    await maintainLibrary(env);
  },
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const path = new URL(request.url).pathname;
    // Static assets are served first. During a rolling deployment a miss
    // must stay retryable instead of being cached as HTML under a JS hash.
    if (path.startsWith('/assets/'))
      return new Response('Not Found', { status: 404, headers: NO_STORE_HEADERS });
    // Serve the SPA shell only for validated application routes so unknown paths
    // and scanner probes (e.g. /.env, *.php) continue returning HTTP 404.
    if (isAppRoute(path)) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method Not Allowed', {
          status: 405,
          headers: { Allow: 'GET, HEAD', ...NO_STORE_HEADERS },
        });
      }
      if (isD1BackedSeoRoute(path)) {
        const blocked = await publicLimit(request, path, env);
        if (blocked) return blocked;
      }
      const isPicks = path === '/picks' || path === '/picks/';
      const shellPath = isPicks ? '/listen/' : '/';
      const seoDb = request.method === 'HEAD' ? undefined : env.CATALOG;
      const [assetResponse, seoMeta] = await Promise.all([
        env.ASSETS.fetch(new Request(new URL(shellPath, request.url), { method: request.method })),
        resolveRouteSeo(path, request.headers.get('accept-language'), seoDb),
      ]);
      if (assetResponse.status !== 200) {
        if (assetResponse.status >= 400) {
          void assetResponse.body?.cancel();
          return new Response(assetResponse.status === 404 ? 'Not Found' : null, {
            status: assetResponse.status,
            headers: NO_STORE_HEADERS,
          });
        }
        return assetResponse;
      }
      const headers = new Headers(assetResponse.headers);
      const shellEtag = headers.get('etag') ?? '';
      // Never leak the static unlocalized shell's ETag / Last-Modified / Content-Length onto SSR HTML.
      headers.delete('etag');
      headers.delete('last-modified');
      headers.delete('content-length');
      const clerkOrigin = clerkScriptOrigin(env.CLERK_PUBLISHABLE_KEY);
      const reportScriptSrc = [
        "'self'",
        "'wasm-unsafe-eval'",
        'blob:',
        clerkOrigin ?? 'https://*.clerk.accounts.dev',
        'https://challenges.cloudflare.com',
      ].join(' ');
      headers.set('Content-Security-Policy', "frame-ancestors 'self'; base-uri 'self'; object-src 'none'");
      headers.set(
        'Content-Security-Policy-Report-Only',
        `script-src ${reportScriptSrc}; object-src 'none'; base-uri 'self'; frame-ancestors 'self'`,
      );
      if (new URL(request.url).protocol === 'https:') {
        headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      }
      headers.set('X-Frame-Options', 'SAMEORIGIN');
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
      headers.set('Cross-Origin-Resource-Policy', 'same-origin');
      headers.set('Permissions-Policy', APP_PERMISSIONS_POLICY);
      headers.set('Vary', 'Accept-Language');
      headers.set('CDN-Cache-Control', 'no-store');
      if (isSharedStudioRoute(path)) {
        headers.set('Referrer-Policy', 'no-referrer');
        headers.set('X-Robots-Tag', 'noindex');
        headers.set('Cache-Control', 'private, no-store');
      } else {
        headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        headers.set('Cache-Control', 'no-cache');
        const headPlaylistMatch =
          request.method === 'HEAD'
            ? /^\/playlists\/([a-z0-9-]{1,64})$/.exec(seoMeta.canonicalPath)
            : null;
        const suppressHeadNoindex = Boolean(
          headPlaylistMatch && knownPlaylistIds.has(headPlaylistMatch[1]),
        );
        if (seoMeta.robots && !suppressHeadNoindex) {
          headers.set('X-Robots-Tag', seoMeta.robots);
        }
        // RFC 9110 §9.3.2: HEAD on D1-backed SEO routes skips D1 lookups, so
        // omit ETag rather than emitting a fallback validator that disagrees with GET.
        if (!(request.method === 'HEAD' && isD1BackedSeoRoute(path))) {
          const ssrEtag = computeSsrEtag(shellEtag, shellPath, seoMeta);
          headers.set('ETag', ssrEtag);
          if (matchesIfNoneMatch(request.headers.get('if-none-match'), ssrEtag)) {
            void assetResponse.body?.cancel();
            return new Response(null, { status: 304, headers });
          }
        }
      }
      if (request.method === 'HEAD') {
        void assetResponse.body?.cancel();
        return new Response(null, { status: 200, headers });
      }
      const html = applySeoToHtml(await assetResponse.text(), seoMeta);
      return new Response(html, { status: 200, headers });
    }
    // Reject unknown paths (e.g. scanner probes for /.env or *.php) before
    // rate limiting or R2 lookups so they return 404 without consuming quota.
    if (!WORKER_PREFIXES.some((prefix) => path.startsWith(prefix)))
      return new Response('Not Found', { status: 404, headers: NO_STORE_HEADERS });
    const blocked = await publicLimit(request,path,env);
    if (blocked) return blocked;
    if (path === '/api/playback') return playbackMetric(request, env.PLAYBACK);
    if (path.startsWith('/api/pulse/')) return pulseProxy(request, env);
    if (path.startsWith('/packs/') || path.startsWith('/performance-packs/')) {
      const res = await env.ASSETS.fetch(request);
      if (res.status === 404) {
        void res.body?.cancel();
        return new Response('Not Found', { status: 404, headers: NO_STORE_HEADERS });
      }
      return res;
    }
    if (path.startsWith('/p/') && env.PAUSE_SHARING === '1')
      return new Response('Sharing paused', {
        status: 503,
        headers: {
          'Cache-Control': 'private, no-store',
          'CDN-Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Resource-Policy': 'same-origin',
        },
      });
    if (path.startsWith('/recordings/') && path.endsWith('.mp3')) return recording(request, env.ASSETS, ctx);
    if (path.startsWith('/api/catalog/') || path.startsWith('/presets/')) return catalogApi(request, env, ctx);
    if (path.startsWith('/p/')) {
      const res = await sharedPerformance(request, env);
      const headers = new Headers(res.headers);
      headers.set('CDN-Cache-Control', 'no-store');
      if ((headers.get('content-type') ?? '').includes('text/html')) {
        headers.set('Vary', 'Accept-Language');
      }
      return new Response(res.body, { status: res.status, headers });
    }
    if (new URL(request.url).pathname.startsWith('/api/')) return accountApi(request, env);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: { Allow: 'GET, HEAD', ...NO_STORE_HEADERS },
      });
    }
    const url = new URL(request.url);
    const revision = url.searchParams.get('rev');
    if (revision !== null && !/^[a-f0-9]{32}(?:-\d+)?$/.test(revision)) {
      return new Response('Invalid asset revision', { status: 400, headers: NO_STORE_HEADERS });
    }

    let key: string;
    try { key = decodeURIComponent(url.pathname.slice(1)); }
    catch { return new Response(null, { status: 400, headers: NO_STORE_HEADERS }); }
    const ext = key.split('.').pop() ?? '';
    const rawRange = request.headers.get('range');
    const ifRange = request.headers.get('if-range');
    // Ignore unsupported multipart/malformed ranges and send a complete representation.
    let range = /^bytes=(\d*)-(\d*)$/i.exec(rawRange ?? '');
    if (!range || (!range[1] && !range[2])) {
      range = null;
    }
    const versionedEtag = revision ? `"${revision}"` : null;
    const ifRangeTrimmed = ifRange?.trim() ?? '';
    let deferIfRangeCheck = false;
    if (range && ifRangeTrimmed) {
      if (ifRangeTrimmed.startsWith('W/')) {
        // RFC 9110 §13.1.5: weak validators never match If-Range.
        range = null;
      } else if (versionedEtag && ifRangeTrimmed.startsWith('"')) {
        if (ifRangeTrimmed !== versionedEtag) {
          range = null;
        }
      } else {
        deferIfRangeCheck = true;
      }
    }
    const canCache = Boolean(
      revision &&
        !request.headers.has('if-match') &&
        !request.headers.has('if-unmodified-since') &&
        !deferIfRangeCheck,
    );
    url.search = '';
    if (revision) url.searchParams.set('rev', revision);
    const cacheKey = new Request(url);
    if (canCache) {
      // Forward only cache-relevant range/validator headers; never leak Cookie,
      // Authorization, Cache-Control, or Pragma into caches.default.match.
      const lookupHeaders = new Headers();
      if (range && rawRange) lookupHeaders.set('range', rawRange);
      const inm = request.headers.get('if-none-match');
      if (inm) lookupHeaders.set('if-none-match', inm);
      const lookup = new Request(cacheKey, { headers: lookupHeaders });
      const hit = await caches.default.match(lookup);
      if (hit) {
        const size = Number(
          hit.headers.get('content-range')?.split('/')[1] ??
            hit.headers.get('content-length'),
        );
        if (hit.status !== 304 && size > 0 && rangeOutsideObject(range, size)) {
          void hit.body?.cancel();
          return unsatisfiable(size);
        }
        const headers = new Headers(hit.headers);
        headers.set('x-pianora-cache', 'HIT');
        if (hit.status === 304) {
          void hit.body?.cancel();
          return new Response(null, { status: 304, headers });
        }
        return new Response(request.method === 'HEAD' ? null : hit.body, {
          status: hit.status,
          headers,
        });
      }
    }

    const r2RangeHeaders = new Headers();
    if (range && rawRange) r2RangeHeaders.set('range', rawRange);
    const r2OnlyIfHeaders = new Headers();
    for (const h of ['if-match', 'if-none-match', 'if-modified-since', 'if-unmodified-since']) {
      const v = request.headers.get(h);
      if (v !== null) r2OnlyIfHeaders.set(h, v);
    }
    let obj = await env.BIG_FILES.get(key, {
      range: range ? r2RangeHeaders : undefined,
      onlyIf: r2OnlyIfHeaders,
    });
    if (!obj) {
      // Old clients still use static tokenizer JSON and ORT loaders.
      if (!revision && !['sf2', 'sf3', 'dls', 'onnx', 'wasm'].includes(ext))
        return env.ASSETS.fetch(request);
      return new Response('Not Found', { status: 404, headers: NO_STORE_HEADERS });
    }
    if (revision && revision !== obj.etag) {
      if ('body' in obj) await obj.body.cancel();
      return new Response('Asset revision unavailable', {
        status: 404,
        headers: NO_STORE_HEADERS,
      });
    }
    if (
      deferIfRangeCheck &&
      range &&
      'body' in obj &&
      !matchesIfRange(ifRangeTrimmed, obj.httpEtag, obj.uploaded)
    ) {
      await obj.body.cancel();
      range = null;
      const fullObj = await env.BIG_FILES.get(key, { onlyIf: r2OnlyIfHeaders });
      if (!fullObj) {
        return new Response('Not Found', { status: 404, headers: NO_STORE_HEADERS });
      }
      obj = fullObj;
    }

    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set('etag', obj.httpEtag);
    headers.set('accept-ranges', 'bytes');
    headers.set('content-type', TYPES[ext] ?? 'application/octet-stream');
    headers.set(
      'cache-control',
      revision
        ? 'public, max-age=31536000, immutable, no-transform'
        : 'public, max-age=0, must-revalidate',
    );
    headers.set('x-content-type-options', 'nosniff');
    headers.set('cross-origin-resource-policy', 'same-origin');
    if (!('body' in obj)) {
      const precondition =
        request.headers.has('if-match') ||
        request.headers.has('if-unmodified-since');
      if (precondition) {
        return new Response(null, { status: 412, headers: NO_STORE_HEADERS });
      }
      return new Response(null, { status: 304, headers });
    }

    if (rangeOutsideObject(range, obj.size)) {
      await obj.body.cancel();
      return unsatisfiable(obj.size);
    }
    let status = 200;
    if (range && obj.range && obj.size > 0) {
      const isSuffix = 'suffix' in obj.range && typeof obj.range.suffix === 'number';
      const off = isSuffix
        ? Math.max(0, obj.size - (obj.range as { suffix: number }).suffix)
        : (('offset' in obj.range ? obj.range.offset : 0) ?? 0);
      const len = isSuffix
        ? Math.min(obj.size, (obj.range as { suffix: number }).suffix)
        : (('length' in obj.range ? obj.range.length : undefined) ?? obj.size - off);
      headers.set('content-range', `bytes ${off}-${off + len - 1}/${obj.size}`);
      headers.set('content-length', String(len));
      status = 206;
    } else {
      headers.set('content-length', String(obj.size));
    }
    if (request.method === 'HEAD') {
      await obj.body.cancel();
      return new Response(null, { status, headers });
    }
    if (canCache && status === 200 && !range) {
      return streamAndCache(obj, headers, cacheKey, ctx);
    }
    headers.set('x-pianora-cache', canCache ? 'MISS' : 'BYPASS');
    return new Response(obj.body, { status, headers });
  },
} satisfies ExportedHandler<Env>;
