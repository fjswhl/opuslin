/**
 * Pure-TypeScript Neural Semi-CRF backward Viterbi decoder, ContinuousBernoulli offset
 * refinement, and overlapping-segment event merger for Transkun 2.0.
 *
 * Mirrors `transkun.CRF.NeuralSemiCRFInterval.viterbiBackward` and
 * `transkun.ModelTransformer.TransKun.transcribe`.
 */

export interface TranskunRawEvent {
  start: number;
  end: number;
  /** Positive (21..108) for piano MIDI pitch; negative (-64, -67) for pedal CC switches. */
  pitch: number;
  velocity: number;
  hasOnset: boolean;
  hasOffset: boolean;
}

/**
 * Exact backward Viterbi decoding for a batch slice of P symbols.
 *
 * @param scoreSlice Float32Array of shape [P, T, T] where index ((p * T + endPos) * T + beginPos)
 *                   corresponds to PyTorch `score[endPos, beginPos, p]`.
 * @param numSymbols P
 * @param T          Number of frames (e.g. 691)
 * @param forcedStartPos Length-P starting frame indices for backtracking.
 */
export function viterbiBackwardSlice(
  scoreSlice: Float32Array,
  numSymbols: number,
  T: number,
  forcedStartPos: number[],
): Array<Array<[number, number]>> {
  const q = new Float32Array(T);
  const nextEnd = new Int32Array(T);
  const results: Array<Array<[number, number]>> = new Array(numSymbols);
  const strideP = T * T;

  for (let p = 0; p < numSymbols; p++) {
    const base = p * strideP;
    const diagLast = scoreSlice[base + (T - 1) * T + (T - 1)];
    q[T - 1] = diagLast > 0 ? diagLast : 0;

    // Backward DP from t = T - 2 down to 0 (noiseScore is identically 0 in Transkun 2.0)
    for (let t = T - 2; t >= 0; t--) {
      let bestVal = q[t + 1]; // selection = -1 (skip)
      let bestEnd = -1;

      for (let e = t + 1; e < T; e++) {
        const cand = q[e] + scoreSlice[base + e * T + t];
        if (cand > bestVal) {
          bestVal = cand;
          bestEnd = e;
        }
      }

      nextEnd[t] = bestEnd;
      const diag = scoreSlice[base + t * T + t];
      q[t] = bestVal + (diag > 0 ? diag : 0);
    }

    // Backtrack from forcedStartPos[p]
    const intervals: Array<[number, number]> = [];
    let j = Math.max(0, Math.min(T - 1, forcedStartPos[p] ?? 0));
    while (j < T - 1) {
      if (scoreSlice[base + j * T + j] > 0) {
        intervals.push([j, j]);
      }
      const chosenEnd = nextEnd[j];
      if (chosenEnd < 0) {
        j += 1;
      } else {
        intervals.push([j, chosenEnd]);
        j = chosenEnd;
      }
    }
    if (diagLast > 0) {
      intervals.push([T - 1, T - 1]);
    }
    results[p] = intervals;
  }

  return results;
}

/** Exact mean of PyTorch `ContinuousBernoulli(logits=logit)` clamped to [-0.5, 0.5] after (mean - 0.5)/0.99. */
export function continuousBernoulliOffset(logit: number): number {
  const clampedLogit = Math.max(-40, Math.min(40, logit));
  const p = 1.0 / (1.0 + Math.exp(-clampedLogit));
  let mean: number;
  if (Math.abs(p - 0.5) < 1e-4) {
    // Stable Taylor expansion around p = 0.5: 0.5 + (p - 0.5)/3
    mean = 0.5 + (p - 0.5) / 3.0;
  } else {
    const denom = 2.0 * p - 1.0;
    mean = p / denom + 1.0 / (2.0 * Math.atanh(-denom));
  }
  const v = (mean - 0.5) / 0.99;
  return v < -0.5 ? -0.5 : v > 0.5 ? 0.5 : v;
}

/**
 * Builds attribute MLP input `[N, 3*D]` (`cat([ctx_a, ctx_b, ctx_a * ctx_b])`)
 * for all decoded intervals in a single chunk.
 */
export function buildAttributeInputs(
  ctx: Float32Array,
  T: number,
  D: number,
  paths: Array<Array<[number, number]>>,
): { attrInput: Float32Array; count: number } {
  let count = 0;
  for (const symPaths of paths) count += symPaths.length;
  const attrInput = new Float32Array(count * 3 * D);
  if (count === 0) return { attrInput, count: 0 };

  let row = 0;
  const strideSym = T * D;
  for (let s = 0; s < paths.length; s++) {
    const symBase = s * strideSym;
    for (const [a, b] of paths[s]) {
      const offA = symBase + a * D;
      const offB = symBase + b * D;
      const outBase = row * 3 * D;
      for (let d = 0; d < D; d++) {
        const va = ctx[offA + d];
        const vb = ctx[offB + d];
        attrInput[outBase + d] = va;
        attrInput[outBase + D + d] = vb;
        attrInput[outBase + 2 * D + d] = va * vb;
      }
      row++;
    }
  }
  return { attrInput, count };
}

/**
 * Decodes chunk-local events and next `lastP` frame indices from attribute MLP outputs.
 */
export function decodeChunkEvents(
  paths: Array<Array<[number, number]>>,
  targetMidiPitch: number[],
  velocityLogits: Float32Array,
  refinedOf: Float32Array,
  frameDur: number,
  lastFrameIdx: number,
): { events: TranskunRawEvent[]; lastP: number[] } {
  const events: TranskunRawEvent[] = [];
  const lastP: number[] = new Array(targetMidiPitch.length);
  let idx = 0;

  for (let j = 0; j < targetMidiPitch.length; j++) {
    const eventType = targetMidiPitch[j];
    let lastEnd = 0;
    let curLastP = 0;

    for (const [a, b] of paths[j]) {
      // Hamming criterion (argmax of 128 velocity logits)
      const vBase = idx * 128;
      let bestVel = 0;
      let bestScore = -Infinity;
      for (let v = 0; v < 128; v++) {
        const sc = velocityLogits[vBase + v];
        if (sc > bestScore) {
          bestScore = sc;
          bestVel = v;
        }
      }

      const oBase = idx * 4;
      const off0 = continuousBernoulliOffset(refinedOf[oBase]);
      const off1 = continuousBernoulliOffset(refinedOf[oBase + 1]);
      const pres0 = refinedOf[oBase + 2] > 0;
      const pres1 = refinedOf[oBase + 3] > 0;

      let start = (a + off0) * frameDur;
      let end = (b + off1) * frameDur;
      const hasOnset = a > 0 || pres0;
      const hasOffset = b < lastFrameIdx || pres1;

      if (start < lastEnd) start = lastEnd;
      if (end < start + 1e-8) end = start + 1e-8;
      lastEnd = end;

      events.push({
        start,
        end,
        pitch: eventType,
        velocity: bestVel,
        hasOnset,
        hasOffset,
      });

      if (hasOffset) curLastP = b;
      idx++;
    }
    lastP[j] = curLastP;
  }

  events.sort((x, y) => x.start - y.start || x.end - y.end || x.pitch - y.pitch);
  return { events, lastP };
}

/**
 * Merges chunk-local events across overlapping 16s/8s windows exactly like `TransKun.transcribe`.
 */
export class TranskunEventMerger {
  private readonly eventsByType = new Map<number, TranskunRawEvent[]>();

  addChunk(chunkEvents: TranskunRawEvent[], beginTime: number): TranskunRawEvent[] {
    const newlyConfirmed: TranskunRawEvent[] = [];
    for (const raw of chunkEvents) {
      const start = Math.max(0, raw.start + beginTime);
      const end = Math.max(start, raw.end + beginTime);
      const e: TranskunRawEvent = {
        ...raw,
        start,
        end,
      };

      let list = this.eventsByType.get(e.pitch);
      if (!list) {
        list = [];
        this.eventsByType.set(e.pitch, list);
      }

      if (list.length > 0) {
        const last = list[list.length - 1];
        if (e.start < last.end) {
          if (e.hasOnset) {
            list[list.length - 1] = e;
          } else {
            last.hasOffset = e.hasOffset;
            last.end = Math.max(e.end, last.end);
          }
          continue;
        }
      }

      if (e.hasOnset) {
        list.push(e);
        if (e.pitch > 0) newlyConfirmed.push(e);
      }
    }
    return newlyConfirmed;
  }

  finalize(): TranskunRawEvent[] {
    const all: TranskunRawEvent[] = [];
    for (const list of this.eventsByType.values()) {
      if (list.length > 0) {
        list[list.length - 1].hasOffset = true;
      }
      for (const e of list) {
        if (e.hasOffset) all.push(e);
      }
    }
    return resolveOverlappingEvents(all);
  }
}

export function resolveOverlappingEvents(events: TranskunRawEvent[]): TranskunRawEvent[] {
  const sorted = [...events].sort((a, b) => a.start - b.start || a.end - b.end || a.pitch - b.pitch);
  const out: TranskunRawEvent[] = [];
  const lastIdxByPitch = new Map<number, number>();

  for (const ev of sorted) {
    const prevIdx = lastIdxByPitch.get(ev.pitch);
    if (prevIdx !== undefined && out[prevIdx].end > ev.start) {
      out[prevIdx].end = ev.start;
    }
    lastIdxByPitch.set(ev.pitch, out.length);
    out.push({ ...ev });
  }

  out.sort((a, b) => a.start - b.start || a.end - b.end || a.pitch - b.pitch);
  return out.filter((n) => n.start < n.end);
}
