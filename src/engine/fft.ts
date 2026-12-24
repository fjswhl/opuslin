/**
 * Shared zero-allocation radix-2 Cooley-Tukey FFT plan and asymmetric Hann window helper.
 *
 * Pure TypeScript with zero DOM or WebAudio dependencies so it runs identically on the
 * main thread and inside Web Workers (e.g. `pianoSynthWorker.ts`).
 */

const MIN_FFT_SIZE = 2;
const MAX_FFT_SIZE = 65536;

export class Radix2FftPlan {
  readonly n: number;
  readonly bitRev: Uint16Array;
  readonly cos: Float32Array;
  readonly sin: Float32Array;

  constructor(n: number) {
    if (!Number.isInteger(n) || n < MIN_FFT_SIZE || n > MAX_FFT_SIZE || (n & (n - 1)) !== 0) {
      throw new RangeError(
        `Radix-2 FFT size must be a power of two between ${MIN_FFT_SIZE} and ${MAX_FFT_SIZE}, got ${n}`,
      );
    }

    this.n = n;
    const bits = Math.round(Math.log2(n));
    const bitRev = new Uint16Array(n);
    for (let i = 0; i < n; i++) {
      let x = i;
      let r = 0;
      for (let b = 0; b < bits; b++) {
        r = (r << 1) | (x & 1);
        x >>= 1;
      }
      bitRev[i] = r;
    }
    this.bitRev = bitRev;

    const half = n >> 1;
    const cos = new Float32Array(half);
    const sin = new Float32Array(half);
    for (let k = 0; k < half; k++) {
      const angle = (-2 * Math.PI * k) / n;
      cos[k] = Math.cos(angle);
      sin[k] = Math.sin(angle);
    }
    this.cos = cos;
    this.sin = sin;
  }

  /** In-place bit-reversal permutation followed by forward radix-2 DIT butterflies. */
  forward(re: Float32Array, im: Float32Array): void {
    const { n, bitRev } = this;
    for (let i = 0; i < n; i++) {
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
    this.transformBitReversed(re, im, false);
  }

  /** In-place bit-reversal permutation followed by inverse radix-2 DIT butterflies with `1 / n` scaling. */
  inverse(re: Float32Array, im: Float32Array): void {
    const { n, bitRev } = this;
    for (let i = 0; i < n; i++) {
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
    this.transformBitReversed(re, im, true);
  }

  /**
   * Zero-allocation radix-2 DIT butterfly loop for callers that load samples directly
   * into bit-reversed indices (`re[plan.bitRev[i]]`).
   * When `inverse` is true, conjugates sine twiddles and scales outputs by `1 / n`.
   */
  transformBitReversed(re: Float32Array, im: Float32Array, inverse = false): void {
    const { n, cos, sin } = this;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let i = 0; i < n; i += size) {
        let tw = 0;
        for (let j = 0; j < half; j++) {
          const u = i + j;
          const v = u + half;
          const wr = cos[tw];
          const wi = inverse ? -sin[tw] : sin[tw];
          tw += step;
          const vr = re[v];
          const vi = im[v];
          const tr = wr * vr - wi * vi;
          const ti = wr * vi + wi * vr;
          re[v] = re[u] - tr;
          im[v] = im[u] - ti;
          re[u] += tr;
          im[u] += ti;
        }
      }
    }

    if (inverse) {
      const invN = 1 / n;
      for (let i = 0; i < n; i++) {
        re[i] *= invN;
        im[i] *= invN;
      }
    }
  }
}

const planCache = new Map<number, Radix2FftPlan>();

/** Returns a lazily cached `Radix2FftPlan` for power-of-two `n` in `[2, 65536]`. */
export function getRadix2FftPlan(n: number): Radix2FftPlan {
  let plan = planCache.get(n);
  if (!plan) {
    plan = new Radix2FftPlan(n);
    planCache.set(n, plan);
  }
  return plan;
}

/**
 * Builds a two-piece asymmetric right-skewed causal Hann window of length `length`
 * whose energy peaks at `peakIdx = clamp(round((length - 1) * peakFrac), 1, length - 2)`.
 */
export function createAsymmetricHannWindow(length: number, peakFrac: number): Float32Array {
  const win = new Float32Array(length);
  const peakIdx = Math.max(1, Math.min(length - 2, Math.round((length - 1) * peakFrac)));
  for (let i = 0; i < length; i++) {
    if (i <= peakIdx) {
      win[i] = 0.5 * (1 - Math.cos((Math.PI * i) / peakIdx));
    } else {
      win[i] = 0.5 * (1 + Math.cos((Math.PI * (i - peakIdx)) / (length - 1 - peakIdx)));
    }
  }
  return win;
}
