/**
 * Dedicated zero-ONNX WebGPU (WGSL, `f32` + `shader-f16`) execution engine for
 * OpuslinRubato v12 (`ORV12`, magic `"OR12"` = `0x3231524F`, ~37.87 MiB W8 flat binary).
 *
 * Full OR12 Architecture Executed on GPU + Zero-Copy Tiny CPU Heads:
 *   - 1A `BarFormEncoder` (`M <= 1024, d=192`, `bar3` Graph Conformer `1+2x3+1`)
 *   - 1B `BeatGridSpineEncoder` (`T <= 1536, d=192`, `beat4` Graph Conformer `1+2x3+1`)
 *   - 1C `BeatFlowHeadV12` (`T <= 1536, d=192, 2L`, `Bo16` orthogonal repulsive seeds, 2-step iMF)
 *   - 1D `BeatCriticV12` (`T <= 1536, in=96, d=128`, `beat4` Graph `1+2x2+1`, dynamic `Bo16` chunking)
 *   - 3A `IntraChordStem` (`176 -> 192, 1L` Local-±16 (32-note) Banded FlashAttn `O(N*33)` + `O(N)` chord-span Attn+Max+Mean pool -> `384-D`)
 *   - 3B `GroupHuginn` (`G <= 1024, d=384, 1+4xK+1` elastic `K=2/3`, `group8` Graph Conformer)
 *   - 4A `GroupFlowHeadV12` (`G <= 1024, d=384, 4L`, 8-Edge + StepGate + 256-group Causal Prefix-Inpainting, `B=1`)
 *   - 3C `NoteVoicingRefiner` (`N <= 3072, d=192, 2L` Local-±16 Banded FlashAttn)
 *   - 4B `NoteDeltaFlowHeadV12` (`N <= 3072, d=192, 2L` Local-±16 Banded FlashAttn + Prefix-Inpainting, `B=1`)
 *   - 5  `MicroGestureHeadV12` (GPU gather of `<= 128` flagged notes -> tiny `<0.2 ms` CPU 44-D MLP)
 *   - 6  `StylePriorRouterV12` (`z_canon` + 3-mode `z_arc` GMM on CPU `<0.1 ms`)
 *   - 7  `TempoCalibratorV3` (BPM-blind `BarFormEncoder` on GPU + 3-member ensemble on CPU `<0.1 ms`)
 *
 * Mobile Memory & Stability Guarantees:
 *   - Compact two-phase aliased activation arena strictly `<= 45 MiB` (`<= 50 MiB` mobile cap).
 *   - All compute shaders stay strictly within `<= 16 KiB` workgroup shared memory (`8.25 KiB` for Local-±16 FlashAttn).
 *   - Zero per-piece `GPUBuffer` allocations -> zero GPU memory leaks across repeated piece switches.
 */

import { scoreCandidatesHlCritic } from './hlCritic';
import {
  build1DRoPEV12,
  buildBeatOverlapWindowsV12,
  buildCosineRepulsiveBeatSeedsV12,
  buildDualBand2DRoPEV12,
  buildMicroGestureTag32V12,
  buildOpuslinV12GroupWindows,
  computeGroupMetaFromNotesV12,
  computeSinusoidalEmbedCpuV12,
  cpuMatvecF32V12,
  cpuMatvecW8V12,
  createOrv12TensorLoader,
  decodeOpuslinV12Performance,
  extractOpuslinV12Features,
  extractTempoSummary64V12,
  MAGIC_ORV12,
  MicroGestureHeadCpuV12,
  OPUSLIN_V12_ARC_DIM,
  OPUSLIN_V12_BAR_DIM,
  OPUSLIN_V12_BAR_FEATURE_DIM,
  OPUSLIN_V12_BAR_TARGET_DIM,
  OPUSLIN_V12_BEAT_BAR_COND_DIM,
  OPUSLIN_V12_BEAT_CRITIC_DIM,
  OPUSLIN_V12_BEAT_CRITIC_IN_DIM,
  OPUSLIN_V12_BEAT_DIM,
  OPUSLIN_V12_BEAT_FEATURE_DIM,
  OPUSLIN_V12_BEAT_FLOW_DIM,
  OPUSLIN_V12_BEAT_OVERLAP,
  OPUSLIN_V12_BEAT_TARGET_DIM,
  OPUSLIN_V12_DEFAULT_BEAT_BO,
  OPUSLIN_V12_DEFAULT_BEAT_TEMP,
  OPUSLIN_V12_DEFAULT_CFG_SCALE,
  OPUSLIN_V12_DEFAULT_GROUP_TEMP,
  OPUSLIN_V12_DEFAULT_NOTE_TEMP,
  OPUSLIN_V12_FEATURE_DIM,
  OPUSLIN_V12_GROUP_BEAT_COND_DIM,
  OPUSLIN_V12_GROUP_DIM,
  OPUSLIN_V12_MAX_BARS,
  OPUSLIN_V12_MAX_BEATS,
  OPUSLIN_V12_MAX_GROUPS,
  OPUSLIN_V12_MAX_MICRO_GESTURES,
  OPUSLIN_V12_MAX_WIN_NOTES,
  OPUSLIN_V12_NOTE_DELTA_DIM,
  OPUSLIN_V12_NOTE_FLOW_DIM,
  OPUSLIN_V12_NOTE_REFINER_DIM,
  OPUSLIN_V12_NUM_BAR_EDGES,
  OPUSLIN_V12_NUM_BEAT_EDGES,
  OPUSLIN_V12_NUM_GROUP_EDGES,
  OPUSLIN_V12_NUM_STYLES,
  OPUSLIN_V12_STEM_DIM,
  OPUSLIN_V12_STYLE_DIM,
  OPUSLIN_V12_TARGET_DIM,
  packBarGraphAttrV12,
  packBeatGraphAttrV12,
  packGroupGraphAttrV12,
  packLocalNoteAttrV12,
  parseOrv12Bundle,
  scoreCacheKeyV12,
  selectMicroGestureCandidatesV12,
  StylePriorRouterCpuV12,
  TempoCalibratorV3Cpu,
  type CpuLinearF32V12,
  type CpuLinearW8V12,
  type GroupWindowV12,
  type OpuslinV12Extracted,
  type OpuslinV12PredictOptions,
  type OpuslinV12RawResult,
  type Orv12Config,
  type Orv12Header,
  type Orv12TensorDesc,
  type RawParityInputV12,
  type RawParityOutputV12,
  type StreamingTempoAnchor,
} from './opuslinPerformerV12';
import type { ModelScore, Progress } from './types';

export { MAGIC_ORV12 };

const UNIFORM_STRIDE = 256;
const MAX_DISPATCH_SLOTS = 6144;
const MAX_BEAT_BO = 16;
const MAX_SCRATCH_ROWS = OPUSLIN_V12_MAX_WIN_NOTES; // 3072

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function cpuSilu(x: number): number {
  return x / (1.0 + Math.exp(-x));
}

function cpuSigmoid(x: number): number {
  return 1.0 / (1.0 + Math.exp(-x));
}

function alignF32(n: number): number {
  return (n + 63) & ~63;
}

// ============================================================================
// Looped Stack Execution Plan Helper
// ============================================================================

interface LoopedLayerStepV12 {
  prefix: string;
  kernel: number;
  gated: boolean;
  filmOff: number;
  loopIdx: number;
  saveH0After: boolean;
  anchorBeforeLoop: number;
}

function buildLoopedLayerPlanV12(spec: {
  stackPrefix: string;
  dim: number;
  filmBaseOff: number;
  nPre: number;
  nCore: number;
  nCoda: number;
  maxLoops: number;
  loops: number;
  preKernels: readonly number[];
  coreKernels: readonly number[];
  codaKernels: readonly number[];
}): LoopedLayerStepV12[] {
  const {
    stackPrefix,
    dim: D,
    filmBaseOff,
    nPre,
    nCore,
    nCoda,
    maxLoops,
    loops,
    preKernels,
    coreKernels,
    codaKernels,
  } = spec;
  const plan: LoopedLayerStepV12[] = [];
  const coreStride = 7 * D;

  for (let i = 0; i < nPre; i++) {
    plan.push({
      prefix: `${stackPrefix}.pre${i}`,
      kernel: preKernels[i],
      gated: false,
      filmOff: filmBaseOff + i * 4 * D,
      loopIdx: 0,
      saveH0After: i === nPre - 1,
      anchorBeforeLoop: -1,
    });
  }
  const coreBase = filmBaseOff + nPre * 4 * D;
  for (let k = 0; k < loops; k++) {
    for (let i = 0; i < nCore; i++) {
      plan.push({
        prefix: `${stackPrefix}.c${i}`,
        kernel: coreKernels[i],
        gated: true,
        filmOff: coreBase + (k * nCore + i) * coreStride,
        loopIdx: k,
        saveH0After: false,
        anchorBeforeLoop: k > 0 && i === 0 ? k : -1,
      });
    }
  }
  const codaBase = coreBase + maxLoops * nCore * coreStride;
  for (let i = 0; i < nCoda; i++) {
    plan.push({
      prefix: `${stackPrefix}.cod${i}`,
      kernel: codaKernels[i],
      gated: false,
      filmOff: codaBase + i * 4 * D,
      loopIdx: 0,
      saveH0After: false,
      anchorBeforeLoop: -1,
    });
  }
  return plan;
}

function buildLoopedFilmTableV12(
  sCond: Float32Array,
  loopEmb: Float32Array,
  preFilms: CpuLinearW8V12[],
  coreFilms: CpuLinearW8V12[],
  codaFilms: CpuLinearW8V12[],
  maxLoops: number,
  D: number,
): Float32Array {
  const cDim = sCond.length;
  const totalF32 =
    (preFilms.length * 4 + maxLoops * coreFilms.length * 7 + codaFilms.length * 4) * D;
  const out = new Float32Array(totalF32);
  let pos = 0;

  for (let i = 0; i < preFilms.length; i++) {
    cpuMatvecW8V12(preFilms[i], sCond, out.subarray(pos, pos + 4 * D));
    pos += 4 * D;
  }
  const condK = new Float32Array(cDim);
  for (let k = 0; k < maxLoops; k++) {
    const lb = k * cDim;
    for (let j = 0; j < cDim; j++) condK[j] = sCond[j] + loopEmb[lb + j];
    for (let i = 0; i < coreFilms.length; i++) {
      const slot = out.subarray(pos, pos + 7 * D);
      cpuMatvecW8V12(coreFilms[i], condK, slot);
      for (let d = 0; d < D; d++) {
        slot[2 * D + d] = cpuSigmoid(slot[2 * D + d]);
        slot[5 * D + d] = cpuSigmoid(slot[5 * D + d]);
        slot[6 * D + d] = cpuSigmoid(slot[6 * D + d]);
      }
      pos += 7 * D;
    }
  }
  for (let i = 0; i < codaFilms.length; i++) {
    cpuMatvecW8V12(codaFilms[i], sCond, out.subarray(pos, pos + 4 * D));
    pos += 4 * D;
  }
  return out;
}

function buildPlainFilmTableV12(
  sCond: Float32Array,
  films: CpuLinearW8V12[],
  D: number,
): Float32Array {
  const out = new Float32Array(films.length * 4 * D);
  for (let i = 0; i < films.length; i++) {
    cpuMatvecW8V12(films[i], sCond, out.subarray(i * 4 * D, (i + 1) * 4 * D));
  }
  return out;
}

// ============================================================================
// WGSL Compute Shaders (ORV12: Bar3 + Beat4 + Group8 + Local-±16 Banded FlashAttn)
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

fn sigmoid(x: f32) -> f32 {
  return 1.0 / (1.0 + exp(-x));
}

fn softplus(x: f32) -> f32 {
  return select(log(1.0 + exp(x)), x, x > 20.0);
}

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

fn clampBeatCh(c: u32, v: f32) -> f32 {
  if (c == 0u) { return clamp(v, -2.8, 2.8); }
  if (c == 1u) { return clamp(v, -1.45, 1.45); }
  if (c == 2u || c == 8u) { return clamp(v, -1.20, 1.20); }
  if (c == 3u || c == 4u || c == 11u) { return clamp(v, 0.0, 1.0); }
  if (c == 5u) { return clamp(v, 0.0, 0.85); }
  if (c == 6u) { return clamp(v, 0.03, 1.0); }
  if (c == 7u) { return clamp(v, -2.2, 1.4); }
  if (c == 9u) { return clamp(v, -1.0, 1.0); }
  if (c == 10u) { return clamp(v, -2.0, 2.0); }
  return v;
}

fn clampNoteDelta5Ch(c: u32, v: f32) -> f32 {
  if (c == 0u) { return clamp(v, -2.5, 2.5); }
  if (c == 1u || c == 4u) { return clamp(v, -3.0, 3.0); }
  if (c == 2u) { return clamp(v, -8.0, 8.0); }
  if (c == 3u) { return clamp(v, -2.2, 2.2); }
  return v;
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
  // Keep activations (`tileX`) and accumulators (`acc0..acc7`) in f32 so deep
  // 18-layer Huginn+Flow stacks and MicroGesture logits stay bit-tight (<= 1e-5)
  // even on GPUs whose f32->f16 conversion rounds toward zero (e.g. AMD RDNA-2).
  // When `shader-f16` is available, store int8 weights in `tileW` as bit-exact
  // `f16(i8) * 2^-7` (exact for all q in [-127, 127], compensated by `128/127`
  // on the per-row scale): this halves `tileW` LDS to 4.5 KiB (total 13.5 KiB
  // at `kTile4 = 8`), preserving full 32-element K-tiling even on 16 KiB mobile GPUs.
  const f16Enable = useF16 ? 'enable f16;\n' : '';
  const wT = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const zeroW = useF16 ? 'vec4<f16>(0.0h)' : 'vec4<f32>(0.0)';
  const unpackW = useF16
    ? 'vec4<f16>(f16(bitcast<i32>(wv << 24u) >> 24u), f16(bitcast<i32>(wv << 16u) >> 24u), f16(bitcast<i32>(wv << 8u) >> 24u), f16(bitcast<i32>(wv) >> 24u)) * 0.0078125h'
    : 'unpack4x8snorm(wv)';
  const scFix = useF16 ? ' * (128.0 / 127.0)' : '';
  const toF32 = useF16 ? 'vec4<f32>' : '';
  const ldsNeed8 = useF16 ? 14336 : 18432;
  const kTile4 = maxWorkgroupStorageBytes < ldsNeed8 ? 4 : 8;
  const tileStride = kTile4 + 1;
  const tileLen = 64 * tileStride;
  const kMask = kTile4 - 1;
  const rShift = kTile4 === 4 ? 2 : 3;
  const loadSteps = kTile4 === 4 ? 2 : 4;
  const rowStep = kTile4 === 4 ? 32 : 16;

  return /* wgsl */ `
${f16Enable}${WGSL_COMMON_V4}

var<workgroup> tileX: array<vec4<f32>, ${tileLen}>;
var<workgroup> tileW: array<${wT}, ${tileLen}>;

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
      var xv = vec4<f32>(0.0);
      if (k_valid && mg < M) {
        xv = A4[x_off4 + mg * K4 + kg];
      }
      tileX[row * ${tileStride}u + k_sub] = xv;

      let ng = n_base + row;
      var wv_f = ${zeroW};
      if (k_valid && ng < N) {
        let wv = W[w_off + ng * K4 + kg];
        wv_f = ${unpackW};
      }
      tileW[row * ${tileStride}u + k_sub] = wv_f;
    }

    workgroupBarrier();

    for (var kk = 0u; kk < ${kTile4}u; kk++) {
      let w0 = ${toF32}(tileW[(nr + 0u) * ${tileStride}u + kk]);
      let w1 = ${toF32}(tileW[(nr + 1u) * ${tileStride}u + kk]);
      let w2 = ${toF32}(tileW[(nr + 2u) * ${tileStride}u + kk]);
      let w3 = ${toF32}(tileW[(nr + 3u) * ${tileStride}u + kk]);

      let wk0 = vec4<f32>(w0.x, w1.x, w2.x, w3.x);
      let wk1 = vec4<f32>(w0.y, w1.y, w2.y, w3.y);
      let wk2 = vec4<f32>(w0.z, w1.z, w2.z, w3.z);
      let wk3 = vec4<f32>(w0.w, w1.w, w2.w, w3.w);

      let x0 = tileX[(mr + 0u) * ${tileStride}u + kk];
      acc0 = fma(vec4<f32>(x0.x), wk0, fma(vec4<f32>(x0.y), wk1, fma(vec4<f32>(x0.z), wk2, fma(vec4<f32>(x0.w), wk3, acc0))));
      let x1 = tileX[(mr + 1u) * ${tileStride}u + kk];
      acc1 = fma(vec4<f32>(x1.x), wk0, fma(vec4<f32>(x1.y), wk1, fma(vec4<f32>(x1.z), wk2, fma(vec4<f32>(x1.w), wk3, acc1))));
      let x2 = tileX[(mr + 2u) * ${tileStride}u + kk];
      acc2 = fma(vec4<f32>(x2.x), wk0, fma(vec4<f32>(x2.y), wk1, fma(vec4<f32>(x2.z), wk2, fma(vec4<f32>(x2.w), wk3, acc2))));
      let x3 = tileX[(mr + 3u) * ${tileStride}u + kk];
      acc3 = fma(vec4<f32>(x3.x), wk0, fma(vec4<f32>(x3.y), wk1, fma(vec4<f32>(x3.z), wk2, fma(vec4<f32>(x3.w), wk3, acc3))));
      let x4 = tileX[(mr + 4u) * ${tileStride}u + kk];
      acc4 = fma(vec4<f32>(x4.x), wk0, fma(vec4<f32>(x4.y), wk1, fma(vec4<f32>(x4.z), wk2, fma(vec4<f32>(x4.w), wk3, acc4))));
      let x5 = tileX[(mr + 5u) * ${tileStride}u + kk];
      acc5 = fma(vec4<f32>(x5.x), wk0, fma(vec4<f32>(x5.y), wk1, fma(vec4<f32>(x5.z), wk2, fma(vec4<f32>(x5.w), wk3, acc5))));
      let x6 = tileX[(mr + 6u) * ${tileStride}u + kk];
      acc6 = fma(vec4<f32>(x6.x), wk0, fma(vec4<f32>(x6.y), wk1, fma(vec4<f32>(x6.z), wk2, fma(vec4<f32>(x6.w), wk3, acc6))));
      let x7 = tileX[(mr + 7u) * ${tileStride}u + kk];
      acc7 = fma(vec4<f32>(x7.x), wk0, fma(vec4<f32>(x7.y), wk1, fma(vec4<f32>(x7.z), wk2, fma(vec4<f32>(x7.w), wk3, acc7))));
    }

    workgroupBarrier();
  }

  let ng0 = n_base + nr;
  if (ng0 >= N) { return; }
  let ng4 = ng0 >> 2u;
  let sc = wf4(s_off + ng0)${scFix};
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

const WGSL_F32_LINEAR_V12 = /* wgsl */ `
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
    // 1A BarForm macro_raw_to_plan_v12
    acc += A[U.p8 + n];
    if (n == 1u) { acc = 1.45 * tanh(acc * 0.7); }
    else if (n == 2u) { acc = sigmoid(acc); }
    else if (n == 3u) { acc = min(2.0, softplus(acc)); }
    else if (n == 4u) { acc = 2.0 * tanh(acc * 0.6); }
    else if (n == 5u) { acc = min(1.0, softplus(acc)); }
    else if (n == 6u) { acc = clamp(acc, -2.2, 1.4); }
    else if (n == 7u) { acc = tanh(acc); }
    else if (n == 8u) { acc = 1.20 * tanh(acc * 0.7); }
    else if (n == 9u) { acc = min(2.5, softplus(acc)); }
  } else if (mode == 2u) {
    // 1B BeatSpine beat_raw_to_plan_v12
    acc += A[U.p8 + n];
    if (n == 0u) { acc = 2.5 * tanh(acc * 0.5); }
    else if (n == 1u) { acc = 1.45 * tanh(acc * 0.65); }
    else if (n == 2u) { acc = 1.20 * tanh(acc * 0.75); }
    else if (n == 3u || n == 4u || n == 11u) { acc = sigmoid(acc); }
    else if (n == 5u) { acc = 0.85 * sigmoid(acc); }
    else if (n == 6u) { acc = 0.03 + 0.97 * sigmoid(acc); }
    else if (n == 7u) { acc = -0.40 + 1.80 * tanh(acc * 0.6); }
    else if (n == 8u) { acc = 1.20 * tanh(acc * 0.70); }
    else if (n == 9u) { acc = tanh(acc); }
    else if (n == 10u) { acc = 2.0 * tanh(acc * 0.6); }
  } else if (mode == 3u) {
    // Broadcast add A[U.p8 + (m % aux_mod) * N + n]
    let aux_mod = U.p9;
    let rm = select(m, m % aux_mod, aux_mod > 0u);
    acc += A[U.p8 + rm * N + n];
  } else if (mode == 4u) {
    // 3C NoteRefiner delta5 prior head
    acc += A[U.p8 + n];
    var sc = array<f32, 5>(2.2, 2.5, 6.0, 1.8, 2.5);
    var ins = array<f32, 5>(0.5, 0.5, 0.4, 0.5, 0.5);
    acc = clampNoteDelta5Ch(n, sc[n] * tanh(acc * ins[n]));
  } else if (mode == 5u) {
    acc = silu(acc);
  } else if (mode == 6u) {
    // In-place add
    A[U.p5 + idx] += acc;
    return;
  } else if (mode == 7u) {
    // 3B GroupHuginn anchor-residual prior head
    acc += A[U.p8 + n];
    var dSc = array<f32, 12>(1.8, 0.85, 2.2, 5.0, 1.6, 0.75, 0.85, 0.60, 0.60, 2.5, 0.75, 0.85);
    var dIn = array<f32, 12>(0.5, 0.6, 0.5, 0.4, 0.5, 0.6, 0.6, 0.6, 0.6, 0.5, 0.6, 0.6);
    let delta = dSc[n] * tanh(acc * dIn[n]);
    acc = clampPerfCh(n, A[U.p9 + idx] + wf(U.p10 + n) * delta);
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

function buildWgslFlashAttnV12(useF16: boolean, graphMode: 'bar3' | 'beat4' | 'group8'): string {
  const f16Enable = useF16 ? 'enable f16;\n' : '';
  const kvT = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const sT = useF16 ? 'f16' : 'f32';
  const zeroKV = useF16 ? 'vec4<f16>(0.0h)' : 'vec4<f32>(0.0)';
  const toKV = useF16 ? 'vec4<f16>' : '';
  const toF32 = useF16 ? 'vec4<f32>' : '';

  const graphInit =
    graphMode === 'bar3'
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
      : graphMode === 'beat4'
        ? /* wgsl */ `
  let ebias_off = U.p9;
  let gattr_off4 = U.p10 >> 2u;
  let eb_base = ebias_off + h * 4u;
  let eb0 = wf(eb_base + 0u);
  let eb1 = wf(eb_base + 1u);
  let eb2 = wf(eb_base + 2u);
  let eb3 = wf(eb_base + 3u);
  var q_bar = 0u; var q_phr = 0u; var q_root = 0u; var q_t = 0i; var q_anc = 0u;
  if (q_valid) {
    let qa = bitcast<vec4<u32>>(A4[gattr_off4 + q_idx]);
    q_bar = qa.x;
    q_phr = qa.y;
    q_root = qa.z;
    q_t = i32(qa.w >> 1u);
    q_anc = qa.w & 1u;
  }`
        : /* wgsl */ `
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
  var q_bt = 0u; var q_bar = 0u; var q_phr = 0u; var q_g = 0i; var q_fl = 0u;
  if (q_valid) {
    let qa = bitcast<vec4<u32>>(A4[gattr_off4 + q_idx]);
    q_bt = qa.x;
    q_bar = qa.y;
    q_phr = qa.z;
    q_g = i32(qa.w >> 4u);
    q_fl = qa.w & 15u;
  }`;

  const graphHelper =
    graphMode === 'bar3'
      ? /* wgsl */ `
fn graphBiasBar3(ga: vec4<u32>, q_root: u32, q_sec: u32, q_m: i32, q_anc: u32, eb0: f32, eb1: f32, eb2: f32) -> f32 {
  let dm = abs(q_m - i32(ga.z));
  return select(0.0, eb0, (q_root == ga.x) && dm >= 6i)
       + select(0.0, eb1, q_sec == ga.y)
       + select(0.0, eb2, (ga.w != 0u) && ((q_anc != 0u) || dm <= 4i));
}`
      : graphMode === 'beat4'
        ? /* wgsl */ `
fn graphBiasBeat4(ga: vec4<u32>, q_bar: u32, q_phr: u32, q_root: u32, q_t: i32, q_anc: u32, eb0: f32, eb1: f32, eb2: f32, eb3: f32) -> f32 {
  let k_t = i32(ga.w >> 1u);
  let k_anc = ga.w & 1u;
  let dt = abs(q_t - k_t);
  return select(0.0, eb0, q_bar == ga.x)
       + select(0.0, eb1, q_phr == ga.y)
       + select(0.0, eb2, (k_anc != 0u) && ((q_anc != 0u) || dt <= 4i))
       + select(0.0, eb3, (q_root == ga.z) && dt >= 8i);
}`
        : /* wgsl */ `
fn graphBiasGroup8(
  ga: vec4<u32>, q_bt: u32, q_bar: u32, q_phr: u32, q_g: i32, q_fl: u32,
  eb0: f32, eb1: f32, eb2: f32, eb3: f32, eb4: f32, eb5: f32, eb6: f32, eb7: f32,
) -> f32 {
  let k_g = i32(ga.w >> 4u);
  let k_fl = ga.w & 15u;
  let dg = abs(q_g - k_g);
  return select(0.0, eb0, q_bt == ga.x)
       + select(0.0, eb1, q_bar == ga.y)
       + select(0.0, eb2, q_phr == ga.z)
       + select(0.0, eb3, dg <= 4i)
       + select(0.0, eb4, ((q_fl & 1u) != 0u) && ((k_fl & 1u) != 0u) && dg <= 32i)
       + select(0.0, eb5, (((q_fl | k_fl) & 2u) != 0u) && dg <= 16i)
       + select(0.0, eb6, (((q_fl | k_fl) & 4u) != 0u) && dg <= 16i)
       + select(0.0, eb7, (((q_fl | k_fl) & 8u) != 0u) && dg <= 6i);
}`;

  const callBias = (expr: string) =>
    graphMode === 'bar3'
      ? `graphBiasBar3(${expr}, q_root, q_sec, q_m, q_anc, eb0, eb1, eb2)`
      : graphMode === 'beat4'
        ? `graphBiasBeat4(${expr}, q_bar, q_phr, q_root, q_t, q_anc, eb0, eb1, eb2, eb3)`
        : `graphBiasGroup8(${expr}, q_bt, q_bar, q_phr, q_g, q_fl, eb0, eb1, eb2, eb3, eb4, eb5, eb6, eb7)`;

  const ldK4 = (dIdx: string) =>
    `${kvT}(sK[(kb_off + ${dIdx}) * 4u + 0u], sK[(kb_off + ${dIdx}) * 4u + 1u], sK[(kb_off + ${dIdx}) * 4u + 2u], sK[(kb_off + ${dIdx}) * 4u + 3u])`;

  return /* wgsl */ `
${f16Enable}${WGSL_COMMON_V4}

var<workgroup> sK: array<${sT}, 1024>;
var<workgroup> sV: array<${kvT}, 256>;
var<workgroup> sGa: array<vec4<u32>, 32>;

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
  var o0 = vec4<f32>(0.0); var o1 = vec4<f32>(0.0); var o2 = vec4<f32>(0.0); var o3 = vec4<f32>(0.0);
  var o4 = vec4<f32>(0.0); var o5 = vec4<f32>(0.0); var o6 = vec4<f32>(0.0); var o7 = vec4<f32>(0.0);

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
      if (k_sub == 0u) { sGa[k_row] = bitcast<vec4<u32>>(A4[gattr_off4 + k_idx]); }
    }
    workgroupBarrier();

    if (q_valid) {
      let lim = min(32u, L - kb);
      var j = 0u;
      for (; j + 3u < lim; j += 4u) {
        let kb_off = (j >> 2u) * 32u;
        var sv = vec4<f32>(0.0);
        sv = fma(vec4<f32>(f32(q0.x)), ${toF32}(${ldK4('0u')}),  fma(vec4<f32>(f32(q0.y)), ${toF32}(${ldK4('1u')}),  fma(vec4<f32>(f32(q0.z)), ${toF32}(${ldK4('2u')}),  fma(vec4<f32>(f32(q0.w)), ${toF32}(${ldK4('3u')}),  sv))));
        sv = fma(vec4<f32>(f32(q1.x)), ${toF32}(${ldK4('4u')}),  fma(vec4<f32>(f32(q1.y)), ${toF32}(${ldK4('5u')}),  fma(vec4<f32>(f32(q1.z)), ${toF32}(${ldK4('6u')}),  fma(vec4<f32>(f32(q1.w)), ${toF32}(${ldK4('7u')}),  sv))));
        sv = fma(vec4<f32>(f32(q2.x)), ${toF32}(${ldK4('8u')}),  fma(vec4<f32>(f32(q2.y)), ${toF32}(${ldK4('9u')}),  fma(vec4<f32>(f32(q2.z)), ${toF32}(${ldK4('10u')}), fma(vec4<f32>(f32(q2.w)), ${toF32}(${ldK4('11u')}), sv))));
        sv = fma(vec4<f32>(f32(q3.x)), ${toF32}(${ldK4('12u')}), fma(vec4<f32>(f32(q3.y)), ${toF32}(${ldK4('13u')}), fma(vec4<f32>(f32(q3.z)), ${toF32}(${ldK4('14u')}), fma(vec4<f32>(f32(q3.w)), ${toF32}(${ldK4('15u')}), sv))));
        sv = fma(vec4<f32>(f32(q4.x)), ${toF32}(${ldK4('16u')}), fma(vec4<f32>(f32(q4.y)), ${toF32}(${ldK4('17u')}), fma(vec4<f32>(f32(q4.z)), ${toF32}(${ldK4('18u')}), fma(vec4<f32>(f32(q4.w)), ${toF32}(${ldK4('19u')}), sv))));
        sv = fma(vec4<f32>(f32(q5.x)), ${toF32}(${ldK4('20u')}), fma(vec4<f32>(f32(q5.y)), ${toF32}(${ldK4('21u')}), fma(vec4<f32>(f32(q5.z)), ${toF32}(${ldK4('22u')}), fma(vec4<f32>(f32(q5.w)), ${toF32}(${ldK4('23u')}), sv))));
        sv = fma(vec4<f32>(f32(q6.x)), ${toF32}(${ldK4('24u')}), fma(vec4<f32>(f32(q6.y)), ${toF32}(${ldK4('25u')}), fma(vec4<f32>(f32(q6.z)), ${toF32}(${ldK4('26u')}), fma(vec4<f32>(f32(q6.w)), ${toF32}(${ldK4('27u')}), sv))));
        sv = fma(vec4<f32>(f32(q7.x)), ${toF32}(${ldK4('28u')}), fma(vec4<f32>(f32(q7.y)), ${toF32}(${ldK4('29u')}), fma(vec4<f32>(f32(q7.z)), ${toF32}(${ldK4('30u')}), fma(vec4<f32>(f32(q7.w)), ${toF32}(${ldK4('31u')}), sv))));
        var s4 = sv + vec4<f32>(
          ${callBias('sGa[j + 0u]')},
          ${callBias('sGa[j + 1u]')},
          ${callBias('sGa[j + 2u]')},
          ${callBias('sGa[j + 3u]')},
        );
        let m4 = max(max(s4.x, s4.y), max(s4.z, s4.w));
        let m_new = max(m_i, m4);
        let alpha = exp(m_i - m_new);
        let p4 = exp(s4 - vec4<f32>(m_new));
        l_i = fma(l_i, alpha, p4.x + p4.y + p4.z + p4.w);

        let av = vec4<f32>(alpha);
        let p0v = vec4<f32>(p4.x);
        let p1v = vec4<f32>(p4.y);
        let p2v = vec4<f32>(p4.z);
        let p3v = vec4<f32>(p4.w);
        let b0 = (j + 0u) * 8u;
        let b1 = (j + 1u) * 8u;
        let b2 = (j + 2u) * 8u;
        let b3 = (j + 3u) * 8u;

        o0 = fma(${toF32}(sV[b3 + 0u]), p3v, fma(${toF32}(sV[b2 + 0u]), p2v, fma(${toF32}(sV[b1 + 0u]), p1v, fma(${toF32}(sV[b0 + 0u]), p0v, o0 * av))));
        o1 = fma(${toF32}(sV[b3 + 1u]), p3v, fma(${toF32}(sV[b2 + 1u]), p2v, fma(${toF32}(sV[b1 + 1u]), p1v, fma(${toF32}(sV[b0 + 1u]), p0v, o1 * av))));
        o2 = fma(${toF32}(sV[b3 + 2u]), p3v, fma(${toF32}(sV[b2 + 2u]), p2v, fma(${toF32}(sV[b1 + 2u]), p1v, fma(${toF32}(sV[b0 + 2u]), p0v, o2 * av))));
        o3 = fma(${toF32}(sV[b3 + 3u]), p3v, fma(${toF32}(sV[b2 + 3u]), p2v, fma(${toF32}(sV[b1 + 3u]), p1v, fma(${toF32}(sV[b0 + 3u]), p0v, o3 * av))));
        o4 = fma(${toF32}(sV[b3 + 4u]), p3v, fma(${toF32}(sV[b2 + 4u]), p2v, fma(${toF32}(sV[b1 + 4u]), p1v, fma(${toF32}(sV[b0 + 4u]), p0v, o4 * av))));
        o5 = fma(${toF32}(sV[b3 + 5u]), p3v, fma(${toF32}(sV[b2 + 5u]), p2v, fma(${toF32}(sV[b1 + 5u]), p1v, fma(${toF32}(sV[b0 + 5u]), p0v, o5 * av))));
        o6 = fma(${toF32}(sV[b3 + 6u]), p3v, fma(${toF32}(sV[b2 + 6u]), p2v, fma(${toF32}(sV[b1 + 6u]), p1v, fma(${toF32}(sV[b0 + 6u]), p0v, o6 * av))));
        o7 = fma(${toF32}(sV[b3 + 7u]), p3v, fma(${toF32}(sV[b2 + 7u]), p2v, fma(${toF32}(sV[b1 + 7u]), p1v, fma(${toF32}(sV[b0 + 7u]), p0v, o7 * av))));
        m_i = m_new;
      }
      for (; j < lim; j++) {
        let kb_off = (j >> 2u) * 32u;
        let kl = j & 3u;
        var sc = (
          f32(q0.x) * f32(sK[(kb_off + 0u) * 4u + kl])  + f32(q0.y) * f32(sK[(kb_off + 1u) * 4u + kl])  + f32(q0.z) * f32(sK[(kb_off + 2u) * 4u + kl])  + f32(q0.w) * f32(sK[(kb_off + 3u) * 4u + kl]) +
          f32(q1.x) * f32(sK[(kb_off + 4u) * 4u + kl])  + f32(q1.y) * f32(sK[(kb_off + 5u) * 4u + kl])  + f32(q1.z) * f32(sK[(kb_off + 6u) * 4u + kl])  + f32(q1.w) * f32(sK[(kb_off + 7u) * 4u + kl]) +
          f32(q2.x) * f32(sK[(kb_off + 8u) * 4u + kl])  + f32(q2.y) * f32(sK[(kb_off + 9u) * 4u + kl])  + f32(q2.z) * f32(sK[(kb_off + 10u) * 4u + kl]) + f32(q2.w) * f32(sK[(kb_off + 11u) * 4u + kl]) +
          f32(q3.x) * f32(sK[(kb_off + 12u) * 4u + kl]) + f32(q3.y) * f32(sK[(kb_off + 13u) * 4u + kl]) + f32(q3.z) * f32(sK[(kb_off + 14u) * 4u + kl]) + f32(q3.w) * f32(sK[(kb_off + 15u) * 4u + kl]) +
          f32(q4.x) * f32(sK[(kb_off + 16u) * 4u + kl]) + f32(q4.y) * f32(sK[(kb_off + 17u) * 4u + kl]) + f32(q4.z) * f32(sK[(kb_off + 18u) * 4u + kl]) + f32(q4.w) * f32(sK[(kb_off + 19u) * 4u + kl]) +
          f32(q5.x) * f32(sK[(kb_off + 20u) * 4u + kl]) + f32(q5.y) * f32(sK[(kb_off + 21u) * 4u + kl]) + f32(q5.z) * f32(sK[(kb_off + 22u) * 4u + kl]) + f32(q5.w) * f32(sK[(kb_off + 23u) * 4u + kl]) +
          f32(q6.x) * f32(sK[(kb_off + 24u) * 4u + kl]) + f32(q6.y) * f32(sK[(kb_off + 25u) * 4u + kl]) + f32(q6.z) * f32(sK[(kb_off + 26u) * 4u + kl]) + f32(q6.w) * f32(sK[(kb_off + 27u) * 4u + kl]) +
          f32(q7.x) * f32(sK[(kb_off + 28u) * 4u + kl]) + f32(q7.y) * f32(sK[(kb_off + 29u) * 4u + kl]) + f32(q7.z) * f32(sK[(kb_off + 30u) * 4u + kl]) + f32(q7.w) * f32(sK[(kb_off + 31u) * 4u + kl])
        ) + ${callBias('sGa[j]')};
        let m_new = max(m_i, sc);
        let alpha = exp(m_i - m_new);
        let p = exp(sc - m_new);
        l_i = fma(l_i, alpha, p);
        let av = vec4<f32>(alpha);
        let pv = vec4<f32>(p);
        let jb = j * 8u;
        o0 = fma(${toF32}(sV[jb + 0u]), pv, o0 * av);
        o1 = fma(${toF32}(sV[jb + 1u]), pv, o1 * av);
        o2 = fma(${toF32}(sV[jb + 2u]), pv, o2 * av);
        o3 = fma(${toF32}(sV[jb + 3u]), pv, o3 * av);
        o4 = fma(${toF32}(sV[jb + 4u]), pv, o4 * av);
        o5 = fma(${toF32}(sV[jb + 5u]), pv, o5 * av);
        o6 = fma(${toF32}(sV[jb + 6u]), pv, o6 * av);
        o7 = fma(${toF32}(sV[jb + 7u]), pv, o7 * av);
        m_i = m_new;
      }
    }
    workgroupBarrier();
  }

  if (q_valid) {
    let inv_l = 1.0 / max(l_i, 1e-12);
    let op4 = out_base4 + q_idx * D4 + h_off4;
    A4[op4 + 0u] = o0 * inv_l; A4[op4 + 1u] = o1 * inv_l;
    A4[op4 + 2u] = o2 * inv_l; A4[op4 + 3u] = o3 * inv_l;
    A4[op4 + 4u] = o4 * inv_l; A4[op4 + 5u] = o5 * inv_l;
    A4[op4 + 6u] = o6 * inv_l; A4[op4 + 7u] = o7 * inv_l;
  }
}
`;
}

/**
 * O(N * 33) Local-±16 Banded FlashAttention (used in 3A ChordStem, 3C NoteRefiner, 4B NoteFlow).
 * 2-pass single shared tile `sKV[512]` (`8 KiB` f32 / `4 KiB` f16) + `sAttr[64]` (`256 B`)
 * -> strictly <= 8.25 KiB LDS on EVERY WebGPU device!
 */
function buildWgslLocalBandedAttnV12(useF16: boolean): string {
  const f16Enable = useF16 ? 'enable f16;\n' : '';
  const kvT = useF16 ? 'vec4<f16>' : 'vec4<f32>';
  const zeroKV = useF16 ? 'vec4<f16>(0.0h)' : 'vec4<f32>(0.0)';
  const toKV = useF16 ? 'vec4<f16>' : '';
  const toF32 = useF16 ? 'vec4<f32>' : '';

  return /* wgsl */ `
${f16Enable}${WGSL_COMMON_V4}

var<workgroup> sKV: array<${kvT}, 512>;
var<workgroup> sAttr: array<u32, 64>;

fn ld_u32_attr(attr_off4: u32, idx: u32) -> u32 {
  let v = bitcast<vec4<u32>>(A4[attr_off4 + (idx >> 2u)]);
  let lane = idx & 3u;
  if (lane == 0u) { return v.x; }
  if (lane == 1u) { return v.y; }
  if (lane == 2u) { return v.z; }
  return v.w;
}

@compute @workgroup_size(32, 1, 1)
fn main(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
) {
  let N = U.p0;
  let D = U.p1;
  let D4 = D >> 2u;
  let h = wgid.y;
  let tid = lid.x;
  let q_base = wgid.x * 32u;
  let q_idx = q_base + tid;
  let q_valid = q_idx < N;
  let qkv_stride4 = 3u * D4;
  let qkv_base4 = U.p3 >> 2u;
  let out_base4 = U.p4 >> 2u;
  let cos_off4 = U.p5 >> 2u;
  let sin_off4 = U.p6 >> 2u;
  let ebias_off = U.p9;
  let attr_off4 = U.p10 >> 2u;
  let h_off4 = h * 8u;
  let eb0 = wf(ebias_off + h * 2u + 0u);
  let eb1 = wf(ebias_off + h * 2u + 1u);
  let scale = 0.17677669529663687;

  // Load & RoPE-rotate query for this thread
  var q0 = ${zeroKV}; var q1 = ${zeroKV}; var q2 = ${zeroKV}; var q3 = ${zeroKV};
  var q4 = ${zeroKV}; var q5 = ${zeroKV}; var q6 = ${zeroKV}; var q7 = ${zeroKV};
  if (q_valid) {
    let qp4 = qkv_base4 + q_idx * qkv_stride4 + h_off4;
    let rp4 = q_idx * 4u;
    let c0 = A4[cos_off4 + rp4 + 0u]; let s0 = A4[sin_off4 + rp4 + 0u];
    let c1 = A4[cos_off4 + rp4 + 1u]; let s1 = A4[sin_off4 + rp4 + 1u];
    let c2 = A4[cos_off4 + rp4 + 2u]; let s2 = A4[sin_off4 + rp4 + 2u];
    let c3 = A4[cos_off4 + rp4 + 3u]; let s3 = A4[sin_off4 + rp4 + 3u];

    let a0 = A4[qp4 + 0u]; let b0 = A4[qp4 + 4u];
    let a1 = A4[qp4 + 1u]; let b1 = A4[qp4 + 5u];
    let a2 = A4[qp4 + 2u]; let b2 = A4[qp4 + 6u];
    let a3 = A4[qp4 + 3u]; let b3 = A4[qp4 + 7u];

    q0 = ${toKV}((a0 * c0 - b0 * s0) * scale); q4 = ${toKV}((a0 * s0 + b0 * c0) * scale);
    q1 = ${toKV}((a1 * c1 - b1 * s1) * scale); q5 = ${toKV}((a1 * s1 + b1 * c1) * scale);
    q2 = ${toKV}((a2 * c2 - b2 * s2) * scale); q6 = ${toKV}((a2 * s2 + b2 * c2) * scale);
    q3 = ${toKV}((a3 * c3 - b3 * s3) * scale); q7 = ${toKV}((a3 * s3 + b3 * c3) * scale);
  }

  // Pass 1: Load 64 RoPE-rotated K rows [q_base - 16 .. q_base + 47] + localAttr
  for (var half = 0u; half < 2u; half++) {
    let r = tid + half * 32u;
    let ks = i32(q_base) - 16 + i32(r);
    let dst = r * 8u;
    if (ks >= 0 && ks < i32(N)) {
      let k_idx = u32(ks);
      let kp4 = qkv_base4 + k_idx * qkv_stride4 + D4 + h_off4;
      let rp4 = k_idx * 4u;
      let c0 = A4[cos_off4 + rp4 + 0u]; let s0 = A4[sin_off4 + rp4 + 0u];
      let c1 = A4[cos_off4 + rp4 + 1u]; let s1 = A4[sin_off4 + rp4 + 1u];
      let c2 = A4[cos_off4 + rp4 + 2u]; let s2 = A4[sin_off4 + rp4 + 2u];
      let c3 = A4[cos_off4 + rp4 + 3u]; let s3 = A4[sin_off4 + rp4 + 3u];

      let a0 = A4[kp4 + 0u]; let b0 = A4[kp4 + 4u];
      let a1 = A4[kp4 + 1u]; let b1 = A4[kp4 + 5u];
      let a2 = A4[kp4 + 2u]; let b2 = A4[kp4 + 6u];
      let a3 = A4[kp4 + 3u]; let b3 = A4[kp4 + 7u];

      sKV[dst + 0u] = ${toKV}(a0 * c0 - b0 * s0); sKV[dst + 4u] = ${toKV}(a0 * s0 + b0 * c0);
      sKV[dst + 1u] = ${toKV}(a1 * c1 - b1 * s1); sKV[dst + 5u] = ${toKV}(a1 * s1 + b1 * c1);
      sKV[dst + 2u] = ${toKV}(a2 * c2 - b2 * s2); sKV[dst + 6u] = ${toKV}(a2 * s2 + b2 * c2);
      sKV[dst + 3u] = ${toKV}(a3 * c3 - b3 * s3); sKV[dst + 7u] = ${toKV}(a3 * s3 + b3 * c3);
      sAttr[r] = ld_u32_attr(attr_off4, k_idx);
    } else {
      sKV[dst + 0u] = ${zeroKV}; sKV[dst + 1u] = ${zeroKV};
      sKV[dst + 2u] = ${zeroKV}; sKV[dst + 3u] = ${zeroKV};
      sKV[dst + 4u] = ${zeroKV}; sKV[dst + 5u] = ${zeroKV};
      sKV[dst + 6u] = ${zeroKV}; sKV[dst + 7u] = ${zeroKV};
      sAttr[r] = 0u;
    }
  }
  workgroupBarrier();

  // Compute exact 33-entry local softmax probabilities in registers
  var probs: array<f32, 33>;
  if (q_valid) {
    let q_attr = sAttr[tid + 16u];
    let q_grp = q_attr >> 1u;
    let q_h = q_attr & 1u;
    var max_s = -1e30;
    for (var w = 0u; w < 33u; w++) {
      let ks = i32(q_idx) - 16 + i32(w);
      if (ks >= 0 && ks < i32(N)) {
        let r = tid + w;
        let kb = r * 8u;
        let d0 = dot(q0, sKV[kb + 0u]) + dot(q1, sKV[kb + 1u]) + dot(q2, sKV[kb + 2u]) + dot(q3, sKV[kb + 3u]);
        let d1 = dot(q4, sKV[kb + 4u]) + dot(q5, sKV[kb + 5u]) + dot(q6, sKV[kb + 6u]) + dot(q7, sKV[kb + 7u]);
        let ka = sAttr[r];
        let sc = f32(d0 + d1)
               + select(0.0, eb0, (ka >> 1u) == q_grp)
               + select(0.0, eb1, (ka & 1u) == q_h);
        probs[w] = sc;
        max_s = max(max_s, sc);
      } else {
        probs[w] = -1e30;
      }
    }
    var sum_e = 0.0;
    for (var w = 0u; w < 33u; w++) {
      let ks = i32(q_idx) - 16 + i32(w);
      if (ks >= 0 && ks < i32(N)) {
        let e = exp(probs[w] - max_s);
        probs[w] = e;
        sum_e += e;
      } else {
        probs[w] = 0.0;
      }
    }
    let inv_e = 1.0 / max(sum_e, 1e-12);
    for (var w = 0u; w < 33u; w++) {
      probs[w] *= inv_e;
    }
  }
  workgroupBarrier();

  // Pass 2: Reuse sKV for 64 V rows
  for (var half = 0u; half < 2u; half++) {
    let r = tid + half * 32u;
    let ks = i32(q_base) - 16 + i32(r);
    let dst = r * 8u;
    if (ks >= 0 && ks < i32(N)) {
      let vp4 = qkv_base4 + u32(ks) * qkv_stride4 + 2u * D4 + h_off4;
      sKV[dst + 0u] = ${toKV}(A4[vp4 + 0u]); sKV[dst + 1u] = ${toKV}(A4[vp4 + 1u]);
      sKV[dst + 2u] = ${toKV}(A4[vp4 + 2u]); sKV[dst + 3u] = ${toKV}(A4[vp4 + 3u]);
      sKV[dst + 4u] = ${toKV}(A4[vp4 + 4u]); sKV[dst + 5u] = ${toKV}(A4[vp4 + 5u]);
      sKV[dst + 6u] = ${toKV}(A4[vp4 + 6u]); sKV[dst + 7u] = ${toKV}(A4[vp4 + 7u]);
    } else {
      sKV[dst + 0u] = ${zeroKV}; sKV[dst + 1u] = ${zeroKV};
      sKV[dst + 2u] = ${zeroKV}; sKV[dst + 3u] = ${zeroKV};
      sKV[dst + 4u] = ${zeroKV}; sKV[dst + 5u] = ${zeroKV};
      sKV[dst + 6u] = ${zeroKV}; sKV[dst + 7u] = ${zeroKV};
    }
  }
  workgroupBarrier();

  if (q_valid) {
    var o0 = vec4<f32>(0.0); var o1 = vec4<f32>(0.0); var o2 = vec4<f32>(0.0); var o3 = vec4<f32>(0.0);
    var o4 = vec4<f32>(0.0); var o5 = vec4<f32>(0.0); var o6 = vec4<f32>(0.0); var o7 = vec4<f32>(0.0);
    for (var w = 0u; w < 33u; w++) {
      let pv = vec4<f32>(probs[w]);
      let vb = (tid + w) * 8u;
      o0 = fma(${toF32}(sKV[vb + 0u]), pv, o0); o1 = fma(${toF32}(sKV[vb + 1u]), pv, o1);
      o2 = fma(${toF32}(sKV[vb + 2u]), pv, o2); o3 = fma(${toF32}(sKV[vb + 3u]), pv, o3);
      o4 = fma(${toF32}(sKV[vb + 4u]), pv, o4); o5 = fma(${toF32}(sKV[vb + 5u]), pv, o5);
      o6 = fma(${toF32}(sKV[vb + 6u]), pv, o6); o7 = fma(${toF32}(sKV[vb + 7u]), pv, o7);
    }
    let op4 = out_base4 + q_idx * D4 + h_off4;
    A4[op4 + 0u] = o0; A4[op4 + 1u] = o1;
    A4[op4 + 2u] = o2; A4[op4 + 3u] = o3;
    A4[op4 + 4u] = o4; A4[op4 + 5u] = o5;
    A4[op4 + 6u] = o6; A4[op4 + 7u] = o7;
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

// Shader 7: ORV12 Utility Ops (0..22)
const WGSL_UTIL_V12 = /* wgsl */ `
${WGSL_COMMON}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let op = U.p0;

  if (op == 0u) {
    // SwiGLU: [M, 2*F] -> [M, F]
    let M = U.p1;
    let F = U.p2;
    if (idx >= M * F) { return; }
    let m = idx / F;
    let f = idx % F;
    let row = U.p3 + m * (2u * F);
    A[U.p4 + idx] = silu(A[row + f]) * A[row + F + f];
  } else if (op == 1u) {
    // gather_beat_bar_cond [T, 224]
    let T = U.p1;
    let M = U.p2;
    if (idx >= T * 224u) { return; }
    let t = idx / 224u;
    let c = idx % 224u;
    let lastM = select(M - 1u, 0u, M == 0u);
    let bi = min(lastM, u32(max(0.0, A[U.p5 + t])));
    if (c < 192u) {
      A[U.p7 + idx] = A[U.p3 + bi * 192u + c];
    } else if (c < 202u) {
      A[U.p7 + idx] = A[U.p4 + bi * 10u + (c - 192u)];
    } else if (c < 212u) {
      let biP = select(bi - 1u, 0u, bi == 0u);
      A[U.p7 + idx] = A[U.p4 + biP * 10u + (c - 202u)];
    } else if (c < 222u) {
      let biN = min(lastM, bi + 1u);
      A[U.p7 + idx] = A[U.p4 + biN * 10u + (c - 212u)];
    } else {
      let fo_f = A[U.p6 + bi];
      if (fo_f >= 0.0) {
        let fo = min(lastM, u32(fo_f));
        let k = c - 222u;
        A[U.p7 + idx] = A[U.p4 + bi * 10u + k] - A[U.p4 + fo * 10u + k];
      } else {
        A[U.p7 + idx] = 0.0;
      }
    }
  } else if (op == 2u) {
    // Mean pool [M, D] -> [D]
    let M = U.p1;
    let D = U.p2;
    if (idx >= D) { return; }
    var acc = 0.0;
    for (var m = 0u; m < M; m++) { acc += A[U.p3 + m * D + idx]; }
    A[U.p4 + idx] = acc / max(1.0, f32(M));
  } else if (op == 3u) {
    // gather_group_beat_cond [G, 240]
    let G = U.p1;
    let T = U.p2;
    if (idx >= G * 240u) { return; }
    let g = idx / 240u;
    let c = idx % 240u;
    let lastT = select(T - 1u, 0u, T == 0u);
    let ti = min(lastT, u32(max(0.0, A[U.p5 + g])));
    if (c < 192u) {
      A[U.p8 + idx] = A[U.p3 + ti * 192u + c];
    } else {
      let k = (c - 192u) % 12u;
      let seg = (c - 192u) / 12u;
      let tiP = select(ti - 1u, 0u, ti == 0u);
      let tiN = min(lastT, ti + 1u);
      var curK = A[U.p4 + ti * 12u + k];
      if (k == 1u) {
        let uG = clamp(A[U.p6 + g] - (A[U.p7 + ti] + 0.5), -0.5, 0.5);
        curK = clamp(curK + uG * A[U.p4 + ti * 12u + 2u], -1.45, 1.45);
      }
      if (seg == 0u) {
        A[U.p8 + idx] = curK;
      } else if (seg == 1u) {
        A[U.p8 + idx] = A[U.p4 + tiP * 12u + k];
      } else if (seg == 2u) {
        A[U.p8 + idx] = A[U.p4 + tiN * 12u + k];
      } else {
        A[U.p8 + idx] = curK - A[U.p4 + tiP * 12u + k];
      }
    }
  } else if (op == 4u) {
    // beatPlanToGroupAnchor12 [G, 12]
    let G = U.p1;
    let T = U.p2;
    if (idx >= G * 12u) { return; }
    let g = idx / 12u;
    let c = idx % 12u;
    let lastT = select(T - 1u, 0u, T == 0u);
    let ti = min(lastT, u32(max(0.0, A[U.p4 + g])));
    let bpOff = U.p3 + ti * 12u;
    var v = 0.0;
    if (c == 0u) { v = A[bpOff + 0u]; }
    else if (c == 1u) {
      let uG = clamp(A[U.p5 + g] - (A[U.p6 + ti] + 0.5), -0.5, 0.5);
      v = clamp(A[bpOff + 1u] + uG * A[bpOff + 2u], -1.45, 1.45);
    }
    else if (c == 4u) { v = A[bpOff + 7u]; }
    else if (c == 5u) { v = A[bpOff + 3u]; }
    else if (c == 6u) { v = A[bpOff + 4u]; }
    else if (c == 7u) { v = A[bpOff + 5u]; }
    else if (c == 8u) { v = A[bpOff + 6u]; }
    else if (c == 10u) { v = A[bpOff + 11u]; }
    else if (c == 11u) { v = A[bpOff + 9u]; }
    A[U.p7 + idx] = v;
  } else if (op == 5u) {
    // 3A O(N) Chord-Span Attn + Max + Mean Pool: [N, 192] -> [G, 576]
    let G = U.p1;
    let D = 192u;
    if (idx >= G * D) { return; }
    let g = idx / D;
    let d = idx % D;
    let s = u32(A[U.p4 + g]);
    let len = u32(A[U.p5 + g]);
    let dst = U.p6 + g * 576u + d;
    if (len == 0u) {
      A[dst] = 0.0;
      A[dst + 192u] = 0.0;
      A[dst + 384u] = 0.0;
      return;
    }
    var lmax = -1e4;
    for (var k = 0u; k < len; k++) {
      lmax = max(lmax, clamp(A[U.p3 + s + k], -12.0, 12.0));
    }
    var wsum = 0.0;
    for (var k = 0u; k < len; k++) {
      let lv = clamp(A[U.p3 + s + k], -12.0, 12.0);
      wsum += exp(clamp(lv - lmax, -20.0, 0.0));
    }
    let invW = 1.0 / max(1e-6, wsum);
    var attnAcc = 0.0;
    var vmax = -1e4;
    var vsum = 0.0;
    for (var k = 0u; k < len; k++) {
      let ni = s + k;
      let lv = clamp(A[U.p3 + ni], -12.0, 12.0);
      let wn = exp(clamp(lv - lmax, -20.0, 0.0)) * invW;
      let hv = A[U.p2 + ni * D + d];
      attnAcc = fma(wn, hv, attnAcc);
      vmax = max(vmax, hv);
      vsum += hv;
    }
    A[dst] = attnAcc;
    A[dst + 192u] = vmax;
    A[dst + 384u] = vsum / f32(len);
  } else if (op == 6u) {
    // 3C Unpool + Add: hIn[i, d] = hStem[i, d] + gU[noteGroupIdx[i], d]
    let N = U.p1;
    let G = U.p2;
    let D = 192u;
    if (idx >= N * D) { return; }
    let i = idx / D;
    let d = idx % D;
    let gi = min(select(G - 1u, 0u, G == 0u), u32(max(0.0, A[U.p5 + i])));
    A[U.p6 + idx] = A[U.p3 + idx] + A[U.p4 + gi * D + d];
  } else if (op == 7u) {
    // Generalized Euler step (+ optional CFG + optional Prefix-Inpainting re-clamp!)
    if (idx >= U.p1) { return; }
    var vel = A[U.p3 + idx];
    if (U.p9 != 0u) {
      let vu = A[U.p4 + idx];
      vel = vu + U.f1 * (vel - vu);
    }
    var nxt = A[U.p2 + idx] + vel * U.f0;
    if (U.p8 != 0u) {
      let C = U.p7;
      let row = idx / C;
      if (A[U.p6 + row] > 0.5) {
        nxt = A[U.p5 + idx];
      }
    }
    A[U.p2 + idx] = nxt;
  } else if (op == 8u) {
    // BeatFlow combine + clampBeatCh: [B_chunk, T, 12]
    let T = U.p1;
    let B = max(1u, U.p2);
    let span = T * 12u;
    if (idx >= B * span) { return; }
    let loc = idx % span;
    let c = loc % 12u;
    let mu_b = A[U.p3 + loc];
    let sc = A[U.p6 + c];
    A[U.p5 + idx] = clampBeatCh(c, mu_b + A[U.p4 + idx] / sc);
  } else if (op == 9u) {
    // BeatCriticV12 input builder: [B_chunk, T, 96] = [bf64, bp12, phys20]
    let T = U.p1;
    let B = max(1u, U.p6);
    let bSpan = T * 96u;
    if (idx >= B * bSpan) { return; }
    let batch = idx / bSpan;
    let rem = idx % bSpan;
    let t = rem / 96u;
    let c = rem % 96u;
    let bf_base = U.p2 + t * 64u;
    let bp_batch = U.p3 + batch * T * 12u;
    let bp_base = bp_batch + t * 12u;
    var outv = 0.0;
    if (c < 64u) {
      outv = A[bf_base + c];
    } else if (c < 76u) {
      outv = A[bp_base + (c - 64u)];
    } else {
      let ex = c - 76u;
      if (ex == 0u) {
        outv = select(0.0, A[bp_base + 0u] - A[bp_base - 12u + 0u], t > 0u);
      } else if (ex == 1u) {
        let d_cur = select(0.0, A[bp_base + 0u] - A[bp_base - 12u + 0u], t > 0u);
        let d_prv = select(0.0, A[bp_base - 12u + 0u] - A[bp_base - 24u + 0u], t > 1u);
        outv = select(0.0, d_cur - d_prv, t > 0u);
      } else if (ex == 2u) {
        outv = select(0.0, A[bp_base + 1u] - A[bp_base - 12u + 1u], t > 0u);
      } else if (ex == 3u) {
        let d_cur = select(0.0, A[bp_base + 1u] - A[bp_base - 12u + 1u], t > 0u);
        let d_prv = select(0.0, A[bp_base - 12u + 1u] - A[bp_base - 24u + 1u], t > 1u);
        outv = select(0.0, d_cur - d_prv, t > 0u);
      } else if (ex == 4u) {
        outv = select(0.0, A[bp_base + 8u] - A[bp_base - 12u + 8u], t > 0u);
      } else if (ex == 5u) {
        let d_cur = select(0.0, A[bp_base + 8u] - A[bp_base - 12u + 8u], t > 0u);
        let d_prv = select(0.0, A[bp_base - 12u + 8u] - A[bp_base - 24u + 8u], t > 1u);
        outv = select(0.0, d_cur - d_prv, t > 0u);
      } else if (ex == 6u) {
        outv = select(0.0, A[bp_base + 3u] - A[bp_base - 12u + 3u], t > 0u);
      } else if (ex == 7u) {
        let d_cur = select(0.0, A[bp_base + 3u] - A[bp_base - 12u + 3u], t > 0u);
        let d_prv = select(0.0, A[bp_base - 12u + 3u] - A[bp_base - 24u + 3u], t > 1u);
        outv = select(0.0, d_cur - d_prv, t > 0u);
      } else if (ex == 8u) {
        if (t + 1u < T) {
          outv = (A[bp_base + 1u] + 0.5 * A[bp_base + 2u]) - (A[bp_base + 12u + 1u] - 0.5 * A[bp_base + 12u + 2u]);
        }
      } else if (ex <= 12u) {
        let fo_f = A[U.p5 + t];
        if (fo_f >= 0.0) {
          let fo = min(T - 1u, u32(fo_f));
          let fo_base = bp_batch + fo * 12u;
          let ch = select(select(select(8u, 3u, ex == 11u), 1u, ex == 10u), 0u, ex == 9u);
          outv = A[bp_base + ch] - A[fo_base + ch];
        }
      } else if (ex == 13u) {
        outv = A[bf_base + 49u] * (-A[bp_base + 1u]);
      } else if (ex == 14u) {
        outv = A[bf_base + 50u] * A[bp_base + 8u];
      } else if (ex == 15u) {
        outv = A[bf_base + 55u] * (-A[bp_base + 1u]);
      } else if (ex == 16u) {
        outv = A[bf_base + 23u] * A[bp_base + 3u];
      } else if (ex == 17u) {
        outv = A[bf_base + 23u] * (1.0 - A[bp_base + 4u]);
      } else if (ex == 18u) {
        var v_sum = 0.0;
        for (var j = 0u; j < T; j++) { v_sum += A[bp_batch + j * 12u + 0u]; }
        let v_mean = v_sum / max(1.0, f32(T));
        outv = (A[bp_base + 0u] - v_mean) * A[bf_base + 50u];
      } else {
        outv = A[bp_base + 2u] * A[bf_base + 49u];
      }
    }
    A[U.p4 + idx] = outv;
  } else if (op == 10u) {
    // Critic reduce: token mean + pattn softmax stats [B]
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
    for (var l = 0u; l < L; l++) { sum_e += exp(A[pa_base + l] - max_l); }
    A[U.p5 + idx * 2u + 0u] = max_l;
    A[U.p5 + idx * 2u + 1u] = 1.0 / max(sum_e, 1e-12);
  } else if (op == 11u) {
    // Critic Attention + Mean Pool [B, 2*D]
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
    // Critic score blend: f0 * touch + f1 * struct -> scores[slot + b]
    let B = max(1u, U.p5);
    if (idx >= B) { return; }
    A[U.p3 + U.p4 + idx] = U.f0 * A[U.p1 + idx] + U.f1 * A[U.p2 + idx];
  } else if (op == 13u) {
    // Gate SiLU combine
    let M = U.p1;
    let R = U.p2;
    if (idx >= M * R) { return; }
    let r = idx % R;
    var v = A[U.p3 + idx] + A[U.p4 + idx];
    if (U.p7 != 0u) { v += wf(U.p6 + r); }
    A[U.p5 + idx] = silu(v);
  } else if (op == 14u) {
    // Gate apply
    if (idx >= U.p1) { return; }
    let g = sigmoid(A[U.p4 + idx]);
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
    // Copy (p4 == 0) or Vec Add (p4 == 1): dst[idx] = src[idx] (+ aux[idx])
    if (idx >= U.p1) { return; }
    if (U.p4 != 0u) {
      A[U.p3 + idx] = A[U.p2 + idx] + A[U.p5 + idx];
    } else {
      A[U.p3 + idx] = A[U.p2 + idx];
    }
  } else if (op == 16u) {
    // Prior CFG combine: out[idx] = clamp(mu_u + priorCfg * (mu_c - mu_u))
    if (idx >= U.p1) { return; }
    let mu_c = A[U.p2 + idx];
    let mu_u = A[U.p3 + idx];
    let v = mu_u + U.f0 * (mu_c - mu_u);
    let kind = U.p5;
    if (kind == 0u) { A[U.p4 + idx] = clampBeatCh(idx % 12u, v); }
    else if (kind == 1u) { A[U.p4 + idx] = clampPerfCh(idx % 12u, v); }
    else { A[U.p4 + idx] = clampNoteDelta5Ch(idx % 5u, v); }
  } else if (op == 17u) {
    // GroupFlow Prefix-Inpaint prep: prefix_r[G,12], p_feat[G,16], clamp x_t[G,12]
    let G = U.p1;
    if (idx >= G * 16u) { return; }
    let g = idx / 16u;
    let c = idx % 16u;
    let im = A[U.p5 + g];
    if (c < 12u) {
      let loc = g * 12u + c;
      let sc = A[U.p9 + c];
      let pr = (A[U.p3 + loc] - A[U.p2 + loc]) * sc * im;
      A[U.p4 + loc] = pr;
      A[U.p6 + idx] = pr * im;
      if (im > 0.5) {
        A[U.p7 + loc] = pr;
      }
    } else if (c == 12u) {
      A[U.p6 + idx] = im;
    } else {
      A[U.p6 + idx] = 0.0;
    }
  } else if (op == 18u) {
    // GroupFlow combine + clampPerfCh (+ prefix restore)
    let G = U.p1;
    if (idx >= G * 12u) { return; }
    let g = idx / 12u;
    if (U.p6 != 0u && A[U.p8 + g] > 0.5) {
      A[U.p5 + idx] = A[U.p7 + idx];
      return;
    }
    let c = idx % 12u;
    let sc = A[U.p9 + c];
    A[U.p5 + idx] = clampPerfCh(c, A[U.p2 + idx] + A[U.p3 + idx] / sc);
  } else if (op == 19u) {
    // NoteFlow Prefix-Inpaint prep: prefix_r[N,5], p_feat[N,8], clamp x_t[N,5]
    let N = U.p1;
    let G = U.p10;
    if (idx >= N * 8u) { return; }
    let i = idx / 8u;
    let k = idx % 8u;
    let im = A[U.p6 + i];
    if (k < 5u) {
      var idx5 = array<u32, 5>(0u, 2u, 3u, 4u, 9u);
      let c = idx5[k];
      let gi = min(select(G - 1u, 0u, G == 0u), u32(max(0.0, A[U.p11 + i])));
      let loc5 = i * 5u + k;
      let prefD5 = A[U.p4 + i * 12u + c] - A[U.p3 + gi * 12u + c];
      let sc = A[U.p9 + k];
      let pr = (prefD5 - A[U.p2 + loc5]) * sc * im;
      A[U.p5 + loc5] = pr;
      A[U.p7 + idx] = pr * im;
      if (im > 0.5) {
        A[U.p8 + loc5] = pr;
      }
    } else if (k == 5u) {
      A[U.p7 + idx] = im;
    } else {
      A[U.p7 + idx] = 0.0;
    }
  } else if (op == 20u) {
    // NoteFlow combine delta5 + yGroup -> yNote[N, 12] (+ prefix restore!)
    let N = U.p1;
    let G = U.p10;
    if (idx >= N * 12u) { return; }
    let i = idx / 12u;
    if (U.p6 != 0u && A[U.p8 + i] > 0.5) {
      A[U.p5 + idx] = A[U.p7 + idx];
      return;
    }
    let c = idx % 12u;
    let gi = min(select(G - 1u, 0u, G == 0u), u32(max(0.0, A[U.p11 + i])));
    var yv = A[U.p4 + gi * 12u + c];
    var dIdx = 99u;
    if (c == 0u) { dIdx = 0u; }
    else if (c == 2u) { dIdx = 1u; }
    else if (c == 3u) { dIdx = 2u; }
    else if (c == 4u) { dIdx = 3u; }
    else if (c == 9u) { dIdx = 4u; }
    if (dIdx < 5u) {
      let loc5 = i * 5u + dIdx;
      let d5 = clampNoteDelta5Ch(dIdx, A[U.p2 + loc5] + A[U.p3 + loc5] / A[U.p9 + dIdx]);
      yv = clampPerfCh(c, yv + d5);
    } else {
      yv = clampPerfCh(c, yv);
    }
    A[U.p5 + idx] = yv;
  } else if (op == 21u) {
    // Masked in-place add: dst[idx] += src[idx] * mask[idx / D]
    let total = U.p1;
    let D = U.p2;
    if (idx >= total) { return; }
    let row = idx / D;
    let im = A[U.p5 + row];
    if (im > 0.5) {
      A[U.p3 + idx] += A[U.p4 + idx] * im;
    }
  } else if (op == 22u) {
    // MicroGesture gather: K_mg * 576 from hGroup[locG, 384] + hNote[locN, 192]
    let Kmg = U.p1;
    if (idx >= Kmg * 576u) { return; }
    let k = idx / 576u;
    let c = idx % 576u;
    let locN = u32(A[U.p4 + k * 2u + 0u]);
    let locG = u32(A[U.p4 + k * 2u + 1u]);
    if (c < 384u) {
      A[U.p5 + idx] = A[U.p2 + locG * 384u + c];
    } else {
      A[U.p5 + idx] = A[U.p3 + locN * 192u + (c - 384u)];
    }
  }
}
`;

// ============================================================================
// Compact Two-Phase Aliased Activation Arena (strictly <= 45 MiB!)
// ============================================================================

const D_BAR = OPUSLIN_V12_BAR_DIM; // 192
const D_BEAT = OPUSLIN_V12_BEAT_DIM; // 192
const D_BFLOW = OPUSLIN_V12_BEAT_FLOW_DIM; // 192
const D_BCRIT = OPUSLIN_V12_BEAT_CRITIC_DIM; // 128
const D_STEM = OPUSLIN_V12_STEM_DIM; // 192
const D_GROUP = OPUSLIN_V12_GROUP_DIM; // 384
const D_NREF = OPUSLIN_V12_NOTE_REFINER_DIM; // 192
const D_NFLOW = OPUSLIN_V12_NOTE_FLOW_DIM; // 192

const BF_FILM_STRIDE = alignF32((1 * 4 + 3 * 2 * 7 + 1 * 4) * D_BAR); // 9600
const BS_FILM_STRIDE = alignF32((1 * 4 + 3 * 2 * 7 + 1 * 4) * D_BEAT); // 9600
const BC_FILM_STRIDE = alignF32((1 * 4 + 2 * 2 * 7 + 1 * 4) * D_BCRIT); // 4608
const STEM_FILM_STRIDE = alignF32(1 * 4 * D_STEM); // 768
const GE_FILM_STRIDE = alignF32((1 * 4 + 4 * 4 * 7 + 1 * 4) * D_GROUP); // 46080
const NR_FILM_STRIDE = alignF32(2 * 4 * D_NREF); // 1536
const SBIAS_STRIDE = 64;
const BFLOW_COND_STRIDE = alignF32(2 * 9 * D_BFLOW + 2 * D_BFLOW); // 3840
const GFLOW_COND_STRIDE = alignF32(4 * 9 * D_GROUP + 2 * D_GROUP); // 14592
const NFLOW_COND_STRIDE = alignF32(2 * 9 * D_NFLOW + 2 * D_NFLOW); // 3840

// ── Region 1: Persistent Global & FiLM/AdaLN Tables ─────────────────────────
const OFF_RES_SCALES = 0; // [0..11] beat_scale, [16..27] group_scale, [32..36] note_scale
const OFF_BAR_IN = OFF_RES_SCALES + 64;
const OFF_BAR_FO = OFF_BAR_IN + alignF32(OPUSLIN_V12_MAX_BARS * OPUSLIN_V12_BAR_FEATURE_DIM);
const OFF_BAR_ATTR = OFF_BAR_FO + alignF32(OPUSLIN_V12_MAX_BARS);
const OFF_BAR_CTX_U = OFF_BAR_ATTR + alignF32(OPUSLIN_V12_MAX_BARS * 4);
const OFF_BAR_PLAN_U = OFF_BAR_CTX_U + alignF32(OPUSLIN_V12_MAX_BARS * D_BAR);
const OFF_BAR_CTX_C = OFF_BAR_PLAN_U + alignF32(OPUSLIN_V12_MAX_BARS * OPUSLIN_V12_BAR_TARGET_DIM);
const OFF_BAR_PLAN_C = OFF_BAR_CTX_C + alignF32(OPUSLIN_V12_MAX_BARS * D_BAR);
const OFF_BAR_POOL = OFF_BAR_PLAN_C + alignF32(OPUSLIN_V12_MAX_BARS * OPUSLIN_V12_BAR_TARGET_DIM);

const OFF_BEAT_IN = OFF_BAR_POOL + alignF32(D_BAR);
const OFF_BEAT_BAR_IDX =
  OFF_BEAT_IN + alignF32(OPUSLIN_V12_MAX_BEATS * OPUSLIN_V12_BEAT_FEATURE_DIM);
const OFF_BEAT_FO = OFF_BEAT_BAR_IDX + alignF32(OPUSLIN_V12_MAX_BEATS);
const OFF_BEAT_QUARTER = OFF_BEAT_FO + alignF32(OPUSLIN_V12_MAX_BEATS);
const OFF_BEAT_ATTR = OFF_BEAT_QUARTER + alignF32(OPUSLIN_V12_MAX_BEATS);
const OFF_BEAT_CTX_U = OFF_BEAT_ATTR + alignF32(OPUSLIN_V12_MAX_BEATS * 4);
const OFF_BEAT_PRIOR_U = OFF_BEAT_CTX_U + alignF32(OPUSLIN_V12_MAX_BEATS * D_BEAT);
const OFF_BEAT_CTX_C =
  OFF_BEAT_PRIOR_U + alignF32(OPUSLIN_V12_MAX_BEATS * OPUSLIN_V12_BEAT_TARGET_DIM);
const OFF_BEAT_PRIOR_C = OFF_BEAT_CTX_C + alignF32(OPUSLIN_V12_MAX_BEATS * D_BEAT);
const OFF_BEAT_PLAN =
  OFF_BEAT_PRIOR_C + alignF32(OPUSLIN_V12_MAX_BEATS * OPUSLIN_V12_BEAT_TARGET_DIM);

const OFF_FILM_BF_U = OFF_BEAT_PLAN + alignF32(OPUSLIN_V12_MAX_BEATS * OPUSLIN_V12_BEAT_TARGET_DIM);
const OFF_FILM_BF_C = OFF_FILM_BF_U + BF_FILM_STRIDE;
const OFF_FILM_BS_U = OFF_FILM_BF_C + BF_FILM_STRIDE;
const OFF_FILM_BS_C = OFF_FILM_BS_U + BS_FILM_STRIDE;
const OFF_FILM_BC = OFF_FILM_BS_C + BS_FILM_STRIDE;
const OFF_FILM_STEM_U = OFF_FILM_BC + BC_FILM_STRIDE;
const OFF_FILM_STEM_C = OFF_FILM_STEM_U + STEM_FILM_STRIDE;
const OFF_FILM_GE_U = OFF_FILM_STEM_C + STEM_FILM_STRIDE;
const OFF_FILM_GE_C = OFF_FILM_GE_U + GE_FILM_STRIDE;
const OFF_FILM_NR_U = OFF_FILM_GE_C + GE_FILM_STRIDE;
const OFF_FILM_NR_C = OFF_FILM_NR_U + NR_FILM_STRIDE;

const OFF_SBIAS_BF_U = OFF_FILM_NR_C + NR_FILM_STRIDE;
const OFF_SBIAS_BF_C = OFF_SBIAS_BF_U + SBIAS_STRIDE;
const OFF_SBIAS_BS_U = OFF_SBIAS_BF_C + SBIAS_STRIDE;
const OFF_SBIAS_BS_C = OFF_SBIAS_BS_U + SBIAS_STRIDE;
const OFF_SBIAS_GE_U = OFF_SBIAS_BS_C + SBIAS_STRIDE;
const OFF_SBIAS_GE_C = OFF_SBIAS_GE_U + SBIAS_STRIDE;
const OFF_SBIAS_NR_U = OFF_SBIAS_GE_C + SBIAS_STRIDE;
const OFF_SBIAS_NR_C = OFF_SBIAS_NR_U + SBIAS_STRIDE;

const OFF_BFLOW_COND = OFF_SBIAS_NR_C + SBIAS_STRIDE;
const OFF_GFLOW_COND = OFF_BFLOW_COND + 4 * BFLOW_COND_STRIDE;
const OFF_NFLOW_COND = OFF_GFLOW_COND + 8 * GFLOW_COND_STRIDE;

// ── Region 2: Shared Compute Scratch (MAX_SCRATCH_ROWS = 3072) ──────────────
const OFF_X = OFF_NFLOW_COND + 4 * NFLOW_COND_STRIDE;
const OFF_H = OFF_X + alignF32(MAX_SCRATCH_ROWS * 192);
const OFF_H0 = OFF_H + alignF32(MAX_SCRATCH_ROWS * 192);
const OFF_D0 = OFF_H0 + alignF32(MAX_SCRATCH_ROWS * 192);
const OFF_T1 = OFF_D0 + alignF32(MAX_SCRATCH_ROWS * 32);
const OFF_T2 = OFF_T1 + alignF32(MAX_SCRATCH_ROWS * 768);
const OFF_V = OFF_T2 + alignF32(MAX_SCRATCH_ROWS * 384);
const OFF_VU = OFF_V + alignF32(MAX_SCRATCH_ROWS * 12);

// ── Region 3: Aliased Phase A (Beat-Spine Bo16) vs Phase B (Window 3A..5) ──
const OFF_PHASE_BASE = OFF_VU + alignF32(MAX_SCRATCH_ROWS * 12);

// Phase A: BeatSpine + BeatFlow Bo16 + BeatCriticV12
const OFF_A_BB_COND = OFF_PHASE_BASE;
const OFF_A_BF_CTX_C =
  OFF_A_BB_COND + alignF32(OPUSLIN_V12_MAX_BEATS * OPUSLIN_V12_BEAT_BAR_COND_DIM);
const OFF_A_BF_CTX_U = OFF_A_BF_CTX_C + alignF32(OPUSLIN_V12_MAX_BEATS * D_BFLOW);
const OFF_A_BF_MU = OFF_A_BF_CTX_U + alignF32(OPUSLIN_V12_MAX_BEATS * D_BFLOW);
const OFF_A_BF_XT = OFF_A_BF_MU + alignF32(OPUSLIN_V12_MAX_BEATS * 12);
const OFF_A_BF_CAND_PLAN = OFF_A_BF_XT + alignF32(MAX_BEAT_BO * OPUSLIN_V12_MAX_BEATS * 12);
const OFF_A_BC_IN = OFF_A_BF_CAND_PLAN + alignF32(MAX_BEAT_BO * OPUSLIN_V12_MAX_BEATS * 12);
const OFF_A_BC_TOK = OFF_A_BC_IN + alignF32(MAX_SCRATCH_ROWS * OPUSLIN_V12_BEAT_CRITIC_IN_DIM);
const OFF_A_BC_PATTN = OFF_A_BC_TOK + alignF32(MAX_SCRATCH_ROWS);
const OFF_A_BC_TOUCH = OFF_A_BC_PATTN + alignF32(MAX_SCRATCH_ROWS);
const OFF_A_BC_PSTATS = OFF_A_BC_TOUCH + 64;
const OFF_A_BC_POOL = OFF_A_BC_PSTATS + 64;
const OFF_A_BC_SH0 = OFF_A_BC_POOL + alignF32(MAX_BEAT_BO * 2 * D_BCRIT);
const OFF_A_BC_STRUCT = OFF_A_BC_SH0 + alignF32(MAX_BEAT_BO * 64);
const OFF_A_BC_SCORES = OFF_A_BC_STRUCT + 64;
const PHASE_A_END = OFF_A_BC_SCORES + 64;

// Phase B Base (kept live across window 3A -> 3B -> 4A -> 3C -> 4B -> 5)
const OFF_B_NOTE_IN = OFF_PHASE_BASE;
const OFF_B_NOTE_GIDX =
  OFF_B_NOTE_IN + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * OPUSLIN_V12_FEATURE_DIM);
const OFF_B_NOTE_ROPE_COS = OFF_B_NOTE_GIDX + alignF32(OPUSLIN_V12_MAX_WIN_NOTES);
const OFF_B_NOTE_ROPE_SIN = OFF_B_NOTE_ROPE_COS + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * 16);
const OFF_B_LOCAL_ATTR = OFF_B_NOTE_ROPE_SIN + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * 16);
const OFF_B_GRP_BEAT_IDX = OFF_B_LOCAL_ATTR + alignF32(OPUSLIN_V12_MAX_WIN_NOTES);
const OFF_B_GRP_QUARTER = OFF_B_GRP_BEAT_IDX + alignF32(OPUSLIN_V12_MAX_GROUPS);
const OFF_B_GRP_ROPE_COS = OFF_B_GRP_QUARTER + alignF32(OPUSLIN_V12_MAX_GROUPS);
const OFF_B_GRP_ROPE_SIN = OFF_B_GRP_ROPE_COS + alignF32(OPUSLIN_V12_MAX_GROUPS * 16);
const OFF_B_GRP_ATTR = OFF_B_GRP_ROPE_SIN + alignF32(OPUSLIN_V12_MAX_GROUPS * 16);
const OFF_B_GRP_SPAN_START = OFF_B_GRP_ATTR + alignF32(OPUSLIN_V12_MAX_GROUPS * 4);
const OFF_B_GRP_SPAN_LEN = OFF_B_GRP_SPAN_START + alignF32(OPUSLIN_V12_MAX_GROUPS);
const OFF_B_HSTEM_C = OFF_B_GRP_SPAN_LEN + alignF32(OPUSLIN_V12_MAX_GROUPS);
const OFF_B_HSTEM_U = OFF_B_HSTEM_C + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * D_STEM);
const OFF_B_HGRP_C = OFF_B_HSTEM_U + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * D_STEM);
const OFF_B_HGRP_U = OFF_B_HGRP_C + alignF32(OPUSLIN_V12_MAX_GROUPS * D_GROUP);
const OFF_B_MU_GRP_C = OFF_B_HGRP_U + alignF32(OPUSLIN_V12_MAX_GROUPS * D_GROUP);
const OFF_B_MU_GRP_U = OFF_B_MU_GRP_C + alignF32(OPUSLIN_V12_MAX_GROUPS * 12);
const OFF_B_Y_GRP = OFF_B_MU_GRP_U + alignF32(OPUSLIN_V12_MAX_GROUPS * 12);
const OFF_B_Y_NOTE = OFF_B_Y_GRP + alignF32(OPUSLIN_V12_MAX_GROUPS * 12);

const OFF_B_OVERLAY = OFF_B_Y_NOTE + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * 12);

// Phase B Overlay 1: 3B GroupHuginn
const OFF_B1_GB_COND = OFF_B_OVERLAY;
const OFF_B1_ANCHOR12 =
  OFF_B1_GB_COND + alignF32(OPUSLIN_V12_MAX_GROUPS * OPUSLIN_V12_GROUP_BEAT_COND_DIM);
const OFF_B1_GE_LOOP_INJ = OFF_B1_ANCHOR12 + alignF32(OPUSLIN_V12_MAX_GROUPS * 12);
const OFF_B1_GE_OUT_INJ = OFF_B1_GE_LOOP_INJ + alignF32(OPUSLIN_V12_MAX_GROUPS * D_GROUP);
const PHASE_B1_END = OFF_B1_GE_OUT_INJ + alignF32(OPUSLIN_V12_MAX_GROUPS * D_GROUP);

// Phase B Overlay 2: 4A GroupFlow
const OFF_B2_GF_CTX_C = OFF_B_OVERLAY;
const OFF_B2_GF_CTX_U = OFF_B2_GF_CTX_C + alignF32(OPUSLIN_V12_MAX_GROUPS * D_GROUP);
const OFF_B2_GF_HPREV_C = OFF_B2_GF_CTX_U + alignF32(OPUSLIN_V12_MAX_GROUPS * D_GROUP);
const OFF_B2_GF_HPREV_U = OFF_B2_GF_HPREV_C + alignF32(OPUSLIN_V12_MAX_GROUPS * D_GROUP);
const OFF_B2_G_PREF_PRED = OFF_B2_GF_HPREV_U + alignF32(OPUSLIN_V12_MAX_GROUPS * D_GROUP);
const OFF_B2_G_PREF_R = OFF_B2_G_PREF_PRED + alignF32(OPUSLIN_V12_MAX_GROUPS * 12);
const OFF_B2_G_INP_MASK = OFF_B2_G_PREF_R + alignF32(OPUSLIN_V12_MAX_GROUPS * 12);
const OFF_B2_G_PREF_FEAT = OFF_B2_G_INP_MASK + alignF32(OPUSLIN_V12_MAX_GROUPS);
const OFF_B2_GF_XT = OFF_B2_G_PREF_FEAT + alignF32(OPUSLIN_V12_MAX_GROUPS * 16);
const PHASE_B2_END = OFF_B2_GF_XT + alignF32(OPUSLIN_V12_MAX_GROUPS * 12);

// Phase B Overlay 3: 3C NoteRefiner -> 4B NoteFlow -> 5 MicroGesture Gather
const OFF_B3_HNOTE_C = OFF_B_OVERLAY;
const OFF_B3_NF_CTX_C = OFF_B3_HNOTE_C + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * D_NREF);
const OFF_B3_NF_CTX_U = OFF_B3_NF_CTX_C + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * D_NFLOW);
const OFF_B3_MU_D5_C = OFF_B3_NF_CTX_U + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * D_NFLOW);
const OFF_B3_MU_D5_U =
  OFF_B3_MU_D5_C + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * OPUSLIN_V12_NOTE_DELTA_DIM);
const OFF_B3_N_PREF_PRED =
  OFF_B3_MU_D5_U + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * OPUSLIN_V12_NOTE_DELTA_DIM);
const OFF_B3_N_PREF_R = OFF_B3_N_PREF_PRED + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * 12);
const OFF_B3_N_INP_MASK =
  OFF_B3_N_PREF_R + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * OPUSLIN_V12_NOTE_DELTA_DIM);
const OFF_B3_N_PREF_FEAT = OFF_B3_N_INP_MASK + alignF32(OPUSLIN_V12_MAX_WIN_NOTES);
const OFF_B3_NF_XT = OFF_B3_N_PREF_FEAT + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * 8);
const OFF_B3_MG_IDX =
  OFF_B3_NF_XT + alignF32(OPUSLIN_V12_MAX_WIN_NOTES * OPUSLIN_V12_NOTE_DELTA_DIM);
const OFF_B3_MG_GATHER = OFF_B3_MG_IDX + alignF32(OPUSLIN_V12_MAX_MICRO_GESTURES * 2);
const PHASE_B3_END = OFF_B3_MG_GATHER + alignF32(OPUSLIN_V12_MAX_MICRO_GESTURES * 576);

export const ACT_TOTAL_F32_V12 = Math.max(PHASE_A_END, PHASE_B1_END, PHASE_B2_END, PHASE_B3_END);

export function getArenaBytesV12(): number {
  return ACT_TOTAL_F32_V12 * 4;
}

// ============================================================================
// CPU Cond Net Loader for Flow AdaLN Tables
// ============================================================================

interface FlowCondCpuV12 {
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
  bada: CpuLinearW8V12[];
  fada: CpuLinearW8V12;
}

function computeFlowCondTableCpu(
  net: FlowCondCpuV12,
  D: number,
  tVal: number,
  dtVal: number,
  styleIn: Float32Array,
  cfgScale: number,
  scratch: Float32Array,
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

  const condSilu = new Float32Array(cDim);
  for (let i = 0; i < cDim; i++) condSilu[i] = cpuSilu(tEmb[i] + dtEmb[i] + sEmb[i] + cEmb[i]);

  const blkStride = 9 * D;
  for (let b = 0; b < net.bada.length; b++) {
    cpuMatvecW8V12(net.bada[b], condSilu, scratch.subarray(b * blkStride, (b + 1) * blkStride));
  }
  const fOff = net.bada.length * blkStride;
  cpuMatvecW8V12(net.fada, condSilu, scratch.subarray(fOff, fOff + 2 * D));
  return scratch.subarray(0, fOff + 2 * D);
}

interface ScoreWebGpuCacheV12 {
  key: string;
  ext: OpuslinV12Extracted;
  wins: GroupWindowV12[];
  tcPred: { muLog2: number; sigmaOct: number; predBpm: number };
  barUncondReady: boolean;
  barCtxUncond: Float32Array;
  uncondTempoBias: number;
  routerOut: ReturnType<StylePriorRouterCpuV12['forward']>;
}

// ============================================================================
// Main WebGPU ORV12 Engine
// ============================================================================

export class RubatoWebGpuEngineV12 {
  private device: GPUDevice;
  readonly cfg: Orv12Config;
  private tensors: Record<string, Orv12TensorDesc>;
  readonly useF16: boolean;
  readonly useLegacyNeuralCritic: boolean;
  readonly weightsBytes: number;
  readonly skippedBeatCriticBytes: number;
  readonly arenaBytes: number;
  readonly readBytes: number;

  private weightsBuf: GPUBuffer;
  private actBuf: GPUBuffer;
  private uniBuf: GPUBuffer;
  private readBuf: GPUBuffer;
  private bindGroup: GPUBindGroup;

  private pW8!: GPUComputePipeline;
  private pF32!: GPUComputePipeline;
  private pLN!: GPUComputePipeline;
  private pAttnBar3!: GPUComputePipeline;
  private pAttnBeat4!: GPUComputePipeline;
  private pAttnGroup8!: GPUComputePipeline;
  private pAttnLocal!: GPUComputePipeline;
  private pDw!: GPUComputePipeline;
  private pUtil!: GPUComputePipeline;

  private uniCpu = new Uint32Array((MAX_DISPATCH_SLOTS * UNIFORM_STRIDE) / 4);
  private uniCpuF32 = new Float32Array(this.uniCpu.buffer);
  private uniSlot = 0;

  // Shared CPU small heads
  readonly styleRouter: StylePriorRouterCpuV12;
  readonly tempoCalibrator: TempoCalibratorV3Cpu;
  readonly microGesture: MicroGestureHeadCpuV12;

  // CPU style/FiLM/AdaLN generators
  private bfS0: CpuLinearF32V12;
  private bfS1: CpuLinearF32V12;
  private bfLemb: Float32Array;
  private bfPreFilms: CpuLinearW8V12[];
  private bfCoreFilms: CpuLinearW8V12[];
  private bfCodaFilms: CpuLinearW8V12[];
  private bfSbias: CpuLinearF32V12;
  private bfTb0: CpuLinearF32V12;
  private bfTb1: CpuLinearF32V12;

  private bsS0: CpuLinearF32V12;
  private bsS1: CpuLinearF32V12;
  private bsLemb: Float32Array;
  private bsPreFilms: CpuLinearW8V12[];
  private bsCoreFilms: CpuLinearW8V12[];
  private bsCodaFilms: CpuLinearW8V12[];
  private bsSbias: CpuLinearF32V12;

  private stS0: CpuLinearF32V12;
  private stS1: CpuLinearF32V12;
  private stFilms: CpuLinearW8V12[];

  private geS0: CpuLinearF32V12;
  private geS1: CpuLinearF32V12;
  private geLemb: Float32Array;
  private gePreFilms: CpuLinearW8V12[];
  private geCoreFilms: CpuLinearW8V12[];
  private geCodaFilms: CpuLinearW8V12[];
  private geSbias: CpuLinearF32V12;

  private nrS0: CpuLinearF32V12;
  private nrS1: CpuLinearF32V12;
  private nrFilms: CpuLinearW8V12[];
  private nrSbias: CpuLinearF32V12;

  private bflCond: FlowCondCpuV12;
  private gfCond: FlowCondCpuV12;
  private nfCond: FlowCondCpuV12;

  private bfCondZero: Float32Array;
  private bflowCondScratch = new Float32Array(BFLOW_COND_STRIDE);
  private gflowCondScratch = new Float32Array(GFLOW_COND_STRIDE);
  private nflowCondScratch = new Float32Array(NFLOW_COND_STRIDE);

  private scoreCache: ScoreWebGpuCacheV12 | null = null;
  private disposed = false;

  private constructor(
    device: GPUDevice,
    header: Orv12Header,
    blob: Uint8Array,
    dataOffset: number,
    useF16: boolean,
    useLegacyNeuralCritic: boolean,
    gpuWeights: Uint8Array,
    gpuTensors: Record<string, Orv12TensorDesc>,
    skippedBeatCriticBytes: number,
    bgl: GPUBindGroupLayout,
  ) {
    this.device = device;
    this.cfg = header.config;
    this.tensors = gpuTensors;
    this.useF16 = useF16;
    this.useLegacyNeuralCritic = useLegacyNeuralCritic;
    this.skippedBeatCriticBytes = skippedBeatCriticBytes;

    this.weightsBytes = (gpuWeights.byteLength + 15) & ~15;
    this.weightsBuf = device.createBuffer({
      size: this.weightsBytes,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    if (this.weightsBytes === gpuWeights.byteLength) {
      device.queue.writeBuffer(
        this.weightsBuf,
        0,
        gpuWeights.buffer as ArrayBuffer,
        gpuWeights.byteOffset,
        gpuWeights.byteLength,
      );
    } else {
      const padded = new Uint8Array(this.weightsBytes);
      padded.set(gpuWeights);
      device.queue.writeBuffer(this.weightsBuf, 0, padded);
    }

    this.arenaBytes = ACT_TOTAL_F32_V12 * 4;
    this.actBuf = device.createBuffer({
      size: this.arenaBytes,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
    });

    this.uniBuf = device.createBuffer({
      size: MAX_DISPATCH_SLOTS * UNIFORM_STRIDE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    // Read buffer: sized for the largest single readback (`barCtx[1024*192]` or `beatCtx[1536*192]` = 1.125 MiB!)
    this.readBytes =
      alignF32(
        Math.max(
          OPUSLIN_V12_MAX_BEATS * D_BEAT * 2 + OPUSLIN_V12_MAX_BEATS * 12,
          OPUSLIN_V12_MAX_WIN_NOTES * 12 +
            OPUSLIN_V12_MAX_GROUPS * 12 +
            OPUSLIN_V12_MAX_MICRO_GESTURES * 576,
        ),
      ) * 4;
    this.readBuf = device.createBuffer({
      size: this.readBytes,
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

    const ld = createOrv12TensorLoader(header, blob, dataOffset);
    this.styleRouter = new StylePriorRouterCpuV12(ld);
    this.tempoCalibrator = new TempoCalibratorV3Cpu(ld, this.cfg.tempo_cal_ensemble);
    this.microGesture = new MicroGestureHeadCpuV12(ld);

    const loadFlowCond = (prefix: string, nLayers: number): FlowCondCpuV12 => ({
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
      bada: Array.from({ length: nLayers }, (_, i) => ld.linW8(`${prefix}.b${i}.ada`)),
      fada: ld.linW8(`${prefix}.fada`),
    });

    this.bfS0 = ld.linF32('bf.s0');
    this.bfS1 = ld.linF32('bf.s1');
    this.bfLemb = ld.f32('bf.lemb');
    this.bfPreFilms = Array.from({ length: this.cfg.bar_pre_layers }, (_, i) =>
      ld.linW8(`bf.pre${i}.film`),
    );
    this.bfCoreFilms = Array.from({ length: this.cfg.bar_core_layers }, (_, i) =>
      ld.linW8(`bf.c${i}.film`),
    );
    this.bfCodaFilms = Array.from({ length: this.cfg.bar_coda_layers }, (_, i) =>
      ld.linW8(`bf.cod${i}.film`),
    );
    this.bfSbias = ld.linF32('bf.sbias');
    this.bfTb0 = ld.linF32('bf.tb0');
    this.bfTb1 = ld.linF32('bf.tb1');

    this.bsS0 = ld.linF32('bs.s0');
    this.bsS1 = ld.linF32('bs.s1');
    this.bsLemb = ld.f32('bs.lemb');
    this.bsPreFilms = Array.from({ length: this.cfg.beat_pre_layers }, (_, i) =>
      ld.linW8(`bs.pre${i}.film`),
    );
    this.bsCoreFilms = Array.from({ length: this.cfg.beat_core_layers }, (_, i) =>
      ld.linW8(`bs.c${i}.film`),
    );
    this.bsCodaFilms = Array.from({ length: this.cfg.beat_coda_layers }, (_, i) =>
      ld.linW8(`bs.cod${i}.film`),
    );
    this.bsSbias = ld.linF32('bs.sbias');

    this.stS0 = ld.linF32('stem.s0');
    this.stS1 = ld.linF32('stem.s1');
    this.stFilms = [ld.linW8('stem.b0.film')];

    this.geS0 = ld.linF32('ge.s0');
    this.geS1 = ld.linF32('ge.s1');
    this.geLemb = ld.f32('ge.lemb');
    this.gePreFilms = Array.from({ length: this.cfg.group_pre_layers }, (_, i) =>
      ld.linW8(`ge.pre${i}.film`),
    );
    this.geCoreFilms = Array.from({ length: this.cfg.group_core_layers }, (_, i) =>
      ld.linW8(`ge.c${i}.film`),
    );
    this.geCodaFilms = Array.from({ length: this.cfg.group_coda_layers }, (_, i) =>
      ld.linW8(`ge.cod${i}.film`),
    );
    this.geSbias = ld.linF32('ge.sbias');

    this.nrS0 = ld.linF32('nr.s0');
    this.nrS1 = ld.linF32('nr.s1');
    this.nrFilms = Array.from({ length: this.cfg.note_refiner_layers }, (_, i) =>
      ld.linW8(`nr.b${i}.film`),
    );
    this.nrSbias = ld.linF32('nr.sbias');

    this.bflCond = loadFlowCond('bflow', this.cfg.beat_flow_layers);
    this.gfCond = loadFlowCond('gf', this.cfg.group_flow_layers);
    this.nfCond = loadFlowCond('nf', this.cfg.note_flow_layers);

    // Upload residual scales from config ONCE
    const resScales = new Float32Array(64);
    for (let i = 0; i < 12; i++) resScales[i] = this.cfg.beat_residual_scale[i];
    for (let i = 0; i < 12; i++) resScales[16 + i] = this.cfg.group_residual_scale[i];
    for (let i = 0; i < 5; i++) resScales[32 + i] = this.cfg.note_delta_residual_scale[i];
    this.writeActF32(OFF_RES_SCALES, resScales);

    // Upload BeatCriticV12 FiLM table ONLY if explicitly running legacy neural critic
    if (useLegacyNeuralCritic) {
      const bcCond = ld.f32('bc.cond');
      const bcLemb = ld.f32('bc.lemb');
      const bcPre = Array.from({ length: this.cfg.beat_critic_pre_layers }, (_, i) =>
        ld.linW8(`bc.pre${i}.film`),
      );
      const bcCore = Array.from({ length: this.cfg.beat_critic_core_layers }, (_, i) =>
        ld.linW8(`bc.c${i}.film`),
      );
      const bcCoda = Array.from({ length: this.cfg.beat_critic_coda_layers }, (_, i) =>
        ld.linW8(`bc.cod${i}.film`),
      );
      const bcFilm = buildLoopedFilmTableV12(
        bcCond,
        bcLemb,
        bcPre,
        bcCore,
        bcCoda,
        this.cfg.beat_critic_max_loops,
        D_BCRIT,
      );
      this.writeActF32(OFF_FILM_BC, bcFilm);
    }

    // Upload unconditional (z_style=0, z_arc=0) FiLM + StyleBias tables ONCE
    this.bfCondZero = this.uploadStyleTables(
      new Float32Array(OPUSLIN_V12_STYLE_DIM),
      new Float32Array(OPUSLIN_V12_ARC_DIM),
      false,
    );
  }

  private static packGpuWeights(
    header: Orv12Header,
    blob: Uint8Array,
    dataOffset: number,
    useLegacyNeuralCritic: boolean,
  ): {
    gpuWeights: Uint8Array;
    gpuTensors: Record<string, Orv12TensorDesc>;
    skippedBeatCriticBytes: number;
  } {
    const raw = blob.subarray(dataOffset);
    if (useLegacyNeuralCritic) {
      return { gpuWeights: raw, gpuTensors: header.tensors, skippedBeatCriticBytes: 0 };
    }
    // Compact GPU weight buffer skipping all `bc.*` BeatCriticV12 tensors (~1.21 MiB VRAM saved!)
    // while keeping 100% backward compatibility with existing R2 `.bin` weight bundles.
    const entries = Object.entries(header.tensors);
    let totalBytes = 0;
    let skippedBytes = 0;
    for (const [name, desc] of entries) {
      const alignedLen = (desc.len + 15) & ~15;
      if (name.startsWith('bc.')) {
        skippedBytes += alignedLen;
        continue;
      }
      totalBytes += alignedLen;
    }
    const gpuWeights = new Uint8Array(Math.max(16, totalBytes));
    const gpuTensors: Record<string, Orv12TensorDesc> = {};
    let cursor = 0;
    for (const [name, desc] of entries) {
      if (name.startsWith('bc.')) continue;
      gpuWeights.set(raw.subarray(desc.off, desc.off + desc.len), cursor);
      gpuTensors[name] = { ...desc, off: cursor };
      cursor += (desc.len + 15) & ~15;
    }
    return { gpuWeights, gpuTensors, skippedBeatCriticBytes: skippedBytes };
  }

  static async create(
    blob: Uint8Array,
    onDeviceLost?: () => void,
    options?: {
      forceF32?: boolean;
      maxWorkgroupStorageBytes?: number;
      useLegacyNeuralCritic?: boolean;
    },
  ): Promise<RubatoWebGpuEngineV12> {
    if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
      throw new Error('WebGPU unavailable');
    }
    const adapter =
      (await navigator.gpu
        .requestAdapter({ powerPreference: 'high-performance' })
        .catch(() => null)) ?? (await navigator.gpu.requestAdapter().catch(() => null));
    if (!adapter) throw new Error('No WebGPU adapter available');

    const { header, dataOffset } = parseOrv12Bundle(blob);
    const limits = adapter.limits;
    const useF16 = !options?.forceF32 && adapter.features.has('shader-f16');
    const useLegacyNeuralCritic = Boolean(options?.useLegacyNeuralCritic);
    const { gpuWeights, gpuTensors, skippedBeatCriticBytes } = RubatoWebGpuEngineV12.packGpuWeights(
      header,
      blob,
      dataOffset,
      useLegacyNeuralCritic,
    );

    const weightsBytes = (gpuWeights.byteLength + 15) & ~15;
    const actBytes = ACT_TOTAL_F32_V12 * 4;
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
      throw new Error('WebGPU compute workgroup limit below v12 baseline');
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
    if (onDeviceLost) {
      void device.lost.then((info) => {
        if (info.reason !== 'destroyed') onDeviceLost();
      });
    }

    const maxLds = Math.min(
      device.limits.maxComputeWorkgroupStorageSize || 16384,
      options?.maxWorkgroupStorageBytes ?? Number.MAX_SAFE_INTEGER,
    );
    device.pushErrorScope('validation');
    device.pushErrorScope('out-of-memory');
    let engine: RubatoWebGpuEngineV12 | null = null;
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
        makePipeAsync(WGSL_F32_LINEAR_V12),
        makePipeAsync(WGSL_LAYERNORM_MOD),
        // Attention tiles fit strictly within <= 8.5 KiB LDS in f32 (8.25 KiB for
        // Local-±16 banded attention), avoiding f16 Q/K/V quantization drift across
        // deep K=3 Huginn + CFG Flow stacks while staying faster than f16 casting.
        makePipeAsync(buildWgslFlashAttnV12(false, 'bar3')),
        makePipeAsync(buildWgslFlashAttnV12(false, 'beat4')),
        makePipeAsync(buildWgslFlashAttnV12(false, 'group8')),
        makePipeAsync(buildWgslLocalBandedAttnV12(false)),
        makePipeAsync(WGSL_GLU_DWCONV_TILED),
        makePipeAsync(WGSL_UTIL_V12),
      ]);
      pipesPromise.catch(() => {});

      engine = new RubatoWebGpuEngineV12(
        device,
        header,
        blob,
        dataOffset,
        useF16,
        useLegacyNeuralCritic,
        gpuWeights,
        gpuTensors,
        skippedBeatCriticBytes,
        bgl,
      );
      const [pW8, pF32, pLN, pAttnBar3, pAttnBeat4, pAttnGroup8, pAttnLocal, pDw, pUtil] =
        await pipesPromise;
      engine.pW8 = pW8;
      engine.pF32 = pF32;
      engine.pLN = pLN;
      engine.pAttnBar3 = pAttnBar3;
      engine.pAttnBeat4 = pAttnBeat4;
      engine.pAttnGroup8 = pAttnGroup8;
      engine.pAttnLocal = pAttnLocal;
      engine.pDw = pDw;
      engine.pUtil = pUtil;

      scopesPopped = true;
      const [oomErr, valErr] = await Promise.all([device.popErrorScope(), device.popErrorScope()]);
      if (oomErr || valErr) {
        engine.dispose();
        throw new Error(
          `WebGPU v12 init failed: ${(valErr ?? oomErr)?.message ?? 'unknown error'}`,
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

  getStats() {
    return {
      arenaBytes: this.arenaBytes,
      weightsBytes: this.weightsBytes,
      skippedBeatCriticBytes: this.skippedBeatCriticBytes,
      readBytes: this.readBytes,
      useF16: this.useF16,
      useLegacyNeuralCritic: this.useLegacyNeuralCritic,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.scoreCache = null;
    this.weightsBuf.destroy();
    this.actBuf.destroy();
    this.uniBuf.destroy();
    this.readBuf.destroy();
    this.device.destroy();
  }

  private writeActF32(offF32: number, data: Float32Array) {
    this.device.queue.writeBuffer(
      this.actBuf,
      offF32 * 4,
      data.buffer as ArrayBuffer,
      data.byteOffset,
      data.byteLength,
    );
  }

  private writeActU32(offF32: number, data: Uint32Array) {
    this.device.queue.writeBuffer(
      this.actBuf,
      offF32 * 4,
      data.buffer as ArrayBuffer,
      data.byteOffset,
      data.byteLength,
    );
  }

  private writeActIntAsF32(offF32: number, data: ArrayLike<number>, len: number) {
    const tmp = new Float32Array(len);
    for (let i = 0; i < len; i++) tmp[i] = Number(data[i]);
    this.writeActF32(offF32, tmp);
  }

  private u32Off(name: string): number {
    return this.tensors[name].off >>> 2;
  }

  private computeStyleCond(
    s0: CpuLinearF32V12,
    s1: CpuLinearF32V12,
    z: Float32Array,
  ): Float32Array {
    const h = new Float32Array(s0.n);
    const out = new Float32Array(s1.n);
    cpuMatvecF32V12(s0, z, h, true);
    cpuMatvecF32V12(s1, h, out);
    return out;
  }

  private computeTempoBiasCpu(barPool: Float32Array, bfCond: Float32Array): number {
    const inp = new Float32Array(D_BAR + bfCond.length);
    inp.set(barPool.subarray(0, D_BAR), 0);
    inp.set(bfCond, D_BAR);
    const hid = new Float32Array(this.bfTb0.n);
    cpuMatvecF32V12(this.bfTb0, inp, hid, true);
    const out = new Float32Array(1);
    cpuMatvecF32V12(this.bfTb1, hid, out);
    return this.cfg.global_tempo_bias_max * Math.tanh(out[0]);
  }

  private uploadStyleTables(
    zStyle: Float32Array,
    zArc: Float32Array,
    styled: boolean,
  ): Float32Array {
    const z40 = new Float32Array(40);
    z40.set(zStyle, 0);
    z40.set(zArc, 32);

    const bfCond = this.computeStyleCond(this.bfS0, this.bfS1, z40);
    this.writeActF32(
      styled ? OFF_FILM_BF_C : OFF_FILM_BF_U,
      buildLoopedFilmTableV12(
        bfCond,
        this.bfLemb,
        this.bfPreFilms,
        this.bfCoreFilms,
        this.bfCodaFilms,
        this.cfg.bar_max_loops,
        D_BAR,
      ),
    );
    const bfSb = new Float32Array(OPUSLIN_V12_BAR_TARGET_DIM);
    cpuMatvecF32V12(this.bfSbias, bfCond, bfSb);
    this.writeActF32(styled ? OFF_SBIAS_BF_C : OFF_SBIAS_BF_U, bfSb);

    const bsCond = this.computeStyleCond(this.bsS0, this.bsS1, z40);
    this.writeActF32(
      styled ? OFF_FILM_BS_C : OFF_FILM_BS_U,
      buildLoopedFilmTableV12(
        bsCond,
        this.bsLemb,
        this.bsPreFilms,
        this.bsCoreFilms,
        this.bsCodaFilms,
        this.cfg.beat_max_loops,
        D_BEAT,
      ),
    );
    const bsSb = new Float32Array(OPUSLIN_V12_BEAT_TARGET_DIM);
    cpuMatvecF32V12(this.bsSbias, bsCond, bsSb);
    this.writeActF32(styled ? OFF_SBIAS_BS_C : OFF_SBIAS_BS_U, bsSb);

    const stCond = this.computeStyleCond(this.stS0, this.stS1, zStyle);
    this.writeActF32(
      styled ? OFF_FILM_STEM_C : OFF_FILM_STEM_U,
      buildPlainFilmTableV12(stCond, this.stFilms, D_STEM),
    );

    const geCond = this.computeStyleCond(this.geS0, this.geS1, z40);
    this.writeActF32(
      styled ? OFF_FILM_GE_C : OFF_FILM_GE_U,
      buildLoopedFilmTableV12(
        geCond,
        this.geLemb,
        this.gePreFilms,
        this.geCoreFilms,
        this.geCodaFilms,
        this.cfg.group_max_loops,
        D_GROUP,
      ),
    );
    const geSb = new Float32Array(OPUSLIN_V12_TARGET_DIM);
    cpuMatvecF32V12(this.geSbias, geCond, geSb);
    this.writeActF32(styled ? OFF_SBIAS_GE_C : OFF_SBIAS_GE_U, geSb);

    const nrCond = this.computeStyleCond(this.nrS0, this.nrS1, zStyle);
    this.writeActF32(
      styled ? OFF_FILM_NR_C : OFF_FILM_NR_U,
      buildPlainFilmTableV12(nrCond, this.nrFilms, D_NREF),
    );
    const nrSb = new Float32Array(OPUSLIN_V12_NOTE_DELTA_DIM);
    cpuMatvecF32V12(this.nrSbias, nrCond, nrSb);
    this.writeActF32(styled ? OFF_SBIAS_NR_C : OFF_SBIAS_NR_U, nrSb);

    return bfCond;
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
    if (slot >= MAX_DISPATCH_SLOTS) throw new Error('ORV12 uniform ring overflow');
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
      0,
    );
    pass.setPipeline(this.pW8);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(N / 64), Math.ceil(M / 64), 1);
  }

  private dispF32(
    pass: GPUComputePassEncoder,
    prefix: string,
    M: number,
    xOff: number,
    outOff: number,
    mode = 0,
    auxOff = 0,
    aux1 = 0,
    aux2 = 0,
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
      aux1,
      aux2,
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

  private dispFullAttn(
    pass: GPUComputePassEncoder,
    L: number,
    D: number,
    heads: number,
    qkvOff: number,
    outOff: number,
    cosOff: number,
    sinOff: number,
    ropeInAct: boolean,
    ebiasPrefix: string,
    loopIdx: number,
    graphMode: 'bar3' | 'beat4' | 'group8',
    batchSize = 1,
  ) {
    const edgeCount =
      graphMode === 'bar3'
        ? OPUSLIN_V12_NUM_BAR_EDGES
        : graphMode === 'beat4'
          ? OPUSLIN_V12_NUM_BEAT_EDGES
          : OPUSLIN_V12_NUM_GROUP_EDGES;
    const ebOff = this.u32Off(ebiasPrefix) + loopIdx * heads * edgeCount;
    const attrOff =
      graphMode === 'bar3' ? OFF_BAR_ATTR : graphMode === 'beat4' ? OFF_BEAT_ATTR : OFF_B_GRP_ATTR;
    const uOff = this.pushUniform(
      L,
      D,
      heads,
      qkvOff,
      outOff,
      cosOff,
      sinOff,
      ropeInAct ? 1 : 0,
      1,
      ebOff,
      attrOff,
      0,
    );
    const pipe =
      graphMode === 'bar3'
        ? this.pAttnBar3
        : graphMode === 'beat4'
          ? this.pAttnBeat4
          : this.pAttnGroup8;
    pass.setPipeline(pipe);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(L / 128), heads, batchSize);
  }

  private dispLocalAttn(
    pass: GPUComputePassEncoder,
    N: number,
    D: number,
    heads: number,
    qkvOff: number,
    outOff: number,
    ebiasPrefix: string,
  ) {
    const uOff = this.pushUniform(
      N,
      D,
      heads,
      qkvOff,
      outOff,
      OFF_B_NOTE_ROPE_COS,
      OFF_B_NOTE_ROPE_SIN,
      1,
      1,
      this.u32Off(ebiasPrefix),
      OFF_B_LOCAL_ATTR,
      0,
    );
    pass.setPipeline(this.pAttnLocal);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(N / 32), heads, 1);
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
    p7 = 0,
    p8 = 0,
    p9 = 0,
    p10 = 0,
    p11 = 0,
    f0 = 0,
    f1 = 0,
  ) {
    if (count <= 0) return;
    const uOff = this.pushUniform(p0, p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, f0, f1);
    pass.setPipeline(this.pUtil);
    pass.setBindGroup(0, this.bindGroup, [uOff]);
    pass.dispatchWorkgroups(Math.ceil(count / 64), 1, 1);
  }

  private encodeSwiGluFfn(
    pass: GPUComputePassEncoder,
    prefix: string,
    rows: number,
    xOff: number,
    hOff: number,
    t1Off: number,
    t2Off: number,
    outMode = 3,
    gateOff = 0,
  ) {
    const fDim = this.tensors[`${prefix}.ff12.w`].shape[0] >> 1;
    this.dispW8(pass, `${prefix}.ff12`, rows, hOff, t1Off, 0);
    this.dispUtil(pass, rows * fDim, 0, rows, fDim, t1Off, t2Off);
    this.dispW8(pass, `${prefix}.ff3`, rows, t2Off, xOff, outMode, gateOff);
  }

  private encodeSaveAnchorH0(
    pass: GPUComputePassEncoder,
    agPrefix: string,
    rows: number,
    D: number,
  ) {
    this.dispUtil(pass, rows * D, 15, rows * D, OFF_X, OFF_H0);
    this.dispLN(pass, rows, D, 0, OFF_H0, OFF_H, `${agPrefix}.n0`);
    this.dispW8(pass, `${agPrefix}.d0`, rows, OFF_H, OFF_D0, 0);
  }

  private encodeAnchorGate(
    pass: GPUComputePassEncoder,
    agPrefix: string,
    rows: number,
    D: number,
    R: number,
    loopIdx: number,
    injOff = 0,
    hasInj = false,
  ) {
    const lbOff = this.u32Off(`${agPrefix}.lb`) + loopIdx * R;
    this.dispLN(pass, rows, D, 0, OFF_X, OFF_H, `${agPrefix}.nh`);
    this.dispW8(pass, `${agPrefix}.dh`, rows, OFF_H, OFF_T1, 0);
    this.dispUtil(pass, rows * R, 13, rows, R, OFF_T1, OFF_D0, OFF_T2, lbOff, 1);
    this.dispW8(pass, `${agPrefix}.up`, rows, OFF_T2, OFF_H, 0);
    this.dispUtil(pass, rows * D, 14, rows * D, OFF_X, OFF_H0, OFF_H, injOff, hasInj ? 2 : 0);
  }

  private encodeConformerBlock(
    pass: GPUComputePassEncoder,
    prefix: string,
    L: number,
    B: number,
    D: number,
    heads: number,
    kernel: number,
    gatedLoop: boolean,
    filmOff: number,
    cosOff: number,
    sinOff: number,
    ropeInAct: boolean,
    loopIdx: number,
    graphMode: 'bar3' | 'beat4' | 'group8' | 'local2',
  ) {
    const rows = B * L;
    const outMode = gatedLoop ? 4 : 3;
    const g1Off = gatedLoop ? filmOff + 2 * D : 0;
    const f3Off = gatedLoop ? filmOff + 3 * D : filmOff + 2 * D;
    const g3Off = gatedLoop ? filmOff + 5 * D : 0;
    const g2Off = gatedLoop ? filmOff + 6 * D : 0;

    this.dispLN(pass, rows, D, 4, OFF_X, OFF_H, `${prefix}.ln1`, filmOff);
    this.dispW8(pass, `${prefix}.qkv`, rows, OFF_H, OFF_T1, 0);
    if (graphMode === 'local2') {
      this.dispLocalAttn(pass, L, D, heads, OFF_T1, OFF_T2, `${prefix}.ebias`);
    } else {
      this.dispFullAttn(
        pass,
        L,
        D,
        heads,
        OFF_T1,
        OFF_T2,
        cosOff,
        sinOff,
        ropeInAct,
        `${prefix}.ebias`,
        loopIdx,
        graphMode,
        B,
      );
    }
    this.dispW8(pass, `${prefix}.out`, rows, OFF_T2, OFF_X, outMode, g1Off);

    this.dispLN(pass, rows, D, 0, OFF_X, OFF_H, `${prefix}.ln2`);
    this.dispW8(pass, `${prefix}.pw1`, rows, OFF_H, OFF_T1, 0);
    this.dispDw(pass, `${prefix}.dw`, L, D, kernel, OFF_T1, OFF_T2, B);
    this.dispLN(pass, rows, D, 1, OFF_T2, OFF_H, `${prefix}.cln`);
    this.dispW8(pass, `${prefix}.pw2`, rows, OFF_H, OFF_X, outMode, g2Off);

    this.dispLN(pass, rows, D, 4, OFF_X, OFF_H, `${prefix}.ln3`, f3Off);
    this.encodeSwiGluFfn(pass, prefix, rows, OFF_X, OFF_H, OFF_T1, OFF_T2, outMode, g3Off);
  }

  private encodeLoopedStack(
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    spec: {
      stackPrefix: string;
      dim: number;
      heads: number;
      gateRank: number;
      filmBaseOff: number;
      nPre: number;
      nCore: number;
      nCoda: number;
      maxLoops: number;
      loops: number;
      preKernels: readonly number[];
      coreKernels: readonly number[];
      codaKernels: readonly number[];
      cosOff: number;
      sinOff: number;
      ropeInAct: boolean;
      graphMode: 'bar3' | 'beat4' | 'group8';
      loopInjOff?: number;
    },
  ) {
    const plan = buildLoopedLayerPlanV12(spec);
    const rows = B * L;
    const agPrefix = `${spec.stackPrefix}.ag`;
    for (const step of plan) {
      if (step.anchorBeforeLoop > 0) {
        this.encodeAnchorGate(
          pass,
          agPrefix,
          rows,
          spec.dim,
          spec.gateRank,
          step.anchorBeforeLoop,
          spec.loopInjOff ?? 0,
          spec.loopInjOff !== undefined,
        );
      }
      this.encodeConformerBlock(
        pass,
        step.prefix,
        L,
        B,
        spec.dim,
        spec.heads,
        step.kernel,
        step.gated,
        step.filmOff,
        spec.cosOff,
        spec.sinOff,
        spec.ropeInAct,
        step.loopIdx,
        spec.graphMode,
      );
      if (step.saveH0After) {
        this.encodeSaveAnchorH0(pass, agPrefix, rows, spec.dim);
      }
    }
  }

  private encodeFlowBlock(
    pass: GPUComputePassEncoder,
    prefix: string,
    L: number,
    B: number,
    D: number,
    heads: number,
    kernel: number,
    cBase: number,
    cosOff: number,
    sinOff: number,
    ropeInAct: boolean,
    graphMode: 'beat4' | 'group8' | 'local2',
  ) {
    const rows = B * L;
    this.dispLN(pass, rows, D, 3, OFF_X, OFF_H, null, cBase + 0);
    this.dispW8(pass, `${prefix}.qkv`, rows, OFF_H, OFF_T1, 0);
    if (graphMode === 'local2') {
      this.dispLocalAttn(pass, L, D, heads, OFF_T1, OFF_T2, `${prefix}.ebias`);
    } else {
      this.dispFullAttn(
        pass,
        L,
        D,
        heads,
        OFF_T1,
        OFF_T2,
        cosOff,
        sinOff,
        ropeInAct,
        `${prefix}.ebias`,
        0,
        graphMode,
        B,
      );
    }
    this.dispW8(pass, `${prefix}.out`, rows, OFF_T2, OFF_X, 4, cBase + 2 * D);

    this.dispLN(pass, rows, D, 3, OFF_X, OFF_H, null, cBase + 3 * D);
    this.dispW8(pass, `${prefix}.pw1`, rows, OFF_H, OFF_T1, 0);
    this.dispDw(pass, `${prefix}.dw`, L, D, kernel, OFF_T1, OFF_T2, B);
    this.dispLN(pass, rows, D, 1, OFF_T2, OFF_H, `${prefix}.cln`);
    this.dispW8(pass, `${prefix}.pw2`, rows, OFF_H, OFF_X, 4, cBase + 5 * D);

    this.dispLN(pass, rows, D, 3, OFF_X, OFF_H, null, cBase + 6 * D);
    this.encodeSwiGluFfn(pass, prefix, rows, OFF_X, OFF_H, OFF_T1, OFF_T2, 4, cBase + 8 * D);
  }

  private async submitAndReadF32(
    encode: (pass: GPUComputePassEncoder) => void,
    copies: Array<{ srcOffF32: number; lenF32: number }>,
  ): Promise<Float32Array[]> {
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

    let dstByte = 0;
    const slices: Array<{ byteOff: number; lenF32: number }> = [];
    for (const c of copies) {
      const byteLen = c.lenF32 * 4;
      if (byteLen > 0) {
        cmd.copyBufferToBuffer(this.actBuf, c.srcOffF32 * 4, this.readBuf, dstByte, byteLen);
      }
      slices.push({ byteOff: dstByte, lenF32: c.lenF32 });
      dstByte = (dstByte + byteLen + 15) & ~15;
    }
    if (dstByte > this.readBytes) {
      throw new Error(`ORV12 readBuf overflow: ${dstByte} > ${this.readBytes}`);
    }
    this.device.queue.submit([cmd.finish()]);
    if (dstByte === 0) {
      await this.device.queue.onSubmittedWorkDone();
      return [];
    }
    await this.readBuf.mapAsync(GPUMapMode.READ, 0, dstByte);
    const mapped = this.readBuf.getMappedRange(0, dstByte);
    const out = slices.map((s) =>
      s.lenF32 > 0
        ? new Float32Array(mapped.slice(s.byteOff, s.byteOff + s.lenF32 * 4))
        : new Float32Array(0),
    );
    this.readBuf.unmap();
    return out;
  }

  private async submitOnly(encode: (pass: GPUComputePassEncoder) => void) {
    await this.submitAndReadF32(encode, []);
  }

  // ── 1A: BarFormEncoder (M <= 1024, d=192, bar3) ─────────────────────────────

  private encodeBarFormPass(
    pass: GPUComputePassEncoder,
    M: number,
    filmOff: number,
    sbiasOff: number,
    outBarCtxOff: number,
    outBarPlanOff: number,
  ) {
    const cosOff = this.u32Off('rope.bar_cos');
    const sinOff = this.u32Off('rope.bar_sin');
    this.dispW8(pass, 'bf.in0', M, OFF_BAR_IN, OFF_H, 0);
    this.dispLN(pass, M, D_BAR, 1, OFF_H, OFF_T1, 'bf.in_ln');
    this.dispW8(pass, 'bf.in1', M, OFF_T1, OFF_X, 0);

    this.encodeLoopedStack(pass, M, 1, {
      stackPrefix: 'bf',
      dim: D_BAR,
      heads: this.cfg.bar_heads,
      gateRank: this.cfg.bar_gate_rank,
      filmBaseOff: filmOff,
      nPre: this.cfg.bar_pre_layers,
      nCore: this.cfg.bar_core_layers,
      nCoda: this.cfg.bar_coda_layers,
      maxLoops: this.cfg.bar_max_loops,
      loops: this.cfg.bar_default_loops,
      preKernels: this.cfg.bar_pre_kernels,
      coreKernels: this.cfg.bar_core_kernels,
      codaKernels: this.cfg.bar_coda_kernels,
      cosOff,
      sinOff,
      ropeInAct: false,
      graphMode: 'bar3',
    });

    this.dispLN(pass, M, D_BAR, 0, OFF_X, outBarCtxOff, 'bf.fln');
    this.dispW8(pass, 'bf.h0', M, outBarCtxOff, OFF_T1, 1);
    this.dispF32(pass, 'bf.h1', M, OFF_T1, outBarPlanOff, 1, sbiasOff);
    this.dispUtil(pass, D_BAR, 2, M, D_BAR, outBarCtxOff, OFF_BAR_POOL);
  }

  // ── 1B: BeatGridSpineEncoder (T <= 1536, d=192, beat4) ──────────────────────

  private encodeBeatSpinePass(
    pass: GPUComputePassEncoder,
    M: number,
    T: number,
    barCtxOff: number,
    barPlanOff: number,
    filmOff: number,
    sbiasOff: number,
    outBeatCtxOff: number,
    outBeatPriorOff: number,
  ) {
    const cosOff = this.u32Off('rope.beat_cos');
    const sinOff = this.u32Off('rope.beat_sin');
    this.dispUtil(
      pass,
      T * OPUSLIN_V12_BEAT_BAR_COND_DIM,
      1,
      T,
      M,
      barCtxOff,
      barPlanOff,
      OFF_BEAT_BAR_IDX,
      OFF_BAR_FO,
      OFF_A_BB_COND,
    );
    this.dispW8(pass, 'bs.bproj', T, OFF_BEAT_IN, OFF_H, 0);
    this.dispW8(pass, 'bs.mproj', T, OFF_A_BB_COND, OFF_H, 3);
    this.dispLN(pass, T, D_BEAT, 1, OFF_H, OFF_T1, 'bs.in_ln');
    this.dispW8(pass, 'bs.infc', T, OFF_T1, OFF_X, 0);

    this.encodeLoopedStack(pass, T, 1, {
      stackPrefix: 'bs',
      dim: D_BEAT,
      heads: this.cfg.beat_heads,
      gateRank: this.cfg.beat_gate_rank,
      filmBaseOff: filmOff,
      nPre: this.cfg.beat_pre_layers,
      nCore: this.cfg.beat_core_layers,
      nCoda: this.cfg.beat_coda_layers,
      maxLoops: this.cfg.beat_max_loops,
      loops: this.cfg.beat_default_loops,
      preKernels: this.cfg.beat_pre_kernels,
      coreKernels: this.cfg.beat_core_kernels,
      codaKernels: this.cfg.beat_coda_kernels,
      cosOff,
      sinOff,
      ropeInAct: false,
      graphMode: 'beat4',
    });

    this.dispLN(pass, T, D_BEAT, 0, OFF_X, outBeatCtxOff, 'bs.fln');
    this.dispW8(pass, 'bs.h0', T, outBeatCtxOff, OFF_T1, 1);
    this.dispF32(pass, 'bs.h1', T, OFF_T1, outBeatPriorOff, 2, sbiasOff);
  }

  // ── 1C: BeatFlowHeadV12 step (chunked B_chunk * T <= 3072, d=192, beat4) ───

  private encodeBeatFlowStepPass(
    pass: GPUComputePassEncoder,
    T: number,
    B: number,
    xtOff: number,
    bfCtxOff: number,
    condOff: number,
    vOutOff: number,
  ) {
    const rows = B * T;
    const cosOff = this.u32Off('rope.beat_cos');
    const sinOff = this.u32Off('rope.beat_sin');
    this.dispF32(pass, 'bflow.xproj', rows, xtOff, OFF_X, 3, bfCtxOff, T);
    for (let i = 0; i < this.cfg.beat_flow_layers; i++) {
      this.encodeFlowBlock(
        pass,
        `bflow.b${i}`,
        T,
        B,
        D_BFLOW,
        this.cfg.beat_flow_heads,
        this.cfg.beat_flow_kernels[i],
        condOff + i * 9 * D_BFLOW,
        cosOff,
        sinOff,
        false,
        'beat4',
      );
    }
    const fAdaOff = condOff + this.cfg.beat_flow_layers * 9 * D_BFLOW;
    this.dispLN(pass, rows, D_BFLOW, 3, OFF_X, OFF_H0, null, fAdaOff);
    this.dispF32(pass, 'bflow.out', rows, OFF_H0, vOutOff, 0);
  }

  // ── 1D: BeatCriticV12 (chunked B_chunk * T <= 3072, d=128, beat4) ──────────

  private encodeBeatCriticPass(
    pass: GPUComputePassEncoder,
    T: number,
    B: number,
    candPlanOff: number,
    scoreSlot: number,
  ) {
    const rows = B * T;
    const cosOff = this.u32Off('rope.beat_cos');
    const sinOff = this.u32Off('rope.beat_sin');

    this.dispUtil(
      pass,
      rows * OPUSLIN_V12_BEAT_CRITIC_IN_DIM,
      9,
      T,
      OFF_BEAT_IN,
      candPlanOff,
      OFF_A_BC_IN,
      OFF_BEAT_FO,
      B,
    );
    this.dispW8(pass, 'bc.in0', rows, OFF_A_BC_IN, OFF_H, 0);
    this.dispLN(pass, rows, D_BCRIT, 1, OFF_H, OFF_T1, 'bc.in_ln');
    this.dispW8(pass, 'bc.in1', rows, OFF_T1, OFF_X, 0);

    this.encodeLoopedStack(pass, T, B, {
      stackPrefix: 'bc',
      dim: D_BCRIT,
      heads: this.cfg.beat_critic_heads,
      gateRank: this.cfg.beat_critic_gate_rank,
      filmBaseOff: OFF_FILM_BC,
      nPre: this.cfg.beat_critic_pre_layers,
      nCore: this.cfg.beat_critic_core_layers,
      nCoda: this.cfg.beat_critic_coda_layers,
      maxLoops: this.cfg.beat_critic_max_loops,
      loops: this.cfg.beat_critic_default_loops,
      preKernels: this.cfg.beat_critic_pre_kernels,
      coreKernels: this.cfg.beat_critic_core_kernels,
      codaKernels: this.cfg.beat_critic_coda_kernels,
      cosOff,
      sinOff,
      ropeInAct: false,
      graphMode: 'beat4',
    });

    this.dispLN(pass, rows, D_BCRIT, 0, OFF_X, OFF_H, 'bc.fln');
    this.dispW8(pass, 'bc.bh0', rows, OFF_H, OFF_T1, 1);
    this.dispF32(pass, 'bc.bh1', rows, OFF_T1, OFF_A_BC_TOK, 0);
    this.dispF32(pass, 'bc.pattn', rows, OFF_H, OFF_A_BC_PATTN, 0);
    this.dispUtil(pass, B, 10, T, OFF_A_BC_TOK, OFF_A_BC_PATTN, OFF_A_BC_TOUCH, OFF_A_BC_PSTATS, B);
    this.dispUtil(
      pass,
      B * D_BCRIT,
      11,
      T,
      OFF_H,
      OFF_A_BC_PATTN,
      OFF_A_BC_PSTATS,
      OFF_A_BC_POOL,
      B,
      D_BCRIT,
    );
    this.dispF32(pass, 'bc.ah0', B, OFF_A_BC_POOL, OFF_A_BC_SH0, 5);
    this.dispF32(pass, 'bc.ah1', B, OFF_A_BC_SH0, OFF_A_BC_STRUCT, 0);
    // BeatCriticV12 blend: 0.40 * bt_score + 0.60 * arc_score!
    this.dispUtil(
      pass,
      B,
      12,
      OFF_A_BC_TOUCH,
      OFF_A_BC_STRUCT,
      OFF_A_BC_SCORES,
      scoreSlot,
      B,
      0,
      0,
      0,
      0,
      0,
      0,
      0.4,
      0.6,
    );
  }

  // ── 3A: IntraChordStem (N <= 3072, d=192, Local-±16 + O(N) pool -> 384) ─────

  private encodeChordStemPass(
    pass: GPUComputePassEncoder,
    N: number,
    G: number,
    filmOff: number,
    outHStemOff: number,
    outHGrpInOff: number,
  ) {
    this.dispW8(pass, 'stem.in0', N, OFF_B_NOTE_IN, OFF_H, 0);
    this.dispLN(pass, N, D_STEM, 1, OFF_H, OFF_T1, 'stem.in_ln');
    this.dispW8(pass, 'stem.in1', N, OFF_T1, OFF_X, 0);
    this.encodeConformerBlock(
      pass,
      'stem.b0',
      N,
      1,
      D_STEM,
      this.cfg.stem_heads,
      this.cfg.stem_kernel,
      false,
      filmOff,
      OFF_B_NOTE_ROPE_COS,
      OFF_B_NOTE_ROPE_SIN,
      true,
      0,
      'local2',
    );
    this.dispLN(pass, N, D_STEM, 0, OFF_X, outHStemOff, 'stem.ln');
    this.dispF32(pass, 'stem.pattn', N, outHStemOff, OFF_H, 0);
    this.dispUtil(
      pass,
      G * D_STEM,
      5,
      G,
      outHStemOff,
      OFF_H,
      OFF_B_GRP_SPAN_START,
      OFF_B_GRP_SPAN_LEN,
      OFF_T1,
    );
    this.dispW8(pass, 'stem.pproj', G, OFF_T1, OFF_X, 0);
    this.dispLN(pass, G, D_GROUP, 0, OFF_X, outHGrpInOff, 'stem.pln');
  }

  // ── 3B: GroupHuginn (G <= 1024, d=384, 1+4xK+1, group8) ────────────────────

  private encodeGroupEncoderPass(
    pass: GPUComputePassEncoder,
    G: number,
    T: number,
    encLoops: number,
    beatCtxOff: number,
    hGrpInOff: number,
    filmOff: number,
    sbiasOff: number,
    outHGrpOff: number,
    outMuGrpOff: number,
  ) {
    this.dispUtil(
      pass,
      G * OPUSLIN_V12_GROUP_BEAT_COND_DIM,
      3,
      G,
      T,
      beatCtxOff,
      OFF_BEAT_PLAN,
      OFF_B_GRP_BEAT_IDX,
      OFF_B_GRP_QUARTER,
      OFF_BEAT_QUARTER,
      OFF_B1_GB_COND,
    );
    this.dispUtil(
      pass,
      G * 12,
      4,
      G,
      T,
      OFF_BEAT_PLAN,
      OFF_B_GRP_BEAT_IDX,
      OFF_B_GRP_QUARTER,
      OFF_BEAT_QUARTER,
      OFF_B1_ANCHOR12,
    );

    this.dispW8(pass, 'ge.bin', G, OFF_B1_GB_COND, OFF_X, 0);
    this.dispUtil(pass, G * D_GROUP, 15, G * D_GROUP, OFF_X, OFF_X, 1, hGrpInOff);
    this.dispW8(pass, 'ge.bloop', G, OFF_B1_GB_COND, OFF_B1_GE_LOOP_INJ, 0);
    this.dispW8(pass, 'ge.bout', G, OFF_B1_GB_COND, OFF_B1_GE_OUT_INJ, 0);

    const kSteps = clamp(Math.round(encLoops), 1, this.cfg.group_max_loops);
    this.encodeLoopedStack(pass, G, 1, {
      stackPrefix: 'ge',
      dim: D_GROUP,
      heads: this.cfg.group_heads,
      gateRank: this.cfg.group_gate_rank,
      filmBaseOff: filmOff,
      nPre: this.cfg.group_pre_layers,
      nCore: this.cfg.group_core_layers,
      nCoda: this.cfg.group_coda_layers,
      maxLoops: this.cfg.group_max_loops,
      loops: kSteps,
      preKernels: this.cfg.group_pre_kernels,
      coreKernels: this.cfg.group_core_kernels,
      codaKernels: this.cfg.group_coda_kernels,
      cosOff: OFF_B_GRP_ROPE_COS,
      sinOff: OFF_B_GRP_ROPE_SIN,
      ropeInAct: true,
      graphMode: 'group8',
      loopInjOff: OFF_B1_GE_LOOP_INJ,
    });

    this.dispUtil(pass, G * D_GROUP, 15, G * D_GROUP, OFF_X, OFF_X, 1, OFF_B1_GE_OUT_INJ);
    this.dispLN(pass, G, D_GROUP, 0, OFF_X, outHGrpOff, 'ge.fln');
    this.dispW8(pass, 'ge.p0', G, outHGrpOff, OFF_T1, 1);
    this.dispF32(
      pass,
      'ge.p1',
      G,
      OFF_T1,
      outMuGrpOff,
      7,
      sbiasOff,
      OFF_B1_ANCHOR12,
      this.u32Off('ge.anc_scale'),
    );
  }

  // ── 4A: GroupFlowHeadV12 step (G <= 1024, d=384, 4L, StepGate, group8) ─────

  private encodeGroupFlowStepPass(
    pass: GPUComputePassEncoder,
    G: number,
    gfCtxOff: number,
    condOff: number,
    hPrevOff: number,
    hasPrev: boolean,
    vOutOff: number,
  ) {
    this.dispF32(pass, 'gf.xproj', G, OFF_B2_GF_XT, OFF_X, 3, gfCtxOff, G);
    if (hasPrev) {
      const R = this.cfg.group_flow_gate_rank;
      this.dispLN(pass, G, D_GROUP, 0, OFF_X, OFF_H, 'gf.sg.nc');
      this.dispW8(pass, 'gf.sg.dc', G, OFF_H, OFF_T1, 0);
      this.dispLN(pass, G, D_GROUP, 0, hPrevOff, OFF_H, 'gf.sg.np');
      this.dispW8(pass, 'gf.sg.dp', G, OFF_H, OFF_T2, 0);
      this.dispUtil(pass, G * R, 13, G, R, OFF_T1, OFF_T2, OFF_T1, 0, 0);
      this.dispW8(pass, 'gf.sg.up', G, OFF_T1, OFF_H, 0);
      this.dispUtil(pass, G * D_GROUP, 14, G * D_GROUP, OFF_X, hPrevOff, OFF_H, 0, 1);
    }
    for (let i = 0; i < this.cfg.group_flow_layers; i++) {
      this.encodeFlowBlock(
        pass,
        `gf.b${i}`,
        G,
        1,
        D_GROUP,
        this.cfg.group_flow_heads,
        this.cfg.group_flow_kernels[i],
        condOff + i * 9 * D_GROUP,
        OFF_B_GRP_ROPE_COS,
        OFF_B_GRP_ROPE_SIN,
        true,
        'group8',
      );
    }
    const fAdaOff = condOff + this.cfg.group_flow_layers * 9 * D_GROUP;
    this.dispLN(pass, G, D_GROUP, 3, OFF_X, hPrevOff, null, fAdaOff);
    this.dispF32(pass, 'gf.out', G, hPrevOff, vOutOff, 0);
  }

  // ── 3C: NoteVoicingRefiner (N <= 3072, d=192, 2L Local-±16) ────────────────

  private encodeNoteRefinerPass(
    pass: GPUComputePassEncoder,
    N: number,
    G: number,
    hStemOff: number,
    hGrpOff: number,
    filmOff: number,
    sbiasOff: number,
    outHNoteOff: number,
    outMuD5Off: number,
    outNfCtxOff: number | null,
  ) {
    this.dispW8(pass, 'nr.uproj', G, hGrpOff, OFF_T1, 0);
    this.dispF32(pass, 'nr.yproj', G, OFF_B_Y_GRP, OFF_T1, 6);
    this.dispUtil(pass, N * D_NREF, 6, N, G, hStemOff, OFF_T1, OFF_B_NOTE_GIDX, OFF_H);
    this.dispLN(pass, N, D_NREF, 1, OFF_H, OFF_X, 'nr.in_ln');

    for (let i = 0; i < this.cfg.note_refiner_layers; i++) {
      this.encodeConformerBlock(
        pass,
        `nr.b${i}`,
        N,
        1,
        D_NREF,
        this.cfg.note_refiner_heads,
        this.cfg.note_refiner_kernels[i],
        false,
        filmOff + i * 4 * D_NREF,
        OFF_B_NOTE_ROPE_COS,
        OFF_B_NOTE_ROPE_SIN,
        true,
        0,
        'local2',
      );
    }
    this.dispLN(pass, N, D_NREF, 0, OFF_X, outHNoteOff, 'nr.fln');
    this.dispW8(pass, 'nr.p0', N, outHNoteOff, OFF_T1, 1);
    this.dispF32(pass, 'nr.p1', N, OFF_T1, outMuD5Off, 4, sbiasOff);
    if (outNfCtxOff !== null) {
      this.dispW8(pass, 'nf.cproj', N, outHNoteOff, outNfCtxOff, 0);
    }
  }

  // ── 4B: NoteDeltaFlowHeadV12 step (N <= 3072, d=192, 2L Local-±16) ──────────

  private encodeNoteFlowStepPass(
    pass: GPUComputePassEncoder,
    N: number,
    nfCtxOff: number,
    condOff: number,
    vOutOff: number,
  ) {
    this.dispF32(pass, 'nf.xproj', N, OFF_B3_NF_XT, OFF_X, 3, nfCtxOff, N);
    for (let i = 0; i < this.cfg.note_flow_layers; i++) {
      this.encodeFlowBlock(
        pass,
        `nf.b${i}`,
        N,
        1,
        D_NFLOW,
        this.cfg.note_flow_heads,
        this.cfg.note_flow_kernels[i],
        condOff + i * 9 * D_NFLOW,
        OFF_B_NOTE_ROPE_COS,
        OFF_B_NOTE_ROPE_SIN,
        true,
        'local2',
      );
    }
    const fAdaOff = condOff + this.cfg.note_flow_layers * 9 * D_NFLOW;
    this.dispLN(pass, N, D_NFLOW, 3, OFF_X, OFF_H0, null, fAdaOff);
    this.dispF32(pass, 'nf.out', N, OFF_H0, vOutOff, 0);
  }

  // ── High-Level GPU Stage Orchestrators (Shared by runRawParity & predict) ──

  private async runTempoCalibratorGpu(
    barFeatures112: Float32Array,
    scoreFeatures176: Float32Array,
    barFirstOcc: ArrayLike<number>,
    barSectionId: ArrayLike<number>,
    M: number,
    N: number,
  ): Promise<{ muLog2: number; sigmaOct: number; predBpm: number }> {
    const bfBlind = barFeatures112.slice(0, M * OPUSLIN_V12_BAR_FEATURE_DIM);
    const blindCols = this.cfg.tempo_cal_blind_bar_cols ?? [18, 20];
    for (let m = 0; m < M; m++) {
      for (const c of blindCols) bfBlind[m * OPUSLIN_V12_BAR_FEATURE_DIM + c] = 0.0;
    }
    const barAttr = packBarGraphAttrV12(barFirstOcc, barSectionId, bfBlind, M);
    this.writeActF32(OFF_BAR_IN, bfBlind);
    this.writeActIntAsF32(OFF_BAR_FO, barFirstOcc, M);
    this.writeActU32(OFF_BAR_ATTR, barAttr);

    const [barCtxBlind] = await this.submitAndReadF32(
      (pass) =>
        this.encodeBarFormPass(
          pass,
          M,
          OFF_FILM_BF_U,
          OFF_SBIAS_BF_U,
          OFF_BAR_CTX_U,
          OFF_BAR_PLAN_U,
        ),
      [{ srcOffF32: OFF_BAR_CTX_U, lenF32: M * D_BAR }],
    );
    const sum64 = extractTempoSummary64V12(scoreFeatures176, bfBlind, N, M);
    return this.tempoCalibrator.forward(barCtxBlind, sum64, M);
  }

  private async runBarFormAndRouterGpu(
    barFeatures112: Float32Array,
    barFirstOcc: ArrayLike<number>,
    barSectionId: ArrayLike<number>,
    M: number,
    styleId: number,
    arcModeIdx: number,
    zStyleOverride?: Float32Array,
    zArcOverride?: Float32Array,
    cachedUncond?: {
      barCtxUncond: Float32Array;
      uncondTempoBias: number;
      routerOut: ReturnType<StylePriorRouterCpuV12['forward']>;
    } | null,
  ) {
    const bfSlice = barFeatures112.subarray(0, M * OPUSLIN_V12_BAR_FEATURE_DIM);
    const barAttr = packBarGraphAttrV12(barFirstOcc, barSectionId, bfSlice, M);
    this.writeActF32(OFF_BAR_IN, bfSlice);
    this.writeActIntAsF32(OFF_BAR_FO, barFirstOcc, M);
    this.writeActU32(OFF_BAR_ATTR, barAttr);

    let barCtxU: Float32Array;
    let uncondTempoBias: number;
    let routerOut: ReturnType<StylePriorRouterCpuV12['forward']>;
    if (cachedUncond) {
      barCtxU = cachedUncond.barCtxUncond;
      uncondTempoBias = cachedUncond.uncondTempoBias;
      routerOut = cachedUncond.routerOut;
      // Ensure OFF_BAR_CTX_U + OFF_BAR_PLAN_U are populated on GPU if needed by uncond BeatSpine
      await this.submitOnly((pass) =>
        this.encodeBarFormPass(
          pass,
          M,
          OFF_FILM_BF_U,
          OFF_SBIAS_BF_U,
          OFF_BAR_CTX_U,
          OFF_BAR_PLAN_U,
        ),
      );
    } else {
      const [ctxU, poolU] = await this.submitAndReadF32(
        (pass) =>
          this.encodeBarFormPass(
            pass,
            M,
            OFF_FILM_BF_U,
            OFF_SBIAS_BF_U,
            OFF_BAR_CTX_U,
            OFF_BAR_PLAN_U,
          ),
        [
          { srcOffF32: OFF_BAR_CTX_U, lenF32: M * D_BAR },
          { srcOffF32: OFF_BAR_POOL, lenF32: D_BAR },
        ],
      );
      barCtxU = ctxU;
      uncondTempoBias = this.computeTempoBiasCpu(poolU, this.bfCondZero);
      routerOut = this.styleRouter.forward(barCtxU, bfSlice, M);
    }

    const zCanon = routerOut.zCanon;
    const zEff = this.styleRouter.resolveStyle(styleId, zCanon, zStyleOverride);
    const zArc = this.styleRouter.resolveArc(routerOut, arcModeIdx, zArcOverride);
    const bfCondC = this.uploadStyleTables(zEff, zArc, true);

    const [barPlanC, poolC] = await this.submitAndReadF32(
      (pass) =>
        this.encodeBarFormPass(
          pass,
          M,
          OFF_FILM_BF_C,
          OFF_SBIAS_BF_C,
          OFF_BAR_CTX_C,
          OFF_BAR_PLAN_C,
        ),
      [
        { srcOffF32: OFF_BAR_PLAN_C, lenF32: M * OPUSLIN_V12_BAR_TARGET_DIM },
        { srcOffF32: OFF_BAR_POOL, lenF32: D_BAR },
      ],
    );
    const styledTempoBias = this.computeTempoBiasCpu(poolC, bfCondC);
    return {
      barCtxUncond: barCtxU,
      uncondTempoBias,
      routerOut,
      barPlanC,
      zCanon,
      zEff,
      zArc,
      globalTempoBias: styledTempoBias - uncondTempoBias,
    };
  }

  private async runBeatSpineAndBoGpu(params: {
    M: number;
    T: number;
    barFeatures112: Float32Array;
    beatFeatures64: Float32Array;
    beatBarIdx: ArrayLike<number>;
    beatPhraseId: ArrayLike<number>;
    beatFirstOcc: ArrayLike<number>;
    beatQuarter: Float32Array;
    zEff: Float32Array;
    zArc: Float32Array;
    cfgScale: number;
    distilled: boolean;
    beatTs: readonly number[];
    nCandidates: number;
    x0BeatBo: Float32Array;
    readBackFullBeatTensors?: boolean;
  }) {
    const {
      M,
      T,
      barFeatures112,
      beatFeatures64,
      beatBarIdx,
      beatPhraseId,
      beatFirstOcc,
      beatQuarter,
      zEff,
      zArc,
      cfgScale,
      distilled,
      beatTs,
      nCandidates,
      x0BeatBo,
      readBackFullBeatTensors = false,
    } = params;

    const beatAttr = packBeatGraphAttrV12(
      beatBarIdx,
      beatPhraseId,
      beatFirstOcc,
      beatFeatures64,
      T,
    );
    this.writeActF32(OFF_BEAT_IN, beatFeatures64.subarray(0, T * OPUSLIN_V12_BEAT_FEATURE_DIM));
    this.writeActIntAsF32(OFF_BEAT_BAR_IDX, beatBarIdx, T);
    this.writeActIntAsF32(OFF_BEAT_FO, beatFirstOcc, T);
    this.writeActF32(OFF_BEAT_QUARTER, beatQuarter.subarray(0, T));
    this.writeActU32(OFF_BEAT_ATTR, beatAttr);

    let sumAbsZ = 0;
    for (let i = 0; i < 32; i++) sumAbsZ += Math.abs(zEff[i]);
    const useCfg = Math.abs(cfgScale - 1.0) > 1e-4 && sumAbsZ > 1e-4;
    const priorCfg = Math.min(1.0 + 0.55 * (cfgScale - 1.0), 1.45);

    const z40C = new Float32Array(40);
    z40C.set(zEff, 0);
    z40C.set(zArc, 32);
    const z40U = new Float32Array(40);

    // Precompute & upload BeatFlow AdaLN tables for each step
    const nSteps = beatTs.length - 1;
    for (let s = 0; s < nSteps; s++) {
      const tCur = beatTs[s];
      const dt = beatTs[s + 1] - tCur;
      const condC = computeFlowCondTableCpu(
        this.bflCond,
        D_BFLOW,
        tCur,
        distilled ? dt : 0.0,
        z40C,
        distilled ? cfgScale : 1.0,
        this.bflowCondScratch,
      );
      this.writeActF32(OFF_BFLOW_COND + s * BFLOW_COND_STRIDE, condC);
      if (useCfg && !distilled) {
        const condU = computeFlowCondTableCpu(
          this.bflCond,
          D_BFLOW,
          tCur,
          0.0,
          z40U,
          1.0,
          this.bflowCondScratch,
        );
        this.writeActF32(OFF_BFLOW_COND + (nSteps + s) * BFLOW_COND_STRIDE, condU);
      }
    }

    const K = clamp(Math.round(nCandidates), 1, MAX_BEAT_BO);
    this.writeActF32(OFF_A_BF_XT, x0BeatBo.subarray(0, K * T * 12));

    // Encode 1B BeatSpine (cond + optional uncond) + bflow.cproj + prior CFG combine
    await this.submitOnly((pass) => {
      this.encodeBeatSpinePass(
        pass,
        M,
        T,
        OFF_BAR_CTX_C,
        OFF_BAR_PLAN_C,
        OFF_FILM_BS_C,
        OFF_SBIAS_BS_C,
        OFF_BEAT_CTX_C,
        OFF_BEAT_PRIOR_C,
      );
      this.dispW8(pass, 'bflow.cproj', T, OFF_BEAT_CTX_C, OFF_A_BF_CTX_C, 0);
      if (useCfg) {
        this.encodeBeatSpinePass(
          pass,
          M,
          T,
          OFF_BAR_CTX_U,
          OFF_BAR_PLAN_U,
          OFF_FILM_BS_U,
          OFF_SBIAS_BS_U,
          OFF_BEAT_CTX_U,
          OFF_BEAT_PRIOR_U,
        );
        this.dispUtil(
          pass,
          T * 12,
          16,
          T * 12,
          OFF_BEAT_PRIOR_C,
          OFF_BEAT_PRIOR_U,
          OFF_A_BF_MU,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          priorCfg,
        );
        if (!distilled) {
          this.dispW8(pass, 'bflow.cproj', T, OFF_BEAT_CTX_U, OFF_A_BF_CTX_U, 0);
        }
      } else {
        this.dispUtil(pass, T * D_BEAT, 15, T * D_BEAT, OFF_BEAT_CTX_C, OFF_BEAT_CTX_U);
        this.dispUtil(pass, T * 12, 15, T * 12, OFF_BEAT_PRIOR_C, OFF_A_BF_MU);
      }
    });

    // Dynamic chunked 1C BeatFlow BoK + 1D BeatCriticV12 (`B_chunk * T <= 3072`)
    const bChunkMax = Math.min(K, Math.max(1, Math.floor(MAX_SCRATCH_ROWS / Math.max(1, T))));
    for (let c0 = 0; c0 < K; c0 += bChunkMax) {
      const B = Math.min(bChunkMax, K - c0);
      const xtChunkOff = OFF_A_BF_XT + c0 * T * 12;
      const planChunkOff = OFF_A_BF_CAND_PLAN + c0 * T * 12;
      await this.submitOnly((pass) => {
        for (let s = 0; s < nSteps; s++) {
          const dt = beatTs[s + 1] - beatTs[s];
          const condCOff = OFF_BFLOW_COND + s * BFLOW_COND_STRIDE;
          this.encodeBeatFlowStepPass(pass, T, B, xtChunkOff, OFF_A_BF_CTX_C, condCOff, OFF_V);
          if (useCfg && !distilled) {
            const condUOff = OFF_BFLOW_COND + (nSteps + s) * BFLOW_COND_STRIDE;
            this.encodeBeatFlowStepPass(pass, T, B, xtChunkOff, OFF_A_BF_CTX_U, condUOff, OFF_VU);
            this.dispUtil(
              pass,
              B * T * 12,
              7,
              B * T * 12,
              xtChunkOff,
              OFF_V,
              OFF_VU,
              0,
              0,
              0,
              0,
              1,
              0,
              0,
              dt,
              cfgScale,
            );
          } else {
            this.dispUtil(
              pass,
              B * T * 12,
              7,
              B * T * 12,
              xtChunkOff,
              OFF_V,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              dt,
              1.0,
            );
          }
        }
        this.dispUtil(
          pass,
          B * T * 12,
          8,
          T,
          B,
          OFF_A_BF_MU,
          xtChunkOff,
          planChunkOff,
          OFF_RES_SCALES,
        );
        if (K > 1 && this.useLegacyNeuralCritic) {
          this.encodeBeatCriticPass(pass, T, B, planChunkOff, c0);
        }
      });
    }

    let bestIdx = 0;
    let criticScores: Float32Array = new Float32Array(K);
    let hlBestPlan: Float32Array | null = null;
    if (K > 1) {
      if (this.useLegacyNeuralCritic) {
        const [scores] = await this.submitAndReadF32(() => {}, [
          { srcOffF32: OFF_A_BC_SCORES, lenF32: K },
        ]);
        criticScores = scores;
        let bestVal = -Infinity;
        for (let c = 0; c < K; c++) {
          if (criticScores[c] > bestVal) {
            bestVal = criticScores[c];
            bestIdx = c;
          }
        }
      } else {
        // Pure-TS CPU Programmatic Musical Critic (`hlCritic.ts`, <0.9 ms/piece, 0 BeatCritic GPU passes!)
        const [candPlans] = await this.submitAndReadF32(() => {}, [
          { srcOffF32: OFF_A_BF_CAND_PLAN, lenF32: K * T * 12 },
        ]);
        const bfBarSlice = barFeatures112.subarray(0, M * OPUSLIN_V12_BAR_FEATURE_DIM);
        const hlRes = scoreCandidatesHlCritic(candPlans, beatFeatures64, beatBarIdx, bfBarSlice, {
          numCandidates: K,
          numBeats: T,
        });
        criticScores = hlRes.scores;
        bestIdx = hlRes.bestIdx >= 0 ? hlRes.bestIdx : 0;
        hlBestPlan = candPlans.subarray(bestIdx * T * 12, (bestIdx + 1) * T * 12).slice();
      }
    }

    const bestPlanOff = OFF_A_BF_CAND_PLAN + bestIdx * T * 12;
    const copies: Array<{ srcOffF32: number; lenF32: number }> = [];
    if (!hlBestPlan) copies.push({ srcOffF32: OFF_BEAT_PLAN, lenF32: T * 12 });
    if (readBackFullBeatTensors) {
      copies.push({ srcOffF32: OFF_BEAT_CTX_C, lenF32: T * D_BEAT });
      copies.push({ srcOffF32: OFF_BEAT_CTX_U, lenF32: T * D_BEAT });
    }
    const readOut = await this.submitAndReadF32(
      (pass) => this.dispUtil(pass, T * 12, 15, T * 12, bestPlanOff, OFF_BEAT_PLAN),
      copies,
    );
    const beatPlan = hlBestPlan ?? readOut[0];
    const ctxIdx = hlBestPlan ? 0 : 1;
    return {
      beatPlan,
      beatCtxC: readBackFullBeatTensors ? readOut[ctxIdx] : null,
      beatCtxU: readBackFullBeatTensors ? readOut[ctxIdx + 1] : null,
      criticScores,
      bestIdx,
      useCfg,
    };
  }

  private async runWindowGpu(params: {
    features176: Float32Array;
    scoreQuarter: Float32Array;
    noteGroupIdx: ArrayLike<number>;
    groupBeatIdx: ArrayLike<number>;
    groupBarIdx: ArrayLike<number>;
    groupPhraseId: ArrayLike<number>;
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
    mgPairs?: Array<[number, number]>; // [locN, locG] pairs to gather
    readBackYGroup?: boolean;
  }) {
    const {
      features176,
      scoreQuarter,
      noteGroupIdx,
      groupBeatIdx,
      groupBarIdx,
      groupPhraseId,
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
      mgPairs = [],
      readBackYGroup = true,
    } = params;

    // 1. Compute group metadata, RoPE, graph attrs, and contiguous span boundaries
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

    // Derive contiguous chord spans [start, len] per group g for O(N) 3A pool
    const spanStart = new Float32Array(G);
    const spanLen = new Float32Array(G);
    let iCur = 0;
    for (let g = 0; g < G; g++) {
      spanStart[g] = iCur;
      let cnt = 0;
      while (iCur < N && Number(noteGroupIdx[iCur]) === g) {
        iCur++;
        cnt++;
      }
      spanLen[g] = cnt;
    }

    // Upload Phase B inputs
    this.writeActF32(OFF_B_NOTE_IN, features176.subarray(0, N * OPUSLIN_V12_FEATURE_DIM));
    this.writeActIntAsF32(OFF_B_NOTE_GIDX, noteGroupIdx, N);
    this.writeActF32(OFF_B_NOTE_ROPE_COS, nCos);
    this.writeActF32(OFF_B_NOTE_ROPE_SIN, nSin);
    this.writeActU32(OFF_B_LOCAL_ATTR, localAttr);
    this.writeActIntAsF32(OFF_B_GRP_BEAT_IDX, groupBeatIdx, G);
    this.writeActF32(OFF_B_GRP_QUARTER, groupQuarter);
    this.writeActF32(OFF_B_GRP_ROPE_COS, gCos);
    this.writeActF32(OFF_B_GRP_ROPE_SIN, gSin);
    this.writeActU32(OFF_B_GRP_ATTR, gAttr);
    this.writeActF32(OFF_B_GRP_SPAN_START, spanStart);
    this.writeActF32(OFF_B_GRP_SPAN_LEN, spanLen);

    let sumAbsZ = 0;
    for (let i = 0; i < 32; i++) sumAbsZ += Math.abs(zEff[i]);
    const useCfg = Math.abs(cfgScale - 1.0) > 1e-4 && sumAbsZ > 1e-4;
    const priorCfg = Math.min(1.0 + 0.55 * (cfgScale - 1.0), 1.45);
    const z40C = new Float32Array(40);
    z40C.set(zEff, 0);
    z40C.set(zArc, 32);
    const z40U = new Float32Array(40);
    const z32U = new Float32Array(32);

    // Precompute & upload 4A GroupFlow & 4B NoteFlow AdaLN tables
    const gSteps = groupTs.length - 1;
    for (let s = 0; s < gSteps; s++) {
      const tCur = groupTs[s];
      const dt = groupTs[s + 1] - tCur;
      const condC = computeFlowCondTableCpu(
        this.gfCond,
        D_GROUP,
        tCur,
        distilled ? dt : 0.0,
        z40C,
        distilled ? cfgScale : 1.0,
        this.gflowCondScratch,
      );
      this.writeActF32(OFF_GFLOW_COND + s * GFLOW_COND_STRIDE, condC);
      if (useCfg && !distilled) {
        const condU = computeFlowCondTableCpu(
          this.gfCond,
          D_GROUP,
          tCur,
          0.0,
          z40U,
          1.0,
          this.gflowCondScratch,
        );
        this.writeActF32(OFF_GFLOW_COND + (gSteps + s) * GFLOW_COND_STRIDE, condU);
      }
    }
    const nSteps = noteTs.length - 1;
    for (let s = 0; s < nSteps; s++) {
      const tCur = noteTs[s];
      const dt = noteTs[s + 1] - tCur;
      const condC = computeFlowCondTableCpu(
        this.nfCond,
        D_NFLOW,
        tCur,
        distilled ? dt : 0.0,
        zEff,
        distilled ? cfgScale : 1.0,
        this.nflowCondScratch,
      );
      this.writeActF32(OFF_NFLOW_COND + s * NFLOW_COND_STRIDE, condC);
      if (useCfg && !distilled) {
        const condU = computeFlowCondTableCpu(
          this.nfCond,
          D_NFLOW,
          tCur,
          0.0,
          z32U,
          1.0,
          this.nflowCondScratch,
        );
        this.writeActF32(OFF_NFLOW_COND + (nSteps + s) * NFLOW_COND_STRIDE, condU);
      }
    }

    // ── Pass 1: 3A ChordStem + 3B GroupHuginn (cond + optional uncond) ──
    await this.submitOnly((pass) => {
      this.encodeChordStemPass(pass, N, G, OFF_FILM_STEM_C, OFF_B_HSTEM_C, OFF_B_HGRP_C);
      this.encodeGroupEncoderPass(
        pass,
        G,
        T,
        encLoops,
        OFF_BEAT_CTX_C,
        OFF_B_HGRP_C,
        OFF_FILM_GE_C,
        OFF_SBIAS_GE_C,
        OFF_B_HGRP_C,
        OFF_B_MU_GRP_C,
      );
      if (useCfg) {
        this.encodeChordStemPass(pass, N, G, OFF_FILM_STEM_U, OFF_B_HSTEM_U, OFF_B_HGRP_U);
        this.encodeGroupEncoderPass(
          pass,
          G,
          T,
          encLoops,
          OFF_BEAT_CTX_U,
          OFF_B_HGRP_U,
          OFF_FILM_GE_U,
          OFF_SBIAS_GE_U,
          OFF_B_HGRP_U,
          OFF_B_MU_GRP_U,
        );
        this.dispUtil(
          pass,
          G * 12,
          16,
          G * 12,
          OFF_B_MU_GRP_C,
          OFF_B_MU_GRP_U,
          OFF_B_MU_GRP_C,
          1,
          0,
          0,
          0,
          0,
          0,
          0,
          priorCfg,
        );
      }
    });

    // ── Pass 2: 4A GroupFlow (with optional 256-group Causal Prefix-Inpainting!) ──
    const hasGInpaint = Boolean(prefixGroupPred12 && inpaintGroupMask);
    this.writeActF32(OFF_B2_GF_XT, x0Group.subarray(0, G * 12));
    if (hasGInpaint) {
      this.writeActF32(OFF_B2_G_PREF_PRED, prefixGroupPred12!.subarray(0, G * 12));
      this.writeActF32(OFF_B2_G_INP_MASK, inpaintGroupMask!.subarray(0, G));
    }

    await this.submitOnly((pass) => {
      this.dispW8(pass, 'gf.cproj', G, OFF_B_HGRP_C, OFF_B2_GF_CTX_C, 0);
      if (useCfg && !distilled) {
        this.dispW8(pass, 'gf.cproj', G, OFF_B_HGRP_U, OFF_B2_GF_CTX_U, 0);
      }
      if (hasGInpaint) {
        this.dispUtil(
          pass,
          G * 16,
          17,
          G,
          OFF_B_MU_GRP_C,
          OFF_B2_G_PREF_PRED,
          OFF_B2_G_PREF_R,
          OFF_B2_G_INP_MASK,
          OFF_B2_G_PREF_FEAT,
          OFF_B2_GF_XT,
          0,
          OFF_RES_SCALES + 16,
        );
        this.dispW8(pass, 'gf.pproj', G, OFF_B2_G_PREF_FEAT, OFF_T1, 0);
        this.dispUtil(
          pass,
          G * D_GROUP,
          21,
          G * D_GROUP,
          D_GROUP,
          OFF_B2_GF_CTX_C,
          OFF_T1,
          OFF_B2_G_INP_MASK,
        );
        if (useCfg && !distilled) {
          this.dispUtil(
            pass,
            G * D_GROUP,
            21,
            G * D_GROUP,
            D_GROUP,
            OFF_B2_GF_CTX_U,
            OFF_T1,
            OFF_B2_G_INP_MASK,
          );
        }
      }

      for (let s = 0; s < gSteps; s++) {
        const dt = groupTs[s + 1] - groupTs[s];
        const condCOff = OFF_GFLOW_COND + s * GFLOW_COND_STRIDE;
        this.encodeGroupFlowStepPass(
          pass,
          G,
          OFF_B2_GF_CTX_C,
          condCOff,
          OFF_B2_GF_HPREV_C,
          s > 0,
          OFF_V,
        );
        if (useCfg && !distilled) {
          const condUOff = OFF_GFLOW_COND + (gSteps + s) * GFLOW_COND_STRIDE;
          this.encodeGroupFlowStepPass(
            pass,
            G,
            OFF_B2_GF_CTX_U,
            condUOff,
            OFF_B2_GF_HPREV_U,
            s > 0,
            OFF_VU,
          );
          this.dispUtil(
            pass,
            G * 12,
            7,
            G * 12,
            OFF_B2_GF_XT,
            OFF_V,
            OFF_VU,
            OFF_B2_G_PREF_R,
            OFF_B2_G_INP_MASK,
            12,
            hasGInpaint ? 1 : 0,
            1,
            0,
            0,
            dt,
            cfgScale,
          );
        } else {
          this.dispUtil(
            pass,
            G * 12,
            7,
            G * 12,
            OFF_B2_GF_XT,
            OFF_V,
            0,
            OFF_B2_G_PREF_R,
            OFF_B2_G_INP_MASK,
            12,
            hasGInpaint ? 1 : 0,
            0,
            0,
            0,
            dt,
            1.0,
          );
        }
      }
      this.dispUtil(
        pass,
        G * 12,
        18,
        G,
        OFF_B_MU_GRP_C,
        OFF_B2_GF_XT,
        0,
        OFF_B_Y_GRP,
        hasGInpaint ? 1 : 0,
        OFF_B2_G_PREF_PRED,
        OFF_B2_G_INP_MASK,
        OFF_RES_SCALES + 16,
      );
    });

    // ── Pass 3: 3C NoteRefiner -> 4B NoteFlow -> 5 MicroGesture Gather ──
    const hasNInpaint = Boolean(prefixNotePred12 && inpaintNoteMask);
    this.writeActF32(OFF_B3_NF_XT, x0Note.subarray(0, N * OPUSLIN_V12_NOTE_DELTA_DIM));
    if (hasNInpaint) {
      this.writeActF32(OFF_B3_N_PREF_PRED, prefixNotePred12!.subarray(0, N * 12));
      this.writeActF32(OFF_B3_N_INP_MASK, inpaintNoteMask!.subarray(0, N));
    }
    const kMg = Math.min(mgPairs.length, OPUSLIN_V12_MAX_MICRO_GESTURES);
    if (kMg > 0) {
      const idxBuf = new Float32Array(kMg * 2);
      for (let k = 0; k < kMg; k++) {
        idxBuf[k * 2 + 0] = mgPairs[k][0];
        idxBuf[k * 2 + 1] = mgPairs[k][1];
      }
      this.writeActF32(OFF_B3_MG_IDX, idxBuf);
    }

    const copies: Array<{ srcOffF32: number; lenF32: number }> = [
      { srcOffF32: OFF_B_Y_NOTE, lenF32: N * 12 },
    ];
    if (readBackYGroup) copies.push({ srcOffF32: OFF_B_Y_GRP, lenF32: G * 12 });
    if (kMg > 0) copies.push({ srcOffF32: OFF_B3_MG_GATHER, lenF32: kMg * 576 });

    const readOut = await this.submitAndReadF32((pass) => {
      this.encodeNoteRefinerPass(
        pass,
        N,
        G,
        OFF_B_HSTEM_C,
        OFF_B_HGRP_C,
        OFF_FILM_NR_C,
        OFF_SBIAS_NR_C,
        OFF_B3_HNOTE_C,
        OFF_B3_MU_D5_C,
        OFF_B3_NF_CTX_C,
      );
      if (useCfg) {
        this.encodeNoteRefinerPass(
          pass,
          N,
          G,
          OFF_B_HSTEM_U,
          OFF_B_HGRP_U,
          OFF_FILM_NR_U,
          OFF_SBIAS_NR_U,
          OFF_H,
          OFF_B3_MU_D5_U,
          distilled ? null : OFF_B3_NF_CTX_U,
        );
        this.dispUtil(
          pass,
          N * 5,
          16,
          N * 5,
          OFF_B3_MU_D5_C,
          OFF_B3_MU_D5_U,
          OFF_B3_MU_D5_C,
          2,
          0,
          0,
          0,
          0,
          0,
          0,
          priorCfg,
        );
      }

      if (hasNInpaint) {
        this.dispUtil(
          pass,
          N * 8,
          19,
          N,
          OFF_B3_MU_D5_C,
          OFF_B_Y_GRP,
          OFF_B3_N_PREF_PRED,
          OFF_B3_N_PREF_R,
          OFF_B3_N_INP_MASK,
          OFF_B3_N_PREF_FEAT,
          OFF_B3_NF_XT,
          OFF_RES_SCALES + 32,
          G,
          OFF_B_NOTE_GIDX,
        );
        this.dispW8(pass, 'nf.pproj', N, OFF_B3_N_PREF_FEAT, OFF_T1, 0);
        this.dispUtil(
          pass,
          N * D_NFLOW,
          21,
          N * D_NFLOW,
          D_NFLOW,
          OFF_B3_NF_CTX_C,
          OFF_T1,
          OFF_B3_N_INP_MASK,
        );
        if (useCfg && !distilled) {
          this.dispUtil(
            pass,
            N * D_NFLOW,
            21,
            N * D_NFLOW,
            D_NFLOW,
            OFF_B3_NF_CTX_U,
            OFF_T1,
            OFF_B3_N_INP_MASK,
          );
        }
      }

      for (let s = 0; s < nSteps; s++) {
        const dt = noteTs[s + 1] - noteTs[s];
        const condCOff = OFF_NFLOW_COND + s * NFLOW_COND_STRIDE;
        this.encodeNoteFlowStepPass(pass, N, OFF_B3_NF_CTX_C, condCOff, OFF_V);
        if (useCfg && !distilled) {
          const condUOff = OFF_NFLOW_COND + (nSteps + s) * NFLOW_COND_STRIDE;
          this.encodeNoteFlowStepPass(pass, N, OFF_B3_NF_CTX_U, condUOff, OFF_VU);
          this.dispUtil(
            pass,
            N * 5,
            7,
            N * 5,
            OFF_B3_NF_XT,
            OFF_V,
            OFF_VU,
            OFF_B3_N_PREF_R,
            OFF_B3_N_INP_MASK,
            5,
            hasNInpaint ? 1 : 0,
            1,
            0,
            0,
            dt,
            cfgScale,
          );
        } else {
          this.dispUtil(
            pass,
            N * 5,
            7,
            N * 5,
            OFF_B3_NF_XT,
            OFF_V,
            0,
            OFF_B3_N_PREF_R,
            OFF_B3_N_INP_MASK,
            5,
            hasNInpaint ? 1 : 0,
            0,
            0,
            0,
            dt,
            1.0,
          );
        }
      }

      this.dispUtil(
        pass,
        N * 12,
        20,
        N,
        OFF_B3_MU_D5_C,
        OFF_B3_NF_XT,
        OFF_B_Y_GRP,
        OFF_B_Y_NOTE,
        hasNInpaint ? 1 : 0,
        OFF_B3_N_PREF_PRED,
        OFF_B3_N_INP_MASK,
        OFF_RES_SCALES + 32,
        G,
        OFF_B_NOTE_GIDX,
      );

      if (kMg > 0) {
        this.dispUtil(
          pass,
          kMg * 576,
          22,
          kMg,
          OFF_B_HGRP_C,
          OFF_B3_HNOTE_C,
          OFF_B3_MG_IDX,
          OFF_B3_MG_GATHER,
        );
      }
    }, copies);

    const yNote = readOut[0];
    let idxCursor = 1;
    const yGroup = readBackYGroup ? readOut[idxCursor++] : new Float32Array(0);
    const mgGather = kMg > 0 ? readOut[idxCursor++] : new Float32Array(0);
    return { yGroup, yNote, mgGather };
  }

  // ── Exact Parity Harness Matching smoke_golden_v12_parity.json ─────────────

  async runRawParity(inp: RawParityInputV12): Promise<RawParityOutputV12> {
    const tc = await this.runTempoCalibratorGpu(
      inp.barFeatures112,
      inp.scoreFeatures176,
      inp.barFirstOcc,
      inp.barSectionId,
      inp.M,
      inp.N,
    );
    const bf = await this.runBarFormAndRouterGpu(
      inp.barFeatures112,
      inp.barFirstOcc,
      inp.barSectionId,
      inp.M,
      inp.styleId,
      -1,
    );
    const sp = await this.runBeatSpineAndBoGpu({
      M: inp.M,
      T: inp.T,
      barFeatures112: inp.barFeatures112,
      beatFeatures64: inp.beatFeatures64,
      beatBarIdx: inp.beatBarIdx,
      beatPhraseId: inp.beatPhraseId,
      beatFirstOcc: inp.beatFirstOcc,
      beatQuarter: inp.beatQuarter,
      zEff: bf.zEff,
      zArc: bf.zArc,
      cfgScale: inp.cfgScale,
      distilled: inp.distilled,
      beatTs: inp.beatTs2,
      nCandidates: 16,
      x0BeatBo: inp.x0BeatBo16,
    });

    const mgPairs: Array<[number, number]> = inp.gestureNoteIdx.map((ni) => [
      ni,
      inp.noteGroupIdx[ni],
    ]);
    const wK3 = await this.runWindowGpu({
      features176: inp.scoreFeatures176,
      scoreQuarter: inp.scoreQuarter,
      noteGroupIdx: inp.noteGroupIdx,
      groupBeatIdx: inp.groupBeatIdx,
      groupBarIdx: inp.groupBarIdx,
      groupPhraseId: inp.groupPhraseId,
      zEff: bf.zEff,
      zArc: bf.zArc,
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
      mgPairs,
      readBackYGroup: true,
    });

    const kMg = mgPairs.length;
    const hgSel = new Float32Array(kMg * 384);
    const hnSel = new Float32Array(kMg * 192);
    for (let k = 0; k < kMg; k++) {
      hgSel.set(wK3.mgGather.subarray(k * 576, k * 576 + 384), k * 384);
      hnSel.set(wK3.mgGather.subarray(k * 576 + 384, k * 576 + 576), k * 192);
    }
    const microGestureRaw44 = this.microGesture.forwardRaw(
      hgSel,
      hnSel,
      bf.zEff,
      inp.gestureTag32,
      kMg,
    );

    const wK2 = await this.runWindowGpu({
      features176: inp.scoreFeatures176,
      scoreQuarter: inp.scoreQuarter,
      noteGroupIdx: inp.noteGroupIdx,
      groupBeatIdx: inp.groupBeatIdx,
      groupBarIdx: inp.groupBarIdx,
      groupPhraseId: inp.groupPhraseId,
      zEff: bf.zEff,
      zArc: bf.zArc,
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
      readBackYGroup: false,
    });

    const imGrp = new Float32Array(inp.G);
    for (let g = 0; g < inp.inpaintG; g++) imGrp[g] = 1.0;
    const imNote = new Float32Array(inp.N);
    for (let i = 0; i < inp.inpaintN; i++) imNote[i] = 1.0;
    const wInp = await this.runWindowGpu({
      features176: inp.scoreFeatures176,
      scoreQuarter: inp.scoreQuarter,
      noteGroupIdx: inp.noteGroupIdx,
      groupBeatIdx: inp.groupBeatIdx,
      groupBarIdx: inp.groupBarIdx,
      groupPhraseId: inp.groupPhraseId,
      zEff: bf.zEff,
      zArc: bf.zArc,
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
      readBackYGroup: false,
    });

    return {
      tempoCalMu: tc.muLog2,
      tempoCalSigma: tc.sigmaOct,
      zCanon: bf.zCanon,
      zEff: bf.zEff,
      zArc: bf.zArc,
      globalTempoBias: bf.globalTempoBias,
      beatPlanBo16: sp.beatPlan,
      beatCriticScores16: sp.criticScores,
      yGroupK3_2s: wK3.yGroup,
      yNoteK3_2s: wK3.yNote,
      yNoteK2_2s: wK2.yNote,
      yNoteInpaintK3_2s: wInp.yNote,
      microGestureRaw44,
    };
  }

  // ── Full End-to-End Streaming Prediction on WebGPU ─────────────────────────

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

    const key = scoreCacheKeyV12(score);
    let cache: ScoreWebGpuCacheV12;
    if (this.scoreCache && this.scoreCache.key === key) {
      cache = this.scoreCache;
    } else {
      const ext = extractOpuslinV12Features(score);
      const wins = buildOpuslinV12GroupWindows(ext.groupNoteStart, ext.groupNoteLen, ext.nGroups);
      const M = Math.min(ext.nBars, this.cfg.max_bars);
      const tcPred = await this.runTempoCalibratorGpu(
        ext.barFeatures,
        ext.features,
        ext.barFirstOcc,
        ext.barSectionId,
        M,
        n,
      );
      checkAbort();
      cache = {
        key,
        ext,
        wins,
        tcPred,
        barUncondReady: false,
        barCtxUncond: new Float32Array(0),
        uncondTempoBias: 0,
        routerOut: {
          zCanon: new Float32Array(OPUSLIN_V12_STYLE_DIM),
          arcPiLogits: new Float32Array(3),
          arcMus: new Float32Array(24),
          arcLogStds: new Float32Array(24),
        },
      };
      this.scoreCache = cache;
    }

    const { ext, wins, tcPred } = cache;
    const totalWork = 2 + wins.length;
    let doneWork = 0;

    const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V12_NUM_STYLES - 1);
    const cfgScale = clamp(options.cfgScale ?? OPUSLIN_V12_DEFAULT_CFG_SCALE, 1.0, 2.5);
    const beatTemp = options.beatTemp ?? OPUSLIN_V12_DEFAULT_BEAT_TEMP;
    const beatBestOf = clamp(
      Math.round(options.beatBestOf ?? this.cfg.beat_bo_default ?? OPUSLIN_V12_DEFAULT_BEAT_BO),
      1,
      MAX_BEAT_BO,
    );
    const groupTemp = options.groupTemp ?? OPUSLIN_V12_DEFAULT_GROUP_TEMP;
    const noteTemp = options.noteTemp ?? OPUSLIN_V12_DEFAULT_NOTE_TEMP;
    // Eval40_v12 verified K=2 matches K=3 to 3 decimal places (Vel=0.817, Voi=0.892, Tmp=0.781,
    // ArtDry=0.692 vs 0.691, Asy_r=+0.428 vs +0.426) while cutting GroupHuginn core passes by 33%.
    const encLoops = clamp(
      Math.round(options.encLoops ?? Math.min(2, this.cfg.group_default_loops)),
      1,
      this.cfg.group_max_loops,
    );
    const groupTs = (options.steps ?? 2) >= 4 ? this.cfg.group_flow_ts4 : this.cfg.group_flow_ts2;
    const beatTs = this.cfg.beat_flow_ts2;
    const noteTs = this.cfg.note_flow_ts2;
    const M = Math.min(ext.nBars, this.cfg.max_bars);

    // 1. BarForm + StyleRouter
    const bf = await this.runBarFormAndRouterGpu(
      ext.barFeatures,
      ext.barFirstOcc,
      ext.barSectionId,
      M,
      styleId,
      options.arcMode ?? -1,
      options.zStyle,
      options.zArc,
      cache.barUncondReady
        ? {
            barCtxUncond: cache.barCtxUncond,
            uncondTempoBias: cache.uncondTempoBias,
            routerOut: cache.routerOut,
          }
        : null,
    );
    if (!cache.barUncondReady) {
      cache.barUncondReady = true;
      cache.barCtxUncond = bf.barCtxUncond;
      cache.uncondTempoBias = bf.uncondTempoBias;
      cache.routerOut = bf.routerOut;
    }
    checkAbort();
    progress(++doneWork, totalWork);

    // 2. Beat-Grid Spine + Bo16 (single-pass for T <= 1536, 256-beat overlap blend for T > 1536)
    const beatWins = buildBeatOverlapWindowsV12(
      ext.nBeats,
      this.cfg.max_beats,
      OPUSLIN_V12_BEAT_OVERLAP,
    );
    const multiBeat = beatWins.length > 1;
    let beatCtxFull: Float32Array | null = null;
    let beatCtxUFull: Float32Array | null = null;
    let beatPlanFull: Float32Array = new Float32Array(ext.nBeats * 12);

    if (!multiBeat) {
      const T = ext.nBeats;
      const x0Beat = buildCosineRepulsiveBeatSeedsV12(
        T,
        beatBestOf,
        beatTemp,
        normal,
        this.cfg.beat_seed_n_freq,
        this.cfg.beat_seed_low_energy_frac,
      );
      const sp = await this.runBeatSpineAndBoGpu({
        M,
        T,
        barFeatures112: ext.barFeatures,
        beatFeatures64: ext.beatFeatures,
        beatBarIdx: ext.beatBarIdx,
        beatPhraseId: ext.beatPhraseId,
        beatFirstOcc: ext.beatFirstOcc,
        beatQuarter: ext.beatQuarter,
        zEff: bf.zEff,
        zArc: bf.zArc,
        cfgScale,
        distilled: true,
        beatTs,
        nCandidates: beatBestOf,
        x0BeatBo: x0Beat,
        readBackFullBeatTensors: false,
      });
      beatPlanFull = sp.beatPlan;
    } else {
      beatCtxFull = new Float32Array(ext.nBeats * D_BEAT);
      beatCtxUFull = new Float32Array(ext.nBeats * D_BEAT);
      const beatWeight = new Float32Array(ext.nBeats);
      for (let bw = 0; bw < beatWins.length; bw++) {
        checkAbort();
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
        const sp = await this.runBeatSpineAndBoGpu({
          M,
          T,
          barFeatures112: ext.barFeatures,
          beatFeatures64: ext.beatFeatures.subarray(tStart * 64, tEnd * 64),
          beatBarIdx: ext.beatBarIdx.subarray(tStart, tEnd),
          beatPhraseId: ext.beatPhraseId.subarray(tStart, tEnd),
          beatFirstOcc: btFo,
          beatQuarter: ext.beatQuarter.subarray(tStart, tEnd),
          zEff: bf.zEff,
          zArc: bf.zArc,
          cfgScale,
          distilled: true,
          beatTs,
          nCandidates: beatBestOf,
          x0BeatBo: x0Beat,
          readBackFullBeatTensors: true,
        });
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
          for (let d = 0; d < D_BEAT; d++) {
            beatCtxFull[gt * D_BEAT + d] += w * sp.beatCtxC![t * D_BEAT + d];
            beatCtxUFull[gt * D_BEAT + d] += w * sp.beatCtxU![t * D_BEAT + d];
          }
          for (let c = 0; c < 12; c++) beatPlanFull[gt * 12 + c] += w * sp.beatPlan[t * 12 + c];
        }
      }
      for (let t = 0; t < ext.nBeats; t++) {
        const inv = beatWeight[t] > 0 ? 1.0 / beatWeight[t] : 1.0;
        for (let d = 0; d < D_BEAT; d++) {
          beatCtxFull[t * D_BEAT + d] *= inv;
          beatCtxUFull[t * D_BEAT + d] *= inv;
        }
        for (let c = 0; c < 12; c++) beatPlanFull[t * 12 + c] *= inv;
      }
    }
    checkAbort();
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

      // If piece has T > 1536 beats, slice the window's beat range into the GPU's 1536-slot beat buffer
      let localGroupBeatIdx: ArrayLike<number> = ext.groupBeatIdx.subarray(win.gStart, win.gEnd);
      let winT = ext.nBeats;
      if (multiBeat && beatCtxFull && beatCtxUFull) {
        let btMin = ext.nBeats - 1;
        let btMax = 0;
        for (let g = 0; g < G; g++) {
          const bt = ext.groupBeatIdx[win.gStart + g];
          if (bt < btMin) btMin = bt;
          if (bt > btMax) btMax = bt;
        }
        btMin = Math.max(0, btMin - 1);
        btMax = Math.min(ext.nBeats - 1, Math.min(btMin + OPUSLIN_V12_MAX_BEATS - 1, btMax + 1));
        winT = btMax - btMin + 1;
        this.writeActF32(
          OFF_BEAT_CTX_C,
          beatCtxFull.subarray(btMin * D_BEAT, (btMax + 1) * D_BEAT),
        );
        this.writeActF32(
          OFF_BEAT_CTX_U,
          beatCtxUFull.subarray(btMin * D_BEAT, (btMax + 1) * D_BEAT),
        );
        this.writeActF32(OFF_BEAT_PLAN, beatPlanFull.subarray(btMin * 12, (btMax + 1) * 12));
        this.writeActF32(OFF_BEAT_QUARTER, ext.beatQuarter.subarray(btMin, btMax + 1));
        const rebased = new Int16Array(G);
        for (let g = 0; g < G; g++) {
          rebased[g] = clamp(ext.groupBeatIdx[win.gStart + g] - btMin, 0, winT - 1);
        }
        localGroupBeatIdx = rebased;
      }

      const x0Grp = new Float32Array(G * 12);
      for (let i = 0; i < x0Grp.length; i++) x0Grp[i] = normal() * groupTemp;
      const x0Note = new Float32Array(N * OPUSLIN_V12_NOTE_DELTA_DIM);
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

      const winMgIndices: number[] = [];
      const mgPairs: Array<[number, number]> = [];
      for (const ni of mgTargets) {
        if (!mgDone.has(ni) && ni >= win.nStart + win.inpaintN && ni < win.nEnd) {
          winMgIndices.push(ni);
          const locN = ni - win.nStart;
          mgPairs.push([locN, localNgi[locN]]);
          mgDone.add(ni);
        }
      }

      const wOut = await this.runWindowGpu({
        features176: ext.features.subarray(
          win.nStart * OPUSLIN_V12_FEATURE_DIM,
          win.nEnd * OPUSLIN_V12_FEATURE_DIM,
        ),
        scoreQuarter: ext.scoreQuarter.subarray(win.nStart, win.nEnd),
        noteGroupIdx: localNgi,
        groupBeatIdx: localGroupBeatIdx,
        groupBarIdx: ext.groupBarIdx.subarray(win.gStart, win.gEnd),
        groupPhraseId: ext.groupPhraseId.subarray(win.gStart, win.gEnd),
        zEff: bf.zEff,
        zArc: bf.zArc,
        N,
        G,
        T: winT,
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
        mgPairs,
        readBackYGroup: wIdx + 1 < wins.length,
      });

      if (wIdx + 1 < wins.length) {
        committedYGroup.set(
          wOut.yGroup.subarray(win.inpaintG * 12, G * 12),
          (win.gStart + win.inpaintG) * 12,
        );
      }
      committedYNote.set(
        wOut.yNote.subarray(win.inpaintN * 12, N * 12),
        (win.nStart + win.inpaintN) * 12,
      );

      if (winMgIndices.length > 0) {
        const kMg = winMgIndices.length;
        const hgSel = new Float32Array(kMg * 384);
        const hnSel = new Float32Array(kMg * 192);
        const tags = new Float32Array(kMg * 32);
        for (let k = 0; k < kMg; k++) {
          hgSel.set(wOut.mgGather.subarray(k * 576, k * 576 + 384), k * 384);
          hnSel.set(wOut.mgGather.subarray(k * 576 + 384, k * 576 + 576), k * 192);
          tags.set(buildMicroGestureTag32V12(score, ext, committedYNote, winMgIndices[k]), k * 32);
        }
        const raw44 = this.microGesture.forwardRaw(hgSel, hnSel, bf.zEff, tags, kMg);
        for (let k = 0; k < kMg; k++) {
          mgRawMap[winMgIndices[k]] = Array.from(raw44.subarray(k * 44, (k + 1) * 44));
        }
      }

      progress(++doneWork, totalWork);

      if (options.onPartial && wIdx + 1 < wins.length) {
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
          bf.globalTempoBias,
          ext.barFeatures,
          ext.nBars,
          styleId,
          streamTempoAnchor,
          ext.noteBarIdx,
          bf.barPlanC,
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
    }

    const decoded = decodeOpuslinV12Performance(
      score,
      committedYNote,
      ext.spans,
      ext.features,
      bf.globalTempoBias,
      ext.barFeatures,
      ext.nBars,
      styleId,
      streamTempoAnchor,
      ext.noteBarIdx,
      bf.barPlanC,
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

export { build1DRoPEV12 };
