/**
 * Hand-Written Extreme-Performance Zero-ORT WebAssembly 128-bit SIMD Inference Engine
 * for `OpuslinStreamCRNN v2`.
 *
 * Loads flat `OSF2` binary weights (`score_follow_stream.bin`, ~1.36 MB) directly into a
 * single 16-byte-aligned WASM linear memory buffer and executes strictly causal 1-frame
 * incremental streaming inference with:
 *   - Stage 1 incremental causal ring caches (`x_ring[3]`, `s1_ring[3]` initialized from
 *     exact `stage1(0, 0, 0)`) -> 3x fewer Stage 1 FLOPs, bit-exact from frame `t = 0`
 *   - Fused-tap register-blocked 2x4 W16A16 Conv1d/Conv2d SIMD kernels (`v128.load` on
 *     init-unpacked 140 KB L2-resident `int16` conv weights + dynamic 15-bit `int16`
 *     activations + `i32x4.dot_i16x8_s`), ZERO intermediate `acc_i32` traffic, ZERO inner
 *     function calls/spills, and zero-tap skipping on dilated harmonic branches
 *   - 8-row register-blocked W8A16 GEMV (`v128.load8x8_s` + `i32x4.dot_i16x8_s`) on
 *     `[M/8, K/8, 8, 8]` packed int8 Linear/GRU weights (keeps total RAM ~1.8 MB!)
 *   - Pure-WASM vectorized Cody-Waite `expf` / `silu` / `sigmoid` / `tanh` (ZERO JS imports!)
 *   - Fused `max_abs` tracking across SiLU, max-pool, and SE residual passes
 *   - Compact ~9 KB hand-emitted WASM binary, < 4 ms cold init, ZERO per-frame allocations
 *   - Automatic pure-JS Float32 fallback if WebAssembly 128-bit SIMD is unavailable.
 */

import type { NeuralStepRunner } from './neuralFrontend';

const OSF2_MAGIC = 0x3246534f; // "OSF2" little-endian
const OSF2_VERSION = 1;
const DTYPE_F32 = 0;
const DTYPE_I8 = 1;

const F_IN = 192;
const F_MID = 96;
const GRU_HIDDEN = 256;
const GRU_LAYERS = 2;
const NUM_KEYS = 88;
const QUANT_MAX_I16 = 16383.0;
const Q16_PAD_ROWS = 24;

export interface StreamCrnnStepSyncResult {
  readonly onsetProb: Float32Array;
  readonly frameProb: Float32Array;
  readonly activityProb: number;
}

export interface StreamCrnnRunner extends NeuralStepRunner {
  readonly backend: 'wasm-simd' | 'js-fallback';
  readonly wasmBytes: number;
  readonly xFrameView: Float32Array;
  readonly onsetView: Float32Array;
  readonly frameView: Float32Array;
  readonly hStateView: Float32Array;
  runStepSync(): StreamCrnnStepSyncResult;
  reset(): void;
  dispose(): void;
}

interface Osf2TensorEntry {
  name: string;
  dtype: number;
  ndim: number;
  dims: [number, number, number, number];
  byteOffset: number;
  byteLength: number;
}

export interface ParsedOsf2 {
  version: number;
  flags: number;
  numTensors: number;
  fIn: number;
  fMid: number;
  gruHidden: number;
  gruLayers: number;
  keys: number;
  timeCtx: number;
  totalBytes: number;
  bytes: Uint8Array;
  tensors: Map<string, Osf2TensorEntry>;
}

const textDecoder = new TextDecoder('utf-8');

export function parseOsf2(input: Uint8Array | ArrayBuffer): ParsedOsf2 {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.byteLength < 64) {
    throw new Error(`OSF2 binary too small (${bytes.byteLength} bytes)`);
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, true);
  if (magic !== OSF2_MAGIC) {
    throw new Error(`Invalid OSF2 magic: 0x${magic.toString(16)}`);
  }
  const version = view.getUint32(4, true);
  if (version !== OSF2_VERSION) {
    throw new Error(`Unsupported OSF2 version: ${version}`);
  }
  const flags = view.getUint32(8, true);
  const numTensors = view.getUint32(12, true);
  const fIn = view.getUint32(16, true);
  const fMid = view.getUint32(20, true);
  const gruHidden = view.getUint32(24, true);
  const gruLayers = view.getUint32(28, true);
  const keys = view.getUint32(32, true);
  const timeCtx = view.getUint32(36, true);
  const dataOffset = view.getUint32(40, true);
  const totalBytes = view.getUint32(44, true);

  if (
    fIn !== F_IN ||
    fMid !== F_MID ||
    gruHidden !== GRU_HIDDEN ||
    gruLayers !== GRU_LAYERS ||
    keys !== NUM_KEYS
  ) {
    throw new Error(
      `Unsupported OSF2 dimensions: F_in=${fIn}, F_mid=${fMid}, H=${gruHidden}, L=${gruLayers}, keys=${keys}`,
    );
  }
  if (
    totalBytes > bytes.byteLength ||
    64 + numTensors * 64 > dataOffset ||
    dataOffset > bytes.byteLength
  ) {
    throw new Error(
      `Corrupt OSF2 header offsets (numTensors=${numTensors}, dataOffset=${dataOffset}, total=${totalBytes})`,
    );
  }

  const tensors = new Map<string, Osf2TensorEntry>();
  for (let i = 0; i < numTensors; i++) {
    const off = 64 + i * 64;
    let nameEnd = off;
    while (nameEnd < off + 32 && bytes[nameEnd] !== 0) nameEnd++;
    const name = textDecoder.decode(bytes.subarray(off, nameEnd));
    const dtype = view.getUint32(off + 32, true);
    const ndim = view.getUint32(off + 36, true);
    const dims: [number, number, number, number] = [
      view.getUint32(off + 40, true),
      view.getUint32(off + 44, true),
      view.getUint32(off + 48, true),
      view.getUint32(off + 52, true),
    ];
    const byteOffset = view.getUint32(off + 56, true);
    const byteLength = view.getUint32(off + 60, true);
    if (byteOffset + byteLength > bytes.byteLength) {
      throw new Error(
        `OSF2 tensor "${name}" out of bounds (${byteOffset} + ${byteLength} > ${bytes.byteLength})`,
      );
    }
    tensors.set(name, { name, dtype, ndim, dims, byteOffset, byteLength });
  }

  return {
    version,
    flags,
    numTensors,
    fIn,
    fMid,
    gruHidden,
    gruLayers,
    keys,
    timeCtx,
    totalBytes,
    bytes,
    tensors,
  };
}

function requireTensor(
  parsed: ParsedOsf2,
  name: string,
  dtype: number,
  expectedBytes: number,
): Osf2TensorEntry {
  const entry = parsed.tensors.get(name);
  if (!entry) throw new Error(`Missing OSF2 tensor: "${name}"`);
  if (entry.dtype !== dtype) {
    throw new Error(`OSF2 tensor "${name}" dtype mismatch: expected ${dtype}, got ${entry.dtype}`);
  }
  if (entry.byteLength !== expectedBytes) {
    throw new Error(
      `OSF2 tensor "${name}" byteLength mismatch: expected ${expectedBytes}, got ${entry.byteLength}`,
    );
  }
  return entry;
}

function getF32Slice(parsed: ParsedOsf2, name: string, count: number): Float32Array {
  const entry = requireTensor(parsed, name, DTYPE_F32, count * 4);
  const absOff = parsed.bytes.byteOffset + entry.byteOffset;
  if ((absOff & 3) === 0) {
    return new Float32Array(parsed.bytes.buffer, absOff, count);
  }
  const copy = new Uint8Array(entry.byteLength);
  copy.set(parsed.bytes.subarray(entry.byteOffset, entry.byteOffset + entry.byteLength));
  return new Float32Array(copy.buffer);
}

function getI8Slice(parsed: ParsedOsf2, name: string, count: number): Int8Array {
  const entry = requireTensor(parsed, name, DTYPE_I8, count);
  return new Int8Array(parsed.bytes.buffer, parsed.bytes.byteOffset + entry.byteOffset, count);
}

function packConvW16N4TapsK8(
  src: Int8Array,
  dst: Int16Array,
  dstOffsetI16: number,
  numTaps: number,
  Cout: number,
  Cin: number,
): void {
  const tapSize = Cout * Cin;
  const kBlocks = Cin >> 3;
  let dp = dstOffsetI16;
  for (let n = 0; n < Cout; n += 4) {
    for (let t = 0; t < numTaps; t++) {
      const base = t * tapSize + n * Cin;
      const r0 = base;
      const r1 = base + Cin;
      const r2 = base + 2 * Cin;
      const r3 = base + 3 * Cin;
      for (let kb = 0; kb < kBlocks; kb++) {
        const ko = kb << 3;
        for (let i = 0; i < 8; i++) dst[dp++] = src[r0 + ko + i];
        for (let i = 0; i < 8; i++) dst[dp++] = src[r1 + ko + i];
        for (let i = 0; i < 8; i++) dst[dp++] = src[r2 + ko + i];
        for (let i = 0; i < 8; i++) dst[dp++] = src[r3 + ko + i];
      }
    }
  }
}

function packLinearW8N8K8(
  src: Int8Array,
  dst: Int8Array,
  dstOffset: number,
  M: number,
  K: number,
): void {
  const kBlocks = K >> 3;
  const srcAbs = src.byteOffset;
  const dstAbs = dst.byteOffset + dstOffset;
  if ((srcAbs & 3) === 0 && (dstAbs & 3) === 0) {
    const srcU32 = new Uint32Array(src.buffer, srcAbs, (M * K) >> 2);
    const dstU32 = new Uint32Array(dst.buffer, dstAbs, (M * K) >> 2);
    const kU32 = K >> 2;
    let dp = 0;
    for (let m = 0; m < M; m += 8) {
      const r0 = m * kU32;
      const r1 = r0 + kU32;
      const r2 = r1 + kU32;
      const r3 = r2 + kU32;
      const r4 = r3 + kU32;
      const r5 = r4 + kU32;
      const r6 = r5 + kU32;
      const r7 = r6 + kU32;
      for (let kb = 0; kb < kBlocks; kb++) {
        const ko = kb << 1;
        dstU32[dp++] = srcU32[r0 + ko];
        dstU32[dp++] = srcU32[r0 + ko + 1];
        dstU32[dp++] = srcU32[r1 + ko];
        dstU32[dp++] = srcU32[r1 + ko + 1];
        dstU32[dp++] = srcU32[r2 + ko];
        dstU32[dp++] = srcU32[r2 + ko + 1];
        dstU32[dp++] = srcU32[r3 + ko];
        dstU32[dp++] = srcU32[r3 + ko + 1];
        dstU32[dp++] = srcU32[r4 + ko];
        dstU32[dp++] = srcU32[r4 + ko + 1];
        dstU32[dp++] = srcU32[r5 + ko];
        dstU32[dp++] = srcU32[r5 + ko + 1];
        dstU32[dp++] = srcU32[r6 + ko];
        dstU32[dp++] = srcU32[r6 + ko + 1];
        dstU32[dp++] = srcU32[r7 + ko];
        dstU32[dp++] = srcU32[r7 + ko + 1];
      }
    }
    return;
  }

  let dp = dstOffset;
  for (let m = 0; m < M; m += 8) {
    for (let kb = 0; kb < kBlocks; kb++) {
      const ko = kb << 3;
      for (let j = 0; j < 8; j++) {
        const r = (m + j) * K + ko;
        for (let i = 0; i < 8; i++) dst[dp++] = src[r + i];
      }
    }
  }
}

// ============================================================================
// Static Linear Memory Layout (all regions 16-byte aligned!)
// ============================================================================

const S1_SLOT_ROWS = F_MID + 2;
const S1_SLOT_BYTES = S1_SLOT_ROWS * 32 * 2; // 6,272 B
const S1_DATA_OFFSET = 32 * 2; // 64 B

interface MemoryLayout {
  totalBytes: number;
  pages: number;
  xIn: number;
  xRing: number;
  s1ZeroQ16: number;
  s1RingQ16: number;
  s1Scale: number;
  dtPtrs: number; // [4] i32 scratch for conv2a dt=0..2 slot data pointers
  dtScales: number; // [4] f32 scratch for conv2a dt=0..2 slot scales
  hState: number;
  onsetOut: number;
  frameOut: number;
  activityOut: number;
  bufH: number;
  bufWork: number;
  bufQ16APadLo: number;
  bufQ16A: number;
  bufQ16APadHi: number;
  bufQ16B: number;
  seMean: number;
  seMid: number;
  seGate: number;
  specCtx: number;
  localOn: number;
  localFr: number;
  feat: number;
  vecF32: number;
  conv1aW: number;
  conv1aB: number;
  conv1bW: number;
  conv1bS: number;
  conv1bB: number;
  conv2aW: number;
  conv2aS: number;
  conv2aB: number;
  harm1B0W: number;
  harm1B1W: number;
  harm1B2W: number;
  harm1B3W: number;
  harm1CatS: number;
  harm1CatB: number;
  harm1FuseW: number;
  harm1FuseS: number;
  harm1FuseB: number;
  harm1Se1W: number;
  harm1Se1B: number;
  harm1Se2W: number;
  harm1Se2B: number;
  harm2B0W: number;
  harm2B1W: number;
  harm2B2W: number;
  harm2CatS: number;
  harm2CatB: number;
  harm2FuseW: number;
  harm2FuseS: number;
  harm2FuseB: number;
  harm2Se1W: number;
  harm2Se1B: number;
  harm2Se2W: number;
  harm2Se2B: number;
  localConvW: number;
  localConvS: number;
  localConvB: number;
  localHeadW: number;
  localHeadB: number;
  freqProjW: number;
  freqProjS: number;
  freqProjB: number;
  inLinearW: number;
  inLinearS: number;
  inLinearB: number;
  inNormW: number;
  inNormB: number;
  gru0Wih: number;
  gru0Sih: number;
  gru0Whh: number;
  gru0Shh: number;
  gru0B: number;
  gru1Wih: number;
  gru1Sih: number;
  gru1Whh: number;
  gru1Shh: number;
  gru1B: number;
  localGateW: number;
  localGateB: number;
  onsetHeadW: number;
  onsetHeadS: number;
  onsetHeadB: number;
  frameHeadW: number;
  frameHeadS: number;
  frameHeadB: number;
  activityHeadW: number;
  activityHeadB: number;
}

function buildMemoryLayout(): MemoryLayout {
  let ptr = 64;
  const alloc = (bytes: number): number => {
    ptr = (ptr + 15) & ~15;
    const addr = ptr;
    ptr += bytes;
    return addr;
  };

  const layout: MemoryLayout = {
    totalBytes: 0,
    pages: 0,
    xIn: alloc(2 * F_IN * 4),
    xRing: alloc(3 * 2 * F_IN * 4),
    s1ZeroQ16: alloc(S1_SLOT_BYTES),
    s1RingQ16: alloc(3 * S1_SLOT_BYTES),
    s1Scale: alloc(16),
    dtPtrs: alloc(16),
    dtScales: alloc(16),
    hState: alloc(GRU_LAYERS * GRU_HIDDEN * 4),
    onsetOut: alloc(NUM_KEYS * 4),
    frameOut: alloc(NUM_KEYS * 4),
    activityOut: alloc(16),

    bufH: alloc(F_IN * 32 * 4),
    bufWork: alloc(F_MID * 96 * 4),
    bufQ16APadLo: alloc(Q16_PAD_ROWS * 64 * 2),
    bufQ16A: alloc(F_IN * 32 * 2),
    bufQ16APadHi: alloc(Q16_PAD_ROWS * 64 * 2),
    bufQ16B: alloc(F_MID * 96 * 2),
    seMean: alloc(64 * 4),
    seMid: alloc(16 * 4),
    seGate: alloc(64 * 4),
    specCtx: alloc(64 * 4),
    localOn: alloc(NUM_KEYS * 4),
    localFr: alloc(NUM_KEYS * 4),
    feat: alloc(GRU_HIDDEN * 4),
    vecF32: alloc(352 * 4),

    conv1aW: alloc(3 * 3 * 2 * 32 * 4),
    conv1aB: alloc(32 * 4),
    conv1bW: alloc(3 * 32 * 32 * 2),
    conv1bS: alloc(32 * 4),
    conv1bB: alloc(32 * 4),
    conv2aW: alloc(3 * 3 * 64 * 32 * 2),
    conv2aS: alloc(64 * 4),
    conv2aB: alloc(64 * 4),
    harm1B0W: alloc(5 * 24 * 64 * 2),
    harm1B1W: alloc(3 * 24 * 64 * 2),
    harm1B2W: alloc(3 * 24 * 64 * 2),
    harm1B3W: alloc(3 * 24 * 64 * 2),
    harm1CatS: alloc(96 * 4),
    harm1CatB: alloc(96 * 4),
    harm1FuseW: alloc(64 * 96 * 2),
    harm1FuseS: alloc(64 * 4),
    harm1FuseB: alloc(64 * 4),
    harm1Se1W: alloc(16 * 64 * 4),
    harm1Se1B: alloc(16 * 4),
    harm1Se2W: alloc(64 * 16 * 4),
    harm1Se2B: alloc(64 * 4),
    harm2B0W: alloc(3 * 24 * 64 * 2),
    harm2B1W: alloc(3 * 24 * 64 * 2),
    harm2B2W: alloc(3 * 24 * 64 * 2),
    harm2CatS: alloc(72 * 4),
    harm2CatB: alloc(72 * 4),
    harm2FuseW: alloc(64 * 72 * 2),
    harm2FuseS: alloc(64 * 4),
    harm2FuseB: alloc(64 * 4),
    harm2Se1W: alloc(16 * 64 * 4),
    harm2Se1B: alloc(16 * 4),
    harm2Se2W: alloc(64 * 16 * 4),
    harm2Se2B: alloc(64 * 4),
    localConvW: alloc(3 * 16 * 64 * 2),
    localConvS: alloc(16 * 4),
    localConvB: alloc(16 * 4),
    localHeadW: alloc(2 * 16 * 4),
    localHeadB: alloc(16),
    freqProjW: alloc(16 * 64 * 2),
    freqProjS: alloc(16 * 4),
    freqProjB: alloc(16 * 4),

    inLinearW: alloc(256 * 1536),
    inLinearS: alloc(256 * 4),
    inLinearB: alloc(256 * 4),
    inNormW: alloc(256 * 4),
    inNormB: alloc(256 * 4),
    gru0Wih: alloc(768 * 256),
    gru0Sih: alloc(768 * 4),
    gru0Whh: alloc(768 * 256),
    gru0Shh: alloc(768 * 4),
    gru0B: alloc(4 * 256 * 4),
    gru1Wih: alloc(768 * 256),
    gru1Sih: alloc(768 * 4),
    gru1Whh: alloc(768 * 256),
    gru1Shh: alloc(768 * 4),
    gru1B: alloc(4 * 256 * 4),
    localGateW: alloc(2 * 256 * 4),
    localGateB: alloc(16),
    onsetHeadW: alloc(88 * 256),
    onsetHeadS: alloc(88 * 4),
    onsetHeadB: alloc(88 * 4),
    frameHeadW: alloc(88 * 344),
    frameHeadS: alloc(88 * 4),
    frameHeadB: alloc(88 * 4),
    activityHeadW: alloc(320 * 4),
    activityHeadB: alloc(16),
  };

  layout.totalBytes = (ptr + 15) & ~15;
  layout.pages = Math.ceil(layout.totalBytes / 65536);
  return layout;
}

const MEM = buildMemoryLayout();

// ============================================================================
// Hand-Written Structured WebAssembly 128-bit SIMD Binary Emitter
// ============================================================================

const VAL_I32 = 0x7f;
const VAL_F32 = 0x7d;
const VAL_V128 = 0x7b;
const BLOCK_VOID = 0x40;

const f32Scratch = new Float32Array(1);
const u8Scratch = new Uint8Array(f32Scratch.buffer);

class ByteBuf {
  buf: Uint8Array;
  len = 0;

  constructor(cap = 4096) {
    this.buf = new Uint8Array(cap);
  }

  private ensure(extra: number): void {
    const need = this.len + extra;
    if (need <= this.buf.length) return;
    let next = this.buf.length << 1;
    while (next < need) next <<= 1;
    const grown = new Uint8Array(next);
    grown.set(this.buf.subarray(0, this.len));
    this.buf = grown;
  }

  push(b: number): void {
    if (this.len >= this.buf.length) this.ensure(1);
    this.buf[this.len++] = b;
  }

  push2(b0: number, b1: number): void {
    this.ensure(2);
    const p = this.len;
    this.buf[p] = b0;
    this.buf[p + 1] = b1;
    this.len = p + 2;
  }

  push4(b0: number, b1: number, b2: number, b3: number): void {
    this.ensure(4);
    const p = this.len;
    this.buf[p] = b0;
    this.buf[p + 1] = b1;
    this.buf[p + 2] = b2;
    this.buf[p + 3] = b3;
    this.len = p + 4;
  }

  pushBytes(src: Uint8Array, count = src.length): void {
    this.ensure(count);
    this.buf.set(count === src.length ? src : src.subarray(0, count), this.len);
    this.len += count;
  }

  u32(v: number): void {
    this.ensure(5);
    let x = v >>> 0;
    let p = this.len;
    do {
      let b = x & 0x7f;
      x >>>= 7;
      if (x !== 0) b |= 0x80;
      this.buf[p++] = b;
    } while (x !== 0);
    this.len = p;
  }

  s32(v: number): void {
    this.ensure(5);
    let x = v | 0;
    let p = this.len;
    for (;;) {
      const b = x & 0x7f;
      x >>= 7;
      const done = (x === 0 && (b & 0x40) === 0) || (x === -1 && (b & 0x40) !== 0);
      this.buf[p++] = done ? b : b | 0x80;
      if (done) break;
    }
    this.len = p;
  }

  f32(v: number): void {
    f32Scratch[0] = v;
    this.push4(u8Scratch[0], u8Scratch[1], u8Scratch[2], u8Scratch[3]);
  }

  str(s: string): void {
    this.u32(s.length);
    this.ensure(s.length);
    for (let i = 0; i < s.length; i++) this.buf[this.len++] = s.charCodeAt(i);
  }

  section(id: number, payload: ByteBuf): void {
    this.push(id);
    this.u32(payload.len);
    this.pushBytes(payload.buf, payload.len);
  }

  toUint8Array(): Uint8Array {
    return this.buf.slice(0, this.len);
  }
}

const SHUF_0145 = [0, 1, 2, 3, 4, 5, 6, 7, 16, 17, 18, 19, 20, 21, 22, 23];
const SHUF_2367 = [8, 9, 10, 11, 12, 13, 14, 15, 24, 25, 26, 27, 28, 29, 30, 31];
const SHUF_0246 = [0, 1, 2, 3, 8, 9, 10, 11, 16, 17, 18, 19, 24, 25, 26, 27];
const SHUF_1357 = [4, 5, 6, 7, 12, 13, 14, 15, 20, 21, 22, 23, 28, 29, 30, 31];
const SHUF_2301 = [8, 9, 10, 11, 12, 13, 14, 15, 0, 1, 2, 3, 4, 5, 6, 7];
const SHUF_1032 = [4, 5, 6, 7, 0, 1, 2, 3, 12, 13, 14, 15, 8, 9, 10, 11];

class FuncEmitter {
  readonly code = new ByteBuf(1024);
  readonly paramCount: number;
  private readonly localTypes: number[] = [];
  private nextLocal: number;

  constructor(paramCount: number) {
    this.paramCount = paramCount;
    this.nextLocal = paramCount;
  }

  local(valType: number): number {
    this.localTypes.push(valType);
    return this.nextLocal++;
  }

  writeBodyTo(out: ByteBuf): void {
    const body = new ByteBuf(this.code.len + 32);
    const runs: [number, number][] = [];
    for (const t of this.localTypes) {
      const last = runs[runs.length - 1];
      if (last && last[1] === t) last[0]++;
      else runs.push([1, t]);
    }
    body.u32(runs.length);
    for (const [count, t] of runs) {
      body.u32(count);
      body.push(t);
    }
    body.pushBytes(this.code.buf, this.code.len);
    body.push(0x0b);
    out.u32(body.len);
    out.pushBytes(body.buf, body.len);
  }

  loop(): void {
    this.code.push2(0x03, BLOCK_VOID);
  }
  ifVoid(): void {
    this.code.push2(0x04, BLOCK_VOID);
  }
  else_(): void {
    this.code.push(0x05);
  }
  end(): void {
    this.code.push(0x0b);
  }
  brIf(depth: number): void {
    this.code.push(0x0d);
    this.code.u32(depth);
  }
  return_(): void {
    this.code.push(0x0f);
  }
  call(fnIdx: number): void {
    this.code.push(0x10);
    this.code.u32(fnIdx);
  }
  drop(): void {
    this.code.push(0x1a);
  }

  get(idx: number): void {
    this.code.push(0x20);
    this.code.u32(idx);
  }
  set(idx: number): void {
    this.code.push(0x21);
    this.code.u32(idx);
  }
  tee(idx: number): void {
    this.code.push(0x22);
    this.code.u32(idx);
  }
  globalGet(idx: number): void {
    this.code.push(0x23);
    this.code.u32(idx);
  }
  globalSet(idx: number): void {
    this.code.push(0x24);
    this.code.u32(idx);
  }

  i32Load(off = 0, align = 2): void {
    this.code.push(0x28);
    this.code.u32(align);
    this.code.u32(off);
  }
  f32Load(off = 0, align = 2): void {
    this.code.push(0x2a);
    this.code.u32(align);
    this.code.u32(off);
  }
  i32Store(off = 0, align = 2): void {
    this.code.push(0x36);
    this.code.u32(align);
    this.code.u32(off);
  }
  f32Store(off = 0, align = 2): void {
    this.code.push(0x38);
    this.code.u32(align);
    this.code.u32(off);
  }
  memCopy(): void {
    this.code.push4(0xfc, 0x0a, 0x00, 0x00);
  }
  memFill(): void {
    this.code.push(0xfc);
    this.code.push2(0x0b, 0x00);
  }

  i32(v: number): void {
    this.code.push(0x41);
    this.code.s32(v);
  }
  f32(v: number): void {
    this.code.push(0x43);
    this.code.f32(v);
  }

  i32LtS(): void {
    this.code.push(0x48);
  }
  i32LtU(): void {
    this.code.push(0x49);
  }
  i32GeS(): void {
    this.code.push(0x4e);
  }
  i32Add(): void {
    this.code.push(0x6a);
  }
  i32Sub(): void {
    this.code.push(0x6b);
  }
  i32Mul(): void {
    this.code.push(0x6c);
  }
  i32And(): void {
    this.code.push(0x71);
  }
  i32Shl(): void {
    this.code.push(0x74);
  }
  i32ShrU(): void {
    this.code.push(0x76);
  }

  f32Lt(): void {
    this.code.push(0x5d);
  }
  f32Sqrt(): void {
    this.code.push(0x91);
  }
  f32Add(): void {
    this.code.push(0x92);
  }
  f32Mul(): void {
    this.code.push(0x94);
  }
  f32Div(): void {
    this.code.push(0x95);
  }

  private simd(op: number): void {
    this.code.push(0xfd);
    this.code.u32(op);
  }
  private simdMem(op: number, off: number, align: number): void {
    this.simd(op);
    this.code.u32(align);
    this.code.u32(off);
  }

  v128Load(off = 0, align = 2): void {
    this.simdMem(0x00, off, align);
  }
  v128Load8x8S(off = 0, align = 3): void {
    this.simdMem(0x01, off, align);
  }
  v128Store(off = 0, align = 2): void {
    this.simdMem(0x0b, off, align);
  }
  v128Zero(): void {
    this.simd(0x0c);
    this.code.push4(0, 0, 0, 0);
    this.code.push4(0, 0, 0, 0);
    this.code.push4(0, 0, 0, 0);
    this.code.push4(0, 0, 0, 0);
  }
  v128F32x4(v: number): void {
    this.simd(0x0c);
    f32Scratch[0] = v;
    const b0 = u8Scratch[0],
      b1 = u8Scratch[1],
      b2 = u8Scratch[2],
      b3 = u8Scratch[3];
    this.code.push4(b0, b1, b2, b3);
    this.code.push4(b0, b1, b2, b3);
    this.code.push4(b0, b1, b2, b3);
    this.code.push4(b0, b1, b2, b3);
  }
  v128I32x4(v: number): void {
    this.simd(0x0c);
    const b0 = v & 0xff,
      b1 = (v >>> 8) & 0xff,
      b2 = (v >>> 16) & 0xff,
      b3 = (v >>> 24) & 0xff;
    this.code.push4(b0, b1, b2, b3);
    this.code.push4(b0, b1, b2, b3);
    this.code.push4(b0, b1, b2, b3);
    this.code.push4(b0, b1, b2, b3);
  }
  shuffle(lanes: readonly number[]): void {
    this.simd(0x0d);
    for (let i = 0; i < 16; i++) this.code.push(lanes[i]);
  }
  f32x4Splat(): void {
    this.simd(0x13);
  }
  f32x4Extract(lane: number): void {
    this.simd(0x1f);
    this.code.push(lane);
  }
  f32x4Nearest(): void {
    this.simd(0x6a);
  }
  i16x8NarrowI32x4S(): void {
    this.simd(0x85);
  }
  i32x4Shl(): void {
    this.simd(0xab);
  }
  i32x4Add(): void {
    this.simd(0xae);
  }
  i32x4DotI16x8S(): void {
    this.simd(0xba);
  }
  f32x4Abs(): void {
    this.simd(0xe0);
  }
  f32x4Neg(): void {
    this.simd(0xe1);
  }
  f32x4Add(): void {
    this.simd(0xe4);
  }
  f32x4Sub(): void {
    this.simd(0xe5);
  }
  f32x4Mul(): void {
    this.simd(0xe6);
  }
  f32x4Div(): void {
    this.simd(0xe7);
  }
  f32x4Pmin(): void {
    this.simd(0xea);
  }
  f32x4Pmax(): void {
    this.simd(0xeb);
  }
  i32x4TruncSatF32x4S(): void {
    this.simd(0xf8);
  }
  f32x4ConvertI32x4S(): void {
    this.simd(0xfa);
  }

  emitExpF32x4(xTmp: number, kTmp: number, rTmp: number): void {
    this.v128F32x4(-40.0);
    this.f32x4Pmax();
    this.v128F32x4(40.0);
    this.f32x4Pmin();
    this.tee(xTmp);

    this.v128F32x4(1.4426950408889634);
    this.f32x4Mul();
    this.f32x4Nearest();
    this.set(kTmp);

    this.get(xTmp);
    this.get(kTmp);
    this.v128F32x4(0.693359375);
    this.f32x4Mul();
    this.f32x4Sub();
    this.get(kTmp);
    this.v128F32x4(-2.1219444e-4);
    this.f32x4Mul();
    this.f32x4Sub();
    this.set(rTmp);

    this.v128F32x4(0.008333333767950535);
    this.get(rTmp);
    this.f32x4Mul();
    this.v128F32x4(0.0416666679084301);
    this.f32x4Add();
    this.get(rTmp);
    this.f32x4Mul();
    this.v128F32x4(0.1666666716337204);
    this.f32x4Add();
    this.get(rTmp);
    this.f32x4Mul();
    this.v128F32x4(0.5);
    this.f32x4Add();
    this.get(rTmp);
    this.f32x4Mul();
    this.v128F32x4(1.0);
    this.f32x4Add();
    this.get(rTmp);
    this.f32x4Mul();
    this.v128F32x4(1.0);
    this.f32x4Add();

    this.get(kTmp);
    this.i32x4TruncSatF32x4S();
    this.v128I32x4(127);
    this.i32x4Add();
    this.i32(23);
    this.i32x4Shl();
    this.f32x4Mul();
  }

  emitSiluFromLocal(xLocal: number, xTmp: number, kTmp: number, rTmp: number): void {
    this.get(xLocal);
    this.v128F32x4(1.0);
    this.get(xLocal);
    this.f32x4Neg();
    this.emitExpF32x4(xTmp, kTmp, rTmp);
    this.f32x4Add();
    this.f32x4Div();
  }

  emitSigmoidStack(xTmp: number, kTmp: number, rTmp: number): void {
    this.f32x4Neg();
    this.emitExpF32x4(xTmp, kTmp, rTmp);
    this.v128F32x4(1.0);
    this.f32x4Add();
    this.set(xTmp);
    this.v128F32x4(1.0);
    this.get(xTmp);
    this.f32x4Div();
  }

  emitTanhStack(xTmp: number, kTmp: number, rTmp: number): void {
    this.v128F32x4(-2.0);
    this.f32x4Mul();
    this.emitExpF32x4(xTmp, kTmp, rTmp);
    this.v128F32x4(1.0);
    this.f32x4Add();
    this.set(xTmp);
    this.v128F32x4(2.0);
    this.get(xTmp);
    this.f32x4Div();
    this.v128F32x4(1.0);
    this.f32x4Sub();
  }

  emitHsum4I32x4(a0: number, a1: number, a2: number, a3: number, s01: number, s23: number): void {
    this.get(a0);
    this.get(a1);
    this.shuffle(SHUF_0145);
    this.get(a0);
    this.get(a1);
    this.shuffle(SHUF_2367);
    this.i32x4Add();
    this.set(s01);

    this.get(a2);
    this.get(a3);
    this.shuffle(SHUF_0145);
    this.get(a2);
    this.get(a3);
    this.shuffle(SHUF_2367);
    this.i32x4Add();
    this.set(s23);

    this.get(s01);
    this.get(s23);
    this.shuffle(SHUF_0246);
    this.get(s01);
    this.get(s23);
    this.shuffle(SHUF_1357);
    this.i32x4Add();
  }

  emitHsumF32x4(vLocal: number): void {
    this.get(vLocal);
    this.get(vLocal);
    this.shuffle(SHUF_2301);
    this.get(vLocal);
    this.f32x4Add();
    this.tee(vLocal);
    this.get(vLocal);
    this.get(vLocal);
    this.shuffle(SHUF_1032);
    this.f32x4Add();
    this.f32x4Extract(0);
  }

  emitHmaxF32x4(vLocal: number): void {
    this.get(vLocal);
    this.get(vLocal);
    this.shuffle(SHUF_2301);
    this.get(vLocal);
    this.f32x4Pmax();
    this.tee(vLocal);
    this.get(vLocal);
    this.get(vLocal);
    this.shuffle(SHUF_1032);
    this.f32x4Pmax();
    this.f32x4Extract(0);
  }
}

// ============================================================================
// WASM Module Compilation (~10 KB compact binary, < 4 ms cold compile!)
// ============================================================================

interface WasmFnSpec {
  params: number[];
  results: number[];
  exportName?: string;
  build: (f: FuncEmitter, fnIds: Record<string, number>) => void;
}

function buildStreamCrnnWasmBytes(): Uint8Array {
  const RING_POS_GLOBAL = 0;

  const fnDefs: Array<{ name: string; spec: WasmFnSpec }> = [];
  const fnIds: Record<string, number> = {};
  const addFn = (name: string, spec: WasmFnSpec): void => {
    fnIds[name] = fnDefs.length;
    fnDefs.push({ name, spec });
  };

  const emit2x4I16Step = (
    f: FuncEmitter,
    ap0: number,
    ap1: number,
    wp: number,
    a0: number,
    a1: number,
    wv: number,
    c00: number,
    c01: number,
    c02: number,
    c03: number,
    c10: number,
    c11: number,
    c12: number,
    c13: number,
    aOff: number,
    wOff: number,
  ) => {
    f.get(ap0);
    f.v128Load(aOff);
    f.set(a0);
    f.get(ap1);
    f.v128Load(aOff);
    f.set(a1);

    f.get(wp);
    f.v128Load(wOff);
    f.set(wv);
    f.get(c00);
    f.get(a0);
    f.get(wv);
    f.i32x4DotI16x8S();
    f.i32x4Add();
    f.set(c00);
    f.get(c10);
    f.get(a1);
    f.get(wv);
    f.i32x4DotI16x8S();
    f.i32x4Add();
    f.set(c10);

    f.get(wp);
    f.v128Load(wOff + 16);
    f.set(wv);
    f.get(c01);
    f.get(a0);
    f.get(wv);
    f.i32x4DotI16x8S();
    f.i32x4Add();
    f.set(c01);
    f.get(c11);
    f.get(a1);
    f.get(wv);
    f.i32x4DotI16x8S();
    f.i32x4Add();
    f.set(c11);

    f.get(wp);
    f.v128Load(wOff + 32);
    f.set(wv);
    f.get(c02);
    f.get(a0);
    f.get(wv);
    f.i32x4DotI16x8S();
    f.i32x4Add();
    f.set(c02);
    f.get(c12);
    f.get(a1);
    f.get(wv);
    f.i32x4DotI16x8S();
    f.i32x4Add();
    f.set(c12);

    f.get(wp);
    f.v128Load(wOff + 48);
    f.set(wv);
    f.get(c03);
    f.get(a0);
    f.get(wv);
    f.i32x4DotI16x8S();
    f.i32x4Add();
    f.set(c03);
    f.get(c13);
    f.get(a1);
    f.get(wv);
    f.i32x4DotI16x8S();
    f.i32x4Add();
    f.set(c13);
  };

  // 0. f32_quant_from_max_i16(src_f32, dst_i16, count, max_abs) -> f32 scale
  // Single-pass quantizer when caller already tracked max_abs (skips redundant read pass!)
  addFn('f32_quant_from_max_i16', {
    params: [VAL_I32, VAL_I32, VAL_I32, VAL_F32],
    results: [VAL_F32],
    build(f) {
      const [src, dst, count, maxAbs] = [0, 1, 2, 3];
      const p = f.local(VAL_I32),
        endP = f.local(VAL_I32),
        dp = f.local(VAL_I32);
      const invV = f.local(VAL_V128);

      f.get(maxAbs);
      f.f32(1e-12);
      f.f32Lt();
      f.ifVoid();
      f.get(dst);
      f.i32(0);
      f.get(count);
      f.i32(1);
      f.i32Shl();
      f.memFill();
      f.f32(0.0);
      f.return_();
      f.end();

      f.f32(QUANT_MAX_I16);
      f.get(maxAbs);
      f.f32Div();
      f.f32x4Splat();
      f.set(invV);
      f.get(src);
      f.set(p);
      f.get(src);
      f.get(count);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.set(endP);
      f.get(dst);
      f.set(dp);
      f.loop();
      f.get(dp);
      f.get(p);
      f.v128Load(0);
      f.get(invV);
      f.f32x4Mul();
      f.f32x4Nearest();
      f.i32x4TruncSatF32x4S();
      f.get(p);
      f.v128Load(16);
      f.get(invV);
      f.f32x4Mul();
      f.f32x4Nearest();
      f.i32x4TruncSatF32x4S();
      f.i16x8NarrowI32x4S();
      f.v128Store(0);
      f.get(dp);
      f.i32(16);
      f.i32Add();
      f.set(dp);
      f.get(p);
      f.i32(32);
      f.i32Add();
      f.tee(p);
      f.get(endP);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(maxAbs);
      f.f32(QUANT_MAX_I16);
      f.f32Div();
    },
  });

  // 1. f32_quant_i16(src_f32, dst_i16, count) -> f32 scale
  addFn('f32_quant_i16', {
    params: [VAL_I32, VAL_I32, VAL_I32],
    results: [VAL_F32],
    build(f, ids) {
      const [src, dst, count] = [0, 1, 2];
      const p = f.local(VAL_I32),
        endP = f.local(VAL_I32);
      const vmax = f.local(VAL_V128);

      f.v128Zero();
      f.set(vmax);
      f.get(src);
      f.set(p);
      f.get(src);
      f.get(count);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.set(endP);
      f.loop();
      f.get(vmax);
      f.get(p);
      f.v128Load(0);
      f.f32x4Abs();
      f.f32x4Pmax();
      f.get(p);
      f.v128Load(16);
      f.f32x4Abs();
      f.f32x4Pmax();
      f.set(vmax);
      f.get(p);
      f.i32(32);
      f.i32Add();
      f.tee(p);
      f.get(endP);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(src);
      f.get(dst);
      f.get(count);
      f.emitHmaxF32x4(vmax);
      f.call(ids.f32_quant_from_max_i16);
    },
  });

  // 2. silu_inplace_max_f32(buf_f32, count) -> f32 max_abs
  // Applies in-place SiLU AND tracks max_abs in ONE pass!
  addFn('silu_inplace_max_f32', {
    params: [VAL_I32, VAL_I32],
    results: [VAL_F32],
    build(f) {
      const [bufPtr, count] = [0, 1];
      const p = f.local(VAL_I32),
        endP = f.local(VAL_I32);
      const val = f.local(VAL_V128),
        vmax = f.local(VAL_V128);
      const xTmp = f.local(VAL_V128),
        kTmp = f.local(VAL_V128),
        rTmp = f.local(VAL_V128);

      f.v128Zero();
      f.set(vmax);
      f.get(bufPtr);
      f.set(p);
      f.get(bufPtr);
      f.get(count);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.set(endP);
      f.loop();
      f.get(p);
      f.v128Load(0);
      f.set(val);
      f.emitSiluFromLocal(val, xTmp, kTmp, rTmp);
      f.set(val);
      f.get(p);
      f.get(val);
      f.v128Store(0);
      f.get(vmax);
      f.get(val);
      f.f32x4Abs();
      f.f32x4Pmax();
      f.set(vmax);
      f.get(p);
      f.i32(16);
      f.i32Add();
      f.tee(p);
      f.get(endP);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.emitHmaxF32x4(vmax);
    },
  });

  // 3. conv1d_w16a16_linear(aBase, xScale, wPtr, wScale, bias, outPtr, F, Cin, Cout, Kf, dil, outRowBytes)
  addFn('conv1d_w16a16_linear', {
    params: [
      VAL_I32,
      VAL_F32,
      VAL_I32,
      VAL_I32,
      VAL_I32,
      VAL_I32,
      VAL_I32,
      VAL_I32,
      VAL_I32,
      VAL_I32,
      VAL_I32,
      VAL_I32,
    ],
    results: [],
    build(f) {
      const [aBase, xScale, wPtr, wScalePtr, biasPtr, outPtr, F, Cin, Cout, Kf, dil, outRowBytes] =
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
      const aRowB = f.local(VAL_I32),
        outRowB2 = f.local(VAL_I32);
      const tapWBytes = f.local(VAL_I32),
        k16WBytes = f.local(VAL_I32),
        hasK8 = f.local(VAL_I32);
      const n4WBytes = f.local(VAL_I32),
        halfDil = f.local(VAL_I32);
      const n = f.local(VAL_I32),
        freq = f.local(VAL_I32),
        kf = f.local(VAL_I32),
        srcF0 = f.local(VAL_I32);
      const wBlock = f.local(VAL_I32),
        wp = f.local(VAL_I32),
        wpEnd = f.local(VAL_I32);
      const ap0 = f.local(VAL_I32),
        ap1 = f.local(VAL_I32),
        op0 = f.local(VAL_I32),
        op1 = f.local(VAL_I32);

      const c00 = f.local(VAL_V128),
        c01 = f.local(VAL_V128),
        c02 = f.local(VAL_V128),
        c03 = f.local(VAL_V128);
      const c10 = f.local(VAL_V128),
        c11 = f.local(VAL_V128),
        c12 = f.local(VAL_V128),
        c13 = f.local(VAL_V128);
      const a0 = f.local(VAL_V128),
        a1 = f.local(VAL_V128),
        wv = f.local(VAL_V128);

      f.get(Cin);
      f.i32(1);
      f.i32Shl();
      f.set(aRowB);
      f.get(outRowBytes);
      f.i32(1);
      f.i32Shl();
      f.set(outRowB2);
      f.get(Cin);
      f.i32(3);
      f.i32Shl();
      f.tee(tapWBytes);
      f.get(Kf);
      f.i32Mul();
      f.set(n4WBytes);
      f.get(Cin);
      f.i32(4);
      f.i32ShrU();
      f.i32(7);
      f.i32Shl();
      f.set(k16WBytes);
      f.get(Cin);
      f.i32(8);
      f.i32And();
      f.set(hasK8);
      f.get(Kf);
      f.i32(1);
      f.i32ShrU();
      f.get(dil);
      f.i32Mul();
      f.set(halfDil);

      f.i32(0);
      f.set(n);
      f.get(wPtr);
      f.set(wBlock);
      f.loop();
      f.i32(0);
      f.set(freq);
      f.get(outPtr);
      f.get(n);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.tee(op0);
      f.get(outRowBytes);
      f.i32Add();
      f.set(op1);

      f.loop();
      f.v128Zero();
      f.set(c00);
      f.v128Zero();
      f.set(c01);
      f.v128Zero();
      f.set(c02);
      f.v128Zero();
      f.set(c03);
      f.v128Zero();
      f.set(c10);
      f.v128Zero();
      f.set(c11);
      f.v128Zero();
      f.set(c12);
      f.v128Zero();
      f.set(c13);

      f.get(wBlock);
      f.set(wp);
      f.get(freq);
      f.get(halfDil);
      f.i32Sub();
      f.set(srcF0);
      f.i32(0);
      f.set(kf);
      f.loop();
      f.get(srcF0);
      f.i32(1);
      f.i32Add();
      f.i32(0);
      f.i32GeS();
      f.get(srcF0);
      f.get(F);
      f.i32LtS();
      f.i32And();
      f.ifVoid();
      f.get(aBase);
      f.get(srcF0);
      f.get(aRowB);
      f.i32Mul();
      f.i32Add();
      f.tee(ap0);
      f.get(aRowB);
      f.i32Add();
      f.set(ap1);
      f.get(wp);
      f.get(k16WBytes);
      f.i32Add();
      f.set(wpEnd);

      f.loop();
      emit2x4I16Step(f, ap0, ap1, wp, a0, a1, wv, c00, c01, c02, c03, c10, c11, c12, c13, 0, 0);
      emit2x4I16Step(f, ap0, ap1, wp, a0, a1, wv, c00, c01, c02, c03, c10, c11, c12, c13, 16, 64);
      f.get(ap0);
      f.i32(32);
      f.i32Add();
      f.set(ap0);
      f.get(ap1);
      f.i32(32);
      f.i32Add();
      f.set(ap1);
      f.get(wp);
      f.i32(128);
      f.i32Add();
      f.tee(wp);
      f.get(wpEnd);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(hasK8);
      f.ifVoid();
      emit2x4I16Step(f, ap0, ap1, wp, a0, a1, wv, c00, c01, c02, c03, c10, c11, c12, c13, 0, 0);
      f.get(wp);
      f.i32(64);
      f.i32Add();
      f.set(wp);
      f.end();
      f.else_();
      f.get(wp);
      f.get(tapWBytes);
      f.i32Add();
      f.set(wp);
      f.end();

      f.get(srcF0);
      f.get(dil);
      f.i32Add();
      f.set(srcF0);
      f.get(kf);
      f.i32(1);
      f.i32Add();
      f.tee(kf);
      f.get(Kf);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(xScale);
      f.f32x4Splat();
      f.get(wScalePtr);
      f.get(n);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.v128Load(0);
      f.f32x4Mul();
      f.set(a0);
      f.get(biasPtr);
      f.get(n);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.v128Load(0);
      f.set(a1);

      f.get(op0);
      f.emitHsum4I32x4(c00, c01, c02, c03, wv, c00);
      f.f32x4ConvertI32x4S();
      f.get(a0);
      f.f32x4Mul();
      f.get(a1);
      f.f32x4Add();
      f.v128Store(0);

      f.get(op1);
      f.emitHsum4I32x4(c10, c11, c12, c13, wv, c01);
      f.f32x4ConvertI32x4S();
      f.get(a0);
      f.f32x4Mul();
      f.get(a1);
      f.f32x4Add();
      f.v128Store(0);

      f.get(op0);
      f.get(outRowB2);
      f.i32Add();
      f.set(op0);
      f.get(op1);
      f.get(outRowB2);
      f.i32Add();
      f.set(op1);
      f.get(freq);
      f.i32(2);
      f.i32Add();
      f.tee(freq);
      f.get(F);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(wBlock);
      f.get(n4WBytes);
      f.i32Add();
      f.set(wBlock);
      f.get(n);
      f.i32(4);
      f.i32Add();
      f.tee(n);
      f.get(Cout);
      f.i32LtU();
      f.brIf(0);
      f.end();
    },
  });

  // 4. conv2a_w16a16_linear(outHPtr) — compact dt=0..2 loop reading MEM.dtPtrs / MEM.dtScales!
  addFn('conv2a_w16a16_linear', {
    params: [VAL_I32],
    results: [],
    build(f) {
      const outPtr = 0;
      const n = f.local(VAL_I32),
        freq = f.local(VAL_I32),
        dt = f.local(VAL_I32),
        kf = f.local(VAL_I32);
      const wBlock = f.local(VAL_I32),
        wp = f.local(VAL_I32);
      const ap0 = f.local(VAL_I32),
        ap1 = f.local(VAL_I32),
        op0 = f.local(VAL_I32);

      const c00 = f.local(VAL_V128),
        c01 = f.local(VAL_V128),
        c02 = f.local(VAL_V128),
        c03 = f.local(VAL_V128);
      const c10 = f.local(VAL_V128),
        c11 = f.local(VAL_V128),
        c12 = f.local(VAL_V128),
        c13 = f.local(VAL_V128);
      const a0 = f.local(VAL_V128),
        a1 = f.local(VAL_V128),
        wv = f.local(VAL_V128);
      const f0 = f.local(VAL_V128),
        f1 = f.local(VAL_V128);
      const t0 = f.local(VAL_V128),
        t1 = f.local(VAL_V128);

      f.i32(0);
      f.set(n);
      f.i32(MEM.conv2aW);
      f.set(wBlock);
      f.loop();
      f.i32(0);
      f.set(freq);
      f.get(outPtr);
      f.get(n);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.set(op0);

      f.loop();
      f.v128Zero();
      f.set(f0);
      f.v128Zero();
      f.set(f1);
      f.get(wBlock);
      f.set(wp);

      f.i32(0);
      f.set(dt);
      f.loop(); // dt = 0..2
      f.v128Zero();
      f.set(c00);
      f.v128Zero();
      f.set(c01);
      f.v128Zero();
      f.set(c02);
      f.v128Zero();
      f.set(c03);
      f.v128Zero();
      f.set(c10);
      f.v128Zero();
      f.set(c11);
      f.v128Zero();
      f.set(c12);
      f.v128Zero();
      f.set(c13);

      f.i32(MEM.dtPtrs);
      f.get(dt);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.i32Load(0);
      f.get(freq);
      f.i32(1);
      f.i32Sub();
      f.i32(6);
      f.i32Shl();
      f.i32Add();
      f.set(ap0);
      f.i32(0);
      f.set(kf);
      f.loop(); // kf = 0..2, Cin = 32 (4x8 unrolled cleanly once!)
      f.get(ap0);
      f.i32(64);
      f.i32Add();
      f.set(ap1);
      emit2x4I16Step(f, ap0, ap1, wp, a0, a1, wv, c00, c01, c02, c03, c10, c11, c12, c13, 0, 0);
      emit2x4I16Step(f, ap0, ap1, wp, a0, a1, wv, c00, c01, c02, c03, c10, c11, c12, c13, 16, 64);
      emit2x4I16Step(f, ap0, ap1, wp, a0, a1, wv, c00, c01, c02, c03, c10, c11, c12, c13, 32, 128);
      emit2x4I16Step(f, ap0, ap1, wp, a0, a1, wv, c00, c01, c02, c03, c10, c11, c12, c13, 48, 192);
      f.get(ap0);
      f.i32(64);
      f.i32Add();
      f.set(ap0);
      f.get(wp);
      f.i32(256);
      f.i32Add();
      f.set(wp);
      f.get(kf);
      f.i32(1);
      f.i32Add();
      f.tee(kf);
      f.i32(3);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.i32(MEM.dtScales);
      f.get(dt);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.f32Load(0);
      f.f32x4Splat();
      f.set(wv);
      f.get(f0);
      f.emitHsum4I32x4(c00, c01, c02, c03, t0, t1);
      f.f32x4ConvertI32x4S();
      f.get(wv);
      f.f32x4Mul();
      f.f32x4Add();
      f.set(f0);

      f.get(f1);
      f.emitHsum4I32x4(c10, c11, c12, c13, t0, t1);
      f.f32x4ConvertI32x4S();
      f.get(wv);
      f.f32x4Mul();
      f.f32x4Add();
      f.set(f1);

      f.get(dt);
      f.i32(1);
      f.i32Add();
      f.tee(dt);
      f.i32(3);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.i32(MEM.conv2aS);
      f.get(n);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.v128Load(0);
      f.set(a0);
      f.i32(MEM.conv2aB);
      f.get(n);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.v128Load(0);
      f.set(a1);

      f.get(op0);
      f.get(f0);
      f.get(a0);
      f.f32x4Mul();
      f.get(a1);
      f.f32x4Add();
      f.v128Store(0);
      f.get(op0);
      f.get(f1);
      f.get(a0);
      f.f32x4Mul();
      f.get(a1);
      f.f32x4Add();
      f.v128Store(256);

      f.get(op0);
      f.i32(512);
      f.i32Add();
      f.set(op0);
      f.get(freq);
      f.i32(2);
      f.i32Add();
      f.tee(freq);
      f.i32(F_MID);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(wBlock);
      f.i32(2304);
      f.i32Add();
      f.set(wBlock);
      f.get(n);
      f.i32(4);
      f.i32Add();
      f.tee(n);
      f.i32(64);
      f.i32LtU();
      f.brIf(0);
      f.end();
    },
  });

  // 5. silu_add_maxpool_192x32(conv1b_linear_ptr, res_ptr, out_pool_ptr) -> f32 max_abs
  addFn('silu_add_maxpool_192x32', {
    params: [VAL_I32, VAL_I32, VAL_I32],
    results: [VAL_F32],
    build(f) {
      const [linPtr, resPtr, outPtr] = [0, 1, 2];
      const freq = f.local(VAL_I32),
        cb = f.local(VAL_I32);
      const r0Off = f.local(VAL_I32),
        r1Off = f.local(VAL_I32),
        outOff = f.local(VAL_I32);
      const val = f.local(VAL_V128),
        y0 = f.local(VAL_V128),
        vmax = f.local(VAL_V128);
      const xTmp = f.local(VAL_V128),
        kTmp = f.local(VAL_V128),
        rTmp = f.local(VAL_V128);

      f.v128Zero();
      f.set(vmax);
      f.i32(0);
      f.set(freq);
      f.loop();
      f.get(freq);
      f.i32(7);
      f.i32Shl();
      f.set(outOff);
      f.get(outOff);
      f.i32(1);
      f.i32Shl();
      f.tee(r0Off);
      f.i32(128);
      f.i32Add();
      f.set(r1Off);

      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(linPtr);
      f.get(r0Off);
      f.i32Add();
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.set(val);
      f.get(resPtr);
      f.get(r0Off);
      f.i32Add();
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.emitSiluFromLocal(val, xTmp, kTmp, rTmp);
      f.f32x4Add();
      f.set(y0);

      f.get(linPtr);
      f.get(r1Off);
      f.i32Add();
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.set(val);
      f.get(y0);
      f.get(resPtr);
      f.get(r1Off);
      f.i32Add();
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.emitSiluFromLocal(val, xTmp, kTmp, rTmp);
      f.f32x4Add();
      f.f32x4Pmax();
      f.set(val);

      f.get(outPtr);
      f.get(outOff);
      f.i32Add();
      f.get(cb);
      f.i32Add();
      f.get(val);
      f.v128Store(0);
      f.get(vmax);
      f.get(val);
      f.f32x4Abs();
      f.f32x4Pmax();
      f.set(vmax);

      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(128);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(freq);
      f.i32(1);
      f.i32Add();
      f.tee(freq);
      f.i32(F_MID);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.emitHmaxF32x4(vmax);
    },
  });

  // 6. silu_mean_96x64(buf_f32, mean_out)
  addFn('silu_mean_96x64', {
    params: [VAL_I32, VAL_I32],
    results: [],
    build(f) {
      const [bufPtr, meanPtr] = [0, 1];
      const freq = f.local(VAL_I32),
        cb = f.local(VAL_I32),
        bp = f.local(VAL_I32);
      const val = f.local(VAL_V128),
        xTmp = f.local(VAL_V128),
        kTmp = f.local(VAL_V128),
        rTmp = f.local(VAL_V128);

      f.get(meanPtr);
      f.i32(0);
      f.i32(256);
      f.memFill();
      f.get(bufPtr);
      f.set(bp);
      f.i32(0);
      f.set(freq);
      f.loop();
      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(bp);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.set(val);
      f.emitSiluFromLocal(val, xTmp, kTmp, rTmp);
      f.set(val);
      f.get(bp);
      f.get(cb);
      f.i32Add();
      f.get(val);
      f.v128Store(0);
      f.get(meanPtr);
      f.get(cb);
      f.i32Add();
      f.get(meanPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(val);
      f.f32x4Add();
      f.v128Store(0);
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(256);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.get(bp);
      f.i32(256);
      f.i32Add();
      f.set(bp);
      f.get(freq);
      f.i32(1);
      f.i32Add();
      f.tee(freq);
      f.i32(F_MID);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.v128F32x4(1.0 / F_MID);
      f.set(val);
      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(meanPtr);
      f.get(cb);
      f.i32Add();
      f.get(meanPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(val);
      f.f32x4Mul();
      f.v128Store(0);
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(256);
      f.i32LtU();
      f.brIf(0);
      f.end();
    },
  });

  // 7. sigmoid_gate_add_88(logits_out, local_ptr, gate_f32) — in-place sigmoid(logits + gate * local)
  addFn('sigmoid_gate_add_88', {
    params: [VAL_I32, VAL_I32, VAL_F32],
    results: [],
    build(f) {
      const [outPtr, locPtr, gate] = [0, 1, 2];
      const cb = f.local(VAL_I32);
      const gV = f.local(VAL_V128);
      const xTmp = f.local(VAL_V128),
        kTmp = f.local(VAL_V128),
        rTmp = f.local(VAL_V128);

      f.get(gate);
      f.f32x4Splat();
      f.set(gV);
      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(outPtr);
      f.get(cb);
      f.i32Add();
      f.get(outPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(gV);
      f.get(locPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.f32x4Mul();
      f.f32x4Add();
      f.emitSigmoidStack(xTmp, kTmp, rTmp);
      f.v128Store(0);
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(NUM_KEYS * 4);
      f.i32LtU();
      f.brIf(0);
      f.end();
    },
  });

  // 8. sigmoid_scalar(x: f32) -> f32
  addFn('sigmoid_scalar', {
    params: [VAL_F32],
    results: [VAL_F32],
    build(f) {
      const xTmp = f.local(VAL_V128),
        kTmp = f.local(VAL_V128),
        rTmp = f.local(VAL_V128);
      f.get(0);
      f.f32x4Splat();
      f.emitSigmoidStack(xTmp, kTmp, rTmp);
      f.f32x4Extract(0);
    },
  });

  // 9. gemv_w8a16_n8(x_i16, x_scale, w_ptr, w_scale_ptr, bias_ptr_or_0, out_f32, M, K)
  addFn('gemv_w8a16_n8', {
    params: [VAL_I32, VAL_F32, VAL_I32, VAL_I32, VAL_I32, VAL_I32, VAL_I32, VAL_I32],
    results: [],
    build(f) {
      const [xPtr, xScale, wPtr, wScalePtr, biasPtr, outPtr, M, K] = [0, 1, 2, 3, 4, 5, 6, 7];
      const m = f.local(VAL_I32),
        xp = f.local(VAL_I32),
        wp = f.local(VAL_I32),
        wpEnd = f.local(VAL_I32);
      const k16BytesW = f.local(VAL_I32),
        hasK8 = f.local(VAL_I32);
      const c = Array.from({ length: 8 }, () => f.local(VAL_V128));
      const xv = f.local(VAL_V128),
        xsV = f.local(VAL_V128);
      const t0 = f.local(VAL_V128),
        t1 = f.local(VAL_V128);

      f.get(xScale);
      f.f32x4Splat();
      f.set(xsV);
      f.get(K);
      f.i32(4);
      f.i32ShrU();
      f.i32(7);
      f.i32Shl();
      f.set(k16BytesW);
      f.get(K);
      f.i32(8);
      f.i32And();
      f.set(hasK8);
      f.get(wPtr);
      f.set(wp);
      f.i32(0);
      f.set(m);

      const emitStep = (xOff: number, wOff: number) => {
        f.get(xp);
        f.v128Load(xOff);
        f.set(xv);
        for (let j = 0; j < 8; j++) {
          f.get(c[j]);
          f.get(xv);
          f.get(wp);
          f.v128Load8x8S(wOff + j * 8);
          f.i32x4DotI16x8S();
          f.i32x4Add();
          f.set(c[j]);
        }
      };

      const emitStore4 = (cBase: number, byteOff: number) => {
        f.emitHsum4I32x4(c[cBase], c[cBase + 1], c[cBase + 2], c[cBase + 3], t0, t1);
        f.f32x4ConvertI32x4S();
        f.get(xsV);
        f.get(wScalePtr);
        f.get(m);
        f.i32(2);
        f.i32Shl();
        f.i32Add();
        f.v128Load(byteOff);
        f.f32x4Mul();
        f.f32x4Mul();
        f.set(t0);
        f.get(biasPtr);
        f.ifVoid();
        f.get(t0);
        f.get(biasPtr);
        f.get(m);
        f.i32(2);
        f.i32Shl();
        f.i32Add();
        f.v128Load(byteOff);
        f.f32x4Add();
        f.set(t0);
        f.end();
        f.get(outPtr);
        f.get(m);
        f.i32(2);
        f.i32Shl();
        f.i32Add();
        f.get(t0);
        f.v128Store(byteOff);
      };

      f.loop();
      f.get(xPtr);
      f.set(xp);
      f.get(wp);
      f.get(k16BytesW);
      f.i32Add();
      f.set(wpEnd);
      for (let j = 0; j < 8; j++) {
        f.v128Zero();
        f.set(c[j]);
      }

      f.loop();
      emitStep(0, 0);
      emitStep(16, 64);
      f.get(xp);
      f.i32(32);
      f.i32Add();
      f.set(xp);
      f.get(wp);
      f.i32(128);
      f.i32Add();
      f.tee(wp);
      f.get(wpEnd);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(hasK8);
      f.ifVoid();
      emitStep(0, 0);
      f.get(wp);
      f.i32(64);
      f.i32Add();
      f.set(wp);
      f.end();

      emitStore4(0, 0);
      emitStore4(4, 16);

      f.get(m);
      f.i32(8);
      f.i32Add();
      f.tee(m);
      f.get(M);
      f.i32LtU();
      f.brIf(0);
      f.end();
    },
  });

  // 10. dot_f32(a_ptr, b_ptr, count) -> f32
  addFn('dot_f32', {
    params: [VAL_I32, VAL_I32, VAL_I32],
    results: [VAL_F32],
    build(f) {
      const [aPtr, bPtr, count] = [0, 1, 2];
      const ap = f.local(VAL_I32),
        bp = f.local(VAL_I32),
        endP = f.local(VAL_I32);
      const acc = f.local(VAL_V128);

      f.v128Zero();
      f.set(acc);
      f.get(aPtr);
      f.set(ap);
      f.get(bPtr);
      f.set(bp);
      f.get(aPtr);
      f.get(count);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.set(endP);
      f.loop();
      f.get(acc);
      f.get(ap);
      f.v128Load(0);
      f.get(bp);
      f.v128Load(0);
      f.f32x4Mul();
      f.f32x4Add();
      f.set(acc);
      f.get(bp);
      f.i32(16);
      f.i32Add();
      f.set(bp);
      f.get(ap);
      f.i32(16);
      f.i32Add();
      f.tee(ap);
      f.get(endP);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.emitHsumF32x4(acc);
    },
  });

  // 11. conv1a_f32_linear(x0, x1, x2, out_f32)
  addFn('conv1a_f32_linear', {
    params: [VAL_I32, VAL_I32, VAL_I32, VAL_I32],
    results: [],
    build(f) {
      const [x0, x1, x2, outPtr] = [0, 1, 2, 3];
      const freq = f.local(VAL_I32),
        df = f.local(VAL_I32),
        sf = f.local(VAL_I32);
      const wp = f.local(VAL_I32),
        op = f.local(VAL_I32);
      const v = Array.from({ length: 8 }, () => f.local(VAL_V128));
      const sV = f.local(VAL_V128);

      const emitDtTap = (xParam: number, dtIdx: number) => {
        f.i32(MEM.conv1aW + dtIdx * 768);
        f.get(df);
        f.i32(8);
        f.i32Shl();
        f.i32Add();
        f.set(wp);

        f.get(xParam);
        f.get(sf);
        f.i32(2);
        f.i32Shl();
        f.i32Add();
        f.f32Load(0);
        f.f32x4Splat();
        f.set(sV);
        for (let i = 0; i < 8; i++) {
          f.get(v[i]);
          f.get(sV);
          f.get(wp);
          f.v128Load(i * 16);
          f.f32x4Mul();
          f.f32x4Add();
          f.set(v[i]);
        }
        f.get(xParam);
        f.get(sf);
        f.i32(2);
        f.i32Shl();
        f.i32Add();
        f.f32Load(768);
        f.f32x4Splat();
        f.set(sV);
        for (let i = 0; i < 8; i++) {
          f.get(v[i]);
          f.get(sV);
          f.get(wp);
          f.v128Load(128 + i * 16);
          f.f32x4Mul();
          f.f32x4Add();
          f.set(v[i]);
        }
      };

      f.i32(0);
      f.set(freq);
      f.get(outPtr);
      f.set(op);
      f.loop();
      for (let i = 0; i < 8; i++) {
        f.i32(MEM.conv1aB);
        f.v128Load(i * 16);
        f.set(v[i]);
      }
      f.i32(0);
      f.set(df);
      f.loop();
      f.get(freq);
      f.get(df);
      f.i32Add();
      f.i32(1);
      f.i32Sub();
      f.tee(sf);
      f.i32(F_IN);
      f.i32LtU();
      f.ifVoid();
      emitDtTap(x0, 0);
      emitDtTap(x1, 1);
      emitDtTap(x2, 2);
      f.end();
      f.get(df);
      f.i32(1);
      f.i32Add();
      f.tee(df);
      f.i32(3);
      f.i32LtU();
      f.brIf(0);
      f.end();

      for (let i = 0; i < 8; i++) {
        f.get(op);
        f.get(v[i]);
        f.v128Store(i * 16);
      }
      f.get(op);
      f.i32(128);
      f.i32Add();
      f.set(op);
      f.get(freq);
      f.i32(1);
      f.i32Add();
      f.tee(freq);
      f.i32(F_IN);
      f.i32LtU();
      f.brIf(0);
      f.end();
    },
  });

  // 12. se_residual_f32(h_f32, fuse_f32, mean_f32, se1_w, se1_b, se2_w, se2_b, spec_ctx_or_0) -> f32 max_abs(h)
  addFn('se_residual_f32', {
    params: [VAL_I32, VAL_I32, VAL_I32, VAL_I32, VAL_I32, VAL_I32, VAL_I32, VAL_I32],
    results: [VAL_F32],
    build(f, ids) {
      const [hPtr, fusePtr, meanPtr, se1W, se1B, se2W, se2B, specPtr] = [0, 1, 2, 3, 4, 5, 6, 7];
      const i = f.local(VAL_I32),
        freq = f.local(VAL_I32),
        cb = f.local(VAL_I32);
      const hp = f.local(VAL_I32),
        fp = f.local(VAL_I32);
      const val = f.local(VAL_V128),
        vmax = f.local(VAL_V128);
      const xTmp = f.local(VAL_V128),
        kTmp = f.local(VAL_V128),
        rTmp = f.local(VAL_V128);

      f.i32(0);
      f.set(i);
      f.loop();
      f.i32(MEM.seMid);
      f.get(i);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.get(se1W);
      f.get(i);
      f.i32(8);
      f.i32Shl();
      f.i32Add();
      f.get(meanPtr);
      f.i32(64);
      f.call(ids.dot_f32);
      f.get(se1B);
      f.get(i);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.f32Load(0);
      f.f32Add();
      f.f32Store(0);
      f.get(i);
      f.i32(1);
      f.i32Add();
      f.tee(i);
      f.i32(16);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.i32(MEM.seMid);
      f.i32(16);
      f.call(ids.silu_inplace_max_f32);
      f.drop();

      f.i32(0);
      f.set(i);
      f.loop();
      f.i32(MEM.seGate);
      f.get(i);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.get(se2W);
      f.get(i);
      f.i32(6);
      f.i32Shl();
      f.i32Add();
      f.i32(MEM.seMid);
      f.i32(16);
      f.call(ids.dot_f32);
      f.get(se2B);
      f.get(i);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.f32Load(0);
      f.f32Add();
      f.f32Store(0);
      f.get(i);
      f.i32(1);
      f.i32Add();
      f.tee(i);
      f.i32(64);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.i32(0);
      f.set(cb);
      f.loop();
      f.i32(MEM.seGate);
      f.get(cb);
      f.i32Add();
      f.i32(MEM.seGate);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.emitSigmoidStack(xTmp, kTmp, rTmp);
      f.v128Store(0);
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(256);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(specPtr);
      f.ifVoid();
      f.get(specPtr);
      f.i32(0);
      f.i32(256);
      f.memFill();
      f.end();

      f.v128Zero();
      f.set(vmax);
      f.get(hPtr);
      f.set(hp);
      f.get(fusePtr);
      f.set(fp);
      f.i32(0);
      f.set(freq);
      f.loop();
      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(hp);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(fp);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.i32(MEM.seGate);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.f32x4Mul();
      f.f32x4Add();
      f.set(val);
      f.get(hp);
      f.get(cb);
      f.i32Add();
      f.get(val);
      f.v128Store(0);
      f.get(vmax);
      f.get(val);
      f.f32x4Abs();
      f.f32x4Pmax();
      f.set(vmax);
      f.get(specPtr);
      f.ifVoid();
      f.get(specPtr);
      f.get(cb);
      f.i32Add();
      f.get(specPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(val);
      f.f32x4Add();
      f.v128Store(0);
      f.end();
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(256);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.get(hp);
      f.i32(256);
      f.i32Add();
      f.set(hp);
      f.get(fp);
      f.i32(256);
      f.i32Add();
      f.set(fp);
      f.get(freq);
      f.i32(1);
      f.i32Add();
      f.tee(freq);
      f.i32(F_MID);
      f.i32LtU();
      f.brIf(0);
      f.end();

      f.get(specPtr);
      f.ifVoid();
      f.v128F32x4(1.0 / F_MID);
      f.set(val);
      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(specPtr);
      f.get(cb);
      f.i32Add();
      f.get(specPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(val);
      f.f32x4Mul();
      f.v128Store(0);
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(256);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.end();

      f.emitHmaxF32x4(vmax);
    },
  });

  // 13. layernorm_silu_256(x_f32, w_f32, b_f32) -> f32 max_abs
  addFn('layernorm_silu_256', {
    params: [VAL_I32, VAL_I32, VAL_I32],
    results: [VAL_F32],
    build(f, ids) {
      const [xPtr, wPtr, bPtr] = [0, 1, 2];
      const cb = f.local(VAL_I32);
      const sumV = f.local(VAL_V128),
        meanV = f.local(VAL_V128),
        invStdV = f.local(VAL_V128),
        diff = f.local(VAL_V128);

      f.v128Zero();
      f.set(sumV);
      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(sumV);
      f.get(xPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.f32x4Add();
      f.set(sumV);
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(1024);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.emitHsumF32x4(sumV);
      f.f32(1.0 / 256.0);
      f.f32Mul();
      f.f32x4Splat();
      f.set(meanV);

      f.v128Zero();
      f.set(sumV);
      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(xPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(meanV);
      f.f32x4Sub();
      f.tee(diff);
      f.get(diff);
      f.f32x4Mul();
      f.get(sumV);
      f.f32x4Add();
      f.set(sumV);
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(1024);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.f32(1.0);
      f.emitHsumF32x4(sumV);
      f.f32(1.0 / 256.0);
      f.f32Mul();
      f.f32(1e-5);
      f.f32Add();
      f.f32Sqrt();
      f.f32Div();
      f.f32x4Splat();
      f.set(invStdV);

      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(xPtr);
      f.get(cb);
      f.i32Add();
      f.get(xPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(meanV);
      f.f32x4Sub();
      f.get(invStdV);
      f.f32x4Mul();
      f.get(wPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.f32x4Mul();
      f.get(bPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.f32x4Add();
      f.v128Store(0);
      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(1024);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.get(xPtr);
      f.i32(256);
      f.call(ids.silu_inplace_max_f32);
    },
  });

  // 14. gru_gates_256(gi_ptr, gh_ptr, b_4x256, h_ptr) -> f32 max_abs(h_new)
  addFn('gru_gates_256', {
    params: [VAL_I32, VAL_I32, VAL_I32, VAL_I32],
    results: [VAL_F32],
    build(f) {
      const [giPtr, ghPtr, bPtr, hPtr] = [0, 1, 2, 3];
      const cb = f.local(VAL_I32);
      const rV = f.local(VAL_V128),
        zV = f.local(VAL_V128),
        nV = f.local(VAL_V128),
        hV = f.local(VAL_V128);
      const vmax = f.local(VAL_V128),
        xTmp = f.local(VAL_V128),
        kTmp = f.local(VAL_V128),
        rTmp = f.local(VAL_V128);

      f.v128Zero();
      f.set(vmax);
      f.i32(0);
      f.set(cb);
      f.loop();
      f.get(giPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.get(ghPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.f32x4Add();
      f.get(bPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.f32x4Add();
      f.emitSigmoidStack(xTmp, kTmp, rTmp);
      f.set(rV);

      f.get(giPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(1024);
      f.get(ghPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(1024);
      f.f32x4Add();
      f.get(bPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(1024);
      f.f32x4Add();
      f.emitSigmoidStack(xTmp, kTmp, rTmp);
      f.set(zV);

      f.get(giPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(2048);
      f.get(bPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(2048);
      f.f32x4Add();
      f.get(rV);
      f.get(ghPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(2048);
      f.get(bPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(3072);
      f.f32x4Add();
      f.f32x4Mul();
      f.f32x4Add();
      f.emitTanhStack(xTmp, kTmp, rTmp);
      f.set(nV);

      f.get(hPtr);
      f.get(cb);
      f.i32Add();
      f.v128Load(0);
      f.set(hV);
      f.get(nV);
      f.get(zV);
      f.get(hV);
      f.get(nV);
      f.f32x4Sub();
      f.f32x4Mul();
      f.f32x4Add();
      f.set(hV);
      f.get(hPtr);
      f.get(cb);
      f.i32Add();
      f.get(hV);
      f.v128Store(0);
      f.get(vmax);
      f.get(hV);
      f.f32x4Abs();
      f.f32x4Pmax();
      f.set(vmax);

      f.get(cb);
      f.i32(16);
      f.i32Add();
      f.tee(cb);
      f.i32(1024);
      f.i32LtU();
      f.brIf(0);
      f.end();
      f.emitHmaxF32x4(vmax);
    },
  });

  // 15. stage1_compute(x0, x1, x2, dst_s1_data_ptr) -> f32 s1_scale
  addFn('stage1_compute', {
    params: [VAL_I32, VAL_I32, VAL_I32, VAL_I32],
    results: [VAL_F32],
    build(f, ids) {
      const [x0, x1, x2, dstS1Data] = [0, 1, 2, 3];
      const sc1a = f.local(VAL_F32);
      const maxAbs = f.local(VAL_F32);

      f.get(x0);
      f.get(x1);
      f.get(x2);
      f.i32(MEM.bufH);
      f.call(ids.conv1a_f32_linear);
      f.i32(MEM.bufH);
      f.i32(F_IN * 32);
      f.call(ids.silu_inplace_max_f32);
      f.set(maxAbs);

      f.i32(MEM.bufH);
      f.i32(MEM.bufQ16A);
      f.i32(F_IN * 32);
      f.get(maxAbs);
      f.call(ids.f32_quant_from_max_i16);
      f.set(sc1a);

      f.i32(MEM.bufQ16A);
      f.get(sc1a);
      f.i32(MEM.conv1bW);
      f.i32(MEM.conv1bS);
      f.i32(MEM.conv1bB);
      f.i32(MEM.bufWork);
      f.i32(F_IN);
      f.i32(32);
      f.i32(32);
      f.i32(3);
      f.i32(1);
      f.i32(32 * 4);
      f.call(ids.conv1d_w16a16_linear);

      f.i32(MEM.bufWork);
      f.i32(MEM.bufH);
      f.i32(MEM.bufH);
      f.call(ids.silu_add_maxpool_192x32);
      f.set(maxAbs);

      f.i32(MEM.bufH);
      f.get(dstS1Data);
      f.i32(F_MID * 32);
      f.get(maxAbs);
      f.call(ids.f32_quant_from_max_i16);
    },
  });

  // 16. reset() (exported)
  addFn('reset', {
    params: [],
    results: [],
    exportName: 'reset',
    build(f) {
      const zeroScale = f.local(VAL_F32);
      f.i32(0);
      f.globalSet(RING_POS_GLOBAL);
      f.i32(MEM.xIn);
      f.i32(0);
      f.i32(2 * F_IN * 4);
      f.memFill();
      f.i32(MEM.xRing);
      f.i32(0);
      f.i32(3 * 2 * F_IN * 4);
      f.memFill();
      f.i32(MEM.hState);
      f.i32(0);
      f.i32(GRU_LAYERS * GRU_HIDDEN * 4);
      f.memFill();
      f.i32(MEM.onsetOut);
      f.i32(0);
      f.i32(NUM_KEYS * 4);
      f.memFill();
      f.i32(MEM.frameOut);
      f.i32(0);
      f.i32(NUM_KEYS * 4);
      f.memFill();
      f.i32(MEM.activityOut);
      f.i32(0);
      f.i32(16);
      f.memFill();

      for (let slot = 0; slot < 3; slot++) {
        f.i32(MEM.s1RingQ16 + slot * S1_SLOT_BYTES);
        f.i32(MEM.s1ZeroQ16);
        f.i32(S1_SLOT_BYTES);
        f.memCopy();
      }
      f.i32(MEM.s1Scale);
      f.f32Load(12);
      f.set(zeroScale);
      for (let slot = 0; slot < 3; slot++) {
        f.i32(MEM.s1Scale);
        f.get(zeroScale);
        f.f32Store(slot * 4);
      }
    },
  });

  // 17. init_zero_cache() (exported)
  addFn('init_zero_cache', {
    params: [],
    results: [],
    exportName: 'init_zero_cache',
    build(f, ids) {
      f.i32(MEM.xRing);
      f.i32(0);
      f.i32(3 * 2 * F_IN * 4);
      f.memFill();
      f.i32(MEM.bufQ16APadLo);
      f.i32(0);
      f.i32(Q16_PAD_ROWS * 64 * 2);
      f.memFill();
      f.i32(MEM.bufQ16APadHi);
      f.i32(0);
      f.i32(Q16_PAD_ROWS * 64 * 2);
      f.memFill();
      f.i32(MEM.s1ZeroQ16);
      f.i32(0);
      f.i32(S1_SLOT_BYTES);
      f.memFill();

      f.i32(MEM.s1Scale);
      f.i32(MEM.xRing);
      f.i32(MEM.xRing);
      f.i32(MEM.xRing);
      f.i32(MEM.s1ZeroQ16 + S1_DATA_OFFSET);
      f.call(ids.stage1_compute);
      f.f32Store(12);
      f.call(ids.reset);
    },
  });

  // 18. step() -> f32 activity_prob (exported)
  addFn('step', {
    params: [],
    results: [VAL_F32],
    exportName: 'step',
    build(f, ids) {
      const xFrameBytes = 2 * F_IN * 4;
      const pos = f.local(VAL_I32);
      const slot0 = f.local(VAL_I32),
        slot1 = f.local(VAL_I32),
        slot2 = f.local(VAL_I32);
      const xPtr0 = f.local(VAL_I32),
        xPtr1 = f.local(VAL_I32),
        xPtr2 = f.local(VAL_I32);
      const i = f.local(VAL_I32);
      const sc = f.local(VAL_F32),
        scCat = f.local(VAL_F32),
        maxA = f.local(VAL_F32);
      const gOn = f.local(VAL_F32),
        gFr = f.local(VAL_F32);

      f.globalGet(RING_POS_GLOBAL);
      f.tee(pos);
      f.set(slot2);
      f.get(pos);
      f.i32(1);
      f.i32Add();
      f.tee(slot0);
      f.i32(3);
      f.i32GeS();
      f.ifVoid();
      f.get(slot0);
      f.i32(3);
      f.i32Sub();
      f.set(slot0);
      f.end();
      f.get(slot0);
      f.i32(1);
      f.i32Add();
      f.tee(slot1);
      f.i32(3);
      f.i32GeS();
      f.ifVoid();
      f.get(slot1);
      f.i32(3);
      f.i32Sub();
      f.set(slot1);
      f.end();
      f.get(slot0);
      f.globalSet(RING_POS_GLOBAL);

      f.i32(MEM.xRing);
      f.get(slot2);
      f.i32(xFrameBytes);
      f.i32Mul();
      f.i32Add();
      f.tee(xPtr2);
      f.i32(MEM.xIn);
      f.i32(xFrameBytes);
      f.memCopy();
      f.i32(MEM.xRing);
      f.get(slot0);
      f.i32(xFrameBytes);
      f.i32Mul();
      f.i32Add();
      f.set(xPtr0);
      f.i32(MEM.xRing);
      f.get(slot1);
      f.i32(xFrameBytes);
      f.i32Mul();
      f.i32Add();
      f.set(xPtr1);

      // ---- Stage 1 incremental ----
      f.i32(MEM.s1Scale);
      f.get(slot2);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.get(xPtr0);
      f.get(xPtr1);
      f.get(xPtr2);
      f.i32(MEM.s1RingQ16 + S1_DATA_OFFSET);
      f.get(slot2);
      f.i32(S1_SLOT_BYTES);
      f.i32Mul();
      f.i32Add();
      f.call(ids.stage1_compute);
      f.f32Store(0);

      // ---- Stage 2: fused conv2a -> bufH ([96, 64]) + SiLU + single-pass quant ----
      const storeDtSlot = (dtIdx: number, slotL: number) => {
        f.i32(MEM.dtPtrs + dtIdx * 4);
        f.i32(MEM.s1RingQ16 + S1_DATA_OFFSET);
        f.get(slotL);
        f.i32(S1_SLOT_BYTES);
        f.i32Mul();
        f.i32Add();
        f.i32Store(0);
        f.i32(MEM.dtScales + dtIdx * 4);
        f.i32(MEM.s1Scale);
        f.get(slotL);
        f.i32(2);
        f.i32Shl();
        f.i32Add();
        f.f32Load(0);
        f.f32Store(0);
      };
      storeDtSlot(0, slot0);
      storeDtSlot(1, slot1);
      storeDtSlot(2, slot2);
      f.i32(MEM.bufH);
      f.call(ids.conv2a_w16a16_linear);
      f.i32(MEM.bufH);
      f.i32(F_MID * 64);
      f.call(ids.silu_inplace_max_f32);
      f.set(maxA);
      f.i32(MEM.bufH);
      f.i32(MEM.bufQ16A);
      f.i32(F_MID * 64);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(sc);

      // ---- Stage 3a: harm1 ----
      const h1Branches: Array<[number, number, number, number]> = [
        [MEM.harm1B0W, 5, 1, 0],
        [MEM.harm1B1W, 3, 12, 24],
        [MEM.harm1B2W, 3, 19, 48],
        [MEM.harm1B3W, 3, 24, 72],
      ];
      for (const [wAddr, kf, dil, col] of h1Branches) {
        f.i32(MEM.bufQ16A);
        f.get(sc);
        f.i32(wAddr);
        f.i32(MEM.harm1CatS + col * 4);
        f.i32(MEM.harm1CatB + col * 4);
        f.i32(MEM.bufWork + col * 4);
        f.i32(F_MID);
        f.i32(64);
        f.i32(24);
        f.i32(kf);
        f.i32(dil);
        f.i32(96 * 4);
        f.call(ids.conv1d_w16a16_linear);
      }
      f.i32(MEM.bufWork);
      f.i32(F_MID * 96);
      f.call(ids.silu_inplace_max_f32);
      f.set(maxA);
      f.i32(MEM.bufWork);
      f.i32(MEM.bufQ16B);
      f.i32(F_MID * 96);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(scCat);

      f.i32(MEM.bufQ16B);
      f.get(scCat);
      f.i32(MEM.harm1FuseW);
      f.i32(MEM.harm1FuseS);
      f.i32(MEM.harm1FuseB);
      f.i32(MEM.bufWork);
      f.i32(F_MID);
      f.i32(96);
      f.i32(64);
      f.i32(1);
      f.i32(1);
      f.i32(64 * 4);
      f.call(ids.conv1d_w16a16_linear);
      f.i32(MEM.bufWork);
      f.i32(MEM.seMean);
      f.call(ids.silu_mean_96x64);

      f.i32(MEM.bufH);
      f.i32(MEM.bufWork);
      f.i32(MEM.seMean);
      f.i32(MEM.harm1Se1W);
      f.i32(MEM.harm1Se1B);
      f.i32(MEM.harm1Se2W);
      f.i32(MEM.harm1Se2B);
      f.i32(0);
      f.call(ids.se_residual_f32);
      f.set(maxA);
      f.i32(MEM.bufH);
      f.i32(MEM.bufQ16A);
      f.i32(F_MID * 64);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(sc);

      // ---- Stage 3b: harm2 ----
      const h2Branches: Array<[number, number, number, number]> = [
        [MEM.harm2B0W, 3, 1, 0],
        [MEM.harm2B1W, 3, 7, 24],
        [MEM.harm2B2W, 3, 12, 48],
      ];
      for (const [wAddr, kf, dil, col] of h2Branches) {
        f.i32(MEM.bufQ16A);
        f.get(sc);
        f.i32(wAddr);
        f.i32(MEM.harm2CatS + col * 4);
        f.i32(MEM.harm2CatB + col * 4);
        f.i32(MEM.bufWork + col * 4);
        f.i32(F_MID);
        f.i32(64);
        f.i32(24);
        f.i32(kf);
        f.i32(dil);
        f.i32(72 * 4);
        f.call(ids.conv1d_w16a16_linear);
      }
      f.i32(MEM.bufWork);
      f.i32(F_MID * 72);
      f.call(ids.silu_inplace_max_f32);
      f.set(maxA);
      f.i32(MEM.bufWork);
      f.i32(MEM.bufQ16B);
      f.i32(F_MID * 72);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(scCat);

      f.i32(MEM.bufQ16B);
      f.get(scCat);
      f.i32(MEM.harm2FuseW);
      f.i32(MEM.harm2FuseS);
      f.i32(MEM.harm2FuseB);
      f.i32(MEM.bufWork);
      f.i32(F_MID);
      f.i32(72);
      f.i32(64);
      f.i32(1);
      f.i32(1);
      f.i32(64 * 4);
      f.call(ids.conv1d_w16a16_linear);
      f.i32(MEM.bufWork);
      f.i32(MEM.seMean);
      f.call(ids.silu_mean_96x64);

      f.i32(MEM.bufH);
      f.i32(MEM.bufWork);
      f.i32(MEM.seMean);
      f.i32(MEM.harm2Se1W);
      f.i32(MEM.harm2Se1B);
      f.i32(MEM.harm2Se2W);
      f.i32(MEM.harm2Se2B);
      f.i32(MEM.specCtx);
      f.call(ids.se_residual_f32);
      f.set(maxA);
      f.i32(MEM.bufH);
      f.i32(MEM.bufQ16A);
      f.i32(F_MID * 64);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(sc);

      // ---- Stage 4a: freq_proj -> in_linear -> in_norm + SiLU ----
      f.i32(MEM.bufQ16A);
      f.get(sc);
      f.i32(MEM.freqProjW);
      f.i32(MEM.freqProjS);
      f.i32(MEM.freqProjB);
      f.i32(MEM.bufWork);
      f.i32(F_MID);
      f.i32(64);
      f.i32(16);
      f.i32(1);
      f.i32(1);
      f.i32(16 * 4);
      f.call(ids.conv1d_w16a16_linear);
      f.i32(MEM.bufWork);
      f.i32(1536);
      f.call(ids.silu_inplace_max_f32);
      f.set(maxA);

      f.i32(MEM.bufWork);
      f.i32(MEM.bufQ16B);
      f.i32(1536);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(scCat);

      f.i32(MEM.bufQ16B);
      f.get(scCat);
      f.i32(MEM.inLinearW);
      f.i32(MEM.inLinearS);
      f.i32(MEM.inLinearB);
      f.i32(MEM.feat);
      f.i32(GRU_HIDDEN);
      f.i32(1536);
      f.call(ids.gemv_w8a16_n8);

      f.i32(MEM.feat);
      f.i32(MEM.inNormW);
      f.i32(MEM.inNormB);
      f.call(ids.layernorm_silu_256);
      f.set(maxA);

      // ---- Stage 4b: local_conv (F=88, zero row 88!) + local_head ----
      f.i32(MEM.bufQ16A + NUM_KEYS * 64 * 2);
      f.i32(0);
      f.i32(64 * 2);
      f.memFill();
      f.i32(MEM.bufQ16A);
      f.get(sc);
      f.i32(MEM.localConvW);
      f.i32(MEM.localConvS);
      f.i32(MEM.localConvB);
      f.i32(MEM.bufWork);
      f.i32(NUM_KEYS);
      f.i32(64);
      f.i32(16);
      f.i32(3);
      f.i32(1);
      f.i32(16 * 4);
      f.call(ids.conv1d_w16a16_linear);
      f.i32(MEM.bufWork);
      f.i32(NUM_KEYS * 16);
      f.call(ids.silu_inplace_max_f32);
      f.drop();

      f.i32(0);
      f.set(i);
      f.loop();
      f.i32(MEM.localOn);
      f.get(i);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.i32(MEM.bufWork);
      f.get(i);
      f.i32(6);
      f.i32Shl();
      f.i32Add();
      f.i32(MEM.localHeadW);
      f.i32(16);
      f.call(ids.dot_f32);
      f.i32(MEM.localHeadB);
      f.f32Load(0);
      f.f32Add();
      f.f32Store(0);

      f.i32(MEM.localFr);
      f.get(i);
      f.i32(2);
      f.i32Shl();
      f.i32Add();
      f.i32(MEM.bufWork);
      f.get(i);
      f.i32(6);
      f.i32Shl();
      f.i32Add();
      f.i32(MEM.localHeadW + 64);
      f.i32(16);
      f.call(ids.dot_f32);
      f.i32(MEM.localHeadB);
      f.f32Load(4);
      f.f32Add();
      f.f32Store(0);

      f.get(i);
      f.i32(1);
      f.i32Add();
      f.tee(i);
      f.i32(NUM_KEYS);
      f.i32LtU();
      f.brIf(0);
      f.end();

      // ---- Stage 5: 2-Layer Unidirectional GRU ----
      const giAddr = MEM.bufWork;
      const ghAddr = MEM.bufWork + 768 * 4;
      const h0Addr = MEM.hState;
      const h1Addr = MEM.hState + GRU_HIDDEN * 4;

      f.i32(MEM.feat);
      f.i32(MEM.bufQ16B);
      f.i32(GRU_HIDDEN);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(sc);
      f.i32(MEM.bufQ16B);
      f.get(sc);
      f.i32(MEM.gru0Wih);
      f.i32(MEM.gru0Sih);
      f.i32(0);
      f.i32(giAddr);
      f.i32(768);
      f.i32(GRU_HIDDEN);
      f.call(ids.gemv_w8a16_n8);

      f.i32(h0Addr);
      f.i32(MEM.bufQ16B);
      f.i32(GRU_HIDDEN);
      f.call(ids.f32_quant_i16);
      f.set(sc);
      f.i32(MEM.bufQ16B);
      f.get(sc);
      f.i32(MEM.gru0Whh);
      f.i32(MEM.gru0Shh);
      f.i32(0);
      f.i32(ghAddr);
      f.i32(768);
      f.i32(GRU_HIDDEN);
      f.call(ids.gemv_w8a16_n8);

      f.i32(giAddr);
      f.i32(ghAddr);
      f.i32(MEM.gru0B);
      f.i32(h0Addr);
      f.call(ids.gru_gates_256);
      f.set(maxA);

      f.i32(h0Addr);
      f.i32(MEM.bufQ16B);
      f.i32(GRU_HIDDEN);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(sc);
      f.i32(MEM.bufQ16B);
      f.get(sc);
      f.i32(MEM.gru1Wih);
      f.i32(MEM.gru1Sih);
      f.i32(0);
      f.i32(giAddr);
      f.i32(768);
      f.i32(GRU_HIDDEN);
      f.call(ids.gemv_w8a16_n8);

      f.i32(h1Addr);
      f.i32(MEM.bufQ16B);
      f.i32(GRU_HIDDEN);
      f.call(ids.f32_quant_i16);
      f.set(sc);
      f.i32(MEM.bufQ16B);
      f.get(sc);
      f.i32(MEM.gru1Whh);
      f.i32(MEM.gru1Shh);
      f.i32(0);
      f.i32(ghAddr);
      f.i32(768);
      f.i32(GRU_HIDDEN);
      f.call(ids.gemv_w8a16_n8);

      f.i32(giAddr);
      f.i32(ghAddr);
      f.i32(MEM.gru1B);
      f.i32(h1Addr);
      f.call(ids.gru_gates_256);
      f.set(maxA);

      // ---- Stage 6: Output Heads ----
      f.i32(h1Addr);
      f.i32(MEM.localGateW);
      f.i32(GRU_HIDDEN);
      f.call(ids.dot_f32);
      f.i32(MEM.localGateB);
      f.f32Load(0);
      f.f32Add();
      f.call(ids.sigmoid_scalar);
      f.set(gOn);

      f.i32(h1Addr);
      f.i32(MEM.localGateW + GRU_HIDDEN * 4);
      f.i32(GRU_HIDDEN);
      f.call(ids.dot_f32);
      f.i32(MEM.localGateB);
      f.f32Load(4);
      f.f32Add();
      f.call(ids.sigmoid_scalar);
      f.set(gFr);

      f.i32(h1Addr);
      f.i32(MEM.bufQ16B);
      f.i32(GRU_HIDDEN);
      f.get(maxA);
      f.call(ids.f32_quant_from_max_i16);
      f.set(sc);
      f.i32(MEM.bufQ16B);
      f.get(sc);
      f.i32(MEM.onsetHeadW);
      f.i32(MEM.onsetHeadS);
      f.i32(MEM.onsetHeadB);
      f.i32(MEM.onsetOut);
      f.i32(NUM_KEYS);
      f.i32(GRU_HIDDEN);
      f.call(ids.gemv_w8a16_n8);

      f.i32(MEM.onsetOut);
      f.i32(MEM.localOn);
      f.get(gOn);
      f.call(ids.sigmoid_gate_add_88);

      f.i32(MEM.vecF32);
      f.i32(h1Addr);
      f.i32(GRU_HIDDEN * 4);
      f.memCopy();
      f.i32(MEM.vecF32 + GRU_HIDDEN * 4);
      f.i32(MEM.onsetOut);
      f.i32(NUM_KEYS * 4);
      f.memCopy();
      f.i32(MEM.vecF32);
      f.i32(MEM.bufQ16B);
      f.i32(344);
      f.call(ids.f32_quant_i16);
      f.set(sc);
      f.i32(MEM.bufQ16B);
      f.get(sc);
      f.i32(MEM.frameHeadW);
      f.i32(MEM.frameHeadS);
      f.i32(MEM.frameHeadB);
      f.i32(MEM.frameOut);
      f.i32(NUM_KEYS);
      f.i32(344);
      f.call(ids.gemv_w8a16_n8);

      f.i32(MEM.frameOut);
      f.i32(MEM.localFr);
      f.get(gFr);
      f.call(ids.sigmoid_gate_add_88);

      f.i32(h1Addr);
      f.i32(MEM.activityHeadW);
      f.i32(GRU_HIDDEN);
      f.call(ids.dot_f32);
      f.i32(MEM.specCtx);
      f.i32(MEM.activityHeadW + GRU_HIDDEN * 4);
      f.i32(64);
      f.call(ids.dot_f32);
      f.f32Add();
      f.i32(MEM.activityHeadB);
      f.f32Load(0);
      f.f32Add();
      f.call(ids.sigmoid_scalar);
      f.set(sc);
      f.i32(MEM.activityOut);
      f.get(sc);
      f.f32Store(0);
      f.get(sc);
    },
  });

  const sigMap = new Map<string, number>();
  const sigs: Array<{ params: number[]; results: number[] }> = [];
  const fnTypeIndices: number[] = [];
  for (const { spec } of fnDefs) {
    const key = `${spec.params.join(',')}=>${spec.results.join(',')}`;
    let idx = sigMap.get(key);
    if (idx === undefined) {
      idx = sigs.length;
      sigMap.set(key, idx);
      sigs.push({ params: spec.params, results: spec.results });
    }
    fnTypeIndices.push(idx);
  }

  const typePayload = new ByteBuf(256);
  typePayload.u32(sigs.length);
  for (const s of sigs) {
    typePayload.push(0x60);
    typePayload.u32(s.params.length);
    for (const p of s.params) typePayload.push(p);
    typePayload.u32(s.results.length);
    for (const r of s.results) typePayload.push(r);
  }

  const funcPayload = new ByteBuf(64);
  funcPayload.u32(fnTypeIndices.length);
  for (const ti of fnTypeIndices) funcPayload.u32(ti);

  const memPayload = new ByteBuf(16);
  memPayload.u32(1);
  memPayload.push(0x00);
  memPayload.u32(MEM.pages);

  const globalPayload = new ByteBuf(16);
  globalPayload.u32(1);
  globalPayload.push(VAL_I32);
  globalPayload.push4(0x01, 0x41, 0x00, 0x0b);

  const exportsList: Array<{ name: string; kind: number; index: number }> = [
    { name: 'memory', kind: 0x02, index: 0 },
  ];
  fnDefs.forEach(({ spec }, idx) => {
    if (spec.exportName) exportsList.push({ name: spec.exportName, kind: 0x00, index: idx });
  });
  const exportPayload = new ByteBuf(128);
  exportPayload.u32(exportsList.length);
  for (const ex of exportsList) {
    exportPayload.str(ex.name);
    exportPayload.push(ex.kind);
    exportPayload.u32(ex.index);
  }

  const codePayload = new ByteBuf(16384);
  codePayload.u32(fnDefs.length);
  for (const { spec } of fnDefs) {
    const emitter = new FuncEmitter(spec.params.length);
    spec.build(emitter, fnIds);
    emitter.writeBodyTo(codePayload);
  }

  const out = new ByteBuf(codePayload.len + 512);
  out.push4(0x00, 0x61, 0x73, 0x6d);
  out.push4(0x01, 0x00, 0x00, 0x00);
  out.section(1, typePayload);
  out.section(3, funcPayload);
  out.section(5, memPayload);
  out.section(6, globalPayload);
  out.section(7, exportPayload);
  out.section(10, codePayload);
  return out.toUint8Array();
}

let cachedWasmBytes: Uint8Array | null = null;
let cachedWasmModule: WebAssembly.Module | null = null;
let simdSupportedCache: boolean | null = null;

const WASM_SIMD_PROBE = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0x05, 0x01, 0x60, 0x00, 0x01, 0x7f, 0x03,
  0x02, 0x01, 0x00, 0x0a, 0x2e, 0x01, 0x2c, 0x00, 0xfd, 0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0xfd, 0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xfd, 0xba, 0x01, 0xfd, 0x1b,
  0x00, 0x0b,
]);

export function isWasmSimdSupported(): boolean {
  if (simdSupportedCache === null) {
    try {
      simdSupportedCache =
        typeof WebAssembly !== 'undefined' && WebAssembly.validate(WASM_SIMD_PROBE);
    } catch {
      simdSupportedCache = false;
    }
  }
  return simdSupportedCache;
}

export function getStreamCrnnWasmBinary(): Uint8Array {
  if (!cachedWasmBytes) {
    cachedWasmBytes = buildStreamCrnnWasmBytes();
  }
  return cachedWasmBytes;
}

function getCompiledWasmModule(): WebAssembly.Module {
  if (!cachedWasmModule) {
    const bytes = getStreamCrnnWasmBinary();
    cachedWasmModule = new WebAssembly.Module(bytes as BufferSource);
  }
  return cachedWasmModule;
}

// ============================================================================
// WASM SIMD Runtime Engine
// ============================================================================

interface StreamCrnnWasmExports {
  memory: WebAssembly.Memory;
  init_zero_cache(): void;
  reset(): void;
  step(): number;
}

function loadOsf2IntoWasmMemory(parsed: ParsedOsf2, memBuf: ArrayBuffer): void {
  const memI8 = new Int8Array(memBuf);
  const memI16 = new Int16Array(memBuf);
  const memF32 = new Float32Array(memBuf);

  const copyF32 = (name: string, addr: number, count: number) => {
    memF32.set(getF32Slice(parsed, name, count), addr >> 2);
  };
  const copyConcatF32 = (names: string[], addr: number, eachCount: number) => {
    let off = addr >> 2;
    for (const n of names) {
      memF32.set(getF32Slice(parsed, n, eachCount), off);
      off += eachCount;
    }
  };
  const copyConvW16 = (name: string, addr: number, taps: number, Cout: number, Cin: number) => {
    packConvW16N4TapsK8(
      getI8Slice(parsed, name, taps * Cout * Cin),
      memI16,
      addr >> 1,
      taps,
      Cout,
      Cin,
    );
  };
  const copyLinearW8 = (name: string, addr: number, M: number, K: number) => {
    packLinearW8N8K8(getI8Slice(parsed, name, M * K), memI8, addr, M, K);
  };

  copyF32('conv1a.w', MEM.conv1aW, 3 * 3 * 2 * 32);
  copyF32('conv1a.b', MEM.conv1aB, 32);

  copyConvW16('conv1b.w', MEM.conv1bW, 3, 32, 32);
  copyF32('conv1b.s', MEM.conv1bS, 32);
  copyF32('conv1b.b', MEM.conv1bB, 32);

  copyConvW16('conv2a.w', MEM.conv2aW, 9, 64, 32);
  copyF32('conv2a.s', MEM.conv2aS, 64);
  copyF32('conv2a.b', MEM.conv2aB, 64);

  copyConvW16('harm1.b0.w', MEM.harm1B0W, 5, 24, 64);
  copyConvW16('harm1.b1.w', MEM.harm1B1W, 3, 24, 64);
  copyConvW16('harm1.b2.w', MEM.harm1B2W, 3, 24, 64);
  copyConvW16('harm1.b3.w', MEM.harm1B3W, 3, 24, 64);
  copyConcatF32(['harm1.b0.s', 'harm1.b1.s', 'harm1.b2.s', 'harm1.b3.s'], MEM.harm1CatS, 24);
  copyConcatF32(['harm1.b0.b', 'harm1.b1.b', 'harm1.b2.b', 'harm1.b3.b'], MEM.harm1CatB, 24);

  copyConvW16('harm1.fuse.w', MEM.harm1FuseW, 1, 64, 96);
  copyF32('harm1.fuse.s', MEM.harm1FuseS, 64);
  copyF32('harm1.fuse.b', MEM.harm1FuseB, 64);
  copyF32('harm1.se1.w', MEM.harm1Se1W, 16 * 64);
  copyF32('harm1.se1.b', MEM.harm1Se1B, 16);
  copyF32('harm1.se2.w', MEM.harm1Se2W, 64 * 16);
  copyF32('harm1.se2.b', MEM.harm1Se2B, 64);

  copyConvW16('harm2.b0.w', MEM.harm2B0W, 3, 24, 64);
  copyConvW16('harm2.b1.w', MEM.harm2B1W, 3, 24, 64);
  copyConvW16('harm2.b2.w', MEM.harm2B2W, 3, 24, 64);
  copyConcatF32(['harm2.b0.s', 'harm2.b1.s', 'harm2.b2.s'], MEM.harm2CatS, 24);
  copyConcatF32(['harm2.b0.b', 'harm2.b1.b', 'harm2.b2.b'], MEM.harm2CatB, 24);

  copyConvW16('harm2.fuse.w', MEM.harm2FuseW, 1, 64, 72);
  copyF32('harm2.fuse.s', MEM.harm2FuseS, 64);
  copyF32('harm2.fuse.b', MEM.harm2FuseB, 64);
  copyF32('harm2.se1.w', MEM.harm2Se1W, 16 * 64);
  copyF32('harm2.se1.b', MEM.harm2Se1B, 16);
  copyF32('harm2.se2.w', MEM.harm2Se2W, 64 * 16);
  copyF32('harm2.se2.b', MEM.harm2Se2B, 64);

  copyConvW16('local_conv.w', MEM.localConvW, 3, 16, 64);
  copyF32('local_conv.s', MEM.localConvS, 16);
  copyF32('local_conv.b', MEM.localConvB, 16);
  copyF32('local_head.w', MEM.localHeadW, 2 * 16);
  copyF32('local_head.b', MEM.localHeadB, 2);

  copyConvW16('freq_proj.w', MEM.freqProjW, 1, 16, 64);
  copyF32('freq_proj.s', MEM.freqProjS, 16);
  copyF32('freq_proj.b', MEM.freqProjB, 16);

  copyLinearW8('in_linear.w', MEM.inLinearW, 256, 1536);
  copyF32('in_linear.s', MEM.inLinearS, 256);
  copyF32('in_linear.b', MEM.inLinearB, 256);
  copyF32('in_norm.w', MEM.inNormW, 256);
  copyF32('in_norm.b', MEM.inNormB, 256);

  copyLinearW8('gru0.w_ih', MEM.gru0Wih, 768, 256);
  copyF32('gru0.s_ih', MEM.gru0Sih, 768);
  copyLinearW8('gru0.w_hh', MEM.gru0Whh, 768, 256);
  copyF32('gru0.s_hh', MEM.gru0Shh, 768);
  copyF32('gru0.b', MEM.gru0B, 4 * 256);

  copyLinearW8('gru1.w_ih', MEM.gru1Wih, 768, 256);
  copyF32('gru1.s_ih', MEM.gru1Sih, 768);
  copyLinearW8('gru1.w_hh', MEM.gru1Whh, 768, 256);
  copyF32('gru1.s_hh', MEM.gru1Shh, 768);
  copyF32('gru1.b', MEM.gru1B, 4 * 256);

  copyF32('local_gate.w', MEM.localGateW, 2 * 256);
  copyF32('local_gate.b', MEM.localGateB, 2);

  copyLinearW8('onset_head.w', MEM.onsetHeadW, 88, 256);
  copyF32('onset_head.s', MEM.onsetHeadS, 88);
  copyF32('onset_head.b', MEM.onsetHeadB, 88);

  copyLinearW8('frame_head.w', MEM.frameHeadW, 88, 344);
  copyF32('frame_head.s', MEM.frameHeadS, 88);
  copyF32('frame_head.b', MEM.frameHeadB, 88);

  copyF32('activity_head.w', MEM.activityHeadW, 320);
  copyF32('activity_head.b', MEM.activityHeadB, 1);
}

class StreamCrnnWasmEngine implements StreamCrnnRunner {
  readonly backend = 'wasm-simd' as const;
  readonly wasmBytes: number;
  readonly xFrameView: Float32Array;
  readonly onsetView: Float32Array;
  readonly frameView: Float32Array;
  readonly hStateView: Float32Array;

  private readonly exports: StreamCrnnWasmExports;
  private disposed = false;
  private readonly syncOut: {
    onsetProb: Float32Array;
    frameProb: Float32Array;
    activityProb: number;
  };

  constructor(parsed: ParsedOsf2) {
    const mod = getCompiledWasmModule();
    this.wasmBytes = getStreamCrnnWasmBinary().byteLength;
    const inst = new WebAssembly.Instance(mod);
    this.exports = inst.exports as unknown as StreamCrnnWasmExports;

    const buf = this.exports.memory.buffer;
    loadOsf2IntoWasmMemory(parsed, buf);

    this.xFrameView = new Float32Array(buf, MEM.xIn, 2 * F_IN);
    this.onsetView = new Float32Array(buf, MEM.onsetOut, NUM_KEYS);
    this.frameView = new Float32Array(buf, MEM.frameOut, NUM_KEYS);
    this.hStateView = new Float32Array(buf, MEM.hState, GRU_LAYERS * GRU_HIDDEN);
    this.syncOut = {
      onsetProb: this.onsetView,
      frameProb: this.frameView,
      activityProb: 0,
    };

    this.exports.init_zero_cache();
  }

  reset(): void {
    if (this.disposed) return;
    this.exports.reset();
  }

  runStepSync(): StreamCrnnStepSyncResult {
    if (this.disposed) {
      this.onsetView.fill(0);
      this.frameView.fill(0);
      this.syncOut.activityProb = 0;
      return this.syncOut;
    }
    this.syncOut.activityProb = this.exports.step();
    return this.syncOut;
  }

  async runStep(xWin: Float32Array, hIn: Float32Array) {
    if (this.disposed) {
      return {
        onsetProb: new Float32Array(NUM_KEYS),
        frameProb: new Float32Array(NUM_KEYS),
        activityProb: 0,
        hOut: new Float32Array(hIn),
      };
    }
    const chStride = 5 * F_IN;
    this.xFrameView.set(xWin.subarray(4 * F_IN, 5 * F_IN), 0);
    this.xFrameView.set(xWin.subarray(chStride + 4 * F_IN, chStride + 5 * F_IN), F_IN);
    this.hStateView.set(hIn);
    const activityProb = this.exports.step();
    return {
      onsetProb: new Float32Array(this.onsetView),
      frameProb: new Float32Array(this.frameView),
      activityProb,
      hOut: new Float32Array(this.hStateView),
    };
  }

  dispose(): void {
    this.disposed = true;
  }
}

// ============================================================================
// Pure-JS Float32 Fallback Engine (exact same OSF2 weights & incremental math)
// ============================================================================

function jsSigmoid(x: number): number {
  if (x >= 40) return 1;
  if (x <= -40) return 0;
  return 1 / (1 + Math.exp(-x));
}

function jsSilu(x: number): number {
  return x * jsSigmoid(x);
}

class StreamCrnnJsEngine implements StreamCrnnRunner {
  readonly backend = 'js-fallback' as const;
  readonly wasmBytes = 0;
  readonly xFrameView = new Float32Array(2 * F_IN);
  readonly onsetView = new Float32Array(NUM_KEYS);
  readonly frameView = new Float32Array(NUM_KEYS);
  readonly hStateView = new Float32Array(GRU_LAYERS * GRU_HIDDEN);

  private readonly xRing = [
    new Float32Array(2 * F_IN),
    new Float32Array(2 * F_IN),
    new Float32Array(2 * F_IN),
  ];
  private readonly s1Ring = [
    new Float32Array(F_MID * 32),
    new Float32Array(F_MID * 32),
    new Float32Array(F_MID * 32),
  ];
  private readonly s1Zero = new Float32Array(F_MID * 32);
  private ringPos = 0;
  private disposed = false;

  private readonly bufC1a = new Float32Array(F_IN * 32);
  private readonly bufH = new Float32Array(F_MID * 64);
  private readonly bufCat = new Float32Array(F_MID * 96);
  private readonly bufFuse = new Float32Array(F_MID * 64);
  private readonly seMean = new Float32Array(64);
  private readonly seMid = new Float32Array(16);
  private readonly seGate = new Float32Array(64);
  private readonly specCtx = new Float32Array(64);
  private readonly bufLoc = new Float32Array(NUM_KEYS * 16);
  private readonly localOn = new Float32Array(NUM_KEYS);
  private readonly localFr = new Float32Array(NUM_KEYS);
  private readonly bufP = new Float32Array(1536);
  private readonly feat = new Float32Array(GRU_HIDDEN);
  private readonly gi = new Float32Array(768);
  private readonly gh = new Float32Array(768);
  private readonly frameIn = new Float32Array(344);

  private readonly conv1aW: Float32Array;
  private readonly conv1aB: Float32Array;
  private readonly conv1bW: Float32Array;
  private readonly conv1bB: Float32Array;
  private readonly conv2aW: Float32Array;
  private readonly conv2aB: Float32Array;
  private readonly harm1B: [Float32Array, Float32Array, Float32Array, Float32Array];
  private readonly harm1CatB: Float32Array;
  private readonly harm1FuseW: Float32Array;
  private readonly harm1FuseB: Float32Array;
  private readonly harm1Se1W: Float32Array;
  private readonly harm1Se1B: Float32Array;
  private readonly harm1Se2W: Float32Array;
  private readonly harm1Se2B: Float32Array;
  private readonly harm2B: [Float32Array, Float32Array, Float32Array];
  private readonly harm2CatB: Float32Array;
  private readonly harm2FuseW: Float32Array;
  private readonly harm2FuseB: Float32Array;
  private readonly harm2Se1W: Float32Array;
  private readonly harm2Se1B: Float32Array;
  private readonly harm2Se2W: Float32Array;
  private readonly harm2Se2B: Float32Array;
  private readonly localConvW: Float32Array;
  private readonly localConvB: Float32Array;
  private readonly localHeadW: Float32Array;
  private readonly localHeadB: Float32Array;
  private readonly freqProjW: Float32Array;
  private readonly freqProjB: Float32Array;
  private readonly inLinearW: Float32Array;
  private readonly inLinearB: Float32Array;
  private readonly inNormW: Float32Array;
  private readonly inNormB: Float32Array;
  private readonly gru0Wih: Float32Array;
  private readonly gru0Whh: Float32Array;
  private readonly gru0B: Float32Array;
  private readonly gru1Wih: Float32Array;
  private readonly gru1Whh: Float32Array;
  private readonly gru1B: Float32Array;
  private readonly localGateW: Float32Array;
  private readonly localGateB: Float32Array;
  private readonly onsetHeadW: Float32Array;
  private readonly onsetHeadB: Float32Array;
  private readonly frameHeadW: Float32Array;
  private readonly frameHeadB: Float32Array;
  private readonly activityHeadW: Float32Array;
  private readonly activityHeadB: Float32Array;

  private readonly syncOut: {
    onsetProb: Float32Array;
    frameProb: Float32Array;
    activityProb: number;
  };

  constructor(parsed: ParsedOsf2) {
    const dequantConv = (
      wName: string,
      sName: string,
      taps: number,
      Cout: number,
      Cin: number,
    ): Float32Array => {
      const q = getI8Slice(parsed, wName, taps * Cout * Cin);
      const s = getF32Slice(parsed, sName, Cout);
      const out = new Float32Array(q.length);
      for (let t = 0; t < taps; t++) {
        const tOff = t * Cout * Cin;
        for (let oc = 0; oc < Cout; oc++) {
          const sc = s[oc];
          const row = tOff + oc * Cin;
          for (let ic = 0; ic < Cin; ic++) out[row + ic] = q[row + ic] * sc;
        }
      }
      return out;
    };
    const dequantLin = (wName: string, sName: string, M: number, K: number) =>
      dequantConv(wName, sName, 1, M, K);
    const f32 = (name: string, n: number) => new Float32Array(getF32Slice(parsed, name, n));

    this.conv1aW = f32('conv1a.w', 3 * 3 * 2 * 32);
    this.conv1aB = f32('conv1a.b', 32);
    this.conv1bW = dequantConv('conv1b.w', 'conv1b.s', 3, 32, 32);
    this.conv1bB = f32('conv1b.b', 32);
    this.conv2aW = dequantConv('conv2a.w', 'conv2a.s', 9, 64, 32);
    this.conv2aB = f32('conv2a.b', 64);

    this.harm1B = [
      dequantConv('harm1.b0.w', 'harm1.b0.s', 5, 24, 64),
      dequantConv('harm1.b1.w', 'harm1.b1.s', 3, 24, 64),
      dequantConv('harm1.b2.w', 'harm1.b2.s', 3, 24, 64),
      dequantConv('harm1.b3.w', 'harm1.b3.s', 3, 24, 64),
    ];
    this.harm1CatB = new Float32Array(96);
    for (let b = 0; b < 4; b++) this.harm1CatB.set(f32(`harm1.b${b}.b`, 24), b * 24);
    this.harm1FuseW = dequantLin('harm1.fuse.w', 'harm1.fuse.s', 64, 96);
    this.harm1FuseB = f32('harm1.fuse.b', 64);
    this.harm1Se1W = f32('harm1.se1.w', 16 * 64);
    this.harm1Se1B = f32('harm1.se1.b', 16);
    this.harm1Se2W = f32('harm1.se2.w', 64 * 16);
    this.harm1Se2B = f32('harm1.se2.b', 64);

    this.harm2B = [
      dequantConv('harm2.b0.w', 'harm2.b0.s', 3, 24, 64),
      dequantConv('harm2.b1.w', 'harm2.b1.s', 3, 24, 64),
      dequantConv('harm2.b2.w', 'harm2.b2.s', 3, 24, 64),
    ];
    this.harm2CatB = new Float32Array(72);
    for (let b = 0; b < 3; b++) this.harm2CatB.set(f32(`harm2.b${b}.b`, 24), b * 24);
    this.harm2FuseW = dequantLin('harm2.fuse.w', 'harm2.fuse.s', 64, 72);
    this.harm2FuseB = f32('harm2.fuse.b', 64);
    this.harm2Se1W = f32('harm2.se1.w', 16 * 64);
    this.harm2Se1B = f32('harm2.se1.b', 16);
    this.harm2Se2W = f32('harm2.se2.w', 64 * 16);
    this.harm2Se2B = f32('harm2.se2.b', 64);

    this.localConvW = dequantConv('local_conv.w', 'local_conv.s', 3, 16, 64);
    this.localConvB = f32('local_conv.b', 16);
    this.localHeadW = f32('local_head.w', 2 * 16);
    this.localHeadB = f32('local_head.b', 2);

    this.freqProjW = dequantLin('freq_proj.w', 'freq_proj.s', 16, 64);
    this.freqProjB = f32('freq_proj.b', 16);
    this.inLinearW = dequantLin('in_linear.w', 'in_linear.s', 256, 1536);
    this.inLinearB = f32('in_linear.b', 256);
    this.inNormW = f32('in_norm.w', 256);
    this.inNormB = f32('in_norm.b', 256);

    this.gru0Wih = dequantLin('gru0.w_ih', 'gru0.s_ih', 768, 256);
    this.gru0Whh = dequantLin('gru0.w_hh', 'gru0.s_hh', 768, 256);
    this.gru0B = f32('gru0.b', 4 * 256);
    this.gru1Wih = dequantLin('gru1.w_ih', 'gru1.s_ih', 768, 256);
    this.gru1Whh = dequantLin('gru1.w_hh', 'gru1.s_hh', 768, 256);
    this.gru1B = f32('gru1.b', 4 * 256);

    this.localGateW = f32('local_gate.w', 2 * 256);
    this.localGateB = f32('local_gate.b', 2);
    this.onsetHeadW = dequantLin('onset_head.w', 'onset_head.s', 88, 256);
    this.onsetHeadB = f32('onset_head.b', 88);
    this.frameHeadW = dequantLin('frame_head.w', 'frame_head.s', 88, 344);
    this.frameHeadB = f32('frame_head.b', 88);
    this.activityHeadW = f32('activity_head.w', 320);
    this.activityHeadB = f32('activity_head.b', 1);

    this.syncOut = { onsetProb: this.onsetView, frameProb: this.frameView, activityProb: 0 };

    this.computeStage1(this.xRing[0], this.xRing[0], this.xRing[0], this.s1Zero);
    this.reset();
  }

  private computeStage1(
    x0: Float32Array,
    x1: Float32Array,
    x2: Float32Array,
    dstS1: Float32Array,
  ): void {
    const xs = [x0, x1, x2];
    const w1a = this.conv1aW;
    const b1a = this.conv1aB;
    const c1a = this.bufC1a;
    for (let f = 0; f < F_IN; f++) {
      const oOff = f * 32;
      for (let c = 0; c < 32; c++) c1a[oOff + c] = b1a[c];
      for (let dt = 0; dt < 3; dt++) {
        const xf = xs[dt];
        for (let df = 0; df < 3; df++) {
          const sf = f + df - 1;
          if (sf < 0 || sf >= F_IN) continue;
          const v0 = xf[sf];
          const v1 = xf[F_IN + sf];
          const wOff = (dt * 3 + df) * 64;
          for (let c = 0; c < 32; c++) {
            c1a[oOff + c] += v0 * w1a[wOff + c] + v1 * w1a[wOff + 32 + c];
          }
        }
      }
      for (let c = 0; c < 32; c++) c1a[oOff + c] = jsSilu(c1a[oOff + c]);
    }

    const w1b = this.conv1bW;
    const b1b = this.conv1bB;
    for (let pf = 0; pf < F_MID; pf++) {
      const dstOff = pf * 32;
      for (let c = 0; c < 32; c++) dstS1[dstOff + c] = -1e30;
      for (let sub = 0; sub < 2; sub++) {
        const f = pf * 2 + sub;
        for (let oc = 0; oc < 32; oc++) {
          let acc = b1b[oc];
          for (let kf = 0; kf < 3; kf++) {
            const sf = f + kf - 1;
            if (sf < 0 || sf >= F_IN) continue;
            const xOff = sf * 32;
            const wOff = (kf * 32 + oc) * 32;
            for (let ic = 0; ic < 32; ic++) acc += c1a[xOff + ic] * w1b[wOff + ic];
          }
          const y = c1a[f * 32 + oc] + jsSilu(acc);
          if (y > dstS1[dstOff + oc]) dstS1[dstOff + oc] = y;
        }
      }
    }
  }

  private conv1dAdd(
    src: Float32Array,
    w: Float32Array,
    dst: Float32Array,
    F: number,
    Cin: number,
    Cout: number,
    K: number,
    dil: number,
    dstStride: number,
    dstCol: number,
  ): void {
    const half = K >> 1;
    const tapSize = Cout * Cin;
    for (let kf = 0; kf < K; kf++) {
      const delta = (kf - half) * dil;
      const fLo = Math.max(0, -delta);
      const fHi = Math.min(F, F - delta);
      const wTap = kf * tapSize;
      for (let f = fLo; f < fHi; f++) {
        const xOff = (f + delta) * Cin;
        const dOff = f * dstStride + dstCol;
        for (let oc = 0; oc < Cout; oc++) {
          let acc = 0;
          const wRow = wTap + oc * Cin;
          for (let ic = 0; ic < Cin; ic++) acc += src[xOff + ic] * w[wRow + ic];
          dst[dOff + oc] += acc;
        }
      }
    }
  }

  private runHarmBlock(
    branches: Float32Array[],
    specs: Array<[number, number]>,
    catB: Float32Array,
    fuseW: Float32Array,
    fuseB: Float32Array,
    se1W: Float32Array,
    se1B: Float32Array,
    se2W: Float32Array,
    se2B: Float32Array,
    computeSpecCtx: boolean,
  ): void {
    const catC = branches.length * 24;
    this.bufCat.fill(0, 0, F_MID * catC);
    for (let b = 0; b < branches.length; b++) {
      this.conv1dAdd(
        this.bufH,
        branches[b],
        this.bufCat,
        F_MID,
        64,
        24,
        specs[b][0],
        specs[b][1],
        catC,
        b * 24,
      );
    }
    for (let f = 0; f < F_MID; f++) {
      const off = f * catC;
      for (let c = 0; c < catC; c++) this.bufCat[off + c] = jsSilu(this.bufCat[off + c] + catB[c]);
    }
    this.seMean.fill(0);
    for (let f = 0; f < F_MID; f++) {
      const xOff = f * catC;
      const oOff = f * 64;
      for (let oc = 0; oc < 64; oc++) {
        let acc = fuseB[oc];
        const wRow = oc * catC;
        for (let ic = 0; ic < catC; ic++) acc += this.bufCat[xOff + ic] * fuseW[wRow + ic];
        const v = jsSilu(acc);
        this.bufFuse[oOff + oc] = v;
        this.seMean[oc] += v;
      }
    }
    for (let c = 0; c < 64; c++) this.seMean[c] /= F_MID;
    for (let i = 0; i < 16; i++) {
      let acc = se1B[i];
      for (let j = 0; j < 64; j++) acc += this.seMean[j] * se1W[i * 64 + j];
      this.seMid[i] = jsSilu(acc);
    }
    for (let i = 0; i < 64; i++) {
      let acc = se2B[i];
      for (let j = 0; j < 16; j++) acc += this.seMid[j] * se2W[i * 16 + j];
      this.seGate[i] = jsSigmoid(acc);
    }
    if (computeSpecCtx) this.specCtx.fill(0);
    for (let f = 0; f < F_MID; f++) {
      const off = f * 64;
      for (let c = 0; c < 64; c++) {
        const v = this.bufH[off + c] + this.bufFuse[off + c] * this.seGate[c];
        this.bufH[off + c] = v;
        if (computeSpecCtx) this.specCtx[c] += v;
      }
    }
    if (computeSpecCtx) {
      for (let c = 0; c < 64; c++) this.specCtx[c] /= F_MID;
    }
  }

  private gemv(
    x: Float32Array,
    w: Float32Array,
    b: Float32Array | null,
    out: Float32Array,
    M: number,
    K: number,
  ): void {
    for (let m = 0; m < M; m++) {
      let acc = b ? b[m] : 0;
      const wRow = m * K;
      for (let k = 0; k < K; k++) acc += x[k] * w[wRow + k];
      out[m] = acc;
    }
  }

  private gruStep(
    x: Float32Array,
    hOff: number,
    wIh: Float32Array,
    wHh: Float32Array,
    b: Float32Array,
  ): void {
    const h = this.hStateView.subarray(hOff, hOff + GRU_HIDDEN);
    this.gemv(x, wIh, null, this.gi, 768, GRU_HIDDEN);
    this.gemv(h, wHh, null, this.gh, 768, GRU_HIDDEN);
    for (let i = 0; i < GRU_HIDDEN; i++) {
      const r = jsSigmoid(this.gi[i] + this.gh[i] + b[i]);
      const z = jsSigmoid(this.gi[256 + i] + this.gh[256 + i] + b[256 + i]);
      const n = Math.tanh(this.gi[512 + i] + b[512 + i] + r * (this.gh[512 + i] + b[768 + i]));
      h[i] = n + z * (h[i] - n);
    }
  }

  reset(): void {
    this.ringPos = 0;
    this.xFrameView.fill(0);
    this.hStateView.fill(0);
    this.onsetView.fill(0);
    this.frameView.fill(0);
    for (let s = 0; s < 3; s++) {
      this.xRing[s].fill(0);
      this.s1Ring[s].set(this.s1Zero);
    }
  }

  runStepSync(): StreamCrnnStepSyncResult {
    if (this.disposed) {
      this.onsetView.fill(0);
      this.frameView.fill(0);
      this.syncOut.activityProb = 0;
      return this.syncOut;
    }

    const slot2 = this.ringPos;
    const slot0 = (slot2 + 1) % 3;
    const slot1 = (slot0 + 1) % 3;
    this.ringPos = slot0;

    this.xRing[slot2].set(this.xFrameView);
    this.computeStage1(this.xRing[slot0], this.xRing[slot1], this.xRing[slot2], this.s1Ring[slot2]);

    for (let f = 0; f < F_MID; f++) this.bufH.set(this.conv2aB, f * 64);
    const s1Slots = [this.s1Ring[slot0], this.s1Ring[slot1], this.s1Ring[slot2]];
    const dtStride = 3 * 64 * 32;
    for (let dt = 0; dt < 3; dt++) {
      this.conv1dAdd(
        s1Slots[dt],
        this.conv2aW.subarray(dt * dtStride, (dt + 1) * dtStride),
        this.bufH,
        F_MID,
        32,
        64,
        3,
        1,
        64,
        0,
      );
    }
    for (let i = 0; i < this.bufH.length; i++) this.bufH[i] = jsSilu(this.bufH[i]);

    this.runHarmBlock(
      this.harm1B,
      [
        [5, 1],
        [3, 12],
        [3, 19],
        [3, 24],
      ],
      this.harm1CatB,
      this.harm1FuseW,
      this.harm1FuseB,
      this.harm1Se1W,
      this.harm1Se1B,
      this.harm1Se2W,
      this.harm1Se2B,
      false,
    );
    this.runHarmBlock(
      this.harm2B,
      [
        [3, 1],
        [3, 7],
        [3, 12],
      ],
      this.harm2CatB,
      this.harm2FuseW,
      this.harm2FuseB,
      this.harm2Se1W,
      this.harm2Se1B,
      this.harm2Se2W,
      this.harm2Se2B,
      true,
    );

    this.bufLoc.fill(0);
    this.conv1dAdd(this.bufH, this.localConvW, this.bufLoc, NUM_KEYS, 64, 16, 3, 1, 16, 0);
    for (let f = 0; f < NUM_KEYS; f++) {
      const off = f * 16;
      for (let c = 0; c < 16; c++)
        this.bufLoc[off + c] = jsSilu(this.bufLoc[off + c] + this.localConvB[c]);
      let o0 = this.localHeadB[0];
      let o1 = this.localHeadB[1];
      for (let c = 0; c < 16; c++) {
        const v = this.bufLoc[off + c];
        o0 += v * this.localHeadW[c];
        o1 += v * this.localHeadW[16 + c];
      }
      this.localOn[f] = o0;
      this.localFr[f] = o1;
    }

    for (let f = 0; f < F_MID; f++) {
      const xOff = f * 64;
      const oOff = f * 16;
      for (let oc = 0; oc < 16; oc++) {
        let acc = this.freqProjB[oc];
        const wRow = oc * 64;
        for (let ic = 0; ic < 64; ic++) acc += this.bufH[xOff + ic] * this.freqProjW[wRow + ic];
        this.bufP[oOff + oc] = jsSilu(acc);
      }
    }
    this.gemv(this.bufP, this.inLinearW, this.inLinearB, this.feat, GRU_HIDDEN, 1536);
    let mean = 0;
    for (let i = 0; i < GRU_HIDDEN; i++) mean += this.feat[i];
    mean /= GRU_HIDDEN;
    let varSum = 0;
    for (let i = 0; i < GRU_HIDDEN; i++) {
      const d = this.feat[i] - mean;
      varSum += d * d;
    }
    const invStd = 1 / Math.sqrt(varSum / GRU_HIDDEN + 1e-5);
    for (let i = 0; i < GRU_HIDDEN; i++) {
      this.feat[i] = jsSilu((this.feat[i] - mean) * invStd * this.inNormW[i] + this.inNormB[i]);
    }

    this.gruStep(this.feat, 0, this.gru0Wih, this.gru0Whh, this.gru0B);
    this.gruStep(
      this.hStateView.subarray(0, GRU_HIDDEN),
      GRU_HIDDEN,
      this.gru1Wih,
      this.gru1Whh,
      this.gru1B,
    );

    const h1 = this.hStateView.subarray(GRU_HIDDEN, 2 * GRU_HIDDEN);
    let lg0 = this.localGateB[0];
    let lg1 = this.localGateB[1];
    for (let i = 0; i < GRU_HIDDEN; i++) {
      lg0 += h1[i] * this.localGateW[i];
      lg1 += h1[i] * this.localGateW[GRU_HIDDEN + i];
    }
    const gOn = jsSigmoid(lg0);
    const gFr = jsSigmoid(lg1);

    this.gemv(h1, this.onsetHeadW, this.onsetHeadB, this.onsetView, NUM_KEYS, GRU_HIDDEN);
    for (let k = 0; k < NUM_KEYS; k++)
      this.onsetView[k] = jsSigmoid(this.onsetView[k] + gOn * this.localOn[k]);

    this.frameIn.set(h1, 0);
    this.frameIn.set(this.onsetView, GRU_HIDDEN);
    this.gemv(this.frameIn, this.frameHeadW, this.frameHeadB, this.frameView, NUM_KEYS, 344);
    for (let k = 0; k < NUM_KEYS; k++)
      this.frameView[k] = jsSigmoid(this.frameView[k] + gFr * this.localFr[k]);

    let act = this.activityHeadB[0];
    for (let i = 0; i < GRU_HIDDEN; i++) act += h1[i] * this.activityHeadW[i];
    for (let i = 0; i < 64; i++) act += this.specCtx[i] * this.activityHeadW[GRU_HIDDEN + i];
    this.syncOut.activityProb = jsSigmoid(act);
    return this.syncOut;
  }

  async runStep(xWin: Float32Array, hIn: Float32Array) {
    if (this.disposed) {
      return {
        onsetProb: new Float32Array(NUM_KEYS),
        frameProb: new Float32Array(NUM_KEYS),
        activityProb: 0,
        hOut: new Float32Array(hIn),
      };
    }
    const chStride = 5 * F_IN;
    this.xFrameView.set(xWin.subarray(4 * F_IN, 5 * F_IN), 0);
    this.xFrameView.set(xWin.subarray(chStride + 4 * F_IN, chStride + 5 * F_IN), F_IN);
    this.hStateView.set(hIn);
    const out = this.runStepSync();
    return {
      onsetProb: new Float32Array(out.onsetProb),
      frameProb: new Float32Array(out.frameProb),
      activityProb: out.activityProb,
      hOut: new Float32Array(this.hStateView),
    };
  }

  dispose(): void {
    this.disposed = true;
  }
}

export function createStreamCrnnWasmRunner(
  osf2Bytes: Uint8Array | ArrayBuffer,
  options?: { forceJsFallback?: boolean },
): StreamCrnnRunner {
  const parsed = parseOsf2(osf2Bytes);
  if (!options?.forceJsFallback && isWasmSimdSupported()) {
    return new StreamCrnnWasmEngine(parsed);
  }
  return new StreamCrnnJsEngine(parsed);
}
