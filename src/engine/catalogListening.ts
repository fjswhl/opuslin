import { readFollowScore, registerFollowScore, type FollowScore } from './followScore';
import { sheetLayouts, type SheetLoader } from './sheetLayout';

// A bounded disk cache for public, content-addressed catalog files only.
// Keep the two layouts separate. A phone never has to load the desktop SVG.
export const LISTENING_CACHE_NAME = 'pianora-listening-v1';
export const MAX_LISTENING_CACHE_ENTRIES = 40;
const maxBytes = 2 * 1024 * 1024;
const maxChars = 8 * 1024 * 1024;
const prunedBuildPrefixes = new WeakMap<Cache, Set<string>>();

export interface CatalogListeningOptions {
  buildPrefix?: string;
  maxEntries?: number;
  deferSave?: boolean;
}

function listeningOrigin(): string {
  return typeof location !== 'undefined' && location.origin ? location.origin : 'http://localhost';
}

function pathnameOfKey(key: Request | string): string {
  const url = typeof key === 'string' ? key : key.url;
  try {
    return new URL(url, listeningOrigin()).pathname;
  } catch {
    return url;
  }
}

function deriveBuildPrefix(prefix: string): string | null {
  const marker = '/listening/';
  const index = prefix.indexOf(marker);
  if (index < 0) return null;
  return pathnameOfKey(prefix.slice(0, index + marker.length));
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

function markPruned(storage: Cache, buildPrefix: string | null) {
  if (!buildPrefix) return;
  let seen = prunedBuildPrefixes.get(storage);
  if (!seen) {
    seen = new Set<string>();
    prunedBuildPrefixes.set(storage, seen);
  }
  seen.add(buildPrefix);
}

function hasPruned(storage: Cache, buildPrefix: string | null): boolean {
  if (!buildPrefix) return true;
  return prunedBuildPrefixes.get(storage)?.has(buildPrefix) ?? false;
}

/**
 * Removes stale pre-deploy SVG entries whose build-hash prefix no longer
 * matches `buildPrefix`, and trims oldest entries beyond `limit` (LRU order).
 */
export async function pruneListeningCache(
  storage: Cache,
  buildPrefix: string | null,
  limit = MAX_LISTENING_CACHE_ENTRIES,
): Promise<number> {
  const keys = await storage.keys().catch(() => [] as readonly Request[]);
  const active: Request[] = [];
  let deleted = 0;
  for (const key of keys) {
    if (buildPrefix && !pathnameOfKey(key).startsWith(buildPrefix)) {
      if (await storage.delete(key).catch(() => false)) deleted++;
    } else {
      active.push(key);
    }
  }
  if (active.length > limit) {
    for (const stale of active.slice(0, active.length - limit)) {
      if (await storage.delete(stale).catch(() => false)) deleted++;
    }
  }
  markPruned(storage, buildPrefix);
  return deleted;
}

async function touchListeningEntry(storage: Cache, key: string, response: Response): Promise<void> {
  try {
    const keys = await storage.keys();
    const targetPath = pathnameOfKey(key);
    const lastKey = keys[keys.length - 1];
    if (lastKey && pathnameOfKey(lastKey) === targetPath) return;
    await storage.delete(key);
    await storage.put(key, response);
  } catch {
    // Promotion is best-effort and must never disrupt sheet rendering.
  }
}

function scheduleIdle(task: () => void) {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => task(), { timeout: 4000 });
  } else {
    setTimeout(task, 1200);
  }
}

export function catalogListening(
  prefix: string,
  original: SheetLoader,
  xml: boolean,
  options?: string | CatalogListeningOptions,
) {
  const opts: CatalogListeningOptions =
    typeof options === 'string' ? { buildPrefix: options } : (options ?? {});
  const activeBuildPrefix = opts.buildPrefix
    ? pathnameOfKey(opts.buildPrefix)
    : deriveBuildPrefix(prefix);
  const limit = opts.maxEntries ?? MAX_LISTENING_CACHE_ENTRIES;
  const deferSave = opts.deferSave ?? true;

  const cache = (
    typeof caches !== 'undefined'
      ? caches.open(LISTENING_CACHE_NAME).then((storage) => {
          if (!hasPruned(storage, activeBuildPrefix)) {
            void pruneListeningCache(storage, activeBuildPrefix, limit);
          }
          return storage;
        })
      : Promise.resolve(undefined)
  ).catch(() => undefined);

  async function read<T>(
    kind: string,
  ): Promise<{ data: T; promote?: () => Promise<void> } | undefined> {
    const key = prefix + kind;
    try {
      const storage = await cache;
      if (!storage) return undefined;
      const response = await storage.match(key);
      if (response?.body) {
        const promoteCopy = response.clone();
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
        const data = (await new Response(stream).json()) as T;
        return {
          data,
          promote: () => touchListeningEntry(storage, key, promoteCopy),
        };
      }
    } catch {
      // Delete corrupted/incomplete cached entry so it can be cleanly regenerated.
      void (await cache)?.delete(key).catch(() => {});
    }
    return undefined;
  }

  async function saveNow(kind: string, value: unknown) {
    try {
      const storage = await cache;
      if (!storage) return;
      if (!hasPruned(storage, activeBuildPrefix)) {
        await pruneListeningCache(storage, activeBuildPrefix, limit);
      }
      const text = JSON.stringify(value);
      if (text.length > maxChars) return;
      const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
      const blob = await new Response(stream).blob();
      if (blob.size > maxBytes) return;
      const key = prefix + kind;
      const makeResponse = () =>
        new Response(blob, {
          headers: {
            'Content-Type': 'application/octet-stream',
            Date: new Date().toUTCString(),
          },
        });
      // Delete before put so updating an existing key moves it to the MRU tail.
      await storage.delete(key).catch(() => {});
      try {
        await storage.put(key, makeResponse());
      } catch (err) {
        if (!isQuotaExceededError(err)) return;
        // Reclaim dead pre-deploy build prefixes first, then evict oldest 25% before retrying once.
        await pruneListeningCache(storage, activeBuildPrefix, limit);
        const keys = await storage.keys().catch(() => [] as readonly Request[]);
        const targetPath = pathnameOfKey(key);
        const evictable = keys.filter((k) => pathnameOfKey(k) !== targetPath);
        if (evictable.length > 0) {
          const dropCount = Math.max(1, Math.ceil(evictable.length * 0.25));
          for (const old of evictable.slice(0, dropCount)) {
            await storage.delete(old).catch(() => {});
          }
        }
        await storage.put(key, makeResponse());
      }
      await pruneListeningCache(storage, activeBuildPrefix, limit);
    } catch {
      // A storage quota or private browsing restriction must never block playback.
    }
  }

  function saveDeferred(kind: string, getValue: () => unknown): Promise<void> | void {
    if (!deferSave) {
      return saveNow(kind, getValue());
    }
    // Defer JSON serialization + gzip compression off the playback-startup critical path.
    scheduleIdle(() => {
      void saveNow(kind, getValue());
    });
  }

  return {
    hasCachedPages: async (compact = false) => {
      try {
        return Boolean(await (await cache)?.match(prefix + (compact ? 'compact' : 'wide')));
      } catch {
        return false;
      }
    },
    loadPages: sheetLayouts(async (compact) => {
      const kind = compact ? 'compact' : 'wide';
      const savedEntry = await read<{ pages: string[]; layout?: FollowScore }>(kind);
      const saved = savedEntry?.data;
      if (
        Array.isArray(saved?.pages) &&
        saved.pages.length &&
        saved.pages.every((p) => typeof p === 'string' && p.includes('</svg>'))
      ) {
        const { pages, layout } = saved;
        if (
          layout?.pages?.length === pages.length &&
          layout.rows?.length &&
          layout.measures?.length
        ) {
          if (savedEntry?.promote) {
            if (deferSave) void savedEntry.promote();
            else await savedEntry.promote();
          }
          registerFollowScore(pages, layout);
          return pages;
        }
        if (!xml) {
          if (savedEntry?.promote) {
            if (deferSave) void savedEntry.promote();
            else await savedEntry.promote();
          }
          return pages;
        }
      } else if (savedEntry) {
        // Cached payload failed SVG structure validation; evict it before recomputing.
        void (await cache)?.delete(prefix + kind).catch(() => {});
      }
      const pages = await original(compact);
      if (pages.length && pages.reduce((n, page) => n + page.length, 0) <= maxChars) {
        const writePromise = saveDeferred(kind, () => ({ pages, layout: readFollowScore(pages) }));
        if (writePromise) await writePromise;
      }
      return pages;
    }),
  };
}
