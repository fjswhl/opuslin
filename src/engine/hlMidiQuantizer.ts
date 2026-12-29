/**
 * HL Expressive MIDI Tempo-Tracker & Rhythm Quantizer.
 *
 * Pure zero-dependency TypeScript port of the certified `hl_quantizer.py` engine:
 * - Stage 0: Inter-note fermata / silence log-compression (hardened for `n >= 2`) + `MAX_QUANTIZER_FRAMES` safety cap
 * - Stage 1: Harmonic-bass + chroma + agogic onset salience function O(t) at 50 Hz
 * - Stage 2: Octave-unbiased Top-2 global beat-period candidate discovery via FFT autocorrelation + comb scoring
 * - Stage 3: Hybrid local tempogram Viterbi + zero-bias Ellis DP beat tracker + onset-peak snapping + Top-2 post-DP rerank
 * - Stage 4: Rubato-preserving octave scaling + Duple/Triplet/32nd beat-mode DP
 * - Stage 5: Voice-aware HL-hand duration recovery & log-grid snapping
 *
 * Strictly deterministic, permutation-equivariant, 100% note preservation.
 */

import {
  cleanFinite,
  medianOf,
  roundHalfToEven,
  splitPianoHandsHl,
  type NumericArray,
} from './hlMidiHandSplit';

/** Hard upper bound on 50 Hz beat-tracking frames (200,000 frames = 66.7 min) to prevent browser OOM/freeze. */
export const MAX_QUANTIZER_FRAMES = 200_000;

export interface HlQuantizeResult {
  /** Quantized onset in musical quarter-note beats (aligned to input note order). */
  onsetQuarter: Float64Array;
  /** Quantized duration in musical quarter-note beats (aligned to input note order, strictly > 0). */
  durationQuarter: Float64Array;
  /** Estimated local performed tempo in BPM at each note onset (aligned to input note order). */
  localBpm: Float64Array;
  /** HL hand assignment (`0 = LH`, `1 = RH`) aligned to input note order. */
  hands: Int8Array;
}

function gauss(x: number, sigma: number): number {
  const z = x / sigma;
  return Math.exp(-0.5 * z * z);
}

function gridErr(x: number, k: number): number {
  return Math.abs(x * k - roundHalfToEven(x * k)) / k;
}

/** 3-tap edge-padded smoothing matching `_sm3(x, w)` in `hl_quantizer.py`. */
function smooth3(x: Float64Array, w: number): Float64Array {
  const n = x.length;
  if (n < 3) return x;
  const out = new Float64Array(n);
  const hw = 0.5 * (1 - w);
  out[0] = hw * x[0] + w * x[0] + hw * x[1];
  for (let i = 1; i < n - 1; i++) {
    out[i] = hw * x[i - 1] + w * x[i] + hw * x[i + 1];
  }
  out[n - 1] = hw * x[n - 2] + w * x[n - 1] + hw * x[n - 1];
  return out;
}

/** In-place iterative radix-2 Cooley-Tukey forward FFT (`re`, `im` length must be a power of 2). */
function fftRadix2(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; (j & bit) !== 0; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let tmp = re[i];
      re[i] = re[j];
      re[j] = tmp;
      tmp = im[i];
      im[i] = im[j];
      im[j] = tmp;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang);
    const wIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let curRe = 1;
      let curIm = 0;
      for (let j = 0; j < half; j++) {
        const uIdx = i + j;
        const vIdx = uIdx + half;
        const uRe = re[uIdx];
        const uIm = im[uIdx];
        const vRe = re[vIdx] * curRe - im[vIdx] * curIm;
        const vIm = re[vIdx] * curIm + im[vIdx] * curRe;
        re[uIdx] = uRe + vRe;
        im[uIdx] = uIm + vIm;
        re[vIdx] = uRe - vRe;
        im[vIdx] = uIm - vIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
      }
    }
  }
}

/** Normalized autocorrelation via radix-2 FFT matching `_ac(x, m)` in `hl_quantizer.py`. */
function autocorr(
  x: Float64Array,
  m: number,
  scratchRe?: Float64Array,
  scratchIm?: Float64Array,
): Float64Array {
  const minLen = Math.max(256, 2 * m);
  let nf = 256;
  while (nf < minLen) nf <<= 1;

  const re = scratchRe && scratchRe.length === nf ? scratchRe : new Float64Array(nf);
  const im = scratchIm && scratchIm.length === nf ? scratchIm : new Float64Array(nf);
  re.fill(0);
  im.fill(0);
  const copyLen = Math.min(x.length, nf);
  for (let i = 0; i < copyLen; i++) re[i] = x[i];

  fftRadix2(re, im);
  for (let i = 0; i < nf; i++) {
    re[i] = re[i] * re[i] + im[i] * im[i];
    im[i] = 0;
  }
  // Power spectrum of a real signal is real & even, so forward FFT / nf equals inverse FFT.
  fftRadix2(re, im);

  const invNf = 1 / nf;
  const a0 = re[0] * invNf;
  const denom = a0 + 1e-9;
  const out = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    out[i] = (re[i] * invNf) / denom;
  }
  return out;
}

/** Harmonic comb scoring matching `_cb(ac, lg, w2, wh, w4, pos)` in `hl_quantizer.py`. */
function combScore(
  ac: Float64Array,
  lg: Int32Array,
  w2: number,
  wh: number,
  w4 = 0,
  pos = true,
): Float64Array {
  const m = ac.length;
  const n = lg.length;
  const v = new Float64Array(n);
  const val = (idx: number): number => {
    const a = ac[idx];
    return pos ? (a > 0 ? a : 0) : a;
  };
  const loHalf = pos ? 2 : 1;

  for (let i = 0; i < n; i++) {
    const l = lg[i];
    let s = l >= 1 && l < m ? val(l) : 0;
    if (w2 !== 0) {
      const k = roundHalfToEven(l * 2);
      if (k >= 1 && k < m) s += w2 * val(k);
    }
    if (wh !== 0) {
      const k = pos ? Math.floor(l / 2) : roundHalfToEven(l * 0.5);
      if (k >= loHalf && k < m) s += wh * val(k);
    }
    if (w4 !== 0) {
      const k = roundHalfToEven(l * 4);
      if (k >= 1 && k < m) s += w4 * val(k);
    }
    v[i] = s;
  }
  return v;
}

/** Binary search (`side='left'`) matching `np.searchsorted(arr, value)`. */
function searchSortedLeft(arr: Float64Array, value: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Piecewise-linear interpolation with endpoint clamping matching `np.interp`. */
function interpScalar(x: number, xp: Float64Array, fp: Float64Array): number {
  const n = xp.length;
  if (n === 0) return 0;
  if (n === 1 || x <= xp[0]) return fp[0];
  if (x >= xp[n - 1]) return fp[n - 1];
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (xp[mid] <= x) lo = mid;
    else hi = mid;
  }
  const dx = xp[hi] - xp[lo];
  if (dx <= 0) return fp[lo];
  return fp[lo] + ((x - xp[lo]) / dx) * (fp[hi] - fp[lo]);
}

function interpArray(xs: Float64Array, xp: Float64Array, fp: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) {
    out[i] = interpScalar(xs[i], xp, fp);
  }
  return out;
}

/** Linear boundary extrapolation matching `_ext(bt, p, k)` in `hl_quantizer.py`. */
function extendBeats(
  bt: Float64Array,
  p: number,
  k = 1,
): { et: Float64Array; eb: Float64Array } {
  const nb = bt.length;
  const ds = nb >= 2 ? Math.max(0.15, bt[1] - bt[0]) : p;
  const de = nb >= 2 ? Math.max(0.15, bt[nb - 1] - bt[nb - 2]) : p;
  const total = nb + 2 * k;
  const et = new Float64Array(total);
  const eb = new Float64Array(total);

  for (let i = 0; i < k; i++) {
    et[i] = bt[0] - (k - i) * ds;
    eb[i] = i - k;
  }
  for (let i = 0; i < nb; i++) {
    et[k + i] = bt[i];
    eb[k + i] = i;
  }
  for (let i = 0; i < k; i++) {
    et[k + nb + i] = bt[nb - 1] + (i + 1) * de;
    eb[k + nb + i] = nb + i;
  }
  return { et, eb };
}

/** Safe O(n) bounded-memory fallback used ONLY when a pathological MIDI exceeds `MAX_QUANTIZER_FRAMES`. */
function quantizeBoundedFallback(
  oa: Float64Array,
  fa: Float64Array,
  pa: Int32Array,
  va: Float64Array,
  ix: Int32Array,
  ow: Float64Array,
  fw: Float64Array,
): HlQuantizeResult {
  const n = pa.length;
  const dts: number[] = [];
  for (let i = 1; i < n; i++) {
    const d = ow[i] - ow[i - 1];
    if (d >= 0.05 && d <= 2.4) dts.push(d);
  }
  const medDt = dts.length > 0 ? medianOf(dts) : 0.5;
  let beatSec = medDt;
  while (beatSec < 0.3) beatSec *= 2;
  while (beatSec > 1.2) beatSec *= 0.5;
  const bpm = Math.max(40, Math.min(200, 60 / beatSec));
  const tm = ow[0];

  const onsetQuarter = new Float64Array(n);
  const durationQuarter = new Float64Array(n);
  const localBpm = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const oi = ix[i];
    const qStart = ((ow[i] - tm) * bpm) / 60;
    const qDur = Math.max(0.06, ((fw[i] - ow[i]) * bpm) / 60);
    onsetQuarter[oi] = roundHalfToEven(qStart * 4) / 4;
    durationQuarter[oi] = Math.max(0.25, roundHalfToEven(qDur * 4) / 4);
    localBpm[oi] = bpm;
  }
  const hands = splitPianoHandsHl(oa, fa, pa, va);
  return { onsetQuarter, durationQuarter, localBpm, hands };
}

const DM_GRID = [0.125, 0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 4.0];
const DW_GRID = [0.75, 1.0, 1.05, 0.8, 1.05, 0.8, 0.95, 0.65, 0.6];
const D4_GRID = [0.25, 0.5, 0.75, 1.0];
const D5_GRID = [0.25, 0.5, 1.0, 1.5, 2.0];
const ID5_GRID = [4.0, 2.0, 1.0, 1 / 1.5, 0.5];
const D32_GRID = [0.125, 0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 4.0, 6.0, 8.0];
const D16_GRID = D32_GRID.slice(1);
const DTR_GRID = [1 / 3, 2 / 3, 1.0, 1.5, 2.0, 3.0, 4.0];
const LOG2_D32 = D32_GRID.map((v) => Math.log2(v));
const LOG2_D16 = D16_GRID.map((v) => Math.log2(v));
const LOG2_DTR = DTR_GRID.map((v) => Math.log2(v));

function nearestGrid(logVal: number, grid: number[], logGrid: number[]): number {
  let bestIdx = 0;
  let bestErr = Math.abs(logVal - logGrid[0]);
  for (let i = 1; i < logGrid.length; i++) {
    const err = Math.abs(logVal - logGrid[i]);
    if (err < bestErr) {
      bestErr = err;
      bestIdx = i;
    }
  }
  return grid[bestIdx];
}

/**
 * Track tempo and quantize raw expressive piano MIDI note events into musical quarter-note
 * onsets, durations, local tempo (BPM), and HL hand assignments.
 */
export function quantizeExpressiveMidiHl(
  onsetSec: NumericArray,
  offsetSec: NumericArray,
  pitch: NumericArray,
  velocity: NumericArray,
): HlQuantizeResult {
  const n = pitch.length;
  if (n === 0) {
    return {
      onsetQuarter: new Float64Array(0),
      durationQuarter: new Float64Array(0),
      localBpm: new Float64Array(0),
      hands: new Int8Array(0),
    };
  }

  const oa = new Float64Array(n);
  const fa = new Float64Array(n);
  const pa = new Int32Array(n);
  const va = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    const oi = cleanFinite(onsetSec[i], 0);
    const fi = cleanFinite(offsetSec[i], 0);
    const pi = cleanFinite(pitch[i], 60);
    const vi = cleanFinite(velocity[i], 64);
    oa[i] = oi;
    fa[i] = fi > oi + 0.015 ? fi : oi + 0.015;
    pa[i] = pi <= 0 ? 0 : pi >= 127 ? 127 : Math.trunc(pi);
    va[i] = vi <= 1 ? 1 : vi >= 127 ? 127 : vi;
  }

  if (n === 1) {
    const dur = Math.max(0.25, roundHalfToEven(Math.max(0.05, fa[0] - oa[0]) * 8) / 4);
    return {
      onsetQuarter: Float64Array.of(0),
      durationQuarter: Float64Array.of(dur),
      localBpm: Float64Array.of(120),
      hands: Int8Array.of(pa[0] >= 60 ? 1 : 0),
    };
  }

  // Lexicographic sort by (onset, pitch), stable by original index
  const ix = new Int32Array(n);
  for (let i = 0; i < n; i++) ix[i] = i;
  ix.sort((a, b) => {
    const do_ = oa[a] - oa[b];
    if (do_ !== 0) return do_;
    const dp = pa[a] - pa[b];
    if (dp !== 0) return dp;
    return a - b;
  });

  const on = new Float64Array(n);
  const off = new Float64Array(n);
  const ps = new Int32Array(n);
  const vel = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const k = ix[i];
    on[i] = oa[k];
    off[i] = fa[k];
    ps[i] = pa[k];
    vel[i] = va[k];
  }

  // Stage 0: Fermata / huge inter-note gap log-compression (hardened: active for all n >= 2!)
  const ow = new Float64Array(on);
  if (n >= 2) {
    const dr = new Float64Array(n - 1);
    const posDr: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      const raw = on[i + 1] - on[i];
      const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(1e12, raw)) : 1e12;
      dr[i] = clamped;
      if (clamped > 0.03) posDr.push(clamped);
    }
    const medPos = posDr.length > 0 ? medianOf(posDr) : 0.25;
    const cg = Math.max(1.8, Math.min(3.2, 6 * Math.max(0.08, medPos)));
    let hasExcess = false;
    for (let i = 0; i < n - 1; i++) {
      if (dr[i] > cg) {
        hasExcess = true;
        break;
      }
    }
    if (hasExcess) {
      let acc = on[0];
      ow[0] = acc;
      for (let i = 0; i < n - 1; i++) {
        const d = dr[i];
        acc += d > cg ? cg + 0.45 * Math.log1p(d - cg) : d;
        ow[i + 1] = acc;
      }
    }
  }

  const fw = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const rawDur = off[i] - on[i];
    const safeDur = Number.isFinite(rawDur) ? Math.max(0.015, Math.min(1e6, rawDur)) : 0.015;
    fw[i] = ow[i] + safeDur;
  }

  // Stage 1: Harmonic-bass + chroma + agogic salience O(t) at 50 Hz
  const fps = 50;
  const tm = ow[0];
  const rawNf = Math.max(16, Math.ceil((ow[n - 1] - tm) * fps) + 8);
  if (!Number.isFinite(rawNf) || rawNf > MAX_QUANTIZER_FRAMES) {
    return quantizeBoundedFallback(oa, fa, pa, va, ix, ow, fw);
  }
  const nf = Math.min(MAX_QUANTIZER_FRAMES, rawNf);
  const fidxScalar = (t: number): number => {
    const r = roundHalfToEven((t - tm) * fps);
    return r <= 0 ? 0 : r >= nf - 1 ? nf - 1 : r;
  };

  const vm = medianOf(vel);
  let vMean = 0;
  for (let i = 0; i < n; i++) vMean += vel[i];
  vMean /= n;
  let vVar = 0;
  for (let i = 0; i < n; i++) {
    const dv = vel[i] - vMean;
    vVar += dv * dv;
  }
  const vs = Math.max(10, Math.sqrt(vVar / n));

  const gtl: number[] = [];
  const gsl: number[] = [];
  const ng = new Int32Array(n);
  let i = 0;
  let g = 0;
  let lc = 0;
  let lb = -1;

  while (i < n) {
    const t0 = ow[i];
    let j = i + 1;
    while (j < n && ow[j] - ow[j - 1] <= 0.024 && ow[j] - t0 <= 0.042) j++;
    const c = j - i;
    for (let k = i; k < j; k++) ng[k] = g;
    const midOff = c >> 1;
    const gMed = (c & 1) === 1 ? ow[i + midOff] : 0.5 * (ow[i + midOff - 1] + ow[i + midOff]);
    gtl.push(gMed);

    let p0 = ps[i];
    let p1 = ps[i];
    let cm = 0;
    let maxVel = vel[i];
    let maxDur = fw[i] - ow[i];
    for (let k = i; k < j; k++) {
      const pv = ps[k];
      if (pv < p0) p0 = pv;
      if (pv > p1) p1 = pv;
      cm |= 1 << (pv % 12);
      if (vel[k] > maxVel) maxVel = vel[k];
      const dk = fw[k] - ow[k];
      if (dk > maxDur) maxDur = dk;
    }

    let hb = 0;
    if (p0 <= 57) {
      if (lb >= 0 && p0 % 12 !== lb % 12) hb += 0.7;
      lb = p0;
    }
    if (lc !== 0 && (cm & ~lc) !== 0 && c >= 2) hb += 0.25;
    lc = cm;

    const vz = Math.max(0, Math.min(2, (maxVel - vm) / vs));
    const sal =
      0.55 +
      0.55 * Math.log1p(c) +
      (p0 <= 55 ? 0.6 : p0 <= 60 ? 0.24 : 0) +
      (p1 - p0 >= 14 ? 0.65 : 0) +
      hb +
      0.28 * vz +
      0.25 * Math.min(1.5, maxDur);
    gsl.push(sal);
    g++;
    i = j;
  }

  const ngroups = gtl.length;
  const gt = Float64Array.from(gtl);
  const gs = Float64Array.from(gsl);

  if (ngroups === 1) {
    const onsetQuarter = new Float64Array(n);
    const durationQuarter = new Float64Array(n);
    const localBpm = new Float64Array(n);
    localBpm.fill(120);
    for (let k = 0; k < n; k++) {
      const oi = ix[k];
      durationQuarter[oi] = Math.max(1, roundHalfToEven(Math.max(0.05, off[k] - on[k]) * 8)) / 4;
    }
    const hands = splitPianoHandsHl(oa, fa, pa, va);
    return { onsetQuarter, durationQuarter, localBpm, hands };
  }

  const dts = new Float64Array(ngroups - 1);
  for (let k = 0; k < ngroups - 1; k++) dts[k] = gt[k + 1] - gt[k];
  const md = Math.max(0.05, medianOf(dts));
  for (let k = 0; k < ngroups; k++) {
    const d = k < ngroups - 1 ? dts[k] : md;
    const lgv = Math.max(0, Math.min(2, Math.log1p(d / md)));
    gs[k] *= 0.75 + 0.45 * lgv;
  }

  const bins = new Float64Array(nf);
  for (let k = 0; k < ngroups; k++) {
    bins[fidxScalar(gt[k])] += gs[k];
  }

  const gKer = new Float64Array(7);
  for (let d = -3; d <= 3; d++) gKer[d + 3] = gauss(d, 0.9);
  const oss = new Float64Array(nf);
  for (let t = 0; t < nf; t++) {
    let acc = 0;
    for (let d = -3; d <= 3; d++) {
      const src = t + d;
      if (src >= 0 && src < nf) acc += bins[src] * gKer[d + 3];
    }
    oss[t] = acc;
  }

  let ossMean = 0;
  for (let t = 0; t < nf; t++) ossMean += oss[t];
  ossMean /= nf;

  if (nf > 100) {
    const cs = new Float64Array(nf + 1);
    for (let t = 0; t < nf; t++) cs[t + 1] = cs[t] + oss[t];
    const base = 0.35 * (ossMean + 1e-6);
    for (let t = 0; t < nf; t++) {
      const l = t > 50 ? t - 50 : 0;
      const r = t + 51 < nf ? t + 51 : nf;
      const denom = base + (0.65 * (cs[r] - cs[l])) / Math.max(1, r - l) + 1e-6;
      oss[t] /= denom;
    }
  } else {
    const denom = ossMean + 1e-6;
    for (let t = 0; t < nf; t++) oss[t] /= denom;
  }

  const odp = new Float64Array(nf);
  for (let t = 0; t < nf; t++) odp[t] = Math.tanh(oss[t] / 2.2);

  // Stage 2: Top-2 octave-unbiased global beat-period candidates
  let cands: number[] = [25];
  if (nf >= 40 && ngroups >= 6) {
    let meanOss = 0;
    for (let t = 0; t < nf; t++) meanOss += oss[t];
    meanOss /= nf;
    const ossZero = new Float64Array(nf);
    for (let t = 0; t < nf; t++) ossZero[t] = oss[t] - meanOss;

    const ac = autocorr(ossZero, nf);
    const mnl = 12;
    const mxl = Math.min(nf - 1, 82);
    if (mxl > mnl + 2) {
      const lgLen = mxl - mnl + 1;
      const lg = new Int32Array(lgLen);
      for (let k = 0; k < lgLen; k++) lg[k] = mnl + k;
      const cw = combScore(ac, lg, 0.55, 0.3, 0.18, false);

      const tl: number[] = [];
      for (let pk = 0; pk < 5; pk++) {
        let bi = 0;
        let best = cw[0];
        for (let k = 1; k < lgLen; k++) {
          if (cw[k] > best) {
            best = cw[k];
            bi = k;
          }
        }
        if (best <= 0) break;
        const lv = lg[bi];
        tl.push(lv);
        const loSup = Math.max(0, Math.trunc(bi - 0.08 * lv));
        const hiSup = Math.min(lgLen, Math.trunc(bi + 0.08 * lv) + 1);
        for (let k = loSup; k < hiSup; k++) cw[k] = -1e9;
      }

      const ratios = [1, 0.5, 2, 1 / 3, 2 / 3, 1.5];
      const rawSec: number[] = [];
      for (const lv of tl) {
        const baseSec = lv / fps;
        for (const r of ratios) {
          const s = baseSec * r;
          if (s >= 0.25 && s <= 1.6) rawSec.push(s);
        }
      }
      rawSec.sort((a, b) => a - b);
      const ded: number[] = [];
      for (const s of rawSec) {
        if (ded.length === 0 || s > ded[ded.length - 1] * 1.04) ded.push(s);
      }

      const i1: number[] = [];
      const w1: number[] = [];
      let w1s = 1e-9;
      for (let k = 0; k < dts.length; k++) {
        const d = dts[k];
        if (d >= 0.045 && d <= 2.4) {
          i1.push(d);
          const wk = 0.5 * (gs[k] + gs[k + 1]);
          w1.push(wk);
          w1s += wk;
        }
      }

      if (i1.length >= 4 && ded.length > 0) {
        const mio = medianOf(i1);
        const scored: Array<[number, number]> = [];

        for (const q of ded) {
          const li = roundHalfToEven(q * fps);
          if (li < 1 || li >= nf) continue;
          const al = Math.max(0, ac[li]);
          const a2 = 2 * li < nf ? Math.max(0, ac[2 * li]) : 0;
          const liHalf = Math.floor(li / 2);
          const ah = liHalf >= 1 ? Math.max(0, ac[liHalf]) : 0;
          const liThird = Math.floor(li / 3);
          const b3 =
            liThird >= mnl && ac[liThird] > 0.6 * Math.max(0.05, al)
              ? 0.22 * ac[liThird]
              : 0;
          const bpm = 60 / q;
          const sp = a2 > al * 1.15 && bpm > 125 ? 0.18 * (a2 - al) : 0;

          let f1Num = 0;
          let tfCount = 0;
          for (let k = 0; k < i1.length; k++) {
            const r = i1[k] / q;
            let bestDm = 0;
            for (let mIdx = 0; mIdx < DM_GRID.length; mIdx++) {
              const dm = DM_GRID[mIdx];
              const sc = gauss(Math.abs(r - dm) / dm, 0.115) * DW_GRID[mIdx];
              if (sc > bestDm) bestDm = sc;
            }
            f1Num += bestDm * w1[k];

            const tripDist = Math.min(Math.abs(r - 1 / 3), Math.abs(r - 2 / 3));
            if (tripDist < 0.055) {
              let minD4 = Infinity;
              for (let dIdx = 0; dIdx < D4_GRID.length; dIdx++) {
                const dist = Math.abs(r - D4_GRID[dIdx]);
                if (dist < minD4) minD4 = dist;
              }
              if (minD4 > 0.055) tfCount++;
            }
          }

          const f1 = f1Num / w1s;
          const tf = tfCount / i1.length;
          const ir = mio / q;
          const dpPen =
            ir > 0.95
              ? 0.35 * Math.min(1, ir - 0.95)
              : ir < 0.14
                ? 0.35 * Math.min(1, (0.14 - ir) / 0.1)
                : 0;
          const score =
            (0.85 * f1 + 1.05 * (al + 0.5 * a2 + 0.25 * ah) - b3 - sp - 0.55 * tf - dpPen) *
            (0.68 + 0.32 * gauss(Math.log2(bpm / 96), 0.68));
          scored.push([score, q * fps]);
        }

        scored.sort((a, b) => b[0] - a[0]);
        const oc: number[] = [];
        for (const [, pf] of scored) {
          let distinct = true;
          for (const c of oc) {
            if (Math.abs(Math.log(pf / c)) <= 0.12) {
              distinct = false;
              break;
            }
          }
          if (distinct) oc.push(pf);
          if (oc.length >= 2) break;
        }
        if (oc.length > 0) cands = oc;
      }
    }
  }

  // Stage 3: Hybrid tempogram + zero-bias Ellis DP + onset-peak snap + Top-2 rerank
  let gsSum = 0;
  for (let k = 0; k < ngroups; k++) gsSum += gs[k];
  const gsSumSafe = gsSum + 1e-9;

  // Reusable Hann window & 1024-point FFT scratch for tempogram windows (m = 300 -> fftLen = 1024)
  const winLen = 300;
  const hanning300 = new Float64Array(winLen);
  for (let k = 0; k < winLen; k++) {
    hanning300[k] = 0.5 - 0.5 * Math.cos((2 * Math.PI * k) / (winLen - 1));
  }
  const winBuf = new Float64Array(winLen);
  const fftRe1024 = new Float64Array(1024);
  const fftIm1024 = new Float64Array(1024);

  const solveCandidate = (p0f: number): { quality: number; bt: Float64Array; p0f: number } => {
    let lp: Float64Array;
    if (nf < 340) {
      lp = new Float64Array(nf);
      lp.fill(p0f);
    } else {
      const K = 21;
      const loArr = new Float64Array(K);
      const cp = new Float64Array(K);
      const cl = new Int32Array(K);
      const csArr = new Float64Array(K);
      const ap = new Float64Array(K);
      for (let k = 0; k < K; k++) {
        const l = -0.8 + (1.6 * k) / (K - 1);
        loArr[k] = l;
        const pVal = Math.max(11, Math.min(92.5, p0f * Math.pow(2, l)));
        cp[k] = pVal;
        cl[k] = roundHalfToEven(pVal);
        csArr[k] = pVal / fps;
        ap[k] = 0.16 * l * l;
      }

      const ctList: number[] = [];
      for (let c = 150; c < nf - 149; c += 40) ctList.push(c);
      const mw = ctList.length;
      const ctArr = Float64Array.from(ctList);
      const em = new Float64Array(mw * K);

      for (let wi = 0; wi < mw; wi++) {
        const c = ctList[wi];
        const sStart = c - 150;
        let sMean = 0;
        for (let k = 0; k < winLen; k++) sMean += oss[sStart + k];
        sMean /= winLen;
        for (let k = 0; k < winLen; k++) winBuf[k] = (oss[sStart + k] - sMean) * hanning300[k];

        const acWin = autocorr(winBuf, winLen, fftRe1024, fftIm1024);
        const v = combScore(acWin, cl, 0.48, 0.24, 0, true);

        const i0 = searchSortedLeft(gt, tm + (c - 150) / fps);
        const i1_ = searchSortedLeft(gt, tm + (c + 150) / fps);
        if (i1_ - i0 >= 5) {
          const li: number[] = [];
          for (let k = i0; k < i1_ - 1; k++) {
            const d = gt[k + 1] - gt[k];
            if (d >= 0.045 && d <= 2.2) li.push(d);
          }
          if (li.length >= 4) {
            const invNLi = 1 / li.length;
            for (let k = 0; k < K; k++) {
              const csk = csArr[k];
              let sumG = 0;
              for (let j = 0; j < li.length; j++) {
                const ratio = li[j] / csk;
                let minRel = Infinity;
                for (let dIdx = 0; dIdx < 5; dIdx++) {
                  const err = Math.abs(ratio - D5_GRID[dIdx]) * ID5_GRID[dIdx];
                  if (err < minRel) minRel = err;
                }
                sumG += gauss(minRel, 0.12);
              }
              v[k] = 0.72 * v[k] + 0.28 * sumG * invNLi;
            }
          }
        }
        const rowOff = wi * K;
        for (let k = 0; k < K; k++) em[rowOff + k] = v[k];
      }

      const dp = new Float64Array(mw * K);
      dp.fill(-1e9);
      const bp = new Int32Array(mw * K);
      for (let k = 0; k < K; k++) dp[k] = em[k] - 1.4 * ap[k];

      const tr = new Float64Array(K * K);
      for (let a = 0; a < K; a++) {
        for (let b = 0; b < K; b++) {
          const dl = loArr[a] - loArr[b];
          tr[a * K + b] = 5.5 * dl * dl;
        }
      }

      for (let wi = 1; wi < mw; wi++) {
        const prevRow = (wi - 1) * K;
        const curRow = wi * K;
        for (let b = 0; b < K; b++) {
          let bestA = 0;
          let bestVal = dp[prevRow] - tr[b];
          for (let a = 1; a < K; a++) {
            const val = dp[prevRow + a] - tr[a * K + b];
            if (val > bestVal) {
              bestVal = val;
              bestA = a;
            }
          }
          bp[curRow + b] = bestA;
          dp[curRow + b] = bestVal + em[curRow + b] - ap[b];
        }
      }

      const pk = new Int32Array(mw);
      const lastRow = (mw - 1) * K;
      let bestK = 0;
      let bestLast = dp[lastRow];
      for (let k = 1; k < K; k++) {
        if (dp[lastRow + k] > bestLast) {
          bestLast = dp[lastRow + k];
          bestK = k;
        }
      }
      pk[mw - 1] = bestK;
      for (let wi = mw - 2; wi >= 0; wi--) {
        pk[wi] = bp[(wi + 1) * K + pk[wi + 1]];
      }

      const chosenP = new Float64Array(mw);
      for (let wi = 0; wi < mw; wi++) chosenP[wi] = cp[pk[wi]];
      const smoothedP = smooth3(chosenP, 0.6);

      lp = new Float64Array(nf);
      for (let t = 0; t < nf; t++) lp[t] = interpScalar(t, ctArr, smoothedP);
    }

    let maxLp = lp[0];
    for (let t = 1; t < nf; t++) if (lp[t] > maxLp) maxLp = lp[t];
    const ms = Math.min(nf, roundHalfToEven(1.68 * maxLp) + 8);
    const ld = new Float64Array(ms + 1);
    for (let d = 0; d <= ms; d++) ld[d] = Math.log(d < 1 ? 1 : d);

    const sc = new Float64Array(nf);
    sc.fill(-1e12);
    const bk = new Int32Array(nf);
    bk.fill(-1);
    const ie = Math.min(nf, roundHalfToEven(lp[0] * 1.5) + 1);
    for (let t = 0; t < ie; t++) sc[t] = odp[t] - 0.22;

    for (let t = 1; t < nf; t++) {
      const pt = lp[t];
      const lo = Math.max(0, roundHalfToEven(t - 1.62 * pt));
      const hi = roundHalfToEven(t - 0.62 * pt);
      if (hi <= lo) continue;
      const logPt = Math.log(pt);
      let bestS = lo;
      let bestVal = -Infinity;
      for (let s = lo; s < hi; s++) {
        const lag = t - s;
        const dl = ld[lag <= ms ? lag : ms] - logPt;
        const val = sc[s] - 14 * dl * dl;
        if (val > bestVal) {
          bestVal = val;
          bestS = s;
        }
      }
      const bv = bestVal + odp[t] - 0.22;
      if (bv > sc[t]) {
        sc[t] = bv;
        bk[t] = bestS;
      }
    }

    const tl = Math.max(0, nf - roundHalfToEven(lp[nf - 1] * 1.5) - 1);
    let bestEnd = tl;
    let bestEndVal = sc[tl];
    for (let t = tl + 1; t < nf; t++) {
      if (sc[t] > bestEndVal) {
        bestEndVal = sc[t];
        bestEnd = t;
      }
    }

    const bsRev: number[] = [];
    let cur = bestEnd;
    while (cur >= 0) {
      bsRev.push(cur);
      cur = bk[cur];
    }

    let bt: Float64Array;
    if (bsRev.length >= 4) {
      const nb = bsRev.length;
      bt = new Float64Array(nb);
      for (let k = 0; k < nb; k++) bt[k] = tm + bsRev[nb - 1 - k] / fps;
    } else {
      const count = Math.max(1, Math.ceil(nf / p0f));
      bt = new Float64Array(count);
      for (let k = 0; k < count; k++) bt[k] = tm + (k * p0f) / fps;
    }

    // Onset-peak beat snapping
    if (bt.length >= 3 && ngroups >= 3) {
      const sn = new Float64Array(bt);
      for (let bi = 0; bi < bt.length; bi++) {
        const bti = bt[bi];
        const i0 = searchSortedLeft(gt, bti - 0.045);
        const i1_ = searchSortedLeft(gt, bti + 0.045);
        if (i1_ > i0) {
          let bestIdx = i0;
          let bestSal = gs[i0] * gauss(gt[i0] - bti, 0.025);
          for (let k = i0 + 1; k < i1_; k++) {
            const val = gs[k] * gauss(gt[k] - bti, 0.025);
            if (val > bestSal) {
              bestSal = val;
              bestIdx = k;
            }
          }
          const btCand = gt[bestIdx];
          const loLim = bi > 0 ? sn[bi - 1] + 0.12 : -1e9;
          const hiLim = bi + 1 < bt.length ? bt[bi + 1] - 0.12 : 1e9;
          if (btCand > loLim && btCand < hiLim) sn[bi] = btCand;
        }
      }
      bt = sn;
    }

    const { et: et1, eb: eb1 } = extendBeats(bt, p0f / fps, 1);
    let f4Num = 0;
    for (let k = 0; k < ngroups; k++) {
      const qk = interpScalar(gt[k], et1, eb1);
      const fr = qk - Math.floor(qk);
      f4Num += gauss(gridErr(fr, 4), 0.045) * gs[k];
    }
    const f4 = f4Num / gsSumSafe;

    let bslSum = 0;
    for (let k = 0; k < bt.length; k++) bslSum += odp[fidxScalar(bt[k])];
    const bsl = bslSum / bt.length;

    let mb_ = 100;
    let rg = 0.1;
    if (bt.length >= 2) {
      const ib = new Float64Array(bt.length - 1);
      for (let k = 0; k < ib.length; k++) ib[k] = bt[k + 1] - bt[k];
      mb_ = 60 / Math.max(0.12, medianOf(ib));
      if (ib.length >= 2) {
        let rgSum = 0;
        let prevLog = Math.log2(Math.max(0.12, ib[0]));
        for (let k = 1; k < ib.length; k++) {
          const curLog = Math.log2(Math.max(0.12, ib[k]));
          rgSum += Math.abs(curLog - prevLog);
          prevLog = curLog;
        }
        rg = rgSum / (ib.length - 1);
      }
    }

    const quality =
      (1.1 * f4 + 0.75 * bsl - 0.6 * rg) * (0.78 + 0.22 * gauss(Math.log2(mb_ / 98), 0.72));
    return { quality, bt, p0f };
  };

  let bestQ = -Infinity;
  let bt: Float64Array = Float64Array.of(tm);
  let p0 = cands[0];
  for (let ci = 0; ci < cands.length; ci++) {
    const res = solveCandidate(cands[ci]);
    const q2 = res.quality + 0.03 * (cands.length - ci);
    if (q2 > bestQ) {
      bestQ = q2;
      bt = res.bt;
      p0 = res.p0f;
    }
  }

  // Stage 4: Rubato-preserving octave scaling + Duple/Triplet/32nd Beat-Mode DP
  let bsc = 1;
  let pof = 0;
  if (bt.length >= 8) {
    const ib = new Float64Array(bt.length - 1);
    for (let k = 0; k < ib.length; k++) ib[k] = bt[k + 1] - bt[k];
    const mb_ = 60 / Math.max(0.12, medianOf(ib));
    if (mb_ > 132) {
      let seSum = 0;
      let seCnt = 0;
      let soSum = 0;
      let soCnt = 0;
      for (let k = 0; k < bt.length; k++) {
        const sVal = oss[fidxScalar(bt[k])];
        if ((k & 1) === 0) {
          seSum += sVal;
          seCnt++;
        } else {
          soSum += sVal;
          soCnt++;
        }
      }
      const se = seSum / Math.max(1, seCnt);
      const so = soSum / Math.max(1, soCnt);
      if (Math.abs(se - so) / Math.max(0.1, 0.5 * (se + so)) > 0.2 || mb_ > 175) {
        bsc = 0.5;
        pof = se >= so ? 0 : -0.5;
      }
    }
  }

  const { et, eb } = extendBeats(bt, p0 / fps, 2);
  for (let k = 0; k < eb.length; k++) eb[k] = eb[k] * bsc + pof;
  const gqc = interpArray(gt, et, eb);
  const bsh = Math.floor(gqc[0]);
  for (let k = 0; k < gqc.length; k++) gqc[k] -= bsh;
  for (let k = 0; k < eb.length; k++) eb[k] -= bsh;

  const mb = Math.max(1, Math.min(MAX_QUANTIZER_FRAMES, Math.floor(gqc[ngroups - 1]) + 1));
  const gb = new Int32Array(ngroups);
  const blen = new Int32Array(mb);
  const cd = new Float64Array(mb);
  const ctCost = new Float64Array(mb);

  for (let k = 0; k < ngroups; k++) {
    let b = Math.floor(gqc[k]);
    if (b < 0) b = 0;
    else if (b >= mb) b = mb - 1;
    gb[k] = b;
    const gf = gqc[k] - b;
    blen[b]++;
    cd[b] += gridErr(gf, 4);
    ctCost[b] += gridErr(gf, 3) + 0.04;
  }

  let c0 = cd[0];
  let c1 = ctCost[0] + 0.1;
  const bpm0 = new Int8Array(mb);
  const bpm1 = new Int8Array(mb);
  for (let b = 1; b < mb; b++) {
    let n0: number;
    let b0: number;
    if (c0 <= c1 + 0.16) {
      n0 = c0;
      b0 = 0;
    } else {
      n0 = c1 + 0.16;
      b0 = 1;
    }
    let n1: number;
    let b1: number;
    if (c0 + 0.16 <= c1) {
      n1 = c0 + 0.16;
      b1 = 0;
    } else {
      n1 = c1;
      b1 = 1;
    }
    c0 = n0 + cd[b];
    c1 = n1 + ctCost[b];
    bpm0[b] = b0;
    bpm1[b] = b1;
  }

  const mdMode = new Int8Array(mb);
  mdMode[mb - 1] = c1 < c0 ? 1 : 0;
  for (let b = mb - 2; b >= 0; b--) {
    mdMode[b] = mdMode[b + 1] === 0 ? bpm0[b + 1] : bpm1[b + 1];
  }

  const gqq = new Float64Array(ngroups);
  for (let k = 0; k < ngroups; k++) {
    const b = gb[k];
    const sub = mdMode[b] === 1 ? 3 : blen[b] >= 5 ? 8 : 4;
    gqq[k] = roundHalfToEven(gqc[k] * sub) / sub;
  }

  const etMids = new Float64Array(et.length - 1);
  const etDts = new Float64Array(et.length - 1);
  for (let k = 0; k < etMids.length; k++) {
    etMids[k] = 0.5 * (et[k] + et[k + 1]);
    etDts[k] = Math.max(0.12, et[k + 1] - et[k]) / bsc;
  }
  const smEtDts = smooth3(etDts, 0.56);
  const etBpms = new Float64Array(smEtDts.length);
  for (let k = 0; k < smEtDts.length; k++) {
    etBpms[k] = Math.max(24, Math.min(320, 60 / smEtDts[k]));
  }
  const nbpm = interpArray(ow, etMids, etBpms);

  // Stage 5: Voice-aware HL-Hand duration recovery
  const nqs = new Float64Array(n);
  const dq0 = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const gk = ng[k];
    nqs[k] = gqq[gk];
    const rawD = interpScalar(fw[k], et, eb) - gqc[gk];
    dq0[k] = rawD > 0.06 ? rawD : 0.06;
  }

  const rawHands = splitPianoHandsHl(oa, fa, pa, va);
  const hs = new Int8Array(n);
  for (let k = 0; k < n; k++) hs[k] = rawHands[ix[k]];

  const nq = new Float64Array(n);
  nq.fill(Infinity);
  const ndp = new Int32Array(n);
  ndp.fill(99);

  for (let h = 0; h <= 1; h++) {
    const hiIdx: number[] = [];
    for (let k = 0; k < n; k++) if (hs[k] === h) hiIdx.push(k);
    const mh = hiIdx.length;
    if (mh < 2) continue;

    const gr: number[] = [0];
    for (let p = 1; p < mh; p++) {
      if (nqs[hiIdx[p]] > nqs[hiIdx[p - 1]] + 1e-4) gr.push(p);
    }
    gr.push(mh);

    for (let gi = 0; gi < gr.length - 2; gi++) {
      const a = gr[gi];
      const b_ = gr[gi + 1];
      const c = gr[gi + 1];
      const d_ = gr[gi + 2];
      const ioi = nqs[hiIdx[c]] - nqs[hiIdx[a]];
      for (let p = a; p < b_; p++) {
        const oi = hiIdx[p];
        const curPitch = ps[oi];
        let minDp = 999;
        for (let q = c; q < d_; q++) {
          const dp = Math.abs(ps[hiIdx[q]] - curPitch);
          if (dp < minDp) minDp = dp;
        }
        nq[oi] = ioi;
        ndp[oi] = minDp;
      }
    }
  }

  const onsetQuarter = new Float64Array(n);
  const durationQuarter = new Float64Array(n);
  const localBpm = new Float64Array(n);

  for (let k = 0; k < n; k++) {
    const nqk = nq[k];
    const dq0k = dq0[k];
    let dqk = dq0k;
    if (nqk < 4.5) {
      const hm = dq0k > nqk * 1.15;
      if (hm) {
        if (ndp[k] <= 7 || dq0k <= nqk * 1.6) {
          dqk = 0.8 * nqk + 0.2 * Math.min(dq0k, nqk * 1.8);
        }
      } else if (dq0k >= nqk * 0.42 && (ndp[k] <= 12 || nqk <= 1.5)) {
        dqk = nqk;
      }
    }

    const nb = gb[ng[k]];
    const isTrip = mdMode[nb] === 1;
    const is32 = !isTrip && blen[nb] >= 5;
    const lqd = Math.log2(dqk > 0.06 ? dqk : 0.06);
    const snappedDur = isTrip
      ? nearestGrid(lqd, DTR_GRID, LOG2_DTR)
      : is32
        ? nearestGrid(lqd, D32_GRID, LOG2_D32)
        : nearestGrid(lqd, D16_GRID, LOG2_D16);

    const oi = ix[k];
    onsetQuarter[oi] = nqs[k];
    durationQuarter[oi] = snappedDur;
    localBpm[oi] = nbpm[k];
  }

  return { onsetQuarter, durationQuarter, localBpm, hands: rawHands };
}
