/**
 * OpuslinRubato v7 — 43.5M 3-Level Interpretation-Planned, Voice-Independent,
 * Style-Disentangled Musical-Graph Expressive Piano Performance Model.
 *
 * Key Upgrades over v6 (`opuslinPerformerV6.ts`):
 *   1. 128-dim Structural & Acoustic-Physics Note Features + 80-dim Whole-Piece Bar Macro Features:
 *      whole-piece pitch ceiling (`piece_pitch_pct`), global apex zone, `leap_into_apex`,
 *      `bar_climax_prior`, harmonic surprise, motif novelty, analytic polyphonic string decay &
 *      clash feedback, voice-role assignment (`lead/+1, inner/+0.5, bass/-1`), and same-voice next IOI.
 *   2. Upgraded 3-Level Hierarchy:
 *      - Level-1 Whole-Piece Interpretation Planner (`d=256, 5L`, 10-ch `macro_plan` with
 *        `bar_climax_stretch` & `bar_voice_async_mag` + ±2-bar lookahead `304`-dim gather).
 *      - Level-2 Phrase Conductor (`d=256, 3L`, 6-ch `phrase_plan` with `tempo_budget`,
 *        `voice_async_mag` & `phrase_breath_end` + ±2-phrase lookahead `288`-dim gather).
 *      - Level-3 12-Layer 2D-RoPE 6-Edge Musical-Graph Conformer (`d=384`, adding Edge 5
 *        `voice_role_stream`) + Dual-Point StyleFiLM (Attention + FFN) & direct style residuals.
 *   3. Disentangled 32-D Style Space (`STYLE_PROTOS_V7`: 8 orthogonal within-piece axes + 24-D
 *      learned residual pianist latent; 4x stronger preset contrast with 100% faithful musical signs).
 *   4. Unimodal Harp-Roll Arpeggio Cure + `OrnamentNetV7` Style Alignment + Sharp Independent
 *      Voice Timing Decoder with fast/ornament cohesion guard and trill host duration floor.
 */

import { float, ints, values, type Run } from './runtime';
import {
  getV4DistillGrid,
  OPUSLIN_V4_MAX_BARS,
  OPUSLIN_V4_NUM_STYLES,
  OPUSLIN_V4_WINDOW_LEN,
} from './opuslinPerformerV4';
import {
  buildOpuslinV6Windows,
  buildWindowPhraseInputsV6,
  extractOpuslinV6Features,
  finalizeOpuslinV6Pedals,
  inferEraV6,
  OPUSLIN_V6_BAR_FEATURE_DIM,
  OPUSLIN_V6_FEATURE_DIM,
  OPUSLIN_V6_FIRST_WINDOW_LEN,
  OPUSLIN_V6_MAX_WIN_PHRASES,
  OPUSLIN_V6_OVERLAP,
  OPUSLIN_V6_WINDOW_STRIDE,
  type OpuslinV6RawResult,
} from './opuslinPerformerV6';
import { calibrateConcertTempo } from './tempoCalibrator';
import type { ModelScore, OrnamentContextTuple, Pedal, Performance, Progress, TempoAnchor } from './types';

export type OpuslinV7RawResult = OpuslinV6RawResult;

export interface OpuslinV7Options {
  styleId?: number;
  cfgScale?: number;
  steps?: 2 | 4;
  temperature?: number;
  zStyle?: Float32Array;
  onPartial?: (partial: OpuslinV7RawResult, doneWindows: number, totalWindows: number, readyNotes: number) => void;
  helperPorts?: MessagePort[];
}

export const OPUSLIN_V7_FEATURE_DIM = 128;
export const OPUSLIN_V7_BAR_FEATURE_DIM = 80;
export const OPUSLIN_V7_BAR_TARGET_DIM = 10;
export const OPUSLIN_V7_MACRO_DIM = 256;
export const OPUSLIN_V7_MACRO_RAW_DIM = OPUSLIN_V7_MACRO_DIM + OPUSLIN_V7_BAR_TARGET_DIM; // 266
export const OPUSLIN_V7_MACRO_COND_DIM = OPUSLIN_V7_MACRO_DIM + 4 * OPUSLIN_V7_BAR_TARGET_DIM + 8; // 304
export const OPUSLIN_V7_PHRASE_DIM = 256;
export const OPUSLIN_V7_PHRASE_TARGET_DIM = 6;
export const OPUSLIN_V7_PHRASE_COND_DIM = OPUSLIN_V7_PHRASE_DIM + 4 * OPUSLIN_V7_PHRASE_TARGET_DIM + 8; // 288
export const OPUSLIN_V7_ENC_DIM = 384;
export const OPUSLIN_V7_TARGET_DIM = 12;
export const OPUSLIN_V7_STYLE_DIM = 32;
export const OPUSLIN_V7_NUM_EDGES = 6;
export const OPUSLIN_V7_CRITIC_IN_DIM = 160; // 128 + 12 + 20 upgraded physics
export const OPUSLIN_V7_MAX_BARS = OPUSLIN_V4_MAX_BARS; // 1024
export const OPUSLIN_V7_MAX_WIN_PHRASES = OPUSLIN_V6_MAX_WIN_PHRASES; // 64
export const OPUSLIN_V7_FIRST_WINDOW_LEN = OPUSLIN_V6_FIRST_WINDOW_LEN; // 512
export const OPUSLIN_V7_WINDOW_LEN = OPUSLIN_V4_WINDOW_LEN; // 1024
export const OPUSLIN_V7_WINDOW_STRIDE = OPUSLIN_V6_WINDOW_STRIDE; // 768
export const OPUSLIN_V7_OVERLAP = OPUSLIN_V6_OVERLAP; // 256
export const OPUSLIN_V7_NUM_STYLES = OPUSLIN_V4_NUM_STYLES; // 16

export const buildOpuslinV7Windows = buildOpuslinV6Windows;
export const buildWindowPhraseInputsV7 = buildWindowPhraseInputsV6;
export const finalizeOpuslinV7Pedals = finalizeOpuslinV6Pedals;

// [0:vel, 1:log_tempo, 2:hand_async, 3:chord_roll, 4:art, 5:ped_hold, 6:ped_chg,
//  7:ped_trough, 8:ped_catch_delay, 9:voice_rubato, 10:una_corda, 11:phrase_tension]
export const RESIDUAL_SCALE_V7 = [2.2, 3.6, 2.0, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.0, 2.8, 2.4] as const;

// 16 x 32 disentangled Style prototypes exported from arpeggio-cured `best_v7_fast.pt`
// (dims 0..7 = orthogonal within-piece musical axes, dims 8..31 = learned residual pianist latent).
export const STYLE_PROTOS_V7: readonly (readonly number[])[] = [
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.35, 1.45, 1.35, -0.25, 0.95, 0.55, 0.65, 0.9, 0.19379, 0.09787, -0.03025, -0.04355, -0.12875, 0.0377, -0.18254, -0.03915, -0.10756, 0.13563, 0.07721, -0.08057, -0.07685, 0.00031, 0.0357, 0.12067, 0.00872, 0.09575, -0.15713, -0.14431, -0.02847, 0.01028, -0.08019, 0.0612],
  [1.15, 1.4, 0.7, 0.75, 0.3, -0.25, 0.2, 0.75, 0.00926, 0.11452, -0.0046, 0.16141, 0.06568, -0.02462, -0.0009, 0.12861, -0.14041, -0.01026, -0.10064, 0.09375, -0.00542, 0.07769, 0.12142, 0.03123, -0.16073, 0.12043, -0.09304, -0.17157, -0.07164, 0.09871, -0.09677, 0.05499],
  [0.1, -0.45, -0.65, 0.3, -0.85, -1.35, -1.45, -0.65, -0.02647, -0.03537, 0.16286, 0.06195, 7e-05, 0.0382, -0.07029, 0.05993, -0.07662, 0.11451, 0.02739, 0.07414, -0.01221, 0.12458, 0.01528, 0.10043, 0.03955, -0.01811, 0.00912, 0.0772, -0.09358, 0.03443, -0.12204, 0.10099],
  [0.65, 1.15, 0.55, 1.35, 0.2, 0.15, 0.4, 0.65, 0.00331, -0.10167, 0.03432, -0.00941, 0.07533, 0.0571, -0.20854, -0.05014, 0.03239, -0.09071, 0.0949, 0.09772, -0.00636, 0.15342, 0.1108, 0.10693, -0.09488, 0.0186, -0.13509, -0.10762, -0.08251, 0.01075, 0.07968, 0.00374],
  [0.9, 1.05, 0.85, -1.15, 0.4, 0.75, 0.75, 0.35, -0.3626, -0.09311, 0.02016, 0.00253, 0.0611, -0.04746, -0.01935, -0.05371, -0.14168, -0.00569, 0.0992, 0.00513, 0.0338, 0.15501, 0.02003, 0.03182, -0.14133, 0.04783, 0.0113, -0.09664, 0.09376, 0.05278, -0.12103, 0.06685],
  [-0.2, 0.45, 0.95, -0.2, 1.35, 0.95, 0.45, 1.25, 0.29571, 0.05855, -0.11175, 0.10794, 0.06282, 0.11686, 0.00555, 0.09766, 0.21453, -0.09252, -0.10292, -0.02768, -0.13269, 0.18549, -0.00617, 0.08801, 0.04851, 0.12882, -0.14581, -0.13877, 0.10304, 0.06191, 0.07345, -0.03556],
  [0.25, -0.1, -1.25, 0.55, -0.95, -0.55, -0.5, 0.15, -0.00653, 0.04444, 0.06751, -0.00191, 0.05843, -0.04902, -0.05688, -0.03177, 0.03141, 0.08876, 0.03606, 0.14239, -0.14581, 0.05816, 0.01206, 0.02639, 0.02805, 0.03951, 0.01224, -0.12559, 0.1082, 0.06158, -0.02202, 0.08141],
  [0.15, 0.2, 0.55, -0.15, 0.75, 0.85, 0.55, 0.55, -0.25474, 0.09148, 0.04887, 0.0023, -0.14938, 0.11087, -0.20633, 0.14831, 0.03919, -0.11122, -0.10008, 0.13073, -0.08919, 0.03474, 0.01191, 0.04882, 0.01768, 0.05698, -0.18849, -0.12911, 0.09672, -0.14372, -0.12714, 0.02011],
  [0.3, 0.55, 1.1, -0.95, 1.1, 1.25, 0.8, 0.6, -0.13026, -0.0872, 0.0296, 0.03448, -0.12038, 0.10072, -0.00883, -0.03855, 0.03126, 0.08344, -0.10611, -0.06833, -0.11022, 0.10166, 0.14866, 0.0407, -0.06718, 0.13445, 0.00985, -0.24694, 0.07521, 0.03791, 0.09027, -0.12276],
  [0.85, 1.1, 0.6, -0.55, 0.25, 0.65, 0.65, -0.15, -0.11918, 0.1096, -0.05084, 0.17887, 0.06236, -0.08396, -0.00235, -0.04197, 0.04052, -0.00698, 0.10341, -0.08862, 0.05188, 0.01832, 0.00369, 0.1995, 0.03388, 0.03558, -0.16979, -0.2912, 0.10044, -0.09928, 0.09165, 0.07176],
  [-0.35, -0.55, -0.55, 0.15, -0.45, -0.45, -0.85, 0.25, -0.14992, -0.05319, 0.07258, 0.01291, -0.08217, -0.07186, -0.01426, 0.16642, 0.04399, 0.03735, 0.09107, 0.08495, 0.0178, 0.00968, 0.03423, 0.02735, 0.03534, 0.07491, 0.01018, -0.14685, -0.11742, 0.06453, 0.09263, 0.08946],
  [-0.15, -0.2, -0.25, 0.65, -0.4, -1.05, -0.95, -0.35, -0.13581, 0.01819, 0.03273, 0.00224, 0.03283, -0.07047, -0.12488, -0.01744, 0.00532, 0.10935, -0.07935, -0.05844, -0.08571, -0.01074, 0.12352, 0.03785, -0.01225, 0.04018, -0.12818, 0.0347, -0.03978, 0.07447, 0.0367, 0.10544],
  [-1.35, -0.15, 0.85, -0.25, 0.9, 0.7, 1.35, 0.45, 0.11937, -0.10444, -0.05924, -0.01395, -0.11229, -0.03027, -0.00173, -0.02033, 0.03237, -0.09778, 0.09621, 0.076, 0.02343, 0.06578, -0.0153, 0.00068, -0.04735, 0.05342, 0.02507, -0.25458, 0.10121, -0.06218, -0.09604, -0.00207],
  [-0.85, 0.15, 0.3, 0.1, 0.35, -0.25, -0.35, 0.8, 0.02429, -0.11408, 0.02461, 0.01563, 0.04527, -0.00654, 0.00916, 0.08039, 0.0271, -0.00722, 0.05887, -0.09364, -0.04881, 0.03205, 0.14093, 0.06291, 0.04108, 0.02599, -0.03989, -0.09081, 0.03726, 0.06161, -0.10007, 0.08668],
  [-0.1, 0.15, -0.55, 0.0, 0.45, 0.65, 0.55, 1.3, 0.3276, -0.05248, 0.15194, -0.03469, 0.06182, -0.11541, -0.14409, 0.09937, -0.06695, -0.09235, -0.09169, 0.09157, 0.03291, -0.08856, 0.12281, -0.00872, 0.00686, -0.06839, -0.04166, -0.17268, 0.086, 0.07671, 0.0878, 0.07544],
];

const DISSONANCE_W = [0.0, 1.0, 0.35, 0.0, 0.0, 0.12, 0.70, 0.0, 0.0, 0.0, 0.30, 1.0] as const;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export function getStyleLatentV7(styleId = 0, customZ?: Float32Array): Float32Array {
  if (customZ && customZ.length === OPUSLIN_V7_STYLE_DIM) return customZ;
  const sid = clamp(Math.round(styleId), 0, OPUSLIN_V7_NUM_STYLES - 1);
  return Float32Array.from(STYLE_PROTOS_V7[sid]);
}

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
  features: Float32Array;     // [N * 128]
  barFeatures: Float32Array;  // [nBars * 80]
  noteBarIdx: Int16Array;     // [N]
  barFirstOcc: Int16Array;    // [nBars]
  phraseId: Int16Array;       // [N]
  nBars: number;
  gid: Int32Array;            // [N]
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
    return { features: f128, barFeatures: bf80, noteBarIdx, barFirstOcc, phraseId, nBars, gid, spans };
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
  let ringBass = 0, ringMid = 0, ringTreb = 0;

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

    let dot = 0, nCur = 0, nCtx = 0;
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
            clash += ringPc[pOld] * DISSONANCE_W[((pNew - pOld) % 12 + 12) % 12];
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
    const fastNote = durQ[i] <= 0.30 ? 1.0 : 0.0;
    f128[fOff + 124] = clamp(
      0.45 * isStacc + 0.30 * isBaroqueOrCls * (1.0 - 0.5 * inSlur) + 0.25 * fastNote * (1.0 - inSlur),
      0, 1,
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
      0, 1,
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
  return { features: f128, barFeatures: bf80, noteBarIdx, barFirstOcc, phraseId, nBars, gid, spans };
}

/**
 * Dual-Band 2D-RoPE for 128-dim v7 features (`[L, 16]` cos/sin).
 */
export function buildDualBand2DRoPEV7(
  notes: ModelScore['notes'],
  features128: Float32Array,
  start: number,
  end: number,
): { cos: Float32Array; sin: Float32Array } {
  const L = end - start;
  const cos = new Float32Array(L * 16);
  const sin = new Float32Array(L * 16);
  if (!L) return { cos, sin };

  const invT = new Float32Array(8);
  for (let i = 0; i < 8; i++) invT[i] = 1.0 / Math.pow(500.0, (i * 2) / 16.0);
  const invP = new Float32Array(6);
  for (let i = 0; i < 6; i++) invP[i] = 1.0 / Math.pow(32.0, (i * 2) / 12.0);
  const invI = new Float32Array(2);
  for (let i = 0; i < 2; i++) invI[i] = 1.0 / Math.pow(256.0, (i * 2) / 4.0);

  const q0 = notes[start].quarter;
  for (let i = 0; i < L; i++) {
    const qRel = clamp(notes[start + i].quarter - q0, 0, 4096) * 4.0;
    const pRel = features128[(start + i) * OPUSLIN_V7_FEATURE_DIM + 0] * 12.0;
    const base = i * 16;
    for (let k = 0; k < 8; k++) {
      const a = qRel * invT[k];
      cos[base + k] = Math.cos(a);
      sin[base + k] = Math.sin(a);
    }
    for (let k = 0; k < 6; k++) {
      const a = pRel * invP[k];
      cos[base + 8 + k] = Math.cos(a);
      sin[base + 8 + k] = Math.sin(a);
    }
    for (let k = 0; k < 2; k++) {
      const a = i * invI[k];
      cos[base + 14 + k] = Math.cos(a);
      sin[base + 14 + k] = Math.sin(a);
    }
  }
  return { cos, sin };
}

/**
 * Exact 1:1 TypeScript mirror of `model_v7.py:build_musical_graph_edges_v7` (`[1, 6, L, L]`).
 */
export function buildMusicalGraphEdgesV7(
  gid: Int32Array,
  features128: Float32Array,
  noteBarIdx: Int16Array,
  winPhraseIdx: Int32Array,
  start: number,
  end: number,
  outBuf?: Float32Array,
): Float32Array {
  const L = end - start;
  const totalLen = OPUSLIN_V7_NUM_EDGES * L * L;
  const edges = outBuf && outBuf.length >= totalLen ? outBuf.subarray(0, totalLen) : new Float32Array(totalLen);
  if (outBuf && outBuf.length >= totalLen) edges.fill(0);
  const g0 = gid[start];
  const gLoc = new Int32Array(L);
  const hUp = new Uint8Array(L);
  const isMel = new Uint8Array(L);
  const bLoc = new Int16Array(L);
  const vrCode = new Uint8Array(L);
  for (let i = 0; i < L; i++) {
    gLoc[i] = gid[start + i] - g0;
    const fOff = (start + i) * OPUSLIN_V7_FEATURE_DIM;
    hUp[i] = features128[fOff + 76] > 0 ? 1 : 0;
    isMel[i] = features128[fOff + 35] > 0.85 ? 1 : 0;
    bLoc[i] = noteBarIdx[start + i];
    const vr = features128[fOff + 118];
    vrCode[i] = vr >= 0.75 ? 3 : vr >= 0.25 ? 2 : vr <= -0.5 ? 1 : 0;
  }
  const strideE = L * L;
  const e1Off = strideE;
  const e2Off = 2 * strideE;
  const e3Off = 3 * strideE;
  const e4Off = 4 * strideE;
  const e5Off = 5 * strideE;
  for (let i = 0; i < L; i++) {
    const row = i * L;
    const r0 = row;
    const r1 = e1Off + row;
    const r2 = e2Off + row;
    const r3 = e3Off + row;
    const r4 = e4Off + row;
    const r5 = e5Off + row;
    const gi = gLoc[i];
    const hi = hUp[i];
    const mi = isMel[i];
    const pi = winPhraseIdx[i];
    const bi = bLoc[i];
    const vri = vrCode[i];
    for (let j = 0; j < L; j++) {
      const dg = Math.abs(gi - gLoc[j]);
      if (dg === 0) edges[r0 + j] = 1.0;
      if (hi === hUp[j] && dg <= 4) edges[r1 + j] = 1.0;
      if (mi && isMel[j] && dg <= 32) edges[r2 + j] = 1.0;
      if (pi === winPhraseIdx[j]) edges[r3 + j] = 1.0;
      if (bi === bLoc[j]) edges[r4 + j] = 1.0;
      if (vri !== 0 && vri === vrCode[j] && dg <= 24) edges[r5 + j] = 1.0;
    }
  }
  return edges;
}

/**
 * Exact 1:1 TypeScript mirror of `model_v7.py:gather_note_macro_v7` (`[L, 304]`).
 */
export function gatherWindowNoteMacroV7(
  barCtx: Float32Array,     // [nBars * 256]
  macroPlan: Float32Array,  // [nBars * 10]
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

/**
 * OpuslinRubato v7 True-Physics 12-Channel Performance Decoder:
 *   - Piece-centered macro-preserving rubato (preserves 4–16 bar climax arcs & Chopin Op.25/1 stretches)
 *   - Independent voice rubato (`leadGap`, `upGap`, `loGap`) with fast/ornament cohesion guard
 *   - Trill/mordent host note duration floor (`artFactor >= 0.90`) for seamless `OrnamentNetV7` expansion
 *   - Learned syncopated `pedal_catch_delay`, `una_corda`, grace-note pedal carry, and `ornamentContext`
 */
export function decodeOpuslinV7Performance(
  score: ModelScore,
  pred12: Float32Array,
  spans: Array<[number, number]>,
  features128: Float32Array,
  globalTempoBias = 0.0,
  barFeatures80?: Float32Array,
  nBars = 0,
  styleId = 0,
  streamTempoAnchor?: StreamingTempoAnchor,
): { performance: Performance; writtenDurArr: Float64Array; tempoAnchor: StreamingTempoAnchor } {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;
  const T = OPUSLIN_V7_TARGET_DIM;
  const F = OPUSLIN_V7_FEATURE_DIM;

  let calScale = 1.0;
  if (barFeatures80 && nBars > 0) {
    const f80View = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) {
      f80View.set(features128.subarray(i * F, i * F + 80), i * 80);
    }
    const bf36View = new Float32Array(nBars * 36);
    for (let m = 0; m < nBars; m++) {
      bf36View.set(barFeatures80.subarray(m * OPUSLIN_V7_BAR_FEATURE_DIM, m * OPUSLIN_V7_BAR_FEATURE_DIM + 36), m * 36);
    }
    const cal = calibrateConcertTempo(score, f80View, bf36View, nBars);
    if (cal?.applied) calScale = cal.scale;
  }

  const gQ = new Float64Array(gCount);
  const gRefSpq = new Float64Array(gCount);
  const gLogTempo = new Float64Array(gCount);
  const gHold = new Uint8Array(gCount);
  const gDirected = new Uint8Array(gCount);
  const gHasLead = new Uint8Array(gCount);
  const gHasUp = new Uint8Array(gCount);
  const gHasLo = new Uint8Array(gCount);
  const gPedDepth = new Float64Array(gCount);
  const gPedLift = new Float64Array(gCount);
  const gPedTrough = new Float64Array(gCount);
  const gPedCatch = new Float64Array(gCount);
  const gUnaCorda = new Float64Array(gCount);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    gQ[g] = notes[s].quarter;
    gRefSpq[g] = 60 / (clamp(notes[s].bpm || 100, 30, 260) * calScale);
    let tSum = 0, dSum = 0, lMax = 0, trSum = 0, cSum = 0, ucSum = 0;
    for (let i = s; i < e; i++) {
      const off = i * T;
      const fOff = i * F;
      tSum += pred12[off + 1];
      dSum += clamp(pred12[off + 5], 0, 1);
      lMax = Math.max(lMax, clamp(pred12[off + 6], 0, 1));
      trSum += clamp(pred12[off + 7], 0, 0.85);
      cSum += clamp(pred12[off + 8], 0.03, 1.0);
      ucSum += clamp(pred12[off + 10], 0, 1);
      const nt = notes[i];
      if (nt.notation?.[4] || nt.fermataRest || features128[fOff + 58] > 0.5 || features128[fOff + 51] < -0.1) {
        gHold[g] = 1;
      }
      if (
        (nt.tempoWords && (nt.tempoWords[2] !== 0 || nt.tempoWords[3] !== 0)) ||
        Math.abs(features128[fOff + 50]) > 0.05 ||
        Math.abs(features128[fOff + 51]) > 0.05
      ) {
        gDirected[g] = 1;
      }
      if (features128[fOff + 118] >= 0.9) gHasLead[g] = 1;
      if (features128[fOff + 76] > 0) gHasUp[g] = 1;
      if (features128[fOff + 76] < 0) gHasLo[g] = 1;
    }
    const cnt = e - s;
    gLogTempo[g] = tSum / cnt;
    gPedDepth[g] = dSum / cnt;
    gPedLift[g] = lMax;
    gPedTrough[g] = trSum / cnt;
    gPedCatch[g] = cSum / cnt;
    gUnaCorda[g] = ucSum / cnt;
  }

  // Piece-centered macro-preserving rubato (preserves full 4–16 bar arcs & climax stretches!)
  // During progressive streaming, lock Window 0's `medLt` and prefix `natScale` so already-playing
  // opening bars never drift by even 0.1 ms when later windows complete (zero cursor jump / WAAPI reset!).
  const medLt = streamTempoAnchor
    ? streamTempoAnchor.medLt
    : gCount > 0
      ? Float64Array.from(gLogTempo).sort()[gCount >> 1]
      : 0;
  const gStretch = new Float64Array(gCount);
  const gExpressiveStretch = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const lt = (gLogTempo[g] - medLt) * 1.08;
    const rawStretch = clamp(Math.pow(2, -lt), 0.42, 2.65);
    gExpressiveStretch[g] = clamp(Math.pow(2, -lt * 1.28), 0.38, 2.85);
    if (gHold[g]) {
      gStretch[g] = clamp(Math.max(rawStretch, 1.32), 0.65, 2.75);
    } else {
      const lim = gDirected[g] ? 1.35 : 1.25;
      gStretch[g] = Math.pow(2, -(lim * Math.tanh(lt / lim)));
    }
  }

  const gTimeNat = new Float64Array(gCount);
  const gTimeEven = new Float64Array(gCount);
  const gTimeExpr = new Float64Array(gCount);
  let nat = 0, even = 0, expr = 0, writtenTotal = 0, extraHoldSec = 0, soundingUntilQ = 0;
  for (let g = 0; g < gCount; g++) {
    gTimeNat[g] = nat;
    gTimeEven[g] = even;
    gTimeExpr[g] = expr;
    const [s, e] = spans[g];
    for (let i = s; i < e; i++) soundingUntilQ = Math.max(soundingUntilQ, notes[i].quarter + notes[i].length);
    if (g + 1 >= gCount) break;
    const dq = Math.max(0, gQ[g + 1] - gQ[g]);
    const writtenSpan =
      notes[s].estimatedTempo || notes[spans[g + 1][0]].estimatedTempo
        ? dq * gRefSpq[g]
        : Math.max(0, notes[spans[g + 1][0]].s - notes[s].s) / calScale;
    const silentQ = Math.max(0, gQ[g + 1] - soundingUntilQ);
    const restSec = dq > 0 ? (writtenSpan * Math.min(dq, silentQ)) / dq : 0;
    const breathSec = gHold[g] ? restSec : Math.min(restSec, gRefSpq[g]) * 0.72;
    writtenTotal += writtenSpan;
    const stepDelta = (gStretch[g] - 1) * (writtenSpan - restSec + breathSec);
    if (gHold[g] && stepDelta > 0) extraHoldSec += stepDelta;
    nat += writtenSpan + stepDelta;
    even += gHold[g] ? writtenSpan * gStretch[g] : writtenSpan;
    expr += writtenSpan * gExpressiveStretch[g];
  }

  const clampedBias = clamp(globalTempoBias, -0.18, 0.18);
  const styleDurMul = Math.pow(2, -clampedBias);
  const targetTotal =
    writtenTotal > 0
      ? clamp(writtenTotal * styleDurMul + extraHoldSec, 0.82 * writtenTotal, 1.22 * writtenTotal)
      : nat;
  const natScale = nat > 0 ? targetTotal / nat : 1;
  const evenScale = even > 0 ? targetTotal / even : 1;
  const exprScale = expr > 0 ? targetTotal / expr : 1;
  const leadIn = 0.5;
  const tempo: TempoAnchor[] = [];
  let lockGroup = -1;
  let prefixNatScale = natScale;
  let tailNatScale = natScale;
  if (streamTempoAnchor && gCount > 0) {
    const lockNoteLim = Math.max(0, Math.min(n, streamTempoAnchor.lockEndNote));
    for (let g = 0; g < gCount; g++) {
      if (spans[g][1] <= lockNoteLim) lockGroup = g;
      else break;
    }
    prefixNatScale = streamTempoAnchor.natScale;
    const prefixEvenScale = streamTempoAnchor.evenScale;
    const prefixExprScale = streamTempoAnchor.exprScale;
    const rawLockNat = lockGroup >= 0 ? gTimeNat[lockGroup] : 0;
    const rawLockEven = lockGroup >= 0 ? gTimeEven[lockGroup] : 0;
    const rawLockExpr = lockGroup >= 0 ? gTimeExpr[lockGroup] : 0;
    const scaledLockNat = rawLockNat * prefixNatScale;
    const scaledLockEven = rawLockEven * prefixEvenScale;
    const scaledLockExpr = rawLockExpr * prefixExprScale;
    const tailRawNat = nat - rawLockNat;
    const tailRawEven = even - rawLockEven;
    const tailRawExpr = expr - rawLockExpr;
    tailNatScale =
      tailRawNat > 1e-4
        ? clamp((targetTotal - scaledLockNat) / tailRawNat, prefixNatScale * 0.88, prefixNatScale * 1.12)
        : prefixNatScale;
    const tailEvenScale =
      tailRawEven > 1e-4
        ? clamp((targetTotal - scaledLockEven) / tailRawEven, prefixEvenScale * 0.88, prefixEvenScale * 1.12)
        : prefixEvenScale;
    const tailExprScale =
      tailRawExpr > 1e-4
        ? clamp((targetTotal - scaledLockExpr) / tailRawExpr, prefixExprScale * 0.88, prefixExprScale * 1.12)
        : prefixExprScale;
    for (let g = 0; g < gCount; g++) {
      if (g <= lockGroup) {
        gTimeNat[g] = leadIn + gTimeNat[g] * prefixNatScale;
        gTimeEven[g] = leadIn + gTimeEven[g] * prefixEvenScale;
        gTimeExpr[g] = leadIn + gTimeExpr[g] * prefixExprScale;
      } else {
        gTimeNat[g] = leadIn + scaledLockNat + (gTimeNat[g] - rawLockNat) * tailNatScale;
        gTimeEven[g] = leadIn + scaledLockEven + (gTimeEven[g] - rawLockEven) * tailEvenScale;
        gTimeExpr[g] = leadIn + scaledLockExpr + (gTimeExpr[g] - rawLockExpr) * tailExprScale;
      }
      tempo.push([gTimeNat[g], gTimeEven[g], gTimeExpr[g]]);
    }
  } else {
    for (let g = 0; g < gCount; g++) {
      gTimeNat[g] = leadIn + gTimeNat[g] * natScale;
      gTimeEven[g] = leadIn + gTimeEven[g] * evenScale;
      gTimeExpr[g] = leadIn + gTimeExpr[g] * exprScale;
      tempo.push([gTimeNat[g], gTimeEven[g], gTimeExpr[g]]);
    }
  }
  const tempoAnchor: StreamingTempoAnchor = streamTempoAnchor ?? {
    medLt,
    natScale,
    evenScale,
    exprScale,
    lockEndNote: 0,
  };

  // Same-voice & per-hand onset gaps for independent singing voice timing under busy arpeggios!
  const prevLead = new Float64Array(gCount);
  const nextLead = new Float64Array(gCount);
  const prevUp = new Float64Array(gCount);
  const nextUp = new Float64Array(gCount);
  const prevLo = new Float64Array(gCount);
  const nextLo = new Float64Array(gCount);
  let ll = -10, lu = -10, lb = -10;
  for (let g = 0; g < gCount; g++) {
    prevLead[g] = ll;
    prevUp[g] = lu;
    prevLo[g] = lb;
    if (gHasLead[g]) ll = gTimeNat[g];
    if (gHasUp[g]) lu = gTimeNat[g];
    if (gHasLo[g]) lb = gTimeNat[g];
  }
  let nl = 1e9, nu = 1e9, nb = 1e9;
  for (let g = gCount - 1; g >= 0; g--) {
    nextLead[g] = nl;
    nextUp[g] = nu;
    nextLo[g] = nb;
    if (gHasLead[g]) nl = gTimeNat[g];
    if (gHasUp[g]) nu = gTimeNat[g];
    if (gHasLo[g]) nb = gTimeNat[g];
  }

  // Gentle slur velocity continuity (leaves v7's learned voicing & 16 style profiles intact!)
  const gTopVel = new Float64Array(gCount);
  const gInSlur = new Uint8Array(gCount);
  const gSlurStart = new Uint8Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let topIdx = s;
    for (let i = s; i < e; i++) {
      if (notes[i].p > notes[topIdx].p) topIdx = i;
      if ((notes[i].slurBeam?.[0] || notes[i].slurBeam?.[1] || notes[i].slurBeam?.[2]) && !notes[i].notation?.[3]) {
        gInSlur[g] = 1;
      }
      if (notes[i].slurBeam?.[0]) gSlurStart[g] = 1;
    }
    gTopVel[g] = pred12[topIdx * T + 0] * 32 + 64;
  }
  const gVelShift = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    if (!gInSlur[g]) continue;
    const prevOk = g > 0 && gInSlur[g - 1] && !gSlurStart[g] && gQ[g] - gQ[g - 1] < 1.5;
    const nextOk = g + 1 < gCount && gInSlur[g + 1] && !gSlurStart[g + 1] && gQ[g + 1] - gQ[g] < 1.5;
    if (prevOk && nextOk) gVelShift[g] = 0.08 * (gTopVel[g - 1] - gTopVel[g]) + 0.08 * (gTopVel[g + 1] - gTopVel[g]);
    else if (prevOk) gVelShift[g] = 0.08 * (gTopVel[g - 1] - gTopVel[g]);
    else if (nextOk) gVelShift[g] = 0.08 * (gTopVel[g + 1] - gTopVel[g]);
  }

  const era = inferEraV6(score.composer || '');
  const isBaroque = era === 0;
  const isClassical = era === 1;

  const outNotes = new Array<Performance['notes'][number]>(n);
  const writtenDurArr = new Float64Array(n);
  let ornamentContext: Record<number, OrnamentContextTuple> | undefined;

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const groupNatScale = lockGroup >= 0 ? (g <= lockGroup ? prefixNatScale : tailNatScale) : natScale;
    const localSpq = gRefSpq[g] * gStretch[g] * groupNatScale;
    const baseT = gTimeNat[g];
    const nextGap = g + 1 < gCount ? Math.max(0.02, gTimeNat[g + 1] - baseT) : 1.0;
    const isArpChord = e - s >= 2 && (features128[s * F + 80] > 0.5 || Math.abs(features128[s * F + 68]) > 0.5);
    const twoHands = Boolean(gHasUp[g] && gHasLo[g]);

    const leadGap = Math.min(
      prevLead[g] > -5 ? Math.max(0.04, baseT - prevLead[g]) : 1.0,
      nextLead[g] < 1e8 ? Math.max(0.04, nextLead[g] - baseT) : 1.0,
    );
    const upGap = Math.min(
      prevUp[g] > -5 ? Math.max(0.03, baseT - prevUp[g]) : 1.0,
      nextUp[g] < 1e8 ? Math.max(0.03, nextUp[g] - baseT) : 1.0,
    );
    const loGap = Math.min(
      prevLo[g] > -5 ? Math.max(0.03, baseT - prevLo[g]) : 1.0,
      nextLo[g] < 1e8 ? Math.max(0.03, nextLo[g] - baseT) : 1.0,
    );

    const maxMelLead = Math.min(0.14, leadGap * 0.44);
    const maxMelFast = Math.min(0.055, upGap * 0.36);
    const maxAsyUp = Math.min(0.11, upGap * 0.42);
    const maxAsyLo = Math.min(0.11, loGap * 0.42);
    const maxRoll = isArpChord ? Math.min(0.40, Math.max(0.14, nextGap * 0.85)) : Math.min(0.055, nextGap * 0.35);

    for (let i = s; i < e; i++) {
      const nt = notes[i];
      const off = i * T;
      const fOff = i * F;
      const h = features128[fOff + 76];
      const isLead = features128[fOff + 118] >= 0.9;
      const isOrnHost = (nt.ornamentKind ?? 0) > 0 || (nt.notation?.[0] ?? 0) > 0 || features128[fOff + 59] > 0.5;
      const isFastOrOrn =
        nt.length <= 0.25 ||
        (nt.notation?.[8] ?? 0) > 0 ||
        isOrnHost ||
        features128[fOff + 67] > 0.5 ||
        features128[fOff + 60] > 0.5;

      const maxMelRub = isLead && !isFastOrOrn ? maxMelLead : maxMelFast;
      const melRubSec = h > 0 && !isArpChord ? clamp(pred12[off + 9] * 0.060, -maxMelRub, maxMelRub) : 0;
      const mAs = h > 0 ? maxAsyUp : maxAsyLo;
      const asyncSec = twoHands && !isArpChord ? clamp(pred12[off + 2] * 0.030, -mAs, mAs) : 0;
      const rollSec = e - s >= 2 ? clamp(pred12[off + 3] * 0.050, -maxRoll, maxRoll) : 0;
      const start = Math.max(0, baseT + melRubSec + asyncSec + rollSec);

      const writtenDurSec = Math.max(0.025, nt.length * localSpq);
      writtenDurArr[i] = writtenDurSec;
      let artFactor = Math.pow(2, clamp(pred12[off + 4], -2.2, 1.4));
      if (isOrnHost) artFactor = Math.max(artFactor, 0.90);
      const dur = clamp(writtenDurSec * artFactor, 0.020, Math.max(0.06, writtenDurSec * 2.4));

      const rawVel = pred12[off + 0] * 32 + 64 + gVelShift[g];
      const vel = clamp(Math.round(rawVel), 12, 125);
      outNotes[i] = { p: nt.p, scoreTime: nt.s, s: start, d: dur, v: vel };

      if (isOrnHost) {
        if (!ornamentContext) ornamentContext = {};
        ornamentContext[i] = [
          clamp(pred12[off + 11], -1.0, 1.0),
          clamp(features128[fOff + 96], 0.0, 1.0),
          clamp(features128[fOff + 99], 0.0, 1.0),
          clamp(pred12[off + 1], -1.45, 1.45),
        ];
      }
    }

    if (isArpChord && e - s >= 2) {
      const dir = features128[s * F + 68] < 0 ? -1 : 1;
      const order = Array.from({ length: e - s }, (_, k) => s + k).sort((a, b) => dir * (notes[a].p - notes[b].p));
      for (let k = 1; k < order.length; k++) {
        if (outNotes[order[k]].s < outNotes[order[k - 1]].s + 0.008) {
          outNotes[order[k]].s = outNotes[order[k - 1]].s + 0.008;
        }
      }
    }
  }

  // Physical piano key re-strike clearance
  const nextByPitch = new Map<number, number>();
  for (let i = n - 1; i >= 0; i--) {
    const p = outNotes[i].p;
    const nxt = nextByPitch.get(p);
    if (nxt !== undefined && nxt > outNotes[i].s) {
      outNotes[i].d = Math.min(outNotes[i].d, Math.max(0.015, nxt - outNotes[i].s - 0.008));
    }
    nextByPitch.set(p, outNotes[i].s);
  }

  // Clean grace-note key release before principal chord's syncopated catch
  const gIsGrace = new Uint8Array(gCount);
  const gAllStacc = new Uint8Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let allG = 1, allS = 1;
    for (let i = s; i < e; i++) {
      if (!notes[i].notation?.[8]) allG = 0;
      if (!notes[i].notation?.[3]) allS = 0;
    }
    gIsGrace[g] = allG;
    gAllStacc[g] = allS;
  }
  for (let g = 0; g + 1 < gCount; g++) {
    if (!gIsGrace[g] || gIsGrace[g + 1] || gQ[g + 1] - gQ[g] > 0.26) continue;
    const [s0, e0] = spans[g];
    const [s1, e1] = spans[g + 1];
    let nextStrike = Infinity;
    for (let i = s1; i < e1; i++) nextStrike = Math.min(nextStrike, outNotes[i].s);
    for (let i = s0; i < e0; i++) {
      if (outNotes[i].s < nextStrike) {
        outNotes[i].d = Math.min(outNotes[i].d, Math.max(0.032, nextStrike - outNotes[i].s + 0.010));
      }
    }
  }

  // True-Physics Syncopated Sustain Pedal + Una Corda CC67
  const gScoreRestBeforeQ = new Float64Array(gCount);
  const gPrevWrittenEndT = new Float64Array(gCount);
  let scoreSoundUntilQ = 0, writtenSoundUntilT = 0;
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    gScoreRestBeforeQ[g] = g > 0 ? Math.max(0, gQ[g] - scoreSoundUntilQ) : 0;
    gPrevWrittenEndT[g] = writtenSoundUntilT;
    const localSpq = gRefSpq[g] * gStretch[g] * natScale;
    for (let i = s; i < e; i++) {
      scoreSoundUntilQ = Math.max(scoreSoundUntilQ, notes[i].quarter + notes[i].length);
      writtenSoundUntilT = Math.max(writtenSoundUntilT, outNotes[i].s + Math.max(0.025, notes[i].length * localSpq));
    }
  }

  const pedDepthPlan = Float64Array.from(gPedDepth);
  const pedLiftPlan = Float64Array.from(gPedLift);
  for (let g = 0; g + 1 < gCount; g++) {
    if (gIsGrace[g] && !gIsGrace[g + 1] && !gAllStacc[g + 1] && gQ[g + 1] - gQ[g] <= 0.26) {
      if (pedDepthPlan[g] >= 0.2 && pedDepthPlan[g + 1] < Math.max(0.24, pedDepthPlan[g])) {
        pedDepthPlan[g + 1] = Math.max(pedDepthPlan[g + 1], Math.max(pedDepthPlan[g], 0.30));
        pedLiftPlan[g + 1] = Math.max(pedLiftPlan[g + 1], 0.65);
        if (g === 0 || pedDepthPlan[g - 1] < 0.2) pedDepthPlan[g] = Math.min(pedDepthPlan[g], 0.12);
      }
    }
  }
  if (
    gCount >= 3 && !gIsGrace[0] && !gAllStacc[0] && notes[spans[0][0]].length >= 0.7 &&
    gIsGrace[1] && !gIsGrace[2] && gScoreRestBeforeQ[1] <= 0.15 && pedDepthPlan[0] < 0.2 && pedDepthPlan[2] >= 0.24
  ) {
    pedDepthPlan[0] = Math.max(pedDepthPlan[0], Math.min(0.36, pedDepthPlan[2]));
  }

  const pedals: Pedal[] = [];
  let curPedal = 0, lastRefreshT = -10, lastEmitT = -1;
  const emitPedal = (time: number, value: number) => {
    const t = Math.max(lastEmitT + 0.002, Math.max(0, time));
    const v = clamp(Math.round(value), 0, 127);
    if (curPedal === v && pedals.length > 0) return;
    pedals.push({ time: t, value: v, number: 64 });
    curPedal = v;
    lastEmitT = t;
  };
  let curUc = 0, lastUcT = -1;
  const emitUnaCorda = (time: number, value: number) => {
    const t = Math.max(lastUcT + 0.010, Math.max(0, time));
    const v = clamp(Math.round(value), 0, 127);
    if (Math.abs(v - curUc) < 18 && !(v === 0 && curUc > 0)) return;
    pedals.push({ time: t, value: v, number: 67 });
    curUc = v;
    lastUcT = t;
  };

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const t = gTimeNat[g];
    const nextGap = g + 1 < gCount ? Math.max(0.03, gTimeNat[g + 1] - t) : 1.0;
    let earliestStrike = t, maxVel = 0, minPitch = 127, anySlurInterior = false;
    for (let i = s; i < e; i++) {
      earliestStrike = Math.min(earliestStrike, outNotes[i].s);
      if (outNotes[i].v > maxVel) maxVel = outNotes[i].v;
      if (notes[i].p < minPitch) minPitch = notes[i].p;
      if ((notes[i].slurBeam?.[0] || notes[i].slurBeam?.[1]) && !notes[i].slurBeam?.[2]) anySlurInterior = true;
    }

    const ucPred = gUnaCorda[g];
    if (maxVel >= 84 || ucPred < 0.28) {
      if (curUc > 0) emitUnaCorda(earliestStrike - 0.012, 0);
    } else if (ucPred >= 0.46) {
      emitUnaCorda(earliestStrike - 0.010, clamp(Math.round(ucPred * 127), 58, 127));
    }

    const scoreRestQ = gScoreRestBeforeQ[g];
    const writtenGapSec = g > 0 ? Math.max(0, earliestStrike - gPrevWrittenEndT[g]) : 0;
    const isRestBefore = g > 0 && scoreRestQ > 0.35 && writtenGapSec > 0.32;

    const liftProb = pedLiftPlan[g];
    const liftThreshold = anySlurInterior ? 0.45 : 0.42;
    const nextScoreRestQ = g + 1 < gCount ? gScoreRestBeforeQ[g + 1] : 99;
    const nextOnsetGapQ = g + 1 < gCount ? gQ[g + 1] - gQ[g] : 99;
    const nextDepth = g + 1 < gCount ? pedDepthPlan[g + 1] : 0;
    const isPedaledBassLeap = minPitch <= 52 && nextDepth >= 0.72 && nextOnsetGapQ <= 0.75;
    let effectiveDepth = pedDepthPlan[g];
    if (
      curPedal > 0 &&
      !isRestBefore &&
      ((!gAllStacc[g] && nextScoreRestQ <= 0.15) || isPedaledBassLeap) &&
      liftProb >= liftThreshold &&
      nextDepth >= 0.22 &&
      effectiveDepth < nextDepth
    ) {
      effectiveDepth = nextDepth;
    }

    let targetCC = 0;
    if (isBaroque || isClassical) {
      if (effectiveDepth >= 0.62) targetCC = Math.round(88 + ((effectiveDepth - 0.62) / 0.38) * 32);
      else if (effectiveDepth >= 0.28) targetCC = Math.round(48 + ((effectiveDepth - 0.28) / 0.34) * 32);
    } else {
      if (effectiveDepth >= 0.45) targetCC = Math.round(102 + ((effectiveDepth - 0.45) / 0.55) * 25);
      else if (effectiveDepth >= 0.20) targetCC = Math.round(78 + ((effectiveDepth - 0.20) / 0.25) * 24);
    }

    const catchDelay = clamp(gPedCatch[g] * 0.140, 0.016, Math.min(0.115, nextGap * 0.58));
    const heldTooLong = curPedal > 0 && t - lastRefreshT >= 3.8;

    if (isRestBefore && curPedal > 0) {
      emitPedal(Math.min(earliestStrike - 0.015, gPrevWrittenEndT[g] + 0.06), 0);
    }
    if (targetCC === 0) {
      if (curPedal > 0) emitPedal(earliestStrike - 0.006, 0);
    } else if (curPedal === 0) {
      emitPedal(earliestStrike + Math.min(0.028, catchDelay * 0.6), targetCC);
      lastRefreshT = t;
    } else if (liftProb >= liftThreshold || heldTooLong) {
      const trough = gPedTrough[g];
      const harmClash = Math.max(features128[s * F + 77], features128[s * F + 123]);
      const useFlutter = !heldTooLong && trough >= 0.09 && harmClash < 0.78 && targetCC >= 90;
      const liftT = earliestStrike + 0.005;
      if (useFlutter) {
        const troughCC = clamp(Math.round(28 + trough * 72), 36, Math.min(76, targetCC - 24));
        emitPedal(liftT, troughCC);
        emitPedal(Math.max(liftT + 0.018, earliestStrike + catchDelay), targetCC);
      } else {
        emitPedal(liftT, 0);
        emitPedal(Math.max(liftT + 0.014, earliestStrike + catchDelay), targetCC);
      }
      lastRefreshT = t;
    } else if (Math.abs(targetCC - curPedal) >= 12) {
      emitPedal(earliestStrike + 0.020, targetCC);
    }
  }

  const pieceEnd = outNotes.reduce((m, nt) => Math.max(m, nt.s + nt.d), 0);
  if (curPedal > 0) emitPedal(pieceEnd + 0.08, 0);
  if (curUc > 0) emitUnaCorda(pieceEnd + 0.08, 0);
  pedals.sort((a, b) => a.time - b.time);

  return {
    performance: {
      notes: outNotes,
      pedals,
      tempo,
      nativeArpeggios: true,
      styleId,
      ...(ornamentContext ? { ornamentContext } : {}),
    },
    writtenDurArr,
    tempoAnchor,
  };
}

interface ScoreV7Cache {
  key: string;
  extracted: ExtractedOpuslinV7;
  windows: Array<[number, number]>;
  uncondBarCtx: Float32Array | null;
  uncondMacroPlan: Float32Array | null;
  uncondFlowCtx: Array<Float32Array | null>;
  uncondMu: Array<Float32Array | null>;
  styledKey: string;
  styledBarCtx: Float32Array | null;
  styledMacroPlan: Float32Array | null;
  styledTempoBias: number;
  styledFlowCtx: Array<Float32Array | null>;
  styledMu: Array<Float32Array | null>;
}

let cachedV7: ScoreV7Cache | null = null;

function scoreCacheKeyV7(score: ModelScore): string {
  const n = score.notes.length;
  if (!n) return 'empty';
  let h = n * 2654435761;
  const step = Math.max(1, Math.floor(n / 64));
  for (let i = 0; i < n; i += step) {
    const nt = score.notes[i];
    h =
      (Math.imul(h ^ nt.p, 16777619) ^
        Math.round(nt.quarter * 16) ^
        Math.round((nt.dynamic || 0) * 100) ^
        (nt.arpeggio ? 1 : 0) ^
        ((nt.ornamentKind ?? 0) << 1)) |
      0;
  }
  return `v7|${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}

function getOrBuildScoreV7Cache(score: ModelScore, styledKey: string): ScoreV7Cache {
  const key = scoreCacheKeyV7(score);
  if (cachedV7 && cachedV7.key === key) {
    if (styledKey && cachedV7.styledKey !== styledKey) {
      cachedV7.styledKey = styledKey;
      cachedV7.styledBarCtx = null;
      cachedV7.styledMacroPlan = null;
      cachedV7.styledTempoBias = 0;
      cachedV7.styledFlowCtx.fill(null);
      cachedV7.styledMu.fill(null);
    }
    return cachedV7;
  }

  const extracted = extractOpuslinV7Features(score);
  const windows = buildOpuslinV7Windows(score.notes.length);
  cachedV7 = {
    key,
    extracted,
    windows,
    uncondBarCtx: null,
    uncondMacroPlan: null,
    uncondFlowCtx: new Array(windows.length).fill(null),
    uncondMu: new Array(windows.length).fill(null),
    styledKey,
    styledBarCtx: null,
    styledMacroPlan: null,
    styledTempoBias: 0,
    styledFlowCtx: new Array(windows.length).fill(null),
    styledMu: new Array(windows.length).fill(null),
  };
  return cachedV7;
}

export interface OpuslinV7WindowJob {
  score: ModelScore;
  start: number;
  end: number;
  zStyleArr: Float32Array;
  effCfg: number;
  steps: 2 | 4;
  activeBarCtx: Float32Array;
  activeMacroPlan: Float32Array;
  uncondBarCtx: Float32Array | null;
  uncondMacroPlan: Float32Array | null;
  x0Slice: Float32Array;
  features: Float32Array;
  noteBarIdx: Int16Array;
  barFirstOcc: Int16Array;
  phraseId: Int16Array;
  gid: Int32Array;
  nBars: number;
}

let sharedGraphEdgeBufV7: Float32Array | null = null;
function getGraphEdgeScratchV7(L: number): Float32Array {
  const need = OPUSLIN_V7_NUM_EDGES * L * L;
  if (!sharedGraphEdgeBufV7 || sharedGraphEdgeBufV7.length < need) {
    sharedGraphEdgeBufV7 = new Float32Array(Math.max(need, OPUSLIN_V7_NUM_EDGES * OPUSLIN_V7_WINDOW_LEN * OPUSLIN_V7_WINDOW_LEN));
  }
  return sharedGraphEdgeBufV7;
}

function clampPred12V7(muFinal: Float32Array, x: Float32Array, L: number): Float32Array {
  const out = new Float32Array(L * OPUSLIN_V7_TARGET_DIM);
  for (let i = 0; i < L; i++) {
    const off = i * OPUSLIN_V7_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V7_TARGET_DIM; c++) {
      let val = muFinal[off + c] + x[off + c] / RESIDUAL_SCALE_V7[c];
      if (c === 2) val = clamp(val, -4.5, 4.5);
      else if (c === 3) val = clamp(val, -8.0, 8.0);
      else if (c === 4) val = clamp(val, -2.2, 1.4);
      else if (c === 5 || c === 6 || c === 10) val = clamp(val, 0, 1);
      else if (c === 7) val = clamp(val, 0, 0.85);
      else if (c === 8) val = clamp(val, 0.03, 1.0);
      else if (c === 9) val = clamp(val, -3.5, 3.5);
      else if (c === 11) val = clamp(val, -1.0, 1.0);
      out[off + c] = val;
    }
  }
  return out;
}

/**
 * Evaluate a single `[start, end)` window on WASM/ONNX (for parallel multi-core WASM helper workers).
 */
export async function runOpuslinV7SingleWindow(
  job: OpuslinV7WindowJob,
  run: Run,
  onStep?: () => void,
): Promise<Float32Array> {
  const {
    score, start, end, zStyleArr, effCfg, steps,
    activeBarCtx, activeMacroPlan, uncondBarCtx, uncondMacroPlan,
    x0Slice, features, noteBarIdx, barFirstOcc, phraseId, gid, nBars,
  } = job;
  const L = end - start;
  const useCfg = Math.abs(effCfg - 1.0) > 1e-3 && Boolean(uncondBarCtx && uncondMacroPlan);
  const ts = getV4DistillGrid(steps);

  const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV7(phraseId, start, end);
  const { cos, sin } = buildDualBand2DRoPEV7(score.notes, features, start, end);
  const edges = buildMusicalGraphEdgesV7(gid, features, noteBarIdx, winPhraseIdx, start, end, getGraphEdgeScratchV7(L));

  const zStyleTensor = float(zStyleArr, [1, OPUSLIN_V7_STYLE_DIM]);
  const zZeroTensor = useCfg ? float(new Float32Array(OPUSLIN_V7_STYLE_DIM), [1, OPUSLIN_V7_STYLE_DIM]) : null;
  const cfgTensor = float([effCfg], [1]);
  const rcTensor = float(cos, [1, 1, L, 16]);
  const rsTensor = float(sin, [1, 1, L, 16]);
  const geTensor = float(edges, [1, OPUSLIN_V7_NUM_EDGES, L, L]);
  const featTensor = float(
    features.subarray(start * OPUSLIN_V7_FEATURE_DIM, end * OPUSLIN_V7_FEATURE_DIM),
    [1, L, OPUSLIN_V7_FEATURE_DIM],
  );
  const pwTensor = float(phrasePoolW, [1, nPhrases, L]);
  const wpTensor = ints(Array.from(winPhraseIdx), [1, L]);

  try {
    const nmArr = gatherWindowNoteMacroV7(activeBarCtx, activeMacroPlan, noteBarIdx, barFirstOcc, start, end, nBars);
    const nmTensor = float(nmArr, [1, L, OPUSLIN_V7_MACRO_COND_DIM]);
    const encOut = await run('encoder', {
      features: featTensor,
      note_macro: nmTensor,
      phrase_pool_w: pwTensor,
      win_phrase_idx: wpTensor,
      z_style: zStyleTensor,
      rope_cos: rcTensor,
      rope_sin: rsTensor,
      graph_edges: geTensor,
    });
    nmTensor.dispose();
    const flowCtxArr = values(encOut.flow_ctx).slice();
    const muCond = values(encOut.mu).slice();
    encOut.flow_ctx.dispose();
    encOut.mu.dispose();

    let muFinal = muCond;
    if (useCfg && zZeroTensor && uncondBarCtx && uncondMacroPlan) {
      const nmU = gatherWindowNoteMacroV7(uncondBarCtx, uncondMacroPlan, noteBarIdx, barFirstOcc, start, end, nBars);
      const nmUTensor = float(nmU, [1, L, OPUSLIN_V7_MACRO_COND_DIM]);
      const encOutU = await run('encoder', {
        features: featTensor,
        note_macro: nmUTensor,
        phrase_pool_w: pwTensor,
        win_phrase_idx: wpTensor,
        z_style: zZeroTensor,
        rope_cos: rcTensor,
        rope_sin: rsTensor,
        graph_edges: geTensor,
      });
      nmUTensor.dispose();
      const muU = values(encOutU.mu).slice();
      encOutU.flow_ctx.dispose();
      encOutU.mu.dispose();
      const priorCfg = Math.min(1.0 + 0.55 * (effCfg - 1.0), 1.45);
      muFinal = new Float32Array(muCond.length);
      for (let i = 0; i < muCond.length; i++) muFinal[i] = muU[i] + priorCfg * (muCond[i] - muU[i]);
    }
    onStep?.();

    const x = x0Slice.slice();
    const fctxTensor = float(flowCtxArr, [1, L, OPUSLIN_V7_ENC_DIM]);
    try {
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V7_TARGET_DIM]);
        const tTensor = float([ts[sIdx]], [1]);
        const fOut = await run('flow', {
          x_t: xTensor,
          t: tTensor,
          flow_ctx: fctxTensor,
          z_style: zStyleTensor,
          rope_cos: rcTensor,
          rope_sin: rsTensor,
          graph_edges: geTensor,
          cfg_scale: cfgTensor,
        });
        const vArr = values(fOut.v);
        for (let i = 0; i < x.length; i++) x[i] += dt * vArr[i];
        xTensor.dispose();
        tTensor.dispose();
        fOut.v.dispose();
        onStep?.();
      }
    } finally {
      fctxTensor.dispose();
    }

    return clampPred12V7(muFinal, x, L);
  } finally {
    featTensor.dispose();
    pwTensor.dispose();
    wpTensor.dispose();
    rcTensor.dispose();
    rsTensor.dispose();
    geTensor.dispose();
    zStyleTensor.dispose();
    if (zZeroTensor) zZeroTensor.dispose();
    cfgTensor.dispose();
  }
}

/**
 * Run OpuslinRubato v7 on WASM / ONNX Runtime with progressive `512 -> 1024` streaming
 * and optional zero-COOP multi-core helper worker pool.
 */
export async function opuslinPerformerV7(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  options: OpuslinV7Options = {},
): Promise<OpuslinV7RawResult> {
  const n = score.notes.length;
  if (!n) return { notes: [], pedals: [] };

  const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V7_NUM_STYLES - 1);
  const zStyleArr = getStyleLatentV7(styleId, options.zStyle);
  const isStyled = styleId !== 0 || Boolean(options.zStyle);
  const effCfg = isStyled ? clamp(options.cfgScale ?? 1.35, 1.0, 2.5) : 1.0;
  const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
  const steps: 2 | 4 = (options.steps ?? 2) >= 4 ? 4 : 2;
  const temp = options.temperature ?? (steps === 4 ? 0.55 : 0.58);
  const ts = getV4DistillGrid(steps);

  const styledKey = isStyled ? (options.zStyle ? Array.from(options.zStyle.slice(0, 6)).join(',') : String(styleId)) : '';
  const cache = getOrBuildScoreV7Cache(score, styledKey);
  const { features, barFeatures, noteBarIdx, barFirstOcc, phraseId, nBars, gid, spans } = cache.extracted;
  const { windows } = cache;

  const totalWork = 1 + windows.length * (1 + steps);
  let doneWork = 0;

  const zStyleTensor = float(zStyleArr, [1, OPUSLIN_V7_STYLE_DIM]);
  const zZeroTensor = useCfg ? float(new Float32Array(OPUSLIN_V7_STYLE_DIM), [1, OPUSLIN_V7_STYLE_DIM]) : null;
  const cfgTensor = float([effCfg], [1]);

  const x0Piece = new Float32Array(n * OPUSLIN_V7_TARGET_DIM);
  for (let i = 0; i < x0Piece.length; i++) x0Piece[i] = normal() * temp;

  const accum = new Float32Array(n * OPUSLIN_V7_TARGET_DIM);
  const weightSum = new Float32Array(n);
  let activeTempoBias = 0.0;
  let streamTempoAnchor: StreamingTempoAnchor | undefined;

  try {
    // 1. Level-1 Whole-Piece Bar Macro
    const needActiveMacro = isStyled ? !cache.styledBarCtx : !cache.uncondBarCtx;
    const needUncondMacro = useCfg && !cache.uncondBarCtx;
    if (needActiveMacro || needUncondMacro) {
      const bfTensor = float(barFeatures, [1, nBars, OPUSLIN_V7_BAR_FEATURE_DIM]);
      if (needActiveMacro) {
        const mOut = await run('macro', { bar_features: bfTensor, z_style: zStyleTensor });
        const bCtx = values(mOut.bar_ctx).slice();
        const mPlan = values(mOut.macro_plan).slice();
        const tb = values(mOut.global_tempo_bias)[0] ?? 0.0;
        mOut.bar_ctx.dispose();
        mOut.macro_plan.dispose();
        mOut.global_tempo_bias.dispose();
        if (!isStyled) {
          cache.uncondBarCtx = bCtx;
          cache.uncondMacroPlan = mPlan;
        } else {
          cache.styledBarCtx = bCtx;
          cache.styledMacroPlan = mPlan;
          cache.styledTempoBias = tb;
        }
      }
      if (needUncondMacro && zZeroTensor) {
        const mOutU = await run('macro', { bar_features: bfTensor, z_style: zZeroTensor });
        cache.uncondBarCtx = values(mOutU.bar_ctx).slice();
        cache.uncondMacroPlan = values(mOutU.macro_plan).slice();
        mOutU.bar_ctx.dispose();
        mOutU.macro_plan.dispose();
        mOutU.global_tempo_bias.dispose();
      }
      bfTensor.dispose();
    }
    const activeBarCtx = isStyled ? cache.styledBarCtx! : cache.uncondBarCtx!;
    const activeMacroPlan = isStyled ? cache.styledMacroPlan! : cache.uncondMacroPlan!;
    activeTempoBias = isStyled ? cache.styledTempoBias : 0.0;
    doneWork++;
    progress(doneWork, totalWork);

    // 2. Progressive Overlapping Windows
    const isStreaming = Boolean(options.onPartial && windows.length > 1);
    const hasCachedWindows = isStyled ? Boolean(cache.styledFlowCtx[1]) : Boolean(cache.uncondFlowCtx[1]);
    const helperPorts =
      !hasCachedWindows && windows.length >= 3 && options.helperPorts?.length ? options.helperPorts : [];

    const completedWins = new Map<number, Float32Array>();
    let committedCount = 0;
    let lastEmittedWIdx = -1;

    const drainCommitted = () => {
      let lastWIdx = -1;
      let lastStart = 0;
      let lastEnd = 0;
      while (completedWins.has(committedCount)) {
        const wIdx = committedCount;
        const winPred12 = completedWins.get(wIdx)!;
        completedWins.delete(wIdx);
        const [start, end] = windows[wIdx];
        const L = end - start;
        if (isStreaming) {
          const ovLen = wIdx > 0 ? Math.min(L, windows[wIdx - 1][1] - start) : 0;
          commitStreamingWindowPred12V7(accum, weightSum, winPred12, start, L, ovLen);
          lastWIdx = wIdx;
          lastStart = start;
          lastEnd = end;
        } else {
          const ovLeft = wIdx > 0 ? Math.min(L, windows[wIdx - 1][1] - start) : 0;
          const ovRight = wIdx + 1 < windows.length ? Math.min(L, end - windows[wIdx + 1][0]) : 0;
          for (let i = 0; i < L; i++) {
            let w = 1.0;
            if (ovLeft > 1 && i < ovLeft) w *= 0.5 * (1.0 - Math.cos((Math.PI * i) / (ovLeft - 1)));
            if (ovRight > 1 && i >= L - ovRight) {
              const j = i - (L - ovRight);
              w *= 0.5 * (1.0 + Math.cos((Math.PI * j) / (ovRight - 1)));
            }
            const gIdx = start + i;
            weightSum[gIdx] += w;
            const src = i * OPUSLIN_V7_TARGET_DIM;
            const dst = gIdx * OPUSLIN_V7_TARGET_DIM;
            for (let c = 0; c < OPUSLIN_V7_TARGET_DIM; c++) accum[dst + c] += w * winPred12[src + c];
          }
        }
        committedCount++;
      }
      // Emit AT MOST ONE partial update per drain burst (and pace intermediate updates to every 2 windows
      // after Window 1) so parallel WASM helper completions never flood the main thread!
      if (isStreaming && lastWIdx >= 0 && lastWIdx < windows.length - 1 && options.onPartial) {
        const shouldEmit = lastWIdx === 0 || lastWIdx === 1 || lastWIdx - lastEmittedWIdx >= 2;
        if (shouldEmit) {
          lastEmittedWIdx = lastWIdx;
          const partialPred = buildStreamingPartialPred12V7(accum, weightSum, lastEnd, n, activeMacroPlan, noteBarIdx, nBars);
          const { performance: pPerf, writtenDurArr: pDur, tempoAnchor } = decodeOpuslinV7Performance(
            score, partialPred, spans, features, activeTempoBias, barFeatures, nBars, styleId, streamTempoAnchor,
          );
          if (!streamTempoAnchor && lastWIdx === 0) {
            streamTempoAnchor = { ...tempoAnchor, lockEndNote: lastEnd };
          }
          const safePrefixNotes = lastWIdx === 0 ? lastEnd : lastStart;
          options.onPartial(Object.assign(pPerf, { _pred12: partialPred, _writtenDurArr: pDur }), lastWIdx + 1, windows.length, safePrefixNotes);
        }
      }
    };

    const runPrimaryWindow = async (wIdx: number): Promise<Float32Array> => {
      const [start, end] = windows[wIdx];
      const L = end - start;
      const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV7(phraseId, start, end);
      const { cos, sin } = buildDualBand2DRoPEV7(score.notes, features, start, end);
      const edges = buildMusicalGraphEdgesV7(gid, features, noteBarIdx, winPhraseIdx, start, end, getGraphEdgeScratchV7(L));

      const rcTensor = float(cos, [1, 1, L, 16]);
      const rsTensor = float(sin, [1, 1, L, 16]);
      const geTensor = float(edges, [1, OPUSLIN_V7_NUM_EDGES, L, L]);

      let flowCtxArr: Float32Array;
      let muCond: Float32Array;

      const needActiveEnc = isStyled
        ? !(cache.styledFlowCtx[wIdx] && cache.styledMu[wIdx])
        : !(cache.uncondFlowCtx[wIdx] && cache.uncondMu[wIdx]);
      const needUncondEnc = useCfg && !cache.uncondMu[wIdx];

      if (needActiveEnc || needUncondEnc) {
        const featTensor = float(
          features.subarray(start * OPUSLIN_V7_FEATURE_DIM, end * OPUSLIN_V7_FEATURE_DIM),
          [1, L, OPUSLIN_V7_FEATURE_DIM],
        );
        const pwTensor = float(phrasePoolW, [1, nPhrases, L]);
        const wpTensor = ints(Array.from(winPhraseIdx), [1, L]);

        if (needActiveEnc) {
          const nmArr = gatherWindowNoteMacroV7(activeBarCtx, activeMacroPlan, noteBarIdx, barFirstOcc, start, end, nBars);
          const nmTensor = float(nmArr, [1, L, OPUSLIN_V7_MACRO_COND_DIM]);
          const encOut = await run('encoder', {
            features: featTensor,
            note_macro: nmTensor,
            phrase_pool_w: pwTensor,
            win_phrase_idx: wpTensor,
            z_style: zStyleTensor,
            rope_cos: rcTensor,
            rope_sin: rsTensor,
            graph_edges: geTensor,
          });
          nmTensor.dispose();
          flowCtxArr = values(encOut.flow_ctx).slice();
          muCond = values(encOut.mu).slice();
          encOut.flow_ctx.dispose();
          encOut.mu.dispose();
          if (!isStyled) {
            cache.uncondFlowCtx[wIdx] = flowCtxArr;
            cache.uncondMu[wIdx] = muCond;
          } else {
            cache.styledFlowCtx[wIdx] = flowCtxArr;
            cache.styledMu[wIdx] = muCond;
          }
        } else {
          flowCtxArr = isStyled ? cache.styledFlowCtx[wIdx]! : cache.uncondFlowCtx[wIdx]!;
          muCond = isStyled ? cache.styledMu[wIdx]! : cache.uncondMu[wIdx]!;
        }

        if (needUncondEnc && zZeroTensor) {
          const nmU = gatherWindowNoteMacroV7(cache.uncondBarCtx!, cache.uncondMacroPlan!, noteBarIdx, barFirstOcc, start, end, nBars);
          const nmUTensor = float(nmU, [1, L, OPUSLIN_V7_MACRO_COND_DIM]);
          const encOutU = await run('encoder', {
            features: featTensor,
            note_macro: nmUTensor,
            phrase_pool_w: pwTensor,
            win_phrase_idx: wpTensor,
            z_style: zZeroTensor,
            rope_cos: rcTensor,
            rope_sin: rsTensor,
            graph_edges: geTensor,
          });
          nmUTensor.dispose();
          cache.uncondFlowCtx[wIdx] = values(encOutU.flow_ctx).slice();
          cache.uncondMu[wIdx] = values(encOutU.mu).slice();
          encOutU.flow_ctx.dispose();
          encOutU.mu.dispose();
        }
        featTensor.dispose();
        pwTensor.dispose();
        wpTensor.dispose();
      } else {
        flowCtxArr = isStyled ? cache.styledFlowCtx[wIdx]! : cache.uncondFlowCtx[wIdx]!;
        muCond = isStyled ? cache.styledMu[wIdx]! : cache.uncondMu[wIdx]!;
      }

      let muFinal = muCond;
      if (useCfg && cache.uncondMu[wIdx]) {
        const muU = cache.uncondMu[wIdx]!;
        const priorCfg = Math.min(1.0 + 0.55 * (effCfg - 1.0), 1.45);
        muFinal = new Float32Array(muCond.length);
        for (let i = 0; i < muCond.length; i++) muFinal[i] = muU[i] + priorCfg * (muCond[i] - muU[i]);
      }

      doneWork++;
      progress(doneWork, totalWork);

      const x = x0Piece.subarray(start * OPUSLIN_V7_TARGET_DIM, end * OPUSLIN_V7_TARGET_DIM).slice();
      const fctxTensor = float(flowCtxArr, [1, L, OPUSLIN_V7_ENC_DIM]);

      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V7_TARGET_DIM]);
        const tTensor = float([ts[sIdx]], [1]);
        const fOut = await run('flow', {
          x_t: xTensor,
          t: tTensor,
          flow_ctx: fctxTensor,
          z_style: zStyleTensor,
          rope_cos: rcTensor,
          rope_sin: rsTensor,
          graph_edges: geTensor,
          cfg_scale: cfgTensor,
        });
        const vArr = values(fOut.v);
        for (let i = 0; i < x.length; i++) x[i] += dt * vArr[i];
        xTensor.dispose();
        tTensor.dispose();
        fOut.v.dispose();
        doneWork++;
        progress(doneWork, totalWork);
      }

      fctxTensor.dispose();
      rcTensor.dispose();
      rsTensor.dispose();
      geTensor.dispose();

      return clampPred12V7(muFinal, x, L);
    };

    if (!helperPorts.length) {
      for (let wIdx = 0; wIdx < windows.length; wIdx++) {
        completedWins.set(wIdx, await runPrimaryWindow(wIdx));
        drainCommitted();
      }
    } else {
      const retryQueue: number[] = [];
      let frontWin = 1;
      let backWin = windows.length - 1;
      const takeFront = (): number | null => {
        if (retryQueue.length) return retryQueue.shift()!;
        if (frontWin <= backWin) return frontWin++;
        return null;
      };
      const takeBack = (): number | null => {
        if (frontWin <= backWin) return backWin--;
        return null;
      };

      const setupPayload = {
        type: 'setup',
        score,
        zStyleArr,
        effCfg,
        steps,
        activeBarCtx,
        activeMacroPlan,
        uncondBarCtx: useCfg ? cache.uncondBarCtx : null,
        uncondMacroPlan: useCfg ? cache.uncondMacroPlan : null,
        features,
        noteBarIdx,
        barFirstOcc,
        phraseId,
        gid,
        nBars,
      };

      const helperLoop = (port: MessagePort): Promise<void> =>
        new Promise((resolve) => {
          let activeWin: number | null = null;
          let closed = false;
          const finish = () => {
            if (closed) return;
            closed = true;
            port.onmessage = null;
            port.onmessageerror = null;
            try { port.postMessage({ type: 'done' }); } catch {}
            port.close();
            resolve();
          };
          const dispatchNext = () => {
            const wIdx = takeBack();
            if (wIdx === null) {
              finish();
              return;
            }
            activeWin = wIdx;
            const [start, end] = windows[wIdx];
            const x0Slice = x0Piece.subarray(start * OPUSLIN_V7_TARGET_DIM, end * OPUSLIN_V7_TARGET_DIM).slice();
            port.postMessage({ type: 'win', wIdx, start, end, x0Slice }, [x0Slice.buffer]);
          };
          port.onmessage = ({ data: msg }: MessageEvent) => {
            if (msg.type === 'ready') {
              dispatchNext();
            } else if (msg.type === 'step') {
              doneWork++;
              progress(doneWork, totalWork);
            } else if (msg.type === 'win-done') {
              activeWin = null;
              completedWins.set(msg.wIdx as number, msg.pred12 as Float32Array);
              drainCommitted();
              dispatchNext();
            } else {
              if (activeWin !== null) {
                retryQueue.push(activeWin);
                activeWin = null;
              }
              finish();
            }
          };
          port.onmessageerror = () => {
            if (activeWin !== null) {
              retryQueue.push(activeWin);
              activeWin = null;
            }
            finish();
          };
          port.start();
          const initW = takeBack();
          if (initW !== null) {
            activeWin = initW;
            const [s0, e0] = windows[initW];
            const x0Init = x0Piece.subarray(s0 * OPUSLIN_V7_TARGET_DIM, e0 * OPUSLIN_V7_TARGET_DIM).slice();
            port.postMessage(
              { ...setupPayload, initialWin: { wIdx: initW, start: s0, end: e0, x0Slice: x0Init } },
              [x0Init.buffer],
            );
          } else {
            finish();
          }
        });

      const yieldMacrotask = () => new Promise<void>((r) => setTimeout(r, 0));
      const helperPromises = helperPorts.map(helperLoop);
      completedWins.set(0, await runPrimaryWindow(0));
      drainCommitted();
      await yieldMacrotask();
      while (true) {
        const wIdx = takeFront();
        if (wIdx === null) break;
        completedWins.set(wIdx, await runPrimaryWindow(wIdx));
        drainCommitted();
        await yieldMacrotask();
      }
      await Promise.all(helperPromises);
      while (retryQueue.length) {
        const wIdx = retryQueue.shift()!;
        completedWins.set(wIdx, await runPrimaryWindow(wIdx));
        drainCommitted();
      }
      drainCommitted();
    }
  } finally {
    zStyleTensor.dispose();
    if (zZeroTensor) zZeroTensor.dispose();
    cfgTensor.dispose();
  }

  if (!(options.onPartial && windows.length > 1)) {
    for (let i = 0; i < n; i++) {
      const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
      const off = i * OPUSLIN_V7_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V7_TARGET_DIM; c++) accum[off + c] *= inv;
    }
  }

  const { performance, writtenDurArr } = decodeOpuslinV7Performance(
    score, accum, spans, features, activeTempoBias, barFeatures, nBars, styleId, streamTempoAnchor,
  );
  return Object.assign(performance, { _pred12: accum, _writtenDurArr: writtenDurArr });
}
