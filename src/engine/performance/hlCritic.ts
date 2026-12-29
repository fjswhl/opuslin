/**
 * Programmatic Musical Critic (`hlCritic.ts`) — Pure-TypeScript port of certified HL Track 4 (`hl_critic.py` R15).
 *
 * Zero-weight, browser-fast (<1 ms/piece CPU) 9-Pillar Programmatic Musical Critic for
 * ranking ORV12 beat-spine candidates (`[C, T, 12]`) using strictly browser-available
 * score features (`beatFeatures [T, 64]`, `beatBarIdx [T]`, `barFeatures [M, 112]`).
 *
 * Replaces `1.21 MiB` W8 `BeatCriticV12` neural weights and 16x 6L Conformer GPU passes.
 */

export const HL_CRITIC_BEAT_PLAN_DIM = 12;
export const HL_CRITIC_BEAT_FEAT_DIM = 64;
export const HL_CRITIC_BAR_FEAT_DIM = 112;

export type HlCriticCandidates = Float32Array | readonly ArrayLike<number>[];
export type HlCriticMatrixInput = Float32Array | readonly ArrayLike<number>[];

export interface HlCriticOptions {
  /** Number of candidates C (inferred when `candPlans` is a 2D array or from `numBeats`). */
  numCandidates?: number;
  /** Number of beats T (inferred from `beatBarIdx`, `candPlans`, or `beatFeatures`). */
  numBeats?: number;
  /** Stride of `beatFeatures` when passed as a flat Float32Array (default 64). */
  beatFeatureDim?: number;
  /** Stride of `barFeatures` when passed as a flat Float32Array (default 112). */
  barFeatureDim?: number;
}

export interface HlCriticBreakdown {
  readonly tempoDcEq: Float64Array;
  readonly climaxAnchorEq: Float64Array;
  readonly climaxShape: Float64Array;
  readonly barShape: Float64Array;
  readonly tempoShape: Float64Array;
  readonly beatAgogic: Float64Array;
  readonly barAgogic: Float64Array;
  readonly rubatoAmp: Float64Array;
  readonly microSpike: Float64Array;
  readonly splineCont: Float64Array;
  readonly saturationPenalty: Float64Array;
}

export interface HlCriticResult {
  readonly scores: Float32Array;
  readonly scoresF64: Float64Array;
  readonly bestIdx: number;
  readonly breakdown: HlCriticBreakdown;
}

function san32(v: number): number {
  return Number.isFinite(v) ? Math.fround(v) : 0;
}

function zScore(a: Float64Array): Float64Array {
  const n = a.length;
  const out = new Float64Array(n);
  if (n === 0) return out;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += a[i];
  const mean = sum / n;
  let v = 0;
  for (let i = 0; i < n; i++) {
    const d = a[i] - mean;
    v += d * d;
  }
  const sd = Math.sqrt(v / n);
  if (sd <= 1e-10) return out;
  const inv = 1 / sd;
  for (let i = 0; i < n; i++) out[i] = (a[i] - mean) * inv;
  return out;
}

/** Remove linear component along `ref` so AC shape metrics never bias global tempo DC. */
function orth(x: Float64Array, ref: Float64Array): Float64Array {
  const n = x.length;
  const out = new Float64Array(n);
  if (n === 0) return out;
  let rSum = 0;
  let xSum = 0;
  for (let i = 0; i < n; i++) {
    rSum += ref[i];
    xSum += x[i];
  }
  const rMean = rSum / n;
  const xMean = xSum / n;
  let den = 0;
  let num = 0;
  for (let i = 0; i < n; i++) {
    const rc = ref[i] - rMean;
    den += rc * rc;
    num += (x[i] - xMean) * rc;
  }
  if (den < 1e-12) {
    out.set(x);
    return out;
  }
  const coeff = num / den;
  for (let i = 0; i < n; i++) out[i] = x[i] - coeff * (ref[i] - rMean);
  return out;
}

/** O(C*L) Huber-Winsorized Leave-One-Out Consensus -> `{ corr, negRms }`. */
function looWinsor(
  matC: Float32Array,
  C: number,
  L: number,
  wSq: Float32Array | null,
): { corr: Float64Array; negRms: Float64Array } {
  const corr = new Float64Array(C);
  const negRms = new Float64Array(C);
  if (C < 2 || L < 4) return { corr, negRms };

  const total = C * L;
  const m = new Float32Array(total);
  if (wSq === null) {
    m.set(matC);
  } else {
    for (let c = 0; c < C; c++) {
      const row = c * L;
      for (let t = 0; t < L; t++) m[row + t] = Math.fround(matC[row + t] * wSq[t]);
    }
  }

  const mc = new Float32Array(total);
  const sumMc = new Float32Array(L);
  const eps = Math.fround(1e-6);
  const kClip = Math.fround(1.5);

  for (let t = 0; t < L; t++) {
    let s = 0;
    for (let c = 0; c < C; c++) s += m[c * L + t];
    const mu = Math.fround(s / C);
    let v = 0;
    for (let c = 0; c < C; c++) {
      const d = m[c * L + t] - mu;
      v += d * d;
    }
    const sd = Math.fround(Math.fround(Math.sqrt(v / C)) + eps);
    const lo = Math.fround(mu - Math.fround(kClip * sd));
    const hi = Math.fround(mu + Math.fround(kClip * sd));
    let sc = 0;
    for (let c = 0; c < C; c++) {
      const val = m[c * L + t];
      const cl = val < lo ? lo : val > hi ? hi : val;
      mc[c * L + t] = cl;
      sc += cl;
    }
    sumMc[t] = Math.fround(sc);
  }

  const invDen = 1 / Math.max(1, C - 1);
  const refRow = new Float32Array(L);
  for (let c = 0; c < C; c++) {
    const row = c * L;
    let refSum = 0;
    for (let t = 0; t < L; t++) {
      const r = Math.fround((sumMc[t] - mc[row + t]) * invDen);
      refRow[t] = r;
      refSum += r;
    }
    if (wSq === null) {
      const refMean = Math.fround(refSum / L);
      for (let t = 0; t < L; t++) refRow[t] = Math.fround(refRow[t] - refMean);
    }
    let m2 = 0;
    let r2 = 0;
    let dot = 0;
    let d2 = 0;
    for (let t = 0; t < L; t++) {
      const mv = m[row + t];
      const rv = refRow[t];
      m2 += mv * mv;
      r2 += rv * rv;
      dot += mv * rv;
      const df = mv - rv;
      d2 += df * df;
    }
    const mn = Math.sqrt(m2);
    const rn = Math.sqrt(r2);
    corr[c] = mn > 1e-8 && rn > 1e-8 ? dot / Math.max(1e-8, mn * rn) : 0;
    negRms[c] = -Math.sqrt(d2 / L);
  }

  return { corr, negRms };
}

function medianOf(arr: Float64Array): number {
  const n = arr.length;
  if (n === 0) return 0;
  const copy = new Float64Array(arr);
  copy.sort();
  const mid = n >> 1;
  return (n & 1) === 1 ? copy[mid] : 0.5 * (copy[mid - 1] + copy[mid]);
}

function emptyBreakdown(C: number): HlCriticBreakdown {
  return {
    tempoDcEq: new Float64Array(C),
    climaxAnchorEq: new Float64Array(C),
    climaxShape: new Float64Array(C),
    barShape: new Float64Array(C),
    tempoShape: new Float64Array(C),
    beatAgogic: new Float64Array(C),
    barAgogic: new Float64Array(C),
    rubatoAmp: new Float64Array(C),
    microSpike: new Float64Array(C),
    splineCont: new Float64Array(C),
    saturationPenalty: new Float64Array(C),
  };
}

function isFlatTyped(x: HlCriticCandidates | HlCriticMatrixInput): x is Float32Array {
  return x instanceof Float32Array;
}

/**
 * Rank `C` ORV12 beat-spine candidates `[C, T, 12]` using the 9-Pillar Programmatic Musical Critic.
 *
 * Accepts either:
 *  - `candPlans`: `Float32Array` of shape `[C * T * 12]` OR `ArrayLike<number>[]` of length `C` (each `[T * 12]`)
 *  - `beatFeatures`: flat `Float32Array` `[T * beatFeatureDim]` OR `ArrayLike<number>[]` of length `T`
 *  - `beatBarIdx`: `ArrayLike<number>` of length `T` (supports negative pickup bar indices)
 *  - `barFeatures`: flat `Float32Array` `[M * barFeatureDim]` OR `ArrayLike<number>[]` of length `M` (may be empty/narrow)
 */
export function scoreCandidatesHlCritic(
  candPlans: HlCriticCandidates,
  beatFeatures: HlCriticMatrixInput,
  beatBarIdx: ArrayLike<number>,
  barFeatures?: HlCriticMatrixInput | null,
  options: HlCriticOptions = {},
): HlCriticResult {
  const beatFeatDimDefault = options.beatFeatureDim ?? HL_CRITIC_BEAT_FEAT_DIM;
  const barFeatDimDefault = options.barFeatureDim ?? HL_CRITIC_BAR_FEAT_DIM;

  let C = 0;
  let T = 0;
  if (isFlatTyped(candPlans)) {
    const bfInferredT = isFlatTyped(beatFeatures)
      ? (beatFeatDimDefault > 0 ? Math.floor(beatFeatures.length / beatFeatDimDefault) : 0)
      : beatFeatures.length;
    const inferredT =
      options.numBeats ?? (bfInferredT > 0 ? bfInferredT : beatBarIdx.length);
    T = Math.max(0, Math.trunc(inferredT));
    if (options.numCandidates !== undefined) {
      C = Math.max(0, Math.trunc(options.numCandidates));
    } else {
      C = T > 0 ? Math.floor(candPlans.length / (T * HL_CRITIC_BEAT_PLAN_DIM)) : 0;
    }
  } else {
    C = candPlans.length;
    if (options.numBeats !== undefined) {
      T = Math.max(0, Math.trunc(options.numBeats));
    } else if (C > 0) {
      T = Math.floor(candPlans[0].length / HL_CRITIC_BEAT_PLAN_DIM);
    } else {
      T = beatBarIdx.length;
    }
  }

  if (C <= 0) {
    return {
      scores: new Float32Array(0),
      scoresF64: new Float64Array(0),
      bestIdx: -1,
      breakdown: emptyBreakdown(0),
    };
  }
  if (C === 1 || T <= 0) {
    return {
      scores: new Float32Array(C),
      scoresF64: new Float64Array(C),
      bestIdx: 0,
      breakdown: emptyBreakdown(C),
    };
  }

  // Extract sanitized candidate channels: tmp (ch 1), slp (ch 2), clm (ch 8)
  const tmp = new Float32Array(C * T);
  const slp = new Float32Array(C * T);
  const clm = new Float32Array(C * T);
  if (isFlatTyped(candPlans)) {
    const len = candPlans.length;
    for (let c = 0; c < C; c++) {
      const cOff = c * T;
      const srcBase = cOff * HL_CRITIC_BEAT_PLAN_DIM;
      for (let t = 0; t < T; t++) {
        const p = srcBase + t * HL_CRITIC_BEAT_PLAN_DIM;
        tmp[cOff + t] = p + 1 < len ? san32(candPlans[p + 1]) : 0;
        slp[cOff + t] = p + 2 < len ? san32(candPlans[p + 2]) : 0;
        clm[cOff + t] = p + 8 < len ? san32(candPlans[p + 8]) : 0;
      }
    }
  } else {
    for (let c = 0; c < C; c++) {
      const src = candPlans[c];
      const len = src.length;
      const cOff = c * T;
      for (let t = 0; t < T; t++) {
        const p = t * HL_CRITIC_BEAT_PLAN_DIM;
        tmp[cOff + t] = p + 1 < len ? san32(src[p + 1]) : 0;
        slp[cOff + t] = p + 2 < len ? san32(src[p + 2]) : 0;
        clm[cOff + t] = p + 8 < len ? san32(src[p + 8]) : 0;
      }
    }
  }

  // Beat feature column reader
  const bfIsFlat = isFlatTyped(beatFeatures);
  const bfDim = bfIsFlat
    ? beatFeatDimDefault
    : beatFeatures.length > 0
      ? beatFeatures[0].length
      : 0;
  const bfRows = bfIsFlat
    ? (bfDim > 0 ? Math.floor(beatFeatures.length / bfDim) : 0)
    : beatFeatures.length;
  const readBf = (t: number, col: number): number => {
    if (t < 0 || t >= bfRows || col < 0 || col >= bfDim) return 0;
    const v = bfIsFlat ? beatFeatures[t * bfDim + col] : beatFeatures[t][col];
    return san32(v);
  };

  // Bar feature column reader
  let barRows = 0;
  let barDim = 0;
  let barIsFlat = false;
  if (barFeatures) {
    barIsFlat = isFlatTyped(barFeatures);
    if (barIsFlat) {
      barDim = barFeatDimDefault;
      barRows = barDim > 0 ? Math.floor(barFeatures.length / barDim) : 0;
    } else {
      const barMat = barFeatures as readonly ArrayLike<number>[];
      barRows = barMat.length;
      barDim = barRows > 0 ? barMat[0].length : 0;
    }
  }
  const hasBf = barRows > 0 && barDim >= 106;
  const readBarF = (b: number, col: number): number => {
    if (!barFeatures || !hasBf || b < 0 || b >= barRows || col < 0 || col >= barDim) return 0;
    const v = barIsFlat
      ? (barFeatures as Float32Array)[b * barDim + col]
      : (barFeatures as readonly ArrayLike<number>[])[b][col];
    return san32(v);
  };

  // Sanitized beat_bar_idx (fallback to all zeros if length mismatches T)
  const bidx = new Int32Array(T);
  if (beatBarIdx.length === T) {
    for (let t = 0; t < T; t++) {
      const v = beatBarIdx[t];
      bidx[t] = Number.isFinite(v) ? Math.trunc(v) : 0;
    }
  }

  // Per-candidate means & centered arrays
  const tMean = new Float64Array(C);
  const cMean = new Float64Array(C);
  const tmpC = new Float32Array(C * T);
  const clmC = new Float32Array(C * T);
  for (let c = 0; c < C; c++) {
    const off = c * T;
    let ts = 0;
    let cs = 0;
    for (let t = 0; t < T; t++) {
      ts += tmp[off + t];
      cs += clm[off + t];
    }
    tMean[c] = ts / T;
    cMean[c] = cs / T;
    const tm32 = Math.fround(tMean[c]);
    const cm32 = Math.fround(cMean[c]);
    for (let t = 0; t < T; t++) {
      tmpC[off + t] = Math.fround(tmp[off + t] - tm32);
      clmC[off + t] = Math.fround(clm[off + t] - cm32);
    }
  }

  // 1. Tempo-budget DC equilibrium
  const zTdc = zScore(tMean);
  const sTdcEq = new Float64Array(C);
  for (let c = 0; c < C; c++) {
    const z = zTdc[c];
    const pHi = Math.max(0, z - 0.20);
    const pLo = Math.max(0, -1.30 - z);
    sTdcEq[c] = -Math.abs(z + 0.35) - 0.45 * pHi * pHi - 0.25 * pLo * pLo;
  }

  // 2. Score-aware Climax-Anchor Stretch Equilibrium (top-15% cadence/climax anchors)
  const isCad = new Uint8Array(T);
  const isClm = new Uint8Array(T);
  let ancCount = 0;
  for (let t = 0; t < T; t++) {
    const cad = readBf(t, 49) >= 0.85 ? 1 : 0;
    const cl = readBf(t, 50) >= 0.85 ? 1 : 0;
    isCad[t] = cad;
    isClm[t] = cl;
    if (cad || cl) ancCount++;
  }
  const clmAnc = new Float64Array(C);
  if (ancCount >= 2) {
    for (let c = 0; c < C; c++) {
      const off = c * T;
      let s = 0;
      for (let t = 0; t < T; t++) {
        if (isCad[t] || isClm[t]) s += clm[off + t];
      }
      clmAnc[c] = s / ancCount;
    }
  } else {
    clmAnc.set(cMean);
  }
  const zCa = zScore(clmAnc);
  const sClmEq = new Float64Array(C);
  for (let c = 0; c < C; c++) {
    const z = zCa[c];
    const pLo = Math.max(0, 0.05 - z);
    const pHi = Math.max(0, z - 1.15);
    sClmEq[c] = -Math.abs(z - 0.35) - 0.65 * pLo * pLo - 0.25 * pHi * pHi;
  }

  // 3. Fast bar-level tempo aggregation
  let bMin = bidx[0];
  let bMax = bidx[0];
  for (let t = 1; t < T; t++) {
    const v = bidx[t];
    if (v < bMin) bMin = v;
    if (v > bMax) bMax = v;
  }
  // Guard pathological malformed bidx jumps so browser can never OOM
  const rawSpan = bMax - bMin + 1;
  const maxSafeBars = Math.max(T * 4, barRows + 16, 4096);
  const bRel = new Int32Array(T);
  let nB = rawSpan;
  if (rawSpan > maxSafeBars) {
    // Remap distinct bar indices densely in sorted order if hostile gap encountered
    const uniq = Array.from(new Set(bidx)).sort((a, b) => a - b);
    const map = new Map<number, number>();
    for (let i = 0; i < uniq.length; i++) map.set(uniq[i], i);
    for (let t = 0; t < T; t++) bRel[t] = map.get(bidx[t]) ?? 0;
    nB = uniq.length;
  } else {
    for (let t = 0; t < T; t++) bRel[t] = Math.max(0, bidx[t] - bMin);
  }

  const bCnt = new Float32Array(nB);
  for (let t = 0; t < T; t++) bCnt[bRel[t]] += 1;
  for (let b = 0; b < nB; b++) if (bCnt[b] < 1) bCnt[b] = 1;

  const cBar = new Float32Array(C * nB);
  const cBarC = new Float32Array(C * nB);
  const bSum = new Float64Array(nB);
  for (let c = 0; c < C; c++) {
    bSum.fill(0);
    const offT = c * T;
    for (let t = 0; t < T; t++) bSum[bRel[t]] += tmp[offT + t];
    const offB = c * nB;
    let barRowSum = 0;
    for (let b = 0; b < nB; b++) {
      const val = Math.fround(bSum[b] / bCnt[b]);
      cBar[offB + b] = val;
      barRowSum += val;
    }
    const barMean = Math.fround(barRowSum / nB);
    for (let b = 0; b < nB; b++) cBarC[offB + b] = Math.fround(cBar[offB + b] - barMean);
  }

  let bOrig: Int32Array | null = null;
  if (hasBf) {
    bOrig = new Int32Array(nB);
    const lastBar = barRows - 1;
    for (let b = 0; b < nB; b++) {
      const idx = b + bMin;
      bOrig[b] = idx < 0 ? 0 : idx > lastBar ? lastBar : idx;
    }
  }

  // 4. Score-Salience-Weighted Winsorized LOO Consensus (deconfounded from DC)
  const wBt = new Float32Array(T);
  let wBtSum = 0;
  for (let t = 0; t < T; t++) {
    const f35 = readBf(t, 35);
    const f35Cl = f35 < 0 ? 0 : f35 > 1 ? 1 : f35;
    const f26Flag = readBf(t, 26) > 0.2 ? 1.2 : 0;
    const w = Math.fround(1.0 + 1.4 * isCad[t] + 1.4 * isClm[t] + f35Cl + f26Flag);
    wBt[t] = w;
    wBtSum += w;
  }
  const wBtMean = Math.fround(Math.max(1e-6, wBtSum / T));
  const wBtSq = new Float32Array(T);
  for (let t = 0; t < T; t++) wBtSq[t] = Math.fround(Math.sqrt(wBt[t] / wBtMean));

  let wBrSq: Float32Array | null = null;
  if (hasBf && bOrig !== null) {
    const wBr = new Float32Array(nB);
    let wBrSum = 0;
    for (let b = 0; b < nB; b++) {
      const bo = bOrig[b];
      const w = Math.fround(
        1.0 +
          (readBarF(bo, 104) >= 0.85 ? 1.4 : 0) +
          (readBarF(bo, 105) >= 0.85 ? 1.4 : 0),
      );
      wBr[b] = w;
      wBrSum += w;
    }
    const wBrMean = Math.fround(Math.max(1e-6, wBrSum / nB));
    wBrSq = new Float32Array(nB);
    for (let b = 0; b < nB; b++) wBrSq[b] = Math.fround(Math.sqrt(wBr[b] / wBrMean));
  }

  const { corr: bc, negRms: bl } = looWinsor(cBarC, C, nB, wBrSq);
  const { corr: tc } = looWinsor(tmpC, C, T, wBtSq);
  const { corr: cc } = looWinsor(clmC, C, T, wBtSq);

  const zBc = zScore(orth(bc, tMean));
  const zBl = zScore(orth(bl, tMean));
  const sBarShape = new Float64Array(C);
  for (let c = 0; c < C; c++) sBarShape[c] = zBc[c] + zBl[c];
  const sTmpShape = orth(tc, tMean);
  const sClmShape = orth(cc, tMean);

  // 5. Beat + Bar Structural Agogic Contrast
  const bfCol = (col: number): Float64Array => {
    const arr = new Float64Array(T);
    for (let t = 0; t < T; t++) arr[t] = readBf(t, col);
    return zScore(arr);
  };
  const z39 = bfCol(39);
  const z50 = bfCol(50);
  const z54 = bfCol(54);
  const z30 = bfCol(30);
  const z53 = bfCol(53);
  const z1 = bfCol(1);
  const z26 = bfCol(26);
  const agBt = new Float64Array(T);
  let agBtSum = 0;
  for (let t = 0; t < T; t++) {
    const v = z39[t] + z50[t] + z54[t] - z30[t] - z53[t] - z1[t] - z26[t];
    agBt[t] = v;
    agBtSum += v;
  }
  const agBtMean = agBtSum / T;
  let agBtVar = 0;
  for (let t = 0; t < T; t++) {
    const d = agBt[t] - agBtMean;
    agBtVar += d * d;
  }
  const agBtSd = Math.sqrt(agBtVar / T);
  let sAgBt: Float64Array = new Float64Array(C);
  if (agBtSd > 1e-6) {
    const agBtN = new Float32Array(T);
    for (let t = 0; t < T; t++) agBtN[t] = Math.fround(agBt[t] / agBtSd);
    const rawAg = new Float64Array(C);
    for (let c = 0; c < C; c++) {
      const off = c * T;
      let acc = 0;
      for (let t = 0; t < T; t++) acc += tmpC[off + t] * agBtN[t];
      rawAg[c] = acc / T;
    }
    sAgBt = orth(rawAg, tMean);
  }

  let sAgBr: Float64Array = new Float64Array(C);
  if (hasBf && bOrig !== null) {
    const barCol = (col: number): Float64Array => {
      const arr = new Float64Array(nB);
      for (let b = 0; b < nB; b++) arr[b] = readBarF(bOrig[b], col);
      return zScore(arr);
    };
    const b105 = barCol(105);
    const b67 = barCol(67);
    const b103 = barCol(103);
    const b98 = barCol(98);
    const agBr = new Float64Array(nB);
    let agBrSum = 0;
    for (let b = 0; b < nB; b++) {
      const v = b105[b] + b67[b] + b103[b] - b98[b];
      agBr[b] = v;
      agBrSum += v;
    }
    const agBrMean = agBrSum / nB;
    let agBrVar = 0;
    for (let b = 0; b < nB; b++) {
      const d = agBr[b] - agBrMean;
      agBrVar += d * d;
    }
    const agBrSd = Math.sqrt(agBrVar / nB);
    if (agBrSd > 1e-6) {
      const agBrN = new Float32Array(nB);
      for (let b = 0; b < nB; b++) agBrN[b] = Math.fround(agBr[b] / agBrSd);
      const rawAg = new Float64Array(C);
      for (let c = 0; c < C; c++) {
        const off = c * nB;
        let acc = 0;
        for (let b = 0; b < nB; b++) acc += cBarC[off + b] * agBrN[b];
        rawAg[c] = acc / nB;
      }
      sAgBr = orth(rawAg, tMean);
    }
  }

  // 6. Rubato amplitude band-pass calibration
  const tStd = new Float64Array(C);
  for (let c = 0; c < C; c++) {
    const off = c * T;
    const mu = tMean[c];
    let v = 0;
    for (let t = 0; t < T; t++) {
      const d = tmp[off + t] - mu;
      v += d * d;
    }
    tStd[c] = Math.sqrt(v / T);
  }
  const medStd = medianOf(tStd);
  const rawAmp = new Float64Array(C);
  for (let c = 0; c < C; c++) {
    const r = tStd[c] / (medStd + 1e-6);
    const pLo = Math.max(0, 0.94 - r);
    const pHi = Math.max(0, r - 1.08);
    rawAmp[c] = -Math.abs(r - 1.0) - 0.55 * pLo * pLo - 0.55 * pHi * pHi;
  }
  const sAmp = orth(rawAmp, tMean);

  // 7. Micro-tempo spike rejection + spline continuity + un-z-scored saturation guard
  const sSpline = new Float64Array(C);
  const sSpike = new Float64Array(C);
  if (T >= 3) {
    const L1 = T - 1;
    const k98 = Math.max(0, Math.min(L1 - 1, Math.floor(0.98 * (L1 - 1))));
    const dt1 = new Float32Array(L1);
    const half = Math.fround(0.5);
    const gapThresh = Math.fround(0.14);
    for (let c = 0; c < C; c++) {
      const off = c * T;
      let gapAcc = 0;
      for (let t = 0; t < L1; t++) {
        const left = Math.fround(tmp[off + t] + Math.fround(half * slp[off + t]));
        const right = Math.fround(tmp[off + t + 1] - Math.fround(half * slp[off + t + 1]));
        const gap = Math.abs(Math.fround(left - right));
        if (gap > gapThresh) gapAcc += Math.fround(gap - gapThresh);
        dt1[t] = Math.abs(Math.fround(tmp[off + t + 1] - tmp[off + t]));
      }
      sSpline[c] = -gapAcc / L1;
      dt1.sort();
      sSpike[c] = -dt1[k98] / (tStd[c] + 1e-5);
    }
  }

  const satPen = new Float64Array(C);
  const lim = Math.fround(1.25);
  const negLim = Math.fround(-1.25);
  for (let c = 0; c < C; c++) {
    const off = c * T;
    let acc = 0;
    for (let t = 0; t < T; t++) {
      const v = tmp[off + t];
      if (v < negLim) acc += Math.fround(negLim - v);
      if (v > lim) acc += Math.fround(v - lim);
    }
    satPen[c] = 6.0 * (acc / T);
  }

  // Final weighted combination
  const zTdcEq = zScore(sTdcEq);
  const zClmEq = zScore(sClmEq);
  const zClmShape = zScore(sClmShape);
  const zBarShape = zScore(sBarShape);
  const zTmpShape = zScore(sTmpShape);
  const zAgBt = zScore(sAgBt);
  const zAgBr = zScore(sAgBr);
  const zAmp = zScore(sAmp);
  const zSpike = zScore(sSpike);
  const zSpline = zScore(sSpline);

  const scoresF64 = new Float64Array(C);
  const scores = new Float32Array(C);
  let bestIdx = 0;
  let bestScore = -Infinity;
  for (let c = 0; c < C; c++) {
    const raw =
      0.58 * zTdcEq[c] +
      0.48 * zClmEq[c] +
      0.24 * zClmShape[c] +
      0.28 * zBarShape[c] +
      0.12 * zTmpShape[c] +
      0.25 * zAgBt[c] +
      0.16 * zAgBr[c] +
      0.22 * zAmp[c] +
      0.15 * zSpike[c] +
      0.10 * zSpline[c] -
      satPen[c];
    const clean = Number.isFinite(raw) ? raw : 0;
    scoresF64[c] = clean;
    scores[c] = clean;
    if (clean > bestScore) {
      bestScore = clean;
      bestIdx = c;
    }
  }

  return {
    scores,
    scoresF64,
    bestIdx,
    breakdown: {
      tempoDcEq: sTdcEq,
      climaxAnchorEq: sClmEq,
      climaxShape: sClmShape,
      barShape: sBarShape,
      tempoShape: sTmpShape,
      beatAgogic: sAgBt,
      barAgogic: sAgBr,
      rubatoAmp: sAmp,
      microSpike: sSpike,
      splineCont: sSpline,
      saturationPenalty: satPen,
    },
  };
}
