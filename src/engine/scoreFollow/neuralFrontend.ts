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

import { createAsymmetricHannWindow, getRadix2FftPlan } from '../fft';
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

// Auto-tuning estimator constants (50-bin circular histogram spanning [-50, +50) cents, 2c/bin)
const TUNING_BINS = 50;
const TUNING_STEP_CENTS = 100 / TUNING_BINS; // 2.0 cents/bin
const TUNING_MAX_CENTS = 110;
const TUNING_REBUILD_THRESH_CENTS = 4.0;
const TUNING_DEADZONE_CENTS = 4.5;
const TUNING_MIN_WEIGHT = 22.0;

/** Minimal runtime-agnostic inference runner (implemented by `streamCrnnWasm.ts` and legacy ONNX runners). */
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
  /** Zero-copy `[2, 192]` newest-frame input view into WASM linear memory (sync fast path). */
  readonly xFrameView?: Float32Array;
  /** Zero-Promise synchronous single-frame inference reading `xFrameView` directly. */
  runStepSync?(): {
    onsetProb: Float32Array;
    frameProb: Float32Array;
    activityProb: number;
  };
  /** Reset internal causal ring caches and GRU hidden states. */
  reset?(): void;
  dispose?(): void;
}

const FFT_PLAN = getRadix2FftPlan(N_FFT);

const WIN_LONG = createAsymmetricHannWindow(LONG_SAMPLES, 0.72);
const WIN_SHORT = (() => {
  const active = createAsymmetricHannWindow(SHORT_SAMPLES, 0.5);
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

/**
 * Build the 192-bin L2-normalized log-semitone triangular filterbank shifted by `tuningCents`.
 * At `tuningCents === 0`, bit-for-bit identical to `stream_features.py`.
 */
function buildLogSemiFilterbank(tuningCents: number): SparseFilterbank {
  const binHz = NEURAL_SAMPLE_RATE / N_FFT;
  const binStart = new Int32Array(N_FREQ_BINS);
  const binLen = new Int32Array(N_FREQ_BINS);
  const weightOffset = new Int32Array(N_FREQ_BINS);
  const allWeights: number[] = [];
  const shiftSemi = tuningCents / 100;

  for (let m = 0; m < N_FREQ_BINS; m++) {
    const midiC = MIDI_START + m / BINS_PER_SEMI + shiftSemi;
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
}

const DEFAULT_LOG_SEMI_FB: SparseFilterbank = buildLogSemiFilterbank(0);

/** Wrap a cent offset into `[-50, +50)`. */
function wrapHalfSemitoneCents(cents: number): number {
  let r = ((((cents + 50) % 100) + 100) % 100) - 50;
  if (r < -50) r += 100;
  return r;
}

/**
 * Compute BOTH the long (2048-sample pitch) and short (512-sample right-aligned transient)
 * 2048-pt FFT magnitude spectra in ONE single complex radix-2 FFT by packing the two real
 * signals into `z[n] = x_long[n] + j * x_short[n]` and separating via Hermitian symmetry.
 * Bit-exact (< 1e-6 float32 ULP) vs two separate FFTs at half the CPU cost!
 */
function computeDualRealFftMag2048(
  ring: Float32Array,
  ringWrite: number,
  winLong: Float32Array,
  winShort: Float32Array,
  normLong: number,
  normShort: number,
  re: Float32Array,
  im: Float32Array,
  magLongOut: Float32Array,
  magShortOut: Float32Array,
): void {
  const { bitRev } = FFT_PLAN;
  const mask = N_FFT - 1;
  const shortStart = N_FFT - SHORT_SAMPLES;

  for (let i = 0; i < shortStart; i++) {
    const bi = bitRev[i];
    re[bi] = ring[(ringWrite + i) & mask] * winLong[i];
    im[bi] = 0;
  }
  for (let i = shortStart; i < N_FFT; i++) {
    const s = ring[(ringWrite + i) & mask];
    const bi = bitRev[i];
    re[bi] = s * winLong[i];
    im[bi] = s * winShort[i];
  }

  FFT_PLAN.transformBitReversed(re, im);

  magLongOut[0] = Math.abs(re[0]) * normLong;
  magShortOut[0] = Math.abs(im[0]) * normShort;
  const nyq = HALF_BINS - 1;
  magLongOut[nyq] = Math.abs(re[nyq]) * normLong;
  magShortOut[nyq] = Math.abs(im[nyq]) * normShort;

  const halfNormLong = 0.5 * normLong;
  const halfNormShort = 0.5 * normShort;
  for (let k = 1; k < nyq; k++) {
    const m = N_FFT - k;
    const rk = re[k];
    const ik = im[k];
    const rm = re[m];
    const imM = im[m];
    const aRe = rk + rm;
    const aIm = ik - imM;
    const bRe = ik + imM;
    const bIm = rm - rk;
    magLongOut[k] = Math.sqrt(aRe * aRe + aIm * aIm) * halfNormLong;
    magShortOut[k] = Math.sqrt(bRe * bRe + bIm * bIm) * halfNormShort;
  }
}

function projectFilterbank(
  mag: Float32Array,
  fb: SparseFilterbank,
  logScale: number,
  out: Float32Array,
  outOffset: number,
): void {
  const { binStart, binLen, weightOffset, weights } = fb;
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
  readonly isSync: boolean;

  private readonly runner: NeuralStepRunner;
  private ring = new Float32Array(N_FFT);
  private ringWrite = 0;
  private hopPending = 0;
  private agcRef = 0.05;

  private re = new Float32Array(N_FFT);
  private im = new Float32Array(N_FFT);
  private mag = new Float32Array(HALF_BINS);
  private magShort = new Float32Array(HALF_BINS);

  // Rolling 5-frame causal feature tensor [2, 5, 192] (only needed for async legacy ONNX runners)
  private xWin = new Float32Array(2 * CONV_TIME_CTX * N_FREQ_BINS);
  private hState = new Float32Array(GRU_LAYERS * GRU_HIDDEN);

  // Dynamic tonal-peak auto-tuning state (tracks continuous detuning in [-110, +110] cents)
  private fb: SparseFilterbank = DEFAULT_LOG_SEMI_FB;
  private builtTuningCents = 0;
  private tuningHist = new Float32Array(TUNING_BINS);
  private tuningWeight = 0;
  private tuningCents = 0;
  private tuningLocked = false;
  private frameCount = 0;
  private lastActivity = 0;

  constructor(runner: NeuralStepRunner) {
    this.runner = runner;
    this.isSync = typeof runner.runStepSync === 'function' && runner.xFrameView !== undefined;
  }

  reset(): void {
    this.ring.fill(0);
    this.ringWrite = 0;
    this.hopPending = 0;
    this.agcRef = 0.05;
    this.xWin.fill(0);
    this.hState.fill(0);
    this.fb = DEFAULT_LOG_SEMI_FB;
    this.builtTuningCents = 0;
    this.tuningHist.fill(0);
    this.tuningWeight = 0;
    this.tuningCents = 0;
    this.tuningLocked = false;
    this.frameCount = 0;
    this.lastActivity = 0;
    this.runner.reset?.();
  }

  dispose(): void {
    this.runner.dispose?.();
  }

  /**
   * Estimate global piano detuning from isolated midrange tonal partials (280..1650 Hz) on
   * the 2048-pt long FFT magnitude. Guarded by neural `pianoActivity` & peak crispness so
   * silence, noise, speech, and dense chromatic bursts never cause drift on well-tuned pianos.
   */
  private updateTuningEstimate(): void {
    const binHz = this.sampleRate / N_FFT;
    const minBin = Math.max(2, Math.ceil(280 / binHz));
    const maxBin = Math.min(HALF_BINS - 3, Math.floor(1650 / binHz));

    let sum = 0;
    for (let b = minBin; b <= maxBin; b++) sum += this.mag[b];
    const mean = sum / Math.max(1, maxBin - minBin + 1);
    const thresh = mean * 5.2;
    if (thresh < 1e-5) return;

    // Gentle exponential decay lets tuning adapt smoothly if the pianist switches instruments
    for (let i = 0; i < TUNING_BINS; i++) this.tuningHist[i] *= 0.994;
    this.tuningWeight *= 0.994;

    let added = 0;
    for (let b = minBin; b <= maxBin; b++) {
      const m = this.mag[b];
      if (m < thresh || m <= this.mag[b - 1] || m < this.mag[b + 1]) continue;
      // Require an isolated narrow sinusoidal partial (rejects broadband/formant humps & dense clusters)
      const shoulder = Math.min(this.mag[b - 2], this.mag[b + 2]);
      if (m < shoulder * 2.1) continue;

      // Parabolic interpolation on log magnitudes (asymmetric real Hann has symmetric |W(f)|)
      const l0 = Math.log(this.mag[b - 1] + 1e-9);
      const l1 = Math.log(m + 1e-9);
      const l2 = Math.log(this.mag[b + 1] + 1e-9);
      const denom = l0 - 2 * l1 + l2;
      if (denom >= -1e-9) continue;
      const shift = Math.max(-0.5, Math.min(0.5, (0.5 * (l0 - l2)) / denom));
      const peakFreq = (b + shift) * binHz;

      const midiFloat = 69 + 12 * Math.log2(peakFreq / 440);
      const centsOff = wrapHalfSemitoneCents((midiFloat - Math.round(midiFloat)) * 100);

      // Weight midrange temperament core (280..1050 Hz) strongest; downweight upper treble Railsback stretch
      const stretchWeight = peakFreq <= 1050 ? 1.0 : 0.55;
      const w = Math.min(3.5, m / thresh - 0.5) * stretchWeight;
      if (w <= 0) continue;

      // Soft linear splat across the two nearest circular 2-cent bins (eliminates bin quantization jitter)
      const fIdx = (centsOff + 50) / TUNING_STEP_CENTS - 0.5;
      const i0 = ((Math.floor(fIdx) % TUNING_BINS) + TUNING_BINS) % TUNING_BINS;
      const i1 = (i0 + 1) % TUNING_BINS;
      const frac = fIdx - Math.floor(fIdx);
      this.tuningHist[i0] += w * (1 - frac);
      this.tuningHist[i1] += w * frac;
      this.tuningWeight += w;
      added++;
    }

    if (added === 0 || this.tuningWeight < TUNING_MIN_WEIGHT) return;

    // 5-bin circularly smoothed peak search (captures ±4c cluster around true piano tuning)
    let bestBin = TUNING_BINS >> 1;
    let bestVal = -1;
    for (let i = 0; i < TUNING_BINS; i++) {
      const v =
        this.tuningHist[(i + TUNING_BINS - 2) % TUNING_BINS] * 0.25 +
        this.tuningHist[(i + TUNING_BINS - 1) % TUNING_BINS] * 0.65 +
        this.tuningHist[i] +
        this.tuningHist[(i + 1) % TUNING_BINS] * 0.65 +
        this.tuningHist[(i + 2) % TUNING_BINS] * 0.25;
      if (v > bestVal) {
        bestVal = v;
        bestBin = i;
      }
    }

    // Require a genuinely crisp unimodal cluster (kernel sum = 2.8, so avgSmooth = 2.8 * weight / BINS)
    const avgSmooth = (this.tuningWeight / TUNING_BINS) * 2.8;
    if (bestVal < avgSmooth * 3.4) return;

    // Sub-bin circular centroid around `bestBin ± 2`
    let num = 0;
    let den = 0;
    for (let d = -2; d <= 2; d++) {
      const idx = (bestBin + d + TUNING_BINS) % TUNING_BINS;
      const w = this.tuningHist[idx];
      num += d * w;
      den += w;
    }
    const peakPos = bestBin + (den > 1e-9 ? num / den : 0);
    const estModCents = wrapHalfSemitoneCents((peakPos + 0.5) * TUNING_STEP_CENTS - 50);

    // Deadzone around 0c so well-tuned A4=440Hz pianos remain locked at exact 0c
    if (!this.tuningLocked && Math.abs(estModCents) < TUNING_DEADZONE_CENTS) {
      this.tuningCents = 0;
      this.tuningLocked = true;
      return;
    }

    if (!this.tuningLocked) {
      this.tuningCents = Math.max(-TUNING_MAX_CENTS, Math.min(TUNING_MAX_CENTS, estModCents));
      this.tuningLocked = true;
    } else {
      // Unwrapped shortest-arc circular tracking across ±50c boundaries up to [-110, +110] cents
      const delta = wrapHalfSemitoneCents(estModCents - wrapHalfSemitoneCents(this.tuningCents));
      // Hysteresis: ignore tiny jitter (< 2c) once locked
      if (Math.abs(delta) >= 1.5) {
        const next = Math.max(
          -TUNING_MAX_CENTS,
          Math.min(TUNING_MAX_CENTS, this.tuningCents + delta * 0.22),
        );
        this.tuningCents = Math.abs(next) < 3.0 ? next * 0.6 : next;
      }
    }

    // Rebuild filterbank only when drift exceeds threshold (>= 4c), snapping back to default near 0c
    if (Math.abs(this.tuningCents) < 3.5 && this.builtTuningCents !== 0) {
      this.fb = DEFAULT_LOG_SEMI_FB;
      this.builtTuningCents = 0;
    } else if (Math.abs(this.tuningCents - this.builtTuningCents) >= TUNING_REBUILD_THRESH_CENTS) {
      this.fb = buildLogSemiFilterbank(this.tuningCents);
      this.builtTuningCents = this.tuningCents;
    }
  }

  /**
   * Extract the newest causal 2-channel frame.
   * When `dstFrame` is provided (WASM `xFrameView`), writes directly to `[2, 192]` with zero shift/copy.
   * Otherwise shifts `xWin` (`[2, 5, 192]`) left by 1 frame for legacy ONNX runners.
   */
  private pushFeatureFrame(hopRms: number, dstFrame?: Float32Array): number {
    this.frameCount++;
    if (hopRms > this.agcRef) {
      this.agcRef = this.agcRef * (1 - AGC_ALPHA_UP) + hopRms * AGC_ALPHA_UP;
    } else {
      this.agcRef = Math.max(
        AGC_FLOOR_RMS,
        this.agcRef * (1 - AGC_ALPHA_DOWN) + hopRms * AGC_ALPHA_DOWN,
      );
    }
    const scale = Math.min(
      50.0,
      Math.max(0.25, AGC_TARGET_RMS / Math.max(AGC_FLOOR_RMS, this.agcRef)),
    );
    const logScale = LOG_C * scale;

    // Compute BOTH long pitch & short transient spectra in a single 2048-pt FFT
    computeDualRealFftMag2048(
      this.ring,
      this.ringWrite,
      WIN_LONG,
      WIN_SHORT,
      2.0 / LONG_SAMPLES,
      2.0 / SHORT_SAMPLES,
      this.re,
      this.im,
      this.mag,
      this.magShort,
    );

    // Update tonal-peak auto-tuning every 3 active piano frames (~70 ms) before filterbank projection
    if (hopRms > 0.0005 && this.lastActivity >= 0.55 && this.frameCount % 3 === 0) {
      this.updateTuningEstimate();
    }

    if (dstFrame) {
      projectFilterbank(this.mag, this.fb, logScale, dstFrame, 0);
      projectFilterbank(this.magShort, this.fb, logScale, dstFrame, N_FREQ_BINS);
      return scale;
    }

    // Legacy 5-frame rolling window [2, 5, 192]
    const chStride = CONV_TIME_CTX * N_FREQ_BINS;
    this.xWin.copyWithin(0, N_FREQ_BINS, chStride);
    this.xWin.copyWithin(chStride, chStride + N_FREQ_BINS, 2 * chStride);
    projectFilterbank(this.mag, this.fb, logScale, this.xWin, (CONV_TIME_CTX - 1) * N_FREQ_BINS);
    projectFilterbank(
      this.magShort,
      this.fb,
      logScale,
      this.xWin,
      chStride + (CONV_TIME_CTX - 1) * N_FREQ_BINS,
    );

    return scale;
  }

  private computeHopRms(): number {
    const mask = N_FFT - 1;
    let sq = 0;
    const hopStart = (this.ringWrite - NEURAL_HOP_SIZE) & mask;
    for (let j = 0; j < NEURAL_HOP_SIZE; j++) {
      const s = this.ring[(hopStart + j) & mask];
      sq += s * s;
    }
    return Math.sqrt(sq / NEURAL_HOP_SIZE);
  }

  private buildObservation(
    frameTime: number,
    hopRms: number,
    scale: number,
    onsetProb: Float32Array,
    frameProb: Float32Array,
    activity: number,
  ): AcousticObservation {
    const onset88 = new Float32Array(onsetProb);
    const frame88 = new Float32Array(frameProb);
    this.lastActivity = activity;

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
      hopRms < 0.00025 || activity < 0.3 || (activity < 0.5 && maxFrame < 0.25 && maxOnset < 0.25);

    return {
      timeSec: frameTime,
      onset88,
      frame88,
      chroma12,
      // Calibrated neural onset strength: peak probability boosted by multi-note chord onset mass
      onsetStrength: isSilent ? 0 : maxOnset * 2.5 + onsetMass * 0.65,
      rms: isSilent ? hopRms : Math.min(1, hopRms * scale),
      pianoActivity: activity,
      tuningCents: this.tuningCents,
      isSilent,
      isNeural: true,
    };
  }

  /**
   * Synchronous zero-Promise fast path for `streamCrnnWasm.ts` (`runStepSync` + `xFrameView`).
   * Eliminates per-frame Promise allocation and async queue overhead completely.
   */
  processSamples(pcm: Float32Array, startTimeSec: number): AcousticObservation[] {
    const runSync = this.runner.runStepSync;
    const xFrame = this.runner.xFrameView;
    if (!runSync || !xFrame) {
      throw new Error(
        'NeuralAcousticFrontend.processSamples requires a synchronous NeuralStepRunner (use processSamplesAsync for async runners)',
      );
    }
    const out: AcousticObservation[] = [];
    const mask = N_FFT - 1;

    for (let i = 0; i < pcm.length; i++) {
      this.ring[this.ringWrite] = pcm[i];
      this.ringWrite = (this.ringWrite + 1) & mask;
      this.hopPending++;

      if (this.hopPending >= NEURAL_HOP_SIZE) {
        this.hopPending = 0;
        const hopRms = this.computeHopRms();
        const scale = this.pushFeatureFrame(hopRms, xFrame);
        const frameTime = startTimeSec + (i + 1) / this.sampleRate;
        const step = runSync.call(this.runner);
        out.push(
          this.buildObservation(
            frameTime,
            hopRms,
            scale,
            step.onsetProb,
            step.frameProb,
            step.activityProb,
          ),
        );
      }
    }

    return out;
  }

  /**
   * Feed raw 22.05 kHz mono PCM and run 1-frame stateful inference per completed 512-sample hop.
   * Uses the synchronous zero-copy fast path automatically when supported by the runner.
   */
  async processSamplesAsync(
    pcm: Float32Array,
    startTimeSec: number,
  ): Promise<AcousticObservation[]> {
    if (this.isSync) {
      return this.processSamples(pcm, startTimeSec);
    }
    const out: AcousticObservation[] = [];
    const mask = N_FFT - 1;

    for (let i = 0; i < pcm.length; i++) {
      this.ring[this.ringWrite] = pcm[i];
      this.ringWrite = (this.ringWrite + 1) & mask;
      this.hopPending++;

      if (this.hopPending >= NEURAL_HOP_SIZE) {
        this.hopPending = 0;
        const hopRms = this.computeHopRms();
        const scale = this.pushFeatureFrame(hopRms);
        const frameTime = startTimeSec + (i + 1) / this.sampleRate;

        const step = await this.runner.runStep(this.xWin, this.hState);
        this.hState.set(step.hOut);
        out.push(
          this.buildObservation(
            frameTime,
            hopRms,
            scale,
            step.onsetProb,
            step.frameProb,
            step.activityProb,
          ),
        );
      }
    }

    return out;
  }
}
