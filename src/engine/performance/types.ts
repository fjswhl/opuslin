import type { Note } from '@tonejs/midi/dist/Note';
import type { SimpleNote } from '../arpeggio';

export const defaultModel = 'rubato' as const;
export const modelNames = {
  rubato: 'OpuslinRubato',
} as const;
export const takeModelNames = { ...modelNames, midi: 'MIDI' } as const;
export type LocalModel = keyof typeof modelNames;
export const modelDownloadMiB: Record<LocalModel, number> = {
  rubato: 42,
};
export const supportsLiveInterpretation = (model?: keyof typeof takeModelNames) =>
  model === 'rubato';
// Keyed by the actual attack. Two voices can play the same pitch at the
// same tick with different marks. Quarter positions are on the unfolded score.
export type PerformanceMarks = Map<Note, ScoreMark>;
interface Expression {
  notation: number[];
  slurBeam: number[];
  dynamic: number;
  dynamicStart: number;
  dynamicShape?: number[];
  tempoWords?: number[];
  rubatoExpr?: number;
  directionStart?: number;
  graceOrder?: number;
  afterGrace?: boolean;
  followingRest?: number;
  fermataRest?: boolean;
}
export interface ScoreMark extends Expression {
  tied?: boolean;
  voice: number;
  divisions: number;
  tempoHint?: number;
  measure?: number;
  measureStart?: number;
}
export interface InputNote extends SimpleNote, Expression {
  quarter: number;
  length: number;
  voice: number;
  divisions: number;
  bar: number;
  barStart: number;
  numerator: number;
  denominator: number;
  bpm: number;
  tempoStart: number;
  estimatedTempo?: boolean;
  arpeggio?: boolean;
  ornamentKind?: number;
}
export interface Pedal {
  time: number;
  value: number;
  number: 64 | 67;
}
export interface ModelScore {
  notes: InputNote[];
  pedals: Pedal[];
  composer: string;
  hasMetronome?: boolean;
}
// Seconds at the same beat in each rendition. All three share endpoints.
export type TempoAnchor = [natural: number, even: number, expressive: number];
export type OrnamentContextTuple =
  | readonly [phraseTension: number, posInPhrase: number, isCadence: number, logTempoLocal: number]
  | readonly [
      phraseTension: number,
      posInPhrase: number,
      isCadence: number,
      logTempoLocal: number,
      pVel: number,
      pTempo: number,
      pTension: number,
      pSep: number,
      pAsync: number,
      pBreath: number,
      barClimaxPrior: number,
      themeOccIdx: number,
      voiceCantabile: number,
      voiceOverlap: number,
      sameStreamNextIoi: number,
      barOrnDensity: number,
    ];
export interface Performance {
  notes: SimpleNote[];
  pedals: Pedal[];
  tempo?: TempoAnchor[];
  nativeArpeggios?: boolean;
  styleId?: number;
  seed?: number;
  rubatoVersion?: number;
  ornamentContext?: Record<number, OrnamentContextTuple>;
  microGesturePreds?: Record<number, readonly number[]>;
}
export interface RenderRequest {
  model: LocalModel;
  score: ModelScore;
  seed: number;
  styleId?: number;
  cfgScale?: number;
  arcMode?: number;
  stream?: boolean;
  /** Low-priority background prefetch: yield GPU slices so active playback never drops frames. */
  background?: boolean;
}
export type Backend = 'WASM' | 'WebGPU';
type WorkerRequest = RenderRequest & { id?: number; backend: Backend; helperPorts?: MessagePort[] };
type WorkerPrewarmRequest = { id?: number; prewarmModel: LocalModel; backend: Backend };
type WorkerCancelRequest = { cancelId: number };
type WorkerHelperRequest = { helperPort: MessagePort };
export type WorkerMessage =
  WorkerRequest | WorkerPrewarmRequest | WorkerCancelRequest | WorkerHelperRequest;
export type Update =
  | { id?: number; status: 'ready' }
  | { id?: number; status: 'cancelled' }
  | { id?: number; status: 'progress'; done: number; total: number; loading?: boolean }
  | {
      id?: number;
      status: 'partial';
      output: Performance;
      doneWindows: number;
      totalWindows: number;
      readyNotes: number;
    }
  | { id?: number; status: 'result'; output: Performance }
  | { id?: number; status: 'error' | 'backend-error'; message: string };
export type Progress = (done: number, total: number, loading?: boolean) => void;
