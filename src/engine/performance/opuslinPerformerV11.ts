/**
 * OpuslinRubato v11 — 176-Dim Score Features (revived `col 61` `following_rest` + written `<pedal>`,
 * `<grace slash/unslashed>`, `<tremolo>`, `<metronome>`, piece-relative cadence/climax percentile ranks,
 * pop genre flag, universal hand/stream rests, trill Nachschlag cue) + 112-Dim Bar Macro Features
 * + Generative Whole-Piece Macro-Flow (`Best-of-16` + Browser `MacroCriticV11`) + Slimmed Phrase (`d=192`)
 * + Huginn `1+4+1` Elastic Encoder (`K=1..6`) + Zero-Byte `LoopCD` + PianoFlow 256-Note Causal
 * Prefix-Inpainting + Improved MeanFlow (`iMF`) `(t, dt_span)` Conditioning + 0.0 ms Zero-Seam Streaming Lock.
 *
 * Strict superset of `opuslinPerformerV10.ts` (`FEATURE_DIM_V10 = 160`, `BAR_FEATURE_DIM_V10 = 104`),
 * WebGPU W8 GEMM aligned (`176 = 11 * 16`, `112 = 7 * 16`, `224 = 14 * 16`, `144 = 9 * 16`, `208 = 13 * 16`),
 * 100% deterministic O(N):
 *   - `OPUSLIN_V11_FEATURE_DIM = 176`:
 *       cols   0..159: Exact v10 layout with revived `col 61` (`following_rest` per-voice XML rest +
 *                      universal MIDI same-hand gap fallback), cascading into `125..127/146..148/159`.
 *       col  160:      `xml_pedal_active` ([0, 1], 1.0 full, 0.5 half, 0.0 stop/none)
 *       col  161:      `xml_pedal_change` ({0, 1}, `<pedal type="change">` or re-catch)
 *       col  162:      `xml_pedal_half` ({0, 1}, written half-pedal)
 *       col  163:      `has_written_pedal` ({0, 1}, score has engraved `<pedal>` marks)
 *       col  164:      `grace_acciaccatura` ({0, 1}, `<grace slash="yes"/>`)
 *       col  165:      `grace_appoggiatura` ({0, 1}, unslashed `<grace/>`)
 *       col  166:      `orn_tremolo` ({0, 1}, `<ornaments><tremolo>`)
 *       col  167:      `orn_tremolo_bars` ([0, 1], tremolo beams / 3.0)
 *       col  168:      `has_explicit_metronome` ({0, 1}, engraved `<metronome>`)
 *       col  169:      `bar_cadence_pct_rank` ([0, 1], piece-relative percentile rank of bar cadence)
 *       col  170:      `bar_climax_pct_rank` ([0, 1], piece-relative percentile rank of `bf[:, 67]`)
 *       col  171:      `phrase_cadence_lookahead_1b` ([0, 1], next-bar cadence lookahead `bf[b+1, 96]`)
 *       col  172:      `is_pop_genre` ({0, 1}, Pop/Contemporary flag alongside classical eras 63..67)
 *       col  173:      `same_hand_rest_after` ([0, 1], universal MIDI same-hand gap `log1p(gap)/2.8`)
 *       col  174:      `same_stream_rest_after` ([0, 1], universal tracked-stream gap `log1p(gap)/2.8`)
 *       col  175:      `orn_nachschlag_cue` ({0, 1}, trill host w/ stepwise resolution or cadence)
 *
 *   - `OPUSLIN_V11_BAR_FEATURE_DIM = 112`:
 *       cols   0..103: Exact v10 layout (with revived `col 61` cascading into `73/96/97/103`)
 *       col  104:      `bar_cadence_pct_rank` ([0, 1], `>= 0.85` = piece-relative top-15% anchor!)
 *       col  105:      `bar_climax_pct_rank` ([0, 1], `>= 0.85` = piece-relative top-15% climax!)
 *       col  106:      `bar_written_pedal_ratio` ([0, 1])
 *       col  107:      `bar_written_pedal_changes` ([0, 1])
 *       col  108:      `bar_rest_breath_max` ([0, 1])
 *       col  109:      `bar_grace_tremolo_density` ([0, 1])
 *       col  110:      `bar_is_pop_genre` ({0, 1})
 *       col  111:      `bar_tempo_dir_mean` ([-1, 1], mean written tempo ramp/hold `f50 + f51`)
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
  extractOpuslinV7Features,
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
  OPUSLIN_V7_PHRASE_TARGET_DIM,
  OPUSLIN_V7_STYLE_DIM,
  OPUSLIN_V7_TARGET_DIM,
  OPUSLIN_V7_WINDOW_LEN,
  type OpuslinV7RawResult,
  type StreamingTempoAnchor,
} from './opuslinPerformerV7';
import {
  computeBarThemeRootsV9,
  computeWholePieceFormV9,
  OPUSLIN_V9_BAR_FEATURE_DIM,
  OPUSLIN_V9_FEATURE_DIM,
  OPUSLIN_V9_NUM_EDGES,
  trackPolyphonicVoicesV9,
} from './opuslinPerformerV9';
import {
  OPUSLIN_V10_BAR_FEATURE_DIM,
  OPUSLIN_V10_FEATURE_DIM,
  upgradeScoreV9ToV10,
} from './opuslinPerformerV10';
import { float, ints, values, type Run, type Tensor } from './runtime';
import type {
  InputNote,
  ModelScore,
  OrnamentContextTuple,
  Pedal,
  Performance,
  Progress,
  TempoAnchor,
} from './types';

export const OPUSLIN_V11_FEATURE_DIM = 176; // 11 * 16 (WebGPU W8 GEMM aligned)
export const OPUSLIN_V11_BAR_FEATURE_DIM = 112; // 7 * 16 (WebGPU W8 GEMM aligned)
export const OPUSLIN_V11_TARGET_DIM = OPUSLIN_V7_TARGET_DIM; // 12
export const OPUSLIN_V11_BAR_TARGET_DIM = OPUSLIN_V7_BAR_TARGET_DIM; // 10
export const OPUSLIN_V11_PHRASE_TARGET_DIM = OPUSLIN_V7_PHRASE_TARGET_DIM; // 6
export const OPUSLIN_V11_STYLE_DIM = OPUSLIN_V7_STYLE_DIM; // 32
export const OPUSLIN_V11_NUM_STYLES = OPUSLIN_V7_NUM_STYLES; // 16
export const OPUSLIN_V11_NUM_EDGES = OPUSLIN_V9_NUM_EDGES; // 8
export const OPUSLIN_V11_NUM_BAR_EDGES = 3; // theme_recurrence, same_section, piece_relative_cadence_anchor
export const OPUSLIN_V11_WINDOW_LEN = OPUSLIN_V7_WINDOW_LEN; // 1024
export const OPUSLIN_V11_MAX_BARS = OPUSLIN_V7_MAX_BARS; // 1024
export const OPUSLIN_V11_MAX_WIN_PHRASES = OPUSLIN_V7_MAX_WIN_PHRASES; // 64
export const OPUSLIN_V11_MACRO_DIM = OPUSLIN_V7_MACRO_DIM; // 256
export const OPUSLIN_V11_MACRO_RAW_DIM = OPUSLIN_V7_MACRO_RAW_DIM; // 266
export const OPUSLIN_V11_MACRO_COND_DIM = OPUSLIN_V7_MACRO_COND_DIM; // 304
export const OPUSLIN_V11_MACRO_FLOW_DIM = 256; // 8 heads * 32
export const OPUSLIN_V11_MACRO_CRITIC_DIM = 128; // 4 heads * 32
export const OPUSLIN_V11_MACRO_CRITIC_IN_DIM =
  OPUSLIN_V11_BAR_FEATURE_DIM + OPUSLIN_V11_BAR_TARGET_DIM + 22; // 144 (9 * 16)
export const OPUSLIN_V11_PHRASE_DIM = 192; // Slimmed 256 -> 192 (6 heads * 32)
export const OPUSLIN_V11_PHRASE_COND_DIM =
  OPUSLIN_V11_PHRASE_DIM + 4 * OPUSLIN_V11_PHRASE_TARGET_DIM + 8; // 224 (14 * 16)
export const OPUSLIN_V11_ENC_DIM = OPUSLIN_V7_ENC_DIM; // 384 (12 heads * 32)
export const OPUSLIN_V11_CRITIC_DIM = 192; // 6 heads * 32
export const OPUSLIN_V11_CRITIC_IN_DIM = OPUSLIN_V11_FEATURE_DIM + OPUSLIN_V11_TARGET_DIM + 20; // 208 (13 * 16)
export const OPUSLIN_V11_DEFAULT_TEMP = 0.55;
export const OPUSLIN_V11_DEFAULT_MACRO_TEMP = 0.35;
export const OPUSLIN_V11_DEFAULT_CFG_SCALE = 1.45;
export const OPUSLIN_V11_DEFAULT_MACRO_BEST_OF = 16;
export const OPUSLIN_V11_DEFAULT_LOOP_CD_GAMMA = 0.0;
export const OPUSLIN_V11_GLOBAL_TEMPO_BIAS_MAX = 0.24;

// Extended ornament kind IDs (v11 superset of v5 0..5)
export const ORN_V11_TREMOLO = 6;
export const ORN_V11_GRACE_ACCIACCATURA = 7;
export const ORN_V11_GRACE_APPOGGIATURA = 8;

export type OpuslinV11RawResult = OpuslinV7RawResult;

export {
  buildOpuslinV7Windows as buildOpuslinV11Windows,
  buildStreamingPartialPred12V7 as buildStreamingPartialPred12V11,
  buildWindowPhraseInputsV7 as buildWindowPhraseInputsV11,
  commitStreamingWindowPred12V7 as commitStreamingWindowPred12V11,
  computeBarThemeRootsV9 as computeBarThemeRootsV11,
  type StreamingTempoAnchor,
};

export const RESIDUAL_SCALE_V11 = [
  2.2, 3.6, 2.0, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.0, 2.8, 2.4,
] as const;
export const MACRO_RESIDUAL_SCALE_V11 = [2.0, 3.0, 2.2, 2.0, 2.0, 2.5, 2.0, 2.2, 3.0, 2.0] as const;

export const OPUSLIN_V11_TS4 = [
  0.0, 0.10803802938634399, 0.2808988764044944, 0.5574762316335351, 1.0,
] as const;
export const OPUSLIN_V11_TS2 = [0.0, 0.2808988764044944, 1.0] as const;
export const OPUSLIN_V11_MACRO_TS2 = [0.0, 0.33783783783783783, 1.0] as const; // exact exported macro_flow_ts2

// 16 disentangled 32-D style prototypes synced 1:1 from exported `style_protos_v11.json`
// (first 8 dims = locked STYLE_ARCHETYPE_AXES_V11; remaining 24 residual dims = trained v11 clusters;
// WebGPU ORV11 also reads `style.protos` directly from the binary bundle).
const STYLE_PROTOS_V11: readonly (readonly number[])[] = [
  [
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
  ],
  [
    1.15, 1.8, 1.65, -0.75, 1.15, 0.65, 0.85, 1.15, 0.12716, 0.25331, 0.39878, -0.06124, -0.00765,
    -0.02166, -0.085, 0.1197, -0.15261, 0.45798, -0.19282, 0.0994, -0.01063, 0.05106, -0.08024,
    0.15549, 0.23614, -0.23569, -0.03583, -0.06609, -0.10505, 0.16592, -0.09025, -0.07598,
  ],
  [
    1.45, 1.65, 0.8, 1.05, 0.3, -0.25, 0.2, 0.9, -0.00446, 0.23057, 0.17, 0.13033, 0.15312, 0.0963,
    0.18964, 0.28663, -0.31722, -0.03146, 0.01227, 0.25861, 0.17037, -0.20642, -0.11452, -0.03749,
    -0.03542, -0.08197, -0.12606, 0.04519, -0.10599, 0.20808, -0.03019, -0.38271,
  ],
  [
    0.4, -0.6, -0.95, 1.15, -1.05, -1.75, -1.8, -0.75, -0.01409, 0.12934, 0.1804, 0.08943, -0.16678,
    0.14418, -0.08341, 0.043, -0.53525, 0.01774, 0.15335, 0.0855, 0.0316, -0.1191, -0.37131, 0.2046,
    0.05591, -0.0552, 0.12817, -0.0351, -0.1832, -0.01652, 0.2253, 0.05293,
  ],
  [
    0.95, 1.4, 0.7, 1.6, 0.2, 0.15, 0.4, 0.75, -0.32064, 0.11052, 0.35042, 0.09107, -0.05467,
    0.01808, -0.23763, 0.12327, -0.11051, 0.05179, 0.00995, 0.19546, 0.13628, 0.04711, 0.17254,
    0.13741, 0.05461, -0.12539, 0.05104, -7e-5, -0.17012, -0.10602, 0.22863, -0.33648,
  ],
  [
    1.15, 1.25, 1.05, -1.45, 0.45, 0.85, 0.85, 0.45, -0.42945, -0.09318, 0.2004, 0.07679, 0.11471,
    -0.05038, 0.09155, 0.06086, -0.08855, 0.14503, -0.18072, 0.19499, 0.09334, -0.09084, -0.16042,
    -0.06801, 0.11782, 0.18562, 0.09349, -0.04098, 0.10059, -0.11208, -0.08466, -0.17971,
  ],
  [
    -0.55, 0.6, 1.2, -0.45, 1.55, 1.15, 0.55, 1.45, 0.05472, 0.13279, 0.27106, 0.11111, 0.21816,
    0.15616, -0.04585, 0.07007, 0.46948, 0.16939, -0.2048, 0.06216, -0.05478, 0.05732, 0.05538,
    -0.1181, 0.13513, 0.06092, -0.30536, 0.1739, -0.03686, -0.03533, 0.22234, -0.04762,
  ],
  [
    0.35, -0.1, -1.45, 0.75, -1.1, -0.65, -0.6, 0.2, -0.18808, 0.22893, 0.14568, 0.07341, 0.21866,
    0.12944, -0.20963, 0.0484, 0.01675, 0.23334, 0.02616, 0.16752, -0.15702, -0.26687, -0.33972,
    0.11225, 0.11336, -0.00722, 0.04117, 0.17311, 0.0693, -0.03851, 0.2081, -0.16733,
  ],
  [
    0.25, 0.25, 0.65, -0.2, 0.85, 0.95, 0.65, 0.65, 0.01812, 0.12193, 0.15627, 0.02554, -0.24214,
    0.2008, 0.04187, 0.30019, 0.16902, 0.03123, -0.12474, 0.10165, 0.12607, -0.18883, -0.12536,
    0.07509, 0.09216, -0.11443, -0.12553, 0.10304, 0.13993, -0.20474, 0.04822, -0.13545,
  ],
  [
    0.4, 0.7, 1.3, -1.25, 1.25, 1.4, 0.9, 0.7, 0.085, -0.24975, 0.25716, 0.00223, 0.09047, 0.13322,
    0.07737, 0.00557, 0.0739, 0.35256, -0.13037, 0.10629, -0.11552, -0.15112, -0.00229, -0.02718,
    0.0861, 0.13427, 0.14561, 0.0354, -0.1607, -0.11907, 0.256, -0.50171,
  ],
  [
    1.05, 1.25, 0.7, -0.75, 0.25, 0.75, 0.75, -0.15, -0.15472, 0.16685, -0.00118, 0.12335, 0.18828,
    -0.06481, 0.1546, 0.09394, 0.26879, 0.12481, -0.04246, 0.14077, -0.09452, -0.17979, -0.06001,
    0.24976, 0.0957, -0.08849, -0.26202, -0.30637, -0.14275, -0.07925, 0.07807, -0.38955,
  ],
  [
    -0.45, -0.65, -0.65, 0.25, -0.55, -0.55, -1.0, 0.3, -0.0283, 0.15748, 0.19015, 0.16667,
    -0.17593, 0.01361, -0.13532, 0.18497, 0.0556, 0.17956, -0.06499, 0.13508, 0.16481, -0.25026,
    -0.23314, -0.15457, 0.17469, 0.19798, 0.04551, -0.31116, -0.18605, 0.0814, 0.26802, -0.13993,
  ],
  [
    -0.15, -0.2, -0.35, 0.9, -0.45, -1.25, -1.15, -0.45, -0.06448, 0.39457, -0.03927, 0.1185,
    0.08862, -0.00291, -0.27042, 0.16635, -0.49216, 0.23764, -0.23445, -0.02538, 0.0925, -0.27813,
    -0.01431, -0.14676, 0.11176, 0.1492, -0.10674, 0.14481, -0.08109, -0.01341, 0.16375, -0.02768,
  ],
  [
    -1.8, -0.15, 1.15, -0.95, 1.05, 0.9, 1.7, 0.6, 0.01454, -0.14233, 0.13915, 0.08241, 0.00013,
    0.00797, -0.12302, 0.16287, 0.34769, 0.17505, 0.06304, 0.36724, 0.03326, -0.00703, 0.03816,
    -0.00632, -0.03725, -0.10179, 0.02569, -0.00368, -0.03724, -0.06941, -0.13378, -0.22934,
  ],
  [
    -1.05, 0.2, 0.4, 0.15, 0.45, -0.25, -0.45, 0.9, 0.04261, -0.10442, 0.20228, 0.16113, -0.06812,
    0.11573, -0.22171, 0.17765, -0.26189, 0.29142, -0.00436, 0.17607, -0.00342, -0.00698, -0.16268,
    -0.11039, -0.02284, 0.05434, -0.28116, 0.02757, 0.02078, -0.08913, 0.07828, -0.14151,
  ],
  [
    0.55, 0.3, -0.85, 0.75, 0.55, 0.8, 0.7, 1.55, 0.30668, 0.02056, -0.17143, -0.29251, 0.1529,
    -0.32019, 0.2834, -0.37714, 0.14635, -0.12081, 0.18009, 0.32337, -0.28462, 0.32723, 0.4698,
    0.26682, 0.02647, 0.30314, 0.11669, 0.20232, -0.1532, -0.25206, -0.25786, 0.24747,
  ],
];

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

const ANCHOR_SIG_THR_V11 = Math.fround(0.3);
const ANCHOR_PCT_THR_V11 = Math.fround(0.85);

function inferEraV11(composer: string): number {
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

function inferPopGenreV11(composer: string): boolean {
  const s = (composer || '').toLowerCase().trim();
  if (!s || inferEraV11(s) >= 0) return false;
  return /pop|yiruma|einaudi|hisaishi|sakamoto|clayderman|tiersen|jay chou|coldplay|adele|beatles|soundtrack|anime|ost|ballad|contemporary|久石|坂本|周杰伦|林俊杰|邓紫棋|流行/.test(
    s,
  );
}

export function getStyleLatentV11(styleId: number, customZ?: Float32Array): Float32Array {
  if (customZ && customZ.length === OPUSLIN_V11_STYLE_DIM) return customZ;
  const sid = clamp(Math.round(styleId), 0, OPUSLIN_V11_NUM_STYLES - 1);
  return Float32Array.from(STYLE_PROTOS_V11[sid]);
}

export function computePriorCfgV11(effCfg: number): number {
  return Math.min(1.0 + 0.65 * (effCfg - 1.0), 1.55);
}

export function clampPerfChV11(c: number, val: number): number {
  if (c === 2) return clamp(val, -4.5, 4.5);
  if (c === 3) return clamp(val, -8.0, 8.0);
  if (c === 4) return clamp(val, -2.2, 1.4);
  if (c === 5 || c === 6 || c === 10) return clamp(val, 0.0, 1.0);
  if (c === 7) return clamp(val, 0.0, 0.85);
  if (c === 8) return clamp(val, 0.03, 1.0);
  if (c === 9) return clamp(val, -3.5, 3.5);
  if (c === 11) return clamp(val, -1.0, 1.0);
  return val;
}

export function clampMacroChV11(c: number, val: number): number {
  if (c === 0) return clamp(val, -3.0, 3.0);
  if (c === 1) return clamp(val, -1.45, 1.45);
  if (c === 2 || c === 5) return clamp(val, 0.0, 1.0);
  if (c === 3) return clamp(val, 0.0, 2.0);
  if (c === 4) return clamp(val, -2.0, 2.0);
  if (c === 6) return clamp(val, -2.2, 1.4);
  if (c === 7) return clamp(val, -1.0, 1.0);
  if (c === 8) return clamp(val, -1.2, 1.2);
  if (c === 9) return clamp(val, 0.0, 2.5);
  return val;
}

export function clampMacroPlanV11(mp: Float32Array): Float32Array {
  const out = new Float32Array(mp.length);
  for (let i = 0; i < mp.length; i++) {
    out[i] = clampMacroChV11(i % OPUSLIN_V11_BAR_TARGET_DIM, mp[i]);
  }
  return out;
}

/**
 * Zero-Byte `LoopCD`: `mu_cd = clamp_perf_v7(mu_K + gamma * (mu_K - mu_1))`.
 * Matches `model_v11.py:sample_ode` & `export_onnx_v11.py:EncoderV11ExportWrapper` 1:1.
 */
export function applyLoopCdV11(muK: Float32Array, mu1: Float32Array, gamma: number): Float32Array {
  const out = new Float32Array(muK.length);
  if (!(gamma > 1e-5)) {
    out.set(muK);
    return out;
  }
  for (let i = 0; i < muK.length; i++) {
    const c = i % OPUSLIN_V11_TARGET_DIM;
    out[i] = clampPerfChV11(c, muK[i] + gamma * (muK[i] - mu1[i]));
  }
  return out;
}

/**
 * Exact causal prefix-inpainting length for window `wIdx`, matching `eval_v11_suite.py:482`:
 * `256` notes for full windows (`L >= 768`), `128` notes for shorter tail windows (`L < 768`).
 */
export function computePrefixInpaintLenV11(
  windows: ReadonlyArray<readonly [number, number]>,
  wIdx: number,
): number {
  if (wIdx <= 0 || wIdx >= windows.length) return 0;
  const [start, end] = windows[wIdx];
  const L = end - start;
  const ovLeft = Math.max(0, windows[wIdx - 1][1] - start);
  if (ovLeft <= 0) return 0;
  const pCap = L >= 768 ? 256 : 128;
  return Math.min(ovLeft, pCap, Math.max(0, L - 16));
}

/**
 * OpuslinRubato v11 Physical Unpedaled Finger-Hold Continuity Guard:
 * - Protects fast slurred passages (16ths, sextuplets, 32nds down to `wd >= 0.025 s`) and
 *   pedal-dependent holds when explicit written `<pedal>` lifts (`*`) leave notes unpedaled.
 * - Strictly preserves staccato (`notation[3]`), staccatissimo/grace (`notation[8]`),
 *   slur-end (`slurBeam[2]`), and pedaled (`cc64 >= 52`) articulation.
 */
export function guardUnpedaledLegatoV11(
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
    const predPed = clamp(pred12[i * OPUSLIN_V11_TARGET_DIM + 5] ?? 0, 0, 1);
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

export function finalizeOpuslinV11Pedals(
  score: ModelScore,
  output: OpuslinV11RawResult,
  applyWritten: (s: ModelScore, p: Performance) => Pedal[],
): Performance {
  output.pedals.sort((a, b) => a.time - b.time);
  output.pedals = applyWritten(score, output);
  if (output._pred12 && output._writtenDurArr) {
    guardUnpedaledLegatoV11(score, output, output._pred12, output._writtenDurArr);
    delete output._pred12;
    delete output._writtenDurArr;
  }
  return output;
}

// ── Exact 1:1 Mirrors of `features_v11.py` Helpers ──────────────────────────────────────────

export interface XmlExtrasV11 {
  pedalActive: Float32Array;
  pedalChange: Float32Array;
  pedalHalf: Float32Array;
  hasWrittenPedal: Float32Array;
  graceAcciaccatura: Float32Array;
  graceAppoggiatura: Float32Array;
  ornTremolo: Float32Array;
  ornTremoloBars: Float32Array;
  hasExplicitMetronome: Float32Array;
}

export function emptyXmlExtrasV11(n: number): XmlExtrasV11 {
  return {
    pedalActive: new Float32Array(n),
    pedalChange: new Float32Array(n),
    pedalHalf: new Float32Array(n),
    hasWrittenPedal: new Float32Array(n),
    graceAcciaccatura: new Float32Array(n),
    graceAppoggiatura: new Float32Array(n),
    ornTremolo: new Float32Array(n),
    ornTremoloBars: new Float32Array(n),
    hasExplicitMetronome: new Float32Array(n),
  };
}

/**
 * Deterministic mid-rank percentile in [0, 1] across bars (exact 1:1 mirror of `features_v11.py:_percentile_rank_01`).
 */
export function percentileRank01V11(vals: ArrayLike<number>): Float32Array {
  const m = vals.length;
  const ranks = new Float32Array(m);
  if (m <= 1) return ranks;
  const order = Array.from({ length: m }, (_, i) => i);
  order.sort((a, b) => vals[a] - vals[b] || a - b);
  let i = 0;
  while (i < m) {
    let j = i + 1;
    const vi = vals[order[i]];
    while (j < m && Math.abs(vals[order[j]] - vi) <= 1e-6) j++;
    const avgR = (0.5 * (i + j - 1)) / (m - 1);
    for (let k = i; k < j; k++) ranks[order[k]] = avgR;
    i = j;
  }
  return ranks;
}

/**
 * Exact 1:1 mirror of `features_v3.py:infer_hand_assignment` (used for universal same-hand gap fallback).
 */
function inferHandAssignmentV11(
  notes: readonly InputNote[],
  spans: ReadonlyArray<readonly [number, number]>,
): Float32Array {
  const n = notes.length;
  const hand = new Float32Array(n);
  let runningSplit = 60.0;
  for (let g = 0; g < spans.length; g++) {
    const [s, e] = spans[g];
    const cnt = e - s;
    if (cnt === 1) {
      hand[s] = notes[s].p >= runningSplit ? 1.0 : -1.0;
      continue;
    }
    const order = Array.from({ length: cnt }, (_, k) => s + k).sort(
      (a, b) => notes[a].p - notes[b].p,
    );
    const loP = notes[order[0]].p;
    const hiP = notes[order[cnt - 1]].p;
    if (hiP - loP >= 7.0) {
      let bestIdx = 1;
      let bestScore = -1e9;
      for (let k = 1; k < cnt; k++) {
        const pPrev = notes[order[k - 1]].p;
        const pCur = notes[order[k]].p;
        const gap = pCur - pPrev;
        const mid = 0.5 * (pCur + pPrev);
        const sc = gap - 0.12 * Math.abs(mid - runningSplit);
        if (sc > bestScore) {
          bestScore = sc;
          bestIdx = k;
        }
      }
      const splitMid = 0.5 * (notes[order[bestIdx]].p + notes[order[bestIdx - 1]].p);
      runningSplit = clamp(0.85 * runningSplit + 0.15 * splitMid, 50.0, 70.0);
      for (let k = 0; k < bestIdx; k++) hand[order[k]] = -1.0;
      for (let k = bestIdx; k < cnt; k++) hand[order[k]] = 1.0;
    } else {
      let sum = 0;
      for (let k = 0; k < cnt; k++) sum += notes[order[k]].p;
      const val = sum / cnt >= runningSplit ? 1.0 : -1.0;
      for (let k = 0; k < cnt; k++) hand[order[k]] = val;
    }
  }
  return hand;
}

/**
 * Exact 1:1 mirror of `features_v11.py:_compute_same_hand_rest_gaps`.
 */
export function computeSameHandRestGapsV11(
  quarter: ArrayLike<number>,
  durQ: ArrayLike<number>,
  spans: ReadonlyArray<readonly [number, number]>,
  hand: ArrayLike<number>,
): Float32Array {
  const n = quarter.length;
  const gaps = new Float32Array(n);
  if (n === 0) return gaps;

  for (const isRight of [true, false]) {
    const hGroups: Array<{ idxs: number[]; qg: number; maxEnd: number }> = [];
    for (let g = 0; g < spans.length; g++) {
      const [s, e] = spans[g];
      const idxs: number[] = [];
      let maxEnd = -Infinity;
      for (let i = s; i < e; i++) {
        if (isRight ? hand[i] > 0.0 : hand[i] <= 0.0) {
          idxs.push(i);
          const endI = quarter[i] + Math.max(0.02, durQ[i]);
          if (endI > maxEnd) maxEnd = endI;
        }
      }
      if (idxs.length > 0) {
        hGroups.push({ idxs, qg: quarter[s], maxEnd });
      }
    }
    for (let k = 0; k < hGroups.length - 1; k++) {
      const gap = hGroups[k + 1].qg - hGroups[k].maxEnd;
      if (gap >= 0.12) {
        const gVal = Math.min(16.0, gap);
        const idxs = hGroups[k].idxs;
        for (let j = 0; j < idxs.length; j++) gaps[idxs[j]] = gVal;
      }
    }
  }
  return gaps;
}

/**
 * Exact 1:1 mirror of `features_v11.py:_compute_same_stream_rest_gaps`.
 */
export function computeSameStreamRestGapsV11(
  quarter: ArrayLike<number>,
  durQ: ArrayLike<number>,
  spans: ReadonlyArray<readonly [number, number]>,
  streamId: ArrayLike<number>,
): Float32Array {
  const n = quarter.length;
  const gaps = new Float32Array(n);
  if (n === 0) return gaps;

  for (let v = 0; v < 4; v++) {
    const vGroups: Array<{ idxs: number[]; qg: number; maxEnd: number }> = [];
    for (let g = 0; g < spans.length; g++) {
      const [s, e] = spans[g];
      const idxs: number[] = [];
      let maxEnd = -Infinity;
      for (let i = s; i < e; i++) {
        if (streamId[i] === v) {
          idxs.push(i);
          const endI = quarter[i] + Math.max(0.02, durQ[i]);
          if (endI > maxEnd) maxEnd = endI;
        }
      }
      if (idxs.length > 0) {
        vGroups.push({ idxs, qg: quarter[s], maxEnd });
      }
    }
    for (let k = 0; k < vGroups.length - 1; k++) {
      const gap = vGroups[k + 1].qg - vGroups[k].maxEnd;
      if (gap >= 0.12) {
        const gVal = Math.min(16.0, gap);
        const idxs = vGroups[k].idxs;
        for (let j = 0; j < idxs.length; j++) gaps[idxs[j]] = gVal;
      }
    }
  }
  return gaps;
}

/**
 * Derive `XmlExtrasV11` directly from `ModelScore` marks (`score.pedals`, `score.hasMetronome`,
 * `nt.notation[8]` slashed grace, `nt.graceOrder` unslashed grace, `nt.ornamentKind === 6` tremolo)
 * with graceful zero fallbacks for any absent MusicXML mark.
 */
export function extractModelScoreXmlExtrasV11(
  score: ModelScore,
  spans: ReadonlyArray<readonly [number, number]>,
): XmlExtrasV11 {
  const notes = score.notes;
  const n = notes.length;
  const ex = emptyXmlExtrasV11(n);
  if (n === 0) return ex;

  // 1. Written `<pedal>` (CC64) aligned onto onset spans
  const cc64 = (score.pedals ?? []).filter((p) => p.number === 64).sort((a, b) => a.time - b.time);
  if (cc64.length > 0) {
    ex.hasWrittenPedal.fill(1.0);
    let curPedState = 0.0;
    let curHalf = 0.0;
    let pIdx = 0;
    for (let g = 0; g < spans.length; g++) {
      const [s, e] = spans[g];
      const tNote = notes[s].s;
      const spq = 60.0 / clamp(notes[s].bpm || 100, 30, 260);
      // Include scoreImport's `[0, 127]` change pair (`PPQ/24` ~ 0.042q apart)
      const tCut = tNote + Math.max(0.03, 0.08 * spq);
      let changedHere = false;
      let sawStop = false;
      let sawDown = false;
      const wasDownBefore = curPedState > 0.1;
      while (pIdx < cc64.length && cc64[pIdx].time <= tCut) {
        const val = cc64[pIdx].value;
        pIdx++;
        if (val <= 15) {
          curPedState = 0.0;
          curHalf = 0.0;
          sawStop = true;
        } else if (val <= 90) {
          if (curPedState > 0.1 || (wasDownBefore && sawStop)) changedHere = true;
          curPedState = 0.5;
          curHalf = 1.0;
          sawDown = true;
        } else {
          if (curPedState > 0.1 || (wasDownBefore && sawStop)) changedHere = true;
          curPedState = 1.0;
          curHalf = 0.0;
          sawDown = true;
        }
      }
      if (sawStop && sawDown) changedHere = true;
      for (let i = s; i < e; i++) {
        ex.pedalActive[i] = curPedState;
        ex.pedalHalf[i] = curHalf;
        if (changedHere) ex.pedalChange[i] = 1.0;
      }
    }
  }

  // 2. Grace acciaccatura (`<grace slash="yes"/>` -> `notation[8]`), unslashed appoggiatura (`graceOrder && !notation[8]`),
  //    `<tremolo>` (`ornamentKind === 6`), and explicit `<metronome>` (`score.hasMetronome`)
  const hasMetro = score.hasMetronome ? 1.0 : 0.0;
  for (let i = 0; i < n; i++) {
    const nt = notes[i];
    const hasSlash = (nt.notation?.[8] ?? 0) > 0;
    const isGraceNote = Boolean(nt.graceOrder) || hasSlash;
    if (isGraceNote) {
      if (hasSlash) ex.graceAcciaccatura[i] = 1.0;
      else ex.graceAppoggiatura[i] = 1.0;
    }
    if (nt.ornamentKind === ORN_V11_TREMOLO) {
      ex.ornTremolo[i] = 1.0;
      ex.ornTremoloBars[i] = 1.0;
    }
    ex.hasExplicitMetronome[i] = hasMetro;
  }
  return ex;
}

/**
 * Exact 1:1 TypeScript mirror of `features_v11.py:extract_score_features_v11` (v10 -> v11 layer).
 * Upgrades `(f160, bf104)` into `(f176, bf112)` deterministically in O(N).
 */
export function upgradeScoreV10ToV11(
  f160: Float32Array,
  bf104: Float32Array,
  quarter: ArrayLike<number>,
  spans: ReadonlyArray<readonly [number, number]>,
  noteBarIdx: ArrayLike<number>,
  nBars: number,
  options?: {
    durQ?: ArrayLike<number>;
    xmlExtras?: XmlExtrasV11 | null;
    isPop?: boolean;
    dropMarks?: boolean;
    dropEra?: boolean;
    isTrillOverride?: Uint8Array | null;
  },
): { features: Float32Array; barFeatures: Float32Array } {
  const F10 = OPUSLIN_V10_FEATURE_DIM; // 160
  const F11 = OPUSLIN_V11_FEATURE_DIM; // 176
  const B10 = OPUSLIN_V10_BAR_FEATURE_DIM; // 104
  const B11 = OPUSLIN_V11_BAR_FEATURE_DIM; // 112
  const n = Math.floor(f160.length / F10);

  const f176 = new Float32Array(n * F11);
  const bf112 = new Float32Array(nBars * B11);
  for (let i = 0; i < n; i++) {
    f176.set(f160.subarray(i * F10, (i + 1) * F10), i * F11);
  }
  for (let m = 0; m < nBars; m++) {
    bf112.set(bf104.subarray(m * B10, (m + 1) * B10), m * B11);
  }
  if (n === 0 || nBars === 0) {
    return { features: f176, barFeatures: bf112 };
  }

  const dropMarks = Boolean(options?.dropMarks);
  const dropEra = Boolean(options?.dropEra);
  const xmlExtras = options?.xmlExtras ?? null;
  const isTrillOverride = options?.isTrillOverride ?? null;

  const bSafe = new Int32Array(n);
  const durQ = new Float64Array(n);
  const hand = new Float32Array(n);
  const streamId = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o10 = i * F10;
    bSafe[i] = clamp(noteBarIdx[i], 0, nBars - 1);
    durQ[i] = options?.durQ
      ? Math.max(0.02, options.durQ[i])
      : Math.max(0.02, Math.expm1(clamp(f160[o10 + 16] * 2.8, 0.0, 2.85)));
    hand[i] = f160[o10 + 76];
    let bestS = 0;
    let bestV = f160[o10 + 128];
    for (let s = 1; s < 4; s++) {
      const v = f160[o10 + 128 + s];
      if (v > bestV) {
        bestV = v;
        bestS = s;
      }
    }
    streamId[i] = bestS;
  }

  // 1. Written XML `<pedal>`, `<grace slash/unslashed>`, `<tremolo>`, `<metronome>` (cols 160..168)
  if (xmlExtras && !dropMarks) {
    for (let i = 0; i < n; i++) {
      const o11 = i * F11;
      f176[o11 + 160] = clamp(xmlExtras.pedalActive[i], 0.0, 1.0);
      f176[o11 + 161] = clamp(xmlExtras.pedalChange[i], 0.0, 1.0);
      f176[o11 + 162] = clamp(xmlExtras.pedalHalf[i], 0.0, 1.0);
      f176[o11 + 163] = clamp(xmlExtras.hasWrittenPedal[i], 0.0, 1.0);
      f176[o11 + 164] = clamp(xmlExtras.graceAcciaccatura[i], 0.0, 1.0);
      f176[o11 + 165] = clamp(xmlExtras.graceAppoggiatura[i], 0.0, 1.0);
      f176[o11 + 166] = clamp(xmlExtras.ornTremolo[i], 0.0, 1.0);
      f176[o11 + 167] = clamp(xmlExtras.ornTremoloBars[i], 0.0, 1.0);
      f176[o11 + 168] = clamp(xmlExtras.hasExplicitMetronome[i], 0.0, 1.0);
    }
  }

  // 2. Piece-relative percentile ranks for Bar Cadence/Breath & Climax
  const cadScoreBar = new Float32Array(nBars);
  const clmBar = new Float32Array(nBars);
  for (let m = 0; m < nBars; m++) {
    const o10 = m * B10;
    cadScoreBar[m] = Math.max(bf104[o10 + 96], bf104[o10 + 103]);
    clmBar[m] = bf104[o10 + 67];
  }
  const barCadPct = percentileRank01V11(cadScoreBar);
  const barClmPct = percentileRank01V11(clmBar);

  // 3. Universal same-hand & same-stream rest gaps (cols 173, 174)
  const sameHandGaps = computeSameHandRestGapsV11(quarter, durQ, spans, hand);
  const sameStreamGaps = computeSameStreamRestGapsV11(quarter, durQ, spans, streamId);
  const sameHandNorm = new Float32Array(n);
  const sameStreamNorm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    sameHandNorm[i] = Math.log1p(Math.min(16.0, Math.max(0.0, sameHandGaps[i]))) / 2.8;
    sameStreamNorm[i] = Math.log1p(Math.min(16.0, Math.max(0.0, sameStreamGaps[i]))) / 2.8;
  }

  // 4. Trill Nachschlag cue (col 175)
  const nachschlagCue = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o10 = i * F10;
    const isTrill = isTrillOverride ? isTrillOverride[i] !== 0 : f160[o10 + 92] > 0.5;
    if (!isTrill || durQ[i] < 0.7) continue;
    const nextDpSemi = Math.abs(f160[o10 + 135] * 12.0);
    const isStepOut = nextDpSemi >= 0.5 && nextDpSemi <= 2.5;
    if (isStepOut || f160[o10 + 147] >= 0.45) {
      nachschlagCue[i] = 1.0;
    }
  }

  // 5. Bar-level v11 aggregates (`bf112[:, 104..111]`)
  const bCnt = new Float32Array(nBars);
  const bPedSum = new Float32Array(nBars);
  const bPchgSum = new Float32Array(nBars);
  const bRestMax = new Float32Array(nBars);
  const bGtSum = new Float32Array(nBars);
  const bTdirSum = new Float32Array(nBars);

  for (let i = 0; i < n; i++) {
    const bm = bSafe[i];
    const o11 = i * F11;
    const o10 = i * F10;
    bCnt[bm] += 1.0;
    bPedSum[bm] += f176[o11 + 160];
    bPchgSum[bm] += f176[o11 + 161];
    const rI = Math.max(f176[o11 + 61], sameStreamNorm[i]);
    if (rI > bRestMax[bm]) bRestMax[bm] = rI;
    if (
      f176[o11 + 164] > 0.5 ||
      f176[o11 + 165] > 0.5 ||
      f176[o11 + 166] > 0.5 ||
      f160[o10 + 60] > 0.5
    ) {
      bGtSum[bm] += 1.0;
    }
    bTdirSum[bm] += clamp(f160[o10 + 50] + f160[o10 + 51], -1.0, 1.0);
  }

  const popFlag = options?.isPop && !dropEra ? 1.0 : 0.0;
  for (let m = 0; m < nBars; m++) {
    const safeB = Math.max(1.0, bCnt[m]);
    const o11 = m * B11;
    bf112[o11 + 104] = barCadPct[m];
    bf112[o11 + 105] = barClmPct[m];
    bf112[o11 + 106] = clamp(bPedSum[m] / safeB, 0.0, 1.0);
    bf112[o11 + 107] = clamp(bPchgSum[m] / 4.0, 0.0, 1.0);
    bf112[o11 + 108] = clamp(bRestMax[m], 0.0, 1.0);
    bf112[o11 + 109] = clamp((bGtSum[m] / safeB) * 4.0, 0.0, 1.0);
    bf112[o11 + 110] = popFlag;
    bf112[o11 + 111] = clamp(bTdirSum[m] / safeB, -1.0, 1.0);
  }

  // Broadcast bar signals onto note cols `169..175`
  for (let i = 0; i < n; i++) {
    const bm = bSafe[i];
    const nextB = Math.min(nBars - 1, bm + 1);
    const o11 = i * F11;
    f176[o11 + 169] = barCadPct[bm];
    f176[o11 + 170] = barClmPct[bm];
    f176[o11 + 171] = bf104[nextB * B10 + 96];
    f176[o11 + 172] = popFlag;
    f176[o11 + 173] = sameHandNorm[i];
    f176[o11 + 174] = sameStreamNorm[i];
    f176[o11 + 175] = nachschlagCue[i];
  }

  for (let i = 0; i < f176.length; i++) if (!Number.isFinite(f176[i])) f176[i] = 0;
  for (let i = 0; i < bf112.length; i++) if (!Number.isFinite(bf112[i])) bf112[i] = 0;

  return { features: f176, barFeatures: bf112 };
}

export interface OpuslinV11Extracted {
  features: Float32Array; // [N, 176]
  barFeatures: Float32Array; // [M, 112]
  noteBarIdx: Int16Array; // [N]
  barFirstOcc: Int16Array; // [M] (-1 if novel, < m if recurring)
  barSectionId: Int16Array; // [M]
  phraseId: Int16Array; // [N]
  nBars: number;
  gid: Int32Array; // [N]
  spans: Array<[number, number]>;
}

/**
 * Extract full 176-dim v11 note features + 112-dim whole-piece architectural/macro-breath bar features:
 * - Revives `col 61` (`following_rest`) on EVERY score (XML `<rest>` + MIDI same-hand fallback),
 *   cascading cleanly into `col 125..127`, `bf[73]`, `col 146..148/159`, `bf[96/97/103/104/108]`!
 * - Reads written `<pedal>`, `<grace slash/unslashed>`, `<tremolo>`, `<metronome>` from `ModelScore`.
 */
export function extractOpuslinV11Features(
  score: ModelScore,
  options?: { isPop?: boolean; xmlExtras?: XmlExtrasV11 | null },
): OpuslinV11Extracted {
  const notes = score.notes;
  const n = notes.length;
  if (n === 0) {
    return {
      features: new Float32Array(0),
      barFeatures: new Float32Array(OPUSLIN_V11_BAR_FEATURE_DIM),
      noteBarIdx: new Int16Array(0),
      barFirstOcc: new Int16Array(1).fill(-1),
      barSectionId: new Int16Array(1),
      phraseId: new Int16Array(0),
      nBars: 1,
      gid: new Int32Array(0),
      spans: [],
    };
  }

  // Pre-compute onset spans & universal same-hand rest gaps so col 61 is NEVER dead (matches features_v11.py:860-868!)
  const spansPre: Array<[number, number]> = [];
  let sCur = 0;
  for (let i = 1; i < n; i++) {
    if (notes[i].quarter - notes[sCur].quarter > 1e-3) {
      spansPre.push([sCur, i]);
      sCur = i;
    }
  }
  spansPre.push([sCur, n]);

  const quarterF64 = new Float64Array(n);
  const durQF64 = new Float64Array(n);
  let restNzCnt = 0;
  for (let i = 0; i < n; i++) {
    quarterF64[i] = Math.fround(notes[i].quarter);
    durQF64[i] = Math.max(0.02, notes[i].length);
    if ((notes[i].followingRest ?? 0) > 0.05) restNzCnt++;
  }
  const needRestFallback = restNzCnt / n < 0.005;
  const handPre = inferHandAssignmentV11(notes, spansPre);
  const sameHandGapsPre = computeSameHandRestGapsV11(quarterF64, durQF64, spansPre, handPre);

  // Clone note references shallowly only when supplementing missing followingRest
  const scoreForV7: ModelScore = needRestFallback
    ? {
        ...score,
        notes: notes.map((nt, i) => {
          const g = Math.max(nt.followingRest ?? 0, sameHandGapsPre[i]);
          return g === (nt.followingRest ?? 0) ? nt : { ...nt, followingRest: g };
        }),
      }
    : score;

  const v7 = extractOpuslinV7Features(scoreForV7);
  const { features: f128, barFeatures: bf80, noteBarIdx, phraseId, nBars, gid, spans } = v7;
  const F7 = OPUSLIN_V7_FEATURE_DIM; // 128
  const B7 = OPUSLIN_V7_BAR_FEATURE_DIM; // 80

  // On completely mark-free MIDI scores (`f128[:, 44] < 0.5`), rubatoScoreFeatures skips col 61.
  // Patch revived col 61 + cascade into cols 125..127 & bf80[:, 73] to match features_v11.py 1:1!
  let col61Zeroed = true;
  for (let i = 0; i < n; i++) {
    if (f128[i * F7 + 61] > 1e-5) {
      col61Zeroed = false;
      break;
    }
  }
  if (col61Zeroed) {
    let anyRevived = false;
    for (let i = 0; i < n; i++) {
      const fr = Math.max(scoreForV7.notes[i].followingRest ?? 0, sameHandGapsPre[i]);
      if (fr > 0) {
        f128[i * F7 + 61] = Math.log1p(Math.min(16.0, fr)) / 2.8;
        anyRevived = true;
      }
    }
    if (anyRevived) {
      const gCount = spans.length;
      const gBnd = new Float32Array(gCount);
      const bBndMax = new Float32Array(nBars);
      for (let g = 0; g < gCount; g++) {
        const [s, e] = spans[g];
        let mx = 0;
        for (let i = s; i < e; i++) {
          const fOff = i * F7;
          const follRestNorm = clamp(f128[fOff + 61] * 2.8, 0, 1);
          const bs = clamp(
            Math.max(
              f128[fOff + 99],
              f128[fOff + 103],
              0.85 * f128[fOff + 58],
              0.75 * follRestNorm,
              0.55 * f128[fOff + 54],
            ),
            0,
            1,
          );
          f128[fOff + 125] = bs;
          if (bs > mx) mx = bs;
          const bm = clamp(noteBarIdx[i], 0, nBars - 1);
          if (bs > bBndMax[bm]) bBndMax[bm] = bs;
        }
        gBnd[g] = mx;
      }
      const prevBndQ = new Float32Array(gCount);
      const nextBndQ = new Float32Array(gCount);
      let lb = -1e6;
      for (let g = 0; g < gCount; g++) {
        prevBndQ[g] = lb;
        if (gBnd[g] >= 0.65) lb = quarterF64[spans[g][0]];
      }
      let nb = 1e6;
      for (let g = gCount - 1; g >= 0; g--) {
        if (gBnd[g] >= 0.65) nb = quarterF64[spans[g][0]];
        nextBndQ[g] = nb;
      }
      for (let g = 0; g < gCount; g++) {
        const [s, e] = spans[g];
        const qg = quarterF64[s];
        const dp = Math.max(0, qg - prevBndQ[g]);
        const dn = Math.max(0, nextBndQ[g] - qg);
        const vPrev = dp < 1e5 ? Math.exp(-dp / 4.0) : 0;
        const vNext = dn < 1e5 ? Math.exp(-dn / 4.0) : 0;
        for (let i = s; i < e; i++) {
          f128[i * F7 + 126] = vPrev;
          f128[i * F7 + 127] = vNext;
        }
      }
      for (let m = 0; m < nBars; m++) bf80[m * B7 + 73] = bBndMax[m];
    }
  }

  // Exact v7 -> v9 step
  const pitchF32 = new Float32Array(n);
  const durQV9 = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pitchF32[i] = Math.round(f128[i * F7 + 0] * 24.0 + 60.0);
    durQV9[i] = Math.max(0.02, Math.expm1(Math.min(2.85, Math.max(0, f128[i * F7 + 16] * 2.8))));
  }
  const pv = trackPolyphonicVoicesV9(pitchF32, quarterF64, durQV9, spans, f128);
  const form = computeWholePieceFormV9(
    bf80,
    nBars,
    noteBarIdx,
    pitchF32,
    durQV9,
    f128,
    pv.streamId,
    pv.cantabile,
  );

  const F9 = OPUSLIN_V9_FEATURE_DIM; // 144
  const B9 = OPUSLIN_V9_BAR_FEATURE_DIM; // 96
  const f144 = new Float32Array(n * F9);
  for (let i = 0; i < n; i++) f144.set(f128.subarray(i * F7, (i + 1) * F7), i * F9);
  const gHs = spans.map(([s]) => f128[s * F7 + 116]);
  for (let g = 0; g < spans.length; g++) {
    const [s, e] = spans[g];
    const dHs = clamp((g + 1 < spans.length ? gHs[g + 1] : gHs[g]) - gHs[g], -1, 1);
    for (let i = s; i < e; i++) {
      const o = i * F9;
      f144[o + 128 + pv.streamId[i]] = 1.0;
      f144[o + 132] = pv.cantabile[i];
      f144[o + 133] = pv.isEntry[i];
      f144[o + 134] = pv.prevDp[i];
      f144[o + 135] = pv.nextDp[i];
      f144[o + 136] = pv.prevIoiLog[i];
      f144[o + 137] = pv.nextIoiLog[i];
      f144[o + 138] = pv.stepwiseSlur[i];
      f144[o + 139] = pv.overlapCnt[i];
      f144[o + 140] = dHs;
      const isOrn = f128[i * F7 + 59] > 0.5 || Math.abs(f128[i * F7 + 68]) > 0.5;
      f144[o + 141] = isOrn ? Math.log1p(Math.min(8, durQV9[i])) / 2.2 : 0;
      const bm = clamp(noteBarIdx[i], 0, nBars - 1);
      f144[o + 142] = form.bfExtra[bm * 16 + 0];
      f144[o + 143] = form.bfExtra[bm * 16 + 7];
    }
  }
  const bf96 = new Float32Array(nBars * B9);
  for (let m = 0; m < nBars; m++) {
    bf96.set(bf80.subarray(m * B7, (m + 1) * B7), m * B9);
    bf96.set(form.bfExtra.subarray(m * 16, (m + 1) * 16), m * B9 + B7);
  }

  // Exact v9 -> v10 step
  const { features: f160, barFeatures: bf104 } = upgradeScoreV9ToV10(
    f144,
    bf96,
    quarterF64,
    spans,
    noteBarIdx,
    nBars,
  );

  // Exact v10 -> v11 step
  const xmlExtras =
    options?.xmlExtras !== undefined
      ? options.xmlExtras
      : extractModelScoreXmlExtrasV11(score, spans);
  const isPop = options?.isPop ?? inferPopGenreV11(score.composer || '');
  const isTrillOverride = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const nt = notes[i];
    if (
      nt.ornamentKind === 1 ||
      nt.ornamentKind === 5 ||
      (nt.ornamentKind === undefined && (nt.notation?.[0] ?? 0) > 0)
    ) {
      isTrillOverride[i] = 1;
    }
  }

  const { features, barFeatures } = upgradeScoreV10ToV11(
    f160,
    bf104,
    quarterF64,
    spans,
    noteBarIdx,
    nBars,
    {
      durQ: durQF64,
      xmlExtras,
      isPop,
      isTrillOverride,
    },
  );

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

// ── RoPE, Bar3 (Piece-Relative Top-15% Anchor!) & Note8 Graphs ──────────────────────────────

const ROPE_V11_INV_T = new Float32Array(8);
for (let i = 0; i < 8; i++) ROPE_V11_INV_T[i] = 1.0 / Math.pow(500.0, (i * 2) / 16.0);
const ROPE_V11_INV_P = new Float32Array(6);
for (let i = 0; i < 6; i++) ROPE_V11_INV_P[i] = 1.0 / Math.pow(32.0, (i * 2) / 12.0);
const ROPE_V11_INV_I = new Float32Array(2);
for (let i = 0; i < 2; i++) ROPE_V11_INV_I[i] = 1.0 / Math.pow(256.0, (i * 2) / 4.0);

export function buildDualBand2DRoPEV11(
  notes: ModelScore['notes'],
  features176: Float32Array,
  start: number,
  end: number,
): { cos: Float32Array; sin: Float32Array } {
  const L = end - start;
  const cos = new Float32Array(L * 16);
  const sin = new Float32Array(L * 16);
  const q0 = notes[start]?.quarter ?? 0;
  for (let i = 0; i < L; i++) {
    const qRel = Math.max(0, Math.min(4096, (notes[start + i]?.quarter ?? q0) - q0)) * 4.0;
    const pRel = features176[(start + i) * OPUSLIN_V11_FEATURE_DIM] * 12.0;
    const base = i * 16;
    for (let k = 0; k < 8; k++) {
      cos[base + k] = Math.cos(qRel * ROPE_V11_INV_T[k]);
      sin[base + k] = Math.sin(qRel * ROPE_V11_INV_T[k]);
    }
    for (let k = 0; k < 6; k++) {
      cos[base + 8 + k] = Math.cos(pRel * ROPE_V11_INV_P[k]);
      sin[base + 8 + k] = Math.sin(pRel * ROPE_V11_INV_P[k]);
    }
    for (let k = 0; k < 2; k++) {
      cos[base + 14 + k] = Math.cos(i * ROPE_V11_INV_I[k]);
      sin[base + 14 + k] = Math.sin(i * ROPE_V11_INV_I[k]);
    }
  }
  return { cos, sin };
}

export function buildDualBand2DRoPEFromArraysV11(
  quarter: ArrayLike<number>,
  features176: Float32Array,
  start: number,
  end: number,
): { cos: Float32Array; sin: Float32Array } {
  const L = end - start;
  const cos = new Float32Array(L * 16);
  const sin = new Float32Array(L * 16);
  const q0 = quarter[start] ?? 0;
  for (let i = 0; i < L; i++) {
    const qRel = Math.max(0, Math.min(4096, (quarter[start + i] ?? q0) - q0)) * 4.0;
    const pRel = features176[(start + i) * OPUSLIN_V11_FEATURE_DIM] * 12.0;
    const base = i * 16;
    for (let k = 0; k < 8; k++) {
      cos[base + k] = Math.cos(qRel * ROPE_V11_INV_T[k]);
      sin[base + k] = Math.sin(qRel * ROPE_V11_INV_T[k]);
    }
    for (let k = 0; k < 6; k++) {
      cos[base + 8 + k] = Math.cos(pRel * ROPE_V11_INV_P[k]);
      sin[base + 8 + k] = Math.sin(pRel * ROPE_V11_INV_P[k]);
    }
    for (let k = 0; k < 2; k++) {
      cos[base + 14 + k] = Math.cos(i * ROPE_V11_INV_I[k]);
      sin[base + 14 + k] = Math.sin(i * ROPE_V11_INV_I[k]);
    }
  }
  return { cos, sin };
}

/**
 * Exact 1:1 mirror of `model_v11.py:compute_piece_relative_cadence_anchors_v11`:
 * Piece-relative top-15% anchor (`col 104 >= 0.85 || col 105 >= 0.85`) gated by
 * minimal real signal (`col 96 + col 103 + col 67 >= 0.30`).
 */
export function isBarCadenceAnchorV11(barFeatures112: Float32Array, m: number): boolean {
  const o = m * OPUSLIN_V11_BAR_FEATURE_DIM;
  const sig = Math.fround(
    Math.fround(barFeatures112[o + 96] + barFeatures112[o + 103]) + barFeatures112[o + 67],
  );
  return (
    sig >= ANCHOR_SIG_THR_V11 &&
    (barFeatures112[o + 104] >= ANCHOR_PCT_THR_V11 || barFeatures112[o + 105] >= ANCHOR_PCT_THR_V11)
  );
}

/**
 * Construct 3-edge Whole-Piece Architectural Form Graph `[3, M, M]` for ONNX/WASM,
 * matching `model_v11.py:build_bar_form_edges_v11` bit-for-bit:
 *   - Edge 0: `theme_recurrence_link` (`root[i] === root[j] && |i - j| >= 6`)
 *   - Edge 1: `same_section_link` (`barSectionId[i] === barSectionId[j]`)
 *   - Edge 2: `cadence_breath_anchor_link` (`(isAnchor[i] && isAnchor[j]) || (isAnchor[j] && |i - j| <= 4)`)
 *     using piece-relative top-15% percentile anchors (`col 104 >= 0.85 || col 105 >= 0.85`)!
 */
export function buildBarFormEdgesV11(
  barFirstOcc: ArrayLike<number>,
  barSectionId: ArrayLike<number>,
  nBars: number,
  barFeatures112?: Float32Array,
): Float32Array {
  const root = computeBarThemeRootsV9(barFirstOcc, nBars);
  const mm = nBars * nBars;
  const out = new Float32Array(OPUSLIN_V11_NUM_BAR_EDGES * mm);
  const hasBf = Boolean(
    barFeatures112 && barFeatures112.length >= nBars * OPUSLIN_V11_BAR_FEATURE_DIM,
  );
  const isAnchor = hasBf ? new Uint8Array(nBars) : null;
  if (isAnchor && barFeatures112) {
    for (let m = 0; m < nBars; m++) {
      isAnchor[m] = isBarCadenceAnchorV11(barFeatures112, m) ? 1 : 0;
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
 * (bit-identical topology to v9/v10, reading 176-dim v11 note features).
 */
export function buildMusicalGraphEdgesV11(
  gid: Int32Array,
  features176: Float32Array,
  noteBarIdx: Int16Array,
  winPhraseIdx: Int32Array,
  start: number,
  end: number,
  scratch?: Float32Array,
): Float32Array {
  const L = end - start;
  const ll = L * L;
  const total = OPUSLIN_V11_NUM_EDGES * ll;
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
    const o = (start + i) * OPUSLIN_V11_FEATURE_DIM;
    gArr[i] = gid[start + i] - g0;
    hUp[i] = features176[o + 76] > 0 ? 1 : 0;
    isMel[i] = features176[o + 35] > 0.85 ? 1 : 0;
    bArr[i] = noteBarIdx[start + i];
    let bestS = 0;
    let bestV = features176[o + 128];
    for (let s = 1; s < 4; s++) {
      const v = features176[o + 128 + s];
      if (v > bestV) {
        bestV = v;
        bestS = s;
      }
    }
    sArr[i] = bestS;
    cHi[i] = features176[o + 132] >= 0.45 ? 1 : 0;
    oHi[i] = features176[o + 141] > 0.05 ? 1 : 0;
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

/**
 * Exact 1:1 TypeScript mirror of `model_v11.py:build_macro_critic_input_v11` (`[M, 144]`).
 */
export function buildMacroCriticInputV11(
  barFeatures112: Float32Array,
  macroPlan10: Float32Array,
  barFirstOcc: ArrayLike<number>,
  nBars: number,
): Float32Array {
  const B11 = OPUSLIN_V11_BAR_FEATURE_DIM; // 112
  const BT = OPUSLIN_V11_BAR_TARGET_DIM; // 10
  const D = OPUSLIN_V11_MACRO_CRITIC_IN_DIM; // 144
  const out = new Float32Array(nBars * D);
  if (nBars <= 0) return out;

  let velSum = 0;
  for (let m = 0; m < nBars; m++) velSum += macroPlan10[m * BT + 0];
  const velMean = velSum / nBars;

  const dv = new Float32Array(nBars);
  const dt = new Float32Array(nBars);
  const ds = new Float32Array(nBars);
  for (let m = 1; m < nBars; m++) {
    dv[m] = macroPlan10[m * BT + 0] - macroPlan10[(m - 1) * BT + 0];
    dt[m] = macroPlan10[m * BT + 1] - macroPlan10[(m - 1) * BT + 1];
    ds[m] = macroPlan10[m * BT + 8] - macroPlan10[(m - 1) * BT + 8];
  }

  for (let m = 0; m < nBars; m++) {
    const dst = m * D;
    const bfOff = m * B11;
    const mpOff = m * BT;
    out.set(barFeatures112.subarray(bfOff, bfOff + B11), dst);
    out.set(macroPlan10.subarray(mpOff, mpOff + BT), dst + B11);

    const vel = macroPlan10[mpOff + 0];
    const tmp = macroPlan10[mpOff + 1];
    const ped = macroPlan10[mpOff + 2];
    const clm = macroPlan10[mpOff + 7];
    const strc = macroPlan10[mpOff + 8];

    const foRaw = barFirstOcc[m];
    const hasFo = foRaw >= 0 ? 1.0 : 0.0;
    const fo = clamp(foRaw, 0, nBars - 1) * BT;

    const p = dst + B11 + BT;
    out[p + 0] = dv[m];
    out[p + 1] = m > 0 ? dv[m] - dv[m - 1] : 0;
    out[p + 2] = dt[m];
    out[p + 3] = m > 0 ? dt[m] - dt[m - 1] : 0;
    out[p + 4] = ds[m];
    out[p + 5] = m > 0 ? ds[m] - ds[m - 1] : 0;
    out[p + 6] = hasFo * (vel - macroPlan10[fo + 0]);
    out[p + 7] = hasFo * (tmp - macroPlan10[fo + 1]);
    out[p + 8] = hasFo * (clm - macroPlan10[fo + 7]);
    out[p + 9] = hasFo * (strc - macroPlan10[fo + 8]);
    out[p + 10] = barFeatures112[bfOff + 96] * -tmp;
    out[p + 11] = barFeatures112[bfOff + 103] * strc;
    out[p + 12] = barFeatures112[bfOff + 67] * strc;
    out[p + 13] = barFeatures112[bfOff + 67] * vel;
    out[p + 14] = barFeatures112[bfOff + 104] * -tmp;
    out[p + 15] = barFeatures112[bfOff + 105] * strc;
    out[p + 16] = barFeatures112[bfOff + 104] * strc;
    out[p + 17] = barFeatures112[bfOff + 105] * vel;
    out[p + 18] = barFeatures112[bfOff + 106] * ped;
    out[p + 19] = barFeatures112[bfOff + 111] * -tmp;
    out[p + 20] = barFeatures112[bfOff + 108] * -tmp;
    out[p + 21] = (vel - velMean) * barFeatures112[bfOff + 105];
  }
  return out;
}

function clampPred12V11(muFinal: Float32Array, x: Float32Array, L: number): Float32Array {
  const out = new Float32Array(L * OPUSLIN_V11_TARGET_DIM);
  for (let i = 0; i < L; i++) {
    const off = i * OPUSLIN_V11_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V11_TARGET_DIM; c++) {
      out[off + c] = clampPerfChV11(c, muFinal[off + c] + x[off + c] / RESIDUAL_SCALE_V11[c]);
    }
  }
  return out;
}

// ── True 4-Voice Polyphonic Performance Decoder (v11 softened climax tanh limit 1.65/1.75) ────

export function decodeOpuslinV11Performance(
  score: ModelScore,
  pred12: Float32Array,
  spans: Array<[number, number]>,
  features176: Float32Array,
  globalTempoBias = 0.0,
  barFeatures112?: Float32Array,
  nBars = 0,
  styleId = 0,
  streamTempoAnchor?: StreamingTempoAnchor,
  noteBarIdx?: Int16Array,
  macroPlan?: Float32Array | null,
): { performance: Performance; writtenDurArr: Float64Array; tempoAnchor: StreamingTempoAnchor } {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;
  const T = OPUSLIN_V11_TARGET_DIM;
  const F = OPUSLIN_V11_FEATURE_DIM;
  const B11 = OPUSLIN_V11_BAR_FEATURE_DIM;

  let calScale = 1.0;
  let calResult: TempoCalibrationResult | null = null;
  if (barFeatures112 && nBars > 0) {
    const f80View = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) f80View.set(features176.subarray(i * F, i * F + 80), i * 80);
    const bf36View = new Float32Array(nBars * 36);
    for (let m = 0; m < nBars; m++)
      bf36View.set(barFeatures112.subarray(m * B11, m * B11 + 36), m * 36);
    calResult = calibrateConcertTempo(score, f80View, bf36View, nBars);
    if (calResult?.applied) calScale = calResult.scale;
  }

  const streamId = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * F + 128;
    let bestS = 0;
    let bestV = features176[o];
    for (let s = 1; s < 4; s++) {
      if (features176[o + s] > bestV) {
        bestV = features176[o + s];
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
      // ONLY explicit fermata (col 58 / notation[4]) triggers gHold's 1.32x floor (NEVER f51!)
      if (nt.notation?.[4] || (features176[fOff + 58] > 0.5 && !nt.fermataRest)) {
        gHold[g] = 1;
      } else if (nt.fermataRest) {
        gFermataRest[g] = 1;
      }
      if (
        (nt.tempoWords && (nt.tempoWords[2] !== 0 || nt.tempoWords[3] !== 0)) ||
        Math.abs(features176[fOff + 50]) > 0.05 ||
        Math.abs(features176[fOff + 51]) > 0.05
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
      // v11 softened tanh limit (`1.65 / 1.75`) matching `eval_v11_suite.py` so climaxes breathe naturally
      const lim = gDirected[g] ? 1.75 : 1.65;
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
    OPUSLIN_V11_GLOBAL_TEMPO_BIAS_MAX,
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
    // 0.0 ms zero-seam streaming clock lock: keep anchored W0 scale uniform across all windows!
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

  const era = inferEraV11(score.composer || '');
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
      e - s >= 2 && (features176[s * F + 80] > 0.5 || Math.abs(features176[s * F + 68]) > 0.5);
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
      const cant = features176[fOff + 132];
      const isOrnHost =
        (nt.ornamentKind ?? 0) > 0 || (nt.notation?.[0] ?? 0) > 0 || features176[fOff + 59] > 0.5;
      const needOrnCtx = isOrnHost || Boolean(nt.graceOrder) || (nt.notation?.[8] ?? 0) > 0;
      const isFastOrOrn =
        nt.length <= 0.25 ||
        (nt.notation?.[8] ?? 0) > 0 ||
        isOrnHost ||
        features176[fOff + 67] > 0.5 ||
        features176[fOff + 60] > 0.5;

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
      const isUnfoldedTrillHost =
        (nt.ornamentKind === 1 || (nt.ornamentKind === undefined && (nt.notation?.[0] ?? 0) > 0)) &&
        nt.length >= 0.5;
      if (isUnfoldedTrillHost) artFactor = Math.max(artFactor, 0.9);
      // Neural-gated slur floor when dry (`predPed < 0.20 && nt.length >= 0.125`, covering fast 16th/sextuplet runs);
      // `guardUnpedaledLegatoV11` additionally catches slurred notes whose actual final pedal lifts (`cc64 < 52`).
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

      if (needOrnCtx) {
        if (!ornamentContext) ornamentContext = {};
        const bi = noteBarIdx && nBars > 0 ? clamp(noteBarIdx[i], 0, nBars - 1) : 0;
        const mpBase = macroPlan && nBars > 0 ? bi * OPUSLIN_V11_BAR_TARGET_DIM : -1;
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
            ? clamp(0.55 * -macroPlan![mpBase + 8] - 0.35 * features176[fOff + 99], -1.45, 1.45)
            : clamp(-0.2 * features176[fOff + 99], -1.45, 1.45);
        const bClm =
          barFeatures112 && nBars > 0
            ? barFeatures112[bi * B11 + 67]
            : Math.max(0, pred12[off + 11]);
        const bOcc = features176[fOff + 142];
        const bOrnD = barFeatures112 && nBars > 0 ? barFeatures112[bi * B11 + 94] : 0.15;
        ornamentContext[i] = [
          clamp(pred12[off + 11], -1.0, 1.0),
          clamp(features176[fOff + 96], 0.0, 1.0),
          clamp(features176[fOff + 99], 0.0, 1.0),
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
          features176[fOff + 139],
          features176[fOff + 137],
          bOrnD,
        ];
      }
    }

    if (isArpChord && e - s >= 2) {
      const dir = features176[s * F + 68] < 0 ? -1 : 1;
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

  // Identify grace-only and staccato-only onset groups before applying clearance & pedal planning
  const gIsGrace = new Uint8Array(gCount);
  const gAllStacc = new Uint8Array(gCount);
  const gSuppressBassGraceLift = new Uint8Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let allG = 1,
      allS = 1;
    for (let i = s; i < e; i++) {
      if (!notes[i].notation?.[8] && !notes[i].graceOrder) allG = 0;
      if (!notes[i].notation?.[3]) allS = 0;
    }
    gIsGrace[g] = allG;
    gAllStacc[g] = allS;
  }

  // Post-onset grace-to-principal clearance guard:
  // Ensures principal melody-lead (negative vRubSec + vAsySec) NEVER collapses the gap between
  // the last grace note and the earliest principal chord strike below ~55-74 ms (e.g. Schumann
  // Träumerei Bar 3 `Bb2 -> F3~ -> F5` where -62 ms melody-lead previously crushed F3->F5 to 18 ms!).
  for (let gStart = 0; gStart < gCount; ) {
    if (!gIsGrace[gStart]) {
      gStart++;
      continue;
    }
    let gEnd = gStart;
    while (gEnd + 1 < gCount && gIsGrace[gEnd + 1] && gQ[gEnd + 1] - gQ[gEnd] <= 0.26) {
      gEnd++;
    }
    const gPrinc = gEnd + 1;
    if (gPrinc < gCount && !gIsGrace[gPrinc] && gQ[gPrinc] - gQ[gEnd] <= 0.26) {
      const [sp, ep] = spans[gPrinc];
      let princEarliest = Infinity;
      let minPrincPitch = 127;
      for (let i = sp; i < ep; i++) {
        if (outNotes[i].s < princEarliest) princEarliest = outNotes[i].s;
        if (notes[i].p < minPrincPitch) minPrincPitch = notes[i].p;
      }

      let firstGraceEarliest = Infinity;
      let lastGraceLatest = -Infinity;
      let maxGracePitch = 0;
      let anyLongTiedGrace = false;
      for (let g = gStart; g <= gEnd; g++) {
        const [sg, eg] = spans[g];
        for (let i = sg; i < eg; i++) {
          if (g === gStart && outNotes[i].s < firstGraceEarliest)
            firstGraceEarliest = outNotes[i].s;
          if (g === gEnd && outNotes[i].s > lastGraceLatest) lastGraceLatest = outNotes[i].s;
          if (notes[i].p > maxGracePitch) maxGracePitch = notes[i].p;
          if (notes[i].length >= 0.45) anyLongTiedGrace = true;
        }
      }

      const groupNatScale =
        lockGroup >= 0 ? (gPrinc <= lockGroup ? prefixNatScale : tailNatScale) : natScale;
      const localSpq = gRefSpq[gPrinc] * gStretch[gPrinc] * groupNatScale;
      const isBassRolledGrace =
        maxGracePitch < 60 && (maxGracePitch < minPrincPitch || anyLongTiedGrace);
      const minGapSec =
        isBassRolledGrace || anyLongTiedGrace
          ? clamp(0.062 * clamp(localSpq / 0.85, 1.0, 1.22), 0.062, 0.076)
          : clamp(0.055 * clamp(localSpq / 0.65, 0.9, 1.18), 0.05, 0.065);

      const curGap = princEarliest - lastGraceLatest;
      if (curGap < minGapSec) {
        const deficit = minGapSec - curGap;
        let minAllowedStart = 0;
        if (gStart > 0) {
          const [sPrev, ePrev] = spans[gStart - 1];
          let prevLatest = 0;
          for (let i = sPrev; i < ePrev; i++) prevLatest = Math.max(prevLatest, outNotes[i].s);
          minAllowedStart =
            prevLatest + Math.min(0.045, Math.max(0.02, (princEarliest - prevLatest) * 0.22));
        }
        const maxShiftEarlier = Math.max(0, firstGraceEarliest - minAllowedStart);
        const shiftEarlier = Math.min(deficit, maxShiftEarlier);
        if (shiftEarlier > 0) {
          for (let g = gStart; g <= gEnd; g++) {
            const [sg, eg] = spans[g];
            for (let i = sg; i < eg; i++) {
              outNotes[i].s = Math.max(0, outNotes[i].s - shiftEarlier);
            }
          }
          lastGraceLatest -= shiftEarlier;
        }
        // If preceding headroom was tight and a principal melody note jumped early ahead of gTimeNat,
        // gently rein in only the excessive early melody-lead so it never swallows the final grace note.
        const remDeficit = minGapSec - (princEarliest - lastGraceLatest);
        if (remDeficit > 0.002) {
          const targetPrincFloor = Math.min(gTimeNat[gPrinc], lastGraceLatest + minGapSec);
          for (let i = sp; i < ep; i++) {
            if (outNotes[i].s < targetPrincFloor) {
              outNotes[i].s = targetPrincFloor;
            }
          }
        }
      }

      // Harmonic bass grace roll (e.g. `Bb2 -> F3~ -> [D4, F4, F5]`): clear pedal cleanly at
      // the start of the bass grace run and hold through the chord instead of double-flapping!
      if (isBassRolledGrace) {
        for (let g = gStart + 1; g <= gPrinc; g++) gSuppressBassGraceLift[g] = 1;
      }
    }
    gStart = gEnd + 1;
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

  // Clean short untied grace-note key release before principal chord's syncopated catch
  // (never chop tied held bass graces like Träumerei `F3~` whose written length >= 0.45 beats!)
  for (let g = 0; g + 1 < gCount; g++) {
    if (!gIsGrace[g] || gIsGrace[g + 1] || gQ[g + 1] - gQ[g] > 0.26) continue;
    const [s0, e0] = spans[g];
    const [s1, e1] = spans[g + 1];
    let nextStrike = Infinity;
    for (let i = s1; i < e1; i++) nextStrike = Math.min(nextStrike, outNotes[i].s);
    for (let i = s0; i < e0; i++) {
      if (outNotes[i].s < nextStrike && notes[i].length <= 0.35) {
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
        if (!gSuppressBassGraceLift[g + 1]) {
          pedLiftPlan[g + 1] = Math.max(pedLiftPlan[g + 1], 0.65);
        }
        if (g === 0 || pedDepthPlan[g - 1] < 0.2) pedDepthPlan[g] = Math.min(pedDepthPlan[g], 0.12);
      }
    }
  }
  // When a harmonic bass grace roll already refreshes the pedal at its first bass note,
  // suppress redundant double-lifts on the immediately following rolled bass tone & chord arrival!
  for (let g = 1; g < gCount; g++) {
    if (!gSuppressBassGraceLift[g]) continue;
    const [sg] = spans[g];
    const harmClash = Math.max(features176[sg * F + 77], features176[sg * F + 123]);
    if (harmClash < 0.65) {
      pedLiftPlan[g] = 0;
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
    // Continuous calibrated `ch5 -> CC64` mapping without backward `nextDepth` smearing:
    // preserves neural half-pedaling (`0.18..1.0 -> CC 24..127`) cleanly across all eras.
    const effectiveDepth = pedDepthPlan[g];
    const minPedalDepth = 0.18;
    let targetCC = 0;
    if (effectiveDepth >= minPedalDepth) {
      targetCC = Math.round(
        24 + ((effectiveDepth - minPedalDepth) / (1.0 - minPedalDepth)) * (127 - 24),
      );
    }

    const catchDelay = clamp(gPedCatch[g] * 0.1, 0.016, Math.min(0.095, nextGap * 0.58));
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
      const harmClash = Math.max(features176[s * F + 77], features176[s * F + 123]);
      // Disable dirty half-lift flutter on Baroque/Classical and require strong neural trough + clean harmony
      const useFlutter =
        !isBaroque &&
        !isClassical &&
        !heldTooLong &&
        trough >= 0.18 &&
        harmClash < 0.68 &&
        targetCC >= 82;
      const liftT = earliestStrike + 0.005;
      if (useFlutter) {
        const troughCC = clamp(Math.round(24 + trough * 68), 30, Math.min(72, targetCC - 22));
        emitPedal(liftT, troughCC);
        emitPedal(Math.max(liftT + 0.018, earliestStrike + catchDelay), targetCC);
      } else {
        emitPedal(liftT, 0);
        emitPedal(Math.max(liftT + 0.014, earliestStrike + catchDelay), targetCC);
      }
      lastRefreshT = t;
    } else if (Math.abs(targetCC - curPedal) >= 4) {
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

// ── Score Cache, Symmetric Window Blending & ONNX Runtime ───────────────────────────────────

interface ScoreV11Cache {
  key: string;
  extracted: OpuslinV11Extracted;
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

let cachedV11: ScoreV11Cache | null = null;

export function resetOpuslinV11CacheForTests(): void {
  cachedV11 = null;
}

export function scoreCacheKeyV11(score: ModelScore): string {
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
        Math.round((nt.followingRest || 0) * 16) ^
        twHash ^
        (nt.arpeggio ? 1 : 0) ^
        ((nt.ornamentKind ?? 0) << 1) ^
        ((nt.notation?.[8] ?? 0) << 4) ^
        (nt.graceOrder ? 32 : 0)) |
      0;
  }
  const pedSig = score.pedals?.length ?? 0;
  const metroSig = score.hasMetronome ? 1 : 0;
  return `v11|${score.composer}|${n}|${pedSig}|${metroSig}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}

export function blendWindowPred12V11(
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
  const winStride = L * OPUSLIN_V11_TARGET_DIM;

  for (let i = 0; i < L; i++) {
    let w = 1.0;
    if (ovLeft > 1 && i < ovLeft) w *= 0.5 * (1.0 - Math.cos((Math.PI * i) / (ovLeft - 1)));
    if (ovRight > 1 && i >= L - ovRight) {
      const j = i - (L - ovRight);
      w *= 0.5 * (1.0 + Math.cos((Math.PI * j) / (ovRight - 1)));
    }
    const gIdx = start + i;
    weightSum[gIdx] += w;
    const dst = gIdx * OPUSLIN_V11_TARGET_DIM;
    if (singleAccum) {
      const src = i * OPUSLIN_V11_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V11_TARGET_DIM; c++)
        singleAccum[dst + c] += w * winPred12[src + c];
    } else {
      const multiAccum = accum as readonly Float32Array[];
      for (let k = 0; k < count; k++) {
        const src = k * winStride + i * OPUSLIN_V11_TARGET_DIM;
        const acc = multiAccum[k];
        for (let c = 0; c < OPUSLIN_V11_TARGET_DIM; c++) acc[dst + c] += w * winPred12[src + c];
      }
    }
  }
}

export function normalizePred12ByWeightSumV11(
  pred12: Float32Array,
  weightSum: Float32Array,
  noteCount = weightSum.length,
): void {
  for (let i = 0; i < noteCount; i++) {
    const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
    const off = i * OPUSLIN_V11_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V11_TARGET_DIM; c++) pred12[off + c] *= inv;
  }
}

function getOrBuildScoreV11Cache(score: ModelScore, styledKey: string): ScoreV11Cache {
  const key = scoreCacheKeyV11(score);
  if (cachedV11 && cachedV11.key === key) {
    if (styledKey && cachedV11.styledKey !== styledKey) {
      cachedV11.styledKey = styledKey;
      cachedV11.styledBarCtx = null;
      cachedV11.styledMacroPlan = null;
      cachedV11.styledTempoBias = 0;
      cachedV11.styledFlowCtx.fill(null);
      cachedV11.styledMu.fill(null);
    }
    return cachedV11;
  }

  const extracted = extractOpuslinV11Features(score);
  const windows = buildOpuslinV7Windows(score.notes.length);
  cachedV11 = {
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
  return cachedV11;
}

export interface OpuslinV11Options {
  styleId?: number;
  cfgScale?: number;
  temperature?: number;
  macroTemperature?: number;
  steps?: 2 | 4;
  macroBestOf?: number;
  usePrefixInpaint?: boolean;
  zStyle?: Float32Array;
  onPartial?: (
    partial: OpuslinV11RawResult,
    doneWindows: number,
    totalWindows: number,
    readyNotes: number,
  ) => void;
  helperPorts?: MessagePort[];
}

export interface OpuslinV11WindowJob {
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
  prefixPred12?: Float32Array | null;
  prefixLen?: number;
  features: Float32Array;
  noteBarIdx: Int16Array;
  barFirstOcc: Int16Array;
  phraseId: Int16Array;
  gid: Int32Array;
  nBars: number;
}

let sharedGraphEdgeBufV11: Float32Array | null = null;
function getGraphEdgeScratchV11(L: number): Float32Array {
  const need = OPUSLIN_V11_NUM_EDGES * L * L;
  if (!sharedGraphEdgeBufV11 || sharedGraphEdgeBufV11.length < need) {
    sharedGraphEdgeBufV11 = new Float32Array(
      Math.max(need, OPUSLIN_V11_NUM_EDGES * OPUSLIN_V11_WINDOW_LEN * OPUSLIN_V11_WINDOW_LEN),
    );
  }
  return sharedGraphEdgeBufV11;
}

interface OpuslinV11WindowEncoderCache {
  getActive: () => { flowCtx: Float32Array; mu: Float32Array } | null;
  setActive: (flowCtx: Float32Array, mu: Float32Array) => void;
  getUncondMu: () => Float32Array | null;
  setUncond: (flowCtx: Float32Array, mu: Float32Array) => void;
}

interface OpuslinV11WindowRuntime {
  zStyleTensor: Tensor;
  zZeroTensor: Tensor | null;
  cfgTensor: Tensor;
  run: Run;
  onStep?: () => void;
  encoderCache?: OpuslinV11WindowEncoderCache;
}

async function executeOpuslinV11Window(
  job: Omit<OpuslinV11WindowJob, 'zStyleArr'>,
  runtime: OpuslinV11WindowRuntime,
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
    prefixPred12,
    prefixLen = 0,
    features,
    noteBarIdx,
    barFirstOcc,
    phraseId,
    gid,
    nBars,
  } = job;
  const { zStyleTensor, zZeroTensor, cfgTensor, run, onStep, encoderCache } = runtime;
  const L = end - start;
  const T = OPUSLIN_V11_TARGET_DIM;
  const useCfg =
    Math.abs(effCfg - 1.0) > 1e-3 && Boolean(zZeroTensor && uncondBarCtx && uncondMacroPlan);
  const ts = steps === 4 ? OPUSLIN_V11_TS4 : OPUSLIN_V11_TS2;

  const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV7(phraseId, start, end);
  const { cos, sin } = buildDualBand2DRoPEV11(score.notes, features, start, end);
  const edges = buildMusicalGraphEdgesV11(
    gid,
    features,
    noteBarIdx,
    winPhraseIdx,
    start,
    end,
    getGraphEdgeScratchV11(L),
  );

  const rcTensor = float(cos, [1, 1, L, 16]);
  const rsTensor = float(sin, [1, 1, L, 16]);
  const geTensor = float(edges, [1, OPUSLIN_V11_NUM_EDGES, L, L]);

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
        features.subarray(start * OPUSLIN_V11_FEATURE_DIM, end * OPUSLIN_V11_FEATURE_DIM),
        [1, L, OPUSLIN_V11_FEATURE_DIM],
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
        const nmTensor = float(nmArr, [1, L, OPUSLIN_V11_MACRO_COND_DIM]);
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
      const priorCfg = computePriorCfgV11(effCfg);
      muFinal = new Float32Array(muCond.length);
      for (let i = 0; i < muCond.length; i++) {
        muFinal[i] = clampPerfChV11(i % T, muU[i] + priorCfg * (muCond[i] - muU[i]));
      }
    }
    onStep?.();

    // PianoFlow Causal Prefix-Inpainting setup (matching `model_v11.py:sample_ode` & `export_onnx_v11.py`)
    const nPref =
      prefixPred12 && prefixLen > 0
        ? Math.min(L, prefixLen, Math.floor(prefixPred12.length / T))
        : 0;
    const prefixRArr = new Float32Array(L * T);
    const inpaintMaskArr = new Float32Array(L);
    const x = x0Slice.slice();
    if (nPref > 0 && prefixPred12) {
      for (let i = 0; i < nPref; i++) {
        inpaintMaskArr[i] = 1.0;
        const off = i * T;
        for (let c = 0; c < T; c++) {
          const pr = (prefixPred12[off + c] - muFinal[off + c]) * RESIDUAL_SCALE_V11[c];
          prefixRArr[off + c] = pr;
          x[off + c] = pr;
        }
      }
    }

    const fctxTensor = float(flowCtxArr, [1, L, OPUSLIN_V11_ENC_DIM]);
    const prefixRTensor = float(prefixRArr, [1, L, T]);
    const inpaintMaskTensor = float(inpaintMaskArr, [1, L, 1]);
    let hPrevTensor: Tensor = float(new Float32Array(L * OPUSLIN_V11_ENC_DIM), [
      1,
      L,
      OPUSLIN_V11_ENC_DIM,
    ]);
    try {
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, T]);
        const tTensor = float([ts[sIdx]], [1]);
        const dtTensor = float([dt], [1]);
        const hasPrevTensor = float([sIdx > 0 ? 1.0 : 0.0], [1]);
        let fOut: Awaited<ReturnType<Run>> | null = null;
        try {
          fOut = await run('flow', {
            x_t: xTensor,
            t: tTensor,
            dt_span: dtTensor,
            flow_ctx: fctxTensor,
            z_style: zStyleTensor,
            rope_cos: rcTensor,
            rope_sin: rsTensor,
            graph_edges: geTensor,
            cfg_scale: cfgTensor,
            h_prev: hPrevTensor,
            has_prev: hasPrevTensor,
            prefix_r: prefixRTensor,
            inpaint_mask: inpaintMaskTensor,
          });
          const vArr = values(fOut.v);
          for (let i = 0; i < x.length; i++) x[i] += dt * vArr[i];
          if (nPref > 0) {
            x.set(prefixRArr.subarray(0, nPref * T), 0);
          }
          hPrevTensor.dispose();
          hPrevTensor = fOut.h_next;
        } finally {
          xTensor.dispose();
          tTensor.dispose();
          dtTensor.dispose();
          hasPrevTensor.dispose();
          fOut?.v?.dispose();
        }
        onStep?.();
      }
    } finally {
      hPrevTensor.dispose();
      inpaintMaskTensor.dispose();
      prefixRTensor.dispose();
      fctxTensor.dispose();
    }

    const pred12 = clampPred12V11(muFinal, x, L);
    if (nPref > 0 && prefixPred12) {
      pred12.set(prefixPred12.subarray(0, nPref * T), 0);
    }
    return pred12;
  } finally {
    rcTensor.dispose();
    rsTensor.dispose();
    geTensor.dispose();
  }
}

export async function runOpuslinV11SingleWindow(
  job: OpuslinV11WindowJob,
  run: Run,
  onStep?: () => void,
): Promise<Float32Array> {
  const useCfg =
    Math.abs(job.effCfg - 1.0) > 1e-3 && Boolean(job.uncondBarCtx && job.uncondMacroPlan);
  const zStyleTensor = float(job.zStyleArr, [1, OPUSLIN_V11_STYLE_DIM]);
  const zZeroTensor = useCfg
    ? float(new Float32Array(OPUSLIN_V11_STYLE_DIM), [1, OPUSLIN_V11_STYLE_DIM])
    : null;
  const cfgTensor = float([job.effCfg], [1]);

  try {
    return await executeOpuslinV11Window(job, {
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

/**
 * OpuslinRubato v11 ONNX/WASM performer matching `export_onnx_v11.py` 1:1:
 * - Level-1 Generative Whole-Piece Macro-Flow (`bar_features[112]`, `bar_graph_edges[3]`, `x0_macro[10]`, `cfg_scale`)
 *   + optional `macro_critic` Best-of-N reranking when `options.macroBestOf > 1`!
 * - Level-2 Slimmed Phrase (`d=192`) + Level-3 Huginn `1+4+1` Encoder + `LoopCD`
 * - Level-4 8-Edge `iMF` (`dt_span`) + 256-Note Causal Prefix-Inpainting Flow + 0.0 ms zero-seam streaming lock!
 */
export async function opuslinPerformerV11(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  options: OpuslinV11Options = {},
): Promise<OpuslinV11RawResult> {
  const n = score.notes.length;
  if (!n) return { notes: [], pedals: [] };

  const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V11_NUM_STYLES - 1);
  const zStyleArr = getStyleLatentV11(styleId, options.zStyle);
  const isStyled = styleId !== 0 || Boolean(options.zStyle);
  const effCfg = isStyled
    ? clamp(options.cfgScale ?? OPUSLIN_V11_DEFAULT_CFG_SCALE, 1.0, 2.5)
    : 1.0;
  const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
  const steps: 2 | 4 = (options.steps ?? 2) >= 4 ? 4 : 2;
  const temp = options.temperature ?? OPUSLIN_V11_DEFAULT_TEMP;
  const macroTemp = options.macroTemperature ?? OPUSLIN_V11_DEFAULT_MACRO_TEMP;
  const macroBestOf = Math.max(1, Math.min(16, Math.round(options.macroBestOf ?? 1)));

  const styledKey = isStyled
    ? options.zStyle
      ? Array.from(options.zStyle.slice(0, 6)).join(',')
      : String(styleId)
    : '';
  const cache = getOrBuildScoreV11Cache(score, styledKey);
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
  const isStreaming = Boolean(options.onPartial && windows.length > 1);
  // Keep Causal Prefix-Inpainting strictly for live streaming W0->W1 zero-jump mode;
  // offline full-piece playback uses bidirectional cosine overlap-add to preserve right-edge lookahead.
  const usePrefixInpaint = options.usePrefixInpaint ?? isStreaming;

  const totalWork = 1 + windows.length * (1 + steps);
  let doneWork = 0;

  const zStyleTensor = float(zStyleArr, [1, OPUSLIN_V11_STYLE_DIM]);
  const zZeroTensor =
    useCfg || isStyled
      ? float(new Float32Array(OPUSLIN_V11_STYLE_DIM), [1, OPUSLIN_V11_STYLE_DIM])
      : null;
  const cfgTensor = float([effCfg], [1]);
  const cfgOneTensor = float([1.0], [1]);

  const x0MacroArr = new Float32Array(macroBestOf * nBars * OPUSLIN_V11_BAR_TARGET_DIM);
  for (let i = 0; i < x0MacroArr.length; i++) x0MacroArr[i] = normal() * macroTemp;

  const x0Piece = new Float32Array(n * OPUSLIN_V11_TARGET_DIM);
  for (let i = 0; i < x0Piece.length; i++) x0Piece[i] = normal() * temp;

  const accum = new Float32Array(n * OPUSLIN_V11_TARGET_DIM);
  const weightSum = new Float32Array(n);
  let activeTempoBias = 0.0;
  let streamTempoAnchor: StreamingTempoAnchor | undefined;
  let activeMacroPlanForDecode: Float32Array | null = null;

  try {
    // 1. Level-1 Generative Whole-Piece Macro-Flow (`in=112`, `3` piece-relative bar graph edges, `x0_macro`, `cfg_scale`)
    const needActiveMacro = isStyled ? !cache.styledBarCtx : !cache.uncondBarCtx;
    const needUncondMacro = (useCfg || isStyled) && !cache.uncondBarCtx;
    if (needActiveMacro || needUncondMacro) {
      const bfTensor = float(barFeatures, [1, nBars, OPUSLIN_V11_BAR_FEATURE_DIM]);
      const bgeArr = buildBarFormEdgesV11(barFirstOcc, barSectionId, nBars, barFeatures);
      const bgeTensor = float(bgeArr, [1, OPUSLIN_V11_NUM_BAR_EDGES, nBars, nBars]);
      try {
        if (needActiveMacro) {
          let bestBarCtx: Float32Array | null = null;
          let bestMacroPlan: Float32Array | null = null;
          let bestTb = 0.0;
          let bestScore = -Infinity;
          const mStride = nBars * OPUSLIN_V11_BAR_TARGET_DIM;

          for (let k = 0; k < macroBestOf; k++) {
            const x0mTensor = float(x0MacroArr.subarray(k * mStride, (k + 1) * mStride), [
              1,
              nBars,
              OPUSLIN_V11_BAR_TARGET_DIM,
            ]);
            let mOut: Awaited<ReturnType<Run>> | null = null;
            try {
              mOut = await run('macro', {
                bar_features: bfTensor,
                bar_graph_edges: bgeTensor,
                z_style: zStyleTensor,
                x0_macro: x0mTensor,
                cfg_scale: cfgTensor,
              });
              const bCtx = values(mOut.bar_ctx).slice();
              const mPlan = values(mOut.macro_plan).slice();
              const tb = values(mOut.global_tempo_bias)[0] ?? 0.0;
              let candScore = 0.0;
              if (macroBestOf > 1) {
                const mcInArr = buildMacroCriticInputV11(barFeatures, mPlan, barFirstOcc, nBars);
                const mcInTensor = float(mcInArr, [1, nBars, OPUSLIN_V11_MACRO_CRITIC_IN_DIM]);
                let mcOut: Awaited<ReturnType<Run>> | null = null;
                try {
                  mcOut = await run('macro_critic', {
                    macro_critic_in: mcInTensor,
                    bar_graph_edges: bgeTensor,
                  });
                  candScore = values(mcOut.score)[0] ?? 0.0;
                } finally {
                  mcInTensor.dispose();
                  mcOut?.score?.dispose();
                }
              }
              if (bestMacroPlan === null || candScore > bestScore) {
                bestScore = candScore;
                bestBarCtx = bCtx;
                bestMacroPlan = mPlan;
                bestTb = tb;
              }
            } finally {
              x0mTensor.dispose();
              mOut?.bar_ctx?.dispose();
              mOut?.macro_plan?.dispose();
              mOut?.global_tempo_bias?.dispose();
            }
          }

          if (!isStyled) {
            cache.uncondBarCtx = bestBarCtx!;
            cache.uncondMacroPlan = bestMacroPlan!;
            cache.uncondTempoBias = bestTb;
          } else {
            cache.styledBarCtx = bestBarCtx!;
            cache.styledMacroPlan = bestMacroPlan!;
            cache.styledTempoBias = bestTb;
          }
        }

        if (needUncondMacro && zZeroTensor) {
          const x0mZero = float(new Float32Array(nBars * OPUSLIN_V11_BAR_TARGET_DIM), [
            1,
            nBars,
            OPUSLIN_V11_BAR_TARGET_DIM,
          ]);
          let mOutU: Awaited<ReturnType<Run>> | null = null;
          try {
            mOutU = await run('macro', {
              bar_features: bfTensor,
              bar_graph_edges: bgeTensor,
              z_style: zZeroTensor,
              x0_macro: x0mZero,
              cfg_scale: cfgOneTensor,
            });
            cache.uncondBarCtx = values(mOutU.bar_ctx).slice();
            cache.uncondMacroPlan = values(mOutU.macro_plan).slice();
            cache.uncondTempoBias = values(mOutU.global_tempo_bias)[0] ?? 0.0;
          } finally {
            x0mZero.dispose();
            mOutU?.bar_ctx?.dispose();
            mOutU?.macro_plan?.dispose();
            mOutU?.global_tempo_bias?.dispose();
          }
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

    const hasCachedWindows = isStyled
      ? Boolean(cache.styledFlowCtx[1])
      : Boolean(cache.uncondFlowCtx[1]);
    // Prefix-inpainting runs causally window-by-window; only spin parallel helpers when disabled or non-streaming override
    const helperPorts =
      !usePrefixInpaint && !hasCachedWindows && windows.length >= 3 && options.helperPorts?.length
        ? options.helperPorts
        : [];

    const completedWins = new Map<number, Float32Array>();
    let committedCount = 0;
    let lastEmittedWIdx = -1;
    let prevWinPred: Float32Array | null = null;
    let prevWinStart = 0;

    const drainCommitted = () => {
      let lastWIdx = -1;
      let lastEnd = 0;
      while (completedWins.has(committedCount)) {
        const wIdx = committedCount;
        const winPred12 = completedWins.get(wIdx)!;
        completedWins.delete(wIdx);
        const [start, end] = windows[wIdx];
        const L = end - start;
        prevWinPred = winPred12;
        prevWinStart = start;
        if (isStreaming) {
          const ovLen = wIdx > 0 ? Math.min(L, windows[wIdx - 1][1] - start) : 0;
          commitStreamingWindowPred12V7(accum, weightSum, winPred12, start, L, ovLen);
          lastWIdx = wIdx;
          lastEnd = end;
        } else {
          blendWindowPred12V11(accum, weightSum, winPred12, windows, wIdx);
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
          } = decodeOpuslinV11Performance(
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
            // Lock at windows[1][0] (256) so W1's overlap [256..512) NEVER mutates the locked prefix!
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
      const T = OPUSLIN_V11_TARGET_DIM;
      let prefixSlice: Float32Array | null = null;
      let prefixLen = 0;
      if (usePrefixInpaint && wIdx > 0 && prevWinPred) {
        prefixLen = computePrefixInpaintLenV11(windows, wIdx);
        const relOff = start - prevWinStart;
        if (prefixLen > 0 && relOff >= 0 && (relOff + prefixLen) * T <= prevWinPred.length) {
          prefixSlice = prevWinPred.subarray(relOff * T, (relOff + prefixLen) * T);
        } else {
          prefixLen = 0;
        }
      }

      return executeOpuslinV11Window(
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
          x0Slice: x0Piece.subarray(start * T, end * T),
          prefixPred12: prefixSlice,
          prefixLen,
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
              .subarray(start * OPUSLIN_V11_TARGET_DIM, end * OPUSLIN_V11_TARGET_DIM)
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
              .subarray(s0 * OPUSLIN_V11_TARGET_DIM, e0 * OPUSLIN_V11_TARGET_DIM)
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
    cfgOneTensor.dispose();
  }

  if (!(options.onPartial && windows.length > 1)) {
    normalizePred12ByWeightSumV11(accum, weightSum, n);
  }

  const { performance, writtenDurArr } = decodeOpuslinV11Performance(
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
