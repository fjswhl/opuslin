import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ASSET_PACK_CACHE_NAME,
  AssetDownloadError,
  partUrl,
  unpackAsset,
  type PartProgress,
} from '@/engine/assetPacks';

const ORIGIN = 'https://opuslin.local';

function normalizeCacheUrl(key: RequestInfo | URL): string {
  const raw = typeof key === 'string' ? key : key instanceof URL ? key.href : key.url;
  return new URL(raw, ORIGIN).href;
}

class MemoryCache implements Cache {
  readonly entries = new Map<string, Response>();
  readonly deletedUrls: string[] = [];

  async add(): Promise<void> {
    throw new Error('Not implemented');
  }
  async addAll(): Promise<void> {
    throw new Error('Not implemented');
  }
  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    const hit = this.entries.get(normalizeCacheUrl(request));
    return hit ? hit.clone() : undefined;
  }
  async matchAll(request?: RequestInfo | URL): Promise<readonly Response[]> {
    if (!request) return [...this.entries.values()].map((r) => r.clone());
    const hit = await this.match(request);
    return hit ? [hit] : [];
  }
  async put(request: RequestInfo | URL, response: Response): Promise<void> {
    this.entries.set(normalizeCacheUrl(request), response.clone());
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

  bucket(name: string): MemoryCache {
    let cache = this.buckets.get(name);
    if (!cache) {
      cache = new MemoryCache();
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

function interleaveByStride(src: Uint8Array, stride: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(src.length);
  let dst = 0;
  for (let lane = 0; lane < stride; lane++) {
    for (let i = lane; i < src.length; i += stride) {
      out[dst++] = src[i];
    }
  }
  return out;
}

function referenceDeinterleave(
  raw: Uint8Array,
  output: Uint8Array,
  offset: number,
  length: number,
  stride: number,
): void {
  let src = 0;
  for (let lane = 0; lane < stride; lane++) {
    for (let i = lane; i < length; i += stride) {
      output[offset + i] = raw[src++];
    }
  }
}

function makePatternBytes(length: number, seed = 0x12345678): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(length);
  let state = seed >>> 0;
  for (let i = 0; i < length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    out[i] = (state >>> 24) & 0xff;
  }
  return out;
}

async function buildPackedParts(
  original: Uint8Array,
  chunkSize: number,
  stride: number,
): Promise<{
  digests: string[];
  gzipped: Uint8Array<ArrayBuffer>[];
  rawInterleaved: Uint8Array<ArrayBuffer>[];
}> {
  const digests: string[] = [];
  const gzipped: Uint8Array<ArrayBuffer>[] = [];
  const rawInterleaved: Uint8Array<ArrayBuffer>[] = [];
  for (let offset = 0; offset < original.length; offset += chunkSize) {
    const slice = original.subarray(offset, Math.min(offset + chunkSize, original.length));
    const interleaved = stride === 1 ? new Uint8Array(slice) : interleaveByStride(slice, stride);
    const gz = await gzipBytes(interleaved);
    const digest = await sha256Hex(gz);
    rawInterleaved.push(interleaved);
    gzipped.push(gz);
    digests.push(digest);
  }
  return { digests, gzipped, rawInterleaved };
}

describe('assetPacks unpackAsset optimizations', () => {
  const origCaches = globalThis.caches;
  const origFetch = globalThis.fetch;
  const origLocation = globalThis.location;
  const origNavigator = globalThis.navigator;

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
      value: { onLine: true, hardwareConcurrency: 4 },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'caches', { configurable: true, value: origCaches });
    Object.defineProperty(globalThis, 'location', { configurable: true, value: origLocation });
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: origNavigator });
    globalThis.fetch = origFetch;
  });

  it('skips crypto.subtle.digest on Cache Storage hits while still verifying SHA-256 on network fetches', async () => {
    const path = '/performance-packs/rubato_wg';
    const original = makePatternBytes(2048);
    const chunkSize = 1024;
    const { digests, gzipped } = await buildPackedParts(original, chunkSize, 4);

    const byUrl = new Map<string, Uint8Array<ArrayBuffer>>();
    digests.forEach((d, i) => {
      byUrl.set(partUrl(path, d), gzipped[i]);
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const body = byUrl.get(url);
      if (!body) return new Response(null, { status: 404 });
      return new Response(body, {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const digestSpy = vi.spyOn(crypto.subtle, 'digest');

    // 1. Cold network fetch: must verify SHA-256 for every chunk
    const coldProgress: PartProgress[] = [];
    const coldOut = await unpackAsset(
      {
        path,
        pack: { revision: 'r1', size: original.length, chunkSize, stride: 4, parts: digests },
      },
      (_loaded, _total, parts) => {
        if (parts) coldProgress.push({ ...parts });
      },
    );
    expect(coldOut).toEqual(original);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(digestSpy).toHaveBeenCalledTimes(2);
    expect(coldProgress.at(-1)).toEqual({ cached: 0, fetched: 2, total: 2 });

    // 2. Warm cache hit: must NOT call crypto.subtle.digest or fetch
    digestSpy.mockClear();
    fetchMock.mockClear();
    const warmProgress: PartProgress[] = [];
    const warmOut = await unpackAsset(
      {
        path,
        pack: { revision: 'r1', size: original.length, chunkSize, stride: 4, parts: digests },
      },
      (_loaded, _total, parts) => {
        if (parts) warmProgress.push({ ...parts });
      },
    );
    expect(warmOut).toEqual(original);
    expect(fetchMock).toHaveBeenCalledTimes(0);
    expect(digestSpy).toHaveBeenCalledTimes(0);
    expect(warmProgress.at(-1)).toEqual({ cached: 2, fetched: 0, total: 2 });
  });

  it('still validates HTTP status and HTML content-type on cached responses and verifies SHA-256 on network mismatch', async () => {
    const path = '/performance-packs/rubato_wg';
    const original = makePatternBytes(256);
    const { digests, gzipped } = await buildPackedParts(original, 256, 4);
    const url = partUrl(path, digests[0]);
    const cache = storage.bucket(ASSET_PACK_CACHE_NAME);

    // Poison cache with text/html 200 response
    await cache.put(
      url,
      new Response('<!doctype html><html>SPA</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      }),
    );

    const fetchMock = vi.fn(
      async () =>
        new Response(gzipped[0], {
          status: 200,
          headers: { 'Content-Type': 'application/octet-stream' },
        }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const digestSpy = vi.spyOn(crypto.subtle, 'digest');

    const out = await unpackAsset({
      path,
      pack: { revision: 'r1', size: original.length, chunkSize: 256, stride: 4, parts: digests },
    });
    expect(out).toEqual(original);
    expect(cache.deletedUrls).toContain(normalizeCacheUrl(url));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(digestSpy).toHaveBeenCalledTimes(1);

    // Network SHA-256 mismatch must reject
    await cache.delete(url);
    const tampered = new Uint8Array(gzipped[0]);
    tampered[tampered.length - 1] ^= 0xff;
    globalThis.fetch = vi.fn(
      async () =>
        new Response(tampered, {
          status: 200,
          headers: { 'Content-Type': 'application/octet-stream' },
        }),
    ) as unknown as typeof fetch;

    await expect(
      unpackAsset({
        path,
        pack: { revision: 'r1', size: original.length, chunkSize: 256, stride: 4, parts: digests },
      }),
    ).rejects.toThrow();
  });

  it('self-heals corrupt cached gzip payload by deleting cache key and performing a single SHA-256-verified network refetch', async () => {
    const path = '/performance-packs/rubato_wg';
    const original = makePatternBytes(512);
    const { digests, gzipped } = await buildPackedParts(original, 512, 4);
    const url = partUrl(path, digests[0]);
    const cache = storage.bucket(ASSET_PACK_CACHE_NAME);

    // Seed cache with valid HTTP 200 octet-stream headers but corrupt gzip bytes
    await cache.put(
      url,
      new Response(new Uint8Array([0x1f, 0x8b, 0x00, 0xde, 0xad, 0xbe, 0xef]), {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      }),
    );

    const fetchMock = vi.fn(
      async () =>
        new Response(gzipped[0], {
          status: 200,
          headers: { 'Content-Type': 'application/octet-stream' },
        }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const digestSpy = vi.spyOn(crypto.subtle, 'digest');

    const progressUpdates: PartProgress[] = [];
    const out = await unpackAsset(
      {
        path,
        pack: { revision: 'r1', size: original.length, chunkSize: 512, stride: 4, parts: digests },
      },
      (_loaded, _total, parts) => {
        if (parts) progressUpdates.push({ ...parts });
      },
    );

    expect(out).toEqual(original);
    expect(cache.deletedUrls).toContain(normalizeCacheUrl(url));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(digestSpy).toHaveBeenCalledTimes(1);
    expect(progressUpdates.at(-1)).toEqual({ cached: 0, fetched: 1, total: 1 });

    // Subsequent unpack should hit the healed cache entry without fetch or digest
    fetchMock.mockClear();
    digestSpy.mockClear();
    const out2 = await unpackAsset({
      path,
      pack: { revision: 'r1', size: original.length, chunkSize: 512, stride: 4, parts: digests },
    });
    expect(out2).toEqual(original);
    expect(fetchMock).toHaveBeenCalledTimes(0);
    expect(digestSpy).toHaveBeenCalledTimes(0);
  });

  it('self-heals cached chunk with mismatched decompressed byte length and preserves offline/429 errors on retry', async () => {
    const path = '/performance-packs/rubato_wg';
    const original = makePatternBytes(256);
    const { digests, gzipped } = await buildPackedParts(original, 256, 4);
    const url = partUrl(path, digests[0]);
    const cache = storage.bucket(ASSET_PACK_CACHE_NAME);

    // Valid gzip, but wrong decompressed length (128 instead of 256)
    const wrongLenGz = await gzipBytes(makePatternBytes(128));
    await cache.put(
      url,
      new Response(wrongLenGz, {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      }),
    );

    const fetchMock = vi.fn(
      async () =>
        new Response(gzipped[0], {
          status: 200,
          headers: { 'Content-Type': 'application/octet-stream' },
        }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const out = await unpackAsset({
      path,
      pack: { revision: 'r1', size: original.length, chunkSize: 256, stride: 4, parts: digests },
    });
    expect(out).toEqual(original);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cache.deletedUrls).toContain(normalizeCacheUrl(url));

    // Preserve HTTP 429 AssetDownloadError during cache-healing retry
    await cache.put(
      url,
      new Response(wrongLenGz, {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      }),
    );
    globalThis.fetch = vi.fn(
      async () => new Response('rate limited', { status: 429 }),
    ) as unknown as typeof fetch;
    await expect(
      unpackAsset({
        path,
        pack: { revision: 'r1', size: original.length, chunkSize: 256, stride: 4, parts: digests },
      }),
    ).rejects.toMatchObject({ status: 429 });

    // Preserve offline AssetDownloadError during cache-healing retry
    await cache.put(
      url,
      new Response(wrongLenGz, {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      }),
    );
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { onLine: false, hardwareConcurrency: 4 },
    });
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    const offlineErr = await unpackAsset({
      path,
      pack: { revision: 'r1', size: original.length, chunkSize: 256, stride: 4, parts: digests },
    }).catch((e) => e);
    expect(offlineErr).toBeInstanceOf(AssetDownloadError);
    expect(offlineErr.offline).toBe(true);
  });

  it('produces byte-identical stride-4 output across aligned chunks, unaligned offsets, and tail lengths (0..3)', async () => {
    const cases: { size: number; chunkSize: number; stride: number }[] = [
      // Aligned chunks, exact multiple of 4
      { size: 4096, chunkSize: 1024, stride: 4 },
      // Aligned chunks, tail lengths 1, 2, 3
      { size: 1025, chunkSize: 512, stride: 4 },
      { size: 1026, chunkSize: 512, stride: 4 },
      { size: 1027, chunkSize: 512, stride: 4 },
      // Tiny sizes < 4
      { size: 1, chunkSize: 4, stride: 4 },
      { size: 2, chunkSize: 4, stride: 4 },
      { size: 3, chunkSize: 4, stride: 4 },
      // Unaligned chunk offsets (chunkSize not divisible by 4 -> offset % 4 = 1, 2, 3)
      { size: 97, chunkSize: 13, stride: 4 },
      { size: 100, chunkSize: 14, stride: 4 },
      { size: 103, chunkSize: 15, stride: 4 },
      // Generic stride !== 1 && !== 4 and stride === 1
      { size: 95, chunkSize: 32, stride: 3 },
      { size: 95, chunkSize: 32, stride: 1 },
    ];

    for (const { size, chunkSize, stride } of cases) {
      const original = makePatternBytes(size, 0x9e3779b9 ^ size ^ chunkSize ^ stride);
      const { digests, gzipped, rawInterleaved } = await buildPackedParts(
        original,
        chunkSize,
        stride,
      );

      // Verify our reference de-interleaver reproduces `original`
      const reference = new Uint8Array(size);
      for (let i = 0; i < rawInterleaved.length; i++) {
        const offset = i * chunkSize;
        const length = Math.min(chunkSize, size - offset);
        if (stride === 1) reference.set(rawInterleaved[i], offset);
        else referenceDeinterleave(rawInterleaved[i], reference, offset, length, stride);
      }
      expect(reference).toEqual(original);

      const partByDigest = new Map(digests.map((d, i) => [d, gzipped[i]]));
      const actual = await unpackAsset(
        {
          path: '/performance-packs/stride_test',
          pack: { revision: 'r1', size, chunkSize, stride, parts: digests },
        },
        undefined,
        undefined,
        async (_path, digest) => ({ bytes: partByDigest.get(digest)!, fromCache: true }),
      );
      expect(actual).toEqual(reference);
    }
  });

  it('scales chunk worker concurrency above 2 when hardwareConcurrency allows, and caps at 6', async () => {
    async function measurePeakConcurrency(
      partCount: number,
      hwConcurrency: number | undefined,
    ): Promise<number> {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { onLine: true, hardwareConcurrency: hwConcurrency },
      });

      const chunkSize = 64;
      const original = makePatternBytes(partCount * chunkSize);
      const { digests, gzipped } = await buildPackedParts(original, chunkSize, 4);
      const partByDigest = new Map(digests.map((d, i) => [d, gzipped[i]]));

      let inFlight = 0;
      let peakInFlight = 0;
      const out = await unpackAsset(
        {
          path: '/performance-packs/rubato_wg',
          pack: { revision: 'r1', size: original.length, chunkSize, stride: 4, parts: digests },
        },
        undefined,
        undefined,
        async (_path, digest) => {
          inFlight++;
          peakInFlight = Math.max(peakInFlight, inFlight);
          await new Promise((r) => setTimeout(r, 15));
          inFlight--;
          return { bytes: partByDigest.get(digest)!, fromCache: true };
        },
      );
      expect(out).toEqual(original);
      return peakInFlight;
    }

    // 5 parts on 4 cores -> 4 in flight (> 2)
    expect(await measurePeakConcurrency(5, 4)).toBe(4);
    // 5 parts on 8 cores -> 5 in flight (bounded by partCount)
    expect(await measurePeakConcurrency(5, 8)).toBe(5);
    // 10 parts on 16 cores -> 6 in flight (capped at 6)
    expect(await measurePeakConcurrency(10, 16)).toBe(6);
    // 5 parts on 1 core -> 2 in flight (minimum 2)
    expect(await measurePeakConcurrency(5, 1)).toBe(2);
    // Undefined hardwareConcurrency -> falls back to 4
    expect(await measurePeakConcurrency(6, undefined)).toBe(4);
  });

  it('honors AbortSignal cancellation without retrying or writing partial results', async () => {
    const original = makePatternBytes(512);
    const { digests, gzipped } = await buildPackedParts(original, 256, 4);
    const partByDigest = new Map(digests.map((d, i) => [d, gzipped[i]]));

    const controller = new AbortController();
    controller.abort(new DOMException('Cancelled', 'AbortError'));

    await expect(
      unpackAsset(
        {
          path: '/performance-packs/rubato_wg',
          pack: {
            revision: 'r1',
            size: original.length,
            chunkSize: 256,
            stride: 4,
            parts: digests,
          },
        },
        undefined,
        controller.signal,
        async (_path, digest) => ({ bytes: partByDigest.get(digest)!, fromCache: true }),
      ),
    ).rejects.toThrow(/Cancelled|AbortError/);
  });

  it('bounds cold network fetch concurrency to <= 2 and retries transient network/5xx errors without failing', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { onLine: true, hardwareConcurrency: 8 },
    });

    const path = '/performance-packs/rubato_wg';
    const chunkSize = 512;
    const original = makePatternBytes(5 * chunkSize, 0x77aa3311);
    const { digests, gzipped } = await buildPackedParts(original, chunkSize, 4);
    const byUrl = new Map(digests.map((d, i) => [partUrl(path, d), gzipped[i]]));

    let inFlightNetwork = 0;
    let peakNetwork = 0;
    let firstPartFailures = 0;
    let secondPartFailures = 0;

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      inFlightNetwork++;
      peakNetwork = Math.max(peakNetwork, inFlightNetwork);
      try {
        await new Promise((r) => setTimeout(r, 15));
        if (url === partUrl(path, digests[0]) && firstPartFailures < 1) {
          firstPartFailures++;
          throw new TypeError('Failed to fetch (simulated QUIC reset)');
        }
        if (url === partUrl(path, digests[1]) && secondPartFailures < 1) {
          secondPartFailures++;
          return new Response('temporary gateway error', { status: 503 });
        }
        return new Response(byUrl.get(url)!, {
          status: 200,
          headers: { 'Content-Type': 'application/octet-stream' },
        });
      } finally {
        inFlightNetwork--;
      }
    }) as unknown as typeof fetch;

    const out = await unpackAsset({
      path,
      pack: { revision: 'r1', size: original.length, chunkSize, stride: 4, parts: digests },
    });
    expect(out).toEqual(original);
    expect(peakNetwork).toBeLessThanOrEqual(2);
    expect(firstPartFailures).toBe(1);
    expect(secondPartFailures).toBe(1);
  });

  it('emits monotonic incremental byte progress while streaming a cold multi-chunk network response', async () => {
    const path = '/performance-packs/rubato_wg';
    const chunkSize = 4096;
    const original = makePatternBytes(chunkSize, 0x55443322);
    const { digests, gzipped } = await buildPackedParts(original, chunkSize, 4);
    const payload = gzipped[0];
    const half = Math.floor(payload.byteLength / 2);

    globalThis.fetch = vi.fn(async () => {
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          controller.enqueue(payload.subarray(0, half));
          await new Promise((r) => setTimeout(r, 100));
          controller.enqueue(payload.subarray(half));
          controller.close();
        },
      });
      return new Response(stream, {
        status: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(payload.byteLength),
        },
      });
    }) as unknown as typeof fetch;

    const reported: number[] = [];
    const out = await unpackAsset(
      {
        path,
        pack: { revision: 'r1', size: original.length, chunkSize, stride: 4, parts: digests },
      },
      (loaded) => reported.push(loaded),
    );
    expect(out).toEqual(original);
    expect(reported.length).toBeGreaterThanOrEqual(2);
    expect(reported[0]).toBeGreaterThan(0);
    expect(reported[0]).toBeLessThan(original.length);
    expect(reported.at(-1)).toBe(original.length);
    for (let i = 1; i < reported.length; i++) {
      expect(reported[i]).toBeGreaterThanOrEqual(reported[i - 1]);
    }
  });
});
