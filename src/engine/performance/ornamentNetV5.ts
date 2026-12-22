/**
 * Pure-TypeScript INT8 runner for `OpuslinOrnamentNetV5` (~464k params, ~450 KB packed).
 *
 * Learned directly from 9,424 real concert-pianist trills, turns, and mordents harvested
 * from human MIDI performances. Runs synchronously in < 0.15 ms per ornament once loaded
 * from `/performance-packs/rubato_ornaments` (cached in `pianora-asset-packs-v1`).
 */

import { unpackAsset } from '../assetPacks';
import type { SimpleNote } from '../arpeggio';
import { registerNeuralOrnamentRealizer, type ScoreOrnament } from '../ornaments';
import type { OrnamentNetV6Json } from './ornamentNetV6';

interface QuantizedTensorJson {
  shape: number[];
  q8?: string;
  scale?: number[];
  f16?: string;
}

export interface OrnamentNetV5Json {
  version?: number;
  tensors: Record<string, QuantizedTensorJson>;
}

interface DenseMatrix {
  rows: number;
  cols: number;
  w: Float32Array;
}

export interface OrnamentPredictionV5 {
  kPred: number;
  landing: number;
  timing16: Float32Array;
  vel16: Float32Array;
  legato: number;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodeF16ToF32(b64: string): Float32Array {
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
    if (e === 0) val = (m / 1024) * 6.103515625e-5; // 2^-14
    else if (e === 31) val = m ? NaN : Infinity;
    else val = (1 + m / 1024) * Math.pow(2, e - 15);
    out[i] = s ? -val : val;
  }
  return out;
}

function decodeQ8Linear(obj: QuantizedTensorJson): DenseMatrix {
  const raw = base64ToBytes(obj.q8!);
  const q = new Int8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  const rows = obj.shape[0];
  const cols = obj.shape[1] ?? 1;
  const w = new Float32Array(rows * cols);
  const scales = obj.scale!;
  for (let r = 0; r < rows; r++) {
    const sc = scales[r];
    const off = r * cols;
    for (let c = 0; c < cols; c++) w[off + c] = q[off + c] * sc;
  }
  return { rows, cols, w };
}

export class NeuralOrnamentEngineV5 {
  private readonly styleEmb: DenseMatrix;
  private readonly inW: DenseMatrix;
  private readonly inB: Float32Array;
  private readonly inLnW: Float32Array;
  private readonly inLnB: Float32Array;
  private readonly blocks: {
    lnW: Float32Array;
    lnB: Float32Array;
    fc1W: DenseMatrix;
    fc1B: Float32Array;
    fc2W: DenseMatrix;
    fc2B: Float32Array;
  }[];
  private readonly fLnW: Float32Array;
  private readonly fLnB: Float32Array;
  private readonly headW: DenseMatrix;
  private readonly headB: Float32Array;

  constructor(jsonObj: OrnamentNetV5Json) {
    const T = jsonObj.tensors;
    const loadW = (name: string): DenseMatrix =>
      T[name].q8
        ? decodeQ8Linear(T[name])
        : { rows: T[name].shape[0], cols: T[name].shape[1] ?? 1, w: decodeF16ToF32(T[name].f16!) };
    const load1D = (name: string): Float32Array => decodeF16ToF32(T[name].f16!);

    this.styleEmb = loadW('style_emb.weight');
    this.inW = loadW('in_proj.0.weight');
    this.inB = load1D('in_proj.0.bias');
    this.inLnW = load1D('in_proj.1.weight');
    this.inLnB = load1D('in_proj.1.bias');
    this.blocks = [0, 1, 2].map((i) => ({
      lnW: load1D(`blocks.${i}.norm.weight`),
      lnB: load1D(`blocks.${i}.norm.bias`),
      fc1W: loadW(`blocks.${i}.fc1.weight`),
      fc1B: load1D(`blocks.${i}.fc1.bias`),
      fc2W: loadW(`blocks.${i}.fc2.weight`),
      fc2B: load1D(`blocks.${i}.fc2.bias`),
    }));
    this.fLnW = load1D('final_norm.weight');
    this.fLnB = load1D('final_norm.bias');
    this.headW = loadW('head.weight');
    this.headB = load1D('head.bias');
  }

  private static linear(x: Float32Array, lin: DenseMatrix, bias: Float32Array): Float32Array {
    const out = new Float32Array(lin.rows);
    for (let r = 0; r < lin.rows; r++) {
      let s = bias[r];
      const off = r * lin.cols;
      for (let c = 0; c < lin.cols; c++) s += lin.w[off + c] * x[c];
      out[r] = s;
    }
    return out;
  }

  private static layerNorm(x: Float32Array, w: Float32Array, b: Float32Array): Float32Array {
    const n = x.length;
    let mean = 0;
    for (let i = 0; i < n; i++) mean += x[i];
    mean /= n;
    let v = 0;
    for (let i = 0; i < n; i++) {
      const d = x[i] - mean;
      v += d * d;
    }
    const inv = 1 / Math.sqrt(v / n + 1e-5);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = (x[i] - mean) * inv * w[i] + b[i];
    return out;
  }

  private static silu(x: Float32Array): Float32Array {
    const out = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = x[i] / (1 + Math.exp(-x[i]));
    return out;
  }

  predict(ctx24: Float32Array, styleId = 0): OrnamentPredictionV5 {
    const sOff = clamp(Math.round(styleId), 0, 15) * 32;
    const inp = new Float32Array(56);
    inp.set(ctx24, 0);
    for (let i = 0; i < 32; i++) inp[24 + i] = this.styleEmb.w[sOff + i];

    let h = NeuralOrnamentEngineV5.silu(
      NeuralOrnamentEngineV5.layerNorm(
        NeuralOrnamentEngineV5.linear(inp, this.inW, this.inB),
        this.inLnW,
        this.inLnB,
      ),
    );
    for (const blk of this.blocks) {
      const z = NeuralOrnamentEngineV5.layerNorm(h, blk.lnW, blk.lnB);
      const f1 = NeuralOrnamentEngineV5.silu(NeuralOrnamentEngineV5.linear(z, blk.fc1W, blk.fc1B));
      const f2 = NeuralOrnamentEngineV5.linear(f1, blk.fc2W, blk.fc2B);
      for (let i = 0; i < h.length; i++) h[i] += f2[i];
    }
    h = NeuralOrnamentEngineV5.layerNorm(h, this.fLnW, this.fLnB);
    const raw = NeuralOrnamentEngineV5.linear(h, this.headW, this.headB);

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
    return { kPred, landing, timing16, vel16, legato };
  }
}

let loadedEngine: NeuralOrnamentEngineV5 | null = null;
let loadingPromise: Promise<NeuralOrnamentEngineV5 | null> | null = null;

export function getLoadedOrnamentNetV5(): NeuralOrnamentEngineV5 | null {
  return loadedEngine;
}

export function setOrnamentNetV5(engine: NeuralOrnamentEngineV5 | null): void {
  loadedEngine = engine;
  registerNeuralOrnamentRealizer(
    engine ? (host, mark, prev, next, styleId, flourish) => realizeOrnamentNeuralV5(host, mark, prev, next, engine, styleId, flourish) : null,
  );
}

export function ensureOrnamentNetV5(read = unpackAsset): Promise<NeuralOrnamentEngineV5 | null> {
  if (loadedEngine) return Promise.resolve(loadedEngine);
  if (loadingPromise) return loadingPromise;
  loadingPromise = import('./graphs.json')
    .then(({ default: graphs }) => {
      const pack = (graphs as Record<string, (typeof graphs)['rubato_wg']>)[`rubato_ornaments`];
      if (!pack) return null;
      return read({ path: '/performance-packs/rubato_ornaments', pack }).then(async (bytes) => {
        const json = JSON.parse(new TextDecoder().decode(bytes)) as OrnamentNetV5Json & { weights?: unknown };
        if (json.version === 6 && json.weights) {
          const { NeuralOrnamentEngineV6, setOrnamentNetV6 } = await import('./ornamentNetV6');
          const v6 = new NeuralOrnamentEngineV6(json as unknown as OrnamentNetV6Json);
          setOrnamentNetV6(v6);
          return v6 as unknown as NeuralOrnamentEngineV5;
        }
        const engine = new NeuralOrnamentEngineV5(json);
        setOrnamentNetV5(engine);
        return engine;
      });
    })
    .catch(() => {
      loadingPromise = null;
      return null;
    });
  return loadingPromise;
}

function interp16(arr16: Float32Array, u: number): number {
  const pos = clamp(u, 0, 1) * 15;
  const lo = Math.floor(pos);
  const hi = Math.min(15, lo + 1);
  const f = pos - lo;
  return arr16[lo] * (1 - f) + arr16[hi] * f;
}

const KIND_TO_ID: Record<string, number> = {
  trill: 1,
  prall: 1,
  upprall: 1,
  downprall: 1,
  turn: 2,
  reverseturn: 3,
  mordent: 4,
  prallmordent: 5,
};

const PERIOD_TO_ERA: Record<string, number> = {
  baroque: 0,
  classical: 1,
  romantic: 2,
};

export function realizeOrnamentNeuralV5(
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  engine: NeuralOrnamentEngineV5,
  styleId = 0,
  flourish = 0,
): SimpleNote[] | null {
  if (host.p !== mark.pitch || mark.kind === 'tremolo' || mark.chordTremolo) return null;
  const gap = next ? next.s - host.s : host.d;
  const stretch = next && mark.writtenGap > 0 ? clamp(gap / mark.writtenGap, 0.4, 2.5) : 1.0;
  const writtenSpan = Math.min(gap, mark.writtenDuration * stretch);
  const measured = mark.second !== undefined || mark.last !== undefined;
  const carry =
    measured ||
    mark.tailTurn ||
    (mark.kind === 'trill' && mark.writtenDuration >= mark.quarterSeconds);
  const span = carry && next ? writtenSpan : Math.min(Math.max(0.045, host.d), writtenSpan);
  if (span < 0.045) return null;

  if (mark.tailTurn) {
    const { offset, upper, lower } = mark.tailTurn;
    const split = span * offset;
    const tail: SimpleNote = { ...host, s: host.s + split, d: span - split, scoreTime: host.scoreTime ?? host.s };
    const headMark: ScoreOrnament = { ...mark, tailTurn: undefined, writtenDuration: mark.writtenDuration * offset };
    const headNotes =
      realizeOrnamentNeuralV5(
        { ...host, d: split },
        { ...headMark, writtenGap: headMark.writtenDuration },
        prev,
        tail,
        engine,
        styleId,
        flourish,
      ) ?? [{ ...host, d: split }];
    const tailNotes =
      realizeOrnamentNeuralV5(
        tail,
        {
          ...headMark,
          kind: 'turn',
          upper,
          lower,
          writtenDuration: mark.writtenDuration * (1 - offset),
          writtenGap: mark.writtenGap - headMark.writtenDuration,
        },
        host,
        next,
        engine,
        styleId,
        flourish,
      ) ?? [tail];
    return [...headNotes, ...tailNotes];
  }

  const kd = KIND_TO_ID[mark.kind] ?? 1;
  const era = PERIOD_TO_ERA[mark.period ?? ''] ?? 2;
  const beatSec = Math.max(0.15, mark.quarterSeconds * stretch);
  const ctx = new Float32Array(24);
  ctx[kd - 1] = 1.0;
  ctx[5 + era] = 1.0;
  ctx[10] = clamp(Math.log2(span), -3.5, 2.5);
  ctx[11] = clamp(Math.log2(beatSec), -2.5, 1.5);
  ctx[12] = clamp(
    Math.log2(Math.max(0.02, mark.writtenDuration / Math.max(0.1, mark.quarterSeconds)) + 0.05) / 2.5,
    -1.5,
    2.0,
  );
  ctx[13] = (host.p - 60) / 24;
  ctx[14] = clamp((prev ? host.p - prev.p : 0) / 12, -2, 2);
  ctx[15] = clamp((next ? next.p - host.p : 0) / 12, -2, 2);
  ctx[16] = (host.v - 64) / 32;
  ctx[17] = ((next?.v ?? host.v) - 64) / 32;
  ctx[18] = clamp(((next?.v ?? host.v) - host.v) / 32, -1.5, 1.5);
  ctx[19] = 1.0;
  ctx[20] = host.p >= 60 ? 1.0 : -1.0;
  ctx[21] = clamp(span / beatSec, 0, 6) / 3;
  ctx[22] = 1.0;
  ctx[23] =
    mark.kind === 'turn' ||
    mark.kind === 'reverseturn' ||
    mark.kind === 'mordent' ||
    mark.kind === 'prallmordent' ||
    mark.ending
      ? 1.0
      : 0.0;

  const pred = engine.predict(ctx, styleId);
  const { pitch: p, upper, lower, kind } = mark;
  const upperStart =
    mark.baroque ||
    mark.period === 'baroque' ||
    (mark.period === 'classical' && mark.writtenDuration >= mark.quarterSeconds);
  const start = mark.start ?? (kind === 'trill' && upperStart && prev?.p !== upper ? 'upper' : 'main');
  const first = start === 'upper' ? upper : start === 'below' ? lower : p;

  const isLongTrill = kind === 'trill' && span >= 0.55;
  const isVeryLongTrill = kind === 'trill' && span >= 1.9;
  const isRomantic = era === 2;

  let pitches: number[];
  if (kind === 'turn' || kind === 'reverseturn') {
    const opening = kind === 'turn' ? upper : lower;
    const resolution = kind === 'turn' ? lower : upper;
    const count = clamp(Math.round(mark.beats ?? (mark.start === 'main' ? 5 : 4)), 3, 6);
    pitches = Array.from({ length: count - 2 }, (_, i) => ((i % 2 === 0) === (mark.start !== 'main') ? opening : p));
    pitches.push(resolution, p);
    if (mark.start) pitches[0] = first;
  } else if (kind === 'upprall' || kind === 'downprall') {
    pitches = [kind === 'upprall' ? lower : upper, p, upper, p, upper, p];
  } else if (kind === 'prallmordent') {
    const maxPairs = Math.max(1, Math.min(4, Math.floor((span / 0.055 - 2) / 2)));
    const pairs = clamp(Math.round((pred.kPred - 2) / 2), 1, maxPairs);
    pitches = Array.from({ length: pairs * 2 }, (_, i) => (i % 2 ? p : upper));
    pitches.push(lower, p);
  } else if (kind === 'mordent' || kind === 'prall') {
    const nb = kind === 'mordent' ? lower : upper;
    pitches = mark.long ? [p, nb, p, nb, p] : [p, nb, p];
  } else {
    // Register-calibrated shimmering concert trill rate:
    // High treble sings swiftly & lightly (~15.2-16.6/s); mid ~14.3/s; warm tenor/bass broader (~12.2/s).
    const regRate = p >= 84 ? 15.8 : p >= 72 ? 15.2 : p >= 62 ? 14.3 : 12.2;
    const detailScale = 1 + clamp(flourish, -0.5, 0.8) * 0.22;
    const neuralRate = (pred.kPred / Math.max(0.18, Math.min(span, 0.72))) * detailScale;
    const musicalRate = isLongTrill
      ? clamp(0.72 * regRate + 0.28 * clamp(neuralRate, 11.5, 16.6), p < 62 ? 11.2 : 13.5, p < 62 ? 13.4 : 16.6)
      : clamp(neuralRate, 9.0, 16.6);
    const maxFeasible = Math.max(3, Math.floor(span / 0.046));
    let targetK = mark.beats
      ? Math.round(mark.beats)
      : clamp(Math.round(isLongTrill ? span * musicalRate : pred.kPred * detailScale), 3, Math.min(64, maxFeasible));
    // Align final trill pitch cleanly into the resolution / following grace note.
    const wantEndMain = !(next && next.p === p);
    const startIsMain = first === p;
    const endsOnMain = (targetK % 2 === 1) === startIsMain;
    if (!mark.beats && endsOnMain !== wantEndMain) {
      targetK = targetK + 1 <= Math.min(64, maxFeasible) ? targetK + 1 : Math.max(3, targetK - 1);
    }
    const pair = startIsMain ? [p, upper] : [upper, p];
    pitches = Array.from({ length: targetK }, (_, i) => pair[i % 2]);
    pitches[0] = first;
  }

  if (mark.approach !== undefined && mark.approach !== pitches[0]) pitches.unshift(mark.approach);
  if (mark.departure !== undefined) pitches.push(mark.departure, p);
  else if (mark.ending) pitches.push(lower, p);
  if (pitches.length < 2 || pitches.some((mp) => !Number.isInteger(mp) || mp < 21 || mp > 108)) return null;

  const k = pitches.length;
  const isShortWave = kind === 'prall' || kind === 'mordent';
  const isPrepared = kind === 'prallmordent' || kind === 'downprall' || kind === 'upprall' || pitches[0] === upper;
  const defaultNeuralLanding =
    kind === 'trill'
      ? clamp(Math.max(pred.landing, (k - 1) / (k + (isLongTrill ? 0.06 : 0.15))), 0.6, isLongTrill ? 0.978 : 0.965)
      : isShortWave
        ? clamp(Math.min(pred.landing, ((k - 1) * 0.075) / Math.max(0.05, span)), 0.25, 0.68)
        : clamp(pred.landing, isPrepared ? 0.42 : 0.3, 0.88);
  const inferredLanding =
    mark.second === undefined
      ? defaultNeuralLanding
      : mark.second + (1 - mark.second) * ((k - 2) / Math.max(1, k - 1));
  const landing = clamp(mark.last ?? inferredLanding, 0.2, 0.98);

  const onsets: number[] = [];
  if (mark.second !== undefined && k > 2) {
    const splineStrength = isLongTrill ? 0.32 : 0.88;
    onsets.push(0);
    const tailSpan = Math.max(0.01, landing - mark.second);
    for (let i = 1; i < k; i++) {
      const u = (i - 1) / (k - 2);
      const nu = u * (1 - splineStrength) + interp16(pred.timing16, u) * splineStrength;
      onsets.push((mark.second + nu * tailSpan) * span);
    }
  } else if (isLongTrill) {
    // Breath-shaped concert speed curve for long sustained trills:
    // warm vocal opening lean -> effortless shimmering body -> graceful tail ritardando into resolution.
    const weights = new Float64Array(k - 1);
    let wTotal = 0;
    for (let i = 0; i < k - 1; i++) {
      const u = (i + 0.5) / (k - 1);
      const nLo = interp16(pred.timing16, i / (k - 1));
      const nHi = interp16(pred.timing16, (i + 1) / (k - 1));
      const neuralW = Math.max(0.35, (nHi - nLo) * (k - 1));
      const openBreath =
        i === 0 ? (isRomantic ? 0.54 : 0.26)
        : i === 1 ? (isRomantic ? 0.21 : 0.1)
        : i === 2 ? (isRomantic ? 0.08 : 0.04)
        : 0;
      const midBloom = isVeryLongTrill
        ? -0.06 * Math.sin(Math.pow(clamp((u - 0.12) / 0.62, 0, 1), 0.9) * Math.PI)
        : 0;
      const tailRit = isRomantic && u > 0.66 ? Math.pow((u - 0.66) / 0.34, 1.65) * 0.42 : 0;
      const organicWave = 0.026 * Math.sin(u * Math.PI * (isVeryLongTrill ? 4.2 : 2.8) + (p % 7));
      const breathW = 0.89 + openBreath + midBloom + tailRit + organicWave;
      const w = 0.84 * breathW + 0.16 * clamp(neuralW, 0.72, 1.35);
      weights[i] = w;
      wTotal += w;
    }
    onsets.push(0);
    let acc = 0;
    for (let i = 1; i < k; i++) {
      acc += (weights[i - 1] / wTotal) * landing * span;
      onsets.push(acc);
    }
  } else {
    const splineStrength = 0.88;
    for (let i = 0; i < k; i++) {
      const u = i / (k - 1);
      const nu = u * (1 - splineStrength) + interp16(pred.timing16, u) * splineStrength;
      onsets.push(nu * landing * span);
    }
  }

  // Loudness-matched double-escapement dynamic contour for sustained trills:
  // Keeps body strikes inside the warm felt range (eliminating metallic SoundFont velocity-layer clacks),
  // while softRepeat=true routes i >= 1 to the dedicated soft-felt repetition channel (CC73=72 + CC7 gain match).
  const regTrim = p >= 92 ? -10 : p >= 84 ? -8 : p < 62 ? -6 : -7;
  const baseBodyVel = clamp(Math.round(host.v * 0.8 + 2 + regTrim), 32, 74);
  const peakBoost = isVeryLongTrill ? 8.0 : 6.5;
  const maxBodyVel = host.v <= 90 ? 68 : clamp(Math.round(68 + (host.v - 90) * 1.1), 68, 84);
  const minBodyVel = host.v >= 82 ? 58 : host.v >= 72 ? 54 : 26;
  const entryVel = clamp(Math.round(host.v * 0.88 - (p >= 92 ? 4 : 2)), 40, Math.min(86, maxBodyVel + 6));
  const nextVel = next ? clamp(next.v, 36, 94) : baseBodyVel + 4;

  const realized: SimpleNote[] = [];
  for (let i = 0; i < k; i++) {
    const u = i / (k - 1);
    const s = host.s + onsets[i];
    const nextS = i + 1 < k ? host.s + onsets[i + 1] : host.s + span;
    const ioi = Math.max(0.024, nextS - s);

    let dur: number;
    let vel: number;
    let softRepeat = false;

    if (isLongTrill) {
      // Cross-key finger-legato overlap (1.50x IOI), clamped safely 12ms before re-striking the same key.
      let sameKeyGap = span - onsets[i] + 0.04;
      for (let j = i + 1; j < k; j++) {
        if (pitches[j] === pitches[i]) {
          sameKeyGap = onsets[j] - onsets[i];
          break;
        }
      }
      dur =
        i === k - 1
          ? Math.max(0.045, Math.min(gap - onsets[i], (span - onsets[i]) * 1.08))
          : Math.max(0.036, Math.min(ioi * 1.5, sameKeyGap - 0.012));

      if (i === 0) {
        vel = entryVel;
      } else {
        const swell = Math.sin(Math.pow(u, 0.9) * Math.PI) * peakBoost;
        const startDip = i === 1 ? -3.0 : i === 2 ? -1.5 : 0;
        const tailTaper =
          u > 0.65
            ? -Math.pow((u - 0.65) / 0.35, 1.4) * 4.5 + (nextVel - baseBodyVel) * 0.14 * ((u - 0.65) / 0.35)
            : 0;
        const neuralV = interp16(pred.vel16, u) * 18 * 0.12;
        const fingerAsym = pitches[i] === p ? 1.3 : -1.7;
        const microHuman = Math.sin(i * 1.618 + (p % 5)) * 1.1;
        vel = clamp(
          Math.round(baseBodyVel + swell + startDip + tailTaper + neuralV + fingerAsym + microHuman),
          minBodyVel,
          maxBodyVel,
        );
        softRepeat = true;
      }
    } else {
      dur =
        i === k - 1
          ? Math.max(0.04, Math.min(gap - onsets[i], (span - onsets[i]) * clamp(pred.legato, 0.95, 1.08)))
          : Math.max(0.03, ioi * clamp(pred.legato, 0.88, 1.12));
      const vShift = interp16(pred.vel16, u) * 32 * 0.52;
      const trillBodyOffset = kind === 'trill' ? (i === 0 ? 0 : -5) : 0;
      vel = clamp(Math.round(host.v + trillBodyOffset + vShift), 16, 118);
    }

    realized.push({
      p: pitches[i],
      s,
      d: dur,
      v: vel,
      scoreTime: host.scoreTime ?? host.s,
      ...(softRepeat ? { softRepeat: true } : {}),
    });
  }
  return realized;
}
