import type { Note } from '@tonejs/midi/dist/Note';
import type { SimpleNote } from '../arpeggio';

export const defaultModel = 'rubato';
export const modelNames = {
  rubato: 'OpuslinRubato',
  virtuosonet: 'VirtuosoNet',
  pianoflow: 'PianoFlow',
  pianist: 'Pianist Transformer',
  dexter: 'DExter',
};
export const takeModelNames = { ...modelNames, midi: 'MIDI' };
export type LocalModel = Exclude<keyof typeof modelNames, 'pianoflow'>;
export const modelDownloadMiB: Record<LocalModel, number> = {
  rubato: 42,
  virtuosonet: 45,
  pianist: 97,
  dexter: 204,
};
export const supportsLiveInterpretation = (model?: keyof typeof takeModelNames) =>
  model === 'rubato' || model === 'virtuosonet';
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
export type OrnamentContextTuple = readonly [
  phraseTension: number,
  posInPhrase: number,
  isCadence: number,
  logTempoLocal: number,
];
export interface Performance {
  notes: SimpleNote[];
  pedals: Pedal[];
  tempo?: TempoAnchor[];
  nativeArpeggios?: boolean;
  styleId?: number;
  seed?: number;
  ornamentContext?: Record<number, OrnamentContextTuple>;
}
export interface RenderRequest {
  model: LocalModel;
  score: ModelScore;
  seed: number;
  dexSteps: number;
  styleId?: number;
  cfgScale?: number;
  stream?: boolean;
  /** Low-priority background prefetch: yield GPU slices so active playback never drops frames. */
  background?: boolean;
}
export type Backend = 'WASM' | 'WebGPU';
export type WorkerRequest = RenderRequest & { id?: number; backend: Backend; helperPorts?: MessagePort[] };
export type WorkerPrewarmRequest = { id?: number; prewarmModel: LocalModel; backend: Backend };
export type WorkerCancelRequest = { cancelId: number };
export type WorkerHelperRequest = { helperPort: MessagePort };
export type WorkerMessage = WorkerRequest | WorkerPrewarmRequest | WorkerCancelRequest | WorkerHelperRequest;
export type Update =
  | { id?: number; status: 'ready' }
  | { id?: number; status: 'cancelled' }
  | { id?: number; status: 'progress'; done: number; total: number; loading?: boolean }
  | { id?: number; status: 'partial'; output: Performance; doneWindows: number; totalWindows: number; readyNotes: number }
  | { id?: number; status: 'result'; output: Performance }
  | { id?: number; status: 'error' | 'backend-error'; message: string };
export type Progress = (done: number, total: number, loading?: boolean) => void;
