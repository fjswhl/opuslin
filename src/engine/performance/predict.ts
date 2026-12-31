import { generator, type Run } from './runtime';
import { finalizeOpuslinV11Pedals, opuslinPerformerV11 } from './opuslinPerformerV11';
import { finalizeOpuslinV12Pedals, RubatoCpuEngineV12 } from './opuslinPerformerV12';
import { applyWrittenPedals } from './pedaling';
import type { Performance, Progress, RenderRequest } from './types';

export async function predictOrv12(
  { score, seed, styleId, cfgScale, arcMode, background }: RenderRequest,
  engineOrBlob: RubatoCpuEngineV12 | Uint8Array,
  progress: Progress,
  onPartial?: (
    output: Performance,
    doneWindows: number,
    totalWindows: number,
    readyNotes: number,
  ) => void,
  shouldAbort?: () => boolean,
) {
  const engine =
    engineOrBlob instanceof RubatoCpuEngineV12
      ? engineOrBlob
      : new RubatoCpuEngineV12(engineOrBlob);
  const rng = generator(seed);
  const output = await engine.predict(score, rng.normal, progress, {
    styleId,
    cfgScale,
    arcMode,
    background,
    shouldAbort,
    onPartial: onPartial
      ? (raw, doneW, totalW, readyNotes) => {
          finalizeOpuslinV12Pedals(score, raw, applyWrittenPedals);
          onPartial(raw, doneW, totalW, readyNotes);
        }
      : undefined,
  });
  if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite))) {
    throw new Error('Non-finite ORV12 model prediction');
  }
  finalizeOpuslinV12Pedals(score, output, applyWrittenPedals);
  return output;
}

export async function predict(
  { score, seed, styleId, cfgScale }: RenderRequest,
  run: Run,
  progress: Progress,
  onPartial?: (
    output: Performance,
    doneWindows: number,
    totalWindows: number,
    readyNotes: number,
  ) => void,
  helperPorts?: MessagePort[],
) {
  const rng = generator(seed);
  const output = await opuslinPerformerV11(score, run, rng.normal, progress, {
    styleId,
    cfgScale,
    helperPorts,
    onPartial: onPartial
      ? (raw, doneW, totalW, readyNotes) => {
          finalizeOpuslinV11Pedals(score, raw, applyWrittenPedals);
          onPartial(raw, doneW, totalW, readyNotes);
        }
      : undefined,
  });
  if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite)))
    throw new Error('Non-finite model prediction');
  finalizeOpuslinV11Pedals(score, output, applyWrittenPedals);
  return output;
}
