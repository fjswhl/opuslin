/**
 * Pure-TypeScript Ornament & Notated-Arpeggio Physics Engine (`hlOrnaments.ts`).
 *
 * Faithful zero-dependency port of certified Track 2 (`hl_ornament.py`, Frozen R13):
 *   - Classic ornaments (trill, turn, revturn, mordent, prallmordent, tremolo):
 *     span^0.55 broadening, era/register/Nachschlag counts, KeyOff legato, timing arcs.
 *   - Grace notes (acciaccatura, appoggiatura):
 *     written-proportion hyperbolic ceiling `T_cap * tanh(wg / T_cap)`, cluster/escapement legato.
 *   - Velocity, Agogic Poise & Notated Arpeggios:
 *     dynamic bridge, finger relaxation, host stretch, concert-grand harp S-curve & two-hand split.
 */

export const HL_ORNAMENT_TAG_DIM = 32;
export const HL_ORNAMENT_KNOTS = 16;
export const HL_V12_FEATURE_DIM = 176;

/**
 * Ornament kind IDs matching `build_ornaments_v11.py` / `hl_ornament.py`:
 *   0 = unknown
 *   1 = trill
 *   2 = turn
 *   3 = revturn
 *   4 = mordent
 *   5 = prallmordent
 *   6 = tremolo
 *   7 = grace_acc (acciaccatura)
 *   8 = grace_app (appoggiatura)
 */
export type HlOrnamentKindId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type HlOrnamentKindName =
  | 'unknown'
  | 'trill'
  | 'turn'
  | 'revturn'
  | 'mordent'
  | 'prallmordent'
  | 'tremolo'
  | 'grace_acc'
  | 'grace_app';

export const HL_ORNAMENT_KIND_NAMES: readonly HlOrnamentKindName[] = [
  'unknown',
  'trill',
  'turn',
  'revturn',
  'mordent',
  'prallmordent',
  'tremolo',
  'grace_acc',
  'grace_app',
] as const;

export interface HlOrnamentContext {
  /** Explicit ornament kind ID (`0..8`). Inferred from `tag32` if omitted. */
  kindId?: number;
  /** Optional score upper-neighbor interval in semitones (`> 0` => `tag32[22] = 1`). */
  upperSemis?: number | null;
  /** Optional score lower-neighbor interval in semitones (`> 0` => `tag32[23] = 1`). */
  lowerSemis?: number | null;
  /** Optional host span override (seconds) for derived timing fields (`totalDurationSec`, `subNoteIoisSec`). */
  spanSec?: number;
}

/**
 * Complete S4 micro-gesture prediction for a single ornament or grace note.
 * Structurally compatible with `MicroGestureHeadPrediction` (`mlpPrimitives.ts`)
 * while also exposing the exact `hl_ornament.py` outputs and physical sub-note timings.
 */
export interface HlOrnamentPrediction {
  kindId: HlOrnamentKindId;
  /** Exact `log2(k)` in `[1, log2(24)]` matching `hl_ornament.py:log_k`. */
  logK: number;
  /** Continuous predicted note count `2^logK` in `[2, 24]`. */
  k: number;
  /** Rounded integer note count in `[2, 24]` (compatible with `OrnamentHeadPrediction.kPred`). */
  kPred: number;
  /** Normalized landing fraction in `[0.15, 0.99]`. */
  landing: number;
  /** 16-knot monotonic normalized onset curve `[0..1]` (`timing16[0] = 0`, `timing16[15] = 1`). */
  timing16: Float32Array;
  /** 16-knot relative velocity contour in `[-1.5, 1.5]` (MIDI velocity delta / 32). */
  vel16: Float32Array;
  /** Inter-attack legato overlap ratio in `[0.35, 2.0]`. */
  legato: number;
  /** Agogic host-beat stretch in log2-tempo units `[-0.25, 0.25]`. */
  hostStretch: number;
  /** Turn / tail-linger expressiveness factor in `[0, 1]`. */
  turnLinger: number;
  /** Grace on-beat execution probability in `[0, 1]`. */
  graceOnBeatProb: number;
  /** Log2 grace sub-note duration (seconds) in `[-5.5, -1.0]`. */
  graceDurLog: number;
  /** Grace rhythmic steal ratio in `[0, 1]`. */
  stealRatio: number;
  /** Grace opening velocity delta (`vel16[0]`, MIDI delta / 32) in `[-1.5, 1.5]`. */
  graceVelDelta: number;
  /** Host span in seconds (`2^clamp(tag32[10], -3.5, 2.5)` or `context.spanSec`). */
  spanSec: number;
  /** Total realized ornament duration in seconds (`landing * spanSec`). */
  totalDurationSec: number;
  /** Landing onset offset from ornament start in seconds (`landing * spanSec`). */
  landingOffsetSec: number;
  /** Predicted single grace sub-note duration in seconds (`2^graceDurLog`). */
  graceDurationSec: number;
  /** Reconstructed sub-note onset offsets (seconds, length `kPred`). */
  subNoteOnsetsSec: Float32Array;
  /** Reconstructed sub-note inter-onset intervals (seconds, length `kPred - 1`). */
  subNoteIoisSec: Float32Array;
  /** Compatibility fields for `MicroGestureHeadPrediction` (notated arpeggios use `predictHlArpeggioRoll`). */
  unnotatedRollProb: number;
  unnotatedRollDir: number;
  unnotatedRollSpan: number;
  unnotatedRollAccel: number;
}

/**
 * Struct-of-arrays batch output matching `hl_ornament.py:predict_ornaments` bit-for-bit.
 */
export interface HlOrnamentBatchOutput {
  logK: Float32Array;
  landing: Float32Array;
  /** Flat `[N * 16]` normalized monotonic onset curves. */
  timing16: Float32Array;
  /** Flat `[N * 16]` relative velocity contours. */
  vel16: Float32Array;
  legato: Float32Array;
  hostStretch: Float32Array;
  turnLinger: Float32Array;
  graceOnBeatProb: Float32Array;
  graceDurLog: Float32Array;
  stealRatio: Float32Array;
  graceVelDelta: Float32Array;
}

export interface HlArpeggioChordInput {
  /** Per-note MIDI pitches (clamped to `[0, 127]`, non-finite -> `60`). */
  pitches: ArrayLike<number>;
  /** Per-note hand signs (`< 0` LH, `> 0` RH; non-finite -> `+1`). */
  hands: ArrayLike<number>;
  /** Roll direction (`< 0` downward, `>= 0` upward). Default `+1`. */
  direction?: number;
  /** Era ID (`0=Baroque, 1=Classical, 2=Romantic, 3=Impressionist, 4=Other, -1=Unknown`). Default `-1`. */
  era?: number;
  /** Written tempo in BPM (clamped to `[30, 260]`, non-finite -> `100`). */
  bpm?: number;
  /** Chord duration in quarter notes (clamped `>= 0.05`, non-finite -> `1`). */
  durQ?: number;
  /** Quarter-note gap to the next onset group (clamped `>= 0.05`, non-finite -> `1`). */
  nextGapQ?: number;
  /** Fermata indicator (`f176[:, 58]`). Default `0`. */
  fermata?: number;
  /** Bar length / beat importance (`f176[:, 25]`, mirroring `prepare_baselines.py`). Default `0`. */
  beatImp?: number;
  /** Local melodic prev-gap / density (`f176[:, 37]`, mirroring `prepare_baselines.py`). Default `0`. */
  density?: number;
  /** Phrase cadence indicator (`f176[:, 99]`). Default `0`. */
  cadence?: number;
  /** Local climax indicator (`f176[:, 170]`). Default `0`. */
  climax?: number;
}

export interface HlArpeggioRollOptions {
  /**
   * Enforce strict pitch-order monotonicity (`>= minStepMs` separation between consecutive
   * pitch-ordered notes, e.g. for single-hand upward/downward rolls). Default `false`
   * to match `hl_ornament.py` exactly (including natural split-hand overlap when `ws > 0.35`).
   */
  strictMonotonic?: boolean;
  /** Minimum separation in milliseconds when `strictMonotonic` is true. Default `8`. */
  minStepMs?: number;
}

export interface HlArpeggioRollResult {
  /** Median-centered roll offsets in milliseconds (`[K]`). */
  offsetsMs: Float32Array;
  /** Median-centered roll offsets in seconds (`[K]`). */
  offsetsSec: Float32Array;
  /** Predicted total sweep duration in milliseconds (`[16, 360]` for `K >= 2`, `0` otherwise). */
  sweepMs: number;
  /** Note indices ordered in roll progression (`[K]`). */
  pitchOrder: Int32Array;
  /** Resolved roll direction (`1` upward, `-1` downward). */
  direction: 1 | -1;
  /** True when the chord contains both LH (`< 0`) and RH (`> 0`) notes. */
  isTwoHand: boolean;
  /** Wide split-hand gap above 10 semitones in octaves (`ws`). */
  handGapOctaves: number;
}

export interface HlArpeggioBatchInput {
  chNoteStart: ArrayLike<number>;
  ntPitch: ArrayLike<number>;
  ntHand: ArrayLike<number>;
  chDir: ArrayLike<number>;
  chEra: ArrayLike<number>;
  chBpm: ArrayLike<number>;
  chDurQ: ArrayLike<number>;
  chNextGapQ: ArrayLike<number>;
  chFerm: ArrayLike<number>;
  chBeatImp: ArrayLike<number>;
  chDens: ArrayLike<number>;
  chCad: ArrayLike<number>;
  chClm: ArrayLike<number>;
}

export interface BuildHlArpeggioFromV12Params {
  /** Flat ORV12 per-note features `[N * 176]`. */
  features176: ArrayLike<number>;
  /** Inclusive start note index of the arpeggio onset group. */
  startIdx: number;
  /** Exclusive end note index of the arpeggio onset group. */
  endIdx: number;
  /** Per-note quarter-note position array `[N]` (used when `nextGapQ` is not given directly). */
  quarter?: ArrayLike<number>;
  /** Start note index of the next onset group (paired with `quarter`). */
  nextGroupStartIdx?: number;
  /** Explicit quarter-note gap to the next onset group (overrides `quarter` lookup). */
  nextGapQ?: number;
  /** Optional explicit era override (`0..4` or `-1`). */
  era?: number;
  /** Optional explicit BPM override (e.g. post-tempo-calibration BPM). */
  bpm?: number;
  /** Optional explicit direction override (`< 0` down, `>= 0` up). */
  direction?: number;
}

// ============================================================================
// Frozen R13 Physics Parameters (exact 1:1 mirror of `hl_ornament.py`)
// ============================================================================

// Per-kind vectors [0, trill, turn, revturn, mordent, prallmordent, tremolo, grace_acc, grace_app]
// Rows: 0=vel_bridge, 1=vel_relax, 2=vel_dir, 3=hs_tmp, 4=hs_beat, 5=hs_slur, 6=hs_bias
const P_VEL_BRIDGE = [0.3, 0.32, 0.34, 0.34, 0.22, 0.35, 0.45, 0.88, 0.75] as const;
const P_VEL_RELAX = [0.2, 0.43, 0.29, 0.29, 0.36, 0.45, 0.13, 0.04, 0.07] as const;
const P_VEL_DIR = [0, -0.09, -0.12, -0.12, -0.09, -0.05, -0.05, -0.03, 0.03] as const;
const P_HS_TMP = [-0.15, -0.24, -0.32, -0.32, -0.19, -0.15, -0.18, -0.065, -0.085] as const;
const P_HS_BEAT = [0.03, 0.036, 0.022, 0.022, 0.034, 0.03, 0.048, 0.02, 0.05] as const;
const P_HS_SLUR = [0.03, 0.047, 0.055, 0.055, 0.039, 0.04, 0.006, 0.048, 0.017] as const;
const P_HS_BIAS = [0, -0.01, -0.01, -0.01, 0.025, 0.12, 0.025, -0.005, 0.015] as const;

const ARP_ERA = [38, -27, 40, -5, 0] as const;

// Classic basis [1,c10,c11,c12,pit,out,hv,slur,hand,up,lo,both,pos,cad,ltmp,nach,e0,e1,e2,e3]
// Rows: 0=trill, 1=turn/revturn, 2=mordent/prallmordent, 3=tremolo; axes: [log_k, landing, legato]
const CL_LOG_K: readonly (readonly number[])[] = [
  [
    1.65, 0.55, 0, 0, 0.08, -0.09, -0.07, 0, 0, 0.75, 0.52, -0.3, 0.08, 0.16, 0.06, 0.22, 0.4, 0.31,
    0.52, 0.28,
  ],
  [0.6, 0, 0.1, 0.21, 0.09, -0.3, 0, 0.08, 0.35, 0.42, 0.35, 0.2, 0, 0, 0, 0, 0, 0.41, 0.15, 0],
  [0.9, 0, -0.07, 0.11, 0.06, 0, 0, 0, 0.06, 0.54, 0.43, 0.11, 0, 0, -0.18, 0, 0.33, 0.25, 0.18, 0],
  [1.75, 0.54, 0, 0, 0, 0, -0.08, 0.12, 0, 0.5, 0.7, 0, 0, -0.13, 0, 0, 0, 0, 0.35, 0.47],
];
const CL_LANDING: readonly (readonly number[])[] = [
  [0.4, 0, 0.04, 0.1, 0, 0, 0, 0, 0, 0.22, 0.12, -0.04, 0.05, 0, 0, 0, 0.08, 0.07, 0.13, 0.08],
  [0.22, -0.08, 0, 0, 0, -0.05, 0, 0.05, 0.11, 0.15, 0.08, 0.09, 0, 0, 0, 0, 0, 0.06, 0.08, 0],
  [0.16, -0.155, 0, 0.065, 0, 0, 0, 0, 0, 0.12, 0.12, 0.1, 0, 0, -0.04, 0, 0.09, 0, 0, 0],
  [0.58, 0, 0, 0.1, 0, 0, 0, 0, 0, 0.08, 0.04, 0, 0, -0.06, 0, 0, 0, 0, 0.13, 0.18],
];
const CL_LEGATO: readonly (readonly number[])[] = [
  [
    0.5, -0.09, -0.04, -0.09, -0.06, 0, 0.13, 0, 0.04, 0.09, 0.25, -0.13, 0, 0, 0, 0, 0.1, 0.07,
    0.14, 0.15,
  ],
  [0.38, 0, 0.14, 0.26, 0, -0.19, 0.23, 0, 0.24, 0, 0.19, -0.1, 0, 0, 0, 0, 0, 0.25, 0, 0],
  [0.5, 0, 0, -0.09, 0, 0, 0.1, 0, 0, 0.16, 0.32, 0, 0.07, 0, 0, 0, 0.1, 0.1, 0.28, 0],
  [0.29, -0.17, 0.04, 0, 0, 0, -0.06, -0.08, 0, 0.25, 0.26, 0, 0, 0, 0.06, 0, 0, 0, 0.18, -0.08],
];

const KIND_TO_ROW = [0, 0, 1, 1, 2, 2, 3, 0, 0] as const;
const LIM_K_MAX = [22, 9, 9, 20] as const;
const LIM_LAND_MIN = [0.45, 0.35, 0.15, 0.45] as const;
const LIM_LAND_MAX = [0.96, 0.94, 0.92, 0.96] as const;

// Precomputed 16-knot curve basis vectors
const KNOT_U = new Float64Array(HL_ORNAMENT_KNOTS);
const KNOT_UB = new Float64Array(HL_ORNAMENT_KNOTS);
const KNOT_US = new Float64Array(HL_ORNAMENT_KNOTS);
const KNOT_BE = new Float64Array(HL_ORNAMENT_KNOTS);
const KNOT_GE = new Float64Array(HL_ORNAMENT_KNOTS);
const KNOT_TREM_SIN = new Float64Array(HL_ORNAMENT_KNOTS);
for (let j = 0; j < HL_ORNAMENT_KNOTS; j++) {
  const u = j / 15;
  KNOT_U[j] = u;
  KNOT_UB[j] = Math.sin(u * Math.PI);
  KNOT_US[j] = Math.sin(2 * Math.PI * u);
  KNOT_BE[j] = 0.28 + 0.72 * Math.sin(Math.min(1, u * 1.15) * (0.5 * Math.PI));
  KNOT_GE[j] = 0.06 + 0.94 * Math.pow(u, 1.05);
  KNOT_TREM_SIN[j] = Math.sin(u * Math.PI * 0.85);
}

// ============================================================================
// Safe Numeric Helpers
// ============================================================================

function finiteOr(v: number | undefined | null, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function clampFinite(v: number, lo: number, hi: number, nanFallback = lo): number {
  if (Number.isNaN(v)) return nanFallback;
  if (v <= lo) return lo;
  if (v >= hi) return hi;
  return v;
}

function sanitizePitch(v: number): number {
  return Number.isFinite(v) ? clampFinite(v, 0, 127, 60) : 60;
}

function medianOf(arr: Float64Array): number {
  const n = arr.length;
  if (n === 0) return 0;
  const sorted = Float64Array.from(arr);
  sorted.sort();
  const mid = n >> 1;
  return (n & 1) === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

function dot20(x: Float64Array, w: readonly number[]): number {
  let acc = 0;
  for (let i = 0; i < 20; i++) {
    const wi = w[i];
    if (wi !== 0) acc += x[i] * wi;
  }
  return acc;
}

// ============================================================================
// Public Context & Kind Helpers
// ============================================================================

const NAME_TO_KIND_ID: Record<string, HlOrnamentKindId> = {
  trill: 1,
  prall: 1,
  upprall: 1,
  downprall: 1,
  turn: 2,
  revturn: 3,
  reverseturn: 3,
  mordent: 4,
  prallmordent: 5,
  tremolo: 6,
  grace_acc: 7,
  acciaccatura: 7,
  grace_app: 8,
  appoggiatura: 8,
};

export function hlOrnamentKindIdFromName(kind: string): HlOrnamentKindId {
  return NAME_TO_KIND_ID[kind.toLowerCase()] ?? 0;
}

/**
 * Infer ornament kind ID (`0..8`) from a 32-D `tag32` vector when not supplied explicitly.
 */
export function inferHlOrnamentKindId(tag32: ArrayLike<number>): HlOrnamentKindId {
  if (finiteOr(tag32[29], 0) > 0.5) return 7;
  if (finiteOr(tag32[30], 0) > 0.5) return 8;
  if (finiteOr(tag32[28], 0) > 0.5) return 6;
  let bestIdx = -1;
  let bestVal = 0.5;
  for (let i = 0; i < 5; i++) {
    const v = finiteOr(tag32[i], 0);
    if (v > bestVal) {
      bestVal = v;
      bestIdx = i;
    }
  }
  return (bestIdx >= 0 ? bestIdx + 1 : 0) as HlOrnamentKindId;
}

/**
 * Populate `tag32[22]` (`hasUpper`) and `tag32[23]` (`hasLower`) from real score neighbor
 * semitone distances (unsigned semitones above / below the host pitch; `> 0` sets `1.0`,
 * `<= 0` or null/undefined/NaN sets `0.0`), matching `build_ornaments_v11.py:364-365`.
 * Mutates `tag32` in place and returns it.
 */
export function populateOrnamentNeighborCtx<T extends Float32Array | number[]>(
  tag32: T,
  upperSemis: number | null | undefined,
  lowerSemis: number | null | undefined,
): T {
  const hasUp = typeof upperSemis === 'number' && Number.isFinite(upperSemis) && upperSemis > 0;
  const hasLo = typeof lowerSemis === 'number' && Number.isFinite(lowerSemis) && lowerSemis > 0;
  if (tag32.length > 22) tag32[22] = hasUp ? 1.0 : 0.0;
  if (tag32.length > 23) tag32[23] = hasLo ? 1.0 : 0.0;
  return tag32;
}

/**
 * Populate `tag32[22..23]` directly from a host MIDI pitch and the realized/written neighbor
 * pitches (e.g., all notes in a grace cluster + principal note), mirroring `build_ornaments_v11.py`.
 */
export function populateOrnamentNeighborCtxFromPitches<T extends Float32Array | number[]>(
  tag32: T,
  hostPitch: number,
  neighborPitches: ArrayLike<number>,
): T {
  const p = sanitizePitch(hostPitch);
  let maxUp = 0;
  let maxLo = 0;
  for (let i = 0; i < neighborPitches.length; i++) {
    const raw = neighborPitches[i];
    if (!Number.isFinite(raw)) continue;
    const np = clampFinite(raw, 0, 127, p);
    if (np > p && np - p > maxUp) maxUp = np - p;
    if (np < p && p - np > maxLo) maxLo = p - np;
  }
  return populateOrnamentNeighborCtx(tag32, maxUp, maxLo);
}

// ============================================================================
// Core Ornament Micro-Gesture Engine
// ============================================================================

interface RawOrnamentResult {
  kindId: HlOrnamentKindId;
  logK: number;
  landing: number;
  timing16: Float32Array;
  vel16: Float32Array;
  legato: number;
  hostStretch: number;
  turnLinger: number;
  graceOnBeatProb: number;
  graceDurLog: number;
  stealRatio: number;
  graceVelDelta: number;
  spanSec: number;
}

function predictSingleRaw(
  tag32: ArrayLike<number>,
  tagOffset: number,
  tagWidth: number,
  kindIdIn: number,
  overrideUp?: number | null,
  overrideLo?: number | null,
): RawOrnamentResult {
  const t = new Float64Array(HL_ORNAMENT_TAG_DIM);
  const copyLen = Math.min(HL_ORNAMENT_TAG_DIM, Math.max(0, tagWidth));
  for (let i = 0; i < copyLen; i++) {
    const v = tag32[tagOffset + i];
    t[i] = typeof v === 'number' && Number.isFinite(v) ? v : 0;
  }
  if (overrideUp !== undefined) {
    t[22] =
      typeof overrideUp === 'number' && Number.isFinite(overrideUp) && overrideUp > 0 ? 1.0 : 0.0;
  }
  if (overrideLo !== undefined) {
    t[23] =
      typeof overrideLo === 'number' && Number.isFinite(overrideLo) && overrideLo > 0 ? 1.0 : 0.0;
  }

  const kd = clampFinite(
    Number.isFinite(kindIdIn) ? Math.trunc(kindIdIn) : 0,
    0,
    8,
    0,
  ) as HlOrnamentKindId;

  const c10 = clampFinite(t[10], -3.5, 2.5, 0);
  const c11 = clampFinite(t[11], -2.5, 1.5, 0);
  const c12 = clampFinite(t[12], -1.5, 2.0, 0);
  const sp = Math.pow(2, c10);
  const bt = Math.max(0.15, Math.pow(2, c11));
  const dq = Math.max(0.02, Math.pow(2, c12 * 2.5) - 0.05);

  const pit = t[13];
  const ini = t[14];
  const out = t[15];
  const hv = t[16];
  const dv = t[18];
  const sl = t[19];
  const hd = t[20];
  const up = t[22];
  const lo = t[23];
  const tn = t[24];
  const ps = t[25];
  const cd = t[26];
  const lt = t[27];
  const nc = t[31];

  let eraMax = -Infinity;
  let eraIdx = 0;
  for (let i = 0; i < 5; i++) {
    const v = t[5 + i];
    if (v > eraMax) {
      eraMax = v;
      eraIdx = i;
    }
  }
  const era = eraMax > 0.5 ? eraIdx : 2;
  const e0 = era === 0 ? 1 : 0;
  const e1 = era === 1 ? 1 : 0;
  const e2 = era === 2 ? 1 : 0;
  const e3 = era === 3 ? 1 : 0;

  const bo = up * lo;
  const no = (1 - up) * (1 - lo);

  let kp = 3.0;
  let ld = 0.7;
  let lg = 1.0;
  let bw = 0.0;
  let sc = 0.0;
  let gob = 0.0;
  let gdl = -3.5;
  let gst = 0.4;

  if (kd >= 1 && kd <= 6) {
    const X = new Float64Array(20);
    X[0] = 1;
    X[1] = c10;
    X[2] = c11;
    X[3] = c12;
    X[4] = pit;
    X[5] = out;
    X[6] = hv;
    X[7] = sl;
    X[8] = hd;
    X[9] = up;
    X[10] = lo;
    X[11] = bo;
    X[12] = ps;
    X[13] = cd;
    X[14] = lt;
    X[15] = nc;
    X[16] = e0;
    X[17] = e1;
    X[18] = e2;
    X[19] = e3;

    const ri = KIND_TO_ROW[kd];
    const logKExp = clampFinite(dot20(X, CL_LOG_K[ri]) + (kd === 5 ? 0.35 : 0), -50, 50, 0);
    kp = clampFinite(Math.pow(2, logKExp), 3.0, LIM_K_MAX[ri], 3.0);
    ld = clampFinite(dot20(X, CL_LANDING[ri]), LIM_LAND_MIN[ri], LIM_LAND_MAX[ri], 0.7);
    lg = clampFinite(dot20(X, CL_LEGATO[ri]), 0.35, 2.0, 1.0);

    if (kd === 1) {
      bw = clampFinite(0.025 * c10 + 0.022 * e2 - 0.022 * e1 - 0.02 * lo, -0.07, 0.08, 0);
      sc = clampFinite(0.014 * c10 + 0.008 * e2, -0.03, 0.04, 0);
    } else if (kd === 2 || kd === 3) {
      bw = clampFinite(0.045 + 0.038 * c10 + 0.04 * up, -0.05, 0.14, 0);
      sc = clampFinite(0.018 + 0.02 * c10 + 0.018 * up, -0.03, 0.06, 0);
    } else if (kd === 4 || kd === 5) {
      bw = clampFinite(-0.012 + 0.015 * c11 + 0.012 * c10, -0.05, 0.04, 0);
    } else {
      bw = clampFinite(0.016 * hv + 0.012 * c10, -0.04, 0.04, 0);
    }
  } else if (kd === 7) {
    const wg = dq * bt;
    const tc = 0.52 * (1 + 0.25 * bo);
    const tcTanh = Math.abs(tc) < 1e-12 ? 0 : tc * Math.tanh((wg + 0.006) / tc);
    const lm = clampFinite(
      (tcTanh / Math.max(0.04, sp)) * (1 + 0.03 * sl - 0.03 * lt),
      0.15,
      0.93,
      0.5,
    );
    const km =
      bo > 0.5
        ? clampFinite(3.2 + 0.6 * Math.max(0, c12 + 1) - 0.3 * out, 3.0, 7.0, 3.2)
        : clampFinite(2.02 + 0.16 * Math.max(0, -out) + 0.08 * e1, 2.0, 3.2, 2.02);
    const l0 = clampFinite(
      0.46 +
        0.48 * up +
        0.78 * lo -
        0.22 * bo -
        0.28 * c12 -
        0.16 * out +
        0.12 * hd +
        0.08 * ini -
        0.14 * c11 +
        0.34 * e0 +
        0.36 * e1 +
        0.22 * e2 +
        0.3 * e3,
      0.35,
      2.0,
      1.0,
    );
    kp = km;
    ld = lm;
    lg = no > 0.5 ? 0.37 : l0;
    gst = lm;
    bw = 0.056 * lo * (1 - up) + 0.065 * bo;
    gob = 1 / (1 + Math.exp(-clampFinite((lm - 0.52) * 18, -20, 20, 0)));
    gdl = Math.log2(
      clampFinite(
        (sp * clampFinite(1 - lm, 0.08, 0.92, 0.5)) / Math.max(1, km - 1),
        0.022,
        0.5,
        0.08,
      ),
    );
  } else if (kd === 8) {
    const wg = dq * bt;
    const tc = (e0 > 0.5 ? 0.72 : 0.38) * (1 + 0.28 * bo);
    const tcTanh = Math.abs(tc) < 1e-12 ? 0 : tc * Math.tanh((wg + 0.012) / tc);
    const lm = clampFinite(
      (tcTanh / Math.max(0.04, sp)) * (1 + 0.04 * cd - 0.04 * out - 0.06 * lt),
      0.15,
      0.88,
      0.5,
    );
    const km =
      bo > 0.5
        ? clampFinite(3.6 + 0.7 * cd - 0.3 * out, 3.0, 7.0, 3.6)
        : clampFinite(2.04 + 0.18 * Math.max(0, -out) + 0.22 * cd + 0.1 * e2, 2.0, 3.4, 2.04);
    const l0 = clampFinite(
      0.76 +
        0.36 * up +
        0.54 * lo -
        0.08 * bo +
        0.08 * c10 -
        0.12 * c11 -
        0.14 * c12 +
        0.26 * cd +
        0.14 * hv +
        0.08 * lt +
        0.12 * e1 +
        0.1 * e3,
      0.35,
      2.0,
      1.0,
    );
    kp = km;
    ld = lm;
    lg = no > 0.5 ? 0.37 : l0;
    gst = lm;
    gob = 0.995;
    bw = clampFinite(-0.04 * lo * (1 - up) - 0.032 * bo - 0.055 * cd - 0.02 * sl, -0.14, 0.02, 0);
    gdl = Math.log2(
      clampFinite(
        (sp * clampFinite(1 - lm, 0.08, 0.92, 0.5)) / Math.max(1, km - 1),
        0.022,
        0.5,
        0.08,
      ),
    );
  }

  const timing16 = new Float32Array(HL_ORNAMENT_KNOTS);
  let tAcc = 0;
  for (let j = 0; j < HL_ORNAMENT_KNOTS; j++) {
    const raw = clampFinite(KNOT_U[j] + bw * KNOT_UB[j] + sc * KNOT_US[j], 0, 1, KNOT_U[j]);
    if (j === 0 || raw > tAcc) tAcc = raw;
    timing16[j] = tAcc;
  }
  timing16[0] = 0;
  timing16[HL_ORNAMENT_KNOTS - 1] = 1;

  const vel16 = new Float32Array(HL_ORNAMENT_KNOTS);
  const p0 = P_VEL_BRIDGE[kd];
  const p1 = P_VEL_RELAX[kd];
  const p2 = P_VEL_DIR[kd];
  for (let j = 0; j < HL_ORNAMENT_KNOTS; j++) {
    const u = KNOT_U[j];
    let arc = 0;
    if (kd === 1) arc = -0.04 * KNOT_UB[j];
    else if (kd === 4 || kd === 5) arc = 0.07 + 0.14 * u;
    else if (kd === 6) arc = -0.05 - 0.08 * KNOT_TREM_SIN[j];
    else if (kd === 8) arc = 0.02 + 0.03 * u;

    const v =
      arc +
      p0 * KNOT_GE[j] * dv -
      p1 * KNOT_BE[j] * hv +
      p2 * u * out +
      (kd === 1 ? 0.06 * u * tn : 0);
    vel16[j] = clampFinite(v, -1.5, 1.5, 0);
  }

  const hsEra = era === 0 && kd < 7 ? -0.065 : era === 1 && kd === 1 ? 0.03 : 0;
  const hsExtra =
    kd === 7
      ? -0.05 * c12 - 0.038 * tn
      : kd === 8
        ? 0.025 * c12 - 0.022 * tn + 0.025 * cd
        : kd === 1
          ? -0.022 * c12 - 0.06 * cd
          : 0;
  const hostStretch = Math.fround(
    clampFinite(
      P_HS_BIAS[kd] +
        hsEra +
        P_HS_TMP[kd] * lt +
        P_HS_BEAT[kd] * c11 +
        P_HS_SLUR[kd] * sl +
        hsExtra,
      -0.25,
      0.25,
      0,
    ),
  );

  const tlExtra =
    kd === 1
      ? 0.035 * c10 + 0.045 * bo + 0.02 * cd
      : kd === 2 || kd === 3
        ? 0.05 + 0.04 * c10 + 0.12 * cd + 0.06 * bo
        : kd === 4 || kd === 5
          ? 0.025 * c10 + 0.04 * cd
          : kd === 6
            ? 0.02 * c10 + 0.02
            : kd === 8
              ? 0.045 * bo + 0.04 * cd
              : 0;
  const turnLinger = Math.fround(clampFinite(0.227 + tlExtra, 0, 1, 0.227));

  const logK = Math.fround(Math.log2(clampFinite(kp, 2.0, 24.0, 3.0)));
  const landing = Math.fround(clampFinite(ld, 0.15, 0.99, 0.7));
  const legato = Math.fround(clampFinite(lg, 0.35, 2.0, 1.0));
  const graceOnBeatProb = Math.fround(clampFinite(gob, 0, 1, 0));
  const graceDurLog = Math.fround(clampFinite(gdl, -5.5, -1.0, -3.5));
  const stealRatio = Math.fround(clampFinite(gst, 0, 1, 0.4));
  const graceVelDelta = vel16[0];

  return {
    kindId: kd,
    logK,
    landing,
    timing16,
    vel16,
    legato,
    hostStretch,
    turnLinger,
    graceOnBeatProb,
    graceDurLog,
    stealRatio,
    graceVelDelta,
    spanSec: sp,
  };
}

function reconstructSubNoteTimings(
  timing16: Float32Array,
  landing: number,
  spanSec: number,
  kPred: number,
): { onsets: Float32Array; iois: Float32Array } {
  const k = Math.max(2, Math.min(24, Math.round(kPred)));
  const onsets = new Float32Array(k);
  const totalSec = landing * spanSec;
  for (let j = 0; j < k; j++) {
    const u = j / (k - 1);
    const pos = u * 15;
    const lo = Math.floor(pos);
    const hi = Math.min(15, lo + 1);
    const f = pos - lo;
    const tNorm = timing16[lo] * (1 - f) + timing16[hi] * f;
    onsets[j] = tNorm * totalSec;
  }
  const iois = new Float32Array(k - 1);
  for (let j = 0; j < k - 1; j++) {
    iois[j] = Math.max(0, onsets[j + 1] - onsets[j]);
  }
  return { onsets, iois };
}

/**
 * Predict a single ornament or grace-note micro-gesture from its 32-D `tag32` vector.
 *
 * Accepts either a numeric `kindId` (`0..8`) or an `HlOrnamentContext` object.
 * When `kindId` is omitted, it is inferred cleanly from `tag32[0..4]` and `tag32[28..30]`.
 */
export function predictHlOrnament(
  tag32: ArrayLike<number>,
  context?: number | HlOrnamentContext,
): HlOrnamentPrediction {
  const ctxObj = typeof context === 'number' ? { kindId: context } : context;
  const kindId = ctxObj?.kindId !== undefined ? ctxObj.kindId : inferHlOrnamentKindId(tag32);
  const raw = predictSingleRaw(
    tag32,
    0,
    tag32.length,
    kindId,
    ctxObj?.upperSemis,
    ctxObj?.lowerSemis,
  );

  const spanSec =
    ctxObj?.spanSec !== undefined && Number.isFinite(ctxObj.spanSec) && ctxObj.spanSec > 0
      ? ctxObj.spanSec
      : raw.spanSec;
  const k = clampFinite(Math.pow(2, raw.logK), 2, 24, 3);
  const kPred = clampFinite(Math.round(k), 2, 24, 3);
  const totalDurationSec = raw.landing * spanSec;
  const graceDurationSec = Math.pow(2, raw.graceDurLog);
  const { onsets, iois } = reconstructSubNoteTimings(raw.timing16, raw.landing, spanSec, kPred);

  return {
    kindId: raw.kindId,
    logK: raw.logK,
    k,
    kPred,
    landing: raw.landing,
    timing16: raw.timing16,
    vel16: raw.vel16,
    legato: raw.legato,
    hostStretch: raw.hostStretch,
    turnLinger: raw.turnLinger,
    graceOnBeatProb: raw.graceOnBeatProb,
    graceDurLog: raw.graceDurLog,
    stealRatio: raw.stealRatio,
    graceVelDelta: raw.graceVelDelta,
    spanSec,
    totalDurationSec,
    landingOffsetSec: totalDurationSec,
    graceDurationSec,
    subNoteOnsetsSec: onsets,
    subNoteIoisSec: iois,
    unnotatedRollProb: 0,
    unnotatedRollDir: 0,
    unnotatedRollSpan: 0.015,
    unnotatedRollAccel: 0,
  };
}

/**
 * Batch prediction matching `hl_ornament.py:predict_ornaments(tag32, kind_id)`.
 * Accepts either a flat `Float32Array` / `ArrayLike<number>` of length `N * 32`
 * or an array of per-row `tag32` vectors (each possibly shorter than 32 and zero-padded).
 */
export function predictHlOrnamentsBatch(
  tags32: ArrayLike<number> | ReadonlyArray<ArrayLike<number>>,
  kindIds?: ArrayLike<number>,
): HlOrnamentBatchOutput {
  const isNested = Array.isArray(tags32) && (tags32.length === 0 || typeof tags32[0] !== 'number');
  const n = kindIds
    ? kindIds.length
    : isNested
      ? (tags32 as ReadonlyArray<ArrayLike<number>>).length
      : Math.floor((tags32 as ArrayLike<number>).length / HL_ORNAMENT_TAG_DIM);

  const logK = new Float32Array(n);
  const landing = new Float32Array(n);
  const timing16 = new Float32Array(n * HL_ORNAMENT_KNOTS);
  const vel16 = new Float32Array(n * HL_ORNAMENT_KNOTS);
  const legato = new Float32Array(n);
  const hostStretch = new Float32Array(n);
  const turnLinger = new Float32Array(n);
  const graceOnBeatProb = new Float32Array(n);
  const graceDurLog = new Float32Array(n);
  const stealRatio = new Float32Array(n);
  const graceVelDelta = new Float32Array(n);

  if (n <= 0) {
    return {
      logK,
      landing,
      timing16,
      vel16,
      legato,
      hostStretch,
      turnLinger,
      graceOnBeatProb,
      graceDurLog,
      stealRatio,
      graceVelDelta,
    };
  }

  for (let i = 0; i < n; i++) {
    let row: ArrayLike<number>;
    let offset: number;
    let width: number;
    if (isNested) {
      row = (tags32 as ReadonlyArray<ArrayLike<number>>)[i] ?? [];
      offset = 0;
      width = row.length;
    } else {
      const flat = tags32 as ArrayLike<number>;
      row = flat;
      offset = i * HL_ORNAMENT_TAG_DIM;
      width = Math.min(HL_ORNAMENT_TAG_DIM, Math.max(0, flat.length - offset));
    }

    let kd: number;
    if (kindIds) {
      kd = kindIds[i];
    } else {
      const slice = isNested ? row : Array.from({ length: width }, (_, j) => row[offset + j]);
      kd = inferHlOrnamentKindId(slice);
    }

    const r = predictSingleRaw(row, offset, width, kd);
    logK[i] = r.logK;
    landing[i] = r.landing;
    timing16.set(r.timing16, i * HL_ORNAMENT_KNOTS);
    vel16.set(r.vel16, i * HL_ORNAMENT_KNOTS);
    legato[i] = r.legato;
    hostStretch[i] = r.hostStretch;
    turnLinger[i] = r.turnLinger;
    graceOnBeatProb[i] = r.graceOnBeatProb;
    graceDurLog[i] = r.graceDurLog;
    stealRatio[i] = r.stealRatio;
    graceVelDelta[i] = r.graceVelDelta;
  }

  return {
    logK,
    landing,
    timing16,
    vel16,
    legato,
    hostStretch,
    turnLinger,
    graceOnBeatProb,
    graceDurLog,
    stealRatio,
    graceVelDelta,
  };
}

// ============================================================================
// Concert-Grand Notated Arpeggio Roll Engine
// ============================================================================

/**
 * Build an `HlArpeggioChordInput` directly from ORV12 `f176` note features, mirroring
 * `prepare_baselines.py:439-486` bit-for-bit:
 *   - `ch_beat_imp` <- `f176[s, 25]` (`barLen`)
 *   - `ch_dens`     <- `f176[s, 37]` (`melPrevG`)
 *   - `ch_dur_q`    <- `max(expm1(clamp(f176[s:e, 16] * 2.8, 0, 2.85)))`
 *   - `ch_ferm`     <- `max(f176[s:e, 58])`
 *   - `ch_cad`      <- `max(f176[s:e, 99])`
 *   - `ch_clm`      <- `f176[s, 170]`
 */
export function buildHlArpeggioInputFromV12Features(
  params: BuildHlArpeggioFromV12Params,
): HlArpeggioChordInput {
  const { features176, startIdx, endIdx } = params;
  const F = HL_V12_FEATURE_DIM;
  const maxNotes = Math.floor(features176.length / F);
  const s = clampFinite(Math.trunc(startIdx), 0, maxNotes, 0);
  const e = clampFinite(Math.trunc(endIdx), s, maxNotes, s);
  const k = e - s;

  const pitches = new Float32Array(k);
  const hands = new Float32Array(k);
  if (k === 0) {
    return {
      pitches,
      hands,
      direction: params.direction !== undefined && params.direction < 0 ? -1 : 1,
      era: params.era ?? -1,
      bpm: finiteOr(params.bpm, 100),
      durQ: 1,
      nextGapQ: finiteOr(params.nextGapQ, 1),
      fermata: 0,
      beatImp: 0,
      density: 0,
      cadence: 0,
      climax: 0,
    };
  }

  let durQ = 0;
  let fermata = -Infinity;
  let cadence = -Infinity;
  for (let j = 0; j < k; j++) {
    const fOff = (s + j) * F;
    pitches[j] = clampFinite(Math.round(finiteOr(features176[fOff + 0], 0) * 24 + 60), 0, 127, 60);
    hands[j] = finiteOr(features176[fOff + 76], 1);
    const dNote = Math.expm1(clampFinite(finiteOr(features176[fOff + 16], 0) * 2.8, 0, 2.85, 0));
    if (dNote > durQ) durQ = dNote;
    const fm = finiteOr(features176[fOff + 58], 0);
    if (fm > fermata) fermata = fm;
    const cd = finiteOr(features176[fOff + 99], 0);
    if (cd > cadence) cadence = cd;
  }

  const sOff = s * F;
  const dirVal =
    params.direction !== undefined
      ? params.direction < 0
        ? -1
        : 1
      : finiteOr(features176[sOff + 68], 1) < 0
        ? -1
        : 1;

  let era = params.era;
  if (era === undefined) {
    let bestEra = -1;
    let bestEraVal = -Infinity;
    for (let ei = 0; ei < 5; ei++) {
      const v = finiteOr(features176[sOff + 63 + ei], 0);
      if (v > bestEraVal) {
        bestEraVal = v;
        bestEra = ei;
      }
    }
    era = bestEraVal > 0.5 ? bestEra : -1;
  }

  const bpm =
    params.bpm !== undefined && Number.isFinite(params.bpm)
      ? clampFinite(params.bpm, 30, 260, 100)
      : clampFinite(
          100 * Math.pow(2, clampFinite(finiteOr(features176[sOff + 28], 0), -4, 4, 0)),
          30,
          260,
          100,
        );

  let nextGapQ: number;
  if (params.nextGapQ !== undefined && Number.isFinite(params.nextGapQ)) {
    nextGapQ = params.nextGapQ;
  } else if (
    params.quarter &&
    params.nextGroupStartIdx !== undefined &&
    params.nextGroupStartIdx >= 0 &&
    params.nextGroupStartIdx < params.quarter.length &&
    s < params.quarter.length
  ) {
    nextGapQ =
      finiteOr(params.quarter[params.nextGroupStartIdx], 0) - finiteOr(params.quarter[s], 0);
  } else {
    nextGapQ = durQ;
  }
  nextGapQ = Math.max(0.05, finiteOr(nextGapQ, 1));

  return {
    pitches,
    hands,
    direction: dirVal,
    era,
    bpm,
    durQ,
    nextGapQ,
    fermata: Number.isFinite(fermata) ? fermata : 0,
    beatImp: finiteOr(features176[sOff + 25], 0),
    density: finiteOr(features176[sOff + 37], 0),
    cadence: Number.isFinite(cadence) ? cadence : 0,
    climax: finiteOr(features176[sOff + 170], 0),
  };
}

/**
 * Predict median-centered notated arpeggio roll timings (ms & sec) from score-only chord geometry.
 * Clamps MIDI pitches cleanly to `[0, 127]` and guards all `NaN/Inf` inputs.
 */
export function predictHlArpeggioRoll(
  chordInput: HlArpeggioChordInput,
  options?: HlArpeggioRollOptions,
): HlArpeggioRollResult {
  const k = chordInput.pitches.length;
  const dir: 1 | -1 = finiteOr(chordInput.direction, 1) < 0 ? -1 : 1;

  if (k < 2) {
    const pitchOrder = new Int32Array(k);
    for (let i = 0; i < k; i++) pitchOrder[i] = i;
    return {
      offsetsMs: new Float32Array(k),
      offsetsSec: new Float32Array(k),
      sweepMs: 0,
      pitchOrder,
      direction: dir,
      isTwoHand: false,
      handGapOctaves: 0,
    };
  }

  const p = new Float64Array(k);
  const h = new Float64Array(k);
  let pMin = Infinity;
  let pMax = -Infinity;
  let lhCount = 0;
  let rhCount = 0;
  let lhMax = -Infinity;
  let rhMin = Infinity;

  for (let i = 0; i < k; i++) {
    const pi = sanitizePitch(chordInput.pitches[i]);
    const hi = finiteOr(i < chordInput.hands.length ? chordInput.hands[i] : 1, 1);
    p[i] = pi;
    h[i] = hi;
    if (pi < pMin) pMin = pi;
    if (pi > pMax) pMax = pi;
    if (hi < 0) {
      lhCount++;
      if (pi > lhMax) lhMax = pi;
    } else if (hi > 0) {
      rhCount++;
      if (pi < rhMin) rhMin = pi;
    }
  }

  const ei = Number.isFinite(chordInput.era ?? -1) ? Math.trunc(chordInput.era ?? -1) : -1;
  const spq = 60 / clampFinite(finiteOr(chordInput.bpm, 100), 30, 260, 100);
  const dq = Math.max(0.05, finiteOr(chordInput.durQ, 1));
  const gq = Math.max(0.05, finiteOr(chordInput.nextGapQ, 1));
  const isTwoHand = lhCount > 0 && rhCount > 0;
  const ws =
    lhCount >= 2 && rhCount >= 2 ? Math.max(0, (isTwoHand ? rhMin - lhMax : 0) - 10) / 12 : 0;

  const fm = finiteOr(chordInput.fermata, 0);
  const bi = finiteOr(chordInput.beatImp, 0);
  const dn = finiteOr(chordInput.density, 0);
  const cd = finiteOr(chordInput.cadence, 0);
  const cm = finiteOr(chordInput.climax, 0);

  const eraTerm = ei >= 0 && ei < 5 ? ARP_ERA[ei] : 0;
  let sw =
    22 +
    20 * Math.min(k, 10) +
    eraTerm -
    36 * ws -
    18 * ((pMax - pMin) / 24) +
    14 * (isTwoHand ? 1 : 0) +
    37 * Math.log2(clampFinite(spq / 0.6, 0.25, 2.5, 1)) +
    31 * Math.log1p(Math.min(8, dq)) +
    36 * Math.log1p(Math.min(4, gq * spq)) +
    92 * fm +
    42 * bi -
    13 * dn -
    14 * cd -
    14 * cm;
  sw = clampFinite(finiteOr(sw, 110), 16, 360, 110);

  // Stable sort matching `np.argsort(d * p, kind="mergesort")`
  const orderArr = Array.from({ length: k }, (_, i) => i);
  orderArr.sort((a, b) => dir * p[a] - dir * p[b] || a - b);
  const pitchOrder = Int32Array.from(orderArr);

  const offs = new Float64Array(k);
  for (let rank = 0; rank < k; rank++) {
    let u = rank / (k - 1);
    if (k >= 3) {
      u =
        rank === 0
          ? 0
          : rank === k - 1
            ? 1
            : clampFinite(u + 0.032 * Math.sin(2 * Math.PI * u), 0, 1, u);
    }
    offs[pitchOrder[rank]] = sw * u;
  }

  if (ws > 0.35) {
    const a = Math.min(0.28, (ws - 0.35) * 0.28);
    const par = new Float64Array(k);
    const applyHand = (isLh: boolean, shift: number) => {
      const hi: number[] = [];
      for (let i = 0; i < k; i++) {
        if (isLh ? h[i] < 0 : h[i] > 0) hi.push(i);
      }
      const m = hi.length;
      if (m === 0) return;
      const subOrder = Array.from({ length: m }, (_, idx) => idx);
      subOrder.sort((x, y) => dir * p[hi[x]] - dir * p[hi[y]] || x - y);
      for (let r = 0; r < m; r++) {
        const u = m > 1 ? r / (m - 1) : 0;
        par[hi[subOrder[r]]] = (shift + 0.72 * u) * sw;
      }
    };
    applyHand(true, 0);
    applyHand(false, 0.28);
    for (let i = 0; i < k; i++) {
      offs[i] = (1 - a) * offs[i] + a * par[i];
    }
  }

  if (options?.strictMonotonic) {
    const minSep = Math.max(0, finiteOr(options.minStepMs, 8));
    for (let rank = 1; rank < k; rank++) {
      const prevIdx = pitchOrder[rank - 1];
      const curIdx = pitchOrder[rank];
      if (offs[curIdx] < offs[prevIdx] + minSep) {
        offs[curIdx] = offs[prevIdx] + minSep;
      }
    }
  }

  const med = medianOf(offs);
  const offsetsMs = new Float32Array(k);
  const offsetsSec = new Float32Array(k);
  for (let i = 0; i < k; i++) {
    const ms = offs[i] - med;
    offsetsMs[i] = ms;
    offsetsSec[i] = ms * 1e-3;
  }

  return {
    offsetsMs,
    offsetsSec,
    sweepMs: sw,
    pitchOrder,
    direction: dir,
    isTwoHand,
    handGapOctaves: ws,
  };
}

/**
 * Batch CSR predictor mirroring `hl_ornament.py:predict_arpeggios(arp, chord_indices)` exactly.
 */
export function predictHlArpeggiosBatch(
  arp: HlArpeggioBatchInput,
  chordIndices?: ArrayLike<number>,
  options?: HlArpeggioRollOptions,
): Float32Array {
  const nNotes = arp.ntPitch.length;
  const out = new Float32Array(nNotes);
  const nChords = Math.max(0, arp.chNoteStart.length - 1);
  const count = chordIndices ? chordIndices.length : nChords;

  for (let idx = 0; idx < count; idx++) {
    const ci = chordIndices ? chordIndices[idx] : idx;
    if (ci < 0 || ci >= nChords) continue;
    const s = Math.trunc(arp.chNoteStart[ci]);
    const e = Math.trunc(arp.chNoteStart[ci + 1]);
    const k = e - s;
    if (k < 2 || s < 0 || e > nNotes) continue;

    const pitches = new Float64Array(k);
    const hands = new Float64Array(k);
    for (let j = 0; j < k; j++) {
      pitches[j] = arp.ntPitch[s + j];
      hands[j] = arp.ntHand[s + j];
    }

    const res = predictHlArpeggioRoll(
      {
        pitches,
        hands,
        direction: arp.chDir[ci],
        era: arp.chEra[ci],
        bpm: arp.chBpm[ci],
        durQ: arp.chDurQ[ci],
        nextGapQ: arp.chNextGapQ[ci],
        fermata: arp.chFerm[ci],
        beatImp: arp.chBeatImp[ci],
        density: arp.chDens[ci],
        cadence: arp.chCad[ci],
        climax: arp.chClm[ci],
      },
      options,
    );
    out.set(res.offsetsMs, s);
  }
  return out;
}
