import { describe, expect, it } from 'vitest';
import { createAsymmetricHannWindow, getRadix2FftPlan, Radix2FftPlan } from '@/engine/fft';

describe('getRadix2FftPlan', () => {
  it('lazily caches and returns the same plan instance for identical sizes', () => {
    const plan2048A = getRadix2FftPlan(2048);
    const plan2048B = getRadix2FftPlan(2048);
    const plan4096 = getRadix2FftPlan(4096);

    expect(plan2048A).toBeInstanceOf(Radix2FftPlan);
    expect(plan2048A).toBe(plan2048B);
    expect(plan2048A).not.toBe(plan4096);

    expect(plan2048A.n).toBe(2048);
    expect(plan2048A.bitRev).toBeInstanceOf(Uint16Array);
    expect(plan2048A.bitRev.length).toBe(2048);
    expect(plan2048A.cos).toBeInstanceOf(Float32Array);
    expect(plan2048A.cos.length).toBe(1024);
    expect(plan2048A.sin).toBeInstanceOf(Float32Array);
    expect(plan2048A.sin.length).toBe(1024);

    // Check boundary sizes 2 and 65536
    const plan2 = getRadix2FftPlan(2);
    expect(plan2.n).toBe(2);
    expect(Array.from(plan2.bitRev)).toEqual([0, 1]);
    expect(plan2.cos[0]).toBeCloseTo(1, 6);
    expect(plan2.sin[0]).toBeCloseTo(0, 6);

    const plan65536 = getRadix2FftPlan(65536);
    expect(plan65536.n).toBe(65536);
    expect(plan65536.bitRev[1]).toBe(32768);
    expect(plan65536.bitRev[65535]).toBe(65535);
  });

  it('rejects non-powers-of-two, out-of-range, and non-integer sizes', () => {
    const invalidSizes = [
      0,
      1,
      -2,
      -2048,
      3,
      6,
      100,
      3000,
      131072,
      2.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ];
    for (const n of invalidSizes) {
      expect(() => getRadix2FftPlan(n), `expected size ${n} to throw`).toThrow(RangeError);
    }
  });
});

describe.each([2048, 4096])('Radix2FftPlan (N=%i)', (n) => {
  const plan = getRadix2FftPlan(n);

  it('computes exact impulse spectrum', () => {
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    re[0] = 1;

    plan.forward(re, im);

    for (let k = 0; k < n; k++) {
      expect(Math.abs(re[k] - 1)).toBeLessThan(1e-5);
      expect(Math.abs(im[k])).toBeLessThan(1e-5);
    }
  });

  it('computes exact sinusoid spectrum peaks for real cosine and complex exponential', () => {
    const bin = 37;

    // Real cosine: cos(2*pi*bin*i/n) -> peaks of n/2 at k=bin and k=n-bin
    const reCos = new Float32Array(n);
    const imCos = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      reCos[i] = Math.cos((2 * Math.PI * bin * i) / n);
    }
    plan.forward(reCos, imCos);

    const expectedPeak = n / 2;
    for (let k = 0; k < n; k++) {
      const mag = Math.hypot(reCos[k], imCos[k]);
      if (k === bin || k === n - bin) {
        expect(Math.abs(reCos[k] - expectedPeak) / expectedPeak).toBeLessThan(1e-5);
        expect(Math.abs(imCos[k]) / expectedPeak).toBeLessThan(1e-5);
      } else {
        expect(mag / expectedPeak).toBeLessThan(1e-5);
      }
    }

    // Complex exponential: exp(+j*2*pi*bin*i/n) -> single peak of n at k=bin
    const reExp = new Float32Array(n);
    const imExp = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const phase = (2 * Math.PI * bin * i) / n;
      reExp[i] = Math.cos(phase);
      imExp[i] = Math.sin(phase);
    }
    plan.forward(reExp, imExp);

    for (let k = 0; k < n; k++) {
      const mag = Math.hypot(reExp[k], imExp[k]);
      if (k === bin) {
        expect(Math.abs(reExp[k] - n) / n).toBeLessThan(1e-5);
        expect(Math.abs(imExp[k]) / n).toBeLessThan(1e-5);
      } else {
        expect(mag / n).toBeLessThan(1e-5);
      }
    }
  });

  it('round-trips inverse(forward(x)) within float32 tolerance', () => {
    const origRe = new Float32Array(n);
    const origIm = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      origRe[i] = Math.sin(i * 0.13) + 0.5 * Math.cos(i * 0.37);
      origIm[i] = Math.cos(i * 0.21) - 0.3 * Math.sin(i * 0.53);
    }

    const re = new Float32Array(origRe);
    const im = new Float32Array(origIm);

    plan.forward(re, im);
    plan.inverse(re, im);

    for (let i = 0; i < n; i++) {
      expect(Math.abs(re[i] - origRe[i])).toBeLessThan(1e-5);
      expect(Math.abs(im[i] - origIm[i])).toBeLessThan(1e-5);
    }
  });

  it('conserves energy according to Parseval theorem', () => {
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    let timeEnergy = 0;
    for (let i = 0; i < n; i++) {
      const r = Math.sin(i * 0.19) * 0.7 + Math.cos(i * 0.05) * 0.4;
      const m = Math.cos(i * 0.29) * 0.6;
      re[i] = r;
      im[i] = m;
      timeEnergy += re[i] * re[i] + im[i] * im[i];
    }

    plan.forward(re, im);

    let freqEnergy = 0;
    for (let k = 0; k < n; k++) {
      freqEnergy += re[k] * re[k] + im[k] * im[k];
    }
    freqEnergy /= n;

    expect(Math.abs(freqEnergy - timeEnergy) / timeEnergy).toBeLessThan(1e-5);
  });

  it('matches forward() and inverse() when using transformBitReversed()', () => {
    const srcRe = new Float32Array(n);
    const srcIm = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      srcRe[i] = Math.sin(i * 0.07) - 0.25 * Math.cos(i * 0.41);
      srcIm[i] = 0.5 * Math.sin(i * 0.31);
    }

    const fwdRe = new Float32Array(srcRe);
    const fwdIm = new Float32Array(srcIm);
    plan.forward(fwdRe, fwdIm);

    const fusedRe = new Float32Array(n);
    const fusedIm = new Float32Array(n);
    const { bitRev } = plan;
    for (let i = 0; i < n; i++) {
      fusedRe[bitRev[i]] = srcRe[i];
      fusedIm[bitRev[i]] = srcIm[i];
    }
    plan.transformBitReversed(fusedRe, fusedIm);

    for (let k = 0; k < n; k++) {
      expect(Math.abs(fusedRe[k] - fwdRe[k])).toBeLessThan(1e-5);
      expect(Math.abs(fusedIm[k] - fwdIm[k])).toBeLessThan(1e-5);
    }

    // Also verify inverse transformBitReversed against inverse()
    const invRe = new Float32Array(fwdRe);
    const invIm = new Float32Array(fwdIm);
    plan.inverse(invRe, invIm);

    const fusedInvRe = new Float32Array(n);
    const fusedInvIm = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      fusedInvRe[bitRev[i]] = fwdRe[i];
      fusedInvIm[bitRev[i]] = fwdIm[i];
    }
    plan.transformBitReversed(fusedInvRe, fusedInvIm, true);

    for (let i = 0; i < n; i++) {
      expect(Math.abs(fusedInvRe[i] - invRe[i])).toBeLessThan(1e-5);
      expect(Math.abs(fusedInvIm[i] - invIm[i])).toBeLessThan(1e-5);
    }
  });
});

describe('createAsymmetricHannWindow', () => {
  it('produces zero endpoints, unit peak at peakIdx, and exact two-piece Hann values', () => {
    const cases: Array<{ length: number; peakFrac: number }> = [
      { length: 512, peakFrac: 0.5 },
      { length: 1024, peakFrac: 0.72 },
      { length: 2048, peakFrac: 0.72 },
      { length: 4096, peakFrac: 0.65 },
    ];

    for (const { length, peakFrac } of cases) {
      const win = createAsymmetricHannWindow(length, peakFrac);
      expect(win).toBeInstanceOf(Float32Array);
      expect(win.length).toBe(length);

      const peakIdx = Math.max(1, Math.min(length - 2, Math.round((length - 1) * peakFrac)));
      expect(win[0]).toBe(0);
      expect(win[length - 1]).toBe(0);
      expect(win[peakIdx]).toBeCloseTo(1, 6);

      // Monotonically increasing up to peakIdx and decreasing afterwards
      for (let i = 1; i <= peakIdx; i++) {
        expect(win[i]).toBeGreaterThanOrEqual(win[i - 1]);
      }
      for (let i = peakIdx + 1; i < length; i++) {
        expect(win[i]).toBeLessThanOrEqual(win[i - 1]);
      }

      // Spot-check exact formula on rising and falling halves
      const riseIdx = Math.floor(peakIdx / 2);
      const expectedRise = 0.5 * (1 - Math.cos((Math.PI * riseIdx) / peakIdx));
      expect(Math.abs(win[riseIdx] - expectedRise)).toBeLessThan(1e-5);

      const fallIdx = peakIdx + Math.floor((length - 1 - peakIdx) / 2);
      const expectedFall =
        0.5 * (1 + Math.cos((Math.PI * (fallIdx - peakIdx)) / (length - 1 - peakIdx)));
      expect(Math.abs(win[fallIdx] - expectedFall)).toBeLessThan(1e-5);
    }
  });

  it('clamps extreme peakFrac values to [1, length - 2]', () => {
    const winLow = createAsymmetricHannWindow(16, 0);
    expect(winLow[0]).toBe(0);
    expect(winLow[1]).toBeCloseTo(1, 6);
    expect(winLow[15]).toBe(0);

    const winHigh = createAsymmetricHannWindow(16, 1);
    expect(winHigh[0]).toBe(0);
    expect(winHigh[14]).toBeCloseTo(1, 6);
    expect(winHigh[15]).toBe(0);
  });
});
