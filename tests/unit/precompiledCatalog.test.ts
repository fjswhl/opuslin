import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFollowScore, type FollowScore } from '@/engine/followScore';
import { lilypondEngine } from '@/engine/instances';
import {
  clearPrecompiledCatalogCache,
  extractCatalogFile,
  fetchPrecompiledPlayback,
  fetchPrecompiledSheet,
  peekPrecompiledSheet,
  PRECOMPILED_PLAYBACK_VERSION,
  PRECOMPILED_ROUTE_PREFIX,
  PRECOMPILED_SHEET_VERSION,
  PRECOMPILED_XML_SHEET_VERSION,
  precompiledPlaybackUrl,
  precompiledSheetLoader,
  precompiledSheetUrl,
  precompiledXmlSheetUrl,
} from '@/engine/precompiledCatalog';
import { PLAYBACK_CACHE_NAME, PLAYBACK_CACHE_PREFIX, preparePiece } from '@/engine/piece';
import { LISTENING_CACHE_NAME } from '@/engine/catalogListening';
import type { ImportedScoreData } from '@/engine/scoreImport';
import { message } from '@/i18n';

const ORIGIN = 'https://opuslin.local';

function hexHash(seed: string): string {
  return seed.repeat(Math.ceil(64 / seed.length)).slice(0, 64);
}

async function gzipJson(value: unknown): Promise<Uint8Array<ArrayBuffer>> {
  const raw = new TextEncoder().encode(JSON.stringify(value));
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function gzipText(text: string): Promise<Uint8Array<ArrayBuffer>> {
  const raw = new TextEncoder().encode(text);
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function makeSampleMidi(noteCount = 4): {
  midi: Midi;
  bytes: Uint8Array<ArrayBuffer>;
  base64: string;
} {
  const midi = new Midi();
  midi.header.setTempo(120);
  const track = midi.addTrack();
  for (let i = 0; i < noteCount; i++) {
    track.addNote({
      midi: 60 + (i % 12),
      ticks: i * midi.header.ppq,
      durationTicks: midi.header.ppq,
      velocity: 0.75,
    });
  }
  const bytes = new Uint8Array(midi.toArray());
  return { midi, bytes, base64: bytesToBase64(bytes) };
}

function makeSampleLayout(pageCount = 1): FollowScore {
  return {
    pages: Array.from({ length: pageCount }, () => ({ box: [0, 0, 210, 297] })),
    rows: [{ page: 0, moment: 0, end: 1, left: 10, right: 200, top: 20, bottom: 50 }],
    measures: [
      {
        row: 0,
        left: 10,
        right: 105,
        moment: 0,
        end: 0.5,
        number: 1,
        anchors: [{ moment: 0, x: 20 }],
      },
      {
        row: 0,
        left: 105,
        right: 200,
        moment: 0.5,
        end: 1,
        number: 2,
        anchors: [{ moment: 0.5, x: 115 }],
      },
    ],
    repeats: '',
  };
}

function normalizeCacheUrl(key: RequestInfo | URL): string {
  const raw = typeof key === 'string' ? key : key instanceof URL ? key.href : key.url;
  return new URL(raw, ORIGIN).href;
}

class MemoryCache implements Cache {
  readonly entries = new Map<string, Response>();
  async add(): Promise<void> {
    throw new Error('Not implemented');
  }
  async addAll(): Promise<void> {
    throw new Error('Not implemented');
  }
  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    return this.entries.get(normalizeCacheUrl(request))?.clone();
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
    return this.entries.delete(normalizeCacheUrl(request));
  }
  async keys(): Promise<readonly Request[]> {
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
  async open(name: string): Promise<Cache> {
    return this.bucket(name);
  }
  async has(name: string): Promise<boolean> {
    return this.buckets.has(name);
  }
  async delete(name: string): Promise<boolean> {
    return this.buckets.delete(name);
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

describe('precompiledCatalog', () => {
  const origFetch = globalThis.fetch;
  const origCaches = globalThis.caches;
  const origLocation = globalThis.location;
  const origDecompressionStream = globalThis.DecompressionStream;

  beforeEach(() => {
    clearPrecompiledCatalogCache();
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      value: { origin: ORIGIN, href: ORIGIN + '/' },
    });
  });

  afterEach(() => {
    clearPrecompiledCatalogCache();
    globalThis.fetch = origFetch;
    Object.defineProperty(globalThis, 'caches', { configurable: true, value: origCaches });
    Object.defineProperty(globalThis, 'location', { configurable: true, value: origLocation });
    Object.defineProperty(globalThis, 'DecompressionStream', {
      configurable: true,
      value: origDecompressionStream,
    });
    vi.restoreAllMocks();
  });

  describe('extractCatalogFile and URL contract', () => {
    it('parses valid catalog file URLs and builds matching precompiled endpoints', () => {
      const hash = hexHash('ab12cd34');
      expect(PRECOMPILED_SHEET_VERSION).toBe('s1');
      expect(PRECOMPILED_XML_SHEET_VERSION).toBe('s2');
      expect(PRECOMPILED_PLAYBACK_VERSION).toBe('p1');
      expect(PRECOMPILED_ROUTE_PREFIX).toBe('/api/catalog/precompiled/');

      expect(extractCatalogFile(`/api/catalog/files/${hash}.ly`)).toEqual({
        hash,
        ext: 'ly',
        format: 'ly',
      });
      expect(extractCatalogFile(`/api/catalog/files/${hash}.mxl`)).toEqual({
        hash,
        ext: 'mxl',
        format: 'xml',
      });
      expect(extractCatalogFile(`/api/catalog/files/${hash}.musicxml`)).toEqual({
        hash,
        ext: 'musicxml',
        format: 'xml',
      });
      expect(extractCatalogFile(`/api/catalog/files/${hash}.xml`)).toEqual({
        hash,
        ext: 'xml',
        format: 'xml',
      });

      expect(precompiledSheetUrl(hash, 'wide')).toBe(
        `/api/catalog/precompiled/s1/${hash}.wide.bin`,
      );
      expect(precompiledSheetUrl(hash, 'compact')).toBe(
        `/api/catalog/precompiled/s1/${hash}.compact.bin`,
      );
      expect(precompiledXmlSheetUrl(hash, 'wide')).toBe(
        `/api/catalog/precompiled/s2/${hash}.wide.br`,
      );
      expect(precompiledXmlSheetUrl(hash, 'compact')).toBe(
        `/api/catalog/precompiled/s2/${hash}.compact.br`,
      );
      expect(precompiledPlaybackUrl(hash)).toBe(`/api/catalog/precompiled/p1/${hash}.playback.bin`);
    });

    it('rejects non-catalog, malformed, or unsupported URLs', () => {
      const hash = hexHash('0f');
      expect(extractCatalogFile(undefined)).toBeNull();
      expect(extractCatalogFile('')).toBeNull();
      expect(extractCatalogFile('/assets/bach_wtc1_p1-123456.ly')).toBeNull();
      expect(extractCatalogFile(`/api/catalog/files/${hash.toUpperCase()}.ly`)).toBeNull();
      expect(extractCatalogFile(`/api/catalog/files/${hash.slice(0, 63)}.ly`)).toBeNull();
      expect(extractCatalogFile(`/api/catalog/files/${hash}.mid`)).toBeNull();
      expect(extractCatalogFile(`/api/catalog/files/${hash}.ly?v=1`)).toBeNull();
    });
  });

  describe('fetchPrecompiledSheet', () => {
    it('fetches, validates, and LRU-caches .ly wide and compact sheets', async () => {
      const hash = hexHash('1a2b3c4d');
      const url = `/api/catalog/files/${hash}.ly`;
      const widePages = ['<svg><g data-row-ink="1">wide</g></svg>'];
      const compactPages = ['<svg><g data-row-ink="1">compact</g></svg>'];
      const wideGz = await gzipJson({
        v: 's1',
        hash,
        kind: 'wide',
        format: 'ly',
        pages: widePages,
      });
      const compactGz = await gzipJson({
        v: 's1',
        hash,
        kind: 'compact',
        format: 'ly',
        pages: compactPages,
      });

      const fetched: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const reqUrl = String(input);
        fetched.push(reqUrl);
        if (reqUrl === `/api/catalog/precompiled/s1/${hash}.wide.bin`) {
          return new Response(wideGz, {
            status: 200,
            headers: { 'content-type': 'application/octet-stream' },
          });
        }
        if (reqUrl === `/api/catalog/precompiled/s1/${hash}.compact.bin`) {
          return new Response(compactGz, {
            status: 200,
            headers: { 'content-type': 'application/octet-stream' },
          });
        }
        return new Response(null, { status: 404 });
      }) as unknown as typeof fetch;

      expect(peekPrecompiledSheet(url, false)).toBeUndefined();
      const firstWide = await fetchPrecompiledSheet(url, false);
      const secondWide = await fetchPrecompiledSheet(url, false);
      const firstCompact = await fetchPrecompiledSheet(url, true);

      expect(firstWide).toEqual(widePages);
      expect(secondWide).toBe(firstWide); // Exact LRU reference hit
      expect(peekPrecompiledSheet(url, false)).toBe(firstWide);
      expect(peekPrecompiledSheet(url, true)).toBe(firstCompact);
      expect(firstCompact).toEqual(compactPages);
      expect(fetched).toEqual([
        `/api/catalog/precompiled/s1/${hash}.wide.bin`,
        `/api/catalog/precompiled/s1/${hash}.compact.bin`,
      ]);
    });

    it('validates .xml/.mxl s2/*.br JSON layout and registers FollowScore on the returned pages reference', async () => {
      const hash = hexHash('2b3c4d5e');
      const url = `/api/catalog/files/${hash}.mxl`;
      const pages = [
        '<svg viewBox="0 0 210 297"><g>p1</g></svg>',
        '<svg viewBox="0 0 210 297"><g>p2</g></svg>',
      ];
      const layout = makeSampleLayout(2);
      const body = JSON.stringify({
        v: 's2',
        hash,
        kind: 'wide',
        format: 'xml',
        pages,
        layout,
      });

      const fetched: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        fetched.push(String(input));
        return new Response(body, {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }) as unknown as typeof fetch;

      const result = await fetchPrecompiledSheet(url, false);
      expect(fetched).toEqual([`/api/catalog/precompiled/s2/${hash}.wide.br`]);
      expect(result).toEqual(pages);
      // readFollowScore hits the registered WeakMap entry without needing DOMParser in Node.
      expect(readFollowScore(result!)).toEqual(layout);
    });

    it('deduplicates inflight requests and isolates per-caller AbortSignal cancellation', async () => {
      const hash = hexHash('3c4d5e6f');
      const url = `/api/catalog/files/${hash}.ly`;
      const pages = ['<svg><g data-row-ink="1">shared</g></svg>'];
      const gz = await gzipJson({ v: 's1', hash, kind: 'wide', format: 'ly', pages });

      let releaseFetch!: () => void;
      const gate = new Promise<void>((resolve) => {
        releaseFetch = resolve;
      });
      const fetchMock = vi.fn(async () => {
        await gate;
        return new Response(gz, {
          status: 200,
          headers: { 'content-type': 'application/octet-stream' },
        });
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const controllerA = new AbortController();
      const controllerB = new AbortController();
      const pA = fetchPrecompiledSheet(url, false, controllerA.signal);
      const pB = fetchPrecompiledSheet(url, false, controllerB.signal);
      const pC = fetchPrecompiledSheet(url, false);

      expect(fetchMock).toHaveBeenCalledTimes(1);

      controllerA.abort(new Error('caller A cancelled'));
      await expect(pA).rejects.toThrow('caller A cancelled');

      releaseFetch();
      const [resB, resC] = await Promise.all([pB, pC]);
      expect(resB).toEqual(pages);
      expect(resC).toBe(resB);

      // Already-aborted signal rejects without fetching.
      const preAborted = new AbortController();
      preAborted.abort(new Error('already aborted'));
      await expect(
        fetchPrecompiledSheet(`/api/catalog/files/${hexHash('99')}.ly`, false, preAborted.signal),
      ).rejects.toThrow('already aborted');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('negative-caches 404 responses per (hash, kind) without blocking retries after transient 500s', async () => {
      const hash404 = hexHash('4d5e6f70');
      const url404 = `/api/catalog/files/${hash404}.ly`;
      const hash500 = hexHash('5e6f7081');
      const url500 = `/api/catalog/files/${hash500}.ly`;
      const recoveredPages = ['<svg><g data-row-ink="1">recovered</g></svg>'];
      const recoveredGz = await gzipJson({
        v: 's1',
        hash: hash500,
        kind: 'wide',
        format: 'ly',
        pages: recoveredPages,
      });

      let calls500 = 0;
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const reqUrl = String(input);
        if (reqUrl.includes(hash404)) return new Response(null, { status: 404 });
        if (reqUrl.includes(hash500)) {
          calls500++;
          if (calls500 === 1) return new Response('temporary error', { status: 503 });
          return new Response(recoveredGz, {
            status: 200,
            headers: { 'content-type': 'application/octet-stream' },
          });
        }
        return new Response(null, { status: 404 });
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      // Wide 404 is negative-cached on the second call.
      expect(await fetchPrecompiledSheet(url404, false)).toBeUndefined();
      expect(await fetchPrecompiledSheet(url404, false)).toBeUndefined();
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Compact layout for the same hash is tracked independently.
      expect(await fetchPrecompiledSheet(url404, true)).toBeUndefined();
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(await fetchPrecompiledSheet(url404, true)).toBeUndefined();
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // Transient 503 is NOT negative-cached.
      expect(await fetchPrecompiledSheet(url500, false)).toBeUndefined();
      expect(await fetchPrecompiledSheet(url500, false)).toEqual(recoveredPages);
      expect(calls500).toBe(2);

      // 406 Not Acceptable on XML s2/*.br is also negative-cached cleanly.
      const hash406 = hexHash('5f607182');
      const fetch406 = vi.fn(async () => new Response('Brotli encoding required', { status: 406 }));
      globalThis.fetch = fetch406 as unknown as typeof fetch;
      expect(
        await fetchPrecompiledSheet(`/api/catalog/files/${hash406}.mxl`, false),
      ).toBeUndefined();
      expect(
        await fetchPrecompiledSheet(`/api/catalog/files/${hash406}.mxl`, false),
      ).toBeUndefined();
      expect(fetch406).toHaveBeenCalledTimes(1);
    });

    it('enforces bounded 6-entry LRU eviction while promoting recently accessed layouts', async () => {
      const fetched: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const reqUrl = String(input);
        fetched.push(reqUrl);
        const hash = reqUrl.match(/([a-f0-9]{64})/)![1];
        const gz = await gzipJson({
          v: 's1',
          hash,
          kind: 'wide',
          format: 'ly',
          pages: [`<svg><g data-row-ink="1">${hash.slice(0, 4)}</g></svg>`],
        });
        return new Response(gz, {
          status: 200,
          headers: { 'content-type': 'application/octet-stream' },
        });
      }) as unknown as typeof fetch;

      const hashes = Array.from({ length: 7 }, (_, i) => hexHash(String(i + 1) + 'a'));
      for (let i = 0; i < 6; i++) {
        await fetchPrecompiledSheet(`/api/catalog/files/${hashes[i]}.ly`, false);
      }
      // Touch hashes[0] so hashes[1] becomes the LRU entry.
      await fetchPrecompiledSheet(`/api/catalog/files/${hashes[0]}.ly`, false);
      expect(fetched).toHaveLength(6);

      // Insert 7th entry -> evicts hashes[1], keeps hashes[0].
      await fetchPrecompiledSheet(`/api/catalog/files/${hashes[6]}.ly`, false);
      expect(fetched).toHaveLength(7);

      // hashes[0] is still in LRU (no extra fetch).
      await fetchPrecompiledSheet(`/api/catalog/files/${hashes[0]}.ly`, false);
      expect(fetched).toHaveLength(7);

      // hashes[1] was evicted (triggers fresh fetch).
      await fetchPrecompiledSheet(`/api/catalog/files/${hashes[1]}.ly`, false);
      expect(fetched).toHaveLength(8);
    });

    it('returns undefined on corrupt gzip, bad JSON, HTML responses, and schema mismatches', async () => {
      const hashLy = hexHash('6f708192');
      const urlLy = `/api/catalog/files/${hashLy}.ly`;
      const hashXml = hexHash('708192a3');
      const urlXml = `/api/catalog/files/${hashXml}.musicxml`;

      const cases: Array<{ url: string; compact: boolean; makeRes: () => Promise<Response> }> = [
        {
          url: urlLy,
          compact: false,
          makeRes: async () => new Response('not-gzip-bytes', { status: 200 }),
        },
        {
          url: urlLy,
          compact: false,
          makeRes: async () =>
            new Response('<!doctype html><html>SPA</html>', {
              status: 200,
              headers: { 'content-type': 'text/html; charset=utf-8' },
            }),
        },
        {
          url: urlLy,
          compact: false,
          makeRes: async () => new Response(await gzipText('{not-valid-json'), { status: 200 }),
        },
        {
          url: urlLy,
          compact: false,
          makeRes: async () =>
            new Response(
              await gzipJson({
                v: 's2',
                hash: hashLy,
                kind: 'wide',
                format: 'ly',
                pages: ['<svg><g data-row-ink="1"/></svg>'],
              }),
              { status: 200 },
            ),
        },
        {
          url: urlLy,
          compact: false,
          makeRes: async () =>
            new Response(
              await gzipJson({
                v: 's1',
                hash: hexHash('dead'),
                kind: 'wide',
                format: 'ly',
                pages: ['<svg><g data-row-ink="1"/></svg>'],
              }),
              { status: 200 },
            ),
        },
        {
          url: urlLy,
          compact: true,
          makeRes: async () =>
            new Response(
              await gzipJson({
                v: 's1',
                hash: hashLy,
                kind: 'wide',
                format: 'ly',
                pages: ['<svg><g data-row-ink="1"/></svg>'],
              }),
              { status: 200 },
            ),
        },
        {
          url: urlLy,
          compact: false,
          makeRes: async () =>
            new Response(
              await gzipJson({
                v: 's1',
                hash: hashLy,
                kind: 'wide',
                format: 'ly',
                pages: ['<svg><g>no-row-ink</g></svg>'],
              }),
              { status: 200 },
            ),
        },
        {
          url: urlLy,
          compact: false,
          makeRes: async () =>
            new Response(
              await gzipJson({
                v: 's1',
                hash: hashLy,
                kind: 'wide',
                format: 'ly',
                pages: ['<svg><g data-row-ink="1"/>truncated'],
              }),
              { status: 200 },
            ),
        },
        {
          url: urlXml,
          compact: false,
          makeRes: async () =>
            new Response('{not-valid-json', {
              status: 200,
              headers: { 'content-type': 'application/json; charset=utf-8' },
            }),
        },
        {
          url: urlXml,
          compact: false,
          makeRes: async () =>
            new Response('<!doctype html><html>SPA</html>', {
              status: 200,
              headers: { 'content-type': 'text/html; charset=utf-8' },
            }),
        },
        {
          url: urlXml,
          compact: false,
          makeRes: async () =>
            new Response(
              JSON.stringify({
                v: 's1',
                hash: hashXml,
                kind: 'wide',
                format: 'xml',
                pages: ['<svg></svg>'],
                layout: makeSampleLayout(1),
              }),
              { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } },
            ),
        },
        {
          url: urlXml,
          compact: false,
          makeRes: async () =>
            new Response(
              JSON.stringify({
                v: 's2',
                hash: hashXml,
                kind: 'wide',
                format: 'xml',
                pages: ['<svg></svg>'],
              }),
              { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } },
            ),
        },
        {
          url: urlXml,
          compact: false,
          makeRes: async () =>
            new Response(
              JSON.stringify({
                v: 's2',
                hash: hashXml,
                kind: 'wide',
                format: 'xml',
                pages: ['<svg></svg>', '<svg></svg>'],
                layout: makeSampleLayout(1), // Mismatched page count
              }),
              { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } },
            ),
        },
        {
          url: urlXml,
          compact: false,
          makeRes: async () =>
            new Response(
              JSON.stringify({
                v: 's2',
                hash: hashXml,
                kind: 'wide',
                format: 'xml',
                pages: ['<svg></svg>'],
                layout: { pages: [{ box: [0, 0, 100, 100] }], rows: [], measures: [], repeats: '' },
              }),
              { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } },
            ),
        },
      ];

      for (const testCase of cases) {
        clearPrecompiledCatalogCache();
        globalThis.fetch = vi.fn(testCase.makeRes) as unknown as typeof fetch;
        expect(await fetchPrecompiledSheet(testCase.url, testCase.compact)).toBeUndefined();
      }
    });

    it('skips .ly when DecompressionStream is unavailable while still decoding native-Brotli XML s2/*.br', async () => {
      Object.defineProperty(globalThis, 'DecompressionStream', {
        configurable: true,
        value: undefined,
      });
      const hashXml = hexHash('ab');
      const pages = ['<svg viewBox="0 0 210 297"><g>br-json</g></svg>'];
      const layout = makeSampleLayout(1);
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === `/api/catalog/precompiled/s2/${hashXml}.wide.br`) {
          return new Response(
            JSON.stringify({ v: 's2', hash: hashXml, kind: 'wide', format: 'xml', pages, layout }),
            { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } },
          );
        }
        return new Response(null, { status: 404 });
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      expect(
        await fetchPrecompiledSheet(`/api/catalog/files/${hexHash('aa')}.ly`, false),
      ).toBeUndefined();
      expect(
        await fetchPrecompiledPlayback(`/api/catalog/files/${hexHash('aa')}.ly`),
      ).toBeUndefined();
      expect(fetchMock).not.toHaveBeenCalled();

      // Native-Brotli XML s2/*.br does NOT depend on DecompressionStream!
      const loadedXml = await fetchPrecompiledSheet(`/api/catalog/files/${hashXml}.mxl`, false);
      expect(loadedXml).toEqual(pages);
      expect(readFollowScore(loadedXml!)).toEqual(layout);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('precompiledSheetLoader', () => {
    it('serves precompiled pages on hit and falls back transparently on 404', async () => {
      const hash = hexHash('8192a3b4');
      const url = `/api/catalog/files/${hash}.ly`;
      const widePages = ['<svg><g data-row-ink="1">precompiled-wide</g></svg>'];
      const wideGz = await gzipJson({
        v: 's1',
        hash,
        kind: 'wide',
        format: 'ly',
        pages: widePages,
      });

      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).endsWith('.wide.bin')) {
          return new Response(wideGz, { status: 200 });
        }
        return new Response(null, { status: 404 });
      }) as unknown as typeof fetch;

      const fallback = vi.fn(async (compact?: boolean) => [
        `<svg><g data-row-ink="1">fallback-${compact ? 'compact' : 'wide'}</g></svg>`,
      ]);
      const loader = precompiledSheetLoader(url, fallback);

      expect(await loader(false)).toEqual(widePages);
      expect(fallback).not.toHaveBeenCalled();

      expect(await loader(true)).toEqual(['<svg><g data-row-ink="1">fallback-compact</g></svg>']);
      expect(fallback).toHaveBeenCalledTimes(1);
      expect(fallback).toHaveBeenCalledWith(true);
    });
  });

  describe('fetchPrecompiledPlayback', () => {
    it('fetches and validates .ly playback packs and skips non-.ly catalog files', async () => {
      const hash = hexHash('92a3b4c5');
      const lyUrl = `/api/catalog/files/${hash}.ly`;
      const mxlUrl = `/api/catalog/files/${hash}.mxl`;
      const { bytes, base64 } = makeSampleMidi(4);

      const gz = await gzipJson({
        v: 'p1',
        hash,
        midiBase64: base64,
        expressionText: '0\t1\tv1\tdynamic\tmf\r\n0.25\t1\tv1\tnote\t60\t',
        ornamentText: '',
        rawAnnotations: [{ bar: 1, num: 0, den: 4 }],
        writtenChords: [{ tick: 0, endTick: 960, chord: { root: 0, kind: 'major', symbol: 'C' } }],
      });

      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === `/api/catalog/precompiled/p1/${hash}.playback.bin`) {
          return new Response(gz, {
            status: 200,
            headers: { 'content-type': 'application/octet-stream' },
          });
        }
        return new Response(null, { status: 404 });
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      // Non-.ly catalog files never hit playback.bin.
      expect(await fetchPrecompiledPlayback(mxlUrl)).toBeUndefined();
      expect(fetchMock).not.toHaveBeenCalled();

      const [packA, packB] = await Promise.all([
        fetchPrecompiledPlayback(lyUrl),
        fetchPrecompiledPlayback(lyUrl),
      ]);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(packA).toBeDefined();
      expect(packB).toBe(packA);
      expect(packA!.hash).toBe(hash);
      expect(Array.from(packA!.midiBytes)).toEqual(Array.from(bytes));
      expect(packA!.expressionText).toBe('0\t1\tv1\tdynamic\tmf\n0.25\t1\tv1\tnote\t60\t');
      expect(packA!.rawAnnotations).toEqual([{ bar: 1, num: 0, den: 4 }]);
      expect(packA!.writtenChords).toEqual([
        { tick: 0, endTick: 960, chord: { root: 0, kind: 'major', symbol: 'C' } },
      ]);
    });

    it('negative-caches 404 and rejects corrupt or non-MIDI playback packs', async () => {
      const hash404 = hexHash('a3b4c5d6');
      const fetch404 = vi.fn(async () => new Response(null, { status: 404 }));
      globalThis.fetch = fetch404 as unknown as typeof fetch;

      expect(await fetchPrecompiledPlayback(`/api/catalog/files/${hash404}.ly`)).toBeUndefined();
      expect(await fetchPrecompiledPlayback(`/api/catalog/files/${hash404}.ly`)).toBeUndefined();
      expect(fetch404).toHaveBeenCalledTimes(1);

      const hashBad = hexHash('b4c5d6e7');
      const urlBad = `/api/catalog/files/${hashBad}.ly`;
      const { base64 } = makeSampleMidi(2);
      const invalidPacks = [
        {
          v: 'p2',
          hash: hashBad,
          midiBase64: base64,
          expressionText: '0\t1\tv1\tdynamic\tp',
          ornamentText: '',
          rawAnnotations: [],
          writtenChords: [],
        },
        {
          v: 'p1',
          hash: hexHash('00'),
          midiBase64: base64,
          expressionText: '0\t1\tv1\tdynamic\tp',
          ornamentText: '',
          rawAnnotations: [],
          writtenChords: [],
        },
        {
          v: 'p1',
          hash: hashBad,
          midiBase64: '!!!not-base64!!!',
          expressionText: '0\t1\tv1\tdynamic\tp',
          ornamentText: '',
          rawAnnotations: [],
          writtenChords: [],
        },
        {
          v: 'p1',
          hash: hashBad,
          midiBase64: btoa('NOT_A_MIDI_HEADER_12345'),
          expressionText: '0\t1\tv1\tdynamic\tp',
          ornamentText: '',
          rawAnnotations: [],
          writtenChords: [],
        },
        {
          v: 'p1',
          hash: hashBad,
          midiBase64: base64,
          expressionText: '',
          ornamentText: '',
          rawAnnotations: [],
          writtenChords: [],
        },
        {
          v: 'p1',
          hash: hashBad,
          midiBase64: base64,
          expressionText: '0\t1\tv1\tdynamic\tp',
          ornamentText: '',
          rawAnnotations: null,
          writtenChords: [],
        },
      ];

      for (const bad of invalidPacks) {
        clearPrecompiledCatalogCache();
        const gz = await gzipJson(bad);
        globalThis.fetch = vi.fn(
          async () => new Response(gz, { status: 200 }),
        ) as unknown as typeof fetch;
        expect(await fetchPrecompiledPlayback(urlBad)).toBeUndefined();
      }
    });
  });

  describe('preparePiece integration', () => {
    it('bypasses lilypondEngine.compile for .ly playback pack hits and loads precompiled sheets', async () => {
      const storage = new MemoryCacheStorage();
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: storage });

      const hash = hexHash('c5d6e7f8');
      const url = `/api/catalog/files/${hash}.ly`;
      const source =
        "\\header { composer = \"Johann Sebastian Bach\" }\n\\score { { c'4 d' e' f' } }";
      const { base64 } = makeSampleMidi(4);
      const ornamentLine = '0\t60\ttrill\t62\t59\t\t\t0.25\t61\tglyph';
      const playbackGz = await gzipJson({
        v: 'p1',
        hash,
        midiBase64: base64,
        expressionText: '0\t1\tv1\tdynamic\tmf\n0\t1\tv1\tnote\t60\t',
        ornamentText: ornamentLine,
        rawAnnotations: [{ bar: 1, num: 0, den: 4 }],
        writtenChords: [{ tick: 0, endTick: 480, chord: { root: 0, kind: 'major', symbol: 'C' } }],
      });
      const widePages = ['<svg><g data-row-ink="1">r2-wide-ly</g></svg>'];
      const wideGz = await gzipJson({
        v: 's1',
        hash,
        kind: 'wide',
        format: 'ly',
        pages: widePages,
      });

      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const reqUrl = String(input);
        if (reqUrl === `/api/catalog/precompiled/p1/${hash}.playback.bin`) {
          return new Response(playbackGz, {
            status: 200,
            headers: { 'content-type': 'application/octet-stream' },
          });
        }
        if (reqUrl === `/api/catalog/precompiled/s1/${hash}.wide.bin`) {
          return new Response(wideGz, {
            status: 200,
            headers: { 'content-type': 'application/octet-stream' },
          });
        }
        return new Response(null, { status: 404 });
      }) as unknown as typeof fetch;

      const compileSpy = vi
        .spyOn(lilypondEngine, 'compile')
        .mockRejectedValue(
          new Error('lilypondEngine.compile must not be called on precompiled playback hit'),
        );
      const fallbackSheetFn = vi.fn(async (compact?: boolean) => [
        `<svg><g data-row-ink="1">wasm-${compact ? 'compact' : 'wide'}</g></svg>`,
      ]);
      const sheetLoaderSpy = vi
        .spyOn(lilypondEngine, 'sheetLoader')
        .mockReturnValue(fallbackSheetFn);

      const piece = await preparePiece('catalog_ly_precompiled_hit', source, null, url);

      expect(compileSpy).not.toHaveBeenCalled();
      expect(piece.scoreMidi.duration).toBeGreaterThan(0);
      expect(piece.rawAnnotations).toEqual([{ bar: 1, num: 0, den: 4 }]);
      expect(piece.writtenChords).toEqual([
        { tick: 0, endTick: 480, chord: { root: 0, kind: 'major', symbol: 'C' } },
      ]);
      expect(piece.ornaments).toHaveLength(1);
      expect(piece.ornaments[0].kind).toBe('trill');
      expect(piece.ornaments[0].period).toBe('baroque');

      // Wide sheet comes from R2 precompiled pack without triggering WASM sheet fallback.
      const loadedWide = await piece.loadPages(false);
      expect(loadedWide).toEqual(widePages);
      expect(fallbackSheetFn).not.toHaveBeenCalled();
      expect(sheetLoaderSpy).toHaveBeenCalledWith(source);

      // Compact sheet returns 404 from R2 -> transparently falls back to LilyPond WASM sheetLoader.
      const loadedCompact = await piece.loadPages(true);
      expect(loadedCompact).toEqual(['<svg><g data-row-ink="1">wasm-compact</g></svg>']);
      expect(fallbackSheetFn).toHaveBeenCalledTimes(1);
      expect(fallbackSheetFn).toHaveBeenCalledWith(true);

      // Playback pack was persisted to local browser playback cache for offline use.
      await vi.waitFor(async () => {
        const playbackCache = storage.bucket(PLAYBACK_CACHE_NAME);
        const keys = await playbackCache.keys();
        expect(keys.some((k) => new URL(k.url).pathname.startsWith(PLAYBACK_CACHE_PREFIX))).toBe(
          true,
        );
      });
    });

    it('falls back to lilypondEngine.compile when .ly playback pack returns 404 or is custom', async () => {
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: undefined });

      const hash = hexHash('d6e7f809');
      const url = `/api/catalog/files/${hash}.ly`;
      const source = "\\score { { g'4 a' b' c'' } }";
      const { midi, bytes } = makeSampleMidi(4);

      const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const compileSpy = vi.spyOn(lilypondEngine, 'compile').mockResolvedValue({
        scoreMidi: midi,
        expressionText: '0\t1\tv1\tdynamic\tf',
        performanceMarks: new Map(),
        midiBytes: bytes,
        ornaments: [],
        ornamentEvents: 0,
        writtenChords: [],
        loadPages: async () => ['<svg><g data-row-ink="1">compiled</g></svg>'],
        rawAnnotations: [],
        compileSec: 0.1,
        method: message('浏览器编译'),
      });

      const piece = await preparePiece('catalog_ly_miss_fallback', source, null, url);
      expect(compileSpy).toHaveBeenCalledTimes(1);
      expect(piece.scoreMidi.duration).toBeGreaterThan(0);
      expect(fetchMock).toHaveBeenCalledWith(`/api/catalog/precompiled/p1/${hash}.playback.bin`);

      // Custom scores never touch precompiled endpoints.
      fetchMock.mockClear();
      compileSpy.mockClear();
      await preparePiece('custom', source + '\n% edited', null, url);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(compileSpy).toHaveBeenCalledTimes(1);
    });

    it('layers catalogListening local disk cache -> precompiled R2 sheet -> OSMD fallback for catalog MusicXML', async () => {
      const storage = new MemoryCacheStorage();
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: storage });

      const hash = hexHash('e7f8091a');
      const url = `/api/catalog/files/${hash}.mxl`;
      const { midi } = makeSampleMidi(4);
      const xmlPages = ['<svg viewBox="0 0 210 297"><g>precompiled-xml</g></svg>'];
      const layout = makeSampleLayout(1);
      const xmlBody = JSON.stringify({
        v: 's2',
        hash,
        kind: 'wide',
        format: 'xml',
        pages: xmlPages,
        layout,
      });

      const fetched: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const reqUrl = String(input);
        fetched.push(reqUrl);
        if (reqUrl === `/api/catalog/precompiled/s2/${hash}.wide.br`) {
          return new Response(xmlBody, {
            status: 200,
            headers: { 'content-type': 'application/json; charset=utf-8' },
          });
        }
        return new Response(null, { status: 404 });
      }) as unknown as typeof fetch;

      const imported: ImportedScoreData = {
        kind: 'musicxml',
        fileName: 'sonata.mxl',
        title: 'Sonata',
        composer: 'Mozart',
        midi,
        rawAnnotations: [],
        musicXmlText: '<score-partwise/>',
        performanceMarks: new Map(),
        ornaments: [],
        writtenChords: [],
        noteCount: 4,
        barCount: 1,
        durationSec: midi.duration,
        tempoBpm: 120,
        timeSig: '4/4',
      };

      const piece = await preparePiece('catalog_xml_precompiled_hit', '', imported, url);
      const loaded = await piece.loadPages(false);
      expect(loaded).toEqual(xmlPages);
      expect(readFollowScore(loaded)).toEqual(layout);
      expect(fetched).toEqual([`/api/catalog/precompiled/s2/${hash}.wide.br`]);

      // Pre-seeded local catalogListening Cache Storage hit takes priority over R2 network fetch.
      const hashLocal = hexHash('f8091a2b');
      const urlLocal = `/api/catalog/files/${hashLocal}.musicxml`;
      const localPages = ['<svg viewBox="0 0 210 297"><g>local-disk-xml</g></svg>'];
      const listeningCache = storage.bucket(LISTENING_CACHE_NAME);
      const pieceUrl = new URL('../../src/engine/piece.ts', import.meta.url).pathname;
      const diskKey = `${pieceUrl}/listening/${hashLocal}.musicxml/Chopin/wide`;
      await listeningCache.put(
        diskKey,
        new Response(await gzipJson({ pages: localPages, layout })),
      );

      fetched.length = 0;
      const pieceLocal = await preparePiece(
        'catalog_xml_local_disk_hit',
        '',
        { ...imported, composer: 'Chopin' },
        urlLocal,
      );
      const loadedLocal = await pieceLocal.loadPages(false);
      expect(loadedLocal).toEqual(localPages);
      expect(readFollowScore(loadedLocal)).toEqual(layout);
      expect(fetched).toHaveLength(0);
    });

    it('still uses precompiledSheetLoader for large (>10,000 note) public catalog scores', async () => {
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: undefined });

      const hash = hexHash('091a2b3c');
      const url = `/api/catalog/files/${hash}.mxl`;
      const { midi } = makeSampleMidi(1);
      // Add >10,000 synthetic notes to trigger the large-score early return in preparePiece.
      const track = midi.tracks[0];
      for (let i = 1; i <= 10_005; i++) {
        track.addNote({ midi: 60 + (i % 12), ticks: i * 10, durationTicks: 10, velocity: 0.7 });
      }
      const pages = ['<svg viewBox="0 0 210 297"><g>large-r2-xml</g></svg>'];
      const layout = makeSampleLayout(1);
      const body = JSON.stringify({ v: 's2', hash, kind: 'wide', format: 'xml', pages, layout });

      const fetchMock = vi.fn(
        async () =>
          new Response(body, {
            status: 200,
            headers: { 'content-type': 'application/json; charset=utf-8' },
          }),
      );
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const imported: ImportedScoreData = {
        kind: 'musicxml',
        fileName: 'liszt_sonata.mxl',
        title: 'Sonata in B minor',
        composer: 'Liszt',
        midi,
        rawAnnotations: [],
        musicXmlText: '<score-partwise/>',
        performanceMarks: new Map(),
        ornaments: [],
        writtenChords: [],
        noteCount: 10_006,
        barCount: 400,
        durationSec: midi.duration,
        tempoBpm: 120,
        timeSig: '4/4',
      };

      const piece = await preparePiece('catalog_xml_large_precompiled', '', imported, url);
      const loaded = await piece.loadPages(false);
      expect(loaded).toEqual(pages);
      expect(readFollowScore(loaded)).toEqual(layout);
      expect(fetchMock).toHaveBeenCalledWith(`/api/catalog/precompiled/s2/${hash}.wide.br`);
    });

    it('falls back to lilypondEngine.compile when precompiled .ly MIDI payload is truncated/corrupt', async () => {
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: undefined });

      const hash = hexHash('10213243');
      const url = `/api/catalog/files/${hash}.ly`;
      const source = "\\score { { c'4 e' g' c'' } }";
      // Starts with valid "MThd" header (>=14 bytes) so decodeMidiBase64 passes,
      // but truncated track payload causes `new Midi(...)` to throw or yield 0 duration.
      const corruptMidiBytes = new Uint8Array([
        0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x01, 0x00, 0x01, 0x01, 0xe0, 0x4d,
        0x54, 0x72, 0x6b, 0x00, 0x00, 0x00, 0xff,
      ]);
      const gz = await gzipJson({
        v: 'p1',
        hash,
        midiBase64: bytesToBase64(corruptMidiBytes),
        expressionText: '0\t1\tv1\tdynamic\tmf',
        ornamentText: '',
        rawAnnotations: [],
        writtenChords: [],
      });
      globalThis.fetch = vi.fn(
        async () => new Response(gz, { status: 200 }),
      ) as unknown as typeof fetch;

      const { midi, bytes } = makeSampleMidi(4);
      const compileSpy = vi.spyOn(lilypondEngine, 'compile').mockResolvedValue({
        scoreMidi: midi,
        expressionText: '0\t1\tv1\tdynamic\tmf',
        performanceMarks: new Map(),
        midiBytes: bytes,
        ornaments: [],
        ornamentEvents: 0,
        writtenChords: [],
        loadPages: async () => ['<svg><g data-row-ink="1">fallback</g></svg>'],
        rawAnnotations: [],
        compileSec: 0.1,
        method: message('浏览器编译'),
      });

      const piece = await preparePiece('catalog_ly_corrupt_midi_fallback', source, null, url);
      expect(compileSpy).toHaveBeenCalledTimes(1);
      expect(piece.scoreMidi.duration).toBeGreaterThan(0);
    });

    it('uses browser playback cache before remote playback pack while still serving precompiled sheets', async () => {
      const storage = new MemoryCacheStorage();
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: storage });

      const hash = hexHash('21324354');
      const url = `/api/catalog/files/${hash}.ly`;
      const source = "\\score { { d'4 f' a' d'' } }";
      const { bytes } = makeSampleMidi(4);

      const digestBytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
      const sourceHash = Array.from(new Uint8Array(digestBytes), (v) =>
        v.toString(16).padStart(2, '0'),
      ).join('');
      const entry = new FormData();
      entry.set('midi', new Blob([bytes]));
      entry.set('expression', '0\t1\tv1\tdynamic\tp');
      entry.set('chords', '[]');
      entry.set('ornaments', '[]');
      entry.set('arpeggios', '[]');
      await storage
        .bucket(PLAYBACK_CACHE_NAME)
        .put(
          PLAYBACK_CACHE_PREFIX + sourceHash,
          new Response(entry, { headers: { Date: new Date().toUTCString() } }),
        );

      const widePages = ['<svg><g data-row-ink="1">precompiled-from-r2</g></svg>'];
      const wideGz = await gzipJson({
        v: 's1',
        hash,
        kind: 'wide',
        format: 'ly',
        pages: widePages,
      });
      const fetched: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const reqUrl = String(input);
        fetched.push(reqUrl);
        if (reqUrl === `/api/catalog/precompiled/s1/${hash}.wide.bin`) {
          return new Response(wideGz, { status: 200 });
        }
        return new Response(null, { status: 404 });
      }) as unknown as typeof fetch;

      const compileSpy = vi
        .spyOn(lilypondEngine, 'compile')
        .mockRejectedValue(new Error('compile should not run on browser playback cache hit'));

      const piece = await preparePiece('catalog_ly_browser_cache_hit', source, null, url);
      expect(compileSpy).not.toHaveBeenCalled();
      expect(fetched).toEqual([]); // Did not fetch .playback.bin because local playback cache hit.

      const pages = await piece.loadPages(false);
      expect(pages).toEqual(widePages);
      expect(fetched).toEqual([`/api/catalog/precompiled/s1/${hash}.wide.bin`]);
    });
  });
});
