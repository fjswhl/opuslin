/**
 * OpuslinTempoCalibrator — Uncertainty-Aware Human Concert Tempo Calibrator.
 *
 * Uses the zero-weight pure-TypeScript Heuristic Learning engine (`hlTempoCalibrator.ts`,
 * certified Track 1 R12) on a 128-dim 100% BPM-blind musical fingerprint + biomechanical
 * quantiles extracted from `features` ([N, 80]) and `barFeatures` ([M, 36]).
 *
 * Rescues mis-tagged open-source MusicXML scores (e.g. a Chopin Waltz tagged at
 * 110 BPM instead of concert ~165-180 BPM) while strictly preserving printed
 * metronome markings, multi-tempo movements, and slow/fast tempo directions.
 */
import { predictHlTempoFp128, predictHlTempoFull } from './hlTempoCalibrator';
import { OPUSLIN_V4_BAR_FEATURE_DIM, OPUSLIN_V4_FEATURE_DIM } from './rubatoScoreFeatures';
import type { ModelScore } from './types';

const NOTE_MEAN_COLS: readonly number[] = Array.from({ length: 80 }, (_, i) => i).filter(
  (i) => i !== 28,
);
const NOTE_STD_COLS: readonly number[] = [0, 16, 17, 18, 25, 29, 30, 34, 45, 48, 77, 78];
const BAR_MEAN_COLS: readonly number[] = [
  4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33,
  34, 35,
];
const DUR_BIN_EDGES: readonly number[] = [0.18, 0.32, 0.6, 0.88, 1.3, 2.3, 3.6];
export const TEMPO_FEAT_DIM = 128;

/**
 * Exact 1:1 TypeScript mirror of `train_tempo_calibrator.py:extract_tempo_fingerprint`.
 */
export function extractTempoFingerprint(
  features80: Float32Array,
  nNotes: number,
  barFeatures36: Float32Array,
  nBars: number,
): Float32Array {
  const out = new Float32Array(TEMPO_FEAT_DIM);
  if (nNotes <= 0 || nBars <= 0) return out;

  // 1. 79 BPM-blind note means
  for (let i = 0; i < nNotes; i++) {
    const base = i * OPUSLIN_V4_FEATURE_DIM;
    for (let j = 0; j < 79; j++) {
      out[j] += features80[base + NOTE_MEAN_COLS[j]];
    }
  }
  for (let j = 0; j < 79; j++) out[j] /= nNotes;

  // 2. 12 key note stds
  const stdMeans = new Float32Array(12);
  for (let j = 0; j < 12; j++) {
    const c = NOTE_STD_COLS[j];
    stdMeans[j] = out[c < 28 ? c : c - 1];
  }
  const stdAcc = new Float32Array(12);
  for (let i = 0; i < nNotes; i++) {
    const base = i * OPUSLIN_V4_FEATURE_DIM;
    for (let j = 0; j < 12; j++) {
      const d = features80[base + NOTE_STD_COLS[j]] - stdMeans[j];
      stdAcc[j] += d * d;
    }
  }
  for (let j = 0; j < 12; j++) out[79 + j] = Math.sqrt(stdAcc[j] / nNotes);

  // 3. 28 BPM-blind bar means + 1 bar density std
  const barOff = 91;
  for (let m = 0; m < nBars; m++) {
    const base = m * OPUSLIN_V4_BAR_FEATURE_DIM;
    for (let j = 0; j < 28; j++) {
      out[barOff + j] += barFeatures36[base + BAR_MEAN_COLS[j]];
    }
  }
  for (let j = 0; j < 28; j++) out[barOff + j] /= nBars;

  let densVar = 0;
  if (nBars > 1) {
    const densMean = out[barOff + 4]; // BAR_MEAN_COLS[4] === 9
    for (let m = 0; m < nBars; m++) {
      const d = barFeatures36[m * OPUSLIN_V4_BAR_FEATURE_DIM + 9] - densMean;
      densVar += d * d;
    }
    densVar = Math.sqrt(densVar / nBars);
  }
  out[barOff + 28] = densVar;

  // 4. 8-bin written rhythmic duration histogram from col 16
  const histOff = 120;
  for (let i = 0; i < nNotes; i++) {
    const x16 = features80[i * OPUSLIN_V4_FEATURE_DIM + 16];
    const durQ = Math.max(0.01, Math.pow(2, 2.5 * x16) - 0.05);
    let bin = 7;
    for (let k = 0; k < 7; k++) {
      if (durQ < DUR_BIN_EDGES[k]) {
        bin = k;
        break;
      }
    }
    out[histOff + bin] += 1;
  }
  for (let k = 0; k < 8; k++) out[histOff + k] /= nNotes;

  for (let i = 0; i < TEMPO_FEAT_DIM; i++) {
    if (!Number.isFinite(out[i])) out[i] = 0;
  }
  return out;
}

export function predictConcertTempoFromFingerprint(fp: Float32Array): {
  muLog2: number;
  predBpm: number;
  sigmaOct: number;
} {
  const { muLog2, predBpm, sigmaOct } = predictHlTempoFp128(fp);
  return { muLog2, predBpm, sigmaOct };
}

export interface TempoCalibrationResult {
  applied: boolean;
  scale: number; // Multiplier on written BPM (>1 = faster, <1 = slower)
  scoreMedBpm: number;
  predBpm: number;
  sigmaOct: number;
  zScore: number;
}

/**
 * Asymmetrically cap `globalTempoBias` so fast movements (e.g. Presto >= 150 BPM) stay within
 * realistic human concert bounds (positive speedup <= +0.11 log2 ~+8%, negative Presto floor
 * smoothly bounded to -0.16 log2 at >= 165 BPM) and never compound extra speedup on top of a
 * score already faster than its predicted concert tempo. Below 130 BPM, styles keep full `±maxBias`.
 */
export function clampStyledTempoBias(
  rawBias: number,
  maxBias: number,
  effMedBpm?: number,
  predBpm?: number,
  sigmaOct?: number,
): number {
  if (!Number.isFinite(rawBias)) return 0.0;
  if (rawBias <= 0) {
    let negMax = maxBias;
    if (effMedBpm != null && Number.isFinite(effMedBpm) && effMedBpm > 140) {
      // Gently bound extreme slow-style drag on fast Prestos (`<= 140 BPM` keeps full `-maxBias`)
      const fastT = Math.min(1.0, (effMedBpm - 140) / 25);
      negMax = Math.min(negMax, maxBias + fastT * (0.16 - maxBias));
    }
    return Math.max(-negMax, rawBias);
  }

  let posMax = maxBias;
  let damped = rawBias;

  if (effMedBpm != null && Number.isFinite(effMedBpm) && effMedBpm > 130) {
    // Smoothly lower positive ceiling from `maxBias` (at <=130 BPM) to `0.11` (at >=155 BPM)
    const fastT = Math.min(1.0, (effMedBpm - 130) / 25);
    posMax = Math.min(posMax, maxBias + fastT * (0.11 - maxBias));
  }

  // If the effective score tempo is ALREADY faster than the calibrator's concert prediction
  // (confident `sigmaOct <= 0.32`), damp extra upward push so styles never stack speed on fast scores.
  if (
    effMedBpm != null &&
    predBpm != null &&
    Number.isFinite(effMedBpm) &&
    Number.isFinite(predBpm) &&
    predBpm > 20 &&
    effMedBpm > predBpm &&
    (sigmaOct == null || sigmaOct <= 0.32)
  ) {
    const overOct = Math.log2(effMedBpm / predBpm);
    if (effMedBpm >= 135 || overOct >= 0.14) {
      damped = rawBias / (1.0 + 2.2 * overOct);
      posMax = Math.min(posMax, Math.max(0.06, posMax - 0.5 * overOct));
    }
  }

  return Math.min(posMax, damped);
}

/**
 * Conservatively calibrates mis-tagged open-source score tempos:
 *   - Strictly preserves genuine printed metronomes, true multi-tempo movements (`p90/p10 > 1.65`),
 *     and slow contemplative pieces (never accidentally speeds up slow movements!).
 *   - Uses an asymmetric slowdown trigger (`diff <= -0.16 && z >= 0.75 && sigmaOct <= 0.28`) to
 *     gently pull down systematically over-fast open-source scores (e.g. Moonlight 3 at 188 -> ~168 BPM,
 *     Baroque/Romantic over-fast MusicXMLs) while keeping upward speedup guards strict (`>= +0.45`, `z >= 1.48`).
 */
export function calibrateConcertTempo(
  score: ModelScore,
  features80: Float32Array,
  barFeatures36: Float32Array,
  nBars: number,
): TempoCalibrationResult {
  const n = score.notes.length;
  const bpms = new Float64Array(n);
  let sumTempoAbs = 0;
  for (let i = 0; i < n; i++) {
    const b = Math.max(25, Math.min(320, score.notes[i].bpm || 100));
    bpms[i] = b;
    sumTempoAbs += features80[i * OPUSLIN_V4_FEATURE_DIM + 48];
  }
  bpms.sort();
  const scoreMedBpm = n ? bpms[n >> 1] : 100;
  const p10Bpm = n ? bpms[Math.floor((n - 1) * 0.1)] : 100;
  const p90Bpm = n ? bpms[Math.floor((n - 1) * 0.9)] : 100;
  const meanTempoAbs = n ? sumTempoAbs / n : 0;

  const noOp = (predBpm = scoreMedBpm, sigmaOct = 1, zScore = 0): TempoCalibrationResult => ({
    applied: false,
    scale: 1.0,
    scoreMedBpm,
    predBpm,
    sigmaOct,
    zScore,
  });

  // Guard 1: Short fragments or explicit printed metronome mark
  if (n < 64 || nBars < 8 || score.hasMetronome) return noOp();
  // Guard 2: True multi-tempo movements (`p90/p10 > 1.65`) stay untouched,
  // while brief 2-bar Adagio codas or fermata hacks (e.g. Moonlight 3 bar 193) no longer block calibration!
  if (p10Bpm > 0 && p90Bpm / p10Bpm > 1.65) return noOp();

  const fp = extractTempoFingerprint(features80, n, barFeatures36, nBars);
  const { muLog2, predBpm, sigmaOct } = predictHlTempoFull(fp, barFeatures36, {
    features: features80,
    nNotes: n,
    nBars,
  });
  const scoreLog2 = Math.log2(scoreMedBpm / 100);
  const diff = muLog2 - scoreLog2; // > 0 means score is slower than human concert tempo; < 0 means too fast
  const z = Math.abs(diff) / Math.max(0.14, sigmaOct);

  // Guard 3: Never contradict slow tempo words upward; for fast tempo words downward,
  // allow calming an over-fast Allegro/Presto when the neural concert tempo is still brisk (`>= 90 BPM`)!
  if (meanTempoAbs <= -0.3 && diff > 0) return noOp(predBpm, sigmaOct, z);
  if (meanTempoAbs >= 0.45 && diff < 0 && !(predBpm >= 90 && scoreMedBpm > predBpm)) {
    return noOp(predBpm, sigmaOct, z);
  }

  // Guard 4: Sparse contemplative pieces (e.g. Satie Gymnopedies, slow chorales with almost no
  // fast subdivisions and < 6.5 notes/bar) can legitimately be played slowly — never speed them up!
  const notesPerBar = n / Math.max(1, nBars);
  const fastSubdivFrac = fp[120] + fp[121] + fp[122]; // written dur < 0.60q (32nd, 16th, 8th)
  if (diff > 0 && scoreMedBpm <= 85 && notesPerBar < 6.5 && fastSubdivFrac < 0.14) {
    return noOp(predBpm, sigmaOct, z);
  }

  // Guard 5: Asymmetric calibration triggers:
  //   - Speedup (`diff > 0`): strict gross-outlier gate (`>= +0.55` oct, `z >= 1.60`, `sigma <= 0.38`,
  //     and `predBpm >= 105` so slow/lyrical nocturnes are NEVER accidentally rushed!), plus an extreme
  //     >=2x half-speed export rescue (`diff >= 0.98`, `z >= 2.10`, `sigma <= 0.50`, `predBpm >= 100`).
  //   - Slowdown (`diff < 0`): gentle asymmetric gate starting at `diff <= -0.16` & `z >= 0.75`
  //     (when confident `sigmaOct <= 0.34`), plus fast overdriven score rescue (`scoreMedBpm >= 120`,
  //     `sigmaOct <= 0.42`, `absDiff >= 0.38`, `z >= 0.98`), gross-outlier fallback (`sigma <= 0.38`),
  //     and untagged-score default-120 BPM rescue (`|meanTempoAbs| < 0.05`, `absDiff >= 0.42`, `z >= 1.15`).
  let blend = 0.72;
  if (diff >= 0) {
    const isStandardSpeedup = sigmaOct <= 0.38 && diff >= 0.65 && z >= 1.75 && predBpm >= 118;
    const isGrossHalfSpeed = sigmaOct <= 0.5 && diff >= 0.98 && z >= 2.1 && predBpm >= 100;
    if (!isStandardSpeedup && !isGrossHalfSpeed) {
      return noOp(predBpm, sigmaOct, z);
    }
  } else {
    const absDiff = -diff;
    const isGrossSlowdown = sigmaOct <= 0.38 && absDiff >= 0.45 && z >= 1.48;
    const isGentleSlowdown = sigmaOct <= 0.34 && absDiff >= 0.16 && z >= 0.75;
    const isFastOverdrivenSlowdown =
      scoreMedBpm >= 120 && sigmaOct <= 0.42 && absDiff >= 0.38 && z >= 0.98;
    const isUnmarkedFastSlowdown =
      Math.abs(meanTempoAbs) < 0.05 && sigmaOct <= 0.42 && absDiff >= 0.42 && z >= 1.15;
    if (
      !isGrossSlowdown &&
      !isGentleSlowdown &&
      !isFastOverdrivenSlowdown &&
      !isUnmarkedFastSlowdown
    ) {
      return noOp(predBpm, sigmaOct, z);
    }
    const t = Math.max(0, Math.min(1, (absDiff - 0.16) / 0.29));
    blend = 0.62 + 0.22 * t;
  }

  // Guard 6: Subdivision-density anti-half-tempo floor.
  // Dense rapid-subdivision etudes (e.g. Chopin Op.25/1 sextuplets: fp[120] > 0.55 & notesPerBar >= 16)
  // can fool a piece-averaged BPM-blind MLP into half-tempo hallucinations; never slash them below 0.80x!
  const isDenseSubdivEtude = fp[120] > 0.55 && notesPerBar >= 16;
  const minScale = isDenseSubdivEtude ? 0.8 : 0.64;
  const rawScale = Math.pow(2, blend * diff);
  const scale = Math.max(minScale, Math.min(1.56, rawScale));
  const minDelta = diff < 0 ? 0.05 : 0.08;
  return {
    applied: Math.abs(scale - 1) >= minDelta,
    scale,
    scoreMedBpm,
    predBpm,
    sigmaOct,
    zScore: z,
  };
}
