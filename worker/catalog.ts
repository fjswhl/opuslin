import { dimensions, matchesFacet, type Selections } from '../catalog/discovery';
import { catalogComposer, editionCredit } from '../catalog/composers';
import { localizeScore, scoreTitleRevision } from '../catalog/search';
import { discoverPage, type ScoreRow } from './discovery';
import {
  EDITORIAL_ID_PATTERN,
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
} from './playlists';
import formats from '../catalog/formats.json';
import { storageKey } from '../catalog/objects.mjs';

interface CatalogEnv {
  CATALOG: D1Database;
  BIG_FILES: R2Bucket;
}
const selectScore = `SELECT s.number,s.id,s.composer,s.collection,s.file,s.metadata,f.object_name
  FROM catalog_scores s JOIN catalog_files f ON f.path=s.file`;
const filesRoute = '/api/catalog/files/';
const catalogCache = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400';
const playlistCache = 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600';
const ISOLATE_CACHE_TTL_MS = 10 * 60 * 1000;
const PLAYLIST_CACHE_TTL_MS = 60 * 1000;
const ISOLATE_CACHE_MAX_ENTRIES = 128;

interface CachedJsonEntry {
  expires: number;
  body: string;
}

const isolateCatalogCache = new WeakMap<D1Database, Map<string, CachedJsonEntry>>();

function readIsolateCache(db: D1Database, key: string): string | null {
  const store = isolateCatalogCache.get(db);
  const entry = store?.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expires) {
    store!.delete(key);
    return null;
  }
  return entry.body;
}

function writeIsolateCache(
  db: D1Database,
  key: string,
  body: string,
  ttlMs = ISOLATE_CACHE_TTL_MS,
) {
  let store = isolateCatalogCache.get(db);
  if (!store) {
    store = new Map();
    isolateCatalogCache.set(db, store);
  }
  if (store.size >= ISOLATE_CACHE_MAX_ENTRIES && !store.has(key)) {
    const oldest = store.keys().next().value;
    if (oldest !== undefined) store.delete(oldest);
  }
  store.set(key, { expires: Date.now() + ttlMs, body });
}

const missing = () => new Response('Not found', { status: 404 });
const invalid = () => new Response('Invalid catalog query', { status: 400 });
const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': catalogCache,
  'x-content-type-options': 'nosniff',
  'cross-origin-resource-policy': 'same-origin',
};
const playlistJsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': playlistCache,
  'x-content-type-options': 'nosniff',
  'cross-origin-resource-policy': 'same-origin',
};
const json = (body: unknown, cacheControl = catalogCache) =>
  Response.json(body, {
    headers: {
      'cache-control': cacheControl,
      'x-content-type-options': 'nosniff',
      'cross-origin-resource-policy': 'same-origin',
    },
  });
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
): Promise<{ response: Response; cacheable: boolean }> {
  const match = /^[a-f0-9]{64}\.([a-z0-9]+)$/.exec(name);
  if (!match || !Object.hasOwn(formats, match[1]))
    return { response: missing(), cacheable: false };
  const key = storageKey(name);
  const object = await bucket.get(key);
  if (!object) return { response: missing(), cacheable: false };
  const compressed = key.endsWith('.gz');
  const response = new Response(
    compressed
      ? object.body.pipeThrough(new DecompressionStream('gzip'))
      : object.body,
    {
      headers: {
        'content-type': formats[match[1] as keyof typeof formats],
        'content-security-policy': "sandbox; default-src 'none'",
        'x-content-type-options': 'nosniff',
        'cross-origin-resource-policy': 'same-origin',
        etag: '"' + name.split('.')[0] + '"',
        'cache-control': 'public, max-age=31536000, immutable',
      },
    },
  );
  // Cache API tees the response stream. Bound buffered data on slow clients.
  const cacheable = object.size <= (compressed ? 32_768 : 2_000_000);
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
          headers: { location: filesRoute + name, 'cache-control': catalogCache },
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
    const q = url.searchParams.get('q')?.trim() ?? '';
    if (q.length > 100) return invalid();
    const payload = await listPlaylistsFromD1(env.CATALOG, {
      featured: featuredParam === '1',
      category: category ?? undefined,
      q: q || undefined,
    });
    return json(payload, playlistCache);
  }
  if (path.startsWith('/api/catalog/playlists/')) {
    const id = path.slice('/api/catalog/playlists/'.length);
    if (!PLAYLIST_ID_PATTERN.test(id)) return missing();
    const detail = await getPlaylistDetailFromD1(env.CATALOG, id);
    return detail ? json(detail, playlistCache) : missing();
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
    const q = url.searchParams.get('q')?.trim() ?? '';
    if (q.length > 100) return invalid();
    const payload = await listSetsFromD1(env.CATALOG, {
      featured: featuredParam === '1',
      genre: genre ?? undefined,
      kind: kind ?? undefined,
      composer: composer ?? undefined,
      q: q || undefined,
    });
    return json(payload, playlistCache);
  }
  if (path.startsWith('/api/catalog/sets/')) {
    const id = path.slice('/api/catalog/sets/'.length);
    if (!EDITORIAL_ID_PATTERN.test(id)) return missing();
    const detail = await getSetDetailFromD1(env.CATALOG, id);
    return detail ? json(detail, playlistCache) : missing();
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
    const q = url.searchParams.get('q')?.trim() ?? '';
    if (q.length > 100) return invalid();
    const payload = await listGuidesFromD1(env.CATALOG, {
      featured: featuredParam === '1',
      composer: composer ?? undefined,
      q: q || undefined,
    });
    return json(payload, playlistCache);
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
    if (search.length > 100) return invalid();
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
    return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  const url = new URL(request.url);
  const isPlaylistEndpoint =
    url.pathname === '/api/catalog/playlists' ||
    url.pathname.startsWith('/api/catalog/playlists/') ||
    url.pathname === '/api/catalog/sets' ||
    url.pathname.startsWith('/api/catalog/sets/') ||
    url.pathname === '/api/catalog/guides';
  const allowed =
    url.pathname === '/api/catalog/scores'
      ? ['composer', 'collection', 'after', 'limit', 'view', 'q', ...dimensions]
      : url.pathname === '/api/catalog/playlists'
        ? ['featured', 'category', 'q']
        : url.pathname === '/api/catalog/sets'
          ? ['featured', 'genre', 'composer', 'kind', 'q']
          : url.pathname === '/api/catalog/guides'
            ? ['featured', 'composer', 'q']
            : url.pathname === '/api/catalog/collections'
              ? ['composer', 'after']
              : url.pathname === '/api/catalog/composers'
                ? ['after']
                : [];
  for (const key of [...url.searchParams.keys()])
    if (!allowed.includes(key)) url.searchParams.delete(key);
  // Pin our own revision after stripping caller parameters. Old clients and
  // arbitrary query strings must use the same current metadata cache.
  if (url.pathname === '/api/catalog/scores' || url.pathname.startsWith('/api/catalog/scores/'))
    url.searchParams.set('titles', scoreTitleRevision);
  // Genre matching now distinguishes movements inside mixed collections.
  if (url.pathname === '/api/catalog/scores' && url.searchParams.has('genre'))
    url.searchParams.set('forms', '2');
  url.searchParams.sort();
  const cacheUrl = url.toString();
  const isJsonEndpoint = url.pathname.startsWith('/api/catalog/') && !url.pathname.startsWith(filesRoute);
  if (isJsonEndpoint) {
    const memHit = readIsolateCache(env.CATALOG, cacheUrl);
    if (memHit !== null) {
      return new Response(request.method === 'HEAD' ? null : memHit, {
        status: 200,
        headers: isPlaylistEndpoint ? playlistJsonHeaders : jsonHeaders,
      });
    }
  }
  const key = new Request(cacheUrl);
  let response = await caches.default.match(key);
  if (!response) {
    let cacheable = true;
    if (url.pathname.startsWith(filesRoute)) {
      const file = await catalogFile(
        url.pathname.slice(filesRoute.length),
        env.BIG_FILES,
      );
      response = file.response;
      cacheable = file.cacheable;
    } else {
      response = await readCatalog(url, env);
    }
    if (cacheable && (response.ok || response.status === 302)) {
      if (isJsonEndpoint && response.status === 200) {
        const text = await response.clone().text();
        writeIsolateCache(
          env.CATALOG,
          cacheUrl,
          text,
          isPlaylistEndpoint ? PLAYLIST_CACHE_TTL_MS : ISOLATE_CACHE_TTL_MS,
        );
      }
      ctx.waitUntil(caches.default.put(key, response.clone()).catch(() => {}));
    }
  } else if (isJsonEndpoint && response.status === 200) {
    const text = await response.clone().text();
    writeIsolateCache(
      env.CATALOG,
      cacheUrl,
      text,
      isPlaylistEndpoint ? PLAYLIST_CACHE_TTL_MS : ISOLATE_CACHE_TTL_MS,
    );
  }
  const etag = response.headers.get('etag');
  if (
    etag &&
    request.headers
      .get('if-none-match')
      ?.split(',')
      .some((tag) => ['*', etag, 'W/' + etag].includes(tag.trim()))
  ) {
    await response.body?.cancel();
    return new Response(null, { status: 304, headers: response.headers });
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
