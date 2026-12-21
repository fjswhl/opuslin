/**
 * Dedicated zero-ONNX WebGPU (WGSL) inference engine for OpuslinRubato v4.
 *
 * Upgrades over v3 WebGPU engine:
 *   1. Supports 28M `ORV4` flat W8 binary (`d_macro=192 4L`, `d_model=320 10L Enc + 4L Flow`,
 *      1024-note window, 10 physical expression channels incl. decoupled RH `melody_rubato`
 *      and physical `una_corda` CC67). Every GEMM dim (`192, 320, 576, 640, 960, 128, 256`)
 *      is an exact multiple of 64 with `head_dim = 32` -> 100% lane occupancy!
 *   2. 3-bar structural context gather (`[bar_ctx(b), plan(b), plan(b-1), plan(b+1)] = 204`
 *      floats) directly on GPU with 4-stage macro injection across the 10-layer Encoder.
 *   3. Dual-speed distilled Flow Head: defaults to 4 high-fidelity ODE steps on WebGPU
 *      (with precomputed `flow.ctx_proj(score_ctx)` reused across all steps & candidates).
 *   4. Embedded `OpuslinCriticV4` (~0.9 MB) inside the same GPUBuffer: executes GPU-native
 *      Best-of-N musicality reranking (`K` Flow rollouts + `K` Critic passes + GPU argmax
 *      selection) inside ONE single `GPUCommandBuffer` with ZERO extra CPU/GPU syncs!
 */

import {
  decodeOpuslinV4Performance,
  extractOpuslinV4Features,
  OPUSLIN_V4_MACRO_COND_DIM,
  OPUSLIN_V4_MACRO_RAW_DIM,
  OPUSLIN_V4_MAX_BARS,
  OPUSLIN_V4_NUM_STYLES,
  OPUSLIN_V4_TARGET_DIM,
  OPUSLIN_V4_WINDOW_LEN,
  OPUSLIN_V4_WINDOW_STRIDE,
} from './opuslinPerformerV4';
import {
  decodeOpuslinV5Performance,
  extractOpuslinV5Features,
  OPUSLIN_V5_BAR_FEATURE_DIM,
  OPUSLIN_V5_CRITIC_IN_DIM,
  OPUSLIN_V5_FEATURE_DIM,
} from './opuslinPerformerV5';
import type { ModelScore, Performance, Progress } from './types';

const MAGIC_ORV4 = 0x3456524f; // "ORV4"
const MAGIC_ORV5 = 0x3556524f; // "ORV5"
const WINDOW_LEN = OPUSLIN_V4_WINDOW_LEN; // 1024
const WINDOW_STRIDE = OPUSLIN_V4_WINDOW_STRIDE; // 768
const DEFAULT_TEMP = 0.78;
const DEFAULT_CFG_SCALE = 1.55;
const UNIFORM_STRIDE = 256;
const MAX_DISPATCH_SLOTS = 2048;
const MAX_BEST_OF = 4;

interface TensorDesc {
  off: number;
  len: number;
  dtype: 'f32' | 'i8';
  shape: number[];
  k_pad?: number;
}

interface Orv4Header {
  config: {
    version: number;
    feature_dim: number;
    bar_feature_dim: number;
    target_dim: number;
    d_macro: number;
    macro_cond_dim: number;
    macro_layers: number;
    macro_heads: number;
    macro_kernels: number[];
    d_model: number;
    enc_layers: number;
    enc_heads: number;
    enc_kernels: number[];
    flow_layers: number;
    flow_heads: number;
    flow_kernel: number;
    window_len: number;
    has_critic: boolean;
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
// WGSL Compute Shaders (6 fused kernels shared across Macro, Encoder, Flow, Critic!)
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

fn gelu_exact(x: f32) -> f32 {
  let ax = abs(x) * 0.7071067811865475;
  let t = 1.0 / (1.0 + 0.3275911 * ax);
  let poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  let erfv = 1.0 - poly * exp(-ax * ax);
  let sgn = select(-1.0, 1.0, x >= 0.0);
  return 0.5 * x * (1.0 + sgn * erfv);
}
`;

// Shader 1: Bank-Conflict-Free 64x64 Register-Blocked W8 GEMM (f16 LDS+dot4 when supported, f32 accumulate)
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
      } else if (mode == 2u) {
        A[dst_row + ng] = gelu_exact(val);
      } else if (mode == 3u) {
        A[dst_row + ng] = A[dst_row + ng] + val;
      } else if (mode == 4u) {
        A[dst_row + ng] = A[dst_row + ng] + gt[c] * val;
      } else if (mode == 5u) {
        A[dst_row + ng] = A[aux_off + mg * N + ng] + val;
      } else {
        A[dst_row + ng] = val;
      }
    }
  }
}
`;
}

// Shader 2: Small FP32 Linear (head1, prior1, x_proj, flow.out_proj, critic.h1)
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
    // macro_raw_to_plan: [vel_mean, tempo_mean, sigmoid(pedal_mean), softplus(vel_std)]
    if (n == 2u) {
      acc = 1.0 / (1.0 + exp(-acc));
    } else if (n == 3u) {
      acc = select(log(1.0 + exp(acc)), acc, acc > 20.0);
    }
  } else if (mode == 2u) {
    // prior_to_mu_v4: [0..4 linear, 5..6 sigmoid, 7: 0.85*sigmoid, 8 linear, 9 sigmoid]
    if (n == 5u || n == 6u || n == 9u) {
      acc = 1.0 / (1.0 + exp(-acc));
    } else if (n == 7u) {
      acc = 0.85 / (1.0 + exp(-acc));
    }
  } else if (mode == 3u) {
    acc += A[U.p8 + idx];
  }
  A[U.p5 + idx] = acc;
}
`;

// Shader 3: Fused LayerNorm + Optional Affine + Optional StyleFiLM / AdaLN / SiLU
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
  let mode = U.p2;
  if (m >= M) { return; }

  let tid = lid.x;
  let in_base = U.p3 + m * D;
  let out_base = U.p4 + m * D;
  let add_base = U.p8 + m * D;
  let do_add = U.p9 != 0u;

  var lsum = 0.0;
  var lsq = 0.0;
  for (var d = tid; d < D; d += 64u) {
    var v = A[in_base + d];
    if (do_add) { v += A[add_base + d]; }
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
    var v = A[in_base + d];
    if (do_add) { v += A[add_base + d]; }
    var h = (v - mean) * inv;
    if (mode != 3u) {
      h = h * wf(U.p5 + d) + wf(U.p6 + d);
    }
    if (mode == 1u) {
      h = silu(h);
    } else if (mode == 2u) {
      let sh = wf(U.p7 + d);
      let sc = wf(U.p7 + D + d);
      h = h * (1.0 + sc) + sh;
    } else if (mode == 3u) {
      let sh = A[U.p7 + d];
      let sc = A[U.p7 + D + d];
      h = h * (1.0 + sc) + sh;
    }
    A[out_base + d] = h;
  }
}
`;

// Shader 4: Pure f32 8xvec4 Register-Only Split-Half RoPE + Online FlashAttention (head_dim = 32!)
const WGSL_ROPE_FLASH_ATTN = /* wgsl */ `
${WGSL_COMMON}

var<workgroup> sK: array<vec4<f32>, 256>;
var<workgroup> sV: array<vec4<f32>, 256>;

fn ld4_a(off: u32) -> vec4<f32> {
  return vec4<f32>(A[off], A[off + 1u], A[off + 2u], A[off + 3u]);
}

fn ld4_w(off: u32) -> vec4<f32> {
  return vec4<f32>(wf(off), wf(off + 1u), wf(off + 2u), wf(off + 3u));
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

  var q0 = vec4<f32>(0.0); var q1 = vec4<f32>(0.0); var q2 = vec4<f32>(0.0); var q3 = vec4<f32>(0.0);
  var q4 = vec4<f32>(0.0); var q5 = vec4<f32>(0.0); var q6 = vec4<f32>(0.0); var q7 = vec4<f32>(0.0);
  if (q_valid) {
    let qp = U.p3 + q_idx * qkv_stride + h_off;
    let rp = q_idx * 16u;
    let c0 = ld4_w(cos_off + rp + 0u);  let s0 = ld4_w(sin_off + rp + 0u);
    let c1 = ld4_w(cos_off + rp + 4u);  let s1 = ld4_w(sin_off + rp + 4u);
    let c2 = ld4_w(cos_off + rp + 8u);  let s2 = ld4_w(sin_off + rp + 8u);
    let c3 = ld4_w(cos_off + rp + 12u); let s3 = ld4_w(sin_off + rp + 12u);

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
      let ca = ld4_w(cos_off + rp + g0 * 4u); let sa = ld4_w(sin_off + rp + g0 * 4u);
      let cb = ld4_w(cos_off + rp + g1 * 4u); let sb = ld4_w(sin_off + rp + g1 * 4u);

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
    }
    workgroupBarrier();

    if (q_valid) {
      let lim = min(32u, L - kb);
      for (var j = 0u; j < lim; j++) {
        let jb = j * 8u;
        let dotv =
          dot(q0, sK[jb + 0u]) + dot(q1, sK[jb + 1u]) + dot(q2, sK[jb + 2u]) + dot(q3, sK[jb + 3u]) +
          dot(q4, sK[jb + 4u]) + dot(q5, sK[jb + 5u]) + dot(q6, sK[jb + 6u]) + dot(q7, sK[jb + 7u]);
        let sc = dotv * scale;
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

// Shader 6: v4 Utility Ops (pack bar_macro [196], mean-pool [192], 3-bar gather [204],
//           Euler step, 10-ch finalize, build Critic 96-dim input, Critic mean-pool, Best-of-N select)
const WGSL_UTIL_V4 = /* wgsl */ `
${WGSL_COMMON}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let op = U.p0;

  if (op == 0u) {
    // Pack bar_ctx [M,192] (p2) + macro_plan [M,4] (p3) -> bar_macro [M,196] (p4)
    let M = U.p1;
    if (idx >= M * 196u) { return; }
    let m = idx / 196u;
    let c = idx % 196u;
    if (c < 192u) {
      A[U.p4 + idx] = A[U.p2 + m * 192u + c];
    } else {
      A[U.p4 + idx] = A[U.p3 + m * 4u + (c - 192u)];
    }
  } else if (op == 1u) {
    // Mean-pool bar_ctx [M,192] (p2) -> pooled [192] (p3)
    let M = U.p1;
    if (idx >= 192u) { return; }
    var acc = 0.0;
    for (var m = 0u; m < M; m++) {
      acc += A[U.p2 + m * 192u + idx];
    }
    A[U.p3 + idx] = acc / max(1.0, f32(M));
  } else if (op == 2u) {
    // 3-bar structural gather: [bar_ctx(b) (192), plan(b) (4), plan(b-1) (4), plan(b+1) (4)] -> [L, 204]
    let L = U.p1;
    let M = U.p5;
    if (idx >= L * 204u) { return; }
    let l = idx / 204u;
    let c = idx % 204u;
    let b = min(M - 1u, u32(max(0.0, A[U.p3 + l])));
    if (c < 196u) {
      A[U.p4 + idx] = A[U.p2 + b * 196u + c];
    } else if (c < 200u) {
      let bp = select(b - 1u, 0u, b == 0u);
      A[U.p4 + idx] = A[U.p2 + bp * 196u + 192u + (c - 196u)];
    } else {
      let bn = min(M - 1u, b + 1u);
      A[U.p4 + idx] = A[U.p2 + bn * 196u + 192u + (c - 200u)];
    }
  } else if (op == 3u) {
    // Euler step: A[p2 + idx] += A[p3 + idx] * U.f0
    let count = U.p1;
    if (idx >= count) { return; }
    A[U.p2 + idx] = A[U.p2 + idx] + A[U.p3 + idx] * U.f0;
  } else if (op == 4u) {
    // Finalize 10-channel y_out [L,10] (p5) from mu_c (p2), mu_u (p3), xt (p4), prior_cfg=f0, useCfg=p6
    let L = U.p1;
    if (idx >= L * 10u) { return; }
    let c = idx % 10u;
    var mu_v = A[U.p2 + idx];
    if (U.p6 != 0u) {
      let mu_u = A[U.p3 + idx];
      mu_v = mu_u + U.f0 * (mu_v - mu_u);
    }
    var scales = array<f32, 10>(2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5, 2.2, 2.8);
    var val = mu_v + A[U.p4 + idx] / scales[c];
    if (c == 0u) { val = clamp(val, -1.95, 1.95); }
    else if (c == 1u) { val = clamp(val, -1.45, 1.45); }
    else if (c == 2u) { val = clamp(val, -4.0, 4.0); }
    else if (c == 3u) {
      let rollLim = select(5.0, U.f1, U.f1 > 0.0);
      val = clamp(val, -rollLim, rollLim);
    }
    else if (c == 4u) { val = clamp(val, -2.2, 1.4); }
    else if (c == 5u || c == 6u || c == 9u) { val = clamp(val, 0.0, 1.0); }
    else if (c == 7u) { val = clamp(val, 0.0, 0.85); }
    else if (c == 8u) { val = clamp(val, -3.0, 3.0); }
    A[U.p5 + idx] = val;
  } else if (op == 5u) {
    // Build Critic input [L, F + 16] (p4) from score_F (p2) and y_10 (p3), F = U.p5 (80 for v4, 96 for v5)
    let L = U.p1;
    let F = select(80u, U.p5, U.p5 > 0u);
    let C_IN = F + 16u;
    if (idx >= L * C_IN) { return; }
    let l = idx / C_IN;
    let c = idx % C_IN;
    let f_base = U.p2 + l * F;
    let y_base = U.p3 + l * 10u;
    var outv = 0.0;
    if (c < F) {
      outv = A[f_base + c];
    } else if (c < F + 10u) {
      let ch = c - F;
      if (ch == 6u) {
        outv = 1.0 / (1.0 + exp(-((A[y_base + 6u] - 0.45) * 6.0)));
      } else if (ch == 7u || ch == 9u) {
        outv = 0.0;
      } else {
        outv = A[y_base + ch];
      }
    } else if (c == F + 10u) {
      outv = select(0.0, A[y_base + 0u] - A[y_base - 10u + 0u], l > 0u);
    } else if (c == F + 11u) {
      outv = select(0.0, A[y_base + 1u] - A[y_base - 10u + 1u], l > 0u);
    } else if (c == F + 12u) {
      outv = select(0.0, A[y_base + 8u] - A[y_base - 10u + 8u], l > 0u);
    } else if (c == F + 13u) {
      let prev_ped = select(0.0, clamp(A[y_base - 10u + 5u], 0.0, 1.0), l > 0u);
      let harm_chg = A[f_base + 77u];
      let lift_s = 1.0 / (1.0 + exp(-((A[y_base + 6u] - 0.45) * 6.0)));
      outv = harm_chg * prev_ped * (1.0 - lift_s);
    } else if (c == F + 14u) {
      outv = A[f_base + 78u] * A[y_base + 0u];
    } else {
      let in_slur = max(A[f_base + 52u], A[f_base + 53u]);
      outv = in_slur * A[y_base + 4u];
    }
    A[U.p4 + idx] = outv;
  } else if (op == 6u) {
    // Mean-pool Critic token logits [L] (p2) -> single scalar at A[p3 + p4]
    if (idx > 0u) { return; }
    let L = U.p1;
    var acc = 0.0;
    for (var l = 0u; l < L; l++) {
      acc += A[U.p2 + l];
    }
    A[U.p3 + U.p4] = acc / max(1.0, f32(L));
  } else if (op == 7u) {
    // Best-of-N GPU argmax select: compare A[p3 + 0..K-1], copy winning cand (p2 + best*stride) -> p4
    let count = U.p1;
    let K = U.p5;
    let stride = U.p6;
    if (idx >= count) { return; }
    var best_k = 0u;
    var best_s = A[U.p3];
    for (var k = 1u; k < K; k++) {
      let sc = A[U.p3 + k];
      if (sc > best_s) {
        best_s = sc;
        best_k = k;
      }
    }
    A[U.p4 + idx] = A[U.p2 + best_k * stride + idx];
  } else if (op == 8u) {
    // Copy slice: A[p3 + idx] = A[p2 + idx]
    let count = U.p1;
    if (idx >= count) { return; }
    A[U.p3 + idx] = A[U.p2 + idx];
  }
}
`;

// ============================================================================
// CPU Tiny Helpers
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
// Activation Arena Layout (in f32 elements inside ONE ~20 MB GPUBuffer)
// ============================================================================

function alignF32(n: number): number {
  return (n + 63) & ~63;
}

const D_MACRO = 192;
const D_MODEL = 320;
const D_CRITIC = 128;
const FLOW_COND_STRIDE = alignF32(4 * (9 * D_MODEL) + 2 * D_MODEL); // 4*2880 + 640 = 12160 -> 12160

const OFF_BAR_IN = 0;
const OFF_BAR_X = OFF_BAR_IN + alignF32(OPUSLIN_V4_MAX_BARS * OPUSLIN_V5_BAR_FEATURE_DIM);
const OFF_BAR_H = OFF_BAR_X + alignF32(OPUSLIN_V4_MAX_BARS * D_MACRO);
const OFF_BAR_T1 = OFF_BAR_H + alignF32(OPUSLIN_V4_MAX_BARS * D_MACRO);
const OFF_BAR_T2 = OFF_BAR_T1 + alignF32(OPUSLIN_V4_MAX_BARS * 3 * D_MACRO);
const OFF_BAR_PLAN = OFF_BAR_T2 + alignF32(OPUSLIN_V4_MAX_BARS * 2 * D_MACRO);
const OFF_BAR_POOL = OFF_BAR_PLAN + alignF32(OPUSLIN_V4_MAX_BARS * 4);
const OFF_BAR_MACRO_S0 = OFF_BAR_POOL + alignF32(D_MACRO);
const OFF_BAR_MACRO_SK = OFF_BAR_MACRO_S0 + alignF32(OPUSLIN_V4_MAX_BARS * OPUSLIN_V4_MACRO_RAW_DIM);

const OFF_NOTE_IN = OFF_BAR_MACRO_SK + alignF32(OPUSLIN_V4_MAX_BARS * OPUSLIN_V4_MACRO_RAW_DIM);
const OFF_NOTE_BIDX = OFF_NOTE_IN + alignF32(WINDOW_LEN * OPUSLIN_V5_FEATURE_DIM);
const OFF_NOTE_MACRO = OFF_NOTE_BIDX + alignF32(WINDOW_LEN);
const OFF_X = OFF_NOTE_MACRO + alignF32(WINDOW_LEN * OPUSLIN_V4_MACRO_COND_DIM);
const OFF_H = OFF_X + alignF32(WINDOW_LEN * D_MODEL);
const OFF_T1 = OFF_H + alignF32(WINDOW_LEN * D_MODEL);
const OFF_T2 = OFF_T1 + alignF32(WINDOW_LEN * 3 * D_MODEL);
const OFF_ENC_CTX = OFF_T2 + alignF32(WINDOW_LEN * 2 * D_MODEL);
const OFF_FLOW_CTX = OFF_ENC_CTX + alignF32(WINDOW_LEN * D_MODEL);
const OFF_MU_S0 = OFF_FLOW_CTX + alignF32(WINDOW_LEN * D_MODEL);
const OFF_MU_SK = OFF_MU_S0 + alignF32(WINDOW_LEN * OPUSLIN_V4_TARGET_DIM);
const OFF_XT = OFF_MU_SK + alignF32(WINDOW_LEN * OPUSLIN_V4_TARGET_DIM);
const OFF_V = OFF_XT + alignF32(WINDOW_LEN * OPUSLIN_V4_TARGET_DIM);
const OFF_Y_OUT = OFF_V + alignF32(WINDOW_LEN * OPUSLIN_V4_TARGET_DIM);
const OFF_FLOW_COND = OFF_Y_OUT + alignF32(WINDOW_LEN * OPUSLIN_V4_TARGET_DIM); // 4 steps
const OFF_CAND_XT = OFF_FLOW_COND + 4 * FLOW_COND_STRIDE;
const CAND_STRIDE = alignF32(WINDOW_LEN * OPUSLIN_V4_TARGET_DIM);
const OFF_CAND_Y = OFF_CAND_XT + MAX_BEST_OF * CAND_STRIDE;
const OFF_CRIT_IN = OFF_CAND_Y + MAX_BEST_OF * CAND_STRIDE;
const OFF_CRIT_TOK = OFF_CRIT_IN + alignF32(WINDOW_LEN * OPUSLIN_V5_CRITIC_IN_DIM);
const OFF_CRIT_SCORES = OFF_CRIT_TOK + alignF32(WINDOW_LEN);
const ACT_TOTAL_F32 = OFF_CRIT_SCORES + alignF32(16);

interface CachedWindowGpuV4 {
  muUncond: Float32Array | null;
  muStyled: Float32Array | null;
  flowCtxStyled: Float32Array | null;
  flowCtxUncond: Float32Array | null;
}

interface ScoreWebGpuCacheV4 {
  key: string;
  features: Float32Array;
  barFeatures: Float32Array;
  noteBarIdxF32: Float32Array;
  nBars: number;
  spans: Array<[number, number]>;
  windows: Array<[number, number]>;
  barMacroS0Ready: boolean;
  styledId: number;
  barMacroSkReady: boolean;
  styledTempoBias: number;
  winCache: CachedWindowGpuV4[];
}

export class RubatoWebGpuEngineV4 {
  private device: GPUDevice;
  private cfg: Orv4Header['config'];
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

  private mSemb: Float32Array;
  private mTb0: CpuLinearF32;
  private mTb1: CpuLinearF32;
  private fTfreqs: Float32Array;
  private fTemlp0: CpuLinearF32;
  private fTemlp1: CpuLinearF32;
  private fTmlp0: CpuLinearF32;
  private fTmlp1: CpuLinearW8;
  private fSemb: Float32Array;
  private fCmlp0: CpuLinearF32;
  private fCmlp1: CpuLinearF32;
  private fBada: CpuLinearW8[];
  private fFada: CpuLinearW8;

  private condScratch = new Float32Array(FLOW_COND_STRIDE);
  private scoreCache: ScoreWebGpuCacheV4 | null = null;
  private disposed = false;

  private constructor(
    device: GPUDevice,
    header: Orv4Header,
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

    // Sized to read back flowCtx + muS0 + muSk + yOut in one copy (~1.4 MB max)
    this.readBuf = device.createBuffer({
      size: Math.max(WINDOW_LEN * (D_MODEL + 40) * 4, OPUSLIN_V4_MAX_BARS * OPUSLIN_V4_MACRO_RAW_DIM * 4),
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
    this.pAttn = makePipe(WGSL_ROPE_FLASH_ATTN);
    this.pDw = makePipe(WGSL_GLU_DWCONV);
    this.pUtil = makePipe(WGSL_UTIL_V4);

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

    this.mSemb = viewF32('m.semb');
    this.mTb0 = viewLinF32('m.tb0');
    this.mTb1 = viewLinF32('m.tb1');
    this.fTfreqs = viewF32('f.tfreqs');
    this.fTemlp0 = viewLinF32('f.temlp0');
    this.fTemlp1 = viewLinF32('f.temlp1');
    this.fTmlp0 = viewLinF32('f.tmlp0');
    this.fTmlp1 = viewLinW8('f.tmlp1');
    this.fSemb = viewF32('f.semb');
    this.fCmlp0 = viewLinF32('f.cmlp0');
    this.fCmlp1 = viewLinF32('f.cmlp1');
    this.fBada = Array.from({ length: this.cfg.flow_layers }, (_, i) => viewLinW8(`f.b${i}.ada`));
    this.fFada = viewLinW8('f.fada');
  }

  static async create(blob: Uint8Array, onDeviceLost?: () => void): Promise<RubatoWebGpuEngineV4> {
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
    if (magic !== MAGIC_ORV4 && magic !== MAGIC_ORV5) throw new Error('Invalid ORV4/ORV5 weight header');
    const headerLen = dv.getUint32(8, true);
    const dataOffset = dv.getUint32(12, true);
    const headerJson = new TextDecoder().decode(blob.subarray(16, 16 + headerLen));
    const header = JSON.parse(headerJson) as Orv4Header;

    return new RubatoWebGpuEngineV4(device, header, blob, dataOffset, useF16);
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
    lnPrefix: string | null, modOff = 0, addSrcOff = 0, doAdd = false,
  ) {
    const gOff = lnPrefix ? this.u32Off(`${lnPrefix}.g`) : 0;
    const bOff = lnPrefix ? this.u32Off(`${lnPrefix}.b`) : 0;
    const uOff = this.pushUniform(
      M, D, mode, inOff, outOff, gOff, bOff, modOff, addSrcOff, doAdd ? 1 : 0,
    );
    pass.setPipeline(this.pLN);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(M, 1, 1);
  }

  private dispAttn(pass: GPUComputePassEncoder, L: number, D: number, heads: number, qkvOff: number, outOff: number) {
    const uOff = this.pushUniform(
      L, D, heads, qkvOff, outOff, this.u32Off('rope.cos'), this.u32Off('rope.sin'),
    );
    pass.setPipeline(this.pAttn);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(L / 64), heads, 1);
  }

  private dispDw(pass: GPUComputePassEncoder, prefix: string, L: number, D: number, K: number, abOff: number, outOff: number) {
    const uOff = this.pushUniform(
      L, D, K, abOff, outOff, this.u32Off(`${prefix}.w`), this.u32Off(`${prefix}.b`),
    );
    pass.setPipeline(this.pDw);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil((L * D) / 64), 1, 1);
  }

  private dispUtil(
    pass: GPUComputePassEncoder, count: number,
    p0: number, p1: number, p2 = 0, p3 = 0, p4 = 0, p5 = 0, p6 = 0, f0 = 0, f1 = 0,
  ) {
    const uOff = this.pushUniform(p0, p1, p2, p3, p4, p5, p6, 0, 0, 0, 0, 0, f0, f1);
    pass.setPipeline(this.pUtil);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(count / 64), 1, 1);
  }

  private encodeMacroPass(pass: GPUComputePassEncoder, M: number, styleId: number, outBarMacroOff: number) {
    const D = D_MACRO; // 192
    const H = this.cfg.macro_heads; // 6
    const kernels = this.cfg.macro_kernels;

    this.dispW8(pass, 'm.in0', M, OFF_BAR_IN, OFF_BAR_H, 0);
    this.dispLN(pass, M, D, 1, OFF_BAR_H, OFF_BAR_T1, 'm.in_ln');
    this.dispW8(pass, 'm.in1', M, OFF_BAR_T1, OFF_BAR_X, 0);

    for (let i = 0; i < this.cfg.macro_layers; i++) {
      const p = `m.b${i}`;
      const filmOff = this.u32Off(`${p}.film`) + styleId * 2 * D;
      this.dispLN(pass, M, D, 2, OFF_BAR_X, OFF_BAR_H, `${p}.ln1`, filmOff);
      this.dispW8(pass, `${p}.qkv`, M, OFF_BAR_H, OFF_BAR_T1, 0);
      this.dispAttn(pass, M, D, H, OFF_BAR_T1, OFF_BAR_T2);
      this.dispW8(pass, `${p}.out`, M, OFF_BAR_T2, OFF_BAR_X, 3);

      this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, `${p}.ln2`);
      this.dispW8(pass, `${p}.pw1`, M, OFF_BAR_H, OFF_BAR_T1, 0);
      this.dispDw(pass, `${p}.dw`, M, D, kernels[i], OFF_BAR_T1, OFF_BAR_T2);
      this.dispLN(pass, M, D, 1, OFF_BAR_T2, OFF_BAR_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, M, OFF_BAR_H, OFF_BAR_X, 3);

      this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, `${p}.ln3`);
      this.dispW8(pass, `${p}.ff1`, M, OFF_BAR_H, OFF_BAR_T1, 2);
      this.dispW8(pass, `${p}.ff2`, M, OFF_BAR_T1, OFF_BAR_X, 3);
    }

    this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, 'm.fln');
    this.dispW8(pass, 'm.head0', M, OFF_BAR_H, OFF_BAR_T1, 1);
    this.dispF32(pass, 'm.head1', M, OFF_BAR_T1, OFF_BAR_PLAN, 1);
    this.dispUtil(pass, M * OPUSLIN_V4_MACRO_RAW_DIM, 0, M, OFF_BAR_H, OFF_BAR_PLAN, outBarMacroOff);
    this.dispUtil(pass, D, 1, M, OFF_BAR_H, OFF_BAR_POOL);
  }

  private encodeScoreEncoderPass(
    pass: GPUComputePassEncoder,
    L: number,
    M: number,
    styleId: number,
    barMacroOff: number,
    outMuOff: number,
    computeFlowCtx: boolean,
  ) {
    const D = D_MODEL; // 320
    const H = this.cfg.enc_heads; // 10
    const kernels = this.cfg.enc_kernels;

    // 3-bar structural gather [L, 204] directly on GPU!
    this.dispUtil(pass, L * OPUSLIN_V4_MACRO_COND_DIM, 2, L, barMacroOff, OFF_NOTE_BIDX, OFF_NOTE_MACRO, M);

    this.dispW8(pass, 'e.in0', L, OFF_NOTE_IN, OFF_H, 0);
    this.dispLN(pass, L, D, 1, OFF_H, OFF_T1, 'e.in_ln');
    this.dispW8(pass, 'e.in1', L, OFF_T1, OFF_X, 0);
    this.dispW8(pass, 'e.min', L, OFF_NOTE_MACRO, OFF_X, 3);

    for (let i = 0; i < this.cfg.enc_layers; i++) {
      if (i === 3) this.dispW8(pass, 'e.mm1', L, OFF_NOTE_MACRO, OFF_X, 3);
      else if (i === 7) this.dispW8(pass, 'e.mm2', L, OFF_NOTE_MACRO, OFF_X, 3);
      const p = `e.b${i}`;
      const filmOff = this.u32Off(`${p}.film`) + styleId * 2 * D;
      this.dispLN(pass, L, D, 2, OFF_X, OFF_H, `${p}.ln1`, filmOff);
      this.dispW8(pass, `${p}.qkv`, L, OFF_H, OFF_T1, 0);
      this.dispAttn(pass, L, D, H, OFF_T1, OFF_T2);
      this.dispW8(pass, `${p}.out`, L, OFF_T2, OFF_X, 3);

      this.dispLN(pass, L, D, 0, OFF_X, OFF_H, `${p}.ln2`);
      this.dispW8(pass, `${p}.pw1`, L, OFF_H, OFF_T1, 0);
      this.dispDw(pass, `${p}.dw`, L, D, kernels[i], OFF_T1, OFF_T2);
      this.dispLN(pass, L, D, 1, OFF_T2, OFF_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, L, OFF_H, OFF_X, 3);

      this.dispLN(pass, L, D, 0, OFF_X, OFF_H, `${p}.ln3`);
      this.dispW8(pass, `${p}.ff1`, L, OFF_H, OFF_T1, 2);
      this.dispW8(pass, `${p}.ff2`, L, OFF_T1, OFF_X, 3);
    }

    this.dispW8(pass, 'e.mout', L, OFF_NOTE_MACRO, OFF_X, 3);
    this.dispLN(pass, L, D, 0, OFF_X, OFF_ENC_CTX, 'e.fln');
    this.dispW8(pass, 'e.p0', L, OFF_ENC_CTX, OFF_T1, 1);
    this.dispF32(pass, 'e.p1', L, OFF_T1, outMuOff, 2);

    if (computeFlowCtx) {
      this.dispW8(pass, 'f.cproj', L, OFF_ENC_CTX, OFF_FLOW_CTX, 0);
    }
  }

  private computeFlowCondCpu(tVal: number, styleId: number, cfgScale: number): Float32Array {
    const D = D_MODEL; // 320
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
    const tHid = new Float32Array(D);
    const tEmb = new Float32Array(D);
    cpuMatvecF32(this.fTmlp0, teOut, tHid, true);
    cpuMatvecW8(this.fTmlp1, tHid, tEmb);

    const cfgIn = new Float32Array([cfgScale - 1.0]);
    const cfgHid = new Float32Array(D / 2);
    const cfgEmb = new Float32Array(D);
    cpuMatvecF32(this.fCmlp0, cfgIn, cfgHid, true);
    cpuMatvecF32(this.fCmlp1, cfgHid, cfgEmb, false);

    const condSilu = new Float32Array(D);
    const sBase = styleId * D;
    for (let i = 0; i < D; i++) {
      condSilu[i] = cpuSilu(tEmb[i] + this.fSemb[sBase + i] + cfgEmb[i]);
    }

    const blkStride = 9 * D; // 2880
    for (let b = 0; b < this.cfg.flow_layers; b++) {
      cpuMatvecW8(this.fBada[b], condSilu, this.condScratch.subarray(b * blkStride, (b + 1) * blkStride));
    }
    const fOff = this.cfg.flow_layers * blkStride;
    cpuMatvecW8(this.fFada, condSilu, this.condScratch.subarray(fOff, fOff + 2 * D));
    return this.condScratch.subarray(0, fOff + 2 * D);
  }

  private encodeFlowStepPass(pass: GPUComputePassEncoder, L: number, dt: number, condOff: number, xtOff = OFF_XT) {
    const D = D_MODEL; // 320
    const H = this.cfg.flow_heads; // 10
    const blkStride = 9 * D; // 2880

    this.dispF32(pass, 'f.xproj', L, xtOff, OFF_X, 3, OFF_FLOW_CTX);

    for (let i = 0; i < this.cfg.flow_layers; i++) {
      const p = `f.b${i}`;
      const cBase = condOff + i * blkStride;
      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 0);
      this.dispW8(pass, `${p}.qkv`, L, OFF_H, OFF_T1, 0);
      this.dispAttn(pass, L, D, H, OFF_T1, OFF_T2);
      this.dispW8(pass, `${p}.out`, L, OFF_T2, OFF_X, 4, cBase + 2 * D);

      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 3 * D);
      this.dispW8(pass, `${p}.pw1`, L, OFF_H, OFF_T1, 0);
      this.dispDw(pass, `${p}.dw`, L, D, this.cfg.flow_kernel, OFF_T1, OFF_T2);
      this.dispLN(pass, L, D, 1, OFF_T2, OFF_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, L, OFF_H, OFF_X, 4, cBase + 5 * D);

      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 6 * D);
      this.dispW8(pass, `${p}.ff1`, L, OFF_H, OFF_T1, 2);
      this.dispW8(pass, `${p}.ff2`, L, OFF_T1, OFF_X, 4, cBase + 8 * D);
    }

    const fAdaOff = condOff + this.cfg.flow_layers * blkStride;
    this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, fAdaOff);
    this.dispF32(pass, 'f.out', L, OFF_H, OFF_V, 0);
    if (dt > 0) {
      this.dispUtil(pass, L * OPUSLIN_V4_TARGET_DIM, 3, L * OPUSLIN_V4_TARGET_DIM, xtOff, OFF_V, 0, 0, 0, dt);
    }
  }

  private encodeCriticPass(pass: GPUComputePassEncoder, L: number, yOff: number, scoreSlot: number) {
    const D = D_CRITIC; // 128
    const H = 4;
    const kernels = this.cfg.critic_kernels;

    // Build Critic interaction input [L, F+16] on GPU (96 dims for v4, 112 dims for v5!)
    const fDim = this.cfg.feature_dim;
    this.dispUtil(pass, L * (fDim + 16), 5, L, OFF_NOTE_IN, yOff, OFF_CRIT_IN, fDim);

    this.dispW8(pass, 'c.in0', L, OFF_CRIT_IN, OFF_H, 0);
    this.dispLN(pass, L, D, 1, OFF_H, OFF_T1, 'c.in_ln');
    this.dispW8(pass, 'c.in1', L, OFF_T1, OFF_X, 0);

    for (let i = 0; i < this.cfg.critic_layers; i++) {
      const p = `c.b${i}`;
      const filmOff = this.u32Off(`${p}.film`);
      this.dispLN(pass, L, D, 2, OFF_X, OFF_H, `${p}.ln1`, filmOff);
      this.dispW8(pass, `${p}.qkv`, L, OFF_H, OFF_T1, 0);
      this.dispAttn(pass, L, D, H, OFF_T1, OFF_T2);
      this.dispW8(pass, `${p}.out`, L, OFF_T2, OFF_X, 3);

      this.dispLN(pass, L, D, 0, OFF_X, OFF_H, `${p}.ln2`);
      this.dispW8(pass, `${p}.pw1`, L, OFF_H, OFF_T1, 0);
      this.dispDw(pass, `${p}.dw`, L, D, kernels[i], OFF_T1, OFF_T2);
      this.dispLN(pass, L, D, 1, OFF_T2, OFF_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, L, OFF_H, OFF_X, 3);

      this.dispLN(pass, L, D, 0, OFF_X, OFF_H, `${p}.ln3`);
      this.dispW8(pass, `${p}.ff1`, L, OFF_H, OFF_T1, 2);
      this.dispW8(pass, `${p}.ff2`, L, OFF_T1, OFF_X, 3);
    }

    this.dispLN(pass, L, D, 0, OFF_X, OFF_H, 'c.fln');
    this.dispW8(pass, 'c.h0', L, OFF_H, OFF_T1, 1);
    this.dispF32(pass, 'c.h1', L, OFF_T1, OFF_CRIT_TOK, 0);
    this.dispUtil(pass, 1, 6, L, OFF_CRIT_TOK, OFF_CRIT_SCORES, scoreSlot);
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

  private computeGlobalTempoBias(pooledBarCtx: Float32Array, styleId: number): number {
    if (styleId === 0) return 0.0;
    const tbIn = new Float32Array(2 * D_MACRO);
    tbIn.set(pooledBarCtx, 0);
    tbIn.set(this.mSemb.subarray(styleId * D_MACRO, (styleId + 1) * D_MACRO), D_MACRO);
    const hid = new Float32Array(D_MACRO / 2);
    const out = new Float32Array(1);
    cpuMatvecF32(this.mTb0, tbIn, hid, true);
    cpuMatvecF32(this.mTb1, hid, out, false);
    return 0.16 * Math.tanh(out[0]);
  }

  /**
   * Diagnostic raw tensor runner for exact layer-by-layer PyTorch W8 parity verification (incl. CriticV4!).
   */
  async runRawParity(
    barFeatures: Float32Array,
    M: number,
    features80: Float32Array,
    noteBarIdx: Int32Array | number[],
    L: number,
    x0: Float32Array,
    styleId: number,
    cfgScale: number,
  ): Promise<{
    barMacro: Float32Array;
    tempoBias: number;
    scoreCtx: Float32Array;
    muStyled: Float32Array;
    muUncond: Float32Array;
    xtEnd: Float32Array;
    yOut: Float32Array;
    criticScore: number;
  }> {
    const bidxF = new Float32Array(L);
    for (let i = 0; i < L; i++) bidxF[i] = noteBarIdx[i];

    const bfDim = this.cfg.bar_feature_dim;
    const fDim = this.cfg.feature_dim;
    const rollLim = this.cfg.version >= 5 ? 8.0 : 5.0;
    this.device.queue.writeBuffer(this.actBuf, OFF_BAR_IN * 4, barFeatures.buffer, barFeatures.byteOffset, M * bfDim * 4);
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_IN * 4, features80.buffer, features80.byteOffset, L * fDim * 4);
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_BIDX * 4, bidxF);
    this.device.queue.writeBuffer(this.actBuf, OFF_XT * 4, x0.buffer, x0.byteOffset, L * 10 * 4);

    const ts4 = this.cfg.flow_ts4;
    for (let s = 0; s < 4; s++) {
      const c = this.computeFlowCondCpu(ts4[s], styleId, cfgScale);
      this.device.queue.writeBuffer(this.actBuf, (OFF_FLOW_COND + s * FLOW_COND_STRIDE) * 4, c.buffer, c.byteOffset, c.byteLength);
    }

    this.uniSlot = 0;
    const cmd = this.device.createCommandEncoder();
    const pass = cmd.beginComputePass();
    this.encodeMacroPass(pass, M, 0, OFF_BAR_MACRO_S0);
    this.encodeScoreEncoderPass(pass, L, M, 0, OFF_BAR_MACRO_S0, OFF_MU_S0, false);
    this.encodeMacroPass(pass, M, styleId, OFF_BAR_MACRO_SK);
    this.encodeScoreEncoderPass(pass, L, M, styleId, OFF_BAR_MACRO_SK, OFF_MU_SK, true);
    for (let s = 0; s < 4; s++) {
      this.encodeFlowStepPass(pass, L, ts4[s + 1] - ts4[s], OFF_FLOW_COND + s * FLOW_COND_STRIDE, OFF_XT);
    }
    const priorCfg = Math.min(1.0 + 0.50 * (cfgScale - 1.0), 1.45);
    this.dispUtil(pass, L * 10, 4, L, OFF_MU_SK, OFF_MU_S0, OFF_XT, OFF_Y_OUT, styleId !== 0 ? 1 : 0, priorCfg, rollLim);
    if (this.cfg.has_critic) {
      this.encodeCriticPass(pass, L, OFF_Y_OUT, 0);
    }
    pass.end();
    this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));
    this.device.queue.submit([cmd.finish()]);

    const barMacro = await this.readActSlice(OFF_BAR_MACRO_SK, M * OPUSLIN_V4_MACRO_RAW_DIM);
    const pooled = await this.readActSlice(OFF_BAR_POOL, D_MACRO);
    const tempoBias = this.computeGlobalTempoBias(pooled, styleId);
    const scoreCtx = await this.readActSlice(OFF_ENC_CTX, L * D_MODEL);
    const muStyled = await this.readActSlice(OFF_MU_SK, L * 10);
    const muUncond = await this.readActSlice(OFF_MU_S0, L * 10);
    const xtEnd = await this.readActSlice(OFF_XT, L * 10);
    const yOut = await this.readActSlice(OFF_Y_OUT, L * 10);
    const critArr = this.cfg.has_critic ? await this.readActSlice(OFF_CRIT_SCORES, 1) : new Float32Array(1);
    return { barMacro, tempoBias, scoreCtx, muStyled, muUncond, xtEnd, yOut, criticScore: critArr[0] };
  }

  private getOrBuildScoreCache(score: ModelScore, styleId: number): ScoreWebGpuCacheV4 {
    const n = score.notes.length;
    let h = n * 2654435761;
    const step = Math.max(1, Math.floor(n / 64));
    for (let i = 0; i < n; i += step) {
      const nt = score.notes[i];
      h = (Math.imul(h ^ nt.p, 16777619) ^ Math.round(nt.quarter * 16) ^ Math.round((nt.dynamic || 0) * 100) ^ (nt.arpeggio ? 1 : 0) ^ ((nt.ornamentKind ?? 0) << 1)) | 0;
    }
    const key = `v${this.cfg.version}|${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;

    if (this.scoreCache && this.scoreCache.key === key) {
      if (styleId !== 0 && this.scoreCache.styledId !== styleId) {
        this.scoreCache.styledId = styleId;
        this.scoreCache.barMacroSkReady = false;
        this.scoreCache.styledTempoBias = 0;
        for (const w of this.scoreCache.winCache) {
          w.muStyled = null;
          w.flowCtxStyled = null;
        }
      }
      return this.scoreCache;
    }

    const isV5 = this.cfg.version >= 5;
    const { features, barFeatures, noteBarIdx, nBars, spans } = isV5
      ? extractOpuslinV5Features(score)
      : extractOpuslinV4Features(score);
    const noteBarIdxF32 = new Float32Array(n);
    for (let i = 0; i < n; i++) noteBarIdxF32[i] = noteBarIdx[i];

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
      barFeatures.buffer, barFeatures.byteOffset, nBars * this.cfg.bar_feature_dim * 4,
    );

    this.scoreCache = {
      key,
      features,
      barFeatures,
      noteBarIdxF32,
      nBars,
      spans,
      windows,
      barMacroS0Ready: false,
      styledId: styleId,
      barMacroSkReady: false,
      styledTempoBias: 0,
      winCache: windows.map(() => ({
        muUncond: null,
        muStyled: null,
        flowCtxStyled: null,
        flowCtxUncond: null,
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
      flowSteps?: 2 | 4;
      bestOf?: number;
    },
  ): Promise<Performance> {
    const n = score.notes.length;
    if (!n) return { notes: [], pedals: [] };

    const styleId = Math.max(0, Math.min(OPUSLIN_V4_NUM_STYLES - 1, Math.round(options?.styleId ?? 0)));
    const cfgScale = styleId === 0 ? 1.0 : Math.max(1.0, Math.min(2.0, options?.cfgScale ?? DEFAULT_CFG_SCALE));
    const useCfg = styleId !== 0 && cfgScale > 1.001;
    const temp = options?.temperature ?? DEFAULT_TEMP;
    const flowSteps: 2 | 4 = options?.flowSteps ?? 4;
    const defaultBestOf = n > 3072 ? 1 : 2;
    const bestOf = this.cfg.has_critic
      ? Math.max(1, Math.min(MAX_BEST_OF, Math.round(options?.bestOf ?? defaultBestOf)))
      : 1;
    const ts = flowSteps === 4 ? this.cfg.flow_ts4 : this.cfg.flow_ts2;

    const cache = this.getOrBuildScoreCache(score, styleId);
    const { features, noteBarIdxF32, nBars, spans, windows } = cache;

    const totalWork = 1 + windows.length;
    let doneWork = 0;

    // 0. Pre-compute Flow AdaLN conditioning tables for all steps ONCE per piece!
    for (let s = 0; s < flowSteps; s++) {
      const c = this.computeFlowCondCpu(ts[s], styleId, cfgScale);
      this.device.queue.writeBuffer(
        this.actBuf, (OFF_FLOW_COND + s * FLOW_COND_STRIDE) * 4,
        c.buffer, c.byteOffset, c.byteLength,
      );
    }

    // 1. Run Whole-Piece Bar-Macro Encoder (cached on GPU!)
    const needMacroS0 = !cache.barMacroS0Ready && (styleId === 0 || useCfg);
    const needMacroSk = styleId !== 0 && !cache.barMacroSkReady;
    if (needMacroS0 || needMacroSk) {
      this.uniSlot = 0;
      const cmd = this.device.createCommandEncoder();
      const pass = cmd.beginComputePass();
      if (needMacroS0) this.encodeMacroPass(pass, nBars, 0, OFF_BAR_MACRO_S0);
      if (needMacroSk) this.encodeMacroPass(pass, nBars, styleId, OFF_BAR_MACRO_SK);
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
        cache.styledTempoBias = this.computeGlobalTempoBias(pooled, styleId);
        cache.barMacroSkReady = true;
      }
    }
    const globalTempoBias = styleId === 0 ? 0.0 : cache.styledTempoBias;
    doneWork++;
    progress(doneWork, totalWork);

    const accum = new Float32Array(n * OPUSLIN_V4_TARGET_DIM);
    const weightSum = new Float32Array(n);
    const priorCfg = Math.min(1.0 + 0.50 * (cfgScale - 1.0), 1.45);
    const fadeLen = WINDOW_LEN - WINDOW_STRIDE; // 256

    // 2. Hierarchical 1024-Note Windows — ONE CommandBuffer + ONE mapAsync per window!
    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      const wc = cache.winCache[wIdx];

      const needS0 = (styleId === 0 || useCfg) && (!wc.muUncond || (styleId === 0 && !wc.flowCtxUncond));
      const needSk = styleId !== 0 && (!wc.muStyled || !wc.flowCtxStyled);
      const runEncoder = needS0 || needSk;

      const fDim = this.cfg.feature_dim;
      const rollLim = this.cfg.version >= 5 ? 8.0 : 5.0;
      if (runEncoder || bestOf > 1) {
        this.device.queue.writeBuffer(
          this.actBuf, OFF_NOTE_IN * 4,
          features.buffer, features.byteOffset + start * fDim * 4, L * fDim * 4,
        );
      }
      if (runEncoder) {
        this.device.queue.writeBuffer(
          this.actBuf, OFF_NOTE_BIDX * 4,
          noteBarIdxF32.buffer, noteBarIdxF32.byteOffset + start * 4, L * 4,
        );
      } else {
        const ctxSrc = styleId === 0 ? wc.flowCtxUncond! : wc.flowCtxStyled!;
        const muSrc = styleId === 0 ? wc.muUncond! : wc.muStyled!;
        this.device.queue.writeBuffer(this.actBuf, OFF_FLOW_CTX * 4, ctxSrc.buffer, ctxSrc.byteOffset, ctxSrc.byteLength);
        this.device.queue.writeBuffer(
          this.actBuf, (styleId === 0 ? OFF_MU_S0 : OFF_MU_SK) * 4,
          muSrc.buffer, muSrc.byteOffset, muSrc.byteLength,
        );
        if (useCfg && wc.muUncond) {
          this.device.queue.writeBuffer(this.actBuf, OFF_MU_S0 * 4, wc.muUncond.buffer, wc.muUncond.byteOffset, wc.muUncond.byteLength);
        }
      }

      // Generate Best-of-N initial noise vectors in ONE buffer upload
      const xtLen = L * OPUSLIN_V4_TARGET_DIM;
      if (bestOf === 1) {
        const x0 = new Float32Array(xtLen);
        for (let i = 0; i < xtLen; i++) x0[i] = normal() * temp;
        this.device.queue.writeBuffer(this.actBuf, OFF_XT * 4, x0);
      } else {
        const candsX0 = new Float32Array(bestOf * CAND_STRIDE);
        for (let k = 0; k < bestOf; k++) {
          const base = k * CAND_STRIDE;
          for (let i = 0; i < xtLen; i++) candsX0[base + i] = normal() * temp;
        }
        this.device.queue.writeBuffer(this.actBuf, OFF_CAND_XT * 4, candsX0);
      }

      this.uniSlot = 0;
      const cmd = this.device.createCommandEncoder();
      const pass = cmd.beginComputePass();

      if (needS0) {
        this.encodeScoreEncoderPass(pass, L, nBars, 0, OFF_BAR_MACRO_S0, OFF_MU_S0, styleId === 0);
      }
      if (needSk) {
        this.encodeScoreEncoderPass(pass, L, nBars, styleId, OFF_BAR_MACRO_SK, OFF_MU_SK, true);
      }

      const activeMuOff = styleId === 0 ? OFF_MU_S0 : OFF_MU_SK;
      if (bestOf === 1) {
        for (let s = 0; s < flowSteps; s++) {
          this.encodeFlowStepPass(pass, L, ts[s + 1] - ts[s], OFF_FLOW_COND + s * FLOW_COND_STRIDE, OFF_XT);
        }
        this.dispUtil(pass, xtLen, 4, L, activeMuOff, OFF_MU_S0, OFF_XT, OFF_Y_OUT, useCfg ? 1 : 0, priorCfg, rollLim);
      } else {
        // GPU-native Best-of-N: run K Flow candidates + K Critic passes + GPU argmax select in ONE pass!
        for (let k = 0; k < bestOf; k++) {
          const candXtOff = OFF_CAND_XT + k * CAND_STRIDE;
          const candYOff = OFF_CAND_Y + k * CAND_STRIDE;
          for (let s = 0; s < flowSteps; s++) {
            this.encodeFlowStepPass(pass, L, ts[s + 1] - ts[s], OFF_FLOW_COND + s * FLOW_COND_STRIDE, candXtOff);
          }
          this.dispUtil(pass, xtLen, 4, L, activeMuOff, OFF_MU_S0, candXtOff, candYOff, useCfg ? 1 : 0, priorCfg, rollLim);
          this.encodeCriticPass(pass, L, candYOff, k);
        }
        this.dispUtil(pass, xtLen, 7, xtLen, OFF_CAND_Y, OFF_CRIT_SCORES, OFF_Y_OUT, bestOf, CAND_STRIDE);
      }

      pass.end();
      this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));

      // Single mapAsync: copy y_out + any freshly computed encoder cache slices
      const yBytes = xtLen * 4;
      const ctxBytes = L * D_MODEL * 4;
      let rdOff = 0;
      cmd.copyBufferToBuffer(this.actBuf, OFF_Y_OUT * 4, this.readBuf, rdOff, yBytes);
      rdOff += yBytes;

      const saveMuS0 = needS0;
      const saveCtxS0 = needS0 && styleId === 0;
      const saveMuSk = needSk;
      const saveCtxSk = needSk;

      const offMuS0Rd = rdOff;
      if (saveMuS0) { cmd.copyBufferToBuffer(this.actBuf, OFF_MU_S0 * 4, this.readBuf, rdOff, yBytes); rdOff += yBytes; }
      const offCtxS0Rd = rdOff;
      if (saveCtxS0) { cmd.copyBufferToBuffer(this.actBuf, OFF_FLOW_CTX * 4, this.readBuf, rdOff, ctxBytes); rdOff += ctxBytes; }
      const offMuSkRd = rdOff;
      if (saveMuSk) { cmd.copyBufferToBuffer(this.actBuf, OFF_MU_SK * 4, this.readBuf, rdOff, yBytes); rdOff += yBytes; }
      const offCtxSkRd = rdOff;
      if (saveCtxSk) { cmd.copyBufferToBuffer(this.actBuf, OFF_FLOW_CTX * 4, this.readBuf, rdOff, ctxBytes); rdOff += ctxBytes; }

      this.device.queue.submit([cmd.finish()]);
      await this.readBuf.mapAsync(GPUMapMode.READ, 0, rdOff);
      const mapped = this.readBuf.getMappedRange(0, rdOff);
      const yWin = new Float32Array(mapped, 0, xtLen).slice();
      if (saveMuS0) wc.muUncond = new Float32Array(mapped, offMuS0Rd, xtLen).slice();
      if (saveCtxS0) wc.flowCtxUncond = new Float32Array(mapped, offCtxS0Rd, L * D_MODEL).slice();
      if (saveMuSk) wc.muStyled = new Float32Array(mapped, offMuSkRd, xtLen).slice();
      if (saveCtxSk) wc.flowCtxStyled = new Float32Array(mapped, offCtxSkRd, L * D_MODEL).slice();
      this.readBuf.unmap();

      const hasPrev = wIdx > 0;
      const hasNext = wIdx + 1 < windows.length;
      for (let i = 0; i < L; i++) {
        let w = 1.0;
        if (hasPrev && i < fadeLen) w = Math.min(w, 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / fadeLen));
        if (hasNext && i >= L - fadeLen) w = Math.min(w, 0.5 - 0.5 * Math.cos((Math.PI * (L - i - 0.5)) / fadeLen));
        const gIdx = start + i;
        weightSum[gIdx] += w;
        const src = i * OPUSLIN_V4_TARGET_DIM;
        const dst = gIdx * OPUSLIN_V4_TARGET_DIM;
        for (let c = 0; c < OPUSLIN_V4_TARGET_DIM; c++) accum[dst + c] += w * yWin[src + c];
      }

      doneWork++;
      progress(doneWork, totalWork);
    }

    for (let i = 0; i < n; i++) {
      const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
      const off = i * OPUSLIN_V4_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V4_TARGET_DIM; c++) accum[off + c] *= inv;
    }

    return this.cfg.version >= 5
      ? decodeOpuslinV5Performance(score, accum, spans, features, globalTempoBias, cache.barFeatures, nBars, styleId)
      : decodeOpuslinV4Performance(score, accum, spans, features, globalTempoBias, cache.barFeatures, nBars);
  }
}
