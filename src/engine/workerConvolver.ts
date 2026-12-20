/**
 * Zero-allocation Uniform Partitioned Overlap-Add (UPOLA) Stereo FFT Convolver
 * + 90 Hz Butterworth Highpass + Musical Soft-Knee Limiter + C1 Soft-Peak Clipper.
 *
 * Runs entirely inside `pianoSynthWorker.ts` so live playback on iPadOS Safari /
 * Android needs ZERO real-time ConvolverNode / DynamicsCompressor / WaveShaper /
 * AudioWorklet processing on the OS audio thread.
 */

export const CONV_BLOCK = 1024;
const FFT_N = CONV_BLOCK * 2; // 2048 -> exact alias-free linear convolution for 1024-sample blocks
const HALF_BINS = CONV_BLOCK + 1; // 1025 unique positive-frequency bins (0..N/2)

// Precomputed radix-2 Cooley-Tukey tables (N = 2048)
const bitRev = new Uint16Array(FFT_N);
const twCos = new Float32Array(FFT_N >> 1);
const twSin = new Float32Array(FFT_N >> 1);
{
  const bits = Math.round(Math.log2(FFT_N));
  for (let i = 0; i < FFT_N; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | ((i >> b) & 1);
    }
    bitRev[i] = r;
  }
  for (let k = 0; k < (FFT_N >> 1); k++) {
    const angle = (-2 * Math.PI * k) / FFT_N;
    twCos[k] = Math.cos(angle);
    twSin[k] = Math.sin(angle);
  }
}

/** In-place radix-2 DIT complex FFT (length = 2048). */
function fft2048(re: Float32Array, im: Float32Array, inverse: boolean): void {
  for (let i = 0; i < FFT_N; i++) {
    const j = bitRev[i];
    if (j > i) {
      let tmp = re[i];
      re[i] = re[j];
      re[j] = tmp;
      tmp = im[i];
      im[i] = im[j];
      im[j] = tmp;
    }
  }

  for (let len = 2; len <= FFT_N; len <<= 1) {
    const half = len >> 1;
    const step = FFT_N / len;
    for (let i = 0; i < FFT_N; i += len) {
      for (let j = 0; j < half; j++) {
        const twIdx = j * step;
        const wr = twCos[twIdx];
        const wi = inverse ? -twSin[twIdx] : twSin[twIdx];
        const uIdx = i + j;
        const vIdx = uIdx + half;
        const vr = re[vIdx];
        const vi = im[vIdx];
        const tr = vr * wr - vi * wi;
        const ti = vr * wi + vi * wr;
        re[vIdx] = re[uIdx] - tr;
        im[vIdx] = im[uIdx] - ti;
        re[uIdx] += tr;
        im[uIdx] += ti;
      }
    }
  }

  if (inverse) {
    const invN = 1 / FFT_N;
    for (let i = 0; i < FFT_N; i++) {
      re[i] *= invN;
      im[i] *= invN;
    }
  }
}

/**
 * Computes Chromium / W3C Web Audio `ConvolverNode.normalize = true` scale factor
 * so worker-rendered concert hall reverb matches WebAudio ConvolverNode loudness 1:1.
 */
export function computeWebAudioIrScale(left: Float32Array, right: Float32Array, sampleRate: number): number {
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

  // Partitioned IR spectra (HALF_BINS complex values per partition)
  private numParts = 0;
  private irLRe: Float32Array[] = [];
  private irLIm: Float32Array[] = [];
  private irRRe: Float32Array[] = [];
  private irRIm: Float32Array[] = [];

  // Frequency-domain delay line (circular buffer of input block spectra)
  private fdlLRe: Float32Array[] = [];
  private fdlLIm: Float32Array[] = [];
  private fdlRRe: Float32Array[] = [];
  private fdlRIm: Float32Array[] = [];
  private fdlHead = 0;

  // Pre-allocated scratch & overlap-add buffers (zero per-block GC)
  private readonly fftRe = new Float32Array(FFT_N);
  private readonly fftIm = new Float32Array(FFT_N);
  private readonly accLRe = new Float32Array(HALF_BINS);
  private readonly accLIm = new Float32Array(HALF_BINS);
  private readonly accRRe = new Float32Array(HALF_BINS);
  private readonly accRIm = new Float32Array(HALF_BINS);
  private readonly overlapL = new Float32Array(CONV_BLOCK);
  private readonly overlapR = new Float32Array(CONV_BLOCK);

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
    return this.numParts > 0;
  }

  setImpulseResponse(left: Float32Array, right: Float32Array, sampleRate = this.sr): void {
    const len = Math.min(left.length, right.length);
    if (len <= 0) {
      this.numParts = 0;
      return;
    }
    const scale = computeWebAudioIrScale(left, right, sampleRate);
    const parts = Math.ceil(len / CONV_BLOCK);
    this.numParts = parts;
    this.irLRe = new Array(parts);
    this.irLIm = new Array(parts);
    this.irRRe = new Array(parts);
    this.irRIm = new Array(parts);
    this.fdlLRe = new Array(parts);
    this.fdlLIm = new Array(parts);
    this.fdlRRe = new Array(parts);
    this.fdlRIm = new Array(parts);

    const re = this.fftRe;
    const im = this.fftIm;
    for (let p = 0; p < parts; p++) {
      const start = p * CONV_BLOCK;
      const end = Math.min(len, start + CONV_BLOCK);
      re.fill(0);
      im.fill(0);
      // Pack stereo IR partition into one complex FFT: z = hL + i * hR
      for (let n = 0; n < end - start; n++) {
        re[n] = left[start + n] * scale;
        im[n] = right[start + n] * scale;
      }
      fft2048(re, im, false);

      const hLRe = new Float32Array(HALF_BINS);
      const hLIm = new Float32Array(HALF_BINS);
      const hRRe = new Float32Array(HALF_BINS);
      const hRIm = new Float32Array(HALF_BINS);
      for (let k = 0; k < HALF_BINS; k++) {
        const m = (FFT_N - k) & (FFT_N - 1);
        hLRe[k] = 0.5 * (re[k] + re[m]);
        hLIm[k] = 0.5 * (im[k] - im[m]);
        hRRe[k] = 0.5 * (im[k] + im[m]);
        hRIm[k] = -0.5 * (re[k] - re[m]);
      }
      this.irLRe[p] = hLRe;
      this.irLIm[p] = hLIm;
      this.irRRe[p] = hRRe;
      this.irRIm[p] = hRIm;

      this.fdlLRe[p] = new Float32Array(HALF_BINS);
      this.fdlLIm[p] = new Float32Array(HALF_BINS);
      this.fdlRRe[p] = new Float32Array(HALF_BINS);
      this.fdlRIm[p] = new Float32Array(HALF_BINS);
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
    this.fdlHead = 0;
    this.overlapL.fill(0);
    this.overlapR.fill(0);
    for (let p = 0; p < this.numParts; p++) {
      this.fdlLRe[p].fill(0);
      this.fdlLIm[p].fill(0);
      this.fdlRRe[p].fill(0);
      this.fdlRIm[p].fill(0);
    }
  }

  /**
   * Convolves one 1024-sample stereo dry block through 90 Hz HP + Hall IR,
   * mixing `wetGain * wet` directly into `bufL` / `bufR` in-place.
   */
  processBlock1024InPlace(bufL: Float32Array, bufR: Float32Array, offset: number, wetGain: number): void {
    if (this.numParts === 0 || wetGain <= 0.0005) return;

    const re = this.fftRe;
    const im = this.fftIm;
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
    }
    this.hpLx1 = lx1;
    this.hpLx2 = lx2;
    this.hpLy1 = ly1;
    this.hpLy2 = ly2;
    this.hpRx1 = rx1;
    this.hpRx2 = rx2;
    this.hpRy1 = ry1;
    this.hpRy2 = ry2;

    re.fill(0, CONV_BLOCK, FFT_N);
    im.fill(0, CONV_BLOCK, FFT_N);

    // 2. One packed forward FFT for both channels simultaneously
    fft2048(re, im, false);

    // Unpack into current FDL slot
    const head = this.fdlHead;
    const curLRe = this.fdlLRe[head];
    const curLIm = this.fdlLIm[head];
    const curRRe = this.fdlRRe[head];
    const curRIm = this.fdlRIm[head];
    for (let k = 0; k < HALF_BINS; k++) {
      const m = (FFT_N - k) & (FFT_N - 1);
      curLRe[k] = 0.5 * (re[k] + re[m]);
      curLIm[k] = 0.5 * (im[k] - im[m]);
      curRRe[k] = 0.5 * (im[k] + im[m]);
      curRIm[k] = -0.5 * (re[k] - re[m]);
    }

    // 3. Uniform partitioned frequency-domain multiply-accumulate
    const accLRe = this.accLRe;
    const accLIm = this.accLIm;
    const accRRe = this.accRRe;
    const accRIm = this.accRIm;
    accLRe.fill(0);
    accLIm.fill(0);
    accRRe.fill(0);
    accRIm.fill(0);

    const parts = this.numParts;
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
      for (let k = 0; k < HALF_BINS; k++) {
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

    // 4. Pack both wet spectra into one complex IFFT: W = YL + i * YR
    re[0] = accLRe[0] - accRIm[0];
    im[0] = accLIm[0] + accRRe[0];
    re[CONV_BLOCK] = accLRe[CONV_BLOCK] - accRIm[CONV_BLOCK];
    im[CONV_BLOCK] = accLIm[CONV_BLOCK] + accRRe[CONV_BLOCK];
    for (let k = 1; k < CONV_BLOCK; k++) {
      const lRe = accLRe[k];
      const lIm = accLIm[k];
      const rRe = accRRe[k];
      const rIm = accRIm[k];
      re[k] = lRe - rIm;
      im[k] = lIm + rRe;
      const m = FFT_N - k;
      re[m] = lRe + rIm;
      im[m] = -lIm + rRe;
    }

    fft2048(re, im, true);

    // 5. Overlap-add and mix wet into dry in-place
    const ovL = this.overlapL;
    const ovR = this.overlapR;
    for (let n = 0; n < CONV_BLOCK; n++) {
      bufL[offset + n] += (re[n] + ovL[n]) * wetGain;
      bufR[offset + n] += (im[n] + ovR[n]) * wetGain;
      ovL[n] = re[CONV_BLOCK + n];
      ovR[n] = im[CONV_BLOCK + n];
    }
  }
}

/**
 * Worker-side mastering stage matching the tuned Opuslin piano loudness & true-peak safety:
 * +2.5 dB monitor gain -> linked-stereo musical soft-knee compressor (-10 dB, knee 14 dB, 3:1,
 * 5 ms attack / 180 ms release) -> C1 linear-to-tanh soft-peak ceiling (-0.89 dBFS max, 0 hard clips).
 */
export class WorkerMasterLimiter {
  private readonly monitorGain = Math.pow(10, 2.5 / 20);
  private readonly atkCoeff: number;
  private readonly relCoeff: number;
  private envDb = -96;

  constructor(sampleRate: number) {
    const sr = sampleRate || 48000;
    this.atkCoeff = 1 - Math.exp(-1 / (0.005 * sr));
    this.relCoeff = 1 - Math.exp(-1 / (0.18 * sr));
  }

  reset(): void {
    this.envDb = -96;
  }

  processInPlace(bufL: Float32Array, bufR: Float32Array, offset: number, frames: number): void {
    const mon = this.monitorGain;
    const atk = this.atkCoeff;
    const rel = this.relCoeff;
    const thresh = -6.5;
    const halfKnee = 5.5; // 11 dB soft knee -> 100% transparent linear dynamics below -12 dBFS!
    const slope = 1 - 1 / 2.2; // Gentle 2.2:1 concert mastering curve preserves ppp-to-ff depth
    const kneeFactor = slope / (4 * halfKnee);
    const clipKnee = 0.78;
    const clipHeadroom = 0.94 - clipKnee;
    const outCeil = 0.96;

    let envDb = this.envDb;
    for (let i = 0; i < frames; i++) {
      const idx = offset + i;
      let l = bufL[idx] * mon;
      let r = bufR[idx] * mon;

      const peak = Math.max(Math.abs(l), Math.abs(r));
      const inDb = peak > 1e-6 ? 20 * Math.log10(peak) : -120;
      const coeff = inDb > envDb ? atk : rel;
      envDb += coeff * (inDb - envDb);

      let gain = 1;
      const over = envDb - thresh;
      if (over > -halfKnee) {
        let grDb: number;
        if (over < halfKnee) {
          const x = over + halfKnee;
          grDb = kneeFactor * x * x;
        } else {
          grDb = slope * over;
        }
        gain = Math.pow(10, -grDb / 20);
      }

      l *= gain;
      r *= gain;

      const al = Math.abs(l);
      if (al > clipKnee) {
        const y = clipKnee + clipHeadroom * Math.tanh((al - clipKnee) / clipHeadroom);
        l = l < 0 ? -y : y;
      }
      const ar = Math.abs(r);
      if (ar > clipKnee) {
        const y = clipKnee + clipHeadroom * Math.tanh((ar - clipKnee) / clipHeadroom);
        r = r < 0 ? -y : y;
      }

      bufL[idx] = l * outCeil;
      bufR[idx] = r * outCeil;
    }
    this.envDb = envDb;
  }
}
