/**
 * OpuslinRubato v5 (28M 1024-note, 96-dim note + 48-dim bar Repeat Memory,
 * Native Cross-Hand Neural Arpeggios, Baroque Polyphony & Classical Articulation).
 *
 * Mirrors `scripts/performance-models/train/features_v5.py` 1-to-1 and shares
 * the calibrated tempo, pedal, and acoustic voicing decoder with v4.
 */

import {
  decodeOpuslinV4Performance,
  extractOpuslinV4Features,
  gatherWindowNoteMacroV4,
  getV4DistillGrid,
  OPUSLIN_V4_BAR_FEATURE_DIM,
  OPUSLIN_V4_FEATURE_DIM,
  OPUSLIN_V4_MACRO_COND_DIM,
  OPUSLIN_V4_MACRO_RAW_DIM,
  OPUSLIN_V4_MAX_BARS,
  OPUSLIN_V4_NUM_STYLES,
  OPUSLIN_V4_TARGET_DIM,
  OPUSLIN_V4_WINDOW_LEN,
  OPUSLIN_V4_WINDOW_STRIDE,
} from './opuslinPerformerV4';
import { float, ints, values, type Run } from './runtime';
import type { ModelScore, Performance, Progress } from './types';

export interface OpuslinV5Options {
  styleId?: number;
  cfgScale?: number;
  steps?: 2 | 4;
  temperature?: number;
}

export const OPUSLIN_V5_FEATURE_DIM = 96;
export const OPUSLIN_V5_BAR_FEATURE_DIM = 48;
export const OPUSLIN_V5_CRITIC_IN_DIM = 112;
export const OPUSLIN_V5_MACRO_RAW_DIM = OPUSLIN_V4_MACRO_RAW_DIM;
export const OPUSLIN_V5_MACRO_COND_DIM = OPUSLIN_V4_MACRO_COND_DIM;
export const OPUSLIN_V5_TARGET_DIM = OPUSLIN_V4_TARGET_DIM;
export const OPUSLIN_V5_WINDOW_LEN = OPUSLIN_V4_WINDOW_LEN;
export const OPUSLIN_V5_WINDOW_STRIDE = OPUSLIN_V4_WINDOW_STRIDE;
export const OPUSLIN_V5_MAX_BARS = OPUSLIN_V4_MAX_BARS;
export const OPUSLIN_V5_NUM_STYLES = OPUSLIN_V4_NUM_STYLES;

export const RESIDUAL_SCALE_V5 = [2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5, 2.2, 2.8] as const;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export interface ExtractedOpuslinV5 {
  features: Float32Array;
  barFeatures: Float32Array;
  noteBarIdx: Int16Array;
  barFirstOcc: Int16Array;
  nBars: number;
  gid: Int32Array;
  spans: Array<[number, number]>;
}

/**
 * Exact TypeScript mirror of `features_v5.py:extract_score_features_v5`.
 * Extends v4's 80-dim note features to 96 dims and 36-dim bar features to 48 dims:
 *   80..83: Native cross-hand arpeggio chord flag, pitch rank, chord span, ornament kind
 *   84..86: Whole-piece repeat pass index, contrast hint, consecutive repeat run length
 *   87..91: Baroque polyphony (voice entry salience, fugal imitation match, active voices,
 *           contrapuntal density, register isolation)
 *   92..95: Classical articulation (phrase end, cadential taper, running 16ths, light Alberti)
 */
export function extractOpuslinV5Features(score: ModelScore): ExtractedOpuslinV5 {
  const v4 = extractOpuslinV4Features(score);
  const { features: f80, barFeatures: bf36, noteBarIdx, nBars, gid, spans } = v4;
  const notes = score.notes;
  const n = notes.length;

  const f96 = new Float32Array(n * OPUSLIN_V5_FEATURE_DIM);
  for (let i = 0; i < n; i++) {
    f96.set(f80.subarray(i * OPUSLIN_V4_FEATURE_DIM, (i + 1) * OPUSLIN_V4_FEATURE_DIM), i * OPUSLIN_V5_FEATURE_DIM);
  }

  // 1) Native Cross-Hand Arpeggio & Ornament Context (cols 80..83)
  const gCount = spans.length;
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const sz = e - s;
    let isArp = false;
    let minP = 127;
    let maxP = 0;
    for (let i = s; i < e; i++) {
      const nt = notes[i];
      if (nt.p < minP) minP = nt.p;
      if (nt.p > maxP) maxP = nt.p;
      if (nt.arpeggio || (nt.notation[5] ?? 0) > 0 || Math.abs(f80[i * OPUSLIN_V4_FEATURE_DIM + 68]) > 0.5) {
        isArp = true;
      }
    }
    const spanOct = clamp((maxP - minP) / 24.0, 0.0, 2.0);
    if (isArp && sz >= 2) {
      const order = Array.from({ length: sz }, (_, k) => s + k).sort((a, b) => notes[a].p - notes[b].p);
      for (let rank = 0; rank < sz; rank++) {
        const idx = order[rank];
        const b = idx * OPUSLIN_V5_FEATURE_DIM;
        f96[b + 80] = 1.0;
        f96[b + 81] = (2.0 * rank) / (sz - 1) - 1.0;
        f96[b + 82] = spanOct;
      }
    }
    for (let i = s; i < e; i++) {
      const nt = notes[i];
      const ornK = nt.ornamentKind ?? ((nt.notation[0] ?? 0) > 0 ? 1 : 0);
      if (ornK > 0) f96[i * OPUSLIN_V5_FEATURE_DIM + 83] = Math.min(1.0, ornK / 5.0);
    }
  }

  // 2) Baroque Polyphony & Fugal Subject Imitation Cues (cols 87..91)
  const voiceLastEnd = new Map<number, number>();
  const voiceNotes = new Map<number, number[]>();
  const voiceSig = new Map<string, Array<{ q: number; v: number }>>();
  const activeIntervals: Array<{ s: number; e: number; v: number }> = [];

  for (let i = 0; i < n; i++) {
    const nt = notes[i];
    const v = nt.voice || (nt.p >= 60 ? 1 : 2);
    const q = nt.quarter;
    const dur = Math.max(0.0625, nt.length);
    const prevEnd = voiceLastEnd.get(v);
    const restBefore = prevEnd !== undefined ? Math.max(0.0, q - prevEnd) : 2.0;
    voiceLastEnd.set(v, Math.max(prevEnd ?? 0, q + dur));

    let entrySal = 0.0;
    if (prevEnd === undefined || restBefore >= 0.48) {
      entrySal = Math.min(1.0, 0.55 + Math.min(restBefore, 4.0) / 8.0);
    }
    f96[i * OPUSLIN_V5_FEATURE_DIM + 87] = entrySal;

    let vList = voiceNotes.get(v);
    if (!vList) {
      vList = [];
      voiceNotes.set(v, vList);
    }
    vList.push(i);
    const mLen = vList.length;
    if (mLen >= 5) {
      const ivs: number[] = [];
      for (let k = mLen - 5; k < mLen - 1; k++) {
        ivs.push(clamp(Math.round(notes[vList[k + 1]].p - notes[vList[k]].p), -12, 12));
      }
      const key = ivs.join(',');
      const seen = voiceSig.get(key);
      if (seen) {
        let matched = false;
        for (let k = seen.length - 1; k >= 0; k--) {
          const item = seen[k];
          const dq = q - item.q;
          if (dq > 32.0) break;
          if (item.v !== v && dq >= 0.5) {
            matched = true;
            break;
          }
        }
        if (matched) {
          for (let k = mLen - 5; k < mLen; k++) {
            const idx = vList[k];
            f96[idx * OPUSLIN_V5_FEATURE_DIM + 88] = Math.max(f96[idx * OPUSLIN_V5_FEATURE_DIM + 88], 1.0);
          }
        }
        seen.push({ q, v });
      } else {
        voiceSig.set(key, [{ q, v }]);
      }
    }
    activeIntervals.push({ s: q, e: q + dur, v });
  }

  let ptr = 0;
  for (let i = 0; i < n; i++) {
    const q = notes[i].quarter;
    while (ptr < i && activeIntervals[ptr].e < q - 0.02) ptr++;
    const activeV = new Set<number>();
    for (let k = ptr; k <= i; k++) {
      if (activeIntervals[k].s <= q + 0.02 && activeIntervals[k].e >= q - 0.02) activeV.add(activeIntervals[k].v);
    }
    f96[i * OPUSLIN_V5_FEATURE_DIM + 89] = Math.min(1.0, activeV.size / 4.0);
  }

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const sz = e - s;
    const isMoving = sz === 1 ? 1.0 : sz === 2 ? 0.5 : 0.0;
    const q = notes[s].quarter;
    let wS = 0;
    let wC = 0;
    for (let k = Math.max(0, g - 4); k < Math.min(gCount, g + 5); k++) {
      const [ks, ke] = spans[k];
      if (Math.abs(notes[ks].quarter - q) <= 2.0) {
        wS += ke - ks === 1 ? 1.0 : ke - ks === 2 ? 0.5 : 0.0;
        wC++;
      }
    }
    const contra = wC > 0 ? wS / wC : isMoving;
    for (let i = s; i < e; i++) {
      f96[i * OPUSLIN_V5_FEATURE_DIM + 90] = contra;
      let minDist = 24;
      for (let j = s; j < e; j++) {
        if (i !== j) {
          const d = Math.abs(notes[i].p - notes[j].p);
          if (d < minDist) minDist = d;
        }
      }
      f96[i * OPUSLIN_V5_FEATURE_DIM + 91] = sz > 1 ? Math.min(1.0, minDist / 12.0) : 0.5;
    }
  }

  // 3) Classical Articulation & Phrase Taper Cues (cols 92..95)
  let run16 = 0;
  for (let i = 0; i < n; i++) {
    const nt = notes[i];
    const b = i * OPUSLIN_V5_FEATURE_DIM;
    const slurStop = nt.slurBeam[2] ?? 0;
    const nextRest = nt.followingRest ?? 0;
    const phraseEnd = slurStop > 0 || nextRest >= 0.25 ? 1.0 : 0.0;
    f96[b + 92] = phraseEnd;
    if (phraseEnd > 0 && i > 0) {
      const prevStep = nt.p - notes[i - 1].p;
      if (prevStep === -1 || prevStep === -2) f96[b + 93] = 1.0;
    }
    const nextQ = i + 1 < n ? notes[i + 1].quarter - nt.quarter : 1.0;
    const is16 = nt.length <= 0.32 && nextQ > 0.02 && nextQ <= 0.32;
    if (is16) run16++;
    else if (nextQ > 0.02) run16 = 0;
    f96[b + 94] = Math.min(1.0, run16 / 8.0);
    const isLh = f80[i * OPUSLIN_V4_FEATURE_DIM + 76] < 0;
    if (isLh && nt.length <= 0.52 && i >= 2 && Math.abs(nt.p - notes[i - 2].p) <= 2 && Math.abs(nt.p - notes[i - 1].p) >= 3) {
      f96[b + 95] = 1.0;
    }
  }

  // 4) Whole-Piece 48-dim Bar Features & Repeat-Section Memory (bar cols 36..47 + note cols 84..86)
  const bf48 = new Float32Array(nBars * OPUSLIN_V5_BAR_FEATURE_DIM);
  for (let m = 0; m < nBars; m++) {
    bf48.set(
      bf36.subarray(m * OPUSLIN_V4_BAR_FEATURE_DIM, (m + 1) * OPUSLIN_V4_BAR_FEATURE_DIM),
      m * OPUSLIN_V5_BAR_FEATURE_DIM,
    );
  }

  const chroma = new Float32Array(nBars * 12);
  const bPoly = new Float32Array(nBars);
  const bArp = new Float32Array(nBars);
  const bOrn = new Float32Array(nBars);
  const bStac = new Float32Array(nBars);
  const bCnt = new Float32Array(nBars);

  for (let i = 0; i < n; i++) {
    const m = noteBarIdx[i];
    const b = i * OPUSLIN_V5_FEATURE_DIM;
    chroma[m * 12 + (notes[i].p % 12)] += Math.max(0.125, Math.min(4.0, notes[i].length));
    bPoly[m] += f96[b + 89];
    bArp[m] += f96[b + 80];
    bOrn[m] += f96[b + 83] > 0 ? 1.0 : 0.0;
    bStac[m] += notes[i].notation[3] ? 1.0 : 0.0;
    bCnt[m] += 1.0;
  }

  for (let m = 0; m < nBars; m++) {
    let norm = 0;
    for (let pc = 0; pc < 12; pc++) norm += chroma[m * 12 + pc] ** 2;
    norm = Math.sqrt(norm) + 1e-6;
    for (let pc = 0; pc < 12; pc++) chroma[m * 12 + pc] /= norm;
  }

  const barSim = (a: number, b: number) => {
    let dot = 0;
    for (let pc = 0; pc < 12; pc++) dot += chroma[a * 12 + pc] * chroma[b * 12 + pc];
    return dot;
  };

  const firstOcc = new Int16Array(nBars).fill(-1);
  const occCount = new Int32Array(nBars).fill(1);
  const runLen = new Int32Array(nBars);
  const contrastHint = new Float32Array(nBars);

  for (let m = 0; m < nBars; m++) {
    const safeB = Math.max(1.0, bCnt[m]);
    if (m >= 4) {
      let bestDiag = 0;
      let firstJ = -1;
      let hits = 0;
      let lastHitJ = -10;
      for (let j = 3; j < m - 3; j++) {
        const dSim = 0.25 * (barSim(m, j) + barSim(m - 1, j - 1) + barSim(m - 2, j - 2) + barSim(m - 3, j - 3));
        if (dSim >= 0.76) {
          if (firstJ < 0) firstJ = j;
          if (j - lastHitJ >= 4) {
            hits++;
            lastHitJ = j;
          }
          if (dSim > bestDiag) bestDiag = dSim;
        }
      }
      if (firstJ >= 0 && bestDiag >= 0.78) {
        firstOcc[m] = firstJ;
        occCount[m] = 1 + hits;
        runLen[m] = firstOcc[m - 1] >= 0 ? runLen[m - 1] + 1 : 1;
        const dReg = bf36[m * OPUSLIN_V4_BAR_FEATURE_DIM + 13] - bf36[firstJ * OPUSLIN_V4_BAR_FEATURE_DIM + 13];
        const dDens = bf36[m * OPUSLIN_V4_BAR_FEATURE_DIM + 9] - bf36[firstJ * OPUSLIN_V4_BAR_FEATURE_DIM + 9];
        const dDyn = bf36[m * OPUSLIN_V4_BAR_FEATURE_DIM + 21] - bf36[firstJ * OPUSLIN_V4_BAR_FEATURE_DIM + 21];
        const isExact = bestDiag >= 0.9 && Math.abs(dReg) < 0.15 && Math.abs(dDens) < 0.18;
        contrastHint[m] = clamp(0.55 * dDyn + 0.45 * dReg + 0.4 * dDens, -1.0, 1.0);
        const mo = m * OPUSLIN_V5_BAR_FEATURE_DIM;
        bf48[mo + 36] = Math.min(1.0, (occCount[m] - 1) / 3.0);
        bf48[mo + 37] = isExact ? 1.0 : 0.0;
        bf48[mo + 38] = isExact ? 0.0 : clamp((bestDiag - 0.76) / 0.2, 0.0, 1.0);
        bf48[mo + 39] = Math.min(1.0, runLen[m] / 8.0);
        bf48[mo + 40] = firstJ / Math.max(1.0, nBars - 1);
        bf48[mo + 41] = clamp(dReg, -1.5, 1.5);
        bf48[mo + 42] = clamp(dDens, -1.5, 1.5);
        bf48[mo + 43] = clamp(dDyn, -1.5, 1.5);
      }
    }
    const mo = m * OPUSLIN_V5_BAR_FEATURE_DIM;
    bf48[mo + 44] = bPoly[m] / safeB;
    bf48[mo + 45] = Math.min(1.0, (bArp[m] / safeB) * 3.0);
    bf48[mo + 46] = Math.min(1.0, (bOrn[m] / safeB) * 4.0);
    bf48[mo + 47] = bStac[m] / safeB;
  }

  for (let i = 0; i < n; i++) {
    const b = noteBarIdx[i];
    const mo = b * OPUSLIN_V5_BAR_FEATURE_DIM;
    const no = i * OPUSLIN_V5_FEATURE_DIM;
    f96[no + 84] = bf48[mo + 36];
    f96[no + 85] = contrastHint[b];
    f96[no + 86] = bf48[mo + 39];
  }

  return { features: f96, barFeatures: bf48, noteBarIdx, barFirstOcc: firstOcc, nBars, gid, spans };
}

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
