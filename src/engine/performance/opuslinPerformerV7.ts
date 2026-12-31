/**
 * Shared Rubato v7+ feature extraction, macro conditioning, windowing, and streaming helpers
 * reused by OpuslinRubato v9 (`opuslinPerformerV9.ts`).
 */

import {
  extractOpuslinV6Features,
  OPUSLIN_V4_MAX_BARS,
  OPUSLIN_V4_NUM_STYLES,
  OPUSLIN_V4_WINDOW_LEN,
  OPUSLIN_V6_BAR_FEATURE_DIM,
  OPUSLIN_V6_FEATURE_DIM,
  OPUSLIN_V6_MAX_WIN_PHRASES,
} from './rubatoScoreFeatures';
import {
  buildOpuslinV6Windows,
  buildWindowPhraseInputsV6,
  finalizeOpuslinV6Pedals,
  type OpuslinV6RawResult,
} from './rubatoWindowing';
import type { ModelScore } from './types';

export type OpuslinV7RawResult = OpuslinV6RawResult;

export const OPUSLIN_V7_FEATURE_DIM = 128;
export const OPUSLIN_V7_BAR_FEATURE_DIM = 80;
export const OPUSLIN_V7_BAR_TARGET_DIM = 10;
export const OPUSLIN_V7_MACRO_DIM = 256;
export const OPUSLIN_V7_MACRO_RAW_DIM = OPUSLIN_V7_MACRO_DIM + OPUSLIN_V7_BAR_TARGET_DIM; // 266
export const OPUSLIN_V7_MACRO_COND_DIM = OPUSLIN_V7_MACRO_DIM + 4 * OPUSLIN_V7_BAR_TARGET_DIM + 8; // 304
export const OPUSLIN_V7_PHRASE_DIM = 256;
export const OPUSLIN_V7_PHRASE_TARGET_DIM = 6;
export const OPUSLIN_V7_PHRASE_COND_DIM =
  OPUSLIN_V7_PHRASE_DIM + 4 * OPUSLIN_V7_PHRASE_TARGET_DIM + 8; // 288
export const OPUSLIN_V7_ENC_DIM = 384;
export const OPUSLIN_V7_TARGET_DIM = 12;
export const OPUSLIN_V7_STYLE_DIM = 32;
export const OPUSLIN_V7_MAX_BARS = OPUSLIN_V4_MAX_BARS; // 1024
export const OPUSLIN_V7_MAX_WIN_PHRASES = OPUSLIN_V6_MAX_WIN_PHRASES; // 64
export const OPUSLIN_V7_WINDOW_LEN = OPUSLIN_V4_WINDOW_LEN; // 1024
export const OPUSLIN_V7_NUM_STYLES = OPUSLIN_V4_NUM_STYLES; // 16

export const buildOpuslinV7Windows = buildOpuslinV6Windows;
export const buildWindowPhraseInputsV7 = buildWindowPhraseInputsV6;
export const finalizeOpuslinV7Pedals = finalizeOpuslinV6Pedals;

const DISSONANCE_W = [0.0, 1.0, 0.35, 0.0, 0.0, 0.12, 0.7, 0.0, 0.0, 0.0, 0.3, 1.0] as const;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

function percentileSorted(sorted: Float32Array, pct: number): number {
  const n = sorted.length;
  if (!n) return 0;
  if (n === 1) return sorted[0];
  const idx = (pct / 100) * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.min(n - 1, Math.ceil(idx));
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

export interface ExtractedOpuslinV7 {
  features: Float32Array; // [N * 128]
  barFeatures: Float32Array; // [nBars * 80]
  noteBarIdx: Int16Array; // [N]
  barFirstOcc: Int16Array; // [nBars]
  phraseId: Int16Array; // [N]
  nBars: number;
  gid: Int32Array; // [N]
  spans: Array<[number, number]>;
}

/**
 * Exact 1:1 TypeScript mirror of `features_v7.py:extract_score_features_v7`.
 * Builds 128-dim note features + 80-dim whole-piece structural/acoustic bar features.
 */
export function extractOpuslinV7Features(score: ModelScore): ExtractedOpuslinV7 {
  const v6 = extractOpuslinV6Features(score);
  const {
    features: f112,
    barFeatures: bf64,
    noteBarIdx,
    barFirstOcc,
    phraseId,
    nBars,
    gid,
    spans,
  } = v6;
  const notes = score.notes;
  const n = notes.length;

  const f128 = new Float32Array(n * OPUSLIN_V7_FEATURE_DIM);
  const bf80 = new Float32Array(nBars * OPUSLIN_V7_BAR_FEATURE_DIM);
  for (let i = 0; i < n; i++) {
    f128.set(
      f112.subarray(i * OPUSLIN_V6_FEATURE_DIM, (i + 1) * OPUSLIN_V6_FEATURE_DIM),
      i * OPUSLIN_V7_FEATURE_DIM,
    );
  }
  for (let m = 0; m < nBars; m++) {
    bf80.set(
      bf64.subarray(m * OPUSLIN_V6_BAR_FEATURE_DIM, (m + 1) * OPUSLIN_V6_BAR_FEATURE_DIM),
      m * OPUSLIN_V7_BAR_FEATURE_DIM,
    );
  }
  if (n === 0 || nBars === 0) {
    return {
      features: f128,
      barFeatures: bf80,
      noteBarIdx,
      barFirstOcc,
      phraseId,
      nBars,
      gid,
      spans,
    };
  }

  const F = OPUSLIN_V7_FEATURE_DIM;
  const BF = OPUSLIN_V7_BAR_FEATURE_DIM;
  const gCount = spans.length;
  const pitch = new Float32Array(n);
  const pc = new Int32Array(n);
  const durQ = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pitch[i] = notes[i].p;
    pc[i] = ((notes[i].p % 12) + 12) % 12;
    durQ[i] = Math.max(0.02, notes[i].length);
  }
  const gQ = new Float32Array(gCount);
  for (let g = 0; g < gCount; g++) gQ[g] = notes[spans[g][0]].quarter;

  // 1. Whole-piece pitch ceiling & voice-role assignment (cols 112, 118, 119, 114)
  const pSorted = Float32Array.from(pitch).sort();
  const p50 = percentileSorted(pSorted, 50);
  const p90 = percentileSorted(pSorted, 90);
  const p98 = percentileSorted(pSorted, 98);
  const p99 = percentileSorted(pSorted, 99);
  const pSpan98 = Math.max(6.0, p98 - p50);

  const pitchPct = new Float32Array(n);
  const roleBucket = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const fOff = i * F;
    const pp = clamp((pitch[i] - p50) / pSpan98, -2.0, 1.5);
    pitchPct[i] = pp;
    f128[fOff + 112] = pp;

    const sky = f128[fOff + 35];
    const hand = f128[fOff + 76];
    const melSal = f128[fOff + 78];
    const innerMel = f128[fOff + 106];
    const isMinInChord = f128[fOff + 32] > 0.5;

    const isLead = sky >= 0.85 || melSal >= 0.55;
    const isInner = !isLead && innerMel >= 0.45;
    const isBass = !isLead && !isInner && isMinInChord && (hand < 0.0 || pitch[i] < 56.0);
    if (isLead) {
      f128[fOff + 118] = 1.0;
      roleBucket[i] = 3;
    } else if (isInner) {
      f128[fOff + 118] = 0.5;
      roleBucket[i] = 2;
    } else if (isBass) {
      f128[fOff + 118] = -1.0;
      roleBucket[i] = 0;
    } else {
      f128[fOff + 118] = 0.0;
      roleBucket[i] = 1;
    }
  }

  // Forward pass: upward leap into apex (col 114)
  const lastPRole = new Float32Array([-1, -1, -1, -1]);
  const curPRole = new Float32Array(4);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    curPRole.fill(-1);
    for (let i = s; i < e; i++) {
      const rb = roleBucket[i];
      const pi = pitch[i];
      if (lastPRole[rb] >= 0) {
        const upLeap = Math.max(0, pi - lastPRole[rb]);
        if (pitchPct[i] > 0) {
          f128[i * F + 114] = clamp(upLeap / 12.0, 0, 1.5) * clamp(pitchPct[i], 0, 1.5);
        }
      }
      if (curPRole[rb] < 0 || (rb >= 2 && pi > curPRole[rb]) || (rb === 0 && pi < curPRole[rb])) {
        curPRole[rb] = pi;
      }
    }
    for (let rb = 0; rb < 4; rb++) {
      if (curPRole[rb] >= 0) lastPRole[rb] = curPRole[rb];
    }
  }

  // Backward pass: same-voice next IOI (col 119)
  const nextQRole = new Float32Array([-1, -1, -1, -1]);
  const seenRb = new Uint8Array(4);
  for (let g = gCount - 1; g >= 0; g--) {
    const [s, e] = spans[g];
    const qg = gQ[g];
    seenRb.fill(0);
    for (let i = s; i < e; i++) {
      const rb = roleBucket[i];
      const ioiV = nextQRole[rb] >= 0 ? Math.max(0, nextQRole[rb] - qg) : durQ[i];
      f128[i * F + 119] = Math.log1p(Math.min(16.0, ioiV)) / 2.8;
      seenRb[rb] = 1;
    }
    for (let rb = 0; rb < 4; rb++) {
      if (seenRb[rb]) nextQRole[rb] = qg;
    }
  }

  // 2. Harmonic Surprise (col 116) & Analytic Polyphonic Acoustic Decay (cols 120..123)
  const ctxChroma = new Float32Array(12);
  const ringPc = new Float32Array(12);
  const curC = new Float32Array(12);
  const curPcSeen = new Uint8Array(12);
  let ringBass = 0,
    ringMid = 0,
    ringTreb = 0;

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const dq = g > 0 ? Math.max(0, gQ[g] - gQ[g - 1]) : 0;
    if (dq > 0) {
      const decCtx = Math.exp(-dq / 8.0);
      const decPc = Math.exp(-dq / 2.2);
      for (let k = 0; k < 12; k++) {
        ctxChroma[k] *= decCtx;
        ringPc[k] *= decPc;
      }
      ringBass *= Math.exp(-dq / 3.5);
      ringMid *= Math.exp(-dq / 2.0);
      ringTreb *= Math.exp(-dq / 1.1);
    }

    curC.fill(0);
    curPcSeen.fill(0);
    for (let i = s; i < e; i++) {
      const pClass = pc[i];
      curC[pClass] += 0.5 + 0.5 * Math.min(2.0, durQ[i]);
      curPcSeen[pClass] = 1;
    }

    let dot = 0,
      nCur = 0,
      nCtx = 0;
    for (let k = 0; k < 12; k++) {
      dot += curC[k] * ctxChroma[k];
      nCur += curC[k] * curC[k];
      nCtx += ctxChroma[k] * ctxChroma[k];
    }
    let harmSurp = 0;
    if (nCur > 1e-10 && nCtx > 1e-10) {
      harmSurp = clamp(1.0 - dot / (Math.sqrt(nCur) * Math.sqrt(nCtx)), 0, 1);
    }

    let ringSum = 0;
    for (let k = 0; k < 12; k++) ringSum += ringPc[k];
    let acClash = 0;
    if (ringSum > 0.15) {
      let clash = 0;
      for (let pNew = 0; pNew < 12; pNew++) {
        if (!curPcSeen[pNew]) continue;
        for (let pOld = 0; pOld < 12; pOld++) {
          if (ringPc[pOld] > 0.02) {
            clash += ringPc[pOld] * DISSONANCE_W[(((pNew - pOld) % 12) + 12) % 12];
          }
        }
      }
      acClash = clamp(clash / (ringSum + 1.0), 0, 1);
    }

    const acBass = clamp(Math.log1p(ringBass) / 2.5, 0, 1.5);
    const acMid = clamp(Math.log1p(ringMid) / 2.5, 0, 1.5);
    const acTreb = clamp(Math.log1p(ringTreb) / 2.5, 0, 1.5);

    for (let i = s; i < e; i++) {
      const fOff = i * F;
      f128[fOff + 116] = harmSurp;
      f128[fOff + 120] = acBass;
      f128[fOff + 121] = acMid;
      f128[fOff + 122] = acTreb;
      f128[fOff + 123] = acClash;
    }

    for (let k = 0; k < 12; k++) ctxChroma[k] += curC[k];
    for (let i = s; i < e; i++) {
      const wE = Math.min(2.0, 0.45 + 0.55 * durQ[i]);
      ringPc[pc[i]] += wE;
      if (pitch[i] < 50.0) ringBass += wE;
      else if (pitch[i] < 72.0) ringMid += wE;
      else ringTreb += wE;
    }
  }

  // 3. Dry-touch prior & continuous phrase boundary strength + approach/decay (cols 124..127)
  const bndStr = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const fOff = i * F;
    const isStacc = f128[fOff + 55];
    const inSlur = Math.max(f128[fOff + 52], f128[fOff + 53]);
    const slurEnd = f128[fOff + 54];
    const isBaroqueOrCls = Math.max(f128[fOff + 63], f128[fOff + 64]);
    const fastNote = durQ[i] <= 0.3 ? 1.0 : 0.0;
    f128[fOff + 124] = clamp(
      0.45 * isStacc +
        0.3 * isBaroqueOrCls * (1.0 - 0.5 * inSlur) +
        0.25 * fastNote * (1.0 - inSlur),
      0,
      1,
    );

    const follRestNorm = clamp(f128[fOff + 61] * 2.8, 0, 1);
    const bs = clamp(
      Math.max(
        f128[fOff + 99],
        f128[fOff + 103],
        0.85 * f128[fOff + 58],
        0.75 * follRestNorm,
        0.55 * slurEnd,
      ),
      0,
      1,
    );
    bndStr[i] = bs;
    f128[fOff + 125] = bs;
  }

  const gBnd = new Float32Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let mx = 0;
    for (let i = s; i < e; i++) if (bndStr[i] > mx) mx = bndStr[i];
    gBnd[g] = mx;
  }
  const prevBndQ = new Float32Array(gCount);
  const nextBndQ = new Float32Array(gCount);
  let lb = -1e6;
  for (let g = 0; g < gCount; g++) {
    prevBndQ[g] = lb;
    if (gBnd[g] >= 0.65) lb = gQ[g];
  }
  let nb = 1e6;
  for (let g = gCount - 1; g >= 0; g--) {
    if (gBnd[g] >= 0.65) nb = gQ[g];
    nextBndQ[g] = nb;
  }
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const qg = gQ[g];
    const dp = Math.max(0, qg - prevBndQ[g]);
    const dn = Math.max(0, nextBndQ[g] - qg);
    const vPrev = dp < 1e5 ? Math.exp(-dp / 4.0) : 0;
    const vNext = dn < 1e5 ? Math.exp(-dn / 4.0) : 0;
    for (let i = s; i < e; i++) {
      f128[i * F + 126] = vPrev;
      f128[i * F + 127] = vNext;
    }
  }

  // 4. Whole-piece bar structural climax, motif novelty & lookahead (bf80[:, 64..79] + f128[:, 113, 115, 117])
  const bCnt = new Float32Array(nBars);
  const bMaxP = new Float32Array(nBars).fill(p50);
  const bLeapMax = new Float32Array(nBars);
  const bHsurpSum = new Float32Array(nBars);
  const bHsurpMax = new Float32Array(nBars);
  const bAbassSum = new Float32Array(nBars);
  const bAclashSum = new Float32Array(nBars);
  const bBndMax = new Float32Array(nBars);
  const bDrySum = new Float32Array(nBars);
  const bChroma = new Float32Array(nBars * 12);
  const bRoles = new Uint8Array(nBars * 4);

  for (let i = 0; i < n; i++) {
    const b = clamp(noteBarIdx[i], 0, nBars - 1);
    const fOff = i * F;
    bCnt[b] += 1;
    if (pitch[i] > bMaxP[b]) bMaxP[b] = pitch[i];
    const lp = f128[fOff + 114];
    if (lp > bLeapMax[b]) bLeapMax[b] = lp;
    const hs = f128[fOff + 116];
    bHsurpSum[b] += hs;
    if (hs > bHsurpMax[b]) bHsurpMax[b] = hs;
    bAbassSum[b] += f128[fOff + 120];
    bAclashSum[b] += f128[fOff + 123];
    if (bndStr[i] > bBndMax[b]) bBndMax[b] = bndStr[i];
    bDrySum[b] += f128[fOff + 124];
    bChroma[b * 12 + pc[i]] += Math.min(2.0, durQ[i]);
    bRoles[b * 4 + roleBucket[i]] = 1;
  }

  const pSpan99 = Math.max(4.0, p99 - p90);
  const bPitchPct = new Float32Array(nBars);
  const bApexRaw = new Float32Array(nBars);
  for (let m = 0; m < nBars; m++) {
    bPitchPct[m] = clamp((bMaxP[m] - p50) / pSpan98, -1.5, 1.5);
    bApexRaw[m] = clamp((bMaxP[m] - p90) / pSpan99, 0, 1);
  }
  const bApexZone = Float32Array.from(bApexRaw);
  if (nBars >= 3) {
    bApexZone[0] = Math.max(bApexRaw[0], 0.45 * bApexRaw[1]);
    bApexZone[nBars - 1] = Math.max(bApexRaw[nBars - 1], 0.45 * bApexRaw[nBars - 2]);
    for (let m = 1; m < nBars - 1; m++) {
      bApexZone[m] = Math.max(bApexRaw[m], 0.45 * Math.max(bApexRaw[m - 1], bApexRaw[m + 1]));
    }
  }

  // Normalized bar chroma + motif novelty vs preceding 8 bars
  const bCnorm = new Float32Array(nBars * 12);
  for (let m = 0; m < nBars; m++) {
    let s2 = 0;
    const off = m * 12;
    for (let k = 0; k < 12; k++) s2 += bChroma[off + k] * bChroma[off + k];
    const inv = 1.0 / Math.max(1e-5, Math.sqrt(s2));
    for (let k = 0; k < 12; k++) bCnorm[off + k] = bChroma[off + k] * inv;
  }
  const bMotifNov = new Float32Array(nBars);
  for (let m = 1; m < nBars; m++) {
    const lo = Math.max(0, m - 8);
    let bestSim = -1;
    const curOff = m * 12;
    for (let pm = lo; pm < m; pm++) {
      let sim = 0;
      const pOff = pm * 12;
      for (let k = 0; k < 12; k++) sim += bCnorm[pOff + k] * bCnorm[curOff + k];
      if (sim > bestSim) bestSim = sim;
    }
    bMotifNov[m] = clamp(1.0 - bestSim, 0, 1);
  }

  let cntMean = 0;
  for (let m = 0; m < nBars; m++) cntMean += bCnt[m];
  cntMean /= nBars;
  let cntVar = 0;
  for (let m = 0; m < nBars; m++) {
    const d = bCnt[m] - cntMean;
    cntVar += d * d;
  }
  const cntSd = Math.max(1.5, Math.sqrt(cntVar / nBars));

  const rawClimax = new Float32Array(nBars);
  for (let m = 0; m < nBars; m++) {
    const densZ = clamp((bCnt[m] - cntMean) / cntSd, -1.5, 2.0);
    rawClimax[m] =
      0.42 * bPitchPct[m] +
      0.25 * bLeapMax[m] +
      0.22 * bHsurpMax[m] +
      0.18 * densZ +
      0.15 * bf80[m * BF + 56];
  }
  let clMu = 0;
  for (let m = 0; m < nBars; m++) clMu += rawClimax[m];
  clMu /= nBars;
  let clVar = 0;
  for (let m = 0; m < nBars; m++) {
    const d = rawClimax[m] - clMu;
    clVar += d * d;
  }
  const clSd = Math.max(0.18, Math.sqrt(clVar / nBars));

  const bClimaxPrior = new Float32Array(nBars);
  let mGlobalPeak = 0;
  for (let m = 0; m < nBars; m++) {
    bClimaxPrior[m] = Math.tanh((0.85 * (rawClimax[m] - clMu)) / clSd);
    if (bClimaxPrior[m] > bClimaxPrior[mGlobalPeak]) mGlobalPeak = m;
  }
  const peakSigma = Math.max(4.0, 0.12 * nBars);

  for (let m = 0; m < nBars; m++) {
    const safeB = Math.max(1.0, bCnt[m]);
    const bOff = m * BF;
    const roleSum = bRoles[m * 4] + bRoles[m * 4 + 1] + bRoles[m * 4 + 2] + bRoles[m * 4 + 3];
    bf80[bOff + 64] = bPitchPct[m];
    bf80[bOff + 65] = bApexZone[m];
    bf80[bOff + 66] = bLeapMax[m];
    bf80[bOff + 67] = bClimaxPrior[m];
    bf80[bOff + 68] = bHsurpSum[m] / safeB;
    bf80[bOff + 69] = bHsurpMax[m];
    bf80[bOff + 70] = bMotifNov[m];
    bf80[bOff + 71] = bAbassSum[m] / safeB;
    bf80[bOff + 72] = bAclashSum[m] / safeB;
    bf80[bOff + 73] = bBndMax[m];
    bf80[bOff + 74] = bDrySum[m] / safeB;
    bf80[bOff + 75] = roleSum / 4.0;
    bf80[bOff + 76] = bClimaxPrior[Math.min(nBars - 1, m + 1)];
    bf80[bOff + 77] = bClimaxPrior[Math.min(nBars - 1, m + 2)];
    bf80[bOff + 78] = bClimaxPrior[Math.max(0, m - 1)];
    bf80[bOff + 79] = Math.exp(-Math.abs(m - mGlobalPeak) / peakSigma);
  }

  for (let i = 0; i < n; i++) {
    const b = clamp(noteBarIdx[i], 0, nBars - 1);
    const fOff = i * F;
    f128[fOff + 113] = bApexZone[b];
    f128[fOff + 115] = bClimaxPrior[b];
    f128[fOff + 117] = bMotifNov[b];
  }

  for (let i = 0; i < f128.length; i++) if (!Number.isFinite(f128[i])) f128[i] = 0;
  for (let i = 0; i < bf80.length; i++) if (!Number.isFinite(bf80[i])) bf80[i] = 0;
  return {
    features: f128,
    barFeatures: bf80,
    noteBarIdx,
    barFirstOcc,
    phraseId,
    nBars,
    gid,
    spans,
  };
}

/**
 * Exact 1:1 TypeScript mirror of `model_v7.py:gather_note_macro_v7` (`[L, 304]`).
 */
export function gatherWindowNoteMacroV7(
  barCtx: Float32Array, // [nBars * 256]
  macroPlan: Float32Array, // [nBars * 10]
  noteBarIdx: Int16Array,
  barFirstOcc: Int16Array,
  start: number,
  end: number,
  nBars: number,
): Float32Array {
  const L = end - start;
  const out = new Float32Array(L * OPUSLIN_V7_MACRO_COND_DIM);
  const maxB = Math.max(0, nBars - 1);
  const P = OPUSLIN_V7_BAR_TARGET_DIM; // 10
  for (let i = 0; i < L; i++) {
    const b = clamp(noteBarIdx[start + i], 0, maxB);
    const bp = Math.max(0, b - 1);
    const bn = Math.min(maxB, b + 1);
    const bp2 = Math.max(0, b - 2);
    const bn2 = Math.min(maxB, b + 2);
    const fo = barFirstOcc[b];
    const hasFo = fo >= 0 ? 1.0 : 0.0;
    const foSafe = clamp(fo, 0, maxB);
    const dst = i * OPUSLIN_V7_MACRO_COND_DIM;
    const ctxOff = b * OPUSLIN_V7_MACRO_DIM;
    for (let c = 0; c < OPUSLIN_V7_MACRO_DIM; c++) out[dst + c] = barCtx[ctxOff + c];
    const pCur = b * P;
    const pPrv = bp * P;
    const pNxt = bn * P;
    const pFo = foSafe * P;
    for (let c = 0; c < P; c++) {
      out[dst + 256 + c] = macroPlan[pCur + c];
      out[dst + 266 + c] = macroPlan[pPrv + c];
      out[dst + 276 + c] = macroPlan[pNxt + c];
      out[dst + 286 + c] = (macroPlan[pCur + c] - macroPlan[pFo + c]) * hasFo;
    }
    const pNxt2 = bn2 * P;
    const pPrv2 = bp2 * P;
    out[dst + 296] = macroPlan[pNxt2 + 0];
    out[dst + 297] = macroPlan[pNxt2 + 1];
    out[dst + 298] = macroPlan[pNxt2 + 7];
    out[dst + 299] = macroPlan[pNxt2 + 8];
    out[dst + 300] = macroPlan[pPrv2 + 0];
    out[dst + 301] = macroPlan[pPrv2 + 1];
    out[dst + 302] = macroPlan[pPrv2 + 7];
    out[dst + 303] = macroPlan[pPrv2 + 8];
  }
  return out;
}

/**
 * Build streaming partial `pred12` using finalized prefix `[0, readyNotes)` + Level-1 v7 10-ch Bar Macro tail.
 */
export function buildStreamingPartialPred12V7(
  accum: Float32Array,
  weightSum: Float32Array,
  readyNotes: number,
  n: number,
  macroPlan: Float32Array | null,
  noteBarIdx: ArrayLike<number>,
  nBars: number,
): Float32Array {
  const out = new Float32Array(n * OPUSLIN_V7_TARGET_DIM);
  const lim = Math.min(n, readyNotes);
  for (let i = 0; i < lim; i++) {
    const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
    const off = i * OPUSLIN_V7_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V7_TARGET_DIM; c++) out[off + c] = accum[off + c] * inv;
  }
  const lastOff = Math.max(0, lim - 1) * OPUSLIN_V7_TARGET_DIM;
  const fallbackVel = lim > 0 ? out[lastOff] : 0;
  const fallbackTmp = lim > 0 ? out[lastOff + 1] : 0;
  for (let i = lim; i < n; i++) {
    const off = i * OPUSLIN_V7_TARGET_DIM;
    if (macroPlan && nBars > 0) {
      const b = Math.max(0, Math.min(nBars - 1, noteBarIdx[i]));
      const mOff = b * OPUSLIN_V7_BAR_TARGET_DIM;
      out[off + 0] = macroPlan[mOff + 0];
      out[off + 1] = macroPlan[mOff + 1];
      out[off + 5] = clamp(macroPlan[mOff + 2], 0, 1);
    } else {
      out[off + 0] = fallbackVel;
      out[off + 1] = fallbackTmp;
    }
    out[off + 8] = 0.5;
  }
  return out;
}

export function commitStreamingWindowPred12V7(
  committed: Float32Array,
  weightSum: Float32Array,
  winPred12: Float32Array,
  start: number,
  L: number,
  ovLen: number,
): void {
  const T = OPUSLIN_V7_TARGET_DIM;
  for (let i = 0; i < L; i++) {
    const gIdx = start + i;
    const dst = gIdx * T;
    const src = i * T;
    if (i < ovLen) {
      const alpha = ovLen > 1 ? 0.5 * (1.0 - Math.cos((Math.PI * i) / (ovLen - 1))) : 1.0;
      const keep = 1.0 - alpha;
      for (let c = 0; c < T; c++) {
        committed[dst + c] = keep * committed[dst + c] + alpha * winPred12[src + c];
      }
    } else {
      for (let c = 0; c < T; c++) committed[dst + c] = winPred12[src + c];
      weightSum[gIdx] = 1.0;
    }
  }
}

export interface StreamingTempoAnchor {
  medLt: number;
  natScale: number;
  evenScale: number;
  exprScale: number;
  /** Exclusive note index whose prefix timing stays bit-exact across streaming patches. */
  lockEndNote: number;
}
