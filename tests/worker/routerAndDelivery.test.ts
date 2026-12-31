import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import worker from '../../worker/index';
import {
  createAccountD1,
  createAssetsFetcher,
  createCatalogD1,
  createClerkTokenFactory,
  createExecutionContext,
  createMemoryR2,
  createRateLimiter,
} from '../helpers/cloudflare';

describe('worker/index (routing, security headers, range streaming & R2 caching)', () => {
  async function makeEnv() {
    const clerk = await createClerkTokenFactory('clerk.opuslin.test', 'https://opuslin.uk');
    const bigFiles = createMemoryR2();
    const mp3Payload = new Uint8Array(Array.from({ length: 20 }, (_, i) => i + 10));
    const indexHtml = readFileSync('index.html', 'utf8');
    const assets = createAssetsFetcher({
      '/': { body: indexHtml, contentType: 'text/html' },
      '/listen/': {
        body: '<!doctype html><link rel="canonical" href="https://opuslin.uk/listen/"><body>Picks</body>',
        contentType: 'text/html',
      },
      '/recordings/demo-20.mp3': {
        body: mp3Payload,
        contentType: 'audio/mpeg',
        headers: { etag: '"demo-etag"' },
      },
    });
    const publicReads = createRateLimiter(10);
    const largeFiles = createRateLimiter(10);
    const packReads = createRateLimiter(10);
    return {
      env: {
        ASSETS: assets,
        BIG_FILES: bigFiles,
        CATALOG: createCatalogD1(),
        DB: createAccountD1(),
        PRIVATE_SCORES: createMemoryR2(),
        APP_ORIGIN: clerk.appOrigin,
        CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
        CLERK_JWT_KEY: clerk.jwtKey,
        PUBLIC_READS: publicReads,
        LARGE_FILES: largeFiles,
        PACK_READS: packReads,
      },
      bigFiles,
      mp3Payload,
      publicReads,
    };
  }

  it('serves SPA routes with strict security headers, rewrites /picks canonical, and hardens shared /studio/:id', async () => {
    const { env } = await makeEnv();
    const ctx = createExecutionContext();

    const home = await worker.fetch(
      new Request('https://opuslin.uk/browse/genre/nocturne'),
      env,
      ctx,
    );
    expect(home.status).toBe(200);
    expect(home.headers.get('Strict-Transport-Security')).toContain('max-age=31536000');
    expect(home.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(home.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(home.headers.get('Content-Security-Policy')).toContain("object-src 'none'");
    expect(home.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(home.headers.get('Cache-Control')).toBe('no-cache');

    // /picks serves /listen/ shell with canonical rewritten to /picks
    const picks = await worker.fetch(new Request('https://opuslin.uk/picks'), env, ctx);
    expect(picks.status).toBe(200);
    expect(await picks.text()).toContain('https://opuslin.uk/picks');

    // Shared studio route prevents referrer leaks and search indexing
    const sharedStudio = await worker.fetch(
      new Request('https://opuslin.uk/studio/0123456789abcdef0123456789abcdef'),
      env,
      ctx,
    );
    expect(sharedStudio.status).toBe(200);
    expect(sharedStudio.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(sharedStudio.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(sharedStudio.headers.get('Cache-Control')).toBe('private, no-store');

    // Non-GET/HEAD on app routes -> 405
    const postApp = await worker.fetch(
      new Request('https://opuslin.uk/editor', { method: 'POST' }),
      env,
      ctx,
    );
    expect(postApp.status).toBe(405);
  });

  it('injects route-specific SEO meta tags, canonicals, JSON-LD, localization, and X-Robots-Tag at the edge', async () => {
    const { env } = await makeEnv();
    const ctx = createExecutionContext();

    // Playable work (/works/1458 -> Moonlight Sonata)
    const workEn = await worker.fetch(new Request('https://opuslin.uk/works/1458'), env, ctx);
    expect(workEn.status).toBe(200);
    expect(workEn.headers.get('Vary')).toBe('Accept-Language');
    expect(workEn.headers.get('X-Robots-Tag')).toBeNull();
    const workEnHtml = await workEn.text();
    expect(workEnHtml).toContain('<link rel="canonical" href="https://opuslin.uk/works/1458" />');
    expect(workEnHtml).toContain('Piano Sonata No.14');
    expect(workEnHtml).toContain('Beethoven');
    const workLd = workEnHtml.match(
      /<script type="application\/ld\+json" id="opuslin-ld-json">([\s\S]*?)<\/script>/,
    );
    expect(workLd).toBeTruthy();
    const workGraph = JSON.parse(workLd![1])['@graph'];
    expect(workGraph.some((n: { '@type': string }) => n['@type'] === 'MusicComposition')).toBe(
      true,
    );

    // Localized Chinese crawler / WeChat unfurler gets Chinese title + canonical preserved
    const workZh = await worker.fetch(
      new Request('https://opuslin.uk/works/1458', {
        headers: { 'Accept-Language': 'zh-CN,zh;q=0.9' },
      }),
      env,
      ctx,
    );
    const workZhHtml = await workZh.text();
    expect(workZhHtml).toContain('<html lang="zh-CN"');
    expect(workZhHtml).toContain('月光奏鸣曲');
    expect(workZhHtml).toContain('贝多芬');
    expect(workZhHtml).toContain('<link rel="canonical" href="https://opuslin.uk/works/1458" />');

    // Unplayable stub work gets self-canonical + noindex, follow
    const stubWork = await worker.fetch(new Request('https://opuslin.uk/works/99999999'), env, ctx);
    expect(stubWork.status).toBe(200);
    expect(stubWork.headers.get('X-Robots-Tag')).toBe('noindex, follow');
    const stubHtml = await stubWork.text();
    expect(stubHtml).toContain('<link rel="canonical" href="https://opuslin.uk/works/99999999" />');
    expect(stubHtml).toContain('<meta name="robots" content="noindex, follow" />');

    // Album cycle (/albums/chopin-nocturnes)
    const cycleRes = await worker.fetch(
      new Request('https://opuslin.uk/albums/chopin-nocturnes'),
      env,
      ctx,
    );
    const cycleHtml = await cycleRes.text();
    expect(cycleHtml).toContain(
      '<link rel="canonical" href="https://opuslin.uk/albums/chopin-nocturnes" />',
    );
    expect(cycleHtml).toContain('21 Nocturnes');
    expect(cycleHtml).toContain('<meta property="og:type" content="music.album" />');
    expect(cycleHtml).toContain('"MusicAlbum"');

    // Composer (/composers/C.%20P.%20E.%20Bach)
    const compRes = await worker.fetch(
      new Request('https://opuslin.uk/composers/C.%20P.%20E.%20Bach'),
      env,
      ctx,
    );
    const compHtml = await compRes.text();
    expect(compHtml).toContain(
      '<link rel="canonical" href="https://opuslin.uk/composers/C.%20P.%20E.%20Bach" />',
    );
    expect(compHtml).toContain('Carl Philipp Emanuel Bach');
    expect(compHtml).toContain('"ProfilePage"');

    // Playlist (/playlists/classical-essentials)
    const plRes = await worker.fetch(
      new Request('https://opuslin.uk/playlists/classical-essentials'),
      env,
      ctx,
    );
    const plHtml = await plRes.text();
    expect(plHtml).toContain(
      '<link rel="canonical" href="https://opuslin.uk/playlists/classical-essentials" />',
    );
    expect(plHtml).toContain('<meta property="og:type" content="music.playlist" />');
    expect(plHtml).toContain('"MusicPlaylist"');

    // Featured editor route (/editor/bach_wtc1_prelude1)
    const edRes = await worker.fetch(
      new Request('https://opuslin.uk/editor/bach_wtc1_prelude1'),
      env,
      ctx,
    );
    const edHtml = await edRes.text();
    expect(edHtml).toContain(
      '<link rel="canonical" href="https://opuslin.uk/editor/bach_wtc1_prelude1" />',
    );
    expect(edHtml).toContain('Prelude in C Major');
    expect(edHtml).toContain('/social/bach_wtc1_prelude1.jpg');

    // Utility / personal routes emit noindex
    for (const noindexPath of [
      '/records',
      '/profile',
      '/studio',
      '/stand/score/bach_wtc1_prelude1',
      '/key/chopin_op9_2/-2',
    ]) {
      const res = await worker.fetch(new Request(`https://opuslin.uk${noindexPath}`), env, ctx);
      expect(res.status, noindexPath).toBe(200);
      expect(res.headers.get('X-Robots-Tag'), noindexPath).toBe('noindex');
      const html = await res.text();
      expect(html, noindexPath).toContain('<meta name="robots" content="noindex" />');
    }

    // Internal curation era /browse/period/unknown gets noindex, follow
    const unknownEra = await worker.fetch(
      new Request('https://opuslin.uk/browse/period/unknown'),
      env,
      ctx,
    );
    expect(unknownEra.headers.get('X-Robots-Tag')).toBe('noindex, follow');
    expect(await unknownEra.text()).toContain('<meta name="robots" content="noindex, follow" />');
  });

  it('returns 404 without caching for missing /assets/* and rejects scanner probes before consuming rate-limit quota', async () => {
    const { env, publicReads } = await makeEnv();
    const ctx = createExecutionContext();

    const missingChunk = await worker.fetch(
      new Request('https://opuslin.uk/assets/chunk-deadbeef.js'),
      env,
      ctx,
    );
    expect(missingChunk.status).toBe(404);
    expect(missingChunk.headers.get('Cache-Control')).toBe('no-store');

    const probe = await worker.fetch(new Request('https://opuslin.uk/.env'), env, ctx);
    expect(probe.status).toBe(404);
    expect(publicReads.calls).toHaveLength(0);
  });

  it('streams /recordings/*.mp3 with accurate 206 byte-range slicing and 416 guards', async () => {
    const { env, mp3Payload } = await makeEnv();
    const ctx = createExecutionContext();

    const sliceResp = await worker.fetch(
      new Request('https://opuslin.uk/recordings/demo-20.mp3', { headers: { Range: 'bytes=5-9' } }),
      env,
      ctx,
    );
    expect(sliceResp.status).toBe(206);
    expect(sliceResp.headers.get('Content-Range')).toBe('bytes 5-9/20');
    expect(sliceResp.headers.get('Content-Length')).toBe('5');
    const bytes = new Uint8Array(await sliceResp.arrayBuffer());
    expect(bytes).toEqual(mp3Payload.slice(5, 10));
    await ctx.flush();

    // Unsatisfiable range -> 416
    const oob = await worker.fetch(
      new Request('https://opuslin.uk/recordings/demo-20.mp3', {
        headers: { Range: 'bytes=50-60' },
      }),
      env,
      ctx,
    );
    expect(oob.status).toBe(416);
    expect(oob.headers.get('content-range')).toBe('bytes */20');
  });

  it('serves R2 large binaries with immutable ?rev= caching (MISS -> HIT), revision validation, and PAUSE_SHARING', async () => {
    const { env, bigFiles } = await makeEnv();
    const ctx = createExecutionContext();

    const wasmBytes = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
    const stored = (await bigFiles.put('ort/runtime.wasm', wasmBytes))!;
    const rev = stored.etag;

    // Malformed rev -> 400
    expect(
      (
        await worker.fetch(
          new Request('https://opuslin.uk/ort/runtime.wasm?rev=not-valid'),
          env,
          ctx,
        )
      ).status,
    ).toBe(400);

    // Mismatched rev -> 404 no-store
    const wrongRev = await worker.fetch(
      new Request(`https://opuslin.uk/ort/runtime.wasm?rev=${'0'.repeat(32)}`),
      env,
      ctx,
    );
    expect(wrongRev.status).toBe(404);
    expect(wrongRev.headers.get('cache-control')).toBe('no-store');

    // First fetch -> MISS + streams and fills edge cache
    const miss = await worker.fetch(
      new Request(`https://opuslin.uk/ort/runtime.wasm?rev=${rev}`),
      env,
      ctx,
    );
    expect(miss.status).toBe(200);
    expect(miss.headers.get('x-pianora-cache')).toBe('MISS');
    expect(miss.headers.get('content-type')).toBe('application/wasm');
    expect(miss.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );
    expect(new Uint8Array(await miss.arrayBuffer())).toEqual(wasmBytes);
    await ctx.flush();

    // Second fetch -> HIT from caches.default
    const hit = await worker.fetch(
      new Request(`https://opuslin.uk/ort/runtime.wasm?rev=${rev}`),
      env,
      ctx,
    );
    expect(hit.status).toBe(200);
    expect(hit.headers.get('x-pianora-cache')).toBe('HIT');
    expect(new Uint8Array(await hit.arrayBuffer())).toEqual(wasmBytes);

    // PAUSE_SHARING=1 short-circuits /p/* with 503
    const paused = await worker.fetch(
      new Request('https://opuslin.uk/p/0123456789abcdef0123456789abcdef'),
      { ...env, PAUSE_SHARING: '1' },
      ctx,
    );
    expect(paused.status).toBe(503);
  });

  it('rate-limits D1-backed SPA SEO routes, skips D1 on HEAD, and caches playlist D1 lookups', async () => {
    const { env } = await makeEnv();
    const ctx = createExecutionContext();

    function createCountingCatalogD1() {
      const inner = createCatalogD1();
      let queries = 0;
      const db: D1Database = {
        prepare(query: string) {
          queries += 1;
          return inner.prepare(query);
        },
        batch: inner.batch.bind(inner),
        exec: inner.exec.bind(inner),
        dump: inner.dump.bind(inner),
        withSession: inner.withSession.bind(inner),
      };
      return { db, getCount: () => queries };
    }

    const LIMIT = 5;
    const REQUESTS = 10;

    // 1. GET /playlists/<id>: enforces PUBLIC_READS (429 after LIMIT) and caches valid playlist D1 lookups
    {
      const counting = createCountingCatalogD1();
      const testEnv = { ...env, CATALOG: counting.db, PUBLIC_READS: createRateLimiter(LIMIT) };
      let ok = 0;
      let blocked429 = 0;
      for (let i = 0; i < REQUESTS; i++) {
        const res = await worker.fetch(
          new Request('https://opuslin.uk/playlists/classical-essentials', {
            method: 'GET',
            headers: { 'CF-Connecting-IP': '203.0.113.42', 'Accept-Language': 'en-US' },
          }),
          testEnv,
          ctx,
        );
        if (res.status === 200) ok += 1;
        else if (res.status === 429) blocked429 += 1;
      }
      expect(ok).toBe(LIMIT);
      expect(blocked429).toBe(REQUESTS - LIMIT);
      // 1 seeded check + 3 detail queries on first miss, then cached for subsequent hits
      expect(counting.getCount()).toBe(4);

      // Non-D1 SPA routes remain accessible for the same IP
      const staticSpa = await worker.fetch(
        new Request('https://opuslin.uk/works/1458', {
          headers: { 'CF-Connecting-IP': '203.0.113.42', 'Accept-Language': 'en-US' },
        }),
        testEnv,
        ctx,
      );
      expect(staticSpa.status).toBe(200);
    }

    // 2. GET /editor/<synthetic-id>: enforces PUBLIC_READS and bounds D1 queries to LIMIT
    {
      const counting = createCountingCatalogD1();
      const testEnv = { ...env, CATALOG: counting.db, PUBLIC_READS: createRateLimiter(LIMIT) };
      let ok = 0;
      let blocked429 = 0;
      for (let i = 0; i < REQUESTS; i++) {
        const res = await worker.fetch(
          new Request(`https://opuslin.uk/editor/probe-${i}`, {
            method: 'GET',
            headers: { 'CF-Connecting-IP': '203.0.113.43', 'Accept-Language': 'en-US' },
          }),
          testEnv,
          ctx,
        );
        if (res.status === 200) ok += 1;
        else if (res.status === 429) blocked429 += 1;
      }
      expect(ok).toBe(LIMIT);
      expect(blocked429).toBe(REQUESTS - LIMIT);
      expect(counting.getCount()).toBeLessThanOrEqual(LIMIT);
    }

    // 3. HEAD /playlists/<id> and HEAD /editor/<id>: 0 D1 queries, consistent X-Robots-Tag, and rate-limited
    for (const path of ['/playlists/classical-essentials', '/editor/probe-0']) {
      const counting = createCountingCatalogD1();
      const testEnv = { ...env, CATALOG: counting.db, PUBLIC_READS: createRateLimiter(LIMIT) };
      let ok = 0;
      let blocked429 = 0;
      for (let i = 0; i < REQUESTS; i++) {
        const res = await worker.fetch(
          new Request(`https://opuslin.uk${path}`, {
            method: 'HEAD',
            headers: { 'CF-Connecting-IP': '203.0.113.44', 'Accept-Language': 'en-US' },
          }),
          testEnv,
          ctx,
        );
        if (res.status === 200) {
          ok += 1;
          expect(res.headers.get('X-Robots-Tag')).toBeNull();
          expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
        } else if (res.status === 429) {
          blocked429 += 1;
        }
      }
      expect(ok, path).toBe(LIMIT);
      expect(blocked429, path).toBe(REQUESTS - LIMIT);
      expect(counting.getCount(), path).toBe(0);
    }

    // Unknown playlist on HEAD still emits X-Robots-Tag: noindex, follow without touching D1
    {
      const counting = createCountingCatalogD1();
      const testEnv = { ...env, CATALOG: counting.db, PUBLIC_READS: createRateLimiter(LIMIT) };
      const missingHead = await worker.fetch(
        new Request('https://opuslin.uk/playlists/nonexistent-playlist', {
          method: 'HEAD',
          headers: { 'CF-Connecting-IP': '203.0.113.45', 'Accept-Language': 'en-US' },
        }),
        testEnv,
        ctx,
      );
      expect(missingHead.status).toBe(200);
      expect(missingHead.headers.get('X-Robots-Tag')).toBe('noindex, follow');
      expect(counting.getCount()).toBe(0);
    }
  });
});
