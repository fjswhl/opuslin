/**
 * Pure-TypeScript FP16 runner for `OpuslinOrnamentNetV6` (in=28+32) AND `OpuslinOrnamentNetV9` (in=40+32).
 *
 * Jointly conditioned on the main Rubato model's Phrase Conductor, Macro Form, and Polyphonic context
 * PLUS the continuous 32-D Style VAE latent `z_style`, predicting trill/turn/mordent timing, velocity,
 * legato, and (in v9) `host_stretch` & `turn_linger`!
 */

import { unpackAsset } from '../assetPacks';
import type { SimpleNote } from '../arpeggio';
import { registerNeuralOrnamentRealizer, type ScoreOrnament } from '../ornaments';
import {
  clamp,
  decodeF16ToF32,
  decodeOrnamentHead,
  loadResidualMlpWeights,
  runResidualMlp,
  type DenseMatrix,
  type ResidualMlpWeights,
} from './mlpPrimitives';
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
  version: 6 | 9;
  rubato_version?: number;
  in_dim: number;
  style_dim: number;
  knots: number;
  style_protos: number[][];
  weights: Record<string, Fp16TensorJson>;
}

export class NeuralOrnamentEngineV6 {
  readonly version: 6 | 9;
  readonly inDim: number;
  private readonly styleProtos: Float32Array[];
  private readonly mlp: ResidualMlpWeights;

  constructor(jsonObj: OrnamentNetV6Json) {
    this.version = jsonObj.version === 9 ? 9 : 6;
    this.inDim = jsonObj.in_dim ?? (this.version === 9 ? 40 : 28);
    const W = jsonObj.weights;
    const loadW = (name: string): DenseMatrix => ({
      rows: W[name].shape[0],
      cols: W[name].shape[1] ?? 1,
      w: decodeF16ToF32(W[name].b64),
    });
    const load1D = (name: string): Float32Array => decodeF16ToF32(W[name].b64);

    this.styleProtos = (jsonObj.style_protos ?? []).map((row) => Float32Array.from(row));
    this.mlp = loadResidualMlpWeights(loadW, load1D);
  }

  predict(ctx: Float32Array, styleId = 0, zStyle?: Float32Array): OrnamentPredictionV5 {
    const sid = clamp(Math.round(styleId), 0, Math.max(0, this.styleProtos.length - 1));
    const z = zStyle && zStyle.length === STYLE_DIM
      ? zStyle
      : this.styleProtos[sid] ?? ZERO_STYLE;

    const inp = new Float32Array(this.inDim + STYLE_DIM);
    inp.set(ctx.subarray(0, Math.min(this.inDim, ctx.length)), 0);
    inp.set(z.subarray(0, STYLE_DIM), this.inDim);

    return decodeOrnamentHead(runResidualMlp(inp, this.mlp));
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
  const adapter = {
    predict: (ctx24: Float32Array, sid = 0): OrnamentPredictionV5 => {
      const ctx = new Float32Array(engine.inDim);
      ctx.set(ctx24, 0);
      if (jointCtx) {
        ctx[24] = clamp(jointCtx[0], -1.0, 1.0);   // phrase_tension
        ctx[25] = clamp(jointCtx[1], 0.0, 1.0);    // pos_in_phrase
        ctx[26] = clamp(jointCtx[2], 0.0, 1.0);    // is_phrase_cadence
        ctx[27] = clamp(jointCtx[3], -1.45, 1.45); // log_tempo_local
        if (engine.inDim >= 40) {
          if (jointCtx.length >= 16) {
            for (let k = 0; k < 12; k++) ctx[28 + k] = Number.isFinite(jointCtx[4 + k]) ? jointCtx[4 + k] : 0;
          } else {
            ctx[28] = 0.0;
            ctx[29] = ctx[27];
            ctx[30] = ctx[24];
            ctx[31] = 0.25;
            ctx[32] = 0.35;
            ctx[33] = -0.20 * ctx[26];
            ctx[34] = Math.max(0.0, ctx[24]);
            ctx[35] = 0.0;
            ctx[36] = 0.75;
            ctx[37] = 0.45;
            ctx[38] = 0.40;
            ctx[39] = 0.15;
          }
        }
      } else {
        ctx[25] = 0.5;
        if (engine.inDim >= 40) {
          ctx[31] = 0.25;
          ctx[32] = 0.35;
          ctx[36] = 0.75;
          ctx[37] = 0.45;
          ctx[38] = 0.40;
          ctx[39] = 0.15;
        }
      }
      return engine.predict(ctx, sid);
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
        if ((json.version !== 6 && json.version !== 9) || !json.weights) return null;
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
