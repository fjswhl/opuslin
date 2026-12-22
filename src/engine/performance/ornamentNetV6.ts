/**
 * Pure-TypeScript FP16 runner for `OpuslinOrnamentNetV6` (~464k params, ~0.87 MiB packed).
 *
 * Jointly conditioned on the main v6 model's `phrase_tension`, `pos_in_phrase`,
 * `is_phrase_cadence`, `log_tempo_local` (`ctx_28`) PLUS the continuous 32-D Style VAE
 * latent `z_style`, then shaped with Opuslin's double-escapement acoustic trill contour.
 */

import { unpackAsset } from '../assetPacks';
import type { SimpleNote } from '../arpeggio';
import { registerNeuralOrnamentRealizer, type ScoreOrnament } from '../ornaments';
import type { OrnamentPredictionV5 } from './ornamentNetV5';
import { realizeOrnamentNeuralV5 } from './ornamentNetV5';
import type { OrnamentContextTuple } from './types';

const STYLE_DIM = 32;
const ZERO_STYLE = new Float32Array(STYLE_DIM);

interface Fp16TensorJson {
  shape: number[];
  b64: string;
}

export interface OrnamentNetV6Json {
  version: 6;
  in_dim: number;
  style_dim: number;
  knots: number;
  style_protos: number[][];
  weights: Record<string, Fp16TensorJson>;
}

interface DenseMatrix {
  rows: number;
  cols: number;
  w: Float32Array;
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
    if (e === 0) val = (m / 1024) * 6.103515625e-5;
    else if (e === 31) val = m ? NaN : Infinity;
    else val = (1 + m / 1024) * Math.pow(2, e - 15);
    out[i] = s ? -val : val;
  }
  return out;
}

export class NeuralOrnamentEngineV6 {
  private readonly styleProtos: Float32Array[];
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

  constructor(jsonObj: OrnamentNetV6Json) {
    const W = jsonObj.weights;
    const loadW = (name: string): DenseMatrix => ({
      rows: W[name].shape[0],
      cols: W[name].shape[1] ?? 1,
      w: decodeF16ToF32(W[name].b64),
    });
    const load1D = (name: string): Float32Array => decodeF16ToF32(W[name].b64);

    this.styleProtos = (jsonObj.style_protos ?? []).map((row) => Float32Array.from(row));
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

  predict(ctx28: Float32Array, styleId = 0, zStyle?: Float32Array): OrnamentPredictionV5 {
    const sid = clamp(Math.round(styleId), 0, Math.max(0, this.styleProtos.length - 1));
    const z = zStyle && zStyle.length === STYLE_DIM
      ? zStyle
      : this.styleProtos[sid] ?? ZERO_STYLE;

    const inp = new Float32Array(28 + STYLE_DIM);
    inp.set(ctx28.subarray(0, Math.min(28, ctx28.length)), 0);
    inp.set(z.subarray(0, STYLE_DIM), 28);

    let h = NeuralOrnamentEngineV6.silu(
      NeuralOrnamentEngineV6.layerNorm(
        NeuralOrnamentEngineV6.linear(inp, this.inW, this.inB),
        this.inLnW,
        this.inLnB,
      ),
    );
    for (const blk of this.blocks) {
      const zH = NeuralOrnamentEngineV6.layerNorm(h, blk.lnW, blk.lnB);
      const f1 = NeuralOrnamentEngineV6.silu(NeuralOrnamentEngineV6.linear(zH, blk.fc1W, blk.fc1B));
      const f2 = NeuralOrnamentEngineV6.linear(f1, blk.fc2W, blk.fc2B);
      for (let i = 0; i < h.length; i++) h[i] += f2[i];
    }
    h = NeuralOrnamentEngineV6.layerNorm(h, this.fLnW, this.fLnB);
    const raw = NeuralOrnamentEngineV6.linear(h, this.headW, this.headB);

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

export function realizeOrnamentNeuralV6(
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  engine: NeuralOrnamentEngineV6,
  styleId = 0,
  flourish = 0,
  jointCtx?: OrnamentContextTuple,
): SimpleNote[] | null {
  // Adapter so `realizeOrnamentNeuralV5`'s battle-tested pitch/double-escapement contour
  // invokes `NeuralOrnamentEngineV6` with the 28-dim joint phrase context + 32-D `z_style`!
  const adapter = {
    predict: (ctx24: Float32Array, sid = 0): OrnamentPredictionV5 => {
      const ctx28 = new Float32Array(28);
      ctx28.set(ctx24, 0);
      if (jointCtx) {
        ctx28[24] = clamp(jointCtx[0], -1.0, 1.0);   // phrase_tension
        ctx28[25] = clamp(jointCtx[1], 0.0, 1.0);    // pos_in_phrase
        ctx28[26] = clamp(jointCtx[2], 0.0, 1.0);    // is_phrase_cadence
        ctx28[27] = clamp(jointCtx[3], -1.45, 1.45); // log_tempo_local
      } else {
        ctx28[25] = 0.5;
      }
      return engine.predict(ctx28, sid);
    },
  };
  return realizeOrnamentNeuralV5(
    host,
    mark,
    prev,
    next,
    adapter as unknown as Parameters<typeof realizeOrnamentNeuralV5>[4],
    styleId,
    flourish,
  );
}

let loadedEngineV6: NeuralOrnamentEngineV6 | null = null;
let loadingPromiseV6: Promise<NeuralOrnamentEngineV6 | null> | null = null;

export function getLoadedOrnamentNetV6(): NeuralOrnamentEngineV6 | null {
  return loadedEngineV6;
}

export function setOrnamentNetV6(engine: NeuralOrnamentEngineV6 | null): void {
  loadedEngineV6 = engine;
  registerNeuralOrnamentRealizer(
    engine
      ? (host, mark, prev, next, styleId, flourish, jointCtx) =>
          realizeOrnamentNeuralV6(host, mark, prev, next, engine, styleId, flourish, jointCtx)
      : null,
  );
}

export function ensureOrnamentNetV6(read = unpackAsset): Promise<NeuralOrnamentEngineV6 | null> {
  if (loadedEngineV6) return Promise.resolve(loadedEngineV6);
  if (loadingPromiseV6) return loadingPromiseV6;
  loadingPromiseV6 = import('./graphs.json')
    .then(({ default: graphs }) => {
      const pack = (graphs as Record<string, (typeof graphs)['rubato_wg']>)['rubato_ornaments'];
      if (!pack) return null;
      return read({ path: '/performance-packs/rubato_ornaments', pack }).then((bytes) => {
        const json = JSON.parse(new TextDecoder().decode(bytes)) as OrnamentNetV6Json;
        if (json.version !== 6 || !json.weights) return null;
        const engine = new NeuralOrnamentEngineV6(json);
        setOrnamentNetV6(engine);
        return engine;
      });
    })
    .catch(() => {
      loadingPromiseV6 = null;
      return null;
    });
  return loadingPromiseV6;
}
