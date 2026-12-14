import { generator, type Run } from './runtime';
import { dexter } from './dexter';
import { pianist } from './pianist';
import { planPedals } from './pedaling';
import { virtuoso } from './virtuoso';
import type { Progress, RenderRequest } from './types';

export async function predict({ model, score, seed, dexSteps }: RenderRequest, run: Run, progress: Progress) {
  const rng = generator(seed);
  const output =
    model === 'pianist'
      ? await pianist(score, run, rng.uniform, progress)
      : model === 'dexter'
        ? await dexter(score, run, rng.normal, dexSteps, progress)
        : await virtuoso(score, run, rng.normal, progress);
  if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite)))
    throw new Error('Non-finite model prediction');
  output.pedals.sort((a, b) => a.time - b.time);
  if (model === 'virtuosonet') output.pedals = planPedals(score, output);
  return output;
}
