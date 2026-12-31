import {
  PRECOMPILED_PLAYBACK_VERSION,
  PRECOMPILED_ROUTE_PREFIX,
  PRECOMPILED_SHEET_VERSION,
  PRECOMPILED_XML_SHEET_VERSION,
  parseCatalogFileUrl,
  precompiledPlaybackUrl,
  precompiledSheetUrl,
  precompiledXmlSheetUrl,
  type PrecompiledSheetKind,
} from '../../catalog/precompiled.mjs';
import type { RawArpeggioAnnotation } from './arpeggio';
import { registerFollowScore, type FollowScore } from './followScore';
import type { WrittenChord } from './harmony';
import { sheetLayouts, type SheetLoader } from './sheetLayout';

export {
  PRECOMPILED_PLAYBACK_VERSION,
  PRECOMPILED_ROUTE_PREFIX,
  PRECOMPILED_SHEET_VERSION,
  PRECOMPILED_XML_SHEET_VERSION,
  precompiledPlaybackUrl,
  precompiledSheetUrl,
  precompiledXmlSheetUrl,
  type PrecompiledSheetKind,
};

export interface CatalogFileInfo {
  hash: string;
  ext: string;
  format: 'ly' | 'xml';
}

export interface PrecompiledSheetPack {
  v: typeof PRECOMPILED_SHEET_VERSION | typeof PRECOMPILED_XML_SHEET_VERSION;
  hash: string;
  kind: PrecompiledSheetKind;
  format: 'ly' | 'xml';
  pages: string[];
  layout?: FollowScore;
}

export interface PrecompiledPlaybackPack {
  v: typeof PRECOMPILED_PLAYBACK_VERSION;
  hash: string;
  midiBase64: string;
  midiBytes: Uint8Array<ArrayBuffer>;
  expressionText: string;
  ornamentText: string;
  rawAnnotations: RawArpeggioAnnotation[];
  writtenChords: WrittenChord[];
}

interface PackCache<T> {
  lru: Map<string, T>;
  missing: Set<string>;
  inflight: Map<string, Promise<T | undefined>>;
  maxLru: number;
}

const MAX_MISSING_ENTRIES = 1024;

const sheetCache: PackCache<string[]> = {
  lru: new Map(),
  missing: new Set(),
  inflight: new Map(),
  maxLru: 6,
};

const playbackCache: PackCache<PrecompiledPlaybackPack> = {
  lru: new Map(),
  missing: new Set(),
  inflight: new Map(),
  maxLru: 4,
};

export function extractCatalogFile(url?: string): CatalogFileInfo | null {
  const parsed = parseCatalogFileUrl(url);
  if (!parsed) return null;
  return { hash: parsed.hash, ext: parsed.ext, format: parsed.format };
}

export function clearPrecompiledCatalogCache(): void {
  for (const cache of [sheetCache, playbackCache]) {
    cache.lru.clear();
    cache.missing.clear();
    cache.inflight.clear();
  }
}

export function peekPrecompiledSheet(
  url: string | undefined,
  compact: boolean,
): string[] | undefined {
  const file = extractCatalogFile(url);
  if (!file) return undefined;
  return getLru(sheetCache.lru, `${file.hash}:${compact ? 'compact' : 'wide'}`);
}

function getLru<V>(map: Map<string, V>, key: string): V | undefined {
  const hit = map.get(key);
  if (hit === undefined) return undefined;
  map.delete(key);
  map.set(key, hit);
  return hit;
}

function setLru<V>(map: Map<string, V>, key: string, value: V, max: number): void {
  map.delete(key);
  map.set(key, value);
  while (map.size > max) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

function rememberMissing(set: Set<string>, key: string): void {
  set.delete(key);
  set.add(key);
  while (set.size > MAX_MISSING_ENTRIES) {
    const oldest = set.values().next().value;
    if (oldest === undefined) break;
    set.delete(oldest);
  }
}

function waitWithSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  signal.throwIfAborted();
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(signal.reason ?? new DOMException('The operation was aborted.', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

async function readGzipJson(response: Response): Promise<unknown> {
  if (!response.body) return undefined;
  if ((response.headers.get('content-type') ?? '').includes('text/html')) return undefined;
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

async function readNativeJson(response: Response): Promise<unknown> {
  if ((response.headers.get('content-type') ?? '').includes('text/html')) return undefined;
  return response.json();
}

function isValidFollowScore(layout: unknown, pageCount: number): layout is FollowScore {
  if (!layout || typeof layout !== 'object') return false;
  const candidate = layout as Partial<FollowScore>;
  return (
    Array.isArray(candidate.pages) &&
    candidate.pages.length === pageCount &&
    Array.isArray(candidate.rows) &&
    candidate.rows.length > 0 &&
    Array.isArray(candidate.measures) &&
    candidate.measures.length > 0 &&
    candidate.rows.every((row) => Boolean(candidate.pages?.[row.page]))
  );
}

function decodeMidiBase64(b64: string): Uint8Array<ArrayBuffer> | undefined {
  try {
    const binary = atob(b64);
    if (binary.length < 14) return undefined;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    // Standard MIDI File header magic: "MThd"
    if (bytes[0] !== 0x4d || bytes[1] !== 0x54 || bytes[2] !== 0x68 || bytes[3] !== 0x64) {
      return undefined;
    }
    return bytes;
  } catch {
    return undefined;
  }
}

function validateSheetPack(
  raw: unknown,
  hash: string,
  kind: PrecompiledSheetKind,
  format: 'ly' | 'xml',
): string[] | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const pack = raw as Partial<PrecompiledSheetPack>;
  const expectedVersion =
    format === 'xml' ? PRECOMPILED_XML_SHEET_VERSION : PRECOMPILED_SHEET_VERSION;
  if (pack.v !== expectedVersion || pack.hash !== hash) return undefined;
  if (format === 'xml') {
    if (pack.kind !== kind || pack.format !== 'xml') return undefined;
  } else {
    if (pack.kind !== undefined && pack.kind !== kind) return undefined;
    if (pack.format !== undefined && pack.format !== format) return undefined;
  }
  const pages = pack.pages;
  if (!Array.isArray(pages) || pages.length === 0) return undefined;
  if (!pages.every((page) => typeof page === 'string' && page.includes('</svg>'))) return undefined;
  if (format === 'ly') {
    if (!pages.some((page) => page.includes('data-row-ink'))) return undefined;
    if (isValidFollowScore(pack.layout, pages.length)) {
      registerFollowScore(pages, pack.layout);
    }
    return pages;
  }
  if (!isValidFollowScore(pack.layout, pages.length)) return undefined;
  registerFollowScore(pages, pack.layout);
  return pages;
}

function validatePlaybackPack(raw: unknown, hash: string): PrecompiledPlaybackPack | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const pack = raw as Partial<PrecompiledPlaybackPack>;
  if (pack.v !== PRECOMPILED_PLAYBACK_VERSION || pack.hash !== hash) return undefined;
  if (typeof pack.midiBase64 !== 'string' || !pack.midiBase64) return undefined;
  if (typeof pack.expressionText !== 'string' || !pack.expressionText) return undefined;
  if (typeof pack.ornamentText !== 'string') return undefined;
  if (!Array.isArray(pack.rawAnnotations) || !Array.isArray(pack.writtenChords)) return undefined;
  const midiBytes = decodeMidiBase64(pack.midiBase64);
  if (!midiBytes) return undefined;
  return {
    v: PRECOMPILED_PLAYBACK_VERSION,
    hash,
    midiBase64: pack.midiBase64,
    midiBytes,
    expressionText: pack.expressionText.replace(/\r\n/g, '\n'),
    ornamentText: pack.ornamentText,
    rawAnnotations: pack.rawAnnotations,
    writtenChords: pack.writtenChords,
  };
}

function fetchCachedPack<T>(
  cache: PackCache<T>,
  cacheKey: string,
  endpoint: string,
  readBody: (response: Response) => Promise<unknown>,
  validate: (raw: unknown) => T | undefined,
  signal?: AbortSignal,
): Promise<T | undefined> {
  if (signal?.aborted)
    return Promise.reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
  const cached = getLru(cache.lru, cacheKey);
  if (cached) return Promise.resolve(cached);
  if (cache.missing.has(cacheKey)) return Promise.resolve(undefined);
  let job = cache.inflight.get(cacheKey);
  if (!job) {
    job = (async (): Promise<T | undefined> => {
      try {
        const response = await fetch(endpoint);
        if (response.status === 404 || response.status === 406 || response.status === 410) {
          rememberMissing(cache.missing, cacheKey);
          return undefined;
        }
        if (!response.ok) return undefined;
        const parsed = validate(await readBody(response));
        if (!parsed) return undefined;
        setLru(cache.lru, cacheKey, parsed, cache.maxLru);
        return parsed;
      } catch {
        return undefined;
      }
    })().finally(() => {
      if (cache.inflight.get(cacheKey) === job) cache.inflight.delete(cacheKey);
    });
    cache.inflight.set(cacheKey, job);
  }
  return waitWithSignal(job, signal);
}

export function fetchPrecompiledSheet(
  url: string,
  compact: boolean,
  signal?: AbortSignal,
): Promise<string[] | undefined> {
  if (signal?.aborted)
    return Promise.reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
  const file = extractCatalogFile(url);
  if (!file || typeof fetch === 'undefined') {
    return Promise.resolve(undefined);
  }
  const kind: PrecompiledSheetKind = compact ? 'compact' : 'wide';
  if (file.format === 'xml') {
    // MusicXML s2/*.br is served with Content-Encoding: br + application/json;
    // the browser decodes Brotli natively in C++ without DecompressionStream.
    return fetchCachedPack(
      sheetCache,
      `${file.hash}:${kind}`,
      precompiledXmlSheetUrl(file.hash, kind),
      readNativeJson,
      (raw) => validateSheetPack(raw, file.hash, kind, 'xml'),
      signal,
    );
  }
  if (typeof DecompressionStream === 'undefined') {
    return Promise.resolve(undefined);
  }
  return fetchCachedPack(
    sheetCache,
    `${file.hash}:${kind}`,
    precompiledSheetUrl(file.hash, kind),
    readGzipJson,
    (raw) => validateSheetPack(raw, file.hash, kind, 'ly'),
    signal,
  );
}

export function precompiledSheetLoader(url: string, fallback: SheetLoader): SheetLoader {
  return sheetLayouts(
    async (compact) => (await fetchPrecompiledSheet(url, compact)) ?? fallback(compact),
  );
}

export function fetchPrecompiledPlayback(
  url: string,
  signal?: AbortSignal,
): Promise<PrecompiledPlaybackPack | undefined> {
  if (signal?.aborted)
    return Promise.reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
  const file = extractCatalogFile(url);
  if (
    !file ||
    file.format !== 'ly' ||
    typeof DecompressionStream === 'undefined' ||
    typeof fetch === 'undefined'
  ) {
    return Promise.resolve(undefined);
  }
  return fetchCachedPack(
    playbackCache,
    file.hash,
    precompiledPlaybackUrl(file.hash),
    readGzipJson,
    (raw) => validatePlaybackPack(raw, file.hash),
    signal,
  );
}
