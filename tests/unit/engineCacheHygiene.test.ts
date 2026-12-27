import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ASSET_PACK_CACHE_NAME,
  AssetDownloadError,
  partUrl,
  pruneSupersededAssetPacks,
  scheduleIdleAssetPackPrune,
  unpackAsset,
} from '@/engine/assetPacks';
import { downloadBytes } from '@/engine/download';
import {
  MAX_PLAYBACK_CACHE_ENTRIES,
  PLAYBACK_CACHE_PREFIX,
  prunePlaybackCache,
  touchPlaybackCacheEntry,
  writePlaybackCacheEntry,
} from '@/engine/piece';
import {
  catalogListening,
  LISTENING_CACHE_NAME,
  pruneListeningCache,
} from '@/engine/catalogListening';
import {
  fetchCachedBinary,
  INDEX_CACHE_NAME,
  validateScoreIdIndexBytes,
} from '@/engine/scoreIdentify/scoreIdentify.worker';
import { createWebNeuralStepRunner, MODEL_CACHE_NAME } from '@/engine/scoreFollow/neuralRunnerWeb';
import { clearPresetCache, getPreset, rememberPreset } from '@/engine/presets';
import { listRecords } from '@/store/localRecords';
import { listGenerations } from '@/store/generationHistory';

const ORIGIN = 'https://opuslin.local';

function makeQuotaError(): Error {
  const err = new Error('Quota exceeded');
  err.name = 'QuotaExceededError';
  return err;
}

function normalizeCacheUrl(key: RequestInfo | URL): string {
  const raw = typeof key === 'string' ? key : key instanceof URL ? key.href : key.url;
  return new URL(raw, ORIGIN).href;
}

interface MockCacheOptions {
  failPutOnceWith?: () => Error;
  failPutAlwaysWith?: () => Error;
}

class MemoryCache implements Cache {
  readonly entries = new Map<string, Response>();
  putCalls = 0;
  readonly deletedUrls: string[] = [];
  private failPutOnceWith?: () => Error;
  private failPutAlwaysWith?: () => Error;

  constructor(options?: MockCacheOptions) {
    this.failPutOnceWith = options?.failPutOnceWith;
    this.failPutAlwaysWith = options?.failPutAlwaysWith;
  }

  async add(): Promise<void> {
    throw new Error('Not implemented');
  }
  async addAll(): Promise<void> {
    throw new Error('Not implemented');
  }

  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    const key = normalizeCacheUrl(request);
    const hit = this.entries.get(key);
    return hit ? hit.clone() : undefined;
  }

  async matchAll(request?: RequestInfo | URL): Promise<readonly Response[]> {
    if (!request) return [...this.entries.values()].map((r) => r.clone());
    const hit = await this.match(request);
    return hit ? [hit] : [];
  }

  async put(request: RequestInfo | URL, response: Response): Promise<void> {
    this.putCalls++;
    if (this.failPutAlwaysWith) {
      throw this.failPutAlwaysWith();
    }
    if (this.failPutOnceWith) {
      const factory = this.failPutOnceWith;
      this.failPutOnceWith = undefined;
      throw factory();
    }
    const key = normalizeCacheUrl(request);
    this.entries.set(key, response.clone());
  }

  async delete(request: RequestInfo | URL): Promise<boolean> {
    const key = normalizeCacheUrl(request);
    const removed = this.entries.delete(key);
    if (removed) this.deletedUrls.push(key);
    return removed;
  }

  async keys(request?: RequestInfo | URL): Promise<readonly Request[]> {
    if (request) {
      const key = normalizeCacheUrl(request);
      return this.entries.has(key) ? [new Request(key)] : [];
    }
    return [...this.entries.keys()].map((url) => new Request(url));
  }
}

class MemoryCacheStorage implements CacheStorage {
  readonly buckets = new Map<string, MemoryCache>();

  bucket(name: string, options?: MockCacheOptions): MemoryCache {
    let cache = this.buckets.get(name);
    if (!cache) {
      cache = new MemoryCache(options);
      this.buckets.set(name, cache);
    }
    return cache;
  }

  async open(cacheName: string): Promise<Cache> {
    return this.bucket(cacheName);
  }

  async has(cacheName: string): Promise<boolean> {
    return this.buckets.has(cacheName);
  }

  async delete(cacheName: string): Promise<boolean> {
    return this.buckets.delete(cacheName);
  }

  async keys(): Promise<string[]> {
    return [...this.buckets.keys()];
  }

  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    for (const cache of this.buckets.values()) {
      const hit = await cache.match(request);
      if (hit) return hit;
    }
    return undefined;
  }
}

async function gzipBytes(raw: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

function buildValidScoreIdIndex(): Uint8Array<ArrayBuffer> {
  const meta = JSON.stringify([['bach_wtc1_p1', '前奏曲', 'Prelude', 'Bach', 35, 0, 4, 0]]);
  const metaBytes = new TextEncoder().encode(meta);
  const padMeta = (4 - (metaBytes.length % 4)) % 4;
  const totalEvents = 4;
  const topOff = 20 + metaBytes.length + padMeta;
  const bassOff = topOff + totalEvents;
  let chordOff = bassOff + totalEvents;
  if (chordOff % 2 !== 0) chordOff++;
  const totalBytes = chordOff + totalEvents * 2 + 2;

  const buf = new ArrayBuffer(totalBytes);
  const dv = new DataView(buf);
  const out = new Uint8Array(buf);
  // Magic "OPID"
  out[0] = 0x4f;
  out[1] = 0x50;
  out[2] = 0x49;
  out[3] = 0x44;
  dv.setUint32(4, 1, true); // version
  dv.setUint32(8, 1, true); // numScores
  dv.setUint32(12, totalEvents, true); // totalEvents
  dv.setUint32(16, metaBytes.length, true); // metaJsonLen
  out.set(metaBytes, 20);
  out.set([60, 64, 67, 72], topOff);
  out.set([48, 52, 55, 60], bassOff);
  return out;
}

function buildSyntheticOsf2(): Uint8Array<ArrayBuffer> {
  let seed = 0x12345678;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  interface TensorDef {
    name: string;
    dtype: 0 | 1;
    dims: number[];
    data: Uint8Array;
  }
  const tensors: TensorDef[] = [];
  const addF32 = (name: string, dims: number[], scale = 0.08, offset = 0) => {
    const count = dims.reduce((a, b) => a * b, 1);
    const arr = new Float32Array(count);
    for (let i = 0; i < count; i++) arr[i] = rand() * scale + offset;
    tensors.push({ name, dtype: 0, dims, data: new Uint8Array(arr.buffer) });
  };
  const addQ8 = (name: string, dims: number[], ocCount: number, scale = 0.002) => {
    const count = dims.reduce((a, b) => a * b, 1);
    const q = new Int8Array(count);
    for (let i = 0; i < count; i++) q[i] = Math.round(rand() * 90);
    tensors.push({ name: `${name}.w`, dtype: 1, dims, data: new Uint8Array(q.buffer) });
    const s = new Float32Array(ocCount);
    for (let i = 0; i < ocCount; i++) s[i] = scale * (0.6 + 0.4 * Math.abs(rand()));
    tensors.push({ name: `${name}.s`, dtype: 0, dims: [ocCount], data: new Uint8Array(s.buffer) });
    addF32(`${name}.b`, [ocCount], 0.12);
  };
  const addGru = (prefix: string) => {
    for (const kind of ['ih', 'hh'] as const) {
      const q = new Int8Array(768 * 256);
      for (let i = 0; i < q.length; i++) q[i] = Math.round(rand() * 80);
      tensors.push({
        name: `${prefix}.w_${kind}`,
        dtype: 1,
        dims: [768, 256],
        data: new Uint8Array(q.buffer),
      });
      const s = new Float32Array(768);
      for (let i = 0; i < 768; i++) s[i] = 0.0012 * (0.5 + 0.5 * Math.abs(rand()));
      tensors.push({
        name: `${prefix}.s_${kind}`,
        dtype: 0,
        dims: [768],
        data: new Uint8Array(s.buffer),
      });
    }
    addF32(`${prefix}.b`, [4, 256], 0.1);
  };

  addF32('conv1a.w', [3, 3, 2, 32], 0.12);
  addF32('conv1a.b', [32], 0.25, 0.05);
  addQ8('conv1b', [1, 3, 32, 32], 32, 0.0015);
  addQ8('conv2a', [3, 3, 64, 32], 64, 0.0012);
  addQ8('harm1.b0', [1, 5, 24, 64], 24, 0.001);
  addQ8('harm1.b1', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm1.b2', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm1.b3', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm1.fuse', [1, 1, 64, 96], 64, 0.001);
  addF32('harm1.se1.w', [16, 64], 0.08);
  addF32('harm1.se1.b', [16], 0.05);
  addF32('harm1.se2.w', [64, 16], 0.08);
  addF32('harm1.se2.b', [64], 0.05);
  addQ8('harm2.b0', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm2.b1', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm2.b2', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm2.fuse', [1, 1, 64, 72], 64, 0.001);
  addF32('harm2.se1.w', [16, 64], 0.08);
  addF32('harm2.se1.b', [16], 0.05);
  addF32('harm2.se2.w', [64, 16], 0.08);
  addF32('harm2.se2.b', [64], 0.05);
  addQ8('local_conv', [1, 3, 16, 64], 16, 0.001);
  addF32('local_head.w', [2, 16], 0.1);
  addF32('local_head.b', [2], 0.05);
  addQ8('freq_proj', [1, 1, 16, 64], 16, 0.001);
  addQ8('in_linear', [256, 1536], 256, 0.0005);
  addF32('in_norm.w', [256], 0.1, 1.0);
  addF32('in_norm.b', [256], 0.05);
  addGru('gru0');
  addGru('gru1');
  addF32('local_gate.w', [2, 256], 0.05);
  addF32('local_gate.b', [2], 0.05);
  addQ8('onset_head', [88, 256], 88, 0.0015);
  addQ8('frame_head', [88, 344], 88, 0.0015);
  addF32('activity_head.w', [1, 320], 0.05);
  addF32('activity_head.b', [1], 0.05);

  const headerSize = 64;
  const dirSize = tensors.length * 64;
  const dataOffset = (headerSize + dirSize + 15) & ~15;
  let offset = dataOffset;
  const offsets: number[] = [];
  for (const t of tensors) {
    offset = (offset + 15) & ~15;
    offsets.push(offset);
    offset += t.data.byteLength;
  }
  const totalBytes = (offset + 15) & ~15;
  const out = new Uint8Array(totalBytes);
  const dv = new DataView(out.buffer);
  const enc = new TextEncoder();

  dv.setUint32(0, 0x3246534f, true); // "OSF2"
  dv.setUint32(4, 1, true); // version
  dv.setUint32(8, 0, true); // flags
  dv.setUint32(12, tensors.length, true);
  dv.setUint32(16, 192, true);
  dv.setUint32(20, 96, true);
  dv.setUint32(24, 256, true);
  dv.setUint32(28, 2, true);
  dv.setUint32(32, 88, true);
  dv.setUint32(36, 5, true);
  dv.setUint32(40, dataOffset, true);
  dv.setUint32(44, totalBytes, true);

  for (let i = 0; i < tensors.length; i++) {
    const t = tensors[i];
    const base = 64 + i * 64;
    out.set(enc.encode(t.name).subarray(0, 31), base);
    dv.setUint32(base + 32, t.dtype, true);
    dv.setUint32(base + 36, t.dims.length, true);
    for (let d = 0; d < 4; d++) dv.setUint32(base + 40 + d * 4, t.dims[d] ?? 0, true);
    dv.setUint32(base + 56, offsets[i], true);
    dv.setUint32(base + 60, t.data.byteLength, true);
    out.set(t.data, offsets[i]);
  }
  return out;
}

describe('engineCacheHygiene', () => {
  const origCaches = globalThis.caches;
  const origFetch = globalThis.fetch;
  const origLocation = globalThis.location;
  const origNavigator = globalThis.navigator;
  const origIndexedDB = globalThis.indexedDB;

  let storage: MemoryCacheStorage;

  beforeEach(() => {
    storage = new MemoryCacheStorage();
    Object.defineProperty(globalThis, 'caches', { configurable: true, value: storage });
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      value: { origin: ORIGIN, href: ORIGIN + '/' },
    });
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { onLine: true },
    });
    clearPresetCache();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'caches', { configurable: true, value: origCaches });
    Object.defineProperty(globalThis, 'location', { configurable: true, value: origLocation });
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: origNavigator });
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: origIndexedDB });
    globalThis.fetch = origFetch;
    clearPresetCache();
  });

  describe('pianora-asset-packs-v1 (assetPacks.ts & download.ts)', () => {
    it('prunes superseded /packs/* and /performance-packs/* entries and fixes NaN Date handling across all platforms', async () => {
      const packsManifest = JSON.parse(
        readFileSync(join(process.cwd(), 'public/packs/manifest.json'), 'utf8'),
      ) as Record<string, { parts: string[] }>;
      const graphsManifest = JSON.parse(
        readFileSync(join(process.cwd(), 'src/engine/performance/graphs.json'), 'utf8'),
      ) as Record<string, { parts: string[] }>;

      const [activePackPath, activePack] = Object.entries(packsManifest)[0];
      const activePackUrl = partUrl(activePackPath, activePack.parts[0]);
      const activePerfUrl = partUrl(
        '/performance-packs/rubato_wg',
        graphsManifest.rubato_wg.parts[0],
      );

      const now = Date.parse('2026-12-28T12:00:00Z');
      const staleDate = new Date(now - 36 * 60 * 60 * 1000).toUTCString();
      const freshDate = new Date(now - 2 * 60 * 60 * 1000).toUTCString();

      const cache = storage.bucket(ASSET_PACK_CACHE_NAME);
      const oldPack = '/packs/abbey_steinway_d.sf3-deadbeef01.pack';
      const freshOldPack = '/packs/abbey_steinway_d.sf3-freshdead02.pack';
      const oldPerf = '/performance-packs/rubato_wg-deadbeef03.pack';
      const missingDatePerf = '/performance-packs/rubato-encoder-nodate04.pack';
      const invalidDatePack = '/packs/m2st_step.onnx-baddate05.pack';
      const unrelatedKey = '/other/untouched.bin';

      await cache.put(
        activePackUrl,
        new Response(new Uint8Array([1]), { headers: { Date: staleDate } }),
      );
      await cache.put(
        activePerfUrl,
        new Response(new Uint8Array([2]), { headers: { Date: staleDate } }),
      );
      await cache.put(oldPack, new Response(new Uint8Array([3]), { headers: { Date: staleDate } }));
      await cache.put(
        freshOldPack,
        new Response(new Uint8Array([4]), { headers: { Date: freshDate } }),
      );
      await cache.put(oldPerf, new Response(new Uint8Array([5]), { headers: { Date: staleDate } }));
      // Missing Date header -> Date.parse('') === NaN (used to leak forever!)
      await cache.put(missingDatePerf, new Response(new Uint8Array([6])));
      // Invalid Date header -> Date.parse('invalid') === NaN
      await cache.put(
        invalidDatePack,
        new Response(new Uint8Array([7]), { headers: { Date: 'not-a-date' } }),
      );
      await cache.put(unrelatedKey, new Response(new Uint8Array([8])));

      const deletedGrace = await pruneSupersededAssetPacks({ now });
      expect(deletedGrace).toBe(4);
      expect(await cache.match(activePackUrl)).toBeDefined();
      expect(await cache.match(activePerfUrl)).toBeDefined();
      expect(await cache.match(unrelatedKey)).toBeDefined();
      // Fresh superseded chunk kept during 24h grace period for concurrent older tabs
      expect(await cache.match(freshOldPack)).toBeDefined();
      // Stale /packs/*, stale /performance-packs/*, missing-Date, and invalid-Date are all pruned
      expect(await cache.match(oldPack)).toBeUndefined();
      expect(await cache.match(oldPerf)).toBeUndefined();
      expect(await cache.match(missingDatePerf)).toBeUndefined();
      expect(await cache.match(invalidDatePack)).toBeUndefined();

      // Immediate prune removes even recently cached superseded chunks (used on QuotaExceededError)
      const deletedImmediate = await pruneSupersededAssetPacks({ immediate: true, now });
      expect(deletedImmediate).toBe(1);
      expect(await cache.match(freshOldPack)).toBeUndefined();
      expect(await cache.match(activePackUrl)).toBeDefined();
      expect(await cache.match(activePerfUrl)).toBeDefined();
    });

    it('runs idle pruning without navigator.connection or desktop /studio (mobile/iOS/Safari safe)', async () => {
      const cache = storage.bucket(ASSET_PACK_CACHE_NAME);
      const stalePerf = '/performance-packs/rubato_wg-mobileleak.pack';
      await cache.put(stalePerf, new Response(new Uint8Array([9])));

      scheduleIdleAssetPackPrune(0);
      await vi.waitFor(async () => {
        expect(await cache.match(stalePerf)).toBeUndefined();
      });
    });

    it('recovers from QuotaExceededError by pruning superseded packs and retrying cache.put without sticking storageFull', async () => {
      const payload1 = new Uint8Array([10, 20, 30, 40, 50, 60, 70, 80]);
      const payload2 = new Uint8Array([11, 22, 33, 44, 55, 66, 77, 88]);
      const gz1 = await gzipBytes(payload1);
      const gz2 = await gzipBytes(payload2);
      const digest1 = await sha256Hex(gz1);
      const digest2 = await sha256Hex(gz2);

      let failedOnce = false;
      const cache = new MemoryCache({
        failPutOnceWith: () => {
          failedOnce = true;
          return makeQuotaError();
        },
      });
      storage.buckets.set(ASSET_PACK_CACHE_NAME, cache);

      // Seed an obsolete Rubato pack chunk so quota recovery can reclaim space
      const obsoletePerfUrl = '/performance-packs/rubato_wg-superseded999.pack';
      cache.entries.set(
        normalizeCacheUrl(obsoletePerfUrl),
        new Response(new Uint8Array([1, 2, 3])),
      );

      const url1 = partUrl('/models/test_quota.bin', digest1);
      const url2 = partUrl('/models/test_quota.bin', digest2);
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const u = String(input);
        if (u.endsWith(url1)) return new Response(gz1, { status: 200 });
        if (u.endsWith(url2)) return new Response(gz2, { status: 200 });
        return new Response(null, { status: 404 });
      }) as unknown as typeof fetch;

      const out1 = await unpackAsset({
        path: '/models/test_quota.bin',
        pack: {
          revision: 'r1',
          size: payload1.byteLength,
          chunkSize: payload1.byteLength,
          stride: 1,
          parts: [digest1],
        },
      });
      expect(Array.from(out1)).toEqual(Array.from(payload1));
      expect(failedOnce).toBe(true);
      expect(await cache.match(obsoletePerfUrl)).toBeUndefined();
      expect(await cache.match(url1)).toBeDefined();

      // Next chunk must STILL cache cleanly (no sticky storageFull flag!)
      const out2 = await unpackAsset({
        path: '/models/test_quota.bin',
        pack: {
          revision: 'r2',
          size: payload2.byteLength,
          chunkSize: payload2.byteLength,
          stride: 1,
          parts: [digest2],
        },
      });
      expect(Array.from(out2)).toEqual(Array.from(payload2));
      expect(await cache.match(url2)).toBeDefined();
    });

    it('evicts oldest active entries (missing Date first) on QuotaExceededError when no superseded entries exist', async () => {
      const packsManifest = JSON.parse(
        readFileSync(join(process.cwd(), 'public/packs/manifest.json'), 'utf8'),
      ) as Record<string, { parts: string[] }>;
      const activeUrls = Object.entries(packsManifest)
        .flatMap(([path, pack]) => pack.parts.map((hash) => partUrl(path, hash)))
        .slice(0, 3);

      const payload = new Uint8Array([99, 88, 77, 66]);
      const gz = await gzipBytes(payload);
      const digest = await sha256Hex(gz);
      const targetUrl = partUrl('/models/quota_oldest.bin', digest);

      const cache = new MemoryCache({ failPutOnceWith: makeQuotaError });
      storage.buckets.set(ASSET_PACK_CACHE_NAME, cache);
      // Entry 0: newest Date; Entry 1: missing Date (oldest -> evicted first!); Entry 2: older Date
      cache.entries.set(
        normalizeCacheUrl(activeUrls[0]),
        new Response(new Uint8Array([1]), { headers: { Date: 'Mon, 28 Dec 2026 10:00:00 GMT' } }),
      );
      cache.entries.set(normalizeCacheUrl(activeUrls[1]), new Response(new Uint8Array([2])));
      cache.entries.set(
        normalizeCacheUrl(activeUrls[2]),
        new Response(new Uint8Array([3]), { headers: { Date: 'Sun, 27 Dec 2026 10:00:00 GMT' } }),
      );

      globalThis.fetch = vi.fn(
        async () => new Response(gz, { status: 200 }),
      ) as unknown as typeof fetch;

      const out = await unpackAsset({
        path: '/models/quota_oldest.bin',
        pack: {
          revision: 'r1',
          size: payload.byteLength,
          chunkSize: payload.byteLength,
          stride: 1,
          parts: [digest],
        },
      });
      expect(Array.from(out)).toEqual(Array.from(payload));
      expect(await cache.match(activeUrls[1])).toBeUndefined();
      expect(await cache.match(activeUrls[0])).toBeDefined();
      expect(await cache.match(targetUrl)).toBeDefined();
    });

    it('guards downloadBytes() against text/html fallbacks and preserves 429 and offline errors', async () => {
      const packsManifest = JSON.parse(
        readFileSync(join(process.cwd(), 'public/packs/manifest.json'), 'utf8'),
      ) as Record<string, { revision: string; parts: string[] }>;
      const [packedPath, packedMeta] = Object.entries(packsManifest)[0];
      const packedUrl = `${ORIGIN}${packedPath}?rev=${packedMeta.revision}`;

      // 1. text/html SPA fallback must be rejected
      globalThis.fetch = vi.fn(
        async () =>
          new Response('<!doctype html><html><body>SPA</body></html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          }),
      ) as unknown as typeof fetch;
      await expect(downloadBytes(`${ORIGIN}/models/unpacked.bin?rev=1`)).rejects.toThrow();

      // 2. 429 on packed chunk must propagate immediately without falling back to raw R2 URL
      const fetchedUrls: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        fetchedUrls.push(String(input));
        return new Response('rate limited', { status: 429 });
      }) as unknown as typeof fetch;

      await expect(downloadBytes(packedUrl)).rejects.toBeInstanceOf(AssetDownloadError);
      expect(fetchedUrls.some((u) => u === packedUrl)).toBe(false);

      // 3. Offline error on packed chunk must propagate immediately without falling back to raw R2 URL
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { onLine: false },
      });
      fetchedUrls.length = 0;
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        fetchedUrls.push(String(input));
        throw new TypeError('Failed to fetch');
      }) as unknown as typeof fetch;

      await expect(downloadBytes(packedUrl)).rejects.toMatchObject({ offline: true });
      expect(fetchedUrls.some((u) => u === packedUrl)).toBe(false);
    });
  });

  describe('pianora-score-playback-v1 (piece.ts)', () => {
    it('prunes legacy pre-v7 prefixes, enforces 64-entry LRU cap, and retries on QuotaExceededError', async () => {
      const cache = new MemoryCache();
      // Seed legacy v1..v6 entries alongside a valid v7 entry
      for (let v = 1; v <= 6; v++) {
        await cache.put(`/score-playback/v${v}/legacy_${v}`, new Response('old'));
      }
      await cache.put(`${PLAYBACK_CACHE_PREFIX}keep_initial`, new Response('valid'));

      const removedLegacy = await prunePlaybackCache(cache);
      expect(removedLegacy).toBe(6);
      expect((await cache.keys()).map((k) => new URL(k.url).pathname)).toEqual([
        `${PLAYBACK_CACHE_PREFIX}keep_initial`,
      ]);

      // Fill to MAX_PLAYBACK_CACHE_ENTRIES (64)
      await cache.delete(`${PLAYBACK_CACHE_PREFIX}keep_initial`);
      for (let i = 0; i < MAX_PLAYBACK_CACHE_ENTRIES; i++) {
        const key = `${PLAYBACK_CACHE_PREFIX}score_${String(i).padStart(2, '0')}`;
        const ok = await writePlaybackCacheEntry(cache, key, () => new Response(`body-${i}`));
        expect(ok).toBe(true);
      }
      expect((await cache.keys()).length).toBe(MAX_PLAYBACK_CACHE_ENTRIES);

      // Touch oldest entry (score_00) so it becomes MRU; score_01 is now LRU
      const oldestKey = `${PLAYBACK_CACHE_PREFIX}score_00`;
      const hit00 = await cache.match(oldestKey);
      expect(hit00).toBeDefined();
      await touchPlaybackCacheEntry(cache, oldestKey, hit00!);

      // Write 65th entry -> score_01 must be evicted while score_00 survives
      const key64 = `${PLAYBACK_CACHE_PREFIX}score_64`;
      expect(await writePlaybackCacheEntry(cache, key64, () => new Response('body-64'))).toBe(true);
      expect((await cache.keys()).length).toBe(MAX_PLAYBACK_CACHE_ENTRIES);
      expect(await cache.match(oldestKey)).toBeDefined();
      expect(await cache.match(`${PLAYBACK_CACHE_PREFIX}score_01`)).toBeUndefined();
      expect(await cache.match(key64)).toBeDefined();

      // QuotaExceededError prune-and-retry
      const quotaCache = new MemoryCache({ failPutOnceWith: makeQuotaError });
      quotaCache.entries.set(normalizeCacheUrl('/score-playback/v3/stale'), new Response('legacy'));
      quotaCache.entries.set(normalizeCacheUrl(`${PLAYBACK_CACHE_PREFIX}a`), new Response('a'));
      quotaCache.entries.set(normalizeCacheUrl(`${PLAYBACK_CACHE_PREFIX}b`), new Response('b'));

      const saved = await writePlaybackCacheEntry(
        quotaCache,
        `${PLAYBACK_CACHE_PREFIX}c`,
        () => new Response('c'),
      );
      expect(saved).toBe(true);
      expect(await quotaCache.match('/score-playback/v3/stale')).toBeUndefined();
      expect(await quotaCache.match(`${PLAYBACK_CACHE_PREFIX}c`)).toBeDefined();
    });
  });

  describe('pianora-listening-v1 (catalogListening.ts)', () => {
    it('prunes dead pre-deploy SVG build prefixes, enforces true LRU, self-heals corrupt entries, and retries on QuotaExceededError', async () => {
      const cache = storage.bucket(LISTENING_CACHE_NAME);
      const oldPrefix = '/assets/piece-OLDHASH.js/listening/';
      const curPrefix = '/assets/piece-NEWHASH.js/listening/';
      await cache.put(`${oldPrefix}dead1.ly/Bach/wide`, new Response('old-svg-1'));
      await cache.put(`${oldPrefix}dead2.ly/Chopin/compact`, new Response('old-svg-2'));

      const svgLoader = (label: string) => async () => [`<svg>${label}</svg>`];

      // Opening with curPrefix prunes dead pre-deploy entries
      const pieceA = catalogListening(`${curPrefix}a.ly/Bach/`, svgLoader('A'), false, {
        maxEntries: 3,
        deferSave: false,
      });
      expect(await pieceA.loadPages(false)).toEqual(['<svg>A</svg>']);
      expect(await cache.match(`${oldPrefix}dead1.ly/Bach/wide`)).toBeUndefined();
      expect(await cache.match(`${oldPrefix}dead2.ly/Chopin/compact`)).toBeUndefined();

      // Populate B and C (now 3 entries: A, B, C)
      const pieceB = catalogListening(`${curPrefix}b.ly/Bach/`, svgLoader('B'), false, {
        maxEntries: 3,
        deferSave: false,
      });
      const pieceC = catalogListening(`${curPrefix}c.ly/Bach/`, svgLoader('C'), false, {
        maxEntries: 3,
        deferSave: false,
      });
      await pieceB.loadPages(false);
      await pieceC.loadPages(false);

      // Re-read A from disk cache -> promotes A to MRU tail (order becomes B, C, A)
      const pieceAReload = catalogListening(
        `${curPrefix}a.ly/Bach/`,
        async () => {
          throw new Error('Should have hit disk cache for A');
        },
        false,
        { maxEntries: 3, deferSave: false },
      );
      expect(await pieceAReload.loadPages(false)).toEqual(['<svg>A</svg>']);

      // Write D -> LRU entry B must be evicted while promoted A survives!
      const pieceD = catalogListening(`${curPrefix}d.ly/Bach/`, svgLoader('D'), false, {
        maxEntries: 3,
        deferSave: false,
      });
      await pieceD.loadPages(false);

      expect(await cache.match(`${curPrefix}a.ly/Bach/wide`)).toBeDefined();
      expect(await cache.match(`${curPrefix}b.ly/Bach/wide`)).toBeUndefined();
      expect(await cache.match(`${curPrefix}c.ly/Bach/wide`)).toBeDefined();
      expect(await cache.match(`${curPrefix}d.ly/Bach/wide`)).toBeDefined();

      // Corrupt cached payload self-heals
      await cache.put(`${curPrefix}corrupt.ly/Bach/wide`, new Response('not-gzip-data'));
      const corruptPiece = catalogListening(
        `${curPrefix}corrupt.ly/Bach/`,
        svgLoader('HEALED'),
        false,
        {
          maxEntries: 10,
          deferSave: false,
        },
      );
      expect(await corruptPiece.loadPages(false)).toEqual(['<svg>HEALED</svg>']);
      expect(await corruptPiece.hasCachedPages(false)).toBe(true);

      // QuotaExceededError prune-and-retry
      const quotaCache = new MemoryCache({ failPutOnceWith: makeQuotaError });
      quotaCache.entries.set(
        normalizeCacheUrl(`${oldPrefix}obsolete.ly/Bach/wide`),
        new Response('old'),
      );
      quotaCache.entries.set(
        normalizeCacheUrl(`${curPrefix}existing.ly/Bach/wide`),
        new Response('cur'),
      );
      storage.buckets.set(LISTENING_CACHE_NAME, quotaCache);
      // Mark as already pruned once so saveNow specifically exercises quota recovery path
      await pruneListeningCache(quotaCache, curPrefix, 40);
      quotaCache.entries.set(
        normalizeCacheUrl(`${curPrefix}older.ly/Bach/wide`),
        new Response('older'),
      );

      const pieceQ = catalogListening(`${curPrefix}quota.ly/Bach/`, svgLoader('QUOTA'), false, {
        maxEntries: 40,
        deferSave: false,
      });
      expect(await pieceQ.loadPages(false)).toEqual(['<svg>QUOTA</svg>']);
      expect(await quotaCache.match(`${curPrefix}quota.ly/Bach/wide`)).toBeDefined();
    });
  });

  describe('pianora-score-id-v1 (scoreIdentify.worker.ts)', () => {
    it('validates OPID magic/header before cache.put, self-heals poisoned entries, and prunes superseded ?rev= keys', async () => {
      const validIndex = buildValidScoreIdIndex();
      expect(() => validateScoreIdIndexBytes(validIndex)).not.toThrow();
      expect(() => validateScoreIdIndexBytes(new TextEncoder().encode('<!doctype html>'))).toThrow(
        /magic|Truncated/,
      );

      const cache = storage.bucket(INDEX_CACHE_NAME);
      const badUrl = `${ORIGIN}/models/score_id_index.bin?rev=poisoned`;

      // 1. HTML / invalid binary from network MUST reject without calling cache.put
      globalThis.fetch = vi.fn(
        async () =>
          new Response('<!doctype html><html><body>404 SPA</body></html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html' },
          }),
      ) as unknown as typeof fetch;

      await expect(fetchCachedBinary(badUrl)).rejects.toThrow();
      expect(cache.putCalls).toBe(0);
      expect(await cache.match(badUrl)).toBeUndefined();

      // Also reject non-HTML Content-Type with wrong binary magic before cache.put
      globalThis.fetch = vi.fn(
        async () =>
          new Response(new Uint8Array(64).fill(0x55), {
            status: 200,
            headers: { 'Content-Type': 'application/octet-stream' },
          }),
      ) as unknown as typeof fetch;
      await expect(fetchCachedBinary(badUrl)).rejects.toThrow(/magic/);
      expect(cache.putCalls).toBe(0);

      // 2. Poisoned cache entry self-heals & superseded ?rev= entries are pruned (even with QuotaExceededError)
      const quotaCache = new MemoryCache({ failPutOnceWith: makeQuotaError });
      storage.buckets.set(INDEX_CACHE_NAME, quotaCache);
      const oldRev1 = `${ORIGIN}/models/score_id_index.bin?rev=old1`;
      const oldRev2 = `${ORIGIN}/models/score_id_index.bin?rev=old2`;
      const otherAsset = `${ORIGIN}/models/other_index.bin?rev=keep`;
      const newRev = `${ORIGIN}/models/score_id_index.bin?rev=new3`;

      quotaCache.entries.set(normalizeCacheUrl(oldRev1), new Response(validIndex));
      quotaCache.entries.set(normalizeCacheUrl(oldRev2), new Response(validIndex));
      quotaCache.entries.set(
        normalizeCacheUrl(otherAsset),
        new Response(new Uint8Array([1, 2, 3])),
      );
      // Poison the target key itself with an HTML response
      quotaCache.entries.set(
        normalizeCacheUrl(newRev),
        new Response('<html>bad</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
      );

      globalThis.fetch = vi.fn(
        async () =>
          new Response(validIndex, {
            status: 200,
            headers: { 'Content-Type': 'application/octet-stream' },
          }),
      ) as unknown as typeof fetch;

      const bytes = await fetchCachedBinary(newRev);
      expect(bytes.byteLength).toBe(validIndex.byteLength);
      expect(await quotaCache.match(oldRev1)).toBeUndefined();
      expect(await quotaCache.match(oldRev2)).toBeUndefined();
      expect(await quotaCache.match(newRev)).toBeDefined();
      expect(await quotaCache.match(otherAsset)).toBeDefined();
    });
  });

  describe('pianora-score-follow-osf2-v1 (neuralRunnerWeb.ts)', () => {
    it('prunes superseded ?rev= entries on store, retries on QuotaExceededError, and evicts text/html cache hits', async () => {
      const validOsf2 = buildSyntheticOsf2();
      const quotaCache = new MemoryCache({ failPutOnceWith: makeQuotaError });
      storage.buckets.set(MODEL_CACHE_NAME, quotaCache);

      const oldRev = `${ORIGIN}/models/score_follow_stream.bin?rev=old1`;
      const otherModel = `${ORIGIN}/models/other_model.bin?rev=keep`;
      const newRev = `${ORIGIN}/models/score_follow_stream.bin?rev=new2`;

      quotaCache.entries.set(normalizeCacheUrl(oldRev), new Response(validOsf2));
      quotaCache.entries.set(normalizeCacheUrl(otherModel), new Response(new Uint8Array([4, 5])));
      // Seed target URL with a poisoned text/html response
      quotaCache.entries.set(
        normalizeCacheUrl(newRev),
        new Response('<html>oops</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        }),
      );

      globalThis.fetch = vi.fn(
        async () =>
          new Response(validOsf2, {
            status: 200,
            headers: { 'Content-Type': 'application/octet-stream' },
          }),
      ) as unknown as typeof fetch;

      const runner = await createWebNeuralStepRunner(newRev);
      expect(runner.backend).toBe('wasm-simd');
      runner.dispose();

      expect(await quotaCache.match(oldRev)).toBeUndefined();
      expect(await quotaCache.match(newRev)).toBeDefined();
      expect(await quotaCache.match(otherModel)).toBeDefined();
    });
  });

  describe('presets.ts SW prewarm deduplication', () => {
    it('deduplicates low-priority SW prewarm fetches and clears state on cache invalidation', async () => {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { onLine: true, serviceWorker: {} },
      });

      const fetched: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        fetched.push(url);
        if (url.includes('/api/catalog/scores/test_piece_1')) {
          return new Response(
            JSON.stringify({
              number: 1,
              id: 'test_piece_1',
              file: 'test.ly',
              name: 'Test Piece',
              composer: 'Bach',
              url: '/api/catalog/files/abc.ly',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
      }) as unknown as typeof fetch;

      // Live fetch populates known AND marks test_piece_1 as warmed
      await getPreset('test_piece_1');
      const liveFetchCount = fetched.filter((u) =>
        u.includes('/api/catalog/scores/test_piece_1'),
      ).length;
      expect(liveFetchCount).toBe(1);

      // Repeated cache hits must NOT spam redundant SW prewarm fetches
      await getPreset('test_piece_1');
      await getPreset('test_piece_1');
      expect(fetched.filter((u) => u.includes('/api/catalog/scores/test_piece_1')).length).toBe(1);

      // Clearing cache (as triggered by `pianora:sw-updated`) allows a fresh network fetch
      clearPresetCache();
      await getPreset('test_piece_1');
      expect(fetched.filter((u) => u.includes('/api/catalog/scores/test_piece_1')).length).toBe(2);

      // List-populated entry warms SW single-score route ONCE on first hit, then deduplicates
      fetched.length = 0;
      rememberPreset({
        number: 2,
        id: 'list_piece_2',
        file: 'list2.ly',
        name: 'List Piece 2',
        composer: 'Chopin',
        url: '/api/catalog/files/def.ly',
      });
      await getPreset('list_piece_2');
      await getPreset('list_piece_2');
      await getPreset('list_piece_2');
      expect(fetched.filter((u) => u.includes('/api/catalog/scores/list_piece_2')).length).toBe(1);
    });
  });

  describe('IndexedDB resilience (localRecords.ts & generationHistory.ts)', () => {
    it('rejects cleanly without hanging when indexedDB is unavailable or throws synchronously', async () => {
      Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: undefined });
      await expect(listRecords()).rejects.toThrow(/IndexedDB unavailable/);
      await expect(listGenerations()).rejects.toThrow(/IndexedDB unavailable/);

      Object.defineProperty(globalThis, 'indexedDB', {
        configurable: true,
        value: {
          open() {
            throw new Error('SecurityError: private mode');
          },
        },
      });
      await expect(listRecords()).rejects.toThrow(/SecurityError/);
      await expect(listGenerations()).rejects.toThrow(/SecurityError/);
    });

    it('rejects cleanly without hanging on onblocked and tx.onerror, and closes db on versionchange', async () => {
      // Case 1: onblocked
      Object.defineProperty(globalThis, 'indexedDB', {
        configurable: true,
        value: {
          open() {
            const req: Record<string, unknown> = {};
            queueMicrotask(() => {
              (req.onblocked as (() => void) | undefined)?.();
            });
            return req;
          },
        },
      });
      await expect(listRecords()).rejects.toThrow(/blocked/i);
      await expect(listGenerations()).rejects.toThrow(/blocked/i);

      // Case 2: tx.onerror (without tx.onabort firing) + versionchange auto-close
      let closedOnVersionChange = 0;
      Object.defineProperty(globalThis, 'indexedDB', {
        configurable: true,
        value: {
          open() {
            const req: Record<string, unknown> = {};
            const db = {
              onversionchange: null as (() => void) | null,
              close() {
                closedOnVersionChange++;
              },
              transaction() {
                const tx: Record<string, unknown> = {
                  error: new Error('Disk I/O failure'),
                  objectStore() {
                    return {
                      getAll() {
                        queueMicrotask(() => {
                          db.onversionchange?.();
                          (tx.onerror as (() => void) | undefined)?.();
                        });
                        return {};
                      },
                    };
                  },
                };
                return tx;
              },
            };
            req.result = db;
            queueMicrotask(() => {
              (req.onsuccess as (() => void) | undefined)?.();
            });
            return req;
          },
        },
      });

      await expect(listRecords()).rejects.toThrow(/Disk I\/O failure/);
      await expect(listGenerations()).rejects.toThrow(/Disk I\/O failure/);
      // Both db.onversionchange AND finally db.close() ran for each call
      expect(closedOnVersionChange).toBeGreaterThanOrEqual(4);
    });
  });
});
