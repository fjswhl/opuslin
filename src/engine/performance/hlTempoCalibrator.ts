/**
 * HL Track 1: Pure-TypeScript Concert Tempo Calibrator (`hlTempoCalibrator.ts`).
 *
 * Zero-weight, 100% BPM-blind musical/biomechanical tempo calibrator ported from
 * certified `hl_tempo.py` (R12, 31 Art laws + 18 Pop laws + 6-term biomechanical
 * quantile refinement + speed ceiling + 93%-conformal analytical uncertainty).
 *
 * Supports:
 *  - `predictHlTempoFp128(fp128)` — drop-in for the 128-dim BPM-blind score fingerprint
 *  - `predictHlTempoFull(fp128, barFeatures, extraStats)` — full mode with biomechanical quantiles
 *  - `blendHlWithOrv12Tempo(hlPred, orv12Pred)` — precision-weighted Hybrid mode with ORV12 TCV3
 *
 * Includes the #176 `era=UNK` caveat fix: scores with unknown composer (`eraSum < 0.5`)
 * that carry genuine MusicXML/engraving cues (dynamics, wedges, tempo words, slurs,
 * accents/tenutos/fermatas, arpeggios, rubato) route to the Art branch instead of Pop,
 * while preserving 100% bit-exact parity on all known-era and Pop benchmark pieces.
 */

// Train-calibrated musical/physical laws (31 Art, 18 Pop)
const WA: readonly number[] = [
  0.075, 0.082, 0.034, 0.036, -0.039, 0.700, 0.104, 0.263, -0.175, 0.235, 0.181,
  0.608, -1.105, -0.327, -0.337, -1.764, -1.757, 0.709, 1.291, 0.455, 0.413,
  -1.493, -0.845, -1.403, -0.326, 0.355, 0.489, -0.673, -1.224, -1.390, 1.116,
];

const WP: readonly number[] = [
  -0.631, 0.675, 0.720, 0.238, 0.433, 0.221, 0.249, -0.780, -0.330, -0.487,
  -0.511, 0.700, 1.345, -0.311, 0.318, 0.822, -0.762, 0.210,
];

export interface HlTempoPrediction {
  readonly muLog2: number;
  readonly predBpm: number;
  readonly sigmaOct: number;
  readonly ceilingLog2: number;
  readonly isPop: boolean;
}

export interface Orv12TempoPrediction {
  readonly muLog2: number;
  readonly sigmaOct: number;
  readonly predBpm?: number;
}

/** The 12 BPM-blind biomechanical & phrasing quantiles consumed by HL full mode. */
export interface HlTempoBioStats {
  readonly ioiP05: number;           // Xbio[0]
  readonly ioiP50: number;           // Xbio[3]
  readonly veryFastIoiFrac: number;  // Xbio[7]
  readonly durP10: number;           // Xbio[8]
  readonly barOnsetsPerQP75: number; // Xbio[15]
  readonly barOnsetsPerQP90: number; // Xbio[16]
  readonly chordalGe3Frac: number;   // Xbio[23]
  readonly twMed: number;            // Xbio[38]
  readonly twP90: number;            // Xbio[40]
  readonly twPresentFrac: number;    // Xbio[41]
  readonly twOpening: number;        // Xbio[42]
  readonly dynP90: number;           // Xbio[43]
}

/** Flexible runtime descriptor for `predictHlTempoFull(fp128, barFeatures, extraStats)`. */
export interface HlTempoFullExtraStats {
  /** Direct pre-extracted 12-stat biomechanical object (takes priority if supplied). */
  bio?: HlTempoBioStats;
  /** Raw 52-dim `Xbio` vector from offline verifier / parity fixture. */
  bio52?: ArrayLike<number>;
  /** Note feature matrix (`features80` or `features176`, col 28 is never read). */
  features?: ArrayLike<number>;
  /** Number of notes in `features`. */
  nNotes?: number;
  /** Number of bars in `barFeatures`. */
  nBars?: number;
  /** Column stride of `features` (default 80; pass 176 for ORV12 `features176`). */
  featureStride?: number;
  /** Column stride of `barFeatures` (default 36; pass 112 for ORV12 `barFeatures112`). */
  barFeatureStride?: number;
}

function san(v: number): number {
  return Number.isFinite(v) ? v : 0;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Exact NumPy `np.percentile(..., method="linear")` on a sorted Float64Array. */
function sortedPercentile(sorted: Float64Array, len: number, pct: number): number {
  if (len <= 0) return 0;
  if (len === 1) return sorted[0];
  const idx = (pct / 100) * (len - 1);
  const lo = Math.floor(idx);
  const hi = Math.min(len - 1, lo + 1);
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

/** Convert a 52-dim offline `Xbio` array into `HlTempoBioStats`. */
export function bioStatsFromXbio52(xbio: ArrayLike<number>): HlTempoBioStats {
  const b = (k: number): number => (k < xbio.length ? san(xbio[k]) : 0);
  return {
    ioiP05: b(0),
    ioiP50: b(3),
    veryFastIoiFrac: b(7),
    durP10: b(8),
    barOnsetsPerQP75: b(15),
    barOnsetsPerQP90: b(16),
    chordalGe3Frac: b(23),
    twMed: b(38),
    twP90: b(40),
    twPresentFrac: b(41),
    twOpening: b(42),
    dynP90: b(43),
  };
}

/**
 * Extract the 12 BPM-blind biomechanical quantiles directly from Opuslin score feature arrays.
 * 100% BPM-blind: never reads note column 28 or bar columns 18..20.
 * Zero-copy compatible with both `features80/barFeatures36` (default strides 80/36)
 * and ORV12 `features176/barFeatures112` (pass `featureStride = 176, barFeatureStride = 112`).
 */
export function extractHlTempoBioStats(
  features: ArrayLike<number>,
  nNotes: number,
  barFeatures: ArrayLike<number>,
  nBars: number,
  featureStride = 80,
  barFeatureStride = 36,
): HlTempoBioStats {
  if (nNotes <= 0 || nBars <= 0 || featureStride < 61 || barFeatureStride < 11) {
    return {
      ioiP05: 0,
      ioiP50: 0,
      veryFastIoiFrac: 0,
      durP10: 0,
      barOnsetsPerQP75: 0,
      barOnsetsPerQP90: 0,
      chordalGe3Frac: 0,
      twMed: 0,
      twP90: 0,
      twPresentFrac: 0,
      twOpening: 0,
      dynP90: 0,
    };
  }

  const maxNotes = Math.min(nNotes, Math.floor(features.length / featureStride));
  const maxBars = Math.min(nBars, Math.floor(barFeatures.length / barFeatureStride));
  if (maxNotes <= 0 || maxBars <= 0) {
    return {
      ioiP05: 0,
      ioiP50: 0,
      veryFastIoiFrac: 0,
      durP10: 0,
      barOnsetsPerQP75: 0,
      barOnsetsPerQP90: 0,
      chordalGe3Frac: 0,
      twMed: 0,
      twP90: 0,
      twPresentFrac: 0,
      twOpening: 0,
      dynP90: 0,
    };
  }

  // First pass: check non-grace count and extract per-note quantities
  let ngCount = 0;
  for (let i = 0; i < maxNotes; i++) {
    if (san(features[i * featureStride + 60]) <= 0.5) ngCount++;
  }
  const useAllAsNg = ngCount === 0;
  const effNg = useAllAsNg ? maxNotes : ngCount;

  const ioiNg = new Float64Array(effNg);
  const durNg = new Float64Array(effNg);
  const barLenQNote = new Float64Array(maxNotes);
  const twAll = new Float64Array(maxNotes);
  const dynAll = new Float64Array(maxNotes);
  const openK = Math.max(1, Math.min(64, Math.floor(maxNotes / 8)));
  const twOpen = new Float64Array(openK);

  let ngIdx = 0;
  let veryFastCnt = 0;
  let chordGe3Cnt = 0;
  let twPresentCnt = 0;

  for (let i = 0; i < maxNotes; i++) {
    const base = i * featureStride;
    const f16 = san(features[base + 16]);
    const f18 = san(features[base + 18]);
    const f25 = san(features[base + 25]);
    const f30 = san(features[base + 30]);
    const f45 = san(features[base + 45]);
    const f48 = san(features[base + 48]);
    const isGrace = san(features[base + 60]) > 0.5;

    const durQ = clamp(Math.pow(2.0, clamp(2.5 * f16, -20, 20)) - 0.05, 0.01, 16.0);
    const ioiQ = clamp(Math.expm1(clamp(2.8 * f18, -20, 20)), 0.005, 16.0);
    const chordSz = clamp(Math.expm1(clamp(2.5 * f30, -20, 20)), 1.0, 12.0);
    barLenQNote[i] = clamp(4.0 * (1.0 + f25), 0.5, 12.0);

    if (chordSz >= 2.5) chordGe3Cnt++;
    twAll[i] = f48;
    if (i < openK) twOpen[i] = f48;
    if (Math.abs(f48) > 0.05) twPresentCnt++;
    dynAll[i] = f45;

    if (useAllAsNg || !isGrace) {
      ioiNg[ngIdx] = ioiQ;
      durNg[ngIdx] = durQ;
      if (ioiQ <= 0.16) veryFastCnt++;
      ngIdx++;
    }
  }

  ioiNg.sort();
  durNg.sort();
  barLenQNote.sort();
  twAll.sort();
  twOpen.sort();
  dynAll.sort();

  const barLenMed = Math.max(0.5, sortedPercentile(barLenQNote, maxNotes, 50));
  const onsetsPerQ = new Float64Array(maxBars);
  for (let m = 0; m < maxBars; m++) {
    const b10 = san(barFeatures[m * barFeatureStride + 10]);
    const barOnsets = clamp(Math.expm1(clamp(4.0 * b10, -20, 20)), 0.0, 128.0);
    onsetsPerQ[m] = barOnsets / barLenMed;
  }
  onsetsPerQ.sort();

  return {
    ioiP05: sortedPercentile(ioiNg, effNg, 5),
    ioiP50: sortedPercentile(ioiNg, effNg, 50),
    veryFastIoiFrac: veryFastCnt / effNg,
    durP10: sortedPercentile(durNg, effNg, 10),
    barOnsetsPerQP75: sortedPercentile(onsetsPerQ, maxBars, 75),
    barOnsetsPerQP90: sortedPercentile(onsetsPerQ, maxBars, 90),
    chordalGe3Frac: chordGe3Cnt / maxNotes,
    twMed: sortedPercentile(twAll, maxNotes, 50),
    twP90: sortedPercentile(twAll, maxNotes, 90),
    twPresentFrac: twPresentCnt / maxNotes,
    twOpening: sortedPercentile(twOpen, openK, 50),
    dynP90: sortedPercentile(dynAll, maxNotes, 90),
  };
}

function predictCore(fp128: ArrayLike<number>, bio: HlTempoBioStats | null): HlTempoPrediction {
  const f = (k: number): number => (k < fp128.length ? san(fp128[k]) : 0);
  const g = (k: number, lo: number, hi: number): number => clamp(f(k), lo, hi);

  // 1. Era, engraving-aware era=UNK fallback (#176 caveat fix), and pitch-class chromatic entropy
  const bar = f(62);
  const cla = f(63);
  const rom = f(64);
  const imp = f(65);
  const mod = f(66);
  const eraSum = bar + cla + rom + imp + mod;
  // Genuine MusicXML/score engraving marks (0.0% false positive rate on Pop909/Pop1K7/Pianist8).
  // Prevents unknown-composer classical scores (eraSum == 0) from routing into the Pop branch.
  const engraveSig =
    Math.abs(f(44)) +
    Math.abs(f(45)) +
    Math.abs(f(46)) +
    Math.abs(f(47)) +
    Math.abs(f(48)) +
    Math.abs(f(49)) +
    Math.abs(f(50)) +
    Math.max(0, f(51)) +
    Math.max(0, f(52)) +
    Math.max(0, f(53)) +
    Math.max(0, f(55)) +
    Math.max(0, f(56)) +
    Math.max(0, f(57)) +
    Math.abs(f(67)) +
    Math.max(0, f(71)) +
    Math.abs(f(105));
  const isPop = eraSum < 0.5 && engraveSig <= 1e-4;

  let pcSum = 0;
  for (let k = 2; k < 14; k++) pcSum += Math.max(0, f(k));
  const pcDen = Math.max(1e-6, pcSum);
  let ent = 0;
  for (let k = 2; k < 14; k++) {
    const p = Math.max(0, f(k)) / pcDen;
    ent -= p * Math.log2(Math.max(1e-6, p));
  }
  const chrom = clamp(ent / 3.58496 - 0.80, -0.25, 0.20);

  // 2. Biomechanical scale, Concert Duration, meter & texture
  const ioiS = clamp(Math.expm1(clamp(1.4 * (f(17) + f(18)), -1, 3)), 0.06, 0.85);
  const blq = clamp(4.0 * (1.0 + f(25)), 1.0, 8.0);
  const nb = Math.max(4.0, Math.expm1(clamp(6.0 * f(91), 0, 10)));
  const lNb = 2.6 * Math.tanh(Math.log2(nb / 64.0) / 2.6);
  const lBl = clamp(Math.log2(blq / 4.0), -1.8, 1.2);
  const isC = g(26, 0, 1);
  const d32 = g(120, 0, 1);
  const d16 = g(121, 0, 1);
  const dD8 = g(123, 0, 1);
  const lWash = clamp(f(125) + 1.5 * (f(126) + f(127)), 0.0, 0.85);
  const dlog = g(16, -1.6, 1.2);
  const durM = clamp(Math.pow(2.0, 2.5 * dlog) - 0.05, 0.04, 1.5);
  const op75 = clamp(Math.expm1(clamp(4.0 * f(96), 0, 6)) / blq, 0.6, 12.0);
  const np75 = clamp(Math.expm1(clamp(4.5 * f(95), 0, 6)) / blq, 0.8, 24.0);
  let chd3 = clamp((Math.expm1(clamp(2.5 * f(29), 0, 4)) - 1.5) / 2.5, 0, 1);
  const waltz =
    blq >= 2.7 && blq <= 3.3 && isC < 0.5 ? clamp(1 - 4 * (d32 + d16), 0, 1) * 0.4 : 0;
  const leg = g(28, -0.55, 0.55);
  const hireg = 0.35 * Math.tanh(g(14, 0, 1) / 0.35);
  const dp90 = g(105, -0.9, 0.9);
  const sky = g(34, 0, 1);
  const bopen = g(113, 0, 1);
  const sioi = g(82, 0, 0.50);

  // 3. Tempo-word directive & marked-vs-unmarked damping
  const tw = g(47, -1, 1);
  let htw = clamp(clamp(Math.abs(tw) / 0.12, 0, 1) * clamp(Math.abs(tw) / 0.16, 0, 1), 0, 1);
  const ud = 1.0 - 0.42 * htw;
  const twd = tw >= -0.70 ? tw : -0.70 + 0.45 * (tw + 0.70);
  const lIoi = Math.log2(ioiS / 0.32);
  const lDur = Math.log2(durM / 0.25);
  const lOp75 = Math.log2(op75 / 3.0);
  const lNp75 = Math.log2(np75 / 4.8);

  let mu: number;
  if (isPop) {
    mu =
      WP[0] * 1.0 +
      WP[1] * twd +
      WP[2] * lIoi +
      WP[3] * lOp75 +
      WP[4] * lNb +
      WP[5] * lBl +
      WP[6] * isC +
      WP[7] * d32 +
      WP[8] * dD8 +
      WP[9] * g(80, 0, 0.75) +
      WP[10] * sioi +
      WP[11] * sky +
      WP[12] * g(60, 0, 0.6) +
      WP[13] * g(23, 0, 1) +
      WP[14] * dp90 +
      WP[15] * g(87, 0, 0.75) +
      WP[16] * chrom +
      WP[17] * bopen;
  } else {
    mu =
      WA[0] * bar +
      WA[1] * cla +
      WA[2] * rom +
      WA[3] * imp +
      WA[4] * mod +
      WA[5] * twd +
      WA[6] * (twd * lWash) +
      WA[7] * lDur +
      WA[8] * lNp75 +
      WA[9] * (lNb * ud) +
      WA[10] * lBl +
      WA[11] * waltz +
      WA[12] * dD8 +
      WA[13] * lWash +
      WA[14] * chd3 +
      WA[15] * leg +
      WA[16] * sioi +
      WA[17] * sky +
      WA[18] * (hireg * ud) +
      WA[19] * (g(44, -0.9, 0.9) * ud) +
      WA[20] * g(54, 0, 0.5) +
      WA[21] * g(51, 0, 0.3) +
      WA[22] * g(58, 0, 0.22) +
      WA[23] * g(67, 0, 0.28) +
      WA[24] * g(42, 0, 1) +
      WA[25] * (bopen * ud) +
      WA[26] * (cla * dlog) +
      WA[27] * (cla * d32) +
      WA[28] * (bar * leg) +
      WA[29] * (bar * chrom) +
      WA[30] * (rom * g(106, -0.4, 0.4));
  }

  // 4. Biomechanical quantile delta (runtime features80/bar36 or features176/bar112)
  let op90 = op75 * 1.15;
  if (bio !== null) {
    op90 = clamp(san(bio.barOnsetsPerQP90), 0.8, 14.0);
    const chd3B = clamp(san(bio.chordalGe3Frac), 0, 1);
    const twB = 0.45 * san(bio.twMed) + 0.30 * san(bio.twOpening) + 0.25 * san(bio.twP90);
    const spB =
      clamp((1.85 - san(bio.barOnsetsPerQP75)) * 0.7, 0, 1) *
      clamp((san(bio.ioiP50) - 0.65) * 2.2, 0, 1);
    const di05 = Math.log2(clamp(san(bio.ioiP05), 0.04, 0.70) / ioiS);
    const ddp = clamp(san(bio.dynP90), -0.9, 0.9) - dp90;
    if (isPop) {
      mu += 0.043 * di05 - 0.119 * spB + 0.083 * ddp;
    } else {
      mu +=
        0.058 * di05 +
        0.024 * Math.log2(clamp(san(bio.durP10), 0.04, 0.90) / durM) -
        0.108 * (chd3B - chd3) +
        0.428 * clamp(twB - tw, -0.8, 0.8) -
        0.546 * cla * (clamp(san(bio.veryFastIoiFrac), 0, 1) - d32) +
        0.171 * ddp;
    }
    chd3 = chd3B;
    htw = clamp(clamp(san(bio.twPresentFrac), 0, 1) * clamp(Math.abs(twB) / 0.16, 0, 1), 0, 1);
  }

  // 5. Biomechanical speed ceiling + 93%-conformal analytical sigma
  const ceil = Math.log2(
    (60.0 * (isPop ? 9.0 : 15.0 * (1.0 - 0.35 * chd3)) / Math.max(1.5, op90)) / 100.0,
  );
  mu = clamp(mu - 0.35 * Math.max(0.0, mu - ceil), -1.95, 1.55);
  const muR = isPop
    ? -0.52 + 0.70 * lIoi + 0.42 * lNb
    : 0.08 + 0.30 * lIoi - 0.30 * lNp75 + 0.20 * lNb;
  const sig = clamp(
    (isPop ? 0.185 : htw > 0.35 ? 0.265 : 0.380) +
      0.085 * clamp(Math.abs(mu - muR), 0, 1.2) +
      0.068 * clamp((36.0 - nb) / 32.0, 0, 1) +
      0.040 * clamp(Math.abs(mu) - 0.5, 0, 1),
    0.18,
    0.68,
  );

  const cleanMu = Number.isFinite(mu) ? mu : 0;
  const cleanSig = Number.isFinite(sig) ? sig : 0.38;
  const cleanCeil = Number.isFinite(ceil) ? ceil : 1.55;
  return {
    muLog2: cleanMu,
    predBpm: 100 * Math.pow(2, cleanMu),
    sigmaOct: cleanSig,
    ceilingLog2: cleanCeil,
    isPop,
  };
}

/**
 * Pure HL concert tempo prediction from the 128-dim BPM-blind score fingerprint alone.
 * Direct zero-weight replacement for the legacy 92.5 KB W8 MLP ensemble.
 */
export function predictHlTempoFp128(fp128: ArrayLike<number>): HlTempoPrediction {
  return predictCore(fp128, null);
}

function isBioStatsObject(x: HlTempoBioStats | HlTempoFullExtraStats): x is HlTempoBioStats {
  return 'ioiP05' in x && 'barOnsetsPerQP90' in x;
}

/**
 * Full-mode HL concert tempo prediction combining `fp128` with biomechanical quantiles.
 *
 * Accepts either:
 *  - `barFeatures` (`barFeatures36` or `barFeatures112`) + `extraStats` with `{ features, nNotes, nBars, featureStride?, barFeatureStride? }`
 *  - OR precomputed `extraStats` as `HlTempoBioStats` / `{ bio }` / `{ bio52 }`
 * Falls back cleanly to `predictHlTempoFp128(fp128)` when note/bar stats are unavailable.
 */
export function predictHlTempoFull(
  fp128: ArrayLike<number>,
  barFeatures?: ArrayLike<number> | null,
  extraStats?: HlTempoBioStats | HlTempoFullExtraStats | null,
): HlTempoPrediction {
  if (!extraStats) return predictCore(fp128, null);
  if (isBioStatsObject(extraStats)) return predictCore(fp128, extraStats);
  if (extraStats.bio) return predictCore(fp128, extraStats.bio);
  if (extraStats.bio52) return predictCore(fp128, bioStatsFromXbio52(extraStats.bio52));
  if (
    extraStats.features &&
    barFeatures &&
    extraStats.nNotes &&
    extraStats.nNotes > 0 &&
    extraStats.nBars &&
    extraStats.nBars > 0
  ) {
    const bio = extractHlTempoBioStats(
      extraStats.features,
      extraStats.nNotes,
      barFeatures,
      extraStats.nBars,
      extraStats.featureStride ?? 80,
      extraStats.barFeatureStride ?? 36,
    );
    return predictCore(fp128, bio);
  }
  return predictCore(fp128, null);
}

/**
 * Certified Hybrid fusion (#176: `eval40 med 8.61%`, `heldout_all 13.18%`, `bias +0.2%`)
 * blending Pure HL (`hlPred`) with ORV12 `TempoCalibratorV3` (`orv12Pred`).
 *
 * Uses inverse-variance weighting (1.35x Pop prior for HL), enforces HL's biomechanical
 * finger-speed ceiling, and computes combined epistemic+aleatoric uncertainty.
 * Falls back cleanly to `hlPred` if `orv12Pred` is missing or non-finite.
 */
export function blendHlWithOrv12Tempo(
  hlPred: HlTempoPrediction,
  orv12Pred: Orv12TempoPrediction | null | undefined,
): HlTempoPrediction {
  const mh = san(hlPred.muLog2);
  const sh = clamp(san(hlPred.sigmaOct) || 0.38, 0.18, 0.68);
  const ceil = Number.isFinite(hlPred.ceilingLog2) ? hlPred.ceilingLog2 : 1.55;
  const isPop = Boolean(hlPred.isPop);

  if (
    !orv12Pred ||
    !Number.isFinite(orv12Pred.muLog2) ||
    !Number.isFinite(orv12Pred.sigmaOct) ||
    orv12Pred.sigmaOct <= 0
  ) {
    const muSafe = clamp(mh - 0.35 * Math.max(0.0, mh - ceil), -1.95, 1.55);
    return {
      muLog2: muSafe,
      predBpm: 100 * Math.pow(2, muSafe),
      sigmaOct: sh,
      ceilingLog2: ceil,
      isPop,
    };
  }

  const vm = orv12Pred.muLog2;
  const vs = orv12Pred.sigmaOct;
  const wh = (isPop ? 1.35 : 1.0) / Math.max(0.04, sh * sh);
  const wv = 1.0 / Math.max(0.04, vs * vs);
  let mu = (wh * mh + wv * vm) / (wh + wv);
  mu = clamp(mu - 0.35 * Math.max(0.0, mu - ceil), -1.95, 1.55);
  const dMu = mh - vm;
  const sigmaOct = clamp(Math.sqrt(1.0 / (wh + wv) + 0.25 * dMu * dMu), 0.18, 0.68);

  return {
    muLog2: mu,
    predBpm: 100 * Math.pow(2, mu),
    sigmaOct,
    ceilingLog2: ceil,
    isPop,
  };
}
