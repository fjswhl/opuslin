import {
  extractOpuslinV2Features,
  OPUSLIN_V2_FEATURE_DIM,
  OPUSLIN_V2_NUM_STYLES,
} from './opuslinPerformerV2';
import type { InputNote, ModelScore } from './types';

export const OPUSLIN_V3_FEATURE_DIM = 78;
export const OPUSLIN_V3_BAR_FEATURE_DIM = 36;
export const OPUSLIN_V3_MAX_BARS = 1024;
export const OPUSLIN_V3_NUM_STYLES = OPUSLIN_V2_NUM_STYLES;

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
