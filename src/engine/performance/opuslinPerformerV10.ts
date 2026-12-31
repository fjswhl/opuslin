/**
 * OpuslinRubato v10 — 160-Dim Harmony/Voice-Leading/Syncopation Note Features +
 * 104-Dim Macro-Breath Bar Features + 3-Edge Whole-Piece Architectural Form-Graph Looped Transformer
 * + 8-Edge Polyphonic Cross-Step Gated Flow + Joint Phrase-Conditioned OrnamentNetV10.
 *
 * Strict superset of `opuslinPerformerV9.ts`:
 *   1. **160-dim Note Features (`OPUSLIN_V10_FEATURE_DIM = 160`)**:
 *      cols   0..143: Bit-identical to `opuslinPerformerV9.ts`.
 *      cols 144..159: Exact 1:1 TypeScript mirror of `features_v10.py:upgrade_score_v9_to_v10`
 *        (local harmonic tension, forward resolution pull, 2-beat cadence anticipation,
 *        structural phrase ending, signed phrase arch, suspensions & stepwise resolutions,
 *        voice-lead priority, signed chord pitch rank, cross-voice dissonance, repeated-pitch
 *        rearticulation, incoming/outgoing stream leaps, metric syncopation, bass-change pedal
 *        clearing, and broadcast bar cadence breath).
 *   2. **104-dim Whole-Piece Bar Features (`OPUSLIN_V10_BAR_FEATURE_DIM = 104`)**:
 *      cols  0..95:  Bit-identical to `opuslinPerformerV9.ts`.
 *      cols 96..103: Bar structural cadence, 1-bar cadence lookahead, harmonic rhythm,
 *        mean tension, bar-to-bar tension delta, suspension density, syncopation density,
 *        and structural macro breath arc.
 *   3. **3-Edge Whole-Piece Bar Form Graph (`OPUSLIN_V10_NUM_BAR_EDGES = 3`)**:
 *      Adds Edge 2 (`cadence_breath_anchor_link`) alongside `theme_recurrence_link` and
 *      `same_section_link` for global cadence/climax breath calibration.
 *   4. **True 4-Voice Polyphonic Timing Decode + Calibrated Style Tempo Range (`±0.24` log2)**:
 *      Wider styled tempo envelope (`0.76..1.30x`) and `priorCfg = min(1 + 0.65*(cfg-1), 1.55)`
 *      with default `cfgScale = 1.45`.
 */

import {
  calibrateConcertTempo,
  clampStyledTempoBias,
  type TempoCalibrationResult,
} from './tempoCalibrator';
import {
  buildOpuslinV7Windows,
  buildStreamingPartialPred12V7,
  buildWindowPhraseInputsV7,
  commitStreamingWindowPred12V7,
  gatherWindowNoteMacroV7,
  OPUSLIN_V7_BAR_TARGET_DIM,
  OPUSLIN_V7_ENC_DIM,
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
import {
  computeBarThemeRootsV9,
  extractOpuslinV9Features,
  OPUSLIN_V9_BAR_FEATURE_DIM,
  OPUSLIN_V9_FEATURE_DIM,
  OPUSLIN_V9_NUM_EDGES,
} from './opuslinPerformerV9';
import { float, ints, values, type Run, type Tensor } from './runtime';
import type {
  ModelScore,
  OrnamentContextTuple,
  Pedal,
  Performance,
  Progress,
  TempoAnchor,
} from './types';

export const OPUSLIN_V10_FEATURE_DIM = 160;
export const OPUSLIN_V10_BAR_FEATURE_DIM = 104;
export const OPUSLIN_V10_TARGET_DIM = OPUSLIN_V7_TARGET_DIM; // 12
export const OPUSLIN_V10_BAR_TARGET_DIM = OPUSLIN_V7_BAR_TARGET_DIM; // 10
export const OPUSLIN_V10_PHRASE_TARGET_DIM = OPUSLIN_V7_PHRASE_TARGET_DIM; // 6
export const OPUSLIN_V10_STYLE_DIM = OPUSLIN_V7_STYLE_DIM; // 32
export const OPUSLIN_V10_NUM_STYLES = OPUSLIN_V7_NUM_STYLES; // 16
export const OPUSLIN_V10_NUM_EDGES = OPUSLIN_V9_NUM_EDGES; // 8
export const OPUSLIN_V10_NUM_BAR_EDGES = 3; // theme_recurrence, same_section, cadence_breath_anchor
export const OPUSLIN_V10_WINDOW_LEN = OPUSLIN_V7_WINDOW_LEN; // 1024
export const OPUSLIN_V10_MAX_BARS = OPUSLIN_V7_MAX_BARS; // 1024
export const OPUSLIN_V10_MAX_WIN_PHRASES = OPUSLIN_V7_MAX_WIN_PHRASES; // 64
export const OPUSLIN_V10_MACRO_DIM = OPUSLIN_V7_MACRO_DIM; // 256
export const OPUSLIN_V10_MACRO_RAW_DIM = OPUSLIN_V7_MACRO_RAW_DIM; // 266
export const OPUSLIN_V10_MACRO_COND_DIM = OPUSLIN_V7_MACRO_COND_DIM; // 304
export const OPUSLIN_V10_PHRASE_DIM = OPUSLIN_V7_PHRASE_DIM; // 256
export const OPUSLIN_V10_PHRASE_COND_DIM = OPUSLIN_V7_PHRASE_COND_DIM; // 288
export const OPUSLIN_V10_ENC_DIM = OPUSLIN_V7_ENC_DIM; // 384
export const OPUSLIN_V10_CRITIC_IN_DIM = OPUSLIN_V10_FEATURE_DIM + OPUSLIN_V10_TARGET_DIM + 20; // 192
export const OPUSLIN_V10_DEFAULT_TEMP = 0.38;
export const OPUSLIN_V10_DEFAULT_CFG_SCALE = 1.45;
export const OPUSLIN_V10_GLOBAL_TEMPO_BIAS_MAX = 0.24;

export type OpuslinV10RawResult = OpuslinV7RawResult;

export {
  buildOpuslinV7Windows as buildOpuslinV10Windows,
  buildStreamingPartialPred12V7 as buildStreamingPartialPred12V10,
  buildWindowPhraseInputsV7 as buildWindowPhraseInputsV10,
  commitStreamingWindowPred12V7 as commitStreamingWindowPred12V10,
  computeBarThemeRootsV9 as computeBarThemeRootsV10,
  type StreamingTempoAnchor,
};

/**
 * OpuslinRubato v10 Physical Unpedaled Finger-Hold Continuity Guard:
 * - Protects fast slurred passages (16ths, sextuplets, 32nds down to `wd >= 0.025 s`) and
 *   pedal-dependent holds when explicit written `<pedal>` lifts (`*`) leave notes unpedaled.
 * - Strictly preserves staccato (`notation[3]`), staccatissimo/grace (`notation[8]`),
 *   slur-end (`slurBeam[2]`), and pedaled (`cc64 >= 52`) articulation.
 */
export function guardUnpedaledLegatoV10(
  score: ModelScore,
  perf: Performance,
  pred12: Float32Array,
  writtenDurArr: Float64Array,
): void {
  const cc64 = perf.pedals.filter((c) => c.number === 64).sort((a, b) => a.time - b.time);
  const pedalAt = (t: number) => {
    let lo = 0;
    let hi = cc64.length;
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
    if (!sc || !nt || sc.notation?.[3] || sc.notation?.[8] || sc.slurBeam?.[2]) continue;
    const wd = writtenDurArr[i] || sc.d;
    if (wd < 0.025) continue;
    const predPed = clamp(pred12[i * OPUSLIN_V10_TARGET_DIM + 5] ?? 0, 0, 1);
    const isSlurLegato = Boolean((sc.slurBeam?.[0] || sc.slurBeam?.[1]) && !sc.slurBeam?.[2]);
    const targetSlurRatio = sc.length >= 0.5 ? 0.92 : 0.9;
    const needSlurGuard = isSlurLegato && nt.d < wd * targetSlurRatio;
    const needPedalGuard = predPed >= 0.35 && nt.d < wd * 0.78;
    if ((needSlurGuard || needPedalGuard) && pedalAt(nt.s + nt.d + 0.015) < 52) {
      const targetRatio = needSlurGuard ? targetSlurRatio : 0.88;
      const maxHold = Math.max(nt.d, nextStrike[i] - nt.s - 0.008);
      nt.d = Math.min(maxHold, Math.max(nt.d, wd * targetRatio));
    }
  }
}

export function finalizeOpuslinV10Pedals(
  score: ModelScore,
  output: OpuslinV10RawResult,
  applyWritten: (s: ModelScore, p: Performance) => Pedal[],
): Performance {
  output.pedals.sort((a, b) => a.time - b.time);
  output.pedals = applyWritten(score, output);
  if (output._pred12 && output._writtenDurArr) {
    guardUnpedaledLegatoV10(score, output, output._pred12, output._writtenDurArr);
    delete output._pred12;
    delete output._writtenDurArr;
  }
  return output;
}

const RESIDUAL_SCALE_V10 = [2.2, 3.6, 2.0, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.0, 2.8, 2.4] as const;

const OPUSLIN_V10_TS4 = [
  0.0, 0.10803802938634399, 0.2808988764044944, 0.5574762316335351, 1.0,
] as const;
const OPUSLIN_V10_TS2 = [0.0, 0.2808988764044944, 1.0] as const;

// 16 disentangled 32-D style prototypes exported verbatim from `style_protos_v10.json`.
const STYLE_PROTOS_V10: readonly (readonly number[])[] = [
  [
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
  ],
  [
    1.15, 1.8, 1.65, -0.75, 1.15, 0.65, 0.85, 1.15, 0.10644, 0.18667, 0.28682, -0.09186, -0.02602,
    -0.03195, -0.02767, 0.08462, -0.05345, 0.3356, -0.13678, 0.02373, -0.00695, 0.11618, -0.05562,
    0.15058, 0.16316, -0.20184, -0.06227, -0.03441, -0.02825, 0.15017, -0.131, -0.04432,
  ],
  [
    1.45, 1.65, 0.8, 1.05, 0.3, -0.25, 0.2, 0.9, -0.0286, 0.24168, 0.13609, 0.1687, 0.07522,
    0.06999, 0.16703, 0.25366, -0.24991, 0.00925, 0.00259, 0.18095, 0.15689, -0.07228, -0.12041,
    0.0456, -0.06615, -0.09072, -0.16141, 0.05374, -0.0258, 0.19644, -0.07898, -0.27422,
  ],
  [
    0.4, -0.6, -0.95, 1.15, -1.05, -1.75, -1.8, -0.75, -0.09399, 0.12255, 0.15438, 0.06195,
    -0.16572, 0.08221, -0.0015, 0.04042, -0.44491, 0.0197, 0.12672, 0.06336, -0.01435, -0.00446,
    -0.31244, 0.22246, 0.03384, -0.03482, 0.09631, -0.0269, -0.0579, 0.00863, 0.08334, 0.06569,
  ],
  [
    0.95, 1.4, 0.7, 1.6, 0.2, 0.15, 0.4, 0.75, -0.27977, 0.08501, 0.28962, 0.0807, -0.05404,
    -0.00419, -0.13851, 0.0871, 0.00008, 0.06283, -0.00511, 0.12403, 0.10956, 0.12144, 0.11122,
    0.14095, 0.01584, -0.12188, 0.0067, -0.01269, -0.06678, -0.06827, 0.09177, -0.25359,
  ],
  [
    1.15, 1.25, 1.05, -1.45, 0.45, 0.85, 0.85, 0.45, -0.43219, -0.10225, 0.16315, 0.07633, 0.05431,
    -0.03716, 0.17183, 0.06843, -0.03171, 0.11608, -0.16997, 0.08204, 0.08028, 0.00615, -0.1832,
    -0.00697, 0.11842, 0.10751, 0.08384, -0.04786, 0.16547, -0.03756, -0.12661, -0.14911,
  ],
  [
    -0.55, 0.6, 1.2, -0.45, 1.55, 1.15, 0.55, 1.45, 0.0823, 0.1175, 0.21527, 0.09028, 0.16995,
    0.14089, 0.04003, 0.05437, 0.49961, 0.13169, -0.19231, -0.03224, -0.06623, 0.15718, 0.09088,
    -0.03311, 0.10067, -0.00717, -0.28135, 0.15687, 0.04525, 0.00082, 0.07677, -0.01527,
  ],
  [
    0.35, -0.1, -1.45, 0.75, -1.1, -0.65, -0.6, 0.2, -0.17875, 0.24949, 0.13588, 0.12159, 0.11578,
    0.11316, -0.1548, 0.06479, 0.04398, 0.21943, -0.01369, 0.07264, -0.10296, -0.10712, -0.34545,
    0.15877, 0.07021, -0.0276, -0.04718, 0.14012, 0.11243, -0.023, 0.07868, -0.12439,
  ],
  [
    0.25, 0.25, 0.65, -0.2, 0.85, 0.95, 0.65, 0.65, -0.04666, 0.05897, 0.18281, 0.00021, -0.231,
    0.16996, 0.14394, 0.28619, 0.18199, 0.04252, -0.1309, 0.03983, 0.06088, -0.06391, -0.12791,
    0.12522, 0.12489, -0.15337, -0.05867, 0.02077, 0.20005, -0.13117, -0.0506, -0.10208,
  ],
  [
    0.4, 0.7, 1.3, -1.25, 1.25, 1.4, 0.9, 0.7, 0.01922, -0.20926, 0.23361, 0.03109, 0.03834,
    0.14136, 0.12561, 0.05897, 0.12092, 0.32584, -0.13159, 0.05967, -0.09542, -0.06926, -0.04222,
    0.03087, 0.09656, 0.06642, 0.11558, 0.00369, -0.077, -0.04637, 0.15481, -0.42914,
  ],
  [
    1.05, 1.25, 0.7, -0.75, 0.25, 0.75, 0.75, -0.15, -0.14393, 0.11032, -0.00544, 0.1135, 0.11522,
    -0.05666, 0.2018, 0.09261, 0.25719, 0.08829, -0.02705, 0.07264, -0.08868, -0.06696, -0.06696,
    0.24432, 0.06454, -0.08863, -0.20591, -0.234, -0.05024, -0.01383, 0.00498, -0.30688,
  ],
  [
    -0.45, -0.65, -0.65, 0.25, -0.55, -0.55, -1.0, 0.3, -0.07345, 0.15004, 0.14397, 0.19459,
    -0.16808, -0.0098, -0.06618, 0.18184, 0.09726, 0.15824, -0.0488, 0.08179, 0.12658, -0.08865,
    -0.21043, -0.02596, 0.15706, 0.12783, 0.01185, -0.20058, -0.0653, 0.11895, 0.11552, -0.11221,
  ],
  [
    -0.15, -0.2, -0.35, 0.9, -0.45, -1.25, -1.15, -0.45, -0.17402, 0.29024, 0.0284, 0.11907,
    -0.01265, -0.0763, -0.15257, 0.171, -0.44427, 0.21129, -0.16574, -0.03489, 0.01495, -0.08897,
    -0.03748, -0.0552, 0.10923, 0.14078, -0.07088, 0.0696, 0.04913, -0.00283, 0.02105, 0.01272,
  ],
  [
    -1.8, -0.15, 1.15, -0.95, 1.05, 0.9, 1.7, 0.6, -0.01224, -0.19404, 0.10988, 0.01292, -0.0496,
    -0.00387, -0.02324, 0.10872, 0.38476, 0.11185, 0.05695, 0.28299, 0.01554, 0.11322, 0.04054,
    0.00156, -0.0792, -0.11634, 0.0015, -0.04026, 0.05019, -0.07872, -0.17335, -0.18081,
  ],
  [
    -1.05, 0.2, 0.4, 0.15, 0.45, -0.25, -0.45, 0.9, -0.02927, -0.07949, 0.17176, 0.1783, -0.11134,
    0.03436, -0.10926, 0.1649, -0.15801, 0.24725, 0.00637, 0.13488, -0.05265, 0.14107, -0.11423,
    -0.00007, -0.06461, 0.02805, -0.22057, 0.02438, 0.12599, -0.05196, -0.08029, -0.07902,
  ],
  [
    0.55, 0.3, -0.85, 0.75, 0.55, 0.8, 0.7, 1.55, 0.30332, 0.07802, -0.25037, -0.30423, 0.09361,
    -0.27069, 0.27045, -0.33698, 0.15397, -0.13825, 0.16048, 0.24595, -0.25945, 0.30097, 0.42381,
    0.2428, -0.01685, 0.24246, 0.08127, 0.20501, -0.05612, -0.19058, -0.20758, 0.21777,
  ],
];

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

const ANCHOR_THR_40 = Math.fround(0.4);
const ANCHOR_THR_55 = Math.fround(0.55);

// Semitone interval dissonance weights (mod 12), exact match to `features_v10.py:_DISSONANCE_W_V10`
const DISSONANCE_W_V10 = [0.0, 1.0, 0.35, 0.0, 0.0, 0.1, 0.72, 0.0, 0.0, 0.0, 0.32, 1.0] as const;

// 12x12 pitch-class dissonance matrix
const PC_DISS_MAT_V10 = new Float32Array(144);
for (let i = 0; i < 12; i++) {
  for (let j = 0; j < 12; j++) {
    PC_DISS_MAT_V10[i * 12 + j] = DISSONANCE_W_V10[(((i - j) % 12) + 12) % 12];
  }
}

// 24 L2-normalized Major + Minor triad templates [24, 12], exact match to `features_v10.py:_TRIAD_TEMPLATES`
const TRIAD_TEMPLATES_V10 = new Float32Array(24 * 12);
{
  const invTriadNorm = 1.0 / Math.sqrt(1.0 * 1.0 + 0.85 * 0.85 + 0.9 * 0.9);
  for (let r = 0; r < 12; r++) {
    const maj = r * 12;
    TRIAD_TEMPLATES_V10[maj + r] = 1.0 * invTriadNorm;
    TRIAD_TEMPLATES_V10[maj + ((r + 4) % 12)] = 0.85 * invTriadNorm;
    TRIAD_TEMPLATES_V10[maj + ((r + 7) % 12)] = 0.9 * invTriadNorm;

    const min = (12 + r) * 12;
    TRIAD_TEMPLATES_V10[min + r] = 1.0 * invTriadNorm;
    TRIAD_TEMPLATES_V10[min + ((r + 3) % 12)] = 0.85 * invTriadNorm;
    TRIAD_TEMPLATES_V10[min + ((r + 7) % 12)] = 0.9 * invTriadNorm;
  }
}

function medianF32(arr: Float32Array): number {
  const n = arr.length;
  if (n === 0) return 0;
  const sorted = Float32Array.from(arr).sort();
  const mid = n >> 1;
  return (n & 1) === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

function inferEraV10(composer: string): number {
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

export function getStyleLatentV10(styleId: number, customZ?: Float32Array): Float32Array {
  if (customZ && customZ.length === OPUSLIN_V10_STYLE_DIM) return customZ;
  const sid = clamp(Math.round(styleId), 0, OPUSLIN_V10_NUM_STYLES - 1);
  return Float32Array.from(STYLE_PROTOS_V10[sid]);
}

export function computePriorCfgV10(effCfg: number): number {
  return Math.min(1.0 + 0.65 * (effCfg - 1.0), 1.55);
}

/**
 * Exact 1:1 TypeScript mirror of `features_v10.py:upgrade_score_v9_to_v10`.
 * Deterministic O(N) upgrade of v9 score tensors (`f144`, `bf96`) into v10 (`f160`, `bf104`).
 */
export function upgradeScoreV9ToV10(
  f144: Float32Array,
  bf96: Float32Array,
  quarter: ArrayLike<number>,
  spans: ReadonlyArray<readonly [number, number]>,
  noteBarIdx: ArrayLike<number>,
  nBars: number,
): { features: Float32Array; barFeatures: Float32Array } {
  const F9 = OPUSLIN_V9_FEATURE_DIM; // 144
  const F10 = OPUSLIN_V10_FEATURE_DIM; // 160
  const B9 = OPUSLIN_V9_BAR_FEATURE_DIM; // 96
  const B10 = OPUSLIN_V10_BAR_FEATURE_DIM; // 104
  const n = Math.floor(f144.length / F9);

  const f160 = new Float32Array(n * F10);
  const bf104 = new Float32Array(nBars * B10);

  for (let i = 0; i < n; i++) {
    f160.set(f144.subarray(i * F9, (i + 1) * F9), i * F10);
  }
  for (let m = 0; m < nBars; m++) {
    bf104.set(bf96.subarray(m * B9, (m + 1) * B9), m * B10);
  }

  const gCount = spans.length;
  if (n === 0 || nBars === 0 || gCount === 0) {
    return { features: f160, barFeatures: bf104 };
  }

  // Lossless recovery of pitch, duration (`2^(col16 * 2.5) - 0.05`), and v9 voice streams
  const pitch = new Float32Array(n);
  const pitchInt = new Int32Array(n);
  const pc = new Int32Array(n);
  const durQ = new Float32Array(n);
  const bSafe = new Int32Array(n);
  const streamId = new Uint8Array(n);

  for (let i = 0; i < n; i++) {
    const o9 = i * F9;
    const p = Math.round(f144[o9 + 0] * 24.0 + 60.0);
    const pi = clamp(Math.trunc(p), 0, 127);
    pitch[i] = p;
    pitchInt[i] = pi;
    pc[i] = pi % 12;
    durQ[i] = Math.max(0.02, Math.pow(2.0, clamp(f144[o9 + 16] * 2.5, -6.0, 5.0)) - 0.05);
    bSafe[i] = clamp(noteBarIdx[i], 0, nBars - 1);

    let bestS = 0;
    let bestV = f144[o9 + 128];
    for (let s = 1; s < 4; s++) {
      const v = f144[o9 + 128 + s];
      if (v > bestV) {
        bestV = v;
        bestS = s;
      }
    }
    streamId[i] = bestS;
  }

  const gQ = new Float64Array(gCount);
  const gBar = new Int32Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const s = spans[g][0];
    gQ[g] = quarter[s];
    gBar[g] = bSafe[s];
  }

  // ------------------------------------------------------------------
  // 1. Active Polyphonic Pitch-Class Pool, Cross-Voice Dissonance,
  //    Chord Rank, Repeated-Pitch Rearticulation, & Bass PC Tracking
  // ------------------------------------------------------------------
  const instChroma = new Float32Array(gCount * 12);
  const gBassPc = new Int32Array(gCount).fill(-1);
  const gBassChange = new Float32Array(gCount);
  const crossDiss = new Float32Array(n);
  const chordRank = new Float32Array(n);
  const repPitchCue = new Float32Array(n);

  const heldEndQ = new Float64Array(128).fill(-1e6);
  const lastOnsetQ = new Float64Array(128).fill(-1e6);
  const heldPcW = new Float32Array(12);
  const curPcW = new Float32Array(12);
  const combPcW = new Float32Array(12);
  let prevBassPc = -1;

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const qg = gQ[g];
    const k = e - s;

    heldPcW.fill(0);
    for (let hp = 0; hp < 128; hp++) {
      if (heldEndQ[hp] > qg + 0.03) {
        const rem = Math.min(1.5, heldEndQ[hp] - qg);
        heldPcW[hp % 12] += 0.35 + 0.3 * rem;
      }
    }

    if (k > 1) {
      const orderP = new Array<number>(k);
      for (let j = 0; j < k; j++) orderP[j] = j;
      orderP.sort((a, b) => pitch[s + a] - pitch[s + b]);
      const denom = k - 1;
      for (let rIdx = 0; rIdx < k; rIdx++) {
        chordRank[s + orderP[rIdx]] = 2.0 * (rIdx / denom) - 1.0;
      }
    }

    curPcW.fill(0);
    let minP = 128;
    let minPPc = -1;
    for (let i = s; i < e; i++) {
      const pi = pitchInt[i];
      const pci = pc[i];
      const wi = 0.55 + 0.45 * Math.min(2.0, durQ[i]);
      curPcW[pci] += wi;
      if (pi < minP) {
        minP = pi;
        minPPc = pci;
      }
      const dtSame = qg - lastOnsetQ[pi];
      if (dtSame > 0.0 && dtSame <= 2.5) {
        repPitchCue[i] = Math.exp(-dtSame / 0.5);
      }
    }

    let combTot = 0.0;
    const gChromaOff = g * 12;
    for (let c = 0; c < 12; c++) {
      const v = curPcW[c] + heldPcW[c];
      combPcW[c] = v;
      instChroma[gChromaOff + c] = v;
      combTot += v;
    }

    for (let i = s; i < e; i++) {
      const pci = pc[i];
      const wi = 0.55 + 0.45 * Math.min(2.0, durQ[i]);
      const otherTot = Math.max(0.0, combTot - wi);
      if (otherTot > 0.05) {
        const dissRow = pci * 12;
        let maxD = 0.0;
        let dot = 0.0;
        for (let c = 0; c < 12; c++) {
          const ov = c === pci ? Math.max(0.0, combPcW[c] - wi) : combPcW[c];
          const d = PC_DISS_MAT_V10[dissRow + c];
          if (ov > 0.08 && d > maxD) maxD = d;
          dot += d * ov;
        }
        const meanD = dot / (otherTot + 1e-5);
        crossDiss[i] = clamp(0.55 * maxD + 0.45 * meanD, 0.0, 1.0);
      }
    }

    if (minP < 58 && minPPc >= 0) {
      gBassPc[g] = minPPc;
      if (prevBassPc >= 0 && minPPc !== prevBassPc) {
        const hsG = f144[s * F9 + 116];
        const acG = f144[s * F9 + 123];
        gBassChange[g] = clamp(0.45 + 0.35 * hsG + 0.45 * acG, 0.0, 1.0);
      }
      prevBassPc = minPPc;
    }

    for (let i = s; i < e; i++) {
      const pi = pitchInt[i];
      const endI = qg + durQ[i];
      if (endI > heldEndQ[pi]) heldEndQ[pi] = endI;
      lastOnsetQ[pi] = qg;
    }
  }

  // ------------------------------------------------------------------
  // 2. Beat-Window Local Chord Chroma [G, 12], Bidirectional Key Center,
  //    Harmonic Tension, & Forward Tension Resolution Pull (O(G)!)
  // ------------------------------------------------------------------
  const chordChroma = new Float32Array(gCount * 12);
  const acc = new Float32Array(12);
  let loC = 0;
  let hiC = 0;
  for (let g = 0; g < gCount; g++) {
    const qg = gQ[g];
    const bg = gBar[g];
    while (loC < gCount && gQ[loC] < qg - 0.9) loC++;
    while (hiC < gCount && gQ[hiC] <= qg + 0.9) hiC++;
    acc.fill(0);
    for (let j = loC; j < hiC; j++) {
      const wBar = gBar[j] === bg ? 1.0 : 0.25;
      const dt = Math.abs(gQ[j] - qg);
      const w = wBar * Math.exp(-dt / 0.6);
      const jOff = j * 12;
      for (let c = 0; c < 12; c++) acc[c] += instChroma[jOff + c] * w;
    }
    let mx = 0.0;
    for (let c = 0; c < 12; c++) {
      if (acc[c] > mx) mx = acc[c];
    }
    if (mx > 1e-5) {
      const invMx = 1.0 / mx;
      const gOff = g * 12;
      for (let c = 0; c < 12; c++) chordChroma[gOff + c] = acc[c] * invMx;
    }
  }

  // Bidirectional exponential tonal-center chroma (tau = 12q)
  const keyCtx = new Float32Array(gCount * 12);
  const curK = new Float32Array(12);
  for (let g = 0; g < gCount; g++) {
    if (g > 0) {
      const dq = Math.max(0.0, gQ[g] - gQ[g - 1]);
      const dec = Math.exp(-dq / 12.0);
      for (let c = 0; c < 12; c++) curK[c] *= dec;
    }
    const gOff = g * 12;
    for (let c = 0; c < 12; c++) {
      curK[c] += chordChroma[gOff + c];
      keyCtx[gOff + c] = curK[c];
    }
  }
  curK.fill(0);
  for (let g = gCount - 1; g >= 0; g--) {
    if (g + 1 < gCount) {
      const dq = Math.max(0.0, gQ[g + 1] - gQ[g]);
      const dec = Math.exp(-dq / 12.0);
      for (let c = 0; c < 12; c++) curK[c] *= dec;
    }
    const gOff = g * 12;
    let norm2 = 0.0;
    for (let c = 0; c < 12; c++) {
      curK[c] += chordChroma[gOff + c];
      const v = keyCtx[gOff + c] + curK[c];
      keyCtx[gOff + c] = v;
      norm2 += v * v;
    }
    const invN = 1.0 / Math.max(1e-5, Math.sqrt(norm2));
    for (let c = 0; c < 12; c++) keyCtx[gOff + c] *= invN;
  }

  const ccL2 = new Float32Array(gCount * 12);
  const gTension = new Float32Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const gOff = g * 12;
    let norm2 = 0.0;
    let ccSum = 0.0;
    for (let c = 0; c < 12; c++) {
      const v = chordChroma[gOff + c];
      norm2 += v * v;
      ccSum += v;
    }
    const invN = 1.0 / Math.max(1e-5, Math.sqrt(norm2));
    let keyDot = 0.0;
    for (let c = 0; c < 12; c++) {
      const u = chordChroma[gOff + c] * invN;
      ccL2[gOff + c] = u;
      keyDot += u * keyCtx[gOff + c];
    }

    let triadSim = -1e9;
    for (let t = 0; t < 24; t++) {
      const tOff = t * 12;
      let d = 0.0;
      for (let c = 0; c < 12; c++) d += ccL2[gOff + c] * TRIAD_TEMPLATES_V10[tOff + c];
      if (d > triadSim) triadSim = d;
    }
    const chromDist = clamp(1.0 - keyDot, 0.0, 1.0);

    let quad = 0.0;
    for (let a = 0; a < 12; a++) {
      const ca = chordChroma[gOff + a];
      if (ca === 0) continue;
      const row = a * 12;
      let inner = 0.0;
      for (let b = 0; b < 12; b++) inner += PC_DISS_MAT_V10[row + b] * chordChroma[gOff + b];
      quad += ca * inner;
    }
    const safeSum = Math.max(1e-5, ccSum);
    const chordDiss = clamp((quad / (safeSum * safeSum)) * 2.8, 0.0, 1.0);

    gTension[g] = clamp(
      0.45 * chordDiss + 0.35 * chromDist + 0.2 * clamp(1.0 - triadSim, 0.0, 1.0),
      0.0,
      1.0,
    );
  }

  // Forward tension resolution pull
  const gTensDelta = new Float32Array(gCount);
  let nxtJ = 0;
  for (let g = 0; g < gCount; g++) {
    const qg = gQ[g];
    if (nxtJ < g + 1) nxtJ = g + 1;
    while (nxtJ + 1 < gCount && gQ[nxtJ] - qg < 0.5) nxtJ++;
    if (nxtJ < gCount) {
      gTensDelta[g] = clamp(gTension[nxtJ] - gTension[g], -1.0, 1.0);
    }
  }

  // ------------------------------------------------------------------
  // 3. Harmonic Cadence Strength, 2-Beat Cadence Anticipation,
  //    True Structural Phrase Boundary & Signed Phrase Arch (O(G)!)
  // ------------------------------------------------------------------
  const gDurMax = new Float32Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let mx = durQ[s];
    for (let i = s + 1; i < e; i++) {
      if (durQ[i] > mx) mx = durQ[i];
    }
    gDurMax[g] = mx;
  }
  const medDur = Math.max(0.25, medianF32(gDurMax));

  const gCadence = new Float32Array(gCount);
  const gStructBnd = new Float32Array(gCount);
  let lastBpc = -1;
  let prevTBeat = 0.0;
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let vToIBass = 0.0;
    const bpc = gBassPc[g];
    if (bpc >= 0) {
      if (lastBpc >= 0) {
        const iv = (((lastBpc - bpc) % 12) + 12) % 12;
        if (iv === 7) vToIBass = 1.0;
        else if (iv === 5) vToIBass = 0.65;
      }
      lastBpc = bpc;
    }

    const tDrop = Math.max(0.0, prevTBeat - gTension[g]);
    prevTBeat = 0.65 * prevTBeat + 0.35 * gTension[g];

    const longArr = clamp((gDurMax[g] / medDur - 1.2) / 1.8, 0.0, 1.0);
    let restG = 0.0;
    let fermG = 0.0;
    let slendG = 0.0;
    let cadXml = 0.0;
    let bnd7 = 0.0;
    for (let i = s; i < e; i++) {
      const o9 = i * F9;
      const fr = clamp(f144[o9 + 61] * 2.8, 0.0, 1.0);
      if (fr > restG) restG = fr;
      if (f144[o9 + 58] > fermG) fermG = f144[o9 + 58];
      if (f144[o9 + 54] > slendG) slendG = f144[o9 + 54];
      if (f144[o9 + 99] > cadXml) cadXml = f144[o9 + 99];
      if (f144[o9 + 103] > cadXml) cadXml = f144[o9 + 103];
      if (f144[o9 + 125] > bnd7) bnd7 = f144[o9 + 125];
    }

    const harmCad = clamp(0.55 * vToIBass * (0.45 + 1.5 * tDrop) + 0.45 * cadXml, 0.0, 1.0);
    const cadVal = Math.max(
      harmCad,
      clamp(0.5 * longArr + 0.45 * restG + 0.35 * tDrop, 0.0, 1.0),
      0.9 * fermG,
    );
    gCadence[g] = clamp(cadVal, 0.0, 1.0);

    const sb = Math.max(
      bnd7,
      gCadence[g],
      clamp(0.55 * restG + 0.35 * longArr + 0.3 * slendG, 0.0, 1.0),
    );
    gStructBnd[g] = clamp(sb, 0.0, 1.0);
  }

  gCadence[gCount - 1] = Math.max(gCadence[gCount - 1], 0.9);
  gStructBnd[gCount - 1] = 1.0;

  // 2-beat lookahead cadence anticipation
  const gCadAntic = new Float32Array(gCount);
  let hiA = 0;
  for (let g = 0; g < gCount; g++) {
    const qg = gQ[g];
    if (hiA < g) hiA = g;
    while (hiA < gCount && gQ[hiA] <= qg + 3.0) hiA++;
    let bestA = 0.0;
    for (let j = g; j < hiA; j++) {
      const val = gCadence[j] * Math.exp(-(gQ[j] - qg) / 1.5);
      if (val > bestA) bestA = val;
    }
    gCadAntic[g] = bestA;
  }

  // Signed structural phrase arch [-1, +1]
  const phrEnds: number[] = [];
  let lastPq = -100.0;
  for (let g = 0; g < gCount; g++) {
    if (gStructBnd[g] >= 0.52 && gQ[g] - lastPq >= 3.0) {
      phrEnds.push(g);
      lastPq = gQ[g];
    }
  }
  if (phrEnds.length === 0 || phrEnds[phrEnds.length - 1] !== gCount - 1) {
    phrEnds.push(gCount - 1);
  }

  const gPhrArch = new Float32Array(gCount);
  let startG = 0;
  for (let pi = 0; pi < phrEnds.length; pi++) {
    const endG = phrEnds[pi];
    const q0 = gQ[startG];
    const q1 = gQ[endG];
    const spanQ = Math.max(0.25, q1 - q0);
    for (let g = startG; g <= endG; g++) {
      const pos01 = (gQ[g] - q0) / spanQ;
      gPhrArch[g] = clamp(2.0 * pos01 - 1.0, -1.0, 1.0);
    }
    startG = endG + 1;
  }

  // ------------------------------------------------------------------
  // 4. Voice-Leading Suspensions & Stepwise Resolutions (O(N)!)
  // ------------------------------------------------------------------
  const isSusp = new Float32Array(n);
  const stepRes = new Float32Array(n);

  const prevStreamDiss = new Float32Array(4);
  const prevStreamSusp = new Float32Array(4);
  const prevStreamTens = new Float32Array(4);
  const nextDSeen = new Uint8Array(4);
  const nextDBuf = new Float32Array(4);
  const nextSBuf = new Float32Array(4);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const tg = gTension[g];
    nextDSeen.fill(0);
    nextDBuf.fill(0);
    nextSBuf.fill(0);

    for (let i = s; i < e; i++) {
      const o9 = i * F9;
      const v = streamId[i];
      const pSemi = f144[o9 + 134] * 12.0;
      const nSemi = f144[o9 + 135] * 12.0;
      const cd = crossDiss[i];

      const resolvesStepNext = (nSemi >= -2.5 && nSemi <= -0.5) || (nSemi >= 0.5 && nSemi <= 1.5);
      const isPrepared = Math.abs(pSemi) <= 0.2;
      const isAppoggLeap = Math.abs(pSemi) >= 2.5;

      if (cd >= 0.3 && resolvesStepNext) {
        if (isPrepared) isSusp[i] = clamp(0.55 + 0.45 * cd, 0.0, 1.0);
        else if (isAppoggLeap) isSusp[i] = clamp(0.4 + 0.45 * cd, 0.0, 0.9);
        else isSusp[i] = clamp(0.25 + 0.35 * cd, 0.0, 0.7);
      } else if (cd >= 0.6 && tg >= 0.35) {
        isSusp[i] = clamp(0.35 * cd, 0.0, 0.45);
      }

      const absPSemi = Math.abs(pSemi);
      const cameByStep = absPSemi >= 0.5 && absPSemi <= 2.5;
      const prevS = prevStreamSusp[v];
      const prevD = prevStreamDiss[v];
      const prevT = prevStreamTens[v];
      const dissDrop = Math.max(0.0, prevD - cd);
      const tensDrop = Math.max(0.0, prevT - tg);
      if (cameByStep && (prevS >= 0.25 || dissDrop >= 0.2 || tensDrop >= 0.12)) {
        stepRes[i] = clamp(0.55 * prevS + 0.45 * dissDrop + 0.35 * tensDrop, 0.0, 1.0);
      }

      if (!nextDSeen[v] || cd > nextDBuf[v]) nextDBuf[v] = cd;
      if (!nextDSeen[v] || isSusp[i] > nextSBuf[v]) nextSBuf[v] = isSusp[i];
      nextDSeen[v] = 1;
    }

    for (let v = 0; v < 4; v++) {
      if (nextDSeen[v]) {
        prevStreamDiss[v] = nextDBuf[v];
        prevStreamSusp[v] = nextSBuf[v];
        prevStreamTens[v] = tg;
      }
    }
  }

  // ------------------------------------------------------------------
  // 5. Voice-Lead Priority, Leaps, & Metric Syncopation Cue (O(N)!)
  // ------------------------------------------------------------------
  const voiceLeadPrio = new Float32Array(n);
  const sameLeap = new Float32Array(n);
  const nextLeap = new Float32Array(n);
  const syncopation = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const o9 = i * F9;
    const st = streamId[i];
    const cant = f144[o9 + 132];
    const isBassAnchor = st === 3 && cant < 0.65 ? 1.0 : 0.0;
    const isInnerAccom = (st === 1 || st === 2) && cant < 0.4 ? 1.0 : 0.0;
    voiceLeadPrio[i] = clamp(
      0.55 * (2.0 * cant - 1.0) +
        0.25 * f144[o9 + 133] +
        0.25 * (f144[o9 + 35] - 0.5) -
        0.35 * isBassAnchor -
        0.2 * isInnerAccom,
      -1.0,
      1.0,
    );

    sameLeap[i] = clamp(Math.abs(f144[o9 + 134]), 0.0, 1.5);
    nextLeap[i] = clamp(Math.abs(f144[o9 + 135]), 0.0, 1.5);

    const qi = quarter[i];
    const fracBeat = ((qi % 1.0) + 1.0) % 1.0;
    const isOffSub = fracBeat > 0.15 && fracBeat < 0.85;
    const crossesBeat = Math.floor(qi + durQ[i] - 1e-3) > Math.floor(qi + 1e-3);
    const beatIn2 = ((Math.floor(qi + 1e-3) % 2.0) + 2.0) % 2.0;
    const isWeakBeat = !isOffSub && beatIn2 > 0.5 && durQ[i] >= 1.25;
    syncopation[i] =
      isOffSub && crossesBeat ? 1.0 : isOffSub && durQ[i] >= 0.45 ? 0.55 : isWeakBeat ? 0.4 : 0.0;
  }

  // ------------------------------------------------------------------
  // 6. Bar-Level Aggregates (`bf104[:, 96..103]`)
  // ------------------------------------------------------------------
  const bCad = new Float32Array(nBars);
  const bHarmRhy = new Float32Array(nBars);
  const bTensSum = new Float32Array(nBars);
  const bGCnt = new Float32Array(nBars);
  const bSuspSum = new Float32Array(nBars);
  const bSyncSum = new Float32Array(nBars);
  const bNCnt = new Float32Array(nBars);

  for (let g = 0; g < gCount; g++) {
    const bm = gBar[g];
    if (gCadence[g] > bCad[bm]) bCad[bm] = gCadence[g];
    bTensSum[bm] += gTension[g];
    bGCnt[bm] += 1.0;
    if (g > 0 && gBar[g - 1] === bm) {
      let simPrev = 0.0;
      const gOff = g * 12;
      const pOff = (g - 1) * 12;
      for (let c = 0; c < 12; c++) simPrev += ccL2[gOff + c] * ccL2[pOff + c];
      bHarmRhy[bm] += Math.max(0.0, 1.0 - simPrev);
    }
  }

  for (let i = 0; i < n; i++) {
    const bm = bSafe[i];
    bNCnt[bm] += 1.0;
    bSuspSum[bm] += Math.max(isSusp[i], stepRes[i]);
    bSyncSum[bm] += syncopation[i];
  }

  const bTensMean = new Float32Array(nBars);
  for (let m = 0; m < nBars; m++) {
    bTensMean[m] = bTensSum[m] / Math.max(1.0, bGCnt[m]);
  }

  for (let m = 0; m < nBars; m++) {
    const o10 = m * B10;
    const o9 = m * B9;
    const harmRhy = clamp(bHarmRhy[m] / 3.0, 0.0, 1.0);
    const suspDens = bSuspSum[m] / Math.max(1.0, bNCnt[m]);
    const syncDens = bSyncSum[m] / Math.max(1.0, bNCnt[m]);
    const secNov = bf96[o9 + 87];
    const clmP = Math.max(0.0, bf96[o9 + 67]);
    const codaA = bf96[o9 + 91];

    bf104[o10 + 96] = bCad[m];
    bf104[o10 + 97] = bCad[Math.min(nBars - 1, m + 1)];
    bf104[o10 + 98] = harmRhy;
    bf104[o10 + 99] = bTensMean[m];
    bf104[o10 + 100] = clamp(bTensMean[m] - bTensMean[Math.max(0, m - 1)], -1.0, 1.0);
    bf104[o10 + 101] = suspDens;
    bf104[o10 + 102] = syncDens;
    bf104[o10 + 103] = clamp(0.4 * bCad[m] + 0.3 * secNov + 0.2 * clmP + 0.3 * codaA, 0.0, 1.0);
  }

  // ------------------------------------------------------------------
  // 7. Populate `f160[:, 144..159]`
  // ------------------------------------------------------------------
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const tVal = gTension[g];
    const tdVal = gTensDelta[g];
    const caVal = gCadAntic[g];
    const sbVal = gStructBnd[g];
    const paVal = gPhrArch[g];
    const bcVal = gBassChange[g];
    for (let i = s; i < e; i++) {
      const o = i * F10;
      f160[o + 144] = tVal;
      f160[o + 145] = tdVal;
      f160[o + 146] = caVal;
      f160[o + 147] = sbVal;
      f160[o + 148] = paVal;
      f160[o + 149] = isSusp[i];
      f160[o + 150] = stepRes[i];
      f160[o + 151] = voiceLeadPrio[i];
      f160[o + 152] = chordRank[i];
      f160[o + 153] = crossDiss[i];
      f160[o + 154] = repPitchCue[i];
      f160[o + 155] = sameLeap[i];
      f160[o + 156] = nextLeap[i];
      f160[o + 157] = syncopation[i];
      f160[o + 158] = bcVal;
      f160[o + 159] = bf104[bSafe[i] * B10 + 96];
    }
  }

  for (let i = 0; i < f160.length; i++) if (!Number.isFinite(f160[i])) f160[i] = 0;
  for (let i = 0; i < bf104.length; i++) if (!Number.isFinite(bf104[i])) bf104[i] = 0;

  return { features: f160, barFeatures: bf104 };
}

export interface OpuslinV10Extracted {
  features: Float32Array; // [N, 160]
  barFeatures: Float32Array; // [M, 104]
  noteBarIdx: Int16Array; // [N]
  barFirstOcc: Int16Array; // [M] (-1 if novel, < m if recurring)
  barSectionId: Int16Array; // [M]
  phraseId: Int16Array; // [N]
  nBars: number;
  gid: Int32Array; // [N]
  spans: Array<[number, number]>;
}

/**
 * Extract full 160-dim v10 note features + 104-dim whole-piece architectural/macro-breath bar features.
 */
export function extractOpuslinV10Features(score: ModelScore): OpuslinV10Extracted {
  const v9 = extractOpuslinV9Features(score);
  const {
    features: f144,
    barFeatures: bf96,
    noteBarIdx,
    barFirstOcc,
    barSectionId,
    phraseId,
    nBars,
    gid,
    spans,
  } = v9;
  const n = score.notes.length;
  const quarter = new Float64Array(n);
  for (let i = 0; i < n; i++) quarter[i] = Math.fround(score.notes[i].quarter);

  const { features, barFeatures } = upgradeScoreV9ToV10(
    f144,
    bf96,
    quarter,
    spans,
    noteBarIdx,
    nBars,
  );
  return {
    features,
    barFeatures,
    noteBarIdx,
    barFirstOcc,
    barSectionId,
    phraseId,
    nBars,
    gid,
    spans,
  };
}

const ROPE_V10_INV_T = new Float32Array(8);
for (let i = 0; i < 8; i++) ROPE_V10_INV_T[i] = 1.0 / Math.pow(500.0, (i * 2) / 16.0);
const ROPE_V10_INV_P = new Float32Array(6);
for (let i = 0; i < 6; i++) ROPE_V10_INV_P[i] = 1.0 / Math.pow(32.0, (i * 2) / 12.0);
const ROPE_V10_INV_I = new Float32Array(2);
for (let i = 0; i < 2; i++) ROPE_V10_INV_I[i] = 1.0 / Math.pow(256.0, (i * 2) / 4.0);

export function buildDualBand2DRoPEV10(
  notes: ModelScore['notes'],
  features160: Float32Array,
  start: number,
  end: number,
): { cos: Float32Array; sin: Float32Array } {
  const L = end - start;
  const cos = new Float32Array(L * 16);
  const sin = new Float32Array(L * 16);
  const q0 = notes[start]?.quarter ?? 0;
  for (let i = 0; i < L; i++) {
    const qRel = Math.max(0, Math.min(4096, (notes[start + i]?.quarter ?? q0) - q0)) * 4.0;
    const pRel = features160[(start + i) * OPUSLIN_V10_FEATURE_DIM] * 12.0;
    const base = i * 16;
    for (let k = 0; k < 8; k++) {
      cos[base + k] = Math.cos(qRel * ROPE_V10_INV_T[k]);
      sin[base + k] = Math.sin(qRel * ROPE_V10_INV_T[k]);
    }
    for (let k = 0; k < 6; k++) {
      cos[base + 8 + k] = Math.cos(pRel * ROPE_V10_INV_P[k]);
      sin[base + 8 + k] = Math.sin(pRel * ROPE_V10_INV_P[k]);
    }
    for (let k = 0; k < 2; k++) {
      cos[base + 14 + k] = Math.cos(i * ROPE_V10_INV_I[k]);
      sin[base + 14 + k] = Math.sin(i * ROPE_V10_INV_I[k]);
    }
  }
  return { cos, sin };
}

export function buildDualBand2DRoPEFromArraysV10(
  quarter: ArrayLike<number>,
  features160: Float32Array,
  start: number,
  end: number,
): { cos: Float32Array; sin: Float32Array } {
  const L = end - start;
  const cos = new Float32Array(L * 16);
  const sin = new Float32Array(L * 16);
  const q0 = quarter[start] ?? 0;
  for (let i = 0; i < L; i++) {
    const qRel = Math.max(0, Math.min(4096, (quarter[start + i] ?? q0) - q0)) * 4.0;
    const pRel = features160[(start + i) * OPUSLIN_V10_FEATURE_DIM] * 12.0;
    const base = i * 16;
    for (let k = 0; k < 8; k++) {
      cos[base + k] = Math.cos(qRel * ROPE_V10_INV_T[k]);
      sin[base + k] = Math.sin(qRel * ROPE_V10_INV_T[k]);
    }
    for (let k = 0; k < 6; k++) {
      cos[base + 8 + k] = Math.cos(pRel * ROPE_V10_INV_P[k]);
      sin[base + 8 + k] = Math.sin(pRel * ROPE_V10_INV_P[k]);
    }
    for (let k = 0; k < 2; k++) {
      cos[base + 14 + k] = Math.cos(i * ROPE_V10_INV_I[k]);
      sin[base + 14 + k] = Math.sin(i * ROPE_V10_INV_I[k]);
    }
  }
  return { cos, sin };
}

export function isBarCadenceAnchorV10(barFeatures104: Float32Array, m: number): boolean {
  const o = m * OPUSLIN_V10_BAR_FEATURE_DIM;
  return (
    barFeatures104[o + 96] >= ANCHOR_THR_40 ||
    barFeatures104[o + 103] >= ANCHOR_THR_40 ||
    barFeatures104[o + 67] >= ANCHOR_THR_55
  );
}

/**
 * Construct 3-edge Whole-Piece Architectural Form Graph `[3, M, M]` for ONNX/WASM,
 * matching `model_v10.py:build_bar_form_edges_v10` bit-for-bit:
 *   - Edge 0: `theme_recurrence_link` (same canonical thematic root & `|i - j| >= 6`)
 *   - Edge 1: `same_section_link` (`barSectionId[i] === barSectionId[j]`)
 *   - Edge 2: `cadence_breath_anchor_link` (`(isAnchor[i] && isAnchor[j]) || (isAnchor[j] && |i - j| <= 4)`)
 */
export function buildBarFormEdgesV10(
  barFirstOcc: ArrayLike<number>,
  barSectionId: ArrayLike<number>,
  nBars: number,
  barFeatures104?: Float32Array,
): Float32Array {
  const root = computeBarThemeRootsV9(barFirstOcc, nBars);
  const mm = nBars * nBars;
  const out = new Float32Array(OPUSLIN_V10_NUM_BAR_EDGES * mm);
  const hasBf = Boolean(
    barFeatures104 && barFeatures104.length >= nBars * OPUSLIN_V10_BAR_FEATURE_DIM,
  );
  const isAnchor = hasBf ? new Uint8Array(nBars) : null;
  if (isAnchor && barFeatures104) {
    for (let m = 0; m < nBars; m++) {
      isAnchor[m] = isBarCadenceAnchorV10(barFeatures104, m) ? 1 : 0;
    }
  }

  for (let i = 0; i < nBars; i++) {
    const ri = root[i];
    const si = barSectionId[i];
    const ai = isAnchor ? isAnchor[i] : 0;
    const row = i * nBars;
    for (let j = 0; j < nBars; j++) {
      const dm = Math.abs(i - j);
      if (ri === root[j] && dm >= 6) out[row + j] = 1.0;
      if (si === barSectionId[j]) out[mm + row + j] = 1.0;
      if (isAnchor) {
        const aj = isAnchor[j];
        if (aj && (ai || dm <= 4)) out[2 * mm + row + j] = 1.0;
      } else if (dm <= 2) {
        out[2 * mm + row + j] = 1.0;
      }
    }
  }
  return out;
}

/**
 * Construct the 8-edge Polyphonic Musical Graph `[8, L, L]` for ONNX/WASM fallback
 * (bit-identical topology to v9, reading 160-dim v10 note features).
 */
export function buildMusicalGraphEdgesV10(
  gid: Int32Array,
  features160: Float32Array,
  noteBarIdx: Int16Array,
  winPhraseIdx: Int32Array,
  start: number,
  end: number,
  scratch?: Float32Array,
): Float32Array {
  const L = end - start;
  const ll = L * L;
  const total = OPUSLIN_V10_NUM_EDGES * ll;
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
    const o = (start + i) * OPUSLIN_V10_FEATURE_DIM;
    gArr[i] = gid[start + i] - g0;
    hUp[i] = features160[o + 76] > 0 ? 1 : 0;
    isMel[i] = features160[o + 35] > 0.85 ? 1 : 0;
    bArr[i] = noteBarIdx[start + i];
    let bestS = 0;
    let bestV = features160[o + 128];
    for (let s = 1; s < 4; s++) {
      const v = features160[o + 128 + s];
      if (v > bestV) {
        bestV = v;
        bestS = s;
      }
    }
    sArr[i] = bestS;
    cHi[i] = features160[o + 132] >= 0.45 ? 1 : 0;
    oHi[i] = features160[o + 141] > 0.05 ? 1 : 0;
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

function clampPred12V10(muFinal: Float32Array, x: Float32Array, L: number): Float32Array {
  const out = new Float32Array(L * OPUSLIN_V10_TARGET_DIM);
  for (let i = 0; i < L; i++) {
    const off = i * OPUSLIN_V10_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V10_TARGET_DIM; c++) {
      let val = muFinal[off + c] + x[off + c] / RESIDUAL_SCALE_V10[c];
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
 * OpuslinRubato v10 True 4-Voice Polyphonic Performance Decoder + Joint OrnamentNetV10 Context Builder.
 */
export function decodeOpuslinV10Performance(
  score: ModelScore,
  pred12: Float32Array,
  spans: Array<[number, number]>,
  features160: Float32Array,
  globalTempoBias = 0.0,
  barFeatures104?: Float32Array,
  nBars = 0,
  styleId = 0,
  streamTempoAnchor?: StreamingTempoAnchor,
  noteBarIdx?: Int16Array,
  macroPlan?: Float32Array | null,
): { performance: Performance; writtenDurArr: Float64Array; tempoAnchor: StreamingTempoAnchor } {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;
  const T = OPUSLIN_V10_TARGET_DIM;
  const F = OPUSLIN_V10_FEATURE_DIM;
  const B10 = OPUSLIN_V10_BAR_FEATURE_DIM;

  let calScale = 1.0;
  let calResult: TempoCalibrationResult | null = null;
  if (barFeatures104 && nBars > 0) {
    const f80View = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) f80View.set(features160.subarray(i * F, i * F + 80), i * 80);
    const bf36View = new Float32Array(nBars * 36);
    for (let m = 0; m < nBars; m++)
      bf36View.set(barFeatures104.subarray(m * B10, m * B10 + 36), m * 36);
    calResult = calibrateConcertTempo(score, f80View, bf36View, nBars);
    if (calResult?.applied) calScale = calResult.scale;
  }

  const streamId = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * F + 128;
    let bestS = 0;
    let bestV = features160[o];
    for (let s = 1; s < 4; s++) {
      if (features160[o + s] > bestV) {
        bestV = features160[o + s];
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
      if (nt.notation?.[4] || (features160[fOff + 58] > 0.5 && !nt.fermataRest)) {
        gHold[g] = 1;
      } else if (nt.fermataRest) {
        gFermataRest[g] = 1;
      }
      if (
        (nt.tempoWords && (nt.tempoWords[2] !== 0 || nt.tempoWords[3] !== 0)) ||
        Math.abs(features160[fOff + 50]) > 0.05 ||
        Math.abs(features160[fOff + 51]) > 0.05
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

  const effMedBpm = calResult ? calResult.scoreMedBpm * calScale : undefined;
  const clampedBias = clampStyledTempoBias(
    globalTempoBias,
    OPUSLIN_V10_GLOBAL_TEMPO_BIAS_MAX,
    effMedBpm,
    calResult?.predBpm,
    calResult?.sigmaOct,
  );
  const styleDurMul = Math.pow(2, -clampedBias);
  const hasStyledTempo = styleId !== 0 || Math.abs(clampedBias) > 1e-4;
  const loMul = hasStyledTempo ? 0.76 : 0.82;
  const hiMul = hasStyledTempo ? 1.3 : 1.22;
  const targetTotal =
    writtenTotal > 0
      ? clamp(writtenTotal * styleDurMul + extraHoldSec, loMul * writtenTotal, hiMul * writtenTotal)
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
    // Keep the anchored W0 piece-wide tempo scale uniform across all streaming windows so
    // committed prefixes (`[0..256)` on W0, `[0..1024)` on W1, `[0..1792)` on W2, ...) have
    // 0.0 ms clock drift and 0.0% speed kink across every streaming hot-replace!
    prefixNatScale = streamTempoAnchor.natScale;
    tailNatScale = prefixNatScale;
    const prefixEvenScale = streamTempoAnchor.evenScale;
    const prefixExprScale = streamTempoAnchor.exprScale;
    for (let g = 0; g < gCount; g++) {
      gTimeNat[g] = leadIn + gTimeNat[g] * prefixNatScale;
      gTimeEven[g] = leadIn + gTimeEven[g] * prefixEvenScale;
      gTimeExpr[g] = leadIn + gTimeExpr[g] * prefixExprScale;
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

  // True 4-stream independent onset gaps (Soprano / Alto / Tenor / Bass)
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

  const era = inferEraV10(score.composer || '');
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
      e - s >= 2 && (features160[s * F + 80] > 0.5 || Math.abs(features160[s * F + 68]) > 0.5);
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
      const cant = features160[fOff + 132];
      const isOrnHost =
        (nt.ornamentKind ?? 0) > 0 || (nt.notation?.[0] ?? 0) > 0 || features160[fOff + 59] > 0.5;
      const isFastOrOrn =
        nt.length <= 0.25 ||
        (nt.notation?.[8] ?? 0) > 0 ||
        isOrnHost ||
        features160[fOff + 67] > 0.5 ||
        features160[fOff + 60] > 0.5;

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
      // Guard 0.90 host-duration floor ONLY for unfolded trills (kind === 1, >= 0.5q); turns, mordents,
      // and short ornaments keep v10's accurate neural articulation prediction!
      const isUnfoldedTrillHost =
        (nt.ornamentKind === 1 || (nt.ornamentKind === undefined && (nt.notation?.[0] ?? 0) > 0)) &&
        nt.length >= 0.5;
      if (isUnfoldedTrillHost) artFactor = Math.max(artFactor, 0.9);
      const isSlurLegato =
        Boolean((nt.slurBeam?.[0] || nt.slurBeam?.[1]) && !nt.slurBeam?.[2]) &&
        !nt.notation?.[3] &&
        !nt.notation?.[8];
      const predPed = clamp(pred12[off + 5], 0, 1);
      if (isSlurLegato && predPed < 0.2 && nt.length >= 0.125) {
        artFactor = Math.max(artFactor, nt.length >= 0.5 ? 0.92 : 0.9);
      }
      const dur = clamp(writtenDurSec * artFactor, 0.02, Math.max(0.06, writtenDurSec * 2.4));

      const rawVel = pred12[off + 0] * 32 + 64 + gVelShift[g];
      const vel = clamp(Math.round(rawVel), 12, 125);
      outNotes[i] = { p: nt.p, scoreTime: nt.s, s: start, d: dur, v: vel };

      if (isOrnHost) {
        if (!ornamentContext) ornamentContext = {};
        const bi = noteBarIdx && nBars > 0 ? clamp(noteBarIdx[i], 0, nBars - 1) : 0;
        const mpBase = macroPlan && nBars > 0 ? bi * OPUSLIN_V10_BAR_TARGET_DIM : -1;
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
            ? clamp(0.55 * -macroPlan![mpBase + 8] - 0.35 * features160[fOff + 99], -1.45, 1.45)
            : clamp(-0.2 * features160[fOff + 99], -1.45, 1.45);
        const bClm =
          barFeatures104 && nBars > 0
            ? barFeatures104[bi * B10 + 67]
            : Math.max(0, pred12[off + 11]);
        const bOcc = features160[fOff + 142];
        const bOrnD = barFeatures104 && nBars > 0 ? barFeatures104[bi * B10 + 94] : 0.15;
        ornamentContext[i] = [
          clamp(pred12[off + 11], -1.0, 1.0),
          clamp(features160[fOff + 96], 0.0, 1.0),
          clamp(features160[fOff + 99], 0.0, 1.0),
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
          features160[fOff + 139],
          features160[fOff + 137],
          bOrnD,
        ];
      }
    }

    if (isArpChord && e - s >= 2) {
      const dir = features160[s * F + 68] < 0 ? -1 : 1;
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
    const groupNatScale =
      lockGroup >= 0 ? (g <= lockGroup ? prefixNatScale : tailNatScale) : natScale;
    const localSpq = gRefSpq[g] * gStretch[g] * groupNatScale;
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
      const harmClash = Math.max(features160[s * F + 77], features160[s * F + 123]);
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

interface ScoreV10Cache {
  key: string;
  extracted: OpuslinV10Extracted;
  windows: Array<[number, number]>;
  uncondBarCtx: Float32Array | null;
  uncondMacroPlan: Float32Array | null;
  uncondTempoBias: number;
  uncondFlowCtx: Array<Float32Array | null>;
  uncondMu: Array<Float32Array | null>;
  styledKey: string;
  styledBarCtx: Float32Array | null;
  styledMacroPlan: Float32Array | null;
  styledTempoBias: number;
  styledFlowCtx: Array<Float32Array | null>;
  styledMu: Array<Float32Array | null>;
}

let cachedV10: ScoreV10Cache | null = null;

export function scoreCacheKeyV10(score: ModelScore): string {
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
  return `v10|${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}

export function blendWindowPred12V10(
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
  const winStride = L * OPUSLIN_V10_TARGET_DIM;

  for (let i = 0; i < L; i++) {
    let w = 1.0;
    if (ovLeft > 1 && i < ovLeft) w *= 0.5 * (1.0 - Math.cos((Math.PI * i) / (ovLeft - 1)));
    if (ovRight > 1 && i >= L - ovRight) {
      const j = i - (L - ovRight);
      w *= 0.5 * (1.0 + Math.cos((Math.PI * j) / (ovRight - 1)));
    }
    const gIdx = start + i;
    weightSum[gIdx] += w;
    const dst = gIdx * OPUSLIN_V10_TARGET_DIM;
    if (singleAccum) {
      const src = i * OPUSLIN_V10_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V10_TARGET_DIM; c++)
        singleAccum[dst + c] += w * winPred12[src + c];
    } else {
      const multiAccum = accum as readonly Float32Array[];
      for (let k = 0; k < count; k++) {
        const src = k * winStride + i * OPUSLIN_V10_TARGET_DIM;
        const acc = multiAccum[k];
        for (let c = 0; c < OPUSLIN_V10_TARGET_DIM; c++) acc[dst + c] += w * winPred12[src + c];
      }
    }
  }
}

export function normalizePred12ByWeightSumV10(
  pred12: Float32Array,
  weightSum: Float32Array,
  noteCount = weightSum.length,
): void {
  for (let i = 0; i < noteCount; i++) {
    const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
    const off = i * OPUSLIN_V10_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V10_TARGET_DIM; c++) pred12[off + c] *= inv;
  }
}

function getOrBuildScoreV10Cache(score: ModelScore, styledKey: string): ScoreV10Cache {
  const key = scoreCacheKeyV10(score);
  if (cachedV10 && cachedV10.key === key) {
    if (styledKey && cachedV10.styledKey !== styledKey) {
      cachedV10.styledKey = styledKey;
      cachedV10.styledBarCtx = null;
      cachedV10.styledMacroPlan = null;
      cachedV10.styledTempoBias = 0;
      cachedV10.styledFlowCtx.fill(null);
      cachedV10.styledMu.fill(null);
    }
    return cachedV10;
  }

  const extracted = extractOpuslinV10Features(score);
  const windows = buildOpuslinV7Windows(score.notes.length);
  cachedV10 = {
    key,
    extracted,
    windows,
    uncondBarCtx: null,
    uncondMacroPlan: null,
    uncondTempoBias: 0,
    uncondFlowCtx: new Array(windows.length).fill(null),
    uncondMu: new Array(windows.length).fill(null),
    styledKey,
    styledBarCtx: null,
    styledMacroPlan: null,
    styledTempoBias: 0,
    styledFlowCtx: new Array(windows.length).fill(null),
    styledMu: new Array(windows.length).fill(null),
  };
  return cachedV10;
}

interface OpuslinV10Options {
  styleId?: number;
  cfgScale?: number;
  temperature?: number;
  steps?: 2 | 4;
  zStyle?: Float32Array;
  onPartial?: (
    partial: OpuslinV10RawResult,
    doneWindows: number,
    totalWindows: number,
    readyNotes: number,
  ) => void;
  helperPorts?: MessagePort[];
}

export interface OpuslinV10WindowJob {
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

let sharedGraphEdgeBufV10: Float32Array | null = null;
function getGraphEdgeScratchV10(L: number): Float32Array {
  const need = OPUSLIN_V10_NUM_EDGES * L * L;
  if (!sharedGraphEdgeBufV10 || sharedGraphEdgeBufV10.length < need) {
    sharedGraphEdgeBufV10 = new Float32Array(
      Math.max(need, OPUSLIN_V10_NUM_EDGES * OPUSLIN_V10_WINDOW_LEN * OPUSLIN_V10_WINDOW_LEN),
    );
  }
  return sharedGraphEdgeBufV10;
}

interface OpuslinV10WindowEncoderCache {
  getActive: () => { flowCtx: Float32Array; mu: Float32Array } | null;
  setActive: (flowCtx: Float32Array, mu: Float32Array) => void;
  getUncondMu: () => Float32Array | null;
  setUncond: (flowCtx: Float32Array, mu: Float32Array) => void;
}

interface OpuslinV10WindowRuntime {
  zStyleTensor: Tensor;
  zZeroTensor: Tensor | null;
  cfgTensor: Tensor;
  run: Run;
  onStep?: () => void;
  encoderCache?: OpuslinV10WindowEncoderCache;
}

async function executeOpuslinV10Window(
  job: Omit<OpuslinV10WindowJob, 'zStyleArr'>,
  runtime: OpuslinV10WindowRuntime,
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
  const ts = steps === 4 ? OPUSLIN_V10_TS4 : OPUSLIN_V10_TS2;

  const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV7(phraseId, start, end);
  const { cos, sin } = buildDualBand2DRoPEV10(score.notes, features, start, end);
  const edges = buildMusicalGraphEdgesV10(
    gid,
    features,
    noteBarIdx,
    winPhraseIdx,
    start,
    end,
    getGraphEdgeScratchV10(L),
  );

  const rcTensor = float(cos, [1, 1, L, 16]);
  const rsTensor = float(sin, [1, 1, L, 16]);
  const geTensor = float(edges, [1, OPUSLIN_V10_NUM_EDGES, L, L]);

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
        features.subarray(start * OPUSLIN_V10_FEATURE_DIM, end * OPUSLIN_V10_FEATURE_DIM),
        [1, L, OPUSLIN_V10_FEATURE_DIM],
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
        const nmTensor = float(nmArr, [1, L, OPUSLIN_V10_MACRO_COND_DIM]);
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
      const priorCfg = computePriorCfgV10(effCfg);
      muFinal = new Float32Array(muCond.length);
      for (let i = 0; i < muCond.length; i++) muFinal[i] = muU[i] + priorCfg * (muCond[i] - muU[i]);
    }
    onStep?.();

    const x = x0Slice.slice();
    const fctxTensor = float(flowCtxArr, [1, L, OPUSLIN_V10_ENC_DIM]);
    let hPrevTensor: Tensor = float(new Float32Array(L * OPUSLIN_V10_ENC_DIM), [
      1,
      L,
      OPUSLIN_V10_ENC_DIM,
    ]);
    try {
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V10_TARGET_DIM]);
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

    return clampPred12V10(muFinal, x, L);
  } finally {
    rcTensor.dispose();
    rsTensor.dispose();
    geTensor.dispose();
  }
}

export async function runOpuslinV10SingleWindow(
  job: OpuslinV10WindowJob,
  run: Run,
  onStep?: () => void,
): Promise<Float32Array> {
  const useCfg =
    Math.abs(job.effCfg - 1.0) > 1e-3 && Boolean(job.uncondBarCtx && job.uncondMacroPlan);
  const zStyleTensor = float(job.zStyleArr, [1, OPUSLIN_V10_STYLE_DIM]);
  const zZeroTensor = useCfg
    ? float(new Float32Array(OPUSLIN_V10_STYLE_DIM), [1, OPUSLIN_V10_STYLE_DIM])
    : null;
  const cfgTensor = float([job.effCfg], [1]);

  try {
    return await executeOpuslinV10Window(job, {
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

export async function opuslinPerformerV10(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  options: OpuslinV10Options = {},
): Promise<OpuslinV10RawResult> {
  const n = score.notes.length;
  if (!n) return { notes: [], pedals: [] };

  const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V10_NUM_STYLES - 1);
  const zStyleArr = getStyleLatentV10(styleId, options.zStyle);
  const isStyled = styleId !== 0 || Boolean(options.zStyle);
  const effCfg = isStyled
    ? clamp(options.cfgScale ?? OPUSLIN_V10_DEFAULT_CFG_SCALE, 1.0, 2.5)
    : 1.0;
  const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
  const steps: 2 | 4 = (options.steps ?? 2) >= 4 ? 4 : 2;
  const temp = options.temperature ?? OPUSLIN_V10_DEFAULT_TEMP;

  const styledKey = isStyled
    ? options.zStyle
      ? Array.from(options.zStyle.slice(0, 6)).join(',')
      : String(styleId)
    : '';
  const cache = getOrBuildScoreV10Cache(score, styledKey);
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

  const zStyleTensor = float(zStyleArr, [1, OPUSLIN_V10_STYLE_DIM]);
  const zZeroTensor =
    useCfg || isStyled
      ? float(new Float32Array(OPUSLIN_V10_STYLE_DIM), [1, OPUSLIN_V10_STYLE_DIM])
      : null;
  const cfgTensor = float([effCfg], [1]);

  const x0Piece = new Float32Array(n * OPUSLIN_V10_TARGET_DIM);
  for (let i = 0; i < x0Piece.length; i++) x0Piece[i] = normal() * temp;

  const accum = new Float32Array(n * OPUSLIN_V10_TARGET_DIM);
  const weightSum = new Float32Array(n);
  let activeTempoBias = 0.0;
  let streamTempoAnchor: StreamingTempoAnchor | undefined;
  let activeMacroPlanForDecode: Float32Array | null = null;

  try {
    // 1. Level-1 3-Edge Form-Graph Looped Macro Planner (`in=104`, `3` bar graph edges!)
    const needActiveMacro = isStyled ? !cache.styledBarCtx : !cache.uncondBarCtx;
    const needUncondMacro = (useCfg || isStyled) && !cache.uncondBarCtx;
    if (needActiveMacro || needUncondMacro) {
      const bfTensor = float(barFeatures, [1, nBars, OPUSLIN_V10_BAR_FEATURE_DIM]);
      const bgeArr = buildBarFormEdgesV10(barFirstOcc, barSectionId, nBars, barFeatures);
      const bgeTensor = float(bgeArr, [1, OPUSLIN_V10_NUM_BAR_EDGES, nBars, nBars]);
      try {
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
            cache.uncondTempoBias = tb;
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
          cache.uncondTempoBias = values(mOutU.global_tempo_bias)[0] ?? 0.0;
          mOutU.bar_ctx.dispose();
          mOutU.macro_plan.dispose();
          mOutU.global_tempo_bias.dispose();
        }
      } finally {
        bfTensor.dispose();
        bgeTensor.dispose();
      }
    }
    const activeBarCtx = isStyled ? cache.styledBarCtx! : cache.uncondBarCtx!;
    const activeMacroPlan = isStyled ? cache.styledMacroPlan! : cache.uncondMacroPlan!;
    activeMacroPlanForDecode = activeMacroPlan;
    // Zero-center styled global_tempo_bias against z_style=0 so score-level bar_ctx offsets never leak into styles!
    activeTempoBias = isStyled ? cache.styledTempoBias - cache.uncondTempoBias : 0.0;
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
          lastEnd = end;
        } else {
          blendWindowPred12V10(accum, weightSum, winPred12, windows, wIdx);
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
          } = decodeOpuslinV10Performance(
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
          const immutablePrefixEnd =
            lastWIdx + 1 < windows.length ? Math.min(lastEnd, windows[lastWIdx + 1][0]) : lastEnd;
          if (!streamTempoAnchor && lastWIdx === 0) {
            // Lock at windows[1][0] (256) so W1's overlap blend [256..512) NEVER mutates the locked prefix!
            streamTempoAnchor = { ...tempoAnchor, lockEndNote: immutablePrefixEnd };
          }
          options.onPartial(
            Object.assign(pPerf, { _pred12: partialPred, _writtenDurArr: pDur }),
            lastWIdx + 1,
            windows.length,
            immutablePrefixEnd,
          );
        }
      }
    };

    const runPrimaryWindow = (wIdx: number): Promise<Float32Array> => {
      const [start, end] = windows[wIdx];
      return executeOpuslinV10Window(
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
          x0Slice: x0Piece.subarray(start * OPUSLIN_V10_TARGET_DIM, end * OPUSLIN_V10_TARGET_DIM),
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
              .subarray(start * OPUSLIN_V10_TARGET_DIM, end * OPUSLIN_V10_TARGET_DIM)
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
              .subarray(s0 * OPUSLIN_V10_TARGET_DIM, e0 * OPUSLIN_V10_TARGET_DIM)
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
    normalizePred12ByWeightSumV10(accum, weightSum, n);
  }

  const { performance, writtenDurArr } = decodeOpuslinV10Performance(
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
