import type { InputNote, ModelScore } from './types';

export const OPUSLIN_V2_FEATURE_DIM = 76;
export const OPUSLIN_V2_NUM_STYLES = 16;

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

function popcount12(mask: number): number {
  let c = 0;
  let m = mask;
  while (m) {
    m &= m - 1;
    c++;
  }
  return c;
}

function medianOf(arr: number[]): number {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function groupOnsets(notes: InputNote[], tol = 1e-3): { gid: Int32Array; spans: Array<[number, number]> } {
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

/**
 * Exact 1:1 TypeScript mirror of `scripts/performance-models/train/features_v2.py:extract_score_features_v2`.
 */
export function extractOpuslinV2Features(score: ModelScore): {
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
      if (restQ >= 0.50 || (segSpan >= 15.9 && isDownbeat)) {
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
    const durs: number[] = [];
    for (let i = spans[lDen][0]; i < spans[rDen - 1][1]; i++) durs.push(Math.max(0.01, notes[i].length));
    const medDur = medianOf(durs);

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
    const bassChg = gMinP[g] <= 55 && gMinP[g] === nxtLo && preLo < 127 && Math.abs(nxtLo - preLo) >= 1.0 ? 1.0 : 0.0;

    // Propagate arpeggio mark across simultaneous chord notes
    let chordArp = 0;
    if (hasMarks && sz >= 2) {
      for (let i = s; i < e; i++) {
        if (notes[i].notation[5]) {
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
      else if (isCompound && ((beatInBar + 0.03) % 1.5) < 0.06) metricStrength = 0.55;
      else if (!isCompound && ((beatInBar + 0.03) % 1.0) < 0.06) metricStrength = 0.40;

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
        x[off + 59] = not[0] ? 1 : 0; // pure ornament (trill/turn/mordent)
        x[off + 60] = nt.graceOrder || nt.afterGrace ? 1 : 0;
        x[off + 61] = Math.log1p(Math.min(16, Math.max(0, nt.followingRest ?? 0))) / 2.8;
        x[off + 62] = Math.log1p(Math.min(64, Math.max(0, nt.quarter - (nt.dynamicStart ?? nt.quarter)))) / 4.2;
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
