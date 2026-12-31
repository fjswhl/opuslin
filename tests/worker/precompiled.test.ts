import { brotliCompressSync, brotliDecompressSync, gunzipSync, gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PRECOMPILED_OBJECT_PREFIX,
  PRECOMPILED_PLAYBACK_VERSION,
  PRECOMPILED_ROUTE_PREFIX,
  PRECOMPILED_SHEET_VERSION,
  PRECOMPILED_XML_SHEET_VERSION,
  parseCatalogFileUrl,
  parsePrecompiledArtifactPath,
  precompiledPlaybackKey,
  precompiledPlaybackUrl,
  precompiledSheetKey,
  precompiledSheetUrl,
  precompiledXmlSheetKey,
  precompiledXmlSheetUrl,
} from '../../catalog/precompiled.mjs';
import { catalogApi } from '../../worker/catalog';
import worker from '../../worker/index';
import { publicLimit } from '../../worker/limits';
import {
  createAccountD1,
  createAssetsFetcher,
  createCatalogD1,
  createExecutionContext,
  createMemoryR2,
  createRateLimiter,
} from '../helpers/cloudflare';
import { clearWorkerCache } from '../setup/worker';

const HASH_A = 'a'.repeat(64);
const HASH_B = '0123456789abcdef'.repeat(4);

describe('catalog/precompiled helpers', () => {
  it('exposes canonical constants and builds keys/URLs for sheets and playback', () => {
    expect(PRECOMPILED_SHEET_VERSION).toBe('s1');
    expect(PRECOMPILED_XML_SHEET_VERSION).toBe('s2');
    expect(PRECOMPILED_PLAYBACK_VERSION).toBe('p1');
    expect(PRECOMPILED_ROUTE_PREFIX).toBe('/api/catalog/precompiled/');
    expect(PRECOMPILED_OBJECT_PREFIX).toBe('catalog/precompiled/');

    expect(precompiledSheetKey(HASH_A, 'wide')).toBe(`catalog/precompiled/s1/${HASH_A}.wide.bin`);
    expect(precompiledSheetKey(HASH_A, 'compact')).toBe(
      `catalog/precompiled/s1/${HASH_A}.compact.bin`,
    );
    expect(precompiledSheetKey(HASH_A, 'wide', 's3')).toBe(
      `catalog/precompiled/s3/${HASH_A}.wide.bin`,
    );

    expect(precompiledXmlSheetKey(HASH_A, 'wide')).toBe(`catalog/precompiled/s2/${HASH_A}.wide.br`);
    expect(precompiledXmlSheetKey(HASH_A, 'compact')).toBe(
      `catalog/precompiled/s2/${HASH_A}.compact.br`,
    );
    expect(precompiledXmlSheetKey(HASH_A, 'compact', 's4')).toBe(
      `catalog/precompiled/s4/${HASH_A}.compact.br`,
    );

    expect(precompiledPlaybackKey(HASH_A)).toBe(`catalog/precompiled/p1/${HASH_A}.playback.bin`);
    expect(precompiledPlaybackKey(HASH_A, 'p2')).toBe(
      `catalog/precompiled/p2/${HASH_A}.playback.bin`,
    );

    expect(precompiledSheetUrl(HASH_B, 'wide')).toBe(
      `/api/catalog/precompiled/s1/${HASH_B}.wide.bin`,
    );
    expect(precompiledSheetUrl(HASH_B, 'compact', 's3')).toBe(
      `/api/catalog/precompiled/s3/${HASH_B}.compact.bin`,
    );

    expect(precompiledXmlSheetUrl(HASH_B, 'wide')).toBe(
      `/api/catalog/precompiled/s2/${HASH_B}.wide.br`,
    );
    expect(precompiledXmlSheetUrl(HASH_B, 'compact', 's4')).toBe(
      `/api/catalog/precompiled/s4/${HASH_B}.compact.br`,
    );

    expect(precompiledPlaybackUrl(HASH_B)).toBe(
      `/api/catalog/precompiled/p1/${HASH_B}.playback.bin`,
    );
    expect(precompiledPlaybackUrl(HASH_B, 'p2')).toBe(
      `/api/catalog/precompiled/p2/${HASH_B}.playback.bin`,
    );
  });

  it('parses valid catalog score URLs and rejects unsupported extensions or malformed paths', () => {
    expect(parseCatalogFileUrl(`/api/catalog/files/${HASH_A}.ly`)).toEqual({
      hash: HASH_A,
      ext: 'ly',
      file: `${HASH_A}.ly`,
      format: 'ly',
    });
    expect(parseCatalogFileUrl(`/api/catalog/files/${HASH_B}.xml`)).toEqual({
      hash: HASH_B,
      ext: 'xml',
      file: `${HASH_B}.xml`,
      format: 'xml',
    });
    expect(parseCatalogFileUrl(`/api/catalog/files/${HASH_B}.mxl`)).toEqual({
      hash: HASH_B,
      ext: 'mxl',
      file: `${HASH_B}.mxl`,
      format: 'xml',
    });
    expect(parseCatalogFileUrl(`/api/catalog/files/${HASH_B}.musicxml`)).toEqual({
      hash: HASH_B,
      ext: 'musicxml',
      file: `${HASH_B}.musicxml`,
      format: 'xml',
    });

    for (const invalid of [
      null,
      undefined,
      '',
      `/api/catalog/files/${HASH_A}.mid`,
      `/api/catalog/files/${HASH_A}.pdf`,
      `/api/catalog/files/${HASH_A.toUpperCase()}.ly`,
      `/api/catalog/files/${'a'.repeat(63)}.ly`,
      `/api/catalog/files/${'a'.repeat(65)}.ly`,
      `/api/catalog/files/${HASH_A}.ly?v=1`,
      `https://opuslin.uk/api/catalog/files/${HASH_A}.ly`,
      `/presets/${HASH_A}.ly`,
      `/api/catalog/files/../${HASH_A}.ly`,
    ]) {
      expect(parseCatalogFileUrl(invalid), String(invalid)).toBeNull();
    }
  });

  it('parses precompiled artifact suffixes strictly', () => {
    expect(parsePrecompiledArtifactPath(`s1/${HASH_A}.wide.bin`)).toEqual({
      version: 's1',
      hash: HASH_A,
      kind: 'wide',
      ext: 'bin',
      key: `catalog/precompiled/s1/${HASH_A}.wide.bin`,
      etag: `"s1-${HASH_A}-wide"`,
    });
    expect(parsePrecompiledArtifactPath(`s2/${HASH_A}.compact.br`)).toEqual({
      version: 's2',
      hash: HASH_A,
      kind: 'compact',
      ext: 'br',
      key: `catalog/precompiled/s2/${HASH_A}.compact.br`,
      etag: `"s2-${HASH_A}-compact-br"`,
    });
    expect(parsePrecompiledArtifactPath(`v1234567/${HASH_B}.playback.bin`)).toEqual({
      version: 'v1234567',
      hash: HASH_B,
      kind: 'playback',
      ext: 'bin',
      key: `catalog/precompiled/v1234567/${HASH_B}.playback.bin`,
      etag: `"v1234567-${HASH_B}-playback"`,
    });
    expect(parsePrecompiledArtifactPath(`p1/${HASH_B}.playback.br`)).toBeNull();
    expect(parsePrecompiledArtifactPath(`1s/${HASH_A}.wide.bin`)).toBeNull();
    expect(parsePrecompiledArtifactPath(`v12345678/${HASH_A}.wide.bin`)).toBeNull();
    expect(parsePrecompiledArtifactPath(`s1/${HASH_A}.other.bin`)).toBeNull();
    expect(parsePrecompiledArtifactPath(`s2/${HASH_A}.wide.gz`)).toBeNull();
  });
});

describe('worker/catalog precompiled artifacts (/api/catalog/precompiled/*)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('serves GET and HEAD for wide, compact, and playback packs with exact immutable headers and raw gzipped bytes', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();

    const wideJson = JSON.stringify({
      v: 's1',
      hash: HASH_A,
      kind: 'wide',
      format: 'ly',
      pages: ['<svg data-row-ink="1"></svg>'],
    });
    const compactJson = JSON.stringify({
      v: 's1',
      hash: HASH_A,
      kind: 'compact',
      format: 'xml',
      pages: ['<svg></svg>'],
      layout: { pages: [{}], rows: [{}], measures: [{}] },
    });
    const playbackJson = JSON.stringify({
      v: 'p1',
      hash: HASH_A,
      midiBase64: 'TVRoZA==',
      expressionText: 'e',
      ornamentText: '',
      rawAnnotations: [],
      writtenChords: [],
    });

    const wideBytes = gzipSync(Buffer.from(wideJson, 'utf8'));
    const compactBytes = gzipSync(Buffer.from(compactJson, 'utf8'));
    const playbackBytes = gzipSync(Buffer.from(playbackJson, 'utf8'));

    await r2.put(precompiledSheetKey(HASH_A, 'wide'), wideBytes);
    await r2.put(precompiledSheetKey(HASH_A, 'compact'), compactBytes);
    await r2.put(precompiledPlaybackKey(HASH_A), playbackBytes);

    const cases = [
      {
        url: precompiledSheetUrl(HASH_A, 'wide'),
        expectedEtag: `"s1-${HASH_A}-wide"`,
        expectedBytes: wideBytes,
        expectedJson: wideJson,
      },
      {
        url: precompiledSheetUrl(HASH_A, 'compact'),
        expectedEtag: `"s1-${HASH_A}-compact"`,
        expectedBytes: compactBytes,
        expectedJson: compactJson,
      },
      {
        url: precompiledPlaybackUrl(HASH_A),
        expectedEtag: `"p1-${HASH_A}-playback"`,
        expectedBytes: playbackBytes,
        expectedJson: playbackJson,
      },
    ];

    for (const c of cases) {
      const res = await catalogApi(new Request(`https://opuslin.uk${c.url}`), env, ctx);
      expect(res.status, c.url).toBe(200);
      expect(res.headers.get('content-type')).toBe('application/octet-stream');
      expect(res.headers.get('content-length')).toBe(String(c.expectedBytes.byteLength));
      expect(res.headers.get('content-encoding')).toBeNull();
      expect(res.headers.get('cache-control')).toBe(
        'public, max-age=31536000, immutable, no-transform',
      );
      expect(res.headers.get('content-security-policy')).toBe("sandbox; default-src 'none'");
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('cross-origin-resource-policy')).toBe('same-origin');
      expect(res.headers.get('etag')).toBe(c.expectedEtag);

      const received = Buffer.from(await res.arrayBuffer());
      expect(received.equals(c.expectedBytes)).toBe(true);
      expect(gunzipSync(received).toString('utf8')).toBe(c.expectedJson);
    }

    await ctx.flush();

    // HEAD on warm cache returns null body with matching metadata headers
    const headWarm = await catalogApi(
      new Request(`https://opuslin.uk${precompiledSheetUrl(HASH_A, 'wide')}`, { method: 'HEAD' }),
      env,
      ctx,
    );
    expect(headWarm.status).toBe(200);
    expect(headWarm.body).toBeNull();
    expect(headWarm.headers.get('content-type')).toBe('application/octet-stream');
    expect(headWarm.headers.get('content-length')).toBe(String(wideBytes.byteLength));
    expect(headWarm.headers.get('etag')).toBe(`"s1-${HASH_A}-wide"`);
    expect(headWarm.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );

    // Cold HEAD populates edge cache cleanly so subsequent GET serves full payload without hitting R2 again
    clearWorkerCache();
    const getSpy = vi.spyOn(r2, 'get');
    const headCold = await catalogApi(
      new Request(`https://opuslin.uk${precompiledSheetUrl(HASH_A, 'wide')}`, { method: 'HEAD' }),
      env,
      ctx,
    );
    expect(headCold.status).toBe(200);
    expect(headCold.body).toBeNull();
    expect(headCold.headers.get('content-length')).toBe(String(wideBytes.byteLength));
    await ctx.flush();
    expect(getSpy).toHaveBeenCalledTimes(1);

    const getAfterHead = await catalogApi(
      new Request(`https://opuslin.uk${precompiledSheetUrl(HASH_A, 'wide')}`),
      env,
      ctx,
    );
    expect(getAfterHead.status).toBe(200);
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(Buffer.from(await getAfterHead.arrayBuffer()).equals(wideBytes)).toBe(true);

    // Non-GET/HEAD methods return 405 with no-store
    const postRes = await catalogApi(
      new Request(`https://opuslin.uk${precompiledSheetUrl(HASH_A, 'wide')}`, { method: 'POST' }),
      env,
      ctx,
    );
    expect(postRes.status).toBe(405);
    expect(postRes.headers.get('allow')).toBe('GET, HEAD');
    expect(postRes.headers.get('cache-control')).toBe('no-store');
  });

  it('rejects invalid precompiled paths with 404 no-store without touching R2', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    const getSpy = vi.spyOn(r2, 'get');
    const headSpy = vi.spyOn(r2, 'head');
    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();

    const invalidPaths = [
      '/api/catalog/precompiled',
      '/api/catalog/precompiled/',
      `/api/catalog/precompiled/S1/${HASH_A}.wide.bin`,
      `/api/catalog/precompiled/1s/${HASH_A}.wide.bin`,
      `/api/catalog/precompiled/s-1/${HASH_A}.wide.bin`,
      `/api/catalog/precompiled/v12345678/${HASH_A}.wide.bin`,
      `/api/catalog/precompiled/s1/${HASH_A.toUpperCase()}.wide.bin`,
      `/api/catalog/precompiled/s1/${'a'.repeat(63)}.wide.bin`,
      `/api/catalog/precompiled/s1/${'a'.repeat(65)}.wide.bin`,
      `/api/catalog/precompiled/s1/${'g'.repeat(64)}.wide.bin`,
      `/api/catalog/precompiled/s1/${HASH_A}.midi.bin`,
      `/api/catalog/precompiled/s1/${HASH_A}.wide.json`,
      `/api/catalog/precompiled/s1/${HASH_A}.wide.bin/extra`,
      `/api/catalog/precompiled/../v1/${HASH_A}.wide.bin`,
      `/api/catalog/precompiled/s1%2f${HASH_A}.wide.bin`,
    ];

    for (const path of invalidPaths) {
      const res = await catalogApi(
        new Request(`https://opuslin.uk${path}`, { headers: { 'If-None-Match': '*' } }),
        env,
        ctx,
      );
      expect(res.status, path).toBe(404);
      expect(res.headers.get('cache-control'), path).toBe('no-store');
      expect(res.headers.get('cdn-cache-control'), path).toBe('no-store');
      expect(res.headers.get('x-content-type-options'), path).toBe('nosniff');
      expect(res.headers.get('cross-origin-resource-policy'), path).toBe('same-origin');
    }

    expect(getSpy).not.toHaveBeenCalled();
    expect(headSpy).not.toHaveBeenCalled();
  });

  it('keeps missing artifacts uncached (404 no-store) so newly uploaded packs become visible immediately', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();
    const url = `https://opuslin.uk${precompiledSheetUrl(HASH_B, 'compact')}`;

    const miss = await catalogApi(new Request(url), env, ctx);
    expect(miss.status).toBe(404);
    expect(miss.headers.get('cache-control')).toBe('no-store');
    expect(miss.headers.get('cdn-cache-control')).toBe('no-store');
    await ctx.flush();

    const missHead = await catalogApi(new Request(url, { method: 'HEAD' }), env, ctx);
    expect(missHead.status).toBe(404);
    expect(missHead.body).toBeNull();
    expect(missHead.headers.get('cache-control')).toBe('no-store');

    // Upload artifact and confirm immediate 200 with zero stale negative caching
    const payload = gzipSync(Buffer.from('{"v":"s1"}', 'utf8'));
    await r2.put(precompiledSheetKey(HASH_B, 'compact'), payload);

    const hit = await catalogApi(new Request(url), env, ctx);
    expect(hit.status).toBe(200);
    expect(Buffer.from(await hit.arrayBuffer()).equals(payload)).toBe(true);
  });

  it('honors If-None-Match via R2 head() on cold cache, validates existence, and serves 304 from warm edge cache', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();

    const url = `https://opuslin.uk${precompiledSheetUrl(HASH_A, 'wide')}`;
    const etag = `"s1-${HASH_A}-wide"`;
    const headSpy = vi.spyOn(r2, 'head');
    const getSpy = vi.spyOn(r2, 'get');

    // Missing object with matching If-None-Match must return 404 (not a forged 304!)
    const missingConditional = await catalogApi(
      new Request(url, { headers: { 'If-None-Match': etag } }),
      env,
      ctx,
    );
    expect(missingConditional.status).toBe(404);
    expect(missingConditional.headers.get('cache-control')).toBe('no-store');
    expect(headSpy).toHaveBeenCalledTimes(1);
    expect(getSpy).toHaveBeenCalledTimes(0);

    // Upload object -> cold If-None-Match checks bucket.head() only and returns 304
    const payload = gzipSync(Buffer.from('{"v":"s1","pages":["<svg></svg>"]}', 'utf8'));
    await r2.put(precompiledSheetKey(HASH_A, 'wide'), payload);

    for (const inm of [etag, `W/${etag}`, `"other", ${etag}`, '*']) {
      headSpy.mockClear();
      getSpy.mockClear();
      const res304 = await catalogApi(
        new Request(url, { headers: { 'If-None-Match': inm } }),
        env,
        ctx,
      );
      expect(res304.status, inm).toBe(304);
      expect(res304.body).toBeNull();
      expect(res304.headers.get('etag')).toBe(etag);
      expect(res304.headers.get('cache-control')).toBe(
        'public, max-age=31536000, immutable, no-transform',
      );
      expect(res304.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res304.headers.get('cross-origin-resource-policy')).toBe('same-origin');
      expect(res304.headers.get('content-type')).toBeNull();
      expect(res304.headers.get('content-length')).toBeNull();
      expect(headSpy).toHaveBeenCalledTimes(1);
      expect(getSpy).toHaveBeenCalledTimes(0);
    }

    // Mismatched If-None-Match fetches full 200 and warms caches.default
    headSpy.mockClear();
    getSpy.mockClear();
    const res200 = await catalogApi(
      new Request(url, { headers: { 'If-None-Match': `"s1-${HASH_B}-wide"` } }),
      env,
      ctx,
    );
    expect(res200.status).toBe(200);
    expect(Buffer.from(await res200.arrayBuffer()).equals(payload)).toBe(true);
    expect(getSpy).toHaveBeenCalledTimes(1);
    await ctx.flush();

    // Warm edge cache hit serves 304 with 0 R2 calls
    headSpy.mockClear();
    getSpy.mockClear();
    const warm304 = await catalogApi(
      new Request(url, { headers: { 'If-None-Match': etag } }),
      env,
      ctx,
    );
    expect(warm304.status).toBe(304);
    expect(warm304.body).toBeNull();
    expect(warm304.headers.get('etag')).toBe(etag);
    expect(warm304.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );
    expect(headSpy).toHaveBeenCalledTimes(0);
    expect(getSpy).toHaveBeenCalledTimes(0);
  });

  it('caches packs <= 2_000_000 bytes in caches.default across hosts/query strings, skips > 2_000_000 bytes, and never uses JSON isolate cache', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();

    // Boundary: exact 2_000_000 bytes IS edge-cached
    const atLimit = new Uint8Array(2_000_000);
    atLimit[0] = 0x1f;
    atLimit[1] = 0x8b;
    atLimit[atLimit.length - 1] = 0x42;
    await r2.put(precompiledSheetKey(HASH_A, 'wide'), atLimit);

    // Boundary: 2_000_001 bytes is NOT edge-cached
    const overLimit = new Uint8Array(2_000_001);
    overLimit[0] = 0x1f;
    overLimit[1] = 0x8b;
    await r2.put(precompiledSheetKey(HASH_B, 'wide'), overLimit);

    const getSpy = vi.spyOn(r2, 'get');
    const urlA = precompiledSheetUrl(HASH_A, 'wide');
    const urlB = precompiledSheetUrl(HASH_B, 'wide');

    // First fetch of atLimit populates caches.default
    const firstA = await catalogApi(new Request(`https://opuslin.uk${urlA}`), env, ctx);
    expect(firstA.status).toBe(200);
    expect((await firstA.arrayBuffer()).byteLength).toBe(2_000_000);
    await ctx.flush();
    expect(getSpy).toHaveBeenCalledTimes(1);

    // Second fetch from mobile/origin host with arbitrary query string hits caches.default (0 R2 calls)
    for (const variant of [
      `https://opuslin.uk${urlA}?cb=123`,
      `https://m.opuslin.uk${urlA}`,
      `https://origin.opuslin.uk${urlA}?foo=bar`,
    ]) {
      const hit = await catalogApi(new Request(variant), env, ctx);
      expect(hit.status, variant).toBe(200);
      expect(hit.headers.get('content-type')).toBe('application/octet-stream');
      const buf = new Uint8Array(await hit.arrayBuffer());
      expect(buf.byteLength).toBe(2_000_000);
      expect(buf[0]).toBe(0x1f);
      expect(buf[buf.length - 1]).toBe(0x42);
    }
    expect(getSpy).toHaveBeenCalledTimes(1);

    // Clearing caches.default MUST re-read R2 (confirms binary response was NOT stored in JSON isolate cache)
    clearWorkerCache();
    const afterClear = await catalogApi(new Request(`https://opuslin.uk${urlA}`), env, ctx);
    expect(afterClear.status).toBe(200);
    expect(afterClear.headers.get('content-type')).toBe('application/octet-stream');
    expect((await afterClear.arrayBuffer()).byteLength).toBe(2_000_000);
    expect(getSpy).toHaveBeenCalledTimes(2);

    // Over 2_000_000 bytes: served 200 every time, never cached in caches.default
    getSpy.mockClear();
    const firstB = await catalogApi(new Request(`https://opuslin.uk${urlB}`), env, ctx);
    expect(firstB.status).toBe(200);
    expect((await firstB.arrayBuffer()).byteLength).toBe(2_000_001);
    await ctx.flush();

    const secondB = await catalogApi(new Request(`https://opuslin.uk${urlB}`), env, ctx);
    expect(secondB.status).toBe(200);
    expect((await secondB.arrayBuffer()).byteLength).toBe(2_000_001);
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('serves s2/*.br MusicXML Brotli JSON with Content-Encoding: br, Vary: Accept-Encoding, 304, HEAD, and 406 when client omits br', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();

    const xmlJson = JSON.stringify({
      v: 's2',
      hash: HASH_A,
      kind: 'wide',
      format: 'xml',
      pages: ['<svg viewBox="0 0 210 297"><path d="M10 10l5 5"/></svg>'],
      layout: { pages: [{ box: [0, 0, 210, 297] }], rows: [{ page: 0 }], measures: [{ row: 0 }] },
    });
    const xmlBr = brotliCompressSync(Buffer.from(xmlJson, 'utf8'));
    await r2.put(precompiledXmlSheetKey(HASH_A, 'wide'), xmlBr);

    const url = `https://opuslin.uk${precompiledXmlSheetUrl(HASH_A, 'wide')}`;
    const expectedEtag = `"s2-${HASH_A}-wide-br"`;
    const getSpy = vi.spyOn(r2, 'get');
    const headSpy = vi.spyOn(r2, 'head');

    // Clients without Accept-Encoding: br get 406 no-store BEFORE touching caches.default or R2
    for (const badEncoding of [null, '', 'gzip, deflate', 'gzip, br;q=0']) {
      const headers = badEncoding === null ? undefined : { 'Accept-Encoding': badEncoding };
      const res406 = await catalogApi(new Request(url, { headers }), env, ctx);
      expect(res406.status, String(badEncoding)).toBe(406);
      expect(res406.headers.get('cache-control')).toBe('no-store');
      expect(res406.headers.get('cdn-cache-control')).toBe('no-store');
      expect(res406.headers.get('vary')).toBe('Accept-Encoding');
      expect(res406.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res406.headers.get('cross-origin-resource-policy')).toBe('same-origin');
    }
    const head406 = await catalogApi(new Request(url, { method: 'HEAD' }), env, ctx);
    expect(head406.status).toBe(406);
    expect(head406.body).toBeNull();
    expect(head406.headers.get('vary')).toBe('Accept-Encoding');
    expect(getSpy).not.toHaveBeenCalled();
    expect(headSpy).not.toHaveBeenCalled();

    // Cold If-None-Match with br -> 304 via R2 head() with Vary: Accept-Encoding
    const cold304 = await catalogApi(
      new Request(url, {
        headers: { 'Accept-Encoding': 'gzip, deflate, br', 'If-None-Match': expectedEtag },
      }),
      env,
      ctx,
    );
    expect(cold304.status).toBe(304);
    expect(cold304.body).toBeNull();
    expect(cold304.headers.get('etag')).toBe(expectedEtag);
    expect(cold304.headers.get('vary')).toBe('Accept-Encoding');
    expect(cold304.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );
    expect(headSpy).toHaveBeenCalledTimes(1);
    expect(getSpy).toHaveBeenCalledTimes(0);

    // Cold GET with br -> 200 with exact Brotli bytes, headers, and edge cache population
    const res200 = await catalogApi(
      new Request(url, { headers: { 'Accept-Encoding': 'gzip, br, zstd' } }),
      env,
      ctx,
    );
    expect(res200.status).toBe(200);
    expect(res200.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res200.headers.get('content-encoding')).toBe('br');
    expect(res200.headers.get('content-length')).toBe(String(xmlBr.byteLength));
    expect(res200.headers.get('vary')).toBe('Accept-Encoding');
    expect(res200.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );
    expect(res200.headers.get('content-security-policy')).toBe("sandbox; default-src 'none'");
    expect(res200.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res200.headers.get('cross-origin-resource-policy')).toBe('same-origin');
    expect(res200.headers.get('etag')).toBe(expectedEtag);
    const bodyBytes = Buffer.from(await res200.arrayBuffer());
    expect(bodyBytes.equals(xmlBr)).toBe(true);
    expect(brotliDecompressSync(bodyBytes).toString('utf8')).toBe(xmlJson);
    await ctx.flush();
    expect(getSpy).toHaveBeenCalledTimes(1);

    // Warm edge cache hit for br client (0 R2 calls)
    const warm200 = await catalogApi(
      new Request(url, { headers: { 'Accept-Encoding': 'br' } }),
      env,
      ctx,
    );
    expect(warm200.status).toBe(200);
    expect(warm200.headers.get('content-encoding')).toBe('br');
    expect(Buffer.from(await warm200.arrayBuffer()).equals(xmlBr)).toBe(true);
    expect(getSpy).toHaveBeenCalledTimes(1);

    // Even when caches.default is warm, a client WITHOUT br STILL receives 406!
    const afterWarm406 = await catalogApi(
      new Request(url, { headers: { 'Accept-Encoding': 'gzip' } }),
      env,
      ctx,
    );
    expect(afterWarm406.status).toBe(406);
    expect(afterWarm406.headers.get('vary')).toBe('Accept-Encoding');

    // Warm If-None-Match -> 304 with 0 R2 calls and Vary: Accept-Encoding
    headSpy.mockClear();
    const warm304 = await catalogApi(
      new Request(url, { headers: { 'Accept-Encoding': 'br', 'If-None-Match': expectedEtag } }),
      env,
      ctx,
    );
    expect(warm304.status).toBe(304);
    expect(warm304.headers.get('vary')).toBe('Accept-Encoding');
    expect(warm304.headers.get('etag')).toBe(expectedEtag);
    expect(headSpy).toHaveBeenCalledTimes(0);

    // Warm HEAD -> 200 with null body and matching headers
    const warmHead = await catalogApi(
      new Request(url, { method: 'HEAD', headers: { 'Accept-Encoding': 'br' } }),
      env,
      ctx,
    );
    expect(warmHead.status).toBe(200);
    expect(warmHead.body).toBeNull();
    expect(warmHead.headers.get('content-encoding')).toBe('br');
    expect(warmHead.headers.get('content-type')).toBe('application/json; charset=utf-8');

    // Even when Cloudflare edge normalizes request.headers['accept-encoding'] to 'br, gzip',
    // request.cf.clientAcceptEncoding reflects the real client and must enforce 406 when br is absent.
    const cfNonBrReq = new Request(url, { headers: { 'Accept-Encoding': 'br, gzip' } });
    Object.defineProperty(cfNonBrReq, 'cf', {
      value: { clientAcceptEncoding: 'gzip, deflate' },
      configurable: true,
    });
    const cf406 = await catalogApi(cfNonBrReq, env, ctx);
    expect(cf406.status).toBe(406);
    expect(cf406.headers.get('cache-control')).toBe('no-store');
    expect(cf406.headers.get('vary')).toBe('Accept-Encoding');

    // Missing .br artifact returns uncached 404 no-store
    const missBr = await catalogApi(
      new Request(`https://opuslin.uk${precompiledXmlSheetUrl(HASH_B, 'compact')}`, {
        headers: { 'Accept-Encoding': 'br' },
      }),
      env,
      ctx,
    );
    expect(missBr.status).toBe(404);
    expect(missBr.headers.get('cache-control')).toBe('no-store');
    expect(missBr.headers.get('cdn-cache-control')).toBe('no-store');
  });

  it('stores s2/*.br in caches.default under ?_br=1 as neutral octet-stream without content-encoding, and restores br/manual/strong-etag on every warm HIT', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();

    const xmlJson = JSON.stringify({
      v: 's2',
      hash: HASH_A,
      kind: 'compact',
      format: 'xml',
      pages: ['<svg viewBox="0 0 100 100"><path d="M0 0l10 10"/></svg>'],
      layout: { pages: [{ box: [0, 0, 100, 100] }], rows: [{ page: 0 }], measures: [{ row: 0 }] },
    });
    const xmlBr = brotliCompressSync(Buffer.from(xmlJson, 'utf8'));
    await r2.put(precompiledXmlSheetKey(HASH_A, 'compact'), xmlBr);

    const url = `https://opuslin.uk${precompiledXmlSheetUrl(HASH_A, 'compact')}`;
    const cacheKeyUrl = `${url}?_br=1`;
    const expectedEtag = `"s2-${HASH_A}-compact-br"`;
    const getSpy = vi.spyOn(r2, 'get');
    const putSpy = vi.spyOn(caches.default, 'put');

    const OriginalResponse = globalThis.Response;
    const responseInits: Array<{
      status: number;
      encodeBody: unknown;
      contentType: string | null;
      contentEncoding: string | null;
    }> = [];
    vi.spyOn(globalThis, 'Response').mockImplementation(function (
      body?: BodyInit | null,
      init?: ResponseInit,
    ) {
      const res = new OriginalResponse(body, init);
      responseInits.push({
        status: res.status,
        encodeBody: (init as { encodeBody?: unknown } | undefined)?.encodeBody,
        contentType: res.headers.get('content-type'),
        contentEncoding: res.headers.get('content-encoding'),
      });
      return res;
    } as unknown as typeof Response);

    // 1. Cold MISS: client gets br + encodeBody:'manual'; caches.default receives neutral octet-stream under ?_br=1
    const coldRes = await catalogApi(
      new Request(url, { headers: { 'Accept-Encoding': 'gzip, br' } }),
      env,
      ctx,
    );
    expect(coldRes.status).toBe(200);
    expect(coldRes.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(coldRes.headers.get('content-encoding')).toBe('br');
    expect(coldRes.headers.get('content-length')).toBe(String(xmlBr.byteLength));
    expect(coldRes.headers.get('vary')).toBe('Accept-Encoding');
    expect(coldRes.headers.get('etag')).toBe(expectedEtag);
    expect(coldRes.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );
    expect(coldRes.headers.get('content-security-policy')).toBe("sandbox; default-src 'none'");
    expect(coldRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(coldRes.headers.get('cross-origin-resource-policy')).toBe('same-origin');
    const coldBytes = Buffer.from(await coldRes.arrayBuffer());
    expect(coldBytes.equals(xmlBr)).toBe(true);
    expect(brotliDecompressSync(coldBytes).toString('utf8')).toBe(xmlJson);
    await ctx.flush();

    expect(
      responseInits.some(
        (entry) =>
          entry.status === 200 && entry.encodeBody === 'manual' && entry.contentEncoding === 'br',
      ),
    ).toBe(true);
    expect(putSpy).toHaveBeenCalledTimes(1);
    const [putKeyArg, putResArg] = putSpy.mock.calls[0];
    expect(putKeyArg instanceof Request ? putKeyArg.url : String(putKeyArg)).toBe(cacheKeyUrl);
    expect(putResArg.status).toBe(200);
    expect(putResArg.headers.get('content-type')).toBe('application/octet-stream');
    expect(putResArg.headers.get('content-encoding')).toBeNull();
    expect(putResArg.headers.get('vary')).toBeNull();
    expect(putResArg.headers.get('content-length')).toBe(String(xmlBr.byteLength));
    expect(putResArg.headers.get('etag')).toBe(expectedEtag);
    expect(putResArg.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );

    // Confirm raw entry stored in caches.default is at ?_br=1 (NOT bare url) with exact raw Brotli bytes
    expect(await caches.default.match(new Request(url))).toBeUndefined();
    const stored = await caches.default.match(new Request(cacheKeyUrl));
    expect(stored).toBeDefined();
    expect(stored!.headers.get('content-type')).toBe('application/octet-stream');
    expect(stored!.headers.get('content-encoding')).toBeNull();
    expect(Buffer.from(await stored!.arrayBuffer()).equals(xmlBr)).toBe(true);

    // 2. Warm HIT across host/query variants: 0 extra R2 calls, br + encodeBody:'manual' + strong ETag
    responseInits.length = 0;
    const warmRes = await catalogApi(
      new Request(`https://m.opuslin.uk${precompiledXmlSheetUrl(HASH_A, 'compact')}?cb=99`, {
        headers: { 'Accept-Encoding': 'br' },
      }),
      env,
      ctx,
    );
    expect(warmRes.status).toBe(200);
    expect(warmRes.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(warmRes.headers.get('content-encoding')).toBe('br');
    expect(warmRes.headers.get('content-length')).toBe(String(xmlBr.byteLength));
    expect(warmRes.headers.get('vary')).toBe('Accept-Encoding');
    expect(warmRes.headers.get('etag')).toBe(expectedEtag);
    expect(warmRes.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );
    expect(warmRes.headers.get('content-security-policy')).toBe("sandbox; default-src 'none'");
    expect(warmRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(warmRes.headers.get('cross-origin-resource-policy')).toBe('same-origin');
    expect(Buffer.from(await warmRes.arrayBuffer()).equals(xmlBr)).toBe(true);
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(
      responseInits.some(
        (entry) =>
          entry.status === 200 && entry.encodeBody === 'manual' && entry.contentEncoding === 'br',
      ),
    ).toBe(true);

    // 3. Simulated Cloudflare Edge mangled cache entry (weakened W/ ETag, no content-encoding, no content-length, cf-cache-status: HIT, age: 42)
    await caches.default.put(
      new Request(cacheKeyUrl),
      new OriginalResponse(xmlBr, {
        status: 200,
        headers: {
          'content-type': 'application/octet-stream',
          etag: `W/${expectedEtag}`,
          'cache-control': 'public, max-age=31536000, immutable, no-transform',
          'cf-cache-status': 'HIT',
          age: '42',
        },
      }),
    );

    responseInits.length = 0;
    const mangledWarmGet = await catalogApi(
      new Request(url, { headers: { 'Accept-Encoding': 'gzip, br' } }),
      env,
      ctx,
    );
    expect(mangledWarmGet.status).toBe(200);
    expect(mangledWarmGet.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(mangledWarmGet.headers.get('content-encoding')).toBe('br');
    expect(mangledWarmGet.headers.get('content-length')).toBeNull();
    expect(mangledWarmGet.headers.get('vary')).toBe('Accept-Encoding');
    expect(mangledWarmGet.headers.get('etag')).toBe(expectedEtag);
    expect(mangledWarmGet.headers.get('cf-cache-status')).toBe('HIT');
    expect(mangledWarmGet.headers.get('age')).toBe('42');
    expect(mangledWarmGet.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );
    expect(mangledWarmGet.headers.get('content-security-policy')).toBe(
      "sandbox; default-src 'none'",
    );
    expect(mangledWarmGet.headers.get('x-content-type-options')).toBe('nosniff');
    expect(mangledWarmGet.headers.get('cross-origin-resource-policy')).toBe('same-origin');
    const mangledBytes = Buffer.from(await mangledWarmGet.arrayBuffer());
    expect(mangledBytes.equals(xmlBr)).toBe(true);
    expect(brotliDecompressSync(mangledBytes).toString('utf8')).toBe(xmlJson);
    expect(
      responseInits.some((entry) => entry.status === 200 && entry.encodeBody === 'manual'),
    ).toBe(true);

    // Warm 304 on mangled cache entry still returns strong ETag + Vary: Accept-Encoding + cache-control
    const mangledWarm304 = await catalogApi(
      new Request(url, {
        headers: { 'Accept-Encoding': 'br', 'If-None-Match': `W/${expectedEtag}` },
      }),
      env,
      ctx,
    );
    expect(mangledWarm304.status).toBe(304);
    expect(mangledWarm304.body).toBeNull();
    expect(mangledWarm304.headers.get('etag')).toBe(expectedEtag);
    expect(mangledWarm304.headers.get('vary')).toBe('Accept-Encoding');
    expect(mangledWarm304.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable, no-transform',
    );
    expect(mangledWarm304.headers.get('cf-cache-status')).toBe('HIT');
    expect(mangledWarm304.headers.get('age')).toBe('42');

    // Warm HEAD on mangled cache entry returns null body with br + strong ETag (and no encodeBody:'manual' needed)
    const mangledWarmHead = await catalogApi(
      new Request(url, { method: 'HEAD', headers: { 'Accept-Encoding': 'br' } }),
      env,
      ctx,
    );
    expect(mangledWarmHead.status).toBe(200);
    expect(mangledWarmHead.body).toBeNull();
    expect(mangledWarmHead.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(mangledWarmHead.headers.get('content-encoding')).toBe('br');
    expect(mangledWarmHead.headers.get('vary')).toBe('Accept-Encoding');
    expect(mangledWarmHead.headers.get('etag')).toBe(expectedEtag);

    // 4. Cold HEAD populates neutral ?_br=1 cache cleanly so subsequent GET serves full Brotli payload with 0 extra R2 calls
    clearWorkerCache();
    getSpy.mockClear();
    const coldHead = await catalogApi(
      new Request(url, { method: 'HEAD', headers: { 'Accept-Encoding': 'br' } }),
      env,
      ctx,
    );
    expect(coldHead.status).toBe(200);
    expect(coldHead.body).toBeNull();
    expect(coldHead.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(coldHead.headers.get('content-encoding')).toBe('br');
    expect(coldHead.headers.get('content-length')).toBe(String(xmlBr.byteLength));
    expect(coldHead.headers.get('etag')).toBe(expectedEtag);
    await ctx.flush();
    expect(getSpy).toHaveBeenCalledTimes(1);

    const getAfterColdHead = await catalogApi(
      new Request(url, { headers: { 'Accept-Encoding': 'br' } }),
      env,
      ctx,
    );
    expect(getAfterColdHead.status).toBe(200);
    expect(getAfterColdHead.headers.get('content-encoding')).toBe('br');
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(Buffer.from(await getAfterColdHead.arrayBuffer()).equals(xmlBr)).toBe(true);
  });
});

describe('worker/index & worker/limits routing for /api/catalog/precompiled/*', () => {
  it('routes /api/catalog/precompiled/* through worker.fetch under the scores PUBLIC_READS bucket', async () => {
    const bigFiles = createMemoryR2();
    const payload = gzipSync(Buffer.from('{"v":"s1","pages":["<svg></svg>"]}', 'utf8'));
    await bigFiles.put(precompiledSheetKey(HASH_A, 'wide'), payload);

    const publicReads = createRateLimiter(2);
    const largeFiles = createRateLimiter(2);
    const packReads = createRateLimiter(2);

    const env = {
      ASSETS: createAssetsFetcher({
        '/': { body: '<!doctype html><html><body>SPA</body></html>', contentType: 'text/html' },
      }),
      BIG_FILES: bigFiles,
      CATALOG: createCatalogD1(),
      DB: createAccountD1(),
      PRIVATE_SCORES: createMemoryR2(),
      APP_ORIGIN: 'https://opuslin.uk',
      PUBLIC_READS: publicReads,
      LARGE_FILES: largeFiles,
      PACK_READS: packReads,
    };
    const ctx = createExecutionContext();
    const ip = '203.0.113.77';
    const precompiledUrl = `https://opuslin.uk${precompiledSheetUrl(HASH_A, 'wide')}`;
    const filePath = `/api/catalog/files/${HASH_A}.ly`;

    // Direct worker.fetch serves binary pack (never SPA HTML!) and bills PUBLIC_READS under scores:<ip>
    const res1 = await worker.fetch(
      new Request(precompiledUrl, { headers: { 'CF-Connecting-IP': ip } }),
      env,
      ctx,
    );
    expect(res1.status).toBe(200);
    expect(res1.headers.get('content-type')).toBe('application/octet-stream');
    expect(Buffer.from(await res1.arrayBuffer()).equals(payload)).toBe(true);
    expect(publicReads.calls).toEqual([`scores:${ip}`]);
    expect(largeFiles.calls).toHaveLength(0);
    expect(packReads.calls).toHaveLength(0);

    // Shares the exact same scores:<ip> rate-limit bucket as /api/catalog/files/*
    const fileLimitRes = await publicLimit(
      new Request(`https://opuslin.uk${filePath}`, { headers: { 'CF-Connecting-IP': ip } }),
      filePath,
      env,
    );
    expect(fileLimitRes).toBeUndefined();
    expect(publicReads.calls).toEqual([`scores:${ip}`, `scores:${ip}`]);

    // 3rd request hits 429 on scores:<ip>, while catalog:<ip> remains unaffected
    const blocked = await worker.fetch(
      new Request(precompiledUrl, { headers: { 'CF-Connecting-IP': ip } }),
      env,
      ctx,
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBe('60');
    expect(await blocked.json()).toEqual({ code: 'rate_limited' });

    const catalogReq = new Request('https://opuslin.uk/api/catalog/composers', {
      headers: { 'CF-Connecting-IP': ip },
    });
    expect(await publicLimit(catalogReq, '/api/catalog/composers', env)).toBeUndefined();
    expect(publicReads.calls).toContain(`catalog:${ip}`);

    await ctx.flush();
  });
});
