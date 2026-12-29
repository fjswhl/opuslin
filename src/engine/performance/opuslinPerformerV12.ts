/**
 * OpuslinRubato v12 (`ORV12`, magic `"OR12"` = `0x3231524F`) — Whole-Piece Bar-to-Beat Continuous Spine
 * + Asymmetric Onset-Group Compression (`G <= 1024, N <= 3072`) + 256-Group Causal Prefix-Inpainting
 * + Local-±16 Banded Intra-Chord Voicing & Residual Flow + Embedded `MicroGestureHeadV12` (`44-D`)
 * + Score-Adaptive `StylePriorRouterV12` (`z_canon` + 3-mode `z_arc` GMM) + `TempoCalibratorV3`.
 *
 * Strictly zero UI/i18n/acoustic DSP changes. Includes:
 *   1. Exact v12 176-D score features with revived browser-recomputable `col 162` (`pedal_clear_urgency`).
 *   2. Whole-Piece Bar (`M <= 1024`), Beat-Grid (`T <= 1536`, 4-edge graph), and Onset-Group
 *      (`G <= 1024, N <= 3072`, 8-edge group graph, 256-group Prefix-Inpainting windows) builders.
 *   3. Exact pure-TypeScript CPU W8 reference engine (`RubatoCpuEngineV12`) matching `export_wg_v12.py`
 *      bit-tightly (fallback when WebGPU is unavailable AND parity oracle for `rubatoWebGpuV12.ts`).
 *   4. Full 12-channel decoder reusing Campaign A continuous `ch5 -> CC64`, `ch7`/`ch8` calibrations,
 *      `TempoCalibratorV3` blended cleanly with Campaign A4 guards, and embedded `44-D` `MicroGestureHeadV12`.
 */

import { scoreCandidatesHlCritic } from './hlCritic';
import {
  buildHlArpeggioInputFromV12Features,
  populateOrnamentNeighborCtx,
  populateOrnamentNeighborCtxFromPitches,
  predictHlArpeggioRoll,
  predictHlOrnament,
} from './hlOrnaments';
import { inferHlPedalEra, refinePedalWithHlHybrid } from './hlPedal';
import {
  blendHlWithOrv12Tempo,
  extractHlTempoBioStats,
  predictHlTempoFull,
} from './hlTempoCalibrator';
import {
  calibrateConcertTempo,
  clampStyledTempoBias,
  extractTempoFingerprint,
  type TempoCalibrationResult,
} from './tempoCalibrator';
import {
  computeBarThemeRootsV11,
  extractOpuslinV11Features,
  finalizeOpuslinV11Pedals,
  guardUnpedaledLegatoV11,
  isBarCadenceAnchorV11,
  type OpuslinV11Extracted,
  type OpuslinV11RawResult,
  type StreamingTempoAnchor,
  type XmlExtrasV11,
} from './opuslinPerformerV11';
import { clamp, decodeMicroGestureHeadV12, type MicroGestureHeadPrediction } from './mlpPrimitives';
import type {
  ModelScore,
  OrnamentContextTuple,
  Pedal,
  Performance,
  Progress,
  TempoAnchor,
} from './types';

// ============================================================================
// Locked OR12 Schema Constants
// ============================================================================

export const MAGIC_ORV12 = 0x3231524f; // "OR12" little-endian (4F 52 31 32)

export const OPUSLIN_V12_FEATURE_DIM = 176; // 11 * 16 (with revived col 162!)
export const OPUSLIN_V12_BAR_FEATURE_DIM = 112; // 7 * 16
export const OPUSLIN_V12_BEAT_FEATURE_DIM = 64; // 4 * 16
export const OPUSLIN_V12_TARGET_DIM = 12;
export const OPUSLIN_V12_BAR_TARGET_DIM = 10;
export const OPUSLIN_V12_BEAT_TARGET_DIM = 12;
export const OPUSLIN_V12_NOTE_DELTA_DIM = 5;
export const OPUSLIN_V12_NOTE_DELTA_INDICES = [0, 2, 3, 4, 9] as const;
export const OPUSLIN_V12_GROUP_SHARED_INDICES = [1, 5, 6, 7, 8, 10, 11] as const;

export const OPUSLIN_V12_STYLE_DIM = 32;
export const OPUSLIN_V12_ARC_DIM = 8;
export const OPUSLIN_V12_ARC_GMM_MODES = 3;
export const OPUSLIN_V12_NUM_STYLES = 16;

export const OPUSLIN_V12_MAX_BARS = 1024;
export const OPUSLIN_V12_MAX_BEATS = 1536;
export const OPUSLIN_V12_BEAT_OVERLAP = 256;
export const OPUSLIN_V12_MAX_GROUPS = 1024;
export const OPUSLIN_V12_MAX_WIN_NOTES = 3072;
export const OPUSLIN_V12_PREFIX_INPAINT_GROUPS = 256;
export const OPUSLIN_V12_LOCAL_ATTN_RADIUS = 16;

export const OPUSLIN_V12_NUM_BAR_EDGES = 3;
export const OPUSLIN_V12_NUM_BEAT_EDGES = 4;
export const OPUSLIN_V12_NUM_GROUP_EDGES = 8;
export const OPUSLIN_V12_NUM_LOCAL_NOTE_EDGES = 2;

export const OPUSLIN_V12_BAR_DIM = 192;
export const OPUSLIN_V12_BEAT_DIM = 192;
export const OPUSLIN_V12_BEAT_BAR_COND_DIM = 224;
export const OPUSLIN_V12_BEAT_FLOW_DIM = 192;
export const OPUSLIN_V12_BEAT_CRITIC_IN_DIM = 96;
export const OPUSLIN_V12_BEAT_CRITIC_DIM = 128;
export const OPUSLIN_V12_STEM_DIM = 192;
export const OPUSLIN_V12_GROUP_DIM = 384;
export const OPUSLIN_V12_GROUP_BEAT_COND_DIM = 240;
export const OPUSLIN_V12_NOTE_REFINER_DIM = 192;
export const OPUSLIN_V12_NOTE_FLOW_DIM = 192;

export const OPUSLIN_V12_GESTURE_TAG_DIM = 32;
export const OPUSLIN_V12_MICRO_GESTURE_IN_DIM = 640;
export const OPUSLIN_V12_MICRO_GESTURE_HID_DIM = 256;
export const OPUSLIN_V12_MICRO_GESTURE_OUT_DIM = 44;
export const OPUSLIN_V12_MAX_MICRO_GESTURES = 128;

export const OPUSLIN_V12_TEMPO_SUMMARY_DIM = 64;
export const OPUSLIN_V12_GLOBAL_TEMPO_BIAS_MAX = 0.24;

export const OPUSLIN_V12_DEFAULT_CFG_SCALE = 1.45;
export const OPUSLIN_V12_DEFAULT_BEAT_TEMP = 0.72;
export const OPUSLIN_V12_DEFAULT_BEAT_BO = 16;
export const OPUSLIN_V12_DEFAULT_GROUP_TEMP = 0.5;
export const OPUSLIN_V12_DEFAULT_NOTE_TEMP = 0.45;

export const BEAT_RESIDUAL_SCALE_V12 = [
  2.0, 2.5, 2.5, 2.2, 2.2, 2.5, 2.2, 2.0, 2.5, 2.0, 2.0, 2.2,
] as const;
export const GROUP_RESIDUAL_SCALE_V12 = [
  2.5, 3.0, 3.0, 2.5, 2.2, 2.5, 2.2, 2.5, 2.5, 3.0, 2.5, 2.2,
] as const;
export const NOTE_DELTA_RESIDUAL_SCALE_V12 = [3.5, 3.2, 2.5, 2.8, 3.2] as const;

export const BEAT_MEAN_COLS_V12 = [
  0, 16, 46, 47, 48, 49, 50, 51, 52, 53, 55, 56, 76, 112, 116, 120, 121, 122, 123, 144, 145, 148,
  160, 162,
] as const;
export const BEAT_MAX_COLS_V12 = [
  54, 57, 58, 59, 61, 68, 99, 103, 114, 125, 146, 147, 158, 161,
] as const;

export type OpuslinV12RawResult = OpuslinV11RawResult;

export {
  finalizeOpuslinV11Pedals as finalizeOpuslinV12Pedals,
  guardUnpedaledLegatoV11 as guardUnpedaledLegatoV12,
  type StreamingTempoAnchor,
};

// ============================================================================
// OR12 Binary Header & Tensor Descriptors
// ============================================================================

export interface Orv12TensorDesc {
  off: number;
  len: number;
  dtype: 'f32' | 'i8';
  shape: number[];
  k_pad?: number;
}

export interface Orv12Config {
  version: number;
  magic_label?: string;
  magic_u32?: number;
  feature_dim: number;
  bar_feature_dim: number;
  beat_feature_dim: number;
  target_dim: number;
  bar_target_dim: number;
  beat_target_dim: number;
  note_delta_dim: number;
  note_delta_indices: number[];
  group_shared_indices: number[];
  style_dim: number;
  arc_dim: number;
  arc_gmm_modes: number;
  num_styles: number;
  max_bars: number;
  max_beats: number;
  max_groups: number;
  max_win_notes: number;
  prefix_inpaint_groups: number;
  local_attn_radius: number;
  num_bar_edges: number;
  num_beat_edges: number;
  num_group_edges: number;
  num_local_note_edges: number;
  global_tempo_bias_max: number;
  d_bar: number;
  bar_heads: number;
  bar_ffn: number;
  bar_pre_layers: number;
  bar_core_layers: number;
  bar_coda_layers: number;
  bar_max_loops: number;
  bar_default_loops: number;
  bar_gate_rank: number;
  bar_pre_kernels: number[];
  bar_core_kernels: number[];
  bar_coda_kernels: number[];
  d_beat: number;
  beat_bar_cond_dim: number;
  beat_heads: number;
  beat_ffn: number;
  beat_pre_layers: number;
  beat_core_layers: number;
  beat_coda_layers: number;
  beat_max_loops: number;
  beat_default_loops: number;
  beat_gate_rank: number;
  beat_pre_kernels: number[];
  beat_core_kernels: number[];
  beat_coda_kernels: number[];
  d_beat_flow: number;
  beat_flow_heads: number;
  beat_flow_ffn: number;
  beat_flow_layers: number;
  beat_flow_kernels: number[];
  beat_residual_scale: number[];
  beat_flow_ts2: number[];
  beat_bo_default: number;
  beat_seed_n_freq: number;
  beat_seed_low_energy_frac: number;
  beat_critic_in_dim: number;
  d_beat_critic: number;
  beat_critic_heads: number;
  beat_critic_ffn: number;
  beat_critic_pre_layers: number;
  beat_critic_core_layers: number;
  beat_critic_coda_layers: number;
  beat_critic_max_loops: number;
  beat_critic_default_loops: number;
  beat_critic_gate_rank: number;
  beat_critic_pre_kernels: number[];
  beat_critic_core_kernels: number[];
  beat_critic_coda_kernels: number[];
  d_stem: number;
  stem_heads: number;
  stem_ffn: number;
  stem_kernel: number;
  d_group: number;
  group_beat_cond_dim: number;
  group_heads: number;
  group_ffn: number;
  group_pre_layers: number;
  group_core_layers: number;
  group_coda_layers: number;
  group_max_loops: number;
  group_default_loops: number;
  group_gate_rank: number;
  group_pre_kernels: number[];
  group_core_kernels: number[];
  group_coda_kernels: number[];
  d_group_flow: number;
  group_flow_heads: number;
  group_flow_ffn: number;
  group_flow_layers: number;
  group_flow_gate_rank: number;
  group_flow_kernels: number[];
  group_residual_scale: number[];
  group_flow_ts2: number[];
  group_flow_ts4: number[];
  d_note_refiner: number;
  note_refiner_heads: number;
  note_refiner_ffn: number;
  note_refiner_layers: number;
  note_refiner_kernels: number[];
  d_note_flow: number;
  note_flow_heads: number;
  note_flow_ffn: number;
  note_flow_layers: number;
  note_flow_kernels: number[];
  note_delta_residual_scale: number[];
  note_flow_ts2: number[];
  micro_gesture_in_dim: number;
  micro_gesture_hid_dim: number;
  micro_gesture_out_dim: number;
  gesture_tag_dim: number;
  tempo_summary_dim: number;
  tempo_cal_attn_heads: number;
  tempo_cal_ensemble: number;
  tempo_cal_blind_bar_cols: number[];
  has_local_critic?: boolean;
  has_loop_cd?: boolean;
}

export interface Orv12Header {
  config: Orv12Config;
  tensors: Record<string, Orv12TensorDesc>;
}

export function readBundleMagic(blob: Uint8Array): number {
  if (blob.byteLength < 16) return 0;
  return new DataView(blob.buffer, blob.byteOffset, 16).getUint32(0, true);
}

export function isOrv12Bundle(blob: Uint8Array): boolean {
  return readBundleMagic(blob) === MAGIC_ORV12;
}

export function parseOrv12Bundle(blob: Uint8Array): { header: Orv12Header; dataOffset: number } {
  if (blob.byteLength < 16) throw new Error('Invalid ORV12 weight header (truncated)');
  const dv = new DataView(blob.buffer, blob.byteOffset, 16);
  const magic = dv.getUint32(0, true);
  if (magic !== MAGIC_ORV12) throw new Error('Invalid ORV12 weight header');
  const formatVersion = dv.getUint32(4, true);
  if (formatVersion !== 1) throw new Error(`Unsupported ORV12 format version: ${formatVersion}`);
  const headerLen = dv.getUint32(8, true);
  const dataOffset = dv.getUint32(12, true);
  if (16 + headerLen > dataOffset || dataOffset > blob.byteLength) {
    throw new Error('Corrupt ORV12 header bounds');
  }
  const headerJson = new TextDecoder().decode(blob.subarray(16, 16 + headerLen));
  const header = JSON.parse(headerJson) as Orv12Header;
  return { header, dataOffset };
}

// ============================================================================
// Exact Feature, Beat-Grid Spine, Onset-Group & Windowing Extractors
// ============================================================================

/**
 * Exact 1:1 mirror of `features_v12.py:compute_col162_pedal_clear_urgency`.
 * Replaces dead `xml_pedal_half` (`0.0%` active in v11) with O(G) deterministic `pedal_clear_urgency`:
 *   `clamp(0.45 * (1 - cos_sim(g_chroma, sust_chroma)) + 0.35 * clamp(ac_clash, 0, 1) + 0.20 * any_lowest_pc_shift, 0, 1)`
 */
export function computeCol162PedalClearUrgencyV12(
  pitch: ArrayLike<number>,
  quarter: ArrayLike<number>,
  durQ: ArrayLike<number>,
  spans: ReadonlyArray<readonly [number, number]>,
  acClash: ArrayLike<number>,
): Float32Array {
  const n = pitch.length;
  const out = new Float32Array(n);
  const gCount = spans.length;
  if (n === 0 || gCount === 0) return out;

  const sustChroma = new Float32Array(12);
  let prevMinPc = -1;
  let prevQ = Number(quarter[spans[0][0]]);

  const curC = new Float32Array(12);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const qg = Number(quarter[s]);
    const dq = Math.max(0.0, qg - prevQ);
    if (g > 0 && dq > 0.0) {
      const decay = Math.exp(-dq / 1.5);
      for (let k = 0; k < 12; k++) sustChroma[k] *= decay;
    }

    curC.fill(0);
    let minP = 128;
    let minPc = -1;
    for (let i = s; i < e; i++) {
      const pi = clamp(Math.round(pitch[i]), 0, 127);
      const pci = pi % 12;
      const wi = 0.55 + 0.45 * Math.min(2.0, Math.max(0.02, Number(durQ[i])));
      curC[pci] += wi;
      if (pi < minP) {
        minP = pi;
        minPc = pci;
      }
    }

    let nCurSq = 0;
    let nSustSq = 0;
    let dot = 0;
    for (let k = 0; k < 12; k++) {
      const c = curC[k];
      const su = sustChroma[k];
      nCurSq += c * c;
      nSustSq += su * su;
      dot += c * su;
    }
    const cnCur = Math.sqrt(nCurSq);
    const cnSust = Math.sqrt(nSustSq);
    let harmStep = 0.0;
    if (cnCur > 1e-5 && cnSust > 1e-5) {
      const cosSim = dot / (cnCur * cnSust);
      harmStep = clamp(1.0 - cosSim, 0.0, 1.0);
    }

    const bassShift = prevMinPc >= 0 && minPc >= 0 && minPc !== prevMinPc ? 1.0 : 0.0;
    const clashG = clamp(Number(acClash[s]), 0.0, 1.0);
    const val = clamp(0.45 * harmStep + 0.35 * clashG + 0.2 * bassShift, 0.0, 1.0);
    for (let i = s; i < e; i++) out[i] = val;

    for (let k = 0; k < 12; k++) sustChroma[k] += curC[k];
    if (minPc >= 0) prevMinPc = minPc;
    prevQ = qg;
  }
  return out;
}

export interface BeatGridScoreV12 {
  beatFeatures: Float32Array; // [T, 64]
  scoreBeatIdx: Int16Array; // [N]
  beatBarIdx: Int16Array; // [T]
  beatPhraseId: Int16Array; // [T]
  beatQuarter: Float32Array; // [T]
  beatFirstOcc: Int16Array; // [T]
  groupNoteStart: Int32Array; // [G]
  groupNoteLen: Uint16Array; // [G]
  groupBeatIdx: Int16Array; // [G]
  groupBarIdx: Int16Array; // [G]
  groupPhraseId: Int16Array; // [G]
  nBeats: number;
  nGroups: number;
}

/**
 * Exact 1:1 mirror of `features_v12.py:extract_beat_grid_score_v12`.
 */
export function extractBeatGridScoreV12(
  quarter: ArrayLike<number>,
  f176: Float32Array,
  bf112: Float32Array,
  noteBarIdx: ArrayLike<number>,
  spans: ReadonlyArray<readonly [number, number]>,
  barFirstOcc: ArrayLike<number>,
  phraseId: ArrayLike<number>,
  nBars: number,
): BeatGridScoreV12 {
  const n = quarter.length;
  const gCount = spans.length;
  const F = OPUSLIN_V12_FEATURE_DIM;
  const B11 = OPUSLIN_V12_BAR_FEATURE_DIM;
  const BTF = OPUSLIN_V12_BEAT_FEATURE_DIM;

  const q0 = n > 0 ? Number(quarter[0]) : 0.0;
  const maxQ = n > 0 ? Number(quarter[n - 1]) : 0.0;
  const tBeats = Math.min(32000, Math.max(1, Math.floor(maxQ - q0) + 1));

  const scoreBeatIdx = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    scoreBeatIdx[i] = clamp(Math.floor(Number(quarter[i]) - q0), 0, tBeats - 1);
  }
  const beatQuarter = new Float32Array(tBeats);
  for (let bt = 0; bt < tBeats; bt++) beatQuarter[bt] = Math.fround(q0 + bt);

  const beatFeatures = new Float32Array(tBeats * BTF);
  const beatBarIdx = new Int16Array(tBeats).fill(-1);
  const beatPhraseId = new Int16Array(tBeats).fill(-1);

  const bCnt = new Float32Array(tBeats);
  const bGcnt = new Float32Array(tBeats);
  const bPMax = new Float32Array(tBeats).fill(-1e6);
  const bPMin = new Float32Array(tBeats).fill(1e6);

  const nMean = BEAT_MEAN_COLS_V12.length; // 24
  const nMax = BEAT_MAX_COLS_V12.length; // 14
  const bMeanAcc = new Float32Array(tBeats * nMean);
  const bMaxAcc = new Float32Array(tBeats * nMax);

  for (let i = 0; i < n; i++) {
    const bt = scoreBeatIdx[i];
    bCnt[bt] += 1.0;
    const fBase = i * F;
    const mBase = bt * nMean;
    for (let k = 0; k < nMean; k++) {
      bMeanAcc[mBase + k] += f176[fBase + BEAT_MEAN_COLS_V12[k]];
    }
    const mxBase = bt * nMax;
    for (let k = 0; k < nMax; k++) {
      const av = Math.abs(f176[fBase + BEAT_MAX_COLS_V12[k]]);
      if (av > bMaxAcc[mxBase + k]) bMaxAcc[mxBase + k] = av;
    }
    const pNorm = f176[fBase];
    if (pNorm > bPMax[bt]) bPMax[bt] = pNorm;
    if (pNorm < bPMin[bt]) bPMin[bt] = pNorm;
    if (beatBarIdx[bt] < 0) {
      beatBarIdx[bt] = noteBarIdx[i];
      beatPhraseId[bt] = phraseId[i];
    }
  }

  const groupNoteStart = new Int32Array(gCount);
  const groupNoteLen = new Uint16Array(gCount);
  const groupBeatIdx = new Int16Array(gCount);
  const groupBarIdx = new Int16Array(gCount);
  const groupPhraseId = new Int16Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    groupNoteStart[g] = s;
    groupNoteLen[g] = Math.min(65535, e - s);
    const bt = scoreBeatIdx[s];
    groupBeatIdx[g] = bt;
    groupBarIdx[g] = noteBarIdx[s];
    groupPhraseId[g] = phraseId[s];
    bGcnt[bt] += 1.0;
  }

  let lastBar = n > 0 ? noteBarIdx[0] : 0;
  let lastPhr = n > 0 ? phraseId[0] : 0;
  for (let bt = 0; bt < tBeats; bt++) {
    if (beatBarIdx[bt] >= 0) {
      lastBar = beatBarIdx[bt];
      lastPhr = beatPhraseId[bt];
    } else {
      beatBarIdx[bt] = lastBar;
      beatPhraseId[bt] = lastPhr;
    }
  }

  const barFirstBeat = new Int32Array(nBars).fill(-1);
  const barLenBeats = new Int32Array(nBars);
  for (let bt = 0; bt < tBeats; bt++) {
    const bm = clamp(beatBarIdx[bt], 0, Math.max(0, nBars - 1));
    if (barFirstBeat[bm] < 0) barFirstBeat[bm] = bt;
    barLenBeats[bm]++;
  }

  const beatFirstOcc = new Int16Array(tBeats).fill(-1);
  const twoPi = 2.0 * Math.PI;
  for (let bt = 0; bt < tBeats; bt++) {
    const dst = bt * BTF;
    const hasNotes = bCnt[bt] > 0;
    const invCnt = 1.0 / Math.max(1.0, bCnt[bt]);
    const mBase = bt * nMean;
    for (let k = 0; k < nMean; k++) beatFeatures[dst + k] = bMeanAcc[mBase + k] * invCnt;
    const mxBase = bt * nMax;
    for (let k = 0; k < nMax; k++) beatFeatures[dst + 24 + k] = bMaxAcc[mxBase + k];

    beatFeatures[dst + 38] = Math.log1p(bCnt[bt]) / 3.0;
    beatFeatures[dst + 39] = Math.log1p(bGcnt[bt]) / 2.5;
    beatFeatures[dst + 40] = hasNotes ? bPMax[bt] : 0.0;
    beatFeatures[dst + 41] = hasNotes ? bPMin[bt] : 0.0;
    beatFeatures[dst + 42] = hasNotes ? clamp(bPMax[bt] - bPMin[bt], 0.0, 3.0) : 0.0;
    beatFeatures[dst + 43] = hasNotes ? 1.0 : 0.0;

    const bm = clamp(beatBarIdx[bt], 0, Math.max(0, nBars - 1));
    const offInBar = bt - Math.max(0, barFirstBeat[bm]);
    const bLen = Math.max(1, barLenBeats[bm]);
    const bpos = offInBar / bLen;
    beatFeatures[dst + 44] = bpos;
    beatFeatures[dst + 45] = offInBar === 0 ? 1.0 : 0.0;
    beatFeatures[dst + 46] = Math.sin(twoPi * bpos);
    beatFeatures[dst + 47] = Math.cos(twoPi * bpos);

    const bfoM = barFirstOcc[bm];
    if (bfoM >= 0 && bfoM < bm && barFirstBeat[bfoM] >= 0) {
      const candBt = barFirstBeat[bfoM] + Math.min(offInBar, Math.max(0, barLenBeats[bfoM] - 1));
      if (candBt >= 0 && candBt < bt) beatFirstOcc[bt] = candBt;
    }

    const bfOff = bm * B11;
    beatFeatures[dst + 48] = tBeats > 1 ? bt / (tBeats - 1) : 0.0;
    beatFeatures[dst + 49] = bf112[bfOff + 104];
    beatFeatures[dst + 50] = bf112[bfOff + 105];
    beatFeatures[dst + 51] = bf112[bfOff + 96];
    beatFeatures[dst + 52] = bf112[bfOff + 97];
    beatFeatures[dst + 53] = bf112[bfOff + 98];
    beatFeatures[dst + 54] = bf112[bfOff + 103];
    beatFeatures[dst + 55] = bf112[bfOff + 108];
    beatFeatures[dst + 56] = bf112[bfOff + 106];
    beatFeatures[dst + 57] = bf112[bfOff + 111];
    if (n > 0) {
      for (let e = 0; e < 5; e++) beatFeatures[dst + 58 + e] = f176[63 + e];
      beatFeatures[dst + 63] = f176[172];
    }
  }

  for (let i = 0; i < beatFeatures.length; i++) {
    if (!Number.isFinite(beatFeatures[i])) beatFeatures[i] = 0;
  }

  return {
    beatFeatures,
    scoreBeatIdx,
    beatBarIdx,
    beatPhraseId,
    beatQuarter,
    beatFirstOcc,
    groupNoteStart,
    groupNoteLen,
    groupBeatIdx,
    groupBarIdx,
    groupPhraseId,
    nBeats: tBeats,
    nGroups: gCount,
  };
}

export interface OpuslinV12Extracted extends OpuslinV11Extracted, BeatGridScoreV12 {
  scoreQuarter: Float32Array;
}

/**
 * Extract complete ORV12 features (176-D with revived `col 162`, 112-D bar features,
 * 64-D Beat-Grid Spine features & pointers, and Onset-Group span tables).
 */
export function extractOpuslinV12Features(
  score: ModelScore,
  options?: { isPop?: boolean; xmlExtras?: XmlExtrasV11 | null },
): OpuslinV12Extracted {
  const v11 = extractOpuslinV11Features(score, options);
  const notes = score.notes;
  const n = notes.length;

  // Normalize barFirstOcc strictly < m
  const bfo = v11.barFirstOcc.slice();
  for (let m = 0; m < v11.nBars; m++) {
    if (bfo[m] >= m) bfo[m] = -1;
  }

  const scoreQuarter = new Float32Array(n);
  const pitch = new Int16Array(n);
  const durQ = new Float32Array(n);
  const acClash = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    scoreQuarter[i] = Math.fround(notes[i].quarter);
    pitch[i] = notes[i].p;
    durQ[i] = Math.max(0.02, notes[i].length);
    acClash[i] = v11.features[i * OPUSLIN_V12_FEATURE_DIM + 123];
  }

  // Revive col 162 (`pedal_clear_urgency`)
  const col162 = computeCol162PedalClearUrgencyV12(pitch, scoreQuarter, durQ, v11.spans, acClash);
  const features = v11.features;
  for (let i = 0; i < n; i++) {
    features[i * OPUSLIN_V12_FEATURE_DIM + 162] = col162[i];
  }

  const beatPack = extractBeatGridScoreV12(
    scoreQuarter,
    features,
    v11.barFeatures,
    v11.noteBarIdx,
    v11.spans,
    bfo,
    v11.phraseId,
    v11.nBars,
  );

  return {
    ...v11,
    features,
    barFirstOcc: bfo,
    scoreQuarter,
    ...beatPack,
  };
}

export interface GroupWindowV12 {
  gStart: number;
  gEnd: number;
  nStart: number;
  nEnd: number;
  inpaintG: number;
  inpaintN: number;
}

/**
 * Build contiguous Onset-Group windows satisfying BOTH `G <= maxGroups (1024)` AND
 * `N <= maxNotes (3072)` with 256-group Causal Prefix-Inpainting overlap on windows `w > 0`.
 * Never splits a chord across windows!
 */
export function buildOpuslinV12GroupWindows(
  groupNoteStart: ArrayLike<number>,
  groupNoteLen: ArrayLike<number>,
  totalGroups: number,
  maxGroups = OPUSLIN_V12_MAX_GROUPS,
  maxNotes = OPUSLIN_V12_MAX_WIN_NOTES,
  prefixInpaintGroups = OPUSLIN_V12_PREFIX_INPAINT_GROUPS,
): GroupWindowV12[] {
  if (totalGroups <= 0) return [];
  const wins: GroupWindowV12[] = [];
  let g0 = 0;
  let prevGEnd = 0;
  let prevNEnd = 0;

  while (g0 < totalGroups) {
    let g1 = g0;
    let cumNotes = 0;
    while (g1 < totalGroups && g1 - g0 < maxGroups) {
      const gl = Number(groupNoteLen[g1]);
      if (g1 > g0 && cumNotes + gl > maxNotes) break;
      cumNotes += gl;
      g1++;
    }
    if (g1 <= g0) g1 = Math.min(totalGroups, g0 + 1);
    const nStart = Number(groupNoteStart[g0]);
    const nEnd = Number(groupNoteStart[g1 - 1]) + Number(groupNoteLen[g1 - 1]);
    const inpaintG = wins.length > 0 ? Math.max(0, prevGEnd - g0) : 0;
    const inpaintN = wins.length > 0 ? Math.max(0, prevNEnd - nStart) : 0;
    wins.push({ gStart: g0, gEnd: g1, nStart, nEnd, inpaintG, inpaintN });

    if (g1 >= totalGroups) break;

    const prevG = g1 - g0;
    let ovG = Math.min(prefixInpaintGroups, Math.floor(prevG / 2));
    if (ovG >= prevG) ovG = Math.max(0, prevG - 1);
    // Ensure overlap leaves ample room for forward progress even on giant chords
    while (ovG > 0) {
      const candG0 = g1 - ovG;
      const ovNotes = nEnd - Number(groupNoteStart[candG0]);
      if (ovNotes <= Math.floor(maxNotes * 0.65)) break;
      ovG = Math.floor(ovG / 2);
    }
    prevGEnd = g1;
    prevNEnd = nEnd;
    g0 = g1 - ovG;
  }
  return wins;
}

export interface BeatSpanWindowV12 {
  tStart: number;
  tEnd: number;
  ovLeft: number;
}

/**
 * Single-pass for `T <= 1536`, 256-beat overlap blend windows if `T > 1536`.
 */
export function buildBeatOverlapWindowsV12(
  totalBeats: number,
  maxBeats = OPUSLIN_V12_MAX_BEATS,
  overlap = OPUSLIN_V12_BEAT_OVERLAP,
): BeatSpanWindowV12[] {
  if (totalBeats <= maxBeats) return [{ tStart: 0, tEnd: totalBeats, ovLeft: 0 }];
  const stride = Math.max(1, maxBeats - overlap);
  const wins: BeatSpanWindowV12[] = [];
  let t0 = 0;
  while (t0 < totalBeats) {
    const t1 = Math.min(totalBeats, t0 + maxBeats);
    const ovLeft = wins.length > 0 ? Math.max(0, wins[wins.length - 1].tEnd - t0) : 0;
    wins.push({ tStart: t0, tEnd: t1, ovLeft });
    if (t1 >= totalBeats) break;
    t0 = Math.min(totalBeats - maxBeats, t0 + stride);
    if (t0 <= wins[wins.length - 1].tStart) t0 = wins[wins.length - 1].tStart + stride;
  }
  return wins;
}

// ============================================================================
// Exact Mathematical & Graph Helpers (1:1 Mirror of `model_v12.py`)
// ============================================================================

const ROPE_INV_T = new Float32Array(8);
for (let i = 0; i < 8; i++) ROPE_INV_T[i] = 1.0 / Math.pow(500.0, (i * 2) / 16.0);
const ROPE_INV_P = new Float32Array(6);
for (let i = 0; i < 6; i++) ROPE_INV_P[i] = 1.0 / Math.pow(32.0, (i * 2) / 12.0);
const ROPE_INV_I = new Float32Array(2);
for (let i = 0; i < 2; i++) ROPE_INV_I[i] = 1.0 / Math.pow(256.0, (i * 2) / 4.0);

export function buildDualBand2DRoPEV12(
  quarter: ArrayLike<number>,
  pitchNorm: ArrayLike<number>,
  len = quarter.length,
): { cos: Float32Array; sin: Float32Array } {
  const cos = new Float32Array(len * 16);
  const sin = new Float32Array(len * 16);
  const q0 = len > 0 ? Number(quarter[0]) : 0;
  for (let i = 0; i < len; i++) {
    const qRel = clamp(Number(quarter[i]) - q0, 0.0, 4096.0) * 4.0;
    const pRel = Number(pitchNorm[i]) * 12.0;
    const base = i * 16;
    for (let k = 0; k < 8; k++) {
      const a = qRel * ROPE_INV_T[k];
      cos[base + k] = Math.cos(a);
      sin[base + k] = Math.sin(a);
    }
    for (let k = 0; k < 6; k++) {
      const a = pRel * ROPE_INV_P[k];
      cos[base + 8 + k] = Math.cos(a);
      sin[base + 8 + k] = Math.sin(a);
    }
    for (let k = 0; k < 2; k++) {
      const a = i * ROPE_INV_I[k];
      cos[base + 14 + k] = Math.cos(a);
      sin[base + 14 + k] = Math.sin(a);
    }
  }
  return { cos, sin };
}

export function build1DRoPEV12(
  len: number,
  headDim = 32,
  base = 10000.0,
): { cos: Float32Array; sin: Float32Array } {
  const half = headDim >> 1;
  const inv = new Float32Array(half);
  for (let i = 0; i < half; i++) inv[i] = 1.0 / Math.pow(base, i / half);
  const cos = new Float32Array(len * half);
  const sin = new Float32Array(len * half);
  for (let p = 0; p < len; p++) {
    const off = p * half;
    for (let i = 0; i < half; i++) {
      const a = p * inv[i];
      cos[off + i] = Math.cos(a);
      sin[off + i] = Math.sin(a);
    }
  }
  return { cos, sin };
}

export function computeGroupMetaFromNotesV12(
  features176: Float32Array,
  quarter: ArrayLike<number>,
  noteGroupIdx: ArrayLike<number>,
  nNotes: number,
  gLen: number,
): { groupQuarter: Float32Array; groupTopPitch: Float32Array; groupFlags: Float32Array } {
  const F = OPUSLIN_V12_FEATURE_DIM;
  const cnt = new Float32Array(gLen);
  const qSum = new Float32Array(gLen);
  const gTopP = new Float32Array(gLen).fill(-4.0);
  const gFlags = new Float32Array(gLen * 4);

  for (let i = 0; i < nNotes; i++) {
    const g = clamp(Number(noteGroupIdx[i]), 0, Math.max(0, gLen - 1));
    cnt[g] += 1.0;
    qSum[g] += Number(quarter[i]);
    const fOff = i * F;
    const p0 = features176[fOff];
    if (p0 > gTopP[g]) gTopP[g] = p0;

    const flOff = g * 4;
    if (features176[fOff + 35] > 0.85) gFlags[flOff + 0] = 1.0;
    const hrm = clamp(
      Math.max(features176[fOff + 162], features176[fOff + 123], features176[fOff + 77]),
      0.0,
      1.0,
    );
    if (hrm > gFlags[flOff + 1]) gFlags[flOff + 1] = hrm;
    if (
      features176[fOff + 169] >= 0.85 ||
      features176[fOff + 170] >= 0.85 ||
      features176[fOff + 61] > 0.25
    ) {
      gFlags[flOff + 2] = 1.0;
    }
    if (
      features176[fOff + 59] > 0.5 ||
      features176[fOff + 141] > 0.05 ||
      features176[fOff + 164] > 0.5 ||
      features176[fOff + 165] > 0.5 ||
      features176[fOff + 166] > 0.5
    ) {
      gFlags[flOff + 3] = 1.0;
    }
  }

  const groupQuarter = new Float32Array(gLen);
  for (let g = 0; g < gLen; g++) {
    groupQuarter[g] = cnt[g] > 0.5 ? qSum[g] / cnt[g] : 0.0;
    if (cnt[g] <= 0.5) gTopP[g] = 0.0;
  }
  return { groupQuarter, groupTopPitch: gTopP, groupFlags: gFlags };
}

const BEAT_ANCHOR_SIG_THR = Math.fround(0.25);
const BEAT_ANCHOR_PCT_THR = Math.fround(0.85);

export function isBeatCadenceAnchorV12(beatFeatures64: Float32Array, bt: number): boolean {
  const o = bt * OPUSLIN_V12_BEAT_FEATURE_DIM;
  const sig = Math.fround(
    Math.fround(beatFeatures64[o + 51] + beatFeatures64[o + 54]) + beatFeatures64[o + 55],
  );
  return (
    sig >= BEAT_ANCHOR_SIG_THR &&
    (beatFeatures64[o + 49] >= BEAT_ANCHOR_PCT_THR || beatFeatures64[o + 50] >= BEAT_ANCHOR_PCT_THR)
  );
}

export function computeBeatThemeRootsV12(beatFirstOcc: ArrayLike<number>, T: number): Int32Array {
  const fo = new Int32Array(T);
  for (let t = 0; t < T; t++) {
    const v = Number(beatFirstOcc[t]);
    fo[t] = v >= 0 ? clamp(v, 0, Math.max(0, T - 1)) : t;
  }
  const root = new Int32Array(T);
  for (let t = 0; t < T; t++) root[t] = fo[fo[t]];
  return root;
}

/** Pack 4-edge Beat-Grid graph attributes into `[T, 4]` u32 for WGSL `beat4` FlashAttention. */
export function packBeatGraphAttrV12(
  beatBarIdx: ArrayLike<number>,
  beatPhraseId: ArrayLike<number>,
  beatFirstOcc: ArrayLike<number>,
  beatFeatures64: Float32Array,
  T: number,
): Uint32Array {
  const roots = computeBeatThemeRootsV12(beatFirstOcc, T);
  const out = new Uint32Array(T * 4);
  for (let t = 0; t < T; t++) {
    const anc = isBeatCadenceAnchorV12(beatFeatures64, t) ? 1 : 0;
    out[t * 4 + 0] = Number(beatBarIdx[t]) >>> 0;
    out[t * 4 + 1] = Number(beatPhraseId[t]) >>> 0;
    out[t * 4 + 2] = roots[t] >>> 0;
    out[t * 4 + 3] = ((t << 1) | anc) >>> 0;
  }
  return out;
}

/** Pack 8-edge Onset-Group graph attributes into `[G, 4]` u32 for WGSL `group8` FlashAttention. */
export function packGroupGraphAttrV12(
  groupBeatIdx: ArrayLike<number>,
  groupBarIdx: ArrayLike<number>,
  groupPhraseId: ArrayLike<number>,
  groupFlags: Float32Array,
  G: number,
): Uint32Array {
  const out = new Uint32Array(G * 4);
  for (let g = 0; g < G; g++) {
    const fOff = g * 4;
    const mel = groupFlags[fOff + 0] > 0.5 ? 1 : 0;
    const hrm = groupFlags[fOff + 1] > 0.35 ? 2 : 0;
    const cad = groupFlags[fOff + 2] > 0.5 ? 4 : 0;
    const orn = groupFlags[fOff + 3] > 0.5 ? 8 : 0;
    out[g * 4 + 0] = Number(groupBeatIdx[g]) >>> 0;
    out[g * 4 + 1] = Number(groupBarIdx[g]) >>> 0;
    out[g * 4 + 2] = Number(groupPhraseId[g]) >>> 0;
    out[g * 4 + 3] = ((g << 4) | mel | hrm | cad | orn) >>> 0;
  }
  return out;
}

/** Pack 3-edge Bar Form graph attributes into `[M, 4]` u32 for WGSL `bar3` FlashAttention. */
export function packBarGraphAttrV12(
  barFirstOcc: ArrayLike<number>,
  barSectionId: ArrayLike<number>,
  barFeatures112: Float32Array,
  M: number,
): Uint32Array {
  const roots = computeBarThemeRootsV11(barFirstOcc, M);
  const out = new Uint32Array(M * 4);
  for (let m = 0; m < M; m++) {
    out[m * 4 + 0] = roots[m] >>> 0;
    out[m * 4 + 1] = Number(barSectionId[m]) >>> 0;
    out[m * 4 + 2] = m >>> 0;
    out[m * 4 + 3] = isBarCadenceAnchorV11(barFeatures112, m) ? 1 : 0;
  }
  return out;
}

/** Pack 2-edge Local-±16 Note attributes `(note_group_idx << 1) | hand_up` into `[N]` u32. */
export function packLocalNoteAttrV12(
  noteGroupIdx: ArrayLike<number>,
  features176: Float32Array,
  N: number,
): Uint32Array {
  const out = new Uint32Array(N);
  for (let i = 0; i < N; i++) {
    const hUp = features176[i * OPUSLIN_V12_FEATURE_DIM + 76] > 0.0 ? 1 : 0;
    out[i] = ((Number(noteGroupIdx[i]) << 1) | hUp) >>> 0;
  }
  return out;
}

export function buildBeatSpineEdgesV12(
  beatBarIdx: ArrayLike<number>,
  beatPhraseId: ArrayLike<number>,
  beatFirstOcc: ArrayLike<number>,
  beatFeatures64: Float32Array,
  T: number,
): Uint8Array {
  const attr = packBeatGraphAttrV12(beatBarIdx, beatPhraseId, beatFirstOcc, beatFeatures64, T);
  const tt = T * T;
  const out = new Uint8Array(4 * tt);
  for (let i = 0; i < T; i++) {
    const bi = attr[i * 4 + 0],
      pi = attr[i * 4 + 1],
      ri = attr[i * 4 + 2],
      ai = attr[i * 4 + 3] & 1;
    const row = i * T;
    for (let j = 0; j < T; j++) {
      const dt = Math.abs(i - j);
      if (bi === attr[j * 4 + 0]) out[0 * tt + row + j] = 1;
      if (pi === attr[j * 4 + 1]) out[1 * tt + row + j] = 1;
      const aj = attr[j * 4 + 3] & 1;
      if (aj && (ai || dt <= 4)) out[2 * tt + row + j] = 1;
      if (ri === attr[j * 4 + 2] && dt >= 8) out[3 * tt + row + j] = 1;
    }
  }
  return out;
}

export function buildGroupGraphEdgesV12(
  groupBeatIdx: ArrayLike<number>,
  groupBarIdx: ArrayLike<number>,
  groupPhraseId: ArrayLike<number>,
  groupFlags: Float32Array,
  G: number,
): Uint8Array {
  const attr = packGroupGraphAttrV12(groupBeatIdx, groupBarIdx, groupPhraseId, groupFlags, G);
  const gg = G * G;
  const out = new Uint8Array(8 * gg);
  for (let i = 0; i < G; i++) {
    const bti = attr[i * 4 + 0],
      bi = attr[i * 4 + 1],
      pi = attr[i * 4 + 2],
      fi = attr[i * 4 + 3] & 15;
    const row = i * G;
    for (let j = 0; j < G; j++) {
      const dg = Math.abs(i - j);
      const fj = attr[j * 4 + 3] & 15;
      if (bti === attr[j * 4 + 0]) out[0 * gg + row + j] = 1;
      if (bi === attr[j * 4 + 1]) out[1 * gg + row + j] = 1;
      if (pi === attr[j * 4 + 2]) out[2 * gg + row + j] = 1;
      if (dg <= 4) out[3 * gg + row + j] = 1;
      if (fi & 1 && fj & 1 && dg <= 32) out[4 * gg + row + j] = 1;
      if ((fi | fj) & 2 && dg <= 16) out[5 * gg + row + j] = 1;
      if ((fi | fj) & 4 && dg <= 16) out[6 * gg + row + j] = 1;
      if ((fi | fj) & 8 && dg <= 6) out[7 * gg + row + j] = 1;
    }
  }
  return out;
}

const silu = (x: number) => x / (1.0 + Math.exp(-x));
const sigmoid = (x: number) => 1.0 / (1.0 + Math.exp(-x));
const softplus = (x: number) => (x > 20.0 ? x : Math.log(1.0 + Math.exp(x)));

export function macroRawToPlanV12(raw: Float32Array, M: number): Float32Array {
  const out = new Float32Array(M * 10);
  for (let m = 0; m < M; m++) {
    const o = m * 10;
    out[o + 0] = raw[o + 0];
    out[o + 1] = 1.45 * Math.tanh(raw[o + 1] * 0.7);
    out[o + 2] = sigmoid(raw[o + 2]);
    out[o + 3] = Math.min(2.0, softplus(raw[o + 3]));
    out[o + 4] = 2.0 * Math.tanh(raw[o + 4] * 0.6);
    out[o + 5] = Math.min(1.0, softplus(raw[o + 5]));
    out[o + 6] = clamp(raw[o + 6], -2.2, 1.4);
    out[o + 7] = Math.tanh(raw[o + 7]);
    out[o + 8] = 1.2 * Math.tanh(raw[o + 8] * 0.7);
    out[o + 9] = Math.min(2.5, softplus(raw[o + 9]));
  }
  return out;
}

export function beatRawToPlanV12(raw: Float32Array, T: number): Float32Array {
  const out = new Float32Array(T * 12);
  for (let t = 0; t < T; t++) {
    const o = t * 12;
    out[o + 0] = 2.5 * Math.tanh(raw[o + 0] * 0.5);
    out[o + 1] = 1.45 * Math.tanh(raw[o + 1] * 0.65);
    out[o + 2] = 1.2 * Math.tanh(raw[o + 2] * 0.75);
    out[o + 3] = sigmoid(raw[o + 3]);
    out[o + 4] = sigmoid(raw[o + 4]);
    out[o + 5] = 0.85 * sigmoid(raw[o + 5]);
    out[o + 6] = 0.03 + 0.97 * sigmoid(raw[o + 6]);
    out[o + 7] = -0.4 + 1.8 * Math.tanh(raw[o + 7] * 0.6);
    out[o + 8] = 1.2 * Math.tanh(raw[o + 8] * 0.7);
    out[o + 9] = Math.tanh(raw[o + 9]);
    out[o + 10] = 2.0 * Math.tanh(raw[o + 10] * 0.6);
    out[o + 11] = sigmoid(raw[o + 11]);
  }
  return out;
}

export function clampBeatChV12(c: number, v: number): number {
  switch (c) {
    case 0:
      return clamp(v, -2.8, 2.8);
    case 1:
      return clamp(v, -1.45, 1.45);
    case 2:
      return clamp(v, -1.2, 1.2);
    case 3:
    case 4:
    case 11:
      return clamp(v, 0.0, 1.0);
    case 5:
      return clamp(v, 0.0, 0.85);
    case 6:
      return clamp(v, 0.03, 1.0);
    case 7:
      return clamp(v, -2.2, 1.4);
    case 8:
      return clamp(v, -1.2, 1.2);
    case 9:
      return clamp(v, -1.0, 1.0);
    case 10:
      return clamp(v, -2.0, 2.0);
    default:
      return v;
  }
}

export function clampBeatPlanV12(bp: Float32Array): Float32Array {
  const out = new Float32Array(bp.length);
  for (let i = 0; i < bp.length; i++) out[i] = clampBeatChV12(i % 12, bp[i]);
  return out;
}

export function clampPerfChV12(c: number, v: number): number {
  switch (c) {
    case 2:
      return clamp(v, -4.5, 4.5);
    case 3:
      return clamp(v, -8.0, 8.0);
    case 4:
      return clamp(v, -2.2, 1.4);
    case 5:
    case 6:
    case 10:
      return clamp(v, 0.0, 1.0);
    case 7:
      return clamp(v, 0.0, 0.85);
    case 8:
      return clamp(v, 0.03, 1.0);
    case 9:
      return clamp(v, -3.5, 3.5);
    case 11:
      return clamp(v, -1.0, 1.0);
    default:
      return v;
  }
}

export function clampNoteDelta5ChV12(c: number, v: number): number {
  switch (c) {
    case 0:
      return clamp(v, -2.5, 2.5);
    case 1:
      return clamp(v, -3.0, 3.0);
    case 2:
      return clamp(v, -8.0, 8.0);
    case 3:
      return clamp(v, -2.2, 2.2);
    case 4:
      return clamp(v, -3.0, 3.0);
    default:
      return v;
  }
}

export function clampNoteDelta5V12(d5: Float32Array): Float32Array {
  const out = new Float32Array(d5.length);
  for (let i = 0; i < d5.length; i++) out[i] = clampNoteDelta5ChV12(i % 5, d5[i]);
  return out;
}

export function beatPlanToGroupAnchor12V12(
  beatPlan: Float32Array,
  groupBeatIdx: ArrayLike<number>,
  groupQuarter: ArrayLike<number>,
  beatQuarter: ArrayLike<number>,
  G: number,
  T: number,
): Float32Array {
  const out = new Float32Array(G * 12);
  const lastT = Math.max(0, T - 1);
  for (let g = 0; g < G; g++) {
    const bt = clamp(Number(groupBeatIdx[g]), 0, lastT);
    const bpOff = bt * 12;
    const uG = clamp(Number(groupQuarter[g]) - (Number(beatQuarter[bt]) + 0.5), -0.5, 0.5);
    const tSpline = clamp(beatPlan[bpOff + 1] + uG * beatPlan[bpOff + 2], -1.45, 1.45);
    const o = g * 12;
    out[o + 0] = beatPlan[bpOff + 0];
    out[o + 1] = tSpline;
    out[o + 2] = 0.0;
    out[o + 3] = 0.0;
    out[o + 4] = beatPlan[bpOff + 7];
    out[o + 5] = beatPlan[bpOff + 3];
    out[o + 6] = beatPlan[bpOff + 4];
    out[o + 7] = beatPlan[bpOff + 5];
    out[o + 8] = beatPlan[bpOff + 6];
    out[o + 9] = 0.0;
    out[o + 10] = beatPlan[bpOff + 11];
    out[o + 11] = beatPlan[bpOff + 9];
  }
  return out;
}

export function gatherBeatBarCondV12(
  barCtx: Float32Array,
  barPlan: Float32Array,
  beatBarIdx: ArrayLike<number>,
  barFirstOcc: ArrayLike<number>,
  T: number,
  M: number,
): Float32Array {
  const D = OPUSLIN_V12_BAR_DIM; // 192
  const C = OPUSLIN_V12_BEAT_BAR_COND_DIM; // 224
  const out = new Float32Array(T * C);
  const lastM = Math.max(0, M - 1);
  for (let t = 0; t < T; t++) {
    const bi = clamp(Number(beatBarIdx[t]), 0, lastM);
    const biP = Math.max(0, bi - 1);
    const biN = Math.min(lastM, bi + 1);
    const dst = t * C;
    out.set(barCtx.subarray(bi * D, (bi + 1) * D), dst);
    out.set(barPlan.subarray(bi * 10, (bi + 1) * 10), dst + 192);
    out.set(barPlan.subarray(biP * 10, (biP + 1) * 10), dst + 202);
    out.set(barPlan.subarray(biN * 10, (biN + 1) * 10), dst + 212);
    const fo = Number(barFirstOcc[bi]);
    if (fo >= 0) {
      const foS = clamp(fo, 0, lastM);
      out[dst + 222] = barPlan[bi * 10 + 0] - barPlan[foS * 10 + 0];
      out[dst + 223] = barPlan[bi * 10 + 1] - barPlan[foS * 10 + 1];
    }
  }
  return out;
}

export function gatherGroupBeatCondV12(
  beatCtx: Float32Array,
  beatPlan: Float32Array,
  groupBeatIdx: ArrayLike<number>,
  groupQuarter: ArrayLike<number>,
  beatQuarter: ArrayLike<number>,
  G: number,
  T: number,
): Float32Array {
  const D = OPUSLIN_V12_BEAT_DIM; // 192
  const C = OPUSLIN_V12_GROUP_BEAT_COND_DIM; // 240
  const out = new Float32Array(G * C);
  const lastT = Math.max(0, T - 1);
  for (let g = 0; g < G; g++) {
    const ti = clamp(Number(groupBeatIdx[g]), 0, lastT);
    const tiP = Math.max(0, ti - 1);
    const tiN = Math.min(lastT, ti + 1);
    const dst = g * C;
    out.set(beatCtx.subarray(ti * D, (ti + 1) * D), dst);
    const uG = clamp(Number(groupQuarter[g]) - (Number(beatQuarter[ti]) + 0.5), -0.5, 0.5);
    for (let k = 0; k < 12; k++) {
      let curK = beatPlan[ti * 12 + k];
      if (k === 1) curK = clamp(curK + uG * beatPlan[ti * 12 + 2], -1.45, 1.45);
      const prvK = beatPlan[tiP * 12 + k];
      const nxtK = beatPlan[tiN * 12 + k];
      out[dst + 192 + k] = curK;
      out[dst + 204 + k] = prvK;
      out[dst + 216 + k] = nxtK;
      out[dst + 228 + k] = curK - prvK;
    }
  }
  return out;
}

export function combineGroupAndNoteDeltaV12(
  yGroup: Float32Array,
  delta5: Float32Array,
  noteGroupIdx: ArrayLike<number>,
  N: number,
  G: number,
): Float32Array {
  const out = new Float32Array(N * 12);
  const lastG = Math.max(0, G - 1);
  for (let i = 0; i < N; i++) {
    const gi = clamp(Number(noteGroupIdx[i]), 0, lastG);
    const gOff = gi * 12;
    const dOff = i * 5;
    const o = i * 12;
    out[o + 0] = clampPerfChV12(0, yGroup[gOff + 0] + delta5[dOff + 0]);
    out[o + 1] = clampPerfChV12(1, yGroup[gOff + 1]);
    out[o + 2] = clampPerfChV12(2, yGroup[gOff + 2] + delta5[dOff + 1]);
    out[o + 3] = clampPerfChV12(3, yGroup[gOff + 3] + delta5[dOff + 2]);
    out[o + 4] = clampPerfChV12(4, yGroup[gOff + 4] + delta5[dOff + 3]);
    out[o + 5] = clampPerfChV12(5, yGroup[gOff + 5]);
    out[o + 6] = clampPerfChV12(6, yGroup[gOff + 6]);
    out[o + 7] = clampPerfChV12(7, yGroup[gOff + 7]);
    out[o + 8] = clampPerfChV12(8, yGroup[gOff + 8]);
    out[o + 9] = clampPerfChV12(9, yGroup[gOff + 9] + delta5[dOff + 4]);
    out[o + 10] = clampPerfChV12(10, yGroup[gOff + 10]);
    out[o + 11] = clampPerfChV12(11, yGroup[gOff + 11]);
  }
  return out;
}

/**
 * Exact 1:1 mirror of `model_v12.py:build_cosine_repulsive_beat_seeds_v12`.
 * Generates `[nCand * T * 12]` repulsive cosine-basis seeds with 70% low-frequency DCT-II energy
 * and 30% local Gaussian energy.
 */
export function buildCosineRepulsiveBeatSeedsV12(
  tBeats: number,
  nCand: number,
  temp: number,
  normal: () => number,
  nFreq = 8,
  lowEnergyFrac = 0.7,
): Float32Array {
  const C = 12;
  const phi = new Float32Array(tBeats * nFreq);
  const specW = new Float32Array(nFreq);
  let swSq = 0;
  for (let k = 0; k < nFreq; k++) {
    const w = 1.0 / (1.0 + 0.35 * k);
    specW[k] = w;
    swSq += w * w;
  }
  const invSw = 1.0 / Math.sqrt(Math.max(1e-8, swSq));
  for (let k = 0; k < nFreq; k++) specW[k] *= invSw;

  const sqrt2 = Math.SQRT2;
  const invT = Math.PI / Math.max(1, tBeats);
  for (let t = 0; t < tBeats; t++) {
    const base = t * nFreq;
    phi[base] = 1.0 * specW[0];
    for (let k = 1; k < nFreq; k++) {
      phi[base + k] = Math.cos(invT * (t + 0.5) * k) * sqrt2 * specW[k];
    }
  }

  // raw_low: [nCand, nFreq, 12]
  const rawLow = new Float32Array(nCand * nFreq * C);
  for (let i = 0; i < rawLow.length; i++) rawLow[i] = normal();

  // coeff: [nCand, nFreq, 12] after 2 repulsive Gram steps per channel
  const coeff = new Float32Array(rawLow);
  if (nCand >= 2) {
    const a = new Float32Array(nCand * nFreq);
    const gram = new Float32Array(nCand * nCand);
    const aNext = new Float32Array(nCand * nFreq);
    const sqrtK = Math.sqrt(nFreq);
    for (let ch = 0; ch < C; ch++) {
      for (let c = 0; c < nCand; c++) {
        for (let k = 0; k < nFreq; k++) {
          a[c * nFreq + k] = rawLow[(c * nFreq + k) * C + ch];
        }
      }
      const centerAndNorm = () => {
        for (let k = 0; k < nFreq; k++) {
          let mu = 0;
          for (let c = 0; c < nCand; c++) mu += a[c * nFreq + k];
          mu /= nCand;
          for (let c = 0; c < nCand; c++) a[c * nFreq + k] -= mu;
        }
        for (let c = 0; c < nCand; c++) {
          let sq = 1e-6;
          for (let k = 0; k < nFreq; k++) {
            const v = a[c * nFreq + k];
            sq += v * v;
          }
          const scale = sqrtK / Math.sqrt(sq);
          for (let k = 0; k < nFreq; k++) a[c * nFreq + k] *= scale;
        }
      };
      centerAndNorm();
      for (let step = 0; step < 2; step++) {
        for (let i = 0; i < nCand; i++) {
          for (let j = 0; j < nCand; j++) {
            let dot = 0;
            for (let k = 0; k < nFreq; k++) dot += a[i * nFreq + k] * a[j * nFreq + k];
            gram[i * nCand + j] = dot / nFreq - (i === j ? 1.0 : 0.0);
          }
        }
        for (let i = 0; i < nCand; i++) {
          for (let k = 0; k < nFreq; k++) {
            let delta = 0;
            for (let j = 0; j < nCand; j++) delta += gram[i * nCand + j] * a[j * nFreq + k];
            aNext[i * nFreq + k] = a[i * nFreq + k] - 0.14 * delta;
          }
        }
        a.set(aNext);
        centerAndNorm();
      }
      for (let c = 0; c < nCand; c++) {
        for (let k = 0; k < nFreq; k++) {
          coeff[(c * nFreq + k) * C + ch] = a[c * nFreq + k];
        }
      }
    }
  }

  const wLo = Math.sqrt(lowEnergyFrac);
  const wHi = Math.sqrt(Math.max(0.0, 1.0 - lowEnergyFrac));
  const out = new Float32Array(nCand * tBeats * C);
  for (let c = 0; c < nCand; c++) {
    const cOff = c * tBeats * C;
    const cfBase = c * nFreq * C;
    for (let t = 0; t < tBeats; t++) {
      const pOff = t * nFreq;
      const dst = cOff + t * C;
      for (let ch = 0; ch < C; ch++) {
        let low = 0;
        for (let k = 0; k < nFreq; k++) low += phi[pOff + k] * coeff[cfBase + k * C + ch];
        out[dst + ch] = (wLo * low + wHi * normal()) * temp;
      }
    }
  }
  return out;
}

/**
 * Exact 1:1 mirror of `model_v12.py:build_beat_critic_input_v12` (`[T, 96]`).
 */
export function buildBeatCriticInputV12(
  beatFeatures64: Float32Array,
  beatPlan12: Float32Array,
  beatFirstOcc: ArrayLike<number>,
  T: number,
): Float32Array {
  const D = OPUSLIN_V12_BEAT_CRITIC_IN_DIM; // 96
  const out = new Float32Array(T * D);
  if (T <= 0) return out;

  let velSum = 0;
  for (let t = 0; t < T; t++) velSum += beatPlan12[t * 12 + 0];
  const velMean = velSum / T;

  const dv = new Float32Array(T);
  const dt = new Float32Array(T);
  const ds = new Float32Array(T);
  const dp = new Float32Array(T);
  for (let t = 1; t < T; t++) {
    dv[t] = beatPlan12[t * 12 + 0] - beatPlan12[(t - 1) * 12 + 0];
    dt[t] = beatPlan12[t * 12 + 1] - beatPlan12[(t - 1) * 12 + 1];
    ds[t] = beatPlan12[t * 12 + 8] - beatPlan12[(t - 1) * 12 + 8];
    dp[t] = beatPlan12[t * 12 + 3] - beatPlan12[(t - 1) * 12 + 3];
  }

  for (let t = 0; t < T; t++) {
    const dst = t * D;
    const bfOff = t * 64;
    const bpOff = t * 12;
    out.set(beatFeatures64.subarray(bfOff, bfOff + 64), dst);
    out.set(beatPlan12.subarray(bpOff, bpOff + 12), dst + 64);

    const vel = beatPlan12[bpOff + 0];
    const tmp = beatPlan12[bpOff + 1];
    const slp = beatPlan12[bpOff + 2];
    const ped = beatPlan12[bpOff + 3];
    const lft = beatPlan12[bpOff + 4];
    const strc = beatPlan12[bpOff + 8];

    const foRaw = Number(beatFirstOcc[t]);
    const hasFo = foRaw >= 0 ? 1.0 : 0.0;
    const foOff = clamp(foRaw, 0, Math.max(0, T - 1)) * 12;

    const p = dst + 76;
    out[p + 0] = dv[t];
    out[p + 1] = t > 0 ? dv[t] - dv[t - 1] : 0.0;
    out[p + 2] = dt[t];
    out[p + 3] = t > 0 ? dt[t] - dt[t - 1] : 0.0;
    out[p + 4] = ds[t];
    out[p + 5] = t > 0 ? ds[t] - ds[t - 1] : 0.0;
    out[p + 6] = dp[t];
    out[p + 7] = t > 0 ? dp[t] - dp[t - 1] : 0.0;
    out[p + 8] =
      t + 1 < T
        ? tmp + 0.5 * slp - (beatPlan12[(t + 1) * 12 + 1] - 0.5 * beatPlan12[(t + 1) * 12 + 2])
        : 0.0;
    out[p + 9] = hasFo * (vel - beatPlan12[foOff + 0]);
    out[p + 10] = hasFo * (tmp - beatPlan12[foOff + 1]);
    out[p + 11] = hasFo * (ped - beatPlan12[foOff + 3]);
    out[p + 12] = hasFo * (strc - beatPlan12[foOff + 8]);

    const cadPct = beatFeatures64[bfOff + 49];
    const clmPct = beatFeatures64[bfOff + 50];
    const restBr = beatFeatures64[bfOff + 55];
    const pedUrg = beatFeatures64[bfOff + 23];
    out[p + 13] = cadPct * -tmp;
    out[p + 14] = clmPct * strc;
    out[p + 15] = restBr * -tmp;
    out[p + 16] = pedUrg * ped;
    out[p + 17] = pedUrg * (1.0 - lft);
    out[p + 18] = (vel - velMean) * clmPct;
    out[p + 19] = slp * cadPct;
  }
  return out;
}

/**
 * Exact 1:1 mirror of `model_v12.py:extract_bar_era_texture_cue16_v12` (unmasked full-piece).
 */
export function extractBarEraTextureCue16V12(
  barFeatures112: Float32Array,
  M: number,
): Float32Array {
  const B = OPUSLIN_V12_BAR_FEATURE_DIM;
  const cols = [31, 32, 33, 34, 35, 110, 9, 11, 12, 15, 106, 108, 111, 96, 29];
  const means = new Float64Array(cols.length);
  const invM = 1.0 / Math.max(1, M);
  for (let m = 0; m < M; m++) {
    const o = m * B;
    for (let k = 0; k < cols.length; k++) means[k] += barFeatures112[o + cols[k]];
  }
  for (let k = 0; k < cols.length; k++) means[k] *= invM;

  let var9 = 0;
  for (let m = 0; m < M; m++) {
    const d = barFeatures112[m * B + 9] - means[6];
    var9 += d * d;
  }
  const std9 = Math.sqrt(Math.max(0, var9 * invM));

  return Float32Array.from([
    means[0],
    means[1],
    means[2],
    means[3],
    means[4],
    means[5],
    means[6],
    std9,
    means[7],
    means[8],
    means[9],
    means[10],
    means[11],
    means[12],
    means[13],
    means[14],
  ]);
}

/**
 * Exact 1:1 mirror of `model_v12.py:extract_tempo_summary64_v12` (100% BPM-blind!).
 * Strictly excludes `features[:, 28]`, `bar_features[:, 18]`, and `bar_features[:, 20]`.
 */
export function extractTempoSummary64V12(
  features176: Float32Array,
  barFeatures112: Float32Array,
  nNotes: number,
  nBars: number,
): Float32Array {
  const F = OPUSLIN_V12_FEATURE_DIM;
  const B = OPUSLIN_V12_BAR_FEATURE_DIM;
  const out = new Float32Array(OPUSLIN_V12_TEMPO_SUMMARY_DIM);
  if (nNotes <= 0 || nBars <= 0) return out;

  const nsum = Math.max(1, nNotes);
  const bsum = Math.max(1, nBars);

  const nMean = (col: number): number => {
    let s = 0;
    for (let i = 0; i < nNotes; i++) s += features176[i * F + col];
    return s / nsum;
  };
  const nStd = (col: number): number => {
    const mu = nMean(col);
    let v = 0;
    for (let i = 0; i < nNotes; i++) {
      const d = features176[i * F + col] - mu;
      v += d * d;
    }
    return Math.sqrt(v / nsum + 1e-6);
  };
  const bMean = (col: number): number => {
    let s = 0;
    for (let m = 0; m < nBars; m++) s += barFeatures112[m * B + col];
    return s / bsum;
  };
  const bStd = (col: number): number => {
    const mu = bMean(col);
    let v = 0;
    for (let m = 0; m < nBars; m++) {
      const d = barFeatures112[m * B + col] - mu;
      v += d * d;
    }
    return Math.sqrt(v / bsum + 1e-6);
  };

  const edges = [0.18, 0.32, 0.6, 0.88, 1.3, 2.3, 3.6];
  const histAll = new Float64Array(8);
  const histMel = new Float64Array(8);
  let melCnt = 0,
    accCnt = 0;
  let melDur = 0,
    accDur = 0,
    melIoi = 0,
    accIoi = 0,
    melNext = 0,
    accNext = 0;

  for (let i = 0; i < nNotes; i++) {
    const o = i * F;
    const f16 = features176[o + 16];
    const durQ = Math.max(0.01, Math.pow(2.0, clamp(2.5 * f16, -6.0, 5.0)) - 0.05);
    let bin = 7;
    for (let k = 0; k < 7; k++) {
      if (durQ < edges[k]) {
        bin = k;
        break;
      }
    }
    histAll[bin] += 1;
    const isMel = features176[o + 35] > 0.75 || features176[o + 132] >= 0.55;
    if (isMel) {
      melCnt += 1;
      histMel[bin] += 1;
      melDur += f16;
      melIoi += features176[o + 17];
      melNext += features176[o + 18];
    } else {
      accCnt += 1;
      accDur += f16;
      accIoi += features176[o + 17];
      accNext += features176[o + 18];
    }
  }

  const melsum = Math.max(1, melCnt);
  const accsum = Math.max(1, accCnt);
  let p = 0;
  for (let k = 0; k < 8; k++) out[p++] = histAll[k] / nsum;
  for (let k = 0; k < 8; k++) out[p++] = histMel[k] / melsum;

  const melDurMean = melDur / melsum;
  const accDurMean = accDur / accsum;
  const melIoiMean = melIoi / melsum;
  const accIoiMean = accIoi / accsum;
  out[p++] = melDurMean;
  out[p++] = accDurMean;
  out[p++] = melIoiMean;
  out[p++] = accIoiMean;
  out[p++] = melNext / melsum;
  out[p++] = accNext / accsum;
  out[p++] = melsum / nsum;
  out[p++] = melDurMean - accDurMean;
  out[p++] = melIoiMean - accIoiMean;

  for (const c of [29, 30, 31, 32, 33, 34]) out[p++] = nMean(c);
  for (const c of [29, 30, 34]) out[p++] = nStd(c);
  out[p++] = nMean(48);
  out[p++] = nMean(49);
  out[p++] = nMean(50);
  out[p++] = nMean(51);
  out[p++] = nStd(48);
  out[p++] = bMean(111);
  for (const c of [63, 64, 65, 66, 67, 172]) out[p++] = nMean(c);
  // Exact 18 items matching `tex_cues[:18]` in `model_v12.py`!
  out[p++] = nMean(0);
  out[p++] = nStd(0);
  out[p++] = nMean(16);
  out[p++] = nStd(16);
  out[p++] = nMean(17);
  out[p++] = nStd(17);
  out[p++] = nMean(18);
  out[p++] = nStd(18);
  out[p++] = nMean(25);
  out[p++] = nMean(55);
  out[p++] = nMean(56);
  out[p++] = nMean(52);
  out[p++] = bMean(9);
  out[p++] = bStd(9);
  out[p++] = bMean(10);
  out[p++] = bMean(11);
  out[p++] = bMean(15);
  out[p++] = bMean(21);

  for (let i = 0; i < out.length; i++) if (!Number.isFinite(out[i])) out[i] = 0;
  return out;
}

export type MicroGestureDecodedV12 = MicroGestureHeadPrediction;

/**
 * Decode 44-D raw output from `MicroGestureHeadV12` into classic 36-D curve + 8-D Grace & Expressive-Roll head.
 */
export function decodeMicroGestureRaw44V12(raw: ArrayLike<number>): MicroGestureDecodedV12 {
  return decodeMicroGestureHeadV12(raw);
}

// ============================================================================
// Pure-TypeScript CPU W8 Inference Primitives (Shared by CPU & WebGPU Engines)
// ============================================================================

export interface CpuLinearW8V12 {
  w: Int8Array;
  s: Float32Array;
  b: Float32Array;
  n: number;
  k: number;
  kPad: number;
}

export interface CpuLinearF32V12 {
  w: Float32Array;
  b: Float32Array;
  n: number;
  k: number;
}

export interface CpuLayerNormV12 {
  g: Float32Array;
  b: Float32Array;
}

export interface CpuDwConvV12 {
  w: Float32Array; // [D, K]
  b: Float32Array; // [D]
  d: number;
  k: number;
}

export function cpuMatvecF32V12(
  lin: CpuLinearF32V12,
  x: Float32Array,
  out: Float32Array,
  siluOut = false,
): void {
  const { w, b, n, k } = lin;
  for (let o = 0; o < n; o++) {
    let acc = b[o];
    const row = o * k;
    for (let i = 0; i < k; i++) acc += w[row + i] * x[i];
    out[o] = siluOut ? silu(acc) : acc;
  }
}

export function cpuMatvecW8V12(
  lin: CpuLinearW8V12,
  x: Float32Array,
  out: Float32Array,
  siluOut = false,
): void {
  const { w, s, b, n, k, kPad } = lin;
  const inv127 = 1.0 / 127.0;
  for (let o = 0; o < n; o++) {
    let acc = 0;
    const row = o * kPad;
    for (let i = 0; i < k; i++) acc += w[row + i] * x[i];
    const v = acc * inv127 * s[o] + b[o];
    out[o] = siluOut ? silu(v) : v;
  }
}

export function cpuLinearRowsW8V12(
  lin: CpuLinearW8V12,
  x: Float32Array,
  M: number,
  out: Float32Array,
  siluOut = false,
): void {
  const { w, s, b, n, k, kPad } = lin;
  const inv127 = 1.0 / 127.0;
  for (let m = 0; m < M; m++) {
    const xOff = m * k;
    const oOff = m * n;
    for (let o = 0; o < n; o++) {
      let acc = 0;
      const row = o * kPad;
      for (let i = 0; i < k; i++) acc += w[row + i] * x[xOff + i];
      const v = acc * inv127 * s[o] + b[o];
      out[oOff + o] = siluOut ? silu(v) : v;
    }
  }
}

export function cpuLinearRowsF32V12(
  lin: CpuLinearF32V12,
  x: Float32Array,
  M: number,
  out: Float32Array,
  siluOut = false,
): void {
  const { w, b, n, k } = lin;
  for (let m = 0; m < M; m++) {
    const xOff = m * k;
    const oOff = m * n;
    for (let o = 0; o < n; o++) {
      let acc = b[o];
      const row = o * k;
      for (let i = 0; i < k; i++) acc += w[row + i] * x[xOff + i];
      out[oOff + o] = siluOut ? silu(acc) : acc;
    }
  }
}

export function cpuLayerNormRowsV12(
  x: Float32Array,
  M: number,
  D: number,
  ln: CpuLayerNormV12 | null,
  out: Float32Array,
  siluOut = false,
  shift?: Float32Array,
  scale?: Float32Array,
): void {
  for (let m = 0; m < M; m++) {
    const base = m * D;
    let sum = 0;
    for (let d = 0; d < D; d++) sum += x[base + d];
    const mean = sum / D;
    let sq = 0;
    for (let d = 0; d < D; d++) {
      const diff = x[base + d] - mean;
      sq += diff * diff;
    }
    const inv = 1.0 / Math.sqrt(sq / D + 1e-5);
    for (let d = 0; d < D; d++) {
      let h = (x[base + d] - mean) * inv;
      if (ln) h = h * ln.g[d] + ln.b[d];
      if (shift && scale) h = h * (1.0 + scale[d]) + shift[d];
      out[base + d] = siluOut ? silu(h) : h;
    }
  }
}

export function computeSinusoidalEmbedCpuV12(
  val: number,
  freqs: Float32Array,
  eml0: CpuLinearF32V12,
  eml1: CpuLinearF32V12,
  mlp0: CpuLinearF32V12,
  mlp1: CpuLinearF32V12,
  out: Float32Array,
): void {
  const sinIn = new Float32Array(64);
  const twoPi = 2.0 * Math.PI;
  for (let i = 0; i < 32; i++) {
    const a = val * freqs[i] * twoPi;
    sinIn[i] = Math.sin(a);
    sinIn[32 + i] = Math.cos(a);
  }
  const teHid = new Float32Array(64);
  const teOut = new Float32Array(64);
  cpuMatvecF32V12(eml0, sinIn, teHid, true);
  cpuMatvecF32V12(eml1, teHid, teOut, false);
  const tHid = new Float32Array(mlp0.n);
  cpuMatvecF32V12(mlp0, teOut, tHid, true);
  cpuMatvecF32V12(mlp1, tHid, out, false);
}

// ============================================================================
// Shared CPU Sub-Modules: StylePriorRouterV12, TempoCalibratorV3, MicroGestureHeadV12
// (Used by BOTH RubatoCpuEngineV12 AND RubatoWebGpuEngineV12!)
// ============================================================================

export interface Orv12TensorLoader {
  f32: (name: string) => Float32Array;
  linF32: (prefix: string) => CpuLinearF32V12;
  linW8: (prefix: string) => CpuLinearW8V12;
  ln: (prefix: string) => CpuLayerNormV12;
  dw: (prefix: string) => CpuDwConvV12;
}

export function createOrv12TensorLoader(
  header: Orv12Header,
  blob: Uint8Array,
  dataOffset: number,
): Orv12TensorLoader {
  const raw = blob.subarray(dataOffset);
  const f32 = (name: string): Float32Array => {
    const t = header.tensors[name];
    if (!t) throw new Error(`Missing OR12 tensor: ${name}`);
    return new Float32Array(
      raw.buffer.slice(raw.byteOffset + t.off, raw.byteOffset + t.off + t.len),
    );
  };
  const linF32 = (prefix: string): CpuLinearF32V12 => {
    const tw = header.tensors[`${prefix}.w`];
    if (!tw) throw new Error(`Missing OR12 linear f32: ${prefix}.w`);
    return { w: f32(`${prefix}.w`), b: f32(`${prefix}.b`), n: tw.shape[0], k: tw.shape[1] };
  };
  const linW8 = (prefix: string): CpuLinearW8V12 => {
    const tw = header.tensors[`${prefix}.w`];
    if (!tw) throw new Error(`Missing OR12 linear w8: ${prefix}.w`);
    const bytes = raw.buffer.slice(raw.byteOffset + tw.off, raw.byteOffset + tw.off + tw.len);
    return {
      w: new Int8Array(bytes),
      s: f32(`${prefix}.s`),
      b: f32(`${prefix}.b`),
      n: tw.shape[0],
      k: tw.shape[1],
      kPad: tw.k_pad ?? tw.shape[1],
    };
  };
  const ln = (prefix: string): CpuLayerNormV12 => ({
    g: f32(`${prefix}.g`),
    b: f32(`${prefix}.b`),
  });
  const dw = (prefix: string): CpuDwConvV12 => {
    const tw = header.tensors[`${prefix}.w`];
    return { w: f32(`${prefix}.w`), b: f32(`${prefix}.b`), d: tw.shape[0], k: tw.shape[1] };
  };
  return { f32, linF32, linW8, ln, dw };
}

export interface StyleRouterOutputV12 {
  zCanon: Float32Array; // [32]
  arcPiLogits: Float32Array; // [3]
  arcMus: Float32Array; // [3, 8]
  arcLogStds: Float32Array; // [3, 8]
}

export class StylePriorRouterCpuV12 {
  readonly styleProtos: Float32Array;
  readonly styleAlphas: Float32Array;
  private pattn: CpuLinearF32V12;
  private sh0: CpuLinearW8V12;
  private shLn: CpuLayerNormV12;
  private zc0: CpuLinearW8V12;
  private zc1: CpuLinearF32V12;
  private arc0: CpuLinearW8V12;
  private arc1: CpuLinearF32V12;

  constructor(ld: Orv12TensorLoader) {
    this.styleProtos = ld.f32('style.protos');
    this.styleAlphas = ld.f32('style.alphas');
    this.pattn = ld.linF32('sr.pattn');
    this.sh0 = ld.linW8('sr.sh0');
    this.shLn = ld.ln('sr.sh_ln');
    this.zc0 = ld.linW8('sr.zc0');
    this.zc1 = ld.linF32('sr.zc1');
    this.arc0 = ld.linW8('sr.arc0');
    this.arc1 = ld.linF32('sr.arc1');
  }

  forward(
    barCtxUncond: Float32Array,
    barFeatures112: Float32Array,
    M: number,
  ): StyleRouterOutputV12 {
    const D = OPUSLIN_V12_BAR_DIM; // 192
    const logits = new Float32Array(M);
    cpuLinearRowsF32V12(this.pattn, barCtxUncond, M, logits);

    let maxL = -Infinity;
    for (let m = 0; m < M; m++) if (logits[m] > maxL) maxL = logits[m];
    const w = new Float32Array(M);
    let sumW = 0;
    for (let m = 0; m < M; m++) {
      const ew = Math.exp(logits[m] - maxL);
      w[m] = ew;
      sumW += ew;
    }
    const invW = 1.0 / Math.max(1e-12, sumW);

    const hMean = new Float32Array(D);
    const hAttn = new Float32Array(D);
    for (let m = 0; m < M; m++) {
      const wm = w[m] * invW;
      const off = m * D;
      for (let d = 0; d < D; d++) {
        const v = barCtxUncond[off + d];
        hMean[d] += v;
        hAttn[d] += wm * v;
      }
    }
    const invM = 1.0 / Math.max(1, M);
    for (let d = 0; d < D; d++) hMean[d] *= invM;

    const cue16 = extractBarEraTextureCue16V12(barFeatures112, M);
    const cat = new Float32Array(D * 2 + 16);
    cat.set(hMean, 0);
    cat.set(hAttn, D);
    cat.set(cue16, D * 2);

    const shOut = new Float32Array(192);
    cpuMatvecW8V12(this.sh0, cat, shOut);
    const feat = new Float32Array(192);
    cpuLayerNormRowsV12(shOut, 1, 192, this.shLn, feat, true);

    const zcHid = new Float32Array(128);
    cpuMatvecW8V12(this.zc0, feat, zcHid, true);
    const zcRaw = new Float32Array(32);
    cpuMatvecF32V12(this.zc1, zcHid, zcRaw);
    const zCanon = new Float32Array(32);
    for (let i = 0; i < 8; i++) zCanon[i] = 2.5 * Math.tanh(zcRaw[i] * 0.5);
    for (let i = 8; i < 32; i++) zCanon[i] = 1.5 * Math.tanh(zcRaw[i] * 0.5);

    const arcHid = new Float32Array(128);
    cpuMatvecW8V12(this.arc0, feat, arcHid, true);
    const gmmRaw = new Float32Array(51);
    cpuMatvecF32V12(this.arc1, arcHid, gmmRaw);

    const arcPiLogits = gmmRaw.slice(0, 3);
    const arcMus = new Float32Array(24);
    const arcLogStds = new Float32Array(24);
    for (let i = 0; i < 24; i++) {
      arcMus[i] = 2.0 * Math.tanh(gmmRaw[3 + i] * 0.5);
      arcLogStds[i] = clamp(gmmRaw[27 + i], -2.5, 0.7);
    }
    return { zCanon, arcPiLogits, arcMus, arcLogStds };
  }

  resolveStyle(styleId: number, zCanon: Float32Array, zStyleOverride?: Float32Array): Float32Array {
    if (zStyleOverride && zStyleOverride.length === 32) return zStyleOverride.slice();
    const sid = clamp(Math.round(styleId), 0, OPUSLIN_V12_NUM_STYLES - 1);
    const alpha = this.styleAlphas[sid] ?? 0.0;
    const protoOff = sid * 32;
    const out = new Float32Array(32);
    const oneMinusA = 1.0 - alpha;
    for (let i = 0; i < 32; i++) {
      out[i] = oneMinusA * zCanon[i] + this.styleProtos[protoOff + i];
    }
    return out;
  }

  resolveArc(
    routerOut: StyleRouterOutputV12,
    arcModeIdx = -1,
    zArcOverride?: Float32Array,
  ): Float32Array {
    if (zArcOverride && zArcOverride.length === 8) return zArcOverride.slice();
    let mode = 0;
    if (arcModeIdx >= 0) {
      mode = clamp(Math.round(arcModeIdx), 0, OPUSLIN_V12_ARC_GMM_MODES - 1);
    } else {
      let best = -Infinity;
      for (let k = 0; k < OPUSLIN_V12_ARC_GMM_MODES; k++) {
        if (routerOut.arcPiLogits[k] > best) {
          best = routerOut.arcPiLogits[k];
          mode = k;
        }
      }
    }
    return routerOut.arcMus.slice(mode * 8, (mode + 1) * 8);
  }
}

export class TempoCalibratorV3Cpu {
  private bproj: CpuLinearW8V12;
  private bln: CpuLayerNormV12;
  private attn: CpuLinearF32V12;
  private sumMean: Float32Array;
  private sumStd: Float32Array;
  private sigmaScale: number;
  private members: Array<{
    fc1: CpuLinearW8V12;
    ln1: CpuLayerNormV12;
    fc2: CpuLinearW8V12;
    ln2: CpuLayerNormV12;
    head: CpuLinearF32V12;
  }>;

  constructor(ld: Orv12TensorLoader, nMembers = 3) {
    this.bproj = ld.linW8('tc.bproj');
    this.bln = ld.ln('tc.bln');
    this.attn = ld.linF32('tc.attn');
    this.sumMean = ld.f32('tc.sum_mean');
    this.sumStd = ld.f32('tc.sum_std');
    this.sigmaScale = ld.f32('tc.sigma_scale')[0] ?? 1.25;
    this.members = Array.from({ length: nMembers }, (_, i) => ({
      fc1: ld.linW8(`tc.m${i}.fc1`),
      ln1: ld.ln(`tc.m${i}.ln1`),
      fc2: ld.linW8(`tc.m${i}.fc2`),
      ln2: ld.ln(`tc.m${i}.ln2`),
      head: ld.linF32(`tc.m${i}.head`),
    }));
  }

  forward(
    barCtxBlind: Float32Array,
    summary64: Float32Array,
    M: number,
  ): { muLog2: number; sigmaOct: number; predBpm: number } {
    const D = 64;
    const hRaw = new Float32Array(M * D);
    cpuLinearRowsW8V12(this.bproj, barCtxBlind, M, hRaw);
    const h = new Float32Array(M * D);
    cpuLayerNormRowsV12(hRaw, M, D, this.bln, h, true);

    const logits = new Float32Array(M * 4);
    cpuLinearRowsF32V12(this.attn, h, M, logits);

    const feat = new Float32Array(448);
    // 4-head attentive pooling (256-D)
    for (let hd = 0; hd < 4; hd++) {
      let maxL = -Infinity;
      for (let m = 0; m < M; m++) {
        const v = logits[m * 4 + hd];
        if (v > maxL) maxL = v;
      }
      const w = new Float32Array(M);
      let sw = 0;
      for (let m = 0; m < M; m++) {
        const ew = Math.exp(logits[m * 4 + hd] - maxL);
        w[m] = ew;
        sw += ew;
      }
      const inv = 1.0 / Math.max(1e-12, sw);
      const dst = hd * D;
      for (let m = 0; m < M; m++) {
        const wm = w[m] * inv;
        const src = m * D;
        for (let d = 0; d < D; d++) feat[dst + d] += wm * h[src + d];
      }
    }

    // Mean (64) + Std (64)
    const invM = 1.0 / Math.max(1, M);
    for (let m = 0; m < M; m++) {
      const src = m * D;
      for (let d = 0; d < D; d++) feat[256 + d] += h[src + d];
    }
    for (let d = 0; d < D; d++) feat[256 + d] *= invM;
    for (let m = 0; m < M; m++) {
      const src = m * D;
      for (let d = 0; d < D; d++) {
        const diff = h[src + d] - feat[256 + d];
        feat[320 + d] += diff * diff;
      }
    }
    for (let d = 0; d < D; d++) feat[320 + d] = Math.sqrt(Math.max(0, feat[320 + d] * invM));

    // Normalized summary64 (64)
    for (let d = 0; d < 64; d++) {
      feat[384 + d] = clamp(
        (summary64[d] - this.sumMean[d]) / Math.max(0.01, this.sumStd[d]),
        -8.0,
        8.0,
      );
    }

    const K = this.members.length;
    const mus = new Float32Array(K);
    let muMean = 0;
    let varAl = 0;
    const t1 = new Float32Array(96);
    const h1 = new Float32Array(96);
    const t2 = new Float32Array(64);
    const h2 = new Float32Array(64);
    const out2 = new Float32Array(2);

    for (let k = 0; k < K; k++) {
      const mem = this.members[k];
      cpuMatvecW8V12(mem.fc1, feat, t1);
      cpuLayerNormRowsV12(t1, 1, 96, mem.ln1, h1, true);
      cpuMatvecW8V12(mem.fc2, h1, t2);
      cpuLayerNormRowsV12(t2, 1, 64, mem.ln2, h2, true);
      cpuMatvecF32V12(mem.head, h2, out2);
      const mu = out2[0];
      const sig = 0.1 + 0.55 * sigmoid(out2[1]);
      mus[k] = mu;
      muMean += mu;
      varAl += sig * sig;
    }
    muMean /= K;
    varAl /= K;
    let varEp = 0;
    for (let k = 0; k < K; k++) {
      const d = mus[k] - muMean;
      varEp += d * d;
    }
    varEp /= K;
    const sigmaOct = Math.sqrt(varEp + varAl + 1e-8) * this.sigmaScale;
    return { muLog2: muMean, sigmaOct, predBpm: 100.0 * Math.pow(2.0, muMean) };
  }
}

export class MicroGestureHeadCpuV12 {
  private inProj: CpuLinearW8V12;
  private inLn: CpuLayerNormV12;
  private blocks: Array<{
    ln1: CpuLayerNormV12;
    fc1: CpuLinearW8V12;
    ln2: CpuLayerNormV12;
    fc2: CpuLinearW8V12;
  }>;
  private fln: CpuLayerNormV12;
  private head: CpuLinearF32V12;

  constructor(ld: Orv12TensorLoader) {
    this.inProj = ld.linW8('mg.in');
    this.inLn = ld.ln('mg.in_ln');
    this.blocks = [0, 1].map((i) => ({
      ln1: ld.ln(`mg.b${i}.ln1`),
      fc1: ld.linW8(`mg.b${i}.fc1`),
      ln2: ld.ln(`mg.b${i}.ln2`),
      fc2: ld.linW8(`mg.b${i}.fc2`),
    }));
    this.fln = ld.ln('mg.fln');
    this.head = ld.linF32('mg.head');
  }

  /**
   * Run `MicroGestureHeadV12` on `K` flagged notes.
   * Inputs: `hGroup [K, 384]`, `hNote [K, 192]`, `zEff [32]`, `gestureTag [K, 32]`.
   * Returns `raw44 [K, 44]`.
   */
  forwardRaw(
    hGroup: Float32Array,
    hNote: Float32Array,
    zEff: Float32Array,
    gestureTag: Float32Array,
    K: number,
  ): Float32Array {
    const out = new Float32Array(K * OPUSLIN_V12_MICRO_GESTURE_OUT_DIM);
    if (K <= 0) return out;

    const D = OPUSLIN_V12_MICRO_GESTURE_HID_DIM; // 256
    const x = new Float32Array(OPUSLIN_V12_MICRO_GESTURE_IN_DIM);
    const t = new Float32Array(D);
    const h = new Float32Array(D);
    const n1 = new Float32Array(D);
    const u = new Float32Array(D);
    const n2 = new Float32Array(D);
    const f2 = new Float32Array(D);
    const hf = new Float32Array(D);
    const rowOut = new Float32Array(OPUSLIN_V12_MICRO_GESTURE_OUT_DIM);

    for (let k = 0; k < K; k++) {
      x.set(hGroup.subarray(k * 384, (k + 1) * 384), 0);
      x.set(hNote.subarray(k * 192, (k + 1) * 192), 384);
      x.set(zEff.subarray(0, 32), 576);
      x.set(gestureTag.subarray(k * 32, (k + 1) * 32), 608);

      cpuMatvecW8V12(this.inProj, x, t);
      cpuLayerNormRowsV12(t, 1, D, this.inLn, h, true);
      for (const blk of this.blocks) {
        cpuLayerNormRowsV12(h, 1, D, blk.ln1, n1);
        cpuMatvecW8V12(blk.fc1, n1, u, true);
        cpuLayerNormRowsV12(u, 1, D, blk.ln2, n2);
        cpuMatvecW8V12(blk.fc2, n2, f2);
        for (let d = 0; d < D; d++) h[d] += f2[d];
      }
      cpuLayerNormRowsV12(h, 1, D, this.fln, hf);
      cpuMatvecF32V12(this.head, hf, rowOut);
      out.set(rowOut, k * OPUSLIN_V12_MICRO_GESTURE_OUT_DIM);
    }
    return out;
  }
}

// ============================================================================
// Pure-TypeScript CPU W8 Reference Engine (`RubatoCpuEngineV12`)
// ============================================================================

interface CpuConformerBlockV12 {
  film: CpuLinearW8V12;
  ln1: CpuLayerNormV12;
  qkv: CpuLinearW8V12;
  out: CpuLinearW8V12;
  ebias: Float32Array | null;
  ln2: CpuLayerNormV12;
  pw1: CpuLinearW8V12;
  dw: CpuDwConvV12;
  cln: CpuLayerNormV12;
  pw2: CpuLinearW8V12;
  ln3: CpuLayerNormV12;
  ff12: CpuLinearW8V12;
  ff3: CpuLinearW8V12;
}

interface CpuFlowBlockV12 {
  ada: CpuLinearW8V12;
  qkv: CpuLinearW8V12;
  out: CpuLinearW8V12;
  ebias: Float32Array | null;
  pw1: CpuLinearW8V12;
  dw: CpuDwConvV12;
  cln: CpuLayerNormV12;
  pw2: CpuLinearW8V12;
  ff12: CpuLinearW8V12;
  ff3: CpuLinearW8V12;
}

interface CpuAnchorGateV12 {
  nh: CpuLayerNormV12;
  n0: CpuLayerNormV12;
  dh: CpuLinearW8V12;
  d0: CpuLinearW8V12;
  lb: Float32Array;
  up: CpuLinearW8V12;
}

interface CpuFlowCondNetV12 {
  tfreqs: Float32Array;
  temlp0: CpuLinearF32V12;
  temlp1: CpuLinearF32V12;
  tmlp0: CpuLinearF32V12;
  tmlp1: CpuLinearF32V12;
  dtfreqs: Float32Array;
  dtemlp0: CpuLinearF32V12;
  dtemlp1: CpuLinearF32V12;
  dtmlp0: CpuLinearF32V12;
  dtmlp1: CpuLinearF32V12;
  smlp0: CpuLinearF32V12;
  smlp1: CpuLinearF32V12;
  cmlp0: CpuLinearF32V12;
  cmlp1: CpuLinearF32V12;
}

function loadConformerBlock(
  ld: Orv12TensorLoader,
  prefix: string,
  hasEbias: boolean,
): CpuConformerBlockV12 {
  return {
    film: ld.linW8(`${prefix}.film`),
    ln1: ld.ln(`${prefix}.ln1`),
    qkv: ld.linW8(`${prefix}.qkv`),
    out: ld.linW8(`${prefix}.out`),
    ebias: hasEbias ? ld.f32(`${prefix}.ebias`) : null,
    ln2: ld.ln(`${prefix}.ln2`),
    pw1: ld.linW8(`${prefix}.pw1`),
    dw: ld.dw(`${prefix}.dw`),
    cln: ld.ln(`${prefix}.cln`),
    pw2: ld.linW8(`${prefix}.pw2`),
    ln3: ld.ln(`${prefix}.ln3`),
    ff12: ld.linW8(`${prefix}.ff12`),
    ff3: ld.linW8(`${prefix}.ff3`),
  };
}

function loadFlowBlock(ld: Orv12TensorLoader, prefix: string, hasEbias: boolean): CpuFlowBlockV12 {
  return {
    ada: ld.linW8(`${prefix}.ada`),
    qkv: ld.linW8(`${prefix}.qkv`),
    out: ld.linW8(`${prefix}.out`),
    ebias: hasEbias ? ld.f32(`${prefix}.ebias`) : null,
    pw1: ld.linW8(`${prefix}.pw1`),
    dw: ld.dw(`${prefix}.dw`),
    cln: ld.ln(`${prefix}.cln`),
    pw2: ld.linW8(`${prefix}.pw2`),
    ff12: ld.linW8(`${prefix}.ff12`),
    ff3: ld.linW8(`${prefix}.ff3`),
  };
}

function loadAnchorGate(ld: Orv12TensorLoader, prefix: string): CpuAnchorGateV12 {
  return {
    nh: ld.ln(`${prefix}.nh`),
    n0: ld.ln(`${prefix}.n0`),
    dh: ld.linW8(`${prefix}.dh`),
    d0: ld.linW8(`${prefix}.d0`),
    lb: ld.f32(`${prefix}.lb`),
    up: ld.linW8(`${prefix}.up`),
  };
}

function loadFlowCondNet(ld: Orv12TensorLoader, prefix: string): CpuFlowCondNetV12 {
  return {
    tfreqs: ld.f32(`${prefix}.tfreqs`),
    temlp0: ld.linF32(`${prefix}.temlp0`),
    temlp1: ld.linF32(`${prefix}.temlp1`),
    tmlp0: ld.linF32(`${prefix}.tmlp0`),
    tmlp1: ld.linF32(`${prefix}.tmlp1`),
    dtfreqs: ld.f32(`${prefix}.dtfreqs`),
    dtemlp0: ld.linF32(`${prefix}.dtemlp0`),
    dtemlp1: ld.linF32(`${prefix}.dtemlp1`),
    dtmlp0: ld.linF32(`${prefix}.dtmlp0`),
    dtmlp1: ld.linF32(`${prefix}.dtmlp1`),
    smlp0: ld.linF32(`${prefix}.smlp0`),
    smlp1: ld.linF32(`${prefix}.smlp1`),
    cmlp0: ld.linF32(`${prefix}.cmlp0`),
    cmlp1: ld.linF32(`${prefix}.cmlp1`),
  };
}

function runDepthwiseConvCpu(
  x: Float32Array,
  L: number,
  D: number,
  pw1: CpuLinearW8V12,
  dw: CpuDwConvV12,
  cln: CpuLayerNormV12,
  pw2: CpuLinearW8V12,
): Float32Array {
  const ab = new Float32Array(L * 2 * D);
  cpuLinearRowsW8V12(pw1, x, L, ab);
  const glu = new Float32Array(L * D);
  for (let l = 0; l < L; l++) {
    const src = l * 2 * D;
    const dst = l * D;
    for (let d = 0; d < D; d++) {
      glu[dst + d] = ab[src + d] * sigmoid(ab[src + D + d]);
    }
  }
  const convOut = new Float32Array(L * D);
  const K = dw.k;
  const pad = K >> 1;
  for (let l = 0; l < L; l++) {
    const oBase = l * D;
    for (let d = 0; d < D; d++) {
      let acc = dw.b[d];
      const wBase = d * K;
      for (let j = 0; j < K; j++) {
        const sl = l + j - pad;
        if (sl >= 0 && sl < L) acc += glu[sl * D + d] * dw.w[wBase + j];
      }
      convOut[oBase + d] = acc;
    }
  }
  const normOut = new Float32Array(L * D);
  cpuLayerNormRowsV12(convOut, L, D, cln, normOut, true);
  const out = new Float32Array(L * D);
  cpuLinearRowsW8V12(pw2, normOut, L, out);
  return out;
}

function runSwiGluFfnCpu(
  x: Float32Array,
  L: number,
  D: number,
  ff12: CpuLinearW8V12,
  ff3: CpuLinearW8V12,
): Float32Array {
  const F = ff12.n >> 1;
  const gu = new Float32Array(L * 2 * F);
  cpuLinearRowsW8V12(ff12, x, L, gu);
  const hid = new Float32Array(L * F);
  for (let l = 0; l < L; l++) {
    const src = l * 2 * F;
    const dst = l * F;
    for (let f = 0; f < F; f++) {
      hid[dst + f] = silu(gu[src + f]) * gu[src + F + f];
    }
  }
  const out = new Float32Array(L * D);
  cpuLinearRowsW8V12(ff3, hid, L, out);
  return out;
}

function runFullAttnCpu(
  x: Float32Array,
  L: number,
  D: number,
  heads: number,
  qkvLin: CpuLinearW8V12,
  outLin: CpuLinearW8V12,
  cos: Float32Array,
  sin: Float32Array,
  ebias: Float32Array | null,
  loopIdx: number,
  graphMode: 'bar3' | 'beat4' | 'group8',
  graphAttr: Uint32Array,
): Float32Array {
  const hd = 32;
  const scale = 1.0 / Math.sqrt(hd);
  const qkv = new Float32Array(L * 3 * D);
  cpuLinearRowsW8V12(qkvLin, x, L, qkv);

  const nEdges = graphMode === 'bar3' ? 3 : graphMode === 'beat4' ? 4 : 8;
  const ebLoopOff = loopIdx * heads * nEdges;

  // Pre-rotate Q and K per head
  const qRot = new Float32Array(heads * L * hd);
  const kRot = new Float32Array(heads * L * hd);
  for (let l = 0; l < L; l++) {
    const qBase = l * 3 * D;
    const kBase = qBase + D;
    const rBase = l * 16;
    for (let h = 0; h < heads; h++) {
      const hOff = h * hd;
      const dst = (h * L + l) * hd;
      for (let i = 0; i < 16; i++) {
        const c = cos[rBase + i];
        const s = sin[rBase + i];
        const q1 = qkv[qBase + hOff + i];
        const q2 = qkv[qBase + hOff + 16 + i];
        qRot[dst + i] = q1 * c - q2 * s;
        qRot[dst + 16 + i] = q1 * s + q2 * c;
        const k1 = qkv[kBase + hOff + i];
        const k2 = qkv[kBase + hOff + 16 + i];
        kRot[dst + i] = k1 * c - k2 * s;
        kRot[dst + 16 + i] = k1 * s + k2 * c;
      }
    }
  }

  const attnOut = new Float32Array(L * D);
  const scores = new Float32Array(L);
  const probs = new Float32Array(L);

  for (let h = 0; h < heads; h++) {
    const ebBase = ebLoopOff + h * nEdges;
    const hOff = h * hd;
    const hSeqBase = h * L * hd;

    for (let i = 0; i < L; i++) {
      const qiOff = hSeqBase + i * hd;
      const qa0 = graphAttr[i * 4 + 0];
      const qa1 = graphAttr[i * 4 + 1];
      const qa2 = graphAttr[i * 4 + 2];
      const qa3 = graphAttr[i * 4 + 3];

      let maxS = -Infinity;
      for (let j = 0; j < L; j++) {
        const kjOff = hSeqBase + j * hd;
        let dot = 0;
        for (let d = 0; d < hd; d++) dot += qRot[qiOff + d] * kRot[kjOff + d];
        let sc = dot * scale;

        if (ebias) {
          const ka0 = graphAttr[j * 4 + 0];
          const ka1 = graphAttr[j * 4 + 1];
          const ka2 = graphAttr[j * 4 + 2];
          const ka3 = graphAttr[j * 4 + 3];
          if (graphMode === 'bar3') {
            const dm = Math.abs(i - j);
            if (qa0 === ka0 && dm >= 6) sc += ebias[ebBase + 0];
            if (qa1 === ka1) sc += ebias[ebBase + 1];
            if (ka3 !== 0 && (qa3 !== 0 || dm <= 4)) sc += ebias[ebBase + 2];
          } else if (graphMode === 'beat4') {
            const dt = Math.abs(i - j);
            if (qa0 === ka0) sc += ebias[ebBase + 0];
            if (qa1 === ka1) sc += ebias[ebBase + 1];
            const qAnc = qa3 & 1;
            const kAnc = ka3 & 1;
            if (kAnc !== 0 && (qAnc !== 0 || dt <= 4)) sc += ebias[ebBase + 2];
            if (qa2 === ka2 && dt >= 8) sc += ebias[ebBase + 3];
          } else {
            const dg = Math.abs(i - j);
            const qf = qa3 & 15;
            const kf = ka3 & 15;
            if (qa0 === ka0) sc += ebias[ebBase + 0];
            if (qa1 === ka1) sc += ebias[ebBase + 1];
            if (qa2 === ka2) sc += ebias[ebBase + 2];
            if (dg <= 4) sc += ebias[ebBase + 3];
            if (qf & 1 && kf & 1 && dg <= 32) sc += ebias[ebBase + 4];
            if ((qf | kf) & 2 && dg <= 16) sc += ebias[ebBase + 5];
            if ((qf | kf) & 4 && dg <= 16) sc += ebias[ebBase + 6];
            if ((qf | kf) & 8 && dg <= 6) sc += ebias[ebBase + 7];
          }
        }
        scores[j] = sc;
        if (sc > maxS) maxS = sc;
      }

      let sumE = 0;
      for (let j = 0; j < L; j++) {
        const p = Math.exp(scores[j] - maxS);
        probs[j] = p;
        sumE += p;
      }
      const invE = 1.0 / Math.max(1e-12, sumE);

      const dst = i * D + hOff;
      for (let j = 0; j < L; j++) {
        const pj = probs[j] * invE;
        const vOff = j * 3 * D + 2 * D + hOff;
        for (let d = 0; d < hd; d++) attnOut[dst + d] += pj * qkv[vOff + d];
      }
    }
  }

  const out = new Float32Array(L * D);
  cpuLinearRowsW8V12(outLin, attnOut, L, out);
  return out;
}

function runLocalBandedAttnCpu(
  x: Float32Array,
  N: number,
  D: number,
  heads: number,
  qkvLin: CpuLinearW8V12,
  outLin: CpuLinearW8V12,
  cos: Float32Array,
  sin: Float32Array,
  ebias: Float32Array | null,
  localAttr: Uint32Array,
  radius = OPUSLIN_V12_LOCAL_ATTN_RADIUS,
): Float32Array {
  const hd = 32;
  const scale = 1.0 / Math.sqrt(hd);
  const qkv = new Float32Array(N * 3 * D);
  cpuLinearRowsW8V12(qkvLin, x, N, qkv);

  const qRot = new Float32Array(heads * N * hd);
  const kRot = new Float32Array(heads * N * hd);
  for (let i = 0; i < N; i++) {
    const qBase = i * 3 * D;
    const kBase = qBase + D;
    const rBase = i * 16;
    for (let h = 0; h < heads; h++) {
      const hOff = h * hd;
      const dst = (h * N + i) * hd;
      for (let k = 0; k < 16; k++) {
        const c = cos[rBase + k];
        const s = sin[rBase + k];
        const q1 = qkv[qBase + hOff + k];
        const q2 = qkv[qBase + hOff + 16 + k];
        qRot[dst + k] = q1 * c - q2 * s;
        qRot[dst + 16 + k] = q1 * s + q2 * c;
        const k1 = qkv[kBase + hOff + k];
        const k2 = qkv[kBase + hOff + 16 + k];
        kRot[dst + k] = k1 * c - k2 * s;
        kRot[dst + 16 + k] = k1 * s + k2 * c;
      }
    }
  }

  const winW = 2 * radius + 1;
  const attnOut = new Float32Array(N * D);
  const scores = new Float32Array(winW);
  const probs = new Float32Array(winW);

  for (let h = 0; h < heads; h++) {
    const eb0 = ebias ? ebias[h * 2 + 0] : 0;
    const eb1 = ebias ? ebias[h * 2 + 1] : 0;
    const hOff = h * hd;
    const hSeqBase = h * N * hd;

    for (let i = 0; i < N; i++) {
      const qiOff = hSeqBase + i * hd;
      const qa = localAttr[i];
      const qGid = qa >>> 1;
      const qHand = qa & 1;

      const jLo = Math.max(0, i - radius);
      const jHi = Math.min(N - 1, i + radius);
      let maxS = -Infinity;
      for (let j = jLo; j <= jHi; j++) {
        const kjOff = hSeqBase + j * hd;
        let dot = 0;
        for (let d = 0; d < hd; d++) dot += qRot[qiOff + d] * kRot[kjOff + d];
        let sc = dot * scale;
        if (ebias) {
          const ka = localAttr[j];
          if (qGid === ka >>> 1) sc += eb0;
          if (qHand === (ka & 1)) sc += eb1;
        }
        scores[j - jLo] = sc;
        if (sc > maxS) maxS = sc;
      }

      let sumE = 0;
      const cnt = jHi - jLo + 1;
      for (let w = 0; w < cnt; w++) {
        const p = Math.exp(scores[w] - maxS);
        probs[w] = p;
        sumE += p;
      }
      const invE = 1.0 / Math.max(1e-12, sumE);

      const dst = i * D + hOff;
      for (let w = 0; w < cnt; w++) {
        const pj = probs[w] * invE;
        const vOff = (jLo + w) * 3 * D + 2 * D + hOff;
        for (let d = 0; d < hd; d++) attnOut[dst + d] += pj * qkv[vOff + d];
      }
    }
  }

  const out = new Float32Array(N * D);
  cpuLinearRowsW8V12(outLin, attnOut, N, out);
  return out;
}

function runConformerBlockCpu(
  x: Float32Array,
  L: number,
  D: number,
  heads: number,
  blk: CpuConformerBlockV12,
  sCond: Float32Array,
  gated: boolean,
  cos: Float32Array,
  sin: Float32Array,
  loopIdx: number,
  graphMode: 'bar3' | 'beat4' | 'group8' | 'local2',
  graphAttr: Uint32Array,
): void {
  const film = new Float32Array(blk.film.n);
  cpuMatvecW8V12(blk.film, sCond, film);

  const sh1 = film.subarray(0, D);
  const sc1 = film.subarray(D, 2 * D);
  const g1 = gated ? film.subarray(2 * D, 3 * D) : null;
  const f3Off = gated ? 3 * D : 2 * D;
  const sh3 = film.subarray(f3Off, f3Off + D);
  const sc3 = film.subarray(f3Off + D, f3Off + 2 * D);
  const g3 = gated ? film.subarray(5 * D, 6 * D) : null;
  const g2 = gated ? film.subarray(6 * D, 7 * D) : null;

  const h1 = new Float32Array(L * D);
  cpuLayerNormRowsV12(x, L, D, blk.ln1, h1, false, sh1, sc1);
  const aOut =
    graphMode === 'local2'
      ? runLocalBandedAttnCpu(h1, L, D, heads, blk.qkv, blk.out, cos, sin, blk.ebias, graphAttr)
      : runFullAttnCpu(
          h1,
          L,
          D,
          heads,
          blk.qkv,
          blk.out,
          cos,
          sin,
          blk.ebias,
          loopIdx,
          graphMode,
          graphAttr,
        );
  if (g1) {
    for (let l = 0; l < L; l++) {
      const o = l * D;
      for (let d = 0; d < D; d++) x[o + d] += sigmoid(g1[d]) * aOut[o + d];
    }
  } else {
    for (let i = 0; i < x.length; i++) x[i] += aOut[i];
  }

  const h2 = new Float32Array(L * D);
  cpuLayerNormRowsV12(x, L, D, blk.ln2, h2);
  const cOut = runDepthwiseConvCpu(h2, L, D, blk.pw1, blk.dw, blk.cln, blk.pw2);
  if (g2) {
    for (let l = 0; l < L; l++) {
      const o = l * D;
      for (let d = 0; d < D; d++) x[o + d] += sigmoid(g2[d]) * cOut[o + d];
    }
  } else {
    for (let i = 0; i < x.length; i++) x[i] += cOut[i];
  }

  const h3 = new Float32Array(L * D);
  cpuLayerNormRowsV12(x, L, D, blk.ln3, h3, false, sh3, sc3);
  const fOut = runSwiGluFfnCpu(h3, L, D, blk.ff12, blk.ff3);
  if (g3) {
    for (let l = 0; l < L; l++) {
      const o = l * D;
      for (let d = 0; d < D; d++) x[o + d] += sigmoid(g3[d]) * fOut[o + d];
    }
  } else {
    for (let i = 0; i < x.length; i++) x[i] += fOut[i];
  }
}

function runFlowBlockCpu(
  x: Float32Array,
  L: number,
  D: number,
  heads: number,
  blk: CpuFlowBlockV12,
  condSilu: Float32Array,
  cos: Float32Array,
  sin: Float32Array,
  graphMode: 'beat4' | 'group8' | 'local2',
  graphAttr: Uint32Array,
): void {
  const ada = new Float32Array(9 * D);
  cpuMatvecW8V12(blk.ada, condSilu, ada);
  const s1 = ada.subarray(0, D),
    sc1 = ada.subarray(D, 2 * D),
    g1 = ada.subarray(2 * D, 3 * D);
  const s2 = ada.subarray(3 * D, 4 * D),
    sc2 = ada.subarray(4 * D, 5 * D),
    g2 = ada.subarray(5 * D, 6 * D);
  const s3 = ada.subarray(6 * D, 7 * D),
    sc3 = ada.subarray(7 * D, 8 * D),
    g3 = ada.subarray(8 * D, 9 * D);

  const h1 = new Float32Array(L * D);
  cpuLayerNormRowsV12(x, L, D, null, h1, false, s1, sc1);
  const aOut =
    graphMode === 'local2'
      ? runLocalBandedAttnCpu(h1, L, D, heads, blk.qkv, blk.out, cos, sin, blk.ebias, graphAttr)
      : runFullAttnCpu(
          h1,
          L,
          D,
          heads,
          blk.qkv,
          blk.out,
          cos,
          sin,
          blk.ebias,
          0,
          graphMode,
          graphAttr,
        );
  for (let l = 0; l < L; l++) {
    const o = l * D;
    for (let d = 0; d < D; d++) x[o + d] += g1[d] * aOut[o + d];
  }

  const h2 = new Float32Array(L * D);
  cpuLayerNormRowsV12(x, L, D, null, h2, false, s2, sc2);
  const cOut = runDepthwiseConvCpu(h2, L, D, blk.pw1, blk.dw, blk.cln, blk.pw2);
  for (let l = 0; l < L; l++) {
    const o = l * D;
    for (let d = 0; d < D; d++) x[o + d] += g2[d] * cOut[o + d];
  }

  const h3 = new Float32Array(L * D);
  cpuLayerNormRowsV12(x, L, D, null, h3, false, s3, sc3);
  const fOut = runSwiGluFfnCpu(h3, L, D, blk.ff12, blk.ff3);
  for (let l = 0; l < L; l++) {
    const o = l * D;
    for (let d = 0; d < D; d++) x[o + d] += g3[d] * fOut[o + d];
  }
}

function runAnchorGateCpu(
  h: Float32Array,
  h0: Float32Array,
  L: number,
  D: number,
  ag: CpuAnchorGateV12,
  loopIdx: number,
  inj?: Float32Array,
): void {
  const R = ag.dh.n;
  const nhOut = new Float32Array(L * D);
  const n0Out = new Float32Array(L * D);
  cpuLayerNormRowsV12(h, L, D, ag.nh, nhOut);
  cpuLayerNormRowsV12(h0, L, D, ag.n0, n0Out);
  const dhOut = new Float32Array(L * R);
  const d0Out = new Float32Array(L * R);
  cpuLinearRowsW8V12(ag.dh, nhOut, L, dhOut);
  cpuLinearRowsW8V12(ag.d0, n0Out, L, d0Out);
  const u = new Float32Array(L * R);
  const lbOff = loopIdx * R;
  for (let l = 0; l < L; l++) {
    const o = l * R;
    for (let r = 0; r < R; r++) u[o + r] = silu(dhOut[o + r] + d0Out[o + r] + ag.lb[lbOff + r]);
  }
  const alphaLogit = new Float32Array(L * D);
  cpuLinearRowsW8V12(ag.up, u, L, alphaLogit);
  for (let i = 0; i < L * D; i++) {
    h[i] = h[i] + sigmoid(alphaLogit[i]) * (h0[i] - h[i]) + (inj ? inj[i] : 0.0);
  }
}

function computeFlowCondSiluCpu(
  net: CpuFlowCondNetV12,
  tVal: number,
  dtVal: number,
  styleIn: Float32Array,
  cfgScale: number,
): Float32Array {
  const cDim = net.tmlp1.n;
  const tEmb = new Float32Array(cDim);
  const dtEmb = new Float32Array(cDim);
  computeSinusoidalEmbedCpuV12(
    tVal,
    net.tfreqs,
    net.temlp0,
    net.temlp1,
    net.tmlp0,
    net.tmlp1,
    tEmb,
  );
  computeSinusoidalEmbedCpuV12(
    dtVal,
    net.dtfreqs,
    net.dtemlp0,
    net.dtemlp1,
    net.dtmlp0,
    net.dtmlp1,
    dtEmb,
  );
  const sHid = new Float32Array(net.smlp0.n);
  const sEmb = new Float32Array(cDim);
  cpuMatvecF32V12(net.smlp0, styleIn, sHid, true);
  cpuMatvecF32V12(net.smlp1, sHid, sEmb);
  const cHid = new Float32Array(net.cmlp0.n);
  const cEmb = new Float32Array(cDim);
  cpuMatvecF32V12(net.cmlp0, Float32Array.from([cfgScale - 1.0]), cHid, true);
  cpuMatvecF32V12(net.cmlp1, cHid, cEmb);
  const out = new Float32Array(cDim);
  for (let i = 0; i < cDim; i++) out[i] = silu(tEmb[i] + dtEmb[i] + sEmb[i] + cEmb[i]);
  return out;
}

export interface RawParityInputV12 {
  M: number;
  T: number;
  G: number;
  N: number;
  inpaintG: number;
  inpaintN: number;
  styleId: number;
  cfgScale: number;
  distilled: boolean;
  beatTs2: readonly number[];
  groupTs2: readonly number[];
  noteTs2: readonly number[];
  barFeatures112: Float32Array;
  barFirstOcc: Int16Array;
  barSectionId: Int16Array;
  beatFeatures64: Float32Array;
  beatBarIdx: Int16Array;
  beatPhraseId: Int16Array;
  beatFirstOcc: Int16Array;
  beatQuarter: Float32Array;
  scoreFeatures176: Float32Array;
  scoreQuarter: Float32Array;
  noteGroupIdx: Int32Array;
  groupBeatIdx: Int16Array;
  groupBarIdx: Int16Array;
  groupPhraseId: Int16Array;
  x0BeatBo16: Float32Array;
  x0Group: Float32Array;
  x0Note: Float32Array;
  gestureNoteIdx: readonly number[];
  gestureTag32: Float32Array;
}

export interface RawParityOutputV12 {
  tempoCalMu: number;
  tempoCalSigma: number;
  zCanon: Float32Array;
  zEff: Float32Array;
  zArc: Float32Array;
  globalTempoBias: number;
  beatPlanBo16: Float32Array;
  beatCriticScores16: Float32Array;
  yGroupK3_2s: Float32Array;
  yNoteK3_2s: Float32Array;
  yNoteK2_2s: Float32Array;
  yNoteInpaintK3_2s: Float32Array;
  microGestureRaw44: Float32Array;
}

export interface OpuslinV12PredictOptions {
  styleId?: number;
  cfgScale?: number;
  arcMode?: number;
  beatTemp?: number;
  beatBestOf?: number;
  groupTemp?: number;
  noteTemp?: number;
  encLoops?: number;
  steps?: 2 | 4;
  zStyle?: Float32Array;
  zArc?: Float32Array;
  background?: boolean;
  shouldAbort?: () => boolean;
  onPartial?: (
    partial: OpuslinV12RawResult,
    doneWindows: number,
    totalWindows: number,
    readyNotes: number,
  ) => void;
}

export class RubatoCpuEngineV12 {
  readonly cfg: Orv12Config;
  readonly useLegacyNeuralCritic: boolean;
  readonly styleRouter: StylePriorRouterCpuV12;
  readonly tempoCalibrator: TempoCalibratorV3Cpu;
  readonly microGesture: MicroGestureHeadCpuV12;

  private ropeBarCos: Float32Array;
  private ropeBarSin: Float32Array;
  private ropeBeatCos: Float32Array;
  private ropeBeatSin: Float32Array;

  // 1A BarForm
  private bfS0: CpuLinearF32V12;
  private bfS1: CpuLinearF32V12;
  private bfLemb: Float32Array;
  private bfIn0: CpuLinearW8V12;
  private bfInLn: CpuLayerNormV12;
  private bfIn1: CpuLinearW8V12;
  private bfPre: CpuConformerBlockV12[];
  private bfAg: CpuAnchorGateV12;
  private bfCore: CpuConformerBlockV12[];
  private bfCoda: CpuConformerBlockV12[];
  private bfFln: CpuLayerNormV12;
  private bfH0: CpuLinearW8V12;
  private bfH1: CpuLinearF32V12;
  private bfSbias: CpuLinearF32V12;
  private bfTb0: CpuLinearF32V12;
  private bfTb1: CpuLinearF32V12;

  // 1B BeatSpine
  private bsS0: CpuLinearF32V12;
  private bsS1: CpuLinearF32V12;
  private bsLemb: Float32Array;
  private bsBproj: CpuLinearW8V12;
  private bsMproj: CpuLinearW8V12;
  private bsInLn: CpuLayerNormV12;
  private bsInFc: CpuLinearW8V12;
  private bsPre: CpuConformerBlockV12[];
  private bsAg: CpuAnchorGateV12;
  private bsCore: CpuConformerBlockV12[];
  private bsCoda: CpuConformerBlockV12[];
  private bsFln: CpuLayerNormV12;
  private bsH0: CpuLinearW8V12;
  private bsH1: CpuLinearF32V12;
  private bsSbias: CpuLinearF32V12;

  // 1C BeatFlow
  private bflCond: CpuFlowCondNetV12;
  private bflXproj: CpuLinearF32V12;
  private bflCproj: CpuLinearW8V12;
  private bflBlocks: CpuFlowBlockV12[];
  private bflFada: CpuLinearW8V12;
  private bflOut: CpuLinearF32V12;

  // 1D BeatCritic (optional legacy neural critic; skipped by default in favor of CPU `hlCritic.ts`)
  private bcCond: Float32Array | null = null;
  private bcLemb: Float32Array | null = null;
  private bcIn0: CpuLinearW8V12 | null = null;
  private bcInLn: CpuLayerNormV12 | null = null;
  private bcIn1: CpuLinearW8V12 | null = null;
  private bcPre: CpuConformerBlockV12[] = [];
  private bcAg: CpuAnchorGateV12 | null = null;
  private bcCore: CpuConformerBlockV12[] = [];
  private bcCoda: CpuConformerBlockV12[] = [];
  private bcFln: CpuLayerNormV12 | null = null;
  private bcBh0: CpuLinearW8V12 | null = null;
  private bcBh1: CpuLinearF32V12 | null = null;
  private bcPattn: CpuLinearF32V12 | null = null;
  private bcAh0: CpuLinearF32V12 | null = null;
  private bcAh1: CpuLinearF32V12 | null = null;

  // 3A ChordStem
  private stS0: CpuLinearF32V12;
  private stS1: CpuLinearF32V12;
  private stIn0: CpuLinearW8V12;
  private stInLn: CpuLayerNormV12;
  private stIn1: CpuLinearW8V12;
  private stBlk: CpuConformerBlockV12;
  private stLn: CpuLayerNormV12;
  private stPattn: CpuLinearF32V12;
  private stPproj: CpuLinearW8V12;
  private stPln: CpuLayerNormV12;

  // 3B GroupHuginn
  private geS0: CpuLinearF32V12;
  private geS1: CpuLinearF32V12;
  private geLemb: Float32Array;
  private geBin: CpuLinearW8V12;
  private geBloop: CpuLinearW8V12;
  private geBout: CpuLinearW8V12;
  private gePre: CpuConformerBlockV12[];
  private geAg: CpuAnchorGateV12;
  private geCore: CpuConformerBlockV12[];
  private geCoda: CpuConformerBlockV12[];
  private geFln: CpuLayerNormV12;
  private geP0: CpuLinearW8V12;
  private geP1: CpuLinearF32V12;
  private geSbias: CpuLinearF32V12;
  private geAncScale: Float32Array;

  // 4A GroupFlow
  private gfCond: CpuFlowCondNetV12;
  private gfXproj: CpuLinearF32V12;
  private gfCproj: CpuLinearW8V12;
  private gfPproj: CpuLinearW8V12;
  private gfSgNc: CpuLayerNormV12;
  private gfSgNp: CpuLayerNormV12;
  private gfSgDc: CpuLinearW8V12;
  private gfSgDp: CpuLinearW8V12;
  private gfSgUp: CpuLinearW8V12;
  private gfBlocks: CpuFlowBlockV12[];
  private gfFada: CpuLinearW8V12;
  private gfOut: CpuLinearF32V12;

  // 3C NoteRefiner
  private nrS0: CpuLinearF32V12;
  private nrS1: CpuLinearF32V12;
  private nrUproj: CpuLinearW8V12;
  private nrYproj: CpuLinearF32V12;
  private nrInLn: CpuLayerNormV12;
  private nrBlocks: CpuConformerBlockV12[];
  private nrFln: CpuLayerNormV12;
  private nrP0: CpuLinearW8V12;
  private nrP1: CpuLinearF32V12;
  private nrSbias: CpuLinearF32V12;

  // 4B NoteFlow
  private nfCond: CpuFlowCondNetV12;
  private nfXproj: CpuLinearF32V12;
  private nfCproj: CpuLinearW8V12;
  private nfPproj: CpuLinearW8V12;
  private nfBlocks: CpuFlowBlockV12[];
  private nfFada: CpuLinearW8V12;
  private nfOut: CpuLinearF32V12;

  constructor(blob: Uint8Array, options?: { useLegacyNeuralCritic?: boolean }) {
    const { header, dataOffset } = parseOrv12Bundle(blob);
    this.cfg = header.config;
    this.useLegacyNeuralCritic = Boolean(options?.useLegacyNeuralCritic);
    const ld = createOrv12TensorLoader(header, blob, dataOffset);

    this.styleRouter = new StylePriorRouterCpuV12(ld);
    this.tempoCalibrator = new TempoCalibratorV3Cpu(ld, this.cfg.tempo_cal_ensemble);
    this.microGesture = new MicroGestureHeadCpuV12(ld);

    this.ropeBarCos = ld.f32('rope.bar_cos');
    this.ropeBarSin = ld.f32('rope.bar_sin');
    this.ropeBeatCos = ld.f32('rope.beat_cos');
    this.ropeBeatSin = ld.f32('rope.beat_sin');

    // 1A
    this.bfS0 = ld.linF32('bf.s0');
    this.bfS1 = ld.linF32('bf.s1');
    this.bfLemb = ld.f32('bf.lemb');
    this.bfIn0 = ld.linW8('bf.in0');
    this.bfInLn = ld.ln('bf.in_ln');
    this.bfIn1 = ld.linW8('bf.in1');
    this.bfPre = Array.from({ length: this.cfg.bar_pre_layers }, (_, i) =>
      loadConformerBlock(ld, `bf.pre${i}`, true),
    );
    this.bfAg = loadAnchorGate(ld, 'bf.ag');
    this.bfCore = Array.from({ length: this.cfg.bar_core_layers }, (_, i) =>
      loadConformerBlock(ld, `bf.c${i}`, true),
    );
    this.bfCoda = Array.from({ length: this.cfg.bar_coda_layers }, (_, i) =>
      loadConformerBlock(ld, `bf.cod${i}`, true),
    );
    this.bfFln = ld.ln('bf.fln');
    this.bfH0 = ld.linW8('bf.h0');
    this.bfH1 = ld.linF32('bf.h1');
    this.bfSbias = ld.linF32('bf.sbias');
    this.bfTb0 = ld.linF32('bf.tb0');
    this.bfTb1 = ld.linF32('bf.tb1');

    // 1B
    this.bsS0 = ld.linF32('bs.s0');
    this.bsS1 = ld.linF32('bs.s1');
    this.bsLemb = ld.f32('bs.lemb');
    this.bsBproj = ld.linW8('bs.bproj');
    this.bsMproj = ld.linW8('bs.mproj');
    this.bsInLn = ld.ln('bs.in_ln');
    this.bsInFc = ld.linW8('bs.infc');
    this.bsPre = Array.from({ length: this.cfg.beat_pre_layers }, (_, i) =>
      loadConformerBlock(ld, `bs.pre${i}`, true),
    );
    this.bsAg = loadAnchorGate(ld, 'bs.ag');
    this.bsCore = Array.from({ length: this.cfg.beat_core_layers }, (_, i) =>
      loadConformerBlock(ld, `bs.c${i}`, true),
    );
    this.bsCoda = Array.from({ length: this.cfg.beat_coda_layers }, (_, i) =>
      loadConformerBlock(ld, `bs.cod${i}`, true),
    );
    this.bsFln = ld.ln('bs.fln');
    this.bsH0 = ld.linW8('bs.h0');
    this.bsH1 = ld.linF32('bs.h1');
    this.bsSbias = ld.linF32('bs.sbias');

    // 1C
    this.bflCond = loadFlowCondNet(ld, 'bflow');
    this.bflXproj = ld.linF32('bflow.xproj');
    this.bflCproj = ld.linW8('bflow.cproj');
    this.bflBlocks = Array.from({ length: this.cfg.beat_flow_layers }, (_, i) =>
      loadFlowBlock(ld, `bflow.b${i}`, true),
    );
    this.bflFada = ld.linW8('bflow.fada');
    this.bflOut = ld.linF32('bflow.out');

    // 1D (only load legacy BeatCriticV12 tensors when explicitly requested)
    if (this.useLegacyNeuralCritic) {
      this.bcCond = ld.f32('bc.cond');
      this.bcLemb = ld.f32('bc.lemb');
      this.bcIn0 = ld.linW8('bc.in0');
      this.bcInLn = ld.ln('bc.in_ln');
      this.bcIn1 = ld.linW8('bc.in1');
      this.bcPre = Array.from({ length: this.cfg.beat_critic_pre_layers }, (_, i) =>
        loadConformerBlock(ld, `bc.pre${i}`, true),
      );
      this.bcAg = loadAnchorGate(ld, 'bc.ag');
      this.bcCore = Array.from({ length: this.cfg.beat_critic_core_layers }, (_, i) =>
        loadConformerBlock(ld, `bc.c${i}`, true),
      );
      this.bcCoda = Array.from({ length: this.cfg.beat_critic_coda_layers }, (_, i) =>
        loadConformerBlock(ld, `bc.cod${i}`, true),
      );
      this.bcFln = ld.ln('bc.fln');
      this.bcBh0 = ld.linW8('bc.bh0');
      this.bcBh1 = ld.linF32('bc.bh1');
      this.bcPattn = ld.linF32('bc.pattn');
      this.bcAh0 = ld.linF32('bc.ah0');
      this.bcAh1 = ld.linF32('bc.ah1');
    }

    // 3A
    this.stS0 = ld.linF32('stem.s0');
    this.stS1 = ld.linF32('stem.s1');
    this.stIn0 = ld.linW8('stem.in0');
    this.stInLn = ld.ln('stem.in_ln');
    this.stIn1 = ld.linW8('stem.in1');
    this.stBlk = loadConformerBlock(ld, 'stem.b0', true);
    this.stLn = ld.ln('stem.ln');
    this.stPattn = ld.linF32('stem.pattn');
    this.stPproj = ld.linW8('stem.pproj');
    this.stPln = ld.ln('stem.pln');

    // 3B
    this.geS0 = ld.linF32('ge.s0');
    this.geS1 = ld.linF32('ge.s1');
    this.geLemb = ld.f32('ge.lemb');
    this.geBin = ld.linW8('ge.bin');
    this.geBloop = ld.linW8('ge.bloop');
    this.geBout = ld.linW8('ge.bout');
    this.gePre = Array.from({ length: this.cfg.group_pre_layers }, (_, i) =>
      loadConformerBlock(ld, `ge.pre${i}`, true),
    );
    this.geAg = loadAnchorGate(ld, 'ge.ag');
    this.geCore = Array.from({ length: this.cfg.group_core_layers }, (_, i) =>
      loadConformerBlock(ld, `ge.c${i}`, true),
    );
    this.geCoda = Array.from({ length: this.cfg.group_coda_layers }, (_, i) =>
      loadConformerBlock(ld, `ge.cod${i}`, true),
    );
    this.geFln = ld.ln('ge.fln');
    this.geP0 = ld.linW8('ge.p0');
    this.geP1 = ld.linF32('ge.p1');
    this.geSbias = ld.linF32('ge.sbias');
    this.geAncScale = ld.f32('ge.anc_scale');

    // 4A
    this.gfCond = loadFlowCondNet(ld, 'gf');
    this.gfXproj = ld.linF32('gf.xproj');
    this.gfCproj = ld.linW8('gf.cproj');
    this.gfPproj = ld.linW8('gf.pproj');
    this.gfSgNc = ld.ln('gf.sg.nc');
    this.gfSgNp = ld.ln('gf.sg.np');
    this.gfSgDc = ld.linW8('gf.sg.dc');
    this.gfSgDp = ld.linW8('gf.sg.dp');
    this.gfSgUp = ld.linW8('gf.sg.up');
    this.gfBlocks = Array.from({ length: this.cfg.group_flow_layers }, (_, i) =>
      loadFlowBlock(ld, `gf.b${i}`, true),
    );
    this.gfFada = ld.linW8('gf.fada');
    this.gfOut = ld.linF32('gf.out');

    // 3C
    this.nrS0 = ld.linF32('nr.s0');
    this.nrS1 = ld.linF32('nr.s1');
    this.nrUproj = ld.linW8('nr.uproj');
    this.nrYproj = ld.linF32('nr.yproj');
    this.nrInLn = ld.ln('nr.in_ln');
    this.nrBlocks = Array.from({ length: this.cfg.note_refiner_layers }, (_, i) =>
      loadConformerBlock(ld, `nr.b${i}`, true),
    );
    this.nrFln = ld.ln('nr.fln');
    this.nrP0 = ld.linW8('nr.p0');
    this.nrP1 = ld.linF32('nr.p1');
    this.nrSbias = ld.linF32('nr.sbias');

    // 4B
    this.nfCond = loadFlowCondNet(ld, 'nf');
    this.nfXproj = ld.linF32('nf.xproj');
    this.nfCproj = ld.linW8('nf.cproj');
    this.nfPproj = ld.linW8('nf.pproj');
    this.nfBlocks = Array.from({ length: this.cfg.note_flow_layers }, (_, i) =>
      loadFlowBlock(ld, `nf.b${i}`, true),
    );
    this.nfFada = ld.linW8('nf.fada');
    this.nfOut = ld.linF32('nf.out');
  }

  private getBarRope(M: number): { cos: Float32Array; sin: Float32Array } {
    if (M <= this.cfg.max_bars) {
      return { cos: this.ropeBarCos.subarray(0, M * 16), sin: this.ropeBarSin.subarray(0, M * 16) };
    }
    return build1DRoPEV12(M, 32);
  }

  private getBeatRope(T: number): { cos: Float32Array; sin: Float32Array } {
    if (T <= this.cfg.max_beats) {
      return {
        cos: this.ropeBeatCos.subarray(0, T * 16),
        sin: this.ropeBeatSin.subarray(0, T * 16),
      };
    }
    return build1DRoPEV12(T, 32);
  }

  private styleCond(s0: CpuLinearF32V12, s1: CpuLinearF32V12, zIn: Float32Array): Float32Array {
    const h = new Float32Array(s0.n);
    const out = new Float32Array(s1.n);
    cpuMatvecF32V12(s0, zIn, h, true);
    cpuMatvecF32V12(s1, h, out);
    return out;
  }

  runBarForm(
    barFeatures112: Float32Array,
    zStyle: Float32Array,
    zArc: Float32Array,
    barFirstOcc: ArrayLike<number>,
    barSectionId: ArrayLike<number>,
    M: number,
  ): { barCtx: Float32Array; barPlan: Float32Array; globalTempoBias: number } {
    const D = this.cfg.d_bar;
    const { cos, sin } = this.getBarRope(M);
    const attr = packBarGraphAttrV12(barFirstOcc, barSectionId, barFeatures112, M);
    const z40 = new Float32Array(40);
    z40.set(zStyle, 0);
    z40.set(zArc, 32);
    const sCond = this.styleCond(this.bfS0, this.bfS1, z40);

    const t0 = new Float32Array(M * D);
    cpuLinearRowsW8V12(this.bfIn0, barFeatures112, M, t0);
    const t1 = new Float32Array(M * D);
    cpuLayerNormRowsV12(t0, M, D, this.bfInLn, t1, true);
    const h = new Float32Array(M * D);
    cpuLinearRowsW8V12(this.bfIn1, t1, M, h);

    for (const blk of this.bfPre)
      runConformerBlockCpu(
        h,
        M,
        D,
        this.cfg.bar_heads,
        blk,
        sCond,
        false,
        cos,
        sin,
        0,
        'bar3',
        attr,
      );
    const h0 = h.slice();

    const condK = new Float32Array(128);
    for (let k = 0; k < this.cfg.bar_default_loops; k++) {
      if (k > 0) runAnchorGateCpu(h, h0, M, D, this.bfAg, k);
      for (let j = 0; j < 128; j++) condK[j] = sCond[j] + this.bfLemb[k * 128 + j];
      for (const blk of this.bfCore)
        runConformerBlockCpu(
          h,
          M,
          D,
          this.cfg.bar_heads,
          blk,
          condK,
          true,
          cos,
          sin,
          k,
          'bar3',
          attr,
        );
    }
    for (const blk of this.bfCoda)
      runConformerBlockCpu(
        h,
        M,
        D,
        this.cfg.bar_heads,
        blk,
        sCond,
        false,
        cos,
        sin,
        0,
        'bar3',
        attr,
      );

    const barCtx = new Float32Array(M * D);
    cpuLayerNormRowsV12(h, M, D, this.bfFln, barCtx);

    const mHid = new Float32Array(M * (D >> 1));
    cpuLinearRowsW8V12(this.bfH0, barCtx, M, mHid, true);
    const raw = new Float32Array(M * 10);
    cpuLinearRowsF32V12(this.bfH1, mHid, M, raw);
    const sb = new Float32Array(10);
    cpuMatvecF32V12(this.bfSbias, sCond, sb);
    for (let m = 0; m < M; m++) for (let c = 0; c < 10; c++) raw[m * 10 + c] += sb[c];
    const barPlan = macroRawToPlanV12(raw, M);

    const pooled = new Float32Array(D + 128);
    for (let m = 0; m < M; m++) for (let d = 0; d < D; d++) pooled[d] += barCtx[m * D + d];
    for (let d = 0; d < D; d++) pooled[d] /= Math.max(1, M);
    pooled.set(sCond, D);
    const tbH = new Float32Array(128);
    cpuMatvecF32V12(this.bfTb0, pooled, tbH, true);
    const tbOut = new Float32Array(1);
    cpuMatvecF32V12(this.bfTb1, tbH, tbOut);
    const globalTempoBias = this.cfg.global_tempo_bias_max * Math.tanh(tbOut[0]);

    return { barCtx, barPlan, globalTempoBias };
  }

  predictConcertTempoRaw(
    barFeatures112: Float32Array,
    scoreFeatures176: Float32Array,
    barFirstOcc: ArrayLike<number>,
    barSectionId: ArrayLike<number>,
    M: number,
    N: number,
  ): { muLog2: number; sigmaOct: number; predBpm: number } {
    const bfBlind = barFeatures112.slice();
    const blindCols = this.cfg.tempo_cal_blind_bar_cols ?? [18, 20];
    for (let m = 0; m < M; m++) {
      for (const c of blindCols) bfBlind[m * OPUSLIN_V12_BAR_FEATURE_DIM + c] = 0.0;
    }
    const z0 = new Float32Array(32);
    const za0 = new Float32Array(8);
    const { barCtx } = this.runBarForm(bfBlind, z0, za0, barFirstOcc, barSectionId, M);
    const sum64 = extractTempoSummary64V12(scoreFeatures176, bfBlind, N, M);
    return this.tempoCalibrator.forward(barCtx, sum64, M);
  }

  runBeatSpine(
    beatFeatures64: Float32Array,
    beatBarCond: Float32Array,
    zStyle: Float32Array,
    zArc: Float32Array,
    beatAttr: Uint32Array,
    T: number,
  ): { beatCtx: Float32Array; beatPrior: Float32Array } {
    const D = this.cfg.d_beat;
    const { cos, sin } = this.getBeatRope(T);
    const z40 = new Float32Array(40);
    z40.set(zStyle, 0);
    z40.set(zArc, 32);
    const sCond = this.styleCond(this.bsS0, this.bsS1, z40);

    const tA = new Float32Array(T * D);
    const tB = new Float32Array(T * D);
    cpuLinearRowsW8V12(this.bsBproj, beatFeatures64, T, tA);
    cpuLinearRowsW8V12(this.bsMproj, beatBarCond, T, tB);
    for (let i = 0; i < T * D; i++) tA[i] += tB[i];
    cpuLayerNormRowsV12(tA, T, D, this.bsInLn, tB, true);
    const h = new Float32Array(T * D);
    cpuLinearRowsW8V12(this.bsInFc, tB, T, h);

    for (const blk of this.bsPre)
      runConformerBlockCpu(
        h,
        T,
        D,
        this.cfg.beat_heads,
        blk,
        sCond,
        false,
        cos,
        sin,
        0,
        'beat4',
        beatAttr,
      );
    const h0 = h.slice();

    const condK = new Float32Array(128);
    for (let k = 0; k < this.cfg.beat_default_loops; k++) {
      if (k > 0) runAnchorGateCpu(h, h0, T, D, this.bsAg, k);
      for (let j = 0; j < 128; j++) condK[j] = sCond[j] + this.bsLemb[k * 128 + j];
      for (const blk of this.bsCore)
        runConformerBlockCpu(
          h,
          T,
          D,
          this.cfg.beat_heads,
          blk,
          condK,
          true,
          cos,
          sin,
          k,
          'beat4',
          beatAttr,
        );
    }
    for (const blk of this.bsCoda)
      runConformerBlockCpu(
        h,
        T,
        D,
        this.cfg.beat_heads,
        blk,
        sCond,
        false,
        cos,
        sin,
        0,
        'beat4',
        beatAttr,
      );

    const beatCtx = new Float32Array(T * D);
    cpuLayerNormRowsV12(h, T, D, this.bsFln, beatCtx);
    const bh = new Float32Array(T * (D >> 1));
    cpuLinearRowsW8V12(this.bsH0, beatCtx, T, bh, true);
    const raw = new Float32Array(T * 12);
    cpuLinearRowsF32V12(this.bsH1, bh, T, raw);
    const sb = new Float32Array(12);
    cpuMatvecF32V12(this.bsSbias, sCond, sb);
    for (let t = 0; t < T; t++) for (let c = 0; c < 12; c++) raw[t * 12 + c] += sb[c];
    return { beatCtx, beatPrior: beatRawToPlanV12(raw, T) };
  }

  runBeatFlowStep(
    xT: Float32Array,
    tVal: number,
    dtVal: number,
    bfCtx: Float32Array,
    zStyle: Float32Array,
    zArc: Float32Array,
    cfgScale: number,
    beatAttr: Uint32Array,
    T: number,
  ): Float32Array {
    const D = this.cfg.d_beat_flow;
    const { cos, sin } = this.getBeatRope(T);
    const z40 = new Float32Array(40);
    z40.set(zStyle, 0);
    z40.set(zArc, 32);
    const condSilu = computeFlowCondSiluCpu(this.bflCond, tVal, dtVal, z40, cfgScale);

    const h = new Float32Array(T * D);
    cpuLinearRowsF32V12(this.bflXproj, xT, T, h);
    for (let i = 0; i < T * D; i++) h[i] += bfCtx[i];

    for (const blk of this.bflBlocks) {
      runFlowBlockCpu(
        h,
        T,
        D,
        this.cfg.beat_flow_heads,
        blk,
        condSilu,
        cos,
        sin,
        'beat4',
        beatAttr,
      );
    }
    const fada = new Float32Array(2 * D);
    cpuMatvecW8V12(this.bflFada, condSilu, fada);
    const hNorm = new Float32Array(T * D);
    cpuLayerNormRowsV12(h, T, D, null, hNorm, false, fada.subarray(0, D), fada.subarray(D, 2 * D));
    const v = new Float32Array(T * 12);
    cpuLinearRowsF32V12(this.bflOut, hNorm, T, v);
    return v;
  }

  runBeatCritic(
    beatFeatures64: Float32Array,
    beatPlan12: Float32Array,
    beatFirstOcc: ArrayLike<number>,
    beatAttr: Uint32Array,
    T: number,
  ): number {
    if (
      !this.bcCond ||
      !this.bcLemb ||
      !this.bcIn0 ||
      !this.bcInLn ||
      !this.bcIn1 ||
      !this.bcAg ||
      !this.bcFln ||
      !this.bcBh0 ||
      !this.bcBh1 ||
      !this.bcPattn ||
      !this.bcAh0 ||
      !this.bcAh1
    ) {
      throw new Error(
        'Legacy neural BeatCriticV12 weights not loaded; pass { useLegacyNeuralCritic: true }',
      );
    }
    const D = this.cfg.d_beat_critic;
    const { cos, sin } = this.getBeatRope(T);
    const xIn = buildBeatCriticInputV12(beatFeatures64, beatPlan12, beatFirstOcc, T);

    const t0 = new Float32Array(T * D);
    cpuLinearRowsW8V12(this.bcIn0, xIn, T, t0);
    const t1 = new Float32Array(T * D);
    cpuLayerNormRowsV12(t0, T, D, this.bcInLn, t1, true);
    const h = new Float32Array(T * D);
    cpuLinearRowsW8V12(this.bcIn1, t1, T, h);

    for (const blk of this.bcPre)
      runConformerBlockCpu(
        h,
        T,
        D,
        this.cfg.beat_critic_heads,
        blk,
        this.bcCond,
        false,
        cos,
        sin,
        0,
        'beat4',
        beatAttr,
      );
    const h0 = h.slice();
    const condK = new Float32Array(64);
    for (let k = 0; k < this.cfg.beat_critic_default_loops; k++) {
      if (k > 0) runAnchorGateCpu(h, h0, T, D, this.bcAg, k);
      for (let j = 0; j < 64; j++) condK[j] = this.bcCond[j] + this.bcLemb[k * 64 + j];
      for (const blk of this.bcCore)
        runConformerBlockCpu(
          h,
          T,
          D,
          this.cfg.beat_critic_heads,
          blk,
          condK,
          true,
          cos,
          sin,
          k,
          'beat4',
          beatAttr,
        );
    }
    for (const blk of this.bcCoda)
      runConformerBlockCpu(
        h,
        T,
        D,
        this.cfg.beat_critic_heads,
        blk,
        this.bcCond,
        false,
        cos,
        sin,
        0,
        'beat4',
        beatAttr,
      );

    const hf = new Float32Array(T * D);
    cpuLayerNormRowsV12(h, T, D, this.bcFln, hf);

    const bh = new Float32Array(T * 64);
    cpuLinearRowsW8V12(this.bcBh0, hf, T, bh, true);
    const btTok = new Float32Array(T);
    cpuLinearRowsF32V12(this.bcBh1, bh, T, btTok);
    let btScore = 0;
    for (let t = 0; t < T; t++) btScore += btTok[t];
    btScore /= Math.max(1, T);

    const pLogits = new Float32Array(T);
    cpuLinearRowsF32V12(this.bcPattn, hf, T, pLogits);
    let maxL = -Infinity;
    for (let t = 0; t < T; t++) if (pLogits[t] > maxL) maxL = pLogits[t];
    const pw = new Float32Array(T);
    let sumW = 0;
    for (let t = 0; t < T; t++) {
      const e = Math.exp(pLogits[t] - maxL);
      pw[t] = e;
      sumW += e;
    }
    const invW = 1.0 / Math.max(1e-12, sumW);
    const pool = new Float32Array(D * 2);
    for (let t = 0; t < T; t++) {
      const wt = pw[t] * invW;
      const off = t * D;
      for (let d = 0; d < D; d++) {
        const v = hf[off + d];
        pool[d] += wt * v;
        pool[D + d] += v;
      }
    }
    const invT = 1.0 / Math.max(1, T);
    for (let d = 0; d < D; d++) pool[D + d] *= invT;

    const ah = new Float32Array(64);
    cpuMatvecF32V12(this.bcAh0, pool, ah, true);
    const arcOut = new Float32Array(1);
    cpuMatvecF32V12(this.bcAh1, ah, arcOut);
    return 0.4 * btScore + 0.6 * arcOut[0];
  }

  runChordStem(
    features176: Float32Array,
    nCos: Float32Array,
    nSin: Float32Array,
    localAttr: Uint32Array,
    noteGroupIdx: ArrayLike<number>,
    zStyle: Float32Array,
    N: number,
    G: number,
  ): { hStem: Float32Array; hGrpIn: Float32Array } {
    const D = this.cfg.d_stem; // 192
    const DG = this.cfg.d_group; // 384
    const sCond = this.styleCond(this.stS0, this.stS1, zStyle);

    const t0 = new Float32Array(N * D);
    cpuLinearRowsW8V12(this.stIn0, features176, N, t0);
    const t1 = new Float32Array(N * D);
    cpuLayerNormRowsV12(t0, N, D, this.stInLn, t1, true);
    const h = new Float32Array(N * D);
    cpuLinearRowsW8V12(this.stIn1, t1, N, h);

    runConformerBlockCpu(
      h,
      N,
      D,
      this.cfg.stem_heads,
      this.stBlk,
      sCond,
      false,
      nCos,
      nSin,
      0,
      'local2',
      localAttr,
    );
    const hStem = new Float32Array(N * D);
    cpuLayerNormRowsV12(h, N, D, this.stLn, hStem);

    // O(N) Chord-Span Attn + Max + Mean Pool -> [G, 576]
    const logits = new Float32Array(N);
    cpuLinearRowsF32V12(this.stPattn, hStem, N, logits);
    const gLmax = new Float32Array(G).fill(-1e4);
    const gCnt = new Float32Array(G);
    for (let i = 0; i < N; i++) {
      const g = clamp(Number(noteGroupIdx[i]), 0, Math.max(0, G - 1));
      const lv = clamp(logits[i], -12.0, 12.0);
      logits[i] = lv;
      if (lv > gLmax[g]) gLmax[g] = lv;
      gCnt[g] += 1.0;
    }
    const wExp = new Float32Array(N);
    const gWsum = new Float32Array(G);
    for (let i = 0; i < N; i++) {
      const g = clamp(Number(noteGroupIdx[i]), 0, Math.max(0, G - 1));
      const we = Math.exp(clamp(logits[i] - gLmax[g], -20.0, 0.0));
      wExp[i] = we;
      gWsum[g] += we;
    }

    const cat576 = new Float32Array(G * 3 * D);
    for (let g = 0; g < G; g++) {
      const mOff = g * 3 * D + D;
      for (let d = 0; d < D; d++) cat576[mOff + d] = -1e4;
    }
    for (let i = 0; i < N; i++) {
      const g = clamp(Number(noteGroupIdx[i]), 0, Math.max(0, G - 1));
      const wn = wExp[i] / Math.max(1e-6, gWsum[g]);
      const src = i * D;
      const dst = g * 3 * D;
      for (let d = 0; d < D; d++) {
        const v = hStem[src + d];
        cat576[dst + d] += wn * v;
        if (v > cat576[dst + D + d]) cat576[dst + D + d] = v;
        cat576[dst + 2 * D + d] += v;
      }
    }
    for (let g = 0; g < G; g++) {
      const dst = g * 3 * D;
      const has = gCnt[g] > 0.5;
      const inv = 1.0 / Math.max(1.0, gCnt[g]);
      for (let d = 0; d < D; d++) {
        if (!has) cat576[dst + D + d] = 0.0;
        cat576[dst + 2 * D + d] *= inv;
      }
    }

    const pProjOut = new Float32Array(G * DG);
    cpuLinearRowsW8V12(this.stPproj, cat576, G, pProjOut);
    const hGrpIn = new Float32Array(G * DG);
    cpuLayerNormRowsV12(pProjOut, G, DG, this.stPln, hGrpIn);
    return { hStem, hGrpIn };
  }

  runGroupEncoder(
    hGrpIn: Float32Array,
    gbCond: Float32Array,
    anchor12: Float32Array,
    zStyle: Float32Array,
    zArc: Float32Array,
    gCos: Float32Array,
    gSin: Float32Array,
    gAttr: Uint32Array,
    G: number,
    encLoops: number,
  ): { hGrp: Float32Array; muGrp: Float32Array } {
    const D = this.cfg.d_group; // 384
    const z40 = new Float32Array(40);
    z40.set(zStyle, 0);
    z40.set(zArc, 32);
    const sCond = this.styleCond(this.geS0, this.geS1, z40);

    const bIn = new Float32Array(G * D);
    cpuLinearRowsW8V12(this.geBin, gbCond, G, bIn);
    const x = new Float32Array(G * D);
    for (let i = 0; i < G * D; i++) x[i] = hGrpIn[i] + bIn[i];

    for (const blk of this.gePre)
      runConformerBlockCpu(
        x,
        G,
        D,
        this.cfg.group_heads,
        blk,
        sCond,
        false,
        gCos,
        gSin,
        0,
        'group8',
        gAttr,
      );
    const h0 = x.slice();

    const loopInj = new Float32Array(G * D);
    const outInj = new Float32Array(G * D);
    cpuLinearRowsW8V12(this.geBloop, gbCond, G, loopInj);
    cpuLinearRowsW8V12(this.geBout, gbCond, G, outInj);

    const kSteps = clamp(Math.round(encLoops), 1, this.cfg.group_max_loops);
    const condK = new Float32Array(192);
    for (let k = 0; k < kSteps; k++) {
      if (k > 0) runAnchorGateCpu(x, h0, G, D, this.geAg, k, loopInj);
      for (let j = 0; j < 192; j++) condK[j] = sCond[j] + this.geLemb[k * 192 + j];
      for (const blk of this.geCore)
        runConformerBlockCpu(
          x,
          G,
          D,
          this.cfg.group_heads,
          blk,
          condK,
          true,
          gCos,
          gSin,
          k,
          'group8',
          gAttr,
        );
    }
    for (const blk of this.geCoda)
      runConformerBlockCpu(
        x,
        G,
        D,
        this.cfg.group_heads,
        blk,
        sCond,
        false,
        gCos,
        gSin,
        0,
        'group8',
        gAttr,
      );

    for (let i = 0; i < G * D; i++) x[i] += outInj[i];
    const hGrp = new Float32Array(G * D);
    cpuLayerNormRowsV12(x, G, D, this.geFln, hGrp);

    const ph = new Float32Array(G * (D >> 1));
    cpuLinearRowsW8V12(this.geP0, hGrp, G, ph, true);
    const raw = new Float32Array(G * 12);
    cpuLinearRowsF32V12(this.geP1, ph, G, raw);
    const sb = new Float32Array(12);
    cpuMatvecF32V12(this.geSbias, sCond, sb);

    const muGrp = new Float32Array(G * 12);
    const aS = this.geAncScale;
    const dSc = [1.8, 0.85, 2.2, 5.0, 1.6, 0.75, 0.85, 0.6, 0.6, 2.5, 0.75, 0.85];
    const dIn = [0.5, 0.6, 0.5, 0.4, 0.5, 0.6, 0.6, 0.6, 0.6, 0.5, 0.6, 0.6];
    for (let g = 0; g < G; g++) {
      const o = g * 12;
      for (let c = 0; c < 12; c++) {
        const delta = dSc[c] * Math.tanh((raw[o + c] + sb[c]) * dIn[c]);
        muGrp[o + c] = clampPerfChV12(c, anchor12[o + c] + aS[c] * delta);
      }
    }
    return { hGrp, muGrp };
  }

  runGroupFlowStep(
    xT: Float32Array,
    tVal: number,
    dtVal: number,
    gfCtx: Float32Array,
    zStyle: Float32Array,
    zArc: Float32Array,
    cfgScale: number,
    gCos: Float32Array,
    gSin: Float32Array,
    gAttr: Uint32Array,
    G: number,
    hPrev: Float32Array | null,
    prefixR: Float32Array | null,
    inpaintMask: Float32Array | null,
  ): { v: Float32Array; hNorm: Float32Array } {
    const D = this.cfg.d_group_flow; // 384
    const z40 = new Float32Array(40);
    z40.set(zStyle, 0);
    z40.set(zArc, 32);
    const condSilu = computeFlowCondSiluCpu(this.gfCond, tVal, dtVal, z40, cfgScale);

    const xIn = xT.slice();
    let prefCtx: Float32Array | null = null;
    if (prefixR && inpaintMask) {
      const pFeat = new Float32Array(G * 13);
      for (let g = 0; g < G; g++) {
        const im = inpaintMask[g];
        if (im > 0.5) {
          for (let c = 0; c < 12; c++) {
            const pr = prefixR[g * 12 + c];
            xIn[g * 12 + c] = pr;
            pFeat[g * 13 + c] = pr * im;
          }
          pFeat[g * 13 + 12] = im;
        }
      }
      prefCtx = new Float32Array(G * D);
      cpuLinearRowsW8V12(this.gfPproj, pFeat, G, prefCtx);
    }

    const h = new Float32Array(G * D);
    cpuLinearRowsF32V12(this.gfXproj, xIn, G, h);
    for (let g = 0; g < G; g++) {
      const im = inpaintMask ? inpaintMask[g] : 0;
      const o = g * D;
      for (let d = 0; d < D; d++) {
        h[o + d] += gfCtx[o + d] + (prefCtx && im > 0.5 ? prefCtx[o + d] * im : 0);
      }
    }

    if (hPrev) {
      const R = this.cfg.group_flow_gate_rank;
      const nc = new Float32Array(G * D);
      const np = new Float32Array(G * D);
      cpuLayerNormRowsV12(h, G, D, this.gfSgNc, nc);
      cpuLayerNormRowsV12(hPrev, G, D, this.gfSgNp, np);
      const dc = new Float32Array(G * R);
      const dp = new Float32Array(G * R);
      cpuLinearRowsW8V12(this.gfSgDc, nc, G, dc);
      cpuLinearRowsW8V12(this.gfSgDp, np, G, dp);
      const u = new Float32Array(G * R);
      for (let i = 0; i < G * R; i++) u[i] = silu(dc[i] + dp[i]);
      const gLogit = new Float32Array(G * D);
      cpuLinearRowsW8V12(this.gfSgUp, u, G, gLogit);
      for (let i = 0; i < G * D; i++) h[i] += sigmoid(gLogit[i]) * hPrev[i];
    }

    for (const blk of this.gfBlocks) {
      runFlowBlockCpu(
        h,
        G,
        D,
        this.cfg.group_flow_heads,
        blk,
        condSilu,
        gCos,
        gSin,
        'group8',
        gAttr,
      );
    }
    const fada = new Float32Array(2 * D);
    cpuMatvecW8V12(this.gfFada, condSilu, fada);
    const hNorm = new Float32Array(G * D);
    cpuLayerNormRowsV12(h, G, D, null, hNorm, false, fada.subarray(0, D), fada.subarray(D, 2 * D));
    const v = new Float32Array(G * 12);
    cpuLinearRowsF32V12(this.gfOut, hNorm, G, v);
    return { v, hNorm };
  }

  runNoteRefiner(
    hStem: Float32Array,
    hGrp: Float32Array,
    yGrp: Float32Array,
    noteGroupIdx: ArrayLike<number>,
    nCos: Float32Array,
    nSin: Float32Array,
    localAttr: Uint32Array,
    zStyle: Float32Array,
    N: number,
    G: number,
  ): { hNote: Float32Array; muDelta5: Float32Array } {
    const D = this.cfg.d_note_refiner; // 192
    const gU = new Float32Array(G * D);
    const gY = new Float32Array(G * D);
    cpuLinearRowsW8V12(this.nrUproj, hGrp, G, gU);
    cpuLinearRowsF32V12(this.nrYproj, yGrp, G, gY);
    for (let i = 0; i < G * D; i++) gU[i] += gY[i];

    const hIn = new Float32Array(N * D);
    const lastG = Math.max(0, G - 1);
    for (let i = 0; i < N; i++) {
      const gi = clamp(Number(noteGroupIdx[i]), 0, lastG);
      const sOff = i * D;
      const gOff = gi * D;
      for (let d = 0; d < D; d++) hIn[sOff + d] = hStem[sOff + d] + gU[gOff + d];
    }
    const h = new Float32Array(N * D);
    cpuLayerNormRowsV12(hIn, N, D, this.nrInLn, h, true);

    const sCond = this.styleCond(this.nrS0, this.nrS1, zStyle);
    for (const blk of this.nrBlocks) {
      runConformerBlockCpu(
        h,
        N,
        D,
        this.cfg.note_refiner_heads,
        blk,
        sCond,
        false,
        nCos,
        nSin,
        0,
        'local2',
        localAttr,
      );
    }
    const hNote = new Float32Array(N * D);
    cpuLayerNormRowsV12(h, N, D, this.nrFln, hNote);

    const ph = new Float32Array(N * (D >> 1));
    cpuLinearRowsW8V12(this.nrP0, hNote, N, ph, true);
    const raw = new Float32Array(N * 5);
    cpuLinearRowsF32V12(this.nrP1, ph, N, raw);
    const sb = new Float32Array(5);
    cpuMatvecF32V12(this.nrSbias, sCond, sb);

    const muDelta5 = new Float32Array(N * 5);
    const sc = [2.2, 2.5, 6.0, 1.8, 2.5];
    const ins = [0.5, 0.5, 0.4, 0.5, 0.5];
    for (let i = 0; i < N; i++) {
      const o = i * 5;
      for (let c = 0; c < 5; c++) {
        muDelta5[o + c] = clampNoteDelta5ChV12(c, sc[c] * Math.tanh((raw[o + c] + sb[c]) * ins[c]));
      }
    }
    return { hNote, muDelta5 };
  }

  runNoteFlowStep(
    xT: Float32Array,
    tVal: number,
    dtVal: number,
    nfCtx: Float32Array,
    zStyle: Float32Array,
    cfgScale: number,
    nCos: Float32Array,
    nSin: Float32Array,
    localAttr: Uint32Array,
    N: number,
    prefixR: Float32Array | null,
    inpaintMask: Float32Array | null,
  ): Float32Array {
    const D = this.cfg.d_note_flow; // 192
    const condSilu = computeFlowCondSiluCpu(this.nfCond, tVal, dtVal, zStyle, cfgScale);

    const xIn = xT.slice();
    let prefCtx: Float32Array | null = null;
    if (prefixR && inpaintMask) {
      const pFeat = new Float32Array(N * 6);
      for (let i = 0; i < N; i++) {
        const im = inpaintMask[i];
        if (im > 0.5) {
          for (let c = 0; c < 5; c++) {
            const pr = prefixR[i * 5 + c];
            xIn[i * 5 + c] = pr;
            pFeat[i * 6 + c] = pr * im;
          }
          pFeat[i * 6 + 5] = im;
        }
      }
      prefCtx = new Float32Array(N * D);
      cpuLinearRowsW8V12(this.nfPproj, pFeat, N, prefCtx);
    }

    const h = new Float32Array(N * D);
    cpuLinearRowsF32V12(this.nfXproj, xIn, N, h);
    for (let i = 0; i < N; i++) {
      const im = inpaintMask ? inpaintMask[i] : 0;
      const o = i * D;
      for (let d = 0; d < D; d++) {
        h[o + d] += nfCtx[o + d] + (prefCtx && im > 0.5 ? prefCtx[o + d] * im : 0);
      }
    }

    for (const blk of this.nfBlocks) {
      runFlowBlockCpu(
        h,
        N,
        D,
        this.cfg.note_flow_heads,
        blk,
        condSilu,
        nCos,
        nSin,
        'local2',
        localAttr,
      );
    }
    const fada = new Float32Array(2 * D);
    cpuMatvecW8V12(this.nfFada, condSilu, fada);
    const hNorm = new Float32Array(N * D);
    cpuLayerNormRowsV12(h, N, D, null, hNorm, false, fada.subarray(0, D), fada.subarray(D, 2 * D));
    const v = new Float32Array(N * 5);
    cpuLinearRowsF32V12(this.nfOut, hNorm, N, v);
    return v;
  }

  sampleBeatSpineRaw(params: {
    barFeatures112: Float32Array;
    barFirstOcc: ArrayLike<number>;
    barSectionId: ArrayLike<number>;
    beatFeatures64: Float32Array;
    beatBarIdx: ArrayLike<number>;
    beatPhraseId: ArrayLike<number>;
    beatFirstOcc: ArrayLike<number>;
    M: number;
    T: number;
    styleId: number;
    cfgScale: number;
    distilled: boolean;
    beatTs: readonly number[];
    nCandidates: number;
    x0BeatBo: Float32Array;
    arcModeIdx?: number;
    zStyleOverride?: Float32Array;
    zArcOverride?: Float32Array;
  }) {
    const {
      barFeatures112,
      barFirstOcc,
      barSectionId,
      beatFeatures64,
      beatBarIdx,
      beatPhraseId,
      beatFirstOcc,
      M,
      T,
      styleId,
      cfgScale,
      distilled,
      beatTs,
      nCandidates,
      x0BeatBo,
      arcModeIdx = -1,
      zStyleOverride,
      zArcOverride,
    } = params;
    const zZero = new Float32Array(32);
    const zaZero = new Float32Array(8);
    const barU = this.runBarForm(barFeatures112, zZero, zaZero, barFirstOcc, barSectionId, M);
    const routerOut = this.styleRouter.forward(barU.barCtx, barFeatures112, M);
    const zCanon = routerOut.zCanon;
    const zEff = this.styleRouter.resolveStyle(styleId, zCanon, zStyleOverride);
    const zArc = this.styleRouter.resolveArc(routerOut, arcModeIdx, zArcOverride);
    const barC = this.runBarForm(barFeatures112, zEff, zArc, barFirstOcc, barSectionId, M);
    const globalTempoBias = barC.globalTempoBias - barU.globalTempoBias;

    const beatAttr = packBeatGraphAttrV12(
      beatBarIdx,
      beatPhraseId,
      beatFirstOcc,
      beatFeatures64,
      T,
    );
    const bbCondC = gatherBeatBarCondV12(barC.barCtx, barC.barPlan, beatBarIdx, barFirstOcc, T, M);
    const beatC = this.runBeatSpine(beatFeatures64, bbCondC, zEff, zArc, beatAttr, T);
    const bfCtxC = new Float32Array(T * this.cfg.d_beat_flow);
    cpuLinearRowsW8V12(this.bflCproj, beatC.beatCtx, T, bfCtxC);

    let sumAbsZ = 0;
    for (let i = 0; i < 32; i++) sumAbsZ += Math.abs(zEff[i]);
    const useCfg = Math.abs(cfgScale - 1.0) > 1e-4 && sumAbsZ > 1e-4;

    let beatCtxU = beatC.beatCtx;
    let bfCtxU: Float32Array | null = null;
    let muB = beatC.beatPrior;
    if (useCfg) {
      const bbCondU = gatherBeatBarCondV12(
        barU.barCtx,
        barU.barPlan,
        beatBarIdx,
        barFirstOcc,
        T,
        M,
      );
      const beatU = this.runBeatSpine(beatFeatures64, bbCondU, zZero, zaZero, beatAttr, T);
      beatCtxU = beatU.beatCtx;
      const priorCfg = Math.min(1.0 + 0.55 * (cfgScale - 1.0), 1.45);
      muB = new Float32Array(T * 12);
      for (let i = 0; i < T * 12; i++) {
        muB[i] = clampBeatChV12(
          i % 12,
          beatU.beatPrior[i] + priorCfg * (beatC.beatPrior[i] - beatU.beatPrior[i]),
        );
      }
      if (!distilled) {
        bfCtxU = new Float32Array(T * this.cfg.d_beat_flow);
        cpuLinearRowsW8V12(this.bflCproj, beatU.beatCtx, T, bfCtxU);
      }
    }

    const K = Math.max(1, nCandidates);
    const bScale = this.cfg.beat_residual_scale;
    const criticScores = new Float32Array(K);
    const candPlans: Float32Array<ArrayBuffer>[] = [];
    let bestIdx = 0;
    let bestScore = -Infinity;
    let bestPlan: Float32Array<ArrayBuffer> = new Float32Array(T * 12);

    for (let c = 0; c < K; c++) {
      const xb = x0BeatBo.slice(c * T * 12, (c + 1) * T * 12);
      for (let s = 0; s < beatTs.length - 1; s++) {
        const tCur = beatTs[s];
        const dt = beatTs[s + 1] - tCur;
        let v: Float32Array;
        if (distilled || !useCfg) {
          v = this.runBeatFlowStep(
            xb,
            tCur,
            distilled ? dt : 0.0,
            bfCtxC,
            zEff,
            zArc,
            distilled ? cfgScale : 1.0,
            beatAttr,
            T,
          );
        } else {
          const vc = this.runBeatFlowStep(xb, tCur, 0.0, bfCtxC, zEff, zArc, 1.0, beatAttr, T);
          const vu = this.runBeatFlowStep(xb, tCur, 0.0, bfCtxU!, zZero, zaZero, 1.0, beatAttr, T);
          v = new Float32Array(T * 12);
          for (let i = 0; i < v.length; i++) v[i] = vu[i] + cfgScale * (vc[i] - vu[i]);
        }
        for (let i = 0; i < xb.length; i++) xb[i] += dt * v[i];
      }
      const candPlan = new Float32Array(T * 12);
      for (let i = 0; i < T * 12; i++) {
        const ch = i % 12;
        candPlan[i] = clampBeatChV12(ch, muB[i] + xb[i] / bScale[ch]);
      }
      candPlans.push(candPlan);
      if (K > 1 && this.useLegacyNeuralCritic) {
        const sc = this.runBeatCritic(beatFeatures64, candPlan, beatFirstOcc, beatAttr, T);
        criticScores[c] = sc;
        if (sc > bestScore) {
          bestScore = sc;
          bestIdx = c;
          bestPlan = candPlan;
        }
      }
    }

    if (K === 1) {
      bestPlan = candPlans[0];
    } else if (!this.useLegacyNeuralCritic) {
      const bfBarSlice = barFeatures112.subarray(0, M * OPUSLIN_V12_BAR_FEATURE_DIM);
      const hlRes = scoreCandidatesHlCritic(candPlans, beatFeatures64, beatBarIdx, bfBarSlice, {
        numCandidates: K,
        numBeats: T,
      });
      criticScores.set(hlRes.scores);
      bestIdx = hlRes.bestIdx >= 0 ? hlRes.bestIdx : 0;
      bestPlan = candPlans[bestIdx];
    }

    return {
      barCtx: barC.barCtx,
      barPlan: barC.barPlan,
      beatCtx: beatC.beatCtx,
      beatCtxUncond: beatCtxU,
      beatPlan: bestPlan,
      criticScores,
      bestIdx,
      zCanon,
      zEff,
      zArc,
      globalTempoBias,
    };
  }

  sampleWindowRaw(params: {
    features176: Float32Array;
    scoreQuarter: Float32Array;
    noteGroupIdx: ArrayLike<number>;
    groupBeatIdx: ArrayLike<number>;
    groupBarIdx: ArrayLike<number>;
    groupPhraseId: ArrayLike<number>;
    beatCtx: Float32Array;
    beatCtxUncond: Float32Array;
    beatPlan: Float32Array;
    beatQuarter: Float32Array;
    zEff: Float32Array;
    zArc: Float32Array;
    N: number;
    G: number;
    T: number;
    cfgScale: number;
    distilled: boolean;
    encLoops: number;
    groupTs: readonly number[];
    noteTs: readonly number[];
    x0Group: Float32Array;
    x0Note: Float32Array;
    prefixGroupPred12?: Float32Array | null;
    inpaintGroupMask?: Float32Array | null;
    prefixNotePred12?: Float32Array | null;
    inpaintNoteMask?: Float32Array | null;
  }) {
    const {
      features176,
      scoreQuarter,
      noteGroupIdx,
      groupBeatIdx,
      groupBarIdx,
      groupPhraseId,
      beatCtx,
      beatCtxUncond,
      beatPlan,
      beatQuarter,
      zEff,
      zArc,
      N,
      G,
      T,
      cfgScale,
      distilled,
      encLoops,
      groupTs,
      noteTs,
      x0Group,
      x0Note,
      prefixGroupPred12 = null,
      inpaintGroupMask = null,
      prefixNotePred12 = null,
      inpaintNoteMask = null,
    } = params;

    const { groupQuarter, groupTopPitch, groupFlags } = computeGroupMetaFromNotesV12(
      features176,
      scoreQuarter,
      noteGroupIdx,
      N,
      G,
    );
    const { cos: gCos, sin: gSin } = buildDualBand2DRoPEV12(groupQuarter, groupTopPitch, G);
    const gAttr = packGroupGraphAttrV12(groupBeatIdx, groupBarIdx, groupPhraseId, groupFlags, G);

    const notePitch0 = new Float32Array(N);
    for (let i = 0; i < N; i++) notePitch0[i] = features176[i * OPUSLIN_V12_FEATURE_DIM];
    const { cos: nCos, sin: nSin } = buildDualBand2DRoPEV12(scoreQuarter, notePitch0, N);
    const localAttr = packLocalNoteAttrV12(noteGroupIdx, features176, N);

    const gbCondC = gatherGroupBeatCondV12(
      beatCtx,
      beatPlan,
      groupBeatIdx,
      groupQuarter,
      beatQuarter,
      G,
      T,
    );
    const anchor12 = beatPlanToGroupAnchor12V12(
      beatPlan,
      groupBeatIdx,
      groupQuarter,
      beatQuarter,
      G,
      T,
    );

    // 3A + 3B Conditional
    const stemC = this.runChordStem(features176, nCos, nSin, localAttr, noteGroupIdx, zEff, N, G);
    const grpC = this.runGroupEncoder(
      stemC.hGrpIn,
      gbCondC,
      anchor12,
      zEff,
      zArc,
      gCos,
      gSin,
      gAttr,
      G,
      encLoops,
    );
    const gfCtxC = new Float32Array(G * this.cfg.d_group_flow);
    cpuLinearRowsW8V12(this.gfCproj, grpC.hGrp, G, gfCtxC);

    let sumAbsZ = 0;
    for (let i = 0; i < 32; i++) sumAbsZ += Math.abs(zEff[i]);
    const useCfg = Math.abs(cfgScale - 1.0) > 1e-4 && sumAbsZ > 1e-4;
    const zZero = new Float32Array(32);
    const zaZero = new Float32Array(8);

    let stemU: { hStem: Float32Array; hGrpIn: Float32Array } | null = null;
    let grpU: { hGrp: Float32Array; muGrp: Float32Array } | null = null;
    let gfCtxU: Float32Array | null = null;
    let muGrp = grpC.muGrp;
    if (useCfg) {
      const gbCondU = gatherGroupBeatCondV12(
        beatCtxUncond,
        beatPlan,
        groupBeatIdx,
        groupQuarter,
        beatQuarter,
        G,
        T,
      );
      stemU = this.runChordStem(features176, nCos, nSin, localAttr, noteGroupIdx, zZero, N, G);
      grpU = this.runGroupEncoder(
        stemU.hGrpIn,
        gbCondU,
        anchor12,
        zZero,
        zaZero,
        gCos,
        gSin,
        gAttr,
        G,
        encLoops,
      );
      const pCfg = Math.min(1.0 + 0.55 * (cfgScale - 1.0), 1.45);
      muGrp = new Float32Array(G * 12);
      for (let i = 0; i < G * 12; i++) {
        muGrp[i] = clampPerfChV12(i % 12, grpU.muGrp[i] + pCfg * (grpC.muGrp[i] - grpU.muGrp[i]));
      }
      if (!distilled) {
        gfCtxU = new Float32Array(G * this.cfg.d_group_flow);
        cpuLinearRowsW8V12(this.gfCproj, grpU.hGrp, G, gfCtxU);
      }
    }

    // 4A GroupFlow (256-group Prefix-Inpainting!)
    const gScale = this.cfg.group_residual_scale;
    let gPrefR: Float32Array | null = null;
    if (prefixGroupPred12 && inpaintGroupMask) {
      gPrefR = new Float32Array(G * 12);
      for (let g = 0; g < G; g++) {
        const im = inpaintGroupMask[g];
        if (im > 0.5) {
          for (let c = 0; c < 12; c++) {
            gPrefR[g * 12 + c] =
              (prefixGroupPred12[g * 12 + c] - muGrp[g * 12 + c]) * gScale[c] * im;
          }
        }
      }
    }
    const xg = x0Group.slice();
    if (gPrefR && inpaintGroupMask) {
      for (let g = 0; g < G; g++) {
        if (inpaintGroupMask[g] > 0.5) xg.set(gPrefR.subarray(g * 12, (g + 1) * 12), g * 12);
      }
    }

    let hpC: Float32Array | null = null;
    let hpU: Float32Array | null = null;
    for (let s = 0; s < groupTs.length - 1; s++) {
      const tCur = groupTs[s];
      const dt = groupTs[s + 1] - tCur;
      let vg: Float32Array;
      if (distilled || !useCfg) {
        const out = this.runGroupFlowStep(
          xg,
          tCur,
          distilled ? dt : 0.0,
          gfCtxC,
          zEff,
          zArc,
          distilled ? cfgScale : 1.0,
          gCos,
          gSin,
          gAttr,
          G,
          hpC,
          gPrefR,
          inpaintGroupMask,
        );
        vg = out.v;
        hpC = out.hNorm;
      } else {
        const oc = this.runGroupFlowStep(
          xg,
          tCur,
          0.0,
          gfCtxC,
          zEff,
          zArc,
          1.0,
          gCos,
          gSin,
          gAttr,
          G,
          hpC,
          gPrefR,
          inpaintGroupMask,
        );
        const ou = this.runGroupFlowStep(
          xg,
          tCur,
          0.0,
          gfCtxU!,
          zZero,
          zaZero,
          1.0,
          gCos,
          gSin,
          gAttr,
          G,
          hpU,
          gPrefR,
          inpaintGroupMask,
        );
        hpC = oc.hNorm;
        hpU = ou.hNorm;
        vg = new Float32Array(G * 12);
        for (let i = 0; i < vg.length; i++) vg[i] = ou.v[i] + cfgScale * (oc.v[i] - ou.v[i]);
      }
      for (let i = 0; i < xg.length; i++) xg[i] += dt * vg[i];
      if (gPrefR && inpaintGroupMask) {
        for (let g = 0; g < G; g++) {
          if (inpaintGroupMask[g] > 0.5) xg.set(gPrefR.subarray(g * 12, (g + 1) * 12), g * 12);
        }
      }
    }

    const yGroup = new Float32Array(G * 12);
    for (let g = 0; g < G; g++) {
      if (prefixGroupPred12 && inpaintGroupMask && inpaintGroupMask[g] > 0.5) {
        yGroup.set(prefixGroupPred12.subarray(g * 12, (g + 1) * 12), g * 12);
      } else {
        for (let c = 0; c < 12; c++) {
          yGroup[g * 12 + c] = clampPerfChV12(c, muGrp[g * 12 + c] + xg[g * 12 + c] / gScale[c]);
        }
      }
    }

    // 3C NoteRefiner
    const refC = this.runNoteRefiner(
      stemC.hStem,
      grpC.hGrp,
      yGroup,
      noteGroupIdx,
      nCos,
      nSin,
      localAttr,
      zEff,
      N,
      G,
    );
    const nfCtxC = new Float32Array(N * this.cfg.d_note_flow);
    cpuLinearRowsW8V12(this.nfCproj, refC.hNote, N, nfCtxC);

    let muD5 = refC.muDelta5;
    let nfCtxU: Float32Array | null = null;
    if (useCfg && stemU && grpU) {
      const refU = this.runNoteRefiner(
        stemU.hStem,
        grpU.hGrp,
        yGroup,
        noteGroupIdx,
        nCos,
        nSin,
        localAttr,
        zZero,
        N,
        G,
      );
      const pCfg = Math.min(1.0 + 0.55 * (cfgScale - 1.0), 1.45);
      muD5 = new Float32Array(N * 5);
      for (let i = 0; i < N * 5; i++) {
        muD5[i] = clampNoteDelta5ChV12(
          i % 5,
          refU.muDelta5[i] + pCfg * (refC.muDelta5[i] - refU.muDelta5[i]),
        );
      }
      if (!distilled) {
        nfCtxU = new Float32Array(N * this.cfg.d_note_flow);
        cpuLinearRowsW8V12(this.nfCproj, refU.hNote, N, nfCtxU);
      }
    }

    // 4B NoteFlow (5-ch intra-chord residual + prefix-inpainting!)
    const nScale = this.cfg.note_delta_residual_scale;
    const idx5 = OPUSLIN_V12_NOTE_DELTA_INDICES;
    let nPrefR: Float32Array | null = null;
    if (prefixNotePred12 && inpaintNoteMask) {
      nPrefR = new Float32Array(N * 5);
      const lastG = Math.max(0, G - 1);
      for (let i = 0; i < N; i++) {
        const im = inpaintNoteMask[i];
        if (im > 0.5) {
          const gi = clamp(Number(noteGroupIdx[i]), 0, lastG);
          for (let k = 0; k < 5; k++) {
            const c = idx5[k];
            const prefD5 = prefixNotePred12[i * 12 + c] - yGroup[gi * 12 + c];
            nPrefR[i * 5 + k] = (prefD5 - muD5[i * 5 + k]) * nScale[k] * im;
          }
        }
      }
    }
    const xn = x0Note.slice();
    if (nPrefR && inpaintNoteMask) {
      for (let i = 0; i < N; i++) {
        if (inpaintNoteMask[i] > 0.5) xn.set(nPrefR.subarray(i * 5, (i + 1) * 5), i * 5);
      }
    }

    for (let s = 0; s < noteTs.length - 1; s++) {
      const tCur = noteTs[s];
      const dt = noteTs[s + 1] - tCur;
      let vn: Float32Array;
      if (distilled || !useCfg) {
        vn = this.runNoteFlowStep(
          xn,
          tCur,
          distilled ? dt : 0.0,
          nfCtxC,
          zEff,
          distilled ? cfgScale : 1.0,
          nCos,
          nSin,
          localAttr,
          N,
          nPrefR,
          inpaintNoteMask,
        );
      } else {
        const vc = this.runNoteFlowStep(
          xn,
          tCur,
          0.0,
          nfCtxC,
          zEff,
          1.0,
          nCos,
          nSin,
          localAttr,
          N,
          nPrefR,
          inpaintNoteMask,
        );
        const vu = this.runNoteFlowStep(
          xn,
          tCur,
          0.0,
          nfCtxU!,
          zZero,
          1.0,
          nCos,
          nSin,
          localAttr,
          N,
          nPrefR,
          inpaintNoteMask,
        );
        vn = new Float32Array(N * 5);
        for (let i = 0; i < vn.length; i++) vn[i] = vu[i] + cfgScale * (vc[i] - vu[i]);
      }
      for (let i = 0; i < xn.length; i++) xn[i] += dt * vn[i];
      if (nPrefR && inpaintNoteMask) {
        for (let i = 0; i < N; i++) {
          if (inpaintNoteMask[i] > 0.5) xn.set(nPrefR.subarray(i * 5, (i + 1) * 5), i * 5);
        }
      }
    }

    const delta5 = new Float32Array(N * 5);
    for (let i = 0; i < N * 5; i++) {
      const k = i % 5;
      delta5[i] = clampNoteDelta5ChV12(k, muD5[i] + xn[i] / nScale[k]);
    }
    const yNote = combineGroupAndNoteDeltaV12(yGroup, delta5, noteGroupIdx, N, G);
    if (prefixNotePred12 && inpaintNoteMask) {
      for (let i = 0; i < N; i++) {
        if (inpaintNoteMask[i] > 0.5)
          yNote.set(prefixNotePred12.subarray(i * 12, (i + 1) * 12), i * 12);
      }
    }

    return { yGroup, yNote, delta5, hGroup: grpC.hGrp, hNote: refC.hNote };
  }

  /**
   * Exact parity verification harness matching `export_wg_v12.py:build_golden_parity_fixture` 1:1.
   */
  runRawParity(inp: RawParityInputV12): RawParityOutputV12 {
    const tc = this.predictConcertTempoRaw(
      inp.barFeatures112,
      inp.scoreFeatures176,
      inp.barFirstOcc,
      inp.barSectionId,
      inp.M,
      inp.N,
    );
    const sp = this.sampleBeatSpineRaw({
      barFeatures112: inp.barFeatures112,
      barFirstOcc: inp.barFirstOcc,
      barSectionId: inp.barSectionId,
      beatFeatures64: inp.beatFeatures64,
      beatBarIdx: inp.beatBarIdx,
      beatPhraseId: inp.beatPhraseId,
      beatFirstOcc: inp.beatFirstOcc,
      M: inp.M,
      T: inp.T,
      styleId: inp.styleId,
      cfgScale: inp.cfgScale,
      distilled: inp.distilled,
      beatTs: inp.beatTs2,
      nCandidates: 16,
      x0BeatBo: inp.x0BeatBo16,
    });
    const wK3 = this.sampleWindowRaw({
      features176: inp.scoreFeatures176,
      scoreQuarter: inp.scoreQuarter,
      noteGroupIdx: inp.noteGroupIdx,
      groupBeatIdx: inp.groupBeatIdx,
      groupBarIdx: inp.groupBarIdx,
      groupPhraseId: inp.groupPhraseId,
      beatCtx: sp.beatCtx,
      beatCtxUncond: sp.beatCtxUncond,
      beatPlan: sp.beatPlan,
      beatQuarter: inp.beatQuarter,
      zEff: sp.zEff,
      zArc: sp.zArc,
      N: inp.N,
      G: inp.G,
      T: inp.T,
      cfgScale: inp.cfgScale,
      distilled: inp.distilled,
      encLoops: 3,
      groupTs: inp.groupTs2,
      noteTs: inp.noteTs2,
      x0Group: inp.x0Group,
      x0Note: inp.x0Note,
    });
    const wK2 = this.sampleWindowRaw({
      features176: inp.scoreFeatures176,
      scoreQuarter: inp.scoreQuarter,
      noteGroupIdx: inp.noteGroupIdx,
      groupBeatIdx: inp.groupBeatIdx,
      groupBarIdx: inp.groupBarIdx,
      groupPhraseId: inp.groupPhraseId,
      beatCtx: sp.beatCtx,
      beatCtxUncond: sp.beatCtxUncond,
      beatPlan: sp.beatPlan,
      beatQuarter: inp.beatQuarter,
      zEff: sp.zEff,
      zArc: sp.zArc,
      N: inp.N,
      G: inp.G,
      T: inp.T,
      cfgScale: inp.cfgScale,
      distilled: inp.distilled,
      encLoops: 2,
      groupTs: inp.groupTs2,
      noteTs: inp.noteTs2,
      x0Group: inp.x0Group,
      x0Note: inp.x0Note,
    });

    const imGrp = new Float32Array(inp.G);
    for (let g = 0; g < inp.inpaintG; g++) imGrp[g] = 1.0;
    const imNote = new Float32Array(inp.N);
    for (let i = 0; i < inp.inpaintN; i++) imNote[i] = 1.0;
    const wInp = this.sampleWindowRaw({
      features176: inp.scoreFeatures176,
      scoreQuarter: inp.scoreQuarter,
      noteGroupIdx: inp.noteGroupIdx,
      groupBeatIdx: inp.groupBeatIdx,
      groupBarIdx: inp.groupBarIdx,
      groupPhraseId: inp.groupPhraseId,
      beatCtx: sp.beatCtx,
      beatCtxUncond: sp.beatCtxUncond,
      beatPlan: sp.beatPlan,
      beatQuarter: inp.beatQuarter,
      zEff: sp.zEff,
      zArc: sp.zArc,
      N: inp.N,
      G: inp.G,
      T: inp.T,
      cfgScale: inp.cfgScale,
      distilled: inp.distilled,
      encLoops: 3,
      groupTs: inp.groupTs2,
      noteTs: inp.noteTs2,
      x0Group: inp.x0Group,
      x0Note: inp.x0Note,
      prefixGroupPred12: wK3.yGroup,
      inpaintGroupMask: imGrp,
      prefixNotePred12: wK3.yNote,
      inpaintNoteMask: imNote,
    });

    const kMg = inp.gestureNoteIdx.length;
    const hgSel = new Float32Array(kMg * 384);
    const hnSel = new Float32Array(kMg * 192);
    for (let k = 0; k < kMg; k++) {
      const ni = inp.gestureNoteIdx[k];
      const gi = inp.noteGroupIdx[ni];
      hgSel.set(wK3.hGroup.subarray(gi * 384, (gi + 1) * 384), k * 384);
      hnSel.set(wK3.hNote.subarray(ni * 192, (ni + 1) * 192), k * 192);
    }
    const microGestureRaw44 = this.microGesture.forwardRaw(
      hgSel,
      hnSel,
      sp.zEff,
      inp.gestureTag32,
      kMg,
    );

    return {
      tempoCalMu: tc.muLog2,
      tempoCalSigma: tc.sigmaOct,
      zCanon: sp.zCanon,
      zEff: sp.zEff,
      zArc: sp.zArc,
      globalTempoBias: sp.globalTempoBias,
      beatPlanBo16: sp.beatPlan,
      beatCriticScores16: sp.criticScores,
      yGroupK3_2s: wK3.yGroup,
      yNoteK3_2s: wK3.yNote,
      yNoteK2_2s: wK2.yNote,
      yNoteInpaintK3_2s: wInp.yNote,
      microGestureRaw44,
    };
  }

  /**
   * Full end-to-end CPU/W8 performance prediction (graceful fallback when WebGPU unavailable).
   */
  async predict(
    score: ModelScore,
    normal: () => number,
    progress: Progress,
    options: OpuslinV12PredictOptions = {},
  ): Promise<OpuslinV12RawResult> {
    const n = score.notes.length;
    if (!n) return { notes: [], pedals: [] };

    const checkAbort = () => {
      if (options.shouldAbort?.()) throw new DOMException('Aborted', 'AbortError');
    };

    const ext = extractOpuslinV12Features(score);
    const wins = buildOpuslinV12GroupWindows(ext.groupNoteStart, ext.groupNoteLen, ext.nGroups);
    const totalWork = 2 + wins.length;
    let doneWork = 0;

    const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V12_NUM_STYLES - 1);
    const cfgScale = clamp(options.cfgScale ?? OPUSLIN_V12_DEFAULT_CFG_SCALE, 1.0, 2.5);
    const beatTemp = options.beatTemp ?? OPUSLIN_V12_DEFAULT_BEAT_TEMP;
    const beatBestOf = clamp(
      Math.round(options.beatBestOf ?? Math.min(4, this.cfg.beat_bo_default)),
      1,
      16,
    );
    const groupTemp = options.groupTemp ?? OPUSLIN_V12_DEFAULT_GROUP_TEMP;
    const noteTemp = options.noteTemp ?? OPUSLIN_V12_DEFAULT_NOTE_TEMP;
    const encLoops = clamp(Math.round(options.encLoops ?? 2), 1, this.cfg.group_max_loops);
    const groupTs = (options.steps ?? 2) >= 4 ? this.cfg.group_flow_ts4 : this.cfg.group_flow_ts2;
    const beatTs = this.cfg.beat_flow_ts2;
    const noteTs = this.cfg.note_flow_ts2;

    const M = Math.min(ext.nBars, this.cfg.max_bars);
    const bfSlice = ext.barFeatures.subarray(0, M * OPUSLIN_V12_BAR_FEATURE_DIM);
    const bfoSlice = ext.barFirstOcc.subarray(0, M);
    const bsecSlice = ext.barSectionId.subarray(0, M);

    // 1. BPM-blind TempoCalibratorV3
    const tcPred = this.predictConcertTempoRaw(bfSlice, ext.features, bfoSlice, bsecSlice, M, n);
    checkAbort();
    progress(++doneWork, totalWork);

    // 2. Whole-Piece BarForm + StyleRouter + Beat-Grid Spine (with 256-beat overlap blend if T > 1536)
    const beatWins = buildBeatOverlapWindowsV12(
      ext.nBeats,
      this.cfg.max_beats,
      OPUSLIN_V12_BEAT_OVERLAP,
    );
    const beatCtxFull = new Float32Array(ext.nBeats * this.cfg.d_beat);
    const beatCtxUFull = new Float32Array(ext.nBeats * this.cfg.d_beat);
    const beatPlanFull = new Float32Array(ext.nBeats * 12);
    const beatWeight = new Float32Array(ext.nBeats);
    let zEffFinal: Float32Array = new Float32Array(32);
    let zArcFinal: Float32Array = new Float32Array(8);
    let barPlanFinal: Float32Array = new Float32Array(M * 10);
    let gtbFinal = 0;

    for (let bw = 0; bw < beatWins.length; bw++) {
      const { tStart, tEnd, ovLeft } = beatWins[bw];
      const T = tEnd - tStart;
      const btFo = new Int16Array(T);
      for (let t = 0; t < T; t++) {
        const rawFo = ext.beatFirstOcc[tStart + t];
        btFo[t] = rawFo >= tStart && rawFo < tStart + t ? rawFo - tStart : -1;
      }
      const x0Beat = buildCosineRepulsiveBeatSeedsV12(
        T,
        beatBestOf,
        beatTemp,
        normal,
        this.cfg.beat_seed_n_freq,
        this.cfg.beat_seed_low_energy_frac,
      );
      const sp = this.sampleBeatSpineRaw({
        barFeatures112: bfSlice,
        barFirstOcc: bfoSlice,
        barSectionId: bsecSlice,
        beatFeatures64: ext.beatFeatures.subarray(tStart * 64, tEnd * 64),
        beatBarIdx: ext.beatBarIdx.subarray(tStart, tEnd),
        beatPhraseId: ext.beatPhraseId.subarray(tStart, tEnd),
        beatFirstOcc: btFo,
        M,
        T,
        styleId,
        cfgScale,
        distilled: true,
        beatTs,
        nCandidates: beatBestOf,
        x0BeatBo: x0Beat,
        arcModeIdx: options.arcMode ?? -1,
        zStyleOverride: options.zStyle,
        zArcOverride: options.zArc,
      });
      if (bw === 0) {
        zEffFinal = sp.zEff;
        zArcFinal = sp.zArc;
        barPlanFinal = sp.barPlan;
        gtbFinal = sp.globalTempoBias;
      }
      const ovRight = bw + 1 < beatWins.length ? Math.max(0, tEnd - beatWins[bw + 1].tStart) : 0;
      for (let t = 0; t < T; t++) {
        let w = 1.0;
        if (ovLeft > 1 && t < ovLeft) w *= 0.5 * (1.0 - Math.cos((Math.PI * t) / (ovLeft - 1)));
        if (ovRight > 1 && t >= T - ovRight) {
          const j = t - (T - ovRight);
          w *= 0.5 * (1.0 + Math.cos((Math.PI * j) / (ovRight - 1)));
        }
        const gt = tStart + t;
        beatWeight[gt] += w;
        for (let d = 0; d < this.cfg.d_beat; d++) {
          beatCtxFull[gt * this.cfg.d_beat + d] += w * sp.beatCtx[t * this.cfg.d_beat + d];
          beatCtxUFull[gt * this.cfg.d_beat + d] += w * sp.beatCtxUncond[t * this.cfg.d_beat + d];
        }
        for (let c = 0; c < 12; c++) beatPlanFull[gt * 12 + c] += w * sp.beatPlan[t * 12 + c];
      }
      checkAbort();
    }
    for (let t = 0; t < ext.nBeats; t++) {
      const inv = beatWeight[t] > 0 ? 1.0 / beatWeight[t] : 1.0;
      for (let d = 0; d < this.cfg.d_beat; d++) {
        beatCtxFull[t * this.cfg.d_beat + d] *= inv;
        beatCtxUFull[t * this.cfg.d_beat + d] *= inv;
      }
      for (let c = 0; c < 12; c++) beatPlanFull[t * 12 + c] *= inv;
    }
    progress(++doneWork, totalWork);

    // 3. Onset-Group Windows with 256-Group Causal Prefix-Inpainting + MicroGestureHeadV12
    const committedYGroup = new Float32Array(ext.nGroups * 12);
    const committedYNote = new Float32Array(n * 12);
    const mgTargets = selectMicroGestureCandidatesV12(score, ext);
    const mgRawMap: Record<number, number[]> = {};
    const mgDone = new Set<number>();
    let streamTempoAnchor: StreamingTempoAnchor | undefined;

    for (let wIdx = 0; wIdx < wins.length; wIdx++) {
      checkAbort();
      const win = wins[wIdx];
      const G = win.gEnd - win.gStart;
      const N = win.nEnd - win.nStart;
      const localNgi = new Int32Array(N);
      for (let g = 0; g < G; g++) {
        const s = ext.groupNoteStart[win.gStart + g] - win.nStart;
        const len = ext.groupNoteLen[win.gStart + g];
        for (let k = 0; k < len; k++) localNgi[s + k] = g;
      }

      const x0Grp = new Float32Array(G * 12);
      for (let i = 0; i < x0Grp.length; i++) x0Grp[i] = normal() * groupTemp;
      const x0Note = new Float32Array(N * 5);
      for (let i = 0; i < x0Note.length; i++) x0Note[i] = normal() * noteTemp;

      let prefGrp: Float32Array | null = null;
      let imGrp: Float32Array | null = null;
      let prefNote: Float32Array | null = null;
      let imNote: Float32Array | null = null;
      if (win.inpaintG > 0) {
        prefGrp = new Float32Array(G * 12);
        prefGrp.set(committedYGroup.subarray(win.gStart * 12, (win.gStart + win.inpaintG) * 12), 0);
        imGrp = new Float32Array(G);
        imGrp.fill(1.0, 0, win.inpaintG);
      }
      if (win.inpaintN > 0) {
        prefNote = new Float32Array(N * 12);
        prefNote.set(committedYNote.subarray(win.nStart * 12, (win.nStart + win.inpaintN) * 12), 0);
        imNote = new Float32Array(N);
        imNote.fill(1.0, 0, win.inpaintN);
      }

      const wOut = this.sampleWindowRaw({
        features176: ext.features.subarray(
          win.nStart * OPUSLIN_V12_FEATURE_DIM,
          win.nEnd * OPUSLIN_V12_FEATURE_DIM,
        ),
        scoreQuarter: ext.scoreQuarter.subarray(win.nStart, win.nEnd),
        noteGroupIdx: localNgi,
        groupBeatIdx: ext.groupBeatIdx.subarray(win.gStart, win.gEnd),
        groupBarIdx: ext.groupBarIdx.subarray(win.gStart, win.gEnd),
        groupPhraseId: ext.groupPhraseId.subarray(win.gStart, win.gEnd),
        beatCtx: beatCtxFull,
        beatCtxUncond: beatCtxUFull,
        beatPlan: beatPlanFull,
        beatQuarter: ext.beatQuarter,
        zEff: zEffFinal,
        zArc: zArcFinal,
        N,
        G,
        T: ext.nBeats,
        cfgScale,
        distilled: true,
        encLoops,
        groupTs,
        noteTs,
        x0Group: x0Grp,
        x0Note,
        prefixGroupPred12: prefGrp,
        inpaintGroupMask: imGrp,
        prefixNotePred12: prefNote,
        inpaintNoteMask: imNote,
      });

      committedYGroup.set(
        wOut.yGroup.subarray(win.inpaintG * 12, G * 12),
        (win.gStart + win.inpaintG) * 12,
      );
      committedYNote.set(
        wOut.yNote.subarray(win.inpaintN * 12, N * 12),
        (win.nStart + win.inpaintN) * 12,
      );

      // Run MicroGestureHeadV12 on flagged notes owned by this window!
      const winMgIndices: number[] = [];
      for (const ni of mgTargets) {
        if (!mgDone.has(ni) && ni >= win.nStart + win.inpaintN && ni < win.nEnd) {
          winMgIndices.push(ni);
          mgDone.add(ni);
        }
      }
      if (winMgIndices.length > 0) {
        const kMg = winMgIndices.length;
        const hgSel = new Float32Array(kMg * 384);
        const hnSel = new Float32Array(kMg * 192);
        const tags = new Float32Array(kMg * 32);
        for (let k = 0; k < kMg; k++) {
          const ni = winMgIndices[k];
          const locN = ni - win.nStart;
          const locG = localNgi[locN];
          hgSel.set(wOut.hGroup.subarray(locG * 384, (locG + 1) * 384), k * 384);
          hnSel.set(wOut.hNote.subarray(locN * 192, (locN + 1) * 192), k * 192);
          tags.set(buildMicroGestureTag32V12(score, ext, committedYNote, ni), k * 32);
        }
        const raw44 = this.microGesture.forwardRaw(hgSel, hnSel, zEffFinal, tags, kMg);
        for (let k = 0; k < kMg; k++) {
          mgRawMap[winMgIndices[k]] = Array.from(raw44.subarray(k * 44, (k + 1) * 44));
        }
      }

      progress(++doneWork, totalWork);

      if (options.onPartial && wIdx + 1 < wins.length) {
        // Fill remaining unpredicted notes from beat-grid anchor for smooth streaming preview
        const partialPred = committedYNote.slice();
        for (let g = win.gEnd; g < ext.nGroups; g++) {
          const bt = clamp(ext.groupBeatIdx[g], 0, ext.nBeats - 1);
          const bpOff = bt * 12;
          const s = ext.groupNoteStart[g];
          const len = ext.groupNoteLen[g];
          for (let k = 0; k < len; k++) {
            const o = (s + k) * 12;
            partialPred[o + 0] = beatPlanFull[bpOff + 0];
            partialPred[o + 1] = beatPlanFull[bpOff + 1];
            partialPred[o + 4] = beatPlanFull[bpOff + 7];
            partialPred[o + 5] = beatPlanFull[bpOff + 3];
            partialPred[o + 6] = beatPlanFull[bpOff + 4];
            partialPred[o + 7] = beatPlanFull[bpOff + 5];
            partialPred[o + 8] = beatPlanFull[bpOff + 6];
            partialPred[o + 10] = beatPlanFull[bpOff + 11];
            partialPred[o + 11] = beatPlanFull[bpOff + 9];
          }
        }
        const dec = decodeOpuslinV12Performance(
          score,
          partialPred,
          ext.spans,
          ext.features,
          gtbFinal,
          ext.barFeatures,
          ext.nBars,
          styleId,
          streamTempoAnchor,
          ext.noteBarIdx,
          barPlanFinal,
          tcPred,
          mgRawMap,
          {
            beatFeatures64: ext.beatFeatures,
            groupBarIdx: ext.groupBarIdx,
            groupBeatIdx: ext.groupBeatIdx,
          },
        );
        if (!streamTempoAnchor) {
          streamTempoAnchor = { ...dec.tempoAnchor, lockEndNote: win.nEnd };
        }
        const rawRes: OpuslinV12RawResult = {
          ...dec.performance,
          _pred12: partialPred,
          _writtenDurArr: dec.writtenDurArr,
        };
        options.onPartial(rawRes, wIdx + 1, wins.length, win.nEnd);
      }
      // Yield to event loop so cancellation/audio stays responsive during CPU fallback
      await new Promise((r) => setTimeout(r, 0));
    }

    const decoded = decodeOpuslinV12Performance(
      score,
      committedYNote,
      ext.spans,
      ext.features,
      gtbFinal,
      ext.barFeatures,
      ext.nBars,
      styleId,
      streamTempoAnchor,
      ext.noteBarIdx,
      barPlanFinal,
      tcPred,
      mgRawMap,
      {
        beatFeatures64: ext.beatFeatures,
        groupBarIdx: ext.groupBarIdx,
        groupBeatIdx: ext.groupBeatIdx,
      },
    );
    return {
      ...decoded.performance,
      _pred12: committedYNote,
      _writtenDurArr: decoded.writtenDurArr,
    };
  }
}

// ============================================================================
// MicroGesture Candidate Selection, Tag32 Builder & TempoCalibratorV3 + A4 Guards
// ============================================================================

/**
 * Select up to `OPUSLIN_V12_MAX_MICRO_GESTURES` (`128`) flagged ornament, grace, and
 * expressive-roll candidate notes, strictly prioritizing explicit ornaments & graces first!
 */
export function selectMicroGestureCandidatesV12(
  score: ModelScore,
  ext: Pick<OpuslinV12Extracted, 'features' | 'spans'>,
  maxCount = OPUSLIN_V12_MAX_MICRO_GESTURES,
): number[] {
  const notes = score.notes;
  const F = OPUSLIN_V12_FEATURE_DIM;
  const explicit: number[] = [];
  const expressiveRolls: number[] = [];
  const seen = new Set<number>();

  for (let i = 0; i < notes.length; i++) {
    const nt = notes[i];
    const fOff = i * F;
    const isExplicit =
      (nt.ornamentKind ?? 0) > 0 ||
      (nt.notation?.[0] ?? 0) > 0 ||
      Boolean(nt.graceOrder) ||
      (nt.notation?.[8] ?? 0) > 0 ||
      ext.features[fOff + 59] > 0.5 ||
      ext.features[fOff + 164] > 0.5 ||
      ext.features[fOff + 165] > 0.5 ||
      ext.features[fOff + 166] > 0.5;
    if (isExplicit) {
      explicit.push(i);
      seen.add(i);
    }
  }

  for (let g = 0; g < ext.spans.length; g++) {
    const [s, e] = ext.spans[g];
    if (e - s < 3) continue;
    let topIdx = s;
    for (let i = s + 1; i < e; i++) {
      if (notes[i].p > notes[topIdx].p) topIdx = i;
    }
    const nt = notes[topIdx];
    if (!seen.has(topIdx) && (nt.arpeggio || (nt.length >= 0.75 && !nt.notation?.[3]))) {
      expressiveRolls.push(topIdx);
      seen.add(topIdx);
    }
  }

  const out: number[] = [];
  for (const idx of explicit) {
    if (out.length >= maxCount) break;
    out.push(idx);
  }
  for (const idx of expressiveRolls) {
    if (out.length >= maxCount) break;
    out.push(idx);
  }
  out.sort((a, b) => a - b);
  return out;
}

/**
 * Build exact `32-D` `gesture_tag = concat[ctx28, extra_kind_flags(4)]` matching `build_ornaments_v11.py`!
 */
export function buildMicroGestureTag32V12(
  score: ModelScore,
  ext: Pick<OpuslinV12Extracted, 'features' | 'spans'>,
  pred12: Float32Array,
  noteIdx: number,
): Float32Array {
  const tag = new Float32Array(OPUSLIN_V12_GESTURE_TAG_DIM);
  const notes = score.notes;
  const nt = notes[noteIdx];
  if (!nt) return tag;

  const F = OPUSLIN_V12_FEATURE_DIM;
  const fOff = noteIdx * F;
  const pOff = noteIdx * 12;

  const isAcc = ext.features[fOff + 164] > 0.5 || (nt.notation?.[8] ?? 0) > 0;
  const isApp = !isAcc && (ext.features[fOff + 165] > 0.5 || Boolean(nt.graceOrder));
  const isTrem = ext.features[fOff + 166] > 0.5 || nt.ornamentKind === 6;
  const hasNachschlag = ext.features[fOff + 175] > 0.5;
  const kd = isAcc
    ? 7
    : isApp
      ? 8
      : isTrem
        ? 6
        : (nt.ornamentKind ?? ((nt.notation?.[0] ?? 0) > 0 ? 1 : 0));

  if (kd >= 1 && kd <= 5) tag[kd - 1] = 1.0;
  else if (kd === 6) tag[0] = 0.5;
  else if (kd === 7 || kd === 8) tag[3] = 0.5;

  // Era one-hot from features[63..67]
  for (let e = 0; e < 5; e++) tag[5 + e] = ext.features[fOff + 63 + e];

  const prev = noteIdx > 0 ? notes[noteIdx - 1] : undefined;
  const next = noteIdx + 1 < notes.length ? notes[noteIdx + 1] : undefined;
  const spq = 60.0 / clamp(nt.bpm || 100, 30, 260);
  const span = Math.max(0.05, nt.d || nt.length * spq);
  const beatSec = Math.max(0.15, spq);
  const hostV = clamp(pred12[pOff + 0] * 32 + 64, 16, 120);
  const nextV = next ? clamp(pred12[(noteIdx + 1) * 12 + 0] * 32 + 64, 16, 120) : hostV;

  tag[10] = clamp(Math.log2(span), -3.5, 2.5);
  tag[11] = clamp(Math.log2(beatSec), -2.5, 1.5);
  tag[12] = clamp(Math.log2(Math.max(0.02, nt.length) + 0.05) / 2.5, -1.5, 2.0);
  tag[13] = (nt.p - 60) / 24;
  tag[14] = clamp((prev ? nt.p - prev.p : 0) / 12, -2, 2);
  tag[15] = clamp((next ? next.p - nt.p : 0) / 12, -2, 2);
  tag[16] = (hostV - 64) / 32;
  tag[17] = (nextV - 64) / 32;
  tag[18] = clamp((nextV - hostV) / 32, -1.5, 1.5);
  tag[19] = ext.features[fOff + 52] > 0.5 || ext.features[fOff + 53] > 0.5 ? 1.0 : 0.0;
  tag[20] = ext.features[fOff + 76] > 0 ? 1.0 : -1.0;
  tag[21] = clamp(span / beatSec, 0, 6) / 3.0;
  if (kd === 7 || kd === 8) {
    // Feed real grace cluster & principal chord neighbor pitches into tag[22..23]
    const neighborPitches: number[] = [];
    for (let j = Math.max(0, noteIdx - 3); j <= Math.min(notes.length - 1, noteIdx + 6); j++) {
      if (j === noteIdx) continue;
      const cand = notes[j];
      const dq = cand.quarter - nt.quarter;
      if (dq < -0.15 || dq > 0.35) continue;
      if (j > noteIdx || Boolean(cand.graceOrder) || (cand.notation?.[8] ?? 0) > 0) {
        neighborPitches.push(cand.p);
      }
    }
    if (neighborPitches.length === 0 && next) neighborPitches.push(next.p);
    populateOrnamentNeighborCtxFromPitches(tag, nt.p, neighborPitches);
  } else if (kd === 6) {
    // Tremolo: inspect same-onset or adjacent alternating pitches when present
    const neighborPitches: number[] = [];
    for (let j = Math.max(0, noteIdx - 2); j <= Math.min(notes.length - 1, noteIdx + 2); j++) {
      if (j !== noteIdx && Math.abs(notes[j].quarter - nt.quarter) <= Math.max(0.5, nt.length)) {
        neighborPitches.push(notes[j].p);
      }
    }
    if (neighborPitches.length > 0) {
      populateOrnamentNeighborCtxFromPitches(tag, nt.p, neighborPitches);
    } else {
      populateOrnamentNeighborCtx(tag, 1, 0);
    }
  } else if (kd === 4) {
    // Lower mordent: real lower neighbor only (no upper neighbor)
    populateOrnamentNeighborCtx(tag, 0, 1);
  } else if (kd === 1) {
    // Trill / upper prall: upper neighbor always; lower neighbor only on Nachschlag
    populateOrnamentNeighborCtx(tag, 1, hasNachschlag ? 1 : 0);
  } else {
    // Turn, revturn, prallmordent: both upper & lower neighbors present
    populateOrnamentNeighborCtx(tag, 1, kd === 2 || kd === 3 || kd === 5 || hasNachschlag ? 1 : 0);
  }
  tag[24] = clamp(pred12[pOff + 11], -1.0, 1.0);
  tag[25] = clamp(ext.features[fOff + 96], 0.0, 1.0);
  tag[26] = clamp(ext.features[fOff + 99], 0.0, 1.0);
  tag[27] = clamp(pred12[pOff + 1], -1.45, 1.45);

  // 4 extended kind flags
  tag[28] = isTrem ? 1.0 : 0.0;
  tag[29] = isAcc ? 1.0 : 0.0;
  tag[30] = isApp ? 1.0 : 0.0;
  tag[31] = hasNachschlag ? 1.0 : 0.0;
  return tag;
}

/**
 * Blend `TempoCalibratorV3` (BarFormEncoder-conditioned sequence attention ensemble) cleanly
 * with ALL Campaign A4 tempo calibration guards (`score.hasMetronome`, multi-tempo `p90/p10 > 1.65`,
 * tempo words, contemplative sparse floor, asymmetric speedup/slowdown triggers, and dense rapid-subdivision
 * etude anti-half-tempo floor `0.80`).
 */
export function calibrateConcertTempoV12(
  score: ModelScore,
  features176: Float32Array,
  barFeatures112: Float32Array,
  nBars: number,
  tempoCalV3?: { muLog2: number; sigmaOct: number; predBpm: number } | null,
): TempoCalibrationResult {
  const n = score.notes.length;
  const F = OPUSLIN_V12_FEATURE_DIM;
  const B = OPUSLIN_V12_BAR_FEATURE_DIM;

  // If TempoCalibratorV3 prediction wasn't supplied, fall back cleanly to Campaign A4 TempoCalibrator!
  if (!tempoCalV3 || !Number.isFinite(tempoCalV3.muLog2) || !Number.isFinite(tempoCalV3.sigmaOct)) {
    const f80 = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) f80.set(features176.subarray(i * F, i * F + 80), i * 80);
    const bf36 = new Float32Array(nBars * 36);
    for (let m = 0; m < nBars; m++) bf36.set(barFeatures112.subarray(m * B, m * B + 36), m * 36);
    return calibrateConcertTempo(score, f80, bf36, nBars);
  }

  const bpms = new Float64Array(n);
  let sumTempoAbs = 0;
  let fastSubdivCnt = 0;
  let ultraFastCnt = 0;
  for (let i = 0; i < n; i++) {
    const b = clamp(score.notes[i].bpm || 100, 25, 320);
    bpms[i] = b;
    const fOff = i * F;
    sumTempoAbs += features176[fOff + 48];
    const durQ = Math.max(
      0.01,
      Math.pow(2.0, clamp(2.5 * features176[fOff + 16], -6.0, 5.0)) - 0.05,
    );
    if (durQ < 0.6) fastSubdivCnt++;
    if (durQ < 0.18) ultraFastCnt++;
  }
  bpms.sort();
  const scoreMedBpm = n ? bpms[n >> 1] : 100;
  const p10Bpm = n ? bpms[Math.floor((n - 1) * 0.1)] : 100;
  const p90Bpm = n ? bpms[Math.floor((n - 1) * 0.9)] : 100;
  const meanTempoAbs = n ? sumTempoAbs / n : 0;

  // Certified Track 1 Hybrid fusion (`blendHlWithOrv12Tempo`): inverse-variance blend of
  // zero-weight Pure HL (`hlTempoCalibrator.ts` full biomechanical mode) and ORV12 `TempoCalibratorV3`
  // (`eval40 med 11.33% -> 8.61%`, `heldout_all 14.00% -> 13.18%`, bias `+5.5% -> +0.2%`),
  // enforcing HL's biomechanical finger-speed ceiling and epistemic disagreement uncertainty.
  let muLog2 = tempoCalV3.muLog2;
  let sigmaOct = tempoCalV3.sigmaOct;
  if (n >= 64 && nBars >= 8) {
    const f80 = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) f80.set(features176.subarray(i * F, i * F + 80), i * 80);
    const bf36 = new Float32Array(nBars * 36);
    for (let m = 0; m < nBars; m++) bf36.set(barFeatures112.subarray(m * B, m * B + 36), m * 36);
    const fp128 = extractTempoFingerprint(f80, n, bf36, nBars);
    const bio = extractHlTempoBioStats(features176, n, barFeatures112, nBars, F, B);
    const hlPred = predictHlTempoFull(fp128, null, bio);
    const fused = blendHlWithOrv12Tempo(hlPred, tempoCalV3);
    if (Number.isFinite(fused.muLog2) && Number.isFinite(fused.sigmaOct)) {
      muLog2 = fused.muLog2;
      sigmaOct = fused.sigmaOct;
    }
  }
  const predBpm = 100 * Math.pow(2.0, muLog2);
  const scoreLog2 = Math.log2(scoreMedBpm / 100);
  const diff = muLog2 - scoreLog2;
  const z = Math.abs(diff) / Math.max(0.14, sigmaOct);

  const noOp = (): TempoCalibrationResult => ({
    applied: false,
    scale: 1.0,
    scoreMedBpm,
    predBpm,
    sigmaOct,
    zScore: z,
  });

  // Guard 1: Short fragments or explicit printed metronome mark
  if (n < 64 || nBars < 8 || score.hasMetronome) return noOp();
  // Guard 2: True multi-tempo movements (`p90/p10 > 1.65`)
  if (p10Bpm > 0 && p90Bpm / p10Bpm > 1.65) return noOp();
  // Guard 3: Tempo words consistency
  if (meanTempoAbs <= -0.3 && diff > 0) return noOp();
  if (meanTempoAbs >= 0.45 && diff < 0 && !(predBpm >= 90 && scoreMedBpm > predBpm)) return noOp();
  // Guard 4: Sparse contemplative pieces never sped up
  const notesPerBar = n / Math.max(1, nBars);
  const fastSubdivFrac = n > 0 ? fastSubdivCnt / n : 0;
  if (diff > 0 && scoreMedBpm <= 85 && notesPerBar < 6.5 && fastSubdivFrac < 0.14) return noOp();

  // Guard 5: Asymmetric calibration triggers (Campaign A4 guards + unmarked >=100 BPM safeguard)
  let blend = 0.72;
  if (diff >= 0) {
    const isStandardSpeedup = sigmaOct <= 0.38 && diff >= 0.65 && z >= 1.75 && predBpm >= 118;
    const isGrossHalfSpeed = sigmaOct <= 0.5 && diff >= 0.98 && z >= 2.1 && predBpm >= 100;
    if (!isStandardSpeedup && !isGrossHalfSpeed) return noOp();
  } else {
    const absDiff = -diff;
    const isGrossSlowdown = sigmaOct <= 0.38 && absDiff >= 0.45 && z >= 1.48;
    const isGentleSlowdown = sigmaOct <= 0.34 && absDiff >= 0.16 && z >= 0.75;
    const isFastOverdrivenSlowdown =
      scoreMedBpm >= 120 && sigmaOct <= 0.42 && absDiff >= 0.38 && z >= 0.98;
    const isUnmarkedFastSlowdown =
      scoreMedBpm >= 100 &&
      Math.abs(meanTempoAbs) < 0.05 &&
      sigmaOct <= 0.42 &&
      absDiff >= 0.42 &&
      z >= 1.15;
    if (
      !isGrossSlowdown &&
      !isGentleSlowdown &&
      !isFastOverdrivenSlowdown &&
      !isUnmarkedFastSlowdown
    )
      return noOp();
    const t = clamp((absDiff - 0.16) / 0.29, 0, 1);
    blend = 0.62 + 0.22 * t;
  }

  // Guard 6: Subdivision-density anti-half-tempo floor
  const ultraFastFrac = n > 0 ? ultraFastCnt / n : 0;
  const isDenseSubdivEtude = ultraFastFrac > 0.55 && notesPerBar >= 16;
  const minScale = isDenseSubdivEtude ? 0.8 : 0.64;
  const scale = clamp(Math.pow(2.0, blend * diff), minScale, 1.56);
  const minDelta = diff < 0 ? 0.05 : 0.08;
  return {
    applied: Math.abs(scale - 1.0) >= minDelta,
    scale,
    scoreMedBpm,
    predBpm,
    sigmaOct,
    zScore: z,
  };
}

// ============================================================================
// Full 12-Channel OR12 Performance Decoder
// (Campaign A continuous ch5 -> CC64, ch7/ch8, TempoCalibratorV3 + A4 Guards, MicroGestureHeadV12!)
// ============================================================================

function inferEraV12(composer: string): number {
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

export function decodeOpuslinV12Performance(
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
  barPlan?: Float32Array | null,
  tempoCalV3?: { muLog2: number; sigmaOct: number; predBpm: number } | null,
  microGesturePreds?: Record<number, number[]>,
  hlPedalContext?: {
    beatFeatures64?: Float32Array;
    groupBarIdx?: ArrayLike<number>;
    groupBeatIdx?: ArrayLike<number>;
  },
): { performance: Performance; writtenDurArr: Float64Array; tempoAnchor: StreamingTempoAnchor } {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;
  const T = OPUSLIN_V12_TARGET_DIM;
  const F = OPUSLIN_V12_FEATURE_DIM;
  const B11 = OPUSLIN_V12_BAR_FEATURE_DIM;

  let calScale = 1.0;
  let calResult: TempoCalibrationResult | null = null;
  if (barFeatures112 && nBars > 0) {
    calResult = calibrateConcertTempoV12(score, features176, barFeatures112, nBars, tempoCalV3);
    if (calResult.applied) calScale = calResult.scale;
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

  const era = inferEraV12(score.composer || '');
  const isBaroque = era === 0;
  const isClassical = era === 1;
  const isRomantic = era === 2 || era === 3;

  // Certified Track 3 HybridHL Acoustic-Clarity Pedal Controller (`refinePedalWithHlHybrid`, Mode B
  // over ORV12 neural sustain: mud -43%, bass clash -63%, Eval36/vienna4x22 improved) PLUS
  // Mode A Pure-HL Una Corda (`groupPureUnaCorda`, zero neural weight, CC67 F1 0.003 -> 0.331).
  if (gCount >= 4 && n > 0) {
    const pedalEra = era >= 0 ? era : inferHlPedalEra(features176);
    const scoreQuarter = new Float32Array(n);
    for (let i = 0; i < n; i++) scoreQuarter[i] = notes[i].quarter;
    let groupBarIdx = hlPedalContext?.groupBarIdx;
    if (!groupBarIdx || groupBarIdx.length < gCount) {
      const derivedBars = new Int16Array(gCount);
      for (let g = 0; g < gCount; g++) {
        const s = spans[g][0];
        derivedBars[g] =
          noteBarIdx && s < noteBarIdx.length
            ? noteBarIdx[s]
            : Math.max(0, Math.trunc(notes[s].bar || 0));
      }
      groupBarIdx = derivedBars;
    }
    const beatFeatures64 = hlPedalContext?.beatFeatures64 ?? new Float32Array(0);
    const groupBeatIdx =
      hlPedalContext?.groupBeatIdx && hlPedalContext.groupBeatIdx.length >= gCount
        ? hlPedalContext.groupBeatIdx
        : new Int16Array(gCount);
    const hlPedal = refinePedalWithHlHybrid(pred12, {
      nNotes: n,
      features176,
      barFeatures112: barFeatures112 ?? new Float32Array(0),
      beatFeatures64,
      scoreQuarter,
      spans,
      groupBarIdx,
      groupBeatIdx,
      era: pedalEra,
    });
    for (let g = 0; g < gCount; g++) {
      gPedDepth[g] = hlPedal.groupDepth[g];
      gPedLift[g] = hlPedal.groupLift[g];
      gPedTrough[g] = hlPedal.groupTrough[g];
      gPedCatch[g] = hlPedal.groupCatch[g];
      gUnaCorda[g] = hlPedal.groupPureUnaCorda[g];
    }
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
      const lim = gDirected[g] ? 1.75 : 1.65;
      gStretch[g] = Math.pow(2, -(lim * Math.tanh(lt / lim)));
    }
  }

  // Concert-pianist agogic poise on ornamented host beats:
  // Prevent amateur rushing right into/through turns, pralls, mordents, and short trills,
  // integrating MicroGestureHeadV12's neural `hostStretch` directly into the shared LH/RH
  // beat grid (with smooth feathering on neighboring beats so both hands breathe together!).
  if (gCount >= 2) {
    const baseStretch = Float64Array.from(gStretch);
    const maxYield = isRomantic ? 1.24 : isClassical ? 1.14 : isBaroque ? 1.08 : 1.18;
    const turnComfort = isRomantic ? 0.48 : isClassical ? 0.35 : isBaroque ? 0.3 : 0.42;
    const shortOrnComfort = isRomantic ? 0.24 : isClassical ? 0.195 : isBaroque ? 0.175 : 0.215;
    const featherAdd = new Float64Array(gCount);
    const featherCap = new Float64Array(gCount);

    for (let g = 0; g < gCount - 1; g++) {
      if (gHold[g]) continue;
      const [s, e] = spans[g];
      let bestNeed = 0;
      let hasMelodicOrn = false;
      let isShortHost = false;
      let bestNeuralMul = 1.0;

      for (let i = s; i < e; i++) {
        const nt = notes[i];
        const fOff = i * F;
        if (nt.notation?.[3] || nt.graceOrder || (nt.notation?.[8] ?? 0) > 0) continue;
        const ornK =
          nt.ornamentKind ?? ((nt.notation?.[0] ?? 0) > 0 || features176[fOff + 59] > 0.5 ? 1 : 0);
        if (ornK < 1 || ornK > 5) continue;
        hasMelodicOrn = true;
        const slotSec = Math.max(0.04, nt.length * gRefSpq[g]);
        let comfort = 0;
        if (ornK === 2 || ornK === 3) {
          isShortHost = true;
          comfort = turnComfort;
        } else if (nt.length <= 0.65) {
          isShortHost = true;
          comfort = shortOrnComfort;
        }
        if (comfort > 0) {
          const need = comfort / slotSec;
          if (need > bestNeed) bestNeed = need;
        }
        const rawMg = microGesturePreds?.[i];
        let hs = Number.NaN;
        if (ornK === 1 && rawMg && rawMg.length >= 35) {
          // Keep MicroGestureHeadV12 agogic stretch on trills where neural holds a slight edge
          hs = 0.25 * Math.tanh(rawMg[34]);
        } else {
          // Use zero-weight Pure-HL `hlOrnaments` agogic poise on turns/mordents/prallmordents & fallback
          const tag = buildMicroGestureTag32V12(score, { features: features176, spans }, pred12, i);
          hs = predictHlOrnament(tag, { kindId: ornK, spanSec: slotSec }).hostStretch;
        }
        if (Number.isFinite(hs)) {
          // Allow agogic breadth on ornaments, never rushing compression on short ornaments
          const mul = Math.pow(2, clamp(hs, isShortHost ? -0.02 : -0.06, 0.22) * 0.65);
          if (mul > bestNeuralMul) bestNeuralMul = mul;
        }
      }
      if (!hasMelodicOrn) continue;

      // Local melodic pulse around g (median of neighboring non-hold beats)
      const lo = Math.max(0, g - 6);
      const hi = Math.min(gCount - 1, g + 6);
      const win: number[] = [];
      for (let k = lo; k <= hi; k++) {
        if (!gHold[k]) win.push(baseStretch[k]);
      }
      win.sort((a, b) => a - b);
      const localPulse = win.length > 0 ? win[win.length >> 1] : 1.0;

      const noRushFloor = isShortHost
        ? Math.max(localPulse * 1.02, 0.98)
        : Math.max(localPulse * 0.97, 0.92);
      const maxStretch = Math.max(localPulse, 1.0) * maxYield;
      const comfortTarget = bestNeed > 0 ? Math.min(bestNeed, maxStretch) : 0;
      const desired = Math.min(
        maxStretch,
        Math.max(baseStretch[g] * bestNeuralMul, noRushFloor, comfortTarget),
      );
      const delta = desired - gStretch[g];
      if (delta > 0.015) {
        gStretch[g] = desired;
        if (desired > gExpressiveStretch[g]) {
          gExpressiveStretch[g] = Math.min(2.85, gExpressiveStretch[g] + delta * 0.85);
        }
        // Feather poise smoothly into preceding beat (prevents lunging into the ornament)
        // and gently onto the landing beat (allows natural arrival & pulse resumption).
        if (g > 0 && !gHold[g - 1] && gQ[g] - gQ[g - 1] <= 1.05) {
          featherAdd[g - 1] = Math.max(featherAdd[g - 1], delta * 0.5);
          featherCap[g - 1] = Math.max(featherCap[g - 1], desired * 0.98);
        }
        if (g + 1 < gCount && !gHold[g + 1] && gQ[g + 1] - gQ[g] <= 1.05) {
          featherAdd[g + 1] = Math.max(featherAdd[g + 1], delta * 0.25);
          featherCap[g + 1] = Math.max(featherCap[g + 1], desired * 0.96);
        }
      }
    }
    for (let g = 0; g < gCount; g++) {
      if (featherAdd[g] > 0) {
        const nextS = Math.min(featherCap[g], gStretch[g] + featherAdd[g]);
        const d = nextS - gStretch[g];
        if (d > 0) {
          gStretch[g] = nextS;
          gExpressiveStretch[g] = Math.min(2.85, gExpressiveStretch[g] + d * 0.85);
        }
      }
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
    OPUSLIN_V12_GLOBAL_TEMPO_BIAS_MAX,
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
    const lockNoteLim = clamp(streamTempoAnchor.lockEndNote, 0, n);
    for (let g = 0; g < gCount; g++) {
      if (spans[g][1] <= lockNoteLim) lockGroup = g;
      else break;
    }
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

  // True 4-stream independent onset gaps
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

  const outNotes = new Array<Performance['notes'][number]>(n);
  const writtenDurArr = new Float64Array(n);
  let ornamentContext: Record<number, OrnamentContextTuple> | undefined;
  let prevGroupMaxStart = -1;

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

    let topIdxInChord = s;
    let anyStaccInChord = false;
    for (let i = s; i < e; i++) {
      if (notes[i].p > notes[topIdxInChord].p) topIdxInChord = i;
      if (notes[i].notation?.[3]) anyStaccInChord = true;
    }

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
      const isUnfoldedOrnHost =
        (((nt.ornamentKind ?? 0) >= 1 && (nt.ornamentKind ?? 0) <= 5) ||
          (nt.ornamentKind === undefined && (nt.notation?.[0] ?? 0) > 0)) &&
        !nt.notation?.[3];
      if (isUnfoldedOrnHost) artFactor = Math.max(artFactor, 0.92);
      const isSlurLegato =
        Boolean((nt.slurBeam?.[0] || nt.slurBeam?.[1]) && !nt.slurBeam?.[2]) &&
        !nt.notation?.[3] &&
        !nt.notation?.[8];
      const predPed = clamp(gPedDepth[g], 0, 1);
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
        const mpBase = barPlan && nBars > 0 && bi * 10 + 9 < barPlan.length ? bi * 10 : -1;
        const pVel = mpBase >= 0 ? barPlan![mpBase + 0] : pred12[off + 0];
        const pTmp =
          mpBase >= 0
            ? clamp(0.55 * barPlan![mpBase + 1] + 0.45 * pred12[off + 1], -1.45, 1.45)
            : clamp(pred12[off + 1], -1.45, 1.45);
        const pTens =
          mpBase >= 0
            ? clamp(0.55 * barPlan![mpBase + 7] + 0.45 * pred12[off + 11], -1.0, 1.0)
            : clamp(pred12[off + 11], -1.0, 1.0);
        const pSep = mpBase >= 0 ? barPlan![mpBase + 4] : 0.25;
        const pAsy = mpBase >= 0 ? barPlan![mpBase + 9] : Math.abs(pred12[off + 9]) * 0.5;
        const pBreath =
          mpBase >= 0
            ? clamp(0.55 * -barPlan![mpBase + 8] - 0.35 * features176[fOff + 99], -1.45, 1.45)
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

    // Apply MicroGestureHeadV12 expressive unnotated roll (`raw44[40..43]`) on eligible lyrical chords
    // while strictly preserving score-faithful pitch skeleton & top melody arrival!
    if (
      !isArpChord &&
      !isBaroque &&
      !anyStaccInChord &&
      e - s >= 3 &&
      microGesturePreds &&
      microGesturePreds[topIdxInChord]
    ) {
      const mg = decodeMicroGestureRaw44V12(microGesturePreds[topIdxInChord]);
      if (mg.unnotatedRollProb >= 0.62) {
        const spanSec = clamp(mg.unnotatedRollSpan, 0.015, Math.min(0.085, nextGap * 0.45));
        const dir = mg.unnotatedRollDir < -0.25 ? -1 : 1;
        const order = Array.from({ length: e - s }, (_, k) => s + k).sort(
          (a, b) => dir * (notes[a].p - notes[b].p),
        );
        const anchorT = outNotes[order[order.length - 1]].s;
        const accel = clamp(mg.unnotatedRollAccel, -0.8, 0.8);
        const powExp = Math.pow(2.0, -accel * 0.5);
        for (let k = 0; k < order.length; k++) {
          const u = k / Math.max(1, order.length - 1);
          const shaped = Math.pow(u, powExp);
          const rollStart = Math.max(0, anchorT - (1.0 - shaped) * spanSec);
          outNotes[order[k]].s = rollStart;
        }
      }
    }

    if (isArpChord && e - s >= 2) {
      // Certified Track 2 Notated Arpeggio Physics (`predictHlArpeggioRoll`, 34.89 ms vs 37.24 ms ORV12):
      // Preserves lush concert-grand harp rolls (e.g. Debussy Clair de lune Bar 25-26 & Bar 72),
      // handles upward & downward arpeggios, two-hand splits, and safe inter-chord clearance.
      const dir: 1 | -1 = features176[s * F + 68] < 0 ? -1 : 1;
      const kLen = e - s;
      const arpInput = buildHlArpeggioInputFromV12Features({
        features176,
        startIdx: s,
        endIdx: e,
        nextGapQ: g + 1 < gCount ? Math.max(0.05, gQ[g + 1] - gQ[g]) : undefined,
        era: era >= 0 ? era : undefined,
        bpm: clamp(60 / Math.max(0.15, localSpq), 30, 260),
        direction: dir,
      });
      const hlArp = predictHlArpeggioRoll(arpInput, { strictMonotonic: true, minStepMs: 14 });
      const order = hlArp.pitchOrder;
      const rawFirstOff = hlArp.offsetsSec[order[0]];
      const rawLastOff = hlArp.offsetsSec[order[kLen - 1]];
      const rawSpan = Math.max(0.012 * (kLen - 1), rawLastOff - rawFirstOff);
      const maxSafeRoll = g === gCount - 1 ? 0.5 : Math.min(0.46, Math.max(0.05, nextGap * 0.72));
      const targetSpan = Math.min(rawSpan, maxSafeRoll);
      const earliestSafe = prevGroupMaxStart >= 0 ? prevGroupMaxStart + 0.035 : 0;
      const preShift = Math.min(
        0.11,
        Math.max(0, -rawFirstOff) * (targetSpan / Math.max(1e-4, rawSpan)),
        targetSpan * 0.42,
      );
      let rollStart = Math.max(0, Math.max(earliestSafe, baseT - preShift));
      let effSpan = targetSpan;
      if (g + 1 < gCount) {
        const nextAnchor = gTimeNat[g + 1];
        const maxEnd = nextAnchor - 0.045;
        if (rollStart + effSpan > maxEnd) {
          rollStart = Math.max(earliestSafe, maxEnd - effSpan);
          effSpan = Math.max(0.03, Math.min(effSpan, maxEnd - rollStart));
        }
      }
      const origEnds = Array.from(
        { length: kLen },
        (_, j) => outNotes[s + order[j]].s + outNotes[s + order[j]].d,
      );
      const scale = rawSpan > 1e-4 ? effSpan / rawSpan : 1.0;
      const newStarts = new Float64Array(kLen);
      for (let j = 0; j < kLen; j++) {
        const idxLocal = order[j];
        let ns = rollStart + (hlArp.offsetsSec[idxLocal] - rawFirstOff) * scale;
        if (j > 0 && ns < newStarts[j - 1] + 0.012) ns = newStarts[j - 1] + 0.012;
        newStarts[j] = ns;
      }
      const actualSpan = newStarts[kLen - 1] - newStarts[0];
      if (actualSpan > effSpan + 0.004 && actualSpan > 0) {
        const sc = effSpan / actualSpan;
        for (let j = 1; j < kLen; j++)
          newStarts[j] = newStarts[0] + (newStarts[j] - newStarts[0]) * sc;
      }
      const arrivalT = newStarts[kLen - 1];
      for (let j = 0; j < kLen; j++) {
        const idx = s + order[j];
        const ns = newStarts[j];
        const minHoldEnd = arrivalT + Math.min(0.24, Math.max(0.08, writtenDurArr[idx] * 0.35));
        const targetEnd = Math.max(origEnds[j], minHoldEnd);
        outNotes[idx].s = ns;
        outNotes[idx].d = clamp(
          targetEnd - ns,
          0.04,
          Math.max(0.12, writtenDurArr[idx] * 2.4 + effSpan),
        );
      }
    }

    let gMaxS = outNotes[s].s;
    for (let i = s + 1; i < e; i++) {
      if (outNotes[i].s > gMaxS) gMaxS = outNotes[i].s;
    }
    prevGroupMaxStart = gMaxS;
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

  // Post-onset grace-to-principal clearance guard (ported 1:1 from b3a91d04):
  // Ensures principal melody-lead (negative vRubSec + vAsySec) NEVER collapses the gap between
  // the last grace note and the earliest principal chord strike below ~55-76 ms (e.g. Schumann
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

  // Campaign A Continuous Sustain Pedal (`ch5 -> CC64`, `ch7`/`ch8` calibrated) + Una Corda CC67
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

  // Honor explicit written soft-pedal marks (`una corda` / `con sordina` -> score CC67 >= 64,
  // and `tre corde` -> score CC67 === 0) alongside Mode A Pure-HL Una Corda (`gUnaCorda`) so
  // scores like Debussy's Clair de lune (`con sordina`) keep their muted velvet opening color
  // while explicit `tre corde` cleanly releases the soft pedal.
  const scoreCc67 = (score.pedals ?? [])
    .filter((p) => p.number === 67)
    .sort((a, b) => a.time - b.time);
  let scoreCc67Idx = 0;
  let scoreUcState: 'none' | 'una_corda' | 'tre_corde' = 'none';

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const t = gTimeNat[g];
    const nextGap = g + 1 < gCount ? Math.max(0.03, gTimeNat[g + 1] - t) : 1.0;
    let earliestStrike = t,
      maxVel = 0,
      anySlurInterior = false;
    for (let i = s; i < e; i++) {
      earliestStrike = Math.min(earliestStrike, outNotes[i].s);
      if (outNotes[i].v > maxVel) maxVel = outNotes[i].v;
      if ((notes[i].slurBeam?.[0] || notes[i].slurBeam?.[1]) && !notes[i].slurBeam?.[2])
        anySlurInterior = true;
    }

    if (scoreCc67.length > 0) {
      const scoreT = notes[s].s + 0.03;
      while (scoreCc67Idx < scoreCc67.length && scoreCc67[scoreCc67Idx].time <= scoreT) {
        scoreUcState = scoreCc67[scoreCc67Idx].value >= 64 ? 'una_corda' : 'tre_corde';
        scoreCc67Idx++;
      }
    }
    const ucPred =
      scoreUcState === 'una_corda'
        ? maxVel < 86
          ? Math.max(gUnaCorda[g], 0.62)
          : gUnaCorda[g]
        : scoreUcState === 'tre_corde'
          ? 0
          : gUnaCorda[g];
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
    // Campaign A continuous calibrated `ch5 -> CC64` mapping (`0.18..1.0 -> CC 24..127`)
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
      const harmClash = Math.max(
        features176[s * F + 77],
        features176[s * F + 123],
        features176[s * F + 162],
      );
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

  const hasMg = Boolean(microGesturePreds && Object.keys(microGesturePreds).length > 0);
  return {
    performance: {
      notes: outNotes,
      pedals,
      tempo,
      nativeArpeggios: true,
      styleId,
      rubatoVersion: 12,
      ...(ornamentContext ? { ornamentContext } : {}),
      ...(hasMg ? { microGesturePreds } : {}),
    },
    writtenDurArr,
    tempoAnchor,
  };
}

export function scoreCacheKeyV12(score: ModelScore): string {
  const n = score.notes.length;
  if (!n) return 'empty';
  let h = n * 2654435761;
  const step = Math.max(1, Math.floor(n / 64));
  for (let i = 0; i < n; i += step) {
    const nt = score.notes[i];
    h =
      (Math.imul(h ^ nt.p, 16777619) ^
        Math.round(nt.quarter * 16) ^
        Math.round((nt.bpm || 0) * 4) ^
        Math.round((nt.dynamic || 0) * 100) ^
        Math.round((nt.followingRest || 0) * 16) ^
        (nt.arpeggio ? 1 : 0) ^
        ((nt.ornamentKind ?? 0) << 1) ^
        ((nt.notation?.[8] ?? 0) << 4) ^
        (nt.graceOrder ? 32 : 0)) |
      0;
  }
  return `v12|${score.composer}|${n}|${score.pedals?.length ?? 0}|${score.hasMetronome ? 1 : 0}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}
