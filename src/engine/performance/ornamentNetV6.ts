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
import {
  registerNeuralGroupRealizers,
  registerNeuralOrnamentRealizer,
  type ScoreOrnament,
} from '../ornaments';
import {
  HL_ORNAMENT_TAG_DIM,
  hlOrnamentKindIdFromName,
  populateOrnamentNeighborCtx,
  populateOrnamentNeighborCtxFromPitches,
  predictHlOrnament,
  type HlOrnamentPrediction,
} from './hlOrnaments';
import {
  clamp,
  decodeF16ToF32,
  decodeMicroGestureHeadV12,
  decodeOrnamentHead,
  loadResidualMlpWeights,
  runResidualMlp,
  type DenseMatrix,
  type MicroGestureHeadPrediction,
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
    const z =
      zStyle && zStyle.length === STYLE_DIM ? zStyle : (this.styleProtos[sid] ?? ZERO_STYLE);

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

function buildOrnamentCtxV11(
  engine: NeuralOrnamentEngineV6,
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  span: number,
  beatSec: number,
  hasNachschlag: boolean,
  jointCtx?: OrnamentContextTuple,
): Float32Array {
  const era = PERIOD_TO_ERA[mark.period ?? ''] ?? 2;
  const ctx = new Float32Array(engine.inDim);
  const isGrace = mark.kind === 'acciaccatura' || mark.kind === 'appoggiatura';
  if (mark.kind === 'tremolo') {
    // Matches `build_ornaments_v11.py:328` (rapid reiteration family)
    ctx[0] = 0.5;
  } else if (isGrace) {
    // Matches `build_ornaments_v11.py:330` (short pre-beat/on-beat grace family)
    ctx[3] = 0.5;
  } else {
    const kd = KIND_TO_ID[mark.kind] ?? 1;
    ctx[kd - 1] = 1.0;
  }
  ctx[5 + era] = 1.0;
  ctx[10] = clamp(Math.log2(Math.max(0.05, span)), -3.5, 2.5);
  ctx[11] = clamp(Math.log2(beatSec), -2.5, 1.5);
  ctx[12] = clamp(
    Math.log2(Math.max(0.02, mark.writtenDuration / Math.max(0.1, mark.quarterSeconds)) + 0.05) /
      2.5,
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
  if (isGrace) {
    populateOrnamentNeighborCtxFromPitches(ctx, host.p, next ? [next.p] : []);
  } else if (mark.kind === 'tremolo') {
    populateOrnamentNeighborCtx(
      ctx,
      Math.max(0, mark.upper - host.p),
      Math.max(0, host.p - mark.lower),
    );
  } else if (mark.kind === 'mordent') {
    populateOrnamentNeighborCtx(ctx, 0, Math.max(0, host.p - mark.lower));
  } else if (mark.kind === 'trill' || mark.kind === 'prall') {
    const usesLower = Boolean(hasNachschlag || mark.ending || mark.departure !== undefined);
    populateOrnamentNeighborCtx(
      ctx,
      Math.max(0, mark.upper - host.p),
      usesLower ? Math.max(0, host.p - mark.lower) : 0,
    );
  } else {
    populateOrnamentNeighborCtx(
      ctx,
      Math.max(0, mark.upper - host.p),
      Math.max(0, host.p - mark.lower),
    );
  }

  if (jointCtx) {
    ctx[24] = clamp(jointCtx[0], -1.0, 1.0); // phrase_tension
    ctx[25] = clamp(jointCtx[1], 0.0, 1.0); // pos_in_phrase
    ctx[26] = clamp(jointCtx[2], 0.0, 1.0); // is_phrase_cadence
    ctx[27] = clamp(jointCtx[3], -1.45, 1.45); // log_tempo_local
    if (engine.inDim >= 40) {
      if (jointCtx.length >= 16) {
        for (let k = 0; k < 12; k++)
          ctx[28 + k] = Number.isFinite(jointCtx[4 + k]) ? jointCtx[4 + k] : 0;
      } else {
        ctx[28] = 0.0;
        ctx[29] = ctx[27];
        ctx[30] = ctx[24];
        ctx[31] = 0.25;
        ctx[32] = 0.35;
        ctx[33] = -0.2 * ctx[26];
        ctx[34] = Math.max(0.0, ctx[24]);
        ctx[35] = 0.0;
        ctx[36] = 0.75;
        ctx[37] = 0.45;
        ctx[38] = 0.4;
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
      ctx[38] = 0.4;
      ctx[39] = 0.15;
    }
  }

  if (engine.inDim >= 44) {
    // Extended v11 kind flags `[is_tremolo, is_grace_acciaccatura, is_grace_appoggiatura, has_nachschlag]`
    ctx[40] = mark.kind === 'tremolo' ? 1.0 : 0.0;
    ctx[41] = mark.kind === 'acciaccatura' ? 1.0 : 0.0;
    ctx[42] = mark.kind === 'appoggiatura' ? 1.0 : 0.0;
    ctx[43] = hasNachschlag ? 1.0 : 0.0;
  }
  return ctx;
}

/**
 * Build the exact 32-D `tag32` vector for `hlOrnaments.ts` (`predictHlOrnament`)
 * with real score neighbor intervals wired into `tag[22..23]` via `populateOrnamentNeighborCtx`.
 */
export function buildHlOrnamentTag32(
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  span: number,
  beatSec: number,
  hasNachschlag: boolean,
  jointCtx?: OrnamentContextTuple,
  neighborPitches?: readonly number[],
): Float32Array {
  const era = PERIOD_TO_ERA[mark.period ?? ''] ?? 2;
  const tag = new Float32Array(HL_ORNAMENT_TAG_DIM);
  const isGrace = mark.kind === 'acciaccatura' || mark.kind === 'appoggiatura';
  if (mark.kind === 'tremolo') {
    tag[0] = 0.5;
  } else if (isGrace) {
    tag[3] = 0.5;
  } else {
    const kd = KIND_TO_ID[mark.kind] ?? 1;
    tag[kd - 1] = 1.0;
  }
  tag[5 + era] = 1.0;
  tag[10] = clamp(Math.log2(Math.max(0.05, span)), -3.5, 2.5);
  tag[11] = clamp(Math.log2(Math.max(0.15, beatSec)), -2.5, 1.5);
  tag[12] = clamp(
    Math.log2(Math.max(0.02, mark.writtenDuration / Math.max(0.1, mark.quarterSeconds)) + 0.05) /
      2.5,
    -1.5,
    2.0,
  );
  tag[13] = (host.p - 60) / 24;
  tag[14] = clamp((prev ? host.p - prev.p : 0) / 12, -2, 2);
  tag[15] = clamp((next ? next.p - host.p : 0) / 12, -2, 2);
  tag[16] = (host.v - 64) / 32;
  tag[17] = ((next?.v ?? host.v) - 64) / 32;
  tag[18] = clamp(((next?.v ?? host.v) - host.v) / 32, -1.5, 1.5);
  tag[19] = 1.0;
  tag[20] = host.p >= 60 ? 1.0 : -1.0;
  tag[21] = clamp(span / Math.max(0.15, beatSec), 0, 6) / 3;

  if (isGrace) {
    const np =
      neighborPitches && neighborPitches.length > 0 ? neighborPitches : next ? [next.p] : [];
    populateOrnamentNeighborCtxFromPitches(tag, host.p, np);
  } else if (mark.kind === 'tremolo') {
    populateOrnamentNeighborCtx(
      tag,
      Math.max(0, mark.upper - host.p),
      Math.max(0, host.p - mark.lower),
    );
  } else if (mark.kind === 'mordent') {
    populateOrnamentNeighborCtx(tag, 0, Math.max(0, host.p - mark.lower));
  } else if (mark.kind === 'trill' || mark.kind === 'prall') {
    const usesLower = Boolean(hasNachschlag || mark.ending || mark.departure !== undefined);
    populateOrnamentNeighborCtx(
      tag,
      Math.max(0, mark.upper - host.p),
      usesLower ? Math.max(0, host.p - mark.lower) : 0,
    );
  } else {
    populateOrnamentNeighborCtx(
      tag,
      Math.max(0, mark.upper - host.p),
      Math.max(0, host.p - mark.lower),
    );
  }

  if (jointCtx) {
    tag[24] = clamp(jointCtx[0], -1.0, 1.0);
    tag[25] = clamp(jointCtx[1], 0.0, 1.0);
    tag[26] = clamp(jointCtx[2], 0.0, 1.0);
    tag[27] = clamp(jointCtx[3], -1.45, 1.45);
  } else {
    tag[25] = 0.5;
  }

  tag[28] = mark.kind === 'tremolo' ? 1.0 : 0.0;
  tag[29] = mark.kind === 'acciaccatura' ? 1.0 : 0.0;
  tag[30] = mark.kind === 'appoggiatura' ? 1.0 : 0.0;
  tag[31] = hasNachschlag ? 1.0 : 0.0;
  return tag;
}

function mergeNeuralLegatoContext(
  hlPred: HlOrnamentPrediction,
  microGestureRaw?: readonly number[],
): HlOrnamentPrediction {
  if (!microGestureRaw || microGestureRaw.length < 44) return hlPred;
  const mg = decodeMicroGestureHeadV12(microGestureRaw);
  const blendedLegato = clamp(
    0.55 * hlPred.legato + 0.45 * clamp(mg.legato, 0.72, 1.35),
    0.35,
    2.0,
  );
  return { ...hlPred, legato: blendedLegato };
}

function isMicroGesturePred(
  pred: OrnamentHeadPrediction | MicroGestureHeadPrediction,
): pred is MicroGestureHeadPrediction {
  return 'graceDurLog' in pred;
}

export function realizeOrnamentFromPred(
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  resolvePred: (
    span: number,
    beatSec: number,
    hasNachschlag: boolean,
  ) => OrnamentHeadPrediction | MicroGestureHeadPrediction,
  flourish = 0,
): SimpleNote[] | null {
  if (host.p !== mark.pitch || mark.chordTremolo) return null;

  // Grace notes (acciaccatura / appoggiatura): neural timing, velocity & legato shaping into principal `next`
  // while keeping pitch skeleton 100% score-faithful and `FollowScorePanel` anchors strictly intact!
  if (mark.kind === 'acciaccatura' || mark.kind === 'appoggiatura') {
    const princS = next ? next.s : host.s + Math.max(0.04, host.d);
    const baseLead = Math.max(0.02, princS - host.s);
    const gestureSpan = Math.max(0.05, baseLead + (next ? Math.max(0.04, next.d) : 0.25));
    const stretch = next && mark.writtenGap > 0 ? clamp(baseLead / mark.writtenGap, 0.4, 2.5) : 1.0;
    const beatSec = Math.max(0.15, mark.quarterSeconds * stretch);
    const pred = resolvePred(gestureSpan, beatSec, false);

    const isAcc = mark.kind === 'acciaccatura';
    const stretchOct = clamp(pred.hostStretch ?? 0, -0.22, 0.22);
    const stretchMul = Math.pow(2, stretchOct * 0.45);
    const prevBound = prev
      ? Math.max(0, prev.s + Math.min(0.025, Math.max(0.012, (princS - prev.s) * 0.25)))
      : Math.max(0, host.s - 0.1);
    const maxAvailLead = Math.max(0.022, princS - prevBound);
    const neuralLead = isMicroGesturePred(pred)
      ? clamp(
          Math.pow(2, pred.graceDurLog) * stretchMul,
          isAcc ? 0.026 : 0.048,
          isAcc ? 0.12 : 0.28,
        )
      : clamp(pred.landing * gestureSpan * stretchMul, isAcc ? 0.032 : 0.055, isAcc ? 0.115 : 0.28);
    const shapedLead = clamp(
      0.6 * neuralLead + 0.4 * baseLead,
      isAcc ? 0.026 : 0.046,
      Math.min(maxAvailLead, isAcc ? 0.125 : 0.3),
    );
    const s = Math.max(prevBound, princS - shapedLead);
    const samePitchNext = Boolean(next && next.p === host.p);
    const maxDur = samePitchNext
      ? Math.max(0.02, shapedLead - 0.01)
      : Math.max(0.032, shapedLead + 0.024);
    const dur = clamp(shapedLead * clamp(pred.legato, 0.72, 1.22), 0.022, maxDur);
    const velDelta = isMicroGesturePred(pred) ? pred.graceVelDelta * 14 : pred.vel16[0] * 18 * 0.55;
    const vel = clamp(Math.round(host.v + velDelta + (isAcc ? -3 : 2)), 16, 118);
    return [{ p: host.p, s, d: dur, v: vel, scoreTime: host.scoreTime ?? host.s }];
  }

  const gap = next ? next.s - host.s : host.d;
  const stretch = next && mark.writtenGap > 0 ? clamp(gap / mark.writtenGap, 0.4, 2.5) : 1.0;
  const writtenSpan = Math.min(gap, mark.writtenDuration * stretch);
  const measured = mark.second !== undefined || mark.last !== undefined;
  // Melodic ornaments (turns, pralls, mordents, trills, tremolos) live inside their written
  // rhythmic slot (`writtenSpan = min(gap, writtenDuration * stretch)`), NEVER crushed into a
  // short pedaled single-note finger-lift duration `host.d`!
  const carry =
    measured ||
    mark.tailTurn ||
    mark.kind === 'tremolo' ||
    mark.kind === 'turn' ||
    mark.kind === 'reverseturn' ||
    mark.kind === 'prall' ||
    mark.kind === 'mordent' ||
    mark.kind === 'prallmordent' ||
    mark.kind === 'upprall' ||
    mark.kind === 'downprall' ||
    mark.kind === 'trill';
  const baseSpan = carry && next ? writtenSpan : Math.min(Math.max(0.045, host.d), writtenSpan);
  if (baseSpan < 0.045) return null;

  // Fix `ctx[43]` Nachschlag trigger BEFORE `tailTurn` split so both split halves retain `nachschlag: true`!
  if (mark.tailTurn) {
    const { offset, upper, lower } = mark.tailTurn;
    const split = baseSpan * offset;
    const tail: SimpleNote = {
      ...host,
      s: host.s + split,
      d: baseSpan - split,
      scoreTime: host.scoreTime ?? host.s,
    };
    const headMark: ScoreOrnament = {
      ...mark,
      tailTurn: undefined,
      nachschlag: true,
      writtenDuration: mark.writtenDuration * offset,
    };
    const headNotes = realizeOrnamentFromPred(
      { ...host, d: split },
      { ...headMark, writtenGap: headMark.writtenDuration },
      prev,
      tail,
      resolvePred,
      flourish,
    ) ?? [{ ...host, d: split }];
    const tailNotes = realizeOrnamentFromPred(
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
      resolvePred,
      flourish,
    ) ?? [tail];
    return [...headNotes, ...tailNotes];
  }

  const era = PERIOD_TO_ERA[mark.period ?? ''] ?? 2;
  const beatSec = Math.max(0.15, mark.quarterSeconds * stretch);
  const writtenDurQ = mark.writtenDuration / Math.max(0.1, mark.quarterSeconds);
  const isAscendingStepwiseTrill =
    (mark.kind === 'trill' || mark.kind === 'prallmordent') &&
    writtenDurQ >= 0.7 &&
    next !== undefined &&
    next.p > host.p &&
    next.p - host.p <= 2;
  const hasNachschlag = Boolean(
    mark.ending ||
      mark.departure !== undefined ||
      mark.tailTurn ||
      mark.nachschlag ||
      isAscendingStepwiseTrill,
  );

  const pred = resolvePred(baseSpan, beatSec, hasNachschlag);

  // Safely apply neural `pred.hostStretch` within available slack without ever shifting `host.s` or `next.s`
  // (keeps `FollowScorePanel` timeline & cross-hand chord synchronization 100% intact!).
  // Never shrink a long trill or Nachschlag trill below `baseSpan` — shrinking leaves an unnatural
  // dead gap before the closing turn / resolution!
  const hostStretchOct = clamp(pred.hostStretch ?? 0, -0.22, 0.22);
  const rawStretchMul = Math.pow(2, hostStretchOct * 0.55); // [0.90, 1.12]
  const protectFullSpan = mark.kind === 'trill' && (baseSpan >= 0.55 || hasNachschlag);
  const stretchMul = protectFullSpan ? Math.max(1.0, rawStretchMul) : rawStretchMul;
  const maxSafeSpan = next ? Math.max(baseSpan, gap - 0.01) : baseSpan * 1.12;
  const span = clamp(
    baseSpan * stretchMul,
    Math.max(0.045, protectFullSpan ? baseSpan : baseSpan * 0.9),
    Math.min(maxSafeSpan, baseSpan * 1.12),
  );
  const rateStretch = Math.pow(2, -hostStretchOct * 0.28);

  const { pitch: p, upper, lower, kind } = mark;

  // Single-note & alternating two-note tremolos routed through OrnamentNetV11 (`ctx[40] = 1`)
  if (kind === 'tremolo') {
    const k = mark.beats
      ? clamp(Math.round(mark.beats), 2, 2048)
      : clamp(Math.round(pred.kPred), 3, 24);
    if (span / k < 0.002) return null;
    const isSingle = upper === lower;
    const pitches = isSingle
      ? Array.from({ length: k }, () => p)
      : Array.from({ length: k }, (_, i) =>
          (i % 2 === 0) === (mark.start === 'upper') ? upper : lower,
        );
    if (pitches.some((mp) => !Number.isInteger(mp) || mp < 21 || mp > 108)) return null;

    const landing = clamp(Math.max(pred.landing, (k - 1) / (k + 0.15)), 0.72, 0.985);
    const onsets: number[] = [0];
    const weights = new Float64Array(k - 1);
    let wTot = 0;
    for (let i = 0; i < k - 1; i++) {
      const nLo = interp16(pred.timing16, i / (k - 1));
      const nHi = interp16(pred.timing16, (i + 1) / (k - 1));
      const neuralW = clamp((nHi - nLo) * (k - 1), 0.72, 1.32);
      const w = 0.55 + 0.45 * neuralW;
      weights[i] = w;
      wTot += w;
    }
    let acc = 0;
    for (let i = 1; i < k; i++) {
      acc += (weights[i - 1] / wTot) * landing * span;
      onsets.push(acc);
    }

    const avgIoi = span / k;
    const useSoftRepeat = avgIoi < 0.095;
    const realized: SimpleNote[] = [];
    for (let i = 0; i < k; i++) {
      const u = i / (k - 1);
      const s = host.s + onsets[i];
      const nextS = i + 1 < k ? host.s + onsets[i + 1] : host.s + span;
      const ioi = Math.max(0.012, nextS - s);
      let sameKeyGap = span - onsets[i] + 0.04;
      for (let j = i + 1; j < k; j++) {
        if (pitches[j] === pitches[i]) {
          sameKeyGap = onsets[j] - onsets[i];
          break;
        }
      }
      const dur =
        i === k - 1
          ? Math.max(
              0.025,
              Math.min(gap - onsets[i], (span - onsets[i]) * clamp(pred.legato, 0.85, 1.05)),
            )
          : isSingle
            ? Math.max(0.015, Math.min(ioi * clamp(pred.legato, 0.62, 0.92), sameKeyGap - 0.008))
            : Math.max(0.02, Math.min(ioi * clamp(pred.legato, 0.85, 1.25), sameKeyGap - 0.01));
      const vShift = interp16(pred.vel16, u) * 18 * 0.55 + (i === 0 ? 0 : -4);
      const vel = clamp(Math.round(host.v + vShift), 16, 118);
      realized.push({
        p: pitches[i],
        s,
        d: dur,
        v: vel,
        scoreTime: host.scoreTime ?? host.s,
        ...(useSoftRepeat && i >= 1 ? { softRepeat: true } : {}),
      });
    }
    return realized;
  }

  const upperStart =
    mark.baroque ||
    mark.period === 'baroque' ||
    (mark.period === 'classical' && mark.writtenDuration >= mark.quarterSeconds);
  const start =
    mark.start ?? (kind === 'trill' && upperStart && prev?.p !== upper ? 'upper' : 'main');
  const first = start === 'upper' ? upper : start === 'below' ? lower : p;

  const isLongTrill = kind === 'trill' && span >= 0.55;
  const isVeryLongTrill = kind === 'trill' && span >= 1.9;
  const isRomantic = era === 2;

  let pitches: number[];
  if (kind === 'turn' || kind === 'reverseturn') {
    const opening = kind === 'turn' ? upper : lower;
    const resolution = kind === 'turn' ? lower : upper;
    const count = clamp(Math.round(mark.beats ?? (mark.start === 'main' ? 5 : 4)), 3, 6);
    pitches = Array.from({ length: count - 2 }, (_, i) =>
      (i % 2 === 0) === (mark.start !== 'main') ? opening : p,
    );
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
    // Register-calibrated concert trill rate blended 55% neural / 45% register prior (down from 72% rule override!)
    // modulated smoothly by neural `hostStretch` (`rateStretch`) so singing trills breathe naturally.
    const regRate = p >= 84 ? 15.8 : p >= 72 ? 15.2 : p >= 62 ? 14.3 : 12.2;
    const detailScale = 1 + clamp(flourish, -0.5, 0.8) * 0.22;
    const neuralRate =
      (pred.kPred / Math.max(0.18, Math.min(span, 1.45))) * detailScale * rateStretch;
    const musicalRate = isLongTrill
      ? clamp(
          0.45 * regRate + 0.55 * clamp(neuralRate, 10.5, 16.6),
          p < 62 ? 10.5 : 12.2,
          p < 62 ? 13.8 : 16.6,
        )
      : clamp(neuralRate, 9.0, 16.6);
    const maxFeasible = Math.max(
      3,
      Math.floor(span / (isLongTrill ? 0.048 : isRomantic ? 0.06 : 0.05)),
    );
    let targetK = mark.beats
      ? Math.round(mark.beats)
      : clamp(
          Math.round(isLongTrill ? span * musicalRate : pred.kPred * detailScale * rateStretch),
          3,
          Math.min(64, maxFeasible),
        );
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
  if (pitches.length < 2 || pitches.some((mp) => !Number.isInteger(mp) || mp < 21 || mp > 108))
    return null;

  const k = pitches.length;
  const isTurn = kind === 'turn' || kind === 'reverseturn';
  const isShortWave = kind === 'prall' || kind === 'mordent';
  const isPrepared =
    kind === 'prallmordent' || kind === 'downprall' || kind === 'upprall' || pitches[0] === upper;
  let defaultNeuralLanding: number;
  if (kind === 'trill') {
    if (isLongTrill) {
      defaultNeuralLanding = clamp(Math.max(pred.landing, (k - 1) / (k + 0.06)), 0.6, 0.978);
    } else {
      // Short trills (k = 3..6): flow evenly into `next` so the last trill note never rushes
      // (nor stalls) before the resolution.
      const flowLanding = (k - 1) / (k + 0.08);
      defaultNeuralLanding = clamp(
        pred.landing,
        Math.max(0.58, flowLanding - 0.04),
        Math.min(0.84, (k - 1) / k + 0.015),
      );
    }
  } else if (isTurn) {
    // Era- and tempo-calibrated singing turn pace: flows seamlessly into `next` on short/medium
    // host beats (landing capped near `(k-1)/k` so neither the body nor the final note hurries!),
    // and settles calmly on long held notes.
    const idealStepSec = isRomantic
      ? clamp(0.068 + 0.048 * beatSec, 0.082, 0.128)
      : era === 1
        ? clamp(0.056 + 0.036 * beatSec, 0.068, 0.108)
        : clamp(0.052 + 0.032 * beatSec, 0.062, 0.098);
    if (span <= k * idealStepSec * 1.25) {
      const flowLanding = (k - 1) / (k + 0.08);
      defaultNeuralLanding = clamp(
        pred.landing,
        flowLanding - 0.03,
        Math.min(0.83, (k - 1) / k + 0.01),
      );
    } else {
      const nominal = clamp(((k - 1) * idealStepSec) / span, 0.24, 0.76);
      defaultNeuralLanding = clamp(pred.landing, nominal * 0.82, Math.min(0.8, nominal * 1.32));
    }
  } else if (isShortWave) {
    // Physically playable concert-grand prall/mordent pace: never crushes into <50 ms twitches!
    const idealStepSec = isRomantic
      ? clamp(0.056 + 0.026 * beatSec, 0.064, 0.088)
      : clamp(0.048 + 0.02 * beatSec, 0.052, 0.072);
    if (span <= k * idealStepSec * 1.18) {
      const flowLanding = (k - 1) / (k + 0.12);
      defaultNeuralLanding = clamp(
        pred.landing,
        flowLanding - 0.04,
        Math.min(0.7, (k - 1) / k + 0.015),
      );
    } else {
      const nominal = clamp(((k - 1) * idealStepSec) / span, 0.18, 0.66);
      defaultNeuralLanding = clamp(pred.landing, nominal * 0.82, Math.min(0.7, nominal * 1.26));
    }
  } else {
    const idealStepSec = isRomantic
      ? clamp(0.06 + 0.032 * beatSec, 0.068, 0.1)
      : clamp(0.05 + 0.024 * beatSec, 0.056, 0.082);
    const nominal = clamp(((k - 1) * idealStepSec) / Math.max(0.05, span), 0.34, 0.82);
    defaultNeuralLanding = clamp(
      pred.landing,
      Math.max(0.36, nominal * 0.82),
      Math.min(0.86, nominal * 1.25),
    );
  }
  const inferredLanding =
    mark.second === undefined
      ? defaultNeuralLanding
      : mark.second + (1 - mark.second) * ((k - 2) / Math.max(1, k - 1));
  const landing = clamp(mark.last ?? inferredLanding, 0.18, 0.98);

  const onsets: number[] = [];
  if (mark.second !== undefined && k > 2) {
    const splineStrength = isLongTrill ? 0.55 : 0.88;
    onsets.push(0);
    const tailSpan = Math.max(0.01, landing - mark.second);
    for (let i = 1; i < k; i++) {
      const u = (i - 1) / (k - 2);
      const nu = u * (1 - splineStrength) + interp16(pred.timing16, u) * splineStrength;
      onsets.push((mark.second + nu * tailSpan) * span);
    }
  } else if (isLongTrill) {
    // Check whether neural `timing16` carries genuine expressive curvature (healthy neural prediction)
    // vs a flat uniform curve, shifting long-trill timing control to 60% neural / 40% breath guardrail!
    let dtMin = Infinity;
    let dtMax = 0;
    for (let i = 1; i < 16; i++) {
      const dt = pred.timing16[i] - pred.timing16[i - 1];
      if (dt < dtMin) dtMin = dt;
      if (dt > dtMax) dtMax = dt;
    }
    const neuralHasTimingShape = dtMax / Math.max(1e-4, dtMin) >= 1.12;
    const neuralTimingWeight = neuralHasTimingShape ? 0.6 : 0.35;
    const stretchTailMul = clamp(1.0 + hostStretchOct * 1.35, 0.72, 1.32);

    const weights = new Float64Array(k - 1);
    let wTotal = 0;
    for (let i = 0; i < k - 1; i++) {
      const u = (i + 0.5) / (k - 1);
      const nLo = interp16(pred.timing16, i / (k - 1));
      const nHi = interp16(pred.timing16, (i + 1) / (k - 1));
      const neuralW = Math.max(0.35, (nHi - nLo) * (k - 1));
      const openBreath =
        i === 0
          ? isRomantic
            ? 0.54
            : 0.26
          : i === 1
            ? isRomantic
              ? 0.21
              : 0.1
            : i === 2
              ? isRomantic
                ? 0.08
                : 0.04
              : 0;
      const midBloom = isVeryLongTrill
        ? -0.06 * Math.sin(Math.pow(clamp((u - 0.12) / 0.62, 0, 1), 0.9) * Math.PI)
        : 0;
      const lingerScale =
        pred.turnLinger !== undefined ? 0.65 + 0.7 * clamp(pred.turnLinger, 0, 1) : 1.0;
      const tailRit =
        isRomantic && u > 0.66
          ? Math.pow((u - 0.66) / 0.34, 1.65) * 0.42 * lingerScale * stretchTailMul
          : 0;
      const organicWave = 0.026 * Math.sin(u * Math.PI * (isVeryLongTrill ? 4.2 : 2.8) + (p % 7));
      const breathW = 0.89 + openBreath + midBloom + tailRit + organicWave;
      const w =
        (1 - neuralTimingWeight) * breathW + neuralTimingWeight * clamp(neuralW, 0.58, 1.55);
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
    // Smooth weighted intervals: preserves neural `timing16` expressive shaping (graceful entry
    // & vocal taper) while forbidding <48 ms machine-gun twitches or jerky adjacent speed spikes.
    const weights = new Float64Array(k - 1);
    for (let i = 0; i < k - 1; i++) {
      const nLo = interp16(pred.timing16, i / (k - 1));
      const nHi = interp16(pred.timing16, (i + 1) / (k - 1));
      const neuralW = clamp((nHi - nLo) * (k - 1), 0.74, 1.34);
      const baseW = i === 0 ? (isPrepared ? 1.08 : 1.04) : i === k - 2 ? 1.02 : 0.96;
      weights[i] = 0.45 * baseW + 0.55 * neuralW;
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < k - 1; i++) {
        if (weights[i] > weights[i - 1] * 1.3) weights[i] = weights[i - 1] * 1.3;
        else if (weights[i] < weights[i - 1] / 1.3) weights[i] = weights[i - 1] / 1.3;
      }
    }
    let wTotal = 0;
    for (let i = 0; i < k - 1; i++) wTotal += weights[i];
    onsets.push(0);
    let acc = 0;
    for (let i = 1; i < k; i++) {
      acc += (weights[i - 1] / wTotal) * landing * span;
      onsets.push(acc);
    }
  }

  // Physical <48 ms no-rush guard across BOTH HL and neural ornament predictions:
  // When the rhythmic slot has room (`span >= k * 0.048`), guarantee no melodic sub-note
  // rushes below 48 ms while preserving expressive relative proportions above the floor.
  if (mark.second === undefined && mark.last === undefined && !mark.beats && k >= 2) {
    const tailFloor = isLongTrill ? Math.min(0.048, span / (k * 1.15)) : Math.min(0.048, span / k);
    const minIoi = span >= k * 0.048 ? 0.048 : Math.max(0.024, (span / k) * 0.88);
    let violated = span - onsets[k - 1] < tailFloor - 1e-4;
    if (!violated) {
      for (let i = 1; i < k; i++) {
        if (onsets[i] - onsets[i - 1] < minIoi - 1e-4) {
          violated = true;
          break;
        }
      }
    }
    if (violated) {
      const targetEnd = Math.max(minIoi * (k - 1), Math.min(onsets[k - 1], span - tailFloor));
      const budget = Math.max(0, targetEnd - minIoi * (k - 1));
      const deltas = new Float64Array(k - 1);
      let dSum = 0;
      for (let i = 0; i < k - 1; i++) {
        const d = Math.max(0, onsets[i + 1] - onsets[i] - minIoi);
        deltas[i] = d;
        dSum += d;
      }
      onsets[0] = 0;
      for (let i = 1; i < k; i++) {
        const extra = dSum > 1e-6 ? (deltas[i - 1] / dSum) * budget : budget / (k - 1);
        onsets[i] = onsets[i - 1] + minIoi + extra;
      }
    }
  }

  // Loudness-matched double-escapement dynamic contour for sustained trills:
  // Keeps body strikes inside the warm felt range while giving healthy neural `vel16` 55% shaping authority!
  const regTrim = p >= 92 ? -10 : p >= 84 ? -8 : p < 62 ? -6 : -7;
  const baseBodyVel = clamp(Math.round(host.v * 0.8 + 2 + regTrim), 32, 74);
  const peakBoost = isVeryLongTrill ? 8.0 : 6.5;
  const maxBodyVel = host.v <= 90 ? 68 : clamp(Math.round(68 + (host.v - 90) * 1.1), 68, 84);
  const minBodyVel = host.v >= 82 ? 58 : host.v >= 72 ? 54 : 26;
  const entryVel = clamp(
    Math.round(host.v * 0.88 - (p >= 92 ? 4 : 2)),
    40,
    Math.min(86, maxBodyVel + 6),
  );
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
            ? -Math.pow((u - 0.65) / 0.35, 1.4) * 4.5 +
              (nextVel - baseBodyVel) * 0.14 * ((u - 0.65) / 0.35)
            : 0;
        const neuralV = interp16(pred.vel16, u) * 20 * 0.55;
        const fingerAsym = pitches[i] === p ? 1.3 : -1.7;
        const microHuman = Math.sin(i * 1.618 + (p % 5)) * 1.1;
        vel = clamp(
          Math.round(
            baseBodyVel + swell + startDip + tailTaper + neuralV + fingerAsym + microHuman,
          ),
          minBodyVel,
          maxBodyVel,
        );
        softRepeat = true;
      }
    } else {
      dur =
        i === k - 1
          ? Math.max(
              0.04,
              Math.min(gap - onsets[i], (span - onsets[i]) * clamp(pred.legato, 0.95, 1.08)),
            )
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
  return realizeOrnamentFromPred(
    host,
    mark,
    prev,
    next,
    (span, beatSec, hasNachschlag) =>
      engine.predict(
        buildOrnamentCtxV11(engine, host, mark, prev, next, span, beatSec, hasNachschlag, jointCtx),
        styleId,
      ),
    flourish,
  );
}

export function realizeOrnamentMicroGestureV12(
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  raw44: readonly number[],
  flourish = 0,
): SimpleNote[] | null {
  if (raw44.length < 44) return null;
  const pred = decodeMicroGestureHeadV12(raw44);
  return realizeOrnamentFromPred(host, mark, prev, next, () => pred, flourish);
}

/**
 * Pure-TS Track 2 (`hlOrnaments.ts`) single-ornament & single-grace realizer.
 * Feeds real score neighbor intervals via `populateOrnamentNeighborCtx` and optionally
 * blends `MicroGestureHeadV12`'s phrase-conditioned legato context when available.
 */
export function realizeOrnamentHl(
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  flourish = 0,
  jointCtx?: OrnamentContextTuple,
  microGestureRaw?: readonly number[],
): SimpleNote[] | null {
  const kindId = hlOrnamentKindIdFromName(mark.kind);
  return realizeOrnamentFromPred(
    host,
    mark,
    prev,
    next,
    (span, beatSec, hasNachschlag) => {
      const tag = buildHlOrnamentTag32(
        host,
        mark,
        prev,
        next,
        span,
        beatSec,
        hasNachschlag,
        jointCtx,
      );
      const hlPred = predictHlOrnament(tag, { kindId, spanSec: span });
      return mergeNeuralLegatoContext(hlPred, microGestureRaw);
    },
    flourish,
  );
}

/**
 * Certified ORV12 Hybrid Ornament Realizer:
 * - `trill` with GPU `MicroGestureHeadV12` raw44 -> neural `MicroGestureHeadV12` (neural edge 1.410 vs 1.488)
 *   with strict `<48 ms` no-rush guard.
 * - `turn`, `reverseturn`, `mordent`, `prall`, `prallmordent`, `upprall`, `downprall`,
 *   `acciaccatura`, `appoggiatura`, `tremolo`, and fallback when `microGestureRaw` is absent ->
 *   `hlOrnaments.ts` (`predictHlOrnament`) preserving neural legato context when `microGestureRaw` is present.
 */
export function realizeOrnamentHybridV12(
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  flourish = 0,
  jointCtx?: OrnamentContextTuple,
  microGestureRaw?: readonly number[],
): SimpleNote[] | null {
  if (mark.kind === 'trill' && microGestureRaw && microGestureRaw.length >= 44) {
    return realizeOrnamentMicroGestureV12(host, mark, prev, next, microGestureRaw, flourish);
  }
  return realizeOrnamentHl(host, mark, prev, next, flourish, jointCtx, microGestureRaw);
}

function realizeGraceGroupFromPred(
  notes: SimpleNote[],
  marks: ScoreOrnament[],
  prev: SimpleNote | undefined,
  principal: SimpleNote | undefined,
  resolvePred: (
    leadNote: SimpleNote,
    leadMark: ScoreOrnament,
    gestureSpan: number,
    beatSec: number,
  ) => OrnamentHeadPrediction | MicroGestureHeadPrediction,
): SimpleNote[] | null {
  if (!notes.length || notes.length !== marks.length) return null;
  const steps: Array<{ indices: number[]; baseS: number }> = [];
  for (let i = 0; i < notes.length; i++) {
    const last = steps.at(-1);
    if (last && Math.abs(notes[i].s - last.baseS) < 0.004) {
      last.indices.push(i);
    } else {
      steps.push({ indices: [i], baseS: notes[i].s });
    }
  }
  const leadNote = notes[0];
  const leadMark = marks[0];
  const princS = principal
    ? principal.s
    : notes[notes.length - 1].s + Math.max(0.04, notes[notes.length - 1].d);
  const baseTotalLead = Math.max(0.025 * steps.length, princS - leadNote.s);
  const gestureSpan = Math.max(
    0.06,
    baseTotalLead + (principal ? Math.max(0.04, principal.d) : 0.25),
  );
  const beatSec = Math.max(0.15, leadMark.quarterSeconds);
  const pred = resolvePred(leadNote, leadMark, gestureSpan, beatSec);

  const isAcc = leadMark.kind === 'acciaccatura';
  const stretchOct = clamp(pred.hostStretch ?? 0, -0.22, 0.22);
  const stretchMul = Math.pow(2, stretchOct * 0.45);
  const prevBound = prev
    ? Math.max(0, prev.s + Math.min(0.025, Math.max(0.012, (princS - prev.s) * 0.2)))
    : Math.max(0, leadNote.s - 0.12);
  const maxAvailLead = Math.max(0.022 * steps.length, princS - prevBound);
  const minPerStep = isAcc ? 0.024 : 0.04;
  const maxPerStep = isAcc ? 0.105 : 0.22;
  const neuralTotal = isMicroGesturePred(pred)
    ? clamp(
        Math.pow(2, pred.graceDurLog) * steps.length * stretchMul,
        minPerStep * steps.length,
        maxPerStep * steps.length,
      )
    : clamp(
        pred.landing * gestureSpan * stretchMul,
        minPerStep * steps.length,
        maxPerStep * steps.length,
      );
  const totalLead = clamp(
    0.45 * neuralTotal + 0.55 * baseTotalLead,
    minPerStep * steps.length,
    Math.min(maxAvailLead, maxPerStep * steps.length),
  );
  const groupStart = Math.max(prevBound, princS - totalLead);

  const stepOnsets: number[] = [];
  const m = steps.length;
  for (let j = 0; j < m; j++) {
    const u = j / m;
    const nu = 0.45 * u + 0.55 * interp16(pred.timing16, u);
    const s =
      j === 0 ? groupStart : Math.max(stepOnsets[j - 1] + 0.014, groupStart + nu * totalLead);
    stepOnsets.push(Math.min(s, princS - (m - j) * 0.014));
  }

  const out = new Array<SimpleNote>(notes.length);
  for (let j = 0; j < m; j++) {
    const u = j / Math.max(1, m);
    const s = stepOnsets[j];
    const nextS = j + 1 < m ? stepOnsets[j + 1] : princS;
    const stepGap = Math.max(0.014, nextS - s);
    const vShift =
      (isMicroGesturePred(pred) ? pred.graceVelDelta * 14 : interp16(pred.vel16, u) * 18 * 0.55) +
      (isAcc ? -3 : 2);
    for (const idx of steps[j].indices) {
      const orig = notes[idx];
      const sameNext =
        (j + 1 < m && steps[j + 1].indices.some((ni) => notes[ni].p === orig.p)) ||
        Boolean(principal && principal.p === orig.p);
      const maxDur = sameNext ? Math.max(0.012, stepGap - 0.008) : Math.max(0.024, stepGap * 1.18);
      const dur = clamp(stepGap * clamp(pred.legato, 0.72, 1.18), 0.014, maxDur);
      out[idx] = {
        p: orig.p,
        s,
        d: dur,
        v: clamp(Math.round(orig.v + vShift), 16, 118),
        scoreTime: orig.scoreTime ?? orig.s,
      };
    }
  }
  return out;
}

/**
 * Cohesively realize a multi-note or chordal grace run (`acciaccatura` / `appoggiatura`)
 * via ONE `OrnamentNetV11` pass (`ctx[41..42]`), preserving 100% score-faithful pitches
 * and anchoring the principal note's downbeat intact for `FollowScorePanel`.
 */
export function realizeGraceGroupNeuralV6(
  notes: SimpleNote[],
  marks: ScoreOrnament[],
  prev: SimpleNote | undefined,
  principal: SimpleNote | undefined,
  engine: NeuralOrnamentEngineV6,
  styleId = 0,
  _flourish = 0,
  jointCtx?: OrnamentContextTuple,
): SimpleNote[] | null {
  return realizeGraceGroupFromPred(
    notes,
    marks,
    prev,
    principal,
    (leadNote, leadMark, gestureSpan, beatSec) =>
      engine.predict(
        buildOrnamentCtxV11(
          engine,
          leadNote,
          leadMark,
          prev,
          principal,
          gestureSpan,
          beatSec,
          false,
          jointCtx,
        ),
        styleId,
      ),
  );
}

export function realizeGraceGroupMicroGestureV12(
  notes: SimpleNote[],
  marks: ScoreOrnament[],
  prev: SimpleNote | undefined,
  principal: SimpleNote | undefined,
  raw44: readonly number[],
): SimpleNote[] | null {
  if (raw44.length < 44) return null;
  const pred = decodeMicroGestureHeadV12(raw44);
  return realizeGraceGroupFromPred(notes, marks, prev, principal, () => pred);
}

/**
 * Pure-TS Track 2 (`hlOrnaments.ts`) multi-note grace group realizer, populating
 * `tag[22..23]` from all sibling grace notes + principal pitch via `populateOrnamentNeighborCtxFromPitches`.
 */
export function realizeGraceGroupHl(
  notes: SimpleNote[],
  marks: ScoreOrnament[],
  prev: SimpleNote | undefined,
  principal: SimpleNote | undefined,
  jointCtx?: OrnamentContextTuple,
  microGestureRaw?: readonly number[],
): SimpleNote[] | null {
  const neighborPitches: number[] = [];
  for (let i = 1; i < notes.length; i++) neighborPitches.push(notes[i].p);
  if (principal) neighborPitches.push(principal.p);
  return realizeGraceGroupFromPred(
    notes,
    marks,
    prev,
    principal,
    (leadNote, leadMark, gestureSpan, beatSec) => {
      const kindId = hlOrnamentKindIdFromName(leadMark.kind);
      const tag = buildHlOrnamentTag32(
        leadNote,
        leadMark,
        prev,
        principal,
        gestureSpan,
        beatSec,
        false,
        jointCtx,
        neighborPitches,
      );
      return mergeNeuralLegatoContext(
        predictHlOrnament(tag, { kindId, spanSec: gestureSpan }),
        microGestureRaw,
      );
    },
  );
}

function realizeChordTremoloFromPred(
  count: number,
  spans: readonly [number, number],
  start: number,
  middle: number,
  resolvePred: (totalSpan: number) => OrnamentHeadPrediction,
): { onsets: number[]; durs: number[]; velShifts: number[]; softRepeat: boolean } | null {
  const totalK = 2 * count;
  const totalSpan = spans[0] + spans[1];
  if (totalK < 2 || totalSpan < 0.04) return null;
  const pred = resolvePred(totalSpan);

  const onsets = new Array<number>(totalK);
  const durs = new Array<number>(totalK);
  const velShifts = new Array<number>(totalK);

  for (let half = 0; half < 2; half++) {
    const hStart = half === 0 ? start : middle;
    const hSpan = spans[half];
    const weights = new Float64Array(count);
    let wTot = 0;
    for (let j = 0; j < count; j++) {
      const idx = half * count + j;
      const nLo = interp16(pred.timing16, idx / totalK);
      const nHi = interp16(pred.timing16, (idx + 1) / totalK);
      const neuralW = clamp((nHi - nLo) * totalK, 0.78, 1.25);
      weights[j] = 0.6 + 0.4 * neuralW;
      wTot += weights[j];
    }
    let acc = 0;
    for (let j = 0; j < count; j++) {
      const idx = half * count + j;
      const stepD = (weights[j] / wTot) * hSpan;
      onsets[idx] = hStart + acc;
      durs[idx] = Math.max(0.012, stepD * clamp(pred.legato, 0.8, 1.05));
      const u = idx / Math.max(1, totalK - 1);
      velShifts[idx] = interp16(pred.vel16, u) * 16 * 0.55 + (idx < 2 ? 0 : -4);
      acc += stepD;
    }
  }
  const softRepeat = totalSpan / totalK < 0.095;
  return { onsets, durs, velShifts, softRepeat };
}

/**
 * Shared neural timing & velocity contour for alternating two-chord tremolos (`ctx[40] = 1`),
 * keeping every vertical chord tightly synchronized on one clock.
 */
export function realizeChordTremoloNeuralV6(
  leadA: SimpleNote,
  leadB: SimpleNote,
  markA: ScoreOrnament,
  count: number,
  spans: readonly [number, number],
  start: number,
  middle: number,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  engine: NeuralOrnamentEngineV6,
  styleId = 0,
  _flourish = 0,
  jointCtx?: OrnamentContextTuple,
): { onsets: number[]; durs: number[]; velShifts: number[]; softRepeat: boolean } | null {
  const beatSec = Math.max(0.15, markA.quarterSeconds);
  return realizeChordTremoloFromPred(count, spans, start, middle, (totalSpan) =>
    engine.predict(
      buildOrnamentCtxV11(
        engine,
        leadA,
        markA,
        prev,
        next ?? leadB,
        totalSpan,
        beatSec,
        false,
        jointCtx,
      ),
      styleId,
    ),
  );
}

export function realizeChordTremoloMicroGestureV12(
  count: number,
  spans: readonly [number, number],
  start: number,
  middle: number,
  raw44: readonly number[],
): { onsets: number[]; durs: number[]; velShifts: number[]; softRepeat: boolean } | null {
  if (raw44.length < 44) return null;
  const pred = decodeMicroGestureHeadV12(raw44);
  return realizeChordTremoloFromPred(count, spans, start, middle, () => pred);
}

/**
 * Pure-TS Track 2 (`hlOrnaments.ts`) alternating two-chord tremolo realizer.
 */
export function realizeChordTremoloHl(
  leadA: SimpleNote,
  leadB: SimpleNote,
  markA: ScoreOrnament,
  count: number,
  spans: readonly [number, number],
  start: number,
  middle: number,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  jointCtx?: OrnamentContextTuple,
  microGestureRaw?: readonly number[],
): { onsets: number[]; durs: number[]; velShifts: number[]; softRepeat: boolean } | null {
  const beatSec = Math.max(0.15, markA.quarterSeconds);
  const kindId = hlOrnamentKindIdFromName(markA.kind);
  return realizeChordTremoloFromPred(count, spans, start, middle, (totalSpan) => {
    const tag = buildHlOrnamentTag32(
      leadA,
      markA,
      prev,
      next ?? leadB,
      totalSpan,
      beatSec,
      false,
      jointCtx,
    );
    return mergeNeuralLegatoContext(
      predictHlOrnament(tag, { kindId, spanSec: totalSpan }),
      microGestureRaw,
    );
  });
}

let loadedEngineV6: NeuralOrnamentEngineV6 | null = null;
let loadingPromiseV6: Promise<NeuralOrnamentEngineV6 | null> | null = null;
let embeddedMicroGestureV12Active = false;
let hlOrnamentFallbackActive = false;

function syncOrnamentRealizers(): void {
  const engine = loadedEngineV6;
  const active = embeddedMicroGestureV12Active || engine !== null || hlOrnamentFallbackActive;
  registerNeuralOrnamentRealizer(
    active
      ? (host, mark, prev, next, styleId, flourish, jointCtx, microGestureRaw) => {
          if (embeddedMicroGestureV12Active) {
            return realizeOrnamentHybridV12(
              host,
              mark,
              prev,
              next,
              flourish,
              jointCtx,
              microGestureRaw,
            );
          }
          if (microGestureRaw && microGestureRaw.length >= 44) {
            return realizeOrnamentMicroGestureV12(
              host,
              mark,
              prev,
              next,
              microGestureRaw,
              flourish,
            );
          }
          if (engine) {
            return realizeOrnamentNeuralV6(
              host,
              mark,
              prev,
              next,
              engine,
              styleId,
              flourish,
              jointCtx,
            );
          }
          return realizeOrnamentHl(host, mark, prev, next, flourish, jointCtx);
        }
      : null,
  );
  registerNeuralGroupRealizers(
    active
      ? {
          graceGroup: (notes, marks, prev, princ, styleId, flourish, jointCtx, microGestureRaw) => {
            if (embeddedMicroGestureV12Active) {
              return realizeGraceGroupHl(notes, marks, prev, princ, jointCtx, microGestureRaw);
            }
            if (microGestureRaw && microGestureRaw.length >= 44) {
              return realizeGraceGroupMicroGestureV12(notes, marks, prev, princ, microGestureRaw);
            }
            if (engine) {
              return realizeGraceGroupNeuralV6(
                notes,
                marks,
                prev,
                princ,
                engine,
                styleId,
                flourish,
                jointCtx,
              );
            }
            return realizeGraceGroupHl(notes, marks, prev, princ, jointCtx);
          },
          chordTremolo: (
            leadA,
            leadB,
            markA,
            count,
            spans,
            start,
            middle,
            prev,
            next,
            styleId,
            flourish,
            jointCtx,
            microGestureRaw,
          ) => {
            if (embeddedMicroGestureV12Active) {
              return realizeChordTremoloHl(
                leadA,
                leadB,
                markA,
                count,
                spans,
                start,
                middle,
                prev,
                next,
                jointCtx,
                microGestureRaw,
              );
            }
            if (microGestureRaw && microGestureRaw.length >= 44) {
              return realizeChordTremoloMicroGestureV12(
                count,
                spans,
                start,
                middle,
                microGestureRaw,
              );
            }
            if (engine) {
              return realizeChordTremoloNeuralV6(
                leadA,
                leadB,
                markA,
                count,
                spans,
                start,
                middle,
                prev,
                next,
                engine,
                styleId,
                flourish,
                jointCtx,
              );
            }
            return realizeChordTremoloHl(
              leadA,
              leadB,
              markA,
              count,
              spans,
              start,
              middle,
              prev,
              next,
              jointCtx,
            );
          },
        }
      : null,
  );
}

export function isHlOrnamentFallbackActive(): boolean {
  return hlOrnamentFallbackActive;
}

/**
 * Activate standalone zero-weight Pure-HL ornament & grace realization (`hlOrnaments.ts`)
 * for non-ORV12 / CPU-only playback without fetching external ornament weights.
 */
export function activateHlOrnamentFallback(active: boolean): void {
  hlOrnamentFallbackActive = active;
  syncOrnamentRealizers();
}

export function isEmbeddedMicroGestureV12Active(): boolean {
  return embeddedMicroGestureV12Active;
}

/**
 * Activate embedded `OR12` `MicroGestureHeadV12` realization, eliminating the separate
 * `2.10 MiB` `ornament_net_v11.json` (`rubato_ornaments`) download whenever `OR12` is active!
 */
export function activateEmbeddedMicroGestureV12(active: boolean): void {
  embeddedMicroGestureV12Active = active;
  syncOrnamentRealizers();
}

export function getLoadedOrnamentNetV6(): NeuralOrnamentEngineV6 | null {
  return loadedEngineV6;
}

export function setOrnamentNetV6(engine: NeuralOrnamentEngineV6 | null): void {
  loadedEngineV6 = engine;
  if (!engine) loadingPromiseV6 = null;
  syncOrnamentRealizers();
}

export function ensureOrnamentNetV6(read = unpackAsset): Promise<NeuralOrnamentEngineV6 | null> {
  if (embeddedMicroGestureV12Active) return Promise.resolve(loadedEngineV6);
  if (loadedEngineV6) return Promise.resolve(loadedEngineV6);
  if (loadingPromiseV6) return loadingPromiseV6;
  loadingPromiseV6 = import('./graphs.json')
    .then(({ default: graphs }) => {
      const pack = (
        graphs as Record<
          string,
          {
            size: number;
            chunkSize: number;
            stride: number;
            parts: string[];
            revision: string;
            version?: number;
          }
        >
      )['rubato_ornaments'];
      if (!pack) {
        activateHlOrnamentFallback(true);
        return null;
      }
      return read({ path: '/performance-packs/rubato_ornaments', pack }).then((bytes) => {
        const json = JSON.parse(new TextDecoder().decode(bytes)) as OrnamentNetV6Json;
        if (
          (json.version !== 6 &&
            json.version !== 9 &&
            json.version !== 10 &&
            json.version !== 11) ||
          !json.weights
        ) {
          activateHlOrnamentFallback(true);
          return null;
        }
        const engine = new NeuralOrnamentEngineV6(json);
        setOrnamentNetV6(engine);
        return engine;
      });
    })
    .catch(() => {
      loadingPromiseV6 = null;
      activateHlOrnamentFallback(true);
      return null;
    });
  return loadingPromiseV6;
}
