import type { Midi } from '@tonejs/midi';
import type { RawArpeggioAnnotation } from '../arpeggio';
import type { ScoreOrnament } from '../ornaments';
import type { ImportedScoreData } from '../scoreImport';
import { DEFAULT_RUBATO_CFG, DEFAULT_RUBATO_STYLE_ID } from './rubatoStyles';
import {
  defaultModel,
  modelNames,
  type LocalModel,
  type Performance,
  type Progress,
  type PerformanceMarks,
} from './types';

export const listeningSeed = 42;

export function randomListeningSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] & 0x7fffffff || 1;
  }
  return Math.floor(Math.random() * 0x7fffffff) || 1;
}

export interface ListeningTakes {
  hasCachedPages?: (compact?: boolean) => Promise<boolean>;
  ornaments?: ScoreOrnament[];
  rawAnnotations?: RawArpeggioAnnotation[];
}

export interface ListeningOptions {
  model?: LocalModel;
  styleId?: number;
  cfgScale?: number;
  seed?: number;
  background?: boolean;
  onPartial?: (
    performance: Performance,
    doneWindows: number,
    totalWindows: number,
    readyNotes: number,
  ) => void;
}

export function isKeyboardScore(midi: Midi) {
  // GM 0–7 includes acoustic and electric pianos, harpsichord and clavinet.
  return midi.tracks.every(
    (track) => !track.notes.length || (track.channel !== 9 && track.instrument.number <= 7),
  );
}

export async function performForListening(
  midi: Midi,
  source: string | File,
  imported: ImportedScoreData | null,
  progress: Progress,
  signal: AbortSignal,
  marks?: PerformanceMarks,
  edition?: ListeningTakes,
  options?: ListeningOptions,
) {
  const model = options?.model ?? defaultModel;
  const styleId = options?.styleId ?? DEFAULT_RUBATO_STYLE_ID;
  const cfgScale = options?.cfgScale ?? DEFAULT_RUBATO_CFG;
  const seed = options?.seed ?? randomListeningSeed();
  signal.throwIfAborted();
  const composer =
    typeof source === 'string' ? source.match(/composer\s*=\s*"([^"]+)"/)?.[1] : imported?.composer;
  const { modelScore, renderLocal } = await import('./client');
  const score = modelScore(
    midi,
    composer,
    marks ?? imported?.performanceMarks,
    edition?.ornaments ?? imported?.ornaments,
    edition?.rawAnnotations ?? imported?.rawAnnotations,
  );
  const result = await renderLocal(
    {
      model,
      score,
      seed,
      styleId,
      cfgScale,
      background: options?.background,
    },
    progress,
    signal,
    true,
    options?.onPartial
      ? (partial, doneW, totalW, readyNotes) => {
          if (partial.notes.length === score.notes.length) {
            options.onPartial?.({ ...partial, seed }, doneW, totalW, readyNotes);
          }
        }
      : undefined,
  );
  signal.throwIfAborted();
  if (result.notes.length !== score.notes.length)
    throw new Error(`Incomplete ${modelNames[model]} performance`);
  return { ...result, seed };
}
