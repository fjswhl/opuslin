/**
 * OpuslinRubato v9 — True 4-Voice Polyphonic + Whole-Piece Architectural Form-Graph Looped Transformer
 * + 8-Edge Cross-Step Gated Flow + Joint Phrase-Conditioned OrnamentNetV9.
 *
 * Major Musical & Architectural Upgrades over `opuslinPerformerV8.ts`:
 *   1. **144-dim Polyphonic Note Features (`OPUSLIN_V9_FEATURE_DIM = 144`)**:
 *      Deterministic O(N) 4-stream contrapuntal voice tracker (`Soprano/Alto/Tenor/Bass`) with rolling
 *      cantabile salience, contrapuntal voice entry, exact same-stream intervals & IOIs, stepwise
 *      legato continuity, active voice overlap, harmonic tension delta, and ornament host span.
 *   2. **96-dim Whole-Piece Architectural Form Features (`OPUSLIN_V9_BAR_FEATURE_DIM = 96`)**:
 *      Full-piece 4-bar Self-Similarity Matrix + transposed Sonata recapitulation detection +
 *      checkerboard section boundary novelty -> feeds both 16 new bar features AND the 2-edge
 *      Whole-Piece Bar Form Graph (`theme_recurrence_link` + `same_section_link`) inside Macro!
 *   3. **8-Edge Polyphonic Musical Graph (`OPUSLIN_V9_NUM_EDGES = 8`)**:
 *      Upgrades v8's 6 edges with `true_voice_stream (S/A/T/B)`, `contrapuntal_dialogue`, and
 *      `ornament_phrase_link`.
 *   4. **True 4-Voice Independent Timeline Decoding**:
 *      Every tracked voice stream (`Soprano/Alto/Tenor/Bass`, LH or RH) receives its own `voice_rubato`
 *      and `voice_async` bounded strictly by its OWN voice stream's IOI, plus emits the full 16-value
 *      joint Phrase+Macro+Polyphonic `OrnamentContextTuple` for `OpuslinOrnamentNetV9`!
 */

import { calibrateConcertTempo } from './tempoCalibrator';
import {
  buildOpuslinV7Windows,
  buildStreamingPartialPred12V7,
  buildWindowPhraseInputsV7,
  commitStreamingWindowPred12V7,
  extractOpuslinV7Features,
  finalizeOpuslinV7Pedals,
  gatherWindowNoteMacroV7,
  OPUSLIN_V7_BAR_FEATURE_DIM,
  OPUSLIN_V7_BAR_TARGET_DIM,
  OPUSLIN_V7_ENC_DIM,
  OPUSLIN_V7_FEATURE_DIM,
  OPUSLIN_V7_MACRO_COND_DIM,
  OPUSLIN_V7_MACRO_DIM,
  OPUSLIN_V7_MACRO_RAW_DIM,
  OPUSLIN_V7_MAX_BARS,
  OPUSLIN_V7_MAX_WIN_PHRASES,
  OPUSLIN_V7_NUM_STYLES,
  OPUSLIN_V7_PHRASE_COND_DIM,
  OPUSLIN_V7_PHRASE_DIM,
  OPUSLIN_V7_PHRASE_TARGET_DIM,
  OPUSLIN_V7_STYLE_DIM,
  OPUSLIN_V7_TARGET_DIM,
  OPUSLIN_V7_WINDOW_LEN,
  type OpuslinV7RawResult,
  type StreamingTempoAnchor,
} from './opuslinPerformerV7';
import { float, ints, values, type Run, type Tensor } from './runtime';
import type {
  ModelScore,
  OrnamentContextTuple,
  Pedal,
  Performance,
  Progress,
  TempoAnchor,
} from './types';

export const OPUSLIN_V9_FEATURE_DIM = 144;
export const OPUSLIN_V9_BAR_FEATURE_DIM = 96;
export const OPUSLIN_V9_TARGET_DIM = OPUSLIN_V7_TARGET_DIM; // 12
export const OPUSLIN_V9_BAR_TARGET_DIM = OPUSLIN_V7_BAR_TARGET_DIM; // 10
export const OPUSLIN_V9_PHRASE_TARGET_DIM = OPUSLIN_V7_PHRASE_TARGET_DIM; // 6
export const OPUSLIN_V9_STYLE_DIM = OPUSLIN_V7_STYLE_DIM; // 32
export const OPUSLIN_V9_NUM_STYLES = OPUSLIN_V7_NUM_STYLES; // 16
export const OPUSLIN_V9_NUM_EDGES = 8;
export const OPUSLIN_V9_NUM_BAR_EDGES = 2;
export const OPUSLIN_V9_WINDOW_LEN = OPUSLIN_V7_WINDOW_LEN; // 1024
export const OPUSLIN_V9_MAX_BARS = OPUSLIN_V7_MAX_BARS; // 1024
export const OPUSLIN_V9_MAX_WIN_PHRASES = OPUSLIN_V7_MAX_WIN_PHRASES; // 64
export const OPUSLIN_V9_MACRO_DIM = OPUSLIN_V7_MACRO_DIM; // 256
export const OPUSLIN_V9_MACRO_RAW_DIM = OPUSLIN_V7_MACRO_RAW_DIM; // 266
export const OPUSLIN_V9_MACRO_COND_DIM = OPUSLIN_V7_MACRO_COND_DIM; // 304
export const OPUSLIN_V9_PHRASE_DIM = OPUSLIN_V7_PHRASE_DIM; // 256
export const OPUSLIN_V9_PHRASE_COND_DIM = OPUSLIN_V7_PHRASE_COND_DIM; // 288
export const OPUSLIN_V9_ENC_DIM = OPUSLIN_V7_ENC_DIM; // 384
export const OPUSLIN_V9_CRITIC_IN_DIM = OPUSLIN_V9_FEATURE_DIM + OPUSLIN_V9_TARGET_DIM + 20; // 176

export type OpuslinV9RawResult = OpuslinV7RawResult;

export {
  buildOpuslinV7Windows as buildOpuslinV9Windows,
  buildStreamingPartialPred12V7 as buildStreamingPartialPred12V9,
  buildWindowPhraseInputsV7 as buildWindowPhraseInputsV9,
  commitStreamingWindowPred12V7 as commitStreamingWindowPred12V9,
  finalizeOpuslinV7Pedals as finalizeOpuslinV9Pedals,
  type StreamingTempoAnchor,
};

const RESIDUAL_SCALE_V9 = [2.2, 3.6, 2.0, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.0, 2.8, 2.4] as const;

const OPUSLIN_V9_TS4 = [
  0.0, 0.037187417443933266, 0.13238720610040242, 0.3760986650609635, 1.0,
] as const;
const OPUSLIN_V9_TS2 = [0.0, 0.13238720610040242, 1.0] as const;
export const OPUSLIN_V9_DEFAULT_TEMP = 0.38;

// 16 disentangled 32-D style prototypes exported verbatim from `style_protos_v9.json`.
const STYLE_PROTOS_V9: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [
    0.35, 1.45, 1.35, -0.25, 0.95, 0.55, 0.65, 0.9, -0.00649, 0.00892, 0.16193, -0.02813, -0.05692,
    0.0304, 0.04006, 0.05964, 0.03638, 0.12523, -0.06304, 0.03294, 0.00159, 0.07274, -0.05922,
    -0.00419, 0.0743, -0.05442, -0.06163, -0.09101, 0.03335, 0.03297, -0.04373, -0.05193,
  ],
  [
    1.15, 1.4, 0.7, 0.75, 0.3, -0.25, 0.2, 0.75, -0.11217, 0.04771, 0.15383, 0.13702, -0.04555,
    0.06767, 0.05351, 0.11054, -0.14319, 0.06147, -0.02763, 0.0359, 0.02711, 0.0514, -0.12788,
    -0.04642, 0.06163, 0.03157, -0.07406, -0.0861, 0.02469, 0.09316, -0.01626, -0.10988,
  ],
  [
    0.1, -0.45, -0.65, 0.3, -0.85, -1.35, -1.45, -0.65, -0.16776, 0.07666, 0.13349, 0.10855,
    -0.07903, 0.06865, -0.00757, 0.06659, -0.24565, 0.04873, 0.00613, -0.00859, 0.01067, 0.01439,
    -0.2094, 0.01872, 0.12267, 0.07159, -0.00716, -0.07561, 0.00421, 0.06546, 0.03671, 0.00313,
  ],
  [
    0.65, 1.15, 0.55, 1.35, 0.2, 0.15, 0.4, 0.65, -0.14887, -0.05708, 0.1545, 0.08343, -0.05397,
    0.06541, -0.0347, 0.06661, 0.0695, 0.05951, -0.06684, 0.04167, 0.02951, 0.06191, -0.00702,
    -0.00845, 0.04895, -0.04833, -0.05468, -0.08678, 0.02034, 0.02287, 0.0073, -0.13116,
  ],
  [
    0.9, 1.05, 0.85, -1.15, 0.4, 0.75, 0.75, 0.35, -0.27453, -0.11859, 0.16798, 0.12095, -0.05257,
    0.06509, 0.11146, 0.08096, 0.05469, 0.10545, -0.10977, 0.04031, 0.05463, 0.0664, -0.16423,
    -0.02965, 0.105, -0.0004, -0.01485, -0.10767, 0.09115, 0.03474, -0.02652, -0.15085,
  ],
  [
    -0.2, 0.45, 0.95, -0.2, 1.35, 0.95, 0.45, 1.25, 0.00584, -0.06306, 0.16605, 0.0423, 0.04291,
    0.12009, 0.09976, 0.04638, 0.37399, 0.07744, -0.11059, 0.02504, -0.01492, 0.14174, 0.0509,
    -0.0641, 0.0405, -0.07291, -0.14124, 0.0144, 0.07053, -0.00889, -0.01555, -0.06985,
  ],
  [
    0.25, -0.1, -1.25, 0.55, -0.95, -0.55, -0.5, 0.15, -0.18431, 0.03123, 0.17096, 0.11907,
    -0.04494, 0.07671, 0.0239, 0.07537, -0.0116, 0.09488, -0.03103, 0.02232, -0.01628, 0.03234,
    -0.19755, -0.01997, 0.11907, 0.02566, -0.01497, -0.08209, 0.05091, 0.0357, 0.00797, -0.1022,
  ],
  [
    0.15, 0.2, 0.55, -0.15, 0.75, 0.85, 0.55, 0.55, -0.14147, -0.06382, 0.16174, 0.08755, -0.08224,
    0.11307, 0.09123, 0.11807, 0.11904, 0.07263, -0.08723, 0.02713, 0.03322, -0.00636, -0.14006,
    -0.00266, 0.08778, -0.06402, -0.07394, -0.09585, 0.07246, 0.01971, -0.01334, -0.12421,
  ],
  [
    0.3, 0.55, 1.1, -0.95, 1.1, 1.25, 0.8, 0.6, -0.10364, -0.19337, 0.18025, 0.07977, -0.04604,
    0.10947, 0.12065, 0.07014, 0.16974, 0.15105, -0.11126, 0.05296, 0.03367, 0.06688, -0.0931,
    -0.01576, 0.05719, -0.05572, -0.01563, -0.10842, 0.05357, 0.01607, 0.01739, -0.251,
  ],
  [
    0.85, 1.1, 0.6, -0.55, 0.25, 0.65, 0.65, -0.15, -0.10883, -0.07762, 0.04747, 0.08355, -0.00944,
    0.04901, 0.13282, 0.07716, 0.17809, 0.08892, -0.09051, 0.04408, 0.0189, 0.04914, -0.08116,
    0.07659, 0.05331, -0.06274, -0.0811, -0.12139, 0.0489, 0.01475, -0.01667, -0.16773,
  ],
  [
    -0.35, -0.55, -0.55, 0.15, -0.45, -0.45, -0.85, 0.25, -0.16362, 0.01174, 0.14848, 0.13422,
    -0.0864, 0.07561, 0.0298, 0.10107, 0.04626, 0.09592, -0.06055, 0.02995, 0.03928, 0.03311,
    -0.17719, -0.03118, 0.13073, 0.05982, -0.04785, -0.12523, 0.02738, 0.05877, 0.00777, -0.10126,
  ],
  [
    -0.15, -0.2, -0.25, 0.65, -0.4, -1.05, -0.95, -0.35, -0.19358, 0.09925, 0.10739, 0.16035,
    -0.08056, 0.03324, -0.03918, 0.10415, -0.26618, 0.0899, -0.04533, -0.0223, 0.02177, 0.00948,
    -0.17424, -0.06381, 0.12893, 0.11259, -0.07659, -0.06501, 0.02773, 0.06859, 0.0215, -0.02459,
  ],
  [
    -1.35, -0.15, 0.85, -0.25, 0.9, 0.7, 1.35, 0.45, -0.04839, -0.20802, 0.15352, 0.03586, -0.04077,
    0.09707, 0.05785, 0.06775, 0.32113, 0.09389, -0.05782, 0.12828, 0.03195, 0.13132, 0.00656,
    -0.05237, -0.04304, -0.12774, -0.08871, -0.10099, 0.08802, -0.01628, -0.07238, -0.19341,
  ],
  [
    -0.85, 0.15, 0.3, 0.1, 0.35, -0.25, -0.35, 0.8, -0.12958, -0.05402, 0.16137, 0.13694, -0.08302,
    0.06944, 0.00156, 0.10115, -0.05544, 0.10686, -0.04586, 0.04228, 0.0279, 0.08707, -0.12186,
    -0.07273, 0.04977, 0.03285, -0.12576, -0.09254, 0.06475, 0.04498, -0.0299, -0.09565,
  ],
  [
    -0.1, 0.15, -0.55, 0.0, 0.45, 0.65, 0.55, 1.3, 0.23013, 0.05702, -0.05528, -0.10225, 0.00756,
    -0.05625, 0.05961, -0.12382, 0.12007, -0.08661, -0.06215, 0.01926, -0.04384, 0.179, 0.20253,
    0.04277, -0.12963, 0.02965, -0.11113, 0.03464, 0.16681, 0.0321, 0.01396, 0.01514,
  ],
];

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

function inferEraV9(composer: string): number {
  const s = (composer || '').toLowerCase();
  if (/bach|scarlatti|handel|haendel|rameau|couperin|vivaldi|telemann|巴赫|斯卡拉蒂|亨德尔/.test(s))
    return 0;
  if (/mozart|haydn|beethoven|clementi|kuhlau|莫扎特|海顿|贝多芬/.test(s)) return 1;
  if (
    /debussy|ravel|satie|scriabin|prokofiev|bartok|rachmanin|德彪西|拉威尔|萨蒂|斯克里亚宾/.test(s)
  )
    return 3;
  if (
    /chopin|liszt|schumann|schubert|brahms|mendelssohn|tchaikovsky|grieg|肖邦|李斯特|舒曼|舒伯特|勃拉姆斯/.test(
      s,
    )
  )
    return 2;
  return -1;
}

export function getStyleLatentV9(styleId: number, customZ?: Float32Array): Float32Array {
  if (customZ && customZ.length === OPUSLIN_V9_STYLE_DIM) return customZ;
  const sid = clamp(Math.round(styleId), 0, OPUSLIN_V9_NUM_STYLES - 1);
  return Float32Array.from(STYLE_PROTOS_V9[sid]);
}

const VOICE_PRIOR_PITCH = [75.0, 65.0, 55.0, 42.0] as const;
const COMBOS_2: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];
const COMBOS_3: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [0, 1, 3],
  [0, 2, 3],
  [1, 2, 3],
];
const COMBOS_4: readonly (readonly [number, number, number, number])[] = [[0, 1, 2, 3]];

/**
 * Exact 1:1 mirror of `track_polyphonic_voices_v9` in `features_v9.py`.
 */
export function trackPolyphonicVoicesV9(
  pitch: Float32Array,
  quarter: Float64Array,
  durQ: Float32Array,
  spans: Array<[number, number]>,
  f128: Float32Array,
): {
  streamId: Uint8Array;
  cantabile: Float32Array;
  isEntry: Float32Array;
  prevDp: Float32Array;
  nextDp: Float32Array;
  prevIoiLog: Float32Array;
  nextIoiLog: Float32Array;
  stepwiseSlur: Float32Array;
  overlapCnt: Float32Array;
} {
  const n = pitch.length;
  const streamId = new Uint8Array(n);
  const cantabile = new Float32Array(n);
  const isEntry = new Float32Array(n);
  const prevDp = new Float32Array(n);
  const nextDp = new Float32Array(n);
  const prevIoiLog = new Float32Array(n);
  const nextIoiLog = new Float32Array(n);
  const stepwiseSlur = new Float32Array(n);
  const overlapCnt = new Float32Array(n);

  if (n === 0 || spans.length === 0) {
    return {
      streamId,
      cantabile,
      isEntry,
      prevDp,
      nextDp,
      prevIoiLog,
      nextIoiLog,
      stepwiseSlur,
      overlapCnt,
    };
  }

  const F7 = OPUSLIN_V7_FEATURE_DIM;
  const lastP = new Float32Array(VOICE_PRIOR_PITCH);
  const lastQ = new Float64Array([-100, -100, -100, -100]);
  const lastEndQ = new Float64Array([-100, -100, -100, -100]);
  const recentStep = new Float32Array(4);
  const recentMove = new Float32Array(4);

  for (let g = 0; g < spans.length; g++) {
    const [s, e] = spans[g];
    const qg = quarter[s];
    const k = e - s;
    const idxs: number[] = new Array(k);
    for (let j = 0; j < k; j++) idxs[j] = s + j;
    idxs.sort((a, b) => {
      const dp = pitch[b] - pitch[a];
      if (dp !== 0) return dp;
      return f128[b * F7 + 76] - f128[a * F7 + 76];
    });

    const held = [
      lastEndQ[0] > qg + 0.04,
      lastEndQ[1] > qg + 0.04,
      lastEndQ[2] > qg + 0.04,
      lastEndQ[3] > qg + 0.04,
    ];
    const assigned = new Int32Array(k);

    if (k === 1) {
      const idx0 = idxs[0];
      const pi = pitch[idx0];
      const hi = f128[idx0 * F7 + 76];
      const sky0 = f128[idx0 * F7 + 35];
      const mel0 = f128[idx0 * F7 + 78];
      let bestV = 0;
      let bestC = 1e9;
      for (let v = 0; v < 4; v++) {
        const dt = qg - lastQ[v];
        let c = 0;
        if (dt > 0.0 && dt <= 6.0) {
          c += Math.abs(pi - lastP[v]) / 7.5 + 0.12 * Math.min(dt, 4.0);
        } else {
          c += Math.abs(pi - VOICE_PRIOR_PITCH[v]) / 9.0 + 0.85;
        }
        if (held[v]) c += 1.35;
        if (v === 0 && (sky0 >= 0.85 || mel0 >= 0.55)) c -= 0.45;
        if (v === 3 && hi < 0.0 && pi < 56.0) c -= 0.45;
        if ((v === 0 || v === 1) && hi < 0.0) c += 0.55;
        if ((v === 2 || v === 3) && hi > 0.0) c += 0.55;
        if (c < bestC) {
          bestC = c;
          bestV = v;
        }
      }
      assigned[0] = bestV;
    } else if (k <= 4) {
      const combos: readonly (readonly number[])[] =
        k === 2 ? COMBOS_2 : k === 3 ? COMBOS_3 : COMBOS_4;
      let bestC = 1e9;
      let bestTup = combos[0];
      for (let ci = 0; ci < combos.length; ci++) {
        const tup = combos[ci];
        let cTot = 0;
        for (let j = 0; j < k; j++) {
          const v = tup[j];
          const idxJ = idxs[j];
          const pi = pitch[idxJ];
          const hi = f128[idxJ * F7 + 76];
          const dt = qg - lastQ[v];
          if (dt > 0.0 && dt <= 6.0) {
            cTot += Math.abs(pi - lastP[v]) / 7.5;
          } else {
            cTot += Math.abs(pi - VOICE_PRIOR_PITCH[v]) / 9.0 + 0.7;
          }
          if (held[v]) cTot += 1.25;
          if (v === 0 && f128[idxJ * F7 + 35] >= 0.85) cTot -= 0.35;
          if (v === 3 && hi < 0.0 && pi < 56.0) cTot -= 0.35;
          if ((v === 0 || v === 1) && hi < 0.0) cTot += 0.45;
          if ((v === 2 || v === 3) && hi > 0.0) cTot += 0.45;
        }
        if (cTot < bestC) {
          bestC = cTot;
          bestTup = tup;
        }
      }
      for (let j = 0; j < k; j++) assigned[j] = bestTup[j];
    } else {
      for (let j = 0; j < k; j++) {
        const idxJ = idxs[j];
        const hi = f128[idxJ * F7 + 76];
        if (j === 0) assigned[j] = 0;
        else if (j === k - 1) assigned[j] = 3;
        else assigned[j] = hi > 0.0 || (hi === 0.0 && j < k >> 1) ? 1 : 2;
      }
    }

    let usedMask = 0;
    for (let j = 0; j < k; j++) usedMask |= 1 << assigned[j];
    let anyOtherRecent = 0;
    for (let v = 0; v < 4; v++) if (qg - lastQ[v] <= 3.0) anyOtherRecent++;

    for (let j = 0; j < k; j++) {
      const idxJ = idxs[j];
      const v = assigned[j];
      streamId[idxJ] = v;
      const pi = pitch[idxJ];
      const di = durQ[idxJ];
      const dtV = qg - lastQ[v];
      if (lastQ[v] > -50.0) {
        const dp = pi - lastP[v];
        prevDp[idxJ] = clamp(dp / 12.0, -2.0, 2.0);
        prevIoiLog[idxJ] = Math.log1p(Math.min(16.0, Math.max(0.0, dtV))) / 2.8;
        if (dtV >= 1.25 && anyOtherRecent >= 1) isEntry[idxJ] = 1.0;
        const absDp = Math.abs(dp);
        const stepBonus = absDp >= 1.0 && absDp <= 7.0 ? 1.0 : absDp > 7.0 ? 0.35 : 0.0;
        const moveBonus = absDp >= 0.5 ? 1.0 : 0.0;
        recentStep[v] = 0.62 * recentStep[v] + 0.38 * stepBonus;
        recentMove[v] = 0.6 * recentMove[v] + 0.4 * moveBonus;
      } else {
        prevIoiLog[idxJ] = Math.log1p(Math.min(16.0, di)) / 2.8;
        if (g > 0 && anyOtherRecent >= 1) isEntry[idxJ] = 1.0;
        recentStep[v] = 0.5;
        recentMove[v] = 0.5;
      }

      let otherCnt = 0;
      for (let ov = 0; ov < 4; ov++) {
        if (ov === v) continue;
        if (held[ov] || (usedMask & (1 << ov)) !== 0) otherCnt++;
      }
      overlapCnt[idxJ] = otherCnt / 3.0;

      const skyJ = f128[idxJ * F7 + 35];
      const melJ = f128[idxJ * F7 + 78];
      const inJ = f128[idxJ * F7 + 106];
      let baseSal =
        0.35 * recentStep[v] +
        0.25 * recentMove[v] +
        0.28 * Math.max(melJ, inJ) +
        0.16 * isEntry[idxJ] +
        (v === 0 && skyJ >= 0.85 ? 0.14 : 0.0) +
        ((v === 1 || v === 2) && inJ >= 0.4 ? 0.12 : 0.0);
      if (recentMove[v] < 0.2 && isEntry[idxJ] < 0.5) baseSal *= 0.45;
      cantabile[idxJ] = clamp(baseSal, 0.0, 1.0);
    }

    for (let v = 0; v < 4; v++) {
      let firstIdx = -1;
      let lastIdx = -1;
      let maxEnd = -1e9;
      for (let j = 0; j < k; j++) {
        if (assigned[j] === v) {
          const idxM = idxs[j];
          if (firstIdx < 0) firstIdx = idxM;
          lastIdx = idxM;
          const endQ = quarter[idxM] + durQ[idxM];
          if (endQ > maxEnd) maxEnd = endQ;
        }
      }
      if (firstIdx < 0) continue;
      const repIdx = v <= 1 ? firstIdx : lastIdx;
      lastP[v] = pitch[repIdx];
      lastQ[v] = qg;
      lastEndQ[v] = maxEnd;
    }
  }

  // Backward pass: same-stream next pitch diff, next IOI, and stepwise legato continuity
  const nextP = new Float32Array([-1, -1, -1, -1]);
  const nextQ = new Float64Array([-1, -1, -1, -1]);
  for (let g = spans.length - 1; g >= 0; g--) {
    const [s, e] = spans[g];
    const qg = quarter[s];
    const seenV: number[][] = [[], [], [], []];
    for (let idxJ = s; idxJ < e; idxJ++) {
      const v = streamId[idxJ];
      seenV[v].push(idxJ);
      const pi = pitch[idxJ];
      const di = durQ[idxJ];
      if (nextQ[v] >= 0.0) {
        const ioiN = Math.max(0.0, nextQ[v] - qg);
        const dpN = nextP[v] - pi;
        nextDp[idxJ] = clamp(dpN / 12.0, -2.0, 2.0);
        nextIoiLog[idxJ] = Math.log1p(Math.min(16.0, ioiN)) / 2.8;
        const prevStep = Math.abs(prevDp[idxJ] * 12.0);
        const absDn = Math.abs(dpN);
        const isStep = (absDn >= 0.5 && absDn <= 2.5) || (prevStep >= 0.5 && prevStep <= 2.5);
        const legHold = ioiN > 0.02 && di >= 0.72 * ioiN && ioiN <= 2.5;
        const isStacc = f128[idxJ * F7 + 55] >= 0.5;
        if (isStep && legHold && !isStacc) stepwiseSlur[idxJ] = 1.0;
        else if (absDn >= 0.5 && absDn <= 4.5 && legHold && !isStacc) stepwiseSlur[idxJ] = 0.55;
      } else {
        nextIoiLog[idxJ] = Math.log1p(Math.min(16.0, di)) / 2.8;
      }
    }
    for (let v = 0; v < 4; v++) {
      const vNotes = seenV[v];
      if (!vNotes.length) continue;
      vNotes.sort((a, b) => pitch[b] - pitch[a]);
      const repIdx = v <= 1 ? vNotes[0] : vNotes[vNotes.length - 1];
      nextP[v] = pitch[repIdx];
      nextQ[v] = qg;
    }
  }

  return {
    streamId,
    cantabile,
    isEntry,
    prevDp,
    nextDp,
    prevIoiLog,
    nextIoiLog,
    stepwiseSlur,
    overlapCnt,
  };
}

/**
 * Exact 1:1 mirror of `compute_whole_piece_form_v9` in `features_v9.py`.
 */
export function computeWholePieceFormV9(
  bf80: Float32Array,
  nBars: number,
  noteBarIdx: Int16Array,
  pitch: Float32Array,
  durQ: Float32Array,
  f128: Float32Array,
  streamId: Uint8Array,
  cantabile: Float32Array,
): {
  bfExtra: Float32Array;
  barFirstOcc: Int16Array;
  barSectionId: Int16Array;
} {
  const bfExtra = new Float32Array(nBars * 16);
  const barFirstOcc = new Int16Array(nBars);
  barFirstOcc.fill(-1);
  const barSectionId = new Int16Array(nBars);
  if (nBars === 0) return { bfExtra, barFirstOcc, barSectionId };

  const F7 = OPUSLIN_V7_FEATURE_DIM;
  const B7 = OPUSLIN_V7_BAR_FEATURE_DIM;
  const n = pitch.length;

  const bChroma = new Float32Array(nBars * 12);
  const bMelPc = new Float32Array(nBars * 12);
  const bCnt = new Float32Array(nBars);
  const bPSum = new Float32Array(nBars);
  const bPMin = new Float32Array(nBars);
  bPMin.fill(127.0);
  const bPMax = new Float32Array(nBars);
  const bStreams = new Uint8Array(nBars * 4);
  const bInnerCant = new Float32Array(nBars);
  const bInnerCnt = new Float32Array(nBars);
  const bOrnCnt = new Float32Array(nBars);

  for (let i = 0; i < n; i++) {
    const b = noteBarIdx[i];
    if (b < 0 || b >= nBars) continue;
    const w = Math.min(2.0, durQ[i]);
    const pi = pitch[i];
    const pci = ((Math.round(pi) % 12) + 12) % 12;
    bChroma[b * 12 + pci] += w;
    if (cantabile[i] >= 0.45 || f128[i * F7 + 35] >= 0.85) {
      bMelPc[b * 12 + pci] += w * (0.5 + cantabile[i]);
    }
    bCnt[b] += 1.0;
    bPSum[b] += pi;
    if (pi < bPMin[b]) bPMin[b] = pi;
    if (pi > bPMax[b]) bPMax[b] = pi;
    const st = streamId[i];
    bStreams[b * 4 + st] = 1;
    if (st === 1 || st === 2) {
      bInnerCant[b] += cantabile[i];
      bInnerCnt[b] += 1.0;
    }
    if (f128[i * F7 + 59] > 0.5 || Math.abs(f128[i * F7 + 68]) > 0.5) {
      bOrnCnt[b] += 1.0;
    }
  }

  const desc = new Float32Array(nBars * 28);
  const meanP = new Float32Array(nBars);
  const densLog = new Float32Array(nBars);
  for (let b = 0; b < nBars; b++) {
    let cn = 0;
    let mn = 0;
    const cOff = b * 12;
    for (let k = 0; k < 12; k++) {
      cn += bChroma[cOff + k] * bChroma[cOff + k];
      mn += bMelPc[cOff + k] * bMelPc[cOff + k];
    }
    const invC = 1.0 / Math.max(1e-5, Math.sqrt(cn));
    const invM = 1.0 / Math.max(1e-5, Math.sqrt(mn));
    const cnt = bCnt[b];
    const mp = cnt > 0 ? (bPSum[b] / cnt - 60.0) / 24.0 : 0.0;
    const sp = cnt > 0 ? (bPMax[b] - bPMin[b]) / 48.0 : 0.0;
    const dl = Math.log1p(cnt) / 3.5;
    meanP[b] = mp;
    densLog[b] = dl;
    const dOff = b * 28;
    for (let k = 0; k < 12; k++) {
      desc[dOff + k] = bChroma[cOff + k] * invC * 1.15;
      desc[dOff + 12 + k] = bMelPc[cOff + k] * invM * 1.15;
    }
    desc[dOff + 24] = mp * 0.45;
    desc[dOff + 25] = sp * 0.35;
    desc[dOff + 26] = dl * 0.4;
    desc[dOff + 27] = bf80[b * B7 + 74] * 0.3;
  }

  // 4-bar L2-normalized patches [M, 112]
  const patches = new Float32Array(nBars * 112);
  for (let m = 0; m < nBars; m++) {
    const pOff = m * 112;
    let norm2 = 0;
    for (let k = 0; k < 4; k++) {
      const idxK = Math.min(nBars - 1, m + k);
      const src = idxK * 28;
      const dst = pOff + k * 28;
      for (let d = 0; d < 28; d++) {
        const v = desc[src + d];
        patches[dst + d] = v;
        norm2 += v * v;
      }
    }
    const invN = 1.0 / Math.max(1e-5, Math.sqrt(norm2));
    for (let d = 0; d < 112; d++) patches[pOff + d] *= invN;
  }

  // Symmetric Self-Similarity Matrix S_form [M, M]
  const sForm = new Float32Array(nBars * nBars);
  for (let i = 0; i < nBars; i++) sForm[i * nBars + i] = 1.0;
  const tile = 32;
  for (let ii = 0; ii < nBars; ii += tile) {
    const iEnd = ii + tile < nBars ? ii + tile : nBars;
    for (let jj = ii; jj < nBars; jj += tile) {
      const jEnd = jj + tile < nBars ? jj + tile : nBars;
      for (let i = ii; i < iEnd; i++) {
        const pI = i * 112;
        const rowI = i * nBars;
        const jStart = jj > i + 1 ? jj : i + 1;
        for (let j = jStart; j < jEnd; j++) {
          const pJ = j * 112;
          let dot = 0;
          // Strict left-to-right float64 addition order matching `for (d = 0..111) dot += patches[pI+d]*patches[pJ+d]`
          for (let d = 0; d < 112; d += 8) {
            const a = pI + d;
            const b = pJ + d;
            dot =
              dot +
              patches[a] * patches[b] +
              patches[a + 1] * patches[b + 1] +
              patches[a + 2] * patches[b + 2] +
              patches[a + 3] * patches[b + 3] +
              patches[a + 4] * patches[b + 4] +
              patches[a + 5] * patches[b + 5] +
              patches[a + 6] * patches[b + 6] +
              patches[a + 7] * patches[b + 7];
          }
          const clamped = clamp(dot, 0.0, 1.0);
          sForm[rowI + j] = clamped;
          sForm[j * nBars + i] = clamped;
        }
      }
    }
  }

  // 1. Checkerboard section boundary novelty (halfK = 6, sigma = 3.5)
  const nov = new Float32Array(nBars);
  const halfK = 6;
  if (nBars >= 16) {
    const kSize = 2 * halfK + 1;
    const kern = new Float32Array(kSize * kSize);
    let kernAbsSum = 0;
    for (let r = -halfK; r <= halfK; r++) {
      const gr = Math.exp(-0.5 * (r / 3.5) * (r / 3.5));
      const sr = r < 0 ? -1 : r > 0 ? 1 : 0;
      for (let c = -halfK; c <= halfK; c++) {
        const gc = Math.exp(-0.5 * (c / 3.5) * (c / 3.5));
        const sc = c < 0 ? -1 : c > 0 ? 1 : 0;
        const val = gr * gc * sr * sc;
        kern[(r + halfK) * kSize + (c + halfK)] = val;
        kernAbsSum += Math.abs(val);
      }
    }
    const kernNorm = kernAbsSum * 0.5 + 1e-6;
    let novMax = 0;
    for (let m = halfK; m < nBars - halfK; m++) {
      let acc = 0;
      for (let r = -halfK; r <= halfK; r++) {
        const rowBase = (m + r) * nBars + (m - halfK);
        const kBase = (r + halfK) * kSize;
        for (let c = 0; c < kSize; c++) acc += sForm[rowBase + c] * kern[kBase + c];
      }
      const nv = Math.max(0.0, acc / kernNorm);
      nov[m] = nv;
      if (nv > novMax) novMax = nv;
    }
    if (novMax > 0.05) {
      const denom = Math.max(0.18, novMax);
      for (let m = 0; m < nBars; m++) nov[m] = clamp(nov[m] / denom, 0.0, 1.0);
    }
  }

  const secStarts: number[] = [0];
  for (let m = 8; m < nBars - 6; m++) {
    if (nov[m] >= 0.48 && nov[m] >= nov[m - 1] && nov[m] >= nov[m + 1]) {
      if (m - secStarts[secStarts.length - 1] >= 8) secStarts.push(m);
    }
  }
  const nSecs = secStarts.length;
  const secPos = new Float32Array(nBars);
  const secIdxNorm = new Float32Array(nBars);
  for (let si = 0; si < nSecs; si++) {
    const a = secStarts[si];
    const b = si + 1 < nSecs ? secStarts[si + 1] : nBars;
    const spanS = Math.max(1, b - a - 1);
    const sNorm = nSecs > 1 ? si / (nSecs - 1) : 0.0;
    for (let m = a; m < b; m++) {
      barSectionId[m] = si;
      secPos[m] = (m - a) / spanS;
      secIdxNorm[m] = sNorm;
    }
  }

  // 2. Thematic recurrence & transposed Sonata recapitulation detection
  const minGap = 8;
  const simThr = 0.76;
  const maxPrior = new Float32Array(nBars);
  const maxFuture = new Float32Array(nBars);
  const occIdx = new Float32Array(nBars);
  const totalOccs = new Float32Array(nBars);
  const isFirst = new Float32Array(nBars);
  const isLast = new Float32Array(nBars);
  const keyShift = new Float32Array(nBars);

  // Store each 12-pc chroma vector duplicated to 24 elements so circular shifts run without `% 12`
  const c4N2 = new Float32Array(nBars * 24);
  for (let m = 0; m < nBars; m++) {
    const base = m * 24;
    let n2 = 0;
    for (let pc = 0; pc < 12; pc++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += bChroma[Math.min(nBars - 1, m + k) * 12 + pc];
      c4N2[base + pc] = sum;
      n2 += sum * sum;
    }
    const inv = 1.0 / Math.max(1e-5, Math.sqrt(n2));
    for (let pc = 0; pc < 12; pc++) {
      const v = c4N2[base + pc] * inv;
      c4N2[base + pc] = v;
      c4N2[base + 12 + pc] = v;
    }
  }
  const transShifts = [7, 5, 2, 10, 3, 9, 4, 8] as const;

  let lastRecapBar = 0;
  for (let m = 0; m < nBars; m++) {
    let priorMatches = 0;
    let futureMatches = 0;
    let firstM = m;
    let bestP = 0.0;
    let bestF = 0.0;

    if (m >= minGap) {
      const rowBase = m * nBars;
      let lastHit = -100;
      for (let j = 0; j <= m - minGap; j++) {
        const sVal = sForm[rowBase + j];
        if (sVal > bestP) bestP = sVal;
        if (sVal >= simThr && j - lastHit >= 6) {
          if (priorMatches === 0) firstM = j;
          priorMatches++;
          lastHit = j;
        }
      }
    }
    if (m + minGap < nBars) {
      const rowBase = m * nBars;
      let lastHit = -100;
      for (let j = m + minGap; j < nBars; j++) {
        const sVal = sForm[rowBase + j];
        if (sVal > bestF) bestF = sVal;
        if (sVal >= simThr && j - lastHit >= 6) {
          futureMatches++;
          lastHit = j;
        }
      }
    }

    if (priorMatches === 0 && m >= minGap && bestP < simThr) {
      let bestShiftSim = 0.0;
      let bestShiftJ = -1;
      let bestShiftK = 0;
      const dLogM = densLog[m];
      const meanPM = meanP[m];
      const cmOff = m * 24;
      const m0 = c4N2[cmOff];
      const m1 = c4N2[cmOff + 1];
      const m2 = c4N2[cmOff + 2];
      const m3 = c4N2[cmOff + 3];
      const m4 = c4N2[cmOff + 4];
      const m5 = c4N2[cmOff + 5];
      const m6 = c4N2[cmOff + 6];
      const m7 = c4N2[cmOff + 7];
      const m8 = c4N2[cmOff + 8];
      const m9 = c4N2[cmOff + 9];
      const m10 = c4N2[cmOff + 10];
      const m11 = c4N2[cmOff + 11];
      for (let j = 0; j <= m - minGap; j++) {
        if (Math.abs(dLogM - densLog[j]) > 0.22 || Math.abs(meanPM - meanP[j]) > 0.45) continue;
        const cjOff = j * 24;
        for (let si = 0; si < transShifts.length; si++) {
          const sh = transShifts[si];
          const base = cjOff + (12 - sh);
          // Match `c4_n[m] @ np.roll(c4_n[j], sh)`: rolled[pc] = c4_n[j, (pc - sh + 12) % 12]
          const dot =
            m0 * c4N2[base] +
            m1 * c4N2[base + 1] +
            m2 * c4N2[base + 2] +
            m3 * c4N2[base + 3] +
            m4 * c4N2[base + 4] +
            m5 * c4N2[base + 5] +
            m6 * c4N2[base + 6] +
            m7 * c4N2[base + 7] +
            m8 * c4N2[base + 8] +
            m9 * c4N2[base + 9] +
            m10 * c4N2[base + 10] +
            m11 * c4N2[base + 11];
          if (dot > bestShiftSim) {
            bestShiftSim = dot;
            bestShiftJ = j;
            bestShiftK = sh;
          }
        }
      }
      if (bestShiftSim >= 0.88 && bestShiftJ >= 0) {
        priorMatches = 1;
        firstM = bestShiftJ;
        bestP = Math.max(bestP, 0.8 * bestShiftSim);
        keyShift[m] = Math.min(bestShiftK, 12 - bestShiftK) / 6.0;
      }
    }

    barFirstOcc[m] = firstM < m ? firstM : -1;
    maxPrior[m] = bestP;
    maxFuture[m] = bestF;
    const tot = 1 + priorMatches + futureMatches;
    if (tot >= 2) {
      occIdx[m] = Math.min(1.0, priorMatches / 3.0);
      totalOccs[m] = Math.min(1.0, (tot - 1) / 3.0);
      if (priorMatches === 0) isFirst[m] = 1.0;
      if (futureMatches === 0) isLast[m] = 1.0;
      if (priorMatches >= 1) lastRecapBar = m;
    }
  }

  let mPeak = 0;
  let peakVal = -1e9;
  for (let m = 0; m < nBars; m++) {
    const v = bf80[m * B7 + 67];
    if (v > peakVal) {
      peakVal = v;
      mPeak = m;
    }
  }
  const peakScale = Math.max(4.0, 0.15 * nBars);
  const codaStart =
    nBars >= 24 ? Math.max(Math.floor(0.84 * nBars), Math.min(nBars - 1, lastRecapBar + 4)) : nBars;

  for (let m = 0; m < nBars; m++) {
    const o = m * 16;
    const safeCnt = Math.max(1.0, bCnt[m]);
    const activeStreams =
      bStreams[m * 4] + bStreams[m * 4 + 1] + bStreams[m * 4 + 2] + bStreams[m * 4 + 3];
    const prevHt = bf80[Math.max(0, m - 1) * B7 + 68];
    bfExtra[o + 0] = occIdx[m];
    bfExtra[o + 1] = totalOccs[m];
    bfExtra[o + 2] = isFirst[m];
    bfExtra[o + 3] = isLast[m];
    bfExtra[o + 4] = maxPrior[m];
    bfExtra[o + 5] = maxFuture[m];
    bfExtra[o + 6] = keyShift[m];
    bfExtra[o + 7] = nov[m];
    bfExtra[o + 8] = secPos[m];
    bfExtra[o + 9] = secIdxNorm[m];
    bfExtra[o + 10] = Math.tanh((m - mPeak) / peakScale);
    bfExtra[o + 11] =
      m >= codaStart ? clamp((m - codaStart) / Math.max(4.0, nBars - codaStart), 0.0, 1.0) : 0.0;
    bfExtra[o + 12] = activeStreams / 4.0;
    bfExtra[o + 13] = bInnerCant[m] / Math.max(1.0, bInnerCnt[m]);
    bfExtra[o + 14] = clamp(bOrnCnt[m] / safeCnt, 0.0, 1.0);
    bfExtra[o + 15] = clamp(bf80[m * B7 + 68] - prevHt, -1.0, 1.0);
  }

  return { bfExtra, barFirstOcc, barSectionId };
}

interface OpuslinV9Extracted {
  features: Float32Array; // [N, 144]
  barFeatures: Float32Array; // [M, 96]
  noteBarIdx: Int16Array; // [N]
  barFirstOcc: Int16Array; // [M] (-1 if novel, < m if recurring)
  barSectionId: Int16Array; // [M]
  phraseId: Int16Array; // [N]
  nBars: number;
  gid: Int32Array; // [N]
  spans: Array<[number, number]>;
}

/**
 * Extract full 144-dim polyphonic note features + 96-dim whole-piece architectural form features.
 */
export function extractOpuslinV9Features(score: ModelScore): OpuslinV9Extracted {
  const v7 = extractOpuslinV7Features(score);
  const { features: f128, barFeatures: bf80, noteBarIdx, phraseId, nBars, gid, spans } = v7;
  const n = score.notes.length;
  const F7 = OPUSLIN_V7_FEATURE_DIM;
  const F9 = OPUSLIN_V9_FEATURE_DIM;
  const B7 = OPUSLIN_V7_BAR_FEATURE_DIM;
  const B9 = OPUSLIN_V9_BAR_FEATURE_DIM;

  const features = new Float32Array(n * F9);
  const barFeatures = new Float32Array(nBars * B9);
  for (let i = 0; i < n; i++) {
    features.set(f128.subarray(i * F7, (i + 1) * F7), i * F9);
  }
  for (let m = 0; m < nBars; m++) {
    barFeatures.set(bf80.subarray(m * B7, (m + 1) * B7), m * B9);
  }
  if (n === 0 || nBars === 0) {
    return {
      features,
      barFeatures,
      noteBarIdx,
      barFirstOcc: new Int16Array(nBars).fill(-1),
      barSectionId: new Int16Array(nBars),
      phraseId,
      nBars,
      gid,
      spans,
    };
  }

  const pitch = new Float32Array(n);
  const quarter = new Float64Array(n);
  const durQ = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pitch[i] = Math.round(f128[i * F7 + 0] * 24.0 + 60.0);
    quarter[i] = score.notes[i].quarter;
    durQ[i] = Math.max(0.02, Math.expm1(clamp(f128[i * F7 + 16] * 2.8, 0.0, 2.85)));
  }

  const pv = trackPolyphonicVoicesV9(pitch, quarter, durQ, spans, f128);
  const form = computeWholePieceFormV9(
    bf80,
    nBars,
    noteBarIdx,
    pitch,
    durQ,
    f128,
    pv.streamId,
    pv.cantabile,
  );

  for (let m = 0; m < nBars; m++) {
    barFeatures.set(form.bfExtra.subarray(m * 16, (m + 1) * 16), m * B9 + B7);
  }

  const gCount = spans.length;
  const gHs = new Float32Array(gCount);
  for (let g = 0; g < gCount; g++) gHs[g] = f128[spans[g][0] * F7 + 116];

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const nxtHs = g + 1 < gCount ? gHs[g + 1] : gHs[g];
    const hsDelta = clamp(nxtHs - gHs[g], -1.0, 1.0);
    for (let i = s; i < e; i++) {
      const o = i * F9;
      features[o + 128 + pv.streamId[i]] = 1.0;
      features[o + 132] = pv.cantabile[i];
      features[o + 133] = pv.isEntry[i];
      features[o + 134] = pv.prevDp[i];
      features[o + 135] = pv.nextDp[i];
      features[o + 136] = pv.prevIoiLog[i];
      features[o + 137] = pv.nextIoiLog[i];
      features[o + 138] = pv.stepwiseSlur[i];
      features[o + 139] = pv.overlapCnt[i];
      features[o + 140] = hsDelta;
      const isOrnHost = f128[i * F7 + 59] > 0.5 || Math.abs(f128[i * F7 + 68]) > 0.5;
      features[o + 141] = isOrnHost ? Math.log1p(Math.min(8.0, durQ[i])) / 2.2 : 0.0;
      const bSafe = clamp(noteBarIdx[i], 0, nBars - 1);
      features[o + 142] = form.bfExtra[bSafe * 16 + 0];
      features[o + 143] = form.bfExtra[bSafe * 16 + 7];
    }
  }

  for (let i = 0; i < features.length; i++) if (!Number.isFinite(features[i])) features[i] = 0;
  for (let i = 0; i < barFeatures.length; i++)
    if (!Number.isFinite(barFeatures[i])) barFeatures[i] = 0;

  return {
    features,
    barFeatures,
    noteBarIdx,
    barFirstOcc: form.barFirstOcc,
    barSectionId: form.barSectionId,
    phraseId,
    nBars,
    gid,
    spans,
  };
}

const ROPE_V9_INV_T = new Float32Array(8);
for (let i = 0; i < 8; i++) ROPE_V9_INV_T[i] = 1.0 / Math.pow(500.0, (i * 2) / 16.0);
const ROPE_V9_INV_P = new Float32Array(6);
for (let i = 0; i < 6; i++) ROPE_V9_INV_P[i] = 1.0 / Math.pow(32.0, (i * 2) / 12.0);
const ROPE_V9_INV_I = new Float32Array(2);
for (let i = 0; i < 2; i++) ROPE_V9_INV_I[i] = 1.0 / Math.pow(256.0, (i * 2) / 4.0);

export function buildDualBand2DRoPEV9(
  notes: ModelScore['notes'],
  features144: Float32Array,
  start: number,
  end: number,
): { cos: Float32Array; sin: Float32Array } {
  const L = end - start;
  // Fast direct path for Dual-Band 2D-RoPE with stride 144:
  const cos = new Float32Array(L * 16);
  const sin = new Float32Array(L * 16);
  const q0 = notes[start]?.quarter ?? 0;
  for (let i = 0; i < L; i++) {
    const qRel = Math.max(0, Math.min(4096, (notes[start + i]?.quarter ?? q0) - q0)) * 4.0;
    const pRel = features144[(start + i) * OPUSLIN_V9_FEATURE_DIM] * 12.0;
    const base = i * 16;
    for (let k = 0; k < 8; k++) {
      cos[base + k] = Math.cos(qRel * ROPE_V9_INV_T[k]);
      sin[base + k] = Math.sin(qRel * ROPE_V9_INV_T[k]);
    }
    for (let k = 0; k < 6; k++) {
      cos[base + 8 + k] = Math.cos(pRel * ROPE_V9_INV_P[k]);
      sin[base + 8 + k] = Math.sin(pRel * ROPE_V9_INV_P[k]);
    }
    for (let k = 0; k < 2; k++) {
      cos[base + 14 + k] = Math.cos(i * ROPE_V9_INV_I[k]);
      sin[base + 14 + k] = Math.sin(i * ROPE_V9_INV_I[k]);
    }
  }
  return { cos, sin };
}

/**
 * Compute canonical thematic root per bar (`root[m]`) + 2-edge Whole-Piece Form Graph `[2, M, M]` for ONNX/WASM.
 */
export function computeBarThemeRootsV9(barFirstOcc: ArrayLike<number>, nBars: number): Int32Array {
  const fm = new Int32Array(nBars);
  for (let m = 0; m < nBars; m++) {
    const f = barFirstOcc[m];
    fm[m] = f >= 0 && f < nBars ? f : m;
  }
  const root = new Int32Array(nBars);
  for (let m = 0; m < nBars; m++) root[m] = fm[fm[m]];
  return root;
}

export function buildBarFormEdgesV9(
  barFirstOcc: ArrayLike<number>,
  barSectionId: ArrayLike<number>,
  nBars: number,
): Float32Array {
  const root = computeBarThemeRootsV9(barFirstOcc, nBars);
  const mm = nBars * nBars;
  const out = new Float32Array(OPUSLIN_V9_NUM_BAR_EDGES * mm);
  for (let i = 0; i < nBars; i++) {
    const ri = root[i];
    const si = barSectionId[i];
    const row = i * nBars;
    for (let j = 0; j < nBars; j++) {
      if (ri === root[j] && Math.abs(i - j) >= 6) out[row + j] = 1.0;
      if (si === barSectionId[j]) out[mm + row + j] = 1.0;
    }
  }
  return out;
}

/**
 * Construct the 8-edge Polyphonic Musical Graph `[8, L, L]` for ONNX/WASM fallback.
 */
export function buildMusicalGraphEdgesV9(
  gid: Int32Array,
  features144: Float32Array,
  noteBarIdx: Int16Array,
  winPhraseIdx: Int32Array,
  start: number,
  end: number,
  scratch?: Float32Array,
): Float32Array {
  const L = end - start;
  const ll = L * L;
  const total = OPUSLIN_V9_NUM_EDGES * ll;
  const out =
    scratch && scratch.length >= total ? scratch.subarray(0, total) : new Float32Array(total);
  out.fill(0);

  const g0 = gid[start];
  const gArr = new Int32Array(L);
  const hUp = new Uint8Array(L);
  const isMel = new Uint8Array(L);
  const bArr = new Int16Array(L);
  const sArr = new Uint8Array(L);
  const cHi = new Uint8Array(L);
  const oHi = new Uint8Array(L);

  for (let i = 0; i < L; i++) {
    const o = (start + i) * OPUSLIN_V9_FEATURE_DIM;
    gArr[i] = gid[start + i] - g0;
    hUp[i] = features144[o + 76] > 0 ? 1 : 0;
    isMel[i] = features144[o + 35] > 0.85 ? 1 : 0;
    bArr[i] = noteBarIdx[start + i];
    let bestS = 0;
    let bestV = features144[o + 128];
    for (let s = 1; s < 4; s++) {
      const v = features144[o + 128 + s];
      if (v > bestV) {
        bestV = v;
        bestS = s;
      }
    }
    sArr[i] = bestS;
    cHi[i] = features144[o + 132] >= 0.45 ? 1 : 0;
    oHi[i] = features144[o + 141] > 0.05 ? 1 : 0;
  }

  for (let i = 0; i < L; i++) {
    const gi = gArr[i];
    const hi = hUp[i];
    const mi = isMel[i];
    const pi = winPhraseIdx[i];
    const bi = bArr[i];
    const si = sArr[i];
    const ci = cHi[i];
    const oi = oHi[i];
    const row = i * L;
    for (let j = 0; j < L; j++) {
      const dg = Math.abs(gi - gArr[j]);
      if (dg === 0) out[0 * ll + row + j] = 1.0;
      if (hi === hUp[j] && dg <= 4) out[1 * ll + row + j] = 1.0;
      if (mi && isMel[j] && dg <= 32) out[2 * ll + row + j] = 1.0;
      if (pi === winPhraseIdx[j]) out[3 * ll + row + j] = 1.0;
      if (bi === bArr[j]) out[4 * ll + row + j] = 1.0;
      if (si === sArr[j] && dg <= 28) out[5 * ll + row + j] = 1.0;
      if (si !== sArr[j] && ci && cHi[j] && dg <= 4) out[6 * ll + row + j] = 1.0;
      if ((oi || oHi[j]) && dg <= 6) out[7 * ll + row + j] = 1.0;
    }
  }
  return out;
}

function clampPred12V9(muFinal: Float32Array, x: Float32Array, L: number): Float32Array {
  const out = new Float32Array(L * OPUSLIN_V9_TARGET_DIM);
  for (let i = 0; i < L; i++) {
    const off = i * OPUSLIN_V9_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V9_TARGET_DIM; c++) {
      let val = muFinal[off + c] + x[off + c] / RESIDUAL_SCALE_V9[c];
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
 * OpuslinRubato v9 True 4-Voice Polyphonic Performance Decoder + Joint OrnamentNetV9 Context Builder!
 */
export function decodeOpuslinV9Performance(
  score: ModelScore,
  pred12: Float32Array,
  spans: Array<[number, number]>,
  features144: Float32Array,
  globalTempoBias = 0.0,
  barFeatures96?: Float32Array,
  nBars = 0,
  styleId = 0,
  streamTempoAnchor?: StreamingTempoAnchor,
  noteBarIdx?: Int16Array,
  macroPlan?: Float32Array | null,
): { performance: Performance; writtenDurArr: Float64Array; tempoAnchor: StreamingTempoAnchor } {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;
  const T = OPUSLIN_V9_TARGET_DIM;
  const F = OPUSLIN_V9_FEATURE_DIM;
  const B9 = OPUSLIN_V9_BAR_FEATURE_DIM;

  let calScale = 1.0;
  if (barFeatures96 && nBars > 0) {
    const f80View = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) f80View.set(features144.subarray(i * F, i * F + 80), i * 80);
    const bf36View = new Float32Array(nBars * 36);
    for (let m = 0; m < nBars; m++)
      bf36View.set(barFeatures96.subarray(m * B9, m * B9 + 36), m * 36);
    const cal = calibrateConcertTempo(score, f80View, bf36View, nBars);
    if (cal?.applied) calScale = cal.scale;
  }

  const streamId = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * F + 128;
    let bestS = 0;
    let bestV = features144[o];
    for (let s = 1; s < 4; s++) {
      if (features144[o + s] > bestV) {
        bestV = features144[o + s];
        bestS = s;
      }
    }
    streamId[i] = bestS;
  }

  const gQ = new Float64Array(gCount);
  const gRefSpq = new Float64Array(gCount);
  const gLogTempo = new Float64Array(gCount);
  const gHold = new Uint8Array(gCount);
  const gFermataRest = new Uint8Array(gCount);
  const gDirected = new Uint8Array(gCount);
  const gHasStream = [
    new Uint8Array(gCount),
    new Uint8Array(gCount),
    new Uint8Array(gCount),
    new Uint8Array(gCount),
  ];
  const gPedDepth = new Float64Array(gCount);
  const gPedLift = new Float64Array(gCount);
  const gPedTrough = new Float64Array(gCount);
  const gPedCatch = new Float64Array(gCount);
  const gUnaCorda = new Float64Array(gCount);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    gQ[g] = notes[s].quarter;
    gRefSpq[g] = 60 / (clamp(notes[s].bpm || 100, 30, 260) * calScale);
    let tSum = 0,
      dSum = 0,
      lMax = 0,
      trSum = 0,
      cSum = 0,
      ucSum = 0;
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
      if (nt.notation?.[4] || (features144[fOff + 58] > 0.5 && !nt.fermataRest)) {
        gHold[g] = 1;
      } else if (nt.fermataRest) {
        gFermataRest[g] = 1;
      }
      if (
        (nt.tempoWords && (nt.tempoWords[2] !== 0 || nt.tempoWords[3] !== 0)) ||
        Math.abs(features144[fOff + 50]) > 0.05 ||
        Math.abs(features144[fOff + 51]) > 0.05
      ) {
        gDirected[g] = 1;
      }
      gHasStream[streamId[i]][g] = 1;
    }
    const cnt = e - s;
    gLogTempo[g] = tSum / cnt;
    gPedDepth[g] = dSum / cnt;
    gPedLift[g] = lMax;
    gPedTrough[g] = trSum / cnt;
    gPedCatch[g] = cSum / cnt;
    gUnaCorda[g] = ucSum / cnt;
  }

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
  let nat = 0,
    even = 0,
    expr = 0,
    writtenTotal = 0,
    extraHoldSec = 0,
    soundingUntilQ = 0;
  for (let g = 0; g < gCount; g++) {
    gTimeNat[g] = nat;
    gTimeEven[g] = even;
    gTimeExpr[g] = expr;
    const [s, e] = spans[g];
    for (let i = s; i < e; i++)
      soundingUntilQ = Math.max(soundingUntilQ, notes[i].quarter + notes[i].length);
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
    let stepDelta = (gStretch[g] - 1) * (writtenSpan - restSec + breathSec);
    let fermataRestExtra = 0;
    if (gFermataRest[g] && !gHold[g] && restSec > 0) {
      fermataRestExtra = restSec * Math.max(0.55, gStretch[g] - 1);
      stepDelta += fermataRestExtra;
      extraHoldSec += fermataRestExtra;
    }
    if (gHold[g] && stepDelta > 0) extraHoldSec += stepDelta;
    nat += writtenSpan + stepDelta;
    even += gHold[g] ? writtenSpan * gStretch[g] : writtenSpan + fermataRestExtra;
    expr += writtenSpan * gExpressiveStretch[g] + fermataRestExtra;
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
        ? clamp(
            (targetTotal - scaledLockNat) / tailRawNat,
            prefixNatScale * 0.88,
            prefixNatScale * 1.12,
          )
        : prefixNatScale;
    const tailEvenScale =
      tailRawEven > 1e-4
        ? clamp(
            (targetTotal - scaledLockEven) / tailRawEven,
            prefixEvenScale * 0.88,
            prefixEvenScale * 1.12,
          )
        : prefixEvenScale;
    const tailExprScale =
      tailRawExpr > 1e-4
        ? clamp(
            (targetTotal - scaledLockExpr) / tailRawExpr,
            prefixExprScale * 0.88,
            prefixExprScale * 1.12,
          )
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

  // True 4-stream independent onset gaps (Soprano / Alto / Tenor / Bass)!
  const prevStream = [
    new Float64Array(gCount),
    new Float64Array(gCount),
    new Float64Array(gCount),
    new Float64Array(gCount),
  ];
  const nextStream = [
    new Float64Array(gCount),
    new Float64Array(gCount),
    new Float64Array(gCount),
    new Float64Array(gCount),
  ];
  for (let st = 0; st < 4; st++) {
    let lastT = -10.0;
    for (let g = 0; g < gCount; g++) {
      prevStream[st][g] = lastT;
      if (gHasStream[st][g]) lastT = gTimeNat[g];
    }
    let nxtT = 1e9;
    for (let g = gCount - 1; g >= 0; g--) {
      nextStream[st][g] = nxtT;
      if (gHasStream[st][g]) nxtT = gTimeNat[g];
    }
  }

  // Gentle slur velocity continuity
  const gTopVel = new Float64Array(gCount);
  const gInSlur = new Uint8Array(gCount);
  const gSlurStart = new Uint8Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let topIdx = s;
    for (let i = s; i < e; i++) {
      if (notes[i].p > notes[topIdx].p) topIdx = i;
      if (
        (notes[i].slurBeam?.[0] || notes[i].slurBeam?.[1] || notes[i].slurBeam?.[2]) &&
        !notes[i].notation?.[3]
      ) {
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
    const nextOk =
      g + 1 < gCount && gInSlur[g + 1] && !gSlurStart[g + 1] && gQ[g + 1] - gQ[g] < 1.5;
    if (prevOk && nextOk)
      gVelShift[g] = 0.08 * (gTopVel[g - 1] - gTopVel[g]) + 0.08 * (gTopVel[g + 1] - gTopVel[g]);
    else if (prevOk) gVelShift[g] = 0.08 * (gTopVel[g - 1] - gTopVel[g]);
    else if (nextOk) gVelShift[g] = 0.08 * (gTopVel[g + 1] - gTopVel[g]);
  }

  const era = inferEraV9(score.composer || '');
  const isBaroque = era === 0;
  const isClassical = era === 1;

  const outNotes = new Array<Performance['notes'][number]>(n);
  const writtenDurArr = new Float64Array(n);
  let ornamentContext: Record<number, OrnamentContextTuple> | undefined;

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const groupNatScale =
      lockGroup >= 0 ? (g <= lockGroup ? prefixNatScale : tailNatScale) : natScale;
    const localSpq = gRefSpq[g] * gStretch[g] * groupNatScale;
    const baseT = gTimeNat[g];
    const nextGap = g + 1 < gCount ? Math.max(0.02, gTimeNat[g + 1] - baseT) : 1.0;
    const isArpChord =
      e - s >= 2 && (features144[s * F + 80] > 0.5 || Math.abs(features144[s * F + 68]) > 0.5);
    const maxRoll = isArpChord
      ? Math.min(0.4, Math.max(0.14, nextGap * 0.85))
      : Math.min(0.055, nextGap * 0.35);

    for (let i = s; i < e; i++) {
      const nt = notes[i];
      const off = i * T;
      const fOff = i * F;
      const st = streamId[i];
      const stGap = Math.min(
        prevStream[st][g] > -5 ? Math.max(0.03, baseT - prevStream[st][g]) : 1.0,
        nextStream[st][g] < 1e8 ? Math.max(0.03, nextStream[st][g] - baseT) : 1.0,
      );
      const cant = features144[fOff + 132];
      const isOrnHost =
        (nt.ornamentKind ?? 0) > 0 || (nt.notation?.[0] ?? 0) > 0 || features144[fOff + 59] > 0.5;
      const isFastOrOrn =
        nt.length <= 0.25 ||
        (nt.notation?.[8] ?? 0) > 0 ||
        isOrnHost ||
        features144[fOff + 67] > 0.5 ||
        features144[fOff + 60] > 0.5;

      const maxVrub =
        cant >= 0.55 && !isFastOrOrn ? Math.min(0.14, stGap * 0.44) : Math.min(0.06, stGap * 0.36);
      const maxVasy = Math.min(0.11, stGap * 0.42);
      const vRubSec = !isArpChord ? clamp(pred12[off + 9] * 0.06, -maxVrub, maxVrub) : 0;
      const vAsySec = !isArpChord ? clamp(pred12[off + 2] * 0.03, -maxVasy, maxVasy) : 0;
      const rollSec = e - s >= 2 ? clamp(pred12[off + 3] * 0.05, -maxRoll, maxRoll) : 0;
      const start = Math.max(0, baseT + vRubSec + vAsySec + rollSec);

      const writtenDurSec = Math.max(0.025, nt.length * localSpq);
      writtenDurArr[i] = writtenDurSec;
      let artFactor = Math.pow(2, clamp(pred12[off + 4], -2.2, 1.4));
      if (isOrnHost) artFactor = Math.max(artFactor, 0.9);
      const isSlurLegato =
        Boolean((nt.slurBeam?.[0] || nt.slurBeam?.[1]) && !nt.slurBeam?.[2]) &&
        !nt.notation?.[3] &&
        !nt.notation?.[8];
      if (isSlurLegato) artFactor = Math.max(artFactor, 0.92);
      const dur = clamp(writtenDurSec * artFactor, 0.02, Math.max(0.06, writtenDurSec * 2.4));

      const rawVel = pred12[off + 0] * 32 + 64 + gVelShift[g];
      const vel = clamp(Math.round(rawVel), 12, 125);
      outNotes[i] = { p: nt.p, scoreTime: nt.s, s: start, d: dur, v: vel };

      if (isOrnHost) {
        if (!ornamentContext) ornamentContext = {};
        const bi = noteBarIdx && nBars > 0 ? clamp(noteBarIdx[i], 0, nBars - 1) : 0;
        const mpBase = macroPlan && nBars > 0 ? bi * OPUSLIN_V9_BAR_TARGET_DIM : -1;
        const pVel = mpBase >= 0 ? macroPlan![mpBase + 0] : pred12[off + 0];
        const pTmp =
          mpBase >= 0
            ? clamp(0.55 * macroPlan![mpBase + 1] + 0.45 * pred12[off + 1], -1.45, 1.45)
            : clamp(pred12[off + 1], -1.45, 1.45);
        const pTens =
          mpBase >= 0
            ? clamp(0.55 * macroPlan![mpBase + 7] + 0.45 * pred12[off + 11], -1.0, 1.0)
            : clamp(pred12[off + 11], -1.0, 1.0);
        const pSep = mpBase >= 0 ? macroPlan![mpBase + 4] : 0.25;
        const pAsy = mpBase >= 0 ? macroPlan![mpBase + 9] : Math.abs(pred12[off + 9]) * 0.5;
        const pBreath =
          mpBase >= 0
            ? clamp(0.55 * -macroPlan![mpBase + 8] - 0.35 * features144[fOff + 99], -1.45, 1.45)
            : clamp(-0.2 * features144[fOff + 99], -1.45, 1.45);
        const bClm =
          barFeatures96 && nBars > 0 ? barFeatures96[bi * B9 + 67] : Math.max(0, pred12[off + 11]);
        const bOcc = features144[fOff + 142];
        const bOrnD = barFeatures96 && nBars > 0 ? barFeatures96[bi * B9 + 94] : 0.15;
        ornamentContext[i] = [
          clamp(pred12[off + 11], -1.0, 1.0),
          clamp(features144[fOff + 96], 0.0, 1.0),
          clamp(features144[fOff + 99], 0.0, 1.0),
          clamp(pred12[off + 1], -1.45, 1.45),
          pVel,
          pTmp,
          pTens,
          pSep,
          pAsy,
          pBreath,
          bClm,
          bOcc,
          cant,
          features144[fOff + 139],
          features144[fOff + 137],
          bOrnD,
        ];
      }
    }

    if (isArpChord && e - s >= 2) {
      const dir = features144[s * F + 68] < 0 ? -1 : 1;
      const order = Array.from({ length: e - s }, (_, k) => s + k).sort(
        (a, b) => dir * (notes[a].p - notes[b].p),
      );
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
    let allG = 1,
      allS = 1;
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
        outNotes[i].d = Math.min(outNotes[i].d, Math.max(0.032, nextStrike - outNotes[i].s + 0.01));
      }
    }
  }

  // True-Physics Syncopated Sustain Pedal + Una Corda CC67
  const gScoreRestBeforeQ = new Float64Array(gCount);
  const gPrevWrittenEndT = new Float64Array(gCount);
  let scoreSoundUntilQ = 0,
    writtenSoundUntilT = 0;
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    gScoreRestBeforeQ[g] = g > 0 ? Math.max(0, gQ[g] - scoreSoundUntilQ) : 0;
    gPrevWrittenEndT[g] = writtenSoundUntilT;
    const localSpq = gRefSpq[g] * gStretch[g] * natScale;
    for (let i = s; i < e; i++) {
      scoreSoundUntilQ = Math.max(scoreSoundUntilQ, notes[i].quarter + notes[i].length);
      writtenSoundUntilT = Math.max(
        writtenSoundUntilT,
        outNotes[i].s + Math.max(0.025, notes[i].length * localSpq),
      );
    }
  }

  const pedDepthPlan = Float64Array.from(gPedDepth);
  const pedLiftPlan = Float64Array.from(gPedLift);
  for (let g = 0; g + 1 < gCount; g++) {
    if (gIsGrace[g] && !gIsGrace[g + 1] && !gAllStacc[g + 1] && gQ[g + 1] - gQ[g] <= 0.26) {
      if (pedDepthPlan[g] >= 0.2 && pedDepthPlan[g + 1] < Math.max(0.24, pedDepthPlan[g])) {
        pedDepthPlan[g + 1] = Math.max(pedDepthPlan[g + 1], Math.max(pedDepthPlan[g], 0.3));
        pedLiftPlan[g + 1] = Math.max(pedLiftPlan[g + 1], 0.65);
        if (g === 0 || pedDepthPlan[g - 1] < 0.2) pedDepthPlan[g] = Math.min(pedDepthPlan[g], 0.12);
      }
    }
  }
  if (
    gCount >= 3 &&
    !gIsGrace[0] &&
    !gAllStacc[0] &&
    notes[spans[0][0]].length >= 0.7 &&
    gIsGrace[1] &&
    !gIsGrace[2] &&
    gScoreRestBeforeQ[1] <= 0.15 &&
    pedDepthPlan[0] < 0.2 &&
    pedDepthPlan[2] >= 0.24
  ) {
    pedDepthPlan[0] = Math.max(pedDepthPlan[0], Math.min(0.36, pedDepthPlan[2]));
  }

  const pedals: Pedal[] = [];
  let curPedal = 0,
    lastRefreshT = -10,
    lastEmitT = -1;
  const emitPedal = (time: number, value: number) => {
    const t = Math.max(lastEmitT + 0.002, Math.max(0, time));
    const v = clamp(Math.round(value), 0, 127);
    if (curPedal === v && pedals.length > 0) return;
    pedals.push({ time: t, value: v, number: 64 });
    curPedal = v;
    lastEmitT = t;
  };
  let curUc = 0,
    lastUcT = -1;
  const emitUnaCorda = (time: number, value: number) => {
    const t = Math.max(lastUcT + 0.01, Math.max(0, time));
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
    let earliestStrike = t,
      maxVel = 0,
      minPitch = 127,
      anySlurInterior = false;
    for (let i = s; i < e; i++) {
      earliestStrike = Math.min(earliestStrike, outNotes[i].s);
      if (outNotes[i].v > maxVel) maxVel = outNotes[i].v;
      if (notes[i].p < minPitch) minPitch = notes[i].p;
      if ((notes[i].slurBeam?.[0] || notes[i].slurBeam?.[1]) && !notes[i].slurBeam?.[2])
        anySlurInterior = true;
    }

    const ucPred = gUnaCorda[g];
    if (maxVel >= 84 || ucPred < 0.28) {
      if (curUc > 0) emitUnaCorda(earliestStrike - 0.012, 0);
    } else if (ucPred >= 0.46) {
      emitUnaCorda(earliestStrike - 0.01, clamp(Math.round(ucPred * 127), 58, 127));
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
      else if (effectiveDepth >= 0.28)
        targetCC = Math.round(48 + ((effectiveDepth - 0.28) / 0.34) * 32);
    } else {
      if (effectiveDepth >= 0.45)
        targetCC = Math.round(102 + ((effectiveDepth - 0.45) / 0.55) * 25);
      else if (effectiveDepth >= 0.2)
        targetCC = Math.round(78 + ((effectiveDepth - 0.2) / 0.25) * 24);
    }

    const catchDelay = clamp(gPedCatch[g] * 0.14, 0.016, Math.min(0.115, nextGap * 0.58));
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
      const harmClash = Math.max(features144[s * F + 77], features144[s * F + 123]);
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
      emitPedal(earliestStrike + 0.02, targetCC);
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

interface ScoreV9Cache {
  key: string;
  extracted: OpuslinV9Extracted;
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

let cachedV9: ScoreV9Cache | null = null;

export function scoreCacheKeyV9(score: ModelScore): string {
  const n = score.notes.length;
  if (!n) return 'empty';
  let h = n * 2654435761;
  const step = Math.max(1, Math.floor(n / 64));
  for (let i = 0; i < n; i += step) {
    const nt = score.notes[i];
    const tw = nt.tempoWords;
    const twHash = tw
      ? Math.round((tw[0] ?? 0) * 10) +
        (Math.round((tw[1] ?? 0) * 10) << 5) +
        (Math.round((tw[2] ?? 0) * 10) << 10) +
        (Math.round((tw[3] ?? 0) * 10) << 15)
      : 0;
    h =
      (Math.imul(h ^ nt.p, 16777619) ^
        Math.round(nt.quarter * 16) ^
        Math.round((nt.bpm || 0) * 4) ^
        Math.round((nt.dynamic || 0) * 100) ^
        twHash ^
        (nt.arpeggio ? 1 : 0) ^
        ((nt.ornamentKind ?? 0) << 1)) |
      0;
  }
  return `v9|${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}

export function blendWindowPred12V9(
  accum: Float32Array | readonly Float32Array[],
  weightSum: Float32Array,
  winPred12: Float32Array,
  windows: ReadonlyArray<readonly [number, number]>,
  wIdx: number,
  candidateCount?: number,
): void {
  const [start, end] = windows[wIdx];
  const L = end - start;
  const ovLeft = wIdx > 0 ? Math.min(L, windows[wIdx - 1][1] - start) : 0;
  const ovRight = wIdx + 1 < windows.length ? Math.min(L, end - windows[wIdx + 1][0]) : 0;
  const singleAccum = accum instanceof Float32Array ? accum : null;
  const count = singleAccum ? 1 : (candidateCount ?? accum.length);
  const winStride = L * OPUSLIN_V9_TARGET_DIM;

  for (let i = 0; i < L; i++) {
    let w = 1.0;
    if (ovLeft > 1 && i < ovLeft) w *= 0.5 * (1.0 - Math.cos((Math.PI * i) / (ovLeft - 1)));
    if (ovRight > 1 && i >= L - ovRight) {
      const j = i - (L - ovRight);
      w *= 0.5 * (1.0 + Math.cos((Math.PI * j) / (ovRight - 1)));
    }
    const gIdx = start + i;
    weightSum[gIdx] += w;
    const dst = gIdx * OPUSLIN_V9_TARGET_DIM;
    if (singleAccum) {
      const src = i * OPUSLIN_V9_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V9_TARGET_DIM; c++)
        singleAccum[dst + c] += w * winPred12[src + c];
    } else {
      const multiAccum = accum as readonly Float32Array[];
      for (let k = 0; k < count; k++) {
        const src = k * winStride + i * OPUSLIN_V9_TARGET_DIM;
        const acc = multiAccum[k];
        for (let c = 0; c < OPUSLIN_V9_TARGET_DIM; c++) acc[dst + c] += w * winPred12[src + c];
      }
    }
  }
}

export function normalizePred12ByWeightSumV9(
  pred12: Float32Array,
  weightSum: Float32Array,
  noteCount = weightSum.length,
): void {
  for (let i = 0; i < noteCount; i++) {
    const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
    const off = i * OPUSLIN_V9_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V9_TARGET_DIM; c++) pred12[off + c] *= inv;
  }
}

function getOrBuildScoreV9Cache(score: ModelScore, styledKey: string): ScoreV9Cache {
  const key = scoreCacheKeyV9(score);
  if (cachedV9 && cachedV9.key === key) {
    if (styledKey && cachedV9.styledKey !== styledKey) {
      cachedV9.styledKey = styledKey;
      cachedV9.styledBarCtx = null;
      cachedV9.styledMacroPlan = null;
      cachedV9.styledTempoBias = 0;
      cachedV9.styledFlowCtx.fill(null);
      cachedV9.styledMu.fill(null);
    }
    return cachedV9;
  }

  const extracted = extractOpuslinV9Features(score);
  const windows = buildOpuslinV7Windows(score.notes.length);
  cachedV9 = {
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
  return cachedV9;
}

interface OpuslinV9Options {
  styleId?: number;
  cfgScale?: number;
  temperature?: number;
  steps?: 2 | 4;
  zStyle?: Float32Array;
  onPartial?: (
    partial: OpuslinV9RawResult,
    doneWindows: number,
    totalWindows: number,
    readyNotes: number,
  ) => void;
  helperPorts?: MessagePort[];
}

export interface OpuslinV9WindowJob {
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

let sharedGraphEdgeBufV9: Float32Array | null = null;
function getGraphEdgeScratchV9(L: number): Float32Array {
  const need = OPUSLIN_V9_NUM_EDGES * L * L;
  if (!sharedGraphEdgeBufV9 || sharedGraphEdgeBufV9.length < need) {
    sharedGraphEdgeBufV9 = new Float32Array(
      Math.max(need, OPUSLIN_V9_NUM_EDGES * OPUSLIN_V9_WINDOW_LEN * OPUSLIN_V9_WINDOW_LEN),
    );
  }
  return sharedGraphEdgeBufV9;
}

interface OpuslinV9WindowEncoderCache {
  getActive: () => { flowCtx: Float32Array; mu: Float32Array } | null;
  setActive: (flowCtx: Float32Array, mu: Float32Array) => void;
  getUncondMu: () => Float32Array | null;
  setUncond: (flowCtx: Float32Array, mu: Float32Array) => void;
}

interface OpuslinV9WindowRuntime {
  zStyleTensor: Tensor;
  zZeroTensor: Tensor | null;
  cfgTensor: Tensor;
  run: Run;
  onStep?: () => void;
  encoderCache?: OpuslinV9WindowEncoderCache;
}

async function executeOpuslinV9Window(
  job: Omit<OpuslinV9WindowJob, 'zStyleArr'>,
  runtime: OpuslinV9WindowRuntime,
): Promise<Float32Array> {
  const {
    score,
    start,
    end,
    effCfg,
    steps,
    activeBarCtx,
    activeMacroPlan,
    uncondBarCtx,
    uncondMacroPlan,
    x0Slice,
    features,
    noteBarIdx,
    barFirstOcc,
    phraseId,
    gid,
    nBars,
  } = job;
  const { zStyleTensor, zZeroTensor, cfgTensor, run, onStep, encoderCache } = runtime;
  const L = end - start;
  const useCfg =
    Math.abs(effCfg - 1.0) > 1e-3 && Boolean(zZeroTensor && uncondBarCtx && uncondMacroPlan);
  const ts = steps === 4 ? OPUSLIN_V9_TS4 : OPUSLIN_V9_TS2;

  const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV7(phraseId, start, end);
  const { cos, sin } = buildDualBand2DRoPEV9(score.notes, features, start, end);
  const edges = buildMusicalGraphEdgesV9(
    gid,
    features,
    noteBarIdx,
    winPhraseIdx,
    start,
    end,
    getGraphEdgeScratchV9(L),
  );

  const rcTensor = float(cos, [1, 1, L, 16]);
  const rsTensor = float(sin, [1, 1, L, 16]);
  const geTensor = float(edges, [1, OPUSLIN_V9_NUM_EDGES, L, L]);

  try {
    const cachedActive = encoderCache?.getActive() ?? null;
    const cachedUncondMu = useCfg ? (encoderCache?.getUncondMu() ?? null) : null;
    const needActiveEnc = !cachedActive;
    const needUncondEnc = useCfg && !cachedUncondMu;

    let flowCtxArr: Float32Array;
    let muCond: Float32Array;
    let muU: Float32Array | null = cachedUncondMu;

    if (needActiveEnc || needUncondEnc) {
      const featTensor = float(
        features.subarray(start * OPUSLIN_V9_FEATURE_DIM, end * OPUSLIN_V9_FEATURE_DIM),
        [1, L, OPUSLIN_V9_FEATURE_DIM],
      );
      const pwTensor = float(phrasePoolW, [1, nPhrases, L]);
      const wpTensor = ints(Array.from(winPhraseIdx), [1, L]);

      const runEncoderPass = async (
        barCtx: Float32Array,
        macroPlan: Float32Array,
        zTensor: Tensor,
      ): Promise<{ flowCtx: Float32Array; mu: Float32Array }> => {
        const nmArr = gatherWindowNoteMacroV7(
          barCtx,
          macroPlan,
          noteBarIdx,
          barFirstOcc,
          start,
          end,
          nBars,
        );
        const nmTensor = float(nmArr, [1, L, OPUSLIN_V9_MACRO_COND_DIM]);
        let encOut: Awaited<ReturnType<Run>> | null = null;
        try {
          encOut = await run('encoder', {
            features: featTensor,
            note_macro: nmTensor,
            phrase_pool_w: pwTensor,
            win_phrase_idx: wpTensor,
            z_style: zTensor,
            rope_cos: rcTensor,
            rope_sin: rsTensor,
            graph_edges: geTensor,
          });
          return {
            flowCtx: values(encOut.flow_ctx).slice(),
            mu: values(encOut.mu).slice(),
          };
        } finally {
          nmTensor.dispose();
          encOut?.flow_ctx?.dispose();
          encOut?.mu?.dispose();
        }
      };

      try {
        if (needActiveEnc) {
          const activeEnc = await runEncoderPass(activeBarCtx, activeMacroPlan, zStyleTensor);
          flowCtxArr = activeEnc.flowCtx;
          muCond = activeEnc.mu;
          encoderCache?.setActive(flowCtxArr, muCond);
        } else {
          flowCtxArr = cachedActive.flowCtx;
          muCond = cachedActive.mu;
        }

        if (needUncondEnc && zZeroTensor && uncondBarCtx && uncondMacroPlan) {
          const uncondEnc = await runEncoderPass(uncondBarCtx, uncondMacroPlan, zZeroTensor);
          muU = uncondEnc.mu;
          encoderCache?.setUncond(uncondEnc.flowCtx, uncondEnc.mu);
        }
      } finally {
        featTensor.dispose();
        pwTensor.dispose();
        wpTensor.dispose();
      }
    } else {
      flowCtxArr = cachedActive.flowCtx;
      muCond = cachedActive.mu;
    }

    let muFinal = muCond;
    if (useCfg && muU) {
      const priorCfg = Math.min(1.0 + 0.55 * (effCfg - 1.0), 1.45);
      muFinal = new Float32Array(muCond.length);
      for (let i = 0; i < muCond.length; i++) muFinal[i] = muU[i] + priorCfg * (muCond[i] - muU[i]);
    }
    onStep?.();

    const x = x0Slice.slice();
    const fctxTensor = float(flowCtxArr, [1, L, OPUSLIN_V9_ENC_DIM]);
    let hPrevTensor: Tensor = float(new Float32Array(L * OPUSLIN_V9_ENC_DIM), [
      1,
      L,
      OPUSLIN_V9_ENC_DIM,
    ]);
    try {
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V9_TARGET_DIM]);
        const tTensor = float([ts[sIdx]], [1]);
        const hasPrevTensor = float([sIdx > 0 ? 1.0 : 0.0], [1]);
        let fOut: Awaited<ReturnType<Run>> | null = null;
        try {
          fOut = await run('flow', {
            x_t: xTensor,
            t: tTensor,
            flow_ctx: fctxTensor,
            z_style: zStyleTensor,
            rope_cos: rcTensor,
            rope_sin: rsTensor,
            graph_edges: geTensor,
            cfg_scale: cfgTensor,
            h_prev: hPrevTensor,
            has_prev: hasPrevTensor,
          });
          const vArr = values(fOut.v);
          for (let i = 0; i < x.length; i++) x[i] += dt * vArr[i];
          hPrevTensor.dispose();
          hPrevTensor = fOut.h_next;
        } finally {
          xTensor.dispose();
          tTensor.dispose();
          hasPrevTensor.dispose();
          fOut?.v?.dispose();
        }
        onStep?.();
      }
    } finally {
      hPrevTensor.dispose();
      fctxTensor.dispose();
    }

    return clampPred12V9(muFinal, x, L);
  } finally {
    rcTensor.dispose();
    rsTensor.dispose();
    geTensor.dispose();
  }
}

export async function runOpuslinV9SingleWindow(
  job: OpuslinV9WindowJob,
  run: Run,
  onStep?: () => void,
): Promise<Float32Array> {
  const useCfg =
    Math.abs(job.effCfg - 1.0) > 1e-3 && Boolean(job.uncondBarCtx && job.uncondMacroPlan);
  const zStyleTensor = float(job.zStyleArr, [1, OPUSLIN_V9_STYLE_DIM]);
  const zZeroTensor = useCfg
    ? float(new Float32Array(OPUSLIN_V9_STYLE_DIM), [1, OPUSLIN_V9_STYLE_DIM])
    : null;
  const cfgTensor = float([job.effCfg], [1]);

  try {
    return await executeOpuslinV9Window(job, {
      zStyleTensor,
      zZeroTensor,
      cfgTensor,
      run,
      onStep,
    });
  } finally {
    zStyleTensor.dispose();
    if (zZeroTensor) zZeroTensor.dispose();
    cfgTensor.dispose();
  }
}

export async function opuslinPerformerV9(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  options: OpuslinV9Options = {},
): Promise<OpuslinV9RawResult> {
  const n = score.notes.length;
  if (!n) return { notes: [], pedals: [] };

  const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V9_NUM_STYLES - 1);
  const zStyleArr = getStyleLatentV9(styleId, options.zStyle);
  const isStyled = styleId !== 0 || Boolean(options.zStyle);
  const effCfg = isStyled ? clamp(options.cfgScale ?? 1.35, 1.0, 2.5) : 1.0;
  const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
  const steps: 2 | 4 = (options.steps ?? 2) >= 4 ? 4 : 2;
  const temp = options.temperature ?? OPUSLIN_V9_DEFAULT_TEMP;

  const styledKey = isStyled
    ? options.zStyle
      ? Array.from(options.zStyle.slice(0, 6)).join(',')
      : String(styleId)
    : '';
  const cache = getOrBuildScoreV9Cache(score, styledKey);
  const {
    features,
    barFeatures,
    noteBarIdx,
    barFirstOcc,
    barSectionId,
    phraseId,
    nBars,
    gid,
    spans,
  } = cache.extracted;
  const { windows } = cache;

  const totalWork = 1 + windows.length * (1 + steps);
  let doneWork = 0;

  const zStyleTensor = float(zStyleArr, [1, OPUSLIN_V9_STYLE_DIM]);
  const zZeroTensor = useCfg
    ? float(new Float32Array(OPUSLIN_V9_STYLE_DIM), [1, OPUSLIN_V9_STYLE_DIM])
    : null;
  const cfgTensor = float([effCfg], [1]);

  const x0Piece = new Float32Array(n * OPUSLIN_V9_TARGET_DIM);
  for (let i = 0; i < x0Piece.length; i++) x0Piece[i] = normal() * temp;

  const accum = new Float32Array(n * OPUSLIN_V9_TARGET_DIM);
  const weightSum = new Float32Array(n);
  let activeTempoBias = 0.0;
  let streamTempoAnchor: StreamingTempoAnchor | undefined;
  let activeMacroPlanForDecode: Float32Array | null = null;

  try {
    // 1. Level-1 Form-Graph Looped Macro Planner (2-edge bar graph!)
    const needActiveMacro = isStyled ? !cache.styledBarCtx : !cache.uncondBarCtx;
    const needUncondMacro = useCfg && !cache.uncondBarCtx;
    if (needActiveMacro || needUncondMacro) {
      const bfTensor = float(barFeatures, [1, nBars, OPUSLIN_V9_BAR_FEATURE_DIM]);
      const bgeArr = buildBarFormEdgesV9(barFirstOcc, barSectionId, nBars);
      const bgeTensor = float(bgeArr, [1, OPUSLIN_V9_NUM_BAR_EDGES, nBars, nBars]);
      if (needActiveMacro) {
        const mOut = await run('macro', {
          bar_features: bfTensor,
          bar_graph_edges: bgeTensor,
          z_style: zStyleTensor,
        });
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
        const mOutU = await run('macro', {
          bar_features: bfTensor,
          bar_graph_edges: bgeTensor,
          z_style: zZeroTensor,
        });
        cache.uncondBarCtx = values(mOutU.bar_ctx).slice();
        cache.uncondMacroPlan = values(mOutU.macro_plan).slice();
        mOutU.bar_ctx.dispose();
        mOutU.macro_plan.dispose();
        mOutU.global_tempo_bias.dispose();
      }
      bfTensor.dispose();
      bgeTensor.dispose();
    }
    const activeBarCtx = isStyled ? cache.styledBarCtx! : cache.uncondBarCtx!;
    const activeMacroPlan = isStyled ? cache.styledMacroPlan! : cache.uncondMacroPlan!;
    activeMacroPlanForDecode = activeMacroPlan;
    activeTempoBias = isStyled ? cache.styledTempoBias : 0.0;
    doneWork++;
    progress(doneWork, totalWork);

    const isStreaming = Boolean(options.onPartial && windows.length > 1);
    const hasCachedWindows = isStyled
      ? Boolean(cache.styledFlowCtx[1])
      : Boolean(cache.uncondFlowCtx[1]);
    const helperPorts =
      !hasCachedWindows && windows.length >= 3 && options.helperPorts?.length
        ? options.helperPorts
        : [];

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
          blendWindowPred12V9(accum, weightSum, winPred12, windows, wIdx);
        }
        committedCount++;
      }
      if (isStreaming && lastWIdx >= 0 && lastWIdx < windows.length - 1 && options.onPartial) {
        const shouldEmit = lastWIdx === 0 || lastWIdx === 1 || lastWIdx - lastEmittedWIdx >= 2;
        if (shouldEmit) {
          lastEmittedWIdx = lastWIdx;
          const partialPred = buildStreamingPartialPred12V7(
            accum,
            weightSum,
            lastEnd,
            n,
            activeMacroPlan,
            noteBarIdx,
            nBars,
          );
          const {
            performance: pPerf,
            writtenDurArr: pDur,
            tempoAnchor,
          } = decodeOpuslinV9Performance(
            score,
            partialPred,
            spans,
            features,
            activeTempoBias,
            barFeatures,
            nBars,
            styleId,
            streamTempoAnchor,
            noteBarIdx,
            activeMacroPlan,
          );
          if (!streamTempoAnchor && lastWIdx === 0) {
            streamTempoAnchor = { ...tempoAnchor, lockEndNote: lastEnd };
          }
          const safePrefixNotes = lastWIdx === 0 ? lastEnd : lastStart;
          options.onPartial(
            Object.assign(pPerf, { _pred12: partialPred, _writtenDurArr: pDur }),
            lastWIdx + 1,
            windows.length,
            safePrefixNotes,
          );
        }
      }
    };

    const runPrimaryWindow = (wIdx: number): Promise<Float32Array> => {
      const [start, end] = windows[wIdx];
      return executeOpuslinV9Window(
        {
          score,
          start,
          end,
          effCfg,
          steps,
          activeBarCtx,
          activeMacroPlan,
          uncondBarCtx: useCfg ? cache.uncondBarCtx : null,
          uncondMacroPlan: useCfg ? cache.uncondMacroPlan : null,
          x0Slice: x0Piece.subarray(start * OPUSLIN_V9_TARGET_DIM, end * OPUSLIN_V9_TARGET_DIM),
          features,
          noteBarIdx,
          barFirstOcc,
          phraseId,
          gid,
          nBars,
        },
        {
          zStyleTensor,
          zZeroTensor,
          cfgTensor,
          run,
          onStep: () => {
            doneWork++;
            progress(doneWork, totalWork);
          },
          encoderCache: {
            getActive: () => {
              const flowCtx = isStyled ? cache.styledFlowCtx[wIdx] : cache.uncondFlowCtx[wIdx];
              const mu = isStyled ? cache.styledMu[wIdx] : cache.uncondMu[wIdx];
              return flowCtx && mu ? { flowCtx, mu } : null;
            },
            setActive: (flowCtx, mu) => {
              if (!isStyled) {
                cache.uncondFlowCtx[wIdx] = flowCtx;
                cache.uncondMu[wIdx] = mu;
              } else {
                cache.styledFlowCtx[wIdx] = flowCtx;
                cache.styledMu[wIdx] = mu;
              }
            },
            getUncondMu: () => cache.uncondMu[wIdx],
            setUncond: (flowCtx, mu) => {
              cache.uncondFlowCtx[wIdx] = flowCtx;
              cache.uncondMu[wIdx] = mu;
            },
          },
        },
      );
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
            try {
              port.postMessage({ type: 'done' });
            } catch {}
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
            const x0Slice = x0Piece
              .subarray(start * OPUSLIN_V9_TARGET_DIM, end * OPUSLIN_V9_TARGET_DIM)
              .slice();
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
            const x0Init = x0Piece
              .subarray(s0 * OPUSLIN_V9_TARGET_DIM, e0 * OPUSLIN_V9_TARGET_DIM)
              .slice();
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
    normalizePred12ByWeightSumV9(accum, weightSum, n);
  }

  const { performance, writtenDurArr } = decodeOpuslinV9Performance(
    score,
    accum,
    spans,
    features,
    activeTempoBias,
    barFeatures,
    nBars,
    styleId,
    streamTempoAnchor,
    noteBarIdx,
    activeMacroPlanForDecode,
  );
  return Object.assign(performance, { _pred12: accum, _writtenDurArr: writtenDurArr });
}
