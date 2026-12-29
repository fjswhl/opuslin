/**
 * Pure-TypeScript DSP front-end for Transkun 2.0:
 * - Exact 4096-point radix-2 FFT (norm='ortho') across the 6 learned windows (Hann + 5 Gaussians)
 * - Exact sparse torchaudio Mel filterbank (229 bins, 30..8000 Hz @ 44.1 kHz)
 * - Per-chunk frame gain normalization + log-mel scaling matching `transkun.Util.MelSpectrum`.
 */

import { getRadix2FftPlan } from '../fft';

export interface TranskunDspJson {
  fs: number;
  hopSize: number;
  windowSize: number;
  segmentSizeInSecond: number;
  segmentHopSizeInSecond: number;
  nMels: number;
  nChannels: number;
  nFrames: number;
  eps: number;
  targetMidiPitch: number[];
  winsShape: [number, number];
  winsF32B64: string;
  melBins: Array<[number, number[]]>;
}

export interface TranskunDspTables {
  fs: number;
  hopSize: number;
  windowSize: number;
  segmentSizeInSecond: number;
  segmentHopSizeInSecond: number;
  nMels: number;
  nChannels: number;
  nFrames: number;
  eps: number;
  logEps: number;
  negLogEpsInv: number;
  targetMidiPitch: number[];
  /** [nChannels * windowSize] row-major float32 */
  wins: Float32Array;
  melStart: Int32Array;
  melLen: Int32Array;
  melOffset: Int32Array;
  melWeights: Float32Array;
}

const FFT_N = 4096;
const FFT_HALF = FFT_N / 2 + 1; // 2049
const FFT_PLAN = getRadix2FftPlan(FFT_N);

// Reusable scratch buffers across computeTranskunMelChunk calls (single-threaded worker)
const scratchRe = new Float32Array(FFT_N);
const scratchIm = new Float32Array(FFT_N);
const scratchPowerA = new Float32Array(FFT_HALF);
const scratchPowerB = new Float32Array(FFT_HALF);
let scratchPadded: Float32Array | null = null;
let scratchFrameBuf: Float32Array | null = null;

function decodeBase64Float32(b64: string): Float32Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Float32Array(bytes.buffer);
}

export function buildTranskunDspTables(raw: TranskunDspJson): TranskunDspTables {
  const wins = decodeBase64Float32(raw.winsF32B64);
  const nMels = raw.nMels;
  const melStart = new Int32Array(nMels);
  const melLen = new Int32Array(nMels);
  const melOffset = new Int32Array(nMels);
  let totalW = 0;
  for (let m = 0; m < nMels; m++) totalW += raw.melBins[m][1].length;
  const melWeights = new Float32Array(totalW);
  let cursor = 0;
  for (let m = 0; m < nMels; m++) {
    const [start, vals] = raw.melBins[m];
    melStart[m] = start;
    melLen[m] = vals.length;
    melOffset[m] = cursor;
    for (let k = 0; k < vals.length; k++) melWeights[cursor++] = vals[k];
  }
  const logEps = Math.log(raw.eps);
  return {
    fs: raw.fs,
    hopSize: raw.hopSize,
    windowSize: raw.windowSize,
    segmentSizeInSecond: raw.segmentSizeInSecond,
    segmentHopSizeInSecond: raw.segmentHopSizeInSecond,
    nMels,
    nChannels: raw.nChannels,
    nFrames: raw.nFrames,
    eps: raw.eps,
    logEps,
    negLogEpsInv: 1.0 / -logEps,
    targetMidiPitch: raw.targetMidiPitch,
    wins,
    melStart,
    melLen,
    melOffset,
    melWeights,
  };
}

/**
 * In-place radix-2 complex FFT of length 4096 (single real windowed channel in `re`, `im` zeroed).
 * Writes ortho-normalized power spectrum `(|X[k]|^2) / 4096` for `k = 0..2048` into `powerOut`.
 * Used as a fallback when `nChannels` is odd.
 */
function realFft4096Power(
  frameBuf: Float32Array,
  wins: Float32Array,
  wBase: number,
  re: Float32Array,
  im: Float32Array,
  powerOut: Float32Array,
): void {
  const { bitRev } = FFT_PLAN;
  for (let i = 0; i < FFT_N; i++) {
    re[bitRev[i]] = frameBuf[i] * wins[wBase + i];
    im[i] = 0;
  }

  FFT_PLAN.transformBitReversed(re, im);

  const invN = 1.0 / FFT_N;
  for (let k = 0; k < FFT_HALF; k++) {
    const r = re[k];
    const m = im[k];
    powerOut[k] = (r * r + m * m) * invN;
  }
}

/**
 * Packs two real windowed channels `a[n] = frameBuf[n] * wins[wBaseA + n]` and
 * `b[n] = frameBuf[n] * wins[wBaseB + n]` into one complex signal `z[n] = a[n] + j * b[n]`,
 * runs a single 4096-point radix-2 FFT, and separates both ortho-normalized power spectra
 * `(|A[k]|^2) / 4096` and `(|B[k]|^2) / 4096` for `k = 0..2048` via Hermitian symmetry.
 */
function dualRealFft4096Power(
  frameBuf: Float32Array,
  wins: Float32Array,
  wBaseA: number,
  wBaseB: number,
  re: Float32Array,
  im: Float32Array,
  powerAOut: Float32Array,
  powerBOut: Float32Array,
): void {
  const { bitRev } = FFT_PLAN;
  for (let i = 0; i < FFT_N; i++) {
    const x = frameBuf[i];
    const bi = bitRev[i];
    re[bi] = x * wins[wBaseA + i];
    im[bi] = x * wins[wBaseB + i];
  }

  FFT_PLAN.transformBitReversed(re, im);

  const invN = 1.0 / FFT_N;
  const quarterInvN = 0.25 * invN;
  const nyq = FFT_N >> 1; // 2048

  // DC (k = 0) and Nyquist (k = 2048) bins are purely real for both real inputs
  const r0 = re[0];
  const i0 = im[0];
  powerAOut[0] = r0 * r0 * invN;
  powerBOut[0] = i0 * i0 * invN;

  const rNyq = re[nyq];
  const iNyq = im[nyq];
  powerAOut[nyq] = rNyq * rNyq * invN;
  powerBOut[nyq] = iNyq * iNyq * invN;

  for (let k = 1; k < nyq; k++) {
    const m = FFT_N - k;
    const rk = re[k];
    const ik = im[k];
    const rm = re[m];
    const imM = im[m];
    const aRe = rk + rm;
    const aIm = ik - imM;
    const bRe = ik + imM;
    const bIm = rm - rk;
    powerAOut[k] = (aRe * aRe + aIm * aIm) * quarterInvN;
    powerBOut[k] = (bRe * bRe + bIm * bIm) * quarterInvN;
  }
}

/**
 * Computes exact Transkun log-mel input tensor `[1, nFrames, nMels, nChannels]`
 * for a 16-second mono 44.1 kHz audio slice (`length === ceil(16 * 44100) = 705600`).
 */
export function computeTranskunMelChunk(
  slice44k: Float32Array,
  dsp: TranskunDspTables,
): Float32Array {
  const { hopSize, windowSize, nFrames, nMels, nChannels, wins, eps, logEps, negLogEpsInv } = dsp;
  const lPad = windowSize >> 1; // 2048
  const paddedLen = (nFrames - 1) * hopSize + windowSize;

  if (scratchPadded === null || scratchPadded.length !== paddedLen) {
    scratchPadded = new Float32Array(paddedLen);
  } else {
    scratchPadded.fill(0, 0, lPad);
    scratchPadded.fill(0, lPad + slice44k.length, paddedLen);
  }
  const padded = scratchPadded;
  padded.set(slice44k, lPad);

  // Exact PyTorch frame-level mean & unbiased std across all [nFrames, windowSize] elements,
  // computed in a single pass over `paddedLen` using each sample's frame overlap count.
  const totalElems = nFrames * windowSize;
  let sum = 0;
  let sumSq = 0;
  const lastFrame = nFrames - 1;
  for (let i = 0; i < paddedLen; i++) {
    const fMin = i < windowSize ? 0 : Math.floor((i - windowSize + hopSize) / hopSize);
    const fMax = Math.min(lastFrame, Math.floor(i / hopSize));
    const count = fMax - fMin + 1;
    if (count > 0) {
      const v = padded[i];
      sum += v * count;
      sumSq += v * v * count;
    }
  }
  const mean = sum / totalElems;
  const variance = Math.max(0, (sumSq - sum * mean) / (totalElems - 1));
  const invStd = 1.0 / (Math.sqrt(variance) + 1e-8);

  const out = new Float32Array(nFrames * nMels * nChannels);
  if (scratchFrameBuf === null || scratchFrameBuf.length !== windowSize) {
    scratchFrameBuf = new Float32Array(windowSize);
  }
  const frameBuf = scratchFrameBuf;
  const re = scratchRe;
  const im = scratchIm;
  const powerA = scratchPowerA;
  const powerB = scratchPowerB;

  const { melStart, melLen, melOffset, melWeights } = dsp;

  for (let f = 0; f < nFrames; f++) {
    const base = f * hopSize;
    for (let j = 0; j < windowSize; j++) {
      frameBuf[j] = (padded[base + j] - mean) * invStd;
    }
    const frameOutBase = f * nMels * nChannels;

    for (let ch = 0; ch < nChannels; ch += 2) {
      if (ch + 1 < nChannels) {
        dualRealFft4096Power(
          frameBuf,
          wins,
          ch * windowSize,
          (ch + 1) * windowSize,
          re,
          im,
          powerA,
          powerB,
        );

        for (let m = 0; m < nMels; m++) {
          const s0 = melStart[m];
          const len = melLen[m];
          const wOff = melOffset[m];
          let accA = 0;
          let accB = 0;
          for (let k = 0; k < len; k++) {
            const w = melWeights[wOff + k];
            accA += powerA[s0 + k] * w;
            accB += powerB[s0 + k] * w;
          }
          const outIdx = frameOutBase + m * nChannels + ch;
          out[outIdx] = (Math.log(accA + eps) - logEps) * negLogEpsInv;
          out[outIdx + 1] = (Math.log(accB + eps) - logEps) * negLogEpsInv;
        }
      } else {
        realFft4096Power(frameBuf, wins, ch * windowSize, re, im, powerA);

        for (let m = 0; m < nMels; m++) {
          const s0 = melStart[m];
          const len = melLen[m];
          const wOff = melOffset[m];
          let acc = 0;
          for (let k = 0; k < len; k++) {
            acc += powerA[s0 + k] * melWeights[wOff + k];
          }
          out[frameOutBase + m * nChannels + ch] = (Math.log(acc + eps) - logEps) * negLogEpsInv;
        }
      }
    }
  }

  return out;
}
