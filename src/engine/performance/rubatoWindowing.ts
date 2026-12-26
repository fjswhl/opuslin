/**
 * Shared runtime-neutral windowing, time-grid, phrase-pooling, and pedal finalization helpers
 * for OpuslinRubato performers (v4 through v7).
 *
 * Depends only on `./rubatoScoreFeatures` (constants) and `./types`.
 */

import {
  OPUSLIN_V6_FIRST_WINDOW_LEN,
  OPUSLIN_V6_MAX_WIN_PHRASES,
  OPUSLIN_V6_OVERLAP,
  OPUSLIN_V6_TARGET_DIM,
  OPUSLIN_V6_WINDOW_LEN,
  OPUSLIN_V6_WINDOW_STRIDE,
} from './rubatoScoreFeatures';
import type { ModelScore, Pedal, Performance } from './types';

const TEACHER_STEPS = 8;
const STEP_FACTOR = 1.6;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function buildV4TimeGrid(steps: number, factor = STEP_FACTOR): number[] {
  if (steps <= 1) return [0, 1];
  if (Math.abs(factor - 1) < 1e-4) return Array.from({ length: steps + 1 }, (_, i) => i / steps);
  const raw = Array.from({ length: steps + 1 }, (_, i) => Math.pow(factor, i));
  const diffs: number[] = [];
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const d = Math.abs(raw[i + 1] - raw[i]);
    diffs.push(d);
    sum += d;
  }
  const ts = [0];
  let acc = 0;
  for (let i = 0; i < steps; i++) {
    acc += diffs[i] / sum;
    ts.push(Math.min(1, acc));
  }
  ts[steps] = 1;
  return ts;
}

export function getV4DistillGrid(steps: 2 | 4): number[] {
  const ts8 = buildV4TimeGrid(TEACHER_STEPS, STEP_FACTOR);
  return steps === 4
    ? [ts8[0], ts8[2], ts8[4], ts8[6], ts8[8]]
    : [ts8[0], ts8[4], ts8[8]];
}

/**
 * Progressive overlapping window schedule for OpuslinRubato v6+:
 * - Short/medium pieces (`n <= 1024`): single seamless window `[0, n]`.
 * - Long pieces (`n > 1024`): fast-start 512-note Window 0 (~2.3x quicker time-to-play!),
 *   followed by full 1,024-note windows with 256-note smooth cosine overlap (`[256, 1280]`,
 *   `[1024, 2048]`, ...).
 */
export function buildOpuslinV6Windows(n: number): Array<[number, number]> {
  if (n <= 0) return [];
  if (n <= OPUSLIN_V6_WINDOW_LEN) return [[0, n]];
  const windows: Array<[number, number]> = [[0, OPUSLIN_V6_FIRST_WINDOW_LEN]];
  let s = OPUSLIN_V6_FIRST_WINDOW_LEN - OPUSLIN_V6_OVERLAP; // 256
  while (s < n) {
    const e = Math.min(n, s + OPUSLIN_V6_WINDOW_LEN);
    windows.push([s, e]);
    if (e >= n) break;
    s += OPUSLIN_V6_WINDOW_STRIDE;
  }
  return windows;
}

/**
 * Build window-local contiguous phrase IDs `[0..P-1]` and normalized pooling matrix `[P, L]`.
 */
export function buildWindowPhraseInputsV6(phraseId: Int16Array, start: number, end: number): {
  winPhraseIdx: Int32Array;
  phrasePoolW: Float32Array;
  nPhrases: number;
} {
  const L = end - start;
  const winPhraseIdx = new Int32Array(L);
  const p0 = phraseId[start];
  let maxP = 0;
  for (let i = 0; i < L; i++) {
    const lp = clamp(phraseId[start + i] - p0, 0, OPUSLIN_V6_MAX_WIN_PHRASES - 1);
    winPhraseIdx[i] = lp;
    if (lp > maxP) maxP = lp;
  }
  const nPhrases = maxP + 1;
  const counts = new Float32Array(nPhrases);
  for (let i = 0; i < L; i++) counts[winPhraseIdx[i]] += 1;
  const phrasePoolW = new Float32Array(nPhrases * L);
  for (let i = 0; i < L; i++) {
    const p = winPhraseIdx[i];
    phrasePoolW[p * L + i] = 1.0 / Math.max(1.0, counts[p]);
  }
  return { winPhraseIdx, phrasePoolW, nPhrases };
}

/**
 * Physical Unpedaled Finger-Hold Continuity Guard:
 * If the neural model relied on sustain pedal (`ped5 >= 0.35`) to release a non-staccato key early
 * (e.g. wide leaping chords in Maiden's Prayer), and explicit written `<pedal>` marks later lifted
 * the pedal on that beat, hold the chord cleanly with the fingers instead of chopping it to staccato.
 */
export type OpuslinV6RawResult = Performance & {
  _pred12?: Float32Array;
  _writtenDurArr?: Float64Array;
};

/**
 * Strip temporary internal v6 buffers after `applyWrittenPedals` + `guardUnpedaledLegatoV6`.
 */
export function finalizeOpuslinV6Pedals(
  score: ModelScore,
  output: OpuslinV6RawResult,
  applyWritten: (s: ModelScore, p: Performance) => Pedal[],
): Performance {
  output.pedals.sort((a, b) => a.time - b.time);
  output.pedals = applyWritten(score, output);
  if (output._pred12 && output._writtenDurArr) {
    guardUnpedaledLegatoV6(score, output, output._pred12, output._writtenDurArr);
    delete output._pred12;
    delete output._writtenDurArr;
  }
  return output;
}

export function guardUnpedaledLegatoV6(
  score: ModelScore,
  perf: Performance,
  pred12: Float32Array,
  writtenDurArr: Float64Array,
): void {
  const cc64 = perf.pedals.filter((c) => c.number === 64).sort((a, b) => a.time - b.time);
  const pedalAt = (t: number) => {
    let lo = 0, hi = cc64.length;
    while (lo < hi) {
      const m = (lo + hi) >>> 1;
      if (cc64[m].time <= t) lo = m + 1;
      else hi = m;
    }
    return lo > 0 ? cc64[lo - 1].value : 0;
  };
  const n = perf.notes.length;
  const nextSame = new Map<number, number>();
  const nextStrike = new Float64Array(n).fill(Infinity);
  for (let i = n - 1; i >= 0; i--) {
    const p = perf.notes[i].p;
    const nxt = nextSame.get(p);
    if (nxt !== undefined) nextStrike[i] = nxt;
    nextSame.set(p, perf.notes[i].s);
  }
  for (let i = 0; i < n; i++) {
    const sc = score.notes[i];
    const nt = perf.notes[i];
    if (!sc || !nt || sc.notation?.[3] || sc.notation?.[8]) continue;
    const wd = writtenDurArr[i] || sc.d;
    const isSlurLegato = Boolean((sc.slurBeam?.[0] || sc.slurBeam?.[1]) && !sc.slurBeam?.[2]);
    if (wd < 0.08) continue;
    const predPed = pred12[i * OPUSLIN_V6_TARGET_DIM + 5] ?? 0;
    const needSlurGuard = isSlurLegato && nt.d < wd * 0.94;
    const needPedalGuard = predPed >= 0.35 && nt.d < wd * 0.78;
    if ((needSlurGuard || needPedalGuard) && pedalAt(nt.s + nt.d + 0.015) < 52) {
      const targetRatio = needSlurGuard ? 0.94 : 0.88;
      const maxHold = Math.max(nt.d, nextStrike[i] - nt.s - 0.010);
      nt.d = Math.min(maxHold, Math.max(nt.d, wd * targetRatio));
    }
  }
}
