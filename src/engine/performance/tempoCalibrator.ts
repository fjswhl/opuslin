/**
 * OpuslinTempoCalibrator — Uncertainty-Aware Human Concert Tempo Calibrator.
 *
 * Runs a compact 5-model W8 heteroscedastic Residual MLP ensemble (~90 KB, loaded
 * exclusively inside the lazy performance worker = 0 bytes in PWA core bundle!)
 * on a 128-dim 100% BPM-blind musical fingerprint extracted from `features` ([N, 80])
 * and `barFeatures` ([M, 36]).
 *
 * Rescues mis-tagged open-source MusicXML scores (e.g. a Chopin Waltz tagged at
 * 110 BPM instead of concert ~165-180 BPM) while strictly preserving printed
 * metronome markings, multi-tempo movements, and slow/fast tempo directions.
 */
import { OPUSLIN_V4_BAR_FEATURE_DIM, OPUSLIN_V4_FEATURE_DIM } from './opuslinPerformerV4';
import { TEMPO_CALIBRATOR_B64, TEMPO_CALIBRATOR_MANIFEST } from './tempoCalibratorWeights';
import type { ModelScore } from './types';

const NOTE_MEAN_COLS: readonly number[] = Array.from({ length: 80 }, (_, i) => i).filter((i) => i !== 28);
const NOTE_STD_COLS: readonly number[] = [0, 16, 17, 18, 25, 29, 30, 34, 45, 48, 77, 78];
const BAR_MEAN_COLS: readonly number[] = [
  4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
  21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35,
];
const DUR_BIN_EDGES: readonly number[] = [0.18, 0.32, 0.60, 0.88, 1.30, 2.30, 3.60];
export const TEMPO_FEAT_DIM = 128;

interface W8Linear {
  n: number;
  k: number;
  w: Int8Array;
  s: Float32Array;
  b: Float32Array;
}
interface LayerNormParams {
  g: Float32Array;
  b: Float32Array;
}
interface DecodedMember {
  inProj: W8Linear;
  ln1: LayerNormParams;
  fc1: W8Linear;
  ln2: LayerNormParams;
  fc2: W8Linear;
  ln3: LayerNormParams;
  head: W8Linear;
}
interface DecodedEnsemble {
  mean: Float32Array;
  std: Float32Array;
  sigmaScale: number;
  members: DecodedMember[];
}

let cachedEnsemble: DecodedEnsemble | null = null;

function decodeBase64(b64: string): Uint8Array {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  const buf = (globalThis as { Buffer?: { from(s: string, enc: string): Uint8Array } }).Buffer!.from(b64, 'base64');
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

function getEnsemble(): DecodedEnsemble {
  if (cachedEnsemble) return cachedEnsemble;
  const raw = decodeBase64(TEMPO_CALIBRATOR_B64);
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);

  const f32 = (off: number, len: number) => new Float32Array(ab, off, len);
  const i8 = (off: number, len: number) => new Int8Array(ab, off, len);
  const lin = (d: { n: number; k: number; w: number; s: number; b: number }): W8Linear => ({
    n: d.n,
    k: d.k,
    w: i8(d.w, d.n * d.k),
    s: f32(d.s, d.n),
    b: f32(d.b, d.n),
  });
  const ln = (d: { g: number; b: number }, dim: number): LayerNormParams => ({
    g: f32(d.g, dim),
    b: f32(d.b, dim),
  });

  const m = TEMPO_CALIBRATOR_MANIFEST;
  cachedEnsemble = {
    mean: f32(m.mean_off, TEMPO_FEAT_DIM),
    std: f32(m.std_off, TEMPO_FEAT_DIM),
    sigmaScale: m.sigma_scale,
    members: m.models.map((md) => ({
      inProj: lin(md.in_proj),
      ln1: ln(md.ln1, md.in_proj.n),
      fc1: lin(md.fc1),
      ln2: ln(md.ln2, md.fc1.n),
      fc2: lin(md.fc2),
      ln3: ln(md.ln3, md.fc2.n),
      head: lin(md.head),
    })),
  };
  return cachedEnsemble;
}

function matvecW8(l: W8Linear, x: Float32Array, out: Float32Array): void {
  const { n, k, w, s, b } = l;
  const inv127 = 1 / 127;
  for (let o = 0; o < n; o++) {
    let acc = 0;
    const row = o * k;
    for (let i = 0; i < k; i++) acc += w[row + i] * x[i];
    out[o] = acc * inv127 * s[o] + b[o];
  }
}

function layerNormSilu(x: Float32Array, p: LayerNormParams): void {
  const n = x.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += x[i];
  mean /= n;
  let v = 0;
  for (let i = 0; i < n; i++) {
    const d = x[i] - mean;
    v += d * d;
  }
  const inv = 1 / Math.sqrt(v / n + 1e-5);
  for (let i = 0; i < n; i++) {
    const h = (x[i] - mean) * inv * p.g[i] + p.b[i];
    x[i] = h / (1 + Math.exp(-h));
  }
}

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
  const ens = getEnsemble();
  const xn = new Float32Array(TEMPO_FEAT_DIM);
  for (let i = 0; i < TEMPO_FEAT_DIM; i++) {
    xn[i] = (fp[i] - ens.mean[i]) / ens.std[i];
  }

  const K = ens.members.length;
  const mus = new Float32Array(K);
  let muMean = 0;
  let varAl = 0;

  const h1 = new Float32Array(64);
  const hRes = new Float32Array(64);
  const h2 = new Float32Array(48);
  const headOut = new Float32Array(2);

  for (let m = 0; m < K; m++) {
    const net = ens.members[m];
    matvecW8(net.inProj, xn, h1);
    layerNormSilu(h1, net.ln1);

    matvecW8(net.fc1, h1, hRes);
    layerNormSilu(hRes, net.ln2);
    for (let i = 0; i < 64; i++) hRes[i] += h1[i];

    matvecW8(net.fc2, hRes, h2);
    layerNormSilu(h2, net.ln3);

    matvecW8(net.head, h2, headOut);
    const mu = headOut[0];
    const sig = 0.12 + 0.55 / (1 + Math.exp(-headOut[1]));
    mus[m] = mu;
    muMean += mu;
    varAl += sig * sig;
  }

  muMean /= K;
  varAl /= K;
  let varEp = 0;
  for (let m = 0; m < K; m++) {
    const d = mus[m] - muMean;
    varEp += d * d;
  }
  varEp /= K;
  const sigmaOct = Math.sqrt(varEp + varAl) * ens.sigmaScale;
  return {
    muLog2: muMean,
    predBpm: 100 * Math.pow(2, muMean),
    sigmaOct,
  };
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
 * Conservatively calibrates grossly mis-tagged open-source score tempos
 * (never overrides explicit printed metronomes, multi-tempo movements, or
 * contradicting slow/fast tempo markings).
 */
export function calibrateConcertTempo(
  score: ModelScore,
  features80: Float32Array,
  barFeatures36: Float32Array,
  nBars: number,
): TempoCalibrationResult {
  const n = score.notes.length;
  const bpms = new Float64Array(n);
  let minBpm = Infinity;
  let maxBpm = 0;
  let sumTempoAbs = 0;
  for (let i = 0; i < n; i++) {
    const b = Math.max(25, Math.min(320, score.notes[i].bpm || 100));
    bpms[i] = b;
    if (b < minBpm) minBpm = b;
    if (b > maxBpm) maxBpm = b;
    sumTempoAbs += features80[i * OPUSLIN_V4_FEATURE_DIM + 48];
  }
  bpms.sort();
  const scoreMedBpm = n ? bpms[n >> 1] : 100;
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
  // Guard 2: Multi-tempo movements (e.g. Grave intro -> Allegro) stay untouched
  if (minBpm > 0 && maxBpm / minBpm > 1.75) return noOp();

  const fp = extractTempoFingerprint(features80, n, barFeatures36, nBars);
  const { muLog2, predBpm, sigmaOct } = predictConcertTempoFromFingerprint(fp);
  const scoreLog2 = Math.log2(scoreMedBpm / 100);
  const diff = muLog2 - scoreLog2; // > 0 means score is slower than human concert tempo
  const z = Math.abs(diff) / Math.max(0.14, sigmaOct);

  // Guard 3: Never contradict explicit slow/fast written tempo directions
  if (meanTempoAbs <= -0.30 && diff > 0) return noOp(predBpm, sigmaOct, z);
  if (meanTempoAbs >= 0.45 && diff < 0) return noOp(predBpm, sigmaOct, z);

  // Guard 4: Sparse contemplative pieces (e.g. Satie Gymnopedies, slow chorales with almost no
  // fast subdivisions and < 6.5 notes/bar) can legitimately be played slowly — never speed them up!
  const notesPerBar = n / Math.max(1, nBars);
  const fastSubdivFrac = fp[120] + fp[121] + fp[122]; // written dur < 0.60q (32nd, 16th, 8th)
  if (diff > 0 && scoreMedBpm <= 85 && notesPerBar < 6.5 && fastSubdivFrac < 0.14) {
    return noOp(predBpm, sigmaOct, z);
  }

  // Guard 5: High-confidence gross-outlier trigger (>= 37% off AND |z| >= 1.48 AND sigma <= 0.38)
  if (sigmaOct > 0.38 || Math.abs(diff) < 0.45 || z < 1.48) {
    return noOp(predBpm, sigmaOct, z);
  }

  // Smooth conservative 72% blend toward human concert distribution, bounded [0.64x, 1.56x]
  const rawScale = Math.pow(2, 0.72 * diff);
  const scale = Math.max(0.64, Math.min(1.56, rawScale));
  return {
    applied: Math.abs(scale - 1) >= 0.08,
    scale,
    scoreMedBpm,
    predBpm,
    sigmaOct,
    zScore: z,
  };
}
