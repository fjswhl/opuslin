import type { Midi } from '@tonejs/midi';
import type { ImportedScoreData } from '../scoreImport';
import { modelScore, renderLocal } from './client';
import type { Performance, Progress, PerformanceMarks } from './types';

export const listeningSeed = 42;

// Private imports use this tab-local cache only. Editions with matching titles
// can have different notes, repeats, or expression marks.
const recent = new Map<string | File, Performance>();

export interface ListeningTakes {
  loadTake?: (signal: AbortSignal) => Promise<Performance | undefined>;
  saveTake?: (result: Performance) => void;
}

async function editionKey(source: string | File, composer = '') {
  if (typeof source === 'string' || !crypto.subtle) return source;
  // Catalog MusicXML and MIDI downloads create a new File on each visit.
  const hash = await crypto.subtle.digest('SHA-256', await source.arrayBuffer());
  return composer + '\0' + Array.from(new Uint8Array(hash)).join('.');
}

export function isKeyboardScore(midi: Midi) {
  // GM 0–7 includes acoustic and electric pianos, harpsichord and clavinet.
  return midi.tracks.every(track => !track.notes.length ||
    (track.channel !== 9 && track.instrument.number <= 7));
}

export async function performForListening(
  midi: Midi, source: string | File, imported: ImportedScoreData | null, progress: Progress, signal: AbortSignal, marks?: PerformanceMarks,
  edition?: ListeningTakes,
) {
  const key = await editionKey(source, imported?.composer);
  signal.throwIfAborted();
  const cached = recent.get(key);
  if (cached) return cached;
  const composer = typeof source === 'string'
    ? source.match(/composer\s*=\s*"([^"]+)"/)?.[1]
    : imported?.composer;
  const score = modelScore(midi, composer, marks ?? imported?.performanceMarks);
  // The public edition uses the same predictions as a local render. Keep
  // ornament realization and all subsequent interpretation controls live.
  const take = await edition?.loadTake?.(signal);
  signal.throwIfAborted();
  const valid = take && Array.isArray(take.notes) && Array.isArray(take.pedals) && Array.isArray(take.tempo)
    && take.notes.length === score.notes.length
    && take.notes.every((n, i) => n?.p === score.notes[i].p && n.scoreTime === score.notes[i].s
      && [n.s, n.d, n.v].every(Number.isFinite));
  const result = valid ? take : await renderLocal({
    model: 'virtuosonet', score, seed: listeningSeed, dexSteps: 32,
  }, progress, signal);
  signal.throwIfAborted();
  if (result.notes.length !== score.notes.length) throw new Error('Incomplete VirtuosoNet performance');
  if (result.notes.length <= 10000) {
    if (!valid) edition?.saveTake?.(result);
    if (recent.size >= 4) recent.delete(recent.keys().next().value!);
    recent.set(key, result);
  }
  return result;
}
