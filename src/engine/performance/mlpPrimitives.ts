/**
 * Shared numerical inference primitives for pure-TypeScript performance models
 * (`ornamentNetV6.ts` and `tempoCalibrator.ts`).
 */

export interface DenseMatrix {
  rows: number;
  cols: number;
  w: Float32Array;
}

export interface ResidualMlpBlock {
  lnW: Float32Array;
  lnB: Float32Array;
  fc1W: DenseMatrix;
  fc1B: Float32Array;
  fc2W: DenseMatrix;
  fc2B: Float32Array;
}

export interface ResidualMlpWeights {
  inW: DenseMatrix;
  inB: Float32Array;
  inLnW: Float32Array;
  inLnB: Float32Array;
  blocks: ResidualMlpBlock[];
  fLnW: Float32Array;
  fLnB: Float32Array;
  headW: DenseMatrix;
  headB: Float32Array;
}

export interface OrnamentHeadPrediction {
  kPred: number;
  landing: number;
  timing16: Float32Array;
  vel16: Float32Array;
  legato: number;
  hostStretch?: number;
  turnLinger?: number;
}

export interface MicroGestureHeadPrediction extends OrnamentHeadPrediction {
  graceOnBeatProb: number;
  graceDurLog: number;
  stealRatio: number;
  graceVelDelta: number;
  unnotatedRollProb: number;
  unnotatedRollDir: number;
  unnotatedRollSpan: number;
  unnotatedRollAccel: number;
}

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export function base64ToBytes(b64: string): Uint8Array {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  const buf = (
    globalThis as { Buffer?: { from(s: string, enc: string): Uint8Array } }
  ).Buffer!.from(b64, 'base64');
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

export function decodeF16ToF32(b64: string): Float32Array {
  const bytes = base64ToBytes(b64);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = bytes.byteLength >> 1;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const h = view.getUint16(i << 1, true);
    const s = (h >> 15) & 1;
    const e = (h >> 10) & 0x1f;
    const m = h & 0x3ff;
    let val: number;
    if (e === 0)
      val = (m / 1024) * 6.103515625e-5; // 2^-14
    else if (e === 31) val = m ? NaN : Infinity;
    else val = (1 + m / 1024) * Math.pow(2, e - 15);
    out[i] = s ? -val : val;
  }
  return out;
}

export function linear(x: Float32Array, lin: DenseMatrix, bias: Float32Array): Float32Array {
  const out = new Float32Array(lin.rows);
  for (let r = 0; r < lin.rows; r++) {
    let s = bias[r];
    const off = r * lin.cols;
    for (let c = 0; c < lin.cols; c++) s += lin.w[off + c] * x[c];
    out[r] = s;
  }
  return out;
}

function computeMean(x: Float32Array): number {
  let mean = 0;
  for (let i = 0; i < x.length; i++) mean += x[i];
  return mean / x.length;
}

function computeInvStd(x: Float32Array, mean: number): number {
  let v = 0;
  for (let i = 0; i < x.length; i++) {
    const d = x[i] - mean;
    v += d * d;
  }
  return 1 / Math.sqrt(v / x.length + 1e-5);
}

export function layerNorm(x: Float32Array, w: Float32Array, b: Float32Array): Float32Array {
  const n = x.length;
  const mean = computeMean(x);
  const inv = computeInvStd(x, mean);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (x[i] - mean) * inv * w[i] + b[i];
  return out;
}

export function layerNormSiluInPlace(x: Float32Array, w: Float32Array, b: Float32Array): void {
  const n = x.length;
  const mean = computeMean(x);
  const inv = computeInvStd(x, mean);
  for (let i = 0; i < n; i++) {
    const h = (x[i] - mean) * inv * w[i] + b[i];
    x[i] = h / (1 + Math.exp(-h));
  }
}

export function silu(x: Float32Array): Float32Array {
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = x[i] / (1 + Math.exp(-x[i]));
  return out;
}

export function loadResidualMlpWeights(
  loadW: (name: string) => DenseMatrix,
  load1D: (name: string) => Float32Array,
  blockCount = 3,
): ResidualMlpWeights {
  const blocks: ResidualMlpBlock[] = [];
  for (let i = 0; i < blockCount; i++) {
    blocks.push({
      lnW: load1D(`blocks.${i}.norm.weight`),
      lnB: load1D(`blocks.${i}.norm.bias`),
      fc1W: loadW(`blocks.${i}.fc1.weight`),
      fc1B: load1D(`blocks.${i}.fc1.bias`),
      fc2W: loadW(`blocks.${i}.fc2.weight`),
      fc2B: load1D(`blocks.${i}.fc2.bias`),
    });
  }
  return {
    inW: loadW('in_proj.0.weight'),
    inB: load1D('in_proj.0.bias'),
    inLnW: load1D('in_proj.1.weight'),
    inLnB: load1D('in_proj.1.bias'),
    blocks,
    fLnW: load1D('final_norm.weight'),
    fLnB: load1D('final_norm.bias'),
    headW: loadW('head.weight'),
    headB: load1D('head.bias'),
  };
}

export function runResidualMlp(inp: Float32Array, weights: ResidualMlpWeights): Float32Array {
  let h = silu(layerNorm(linear(inp, weights.inW, weights.inB), weights.inLnW, weights.inLnB));
  for (const blk of weights.blocks) {
    const z = layerNorm(h, blk.lnW, blk.lnB);
    const f1 = silu(linear(z, blk.fc1W, blk.fc1B));
    const f2 = linear(f1, blk.fc2W, blk.fc2B);
    for (let i = 0; i < h.length; i++) h[i] += f2[i];
  }
  h = layerNorm(h, weights.fLnW, weights.fLnB);
  return linear(h, weights.headW, weights.headB);
}

export function decodeOrnamentHead(raw: Float32Array): OrnamentHeadPrediction {
  const kPred = clamp(Math.round(Math.pow(2, raw[0])), 3, 24);
  const landing = 0.15 + 0.84 / (1 + Math.exp(-raw[1]));
  const dLogits = raw.subarray(2, 17);
  let maxD = -Infinity;
  for (let i = 0; i < 15; i++) if (dLogits[i] > maxD) maxD = dLogits[i];
  let sumExp = 0;
  const exps = new Float32Array(15);
  for (let i = 0; i < 15; i++) {
    exps[i] = Math.exp(dLogits[i] - maxD);
    sumExp += exps[i];
  }
  const timing16 = new Float32Array(16);
  let acc = 0;
  for (let i = 0; i < 15; i++) {
    acc += exps[i] / sumExp;
    timing16[i + 1] = Math.min(1.0, acc);
  }
  timing16[15] = 1.0;

  const vel16 = new Float32Array(16);
  for (let i = 0; i < 16; i++) vel16[i] = 1.5 * Math.tanh(raw[17 + i] * 0.7);
  const legato = 0.35 + 1.65 / (1 + Math.exp(-raw[33]));
  const hostStretch = raw.length >= 35 ? 0.25 * Math.tanh(raw[34]) : undefined;
  const turnLinger = raw.length >= 36 ? 1 / (1 + Math.exp(-raw[35])) : undefined;
  return { kPred, landing, timing16, vel16, legato, hostStretch, turnLinger };
}

export function decodeMicroGestureHeadV12(raw: ArrayLike<number>): MicroGestureHeadPrediction {
  const f = raw instanceof Float32Array ? raw : Float32Array.from(raw);
  const classic = decodeOrnamentHead(f.subarray(0, 36));
  const sig = (x: number) => 1 / (1 + Math.exp(-x));
  return {
    ...classic,
    graceOnBeatProb: sig(f[36] ?? 0),
    graceDurLog: -5.5 + 4.5 * sig(f[37] ?? 0),
    stealRatio: sig(f[38] ?? 0),
    graceVelDelta: 1.5 * Math.tanh((f[39] ?? 0) * 0.7),
    unnotatedRollProb: sig(f[40] ?? 0),
    unnotatedRollDir: Math.tanh(f[41] ?? 0),
    unnotatedRollSpan: 0.015 + 0.165 * sig(f[42] ?? 0),
    unnotatedRollAccel: Math.tanh(f[43] ?? 0),
  };
}
