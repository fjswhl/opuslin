import { generator, type Run } from './runtime';
import { dexter } from './dexter';
import { opuslinPerformerV4 } from './opuslinPerformerV4';
import { pianist } from './pianist';
import { applyWrittenPedals, planPedals } from './pedaling';
import { virtuoso } from './virtuoso';
import type { Progress, RenderRequest } from './types';

export async function predict(
  { model, score, seed, dexSteps, styleId, cfgScale }: RenderRequest,
  run: Run,
  progress: Progress,
) {
  const rng = generator(seed);
  const output =
    model === 'rubato'
      ? await opuslinPerformerV4(score, run, rng.normal, progress, { styleId, cfgScale })
      : model === 'pianist'
        ? await pianist(score, run, rng.uniform, progress)
        : model === 'dexter'
          ? await dexter(score, run, rng.normal, dexSteps, progress)
          : await virtuoso(score, run, rng.normal, progress);
  if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite)))
    throw new Error('Non-finite model prediction');
  output.pedals.sort((a, b) => a.time - b.time);
  if (model === 'virtuosonet') output.pedals = planPedals(score, output);
  else if (model === 'rubato') output.pedals = applyWrittenPedals(score, output);
  return output;
}
