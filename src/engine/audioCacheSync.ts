/**
 * Lazy-only loader for pre-generated score sync clocks (`.sync.bin`),
 * pre-engraved sheet pages (`listeningEdition`), and pre-rendered performance
 * MIDIs (`records/full/*.mid`).
 *
 * NEVER import this module statically from the entry/core bundle (`App.tsx`,
 * `playbackStore.ts`, `audioCache.ts`) so `@tonejs/midi` and sync URL maps stay
 * strictly out of the PWA core install chunk.
 */
import { Midi } from '@tonejs/midi';
import digests from '../assets/score-playback/index.json';
import type { SimpleNote } from './arpeggio';
import { getCachedDuration } from './audioCache';
import { listeningEdition } from './listeningEdition';
import type { SheetLoader } from './sheetLayout';

const syncAssets = import.meta.glob<string>(
  [
    '../assets/records/full/*.sync.bin',
    '../assets/records/full/*.mid',
    '../assets/score-playback/*.mid',
  ],
  { eager: true, query: '?url&no-inline', import: 'default' },
);

export interface CachedSyncData {
  scoreId: string;
  digest: string;
  midi: Midi;
  notes: SimpleNote[];
  loadPages: SheetLoader;
  duration: number;
}

const digestMap = digests as Record<string, string>;
const syncPromiseCache = new Map<string, Promise<CachedSyncData>>();
const resolvedSyncNotes = new Map<string, SimpleNote[]>();
const perfMidiCache = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();

function trimMap<K, V>(map: Map<K, V>, max: number, keepKey?: K): void {
  while (map.size > max) {
    const oldest = map.keys().next().value;
    if (oldest === undefined || oldest === keepKey) break;
    map.delete(oldest);
  }
}

/**
 * Loads the pre-generated `.sync.bin` note clock, score `.mid`, and pre-engraved
 * sheet loader for a cached piece. Reused by unified `ScoreSidebar`, `MusicDesk`,
 * and `Stand` with zero Rubato ONNX inference or SoundFont download.
 */
export async function loadCachedSyncData(
  scoreId: string,
  signal?: AbortSignal,
): Promise<CachedSyncData> {
  let job = syncPromiseCache.get(scoreId);
  if (!job) {
    job = (async (): Promise<CachedSyncData> => {
      const midiUrl = syncAssets[`../assets/score-playback/${scoreId}.mid`];
      const syncUrl = syncAssets[`../assets/records/full/${scoreId}.sync.bin`];
      if (!midiUrl || !syncUrl) throw new Error(`Missing cached sync assets for ${scoreId}`);

      const [midiRes, syncRes] = await Promise.all([
        fetch(midiUrl, { signal }),
        fetch(syncUrl, { signal }),
      ]);
      if (!midiRes.ok || !syncRes.ok || !syncRes.body) {
        throw new Error(`Failed to fetch cached sync clock for ${scoreId}`);
      }
      const stream = syncRes.body.pipeThrough(new DecompressionStream('gzip'));
      const payload = (await new Response(stream).json()) as {
        digest?: string;
        notes?: SimpleNote[];
      };
      if (!payload.digest || payload.digest !== digestMap[scoreId] || !payload.notes?.length) {
        throw new Error(`Mismatched or empty cached sync clock for ${scoreId}`);
      }
      const { loadPages } = listeningEdition(scoreId, payload.digest, async () => {
        throw new Error(`Missing pre-engraved edition for ${scoreId}`);
      });
      const midi = new Midi(await midiRes.arrayBuffer());
      const duration = getCachedDuration(scoreId) ?? midi.duration;
      resolvedSyncNotes.set(scoreId, payload.notes);
      trimMap(resolvedSyncNotes, 6, scoreId);
      return {
        scoreId,
        digest: payload.digest,
        midi,
        notes: payload.notes,
        loadPages,
        duration,
      };
    })().catch((err) => {
      syncPromiseCache.delete(scoreId);
      throw err;
    });
    syncPromiseCache.set(scoreId, job);
    trimMap(syncPromiseCache, 6, scoreId);
  }
  const data = await job;
  signal?.throwIfAborted();
  return data;
}

/**
 * Loads the pre-rendered performance MIDI (`records/full/<scoreId>.mid`, 5–24 KB),
 * whose note & pedal timestamps match the cached MP3 1:1. Used for instant sound-only
 * live promotion (timbre/hall/reverb/resonance change) without running Rubato ONNX.
 */
export async function loadCachedPerformanceMidi(
  scoreId: string,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  let job = perfMidiCache.get(scoreId);
  if (!job) {
    job = (async (): Promise<Uint8Array<ArrayBuffer>> => {
      const url = syncAssets[`../assets/records/full/${scoreId}.mid`];
      if (!url) throw new Error(`Missing cached performance MIDI for ${scoreId}`);
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`Failed to fetch cached performance MIDI for ${scoreId}`);
      return new Uint8Array(await res.arrayBuffer());
    })().catch((err) => {
      perfMidiCache.delete(scoreId);
      throw err;
    });
    perfMidiCache.set(scoreId, job);
    trimMap(perfMidiCache, 6, scoreId);
  }
  const bytes = await job;
  signal?.throwIfAborted();
  return bytes;
}

/** Synchronous peek at already-loaded `.sync.bin` notes for instant `promoteToLive()` mapping. */
export function peekCachedSyncNotes(scoreId: string): SimpleNote[] | undefined {
  return resolvedSyncNotes.get(scoreId);
}

export function clearCachedSyncCache(): void {
  syncPromiseCache.clear();
  resolvedSyncNotes.clear();
  perfMidiCache.clear();
}
