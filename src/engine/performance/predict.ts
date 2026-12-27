import { generator, type Run } from './runtime';
import { finalizeOpuslinV10Pedals, opuslinPerformerV10 } from './opuslinPerformerV10';
import { applyWrittenPedals } from './pedaling';
import type { Performance, Progress, RenderRequest } from './types';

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
  const output = await opuslinPerformerV10(score, run, rng.normal, progress, {
    styleId,
    cfgScale,
    helperPorts,
    onPartial: onPartial
      ? (raw, doneW, totalW, readyNotes) => {
          finalizeOpuslinV10Pedals(score, raw, applyWrittenPedals);
          onPartial(raw, doneW, totalW, readyNotes);
        }
      : undefined,
  });
  if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite)))
    throw new Error('Non-finite model prediction');
  finalizeOpuslinV10Pedals(score, output, applyWrittenPedals);
  return output;
}
