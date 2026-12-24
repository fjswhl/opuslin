/**
 * OpuslinRubato v6 — 40.2M 3-Level Musical-Graph Expressive Piano Performance Model.
 *
 * Upgrades over v5 (`opuslinPerformerV5.ts`):
 *   1. 112-dim Musical-Graph Note Features + 64-dim Hypermetric Bar Macro Features
 *      (`cleanGraceSlursV6`, deterministic 2-4 bar `phraseId`, triple/waltz meter lilt,
 *      universal harmony & V->I cadence, inner-voice melody, physical hand leaps).
 *   2. 3-Level Hierarchy: Level-1 Whole-Piece Bar Macro (`d=256, 4L`) -> Level-2 Phrase
 *      Architect (`d=256, 3L`) -> Level-3 12-Layer Musical-Graph Score Encoder (`d=384`)
 *      with Dual-Band 2D RoPE (beat + pitch + tie-break) & 5-Edge Musical-Graph Attention.
 *   3. 32-D Unsupervised Artistic Style VAE (`STYLE_PROTOS_V6`, 16 named masters +
 *      continuous style interpolation).
 *   4. 12-Channel True-Physics Expression Decoder: learned syncopated `pedal_catch_delay`,
 *      continuous `phrase_tension` feeding `OrnamentNetV6`, pedal-aware unpedaled legato
 *      continuity guard, acoustic-grand RH/LH voicing balance, and transparent Baroque/Classical
 *      half-pedal shaping.
 *   5. Piece-wide noise-coupled overlapping 1024-note window stitching (`stride = 512`).
 */

import { float, ints, values, type Run } from './runtime';
import {
  extractOpuslinV6Features,
  inferEraV6,
  OPUSLIN_V6_BAR_FEATURE_DIM,
  OPUSLIN_V6_FEATURE_DIM,
  OPUSLIN_V6_FIRST_WINDOW_LEN,
  OPUSLIN_V6_MAX_BARS,
  OPUSLIN_V6_MAX_PHRASES,
  OPUSLIN_V6_MAX_WIN_PHRASES,
  OPUSLIN_V6_NUM_STYLES,
  OPUSLIN_V6_OVERLAP,
  OPUSLIN_V6_TARGET_DIM,
  OPUSLIN_V6_WINDOW_LEN,
  OPUSLIN_V6_WINDOW_STRIDE,
  type ExtractedOpuslinV6,
} from './rubatoScoreFeatures';
import {
  buildOpuslinV6Windows,
  buildWindowPhraseInputsV6,
  finalizeOpuslinV6Pedals,
  getV4DistillGrid,
  guardUnpedaledLegatoV6,
  type OpuslinV6RawResult,
} from './rubatoWindowing';
import { calibrateConcertTempo } from './tempoCalibrator';
import type { ModelScore, OrnamentContextTuple, Pedal, Performance, Progress, TempoAnchor } from './types';

export {
  buildOpuslinV6Windows,
  buildWindowPhraseInputsV6,
  extractOpuslinV6Features,
  finalizeOpuslinV6Pedals,
  guardUnpedaledLegatoV6,
  inferEraV6,
  OPUSLIN_V6_BAR_FEATURE_DIM,
  OPUSLIN_V6_FEATURE_DIM,
  OPUSLIN_V6_FIRST_WINDOW_LEN,
  OPUSLIN_V6_MAX_BARS,
  OPUSLIN_V6_MAX_PHRASES,
  OPUSLIN_V6_MAX_WIN_PHRASES,
  OPUSLIN_V6_NUM_STYLES,
  OPUSLIN_V6_OVERLAP,
  OPUSLIN_V6_TARGET_DIM,
  OPUSLIN_V6_WINDOW_LEN,
  OPUSLIN_V6_WINDOW_STRIDE,
  type ExtractedOpuslinV6,
  type OpuslinV6RawResult,
};

export interface OpuslinV6Options {
  styleId?: number;
  cfgScale?: number;
  steps?: 2 | 4;
  temperature?: number;
  /** Optional continuous 32-D style latent override (e.g. interpolated master blend). */
  zStyle?: Float32Array;
  /** Optional streaming callback invoked as each window finishes on multi-window pieces. */
  onPartial?: (partial: OpuslinV6RawResult, doneWindows: number, totalWindows: number, readyNotes: number) => void;
  /** Optional MessagePorts connected to helper WASM workers for multi-core window parallelism. */
  helperPorts?: MessagePort[];
}

export const OPUSLIN_V6_BAR_TARGET_DIM = 8;
export const OPUSLIN_V6_MACRO_DIM = 256;
export const OPUSLIN_V6_MACRO_RAW_DIM = OPUSLIN_V6_MACRO_DIM + OPUSLIN_V6_BAR_TARGET_DIM; // 264
export const OPUSLIN_V6_MACRO_COND_DIM = OPUSLIN_V6_MACRO_DIM + 4 * OPUSLIN_V6_BAR_TARGET_DIM; // 288
export const OPUSLIN_V6_PHRASE_DIM = 256;
export const OPUSLIN_V6_PHRASE_TARGET_DIM = 4;
export const OPUSLIN_V6_PHRASE_COND_DIM = OPUSLIN_V6_PHRASE_DIM + 4 * OPUSLIN_V6_PHRASE_TARGET_DIM; // 272
export const OPUSLIN_V6_ENC_DIM = 384;
export const OPUSLIN_V6_STYLE_DIM = 32;
export const OPUSLIN_V6_CRITIC_IN_DIM = 144; // 112 + 12 + 20 acoustic physics

// [0:vel, 1:log_tempo, 2:hand_async, 3:chord_roll, 4:art, 5:ped_hold, 6:ped_chg,
//  7:ped_trough, 8:ped_catch_delay, 9:mel_rubato, 10:una_corda, 11:phrase_tension]
export const RESIDUAL_SCALE_V6 = [2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.2, 2.8, 2.4] as const;

// 16 x 32 learned continuous Style VAE prototypes exported from `best_v6_fast.pt` (slot 0 = zeros balanced master).
export const STYLE_PROTOS_V6: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0.3363, 0.2004, 0.20286, -0.4637, 0.09579, -0.1595, -0.02771, -0.33067, -0.16558, 0.46676, -0.14246, -0.29216, -0.04137, 0.0483, -0.18368, 0.40546, 0.27483, -0.22129, -0.14586, 0.10253, -0.03896, 0.18628, 0.02049, 0.32004, 0.46437, 0.1991, 0.18631, 0.51378, -0.03231, 0.08094, -0.01211, 0.33432],
  [-0.07412, -0.15444, -0.14266, 0.0828, 0.08311, -0.09725, -0.10675, 0.02167, -0.12488, 0.3445, -0.25846, -0.25945, -0.13776, 0.43444, -0.46501, 0.12604, -0.25332, -0.17416, -0.11094, 0.0945, -0.04436, 0.13148, -0.23802, -0.05484, -0.05403, -0.22982, 0.05447, 0.27639, -0.33653, 0.36213, -0.0479, 0.30567],
  [0.19427, 0.17662, 0.30713, -0.07983, 0.06089, 0.0038, -0.14435, 0.23695, -0.05794, 0.18092, 0.00136, 0.02967, 0.0006, -0.05979, -0.49584, 0.03721, -0.03637, -0.16782, -0.17637, -0.02079, 0.248, 0.13101, 0.07198, -0.07047, 0.13134, -0.11962, -0.22174, 0.22345, -0.31807, -0.115, 0.27436, 0.01929],
  [-0.42856, 0.21054, 0.19165, -0.09224, 0.1258, 0.19582, 0.30839, 0.06635, -0.10715, 0.29931, 0.00501, 0.10001, 0.23981, 0.44104, -0.10169, 0.10684, -0.29068, -0.17245, -0.11871, 0.31184, 0.27959, 0.12143, -0.23063, 0.31598, 0.20559, -0.20498, 0.05178, 0.37988, 0.10652, 0.04493, 0.2615, 0.32013],
  [0.19055, 0.15739, -0.16117, -0.11775, 0.02252, 0.20214, 0.25234, 0.3094, 0.16461, 0.11692, -0.43762, 0.05839, -0.0151, 0.33861, -0.18607, 0.11361, -0.01817, 0.08963, 0.1661, 0.36168, -0.02746, -0.16862, 0.03638, 0.24976, 0.24522, 0.08144, -0.2272, 0.41896, -0.30526, 0.09162, -0.00615, 0.32031],
  [-0.06289, 0.24624, 0.22343, -0.29022, 0.03861, -0.2117, -0.21317, -0.3352, -0.35784, 0.14874, 0.36499, -0.23191, -0.18538, 0.10176, -0.13555, 0.33185, -0.42041, -0.36056, -0.38517, -0.19194, -0.10905, 0.09097, -0.22508, -0.28081, -0.26835, -0.22865, -0.13573, 0.09141, -0.01463, -0.10137, 0.25348, -0.03254],
  [0.20102, -0.23278, 0.14278, -0.11295, -0.25732, -0.059, 0.27716, 0.35028, -0.08994, 0.43491, -0.14219, -0.24022, 0.01984, 0.23812, 0.07378, 0.0943, -0.24969, -0.17607, -0.10188, 0.06084, -0.02826, 0.09832, 0.05348, -0.27142, 0.1677, 0.15766, -0.25483, 0.46493, 0.01821, 0.05458, 0.26789, 0.3016],
  [0.19723, 0.214, 0.14445, -0.12039, -0.21842, -0.06997, -0.05012, 0.41114, -0.09423, -0.02322, -0.4294, -0.25814, -0.05454, 0.09841, -0.07646, 0.09777, -0.2771, -0.17497, -0.09482, 0.10642, -0.05641, 0.11628, -0.24454, 0.26583, 0.19524, -0.20198, 0.08277, 0.21478, -0.02908, 0.07471, 0.26536, -0.01513],
  [-0.06775, 0.13754, -0.15241, -0.39459, -0.24556, -0.05353, -0.01853, 0.27273, -0.08847, 0.14114, -0.06823, 0.05564, 0.24131, 0.17558, -0.43692, 0.10076, -0.25375, -0.17193, -0.10141, 0.11211, -0.03466, -0.17555, 0.04333, -0.04308, 0.24255, 0.12053, 0.03846, 0.33616, -0.03557, 0.32804, -0.00048, 0.02831],
  [0.20358, -0.18017, -0.16492, -0.3935, 0.01514, 0.21766, -0.03366, 0.2441, 0.18827, 0.25375, -0.11219, 0.04003, 0.26087, 0.22144, -0.0978, 0.38199, 0.03216, -0.1765, 0.1778, 0.07505, 0.23688, 0.10592, -0.23234, -0.05891, 0.23129, -0.16924, 0.04863, 0.19394, -0.31147, 0.08101, 0.26732, 0.025],
  [-0.07457, -0.18211, 0.16561, -0.10893, 0.01222, 0.21617, -0.0277, 0.27711, 0.18247, 0.16935, -0.49975, -0.25052, 0.2874, 0.14771, -0.46557, 0.09111, 0.03583, 0.10404, 0.17386, 0.08917, 0.24779, -0.17582, -0.23304, -0.0548, 0.38422, 0.14522, 0.04314, 0.37054, 0.01701, 0.07636, -0.00359, 0.03269],
  [-0.18012, 0.18923, 0.15275, -0.34154, 0.07323, -0.15881, -0.0606, 0.49469, 0.20697, 0.29233, -0.10006, -0.25266, -0.2087, -0.01127, -0.17403, 0.43741, -0.03499, 0.12873, 0.2006, 0.38567, -0.02746, 0.14026, 0.05832, 0.13184, 0.12365, -0.33078, -0.22847, 0.29182, 0.00371, 0.13208, -0.02137, 0.03165],
  [0.1868, 0.16972, -0.04558, -0.18849, 0.26215, -0.19392, -0.03, -0.02178, -0.14081, -0.40546, -0.05721, 0.00751, 0.22296, 0.07262, -0.29365, 0.51789, -0.34531, -0.15456, -0.08744, 0.02952, 0.29248, 0.12684, -0.22186, -0.08029, 0.14043, -0.26774, 0.11476, 0.40994, -0.02522, -0.02265, -0.05, 0.094],
  [0.19076, -0.18973, 0.14379, -0.05517, -0.23171, -0.09803, 0.25014, -0.10587, -0.10251, 0.06218, -0.12184, -0.248, 0.25177, 0.08493, -0.25101, 0.40526, -0.26907, 0.13674, -0.10744, 0.40457, 0.24542, -0.16603, 0.05549, 0.23843, 0.4039, -0.20748, -0.22715, 0.03185, -0.30645, 0.361, 0.25922, 0.01708],
  [-0.42409, 0.12657, -0.35783, -0.11063, -0.1743, -0.30802, -0.21214, 0.33531, 0.52006, 0.01664, -0.25299, 0.02903, 0.16044, -0.1882, -0.50055, 0.4281, 0.42524, -0.17217, 0.05153, 0.05455, 0.16432, 0.33134, -0.4765, -0.41453, -0.20484, 0.11289, 0.13655, -0.08079, 0.75864, 0.63339, 0.75663, -0.2875],
];

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export function getStyleLatentV6(styleId = 0, customZ?: Float32Array): Float32Array {
  if (customZ && customZ.length === OPUSLIN_V6_STYLE_DIM) return customZ;
  const sid = clamp(Math.round(styleId), 0, OPUSLIN_V6_NUM_STYLES - 1);
  return Float32Array.from(STYLE_PROTOS_V6[sid]);
}

/**
 * Exact 1:1 TypeScript mirror of `model_v6.py:build_dual_band_2d_rope` (`[1, 1, L, 16]`).
 */
export function buildDualBand2DRoPE(
  notes: ModelScore['notes'],
  features112: Float32Array,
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
    const pRel = features112[(start + i) * OPUSLIN_V6_FEATURE_DIM + 0] * 12.0;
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
 * Exact 1:1 TypeScript mirror of `model_v6.py:build_musical_graph_edges` (`[1, 5, L, L]`).
 */
export function buildMusicalGraphEdgesV6(
  gid: Int32Array,
  features112: Float32Array,
  noteBarIdx: Int16Array,
  winPhraseIdx: Int32Array,
  start: number,
  end: number,
  outBuf?: Float32Array,
): Float32Array {
  const L = end - start;
  const totalLen = 5 * L * L;
  const edges = outBuf && outBuf.length >= totalLen ? outBuf.subarray(0, totalLen) : new Float32Array(totalLen);
  if (outBuf && outBuf.length >= totalLen) edges.fill(0);
  const g0 = gid[start];
  const gLoc = new Int32Array(L);
  const hUp = new Uint8Array(L);
  const isMel = new Uint8Array(L);
  const bLoc = new Int16Array(L);
  for (let i = 0; i < L; i++) {
    gLoc[i] = gid[start + i] - g0;
    const fOff = (start + i) * OPUSLIN_V6_FEATURE_DIM;
    hUp[i] = features112[fOff + 76] > 0 ? 1 : 0;
    isMel[i] = features112[fOff + 35] > 0.85 ? 1 : 0;
    bLoc[i] = noteBarIdx[start + i];
  }
  const strideE = L * L;
  const e1Off = strideE;
  const e2Off = 2 * strideE;
  const e3Off = 3 * strideE;
  const e4Off = 4 * strideE;
  for (let i = 0; i < L; i++) {
    const row = i * L;
    const r0 = row;
    const r1 = e1Off + row;
    const r2 = e2Off + row;
    const r3 = e3Off + row;
    const r4 = e4Off + row;
    const gi = gLoc[i];
    const hi = hUp[i];
    const mi = isMel[i];
    const pi = winPhraseIdx[i];
    const bi = bLoc[i];
    for (let j = 0; j < L; j++) {
      const dg = Math.abs(gi - gLoc[j]);
      if (dg === 0) edges[r0 + j] = 1.0;
      if (hi === hUp[j] && dg <= 4) edges[r1 + j] = 1.0;
      if (mi && isMel[j] && dg <= 32) edges[r2 + j] = 1.0;
      if (pi === winPhraseIdx[j]) edges[r3 + j] = 1.0;
      if (bi === bLoc[j]) edges[r4 + j] = 1.0;
    }
  }
  return edges;
}

/**
 * Exact 1:1 TypeScript mirror of `model_v6.py:gather_note_macro_v6` (`[L, 288]`).
 */
export function gatherWindowNoteMacroV6(
  barCtx: Float32Array,     // [nBars * 256]
  macroPlan: Float32Array,  // [nBars * 8]
  noteBarIdx: Int16Array,
  barFirstOcc: Int16Array,
  start: number,
  end: number,
  nBars: number,
): Float32Array {
  const L = end - start;
  const out = new Float32Array(L * OPUSLIN_V6_MACRO_COND_DIM);
  const maxB = Math.max(0, nBars - 1);
  for (let i = 0; i < L; i++) {
    const b = clamp(noteBarIdx[start + i], 0, maxB);
    const bp = Math.max(0, b - 1);
    const bn = Math.min(maxB, b + 1);
    const fo = barFirstOcc[b];
    const hasFo = fo >= 0 ? 1.0 : 0.0;
    const foSafe = clamp(fo, 0, maxB);
    const dst = i * OPUSLIN_V6_MACRO_COND_DIM;
    const ctxOff = b * OPUSLIN_V6_MACRO_DIM;
    for (let c = 0; c < OPUSLIN_V6_MACRO_DIM; c++) out[dst + c] = barCtx[ctxOff + c];
    const pCur = b * OPUSLIN_V6_BAR_TARGET_DIM;
    const pPrv = bp * OPUSLIN_V6_BAR_TARGET_DIM;
    const pNxt = bn * OPUSLIN_V6_BAR_TARGET_DIM;
    const pFo = foSafe * OPUSLIN_V6_BAR_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V6_BAR_TARGET_DIM; c++) {
      out[dst + 256 + c] = macroPlan[pCur + c];
      out[dst + 264 + c] = macroPlan[pPrv + c];
      out[dst + 272 + c] = macroPlan[pNxt + c];
      out[dst + 280 + c] = (macroPlan[pCur + c] - macroPlan[pFo + c]) * hasFo;
    }
  }
  return out;
}

/**
 * OpuslinRubato v6 True-Physics 12-Channel Performance Decoder.
 * Mirrors the ear-audited v6 Golden Suite decoder 1-to-1:
 *   - Learned syncopated `pedal_catch_delay` (ch 8, 16..115 ms)
 *   - Acoustic-grand singing-RH / LH-accompaniment voicing balance + slur velocity continuity
 *   - Opening-grace pedal carry + `isPedaledBassLeap`
 *   - Transparent Baroque/Classical acoustic half-pedal curve vs full Romantic sustain
 *   - Extracts `ornamentContext` (`[phraseTension, posInPhrase, isCadence, logTempoLocal]`) for `OrnamentNetV6`!
 */
export function decodeOpuslinV6Performance(
  score: ModelScore,
  pred12: Float32Array,
  spans: Array<[number, number]>,
  features112: Float32Array,
  globalTempoBias = 0.0,
  barFeatures64?: Float32Array,
  nBars = 0,
  styleId = 0,
): { performance: Performance; writtenDurArr: Float64Array } {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;
  const T = OPUSLIN_V6_TARGET_DIM;
  const F = OPUSLIN_V6_FEATURE_DIM;

  // Concert tempo calibration (extracts compact v4-compatible feature view for calibrator)
  let calScale = 1.0;
  if (barFeatures64 && nBars > 0) {
    const f80View = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) {
      f80View.set(features112.subarray(i * F, i * F + 80), i * 80);
    }
    const bf36View = new Float32Array(nBars * 36);
    for (let m = 0; m < nBars; m++) {
      bf36View.set(barFeatures64.subarray(m * OPUSLIN_V6_BAR_FEATURE_DIM, m * OPUSLIN_V6_BAR_FEATURE_DIM + 36), m * 36);
    }
    const cal = calibrateConcertTempo(score, f80View, bf36View, nBars);
    if (cal?.applied) calScale = cal.scale;
  }

  const gQ = new Float64Array(gCount);
  const gRefSpq = new Float64Array(gCount);
  const gLogTempo = new Float64Array(gCount);
  const gHold = new Uint8Array(gCount);
  const gDirected = new Uint8Array(gCount);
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
      tSum += pred12[off + 1];
      dSum += clamp(pred12[off + 5], 0, 1);
      lMax = Math.max(lMax, clamp(pred12[off + 6], 0, 1));
      trSum += clamp(pred12[off + 7], 0, 0.85);
      cSum += clamp(pred12[off + 8], 0.03, 1.0);
      ucSum += clamp(pred12[off + 10], 0, 1);
      const nt = notes[i];
      if (nt.notation?.[4] || nt.fermataRest) gHold[g] = 1;
      if (nt.tempoWords && (nt.tempoWords[2] !== 0 || nt.tempoWords[3] !== 0)) gDirected[g] = 1;
    }
    const cnt = e - s;
    gLogTempo[g] = tSum / cnt;
    gPedDepth[g] = dSum / cnt;
    gPedLift[g] = lMax;
    gPedTrough[g] = trSum / cnt;
    gPedCatch[g] = cSum / cnt;
    gUnaCorda[g] = ucSum / cnt;
  }

  // Symmetric log2-space rubato with wide 28q phrasing horizon
  const gStretch = new Float64Array(gCount);
  const gExpressiveStretch = new Float64Array(gCount);
  const rubatoGain = 1.12;
  let lo = 0, hi = 0;
  const radius = 28.0;
  for (let g = 0; g < gCount; g++) {
    while (lo < gCount && gQ[lo] < gQ[g] - radius) lo++;
    while (hi < gCount && gQ[hi] <= gQ[g] + radius) hi++;
    let wSum = 0, vSum = 0;
    for (let k = lo; k < hi; k++) {
      const w = 1 - Math.abs(gQ[k] - gQ[g]) / radius;
      wSum += w;
      vSum += w * gLogTempo[k];
    }
    const drift = wSum > 0 ? vSum / wSum : 0;
    const localDelta = (gLogTempo[g] - drift) * rubatoGain + 0.56 * Math.tanh(drift / 0.36);
    const rawStretch = clamp(Math.pow(2, -localDelta), 0.42, 2.50);
    gExpressiveStretch[g] = rawStretch;
    if (gHold[g]) {
      gStretch[g] = clamp(Math.max(rawStretch, 1.32), 0.72, 2.65);
    } else {
      const limLog = gDirected[g] ? 0.68 : 0.56;
      const boundedLog = limLog * Math.tanh(localDelta / limLog);
      gStretch[g] = Math.pow(2, -boundedLog);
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
    const breathSec = gHold[g] ? restSec : Math.min(restSec, gRefSpq[g]) * 0.65;
    writtenTotal += writtenSpan;
    const stepDelta = (gStretch[g] - 1) * (writtenSpan - restSec + breathSec);
    if (gHold[g] && stepDelta > 0) extraHoldSec += stepDelta;
    nat += writtenSpan + stepDelta;
    even += gHold[g] ? writtenSpan * gStretch[g] : writtenSpan;
    expr += writtenSpan * gExpressiveStretch[g];
  }

  const clampedBias = clamp(globalTempoBias, -0.16, 0.16);
  const styleDurMul = Math.pow(2, -clampedBias);
  const targetTotal =
    writtenTotal > 0
      ? clamp(writtenTotal * styleDurMul + extraHoldSec, 0.85 * writtenTotal, 1.18 * writtenTotal)
      : nat;
  const natScale = nat > 0 ? targetTotal / nat : 1;
  const evenScale = even > 0 ? targetTotal / even : 1;
  const exprScale = expr > 0 ? targetTotal / expr : 1;
  const leadIn = 0.5;
  const tempo: TempoAnchor[] = [];
  for (let g = 0; g < gCount; g++) {
    gTimeNat[g] = leadIn + gTimeNat[g] * natScale;
    gTimeEven[g] = leadIn + gTimeEven[g] * evenScale;
    gTimeExpr[g] = leadIn + gTimeExpr[g] * exprScale;
    tempo.push([gTimeNat[g], gTimeEven[g], gTimeExpr[g]]);
  }

  // Subtle slur velocity continuity + acoustic-grand singing-RH / LH-accompaniment voicing balance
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
    if (prevOk && nextOk) gVelShift[g] = 0.14 * (gTopVel[g - 1] - gTopVel[g]) + 0.14 * (gTopVel[g + 1] - gTopVel[g]);
    else if (prevOk) gVelShift[g] = 0.14 * (gTopVel[g - 1] - gTopVel[g]);
    else if (nextOk) gVelShift[g] = 0.14 * (gTopVel[g + 1] - gTopVel[g]);
  }
  const gRhSingVel = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let best = 0;
    for (let i = s; i < e; i++) {
      const fOff = i * F;
      if (features112[fOff + 76] > 0 && (features112[fOff + 78] >= 0.44 || (features112[fOff + 35] >= 0.85 && notes[i].p >= 62))) {
        const v = pred12[i * T + 0] * 32 + 64 + gVelShift[g];
        if (v > best) best = v;
      }
    }
    gRhSingVel[g] = best;
  }
  const gLocalRhMel = new Float64Array(gCount);
  let mLo = 0, mHi = 0;
  for (let g = 0; g < gCount; g++) {
    while (mLo < gCount && gQ[mLo] < gQ[g] - 1.5) mLo++;
    while (mHi < gCount && gQ[mHi] <= gQ[g] + 1.5) mHi++;
    let best = 0;
    for (let k = mLo; k < mHi; k++) if (gRhSingVel[k] > best) best = gRhSingVel[k];
    gLocalRhMel[g] = best;
  }

  const era = inferEraV6(score.composer || '');
  const isBaroque = era === 0;
  const isClassical = era === 1;
  const accFeatherScale = isBaroque ? 0.35 : 1.0;

  const outNotes = new Array<Performance['notes'][number]>(n);
  const writtenDurArr = new Float64Array(n);
  let ornamentContext: Record<number, OrnamentContextTuple> | undefined;

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const localSpq = gRefSpq[g] * gStretch[g] * natScale;
    const baseT = gTimeNat[g];
    const nextGap = g + 1 < gCount ? Math.max(0.02, gTimeNat[g + 1] - baseT) : 1.0;
    const prevGap = g > 0 ? Math.max(0.02, baseT - gTimeNat[g - 1]) : 1.0;
    const isArpChord = e - s >= 2 && (features112[s * F + 80] > 0.5 || Math.abs(features112[s * F + 68]) > 0.5);
    const maxMelRub = Math.min(0.12, Math.min(nextGap, prevGap) * 0.44);
    const maxAsync = Math.min(0.075, nextGap * 0.35);
    const maxRoll = isArpChord ? Math.min(0.40, Math.max(0.14, nextGap * 0.85)) : Math.min(0.048, nextGap * 0.32);

    let hasUp = false, hasLo = false, lhCount = 0;
    for (let i = s; i < e; i++) {
      const h = features112[i * F + 76];
      if (h > 0) hasUp = true;
      else if (h < 0) { hasLo = true; lhCount++; }
    }
    const twoHands = hasUp && hasLo;
    const rhMelRef = gLocalRhMel[g];

    for (let i = s; i < e; i++) {
      const nt = notes[i];
      const off = i * T;
      const fOff = i * F;
      const h = features112[fOff + 76];
      const sky = features112[fOff + 35];
      const melSal = features112[fOff + 78];
      const melRubSec = h > 0 && !isArpChord ? clamp(pred12[off + 9] * 0.068, -maxMelRub, maxMelRub) : 0;
      const asyncSec = twoHands && !isArpChord ? clamp(pred12[off + 2] * 0.030, -maxAsync, maxAsync) : 0;
      const rollSec = e - s >= 2 ? clamp(pred12[off + 3] * 0.050, -maxRoll, maxRoll) : 0;
      const start = Math.max(0, baseT + melRubSec + asyncSec + rollSec);

      const writtenDurSec = Math.max(0.025, nt.length * localSpq);
      writtenDurArr[i] = writtenDurSec;
      const artFactor = Math.pow(2, clamp(pred12[off + 4], -2.2, 1.2));
      let dur = clamp(writtenDurSec * artFactor, 0.025, Math.max(0.06, writtenDurSec * 2.0));
      const inSlur = (nt.slurBeam?.[0] || nt.slurBeam?.[1]) && !nt.slurBeam?.[2] && !nt.notation?.[3] && !nt.notation?.[8];
      if (inSlur && nextGap < 2.0) {
        const legFloor = Math.min(writtenDurSec * 0.92, nextGap * 0.96);
        if (dur < legFloor) dur = Math.max(dur, legFloor);
      }

      let rawVel = pred12[off + 0] * 32 + 64 + gVelShift[g];
      const isAccent = (nt.notation?.[1] ?? 0) > 0 || (nt.notation?.[2] ?? 0) > 0 || (nt.dynamicShape?.[1] ?? 0) > 0.2;
      if (h < 0 && sky < 0.42 && melSal < 0.25 && !isAccent && rhMelRef >= 46 && rawVel < 78) {
        const curGap = rhMelRef - rawVel;
        const drop = lhCount >= 2 && nt.p >= 46 ? clamp((26 - curGap) * 0.55, 2.5, 9.5) : clamp((22 - curGap) * 0.40, 1.5, 5.5);
        rawVel -= drop * accFeatherScale;
      } else if (h > 0 && melSal >= 0.62 && sky >= 0.85 && rawVel >= 42 && rawVel <= 96 && accFeatherScale > 0.5) {
        rawVel += 2.0;
      }
      const vel = clamp(Math.round(rawVel), 12, 125);
      outNotes[i] = { p: nt.p, scoreTime: nt.s, s: start, d: dur, v: vel };

      if ((nt.ornamentKind ?? 0) > 0 || (nt.notation?.[0] ?? 0) > 0) {
        if (!ornamentContext) ornamentContext = {};
        ornamentContext[i] = [
          clamp(pred12[off + 11], -1.0, 1.0),
          clamp(features112[fOff + 96], 0.0, 1.0),
          clamp(features112[fOff + 99], 0.0, 1.0),
          clamp(pred12[off + 1], -1.45, 1.45),
        ];
      }
    }

    if (isArpChord && e - s >= 2) {
      const dir = features112[s * F + 68] < 0 ? -1 : 1;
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

  // True-Physics Syncopated Sustain Pedal (using v6's learned `pedal_catch_delay` ch 8!) + Una Corda CC67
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
      const harmClash = features112[s * F + 77];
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
  };
}

interface ScoreV6Cache {
  key: string;
  extracted: ExtractedOpuslinV6;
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

let cachedV6: ScoreV6Cache | null = null;

function scoreCacheKeyV6(score: ModelScore): string {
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
  return `v6|${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}

function getOrBuildScoreV6Cache(score: ModelScore, styledKey: string): ScoreV6Cache {
  const key = scoreCacheKeyV6(score);
  if (cachedV6 && cachedV6.key === key) {
    if (styledKey && cachedV6.styledKey !== styledKey) {
      cachedV6.styledKey = styledKey;
      cachedV6.styledBarCtx = null;
      cachedV6.styledMacroPlan = null;
      cachedV6.styledTempoBias = 0;
      cachedV6.styledFlowCtx.fill(null);
      cachedV6.styledMu.fill(null);
    }
    return cachedV6;
  }

  const extracted = extractOpuslinV6Features(score);
  const n = score.notes.length;
  const windows = buildOpuslinV6Windows(n);
  cachedV6 = {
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
  return cachedV6;
}

/**
 * Run OpuslinRubato v6 (WASM / ONNX Runtime) with fused Level-2+3 Phrase+Encoder,
 * 2-step dual-speed CFG-distilled Flow Head, and piece-wide noise-coupled window stitching!
 */
/**
 * Build a complete N-note `pred12` array for streaming playback after `readyNotes`
 * have been predicted: uses the finalized neural predictions for `[0, readyNotes)` and
 * Level-1 Whole-Piece Bar Macro's predicted velocity/tempo/pedal contour for the tail
 * `[readyNotes, N)` so total duration and score-following geometry are accurate from ms 1!
 */
export function buildStreamingPartialPred12(
  accum: Float32Array,
  weightSum: Float32Array,
  readyNotes: number,
  n: number,
  macroPlan: Float32Array | null,
  noteBarIdx: ArrayLike<number>,
  nBars: number,
): Float32Array {
  const out = new Float32Array(n * OPUSLIN_V6_TARGET_DIM);
  const lim = Math.min(n, readyNotes);
  for (let i = 0; i < lim; i++) {
    const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
    const off = i * OPUSLIN_V6_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V6_TARGET_DIM; c++) out[off + c] = accum[off + c] * inv;
  }
  const lastOff = Math.max(0, lim - 1) * OPUSLIN_V6_TARGET_DIM;
  const fallbackVel = lim > 0 ? out[lastOff] : 0;
  const fallbackTmp = lim > 0 ? out[lastOff + 1] : 0;
  for (let i = lim; i < n; i++) {
    const off = i * OPUSLIN_V6_TARGET_DIM;
    if (macroPlan && nBars > 0) {
      const b = Math.max(0, Math.min(nBars - 1, noteBarIdx[i]));
      const mOff = b * OPUSLIN_V6_BAR_TARGET_DIM;
      out[off + 0] = macroPlan[mOff + 0]; // bar velocity
      out[off + 1] = macroPlan[mOff + 1]; // bar log-tempo
      out[off + 5] = clamp(macroPlan[mOff + 2], 0, 1); // bar pedal hold
    } else {
      out[off + 0] = fallbackVel;
      out[off + 1] = fallbackTmp;
    }
    out[off + 8] = 0.5; // neutral pedal catch delay
  }
  return out;
}

/**
 * Commit one streaming window's clamped `[L, 12]` predictions into `committed` + `weightSum`:
 * locks `[0, start)` completely untouched for zero-drift playback, smoothly cosine-crossfades
 * ONLY inside `[start, start + ovLen)`, and writes `[start + ovLen, start + L)` directly.
 */
export function commitStreamingWindowPred12(
  committed: Float32Array,
  weightSum: Float32Array,
  winPred12: Float32Array,
  start: number,
  L: number,
  ovLen: number,
): void {
  const T = OPUSLIN_V6_TARGET_DIM;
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

export interface OpuslinV6WindowJob {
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

let sharedGraphEdgeBuf: Float32Array | null = null;
function getGraphEdgeScratch(L: number): Float32Array {
  const need = 5 * L * L;
  if (!sharedGraphEdgeBuf || sharedGraphEdgeBuf.length < need) {
    sharedGraphEdgeBuf = new Float32Array(Math.max(need, 5 * OPUSLIN_V6_WINDOW_LEN * OPUSLIN_V6_WINDOW_LEN));
  }
  return sharedGraphEdgeBuf;
}

/**
 * Evaluate a single `[start, end)` window on WASM/ONNX given precomputed piece-level
 * Level-1 Bar Macro tensors. Used by parallel helper workers for zero-COOP multi-core WASM!
 */
export async function runOpuslinV6SingleWindow(
  job: OpuslinV6WindowJob,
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

  const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV6(phraseId, start, end);
  const { cos, sin } = buildDualBand2DRoPE(score.notes, features, start, end);
  const edges = buildMusicalGraphEdgesV6(gid, features, noteBarIdx, winPhraseIdx, start, end, getGraphEdgeScratch(L));

  const zStyleTensor = float(zStyleArr, [1, OPUSLIN_V6_STYLE_DIM]);
  const zZeroTensor = useCfg ? float(new Float32Array(OPUSLIN_V6_STYLE_DIM), [1, OPUSLIN_V6_STYLE_DIM]) : null;
  const cfgTensor = float([effCfg], [1]);
  const rcTensor = float(cos, [1, 1, L, 16]);
  const rsTensor = float(sin, [1, 1, L, 16]);
  const geTensor = float(edges, [1, 5, L, L]);
  const featTensor = float(
    features.subarray(start * OPUSLIN_V6_FEATURE_DIM, end * OPUSLIN_V6_FEATURE_DIM),
    [1, L, OPUSLIN_V6_FEATURE_DIM],
  );
  const pwTensor = float(phrasePoolW, [1, nPhrases, L]);
  const wpTensor = ints(Array.from(winPhraseIdx), [1, L]);

  const outPred = new Float32Array(L * OPUSLIN_V6_TARGET_DIM);
  try {
    const nmArr = gatherWindowNoteMacroV6(activeBarCtx, activeMacroPlan, noteBarIdx, barFirstOcc, start, end, nBars);
    const nmTensor = float(nmArr, [1, L, OPUSLIN_V6_MACRO_COND_DIM]);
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
      const nmU = gatherWindowNoteMacroV6(uncondBarCtx, uncondMacroPlan, noteBarIdx, barFirstOcc, start, end, nBars);
      const nmUTensor = float(nmU, [1, L, OPUSLIN_V6_MACRO_COND_DIM]);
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
      const priorCfg = Math.min(1.0 + 0.50 * (effCfg - 1.0), 1.45);
      muFinal = new Float32Array(muCond.length);
      for (let i = 0; i < muCond.length; i++) muFinal[i] = muU[i] + priorCfg * (muCond[i] - muU[i]);
    }
    onStep?.();

    const x = x0Slice.slice();
    const fctxTensor = float(flowCtxArr, [1, L, OPUSLIN_V6_ENC_DIM]);
    try {
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V6_TARGET_DIM]);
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

    for (let i = 0; i < L; i++) {
      const off = i * OPUSLIN_V6_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V6_TARGET_DIM; c++) {
        let val = muFinal[off + c] + x[off + c] / RESIDUAL_SCALE_V6[c];
        if (c === 5 || c === 6 || c === 10) val = clamp(val, 0, 1);
        else if (c === 7) val = clamp(val, 0, 0.85);
        else if (c === 8) val = clamp(val, 0.03, 1.0);
        else if (c === 9) val = clamp(val, -3.0, 3.0);
        else if (c === 11) val = clamp(val, -1.0, 1.0);
        outPred[off + c] = val;
      }
    }
    return outPred;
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

export async function opuslinPerformerV6(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  options: OpuslinV6Options = {},
): Promise<Performance & { _pred12?: Float32Array; _writtenDurArr?: Float64Array }> {
  const n = score.notes.length;
  if (!n) return { notes: [], pedals: [] };

  const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V6_NUM_STYLES - 1);
  const zStyleArr = getStyleLatentV6(styleId, options.zStyle);
  const isStyled = styleId !== 0 || Boolean(options.zStyle);
  const effCfg = isStyled ? clamp(options.cfgScale ?? 1.55, 1.0, 2.5) : 1.0;
  const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
  const steps: 2 | 4 = (options.steps ?? 2) >= 4 ? 4 : 2;
  const temp = options.temperature ?? 0.78;
  const ts = getV4DistillGrid(steps);

  const styledKey = isStyled ? (options.zStyle ? Array.from(options.zStyle.slice(0, 6)).join(',') : String(styleId)) : '';
  const cache = getOrBuildScoreV6Cache(score, styledKey);
  const { features, barFeatures, noteBarIdx, barFirstOcc, phraseId, nBars, gid, spans } = cache.extracted;
  const { windows } = cache;

  const totalWork = 1 + windows.length * (1 + steps);
  let doneWork = 0;

  const zStyleTensor = float(zStyleArr, [1, OPUSLIN_V6_STYLE_DIM]);
  const zZeroTensor = useCfg ? float(new Float32Array(OPUSLIN_V6_STYLE_DIM), [1, OPUSLIN_V6_STYLE_DIM]) : null;
  const cfgTensor = float([effCfg], [1]);

  // Piece-wide noise-coupled Gaussian field `[N, 12]` for zero-seam overlapping windows!
  const x0Piece = new Float32Array(n * OPUSLIN_V6_TARGET_DIM);
  for (let i = 0; i < x0Piece.length; i++) x0Piece[i] = normal() * temp;

  const accum = new Float32Array(n * OPUSLIN_V6_TARGET_DIM);
  const weightSum = new Float32Array(n);
  let activeTempoBias = 0.0;

  try {
    // 1. Level-1 Whole-Piece Bar Macro
    const needActiveMacro = isStyled ? !cache.styledBarCtx : !cache.uncondBarCtx;
    const needUncondMacro = useCfg && !cache.uncondBarCtx;
    if (needActiveMacro || needUncondMacro) {
      const bfTensor = float(barFeatures, [1, nBars, OPUSLIN_V6_BAR_FEATURE_DIM]);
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

    // 2. Overlapping Progressive Windows (`[0, 512]`, `[256, 1280]`, `[1024, 2048]`, ...)
    // If multi-core helper ports are attached (zero-COOP multi-worker WASM pool!),
    // Primary runs Window 0 immediately for fastest time-to-play while helpers initialize
    // and crunch Windows 1..N in parallel across extra CPU cores!
    const isStreaming = Boolean(options.onPartial && windows.length > 1);
    const hasCachedWindows = isStyled ? Boolean(cache.styledFlowCtx[1]) : Boolean(cache.uncondFlowCtx[1]);
    const helperPorts =
      !hasCachedWindows && windows.length >= 3 && options.helperPorts?.length ? options.helperPorts : [];

    const completedWins = new Map<number, Float32Array>();
    let committedCount = 0;

    const drainCommitted = () => {
      while (completedWins.has(committedCount)) {
        const wIdx = committedCount;
        const winPred12 = completedWins.get(wIdx)!;
        completedWins.delete(wIdx);
        const [start, end] = windows[wIdx];
        const L = end - start;
        if (isStreaming) {
          const ovLen = wIdx > 0 ? Math.min(L, windows[wIdx - 1][1] - start) : 0;
          commitStreamingWindowPred12(accum, weightSum, winPred12, start, L, ovLen);
          if (wIdx < windows.length - 1 && options.onPartial) {
            const partialPred = buildStreamingPartialPred12(accum, weightSum, end, n, activeMacroPlan, noteBarIdx, nBars);
            const { performance: pPerf, writtenDurArr: pDur } = decodeOpuslinV6Performance(
              score, partialPred, spans, features, activeTempoBias, barFeatures, nBars, styleId,
            );
            const safePrefixNotes = wIdx === 0 ? end : start;
            options.onPartial(Object.assign(pPerf, { _pred12: partialPred, _writtenDurArr: pDur }), wIdx + 1, windows.length, safePrefixNotes);
          }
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
            const src = i * OPUSLIN_V6_TARGET_DIM;
            const dst = gIdx * OPUSLIN_V6_TARGET_DIM;
            for (let c = 0; c < OPUSLIN_V6_TARGET_DIM; c++) {
              accum[dst + c] += w * winPred12[src + c];
            }
          }
        }
        committedCount++;
      }
    };

    const runPrimaryWindow = async (wIdx: number): Promise<Float32Array> => {
      const [start, end] = windows[wIdx];
      const L = end - start;
      const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV6(phraseId, start, end);
      const { cos, sin } = buildDualBand2DRoPE(score.notes, features, start, end);
      const edges = buildMusicalGraphEdgesV6(gid, features, noteBarIdx, winPhraseIdx, start, end, getGraphEdgeScratch(L));

      const rcTensor = float(cos, [1, 1, L, 16]);
      const rsTensor = float(sin, [1, 1, L, 16]);
      const geTensor = float(edges, [1, 5, L, L]);

      let flowCtxArr: Float32Array;
      let muCond: Float32Array;

      const needActiveEnc = isStyled
        ? !(cache.styledFlowCtx[wIdx] && cache.styledMu[wIdx])
        : !(cache.uncondFlowCtx[wIdx] && cache.uncondMu[wIdx]);
      const needUncondEnc = useCfg && !cache.uncondMu[wIdx];

      if (needActiveEnc || needUncondEnc) {
        const featTensor = float(
          features.subarray(start * OPUSLIN_V6_FEATURE_DIM, end * OPUSLIN_V6_FEATURE_DIM),
          [1, L, OPUSLIN_V6_FEATURE_DIM],
        );
        const pwTensor = float(phrasePoolW, [1, nPhrases, L]);
        const wpTensor = ints(Array.from(winPhraseIdx), [1, L]);

        if (needActiveEnc) {
          const nmArr = gatherWindowNoteMacroV6(activeBarCtx, activeMacroPlan, noteBarIdx, barFirstOcc, start, end, nBars);
          const nmTensor = float(nmArr, [1, L, OPUSLIN_V6_MACRO_COND_DIM]);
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
          const nmU = gatherWindowNoteMacroV6(cache.uncondBarCtx!, cache.uncondMacroPlan!, noteBarIdx, barFirstOcc, start, end, nBars);
          const nmUTensor = float(nmU, [1, L, OPUSLIN_V6_MACRO_COND_DIM]);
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
        const priorCfg = Math.min(1.0 + 0.50 * (effCfg - 1.0), 1.45);
        muFinal = new Float32Array(muCond.length);
        for (let i = 0; i < muCond.length; i++) muFinal[i] = muU[i] + priorCfg * (muCond[i] - muU[i]);
      }

      doneWork++;
      progress(doneWork, totalWork);

      const x = x0Piece.subarray(start * OPUSLIN_V6_TARGET_DIM, end * OPUSLIN_V6_TARGET_DIM).slice();
      const fctxTensor = float(flowCtxArr, [1, L, OPUSLIN_V6_ENC_DIM]);

      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V6_TARGET_DIM]);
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

      const winPred12 = new Float32Array(L * OPUSLIN_V6_TARGET_DIM);
      for (let i = 0; i < L; i++) {
        const off = i * OPUSLIN_V6_TARGET_DIM;
        for (let c = 0; c < OPUSLIN_V6_TARGET_DIM; c++) {
          let val = muFinal[off + c] + x[off + c] / RESIDUAL_SCALE_V6[c];
          if (c === 5 || c === 6 || c === 10) val = clamp(val, 0, 1);
          else if (c === 7) val = clamp(val, 0, 0.85);
          else if (c === 8) val = clamp(val, 0.03, 1.0);
          else if (c === 9) val = clamp(val, -3.0, 3.0);
          else if (c === 11) val = clamp(val, -1.0, 1.0);
          winPred12[off + c] = val;
        }
      }
      return winPred12;
    };

    if (!helperPorts.length) {
      for (let wIdx = 0; wIdx < windows.length; wIdx++) {
        completedWins.set(wIdx, await runPrimaryWindow(wIdx));
        drainCommitted();
      }
    } else {
      // Front-Back Work-Stealing Deque:
      // - Primary (already warm!) pulls sequentially from the FRONT (`0, 1, 2, ...`) so streaming
      //   frontiers W0 -> W1 -> W2 land with ZERO head-of-line stall while helpers spin up!
      // - Helper workers pull from the BACK (`N-1, N-2, ...`) in parallel and meet Primary in the middle!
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
            const x0Slice = x0Piece.subarray(start * OPUSLIN_V6_TARGET_DIM, end * OPUSLIN_V6_TARGET_DIM).slice();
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
          // Pre-assign a tail window right inside `setup` so each helper begins crunching
          // from the back of the piece immediately without stalling Window 0/1 streaming!
          const initW = takeBack();
          if (initW !== null) {
            activeWin = initW;
            const [s0, e0] = windows[initW];
            const x0Init = x0Piece.subarray(s0 * OPUSLIN_V6_TARGET_DIM, e0 * OPUSLIN_V6_TARGET_DIM).slice();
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
      // Primary immediately runs Window 0 -> streams first playable take -> continues front-to-back!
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
      // Drain any windows returned to retryQueue if a helper failed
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
      const off = i * OPUSLIN_V6_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V6_TARGET_DIM; c++) accum[off + c] *= inv;
    }
  }

  const { performance, writtenDurArr } = decodeOpuslinV6Performance(
    score, accum, spans, features, activeTempoBias, barFeatures, nBars, styleId,
  );
  return Object.assign(performance, { _pred12: accum, _writtenDurArr: writtenDurArr });
}
