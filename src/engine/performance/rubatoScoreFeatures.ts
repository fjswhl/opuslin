/**
 * Shared layered score feature extractors (OpuslinRubato v2 through v6) and dimension constants.
 *
 * Kept strictly runtime-neutral (depends only on `./types`) so active production modules
 * (`opuslinPerformerV7.ts`, `tempoCalibrator.ts`) and legacy WebGPU fallback engines can share
 * exact 1:1 TypeScript mirrors of `features_v2.py` through `features_v6.py` without pulling in
 * superseded performer inference code or creating circular imports.
 */

import type { InputNote, ModelScore } from './types';

// ── Shared Dimension & Configuration Constants ──────────────────────────────────────────────

const OPUSLIN_V2_FEATURE_DIM = 76;

const OPUSLIN_V3_FEATURE_DIM = 78;
const OPUSLIN_V3_BAR_FEATURE_DIM = 36;
const OPUSLIN_V3_MAX_BARS = 1024;

export const OPUSLIN_V4_FEATURE_DIM = 80;
export const OPUSLIN_V4_BAR_FEATURE_DIM = OPUSLIN_V3_BAR_FEATURE_DIM; // 36
export const OPUSLIN_V4_MAX_BARS = OPUSLIN_V3_MAX_BARS; // 1024
export const OPUSLIN_V4_WINDOW_LEN = 1024;
export const OPUSLIN_V4_NUM_STYLES = 16;

export const OPUSLIN_V5_FEATURE_DIM = 96;
export const OPUSLIN_V5_BAR_FEATURE_DIM = 48;

export const OPUSLIN_V6_FEATURE_DIM = 112;
export const OPUSLIN_V6_BAR_FEATURE_DIM = 64;
export const OPUSLIN_V6_TARGET_DIM = 12;
const OPUSLIN_V6_MAX_PHRASES = 1024;
export const OPUSLIN_V6_MAX_WIN_PHRASES = 64;
export const OPUSLIN_V6_FIRST_WINDOW_LEN = 512; // Fast-start progressive Window 0 for long pieces
export const OPUSLIN_V6_WINDOW_LEN = OPUSLIN_V4_WINDOW_LEN; // 1024
export const OPUSLIN_V6_WINDOW_STRIDE = 768; // 256-note (~16-30 bar) smooth cosine overlap
export const OPUSLIN_V6_OVERLAP = OPUSLIN_V6_WINDOW_LEN - OPUSLIN_V6_WINDOW_STRIDE; // 256

// ── Internal Utilities ──────────────────────────────────────────────────────────────────────

const BAROQUE_COMPOSERS = [
  'bach',
  'handel',
  'scarlatti',
  'couperin',
  'rameau',
  'pachelbel',
  'vivaldi',
  'purcell',
  'telemann',
  'buxtehude',
  'frescobaldi',
  'byrd',
  'zipoli',
  'soler',
];
const CLASSICAL_COMPOSERS = [
  'mozart',
  'haydn',
  'beethoven',
  'clementi',
  'kuhlau',
  'dussek',
  'czerny',
  'diabelli',
  'hummel',
  'reicha',
  'boccherini',
  'carl philipp emanuel bach',
  'c.p.e.',
  'johann christian bach',
];
const ROMANTIC_COMPOSERS = [
  'chopin',
  'schumann',
  'schubert',
  'liszt',
  'brahms',
  'mendelssohn',
  'tchaikovsky',
  'rachmaninoff',
  'rachmaninov',
  'grieg',
  'dvorak',
  'dvořák',
  'burgmuller',
  'burgmüller',
  'heller',
  'mussorgsky',
  'balakirev',
  'glinka',
  'borodin',
  'field',
  'albeniz',
  'albéniz',
  'granados',
  'gottschalk',
  'macdowell',
  'henselt',
  'alkan',
  'saint-saens',
  'saint-saëns',
  'faure',
  'fauré',
  'franck',
  'elgar',
  'sibelius',
  'ellmenreich',
  'lemoine',
  'moszkowski',
  'paderewski',
  'rubinstein',
  'arensk',
  'lyadov',
  'liadov',
  'medtner',
  'glazunov',
];
const IMPRESSIONIST_COMPOSERS = [
  'debussy',
  'ravel',
  'satie',
  'scriabin',
  'skryabin',
  'mompo',
  'mompou',
  'respighi',
  'boulanger',
  'chabrier',
  "d'indy",
  'dukas',
  'messiaen',
];
const MODERN_COMPOSERS = [
  'joplin',
  'bartok',
  'bartók',
  'prokofiev',
  'shostakovich',
  'stravinsky',
  'gershwin',
  'kapustin',
  'khachaturian',
  'kabalevsky',
  'poulenc',
  'milhaud',
  'price',
  'roncal',
  'turina',
  'villa-lobos',
  'ginastera',
  'piazzolla',
];

function inferEra(composer: string): number {
  if (!composer) return -1;
  const low = composer.toLowerCase().replaceAll('_', ' ');
  if (low.includes('carl philipp') || low.includes('c.p.e.') || low.includes('johann christian'))
    return 1;
  if (BAROQUE_COMPOSERS.some((k) => low.includes(k))) return 0;
  if (CLASSICAL_COMPOSERS.some((k) => low.includes(k))) return 1;
  if (IMPRESSIONIST_COMPOSERS.some((k) => low.includes(k))) return 3;
  if (MODERN_COMPOSERS.some((k) => low.includes(k))) return 4;
  if (ROMANTIC_COMPOSERS.some((k) => low.includes(k))) return 2;
  return -1;
}

function popcount12(mask: number): number {
  let c = 0;
  let m = mask;
  while (m) {
    m &= m - 1;
    c++;
  }
  return c;
}

function medianOf(arr: Float32Array | number[]): number {
  const n = arr.length;
  if (!n) return 0;
  const s = Array.from(arr).sort((a, b) => a - b);
  const mid = n >> 1;
  return n % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function groupOnsets(
  notes: InputNote[],
  tol = 1e-3,
): { gid: Int32Array; spans: Array<[number, number]> } {
  const n = notes.length;
  const gid = new Int32Array(n);
  const spans: Array<[number, number]> = [];
  if (!n) return { gid, spans };
  let start = 0;
  let id = 0;
  for (let i = 1; i < n; i++) {
    if (notes[i].quarter - notes[start].quarter > tol) {
      spans.push([start, i]);
      for (let k = start; k < i; k++) gid[k] = id;
      id++;
      start = i;
    }
  }
  spans.push([start, n]);
  for (let k = start; k < n; k++) gid[k] = id;
  return { gid, spans };
}

// ── V2 Features (76-dim note) ───────────────────────────────────────────────────────────────

/**
 * Exact 1:1 TypeScript mirror of `scripts/performance-models/train/features_v2.py:extract_score_features_v2`.
 */
function extractOpuslinV2Features(score: ModelScore): {
  features: Float32Array;
  gid: Int32Array;
  spans: Array<[number, number]>;
} {
  const notes = score.notes;
  const n = notes.length;
  const x = new Float32Array(n * OPUSLIN_V2_FEATURE_DIM);
  const { gid, spans } = groupOnsets(notes);
  if (!n) return { features: x, gid, spans };

  const gCount = spans.length;
  let totalQ = 1.0;
  for (let i = 0; i < n; i++) {
    const end = notes[i].quarter + Math.max(0.01, notes[i].length);
    if (end > totalQ) totalQ = end;
  }

  const gQ = new Float32Array(gCount);
  const gMaxP = new Float32Array(gCount);
  const gMinP = new Float32Array(gCount);
  const gMeanP = new Float32Array(gCount);
  const gSize = new Float32Array(gCount);
  const gPcMask = new Int32Array(gCount);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const sz = e - s;
    gQ[g] = notes[s].quarter;
    gSize[g] = sz;
    let hi = -Infinity;
    let lo = Infinity;
    let sum = 0;
    let mask = 0;
    for (let i = s; i < e; i++) {
      const p = notes[i].p;
      if (p > hi) hi = p;
      if (p < lo) lo = p;
      sum += p;
      mask |= 1 << (p % 12);
    }
    gMaxP[g] = hi;
    gMinP[g] = lo;
    gMeanP[g] = sum / sz;
    gPcMask[g] = mask;
  }

  const ioiPrevG = new Float32Array(gCount);
  const ioiNextG = new Float32Array(gCount);
  if (gCount > 1) {
    for (let g = 0; g < gCount - 1; g++) {
      const diff = Math.max(0, gQ[g + 1] - gQ[g]);
      ioiPrevG[g + 1] = diff;
      ioiNextG[g] = diff;
    }
    ioiPrevG[0] = ioiNextG[0];
    ioiNextG[gCount - 1] = ioiPrevG[gCount - 1];
  }

  // Repeated pitch soon (within 1.0q)
  const repSoon = new Float32Array(n);
  const nextQByPitch = new Map<number, number>();
  for (let i = n - 1; i >= 0; i--) {
    const p = notes[i].p;
    const q = notes[i].quarter;
    const nq = nextQByPitch.get(p);
    if (nq !== undefined && nq - q > 0 && nq - q <= 1.0) repSoon[i] = 1.0;
    nextQByPitch.set(p, q);
  }

  // Detect whether score carries genuine expression marks
  let anyMarkSignal = false;
  let velMin = 127;
  let velMax = 0;
  for (let i = 0; i < n; i++) {
    const nt = notes[i];
    if (nt.v < velMin) velMin = nt.v;
    if (nt.v > velMax) velMax = nt.v;
    if (
      Math.abs(nt.dynamic) > 0.05 ||
      nt.dynamicShape?.some((v) => Math.abs(v) > 0) ||
      nt.tempoWords?.some((v) => Math.abs(v) > 0) ||
      nt.rubatoExpr ||
      nt.slurBeam.some((v) => v > 0) ||
      nt.notation.some((v) => v > 0) ||
      (nt.ornamentKind ?? 0) > 0 ||
      nt.arpeggio ||
      nt.fermataRest ||
      nt.graceOrder
    ) {
      anyMarkSignal = true;
    }
  }
  const hasMarks = anyMarkSignal || velMax - velMin > 6;
  const era = inferEra(score.composer);

  // Precompute per-note barPhase for universal structural phrase segmentation
  const barPhaseArr = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const nt = notes[i];
    const num = Math.max(1, nt.numerator || 4);
    const den = Math.max(1, nt.denominator || 4);
    const barLen = Math.max(0.5, (num * 4) / den);
    const beatInBar = Math.max(0, nt.quarter - nt.barStart);
    barPhaseArr[i] = (beatInBar / barLen) % 1.0;
  }

  // Universal structural phrase progress (col 73) — mirrored 1:1 from features_v2.py
  const structProg = new Float32Array(n);
  let soundUntilQ = 0;
  const structSegs: Array<[number, number]> = [];
  let segStart = 0;
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const qg = gQ[g];
    if (g > segStart) {
      const restQ = Math.max(0, qg - soundUntilQ);
      const segSpan = qg - gQ[segStart];
      const isDownbeat = barPhaseArr[s] < 0.02;
      if (restQ >= 0.5 || (segSpan >= 15.9 && isDownbeat)) {
        structSegs.push([segStart, g - 1]);
        segStart = g;
      }
    }
    for (let i = s; i < e; i++) {
      const endQi = notes[i].quarter + Math.max(0.01, notes[i].length);
      if (endQi > soundUntilQ) soundUntilQ = endQi;
    }
  }
  structSegs.push([segStart, gCount - 1]);
  for (const [a, b] of structSegs) {
    const spanQ = Math.max(0.25, gQ[b] - gQ[a]);
    for (let g = a; g <= b; g++) {
      const pVal = a === b ? 0.5 : clamp((gQ[g] - gQ[a]) / spanQ, 0, 1);
      const [s, e] = spans[g];
      for (let i = s; i < e; i++) structProg[i] = pVal;
    }
  }

  // Deterministic slur phrase coordinates (cols 69..71) — mirrored 1:1 from features_v2.py
  const slurProg = new Float32Array(n);
  const slurArch = new Float32Array(n);
  const slurLenLog = new Float32Array(n);
  if (hasMarks) {
    const gSS = new Uint8Array(gCount);
    const gSI = new Uint8Array(gCount);
    const gSE = new Uint8Array(gCount);
    for (let g = 0; g < gCount; g++) {
      const [s, e] = spans[g];
      for (let i = s; i < e; i++) {
        if (notes[i].slurBeam[0]) gSS[g] = 1;
        if (notes[i].slurBeam[1]) gSI[g] = 1;
        if (notes[i].slurBeam[2]) gSE[g] = 1;
      }
    }
    const segs: Array<[number, number]> = [];
    let ss = -1;
    for (let g = 0; g < gCount; g++) {
      if (ss >= 0 && g > ss && gQ[g] - gQ[g - 1] >= 4.0) {
        segs.push([ss, g - 1]);
        ss = -1;
      }
      if (gSS[g]) {
        if (ss >= 0) segs.push([ss, gSE[g] ? g : g - 1]);
        ss = g;
        if (gSE[g] && !gSI[g]) {
          segs.push([ss, g]);
          ss = -1;
        }
      } else if (gSE[g]) {
        if (ss >= 0) {
          segs.push([ss, g]);
          ss = -1;
        } else {
          segs.push([g, g]);
        }
      } else if (gSI[g]) {
        if (ss < 0) ss = g;
      } else if (ss >= 0) {
        segs.push([ss, g - 1]);
        ss = -1;
      }
    }
    if (ss >= 0) segs.push([ss, gCount - 1]);

    for (const [a, b] of segs) {
      if (b < a) continue;
      const spanQ = Math.max(0.25, gQ[b] - gQ[a]);
      const ll = Math.log1p(Math.min(32, spanQ)) / 3.5;
      for (let g = a; g <= b; g++) {
        const pv = a === b ? 0.5 : clamp((gQ[g] - gQ[a]) / spanQ, 0, 1);
        const av = Math.sin(Math.PI * pv);
        const [s, e] = spans[g];
        for (let i = s; i < e; i++) {
          slurProg[i] = pv;
          slurArch[i] = av;
          slurLenLog[i] = ll;
        }
      }
    }
  }

  // Sliding windows for skyline, melodic arch, density, harmonic change
  let lSky = 0;
  let rSky = 0;
  let lArch = 0;
  let rArch = 0;
  let lDen = 0;
  let rDen = 0;
  let lPre = 0;
  let rPre = 0;
  let lNxt = 0;
  let rNxt = 0;

  const noteDursV2 = new Float64Array(n);
  for (let i = 0; i < n; i++) noteDursV2[i] = Math.max(0.01, notes[i].length);
  let durScratchV2 = new Float64Array(64);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const sz = e - s;
    const qg = gQ[g];

    while (lSky < gCount && gQ[lSky] < qg - 0.75) lSky++;
    while (rSky < gCount && gQ[rSky] <= qg + 0.75) rSky++;
    let winHi = gMaxP[g];
    let winLo = gMinP[g];
    for (let k = lSky; k < rSky; k++) {
      if (gMaxP[k] > winHi) winHi = gMaxP[k];
      if (gMinP[k] < winLo) winLo = gMinP[k];
    }

    while (lArch < gCount && gQ[lArch] < qg - 8.0) lArch++;
    while (rArch < gCount && gQ[rArch] <= qg + 8.0) rArch++;
    let archHi = gMaxP[g];
    let archLo = gMinP[g];
    for (let k = lArch; k < rArch; k++) {
      if (gMaxP[k] > archHi) archHi = gMaxP[k];
      if (gMinP[k] < archLo) archLo = gMinP[k];
    }
    const archMid = 0.5 * (archHi + archLo);
    const archHalf = Math.max(3.0, 0.5 * (archHi - archLo));
    const melArchVal = clamp((gMaxP[g] - archMid) / archHalf, -1, 1);

    while (lDen < gCount && gQ[lDen] < qg - 2.0) lDen++;
    while (rDen < gCount && gQ[rDen] <= qg + 2.0) rDen++;
    let noteCnt4q = 0;
    for (let k = lDen; k < rDen; k++) noteCnt4q += gSize[k];
    const density = Math.log1p(noteCnt4q / 4.0) / 3.0;
    const durStart = spans[lDen][0];
    const durEnd = spans[rDen - 1][1];
    const durLen = durEnd - durStart;
    let medDur = 0;
    if (durLen === 1) {
      medDur = noteDursV2[durStart];
    } else if (durLen === 2) {
      medDur = 0.5 * (noteDursV2[durStart] + noteDursV2[durStart + 1]);
    } else if (durLen > 2) {
      if (durLen > durScratchV2.length) {
        let cap = durScratchV2.length;
        while (cap < durLen) cap <<= 1;
        durScratchV2 = new Float64Array(cap);
      }
      durScratchV2.set(noteDursV2.subarray(durStart, durEnd), 0);
      const slice = durScratchV2.subarray(0, durLen);
      slice.sort();
      const mid = durLen >> 1;
      medDur = durLen % 2 ? slice[mid] : 0.5 * (slice[mid - 1] + slice[mid]);
    }

    const melPrevG = g > 0 ? gMaxP[g] - gMaxP[g - 1] : 0;
    const melNextG = g + 1 < gCount ? gMaxP[g + 1] - gMaxP[g] : 0;

    while (lPre < gCount && gQ[lPre] < qg - 2.0) lPre++;
    while (rPre < gCount && gQ[rPre] < qg - 1e-4) rPre++;
    while (lNxt < gCount && gQ[lNxt] < qg - 1e-4) lNxt++;
    while (rNxt < gCount && gQ[rNxt] < qg + 2.0) rNxt++;

    let preMask = 0;
    let preLo = 127;
    for (let k = lPre; k < rPre; k++) {
      preMask |= gPcMask[k];
      if (gMinP[k] < preLo) preLo = gMinP[k];
    }
    let nxtMask = 0;
    let nxtLo = 127;
    for (let k = lNxt; k < rNxt; k++) {
      nxtMask |= gPcMask[k];
      if (gMinP[k] < nxtLo) nxtLo = gMinP[k];
    }
    const union = popcount12(preMask | nxtMask);
    const inter = popcount12(preMask & nxtMask);
    const harmChange = preMask > 0 && union > 0 ? 1.0 - inter / union : 0.0;
    const bassChg =
      gMinP[g] <= 55 && gMinP[g] === nxtLo && preLo < 127 && Math.abs(nxtLo - preLo) >= 1.0
        ? 1.0
        : 0.0;

    // Propagate arpeggio mark (and direction: +1 up, -1 down) across simultaneous chord notes
    let chordArp = 0;
    if (hasMarks && sz >= 2) {
      for (let i = s; i < e; i++) {
        const n5 = notes[i].notation[5] ?? 0;
        if (n5 !== 0) {
          chordArp = n5 < 0 ? -1 : 1;
          break;
        }
        if (notes[i].arpeggio) {
          chordArp = 1;
          break;
        }
      }
    }

    const gSpan = gMaxP[g] - gMinP[g];
    const szLog = Math.log1p(sz) / 2.5;

    for (let k = 0; k < sz; k++) {
      const i = s + k;
      const nt = notes[i];
      const off = i * OPUSLIN_V2_FEATURE_DIM;
      const p = nt.p;
      const dur = Math.max(0.01, nt.length);
      const bpm = clamp(nt.bpm || 100, 30, 260);
      const num = Math.max(1, nt.numerator || 4);
      const den = Math.max(1, nt.denominator || 4);
      const barLen = Math.max(0.5, (num * 4) / den);
      const beatInBar = Math.max(0, nt.quarter - nt.barStart);
      const barPhase = (beatInBar / barLen) % 1.0;
      const beatPhase = beatInBar % 1.0;
      const isCompound = (num === 6 || num === 9 || num === 12) && den === 8;

      let metricStrength = 0;
      if (beatInBar < 0.05) metricStrength = 1.0;
      else if (Math.abs(barPhase - 0.5) < 0.04) metricStrength = 0.65;
      else if (isCompound && (beatInBar + 0.03) % 1.5 < 0.06) metricStrength = 0.55;
      else if (!isCompound && (beatInBar + 0.03) % 1.0 < 0.06) metricStrength = 0.4;

      // 0..15: Pitch & Register
      x[off + 0] = (p - 60) / 24;
      x[off + 1] = (Math.floor(p / 12) - 5) / 3;
      x[off + 2 + (p % 12)] = 1;
      x[off + 14] = Math.max(0, (p - 72) / 24);
      x[off + 15] = Math.max(0, (52 - p) / 24);

      // 16..29: Rhythm & Meter
      x[off + 16] = Math.log2(dur + 0.05) / 2.5;
      x[off + 17] = Math.log1p(Math.min(16, ioiPrevG[g])) / 2.8;
      x[off + 18] = Math.log1p(Math.min(16, ioiNextG[g])) / 2.8;
      x[off + 19] = Math.sin(2 * Math.PI * barPhase);
      x[off + 20] = Math.cos(2 * Math.PI * barPhase);
      x[off + 21] = Math.sin(2 * Math.PI * beatPhase);
      x[off + 22] = Math.cos(2 * Math.PI * beatPhase);
      x[off + 23] = metricStrength;
      x[off + 24] = barPhase < 0.02 ? 1 : 0;
      x[off + 25] = clamp((barLen - 4) / 4, -1, 1);
      x[off + 26] = isCompound ? 1 : 0;
      x[off + 27] = clamp(nt.quarter / totalQ, 0, 1);
      x[off + 28] = Math.log2(bpm / 100);
      x[off + 29] = clamp(Math.log2((dur + 0.02) / (ioiNextG[g] + 0.02)) / 3, -1, 1);

      // 30..43: Chord, Voicing, Texture & Harmony
      x[off + 30] = szLog;
      x[off + 31] = p === gMaxP[g] ? 1 : 0;
      x[off + 32] = p === gMinP[g] ? 1 : 0;
      x[off + 33] = clamp((p - gMeanP[g]) / 12, -2, 2);
      x[off + 34] = clamp(gSpan / 24, 0, 2);
      x[off + 35] = p >= winHi - 0.5 ? 1 : Math.exp(-Math.max(0, winHi - p) / 4);
      x[off + 36] = p <= winLo + 0.5 && p <= 60 ? 1 : 0;
      x[off + 37] = clamp(melPrevG / 12, -2, 2);
      x[off + 38] = clamp(melNextG / 12, -2, 2);
      x[off + 39] = density;
      x[off + 40] = repSoon[i];
      x[off + 41] = clamp(Math.log2((dur + 0.05) / (medDur + 0.05)) / 3, -1, 1);
      x[off + 42] = harmChange;
      x[off + 43] = bassChg;

      // 44..62 & 68..72: Score Expression Marks
      if (hasMarks) {
        const dynShape = nt.dynamicShape ?? [];
        const tw = nt.tempoWords ?? [];
        const sb = nt.slurBeam ?? [];
        const not = nt.notation ?? [];
        x[off + 44] = 1;
        x[off + 45] = clamp(nt.dynamic ?? 0, -1, 1);
        x[off + 46] = clamp(dynShape[0] ?? 0, -1, 1);
        x[off + 47] = clamp(dynShape[1] ?? 0, 0, 1);
        x[off + 48] = clamp(tw[0] ?? 0, -1, 1);
        x[off + 49] = clamp(tw[1] ?? 0, -1, 1);
        x[off + 50] = clamp(tw[2] ?? 0, -1, 1);
        x[off + 51] = clamp(tw[3] ?? 0, -1, 1);
        x[off + 52] = sb[0] ? 1 : 0;
        x[off + 53] = sb[1] ? 1 : 0;
        x[off + 54] = sb[2] ? 1 : 0;
        x[off + 55] = not[3] ? 1 : 0;
        x[off + 56] = not[1] ? 1 : 0;
        x[off + 57] = not[2] || not[6] ? 1 : 0;
        x[off + 58] = not[4] || nt.fermataRest ? 1 : 0;
        x[off + 59] =
          not[0] || ((nt.ornamentKind ?? 0) >= 1 && (nt.ornamentKind ?? 0) <= 5) ? 1 : 0; // pure ornament (trill/turn/mordent)
        x[off + 60] = nt.graceOrder || nt.afterGrace ? 1 : 0;
        x[off + 61] = Math.log1p(Math.min(16, Math.max(0, nt.followingRest ?? 0))) / 2.8;
        x[off + 62] =
          Math.log1p(Math.min(64, Math.max(0, nt.quarter - (nt.dynamicStart ?? nt.quarter)))) / 4.2;
        x[off + 68] = chordArp;
        x[off + 69] = slurProg[i];
        x[off + 70] = slurArch[i];
        x[off + 71] = slurLenLog[i];
        x[off + 72] = nt.rubatoExpr ? 1 : 0;
      }

      // 63..67: Era one-hot
      if (era >= 0 && era < 5) x[off + 63 + era] = 1;

      // 73..75: Universal MIDI-computable structure
      x[off + 73] = structProg[i];
      x[off + 74] = sz === 1 ? 0.5 : k / (sz - 1);
      x[off + 75] = melArchVal;
    }
  }

  return { features: x, gid, spans };
}

// ── V3 Features (78-dim note + 36-dim bar) ──────────────────────────────────────────────────

/**
 * Exact 1:1 TypeScript mirror of `features_v3.py:infer_hand_assignment`.
 */
function inferHandAssignment(notes: InputNote[], spans: Array<[number, number]>): Float32Array {
  const n = notes.length;
  const hand = new Float32Array(n);
  let runningSplit = 60.0;

  for (const [s, e] of spans) {
    const cnt = e - s;
    if (cnt === 1) {
      hand[s] = notes[s].p >= runningSplit ? 1.0 : -1.0;
      continue;
    }
    const order = Array.from({ length: cnt }, (_, k) => s + k).sort(
      (a, b) => notes[a].p - notes[b].p,
    );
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
function computeLocalHarmonicChange(
  notes: InputNote[],
  spans: Array<[number, number]>,
): Float32Array {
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
function computeBarIndicesAndFeatures(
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
      const bl = Math.max(
        1.0,
        ((notes[i].numerator || 4) * 4.0) / Math.max(1.0, notes[i].denominator || 4),
      );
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
        bf[off + 8] = diagSim > 0.85 ? 1.0 : Math.max(0.0, (diagSim - 0.55) / 0.3);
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
function extractOpuslinV3Features(score: ModelScore): {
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

// ── V4 Features (80-dim note + 36-dim bar) ──────────────────────────────────────────────────

/**
 * Exact 1:1 TypeScript mirror of `features_v4.py:extract_score_features_v4`.
 */
export function extractOpuslinV4Features(score: ModelScore): {
  features: Float32Array;
  barFeatures: Float32Array;
  noteBarIdx: Int16Array;
  nBars: number;
  gid: Int32Array;
  spans: Array<[number, number]>;
} {
  const v3 = extractOpuslinV3Features(score);
  const { features: f78, barFeatures, noteBarIdx, nBars, gid, spans } = v3;
  const notes = score.notes;
  const n = notes.length;

  // Check explicit CC67 soft-pedal marks on the score if present
  const ucEvents = score.pedals.filter((cc) => cc.number === 67).sort((a, b) => a.time - b.time);

  const f80 = new Float32Array(n * OPUSLIN_V4_FEATURE_DIM);
  let ucIdx = 0;
  let curUcMark = 0;

  for (let i = 0; i < n; i++) {
    const sOff = i * OPUSLIN_V3_FEATURE_DIM;
    const dOff = i * OPUSLIN_V4_FEATURE_DIM;
    for (let c = 0; c < OPUSLIN_V3_FEATURE_DIM; c++) f80[dOff + c] = f78[sOff + c];

    // Col 78: `is_singing_melody` (exact mirror of features_v4.py)
    const sky = clamp(f78[sOff + 35], 0, 1);
    const isUp = f78[sOff + 76] > 0 ? 1 : 0;
    const durQ = Math.max(0.02, notes[i].length);
    const durW = clamp((Math.log2(durQ) + 1.5) / 2.5, 0.2, 1.0);
    const inSlur = Math.max(f78[sOff + 52], f78[sOff + 53]);
    const isStacc = f78[sOff + 55];
    const melSal = sky * (0.35 + 0.65 * isUp) * durW + 0.18 * sky * isUp * inSlur * (1 - isStacc);
    f80[dOff + 78] = clamp(melSal, 0, 1);

    // Col 79: `una_corda_mark` in [-1, +1]
    while (ucIdx < ucEvents.length && ucEvents[ucIdx].time <= notes[i].s + 0.02) {
      curUcMark = ucEvents[ucIdx].value >= 64 ? 1.0 : -1.0;
      ucIdx++;
    }
    let uc = curUcMark;
    if (Math.abs(uc) < 0.05 && f78[sOff + 44] > 0.5) {
      const dyn = f78[sOff + 45];
      if (dyn <= -0.7) uc = 0.5;
      else if (dyn >= 0.45) uc = -0.5;
    }
    f80[dOff + 79] = uc;
  }

  return { features: f80, barFeatures, noteBarIdx, nBars, gid, spans };
}

// ── V5 Features (96-dim note + 48-dim bar) ──────────────────────────────────────────────────

interface ExtractedOpuslinV5 {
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
    f96.set(
      f80.subarray(i * OPUSLIN_V4_FEATURE_DIM, (i + 1) * OPUSLIN_V4_FEATURE_DIM),
      i * OPUSLIN_V5_FEATURE_DIM,
    );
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
      if (
        nt.arpeggio ||
        (nt.notation[5] ?? 0) !== 0 ||
        Math.abs(f80[i * OPUSLIN_V4_FEATURE_DIM + 68]) > 0.5
      ) {
        isArp = true;
      }
    }
    const spanOct = clamp((maxP - minP) / 24.0, 0.0, 2.0);
    if (isArp && sz >= 2) {
      const order = Array.from({ length: sz }, (_, k) => s + k).sort(
        (a, b) => notes[a].p - notes[b].p,
      );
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
            f96[idx * OPUSLIN_V5_FEATURE_DIM + 88] = Math.max(
              f96[idx * OPUSLIN_V5_FEATURE_DIM + 88],
              1.0,
            );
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
      if (activeIntervals[k].s <= q + 0.02 && activeIntervals[k].e >= q - 0.02)
        activeV.add(activeIntervals[k].v);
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
    if (
      isLh &&
      nt.length <= 0.52 &&
      i >= 2 &&
      Math.abs(nt.p - notes[i - 2].p) <= 2 &&
      Math.abs(nt.p - notes[i - 1].p) >= 3
    ) {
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
        const dSim =
          0.25 *
          (barSim(m, j) + barSim(m - 1, j - 1) + barSim(m - 2, j - 2) + barSim(m - 3, j - 3));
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
        const dReg =
          bf36[m * OPUSLIN_V4_BAR_FEATURE_DIM + 13] -
          bf36[firstJ * OPUSLIN_V4_BAR_FEATURE_DIM + 13];
        const dDens =
          bf36[m * OPUSLIN_V4_BAR_FEATURE_DIM + 9] - bf36[firstJ * OPUSLIN_V4_BAR_FEATURE_DIM + 9];
        const dDyn =
          bf36[m * OPUSLIN_V4_BAR_FEATURE_DIM + 21] -
          bf36[firstJ * OPUSLIN_V4_BAR_FEATURE_DIM + 21];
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

// ── V6 Features (112-dim note + 64-dim bar) ─────────────────────────────────────────────────

interface ExtractedOpuslinV6 {
  features: Float32Array; // [N * 112]
  barFeatures: Float32Array; // [nBars * 64]
  noteBarIdx: Int16Array; // [N]
  barFirstOcc: Int16Array; // [nBars]
  phraseId: Int16Array; // [N]
  nBars: number;
  gid: Int32Array; // [N]
  spans: Array<[number, number]>;
}

function groupOnsetsV6(notes: ModelScore['notes']): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  if (!notes.length) return spans;
  let start = 0;
  for (let i = 1; i < notes.length; i++) {
    if (notes[i].quarter - notes[start].quarter > 1e-3) {
      spans.push([start, i]);
      start = i;
    }
  }
  spans.push([start, notes.length]);
  return spans;
}

/**
 * Exact 1:1 TypeScript mirror of `features_v6.py:clean_grace_slurs_v6`.
 * Detects 2-note grace-to-principal ornament slurs and strips false slur boundaries
 * before computing v5/v6 phrase features.
 */
function cleanGraceSlursV6(score: ModelScore): {
  cleanedScore: ModelScore;
  cleanGrace: Float32Array;
  postGracePrinc: Float32Array;
} {
  const notes = score.notes;
  const n = notes.length;
  const cleanGrace = new Float32Array(n);
  const postGracePrinc = new Float32Array(n);
  if (!n) return { cleanedScore: score, cleanGrace, postGracePrinc };

  const spans = groupOnsetsV6(notes);
  const gCount = spans.length;

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const nextDq = g + 1 < gCount ? notes[spans[g + 1][0]].quarter - notes[s].quarter : 1.0;
    let nextMaxDur = 0;
    if (g + 1 < gCount) {
      const [ns, ne] = spans[g + 1];
      for (let j = ns; j < ne; j++)
        nextMaxDur = Math.max(nextMaxDur, Math.max(0.005, notes[j].length));
    }
    for (let i = s; i < e; i++) {
      if ((notes[i].notation?.[8] ?? 0) > 0) {
        cleanGrace[i] = 1.0;
      } else {
        const dur = Math.max(0.005, notes[i].length);
        if (dur <= 0.085 && nextDq <= 0.16 && nextDq > 1e-4 && nextMaxDur >= 0.22) {
          cleanGrace[i] = 1.0;
        }
      }
    }
  }

  for (let g = 0; g + 1 < gCount; g++) {
    const [s, e] = spans[g];
    let anyG = false;
    for (let i = s; i < e; i++)
      if (cleanGrace[i] > 0.5) {
        anyG = true;
        break;
      }
    if (!anyG) continue;
    const [ns, ne] = spans[g + 1];
    if (notes[ns].quarter - notes[s].quarter > 0.28) continue;
    for (let j = ns; j < ne; j++) {
      if (cleanGrace[j] > 0.5) continue;
      for (let i = s; i < e; i++) {
        if (cleanGrace[i] > 0.5 && Math.abs(notes[j].p - notes[i].p) <= 16) {
          postGracePrinc[j] = 1.0;
          break;
        }
      }
    }
  }

  let clonedNotes: ModelScore['notes'] | null = null;
  const ensureClone = () => {
    if (!clonedNotes)
      clonedNotes = notes.map((nt) => ({ ...nt, slurBeam: nt.slurBeam ? [...nt.slurBeam] : [] }));
    return clonedNotes;
  };

  for (let g = 0; g + 1 < gCount; g++) {
    const [s, e] = spans[g];
    let anyG = false;
    for (let i = s; i < e; i++)
      if (cleanGrace[i] > 0.5) {
        anyG = true;
        break;
      }
    if (!anyG) continue;
    const [ns, ne] = spans[g + 1];
    if (notes[ns].quarter - notes[s].quarter > 0.28) continue;

    let graceHasStart = false;
    let graceAlreadyIn = false;
    for (let i = s; i < e; i++) {
      if ((notes[i].slurBeam?.[0] ?? 0) > 0.5) graceHasStart = true;
      if ((notes[i].slurBeam?.[1] ?? 0) > 0.5) graceAlreadyIn = true;
    }
    if (graceHasStart && !graceAlreadyIn) {
      const cn = ensureClone();
      for (let i = s; i < e; i++) {
        if (cleanGrace[i] > 0.5 && cn[i].slurBeam.length >= 3) {
          cn[i].slurBeam[0] = 0;
          cn[i].slurBeam[1] = 0;
          cn[i].slurBeam[2] = 0;
        }
      }
      for (let j = ns; j < ne; j++) {
        if (
          postGracePrinc[j] > 0.5 &&
          (cn[j].slurBeam?.[2] ?? 0) > 0.5 &&
          (cn[j].slurBeam?.[0] ?? 0) < 0.5
        ) {
          cn[j].slurBeam[2] = 0;
        }
      }
    }
  }

  return {
    cleanedScore: clonedNotes ? { ...score, notes: clonedNotes } : score,
    cleanGrace,
    postGracePrinc,
  };
}

/**
 * Exact 1:1 TypeScript mirror of `features_v6.py:extract_score_features_v6`.
 */
export function extractOpuslinV6Features(score: ModelScore): ExtractedOpuslinV6 {
  const { cleanedScore, cleanGrace, postGracePrinc } = cleanGraceSlursV6(score);
  const v5 = extractOpuslinV5Features(cleanedScore);
  const { features: f96, barFeatures: bf48, noteBarIdx, barFirstOcc, nBars, gid, spans } = v5;
  const notes = cleanedScore.notes;
  const n = notes.length;

  const f112 = new Float32Array(n * OPUSLIN_V6_FEATURE_DIM);
  for (let i = 0; i < n; i++) {
    f112.set(
      f96.subarray(i * OPUSLIN_V5_FEATURE_DIM, (i + 1) * OPUSLIN_V5_FEATURE_DIM),
      i * OPUSLIN_V6_FEATURE_DIM,
    );
  }
  const bf64 = new Float32Array(nBars * OPUSLIN_V6_BAR_FEATURE_DIM);
  for (let m = 0; m < nBars; m++) {
    bf64.set(
      bf48.subarray(m * OPUSLIN_V5_BAR_FEATURE_DIM, (m + 1) * OPUSLIN_V5_BAR_FEATURE_DIM),
      m * OPUSLIN_V6_BAR_FEATURE_DIM,
    );
  }
  const phraseId = new Int16Array(n);
  if (n === 0 || nBars === 0) {
    return {
      features: f112,
      barFeatures: bf64,
      noteBarIdx,
      barFirstOcc,
      phraseId,
      nBars,
      gid,
      spans,
    };
  }

  const gCount = spans.length;

  // 1) Universal Harmony, V->I Cadence, Inner-Voice Melody & Physical Hand Leaps
  const pcHist = new Float64Array(12);
  for (let i = 0; i < n; i++) {
    pcHist[notes[i].p % 12] += Math.min(4.0, Math.max(0.02, notes[i].length));
  }
  let pcSum = 1e-6;
  for (let pc = 0; pc < 12; pc++) pcSum += pcHist[pc];
  const pcNorm = new Float64Array(12);
  for (let pc = 0; pc < 12; pc++) pcNorm[pc] = pcHist[pc] / pcSum;
  const top7Idx = Array.from({ length: 12 }, (_, k) => k)
    .sort((a, b) => pcHist[a] - pcHist[b])
    .slice(-7);
  const diatonic = new Uint8Array(12);
  for (const pc of top7Idx) diatonic[pc] = 1;

  const harmTens = new Float32Array(n);
  const cadV2I = new Float32Array(n);
  const innerMel = new Float32Array(n);
  const leapPrev = new Float32Array(n);
  const leapNext = new Float32Array(n);

  const gBassPc = new Int32Array(gCount).fill(-1);
  const gBassP = new Int32Array(gCount).fill(128);
  const gTens = new Float32Array(gCount);
  const gHasTritone = new Uint8Array(gCount);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const sz = e - s;
    gBassP[g] = notes[s].p;
    gBassPc[g] = notes[s].p % 12;
    const uniqSet = new Set<number>();
    let chromSum = 0;
    let raritySum = 0;
    for (let i = s; i < e; i++) {
      const pc = notes[i].p % 12;
      uniqSet.add(pc);
      chromSum += 1 - diatonic[pc];
      raritySum += 1 - Math.min(1, pcNorm[pc] * 6);
    }
    const uniq = Array.from(uniqSet).sort((a, b) => a - b);
    let dissScore = 0;
    let nPairs = 0;
    let hasTt = 0;
    for (let a = 0; a < uniq.length; a++) {
      for (let b = a + 1; b < uniq.length; b++) {
        let dp = Math.abs(uniq[a] - uniq[b]);
        dp = Math.min(dp, 12 - dp);
        if (dp === 1) dissScore += 1.0;
        else if (dp === 6) {
          dissScore += 0.95;
          hasTt = 1;
        } else if (dp === 2) dissScore += 0.45;
        nPairs++;
      }
    }
    gHasTritone[g] = hasTt;
    const chordDiss = nPairs > 0 ? dissScore / nPairs : 0;
    const tens = clamp(0.5 * chordDiss + 0.35 * (chromSum / sz) + 0.15 * (raritySum / sz), 0, 1);
    gTens[g] = tens;
    for (let i = s; i < e; i++) harmTens[i] = tens;
  }

  let lastBassG = -1;
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    if (gBassP[g] <= 62) {
      if (lastBassG >= 0) {
        const prevPc = gBassPc[lastBassG];
        const curPc = gBassPc[g];
        if (
          (curPc - prevPc + 12) % 12 === 5 &&
          notes[s].quarter - notes[spans[lastBassG][0]].quarter <= 4.5
        ) {
          let prevTens = 0;
          let prevTt = 0;
          for (let k = lastBassG; k < g; k++) {
            if (gTens[k] > prevTens) prevTens = gTens[k];
            if (gHasTritone[k]) prevTt = 1;
          }
          const drop = Math.max(0, prevTens - gTens[g]);
          const bOff = s * OPUSLIN_V5_FEATURE_DIM;
          const strW = 0.55 + 0.45 * Math.max(f96[bOff + 24], f96[bOff + 23]);
          const cad = clamp((0.38 + (prevTt ? 0.3 : 0.0) + 0.55 * drop) * strW, 0, 1);
          if (cad > 0.25) {
            for (let i = s; i < e; i++) cadV2I[i] = cad;
          }
        }
      }
      lastBassG = g;
    }
  }

  // Per-hand physical leaps
  for (const signVal of [1, -1]) {
    const hGroups: Array<{ idxs: number[]; q: number; mp: number }> = [];
    for (let g = 0; g < gCount; g++) {
      const [s, e] = spans[g];
      const idxs: number[] = [];
      let pSum = 0;
      for (let i = s; i < e; i++) {
        const h = f96[i * OPUSLIN_V5_FEATURE_DIM + 76];
        if (signVal > 0 ? h > 0 : h < 0) {
          idxs.push(i);
          pSum += notes[i].p;
        }
      }
      if (idxs.length) hGroups.push({ idxs, q: notes[s].quarter, mp: pSum / idxs.length });
    }
    for (let k = 0; k < hGroups.length; k++) {
      const cur = hGroups[k];
      if (k > 0 && cur.q - hGroups[k - 1].q <= 3.0) {
        const lp = clamp(Math.abs(cur.mp - hGroups[k - 1].mp) / 24.0, 0, 2.0);
        for (const i of cur.idxs) leapPrev[i] = lp;
      }
      if (k + 1 < hGroups.length && hGroups[k + 1].q - cur.q <= 3.0) {
        const ln = clamp(Math.abs(hGroups[k + 1].mp - cur.mp) / 24.0, 0, 2.0);
        for (const i of cur.idxs) leapNext[i] = ln;
      }
    }
  }

  // Inner-voice / tenor / thumb cantabile melody salience
  const noteDursV6 = new Float64Array(n);
  for (let i = 0; i < n; i++) noteDursV6[i] = Math.max(0.02, notes[i].length);
  let durScratchV6 = new Float64Array(64);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const loG = Math.max(0, g - 3);
    const hiG = Math.min(gCount, g + 4);
    const durStart = spans[loG][0];
    const durEnd = spans[hiG - 1][1];
    const durLen = durEnd - durStart;
    let medDur = 0.5;
    if (durLen === 1) {
      medDur = noteDursV6[durStart];
    } else if (durLen > 1) {
      if (durLen > durScratchV6.length) {
        let cap = durScratchV6.length;
        while (cap < durLen) cap <<= 1;
        durScratchV6 = new Float64Array(cap);
      }
      durScratchV6.set(noteDursV6.subarray(durStart, durEnd), 0);
      const slice = durScratchV6.subarray(0, durLen);
      slice.sort();
      medDur = slice[durLen >> 1];
    }
    for (let i = s; i < e; i++) {
      const pi = notes[i].p;
      const bOff = i * OPUSLIN_V5_FEATURE_DIM;
      if (f96[bOff + 35] < 0.85 && pi >= 46 && pi <= 78) {
        const durRatio = noteDursV6[i] / Math.max(0.08, medDur);
        const isLowest = e - s >= 2 && i === s && pi < 52;
        if (durRatio >= 1.35 && !isLowest) {
          let sal = clamp((durRatio - 1.15) / 2.0, 0, 1);
          if (f96[bOff + 89] > 0.25 || f96[bOff + 87] > 0.3) sal = Math.min(1, sal + 0.25);
          innerMel[i] = sal;
        }
      }
    }
  }

  // 2) Deterministic Phrase Segmentation (`compute_phrase_ids_v6`)
  const gPid = new Int32Array(gCount);
  let curPid = 0;
  let phrStartQ = notes[spans[0][0]].quarter;
  let prevEndQ = 0;
  for (let i = spans[0][0]; i < spans[0][1]; i++) {
    prevEndQ = Math.max(prevEndQ, notes[i].quarter + Math.max(0.02, notes[i].length));
  }
  for (let g = 1; g < gCount; g++) {
    const [s, e] = spans[g];
    const [ps, pe] = spans[g - 1];
    const qg = notes[s].quarter;
    const phrSpan = qg - phrStartQ;
    const bl = Math.max(1.0, (notes[s].numerator * 4.0) / Math.max(1.0, notes[s].denominator));
    const minPhrQ = Math.max(1.5, 0.5 * bl);
    const maxPhrQ = Math.max(12.0, 4.0 * bl);

    const gapAll = qg - prevEndQ;
    const gapIoi = qg - notes[ps].quarter;
    const hasRestBreak = gapAll >= 0.5 || gapIoi >= Math.max(2.25, 0.75 * bl);

    let prevUpSlurEnd = false,
      prevAnySlurEnd = false,
      prevFerm = false;
    let prevCadMax = 0,
      prevDurMax = 0;
    for (let i = ps; i < pe; i++) {
      const bOff = i * OPUSLIN_V5_FEATURE_DIM;
      if (f96[bOff + 54] > 0.5) {
        prevAnySlurEnd = true;
        if (f96[bOff + 76] > 0) prevUpSlurEnd = true;
      }
      if (f96[bOff + 58] > 0.5) prevFerm = true;
      if (cadV2I[i] > prevCadMax) prevCadMax = cadV2I[i];
      prevDurMax = Math.max(prevDurMax, Math.max(0.02, notes[i].length));
    }
    let curUpSlurStart = false,
      curAnySlurStart = false;
    for (let i = s; i < e; i++) {
      const bOff = i * OPUSLIN_V5_FEATURE_DIM;
      if (f96[bOff + 52] > 0.5) {
        curAnySlurStart = true;
        if (f96[bOff + 76] > 0) curUpSlurStart = true;
      }
    }
    const hasSlurBreak =
      (prevUpSlurEnd && (curUpSlurStart || gapIoi >= 0.45)) || (prevAnySlurEnd && curAnySlurStart);
    const isDownbeat = f96[s * OPUSLIN_V5_FEATURE_DIM + 24] > 0.5;
    const hasCadBreak =
      prevCadMax >= 0.62 && isDownbeat && phrSpan >= Math.max(3.0, 1.5 * bl) && prevDurMax >= 0.75;
    const hasHyperBreak = (phrSpan >= maxPhrQ - 0.15 && isDownbeat) || phrSpan >= maxPhrQ * 1.5;

    if (
      phrSpan >= minPhrQ &&
      (hasRestBreak || hasSlurBreak || prevFerm || hasCadBreak || hasHyperBreak)
    ) {
      curPid++;
      phrStartQ = qg;
    }
    gPid[g] = curPid;
    for (let i = s; i < e; i++) {
      prevEndQ = Math.max(prevEndQ, notes[i].quarter + Math.max(0.02, notes[i].length));
    }
  }

  let nPhr = curPid + 1;
  if (nPhr > OPUSLIN_V6_MAX_PHRASES) {
    const scaleP = (OPUSLIN_V6_MAX_PHRASES - 1) / Math.max(1, nPhr - 1);
    for (let g = 0; g < gCount; g++)
      gPid[g] = clamp(Math.floor(gPid[g] * scaleP), 0, OPUSLIN_V6_MAX_PHRASES - 1);
    nPhr = OPUSLIN_V6_MAX_PHRASES;
  }

  const phrGroups: number[][] = Array.from({ length: nPhr }, () => []);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const pid = gPid[g];
    for (let i = s; i < e; i++) phraseId[i] = pid;
    phrGroups[pid].push(g);
  }

  const posInPhr = new Float32Array(n);
  const phrLenLog = new Float32Array(n);
  const isPeak = new Float32Array(n);
  const isCad = new Float32Array(n);

  for (let pid = 0; pid < nPhr; pid++) {
    const gs = phrGroups[pid];
    if (!gs.length) continue;
    const q0 = notes[spans[gs[0]][0]].quarter;
    const [lastS, lastE] = spans[gs[gs.length - 1]];
    const q1 = notes[lastS].quarter;
    let qEnd = q1;
    for (let i = lastS; i < lastE; i++)
      qEnd = Math.max(qEnd, notes[i].quarter + Math.max(0.02, notes[i].length));
    const spanQ = Math.max(0.25, qEnd - q0);
    const denomQ = Math.max(0.25, q1 - q0);
    const lenLog = clamp(Math.log1p(spanQ) / 3.0, 0, 1.5);

    let bestPeakQ = 0.5 * (q0 + q1);
    let bestPeakVal = -1e9;
    for (const g of gs) {
      const [s, e] = spans[g];
      for (let i = s; i < e; i++) {
        const uPos = gs.length > 1 ? (notes[i].quarter - q0) / denomQ : 0.5;
        const scoreP =
          notes[i].p + 4.0 * f96[i * OPUSLIN_V5_FEATURE_DIM + 35] + 2.0 * Math.sin(Math.PI * uPos);
        if (scoreP > bestPeakVal) {
          bestPeakVal = scoreP;
          bestPeakQ = notes[i].quarter;
        }
      }
    }
    const sigmaPeak = Math.max(0.65, 0.18 * spanQ);
    for (let idx = 0; idx < gs.length; idx++) {
      const [s, e] = spans[gs[idx]];
      const qg = notes[s].quarter;
      const uPos = gs.length > 1 ? clamp((qg - q0) / denomQ, 0, 1) : 0.5;
      const pk = Math.exp(-0.5 * Math.pow((qg - bestPeakQ) / sigmaPeak, 2));
      const cd = idx === gs.length - 1 ? 1.0 : idx === gs.length - 2 && gs.length >= 4 ? 0.4 : 0.0;
      for (let i = s; i < e; i++) {
        posInPhr[i] = uPos;
        phrLenLog[i] = lenLog;
        isPeak[i] = pk;
        isCad[i] = cd;
      }
    }
  }

  // 3) Triple / Waltz Meter Lilt + Populate cols 96..111
  const bCnt = new Float32Array(nBars);
  const bTri = new Float32Array(nBars);
  const bComp = new Float32Array(nBars);
  const bSync = new Float32Array(nBars);
  const bHt = new Float32Array(nBars);
  const bCad = new Float32Array(nBars);
  const bChrom = new Float32Array(nBars);
  const bInner = new Float32Array(nBars);
  const bLeap = new Float32Array(nBars);
  const bPstarts = new Float32Array(nBars);

  let prevPidSeen = -1;
  for (let i = 0; i < n; i++) {
    const nt = notes[i];
    const num = nt.numerator || 4;
    const den = Math.max(1, nt.denominator || 4);
    const barLen = Math.max(0.5, num * (4.0 / den));
    const beatInBar = Math.max(0, nt.quarter - (nt.barStart ?? 0));
    const barPhase = (((beatInBar / barLen) % 1) + 1) % 1;
    const isTriple = num === 3 || (num === 9 && den === 8) ? 1.0 : 0.0;
    let waltzPos = 0.0;
    if (isTriple > 0.5) {
      const ph3 = barPhase * 3.0;
      const wVal =
        ph3 < 0.75
          ? 1.0 - 1.35 * (ph3 / 0.75)
          : ph3 < 1.85
            ? -0.35 - 0.65 * ((ph3 - 0.75) / 1.1)
            : -1.0 + 1.4 * ((ph3 - 1.85) / 1.15);
      waltzPos = clamp(wVal, -1.0, 1.0);
    }

    const no = i * OPUSLIN_V6_FEATURE_DIM;
    f112[no + 96] = posInPhr[i];
    f112[no + 97] = phrLenLog[i];
    f112[no + 98] = isPeak[i];
    f112[no + 99] = isCad[i];
    f112[no + 100] = isTriple;
    f112[no + 101] = waltzPos;
    f112[no + 102] = harmTens[i];
    f112[no + 103] = cadV2I[i];
    f112[no + 104] = cleanGrace[i];
    f112[no + 105] = postGracePrinc[i];
    f112[no + 106] = innerMel[i];
    f112[no + 107] = leapPrev[i];
    f112[no + 108] = leapNext[i];
    // cols 109..111 (expr words) remain 0 unless supplied on score

    // Bar-level accumulation
    const b = noteBarIdx[i];
    const bOff5 = i * OPUSLIN_V5_FEATURE_DIM;
    bCnt[b] += 1;
    bTri[b] += isTriple;
    bComp[b] += f96[bOff5 + 26];
    if (f96[bOff5 + 23] < 0.2 && Math.max(0.02, nt.length) >= 0.65) bSync[b] += 1;
    bHt[b] += harmTens[i];
    if (cadV2I[i] > bCad[b]) bCad[b] = cadV2I[i];
    if (!diatonic[nt.p % 12]) bChrom[b] += 1;
    bInner[b] += innerMel[i];
    bLeap[b] += Math.max(leapPrev[i], leapNext[i]);
    if (phraseId[i] !== prevPidSeen) {
      bPstarts[b] += 1;
      prevPidSeen = phraseId[i];
    }
  }

  for (let m = 0; m < nBars; m++) {
    const safeB = Math.max(1.0, bCnt[m]);
    const mo = m * OPUSLIN_V6_BAR_FEATURE_DIM;
    bf64[mo + 48] = Math.sin((2.0 * Math.PI * (m % 4)) / 4.0);
    bf64[mo + 49] = Math.cos((2.0 * Math.PI * (m % 4)) / 4.0);
    bf64[mo + 50] = Math.sin((2.0 * Math.PI * (m % 8)) / 8.0);
    bf64[mo + 51] = Math.cos((2.0 * Math.PI * (m % 8)) / 8.0);
    bf64[mo + 52] = bTri[m] / safeB > 0.5 ? 1.0 : 0.0;
    bf64[mo + 53] = bComp[m] / safeB > 0.5 ? 1.0 : 0.0;
    bf64[mo + 54] = clamp(bSync[m] / safeB, 0, 1);
    bf64[mo + 55] = clamp(bHt[m] / safeB, 0, 1);
    bf64[mo + 56] = clamp(bCad[m], 0, 1);
    bf64[mo + 57] = clamp(bChrom[m] / safeB, 0, 1);
    bf64[mo + 58] = clamp((bInner[m] / safeB) * 2.5, 0, 1);
    bf64[mo + 59] = clamp(bLeap[m] / safeB, 0, 1.5);
    bf64[mo + 60] = clamp(bPstarts[m] / 2.0, 0, 1);
  }

  for (let i = 0; i < f112.length; i++) if (!Number.isFinite(f112[i])) f112[i] = 0;
  for (let i = 0; i < bf64.length; i++) if (!Number.isFinite(bf64[i])) bf64[i] = 0;

  return {
    features: f112,
    barFeatures: bf64,
    noteBarIdx,
    barFirstOcc,
    phraseId,
    nBars,
    gid,
    spans,
  };
}
