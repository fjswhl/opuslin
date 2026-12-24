/**
 * OpuslinRubato v8 — Anchored & Gated Looped Musical-Graph Transformer + Cross-Step Gated Flow.
 *
 * Reuses v7's 128-dim score features, 80-dim bar features, 6-edge musical graph, 2D-RoPE,
 * ±2-bar / ±2-phrase lookahead conditioning, zero-drift `StreamingTempoAnchor`, and `OrnamentNetV7`,
 * upgrading the inference runtime for:
 *   1. v8's 16 disentangled style prototypes (`style_protos_v8.json`) and distilled time grids (`ts4`/`ts2`).
 *   2. Cross-Step Prior-Loop Gated Flow (`h_prev`, `has_prev` -> `v`, `h_next`) in ONNX/WASM fallback
 *      (37.28 MiB deduplicated INT8 ONNX vs v7's 44.3 MiB, running elastic `K_enc = 2` -> 12L!).
 *   3. Calibrated default temperature (`T = 0.38`) tuned to v8's richer looped expressiveness.
 */

import {
  buildDualBand2DRoPEV7,
  buildMusicalGraphEdgesV7,
  buildOpuslinV7Windows,
  buildStreamingPartialPred12V7,
  buildWindowPhraseInputsV7,
  commitStreamingWindowPred12V7,
  decodeOpuslinV7Performance,
  extractOpuslinV7Features,
  finalizeOpuslinV7Pedals,
  gatherWindowNoteMacroV7,
  OPUSLIN_V7_BAR_FEATURE_DIM,
  OPUSLIN_V7_BAR_TARGET_DIM,
  OPUSLIN_V7_CRITIC_IN_DIM,
  OPUSLIN_V7_ENC_DIM,
  OPUSLIN_V7_FEATURE_DIM,
  OPUSLIN_V7_MACRO_COND_DIM,
  OPUSLIN_V7_MACRO_DIM,
  OPUSLIN_V7_MACRO_RAW_DIM,
  OPUSLIN_V7_MAX_BARS,
  OPUSLIN_V7_MAX_WIN_PHRASES,
  OPUSLIN_V7_NUM_EDGES,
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
import type { ModelScore, Progress } from './types';

export type OpuslinV8Extracted = ReturnType<typeof extractOpuslinV7Features>;

export {
  buildDualBand2DRoPEV7 as buildDualBand2DRoPEV8,
  buildMusicalGraphEdgesV7 as buildMusicalGraphEdgesV8,
  buildOpuslinV7Windows as buildOpuslinV8Windows,
  buildStreamingPartialPred12V7 as buildStreamingPartialPred12V8,
  buildWindowPhraseInputsV7 as buildWindowPhraseInputsV8,
  commitStreamingWindowPred12V7 as commitStreamingWindowPred12V8,
  decodeOpuslinV7Performance as decodeOpuslinV8Performance,
  extractOpuslinV7Features as extractOpuslinV8Features,
  finalizeOpuslinV7Pedals as finalizeOpuslinV8Pedals,
  gatherWindowNoteMacroV7 as gatherWindowNoteMacroV8,
  OPUSLIN_V7_BAR_FEATURE_DIM as OPUSLIN_V8_BAR_FEATURE_DIM,
  OPUSLIN_V7_BAR_TARGET_DIM as OPUSLIN_V8_BAR_TARGET_DIM,
  OPUSLIN_V7_CRITIC_IN_DIM as OPUSLIN_V8_CRITIC_IN_DIM,
  OPUSLIN_V7_ENC_DIM as OPUSLIN_V8_ENC_DIM,
  OPUSLIN_V7_FEATURE_DIM as OPUSLIN_V8_FEATURE_DIM,
  OPUSLIN_V7_MACRO_COND_DIM as OPUSLIN_V8_MACRO_COND_DIM,
  OPUSLIN_V7_MACRO_DIM as OPUSLIN_V8_MACRO_DIM,
  OPUSLIN_V7_MACRO_RAW_DIM as OPUSLIN_V8_MACRO_RAW_DIM,
  OPUSLIN_V7_MAX_BARS as OPUSLIN_V8_MAX_BARS,
  OPUSLIN_V7_MAX_WIN_PHRASES as OPUSLIN_V8_MAX_WIN_PHRASES,
  OPUSLIN_V7_NUM_EDGES as OPUSLIN_V8_NUM_EDGES,
  OPUSLIN_V7_NUM_STYLES as OPUSLIN_V8_NUM_STYLES,
  OPUSLIN_V7_PHRASE_COND_DIM as OPUSLIN_V8_PHRASE_COND_DIM,
  OPUSLIN_V7_PHRASE_DIM as OPUSLIN_V8_PHRASE_DIM,
  OPUSLIN_V7_PHRASE_TARGET_DIM as OPUSLIN_V8_PHRASE_TARGET_DIM,
  OPUSLIN_V7_STYLE_DIM as OPUSLIN_V8_STYLE_DIM,
  OPUSLIN_V7_TARGET_DIM as OPUSLIN_V8_TARGET_DIM,
  OPUSLIN_V7_WINDOW_LEN as OPUSLIN_V8_WINDOW_LEN,
  type OpuslinV7RawResult as OpuslinV8RawResult,
  type StreamingTempoAnchor,
};

const RESIDUAL_SCALE_V8 = [2.2, 3.6, 2.0, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.0, 2.8, 2.4] as const;

export const OPUSLIN_V8_TS4 = [0.0, 0.037187417443933266, 0.13238720610040242, 0.3760986650609635, 1.0] as const;
export const OPUSLIN_V8_TS2 = [0.0, 0.13238720610040242, 1.0] as const;
export const OPUSLIN_V8_DEFAULT_TEMP = 0.38;

// Exact 16 disentangled 32-D style prototypes exported from OpuslinRubato v8 (`style_protos_v8.json`).
const STYLE_PROTOS_V8: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0.35, 1.45, 1.35, -0.25, 0.95, 0.55, 0.65, 0.9, 0.12182, 0.07238, 0.14965, -0.17118, -0.07755, -0.11277, 0.00647, 0.00469, 0.02184, 0.14644, -0.08567, -0.01066, -0.04019, 0.08156, 0.0075, 0.03639, 0.07931, -0.06533, -0.09892, -0.09629, -0.01268, 0.09998, -0.11467, 0.05073],
  [1.15, 1.4, 0.7, 0.75, 0.3, -0.25, 0.2, 0.75, 0.02459, 0.07477, 0.12423, 0.11414, 0.02866, 0.00516, 0.03699, 0.11527, -0.11473, 0.01865, -0.02672, 0.05813, 0.06162, 0.07666, 0.00115, -0.05372, -0.03695, 0.06247, -0.14561, -0.06156, -0.01552, 0.23637, -0.06878, -0.09729],
  [0.1, -0.45, -0.65, 0.3, -0.85, -1.35, -1.45, -0.65, -0.04275, 0.04855, 0.08579, 0.03536, -0.06083, 0.06604, -0.08457, -0.0015, -0.20945, 0.03009, 0.02614, 0.00167, -0.03627, 0.07264, -0.09427, 0.13155, 0.04798, 0.07328, 0.01582, -0.04805, -0.02022, 0.04553, -0.07433, 0.10069],
  [0.65, 1.15, 0.55, 1.35, 0.2, 0.15, 0.4, 0.65, -0.09605, -0.03588, 0.12081, 0.05649, -0.03741, -0.05619, -0.18783, 0.03655, 0.06903, 0.00626, -0.10744, 0.01415, 0.04861, 0.09569, 0.12325, 0.02059, 0.00728, -0.07229, -0.12122, -0.06154, -0.05479, 0.01354, -0.00536, -0.05754],
  [0.9, 1.05, 0.85, -1.15, 0.4, 0.75, 0.75, 0.35, -0.27146, -0.09651, 0.04991, 0.09949, 0.00016, -0.08071, 0.05864, 0.01477, 0.03025, 0.03593, -0.11591, -0.04918, 0.11369, 0.06473, -0.07114, 0.02733, 0.04671, 0.06168, 0.02166, -0.05206, 0.14399, 0.10974, -0.08222, -0.02979],
  [-0.2, 0.45, 0.95, -0.2, 1.35, 0.95, 0.45, 1.25, 0.06939, -0.00172, 0.16369, -0.00182, 0.12769, 0.10936, 0.13415, 0.01383, 0.35905, 0.04409, -0.14622, -0.05478, -0.09361, 0.19761, 0.09215, -0.08635, 0.06553, -0.03641, -0.22316, 0.12359, 0.04802, 0.00141, 0.06039, 0.03961],
  [0.25, -0.1, -1.25, 0.55, -0.95, -0.55, -0.5, 0.15, -0.05411, 0.07379, 0.13916, 0.05137, 0.03859, -0.01316, -0.06608, 0.01602, 0.03434, 0.09737, -0.03075, 0.02055, -0.1338, 0.02551, -0.08244, 0.02731, 0.01904, 0.03582, -0.02413, -0.03233, 0.08084, 0.00741, -0.00167, -0.08193],
  [0.15, 0.2, 0.55, -0.15, 0.75, 0.85, 0.55, 0.55, -0.04666, 0.00377, 0.10967, 0.03507, -0.17172, 0.10373, 0.03167, 0.20689, 0.0957, 0.01906, -0.11337, -0.03982, 0.0358, -0.13442, -0.0707, 0.0232, 0.04938, -0.08009, -0.17904, -0.05655, 0.14071, 0.04519, -0.04731, -0.02511],
  [0.3, 0.55, 1.1, -0.95, 1.1, 1.25, 0.8, 0.6, 0.01435, -0.17009, 0.11072, 0.07677, -0.06204, 0.05646, 0.09603, 0.03202, 0.11327, 0.16207, -0.10755, -0.03804, 0.05012, 0.04051, -0.03391, 0.03586, 0.02719, -0.00243, 0.02099, -0.08344, -0.046, 0.08242, 0.13578, -0.24243],
  [0.85, 1.1, 0.6, -0.55, 0.25, 0.65, 0.65, -0.15, -0.00592, 0.00825, -0.10421, 0.1186, 0.04635, -0.09597, 0.12939, 0.06827, 0.13295, 0.05569, -0.05515, -0.01008, -0.01122, 0.08024, 0.00417, 0.22986, 0.0094, -0.06284, -0.18979, -0.14278, -0.01193, 0.04981, -0.08035, -0.0655],
  [-0.35, -0.55, -0.55, 0.15, -0.45, -0.45, -0.85, 0.25, -0.01872, 0.04946, 0.02633, 0.093, -0.04885, 0.00506, -0.05033, 0.06067, 0.11026, 0.02177, -0.03346, -0.01986, 0.0246, -0.04214, -0.05701, 0.05883, 0.14802, 0.17394, 0.00479, -0.11993, -0.09073, 0.09804, -0.01096, 0.01354],
  [-0.15, -0.2, -0.25, 0.65, -0.4, -1.05, -0.95, -0.35, -0.076, 0.05652, -0.00426, 0.03328, 0.00627, -0.09702, -0.11175, 0.04542, -0.16543, 0.04954, -0.11371, -0.07334, -0.00958, -0.10305, 0.00225, -0.01838, 0.06355, 0.16583, -0.13812, 0.00211, 0.06269, 0.01952, 0.00368, 0.01892],
  [-1.35, -0.15, 0.85, -0.25, 0.9, 0.7, 1.35, 0.45, 0.00951, -0.17261, 0.04572, -0.07602, -0.02747, -0.03285, 0.02537, 0.04212, 0.29346, -0.02906, 0.06109, 0.0654, -0.01782, 0.04254, 0.04977, -0.00921, -0.06657, -0.11071, 0.03181, -0.08718, 0.01494, -0.01296, -0.11507, -0.05867],
  [-0.85, 0.15, 0.3, 0.1, 0.35, -0.25, -0.35, 0.8, -0.00026, -0.13433, 0.06354, 0.00527, 0.00874, 0.00899, -0.03348, 0.04599, 0.0184, 0.00997, 0.01021, -0.00912, -0.07336, 0.03629, 0.01555, 0.00703, 0.03551, 0.09917, -0.10655, -0.04052, 0.03915, 0.02397, -0.10723, 0.03015],
  [-0.1, 0.15, -0.55, 0.0, 0.45, 0.65, 0.55, 1.3, 0.11245, 0.06091, 0.18717, -0.0632, 0.09315, -0.02106, -0.08153, 0.03889, 0.10103, -0.05285, 0.05535, 0.04103, -0.07456, -0.07347, 0.21761, 0.01909, -0.11994, -0.02164, -0.12061, -0.15867, 0.21326, 0.04356, 0.04271, 0.0402],
];

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export function getStyleLatentV8(styleId: number, customZ?: Float32Array): Float32Array {
  if (customZ && customZ.length === OPUSLIN_V7_STYLE_DIM) return customZ;
  const sid = clamp(Math.round(styleId), 0, OPUSLIN_V7_NUM_STYLES - 1);
  return Float32Array.from(STYLE_PROTOS_V8[sid]);
}

function clampPred12V8(muFinal: Float32Array, x: Float32Array, L: number): Float32Array {
  const out = new Float32Array(L * OPUSLIN_V7_TARGET_DIM);
  for (let i = 0; i < L; i++) {
    const off = i * OPUSLIN_V7_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V7_TARGET_DIM; c++) {
      let val = muFinal[off + c] + x[off + c] / RESIDUAL_SCALE_V8[c];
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

interface ScoreV8Cache {
  key: string;
  extracted: OpuslinV8Extracted;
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

let cachedV8: ScoreV8Cache | null = null;

function scoreCacheKeyV8(score: ModelScore): string {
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
  return `v8|${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}

function getOrBuildScoreV8Cache(score: ModelScore, styledKey: string): ScoreV8Cache {
  const key = scoreCacheKeyV8(score);
  if (cachedV8 && cachedV8.key === key) {
    if (styledKey && cachedV8.styledKey !== styledKey) {
      cachedV8.styledKey = styledKey;
      cachedV8.styledBarCtx = null;
      cachedV8.styledMacroPlan = null;
      cachedV8.styledTempoBias = 0;
      cachedV8.styledFlowCtx.fill(null);
      cachedV8.styledMu.fill(null);
    }
    return cachedV8;
  }

  const extracted = extractOpuslinV7Features(score);
  const windows = buildOpuslinV7Windows(score.notes.length);
  cachedV8 = {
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
  return cachedV8;
}

export interface OpuslinV8Options {
  styleId?: number;
  cfgScale?: number;
  temperature?: number;
  steps?: 2 | 4;
  zStyle?: Float32Array;
  onPartial?: (partial: OpuslinV7RawResult, doneWindows: number, totalWindows: number, readyNotes: number) => void;
  helperPorts?: MessagePort[];
}

export interface OpuslinV8WindowJob {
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

let sharedGraphEdgeBufV8: Float32Array | null = null;
function getGraphEdgeScratchV8(L: number): Float32Array {
  const need = OPUSLIN_V7_NUM_EDGES * L * L;
  if (!sharedGraphEdgeBufV8 || sharedGraphEdgeBufV8.length < need) {
    sharedGraphEdgeBufV8 = new Float32Array(Math.max(need, OPUSLIN_V7_NUM_EDGES * OPUSLIN_V7_WINDOW_LEN * OPUSLIN_V7_WINDOW_LEN));
  }
  return sharedGraphEdgeBufV8;
}

/**
 * Evaluate a single `[start, end)` window on WASM/ONNX with v8's Cross-Step State Gate (`h_prev`, `has_prev`).
 */
export async function runOpuslinV8SingleWindow(
  job: OpuslinV8WindowJob,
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
  const ts = steps === 4 ? OPUSLIN_V8_TS4 : OPUSLIN_V8_TS2;

  const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV7(phraseId, start, end);
  const { cos, sin } = buildDualBand2DRoPEV7(score.notes, features, start, end);
  const edges = buildMusicalGraphEdgesV7(gid, features, noteBarIdx, winPhraseIdx, start, end, getGraphEdgeScratchV8(L));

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
    let hPrevTensor: Tensor = float(new Float32Array(L * OPUSLIN_V7_ENC_DIM), [1, L, OPUSLIN_V7_ENC_DIM]);
    try {
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V7_TARGET_DIM]);
        const tTensor = float([ts[sIdx]], [1]);
        const hasPrevTensor = float([sIdx > 0 ? 1.0 : 0.0], [1]);
        const fOut = await run('flow', {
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
        xTensor.dispose();
        tTensor.dispose();
        hasPrevTensor.dispose();
        fOut.v.dispose();
        hPrevTensor.dispose();
        hPrevTensor = fOut.h_next;
        onStep?.();
      }
    } finally {
      hPrevTensor.dispose();
      fctxTensor.dispose();
    }

    return clampPred12V8(muFinal, x, L);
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
 * Run OpuslinRubato v8 on WASM / ONNX Runtime with progressive `512 -> 1024` streaming,
 * elastic `K_enc = 2` (12L), Cross-Step Gated Flow, and optional multi-core helper worker pool.
 */
export async function opuslinPerformerV8(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  options: OpuslinV8Options = {},
): Promise<OpuslinV7RawResult> {
  const n = score.notes.length;
  if (!n) return { notes: [], pedals: [] };

  const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V7_NUM_STYLES - 1);
  const zStyleArr = getStyleLatentV8(styleId, options.zStyle);
  const isStyled = styleId !== 0 || Boolean(options.zStyle);
  const effCfg = isStyled ? clamp(options.cfgScale ?? 1.35, 1.0, 2.5) : 1.0;
  const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
  const steps: 2 | 4 = (options.steps ?? 2) >= 4 ? 4 : 2;
  const temp = options.temperature ?? OPUSLIN_V8_DEFAULT_TEMP;
  const ts = steps === 4 ? OPUSLIN_V8_TS4 : OPUSLIN_V8_TS2;

  const styledKey = isStyled ? (options.zStyle ? Array.from(options.zStyle.slice(0, 6)).join(',') : String(styleId)) : '';
  const cache = getOrBuildScoreV8Cache(score, styledKey);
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
    // 1. Level-1 Looped Whole-Piece Interpretation Planner (1+2x4+1 = 10 eff. layers)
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
      const edges = buildMusicalGraphEdgesV7(gid, features, noteBarIdx, winPhraseIdx, start, end, getGraphEdgeScratchV8(L));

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
      let hPrevTensor: Tensor = float(new Float32Array(L * OPUSLIN_V7_ENC_DIM), [1, L, OPUSLIN_V7_ENC_DIM]);

      try {
        for (let sIdx = 0; sIdx < steps; sIdx++) {
          const dt = ts[sIdx + 1] - ts[sIdx];
          const xTensor = float(x, [1, L, OPUSLIN_V7_TARGET_DIM]);
          const tTensor = float([ts[sIdx]], [1]);
          const hasPrevTensor = float([sIdx > 0 ? 1.0 : 0.0], [1]);
          const fOut = await run('flow', {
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
          xTensor.dispose();
          tTensor.dispose();
          hasPrevTensor.dispose();
          fOut.v.dispose();
          hPrevTensor.dispose();
          hPrevTensor = fOut.h_next;
          doneWork++;
          progress(doneWork, totalWork);
        }
      } finally {
        hPrevTensor.dispose();
        fctxTensor.dispose();
      }

      rcTensor.dispose();
      rsTensor.dispose();
      geTensor.dispose();

      return clampPred12V8(muFinal, x, L);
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
