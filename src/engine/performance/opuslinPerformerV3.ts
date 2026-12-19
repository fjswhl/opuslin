import { float, ints, values, type Run } from './runtime';
import {
  extractOpuslinV2Features,
  OPUSLIN_V2_FEATURE_DIM,
  OPUSLIN_V2_NUM_STYLES,
} from './opuslinPerformerV2';
import type { InputNote, ModelScore, Pedal, Performance, Progress, TempoAnchor } from './types';

export const OPUSLIN_V3_FEATURE_DIM = 78;
export const OPUSLIN_V3_BAR_FEATURE_DIM = 36;
export const OPUSLIN_V3_MACRO_COND_DIM = 132;
export const OPUSLIN_V3_TARGET_DIM = 8;
export const OPUSLIN_V3_MAX_BARS = 1024;
export const OPUSLIN_V3_NUM_STYLES = OPUSLIN_V2_NUM_STYLES;

// [vel, log_tempo, hand_async, chord_roll, articulation, pedal_depth, pedal_change, pedal_trough]
const RESIDUAL_SCALE_V3 = [2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5] as const;
const WINDOW_LEN = 512;
const WINDOW_STRIDE = 448;
const DEFAULT_STEPS = 2;
const TEACHER_STEPS = 4;
const STEP_FACTOR = 0.82;
const DEFAULT_TEMP = 0.70;
const DEFAULT_CFG_SCALE = 1.35;

const BAROQUE_COMPOSERS = [
  'bach', 'handel', 'scarlatti', 'couperin', 'rameau', 'pachelbel', 'vivaldi',
  'purcell', 'telemann', 'buxtehude', 'frescobaldi', 'byrd', 'zipoli', 'soler',
];
const CLASSICAL_COMPOSERS = [
  'mozart', 'haydn', 'beethoven', 'clementi', 'kuhlau', 'dussek', 'czerny',
  'diabelli', 'hummel', 'reicha', 'boccherini', 'carl philipp emanuel bach',
  'c.p.e.', 'johann christian bach',
];
const ROMANTIC_COMPOSERS = [
  'chopin', 'schumann', 'schubert', 'liszt', 'brahms', 'mendelssohn', 'tchaikovsky',
  'rachmaninoff', 'rachmaninov', 'grieg', 'dvorak', 'dvořák', 'burgmuller',
  'burgmüller', 'heller', 'mussorgsky', 'balakirev', 'glinka', 'borodin',
  'field', 'albeniz', 'albéniz', 'granados', 'gottschalk', 'macdowell',
  'henselt', 'alkan', 'saint-saens', 'saint-saëns', 'faure', 'fauré', 'franck',
  'elgar', 'sibelius', 'ellmenreich', 'lemoine', 'moszkowski', 'paderewski',
  'rubinstein', 'arensk', 'lyadov', 'liadov', 'medtner', 'glazunov',
];
const IMPRESSIONIST_COMPOSERS = [
  'debussy', 'ravel', 'satie', 'scriabin', 'skryabin', 'mompo', 'mompou',
  'respighi', 'boulanger', 'chabrier', "d'indy", 'dukas', 'messiaen',
];
const MODERN_COMPOSERS = [
  'joplin', 'bartok', 'bartók', 'prokofiev', 'shostakovich', 'stravinsky',
  'gershwin', 'kapustin', 'khachaturian', 'kabalevsky', 'poulenc', 'milhaud',
  'price', 'roncal', 'turina', 'villa-lobos', 'ginastera', 'piazzolla',
];

function inferEra(composer: string): number {
  if (!composer) return -1;
  const low = composer.toLowerCase().replaceAll('_', ' ');
  if (low.includes('carl philipp') || low.includes('c.p.e.') || low.includes('johann christian')) return 1;
  if (BAROQUE_COMPOSERS.some((k) => low.includes(k))) return 0;
  if (CLASSICAL_COMPOSERS.some((k) => low.includes(k))) return 1;
  if (IMPRESSIONIST_COMPOSERS.some((k) => low.includes(k))) return 3;
  if (MODERN_COMPOSERS.some((k) => low.includes(k))) return 4;
  if (ROMANTIC_COMPOSERS.some((k) => low.includes(k))) return 2;
  return -1;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function medianOf(arr: Float32Array | number[]): number {
  const n = arr.length;
  if (!n) return 0;
  const s = Array.from(arr).sort((a, b) => a - b);
  const mid = n >> 1;
  return n % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

function buildTimeGrid(steps: number, factor = STEP_FACTOR): number[] {
  if (steps <= 1) return [0, 1];
  if (Math.abs(factor - 1) < 1e-4) return Array.from({ length: steps + 1 }, (_, i) => i / steps);
  const raw = Array.from({ length: steps + 1 }, (_, i) => Math.pow(factor, i));
  const diffs: number[] = [];
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const d = raw[i] - raw[i + 1];
    diffs.push(d);
    sum += d;
  }
  const ts = [0];
  let acc = 0;
  for (let i = 0; i < steps; i++) {
    acc += diffs[i] / sum;
    ts.push(Math.min(1, acc));
  }
  ts[steps] = 1;
  return ts;
}

/**
 * Exact 1:1 TypeScript mirror of `features_v3.py:infer_hand_assignment`.
 */
export function inferHandAssignment(notes: InputNote[], spans: Array<[number, number]>): Float32Array {
  const n = notes.length;
  const hand = new Float32Array(n);
  let runningSplit = 60.0;

  for (const [s, e] of spans) {
    const cnt = e - s;
    if (cnt === 1) {
      hand[s] = notes[s].p >= runningSplit ? 1.0 : -1.0;
      continue;
    }
    const order = Array.from({ length: cnt }, (_, k) => s + k).sort((a, b) => notes[a].p - notes[b].p);
    const loP = notes[order[0]].p;
    const hiP = notes[order[cnt - 1]].p;
    if (hiP - loP >= 7.0) {
      let bestIdx = 1;
      let bestScore = -1e9;
      for (let k = 1; k < cnt; k++) {
        const pPrev = notes[order[k - 1]].p;
        const pCur = notes[order[k]].p;
        const gap = pCur - pPrev;
        const mid = 0.5 * (pCur + pPrev);
        const sc = gap - 0.12 * Math.abs(mid - runningSplit);
        if (sc > bestScore) {
          bestScore = sc;
          bestIdx = k;
        }
      }
      const splitMid = 0.5 * (notes[order[bestIdx]].p + notes[order[bestIdx - 1]].p);
      runningSplit = clamp(0.85 * runningSplit + 0.15 * splitMid, 50.0, 70.0);
      for (let k = 0; k < bestIdx; k++) hand[order[k]] = -1.0;
      for (let k = bestIdx; k < cnt; k++) hand[order[k]] = 1.0;
    } else {
      let sum = 0;
      for (let k = 0; k < cnt; k++) sum += notes[order[k]].p;
      const val = sum / cnt >= runningSplit ? 1.0 : -1.0;
      for (let k = 0; k < cnt; k++) hand[order[k]] = val;
    }
  }
  return hand;
}

/**
 * Exact 1:1 TypeScript mirror of `features_v3.py:compute_local_harmonic_change`.
 */
export function computeLocalHarmonicChange(notes: InputNote[], spans: Array<[number, number]>): Float32Array {
  const n = notes.length;
  const gCount = spans.length;
  const out = new Float32Array(n);
  if (gCount < 2) return out;

  const prevChroma = new Float32Array(12);
  let prevBass = 128;
  for (let i = spans[0][0]; i < spans[0][1]; i++) {
    if (notes[i].p < prevBass) prevBass = notes[i].p;
  }

  const curChroma = new Float32Array(12);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    curChroma.fill(0);
    let curBass = 128;
    for (let i = s; i < e; i++) {
      const p = notes[i].p;
      curChroma[p % 12] = 1.0;
      if (p < curBass) curBass = p;
    }
    if (g > 0) {
      let num = 0;
      let p2 = 0;
      let c2 = 0;
      for (let pc = 0; pc < 12; pc++) {
        num += prevChroma[pc] * curChroma[pc];
        p2 += prevChroma[pc] * prevChroma[pc];
        c2 += curChroma[pc] * curChroma[pc];
      }
      const cosDist = 1.0 - num / (Math.sqrt(p2 * c2) + 1e-6);
      let bassClash = 0.0;
      if (curBass <= 56 && prevBass <= 56 && curBass !== prevBass) {
        const bd = Math.abs(curBass - prevBass) % 12;
        bassClash = bd === 1 || bd === 2 || bd === 10 || bd === 11 || bd === 6 ? 0.45 : 0.25;
      }
      const val = Math.min(1.0, 0.72 * cosDist + bassClash);
      for (let i = s; i < e; i++) out[i] = val;
    }
    for (let pc = 0; pc < 12; pc++) prevChroma[pc] = 0.55 * prevChroma[pc] + curChroma[pc];
    if (curBass <= 58) prevBass = curBass;
  }
  return out;
}

/**
 * Exact 1:1 TypeScript mirror of `features_v3.py:compute_bar_indices_and_features`.
 */
export function computeBarIndicesAndFeatures(
  score: ModelScore,
  f78: Float32Array,
  spans: Array<[number, number]>,
): { noteBarIdx: Int16Array; barFeatures: Float32Array; nBars: number } {
  const notes = score.notes;
  const n = notes.length;
  if (!n) {
    return {
      noteBarIdx: new Int16Array(0),
      barFeatures: new Float32Array(OPUSLIN_V3_BAR_FEATURE_DIM),
      nBars: 1,
    };
  }

  let rawKeys = new Int32Array(n);
  const uniqSet = new Set<number>();
  for (let i = 0; i < n; i++) {
    const k = Math.round((notes[i].barStart ?? 0) * 12);
    rawKeys[i] = k;
    uniqSet.add(k);
  }
  let uniq = Array.from(uniqSet).sort((a, b) => a - b);
  if (uniq.length <= 1 && notes[n - 1].quarter - notes[0].quarter > 8.0) {
    uniqSet.clear();
    for (let i = 0; i < n; i++) {
      const bl = Math.max(1.0, ((notes[i].numerator || 4) * 4.0) / Math.max(1.0, notes[i].denominator || 4));
      const k = Math.floor(notes[i].quarter / bl);
      rawKeys[i] = k;
      uniqSet.add(k);
    }
    uniq = Array.from(uniqSet).sort((a, b) => a - b);
  }

  const keyToPos = new Map<number, number>();
  for (let i = 0; i < uniq.length; i++) keyToPos.set(uniq[i], i);

  const noteBarIdx = new Int16Array(n);
  let mBars = uniq.length;
  if (uniq.length > OPUSLIN_V3_MAX_BARS) {
    const scale = (OPUSLIN_V3_MAX_BARS - 1) / Math.max(1, uniq.length - 1);
    for (let i = 0; i < n; i++) {
      const pos = keyToPos.get(rawKeys[i]) ?? 0;
      noteBarIdx[i] = clamp(Math.floor(pos * scale), 0, OPUSLIN_V3_MAX_BARS - 1);
    }
    mBars = OPUSLIN_V3_MAX_BARS;
  } else {
    for (let i = 0; i < n; i++) {
      noteBarIdx[i] = keyToPos.get(rawKeys[i]) ?? 0;
    }
  }

  const bf = new Float32Array(mBars * OPUSLIN_V3_BAR_FEATURE_DIM);
  const chroma = new Float32Array(mBars * 12);
  const bNotes = new Float32Array(mBars);
  const bOnsets = new Float32Array(mBars);
  const bChordSum = new Float32Array(mBars);
  const bPSum = new Float32Array(mBars);
  const bPMin = new Float32Array(mBars).fill(128.0);
  const bPMax = new Float32Array(mBars);
  const bBpmSum = new Float32Array(mBars);
  const bDurQ = new Float32Array(mBars);
  const bCovQ = new Float32Array(mBars);
  const bDynSum = new Float32Array(mBars);
  const bDynMax = new Float32Array(mBars).fill(-2.0);
  const bWedgeSum = new Float32Array(mBars);
  const bFermRit = new Float32Array(mBars);
  const bAccExpr = new Float32Array(mBars);
  const bHasM = new Float32Array(mBars);
  const bDissSum = new Float32Array(mBars);

  for (const [s, e] of spans) {
    const b = noteBarIdx[s];
    const cnt = e - s;
    bOnsets[b] += 1.0;
    bChordSum[b] += cnt;
    if (cnt >= 2) {
      let diss = 0;
      let pairs = 0;
      for (let a = s; a < e; a++) {
        const pa = notes[a].p % 12;
        for (let c = a + 1; c < e; c++) {
          let dpc = Math.abs(pa - (notes[c].p % 12));
          if (dpc > 6) dpc = 12 - dpc;
          if (dpc === 1 || dpc === 6) diss++;
          pairs++;
        }
      }
      if (pairs > 0) bDissSum[b] += diss / pairs;
    }
  }

  for (let i = 0; i < n; i++) {
    const nt = notes[i];
    const b = noteBarIdx[i];
    const p = nt.p;
    const durQ = Math.max(0.02, nt.length);
    const bpm = clamp(nt.bpm || 100, 30, 260);
    const barLenQ = ((nt.numerator || 4) * 4.0) / Math.max(1.0, nt.denominator || 4);
    bNotes[b] += 1.0;
    chroma[b * 12 + (p % 12)] += Math.min(4.0, durQ);
    bPSum[b] += p;
    if (p < bPMin[b]) bPMin[b] = p;
    if (p > bPMax[b]) bPMax[b] = p;
    bBpmSum[b] += bpm;
    if (barLenQ > bDurQ[b]) bDurQ[b] = barLenQ;
    bCovQ[b] += Math.min(barLenQ, durQ);

    const fOff = i * OPUSLIN_V3_FEATURE_DIM;
    const dynV = f78[fOff + 45];
    bDynSum[b] += dynV;
    if (dynV > bDynMax[b]) bDynMax[b] = dynV;
    bWedgeSum[b] += f78[fOff + 46];
    if (f78[fOff + 58] > 0.5 || f78[fOff + 50] < -0.1 || f78[fOff + 51] < -0.1) bFermRit[b] = 1.0;
    if (f78[fOff + 50] > 0.1 || f78[fOff + 72] > 0.5) bAccExpr[b] = 1.0;
    if (f78[fOff + 44] > 0.5) bHasM[b] = 1.0;
  }

  // Normalize per-bar chroma & build 4-bar rolling chroma
  const chromaNorm = new Float32Array(mBars * 12);
  for (let m = 0; m < mBars; m++) {
    let s2 = 0;
    const off = m * 12;
    for (let pc = 0; pc < 12; pc++) s2 += chroma[off + pc] * chroma[off + pc];
    const inv = 1.0 / (Math.sqrt(s2) + 1e-6);
    for (let pc = 0; pc < 12; pc++) chromaNorm[off + pc] = chroma[off + pc] * inv;
  }

  const roll4 = new Float32Array(mBars * 12);
  for (let m = 0; m < mBars; m++) {
    const lo = Math.max(0, m - 3);
    const dst = m * 12;
    let s2 = 0;
    for (let pc = 0; pc < 12; pc++) {
      let acc = 0;
      for (let k = lo; k <= m; k++) acc += chromaNorm[k * 12 + pc];
      roll4[dst + pc] = acc;
      s2 += acc * acc;
    }
    const inv = 1.0 / (Math.sqrt(s2) + 1e-6);
    for (let pc = 0; pc < 12; pc++) roll4[dst + pc] *= inv;
  }

  const openRef = new Float32Array(12);
  const openN = Math.min(4, mBars);
  let openS2 = 0;
  for (let pc = 0; pc < 12; pc++) {
    let acc = 0;
    for (let m = 0; m < openN; m++) acc += chromaNorm[m * 12 + pc];
    openRef[pc] = acc;
    openS2 += acc * acc;
  }
  const openInv = 1.0 / (Math.sqrt(openS2) + 1e-6);
  for (let pc = 0; pc < 12; pc++) openRef[pc] *= openInv;

  const dot12 = (a: Float32Array, aOff: number, b: Float32Array, bOff: number): number => {
    let s = 0;
    for (let pc = 0; pc < 12; pc++) s += a[aOff + pc] * b[bOff + pc];
    return s;
  };

  const meanBpm = new Float32Array(mBars);
  const meanP = new Float32Array(mBars);
  const maxP = new Float32Array(mBars);
  const minP = new Float32Array(mBars);
  const barDurQ = new Float32Array(mBars);
  const densLog = new Float32Array(mBars);

  for (let m = 0; m < mBars; m++) {
    const has = bNotes[m] > 0;
    const sn = Math.max(1.0, bNotes[m]);
    meanBpm[m] = has ? bBpmSum[m] / sn : 100.0;
    meanP[m] = has ? bPSum[m] / sn : 60.0;
    maxP[m] = has ? bPMax[m] : 60.0;
    minP[m] = has ? bPMin[m] : 60.0;
    barDurQ[m] = bDurQ[m] > 0 ? bDurQ[m] : 4.0;
    densLog[m] = Math.log1p(bNotes[m]) / 4.5;
  }

  const medDens = medianOf(densLog);
  const medTopP = medianOf(maxP);
  const logTotalBars = Math.log1p(mBars) / 6.0;
  const era = inferEra(score.composer);

  const vLeft = new Float32Array(12);
  const vRight = new Float32Array(12);

  for (let m = 0; m < mBars; m++) {
    const off = m * OPUSLIN_V3_BAR_FEATURE_DIM;
    const sn = Math.max(1.0, bNotes[m]);
    const so = Math.max(1.0, bOnsets[m]);
    const pos = m / Math.max(1, mBars - 1);

    bf[off + 0] = pos;
    bf[off + 1] = Math.sin(Math.PI * pos);
    bf[off + 2] = Math.log1p(mBars - 1 - m) / 6.0;
    bf[off + 3] = Math.log1p(m) / 6.0;
    bf[off + 4] = logTotalBars;

    // Self-similarity & repeat/recapitulation detection against [0 .. m-4]
    if (m >= 4) {
      let bestJ = 0;
      let maxSim = -Infinity;
      const mOff = m * 12;
      for (let j = 0; j < m - 3; j++) {
        const sim = dot12(roll4, mOff, roll4, j * 12);
        if (sim > maxSim) {
          maxSim = sim;
          bestJ = j;
        }
      }
      bf[off + 5] = clamp(maxSim, 0.0, 1.0);
      bf[off + 6] = (m - bestJ) / Math.max(1.0, mBars);
      if (bestJ >= 3) {
        const diagSim =
          0.25 *
          (dot12(chromaNorm, m * 12, chromaNorm, bestJ * 12) +
            dot12(chromaNorm, (m - 1) * 12, chromaNorm, (bestJ - 1) * 12) +
            dot12(chromaNorm, (m - 2) * 12, chromaNorm, (bestJ - 2) * 12) +
            dot12(chromaNorm, (m - 3) * 12, chromaNorm, (bestJ - 3) * 12));
        bf[off + 8] = diagSim > 0.85 ? 1.0 : Math.max(0.0, (diagSim - 0.55) / 0.30);
      }
    }

    // Foote section boundary novelty comparing [m-4..m-1] vs [m..m+3]
    if (m >= 2 && m + 2 < mBars) {
      const lo = Math.max(0, m - 4);
      const hi = Math.min(mBars, m + 4);
      let sL = 0;
      let sR = 0;
      for (let pc = 0; pc < 12; pc++) {
        let aL = 0;
        let aR = 0;
        for (let k = lo; k < m; k++) aL += chromaNorm[k * 12 + pc];
        for (let k = m; k < hi; k++) aR += chromaNorm[k * 12 + pc];
        vLeft[pc] = aL;
        vRight[pc] = aR;
        sL += aL * aL;
        sR += aR * aR;
      }
      const invL = 1.0 / (Math.sqrt(sL) + 1e-6);
      const invR = 1.0 / (Math.sqrt(sR) + 1e-6);
      let dotLR = 0;
      for (let pc = 0; pc < 12; pc++) dotLR += vLeft[pc] * invL * vRight[pc] * invR;
      const novHarm = 1.0 - dotLR;
      let dL = 0;
      let dR = 0;
      for (let k = lo; k < m; k++) dL += densLog[k];
      for (let k = m; k < hi; k++) dR += densLog[k];
      const novDens = Math.abs(dR / (hi - m) - dL / (m - lo));
      bf[off + 7] = Math.min(1.0, 0.7 * novHarm + 0.8 * novDens);
    }

    // Texture, Register & Density (9..17)
    bf[off + 9] = densLog[m];
    bf[off + 10] = Math.log1p(bOnsets[m]) / 4.0;
    bf[off + 11] = Math.min(2.0, bChordSum[m] / so / 6.0);
    bf[off + 12] = (meanP[m] - 60.0) / 24.0;
    bf[off + 13] = (maxP[m] - 60.0) / 24.0;
    bf[off + 14] = (minP[m] - 60.0) / 24.0;
    bf[off + 15] = (maxP[m] - minP[m]) / 48.0;
    bf[off + 16] = clamp(densLog[m] - medDens, -1.5, 1.5);
    bf[off + 17] = clamp((maxP[m] - medTopP) / 24.0, -1.5, 1.5);

    // Tempo, Meter & Score Marks (18..27)
    bf[off + 18] = (Math.log2(Math.max(30.0, meanBpm[m])) - Math.log2(100.0)) / 1.5;
    if (m > 0) {
      bf[off + 19] = clamp(Math.log2(meanBpm[m] / Math.max(30.0, meanBpm[m - 1])), -1.0, 1.0);
    }
    const barSec = (barDurQ[m] * 60.0) / Math.max(30.0, meanBpm[m]);
    bf[off + 20] = Math.log1p(Math.min(20.0, barSec)) / 3.0;
    if (bNotes[m] > 0) {
      bf[off + 21] = clamp(bDynSum[m] / sn, -1.0, 1.0);
      bf[off + 22] = clamp(bDynMax[m], -1.0, 1.0);
      bf[off + 23] = clamp(bWedgeSum[m] / sn, -1.0, 1.0);
      bf[off + 24] = bFermRit[m];
      bf[off + 25] = bAccExpr[m];
      bf[off + 26] = bHasM[m];
    }
    bf[off + 27] = clamp(1.0 - bCovQ[m] / Math.max(0.5, barDurQ[m] * 1.5), 0.0, 1.0);

    // Harmony & Modulations (28..35)
    if (m > 0) {
      bf[off + 28] = clamp(1.0 - dot12(chromaNorm, m * 12, chromaNorm, (m - 1) * 12), 0.0, 1.0);
    }
    bf[off + 29] = Math.min(1.0, bDissSum[m] / so);
    bf[off + 30] = clamp(1.0 - dot12(chromaNorm, m * 12, openRef, 0), 0.0, 1.0);
    if (era >= 0 && era < 5) bf[off + 31 + era] = 1.0;
  }

  for (let i = 0; i < bf.length; i++) {
    if (!Number.isFinite(bf[i])) bf[i] = 0;
  }
  return { noteBarIdx, barFeatures: bf, nBars: mBars };
}

/**
 * Exact 1:1 TypeScript mirror of `features_v3.py:extract_score_features_v3`.
 */
export function extractOpuslinV3Features(score: ModelScore): {
  features: Float32Array;
  barFeatures: Float32Array;
  noteBarIdx: Int16Array;
  nBars: number;
  gid: Int32Array;
  spans: Array<[number, number]>;
} {
  const { features: f76, gid, spans } = extractOpuslinV2Features(score);
  const n = score.notes.length;
  const hand = inferHandAssignment(score.notes, spans);
  const harmChg = computeLocalHarmonicChange(score.notes, spans);

  const f78 = new Float32Array(n * OPUSLIN_V3_FEATURE_DIM);
  for (let i = 0; i < n; i++) {
    const srcOff = i * OPUSLIN_V2_FEATURE_DIM;
    const dstOff = i * OPUSLIN_V3_FEATURE_DIM;
    for (let c = 0; c < OPUSLIN_V2_FEATURE_DIM; c++) f78[dstOff + c] = f76[srcOff + c];
    f78[dstOff + 76] = hand[i];
    f78[dstOff + 77] = harmChg[i];
  }

  const { noteBarIdx, barFeatures, nBars } = computeBarIndicesAndFeatures(score, f78, spans);
  return { features: f78, barFeatures, noteBarIdx, nBars, gid, spans };
}

export function decodeOpuslinV3Performance(
  score: ModelScore,
  pred: Float32Array,
  spans: Array<[number, number]>,
  features: Float32Array,
  globalTempoBias = 0.0,
): Performance {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;

  const gQ = new Float64Array(gCount);
  const gRefSpq = new Float64Array(gCount);
  const gLogTempo = new Float64Array(gCount);
  const gPedDepth = new Float64Array(gCount);
  const gPedLift = new Float64Array(gCount);
  const gPedTrough = new Float64Array(gCount);
  const gHold = new Uint8Array(gCount);
  const gDirected = new Uint8Array(gCount);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const sz = e - s;
    gQ[g] = notes[s].quarter;
    gRefSpq[g] = 60 / clamp(notes[s].bpm || 100, 30, 260);
    let lt = 0;
    let pd = 0;
    let pl = 0;
    let pt = 0;
    for (let i = s; i < e; i++) {
      const off = i * OPUSLIN_V3_TARGET_DIM;
      lt += pred[off + 1];
      pd += pred[off + 5];
      pl += pred[off + 6];
      pt += pred[off + 7];
      if (notes[i].notation[4] || notes[i].fermataRest) gHold[g] = 1;
      const tw = notes[i].tempoWords;
      if ((tw && (tw[1] || tw[2] || tw[3]) && notes[i].quarter - notes[i].tempoStart < 16) || notes[i].rubatoExpr) {
        gDirected[g] = 1;
      }
    }
    gLogTempo[g] = lt / sz;
    gPedDepth[g] = clamp(pd / sz, 0, 1);
    gPedLift[g] = clamp(pl / sz, 0, 1);
    gPedTrough[g] = clamp(pt / sz, 0, 0.85);
  }

  // Wide baseline drift radius (64 quarters) to preserve v3's whole-piece macro tempo architecture!
  const gStretch = new Float64Array(gCount);
  const gExpressiveStretch = new Float64Array(gCount);
  const radius = 64;
  const rubatoGain = 1.15;
  let winL = 0;
  for (let g = 0; g < gCount; g++) {
    while (gQ[winL] < gQ[g] - radius) winL++;
    let wSum = 0;
    let vSum = 0;
    for (let k = winL; k < gCount && gQ[k] < gQ[g] + radius; k++) {
      if (Math.abs(gRefSpq[k] - gRefSpq[g]) > 1e-4) continue;
      const w = 1 - Math.abs(gQ[k] - gQ[g]) / radius;
      wSum += w;
      vSum += w * gLogTempo[k];
    }
    const drift = wSum > 0 ? vSum / wSum : 0;
    // Preserve 35% of macro-level tempo drift (coda ritardandos, climax surges, middle-section shifts!)
    const localDelta = (gLogTempo[g] - drift) * rubatoGain + 0.35 * Math.tanh(drift / 0.32);
    const rawStretch = clamp(Math.pow(2, -localDelta), 0.44, 2.45);
    gExpressiveStretch[g] = rawStretch;
    if (gHold[g]) {
      gStretch[g] = clamp(Math.max(rawStretch, 1.32), 0.7, 2.65);
    } else {
      const lim = gDirected[g] ? 0.75 : 0.58;
      gStretch[g] = 1 + lim * Math.tanh((rawStretch - 1) / lim);
    }
  }

  const smoothStretch = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    let val = gStretch[g];
    const prevConn = g > 0 && gQ[g] - gQ[g - 1] < 2.0 && !gHold[g] && !gHold[g - 1];
    const nextConn = g + 1 < gCount && gQ[g + 1] - gQ[g] < 2.0 && !gHold[g] && !gHold[g + 1];
    if (prevConn) val += 0.06 * (gStretch[g - 1] - gStretch[g]);
    if (nextConn) val += 0.06 * (gStretch[g + 1] - gStretch[g]);
    smoothStretch[g] = val;
  }

  const gTimeNat = new Float64Array(gCount);
  const gTimeEven = new Float64Array(gCount);
  const gTimeExpr = new Float64Array(gCount);
  let nat = 0;
  let even = 0;
  let expr = 0;
  let writtenTotal = 0;
  let soundingUntilQ = 0;

  for (let g = 0; g < gCount; g++) {
    gTimeNat[g] = nat;
    gTimeEven[g] = even;
    gTimeExpr[g] = expr;
    const [s, e] = spans[g];
    for (let i = s; i < e; i++) soundingUntilQ = Math.max(soundingUntilQ, notes[i].quarter + notes[i].length);
    if (g + 1 >= gCount) break;
    const dq = Math.max(0, gQ[g + 1] - gQ[g]);
    const writtenSpan =
      notes[s].estimatedTempo || notes[spans[g + 1][0]].estimatedTempo
        ? dq * gRefSpq[g]
        : Math.max(0, notes[spans[g + 1][0]].s - notes[s].s);
    const silentQ = Math.max(0, gQ[g + 1] - soundingUntilQ);
    const restSec = dq > 0 ? (writtenSpan * Math.min(dq, silentQ)) / dq : 0;
    const breathSec = gHold[g] ? restSec : Math.min(restSec, gRefSpq[g]) * 0.65;
    writtenTotal += writtenSpan;
    nat += writtenSpan + (smoothStretch[g] - 1) * (writtenSpan - restSec + breathSec);
    even += gHold[g] ? writtenSpan * smoothStretch[g] : writtenSpan;
    expr += writtenSpan * gExpressiveStretch[g];
  }

  // Apply style-conditioned bounded global tempo personality (+bias = faster -> shorter total duration!)
  const clampedBias = clamp(globalTempoBias, -0.16, 0.16);
  const styleDurMul = Math.pow(2, -clampedBias);
  const targetTotal =
    writtenTotal > 0
      ? clamp(nat * styleDurMul, 0.86 * writtenTotal, 1.16 * writtenTotal)
      : nat;
  const natScale = nat > 0 ? targetTotal / nat : 1;
  const evenScale = even > 0 ? targetTotal / even : 1;
  const exprScale = expr > 0 ? targetTotal / expr : 1;
  const leadIn = 0.5;

  const tempo: TempoAnchor[] = [];
  for (let g = 0; g < gCount; g++) {
    gTimeNat[g] = leadIn + gTimeNat[g] * natScale;
    gTimeEven[g] = leadIn + gTimeEven[g] * evenScale;
    gTimeExpr[g] = leadIn + gTimeExpr[g] * exprScale;
    tempo.push([gTimeNat[g], gTimeEven[g], gTimeExpr[g]]);
  }

  // Subtle slur velocity continuity across adjacent melodic notes
  const gTopVel = new Float64Array(gCount);
  const gInSlur = new Uint8Array(gCount);
  const gSlurStart = new Uint8Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let topIdx = s;
    for (let i = s; i < e; i++) {
      if (notes[i].p > notes[topIdx].p) topIdx = i;
      if ((notes[i].slurBeam[0] || notes[i].slurBeam[1] || notes[i].slurBeam[2]) && !notes[i].notation[3]) {
        gInSlur[g] = 1;
      }
      if (notes[i].slurBeam[0]) gSlurStart[g] = 1;
    }
    gTopVel[g] = pred[topIdx * OPUSLIN_V3_TARGET_DIM + 0] * 32 + 64;
  }
  const gVelShift = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    if (!gInSlur[g]) continue;
    const prevOk = g > 0 && gInSlur[g - 1] && !gSlurStart[g] && gQ[g] - gQ[g - 1] < 1.5;
    const nextOk = g + 1 < gCount && gInSlur[g + 1] && !gSlurStart[g + 1] && gQ[g + 1] - gQ[g] < 1.5;
    if (prevOk && nextOk) {
      gVelShift[g] = 0.14 * (gTopVel[g - 1] - gTopVel[g]) + 0.14 * (gTopVel[g + 1] - gTopVel[g]);
    } else if (prevOk) {
      gVelShift[g] = 0.14 * (gTopVel[g - 1] - gTopVel[g]);
    } else if (nextOk) {
      gVelShift[g] = 0.14 * (gTopVel[g + 1] - gTopVel[g]);
    }
  }

  // Decode per-note onset (DECOMPOSED hand_async * 30ms + chord_roll * 50ms!), duration & velocity
  const outNotes = new Array<Performance['notes'][number]>(n);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const localSpq = gRefSpq[g] * smoothStretch[g] * natScale;
    const baseT = gTimeNat[g];
    const nextGap = g + 1 < gCount ? Math.max(0.02, gTimeNat[g + 1] - baseT) : 1.0;
    const isArpChord = Math.abs(features[s * OPUSLIN_V3_FEATURE_DIM + 68]) > 0.5 && e - s >= 2;
    const maxAsync = Math.min(0.075, nextGap * 0.35);
    const maxRoll = isArpChord ? Math.min(0.22, Math.max(0.08, nextGap * 0.65)) : Math.min(0.048, nextGap * 0.32);

    // Check if both hands are present at this onset (col 76 = hand assignment)
    let hasUp = false;
    let hasLo = false;
    for (let i = s; i < e; i++) {
      const h = features[i * OPUSLIN_V3_FEATURE_DIM + 76];
      if (h > 0) hasUp = true;
      else if (h < 0) hasLo = true;
    }
    const twoHands = hasUp && hasLo;

    for (let i = s; i < e; i++) {
      const nt = notes[i];
      const off = i * OPUSLIN_V3_TARGET_DIM;
      const asyncSec = twoHands ? clamp(pred[off + 2] * 0.030, -maxAsync, maxAsync) : 0.0;
      const rollSec = e - s >= 2 ? clamp(pred[off + 3] * 0.050, -maxRoll, maxRoll) : 0.0;
      const start = Math.max(0, baseT + asyncSec + rollSec);

      const writtenDurSec = Math.max(0.025, nt.length * localSpq);
      const artFactor = Math.pow(2, clamp(pred[off + 4], -2.2, 1.2));
      let dur = clamp(writtenDurSec * artFactor, 0.025, Math.max(0.06, writtenDurSec * 2.0));
      const inSlur = (nt.slurBeam[0] || nt.slurBeam[1]) && !nt.slurBeam[2] && !nt.notation[3];
      if (inSlur && nextGap < 2.0) {
        const legatoFloor = Math.min(writtenDurSec * 0.92, nextGap * 0.96);
        if (dur < legatoFloor) dur = Math.max(dur, legatoFloor);
      }
      const vel = clamp(Math.round(pred[off + 0] * 32 + 64 + gVelShift[g]), 10, 125);
      outNotes[i] = { p: nt.p, scoreTime: nt.s, s: start, d: dur, v: vel };
    }
  }

  // Physical piano key re-strike clearance
  const nextByPitch = new Map<number, number>();
  for (let i = n - 1; i >= 0; i--) {
    const p = outNotes[i].p;
    const nxt = nextByPitch.get(p);
    if (nxt !== undefined && nxt > outNotes[i].s) {
      outNotes[i].d = Math.min(outNotes[i].d, Math.max(0.015, nxt - outNotes[i].s - 0.008));
    }
    nextByPitch.set(p, outNotes[i].s);
  }

  // Continuous Disklavier Half-Pedal + Flutter-Pedal Trough Reconstruction (calibrated to playback.ts:withSustain!)
  const gScoreRestBeforeQ = new Float64Array(gCount);
  const gPrevWrittenEndT = new Float64Array(gCount);
  let scoreSoundUntilQ = 0;
  let writtenSoundUntilT = 0;
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    gScoreRestBeforeQ[g] = g > 0 ? Math.max(0, gQ[g] - scoreSoundUntilQ) : 0;
    gPrevWrittenEndT[g] = writtenSoundUntilT;
    const localSpq = gRefSpq[g] * smoothStretch[g] * natScale;
    for (let i = s; i < e; i++) {
      scoreSoundUntilQ = Math.max(scoreSoundUntilQ, notes[i].quarter + notes[i].length);
      writtenSoundUntilT = Math.max(writtenSoundUntilT, outNotes[i].s + Math.max(0.025, notes[i].length * localSpq));
    }
  }

  const pedals: Pedal[] = [];
  let curPedal = 0;
  let lastRefreshT = -10;
  let lastEmitT = -1;
  const emitPedal = (time: number, value: number) => {
    const t = Math.max(lastEmitT + 0.002, Math.max(0, time));
    const v = clamp(Math.round(value), 0, 127);
    if (pedals.length && pedals[pedals.length - 1].value === v) return;
    pedals.push({ time: t, value: v, number: 64 });
    curPedal = v;
    lastEmitT = t;
  };

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const t = gTimeNat[g];
    let earliestStrike = t;
    let anySlurInterior = false;
    let allStaccato = true;
    let minPitch = 127;
    for (let i = s; i < e; i++) {
      earliestStrike = Math.min(earliestStrike, outNotes[i].s);
      if ((notes[i].slurBeam[0] || notes[i].slurBeam[1]) && !notes[i].slurBeam[2]) anySlurInterior = true;
      if (!notes[i].notation[3]) allStaccato = false;
      if (notes[i].p < minPitch) minPitch = notes[i].p;
    }

    const scoreRestQ = gScoreRestBeforeQ[g];
    const writtenGapSec = g > 0 ? Math.max(0, earliestStrike - gPrevWrittenEndT[g]) : 0;
    const isRestBefore = g > 0 && scoreRestQ > 0.35 && writtenGapSec > 0.32;

    const liftProb = gPedLift[g];
    const liftThreshold = anySlurInterior ? 0.45 : 0.42;
    const nextScoreRestQ = g + 1 < gCount ? gScoreRestBeforeQ[g + 1] : 99;
    const nextOnsetGapQ = g + 1 < gCount ? gQ[g + 1] - gQ[g] : 99;
    const nextDepth = g + 1 < gCount ? gPedDepth[g + 1] : 0;
    const isPedaledBassLeap = minPitch <= 52 && nextDepth >= 0.72 && nextOnsetGapQ <= 0.75;

    let effectiveDepth = gPedDepth[g];
    if (
      curPedal > 0 &&
      !isRestBefore &&
      ((!allStaccato && nextScoreRestQ <= 0.15) || isPedaledBassLeap) &&
      liftProb >= liftThreshold &&
      nextDepth >= 0.48 &&
      effectiveDepth < nextDepth
    ) {
      effectiveDepth = nextDepth;
    }

    // Continuous half-pedal mapping calibrated to `playback.ts:withSustain`:
    //   < 0.20 -> dry (0)
    //   0.20..0.45 -> delicate half-pedal (CC 78..102 -> hold 0.4s..2.0s)
    //   0.45..1.00 -> warm romantic to full concert sustain (CC 102..127 -> hold 2.0s..Inf)
    let targetCC = 0;
    if (effectiveDepth >= 0.45) {
      targetCC = Math.round(102 + ((effectiveDepth - 0.45) / 0.55) * 25);
    } else if (effectiveDepth >= 0.20) {
      targetCC = Math.round(78 + ((effectiveDepth - 0.20) / 0.25) * 24);
    }

    const heldTooLong = curPedal > 0 && t - lastRefreshT >= 3.8;

    if (isRestBefore && curPedal > 0) {
      emitPedal(Math.min(earliestStrike - 0.015, gPrevWrittenEndT[g] + 0.06), 0);
    }

    if (targetCC === 0) {
      if (curPedal > 0) emitPedal(earliestStrike - 0.006, 0);
    } else if (curPedal === 0) {
      emitPedal(earliestStrike + 0.016, targetCC);
      lastRefreshT = t;
    } else if (liftProb >= liftThreshold || heldTooLong) {
      const trough = gPedTrough[g];
      const harmClash = features[s * OPUSLIN_V3_FEATURE_DIM + 77];
      // Use Impressionist/Romantic flutter-pedal trough when predicted & not a harsh bass clash!
      const useFlutter = !heldTooLong && trough >= 0.09 && harmClash < 0.78 && targetCC >= 90;
      const liftT = earliestStrike + 0.006;
      if (useFlutter) {
        const troughCC = clamp(Math.round(28 + trough * 72), 36, Math.min(76, targetCC - 24));
        const catchT = liftT + 0.036;
        emitPedal(liftT, troughCC);
        emitPedal(catchT, targetCC);
      } else {
        const catchT = liftT + 0.014;
        emitPedal(liftT, 0);
        emitPedal(catchT, targetCC);
      }
      lastRefreshT = t;
    } else if (Math.abs(targetCC - curPedal) >= 12) {
      emitPedal(earliestStrike + 0.020, targetCC);
    }
  }

  const pieceEnd = outNotes.reduce((m, nt) => Math.max(m, nt.s + nt.d), 0);
  if (curPedal > 0) emitPedal(pieceEnd + 0.08, 0);

  return { notes: outNotes, pedals, tempo };
}

interface ScoreV3Cache {
  key: string;
  features: Float32Array;
  barFeatures: Float32Array;
  noteBarIdx: Int16Array;
  nBars: number;
  spans: Array<[number, number]>;
  windows: Array<[number, number]>;
  uncondBarMacro: Float32Array | null;
  uncondMu: Array<Float32Array | null>;
  uncondCtx: Array<Float32Array | null>;
  styledId: number;
  styledBarMacro: Float32Array | null;
  styledTempoBias: number;
  styledMu: Array<Float32Array | null>;
  styledCtx: Array<Float32Array | null>;
}

let cachedScoreV3: ScoreV3Cache | null = null;

function fingerprintScore(score: ModelScore): string {
  const notes = score.notes;
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  const mix = (v: number) => {
    const x = Math.round(v * 1000) | 0;
    h1 = Math.imul(h1 ^ x, 0x01000193);
    h2 = Math.imul(h2 ^ (x + 0x9e3779b9), 0x01000193);
  };
  mix(notes.length);
  for (let i = 0; i < score.composer.length; i++) mix(score.composer.charCodeAt(i));
  for (let i = 0; i < notes.length; i++) {
    const nt = notes[i];
    mix(nt.p);
    mix(nt.quarter);
    mix(nt.length);
    mix(nt.bpm);
    mix(nt.dynamic);
    mix(nt.voice);
    mix(nt.barStart ?? 0);
    mix(nt.notation.length * 17 + nt.slurBeam.length);
  }
  return `v3:${notes.length}:${h1 >>> 0}:${h2 >>> 0}`;
}

function getScoreCacheV3(score: ModelScore): ScoreV3Cache {
  const key = fingerprintScore(score);
  if (cachedScoreV3 && cachedScoreV3.key === key) return cachedScoreV3;
  const { features, barFeatures, noteBarIdx, nBars, spans } = extractOpuslinV3Features(score);
  const n = score.notes.length;
  const windows: Array<[number, number]> = [];
  if (n <= WINDOW_LEN) {
    windows.push([0, n]);
  } else {
    for (let start = 0; start < n; start += WINDOW_STRIDE) {
      const end = Math.min(n, start + WINDOW_LEN);
      windows.push([start, end]);
      if (end === n) break;
    }
  }
  cachedScoreV3 = {
    key,
    features,
    barFeatures,
    noteBarIdx,
    nBars,
    spans,
    windows,
    uncondBarMacro: null,
    uncondMu: new Array(windows.length).fill(null),
    uncondCtx: new Array(windows.length).fill(null),
    styledId: -1,
    styledBarMacro: null,
    styledTempoBias: 0,
    styledMu: new Array(windows.length).fill(null),
    styledCtx: new Array(windows.length).fill(null),
  };
  return cachedScoreV3;
}

function gatherWindowNoteMacro(
  barMacro: Float32Array,
  noteBarIdx: Int16Array,
  start: number,
  end: number,
  nBars: number,
): Float32Array {
  const L = end - start;
  const out = new Float32Array(L * OPUSLIN_V3_MACRO_COND_DIM);
  for (let i = 0; i < L; i++) {
    const b = clamp(noteBarIdx[start + i], 0, nBars - 1);
    const src = b * OPUSLIN_V3_MACRO_COND_DIM;
    const dst = i * OPUSLIN_V3_MACRO_COND_DIM;
    out.set(barMacro.subarray(src, src + OPUSLIN_V3_MACRO_COND_DIM), dst);
  }
  return out;
}

export async function opuslinPerformerV3(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  opts?: { styleId?: number; steps?: number; temp?: number; cfgScale?: number },
): Promise<Performance> {
  const styleId = clamp(Math.round(opts?.styleId ?? 0), 0, OPUSLIN_V3_NUM_STYLES - 1);
  const steps = opts?.steps ?? DEFAULT_STEPS;
  const temp = opts?.temp ?? DEFAULT_TEMP;
  const cfgScale = styleId > 0 ? clamp(opts?.cfgScale ?? DEFAULT_CFG_SCALE, 1.0, 1.65) : 1.0;
  const useCfg = styleId > 0 && cfgScale > 1.01;

  const n = score.notes.length;
  const cache = getScoreCacheV3(score);
  const { features, barFeatures, noteBarIdx, nBars, spans, windows } = cache;

  if (styleId > 0 && cache.styledId !== styleId) {
    cache.styledId = styleId;
    cache.styledBarMacro = null;
    cache.styledTempoBias = 0;
    cache.styledMu.fill(null);
    cache.styledCtx.fill(null);
  }

  const noise = new Float32Array(n * OPUSLIN_V3_TARGET_DIM);
  for (let i = 0; i < noise.length; i++) noise[i] = normal() * temp;

  const accum = new Float32Array(n * OPUSLIN_V3_TARGET_DIM);
  const weightSum = new Float32Array(n);
  const ts4 = buildTimeGrid(TEACHER_STEPS, STEP_FACTOR);
  const ts = steps === 2 ? [ts4[0], ts4[2], ts4[4]] : buildTimeGrid(steps, STEP_FACTOR);

  const totalWork = 1 + windows.length * (steps + 1);
  let doneWork = 0;

  const styleTensor = ints([styleId], [1]);
  const zeroTensor = useCfg ? ints([0], [1]) : null;
  const cfgTensor = float([cfgScale], [1]);

  let activeBarMacro: Float32Array;
  let globalTempoBias = 0.0;

  try {
    // 0. Run Whole-Piece Bar-Macro Encoder ONCE per piece (~3 ms, cached across style/seed reruns!)
    let barFeatTensor: ReturnType<typeof float> | null = null;
    const getBarFeatTensor = () => {
      if (!barFeatTensor) barFeatTensor = float(barFeatures, [1, nBars, OPUSLIN_V3_BAR_FEATURE_DIM]);
      return barFeatTensor;
    };

    if (styleId === 0) {
      if (!cache.uncondBarMacro) {
        const mOut = await run('macro', { bar_features: getBarFeatTensor(), style_id: styleTensor });
        cache.uncondBarMacro = values(mOut.bar_macro).slice();
        mOut.bar_macro.dispose();
        mOut.global_tempo_bias.dispose();
      }
      activeBarMacro = cache.uncondBarMacro!;
      globalTempoBias = 0.0;
    } else {
      const needStyledMacro = !cache.styledBarMacro;
      const needUncondMacro = useCfg && !cache.uncondBarMacro;
      if (needStyledMacro && needUncondMacro) {
        // Batch [styled, uncond] as B=2 so macro weights are loaded ONCE!
        const bf2 = new Float32Array(nBars * OPUSLIN_V3_BAR_FEATURE_DIM * 2);
        bf2.set(barFeatures.subarray(0, nBars * OPUSLIN_V3_BAR_FEATURE_DIM), 0);
        bf2.set(barFeatures.subarray(0, nBars * OPUSLIN_V3_BAR_FEATURE_DIM), nBars * OPUSLIN_V3_BAR_FEATURE_DIM);
        const bf2T = float(bf2, [2, nBars, OPUSLIN_V3_BAR_FEATURE_DIM]);
        const s2T = ints([styleId, 0], [2]);
        const mOut2 = await run('macro', { bar_features: bf2T, style_id: s2T });
        bf2T.dispose();
        s2T.dispose();
        const bmAll = values(mOut2.bar_macro);
        const tbAll = values(mOut2.global_tempo_bias);
        const halfBm = nBars * OPUSLIN_V3_MACRO_COND_DIM;
        cache.styledBarMacro = bmAll.subarray(0, halfBm).slice();
        cache.uncondBarMacro = bmAll.subarray(halfBm, halfBm * 2).slice();
        cache.styledTempoBias = tbAll[0] ?? 0.0;
        mOut2.bar_macro.dispose();
        mOut2.global_tempo_bias.dispose();
      } else {
        if (needStyledMacro) {
          const mOut = await run('macro', { bar_features: getBarFeatTensor(), style_id: styleTensor });
          cache.styledBarMacro = values(mOut.bar_macro).slice();
          cache.styledTempoBias = values(mOut.global_tempo_bias)[0] ?? 0.0;
          mOut.bar_macro.dispose();
          mOut.global_tempo_bias.dispose();
        }
        if (needUncondMacro && zeroTensor) {
          const mOutU = await run('macro', { bar_features: getBarFeatTensor(), style_id: zeroTensor });
          cache.uncondBarMacro = values(mOutU.bar_macro).slice();
          mOutU.bar_macro.dispose();
          mOutU.global_tempo_bias.dispose();
        }
      }
      activeBarMacro = cache.styledBarMacro!;
      globalTempoBias = cache.styledTempoBias;
    }
    if (barFeatTensor) (barFeatTensor as ReturnType<typeof float>).dispose();
    doneWork++;
    progress(doneWork, totalWork);

    // 1. Hierarchical Note-Level Windows
    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      let featTensor: ReturnType<typeof float> | null = null;
      const getFeatTensor = () => {
        if (!featTensor) {
          const winFeat = features.subarray(start * OPUSLIN_V3_FEATURE_DIM, end * OPUSLIN_V3_FEATURE_DIM);
          featTensor = float(winFeat, [1, L, OPUSLIN_V3_FEATURE_DIM]);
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
          const nmArr = gatherWindowNoteMacro(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmTensor = float(nmArr, [1, L, OPUSLIN_V3_MACRO_COND_DIM]);
          const encOut = await run('encoder', {
            features: getFeatTensor(),
            note_macro: nmTensor,
            style_id: styleTensor,
          });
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
          // Batch [styled, uncond] as B=2 so all 8M encoder weights are read ONCE!
          const winFeat = features.subarray(start * OPUSLIN_V3_FEATURE_DIM, end * OPUSLIN_V3_FEATURE_DIM);
          const f2 = new Float32Array(winFeat.length * 2);
          f2.set(winFeat, 0);
          f2.set(winFeat, winFeat.length);
          const nmS = gatherWindowNoteMacro(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmU = gatherWindowNoteMacro(cache.uncondBarMacro!, noteBarIdx, start, end, nBars);
          const nm2 = new Float32Array(nmS.length * 2);
          nm2.set(nmS, 0);
          nm2.set(nmU, nmS.length);
          const f2T = float(f2, [2, L, OPUSLIN_V3_FEATURE_DIM]);
          const nm2T = float(nm2, [2, L, OPUSLIN_V3_MACRO_COND_DIM]);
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
          const nmArr = gatherWindowNoteMacro(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmTensor = float(nmArr, [1, L, OPUSLIN_V3_MACRO_COND_DIM]);
          const encOut = await run('encoder', {
            features: getFeatTensor(),
            note_macro: nmTensor,
            style_id: styleTensor,
          });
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
          const nmU = gatherWindowNoteMacro(cache.uncondBarMacro!, noteBarIdx, start, end, nBars);
          const nmUTensor = float(nmU, [1, L, OPUSLIN_V3_MACRO_COND_DIM]);
          const encU = await run('encoder', {
            features: getFeatTensor(),
            note_macro: nmUTensor,
            style_id: zeroTensor,
          });
          nmUTensor.dispose();
          cache.uncondCtx[wIdx] = values(encU.score_ctx).slice();
          muU = values(encU.mu).slice();
          cache.uncondMu[wIdx] = muU;
          encU.score_ctx.dispose();
          encU.mu.dispose();
        }
        muFinal = new Float32Array(muCond.length);
        for (let i = 0; i < L; i++) {
          const off = i * OPUSLIN_V3_TARGET_DIM;
          for (let c = 0; c < 5; c++) muFinal[off + c] = muU[off + c] + cfgScale * (muCond[off + c] - muU[off + c]);
          for (let c = 5; c < 7; c++) muFinal[off + c] = clamp(muU[off + c] + cfgScale * (muCond[off + c] - muU[off + c]), 0, 1);
          muFinal[off + 7] = clamp(muU[off + 7] + cfgScale * (muCond[off + 7] - muU[off + 7]), 0, 0.85);
        }
      }
      if (featTensor) (featTensor as ReturnType<typeof float>).dispose();
      doneWork++;
      progress(doneWork, totalWork);

      // 2. Run 2-Step CFG-Distilled Flow Head (single branch!)
      const dModel = ctxArr.length / L;
      const ctxTensor = float(ctxArr, [1, L, dModel]);
      const xt = noise.slice(start * OPUSLIN_V3_TARGET_DIM, end * OPUSLIN_V3_TARGET_DIM);
      try {
        for (let s = 0; s < steps; s++) {
          const t0 = ts[s];
          const dt = ts[s + 1] - t0;
          const xtTensor = float(xt, [1, L, OPUSLIN_V3_TARGET_DIM]);
          const tTensor = float([t0], [1]);
          const flowOut = await run('flow', {
            x_t: xtTensor,
            t: tTensor,
            score_ctx: ctxTensor,
            style_id: styleTensor,
            cfg_scale: cfgTensor,
          });
          const v = values(flowOut.v);
          for (let j = 0; j < xt.length; j++) xt[j] += v[j] * dt;
          flowOut.v.dispose();
          xtTensor.dispose();
          tTensor.dispose();
          doneWork++;
          progress(doneWork, totalWork);
        }
      } finally {
        ctxTensor.dispose();
      }

      // 3. Reconstruct & Hann-blend overlapping margins across all 8 channels
      const hasLeft = wIdx > 0;
      const hasRight = wIdx + 1 < windows.length;
      const overlap = WINDOW_LEN - WINDOW_STRIDE;

      for (let i = 0; i < L; i++) {
        let w = 1.0;
        if (hasLeft && i < overlap) {
          w = 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / overlap);
        } else if (hasRight && i >= L - overlap) {
          const dist = L - i - 0.5;
          w = 0.5 - 0.5 * Math.cos((Math.PI * dist) / overlap);
        }
        const gIdx = start + i;
        weightSum[gIdx] += w;
        const dstOff = gIdx * OPUSLIN_V3_TARGET_DIM;
        const srcOff = i * OPUSLIN_V3_TARGET_DIM;
        for (let c = 0; c < OPUSLIN_V3_TARGET_DIM; c++) {
          let val = muFinal[srcOff + c] + xt[srcOff + c] / RESIDUAL_SCALE_V3[c];
          if (c === 0) val = clamp(val, -1.95, 1.95);
          else if (c === 1) val = clamp(val, -1.45, 1.45);
          else if (c === 2) val = clamp(val, -4.0, 4.0);
          else if (c === 3) val = clamp(val, -5.0, 5.0);
          else if (c === 4) val = clamp(val, -2.2, 1.4);
          else if (c === 5 || c === 6) {
            const priorVal = clamp(muFinal[srcOff + c], 0, 1);
            const flowVal = clamp(val, 0, 1);
            val = 0.65 * priorVal + 0.35 * flowVal;
          } else {
            const priorVal = clamp(muFinal[srcOff + c], 0, 0.85);
            const flowVal = clamp(val, 0, 0.85);
            val = 0.70 * priorVal + 0.30 * flowVal;
          }
          accum[dstOff + c] += w * val;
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
    const off = i * OPUSLIN_V3_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V3_TARGET_DIM; c++) accum[off + c] *= inv;
  }

  return decodeOpuslinV3Performance(score, accum, spans, features, globalTempoBias);
}
