import digests from '../../assets/score-playback/index.json';
import { readFollowScore, type FollowScore } from '../../engine/followScore';
import {
  PRECOMPILED_SHEET_VERSION,
  PRECOMPILED_XML_SHEET_VERSION,
  clearPrecompiledCatalogCache,
  extractCatalogFile,
  fetchPrecompiledSheet,
  peekPrecompiledSheet,
  precompiledSheetUrl as enginePrecompiledSheetUrl,
  precompiledXmlSheetUrl as enginePrecompiledXmlSheetUrl,
} from '../../engine/precompiledCatalog';
import type { SheetLoader } from '../../engine/sheetLayout';

export { PRECOMPILED_SHEET_VERSION, PRECOMPILED_XML_SHEET_VERSION, extractCatalogFile };

const MAX_SHEET_CACHE_ENTRIES = 6;
const digestMap = digests as Record<string, string>;

const bundledCache = new Map<string, string[]>();
const bundledInflight = new Map<string, Promise<string[] | undefined>>();

export interface ResolvedSheet {
  sources: string[];
  score: FollowScore;
  compact: boolean;
  previewed?: boolean;
}

const resolvedByLoader = new WeakMap<SheetLoader, Map<boolean, ResolvedSheet>>();

function trimLru<K, V>(map: Map<K, V>, max: number): void {
  while (map.size > max) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

function getLru<K, V>(map: Map<K, V>, key: K): V | undefined {
  const hit = map.get(key);
  if (hit === undefined) return undefined;
  map.delete(key);
  map.set(key, hit);
  return hit;
}

function setLru<K, V>(map: Map<K, V>, key: K, value: V, max = MAX_SHEET_CACHE_ENTRIES): void {
  map.delete(key);
  map.set(key, value);
  trimLru(map, max);
}

function abortError(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException('Aborted', 'AbortError');
}

function raceAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError(signal));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError(signal));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

export function precompiledSheetUrl(
  hash: string,
  compact: boolean,
  format: 'ly' | 'xml' = 'ly',
): string {
  const kind = compact ? 'compact' : 'wide';
  return format === 'xml'
    ? enginePrecompiledXmlSheetUrl(hash, kind)
    : enginePrecompiledSheetUrl(hash, kind);
}

export function hasBundledSheet(scoreId?: string): boolean {
  return Boolean(scoreId && Object.prototype.hasOwnProperty.call(digestMap, scoreId));
}

export function parseValidFollowScore(pages: string[]): FollowScore | null {
  if (!Array.isArray(pages) || pages.length === 0) return null;
  if (!pages.every((p) => typeof p === 'string' && p.includes('</svg>'))) return null;
  try {
    const score = readFollowScore(pages);
    if (!score.rows.length || !score.measures.length) return null;
    if (!score.rows.every((row) => Boolean(score.pages[row.page]))) return null;
    return score;
  } catch {
    return null;
  }
}

/**
 * Delegates directly to `src/engine/precompiledCatalog.ts` so UI early-preview and
 * `piece.ts` share a single in-memory LRU, inflight dedup map, and 404 negative cache.
 */
export function fetchPrecompiledSheetEarly(
  url: string,
  compact: boolean,
  signal?: AbortSignal,
): Promise<string[] | undefined> {
  return fetchPrecompiledSheet(url, compact, signal);
}

/**
 * Fetches one of the 31 bundled `.ly` pre-engraved sheet packs via lazy-imported
 * `listeningEdition` so the 62 `.bin` asset URLs never enter the PWA core chunk.
 */
export async function fetchBundledSheetEarly(
  scoreId: string,
  compact: boolean,
  signal?: AbortSignal,
): Promise<string[] | undefined> {
  if (signal?.aborted) throw abortError(signal);
  const digest = digestMap[scoreId];
  if (!digest) return undefined;

  const kind = compact ? 'compact' : 'wide';
  const cacheKey = `${scoreId}:${kind}`;

  const cached = getLru(bundledCache, cacheKey);
  if (cached) return cached;
  if (typeof DecompressionStream === 'undefined' || typeof fetch === 'undefined') return undefined;

  let job = bundledInflight.get(cacheKey);
  if (!job) {
    job = (async (): Promise<string[] | undefined> => {
      try {
        const { listeningEdition } = await import('../../engine/listeningEdition');
        const edition = listeningEdition(scoreId, digest, () =>
          Promise.reject(new Error('Bundled sheet pack unavailable')),
        );
        const pages = await edition.loadPages(compact);
        if (
          !Array.isArray(pages) ||
          pages.length === 0 ||
          !pages.every((p) => typeof p === 'string' && p.includes('</svg>'))
        ) {
          return undefined;
        }
        setLru(bundledCache, cacheKey, pages);
        return pages;
      } catch {
        return undefined;
      }
    })().finally(() => {
      bundledInflight.delete(cacheKey);
    });
    bundledInflight.set(cacheKey, job);
  }

  return raceAbort(job, signal);
}

export function peekEarlySheet(
  scoreId: string | undefined,
  url: string | undefined,
  compact: boolean,
): string[] | undefined {
  const precompiled = peekPrecompiledSheet(url, compact);
  if (precompiled) return precompiled;
  if (scoreId && hasBundledSheet(scoreId)) {
    return getLru(bundledCache, `${scoreId}:${compact ? 'compact' : 'wide'}`);
  }
  return undefined;
}

export async function fetchEarlySheet(
  scoreId: string | undefined,
  url: string | undefined,
  compact: boolean,
  signal?: AbortSignal,
): Promise<string[] | undefined> {
  if (url && extractCatalogFile(url)) {
    return fetchPrecompiledSheet(url, compact, signal);
  }
  if (scoreId && hasBundledSheet(scoreId)) {
    return fetchBundledSheetEarly(scoreId, compact, signal);
  }
  return undefined;
}

/**
 * Records already-resolved SVG pages and `FollowScore` geometry against a `SheetLoader`
 * so `<FollowScorePanel>` can hydrate synchronously on first render with zero flash.
 */
export function rememberResolvedSheet(
  loader: SheetLoader,
  compact: boolean,
  sources: string[],
  score?: FollowScore,
  previewed = false,
): ResolvedSheet {
  const resolvedScore = score ?? readFollowScore(sources);
  let byCompact = resolvedByLoader.get(loader);
  if (!byCompact) {
    byCompact = new Map();
    resolvedByLoader.set(loader, byCompact);
  }
  const entry: ResolvedSheet = { sources, score: resolvedScore, compact, previewed };
  byCompact.set(compact, entry);
  return entry;
}

export function peekResolvedSheet(
  loader: SheetLoader | null | undefined,
  compact: boolean,
): ResolvedSheet | undefined {
  return loader ? resolvedByLoader.get(loader)?.get(compact) : undefined;
}

export function forgetResolvedSheet(
  loader: SheetLoader | null | undefined,
  compact?: boolean,
): void {
  if (!loader) return;
  if (compact === undefined) {
    resolvedByLoader.delete(loader);
    return;
  }
  resolvedByLoader.get(loader)?.delete(compact);
}

/**
 * Wraps a `SheetLoader` so any layouts already fetched during early preview resolve
 * synchronously/immediately with the exact same `string[]` reference (reusing `FollowScore`
 * and pre-decoded `RowImage` blob URLs with zero re-fetch and zero re-engraving).
 */
export function wrapWithResolvedPages(
  base: SheetLoader,
  resolved: ReadonlyMap<boolean, { sources: string[]; score: FollowScore; previewed?: boolean }>,
): SheetLoader {
  if (resolved.size === 0) return base;
  const snapshot = new Map(resolved);
  const wrapped: SheetLoader = (compact = false) => {
    const hit = snapshot.get(compact);
    if (hit) return Promise.resolve(hit.sources);
    return base(compact);
  };
  for (const [compact, entry] of snapshot) {
    rememberResolvedSheet(wrapped, compact, entry.sources, entry.score, Boolean(entry.previewed));
  }
  return wrapped;
}

export function clearEarlySheetCache(): void {
  clearPrecompiledCatalogCache();
  bundledCache.clear();
  bundledInflight.clear();
}
