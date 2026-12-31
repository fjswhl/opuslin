import { dimensions, matchesFacet, type Selections } from '../catalog/discovery';
import { catalogComposer, editionCredit } from '../catalog/composers';
import { localizeScore, scoreTitleRevision } from '../catalog/search';
import { discoverPage, MAX_SEARCH_TERMS, uniqueSearchTerms, type ScoreRow } from './discovery';
import {
  EDITORIAL_ID_PATTERN,
  editorialSeedRevision,
  getSetDetailFromD1,
  isValidEditorialGenre,
  isValidEditorialSetKind,
  listGuidesFromD1,
  listSetsFromD1,
} from './editorial';
import {
  getPlaylistDetailFromD1,
  isValidPlaylistCategory,
  listPlaylistsFromD1,
  PLAYLIST_ID_PATTERN,
  playlistsSeedRevision,
} from './playlists';
import formats from '../catalog/formats.json';
import { storageKey } from '../catalog/objects.mjs';
import { isLocale } from '../src/i18n/catalog';
import {
  PRECOMPILED_ROUTE_PREFIX,
  parsePrecompiledArtifactPath,
  type ParsedPrecompiledArtifactPath,
} from '../catalog/precompiled.mjs';

interface CatalogEnv {
  CATALOG: D1Database;
  BIG_FILES: R2Bucket;
}
const selectScore = `SELECT s.number,s.id,s.composer,s.collection,s.file,s.metadata,f.object_name
  FROM catalog_scores s JOIN catalog_files f ON f.path=s.file`;
const filesRoute = '/api/catalog/files/';
const catalogCache = 'public, max-age=60, s-maxage=300, must-revalidate';
const catalogCdnCache = 'public, max-age=300, stale-while-revalidate=600';
const editorialCache = 'public, max-age=0, s-maxage=60, must-revalidate';
const editorialCdnCache = 'public, max-age=60, stale-while-revalidate=300';
const CATALOG_EDGE_MAX_AGE_MS = 300 * 1000;
const EDITORIAL_EDGE_MAX_AGE_MS = 60 * 1000;
const ISOLATE_CACHE_TTL_MS = 60 * 1000;
const EDITORIAL_ISOLATE_CACHE_TTL_MS = 30 * 1000;
const ISOLATE_CACHE_MAX_ENTRIES = 128;
const ISOLATE_CACHE_MAX_BYTES = 4 * 1024 * 1024;
const ISOLATE_CACHE_MAX_ENTRY_BYTES = 512 * 1024;
const PRECOMPILED_CACHE_CONTROL = 'public, max-age=31536000, immutable, no-transform';
const PRECOMPILED_EDGE_CACHE_MAX_BYTES = 2_000_000;
const PRECOMPILED_BR_CACHE_QUERY = '?_br=1';
const BINARY_SCORE_EXTENSIONS = new Set(['mxl', 'mid', 'midi', 'pdf', 'mscz']);

const editorialRevision = (() => {
  const data = `${playlistsSeedRevision}:${editorialSeedRevision}`;
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
})();

export function computeWeakEtag(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619);
    h2 = Math.imul(h2 ^ ((c + i) & 0xffff), 2246822519);
  }
  h1 ^= h1 >>> 16;
  h2 ^= h2 >>> 15;
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `W/"${hex1}${hex2}"`;
}

function parseOpaqueTag(tag: string): string | null {
  const trimmed = tag.trim();
  if (!trimmed) return null;
  const bare = trimmed.startsWith('W/') ? trimmed.slice(2) : trimmed;
  return bare.length >= 2 && bare.startsWith('"') && bare.endsWith('"') ? bare : null;
}

// RFC 9110 §8.8.3.2 & §13.1.2 weak entity-tag comparison for If-None-Match.
export function matchesIfNoneMatch(headerValue: string | null, etag: string | null): boolean {
  if (!headerValue || !etag) return false;
  const target = parseOpaqueTag(etag);
  if (!target) return false;
  const trimmed = headerValue.trim();
  if (trimmed === '*') return true;
  let inQuotes = false;
  let start = 0;
  for (let i = 0; i <= trimmed.length; i++) {
    const ch = i < trimmed.length ? trimmed[i] : ',';
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      const token = trimmed.slice(start, i).trim();
      if (token === '*') return true;
      const candidate = parseOpaqueTag(token);
      if (candidate !== null && candidate === target) return true;
      start = i + 1;
    }
  }
  return false;
}

interface CachedJsonEntry {
  expires: number;
  cachedAt: number;
  body: string;
  etag: string;
  bytes: number;
}

interface IsolateCacheStore {
  entries: Map<string, CachedJsonEntry>;
  totalBytes: number;
}

const isolateCatalogCache = new WeakMap<D1Database, IsolateCacheStore>();

function readIsolateCache(db: D1Database, key: string): CachedJsonEntry | null {
  const store = isolateCatalogCache.get(db);
  const entry = store?.entries.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expires) {
    store!.entries.delete(key);
    store!.totalBytes = Math.max(0, store!.totalBytes - entry.bytes);
    return null;
  }
  // True LRU: refresh key order on hit.
  store!.entries.delete(key);
  store!.entries.set(key, entry);
  return entry;
}

function writeIsolateCache(
  db: D1Database,
  key: string,
  body: string,
  etag: string,
  ttlMs = ISOLATE_CACHE_TTL_MS,
  cachedAt = Date.now(),
) {
  const bytes = body.length * 2;
  if (bytes > ISOLATE_CACHE_MAX_ENTRY_BYTES || ttlMs <= 0) return;
  let store = isolateCatalogCache.get(db);
  if (!store) {
    store = { entries: new Map(), totalBytes: 0 };
    isolateCatalogCache.set(db, store);
  }
  const existing = store.entries.get(key);
  if (existing) {
    store.entries.delete(key);
    store.totalBytes = Math.max(0, store.totalBytes - existing.bytes);
  }
  const now = Date.now();
  if (store.entries.size >= ISOLATE_CACHE_MAX_ENTRIES || store.totalBytes + bytes > ISOLATE_CACHE_MAX_BYTES) {
    for (const [k, v] of store.entries) {
      if (now >= v.expires) {
        store.entries.delete(k);
        store.totalBytes = Math.max(0, store.totalBytes - v.bytes);
      }
    }
    while (
      store.entries.size > 0 &&
      (store.entries.size >= ISOLATE_CACHE_MAX_ENTRIES || store.totalBytes + bytes > ISOLATE_CACHE_MAX_BYTES)
    ) {
      const oldestKey = store.entries.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = store.entries.get(oldestKey);
      store.entries.delete(oldestKey);
      if (oldest) store.totalBytes = Math.max(0, store.totalBytes - oldest.bytes);
    }
  }
  store.entries.set(key, { expires: now + ttlMs, cachedAt, body, etag, bytes });
  store.totalBytes += bytes;
}

const errorHeaders = {
  'cache-control': 'no-store',
  'cdn-cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'cross-origin-resource-policy': 'same-origin',
};
const missing = () => new Response('Not found', { status: 404, headers: errorHeaders });
const invalid = () => new Response('Invalid catalog query', { status: 400, headers: errorHeaders });
const notAcceptable = (headOnly = false) =>
  new Response(headOnly ? null : 'Brotli encoding required', {
    status: 406,
    headers: {
      ...errorHeaders,
      vary: 'Accept-Encoding',
    },
  });

function clientAcceptEncoding(request: Request): string | null {
  const cf = (request as Request & { cf?: { clientAcceptEncoding?: unknown } }).cf;
  if (cf && typeof cf === 'object' && 'clientAcceptEncoding' in cf) {
    return typeof cf.clientAcceptEncoding === 'string' ? cf.clientAcceptEncoding : null;
  }
  return request.headers.get('accept-encoding');
}

function acceptsBrotli(headerValue: string | null): boolean {
  if (!headerValue || !/\bbr\b/i.test(headerValue)) return false;
  for (const part of headerValue.split(',')) {
    const match = /^\s*br(?:\s*;\s*q\s*=\s*([0-9.]+))?\s*$/i.exec(part);
    if (!match) continue;
    if (match[1] === undefined) return true;
    const q = Number(match[1]);
    if (Number.isFinite(q) && q > 0) return true;
  }
  return false;
}

function makeJsonHeaders(isEditorial: boolean, etag: string, ageSec?: number): Headers {
  const headers = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': isEditorial ? editorialCache : catalogCache,
    'cdn-cache-control': isEditorial ? editorialCdnCache : catalogCdnCache,
    etag,
    'x-content-type-options': 'nosniff',
    'cross-origin-resource-policy': 'same-origin',
  });
  if (ageSec !== undefined && ageSec > 0) {
    headers.set('age', String(ageSec));
  }
  return headers;
}

function notModifiedHeaders(source: Headers): Headers {
  const out = new Headers();
  for (const name of [
    'etag',
    'cache-control',
    'cdn-cache-control',
    'vary',
    'age',
    'cf-cache-status',
    'x-content-type-options',
    'cross-origin-resource-policy',
  ]) {
    const value = source.get(name);
    if (value !== null) out.set(name, value);
  }
  return out;
}

function buildPrecompiledBrotliHeaders(etag: string, source: Headers): Headers {
  const headers = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'content-encoding': 'br',
    vary: 'Accept-Encoding',
    etag,
    'cache-control': PRECOMPILED_CACHE_CONTROL,
    'content-security-policy': "sandbox; default-src 'none'",
    'x-content-type-options': 'nosniff',
    'cross-origin-resource-policy': 'same-origin',
  });
  const contentLength = source.get('content-length');
  if (contentLength !== null) headers.set('content-length', contentLength);
  const age = source.get('age');
  if (age !== null) headers.set('age', age);
  const cfCacheStatus = source.get('cf-cache-status');
  if (cfCacheStatus !== null) headers.set('cf-cache-status', cfCacheStatus);
  return headers;
}

const json = (body: unknown, isEditorial = false) => {
  const text = JSON.stringify(body);
  const etag = computeWeakEtag(text);
  return new Response(text, {
    status: 200,
    headers: makeJsonHeaders(isEditorial, etag),
  });
};
function score(row: ScoreRow) {
  const metadata = JSON.parse(row.metadata);
  // Update public credits without rewriting historical editions or their checksums.
  for (const field of ['credit', 'creditEn', 'subtitle', 'subtitleEn', 'transcriber']) {
    if (typeof metadata[field] === 'string') metadata[field] = editionCredit(metadata[field]);
  }
  return localizeScore({
    ...metadata,
    number: row.number,
    id: row.id,
    composer: row.composer,
    collection: row.collection,
    file: row.file,
    url: filesRoute + row.object_name,
  });
}
function pageNumber(value: string | null, fallback: number, max: number) {
  if (value === null) return fallback;
  if (!/^\d{1,15}$/.test(value) || Number(value) > max) return NaN;
  return Number(value);
}
async function catalogFile(
  name: string,
  bucket: R2Bucket,
  ifNoneMatch: string | null,
): Promise<{ response: Response; cacheable: boolean }> {
  const match = /^[a-f0-9]{64}\.([a-z0-9]+)$/.exec(name);
  if (!match || !Object.hasOwn(formats, match[1]))
    return { response: missing(), cacheable: false };
  const ext = match[1];
  const etag = '"' + name.split('.')[0] + '"';
  const fileCacheControl = BINARY_SCORE_EXTENSIONS.has(ext)
    ? 'public, max-age=31536000, immutable, no-transform'
    : 'public, max-age=31536000, immutable';
  const key = storageKey(name);
  if (matchesIfNoneMatch(ifNoneMatch, etag)) {
    const head = await bucket.head(key);
    if (!head) return { response: missing(), cacheable: false };
    return {
      response: new Response(null, {
        status: 304,
        headers: {
          etag,
          'cache-control': fileCacheControl,
          'x-content-type-options': 'nosniff',
          'cross-origin-resource-policy': 'same-origin',
        },
      }),
      cacheable: false,
    };
  }
  const object = await bucket.get(key);
  if (!object) return { response: missing(), cacheable: false };
  const compressed = key.endsWith('.gz');
  const response = new Response(
    compressed
      ? object.body.pipeThrough(new DecompressionStream('gzip'))
      : object.body,
    {
      headers: {
        'content-type': formats[ext as keyof typeof formats],
        'content-security-policy': "sandbox; default-src 'none'",
        'x-content-type-options': 'nosniff',
        'cross-origin-resource-policy': 'same-origin',
        etag,
        'cache-control': fileCacheControl,
      },
    },
  );
  // Cache API tees the response stream. Bound buffered data on slow clients.
  const cacheable = object.size <= (compressed ? 32_768 : 2_000_000);
  return { response, cacheable };
}

async function precompiledFile(
  parsed: ParsedPrecompiledArtifactPath,
  bucket: R2Bucket,
  ifNoneMatch: string | null,
): Promise<{ response: Response; cacheable: boolean }> {
  const { key, etag, ext } = parsed;
  const isBrotli = ext === 'br';
  if (matchesIfNoneMatch(ifNoneMatch, etag)) {
    const head = await bucket.head(key);
    if (!head) return { response: missing(), cacheable: false };
    const headers: Record<string, string> = {
      etag,
      'cache-control': PRECOMPILED_CACHE_CONTROL,
      'x-content-type-options': 'nosniff',
      'cross-origin-resource-policy': 'same-origin',
    };
    if (isBrotli) headers.vary = 'Accept-Encoding';
    return {
      response: new Response(null, { status: 304, headers }),
      cacheable: false,
    };
  }
  const object = await bucket.get(key);
  if (!object) return { response: missing(), cacheable: false };
  // Store .br payloads in caches.default as neutral octet-stream without
  // Content-Encoding so Cloudflare Edge Cache never strips `br` or weakens ETag
  // on warm hits; client-facing .br headers and `encodeBody: 'manual'` are
  // applied explicitly on every outgoing 200/304 response in `catalogApi`.
  const response = isBrotli
    ? new Response(object.body, {
        status: 200,
        headers: {
          'content-type': 'application/octet-stream',
          'content-length': String(object.size),
          etag,
          'cache-control': PRECOMPILED_CACHE_CONTROL,
        },
      })
    : new Response(object.body, {
        headers: {
          'content-type': 'application/octet-stream',
          'content-length': String(object.size),
          'content-security-policy': "sandbox; default-src 'none'",
          'x-content-type-options': 'nosniff',
          'cross-origin-resource-policy': 'same-origin',
          etag,
          'cache-control': PRECOMPILED_CACHE_CONTROL,
        },
      });
  // Cache API tees the response stream. Bound buffered data on slow clients.
  const cacheable = object.size <= PRECOMPILED_EDGE_CACHE_MAX_BYTES;
  return { response, cacheable };
}

async function readCatalog(url: URL, env: CatalogEnv) {
  const path = url.pathname;
  if (path.startsWith('/presets/')) {
    let file;
    try {
      file = decodeURIComponent(path.slice(9));
    } catch {
      return invalid();
    }
    const name = await env.CATALOG.prepare(
      'SELECT object_name FROM catalog_files WHERE path=?',
    )
      .bind(file)
      .first<string>('object_name');
    return name
      ? new Response(null, {
          status: 302,
          headers: {
            location: filesRoute + name,
            'cache-control': catalogCache,
            'cdn-cache-control': catalogCdnCache,
            'x-content-type-options': 'nosniff',
            'cross-origin-resource-policy': 'same-origin',
          },
        })
      : missing();
  }
  if (path === '/api/catalog/composers') {
    const after = url.searchParams.get('after') ?? '';
    if (after.length > 160) return invalid();
    const { results } = await env.CATALOG.prepare(
      'SELECT composer,pieces FROM catalog_composers WHERE composer>? ORDER BY composer LIMIT 101',
    )
      .bind(after)
      .all<{ composer: string; pieces: number }>();
    const next = results.length > 100 ? results[99].composer : null;
    // The total is maintained on publication, so even a cold catalog page takes one point lookup.
    const total = await env.CATALOG.prepare(
      'SELECT pieces FROM catalog_total WHERE id=1',
    ).first<number>('pieces');
    return json({ items: results.slice(0, 100), next, total });
  }
  if (path === '/api/catalog/collections') {
    const requested = url.searchParams.get('composer');
    const composer = requested === null ? null : catalogComposer(requested);
    const after = url.searchParams.get('after') ?? '';
    if (!composer || composer.length > 160 || after.length > 240)
      return invalid();
    const { results } = await env.CATALOG.prepare(
      'SELECT collection,pieces FROM catalog_collections WHERE composer=? AND collection>? ORDER BY collection LIMIT 101',
    )
      .bind(composer, after)
      .all<{ collection: string; pieces: number }>();
    return json({
      items: results.slice(0, 100),
      next: results.length > 100 ? results[99].collection : null,
    });
  }
  if (path === '/api/catalog/playlists') {
    const featuredParam = url.searchParams.get('featured');
    if (featuredParam !== null && featuredParam !== '1' && featuredParam !== '0') {
      return invalid();
    }
    const category = url.searchParams.get('category');
    if (category !== null && !isValidPlaylistCategory(category)) {
      return invalid();
    }
    const lang = url.searchParams.get('lang');
    if (lang !== null && !isLocale(lang)) {
      return invalid();
    }
    const q = url.searchParams.get('q')?.trim() ?? '';
    if (q.length > 100) return invalid();
    const payload = await listPlaylistsFromD1(env.CATALOG, {
      featured: featuredParam === '1',
      category: category ?? undefined,
      q: q || undefined,
      lang: lang ?? undefined,
    });
    return json(payload, true);
  }
  if (path.startsWith('/api/catalog/playlists/')) {
    const id = path.slice('/api/catalog/playlists/'.length);
    if (!PLAYLIST_ID_PATTERN.test(id)) return missing();
    const detail = await getPlaylistDetailFromD1(env.CATALOG, id);
    return detail ? json(detail, true) : missing();
  }
  if (path === '/api/catalog/sets') {
    const featuredParam = url.searchParams.get('featured');
    if (featuredParam !== null && featuredParam !== '1' && featuredParam !== '0') {
      return invalid();
    }
    const genre = url.searchParams.get('genre');
    if (genre !== null && !isValidEditorialGenre(genre)) {
      return invalid();
    }
    const kind = url.searchParams.get('kind');
    if (kind !== null && !isValidEditorialSetKind(kind)) {
      return invalid();
    }
    const composer = url.searchParams.get('composer')?.trim() ?? null;
    if (composer !== null && (!composer || composer.length > 160)) {
      return invalid();
    }
    const lang = url.searchParams.get('lang');
    if (lang !== null && !isLocale(lang)) {
      return invalid();
    }
    const q = url.searchParams.get('q')?.trim() ?? '';
    if (q.length > 100) return invalid();
    const payload = await listSetsFromD1(env.CATALOG, {
      featured: featuredParam === '1',
      genre: genre ?? undefined,
      kind: kind ?? undefined,
      composer: composer ?? undefined,
      q: q || undefined,
      lang: lang ?? undefined,
    });
    return json(payload, true);
  }
  if (path.startsWith('/api/catalog/sets/')) {
    const id = path.slice('/api/catalog/sets/'.length);
    if (!EDITORIAL_ID_PATTERN.test(id)) return missing();
    const detail = await getSetDetailFromD1(env.CATALOG, id);
    return detail ? json(detail, true) : missing();
  }
  if (path === '/api/catalog/guides') {
    const featuredParam = url.searchParams.get('featured');
    if (featuredParam !== null && featuredParam !== '1' && featuredParam !== '0') {
      return invalid();
    }
    const composer = url.searchParams.get('composer')?.trim() ?? null;
    if (composer !== null && (!composer || composer.length > 160)) {
      return invalid();
    }
    const lang = url.searchParams.get('lang');
    if (lang !== null && !isLocale(lang)) {
      return invalid();
    }
    const q = url.searchParams.get('q')?.trim() ?? '';
    if (q.length > 100) return invalid();
    const payload = await listGuidesFromD1(env.CATALOG, {
      featured: featuredParam === '1',
      composer: composer ?? undefined,
      q: q || undefined,
      lang: lang ?? undefined,
    });
    return json(payload, true);
  }
  if (path === '/api/catalog/scores') {
    const after = pageNumber(
      url.searchParams.get('after'),
      0,
      Number.MAX_SAFE_INTEGER,
    );
    const limit = pageNumber(url.searchParams.get('limit'), 48, 64);
    const requested = url.searchParams.get('composer');
    const composer = requested === null ? null : catalogComposer(requested);
    if (
      !Number.isFinite(after) ||
      !limit ||
      (composer !== null && (!composer || composer.length > 160))
    )
      return invalid();
    const collection = url.searchParams.get('collection');
    if (
      collection !== null &&
      (!composer || !collection || collection.length > 240)
    )
      return invalid();
    const selected: Selections = {};
    for (const dimension of dimensions) {
      const value = url.searchParams.get(dimension);
      if (value === null) continue;
      if (!matchesFacet(dimension, value)) return invalid();
      selected[dimension] = value;
    }
    const search = url.searchParams.get('q')?.trim() ?? '';
    if (search.length > 100 || (search && uniqueSearchTerms(search).length > MAX_SEARCH_TERMS))
      return invalid();
    const view = url.searchParams.get('view');
    if (view !== null && view !== 'compare' && view !== 'practice') return invalid();
    if (search || view || Object.keys(selected).length) {
      const { rows, next, total } = await discoverPage(env.CATALOG, {
        composer,
        collection,
        selected,
        view,
        search,
        after,
        limit,
      });
      return json({ items: rows.map(score), next, total });
    }
    const query = collection
      ? env.CATALOG.prepare(
          selectScore +
            ' WHERE s.composer=? AND s.collection=? AND s.number>? ORDER BY s.number LIMIT ?',
        ).bind(composer, collection, after, limit + 1)
      : composer
        ? env.CATALOG.prepare(
            selectScore +
              ' WHERE s.composer=? AND s.number>? ORDER BY s.number LIMIT ?',
          ).bind(composer, after, limit + 1)
        : env.CATALOG.prepare(
            selectScore + ' WHERE s.number>? ORDER BY s.number LIMIT ?',
          ).bind(after, limit + 1);
    const { results } = await query.all<ScoreRow>();
    return json({
      items: results.slice(0, limit).map(score),
      next: results.length > limit ? results[limit - 1].number : null,
    });
  }
  const match = /^\/api\/catalog\/scores\/([a-z0-9][a-z0-9_-]{0,95})$/.exec(
    path,
  );
  if (!match) return missing();
  const row = await env.CATALOG.prepare(selectScore + ' WHERE s.id=?')
    .bind(match[1])
    .first<ScoreRow>();
  return row ? json(score(row)) : missing();
}
export async function catalogApi(
  request: Request,
  env: CatalogEnv,
  ctx: ExecutionContext,
) {
  if (!['HEAD', 'GET'].includes(request.method))
    return new Response(null, { status: 405, headers: { allow: 'GET, HEAD', ...errorHeaders } });
  const url = new URL(request.url);
  const isEditorialEndpoint =
    url.pathname === '/api/catalog/playlists' ||
    url.pathname.startsWith('/api/catalog/playlists/') ||
    url.pathname === '/api/catalog/sets' ||
    url.pathname.startsWith('/api/catalog/sets/') ||
    url.pathname === '/api/catalog/guides';
  const allowed =
    url.pathname === '/api/catalog/scores'
      ? ['composer', 'collection', 'after', 'limit', 'view', 'q', ...dimensions]
      : url.pathname === '/api/catalog/playlists'
        ? ['featured', 'category', 'q', 'lang']
        : url.pathname === '/api/catalog/sets'
          ? ['featured', 'genre', 'composer', 'kind', 'q', 'lang']
          : url.pathname === '/api/catalog/guides'
            ? ['featured', 'composer', 'q', 'lang']
            : url.pathname === '/api/catalog/collections'
              ? ['composer', 'after']
              : url.pathname === '/api/catalog/composers'
                ? ['after']
                : [];
  // Keep at most one canonical value per allowed query parameter to prevent
  // duplicate-param cache-busting DoS and unify equivalent requests.
  const rawParams = url.searchParams;
  const normalized = new URLSearchParams();
  for (const param of allowed) {
    const val = rawParams.get(param);
    if (val === null) continue;
    if (param === 'q') {
      const trimmed = val.trim();
      if (!trimmed) continue;
      normalized.set(param, trimmed);
      continue;
    }
    if (param === 'featured' && isEditorialEndpoint) {
      if (val === '0') continue;
      normalized.set(param, val);
      continue;
    }
    if (param === 'after') {
      if (url.pathname === '/api/catalog/scores' && val === '0') continue;
      if (
        (url.pathname === '/api/catalog/composers' || url.pathname === '/api/catalog/collections') &&
        val === ''
      )
        continue;
      normalized.set(param, val);
      continue;
    }
    if (param === 'limit' && url.pathname === '/api/catalog/scores') {
      if (val === '48') continue;
      normalized.set(param, val);
      continue;
    }
    if (param === 'composer') {
      if (url.pathname === '/api/catalog/scores' || url.pathname === '/api/catalog/collections') {
        normalized.set(param, val ? catalogComposer(val) : val);
        continue;
      }
      const trimmed = val.trim();
      normalized.set(param, trimmed || val);
      continue;
    }
    if (param === 'lang') {
      const trimmed = val.trim();
      normalized.set(param, trimmed || val);
      continue;
    }
    normalized.set(param, val);
  }
  // Pin our own revision after stripping caller parameters. Old clients and
  // arbitrary query strings must use the same current metadata cache.
  if (url.pathname === '/api/catalog/scores' || url.pathname.startsWith('/api/catalog/scores/')) {
    normalized.set('titles', scoreTitleRevision);
    // Genre matching now distinguishes movements inside mixed collections.
    if (url.pathname === '/api/catalog/scores' && normalized.has('genre')) {
      normalized.set('forms', '2');
    }
  } else if (isEditorialEndpoint) {
    normalized.set('_rev', editorialRevision);
  } else if (
    url.pathname === '/api/catalog/composers' ||
    url.pathname === '/api/catalog/collections' ||
    url.pathname.startsWith('/presets/')
  ) {
    normalized.set('_rev', scoreTitleRevision);
  }
  normalized.sort();
  const normalizedSearch = normalized.toString();
  url.search = normalizedSearch ? `?${normalizedSearch}` : '';
  const isolateKey = url.pathname + url.search;
  const edgeUrl = new URL(url.toString());
  if (edgeUrl.hostname === 'm.opuslin.uk' || edgeUrl.hostname === 'origin.opuslin.uk') {
    edgeUrl.hostname = 'opuslin.uk';
  }
  const cacheUrl = edgeUrl.toString();
  const isPrecompiled = url.pathname.startsWith(PRECOMPILED_ROUTE_PREFIX);
  const precompiledArtifact = isPrecompiled
    ? parsePrecompiledArtifactPath(url.pathname.slice(PRECOMPILED_ROUTE_PREFIX.length))
    : null;
  if (isPrecompiled) {
    if (!precompiledArtifact) {
      return request.method === 'HEAD'
        ? new Response(null, { status: 404, headers: errorHeaders })
        : missing();
    }
    if (
      precompiledArtifact.ext === 'br' &&
      !acceptsBrotli(clientAcceptEncoding(request))
    ) {
      return notAcceptable(request.method === 'HEAD');
    }
  }
  const isJsonEndpoint =
    url.pathname.startsWith('/api/catalog/') &&
    !url.pathname.startsWith(filesRoute) &&
    !isPrecompiled;
  const ifNoneMatch = request.headers.get('if-none-match');
  if (isJsonEndpoint) {
    const memHit = readIsolateCache(env.CATALOG, isolateKey);
    if (memHit !== null) {
      const ageSec = Math.max(0, Math.floor((Date.now() - memHit.cachedAt) / 1000));
      const headers = makeJsonHeaders(isEditorialEndpoint, memHit.etag, ageSec);
      if (matchesIfNoneMatch(ifNoneMatch, memHit.etag)) {
        return new Response(null, { status: 304, headers: notModifiedHeaders(headers) });
      }
      return new Response(request.method === 'HEAD' ? null : memHit.body, {
        status: 200,
        headers,
      });
    }
  }
  const isPrecompiledBrotli = precompiledArtifact?.ext === 'br';
  const key = isPrecompiledBrotli
    ? new Request(`${cacheUrl}${PRECOMPILED_BR_CACHE_QUERY}`)
    : new Request(cacheUrl);
  let response = await caches.default.match(key);
  if (!response) {
    let cacheable = true;
    if (url.pathname.startsWith(filesRoute)) {
      const file = await catalogFile(
        url.pathname.slice(filesRoute.length),
        env.BIG_FILES,
        ifNoneMatch,
      );
      response = file.response;
      cacheable = file.cacheable;
    } else if (precompiledArtifact) {
      const artifact = await precompiledFile(
        precompiledArtifact,
        env.BIG_FILES,
        ifNoneMatch,
      );
      response = artifact.response;
      cacheable = artifact.cacheable;
    } else {
      response = await readCatalog(url, env);
    }
    if (cacheable && (response.ok || response.status === 302)) {
      if (isJsonEndpoint && response.status === 200) {
        const text = await response.clone().text();
        const etag = response.headers.get('etag') ?? computeWeakEtag(text);
        writeIsolateCache(
          env.CATALOG,
          isolateKey,
          text,
          etag,
          isEditorialEndpoint ? EDITORIAL_ISOLATE_CACHE_TTL_MS : ISOLATE_CACHE_TTL_MS,
        );
      }
      ctx.waitUntil(caches.default.put(key, response.clone()).catch(() => {}));
    }
  } else if (isJsonEndpoint && response.status === 200) {
    const text = await response.clone().text();
    const etag = response.headers.get('etag') ?? computeWeakEtag(text);
    const rawAge = Number(response.headers.get('age'));
    const ageSec = Number.isFinite(rawAge) && rawAge > 0 ? Math.floor(rawAge) : 0;
    const edgeMaxAgeMs = isEditorialEndpoint ? EDITORIAL_EDGE_MAX_AGE_MS : CATALOG_EDGE_MAX_AGE_MS;
    const localTtlMs = isEditorialEndpoint ? EDITORIAL_ISOLATE_CACHE_TTL_MS : ISOLATE_CACHE_TTL_MS;
    const remainingMs = edgeMaxAgeMs - ageSec * 1000;
    if (remainingMs > 1000) {
      writeIsolateCache(
        env.CATALOG,
        isolateKey,
        text,
        etag,
        Math.min(localTtlMs, remainingMs),
        Date.now() - ageSec * 1000,
      );
    }
  }
  if (response.status === 304) {
    return response;
  }
  if (isPrecompiledBrotli && response.status === 200) {
    const headers = buildPrecompiledBrotliHeaders(precompiledArtifact.etag, response.headers);
    if (matchesIfNoneMatch(ifNoneMatch, precompiledArtifact.etag)) {
      await response.body?.cancel();
      return new Response(null, { status: 304, headers: notModifiedHeaders(headers) });
    }
    if (request.method === 'HEAD') {
      await response.body?.cancel();
      return new Response(null, {
        status: 200,
        headers,
      });
    }
    return new Response(response.body, {
      status: 200,
      headers,
      encodeBody: 'manual',
    } as ResponseInit);
  }
  const etag = response.headers.get('etag');
  if (matchesIfNoneMatch(ifNoneMatch, etag)) {
    await response.body?.cancel();
    return new Response(null, { status: 304, headers: notModifiedHeaders(response.headers) });
  }
  if (request.method === 'HEAD') {
    await response.body?.cancel();
    return new Response(null, {
      status: response.status,
      headers: response.headers,
    });
  }
  return response;
}
