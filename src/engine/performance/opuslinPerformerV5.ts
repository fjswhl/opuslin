/**
 * OpuslinRubato v5 (28M 1024-note, 96-dim note + 48-dim bar Repeat Memory,
 * Native Cross-Hand Neural Arpeggios, Baroque Polyphony & Classical Articulation).
 *
 * Mirrors `scripts/performance-models/train/features_v5.py` 1-to-1 and shares
 * the calibrated tempo, pedal, and acoustic voicing decoder with v4.
 */

import {
  decodeOpuslinV4Performance,
  gatherWindowNoteMacroV4,
  OPUSLIN_V4_MACRO_COND_DIM,
  OPUSLIN_V4_MACRO_RAW_DIM,
  OPUSLIN_V4_TARGET_DIM,
} from './opuslinPerformerV4';
import {
  extractOpuslinV5Features,
  OPUSLIN_V5_BAR_FEATURE_DIM,
  OPUSLIN_V5_FEATURE_DIM,
  OPUSLIN_V5_MAX_BARS,
  OPUSLIN_V5_NUM_STYLES,
  OPUSLIN_V5_WINDOW_LEN,
  OPUSLIN_V5_WINDOW_STRIDE,
  type ExtractedOpuslinV5,
} from './rubatoScoreFeatures';
import { getV4DistillGrid } from './rubatoWindowing';
import { float, ints, values, type Run } from './runtime';
import type { ModelScore, Performance, Progress } from './types';

export {
  extractOpuslinV5Features,
  OPUSLIN_V5_BAR_FEATURE_DIM,
  OPUSLIN_V5_FEATURE_DIM,
  OPUSLIN_V5_MAX_BARS,
  OPUSLIN_V5_NUM_STYLES,
  OPUSLIN_V5_WINDOW_LEN,
  OPUSLIN_V5_WINDOW_STRIDE,
  type ExtractedOpuslinV5,
};

export interface OpuslinV5Options {
  styleId?: number;
  cfgScale?: number;
  steps?: 2 | 4;
  temperature?: number;
}

export const OPUSLIN_V5_CRITIC_IN_DIM = 112;
export const OPUSLIN_V5_MACRO_RAW_DIM = OPUSLIN_V4_MACRO_RAW_DIM;
export const OPUSLIN_V5_MACRO_COND_DIM = OPUSLIN_V4_MACRO_COND_DIM;
export const OPUSLIN_V5_TARGET_DIM = OPUSLIN_V4_TARGET_DIM;

export const RESIDUAL_SCALE_V5 = [2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5, 2.2, 2.8] as const;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export function decodeOpuslinV5Performance(
  score: ModelScore,
  pred: Float32Array,
  spans: Array<[number, number]>,
  features: Float32Array,
  globalTempoBias = 0.0,
  barFeatures?: Float32Array,
  nBars = 0,
  styleId = 0,
): Performance {
  return decodeOpuslinV4Performance(score, pred, spans, features, globalTempoBias, barFeatures, nBars, {
    featureDim: OPUSLIN_V5_FEATURE_DIM,
    barFeatureDim: OPUSLIN_V5_BAR_FEATURE_DIM,
    nativeArpeggios: true,
    styleId,
  });
}

interface ScoreV5Cache {
  key: string;
  features: Float32Array;
  barFeatures: Float32Array;
  noteBarIdx: Int16Array;
  nBars: number;
  spans: Array<[number, number]>;
  windows: Array<[number, number]>;
  uncondBarMacro: Float32Array | null;
  uncondCtx: Array<Float32Array | null>;
  uncondMu: Array<Float32Array | null>;
  styledId: number;
  styledBarMacro: Float32Array | null;
  styledTempoBias: number;
  styledCtx: Array<Float32Array | null>;
  styledMu: Array<Float32Array | null>;
}

let cachedV5: ScoreV5Cache | null = null;

function scoreCacheKeyV5(score: ModelScore): string {
  const n = score.notes.length;
  if (!n) return 'empty';
  let h = n * 2654435761;
  const step = Math.max(1, Math.floor(n / 64));
  for (let i = 0; i < n; i += step) {
    const nt = score.notes[i];
    h =
      (Math.imul(h ^ nt.p, 16777619) ^
        Math.round(nt.quarter * 16) ^
        Math.round((nt.dynamic || 0) * 100) ^
        (nt.arpeggio ? 1 : 0) ^
        ((nt.ornamentKind ?? 0) << 1)) |
      0;
  }
  return `v5|${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}

function getOrBuildScoreV5Cache(score: ModelScore, styleId: number): ScoreV5Cache {
  const key = scoreCacheKeyV5(score);
  if (cachedV5 && cachedV5.key === key) {
    if (styleId !== 0 && cachedV5.styledId !== styleId) {
      cachedV5.styledId = styleId;
      cachedV5.styledBarMacro = null;
      cachedV5.styledTempoBias = 0.0;
      cachedV5.styledCtx.fill(null);
      cachedV5.styledMu.fill(null);
    }
    return cachedV5;
  }

  const { features, barFeatures, noteBarIdx, nBars, spans } = extractOpuslinV5Features(score);
  const n = score.notes.length;
  const windows: Array<[number, number]> = [];
  if (n <= OPUSLIN_V5_WINDOW_LEN) {
    windows.push([0, n]);
  } else {
    for (let s = 0; s < n; s += OPUSLIN_V5_WINDOW_STRIDE) {
      const e = Math.min(n, s + OPUSLIN_V5_WINDOW_LEN);
      windows.push([s, e]);
      if (e >= n) break;
    }
  }
  cachedV5 = {
    key,
    features,
    barFeatures,
    noteBarIdx,
    nBars,
    spans,
    windows,
    uncondBarMacro: null,
    uncondCtx: new Array(windows.length).fill(null),
    uncondMu: new Array(windows.length).fill(null),
    styledId: styleId,
    styledBarMacro: null,
    styledTempoBias: 0.0,
    styledCtx: new Array(windows.length).fill(null),
    styledMu: new Array(windows.length).fill(null),
  };
  return cachedV5;
}

/**
 * Run OpuslinRubato v5 (WASM / ONNX Runtime) with dual-speed distilled Flow Head.
 */
export async function opuslinPerformerV5(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  options: OpuslinV5Options = {},
): Promise<Performance> {
  const styleId = clamp(Math.round(options.styleId ?? 0), 0, OPUSLIN_V5_NUM_STYLES - 1);
  const cfgScale = clamp(options.cfgScale ?? 1.55, 1.0, 2.5);
  const steps: 2 | 4 = (options.steps ?? 2) >= 4 ? 4 : 2;
  const temp = options.temperature ?? 0.78;
  const useCfg = styleId > 0 && Math.abs(cfgScale - 1.0) > 1e-3;
  const ts = getV4DistillGrid(steps);

  const cache = getOrBuildScoreV5Cache(score, styleId);
  const { features, barFeatures, noteBarIdx, nBars, spans, windows } = cache;
  const n = score.notes.length;
  const totalWork = 1 + windows.length * (1 + steps);
  let doneWork = 0;

  const styleTensor = ints([styleId], [1]);
  const zeroTensor = useCfg ? ints([0], [1]) : null;
  const cfgTensor = float([useCfg ? cfgScale : 1.0], [1]);

  const accum = new Float32Array(n * OPUSLIN_V5_TARGET_DIM);
  const weightSum = new Float32Array(n);
  let activeTempoBias = 0.0;

  try {
    const needStyledMacro = styleId === 0 ? !cache.uncondBarMacro : !cache.styledBarMacro;
    const needUncondMacro = useCfg && !cache.uncondBarMacro;
    if (needStyledMacro || needUncondMacro) {
      const bfTensor = float(barFeatures, [1, nBars, OPUSLIN_V5_BAR_FEATURE_DIM]);
      if (needStyledMacro) {
        const mOut = await run('macro', { bar_features: bfTensor, style_id: styleTensor });
        const bm = values(mOut.bar_macro).slice();
        const tb = values(mOut.global_tempo_bias)[0] ?? 0.0;
        mOut.bar_macro.dispose();
        mOut.global_tempo_bias.dispose();
        if (styleId === 0) cache.uncondBarMacro = bm;
        else {
          cache.styledBarMacro = bm;
          cache.styledTempoBias = tb;
        }
      }
      if (needUncondMacro && zeroTensor) {
        const mOutU = await run('macro', { bar_features: bfTensor, style_id: zeroTensor });
        cache.uncondBarMacro = values(mOutU.bar_macro).slice();
        mOutU.bar_macro.dispose();
        mOutU.global_tempo_bias.dispose();
      }
      bfTensor.dispose();
    }
    const activeBarMacro = styleId === 0 ? cache.uncondBarMacro! : cache.styledBarMacro!;
    activeTempoBias = styleId === 0 ? 0.0 : cache.styledTempoBias;
    doneWork++;
    progress(doneWork, totalWork);

    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      let featTensor: ReturnType<typeof float> | null = null;
      const getFeatTensor = () => {
        if (!featTensor) {
          featTensor = float(
            features.subarray(start * OPUSLIN_V5_FEATURE_DIM, end * OPUSLIN_V5_FEATURE_DIM),
            [1, L, OPUSLIN_V5_FEATURE_DIM],
          );
        }
        return featTensor;
      };

      let ctxArr: Float32Array;
      let muCond: Float32Array;
      if (styleId === 0) {
        if (cache.uncondCtx[wIdx] && cache.uncondMu[wIdx]) {
          ctxArr = cache.uncondCtx[wIdx]!;
          muCond = cache.uncondMu[wIdx]!;
        } else {
          const nmArr = gatherWindowNoteMacroV4(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmTensor = float(nmArr, [1, L, OPUSLIN_V5_MACRO_COND_DIM]);
          const encOut = await run('encoder', { features: getFeatTensor(), note_macro: nmTensor, style_id: styleTensor });
          nmTensor.dispose();
          ctxArr = values(encOut.score_ctx).slice();
          muCond = values(encOut.mu).slice();
          encOut.score_ctx.dispose();
          encOut.mu.dispose();
          cache.uncondCtx[wIdx] = ctxArr;
          cache.uncondMu[wIdx] = muCond;
        }
      } else {
        const needStyledEnc = !(cache.styledCtx[wIdx] && cache.styledMu[wIdx]);
        const needUncondEnc = useCfg && !cache.uncondMu[wIdx];
        if (needStyledEnc && needUncondEnc) {
          const winFeat = features.subarray(start * OPUSLIN_V5_FEATURE_DIM, end * OPUSLIN_V5_FEATURE_DIM);
          const f2 = new Float32Array(winFeat.length * 2);
          f2.set(winFeat, 0);
          f2.set(winFeat, winFeat.length);
          const nmS = gatherWindowNoteMacroV4(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmU = gatherWindowNoteMacroV4(cache.uncondBarMacro!, noteBarIdx, start, end, nBars);
          const nm2 = new Float32Array(nmS.length * 2);
          nm2.set(nmS, 0);
          nm2.set(nmU, nmS.length);
          const f2T = float(f2, [2, L, OPUSLIN_V5_FEATURE_DIM]);
          const nm2T = float(nm2, [2, L, OPUSLIN_V5_MACRO_COND_DIM]);
          const s2T = ints([styleId, 0], [2]);
          const enc2 = await run('encoder', { features: f2T, note_macro: nm2T, style_id: s2T });
          f2T.dispose();
          nm2T.dispose();
          s2T.dispose();
          const ctxAll = values(enc2.score_ctx);
          const muAll = values(enc2.mu);
          const halfCtx = ctxAll.length >> 1;
          const halfMu = muAll.length >> 1;
          ctxArr = ctxAll.subarray(0, halfCtx).slice();
          muCond = muAll.subarray(0, halfMu).slice();
          cache.styledCtx[wIdx] = ctxArr;
          cache.styledMu[wIdx] = muCond;
          cache.uncondCtx[wIdx] = ctxAll.subarray(halfCtx, halfCtx * 2).slice();
          cache.uncondMu[wIdx] = muAll.subarray(halfMu, halfMu * 2).slice();
          enc2.score_ctx.dispose();
          enc2.mu.dispose();
        } else if (needStyledEnc) {
          const nmArr = gatherWindowNoteMacroV4(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmTensor = float(nmArr, [1, L, OPUSLIN_V5_MACRO_COND_DIM]);
          const encOut = await run('encoder', { features: getFeatTensor(), note_macro: nmTensor, style_id: styleTensor });
          nmTensor.dispose();
          ctxArr = values(encOut.score_ctx).slice();
          muCond = values(encOut.mu).slice();
          encOut.score_ctx.dispose();
          encOut.mu.dispose();
          cache.styledCtx[wIdx] = ctxArr;
          cache.styledMu[wIdx] = muCond;
        } else {
          ctxArr = cache.styledCtx[wIdx]!;
          muCond = cache.styledMu[wIdx]!;
        }
      }

      let muFinal = muCond;
      if (useCfg && zeroTensor) {
        let muU = cache.uncondMu[wIdx];
        if (!muU) {
          const nmU = gatherWindowNoteMacroV4(cache.uncondBarMacro!, noteBarIdx, start, end, nBars);
          const nmUTensor = float(nmU, [1, L, OPUSLIN_V5_MACRO_COND_DIM]);
          const encOutU = await run('encoder', { features: getFeatTensor(), note_macro: nmUTensor, style_id: zeroTensor });
          nmUTensor.dispose();
          cache.uncondCtx[wIdx] = values(encOutU.score_ctx).slice();
          muU = values(encOutU.mu).slice();
          cache.uncondMu[wIdx] = muU;
          encOutU.score_ctx.dispose();
          encOutU.mu.dispose();
        }
        const priorCfg = Math.min(1.0 + 0.5 * (cfgScale - 1.0), 1.45);
        muFinal = new Float32Array(muCond.length);
        for (let i = 0; i < muCond.length; i++) muFinal[i] = muU[i] + priorCfg * (muCond[i] - muU[i]);
      }

      if (featTensor) (featTensor as ReturnType<typeof float>).dispose();
      doneWork++;
      progress(doneWork, totalWork);

      const x = new Float32Array(L * OPUSLIN_V5_TARGET_DIM);
      for (let i = 0; i < x.length; i++) x[i] = normal() * temp;

      const ctxDim = ctxArr.length / L;
      const ctxTensor = float(ctxArr, [1, L, ctxDim]);
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V5_TARGET_DIM]);
        const tTensor = float([ts[sIdx]], [1]);
        const fOut = await run('flow', {
          x_t: xTensor,
          t: tTensor,
          score_ctx: ctxTensor,
          style_id: styleTensor,
          cfg_scale: cfgTensor,
        });
        const vArr = values(fOut.v);
        for (let i = 0; i < x.length; i++) x[i] += dt * vArr[i];
        xTensor.dispose();
        tTensor.dispose();
        fOut.v.dispose();
        doneWork++;
        progress(doneWork, totalWork);
      }
      ctxTensor.dispose();

      const hasPrev = wIdx > 0;
      const hasNext = wIdx + 1 < windows.length;
      const fadeLen = OPUSLIN_V5_WINDOW_LEN - OPUSLIN_V5_WINDOW_STRIDE;
      for (let i = 0; i < L; i++) {
        let w = 1.0;
        if (hasPrev && i < fadeLen) w = Math.min(w, 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / fadeLen));
        if (hasNext && i >= L - fadeLen) w = Math.min(w, 0.5 - 0.5 * Math.cos((Math.PI * (L - i - 0.5)) / fadeLen));
        const gIdx = start + i;
        weightSum[gIdx] += w;
        const src = i * OPUSLIN_V5_TARGET_DIM;
        const dst = gIdx * OPUSLIN_V5_TARGET_DIM;
        for (let c = 0; c < OPUSLIN_V5_TARGET_DIM; c++) {
          let val = muFinal[src + c] + x[src + c] / RESIDUAL_SCALE_V5[c];
          if (c === 3) val = clamp(val, -8.0, 8.0);
          else if (c === 5 || c === 6 || c === 9) val = clamp(val, 0, 1);
          else if (c === 7) val = clamp(val, 0, 0.85);
          else if (c === 8) val = clamp(val, -3.0, 3.0);
          accum[dst + c] += w * val;
        }
      }
    }
  } finally {
    styleTensor.dispose();
    if (zeroTensor) zeroTensor.dispose();
    cfgTensor.dispose();
  }

  for (let i = 0; i < n; i++) {
    const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
    const off = i * OPUSLIN_V5_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V5_TARGET_DIM; c++) accum[off + c] *= inv;
  }

  return decodeOpuslinV5Performance(score, accum, spans, features, activeTempoBias, barFeatures, nBars, styleId);
}
