/// <reference types="@webgpu/types" />
/**
 * High-throughput Batched Q4_32 Pure-WGSL WebGPU Engine for MuScriptor-small.
 *
 * Key optimizations for integrated & mobile GPUs:
 * - Q4_32 weight quantization (~58 MB total) -> ~4x smaller than FP16, ~2x less VRAM traffic than Q8.
 * - Multi-chunk batched decoding (B = 4 on mobile / B = 8 on desktop):
 *   reads weights ONCE per step for B audio chunks simultaneously, amortizing
 *   both VRAM bandwidth AND per-dispatch GPU barriers by Bx!
 * - Fused `write_kv_and_attn_decode` with ZERO barriers inside the Q·K loop.
 * - 8-step GPU chaining per submit -> up to 64 tokens per single queue.submit + readback!
 */

const f32ScratchBuf = new ArrayBuffer(4);
const f32Scratch = new Float32Array(f32ScratchBuf);
const f32ScratchU32 = new Uint32Array(f32ScratchBuf);

function float16ToFloat32(u16: Uint16Array): Float32Array {
  const out = new Float32Array(u16.length);
  for (let i = 0; i < u16.length; i++) {
    const h = u16[i];
    const sign = (h & 0x8000) << 16;
    let exp = (h >> 10) & 0x1f;
    let frac = h & 0x03ff;
    let bits: number;
    if (exp === 0) {
      if (frac === 0) {
        bits = sign;
      } else {
        exp = 1;
        while ((frac & 0x0400) === 0) { frac <<= 1; exp--; }
        frac &= 0x03ff;
        bits = sign | ((exp + (127 - 15)) << 23) | (frac << 13);
      }
    } else if (exp === 31) {
      bits = sign | 0x7f800000 | (frac << 13);
    } else {
      bits = sign | ((exp + (127 - 15)) << 23) | (frac << 13);
    }
    f32ScratchU32[0] = bits;
    out[i] = f32Scratch[0];
  }
  return out;
}

export const MAX_SEQ = 1536;    // ~504 prefill + up to 960 generated tokens per 5s chunk
export const MAX_PREFILL = 560;
export const DECODE_CHAIN = 16;
const UNIFORM_STRIDE = 256;
const N_FFT = 2048;
const HALF_FFT = 1024;
const N_FREQS = 1025;
const HOP_LENGTH = 160;
const N_MELS = 512;
const N_FRAMES = 501;
const EPS = 1e-6;

export interface WgpuQ4Meta {
  model: string;
  dim: number;
  num_layers: number;
  num_heads: number;
  head_dim: number;
  ffn_dim: number;
  card: number;
  initial_token_id: number;
  eos_token_id: number;
  total_bytes: number;
  global_bytes: number;
  layers: Array<{ start: number; bytes: number }>;
  tensors: Record<string, { offset: number; bytes: number; shape: number[]; dtype: string }>;
}

// ---------------------------------------------------------------------------
// Fast 2048-point Radix-2 FFT
// ---------------------------------------------------------------------------

const BIT_REV = new Uint16Array(N_FFT);
{
  let j = 0;
  for (let i = 0; i < N_FFT; i++) {
    BIT_REV[i] = j;
    let bit = N_FFT >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j |= bit;
  }
}
const COS_TABLE = new Float32Array(HALF_FFT);
const SIN_TABLE = new Float32Array(HALF_FFT);
for (let i = 0; i < HALF_FFT; i++) {
  const angle = (-2 * Math.PI * i) / N_FFT;
  COS_TABLE[i] = Math.cos(angle);
  SIN_TABLE[i] = Math.sin(angle);
}

function fft2048(re: Float32Array, im: Float32Array): void {
  for (let i = 0; i < N_FFT; i++) {
    const j = BIT_REV[i];
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= N_FFT; len <<= 1) {
    const half = len >> 1;
    const step = N_FFT / len;
    for (let i = 0; i < N_FFT; i += len) {
      for (let k = 0; k < half; k++) {
        const twIdx = k * step;
        const wr = COS_TABLE[twIdx];
        const wi = SIN_TABLE[twIdx];
        const uIdx = i + k;
        const vIdx = uIdx + half;
        const vr = re[vIdx] * wr - im[vIdx] * wi;
        const vi = re[vIdx] * wi + im[vIdx] * wr;
        re[vIdx] = re[uIdx] - vr;
        im[vIdx] = im[uIdx] - vi;
        re[uIdx] += vr;
        im[uIdx] += vi;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// WGSL Shaders (100% core WGSL 1.0)
// ---------------------------------------------------------------------------

const WGSL_COMMON = /* wgsl */ `
struct StepParams {
  pos: u32,          // current sequence start position
  t_q: u32,          // query length (1 for decode, seqLen for prefill)
  batch: u32,        // active batch size (1..8) for decode, or kv_slot index for prefill
  row_offset: u32,   // row offset (e.g. seqLen - 1 for prefill final norm)
  tok_read: u32,     // step slot to read token from (offset = tok_read * batch + b)
  tok_write: u32,    // step slot to write token to  (offset = tok_write * batch + b)
  _pad0: u32,
  _pad1: u32,
};

struct MatParams {
  M: u32,            // batch size (decode) or seqLen (prefill)
  N: u32,            // output dim
  K: u32,            // input dim
  out_row_offset: u32,
};

fn erf_approx(x: f32) -> f32 {
  let sign = select(-1.0, 1.0, x >= 0.0);
  let ax = abs(x);
  let t = 1.0 / (1.0 + 0.3275911 * ax);
  let y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-ax * ax);
  return sign * y;
}

fn gelu_exact(x: f32) -> f32 {
  return 0.5 * x * (1.0 + erf_approx(x * 0.7071067811865475));
}
`;

function buildEmbedPosWgsl(dim: number): string {
  const half = dim / 2;
  const halfM1 = (half - 1).toFixed(1);
  return /* wgsl */ `
${WGSL_COMMON}

@group(0) @binding(0) var<uniform> sp: StepParams;
@group(1) @binding(0) var<storage, read> tok_emb: array<u32>; // [1394, HALF_DIM] f16x2
@group(1) @binding(1) var<storage, read> tokens: array<u32>;
@group(1) @binding(2) var<storage, read_write> out_x: array<f32>;

@compute @workgroup_size(256)
fn embed_next_token_batch(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>,
) {
  let half_d = gid.x;
  let b = wid.y;
  if (half_d >= ${half}u || b >= sp.batch) { return; }

  let tok = tokens[sp.tok_read * sp.batch + b];
  let p = f32(sp.pos);
  let v = unpack2x16float(tok_emb[tok * ${half}u + half_d]);

  let d0 = half_d * 2u;
  let d1 = d0 + 1u;
  let k0 = select(d0 - ${half}u, d0, d0 < ${half}u);
  let k1 = select(d1 - ${half}u, d1, d1 < ${half}u);
  let a0 = p / pow(10000.0, f32(k0) / ${halfM1});
  let a1 = p / pow(10000.0, f32(k1) / ${halfM1});
  let pe0 = select(sin(a0), cos(a0), d0 < ${half}u);
  let pe1 = select(sin(a1), cos(a1), d1 < ${half}u);

  let base_out = b * ${dim}u;
  out_x[base_out + d0] = v.x + pe0;
  out_x[base_out + d1] = v.y + pe1;
}

@compute @workgroup_size(256)
fn add_pos_prefill(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>,
) {
  let row = wid.y;
  let d = gid.x;
  if (d >= ${dim}u || row >= sp.t_q) { return; }
  let p = f32(sp.pos + row);
  let k = select(d - ${half}u, d, d < ${half}u);
  let a = p / pow(10000.0, f32(k) / ${halfM1});
  let pe = select(sin(a), cos(a), d < ${half}u);
  out_x[row * ${dim}u + d] += pe;
}
`;
}

function buildLayerNormWgsl(dim: number, useDirectSubgroup32: boolean): string {
  const dim4 = dim / 4;
  if (useDirectSubgroup32) {
    return /* wgsl */ `enable subgroups;
${WGSL_COMMON}

@group(0) @binding(0) var<uniform> sp: StepParams;
@group(1) @binding(0) var<storage, read> x_in: array<vec4<f32>>;
@group(1) @binding(1) var<storage, read> w: array<vec4<f32>>;
@group(1) @binding(2) var<storage, read> b: array<vec4<f32>>;
@group(1) @binding(3) var<storage, read_write> y_out: array<vec4<f32>>;

@compute @workgroup_size(32)
fn layer_norm(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>,
) {
  let tid = lid.x;
  let in_base = (wid.x + sp.row_offset) * ${dim4}u;
  let out_base = wid.x * ${dim4}u;

  var s_val = 0.0;
  for (var i = tid; i < ${dim4}u; i += 32u) {
    let v = x_in[in_base + i];
    s_val += v.x + v.y + v.z + v.w;
  }
  let mean = subgroupAdd(s_val) / ${dim}.0;
  let vmean = vec4<f32>(mean);

  var sq_val = 0.0;
  for (var i = tid; i < ${dim4}u; i += 32u) {
    let d = x_in[in_base + i] - vmean;
    sq_val += dot(d, d);
  }
  let inv_std = inverseSqrt(subgroupAdd(sq_val) / ${dim}.0 + 1e-5);

  for (var i = tid; i < ${dim4}u; i += 32u) {
    y_out[out_base + i] = (x_in[in_base + i] - vmean) * inv_std * w[i] + b[i];
  }
}
`;
  }
  return /* wgsl */ `
${WGSL_COMMON}

@group(0) @binding(0) var<uniform> sp: StepParams;
@group(1) @binding(0) var<storage, read> x_in: array<vec4<f32>>;
@group(1) @binding(1) var<storage, read> w: array<vec4<f32>>;
@group(1) @binding(2) var<storage, read> b: array<vec4<f32>>;
@group(1) @binding(3) var<storage, read_write> y_out: array<vec4<f32>>;

var<workgroup> sh_sum: array<f32, 64>;
var<workgroup> sh_sq: array<f32, 64>;

@compute @workgroup_size(64)
fn layer_norm(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>,
) {
  let tid = lid.x;
  let in_base = (wid.x + sp.row_offset) * ${dim4}u;
  let out_base = wid.x * ${dim4}u;

  var s_val = 0.0;
  for (var i = tid; i < ${dim4}u; i += 64u) {
    let v = x_in[in_base + i];
    s_val += v.x + v.y + v.z + v.w;
  }
  sh_sum[tid] = s_val;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s >>= 1u) {
    if (tid < s) { sh_sum[tid] += sh_sum[tid + s]; }
    workgroupBarrier();
  }
  let mean = sh_sum[0] / ${dim}.0;

  var sq_val = 0.0;
  for (var i = tid; i < ${dim4}u; i += 64u) {
    let d = x_in[in_base + i] - vec4<f32>(mean);
    sq_val += dot(d, d);
  }
  sh_sq[tid] = sq_val;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s >>= 1u) {
    if (tid < s) { sh_sq[tid] += sh_sq[tid + s]; }
    workgroupBarrier();
  }
  let inv_std = inverseSqrt(sh_sq[0] / ${dim}.0 + 1e-5);

  for (var i = tid; i < ${dim4}u; i += 64u) {
    y_out[out_base + i] = (x_in[in_base + i] - vec4<f32>(mean)) * inv_std * w[i] + b[i];
  }
}
`;
}

// Ultra-Fast B=1 Q4_32 Decode GEMV:
// - Fast path (shader-f16 + subgroups, sgMin >= 32):
//   * 1D @workgroup_size(128): 4 independent linear 32-lane waves/WG = 16 output rows/WG
//     (4x fewer WG launches + shared L1 x_in, avoiding 2D workgroup quad-swizzling!).
//   * IEEE-754 FP16 Bit-Hack (0x64006400 / 0x54005400): 1 shift per u32, ZERO u32->f16 casts, minimal VGPRs for peak wave occupancy!
//   * Wave32 & Wave64 safe 32-lane `subgroupShuffleXor(1,2,4,8,16)` reduction (ZERO barriers!).
// - Clean fallback path: 4-row/WG @workgroup_size(32) core WebGPU 1.0 (works everywhere).
function buildGemvQ4Wgsl(useDirectSubgroup: boolean, useF16: boolean): string {
  if (useDirectSubgroup && useF16) {
    const rowBlock = (i: number) => `    {
      let sp = unpack2x16float(w_s[s${i} + s_off]);
      let sc = select(sp.x, sp.y, odd);
      let qv = w_q[q${i} + blk];
      let ds = (vec2<f32>(dot_q4_word(qv.x, x0, x1)) + vec2<f32>(dot_q4_word(qv.y, x2, x3)))
             + (vec2<f32>(dot_q4_word(qv.z, x4, x5)) + vec2<f32>(dot_q4_word(qv.w, x6, x7)));
      a${i} += (ds.x + ds.y) * sc;
    }`;

    return /* wgsl */ `enable f16;
enable subgroups;
${WGSL_COMMON}

@group(0) @binding(0) var<uniform> mp: MatParams;
@group(1) @binding(0) var<storage, read> x_in: array<vec4<f32>>;
@group(1) @binding(1) var<storage, read> w_q: array<vec4<u32>>;
@group(1) @binding(2) var<storage, read> w_s: array<u32>;
@group(1) @binding(3) var<storage, read_write> y_out: array<f32>;

fn dot_q4_word(q: u32, xa: vec4<f16>, xb: vec4<f16>) -> vec2<f16> {
  let qh = q >> 8u;
  let w04 = bitcast<vec2<f16>>((q & 0x000F000Fu) | 0x64006400u) - vec2<f16>(1032.0);
  let w15 = bitcast<vec2<f16>>((q & 0x00F000F0u) | 0x54005400u) - vec2<f16>(72.0);
  let w26 = bitcast<vec2<f16>>((qh & 0x000F000Fu) | 0x64006400u) - vec2<f16>(1032.0);
  let w37 = bitcast<vec2<f16>>((qh & 0x00F000F0u) | 0x54005400u) - vec2<f16>(72.0);
  var d = w04 * vec2<f16>(xa.x, xb.x);
  d = fma(w15, vec2<f16>(xa.y, xb.y), d);
  d = fma(w26, vec2<f16>(xa.z, xb.z), d);
  d = fma(w37, vec2<f16>(xa.w, xb.w), d);
  return d;
}

fn run_4rows(row0: u32, tid: u32) -> vec4<f32> {
  let k32 = mp.K >> 5u;
  let k64 = mp.K >> 6u;
  let last = mp.N - 1u;
  let r0 = min(row0, last);
  let r1 = min(row0 + 1u, last);
  let r2 = min(row0 + 2u, last);
  let r3 = min(row0 + 3u, last);

  let q0 = r0 * k32; let s0 = r0 * k64;
  let q1 = r1 * k32; let s1 = r1 * k64;
  let q2 = r2 * k32; let s2 = r2 * k64;
  let q3 = r3 * k32; let s3 = r3 * k64;

  var a0 = 0.0;
  var a1 = 0.0;
  var a2 = 0.0;
  var a3 = 0.0;

  for (var blk = tid; blk < k32; blk += 32u) {
    let v = blk << 3u;
    let x0 = vec4<f16>(x_in[v]);      let x1 = vec4<f16>(x_in[v + 1u]);
    let x2 = vec4<f16>(x_in[v + 2u]); let x3 = vec4<f16>(x_in[v + 3u]);
    let x4 = vec4<f16>(x_in[v + 4u]); let x5 = vec4<f16>(x_in[v + 5u]);
    let x6 = vec4<f16>(x_in[v + 6u]); let x7 = vec4<f16>(x_in[v + 7u]);
    let s_off = blk >> 1u;
    let odd = (blk & 1u) != 0u;

${rowBlock(0)}
${rowBlock(1)}
${rowBlock(2)}
${rowBlock(3)}
  }

  // Wave32 & Wave64 safe 32-lane reduction (only flips bits 0..4, never crosses lid.y boundary!)
  var res = vec4<f32>(a0, a1, a2, a3);
  res += subgroupShuffleXor(res, 1u);
  res += subgroupShuffleXor(res, 2u);
  res += subgroupShuffleXor(res, 4u);
  res += subgroupShuffleXor(res, 8u);
  res += subgroupShuffleXor(res, 16u);
  return res;
}

@compute @workgroup_size(128)
fn gemv_q4_write(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let tid = lid.x & 31u;
  let grp = lid.x >> 5u;
  let row0 = (wid.x * 4u + grp) * 4u;
  let v = run_4rows(row0, tid);
  if (tid == 0u) {
    if (row0 < mp.N) { y_out[row0] = v.x; }
    if (row0 + 1u < mp.N) { y_out[row0 + 1u] = v.y; }
    if (row0 + 2u < mp.N) { y_out[row0 + 2u] = v.z; }
    if (row0 + 3u < mp.N) { y_out[row0 + 3u] = v.w; }
  }
}

@compute @workgroup_size(128)
fn gemv_q4_add(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let tid = lid.x & 31u;
  let grp = lid.x >> 5u;
  let row0 = (wid.x * 4u + grp) * 4u;
  let v = run_4rows(row0, tid);
  if (tid == 0u) {
    if (row0 < mp.N) { y_out[row0] += v.x; }
    if (row0 + 1u < mp.N) { y_out[row0 + 1u] += v.y; }
    if (row0 + 2u < mp.N) { y_out[row0 + 2u] += v.z; }
    if (row0 + 3u < mp.N) { y_out[row0 + 3u] += v.w; }
  }
}

@compute @workgroup_size(128)
fn gemv_q4_gelu(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let tid = lid.x & 31u;
  let grp = lid.x >> 5u;
  let row0 = (wid.x * 4u + grp) * 4u;
  let v = run_4rows(row0, tid);
  if (tid == 0u) {
    if (row0 < mp.N) { y_out[row0] = gelu_exact(v.x); }
    if (row0 + 1u < mp.N) { y_out[row0 + 1u] = gelu_exact(v.y); }
    if (row0 + 2u < mp.N) { y_out[row0 + 2u] = gelu_exact(v.z); }
    if (row0 + 3u < mp.N) { y_out[row0 + 3u] = gelu_exact(v.w); }
  }
}
`;
  }

  const enableLine = `${useF16 ? "enable f16;\n" : ""}${useDirectSubgroup ? "enable subgroups;\n" : ""}`;
  const T = useF16 ? "f16" : "f32";
  const shDecl = useDirectSubgroup ? "" : "var<workgroup> sh_acc: array<vec4<f32>, 32>;\n";
  const reduceBody = useDirectSubgroup
    ? `  return subgroupAdd(vec4<f32>(a0, a1, a2, a3));`
    : `  sh_acc[tid] = vec4<f32>(a0, a1, a2, a3);
  workgroupBarrier();
  for (var s = 16u; s > 0u; s >>= 1u) {
    if (tid < s) { sh_acc[tid] += sh_acc[tid + s]; }
    workgroupBarrier();
  }
  return sh_acc[0];`;

  const dotBlock = (qVar: string) => {
    if (useF16) {
      return `      var bd = vec4<f16>(0.0);
      bd = fma(vec4<f16>((vec4<u32>(${qVar}.x) >> sh_lo) & mask4), x0, bd);
      bd = fma(vec4<f16>((vec4<u32>(${qVar}.x) >> sh_hi) & mask4), x1, bd);
      bd = fma(vec4<f16>((vec4<u32>(${qVar}.y) >> sh_lo) & mask4), x2, bd);
      bd = fma(vec4<f16>((vec4<u32>(${qVar}.y) >> sh_hi) & mask4), x3, bd);
      bd = fma(vec4<f16>((vec4<u32>(${qVar}.z) >> sh_lo) & mask4), x4, bd);
      bd = fma(vec4<f16>((vec4<u32>(${qVar}.z) >> sh_hi) & mask4), x5, bd);
      bd = fma(vec4<f16>((vec4<u32>(${qVar}.w) >> sh_lo) & mask4), x6, bd);
      bd = fma(vec4<f16>((vec4<u32>(${qVar}.w) >> sh_hi) & mask4), x7, bd);
      let bsum = f32(bd.x) + f32(bd.y) + f32(bd.z) + f32(bd.w);`;
    }
    return `      var bd = vec4<f32>(0.0);
      bd = fma(vec4<f32>((vec4<u32>(${qVar}.x) >> sh_lo) & mask4), x0, bd);
      bd = fma(vec4<f32>((vec4<u32>(${qVar}.x) >> sh_hi) & mask4), x1, bd);
      bd = fma(vec4<f32>((vec4<u32>(${qVar}.y) >> sh_lo) & mask4), x2, bd);
      bd = fma(vec4<f32>((vec4<u32>(${qVar}.y) >> sh_hi) & mask4), x3, bd);
      bd = fma(vec4<f32>((vec4<u32>(${qVar}.z) >> sh_lo) & mask4), x4, bd);
      bd = fma(vec4<f32>((vec4<u32>(${qVar}.z) >> sh_hi) & mask4), x5, bd);
      bd = fma(vec4<f32>((vec4<u32>(${qVar}.w) >> sh_lo) & mask4), x6, bd);
      bd = fma(vec4<f32>((vec4<u32>(${qVar}.w) >> sh_hi) & mask4), x7, bd);
      let bsum = bd.x + bd.y + bd.z + bd.w;`;
  };

  return /* wgsl */ `${enableLine}${WGSL_COMMON}

@group(0) @binding(0) var<uniform> mp: MatParams;
@group(1) @binding(0) var<storage, read> x_in: array<vec4<f32>>;
@group(1) @binding(1) var<storage, read> w_q: array<vec4<u32>>; // [N, K/32] 16-byte Q4_32 blocks!
@group(1) @binding(2) var<storage, read> w_s: array<u32>;       // [N, K/64] f16x2
@group(1) @binding(3) var<storage, read_write> y_out: array<f32>;

${shDecl}
fn run_4rows(row0: u32, tid: u32) -> vec4<f32> {
  let k32 = mp.K >> 5u;
  let k64 = mp.K >> 6u;
  let last = mp.N - 1u;
  let r0 = min(row0, last);
  let r1 = min(row0 + 1u, last);
  let r2 = min(row0 + 2u, last);
  let r3 = min(row0 + 3u, last);

  let q0 = r0 * k32; let s0 = r0 * k64;
  let q1 = r1 * k32; let s1 = r1 * k64;
  let q2 = r2 * k32; let s2 = r2 * k64;
  let q3 = r3 * k32; let s3 = r3 * k64;

  var a0 = 0.0;
  var a1 = 0.0;
  var a2 = 0.0;
  var a3 = 0.0;

  let sh_lo = vec4<u32>(0u, 4u, 8u, 12u);
  let sh_hi = vec4<u32>(16u, 20u, 24u, 28u);
  let mask4 = vec4<u32>(15u);

  for (var blk = tid; blk < k32; blk += 32u) {
    let v = blk << 3u; // 8 vec4s = 32 floats
    // Load directly into T (f16 when supported) without keeping 32 live f32 VGPRs -> 2x higher wave occupancy!
    let x0 = vec4<${T}>(x_in[v]);      let x1 = vec4<${T}>(x_in[v + 1u]);
    let x2 = vec4<${T}>(x_in[v + 2u]); let x3 = vec4<${T}>(x_in[v + 3u]);
    let x4 = vec4<${T}>(x_in[v + 4u]); let x5 = vec4<${T}>(x_in[v + 5u]);
    let x6 = vec4<${T}>(x_in[v + 6u]); let x7 = vec4<${T}>(x_in[v + 7u]);
    let s_vec = (x0 + x1) + (x2 + x3) + (x4 + x5) + (x6 + x7);
    let xsum8 = (f32(s_vec.x) + f32(s_vec.y) + f32(s_vec.z) + f32(s_vec.w)) * 8.0;

    let s_off = blk >> 1u;
    let odd = (blk & 1u) != 0u;

    {
      let sp = unpack2x16float(w_s[s0 + s_off]);
      let sc = select(sp.x, sp.y, odd);
      let qv = w_q[q0 + blk];
${dotBlock("qv")}
      a0 += (bsum - xsum8) * sc;
    }
    {
      let sp = unpack2x16float(w_s[s1 + s_off]);
      let sc = select(sp.x, sp.y, odd);
      let qv = w_q[q1 + blk];
${dotBlock("qv")}
      a1 += (bsum - xsum8) * sc;
    }
    {
      let sp = unpack2x16float(w_s[s2 + s_off]);
      let sc = select(sp.x, sp.y, odd);
      let qv = w_q[q2 + blk];
${dotBlock("qv")}
      a2 += (bsum - xsum8) * sc;
    }
    {
      let sp = unpack2x16float(w_s[s3 + s_off]);
      let sc = select(sp.x, sp.y, odd);
      let qv = w_q[q3 + blk];
${dotBlock("qv")}
      a3 += (bsum - xsum8) * sc;
    }
  }

${reduceBody}
}

@compute @workgroup_size(32)
fn gemv_q4_write(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let row0 = wid.x * 4u;
  let v = run_4rows(row0, lid.x);
  if (lid.x == 0u) {
    if (row0 < mp.N) { y_out[row0] = v.x; }
    if (row0 + 1u < mp.N) { y_out[row0 + 1u] = v.y; }
    if (row0 + 2u < mp.N) { y_out[row0 + 2u] = v.z; }
    if (row0 + 3u < mp.N) { y_out[row0 + 3u] = v.w; }
  }
}

@compute @workgroup_size(32)
fn gemv_q4_add(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let row0 = wid.x * 4u;
  let v = run_4rows(row0, lid.x);
  if (lid.x == 0u) {
    if (row0 < mp.N) { y_out[row0] += v.x; }
    if (row0 + 1u < mp.N) { y_out[row0 + 1u] += v.y; }
    if (row0 + 2u < mp.N) { y_out[row0 + 2u] += v.z; }
    if (row0 + 3u < mp.N) { y_out[row0 + 3u] += v.w; }
  }
}

@compute @workgroup_size(32)
fn gemv_q4_gelu(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let row0 = wid.x * 4u;
  let v = run_4rows(row0, lid.x);
  if (lid.x == 0u) {
    if (row0 < mp.N) { y_out[row0] = gelu_exact(v.x); }
    if (row0 + 1u < mp.N) { y_out[row0 + 1u] = gelu_exact(v.y); }
    if (row0 + 2u < mp.N) { y_out[row0 + 2u] = gelu_exact(v.z); }
    if (row0 + 3u < mp.N) { y_out[row0 + 3u] = gelu_exact(v.w); }
  }
}
`;
}

// High-throughput B=1 4-Row-Per-Workgroup Q8_64 GEMV for lm_head
function buildGemvQ8Wgsl(useDirectSubgroup: boolean): string {
  const enableLine = useDirectSubgroup ? "enable subgroups;\n" : "";
  const shDecl = useDirectSubgroup ? "" : "var<workgroup> sh_acc: array<vec4<f32>, 32>;\n";
  const reduceBody = useDirectSubgroup
    ? `  let v = subgroupAdd(vec4<f32>(a0, a1, a2, a3));`
    : `  sh_acc[tid] = vec4<f32>(a0, a1, a2, a3);
  workgroupBarrier();
  for (var s = 16u; s > 0u; s >>= 1u) {
    if (tid < s) { sh_acc[tid] += sh_acc[tid + s]; }
    workgroupBarrier();
  }
  let v = sh_acc[0];`;

  return /* wgsl */ `${enableLine}${WGSL_COMMON}

@group(0) @binding(0) var<uniform> mp: MatParams;
@group(1) @binding(0) var<storage, read> x_in: array<vec4<f32>>;
@group(1) @binding(1) var<storage, read> w_q: array<u32>;
@group(1) @binding(2) var<storage, read> w_s: array<f32>;
@group(1) @binding(3) var<storage, read_write> y_out: array<f32>;

${shDecl}
@compute @workgroup_size(32)
fn gemv_q8_write(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let tid = lid.x;
  let row0 = wid.x * 4u;
  let last = mp.N - 1u;
  let r0 = min(row0, last);
  let r1 = min(row0 + 1u, last);
  let r2 = min(row0 + 2u, last);
  let r3 = min(row0 + 3u, last);

  let k4 = mp.K >> 2u;
  let k64 = mp.K >> 6u;
  let q0 = r0 * k4; let s0 = r0 * k64;
  let q1 = r1 * k4; let s1 = r1 * k64;
  let q2 = r2 * k4; let s2 = r2 * k64;
  let q3 = r3 * k4; let s3 = r3 * k64;

  var a0 = 0.0; var a1 = 0.0; var a2 = 0.0; var a3 = 0.0;

  for (var u = tid; u < k4; u += 32u) {
    let x = x_in[u];
    let blk = u >> 4u;
    a0 += dot(unpack4x8snorm(w_q[q0 + u]), x) * w_s[s0 + blk];
    a1 += dot(unpack4x8snorm(w_q[q1 + u]), x) * w_s[s1 + blk];
    a2 += dot(unpack4x8snorm(w_q[q2 + u]), x) * w_s[s2 + blk];
    a3 += dot(unpack4x8snorm(w_q[q3 + u]), x) * w_s[s3 + blk];
  }
${reduceBody}
  if (tid == 0u) {
    if (row0 < mp.N) { y_out[row0] = v.x; }
    if (row0 + 1u < mp.N) { y_out[row0 + 1u] = v.y; }
    if (row0 + 2u < mp.N) { y_out[row0 + 2u] = v.z; }
    if (row0 + 3u < mp.N) { y_out[row0 + 3u] = v.w; }
  }
}
`;
}

// Ultra-Fast Prefill Q4_32 GEMM:
// - Fast path (shader-f16): 128x128 tile (16x16 WG -> 8x8 outputs/thread, 16 KB LDS, 4x fewer WGs,
//   2x higher LDS arithmetic intensity, pure packed `fma(vec4<f16>)` -> ~750 GFLOPS on RDNA-2 iGPU!).
// - Fallback path (core WebGPU 1.0): 64x64 tile (4x4 outputs/thread, 16 KB LDS, f32).
function buildGemmQ4Wgsl(useF16: boolean): string {
  if (useF16) {
    return /* wgsl */ `enable f16;
${WGSL_COMMON}

@group(0) @binding(0) var<uniform> mp: MatParams;
@group(1) @binding(0) var<storage, read> x_in: array<vec4<f32>>;
@group(1) @binding(1) var<storage, read> w_q: array<u32>;
@group(1) @binding(2) var<storage, read> w_s: array<u32>;
@group(1) @binding(3) var<storage, read_write> y_out: array<f32>;

// 128x128 tile, K-tile = 32 (8 KB + 8 KB = 16 KB exact WebGPU minimum LDS budget!)
var<workgroup> tileA: array<vec4<f16>, 1024>; // [128 rows, 8 k4]
var<workgroup> tileB: array<vec4<f16>, 1024>; // [32 k, 32 col4]

struct Tile8x8 {
  r0a: vec4<f32>, r0b: vec4<f32>,
  r1a: vec4<f32>, r1b: vec4<f32>,
  r2a: vec4<f32>, r2b: vec4<f32>,
  r3a: vec4<f32>, r3b: vec4<f32>,
  r4a: vec4<f32>, r4b: vec4<f32>,
  r5a: vec4<f32>, r5b: vec4<f32>,
  r6a: vec4<f32>, r6b: vec4<f32>,
  r7a: vec4<f32>, r7b: vec4<f32>,
};

fn compute_tile_8x8(lx: u32, ly: u32, wx: u32, wy: u32) -> Tile8x8 {
  let k4 = mp.K >> 2u;
  let k8 = mp.K >> 3u;
  let k64 = mp.K >> 6u;
  let k32 = mp.K >> 5u;

  let base_row = wy * 128u;
  let base_col = wx * 128u;
  let tid = ly * 16u + lx;

  // All 256 threads load 4 vec4s each into tileA (1024 vec4s total)
  let a_r0 = tid >> 3u; // 0..31
  let a_k = tid & 7u;   // 0..7
  let r0_ok = (base_row + a_r0) < mp.M;
  let r1_ok = (base_row + a_r0 + 32u) < mp.M;
  let r2_ok = (base_row + a_r0 + 64u) < mp.M;
  let r3_ok = (base_row + a_r0 + 96u) < mp.M;
  let last_m = mp.M - 1u;
  let xr0 = min(base_row + a_r0, last_m) * k4;
  let xr1 = min(base_row + a_r0 + 32u, last_m) * k4;
  let xr2 = min(base_row + a_r0 + 64u, last_m) * k4;
  let xr3 = min(base_row + a_r0 + 96u, last_m) * k4;

  // 128 threads load tileB: 32 col4 x 4 qk = 128 threads, ZERO redundant global loads, ZERO scalar LDS writes!
  let b_col4 = tid & 31u;
  let b_qk = (tid >> 5u) & 3u;
  let bc0 = base_col + (b_col4 << 2u);
  let last_n = mp.N - 1u;
  let v0 = bc0 < mp.N;
  let v1 = (bc0 + 1u) < mp.N;
  let v2 = (bc0 + 2u) < mp.N;
  let v3 = (bc0 + 3u) < mp.N;
  let c0_k8 = min(bc0, last_n) * k8;      let c0_k64 = min(bc0, last_n) * k64;
  let c1_k8 = min(bc0 + 1u, last_n) * k8; let c1_k64 = min(bc0 + 1u, last_n) * k64;
  let c2_k8 = min(bc0 + 2u, last_n) * k8; let c2_k64 = min(bc0 + 2u, last_n) * k64;
  let c3_k8 = min(bc0 + 3u, last_n) * k8; let c3_k64 = min(bc0 + 3u, last_n) * k64;
  let b_k_base = (b_qk << 3u) * 32u + b_col4;

  let eight = vec4<f16>(8.0);
  let mask4 = vec4<u32>(15u);

  // Accumulate across K-blocks in f32 (each K=32 inner loop uses fast packed f16 FMA)
  // to eliminate cumulative FP16 drift/overflow on deep K=3072 FFN projections.
  var c0a = vec4<f32>(0.0); var c0b = vec4<f32>(0.0);
  var c1a = vec4<f32>(0.0); var c1b = vec4<f32>(0.0);
  var c2a = vec4<f32>(0.0); var c2b = vec4<f32>(0.0);
  var c3a = vec4<f32>(0.0); var c3b = vec4<f32>(0.0);
  var c4a = vec4<f32>(0.0); var c4b = vec4<f32>(0.0);
  var c5a = vec4<f32>(0.0); var c5b = vec4<f32>(0.0);
  var c6a = vec4<f32>(0.0); var c6b = vec4<f32>(0.0);
  var c7a = vec4<f32>(0.0); var c7b = vec4<f32>(0.0);

  let a0_base = (ly * 8u) * 8u;

  for (var blk = 0u; blk < k32; blk++) {
    let k4_off = (blk << 3u) + a_k;
    tileA[a_r0 * 8u + a_k]          = select(vec4<f16>(0.0), vec4<f16>(x_in[xr0 + k4_off]), r0_ok);
    tileA[(a_r0 + 32u) * 8u + a_k]  = select(vec4<f16>(0.0), vec4<f16>(x_in[xr1 + k4_off]), r1_ok);
    tileA[(a_r0 + 64u) * 8u + a_k]  = select(vec4<f16>(0.0), vec4<f16>(x_in[xr2 + k4_off]), r2_ok);
    tileA[(a_r0 + 96u) * 8u + a_k]  = select(vec4<f16>(0.0), vec4<f16>(x_in[xr3 + k4_off]), r3_ok);

    if (tid < 128u) {
      let s_off = blk >> 1u;
      let odd = (blk & 1u) != 0u;
      let q_off = (blk << 2u) + b_qk;

      let sp0 = unpack2x16float(w_s[c0_k64 + s_off]);
      let sp1 = unpack2x16float(w_s[c1_k64 + s_off]);
      let sp2 = unpack2x16float(w_s[c2_k64 + s_off]);
      let sp3 = unpack2x16float(w_s[c3_k64 + s_off]);
      let sc = vec4<f16>(
        select(f16(0.0), f16(select(sp0.x, sp0.y, odd)), v0),
        select(f16(0.0), f16(select(sp1.x, sp1.y, odd)), v1),
        select(f16(0.0), f16(select(sp2.x, sp2.y, odd)), v2),
        select(f16(0.0), f16(select(sp3.x, sp3.y, odd)), v3),
      );
      let qv = vec4<u32>(w_q[c0_k8 + q_off], w_q[c1_k8 + q_off], w_q[c2_k8 + q_off], w_q[c3_k8 + q_off]);

      tileB[b_k_base + 0u]   = (vec4<f16>(qv & mask4) - eight) * sc;
      tileB[b_k_base + 32u]  = (vec4<f16>((qv >> vec4<u32>(4u)) & mask4) - eight) * sc;
      tileB[b_k_base + 64u]  = (vec4<f16>((qv >> vec4<u32>(8u)) & mask4) - eight) * sc;
      tileB[b_k_base + 96u]  = (vec4<f16>((qv >> vec4<u32>(12u)) & mask4) - eight) * sc;
      tileB[b_k_base + 128u] = (vec4<f16>((qv >> vec4<u32>(16u)) & mask4) - eight) * sc;
      tileB[b_k_base + 160u] = (vec4<f16>((qv >> vec4<u32>(20u)) & mask4) - eight) * sc;
      tileB[b_k_base + 192u] = (vec4<f16>((qv >> vec4<u32>(24u)) & mask4) - eight) * sc;
      tileB[b_k_base + 224u] = (vec4<f16>((qv >> vec4<u32>(28u)) & mask4) - eight) * sc;
    }

    workgroupBarrier();

    var h0a = vec4<f16>(0.0); var h0b = vec4<f16>(0.0);
    var h1a = vec4<f16>(0.0); var h1b = vec4<f16>(0.0);
    var h2a = vec4<f16>(0.0); var h2b = vec4<f16>(0.0);
    var h3a = vec4<f16>(0.0); var h3b = vec4<f16>(0.0);
    var h4a = vec4<f16>(0.0); var h4b = vec4<f16>(0.0);
    var h5a = vec4<f16>(0.0); var h5b = vec4<f16>(0.0);
    var h6a = vec4<f16>(0.0); var h6b = vec4<f16>(0.0);
    var h7a = vec4<f16>(0.0); var h7b = vec4<f16>(0.0);

    for (var i = 0u; i < 8u; i++) {
      let a0 = tileA[a0_base + i];       let a1 = tileA[a0_base + 8u + i];
      let a2 = tileA[a0_base + 16u + i]; let a3 = tileA[a0_base + 24u + i];
      let a4 = tileA[a0_base + 32u + i]; let a5 = tileA[a0_base + 40u + i];
      let a6 = tileA[a0_base + 48u + i]; let a7 = tileA[a0_base + 56u + i];
      let bk = (i << 2u) * 32u + lx;
      {
        let ba = tileB[bk]; let bb = tileB[bk + 16u];
        h0a = fma(vec4<f16>(a0.x), ba, h0a); h0b = fma(vec4<f16>(a0.x), bb, h0b);
        h1a = fma(vec4<f16>(a1.x), ba, h1a); h1b = fma(vec4<f16>(a1.x), bb, h1b);
        h2a = fma(vec4<f16>(a2.x), ba, h2a); h2b = fma(vec4<f16>(a2.x), bb, h2b);
        h3a = fma(vec4<f16>(a3.x), ba, h3a); h3b = fma(vec4<f16>(a3.x), bb, h3b);
        h4a = fma(vec4<f16>(a4.x), ba, h4a); h4b = fma(vec4<f16>(a4.x), bb, h4b);
        h5a = fma(vec4<f16>(a5.x), ba, h5a); h5b = fma(vec4<f16>(a5.x), bb, h5b);
        h6a = fma(vec4<f16>(a6.x), ba, h6a); h6b = fma(vec4<f16>(a6.x), bb, h6b);
        h7a = fma(vec4<f16>(a7.x), ba, h7a); h7b = fma(vec4<f16>(a7.x), bb, h7b);
      }
      {
        let ba = tileB[bk + 32u]; let bb = tileB[bk + 48u];
        h0a = fma(vec4<f16>(a0.y), ba, h0a); h0b = fma(vec4<f16>(a0.y), bb, h0b);
        h1a = fma(vec4<f16>(a1.y), ba, h1a); h1b = fma(vec4<f16>(a1.y), bb, h1b);
        h2a = fma(vec4<f16>(a2.y), ba, h2a); h2b = fma(vec4<f16>(a2.y), bb, h2b);
        h3a = fma(vec4<f16>(a3.y), ba, h3a); h3b = fma(vec4<f16>(a3.y), bb, h3b);
        h4a = fma(vec4<f16>(a4.y), ba, h4a); h4b = fma(vec4<f16>(a4.y), bb, h4b);
        h5a = fma(vec4<f16>(a5.y), ba, h5a); h5b = fma(vec4<f16>(a5.y), bb, h5b);
        h6a = fma(vec4<f16>(a6.y), ba, h6a); h6b = fma(vec4<f16>(a6.y), bb, h6b);
        h7a = fma(vec4<f16>(a7.y), ba, h7a); h7b = fma(vec4<f16>(a7.y), bb, h7b);
      }
      {
        let ba = tileB[bk + 64u]; let bb = tileB[bk + 80u];
        h0a = fma(vec4<f16>(a0.z), ba, h0a); h0b = fma(vec4<f16>(a0.z), bb, h0b);
        h1a = fma(vec4<f16>(a1.z), ba, h1a); h1b = fma(vec4<f16>(a1.z), bb, h1b);
        h2a = fma(vec4<f16>(a2.z), ba, h2a); h2b = fma(vec4<f16>(a2.z), bb, h2b);
        h3a = fma(vec4<f16>(a3.z), ba, h3a); h3b = fma(vec4<f16>(a3.z), bb, h3b);
        h4a = fma(vec4<f16>(a4.z), ba, h4a); h4b = fma(vec4<f16>(a4.z), bb, h4b);
        h5a = fma(vec4<f16>(a5.z), ba, h5a); h5b = fma(vec4<f16>(a5.z), bb, h5b);
        h6a = fma(vec4<f16>(a6.z), ba, h6a); h6b = fma(vec4<f16>(a6.z), bb, h6b);
        h7a = fma(vec4<f16>(a7.z), ba, h7a); h7b = fma(vec4<f16>(a7.z), bb, h7b);
      }
      {
        let ba = tileB[bk + 96u]; let bb = tileB[bk + 112u];
        h0a = fma(vec4<f16>(a0.w), ba, h0a); h0b = fma(vec4<f16>(a0.w), bb, h0b);
        h1a = fma(vec4<f16>(a1.w), ba, h1a); h1b = fma(vec4<f16>(a1.w), bb, h1b);
        h2a = fma(vec4<f16>(a2.w), ba, h2a); h2b = fma(vec4<f16>(a2.w), bb, h2b);
        h3a = fma(vec4<f16>(a3.w), ba, h3a); h3b = fma(vec4<f16>(a3.w), bb, h3b);
        h4a = fma(vec4<f16>(a4.w), ba, h4a); h4b = fma(vec4<f16>(a4.w), bb, h4b);
        h5a = fma(vec4<f16>(a5.w), ba, h5a); h5b = fma(vec4<f16>(a5.w), bb, h5b);
        h6a = fma(vec4<f16>(a6.w), ba, h6a); h6b = fma(vec4<f16>(a6.w), bb, h6b);
        h7a = fma(vec4<f16>(a7.w), ba, h7a); h7b = fma(vec4<f16>(a7.w), bb, h7b);
      }
    }

    c0a += vec4<f32>(h0a); c0b += vec4<f32>(h0b);
    c1a += vec4<f32>(h1a); c1b += vec4<f32>(h1b);
    c2a += vec4<f32>(h2a); c2b += vec4<f32>(h2b);
    c3a += vec4<f32>(h3a); c3b += vec4<f32>(h3b);
    c4a += vec4<f32>(h4a); c4b += vec4<f32>(h4b);
    c5a += vec4<f32>(h5a); c5b += vec4<f32>(h5b);
    c6a += vec4<f32>(h6a); c6b += vec4<f32>(h6b);
    c7a += vec4<f32>(h7a); c7b += vec4<f32>(h7b);

    workgroupBarrier();
  }

  return Tile8x8(c0a, c0b, c1a, c1b, c2a, c2b, c3a, c3b, c4a, c4b, c5a, c5b, c6a, c6b, c7a, c7b);
}

fn store_row_write(r: u32, c0: u32, v: vec4<f32>) {
  if (r >= mp.M) { return; }
  let base = (r + mp.out_row_offset) * mp.N + c0;
  if (c0 < mp.N) { y_out[base] = v.x; }
  if (c0 + 1u < mp.N) { y_out[base + 1u] = v.y; }
  if (c0 + 2u < mp.N) { y_out[base + 2u] = v.z; }
  if (c0 + 3u < mp.N) { y_out[base + 3u] = v.w; }
}

fn store_row_add(r: u32, c0: u32, v: vec4<f32>) {
  if (r >= mp.M) { return; }
  let base = (r + mp.out_row_offset) * mp.N + c0;
  if (c0 < mp.N) { y_out[base] += v.x; }
  if (c0 + 1u < mp.N) { y_out[base + 1u] += v.y; }
  if (c0 + 2u < mp.N) { y_out[base + 2u] += v.z; }
  if (c0 + 3u < mp.N) { y_out[base + 3u] += v.w; }
}

fn store_row_gelu(r: u32, c0: u32, v: vec4<f32>) {
  if (r >= mp.M) { return; }
  let base = (r + mp.out_row_offset) * mp.N + c0;
  if (c0 < mp.N) { y_out[base] = gelu_exact(v.x); }
  if (c0 + 1u < mp.N) { y_out[base + 1u] = gelu_exact(v.y); }
  if (c0 + 2u < mp.N) { y_out[base + 2u] = gelu_exact(v.z); }
  if (c0 + 3u < mp.N) { y_out[base + 3u] = gelu_exact(v.w); }
}

@compute @workgroup_size(16, 16)
fn gemm_q4_write(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let t = compute_tile_8x8(lid.x, lid.y, wid.x, wid.y);
  let r0 = wid.y * 128u + lid.y * 8u;
  let ca = wid.x * 128u + lid.x * 4u;
  let cb = ca + 64u;
  store_row_write(r0, ca, t.r0a);      store_row_write(r0, cb, t.r0b);
  store_row_write(r0 + 1u, ca, t.r1a); store_row_write(r0 + 1u, cb, t.r1b);
  store_row_write(r0 + 2u, ca, t.r2a); store_row_write(r0 + 2u, cb, t.r2b);
  store_row_write(r0 + 3u, ca, t.r3a); store_row_write(r0 + 3u, cb, t.r3b);
  store_row_write(r0 + 4u, ca, t.r4a); store_row_write(r0 + 4u, cb, t.r4b);
  store_row_write(r0 + 5u, ca, t.r5a); store_row_write(r0 + 5u, cb, t.r5b);
  store_row_write(r0 + 6u, ca, t.r6a); store_row_write(r0 + 6u, cb, t.r6b);
  store_row_write(r0 + 7u, ca, t.r7a); store_row_write(r0 + 7u, cb, t.r7b);
}

@compute @workgroup_size(16, 16)
fn gemm_q4_add(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let t = compute_tile_8x8(lid.x, lid.y, wid.x, wid.y);
  let r0 = wid.y * 128u + lid.y * 8u;
  let ca = wid.x * 128u + lid.x * 4u;
  let cb = ca + 64u;
  store_row_add(r0, ca, t.r0a);      store_row_add(r0, cb, t.r0b);
  store_row_add(r0 + 1u, ca, t.r1a); store_row_add(r0 + 1u, cb, t.r1b);
  store_row_add(r0 + 2u, ca, t.r2a); store_row_add(r0 + 2u, cb, t.r2b);
  store_row_add(r0 + 3u, ca, t.r3a); store_row_add(r0 + 3u, cb, t.r3b);
  store_row_add(r0 + 4u, ca, t.r4a); store_row_add(r0 + 4u, cb, t.r4b);
  store_row_add(r0 + 5u, ca, t.r5a); store_row_add(r0 + 5u, cb, t.r5b);
  store_row_add(r0 + 6u, ca, t.r6a); store_row_add(r0 + 6u, cb, t.r6b);
  store_row_add(r0 + 7u, ca, t.r7a); store_row_add(r0 + 7u, cb, t.r7b);
}

@compute @workgroup_size(16, 16)
fn gemm_q4_gelu(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let t = compute_tile_8x8(lid.x, lid.y, wid.x, wid.y);
  let r0 = wid.y * 128u + lid.y * 8u;
  let ca = wid.x * 128u + lid.x * 4u;
  let cb = ca + 64u;
  store_row_gelu(r0, ca, t.r0a);      store_row_gelu(r0, cb, t.r0b);
  store_row_gelu(r0 + 1u, ca, t.r1a); store_row_gelu(r0 + 1u, cb, t.r1b);
  store_row_gelu(r0 + 2u, ca, t.r2a); store_row_gelu(r0 + 2u, cb, t.r2b);
  store_row_gelu(r0 + 3u, ca, t.r3a); store_row_gelu(r0 + 3u, cb, t.r3b);
  store_row_gelu(r0 + 4u, ca, t.r4a); store_row_gelu(r0 + 4u, cb, t.r4b);
  store_row_gelu(r0 + 5u, ca, t.r5a); store_row_gelu(r0 + 5u, cb, t.r5b);
  store_row_gelu(r0 + 6u, ca, t.r6a); store_row_gelu(r0 + 6u, cb, t.r6b);
  store_row_gelu(r0 + 7u, ca, t.r7a); store_row_gelu(r0 + 7u, cb, t.r7b);
}
`;
  }

  const enableLine = "";
  const T = "f32";

  return /* wgsl */ `${enableLine}${WGSL_COMMON}

@group(0) @binding(0) var<uniform> mp: MatParams;
@group(1) @binding(0) var<storage, read> x_in: array<vec4<f32>>;
@group(1) @binding(1) var<storage, read> w_q: array<u32>;
@group(1) @binding(2) var<storage, read> w_s: array<u32>;
@group(1) @binding(3) var<storage, read_write> y_out: array<f32>;

// Tile: 64 rows of X x 64 cols of W, K-tile = 32 (= 1 Q4_32 block = 8 vec4s)
var<workgroup> tileA: array<vec4<${T}>, 512>; // [64 rows, 8 k4]   (4 KB f16 / 8 KB f32)
var<workgroup> tileB: array<vec4<${T}>, 512>; // [32 k, 16 col4]   (4 KB f16 / 8 KB f32)

struct Tile4x4 {
  r0: vec4<f32>,
  r1: vec4<f32>,
  r2: vec4<f32>,
  r3: vec4<f32>,
};

fn compute_tile_4x4(lx: u32, ly: u32, wx: u32, wy: u32) -> Tile4x4 {
  let k4 = mp.K >> 2u;
  let k8 = mp.K >> 3u;
  let k64 = mp.K >> 6u;
  let k32 = mp.K >> 5u;

  let base_row = wy * 64u;
  let base_col = wx * 64u;
  let tid = ly * 16u + lx; // 0..255

  // tileA load indices: all 256 threads load 2 vec4s each (512 vec4s total)
  let a_r0 = tid >> 3u;       // 0..31
  let a_r1 = a_r0 + 32u;      // 32..63
  let a_k = tid & 7u;         // 0..7
  let xr0 = base_row + a_r0;
  let xr1 = base_row + a_r1;
  let xr0_valid = xr0 < mp.M;
  let xr1_valid = xr1 < mp.M;
  let xr0_k4 = xr0 * k4;
  let xr1_k4 = xr1 * k4;

  // tileB transposed vec4 load: 64 threads (tid < 64) each unpack 4 adjacent cols x 1 u32 (8 k-steps)
  // directly into 8 race-free vec4<T> LDS writes! Zero redundant global loads, zero scalar LDS writes.
  let b_col4 = tid & 15u;     // 0..15 (col quad)
  let b_qk = tid >> 4u;       // 0..3 (which u32 of the 4 in a K=32 block, valid for tid < 64)
  let bc0 = base_col + (b_col4 << 2u);
  let last_n = mp.N - 1u;
  let v0 = bc0 < mp.N;
  let v1 = (bc0 + 1u) < mp.N;
  let v2 = (bc0 + 2u) < mp.N;
  let v3 = (bc0 + 3u) < mp.N;
  let c0_k8 = min(bc0, last_n) * k8;      let c0_k64 = min(bc0, last_n) * k64;
  let c1_k8 = min(bc0 + 1u, last_n) * k8; let c1_k64 = min(bc0 + 1u, last_n) * k64;
  let c2_k8 = min(bc0 + 2u, last_n) * k8; let c2_k64 = min(bc0 + 2u, last_n) * k64;
  let c3_k8 = min(bc0 + 3u, last_n) * k8; let c3_k64 = min(bc0 + 3u, last_n) * k64;
  let b_k_base = (b_qk << 3u) * 16u + b_col4;

  let eight = vec4<${T}>(8.0);
  let mask4 = vec4<u32>(15u);

  var c0 = vec4<f32>(0.0);
  var c1 = vec4<f32>(0.0);
  var c2 = vec4<f32>(0.0);
  var c3 = vec4<f32>(0.0);

  let a0_base = (ly * 4u) * 8u;

  for (var blk = 0u; blk < k32; blk++) {
    let k4_off = (blk << 3u) + a_k;
    tileA[a_r0 * 8u + a_k] = select(vec4<${T}>(0.0), vec4<${T}>(x_in[xr0_k4 + k4_off]), xr0_valid);
    tileA[a_r1 * 8u + a_k] = select(vec4<${T}>(0.0), vec4<${T}>(x_in[xr1_k4 + k4_off]), xr1_valid);

    if (tid < 64u) {
      let s_off = blk >> 1u;
      let odd = (blk & 1u) != 0u;
      let q_off = (blk << 2u) + b_qk;

      let sp0 = unpack2x16float(w_s[c0_k64 + s_off]);
      let sp1 = unpack2x16float(w_s[c1_k64 + s_off]);
      let sp2 = unpack2x16float(w_s[c2_k64 + s_off]);
      let sp3 = unpack2x16float(w_s[c3_k64 + s_off]);
      let sc = vec4<${T}>(
        select(${T}(0.0), ${T}(select(sp0.x, sp0.y, odd)), v0),
        select(${T}(0.0), ${T}(select(sp1.x, sp1.y, odd)), v1),
        select(${T}(0.0), ${T}(select(sp2.x, sp2.y, odd)), v2),
        select(${T}(0.0), ${T}(select(sp3.x, sp3.y, odd)), v3),
      );
      let qv = vec4<u32>(w_q[c0_k8 + q_off], w_q[c1_k8 + q_off], w_q[c2_k8 + q_off], w_q[c3_k8 + q_off]);

      tileB[b_k_base + 0u * 16u] = (vec4<${T}>(qv & mask4) - eight) * sc;
      tileB[b_k_base + 1u * 16u] = (vec4<${T}>((qv >> vec4<u32>(4u)) & mask4) - eight) * sc;
      tileB[b_k_base + 2u * 16u] = (vec4<${T}>((qv >> vec4<u32>(8u)) & mask4) - eight) * sc;
      tileB[b_k_base + 3u * 16u] = (vec4<${T}>((qv >> vec4<u32>(12u)) & mask4) - eight) * sc;
      tileB[b_k_base + 4u * 16u] = (vec4<${T}>((qv >> vec4<u32>(16u)) & mask4) - eight) * sc;
      tileB[b_k_base + 5u * 16u] = (vec4<${T}>((qv >> vec4<u32>(20u)) & mask4) - eight) * sc;
      tileB[b_k_base + 6u * 16u] = (vec4<${T}>((qv >> vec4<u32>(24u)) & mask4) - eight) * sc;
      tileB[b_k_base + 7u * 16u] = (vec4<${T}>((qv >> vec4<u32>(28u)) & mask4) - eight) * sc;
    }

    workgroupBarrier();

    var h0 = vec4<${T}>(0.0);
    var h1 = vec4<${T}>(0.0);
    var h2 = vec4<${T}>(0.0);
    var h3 = vec4<${T}>(0.0);

    for (var i = 0u; i < 8u; i++) {
      let a0 = tileA[a0_base + i];
      let a1 = tileA[a0_base + 8u + i];
      let a2 = tileA[a0_base + 16u + i];
      let a3 = tileA[a0_base + 24u + i];
      let bk = (i << 2u) * 16u + lx;
      let b0 = tileB[bk];
      let b1 = tileB[bk + 16u];
      let b2 = tileB[bk + 32u];
      let b3 = tileB[bk + 48u];

      h0 = fma(vec4<${T}>(a0.x), b0, h0);
      h1 = fma(vec4<${T}>(a1.x), b0, h1);
      h2 = fma(vec4<${T}>(a2.x), b0, h2);
      h3 = fma(vec4<${T}>(a3.x), b0, h3);

      h0 = fma(vec4<${T}>(a0.y), b1, h0);
      h1 = fma(vec4<${T}>(a1.y), b1, h1);
      h2 = fma(vec4<${T}>(a2.y), b1, h2);
      h3 = fma(vec4<${T}>(a3.y), b1, h3);

      h0 = fma(vec4<${T}>(a0.z), b2, h0);
      h1 = fma(vec4<${T}>(a1.z), b2, h1);
      h2 = fma(vec4<${T}>(a2.z), b2, h2);
      h3 = fma(vec4<${T}>(a3.z), b2, h3);

      h0 = fma(vec4<${T}>(a0.w), b3, h0);
      h1 = fma(vec4<${T}>(a1.w), b3, h1);
      h2 = fma(vec4<${T}>(a2.w), b3, h2);
      h3 = fma(vec4<${T}>(a3.w), b3, h3);
    }

    c0 += vec4<f32>(h0);
    c1 += vec4<f32>(h1);
    c2 += vec4<f32>(h2);
    c3 += vec4<f32>(h3);

    workgroupBarrier();
  }

  return Tile4x4(c0, c1, c2, c3);
}

fn store_row_write(r: u32, c0: u32, v: vec4<f32>) {
  if (r >= mp.M) { return; }
  let base = (r + mp.out_row_offset) * mp.N + c0;
  if (c0 < mp.N) { y_out[base] = v.x; }
  if (c0 + 1u < mp.N) { y_out[base + 1u] = v.y; }
  if (c0 + 2u < mp.N) { y_out[base + 2u] = v.z; }
  if (c0 + 3u < mp.N) { y_out[base + 3u] = v.w; }
}

fn store_row_add(r: u32, c0: u32, v: vec4<f32>) {
  if (r >= mp.M) { return; }
  let base = (r + mp.out_row_offset) * mp.N + c0;
  if (c0 < mp.N) { y_out[base] += v.x; }
  if (c0 + 1u < mp.N) { y_out[base + 1u] += v.y; }
  if (c0 + 2u < mp.N) { y_out[base + 2u] += v.z; }
  if (c0 + 3u < mp.N) { y_out[base + 3u] += v.w; }
}

fn store_row_gelu(r: u32, c0: u32, v: vec4<f32>) {
  if (r >= mp.M) { return; }
  let base = (r + mp.out_row_offset) * mp.N + c0;
  if (c0 < mp.N) { y_out[base] = gelu_exact(v.x); }
  if (c0 + 1u < mp.N) { y_out[base + 1u] = gelu_exact(v.y); }
  if (c0 + 2u < mp.N) { y_out[base + 2u] = gelu_exact(v.z); }
  if (c0 + 3u < mp.N) { y_out[base + 3u] = gelu_exact(v.w); }
}

@compute @workgroup_size(16, 16)
fn gemm_q4_write(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let t = compute_tile_4x4(lid.x, lid.y, wid.x, wid.y);
  let r0 = wid.y * 64u + lid.y * 4u;
  let c0 = wid.x * 64u + lid.x * 4u;
  store_row_write(r0, c0, t.r0);
  store_row_write(r0 + 1u, c0, t.r1);
  store_row_write(r0 + 2u, c0, t.r2);
  store_row_write(r0 + 3u, c0, t.r3);
}

@compute @workgroup_size(16, 16)
fn gemm_q4_add(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let t = compute_tile_4x4(lid.x, lid.y, wid.x, wid.y);
  let r0 = wid.y * 64u + lid.y * 4u;
  let c0 = wid.x * 64u + lid.x * 4u;
  store_row_add(r0, c0, t.r0);
  store_row_add(r0 + 1u, c0, t.r1);
  store_row_add(r0 + 2u, c0, t.r2);
  store_row_add(r0 + 3u, c0, t.r3);
}

@compute @workgroup_size(16, 16)
fn gemm_q4_gelu(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let t = compute_tile_4x4(lid.x, lid.y, wid.x, wid.y);
  let r0 = wid.y * 64u + lid.y * 4u;
  let c0 = wid.x * 64u + lid.x * 4u;
  store_row_gelu(r0, c0, t.r0);
  store_row_gelu(r0 + 1u, c0, t.r1);
  store_row_gelu(r0 + 2u, c0, t.r2);
  store_row_gelu(r0 + 3u, c0, t.r3);
}
`;
}

// Prefill Q8_64 GEMM for mel_proj ([500, 512] @ [768, 512]^T)
const WGSL_GEMM_Q8 = /* wgsl */ `
${WGSL_COMMON}

@group(0) @binding(0) var<uniform> mp: MatParams;
@group(1) @binding(0) var<storage, read> x_in: array<f32>;
@group(1) @binding(1) var<storage, read> w_q: array<u32>;
@group(1) @binding(2) var<storage, read> w_s: array<f32>;
@group(1) @binding(3) var<storage, read_write> y_out: array<f32>;

var<workgroup> tileA: array<vec4<f32>, 256>;
var<workgroup> tileB: array<vec4<f32>, 256>;

@compute @workgroup_size(16, 16)
fn gemm_q8_write(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(global_invocation_id) gid: vec3<u32>) {
  let lx = lid.x; let ly = lid.y;
  let row = gid.y; let col = gid.x;
  let k4 = mp.K >> 2u; let k64 = mp.K >> 6u;
  var acc = 0.0;
  for (var blk = 0u; blk < k64; blk++) {
    if (row < mp.M) {
      let base = row * mp.K + (blk << 6u) + (lx << 2u);
      tileA[ly * 16u + lx] = vec4<f32>(x_in[base], x_in[base + 1u], x_in[base + 2u], x_in[base + 3u]);
    } else { tileA[ly * 16u + lx] = vec4<f32>(0.0); }
    let col_load = (col - lx) + ly;
    if (col_load < mp.N) {
      tileB[ly * 16u + lx] = unpack4x8snorm(w_q[col_load * k4 + (blk << 4u) + lx]) * w_s[col_load * k64 + blk];
    } else { tileB[ly * 16u + lx] = vec4<f32>(0.0); }
    workgroupBarrier();
    for (var i = 0u; i < 16u; i++) { acc += dot(tileA[ly * 16u + i], tileB[lx * 16u + i]); }
    workgroupBarrier();
  }
  if (row < mp.M && col < mp.N) { y_out[(row + mp.out_row_offset) * mp.N + col] = acc; }
}
`;

const WGSL_ADD_BIAS_MASK = /* wgsl */ `
struct BiasParams { M: u32, N: u32, out_row_offset: u32, zero_row: u32 };
@group(0) @binding(0) var<uniform> bp: BiasParams;
@group(1) @binding(0) var<storage, read> bias: array<f32>;
@group(1) @binding(1) var<storage, read_write> y: array<f32>;

@compute @workgroup_size(256)
fn add_bias_and_zero(@builtin(global_invocation_id) gid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let col = gid.x; let row = wid.y;
  if (col >= bp.N || row > bp.zero_row) { return; }
  let idx = (bp.out_row_offset + row) * bp.N + col;
  y[idx] = select(y[idx] + bias[col], 0.0, row == bp.zero_row);
}
`;

// Zero-Barrier Online Flash-Attention Prefill (when subgroupMinSize >= 32, works on BOTH wave32 & wave64!):
// - @workgroup_size(32): all 32 lanes (p = 0..31 = HEAD_DIM_HALF) sit in ONE single subgroup!
// - Processes 4 consecutive query rows simultaneously, reusing each coalesced K & V load 4x.
// - ZERO var<workgroup> shared memory and ZERO workgroupBarrier() in the entire attention pass!
// - Falls back cleanly to barrier-free-K-loop 128-thread attention when subgroups are unavailable.
function buildKvPrefillWgsl(dim: number, numHeads: number, useDirectSubgroup32: boolean): string {
  const qkvDim = dim * 3;
  const vOff = dim * 2;
  if (useDirectSubgroup32) {
    return /* wgsl */ `enable subgroups;
${WGSL_COMMON}

const NUM_HEADS: u32 = ${numHeads}u;
const HEAD_DIM: u32 = 64u;
const HEAD_DIM_HALF: u32 = 32u;
const MAX_SEQ_LEN: u32 = 1536u;

@group(0) @binding(0) var<uniform> sp: StepParams;
@group(1) @binding(0) var<storage, read> qkv: array<f32>;
@group(1) @binding(1) var<storage, read_write> kv_cache: array<u32>;
@group(1) @binding(2) var<storage, read_write> attn_out: array<f32>;

fn kv_base_for(slot: u32, is_v: u32, h: u32) -> u32 {
  return (((slot * 2u + is_v) * NUM_HEADS + h) * MAX_SEQ_LEN) * HEAD_DIM_HALF;
}

@compute @workgroup_size(32)
fn write_kv_prefill(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let p = lid.x; let h = wid.x; let t = wid.y;
  if (t >= sp.t_q || h >= NUM_HEADS) { return; }
  let slot = sp.batch;
  let d0 = p << 1u;
  let qkv_base = t * ${qkvDim}u;
  let k_off = qkv_base + ${dim}u + h * HEAD_DIM + d0;
  let v_off = qkv_base + ${vOff}u + h * HEAD_DIM + d0;
  let dst_pos = sp.pos + t;
  kv_cache[kv_base_for(slot, 0u, h) + dst_pos * HEAD_DIM_HALF + p] = pack2x16float(vec2<f32>(qkv[k_off], qkv[k_off + 1u]));
  kv_cache[kv_base_for(slot, 1u, h) + dst_pos * HEAD_DIM_HALF + p] = pack2x16float(vec2<f32>(qkv[v_off], qkv[v_off + 1u]));
}

@compute @workgroup_size(32)
fn attn_prefill(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let p = lid.x;
  let h = wid.x;
  let q_base = wid.y * 4u;
  if (h >= NUM_HEADS || q_base >= sp.t_q) { return; }

  let d0 = p << 1u;
  let q_count = min(4u, sp.t_q - q_base);
  let max_k_len = sp.pos + q_base + q_count;

  let r0 = q_base;
  let r1 = min(q_base + 1u, sp.t_q - 1u);
  let r2 = min(q_base + 2u, sp.t_q - 1u);
  let r3 = min(q_base + 3u, sp.t_q - 1u);

  let o0 = r0 * ${qkvDim}u + h * HEAD_DIM + d0;
  let o1 = r1 * ${qkvDim}u + h * HEAD_DIM + d0;
  let o2 = r2 * ${qkvDim}u + h * HEAD_DIM + d0;
  let o3 = r3 * ${qkvDim}u + h * HEAD_DIM + d0;

  let q0 = vec2<f32>(qkv[o0], qkv[o0 + 1u]);
  let q1 = vec2<f32>(qkv[o1], qkv[o1 + 1u]);
  let q2 = vec2<f32>(qkv[o2], qkv[o2 + 1u]);
  let q3 = vec2<f32>(qkv[o3], qkv[o3 + 1u]);

  let k_head_base = kv_base_for(sp.batch, 0u, h);
  let v_head_base = kv_base_for(sp.batch, 1u, h);

  let k0 = sp.pos + q_base + 1u;
  let k1 = k0 + 1u;
  let k2 = k0 + 2u;
  let k3 = k0 + 3u;

  var m = vec4<f32>(-1e30);
  var l = vec4<f32>(0.0);
  var out0 = vec2<f32>(0.0);
  var out1 = vec2<f32>(0.0);
  var out2 = vec2<f32>(0.0);
  var out3 = vec2<f32>(0.0);

  // 4-step unrolled single-pass FlashAttention: ZERO barriers, ZERO shared memory, ZERO masking in bulk!
  let k0_4 = k0 & ~3u;
  var t = 0u;
  for (; t < k0_4; t += 4u) {
    let ka = unpack2x16float(kv_cache[k_head_base + (t + 0u) * HEAD_DIM_HALF + p]);
    let kb = unpack2x16float(kv_cache[k_head_base + (t + 1u) * HEAD_DIM_HALF + p]);
    let kc = unpack2x16float(kv_cache[k_head_base + (t + 2u) * HEAD_DIM_HALF + p]);
    let kd = unpack2x16float(kv_cache[k_head_base + (t + 3u) * HEAD_DIM_HALF + p]);

    let sa = subgroupAdd(vec4<f32>(dot(q0, ka), dot(q1, ka), dot(q2, ka), dot(q3, ka))) * 0.125;
    let sb = subgroupAdd(vec4<f32>(dot(q0, kb), dot(q1, kb), dot(q2, kb), dot(q3, kb))) * 0.125;
    let sc = subgroupAdd(vec4<f32>(dot(q0, kc), dot(q1, kc), dot(q2, kc), dot(q3, kc))) * 0.125;
    let sd = subgroupAdd(vec4<f32>(dot(q0, kd), dot(q1, kd), dot(q2, kd), dot(q3, kd))) * 0.125;

    let smax = max(max(sa, sb), max(sc, sd));
    let m_new = max(m, smax);
    let alpha = exp(m - m_new);
    let ba = exp(sa - m_new);
    let bb = exp(sb - m_new);
    let bc = exp(sc - m_new);
    let bd = exp(sd - m_new);
    l = l * alpha + (ba + bb + bc + bd);
    m = m_new;

    let va = unpack2x16float(kv_cache[v_head_base + (t + 0u) * HEAD_DIM_HALF + p]);
    let vb = unpack2x16float(kv_cache[v_head_base + (t + 1u) * HEAD_DIM_HALF + p]);
    let vc = unpack2x16float(kv_cache[v_head_base + (t + 2u) * HEAD_DIM_HALF + p]);
    let vd = unpack2x16float(kv_cache[v_head_base + (t + 3u) * HEAD_DIM_HALF + p]);

    out0 = out0 * alpha.x + ba.x * va + bb.x * vb + bc.x * vc + bd.x * vd;
    out1 = out1 * alpha.y + ba.y * va + bb.y * vb + bc.y * vc + bd.y * vd;
    out2 = out2 * alpha.z + ba.z * va + bb.z * vb + bc.z * vc + bd.z * vd;
    out3 = out3 * alpha.w + ba.w * va + bb.w * vb + bc.w * vc + bd.w * vd;
  }
  for (; t < max_k_len; t++) {
    let kv2 = unpack2x16float(kv_cache[k_head_base + t * HEAD_DIM_HALF + p]);
    let s_raw = subgroupAdd(vec4<f32>(dot(q0, kv2), dot(q1, kv2), dot(q2, kv2), dot(q3, kv2))) * 0.125;

    let valid = vec4<bool>(t < k0, t < k1, t < k2, t < k3);
    let s = select(vec4<f32>(-1e30), s_raw, valid);
    let m_new = max(m, s);
    let alpha = exp(m - m_new);
    let beta = select(vec4<f32>(0.0), exp(s - m_new), valid);
    l = l * alpha + beta;
    m = m_new;

    let vv2 = unpack2x16float(kv_cache[v_head_base + t * HEAD_DIM_HALF + p]);
    out0 = out0 * alpha.x + beta.x * vv2;
    out1 = out1 * alpha.y + beta.y * vv2;
    out2 = out2 * alpha.z + beta.z * vv2;
    out3 = out3 * alpha.w + beta.w * vv2;
  }

  let inv_l = vec4<f32>(1.0) / max(l, vec4<f32>(1e-30));
  {
    let out_off = r0 * ${dim}u + h * HEAD_DIM + d0;
    let v = out0 * inv_l.x;
    attn_out[out_off] = v.x; attn_out[out_off + 1u] = v.y;
  }
  if (q_count > 1u) {
    let out_off = r1 * ${dim}u + h * HEAD_DIM + d0;
    let v = out1 * inv_l.y;
    attn_out[out_off] = v.x; attn_out[out_off + 1u] = v.y;
  }
  if (q_count > 2u) {
    let out_off = r2 * ${dim}u + h * HEAD_DIM + d0;
    let v = out2 * inv_l.z;
    attn_out[out_off] = v.x; attn_out[out_off + 1u] = v.y;
  }
  if (q_count > 3u) {
    let out_off = r3 * ${dim}u + h * HEAD_DIM + d0;
    let v = out3 * inv_l.w;
    attn_out[out_off] = v.x; attn_out[out_off + 1u] = v.y;
  }
}
`;
  }

  // Fallback without subgroups: barrier-free-K-loop 128-thread attention (1 query/WG)
  return /* wgsl */ `${WGSL_COMMON}

const NUM_HEADS: u32 = ${numHeads}u;
const HEAD_DIM: u32 = 64u;
const HEAD_DIM_HALF: u32 = 32u;
const MAX_SEQ_LEN: u32 = 1536u;

@group(0) @binding(0) var<uniform> sp: StepParams;
@group(1) @binding(0) var<storage, read> qkv: array<f32>;
@group(1) @binding(1) var<storage, read_write> kv_cache: array<u32>;
@group(1) @binding(2) var<storage, read_write> attn_out: array<f32>;

fn kv_base_for(slot: u32, is_v: u32, h: u32) -> u32 {
  return (((slot * 2u + is_v) * NUM_HEADS + h) * MAX_SEQ_LEN) * HEAD_DIM_HALF;
}

@compute @workgroup_size(32)
fn write_kv_prefill(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let p = lid.x; let h = wid.x; let t = wid.y;
  if (t >= sp.t_q || h >= NUM_HEADS) { return; }
  let slot = sp.batch;
  let d0 = p << 1u;
  let qkv_base = t * ${qkvDim}u;
  let k_off = qkv_base + ${dim}u + h * HEAD_DIM + d0;
  let v_off = qkv_base + ${vOff}u + h * HEAD_DIM + d0;
  let dst_pos = sp.pos + t;
  kv_cache[kv_base_for(slot, 0u, h) + dst_pos * HEAD_DIM_HALF + p] = pack2x16float(vec2<f32>(qkv[k_off], qkv[k_off + 1u]));
  kv_cache[kv_base_for(slot, 1u, h) + dst_pos * HEAD_DIM_HALF + p] = pack2x16float(vec2<f32>(qkv[v_off], qkv[v_off + 1u]));
}

var<workgroup> q_sh: array<f32, 64>;
var<workgroup> scores: array<f32, 1536>;
var<workgroup> red: array<f32, 128>;
var<workgroup> v_acc_sh: array<f32, 256>;

@compute @workgroup_size(128)
fn attn_prefill(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let tid = lid.x; let h = wid.x; let q_row = wid.y;
  if (h >= NUM_HEADS || q_row >= sp.t_q) { return; }
  if (tid < 64u) { q_sh[tid] = qkv[q_row * ${qkvDim}u + h * HEAD_DIM + tid]; }
  workgroupBarrier();

  let k_len = sp.pos + q_row + 1u;
  let k_head_base = kv_base_for(sp.batch, 0u, h);
  let v_head_base = kv_base_for(sp.batch, 1u, h);

  var local_max = -1e30;
  for (var t = tid; t < k_len; t += 128u) {
    let kb = k_head_base + t * HEAD_DIM_HALF;
    var s = 0.0;
    for (var p = 0u; p < 32u; p++) {
      let kv2 = unpack2x16float(kv_cache[kb + p]);
      let d0 = p << 1u;
      s += q_sh[d0] * kv2.x + q_sh[d0 + 1u] * kv2.y;
    }
    s *= 0.125;
    scores[t] = s;
    local_max = max(local_max, s);
  }
  red[tid] = local_max;
  workgroupBarrier();
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    if (tid < stride) { red[tid] = max(red[tid], red[tid + stride]); }
    workgroupBarrier();
  }
  let g_max = red[0];

  var local_sum = 0.0;
  for (var t = tid; t < k_len; t += 128u) {
    let e = exp(scores[t] - g_max);
    scores[t] = e;
    local_sum += e;
  }
  red[tid] = local_sum;
  workgroupBarrier();
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    if (tid < stride) { red[tid] += red[tid + stride]; }
    workgroupBarrier();
  }
  let inv_sum = 1.0 / red[0];
  for (var t = tid; t < k_len; t += 128u) {
    scores[t] *= inv_sum;
  }
  workgroupBarrier();

  let grp = tid >> 5u;
  let p = tid & 31u;
  var acc0 = 0.0;
  var acc1 = 0.0;
  for (var t = grp; t < k_len; t += 4u) {
    let prob = scores[t];
    let vv2 = unpack2x16float(kv_cache[v_head_base + t * HEAD_DIM_HALF + p]);
    acc0 += prob * vv2.x;
    acc1 += prob * vv2.y;
  }
  let sh_off = grp * 64u + (p << 1u);
  v_acc_sh[sh_off] = acc0;
  v_acc_sh[sh_off + 1u] = acc1;
  workgroupBarrier();

  if (tid < 64u) {
    attn_out[q_row * ${dim}u + h * HEAD_DIM + tid] =
      v_acc_sh[tid] + v_acc_sh[64u + tid] + v_acc_sh[128u + tid] + v_acc_sh[192u + tid];
  }
}
`;
}

// Zero-Barrier Online Flash-Attention Decode (works on BOTH wave32 & wave64 via @workgroup_size(32)!)
function buildKvDecodeWgsl(dim: number, numHeads: number, useDirectSubgroup32: boolean): string {
  const qkvDim = dim * 3;
  const vOff = dim * 2;
  if (useDirectSubgroup32) {
    return /* wgsl */ `enable subgroups;
${WGSL_COMMON}

const NUM_HEADS: u32 = ${numHeads}u;
const HEAD_DIM: u32 = 64u;
const HEAD_DIM_HALF: u32 = 32u;
const MAX_SEQ_LEN: u32 = 1536u;

@group(0) @binding(0) var<uniform> sp: StepParams;
@group(1) @binding(0) var<storage, read> qkv: array<f32>;
@group(1) @binding(1) var<storage, read_write> kv_cache: array<u32>;
@group(1) @binding(2) var<storage, read_write> attn_out: array<f32>;

fn kv_base_for(slot: u32, is_v: u32, h: u32) -> u32 {
  return (((slot * 2u + is_v) * NUM_HEADS + h) * MAX_SEQ_LEN) * HEAD_DIM_HALF;
}

@compute @workgroup_size(32)
fn kv_attn_decode_batch(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let p = lid.x;
  let h = wid.x;
  let b = wid.y;
  if (h >= NUM_HEADS || b >= sp.batch) { return; }

  let d0 = p << 1u;
  let qkv_base = b * ${qkvDim}u;
  let q_off = qkv_base + h * HEAD_DIM + d0;
  let k_off = qkv_base + ${dim}u + h * HEAD_DIM + d0;
  let v_off = qkv_base + ${vOff}u + h * HEAD_DIM + d0;

  let q_val = vec2<f32>(qkv[q_off], qkv[q_off + 1u]);
  let k_new = vec2<f32>(qkv[k_off], qkv[k_off + 1u]);
  let v_new = vec2<f32>(qkv[v_off], qkv[v_off + 1u]);

  let k_head_base = kv_base_for(b, 0u, h);
  let v_head_base = kv_base_for(b, 1u, h);
  kv_cache[k_head_base + sp.pos * HEAD_DIM_HALF + p] = pack2x16float(k_new);
  kv_cache[v_head_base + sp.pos * HEAD_DIM_HALF + p] = pack2x16float(v_new);

  var m = -1e30;
  var l = 0.0;
  var out_v = vec2<f32>(0.0);

  // 4-step unrolled single-pass zero-barrier Online Flash-Attention:
  // 4x fewer subgroupAdd syncs, 4x fewer alpha rescalings, 4x better KV memory-latency hiding!
  let pos4 = sp.pos & ~3u;
  var t = 0u;
  for (; t < pos4; t += 4u) {
    let k0 = unpack2x16float(kv_cache[k_head_base + (t + 0u) * HEAD_DIM_HALF + p]);
    let k1 = unpack2x16float(kv_cache[k_head_base + (t + 1u) * HEAD_DIM_HALF + p]);
    let k2 = unpack2x16float(kv_cache[k_head_base + (t + 2u) * HEAD_DIM_HALF + p]);
    let k3 = unpack2x16float(kv_cache[k_head_base + (t + 3u) * HEAD_DIM_HALF + p]);
    let s = subgroupAdd(vec4<f32>(dot(q_val, k0), dot(q_val, k1), dot(q_val, k2), dot(q_val, k3))) * 0.125;

    let smax = max(max(s.x, s.y), max(s.z, s.w));
    let m_new = max(m, smax);
    let alpha = exp(m - m_new);
    let beta = exp(s - vec4<f32>(m_new));
    l = l * alpha + (beta.x + beta.y + beta.z + beta.w);
    m = m_new;

    let v0 = unpack2x16float(kv_cache[v_head_base + (t + 0u) * HEAD_DIM_HALF + p]);
    let v1 = unpack2x16float(kv_cache[v_head_base + (t + 1u) * HEAD_DIM_HALF + p]);
    let v2 = unpack2x16float(kv_cache[v_head_base + (t + 2u) * HEAD_DIM_HALF + p]);
    let v3 = unpack2x16float(kv_cache[v_head_base + (t + 3u) * HEAD_DIM_HALF + p]);
    out_v = out_v * alpha + beta.x * v0 + beta.y * v1 + beta.z * v2 + beta.w * v3;
  }
  for (; t < sp.pos; t++) {
    let kv2 = unpack2x16float(kv_cache[k_head_base + t * HEAD_DIM_HALF + p]);
    let s = subgroupAdd(dot(q_val, kv2)) * 0.125;
    let m_new = max(m, s);
    let alpha = exp(m - m_new);
    let beta = exp(s - m_new);
    l = l * alpha + beta;
    m = m_new;
    let vv2 = unpack2x16float(kv_cache[v_head_base + t * HEAD_DIM_HALF + p]);
    out_v = out_v * alpha + beta * vv2;
  }
  // Include current token (pos) directly from registers (no cache round-trip!)
  {
    let s = subgroupAdd(dot(q_val, k_new)) * 0.125;
    let m_new = max(m, s);
    let alpha = exp(m - m_new);
    let beta = exp(s - m_new);
    l = l * alpha + beta;
    out_v = out_v * alpha + beta * v_new;
  }

  let res = out_v / max(l, 1e-30);
  let out_off = b * ${dim}u + h * HEAD_DIM + d0;
  attn_out[out_off] = res.x;
  attn_out[out_off + 1u] = res.y;
}
`;
  }

  // Fallback without subgroups: barrier-free-K-loop 128-thread attention
  return /* wgsl */ `${WGSL_COMMON}

const NUM_HEADS: u32 = ${numHeads}u;
const HEAD_DIM: u32 = 64u;
const HEAD_DIM_HALF: u32 = 32u;
const MAX_SEQ_LEN: u32 = 1536u;

@group(0) @binding(0) var<uniform> sp: StepParams;
@group(1) @binding(0) var<storage, read> qkv: array<f32>;
@group(1) @binding(1) var<storage, read_write> kv_cache: array<u32>;
@group(1) @binding(2) var<storage, read_write> attn_out: array<f32>;

fn kv_base_for(slot: u32, is_v: u32, h: u32) -> u32 {
  return (((slot * 2u + is_v) * NUM_HEADS + h) * MAX_SEQ_LEN) * HEAD_DIM_HALF;
}

var<workgroup> q_sh: array<f32, 64>;
var<workgroup> scores: array<f32, 1536>;
var<workgroup> red: array<f32, 128>;
var<workgroup> v_acc_sh: array<f32, 256>;

@compute @workgroup_size(128)
fn kv_attn_decode_batch(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let tid = lid.x; let h = wid.x; let b = wid.y;
  if (h >= NUM_HEADS || b >= sp.batch) { return; }

  let qkv_base = b * ${qkvDim}u;
  if (tid < 64u) { q_sh[tid] = qkv[qkv_base + h * HEAD_DIM + tid]; }
  if (tid < 32u) {
    let d0 = tid << 1u;
    let k_off = qkv_base + ${dim}u + h * HEAD_DIM + d0;
    let v_off = qkv_base + ${vOff}u + h * HEAD_DIM + d0;
    kv_cache[kv_base_for(b, 0u, h) + sp.pos * HEAD_DIM_HALF + tid] = pack2x16float(vec2<f32>(qkv[k_off], qkv[k_off + 1u]));
    kv_cache[kv_base_for(b, 1u, h) + sp.pos * HEAD_DIM_HALF + tid] = pack2x16float(vec2<f32>(qkv[v_off], qkv[v_off + 1u]));
  }
  workgroupBarrier();

  let k_len = sp.pos + 1u;
  let k_head_base = kv_base_for(b, 0u, h);
  let v_head_base = kv_base_for(b, 1u, h);

  var local_max = -1e30;
  for (var t = tid; t < k_len; t += 128u) {
    let kb = k_head_base + t * HEAD_DIM_HALF;
    var s = 0.0;
    for (var p = 0u; p < 32u; p++) {
      let kv2 = unpack2x16float(kv_cache[kb + p]);
      let d0 = p << 1u;
      s += q_sh[d0] * kv2.x + q_sh[d0 + 1u] * kv2.y;
    }
    s *= 0.125;
    scores[t] = s;
    local_max = max(local_max, s);
  }
  red[tid] = local_max;
  workgroupBarrier();
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    if (tid < stride) { red[tid] = max(red[tid], red[tid + stride]); }
    workgroupBarrier();
  }
  let g_max = red[0];

  var local_sum = 0.0;
  for (var t = tid; t < k_len; t += 128u) {
    let e = exp(scores[t] - g_max);
    scores[t] = e;
    local_sum += e;
  }
  red[tid] = local_sum;
  workgroupBarrier();
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    if (tid < stride) { red[tid] += red[tid + stride]; }
    workgroupBarrier();
  }
  let inv_sum = 1.0 / red[0];
  for (var t = tid; t < k_len; t += 128u) {
    scores[t] *= inv_sum;
  }
  workgroupBarrier();

  let grp = tid >> 5u;
  let p = tid & 31u;
  var acc0 = 0.0;
  var acc1 = 0.0;
  for (var t = grp; t < k_len; t += 4u) {
    let prob = scores[t];
    let vv2 = unpack2x16float(kv_cache[v_head_base + t * HEAD_DIM_HALF + p]);
    acc0 += prob * vv2.x;
    acc1 += prob * vv2.y;
  }
  let sh_off = grp * 64u + (p << 1u);
  v_acc_sh[sh_off] = acc0;
  v_acc_sh[sh_off + 1u] = acc1;
  workgroupBarrier();

  if (tid < 64u) {
    attn_out[b * ${dim}u + h * HEAD_DIM + tid] =
      v_acc_sh[tid] + v_acc_sh[64u + tid] + v_acc_sh[128u + tid] + v_acc_sh[192u + tid];
  }
}
`;
}

const WGSL_ARGMAX = /* wgsl */ `
${WGSL_COMMON}

@group(0) @binding(0) var<uniform> sp: StepParams;
@group(1) @binding(0) var<storage, read> logits: array<f32>;
@group(1) @binding(1) var<storage, read> forbidden: array<u32>;
@group(1) @binding(2) var<storage, read_write> tokens: array<u32>;

var<workgroup> best_val: array<f32, 256>;
var<workgroup> best_idx: array<u32, 256>;

@compute @workgroup_size(256)
fn argmax_batch(@builtin(local_invocation_id) lid: vec3<u32>, @builtin(workgroup_id) wid: vec3<u32>) {
  let tid = lid.x;
  let b = wid.x;
  let is_prefill = sp.t_q > 1u;
  let logit_base = select(b * 1393u, 0u, is_prefill);

  var mv = -1e30;
  var mi = 0u;
  for (var i = tid; i < 1393u; i += 256u) {
    if (forbidden[i] == 0u) {
      let v = logits[logit_base + i];
      if (v > mv) { mv = v; mi = i; }
    }
  }
  best_val[tid] = mv;
  best_idx[tid] = mi;
  workgroupBarrier();
  for (var s = 128u; s > 0u; s >>= 1u) {
    if (tid < s) {
      if (best_val[tid + s] > best_val[tid] || (best_val[tid + s] == best_val[tid] && best_idx[tid + s] < best_idx[tid])) {
        best_val[tid] = best_val[tid + s];
        best_idx[tid] = best_idx[tid + s];
      }
    }
    workgroupBarrier();
  }
  if (tid == 0u) {
    let dst = select(sp.tok_write * sp.batch + b, 0u, is_prefill);
    tokens[dst] = best_idx[0];
  }
}
`;

// ---------------------------------------------------------------------------
// Batched Q4 WebGPU Engine
// ---------------------------------------------------------------------------

interface LayerBindings {
  norm1BG: GPUBindGroup;
  qkvBG: GPUBindGroup;
  kvAttnBG: GPUBindGroup;
  outProjBG: GPUBindGroup;
  norm2BG: GPUBindGroup;
  ffn1BG: GPUBindGroup;
  ffn2BG: GPUBindGroup;
}

export class MuScriptorWebGPU {
  private device: GPUDevice;
  readonly meta: WgpuQ4Meta;
  readonly adapterName: string;
  readonly maxBatch: number;
  readonly decodeChain: number;
  readonly isConstrainedGpu: boolean;
  private useSubgroupFlashAttn: boolean;
  private gemmTileSize: number;
  private gemvRowsPerWg: number;
  private lastDecodeBatch = 0;
  private isDestroyed = false;
  private onDeviceLostCb?: (reason: string) => void;

  private hann: Float32Array;
  private melFbSparse: Array<{ bins: Uint16Array; weights: Float32Array }>;
  private instEmb: Float32Array;
  private dsEmb: Float32Array;
  private tokEmbF32: Float32Array;

  private padded = new Float32Array(80000 + 2 * HALF_FFT);
  private fftRe = new Float32Array(N_FFT);
  private fftIm = new Float32Array(N_FFT);
  private mag = new Float32Array(N_FREQS);
  private logMel = new Float32Array(500 * N_MELS);

  private bufMel: GPUBuffer;
  private bufX: GPUBuffer;
  private bufNorm: GPUBuffer;
  private bufQKV: GPUBuffer;
  private bufAttn: GPUBuffer;
  private bufFFN: GPUBuffer;
  private bufLogits: GPUBuffer;
  private bufForbidden: GPUBuffer;
  private bufTokens: GPUBuffer;
  private bufReadback: GPUBuffer;

  private bufStepParams: GPUBuffer;
  private stepParamsCpu = new Uint32Array((DECODE_CHAIN * UNIFORM_STRIDE) / 4);
  private bufStepPrefill: GPUBuffer;
  private bufStepFinalNorm: GPUBuffer;

  private mpDecodeQkv: GPUBuffer;
  private mpDecodeOut: GPUBuffer;
  private mpDecodeFfn1: GPUBuffer;
  private mpDecodeFfn2: GPUBuffer;
  private mpDecodeLmHead: GPUBuffer;
  private mpPrefillQkv: GPUBuffer;
  private mpPrefillOut: GPUBuffer;
  private mpPrefillFfn1: GPUBuffer;
  private mpPrefillFfn2: GPUBuffer;
  private mpMelProj: GPUBuffer;
  private bpMelBias: GPUBuffer;

  private plEmbedNextBatch: GPUComputePipeline;
  private plAddPosPrefill: GPUComputePipeline;
  private plLayerNorm: GPUComputePipeline;
  private plGemvQ4Write: GPUComputePipeline;
  private plGemvQ4Add: GPUComputePipeline;
  private plGemvQ4Gelu: GPUComputePipeline;
  private plGemvQ8Write: GPUComputePipeline;
  private plGemmQ4Write: GPUComputePipeline;
  private plGemmQ4Add: GPUComputePipeline;
  private plGemmQ4Gelu: GPUComputePipeline;
  private plGemmQ8Write: GPUComputePipeline;
  private plAddBiasZero: GPUComputePipeline;
  private plWriteKvPrefill: GPUComputePipeline;
  private plAttnPrefill: GPUComputePipeline;
  private plKvAttnDecodeBatch: GPUComputePipeline;
  private plArgmaxBatch: GPUComputePipeline;

  private bgStepDynamic: GPUBindGroup;
  private bgStepPrefill: GPUBindGroup;
  private bgStepFinalNorm: GPUBindGroup;
  private bgEmbed: GPUBindGroup;
  private bgOutNorm: GPUBindGroup;
  private bgLmHead: GPUBindGroup;
  private bgArgmax: GPUBindGroup;
  private bgMelProjMat: GPUBindGroup;
  private bgMelProjData: GPUBindGroup;
  private bgMelBiasParams: GPUBindGroup;
  private bgMelBiasData: GPUBindGroup;

  private bgMpDecodeQkv: GPUBindGroup;
  private bgMpDecodeOut: GPUBindGroup;
  private bgMpDecodeFfn1: GPUBindGroup;
  private bgMpDecodeFfn2: GPUBindGroup;
  private bgMpDecodeLmHead: GPUBindGroup;
  private bgMpPrefillQkv: GPUBindGroup;
  private bgMpPrefillOut: GPUBindGroup;
  private bgMpPrefillFfn1: GPUBindGroup;
  private bgMpPrefillFfn2: GPUBindGroup;

  private layerBindings: LayerBindings[] = [];

  static async create(
    meta: WgpuQ4Meta,
    weightsBuf: ArrayBuffer,
    options: { onDeviceLost?: (reason: string) => void } = {},
  ): Promise<MuScriptorWebGPU> {
    if (typeof navigator === "undefined" || !("gpu" in navigator)) {
      throw new Error("当前浏览器不支持 WebGPU，请升级至新版 Chrome / Safari 或改用桌面端浏览器。");
    }

    // Try high-performance first, then fall back to default adapter (needed on some mobile GPUs)
    let adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" }).catch(() => null);
    if (!adapter) {
      adapter = await navigator.gpu.requestAdapter().catch(() => null);
    }
    if (!adapter) {
      throw new Error("无法获取 WebGPU 显卡设备，请检查浏览器硬件加速或稍后重试。");
    }

    const info = (adapter as unknown as {
      info?: { vendor?: string; architecture?: string; device?: string; description?: string };
    }).info;
    const adapterName =
      [info?.vendor, info?.device, info?.description, info?.architecture].filter(Boolean).join(" / ") ||
      "WebGPU";

    // Detect mobile / memory-constrained devices broadly (UA, deviceMemory, or tight WebGPU limits)
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const devMem =
      typeof navigator !== "undefined"
        ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory
        : undefined;
    const isMobileUa = /Mobi|Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(ua);
    const isLowMem = typeof devMem === "number" && devMem > 0 && devMem <= 6;
    const isTightGpuLimit =
      adapter.limits.maxBufferSize <= 256 * 1024 * 1024 ||
      adapter.limits.maxStorageBufferBindingSize <= 128 * 1024 * 1024;
    const isConstrainedGpu = isMobileUa || isLowMem || isTightGpuLimit;

    // Always use B=1 (sequential chunks with prelude_forcing, matching official MuScriptor's
    // highest-accuracy default):
    // 1. Enables teacher-forced tie prologues on every 5s boundary so instruments and held notes
    //    never randomly drop out or go blank mid-song.
    // 2. Cuts KV cache VRAM by 4x (Small: 42 MB, Medium: 96 MB), preventing mobile WebGPU OOM!
    const isMedium = meta.num_layers >= 20;
    const maxBatch = 1;
    const decodeChain = isConstrainedGpu ? (isMedium ? 4 : 8) : DECODE_CHAIN;

    let lastErr: unknown = null;

    {
      // Opportunistically request hardware shader-f16 & subgroups for 2-4x higher throughput;
      // fall back cleanly to core WebGPU 1.0 if a mobile driver declines optional features.
      const optFeatures: GPUFeatureName[] = [];
      if (adapter.features.has("shader-f16")) optFeatures.push("shader-f16");
      if (adapter.features.has("subgroups" as GPUFeatureName)) {
        optFeatures.push("subgroups" as GPUFeatureName);
      }

      let device: GPUDevice;
      try {
        device = optFeatures.length > 0
          ? await adapter.requestDevice({ requiredFeatures: optFeatures })
          : await adapter.requestDevice();
      } catch {
        try {
          device = await adapter.requestDevice();
        } catch (reqErr) {
          throw reqErr instanceof Error
            ? reqErr
            : new Error("WebGPU 设备初始化失败，请检查浏览器硬件加速或改用 Small 模型。");
        }
      }

      const sgInfo = info as { subgroupMinSize?: number; subgroupMaxSize?: number } | undefined;
      const hasF16 = device.features.has("shader-f16");
      const hasSubgroups = device.features.has("subgroups" as GPUFeatureName);
      const sgMin = sgInfo?.subgroupMinSize ?? 0;
      // For @workgroup_size(32), subgroupMinSize >= 32 guarantees all 32 lanes sit in ONE subgroup
      // (valid on BOTH wave32 and wave64 GPUs: AMD RDNA, NVIDIA, Apple Silicon, Adreno!)
      const useDirectSubgroup32 = hasSubgroups && sgMin >= 32;

      device.pushErrorScope("out-of-memory");
      device.pushErrorScope("validation");

      let instance: MuScriptorWebGPU | null = null;
      let syncErr: unknown = null;
      try {
        instance = new MuScriptorWebGPU(
          device,
          meta,
          weightsBuf,
          adapterName,
          maxBatch,
          decodeChain,
          isConstrainedGpu,
          hasF16,
          useDirectSubgroup32,
          options.onDeviceLost,
        );
      } catch (err) {
        syncErr = err;
      }

      const validationErr = await device.popErrorScope().catch(() => null);
      const oomErr = await device.popErrorScope().catch(() => null);

      if (!syncErr && !validationErr && !oomErr && instance) {
        return instance;
      }

      try {
        instance?.destroy();
        if (!instance) device.destroy();
      } catch {
        // Ignore teardown errors
      }

      if (oomErr) {
        lastErr = new Error(
          isMedium
            ? `显存不足，无法初始化 Medium 模型（${oomErr.message || "Out of memory"}），建议切换回「快速标准 (Small · 推荐)」。`
            : `显存不足（${oomErr.message || "Out of memory"}），请关闭其他标签页后重试。`,
        );
        throw lastErr;
      }
      if (validationErr) {
        lastErr = new Error(
          `WebGPU 初始化校验失败：${validationErr.message || "validation error"}` +
            (isMedium ? "（移动端建议改用 Small 模型）" : ""),
        );
        throw lastErr;
      }
      throw syncErr instanceof Error
        ? syncErr
        : new Error("WebGPU 引擎初始化失败，请切换回「快速标准 (Small · 推荐)」重试。");
    }
  }

  private constructor(
    device: GPUDevice,
    meta: WgpuQ4Meta,
    weightsBuf: ArrayBuffer,
    adapterName: string,
    maxBatch: number,
    decodeChain: number,
    isConstrainedGpu: boolean,
    hasF16: boolean,
    useDirectSubgroup32: boolean,
    onDeviceLost?: (reason: string) => void,
  ) {
    this.device = device;
    this.meta = meta;
    this.adapterName = adapterName;
    this.maxBatch = maxBatch;
    this.decodeChain = decodeChain;
    this.isConstrainedGpu = isConstrainedGpu;
    this.useSubgroupFlashAttn = useDirectSubgroup32;
    this.gemmTileSize = hasF16 ? 128 : 64;
    this.gemvRowsPerWg = useDirectSubgroup32 && hasF16 ? 16 : 4;
    this.onDeviceLostCb = onDeviceLost;

    void device.lost.then((info) => {
      if (this.isDestroyed) return;
      this.isDestroyed = true;
      this.onDeviceLostCb?.(info?.message || info?.reason || "GPU device lost");
    });

    const getSlice = (name: string) => meta.tensors[name];
    const hannT = getSlice("hann");
    this.hann = new Float32Array(weightsBuf.slice(hannT.offset, hannT.offset + hannT.bytes));

    const melFbT = getSlice("mel_fb");
    const melFbDense = float16ToFloat32(new Uint16Array(weightsBuf, melFbT.offset, melFbT.bytes / 2));
    this.melFbSparse = new Array(N_MELS);
    for (let m = 0; m < N_MELS; m++) {
      const bins: number[] = [];
      const weights: number[] = [];
      for (let f = 0; f < N_FREQS; f++) {
        const w = melFbDense[f * N_MELS + m];
        if (w !== 0) { bins.push(f); weights.push(w); }
      }
      this.melFbSparse[m] = { bins: new Uint16Array(bins), weights: new Float32Array(weights) };
    }

    const instT = getSlice("inst_emb");
    this.instEmb = new Float32Array(weightsBuf.slice(instT.offset, instT.offset + instT.bytes));
    const dsT = getSlice("ds_emb");
    this.dsEmb = new Float32Array(weightsBuf.slice(dsT.offset, dsT.offset + dsT.bytes));
    const tokT = getSlice("tok_emb");
    this.tokEmbF32 = float16ToFloat32(new Uint16Array(weightsBuf, tokT.offset, tokT.bytes / 2));

    // Upload read-only weight buffers via mappedAtCreation: true to avoid the 168 MB
    // queue.writeBuffer staging-buffer peak memory spike on mobile GPUs.
    const createStaticStorage = (byteOffset: number, byteLength: number): GPUBuffer => {
      const alignedSize = (byteLength + 3) & ~3;
      const b = device.createBuffer({
        size: alignedSize,
        usage: GPUBufferUsage.STORAGE,
        mappedAtCreation: true,
      });
      new Uint8Array(b.getMappedRange(), 0, byteLength).set(
        new Uint8Array(weightsBuf, byteOffset, byteLength),
      );
      b.unmap();
      return b;
    };

    const globalBuf = createStaticStorage(0, meta.global_bytes);
    const layerBufs: GPUBuffer[] = meta.layers.map((lr) => createStaticStorage(lr.start, lr.bytes));

    // KV cache: [maxBatch, 2, 12, 1024, 32] u32 (25.16 MB/layer for B=8, 12.58 MB/layer for B=4)
    const kvBytesPerLayer = maxBatch * 2 * meta.num_heads * MAX_SEQ * (meta.head_dim / 2) * 4;
    const kvBufs: GPUBuffer[] = Array.from({ length: meta.num_layers }, () =>
      device.createBuffer({ size: kvBytesPerLayer, usage: GPUBufferUsage.STORAGE }),
    );

    const mkStorage = (bytes: number, extra = 0) =>
      device.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | extra });

    const dim = meta.dim;
    const ffnDim = meta.ffn_dim;
    this.bufMel = mkStorage(500 * N_MELS * 4, GPUBufferUsage.COPY_DST);
    this.bufX = mkStorage(MAX_PREFILL * dim * 4, GPUBufferUsage.COPY_DST);
    this.bufNorm = mkStorage(MAX_PREFILL * dim * 4);
    this.bufQKV = mkStorage(MAX_PREFILL * (3 * dim) * 4);
    this.bufAttn = mkStorage(MAX_PREFILL * dim * 4);
    this.bufFFN = mkStorage(MAX_PREFILL * ffnDim * 4);
    this.bufLogits = mkStorage(maxBatch * 1393 * 4);
    this.bufForbidden = mkStorage(1393 * 4, GPUBufferUsage.COPY_DST);
    this.bufTokens = mkStorage((DECODE_CHAIN + 1) * maxBatch * 4, GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC);
    this.bufReadback = device.createBuffer({
      size: DECODE_CHAIN * maxBatch * 4,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });

    const mkUniform = (bytes: number, init?: Uint32Array) => {
      const b = device.createBuffer({ size: bytes, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      if (init) device.queue.writeBuffer(b, 0, init.buffer, init.byteOffset, init.byteLength);
      return b;
    };

    this.bufStepParams = mkUniform(DECODE_CHAIN * UNIFORM_STRIDE);
    this.bufStepPrefill = mkUniform(32);
    this.bufStepFinalNorm = mkUniform(32);

    this.mpDecodeQkv = mkUniform(16, new Uint32Array([1, dim * 3, dim, 0]));
    this.mpDecodeOut = mkUniform(16, new Uint32Array([1, dim, dim, 0]));
    this.mpDecodeFfn1 = mkUniform(16, new Uint32Array([1, ffnDim, dim, 0]));
    this.mpDecodeFfn2 = mkUniform(16, new Uint32Array([1, dim, ffnDim, 0]));
    this.mpDecodeLmHead = mkUniform(16, new Uint32Array([1, 1393, dim, 0]));
    this.lastDecodeBatch = 1;
    this.mpPrefillQkv = mkUniform(16);
    this.mpPrefillOut = mkUniform(16);
    this.mpPrefillFfn1 = mkUniform(16);
    this.mpPrefillFfn2 = mkUniform(16);
    this.mpMelProj = mkUniform(16, new Uint32Array([500, dim, 512, 0]));
    this.bpMelBias = mkUniform(16, new Uint32Array([500, dim, 0, 500]));

    const bglStepDyn = device.createBindGroupLayout({
      entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "uniform", hasDynamicOffset: true } }],
    });
    const bglUStatic = device.createBindGroupLayout({
      entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "uniform" } }],
    });
    const bglEmbed = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
      ],
    });
    const bgl4 = (rw3 = true) =>
      device.createBindGroupLayout({
        entries: [
          { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
          { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
          { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
          { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: rw3 ? "storage" : "read-only-storage" } },
        ],
      });
    const bglNorm = bgl4(true);
    const bglMat = bgl4(true);
    const bglBias = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
      ],
    });
    const bglKv = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
      ],
    });

    const mkPl = (mod: GPUShaderModule, entryPoint: string, bgls: GPUBindGroupLayout[]) =>
      device.createComputePipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: bgls }),
        compute: { module: mod, entryPoint },
      });

    const modEmbed = device.createShaderModule({ code: buildEmbedPosWgsl(dim) });
    this.plEmbedNextBatch = mkPl(modEmbed, "embed_next_token_batch", [bglStepDyn, bglEmbed]);
    this.plAddPosPrefill = mkPl(modEmbed, "add_pos_prefill", [bglStepDyn, bglEmbed]);

    this.plLayerNorm = mkPl(device.createShaderModule({ code: buildLayerNormWgsl(dim, useDirectSubgroup32) }), "layer_norm", [bglStepDyn, bglNorm]);

    const modGemvQ4 = device.createShaderModule({ code: buildGemvQ4Wgsl(useDirectSubgroup32, hasF16) });
    this.plGemvQ4Write = mkPl(modGemvQ4, "gemv_q4_write", [bglUStatic, bglMat]);
    this.plGemvQ4Add = mkPl(modGemvQ4, "gemv_q4_add", [bglUStatic, bglMat]);
    this.plGemvQ4Gelu = mkPl(modGemvQ4, "gemv_q4_gelu", [bglUStatic, bglMat]);

    this.plGemvQ8Write = mkPl(device.createShaderModule({ code: buildGemvQ8Wgsl(useDirectSubgroup32) }), "gemv_q8_write", [bglUStatic, bglMat]);

    const modGemmQ4 = device.createShaderModule({ code: buildGemmQ4Wgsl(hasF16) });
    this.plGemmQ4Write = mkPl(modGemmQ4, "gemm_q4_write", [bglUStatic, bglMat]);
    this.plGemmQ4Add = mkPl(modGemmQ4, "gemm_q4_add", [bglUStatic, bglMat]);
    this.plGemmQ4Gelu = mkPl(modGemmQ4, "gemm_q4_gelu", [bglUStatic, bglMat]);

    this.plGemmQ8Write = mkPl(device.createShaderModule({ code: WGSL_GEMM_Q8 }), "gemm_q8_write", [bglUStatic, bglMat]);
    this.plAddBiasZero = mkPl(device.createShaderModule({ code: WGSL_ADD_BIAS_MASK }), "add_bias_and_zero", [bglUStatic, bglBias]);

    const modKvPrefill = device.createShaderModule({ code: buildKvPrefillWgsl(dim, meta.num_heads, useDirectSubgroup32) });
    this.plWriteKvPrefill = mkPl(modKvPrefill, "write_kv_prefill", [bglStepDyn, bglKv]);
    this.plAttnPrefill = mkPl(modKvPrefill, "attn_prefill", [bglStepDyn, bglKv]);

    const modKvDecode = device.createShaderModule({ code: buildKvDecodeWgsl(dim, meta.num_heads, useDirectSubgroup32) });
    this.plKvAttnDecodeBatch = mkPl(modKvDecode, "kv_attn_decode_batch", [bglStepDyn, bglKv]);

    this.plArgmaxBatch = mkPl(device.createShaderModule({ code: WGSL_ARGMAX }), "argmax_batch", [bglStepDyn, bglEmbed]);

    this.bgStepDynamic = device.createBindGroup({ layout: bglStepDyn, entries: [{ binding: 0, resource: { buffer: this.bufStepParams, offset: 0, size: 32 } }] });
    this.bgStepPrefill = device.createBindGroup({ layout: bglStepDyn, entries: [{ binding: 0, resource: { buffer: this.bufStepPrefill, offset: 0, size: 32 } }] });
    this.bgStepFinalNorm = device.createBindGroup({ layout: bglStepDyn, entries: [{ binding: 0, resource: { buffer: this.bufStepFinalNorm, offset: 0, size: 32 } }] });

    const mkU = (b: GPUBuffer) => device.createBindGroup({ layout: bglUStatic, entries: [{ binding: 0, resource: { buffer: b } }] });
    this.bgMpDecodeQkv = mkU(this.mpDecodeQkv);
    this.bgMpDecodeOut = mkU(this.mpDecodeOut);
    this.bgMpDecodeFfn1 = mkU(this.mpDecodeFfn1);
    this.bgMpDecodeFfn2 = mkU(this.mpDecodeFfn2);
    this.bgMpDecodeLmHead = mkU(this.mpDecodeLmHead);
    this.bgMpPrefillQkv = mkU(this.mpPrefillQkv);
    this.bgMpPrefillOut = mkU(this.mpPrefillOut);
    this.bgMpPrefillFfn1 = mkU(this.mpPrefillFfn1);
    this.bgMpPrefillFfn2 = mkU(this.mpPrefillFfn2);
    this.bgMelProjMat = mkU(this.mpMelProj);
    this.bgMelBiasParams = mkU(this.bpMelBias);

    const gEntry = (name: string) => {
      const t = meta.tensors[name];
      return { buffer: globalBuf, offset: t.offset, size: t.bytes };
    };

    this.bgEmbed = device.createBindGroup({
      layout: bglEmbed,
      entries: [
        { binding: 0, resource: gEntry("tok_emb") },
        { binding: 1, resource: { buffer: this.bufTokens } },
        { binding: 2, resource: { buffer: this.bufX } },
      ],
    });
    this.bgOutNorm = device.createBindGroup({
      layout: bglNorm,
      entries: [
        { binding: 0, resource: { buffer: this.bufX } },
        { binding: 1, resource: gEntry("out_norm.w") },
        { binding: 2, resource: gEntry("out_norm.b") },
        { binding: 3, resource: { buffer: this.bufNorm } },
      ],
    });
    this.bgLmHead = device.createBindGroup({
      layout: bglMat,
      entries: [
        { binding: 0, resource: { buffer: this.bufNorm } },
        { binding: 1, resource: gEntry("lm_head.q") },
        { binding: 2, resource: gEntry("lm_head.s") },
        { binding: 3, resource: { buffer: this.bufLogits } },
      ],
    });
    this.bgArgmax = device.createBindGroup({
      layout: bglEmbed,
      entries: [
        { binding: 0, resource: { buffer: this.bufLogits } },
        { binding: 1, resource: { buffer: this.bufForbidden } },
        { binding: 2, resource: { buffer: this.bufTokens } },
      ],
    });
    this.bgMelProjData = device.createBindGroup({
      layout: bglMat,
      entries: [
        { binding: 0, resource: { buffer: this.bufMel } },
        { binding: 1, resource: gEntry("mel_proj.q") },
        { binding: 2, resource: gEntry("mel_proj.s") },
        { binding: 3, resource: { buffer: this.bufX } },
      ],
    });
    this.bgMelBiasData = device.createBindGroup({
      layout: bglBias,
      entries: [
        { binding: 0, resource: gEntry("mel_proj.b") },
        { binding: 1, resource: { buffer: this.bufX } },
      ],
    });

    for (let i = 0; i < meta.num_layers; i++) {
      const lb = layerBufs[i];
      const baseOff = meta.layers[i].start;
      const lEntry = (name: string) => {
        const t = meta.tensors[name];
        return { buffer: lb, offset: t.offset - baseOff, size: t.bytes };
      };
      this.layerBindings.push({
        norm1BG: device.createBindGroup({
          layout: bglNorm,
          entries: [
            { binding: 0, resource: { buffer: this.bufX } },
            { binding: 1, resource: lEntry(`L${i}.norm1.w`) },
            { binding: 2, resource: lEntry(`L${i}.norm1.b`) },
            { binding: 3, resource: { buffer: this.bufNorm } },
          ],
        }),
        qkvBG: device.createBindGroup({
          layout: bglMat,
          entries: [
            { binding: 0, resource: { buffer: this.bufNorm } },
            { binding: 1, resource: lEntry(`L${i}.qkv.q`) },
            { binding: 2, resource: lEntry(`L${i}.qkv.s`) },
            { binding: 3, resource: { buffer: this.bufQKV } },
          ],
        }),
        kvAttnBG: device.createBindGroup({
          layout: bglKv,
          entries: [
            { binding: 0, resource: { buffer: this.bufQKV } },
            { binding: 1, resource: { buffer: kvBufs[i] } },
            { binding: 2, resource: { buffer: this.bufAttn } },
          ],
        }),
        outProjBG: device.createBindGroup({
          layout: bglMat,
          entries: [
            { binding: 0, resource: { buffer: this.bufAttn } },
            { binding: 1, resource: lEntry(`L${i}.out_proj.q`) },
            { binding: 2, resource: lEntry(`L${i}.out_proj.s`) },
            { binding: 3, resource: { buffer: this.bufX } },
          ],
        }),
        norm2BG: device.createBindGroup({
          layout: bglNorm,
          entries: [
            { binding: 0, resource: { buffer: this.bufX } },
            { binding: 1, resource: lEntry(`L${i}.norm2.w`) },
            { binding: 2, resource: lEntry(`L${i}.norm2.b`) },
            { binding: 3, resource: { buffer: this.bufNorm } },
          ],
        }),
        ffn1BG: device.createBindGroup({
          layout: bglMat,
          entries: [
            { binding: 0, resource: { buffer: this.bufNorm } },
            { binding: 1, resource: lEntry(`L${i}.ffn1.q`) },
            { binding: 2, resource: lEntry(`L${i}.ffn1.s`) },
            { binding: 3, resource: { buffer: this.bufFFN } },
          ],
        }),
        ffn2BG: device.createBindGroup({
          layout: bglMat,
          entries: [
            { binding: 0, resource: { buffer: this.bufFFN } },
            { binding: 1, resource: lEntry(`L${i}.ffn2.q`) },
            { binding: 2, resource: lEntry(`L${i}.ffn2.s`) },
            { binding: 3, resource: { buffer: this.bufX } },
          ],
        }),
      });
    }
  }

  setForbiddenMask(forbidden: Set<number>): void {
    const mask = new Uint32Array(1393);
    for (const id of forbidden) {
      if (id >= 0 && id < 1393) mask[id] = 1;
    }
    this.device.queue.writeBuffer(this.bufForbidden, 0, mask);
  }

  destroy(): void {
    this.isDestroyed = true;
    this.device.destroy();
  }

  private computeLogMel500(chunk80k: Float32Array): Float32Array {
    const T = chunk80k.length;
    const padded = this.padded;
    for (let i = 0; i < HALF_FFT; i++) padded[i] = chunk80k[HALF_FFT - i];
    padded.set(chunk80k, HALF_FFT);
    for (let i = 0; i < HALF_FFT; i++) padded[HALF_FFT + T + i] = chunk80k[T - 2 - i];

    const re = this.fftRe; const im = this.fftIm; const mag = this.mag;
    const hann = this.hann; const melFb = this.melFbSparse; const out = this.logMel;

    for (let t = 0; t < 500; t++) {
      const start = t * HOP_LENGTH;
      for (let n = 0; n < N_FFT; n++) { re[n] = padded[start + n] * hann[n]; im[n] = 0; }
      fft2048(re, im);
      for (let f = 0; f < N_FREQS; f++) mag[f] = Math.hypot(re[f], im[f]);
      const row = t * N_MELS;
      for (let m = 0; m < N_MELS; m++) {
        const filt = melFb[m];
        const bins = filt.bins; const weights = filt.weights;
        let acc = 0;
        for (let k = 0; k < bins.length; k++) acc += mag[bins[k]] * weights[k];
        out[row + m] = Math.log(acc + EPS);
      }
    }
    return out;
  }

  /** Prefill one 5s chunk into KV cache slot `kvSlot` (0..maxBatch-1) and return its first token. */
  async prefillChunk(
    chunk80k: Float32Array,
    instGroupIds: number[],
    promptTokens: number[],
    kvSlot: number,
  ): Promise<{ firstToken: number; nextPos: number }> {
    const device = this.device;
    const dim = this.meta.dim;
    const instIds = instGroupIds.length > 0 ? instGroupIds : [-1];
    // Exact PyTorch LMModel.forward condition layout:
    //   rows [0 .. 500]            : self_wav (500 log-mel frames + 1 masked zero frame at row 500)
    //   row  [501]                 : dataset_name embedding (attends to all 501 audio frames)
    //   rows [502 .. 502+k-1]      : instrument_group embedding(s) (attends to audio + dataset)
    //   rows [502+k .. seqLen-1]   : prompt token embeddings ([initial_token_id, ...tieTokens])
    const melStartRow = 0;
    const condStartRow = N_FRAMES;
    const condRows = 1 + instIds.length;
    const promptStartRow = condStartRow + condRows;
    const seqLen = promptStartRow + promptTokens.length;

    const logMel = this.computeLogMel500(chunk80k);
    device.queue.writeBuffer(this.bufMel, 0, logMel.buffer, logMel.byteOffset, logMel.byteLength);

    const condBuf = new Float32Array(condRows * dim);
    condBuf.set(this.dsEmb, 0);
    for (let i = 0; i < instIds.length; i++) {
      const idx = instIds[i] + 2;
      condBuf.set(this.instEmb.subarray(idx * dim, (idx + 1) * dim), (1 + i) * dim);
    }
    device.queue.writeBuffer(this.bufX, condStartRow * dim * 4, condBuf);

    const promptBuf = new Float32Array(promptTokens.length * dim);
    for (let i = 0; i < promptTokens.length; i++) {
      const tok = promptTokens[i];
      promptBuf.set(this.tokEmbF32.subarray(tok * dim, (tok + 1) * dim), i * dim);
    }
    device.queue.writeBuffer(this.bufX, promptStartRow * dim * 4, promptBuf);

    const qkvDim = dim * 3;
    const ffnDim = this.meta.ffn_dim;
    const numHeads = this.meta.num_heads;
    device.queue.writeBuffer(this.mpMelProj, 0, new Uint32Array([500, dim, 512, melStartRow]));
    device.queue.writeBuffer(this.bpMelBias, 0, new Uint32Array([500, dim, melStartRow, 500]));
    device.queue.writeBuffer(this.bufStepPrefill, 0, new Uint32Array([0, seqLen, kvSlot, 0, 0, 0, 0, 0]));
    device.queue.writeBuffer(this.bufStepFinalNorm, 0, new Uint32Array([0, seqLen, 1, seqLen - 1, 0, 0, 0, 0]));

    device.queue.writeBuffer(this.mpPrefillQkv, 0, new Uint32Array([seqLen, qkvDim, dim, 0]));
    device.queue.writeBuffer(this.mpPrefillOut, 0, new Uint32Array([seqLen, dim, dim, 0]));
    device.queue.writeBuffer(this.mpPrefillFfn1, 0, new Uint32Array([seqLen, ffnDim, dim, 0]));
    device.queue.writeBuffer(this.mpPrefillFfn2, 0, new Uint32Array([seqLen, dim, ffnDim, 0]));
    device.queue.writeBuffer(this.mpDecodeLmHead, 0, new Uint32Array([1, 1393, dim, 0]));

    let enc = device.createCommandEncoder();
    let pass = enc.beginComputePass();

    pass.setPipeline(this.plGemmQ8Write);
    pass.setBindGroup(0, this.bgMelProjMat);
    pass.setBindGroup(1, this.bgMelProjData);
    pass.dispatchWorkgroups(Math.ceil(dim / 16), Math.ceil(500 / 16));

    pass.setPipeline(this.plAddBiasZero);
    pass.setBindGroup(0, this.bgMelBiasParams);
    pass.setBindGroup(1, this.bgMelBiasData);
    pass.dispatchWorkgroups(Math.ceil(dim / 256), 501);

    pass.setPipeline(this.plAddPosPrefill);
    pass.setBindGroup(0, this.bgStepPrefill, [0]);
    pass.setBindGroup(1, this.bgEmbed);
    pass.dispatchWorkgroups(Math.ceil(dim / 256), seqLen);

    const tile = this.gemmTileSize;
    const wgM = Math.ceil(seqLen / tile);
    const attnQGroups = this.useSubgroupFlashAttn ? Math.ceil(seqLen / 4) : seqLen;
    // On mobile/constrained GPUs with deep models (24-layer Medium), split prefill into
    // small command buffers every 4 layers to prevent OS GPU watchdog (TDR) context kills.
    const layersPerSubmit = this.isConstrainedGpu && this.meta.num_layers >= 20 ? 4 : this.meta.num_layers;
    for (let i = 0; i < this.meta.num_layers; i++) {
      const lb = this.layerBindings[i];
      pass.setPipeline(this.plLayerNorm); pass.setBindGroup(0, this.bgStepPrefill, [0]); pass.setBindGroup(1, lb.norm1BG); pass.dispatchWorkgroups(seqLen);
      pass.setPipeline(this.plGemmQ4Write); pass.setBindGroup(0, this.bgMpPrefillQkv); pass.setBindGroup(1, lb.qkvBG); pass.dispatchWorkgroups(Math.ceil(qkvDim / tile), wgM);
      pass.setPipeline(this.plWriteKvPrefill); pass.setBindGroup(0, this.bgStepPrefill, [0]); pass.setBindGroup(1, lb.kvAttnBG); pass.dispatchWorkgroups(numHeads, seqLen);
      pass.setPipeline(this.plAttnPrefill); pass.setBindGroup(0, this.bgStepPrefill, [0]); pass.setBindGroup(1, lb.kvAttnBG); pass.dispatchWorkgroups(numHeads, attnQGroups);
      pass.setPipeline(this.plGemmQ4Add); pass.setBindGroup(0, this.bgMpPrefillOut); pass.setBindGroup(1, lb.outProjBG); pass.dispatchWorkgroups(Math.ceil(dim / tile), wgM);
      pass.setPipeline(this.plLayerNorm); pass.setBindGroup(0, this.bgStepPrefill, [0]); pass.setBindGroup(1, lb.norm2BG); pass.dispatchWorkgroups(seqLen);
      pass.setPipeline(this.plGemmQ4Gelu); pass.setBindGroup(0, this.bgMpPrefillFfn1); pass.setBindGroup(1, lb.ffn1BG); pass.dispatchWorkgroups(Math.ceil(ffnDim / tile), wgM);
      pass.setPipeline(this.plGemmQ4Add); pass.setBindGroup(0, this.bgMpPrefillFfn2); pass.setBindGroup(1, lb.ffn2BG); pass.dispatchWorkgroups(Math.ceil(dim / tile), wgM);

      if ((i + 1) % layersPerSubmit === 0 && i + 1 < this.meta.num_layers) {
        pass.end();
        device.queue.submit([enc.finish()]);
        enc = device.createCommandEncoder();
        pass = enc.beginComputePass();
      }
    }

    pass.setPipeline(this.plLayerNorm); pass.setBindGroup(0, this.bgStepFinalNorm, [0]); pass.setBindGroup(1, this.bgOutNorm); pass.dispatchWorkgroups(1);
    pass.setPipeline(this.plGemvQ8Write); pass.setBindGroup(0, this.bgMpDecodeLmHead); pass.setBindGroup(1, this.bgLmHead); pass.dispatchWorkgroups(Math.ceil(1393 / 4));
    pass.setPipeline(this.plArgmaxBatch); pass.setBindGroup(0, this.bgStepFinalNorm, [0]); pass.setBindGroup(1, this.bgArgmax); pass.dispatchWorkgroups(1);

    pass.end();
    enc.copyBufferToBuffer(this.bufTokens, 0, this.bufReadback, 0, 4);
    device.queue.submit([enc.finish()]);

    await this.bufReadback.mapAsync(GPUMapMode.READ, 0, 4);
    const firstToken = new Uint32Array(this.bufReadback.getMappedRange(0, 4))[0];
    this.bufReadback.unmap();
    return { firstToken, nextPos: seqLen };
  }

  /**
   * Run `steps` (1..DECODE_CHAIN) chained decode steps across `batchSize` chunks simultaneously!
   * Returns flat Uint32Array of shape [steps, batchSize].
   */
  async decodeBatchChained(
    seedTokens: Uint32Array, // length = batchSize
    startPos: number,
    steps: number,
    batchSize: number,
  ): Promise<Uint32Array> {
    const n = Math.min(steps, this.decodeChain);
    const B = batchSize;
    const device = this.device;

    const dim = this.meta.dim;
    const qkvDim = dim * 3;
    const ffnDim = this.meta.ffn_dim;
    const numHeads = this.meta.num_heads;
    const halfWg = Math.ceil(dim / 2 / 256);

    device.queue.writeBuffer(this.bufTokens, 0, seedTokens.buffer, seedTokens.byteOffset, B * 4);
    if (B !== this.lastDecodeBatch) {
      device.queue.writeBuffer(this.mpDecodeQkv, 0, new Uint32Array([B, qkvDim, dim, 0]));
      device.queue.writeBuffer(this.mpDecodeOut, 0, new Uint32Array([B, dim, dim, 0]));
      device.queue.writeBuffer(this.mpDecodeFfn1, 0, new Uint32Array([B, ffnDim, dim, 0]));
      device.queue.writeBuffer(this.mpDecodeFfn2, 0, new Uint32Array([B, dim, ffnDim, 0]));
      device.queue.writeBuffer(this.mpDecodeLmHead, 0, new Uint32Array([B, 1393, dim, 0]));
      this.lastDecodeBatch = B;
    }

    const rWg = this.gemvRowsPerWg;
    const wgQkv = Math.ceil(qkvDim / rWg);
    const wgDim = Math.ceil(dim / rWg);
    const wgFfn1 = Math.ceil(ffnDim / rWg);

    const u32 = this.stepParamsCpu;
    for (let s = 0; s < n; s++) {
      const base = (s * UNIFORM_STRIDE) >> 2;
      u32[base + 0] = startPos + s;
      u32[base + 1] = 1; // t_q = 1 (decode)
      u32[base + 2] = B; // batch size
      u32[base + 3] = 0; // row_offset
      u32[base + 4] = s; // tok_read
      u32[base + 5] = s + 1; // tok_write
    }
    device.queue.writeBuffer(this.bufStepParams, 0, u32.buffer, 0, n * UNIFORM_STRIDE);

    const enc = device.createCommandEncoder();
    const pass = enc.beginComputePass();

    for (let s = 0; s < n; s++) {
      const dynOff = s * UNIFORM_STRIDE;

      pass.setPipeline(this.plEmbedNextBatch);
      pass.setBindGroup(0, this.bgStepDynamic, [dynOff]);
      pass.setBindGroup(1, this.bgEmbed);
      pass.dispatchWorkgroups(halfWg, B);

      for (let i = 0; i < this.meta.num_layers; i++) {
        const lb = this.layerBindings[i];

        pass.setPipeline(this.plLayerNorm); pass.setBindGroup(0, this.bgStepDynamic, [dynOff]); pass.setBindGroup(1, lb.norm1BG); pass.dispatchWorkgroups(B);
        pass.setPipeline(this.plGemvQ4Write); pass.setBindGroup(0, this.bgMpDecodeQkv); pass.setBindGroup(1, lb.qkvBG); pass.dispatchWorkgroups(wgQkv);
        pass.setPipeline(this.plKvAttnDecodeBatch); pass.setBindGroup(0, this.bgStepDynamic, [dynOff]); pass.setBindGroup(1, lb.kvAttnBG); pass.dispatchWorkgroups(numHeads, B);
        pass.setPipeline(this.plGemvQ4Add); pass.setBindGroup(0, this.bgMpDecodeOut); pass.setBindGroup(1, lb.outProjBG); pass.dispatchWorkgroups(wgDim);
        pass.setPipeline(this.plLayerNorm); pass.setBindGroup(0, this.bgStepDynamic, [dynOff]); pass.setBindGroup(1, lb.norm2BG); pass.dispatchWorkgroups(B);
        pass.setPipeline(this.plGemvQ4Gelu); pass.setBindGroup(0, this.bgMpDecodeFfn1); pass.setBindGroup(1, lb.ffn1BG); pass.dispatchWorkgroups(wgFfn1);
        pass.setPipeline(this.plGemvQ4Add); pass.setBindGroup(0, this.bgMpDecodeFfn2); pass.setBindGroup(1, lb.ffn2BG); pass.dispatchWorkgroups(wgDim);
      }

      pass.setPipeline(this.plLayerNorm); pass.setBindGroup(0, this.bgStepDynamic, [dynOff]); pass.setBindGroup(1, this.bgOutNorm); pass.dispatchWorkgroups(B);
      pass.setPipeline(this.plGemvQ8Write); pass.setBindGroup(0, this.bgMpDecodeLmHead); pass.setBindGroup(1, this.bgLmHead); pass.dispatchWorkgroups(Math.ceil(1393 / 4));
      pass.setPipeline(this.plArgmaxBatch); pass.setBindGroup(0, this.bgStepDynamic, [dynOff]); pass.setBindGroup(1, this.bgArgmax); pass.dispatchWorkgroups(B);
    }

    pass.end();
    const outBytes = n * B * 4;
    enc.copyBufferToBuffer(this.bufTokens, B * 4, this.bufReadback, 0, outBytes);
    device.queue.submit([enc.finish()]);

    await this.bufReadback.mapAsync(GPUMapMode.READ, 0, outBytes);
    const out = new Uint32Array(this.bufReadback.getMappedRange(0, outBytes)).slice();
    this.bufReadback.unmap();
    return out;
  }
}
