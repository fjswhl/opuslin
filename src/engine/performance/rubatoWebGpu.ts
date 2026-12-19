/**
 * Dedicated zero-ONNX WebGPU (WGSL) inference engine for OpuslinRubato v3.
 *
 * Key architecture wins over generic onnxruntime-web:
 *   1. Zero 14–28 MB ORT WASM binary download; pure TypeScript + WGSL (~16 KB worker code).
 *   2. Flat pre-packed W8 per-channel binary (`rubato-wg`, ~10.1 MiB packed) uploaded into ONE
 *      contiguous GPUBuffer with zero protobuf parsing or graph compilation (< 20 ms cold start).
 *   3. Six fused WGSL compute kernels operating directly on [L, D] layout:
 *        - Tiled 32x32 register-blocked W8->F32 GEMM (`unpack4x8snorm` hardware unpack) with
 *          fused bias, SiLU, exact GELU, residual add, and AdaLN gated residual add.
 *        - Fused LayerNorm + Style-FiLM / AdaLN / SiLU (pre-baked 16-style FiLM tables!).
 *        - Fused Split-Half RoPE + Online FlashAttention (`head_dim = 32`, 8 KB shared mem,
 *          zero [H, L, L] global memory writes).
 *        - Fused GLU + DepthwiseConv1D (`k = 5, 7, 9, 15`) with ZERO transposes!
 *   4. Zero-waste graph execution:
 *        - Pre-computes `flow.ctx_proj(score_ctx)` ONCE before the 2-step Flow loop.
 *        - Entire Macro -> Encoder -> 2-step Flow pipeline stays 100% GPU-resident with ONE
 *          persistent GPUBindGroup, ONE dynamic uniform ring, and ONE tiny [L, 8] readback!
 */

import {
  decodeOpuslinV3Performance,
  extractOpuslinV3Features,
  OPUSLIN_V3_BAR_FEATURE_DIM,
  OPUSLIN_V3_FEATURE_DIM,
  OPUSLIN_V3_MACRO_COND_DIM,
  OPUSLIN_V3_MAX_BARS,
  OPUSLIN_V3_NUM_STYLES,
  OPUSLIN_V3_TARGET_DIM,
} from './opuslinPerformerV3';
import type { ModelScore, Performance, Progress } from './types';

const MAGIC_ORV3 = 0x3356524f;
const WINDOW_LEN = 512;
const WINDOW_STRIDE = 448;
const DEFAULT_TEMP = 0.70;
const DEFAULT_CFG_SCALE = 1.35;
const UNIFORM_STRIDE = 256; // WebGPU guaranteed minUniformBufferOffsetAlignment
const MAX_DISPATCH_SLOTS = 512;
const RESIDUAL_SCALE_V3 = [2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5] as const;

interface TensorDesc {
  off: number;
  len: number;
  dtype: 'f32' | 'i8';
  shape: number[];
  k_pad?: number;
}

interface Orv3Header {
  config: {
    d_macro: number;
    macro_layers: number;
    macro_heads: number;
    macro_ffn: number;
    macro_kernels: number[];
    d_model: number;
    enc_layers: number;
    enc_heads: number;
    enc_ffn: number;
    enc_kernels: number[];
    flow_layers: number;
    flow_heads: number;
    flow_ffn: number;
    flow_kernel: number;
    flow_ts: number[];
    residual_scale: number[];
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
// WGSL Shaders (100% WebGPU Core — zero optional extensions required!)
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

// Exact erf-based GELU (Abramowitz & Stegun 7.1.26, max error < 1.5e-7 vs PyTorch F.gelu)
fn gelu_exact(x: f32) -> f32 {
  let ax = abs(x) * 0.7071067811865475;
  let t = 1.0 / (1.0 + 0.3275911 * ax);
  let poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  let erfv = 1.0 - poly * exp(-ax * ax);
  let sgn = select(-1.0, 1.0, x >= 0.0);
  return 0.5 * x * (1.0 + sgn * erfv);
}
`;

// Shader 1: Bank-Conflict-Free 64x64 Register-Blocked W8 GEMM (128 threads/wg, 8x4 outputs/thread)
// Doubles arithmetic intensity (64x reuse of X and W!) and uses optional `shader-f16` LDS + dot4
// with full f32 accumulation when supported by the adapter!
function buildWgslW8Linear(useF16: boolean): string {
  const f16Enable = useF16 ? 'enable f16;\n' : '';
  const xVecType = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const castX = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const unpackW = useF16 ? 'vec4<f16>(unpack4x8snorm' : '(unpack4x8snorm';
  const dotExpr = (x: string, w: string) => (useF16 ? `f32(dot(${x}, ${w}))` : `dot(${x}, ${w})`);

  return /* wgsl */ `
${f16Enable}${WGSL_COMMON}

// Stride = 9 (padded from 8) eliminates 32-bank LDS conflicts on RDNA / NVIDIA / Apple GPUs!
var<workgroup> tileX: array<${xVecType}, 576>; // 64 rows x 9 vec4
var<workgroup> tileW: array<u32, 576>;         // 64 out_rows x 9 u32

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
  let lx = lid.x; // 0..15 -> 4 N cols each (64 total)
  let ly = lid.y; // 0..7  -> 8 M rows each (64 total)
  let tid = ly * 16u + lx; // 0..127

  var acc0 = vec4<f32>(0.0);
  var acc1 = vec4<f32>(0.0);
  var acc2 = vec4<f32>(0.0);
  var acc3 = vec4<f32>(0.0);
  var acc4 = vec4<f32>(0.0);
  var acc5 = vec4<f32>(0.0);
  var acc6 = vec4<f32>(0.0);
  var acc7 = vec4<f32>(0.0);

  let k_sub = tid & 7u;   // 0..7
  let r_base = tid >> 3u; // 0..15

  for (var kt = 0u; kt < K4; kt += 8u) {
    let kg = kt + k_sub;
    let k_valid = kg < K4;

    // 128 threads x 4 loads = 512 = 64 rows x 8 k_sub (100% coalesced!)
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

// Shader 2: Small FP32 Linear (head1, prior1, x_proj, flow.out_proj)
// Params: p0=M, p1=N, p2=K, p3=mode (0=raw, 1=macro_plan, 2=prior_to_mu, 3=add aux_off[M*N]),
//         p4=x_off, p5=out_off, p6=w_off (W), p7=b_off (W), p8=aux_off (A)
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
    // prior_to_mu_v3: [0..4 linear, 5..6 sigmoid, 7: 0.85 * sigmoid]
    if (n == 5u || n == 6u) {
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
// 1 workgroup (64 threads) per token m in [0, M)
// Params: p0=M, p1=D, p2=mode (0=LN, 1=LN+SiLU, 2=LN+StyleFiLM(W), 3=AdaLN(A no affine)),
//         p3=in_off (A), p4=out_off (A), p5=g_off (W), p6=b_off (W),
//         p7=mod_off (in W for mode=2, in A for mode=3), p8=add_src_off (if p9==1, LN(in + add_src))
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

// Shader 4: Register-Only 8x vec4 Split-Half RoPE + Online FlashAttention (head_dim = 32!)
// Pure f32 vec4 register math avoids f16->f32 inner-loop cast overhead on RDNA-2 while keeping
// all 8 query/output vectors strictly in hardware registers (zero scratch memory spill).
const WGSL_ROPE_FLASH_ATTN = /* wgsl */ `
${WGSL_COMMON}

var<workgroup> sK: array<vec4<f32>, 256>; // 32 keys x 8 vec4 (4 KB)
var<workgroup> sV: array<vec4<f32>, 256>; // 32 vals x 8 vec4 (4 KB)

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
  let tid = lid.x; // 0..63
  let q_idx = wgid.x * 64u + tid;
  let q_valid = q_idx < L;
  let qkv_stride = 3u * D;
  let h_off = h * 32u;
  let cos_off = U.p5;
  let sin_off = U.p6;

  // Load query [32] into 8 explicit vec4 registers (ZERO local scratch array!)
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

  let scale = 0.17677669529663687; // 1 / sqrt(32)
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

// Shader 5: Fused GLU + DepthwiseConv1D directly on [L, D] layout (ZERO transposes!)
// Params: p0=L, p1=D, p2=K (5/7/9/15), p3=ab_off (A [L, 2D]), p4=out_off (A [L, D]),
//         p5=dw_w_off (W [D, K]), p6=dw_b_off (W [D])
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
      let glu = a_val / (1.0 + exp(-b_val));
      acc += glu * wf(w_base + j);
    }
  }
  A[U.p4 + idx] = acc;
}
`;

// Shader 6: Utility GPU ops (pack bar_macro, mean-pool bar_ctx, gather note_macro, Euler step, finalize)
// op 0: pack bar_ctx[M,128] + macro_plan[M,4] -> bar_macro[M,132]
// op 1: mean-pool bar_ctx[M,128] -> pooled[128]
// op 2: gather note_macro[L,132] from bar_macro[M,132] using bidx[L] stored as f32 ints
// op 3: euler step x_t[i] += v[i] * f0 (dt)
// op 4: finalize y_out[L,8] from mu_c, mu_u, x_t, f0=cfgScale, p8=useCfg (0/1)
const WGSL_UTIL = /* wgsl */ `
${WGSL_COMMON}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let op = U.p0;

  if (op == 0u) {
    // Pack bar_ctx [M,128] (p2) + macro_plan [M,4] (p3) -> bar_macro [M,132] (p4)
    let M = U.p1;
    if (idx >= M * 132u) { return; }
    let m = idx / 132u;
    let c = idx % 132u;
    if (c < 128u) {
      A[U.p4 + idx] = A[U.p2 + m * 128u + c];
    } else {
      A[U.p4 + idx] = A[U.p3 + m * 4u + (c - 128u)];
    }
  } else if (op == 1u) {
    // Mean-pool bar_ctx [M,128] (p2) -> pooled [128] (p3)
    let M = U.p1;
    if (idx >= 128u) { return; }
    var acc = 0.0;
    for (var m = 0u; m < M; m++) {
      acc += A[U.p2 + m * 128u + idx];
    }
    A[U.p3 + idx] = acc / max(1.0, f32(M));
  } else if (op == 2u) {
    // Gather bar_macro [M,132] (p2) using note_bar_idx [L] (p3) -> note_macro [L,132] (p4)
    let L = U.p1;
    let M = U.p5;
    if (idx >= L * 132u) { return; }
    let l = idx / 132u;
    let c = idx % 132u;
    let b = min(M - 1u, u32(max(0.0, A[U.p3 + l])));
    A[U.p4 + idx] = A[U.p2 + b * 132u + c];
  } else if (op == 3u) {
    // Euler step: A[p2 + idx] += A[p3 + idx] * U.f0
    let count = U.p1;
    if (idx >= count) { return; }
    A[U.p2 + idx] = A[U.p2 + idx] + A[U.p3 + idx] * U.f0;
  } else if (op == 4u) {
    // Finalize y_out [L,8] (p5) from mu_c (p2), mu_u (p3), xt (p4), cfg=f0, useCfg=p6
    let L = U.p1;
    if (idx >= L * 8u) { return; }
    let c = idx % 8u;
    var mu_v = A[U.p2 + idx];
    if (U.p6 != 0u) {
      let mu_u = A[U.p3 + idx];
      mu_v = mu_u + U.f0 * (mu_v - mu_u);
      if (c == 5u || c == 6u) { mu_v = clamp(mu_v, 0.0, 1.0); }
      else if (c == 7u) { mu_v = clamp(mu_v, 0.0, 0.85); }
    }
    var scales = array<f32, 8>(2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5);
    var val = mu_v + A[U.p4 + idx] / scales[c];
    if (c == 0u) { val = clamp(val, -1.95, 1.95); }
    else if (c == 1u) { val = clamp(val, -1.45, 1.45); }
    else if (c == 2u) { val = clamp(val, -4.0, 4.0); }
    else if (c == 3u) { val = clamp(val, -5.0, 5.0); }
    else if (c == 4u) { val = clamp(val, -2.2, 1.4); }
    else if (c == 5u || c == 6u) {
      val = 0.65 * clamp(mu_v, 0.0, 1.0) + 0.35 * clamp(val, 0.0, 1.0);
    } else {
      val = 0.70 * clamp(mu_v, 0.0, 0.85) + 0.30 * clamp(val, 0.0, 0.85);
    }
    A[U.p5 + idx] = val;
  }
}
`;

// ============================================================================
// CPU Tiny Helpers (Flow AdaLN conditioning + Macro Tempo Bias head)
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
// Activation Arena Layout (in f32 elements inside ONE persistent GPUBuffer)
// ============================================================================

function alignF32(n: number): number {
  return (n + 63) & ~63;
}

const OFF_BAR_IN = 0;
const OFF_BAR_X = OFF_BAR_IN + alignF32(OPUSLIN_V3_MAX_BARS * OPUSLIN_V3_BAR_FEATURE_DIM);
const OFF_BAR_H = OFF_BAR_X + alignF32(OPUSLIN_V3_MAX_BARS * 128);
const OFF_BAR_T1 = OFF_BAR_H + alignF32(OPUSLIN_V3_MAX_BARS * 128);
const OFF_BAR_T2 = OFF_BAR_T1 + alignF32(OPUSLIN_V3_MAX_BARS * 384);
const OFF_BAR_PLAN = OFF_BAR_T2 + alignF32(OPUSLIN_V3_MAX_BARS * 256);
const OFF_BAR_POOL = OFF_BAR_PLAN + alignF32(OPUSLIN_V3_MAX_BARS * 4);
const OFF_BAR_MACRO_S0 = OFF_BAR_POOL + alignF32(128);
const OFF_BAR_MACRO_SK = OFF_BAR_MACRO_S0 + alignF32(OPUSLIN_V3_MAX_BARS * OPUSLIN_V3_MACRO_COND_DIM);

const OFF_NOTE_IN = OFF_BAR_MACRO_SK + alignF32(OPUSLIN_V3_MAX_BARS * OPUSLIN_V3_MACRO_COND_DIM); // padded K=80!
const OFF_NOTE_BIDX = OFF_NOTE_IN + alignF32(WINDOW_LEN * 80);
const OFF_NOTE_MACRO = OFF_NOTE_BIDX + alignF32(WINDOW_LEN);
const OFF_X = OFF_NOTE_MACRO + alignF32(WINDOW_LEN * OPUSLIN_V3_MACRO_COND_DIM);
const OFF_H = OFF_X + alignF32(WINDOW_LEN * 256);
const OFF_T1 = OFF_H + alignF32(WINDOW_LEN * 256);
const OFF_T2 = OFF_T1 + alignF32(WINDOW_LEN * 768);
const OFF_ENC_CTX = OFF_T2 + alignF32(WINDOW_LEN * 768);
const OFF_FLOW_CTX = OFF_ENC_CTX + alignF32(WINDOW_LEN * 256);
const OFF_MU_S0 = OFF_FLOW_CTX + alignF32(WINDOW_LEN * 256);
const OFF_MU_SK = OFF_MU_S0 + alignF32(WINDOW_LEN * OPUSLIN_V3_TARGET_DIM);
const OFF_XT = OFF_MU_SK + alignF32(WINDOW_LEN * OPUSLIN_V3_TARGET_DIM);
const OFF_V = OFF_XT + alignF32(WINDOW_LEN * OPUSLIN_V3_TARGET_DIM);
const OFF_Y_OUT = OFF_V + alignF32(WINDOW_LEN * OPUSLIN_V3_TARGET_DIM);
const OFF_FLOW_COND0 = OFF_Y_OUT + alignF32(WINDOW_LEN * OPUSLIN_V3_TARGET_DIM);
const OFF_FLOW_COND1 = OFF_FLOW_COND0 + alignF32(8192);
// 2 steps * (3 blocks * 2304 + final_ada 512 = 7424 floats) -> single GPUCommandBuffer per window!
const ACT_TOTAL_F32 = OFF_FLOW_COND1 + alignF32(8192);

interface CachedWindowGpu {
  muUncond: Float32Array | null;
  muStyled: Float32Array | null;
  flowCtxStyled: Float32Array | null;
  flowCtxUncond: Float32Array | null;
}

interface ScoreWebGpuCache {
  key: string;
  featuresPadded: Float32Array; // [N, 80] (cols 78..79 = 0 for aligned K=80 GEMM!)
  featuresRaw: Float32Array;    // [N, 78] for decode
  barFeatures: Float32Array;
  noteBarIdxF32: Float32Array;
  nBars: number;
  spans: Array<[number, number]>;
  windows: Array<[number, number]>;
  barMacroS0Ready: boolean;
  styledId: number;
  barMacroSkReady: boolean;
  styledTempoBias: number;
  winCache: CachedWindowGpu[];
}

export class RubatoWebGpuEngine {
  private device: GPUDevice;
  private cfg: Orv3Header['config'];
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

  // CPU-side tiny conditioning tensors (flow AdaLN + macro tempo_bias)
  private mSemb: Float32Array;
  private mTb0: CpuLinearF32;
  private mTb1: CpuLinearF32;
  private fTfreqs: Float32Array;
  private fTmlp0: CpuLinearF32;
  private fTmlp1: CpuLinearW8;
  private fSemb: Float32Array;
  private fCmlp0: CpuLinearF32;
  private fCmlp1: CpuLinearF32;
  private fBada: CpuLinearW8[];
  private fFada: CpuLinearW8;
  private condScratch = new Float32Array(8192);

  private scoreCache: ScoreWebGpuCache | null = null;
  private disposed = false;

  private constructor(
    device: GPUDevice,
    header: Orv3Header,
    blob: Uint8Array,
    dataOffset: number,
    useF16: boolean,
  ) {
    this.device = device;
    this.cfg = header.config;
    this.tensors = header.tensors;

    const rawWeights = blob.subarray(dataOffset);
    const alignedByteLen = (rawWeights.byteLength + 3) & ~3;

    this.weightsBuf = device.createBuffer({
      size: alignedByteLen,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(this.weightsBuf, 0, rawWeights.buffer, rawWeights.byteOffset, rawWeights.byteLength);

    this.actBuf = device.createBuffer({
      size: ACT_TOTAL_F32 * 4,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
    });

    this.uniBuf = device.createBuffer({
      size: MAX_DISPATCH_SLOTS * UNIFORM_STRIDE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    this.readBuf = device.createBuffer({
      size: Math.max(WINDOW_LEN * (256 + 32) * 4, OPUSLIN_V3_MAX_BARS * 132 * 4),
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
    this.pUtil = makePipe(WGSL_UTIL);

    this.bindGroup = device.createBindGroup({
      layout: bgl,
      entries: [
        { binding: 0, resource: { buffer: this.weightsBuf } },
        { binding: 1, resource: { buffer: this.actBuf } },
        { binding: 2, resource: { buffer: this.uniBuf, size: UNIFORM_STRIDE } },
      ],
    });

    // Extract tiny CPU-side conditioning views directly from rawWeights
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
    this.fTmlp0 = viewLinF32('f.tmlp0');
    this.fTmlp1 = viewLinW8('f.tmlp1');
    this.fSemb = viewF32('f.semb');
    this.fCmlp0 = viewLinF32('f.cmlp0');
    this.fCmlp1 = viewLinF32('f.cmlp1');
    this.fBada = [0, 1, 2].map((i) => viewLinW8(`f.b${i}.ada`));
    this.fFada = viewLinW8('f.fada');
  }

  static async create(blob: Uint8Array, onDeviceLost?: () => void): Promise<RubatoWebGpuEngine> {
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
    if (dv.getUint32(0, true) !== MAGIC_ORV3) throw new Error('Invalid ORV3 weight header');
    const headerLen = dv.getUint32(8, true);
    const dataOffset = dv.getUint32(12, true);
    const headerJson = new TextDecoder().decode(blob.subarray(16, 16 + headerLen));
    const header = JSON.parse(headerJson) as Orv3Header;

    return new RubatoWebGpuEngine(device, header, blob, dataOffset, useF16);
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
    p0: number, p1: number, p2 = 0, p3 = 0, p4 = 0, p5 = 0, p6 = 0, f0 = 0,
  ) {
    const uOff = this.pushUniform(p0, p1, p2, p3, p4, p5, p6, 0, 0, 0, 0, 0, f0);
    pass.setPipeline(this.pUtil);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(count / 64), 1, 1);
  }

  private encodeMacroPass(pass: GPUComputePassEncoder, M: number, styleId: number, outBarMacroOff: number) {
    const D = 128;
    const H = 4;
    const kernels = this.cfg.macro_kernels;

    this.dispW8(pass, 'm.in0', M, OFF_BAR_IN, OFF_BAR_H, 0);
    this.dispLN(pass, M, D, 1, OFF_BAR_H, OFF_BAR_T1, 'm.in_ln'); // LN + SiLU
    this.dispW8(pass, 'm.in1', M, OFF_BAR_T1, OFF_BAR_X, 0);

    for (let i = 0; i < this.cfg.macro_layers; i++) {
      const p = `m.b${i}`;
      const filmOff = this.u32Off(`${p}.film`) + styleId * 2 * D;
      this.dispLN(pass, M, D, 2, OFF_BAR_X, OFF_BAR_H, `${p}.ln1`, filmOff);
      this.dispW8(pass, `${p}.qkv`, M, OFF_BAR_H, OFF_BAR_T1, 0);
      this.dispAttn(pass, M, D, H, OFF_BAR_T1, OFF_BAR_T2);
      this.dispW8(pass, `${p}.out`, M, OFF_BAR_T2, OFF_BAR_X, 3); // residual add

      this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, `${p}.ln2`);
      this.dispW8(pass, `${p}.pw1`, M, OFF_BAR_H, OFF_BAR_T1, 0);
      this.dispDw(pass, `${p}.dw`, M, D, kernels[i], OFF_BAR_T1, OFF_BAR_T2);
      this.dispLN(pass, M, D, 1, OFF_BAR_T2, OFF_BAR_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, M, OFF_BAR_H, OFF_BAR_X, 3);

      this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, `${p}.ln3`);
      this.dispW8(pass, `${p}.ff1`, M, OFF_BAR_H, OFF_BAR_T1, 2); // exact GELU
      this.dispW8(pass, `${p}.ff2`, M, OFF_BAR_T1, OFF_BAR_X, 3);
    }

    this.dispLN(pass, M, D, 0, OFF_BAR_X, OFF_BAR_H, 'm.fln'); // bar_ctx in OFF_BAR_H
    this.dispW8(pass, 'm.head0', M, OFF_BAR_H, OFF_BAR_T1, 1); // SiLU
    this.dispF32(pass, 'm.head1', M, OFF_BAR_T1, OFF_BAR_PLAN, 1); // macro_raw_to_plan
    this.dispUtil(pass, M * 132, 0, M, OFF_BAR_H, OFF_BAR_PLAN, outBarMacroOff);
    this.dispUtil(pass, 128, 1, M, OFF_BAR_H, OFF_BAR_POOL);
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
    const D = 256;
    const H = 8;
    const kernels = this.cfg.enc_kernels;

    // Gather per-note bar_macro [L, 132] directly on GPU!
    this.dispUtil(pass, L * 132, 2, L, barMacroOff, OFF_NOTE_BIDX, OFF_NOTE_MACRO, M);

    // in_proj(features) + macro_in_proj(note_macro)
    this.dispW8(pass, 'e.in0', L, OFF_NOTE_IN, OFF_H, 0);
    this.dispLN(pass, L, D, 1, OFF_H, OFF_T1, 'e.in_ln'); // LN + SiLU
    this.dispW8(pass, 'e.in1', L, OFF_T1, OFF_X, 0);
    this.dispW8(pass, 'e.min', L, OFF_NOTE_MACRO, OFF_X, 3); // + macro_in_proj

    const midIdx = this.cfg.enc_layers >> 1;
    for (let i = 0; i < this.cfg.enc_layers; i++) {
      if (i === midIdx) {
        this.dispW8(pass, 'e.mmid', L, OFF_NOTE_MACRO, OFF_X, 3);
      }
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
      this.dispW8(pass, `${p}.ff1`, L, OFF_H, OFF_T1, 2); // exact GELU
      this.dispW8(pass, `${p}.ff2`, L, OFF_T1, OFF_X, 3);
    }

    // ctx = final_norm(x + macro_out_proj(note_macro))
    this.dispW8(pass, 'e.mout', L, OFF_NOTE_MACRO, OFF_X, 3);
    this.dispLN(pass, L, D, 0, OFF_X, OFF_ENC_CTX, 'e.fln');

    // prior_to_mu(prior_head(ctx))
    this.dispW8(pass, 'e.p0', L, OFF_ENC_CTX, OFF_T1, 1); // SiLU
    this.dispF32(pass, 'e.p1', L, OFF_T1, outMuOff, 2);   // prior_to_mu_v3

    // Pre-compute flow.ctx_proj(score_ctx) ONCE (reused across all Flow ODE steps!)
    if (computeFlowCtx) {
      this.dispW8(pass, 'f.cproj', L, OFF_ENC_CTX, OFF_FLOW_CTX, 0);
    }
  }

  private computeFlowCondCpu(tVal: number, styleId: number, cfgScale: number): Float32Array {
    // 1. SinusoidalTimestepEmbed(t)
    const sinIn = new Float32Array(64);
    const twoPi = 2.0 * Math.PI;
    for (let i = 0; i < 32; i++) {
      const a = tVal * this.fTfreqs[i] * twoPi;
      sinIn[i] = Math.sin(a);
      sinIn[32 + i] = Math.cos(a);
    }
    const tHid = new Float32Array(256);
    const tEmb = new Float32Array(256);
    cpuMatvecF32(this.fTmlp0, sinIn, tHid, true);
    cpuMatvecW8(this.fTmlp1, tHid, tEmb);

    // 2. cfg_mlp(cfgScale - 1.0)
    const cfgIn = new Float32Array([cfgScale - 1.0]);
    const cfgHid = new Float32Array(128);
    const cfgEmb = new Float32Array(256);
    cpuMatvecF32(this.fCmlp0, cfgIn, cfgHid, true);
    cpuMatvecF32(this.fCmlp1, cfgHid, cfgEmb, false);

    // 3. cond_emb = tEmb + style_emb[styleId] + cfgEmb -> SiLU(cond_emb)
    const condSilu = new Float32Array(256);
    const sBase = styleId * 256;
    for (let i = 0; i < 256; i++) {
      condSilu[i] = cpuSilu(tEmb[i] + this.fSemb[sBase + i] + cfgEmb[i]);
    }

    // 4. Compute all 3 blocks' AdaLN (3 * 2304) + final_ada (512) -> 7424 floats
    for (let b = 0; b < 3; b++) {
      cpuMatvecW8(this.fBada[b], condSilu, this.condScratch.subarray(b * 2304, (b + 1) * 2304));
    }
    cpuMatvecW8(this.fFada, condSilu, this.condScratch.subarray(3 * 2304, 3 * 2304 + 512));
    return this.condScratch.subarray(0, 3 * 2304 + 512);
  }

  private encodeFlowStepPass(pass: GPUComputePassEncoder, L: number, dt: number, condOff: number) {
    const D = 256;
    const H = 8;

    // h = x_proj(x_t) + flow_ctx (already pre-computed ONCE!)
    this.dispF32(pass, 'f.xproj', L, OFF_XT, OFF_X, 3, OFF_FLOW_CTX);

    for (let i = 0; i < this.cfg.flow_layers; i++) {
      const p = `f.b${i}`;
      const cBase = condOff + i * 2304;
      // chunk(9, 256): s1(0), sc1(256), g1(512), s2(768), sc2(1024), g2(1280), s3(1536), sc3(1792), g3(2048)
      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 0);
      this.dispW8(pass, `${p}.qkv`, L, OFF_H, OFF_T1, 0);
      this.dispAttn(pass, L, D, H, OFF_T1, OFF_T2);
      this.dispW8(pass, `${p}.out`, L, OFF_T2, OFF_X, 4, cBase + 512); // gated residual add!

      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 768);
      this.dispW8(pass, `${p}.pw1`, L, OFF_H, OFF_T1, 0);
      this.dispDw(pass, `${p}.dw`, L, D, this.cfg.flow_kernel, OFF_T1, OFF_T2);
      this.dispLN(pass, L, D, 1, OFF_T2, OFF_H, `${p}.cln`);
      this.dispW8(pass, `${p}.pw2`, L, OFF_H, OFF_X, 4, cBase + 1280);

      this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, cBase + 1536);
      this.dispW8(pass, `${p}.ff1`, L, OFF_H, OFF_T1, 2); // exact GELU
      this.dispW8(pass, `${p}.ff2`, L, OFF_T1, OFF_X, 4, cBase + 2048);
    }

    const fAdaOff = condOff + 3 * 2304;
    this.dispLN(pass, L, D, 3, OFF_X, OFF_H, null, fAdaOff);
    this.dispF32(pass, 'f.out', L, OFF_H, OFF_V, 0);
    if (dt > 0) {
      this.dispUtil(pass, L * OPUSLIN_V3_TARGET_DIM, 3, L * OPUSLIN_V3_TARGET_DIM, OFF_XT, OFF_V, 0, 0, 0, dt);
    }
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
    const tbIn = new Float32Array(256);
    tbIn.set(pooledBarCtx, 0);
    tbIn.set(this.mSemb.subarray(styleId * 128, (styleId + 1) * 128), 128);
    const hid = new Float32Array(64);
    const out = new Float32Array(1);
    cpuMatvecF32(this.mTb0, tbIn, hid, true);
    cpuMatvecF32(this.mTb1, hid, out, false);
    return 0.16 * Math.tanh(out[0]);
  }

  /**
   * Diagnostic raw tensor runner for exact layer-by-layer PyTorch W8 parity verification!
   */
  async runRawParity(
    barFeatures: Float32Array,
    M: number,
    features78: Float32Array,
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
    v0: Float32Array;
    v1: Float32Array;
    xtEnd: Float32Array;
  }> {
    const fPad = new Float32Array(L * 80);
    for (let i = 0; i < L; i++) fPad.set(features78.subarray(i * 78, i * 78 + 78), i * 80);
    const bidxF = new Float32Array(L);
    for (let i = 0; i < L; i++) bidxF[i] = noteBarIdx[i];

    this.device.queue.writeBuffer(this.actBuf, OFF_BAR_IN * 4, barFeatures.buffer, barFeatures.byteOffset, M * 36 * 4);
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_IN * 4, fPad);
    this.device.queue.writeBuffer(this.actBuf, OFF_NOTE_BIDX * 4, bidxF);
    this.device.queue.writeBuffer(this.actBuf, OFF_XT * 4, x0.buffer, x0.byteOffset, L * 8 * 4);

    // 1. Macro + Encoder (uncond + styled)
    this.uniSlot = 0;
    const cmd1 = this.device.createCommandEncoder();
    const pass1 = cmd1.beginComputePass();
    this.encodeMacroPass(pass1, M, 0, OFF_BAR_MACRO_S0);
    this.encodeScoreEncoderPass(pass1, L, M, 0, OFF_BAR_MACRO_S0, OFF_MU_S0, false);
    this.encodeMacroPass(pass1, M, styleId, OFF_BAR_MACRO_SK);
    this.encodeScoreEncoderPass(pass1, L, M, styleId, OFF_BAR_MACRO_SK, OFF_MU_SK, true);
    pass1.end();
    this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));
    this.device.queue.submit([cmd1.finish()]);

    const barMacro = await this.readActSlice(OFF_BAR_MACRO_SK, M * 132);
    const pooled = await this.readActSlice(OFF_BAR_POOL, 128);
    const tempoBias = this.computeGlobalTempoBias(pooled, styleId);
    const scoreCtx = await this.readActSlice(OFF_ENC_CTX, L * 256);
    const muStyled = await this.readActSlice(OFF_MU_SK, L * 8);
    const muUncond = await this.readActSlice(OFF_MU_S0, L * 8);

    // 2. Two-step Flow
    const ts2 = this.cfg.flow_ts;
    const cond0 = this.computeFlowCondCpu(ts2[0], styleId, cfgScale);
    this.device.queue.writeBuffer(this.actBuf, OFF_FLOW_COND0 * 4, cond0.buffer, cond0.byteOffset, cond0.byteLength);
    this.uniSlot = 0;
    const cmd2 = this.device.createCommandEncoder();
    const pass2 = cmd2.beginComputePass();
    this.encodeFlowStepPass(pass2, L, ts2[1] - ts2[0], OFF_FLOW_COND0);
    pass2.end();
    this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));
    this.device.queue.submit([cmd2.finish()]);
    const v0 = await this.readActSlice(OFF_V, L * 8);

    const cond1 = this.computeFlowCondCpu(ts2[1], styleId, cfgScale);
    this.device.queue.writeBuffer(this.actBuf, OFF_FLOW_COND1 * 4, cond1.buffer, cond1.byteOffset, cond1.byteLength);
    this.uniSlot = 0;
    const cmd3 = this.device.createCommandEncoder();
    const pass3 = cmd3.beginComputePass();
    this.encodeFlowStepPass(pass3, L, ts2[2] - ts2[1], OFF_FLOW_COND1);
    pass3.end();
    this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));
    this.device.queue.submit([cmd3.finish()]);
    const v1 = await this.readActSlice(OFF_V, L * 8);
    const xtEnd = await this.readActSlice(OFF_XT, L * 8);

    return { barMacro, tempoBias, scoreCtx, muStyled, muUncond, v0, v1, xtEnd };
  }

  private getOrBuildScoreCache(score: ModelScore): ScoreWebGpuCache {
    const notes = score.notes;
    let h1 = 0x811c9dc5;
    let h2 = 0x811c9dc5;
    const mix = (v: number) => {
      const x = Math.round(v * 1000) | 0;
      h1 = Math.imul(h1 ^ x, 0x01000193);
      h2 = Math.imul(h2 ^ (x + 0x9e3779b9), 0x01000193);
    };
    mix(notes.length);
    for (let i = 0; i < score.composer.length; i++) mix(score.composer.charCodeAt(i));
    for (let i = 0; i < notes.length; i++) {
      const nt = notes[i];
      mix(nt.p); mix(nt.quarter); mix(nt.length); mix(nt.bpm);
      mix(nt.dynamic); mix(nt.voice); mix(nt.barStart ?? 0);
      mix(nt.notation.length * 17 + nt.slurBeam.length);
    }
    const key = `wg3:${notes.length}:${h1 >>> 0}:${h2 >>> 0}`;
    if (this.scoreCache && this.scoreCache.key === key) return this.scoreCache;

    const { features, barFeatures, noteBarIdx, nBars, spans } = extractOpuslinV3Features(score);
    const n = notes.length;
    const featuresPadded = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) {
      featuresPadded.set(features.subarray(i * OPUSLIN_V3_FEATURE_DIM, (i + 1) * OPUSLIN_V3_FEATURE_DIM), i * 80);
    }
    const noteBarIdxF32 = new Float32Array(n);
    for (let i = 0; i < n; i++) noteBarIdxF32[i] = noteBarIdx[i];

    const windows: Array<[number, number]> = [];
    if (n <= WINDOW_LEN) {
      windows.push([0, n]);
    } else {
      for (let start = 0; start < n; start += WINDOW_STRIDE) {
        const end = Math.min(n, start + WINDOW_LEN);
        windows.push([start, end]);
        if (end === n) break;
      }
    }

    // Upload whole-piece bar features ONCE per score!
    this.device.queue.writeBuffer(
      this.actBuf,
      OFF_BAR_IN * 4,
      barFeatures.buffer,
      barFeatures.byteOffset,
      nBars * OPUSLIN_V3_BAR_FEATURE_DIM * 4,
    );

    this.scoreCache = {
      key,
      featuresPadded,
      featuresRaw: features,
      barFeatures,
      noteBarIdxF32,
      nBars,
      spans,
      windows,
      barMacroS0Ready: false,
      styledId: -1,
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
    opts?: { styleId?: number; temp?: number; cfgScale?: number },
  ): Promise<Performance> {
    const styleId = Math.max(0, Math.min(OPUSLIN_V3_NUM_STYLES - 1, Math.round(opts?.styleId ?? 0)));
    const temp = opts?.temp ?? DEFAULT_TEMP;
    const cfgScale = styleId > 0 ? Math.max(1.0, Math.min(1.65, opts?.cfgScale ?? DEFAULT_CFG_SCALE)) : 1.0;
    const useCfg = styleId > 0 && cfgScale > 1.01;

    const n = score.notes.length;
    const cache = this.getOrBuildScoreCache(score);
    const { featuresPadded, featuresRaw, noteBarIdxF32, nBars, spans, windows } = cache;

    if (styleId > 0 && cache.styledId !== styleId) {
      cache.styledId = styleId;
      cache.barMacroSkReady = false;
      cache.styledTempoBias = 0;
      for (const wc of cache.winCache) {
        wc.muStyled = null;
        wc.flowCtxStyled = null;
      }
    }

    const noise = new Float32Array(n * OPUSLIN_V3_TARGET_DIM);
    for (let i = 0; i < noise.length; i++) noise[i] = normal() * temp;

    const accum = new Float32Array(n * OPUSLIN_V3_TARGET_DIM);
    const weightSum = new Float32Array(n);
    const ts2 = this.cfg.flow_ts;
    const totalWork = 1 + windows.length;
    let doneWork = 0;

    // 0. Run Macro Encoder ONCE per score/style (stays 100% GPU-resident!)
    const needMacroS0 = (styleId === 0 || useCfg) && !cache.barMacroS0Ready;
    const needMacroSk = styleId > 0 && !cache.barMacroSkReady;
    if (needMacroS0 || needMacroSk) {
      this.uniSlot = 0;
      const cmd = this.device.createCommandEncoder();
      const pass = cmd.beginComputePass();
      if (needMacroS0) this.encodeMacroPass(pass, nBars, 0, OFF_BAR_MACRO_S0);
      if (needMacroSk) this.encodeMacroPass(pass, nBars, styleId, OFF_BAR_MACRO_SK);
      pass.end();
      this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));
      this.device.queue.submit([cmd.finish()]);
      if (needMacroS0) cache.barMacroS0Ready = true;
      if (needMacroSk) {
        const pooled = await this.readActSlice(OFF_BAR_POOL, 128);
        cache.styledTempoBias = this.computeGlobalTempoBias(pooled, styleId);
        cache.barMacroSkReady = true;
      }
    }
    const globalTempoBias = styleId > 0 ? cache.styledTempoBias : 0.0;
    doneWork++;
    progress(doneWork, totalWork);

    // Pre-compute BOTH Flow step AdaLN conditioning tables ONCE for the entire piece and upload ONCE!
    const condStep0 = this.computeFlowCondCpu(ts2[0], styleId, cfgScale).slice();
    const condStep1 = this.computeFlowCondCpu(ts2[1], styleId, cfgScale).slice();
    this.device.queue.writeBuffer(this.actBuf, OFF_FLOW_COND0 * 4, condStep0);
    this.device.queue.writeBuffer(this.actBuf, OFF_FLOW_COND1 * 4, condStep1);
    const dt0 = ts2[1] - ts2[0];
    const dt1 = ts2[2] - ts2[1];

    // 1. Run each 512-note window 100% GPU-resident in ONE single GPUCommandBuffer + ONE mapAsync!
    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      const wc = cache.winCache[wIdx];

      const needEncS0 = (styleId === 0 || useCfg) && !wc.muUncond;
      const needEncSk = styleId > 0 && !wc.muStyled;
      const needFlowCtx = styleId === 0 ? !wc.flowCtxUncond : !wc.flowCtxStyled;

      // Upload window inputs only if encoder needs to run
      if (needEncS0 || needEncSk) {
        this.device.queue.writeBuffer(
          this.actBuf, OFF_NOTE_IN * 4,
          featuresPadded.buffer, featuresPadded.byteOffset + start * 80 * 4, L * 80 * 4,
        );
        this.device.queue.writeBuffer(
          this.actBuf, OFF_NOTE_BIDX * 4,
          noteBarIdxF32.buffer, noteBarIdxF32.byteOffset + start * 4, L * 4,
        );
      }

      // Upload cached flow_ctx / mu when encoder is skipped (instant style/seed cache hit!)
      if (!needFlowCtx) {
        const cachedFctx = styleId === 0 ? wc.flowCtxUncond! : wc.flowCtxStyled!;
        this.device.queue.writeBuffer(this.actBuf, OFF_FLOW_CTX * 4, cachedFctx.buffer, cachedFctx.byteOffset, cachedFctx.byteLength);
      }
      if (!needEncS0 && wc.muUncond) {
        this.device.queue.writeBuffer(this.actBuf, OFF_MU_S0 * 4, wc.muUncond.buffer, wc.muUncond.byteOffset, wc.muUncond.byteLength);
      }
      if (!needEncSk && wc.muStyled) {
        this.device.queue.writeBuffer(this.actBuf, OFF_MU_SK * 4, wc.muStyled.buffer, wc.muStyled.byteOffset, wc.muStyled.byteLength);
      }

      // Upload noise x_0
      this.device.queue.writeBuffer(
        this.actBuf, OFF_XT * 4,
        noise.buffer, noise.byteOffset + start * OPUSLIN_V3_TARGET_DIM * 4, L * OPUSLIN_V3_TARGET_DIM * 4,
      );

      // Submit Encoder (if needed) + Flow Step 0 + Flow Step 1 + Finalize + Staging Copy in ONE single command buffer!
      this.uniSlot = 0;
      const cmd = this.device.createCommandEncoder();
      const pass = cmd.beginComputePass();
      if (needEncS0) {
        this.encodeScoreEncoderPass(pass, L, nBars, 0, OFF_BAR_MACRO_S0, OFF_MU_S0, styleId === 0);
      }
      if (needEncSk) {
        this.encodeScoreEncoderPass(pass, L, nBars, styleId, OFF_BAR_MACRO_SK, OFF_MU_SK, true);
      }
      this.encodeFlowStepPass(pass, L, dt0, OFF_FLOW_COND0);
      this.encodeFlowStepPass(pass, L, dt1, OFF_FLOW_COND1);
      const activeMuOff = styleId === 0 ? OFF_MU_S0 : OFF_MU_SK;
      this.dispUtil(pass, L * 8, 4, L, activeMuOff, OFF_MU_S0, OFF_XT, OFF_Y_OUT, useCfg ? 1 : 0, cfgScale);
      pass.end();

      // Pack ALL required readbacks into ONE contiguous staging copy -> ONE single mapAsync!
      let rBytes = 0;
      const yBytes = L * OPUSLIN_V3_TARGET_DIM * 4;
      cmd.copyBufferToBuffer(this.actBuf, OFF_Y_OUT * 4, this.readBuf, rBytes, yBytes);
      const yOffR = rBytes;
      rBytes += yBytes;

      let mu0OffR = -1;
      if (needEncS0) {
        mu0OffR = rBytes;
        cmd.copyBufferToBuffer(this.actBuf, OFF_MU_S0 * 4, this.readBuf, rBytes, yBytes);
        rBytes += yBytes;
      }
      let muKOffR = -1;
      if (needEncSk) {
        muKOffR = rBytes;
        cmd.copyBufferToBuffer(this.actBuf, OFF_MU_SK * 4, this.readBuf, rBytes, yBytes);
        rBytes += yBytes;
      }
      let fctxOffR = -1;
      const fctxBytes = L * 256 * 4;
      if ((needEncS0 && styleId === 0) || needEncSk) {
        fctxOffR = rBytes;
        cmd.copyBufferToBuffer(this.actBuf, OFF_FLOW_CTX * 4, this.readBuf, rBytes, fctxBytes);
        rBytes += fctxBytes;
      }

      this.device.queue.writeBuffer(this.uniBuf, 0, this.uniCpu.subarray(0, (this.uniSlot * UNIFORM_STRIDE) / 4));
      this.device.queue.submit([cmd.finish()]);

      await this.readBuf.mapAsync(GPUMapMode.READ, 0, rBytes);
      const mapped = this.readBuf.getMappedRange(0, rBytes);
      const yWin = new Float32Array(mapped, yOffR, L * OPUSLIN_V3_TARGET_DIM).slice();
      if (mu0OffR >= 0) wc.muUncond = new Float32Array(mapped, mu0OffR, L * OPUSLIN_V3_TARGET_DIM).slice();
      if (muKOffR >= 0) wc.muStyled = new Float32Array(mapped, muKOffR, L * OPUSLIN_V3_TARGET_DIM).slice();
      if (fctxOffR >= 0) {
        const fc = new Float32Array(mapped, fctxOffR, L * 256).slice();
        if (styleId === 0) wc.flowCtxUncond = fc;
        else wc.flowCtxStyled = fc;
      }
      this.readBuf.unmap();

      // Hann-blend overlapping window margins
      const hasLeft = wIdx > 0;
      const hasRight = wIdx + 1 < windows.length;
      const overlap = WINDOW_LEN - WINDOW_STRIDE;
      for (let i = 0; i < L; i++) {
        let w = 1.0;
        if (hasLeft && i < overlap) {
          w = 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / overlap);
        } else if (hasRight && i >= L - overlap) {
          const dist = L - i - 0.5;
          w = 0.5 - 0.5 * Math.cos((Math.PI * dist) / overlap);
        }
        const gIdx = start + i;
        weightSum[gIdx] += w;
        const dstOff = gIdx * OPUSLIN_V3_TARGET_DIM;
        const srcOff = i * OPUSLIN_V3_TARGET_DIM;
        for (let c = 0; c < OPUSLIN_V3_TARGET_DIM; c++) {
          accum[dstOff + c] += w * yWin[srcOff + c];
        }
      }

      doneWork++;
      progress(doneWork, totalWork);
    }

    for (let i = 0; i < n; i++) {
      const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
      const off = i * OPUSLIN_V3_TARGET_DIM;
      for (let c = 0; c < OPUSLIN_V3_TARGET_DIM; c++) accum[off + c] *= inv;
    }

    return decodeOpuslinV3Performance(score, accum, spans, featuresRaw, globalTempoBias);
  }
}

export { RESIDUAL_SCALE_V3 };
