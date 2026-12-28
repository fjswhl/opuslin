/**
 * Pure-TypeScript FP16 runner for `OpuslinOrnamentNetV6` (in=28+32), `V9`/`V10` (in=40+32),
 * AND `OpuslinOrnamentNetV11` (in=44+32 with extended kind & Nachschlag tail-turn flags).
 *
 * Jointly conditioned on the main Rubato model's Phrase Conductor, Macro Form, and Polyphonic context
 * PLUS the continuous 32-D Style VAE latent `z_style`, predicting trill/turn/mordent timing, velocity,
 * legato, and (in v9/v10/v11) `host_stretch` & `turn_linger`!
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
  type OrnamentHeadPrediction,
  type ResidualMlpWeights,
} from './mlpPrimitives';
import type { OrnamentContextTuple } from './types';

const STYLE_DIM = 32;
const ZERO_STYLE = new Float32Array(STYLE_DIM);

interface Fp16TensorJson {
  shape: number[];
  b64: string;
}

export interface OrnamentNetV6Json {
  version: 6 | 9 | 10 | 11;
  rubato_version?: number;
  in_dim: number;
  style_dim: number;
  knots: number;
  style_protos: number[][];
  weights: Record<string, Fp16TensorJson>;
}

export class NeuralOrnamentEngineV6 {
  readonly version: 6 | 9 | 10 | 11;
  readonly inDim: number;
  private readonly styleProtos: Float32Array[];
  private readonly mlp: ResidualMlpWeights;

  constructor(jsonObj: OrnamentNetV6Json) {
    this.version =
      jsonObj.version === 11 ? 11 : jsonObj.version === 10 ? 10 : jsonObj.version === 9 ? 9 : 6;
    this.inDim = jsonObj.in_dim ?? (this.version >= 11 ? 44 : this.version >= 9 ? 40 : 28);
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

  predict(ctx: Float32Array, styleId = 0, zStyle?: Float32Array): OrnamentHeadPrediction {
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
      realizeOrnamentNeuralV6(
        { ...host, d: split },
        { ...headMark, writtenGap: headMark.writtenDuration },
        prev,
        tail,
        engine,
        styleId,
        flourish,
        jointCtx,
      ) ?? [{ ...host, d: split }];
    const tailNotes =
      realizeOrnamentNeuralV6(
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
        jointCtx,
      ) ?? [tail];
    return [...headNotes, ...tailNotes];
  }

  const kd = KIND_TO_ID[mark.kind] ?? 1;
  const era = PERIOD_TO_ERA[mark.period ?? ''] ?? 2;
  const beatSec = Math.max(0.15, mark.quarterSeconds * stretch);
  const ctx = new Float32Array(engine.inDim);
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

  if (engine.inDim >= 44) {
    // Extended v11 kind flags `[is_tremolo, is_grace_acciaccatura, is_grace_appoggiatura, has_nachschlag]`
    ctx[40] = 0.0;
    ctx[41] = 0.0;
    ctx[42] = 0.0;
    ctx[43] = mark.ending || mark.tailTurn ? 1.0 : 0.0;
  }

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
      const lingerScale = pred.turnLinger !== undefined ? 0.65 + 0.70 * clamp(pred.turnLinger, 0, 1) : 1.0;
      const tailRit = isRomantic && u > 0.66 ? Math.pow((u - 0.66) / 0.34, 1.65) * 0.42 * lingerScale : 0;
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

let loadedEngineV6: NeuralOrnamentEngineV6 | null = null;
let loadingPromiseV6: Promise<NeuralOrnamentEngineV6 | null> | null = null;

export function getLoadedOrnamentNetV6(): NeuralOrnamentEngineV6 | null {
  return loadedEngineV6;
}

export function setOrnamentNetV6(engine: NeuralOrnamentEngineV6 | null): void {
  loadedEngineV6 = engine;
  if (!engine) loadingPromiseV6 = null;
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
        if (
          (json.version !== 6 && json.version !== 9 && json.version !== 10 && json.version !== 11) ||
          !json.weights
        ) {
          return null;
        }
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
