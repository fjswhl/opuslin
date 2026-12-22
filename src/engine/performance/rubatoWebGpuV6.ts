/**
 * Dedicated zero-ONNX WebGPU (WGSL) inference engine for OpuslinRubato v6 (40.2M + CriticV6).
 *
 * Key GPU optimizations:
 *   1. Zero-parse `ORV6` flat W8 binary (`48.48 MiB`, 870 tensors, single `GPUBuffer`) covering:
 *      - Level-1 Whole-Piece Bar Macro (`d=256, 4L SwiGLU Conformer, up to 1,024 bars`)
 *      - Level-2 Musical Phrase Architect (`d=256, 3L SwiGLU Transformer, up to 64 phrases/win`)
 *      - Level-3 12-Layer 2D-RoPE Musical-Graph Score Encoder (`d=384, 12 heads x 32`)
 *      - 4-Layer AdaLN-Zero SwiGLU 12-Ch Rectified Flow Head (`d=384`, 4-step WebGPU / 2-step fast)
 *      - Embedded 1.61M Acoustic-Aware `OpuslinCriticV6` (`in=144, d=192, 3L SwiGLU + 2D-RoPE`)
 *   2. Register-Only 5-Edge Musical-Graph Attention Bias:
 *      Instead of materializing a 20 MB `[5, 1024, 1024]` edge matrix, FlashAttention loads 5
 *      compact per-note attributes `(gid, handUp, isMel, phrId, barId)` (20 KB total) and computes
 *      all 5 musical-graph edge predicates in registers inside the tiled attention inner loop!
 *   3. Piece-Consistent Best-of-4 Critic Reranking:
 *      Evaluates K piece-wide noise-coupled trajectories across every window inside one single
 *      `GPUCommandBuffer` per window, then selects ONE globally highest-scoring trajectory `k*`
 *      across the entire piece for zero cross-window style/pedal drift!
 */

import {
  buildDualBand2DRoPE,
  buildWindowPhraseInputsV6,
  decodeOpuslinV6Performance,
  extractOpuslinV6Features,
  getStyleLatentV6,
  OPUSLIN_V6_BAR_FEATURE_DIM,
  OPUSLIN_V6_BAR_TARGET_DIM,
  OPUSLIN_V6_CRITIC_IN_DIM,
  OPUSLIN_V6_ENC_DIM,
  OPUSLIN_V6_FEATURE_DIM,
  OPUSLIN_V6_MACRO_COND_DIM,
  OPUSLIN_V6_MACRO_DIM,
  OPUSLIN_V6_MACRO_RAW_DIM,
  OPUSLIN_V6_MAX_BARS,
  OPUSLIN_V6_MAX_WIN_PHRASES,
  OPUSLIN_V6_NUM_STYLES,
  OPUSLIN_V6_PHRASE_COND_DIM,
  OPUSLIN_V6_PHRASE_DIM,
  OPUSLIN_V6_PHRASE_TARGET_DIM,
  OPUSLIN_V6_STYLE_DIM,
  OPUSLIN_V6_TARGET_DIM,
  OPUSLIN_V6_WINDOW_LEN,
  OPUSLIN_V6_WINDOW_STRIDE,
} from './opuslinPerformerV6';
import type { ModelScore, Performance, Progress } from './types';

export const MAGIC_ORV6 = 0x3656524f; // "ORV6"
const WINDOW_LEN = OPUSLIN_V6_WINDOW_LEN; // 1024
const WINDOW_STRIDE = OPUSLIN_V6_WINDOW_STRIDE; // 512
const DEFAULT_TEMP = 0.78;
const DEFAULT_CFG_SCALE = 1.55;
const UNIFORM_STRIDE = 256;
const MAX_DISPATCH_SLOTS = 4096;
const MAX_BEST_OF = 4;

interface TensorDesc {
  off: number;
  len: number;
  dtype: 'f32' | 'i8';
  shape: number[];
  k_pad?: number;
}

interface Orv6Header {
  config: {
    version: number;
    feature_dim: number;
    bar_feature_dim: number;
    target_dim: number;
    bar_target_dim: number;
    phrase_target_dim: number;
    style_dim: number;
    d_macro: number;
    macro_cond_dim: number;
    macro_layers: number;
    macro_heads: number;
    macro_kernels: number[];
    d_phrase: number;
    phrase_cond_dim: number;
    phrase_layers: number;
    phrase_heads: number;
    d_model: number;
    enc_layers: number;
    enc_heads: number;
    enc_kernels: number[];
    flow_dim: number;
    flow_layers: number;
    flow_heads: number;
    flow_kernels: number[];
    window_len: number;
    has_critic: boolean;
    critic_in_dim: number;
    critic_d: number;
    critic_layers: number;
    critic_kernels: number[];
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

// ============================================================================
// WGSL Compute Shaders (6 fused kernels covering Macro, Phrase, Encoder, Flow, Critic)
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

// Shader 1: Bank-Conflict-Free 64x64 Register-Blocked W8 GEMM (f16 LDS+dot4 when available, f32 accumulate)
function buildWgslW8Linear(useF16: boolean): string {
  const f16Enable = useF16 ? 'enable f16;\n' : '';
  const xVecType = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const castX = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const unpackW = useF16 ? 'vec4<f16>(unpack4x8snorm' : '(unpack4x8snorm';
  const dotExpr = (x: string, w: string) => (useF16 ? `f32(dot(${x}, ${w}))` : `dot(${x}, ${w})`);

  return /* wgsl */ `
${f16Enable}${WGSL_COMMON}

var<workgroup> tileX: array<${xVecType}, 576>;
var<workgroup> tileW: array<u32, 576>;

@compute @workgroup_size(16, 8, 1)
fn main(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
) {
  let M = U.p0;
  let N = U.p1;
  let K = U.p2;
  let mode = U.p3;
  let x_off = U.p4;
  let out_off = U.p5;
  let w_off = U.p6;
  let s_off = U.p7;
  let b_off = U.p8;
  let aux_off = U.p9;

  let K4 = K >> 2u;
  let m_base = wgid.y * 64u;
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

  let k_sub = tid & 7u;
  let r_base = tid >> 3u;

  for (var kt = 0u; kt < K4; kt += 8u) {
    let kg = kt + k_sub;
    let k_valid = kg < K4;

    for (var s = 0u; s < 4u; s++) {
      let row = r_base + s * 16u;
      let mg = m_base + row;
      var xv = ${castX}(0.0);
      if (k_valid && mg < M) {
        let base_a = x_off + mg * K + kg * 4u;
        xv = ${castX}(vec4<f32>(A[base_a], A[base_a + 1u], A[base_a + 2u], A[base_a + 3u]));
      }
      tileX[row * 9u + k_sub] = xv;

      let ng = n_base + row;
      var wv = 0u;
      if (k_valid && ng < N) {
        wv = W[w_off + ng * K4 + kg];
      }
      tileW[row * 9u + k_sub] = wv;
    }

    workgroupBarrier();

    let mr = ly * 8u;
    let nr = lx * 4u;
    for (var kk = 0u; kk < 8u; kk++) {
      let w0 = ${unpackW}(tileW[(nr + 0u) * 9u + kk]));
      let w1 = ${unpackW}(tileW[(nr + 1u) * 9u + kk]));
      let w2 = ${unpackW}(tileW[(nr + 2u) * 9u + kk]));
      let w3 = ${unpackW}(tileW[(nr + 3u) * 9u + kk]));

      let x0 = tileX[(mr + 0u) * 9u + kk];
      let x1 = tileX[(mr + 1u) * 9u + kk];
      let x2 = tileX[(mr + 2u) * 9u + kk];
      let x3 = tileX[(mr + 3u) * 9u + kk];
      let x4 = tileX[(mr + 4u) * 9u + kk];
      let x5 = tileX[(mr + 5u) * 9u + kk];
      let x6 = tileX[(mr + 6u) * 9u + kk];
      let x7 = tileX[(mr + 7u) * 9u + kk];

      acc0 += vec4<f32>(${dotExpr('x0', 'w0')}, ${dotExpr('x0', 'w1')}, ${dotExpr('x0', 'w2')}, ${dotExpr('x0', 'w3')});
      acc1 += vec4<f32>(${dotExpr('x1', 'w0')}, ${dotExpr('x1', 'w1')}, ${dotExpr('x1', 'w2')}, ${dotExpr('x1', 'w3')});
      acc2 += vec4<f32>(${dotExpr('x2', 'w0')}, ${dotExpr('x2', 'w1')}, ${dotExpr('x2', 'w2')}, ${dotExpr('x2', 'w3')});
      acc3 += vec4<f32>(${dotExpr('x3', 'w0')}, ${dotExpr('x3', 'w1')}, ${dotExpr('x3', 'w2')}, ${dotExpr('x3', 'w3')});
      acc4 += vec4<f32>(${dotExpr('x4', 'w0')}, ${dotExpr('x4', 'w1')}, ${dotExpr('x4', 'w2')}, ${dotExpr('x4', 'w3')});
      acc5 += vec4<f32>(${dotExpr('x5', 'w0')}, ${dotExpr('x5', 'w1')}, ${dotExpr('x5', 'w2')}, ${dotExpr('x5', 'w3')});
      acc6 += vec4<f32>(${dotExpr('x6', 'w0')}, ${dotExpr('x6', 'w1')}, ${dotExpr('x6', 'w2')}, ${dotExpr('x6', 'w3')});
      acc7 += vec4<f32>(${dotExpr('x7', 'w0')}, ${dotExpr('x7', 'w1')}, ${dotExpr('x7', 'w2')}, ${dotExpr('x7', 'w3')});
    }

    workgroupBarrier();
  }

  let ng0 = n_base + lx * 4u;
  var sc = vec4<f32>(0.0);
  var bi = vec4<f32>(0.0);
  var gt = vec4<f32>(1.0);
  for (var c = 0u; c < 4u; c++) {
    let ng = ng0 + c;
    if (ng < N) {
      sc[c] = wf(s_off + ng);
      bi[c] = wf(b_off + ng);
      if (mode == 4u) {
        gt[c] = A[aux_off + ng];
      }
    }
  }

  var rows = array<vec4<f32>, 8>(acc0, acc1, acc2, acc3, acc4, acc5, acc6, acc7);
  for (var r = 0u; r < 8u; r++) {
    let mg = m_base + ly * 8u + r;
    if (mg >= M) { continue; }
    let v = rows[r] * sc + bi;
    let dst_row = out_off + mg * N;
    for (var c = 0u; c < 4u; c++) {
      let ng = ng0 + c;
      if (ng >= N) { continue; }
      var val = v[c];
      if (mode == 1u) {
        A[dst_row + ng] = silu(val);
      } else if (mode == 3u) {
        A[dst_row + ng] = A[dst_row + ng] + val;
      } else if (mode == 4u) {
        A[dst_row + ng] = A[dst_row + ng] + gt[c] * val;
      } else {
        A[dst_row + ng] = val;
      }
    }
  }
}
`;
}

// Shader 2: Small FP32 Linear (m.h1, p.h1, e.p1, f.xproj, f.out, c.h1)
const WGSL_F32_LINEAR = /* wgsl */ `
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
  for (var k = 0u; k < K; k++) {
    acc += A[x_base + k] * wf(w_base + k);
  }
  if (mode == 1u) {
    // macro_raw_to_plan_v6 (8 channels)
    if (n == 1u) { acc = 1.45 * tanh(acc * 0.7); }
    else if (n == 2u) { acc = 1.0 / (1.0 + exp(-acc)); }
    else if (n == 3u) { acc = min(2.0, softplus(acc)); }
    else if (n == 4u) { acc = 2.0 * tanh(acc * 0.6); }
    else if (n == 5u) { acc = min(1.0, softplus(acc)); }
    else if (n == 6u) { acc = clamp(acc, -2.2, 1.4); }
    else if (n == 7u) { acc = tanh(acc); }
  } else if (mode == 2u) {
    // prior_to_mu_v6 (12 channels)
    if (n == 5u || n == 6u || n == 10u) { acc = 1.0 / (1.0 + exp(-acc)); }
    else if (n == 7u) { acc = 0.85 / (1.0 + exp(-acc)); }
    else if (n == 8u) { acc = 0.03 + 0.97 / (1.0 + exp(-acc)); }
    else if (n == 11u) { acc = tanh(acc); }
  } else if (mode == 3u) {
    // Add residual tensor A[U.p8 + idx]
    acc += A[U.p8 + idx];
  } else if (mode == 4u) {
    // phrase_raw_to_plan_v6 (4 channels)
    if (n == 1u) { acc = 1.45 * tanh(acc * 0.7); }
    else if (n == 2u) { acc = tanh(acc); }
    else if (n == 3u) { acc = 2.0 * tanh(acc * 0.6); }
  }
  A[U.p5 + idx] = acc;
}
`;

// Shader 3: Fused LayerNorm + Optional Affine + Optional StyleFiLM (from A) / AdaLN-Zero / SiLU
const WGSL_LAYERNORM_MOD = /* wgsl */ `
${WGSL_COMMON}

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
  let mode = U.p2; // 0: affine LN, 1: affine LN+SiLU, 3: no-affine LN + AdaLN(A[p7]), 4: affine LN + FiLM(A[p7])
  if (m >= M) { return; }

  let tid = lid.x;
  let in_base = U.p3 + m * D;
  let out_base = U.p4 + m * D;

  var lsum = 0.0;
  var lsq = 0.0;
  for (var d = tid; d < D; d += 64u) {
    let v = A[in_base + d];
    lsum += v;
    lsq += v * v;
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

  for (var d = tid; d < D; d += 64u) {
    var h = (A[in_base + d] - mean) * inv;
    if (mode != 3u) {
      h = h * wf(U.p5 + d) + wf(U.p6 + d);
    }
    if (mode == 1u) {
      h = silu(h);
    } else if (mode == 3u || mode == 4u) {
      let sh = A[U.p7 + d];
      let sc = A[U.p7 + D + d];
      h = h * (1.0 + sc) + sh;
    }
    A[out_base + d] = h;
  }
}
`;

// Shader 4: Dual-Band 2D-RoPE / 1D-RoPE + Register-Only 5-Edge Musical-Graph FlashAttention (`head_dim = 32`)
const WGSL_ROPE_GRAPH_FLASH_ATTN = /* wgsl */ `
${WGSL_COMMON}

var<workgroup> sK: array<vec4<f32>, 256>;
var<workgroup> sV: array<vec4<f32>, 256>;
var<workgroup> sGid: array<f32, 32>;
var<workgroup> sHup: array<f32, 32>;
var<workgroup> sMel: array<f32, 32>;
var<workgroup> sPhr: array<f32, 32>;
var<workgroup> sBar: array<f32, 32>;

fn ld4_a(off: u32) -> vec4<f32> {
  return vec4<f32>(A[off], A[off + 1u], A[off + 2u], A[off + 3u]);
}

fn ld4_w(off: u32) -> vec4<f32> {
  return vec4<f32>(wf(off), wf(off + 1u), wf(off + 2u), wf(off + 3u));
}

fn ld4_rope(off: u32, in_act: u32) -> vec4<f32> {
  if (in_act != 0u) { return ld4_a(off); }
  return ld4_w(off);
}

fn st4_a(off: u32, v: vec4<f32>) {
  A[off] = v.x;
  A[off + 1u] = v.y;
  A[off + 2u] = v.z;
  A[off + 3u] = v.w;
}

@compute @workgroup_size(64, 1, 1)
fn main(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
) {
  let L = U.p0;
  let D = U.p1;
  let h = wgid.y;
  let tid = lid.x;
  let q_idx = wgid.x * 64u + tid;
  let q_valid = q_idx < L;
  let qkv_stride = 3u * D;
  let h_off = h * 32u;
  let cos_off = U.p5;
  let sin_off = U.p6;
  let rope_in_act = U.p7;
  let use_graph = U.p8 != 0u;
  let ebias_off = U.p9;
  let gattr_off = U.p10;

  var eb0 = 0.0; var eb1 = 0.0; var eb2 = 0.0; var eb3 = 0.0; var eb4 = 0.0;
  var q_gid = 0.0; var q_hup = 0.0; var q_mel = 0.0; var q_phr = 0.0; var q_bar = 0.0;
  if (use_graph) {
    let eb_base = ebias_off + h * 5u;
    eb0 = wf(eb_base + 0u);
    eb1 = wf(eb_base + 1u);
    eb2 = wf(eb_base + 2u);
    eb3 = wf(eb_base + 3u);
    eb4 = wf(eb_base + 4u);
    if (q_valid) {
      let qa = gattr_off + q_idx * 5u;
      q_gid = A[qa + 0u];
      q_hup = A[qa + 1u];
      q_mel = A[qa + 2u];
      q_phr = A[qa + 3u];
      q_bar = A[qa + 4u];
    }
  }

  var q0 = vec4<f32>(0.0); var q1 = vec4<f32>(0.0); var q2 = vec4<f32>(0.0); var q3 = vec4<f32>(0.0);
  var q4 = vec4<f32>(0.0); var q5 = vec4<f32>(0.0); var q6 = vec4<f32>(0.0); var q7 = vec4<f32>(0.0);
  if (q_valid) {
    let qp = U.p3 + q_idx * qkv_stride + h_off;
    let rp = q_idx * 16u;
    let c0 = ld4_rope(cos_off + rp + 0u, rope_in_act);  let s0 = ld4_rope(sin_off + rp + 0u, rope_in_act);
    let c1 = ld4_rope(cos_off + rp + 4u, rope_in_act);  let s1 = ld4_rope(sin_off + rp + 4u, rope_in_act);
    let c2 = ld4_rope(cos_off + rp + 8u, rope_in_act);  let s2 = ld4_rope(sin_off + rp + 8u, rope_in_act);
    let c3 = ld4_rope(cos_off + rp + 12u, rope_in_act); let s3 = ld4_rope(sin_off + rp + 12u, rope_in_act);

    let a0 = ld4_a(qp + 0u);  let b0 = ld4_a(qp + 16u);
    let a1 = ld4_a(qp + 4u);  let b1 = ld4_a(qp + 20u);
    let a2 = ld4_a(qp + 8u);  let b2 = ld4_a(qp + 24u);
    let a3 = ld4_a(qp + 12u); let b3 = ld4_a(qp + 28u);

    q0 = a0 * c0 - b0 * s0; q4 = a0 * s0 + b0 * c0;
    q1 = a1 * c1 - b1 * s1; q5 = a1 * s1 + b1 * c1;
    q2 = a2 * c2 - b2 * s2; q6 = a2 * s2 + b2 * c2;
    q3 = a3 * c3 - b3 * s3; q7 = a3 * s3 + b3 * c3;
  }

  var m_i = -1e30;
  var l_i = 0.0;
  var o0 = vec4<f32>(0.0); var o1 = vec4<f32>(0.0); var o2 = vec4<f32>(0.0); var o3 = vec4<f32>(0.0);
  var o4 = vec4<f32>(0.0); var o5 = vec4<f32>(0.0); var o6 = vec4<f32>(0.0); var o7 = vec4<f32>(0.0);

  let scale = 0.17677669529663687;
  let k_row = tid >> 1u;
  let k_half = tid & 1u;
  let g_off = k_half * 2u;

  for (var kb = 0u; kb < L; kb += 32u) {
    let k_idx = kb + k_row;
    if (k_idx < L) {
      let kp = U.p3 + k_idx * qkv_stride + D + h_off;
      let vp = U.p3 + k_idx * qkv_stride + 2u * D + h_off;
      let rp = k_idx * 16u;
      let dst = k_row * 8u;

      let g0 = g_off;
      let g1 = g_off + 1u;
      let ca = ld4_rope(cos_off + rp + g0 * 4u, rope_in_act); let sa = ld4_rope(sin_off + rp + g0 * 4u, rope_in_act);
      let cb = ld4_rope(cos_off + rp + g1 * 4u, rope_in_act); let sb = ld4_rope(sin_off + rp + g1 * 4u, rope_in_act);

      let ka1 = ld4_a(kp + g0 * 4u); let ka2 = ld4_a(kp + 16u + g0 * 4u);
      let kb1 = ld4_a(kp + g1 * 4u); let kb2 = ld4_a(kp + 16u + g1 * 4u);

      sK[dst + g0]      = ka1 * ca - ka2 * sa;
      sK[dst + g0 + 4u] = ka1 * sa + ka2 * ca;
      sK[dst + g1]      = kb1 * cb - kb2 * sb;
      sK[dst + g1 + 4u] = kb1 * sb + kb2 * cb;

      sV[dst + g0]      = ld4_a(vp + g0 * 4u);
      sV[dst + g0 + 4u] = ld4_a(vp + 16u + g0 * 4u);
      sV[dst + g1]      = ld4_a(vp + g1 * 4u);
      sV[dst + g1 + 4u] = ld4_a(vp + 16u + g1 * 4u);

      if (use_graph && k_half == 0u) {
        let ka = gattr_off + k_idx * 5u;
        sGid[k_row] = A[ka + 0u];
        sHup[k_row] = A[ka + 1u];
        sMel[k_row] = A[ka + 2u];
        sPhr[k_row] = A[ka + 3u];
        sBar[k_row] = A[ka + 4u];
      }
    }
    workgroupBarrier();

    if (q_valid) {
      let lim = min(32u, L - kb);
      for (var j = 0u; j < lim; j++) {
        let jb = j * 8u;
        let dotv =
          dot(q0, sK[jb + 0u]) + dot(q1, sK[jb + 1u]) + dot(q2, sK[jb + 2u]) + dot(q3, sK[jb + 3u]) +
          dot(q4, sK[jb + 4u]) + dot(q5, sK[jb + 5u]) + dot(q6, sK[jb + 6u]) + dot(q7, sK[jb + 7u]);
        var sc = dotv * scale;
        if (use_graph) {
          let dg = abs(q_gid - sGid[j]);
          if (dg < 0.5) { sc += eb0; }
          if (abs(q_hup - sHup[j]) < 0.5 && dg <= 4.5) { sc += eb1; }
          if (q_mel > 0.5 && sMel[j] > 0.5 && dg <= 32.5) { sc += eb2; }
          if (abs(q_phr - sPhr[j]) < 0.5) { sc += eb3; }
          if (abs(q_bar - sBar[j]) < 0.5) { sc += eb4; }
        }
        let m_new = max(m_i, sc);
        let alpha = exp(m_i - m_new);
        let p = exp(sc - m_new);
        l_i = l_i * alpha + p;
        o0 = o0 * alpha + sV[jb + 0u] * p;
        o1 = o1 * alpha + sV[jb + 1u] * p;
        o2 = o2 * alpha + sV[jb + 2u] * p;
        o3 = o3 * alpha + sV[jb + 3u] * p;
        o4 = o4 * alpha + sV[jb + 4u] * p;
        o5 = o5 * alpha + sV[jb + 5u] * p;
        o6 = o6 * alpha + sV[jb + 6u] * p;
        o7 = o7 * alpha + sV[jb + 7u] * p;
        m_i = m_new;
      }
    }
    workgroupBarrier();
  }

  if (q_valid) {
    let inv_l = 1.0 / max(l_i, 1e-12);
    let op = U.p4 + q_idx * D + h_off;
    st4_a(op + 0u,  o0 * inv_l); st4_a(op + 4u,  o1 * inv_l);
    st4_a(op + 8u,  o2 * inv_l); st4_a(op + 12u, o3 * inv_l);
    st4_a(op + 16u, o4 * inv_l); st4_a(op + 20u, o5 * inv_l);
    st4_a(op + 24u, o6 * inv_l); st4_a(op + 28u, o7 * inv_l);
  }
}
`;

// Shader 5: Zero-Transpose Fused GLU + DepthwiseConv1D on [L, D]
const WGSL_GLU_DWCONV = /* wgsl */ `
${WGSL_COMMON}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let L = U.p0;
  let D = U.p1;
  let K = U.p2;
  if (idx >= L * D) { return; }
  let l = idx / D;
  let d = idx % D;
  let pad = i32(K >> 1u);
  let stride_ab = 2u * D;
  let w_base = U.p5 + d * K;

  var acc = wf(U.p6 + d);
  for (var j = 0u; j < K; j++) {
    let sl = i32(l) + i32(j) - pad;
    if (sl >= 0 && sl < i32(L)) {
      let ab_ptr = U.p3 + u32(sl) * stride_ab + d;
      let a_val = A[ab_ptr];
      let b_val = A[ab_ptr + D];
      let g_val = a_val / (1.0 + exp(-b_val));
      acc += g_val * wf(w_base + j);
    }
  }
  A[U.p4 + idx] = acc;
}
`;

// Shader 6: v6 Utility Ops (SwiGLU, Macro Pack/Pool/Gather288, Phrase Concat/Pool/Gather272,
//           Euler step, 12-ch Finalize, CriticV6 144-dim acoustic input, Critic Mean-Pool)
const WGSL_UTIL_V6 = /* wgsl */ `
${WGSL_COMMON}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let op = U.p0;

  if (op == 0u) {
    // SwiGLU: in [M, 2*F] (p3) -> out [M, F] (p4), M = p1, F = p2
    let M = U.p1;
    let F = U.p2;
    if (idx >= M * F) { return; }
    let m = idx / F;
    let f = idx % F;
    let row = U.p3 + m * (2u * F);
    A[U.p4 + idx] = silu(A[row + f]) * A[row + F + f];
  } else if (op == 1u) {
    // Pack bar_ctx [M,256] (p2) + macro_plan [M,8] (p3) -> bar_macro [M,264] (p4)
    let M = U.p1;
    if (idx >= M * 264u) { return; }
    let m = idx / 264u;
    let c = idx % 264u;
    if (c < 256u) {
      A[U.p4 + idx] = A[U.p2 + m * 256u + c];
    } else {
      A[U.p4 + idx] = A[U.p3 + m * 8u + (c - 256u)];
    }
  } else if (op == 2u) {
    // Mean-pool bar_ctx [M,256] (p2) -> pooled [256] (p3)
    let M = U.p1;
    if (idx >= 256u) { return; }
    var acc = 0.0;
    for (var m = 0u; m < M; m++) {
      acc += A[U.p2 + m * 256u + idx];
    }
    A[U.p3 + idx] = acc / max(1.0, f32(M));
  } else if (op == 3u) {
    // 4-bar repeat-aware gather: [bar_ctx(b)(256), plan(b)(8), plan(b-1)(8), plan(b+1)(8), rep_delta(8)] -> [L, 288]
    // p1=L, p2=barMacroOff, p3=noteBidxOff, p4=outOff, p5=M, p6=barFirstOccOff
    let L = U.p1;
    let M = U.p5;
    if (idx >= L * 288u) { return; }
    let l = idx / 288u;
    let c = idx % 288u;
    let b = min(M - 1u, u32(max(0.0, A[U.p3 + l])));
    if (c < 264u) {
      A[U.p4 + idx] = A[U.p2 + b * 264u + c];
    } else if (c < 272u) {
      let bp = select(b - 1u, 0u, b == 0u);
      A[U.p4 + idx] = A[U.p2 + bp * 264u + 256u + (c - 264u)];
    } else if (c < 280u) {
      let bn = min(M - 1u, b + 1u);
      A[U.p4 + idx] = A[U.p2 + bn * 264u + 256u + (c - 272u)];
    } else {
      let fo_f = A[U.p6 + b];
      if (fo_f >= 0.0) {
        let fo = min(M - 1u, u32(fo_f));
        let k = c - 280u;
        A[U.p4 + idx] = A[U.p2 + b * 264u + 256u + k] - A[U.p2 + fo * 264u + 256u + k];
      } else {
        A[U.p4 + idx] = 0.0;
      }
    }
  } else if (op == 4u) {
    // Concat [h_note(L,128) (p2), h_macro(L,128) (p3)] -> out [L,256] (p4)
    let L = U.p1;
    if (idx >= L * 256u) { return; }
    let l = idx / 256u;
    let c = idx % 256u;
    if (c < 128u) {
      A[U.p4 + idx] = A[U.p2 + l * 128u + c];
    } else {
      A[U.p4 + idx] = A[U.p3 + l * 128u + (c - 128u)];
    }
  } else if (op == 5u) {
    // Phrase mean-pool: h_note [L,256] (p3), win_pid [L] (p4) -> phr_in [P,256] (p5), p1=P, p2=L
    let P = U.p1;
    let L = U.p2;
    if (idx >= P * 256u) { return; }
    let p = idx / 256u;
    let d = idx % 256u;
    var acc = 0.0;
    var cnt = 0.0;
    let pf = f32(p);
    for (var l = 0u; l < L; l++) {
      if (abs(A[U.p4 + l] - pf) < 0.5) {
        acc += A[U.p3 + l * 256u + d];
        cnt += 1.0;
      }
    }
    A[U.p5 + idx] = acc / max(1.0, cnt);
  } else if (op == 6u) {
    // Gather note_phrase [L,272] (p5) from p_ctx [P,256] (p2), p_plan [P,4] (p3), win_pid [L] (p4), p1=L, p6=P
    let L = U.p1;
    let P = U.p6;
    if (idx >= L * 272u) { return; }
    let l = idx / 272u;
    let c = idx % 272u;
    let p = min(P - 1u, u32(max(0.0, A[U.p4 + l])));
    if (c < 256u) {
      A[U.p5 + idx] = A[U.p2 + p * 256u + c];
    } else if (c < 260u) {
      A[U.p5 + idx] = A[U.p3 + p * 4u + (c - 256u)];
    } else if (c < 264u) {
      let pp = select(p - 1u, 0u, p == 0u);
      A[U.p5 + idx] = A[U.p3 + pp * 4u + (c - 260u)];
    } else if (c < 268u) {
      let pn = min(P - 1u, p + 1u);
      A[U.p5 + idx] = A[U.p3 + pn * 4u + (c - 264u)];
    } else {
      let pp = select(p - 1u, 0u, p == 0u);
      let k = c - 268u;
      A[U.p5 + idx] = A[U.p3 + p * 4u + k] - A[U.p3 + pp * 4u + k];
    }
  } else if (op == 7u) {
    // Euler step: A[p2 + idx] += A[p3 + idx] * U.f0
    if (idx >= U.p1) { return; }
    A[U.p2 + idx] = A[U.p2 + idx] + A[U.p3 + idx] * U.f0;
  } else if (op == 8u) {
    // Finalize 12-ch y_out [L,12] (p5) from mu_c (p2), mu_u (p3), xt (p4), useCfg=p6, prior_cfg=f0
    let L = U.p1;
    if (idx >= L * 12u) { return; }
    let c = idx % 12u;
    var mu_v = A[U.p2 + idx];
    if (U.p6 != 0u) {
      let mu_u = A[U.p3 + idx];
      mu_v = mu_u + U.f0 * (mu_v - mu_u);
    }
    var scales = array<f32, 12>(2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.2, 2.8, 2.4);
    var val = mu_v + A[U.p4 + idx] / scales[c];
    if (c == 5u || c == 6u || c == 10u) { val = clamp(val, 0.0, 1.0); }
    else if (c == 7u) { val = clamp(val, 0.0, 0.85); }
    else if (c == 8u) { val = clamp(val, 0.03, 1.0); }
    else if (c == 9u) { val = clamp(val, -3.0, 3.0); }
    else if (c == 11u) { val = clamp(val, -1.0, 1.0); }
    A[U.p5 + idx] = val;
  } else if (op == 9u) {
    // Build CriticV6 144-dim acoustic input [L, 144] (p4) from f112 (p2), y12 (p3), gattr (p5)
    // Exact 1:1 mirror of model_v6.py:build_critic_input_v6 with canonicalized ch5..ch10!
    let L = U.p1;
    if (idx >= L * 144u) { return; }
    let l = idx / 144u;
    let c = idx % 144u;
    let f_base = U.p2 + l * 112u;
    let y_base = U.p3 + l * 12u;
    var outv = 0.0;
    if (c < 112u) {
      outv = A[f_base + c];
    } else if (c < 124u) {
      let ch = c - 112u;
      if (ch == 5u) { outv = clamp(A[y_base + 5u], 0.0, 1.0); }
      else if (ch == 6u) { outv = 1.0 / (1.0 + exp(-((A[y_base + 6u] - 0.45) * 6.0))); }
      else if (ch == 7u || ch == 8u || ch == 10u) { outv = 0.0; }
      else { outv = A[y_base + ch]; }
    } else {
      let ex = c - 124u; // 0..19
      if (ex == 0u) { // dv
        outv = select(0.0, A[y_base + 0u] - A[y_base - 12u + 0u], l > 0u);
      } else if (ex == 1u) { // dv2
        let dv_cur = select(0.0, A[y_base + 0u] - A[y_base - 12u + 0u], l > 0u);
        let dv_prv = select(0.0, A[y_base - 12u + 0u] - A[y_base - 24u + 0u], l > 1u);
        outv = select(0.0, dv_cur - dv_prv, l > 0u);
      } else if (ex == 2u) { // dt
        outv = select(0.0, A[y_base + 1u] - A[y_base - 12u + 1u], l > 0u);
      } else if (ex == 3u) { // dt2
        let dt_cur = select(0.0, A[y_base + 1u] - A[y_base - 12u + 1u], l > 0u);
        let dt_prv = select(0.0, A[y_base - 12u + 1u] - A[y_base - 24u + 1u], l > 1u);
        outv = select(0.0, dt_cur - dt_prv, l > 0u);
      } else if (ex == 4u) { // dmr
        outv = select(0.0, A[y_base + 9u] - A[y_base - 12u + 9u], l > 0u);
      } else if (ex == 5u) { // dtn
        outv = select(0.0, A[y_base + 11u] - A[y_base - 12u + 11u], l > 0u);
      } else if (ex == 6u) { // phase4: tmp - avg4(pad=(2,1) replicate)
        let lm1 = i32(l) - 2;
        var s4 = 0.0;
        for (var k = 0; k < 4; k++) {
          let jj = u32(clamp(lm1 + k, 0, i32(L) - 1));
          s4 += A[U.p3 + jj * 12u + 1u];
        }
        outv = A[y_base + 1u] - 0.25 * s4;
      } else if (ex == 7u || ex == 8u || ex == 9u) { // mud1, mud2, mud_tr (trough=0 -> mud_tr=0)
        if (ex == 9u) {
          outv = 0.0;
        } else {
          let harm = A[f_base + 77u];
          let lift_s = 1.0 / (1.0 + exp(-((A[y_base + 6u] - 0.45) * 6.0)));
          if (ex == 7u) {
            let p1 = select(0.0, clamp(A[y_base - 12u + 5u], 0.0, 1.0), l > 0u);
            outv = harm * p1 * (1.0 - lift_s);
          } else {
            let p2 = select(0.0, clamp(A[y_base - 24u + 5u], 0.0, 1.0), l > 1u);
            let lp1 = select(0.0, 1.0 / (1.0 + exp(-((A[y_base - 12u + 6u] - 0.45) * 6.0))), l > 0u);
            outv = harm * p2 * (1.0 - lift_s) * (1.0 - lp1);
          }
        }
      } else if (ex == 10u || ex == 11u || ex == 12u || ex == 16u || ex == 19u) {
        // v_rel = vel - avg8(pad=(4,3) replicate)
        let lm4 = i32(l) - 4;
        var s8 = 0.0;
        for (var k = 0; k < 8; k++) {
          let jj = u32(clamp(lm4 + k, 0, i32(L) - 1));
          s8 += A[U.p3 + jj * 12u + 0u];
        }
        let v_rel = A[y_base + 0u] - 0.125 * s8;
        if (ex == 10u) { outv = A[f_base + 35u] * v_rel; }
        else if (ex == 11u) { outv = A[f_base + 106u] * v_rel; }
        else if (ex == 12u) { outv = A[f_base + 76u] * v_rel; }
        else if (ex == 16u) { outv = A[f_base + 101u] * v_rel; }
        else { outv = A[f_base + 98u] * v_rel; }
      } else if (ex == 13u) { // slur_art
        outv = max(A[f_base + 52u], A[f_base + 53u]) * A[y_base + 4u];
      } else if (ex == 14u) { // stac_art
        outv = A[f_base + 55u] * A[y_base + 4u];
      } else if (ex == 15u) { // arp_sig
        let same_c = select(0.0, select(0.0, 1.0, abs(A[U.p5 + l * 5u] - A[U.p5 + (l - 1u) * 5u]) < 0.5), l > 0u);
        let d_roll = select(0.0, A[y_base + 3u] - A[y_base - 12u + 3u], l > 0u);
        let arp_f = A[f_base + 68u];
        let sgn = select(select(0.0, -1.0, arp_f < 0.0), 1.0, arp_f > 0.0);
        outv = sgn * d_roll * same_c;
      } else if (ex == 17u) { // waltz_t
        outv = A[f_base + 101u] * A[y_base + 1u];
      } else { // ex == 18u: cad_br
        outv = A[f_base + 99u] * A[y_base + 1u];
      }
    }
    A[U.p4 + idx] = outv;
  } else if (op == 10u) {
    // Mean-pool Critic token logits [L] (p2) -> scalar at A[p3 + p4]
    if (idx > 0u) { return; }
    let L = U.p1;
    var acc = 0.0;
    for (var l = 0u; l < L; l++) {
      acc += A[U.p2 + l];
    }
    A[U.p3 + U.p4] = acc / max(1.0, f32(L));
  }
}
`;

// ============================================================================
// Tiny CPU Linear Helpers (for per-pass StyleFiLM & Flow AdaLN conditioning tables)
// ============================================================================

function cpuSilu(x: number): number {
  return x / (1.0 + Math.exp(-x));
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

// ============================================================================
// Activation Arena Layout (in f32 elements inside ONE ~30 MB GPUBuffer)
// ============================================================================

function alignF32(n: number): number {
  return (n + 63) & ~63;
}

const D_MACRO = OPUSLIN_V6_MACRO_DIM;   // 256
const D_PHRASE = OPUSLIN_V6_PHRASE_DIM; // 256
const D_MODEL = OPUSLIN_V6_ENC_DIM;     // 384
const D_CRITIC = 192;

const MACRO_FILM_STRIDE = alignF32(4 * 2 * D_MACRO);    // 2048
const PHRASE_FILM_STRIDE = alignF32(3 * 2 * D_PHRASE);  // 1536
const ENC_FILM_STRIDE = alignF32(12 * 2 * D_MODEL);     // 9216
const CRIT_FILM_STRIDE = alignF32(3 * 2 * D_CRITIC);    // 1152
const FLOW_COND_STRIDE = alignF32(4 * 9 * D_MODEL + 2 * D_MODEL); // 14592

const OFF_BAR_IN = 0;
const OFF_BAR_X = OFF_BAR_IN + alignF32(OPUSLIN_V6_MAX_BARS * OPUSLIN_V6_BAR_FEATURE_DIM);
const OFF_BAR_H = OFF_BAR_X + alignF32(OPUSLIN_V6_MAX_BARS * D_MACRO);
const OFF_BAR_T1 = OFF_BAR_H + alignF32(OPUSLIN_V6_MAX_BARS * D_MACRO);
const OFF_BAR_T2 = OFF_BAR_T1 + alignF32(OPUSLIN_V6_MAX_BARS * 4 * D_MACRO); // 1024*1024 for SwiGLU w12
const OFF_BAR_PLAN = OFF_BAR_T2 + alignF32(OPUSLIN_V6_MAX_BARS * 2 * D_MACRO);
const OFF_BAR_POOL = OFF_BAR_PLAN + alignF32(OPUSLIN_V6_MAX_BARS * OPUSLIN_V6_BAR_TARGET_DIM);
const OFF_BAR_FO = OFF_BAR_POOL + alignF32(D_MACRO);
const OFF_BAR_MACRO_S0 = OFF_BAR_FO + alignF32(OPUSLIN_V6_MAX_BARS);
const OFF_BAR_MACRO_SK = OFF_BAR_MACRO_S0 + alignF32(OPUSLIN_V6_MAX_BARS * OPUSLIN_V6_MACRO_RAW_DIM);

// Per-window inputs & structural buffers
const OFF_NOTE_IN = OFF_BAR_MACRO_SK + alignF32(OPUSLIN_V6_MAX_BARS * OPUSLIN_V6_MACRO_RAW_DIM);
const OFF_NOTE_BIDX = OFF_NOTE_IN + alignF32(WINDOW_LEN * OPUSLIN_V6_FEATURE_DIM);
const OFF_NOTE_WPID = OFF_NOTE_BIDX + alignF32(WINDOW_LEN);
const OFF_NOTE_MACRO = OFF_NOTE_WPID + alignF32(WINDOW_LEN);
const OFF_NOTE_PHRASE = OFF_NOTE_MACRO + alignF32(WINDOW_LEN * OPUSLIN_V6_MACRO_COND_DIM);
const OFF_ROPE_COS = OFF_NOTE_PHRASE + alignF32(WINDOW_LEN * OPUSLIN_V6_PHRASE_COND_DIM);
const OFF_ROPE_SIN = OFF_ROPE_COS + alignF32(WINDOW_LEN * 16);
const OFF_GRAPH_ATTR = OFF_ROPE_SIN + alignF32(WINDOW_LEN * 16);

// Phrase scratch
const OFF_PHR_X = OFF_GRAPH_ATTR + alignF32(WINDOW_LEN * 5);
const OFF_PHR_H = OFF_PHR_X + alignF32(OPUSLIN_V6_MAX_WIN_PHRASES * D_PHRASE);
const OFF_PHR_T1 = OFF_PHR_H + alignF32(OPUSLIN_V6_MAX_WIN_PHRASES * D_PHRASE);
const OFF_PHR_T2 = OFF_PHR_T1 + alignF32(OPUSLIN_V6_MAX_WIN_PHRASES * 4 * D_PHRASE);
const OFF_PHR_PLAN = OFF_PHR_T2 + alignF32(OPUSLIN_V6_MAX_WIN_PHRASES * 2 * D_PHRASE);

// Main 384-dim Encoder / Flow / Critic working arena
const OFF_X = OFF_PHR_PLAN + alignF32(OPUSLIN_V6_MAX_WIN_PHRASES * OPUSLIN_V6_PHRASE_TARGET_DIM);
const OFF_H = OFF_X + alignF32(WINDOW_LEN * D_MODEL);
const OFF_T1 = OFF_H + alignF32(WINDOW_LEN * D_MODEL);
// T1 holds up to 1536 cols (Flow SwiGLU w12: 384 -> 1536)
const OFF_T2 = OFF_T1 + alignF32(WINDOW_LEN * 1536);
// T2 holds up to 768 cols (Flow SwiGLU act / conv pw1)
const OFF_ENC_CTX = OFF_T2 + alignF32(WINDOW_LEN * 768);
const OFF_FLOW_CTX = OFF_ENC_CTX + alignF32(WINDOW_LEN * D_MODEL);
const OFF_MU_S0 = OFF_FLOW_CTX + alignF32(WINDOW_LEN * D_MODEL);
const OFF_MU_SK = OFF_MU_S0 + alignF32(WINDOW_LEN * OPUSLIN_V6_TARGET_DIM);
const OFF_V = OFF_MU_SK + alignF32(WINDOW_LEN * OPUSLIN_V6_TARGET_DIM);

// Precomputed StyleFiLM & Flow AdaLN conditioning tables
const OFF_FILM_M_S0 = OFF_V + alignF32(WINDOW_LEN * OPUSLIN_V6_TARGET_DIM);
const OFF_FILM_M_SK = OFF_FILM_M_S0 + MACRO_FILM_STRIDE;
const OFF_FILM_P_S0 = OFF_FILM_M_SK + MACRO_FILM_STRIDE;
const OFF_FILM_P_SK = OFF_FILM_P_S0 + PHRASE_FILM_STRIDE;
const OFF_FILM_E_S0 = OFF_FILM_P_SK + PHRASE_FILM_STRIDE;
const OFF_FILM_E_SK = OFF_FILM_E_S0 + ENC_FILM_STRIDE;
const OFF_FILM_CRIT = OFF_FILM_E_SK + ENC_FILM_STRIDE;
const OFF_FLOW_COND = OFF_FILM_CRIT + CRIT_FILM_STRIDE; // 4 steps

// Best-of-K trajectories + Critic workspace
const CAND_STRIDE = alignF32(WINDOW_LEN * OPUSLIN_V6_TARGET_DIM);
const OFF_CAND_XT = OFF_FLOW_COND + 4 * FLOW_COND_STRIDE;
const OFF_CAND_Y = OFF_CAND_XT + MAX_BEST_OF * CAND_STRIDE;
const OFF_CRIT_IN = OFF_CAND_Y + MAX_BEST_OF * CAND_STRIDE;
const OFF_CRIT_TOK = OFF_CRIT_IN + alignF32(WINDOW_LEN * OPUSLIN_V6_CRITIC_IN_DIM);
const OFF_CRIT_SCORES = OFF_CRIT_TOK + alignF32(WINDOW_LEN);
const ACT_TOTAL_F32 = OFF_CRIT_SCORES + alignF32(16);

interface CachedWindowGpuV6 {
  muUncond: Float32Array | null;
  muStyled: Float32Array | null;
  flowCtxUncond: Float32Array | null;
  flowCtxStyled: Float32Array | null;
}

interface ScoreWebGpuCacheV6 {
  key: string;
  extracted: ReturnType<typeof extractOpuslinV6Features>;
  noteBarIdxF32: Float32Array;
  windows: Array<[number, number]>;
  barMacroS0Ready: boolean;
  styledKey: string;
  barMacroSkReady: boolean;
  styledTempoBias: number;
  winCache: CachedWindowGpuV6[];
}

export class RubatoWebGpuEngineV6 {
  private device: GPUDevice;
  private cfg: Orv6Header['config'];
  private tensors: Record<string, TensorDesc>;
  private weightsBuf: GPUBuffer;
  private actBuf: GPUBuffer;
  private uniBuf: GPUBuffer;
  private readBuf: GPUBuffer;
  private bindGroup: GPUBindGroup;

  private pW8: GPUComputePipeline;
  private pF32: GPUComputePipeline;
  private pLN: GPUComputePipeline;
  private pAttn: GPUComputePipeline;
  private pDw: GPUComputePipeline;
  private pUtil: GPUComputePipeline;

  private uniCpu = new Uint32Array((MAX_DISPATCH_SLOTS * UNIFORM_STRIDE) / 4);
  private uniCpuF32 = new Float32Array(this.uniCpu.buffer);
  private uniSlot = 0;

  // Tiny CPU weights for style/time/cfg FiLM & AdaLN conditioning tables
  private styleProtos: Float32Array;
  private mS0: CpuLinearF32;
  private mS1: CpuLinearF32;
  private mFilms: CpuLinearF32[];
  private mTb0: CpuLinearF32;
  private mTb1: CpuLinearF32;
  private pS0: CpuLinearF32;
  private pS1: CpuLinearF32;
  private pFilms: CpuLinearF32[];
  private eS0: CpuLinearF32;
  private eS1: CpuLinearF32;
  private eFilms: CpuLinearF32[];
  private fTfreqs: Float32Array;
  private fTemlp0: CpuLinearF32;
  private fTemlp1: CpuLinearF32;
  private fTmlp0: CpuLinearF32;
  private fTmlp1: CpuLinearF32;
  private fSmlp0: CpuLinearF32;
  private fSmlp1: CpuLinearF32;
  private fCmlp0: CpuLinearF32;
  private fCmlp1: CpuLinearF32;
  private fBada: CpuLinearW8[];
  private fFada: CpuLinearW8;
  private cCond: Float32Array | null;
  private cFilms: CpuLinearF32[];

  private condScratch = new Float32Array(FLOW_COND_STRIDE);
  private scoreCache: ScoreWebGpuCacheV6 | null = null;
  private disposed = false;

  private constructor(
    device: GPUDevice,
    header: Orv6Header,
    blob: Uint8Array,
    dataOffset: number,
    useF16: boolean,
  ) {
    this.device = device;
    this.cfg = header.config;
    this.tensors = header.tensors;

    const rawWeights = blob.subarray(dataOffset);
    const alignedWBytes = (rawWeights.byteLength + 15) & ~15;
    this.weightsBuf = device.createBuffer({
      size: alignedWBytes,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    if (alignedWBytes === rawWeights.byteLength) {
      device.queue.writeBuffer(this.weightsBuf, 0, rawWeights.buffer, rawWeights.byteOffset, rawWeights.byteLength);
    } else {
      const padded = new Uint8Array(alignedWBytes);
      padded.set(rawWeights);
      device.queue.writeBuffer(this.weightsBuf, 0, padded);
    }

    this.actBuf = device.createBuffer({
      size: ACT_TOTAL_F32 * 4,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
    });

    this.uniBuf = device.createBuffer({
      size: MAX_DISPATCH_SLOTS * UNIFORM_STRIDE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    // Sized to read back up to 4 candidates + critic scores + both mu + flowCtx in ONE copy (~2.0 MB max)
    const maxReadBytes = Math.max(
      (MAX_BEST_OF * CAND_STRIDE + 16 + 2 * WINDOW_LEN * OPUSLIN_V6_TARGET_DIM + WINDOW_LEN * D_MODEL) * 4,
      OPUSLIN_V6_MAX_BARS * OPUSLIN_V6_MACRO_RAW_DIM * 4,
    );
    this.readBuf = device.createBuffer({
      size: maxReadBytes,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });

    const bgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform', hasDynamicOffset: true } },
      ],
    });
    const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
    const makePipe = (code: string) =>
      device.createComputePipeline({
        layout,
        compute: { module: device.createShaderModule({ code }), entryPoint: 'main' },
      });

    this.pW8 = makePipe(buildWgslW8Linear(useF16));
    this.pF32 = makePipe(WGSL_F32_LINEAR);
    this.pLN = makePipe(WGSL_LAYERNORM_MOD);
    this.pAttn = makePipe(WGSL_ROPE_GRAPH_FLASH_ATTN);
    this.pDw = makePipe(WGSL_GLU_DWCONV);
    this.pUtil = makePipe(WGSL_UTIL_V6);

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
        rawWeights.buffer.slice(rawWeights.byteOffset + t.off, rawWeights.byteOffset + t.off + t.len),
      );
    };
    const viewLinF32 = (prefix: string): CpuLinearF32 => {
      const tw = this.tensors[`${prefix}.w`];
      return { w: viewF32(`${prefix}.w`), b: viewF32(`${prefix}.b`), n: tw.shape[0], k: tw.shape[1] };
    };
    const viewLinW8 = (prefix: string): CpuLinearW8 => {
      const tw = this.tensors[`${prefix}.w`];
      const wBytes = rawWeights.buffer.slice(rawWeights.byteOffset + tw.off, rawWeights.byteOffset + tw.off + tw.len);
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
    this.mFilms = Array.from({ length: this.cfg.macro_layers }, (_, i) => viewLinF32(`m.b${i}.film`));
    this.mTb0 = viewLinF32('m.tb0');
    this.mTb1 = viewLinF32('m.tb1');

    this.pS0 = viewLinF32('p.s0');
    this.pS1 = viewLinF32('p.s1');
    this.pFilms = Array.from({ length: this.cfg.phrase_layers }, (_, i) => viewLinF32(`p.b${i}.film`));

    this.eS0 = viewLinF32('e.s0');
    this.eS1 = viewLinF32('e.s1');
    this.eFilms = Array.from({ length: this.cfg.enc_layers }, (_, i) => viewLinF32(`e.b${i}.film`));

    this.fTfreqs = viewF32('f.tfreqs');
    this.fTemlp0 = viewLinF32('f.temlp0');
    this.fTemlp1 = viewLinF32('f.temlp1');
    this.fTmlp0 = viewLinF32('f.tmlp0');
    this.fTmlp1 = viewLinF32('f.tmlp1');
    this.fSmlp0 = viewLinF32('f.smlp0');
    this.fSmlp1 = viewLinF32('f.smlp1');
    this.fCmlp0 = viewLinF32('f.cmlp0');
    this.fCmlp1 = viewLinF32('f.cmlp1');
    this.fBada = Array.from({ length: this.cfg.flow_layers }, (_, i) => viewLinW8(`f.b${i}.ada`));
    this.fFada = viewLinW8('f.fada');

    if (this.cfg.has_critic) {
      this.cCond = viewF32('c.cond');
      this.cFilms = Array.from({ length: this.cfg.critic_layers }, (_, i) => viewLinF32(`c.b${i}.film`));
      // Upload Critic's constant FiLM table ONCE forever!
      const cFilmBuf = new Float32Array(this.cfg.critic_layers * 2 * D_CRITIC);
      for (let i = 0; i < this.cfg.critic_layers; i++) {
        cpuMatvecF32(this.cFilms[i], this.cCond, cFilmBuf.subarray(i * 2 * D_CRITIC, (i + 1) * 2 * D_CRITIC), false);
      }
      device.queue.writeBuffer(this.actBuf, OFF_FILM_CRIT * 4, cFilmBuf);
    } else {
      this.cCond = null;
      this.cFilms = [];
    }

    // Upload unconditional (z = 0) StyleFiLM tables ONCE forever!
    this.uploadStyleFilms(new Float32Array(OPUSLIN_V6_STYLE_DIM), OFF_FILM_M_S0, OFF_FILM_P_S0, OFF_FILM_E_S0);
  }

  static async create(blob: Uint8Array, onDeviceLost?: () => void): Promise<RubatoWebGpuEngineV6> {
    if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
      throw new Error('WebGPU unavailable');
    }
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) throw new Error('No WebGPU adapter available');
    const useF16 = adapter.features.has('shader-f16');
    const device = await adapter.requestDevice({
      requiredFeatures: useF16 ? ['shader-f16'] : [],
    });
    if (onDeviceLost) void device.lost.then(() => onDeviceLost());

    const dv = new DataView(blob.buffer, blob.byteOffset, 16);
    const magic = dv.getUint32(0, true);
    if (magic !== MAGIC_ORV6) throw new Error('Invalid ORV6 weight header');
    const headerLen = dv.getUint32(8, true);
    const dataOffset = dv.getUint32(12, true);
    const headerJson = new TextDecoder().decode(blob.subarray(16, 16 + headerLen));
    const header = JSON.parse(headerJson) as Orv6Header;

    return new RubatoWebGpuEngineV6(device, header, blob, dataOffset, useF16);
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
    if (customZ && customZ.length === OPUSLIN_V6_STYLE_DIM) return customZ;
    const sid = Math.max(0, Math.min(OPUSLIN_V6_NUM_STYLES - 1, Math.round(styleId)));
    return this.styleProtos.subarray(sid * OPUSLIN_V6_STYLE_DIM, (sid + 1) * OPUSLIN_V6_STYLE_DIM);
  }

  private computeStyleCond(s0: CpuLinearF32, s1: CpuLinearF32, z: Float32Array): Float32Array {
    const h = new Float32Array(s0.n);
    const out = new Float32Array(s1.n);
    cpuMatvecF32(s0, z, h, true);
    cpuMatvecF32(s1, h, out, false);
    return out;
  }

  private uploadStyleFilms(z: Float32Array, mOff: number, pOff: number, eOff: number): Float32Array {
    const mCond = this.computeStyleCond(this.mS0, this.mS1, z);
    const mBuf = new Float32Array(this.cfg.macro_layers * 2 * D_MACRO);
    for (let i = 0; i < this.cfg.macro_layers; i++) {
      cpuMatvecF32(this.mFilms[i], mCond, mBuf.subarray(i * 2 * D_MACRO, (i + 1) * 2 * D_MACRO), false);
    }
    this.device.queue.writeBuffer(this.actBuf, mOff * 4, mBuf);

    const pCond = this.computeStyleCond(this.pS0, this.pS1, z);
    const pBuf = new Float32Array(this.cfg.phrase_layers * 2 * D_PHRASE);
    for (let i = 0; i < this.cfg.phrase_layers; i++) {
      cpuMatvecF32(this.pFilms[i], pCond, pBuf.subarray(i * 2 * D_PHRASE, (i + 1) * 2 * D_PHRASE), false);
    }
    this.device.queue.writeBuffer(this.actBuf, pOff * 4, pBuf);

    const eCond = this.computeStyleCond(this.eS0, this.eS1, z);
    const eBuf = new Float32Array(this.cfg.enc_layers * 2 * D_MODEL);
    for (let i = 0; i < this.cfg.enc_layers; i++) {
      cpuMatvecF32(this.eFilms[i], eCond, eBuf.subarray(i * 2 * D_MODEL, (i + 1) * 2 * D_MODEL), false);
    }
    this.device.queue.writeBuffer(this.actBuf, eOff * 4, eBuf);
    return mCond;
  }

  private u32Off(name: string): number {
    return this.tensors[name].off >>> 2;
  }

  private pushUniform(
    p0: number, p1: number, p2: number, p3: number,
    p4 = 0, p5 = 0, p6 = 0, p7 = 0,
    p8 = 0, p9 = 0, p10 = 0, p11 = 0,
    f0 = 0, f1 = 0, f2 = 0, f3 = 0,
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
    prefix: string, M: number, xOff: number, outOff: number, mode = 0, auxOff = 0,
  ) {
    const tw = this.tensors[`${prefix}.w`];
    const N = tw.shape[0];
    const Kpad = tw.k_pad ?? tw.shape[1];
    const uOff = this.pushUniform(
      M, N, Kpad, mode,
      xOff, outOff, this.u32Off(`${prefix}.w`), this.u32Off(`${prefix}.s`),
      this.u32Off(`${prefix}.b`), auxOff,
    );
    pass.setPipeline(this.pW8);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(N / 64), Math.ceil(M / 64), 1);
  }

  private dispF32(
    pass: GPUComputePassEncoder,
    prefix: string, M: number, xOff: number, outOff: number, mode = 0, auxOff = 0,
  ) {
    const tw = this.tensors[`${prefix}.w`];
    const N = tw.shape[0];
    const K = tw.shape[1];
    const uOff = this.pushUniform(
      M, N, K, mode,
      xOff, outOff, this.u32Off(`${prefix}.w`), this.u32Off(`${prefix}.b`), auxOff,
    );
    pass.setPipeline(this.pF32);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil((M * N) / 64), 1, 1);
  }

  private dispLN(
    pass: GPUComputePassEncoder,
    M: number, D: number, mode: number, inOff: number, outOff: number,
    lnPrefix: string | null, modOff = 0,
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
    L: number, D: number, heads: number, qkvOff: number, outOff: number,
    cosOff: number, sinOff: number, ropeInAct: boolean, ebiasPrefix: string | null = null,
  ) {
    const useGraph = ebiasPrefix ? 1 : 0;
    const ebOff = ebiasPrefix ? this.u32Off(ebiasPrefix) : 0;
    const uOff = this.pushUniform(
      L, D, heads, qkvOff, outOff, cosOff, sinOff, ropeInAct ? 1 : 0, useGraph, ebOff, OFF_GRAPH_ATTR,
    );
    pass.setPipeline(this.pAttn);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(L / 64), heads, 1);
  }

  private dispDw(pass: GPUComputePassEncoder, prefix: string, L: number, D: number, K: number, abOff: number, outOff: number) {
    const uOff = this.pushUniform(L, D, K, abOff, outOff, this.u32Off(`${prefix}.w`), this.u32Off(`${prefix}.b`));
    pass.setPipeline(this.pDw);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil((L * D) / 64), 1, 1);
  }

  private dispUtil(
    pass: GPUComputePassEncoder, count: number,
    p0: number, p1: number, p2 = 0, p3 = 0, p4 = 0, p5 = 0, p6 = 0, f0 = 0,
  ) {
    const uOff = this.pushUniform(p0, p1, p2, p3, p4, p5, p6, 0, 0, 0, 0, 0, f0);
    pass.setPipeline(this.pUtil);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(count / 64), 1, 1);
  }

  private encodeSwiGluFfn(
    pass: GPUComputePassEncoder,
    prefix: string, M: number, xOff: number, hOff: number, t1Off: number, t2Off: number,
    outMode = 3, gateOff = 0,
  ) {
    const fDim = this.tensors[`${prefix}.ff12.w`].shape[0] >> 1;
    this.dispW8(pass, `${prefix}.ff12`, M, hOff, t1Off, 0);
    this.dispUtil(pass, M * fDim, 0, M, fDim, t1Off, t2Off);
    this.dispW8(pass, `${prefix}.ff3`, M, t2Off, xOff, outMode, gateOff);
  }

  private encodeMacroPass(pass: GPUComputePassEncoder, M: number, filmBaseOff: number, outBarMacroOff: number) {
    const D = D_MACRO;
    const H = this.cfg.macro_heads;
    const kernels = this.cfg.macro_kernels;
    const cosOff = this.u32Off('rope.bar_cos');
    const sinOff = this.u32Off('rope.bar_sin');

    this.dispW8(pass, 'm.in0', M, OFF_BAR_IN, OFF_BAR_H, 0);
    this.dispLN(pass, M, D, 1, OFF_BAR_H, OFF_BAR_T1, 'm.in_ln');
    this.dispW8(pass, 'm.in1', M, OFF_BAR_T1, OFF_BAR_X, 0);

    for (let i = 0; i < this.cfg.macro_layers; i++) {
      const p = `m.b${i}`;
      this.dispLN(pass, M, D, 4, OFF_BAR_X, OFF_BAR_H, `${p}.ln1`, filmBaseOff + i * 2 * D);
      this.dispW8(pass, `${p}.qkv`, M, OFF_BAR_H, OFF_BAR_T1, 0);
      this.dispAttn(pass, M, D, H, OFF_BAR_T1, OFF_BAR_T2, cosOff, sinOff, false);
      this.dispW8(pass, `${p}.out`, M, OFF_BAR_T2, OFF_BAR_X, 3);

      this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, `${p}.ln2`);
      this.dispW8(pass, `${p}.pw1`, M, OFF_BAR_H, OFF_BAR_T1, 0);
      this.dispDw(pass, `${p}.dw`, M, D, kernels[i], OFF_BAR_T1, OFF_BAR_T2);
      this.dispLN(pass, M, D, 1, OFF_BAR_T2, OFF_BAR_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, M, OFF_BAR_H, OFF_BAR_X, 3);

      this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, `${p}.ln3`);
      this.encodeSwiGluFfn(pass, p, M, OFF_BAR_X, OFF_BAR_H, OFF_BAR_T1, OFF_BAR_T2, 3);
    }

    this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, 'm.fln');
    this.dispW8(pass, 'm.h0', M, OFF_BAR_H, OFF_BAR_T1, 1);
    this.dispF32(pass, 'm.h1', M, OFF_BAR_T1, OFF_BAR_PLAN, 1);
    this.dispUtil(pass, M * OPUSLIN_V6_MACRO_RAW_DIM, 1, M, OFF_BAR_H, OFF_BAR_PLAN, outBarMacroOff);
    this.dispUtil(pass, D, 2, M, OFF_BAR_H, OFF_BAR_POOL);
  }

  private encodePhraseAndEncoderPass(
    pass: GPUComputePassEncoder,
    L: number,
    M: number,
    P: number,
    barMacroOff: number,
    pFilmBaseOff: number,
    eFilmBaseOff: number,
    outMuOff: number,
    computeFlowCtx: boolean,
  ) {
    // 1. Gather repeat-aware 288-dim note_macro directly on GPU
    this.dispUtil(pass, L * OPUSLIN_V6_MACRO_COND_DIM, 3, L, barMacroOff, OFF_NOTE_BIDX, OFF_NOTE_MACRO, M, OFF_BAR_FO);

    // 2. Level-2 PhraseArchitectV6 (`d=256, 3L SwiGLU Transformer, use_conv=False`)
    this.dispW8(pass, 'p.nproj', L, OFF_NOTE_IN, OFF_T1, 0);
    this.dispW8(pass, 'p.mproj', L, OFF_NOTE_MACRO, OFF_T2, 0);
    this.dispUtil(pass, L * D_PHRASE, 4, L, OFF_T1, OFF_T2, OFF_X);
    this.dispLN(pass, L, D_PHRASE, 1, OFF_X, OFF_H, 'p.in_ln');
    this.dispUtil(pass, P * D_PHRASE, 5, P, L, OFF_H, OFF_NOTE_WPID, OFF_PHR_X);

    const pCosOff = this.u32Off('rope.phr_cos');
    const pSinOff = this.u32Off('rope.phr_sin');
    for (let i = 0; i < this.cfg.phrase_layers; i++) {
      const p = `p.b${i}`;
      this.dispLN(pass, P, D_PHRASE, 4, OFF_PHR_X, OFF_PHR_H, `${p}.ln1`, pFilmBaseOff + i * 2 * D_PHRASE);
      this.dispW8(pass, `${p}.qkv`, P, OFF_PHR_H, OFF_PHR_T1, 0);
      this.dispAttn(pass, P, D_PHRASE, this.cfg.phrase_heads, OFF_PHR_T1, OFF_PHR_T2, pCosOff, pSinOff, false);
      this.dispW8(pass, `${p}.out`, P, OFF_PHR_T2, OFF_PHR_X, 3);

      this.dispLN(pass, P, D_PHRASE, 0, OFF_PHR_X, OFF_PHR_H, `${p}.ln3`);
      this.encodeSwiGluFfn(pass, p, P, OFF_PHR_X, OFF_PHR_H, OFF_PHR_T1, OFF_PHR_T2, 3);
    }

    this.dispLN(pass, P, D_PHRASE, 0, OFF_PHR_X, OFF_PHR_H, 'p.fln');
    this.dispW8(pass, 'p.h0', P, OFF_PHR_H, OFF_PHR_T1, 1);
    this.dispF32(pass, 'p.h1', P, OFF_PHR_T1, OFF_PHR_PLAN, 4);
    this.dispUtil(pass, L * OPUSLIN_V6_PHRASE_COND_DIM, 6, L, OFF_PHR_H, OFF_PHR_PLAN, OFF_NOTE_WPID, OFF_NOTE_PHRASE, P);

    // 3. Level-3 12-Layer 2D-RoPE Musical-Graph ScoreEncoderV6 (`d=384, 12 heads`)
    const D = D_MODEL;
    const H = this.cfg.enc_heads;
    const kernels = this.cfg.enc_kernels;

    this.dispW8(pass, 'e.in0', L, OFF_NOTE_IN, OFF_H, 0);
    this.dispLN(pass, L, D, 1, OFF_H, OFF_T1, 'e.in_ln');
    this.dispW8(pass, 'e.in1', L, OFF_T1, OFF_X, 0);
    this.dispW8(pass, 'e.min', L, OFF_NOTE_MACRO, OFF_X, 3);
    this.dispW8(pass, 'e.pin', L, OFF_NOTE_PHRASE, OFF_X, 3);

    for (let i = 0; i < this.cfg.enc_layers; i++) {
      if (i === 4) {
        this.dispW8(pass, 'e.mm1', L, OFF_NOTE_MACRO, OFF_X, 3);
        this.dispW8(pass, 'e.pm1', L, OFF_NOTE_PHRASE, OFF_X, 3);
      } else if (i === 8) {
        this.dispW8(pass, 'e.mm2', L, OFF_NOTE_MACRO, OFF_X, 3);
      }
      const p = `e.b${i}`;
      this.dispLN(pass, L, D, 4, OFF_X, OFF_H, `${p}.ln1`, eFilmBaseOff + i * 2 * D);
      this.dispW8(pass, `${p}.qkv`, L, OFF_H, OFF_T1, 0);
      this.dispAttn(pass, L, D, H, OFF_T1, OFF_T2, OFF_ROPE_COS, OFF_ROPE_SIN, true, `${p}.ebias`);
      this.dispW8(pass, `${p}.out`, L, OFF_T2, OFF_X, 3);

      this.dispLN(pass, L, D, 0, OFF_X, OFF_H, `${p}.ln2`);
      this.dispW8(pass, `${p}.pw1`, L, OFF_H, OFF_T1, 0);
      this.dispDw(pass, `${p}.dw`, L, D, kernels[i], OFF_T1, OFF_T2);
      this.dispLN(pass, L, D, 1, OFF_T2, OFF_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, L, OFF_H, OFF_X, 3);

      this.dispLN(pass, L, D, 0, OFF_X, OFF_H, `${p}.ln3`);
      this.encodeSwiGluFfn(pass, p, L, OFF_X, OFF_H, OFF_T1, OFF_T2, 3);
    }

    this.dispW8(pass, 'e.mout', L, OFF_NOTE_MACRO, OFF_X, 3);
    this.dispW8(pass, 'e.pout', L, OFF_NOTE_PHRASE, OFF_X, 3);
    this.dispLN(pass, L, D, 0, OFF_X, OFF_ENC_CTX, 'e.fln');
    this.dispW8(pass, 'e.p0', L, OFF_ENC_CTX, OFF_T1, 1);
    this.dispF32(pass, 'e.p1', L, OFF_T1, outMuOff, 2);

    if (computeFlowCtx) {
      this.dispW8(pass, 'f.cproj', L, OFF_ENC_CTX, OFF_FLOW_CTX, 0);
    }
  }

  private computeFlowCondCpu(tVal: number, zStyle: Float32Array, cfgScale: number): Float32Array {
    const D = D_MODEL;
    const condDim = this.fTmlp1.n; // 128
    const sinIn = new Float32Array(64);
    const twoPi = 2.0 * Math.PI;
    for (let i = 0; i < 32; i++) {
      const a = tVal * this.fTfreqs[i] * twoPi;
      sinIn[i] = Math.sin(a);
      sinIn[32 + i] = Math.cos(a);
    }
    const teHid = new Float32Array(64);
    const teOut = new Float32Array(64);
    cpuMatvecF32(this.fTemlp0, sinIn, teHid, true);
    cpuMatvecF32(this.fTemlp1, teHid, teOut, false);
    const tHid = new Float32Array(condDim);
    const tEmb = new Float32Array(condDim);
    cpuMatvecF32(this.fTmlp0, teOut, tHid, true);
    cpuMatvecF32(this.fTmlp1, tHid, tEmb, false);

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
      condSilu[i] = cpuSilu(tEmb[i] + sEmb[i] + cfgEmb[i]);
    }

    const blkStride = 9 * D;
    for (let b = 0; b < this.cfg.flow_layers; b++) {
      cpuMatvecW8(this.fBada[b], condSilu, this.condScratch.subarray(b * blkStride, (b + 1) * blkStride));
    }
    const fOff = this.cfg.flow_layers * blkStride;
    cpuMatvecW8(this.fFada, condSilu, this.condScratch.subarray(fOff, fOff + 2 * D));
    return this.condScratch.subarray(0, fOff + 2 * D);
  }

  private encodeFlowStepPass(pass: GPUComputePassEncoder, L: number, dt: number, condOff: number, xtOff: number) {
    const D = D_MODEL;
    const H = this.cfg.flow_heads;
    const kernels = this.cfg.flow_kernels;
    const blkStride = 9 * D;

    this.dispF32(pass, 'f.xproj', L, xtOff, OFF_X, 3, OFF_FLOW_CTX);

    for (let i = 0; i < this.cfg.flow_layers; i++) {
      const p = `f.b${i}`;
      const cBase = condOff + i * blkStride;
      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 0);
      this.dispW8(pass, `${p}.qkv`, L, OFF_H, OFF_T1, 0);
      this.dispAttn(pass, L, D, H, OFF_T1, OFF_T2, OFF_ROPE_COS, OFF_ROPE_SIN, true, `${p}.ebias`);
      this.dispW8(pass, `${p}.out`, L, OFF_T2, OFF_X, 4, cBase + 2 * D);

      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 3 * D);
      this.dispW8(pass, `${p}.pw1`, L, OFF_H, OFF_T1, 0);
      this.dispDw(pass, `${p}.dw`, L, D, kernels[i], OFF_T1, OFF_T2);
      this.dispLN(pass, L, D, 1, OFF_T2, OFF_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, L, OFF_H, OFF_X, 4, cBase + 5 * D);

      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 6 * D);
      this.encodeSwiGluFfn(pass, p, L, OFF_X, OFF_H, OFF_T1, OFF_T2, 4, cBase + 8 * D);
    }

    const fAdaOff = condOff + this.cfg.flow_layers * blkStride;
    this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, fAdaOff);
    this.dispF32(pass, 'f.out', L, OFF_H, OFF_V, 0);
    if (dt > 0) {
      this.dispUtil(pass, L * OPUSLIN_V6_TARGET_DIM, 7, L * OPUSLIN_V6_TARGET_DIM, xtOff, OFF_V, 0, 0, 0, dt);
    }
  }

  private encodeCriticPass(pass: GPUComputePassEncoder, L: number, yOff: number, scoreSlot: number) {
    const D = D_CRITIC; // 192
    const H = 6;
    const kernels = this.cfg.critic_kernels;

    this.dispUtil(pass, L * OPUSLIN_V6_CRITIC_IN_DIM, 9, L, OFF_NOTE_IN, yOff, OFF_CRIT_IN, OFF_GRAPH_ATTR);

    this.dispW8(pass, 'c.in0', L, OFF_CRIT_IN, OFF_H, 0);
    this.dispLN(pass, L, D, 1, OFF_H, OFF_T1, 'c.in_ln');
    this.dispW8(pass, 'c.in1', L, OFF_T1, OFF_X, 0);

    for (let i = 0; i < this.cfg.critic_layers; i++) {
      const p = `c.b${i}`;
      this.dispLN(pass, L, D, 4, OFF_X, OFF_H, `${p}.ln1`, OFF_FILM_CRIT + i * 2 * D);
      this.dispW8(pass, `${p}.qkv`, L, OFF_H, OFF_T1, 0);
      this.dispAttn(pass, L, D, H, OFF_T1, OFF_T2, OFF_ROPE_COS, OFF_ROPE_SIN, true);
      this.dispW8(pass, `${p}.out`, L, OFF_T2, OFF_X, 3);

      this.dispLN(pass, L, D, 0, OFF_X, OFF_H, `${p}.ln2`);
      this.dispW8(pass, `${p}.pw1`, L, OFF_H, OFF_T1, 0);
      this.dispDw(pass, `${p}.dw`, L, D, kernels[i], OFF_T1, OFF_T2);
      this.dispLN(pass, L, D, 1, OFF_T2, OFF_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, L, OFF_H, OFF_X, 3);

      this.dispLN(pass, L, D, 0, OFF_X, OFF_H, `${p}.ln3`);
      this.encodeSwiGluFfn(pass, p, L, OFF_X, OFF_H, OFF_T1, OFF_T2, 3);
    }

    this.dispLN(pass, L, D, 0, OFF_X, OFF_H, 'c.fln');
    this.dispW8(pass, 'c.h0', L, OFF_H, OFF_T1, 1);
    this.dispF32(pass, 'c.h1', L, OFF_T1, OFF_CRIT_TOK, 0);
    this.dispUtil(pass, 1, 10, L, OFF_CRIT_TOK, OFF_CRIT_SCORES, scoreSlot);
  }

  private async readActSlice(f32Offset: number, count: number): Promise<Float32Array> {
    const byteLen = count * 4;
    const enc = this.device.createCommandEncoder();
    enc.copyBufferToBuffer(this.actBuf, f32Offset * 4, this.readBuf, 0, byteLen);
    this.device.queue.submit([enc.finish()]);
    await this.readBuf.mapAsync(GPUMapMode.READ, 0, byteLen);
    const out = new Float32Array(this.readBuf.getMappedRange(0, byteLen)).slice();
    this.readBuf.unmap();
    return out;
  }

  private computeGlobalTempoBias(pooledBarCtx: Float32Array, mStyleCond: Float32Array, isStyled: boolean): number {
    if (!isStyled) return 0.0;
    const tbIn = new Float32Array(D_MACRO + mStyleCond.length);
    tbIn.set(pooledBarCtx, 0);
    tbIn.set(mStyleCond, D_MACRO);
    const hid = new Float32Array(this.mTb0.n);
    const out = new Float32Array(1);
    cpuMatvecF32(this.mTb0, tbIn, hid, true);
    cpuMatvecF32(this.mTb1, hid, out, false);
    return 0.16 * Math.tanh(out[0]);
  }

  private getOrBuildScoreCache(score: ModelScore, styledKey: string): ScoreWebGpuCacheV6 {
    const n = score.notes.length;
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
    const key = `v6|${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;

    if (this.scoreCache && this.scoreCache.key === key) {
      if (styledKey && this.scoreCache.styledKey !== styledKey) {
        this.scoreCache.styledKey = styledKey;
        this.scoreCache.barMacroSkReady = false;
        this.scoreCache.styledTempoBias = 0;
        for (const w of this.scoreCache.winCache) {
          w.muStyled = null;
          w.flowCtxStyled = null;
        }
      }
      return this.scoreCache;
    }

    const extracted = extractOpuslinV6Features(score);
    const { barFeatures, noteBarIdx, barFirstOcc, nBars } = extracted;
    const noteBarIdxF32 = new Float32Array(n);
    for (let i = 0; i < n; i++) noteBarIdxF32[i] = noteBarIdx[i];
    const barFoF32 = new Float32Array(nBars);
    for (let m = 0; m < nBars; m++) barFoF32[m] = barFirstOcc[m];

    const windows: Array<[number, number]> = [];
    if (n <= WINDOW_LEN) {
      windows.push([0, n]);
    } else {
      for (let s = 0; s < n; s += WINDOW_STRIDE) {
        const e = Math.min(n, s + WINDOW_LEN);
        windows.push([s, e]);
        if (e >= n) break;
      }
    }

    this.device.queue.writeBuffer(
      this.actBuf, OFF_BAR_IN * 4,
      barFeatures.buffer, barFeatures.byteOffset, nBars * OPUSLIN_V6_BAR_FEATURE_DIM * 4,
    );
    this.device.queue.writeBuffer(this.actBuf, OFF_BAR_FO * 4, barFoF32);

    this.scoreCache = {
      key,
      extracted,
      noteBarIdxF32,
      windows,
      barMacroS0Ready: false,
      styledKey,
      barMacroSkReady: false,
      styledTempoBias: 0,
      winCache: windows.map(() => ({
        muUncond: null,
        muStyled: null,
        flowCtxUncond: null,
        flowCtxStyled: null,
      })),
    };
    return this.scoreCache;
  }

  /**
   * Diagnostic raw tensor runner for exact layer-by-layer PyTorch W8 parity verification (Macro, Phrase, Encoder, Flow, CriticV6).
   */
  async runRawParity(
    barFeatures: Float32Array,
    barFirstOcc: Int16Array | number[],
    M: number,
    features112: Float32Array,
    quarter: Float32Array,
    gid: Int32Array | number[],
    noteBarIdx: Int16Array | number[],
    winPhraseIdx: Int32Array | number[],
    L: number,
    P: number,
    x0: Float32Array,
    styleId: number,
    cfgScale: number,
  ): Promise<{
    barMacro: Float32Array;
    tempoBias: number;
    scoreCtx: Float32Array;
    muStyled: Float32Array;
    yOut: Float32Array;
    criticScore: number;
  }> {
    const zStyle = this.lookupProto(styleId);
    const isStyled = styleId !== 0;
    const effCfg = isStyled ? cfgScale : 1.0;
    const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
    const mStyleCond = this.uploadStyleFilms(zStyle, OFF_FILM_M_SK, OFF_FILM_P_SK, OFF_FILM_E_SK);

    const bidxF = new Float32Array(L);
    const wpidF = new Float32Array(L);
    const gAttr = new Float32Array(L * 5);
    const g0 = gid[0];
    for (let i = 0; i < L; i++) {
      bidxF[i] = noteBarIdx[i];
      wpidF[i] = winPhraseIdx[i];
      const fOff = i * OPUSLIN_V6_FEATURE_DIM;
      gAttr[i * 5 + 0] = gid[i] - g0;
      gAttr[i * 5 + 1] = features112[fOff + 76] > 0 ? 1 : 0;
      gAttr[i * 5 + 2] = features112[fOff + 35] > 0.85 ? 1 : 0;
      gAttr[i * 5 + 3] = winPhraseIdx[i];
      gAttr[i * 5 + 4] = noteBarIdx[i];
    }
    const barFoF = new Float32Array(M);
    for (let m = 0; m < M; m++) barFoF[m] = barFirstOcc[m];

    // Build Dual-Band 2D RoPE from quarter + features[..., 0]
    const invT = new Float32Array(8);
    for (let i = 0; i < 8; i++) invT[i] = 1.0 / Math.pow(500.0, (i * 2) / 16.0);
    const invP = new Float32Array(6);
    for (let i = 0; i < 6; i++) invP[i] = 1.0 / Math.pow(32.0, (i * 2) / 12.0);
    const invI = new Float32Array(2);
    for (let i = 0; i < 2; i++) invI[i] = 1.0 / Math.pow(256.0, (i * 2) / 4.0);
    const cos = new Float32Array(L * 16);
    const sin = new Float32Array(L * 16);
    const q0 = quarter[0];
    for (let i = 0; i < L; i++) {
      const qRel = Math.max(0, Math.min(4096, quarter[i] - q0)) * 4.0;
      const pRel = features112[i * OPUSLIN_V6_FEATURE_DIM] * 12.0;
      for (let k = 0; k < 8; k++) { cos[i * 16 + k] = Math.cos(qRel * invT[k]); sin[i * 16 + k] = Math.sin(qRel * invT[k]); }
      for (let k = 0; k < 6; k++) { cos[i * 16 + 8 + k] = Math.cos(pRel * invP[k]); sin[i * 16 + 8 + k] = Math.sin(pRel * invP[k]); }
      for (let k = 0; k < 2; k++) { cos[i * 16 + 14 + k] = Math.cos(i * invI[k]); sin[i * 16 + 14 + k] = Math.sin(i * invI[k]); }
    }

    this.device.queue.writeBuffer(this.actBuf, OFF_BAR_IN * 4, barFeatures.buffer, barFeatures.byteOffset, M * OPUSLIN_V6_BAR_FEATURE_DIM * 4);
    this.device.queue.writeBuffer(this.actBuf, OFF_BAR_FO * 4, barFoF);
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_IN * 4, features112.buffer, features112.byteOffset, L * OPUSLIN_V6_FEATURE_DIM * 4);
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_BIDX * 4, bidxF);
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_WPID * 4, wpidF);
    this.device.queue.writeBuffer(this.actBuf, OFF_ROPE_COS * 4, cos);
    this.device.queue.writeBuffer(this.actBuf, OFF_ROPE_SIN * 4, sin);
    this.device.queue.writeBuffer(this.actBuf, OFF_GRAPH_ATTR * 4, gAttr);
    this.device.queue.writeBuffer(this.actBuf, OFF_CAND_XT * 4, x0.buffer, x0.byteOffset, L * OPUSLIN_V6_TARGET_DIM * 4);

    const ts4 = this.cfg.flow_ts4;
    for (let s = 0; s < 4; s++) {
      const c = this.computeFlowCondCpu(ts4[s], zStyle, effCfg);
      this.device.queue.writeBuffer(this.actBuf, (OFF_FLOW_COND + s * FLOW_COND_STRIDE) * 4, c.buffer, c.byteOffset, c.byteLength);
    }

    this.uniSlot = 0;
    const cmd = this.device.createCommandEncoder();
    const pass = cmd.beginComputePass();
    if (useCfg) {
      this.encodeMacroPass(pass, M, OFF_FILM_M_S0, OFF_BAR_MACRO_S0);
      this.encodePhraseAndEncoderPass(pass, L, M, P, OFF_BAR_MACRO_S0, OFF_FILM_P_S0, OFF_FILM_E_S0, OFF_MU_S0, false);
    }
    this.encodeMacroPass(pass, M, OFF_FILM_M_SK, OFF_BAR_MACRO_SK);
    this.encodePhraseAndEncoderPass(pass, L, M, P, OFF_BAR_MACRO_SK, OFF_FILM_P_SK, OFF_FILM_E_SK, OFF_MU_SK, true);
    for (let s = 0; s < 4; s++) {
      this.encodeFlowStepPass(pass, L, ts4[s + 1] - ts4[s], OFF_FLOW_COND + s * FLOW_COND_STRIDE, OFF_CAND_XT);
    }
    const priorCfg = Math.min(1.0 + 0.50 * (effCfg - 1.0), 1.45);
    this.dispUtil(pass, L * OPUSLIN_V6_TARGET_DIM, 8, L, OFF_MU_SK, OFF_MU_S0, OFF_CAND_XT, OFF_CAND_Y, useCfg ? 1 : 0, priorCfg);
    if (this.cfg.has_critic) {
      this.encodeCriticPass(pass, L, OFF_CAND_Y, 0);
    }
    pass.end();
    this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));
    this.device.queue.submit([cmd.finish()]);

    const barMacro = await this.readActSlice(OFF_BAR_MACRO_SK, M * OPUSLIN_V6_MACRO_RAW_DIM);
    const pooled = await this.readActSlice(OFF_BAR_POOL, D_MACRO);
    const tempoBias = this.computeGlobalTempoBias(pooled, mStyleCond, isStyled);
    const scoreCtx = await this.readActSlice(OFF_ENC_CTX, L * D_MODEL);
    const muStyled = await this.readActSlice(OFF_MU_SK, L * OPUSLIN_V6_TARGET_DIM);
    const yOut = await this.readActSlice(OFF_CAND_Y, L * OPUSLIN_V6_TARGET_DIM);
    const critArr = this.cfg.has_critic ? await this.readActSlice(OFF_CRIT_SCORES, 1) : new Float32Array(1);
    return { barMacro, tempoBias, scoreCtx, muStyled, yOut, criticScore: critArr[0] };
  }

  async predict(
    score: ModelScore,
    normal: () => number,
    progress: Progress,
    options?: {
      styleId?: number;
      cfgScale?: number;
      temperature?: number;
      flowSteps?: 2 | 4;
      bestOf?: number;
      zStyle?: Float32Array;
    },
  ): Promise<Performance & { _pred12?: Float32Array; _writtenDurArr?: Float64Array }> {
    const n = score.notes.length;
    if (!n) return { notes: [], pedals: [] };

    const styleId = Math.max(0, Math.min(OPUSLIN_V6_NUM_STYLES - 1, Math.round(options?.styleId ?? 0)));
    const zStyle = this.lookupProto(styleId, options?.zStyle ?? getStyleLatentV6(styleId));
    const isStyled = styleId !== 0 || Boolean(options?.zStyle);
    const effCfg = isStyled ? Math.max(1.0, Math.min(2.0, options?.cfgScale ?? DEFAULT_CFG_SCALE)) : 1.0;
    const useCfg = isStyled && Math.abs(effCfg - 1.0) > 1e-3;
    const temp = options?.temperature ?? DEFAULT_TEMP;
    const flowSteps: 2 | 4 = options?.flowSteps ?? 4;
    const defaultBestOf = n > 3072 ? 2 : 4;
    const bestOf = this.cfg.has_critic
      ? Math.max(1, Math.min(MAX_BEST_OF, Math.round(options?.bestOf ?? defaultBestOf)))
      : 1;
    const ts = flowSteps === 4 ? this.cfg.flow_ts4 : this.cfg.flow_ts2;

    const styledKey = isStyled ? (options?.zStyle ? Array.from(options.zStyle.slice(0, 6)).join(',') : String(styleId)) : '';
    const cache = this.getOrBuildScoreCache(score, styledKey);
    const { features, barFeatures, noteBarIdx, phraseId, nBars, gid, spans } = cache.extracted;
    const { noteBarIdxF32, windows } = cache;

    const totalWork = 1 + windows.length;
    let doneWork = 0;

    // 0. Upload StyleFiLM tables + pre-computed Flow AdaLN conditioning for all steps ONCE per piece!
    const mStyleCond = isStyled
      ? this.uploadStyleFilms(zStyle, OFF_FILM_M_SK, OFF_FILM_P_SK, OFF_FILM_E_SK)
      : new Float32Array(this.mS1.n);

    for (let s = 0; s < flowSteps; s++) {
      const c = this.computeFlowCondCpu(ts[s], zStyle, effCfg);
      this.device.queue.writeBuffer(
        this.actBuf, (OFF_FLOW_COND + s * FLOW_COND_STRIDE) * 4,
        c.buffer, c.byteOffset, c.byteLength,
      );
    }

    // 1. Level-1 Whole-Piece Bar Macro (cached on GPU!)
    const needMacroS0 = !cache.barMacroS0Ready && (!isStyled || useCfg);
    const needMacroSk = isStyled && !cache.barMacroSkReady;
    if (needMacroS0 || needMacroSk) {
      this.uniSlot = 0;
      const cmd = this.device.createCommandEncoder();
      const pass = cmd.beginComputePass();
      if (needMacroS0) this.encodeMacroPass(pass, nBars, OFF_FILM_M_S0, OFF_BAR_MACRO_S0);
      if (needMacroSk) this.encodeMacroPass(pass, nBars, OFF_FILM_M_SK, OFF_BAR_MACRO_SK);
      pass.end();
      this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));
      if (needMacroSk) {
        cmd.copyBufferToBuffer(this.actBuf, OFF_BAR_POOL * 4, this.readBuf, 0, D_MACRO * 4);
      }
      this.device.queue.submit([cmd.finish()]);
      if (needMacroS0) cache.barMacroS0Ready = true;
      if (needMacroSk) {
        await this.readBuf.mapAsync(GPUMapMode.READ, 0, D_MACRO * 4);
        const pooled = new Float32Array(this.readBuf.getMappedRange(0, D_MACRO * 4)).slice();
        this.readBuf.unmap();
        cache.styledTempoBias = this.computeGlobalTempoBias(pooled, mStyleCond, true);
        cache.barMacroSkReady = true;
      }
    }
    const globalTempoBias = isStyled ? cache.styledTempoBias : 0.0;
    doneWork++;
    progress(doneWork, totalWork);

    // 2. Pre-generate K piece-wide coupled Gaussian noise fields `[K, N, 12]`!
    const x0Piece: Float32Array[] = Array.from({ length: bestOf }, () => {
      const arr = new Float32Array(n * OPUSLIN_V6_TARGET_DIM);
      for (let i = 0; i < arr.length; i++) arr[i] = normal() * temp;
      return arr;
    });
    const candAccum: Float32Array[] = Array.from({ length: bestOf }, () => new Float32Array(n * OPUSLIN_V6_TARGET_DIM));
    const weightSum = new Float32Array(n);
    const candCriticSum = new Float64Array(bestOf);
    let candCriticWeight = 0;

    const priorCfg = Math.min(1.0 + 0.50 * (effCfg - 1.0), 1.45);
    const activeMuOff = isStyled ? OFF_MU_SK : OFF_MU_S0;

    // 3. Process every 1024-note overlapping window in ONE GPUCommandBuffer per window!
    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      const wc = cache.winCache[wIdx];

      const needS0 = (!isStyled || useCfg) && (!wc.muUncond || (!isStyled && !wc.flowCtxUncond));
      const needSk = isStyled && (!wc.muStyled || !wc.flowCtxStyled);
      const runEncoder = needS0 || needSk;

      const { winPhraseIdx, nPhrases } = buildWindowPhraseInputsV6(phraseId, start, end);
      const { cos, sin } = buildDualBand2DRoPE(score.notes, features, start, end);
      const gAttr = new Float32Array(L * 5);
      const g0 = gid[start];
      for (let i = 0; i < L; i++) {
        const fOff = (start + i) * OPUSLIN_V6_FEATURE_DIM;
        gAttr[i * 5 + 0] = gid[start + i] - g0;
        gAttr[i * 5 + 1] = features[fOff + 76] > 0 ? 1 : 0;
        gAttr[i * 5 + 2] = features[fOff + 35] > 0.85 ? 1 : 0;
        gAttr[i * 5 + 3] = winPhraseIdx[i];
        gAttr[i * 5 + 4] = noteBarIdx[start + i];
      }

      this.device.queue.writeBuffer(this.actBuf, OFF_ROPE_COS * 4, cos.buffer, cos.byteOffset, cos.byteLength);
      this.device.queue.writeBuffer(this.actBuf, OFF_ROPE_SIN * 4, sin.buffer, sin.byteOffset, sin.byteLength);
      this.device.queue.writeBuffer(this.actBuf, OFF_GRAPH_ATTR * 4, gAttr.buffer, gAttr.byteOffset, gAttr.byteLength);

      if (runEncoder || bestOf > 1) {
        this.device.queue.writeBuffer(
          this.actBuf, OFF_NOTE_IN * 4,
          features.buffer, features.byteOffset + start * OPUSLIN_V6_FEATURE_DIM * 4, L * OPUSLIN_V6_FEATURE_DIM * 4,
        );
      }
      if (runEncoder) {
        const wpidF = new Float32Array(L);
        for (let i = 0; i < L; i++) wpidF[i] = winPhraseIdx[i];
        this.device.queue.writeBuffer(
          this.actBuf, OFF_NOTE_BIDX * 4,
          noteBarIdxF32.buffer, noteBarIdxF32.byteOffset + start * 4, L * 4,
        );
        this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_WPID * 4, wpidF);
      } else {
        const ctxSrc = isStyled ? wc.flowCtxStyled! : wc.flowCtxUncond!;
        const muSrc = isStyled ? wc.muStyled! : wc.muUncond!;
        this.device.queue.writeBuffer(this.actBuf, OFF_FLOW_CTX * 4, ctxSrc.buffer, ctxSrc.byteOffset, ctxSrc.byteLength);
        this.device.queue.writeBuffer(this.actBuf, activeMuOff * 4, muSrc.buffer, muSrc.byteOffset, muSrc.byteLength);
        if (useCfg && wc.muUncond) {
          this.device.queue.writeBuffer(this.actBuf, OFF_MU_S0 * 4, wc.muUncond.buffer, wc.muUncond.byteOffset, wc.muUncond.byteLength);
        }
      }

      // Upload K noise-coupled slices into OFF_CAND_XT
      const xtLen = L * OPUSLIN_V6_TARGET_DIM;
      for (let k = 0; k < bestOf; k++) {
        const slice = x0Piece[k].subarray(start * OPUSLIN_V6_TARGET_DIM, end * OPUSLIN_V6_TARGET_DIM);
        this.device.queue.writeBuffer(
          this.actBuf, (OFF_CAND_XT + k * CAND_STRIDE) * 4,
          slice.buffer, slice.byteOffset, slice.byteLength,
        );
      }

      this.uniSlot = 0;
      const cmd = this.device.createCommandEncoder();
      const pass = cmd.beginComputePass();

      if (needS0) {
        this.encodePhraseAndEncoderPass(
          pass, L, nBars, nPhrases, OFF_BAR_MACRO_S0, OFF_FILM_P_S0, OFF_FILM_E_S0, OFF_MU_S0, !isStyled,
        );
      }
      if (needSk) {
        this.encodePhraseAndEncoderPass(
          pass, L, nBars, nPhrases, OFF_BAR_MACRO_SK, OFF_FILM_P_SK, OFF_FILM_E_SK, OFF_MU_SK, true,
        );
      }

      for (let k = 0; k < bestOf; k++) {
        const xtOff = OFF_CAND_XT + k * CAND_STRIDE;
        const yOff = OFF_CAND_Y + k * CAND_STRIDE;
        for (let s = 0; s < flowSteps; s++) {
          this.encodeFlowStepPass(pass, L, ts[s + 1] - ts[s], OFF_FLOW_COND + s * FLOW_COND_STRIDE, xtOff);
        }
        this.dispUtil(pass, xtLen, 8, L, activeMuOff, OFF_MU_S0, xtOff, yOff, useCfg ? 1 : 0, priorCfg);
        if (bestOf > 1 && this.cfg.has_critic) {
          this.encodeCriticPass(pass, L, yOff, k);
        }
      }

      pass.end();
      this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));

      // Copy back all K candidates (+ K critic scores) + any newly computed encoder cache in ONE submission!
      const yBytes = bestOf * CAND_STRIDE * 4;
      const scoreBytes = bestOf > 1 ? 16 * 4 : 0;
      const muBytes = L * OPUSLIN_V6_TARGET_DIM * 4;
      const ctxBytes = L * D_MODEL * 4;
      let readOff = 0;
      const offYRead = readOff;
      cmd.copyBufferToBuffer(this.actBuf, OFF_CAND_Y * 4, this.readBuf, offYRead, yBytes);
      readOff += yBytes;
      const offScoreRead = readOff;
      if (scoreBytes) {
        cmd.copyBufferToBuffer(this.actBuf, OFF_CRIT_SCORES * 4, this.readBuf, offScoreRead, scoreBytes);
        readOff += scoreBytes;
      }
      const offMu0Read = readOff;
      if (needS0) {
        cmd.copyBufferToBuffer(this.actBuf, OFF_MU_S0 * 4, this.readBuf, offMu0Read, muBytes);
        readOff += muBytes;
      }
      const offMuKRead = readOff;
      if (needSk) {
        cmd.copyBufferToBuffer(this.actBuf, OFF_MU_SK * 4, this.readBuf, offMuKRead, muBytes);
        readOff += muBytes;
      }
      const offCtxRead = readOff;
      if (runEncoder) {
        cmd.copyBufferToBuffer(this.actBuf, OFF_FLOW_CTX * 4, this.readBuf, offCtxRead, ctxBytes);
        readOff += ctxBytes;
      }

      this.device.queue.submit([cmd.finish()]);
      await this.readBuf.mapAsync(GPUMapMode.READ, 0, readOff);
      const mapped = new Float32Array(this.readBuf.getMappedRange(0, readOff));

      if (needS0) wc.muUncond = mapped.subarray(offMu0Read / 4, (offMu0Read + muBytes) / 4).slice();
      if (needSk) wc.muStyled = mapped.subarray(offMuKRead / 4, (offMuKRead + muBytes) / 4).slice();
      if (runEncoder) {
        const ctxCopy = mapped.subarray(offCtxRead / 4, (offCtxRead + ctxBytes) / 4).slice();
        if (isStyled) wc.flowCtxStyled = ctxCopy;
        else wc.flowCtxUncond = ctxCopy;
      }
      if (scoreBytes) {
        const scView = mapped.subarray(offScoreRead / 4, offScoreRead / 4 + bestOf);
        for (let k = 0; k < bestOf; k++) candCriticSum[k] += scView[k] * L;
        candCriticWeight += L;
      }

      // Smooth cosine crossfade across overlaps for every candidate k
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
        const dst = gIdx * OPUSLIN_V6_TARGET_DIM;
        for (let k = 0; k < bestOf; k++) {
          const src = offYRead / 4 + k * CAND_STRIDE + i * OPUSLIN_V6_TARGET_DIM;
          const acc = candAccum[k];
          for (let c = 0; c < OPUSLIN_V6_TARGET_DIM; c++) acc[dst + c] += w * mapped[src + c];
        }
      }

      this.readBuf.unmap();
      doneWork++;
      progress(doneWork, totalWork);
    }

    // 4. Piece-Consistent Best-of-K Winner Selection!
    let bestK = 0;
    if (bestOf > 1 && candCriticWeight > 0) {
      let bestScore = candCriticSum[0];
      for (let k = 1; k < bestOf; k++) {
        if (candCriticSum[k] > bestScore) {
          bestScore = candCriticSum[k];
          bestK = k;
        }
      }
    }

    const winner = candAccum[bestK];
    for (let i = 0; i < n; i++) {
      const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
      const off = i * OPUSLIN_V6_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V6_TARGET_DIM; c++) winner[off + c] *= inv;
    }

    const { performance, writtenDurArr } = decodeOpuslinV6Performance(
      score, winner, spans, features, globalTempoBias, barFeatures, nBars, styleId,
    );
    return Object.assign(performance, { _pred12: winner, _writtenDurArr: writtenDurArr });
  }
}
