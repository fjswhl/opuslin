/**
 * Stage 2 Real-Time Causal Streaming Neural Piano Acoustic Frontend (`OpuslinStreamCRNN`).
 *
 * Bit-for-bit matched to `scripts/score-follow/train/stream_features.py`:
 *   - 22,050 Hz mono, 512-sample hop (23.22 ms frame step)
 *   - 2-channel causal 2048-pt FFT (asymmetric 2048-sample pitch window + right-aligned 512-sample attack window)
 *   - 192-bin L2-normalized log-semitone triangular filterbank (2 bins/semitone, MIDI 20.5..116.0)
 *   - 1-variable causal online loudness normalization (~60 dB invariance without boosting silence)
 *   - Stateful 1-frame ONNX inference (`x_win: [1, 2, 5, 192]` + `h_in: [2, 1, 256]`) ->
 *     calibrated 88-key `onset88`, `frame88`, and `pianoActivity` probabilities in < 1-2 ms on WASM CPU!
 */

import type { AcousticObservation } from './types';

export const NEURAL_SAMPLE_RATE = 22050;
export const NEURAL_HOP_SIZE = 512; // 23.22 ms @ 22,050 Hz
const N_FFT = 2048;
const HALF_BINS = (N_FFT >> 1) + 1; // 1025
const LONG_SAMPLES = 2048;
const SHORT_SAMPLES = 512;
const N_FREQ_BINS = 192;
const MIDI_START = 20.5;
const BINS_PER_SEMI = 2;
const LOG_C = 60.0;
const AGC_TARGET_RMS = 0.08;
const AGC_FLOOR_RMS = 0.0015;
const AGC_ALPHA_UP = 0.08;
const AGC_ALPHA_DOWN = 0.004;
const CONV_TIME_CTX = 5;
const GRU_LAYERS = 2;
const GRU_HIDDEN = 256;
const NUM_KEYS = 88;
const MIN_MIDI = 21;

/** Minimal runtime-agnostic ONNX inference runner (implemented by both onnxruntime-web and onnxruntime-node). */
export interface NeuralStepRunner {
  runStep(
    xWin: Float32Array,
    hIn: Float32Array,
  ): Promise<{
    onsetProb: Float32Array;
    frameProb: Float32Array;
    activityProb: number;
    hOut: Float32Array;
  }>;
  dispose?(): void;
}

interface Radix2Plan {
  bitRev: Uint16Array;
  cos: Float32Array;
  sin: Float32Array;
}

const FFT_PLAN: Radix2Plan = (() => {
  const bits = 11; // log2(2048)
  const bitRev = new Uint16Array(N_FFT);
  for (let i = 0; i < N_FFT; i++) {
    let x = i;
    let r = 0;
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    bitRev[i] = r;
  }
  const cos = new Float32Array(N_FFT >> 1);
  const sin = new Float32Array(N_FFT >> 1);
  for (let i = 0; i < (N_FFT >> 1); i++) {
    const a = (-2 * Math.PI * i) / N_FFT;
    cos[i] = Math.cos(a);
    sin[i] = Math.sin(a);
  }
  return { bitRev, cos, sin };
})();

function makeAsymmetricHann(length: number, peakFrac: number): Float32Array {
  const win = new Float32Array(length);
  const peakIdx = Math.max(1, Math.min(length - 2, Math.round((length - 1) * peakFrac)));
  for (let i = 0; i <= peakIdx; i++) {
    win[i] = 0.5 * (1 - Math.cos((Math.PI * i) / peakIdx));
  }
  for (let i = peakIdx + 1; i < length; i++) {
    win[i] = 0.5 * (1 + Math.cos((Math.PI * (i - peakIdx)) / (length - 1 - peakIdx)));
  }
  return win;
}

const WIN_LONG = makeAsymmetricHann(LONG_SAMPLES, 0.72);
const WIN_SHORT = (() => {
  const active = makeAsymmetricHann(SHORT_SAMPLES, 0.5);
  const full = new Float32Array(N_FFT);
  full.set(active, N_FFT - SHORT_SAMPLES);
  return full;
})();

interface SparseFilterbank {
  binStart: Int32Array;
  binLen: Int32Array;
  weightOffset: Int32Array;
  weights: Float32Array;
}

const LOG_SEMI_FB: SparseFilterbank = (() => {
  const binHz = NEURAL_SAMPLE_RATE / N_FFT;
  const binStart = new Int32Array(N_FREQ_BINS);
  const binLen = new Int32Array(N_FREQ_BINS);
  const weightOffset = new Int32Array(N_FREQ_BINS);
  const allWeights: number[] = [];

  for (let m = 0; m < N_FREQ_BINS; m++) {
    const midiC = MIDI_START + m / BINS_PER_SEMI;
    const fc = 440 * Math.pow(2, (midiC - 69) / 12);
    const fLo = 440 * Math.pow(2, (midiC - 0.75 - 69) / 12);
    const fHi = 440 * Math.pow(2, (midiC + 0.75 - 69) / 12);

    const cBin = fc / binHz;
    let lo = Math.max(1, Math.floor(fLo / binHz));
    let hi = Math.min(HALF_BINS - 1, Math.ceil(fHi / binHz));

    if (hi <= lo) {
      lo = Math.max(1, Math.min(HALF_BINS - 2, Math.floor(cBin)));
      hi = Math.min(HALF_BINS - 1, lo + 1);
    }

    binStart[m] = lo;
    weightOffset[m] = allWeights.length;

    const local: number[] = [];
    let sqSum = 0;
    for (let b = lo; b <= hi; b++) {
      const f = b * binHz;
      let w: number;
      if (fHi - fLo < binHz) {
        w = Math.max(0.05, 1 - Math.abs(b - cBin));
      } else if (f <= fc) {
        w = Math.max(0, (f - fLo) / Math.max(1e-6, fc - fLo));
      } else {
        w = Math.max(0, (fHi - f) / Math.max(1e-6, fHi - fc));
      }
      local.push(w);
      sqSum += w * w;
    }
    const invNorm = sqSum > 1e-16 ? 1 / Math.sqrt(sqSum) : 0;
    for (const w of local) allWeights.push(w * invNorm);
    binLen[m] = local.length;
  }

  return {
    binStart,
    binLen,
    weightOffset,
    weights: new Float32Array(allWeights),
  };
})();

function computeFftMag2048(
  ring: Float32Array,
  ringWrite: number,
  win: Float32Array,
  normFactor: number,
  re: Float32Array,
  im: Float32Array,
  magOut: Float32Array,
): void {
  const { bitRev, cos, sin } = FFT_PLAN;
  re.fill(0);
  im.fill(0);
  for (let i = 0; i < N_FFT; i++) {
    const sample = ring[(ringWrite + i) % N_FFT] * win[i];
    re[bitRev[i]] = sample;
  }

  for (let size = 2; size <= N_FFT; size <<= 1) {
    const half = size >> 1;
    const step = N_FFT / size;
    for (let i = 0; i < N_FFT; i += size) {
      let tw = 0;
      for (let j = 0; j < half; j++) {
        const u = i + j;
        const v = u + half;
        const wr = cos[tw];
        const wi = sin[tw];
        tw += step;
        const tr = wr * re[v] - wi * im[v];
        const ti = wr * im[v] + wi * re[v];
        re[v] = re[u] - tr;
        im[v] = im[u] - ti;
        re[u] += tr;
        im[u] += ti;
      }
    }
  }

  for (let k = 0; k < HALF_BINS; k++) {
    magOut[k] = Math.hypot(re[k], im[k]) * normFactor;
  }
}

function projectFilterbank(mag: Float32Array, logScale: number, out: Float32Array, outOffset: number): void {
  const { binStart, binLen, weightOffset, weights } = LOG_SEMI_FB;
  for (let m = 0; m < N_FREQ_BINS; m++) {
    const s0 = binStart[m];
    const len = binLen[m];
    const wOff = weightOffset[m];
    let acc = 0;
    for (let j = 0; j < len; j++) {
      acc += mag[s0 + j] * weights[wOff + j];
    }
    out[outOffset + m] = Math.log1p(acc * logScale);
  }
}

export class NeuralAcousticFrontend {
  readonly sampleRate = NEURAL_SAMPLE_RATE;
  readonly hopSize = NEURAL_HOP_SIZE;

  private readonly runner: NeuralStepRunner;
  private ring = new Float32Array(N_FFT);
  private ringWrite = 0;
  private hopPending = 0;
  private agcRef = 0.05;

  private re = new Float32Array(N_FFT);
  private im = new Float32Array(N_FFT);
  private mag = new Float32Array(HALF_BINS);

  // Rolling 5-frame causal feature tensor [2, 5, 192] (row-major: ch * 5 * 192 + t * 192 + f)
  private xWin = new Float32Array(2 * CONV_TIME_CTX * N_FREQ_BINS);
  private hState = new Float32Array(GRU_LAYERS * GRU_HIDDEN);

  constructor(runner: NeuralStepRunner) {
    this.runner = runner;
  }

  reset(): void {
    this.ring.fill(0);
    this.ringWrite = 0;
    this.hopPending = 0;
    this.agcRef = 0.05;
    this.xWin.fill(0);
    this.hState.fill(0);
  }

  dispose(): void {
    this.runner.dispose?.();
  }

  /** Extract the newest causal 2-channel frame into `xWin` (shifting previous 4 frames left by 1). */
  private pushFeatureFrame(hopRms: number): number {
    if (hopRms > this.agcRef) {
      this.agcRef = this.agcRef * (1 - AGC_ALPHA_UP) + hopRms * AGC_ALPHA_UP;
    } else {
      this.agcRef = Math.max(AGC_FLOOR_RMS, this.agcRef * (1 - AGC_ALPHA_DOWN) + hopRms * AGC_ALPHA_DOWN);
    }
    const scale = Math.min(50.0, Math.max(0.25, AGC_TARGET_RMS / Math.max(AGC_FLOOR_RMS, this.agcRef)));
    const logScale = LOG_C * scale;

    // Shift both channels left by 1 frame inside [2, 5, 192]
    const chStride = CONV_TIME_CTX * N_FREQ_BINS;
    this.xWin.copyWithin(0, N_FREQ_BINS, chStride);
    this.xWin.copyWithin(chStride, chStride + N_FREQ_BINS, 2 * chStride);

    // Channel 0: Long pitch window
    computeFftMag2048(this.ring, this.ringWrite, WIN_LONG, 2.0 / LONG_SAMPLES, this.re, this.im, this.mag);
    projectFilterbank(this.mag, logScale, this.xWin, (CONV_TIME_CTX - 1) * N_FREQ_BINS);

    // Channel 1: Short right-aligned transient window
    computeFftMag2048(this.ring, this.ringWrite, WIN_SHORT, 2.0 / SHORT_SAMPLES, this.re, this.im, this.mag);
    projectFilterbank(this.mag, logScale, this.xWin, chStride + (CONV_TIME_CTX - 1) * N_FREQ_BINS);

    return scale;
  }

  /** Feed raw 22.05 kHz mono PCM and run 1-frame stateful ONNX inference per completed 512-sample hop. */
  async processSamplesAsync(pcm: Float32Array, startTimeSec: number): Promise<AcousticObservation[]> {
    const out: AcousticObservation[] = [];

    for (let i = 0; i < pcm.length; i++) {
      this.ring[this.ringWrite] = pcm[i];
      this.ringWrite = (this.ringWrite + 1) % N_FFT;
      this.hopPending++;

      if (this.hopPending >= NEURAL_HOP_SIZE) {
        this.hopPending = 0;
        let sq = 0;
        const hopStart = (this.ringWrite - NEURAL_HOP_SIZE + N_FFT) % N_FFT;
        for (let j = 0; j < NEURAL_HOP_SIZE; j++) {
          const s = this.ring[(hopStart + j) % N_FFT];
          sq += s * s;
        }
        const hopRms = Math.sqrt(sq / NEURAL_HOP_SIZE);
        const scale = this.pushFeatureFrame(hopRms);
        const frameTime = startTimeSec + (i + 1) / this.sampleRate;

        const step = await this.runner.runStep(this.xWin, this.hState);
        this.hState.set(step.hOut);

        const onset88 = new Float32Array(step.onsetProb);
        const frame88 = new Float32Array(step.frameProb);
        const activity = step.activityProb;

        let maxOnset = 0;
        let onsetMass = 0;
        let maxFrame = 0;
        const chroma12 = new Float32Array(12);
        for (let k = 0; k < NUM_KEYS; k++) {
          const o = onset88[k];
          const f = frame88[k];
          if (o > maxOnset) maxOnset = o;
          if (o > 0.14) onsetMass += o;
          if (f > maxFrame) maxFrame = f;
          const pc = (MIN_MIDI + k) % 12;
          chroma12[pc] += f + 0.6 * o;
        }
        let cNorm = 0;
        for (let c = 0; c < 12; c++) cNorm += chroma12[c] * chroma12[c];
        if (cNorm > 1e-8) {
          const invC = 1 / Math.sqrt(cNorm);
          for (let c = 0; c < 12; c++) chroma12[c] *= invC;
        }

        const isSilent =
          hopRms < 0.00025 ||
          activity < 0.30 ||
          (activity < 0.50 && maxFrame < 0.25 && maxOnset < 0.25);
        out.push({
          timeSec: frameTime,
          onset88,
          frame88,
          chroma12,
          // Calibrated neural onset strength: peak probability boosted by multi-note chord onset mass
          onsetStrength: isSilent ? 0 : maxOnset * 2.5 + onsetMass * 0.65,
          rms: isSilent ? hopRms : Math.min(1, hopRms * scale),
          pianoActivity: activity,
          tuningCents: 0,
          isSilent,
          isNeural: true,
        });
      }
    }

    return out;
  }
}
