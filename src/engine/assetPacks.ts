import { LocalizedError, type MessageKey } from '../i18n';
import { NAVIGATE_EVENT } from '../navigation';
import { trackAssetDownload } from '../lib/analytics';
import sources from './assetSources.json';

interface Pack {
  revision: string;
  size: number;
  chunkSize: number;
  stride: number;
  parts: string[];
}

export const ASSET_PACK_CACHE_NAME = 'pianora-asset-packs-v1';
const DEFAULT_SUPERSEDED_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const STORAGE_COOLDOWN_MS = 60 * 1000;

export class AssetDownloadError extends LocalizedError {
  readonly status?: number;
  readonly offline: boolean;

  constructor(key: MessageKey, options?: { status?: number; offline?: boolean }) {
    super(key);
    this.status = options?.status;
    this.offline = Boolean(options?.offline);
  }
}

export interface PruneAssetPacksOptions {
  immediate?: boolean;
  maxAgeMs?: number;
  now?: number;
}

// Keep the chunk hashes in their own build-versioned module. Only clients
// using a soundfont or model need the list, and an open tab keeps its release.
const manifests = import.meta.glob<Record<string, Pack>>('/public/packs/manifest.json', {
  import: 'default',
});
const loadManifest = Object.values(manifests)[0];
export const ortWasmPath = '/ort/ort-wasm-simd-threaded.jsep.wasm';
const defaultPaths = [sources.abbey.path];
interface PartRead {
  bytes: Uint8Array<ArrayBuffer>;
  fromCache: boolean;
}

export interface PartProgress {
  cached: number;
  fetched: number;
  total: number;
}

export type AssetProgress = (loaded: number, total: number, parts?: PartProgress) => void;

const MAX_CONCURRENT_NETWORK_FETCHES = 2;
const NETWORK_RETRY_DELAYS_MS = [150, 450];
const STREAM_PROGRESS_INTERVAL_MS = 80;

type WireProgress = (loadedBytes: number, totalBytes: number) => void;

const jobs = new Map<string, Promise<PartRead>>();
const partProgressListeners = new Map<string, Set<WireProgress>>();
let activeNetworkFetches = 0;
const networkFetchQueue: Array<() => void> = [];
let activeReads = 0;
let cacheSource: CacheStorage | undefined;
let cachePromise: Promise<Cache | undefined> | undefined;
let storageCooldownUntil = 0;
let inflightPrune: Promise<number> | null = null;
const idlePruneCaches = new WeakSet<CacheStorage>();

function diskCache(): Promise<Cache | undefined> {
  if (typeof caches === 'undefined') return Promise.resolve(undefined);
  if (cacheSource !== caches) {
    cacheSource = caches;
    cachePromise = undefined;
    storageCooldownUntil = 0;
  }
  if (!cachePromise) {
    cachePromise = Promise.resolve()
      .then(() => caches.open(ASSET_PACK_CACHE_NAME))
      .catch(() => undefined);
  }
  return cachePromise;
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { name?: string; code?: number };
  return (
    candidate.name === 'QuotaExceededError' ||
    candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    candidate.code === 22 ||
    candidate.code === 1014
  );
}

function isHtmlContentType(contentType: string | null): boolean {
  return /\btext\/html\b|\bapplication\/xhtml\+xml\b/i.test(contentType ?? '');
}

function parseResponseDateMs(response: Response | undefined): number {
  const raw = response?.headers.get('date');
  if (!raw) return Number.NaN;
  return Date.parse(raw);
}

function makePackResponse(bytes: Uint8Array<ArrayBuffer>): Response {
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/octet-stream',
      Date: new Date().toUTCString(),
    },
  });
}

export function partUrl(path: string, digest: string) {
  const dir = path.startsWith('/performance-packs/') ? '/performance-packs/' : '/packs/';
  return dir + path.slice(path.lastIndexOf('/') + 1) + '-' + digest + '.pack';
}

function currentOrigin(): string {
  return typeof location !== 'undefined' && location.origin ? location.origin : 'http://localhost';
}

async function loadExpectedPackSets(): Promise<{
  packs: Set<string> | null;
  performancePacks: Set<string> | null;
}> {
  const [packsManifest, graphsModule] = await Promise.all([
    loadManifest ? loadManifest().catch(() => undefined) : Promise.resolve(undefined),
    import('./performance/graphs.json').catch(() => undefined),
  ]);

  let packs: Set<string> | null = null;
  if (packsManifest && typeof packsManifest === 'object') {
    packs = new Set<string>();
    for (const [path, pack] of Object.entries(packsManifest)) {
      for (const hash of pack?.parts ?? []) {
        packs.add(partUrl(path, hash));
      }
    }
  }

  let performancePacks: Set<string> | null = null;
  const graphs = (graphsModule?.default ?? graphsModule) as Record<string, Pack> | undefined;
  if (graphs && typeof graphs === 'object') {
    performancePacks = new Set<string>();
    for (const [name, pack] of Object.entries(graphs)) {
      for (const hash of pack?.parts ?? []) {
        performancePacks.add(partUrl('/performance-packs/' + name, hash));
      }
    }
  }

  return { packs, performancePacks };
}

/**
 * Prunes obsolete `/packs/*` and `/performance-packs/*` entries from
 * `pianora-asset-packs-v1` that are no longer referenced by the active
 * `public/packs/manifest.json` or `src/engine/performance/graphs.json`.
 *
 * Safe to run on idle across all platforms (desktop, mobile, iOS, Safari,
 * workers) without requiring desktop unmetered `/studio` warmup.
 */
export async function pruneSupersededAssetPacks(options?: PruneAssetPacksOptions): Promise<number> {
  const run = async (): Promise<number> => {
    if (typeof caches === 'undefined') return 0;
    try {
      if (typeof caches.has === 'function' && !(await caches.has(ASSET_PACK_CACHE_NAME))) {
        return 0;
      }
      const cache = await diskCache();
      if (!cache) return 0;
      const keys = await cache.keys();
      if (!keys.length) return 0;

      const { packs, performancePacks } = await loadExpectedPackSets();
      if (!packs && !performancePacks) return 0;

      const immediate = Boolean(options?.immediate);
      const now = options?.now ?? Date.now();
      const maxAgeMs = options?.maxAgeMs ?? DEFAULT_SUPERSEDED_MAX_AGE_MS;
      const cutoff = now - maxAgeMs;
      const origin = currentOrigin();
      let deleted = 0;

      for (const key of keys) {
        let pathname: string;
        try {
          pathname = new URL(key.url, origin).pathname;
        } catch {
          continue;
        }
        const isSupersededPack = Boolean(
          packs && pathname.startsWith('/packs/') && !packs.has(pathname),
        );
        const isSupersededPerf = Boolean(
          performancePacks &&
            pathname.startsWith('/performance-packs/') &&
            !performancePacks.has(pathname),
        );
        if (!isSupersededPack && !isSupersededPerf) continue;

        if (immediate) {
          if (await cache.delete(key).catch(() => false)) deleted++;
          continue;
        }
        const entry = await cache.match(key).catch(() => undefined);
        const date = parseResponseDateMs(entry);
        // Treat missing or invalid Date headers (`NaN`) as expired so orphan entries cannot live forever.
        if (!Number.isFinite(date) || date < cutoff) {
          if (await cache.delete(key).catch(() => false)) deleted++;
        }
      }

      if (deleted > 0) storageCooldownUntil = 0;
      return deleted;
    } catch {
      return 0;
    }
  };

  if (options?.immediate || options?.maxAgeMs !== undefined || options?.now !== undefined) {
    return run();
  }
  if (!inflightPrune) {
    inflightPrune = run().finally(() => {
      inflightPrune = null;
    });
  }
  return inflightPrune;
}

/**
 * Schedules a one-time-per-session idle cleanup of superseded asset packs on
 * every platform (including mobile/iOS/Safari), independent of `/studio`.
 */
export function scheduleIdleAssetPackPrune(delayMs = 8000): void {
  if (typeof caches === 'undefined') return;
  if (idlePruneCaches.has(caches)) return;
  idlePruneCaches.add(caches);
  const run = () => {
    void pruneSupersededAssetPacks();
  };
  const timer = setTimeout(() => {
    const idleApi = globalThis as typeof globalThis & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
    };
    if (typeof idleApi.requestIdleCallback === 'function') {
      idleApi.requestIdleCallback(run, { timeout: 5000 });
    } else {
      run();
    }
  }, delayMs);
  if (typeof timer === 'object' && timer !== null && 'unref' in timer) {
    (timer as { unref?: () => void }).unref?.();
  }
}

async function evictOldestAssetPackEntries(cache: Cache, excludeUrl: string): Promise<number> {
  const keys = await cache.keys().catch(() => [] as readonly Request[]);
  if (!keys.length) return 0;
  const origin = currentOrigin();
  const excludedPath = new URL(excludeUrl, origin).pathname;
  const activePaths = new Set<string>([excludedPath]);
  for (const jobUrl of jobs.keys()) {
    try {
      activePaths.add(new URL(jobUrl, origin).pathname);
    } catch {
      // Ignore malformed job URLs.
    }
  }

  const candidates: { key: Request; timestamp: number }[] = [];
  for (const key of keys) {
    let pathname: string;
    try {
      pathname = new URL(key.url, origin).pathname;
    } catch {
      continue;
    }
    if (!pathname.startsWith('/packs/') && !pathname.startsWith('/performance-packs/')) continue;
    if (activePaths.has(pathname)) continue;
    const entry = await cache.match(key).catch(() => undefined);
    const date = parseResponseDateMs(entry);
    candidates.push({
      key,
      // Missing/invalid timestamps are evicted first.
      timestamp: Number.isFinite(date) ? date : Number.NEGATIVE_INFINITY,
    });
  }

  candidates.sort((a, b) => a.timestamp - b.timestamp);
  const target = Math.max(1, Math.ceil(candidates.length * 0.25));
  let deleted = 0;
  for (const item of candidates.slice(0, target)) {
    if (await cache.delete(item.key).catch(() => false)) deleted++;
  }
  return deleted;
}

const IS_LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

function isRetryableHttpStatus(status: number): boolean {
  return (
    status === 408 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    (status >= 520 && status <= 525)
  );
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withNetworkSlot<T>(task: () => Promise<T>): Promise<T> {
  const run = () => {
    activeNetworkFetches++;
    return task().finally(() => {
      activeNetworkFetches--;
      networkFetchQueue.shift()?.();
    });
  };
  if (activeNetworkFetches < MAX_CONCURRENT_NETWORK_FETCHES) {
    return run();
  }
  return new Promise<void>((resolve) => {
    networkFetchQueue.push(resolve);
  }).then(run);
}

function subscribePartProgress(url: string, listener: WireProgress): () => void {
  let set = partProgressListeners.get(url);
  if (!set) {
    set = new Set();
    partProgressListeners.set(url, set);
  }
  set.add(listener);
  return () => {
    const cur = partProgressListeners.get(url);
    if (!cur) return;
    cur.delete(listener);
    if (cur.size === 0) partProgressListeners.delete(url);
  };
}

function notifyPartProgress(url: string, loadedBytes: number, totalBytes: number): void {
  const set = partProgressListeners.get(url);
  if (!set || set.size === 0) return;
  for (const listener of set) {
    try {
      listener(loadedBytes, totalBytes);
    } catch {
      // Ignore subscriber errors during progress reporting.
    }
  }
}

async function readResponseBytes(
  response: Response,
  url?: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const hasListeners = Boolean(url && (partProgressListeners.get(url)?.size ?? 0) > 0);
  if (!hasListeners || !response.body || typeof response.body.getReader !== 'function') {
    return new Uint8Array(await response.arrayBuffer());
  }
  const contentLength = Number(response.headers.get('content-length'));
  const knownTotal = Number.isSafeInteger(contentLength) && contentLength > 0 ? contentLength : 0;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  let lastEmitMs = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      chunks.push(value);
      received += value.byteLength;
      const now = performance.now();
      if (now - lastEmitMs >= STREAM_PROGRESS_INTERVAL_MS) {
        lastEmitMs = now;
        notifyPartProgress(url!, received, knownTotal);
      }
    }
  } catch (err) {
    await reader.cancel().catch(() => {});
    throw err;
  } finally {
    reader.releaseLock();
  }
  if (received > 0) {
    notifyPartProgress(url!, received, knownTotal || received);
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function validatePackResponse(response: Response): void {
  if (response.status === 429) {
    throw new AssetDownloadError('操作过于频繁，请在一分钟后重试。', { status: 429 });
  }
  if (
    !response.ok ||
    response.status !== 200 ||
    isHtmlContentType(response.headers.get('content-type'))
  ) {
    throw new LocalizedError('下载分块失败');
  }
}

async function verified(
  response: Response,
  digest: string,
  url?: string,
): Promise<Uint8Array<ArrayBuffer>> {
  validatePackResponse(response);
  const bytes = await readResponseBytes(response, url);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (!hash.every((v, i) => v === parseInt(digest.slice(i * 2, i * 2 + 2), 16)))
    throw new LocalizedError('资源分块校验失败');
  return bytes;
}

async function readCachedPart(response: Response): Promise<Uint8Array<ArrayBuffer>> {
  validatePackResponse(response);
  return new Uint8Array(await response.arrayBuffer());
}

async function putPackWithRetry(
  cache: Cache,
  url: string,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<boolean> {
  try {
    await cache.put(url, makePackResponse(bytes));
    storageCooldownUntil = 0;
    return true;
  } catch (err) {
    if (!isQuotaExceededError(err)) {
      storageCooldownUntil = Date.now() + STORAGE_COOLDOWN_MS;
      return false;
    }
    let reclaimed = await pruneSupersededAssetPacks({ immediate: true });
    if (reclaimed === 0) {
      reclaimed = await evictOldestAssetPackEntries(cache, url);
    }
    if (reclaimed > 0) {
      try {
        await cache.put(url, makePackResponse(bytes));
        storageCooldownUntil = 0;
        return true;
      } catch {
        // Still out of quota after pruning; back off temporarily instead of sticking permanently.
      }
    }
    storageCooldownUntil = Date.now() + STORAGE_COOLDOWN_MS;
    return false;
  }
}

async function fetchAndVerifyPart(
  url: string,
  digest: string,
  background: boolean,
  canWriteCache: boolean,
): Promise<Uint8Array<ArrayBuffer>> {
  return withNetworkSlot(async () => {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(url, {
          cache: canWriteCache ? 'no-store' : 'default',
          priority: background ? 'low' : 'auto',
        });
        if (isRetryableHttpStatus(response.status) && attempt < NETWORK_RETRY_DELAYS_MS.length) {
          void response.body?.cancel?.().catch(() => {});
          await sleepMs(NETWORK_RETRY_DELAYS_MS[attempt]);
          continue;
        }
        return await verified(response, digest, url);
      } catch (error) {
        if (error instanceof AssetDownloadError || error instanceof LocalizedError) {
          throw error;
        }
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          throw new AssetDownloadError('离线所需资源尚未下载完整，请联网继续。', { offline: true });
        }
        if (attempt < NETWORK_RETRY_DELAYS_MS.length) {
          await sleepMs(NETWORK_RETRY_DELAYS_MS[attempt]);
          continue;
        }
        throw error;
      }
    }
  });
}

async function readPart(
  url: string,
  digest: string,
  background: boolean,
  bypassCache = false,
): Promise<PartRead> {
  const cache = await diskCache();
  const canWriteCache = Boolean(cache) && Date.now() >= storageCooldownUntil;
  if (!bypassCache) {
    const hit = await cache?.match(url).catch(() => undefined);
    if (hit) {
      try {
        return { bytes: await readCachedPart(hit), fromCache: true };
      } catch {
        await cache?.delete(url).catch(() => {});
      }
    }
  }
  const bytes = await fetchAndVerifyPart(url, digest, background, canWriteCache);
  if (cache && Date.now() >= storageCooldownUntil) {
    await putPackWithRetry(cache, url, bytes);
  }
  return { bytes, fromCache: false };
}

function part(path: string, digest: string, background: boolean) {
  const url = partUrl(path, digest);
  const pending = jobs.get(url);
  if (pending) return pending;
  const read = () => readPart(url, digest, background);
  // Another tab may already be filling this content-addressed cache entry.
  const download =
    typeof navigator !== 'undefined' && navigator.locks
      ? navigator.locks.request('pianora:' + url, read).then((bytes) => bytes)
      : read();
  const promise = download.finally(() => jobs.delete(url));
  jobs.set(url, promise);
  return promise;
}

function refetchPart(path: string, digest: string, background: boolean): Promise<PartRead> {
  const url = partUrl(path, digest);
  const read = () => readPart(url, digest, background, true);
  return typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request('pianora:' + url, read).then((bytes) => bytes)
    : read();
}

export async function packedAsset(url: string) {
  scheduleIdleAssetPackPrune();
  if (!loadManifest || !globalThis.crypto?.subtle || typeof DecompressionStream === 'undefined')
    return;
  const request = new URL(url, currentOrigin());
  // Builds without packs and stale tabs can still use the original release URL.
  const packs = await loadManifest().catch(() => undefined);
  const pack = packs?.[request.pathname];
  if (!pack) return;
  if (request.searchParams.get('rev') !== pack.revision && request.pathname !== ortWasmPath) return;
  return { path: request.pathname, pack };
}

/**
 * Read-only check returning the subset of URLs whose packed chunks are all
 * present in the `pianora-asset-packs-v1` Cache Storage bucket.
 */
export async function getCachedAssetUrls(urls: readonly string[]): Promise<Set<string>> {
  const cached = new Set<string>();
  if (!urls.length || typeof caches === 'undefined') return cached;
  scheduleIdleAssetPackPrune();
  try {
    if (typeof caches.has === 'function' && !(await caches.has(ASSET_PACK_CACHE_NAME))) {
      return cached;
    }
    const cache = await caches.open(ASSET_PACK_CACHE_NAME);
    const keys = await cache.keys();
    if (!keys.length) return cached;
    const cachedPaths = new Set<string>();
    for (const req of keys) {
      try {
        cachedPaths.add(new URL(req.url).pathname);
      } catch {
        // Ignore malformed cache keys.
      }
    }
    await Promise.all(
      urls.map(async (url) => {
        const packed = await packedAsset(url);
        if (!packed || !packed.pack.parts.length) return;
        const allPresent = packed.pack.parts.every((digest) =>
          cachedPaths.has(partUrl(packed.path, digest)),
        );
        if (allPresent) cached.add(url);
      }),
    );
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
  return cached;
}

function assetGroupForPath(path: string): 'rubato' | 'soundfont' | 'lilypond' | null {
  const lower = path.toLowerCase();
  if (lower.includes('soundfont') || lower.endsWith('.sf2') || lower.endsWith('.sf3'))
    return 'soundfont';
  if (lower.includes('rubato')) return 'rubato';
  if (lower.includes('lilypond')) return 'lilypond';
  return null;
}

async function decompressChunk(
  bytes: Uint8Array<ArrayBuffer>,
  expectedLength: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const source = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  const stream = source.pipeThrough(new DecompressionStream('gzip'));
  const raw = new Uint8Array(await new Response(stream).arrayBuffer());
  if (raw.length !== expectedLength) throw new LocalizedError('资源分块长度不匹配');
  return raw;
}

function deinterleaveStride4(
  raw: Uint8Array,
  output: Uint8Array,
  offset: number,
  length: number,
): void {
  const fullWords = length >>> 2;
  const rem = length & 3;
  const s1 = fullWords + (rem > 0 ? 1 : 0);
  const s2 = s1 + fullWords + (rem > 1 ? 1 : 0);
  const s3 = s2 + fullWords + (rem > 2 ? 1 : 0);

  if (fullWords > 0) {
    if (IS_LITTLE_ENDIAN && ((output.byteOffset + offset) & 3) === 0) {
      const out32 = new Uint32Array(output.buffer, output.byteOffset + offset, fullWords);
      for (let w = 0; w < fullWords; w++) {
        out32[w] = raw[w] | (raw[s1 + w] << 8) | (raw[s2 + w] << 16) | (raw[s3 + w] << 24);
      }
    } else {
      let dst = offset;
      for (let w = 0; w < fullWords; w++, dst += 4) {
        output[dst] = raw[w];
        output[dst + 1] = raw[s1 + w];
        output[dst + 2] = raw[s2 + w];
        output[dst + 3] = raw[s3 + w];
      }
    }
  }

  const tail = offset + (fullWords << 2);
  if (rem > 0) output[tail] = raw[fullWords];
  if (rem > 1) output[tail + 1] = raw[s1 + fullWords];
  if (rem > 2) output[tail + 2] = raw[s2 + fullWords];
}

export async function unpackAsset(
  { path, pack }: { path: string; pack: Pack },
  progress?: AssetProgress,
  signal?: AbortSignal,
  readPart = part,
) {
  scheduleIdleAssetPackPrune();
  const startedAt = performance.now();
  const group = assetGroupForPath(path);
  const isDefaultReadPart = readPart === part;
  activeReads++;
  try {
    const output = new Uint8Array(pack.size);
    let loaded = 0;
    let maxReportedLoaded = 0;
    let lastStreamProgressMs = 0;
    const inFlightEst = new Float64Array(pack.parts.length);
    let cached = 0;
    let fetched = 0;
    let next = 0;
    let failed = false;
    const emitProgress = (force: boolean) => {
      if (!progress || failed) return;
      let est = loaded;
      for (let i = 0; i < inFlightEst.length; i++) est += inFlightEst[i];
      const clamped = Math.min(pack.size, Math.max(maxReportedLoaded, Math.floor(est)));
      if (!force) {
        if (clamped <= maxReportedLoaded) return;
        const now = performance.now();
        if (now - lastStreamProgressMs < STREAM_PROGRESS_INTERVAL_MS) return;
        lastStreamProgressMs = now;
      }
      maxReportedLoaded = clamped;
      progress(clamped, pack.size, { cached, fetched, total: pack.parts.length });
    };
    async function read() {
      while (!failed && next < pack.parts.length) {
        signal?.throwIfAborted();
        const index = next++;
        const digest = pack.parts[index];
        const offset = index * pack.chunkSize;
        const length = Math.min(pack.chunkSize, pack.size - offset);
        const unsubProgress =
          isDefaultReadPart && progress
            ? subscribePartProgress(partUrl(path, digest), (wireLoaded, wireTotal) => {
                if (failed || wireLoaded <= 0) return;
                const frac =
                  wireTotal > 0
                    ? Math.min(0.95, wireLoaded / wireTotal)
                    : Math.min(0.9, wireLoaded / Math.max(1, length));
                const est = Math.min(Math.max(0, length - 1), Math.floor(frac * length));
                if (est > inFlightEst[index]) {
                  inFlightEst[index] = est;
                  emitProgress(false);
                }
              })
            : undefined;
        let partResult: PartRead;
        try {
          partResult = await readPart(path, digest, false);
        } finally {
          unsubProgress?.();
        }
        signal?.throwIfAborted();
        let raw: Uint8Array<ArrayBuffer>;
        try {
          raw = await decompressChunk(partResult.bytes, length);
        } catch (err) {
          signal?.throwIfAborted();
          if (failed) return;
          if (!partResult.fromCache) throw err;
          const cache = await diskCache();
          await cache?.delete(partUrl(path, digest)).catch(() => {});
          signal?.throwIfAborted();
          partResult = isDefaultReadPart
            ? await refetchPart(path, digest, false)
            : await readPart(path, digest, false);
          signal?.throwIfAborted();
          raw = await decompressChunk(partResult.bytes, length);
        }
        if (pack.stride === 1) output.set(raw, offset);
        else if (pack.stride === 4) deinterleaveStride4(raw, output, offset, length);
        else {
          let src = 0;
          for (let lane = 0; lane < pack.stride; lane++)
            for (let i = lane; i < length; i += pack.stride) output[offset + i] = raw[src++];
        }
        if (failed) return;
        inFlightEst[index] = 0;
        loaded += length;
        if (partResult.fromCache) cached++;
        else fetched++;
        emitProgress(true);
      }
    }
    try {
      const hwConcurrency =
        (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 0) || 4;
      const workers = Math.min(pack.parts.length, Math.max(2, Math.min(6, hwConcurrency)));
      await Promise.all(Array.from({ length: workers }, () => read()));
      if (group) {
        trackAssetDownload({
          assetGroup: group,
          fromCache: fetched === 0,
          outcome: 'success',
          durationMs: performance.now() - startedAt,
        });
      }
    } catch (err) {
      if (group && !signal?.aborted) {
        trackAssetDownload({
          assetGroup: group,
          fromCache: false,
          outcome: 'error',
          durationMs: performance.now() - startedAt,
        });
      }
      throw err;
    } finally {
      failed = true;
    }
    return output;
  } finally {
    activeReads--;
  }
}

interface Connection extends EventTarget {
  saveData?: boolean;
  effectiveType?: string;
  type?: string;
}

export async function warmPerformanceAssets() {
  // Always schedule superseded pack cleanup on idle across all platforms (including mobile/iOS/Safari),
  // even when speculative prefetching is ineligible.
  scheduleIdleAssetPackPrune(3500);
  if (!loadManifest) return;
  const packs = await loadManifest();
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  let disposed = false;
  let running = false;
  let timer = 0;
  let idle = 0;
  let index = 0;
  let initialized = false;
  let failures = 0;
  const queue = defaultPaths.flatMap((path) =>
    (packs[path]?.parts ?? []).map((digest) => ({ path, digest })),
  );
  const eligible = () =>
    !disposed &&
    Date.now() >= storageCooldownUntil &&
    failures < 3 &&
    !!globalThis.crypto?.subtle &&
    typeof DecompressionStream !== 'undefined' &&
    document.visibilityState === 'visible' &&
    navigator.onLine &&
    !connection?.saveData &&
    !['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '') &&
    connection?.type !== 'cellular' &&
    // Some mobile browsers report a cellular link as effectiveType "4g" even on Wi-Fi.
    // Only speculate on touch devices when the browser identifies an unmetered link.
    (!matchMedia('(pointer: coarse)').matches ||
      ['wifi', 'ethernet'].includes(connection?.type ?? ''));
  function schedule(delay = 250) {
    clearTimeout(timer);
    if (idle) window.cancelIdleCallback(idle);
    if (running || !eligible() || index >= queue.length) return;
    timer = window.setTimeout(() => {
      if ('requestIdleCallback' in window)
        idle = window.requestIdleCallback(() => {
          idle = 0;
          void warm();
        });
      else void warm();
    }, delay);
  }
  async function warm() {
    if (!eligible()) return;
    if (activeReads) {
      schedule(750);
      return;
    }
    running = true;
    let retry = false;
    try {
      const cache = await diskCache();
      if (!cache) {
        index = queue.length;
        return;
      }
      if (!initialized) {
        initialized = true;
        await pruneSupersededAssetPacks();
      }
      if (index % 8 === 0) {
        const estimate = await navigator.storage?.estimate?.();
        // Leave room for a recent generation and the next application update.
        if (estimate?.quota && estimate.quota - (estimate.usage ?? 0) < 32 * 1024 * 1024) {
          index = queue.length;
          return;
        }
      }
      if (!eligible() || activeReads) return;
      const { path, digest } = queue[index];
      // keys() checks for a completed entry without loading its multi-MB body.
      if (!(await cache.keys(partUrl(path, digest))).length) await part(path, digest, true);
      index++;
      failures = 0;
    } catch {
      failures++;
      retry = true;
    } finally {
      running = false;
      schedule(retry ? 30000 : 50);
    }
  }
  const resume = () => schedule(1000);
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('online', resume);
  window.addEventListener(NAVIGATE_EVENT, resume);
  window.addEventListener('popstate', resume);
  connection?.addEventListener('change', resume);
  schedule(3500);
  return () => {
    disposed = true;
    clearTimeout(timer);
    if (idle) window.cancelIdleCallback(idle);
    document.removeEventListener('visibilitychange', resume);
    window.removeEventListener('online', resume);
    window.removeEventListener(NAVIGATE_EVENT, resume);
    window.removeEventListener('popstate', resume);
    connection?.removeEventListener('change', resume);
  };
}
