/**
 * Dedicated zero-ONNX WebGPU (WGSL) inference engine for OpuslinRubato v11
 * (~32.8M Deployed Generator + ~1.08M Browser MacroCriticV11 + ~2.15M Looped CriticV11,
 *  compact `ORV11` flat W8 binary <= 38.5 MiB, magic `"OR11"` = `0x3131524F`).
 *
 * Architectural Upgrades over `rubatoWebGpuV10.ts`:
 *   1. **Level-1A/1B/1C Generative Whole-Piece Macro-Flow (`d=256, 2L, iMF dt_span`) +
 *      Browser `OpuslinMacroCriticV11` (`in=144, d=128, 1+2x2+1=6L`, `bar3` Graph) Best-of-16**:
 *      Batches `16 x M` whole-piece macro arcs in ONE GPU pass (`~20 ms` ONCE/piece!) using
 *      piece-relative top-15% cadence/climax anchors (`col 104 >= 0.85 || col 105 >= 0.85`),
 *      ranked directly in browser by `MacroCriticV11`!
 *   2. **Level-2 Slimmed Looped PhraseArchitect (`note_in=176, d=192, heads=6, ffn=384, 1+2x3+1=8L`)**:
 *      `PHRASE_COND_DIM = 224` (`14 * 16`).
 *   3. **Level-3 Huginn `1+4+1` Sandwich Looped 8-Edge ScoreEncoder (`in=176, d=384, K=1..6 -> 6..26L`)**:
 *      Adds direct `climax_note_gate` + `climax_stretch_gain` tempo breathing fusion into `mu[:, 1]`
 *      AND **Zero-Byte `LoopCD`** (`mu_cd = clamp_perf(mu_K + gamma * (mu_K - mu_1))`).
 *   4. **Level-4 8-Edge Cross-Step Gated + Improved MeanFlow (`iMF` `dt_span`) + PianoFlow 256-Note
 *      Causal Prefix-Inpainting (`f.pproj: 13 -> 384`, `k_pad = 16`) Flow Head**:
 *      Conditions Window `w` directly on Window `w-1`'s committed overlap `pred12[0..256]` as
 *      clamped `t=1` residual + 1-bit `inpaint_mask`, eliminating cross-window seam disagreement!
 *   5. **Level-5 Looped Multi-Scale `OpuslinCriticV11` (`in=208 = 176 + 12 + 20, d=192, 1+2x2+1=6L`)**
 *      + 3-Tier Adaptive Chunked Pacing + 0.0 ms Zero-Seam Streaming Lock (`lockEndNote = 256`,
 *      pinned `streamBestK`) + full `runRawParity(...)` verification hook!
 */

import {
  blendWindowPred12V11,
  buildDualBand2DRoPEFromArraysV11,
  buildDualBand2DRoPEV11,
  buildOpuslinV11Windows,
  buildStreamingPartialPred12V11,
  buildWindowPhraseInputsV11,
  commitStreamingWindowPred12V11,
  computeBarThemeRootsV11,
  computePrefixInpaintLenV11,
  computePriorCfgV11,
  decodeOpuslinV11Performance,
  extractOpuslinV11Features,
  getStyleLatentV11,
  isBarCadenceAnchorV11,
  normalizePred12ByWeightSumV11,
  OPUSLIN_V11_BAR_FEATURE_DIM,
  OPUSLIN_V11_BAR_TARGET_DIM,
  OPUSLIN_V11_CRITIC_DIM,
  OPUSLIN_V11_CRITIC_IN_DIM,
  OPUSLIN_V11_DEFAULT_CFG_SCALE,
  OPUSLIN_V11_DEFAULT_MACRO_BEST_OF,
  OPUSLIN_V11_DEFAULT_MACRO_TEMP,
  OPUSLIN_V11_DEFAULT_TEMP,
  OPUSLIN_V11_ENC_DIM,
  OPUSLIN_V11_FEATURE_DIM,
  OPUSLIN_V11_GLOBAL_TEMPO_BIAS_MAX,
  OPUSLIN_V11_MACRO_COND_DIM,
  OPUSLIN_V11_MACRO_CRITIC_DIM,
  OPUSLIN_V11_MACRO_CRITIC_IN_DIM,
  OPUSLIN_V11_MACRO_DIM,
  OPUSLIN_V11_MACRO_FLOW_DIM,
  OPUSLIN_V11_MACRO_RAW_DIM,
  OPUSLIN_V11_MAX_BARS,
  OPUSLIN_V11_MAX_WIN_PHRASES,
  OPUSLIN_V11_NUM_BAR_EDGES,
  OPUSLIN_V11_NUM_EDGES,
  OPUSLIN_V11_NUM_STYLES,
  OPUSLIN_V11_PHRASE_COND_DIM,
  OPUSLIN_V11_PHRASE_DIM,
  OPUSLIN_V11_PHRASE_TARGET_DIM,
  OPUSLIN_V11_STYLE_DIM,
  OPUSLIN_V11_TARGET_DIM,
  OPUSLIN_V11_WINDOW_LEN,
  scoreCacheKeyV11,
  type OpuslinV11RawResult,
  type StreamingTempoAnchor,
} from './opuslinPerformerV11';
import type { ModelScore, Progress } from './types';

export const MAGIC_ORV11 = 0x3131524f; // "OR11" little-endian (ORV11 binary header!)
const WINDOW_LEN = OPUSLIN_V11_WINDOW_LEN; // 1024
const DEFAULT_TEMP = OPUSLIN_V11_DEFAULT_TEMP; // 0.55
const DEFAULT_MACRO_TEMP = OPUSLIN_V11_DEFAULT_MACRO_TEMP; // 0.35
const DEFAULT_CFG_SCALE = OPUSLIN_V11_DEFAULT_CFG_SCALE; // 1.45
const UNIFORM_STRIDE = 256;
const MAX_DISPATCH_SLOTS = 4096;
const MAX_BEST_OF = 4;
const MAX_MACRO_BEST_OF = 16;

interface TensorDesc {
  off: number;
  len: number;
  dtype: 'f32' | 'i8';
  shape: number[];
  k_pad?: number;
}

interface Orv11Header {
  config: {
    version: number;
    magic_label?: string;
    feature_dim: number;
    bar_feature_dim: number;
    target_dim: number;
    bar_target_dim: number;
    phrase_target_dim: number;
    style_dim: number;
    num_graph_edges: number;
    num_bar_graph_edges: number;
    global_tempo_bias_max?: number;
    d_macro: number;
    macro_cond_dim: number;
    macro_pre_layers: number;
    macro_core_layers: number;
    macro_coda_layers: number;
    macro_max_loops: number;
    macro_default_loops: number;
    macro_gate_rank: number;
    macro_heads: number;
    macro_pre_kernels: number[];
    macro_core_kernels: number[];
    macro_coda_kernels: number[];
    has_macro_flow: boolean;
    macro_flow_dim: number;
    macro_flow_layers: number;
    macro_flow_heads: number;
    macro_flow_kernels: number[];
    macro_residual_scale: number[];
    macro_flow_ts2: number[];
    has_macro_critic: boolean;
    macro_critic_in_dim: number;
    macro_critic_d: number;
    macro_critic_heads: number;
    macro_critic_pre_layers: number;
    macro_critic_core_layers: number;
    macro_critic_coda_layers: number;
    macro_critic_max_loops: number;
    macro_critic_default_loops: number;
    macro_critic_gate_rank: number;
    macro_critic_pre_kernels: number[];
    macro_critic_core_kernels: number[];
    macro_critic_coda_kernels: number[];
    d_phrase: number;
    phrase_cond_dim: number;
    phrase_pre_layers: number;
    phrase_core_layers: number;
    phrase_coda_layers: number;
    phrase_max_loops: number;
    phrase_default_loops: number;
    phrase_gate_rank: number;
    phrase_heads: number;
    d_model: number;
    enc_pre_layers: number;
    enc_core_layers: number;
    enc_coda_layers: number;
    enc_max_loops: number;
    enc_default_loops: number;
    enc_gate_rank: number;
    enc_heads: number;
    enc_pre_kernels: number[];
    enc_core_kernels: number[];
    enc_coda_kernels: number[];
    loop_cd_gamma?: number;
    flow_dim: number;
    flow_layers: number;
    flow_heads: number;
    flow_gate_rank: number;
    flow_kernels: number[];
    has_prefix_inpaint?: boolean;
    has_imf_dt_embed?: boolean;
    window_len: number;
    has_critic: boolean;
    critic_in_dim: number;
    critic_d: number;
    critic_pre_layers: number;
    critic_core_layers: number;
    critic_coda_layers: number;
    critic_max_loops: number;
    critic_default_loops: number;
    critic_gate_rank: number;
    critic_pre_kernels: number[];
    critic_core_kernels: number[];
    critic_coda_kernels: number[];
    residual_scale: number[];
    flow_ts4: number[];
    flow_ts2: number[];
  };
  tensors: Record<string, TensorDesc>;
}

interface CpuLinearW8 {
  w: Int8Array;
  s: Float32Array;
  b: Float32Array;
  n: number;
  k: number;
  kPad: number;
}

interface CpuLinearF32 {
  w: Float32Array;
  b: Float32Array;
  n: number;
  k: number;
}

interface LoopedLayerStep {
  prefix: string;
  kernel: number;
  gated: boolean;
  filmOff: number;
  loopIdx: number;
  saveH0After: boolean;
  anchorBeforeLoop: number;
  captureLoop1After: boolean;
}

interface LoopedLayerPlanConfig {
  stackPrefix: string;
  dim: number;
  filmBaseOff: number;
  nPre: number;
  nCore: number;
  nCoda: number;
  maxLoops: number;
  loops: number;
  useConv: boolean;
  preKernels?: readonly number[];
  coreKernels?: readonly number[];
  codaKernels?: readonly number[];
  captureLoop1?: boolean;
}

interface LoopedLayerStepDispatchConfig {
  stackPrefix: string;
  dim: number;
  heads: number;
  gateRank: number;
  useConv: boolean;
  xOff: number;
  hOff: number;
  h0Off: number;
  d0Off: number;
  t1Off: number;
  t2Off: number;
  cosOff: number;
  sinOff: number;
  ropeInAct: boolean;
  loopInjOff?: number;
  useEbias: boolean;
  graphMode: 'none' | 'bar3' | 'note8';
}

type LoopedStackConfig = LoopedLayerPlanConfig & LoopedLayerStepDispatchConfig;

function buildLoopedLayerPlan(spec: LoopedLayerPlanConfig): LoopedLayerStep[] {
  const {
    stackPrefix,
    dim: D,
    filmBaseOff,
    nPre,
    nCore,
    nCoda,
    maxLoops,
    loops,
    useConv,
    preKernels,
    coreKernels,
    codaKernels,
    captureLoop1 = false,
  } = spec;
  const plan: LoopedLayerStep[] = [];
  const coreStride = (useConv ? 7 : 6) * D;

  for (let i = 0; i < nPre; i++) {
    plan.push({
      prefix: `${stackPrefix}.pre${i}`,
      kernel: preKernels ? preKernels[i] : 0,
      gated: false,
      filmOff: filmBaseOff + i * 4 * D,
      loopIdx: 0,
      saveH0After: i === nPre - 1,
      anchorBeforeLoop: -1,
      captureLoop1After: false,
    });
  }

  const coreBase = filmBaseOff + nPre * 4 * D;
  for (let k = 0; k < loops; k++) {
    for (let i = 0; i < nCore; i++) {
      plan.push({
        prefix: `${stackPrefix}.c${i}`,
        kernel: coreKernels ? coreKernels[i] : 0,
        gated: true,
        filmOff: coreBase + (k * nCore + i) * coreStride,
        loopIdx: k,
        saveH0After: false,
        anchorBeforeLoop: k > 0 && i === 0 ? k : -1,
        captureLoop1After: captureLoop1 && k === 0 && i === nCore - 1,
      });
    }
  }

  const codaBase = coreBase + maxLoops * nCore * coreStride;
  for (let i = 0; i < nCoda; i++) {
    plan.push({
      prefix: `${stackPrefix}.cod${i}`,
      kernel: codaKernels ? codaKernels[i] : 0,
      gated: false,
      filmOff: codaBase + i * 4 * D,
      loopIdx: 0,
      saveH0After: false,
      anchorBeforeLoop: -1,
      captureLoop1After: false,
    });
  }

  return plan;
}

// ============================================================================
// WGSL Compute Shaders (ORV11: MacroFlow + MacroCritic(144) + Phrase(192) +
// Huginn 1+4+1 + LoopCD + Prefix-Inpainting + Critic(208))
// ============================================================================

const WGSL_COMMON = /* wgsl */ `
struct Params {
  p0: u32, p1: u32, p2: u32, p3: u32,
  p4: u32, p5: u32, p6: u32, p7: u32,
  p8: u32, p9: u32, p10: u32, p11: u32,
  f0: f32, f1: f32, f2: f32, f3: f32,
};

@group(0) @binding(0) var<storage, read> W: array<u32>;
@group(0) @binding(1) var<storage, read_write> A: array<f32>;
@group(0) @binding(2) var<uniform> U: Params;

fn wf(idx: u32) -> f32 {
  return bitcast<f32>(W[idx]);
}

fn silu(x: f32) -> f32 {
  return x / (1.0 + exp(-x));
}

fn softplus(x: f32) -> f32 {
  return select(log(1.0 + exp(x)), x, x > 20.0);
}
`;

const WGSL_COMMON_V4 = /* wgsl */ `
struct Params {
  p0: u32, p1: u32, p2: u32, p3: u32,
  p4: u32, p5: u32, p6: u32, p7: u32,
  p8: u32, p9: u32, p10: u32, p11: u32,
  f0: f32, f1: f32, f2: f32, f3: f32,
};

@group(0) @binding(0) var<storage, read> W: array<u32>;
@group(0) @binding(1) var<storage, read_write> A4: array<vec4<f32>>;
@group(0) @binding(2) var<uniform> U: Params;

fn wf(idx: u32) -> f32 {
  return bitcast<f32>(W[idx]);
}

fn wf4(idx: u32) -> vec4<f32> {
  return vec4<f32>(wf(idx), wf(idx + 1u), wf(idx + 2u), wf(idx + 3u));
}

fn silu4(x: vec4<f32>) -> vec4<f32> {
  return x / (vec4<f32>(1.0) + exp(-x));
}
`;

function buildWgslW8Linear(useF16: boolean, maxWorkgroupStorageBytes = 16384): string {
  const f16Enable = useF16 ? 'enable f16;\n' : '';
  const vT = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const zeroV = useF16 ? 'vec4<f16>(0.0h)' : 'vec4<f32>(0.0)';
  const castX = useF16 ? 'vec4<f16>' : '';
  const unpackW = useF16 ? 'vec4<f16>(unpack4x8snorm(wv))' : 'unpack4x8snorm(wv)';
  const accAdd = (i: number) => (useF16 ? `acc${i} += vec4<f32>(t${i});` : `acc${i} += t${i};`);
  const kTile4 = !useF16 && maxWorkgroupStorageBytes < 18432 ? 4 : 8;
  const tileStride = kTile4 + 1;
  const tileLen = 64 * tileStride;
  const kMask = kTile4 - 1;
  const rShift = kTile4 === 4 ? 2 : 3;
  const loadSteps = kTile4 === 4 ? 2 : 4;
  const rowStep = kTile4 === 4 ? 32 : 16;

  return /* wgsl */ `
${f16Enable}${WGSL_COMMON_V4}

var<workgroup> tileX: array<${vT}, ${tileLen}>;
var<workgroup> tileW: array<${vT}, ${tileLen}>;

@compute @workgroup_size(16, 8, 1)
fn main(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
) {
  let M = U.p0;
  let N = U.p1;
  let K = U.p2;
  let mode = U.p3;
  let x_off4 = U.p4 >> 2u;
  let out_off4 = U.p5 >> 2u;
  let w_off = U.p6;
  let s_off = U.p7;
  let b_off = U.p8;
  let aux_off4 = U.p9 >> 2u;

  let K4 = K >> 2u;
  let N4 = N >> 2u;
  let m_base = (wgid.y + U.p10) * 64u;
  let n_base = wgid.x * 64u;
  let lx = lid.x;
  let ly = lid.y;
  let tid = ly * 16u + lx;

  var acc0 = vec4<f32>(0.0);
  var acc1 = vec4<f32>(0.0);
  var acc2 = vec4<f32>(0.0);
  var acc3 = vec4<f32>(0.0);
  var acc4 = vec4<f32>(0.0);
  var acc5 = vec4<f32>(0.0);
  var acc6 = vec4<f32>(0.0);
  var acc7 = vec4<f32>(0.0);

  let k_sub = tid & ${kMask}u;
  let r_base = tid >> ${rShift}u;
  let mr = ly * 8u;
  let nr = lx * 4u;

  for (var kt = 0u; kt < K4; kt += ${kTile4}u) {
    let kg = kt + k_sub;
    let k_valid = kg < K4;

    for (var s = 0u; s < ${loadSteps}u; s++) {
      let row = r_base + s * ${rowStep}u;
      let mg = m_base + row;
      var xv = ${zeroV};
      if (k_valid && mg < M) {
        xv = ${castX}(A4[x_off4 + mg * K4 + kg]);
      }
      tileX[row * ${tileStride}u + k_sub] = xv;

      let ng = n_base + row;
      var wv_f = ${zeroV};
      if (k_valid && ng < N) {
        let wv = W[w_off + ng * K4 + kg];
        wv_f = ${unpackW};
      }
      tileW[row * ${tileStride}u + k_sub] = wv_f;
    }

    workgroupBarrier();

    var t0 = ${zeroV};
    var t1 = ${zeroV};
    var t2 = ${zeroV};
    var t3 = ${zeroV};
    var t4 = ${zeroV};
    var t5 = ${zeroV};
    var t6 = ${zeroV};
    var t7 = ${zeroV};

    for (var kk = 0u; kk < ${kTile4}u; kk++) {
      let w0 = tileW[(nr + 0u) * ${tileStride}u + kk];
      let w1 = tileW[(nr + 1u) * ${tileStride}u + kk];
      let w2 = tileW[(nr + 2u) * ${tileStride}u + kk];
      let w3 = tileW[(nr + 3u) * ${tileStride}u + kk];

      let wk0 = ${vT}(w0.x, w1.x, w2.x, w3.x);
      let wk1 = ${vT}(w0.y, w1.y, w2.y, w3.y);
      let wk2 = ${vT}(w0.z, w1.z, w2.z, w3.z);
      let wk3 = ${vT}(w0.w, w1.w, w2.w, w3.w);

      let x0 = tileX[(mr + 0u) * ${tileStride}u + kk];
      t0 = fma(${vT}(x0.x), wk0, fma(${vT}(x0.y), wk1, fma(${vT}(x0.z), wk2, fma(${vT}(x0.w), wk3, t0))));
      let x1 = tileX[(mr + 1u) * ${tileStride}u + kk];
      t1 = fma(${vT}(x1.x), wk0, fma(${vT}(x1.y), wk1, fma(${vT}(x1.z), wk2, fma(${vT}(x1.w), wk3, t1))));
      let x2 = tileX[(mr + 2u) * ${tileStride}u + kk];
      t2 = fma(${vT}(x2.x), wk0, fma(${vT}(x2.y), wk1, fma(${vT}(x2.z), wk2, fma(${vT}(x2.w), wk3, t2))));
      let x3 = tileX[(mr + 3u) * ${tileStride}u + kk];
      t3 = fma(${vT}(x3.x), wk0, fma(${vT}(x3.y), wk1, fma(${vT}(x3.z), wk2, fma(${vT}(x3.w), wk3, t3))));
      let x4 = tileX[(mr + 4u) * ${tileStride}u + kk];
      t4 = fma(${vT}(x4.x), wk0, fma(${vT}(x4.y), wk1, fma(${vT}(x4.z), wk2, fma(${vT}(x4.w), wk3, t4))));
      let x5 = tileX[(mr + 5u) * ${tileStride}u + kk];
      t5 = fma(${vT}(x5.x), wk0, fma(${vT}(x5.y), wk1, fma(${vT}(x5.z), wk2, fma(${vT}(x5.w), wk3, t5))));
      let x6 = tileX[(mr + 6u) * ${tileStride}u + kk];
      t6 = fma(${vT}(x6.x), wk0, fma(${vT}(x6.y), wk1, fma(${vT}(x6.z), wk2, fma(${vT}(x6.w), wk3, t6))));
      let x7 = tileX[(mr + 7u) * ${tileStride}u + kk];
      t7 = fma(${vT}(x7.x), wk0, fma(${vT}(x7.y), wk1, fma(${vT}(x7.z), wk2, fma(${vT}(x7.w), wk3, t7))));
    }

    ${accAdd(0)}
    ${accAdd(1)}
    ${accAdd(2)}
    ${accAdd(3)}
    ${accAdd(4)}
    ${accAdd(5)}
    ${accAdd(6)}
    ${accAdd(7)}

    workgroupBarrier();
  }

  let ng0 = n_base + nr;
  if (ng0 >= N) { return; }
  let ng4 = ng0 >> 2u;
  let sc = wf4(s_off + ng0);
  let bi = wf4(b_off + ng0);
  let m0 = m_base + mr;

  if (mode == 0u) {
    if (m0 + 0u < M) { A4[out_off4 + (m0 + 0u) * N4 + ng4] = fma(acc0, sc, bi); }
    if (m0 + 1u < M) { A4[out_off4 + (m0 + 1u) * N4 + ng4] = fma(acc1, sc, bi); }
    if (m0 + 2u < M) { A4[out_off4 + (m0 + 2u) * N4 + ng4] = fma(acc2, sc, bi); }
    if (m0 + 3u < M) { A4[out_off4 + (m0 + 3u) * N4 + ng4] = fma(acc3, sc, bi); }
    if (m0 + 4u < M) { A4[out_off4 + (m0 + 4u) * N4 + ng4] = fma(acc4, sc, bi); }
    if (m0 + 5u < M) { A4[out_off4 + (m0 + 5u) * N4 + ng4] = fma(acc5, sc, bi); }
    if (m0 + 6u < M) { A4[out_off4 + (m0 + 6u) * N4 + ng4] = fma(acc6, sc, bi); }
    if (m0 + 7u < M) { A4[out_off4 + (m0 + 7u) * N4 + ng4] = fma(acc7, sc, bi); }
  } else if (mode == 1u) {
    if (m0 + 0u < M) { A4[out_off4 + (m0 + 0u) * N4 + ng4] = silu4(fma(acc0, sc, bi)); }
    if (m0 + 1u < M) { A4[out_off4 + (m0 + 1u) * N4 + ng4] = silu4(fma(acc1, sc, bi)); }
    if (m0 + 2u < M) { A4[out_off4 + (m0 + 2u) * N4 + ng4] = silu4(fma(acc2, sc, bi)); }
    if (m0 + 3u < M) { A4[out_off4 + (m0 + 3u) * N4 + ng4] = silu4(fma(acc3, sc, bi)); }
    if (m0 + 4u < M) { A4[out_off4 + (m0 + 4u) * N4 + ng4] = silu4(fma(acc4, sc, bi)); }
    if (m0 + 5u < M) { A4[out_off4 + (m0 + 5u) * N4 + ng4] = silu4(fma(acc5, sc, bi)); }
    if (m0 + 6u < M) { A4[out_off4 + (m0 + 6u) * N4 + ng4] = silu4(fma(acc6, sc, bi)); }
    if (m0 + 7u < M) { A4[out_off4 + (m0 + 7u) * N4 + ng4] = silu4(fma(acc7, sc, bi)); }
  } else if (mode == 3u) {
    if (m0 + 0u < M) { let d = out_off4 + (m0 + 0u) * N4 + ng4; A4[d] = A4[d] + fma(acc0, sc, bi); }
    if (m0 + 1u < M) { let d = out_off4 + (m0 + 1u) * N4 + ng4; A4[d] = A4[d] + fma(acc1, sc, bi); }
    if (m0 + 2u < M) { let d = out_off4 + (m0 + 2u) * N4 + ng4; A4[d] = A4[d] + fma(acc2, sc, bi); }
    if (m0 + 3u < M) { let d = out_off4 + (m0 + 3u) * N4 + ng4; A4[d] = A4[d] + fma(acc3, sc, bi); }
    if (m0 + 4u < M) { let d = out_off4 + (m0 + 4u) * N4 + ng4; A4[d] = A4[d] + fma(acc4, sc, bi); }
    if (m0 + 5u < M) { let d = out_off4 + (m0 + 5u) * N4 + ng4; A4[d] = A4[d] + fma(acc5, sc, bi); }
    if (m0 + 6u < M) { let d = out_off4 + (m0 + 6u) * N4 + ng4; A4[d] = A4[d] + fma(acc6, sc, bi); }
    if (m0 + 7u < M) { let d = out_off4 + (m0 + 7u) * N4 + ng4; A4[d] = A4[d] + fma(acc7, sc, bi); }
  } else {
    let gt = A4[aux_off4 + ng4];
    if (m0 + 0u < M) { let d = out_off4 + (m0 + 0u) * N4 + ng4; A4[d] = fma(gt, fma(acc0, sc, bi), A4[d]); }
    if (m0 + 1u < M) { let d = out_off4 + (m0 + 1u) * N4 + ng4; A4[d] = fma(gt, fma(acc1, sc, bi), A4[d]); }
    if (m0 + 2u < M) { let d = out_off4 + (m0 + 2u) * N4 + ng4; A4[d] = fma(gt, fma(acc2, sc, bi), A4[d]); }
    if (m0 + 3u < M) { let d = out_off4 + (m0 + 3u) * N4 + ng4; A4[d] = fma(gt, fma(acc3, sc, bi), A4[d]); }
    if (m0 + 4u < M) { let d = out_off4 + (m0 + 4u) * N4 + ng4; A4[d] = fma(gt, fma(acc4, sc, bi), A4[d]); }
    if (m0 + 5u < M) { let d = out_off4 + (m0 + 5u) * N4 + ng4; A4[d] = fma(gt, fma(acc5, sc, bi), A4[d]); }
    if (m0 + 6u < M) { let d = out_off4 + (m0 + 6u) * N4 + ng4; A4[d] = fma(gt, fma(acc6, sc, bi), A4[d]); }
    if (m0 + 7u < M) { let d = out_off4 + (m0 + 7u) * N4 + ng4; A4[d] = fma(gt, fma(acc7, sc, bi), A4[d]); }
  }
}
`;
}

const WGSL_F32_LINEAR_V11 = /* wgsl */ `
${WGSL_COMMON}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let M = U.p0;
  let N = U.p1;
  let K = U.p2;
  let mode = U.p3;
  if (idx >= M * N) { return; }
  let m = idx / N;
  let n = idx % N;
  let x_base = U.p4 + m * K;
  let w_base = U.p6 + n * K;
  var acc = wf(U.p7 + n);
  var k = 0u;
  for (; k + 3u < K; k += 4u) {
    acc = fma(A[x_base + k], wf(w_base + k), acc);
    acc = fma(A[x_base + k + 1u], wf(w_base + k + 1u), acc);
    acc = fma(A[x_base + k + 2u], wf(w_base + k + 2u), acc);
    acc = fma(A[x_base + k + 3u], wf(w_base + k + 3u), acc);
  }
  for (; k < K; k++) {
    acc = fma(A[x_base + k], wf(w_base + k), acc);
  }
  if (mode == 1u) {
    acc += A[U.p8 + n];
    if (n == 1u) { acc = 1.45 * tanh(acc * 0.7); }
    else if (n == 2u) { acc = 1.0 / (1.0 + exp(-acc)); }
    else if (n == 3u) { acc = min(2.0, softplus(acc)); }
    else if (n == 4u) { acc = 2.0 * tanh(acc * 0.6); }
    else if (n == 5u) { acc = min(1.0, softplus(acc)); }
    else if (n == 6u) { acc = clamp(acc, -2.2, 1.4); }
    else if (n == 7u) { acc = tanh(acc); }
    else if (n == 8u) { acc = 1.20 * tanh(acc * 0.7); }
    else if (n == 9u) { acc = min(2.5, softplus(acc)); }
  } else if (mode == 2u) {
    acc += A[U.p8 + n];
    if (n == 5u || n == 6u || n == 10u) { acc = 1.0 / (1.0 + exp(-acc)); }
    else if (n == 7u) { acc = 0.85 / (1.0 + exp(-acc)); }
    else if (n == 8u) { acc = 0.03 + 0.97 / (1.0 + exp(-acc)); }
    else if (n == 11u) { acc = tanh(acc); }
  } else if (mode == 3u) {
    let aux_mod = U.p9;
    let rm = select(m, m % aux_mod, aux_mod > 0u);
    acc += A[U.p8 + rm * N + n];
  } else if (mode == 4u) {
    acc += A[U.p8 + n];
    if (n == 1u || n == 5u) { acc = 1.45 * tanh(acc * 0.7); }
    else if (n == 2u) { acc = tanh(acc); }
    else if (n == 3u) { acc = 2.0 * tanh(acc * 0.6); }
    else if (n == 4u) { acc = min(2.5, softplus(acc)); }
  } else if (mode == 5u) {
    acc = silu(acc);
  }
  A[U.p5 + idx] = acc;
}
`;

const WGSL_LAYERNORM_MOD = /* wgsl */ `
${WGSL_COMMON_V4}

var<workgroup> s_sum: array<f32, 64>;
var<workgroup> s_sq: array<f32, 64>;

@compute @workgroup_size(64, 1, 1)
fn main(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
) {
  let m = wgid.x;
  let M = U.p0;
  let D = U.p1;
  let mode = U.p2;
  if (m >= M) { return; }

  let tid = lid.x;
  let D4 = D >> 2u;
  let in_base4 = (U.p3 >> 2u) + m * D4;
  let out_base4 = (U.p4 >> 2u) + m * D4;
  let mod_base4 = U.p7 >> 2u;

  var lsum = 0.0;
  var lsq = 0.0;
  for (var d4 = tid; d4 < D4; d4 += 64u) {
    let v = A4[in_base4 + d4];
    lsum += v.x + v.y + v.z + v.w;
    lsq += dot(v, v);
  }
  s_sum[tid] = lsum;
  s_sq[tid] = lsq;
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride >>= 1u) {
    if (tid < stride) {
      s_sum[tid] += s_sum[tid + stride];
      s_sq[tid] += s_sq[tid + stride];
    }
    workgroupBarrier();
  }

  let mean = s_sum[0] / f32(D);
  let varv = max(0.0, s_sq[0] / f32(D) - mean * mean);
  let inv = inverseSqrt(varv + 1e-5);
  let v_mean = vec4<f32>(mean);
  let v_inv = vec4<f32>(inv);

  for (var d4 = tid; d4 < D4; d4 += 64u) {
    var h = (A4[in_base4 + d4] - v_mean) * v_inv;
    if (mode != 3u) {
      let d = d4 << 2u;
      h = fma(h, wf4(U.p5 + d), wf4(U.p6 + d));
    }
    if (mode == 1u) {
      h = silu4(h);
    } else if (mode == 3u || mode == 4u) {
      let sh = A4[mod_base4 + d4];
      let sc = A4[mod_base4 + D4 + d4];
      h = fma(h, vec4<f32>(1.0) + sc, sh);
    }
    A4[out_base4 + d4] = h;
  }
}
`;

function buildWgslFlashAttnV11(useF16: boolean, graphMode: 'none' | 'bar3' | 'note8'): string {
  const f16Enable = useF16 ? 'enable f16;\n' : '';
  const kvT = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const sT = useF16 ? 'f16' : 'f32';
  const zeroKV = useF16 ? 'vec4<f16>(0.0h)' : 'vec4<f32>(0.0)';
  const toKV = useF16 ? 'vec4<f16>' : '';
  const toS = useF16 ? 'f16' : '';
  const toF32 = useF16 ? 'vec4<f32>' : '';
  const useGraph = graphMode !== 'none';

  const graphDecls = useGraph ? '\nvar<workgroup> sGa: array<vec4<u32>, 32>;' : '';
  const graphInit =
    graphMode === 'note8'
      ? /* wgsl */ `
  let ebias_off = U.p9;
  let gattr_off4 = U.p10 >> 2u;
  let eb_base = ebias_off + h * 8u;
  let eb0 = wf(eb_base + 0u);
  let eb1 = wf(eb_base + 1u);
  let eb2 = wf(eb_base + 2u);
  let eb3 = wf(eb_base + 3u);
  let eb4 = wf(eb_base + 4u);
  let eb5 = wf(eb_base + 5u);
  let eb6 = wf(eb_base + 6u);
  let eb7 = wf(eb_base + 7u);
  var q_gid = 0i; var q_hup = 0u; var q_mel = 0u; var q_st = 0u; var q_cnt = 0u; var q_orn = 0u; var q_phr = 0u; var q_bar = 0u;
  if (q_valid) {
    let qa = bitcast<vec4<u32>>(A4[gattr_off4 + q_idx]);
    q_gid = i32(qa.x);
    q_mel = qa.y & 1u;
    q_hup = qa.y & 2u;
    q_st = (qa.y >> 2u) & 3u;
    q_cnt = qa.y & 16u;
    q_orn = qa.y & 32u;
    q_phr = qa.z;
    q_bar = qa.w;
  }`
      : graphMode === 'bar3'
        ? /* wgsl */ `
  let ebias_off = U.p9;
  let gattr_off4 = U.p10 >> 2u;
  let eb_base = ebias_off + h * 3u;
  let eb0 = wf(eb_base + 0u);
  let eb1 = wf(eb_base + 1u);
  let eb2 = wf(eb_base + 2u);
  var q_root = 0u; var q_sec = 0u; var q_m = 0i; var q_anc = 0u;
  if (q_valid) {
    let qa = bitcast<vec4<u32>>(A4[gattr_off4 + q_idx]);
    q_root = qa.x;
    q_sec = qa.y;
    q_m = i32(qa.z);
    q_anc = qa.w;
  }`
        : '';
  const graphLoad = useGraph
    ? '\n      if (k_sub == 0u) { sGa[k_row] = bitcast<vec4<u32>>(A4[gattr_off4 + k_idx]); }'
    : '';
  const graphAdd4 =
    graphMode === 'note8'
      ? /* wgsl */ `
        s4 += vec4<f32>(
          graphBiasNote8(sGa[j + 0u], q_gid, q_hup, q_mel, q_st, q_cnt, q_orn, q_phr, q_bar, eb0, eb1, eb2, eb3, eb4, eb5, eb6, eb7),
          graphBiasNote8(sGa[j + 1u], q_gid, q_hup, q_mel, q_st, q_cnt, q_orn, q_phr, q_bar, eb0, eb1, eb2, eb3, eb4, eb5, eb6, eb7),
          graphBiasNote8(sGa[j + 2u], q_gid, q_hup, q_mel, q_st, q_cnt, q_orn, q_phr, q_bar, eb0, eb1, eb2, eb3, eb4, eb5, eb6, eb7),
          graphBiasNote8(sGa[j + 3u], q_gid, q_hup, q_mel, q_st, q_cnt, q_orn, q_phr, q_bar, eb0, eb1, eb2, eb3, eb4, eb5, eb6, eb7),
        );`
      : graphMode === 'bar3'
        ? /* wgsl */ `
        s4 += vec4<f32>(
          graphBiasBar3(sGa[j + 0u], q_root, q_sec, q_m, q_anc, eb0, eb1, eb2),
          graphBiasBar3(sGa[j + 1u], q_root, q_sec, q_m, q_anc, eb0, eb1, eb2),
          graphBiasBar3(sGa[j + 2u], q_root, q_sec, q_m, q_anc, eb0, eb1, eb2),
          graphBiasBar3(sGa[j + 3u], q_root, q_sec, q_m, q_anc, eb0, eb1, eb2),
        );`
        : '';
  const graphAdd1 =
    graphMode === 'note8'
      ? '\n        sc += graphBiasNote8(sGa[j], q_gid, q_hup, q_mel, q_st, q_cnt, q_orn, q_phr, q_bar, eb0, eb1, eb2, eb3, eb4, eb5, eb6, eb7);'
      : graphMode === 'bar3'
        ? '\n        sc += graphBiasBar3(sGa[j], q_root, q_sec, q_m, q_anc, eb0, eb1, eb2);'
        : '';
  const graphHelper =
    graphMode === 'note8'
      ? /* wgsl */ `
fn graphBiasNote8(
  ga: vec4<u32>, q_gid: i32, q_hup: u32, q_mel: u32, q_st: u32, q_cnt: u32, q_orn: u32, q_phr: u32, q_bar: u32,
  eb0: f32, eb1: f32, eb2: f32, eb3: f32, eb4: f32, eb5: f32, eb6: f32, eb7: f32,
) -> f32 {
  let dg = abs(q_gid - i32(ga.x));
  let k_st = (ga.y >> 2u) & 3u;
  return select(0.0, eb0, dg == 0i)
       + select(0.0, eb1, (q_hup == (ga.y & 2u)) && dg <= 4i)
       + select(0.0, eb2, (q_mel != 0u) && ((ga.y & 1u) != 0u) && dg <= 32i)
       + select(0.0, eb3, q_phr == ga.z)
       + select(0.0, eb4, q_bar == ga.w)
       + select(0.0, eb5, (q_st == k_st) && dg <= 28i)
       + select(0.0, eb6, (q_st != k_st) && (q_cnt != 0u) && ((ga.y & 16u) != 0u) && dg <= 4i)
       + select(0.0, eb7, ((q_orn != 0u) || ((ga.y & 32u) != 0u)) && dg <= 6i);
}`
      : graphMode === 'bar3'
        ? /* wgsl */ `
fn graphBiasBar3(
  ga: vec4<u32>, q_root: u32, q_sec: u32, q_m: i32, q_anc: u32,
  eb0: f32, eb1: f32, eb2: f32,
) -> f32 {
  let dm = abs(q_m - i32(ga.z));
  return select(0.0, eb0, (q_root == ga.x) && dm >= 6i)
       + select(0.0, eb1, q_sec == ga.y)
       + select(0.0, eb2, (ga.w != 0u) && ((q_anc != 0u) || dm <= 4i));
}`
        : '';

  const ldK4 = (dIdx: string) =>
    `${kvT}(sK[(kb_off + ${dIdx}) * 4u + 0u], sK[(kb_off + ${dIdx}) * 4u + 1u], sK[(kb_off + ${dIdx}) * 4u + 2u], sK[(kb_off + ${dIdx}) * 4u + 3u])`;

  return /* wgsl */ `
${f16Enable}${WGSL_COMMON_V4}

var<workgroup> sK: array<${sT}, 1024>;
var<workgroup> sV: array<${kvT}, 256>;${graphDecls}

fn ld4_rope(off: u32, in_act: u32) -> vec4<f32> {
  if (in_act != 0u) { return A4[off >> 2u]; }
  return wf4(off);
}
${graphHelper}

@compute @workgroup_size(128, 1, 1)
fn main(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
) {
  let L = U.p0;
  let D = U.p1;
  let D4 = D >> 2u;
  let h = wgid.y + U.p11;
  let batch = wgid.z;
  let tid = lid.x;
  let q_idx = wgid.x * 128u + tid;
  let q_valid = q_idx < L;
  let qkv_stride4 = 3u * D4;
  let qkv_base4 = (U.p3 >> 2u) + batch * L * qkv_stride4;
  let out_base4 = (U.p4 >> 2u) + batch * L * D4;
  let h_off4 = h * 8u;
  let cos_off = U.p5;
  let sin_off = U.p6;
  let rope_in_act = U.p7;
${graphInit}

  let scale = 0.17677669529663687;
  var q0 = ${zeroKV}; var q1 = ${zeroKV}; var q2 = ${zeroKV}; var q3 = ${zeroKV};
  var q4 = ${zeroKV}; var q5 = ${zeroKV}; var q6 = ${zeroKV}; var q7 = ${zeroKV};
  if (q_valid) {
    let qp4 = qkv_base4 + q_idx * qkv_stride4 + h_off4;
    let rp = q_idx * 16u;
    let c0 = ld4_rope(cos_off + rp + 0u, rope_in_act);  let s0 = ld4_rope(sin_off + rp + 0u, rope_in_act);
    let c1 = ld4_rope(cos_off + rp + 4u, rope_in_act);  let s1 = ld4_rope(sin_off + rp + 4u, rope_in_act);
    let c2 = ld4_rope(cos_off + rp + 8u, rope_in_act);  let s2 = ld4_rope(sin_off + rp + 8u, rope_in_act);
    let c3 = ld4_rope(cos_off + rp + 12u, rope_in_act); let s3 = ld4_rope(sin_off + rp + 12u, rope_in_act);

    let a0 = A4[qp4 + 0u]; let b0 = A4[qp4 + 4u];
    let a1 = A4[qp4 + 1u]; let b1 = A4[qp4 + 5u];
    let a2 = A4[qp4 + 2u]; let b2 = A4[qp4 + 6u];
    let a3 = A4[qp4 + 3u]; let b3 = A4[qp4 + 7u];

    q0 = ${toKV}((a0 * c0 - b0 * s0) * scale); q4 = ${toKV}((a0 * s0 + b0 * c0) * scale);
    q1 = ${toKV}((a1 * c1 - b1 * s1) * scale); q5 = ${toKV}((a1 * s1 + b1 * c1) * scale);
    q2 = ${toKV}((a2 * c2 - b2 * s2) * scale); q6 = ${toKV}((a2 * s2 + b2 * c2) * scale);
    q3 = ${toKV}((a3 * c3 - b3 * s3) * scale); q7 = ${toKV}((a3 * s3 + b3 * c3) * scale);
  }

  var m_i = -1e30;
  var l_i = 0.0;
  var o0 = ${zeroKV}; var o1 = ${zeroKV}; var o2 = ${zeroKV}; var o3 = ${zeroKV};
  var o4 = ${zeroKV}; var o5 = ${zeroKV}; var o6 = ${zeroKV}; var o7 = ${zeroKV};

  let k_row = tid >> 2u;
  let k_sub = tid & 3u;
  let k_grp = k_row >> 2u;
  let k_lane = k_row & 3u;

  for (var kb = 0u; kb < L; kb += 32u) {
    let k_idx = kb + k_row;
    if (k_idx < L) {
      let kp4 = qkv_base4 + k_idx * qkv_stride4 + D4 + h_off4;
      let vp4 = kp4 + D4;
      let rp = k_idx * 16u + k_sub * 4u;
      let dst = k_row * 8u + k_sub;

      let ca = ld4_rope(cos_off + rp, rope_in_act);
      let sa = ld4_rope(sin_off + rp, rope_in_act);
      let ka1 = A4[kp4 + k_sub];
      let ka2 = A4[kp4 + 4u + k_sub];

      let r1 = ${toKV}(ka1 * ca - ka2 * sa);
      let r2 = ${toKV}(ka1 * sa + ka2 * ca);
      let b1 = (k_grp * 32u + k_sub * 4u) * 4u + k_lane;
      sK[b1 + 0u] = r1.x; sK[b1 + 4u] = r1.y; sK[b1 + 8u] = r1.z; sK[b1 + 12u] = r1.w;
      let b2 = b1 + 64u;
      sK[b2 + 0u] = r2.x; sK[b2 + 4u] = r2.y; sK[b2 + 8u] = r2.z; sK[b2 + 12u] = r2.w;

      sV[dst]      = ${toKV}(A4[vp4 + k_sub]);
      sV[dst + 4u] = ${toKV}(A4[vp4 + 4u + k_sub]);
${graphLoad}
    }
    workgroupBarrier();

    if (q_valid) {
      let lim = min(32u, L - kb);
      var j = 0u;
      for (; j + 3u < lim; j += 4u) {
        let kb_off = (j >> 2u) * 32u;
        var sv = ${zeroKV};
        sv = fma(${kvT}(q0.x), ${ldK4('0u')},  fma(${kvT}(q0.y), ${ldK4('1u')},  fma(${kvT}(q0.z), ${ldK4('2u')},  fma(${kvT}(q0.w), ${ldK4('3u')},  sv))));
        sv = fma(${kvT}(q1.x), ${ldK4('4u')},  fma(${kvT}(q1.y), ${ldK4('5u')},  fma(${kvT}(q1.z), ${ldK4('6u')},  fma(${kvT}(q1.w), ${ldK4('7u')},  sv))));
        sv = fma(${kvT}(q2.x), ${ldK4('8u')},  fma(${kvT}(q2.y), ${ldK4('9u')},  fma(${kvT}(q2.z), ${ldK4('10u')}, fma(${kvT}(q2.w), ${ldK4('11u')}, sv))));
        sv = fma(${kvT}(q3.x), ${ldK4('12u')}, fma(${kvT}(q3.y), ${ldK4('13u')}, fma(${kvT}(q3.z), ${ldK4('14u')}, fma(${kvT}(q3.w), ${ldK4('15u')}, sv))));
        sv = fma(${kvT}(q4.x), ${ldK4('16u')}, fma(${kvT}(q4.y), ${ldK4('17u')}, fma(${kvT}(q4.z), ${ldK4('18u')}, fma(${kvT}(q4.w), ${ldK4('19u')}, sv))));
        sv = fma(${kvT}(q5.x), ${ldK4('20u')}, fma(${kvT}(q5.y), ${ldK4('21u')}, fma(${kvT}(q5.z), ${ldK4('22u')}, fma(${kvT}(q5.w), ${ldK4('23u')}, sv))));
        sv = fma(${kvT}(q6.x), ${ldK4('24u')}, fma(${kvT}(q6.y), ${ldK4('25u')}, fma(${kvT}(q6.z), ${ldK4('26u')}, fma(${kvT}(q6.w), ${ldK4('27u')}, sv))));
        sv = fma(${kvT}(q7.x), ${ldK4('28u')}, fma(${kvT}(q7.y), ${ldK4('29u')}, fma(${kvT}(q7.z), ${ldK4('30u')}, fma(${kvT}(q7.w), ${ldK4('31u')}, sv))));
        var s4 = ${toF32}(sv);
${graphAdd4}
        let m4 = max(max(s4.x, s4.y), max(s4.z, s4.w));
        let m_new = max(m_i, m4);
        let alpha = exp(m_i - m_new);
        let p4 = exp(s4 - vec4<f32>(m_new));
        l_i = fma(l_i, alpha, p4.x + p4.y + p4.z + p4.w);

        let av = ${kvT}(${toS}(alpha));
        let p0v = ${kvT}(${toS}(p4.x));
        let p1v = ${kvT}(${toS}(p4.y));
        let p2v = ${kvT}(${toS}(p4.z));
        let p3v = ${kvT}(${toS}(p4.w));
        let b0 = (j + 0u) * 8u;
        let b1 = (j + 1u) * 8u;
        let b2 = (j + 2u) * 8u;
        let b3 = (j + 3u) * 8u;

        o0 = fma(sV[b3 + 0u], p3v, fma(sV[b2 + 0u], p2v, fma(sV[b1 + 0u], p1v, fma(sV[b0 + 0u], p0v, o0 * av))));
        o1 = fma(sV[b3 + 1u], p3v, fma(sV[b2 + 1u], p2v, fma(sV[b1 + 1u], p1v, fma(sV[b0 + 1u], p0v, o1 * av))));
        o2 = fma(sV[b3 + 2u], p3v, fma(sV[b2 + 2u], p2v, fma(sV[b1 + 2u], p1v, fma(sV[b0 + 2u], p0v, o2 * av))));
        o3 = fma(sV[b3 + 3u], p3v, fma(sV[b2 + 3u], p2v, fma(sV[b1 + 3u], p1v, fma(sV[b0 + 3u], p0v, o3 * av))));
        o4 = fma(sV[b3 + 4u], p3v, fma(sV[b2 + 4u], p2v, fma(sV[b1 + 4u], p1v, fma(sV[b0 + 4u], p0v, o4 * av))));
        o5 = fma(sV[b3 + 5u], p3v, fma(sV[b2 + 5u], p2v, fma(sV[b1 + 5u], p1v, fma(sV[b0 + 5u], p0v, o5 * av))));
        o6 = fma(sV[b3 + 6u], p3v, fma(sV[b2 + 6u], p2v, fma(sV[b1 + 6u], p1v, fma(sV[b0 + 6u], p0v, o6 * av))));
        o7 = fma(sV[b3 + 7u], p3v, fma(sV[b2 + 7u], p2v, fma(sV[b1 + 7u], p1v, fma(sV[b0 + 7u], p0v, o7 * av))));
        m_i = m_new;
      }
      for (; j < lim; j++) {
        let kb_off = (j >> 2u) * 32u;
        let kl = j & 3u;
        var sc = f32(
          q0.x * sK[(kb_off + 0u) * 4u + kl]  + q0.y * sK[(kb_off + 1u) * 4u + kl]  + q0.z * sK[(kb_off + 2u) * 4u + kl]  + q0.w * sK[(kb_off + 3u) * 4u + kl] +
          q1.x * sK[(kb_off + 4u) * 4u + kl]  + q1.y * sK[(kb_off + 5u) * 4u + kl]  + q1.z * sK[(kb_off + 6u) * 4u + kl]  + q1.w * sK[(kb_off + 7u) * 4u + kl] +
          q2.x * sK[(kb_off + 8u) * 4u + kl]  + q2.y * sK[(kb_off + 9u) * 4u + kl]  + q2.z * sK[(kb_off + 10u) * 4u + kl] + q2.w * sK[(kb_off + 11u) * 4u + kl] +
          q3.x * sK[(kb_off + 12u) * 4u + kl] + q3.y * sK[(kb_off + 13u) * 4u + kl] + q3.z * sK[(kb_off + 14u) * 4u + kl] + q3.w * sK[(kb_off + 15u) * 4u + kl] +
          q4.x * sK[(kb_off + 16u) * 4u + kl] + q4.y * sK[(kb_off + 17u) * 4u + kl] + q4.z * sK[(kb_off + 18u) * 4u + kl] + q4.w * sK[(kb_off + 19u) * 4u + kl] +
          q5.x * sK[(kb_off + 20u) * 4u + kl] + q5.y * sK[(kb_off + 21u) * 4u + kl] + q5.z * sK[(kb_off + 22u) * 4u + kl] + q5.w * sK[(kb_off + 23u) * 4u + kl] +
          q6.x * sK[(kb_off + 24u) * 4u + kl] + q6.y * sK[(kb_off + 25u) * 4u + kl] + q6.z * sK[(kb_off + 26u) * 4u + kl] + q6.w * sK[(kb_off + 27u) * 4u + kl] +
          q7.x * sK[(kb_off + 28u) * 4u + kl] + q7.y * sK[(kb_off + 29u) * 4u + kl] + q7.z * sK[(kb_off + 30u) * 4u + kl] + q7.w * sK[(kb_off + 31u) * 4u + kl]
        );
${graphAdd1}
        let m_new = max(m_i, sc);
        let alpha = exp(m_i - m_new);
        let p = exp(sc - m_new);
        l_i = fma(l_i, alpha, p);
        let av = ${kvT}(${toS}(alpha));
        let pv = ${kvT}(${toS}(p));
        let jb = j * 8u;
        o0 = fma(sV[jb + 0u], pv, o0 * av);
        o1 = fma(sV[jb + 1u], pv, o1 * av);
        o2 = fma(sV[jb + 2u], pv, o2 * av);
        o3 = fma(sV[jb + 3u], pv, o3 * av);
        o4 = fma(sV[jb + 4u], pv, o4 * av);
        o5 = fma(sV[jb + 5u], pv, o5 * av);
        o6 = fma(sV[jb + 6u], pv, o6 * av);
        o7 = fma(sV[jb + 7u], pv, o7 * av);
        m_i = m_new;
      }
    }
    workgroupBarrier();
  }

  if (q_valid) {
    let inv_l = 1.0 / max(l_i, 1e-12);
    let op4 = out_base4 + q_idx * D4 + h_off4;
    A4[op4 + 0u] = ${toF32}(o0) * inv_l; A4[op4 + 1u] = ${toF32}(o1) * inv_l;
    A4[op4 + 2u] = ${toF32}(o2) * inv_l; A4[op4 + 3u] = ${toF32}(o3) * inv_l;
    A4[op4 + 4u] = ${toF32}(o4) * inv_l; A4[op4 + 5u] = ${toF32}(o5) * inv_l;
    A4[op4 + 6u] = ${toF32}(o6) * inv_l; A4[op4 + 7u] = ${toF32}(o7) * inv_l;
  }
}
`;
}

const WGSL_GLU_DWCONV_TILED = /* wgsl */ `
${WGSL_COMMON}

var<workgroup> sG: array<f32, 992>;

@compute @workgroup_size(16, 4, 1)
fn main(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
) {
  let L = U.p0;
  let D = U.p1;
  let K = U.p2;
  let batch = wgid.z;
  let d = wgid.x * 16u + lid.x;
  let l_base = wgid.y * 32u;
  let pad = i32(K >> 1u);
  let tile_rows = 32u + K - 1u;
  let stride_ab = 2u * D;
  let batch_ab = U.p3 + batch * L * stride_ab;
  let batch_out = U.p4 + batch * L * D;

  for (var r = lid.y; r < tile_rows; r += 4u) {
    let sl = i32(l_base) + i32(r) - pad;
    var gval = 0.0;
    if (d < D && sl >= 0 && sl < i32(L)) {
      let ptr = batch_ab + u32(sl) * stride_ab + d;
      let a_val = A[ptr];
      let b_val = A[ptr + D];
      gval = a_val / (1.0 + exp(-b_val));
    }
    sG[r * 16u + lid.x] = gval;
  }
  workgroupBarrier();

  if (d >= D) { return; }
  let w_base = U.p5 + d * K;
  let bias = wf(U.p6 + d);
  for (var t = lid.y; t < 32u; t += 4u) {
    let l = l_base + t;
    if (l >= L) { break; }
    var acc = bias;
    for (var j = 0u; j < K; j++) {
      acc = fma(sG[(t + j) * 16u + lid.x], wf(w_base + j), acc);
    }
    A[batch_out + l * D + d] = acc;
  }
}
`;

// Shader 6: ORV11 Utility Ops (Slim Phrase 192/224, MacroFlow Combine, Climax Gate, LoopCD,
// Causal Prefix-Inpainting, MacroCritic 144, LocalCritic 208)
const WGSL_UTIL_V11 = /* wgsl */ `
${WGSL_COMMON}

fn clampPerfCh(c: u32, v: f32) -> f32 {
  if (c == 2u) { return clamp(v, -4.5, 4.5); }
  if (c == 3u) { return clamp(v, -8.0, 8.0); }
  if (c == 4u) { return clamp(v, -2.2, 1.4); }
  if (c == 5u || c == 6u || c == 10u) { return clamp(v, 0.0, 1.0); }
  if (c == 7u) { return clamp(v, 0.0, 0.85); }
  if (c == 8u) { return clamp(v, 0.03, 1.0); }
  if (c == 9u) { return clamp(v, -3.5, 3.5); }
  if (c == 11u) { return clamp(v, -1.0, 1.0); }
  return v;
}

fn clampMacroCh(c: u32, v: f32) -> f32 {
  if (c == 0u) { return clamp(v, -3.0, 3.0); }
  if (c == 1u) { return clamp(v, -1.45, 1.45); }
  if (c == 2u || c == 5u) { return clamp(v, 0.0, 1.0); }
  if (c == 3u) { return clamp(v, 0.0, 2.0); }
  if (c == 4u) { return clamp(v, -2.0, 2.0); }
  if (c == 6u) { return clamp(v, -2.2, 1.4); }
  if (c == 7u) { return clamp(v, -1.0, 1.0); }
  if (c == 8u) { return clamp(v, -1.20, 1.20); }
  if (c == 9u) { return clamp(v, 0.0, 2.5); }
  return v;
}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let op = U.p0;

  if (op == 0u) {
    let M = U.p1;
    let F = U.p2;
    if (idx >= M * F) { return; }
    let m = idx / F;
    let f = idx % F;
    let row = U.p3 + m * (2u * F);
    A[U.p4 + idx] = silu(A[row + f]) * A[row + F + f];
  } else if (op == 1u) {
    let M = U.p1;
    if (idx >= M * 266u) { return; }
    let m = idx / 266u;
    let c = idx % 266u;
    if (c < 256u) { A[U.p4 + idx] = A[U.p2 + m * 256u + c]; }
    else { A[U.p4 + idx] = A[U.p3 + m * 10u + (c - 256u)]; }
  } else if (op == 2u) {
    let M = U.p1;
    if (idx >= 256u) { return; }
    var acc = 0.0;
    for (var m = 0u; m < M; m++) { acc += A[U.p2 + m * 256u + idx]; }
    A[U.p3 + idx] = acc / max(1.0, f32(M));
  } else if (op == 3u) {
    let L = U.p1;
    let M = U.p5;
    if (idx >= L * 304u) { return; }
    let l = idx / 304u;
    let c = idx % 304u;
    let b = min(M - 1u, u32(max(0.0, A[U.p3 + l])));
    if (c < 266u) {
      A[U.p4 + idx] = A[U.p2 + b * 266u + c];
    } else if (c < 276u) {
      let bp = select(b - 1u, 0u, b == 0u);
      A[U.p4 + idx] = A[U.p2 + bp * 266u + 256u + (c - 266u)];
    } else if (c < 286u) {
      let bn = min(M - 1u, b + 1u);
      A[U.p4 + idx] = A[U.p2 + bn * 266u + 256u + (c - 276u)];
    } else if (c < 296u) {
      let fo_f = A[U.p6 + b];
      if (fo_f >= 0.0) {
        let fo = min(M - 1u, u32(fo_f));
        let k = c - 286u;
        A[U.p4 + idx] = A[U.p2 + b * 266u + 256u + k] - A[U.p2 + fo * 266u + 256u + k];
      } else {
        A[U.p4 + idx] = 0.0;
      }
    } else {
      var ch_map = array<u32, 4>(0u, 1u, 7u, 8u);
      if (c < 300u) {
        let bn2 = min(M - 1u, b + 2u);
        A[U.p4 + idx] = A[U.p2 + bn2 * 266u + 256u + ch_map[c - 296u]];
      } else {
        let bp2 = select(b - 2u, 0u, b < 2u);
        A[U.p4 + idx] = A[U.p2 + bp2 * 266u + 256u + ch_map[c - 300u]];
      }
    }
  } else if (op == 4u) {
    // Slimmed PhraseArchitectV11: concat(nproj[L, 96], mproj[L, 96]) -> [L, 192]
    let L = U.p1;
    if (idx >= L * 192u) { return; }
    let l = idx / 192u;
    let c = idx % 192u;
    if (c < 96u) { A[U.p4 + idx] = A[U.p2 + l * 96u + c]; }
    else { A[U.p4 + idx] = A[U.p3 + l * 96u + (c - 96u)]; }
  } else if (op == 5u) {
    // Slimmed PhraseArchitectV11: scatter-mean pool [L, 192] -> [P, 192]
    let P = U.p1;
    let L = U.p2;
    if (idx >= P * 192u) { return; }
    let p = idx / 192u;
    let d = idx % 192u;
    var acc = 0.0;
    var cnt = 0.0;
    let pf = f32(p);
    for (var l = 0u; l < L; l++) {
      if (abs(A[U.p4 + l] - pf) < 0.5) {
        acc += A[U.p3 + l * 192u + d];
        cnt += 1.0;
      }
    }
    A[U.p5 + idx] = acc / max(1.0, cnt);
  } else if (op == 6u) {
    // Slimmed PhraseArchitectV11: gather note_phrase [L, 224 = 192 + 24 + 8]
    let L = U.p1;
    let P = U.p6;
    if (idx >= L * 224u) { return; }
    let l = idx / 224u;
    let c = idx % 224u;
    let p = min(P - 1u, u32(max(0.0, A[U.p4 + l])));
    if (c < 192u) {
      A[U.p5 + idx] = A[U.p2 + p * 192u + c];
    } else if (c < 198u) {
      A[U.p5 + idx] = A[U.p3 + p * 6u + (c - 192u)];
    } else if (c < 204u) {
      let pp = select(p - 1u, 0u, p == 0u);
      A[U.p5 + idx] = A[U.p3 + pp * 6u + (c - 198u)];
    } else if (c < 210u) {
      let pn = min(P - 1u, p + 1u);
      A[U.p5 + idx] = A[U.p3 + pn * 6u + (c - 204u)];
    } else if (c < 216u) {
      let pp = select(p - 1u, 0u, p == 0u);
      let k = c - 210u;
      A[U.p5 + idx] = A[U.p3 + p * 6u + k] - A[U.p3 + pp * 6u + k];
    } else if (c < 220u) {
      let pn2 = min(P - 1u, p + 2u);
      A[U.p5 + idx] = A[U.p3 + pn2 * 6u + (c - 216u)];
    } else {
      let pp2 = select(p - 2u, 0u, p < 2u);
      A[U.p5 + idx] = A[U.p3 + pp2 * 6u + (c - 220u)];
    }
  } else if (op == 7u) {
    // Euler step (+ optional Causal Prefix-Inpainting re-clamp!)
    if (idx >= U.p1) { return; }
    var nxt = A[U.p2 + idx] + A[U.p3 + idx] * U.f0;
    if (U.p4 != 0u) {
      let span = U.p7 * 12u;
      let loc = idx % span;
      let l = loc / 12u;
      if (A[U.p6 + l] > 0.5) {
        nxt = A[U.p5 + loc];
      }
    }
    A[U.p2 + idx] = nxt;
  } else if (op == 8u) {
    // Note Flow combine + clamp_perf_v7 (+ optional prefix_pred12 exact restore!)
    let L = U.p1;
    let B = max(1u, U.p7);
    let span = L * 12u;
    if (idx >= B * span) { return; }
    let loc = idx % span;
    let l = loc / 12u;
    if (U.p8 != 0u && A[U.p10 + l] > 0.5) {
      A[U.p5 + idx] = A[U.p9 + loc];
      return;
    }
    let c = loc % 12u;
    var mu_v = A[U.p2 + loc];
    if (U.p6 != 0u) {
      let mu_u = A[U.p3 + loc];
      mu_v = clampPerfCh(c, mu_u + U.f0 * (mu_v - mu_u));
    }
    var scales = array<f32, 12>(2.2, 3.6, 2.0, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.0, 2.8, 2.4);
    A[U.p5 + idx] = clampPerfCh(c, mu_v + A[U.p4 + idx] / scales[c]);
  } else if (op == 9u) {
    // Local OpuslinCriticV11 input builder: [B, L, 208] = [f176, y12_clean, phys20]
    let L = U.p1;
    let B = max(1u, U.p6);
    let bSpan = L * 208u;
    if (idx >= B * bSpan) { return; }
    let batch = idx / bSpan;
    let rem = idx % bSpan;
    let l = rem / 208u;
    let c = rem % 208u;
    let f_base = U.p2 + l * 176u;
    let y_batch = U.p3 + batch * L * 12u;
    let y_base = y_batch + l * 12u;
    var outv = 0.0;
    if (c < 176u) {
      outv = A[f_base + c];
    } else if (c < 188u) {
      let ch = c - 176u;
      if (ch == 5u) { outv = clamp(A[y_base + 5u], 0.0, 1.0); }
      else if (ch == 6u) { outv = 1.0 / (1.0 + exp(-((A[y_base + 6u] - 0.45) * 6.0))); }
      else if (ch == 7u || ch == 8u || ch == 10u) { outv = 0.0; }
      else { outv = A[y_base + ch]; }
    } else {
      let ex = c - 188u;
      if (ex == 0u) {
        outv = select(0.0, A[y_base + 0u] - A[y_base - 12u + 0u], l > 0u);
      } else if (ex == 1u) {
        let dv_cur = select(0.0, A[y_base + 0u] - A[y_base - 12u + 0u], l > 0u);
        let dv_prv = select(0.0, A[y_base - 12u + 0u] - A[y_base - 24u + 0u], l > 1u);
        outv = select(0.0, dv_cur - dv_prv, l > 0u);
      } else if (ex == 2u) {
        outv = select(0.0, A[y_base + 1u] - A[y_base - 12u + 1u], l > 0u);
      } else if (ex == 3u) {
        let dt_cur = select(0.0, A[y_base + 1u] - A[y_base - 12u + 1u], l > 0u);
        let dt_prv = select(0.0, A[y_base - 12u + 1u] - A[y_base - 24u + 1u], l > 1u);
        outv = select(0.0, dt_cur - dt_prv, l > 0u);
      } else if (ex == 4u) {
        outv = select(0.0, A[y_base + 9u] - A[y_base - 12u + 9u], l > 0u);
      } else if (ex == 5u) {
        outv = select(0.0, A[y_base + 11u] - A[y_base - 12u + 11u], l > 0u);
      } else if (ex == 6u) {
        let lm1 = i32(l) - 2;
        var s4 = 0.0;
        for (var k = 0; k < 4; k++) {
          let jj = u32(clamp(lm1 + k, 0, i32(L) - 1));
          s4 += A[y_batch + jj * 12u + 1u];
        }
        outv = A[y_base + 1u] - 0.25 * s4;
      } else if (ex == 7u || ex == 8u) {
        let harm = max(A[f_base + 77u], A[f_base + 123u]);
        let lift_s = 1.0 / (1.0 + exp(-((A[y_base + 6u] - 0.45) * 6.0)));
        if (ex == 7u) {
          let p1 = select(0.0, clamp(A[y_base - 12u + 5u], 0.0, 1.0), l > 0u);
          outv = harm * p1 * (1.0 - lift_s);
        } else {
          let p2 = select(0.0, clamp(A[y_base - 24u + 5u], 0.0, 1.0), l > 1u);
          let lp1 = select(0.0, 1.0 / (1.0 + exp(-((A[y_base - 12u + 6u] - 0.45) * 6.0))), l > 0u);
          outv = harm * p2 * (1.0 - lift_s) * (1.0 - lp1);
        }
      } else if (ex == 9u || ex == 10u || ex == 11u || ex == 19u) {
        let lm4 = i32(l) - 4;
        var s8 = 0.0;
        for (var k = 0; k < 8; k++) {
          let jj = u32(clamp(lm4 + k, 0, i32(L) - 1));
          s8 += A[y_batch + jj * 12u + 0u];
        }
        let v_rel = A[y_base + 0u] - 0.125 * s8;
        if (ex == 9u) { outv = A[f_base + 35u] * v_rel; }
        else if (ex == 10u) { outv = A[f_base + 106u] * v_rel; }
        else if (ex == 11u) { outv = A[f_base + 76u] * v_rel; }
        else { outv = A[f_base + 113u] * v_rel; }
      } else if (ex == 12u) {
        outv = max(A[f_base + 52u], A[f_base + 53u]) * A[y_base + 4u];
      } else if (ex == 13u) {
        outv = (1.0 - clamp(A[y_base + 5u], 0.0, 1.0)) * A[y_base + 4u];
      } else if (ex == 14u) {
        let same_c = select(0.0, select(0.0, 1.0, bitcast<u32>(A[U.p5 + l * 4u]) == bitcast<u32>(A[U.p5 + (l - 1u) * 4u])), l > 0u);
        let d_roll = select(0.0, A[y_base + 3u] - A[y_base - 12u + 3u], l > 0u);
        let arp_f = A[f_base + 68u];
        let sgn = select(select(0.0, -1.0, arp_f < 0.0), 1.0, arp_f > 0.0);
        outv = sgn * d_roll * same_c;
      } else if (ex == 15u) {
        outv = A[f_base + 118u] * (A[y_base + 9u] * 1.2 + A[y_base + 2u] * 0.6);
      } else if (ex == 16u) {
        outv = A[f_base + 115u] * (-A[y_base + 1u]);
      } else if (ex == 17u) {
        outv = A[f_base + 114u] * (A[y_base + 9u] * 1.2 + A[y_base + 2u] * 0.6);
      } else {
        outv = A[f_base + 125u] * (-A[y_base + 1u]);
      }
    }
    A[U.p4 + idx] = outv;
  } else if (op == 10u) {
    let B = max(1u, U.p6);
    if (idx >= B) { return; }
    let L = U.p1;
    let tok_base = U.p2 + idx * L;
    let pa_base = U.p3 + idx * L;
    var t_acc = 0.0;
    var max_l = -1e30;
    for (var l = 0u; l < L; l++) {
      t_acc += A[tok_base + l];
      max_l = max(max_l, A[pa_base + l]);
    }
    A[U.p4 + idx] = t_acc / max(1.0, f32(L));
    var sum_e = 0.0;
    for (var l = 0u; l < L; l++) {
      sum_e += exp(A[pa_base + l] - max_l);
    }
    A[U.p5 + idx * 2u + 0u] = max_l;
    A[U.p5 + idx * 2u + 1u] = 1.0 / max(sum_e, 1e-12);
  } else if (op == 11u) {
    // Generalized Critic Attention+Mean Pool for arbitrary D (128 MacroCritic / 192 LocalCritic)
    let B = max(1u, U.p6);
    let D = U.p7;
    if (idx >= B * D) { return; }
    let b = idx / D;
    let d = idx % D;
    let L = U.p1;
    let h_base = U.p2 + b * L * D;
    let pa_base = U.p3 + b * L;
    let max_l = A[U.p4 + b * 2u + 0u];
    let inv_se = A[U.p4 + b * 2u + 1u];
    var a_acc = 0.0;
    var m_acc = 0.0;
    for (var l = 0u; l < L; l++) {
      let hv = A[h_base + l * D + d];
      let w = exp(A[pa_base + l] - max_l) * inv_se;
      a_acc = fma(w, hv, a_acc);
      m_acc += hv;
    }
    A[U.p5 + b * (2u * D) + d] = a_acc;
    A[U.p5 + b * (2u * D) + D + d] = m_acc / max(1.0, f32(L));
  } else if (op == 12u) {
    let B = max(1u, U.p5);
    if (idx >= B) { return; }
    A[U.p3 + U.p4 + idx] = U.f0 * A[U.p1 + idx] + U.f1 * A[U.p2 + idx];
  } else if (op == 13u) {
    let M = U.p1;
    let R = U.p2;
    if (idx >= M * R) { return; }
    let r = idx % R;
    var v = A[U.p3 + idx] + A[U.p4 + idx];
    if (U.p7 != 0u) { v += wf(U.p6 + r); }
    A[U.p5 + idx] = silu(v);
  } else if (op == 14u) {
    if (idx >= U.p1) { return; }
    let g = 1.0 / (1.0 + exp(-A[U.p4 + idx]));
    let cur = A[U.p2 + idx];
    let refv = A[U.p3 + idx];
    if (U.p6 == 1u) {
      A[U.p2 + idx] = cur + g * refv;
    } else if (U.p6 == 2u) {
      A[U.p2 + idx] = cur + g * (refv - cur) + A[U.p5 + idx];
    } else {
      A[U.p2 + idx] = cur + g * (refv - cur);
    }
  } else if (op == 15u) {
    if (idx >= U.p1) { return; }
    A[U.p3 + idx] = A[U.p2 + idx];
  } else if (op == 16u) {
    // Generative Macro-Flow Combine & clamp_macro_plan_v11: [B, M, 10]
    let M = U.p1;
    let B = max(1u, U.p7);
    let span = M * 10u;
    if (idx >= B * span) { return; }
    let loc = idx % span;
    let c = loc % 10u;
    var mu_m = A[U.p2 + loc];
    if (U.p6 != 0u) {
      let mu_u = A[U.p3 + loc];
      mu_m = clampMacroCh(c, mu_u + U.f0 * (mu_m - mu_u));
    }
    var m_scales = array<f32, 10>(2.0, 3.0, 2.2, 2.0, 2.0, 2.5, 2.0, 2.2, 3.0, 2.0);
    A[U.p5 + idx] = clampMacroCh(c, mu_m + A[U.p4 + idx] / m_scales[c]);
  } else if (op == 17u) {
    // Direct Macro climax_stretch -> note prior mu[:, 1] fusion via climax_note_gate!
    let L = U.p1;
    if (idx >= L) { return; }
    let gain = wf(U.p5);
    let gate = 1.0 / (1.0 + exp(-A[U.p3 + idx]));
    let clm_stretch = A[U.p4 + idx * 304u + 264u];
    A[U.p2 + idx * 12u + 1u] -= gain * gate * clm_stretch;
  } else if (op == 18u) {
    // Zero-Byte LoopCD: mu_cd = clamp_perf_v7(mu_K + gamma * (mu_K - mu_1))
    if (idx >= U.p1) { return; }
    let c = idx % 12u;
    let mk = A[U.p2 + idx];
    let m1 = A[U.p3 + idx];
    A[U.p2 + idx] = clampPerfCh(c, mk + U.f0 * (mk - m1));
  } else if (op == 19u) {
    // PianoFlow Causal Prefix-Inpainting: build prefix_r[L, 12] & padded p_feat[L, 16]
    let L = U.p1;
    if (idx >= L * 16u) { return; }
    let l = idx / 16u;
    let c = idx % 16u;
    let im = A[U.p6 + l];
    if (c < 12u) {
      let loc = l * 12u + c;
      var mu_v = A[U.p2 + loc];
      if (U.p8 != 0u) {
        let mu_u = A[U.p3 + loc];
        mu_v = clampPerfCh(c, mu_u + U.f0 * (mu_v - mu_u));
      }
      var scales = array<f32, 12>(2.2, 3.6, 2.0, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.0, 2.8, 2.4);
      let pr = (A[U.p4 + loc] - mu_v) * scales[c] * im;
      A[U.p5 + loc] = pr;
      A[U.p7 + idx] = pr * im;
    } else if (c == 12u) {
      A[U.p7 + idx] = im;
    } else {
      A[U.p7 + idx] = 0.0;
    }
  } else if (op == 20u) {
    // flow_ctx_eff = flow_ctx + prefix_ctx * inpaint_mask
    let L = U.p1;
    if (idx >= L * 384u) { return; }
    let l = idx / 384u;
    let im = A[U.p4 + l];
    A[U.p5 + idx] = A[U.p2 + idx] + A[U.p3 + idx] * im;
  } else if (op == 21u) {
    // Clamp initial x_t[B, L, 12] to prefix_r where inpaint_mask > 0.5
    let L = U.p1;
    let B = max(1u, U.p2);
    let span = L * 12u;
    if (idx >= B * span) { return; }
    let loc = idx % span;
    let l = loc / 12u;
    if (A[U.p5 + l] > 0.5) {
      A[U.p3 + idx] = A[U.p4 + loc];
    }
  } else if (op == 22u) {
    // Browser OpuslinMacroCriticV11 input builder: [B, M, 144] = [bf112, mp10, phys22]
    let M = U.p1;
    let B = max(1u, U.p6);
    let bSpan = M * 144u;
    if (idx >= B * bSpan) { return; }
    let batch = idx / bSpan;
    let rem = idx % bSpan;
    let m = rem / 144u;
    let c = rem % 144u;
    let bf_base = U.p2 + m * 112u;
    let mp_batch = U.p3 + batch * M * 10u;
    let mp_base = mp_batch + m * 10u;
    var outv = 0.0;
    if (c < 112u) {
      outv = A[bf_base + c];
    } else if (c < 122u) {
      outv = A[mp_base + (c - 112u)];
    } else {
      let ex = c - 122u;
      if (ex == 0u) {
        outv = select(0.0, A[mp_base + 0u] - A[mp_base - 10u + 0u], m > 0u);
      } else if (ex == 1u) {
        let d_cur = select(0.0, A[mp_base + 0u] - A[mp_base - 10u + 0u], m > 0u);
        let d_prv = select(0.0, A[mp_base - 10u + 0u] - A[mp_base - 20u + 0u], m > 1u);
        outv = select(0.0, d_cur - d_prv, m > 0u);
      } else if (ex == 2u) {
        outv = select(0.0, A[mp_base + 1u] - A[mp_base - 10u + 1u], m > 0u);
      } else if (ex == 3u) {
        let d_cur = select(0.0, A[mp_base + 1u] - A[mp_base - 10u + 1u], m > 0u);
        let d_prv = select(0.0, A[mp_base - 10u + 1u] - A[mp_base - 20u + 1u], m > 1u);
        outv = select(0.0, d_cur - d_prv, m > 0u);
      } else if (ex == 4u) {
        outv = select(0.0, A[mp_base + 8u] - A[mp_base - 10u + 8u], m > 0u);
      } else if (ex == 5u) {
        let d_cur = select(0.0, A[mp_base + 8u] - A[mp_base - 10u + 8u], m > 0u);
        let d_prv = select(0.0, A[mp_base - 10u + 8u] - A[mp_base - 20u + 8u], m > 1u);
        outv = select(0.0, d_cur - d_prv, m > 0u);
      } else if (ex <= 9u) {
        let fo_f = A[U.p5 + m];
        if (fo_f >= 0.0) {
          let fo = min(M - 1u, u32(fo_f));
          let fo_base = mp_batch + fo * 10u;
          let ch = select(select(select(8u, 7u, ex == 8u), 1u, ex == 7u), 0u, ex == 6u);
          outv = A[mp_base + ch] - A[fo_base + ch];
        }
      } else if (ex == 10u) {
        outv = A[bf_base + 96u] * (-A[mp_base + 1u]);
      } else if (ex == 11u) {
        outv = A[bf_base + 103u] * A[mp_base + 8u];
      } else if (ex == 12u) {
        outv = A[bf_base + 67u] * A[mp_base + 8u];
      } else if (ex == 13u) {
        outv = A[bf_base + 67u] * A[mp_base + 0u];
      } else if (ex == 14u) {
        outv = A[bf_base + 104u] * (-A[mp_base + 1u]);
      } else if (ex == 15u) {
        outv = A[bf_base + 105u] * A[mp_base + 8u];
      } else if (ex == 16u) {
        outv = A[bf_base + 104u] * A[mp_base + 8u];
      } else if (ex == 17u) {
        outv = A[bf_base + 105u] * A[mp_base + 0u];
      } else if (ex == 18u) {
        outv = A[bf_base + 106u] * A[mp_base + 2u];
      } else if (ex == 19u) {
        outv = A[bf_base + 111u] * (-A[mp_base + 1u]);
      } else if (ex == 20u) {
        outv = A[bf_base + 108u] * (-A[mp_base + 1u]);
      } else {
        var v_sum = 0.0;
        for (var j = 0u; j < M; j++) { v_sum += A[mp_batch + j * 10u + 0u]; }
        let v_mean = v_sum / max(1.0, f32(M));
        outv = (A[mp_base + 0u] - v_mean) * A[bf_base + 105u];
      }
    }
    A[U.p4 + idx] = outv;
  }
}
`;

// ============================================================================
// Tiny CPU Linear Helpers (Style+Loop FiLM, MacroFlow & NoteFlow AdaLN)
// ============================================================================

function cpuSilu(x: number): number {
  return x / (1.0 + Math.exp(-x));
}

function cpuSigmoid(x: number): number {
  return 1.0 / (1.0 + Math.exp(-x));
}

function cpuMatvecF32(lin: CpuLinearF32, x: Float32Array, out: Float32Array, siluOut = false) {
  const { w, b, n, k } = lin;
  for (let o = 0; o < n; o++) {
    let acc = b[o];
    const row = o * k;
    for (let i = 0; i < k; i++) acc += w[row + i] * x[i];
    out[o] = siluOut ? cpuSilu(acc) : acc;
  }
}

function cpuMatvecW8(lin: CpuLinearW8, x: Float32Array, out: Float32Array) {
  const { w, s, b, n, k, kPad } = lin;
  const inv127 = 1.0 / 127.0;
  for (let o = 0; o < n; o++) {
    let acc = 0;
    const row = o * kPad;
    for (let i = 0; i < k; i++) acc += w[row + i] * x[i];
    out[o] = acc * inv127 * s[o] + b[o];
  }
}

function computeSinusoidalEmbedCpu(
  val: number,
  freqs: Float32Array,
  eml0: CpuLinearF32,
  eml1: CpuLinearF32,
  mlp0: CpuLinearF32,
  mlp1: CpuLinearF32,
  out: Float32Array,
) {
  const sinIn = new Float32Array(64);
  const twoPi = 2.0 * Math.PI;
  for (let i = 0; i < 32; i++) {
    const a = val * freqs[i] * twoPi;
    sinIn[i] = Math.sin(a);
    sinIn[32 + i] = Math.cos(a);
  }
  const teHid = new Float32Array(64);
  const teOut = new Float32Array(64);
  cpuMatvecF32(eml0, sinIn, teHid, true);
  cpuMatvecF32(eml1, teHid, teOut, false);
  const tHid = new Float32Array(mlp0.n);
  cpuMatvecF32(mlp0, teOut, tHid, true);
  cpuMatvecF32(mlp1, tHid, out, false);
}

// ============================================================================
// Activation Arena Layout (ORV11: 112 Bar + MacroFlow Bo16 + MacroCritic 144 +
// Slim Phrase 192/224 + Huginn 1+4x6+1 + Prefix-Inpainting + Critic 208)
// ============================================================================

function alignF32(n: number): number {
  return (n + 63) & ~63;
}

const D_MACRO = OPUSLIN_V11_MACRO_DIM; // 256
const D_MACRO_FLOW = OPUSLIN_V11_MACRO_FLOW_DIM; // 256
const D_MCRITIC = OPUSLIN_V11_MACRO_CRITIC_DIM; // 128
const D_PHRASE = OPUSLIN_V11_PHRASE_DIM; // 192
const D_MODEL = OPUSLIN_V11_ENC_DIM; // 384
const D_CRITIC = OPUSLIN_V11_CRITIC_DIM; // 192

const MACRO_FILM_STRIDE = alignF32((1 * 4 + 4 * 2 * 7 + 1 * 4) * D_MACRO); // 16384
const PHRASE_FILM_STRIDE = alignF32((1 * 4 + 4 * 2 * 6 + 1 * 4) * D_PHRASE); // 10752
const ENC_FILM_STRIDE = alignF32((1 * 4 + 6 * 4 * 7 + 1 * 4) * D_MODEL); // 67584 (K up to 6!)
const MCRIT_FILM_STRIDE = alignF32((1 * 4 + 2 * 2 * 7 + 1 * 4) * D_MCRITIC); // 4608
const CRIT_FILM_STRIDE = alignF32((1 * 4 + 2 * 2 * 7 + 1 * 4) * D_CRITIC); // 6912
const MFLOW_COND_STRIDE = alignF32(2 * 9 * D_MACRO_FLOW + 2 * D_MACRO_FLOW); // 5120
const FLOW_COND_STRIDE = alignF32(4 * 9 * D_MODEL + 2 * D_MODEL); // 14592
const SBIAS_STRIDE = 64;

const OFF_BAR_IN = 0;
const OFF_BAR_X = OFF_BAR_IN + alignF32(OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_BAR_FEATURE_DIM);
const OFF_BAR_H0 = OFF_BAR_X + alignF32(OPUSLIN_V11_MAX_BARS * D_MACRO);
const OFF_BAR_D0 = OFF_BAR_H0 + alignF32(OPUSLIN_V11_MAX_BARS * D_MACRO);
const OFF_BAR_H = OFF_BAR_D0 + alignF32(OPUSLIN_V11_MAX_BARS * 32);
const OFF_BAR_T1 = OFF_BAR_H + alignF32(OPUSLIN_V11_MAX_BARS * D_MACRO);
const OFF_BAR_T2 = OFF_BAR_T1 + alignF32(OPUSLIN_V11_MAX_BARS * 4 * D_MACRO);
const OFF_BAR_PLAN = OFF_BAR_T2 + alignF32(OPUSLIN_V11_MAX_BARS * 2 * D_MACRO);
const OFF_BAR_POOL = OFF_BAR_PLAN + alignF32(OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_BAR_TARGET_DIM);
const OFF_BAR_POOL_S0 = OFF_BAR_POOL + alignF32(D_MACRO);
const OFF_BAR_FO = OFF_BAR_POOL_S0 + alignF32(D_MACRO);
const OFF_BAR_GRAPH_ATTR = OFF_BAR_FO + alignF32(OPUSLIN_V11_MAX_BARS);
const OFF_BAR_CTX_S0 = OFF_BAR_GRAPH_ATTR + alignF32(OPUSLIN_V11_MAX_BARS * 4);
const OFF_BAR_PRIOR_S0 = OFF_BAR_CTX_S0 + alignF32(OPUSLIN_V11_MAX_BARS * D_MACRO);
const OFF_BAR_CTX_SK =
  OFF_BAR_PRIOR_S0 + alignF32(OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_BAR_TARGET_DIM);
const OFF_BAR_PRIOR_SK = OFF_BAR_CTX_SK + alignF32(OPUSLIN_V11_MAX_BARS * D_MACRO);
const OFF_BAR_MACRO_S0 =
  OFF_BAR_PRIOR_SK + alignF32(OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_BAR_TARGET_DIM);
const OFF_BAR_MACRO_ACTIVE =
  OFF_BAR_MACRO_S0 + alignF32(OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_MACRO_RAW_DIM);
const OFF_MF_CTX =
  OFF_BAR_MACRO_ACTIVE + alignF32(OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_MACRO_RAW_DIM);
const OFF_MF_XT = OFF_MF_CTX + alignF32(OPUSLIN_V11_MAX_BARS * D_MACRO_FLOW);
const OFF_MF_MP =
  OFF_MF_XT + alignF32(MAX_MACRO_BEST_OF * OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_BAR_TARGET_DIM);

// Per-window inputs, LoopCD & Causal Prefix-Inpainting buffers
const OFF_NOTE_IN =
  OFF_MF_MP + alignF32(MAX_MACRO_BEST_OF * OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_BAR_TARGET_DIM);
const OFF_NOTE_BIDX = OFF_NOTE_IN + alignF32(WINDOW_LEN * OPUSLIN_V11_FEATURE_DIM);
const OFF_NOTE_WPID = OFF_NOTE_BIDX + alignF32(WINDOW_LEN);
const OFF_NOTE_MACRO = OFF_NOTE_WPID + alignF32(WINDOW_LEN);
const OFF_NOTE_PHRASE = OFF_NOTE_MACRO + alignF32(WINDOW_LEN * OPUSLIN_V11_MACRO_COND_DIM);
const OFF_ROPE_COS = OFF_NOTE_PHRASE + alignF32(WINDOW_LEN * OPUSLIN_V11_PHRASE_COND_DIM);
const OFF_ROPE_SIN = OFF_ROPE_COS + alignF32(WINDOW_LEN * 16);
const OFF_GRAPH_ATTR = OFF_ROPE_SIN + alignF32(WINDOW_LEN * 16);
const OFF_CLM_GATE = OFF_GRAPH_ATTR + alignF32(WINDOW_LEN * 4);
const OFF_MU_LOOP1 = OFF_CLM_GATE + alignF32(WINDOW_LEN);
const OFF_PREFIX_PRED = OFF_MU_LOOP1 + alignF32(WINDOW_LEN * OPUSLIN_V11_TARGET_DIM);
const OFF_PREFIX_R = OFF_PREFIX_PRED + alignF32(WINDOW_LEN * OPUSLIN_V11_TARGET_DIM);
const OFF_INPAINT_MASK = OFF_PREFIX_R + alignF32(WINDOW_LEN * OPUSLIN_V11_TARGET_DIM);
const OFF_PREFIX_FEAT = OFF_INPAINT_MASK + alignF32(WINDOW_LEN);
const OFF_PREFIX_CTX = OFF_PREFIX_FEAT + alignF32(WINDOW_LEN * 16);
const OFF_FLOW_CTX_EFF = OFF_PREFIX_CTX + alignF32(WINDOW_LEN * D_MODEL);

// Slimmed Phrase scratch (D_PHRASE = 192)
const OFF_PHR_X = OFF_FLOW_CTX_EFF + alignF32(WINDOW_LEN * D_MODEL);
const OFF_PHR_H0 = OFF_PHR_X + alignF32(OPUSLIN_V11_MAX_WIN_PHRASES * D_PHRASE);
const OFF_PHR_D0 = OFF_PHR_H0 + alignF32(OPUSLIN_V11_MAX_WIN_PHRASES * D_PHRASE);
const OFF_PHR_H = OFF_PHR_D0 + alignF32(OPUSLIN_V11_MAX_WIN_PHRASES * 32);
const OFF_PHR_T1 = OFF_PHR_H + alignF32(OPUSLIN_V11_MAX_WIN_PHRASES * D_PHRASE);
const OFF_PHR_T2 = OFF_PHR_T1 + alignF32(OPUSLIN_V11_MAX_WIN_PHRASES * 4 * D_PHRASE);
const OFF_PHR_PLAN = OFF_PHR_T2 + alignF32(OPUSLIN_V11_MAX_WIN_PHRASES * 2 * D_PHRASE);

const CAND_STRIDE = alignF32(WINDOW_LEN * OPUSLIN_V11_TARGET_DIM);

interface ArenaLayoutV11 {
  maxBatch: 2 | 4;
  maxBatchM: number;
  OFF_X: number;
  OFF_H: number;
  OFF_H0: number;
  OFF_D0: number;
  OFF_LOOP_INJ: number;
  OFF_T1: number;
  OFF_T2: number;
  OFF_ENC_CTX: number;
  OFF_FLOW_CTX: number;
  OFF_MU_S0: number;
  OFF_MU_SK: number;
  OFF_V: number;
  OFF_FILM_M_S0: number;
  OFF_FILM_M_SK: number;
  OFF_FILM_P_S0: number;
  OFF_FILM_P_SK: number;
  OFF_FILM_E_S0: number;
  OFF_FILM_E_SK: number;
  OFF_FILM_MCRIT: number;
  OFF_FILM_CRIT: number;
  OFF_SBIAS_M_S0: number;
  OFF_SBIAS_M_SK: number;
  OFF_SBIAS_P_S0: number;
  OFF_SBIAS_P_SK: number;
  OFF_SBIAS_E_S0: number;
  OFF_SBIAS_E_SK: number;
  OFF_MFLOW_COND: number;
  OFF_FLOW_COND: number;
  OFF_CAND_XT: number;
  OFF_CAND_Y: number;
  OFF_CRIT_IN: number;
  OFF_CRIT_TOK: number;
  OFF_CRIT_PATTN: number;
  OFF_CRIT_TOUCH: number;
  OFF_CRIT_PSTATS: number;
  OFF_CRIT_POOL: number;
  OFF_CRIT_SH0: number;
  OFF_CRIT_STRUCT: number;
  OFF_CRIT_SCORES: number;
  ACT_TOTAL_F32: number;
}

function createArenaLayoutV11(maxBatch: 2 | 4): ArenaLayoutV11 {
  const maxBatchM = maxBatch * WINDOW_LEN;
  const OFF_X =
    OFF_PHR_PLAN + alignF32(OPUSLIN_V11_MAX_WIN_PHRASES * OPUSLIN_V11_PHRASE_TARGET_DIM);
  const OFF_H = OFF_X + alignF32(maxBatchM * D_MODEL);
  const OFF_H0 = OFF_H + alignF32(maxBatchM * D_MODEL);
  const OFF_D0 = OFF_H0 + alignF32(maxBatchM * D_MODEL);
  const OFF_LOOP_INJ = OFF_D0 + alignF32(maxBatchM * 64);
  const OFF_T1 = OFF_LOOP_INJ + alignF32(WINDOW_LEN * D_MODEL);
  const OFF_T2 = OFF_T1 + alignF32(Math.max(maxBatchM * 1536, WINDOW_LEN * 2048));
  const OFF_ENC_CTX = OFF_T2 + alignF32(Math.max(maxBatchM * 768, WINDOW_LEN * 1024));
  const OFF_FLOW_CTX = OFF_ENC_CTX + alignF32(WINDOW_LEN * D_MODEL);
  const OFF_MU_S0 = OFF_FLOW_CTX + alignF32(WINDOW_LEN * D_MODEL);
  const OFF_MU_SK = OFF_MU_S0 + alignF32(WINDOW_LEN * OPUSLIN_V11_TARGET_DIM);
  const OFF_V = OFF_MU_SK + alignF32(WINDOW_LEN * OPUSLIN_V11_TARGET_DIM);

  const OFF_FILM_M_S0 = OFF_V + alignF32(maxBatchM * OPUSLIN_V11_TARGET_DIM);
  const OFF_FILM_M_SK = OFF_FILM_M_S0 + MACRO_FILM_STRIDE;
  const OFF_FILM_P_S0 = OFF_FILM_M_SK + MACRO_FILM_STRIDE;
  const OFF_FILM_P_SK = OFF_FILM_P_S0 + PHRASE_FILM_STRIDE;
  const OFF_FILM_E_S0 = OFF_FILM_P_SK + PHRASE_FILM_STRIDE;
  const OFF_FILM_E_SK = OFF_FILM_E_S0 + ENC_FILM_STRIDE;
  const OFF_FILM_MCRIT = OFF_FILM_E_SK + ENC_FILM_STRIDE;
  const OFF_FILM_CRIT = OFF_FILM_MCRIT + MCRIT_FILM_STRIDE;

  const OFF_SBIAS_M_S0 = OFF_FILM_CRIT + CRIT_FILM_STRIDE;
  const OFF_SBIAS_M_SK = OFF_SBIAS_M_S0 + SBIAS_STRIDE;
  const OFF_SBIAS_P_S0 = OFF_SBIAS_M_SK + SBIAS_STRIDE;
  const OFF_SBIAS_P_SK = OFF_SBIAS_P_S0 + SBIAS_STRIDE;
  const OFF_SBIAS_E_S0 = OFF_SBIAS_P_SK + SBIAS_STRIDE;
  const OFF_SBIAS_E_SK = OFF_SBIAS_E_S0 + SBIAS_STRIDE;

  const OFF_MFLOW_COND = OFF_SBIAS_E_SK + SBIAS_STRIDE;
  const OFF_FLOW_COND = OFF_MFLOW_COND + 4 * MFLOW_COND_STRIDE;
  const OFF_CAND_XT = OFF_FLOW_COND + 4 * FLOW_COND_STRIDE;
  const OFF_CAND_Y = OFF_CAND_XT + MAX_BEST_OF * CAND_STRIDE;
  const OFF_CRIT_IN = OFF_CAND_Y + MAX_BEST_OF * CAND_STRIDE;
  const OFF_CRIT_TOK = OFF_CRIT_IN + alignF32(maxBatchM * OPUSLIN_V11_CRITIC_IN_DIM);
  const OFF_CRIT_PATTN = OFF_CRIT_TOK + alignF32(maxBatchM);
  const OFF_CRIT_TOUCH = OFF_CRIT_PATTN + alignF32(maxBatchM);
  const OFF_CRIT_PSTATS = OFF_CRIT_TOUCH + alignF32(MAX_MACRO_BEST_OF);
  const OFF_CRIT_POOL = OFF_CRIT_PSTATS + alignF32(MAX_MACRO_BEST_OF * 2);
  const OFF_CRIT_SH0 = OFF_CRIT_POOL + alignF32(MAX_MACRO_BEST_OF * 2 * D_CRITIC);
  const OFF_CRIT_STRUCT = OFF_CRIT_SH0 + alignF32(MAX_MACRO_BEST_OF * 64);
  const OFF_CRIT_SCORES = OFF_CRIT_STRUCT + alignF32(MAX_MACRO_BEST_OF);
  const ACT_TOTAL_F32 = OFF_CRIT_SCORES + alignF32(MAX_MACRO_BEST_OF);

  return {
    maxBatch,
    maxBatchM,
    OFF_X,
    OFF_H,
    OFF_H0,
    OFF_D0,
    OFF_LOOP_INJ,
    OFF_T1,
    OFF_T2,
    OFF_ENC_CTX,
    OFF_FLOW_CTX,
    OFF_MU_S0,
    OFF_MU_SK,
    OFF_V,
    OFF_FILM_M_S0,
    OFF_FILM_M_SK,
    OFF_FILM_P_S0,
    OFF_FILM_P_SK,
    OFF_FILM_E_S0,
    OFF_FILM_E_SK,
    OFF_FILM_MCRIT,
    OFF_FILM_CRIT,
    OFF_SBIAS_M_S0,
    OFF_SBIAS_M_SK,
    OFF_SBIAS_P_S0,
    OFF_SBIAS_P_SK,
    OFF_SBIAS_E_S0,
    OFF_SBIAS_E_SK,
    OFF_MFLOW_COND,
    OFF_FLOW_COND,
    OFF_CAND_XT,
    OFF_CAND_Y,
    OFF_CRIT_IN,
    OFF_CRIT_TOK,
    OFF_CRIT_PATTN,
    OFF_CRIT_TOUCH,
    OFF_CRIT_PSTATS,
    OFF_CRIT_POOL,
    OFF_CRIT_SH0,
    OFF_CRIT_STRUCT,
    OFF_CRIT_SCORES,
    ACT_TOTAL_F32,
  };
}

interface CachedWindowGpuV11 {
  encLoopsUncond: number;
  encLoopsStyled: number;
  macroSig: string;
  muUncond: Float32Array | null;
  muStyled: Float32Array | null;
  flowCtxUncond: Float32Array | null;
  flowCtxStyled: Float32Array | null;
}

interface ScoreWebGpuCacheV11 {
  key: string;
  extracted: ReturnType<typeof extractOpuslinV11Features>;
  noteBarIdxF32: Float32Array;
  windows: Array<[number, number]>;
  barEncS0Ready: boolean;
  uncondTempoBias: number;
  styledKey: string;
  barEncSkReady: boolean;
  styledTempoBias: number;
  winCache: CachedWindowGpuV11[];
}

export function packBarGraphAttrV11(
  barFirstOcc: ArrayLike<number>,
  barSectionId: ArrayLike<number>,
  barFeatures112: Float32Array,
  M: number,
): Uint32Array {
  const roots = computeBarThemeRootsV11(barFirstOcc, M);
  const out = new Uint32Array(M * 4);
  for (let m = 0; m < M; m++) {
    out[m * 4 + 0] = roots[m] >>> 0;
    out[m * 4 + 1] = barSectionId[m] >>> 0;
    out[m * 4 + 2] = m >>> 0;
    out[m * 4 + 3] = isBarCadenceAnchorV11(barFeatures112, m) ? 1 : 0;
  }
  return out;
}

export function packGraphAttrV11(
  gid: ArrayLike<number>,
  features176: Float32Array,
  noteBarIdx: ArrayLike<number>,
  winPhraseIdx: ArrayLike<number>,
  start: number,
  L: number,
): Uint32Array {
  const gAttr = new Uint32Array(L * 4);
  const g0 = gid[start];
  for (let i = 0; i < L; i++) {
    const fOff = (start + i) * OPUSLIN_V11_FEATURE_DIM;
    const mBit = features176[fOff + 35] > 0.85 ? 1 : 0;
    const hBit = features176[fOff + 76] > 0 ? 2 : 0;
    let st = 0;
    let stMax = features176[fOff + 128];
    for (let s = 1; s < 4; s++) {
      const v = features176[fOff + 128 + s];
      if (v > stMax) {
        stMax = v;
        st = s;
      }
    }
    const cBit = features176[fOff + 132] >= 0.45 ? 16 : 0;
    const oBit = features176[fOff + 141] > 0.05 ? 32 : 0;
    gAttr[i * 4 + 0] = (gid[start + i] - g0) >>> 0;
    gAttr[i * 4 + 1] = (mBit | hBit | (st << 2) | cBit | oBit) >>> 0;
    gAttr[i * 4 + 2] = winPhraseIdx[i] >>> 0;
    gAttr[i * 4 + 3] = noteBarIdx[start + i] >>> 0;
  }
  return gAttr;
}

function buildLoopedFilmTable(
  sCond: Float32Array,
  loopEmb: Float32Array,
  preFilms: CpuLinearW8[],
  coreFilms: CpuLinearW8[],
  codaFilms: CpuLinearW8[],
  maxLoops: number,
  D: number,
  useConv: boolean,
): Float32Array {
  const cDim = sCond.length;
  const coreChunks = useConv ? 7 : 6;
  const totalF32 =
    (preFilms.length * 4 + maxLoops * coreFilms.length * coreChunks + codaFilms.length * 4) * D;
  const out = new Float32Array(totalF32);
  let pos = 0;

  for (let i = 0; i < preFilms.length; i++) {
    cpuMatvecW8(preFilms[i], sCond, out.subarray(pos, pos + 4 * D));
    pos += 4 * D;
  }

  const condK = new Float32Array(cDim);
  for (let k = 0; k < maxLoops; k++) {
    const lb = k * cDim;
    for (let j = 0; j < cDim; j++) condK[j] = sCond[j] + loopEmb[lb + j];
    for (let i = 0; i < coreFilms.length; i++) {
      const slot = out.subarray(pos, pos + coreChunks * D);
      cpuMatvecW8(coreFilms[i], condK, slot);
      for (let d = 0; d < D; d++) {
        slot[2 * D + d] = cpuSigmoid(slot[2 * D + d]);
        slot[5 * D + d] = cpuSigmoid(slot[5 * D + d]);
        if (useConv) slot[6 * D + d] = cpuSigmoid(slot[6 * D + d]);
      }
      pos += coreChunks * D;
    }
  }

  for (let i = 0; i < codaFilms.length; i++) {
    cpuMatvecW8(codaFilms[i], sCond, out.subarray(pos, pos + 4 * D));
    pos += 4 * D;
  }

  return out;
}

export interface ChunkedGpuPacingV11 {
  gentle: boolean;
  runBatch: number;
  isSubLayer: boolean;
  encStep: number;
  flowStep: number;
  criticStep: number;
  breatherMs: number;
  fuseCombineAndCritic: boolean;
}

export function getChunkedGpuPacingV11(opts: {
  isBg: boolean;
  isStreamingAfterStart: boolean;
  maxBatch: number;
  gpuPaceTier: 0 | 1 | 2;
}): ChunkedGpuPacingV11 {
  const { isBg, isStreamingAfterStart, maxBatch, gpuPaceTier } = opts;
  const gentle = isBg || isStreamingAfterStart;
  return {
    gentle,
    runBatch: gentle ? 1 : maxBatch,
    isSubLayer: gentle && gpuPaceTier >= 2,
    encStep: !gentle ? 4 : gpuPaceTier === 0 ? 2 : 1,
    flowStep: !gentle ? 4 : gpuPaceTier === 0 ? 2 : 1,
    criticStep: !gentle ? 6 : gpuPaceTier === 0 ? 2 : 1,
    breatherMs: isBg ? 10 : !isStreamingAfterStart ? 0 : gpuPaceTier === 0 ? 0 : 4,
    fuseCombineAndCritic: !gentle,
  };
}

export interface RawParityResultV11 {
  barMacro: Float32Array;
  tempoBias: number;
  macroCriticScore: number;
  scoreCtx: Float32Array;
  muStyled: Float32Array;
  yOut: Float32Array;
  criticScore: number;
}

export class RubatoWebGpuEngineV11 {
  private device: GPUDevice;
  private cfg: Orv11Header['config'];
  private tensors: Record<string, TensorDesc>;
  private arena: ArenaLayoutV11;
  private weightsBuf: GPUBuffer;
  private actBuf: GPUBuffer;
  private uniBuf: GPUBuffer;
  private readBuf: GPUBuffer;
  private bindGroup: GPUBindGroup;

  private pW8!: GPUComputePipeline;
  private pF32!: GPUComputePipeline;
  private pLN!: GPUComputePipeline;
  private pAttnPlain!: GPUComputePipeline;
  private pAttnBar3!: GPUComputePipeline;
  private pAttnGraph!: GPUComputePipeline;
  private pDw!: GPUComputePipeline;
  private pUtil!: GPUComputePipeline;

  private uniCpu = new Uint32Array((MAX_DISPATCH_SLOTS * UNIFORM_STRIDE) / 4);
  private uniCpuF32 = new Float32Array(this.uniCpu.buffer);
  private uniSlot = 0;

  private styleProtos: Float32Array;

  // MacroEncoder CPU style tables
  private mS0: CpuLinearF32;
  private mS1: CpuLinearF32;
  private mLemb: Float32Array;
  private mPreFilms: CpuLinearW8[];
  private mCoreFilms: CpuLinearW8[];
  private mCodaFilms: CpuLinearW8[];
  private mSbias: CpuLinearF32;
  private mTb0: CpuLinearF32;
  private mTb1: CpuLinearF32;

  // MacroFlow CPU AdaLN tables (iMF dt_embed!)
  private mfTfreqs: Float32Array;
  private mfTemlp0: CpuLinearF32;
  private mfTemlp1: CpuLinearF32;
  private mfTmlp0: CpuLinearF32;
  private mfTmlp1: CpuLinearF32;
  private mfDtfreqs: Float32Array;
  private mfDtemlp0: CpuLinearF32;
  private mfDtemlp1: CpuLinearF32;
  private mfDtmlp0: CpuLinearF32;
  private mfDtmlp1: CpuLinearF32;
  private mfSmlp0: CpuLinearF32;
  private mfSmlp1: CpuLinearF32;
  private mfCmlp0: CpuLinearF32;
  private mfCmlp1: CpuLinearF32;
  private mfBada: CpuLinearW8[];
  private mfFada: CpuLinearW8;

  // Slimmed PhraseArchitect CPU style tables
  private pS0: CpuLinearF32;
  private pS1: CpuLinearF32;
  private pLemb: Float32Array;
  private pPreFilms: CpuLinearW8[];
  private pCoreFilms: CpuLinearW8[];
  private pCodaFilms: CpuLinearW8[];
  private pSbias: CpuLinearF32;

  // Huginn 1+4+1 ScoreEncoder CPU style tables
  private eS0: CpuLinearF32;
  private eS1: CpuLinearF32;
  private eLemb: Float32Array;
  private ePreFilms: CpuLinearW8[];
  private eCoreFilms: CpuLinearW8[];
  private eCodaFilms: CpuLinearW8[];
  private eSbias: CpuLinearF32;

  // NoteFlow CPU AdaLN tables (iMF dt_embed!)
  private fTfreqs: Float32Array;
  private fTemlp0: CpuLinearF32;
  private fTemlp1: CpuLinearF32;
  private fTmlp0: CpuLinearF32;
  private fTmlp1: CpuLinearF32;
  private fDtfreqs: Float32Array;
  private fDtemlp0: CpuLinearF32;
  private fDtemlp1: CpuLinearF32;
  private fDtmlp0: CpuLinearF32;
  private fDtmlp1: CpuLinearF32;
  private fSmlp0: CpuLinearF32;
  private fSmlp1: CpuLinearF32;
  private fCmlp0: CpuLinearF32;
  private fCmlp1: CpuLinearF32;
  private fBada: CpuLinearW8[];
  private fFada: CpuLinearW8;

  private mStyleCondZero: Float32Array;
  private mflowCondScratch = new Float32Array(MFLOW_COND_STRIDE);
  private condScratch = new Float32Array(FLOW_COND_STRIDE);
  private scoreCache: ScoreWebGpuCacheV11 | null = null;
  private readonly tightGpu: boolean;
  private slowGpu = false;
  private gpuPaceTier: 0 | 1 | 2;
  private disposed = false;

  private constructor(
    device: GPUDevice,
    header: Orv11Header,
    blob: Uint8Array,
    dataOffset: number,
    arena: ArenaLayoutV11,
    tightGpu: boolean,
    bgl: GPUBindGroupLayout,
  ) {
    this.device = device;
    this.cfg = header.config;
    this.tensors = header.tensors;
    this.arena = arena;
    this.tightGpu = tightGpu;
    this.gpuPaceTier = tightGpu ? 2 : 0;

    const rawWeights = blob.subarray(dataOffset);
    const alignedWBytes = (rawWeights.byteLength + 15) & ~15;
    this.weightsBuf = device.createBuffer({
      size: alignedWBytes,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    if (alignedWBytes === rawWeights.byteLength) {
      device.queue.writeBuffer(
        this.weightsBuf,
        0,
        rawWeights.buffer,
        rawWeights.byteOffset,
        rawWeights.byteLength,
      );
    } else {
      const padded = new Uint8Array(alignedWBytes);
      padded.set(rawWeights);
      device.queue.writeBuffer(this.weightsBuf, 0, padded);
    }

    this.actBuf = device.createBuffer({
      size: arena.ACT_TOTAL_F32 * 4,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
    });

    this.uniBuf = device.createBuffer({
      size: MAX_DISPATCH_SLOTS * UNIFORM_STRIDE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    const maxReadBytes = Math.max(
      (MAX_BEST_OF * CAND_STRIDE +
        MAX_MACRO_BEST_OF +
        2 * WINDOW_LEN * OPUSLIN_V11_TARGET_DIM +
        WINDOW_LEN * D_MODEL) *
        4,
      (OPUSLIN_V11_MAX_BARS * OPUSLIN_V11_MACRO_RAW_DIM +
        D_MACRO +
        WINDOW_LEN * (D_MODEL + 2 * OPUSLIN_V11_TARGET_DIM) +
        32) *
        4,
    );
    this.readBuf = device.createBuffer({
      size: maxReadBytes,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });

    this.bindGroup = device.createBindGroup({
      layout: bgl,
      entries: [
        { binding: 0, resource: { buffer: this.weightsBuf } },
        { binding: 1, resource: { buffer: this.actBuf } },
        { binding: 2, resource: { buffer: this.uniBuf, size: UNIFORM_STRIDE } },
      ],
    });

    const viewF32 = (name: string): Float32Array => {
      const t = this.tensors[name];
      return new Float32Array(
        rawWeights.buffer.slice(
          rawWeights.byteOffset + t.off,
          rawWeights.byteOffset + t.off + t.len,
        ),
      );
    };
    const viewLinF32 = (prefix: string): CpuLinearF32 => {
      const tw = this.tensors[`${prefix}.w`];
      return {
        w: viewF32(`${prefix}.w`),
        b: viewF32(`${prefix}.b`),
        n: tw.shape[0],
        k: tw.shape[1],
      };
    };
    const viewLinW8 = (prefix: string): CpuLinearW8 => {
      const tw = this.tensors[`${prefix}.w`];
      const wBytes = rawWeights.buffer.slice(
        rawWeights.byteOffset + tw.off,
        rawWeights.byteOffset + tw.off + tw.len,
      );
      return {
        w: new Int8Array(wBytes),
        s: viewF32(`${prefix}.s`),
        b: viewF32(`${prefix}.b`),
        n: tw.shape[0],
        k: tw.shape[1],
        kPad: tw.k_pad ?? tw.shape[1],
      };
    };

    this.styleProtos = viewF32('style.protos');

    this.mS0 = viewLinF32('m.s0');
    this.mS1 = viewLinF32('m.s1');
    this.mLemb = viewF32('m.lemb');
    this.mPreFilms = Array.from({ length: this.cfg.macro_pre_layers }, (_, i) =>
      viewLinW8(`m.pre${i}.film`),
    );
    this.mCoreFilms = Array.from({ length: this.cfg.macro_core_layers }, (_, i) =>
      viewLinW8(`m.c${i}.film`),
    );
    this.mCodaFilms = Array.from({ length: this.cfg.macro_coda_layers }, (_, i) =>
      viewLinW8(`m.cod${i}.film`),
    );
    this.mSbias = viewLinF32('m.sbias');
    this.mTb0 = viewLinF32('m.tb0');
    this.mTb1 = viewLinF32('m.tb1');

    this.mfTfreqs = viewF32('mf.tfreqs');
    this.mfTemlp0 = viewLinF32('mf.temlp0');
    this.mfTemlp1 = viewLinF32('mf.temlp1');
    this.mfTmlp0 = viewLinF32('mf.tmlp0');
    this.mfTmlp1 = viewLinF32('mf.tmlp1');
    this.mfDtfreqs = viewF32('mf.dtfreqs');
    this.mfDtemlp0 = viewLinF32('mf.dtemlp0');
    this.mfDtemlp1 = viewLinF32('mf.dtemlp1');
    this.mfDtmlp0 = viewLinF32('mf.dtmlp0');
    this.mfDtmlp1 = viewLinF32('mf.dtmlp1');
    this.mfSmlp0 = viewLinF32('mf.smlp0');
    this.mfSmlp1 = viewLinF32('mf.smlp1');
    this.mfCmlp0 = viewLinF32('mf.cmlp0');
    this.mfCmlp1 = viewLinF32('mf.cmlp1');
    this.mfBada = Array.from({ length: this.cfg.macro_flow_layers }, (_, i) =>
      viewLinW8(`mf.b${i}.ada`),
    );
    this.mfFada = viewLinW8('mf.fada');

    this.pS0 = viewLinF32('p.s0');
    this.pS1 = viewLinF32('p.s1');
    this.pLemb = viewF32('p.lemb');
    this.pPreFilms = Array.from({ length: this.cfg.phrase_pre_layers }, (_, i) =>
      viewLinW8(`p.pre${i}.film`),
    );
    this.pCoreFilms = Array.from({ length: this.cfg.phrase_core_layers }, (_, i) =>
      viewLinW8(`p.c${i}.film`),
    );
    this.pCodaFilms = Array.from({ length: this.cfg.phrase_coda_layers }, (_, i) =>
      viewLinW8(`p.cod${i}.film`),
    );
    this.pSbias = viewLinF32('p.sbias');

    this.eS0 = viewLinF32('e.s0');
    this.eS1 = viewLinF32('e.s1');
    this.eLemb = viewF32('e.lemb');
    this.ePreFilms = Array.from({ length: this.cfg.enc_pre_layers }, (_, i) =>
      viewLinW8(`e.pre${i}.film`),
    );
    this.eCoreFilms = Array.from({ length: this.cfg.enc_core_layers }, (_, i) =>
      viewLinW8(`e.c${i}.film`),
    );
    this.eCodaFilms = Array.from({ length: this.cfg.enc_coda_layers }, (_, i) =>
      viewLinW8(`e.cod${i}.film`),
    );
    this.eSbias = viewLinF32('e.sbias');

    this.fTfreqs = viewF32('f.tfreqs');
    this.fTemlp0 = viewLinF32('f.temlp0');
    this.fTemlp1 = viewLinF32('f.temlp1');
    this.fTmlp0 = viewLinF32('f.tmlp0');
    this.fTmlp1 = viewLinF32('f.tmlp1');
    this.fDtfreqs = viewF32('f.dtfreqs');
    this.fDtemlp0 = viewLinF32('f.dtemlp0');
    this.fDtemlp1 = viewLinF32('f.dtemlp1');
    this.fDtmlp0 = viewLinF32('f.dtmlp0');
    this.fDtmlp1 = viewLinF32('f.dtmlp1');
    this.fSmlp0 = viewLinF32('f.smlp0');
    this.fSmlp1 = viewLinF32('f.smlp1');
    this.fCmlp0 = viewLinF32('f.cmlp0');
    this.fCmlp1 = viewLinF32('f.cmlp1');
    this.fBada = Array.from({ length: this.cfg.flow_layers }, (_, i) => viewLinW8(`f.b${i}.ada`));
    this.fFada = viewLinW8('f.fada');

    if (this.cfg.has_macro_critic) {
      const mcCond = viewF32('mc.cond');
      const mcLemb = viewF32('mc.lemb');
      const mcPre = Array.from({ length: this.cfg.macro_critic_pre_layers }, (_, i) =>
        viewLinW8(`mc.pre${i}.film`),
      );
      const mcCore = Array.from({ length: this.cfg.macro_critic_core_layers }, (_, i) =>
        viewLinW8(`mc.c${i}.film`),
      );
      const mcCoda = Array.from({ length: this.cfg.macro_critic_coda_layers }, (_, i) =>
        viewLinW8(`mc.cod${i}.film`),
      );
      const mcBuf = buildLoopedFilmTable(
        mcCond,
        mcLemb,
        mcPre,
        mcCore,
        mcCoda,
        this.cfg.macro_critic_max_loops,
        D_MCRITIC,
        true,
      );
      device.queue.writeBuffer(
        this.actBuf,
        arena.OFF_FILM_MCRIT * 4,
        mcBuf.buffer as ArrayBuffer,
        mcBuf.byteOffset,
        mcBuf.byteLength,
      );
    }

    if (this.cfg.has_critic) {
      const cCond = viewF32('c.cond');
      const cLemb = viewF32('c.lemb');
      const cPre = Array.from({ length: this.cfg.critic_pre_layers }, (_, i) =>
        viewLinW8(`c.pre${i}.film`),
      );
      const cCore = Array.from({ length: this.cfg.critic_core_layers }, (_, i) =>
        viewLinW8(`c.c${i}.film`),
      );
      const cCoda = Array.from({ length: this.cfg.critic_coda_layers }, (_, i) =>
        viewLinW8(`c.cod${i}.film`),
      );
      const cBuf = buildLoopedFilmTable(
        cCond,
        cLemb,
        cPre,
        cCore,
        cCoda,
        this.cfg.critic_max_loops,
        D_CRITIC,
        true,
      );
      device.queue.writeBuffer(
        this.actBuf,
        arena.OFF_FILM_CRIT * 4,
        cBuf.buffer as ArrayBuffer,
        cBuf.byteOffset,
        cBuf.byteLength,
      );
    }

    // Upload unconditional (z = 0) Looped FiLM+Gate tables + direct style biases ONCE forever
    this.mStyleCondZero = this.uploadStyleCondTables(
      new Float32Array(OPUSLIN_V11_STYLE_DIM),
      arena.OFF_FILM_M_S0,
      arena.OFF_FILM_P_S0,
      arena.OFF_FILM_E_S0,
      arena.OFF_SBIAS_M_S0,
      arena.OFF_SBIAS_P_S0,
      arena.OFF_SBIAS_E_S0,
    );
  }

  static async create(
    blob: Uint8Array,
    onDeviceLost?: () => void,
    options?: { forceF32?: boolean; maxBatch?: 2 | 4; maxWorkgroupStorageBytes?: number },
  ): Promise<RubatoWebGpuEngineV11> {
    if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
      throw new Error('WebGPU unavailable');
    }
    const adapter =
      (await navigator.gpu
        .requestAdapter({ powerPreference: 'high-performance' })
        .catch(() => null)) ?? (await navigator.gpu.requestAdapter().catch(() => null));
    if (!adapter) throw new Error('No WebGPU adapter available');

    const dv = new DataView(blob.buffer, blob.byteOffset, 16);
    const magic = dv.getUint32(0, true);
    if (magic !== MAGIC_ORV11) throw new Error('Invalid ORV11 weight header');
    const headerLen = dv.getUint32(8, true);
    const dataOffset = dv.getUint32(12, true);
    const headerJson = new TextDecoder().decode(blob.subarray(16, 16 + headerLen));
    const header = JSON.parse(headerJson) as Orv11Header;

    const limits = adapter.limits;
    const useF16 = !options?.forceF32 && adapter.features.has('shader-f16');
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const maxTouch = typeof navigator !== 'undefined' ? (navigator.maxTouchPoints ?? 0) : 0;
    const isMobile =
      /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (maxTouch > 1 && /Macintosh|Mac OS/i.test(ua));
    const devMem =
      typeof navigator !== 'undefined'
        ? ((navigator as { deviceMemory?: number }).deviceMemory ?? 8)
        : 8;
    const tightGpu =
      isMobile ||
      devMem <= 4 ||
      limits.maxStorageBufferBindingSize < 96 * 1024 * 1024 ||
      limits.maxBufferSize < 160 * 1024 * 1024;
    const maxBatch: 2 | 4 = options?.maxBatch ?? (tightGpu ? 2 : 4);
    const arena = createArenaLayoutV11(maxBatch);

    const weightsBytes = (blob.byteLength - dataOffset + 15) & ~15;
    const actBytes = arena.ACT_TOTAL_F32 * 4;
    const minStorageNeed = Math.max(weightsBytes, actBytes);
    if (
      limits.maxStorageBufferBindingSize < minStorageNeed ||
      limits.maxBufferSize < minStorageNeed
    ) {
      throw new Error(
        `WebGPU buffer limit too small (${limits.maxStorageBufferBindingSize} < ${minStorageNeed})`,
      );
    }
    if (
      limits.maxComputeInvocationsPerWorkgroup < 128 ||
      limits.maxComputeWorkgroupStorageSize < 10240
    ) {
      throw new Error('WebGPU compute workgroup limit below v11 baseline');
    }

    const reqStorage = Math.min(
      limits.maxStorageBufferBindingSize,
      Math.max(minStorageNeed, 128 * 1024 * 1024),
    );
    const reqBuf = Math.min(limits.maxBufferSize, Math.max(minStorageNeed, 256 * 1024 * 1024));
    const device = await adapter.requestDevice({
      requiredFeatures: useF16 ? ['shader-f16'] : [],
      requiredLimits: {
        maxStorageBufferBindingSize: reqStorage,
        maxBufferSize: reqBuf,
      },
    });
    if (onDeviceLost) void device.lost.then(() => onDeviceLost());

    const maxLds = Math.min(
      device.limits.maxComputeWorkgroupStorageSize || 16384,
      options?.maxWorkgroupStorageBytes ?? Number.MAX_SAFE_INTEGER,
    );
    device.pushErrorScope('validation');
    device.pushErrorScope('out-of-memory');
    let engine: RubatoWebGpuEngineV11 | null = null;
    let scopesPopped = false;
    try {
      const bgl = device.createBindGroupLayout({
        entries: [
          { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
          { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          {
            binding: 2,
            visibility: GPUShaderStage.COMPUTE,
            buffer: { type: 'uniform', hasDynamicOffset: true },
          },
        ],
      });
      const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
      const makePipeAsync = (code: string) =>
        device.createComputePipelineAsync({
          layout,
          compute: { module: device.createShaderModule({ code }), entryPoint: 'main' },
        });

      const pipesPromise = Promise.all([
        makePipeAsync(buildWgslW8Linear(useF16, maxLds)),
        makePipeAsync(WGSL_F32_LINEAR_V11),
        makePipeAsync(WGSL_LAYERNORM_MOD),
        makePipeAsync(buildWgslFlashAttnV11(useF16, 'none')),
        makePipeAsync(buildWgslFlashAttnV11(useF16, 'bar3')),
        makePipeAsync(buildWgslFlashAttnV11(useF16, 'note8')),
        makePipeAsync(WGSL_GLU_DWCONV_TILED),
        makePipeAsync(WGSL_UTIL_V11),
      ]);
      pipesPromise.catch(() => {});

      engine = new RubatoWebGpuEngineV11(device, header, blob, dataOffset, arena, tightGpu, bgl);
      const [pW8, pF32, pLN, pAttnPlain, pAttnBar3, pAttnGraph, pDw, pUtil] = await pipesPromise;
      engine.pW8 = pW8;
      engine.pF32 = pF32;
      engine.pLN = pLN;
      engine.pAttnPlain = pAttnPlain;
      engine.pAttnBar3 = pAttnBar3;
      engine.pAttnGraph = pAttnGraph;
      engine.pDw = pDw;
      engine.pUtil = pUtil;

      scopesPopped = true;
      const [oomErr, valErr] = await Promise.all([device.popErrorScope(), device.popErrorScope()]);
      if (oomErr || valErr) {
        engine.dispose();
        throw new Error(
          `WebGPU v11 init failed: ${(valErr ?? oomErr)?.message ?? 'unknown error'}`,
        );
      }
      return engine;
    } catch (err) {
      if (!scopesPopped) {
        await Promise.all([
          device.popErrorScope().catch(() => null),
          device.popErrorScope().catch(() => null),
        ]);
      }
      if (engine) engine.dispose();
      else device.destroy();
      throw err;
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.weightsBuf.destroy();
    this.actBuf.destroy();
    this.uniBuf.destroy();
    this.readBuf.destroy();
    this.device.destroy();
  }

  private lookupProto(styleId: number, customZ?: Float32Array): Float32Array {
    if (customZ && customZ.length === OPUSLIN_V11_STYLE_DIM) return customZ;
    const sid = Math.max(0, Math.min(OPUSLIN_V11_NUM_STYLES - 1, Math.round(styleId)));
    return this.styleProtos.subarray(
      sid * OPUSLIN_V11_STYLE_DIM,
      (sid + 1) * OPUSLIN_V11_STYLE_DIM,
    );
  }

  private computeStyleCond(s0: CpuLinearF32, s1: CpuLinearF32, z: Float32Array): Float32Array {
    const h = new Float32Array(s0.n);
    const out = new Float32Array(s1.n);
    cpuMatvecF32(s0, z, h, true);
    cpuMatvecF32(s1, h, out, false);
    return out;
  }

  private uploadStyleCondTables(
    z: Float32Array,
    mOff: number,
    pOff: number,
    eOff: number,
    mBiasOff: number,
    pBiasOff: number,
    eBiasOff: number,
  ): Float32Array {
    const mCond = this.computeStyleCond(this.mS0, this.mS1, z);
    const mBuf = buildLoopedFilmTable(
      mCond,
      this.mLemb,
      this.mPreFilms,
      this.mCoreFilms,
      this.mCodaFilms,
      this.cfg.macro_max_loops,
      D_MACRO,
      true,
    );
    this.device.queue.writeBuffer(
      this.actBuf,
      mOff * 4,
      mBuf.buffer as ArrayBuffer,
      mBuf.byteOffset,
      mBuf.byteLength,
    );
    const mBias = new Float32Array(OPUSLIN_V11_BAR_TARGET_DIM);
    cpuMatvecF32(this.mSbias, mCond, mBias, false);
    this.device.queue.writeBuffer(this.actBuf, mBiasOff * 4, mBias);

    const pCond = this.computeStyleCond(this.pS0, this.pS1, z);
    const pBuf = buildLoopedFilmTable(
      pCond,
      this.pLemb,
      this.pPreFilms,
      this.pCoreFilms,
      this.pCodaFilms,
      this.cfg.phrase_max_loops,
      D_PHRASE,
      false,
    );
    this.device.queue.writeBuffer(
      this.actBuf,
      pOff * 4,
      pBuf.buffer as ArrayBuffer,
      pBuf.byteOffset,
      pBuf.byteLength,
    );
    const pBias = new Float32Array(OPUSLIN_V11_PHRASE_TARGET_DIM);
    cpuMatvecF32(this.pSbias, pCond, pBias, false);
    this.device.queue.writeBuffer(this.actBuf, pBiasOff * 4, pBias);

    const eCond = this.computeStyleCond(this.eS0, this.eS1, z);
    const eBuf = buildLoopedFilmTable(
      eCond,
      this.eLemb,
      this.ePreFilms,
      this.eCoreFilms,
      this.eCodaFilms,
      this.cfg.enc_max_loops,
      D_MODEL,
      true,
    );
    this.device.queue.writeBuffer(
      this.actBuf,
      eOff * 4,
      eBuf.buffer as ArrayBuffer,
      eBuf.byteOffset,
      eBuf.byteLength,
    );
    const eBias = new Float32Array(OPUSLIN_V11_TARGET_DIM);
    cpuMatvecF32(this.eSbias, eCond, eBias, false);
    this.device.queue.writeBuffer(this.actBuf, eBiasOff * 4, eBias);

    return mCond;
  }

  private u32Off(name: string): number {
    return this.tensors[name].off >>> 2;
  }

  private pushUniform(
    p0: number,
    p1: number,
    p2: number,
    p3: number,
    p4 = 0,
    p5 = 0,
    p6 = 0,
    p7 = 0,
    p8 = 0,
    p9 = 0,
    p10 = 0,
    p11 = 0,
    f0 = 0,
    f1 = 0,
    f2 = 0,
    f3 = 0,
  ): number {
    const slot = this.uniSlot++;
    if (slot >= MAX_DISPATCH_SLOTS) throw new Error('Uniform ring overflow');
    const base = slot * (UNIFORM_STRIDE / 4);
    this.uniCpu[base + 0] = p0 >>> 0;
    this.uniCpu[base + 1] = p1 >>> 0;
    this.uniCpu[base + 2] = p2 >>> 0;
    this.uniCpu[base + 3] = p3 >>> 0;
    this.uniCpu[base + 4] = p4 >>> 0;
    this.uniCpu[base + 5] = p5 >>> 0;
    this.uniCpu[base + 6] = p6 >>> 0;
    this.uniCpu[base + 7] = p7 >>> 0;
    this.uniCpu[base + 8] = p8 >>> 0;
    this.uniCpu[base + 9] = p9 >>> 0;
    this.uniCpu[base + 10] = p10 >>> 0;
    this.uniCpu[base + 11] = p11 >>> 0;
    this.uniCpuF32[base + 12] = f0;
    this.uniCpuF32[base + 13] = f1;
    this.uniCpuF32[base + 14] = f2;
    this.uniCpuF32[base + 15] = f3;
    return slot * UNIFORM_STRIDE;
  }

  private dispW8(
    pass: GPUComputePassEncoder,
    prefix: string,
    M: number,
    xOff: number,
    outOff: number,
    mode = 0,
    auxOff = 0,
    mTileStart = 0,
    mTileCount = Math.ceil(M / 64),
  ) {
    const tw = this.tensors[`${prefix}.w`];
    const N = tw.shape[0];
    const Kpad = tw.k_pad ?? tw.shape[1];
    const uOff = this.pushUniform(
      M,
      N,
      Kpad,
      mode,
      xOff,
      outOff,
      this.u32Off(`${prefix}.w`),
      this.u32Off(`${prefix}.s`),
      this.u32Off(`${prefix}.b`),
      auxOff,
      mTileStart,
    );
    pass.setPipeline(this.pW8);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(N / 64), mTileCount, 1);
  }

  private dispF32(
    pass: GPUComputePassEncoder,
    prefix: string,
    M: number,
    xOff: number,
    outOff: number,
    mode = 0,
    auxOff = 0,
    auxModL = 0,
  ) {
    const tw = this.tensors[`${prefix}.w`];
    const N = tw.shape[0];
    const K = tw.shape[1];
    const uOff = this.pushUniform(
      M,
      N,
      K,
      mode,
      xOff,
      outOff,
      this.u32Off(`${prefix}.w`),
      this.u32Off(`${prefix}.b`),
      auxOff,
      auxModL,
    );
    pass.setPipeline(this.pF32);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil((M * N) / 64), 1, 1);
  }

  private dispLN(
    pass: GPUComputePassEncoder,
    M: number,
    D: number,
    mode: number,
    inOff: number,
    outOff: number,
    lnPrefix: string | null,
    modOff = 0,
  ) {
    const gOff = lnPrefix ? this.u32Off(`${lnPrefix}.g`) : 0;
    const bOff = lnPrefix ? this.u32Off(`${lnPrefix}.b`) : 0;
    const uOff = this.pushUniform(M, D, mode, inOff, outOff, gOff, bOff, modOff);
    pass.setPipeline(this.pLN);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(M, 1, 1);
  }

  private dispAttn(
    pass: GPUComputePassEncoder,
    L: number,
    D: number,
    heads: number,
    qkvOff: number,
    outOff: number,
    cosOff: number,
    sinOff: number,
    ropeInAct: boolean,
    ebiasPrefix: string | null = null,
    batchSize = 1,
    headStart = 0,
    headCount = heads,
    loopIdx = 0,
    graphMode: 'none' | 'bar3' | 'note8' = ebiasPrefix ? 'note8' : 'none',
  ) {
    const useGraph = graphMode !== 'none' ? 1 : 0;
    const edgeCount = graphMode === 'bar3' ? OPUSLIN_V11_NUM_BAR_EDGES : OPUSLIN_V11_NUM_EDGES;
    const ebOff = ebiasPrefix ? this.u32Off(ebiasPrefix) + loopIdx * heads * edgeCount : 0;
    const attrOff = graphMode === 'bar3' ? OFF_BAR_GRAPH_ATTR : OFF_GRAPH_ATTR;
    const uOff = this.pushUniform(
      L,
      D,
      heads,
      qkvOff,
      outOff,
      cosOff,
      sinOff,
      ropeInAct ? 1 : 0,
      useGraph,
      ebOff,
      attrOff,
      headStart,
    );
    const pipe =
      graphMode === 'bar3'
        ? this.pAttnBar3
        : graphMode === 'note8'
          ? this.pAttnGraph
          : this.pAttnPlain;
    pass.setPipeline(pipe);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(L / 128), headCount, batchSize);
  }

  private dispDw(
    pass: GPUComputePassEncoder,
    prefix: string,
    L: number,
    D: number,
    K: number,
    abOff: number,
    outOff: number,
    batchSize = 1,
  ) {
    const uOff = this.pushUniform(
      L,
      D,
      K,
      abOff,
      outOff,
      this.u32Off(`${prefix}.w`),
      this.u32Off(`${prefix}.b`),
    );
    pass.setPipeline(this.pDw);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(D / 16), Math.ceil(L / 32), batchSize);
  }

  private dispUtil(
    pass: GPUComputePassEncoder,
    count: number,
    p0: number,
    p1: number,
    p2 = 0,
    p3 = 0,
    p4 = 0,
    p5 = 0,
    p6 = 0,
    f0 = 0,
    p7 = 0,
    p8 = 0,
    p9 = 0,
    p10 = 0,
    f1 = 0,
  ) {
    const uOff = this.pushUniform(p0, p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, 0, f0, f1);
    pass.setPipeline(this.pUtil);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(count / 64), 1, 1);
  }

  private encodeSwiGluFfn(
    pass: GPUComputePassEncoder,
    prefix: string,
    M: number,
    xOff: number,
    hOff: number,
    t1Off: number,
    t2Off: number,
    outMode = 3,
    gateOff = 0,
  ) {
    const fDim = this.tensors[`${prefix}.ff12.w`].shape[0] >> 1;
    this.dispW8(pass, `${prefix}.ff12`, M, hOff, t1Off, 0);
    this.dispUtil(pass, M * fDim, 0, M, fDim, t1Off, t2Off);
    this.dispW8(pass, `${prefix}.ff3`, M, t2Off, xOff, outMode, gateOff);
  }

  private encodeSaveAnchorH0(
    pass: GPUComputePassEncoder,
    agPrefix: string,
    M: number,
    D: number,
    xOff: number,
    h0Off: number,
    d0Off: number,
    tmpHOff: number,
  ) {
    this.dispUtil(pass, M * D, 15, M * D, xOff, h0Off);
    this.dispLN(pass, M, D, 0, h0Off, tmpHOff, `${agPrefix}.n0`);
    this.dispW8(pass, `${agPrefix}.d0`, M, tmpHOff, d0Off, 0);
  }

  private encodeAnchorGate(
    pass: GPUComputePassEncoder,
    agPrefix: string,
    M: number,
    D: number,
    R: number,
    loopIdx: number,
    xOff: number,
    h0Off: number,
    d0Off: number,
    hOff: number,
    t1Off: number,
    t2Off: number,
    injOff = 0,
    hasInj = false,
  ) {
    const lbOff = this.u32Off(`${agPrefix}.lb`) + loopIdx * R;
    this.dispLN(pass, M, D, 0, xOff, hOff, `${agPrefix}.nh`);
    this.dispW8(pass, `${agPrefix}.dh`, M, hOff, t1Off, 0);
    this.dispUtil(pass, M * R, 13, M, R, t1Off, d0Off, t2Off, lbOff, 0, 1);
    this.dispW8(pass, `${agPrefix}.up`, M, t2Off, hOff, 0);
    this.dispUtil(pass, M * D, 14, M * D, xOff, h0Off, hOff, injOff, hasInj ? 2 : 0);
  }

  private encodeCrossStepGate(pass: GPUComputePassEncoder, M: number) {
    const { OFF_X, OFF_H, OFF_H0, OFF_T1, OFF_T2 } = this.arena;
    const D = D_MODEL;
    const R = this.cfg.flow_gate_rank;
    this.dispLN(pass, M, D, 0, OFF_X, OFF_H, 'f.sg.nc');
    this.dispW8(pass, 'f.sg.dc', M, OFF_H, OFF_T1, 0);
    this.dispLN(pass, M, D, 0, OFF_H0, OFF_H, 'f.sg.np');
    this.dispW8(pass, 'f.sg.dp', M, OFF_H, OFF_T2, 0);
    this.dispUtil(pass, M * R, 13, M, R, OFF_T1, OFF_T2, OFF_T1, 0, 0, 0);
    this.dispW8(pass, 'f.sg.up', M, OFF_T1, OFF_H, 0);
    this.dispUtil(pass, M * D, 14, M * D, OFF_X, OFF_H0, OFF_H, 0, 1);
  }

  private encodeConformerBlock(
    pass: GPUComputePassEncoder,
    prefix: string,
    L: number,
    B: number,
    D: number,
    heads: number,
    kernel: number,
    useConv: boolean,
    gatedLoop: boolean,
    filmOff: number,
    xOff: number,
    hOff: number,
    t1Off: number,
    t2Off: number,
    cosOff: number,
    sinOff: number,
    ropeInAct: boolean,
    ebiasPrefix: string | null = null,
    loopIdx = 0,
    graphMode: 'none' | 'bar3' | 'note8' = ebiasPrefix ? 'note8' : 'none',
  ) {
    const M = B * L;
    const outMode = gatedLoop ? 4 : 3;
    const g1Off = gatedLoop ? filmOff + 2 * D : 0;
    const f3Off = gatedLoop ? filmOff + 3 * D : filmOff + 2 * D;
    const g3Off = gatedLoop ? filmOff + 5 * D : 0;
    const g2Off = gatedLoop && useConv ? filmOff + 6 * D : 0;

    this.dispLN(pass, M, D, 4, xOff, hOff, `${prefix}.ln1`, filmOff);
    this.dispW8(pass, `${prefix}.qkv`, M, hOff, t1Off, 0);
    this.dispAttn(
      pass,
      L,
      D,
      heads,
      t1Off,
      t2Off,
      cosOff,
      sinOff,
      ropeInAct,
      ebiasPrefix,
      B,
      0,
      heads,
      loopIdx,
      graphMode,
    );
    this.dispW8(pass, `${prefix}.out`, M, t2Off, xOff, outMode, g1Off);

    if (useConv) {
      this.dispLN(pass, M, D, 0, xOff, hOff, `${prefix}.ln2`);
      this.dispW8(pass, `${prefix}.pw1`, M, hOff, t1Off, 0);
      this.dispDw(pass, `${prefix}.dw`, L, D, kernel, t1Off, t2Off, B);
      this.dispLN(pass, M, D, 1, t2Off, hOff, `${prefix}.cln`);
      this.dispW8(pass, `${prefix}.pw2`, M, hOff, xOff, outMode, g2Off);
    }

    this.dispLN(pass, M, D, 4, xOff, hOff, `${prefix}.ln3`, f3Off);
    this.encodeSwiGluFfn(pass, prefix, M, xOff, hOff, t1Off, t2Off, outMode, g3Off);
  }

  private encodeLoopedLayerStep(
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    step: LoopedLayerStep,
    cfg: LoopedLayerStepDispatchConfig,
  ) {
    const M = B * L;
    const agPrefix = `${cfg.stackPrefix}.ag`;
    if (step.anchorBeforeLoop > 0) {
      if (cfg.loopInjOff !== undefined) {
        this.encodeAnchorGate(
          pass,
          agPrefix,
          M,
          cfg.dim,
          cfg.gateRank,
          step.anchorBeforeLoop,
          cfg.xOff,
          cfg.h0Off,
          cfg.d0Off,
          cfg.hOff,
          cfg.t1Off,
          cfg.t2Off,
          cfg.loopInjOff,
          true,
        );
      } else {
        this.encodeAnchorGate(
          pass,
          agPrefix,
          M,
          cfg.dim,
          cfg.gateRank,
          step.anchorBeforeLoop,
          cfg.xOff,
          cfg.h0Off,
          cfg.d0Off,
          cfg.hOff,
          cfg.t1Off,
          cfg.t2Off,
        );
      }
    }
    this.encodeConformerBlock(
      pass,
      step.prefix,
      L,
      B,
      cfg.dim,
      cfg.heads,
      step.kernel,
      cfg.useConv,
      step.gated,
      step.filmOff,
      cfg.xOff,
      cfg.hOff,
      cfg.t1Off,
      cfg.t2Off,
      cfg.cosOff,
      cfg.sinOff,
      cfg.ropeInAct,
      cfg.useEbias ? `${step.prefix}.ebias` : null,
      step.loopIdx,
      cfg.graphMode,
    );
    if (step.saveH0After) {
      this.encodeSaveAnchorH0(pass, agPrefix, M, cfg.dim, cfg.xOff, cfg.h0Off, cfg.d0Off, cfg.hOff);
    }
  }

  private encodeLoopedStack(
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    cfg: LoopedStackConfig,
  ) {
    const plan = buildLoopedLayerPlan(cfg);
    if (cfg.nPre === 0) {
      this.encodeSaveAnchorH0(
        pass,
        `${cfg.stackPrefix}.ag`,
        B * L,
        cfg.dim,
        cfg.xOff,
        cfg.h0Off,
        cfg.d0Off,
        cfg.hOff,
      );
    }
    for (const step of plan) {
      this.encodeLoopedLayerStep(pass, L, B, step, cfg);
    }
  }

  // ── Level-1A: MacroEncoderV11 (in=112, d=256, 1+2x4+1=10L, bar3) ─────────────────────────

  private encodeMacroEncoderPass(
    pass: GPUComputePassEncoder,
    M: number,
    filmBaseOff: number,
    sbiasOff: number,
    outBarCtxOff: number,
    outBarPriorOff: number,
    packBarMacroOff = -1,
    poolOutOff = OFF_BAR_POOL,
  ) {
    const D = D_MACRO;
    const cosOff = this.u32Off('rope.bar_cos');
    const sinOff = this.u32Off('rope.bar_sin');

    this.dispW8(pass, 'm.in0', M, OFF_BAR_IN, OFF_BAR_H, 0);
    this.dispLN(pass, M, D, 1, OFF_BAR_H, OFF_BAR_T1, 'm.in_ln');
    this.dispW8(pass, 'm.in1', M, OFF_BAR_T1, OFF_BAR_X, 0);

    this.encodeLoopedStack(pass, M, 1, {
      stackPrefix: 'm',
      dim: D,
      filmBaseOff,
      nPre: this.cfg.macro_pre_layers,
      nCore: this.cfg.macro_core_layers,
      nCoda: this.cfg.macro_coda_layers,
      maxLoops: this.cfg.macro_max_loops,
      loops: this.cfg.macro_default_loops,
      useConv: true,
      preKernels: this.cfg.macro_pre_kernels,
      coreKernels: this.cfg.macro_core_kernels,
      codaKernels: this.cfg.macro_coda_kernels,
      heads: this.cfg.macro_heads,
      gateRank: this.cfg.macro_gate_rank,
      xOff: OFF_BAR_X,
      hOff: OFF_BAR_H,
      h0Off: OFF_BAR_H0,
      d0Off: OFF_BAR_D0,
      t1Off: OFF_BAR_T1,
      t2Off: OFF_BAR_T2,
      cosOff,
      sinOff,
      ropeInAct: false,
      useEbias: true,
      graphMode: 'bar3',
    });

    this.dispLN(pass, M, D, 0, OFF_BAR_X, outBarCtxOff, 'm.fln');
    this.dispW8(pass, 'm.h0', M, outBarCtxOff, OFF_BAR_T1, 1);
    this.dispF32(pass, 'm.h1', M, OFF_BAR_T1, outBarPriorOff, 1, sbiasOff);
    this.dispUtil(pass, D, 2, M, outBarCtxOff, poolOutOff);
    if (packBarMacroOff >= 0) {
      this.dispUtil(
        pass,
        M * OPUSLIN_V11_MACRO_RAW_DIM,
        1,
        M,
        outBarCtxOff,
        outBarPriorOff,
        packBarMacroOff,
      );
    }
  }

  // ── Level-1B: Batched Generative MacroFlowHeadV11 (d=256, 2L, iMF dt_span, bar3) ────────

  private computeMacroFlowCondCpu(
    tVal: number,
    dtVal: number,
    zStyle: Float32Array,
    cfgScale: number,
  ): Float32Array {
    const D = D_MACRO_FLOW;
    const condDim = this.mfTmlp1.n;
    const tEmb = new Float32Array(condDim);
    const dtEmb = new Float32Array(condDim);
    computeSinusoidalEmbedCpu(
      tVal,
      this.mfTfreqs,
      this.mfTemlp0,
      this.mfTemlp1,
      this.mfTmlp0,
      this.mfTmlp1,
      tEmb,
    );
    computeSinusoidalEmbedCpu(
      dtVal,
      this.mfDtfreqs,
      this.mfDtemlp0,
      this.mfDtemlp1,
      this.mfDtmlp0,
      this.mfDtmlp1,
      dtEmb,
    );

    const sHid = new Float32Array(condDim);
    const sEmb = new Float32Array(condDim);
    cpuMatvecF32(this.mfSmlp0, zStyle, sHid, true);
    cpuMatvecF32(this.mfSmlp1, sHid, sEmb, false);

    const cfgIn = new Float32Array([cfgScale - 1.0]);
    const cfgHid = new Float32Array(this.mfCmlp0.n);
    const cfgEmb = new Float32Array(condDim);
    cpuMatvecF32(this.mfCmlp0, cfgIn, cfgHid, true);
    cpuMatvecF32(this.mfCmlp1, cfgHid, cfgEmb, false);

    const condSilu = new Float32Array(condDim);
    for (let i = 0; i < condDim; i++) {
      condSilu[i] = cpuSilu(tEmb[i] + dtEmb[i] + sEmb[i] + cfgEmb[i]);
    }

    const blkStride = 9 * D;
    for (let b = 0; b < this.cfg.macro_flow_layers; b++) {
      cpuMatvecW8(
        this.mfBada[b],
        condSilu,
        this.mflowCondScratch.subarray(b * blkStride, (b + 1) * blkStride),
      );
    }
    const fOff = this.cfg.macro_flow_layers * blkStride;
    cpuMatvecW8(this.mfFada, condSilu, this.mflowCondScratch.subarray(fOff, fOff + 2 * D));
    return this.mflowCondScratch.subarray(0, fOff + 2 * D);
  }

  private encodeMacroFlowStepPass(
    pass: GPUComputePassEncoder,
    M: number,
    B: number,
    dt: number,
    condOff: number,
    xmOff: number,
  ) {
    const { OFF_X, OFF_H, OFF_H0, OFF_T1, OFF_T2, OFF_V } = this.arena;
    const D = D_MACRO_FLOW;
    const blkStride = 9 * D;
    const rows = B * M;
    const cosOff = this.u32Off('rope.bar_cos');
    const sinOff = this.u32Off('rope.bar_sin');

    this.dispF32(pass, 'mf.xproj', rows, xmOff, OFF_X, 3, OFF_MF_CTX, M);
    for (let i = 0; i < this.cfg.macro_flow_layers; i++) {
      const p = `mf.b${i}`;
      const cBase = condOff + i * blkStride;
      this.dispLN(pass, rows, D, 3, OFF_X, OFF_H, null, cBase + 0);
      this.dispW8(pass, `${p}.qkv`, rows, OFF_H, OFF_T1, 0);
      this.dispAttn(
        pass,
        M,
        D,
        this.cfg.macro_flow_heads,
        OFF_T1,
        OFF_T2,
        cosOff,
        sinOff,
        false,
        `${p}.ebias`,
        B,
        0,
        this.cfg.macro_flow_heads,
        0,
        'bar3',
      );
      this.dispW8(pass, `${p}.out`, rows, OFF_T2, OFF_X, 4, cBase + 2 * D);

      this.dispLN(pass, rows, D, 3, OFF_X, OFF_H, null, cBase + 3 * D);
      this.dispW8(pass, `${p}.pw1`, rows, OFF_H, OFF_T1, 0);
      this.dispDw(pass, `${p}.dw`, M, D, this.cfg.macro_flow_kernels[i], OFF_T1, OFF_T2, B);
      this.dispLN(pass, rows, D, 1, OFF_T2, OFF_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, rows, OFF_H, OFF_X, 4, cBase + 5 * D);

      this.dispLN(pass, rows, D, 3, OFF_X, OFF_H, null, cBase + 6 * D);
      this.encodeSwiGluFfn(pass, p, rows, OFF_X, OFF_H, OFF_T1, OFF_T2, 4, cBase + 8 * D);
    }

    const fAdaOff = condOff + this.cfg.macro_flow_layers * blkStride;
    this.dispLN(pass, rows, D, 3, OFF_X, OFF_H0, null, fAdaOff);
    this.dispF32(pass, 'mf.out', rows, OFF_H0, OFF_V, 0);
    if (dt > 0) {
      this.dispUtil(
        pass,
        rows * OPUSLIN_V11_BAR_TARGET_DIM,
        7,
        rows * OPUSLIN_V11_BAR_TARGET_DIM,
        xmOff,
        OFF_V,
        0,
        0,
        0,
        dt,
      );
    }
  }

  // ── Level-1C: Browser OpuslinMacroCriticV11 (in=144, d=128, 1+2x2+1=6L, bar3) ───────────

  private encodeMacroCriticPass(
    pass: GPUComputePassEncoder,
    M: number,
    B: number,
    mpOff: number,
    scoreSlot: number,
  ) {
    const {
      OFF_X,
      OFF_H,
      OFF_H0,
      OFF_D0,
      OFF_T1,
      OFF_T2,
      OFF_FILM_MCRIT,
      OFF_CRIT_IN,
      OFF_CRIT_TOK,
      OFF_CRIT_PATTN,
      OFF_CRIT_TOUCH,
      OFF_CRIT_PSTATS,
      OFF_CRIT_POOL,
      OFF_CRIT_SH0,
      OFF_CRIT_STRUCT,
      OFF_CRIT_SCORES,
    } = this.arena;
    const D = D_MCRITIC;
    const rows = B * M;
    const cosOff = this.u32Off('rope.bar_cos');
    const sinOff = this.u32Off('rope.bar_sin');

    // Build [B, M, 144] physics input
    this.dispUtil(
      pass,
      rows * OPUSLIN_V11_MACRO_CRITIC_IN_DIM,
      22,
      M,
      OFF_BAR_IN,
      mpOff,
      OFF_CRIT_IN,
      OFF_BAR_FO,
      B,
    );
    this.dispW8(pass, 'mc.in0', rows, OFF_CRIT_IN, OFF_H, 0);
    this.dispLN(pass, rows, D, 1, OFF_H, OFF_T1, 'mc.in_ln');
    this.dispW8(pass, 'mc.in1', rows, OFF_T1, OFF_X, 0);

    this.encodeLoopedStack(pass, M, B, {
      stackPrefix: 'mc',
      dim: D,
      filmBaseOff: OFF_FILM_MCRIT,
      nPre: this.cfg.macro_critic_pre_layers,
      nCore: this.cfg.macro_critic_core_layers,
      nCoda: this.cfg.macro_critic_coda_layers,
      maxLoops: this.cfg.macro_critic_max_loops,
      loops: this.cfg.macro_critic_default_loops,
      useConv: true,
      preKernels: this.cfg.macro_critic_pre_kernels,
      coreKernels: this.cfg.macro_critic_core_kernels,
      codaKernels: this.cfg.macro_critic_coda_kernels,
      heads: this.cfg.macro_critic_heads,
      gateRank: this.cfg.macro_critic_gate_rank,
      xOff: OFF_X,
      hOff: OFF_H,
      h0Off: OFF_H0,
      d0Off: OFF_D0,
      t1Off: OFF_T1,
      t2Off: OFF_T2,
      cosOff,
      sinOff,
      ropeInAct: false,
      useEbias: true,
      graphMode: 'bar3',
    });

    this.dispLN(pass, rows, D, 0, OFF_X, OFF_H, 'mc.fln');
    this.dispW8(pass, 'mc.bh0', rows, OFF_H, OFF_T1, 1);
    this.dispF32(pass, 'mc.bh1', rows, OFF_T1, OFF_CRIT_TOK, 0);
    this.dispF32(pass, 'mc.pattn', rows, OFF_H, OFF_CRIT_PATTN, 0);
    this.dispUtil(pass, B, 10, M, OFF_CRIT_TOK, OFF_CRIT_PATTN, OFF_CRIT_TOUCH, OFF_CRIT_PSTATS, B);
    this.dispUtil(
      pass,
      B * D,
      11,
      M,
      OFF_H,
      OFF_CRIT_PATTN,
      OFF_CRIT_PSTATS,
      OFF_CRIT_POOL,
      B,
      0,
      D,
    );
    this.dispF32(pass, 'mc.ah0', B, OFF_CRIT_POOL, OFF_CRIT_SH0, 5);
    this.dispF32(pass, 'mc.ah1', B, OFF_CRIT_SH0, OFF_CRIT_STRUCT, 0);
    // MacroCriticV11 score = 0.45 * bar_score + 0.55 * arc_score!
    this.dispUtil(
      pass,
      B,
      12,
      OFF_CRIT_TOUCH,
      OFF_CRIT_STRUCT,
      OFF_CRIT_SCORES,
      scoreSlot,
      B,
      0,
      0.45,
      0,
      0,
      0,
      0,
      0.55,
    );
  }

  // ── Level-2 Slim Phrase (d=192) & Level-3 Huginn 1+4+1 ScoreEncoder + LoopCD ────────────

  private encodePhraseAndEncoderStem(
    pass: GPUComputePassEncoder,
    L: number,
    M: number,
    P: number,
    barMacroOff: number,
    pFilmBaseOff: number,
    pSbiasOff: number,
  ) {
    const { OFF_X, OFF_H, OFF_T1, OFF_T2, OFF_LOOP_INJ } = this.arena;

    // 1. Gather ±2-bar repeat-aware 304-dim note_macro
    this.dispUtil(
      pass,
      L * OPUSLIN_V11_MACRO_COND_DIM,
      3,
      L,
      barMacroOff,
      OFF_NOTE_BIDX,
      OFF_NOTE_MACRO,
      M,
      OFF_BAR_FO,
    );

    // 2. Level-2 Slimmed Looped PhraseArchitectV11 (note_in=176, d=192, heads=6, 1+2x3+1=8L)
    this.dispW8(pass, 'p.nproj', L, OFF_NOTE_IN, OFF_T1, 0);
    this.dispW8(pass, 'p.mproj', L, OFF_NOTE_MACRO, OFF_T2, 0);
    this.dispUtil(pass, L * D_PHRASE, 4, L, OFF_T1, OFF_T2, OFF_X);
    this.dispLN(pass, L, D_PHRASE, 1, OFF_X, OFF_H, 'p.in_ln');
    this.dispUtil(pass, P * D_PHRASE, 5, P, L, OFF_H, OFF_NOTE_WPID, OFF_PHR_X);

    const pCosOff = this.u32Off('rope.phr_cos');
    const pSinOff = this.u32Off('rope.phr_sin');
    this.encodeLoopedStack(pass, P, 1, {
      stackPrefix: 'p',
      dim: D_PHRASE,
      filmBaseOff: pFilmBaseOff,
      nPre: this.cfg.phrase_pre_layers,
      nCore: this.cfg.phrase_core_layers,
      nCoda: this.cfg.phrase_coda_layers,
      maxLoops: this.cfg.phrase_max_loops,
      loops: this.cfg.phrase_default_loops,
      useConv: false,
      heads: this.cfg.phrase_heads,
      gateRank: this.cfg.phrase_gate_rank,
      xOff: OFF_PHR_X,
      hOff: OFF_PHR_H,
      h0Off: OFF_PHR_H0,
      d0Off: OFF_PHR_D0,
      t1Off: OFF_PHR_T1,
      t2Off: OFF_PHR_T2,
      cosOff: pCosOff,
      sinOff: pSinOff,
      ropeInAct: false,
      useEbias: false,
      graphMode: 'none',
    });

    this.dispLN(pass, P, D_PHRASE, 0, OFF_PHR_X, OFF_PHR_H, 'p.fln');
    this.dispW8(pass, 'p.h0', P, OFF_PHR_H, OFF_PHR_T1, 1);
    this.dispF32(pass, 'p.h1', P, OFF_PHR_T1, OFF_PHR_PLAN, 4, pSbiasOff);
    this.dispUtil(
      pass,
      L * OPUSLIN_V11_PHRASE_COND_DIM,
      6,
      L,
      OFF_PHR_H,
      OFF_PHR_PLAN,
      OFF_NOTE_WPID,
      OFF_NOTE_PHRASE,
      P,
    );

    // 3. Level-3 Huginn 1+4+1 ScoreEncoderV11 input stem + precomputed `loop_cond_inj`
    const D = D_MODEL;
    this.dispW8(pass, 'e.in0', L, OFF_NOTE_IN, OFF_H, 0);
    this.dispLN(pass, L, D, 1, OFF_H, OFF_T1, 'e.in_ln');
    this.dispW8(pass, 'e.in1', L, OFF_T1, OFF_X, 0);
    this.dispW8(pass, 'e.min', L, OFF_NOTE_MACRO, OFF_X, 3);
    this.dispW8(pass, 'e.pin', L, OFF_NOTE_PHRASE, OFF_X, 3);
    this.dispW8(pass, 'e.mloop', L, OFF_NOTE_MACRO, OFF_LOOP_INJ, 0);
    this.dispW8(pass, 'e.ploop', L, OFF_NOTE_PHRASE, OFF_LOOP_INJ, 3);
  }

  private buildEncLayerPlan(
    eFilmBaseOff: number,
    encLoops: number,
    useLoopCd: boolean,
  ): LoopedLayerStep[] {
    return buildLoopedLayerPlan({
      stackPrefix: 'e',
      dim: D_MODEL,
      filmBaseOff: eFilmBaseOff,
      nPre: this.cfg.enc_pre_layers,
      nCore: this.cfg.enc_core_layers,
      nCoda: this.cfg.enc_coda_layers,
      maxLoops: this.cfg.enc_max_loops,
      loops: encLoops,
      useConv: true,
      preKernels: this.cfg.enc_pre_kernels,
      coreKernels: this.cfg.enc_core_kernels,
      codaKernels: this.cfg.enc_coda_kernels,
      captureLoop1: useLoopCd,
    });
  }

  /** Capture Zero-Byte LoopCD `mu_1` directly after loop `k=0` without modifying `OFF_X`! */
  private encodeLoop1PriorHead(pass: GPUComputePassEncoder, L: number, eSbiasOff: number) {
    const { OFF_X, OFF_H, OFF_T1, OFF_ENC_CTX } = this.arena;
    this.dispUtil(pass, L * D_MODEL, 15, L * D_MODEL, OFF_X, OFF_ENC_CTX);
    this.dispW8(pass, 'e.mout', L, OFF_NOTE_MACRO, OFF_ENC_CTX, 3);
    this.dispW8(pass, 'e.pout', L, OFF_NOTE_PHRASE, OFF_ENC_CTX, 3);
    this.dispLN(pass, L, D_MODEL, 0, OFF_ENC_CTX, OFF_H, 'e.fln');
    this.dispW8(pass, 'e.p0', L, OFF_H, OFF_T1, 1);
    this.dispF32(pass, 'e.p1', L, OFF_T1, OFF_MU_LOOP1, 2, eSbiasOff);
    this.dispF32(pass, 'e.clm_gate', L, OFF_H, OFF_CLM_GATE, 0);
    this.dispUtil(
      pass,
      L,
      17,
      L,
      OFF_MU_LOOP1,
      OFF_CLM_GATE,
      OFF_NOTE_MACRO,
      this.u32Off('e.clm_gain'),
    );
  }

  private encodeEncoderPlanStep(
    pass: GPUComputePassEncoder,
    L: number,
    step: LoopedLayerStep,
    eSbiasOff: number,
  ) {
    const { OFF_X, OFF_H, OFF_H0, OFF_D0, OFF_LOOP_INJ, OFF_T1, OFF_T2 } = this.arena;
    this.encodeLoopedLayerStep(pass, L, 1, step, {
      stackPrefix: 'e',
      dim: D_MODEL,
      heads: this.cfg.enc_heads,
      gateRank: this.cfg.enc_gate_rank,
      useConv: true,
      xOff: OFF_X,
      hOff: OFF_H,
      h0Off: OFF_H0,
      d0Off: OFF_D0,
      t1Off: OFF_T1,
      t2Off: OFF_T2,
      cosOff: OFF_ROPE_COS,
      sinOff: OFF_ROPE_SIN,
      ropeInAct: true,
      loopInjOff: OFF_LOOP_INJ,
      useEbias: true,
      graphMode: 'note8',
    });
    if (step.captureLoop1After) {
      this.encodeLoop1PriorHead(pass, L, eSbiasOff);
    }
  }

  private encodeEncoderHead(
    pass: GPUComputePassEncoder,
    L: number,
    eSbiasOff: number,
    outMuOff: number,
    computeFlowCtx: boolean,
    loopCdGamma: number,
  ) {
    const { OFF_X, OFF_T1, OFF_ENC_CTX, OFF_FLOW_CTX } = this.arena;
    const D = D_MODEL;
    this.dispW8(pass, 'e.mout', L, OFF_NOTE_MACRO, OFF_X, 3);
    this.dispW8(pass, 'e.pout', L, OFF_NOTE_PHRASE, OFF_X, 3);
    this.dispLN(pass, L, D, 0, OFF_X, OFF_ENC_CTX, 'e.fln');
    this.dispW8(pass, 'e.p0', L, OFF_ENC_CTX, OFF_T1, 1);
    this.dispF32(pass, 'e.p1', L, OFF_T1, outMuOff, 2, eSbiasOff);
    this.dispF32(pass, 'e.clm_gate', L, OFF_ENC_CTX, OFF_CLM_GATE, 0);
    this.dispUtil(
      pass,
      L,
      17,
      L,
      outMuOff,
      OFF_CLM_GATE,
      OFF_NOTE_MACRO,
      this.u32Off('e.clm_gain'),
    );
    if (loopCdGamma > 1e-5) {
      this.dispUtil(
        pass,
        L * OPUSLIN_V11_TARGET_DIM,
        18,
        L * OPUSLIN_V11_TARGET_DIM,
        outMuOff,
        OFF_MU_LOOP1,
        0,
        0,
        0,
        loopCdGamma,
      );
    }
    if (computeFlowCtx) {
      this.dispW8(pass, 'f.cproj', L, OFF_ENC_CTX, OFF_FLOW_CTX, 0);
    }
  }

  private encodePhraseAndEncoderPass(
    pass: GPUComputePassEncoder,
    L: number,
    M: number,
    P: number,
    encLoops: number,
    barMacroOff: number,
    pFilmBaseOff: number,
    pSbiasOff: number,
    eFilmBaseOff: number,
    eSbiasOff: number,
    outMuOff: number,
    computeFlowCtx: boolean,
    loopCdGamma: number,
  ) {
    const useCd = loopCdGamma > 1e-5 && encLoops >= 2;
    this.encodePhraseAndEncoderStem(pass, L, M, P, barMacroOff, pFilmBaseOff, pSbiasOff);
    const plan = this.buildEncLayerPlan(eFilmBaseOff, encLoops, useCd);
    for (const step of plan) this.encodeEncoderPlanStep(pass, L, step, eSbiasOff);
    this.encodeEncoderHead(pass, L, eSbiasOff, outMuOff, computeFlowCtx, useCd ? loopCdGamma : 0);
  }

  // ── Level-4: 8-Edge iMF + Causal Prefix-Inpainting FlowHeadV11 ──────────────────────────

  private computeFlowCondCpu(
    tVal: number,
    dtVal: number,
    zStyle: Float32Array,
    cfgScale: number,
  ): Float32Array {
    const D = D_MODEL;
    const condDim = this.fTmlp1.n;
    const tEmb = new Float32Array(condDim);
    const dtEmb = new Float32Array(condDim);
    computeSinusoidalEmbedCpu(
      tVal,
      this.fTfreqs,
      this.fTemlp0,
      this.fTemlp1,
      this.fTmlp0,
      this.fTmlp1,
      tEmb,
    );
    computeSinusoidalEmbedCpu(
      dtVal,
      this.fDtfreqs,
      this.fDtemlp0,
      this.fDtemlp1,
      this.fDtmlp0,
      this.fDtmlp1,
      dtEmb,
    );

    const sHid = new Float32Array(condDim);
    const sEmb = new Float32Array(condDim);
    cpuMatvecF32(this.fSmlp0, zStyle, sHid, true);
    cpuMatvecF32(this.fSmlp1, sHid, sEmb, false);

    const cfgIn = new Float32Array([cfgScale - 1.0]);
    const cfgHid = new Float32Array(this.fCmlp0.n);
    const cfgEmb = new Float32Array(condDim);
    cpuMatvecF32(this.fCmlp0, cfgIn, cfgHid, true);
    cpuMatvecF32(this.fCmlp1, cfgHid, cfgEmb, false);

    const condSilu = new Float32Array(condDim);
    for (let i = 0; i < condDim; i++) {
      condSilu[i] = cpuSilu(tEmb[i] + dtEmb[i] + sEmb[i] + cfgEmb[i]);
    }

    const blkStride = 9 * D;
    for (let b = 0; b < this.cfg.flow_layers; b++) {
      cpuMatvecW8(
        this.fBada[b],
        condSilu,
        this.condScratch.subarray(b * blkStride, (b + 1) * blkStride),
      );
    }
    const fOff = this.cfg.flow_layers * blkStride;
    cpuMatvecW8(this.fFada, condSilu, this.condScratch.subarray(fOff, fOff + 2 * D));
    return this.condScratch.subarray(0, fOff + 2 * D);
  }

  /** Precompute `prefix_r`, `f.pproj(p_feat) * im` -> `OFF_FLOW_CTX_EFF`, and clamp initial `x_t` on masked prefix! */
  private encodePrefixInpaintPrep(
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    activeMuOff: number,
    useCfg: boolean,
    priorCfg: number,
    xtOff: number,
  ) {
    const { OFF_MU_S0, OFF_FLOW_CTX } = this.arena;
    this.dispUtil(
      pass,
      L * 16,
      19,
      L,
      activeMuOff,
      OFF_MU_S0,
      OFF_PREFIX_PRED,
      OFF_PREFIX_R,
      OFF_INPAINT_MASK,
      priorCfg,
      OFF_PREFIX_FEAT,
      useCfg ? 1 : 0,
    );
    this.dispW8(pass, 'f.pproj', L, OFF_PREFIX_FEAT, OFF_PREFIX_CTX, 0);
    this.dispUtil(
      pass,
      L * D_MODEL,
      20,
      L,
      OFF_FLOW_CTX,
      OFF_PREFIX_CTX,
      OFF_INPAINT_MASK,
      OFF_FLOW_CTX_EFF,
    );
    this.dispUtil(
      pass,
      B * L * OPUSLIN_V11_TARGET_DIM,
      21,
      L,
      B,
      xtOff,
      OFF_PREFIX_R,
      OFF_INPAINT_MASK,
    );
  }

  private encodeFlowLayer(
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    condOff: number,
    i: number,
  ) {
    const { OFF_X, OFF_H, OFF_T1, OFF_T2 } = this.arena;
    const M = B * L;
    const p = `f.b${i}`;
    const cBase = condOff + i * 9 * D_MODEL;
    this.dispLN(pass, M, D_MODEL, 3, OFF_X, OFF_H, null, cBase + 0);
    this.dispW8(pass, `${p}.qkv`, M, OFF_H, OFF_T1, 0);
    this.dispAttn(
      pass,
      L,
      D_MODEL,
      this.cfg.flow_heads,
      OFF_T1,
      OFF_T2,
      OFF_ROPE_COS,
      OFF_ROPE_SIN,
      true,
      `${p}.ebias`,
      B,
    );
    this.dispW8(pass, `${p}.out`, M, OFF_T2, OFF_X, 4, cBase + 2 * D_MODEL);

    this.dispLN(pass, M, D_MODEL, 3, OFF_X, OFF_H, null, cBase + 3 * D_MODEL);
    this.dispW8(pass, `${p}.pw1`, M, OFF_H, OFF_T1, 0);
    this.dispDw(pass, `${p}.dw`, L, D_MODEL, this.cfg.flow_kernels[i], OFF_T1, OFF_T2, B);
    this.dispLN(pass, M, D_MODEL, 1, OFF_T2, OFF_H, `${p}.cln`);
    this.dispW8(pass, `${p}.pw2`, M, OFF_H, OFF_X, 4, cBase + 5 * D_MODEL);

    this.dispLN(pass, M, D_MODEL, 3, OFF_X, OFF_H, null, cBase + 6 * D_MODEL);
    this.encodeSwiGluFfn(pass, p, M, OFF_X, OFF_H, OFF_T1, OFF_T2, 4, cBase + 8 * D_MODEL);
  }

  private encodeFlowStepPass(
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    dt: number,
    condOff: number,
    xtOff: number,
    hasPrev: boolean,
    hasPrefixInpaint: boolean,
  ) {
    const { OFF_X, OFF_H0, OFF_FLOW_CTX, OFF_V } = this.arena;
    const D = D_MODEL;
    const blkStride = 9 * D;
    const M = B * L;
    const flowCtxUse = hasPrefixInpaint ? OFF_FLOW_CTX_EFF : OFF_FLOW_CTX;

    this.dispF32(pass, 'f.xproj', M, xtOff, OFF_X, 3, flowCtxUse, L);
    if (hasPrev) this.encodeCrossStepGate(pass, M);
    for (let i = 0; i < this.cfg.flow_layers; i++) {
      this.encodeFlowLayer(pass, L, B, condOff, i);
    }

    const fAdaOff = condOff + this.cfg.flow_layers * blkStride;
    this.dispLN(pass, M, D, 3, OFF_X, OFF_H0, null, fAdaOff);
    this.dispF32(pass, 'f.out', M, OFF_H0, OFF_V, 0);
    if (dt > 0) {
      this.dispUtil(
        pass,
        M * OPUSLIN_V11_TARGET_DIM,
        7,
        M * OPUSLIN_V11_TARGET_DIM,
        xtOff,
        OFF_V,
        hasPrefixInpaint ? 1 : 0,
        OFF_PREFIX_R,
        OFF_INPAINT_MASK,
        dt,
        L,
      );
    }
  }

  // ── Level-5: Looped Multi-Scale OpuslinCriticV11 (in=208, d=192, 1+2x2+1=6L) ────────────

  private buildCriticLayerPlan(): LoopedLayerStep[] {
    return buildLoopedLayerPlan({
      stackPrefix: 'c',
      dim: D_CRITIC,
      filmBaseOff: this.arena.OFF_FILM_CRIT,
      nPre: this.cfg.critic_pre_layers,
      nCore: this.cfg.critic_core_layers,
      nCoda: this.cfg.critic_coda_layers,
      maxLoops: this.cfg.critic_max_loops,
      loops: this.cfg.critic_default_loops,
      useConv: true,
      preKernels: this.cfg.critic_pre_kernels,
      coreKernels: this.cfg.critic_core_kernels,
      codaKernels: this.cfg.critic_coda_kernels,
    });
  }

  private encodeCriticStem(pass: GPUComputePassEncoder, L: number, B: number, yOff: number) {
    const { OFF_X, OFF_H, OFF_T1, OFF_CRIT_IN } = this.arena;
    const D = D_CRITIC;
    const M = B * L;
    this.dispUtil(
      pass,
      M * OPUSLIN_V11_CRITIC_IN_DIM,
      9,
      L,
      OFF_NOTE_IN,
      yOff,
      OFF_CRIT_IN,
      OFF_GRAPH_ATTR,
      B,
    );
    this.dispW8(pass, 'c.in0', M, OFF_CRIT_IN, OFF_H, 0);
    this.dispLN(pass, M, D, 1, OFF_H, OFF_T1, 'c.in_ln');
    this.dispW8(pass, 'c.in1', M, OFF_T1, OFF_X, 0);
  }

  private encodeCriticPlanStep(
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    step: LoopedLayerStep,
  ) {
    const { OFF_X, OFF_H, OFF_H0, OFF_D0, OFF_T1, OFF_T2 } = this.arena;
    this.encodeLoopedLayerStep(pass, L, B, step, {
      stackPrefix: 'c',
      dim: D_CRITIC,
      heads: 6,
      gateRank: this.cfg.critic_gate_rank,
      useConv: true,
      xOff: OFF_X,
      hOff: OFF_H,
      h0Off: OFF_H0,
      d0Off: OFF_D0,
      t1Off: OFF_T1,
      t2Off: OFF_T2,
      cosOff: OFF_ROPE_COS,
      sinOff: OFF_ROPE_SIN,
      ropeInAct: true,
      useEbias: false,
      graphMode: 'none',
    });
  }

  private encodeCriticHead(pass: GPUComputePassEncoder, L: number, B: number, scoreSlot: number) {
    const {
      OFF_X,
      OFF_H,
      OFF_T1,
      OFF_CRIT_TOK,
      OFF_CRIT_PATTN,
      OFF_CRIT_TOUCH,
      OFF_CRIT_PSTATS,
      OFF_CRIT_POOL,
      OFF_CRIT_SH0,
      OFF_CRIT_STRUCT,
      OFF_CRIT_SCORES,
    } = this.arena;
    const D = D_CRITIC;
    const M = B * L;
    this.dispLN(pass, M, D, 0, OFF_X, OFF_H, 'c.fln');
    this.dispW8(pass, 'c.th0', M, OFF_H, OFF_T1, 1);
    this.dispF32(pass, 'c.th1', M, OFF_T1, OFF_CRIT_TOK, 0);
    this.dispF32(pass, 'c.pattn', M, OFF_H, OFF_CRIT_PATTN, 0);
    this.dispUtil(pass, B, 10, L, OFF_CRIT_TOK, OFF_CRIT_PATTN, OFF_CRIT_TOUCH, OFF_CRIT_PSTATS, B);
    this.dispUtil(
      pass,
      B * D,
      11,
      L,
      OFF_H,
      OFF_CRIT_PATTN,
      OFF_CRIT_PSTATS,
      OFF_CRIT_POOL,
      B,
      0,
      D,
    );
    this.dispF32(pass, 'c.sh0', B, OFF_CRIT_POOL, OFF_CRIT_SH0, 5);
    this.dispF32(pass, 'c.sh1', B, OFF_CRIT_SH0, OFF_CRIT_STRUCT, 0);
    // LocalCriticV11 score = 0.55 * touch_score + 0.45 * struct_score!
    this.dispUtil(
      pass,
      B,
      12,
      OFF_CRIT_TOUCH,
      OFF_CRIT_STRUCT,
      OFF_CRIT_SCORES,
      scoreSlot,
      B,
      0,
      0.55,
      0,
      0,
      0,
      0,
      0.45,
    );
  }

  private encodeCriticPass(
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    yOff: number,
    scoreSlot: number,
  ) {
    this.encodeCriticStem(pass, L, B, yOff);
    for (const step of this.buildCriticLayerPlan()) {
      this.encodeCriticPlanStep(pass, L, B, step);
    }
    this.encodeCriticHead(pass, L, B, scoreSlot);
  }

  private async submitGpuSlice(
    encode: (pass: GPUComputePassEncoder) => void,
    breatherMs: number,
    shouldAbort?: () => boolean,
    adaptiveDuty = false,
  ): Promise<number> {
    if (shouldAbort?.()) throw new DOMException('Aborted', 'AbortError');
    this.uniSlot = 0;
    const cmd = this.device.createCommandEncoder();
    const pass = cmd.beginComputePass();
    encode(pass);
    pass.end();
    this.device.queue.writeBuffer(
      this.uniBuf,
      0,
      this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4),
    );
    const t0 = performance.now();
    this.device.queue.submit([cmd.finish()]);
    await this.device.queue.onSubmittedWorkDone();
    const gpuMs = performance.now() - t0;
    if (shouldAbort?.()) throw new DOMException('Aborted', 'AbortError');
    const dutyPause = adaptiveDuty && gpuMs >= 3.5 ? Math.min(24, Math.round(gpuMs * 1.1)) : 0;
    const pauseMs = Math.max(breatherMs, dutyPause);
    if (pauseMs > 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, pauseMs));
      if (shouldAbort?.()) throw new DOMException('Aborted', 'AbortError');
    }
    return gpuMs;
  }

  private computeGlobalTempoBias(
    pooledBarCtx: Float32Array,
    mStyleCond: Float32Array,
    isStyled: boolean,
  ): number {
    if (!isStyled) return 0.0;
    const tbIn = new Float32Array(D_MACRO + mStyleCond.length);
    tbIn.set(pooledBarCtx, 0);
    tbIn.set(mStyleCond, D_MACRO);
    const hid = new Float32Array(this.mTb0.n);
    const out = new Float32Array(1);
    cpuMatvecF32(this.mTb0, tbIn, hid, true);
    cpuMatvecF32(this.mTb1, hid, out, false);
    const maxBias = this.cfg.global_tempo_bias_max ?? OPUSLIN_V11_GLOBAL_TEMPO_BIAS_MAX;
    return maxBias * Math.tanh(out[0]);
  }

  /**
   * Direct raw-tensor GPU forward pass matching `export_wg_v11.py`'s `wg_v11_parity_ref.json`
   * across Generative MacroFlow, Browser MacroCriticV11, Huginn 1+4+1 (`K=2, 3, 4, 6`),
   * Zero-Byte LoopCD, Causal Prefix-Inpainting, and Looped CriticV11!
   */
  async runRawParity(
    barFeatures112: Float32Array,
    barFirstOcc: Int16Array,
    barSectionId: Int16Array,
    M: number,
    features176: Float32Array,
    quarter: Float32Array,
    gid: Int32Array,
    noteBarIdx: Int16Array,
    winPhraseIdx: Int32Array,
    L: number,
    P: number,
    x0Macro: Float32Array,
    x0: Float32Array,
    styleId: number,
    cfgScale: number,
    encLoops: 2 | 3 | 4 | 6 = 3,
    flowSteps: 2 | 4 = 2,
    options?: {
      loopCdGamma?: number;
      prefixPred12?: Float32Array;
      prefixLen?: number;
    },
  ): Promise<RawParityResultV11> {
    this.scoreCache = null;

    const {
      OFF_ENC_CTX,
      OFF_MU_S0,
      OFF_MU_SK,
      OFF_FILM_M_S0,
      OFF_FILM_M_SK,
      OFF_FILM_P_S0,
      OFF_FILM_P_SK,
      OFF_FILM_E_S0,
      OFF_FILM_E_SK,
      OFF_SBIAS_M_S0,
      OFF_SBIAS_M_SK,
      OFF_SBIAS_P_S0,
      OFF_SBIAS_P_SK,
      OFF_SBIAS_E_S0,
      OFF_SBIAS_E_SK,
      OFF_MFLOW_COND,
      OFF_FLOW_COND,
      OFF_CAND_XT,
      OFF_CAND_Y,
      OFF_CRIT_SCORES,
    } = this.arena;

    const zStyle = this.lookupProto(styleId);
    const isStyled = styleId !== 0;
    const effCfg = isStyled ? Math.max(1.0, Math.min(2.5, cfgScale)) : 1.0;
    const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
    const priorCfg = computePriorCfgV11(effCfg);
    const loopCdGamma = options?.loopCdGamma ?? this.cfg.loop_cd_gamma ?? 0.0;
    const mts = this.cfg.macro_flow_ts2 ?? [0.0, 0.5, 1.0];
    const macroSteps = mts.length - 1;
    const ts = flowSteps === 4 ? this.cfg.flow_ts4 : this.cfg.flow_ts2;

    const prefixLen =
      options?.prefixPred12 && (options.prefixLen ?? 0) > 0 ? Math.min(L, options.prefixLen!) : 0;
    const hasPrefixInpaint = prefixLen > 0;

    const barFoF32 = new Float32Array(M);
    for (let m = 0; m < M; m++) barFoF32[m] = barFirstOcc[m];
    const barGAttr = packBarGraphAttrV11(barFirstOcc, barSectionId, barFeatures112, M);
    const noteBarIdxF32 = new Float32Array(L);
    const wpidF32 = new Float32Array(L);
    for (let i = 0; i < L; i++) {
      noteBarIdxF32[i] = noteBarIdx[i];
      wpidF32[i] = winPhraseIdx[i];
    }
    const { cos, sin } = buildDualBand2DRoPEFromArraysV11(quarter, features176, 0, L);
    const gAttr = packGraphAttrV11(gid, features176, noteBarIdx, winPhraseIdx, 0, L);

    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_BAR_IN * 4,
      barFeatures112.buffer,
      barFeatures112.byteOffset,
      M * OPUSLIN_V11_BAR_FEATURE_DIM * 4,
    );
    this.device.queue.writeBuffer(this.actBuf, OFF_BAR_FO * 4, barFoF32);
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_BAR_GRAPH_ATTR * 4,
      barGAttr.buffer,
      barGAttr.byteOffset,
      barGAttr.byteLength,
    );
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_MF_XT * 4,
      x0Macro.buffer,
      x0Macro.byteOffset,
      M * OPUSLIN_V11_BAR_TARGET_DIM * 4,
    );
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_NOTE_IN * 4,
      features176.buffer,
      features176.byteOffset,
      L * OPUSLIN_V11_FEATURE_DIM * 4,
    );
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_BIDX * 4, noteBarIdxF32);
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_WPID * 4, wpidF32);
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_ROPE_COS * 4,
      cos.buffer,
      cos.byteOffset,
      cos.byteLength,
    );
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_ROPE_SIN * 4,
      sin.buffer,
      sin.byteOffset,
      sin.byteLength,
    );
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_GRAPH_ATTR * 4,
      gAttr.buffer,
      gAttr.byteOffset,
      gAttr.byteLength,
    );
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_CAND_XT * 4,
      x0.buffer,
      x0.byteOffset,
      L * OPUSLIN_V11_TARGET_DIM * 4,
    );

    if (hasPrefixInpaint && options?.prefixPred12) {
      const prefFull = new Float32Array(L * OPUSLIN_V11_TARGET_DIM);
      prefFull.set(
        options.prefixPred12.subarray(0, Math.min(prefFull.length, options.prefixPred12.length)),
      );
      const imArr = new Float32Array(L);
      for (let i = 0; i < prefixLen; i++) imArr[i] = 1.0;
      this.device.queue.writeBuffer(this.actBuf, OFF_PREFIX_PRED * 4, prefFull);
      this.device.queue.writeBuffer(this.actBuf, OFF_INPAINT_MASK * 4, imArr);
    }

    const mStyleCond = isStyled
      ? this.uploadStyleCondTables(
          zStyle,
          OFF_FILM_M_SK,
          OFF_FILM_P_SK,
          OFF_FILM_E_SK,
          OFF_SBIAS_M_SK,
          OFF_SBIAS_P_SK,
          OFF_SBIAS_E_SK,
        )
      : new Float32Array(this.mS1.n);

    for (let s = 0; s < macroSteps; s++) {
      const mc = this.computeMacroFlowCondCpu(mts[s], mts[s + 1] - mts[s], zStyle, effCfg);
      this.device.queue.writeBuffer(
        this.actBuf,
        (OFF_MFLOW_COND + s * MFLOW_COND_STRIDE) * 4,
        mc.buffer,
        mc.byteOffset,
        mc.byteLength,
      );
    }
    for (let s = 0; s < flowSteps; s++) {
      const c = this.computeFlowCondCpu(ts[s], ts[s + 1] - ts[s], zStyle, effCfg);
      this.device.queue.writeBuffer(
        this.actBuf,
        (OFF_FLOW_COND + s * FLOW_COND_STRIDE) * 4,
        c.buffer,
        c.byteOffset,
        c.byteLength,
      );
    }

    const activeBarCtxOff = isStyled ? OFF_BAR_CTX_SK : OFF_BAR_CTX_S0;
    const activeBarPriorOff = isStyled ? OFF_BAR_PRIOR_SK : OFF_BAR_PRIOR_S0;
    const activeMuOff = isStyled ? OFF_MU_SK : OFF_MU_S0;

    this.uniSlot = 0;
    const cmd = this.device.createCommandEncoder();
    const pass = cmd.beginComputePass();

    // 1. MacroEncoder (uncond S0 + styled SK)
    if (!isStyled || useCfg) {
      this.encodeMacroEncoderPass(
        pass,
        M,
        OFF_FILM_M_S0,
        OFF_SBIAS_M_S0,
        OFF_BAR_CTX_S0,
        OFF_BAR_PRIOR_S0,
        OFF_BAR_MACRO_S0,
      );
    }
    if (isStyled) {
      this.encodeMacroEncoderPass(
        pass,
        M,
        OFF_FILM_M_SK,
        OFF_SBIAS_M_SK,
        OFF_BAR_CTX_SK,
        OFF_BAR_PRIOR_SK,
      );
    }

    // 2. Generative Macro-Flow (2-step iMF) -> OFF_MF_MP -> OFF_BAR_MACRO_ACTIVE
    this.dispW8(pass, 'mf.cproj', M, activeBarCtxOff, OFF_MF_CTX, 0);
    for (let s = 0; s < macroSteps; s++) {
      this.encodeMacroFlowStepPass(
        pass,
        M,
        1,
        mts[s + 1] - mts[s],
        OFF_MFLOW_COND + s * MFLOW_COND_STRIDE,
        OFF_MF_XT,
      );
    }
    this.dispUtil(
      pass,
      M * OPUSLIN_V11_BAR_TARGET_DIM,
      16,
      M,
      activeBarPriorOff,
      OFF_BAR_PRIOR_S0,
      OFF_MF_XT,
      OFF_MF_MP,
      useCfg ? 1 : 0,
      priorCfg,
      1,
    );
    this.dispUtil(
      pass,
      M * OPUSLIN_V11_MACRO_RAW_DIM,
      1,
      M,
      activeBarCtxOff,
      OFF_MF_MP,
      OFF_BAR_MACRO_ACTIVE,
    );

    // 3. Browser MacroCriticV11 score (stored in slot 1 so LocalCritic can use slot 0)
    if (this.cfg.has_macro_critic) {
      this.encodeMacroCriticPass(pass, M, 1, OFF_MF_MP, 1);
    }

    // 4. Slim Phrase + Huginn 1+4+1 ScoreEncoder (+ LoopCD)
    if (!isStyled || useCfg) {
      this.encodePhraseAndEncoderPass(
        pass,
        L,
        M,
        P,
        encLoops,
        isStyled ? OFF_BAR_MACRO_S0 : OFF_BAR_MACRO_ACTIVE,
        OFF_FILM_P_S0,
        OFF_SBIAS_P_S0,
        OFF_FILM_E_S0,
        OFF_SBIAS_E_S0,
        OFF_MU_S0,
        !isStyled,
        loopCdGamma,
      );
    }
    if (isStyled) {
      this.encodePhraseAndEncoderPass(
        pass,
        L,
        M,
        P,
        encLoops,
        OFF_BAR_MACRO_ACTIVE,
        OFF_FILM_P_SK,
        OFF_SBIAS_P_SK,
        OFF_FILM_E_SK,
        OFF_SBIAS_E_SK,
        OFF_MU_SK,
        true,
        loopCdGamma,
      );
    }

    // 5. Optional PianoFlow Causal Prefix-Inpainting setup
    if (hasPrefixInpaint) {
      this.encodePrefixInpaintPrep(pass, L, 1, activeMuOff, useCfg, priorCfg, OFF_CAND_XT);
    }

    // 6. 8-Edge iMF + Prefix-Inpainting FlowHeadV11
    for (let s = 0; s < flowSteps; s++) {
      this.encodeFlowStepPass(
        pass,
        L,
        1,
        ts[s + 1] - ts[s],
        OFF_FLOW_COND + s * FLOW_COND_STRIDE,
        OFF_CAND_XT,
        s > 0,
        hasPrefixInpaint,
      );
    }
    this.dispUtil(
      pass,
      L * OPUSLIN_V11_TARGET_DIM,
      8,
      L,
      activeMuOff,
      OFF_MU_S0,
      OFF_CAND_XT,
      OFF_CAND_Y,
      useCfg ? 1 : 0,
      priorCfg,
      1,
      hasPrefixInpaint ? 1 : 0,
      OFF_PREFIX_PRED,
      OFF_INPAINT_MASK,
    );

    // 7. Local CriticV11 score (slot 0)
    if (this.cfg.has_critic) {
      this.encodeCriticPass(pass, L, 1, OFF_CAND_Y, 0);
    }
    pass.end();

    const barMacroBytes = M * OPUSLIN_V11_MACRO_RAW_DIM * 4;
    const barPoolBytes = D_MACRO * 4;
    const scoreCtxBytes = L * D_MODEL * 4;
    const muBytes = L * OPUSLIN_V11_TARGET_DIM * 4;
    const yBytes = L * OPUSLIN_V11_TARGET_DIM * 4;
    const critBytes = 8; // [localCriticScore, macroCriticScore]

    let readOff = 0;
    const offBarMacro = readOff;
    cmd.copyBufferToBuffer(
      this.actBuf,
      OFF_BAR_MACRO_ACTIVE * 4,
      this.readBuf,
      offBarMacro,
      barMacroBytes,
    );
    readOff += barMacroBytes;

    const offBarPool = readOff;
    cmd.copyBufferToBuffer(this.actBuf, OFF_BAR_POOL * 4, this.readBuf, offBarPool, barPoolBytes);
    readOff += barPoolBytes;

    const offScoreCtx = readOff;
    cmd.copyBufferToBuffer(this.actBuf, OFF_ENC_CTX * 4, this.readBuf, offScoreCtx, scoreCtxBytes);
    readOff += scoreCtxBytes;

    const offMu = readOff;
    cmd.copyBufferToBuffer(this.actBuf, activeMuOff * 4, this.readBuf, offMu, muBytes);
    readOff += muBytes;

    const offY = readOff;
    cmd.copyBufferToBuffer(this.actBuf, OFF_CAND_Y * 4, this.readBuf, offY, yBytes);
    readOff += yBytes;

    const offCrit = readOff;
    cmd.copyBufferToBuffer(this.actBuf, OFF_CRIT_SCORES * 4, this.readBuf, offCrit, critBytes);
    readOff += critBytes;

    this.device.queue.writeBuffer(
      this.uniBuf,
      0,
      this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4),
    );
    this.device.queue.submit([cmd.finish()]);
    await this.readBuf.mapAsync(GPUMapMode.READ, 0, readOff);
    const mapped = new Float32Array(this.readBuf.getMappedRange(0, readOff));

    const barMacro = mapped.subarray(offBarMacro / 4, (offBarMacro + barMacroBytes) / 4).slice();
    const barPool = mapped.subarray(offBarPool / 4, (offBarPool + barPoolBytes) / 4).slice();
    const scoreCtx = mapped.subarray(offScoreCtx / 4, (offScoreCtx + scoreCtxBytes) / 4).slice();
    const muStyled = mapped.subarray(offMu / 4, (offMu + muBytes) / 4).slice();
    const yOut = mapped.subarray(offY / 4, (offY + yBytes) / 4).slice();
    const criticScore = this.cfg.has_critic ? mapped[offCrit / 4 + 0] : 0;
    const macroCriticScore = this.cfg.has_macro_critic ? mapped[offCrit / 4 + 1] : 0;
    this.readBuf.unmap();

    const tempoBias = this.computeGlobalTempoBias(barPool, mStyleCond, isStyled);
    return { barMacro, tempoBias, macroCriticScore, scoreCtx, muStyled, yOut, criticScore };
  }

  private getOrBuildScoreCache(score: ModelScore, styledKey: string): ScoreWebGpuCacheV11 {
    const n = score.notes.length;
    const key = scoreCacheKeyV11(score);

    if (this.scoreCache && this.scoreCache.key === key) {
      if (styledKey && this.scoreCache.styledKey !== styledKey) {
        this.scoreCache.styledKey = styledKey;
        this.scoreCache.barEncSkReady = false;
        this.scoreCache.styledTempoBias = 0;
        for (const w of this.scoreCache.winCache) {
          w.encLoopsStyled = 0;
          w.muStyled = null;
          w.flowCtxStyled = null;
        }
      }
      return this.scoreCache;
    }

    const extracted = extractOpuslinV11Features(score);
    const { barFeatures, noteBarIdx, barFirstOcc, barSectionId, nBars } = extracted;
    const noteBarIdxF32 = new Float32Array(n);
    for (let i = 0; i < n; i++) noteBarIdxF32[i] = noteBarIdx[i];
    const barFoF32 = new Float32Array(nBars);
    for (let m = 0; m < nBars; m++) barFoF32[m] = barFirstOcc[m];
    const barGAttr = packBarGraphAttrV11(barFirstOcc, barSectionId, barFeatures, nBars);

    const windows = buildOpuslinV11Windows(n);

    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_BAR_IN * 4,
      barFeatures.buffer,
      barFeatures.byteOffset,
      nBars * OPUSLIN_V11_BAR_FEATURE_DIM * 4,
    );
    this.device.queue.writeBuffer(this.actBuf, OFF_BAR_FO * 4, barFoF32);
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_BAR_GRAPH_ATTR * 4,
      barGAttr.buffer,
      barGAttr.byteOffset,
      barGAttr.byteLength,
    );

    this.scoreCache = {
      key,
      extracted,
      noteBarIdxF32,
      windows,
      barEncS0Ready: false,
      uncondTempoBias: 0,
      styledKey,
      barEncSkReady: false,
      styledTempoBias: 0,
      winCache: windows.map(() => ({
        encLoopsUncond: 0,
        encLoopsStyled: 0,
        macroSig: '',
        muUncond: null,
        muStyled: null,
        flowCtxUncond: null,
        flowCtxStyled: null,
      })),
    };
    return this.scoreCache;
  }

  async predict(
    score: ModelScore,
    normal: () => number,
    progress: Progress,
    options?: {
      styleId?: number;
      cfgScale?: number;
      temperature?: number;
      macroTemperature?: number;
      flowSteps?: 2 | 4;
      encLoops?: 2 | 3 | 4 | 6;
      bestOf?: number;
      macroBestOf?: number;
      loopCdGamma?: number;
      usePrefixInpaint?: boolean;
      zStyle?: Float32Array;
      background?: boolean;
      shouldAbort?: () => boolean;
      onPartial?: (
        partial: OpuslinV11RawResult,
        doneWindows: number,
        totalWindows: number,
        readyNotes: number,
      ) => void;
    },
  ): Promise<OpuslinV11RawResult> {
    const n = score.notes.length;
    if (!n) return { notes: [], pedals: [] };

    const {
      OFF_FLOW_CTX,
      OFF_MU_S0,
      OFF_MU_SK,
      OFF_FILM_M_S0,
      OFF_FILM_M_SK,
      OFF_FILM_P_S0,
      OFF_FILM_P_SK,
      OFF_FILM_E_S0,
      OFF_FILM_E_SK,
      OFF_SBIAS_M_S0,
      OFF_SBIAS_M_SK,
      OFF_SBIAS_P_S0,
      OFF_SBIAS_P_SK,
      OFF_SBIAS_E_S0,
      OFF_SBIAS_E_SK,
      OFF_MFLOW_COND,
      OFF_FLOW_COND,
      OFF_CAND_XT,
      OFF_CAND_Y,
      OFF_CRIT_SCORES,
      maxBatch,
      maxBatchM,
    } = this.arena;

    const styleId = Math.max(
      0,
      Math.min(OPUSLIN_V11_NUM_STYLES - 1, Math.round(options?.styleId ?? 0)),
    );
    const zStyle = this.lookupProto(styleId, options?.zStyle ?? getStyleLatentV11(styleId));
    const isStyled = styleId !== 0 || Boolean(options?.zStyle);
    const effCfg = isStyled
      ? Math.max(1.0, Math.min(2.5, options?.cfgScale ?? DEFAULT_CFG_SCALE))
      : 1.0;
    const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
    const encLoops: 2 | 3 | 4 | 6 = options?.encLoops ?? (this.tightGpu || this.slowGpu ? 2 : 3);
    const flowSteps: 2 | 4 = options?.flowSteps ?? 2;
    const temp = options?.temperature ?? DEFAULT_TEMP;
    const macroTemp = options?.macroTemperature ?? DEFAULT_MACRO_TEMP;
    const loopCdGamma = options?.loopCdGamma ?? this.cfg.loop_cd_gamma ?? 0.0;

    const defaultBestOf = this.tightGpu || this.slowGpu || n > 3072 ? 2 : 4;
    const bestOf = this.cfg.has_critic
      ? Math.max(1, Math.min(MAX_BEST_OF, Math.round(options?.bestOf ?? defaultBestOf)))
      : 1;
    const defaultMacroBestOf = this.cfg.has_macro_critic
      ? this.tightGpu || this.slowGpu
        ? 8
        : OPUSLIN_V11_DEFAULT_MACRO_BEST_OF
      : 1;
    const macroBestOf = this.cfg.has_macro_critic
      ? Math.max(
          1,
          Math.min(MAX_MACRO_BEST_OF, Math.round(options?.macroBestOf ?? defaultMacroBestOf)),
        )
      : 1;

    const mts = this.cfg.macro_flow_ts2 ?? [0.0, 0.33783783783783783, 1.0];
    const macroSteps = mts.length - 1;
    const ts = flowSteps === 4 ? this.cfg.flow_ts4 : this.cfg.flow_ts2;
    const priorCfg = computePriorCfgV11(effCfg);

    const styledKey = isStyled
      ? options?.zStyle
        ? Array.from(options.zStyle.slice(0, 6)).join(',')
        : String(styleId)
      : '';
    const cache = this.getOrBuildScoreCache(score, styledKey);
    const { features, barFeatures, noteBarIdx, phraseId, nBars, gid, spans } = cache.extracted;
    const { noteBarIdxF32, windows } = cache;
    const streamMode = Boolean(options?.onPartial && windows.length > 1);
    // Keep Causal Prefix-Inpainting strictly for live streaming W0->W1 zero-jump mode;
    // offline full-piece playback uses bidirectional cosine overlap-add (`no-inpaint`) for right-edge lookahead.
    const usePrefixInpaint =
      options?.usePrefixInpaint ?? (streamMode && (this.cfg.has_prefix_inpaint ?? true));

    const totalWork = 1 + windows.length;
    let doneWork = 0;

    // 0. Upload Looped Style+Loop FiLM+Gate tables + direct style biases + MacroFlow & NoteFlow iMF AdaLN ONCE per piece
    const mStyleCond = isStyled
      ? this.uploadStyleCondTables(
          zStyle,
          OFF_FILM_M_SK,
          OFF_FILM_P_SK,
          OFF_FILM_E_SK,
          OFF_SBIAS_M_SK,
          OFF_SBIAS_P_SK,
          OFF_SBIAS_E_SK,
        )
      : new Float32Array(this.mS1.n);

    for (let s = 0; s < macroSteps; s++) {
      const mc = this.computeMacroFlowCondCpu(mts[s], mts[s + 1] - mts[s], zStyle, effCfg);
      this.device.queue.writeBuffer(
        this.actBuf,
        (OFF_MFLOW_COND + s * MFLOW_COND_STRIDE) * 4,
        mc.buffer,
        mc.byteOffset,
        mc.byteLength,
      );
    }
    for (let s = 0; s < flowSteps; s++) {
      const c = this.computeFlowCondCpu(ts[s], ts[s + 1] - ts[s], zStyle, effCfg);
      this.device.queue.writeBuffer(
        this.actBuf,
        (OFF_FLOW_COND + s * FLOW_COND_STRIDE) * 4,
        c.buffer,
        c.byteOffset,
        c.byteLength,
      );
    }

    // 1. Level-1A MacroEncoder (cached per piece+style) + Level-1B Batched 16xM Generative MacroFlow +
    //    Level-1C Browser MacroCriticV11 Best-of-16 (runs ONCE per piece, ~20ms!)
    const x0MacroAll = new Float32Array(macroBestOf * nBars * OPUSLIN_V11_BAR_TARGET_DIM);
    for (let i = 0; i < x0MacroAll.length; i++) x0MacroAll[i] = normal() * macroTemp;
    this.device.queue.writeBuffer(this.actBuf, OFF_MF_XT * 4, x0MacroAll);

    const needMacroEncS0 = !cache.barEncS0Ready;
    const needMacroEncSk = isStyled && !cache.barEncSkReady;
    const activeBarCtxOff = isStyled ? OFF_BAR_CTX_SK : OFF_BAR_CTX_S0;
    const activeBarPriorOff = isStyled ? OFF_BAR_PRIOR_SK : OFF_BAR_PRIOR_S0;
    const macroStride = nBars * OPUSLIN_V11_BAR_TARGET_DIM;
    const macroChunkCap = Math.max(
      1,
      Math.min(macroBestOf, Math.floor(maxBatchM / Math.max(1, nBars))),
    );
    let activeMacroPlan: Float32Array;

    {
      this.uniSlot = 0;
      const cmd = this.device.createCommandEncoder();
      const pass = cmd.beginComputePass();

      if (needMacroEncS0) {
        this.encodeMacroEncoderPass(
          pass,
          nBars,
          OFF_FILM_M_S0,
          OFF_SBIAS_M_S0,
          OFF_BAR_CTX_S0,
          OFF_BAR_PRIOR_S0,
          OFF_BAR_MACRO_S0,
          OFF_BAR_POOL_S0,
        );
      }
      if (needMacroEncSk) {
        this.encodeMacroEncoderPass(
          pass,
          nBars,
          OFF_FILM_M_SK,
          OFF_SBIAS_M_SK,
          OFF_BAR_CTX_SK,
          OFF_BAR_PRIOR_SK,
          -1,
          OFF_BAR_POOL,
        );
      }

      // Batched Generative Macro-Flow + Browser MacroCriticV11 Bo16
      this.dispW8(pass, 'mf.cproj', nBars, activeBarCtxOff, OFF_MF_CTX, 0);
      for (let bOff = 0; bOff < macroBestOf; bOff += macroChunkCap) {
        const chunkB = Math.min(macroChunkCap, macroBestOf - bOff);
        const xmBase = OFF_MF_XT + bOff * macroStride;
        const mpBase = OFF_MF_MP + bOff * macroStride;
        for (let s = 0; s < macroSteps; s++) {
          this.encodeMacroFlowStepPass(
            pass,
            nBars,
            chunkB,
            mts[s + 1] - mts[s],
            OFF_MFLOW_COND + s * MFLOW_COND_STRIDE,
            xmBase,
          );
        }
        this.dispUtil(
          pass,
          chunkB * macroStride,
          16,
          nBars,
          activeBarPriorOff,
          OFF_BAR_PRIOR_S0,
          xmBase,
          mpBase,
          useCfg ? 1 : 0,
          priorCfg,
          chunkB,
        );
        if (macroBestOf > 1 && this.cfg.has_macro_critic) {
          this.encodeMacroCriticPass(pass, nBars, chunkB, mpBase, bOff);
        }
      }
      pass.end();

      let mReadOff = 0;
      const poolS0Bytes = needMacroEncS0 ? D_MACRO * 4 : 0;
      const offPoolS0Read = mReadOff;
      if (poolS0Bytes) {
        cmd.copyBufferToBuffer(
          this.actBuf,
          OFF_BAR_POOL_S0 * 4,
          this.readBuf,
          offPoolS0Read,
          poolS0Bytes,
        );
        mReadOff += poolS0Bytes;
      }
      const poolBytes = needMacroEncSk ? D_MACRO * 4 : 0;
      const offPoolRead = mReadOff;
      if (poolBytes) {
        cmd.copyBufferToBuffer(this.actBuf, OFF_BAR_POOL * 4, this.readBuf, offPoolRead, poolBytes);
        mReadOff += poolBytes;
      }
      const mScoreBytes = macroBestOf > 1 && this.cfg.has_macro_critic ? macroBestOf * 4 : 0;
      const offMScoreRead = mReadOff;
      if (mScoreBytes) {
        cmd.copyBufferToBuffer(
          this.actBuf,
          OFF_CRIT_SCORES * 4,
          this.readBuf,
          offMScoreRead,
          mScoreBytes,
        );
        mReadOff += mScoreBytes;
      }
      const allMpBytes = macroBestOf * macroStride * 4;
      const offAllMpRead = mReadOff;
      cmd.copyBufferToBuffer(this.actBuf, OFF_MF_MP * 4, this.readBuf, offAllMpRead, allMpBytes);
      mReadOff += allMpBytes;

      this.device.queue.writeBuffer(
        this.uniBuf,
        0,
        this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4),
      );
      this.device.queue.submit([cmd.finish()]);

      await this.readBuf.mapAsync(GPUMapMode.READ, 0, mReadOff);
      const mMapped = new Float32Array(this.readBuf.getMappedRange(0, mReadOff));
      if (poolS0Bytes) {
        const pooledS0 = mMapped
          .subarray(offPoolS0Read / 4, (offPoolS0Read + poolS0Bytes) / 4)
          .slice();
        cache.uncondTempoBias = this.computeGlobalTempoBias(pooledS0, this.mStyleCondZero, true);
        cache.barEncS0Ready = true;
      }
      if (poolBytes) {
        const pooled = mMapped.subarray(offPoolRead / 4, (offPoolRead + poolBytes) / 4).slice();
        cache.styledTempoBias = this.computeGlobalTempoBias(pooled, mStyleCond, true);
        cache.barEncSkReady = true;
      }
      let bestMacroK = 0;
      if (mScoreBytes) {
        const mScores = mMapped.subarray(offMScoreRead / 4, offMScoreRead / 4 + macroBestOf);
        let bestSc = -Infinity;
        for (let k = 0; k < macroBestOf; k++) {
          if (mScores[k] > bestSc) {
            bestSc = mScores[k];
            bestMacroK = k;
          }
        }
      }
      const bestMpSlice = mMapped
        .subarray(
          offAllMpRead / 4 + bestMacroK * macroStride,
          offAllMpRead / 4 + (bestMacroK + 1) * macroStride,
        )
        .slice();
      this.readBuf.unmap();

      // Pack winning macro candidate into OFF_BAR_MACRO_ACTIVE for Phrase & ScoreEncoder
      this.uniSlot = 0;
      const packCmd = this.device.createCommandEncoder();
      const packPass = packCmd.beginComputePass();
      this.dispUtil(
        packPass,
        nBars * OPUSLIN_V11_MACRO_RAW_DIM,
        1,
        nBars,
        activeBarCtxOff,
        OFF_MF_MP + bestMacroK * macroStride,
        OFF_BAR_MACRO_ACTIVE,
      );
      packPass.end();
      this.device.queue.writeBuffer(
        this.uniBuf,
        0,
        this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4),
      );
      this.device.queue.submit([packCmd.finish()]);

      activeMacroPlan = bestMpSlice;
    }

    // Zero-center styled globalTempoBias against z_style=0 so score-level bar_ctx offsets never leak into styles!
    const globalTempoBias = isStyled ? cache.styledTempoBias - cache.uncondTempoBias : 0.0;
    // Signature for current sampled macro plan (ensures encoder refreshes when MacroFlow picks a new arc!)
    const macroSig = `${styledKey}|${activeMacroPlan[0]?.toFixed(4) ?? 0}|${activeMacroPlan[Math.min(activeMacroPlan.length - 1, 8)]?.toFixed(4) ?? 0}|${activeMacroPlan[activeMacroPlan.length - 2]?.toFixed(4) ?? 0}`;
    doneWork++;
    progress(doneWork, totalWork);

    // 2. Piece-wide coupled Gaussian noise fields `[K, N, 12]`
    const x0Piece: Float32Array[] = Array.from({ length: bestOf }, () => {
      const arr = new Float32Array(n * OPUSLIN_V11_TARGET_DIM);
      for (let i = 0; i < arr.length; i++) arr[i] = normal() * temp;
      return arr;
    });
    const accumPred = new Float32Array(n * OPUSLIN_V11_TARGET_DIM);
    const weightSum = new Float32Array(n);

    const activeMuOff = isStyled ? OFF_MU_SK : OFF_MU_S0;
    let streamTempoAnchor: StreamingTempoAnchor | undefined;
    let streamBestK = 0;
    let prevWinPred: Float32Array | null = null;
    let prevWinStart = 0;

    // 3. Process every 512 -> 1024 progressive window with 256-Note Causal Prefix-Inpainting
    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      const wc = cache.winCache[wIdx];
      const isPinnedStreamTail = streamMode && wIdx >= 1;
      const winEncLoops: 2 | 3 | 4 | 6 = options?.encLoops ?? encLoops;
      const winBestOf = isPinnedStreamTail ? 1 : bestOf;
      const useCd = loopCdGamma > 1e-5 && winEncLoops >= 2;

      const s0CachedOk =
        wc.encLoopsUncond === winEncLoops &&
        Boolean(wc.muUncond) &&
        (isStyled || (wc.macroSig === macroSig && Boolean(wc.flowCtxUncond)));
      const skCachedOk =
        wc.encLoopsStyled === winEncLoops &&
        wc.macroSig === macroSig &&
        Boolean(wc.muStyled) &&
        Boolean(wc.flowCtxStyled);
      const needS0 = (!isStyled || useCfg) && !s0CachedOk;
      const needSk = isStyled && !skCachedOk;
      const runEncoder = needS0 || needSk;

      const { winPhraseIdx, nPhrases } = buildWindowPhraseInputsV11(phraseId, start, end);
      const { cos, sin } = buildDualBand2DRoPEV11(score.notes, features, start, end);
      const gAttr = packGraphAttrV11(gid, features, noteBarIdx, winPhraseIdx, start, L);

      this.device.queue.writeBuffer(
        this.actBuf,
        OFF_ROPE_COS * 4,
        cos.buffer,
        cos.byteOffset,
        cos.byteLength,
      );
      this.device.queue.writeBuffer(
        this.actBuf,
        OFF_ROPE_SIN * 4,
        sin.buffer,
        sin.byteOffset,
        sin.byteLength,
      );
      this.device.queue.writeBuffer(
        this.actBuf,
        OFF_GRAPH_ATTR * 4,
        gAttr.buffer,
        gAttr.byteOffset,
        gAttr.byteLength,
      );

      if (runEncoder || winBestOf > 1) {
        this.device.queue.writeBuffer(
          this.actBuf,
          OFF_NOTE_IN * 4,
          features.buffer,
          features.byteOffset + start * OPUSLIN_V11_FEATURE_DIM * 4,
          L * OPUSLIN_V11_FEATURE_DIM * 4,
        );
      }
      if (runEncoder) {
        const wpidF = new Float32Array(L);
        for (let i = 0; i < L; i++) wpidF[i] = winPhraseIdx[i];
        this.device.queue.writeBuffer(
          this.actBuf,
          OFF_NOTE_BIDX * 4,
          noteBarIdxF32.buffer,
          noteBarIdxF32.byteOffset + start * 4,
          L * 4,
        );
        this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_WPID * 4, wpidF);
      } else {
        const ctxSrc = isStyled ? wc.flowCtxStyled! : wc.flowCtxUncond!;
        const muSrc = isStyled ? wc.muStyled! : wc.muUncond!;
        this.device.queue.writeBuffer(
          this.actBuf,
          OFF_FLOW_CTX * 4,
          ctxSrc.buffer,
          ctxSrc.byteOffset,
          ctxSrc.byteLength,
        );
        this.device.queue.writeBuffer(
          this.actBuf,
          activeMuOff * 4,
          muSrc.buffer,
          muSrc.byteOffset,
          muSrc.byteLength,
        );
        if (useCfg && wc.muUncond) {
          this.device.queue.writeBuffer(
            this.actBuf,
            OFF_MU_S0 * 4,
            wc.muUncond.buffer,
            wc.muUncond.byteOffset,
            wc.muUncond.byteLength,
          );
        }
      }

      // Causal Prefix-Inpainting upload from Window w-1's committed prediction
      const xtLen = L * OPUSLIN_V11_TARGET_DIM;
      let prefixLen = 0;
      if (usePrefixInpaint && wIdx > 0 && prevWinPred) {
        prefixLen = computePrefixInpaintLenV11(windows, wIdx);
        const relOff = start - prevWinStart;
        if (
          prefixLen > 0 &&
          relOff >= 0 &&
          (relOff + prefixLen) * OPUSLIN_V11_TARGET_DIM <= prevWinPred.length
        ) {
          const prefFull = new Float32Array(xtLen);
          prefFull.set(
            prevWinPred.subarray(
              relOff * OPUSLIN_V11_TARGET_DIM,
              (relOff + prefixLen) * OPUSLIN_V11_TARGET_DIM,
            ),
            0,
          );
          const imArr = new Float32Array(L);
          for (let i = 0; i < prefixLen; i++) imArr[i] = 1.0;
          this.device.queue.writeBuffer(this.actBuf, OFF_PREFIX_PRED * 4, prefFull);
          this.device.queue.writeBuffer(this.actBuf, OFF_INPAINT_MASK * 4, imArr);
        } else {
          prefixLen = 0;
        }
      }
      const hasPrefixInpaint = prefixLen > 0;

      for (let k = 0; k < winBestOf; k++) {
        const srcCand = isPinnedStreamTail ? streamBestK : k;
        const slice = x0Piece[srcCand].subarray(
          start * OPUSLIN_V11_TARGET_DIM,
          end * OPUSLIN_V11_TARGET_DIM,
        );
        this.device.queue.writeBuffer(
          this.actBuf,
          (OFF_CAND_XT + k * xtLen) * 4,
          slice.buffer,
          slice.byteOffset,
          slice.byteLength,
        );
      }

      const isBg = Boolean(options?.background);
      const isStreamingAfterStart = streamMode && wIdx >= 1;
      const shouldChunkGpu = this.tightGpu || isBg || isStreamingAfterStart;
      const shouldAbort = options?.shouldAbort;

      const yBytes = winBestOf * xtLen * 4;
      const scoreBytes = winBestOf > 1 ? MAX_MACRO_BEST_OF * 4 : 0;
      const muBytes = L * OPUSLIN_V11_TARGET_DIM * 4;
      const ctxBytes = L * D_MODEL * 4;

      let mapped: Float32Array;
      let offYRead = 0;
      let offScoreRead = 0;
      let offMu0Read = 0;
      let offMuKRead = 0;
      let offCtxRead = 0;

      if (shouldChunkGpu) {
        const getPacing = () =>
          getChunkedGpuPacingV11({
            isBg,
            isStreamingAfterStart,
            maxBatch,
            gpuPaceTier: this.gpuPaceTier,
          });
        const { gentle, runBatch, fuseCombineAndCritic } = getPacing();
        const attnHeadChunk = L > 512 ? 3 : 6;
        const mTilesTotal = Math.ceil(L / 64);
        const mTileChunk = L > 512 ? Math.ceil(mTilesTotal / 2) : mTilesTotal;
        let sliceIdx = 0;
        let slowStreak = 0;

        const isSubLayer = () => getPacing().isSubLayer;
        const curEncStep = () => getPacing().encStep;
        const curFlowStep = () => getPacing().flowStep;
        const curCriticStep = () => getPacing().criticStep;
        const curBreatherMs = () => getPacing().breatherMs;

        const runSlice = async (encode: (pass: GPUComputePassEncoder) => void): Promise<number> => {
          const gpuMs = await this.submitGpuSlice(encode, curBreatherMs(), shouldAbort, gentle);
          const idx = sliceIdx++;
          if (gentle && idx > 0 && this.gpuPaceTier < 2) {
            const thresh = this.gpuPaceTier === 0 ? 11 : 13;
            const spike = this.gpuPaceTier === 0 ? 24 : 26;
            if (gpuMs > spike) {
              this.gpuPaceTier = (this.gpuPaceTier + 1) as 1 | 2;
              if (this.gpuPaceTier >= 2) this.slowGpu = true;
              slowStreak = 0;
            } else if (gpuMs > thresh) {
              slowStreak++;
              if (slowStreak >= 2) {
                this.gpuPaceTier = (this.gpuPaceTier + 1) as 1 | 2;
                if (this.gpuPaceTier >= 2) this.slowGpu = true;
                slowStreak = 0;
              }
            } else {
              slowStreak = 0;
            }
          }
          return gpuMs;
        };

        const runW8RowChunked = async (
          prefix: string,
          M: number,
          xOff: number,
          outOff: number,
          mode: number,
          auxOff = 0,
        ) => {
          const total = Math.ceil(M / 64);
          const step = M > 512 ? Math.ceil(total / 2) : total;
          for (let mt = 0; mt < total; mt += step) {
            const cnt = Math.min(step, total - mt);
            await runSlice((pass) => {
              this.dispW8(pass, prefix, M, xOff, outOff, mode, auxOff, mt, cnt);
            });
          }
        };

        const runEncoderChunked = async (
          barMacroOff: number,
          pFilmBaseOff: number,
          pSbiasOff: number,
          eFilmBaseOff: number,
          eSbiasOff: number,
          outMuOff: number,
          computeFlowCtx: boolean,
        ) => {
          await runSlice((pass) => {
            this.encodePhraseAndEncoderStem(
              pass,
              L,
              nBars,
              nPhrases,
              barMacroOff,
              pFilmBaseOff,
              pSbiasOff,
            );
          });
          const plan = this.buildEncLayerPlan(eFilmBaseOff, winEncLoops, useCd);
          const { OFF_X, OFF_H, OFF_H0, OFF_D0, OFF_LOOP_INJ, OFF_T1, OFF_T2 } = this.arena;
          for (let i = 0; i < plan.length; ) {
            if (isSubLayer()) {
              const st = plan[i];
              const isLast = i === plan.length - 1;
              const p = st.prefix;
              const outMode = st.gated ? 4 : 3;
              const g1Off = st.gated ? st.filmOff + 2 * D_MODEL : 0;
              const f3Off = st.gated ? st.filmOff + 3 * D_MODEL : st.filmOff + 2 * D_MODEL;
              const g3Off = st.gated ? st.filmOff + 5 * D_MODEL : 0;
              const g2Off = st.gated ? st.filmOff + 6 * D_MODEL : 0;
              await runSlice((pass) => {
                if (st.anchorBeforeLoop > 0) {
                  this.encodeAnchorGate(
                    pass,
                    'e.ag',
                    L,
                    D_MODEL,
                    this.cfg.enc_gate_rank,
                    st.anchorBeforeLoop,
                    OFF_X,
                    OFF_H0,
                    OFF_D0,
                    OFF_H,
                    OFF_T1,
                    OFF_T2,
                    OFF_LOOP_INJ,
                    true,
                  );
                }
                this.dispLN(pass, L, D_MODEL, 4, OFF_X, OFF_H, `${p}.ln1`, st.filmOff);
                this.dispW8(pass, `${p}.qkv`, L, OFF_H, OFF_T1, 0);
              });
              for (let hs = 0; hs < this.cfg.enc_heads; hs += attnHeadChunk) {
                const hc = Math.min(attnHeadChunk, this.cfg.enc_heads - hs);
                await runSlice((pass) => {
                  this.dispAttn(
                    pass,
                    L,
                    D_MODEL,
                    this.cfg.enc_heads,
                    OFF_T1,
                    OFF_T2,
                    OFF_ROPE_COS,
                    OFF_ROPE_SIN,
                    true,
                    `${p}.ebias`,
                    1,
                    hs,
                    hc,
                    st.loopIdx,
                  );
                });
              }
              await runSlice((pass) => {
                this.dispW8(pass, `${p}.out`, L, OFF_T2, OFF_X, outMode, g1Off);
                this.dispLN(pass, L, D_MODEL, 0, OFF_X, OFF_H, `${p}.ln2`);
                this.dispW8(pass, `${p}.pw1`, L, OFF_H, OFF_T1, 0);
              });
              await runSlice((pass) => {
                this.dispDw(pass, `${p}.dw`, L, D_MODEL, st.kernel, OFF_T1, OFF_T2, 1);
                this.dispLN(pass, L, D_MODEL, 1, OFF_T2, OFF_H, `${p}.cln`);
                this.dispW8(pass, `${p}.pw2`, L, OFF_H, OFF_X, outMode, g2Off);
                this.dispLN(pass, L, D_MODEL, 4, OFF_X, OFF_H, `${p}.ln3`, f3Off);
              });
              const fDim = this.tensors[`${p}.ff12.w`].shape[0] >> 1;
              for (let mt = 0; mt < mTilesTotal; mt += mTileChunk) {
                const cnt = Math.min(mTileChunk, mTilesTotal - mt);
                await runSlice((pass) => {
                  this.dispW8(pass, `${p}.ff12`, L, OFF_H, OFF_T1, 0, 0, mt, cnt);
                });
              }
              await runSlice((pass) => {
                this.dispUtil(pass, L * fDim, 0, L, fDim, OFF_T1, OFF_T2);
                this.dispW8(pass, `${p}.ff3`, L, OFF_T2, OFF_X, outMode, g3Off);
                if (st.saveH0After)
                  this.encodeSaveAnchorH0(pass, 'e.ag', L, D_MODEL, OFF_X, OFF_H0, OFF_D0, OFF_H);
                if (st.captureLoop1After) this.encodeLoop1PriorHead(pass, L, eSbiasOff);
                if (isLast)
                  this.encodeEncoderHead(
                    pass,
                    L,
                    eSbiasOff,
                    outMuOff,
                    computeFlowCtx,
                    useCd ? loopCdGamma : 0,
                  );
              });
              i += 1;
            } else {
              const endLayer = Math.min(plan.length, i + curEncStep());
              const isLast = endLayer === plan.length;
              await runSlice((pass) => {
                for (let l = i; l < endLayer; l++)
                  this.encodeEncoderPlanStep(pass, L, plan[l], eSbiasOff);
                if (isLast)
                  this.encodeEncoderHead(
                    pass,
                    L,
                    eSbiasOff,
                    outMuOff,
                    computeFlowCtx,
                    useCd ? loopCdGamma : 0,
                  );
              });
              i = endLayer;
            }
          }
        };

        if (needS0) {
          await runEncoderChunked(
            isStyled ? OFF_BAR_MACRO_S0 : OFF_BAR_MACRO_ACTIVE,
            OFF_FILM_P_S0,
            OFF_SBIAS_P_S0,
            OFF_FILM_E_S0,
            OFF_SBIAS_E_S0,
            OFF_MU_S0,
            !isStyled,
          );
        }
        if (needSk) {
          await runEncoderChunked(
            OFF_BAR_MACRO_ACTIVE,
            OFF_FILM_P_SK,
            OFF_SBIAS_P_SK,
            OFF_FILM_E_SK,
            OFF_SBIAS_E_SK,
            OFF_MU_SK,
            true,
          );
        }

        if (hasPrefixInpaint) {
          await runSlice((pass) => {
            this.encodePrefixInpaintPrep(
              pass,
              L,
              winBestOf,
              activeMuOff,
              useCfg,
              priorCfg,
              OFF_CAND_XT,
            );
          });
        }

        const {
          OFF_X,
          OFF_H,
          OFF_H0,
          OFF_T1,
          OFF_T2,
          OFF_FLOW_CTX: flowCtxOff,
          OFF_V,
        } = this.arena;
        const flowCtxUse = hasPrefixInpaint ? OFF_FLOW_CTX_EFF : flowCtxOff;
        const blkStride = 9 * D_MODEL;
        for (let bOff = 0; bOff < winBestOf; bOff += runBatch) {
          const chunkB = Math.min(runBatch, winBestOf - bOff);
          const xtBase = OFF_CAND_XT + bOff * xtLen;
          const yBase = OFF_CAND_Y + bOff * xtLen;
          const M = chunkB * L;
          for (let s = 0; s < flowSteps; s++) {
            const dt = ts[s + 1] - ts[s];
            const condOff = OFF_FLOW_COND + s * FLOW_COND_STRIDE;
            for (let i = 0; i < this.cfg.flow_layers; ) {
              if (isSubLayer()) {
                const l = i;
                const isFirst = l === 0;
                const isLast = l === this.cfg.flow_layers - 1;
                const p = `f.b${l}`;
                const cBase = condOff + l * blkStride;
                await runSlice((pass) => {
                  if (isFirst) {
                    this.dispF32(pass, 'f.xproj', M, xtBase, OFF_X, 3, flowCtxUse, L);
                    if (s > 0) this.encodeCrossStepGate(pass, M);
                  }
                  this.dispLN(pass, M, D_MODEL, 3, OFF_X, OFF_H, null, cBase + 0);
                  this.dispW8(pass, `${p}.qkv`, M, OFF_H, OFF_T1, 0);
                });
                for (let hs = 0; hs < this.cfg.flow_heads; hs += attnHeadChunk) {
                  const hc = Math.min(attnHeadChunk, this.cfg.flow_heads - hs);
                  await runSlice((pass) => {
                    this.dispAttn(
                      pass,
                      L,
                      D_MODEL,
                      this.cfg.flow_heads,
                      OFF_T1,
                      OFF_T2,
                      OFF_ROPE_COS,
                      OFF_ROPE_SIN,
                      true,
                      `${p}.ebias`,
                      chunkB,
                      hs,
                      hc,
                    );
                  });
                }
                await runSlice((pass) => {
                  this.dispW8(pass, `${p}.out`, M, OFF_T2, OFF_X, 4, cBase + 2 * D_MODEL);
                  this.dispLN(pass, M, D_MODEL, 3, OFF_X, OFF_H, null, cBase + 3 * D_MODEL);
                  this.dispW8(pass, `${p}.pw1`, M, OFF_H, OFF_T1, 0);
                });
                await runSlice((pass) => {
                  this.dispDw(
                    pass,
                    `${p}.dw`,
                    L,
                    D_MODEL,
                    this.cfg.flow_kernels[l],
                    OFF_T1,
                    OFF_T2,
                    chunkB,
                  );
                  this.dispLN(pass, M, D_MODEL, 1, OFF_T2, OFF_H, `${p}.cln`);
                  this.dispW8(pass, `${p}.pw2`, M, OFF_H, OFF_X, 4, cBase + 5 * D_MODEL);
                  this.dispLN(pass, M, D_MODEL, 3, OFF_X, OFF_H, null, cBase + 6 * D_MODEL);
                });
                const fDim = this.tensors[`${p}.ff12.w`].shape[0] >> 1;
                await runW8RowChunked(`${p}.ff12`, M, OFF_H, OFF_T1, 0);
                await runSlice((pass) => {
                  this.dispUtil(pass, M * fDim, 0, M, fDim, OFF_T1, OFF_T2);
                  this.dispW8(pass, `${p}.ff3`, M, OFF_T2, OFF_X, 4, cBase + 8 * D_MODEL);
                  if (isLast) {
                    const fAdaOff = condOff + this.cfg.flow_layers * blkStride;
                    this.dispLN(pass, M, D_MODEL, 3, OFF_X, OFF_H0, null, fAdaOff);
                    this.dispF32(pass, 'f.out', M, OFF_H0, OFF_V, 0);
                    if (dt > 0) {
                      this.dispUtil(
                        pass,
                        M * OPUSLIN_V11_TARGET_DIM,
                        7,
                        M * OPUSLIN_V11_TARGET_DIM,
                        xtBase,
                        OFF_V,
                        hasPrefixInpaint ? 1 : 0,
                        OFF_PREFIX_R,
                        OFF_INPAINT_MASK,
                        dt,
                        L,
                      );
                    }
                  }
                });
                i += 1;
              } else {
                const endLayer = Math.min(this.cfg.flow_layers, i + curFlowStep());
                const isFirst = i === 0;
                const isLast = endLayer === this.cfg.flow_layers;
                await runSlice((pass) => {
                  if (isFirst) {
                    this.dispF32(pass, 'f.xproj', M, xtBase, OFF_X, 3, flowCtxUse, L);
                    if (s > 0) this.encodeCrossStepGate(pass, M);
                  }
                  for (let l = i; l < endLayer; l++)
                    this.encodeFlowLayer(pass, L, chunkB, condOff, l);
                  if (isLast) {
                    const fAdaOff = condOff + this.cfg.flow_layers * blkStride;
                    this.dispLN(pass, M, D_MODEL, 3, OFF_X, OFF_H0, null, fAdaOff);
                    this.dispF32(pass, 'f.out', M, OFF_H0, OFF_V, 0);
                    if (dt > 0) {
                      this.dispUtil(
                        pass,
                        M * OPUSLIN_V11_TARGET_DIM,
                        7,
                        M * OPUSLIN_V11_TARGET_DIM,
                        xtBase,
                        OFF_V,
                        hasPrefixInpaint ? 1 : 0,
                        OFF_PREFIX_R,
                        OFF_INPAINT_MASK,
                        dt,
                        L,
                      );
                    }
                  }
                });
                i = endLayer;
              }
            }
          }
          if (fuseCombineAndCritic) {
            await runSlice((pass) => {
              this.dispUtil(
                pass,
                chunkB * xtLen,
                8,
                L,
                activeMuOff,
                OFF_MU_S0,
                xtBase,
                yBase,
                useCfg ? 1 : 0,
                priorCfg,
                chunkB,
                hasPrefixInpaint ? 1 : 0,
                OFF_PREFIX_PRED,
                OFF_INPAINT_MASK,
              );
              if (winBestOf > 1 && this.cfg.has_critic) {
                this.encodeCriticPass(pass, L, chunkB, yBase, bOff);
              }
            });
          } else {
            await runSlice((pass) => {
              this.dispUtil(
                pass,
                chunkB * xtLen,
                8,
                L,
                activeMuOff,
                OFF_MU_S0,
                xtBase,
                yBase,
                useCfg ? 1 : 0,
                priorCfg,
                chunkB,
                hasPrefixInpaint ? 1 : 0,
                OFF_PREFIX_PRED,
                OFF_INPAINT_MASK,
              );
            });
            if (winBestOf > 1 && this.cfg.has_critic) {
              const cPlan = this.buildCriticLayerPlan();
              await runSlice((pass) => this.encodeCriticStem(pass, L, chunkB, yBase));
              for (let i = 0; i < cPlan.length; ) {
                const endLayer = Math.min(cPlan.length, i + curCriticStep());
                const isLast = endLayer === cPlan.length;
                await runSlice((pass) => {
                  for (let l = i; l < endLayer; l++)
                    this.encodeCriticPlanStep(pass, L, chunkB, cPlan[l]);
                  if (isLast) this.encodeCriticHead(pass, L, chunkB, bOff);
                });
                i = endLayer;
              }
            }
          }
        }

        const copyCmd = this.device.createCommandEncoder();
        let readOff = 0;
        offYRead = readOff;
        copyCmd.copyBufferToBuffer(this.actBuf, OFF_CAND_Y * 4, this.readBuf, offYRead, yBytes);
        readOff += yBytes;
        offScoreRead = readOff;
        if (scoreBytes) {
          copyCmd.copyBufferToBuffer(
            this.actBuf,
            OFF_CRIT_SCORES * 4,
            this.readBuf,
            offScoreRead,
            scoreBytes,
          );
          readOff += scoreBytes;
        }
        offMu0Read = readOff;
        if (needS0) {
          copyCmd.copyBufferToBuffer(this.actBuf, OFF_MU_S0 * 4, this.readBuf, offMu0Read, muBytes);
          readOff += muBytes;
        }
        offMuKRead = readOff;
        if (needSk) {
          copyCmd.copyBufferToBuffer(this.actBuf, OFF_MU_SK * 4, this.readBuf, offMuKRead, muBytes);
          readOff += muBytes;
        }
        offCtxRead = readOff;
        if (needS0 || needSk) {
          copyCmd.copyBufferToBuffer(
            this.actBuf,
            OFF_FLOW_CTX * 4,
            this.readBuf,
            offCtxRead,
            ctxBytes,
          );
          readOff += ctxBytes;
        }
        this.device.queue.submit([copyCmd.finish()]);
        await this.readBuf.mapAsync(GPUMapMode.READ, 0, readOff);
        mapped = new Float32Array(this.readBuf.getMappedRange(0, readOff));
      } else {
        this.uniSlot = 0;
        const cmd = this.device.createCommandEncoder();
        const pass = cmd.beginComputePass();
        if (needS0) {
          this.encodePhraseAndEncoderPass(
            pass,
            L,
            nBars,
            nPhrases,
            winEncLoops,
            isStyled ? OFF_BAR_MACRO_S0 : OFF_BAR_MACRO_ACTIVE,
            OFF_FILM_P_S0,
            OFF_SBIAS_P_S0,
            OFF_FILM_E_S0,
            OFF_SBIAS_E_S0,
            OFF_MU_S0,
            !isStyled,
            loopCdGamma,
          );
        }
        if (needSk) {
          this.encodePhraseAndEncoderPass(
            pass,
            L,
            nBars,
            nPhrases,
            winEncLoops,
            OFF_BAR_MACRO_ACTIVE,
            OFF_FILM_P_SK,
            OFF_SBIAS_P_SK,
            OFF_FILM_E_SK,
            OFF_SBIAS_E_SK,
            OFF_MU_SK,
            true,
            loopCdGamma,
          );
        }
        if (hasPrefixInpaint) {
          this.encodePrefixInpaintPrep(
            pass,
            L,
            winBestOf,
            activeMuOff,
            useCfg,
            priorCfg,
            OFF_CAND_XT,
          );
        }
        for (let bOff = 0; bOff < winBestOf; bOff += maxBatch) {
          const chunkB = Math.min(maxBatch, winBestOf - bOff);
          const xtBase = OFF_CAND_XT + bOff * xtLen;
          const yBase = OFF_CAND_Y + bOff * xtLen;
          for (let s = 0; s < flowSteps; s++) {
            this.encodeFlowStepPass(
              pass,
              L,
              chunkB,
              ts[s + 1] - ts[s],
              OFF_FLOW_COND + s * FLOW_COND_STRIDE,
              xtBase,
              s > 0,
              hasPrefixInpaint,
            );
          }
          this.dispUtil(
            pass,
            chunkB * xtLen,
            8,
            L,
            activeMuOff,
            OFF_MU_S0,
            xtBase,
            yBase,
            useCfg ? 1 : 0,
            priorCfg,
            chunkB,
            hasPrefixInpaint ? 1 : 0,
            OFF_PREFIX_PRED,
            OFF_INPAINT_MASK,
          );
          if (winBestOf > 1 && this.cfg.has_critic) {
            this.encodeCriticPass(pass, L, chunkB, yBase, bOff);
          }
        }
        pass.end();

        let readOff = 0;
        offYRead = readOff;
        cmd.copyBufferToBuffer(this.actBuf, OFF_CAND_Y * 4, this.readBuf, offYRead, yBytes);
        readOff += yBytes;
        offScoreRead = readOff;
        if (scoreBytes) {
          cmd.copyBufferToBuffer(
            this.actBuf,
            OFF_CRIT_SCORES * 4,
            this.readBuf,
            offScoreRead,
            scoreBytes,
          );
          readOff += scoreBytes;
        }
        offMu0Read = readOff;
        if (needS0) {
          cmd.copyBufferToBuffer(this.actBuf, OFF_MU_S0 * 4, this.readBuf, offMu0Read, muBytes);
          readOff += muBytes;
        }
        offMuKRead = readOff;
        if (needSk) {
          cmd.copyBufferToBuffer(this.actBuf, OFF_MU_SK * 4, this.readBuf, offMuKRead, muBytes);
          readOff += muBytes;
        }
        offCtxRead = readOff;
        if (needS0 || needSk) {
          cmd.copyBufferToBuffer(this.actBuf, OFF_FLOW_CTX * 4, this.readBuf, offCtxRead, ctxBytes);
          readOff += ctxBytes;
        }
        this.device.queue.writeBuffer(
          this.uniBuf,
          0,
          this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4),
        );
        const tWin0 = performance.now();
        this.device.queue.submit([cmd.finish()]);
        await this.readBuf.mapAsync(GPUMapMode.READ, 0, readOff);
        const winWallMs = performance.now() - tWin0;
        if (wIdx === 0 && !this.tightGpu && winWallMs > 1600) {
          this.slowGpu = true;
          this.gpuPaceTier = 2;
        } else if (wIdx === 0 && !this.tightGpu && winWallMs > 700 && this.gpuPaceTier < 1) {
          this.gpuPaceTier = 1;
        }
        mapped = new Float32Array(this.readBuf.getMappedRange(0, readOff));
      }

      const yAll = mapped.subarray(offYRead / 4, (offYRead + yBytes) / 4);
      let winBestK = 0;
      if (scoreBytes) {
        const sc = mapped.subarray(offScoreRead / 4, offScoreRead / 4 + winBestOf);
        let bestSc = -Infinity;
        for (let k = 0; k < winBestOf; k++) {
          if (sc[k] > bestSc) {
            bestSc = sc[k];
            winBestK = k;
          }
        }
      }
      if (streamMode && wIdx === 0) {
        streamBestK = winBestK;
      }
      if (needS0) {
        wc.encLoopsUncond = winEncLoops;
        wc.muUncond = mapped.subarray(offMu0Read / 4, (offMu0Read + muBytes) / 4).slice();
        if (!isStyled) {
          wc.macroSig = macroSig;
          wc.flowCtxUncond = mapped.subarray(offCtxRead / 4, (offCtxRead + ctxBytes) / 4).slice();
        }
      }
      if (needSk) {
        wc.encLoopsStyled = winEncLoops;
        wc.macroSig = macroSig;
        wc.muStyled = mapped.subarray(offMuKRead / 4, (offMuKRead + muBytes) / 4).slice();
        wc.flowCtxStyled = mapped.subarray(offCtxRead / 4, (offCtxRead + ctxBytes) / 4).slice();
      }

      const candOffset = isPinnedStreamTail ? 0 : winBestK;
      const winPred12 = yAll.subarray(candOffset * xtLen, (candOffset + 1) * xtLen).slice();
      this.readBuf.unmap();

      prevWinPred = winPred12;
      prevWinStart = start;

      if (streamMode) {
        const ovLen = wIdx > 0 ? Math.min(L, windows[wIdx - 1][1] - start) : 0;
        commitStreamingWindowPred12V11(accumPred, weightSum, winPred12, start, L, ovLen);
      } else {
        blendWindowPred12V11(accumPred, weightSum, winPred12, windows, wIdx);
      }

      doneWork++;
      progress(doneWork, totalWork);

      if (streamMode && wIdx < windows.length - 1 && options?.onPartial) {
        const shouldEmitPartial = wIdx === 0 || wIdx === 1 || (wIdx - 1) % 2 === 0;
        if (shouldEmitPartial) {
          const partialPred = buildStreamingPartialPred12V11(
            accumPred,
            weightSum,
            end,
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
            globalTempoBias,
            barFeatures,
            nBars,
            styleId,
            streamTempoAnchor,
            noteBarIdx,
            activeMacroPlan,
          );
          const immutablePrefixEnd =
            wIdx + 1 < windows.length ? Math.min(end, windows[wIdx + 1][0]) : end;
          if (!streamTempoAnchor && wIdx === 0) {
            // Lock at windows[1][0] (256) so W1's overlap [256..512) NEVER mutates the locked prefix!
            streamTempoAnchor = { ...tempoAnchor, lockEndNote: immutablePrefixEnd };
          }
          options.onPartial(
            Object.assign(pPerf, { _pred12: partialPred, _writtenDurArr: pDur }),
            wIdx + 1,
            windows.length,
            immutablePrefixEnd,
          );
        }
      }
    }

    if (!streamMode) {
      normalizePred12ByWeightSumV11(accumPred, weightSum, n);
    }

    const { performance: decodedPerf, writtenDurArr } = decodeOpuslinV11Performance(
      score,
      accumPred,
      spans,
      features,
      globalTempoBias,
      barFeatures,
      nBars,
      styleId,
      streamTempoAnchor,
      noteBarIdx,
      activeMacroPlan,
    );
    return Object.assign(decodedPerf, { _pred12: accumPred, _writtenDurArr: writtenDurArr });
  }
}
