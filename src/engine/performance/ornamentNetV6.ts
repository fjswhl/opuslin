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
  version: 6;
  in_dim: number;
  style_dim: number;
  knots: number;
  style_protos: number[][];
  weights: Record<string, Fp16TensorJson>;
}

export class NeuralOrnamentEngineV6 {
  private readonly styleProtos: Float32Array[];
  private readonly mlp: ResidualMlpWeights;

  constructor(jsonObj: OrnamentNetV6Json) {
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

  predict(ctx28: Float32Array, styleId = 0, zStyle?: Float32Array): OrnamentPredictionV5 {
    const sid = clamp(Math.round(styleId), 0, Math.max(0, this.styleProtos.length - 1));
    const z = zStyle && zStyle.length === STYLE_DIM
      ? zStyle
      : this.styleProtos[sid] ?? ZERO_STYLE;

    const inp = new Float32Array(28 + STYLE_DIM);
    inp.set(ctx28.subarray(0, Math.min(28, ctx28.length)), 0);
    inp.set(z.subarray(0, STYLE_DIM), 28);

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
