/**
 * Pure-TypeScript Acoustic-Physics Sustain & Una Corda Controller (`hlPedal.ts`).
 *
 * Faithful zero-dependency port of certified Track 3 (`hl_pedal.py`, Frozen R11):
 *   - Mode A (`predictHlPedalPure`): 0-weight Una Corda CC67 + CPU-only sustain fallback
 *   - Mode B (`refinePedalWithHlHybrid`): HybridHL acoustic-clarity + 128-string harmonic-residue
 *     controller refining ORV12 neural sustain (`[ch5, ch6, ch7, ch8, ch10]`), while also exposing
 *     Pure-HL Una Corda for shipping CC67.
 */

export const HL_PEDAL_CHANNELS = 5;
export const HL_PEDAL_FEATURE_DIM = 176;
export const HL_PEDAL_BAR_FEATURE_DIM = 112;
export const HL_PEDAL_BEAT_FEATURE_DIM = 64;
export const HL_ORV12_TARGET_DIM = 12;

export interface HlPedalInput {
  /** Number of notes `N`. Inferred from `scoreQuarter.length` or `features176.length / 176` if omitted. */
  nNotes?: number;
  /** Flat ORV12 per-note features `[N * 176]`. */
  features176: ArrayLike<number>;
  /** Flat ORV12 per-bar features `[M * 112]`. May be empty. */
  barFeatures112: ArrayLike<number>;
  /** Flat ORV12 per-beat features `[T * 64]`. May be empty. */
  beatFeatures64: ArrayLike<number>;
  /** Per-note quarter-note score positions `[N]`. */
  scoreQuarter: ArrayLike<number>;
  /** Onset-group start note indices `[G]`. Provide either (`groupNoteStart` + `groupNoteLen`) or `spans`. */
  groupNoteStart?: ArrayLike<number>;
  /** Onset-group note counts `[G]`. */
  groupNoteLen?: ArrayLike<number>;
  /** Alternative onset-group spans `[start, end][]` (directly from `OpuslinV12Extracted.spans`). */
  spans?: ReadonlyArray<readonly [number, number]>;
  /** Per-group bar index `[G]`. */
  groupBarIdx: ArrayLike<number>;
  /** Per-group beat index `[G]`. */
  groupBeatIdx: ArrayLike<number>;
  /**
   * Era ID (`0=Baroque, 1=Classical, 2=Romantic, 3=Impressionist, 4=Pop/Other, -1=Unknown`).
   * Defaults to `2` (Romantic), matching `hl_pedal.py`.
   */
  era?: number;
}

export interface HlPedalOutput {
  /** Flat per-note `[N * 5]` packed channels: `[depth(ch5), lift(ch6), trough(ch7), catch(ch8), unaCorda(ch10)]`. */
  ped5: Float32Array;
  /** Per-note sustain depth (`ch5`, `[0, 1]`). */
  depth: Float32Array;
  /** Per-note syncopated lift probability (`ch6`, `[0, 1]`). */
  lift: Float32Array;
  /** Per-note flutter / half-pedal trough depth (`ch7`, `[0, 0.85]`). */
  trough: Float32Array;
  /** Per-note syncopated re-catch timing (`ch8`, `[0.03, 1.0]`). */
  catchTiming: Float32Array;
  /** Per-note Una Corda CC67 depth (`ch10`, `[0, 1]`) — Pure HL in Mode A, Hybrid in Mode B. */
  unaCorda: Float32Array;
  /** Per-note Pure-HL Una Corda CC67 depth (`[0, 1]`, zero neural weight, certified SHIP for CC67). */
  pureUnaCorda: Float32Array;
  /** Per-group sustain depth `[G]`. */
  groupDepth: Float32Array;
  /** Per-group lift probability `[G]`. */
  groupLift: Float32Array;
  /** Per-group trough depth `[G]`. */
  groupTrough: Float32Array;
  /** Per-group re-catch timing `[G]`. */
  groupCatch: Float32Array;
  /** Per-group Una Corda `[G]`. */
  groupUnaCorda: Float32Array;
  /** Per-group Pure-HL Una Corda `[G]`. */
  groupPureUnaCorda: Float32Array;
}

// ============================================================================
// Frozen R11 Physical Piano & Acoustic Parameters (exact mirror of `hl_pedal.py`)
// ============================================================================

const DW = [0, 1, 0.35, 0, 0, 0.1, 0.72, 0, 0, 0, 0.32, 1] as const;
const BW = [0, 1, 0.9, 0.55, 0.5, 0.45, 0.95, 0.38, 0.5, 0.55, 0.85, 1] as const;

const IT = new Float64Array(128);
const GF = new Float64Array(128);
const FE = new Float64Array(128);
const RW = new Float64Array(128);

for (let p = 0; p < 128; p++) {
  const rel = p - 21;
  const tau = clamp(5.8 * Math.pow(2, -rel / 18.5), 0.25, 6.0);
  IT[p] = 1 / tau;
  GF[p] = rel <= 68 ? clamp(10.5 + rel * 0.16, 10.5, 22.0) : 0;
  FE[p] = clamp(2.2 - rel / 68.0, 1.2, 2.2);
  RW[p] = rel < 31 ? 1.65 : rel < 43 ? 1.15 : 0.7;
}

const BC = [13, 15, 44, 47, 59, 92, 98, 99, 106, 67, 21] as const;
const TC = [10, 40, 42, 16] as const;
const MC = [
  40, 77, 89, 124, 144, 145, 18, 28, 29, 55, 153, 16, 22, 23, 30, 34, 41, 42, 52, 91, 101, 104, 120,
  121, 45, 46, 90, 139, 160, 79,
] as const;
const XC = [0, 16, 23, 24, 43, 54, 123, 146, 147, 162, 108, 72, 109, 111, 163] as const;
const PF_BF_COLS = [15, 47, 92, 11, 59, 106] as const;

function scaleMilli(ints: readonly number[]): Float64Array {
  const out = new Float64Array(ints.length);
  for (let i = 0; i < ints.length; i++) out[i] = ints[i] * 1e-3;
  return out;
}

const WP5 = scaleMilli([-99, 336, -584, 157, -153, 279, 122, -227, 244, 174]);
const WE5 = [-0.16, -0.006, 0.177, 0.2, 0.055, 0.175] as const;
const WP6 = scaleMilli([-24, -100, -130, 131, 213, 69, -24, -87, 82, -33]);
const WE6 = [-0.011, 0.016, 0.045, -0.007, 0.012, 0.015] as const;

const WD: readonly [Float64Array, Float64Array] = [
  scaleMilli([
    33, 16, 19, -43, 24, 13, -28, -22, 19, 27, 27, 18, -12, -58, 30, 32, 37, 30, 52, -41, 23, -39,
    -13, 22, -36, 24, -11, -40, 15, 14, -41, -29, -45, 17, 27, 13, -16, -27, 40, -33, -26, 29, 12,
    20, 19, 37, -22, 10,
  ]),
  scaleMilli([
    52, 43, 22, -79, 16, -7, -19, -11, 61, 24, 35, 20, -29, -93, 59, 21, 53, 45, 52, -45, 44, -27,
    6, 20, -42, 11, -43, -30, 21, 11, -46, -48, -62, 23, 14, 20, -35, -39, 29, -29, -19, 23, -6, 16,
    51, 37, -7, 32,
  ]),
];

const WL: readonly [Float64Array, Float64Array] = [
  scaleMilli([
    28, 10, -13, 41, -30, -8, 14, 10, 12, 38, 30, -14, 7, 11, -6, 8, 18, -2, 4, 12, 41, 12, 1, 16,
    15, 45, 7, 15, 8, 17, 14, 7, 5, 20, 10, 11, 13, -13, 17, 31, -16, 29, 41, 48, 39, 45,
  ]),
  scaleMilli([
    21, 23, -2, 41, -28, -28, 14, 17, 28, 20, 50, -5, 36, 42, 22, 30, 49, -38, 34, 14, 63, 28, 27,
    36, 10, 47, 20, 24, 56, 17, 26, 8, 25, 28, 0, 26, 30, -42, 47, 52, -22, 1, 52, 80, 57, 25,
  ]),
];

const WT = scaleMilli([-56, -17, -13, 53, 12, -41, -17, 65, 150]);
const WC = scaleMilli([118, 75, -48, -56, 29, 19, 8, 8, 364]);
const WU = scaleMilli([127, -50, -80, -35, -12, 9, -94, 326]);

// ============================================================================
// Safe Numeric & Signal Helpers
// ============================================================================

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function cleanVal(v: number | undefined, h = 1e4): number {
  if (v === undefined || Number.isNaN(v)) return 0;
  if (v > h) return h;
  if (v < -h) return -h;
  return v;
}

function medianOf(arr: Float64Array): number {
  const n = arr.length;
  if (n === 0) return 0;
  const sorted = Float64Array.from(arr);
  sorted.sort();
  const mid = n >> 1;
  return (n & 1) === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

function smooth3Edge(src: Float64Array, rows: number, cols: number): Float64Array {
  if (rows <= 1) return Float64Array.from(src);
  const out = new Float64Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    const rPrev = r > 0 ? r - 1 : 0;
    const rNext = r + 1 < rows ? r + 1 : rows - 1;
    const oPrev = rPrev * cols;
    const oCur = r * cols;
    const oNext = rNext * cols;
    for (let c = 0; c < cols; c++) {
      out[oCur + c] = (src[oPrev + c] + src[oCur + c] + src[oNext + c]) / 3;
    }
  }
  return out;
}

function bidirEma(x: Float64Array, d: Float64Array, tf: number, tb: number): Float64Array {
  const g = x.length;
  if (g <= 1) return Float64Array.from(x);
  const fw = Float64Array.from(x);
  const bw = Float64Array.from(x);
  for (let i = 1; i < g; i++) {
    const af = Math.exp(-d[i - 1] / tf);
    fw[i] = af * fw[i - 1] + (1 - af) * x[i];
  }
  for (let i = g - 2; i >= 0; i--) {
    const ab = Math.exp(-d[i] / tb);
    bw[i] = ab * bw[i + 1] + (1 - ab) * x[i];
  }
  const out = new Float64Array(g);
  for (let i = 0; i < g; i++) {
    out[i] = 0.55 * fw[i] + 0.45 * bw[i];
  }
  return out;
}

// ============================================================================
// ORV12 Feature & Channel Adapter Helpers
// ============================================================================

/**
 * Infer era ID (`0..4` or `-1`) from ORV12 `features176[63..67]` era one-hot columns.
 */
export function inferHlPedalEra(features176: ArrayLike<number>): number {
  if (features176.length < 68) return -1;
  let bestIdx = -1;
  let bestVal = -Infinity;
  for (let e = 0; e < 5; e++) {
    const v = cleanVal(features176[63 + e], 10);
    if (v > bestVal) {
      bestVal = v;
      bestIdx = e;
    }
  }
  return bestVal > 0.5 ? bestIdx : -1;
}

/**
 * Extract flat `[N * 5]` pedal channels `[ch5, ch6, ch7, ch8, ch10]` from ORV12 `[N * 12]` predictions.
 */
export function extractPedal5FromPred12(pred12: ArrayLike<number>, nNotes?: number): Float32Array {
  const n = nNotes ?? Math.floor(pred12.length / HL_ORV12_TARGET_DIM);
  const out = new Float32Array(Math.max(0, n) * HL_PEDAL_CHANNELS);
  for (let i = 0; i < n; i++) {
    const src = i * HL_ORV12_TARGET_DIM;
    const dst = i * HL_PEDAL_CHANNELS;
    out[dst + 0] = clamp(cleanVal(pred12[src + 5], 1), 0, 1);
    out[dst + 1] = clamp(cleanVal(pred12[src + 6], 1), 0, 1);
    out[dst + 2] = clamp(cleanVal(pred12[src + 7], 1), 0, 0.85);
    out[dst + 3] = clamp(cleanVal(pred12[src + 8], 1), 0.03, 1);
    out[dst + 4] = clamp(cleanVal(pred12[src + 10], 1), 0, 1);
  }
  return out;
}

/**
 * Write refined `[N * 5]` pedal predictions back into ORV12 `[N * 12]` channels `[5, 6, 7, 8, 10]`
 * in place and return `pred12`. Optionally writes Pure-HL Una Corda into `ch10`.
 */
export function applyPedal5ToPred12(
  pred12: Float32Array,
  ped5: ArrayLike<number>,
  options?: { pureUnaCorda?: ArrayLike<number>; usePureUnaCorda?: boolean },
): Float32Array {
  const n = Math.min(
    Math.floor(pred12.length / HL_ORV12_TARGET_DIM),
    Math.floor(ped5.length / HL_PEDAL_CHANNELS),
  );
  const usePureUc = Boolean(options?.usePureUnaCorda && options.pureUnaCorda);
  const pureUc = options?.pureUnaCorda;
  for (let i = 0; i < n; i++) {
    const dst = i * HL_ORV12_TARGET_DIM;
    const src = i * HL_PEDAL_CHANNELS;
    pred12[dst + 5] = clamp(cleanVal(ped5[src + 0], 1), 0, 1);
    pred12[dst + 6] = clamp(cleanVal(ped5[src + 1], 1), 0, 1);
    pred12[dst + 7] = clamp(cleanVal(ped5[src + 2], 1), 0, 0.85);
    pred12[dst + 8] = clamp(cleanVal(ped5[src + 3], 1), 0.03, 1);
    pred12[dst + 10] = clamp(
      cleanVal(usePureUc && pureUc && i < pureUc.length ? pureUc[i] : ped5[src + 4], 1),
      0,
      1,
    );
  }
  return pred12;
}

// ============================================================================
// Core Mode A / Mode B Engine (1:1 mirror of `hl_pedal.py:_run`)
// ============================================================================

function resolveGroups(input: HlPedalInput, n: number): { gs: Int32Array; gl: Int32Array } {
  if (input.groupNoteStart && input.groupNoteLen) {
    const gc = Math.min(input.groupNoteStart.length, input.groupNoteLen.length);
    const gs = new Int32Array(gc);
    const gl = new Int32Array(gc);
    for (let g = 0; g < gc; g++) {
      gs[g] = clamp(Math.trunc(cleanVal(input.groupNoteStart[g], n)), 0, Math.max(0, n - 1));
      gl[g] = Math.max(1, Math.trunc(cleanVal(input.groupNoteLen[g], n)));
    }
    return { gs, gl };
  }
  if (input.spans) {
    const gc = input.spans.length;
    const gs = new Int32Array(gc);
    const gl = new Int32Array(gc);
    for (let g = 0; g < gc; g++) {
      const [s, e] = input.spans[g];
      gs[g] = clamp(Math.trunc(s), 0, Math.max(0, n - 1));
      gl[g] = Math.max(1, Math.trunc(e - s));
    }
    return { gs, gl };
  }
  return { gs: new Int32Array(0), gl: new Int32Array(0) };
}

function buildPassthroughOutput(
  ped5: Float32Array,
  n: number,
  gs: Int32Array,
  gl: Int32Array,
): HlPedalOutput {
  const gc = gs.length;
  const depth = new Float32Array(n);
  const lift = new Float32Array(n);
  const trough = new Float32Array(n);
  const catchTiming = new Float32Array(n);
  const unaCorda = new Float32Array(n);
  const pureUnaCorda = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 5;
    depth[i] = ped5[o + 0];
    lift[i] = ped5[o + 1];
    trough[i] = ped5[o + 2];
    catchTiming[i] = ped5[o + 3];
    unaCorda[i] = ped5[o + 4];
    pureUnaCorda[i] = ped5[o + 4];
  }
  const groupDepth = new Float32Array(gc);
  const groupLift = new Float32Array(gc);
  const groupTrough = new Float32Array(gc);
  const groupCatch = new Float32Array(gc);
  const groupUnaCorda = new Float32Array(gc);
  const groupPureUnaCorda = new Float32Array(gc);
  for (let g = 0; g < gc; g++) {
    const s = gs[g];
    const e = Math.min(n, s + gl[g]);
    const cnt = Math.max(1, e - s);
    let d0 = 0;
    let d1 = 0;
    let d2 = 0;
    let d3 = 0;
    let d4 = 0;
    for (let i = s; i < e; i++) {
      d0 += depth[i];
      d1 += lift[i];
      d2 += trough[i];
      d3 += catchTiming[i];
      d4 += unaCorda[i];
    }
    groupDepth[g] = d0 / cnt;
    groupLift[g] = d1 / cnt;
    groupTrough[g] = d2 / cnt;
    groupCatch[g] = d3 / cnt;
    groupUnaCorda[g] = d4 / cnt;
    groupPureUnaCorda[g] = d4 / cnt;
  }
  return {
    ped5,
    depth,
    lift,
    trough,
    catchTiming,
    unaCorda,
    pureUnaCorda,
    groupDepth,
    groupLift,
    groupTrough,
    groupCatch,
    groupUnaCorda,
    groupPureUnaCorda,
  };
}

function runHlPedal(input: HlPedalInput, neuralPedal: ArrayLike<number> | null): HlPedalOutput {
  const H = neuralPedal !== null;
  const inferredN =
    input.nNotes ??
    (input.scoreQuarter.length > 0
      ? input.scoreQuarter.length
      : Math.floor(input.features176.length / HL_PEDAL_FEATURE_DIM));
  const n = Math.max(0, Math.trunc(inferredN));

  const out = new Float32Array(n * HL_PEDAL_CHANNELS);
  if (H && n > 0) {
    const isPred12 =
      neuralPedal.length === n * HL_ORV12_TARGET_DIM &&
      n * HL_ORV12_TARGET_DIM !== n * HL_PEDAL_CHANNELS;
    if (isPred12) {
      for (let i = 0; i < n; i++) {
        const src = i * HL_ORV12_TARGET_DIM;
        const dst = i * HL_PEDAL_CHANNELS;
        out[dst + 0] = clamp(cleanVal(neuralPedal[src + 5], 1), 0, 1);
        out[dst + 1] = clamp(cleanVal(neuralPedal[src + 6], 1), 0, 1);
        out[dst + 2] = clamp(cleanVal(neuralPedal[src + 7], 1), 0, 1);
        out[dst + 3] = clamp(cleanVal(neuralPedal[src + 8], 1), 0, 1);
        out[dst + 4] = clamp(cleanVal(neuralPedal[src + 10], 1), 0, 1);
      }
    } else {
      const m = Math.min(out.length, neuralPedal.length);
      for (let i = 0; i < m; i++) {
        out[i] = clamp(cleanVal(neuralPedal[i], 1), 0, 1);
      }
    }
  }

  const { gs, gl } = resolveGroups(input, n);
  const gc = gs.length;
  if (n <= 0 || gc < (H ? 4 : 1)) {
    return buildPassthroughOutput(out, n, gs, gl);
  }

  // Cleaned per-note features [n, 176]
  const F = HL_PEDAL_FEATURE_DIM;
  const f = new Float64Array(n * F);
  const fCopy = Math.min(f.length, input.features176.length);
  for (let i = 0; i < fCopy; i++) f[i] = cleanVal(input.features176[i], 1e4);

  // Cleaned bar features [nBars, 112] (at least 1 zero row)
  const B112 = HL_PEDAL_BAR_FEATURE_DIM;
  const rawBars = Math.floor(input.barFeatures112.length / B112);
  const nBars = Math.max(1, rawBars);
  const bf = new Float64Array(nBars * B112);
  if (rawBars > 0) {
    const bfCopy = rawBars * B112;
    for (let i = 0; i < bfCopy; i++) bf[i] = cleanVal(input.barFeatures112[i], 1e4);
  }

  // Cleaned beat features [nBeats, 64] (at least 1 zero row)
  const B64 = HL_PEDAL_BEAT_FEATURE_DIM;
  const rawBeats = Math.floor(input.beatFeatures64.length / B64);
  const nBeats = Math.max(1, rawBeats);
  const btf = new Float64Array(nBeats * B64);
  if (rawBeats > 0) {
    const btfCopy = rawBeats * B64;
    for (let i = 0; i < btfCopy; i++) btf[i] = cleanVal(input.beatFeatures64[i], 1e4);
  }

  const q = new Float64Array(n);
  const qCopy = Math.min(n, input.scoreQuarter.length);
  for (let i = 0; i < qCopy; i++) q[i] = cleanVal(input.scoreQuarter[i], 1e6);

  const gq = new Float64Array(gc);
  for (let g = 0; g < gc; g++) gq[g] = q[gs[g]];
  const dgq = new Float64Array(Math.max(0, gc - 1));
  for (let g = 0; g + 1 < gc; g++) dgq[g] = clamp(gq[g + 1] - gq[g], 0, 1e4);

  const mb = nBars - 1;
  const tb = nBeats - 1;
  const gb = new Int32Array(gc);
  const bt = new Int32Array(gc);
  for (let g = 0; g < gc; g++) {
    gb[g] = clamp(Math.trunc(cleanVal(input.groupBarIdx[g], mb)), 0, mb);
    bt[g] = clamp(Math.trunc(cleanVal(input.groupBeatIdx[g], tb)), 0, tb);
  }

  // Per-note written durations, MIDI pitches, staccato mask, and tempo column (for median)
  const dq = new Float64Array(n);
  const P = new Int32Array(n);
  const sn = new Uint8Array(n);
  const f28 = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * F;
    dq[i] = Math.max(0.02, Math.pow(2, clamp(f[o + 16] * 2.5, -6, 5)) - 0.05);
    P[i] = clamp(Math.round(clamp(f[o + 0], -10, 10) * 24 + 60), 0, 127);
    sn[i] = f[o + 55] > 0.5 ? 1 : 0;
    f28[i] = f[o + 28];
  }

  // Group-level reductions mirroring NumPy `reduceat` over [gs[g], gs[g+1]) (last: [gs[gc-1], n))
  const rb = new Float64Array(gc);
  const lo = new Int32Array(gc);
  const M = new Float64Array(gc * MC.length); // [gc, 30]
  const X = new Float64Array(gc * XC.length); // [gc, 15]
  const st = new Float64Array(gc);
  const g2h = new Float64Array(gc);

  let runMaxEnd = -Infinity;
  for (let g = 0; g < gc; g++) {
    const s = gs[g];
    const e = g + 1 < gc ? Math.max(s + 1, gs[g + 1]) : n;
    const eSafe = Math.min(n, Math.max(s + 1, e));

    if (g > 0) {
      rb[g] = Math.max(0, gq[g] - runMaxEnd);
    }

    let gMaxEnd = -Infinity;
    let minP = 127;
    let allStacc = 1;
    let minHand = Infinity;
    let maxHand = -Infinity;

    const mBase = g * 30;
    const xBase = g * 15;
    for (let k = 0; k < 15; k++) X[xBase + k] = -Infinity;

    for (let i = s; i < eSafe; i++) {
      const endQ = q[i] + dq[i];
      if (endQ > gMaxEnd) gMaxEnd = endQ;
      if (P[i] < minP) minP = P[i];
      if (!sn[i]) allStacc = 0;

      const fOff = i * F;
      const hi = f[fOff + 76];
      if (hi < minHand) minHand = hi;
      if (hi > maxHand) maxHand = hi;

      for (let k = 0; k < 30; k++) M[mBase + k] += f[fOff + MC[k]];
      for (let k = 0; k < 15; k++) {
        const xv = f[fOff + XC[k]];
        if (xv > X[xBase + k]) X[xBase + k] = xv;
      }
    }

    if (gMaxEnd > runMaxEnd) runMaxEnd = gMaxEnd;
    lo[g] = minP;
    st[g] = allStacc;
    g2h[g] = minHand < 0 && maxHand > 0 ? 1 : 0;

    const invGl = 1 / gl[g];
    for (let k = 0; k < 30; k++) M[mBase + k] *= invGl;
  }

  const ra = new Float64Array(gc);
  for (let g = 0; g + 1 < gc; g++) ra[g] = rb[g + 1];

  // Bass tracking & harmonic segmentation (lines 46-62)
  const bn = new Float64Array(gc);
  const bs = new Float64Array(gc);
  const lc = new Float64Array(gc);
  const sa = new Int32Array(gc);

  let lpc = -1;
  let lbp = -1;
  let lbq = -10.0;
  let car = 0.0;
  let sid = 0;
  let sq0 = gq[0];

  for (let g = 0; g < gc; g++) {
    if (g > 0) car *= Math.exp(-Math.max(0, gq[g] - gq[g - 1]) / 2.2);
    const lp = lo[g];
    let bc = 0;
    if (lp < 58) {
      const k = lp % 12;
      if (lpc >= 0 && k !== lpc) {
        bc = 1;
        bn[g] = 1;
        car = 0;
        const dp = Math.abs(lp - lbp);
        if (dp >= 1 && dp <= 2 && gq[g] - lbq <= 0.75) bs[g] = 1;
      }
      lpc = k;
      lbp = lp;
      lbq = gq[g];
      if (lp < 52) car = Math.max(car, (52 - lp) / 16);
    }
    lc[g] = Math.min(1.5, car);
    const sq = gq[g] - sq0;
    const ug = X[g * 15 + 9];
    const dbg = X[g * 15 + 3];
    if (
      g > 0 &&
      (bc !== 0 ||
        rb[g] >= 0.3 ||
        (ug >= 0.52 && sq >= 0.45) ||
        (dbg > 0.5 && (ug >= 0.25 || sq >= 2)) ||
        sq >= 4)
    ) {
      sid++;
      sq0 = gq[g];
    }
    sa[g] = sid;
  }

  const numSegs = sid + 1;
  const si = new Int32Array(numSegs);
  const se = new Int32Array(numSegs);
  const sps = new Float64Array(gc);
  const segDur = new Float64Array(numSegs);
  const segStacc = new Float64Array(numSegs);

  let curS = 0;
  si[0] = 0;
  sps[0] = 1;
  for (let g = 1; g < gc; g++) {
    if (sa[g] !== curS) {
      se[curS] = g;
      curS = sa[g];
      si[curS] = g;
      sps[g] = 1;
    }
  }
  se[curS] = gc;

  for (let s = 0; s < numSegs; s++) {
    const a = si[s];
    const b = se[s];
    segDur[s] = clamp((gq[b - 1] - gq[a]) / 4, 0, 1.5);
    let stSum = 0;
    for (let g = a; g < b; g++) stSum += st[g];
    segStacc[s] = stSum / Math.max(1, b - a);
  }

  const sd0 = new Float64Array(gc);
  const ss = new Float64Array(gc);
  for (let g = 0; g < gc; g++) {
    const s = sa[g];
    sd0[g] = segDur[s];
    ss[g] = segStacc[s];
  }

  const e = input.era !== undefined && Number.isFinite(input.era) ? Math.trunc(input.era) : 2;

  // Smoothed Bar (11 cols) & Beat (4 cols) context
  const bfSel = new Float64Array(nBars * 11);
  for (let m = 0; m < nBars; m++) {
    const src = m * B112;
    const dst = m * 11;
    for (let k = 0; k < 11; k++) bfSel[dst + k] = bf[src + BC[k]];
  }
  const Bsm = smooth3Edge(bfSel, nBars, 11);

  const btfSel = new Float64Array(nBeats * 4);
  for (let t = 0; t < nBeats; t++) {
    const src = t * B64;
    const dst = t * 4;
    for (let k = 0; k < 4; k++) btfSel[dst + k] = btf[src + TC[k]];
  }
  const Tsm = smooth3Edge(btfSel, nBeats, 4);

  // Bidirectional EMAs
  const m27 = new Float64Array(gc);
  const m24 = new Float64Array(gc);
  for (let g = 0; g < gc; g++) {
    m27[g] = M[g * 30 + 27];
    m24[g] = M[g * 30 + 24];
  }
  const sb = bidirEma(bs, dgq, 1.8, 1.2);
  const sv = bidirEma(m27, dgq, 2.5, 1.5);
  const sd = bidirEma(m24, dgq, 4.0, 2.5);

  const nw = new Uint8Array(gc);
  const wpc = new Float64Array(gc);
  for (let g = 0; g < gc; g++) {
    const hw = X[g * 15 + 14] > 0.5;
    const b8 = Bsm[gb[g] * 11 + 8];
    const m28 = M[g * 30 + 28];
    wpc[g] = b8 > 0.02 && hw ? m28 - 0.5 : 0;
    nw[g] = hw && m28 >= 0.4 ? 0 : 1;
  }

  // Piece-level prior means `mu5`, `mu6` (lines 67-68)
  const pf = new Float64Array(10);
  pf[0] = medianOf(f28);
  for (let k = 0; k < 6; k++) {
    let sum = 0;
    const col = PF_BF_COLS[k];
    for (let m = 0; m < nBars; m++) sum += bf[m * B112 + col];
    pf[1 + k] = sum / nBars;
  }
  let sbMean = 0;
  let m27Mean = 0;
  let sd0Mean = 0;
  for (let g = 0; g < gc; g++) {
    sbMean += sb[g];
    m27Mean += m27[g];
    sd0Mean += sd0[g];
  }
  pf[7] = sbMean / gc;
  pf[8] = m27Mean / gc;
  pf[9] = sd0Mean / gc;

  let dot5 = 0;
  let dot6 = 0;
  for (let k = 0; k < 10; k++) {
    dot5 += pf[k] * WP5[k];
    dot6 += pf[k] * WP6[k];
  }
  const we5 = e >= 0 && e <= 4 ? WE5[e] : e === -1 ? WE5[5] : 0.05;
  const we6 = e >= 0 && e <= 4 ? WE6[e] : e === -1 ? WE6[5] : 0.01;
  const mu5 = clamp(dot5 + we5, 0.05, 0.9);
  const mu6 = clamp(dot6 + we6, 0.05, 0.58);

  // Depth linear model `gd` (48 features, lines 70-77)
  const r0 = e === 0 || e === 1 || e === 4 ? 0 : 1;
  const wd = WD[r0];
  const rawGd = new Float64Array(gc);
  let rawGdSum = 0;
  for (let g = 0; g < gc; g++) {
    const gbm = gb[g];
    const gbNext = gbm < mb ? gbm + 1 : mb;
    const btm = bt[g];
    const btPrev = btm > 0 ? btm - 1 : 0;
    const btNext = btm < tb ? btm + 1 : tb;
    const gNext = g + 1 < gc ? g + 1 : gc - 1;
    const gPrev = g > 0 ? g - 1 : 0;
    const bOff = gbm * 11;
    const tOff = btm * 4;
    const mOff = g * 30;
    const xOff = g * 15;

    let acc = 0;
    for (let k = 0; k < 9; k++) acc += Bsm[bOff + k] * wd[k];
    acc += bf[gbm * B112 + 0] * wd[9];
    acc += bf[gbm * B112 + 103] * wd[10];
    acc += bf[gbNext * B112 + 44] * wd[11];
    acc += bf[gbNext * B112 + 74] * wd[12];
    acc += Tsm[tOff + 0] * wd[13];
    acc += Tsm[tOff + 1] * wd[14];
    acc += Tsm[tOff + 2] * wd[15];
    acc += btf[btPrev * B64 + 1] * wd[16];
    acc += btf[btNext * B64 + 38] * wd[17];
    acc += sv[g] * wd[18];
    acc += sb[g] * wd[19];
    acc += sd[g] * wd[20];
    acc += g2h[g] * wd[21];
    acc += ((lo[g] - 60) / 24) * wd[22];
    for (let k = 0; k < 11; k++) acc += M[mOff + k] * wd[23 + k];
    acc += M[gNext * 30 + 2] * wd[34];
    acc += M[gNext * 30 + 10] * wd[35];
    acc += X[xOff + 2] * wd[36];
    acc += X[xOff + 6] * wd[37];
    acc += X[xOff + 10] * wd[38];
    acc += (g + 1 < gc ? X[(g + 1) * 15 + 9] : 0) * wd[39];
    acc += (g > 0 ? X[(g - 1) * 15 + 9] : 0) * wd[40];
    acc += X[gPrev * 15 + 1] * wd[41];
    acc += X[gNext * 15 + 1] * wd[42];
    acc += (g + 1 < gc ? X[(g + 1) * 15 + 7] : 0) * wd[43];
    acc += wpc[g] * wd[44];
    acc += sd0[g] * wd[45];
    acc += ss[g] * wd[46];
    acc += (Math.max(X[xOff + 11], X[xOff + 12]) - X[xOff + 13] + 0.5 * M[mOff + 25]) * wd[47];

    rawGd[g] = acc;
    rawGdSum += acc;
  }
  const rawGdMean = rawGdSum / gc;
  const gd = new Float64Array(gc);
  for (let g = 0; g < gc; g++) {
    let v = clamp(mu5 + (rawGd[g] - rawGdMean), 0, 1);
    if (e === 0 && v < 0.24) v *= 0.78;
    const isSt = st[g] > 0.5;
    const isNw = nw[g] === 1;
    const qst = isSt && isNw && v >= 0.36;
    if (r0 === 0) {
      if (qst) v = Math.min(v * 0.55, 0.36);
    } else if (qst && ss[g] >= 0.5) {
      v = Math.min(v, 0.36);
    } else if (isSt && isNw) {
      v *= 0.84;
    }
    if (ra[g] >= 0.5 && isNw && v >= 0.36) v = Math.min(v * 0.55, 0.36);
    gd[g] = v;
  }

  // Lift linear model `lf` (46 features, lines 78-79)
  const wl = WL[r0];
  const rawLf = new Float64Array(gc);
  let rawLfSum = 0;
  for (let g = 0; g < gc; g++) {
    const gNext = g + 1 < gc ? g + 1 : gc - 1;
    const gPrev = g > 0 ? g - 1 : 0;
    const mOff = g * 30;
    const xOff = g * 15;
    const cg = X[xOff + 6];
    const mtg = X[xOff + 2];
    const pdg = g > 0 ? gd[g - 1] : 0;

    let acc = 0;
    acc += Bsm[gb[g] * 11 + 5] * wl[0];
    acc += Tsm[bt[g] * 4 + 3] * wl[1];
    for (let k = 0; k < 17; k++) acc += M[mOff + 7 + k] * wl[2 + k];
    for (let k = 0; k < 10; k++) acc += X[xOff + k] * wl[19 + k];
    acc += (g + 1 < gc ? X[(g + 1) * 15 + 9] : 0) * wl[29];
    acc += (g > 0 ? X[(g - 1) * 15 + 5] : 0) * wl[30];
    acc += (g > 0 ? X[(g - 1) * 15 + 8] : 0) * wl[31];
    acc += (g > 0 ? M[(g - 1) * 30 + 26] : 0) * wl[32];
    acc += M[gNext * 30 + 23] * wl[33];
    acc += M[gNext * 30 + 8] * wl[34];
    acc += X[gNext * 15 + 2] * wl[35];
    acc += X[gNext * 15 + 6] * wl[36];
    acc += X[gPrev * 15 + 1] * wl[37];
    acc += lc[g] * wl[38];
    acc += cg * mtg * wl[39];
    acc += sps[g] * wl[40];
    acc += pdg * wl[41];
    acc += pdg * cg * wl[42];
    acc += pdg * mtg * wl[43];
    acc += pdg * bn[g] * wl[44];
    acc += pdg * sps[g] * wl[45];

    rawLf[g] = acc;
    rawLfSum += acc;
  }
  const rawLfMean = rawLfSum / gc;
  const lf = new Float64Array(gc);
  const tr = new Float64Array(gc);
  const ct = new Float64Array(gc);
  const ucRaw = new Float64Array(gc);
  const useUc = e === 1 || e === 2 || e === 3 || e === 4;
  const impBonus = e === 3 ? WT[7] : 0;

  for (let g = 0; g < gc; g++) {
    const lfg = clamp(mu6 + (rawLf[g] - rawLfMean), 0, 1);
    lf[g] = lfg;

    const mOff = g * 30;
    const xOff = g * 15;
    const bOff = gb[g] * 11;

    if (lfg >= 0.3) {
      const trVal =
        M[mOff + 7] * WT[0] +
        M[mOff + 24] * WT[1] +
        M[mOff + 1] * WT[2] +
        X[xOff + 12] * WT[3] +
        M[mOff + 29] * WT[4] +
        st[g] * WT[5] +
        Bsm[bOff + 9] * WT[6] +
        impBonus +
        WT[8];
      tr[g] = clamp(trVal, 0, 0.85);
    } else {
      tr[g] = 0;
    }

    const ctVal =
      M[mOff + 6] * WC[0] +
      M[mOff + 14] * WC[1] +
      M[mOff + 19] * WC[2] +
      M[mOff + 7] * WC[3] +
      M[mOff + 27] * WC[4] +
      X[xOff + 2] * WC[5] +
      X[xOff + 1] * WC[6] +
      X[xOff + 6] * WC[7] +
      WC[8];
    ct[g] = clamp(ctVal, 0.05, 0.95);

    if (useUc) {
      const m29 = M[mOff + 29];
      const m24g = M[mOff + 24];
      if (m29 < -0.3 || m24g > 0.3) {
        ucRaw[g] = 0;
      } else {
        const uVal =
          m29 * WU[0] +
          m24g * WU[1] +
          Bsm[bOff + 10] * WU[2] +
          Bsm[bOff + 9] * WU[3] +
          X[xOff + 12] * WU[4] +
          Bsm[bOff + 0] * WU[5] +
          M[mOff + 7] * WU[6] +
          WU[7];
        ucRaw[g] = clamp(uVal, 0, 1);
      }
    }
  }

  let uc = useUc ? bidirEma(ucRaw, dgq, 3.5, 2.5) : new Float64Array(gc);
  const pureUc = Float64Array.from(uc);

  // Mode B Hybrid refinement over ORV12 neural pedal (lines 83-92)
  if (H) {
    const h0 = new Float64Array(gc);
    const h1 = new Float64Array(gc);
    const h2 = new Float64Array(gc);
    const h3 = new Float64Array(gc);
    const h4 = new Float64Array(gc);
    let h0Sum = 0;
    let h1Sum = 0;
    let gdSum = 0;
    let lfSum = 0;

    for (let g = 0; g < gc; g++) {
      const s = gs[g];
      const eLim = g + 1 < gc ? Math.min(n, Math.max(s + 1, gs[g + 1])) : n;
      const invGl = 1 / gl[g];
      let s0 = 0;
      let s1 = 0;
      let s2 = 0;
      let s3 = 0;
      let s4 = 0;
      for (let i = s; i < eLim; i++) {
        const o = i * 5;
        s0 += clamp(out[o + 0], 0, 1);
        s1 += clamp(out[o + 1], 0, 1);
        s2 += clamp(out[o + 2], 0, 0.85);
        s3 += clamp(out[o + 3], 0.03, 1);
        s4 += clamp(out[o + 4], 0, 1);
      }
      h0[g] = s0 * invGl;
      h1[g] = s1 * invGl;
      h2[g] = s2 * invGl;
      h3[g] = s3 * invGl;
      h4[g] = s4 * invGl;
      h0Sum += h0[g];
      h1Sum += h1[g];
      gdSum += gd[g];
      lfSum += lf[g];
    }

    const h0Mean = h0Sum / gc;
    const h1Mean = h1Sum / gc;
    const gdMean = gdSum / gc;
    const lfMean = lfSum / gc;
    const al = e === 4 ? 0.06 : 0.15;

    for (let g = 0; g < gc; g++) {
      let dg = clamp(0.86 * h0[g] + 0.14 * (gd[g] - gdMean + h0Mean), 0, 1);
      const isNw = nw[g] === 1;
      if (st[g] > 0.5 && isNw && dg >= 0.36) dg = 0.35 * dg + 0.21;
      if (ra[g] >= 0.5 && isNw && dg >= 0.38) dg = 0.38 * dg + 0.22;
      gd[g] = dg;
      lf[g] = clamp((1 - al) * h1[g] + al * (lf[g] - lfMean + h1Mean), 0, 1);
      tr[g] = 0.85 * h2[g] + 0.15 * tr[g];
      ct[g] = 0.85 * h3[g] + 0.15 * ct[g];
      uc[g] = 0.25 * h4[g] + 0.75 * uc[g];
    }

    if (e !== 0) {
      const nb = new Float64Array(gc);
      const maxLeap = new Float64Array(gc);
      const isArp = new Uint8Array(gc);
      const isSlur = new Uint8Array(gc);
      const maxDq = new Float64Array(gc);

      for (let g = 0; g < gc; g++) {
        nb[g] = Math.max(g > 0 ? gd[g - 1] : 0, g + 1 < gc ? gd[g + 1] : 0);
        const s = gs[g];
        const eLim = g + 1 < gc ? Math.min(n, Math.max(s + 1, gs[g + 1])) : n;
        let ml = -Infinity;
        let arp = 0;
        let sl = 0;
        let mdq = -Infinity;
        for (let i = s; i < eLim; i++) {
          const fOff = i * F;
          if (f[fOff + 107] > ml) ml = f[fOff + 107];
          if (Math.abs(f[fOff + 68]) > 0.5) arp = 1;
          if ((f[fOff + 52] > 0.5 || f[fOff + 53] > 0.5) && f[fOff + 54] < 0.5 && !sn[i]) sl = 1;
          if (dq[i] > mdq) mdq = dq[i];
        }
        maxLeap[g] = ml;
        isArp[g] = arp;
        isSlur[g] = sl;
        maxDq[g] = mdq;
      }

      const leapThr = 9 / 24;
      const romOrImp = e === 2 || e === 3;
      for (let g = 0; g < gc; g++) {
        if (st[g] >= 0.5 || nb[g] < 0.2 || gd[g] >= 0.23) continue;
        const dqn = g + 1 < gc ? dgq[g] : 1.0;
        const wideLeap = g + 1 < gc && maxLeap[g + 1] >= leapThr && rb[g + 1] < 0.18 && dqn <= 1.25;
        const arpBridge = isArp[g] === 1 && ra[g] < 0.2;
        const slurBridge = isSlur[g] === 1 && romOrImp && ra[g] < 0.15 && maxDq[g] < dqn * 0.92;
        if (wideLeap || arpBridge || slurBridge) {
          gd[g] = Math.min(nb[g], 0.25);
        }
      }
    }
  }

  // 128-String Physical Piano Acoustic-Clarity Guard (lines 93-129)
  const spq = new Float64Array(gc);
  const dt0 = new Float64Array(gc);
  const gt = new Float64Array(gc);
  for (let g = 0; g < gc; g++) {
    const f28g = clamp(f[gs[g] * F + 28], -3, 3);
    spq[g] = 60 / clamp(100 * Math.pow(2, f28g), 30, 260);
    if (g > 0) {
      dt0[g] = dgq[g - 1] * spq[g - 1];
      gt[g] = gt[g - 1] + dt0[g];
    }
  }

  // Per-note physical duration in seconds (`dsl = max(0.025, dq * repeat(spq, gl))`)
  const dsl = new Float64Array(n);
  let notePos = 0;
  for (let g = 0; g < gc && notePos < n; g++) {
    const spqg = spq[g];
    const endPos = Math.min(n, notePos + gl[g]);
    for (; notePos < endPos; notePos++) {
      dsl[notePos] = Math.max(0.025, dq[notePos] * spqg);
    }
  }

  const strE = new Float64Array(128);
  const strEDry = new Float64Array(128);
  const fingerUntil = new Float64Array(128);
  const active = new Uint8Array(128);
  let activeCount = 0;

  const rc = new Float64Array(12);
  const r2 = new Float64Array(12);

  let cp = 0;
  const bth = H ? 0.25 : 0.26;
  const nud = H ? 0.455 : 0.462;

  for (let g = 0; g < gc; g++) {
    const a = gs[g];
    const l = gl[g];
    const b = Math.min(n, a + l);
    const tc = gt[g];
    const dt = dt0[g];
    const tp = tc - dt;
    const dg = gd[g];
    let lg = lf[g];

    // 1. Decay active strings from tp -> tc under actual pedal `cp` vs dry counterfactual
    if (dt > 1e-4 && activeCount > 0) {
      const om = Math.max(0, 1 - cp);
      for (let p = 0; p < 128; p++) {
        if (!active[p]) continue;
        const df = tc - Math.min(tc, Math.max(tp, fingerUntil[p]));
        const di = dt * IT[p];
        const gf = GF[p];
        const s1 = strE[p] * Math.exp(-Math.min(50, di + df * Math.pow(om, FE[p]) * gf));
        const s2 = strEDry[p] * Math.exp(-Math.min(50, di + df * gf));
        if (s1 < 1e-4 && s2 < 1e-4) {
          active[p] = 0;
          activeCount--;
        } else {
          strE[p] = s1;
          strEDry[p] = s2;
        }
      }
    }

    // 2. Pedal-induced harmonic residue clash detection + syncopated clear damping
    if (cp >= 0.22 && activeCount > 0) {
      if (dg >= 0.2) {
        rc.fill(0);
        r2.fill(0);
        let hasRc = false;
        let hasR2 = false;
        for (let p = 0; p < 128; p++) {
          if (!active[p]) continue;
          const ex = strE[p] - strEDry[p];
          if (ex > 0.03) {
            const k = p % 12;
            rc[k] += ex * RW[p];
            hasRc = true;
            if (p < 56) {
              r2[k] += ex;
              hasR2 = true;
            }
          }
        }
        if (hasRc) {
          let cs = 0;
          let bc = 0;
          for (let i = a; i < b; i++) {
            const pi = P[i];
            const k = pi % 12;
            let sumD = 0;
            for (let j = 0; j < 12; j++) {
              const v = rc[j];
              if (v !== 0) sumD += DW[(k - j + 12) % 12] * v;
            }
            cs += (pi < 56 ? 1.4 : 1.0) * sumD;
            if (pi < 56 && hasR2) {
              for (let j = 0; j < 12; j++) {
                const v = r2[j];
                if (v !== 0) bc += BW[(k - j + 12) % 12] * v;
              }
            }
          }
          const md = cs / Math.max(1, l * 1.1);
          const ug = X[g * 15 + 9];
          const mtg = X[g * 15 + 2];
          let hit = 0;
          if (
            bn[g] > 0.5 &&
            (H ? bc > 0.32 || (bc > bth && (lg >= 0.14 || ug >= 0.36)) : bc > bth)
          ) {
            hit = 1;
          } else if (
            md > 0.38 &&
            (!H ||
              lg >= 0.18 ||
              ((sps[g] > 0.5 || mtg >= 0.42 || ug >= 0.48) && md > 0.52) ||
              md > 0.68)
          ) {
            hit = 2;
          }
          if (hit !== 0) {
            lg = Math.max(lg, nud);
            lf[g] = lg;
            tr[g] = Math.min(tr[g], hit === 1 ? 0.05 : 0.12);
            ct[g] = Math.max(ct[g], 0.3);
          }
        }
      }

      if (lg >= 0.45 || dg < 0.2) {
        const cd = lg >= 0.45 && dg >= 0.2 ? tr[g] : dg;
        const t0 = dg >= 0.2 ? Math.min(0.13, Math.max(0.03, ct[g] * 0.14)) : 0.11;
        const om = Math.max(0, 1 - cd);
        for (let p = 0; p < 128; p++) {
          if (!active[p]) continue;
          if (fingerUntil[p] <= tc + 0.008) {
            strE[p] *= Math.exp(-t0 * (IT[p] + Math.pow(om, FE[p]) * GF[p]));
          }
        }
      }
    }

    // 3. Inject newly struck string energies & finger release timestamps
    for (let i = a; i < b; i++) {
      const p = P[i];
      const ie = p < 52 ? 1.15 : p < 72 ? 1.0 : 0.8;
      const fu = tc + Math.max(0.025, dsl[i] * (sn[i] ? 0.35 : 0.92));
      if (!active[p]) {
        active[p] = 1;
        activeCount++;
        strE[p] = ie;
        strEDry[p] = ie;
        fingerUntil[p] = fu;
      } else {
        strE[p] = Math.min(2.0, 0.35 * strE[p] + ie);
        strEDry[p] = Math.min(2.0, 0.35 * strEDry[p] + ie);
        if (fu > fingerUntil[p]) fingerUntil[p] = fu;
      }
    }
    cp = dg;
  }

  // Expand per-group channels to per-note `[N * 5]` and typed views (exact `np.repeat(..., gl, 0)`)
  const depth = new Float32Array(n);
  const lift = new Float32Array(n);
  const trough = new Float32Array(n);
  const catchTiming = new Float32Array(n);
  const unaCorda = new Float32Array(n);
  const pureUnaCorda = new Float32Array(n);

  const groupDepth = new Float32Array(gc);
  const groupLift = new Float32Array(gc);
  const groupTrough = new Float32Array(gc);
  const groupCatch = new Float32Array(gc);
  const groupUnaCorda = new Float32Array(gc);
  const groupPureUnaCorda = new Float32Array(gc);

  let idx = 0;
  for (let g = 0; g < gc; g++) {
    const g0 = Math.fround(gd[g]);
    const g1 = Math.fround(lf[g]);
    const g2 = Math.fround(tr[g]);
    const g3 = Math.fround(ct[g]);
    const g4 = Math.fround(uc[g]);
    const gp4 = Math.fround(pureUc[g]);
    groupDepth[g] = g0;
    groupLift[g] = g1;
    groupTrough[g] = g2;
    groupCatch[g] = g3;
    groupUnaCorda[g] = g4;
    groupPureUnaCorda[g] = gp4;

    const endIdx = Math.min(n, idx + gl[g]);
    for (; idx < endIdx; idx++) {
      const o = idx * 5;
      out[o + 0] = g0;
      out[o + 1] = g1;
      out[o + 2] = g2;
      out[o + 3] = g3;
      out[o + 4] = g4;
      depth[idx] = g0;
      lift[idx] = g1;
      trough[idx] = g2;
      catchTiming[idx] = g3;
      unaCorda[idx] = g4;
      pureUnaCorda[idx] = gp4;
    }
  }

  return {
    ped5: out,
    depth,
    lift,
    trough,
    catchTiming,
    unaCorda,
    pureUnaCorda,
    groupDepth,
    groupLift,
    groupTrough,
    groupCatch,
    groupUnaCorda,
    groupPureUnaCorda,
  };
}

/**
 * Mode A: Zero-weight Pure-HL sustain & Una Corda (CC67) controller.
 * Matches `hl_pedal.py:predict_pedal_pure_hl`.
 */
export function predictHlPedalPure(input: HlPedalInput): HlPedalOutput {
  return runHlPedal(input, null);
}

/**
 * Mode B: HybridHL acoustic-clarity + harmonic-residue controller over ORV12 neural pedal.
 * Accepts either packed `[N * 5]` (`[ch5, ch6, ch7, ch8, ch10]`) OR full ORV12 `[N * 12]` `pred12`.
 * Matches `hl_pedal.py:predict_pedal_hybrid_hl` bit-tightly while also returning `pureUnaCorda`
 * (`Mode A` CC67) for zero-weight Una Corda shipping.
 */
export function refinePedalWithHlHybrid(
  neuralPedal: ArrayLike<number>,
  input: HlPedalInput,
): HlPedalOutput {
  return runHlPedal(input, neuralPedal);
}
