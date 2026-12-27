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
  private readonly invSin: Float32Array;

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
    const invSin = new Float32Array(half);
    for (let k = 0; k < half; k++) {
      const angle = (-2 * Math.PI * k) / n;
      cos[k] = Math.cos(angle);
      const s = Math.sin(angle);
      sin[k] = s;
      invSin[k] = -s;
    }
    this.cos = cos;
    this.sin = sin;
    this.invSin = invSin;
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
    const { n, cos } = this;
    const sinTab = inverse ? this.invSin : this.sin;

    // Stage 1 (size = 2): twiddle is always (1, 0) -> zero multiplications
    for (let i = 0; i < n; i += 2) {
      const r0 = re[i],
        r1 = re[i + 1];
      const i0 = im[i],
        i1 = im[i + 1];
      re[i] = r0 + r1;
      re[i + 1] = r0 - r1;
      im[i] = i0 + i1;
      im[i + 1] = i0 - i1;
    }

    // Stage 2 (size = 4): twiddles are (1, 0) and (0, +/-1) -> zero multiplications
    if (n >= 4) {
      const sign = inverse ? 1 : -1;
      for (let i = 0; i < n; i += 4) {
        const r0 = re[i],
          r2 = re[i + 2];
        const i0 = im[i],
          i2 = im[i + 2];
        re[i] = r0 + r2;
        re[i + 2] = r0 - r2;
        im[i] = i0 + i2;
        im[i + 2] = i0 - i2;

        const r1 = re[i + 1],
          r3 = re[i + 3];
        const i1 = im[i + 1],
          i3 = im[i + 3];
        const tr = -sign * i3;
        const ti = sign * r3;
        re[i + 1] = r1 + tr;
        re[i + 3] = r1 - tr;
        im[i + 1] = i1 + ti;
        im[i + 3] = i1 - ti;
      }
    }

    // Remaining stages (size >= 8): branchless twiddle lookup
    for (let size = 8; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let i = 0; i < n; i += size) {
        let tw = 0;
        for (let j = 0; j < half; j++) {
          const u = i + j;
          const v = u + half;
          const wr = cos[tw];
          const wi = sinTab[tw];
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
