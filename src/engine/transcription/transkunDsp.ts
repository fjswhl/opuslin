/**
 * Pure-TypeScript DSP front-end for Transkun 2.0:
 * - Exact 4096-point radix-2 FFT (norm='ortho') across the 6 learned windows (Hann + 5 Gaussians)
 * - Exact sparse torchaudio Mel filterbank (229 bins, 30..8000 Hz @ 44.1 kHz)
 * - Per-chunk frame gain normalization + log-mel scaling matching `transkun.Util.MelSpectrum`.
 */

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

// Precomputed radix-2 Cooley-Tukey tables for N=4096
const bitRev = new Uint16Array(FFT_N);
const twCos = new Float32Array(FFT_N / 2);
const twSin = new Float32Array(FFT_N / 2);

(function initFftTables() {
  const bits = 12; // log2(4096)
  for (let i = 0; i < FFT_N; i++) {
    let x = i;
    let r = 0;
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    bitRev[i] = r;
  }
  for (let i = 0; i < FFT_N / 2; i++) {
    const angle = (-2 * Math.PI * i) / FFT_N;
    twCos[i] = Math.cos(angle);
    twSin[i] = Math.sin(angle);
  }
})();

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
 * In-place radix-2 complex FFT of length 4096 (input is real in `re`, `im` zeroed).
 * Writes ortho-normalized power spectrum `(|X[k]|^2) / 4096` for `k = 0..2048` into `powerOut`.
 */
function realFft4096Power(
  input: Float32Array,
  re: Float32Array,
  im: Float32Array,
  powerOut: Float32Array,
): void {
  for (let i = 0; i < FFT_N; i++) {
    re[bitRev[i]] = input[i];
    im[i] = 0;
  }

  for (let size = 2; size <= FFT_N; size <<= 1) {
    const half = size >> 1;
    const step = FFT_N / size;
    for (let i = 0; i < FFT_N; i += size) {
      let twIdx = 0;
      for (let j = 0; j < half; j++) {
        const u = i + j;
        const v = u + half;
        const wr = twCos[twIdx];
        const wi = twSin[twIdx];
        twIdx += step;

        const tr = wr * re[v] - wi * im[v];
        const ti = wr * im[v] + wi * re[v];
        re[v] = re[u] - tr;
        im[v] = im[u] - ti;
        re[u] += tr;
        im[u] += ti;
      }
    }
  }

  const invN = 1.0 / FFT_N;
  for (let k = 0; k < FFT_HALF; k++) {
    const r = re[k];
    const m = im[k];
    powerOut[k] = (r * r + m * m) * invN;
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
  const padded = new Float32Array(paddedLen);
  padded.set(slice44k, lPad);

  // Exact PyTorch frame-level mean & unbiased std across all [nFrames, windowSize] elements
  const totalElems = nFrames * windowSize;
  let sum = 0;
  let sumSq = 0;
  for (let f = 0; f < nFrames; f++) {
    const base = f * hopSize;
    for (let j = 0; j < windowSize; j++) {
      const v = padded[base + j];
      sum += v;
      sumSq += v * v;
    }
  }
  const mean = sum / totalElems;
  const variance = Math.max(0, (sumSq - sum * mean) / (totalElems - 1));
  const invStd = 1.0 / (Math.sqrt(variance) + 1e-8);

  const out = new Float32Array(nFrames * nMels * nChannels);
  const frameBuf = new Float32Array(windowSize);
  const winBuf = new Float32Array(windowSize);
  const re = new Float32Array(FFT_N);
  const im = new Float32Array(FFT_N);
  const power = new Float32Array(FFT_HALF);

  const { melStart, melLen, melOffset, melWeights } = dsp;

  for (let f = 0; f < nFrames; f++) {
    const base = f * hopSize;
    for (let j = 0; j < windowSize; j++) {
      frameBuf[j] = (padded[base + j] - mean) * invStd;
    }
    const frameOutBase = f * nMels * nChannels;

    for (let ch = 0; ch < nChannels; ch++) {
      const wBase = ch * windowSize;
      for (let j = 0; j < windowSize; j++) {
        winBuf[j] = frameBuf[j] * wins[wBase + j];
      }
      realFft4096Power(winBuf, re, im, power);

      for (let m = 0; m < nMels; m++) {
        const s0 = melStart[m];
        const len = melLen[m];
        const wOff = melOffset[m];
        let acc = 0;
        for (let k = 0; k < len; k++) {
          acc += power[s0 + k] * melWeights[wOff + k];
        }
        out[frameOutBase + m * nChannels + ch] = (Math.log(acc + eps) - logEps) * negLogEpsInv;
      }
    }
  }

  return out;
}
