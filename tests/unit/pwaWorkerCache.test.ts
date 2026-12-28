import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';

const ORIGIN = 'https://opuslin.test';
const WORKER_SOURCE = readFileSync(resolve(process.cwd(), 'scripts/pwa-worker.js'), 'utf8');

interface MockCacheOptions {
  quotaErrorOnce?: boolean;
}

function makeResponse(
  body: BodyInit | null,
  init: ResponseInit & { type?: ResponseType; redirected?: boolean } = {},
): Response {
  const { type = 'basic', redirected = false, ...rest } = init;
  const response = new Response(body, rest);
  Object.defineProperty(response, 'type', { value: type, configurable: true });
  Object.defineProperty(response, 'redirected', { value: redirected, configurable: true });
  return response;
}

function makeJsonResponse(
  data: unknown,
  init: ResponseInit & { type?: ResponseType; redirected?: boolean } = {},
): Response {
  const headers = new Headers(init.headers);
  if (!headers.has('content-type')) {
    headers.set('content-type', 'application/json; charset=utf-8');
  }
  return makeResponse(JSON.stringify(data), { status: 200, ...init, headers });
}

function normalizeCacheUrl(input: RequestInfo | URL): string {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  return new URL(raw, ORIGIN).href;
}

class MockCache {
  private readonly entries = new Map<string, Response>();
  public quotaErrorOnce: boolean;
  public putCount = 0;
  public deleteCount = 0;

  constructor(options: MockCacheOptions = {}) {
    this.quotaErrorOnce = Boolean(options.quotaErrorOnce);
  }

  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    const key = normalizeCacheUrl(request);
    const hit = this.entries.get(key);
    return hit ? hit.clone() : undefined;
  }

  async put(request: RequestInfo | URL, response: Response): Promise<void> {
    this.putCount += 1;
    if (this.quotaErrorOnce) {
      this.quotaErrorOnce = false;
      const err = new Error('Storage quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    }
    const key = normalizeCacheUrl(request);
    // Preserve in-place slot order if key already exists (matching Chromium Cache Storage behavior)
    // so tests actually prove that pwa-worker.js deletes before re-inserting for true LRU.
    this.entries.set(key, response.clone());
  }

  async delete(request: RequestInfo | URL): Promise<boolean> {
    this.deleteCount += 1;
    const key = normalizeCacheUrl(request);
    return this.entries.delete(key);
  }

  async keys(): Promise<Request[]> {
    return Array.from(this.entries.keys()).map((url) => new Request(url));
  }

  rawKeys(): string[] {
    return Array.from(this.entries.keys());
  }
}

class MockCacheStorage {
  private readonly buckets = new Map<string, MockCache>();

  async open(name: string): Promise<MockCache> {
    let bucket = this.buckets.get(name);
    if (!bucket) {
      bucket = new MockCache();
      this.buckets.set(name, bucket);
    }
    return bucket;
  }

  async keys(): Promise<string[]> {
    return Array.from(this.buckets.keys());
  }

  async delete(name: string): Promise<boolean> {
    return this.buckets.delete(name);
  }

  async match(
    request: RequestInfo | URL,
    options?: { cacheName?: string },
  ): Promise<Response | undefined> {
    if (options?.cacheName) {
      const bucket = this.buckets.get(options.cacheName);
      return bucket ? bucket.match(request) : undefined;
    }
    for (const bucket of this.buckets.values()) {
      const hit = await bucket.match(request);
      if (hit) return hit;
    }
    return undefined;
  }

  has(name: string): boolean {
    return this.buckets.has(name);
  }
}

interface MockBuild {
  html: string;
  assets: string[];
  runtime: Record<string, string>;
  core: string[];
  warm: string[];
  routes: string[];
}

interface MockRequestInit {
  method?: string;
  mode?: RequestMode;
  cache?: RequestCache;
  headers?: HeadersInit;
}

function makeRequest(urlOrPath: string, init: MockRequestInit = {}): Request {
  const url = new URL(urlOrPath, ORIGIN).href;
  const headers = new Headers(init.headers);
  const req = {
    url,
    method: (init.method ?? 'GET').toUpperCase(),
    mode: init.mode ?? 'cors',
    cache: init.cache ?? 'default',
    headers,
  };
  return req as unknown as Request;
}

function createSwHarness(
  options: {
    build?: Partial<MockBuild>;
    fetchImpl?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  } = {},
) {
  const caches = new MockCacheStorage();
  const listeners = new Map<string, Array<(event: unknown) => void>>();
  const fetchMock = vi.fn(options.fetchImpl ?? (async () => makeJsonResponse({ ok: true })));
  const build: MockBuild = {
    html: '<!doctype html><html><head><meta name="qa-release" content="2"></head><body>app</body></html>',
    assets: ['/assets/index-abc.js', '/assets/index-abc.css'],
    runtime: { '/manifest.webmanifest': 'rev123' },
    core: ['/assets/index-abc.js', '/manifest.webmanifest'],
    warm: [],
    routes: ['^/$', '^/browse(?:/.*)?$', '^/playlists(?:/.*)?$'],
    ...options.build,
  };

  const selfObj = {
    location: new URL(ORIGIN + '/sw.js'),
    addEventListener(type: string, fn: (event: unknown) => void) {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    skipWaiting: vi.fn(async () => {}),
    clients: {
      claim: vi.fn(async () => {}),
      matchAll: vi.fn(async () => []),
    },
  };

  const sandbox = {
    BUILD: build,
    self: selfObj,
    caches,
    fetch: fetchMock,
    Request,
    Response,
    Headers,
    URL,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    Promise,
    Map,
    Set,
    Symbol,
    RegExp,
    Array,
    Math,
    Date,
    Number,
    Boolean,
    Error,
  };

  vm.runInNewContext(WORKER_SOURCE, sandbox, { filename: 'scripts/pwa-worker.js' });

  async function dispatchLifecycle(type: 'install' | 'activate') {
    const waiters: Promise<unknown>[] = [];
    const event = {
      waitUntil(promise: Promise<unknown>) {
        waiters.push(promise);
      },
    };
    for (const fn of listeners.get(type) ?? []) {
      fn(event);
    }
    await Promise.all(waiters);
  }

  async function dispatchFetch(request: Request) {
    const waiters: Promise<unknown>[] = [];
    let responded = false;
    let responsePromise: Promise<Response> | undefined;
    const event = {
      request,
      waitUntil(promise: Promise<unknown>) {
        waiters.push(promise);
      },
      respondWith(promiseOrResponse: Promise<Response> | Response) {
        responded = true;
        responsePromise = Promise.resolve(promiseOrResponse);
      },
    };
    for (const fn of listeners.get('fetch') ?? []) {
      fn(event);
    }
    const response = responsePromise ? await responsePromise : undefined;
    const flushWaitUntil = async () => {
      await Promise.allSettled(waiters);
    };
    return { responded, response, flushWaitUntil, waiters };
  }

  return { caches, fetchMock, selfObj, dispatchLifecycle, dispatchFetch };
}

describe('scripts/pwa-worker.js caching strategy & hygiene', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('activate deletes obsolete pianora-pwa-* caches, preserves app binary caches, and purges only editorial entries from CATALOG', async () => {
    const sw = createSwHarness();

    // Legacy v1 catalog cache containing stale total: 32 + another obsolete pwa bucket
    const legacyCatalog = await sw.caches.open('pianora-pwa-catalog-v1');
    await legacyCatalog.put(
      ORIGIN + '/api/catalog/playlists?featured=1',
      makeJsonResponse({ items: [], total: 32 }),
    );
    const obsoletePwa = await sw.caches.open('pianora-pwa-obsolete-v0');
    await obsoletePwa.put(ORIGIN + '/stale', makeResponse('old'));

    // App-managed binary/model caches that MUST NEVER be deleted by SW activate
    const preservedBuckets = [
      'pianora-asset-packs-v1',
      'pianora-listening-v1',
      'pianora-score-playback-v1',
      'pianora-score-id-v1',
    ];
    for (const name of preservedBuckets) {
      const cache = await sw.caches.open(name);
      await cache.put(ORIGIN + '/' + name + '/item', makeResponse('binary-payload'));
    }

    // Current static cache with one current asset and one stale asset
    const staticCache = await sw.caches.open('pianora-pwa-static-v1');
    await staticCache.put(ORIGIN + '/', makeResponse('<html>old</html>'));
    await staticCache.put(ORIGIN + '/assets/index-abc.js', makeResponse('js'));
    await staticCache.put(ORIGIN + '/assets/removed-old.js', makeResponse('old-js'));

    // Current CATALOG v2 with both mutable editorial entries and scores/composers/collections
    const catalogCache = await sw.caches.open('pianora-pwa-catalog-v2');
    await catalogCache.put(
      ORIGIN + '/api/catalog/playlists?featured=1',
      makeJsonResponse({ items: [], total: 32 }),
    );
    await catalogCache.put(
      ORIGIN + '/api/catalog/playlists/deep-focus',
      makeJsonResponse({ id: 'deep-focus' }),
    );
    await catalogCache.put(
      ORIGIN + '/api/catalog/sets?featured=1',
      makeJsonResponse({ items: [], total: 12 }),
    );
    await catalogCache.put(
      ORIGIN + '/api/catalog/sets/bach-goldberg',
      makeJsonResponse({ id: 'bach-goldberg' }),
    );
    await catalogCache.put(
      ORIGIN + '/api/catalog/guides?featured=1',
      makeJsonResponse({ items: [], total: 8 }),
    );
    await catalogCache.put(
      ORIGIN + '/api/catalog/scores',
      makeJsonResponse({ items: [{ id: 'short_etude' }] }),
    );
    await catalogCache.put(
      ORIGIN + '/api/catalog/scores/short_etude',
      makeJsonResponse({ id: 'short_etude' }),
    );
    await catalogCache.put(
      ORIGIN + '/api/catalog/composers',
      makeJsonResponse({ items: [{ composer: 'Bach' }] }),
    );
    await catalogCache.put(ORIGIN + '/api/catalog/collections', makeJsonResponse({ items: [] }));

    await sw.dispatchLifecycle('activate');

    expect(sw.selfObj.clients.claim).toHaveBeenCalledTimes(1);
    expect(sw.caches.has('pianora-pwa-catalog-v1')).toBe(false);
    expect(sw.caches.has('pianora-pwa-obsolete-v0')).toBe(false);

    // Non-SW caches survive intact
    for (const name of preservedBuckets) {
      expect(sw.caches.has(name)).toBe(true);
      const cache = await sw.caches.open(name);
      expect(await cache.match(ORIGIN + '/' + name + '/item')).toBeDefined();
    }

    // STATIC updated '/' and pruned removed-old.js while keeping active asset
    expect(await staticCache.match(ORIGIN + '/assets/index-abc.js')).toBeDefined();
    expect(await staticCache.match(ORIGIN + '/assets/removed-old.js')).toBeUndefined();
    expect(await (await staticCache.match(ORIGIN + '/'))!.text()).toContain('content="2"');

    // Editorial entries purged, while scores/composers/collections survive for offlineAfterUpgrade
    const remainingCatalogKeys = catalogCache.rawKeys().map((u) => new URL(u).pathname);
    expect(remainingCatalogKeys.sort()).toEqual([
      '/api/catalog/collections',
      '/api/catalog/composers',
      '/api/catalog/scores',
      '/api/catalog/scores/short_etude',
    ]);
  });

  it('uses Network-First with cache:no-cache for playlists/sets/guides/scores so fresh 64 beats cached 32', async () => {
    const sw = createSwHarness({
      fetchImpl: async (input) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/api/catalog/playlists')) {
          return makeJsonResponse({ items: [{ id: 'fresh' }], total: 64 });
        }
        if (url.includes('/api/catalog/sets/bach-goldberg')) {
          return makeJsonResponse({ id: 'bach-goldberg', scoreIds: ['s1'] });
        }
        if (url.includes('/api/catalog/sets')) {
          return makeJsonResponse({ items: [{ id: 'bach-goldberg' }], total: 24 });
        }
        if (url.includes('/api/catalog/guides')) {
          return makeJsonResponse({ items: [{ scoreId: 's1' }], total: 20 });
        }
        return makeJsonResponse({ items: [] });
      },
    });

    // Pre-seed stale 32 payload in pianora-pwa-catalog-v2
    const catalogCache = await sw.caches.open('pianora-pwa-catalog-v2');
    await catalogCache.put(
      ORIGIN + '/api/catalog/playlists?featured=1',
      makeJsonResponse({ items: [{ id: 'stale' }], total: 32 }),
    );

    const playlistsRes = await sw.dispatchFetch(makeRequest('/api/catalog/playlists?featured=1'));
    expect(playlistsRes.responded).toBe(true);
    expect(await playlistsRes.response!.json()).toEqual({ items: [{ id: 'fresh' }], total: 64 });
    await playlistsRes.flushWaitUntil();

    // Verify fetch used { cache: 'no-cache' }
    expect(sw.fetchMock).toHaveBeenCalledWith(expect.anything(), { cache: 'no-cache' });

    // Cache was updated to 64
    const updatedHit = await catalogCache.match(ORIGIN + '/api/catalog/playlists?featured=1');
    expect(await updatedHit!.json()).toEqual({ items: [{ id: 'fresh' }], total: 64 });

    // Verify /sets, /sets/:id, and /guides are intercepted & cached
    for (const path of [
      '/api/catalog/sets?featured=1',
      '/api/catalog/sets/bach-goldberg',
      '/api/catalog/guides?featured=1',
    ]) {
      const res = await sw.dispatchFetch(makeRequest(path));
      expect(res.responded).toBe(true);
      expect(res.response!.status).toBe(200);
      await res.flushWaitUntil();
      expect(await catalogCache.match(ORIGIN + path)).toBeDefined();
    }

    // Reload cache mode forwards { cache: 'reload' }
    sw.fetchMock.mockClear();
    const reloadRes = await sw.dispatchFetch(
      makeRequest('/api/catalog/guides?featured=1', { cache: 'reload' }),
    );
    expect(reloadRes.responded).toBe(true);
    expect(sw.fetchMock).toHaveBeenCalledWith(expect.anything(), { cache: 'reload' });
    await reloadRes.flushWaitUntil();
  });

  it('canonicalizes catalog query parameter order for cache hits and eviction', async () => {
    let online = true;
    const sw = createSwHarness({
      fetchImpl: async () => {
        if (!online) throw new TypeError('offline');
        return makeJsonResponse({ items: [{ id: 'bwv846' }], total: 1 });
      },
    });

    const first = await sw.dispatchFetch(makeRequest('/api/catalog/scores?q=wtc&composer=Bach'));
    expect(first.responded).toBe(true);
    await first.flushWaitUntil();

    const catalogCache = await sw.caches.open('pianora-pwa-catalog-v2');
    expect(catalogCache.rawKeys()).toEqual([ORIGIN + '/api/catalog/scores?composer=Bach&q=wtc']);

    // Different query order hits the exact same canonical cache entry when offline
    online = false;
    const second = await sw.dispatchFetch(makeRequest('/api/catalog/scores?composer=Bach&q=wtc'));
    expect(second.responded).toBe(true);
    expect(await second.response!.json()).toEqual({ items: [{ id: 'bwv846' }], total: 1 });
    await second.flushWaitUntil();
  });

  it('falls back to cached catalog entry on Lie-Fi 3.5s timeout, 5xx, and network error, while deleting cache on 404/410', async () => {
    vi.useFakeTimers();

    let resolveSlowFetch!: (res: Response) => void;
    let mode: 'hang' | '503' | '404' | '410' | 'offline' = 'hang';

    const sw = createSwHarness({
      fetchImpl: () => {
        if (mode === 'hang') {
          return new Promise<Response>((resolve) => {
            resolveSlowFetch = resolve;
          });
        }
        if (mode === '503') {
          return Promise.resolve(makeResponse('upstream error', { status: 503 }));
        }
        if (mode === '404') {
          return Promise.resolve(makeResponse('not found', { status: 404 }));
        }
        if (mode === '410') {
          return Promise.resolve(makeResponse('gone', { status: 410 }));
        }
        return Promise.reject(new TypeError('network down'));
      },
    });

    const catalogCache = await sw.caches.open('pianora-pwa-catalog-v2');
    await catalogCache.put(
      ORIGIN + '/api/catalog/sets?featured=1',
      makeJsonResponse({ items: [{ id: 'cached-set' }], total: 12 }),
    );

    // 1. Lie-Fi >3.5s timeout returns cached entry promptly and updates cache when slow fetch resolves
    const lieFiPromise = sw.dispatchFetch(makeRequest('/api/catalog/sets?featured=1'));
    await vi.advanceTimersByTimeAsync(3500);
    const lieFi = await lieFiPromise;
    expect(lieFi.responded).toBe(true);
    expect(await lieFi.response!.json()).toEqual({ items: [{ id: 'cached-set' }], total: 12 });

    // Late resolution updates cache silently in the background
    resolveSlowFetch(makeJsonResponse({ items: [{ id: 'late-fresh-set' }], total: 24 }));
    await lieFi.flushWaitUntil();
    const afterLate = await catalogCache.match(ORIGIN + '/api/catalog/sets?featured=1');
    expect(await afterLate!.json()).toEqual({ items: [{ id: 'late-fresh-set' }], total: 24 });

    // 2. 5xx falls back to cached hit
    mode = '503';
    const on503 = await sw.dispatchFetch(makeRequest('/api/catalog/sets?featured=1'));
    expect(await on503.response!.json()).toEqual({ items: [{ id: 'late-fresh-set' }], total: 24 });
    await on503.flushWaitUntil();

    // 3. Network error falls back to cached hit
    mode = 'offline';
    const onOffline = await sw.dispatchFetch(makeRequest('/api/catalog/sets?featured=1'));
    expect(await onOffline.response!.json()).toEqual({
      items: [{ id: 'late-fresh-set' }],
      total: 24,
    });
    await onOffline.flushWaitUntil();

    // 4. 404 deletes stale cached entry and returns 404
    await catalogCache.put(
      ORIGIN + '/api/catalog/playlists/deleted-item',
      makeJsonResponse({ id: 'deleted-item' }),
    );
    mode = '404';
    const on404 = await sw.dispatchFetch(makeRequest('/api/catalog/playlists/deleted-item'));
    expect(on404.response!.status).toBe(404);
    await on404.flushWaitUntil();
    expect(
      await catalogCache.match(ORIGIN + '/api/catalog/playlists/deleted-item'),
    ).toBeUndefined();

    // 5. 410 deletes stale cached entry and returns 410
    await catalogCache.put(
      ORIGIN + '/api/catalog/sets/retired-set',
      makeJsonResponse({ id: 'retired-set' }),
    );
    mode = '410';
    const on410 = await sw.dispatchFetch(makeRequest('/api/catalog/sets/retired-set'));
    expect(on410.response!.status).toBe(410);
    await on410.flushWaitUntil();
    expect(await catalogCache.match(ORIGIN + '/api/catalog/sets/retired-set')).toBeUndefined();
  });

  it('enforces hardened storable() and fetch bypass guards', async () => {
    const unstorableResponses: Array<{ name: string; res: () => Response }> = [
      {
        name: 'opaque type',
        res: () => makeJsonResponse({ a: 1 }, { type: 'opaque' }),
      },
      {
        name: 'cors type',
        res: () => makeJsonResponse({ a: 1 }, { type: 'cors' }),
      },
      {
        name: 'redirected',
        res: () => makeJsonResponse({ a: 1 }, { redirected: true }),
      },
      {
        name: 'Vary: *',
        res: () => makeJsonResponse({ a: 1 }, { headers: { vary: '*' } }),
      },
      {
        name: 'Vary multi-value containing *',
        res: () => makeJsonResponse({ a: 1 }, { headers: { vary: 'Accept-Encoding, *' } }),
      },
      {
        name: 'Set-Cookie header',
        res: () => makeJsonResponse({ a: 1 }, { headers: { 'set-cookie': 'sid=secret' } }),
      },
      {
        name: 'Content-Range header',
        res: () => makeJsonResponse({ a: 1 }, { headers: { 'content-range': 'bytes 0-5/10' } }),
      },
      {
        name: 'Cache-Control: private',
        res: () =>
          makeJsonResponse({ a: 1 }, { headers: { 'cache-control': 'private, max-age=60' } }),
      },
      {
        name: 'Cache-Control: no-store',
        res: () => makeJsonResponse({ a: 1 }, { headers: { 'cache-control': 'no-store' } }),
      },
      {
        name: 'HTML content-type',
        res: () =>
          makeResponse('<html>fallback</html>', {
            status: 200,
            headers: { 'content-type': 'text/html' },
          }),
      },
    ];

    let idx = 0;
    const sw = createSwHarness({
      fetchImpl: async () => unstorableResponses[idx].res(),
    });

    const catalogCache = await sw.caches.open('pianora-pwa-catalog-v2');
    for (idx = 0; idx < unstorableResponses.length; idx++) {
      const path = `/api/catalog/guides?case=${idx}`;
      const result = await sw.dispatchFetch(makeRequest(path));
      expect(result.responded, unstorableResponses[idx].name).toBe(true);
      await result.flushWaitUntil();
      expect(
        await catalogCache.match(ORIGIN + path),
        `should NOT cache ${unstorableResponses[idx].name}`,
      ).toBeUndefined();
    }

    // Fetch bypass checks: SW must not call respondWith
    const bypassedRequests = [
      makeRequest('/api/catalog/playlists?featured=1', { cache: 'no-store' }),
      makeRequest('/api/catalog/playlists?featured=1', { cache: 'only-if-cached', mode: 'cors' }),
      makeRequest('/api/catalog/playlists?featured=1', {
        headers: { authorization: 'Bearer tok' },
      }),
      makeRequest('/assets/index-abc.js', { headers: { range: 'bytes=0-10' } }),
      makeRequest('/api/catalog/playlists?featured=1', { method: 'POST' }),
      makeRequest('https://other-origin.example/api/catalog/playlists'),
    ];
    for (const req of bypassedRequests) {
      const result = await sw.dispatchFetch(req);
      expect(result.responded).toBe(false);
    }
  });

  it('appDocument() falls back to cached offline shell after 6s timeout', async () => {
    vi.useFakeTimers();

    let resolveNav!: (res: Response) => void;
    const sw = createSwHarness({
      fetchImpl: () =>
        new Promise<Response>((resolve) => {
          resolveNav = resolve;
        }),
    });

    const staticCache = await sw.caches.open('pianora-pwa-static-v1');
    await staticCache.put(
      ORIGIN + '/',
      makeResponse('<!doctype html><html>cached-shell</html>', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    );

    const navPromise = sw.dispatchFetch(makeRequest('/browse/scores', { mode: 'navigate' }));
    await vi.advanceTimersByTimeAsync(6000);
    const nav = await navPromise;
    expect(nav.responded).toBe(true);
    expect(await nav.response!.text()).toContain('cached-shell');

    // Late resolution is safely drained without unhandled rejection
    resolveNav(makeResponse('<html>late-html</html>', { status: 200 }));
    await nav.flushWaitUntil();
  });

  it('enforces true LRU eviction and QuotaExceededError prune-and-retry on SCORES (64) and CATALOG (160)', async () => {
    const scoreUrl = (n: number) => `/api/catalog/files/${n.toString(16).padStart(64, '0')}.ly`;

    const sw = createSwHarness({
      fetchImpl: async (input) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/api/catalog/files/')) {
          return makeResponse('ly-content-' + url, {
            status: 200,
            headers: { 'content-type': 'text/plain' },
          });
        }
        return makeJsonResponse({ url });
      },
    });

    // 1. SCORES true LRU (cap 64)
    const scoresCache = await sw.caches.open('pianora-pwa-scores-v1');
    for (let i = 1; i <= 64; i++) {
      const r = await sw.dispatchFetch(makeRequest(scoreUrl(i)));
      await r.flushWaitUntil();
    }
    expect(scoresCache.rawKeys()).toHaveLength(64);

    // Touch score #1 via cache hit -> moves #1 to MRU tail
    const hitScore1 = await sw.dispatchFetch(makeRequest(scoreUrl(1)));
    await hitScore1.flushWaitUntil();

    // Fetch score #65 -> #2 (LRU) should be evicted, #1 MUST survive!
    const score65 = await sw.dispatchFetch(makeRequest(scoreUrl(65)));
    await score65.flushWaitUntil();

    expect(scoresCache.rawKeys()).toHaveLength(64);
    expect(await scoresCache.match(ORIGIN + scoreUrl(1))).toBeDefined();
    expect(await scoresCache.match(ORIGIN + scoreUrl(2))).toBeUndefined();
    expect(await scoresCache.match(ORIGIN + scoreUrl(65))).toBeDefined();

    // 2. CATALOG true LRU (cap 160)
    const catalogCache = await sw.caches.open('pianora-pwa-catalog-v2');
    for (let i = 1; i <= 160; i++) {
      const r = await sw.dispatchFetch(makeRequest(`/api/catalog/scores?page=${i}`));
      await r.flushWaitUntil();
    }
    expect(catalogCache.rawKeys()).toHaveLength(160);

    // Re-fetch page=1 -> write() deletes & re-inserts at MRU tail
    const refresh1 = await sw.dispatchFetch(makeRequest('/api/catalog/scores?page=1'));
    await refresh1.flushWaitUntil();

    // Fetch page=161 -> page=2 (LRU) evicted, page=1 MUST survive!
    const page161 = await sw.dispatchFetch(makeRequest('/api/catalog/scores?page=161'));
    await page161.flushWaitUntil();

    expect(catalogCache.rawKeys()).toHaveLength(160);
    expect(await catalogCache.match(ORIGIN + '/api/catalog/scores?page=1')).toBeDefined();
    expect(await catalogCache.match(ORIGIN + '/api/catalog/scores?page=2')).toBeUndefined();
    expect(await catalogCache.match(ORIGIN + '/api/catalog/scores?page=161')).toBeDefined();

    // 3. QuotaExceededError prune-and-retry
    const quotaSw = createSwHarness({
      fetchImpl: async () => makeJsonResponse({ items: [{ id: 'fresh-after-prune' }], total: 1 }),
    });
    const qCache = await quotaSw.caches.open('pianora-pwa-catalog-v2');
    for (let i = 1; i <= 8; i++) {
      await qCache.put(ORIGIN + `/api/catalog/scores?q=${i}`, makeJsonResponse({ i }));
    }
    qCache.quotaErrorOnce = true;

    const afterQuota = await quotaSw.dispatchFetch(makeRequest('/api/catalog/scores?q=9'));
    await afterQuota.flushWaitUntil();

    // Oldest 25% (2 of 8 -> q=1, q=2) were pruned and q=9 succeeded on retry
    expect(await qCache.match(ORIGIN + '/api/catalog/scores?q=1')).toBeUndefined();
    expect(await qCache.match(ORIGIN + '/api/catalog/scores?q=2')).toBeUndefined();
    expect(await qCache.match(ORIGIN + '/api/catalog/scores?q=3')).toBeDefined();
    expect(await qCache.match(ORIGIN + '/api/catalog/scores?q=9')).toBeDefined();
  });

  it('serves fresh max-age=60 non-editorial catalog routes from cache with zero network fetches, and revalidates after 60s or on reload', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    let version = 1;
    const sw = createSwHarness({
      fetchImpl: async (input) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        return makeJsonResponse(
          { url, version },
          {
            headers: {
              'cache-control': 'public, max-age=60, s-maxage=300, must-revalidate',
              date: new Date().toUTCString(),
            },
          },
        );
      },
    });

    const catalogCache = await sw.caches.open('pianora-pwa-catalog-v2');
    const routes = [
      '/api/catalog/scores',
      '/api/catalog/scores/short_etude',
      '/api/catalog/composers',
      '/api/catalog/collections',
    ];

    // Initial fetch populates cache using { cache: 'default' }
    for (const path of routes) {
      sw.fetchMock.mockClear();
      const first = await sw.dispatchFetch(makeRequest(path));
      expect(first.responded).toBe(true);
      expect(await first.response!.json()).toEqual({ url: ORIGIN + path, version: 1 });
      expect(sw.fetchMock).toHaveBeenCalledTimes(1);
      expect(sw.fetchMock).toHaveBeenCalledWith(expect.anything(), { cache: 'default' });
      await first.flushWaitUntil();
    }

    // Within 60s window (at t=30s): all non-editorial routes return directly from cache
    // with zero network fetches and zero Cache Storage writes/deletes.
    vi.advanceTimersByTime(30_000);
    version = 2;
    sw.fetchMock.mockClear();
    const putsBeforeFreshHits = catalogCache.putCount;
    const deletesBeforeFreshHits = catalogCache.deleteCount;

    for (const path of routes) {
      const hit = await sw.dispatchFetch(makeRequest(path));
      expect(hit.responded).toBe(true);
      expect(await hit.response!.json()).toEqual({ url: ORIGIN + path, version: 1 });
      await hit.flushWaitUntil();
    }
    expect(sw.fetchMock).toHaveBeenCalledTimes(0);
    expect(catalogCache.putCount).toBe(putsBeforeFreshHits);
    expect(catalogCache.deleteCount).toBe(deletesBeforeFreshHits);

    // Explicit cache: 'reload' bypasses fresh cache and forwards { cache: 'reload' }
    const reloadRes = await sw.dispatchFetch(
      makeRequest('/api/catalog/scores', { cache: 'reload' }),
    );
    expect(reloadRes.responded).toBe(true);
    expect(await reloadRes.response!.json()).toEqual({
      url: ORIGIN + '/api/catalog/scores',
      version: 2,
    });
    expect(sw.fetchMock).toHaveBeenCalledTimes(1);
    expect(sw.fetchMock).toHaveBeenCalledWith(expect.anything(), { cache: 'reload' });
    await reloadRes.flushWaitUntil();

    // After 60s total (t=61s): other routes are now stale and revalidate with { cache: 'default' }
    vi.advanceTimersByTime(31_000);
    version = 3;
    sw.fetchMock.mockClear();
    const staleComposers = await sw.dispatchFetch(makeRequest('/api/catalog/composers'));
    expect(staleComposers.responded).toBe(true);
    expect(await staleComposers.response!.json()).toEqual({
      url: ORIGIN + '/api/catalog/composers',
      version: 3,
    });
    expect(sw.fetchMock).toHaveBeenCalledTimes(1);
    expect(sw.fetchMock).toHaveBeenCalledWith(expect.anything(), { cache: 'default' });
    await staleComposers.flushWaitUntil();

    // Respects Age header when computing remaining freshness
    const ageSw = createSwHarness({
      fetchImpl: async () =>
        makeJsonResponse(
          { version },
          {
            headers: {
              'cache-control': 'public, max-age=60, s-maxage=300, must-revalidate',
              date: new Date().toUTCString(),
              age: '45',
            },
          },
        ),
    });
    const ageFirst = await ageSw.dispatchFetch(makeRequest('/api/catalog/collections'));
    await ageFirst.flushWaitUntil();
    ageSw.fetchMock.mockClear();

    // 10s later -> total age 55s < 60s -> still fresh
    vi.advanceTimersByTime(10_000);
    const ageFresh = await ageSw.dispatchFetch(makeRequest('/api/catalog/collections'));
    expect(ageSw.fetchMock).toHaveBeenCalledTimes(0);
    await ageFresh.flushWaitUntil();

    // 6s more -> total age 61s >= 60s -> stale, revalidates
    vi.advanceTimersByTime(6_000);
    const ageStale = await ageSw.dispatchFetch(makeRequest('/api/catalog/collections'));
    expect(ageSw.fetchMock).toHaveBeenCalledTimes(1);
    await ageStale.flushWaitUntil();
  });

  it('tracks non-MRU score hits in memory with zero Cache Storage deletes or puts while preserving 64-entry LRU eviction', async () => {
    const scoreUrl = (n: number) => `/api/catalog/files/${n.toString(16).padStart(64, '0')}.ly`;

    const sw = createSwHarness({
      fetchImpl: async (input) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        return makeResponse('ly-body-' + url, {
          status: 200,
          headers: { 'content-type': 'text/plain' },
        });
      },
    });

    const scoresCache = await sw.caches.open('pianora-pwa-scores-v1');
    for (let i = 1; i <= 64; i++) {
      const r = await sw.dispatchFetch(makeRequest(scoreUrl(i)));
      await r.flushWaitUntil();
    }
    expect(scoresCache.rawKeys()).toHaveLength(64);

    // Hit multiple non-MRU scores (#1, #10, #25): zero cache.delete and zero cache.put calls
    const putsBefore = scoresCache.putCount;
    const deletesBefore = scoresCache.deleteCount;
    sw.fetchMock.mockClear();

    for (const id of [1, 10, 25]) {
      const hit = await sw.dispatchFetch(makeRequest(scoreUrl(id)));
      expect(hit.responded).toBe(true);
      expect(await hit.response!.text()).toContain(scoreUrl(id));
      await hit.flushWaitUntil();
    }

    expect(sw.fetchMock).toHaveBeenCalledTimes(0);
    expect(scoresCache.putCount - putsBefore).toBe(0);
    expect(scoresCache.deleteCount - deletesBefore).toBe(0);

    // Fetch #65: #2 (true LRU) must be evicted while #1, #10, #25 survive
    const score65 = await sw.dispatchFetch(makeRequest(scoreUrl(65)));
    await score65.flushWaitUntil();

    expect(scoresCache.rawKeys()).toHaveLength(64);
    expect(await scoresCache.match(ORIGIN + scoreUrl(1))).toBeDefined();
    expect(await scoresCache.match(ORIGIN + scoreUrl(10))).toBeDefined();
    expect(await scoresCache.match(ORIGIN + scoreUrl(25))).toBeDefined();
    expect(await scoresCache.match(ORIGIN + scoreUrl(2))).toBeUndefined();
    expect(await scoresCache.match(ORIGIN + scoreUrl(65))).toBeDefined();

    // Cold worker startup lazily seeds LRU from existing Cache Storage keys
    const coldSw = createSwHarness({
      fetchImpl: async (input) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        return makeResponse('ly-body-' + url, {
          status: 200,
          headers: { 'content-type': 'text/plain' },
        });
      },
    });
    const coldScores = await coldSw.caches.open('pianora-pwa-scores-v1');
    for (let i = 1; i <= 64; i++) {
      await coldScores.put(
        ORIGIN + scoreUrl(i),
        makeResponse('preseeded-' + i, { status: 200, headers: { 'content-type': 'text/plain' } }),
      );
    }
    const coldPutsBefore = coldScores.putCount;
    const coldDeletesBefore = coldScores.deleteCount;
    const coldHit1 = await coldSw.dispatchFetch(makeRequest(scoreUrl(1)));
    await coldHit1.flushWaitUntil();
    expect(coldScores.putCount - coldPutsBefore).toBe(0);
    expect(coldScores.deleteCount - coldDeletesBefore).toBe(0);

    const cold65 = await coldSw.dispatchFetch(makeRequest(scoreUrl(65)));
    await cold65.flushWaitUntil();
    expect(await coldScores.match(ORIGIN + scoreUrl(1))).toBeDefined();
    expect(await coldScores.match(ORIGIN + scoreUrl(2))).toBeUndefined();
    expect(await coldScores.match(ORIGIN + scoreUrl(65))).toBeDefined();
  });

  it('benchmark: repeat catalog lookups perform 0 network fetches within 60s and 64-entry score hits perform 0 deletes and 0 puts', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    const scoreUrl = (n: number) => `/api/catalog/files/${n.toString(16).padStart(64, '0')}.ly`;

    const sw = createSwHarness({
      fetchImpl: async (input) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/api/catalog/files/')) {
          return makeResponse('ly-score-' + url, {
            status: 200,
            headers: { 'content-type': 'text/plain' },
          });
        }
        return makeJsonResponse(
          { items: [{ id: 'bwv846' }], url },
          {
            headers: {
              'cache-control': 'public, max-age=60, s-maxage=300, must-revalidate',
              date: new Date().toUTCString(),
            },
          },
        );
      },
    });

    // Warm 3 catalog endpoints
    const catalogEndpoints = [
      '/api/catalog/scores',
      '/api/catalog/composers',
      '/api/catalog/collections',
    ];
    for (const path of catalogEndpoints) {
      const r = await sw.dispatchFetch(makeRequest(path));
      await r.flushWaitUntil();
    }

    // Measure 30 repeat catalog lookups within 60s
    sw.fetchMock.mockClear();
    const repeatCatalogLookups = 30;
    for (let i = 0; i < repeatCatalogLookups; i++) {
      const r = await sw.dispatchFetch(makeRequest(catalogEndpoints[i % catalogEndpoints.length]));
      await r.flushWaitUntil();
    }
    const repeatCatalogNetworkFetches = sw.fetchMock.mock.calls.length;

    // Warm 64 score files
    const scoresCache = await sw.caches.open('pianora-pwa-scores-v1');
    for (let i = 1; i <= 64; i++) {
      const r = await sw.dispatchFetch(makeRequest(scoreUrl(i)));
      await r.flushWaitUntil();
    }

    // Measure 63 non-MRU score hits
    const putsBefore = scoresCache.putCount;
    const deletesBefore = scoresCache.deleteCount;
    for (let i = 1; i <= 63; i++) {
      const r = await sw.dispatchFetch(makeRequest(scoreUrl(i)));
      await r.flushWaitUntil();
    }
    const scoreHitDeletes = scoresCache.deleteCount - deletesBefore;
    const scoreHitPuts = scoresCache.putCount - putsBefore;

    // Baseline was 1 network fetch per repeat catalog lookup (30/30) and 1 delete + 1 put per non-MRU score hit (63/63).
    expect(repeatCatalogNetworkFetches).toBe(0);
    expect(scoreHitDeletes).toBe(0);
    expect(scoreHitPuts).toBe(0);
  });
});
