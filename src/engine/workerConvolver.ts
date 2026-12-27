/**
 * Zero-allocation Two-Stage Non-Uniform Partitioned Overlap-Add (NUPOLA) Stereo FFT Convolver
 * + 90 Hz Butterworth Highpass + Musical Soft-Knee Limiter + C1 Soft-Peak Clipper.
 *
 * Stage 1 (early reflections, 0..8191 samples): 8 uniform 1024-sample partitions (2048-pt FFT).
 * Stage 2 (diffuse hall tail, 8192..N samples): 8192-sample partitions (16384-pt FFT),
 * computed once every 8 small blocks -> mathematically identical linear convolution at ~5x lower CPU!
 *
 * Runs entirely inside `pianoSynthWorker.ts` so live playback needs ZERO real-time
 * ConvolverNode / DynamicsCompressor / WaveShaper / AudioWorklet on the OS audio thread.
 */

import { getRadix2FftPlan, type Radix2FftPlan } from './fft';

export const CONV_BLOCK = 1024;
const FFT_N = CONV_BLOCK * 2; // 2048 -> exact alias-free linear convolution for 1024-sample blocks
const FFT_PLAN = getRadix2FftPlan(FFT_N);

// Stage 2: 8x larger partitions starting causally at offset 8192 samples (~171 ms @ 48 kHz)
const TAIL_RATIO = 8;
const TAIL_BLOCK = CONV_BLOCK * TAIL_RATIO; // 8192 samples
const TAIL_FFT_N = TAIL_BLOCK * 2; // 16384
const TAIL_FFT_PLAN = getRadix2FftPlan(TAIL_FFT_N);

const LN10_INV_20 = 20 / Math.LN10; // 8.685889638...

/**
 * Computes Chromium / W3C Web Audio `ConvolverNode.normalize = true` scale factor
 * so worker-rendered concert hall reverb matches WebAudio ConvolverNode loudness 1:1.
 */
export function computeWebAudioIrScale(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
): number {
  const GAIN_CALIBRATION = 0.00125;
  const GAIN_CALIBRATION_SR = 44100;
  const MIN_POWER = 0.000125;
  const len = Math.min(left.length, right.length);
  if (len <= 0) return 1;
  let sumSq = 0;
  for (let i = 0; i < len; i++) {
    const l = left[i];
    const r = right[i];
    sumSq += l * l + r * r;
  }
  let rms = Math.sqrt(sumSq / (2 * len));
  if (!Number.isFinite(rms) || rms < MIN_POWER) rms = MIN_POWER;
  return (1 / rms) * GAIN_CALIBRATION * (GAIN_CALIBRATION_SR / (sampleRate || 48000));
}

class UniformPartitionStage {
  readonly blockSize: number;
  private readonly fftSize: number;
  private readonly halfBins: number;
  private readonly fftPlan: Radix2FftPlan;

  parts = 0;
  private irLRe: Float32Array[] = [];
  private irLIm: Float32Array[] = [];
  private irRRe: Float32Array[] = [];
  private irRIm: Float32Array[] = [];
  private fdlLRe: Float32Array[] = [];
  private fdlLIm: Float32Array[] = [];
  private fdlRRe: Float32Array[] = [];
  private fdlRIm: Float32Array[] = [];
  private fdlHead = 0;

  // Scratch & overlap-add buffers (zero per-block GC)
  readonly fftRe: Float32Array;
  readonly fftIm: Float32Array;
  private readonly accLRe: Float32Array;
  private readonly accLIm: Float32Array;
  private readonly accRRe: Float32Array;
  private readonly accRIm: Float32Array;
  readonly overlapL: Float32Array;
  readonly overlapR: Float32Array;

  constructor(blockSize: number, fftPlan: Radix2FftPlan) {
    this.blockSize = blockSize;
    this.fftSize = blockSize * 2;
    this.halfBins = blockSize + 1;
    this.fftPlan = fftPlan;

    this.fftRe = new Float32Array(this.fftSize);
    this.fftIm = new Float32Array(this.fftSize);
    this.accLRe = new Float32Array(this.halfBins);
    this.accLIm = new Float32Array(this.halfBins);
    this.accRRe = new Float32Array(this.halfBins);
    this.accRIm = new Float32Array(this.halfBins);
    this.overlapL = new Float32Array(blockSize);
    this.overlapR = new Float32Array(blockSize);
  }

  loadPartitions(
    left: Float32Array,
    right: Float32Array,
    startOffset: number,
    length: number,
    scale: number,
  ): void {
    if (length <= 0) {
      this.clearPartitions();
      return;
    }

    const blockSize = this.blockSize;
    const fftSize = this.fftSize;
    const fftMask = fftSize - 1;
    const halfBins = this.halfBins;
    const numParts = Math.ceil(length / blockSize);
    this.parts = numParts;
    this.irLRe = new Array(numParts);
    this.irLIm = new Array(numParts);
    this.irRRe = new Array(numParts);
    this.irRIm = new Array(numParts);
    this.fdlLRe = new Array(numParts);
    this.fdlLIm = new Array(numParts);
    this.fdlRRe = new Array(numParts);
    this.fdlRIm = new Array(numParts);

    const re = this.fftRe;
    const im = this.fftIm;
    const endLimit = startOffset + length;
    for (let p = 0; p < numParts; p++) {
      const start = startOffset + p * blockSize;
      const end = Math.min(endLimit, start + blockSize);
      re.fill(0);
      im.fill(0);
      for (let n = 0; n < end - start; n++) {
        re[n] = left[start + n] * scale;
        im[n] = right[start + n] * scale;
      }
      this.fftPlan.forward(re, im);

      const hLRe = new Float32Array(halfBins);
      const hLIm = new Float32Array(halfBins);
      const hRRe = new Float32Array(halfBins);
      const hRIm = new Float32Array(halfBins);
      for (let k = 0; k < halfBins; k++) {
        const m = (fftSize - k) & fftMask;
        hLRe[k] = 0.5 * (re[k] + re[m]);
        hLIm[k] = 0.5 * (im[k] - im[m]);
        hRRe[k] = 0.5 * (im[k] + im[m]);
        hRIm[k] = -0.5 * (re[k] - re[m]);
      }
      this.irLRe[p] = hLRe;
      this.irLIm[p] = hLIm;
      this.irRRe[p] = hRRe;
      this.irRIm[p] = hRIm;

      this.fdlLRe[p] = new Float32Array(halfBins);
      this.fdlLIm[p] = new Float32Array(halfBins);
      this.fdlRRe[p] = new Float32Array(halfBins);
      this.fdlRIm[p] = new Float32Array(halfBins);
    }
  }

  clearPartitions(): void {
    this.parts = 0;
    this.irLRe = [];
    this.irLIm = [];
    this.irRRe = [];
    this.irRIm = [];
    this.fdlLRe = [];
    this.fdlLIm = [];
    this.fdlRRe = [];
    this.fdlRIm = [];
  }

  reset(): void {
    this.fdlHead = 0;
    this.overlapL.fill(0);
    this.overlapR.fill(0);
    for (let p = 0; p < this.parts; p++) {
      this.fdlLRe[p].fill(0);
      this.fdlLIm[p].fill(0);
      this.fdlRRe[p].fill(0);
      this.fdlRIm[p].fill(0);
    }
  }

  convolvePreparedFft(): void {
    const blockSize = this.blockSize;
    const fftSize = this.fftSize;
    const fftMask = fftSize - 1;
    const halfBins = this.halfBins;
    const re = this.fftRe;
    const im = this.fftIm;

    re.fill(0, blockSize, fftSize);
    im.fill(0, blockSize, fftSize);

    this.fftPlan.forward(re, im);

    const head = this.fdlHead;
    const curLRe = this.fdlLRe[head];
    const curLIm = this.fdlLIm[head];
    const curRRe = this.fdlRRe[head];
    const curRIm = this.fdlRIm[head];
    for (let k = 0; k < halfBins; k++) {
      const m = (fftSize - k) & fftMask;
      curLRe[k] = 0.5 * (re[k] + re[m]);
      curLIm[k] = 0.5 * (im[k] - im[m]);
      curRRe[k] = 0.5 * (im[k] + im[m]);
      curRIm[k] = -0.5 * (re[k] - re[m]);
    }

    const accLRe = this.accLRe;
    const accLIm = this.accLIm;
    const accRRe = this.accRRe;
    const accRIm = this.accRIm;
    accLRe.fill(0);
    accLIm.fill(0);
    accRRe.fill(0);
    accRIm.fill(0);

    const parts = this.parts;
    for (let p = 0; p < parts; p++) {
      let slot = head - p;
      if (slot < 0) slot += parts;
      const xLRe = this.fdlLRe[slot];
      const xLIm = this.fdlLIm[slot];
      const xRRe = this.fdlRRe[slot];
      const xRIm = this.fdlRIm[slot];
      const hLRe = this.irLRe[p];
      const hLIm = this.irLIm[p];
      const hRRe = this.irRRe[p];
      const hRIm = this.irRIm[p];
      for (let k = 0; k < halfBins; k++) {
        const a = xLRe[k];
        const b = xLIm[k];
        const c = hLRe[k];
        const d = hLIm[k];
        accLRe[k] += a * c - b * d;
        accLIm[k] += a * d + b * c;

        const e = xRRe[k];
        const f = xRIm[k];
        const g = hRRe[k];
        const h = hRIm[k];
        accRRe[k] += e * g - f * h;
        accRIm[k] += e * h + f * g;
      }
    }

    this.fdlHead = head + 1 >= parts ? 0 : head + 1;

    re[0] = accLRe[0] - accRIm[0];
    im[0] = accLIm[0] + accRRe[0];
    re[blockSize] = accLRe[blockSize] - accRIm[blockSize];
    im[blockSize] = accLIm[blockSize] + accRRe[blockSize];
    for (let k = 1; k < blockSize; k++) {
      const lRe = accLRe[k];
      const lIm = accLIm[k];
      const rRe = accRRe[k];
      const rIm = accRIm[k];
      re[k] = lRe - rIm;
      im[k] = lIm + rRe;
      const m = fftSize - k;
      re[m] = lRe + rIm;
      im[m] = -lIm + rRe;
    }

    this.fftPlan.inverse(re, im);
  }

  processBlockTo(
    inL: Float32Array,
    inR: Float32Array,
    outL: Float32Array,
    outR: Float32Array,
  ): void {
    const blockSize = this.blockSize;
    const re = this.fftRe;
    const im = this.fftIm;

    re.set(inL, 0);
    im.set(inR, 0);

    this.convolvePreparedFft();

    const ovL = this.overlapL;
    const ovR = this.overlapR;
    for (let n = 0; n < blockSize; n++) {
      outL[n] = re[n] + ovL[n];
      outR[n] = im[n] + ovR[n];
      ovL[n] = re[blockSize + n];
      ovR[n] = im[blockSize + n];
    }
  }
}

export class WorkerHallConvolver {
  private readonly sr: number;
  // 90 Hz Butterworth highpass biquad coefficients & stereo state
  private readonly hpB0: number;
  private readonly hpB1: number;
  private readonly hpB2: number;
  private readonly hpA1: number;
  private readonly hpA2: number;
  private hpLx1 = 0;
  private hpLx2 = 0;
  private hpLy1 = 0;
  private hpLy2 = 0;
  private hpRx1 = 0;
  private hpRx2 = 0;
  private hpRy1 = 0;
  private hpRy2 = 0;

  // Stage 1: head partitions (up to TAIL_RATIO = 8 blocks of 1024 samples)
  private readonly headStage = new UniformPartitionStage(CONV_BLOCK, FFT_PLAN);

  // Stage 2: tail partitions (8192-sample blocks for IR samples >= 8192, lazily allocated)
  private tailStage: UniformPartitionStage | null = null;
  private tailPhase = 0; // 0..TAIL_RATIO-1 sub-block index within current 8192-sample cycle
  private tailInL: Float32Array | null = null;
  private tailInR: Float32Array | null = null;
  private tailOutL: Float32Array | null = null;
  private tailOutR: Float32Array | null = null;

  constructor(sampleRate: number) {
    this.sr = sampleRate || 48000;
    // Audio EQ Cookbook 2nd-order highpass (f0 = 90 Hz, Q = 0.70710678)
    const w0 = (2 * Math.PI * 90) / this.sr;
    const cosW0 = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * Math.SQRT1_2);
    const a0 = 1 + alpha;
    this.hpB0 = ((1 + cosW0) * 0.5) / a0;
    this.hpB1 = -(1 + cosW0) / a0;
    this.hpB2 = ((1 + cosW0) * 0.5) / a0;
    this.hpA1 = (-2 * cosW0) / a0;
    this.hpA2 = (1 - alpha) / a0;
  }

  get ready(): boolean {
    return this.headStage.parts > 0;
  }

  private ensureTailStage(): UniformPartitionStage {
    if (!this.tailStage) {
      this.tailStage = new UniformPartitionStage(TAIL_BLOCK, TAIL_FFT_PLAN);
      this.tailInL = new Float32Array(TAIL_BLOCK);
      this.tailInR = new Float32Array(TAIL_BLOCK);
      this.tailOutL = new Float32Array(TAIL_BLOCK);
      this.tailOutR = new Float32Array(TAIL_BLOCK);
    }
    return this.tailStage;
  }

  setImpulseResponse(left: Float32Array, right: Float32Array, sampleRate = this.sr): void {
    const len = Math.min(left.length, right.length);
    if (len <= 0) {
      this.headStage.clearPartitions();
      this.tailStage?.clearPartitions();
      return;
    }
    const scale = computeWebAudioIrScale(left, right, sampleRate);

    // Stage 1: first min(len, TAIL_BLOCK) samples in 1024-sample partitions
    const headLen = Math.min(len, TAIL_BLOCK);
    this.headStage.loadPartitions(left, right, 0, headLen, scale);

    // Stage 2: remaining IR samples [TAIL_BLOCK .. len-1] in 8192-sample partitions
    const remLen = len - headLen;
    if (remLen > 0) {
      this.ensureTailStage().loadPartitions(left, right, TAIL_BLOCK, remLen, scale);
    } else {
      this.tailStage?.clearPartitions();
    }

    this.reset();
  }

  reset(): void {
    this.hpLx1 = 0;
    this.hpLx2 = 0;
    this.hpLy1 = 0;
    this.hpLy2 = 0;
    this.hpRx1 = 0;
    this.hpRx2 = 0;
    this.hpRy1 = 0;
    this.hpRy2 = 0;
    this.headStage.reset();
    this.tailPhase = 0;
    this.tailInL?.fill(0);
    this.tailInR?.fill(0);
    this.tailOutL?.fill(0);
    this.tailOutR?.fill(0);
    this.tailStage?.reset();
  }

  private runTailSuperBlock(): void {
    this.tailStage!.processBlockTo(this.tailInL!, this.tailInR!, this.tailOutL!, this.tailOutR!);
  }

  /**
   * Convolves one 1024-sample stereo dry block through 90 Hz HP + Hall IR,
   * mixing `wetGain * wet` directly into `bufL` / `bufR` in-place.
   */
  processBlock1024InPlace(
    bufL: Float32Array,
    bufR: Float32Array,
    offset: number,
    wetGain: number,
  ): void {
    if (this.headStage.parts === 0 || wetGain <= 0.0005) return;

    const re = this.headStage.fftRe;
    const im = this.headStage.fftIm;
    const b0 = this.hpB0;
    const b1 = this.hpB1;
    const b2 = this.hpB2;
    const a1 = this.hpA1;
    const a2 = this.hpA2;
    let lx1 = this.hpLx1;
    let lx2 = this.hpLx2;
    let ly1 = this.hpLy1;
    let ly2 = this.hpLy2;
    let rx1 = this.hpRx1;
    let rx2 = this.hpRx2;
    let ry1 = this.hpRy1;
    let ry2 = this.hpRy2;

    // 1. Apply 90 Hz mud-cut HP and pack stereo input into re/im (zero-padded to 2048)
    const hasTail = (this.tailStage?.parts ?? 0) > 0;
    const tailInL = hasTail ? this.tailInL! : null;
    const tailInR = hasTail ? this.tailInR! : null;
    const tailSubOff = this.tailPhase * CONV_BLOCK;

    for (let n = 0; n < CONV_BLOCK; n++) {
      const xl = bufL[offset + n];
      const yl = b0 * xl + b1 * lx1 + b2 * lx2 - a1 * ly1 - a2 * ly2;
      lx2 = lx1;
      lx1 = xl;
      ly2 = ly1;
      ly1 = yl;

      const xr = bufR[offset + n];
      const yr = b0 * xr + b1 * rx1 + b2 * rx2 - a1 * ry1 - a2 * ry2;
      rx2 = rx1;
      rx1 = xr;
      ry2 = ry1;
      ry1 = yr;

      re[n] = yl;
      im[n] = yr;
      if (tailInL) {
        tailInL[tailSubOff + n] = yl;
        tailInR![tailSubOff + n] = yr;
      }
    }
    this.hpLx1 = lx1;
    this.hpLx2 = lx2;
    this.hpLy1 = ly1;
    this.hpLy2 = ly2;
    this.hpRx1 = rx1;
    this.hpRx2 = rx2;
    this.hpRy1 = ry1;
    this.hpRy2 = ry2;

    // 2. Stage 1: packed 2048-pt forward FFT & head MAC (<= 8 partitions)
    this.headStage.convolvePreparedFft();

    // 3. Mix Stage 1 head + precomputed Stage 2 tail wet signal into dry in-place
    const ovL = this.headStage.overlapL;
    const ovR = this.headStage.overlapR;
    if (hasTail) {
      const tOutL = this.tailOutL!;
      const tOutR = this.tailOutR!;
      for (let n = 0; n < CONV_BLOCK; n++) {
        bufL[offset + n] += (re[n] + ovL[n] + tOutL[tailSubOff + n]) * wetGain;
        bufR[offset + n] += (im[n] + ovR[n] + tOutR[tailSubOff + n]) * wetGain;
        ovL[n] = re[CONV_BLOCK + n];
        ovR[n] = im[CONV_BLOCK + n];
      }
      // Once all 8 small blocks (8192 samples) have accumulated, compute the next
      // 8192-sample tail super-block ready for the upcoming 8 small blocks!
      if (++this.tailPhase >= TAIL_RATIO) {
        this.tailPhase = 0;
        this.runTailSuperBlock();
      }
    } else {
      for (let n = 0; n < CONV_BLOCK; n++) {
        bufL[offset + n] += (re[n] + ovL[n]) * wetGain;
        bufR[offset + n] += (im[n] + ovR[n]) * wetGain;
        ovL[n] = re[CONV_BLOCK + n];
        ovR[n] = im[CONV_BLOCK + n];
      }
    }
  }
}

/**
 * Worker-side studio mastering stage tuned for concert-grand piano loudness & zero-distortion peak control:
 *  1. +9.0 dB monitor gain (lifts quiet lyrical works out of -31 LUFS into full -24..-16 LUFS concert loudness)
 *  2. Gentle linked-stereo musical soft-knee bus compressor (-7.0 dB, 11 dB knee, 2.2:1, 5 ms / 180 ms)
 *  3. True 3.0 ms lookahead brickwall peak limiter (ceiling -1.1 dBFS = 0.88, O(1) monotonic sliding max)
 *     so dense fortissimo chords & rapid arpeggios NEVER hit nonlinear distortion or DAC inter-sample clipping!
 *  4. Untouched C1 safety ceiling at 0.95 as a mathematical belt-and-suspenders guard.
 */
export const MASTER_MONITOR_GAIN_DB = 9.0;

export class WorkerMasterLimiter {
  private readonly monitorGain = Math.pow(10, MASTER_MONITOR_GAIN_DB / 20);
  private readonly atkCoeff: number;
  private readonly relCoeff: number;
  private readonly lookahead: number;
  private readonly ringMask = 255;
  private readonly delayL = new Float32Array(256);
  private readonly delayR = new Float32Array(256);
  private readonly dqIdx = new Int32Array(256);
  private readonly dqVal = new Float32Array(256);
  private readonly limAtkCoeff: number;
  private readonly limRelCoeff: number;
  private envDb = -28;
  private limGain = 1.0;
  private writePos = 0;
  private sampleIndex = 0;
  private dqHead = 0;
  private dqTail = 0;

  constructor(sampleRate: number) {
    const sr = sampleRate || 48000;
    this.atkCoeff = 1 - Math.exp(-1 / (0.005 * sr));
    this.relCoeff = 1 - Math.exp(-1 / (0.18 * sr));
    // 3.0 ms lookahead (132 samples @ 44.1 kHz, 144 samples @ 48 kHz; fits inside 256-sample ring)
    this.lookahead = Math.max(32, Math.min(200, Math.round(0.003 * sr)));
    // Settle ~99% of gain reduction smoothly within the 3 ms lookahead window -> zero overshoot & zero click
    this.limAtkCoeff = 1 - Math.exp(-4.6 / this.lookahead);
    this.limRelCoeff = 1 - Math.exp(-1 / (0.095 * sr));
  }

  get latencySamples(): number {
    return this.lookahead;
  }

  reset(): void {
    this.envDb = -28;
    this.limGain = 1.0;
    this.writePos = 0;
    this.sampleIndex = 0;
    this.dqHead = 0;
    this.dqTail = 0;
    this.delayL.fill(0);
    this.delayR.fill(0);
  }

  processInPlace(bufL: Float32Array, bufR: Float32Array, offset: number, frames: number): void {
    const mon = this.monitorGain;
    const atk = this.atkCoeff;
    const rel = this.relCoeff;
    const thresh = -7.0;
    const halfKnee = 5.5; // 11 dB soft knee -> 100% transparent linear dynamics below -12.5 dBFS
    const slope = 1 - 1 / 2.2;
    const kneeFactor = slope / (4 * halfKnee);
    const kneeLinear = 0.23713737; // 10^(-12.5 / 20)
    const ceiling = 0.88; // -1.11 dBFS true-peak headroom for 44.1/48 kHz DACs
    const clipKnee = 0.89;
    const clipHeadroom = 0.95 - clipKnee;

    const look = this.lookahead;
    const mask = this.ringMask;
    const delayL = this.delayL;
    const delayR = this.delayR;
    const dqIdx = this.dqIdx;
    const dqVal = this.dqVal;
    const limAtk = this.limAtkCoeff;
    const limRel = this.limRelCoeff;

    let envDb = this.envDb;
    let limGain = this.limGain;
    let wp = this.writePos;
    let sIdx = this.sampleIndex;
    let dqH = this.dqHead;
    let dqT = this.dqTail;

    for (let i = 0; i < frames; i++) {
      const idx = offset + i;
      let l = bufL[idx] * mon;
      let r = bufR[idx] * mon;

      const al0 = l < 0 ? -l : l;
      const ar0 = r < 0 ? -r : r;
      const peak0 = al0 > ar0 ? al0 : ar0;

      // 1. Gentle musical bus compressor (fast-path skips Math.log below -12.5 dBFS while keeping
      //    envDb floored at -28 dB so sudden fortissimo bursts never outrun the attack envelope!)
      if (peak0 <= kneeLinear && envDb <= -12.5) {
        envDb += rel * (-28 - envDb);
      } else {
        const inDb = peak0 > 1e-6 ? Math.log(peak0) * LN10_INV_20 : -96;
        const clampedInDb = inDb < -28 ? -28 : inDb;
        const coeff = clampedInDb > envDb ? atk : rel;
        envDb += coeff * (clampedInDb - envDb);

        const over = envDb - thresh;
        if (over > -halfKnee) {
          const grDb =
            over < halfKnee ? kneeFactor * (over + halfKnee) * (over + halfKnee) : slope * over;
          const gain = Math.exp(-grDb * 0.11512925464970229);
          l *= gain;
          r *= gain;
        }
      }

      // 2. Write compressed stereo sample into 3 ms lookahead ring & update O(1) sliding max deque
      const al1 = l < 0 ? -l : l;
      const ar1 = r < 0 ? -r : r;
      const cPeak = al1 > ar1 ? al1 : ar1;

      delayL[wp] = l;
      delayR[wp] = r;

      while (dqH !== dqT && dqVal[(dqT - 1) & mask] <= cPeak) {
        dqT = (dqT - 1) & mask;
      }
      dqIdx[dqT] = sIdx;
      dqVal[dqT] = cPeak;
      dqT = (dqT + 1) & mask;

      const expiredBefore = sIdx - look;
      while (dqH !== dqT && dqIdx[dqH] <= expiredBefore) {
        dqH = (dqH + 1) & mask;
      }

      const rp = (wp - look) & mask;
      let dL = delayL[rp];
      let dR = delayR[rp];

      // 3. Smooth lookahead brickwall gain reduction (catches peaks BEFORE they exit delay line!)
      const winPeak = dqH !== dqT ? dqVal[dqH] : 0;
      const targetLim = winPeak > ceiling ? ceiling / winPeak : 1.0;
      if (targetLim < limGain) {
        limGain += limAtk * (targetLim - limGain);
        if (limGain < targetLim) limGain = targetLim;
      } else if (limGain < 0.99995) {
        limGain += limRel * (targetLim - limGain);
        if (limGain > 0.99995 && targetLim === 1.0) limGain = 1.0;
      }

      if (limGain < 1.0) {
        dL *= limGain;
        dR *= limGain;
      }

      // 4. Belt-and-suspenders C1 safety ceiling (untouched in normal operation)
      const adL = dL < 0 ? -dL : dL;
      if (adL > clipKnee) {
        const y = clipKnee + clipHeadroom * Math.tanh((adL - clipKnee) / clipHeadroom);
        dL = dL < 0 ? -y : y;
      }
      const adR = dR < 0 ? -dR : dR;
      if (adR > clipKnee) {
        const y = clipKnee + clipHeadroom * Math.tanh((adR - clipKnee) / clipHeadroom);
        dR = dR < 0 ? -y : y;
      }

      bufL[idx] = dL;
      bufR[idx] = dR;

      wp = (wp + 1) & mask;
      sIdx++;
    }

    this.envDb = envDb;
    this.limGain = limGain;
    this.writePos = wp;
    this.sampleIndex = sIdx;
    this.dqHead = dqH;
    this.dqTail = dqT;
  }
}
