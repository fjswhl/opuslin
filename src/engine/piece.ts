import { Midi } from '@tonejs/midi';
import digests from '../assets/score-playback/index.json';
import type { RawArpeggioAnnotation } from './arpeggio';
import type { ScoreOrnament } from './ornaments';
import { lilypondEngine } from './instances';
import { sheetLayouts } from './sheetLayout';
import { importedSheetLoader } from './importedSheet';
import type { ImportedScoreData } from './scoreImport';
import type { WrittenChord } from './harmony';
import type { ListeningTakes } from './performance/listening';

import { lilyExpression } from './performance/lilyExpression';

// Keep even short MIDI files and expression data with the selected edition.
const expressions = import.meta.glob<string>('../assets/score-playback/*.expression.json', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});
const editions = import.meta.glob<string>('../assets/score-playback/*.mid', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});
const inflight = new Map<string, Promise<Piece>>();
const bundledPieces = new WeakSet<object>();

export const PLAYBACK_CACHE_NAME = 'pianora-score-playback-v1';
export const PLAYBACK_CACHE_PREFIX = '/score-playback/v7/';
export const MAX_PLAYBACK_CACHE_ENTRIES = 64;
const prunedPlaybackCaches = new WeakSet<Cache>();

function playbackCacheOrigin(): string {
  return typeof location !== 'undefined' && location.origin ? location.origin : 'http://localhost';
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

function pathnameOfKey(key: Request | string): string {
  const url = typeof key === 'string' ? key : key.url;
  try {
    return new URL(url, playbackCacheOrigin()).pathname;
  } catch {
    return url;
  }
}

/**
 * Deletes legacy pre-v7 (`/score-playback/v1/`..`v6/`) entries and trims
 * oldest entries beyond `maxEntries` (LRU order via Cache Storage key order).
 */
export async function prunePlaybackCache(
  cache: Cache,
  maxEntries = MAX_PLAYBACK_CACHE_ENTRIES,
): Promise<number> {
  const keys = await cache.keys().catch(() => [] as readonly Request[]);
  const active: Request[] = [];
  let deleted = 0;
  for (const key of keys) {
    if (!pathnameOfKey(key).startsWith(PLAYBACK_CACHE_PREFIX)) {
      if (await cache.delete(key).catch(() => false)) deleted++;
    } else {
      active.push(key);
    }
  }
  if (active.length > maxEntries) {
    for (const stale of active.slice(0, active.length - maxEntries)) {
      if (await cache.delete(stale).catch(() => false)) deleted++;
    }
  }
  prunedPlaybackCaches.add(cache);
  return deleted;
}

/**
 * Promotes a cached score-playback entry to the MRU tail when it is not
 * already the newest entry.
 */
export async function touchPlaybackCacheEntry(
  cache: Cache,
  key: string,
  response: Response,
): Promise<void> {
  try {
    const keys = await cache.keys();
    const targetPath = pathnameOfKey(key);
    const lastKey = keys[keys.length - 1];
    if (lastKey && pathnameOfKey(lastKey) === targetPath) return;
    await cache.delete(key);
    await cache.put(key, response);
  } catch {
    // Promotion is best-effort and must never interfere with playback.
  }
}

/**
 * Stores a compiled score-playback entry with LRU re-insertion, legacy prefix
 * pruning, 64-entry cap enforcement, and `QuotaExceededError` prune-and-retry.
 */
export async function writePlaybackCacheEntry(
  cache: Cache,
  key: string,
  makeResponse: () => Response,
  maxEntries = MAX_PLAYBACK_CACHE_ENTRIES,
): Promise<boolean> {
  try {
    if (!prunedPlaybackCaches.has(cache)) {
      await prunePlaybackCache(cache, maxEntries);
    }
    // Delete before put so overwriting an existing key moves it to the MRU tail.
    await cache.delete(key).catch(() => {});
    try {
      await cache.put(key, makeResponse());
    } catch (err) {
      if (!isQuotaExceededError(err)) return false;
      // Reclaim legacy keys first, then evict oldest 25% (at least 1 entry) before retrying once.
      await prunePlaybackCache(cache, maxEntries);
      const keys = await cache.keys().catch(() => [] as readonly Request[]);
      const targetPath = pathnameOfKey(key);
      const evictable = keys.filter((k) => pathnameOfKey(k) !== targetPath);
      if (evictable.length > 0) {
        const dropCount = Math.max(1, Math.ceil(evictable.length * 0.25));
        for (const old of evictable.slice(0, dropCount)) {
          await cache.delete(old).catch(() => {});
        }
      }
      await cache.put(key, makeResponse());
    }
    await prunePlaybackCache(cache, maxEntries);
    return true;
  } catch {
    return false;
  }
}

async function openPlaybackCache(): Promise<Cache | undefined> {
  if (typeof caches === 'undefined') return undefined;
  const cache = await caches.open(PLAYBACK_CACHE_NAME).catch(() => undefined);
  if (cache && !prunedPlaybackCaches.has(cache)) {
    void prunePlaybackCache(cache);
  }
  return cache;
}
async function prepare(
  id: string,
  source: string,
  imported: ImportedScoreData | null,
  onProgress?: (msg: import('../i18n').DisplayText) => void,
) {
  if (imported) {
    return {
      scoreMidi: imported.midi,
      performanceMarks: imported.performanceMarks,
      rawAnnotations: imported.rawAnnotations,
      ornaments: imported.ornaments ?? [],
      loadPages: importedSheetLoader(imported),
      writtenChords: imported.writtenChords ?? [],
    };
  }
  if (!crypto.subtle || id === 'custom') return lilypondEngine.compile(source, onProgress);
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
  const hash = Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('');
  const bundled = (digests as Record<string, string>)[id] === hash;
  // Only cache catalog scores. A new edition or a compiler change gets a fresh key.
  const key = PLAYBACK_CACHE_PREFIX + hash;
  const cache = !bundled ? await openPlaybackCache() : undefined;
  try {
    const [res, sidecar, prepared, marks] = bundled
      ? await Promise.all([
          fetch(editions['../assets/score-playback/' + id + '.mid']),
          fetch(expressions['../assets/score-playback/' + id + '.expression.json']),
          import('./listeningEdition').catch(() => undefined),
          import('./editionMarks'),
        ])
      : [await cache?.match(key), undefined];
    if (res?.ok) {
      const promoteCopy = !bundled && cache ? res.clone() : undefined;
      let scoreMidi: Midi;
      let expressionText: string;
      let ornaments: ScoreOrnament[];
      let rawAnnotations: RawArpeggioAnnotation[];
      let writtenChords: WrittenChord[] = [];
      if (bundled) {
        expressionText = await sidecar!.json();
        scoreMidi = new Midi(await res.arrayBuffer());
        ({ rawAnnotations, ornaments } = marks!.editionMarks(id, scoreMidi, source));
      } else {
        const entry = await res.formData();
        // Multipart FormData normalizes newlines to CRLF. Keep the final
        // articulation or tie flag identical to the compiler output.
        expressionText = String(entry.get('expression') ?? '').replace(/\r\n/g, '\n');
        scoreMidi = new Midi(await (entry.get('midi') as Blob).arrayBuffer());
        ornaments = JSON.parse(String(entry.get('ornaments')));
        rawAnnotations = JSON.parse(String(entry.get('arpeggios')));
        writtenChords = JSON.parse(String(entry.get('chords')));
        if (![ornaments, rawAnnotations, writtenChords].every(Array.isArray))
          throw Error('Incomplete cached score');
      }
      if (scoreMidi.duration > 0 && expressionText) {
        if (cache && promoteCopy) {
          void touchPlaybackCacheEntry(cache, key, promoteCopy);
        }
        const performanceMarks = lilyExpression(scoreMidi, source, expressionText);
        const composer = source.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1] ?? '';
        const { mergeGraceOrnaments } = await import('./ornaments');
        const mergedOrnaments = mergeGraceOrnaments(
          scoreMidi,
          performanceMarks,
          ornaments,
          composer,
        );
        const loadPages = lilypondEngine.sheetLoader(source);
        const edition = prepared?.listeningEdition(id, hash, loadPages);
        const result = {
          scoreMidi,
          performanceMarks,
          ornaments: mergedOrnaments,
          rawAnnotations,
          writtenChords,
          loadPages: edition?.loadPages ?? loadPages,
        };
        if (edition) bundledPieces.add(result);
        return result;
      }
    }
  } catch {
    /* Fall back to the source when a browser cache is incomplete. */
    if (cache) void cache.delete(key).catch(() => {});
  }
  const compiled = await lilypondEngine.compile(source, onProgress);
  if (cache) {
    // Commit the MIDI and its note-indexed plan together. A bare MIDI cannot
    // distinguish a written trill from a single sustained note.
    const makeResponse = () => {
      const entry = new FormData();
      entry.set('midi', new Blob([new Uint8Array(compiled.midiBytes)]));
      entry.set('expression', compiled.expressionText);
      entry.set('chords', JSON.stringify(compiled.writtenChords));
      entry.set('ornaments', JSON.stringify(compiled.ornaments));
      entry.set('arpeggios', JSON.stringify(compiled.rawAnnotations));
      return new Response(entry, { headers: { Date: new Date().toUTCString() } });
    };
    void writePlaybackCacheEntry(cache, key, makeResponse);
  }
  return compiled;
}

// Keep recently opened public editions with their parsed timeline. Limit the
// total SVG text across both layouts and skip large or private imports.
type Piece = Awaited<ReturnType<typeof prepare>> & ListeningTakes;
const recent = new Map<string, { piece: Piece; chars: number }>();

function trimEditions() {
  let chars = 0;
  for (const item of recent.values()) chars += item.chars;
  while (recent.size > 4 || chars > 4 * 1024 * 1024) {
    const oldest = recent.keys().next().value!;
    chars -= recent.get(oldest)!.chars;
    recent.delete(oldest);
  }
}

export function preparePiece(
  id: string,
  source: string,
  imported: ImportedScoreData | null,
  url?: string,
  onProgress?: (msg: import('../i18n').DisplayText) => void,
): Promise<Piece> {
  const file = url?.match(/^\/api\/catalog\/files\/([a-f0-9]{64}\.(?:ly|xml|mxl|musicxml))$/)?.[1];
  const xmlHash = imported?.musicXmlText && file;
  if (imported && !xmlHash) return prepare(id, '', imported, onProgress);
  const key = id + '\n' + (xmlHash ? xmlHash + '\n' + imported?.composer : source);
  const cached = recent.get(key);
  if (cached) {
    recent.delete(key);
    recent.set(key, cached);
    return Promise.resolve(cached.piece);
  }
  const prior = inflight.get(key);
  if (prior) return prior;
  const job = prepare(id, source, imported, onProgress)
    .then(async (piece: Piece) => {
      if (
        !url ||
        id === 'custom' ||
        piece.scoreMidi.tracks.reduce((n, t) => n + t.notes.length, 0) > 10000
      )
        return piece;
      if (
        file &&
        !bundledPieces.has(piece) &&
        typeof caches !== 'undefined' &&
        typeof CompressionStream !== 'undefined' &&
        typeof DecompressionStream !== 'undefined'
      ) {
        // Vite's hashed module URL changes with the renderer or model code.
        const buildPrefix = new URL(import.meta.url).pathname + '/listening/';
        const prefix =
          buildPrefix + file + '/' + encodeURIComponent(imported?.composer ?? '') + '/';
        const disk = await import('./catalogListening')
          .then((m) => m.catalogListening(prefix, piece.loadPages, !!xmlHash, { buildPrefix }))
          .catch(() => undefined);
        if (disk) piece = { ...piece, ...disk };
      }
      const entry = { piece: { ...piece }, chars: imported?.musicXmlText?.length ?? source.length };
      entry.piece.loadPages = sheetLayouts(async (compact) => {
        const pages = await piece.loadPages(compact);
        entry.chars += pages.reduce((sum, page) => sum + page.length, 0);
        trimEditions();
        return pages;
      });
      recent.set(key, entry);
      trimEditions();
      return entry.piece;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, job);
  return job;
}
