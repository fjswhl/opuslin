import type { Midi } from '@tonejs/midi';
import type { ImportedScoreData } from '../scoreImport';
import { modelScore, renderLocal } from './client';
import { DEFAULT_RUBATO_CFG, DEFAULT_RUBATO_STYLE_ID } from './rubatoStyles';
import { defaultModel, modelNames, type LocalModel, type Performance, type Progress, type PerformanceMarks } from './types';

export const listeningSeed = 42;

// Private imports use this tab-local cache only. Editions with matching titles
// can have different notes, repeats, or expression marks.
const recent = new Map<string, Performance>();
const recentFiles = new WeakMap<File, Map<string, Performance>>();

export interface ListeningTakes {
  loadTake?: (signal: AbortSignal, variant?: string) => Promise<Performance | undefined>;
  saveTake?: (result: Performance, variant?: string) => void;
  hasCachedPages?: (compact?: boolean) => Promise<boolean>;
}

export interface ListeningOptions {
  model?: LocalModel;
  styleId?: number;
  cfgScale?: number;
  background?: boolean;
  onPartial?: (performance: Performance, doneWindows: number, totalWindows: number, readyNotes: number) => void;
}

export function listeningVariant(
  model: LocalModel,
  styleId: number = DEFAULT_RUBATO_STYLE_ID,
  cfgScale: number = DEFAULT_RUBATO_CFG,
) {
  return model === 'rubato' ? `rubato-${styleId}-${Math.round(cfgScale * 100)}` : model;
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
  edition?: ListeningTakes, options?: ListeningOptions,
) {
  const model = options?.model ?? defaultModel;
  const styleId = model === 'rubato' ? (options?.styleId ?? DEFAULT_RUBATO_STYLE_ID) : undefined;
  const cfgScale = model === 'rubato' ? (options?.cfgScale ?? DEFAULT_RUBATO_CFG) : undefined;
  const variant = listeningVariant(model, styleId, cfgScale);
  const key = await editionKey(source, imported?.composer);
  signal.throwIfAborted();
  const cached = typeof key === 'string' ? recent.get(key + '\0' + variant) : recentFiles.get(key)?.get(variant);
  if (cached) return cached;
  const composer = typeof source === 'string'
    ? source.match(/composer\s*=\s*"([^"]+)"/)?.[1]
    : imported?.composer;
  const score = modelScore(midi, composer, marks ?? imported?.performanceMarks);
  // The public edition uses the same predictions as a local render. Keep
  // ornament realization and all subsequent interpretation controls live.
  const take = await edition?.loadTake?.(signal, variant);
  signal.throwIfAborted();
  const valid = take && Array.isArray(take.notes) && Array.isArray(take.pedals) && Array.isArray(take.tempo)
    && take.notes.length === score.notes.length
    && take.notes.every((n, i) => n?.p === score.notes[i].p && n.scoreTime === score.notes[i].s
      && [n.s, n.d, n.v].every(Number.isFinite));
  const result = valid ? take : await renderLocal({
    model, score, seed: listeningSeed, dexSteps: 32, styleId, cfgScale, background: options?.background,
  }, progress, signal, true, options?.onPartial
    ? (partial, doneW, totalW, readyNotes) => {
        if (partial.notes.length === score.notes.length) options.onPartial?.(partial, doneW, totalW, readyNotes);
      }
    : undefined);
  signal.throwIfAborted();
  if (result.notes.length !== score.notes.length) throw new Error(`Incomplete ${modelNames[model]} performance`);
  if (result.notes.length <= 10000) {
    if (!valid) edition?.saveTake?.(result, variant);
    if (typeof key === 'string') {
      const cacheKey = key + '\0' + variant;
      recent.delete(cacheKey);
      if (recent.size >= 12) recent.delete(recent.keys().next().value!);
      recent.set(cacheKey, result);
    } else {
      let byVariant = recentFiles.get(key);
      if (!byVariant) {
        byVariant = new Map();
        recentFiles.set(key, byVariant);
      }
      byVariant.set(variant, result);
    }
  }
  return result;
}
