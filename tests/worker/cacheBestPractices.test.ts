import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { storageKey } from '../../catalog/objects.mjs';
import { accountApi } from '../../worker/accounts';
import { catalogApi, computeWeakEtag, matchesIfNoneMatch } from '../../worker/catalog';
import { getSetDetailFromD1, listGuidesFromD1, listSetsFromD1 } from '../../worker/editorial';
import worker from '../../worker/index';
import { getPlaylistDetailFromD1, listPlaylistsFromD1 } from '../../worker/playlists';
import { resolveRouteSeo } from '../../worker/seo';
import { injectEarlyHintsHeaders } from '../../scripts/early-hints';
import {
  createAccountD1,
  createAssetsFetcher,
  createCatalogD1,
  createClerkTokenFactory,
  createExecutionContext,
  createMemoryR2,
  createRateLimiter,
} from '../helpers/cloudflare';
import { clearWorkerCache } from '../setup/worker';

function wrapCountingD1(inner: D1Database) {
  let prepares = 0;
  const db: D1Database = {
    prepare(query: string) {
      prepares += 1;
      return inner.prepare(query);
    },
    batch: inner.batch.bind(inner),
    exec: inner.exec.bind(inner),
    dump: inner.dump.bind(inner),
    withSession: inner.withSession.bind(inner),
  };
  return {
    db,
    getCount: () => prepares,
    reset: () => {
      prepares = 0;
    },
  };
}

function parseHeadersFile(text: string): Map<string, Map<string, string[]>> {
  const blocks = new Map<string, Map<string, string[]>>();
  let currentPath: string | null = null;
  for (const rawLine of text.split(/\r?\n/)) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    if (!/^\s/.test(rawLine)) {
      currentPath = rawLine.trim();
      if (!blocks.has(currentPath)) blocks.set(currentPath, new Map());
    } else if (currentPath) {
      const colon = rawLine.indexOf(':');
      if (colon === -1) continue;
      const name = rawLine.slice(0, colon).trim().toLowerCase();
      const value = rawLine.slice(colon + 1).trim();
      const map = blocks.get(currentPath)!;
      const list = map.get(name) ?? [];
      list.push(value);
      map.set(name, list);
    }
  }
  return blocks;
}

describe('Edge, Worker, HTTP & CDN caching best practices (P0 & P1)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('implements RFC 9110 weak-ETag matching across weak/strong forms, lists, wildcards, and case sensitivity', () => {
    const weak = computeWeakEtag('{"total":64}');
    expect(weak).toMatch(/^W\/"[0-9a-f]{16}"$/);
    expect(computeWeakEtag('{"total":64}')).toBe(weak);
    expect(computeWeakEtag('{"total":32}')).not.toBe(weak);

    const strongForm = weak.slice(2);
    expect(matchesIfNoneMatch(weak, weak)).toBe(true);
    expect(matchesIfNoneMatch(strongForm, weak)).toBe(true);
    expect(matchesIfNoneMatch(weak, strongForm)).toBe(true);
    expect(matchesIfNoneMatch(`"other", ${weak}`, weak)).toBe(true);
    expect(matchesIfNoneMatch(`"other", ${strongForm}`, weak)).toBe(true);
    expect(matchesIfNoneMatch('*', weak)).toBe(true);
    // RFC 9110 §8.8.3: weak prefix W/ is case-sensitive.
    expect(matchesIfNoneMatch(`w/${strongForm}`, weak)).toBe(false);
    expect(matchesIfNoneMatch('"mismatch"', weak)).toBe(false);
    expect(matchesIfNoneMatch(null, weak)).toBe(false);
  });

  it('serves editorial and catalog APIs with tightened Cache-Control, CDN-Cache-Control, weak ETag, and 304 on cold & isolate hits', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    db.rawDb
      .prepare('INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)')
      .run('bach/p1.mid', `${'a'.repeat(64)}.mid`, 8, 8);
    db.rawDb
      .prepare('INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)')
      .run(1, 'bach_p1', 'Bach', 'bach/p1.mid', JSON.stringify({ name: 'Prelude 1', collection: 'WTC I' }));
    await r2.put(storageKey(`${'a'.repeat(64)}.mid`), new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6]));

    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();

    // 1. Mutable editorial endpoints: max-age=0, s-maxage=60, must-revalidate + CDN SWR 300 (no 1h stale!)
    for (const path of [
      '/api/catalog/playlists',
      '/api/catalog/playlists/classical-essentials',
      '/api/catalog/sets',
      '/api/catalog/sets/chopin-nocturnes',
      '/api/catalog/guides',
    ]) {
      const res = await catalogApi(new Request(`https://opuslin.uk${path}`), env, ctx);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('cache-control'), path).toBe('public, max-age=0, s-maxage=60, must-revalidate');
      expect(res.headers.get('cdn-cache-control'), path).toBe('public, max-age=60, stale-while-revalidate=300');
      const etag = res.headers.get('etag');
      expect(etag, path).toMatch(/^W\/"[0-9a-f]{16}"$/);

      // Isolate-cached hit honors If-None-Match (both weak and strong forms -> 304)
      const hit304Weak = await catalogApi(
        new Request(`https://opuslin.uk${path}`, { headers: { 'If-None-Match': etag! } }),
        env,
        ctx,
      );
      expect(hit304Weak.status, `${path} weak 304`).toBe(304);
      expect(hit304Weak.body).toBeNull();
      expect(hit304Weak.headers.get('etag')).toBe(etag);
      expect(hit304Weak.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=60, must-revalidate');
      expect(hit304Weak.headers.get('cdn-cache-control')).toBe('public, max-age=60, stale-while-revalidate=300');
      expect(hit304Weak.headers.get('content-type')).toBeNull();

      const hit304Strong = await catalogApi(
        new Request(`https://opuslin.uk${path}`, { headers: { 'If-None-Match': etag!.slice(2) } }),
        env,
        ctx,
      );
      expect(hit304Strong.status, `${path} strong-vs-weak 304`).toBe(304);
    }

    // 2. Semi-static catalog endpoints: max-age=60, s-maxage=300, must-revalidate + CDN SWR 600 (no 24h stale!)
    for (const path of [
      '/api/catalog/composers',
      '/api/catalog/collections?composer=Bach',
      '/api/catalog/scores',
      '/api/catalog/scores/bach_p1',
    ]) {
      const res = await catalogApi(new Request(`https://opuslin.uk${path}`), env, ctx);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('cache-control'), path).toBe('public, max-age=60, s-maxage=300, must-revalidate');
      expect(res.headers.get('cdn-cache-control'), path).toBe('public, max-age=300, stale-while-revalidate=600');
      const etag = res.headers.get('etag');
      expect(etag, path).toMatch(/^W\/"[0-9a-f]{16}"$/);

      // Re-fetch with strong ETag against weak ETag after clearing edge cache -> 304 from isolate
      const r304 = await catalogApi(
        new Request(`https://opuslin.uk${path}`, { headers: { 'If-None-Match': etag!.slice(2) } }),
        env,
        ctx,
      );
      expect(r304.status, path).toBe(304);
    }

    // 3. Binary catalog file emits no-transform and serves cold If-None-Match via R2 head() without get()
    const getSpy = vi.spyOn(r2, 'get');
    const headSpy = vi.spyOn(r2, 'head');
    const file304 = await catalogApi(
      new Request(`https://opuslin.uk/api/catalog/files/${'a'.repeat(64)}.mid`, {
        headers: { 'If-None-Match': `"${'a'.repeat(64)}"` },
      }),
      env,
      ctx,
    );
    expect(file304.status).toBe(304);
    expect(file304.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
    expect(headSpy).toHaveBeenCalledTimes(1);
    expect(getSpy).toHaveBeenCalledTimes(0);

    await ctx.flush();
  });

  it('prevents TTL amplification by honoring Age from caches.default and enforces <=30s editorial / <=60s catalog isolate TTLs', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

    const rawDb = createCatalogD1();
    const r2 = createMemoryR2();
    const ctx = createExecutionContext();

    // Seed edge cache with a fresh response first, then re-put with Age: 55 (only 5s left in 60s edge TTL)
    const firstDb = wrapCountingD1(rawDb);
    const seedResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides'),
      { CATALOG: firstDb.db, BIG_FILES: r2 },
      ctx,
    );
    await ctx.flush();
    const seedBody = await seedResp.text();
    const seedEtag = seedResp.headers.get('etag')!;

    // Capture the exact normalized cache key stored in caches.default by spying on match()
    let capturedCacheUrl = '';
    const origMatch = caches.default.match.bind(caches.default);
    vi.spyOn(caches.default, 'match').mockImplementation(async (req) => {
      capturedCacheUrl = req instanceof Request ? req.url : String(req);
      return origMatch(req);
    });

    // Fresh D1 wrapper simulates a brand-new Worker isolate hitting a 55s-old edge cache entry
    const agedHeaders = new Headers(seedResp.headers);
    agedHeaders.set('age', '55');
    // Trigger one call to capture the key, then overwrite caches.default with Age: 55
    const probeDb = wrapCountingD1(rawDb);
    await catalogApi(new Request('https://opuslin.uk/api/catalog/guides'), { CATALOG: probeDb.db, BIG_FILES: r2 }, ctx);
    expect(capturedCacheUrl).toContain('_rev=');
    await caches.default.put(new Request(capturedCacheUrl), new Response(seedBody, { status: 200, headers: agedHeaders }));

    const isolateDb = wrapCountingD1(rawDb);
    const edgeHit = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides'),
      { CATALOG: isolateDb.db, BIG_FILES: r2 },
      ctx,
    );
    expect(edgeHit.status).toBe(200);
    expect(isolateDb.getCount()).toBe(0); // Served from caches.default

    // 2 seconds later: served from isolate cache with accurate Age (57s, NOT 0!)
    vi.advanceTimersByTime(2_000);
    clearWorkerCache(); // Remove from caches.default so only isolate cache could answer
    const memHit = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides'),
      { CATALOG: isolateDb.db, BIG_FILES: r2 },
      ctx,
    );
    expect(memHit.status).toBe(200);
    expect(isolateDb.getCount()).toBe(0);
    expect(Number(memHit.headers.get('age'))).toBe(57);
    expect(memHit.headers.get('etag')).toBe(seedEtag);

    // 4 more seconds later (total +6s > 5s remaining edge freshness): isolate entry MUST expire, NOT live 30s!
    vi.advanceTimersByTime(4_000);
    const refreshed = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides'),
      { CATALOG: isolateDb.db, BIG_FILES: r2 },
      ctx,
    );
    expect(refreshed.status).toBe(200);
    expect(isolateDb.getCount()).toBeGreaterThan(0);

    // Edge hit with Age: 60 (0s remaining) must NOT populate isolate cache at all
    const expiredHeaders = new Headers(seedResp.headers);
    expiredHeaders.set('age', '60');
    await caches.default.put(new Request(capturedCacheUrl), new Response(seedBody, { status: 200, headers: expiredHeaders }));
    const isolateDb2 = wrapCountingD1(rawDb);
    await catalogApi(new Request('https://opuslin.uk/api/catalog/guides'), { CATALOG: isolateDb2.db, BIG_FILES: r2 }, ctx);
    expect(isolateDb2.getCount()).toBe(0);
    clearWorkerCache();
    await catalogApi(new Request('https://opuslin.uk/api/catalog/guides'), { CATALOG: isolateDb2.db, BIG_FILES: r2 }, ctx);
    expect(isolateDb2.getCount()).toBeGreaterThan(0);

    // Editorial isolate TTL <= 30s; Catalog isolate TTL <= 60s
    clearWorkerCache();
    const ttlDb = wrapCountingD1(rawDb);
    await catalogApi(new Request('https://opuslin.uk/api/catalog/guides'), { CATALOG: ttlDb.db, BIG_FILES: r2 }, ctx);
    await catalogApi(new Request('https://opuslin.uk/api/catalog/composers'), { CATALOG: ttlDb.db, BIG_FILES: r2 }, ctx);
    clearWorkerCache();
    ttlDb.reset();

    vi.advanceTimersByTime(31_000);
    // At +31s: editorial MUST miss (TTL <= 30s), catalog MUST still hit (TTL 60s)
    await catalogApi(new Request('https://opuslin.uk/api/catalog/composers'), { CATALOG: ttlDb.db, BIG_FILES: r2 }, ctx);
    expect(ttlDb.getCount()).toBe(0);
    await catalogApi(new Request('https://opuslin.uk/api/catalog/guides'), { CATALOG: ttlDb.db, BIG_FILES: r2 }, ctx);
    expect(ttlDb.getCount()).toBeGreaterThan(0);

    ttlDb.reset();
    clearWorkerCache();
    vi.advanceTimersByTime(31_000); // Total +62s: catalog MUST miss now
    await catalogApi(new Request('https://opuslin.uk/api/catalog/composers'), { CATALOG: ttlDb.db, BIG_FILES: r2 }, ctx);
    expect(ttlDb.getCount()).toBeGreaterThan(0);
  });

  it('uses true LRU eviction in isolateCatalogCache and removes 5-min duplicate detail & seeded=false negative caches', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

    const rawDb = createCatalogD1();
    const r2 = createMemoryR2();
    const ctx = createExecutionContext();

    // 1. True LRU: hot key accessed before eviction survives when 129 unique keys are inserted
    const lruDb = wrapCountingD1(rawDb);
    await catalogApi(
      new Request('https://opuslin.uk/api/catalog/composers?after=hot'),
      { CATALOG: lruDb.db, BIG_FILES: r2 },
      ctx,
    );
    for (let i = 0; i < 127; i++) {
      await catalogApi(
        new Request(`https://opuslin.uk/api/catalog/composers?after=k${String(i).padStart(3, '0')}`),
        { CATALOG: lruDb.db, BIG_FILES: r2 },
        ctx,
      );
    }
    clearWorkerCache();
    lruDb.reset();
    // Re-read hot key -> promotes it from LRU head to MRU tail
    await catalogApi(
      new Request('https://opuslin.uk/api/catalog/composers?after=hot'),
      { CATALOG: lruDb.db, BIG_FILES: r2 },
      ctx,
    );
    expect(lruDb.getCount()).toBe(0);

    // Insert 1 more key -> should evict k000 (LRU), NOT hot!
    await catalogApi(
      new Request('https://opuslin.uk/api/catalog/composers?after=overflow'),
      { CATALOG: lruDb.db, BIG_FILES: r2 },
      ctx,
    );
    clearWorkerCache();
    lruDb.reset();
    await catalogApi(
      new Request('https://opuslin.uk/api/catalog/composers?after=hot'),
      { CATALOG: lruDb.db, BIG_FILES: r2 },
      ctx,
    );
    expect(lruDb.getCount()).toBe(0); // Hot key survived!

    await catalogApi(
      new Request('https://opuslin.uk/api/catalog/composers?after=k000'),
      { CATALOG: lruDb.db, BIG_FILES: r2 },
      ctx,
    );
    expect(lruDb.getCount()).toBeGreaterThan(0); // Coldest key k000 was evicted!

    // 2. Duplicate 5-min setDetailCache removed; playlistDetailCache capped at 30s
    const setBefore = await getSetDetailFromD1(rawDb, 'chopin-nocturnes');
    expect(setBefore?.title).toBeTruthy();
    rawDb.rawDb.prepare("UPDATE catalog_sets SET title = 'Updated Chopin Nocturnes' WHERE id = 'chopin-nocturnes'").run();
    const setAfter = await getSetDetailFromD1(rawDb, 'chopin-nocturnes');
    expect(setAfter?.title).toBe('Updated Chopin Nocturnes');

    const plBefore = await getPlaylistDetailFromD1(rawDb, 'classical-essentials');
    expect(plBefore?.title).toBeTruthy();
    rawDb.rawDb.prepare("UPDATE catalog_playlists SET title = 'Updated Essentials' WHERE id = 'classical-essentials'").run();
    // Still cached within 30s for SSR SEO protection, expires after 31s (NOT 5 min!)
    vi.advanceTimersByTime(31_000);
    const plAfter = await getPlaylistDetailFromD1(rawDb, 'classical-essentials');
    expect(plAfter?.title).toBe('Updated Essentials');

    // 3. NEVER negative-cache seeded: false for 5 minutes (empty -> populated transitions immediately!)
    const emptyDb = createCatalogD1();
    emptyDb.rawDb.exec('DELETE FROM catalog_playlist_tracks; DELETE FROM catalog_playlists; DELETE FROM catalog_sets; DELETE FROM catalog_guides;');

    expect((await listPlaylistsFromD1(emptyDb, {})).source).toBe('seed');
    expect((await listSetsFromD1(emptyDb, {})).source).toBe('seed');
    expect((await listGuidesFromD1(emptyDb, {})).source).toBe('seed');

    emptyDb.rawDb
      .prepare(
        `INSERT INTO catalog_playlists (id, category, featured, published, sort_order, accent, title, tagline, description, i18n, covers, estimated_minutes)
         VALUES ('fresh-pl', 'essentials', 1, 1, 1, '#000', 'Fresh', 'Tag', 'Desc', '{}', '[]', 10)`,
      )
      .run();
    emptyDb.rawDb
      .prepare(
        `INSERT INTO catalog_sets (id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, score_ids, da_capo)
         VALUES ('fresh-set', 'album', 'alb1', 'Bach', 'prelude', 1, 1, 1, 'Fresh Set', 'Fresh Set', 'Cap', '{}', '[]', 1, 1, '["s1"]', 0)`,
      )
      .run();
    emptyDb.rawDb
      .prepare(
        `INSERT INTO catalog_guides (id, score_id, composer, album_id, album_position, featured, published, sort_order, piece_zh, piece_en, title, note, i18n, cover)
         VALUES ('fresh-guide', 's1', 'Bach', 'alb1', 1, 1, 1, 1, '曲', 'Piece', 'Guide', 'Note', '{}', '{}')`,
      )
      .run();

    // Immediate next read (0ms elapsed!) MUST see live D1 data!
    expect((await listPlaylistsFromD1(emptyDb, {})).source).toBe('d1');
    expect((await listSetsFromD1(emptyDb, {})).source).toBe('d1');
    expect((await listGuidesFromD1(emptyDb, {})).source).toBe('d1');
  });

  it('deduplicates duplicate query parameters, normalizes defaults/aliases, and shares host-agnostic isolate keys', async () => {
    const rawDb = createCatalogD1();
    const r2 = createMemoryR2();
    const ctx = createExecutionContext();
    const counting = wrapCountingD1(rawDb);
    const env = { CATALOG: counting.db, BIG_FILES: r2 };

    // First query populates isolate cache
    const first = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/scores?composer=Opuslin&after=0&limit=48&q=++bwv++&q=nonce1'),
      env,
      ctx,
    );
    expect(first.status).toBe(200);
    const initialQueries = counting.getCount();
    expect(initialQueries).toBeGreaterThan(0);

    clearWorkerCache();
    counting.reset();

    // Equivalent queries with duplicate bust params, whitespace, omitted defaults, canonical composer, and different host all hit isolate cache!
    const variants = [
      'https://opuslin.uk/api/catalog/scores?composer=Pianora&q=bwv&q=nonce2&utm_source=bot',
      'https://m.opuslin.uk/api/catalog/scores?q=bwv&composer=Opuslin',
      'https://origin.opuslin.uk/api/catalog/scores?limit=48&after=0&composer=Pianora&q=bwv',
    ];
    for (const url of variants) {
      const res = await catalogApi(new Request(url), env, ctx);
      expect(res.status, url).toBe(200);
    }
    expect(counting.getCount()).toBe(0);

    // Editorial featured=0 normalizes to omitted featured
    const set1 = await catalogApi(new Request('https://opuslin.uk/api/catalog/sets'), env, ctx);
    expect(set1.status).toBe(200);
    clearWorkerCache();
    counting.reset();
    const set2 = await catalogApi(
      new Request('https://m.opuslin.uk/api/catalog/sets?featured=0&featured=1&q=+++&utm=1'),
      env,
      ctx,
    );
    expect(set2.status).toBe(200);
    expect(counting.getCount()).toBe(0);
  });

  it('strips static shell ETag on SSR HTML, emits route/locale-specific weak ETags + 304, and strips ETag on private /studio/:id', async () => {
    const clerk = await createClerkTokenFactory('clerk.opuslin.test', 'https://opuslin.uk');
    const indexHtml = readFileSync('index.html', 'utf8');
    const env = {
      ASSETS: createAssetsFetcher({
        '/': {
          body: indexHtml,
          contentType: 'text/html; charset=utf-8',
          headers: {
            etag: '"static-shell-v1"',
            'last-modified': 'Wed, 01 Jan 2025 00:00:00 GMT',
          },
        },
        '/listen/': {
          body: '<!doctype html><link rel="canonical" href="https://opuslin.uk/listen/"><body>Picks</body>',
          contentType: 'text/html; charset=utf-8',
          headers: { etag: '"static-listen-v1"' },
        },
      }),
      BIG_FILES: createMemoryR2(),
      CATALOG: createCatalogD1(),
      DB: createAccountD1(),
      PRIVATE_SCORES: createMemoryR2(),
      APP_ORIGIN: clerk.appOrigin,
      CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
      CLERK_JWT_KEY: clerk.jwtKey,
    };
    const ctx = createExecutionContext();

    const enWork = await worker.fetch(new Request('https://opuslin.uk/works/1458'), env, ctx);
    const zhWork = await worker.fetch(
      new Request('https://opuslin.uk/works/1458', { headers: { 'Accept-Language': 'zh-CN,zh;q=0.9' } }),
      env,
      ctx,
    );
    const enAlbum = await worker.fetch(new Request('https://opuslin.uk/albums/chopin-nocturnes'), env, ctx);

    for (const res of [enWork, zhWork, enAlbum]) {
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toBe('no-cache');
      expect(res.headers.get('cdn-cache-control')).toBe('no-store');
      expect(res.headers.get('vary')).toBe('Accept-Language');
      expect(res.headers.get('last-modified')).toBeNull();
      expect(res.headers.get('etag')).not.toBe('"static-shell-v1"');
      expect(res.headers.get('etag')).toMatch(/^W\/"[0-9a-f]{16}"$/);
    }

    // Distinct ETags across locales and across routes
    const etagEnWork = enWork.headers.get('etag')!;
    const etagZhWork = zhWork.headers.get('etag')!;
    const etagEnAlbum = enAlbum.headers.get('etag')!;
    expect(etagEnWork).not.toBe(etagZhWork);
    expect(etagEnWork).not.toBe(etagEnAlbum);

    // HEAD emits the same ETag as GET on non-D1 routes
    const headWork = await worker.fetch(new Request('https://opuslin.uk/works/1458', { method: 'HEAD' }), env, ctx);
    expect(headWork.status).toBe(200);
    expect(headWork.headers.get('etag')).toBe(etagEnWork);

    // RFC 9110 §9.3.2: HEAD on D1-backed SEO routes skips D1 and omits ETag (never emits a lying fallback ETag)
    env.CATALOG.rawDb
      .prepare('INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)')
      .run('chopin/custom_etude.mid', `${'d'.repeat(64)}.mid`, 16, 16);
    env.CATALOG.rawDb
      .prepare('INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)')
      .run(
        501,
        'custom_chopin_etude',
        'Chopin',
        'chopin/custom_etude.mid',
        JSON.stringify({ title: '练习曲', titleEn: 'Custom Chopin Etude', collection: 'Etudes' }),
      );
    const getEditor = await worker.fetch(new Request('https://opuslin.uk/editor/custom_chopin_etude'), env, ctx);
    expect(getEditor.status).toBe(200);
    const editorEtag = getEditor.headers.get('etag');
    expect(editorEtag).toMatch(/^W\/"[0-9a-f]{16}"$/);
    const headEditor = await worker.fetch(
      new Request('https://opuslin.uk/editor/custom_chopin_etude', { method: 'HEAD' }),
      env,
      ctx,
    );
    expect(headEditor.status).toBe(200);
    expect(headEditor.headers.get('etag')).toBeNull();
    const headPlaylist = await worker.fetch(
      new Request('https://opuslin.uk/playlists/classical-essentials', { method: 'HEAD' }),
      env,
      ctx,
    );
    expect(headPlaylist.status).toBe(200);
    expect(headPlaylist.headers.get('etag')).toBeNull();

    // Conditional If-None-Match (weak & strong forms) returns 304 Not Modified
    const res304 = await worker.fetch(
      new Request('https://opuslin.uk/works/1458', { headers: { 'If-None-Match': etagEnWork.slice(2) } }),
      env,
      ctx,
    );
    expect(res304.status).toBe(304);
    expect(res304.body).toBeNull();
    expect(res304.headers.get('etag')).toBe(etagEnWork);
    expect(res304.headers.get('vary')).toBe('Accept-Language');

    // Private /studio/:shareId must emit private, no-store + CDN-Cache-Control: no-store and NO ETag!
    const sharedStudio = await worker.fetch(
      new Request('https://opuslin.uk/studio/0123456789abcdef0123456789abcdef'),
      env,
      ctx,
    );
    expect(sharedStudio.status).toBe(200);
    expect(sharedStudio.headers.get('cache-control')).toBe('private, no-store');
    expect(sharedStudio.headers.get('cdn-cache-control')).toBe('no-store');
    expect(sharedStudio.headers.get('vary')).toBe('Accept-Language');
    expect(sharedStudio.headers.get('etag')).toBeNull();
    expect(sharedStudio.headers.get('last-modified')).toBeNull();
  });

  it('expires negative null entries in scoreSeoCache after 30s and isolates positive entries from 404 probe floods', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

    const rawDb = createCatalogD1();
    const counting = wrapCountingD1(rawDb);

    // Request before score is published -> negative cache entry
    const missingMeta = await resolveRouteSeo('/editor/newly_published_piece', 'en', counting.db);
    expect(missingMeta.ogType).toBe('website');
    expect(counting.getCount()).toBe(1);

    // Insert the score into D1
    rawDb.rawDb
      .prepare('INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)')
      .run('bach/new.mid', `${'c'.repeat(64)}.mid`, 16, 16);
    rawDb.rawDb
      .prepare('INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)')
      .run(
        999,
        'newly_published_piece',
        'Bach',
        'bach/new.mid',
        JSON.stringify({ title: '新发布前奏曲', titleEn: 'Newly Published Prelude', collection: 'WTC' }),
      );

    // Within 30s negative TTL: served from negative cache (no extra D1 read)
    vi.advanceTimersByTime(10_000);
    const stillCachedMissing = await resolveRouteSeo('/editor/newly_published_piece', 'en', counting.db);
    expect(stillCachedMissing.ogType).toBe('website');
    expect(counting.getCount()).toBe(1);

    // After 30s negative TTL expires: D1 is re-queried and returns full MusicComposition metadata!
    vi.advanceTimersByTime(21_000);
    const publishedMeta = await resolveRouteSeo('/editor/newly_published_piece', 'en', counting.db);
    expect(publishedMeta.ogType).toBe('music.song');
    expect(publishedMeta.title).toContain('Newly Published Prelude');
    expect(counting.getCount()).toBe(2);

    // Flood 300 distinct synthetic 404 probes -> positive entry MUST NOT be evicted!
    for (let i = 0; i < 300; i++) {
      await resolveRouteSeo(`/editor/scanner_probe_${i}`, 'en', counting.db);
    }
    counting.reset();
    const stillHot = await resolveRouteSeo('/editor/newly_published_piece', 'en', counting.db);
    expect(stillHot.ogType).toBe('music.song');
    expect(counting.getCount()).toBe(0);
  });

  it('fixes R2 suffix Range ({ suffix }), If-Range (no "null" bug), 412 without immutable, and clean cache lookup headers', async () => {
    const baseR2 = createMemoryR2();
    const payload = new Uint8Array([10, 11, 12, 13, 14, 15, 16, 17]);
    const stored = (await baseR2.put('ort/test.wasm', payload))!;
    const rev = stored.etag;

    // Wrap R2 so suffix Range: bytes=-N returns real Cloudflare R2's { suffix: N } shape!
    const cloudflareAccurateR2: R2Bucket = {
      ...baseR2,
      async get(key: string, options?: R2GetOptions): Promise<R2ObjectBody | R2Object | null> {
        const res = await baseR2.get(key, options);
        if (!res || !('body' in res)) return res;
        const rangeHeader = options?.range instanceof Headers ? options.range.get('range') : null;
        const suffixMatch = rangeHeader ? /^bytes=-(\d+)$/i.exec(rangeHeader) : null;
        if (suffixMatch) {
          const suffix = Number(suffixMatch[1]);
          return Object.assign(Object.create(Object.getPrototypeOf(res)), res, {
            range: { suffix } as R2Range,
            writeHttpMetadata: res.writeHttpMetadata.bind(res),
          });
        }
        return res;
      },
    } as unknown as R2Bucket;

    const env = {
      ASSETS: createAssetsFetcher({}),
      BIG_FILES: cloudflareAccurateR2,
      CATALOG: createCatalogD1(),
      DB: createAccountD1(),
      PRIVATE_SCORES: createMemoryR2(),
      APP_ORIGIN: 'https://opuslin.uk',
    };
    const ctx = createExecutionContext();

    // 1. P0-5: Suffix Range bytes=-4 returns 206 Partial Content (NOT 200!) with exact Content-Range & Content-Length
    const suffixRes = await worker.fetch(
      new Request(`https://opuslin.uk/ort/test.wasm?rev=${rev}`, { headers: { Range: 'bytes=-4' } }),
      env,
      ctx,
    );
    expect(suffixRes.status).toBe(206);
    expect(suffixRes.headers.get('content-range')).toBe('bytes 4-7/8');
    expect(suffixRes.headers.get('content-length')).toBe('4');
    expect(suffixRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(new Uint8Array(await suffixRes.arrayBuffer())).toEqual(payload.slice(4, 8));

    // Suffix larger than object returns full 206 0-7/8
    const suffixLarge = await worker.fetch(
      new Request(`https://opuslin.uk/ort/test.wasm?rev=${rev}`, { headers: { Range: 'bytes=-100' } }),
      env,
      ctx,
    );
    expect(suffixLarge.status).toBe(206);
    expect(suffixLarge.headers.get('content-range')).toBe('bytes 0-7/8');
    expect(suffixLarge.headers.get('content-length')).toBe('8');
    expect(new Uint8Array(await suffixLarge.arrayBuffer())).toEqual(payload);

    // 2. P1-7: Unversioned If-Range validates against obj.httpEtag (fixes If-Range: "null" bug!)
    const unversionedMatch = await worker.fetch(
      new Request('https://opuslin.uk/ort/test.wasm', {
        headers: { Range: 'bytes=0-3', 'If-Range': `"${rev}"` },
      }),
      env,
      ctx,
    );
    expect(unversionedMatch.status).toBe(206);
    expect(unversionedMatch.headers.get('content-range')).toBe('bytes 0-3/8');
    expect(new Uint8Array(await unversionedMatch.arrayBuffer())).toEqual(payload.slice(0, 4));

    const unversionedMismatch = await worker.fetch(
      new Request('https://opuslin.uk/ort/test.wasm', {
        headers: { Range: 'bytes=0-3', 'If-Range': '"wrong-etag"' },
      }),
      env,
      ctx,
    );
    expect(unversionedMismatch.status).toBe(200);
    expect(unversionedMismatch.headers.get('content-length')).toBe('8');
    expect(new Uint8Array(await unversionedMismatch.arrayBuffer())).toEqual(payload);

    // Weak If-Range validator rejected per RFC 9110 §13.1.5 -> full 200
    const weakIfRange = await worker.fetch(
      new Request(`https://opuslin.uk/ort/test.wasm?rev=${rev}`, {
        headers: { Range: 'bytes=0-3', 'If-Range': `W/"${rev}"` },
      }),
      env,
      ctx,
    );
    expect(weakIfRange.status).toBe(200);
    expect(new Uint8Array(await weakIfRange.arrayBuffer())).toEqual(payload);
    await ctx.flush();

    // Versioned Range + matching If-Range hits caches.default (no forced BYPASS!)
    const cachedRange = await worker.fetch(
      new Request(`https://opuslin.uk/ort/test.wasm?rev=${rev}`, {
        headers: { Range: 'bytes=2-5', 'If-Range': `"${rev}"` },
      }),
      env,
      ctx,
    );
    expect(cachedRange.status).toBe(206);
    expect(cachedRange.headers.get('x-pianora-cache')).toBe('HIT');
    expect(cachedRange.headers.get('content-range')).toBe('bytes 2-5/8');
    expect(new Uint8Array(await cachedRange.arrayBuffer())).toEqual(payload.slice(2, 6));

    // 3. P1-7: caches.default.match lookup strips raw client Cookie/Authorization/Cache-Control/Pragma headers
    let inspectedLookup: Request | null = null;
    const origMatch = caches.default.match.bind(caches.default);
    vi.spyOn(caches.default, 'match').mockImplementation(async (req) => {
      inspectedLookup = req instanceof Request ? req : null;
      return origMatch(req);
    });
    await worker.fetch(
      new Request(`https://opuslin.uk/ort/test.wasm?rev=${rev}`, {
        headers: {
          Cookie: 'session=secret',
          Authorization: 'Bearer topsecret',
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
          Range: 'bytes=0-1',
        },
      }),
      env,
      ctx,
    );
    expect(inspectedLookup).not.toBeNull();
    expect(inspectedLookup!.headers.get('cookie')).toBeNull();
    expect(inspectedLookup!.headers.get('authorization')).toBeNull();
    expect(inspectedLookup!.headers.get('cache-control')).toBeNull();
    expect(inspectedLookup!.headers.get('pragma')).toBeNull();
    expect(inspectedLookup!.headers.get('range')).toBe('bytes=0-1');

    // 4. P1-2: 412 Precondition Failed must NEVER leak immutable or ETag
    const failedPrecond = await worker.fetch(
      new Request(`https://opuslin.uk/ort/test.wasm?rev=${rev}`, {
        headers: { 'If-Match': '"00000000000000000000000000000000"' },
      }),
      env,
      ctx,
    );
    expect(failedPrecond.status).toBe(412);
    expect(failedPrecond.headers.get('cache-control')).toBe('no-store');
    expect(failedPrecond.headers.get('cdn-cache-control')).toBe('no-store');
    expect(failedPrecond.headers.get('cache-control')).not.toContain('immutable');
    expect(failedPrecond.headers.get('etag')).toBeNull();
  });

  it('fixes /recordings/*.mp3 HEAD+Range, 304, strict If-Range, and enforces no-store on all 400/404/405 errors', async () => {
    const mp3Payload = new Uint8Array(Array.from({ length: 20 }, (_, i) => i + 1));
    const env = {
      ASSETS: createAssetsFetcher({
        '/recordings/demo-20.mp3': {
          body: mp3Payload,
          contentType: 'audio/mpeg',
          headers: { etag: '"demo-etag"' },
        },
      }),
      BIG_FILES: createMemoryR2(),
      CATALOG: createCatalogD1(),
      DB: createAccountD1(),
      PRIVATE_SCORES: createMemoryR2(),
      APP_ORIGIN: 'https://opuslin.uk',
    };
    const ctx = createExecutionContext();

    // HEAD + Range -> 206 with exact Content-Range & Content-Length, null body
    const headRange = await worker.fetch(
      new Request('https://opuslin.uk/recordings/demo-20.mp3', {
        method: 'HEAD',
        headers: { Range: 'bytes=2-5' },
      }),
      env,
      ctx,
    );
    expect(headRange.status).toBe(206);
    expect(headRange.headers.get('content-range')).toBe('bytes 2-5/20');
    expect(headRange.headers.get('content-length')).toBe('4');
    expect(headRange.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
    expect(headRange.body).toBeNull();

    // HEAD + out-of-range -> 416 with no-store
    const head416 = await worker.fetch(
      new Request('https://opuslin.uk/recordings/demo-20.mp3', {
        method: 'HEAD',
        headers: { Range: 'bytes=50-60' },
      }),
      env,
      ctx,
    );
    expect(head416.status).toBe(416);
    expect(head416.headers.get('cache-control')).toBe('no-store');

    // If-None-Match -> 304 retaining Cache-Control & Accept-Ranges
    const rec304 = await worker.fetch(
      new Request('https://opuslin.uk/recordings/demo-20.mp3', {
        headers: { 'If-None-Match': '"demo-etag"' },
      }),
      env,
      ctx,
    );
    expect(rec304.status).toBe(304);
    expect(rec304.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
    expect(rec304.headers.get('accept-ranges')).toBe('bytes');

    // Weak If-Range rejected per RFC 9110 §13.1.5 -> full 200
    const weakRec = await worker.fetch(
      new Request('https://opuslin.uk/recordings/demo-20.mp3', {
        headers: { Range: 'bytes=0-3', 'If-Range': 'W/"demo-etag"' },
      }),
      env,
      ctx,
    );
    expect(weakRec.status).toBe(200);
    expect(new Uint8Array(await weakRec.arrayBuffer())).toEqual(mp3Payload);

    // Every 400 / 404 / 405 across Worker & Catalog MUST carry explicit Cache-Control: no-store
    const errorCases: Array<{ req: Request; status: number; allow?: string }> = [
      { req: new Request('https://opuslin.uk/recordings/demo-20.mp3', { method: 'POST' }), status: 405, allow: 'GET, HEAD' },
      { req: new Request('https://opuslin.uk/recordings/missing-20.mp3'), status: 404 },
      { req: new Request('https://opuslin.uk/browse', { method: 'POST' }), status: 405, allow: 'GET, HEAD' },
      { req: new Request('https://opuslin.uk/.env'), status: 404 },
      { req: new Request('https://opuslin.uk/packs/missing.pack'), status: 404 },
      { req: new Request('https://opuslin.uk/ort/missing.wasm', { method: 'POST' }), status: 405, allow: 'GET, HEAD' },
      { req: new Request('https://opuslin.uk/ort/missing.wasm?rev=bad'), status: 400 },
      { req: new Request('https://opuslin.uk/ort/%E0%A4%A.wasm'), status: 400 },
      { req: new Request('https://opuslin.uk/ort/missing.wasm'), status: 404 },
      { req: new Request('https://opuslin.uk/api/catalog/scores?limit=999'), status: 400 },
      { req: new Request('https://opuslin.uk/api/catalog/scores/nonexistent'), status: 404 },
      { req: new Request('https://opuslin.uk/api/catalog/sets', { method: 'POST' }), status: 405, allow: 'GET, HEAD' },
    ];
    for (const { req, status, allow } of errorCases) {
      const res = await worker.fetch(req, env, ctx);
      expect(res.status, `${req.method} ${req.url}`).toBe(status);
      expect(res.headers.get('cache-control'), `${req.method} ${req.url}`).toBe('no-store');
      expect(res.headers.get('cdn-cache-control'), `${req.method} ${req.url}`).toBe('no-store');
      expect(res.headers.get('x-content-type-options'), `${req.method} ${req.url}`).toBe('nosniff');
      if (allow) expect(res.headers.get('allow'), `${req.method} ${req.url}`).toBe(allow);
    }
  });

  it('tightens /api/account/options (GET/HEAD/304/clean Vary) and enforces CDN-Cache-Control: no-store on private/revocable routes', async () => {
    const clerk = await createClerkTokenFactory('clerk.opuslin.test', 'https://opuslin.uk');
    const env = {
      ASSETS: createAssetsFetcher({}),
      BIG_FILES: createMemoryR2(),
      CATALOG: createCatalogD1(),
      DB: createAccountD1(),
      PRIVATE_SCORES: createMemoryR2(),
      APP_ORIGIN: clerk.appOrigin,
      CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
      CLERK_JWT_KEY: clerk.jwtKey,
      PUBLIC_READS: createRateLimiter(50),
    };
    const ctx = createExecutionContext();

    // GET /api/account/options
    const optGet = await accountApi(new Request('https://opuslin.uk/api/account/options'), env);
    expect(optGet.status).toBe(200);
    expect(optGet.headers.get('cache-control')).toBe('public, max-age=60, s-maxage=300, must-revalidate');
    expect(optGet.headers.get('cdn-cache-control')).toBe('public, max-age=300, stale-while-revalidate=600');
    expect(optGet.headers.get('vary')).toBe('Sec-Fetch-Site');
    const etag = optGet.headers.get('etag');
    expect(etag).toMatch(/^W\/"[0-9a-f]{16}"$/);

    // HEAD /api/account/options
    const optHead = await accountApi(new Request('https://opuslin.uk/api/account/options', { method: 'HEAD' }), env);
    expect(optHead.status).toBe(200);
    expect(optHead.headers.get('etag')).toBe(etag);
    expect(optHead.headers.get('cache-control')).toBe('public, max-age=60, s-maxage=300, must-revalidate');
    expect(optHead.body).toBeNull();

    // Conditional 304 on /api/account/options
    const opt304 = await accountApi(
      new Request('https://opuslin.uk/api/account/options', { headers: { 'If-None-Match': etag! } }),
      env,
    );
    expect(opt304.status).toBe(304);
    expect(opt304.headers.get('vary')).toBe('Sec-Fetch-Site');

    // POST /api/account/options -> 405 private, no-store + CDN-Cache-Control: no-store
    const optPost = await accountApi(new Request('https://opuslin.uk/api/account/options', { method: 'POST' }), env);
    expect(optPost.status).toBe(405);
    expect(optPost.headers.get('allow')).toBe('GET, HEAD');
    expect(optPost.headers.get('cache-control')).toBe('private, no-store');
    expect(optPost.headers.get('cdn-cache-control')).toBe('no-store');

    // /api/library -> private, no-store + CDN-Cache-Control: no-store
    const libUnauth = await worker.fetch(new Request('https://opuslin.uk/api/library'), env, ctx);
    expect(libUnauth.status).toBe(401);
    expect(libUnauth.headers.get('cache-control')).toBe('private, no-store');
    expect(libUnauth.headers.get('cdn-cache-control')).toBe('no-store');

    // /p/:shareId -> private, no-store + CDN-Cache-Control: no-store + Vary: Accept-Language
    const shareRes = await worker.fetch(
      new Request(`https://opuslin.uk/p/${'a'.repeat(32)}`, { headers: { 'Accept-Language': 'zh-CN' } }),
      env,
      ctx,
    );
    expect(shareRes.status).toBe(404);
    expect(shareRes.headers.get('cache-control')).toBe('private, no-store');
    expect(shareRes.headers.get('cdn-cache-control')).toBe('no-store');
    expect(shareRes.headers.get('vary')).toBe('Accept-Language');
  });

  it('hardens public/_headers (never caches /sw.js, removes 30d unhashed /grand & /draco, restricts immutable to hashed assets)', () => {
    const raw = readFileSync('public/_headers', 'utf8');
    const blocks = parseHeadersFile(raw);

    // /sw.js must never be cached stale
    const sw = blocks.get('/sw.js');
    expect(sw?.get('cache-control')?.[0]).toBe('no-cache, must-revalidate');
    expect(sw?.get('cdn-cache-control')?.[0]).toBe('no-store');
    expect(sw?.get('x-content-type-options')?.[0]).toBe('nosniff');

    // /manifest.webmanifest
    const manifest = blocks.get('/manifest.webmanifest');
    expect(manifest?.get('cache-control')?.[0]).toContain('no-cache');
    expect(manifest?.get('cdn-cache-control')?.[0]).toBe('no-store');
    expect(manifest?.get('content-type')?.[0]).toContain('application/manifest+json');

    // Unhashed /grand/* and /draco/* tightened (never 30d / immutable)
    const grandCc = blocks.get('/grand/*')?.get('cache-control')?.[0] ?? '';
    const dracoCc = blocks.get('/draco/*')?.get('cache-control')?.[0] ?? '';
    expect(grandCc).not.toContain('2592000');
    expect(grandCc).not.toContain('immutable');
    expect(dracoCc).not.toContain('2592000');
    expect(dracoCc).not.toContain('immutable');
    expect(dracoCc).toContain('max-age=0');

    // immutable MUST ONLY appear on content-hashed /assets/*, /packs/*.pack, /performance-packs/*.pack
    const immutablePaths: string[] = [];
    for (const [pattern, hdrs] of blocks) {
      const cc = (hdrs.get('cache-control') ?? []).join(', ');
      if (cc.includes('immutable')) immutablePaths.push(pattern);
    }
    expect(immutablePaths.sort()).toEqual(['/assets/*', '/packs/*.pack', '/performance-packs/*.pack']);

    // Explicit rules present for all public static classes
    for (const required of [
      '/',
      '/listen/*',
      '/help/*',
      '/licenses/*',
      '/notices/*',
      '/packs/manifest.json',
      '/audio/*',
      '/irs/*',
      '/spessa/*',
      '/icons/*',
      '/social/*',
      '/robots.txt',
      '/sitemap.xml',
      '/sitemaps/*',
    ]) {
      expect(blocks.has(required), `missing rule for ${required}`).toBe(true);
      expect(blocks.get(required)?.get('cache-control')?.[0], `missing Cache-Control for ${required}`).toBeTruthy();
    }
    expect(blocks.get('/social/*')?.get('cross-origin-resource-policy')?.[0]).toBe('cross-origin');

    // Compatible with scripts/early-hints.ts injection on / and /listen/*
    const withHints = injectEarlyHintsHeaders(raw, ['</assets/index-abc.js>; rel=preload; as=script; crossorigin']);
    expect(withHints).toMatch(/^\/\r?\n  Link: <\/assets\/index-abc\.js>/m);
    expect(withHints).toMatch(/^\/listen\/\*\r?\n  Link: <\/assets\/index-abc\.js>/m);
  });

  it('canonicalizes ?lang= cache keys and keeps locale-projected editorial responses well under isolate cache limits', async () => {
    const rawDb = createCatalogD1();
    const r2 = createMemoryR2();
    const ctx = createExecutionContext();
    const counting = wrapCountingD1(rawDb);
    const env = { CATALOG: counting.db, BIG_FILES: r2 };

    // 1. GET /api/catalog/playlists?lang=en fits comfortably inside the 512 KiB isolate cache entry limit (<150 KB)
    const enResp = await catalogApi(new Request('https://opuslin.uk/api/catalog/playlists?lang=en'), env, ctx);
    expect(enResp.status).toBe(200);
    const enBody = await enResp.text();
    expect(Buffer.byteLength(enBody, 'utf8')).toBeLessThan(80_000);
    expect(enBody.length * 2).toBeLessThan(150_000);

    // 2. Equivalent parameter order, duplicate ?lang=, and alternate hostnames share the same isolate cache key
    clearWorkerCache();
    counting.reset();
    const featEn = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?lang=en&featured=1'),
      env,
      ctx,
    );
    expect(featEn.status).toBe(200);
    expect(counting.getCount()).toBeGreaterThan(0);

    clearWorkerCache();
    counting.reset();
    for (const aliasUrl of [
      'https://opuslin.uk/api/catalog/playlists?featured=1&lang=en',
      'https://m.opuslin.uk/api/catalog/playlists?lang=en&lang=ja&featured=1&utm_source=test',
      'https://origin.opuslin.uk/api/catalog/playlists?featured=1&lang=%20en%20',
    ]) {
      const hit = await catalogApi(new Request(aliasUrl), env, ctx);
      expect(hit.status, aliasUrl).toBe(200);
    }
    expect(counting.getCount()).toBe(0);

    // 3. Different valid ?lang= values produce distinct cached payloads and ETags
    const zhResp = await catalogApi(new Request('https://opuslin.uk/api/catalog/playlists?lang=zh-CN'), env, ctx);
    expect(zhResp.status).toBe(200);
    expect(zhResp.headers.get('etag')).not.toBe(enResp.headers.get('etag'));

    // 4. Unsupported ?lang= returns 400 with no-store and is never cached
    const badLang = await catalogApi(new Request('https://opuslin.uk/api/catalog/playlists?lang=xx'), env, ctx);
    expect(badLang.status).toBe(400);
    expect(badLang.headers.get('cache-control')).toBe('no-store');
    expect(badLang.headers.get('cdn-cache-control')).toBe('no-store');

    await ctx.flush();
  });
});
