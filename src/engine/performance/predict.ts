import { generator, type Run } from './runtime';
import { dexter } from './dexter';
import { finalizeOpuslinV6Pedals, opuslinPerformerV6, type OpuslinV6RawResult } from './opuslinPerformerV6';
import { pianist } from './pianist';
import { applyWrittenPedals, planPedals } from './pedaling';
import { virtuoso } from './virtuoso';
import type { Performance, Progress, RenderRequest } from './types';

export async function predict(
  { model, score, seed, dexSteps, styleId, cfgScale }: RenderRequest,
  run: Run,
  progress: Progress,
  onPartial?: (output: Performance, doneWindows: number, totalWindows: number, readyNotes: number) => void,
  helperPorts?: MessagePort[],
) {
  const rng = generator(seed);
  const output =
    model === 'rubato'
      ? await opuslinPerformerV6(score, run, rng.normal, progress, {
          styleId,
          cfgScale,
          helperPorts,
          onPartial: onPartial
            ? (raw, doneW, totalW, readyNotes) => {
                finalizeOpuslinV6Pedals(score, raw, applyWrittenPedals);
                onPartial(raw, doneW, totalW, readyNotes);
              }
            : undefined,
        })
      : model === 'pianist'
        ? await pianist(score, run, rng.uniform, progress)
        : model === 'dexter'
          ? await dexter(score, run, rng.normal, dexSteps, progress)
          : await virtuoso(score, run, rng.normal, progress);
  if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite)))
    throw new Error('Non-finite model prediction');
  if (model === 'virtuosonet') {
    output.pedals.sort((a, b) => a.time - b.time);
    output.pedals = planPedals(score, output);
  } else if (model === 'rubato') {
    finalizeOpuslinV6Pedals(score, output as OpuslinV6RawResult, applyWrittenPedals);
  } else {
    output.pedals.sort((a, b) => a.time - b.time);
  }
  return output;
}
