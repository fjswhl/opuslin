/**
 * HL Piano Hand Splitter (LH = 0, RH = 1) — 2-Pass Non-Causal EM-Viterbi.
 *
 * Pure zero-dependency TypeScript port of the certified `hl_hand_split.py` engine:
 * - Adaptive onset clustering & home-register estimation
 * - Biomechanical 14-semitone hand-span, held-note reach, and finger-count costs
 * - Pass 1 forward beam Viterbi -> Gaussian-smoothed non-causal hand trajectories
 * - Pass 2 guide-regularized Viterbi for coherent hand crossings & inner voices
 * - Strictly deterministic, permutation-equivariant, 100% note preservation.
 */

export type NumericArray = ArrayLike<number>;

/** Python 3 / NumPy round-half-to-even for exact cross-runtime parity. */
export function roundHalfToEven(x: number): number {
  const f = Math.floor(x);
  const diff = x - f;
  if (diff > 0.5) return f + 1;
  if (diff < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

/** Sanitize NaN / +/-Infinity to a finite default value. */
export function cleanFinite(v: number, fallback = 0): number {
  return Number.isFinite(v) ? v : fallback;
}

/** Exact NumPy median on a numeric array (creates sorted copy). */
export function medianOf(arr: NumericArray, length = arr.length): number {
  if (length <= 0) return 0;
  const copy = new Float64Array(length);
  for (let i = 0; i < length; i++) copy[i] = arr[i];
  copy.sort();
  const mid = length >> 1;
  return (length & 1) === 1 ? copy[mid] : 0.5 * (copy[mid - 1] + copy[mid]);
}

interface HandState {
  hp: number;
  ht: number;
  l0: number;
  h0: number;
  he: number;
}

interface BeamEntry {
  cost: number;
  ls: HandState;
  rs: HandState;
  sh: number;
  sp: number;
  st: number;
}

interface BackPtr {
  prevKey: number;
  k: number;
}

interface Cluster {
  t0: number;
  indices: Int32Array;
  pitches: Int32Array;
  offsets: Float64Array;
}

function packBeamKey(kl: number, kr: number): number {
  return (kl + 256) * 1024 + (kr + 256);
}

/**
 * Split raw piano MIDI note events into Left Hand (0) and Right Hand (1).
 *
 * Accepts raw note arrays in any order (seconds for onset/offset, MIDI 0..127 pitch,
 * velocity in 0..127 or 0..1). Returns an `Int8Array` of the same length aligned to
 * input indices (`0 = LH`, `1 = RH`).
 */
export function splitPianoHandsHl(
  onsetSec: NumericArray,
  offsetSec: NumericArray,
  pitch: NumericArray,
  _velocity?: NumericArray,
): Int8Array {
  const n = pitch.length;
  if (n === 0) return new Int8Array(0);

  const on = new Float64Array(n);
  const off = new Float64Array(n);
  const ps = new Int32Array(n);

  for (let i = 0; i < n; i++) {
    const oi = cleanFinite(onsetSec[i], 0);
    const fi = cleanFinite(offsetSec[i], 0);
    const pi = cleanFinite(pitch[i], 60);
    on[i] = oi;
    off[i] = fi > oi + 0.015 ? fi : oi + 0.015;
    ps[i] = pi <= 0 ? 0 : pi >= 127 ? 127 : Math.trunc(pi);
  }

  if (n === 1) {
    const single = new Int8Array(1);
    single[0] = ps[0] >= 60 ? 1 : 0;
    return single;
  }

  // Lexicographic sort by (onset, pitch), stable by original index
  const ix = new Int32Array(n);
  for (let i = 0; i < n; i++) ix[i] = i;
  ix.sort((a, b) => {
    const do_ = on[a] - on[b];
    if (do_ !== 0) return do_;
    const dp = ps[a] - ps[b];
    if (dp !== 0) return dp;
    return a - b;
  });

  // Adaptive chord-clustering gap from inter-onset median
  let gap = 0.038;
  if (n >= 8) {
    const posDiffs: number[] = [];
    for (let i = 1; i < n; i++) {
      const d = on[ix[i]] - on[ix[i - 1]];
      if (d > 0.015) posDiffs.push(d);
    }
    if (posDiffs.length >= 4) {
      gap = Math.min(0.038, Math.max(0.022, 0.42 * medianOf(posDiffs)));
    }
  }

  // Build simultaneous onset clusters sorted internally by (pitch, offset, original index)
  const clusters: Cluster[] = [];
  let idx = 0;
  while (idx < n) {
    const t0 = on[ix[idx]];
    let j = idx + 1;
    while (j < n && on[ix[j]] - t0 <= gap) j++;
    const m = j - idx;
    const indices = new Int32Array(m);
    const pitches = new Int32Array(m);
    const offsets = new Float64Array(m);

    if (m === 1) {
      const orig = ix[idx];
      indices[0] = orig;
      pitches[0] = ps[orig];
      offsets[0] = off[orig];
    } else {
      const order = new Int32Array(m);
      for (let k = 0; k < m; k++) order[k] = ix[idx + k];
      order.sort((a, b) => {
        const dp = ps[a] - ps[b];
        if (dp !== 0) return dp;
        const df = off[a] - off[b];
        if (df !== 0) return df;
        return a - b;
      });
      for (let k = 0; k < m; k++) {
        const orig = order[k];
        indices[k] = orig;
        pitches[k] = ps[orig];
        offsets[k] = off[orig];
      }
    }
    clusters.push({ t0, indices, pitches, offsets });
    idx = j;
  }

  const gc = clusters.length;
  const gt = new Float64Array(gc);
  const wideLow: number[] = [];
  const wideHigh: number[] = [];
  for (let g = 0; g < gc; g++) {
    const c = clusters[g];
    gt[g] = c.t0;
    const m = c.pitches.length;
    if (m >= 2 && c.pitches[m - 1] - c.pitches[0] >= 12) {
      wideLow.push(c.pitches[0]);
      wideHigh.push(c.pitches[m - 1]);
    }
  }

  // Adaptive home registers (LH / RH)
  let hl: number;
  let hr: number;
  if (wideLow.length >= 8) {
    wideLow.sort((a, b) => a - b);
    wideHigh.sort((a, b) => a - b);
    const midIdx = Math.floor(wideLow.length / 2);
    hl = 0.65 * wideLow[midIdx] + 17.15;
    hr = 0.65 * wideHigh[midIdx] + 24.85;
  } else {
    const sortedP = new Int32Array(ps);
    sortedP.sort();
    hl = 0.5 * sortedP[Math.floor(n / 4)] + 24.5;
    hr = 0.5 * sortedP[Math.floor((3 * n) / 4)] + 35.5;
  }
  hl = Math.min(58, Math.max(38, hl));
  hr = Math.max(62, Math.min(82, hr));
  const mid = 0.5 * (hl + hr);

  const step = (
    pitches: Int32Array,
    offsets: Float64Array,
    start: number,
    end: number,
    st: HandState,
    tg: number,
    gd: number | null,
    isRh: boolean,
    al: number,
    tw: number,
  ): { cost: number; next: HandState } => {
    const len = end - start;
    const lo = pitches[start];
    const hi = pitches[end - 1];
    const sp = hi - lo;
    let c =
      (sp > 14 ? (sp - 14) * 18 + 12 : sp > 12 ? (sp - 12) * 4 : 0) +
      (len > 5 ? (len - 5) * 22 : 0);

    const dt = tg - st.ht > 0.015 ? tg - st.ht : 0.015;
    const wt = 0.238 / (dt + 0.28) + 0.25;
    let mo = offsets[start];

    for (let i = start; i < end; i++) {
      const p = pitches[i];
      if (offsets[i] > mo) mo = offsets[i];
      c += Math.abs(p - st.hp) * wt;
      if (gd !== null) c += Math.abs(p - gd) * tw;
      if (isRh) {
        if (mid > p) c += (mid - p) * 0.38;
        if (54 > p) c += (54 - p) * 0.8;
      } else {
        if (p > mid) c += (p - mid) * 0.38;
        if (p > 66) c += (p - 66) * 0.8;
      }
    }

    const hld = tg < st.he - 0.025 && dt < 1.8;
    if (hld) {
      const es = (hi > st.h0 ? hi : st.h0) - (lo < st.l0 ? lo : st.l0);
      if (es > 14) c += (es - 14) * (dt < 0.6 ? 3.6 : 1.62);
    }

    const mn = 0.5 * (lo + hi);
    const np = dt < 0.5 ? (1 - al) * st.hp + al * mn : mn;
    const next: HandState =
      hld && st.he > mo
        ? { hp: np, ht: tg, l0: lo < st.l0 ? lo : st.l0, h0: hi > st.h0 ? hi : st.h0, he: st.he }
        : { hp: np, ht: tg, l0: lo, h0: hi, he: mo };
    return { cost: c, next };
  };

  const viterbi = (
    bmx: number,
    al: number,
    tw: number,
    lg: Float64Array | null = null,
    rg: Float64Array | null = null,
  ): Int32Array => {
    const initKey = packBeamKey(roundHalfToEven(hl / 3), roundHalfToEven(hr / 3));
    let beam = new Map<number, BeamEntry>();
    beam.set(initKey, {
      cost: 0,
      ls: { hp: hl, ht: -10, l0: 60, h0: 60, he: -10 },
      rs: { hp: hr, ht: -10, l0: 60, h0: 60, he: -10 },
      sh: -1,
      sp: 60,
      st: -10,
    });

    const bps: Array<Map<number, BackPtr>> = new Array(gc);

    for (let g = 0; g < gc; g++) {
      const cl = clusters[g];
      const tg = cl.t0;
      const cp = cl.pitches;
      const co = cl.offsets;
      const m = cp.length;
      const lgi = lg === null ? null : lg[g];
      const rgi = rg === null ? null : rg[g];

      const nextBeam = new Map<number, BeamEntry>();
      const bp = new Map<number, BackPtr>();

      for (const [sk, entry] of beam) {
        const { cost: c0, ls, rs, sh, sp: sp_, st: st_ } = entry;
        for (let k = 0; k <= m; k++) {
          let c = c0;
          let nls = ls;
          let nrs = rs;
          if (k > 0) {
            const res = step(cp, co, 0, k, ls, tg, lgi, false, al, tw);
            c += res.cost;
            nls = res.next;
          }
          if (k < m) {
            const res = step(cp, co, k, m, rs, tg, rgi, true, al, tw);
            c += res.cost;
            nrs = res.next;
          }

          let nsh: number;
          let nsp: number;
          let nst: number;
          if (m === 1) {
            const ch = k === 0 ? 1 : 0;
            if (sh >= 0 && tg - st_ <= 0.24 && Math.abs(cp[0] - sp_) <= 4 && ch !== sh) {
              c += 1.8;
            }
            nsh = ch;
            nsp = cp[0];
            nst = tg;
          } else {
            nsh = -1;
            nsp = sp_;
            nst = st_;
          }

          if (nls.hp > nrs.hp) c += (nls.hp - nrs.hp) * 1.35;

          const nk = packBeamKey(roundHalfToEven(nls.hp / 3), roundHalfToEven(nrs.hp / 3));
          const prev = nextBeam.get(nk);
          if (prev === undefined || c < prev.cost) {
            nextBeam.set(nk, { cost: c, ls: nls, rs: nrs, sh: nsh, sp: nsp, st: nst });
            bp.set(nk, { prevKey: sk, k });
          }
        }
      }

      if (nextBeam.size > bmx) {
        const sorted = [...nextBeam.entries()].sort((a, b) => a[1].cost - b[1].cost);
        beam = new Map(sorted.slice(0, bmx));
      } else {
        beam = nextBeam;
      }
      bps[g] = bp;
    }

    let bestKey = initKey;
    let bestCost = Infinity;
    for (const [k, entry] of beam) {
      if (entry.cost < bestCost) {
        bestCost = entry.cost;
        bestKey = k;
      }
    }

    const ks = new Int32Array(gc);
    let curKey = bestKey;
    for (let g = gc - 1; g >= 0; g--) {
      const ptr = bps[g].get(curKey)!;
      ks[g] = ptr.k;
      curKey = ptr.prevKey;
    }
    return ks;
  };

  const smooth = (ot: number[], ov: number[], fb: number): Float64Array => {
    const og = new Float64Array(gc);
    const mo = ot.length;
    if (mo === 0) {
      og.fill(fb);
      return og;
    }
    let lo = 0;
    let hi = 0;
    for (let g = 0; g < gc; g++) {
      const tg = gt[g];
      while (lo < mo && ot[lo] < tg - 1.95) lo++;
      while (hi < mo && ot[hi] <= tg + 1.95) hi++;
      if (hi > lo) {
        let wSum = 0;
        let vSum = 0;
        for (let p = lo; p < hi; p++) {
          const dt = ot[p] - tg;
          const w = Math.exp(-(dt * dt) / 0.845);
          wSum += w;
          vSum += w * ov[p];
        }
        og[g] = wSum > 0 ? vSum / wSum : ov[Math.min(mo - 1, lo)];
      } else {
        og[g] = ov[Math.min(mo - 1, lo)];
      }
    }
    return og;
  };

  // Pass 1: Causal beam Viterbi
  const k1 = viterbi(12, 0.45, 0);
  const lt: number[] = [];
  const lv: number[] = [];
  const rt: number[] = [];
  const rv: number[] = [];
  for (let g = 0; g < gc; g++) {
    const cl = clusters[g];
    const cp = cl.pitches;
    const k = k1[g];
    if (k > 0) {
      lt.push(cl.t0);
      lv.push(0.5 * (cp[0] + cp[k - 1]));
    }
    if (k < cp.length) {
      rt.push(cl.t0);
      rv.push(0.5 * (cp[k] + cp[cp.length - 1]));
    }
  }

  // Pass 2: Non-causal Gaussian-guided EM-Viterbi
  const k2 = viterbi(10, 0.7, 0.55, smooth(lt, lv, hl), smooth(rt, rv, hr));
  const out = new Int8Array(n);
  for (let g = 0; g < gc; g++) {
    const si = clusters[g].indices;
    for (let j = k2[g]; j < si.length; j++) {
      out[si[j]] = 1;
    }
  }
  return out;
}
