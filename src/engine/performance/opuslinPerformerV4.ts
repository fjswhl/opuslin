import { float, ints, values, type Run } from './runtime';
import {
  extractOpuslinV3Features,
  OPUSLIN_V3_BAR_FEATURE_DIM,
  OPUSLIN_V3_FEATURE_DIM,
  OPUSLIN_V3_MAX_BARS,
  OPUSLIN_V3_NUM_STYLES,
} from './opuslinPerformerV3';
import { calibrateConcertTempo } from './tempoCalibrator';
import type { ModelScore, Pedal, Performance, Progress, TempoAnchor } from './types';

export const OPUSLIN_V4_FEATURE_DIM = 80;
export const OPUSLIN_V4_BAR_FEATURE_DIM = OPUSLIN_V3_BAR_FEATURE_DIM; // 36
export const OPUSLIN_V4_MACRO_RAW_DIM = 196;  // 192 bar_ctx + 4 bar_plan
export const OPUSLIN_V4_MACRO_COND_DIM = 204; // 192 bar_ctx + 4 plan(b) + 4 plan(b-1) + 4 plan(b+1)
export const OPUSLIN_V4_TARGET_DIM = 10;
export const OPUSLIN_V4_MAX_BARS = OPUSLIN_V3_MAX_BARS; // 1024
export const OPUSLIN_V4_WINDOW_LEN = 1024;
export const OPUSLIN_V4_WINDOW_STRIDE = 768;
export const OPUSLIN_V4_NUM_STYLES = OPUSLIN_V3_NUM_STYLES; // 16

// [vel, log_tempo, hand_async, chord_roll, articulation, pedal_depth, pedal_change, pedal_trough, melody_rubato, una_corda]
export const RESIDUAL_SCALE_V4 = [2.2, 3.8, 2.2, 1.8, 1.8, 2.8, 2.5, 2.5, 2.2, 2.8] as const;

const DEFAULT_WASM_STEPS = 2;
const TEACHER_STEPS = 8;
const STEP_FACTOR = 1.6;
const DEFAULT_TEMP = 0.78;
const DEFAULT_CFG_SCALE = 1.55;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function buildV4TimeGrid(steps: number, factor = STEP_FACTOR): number[] {
  if (steps <= 1) return [0, 1];
  if (Math.abs(factor - 1) < 1e-4) return Array.from({ length: steps + 1 }, (_, i) => i / steps);
  const raw = Array.from({ length: steps + 1 }, (_, i) => Math.pow(factor, i));
  const diffs: number[] = [];
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const d = Math.abs(raw[i + 1] - raw[i]);
    diffs.push(d);
    sum += d;
  }
  const ts = [0];
  let acc = 0;
  for (let i = 0; i < steps; i++) {
    acc += diffs[i] / sum;
    ts.push(Math.min(1, acc));
  }
  ts[steps] = 1;
  return ts;
}

export function getV4DistillGrid(steps: 2 | 4): number[] {
  const ts8 = buildV4TimeGrid(TEACHER_STEPS, STEP_FACTOR);
  return steps === 4
    ? [ts8[0], ts8[2], ts8[4], ts8[6], ts8[8]]
    : [ts8[0], ts8[4], ts8[8]];
}

/**
 * Exact 1:1 TypeScript mirror of `features_v4.py:extract_score_features_v4`.
 */
export function extractOpuslinV4Features(score: ModelScore): {
  features: Float32Array;
  barFeatures: Float32Array;
  noteBarIdx: Int16Array;
  nBars: number;
  gid: Int32Array;
  spans: Array<[number, number]>;
} {
  const v3 = extractOpuslinV3Features(score);
  const { features: f78, barFeatures, noteBarIdx, nBars, gid, spans } = v3;
  const notes = score.notes;
  const n = notes.length;

  // Check explicit CC67 soft-pedal marks on the score if present
  const ucEvents = score.pedals
    .filter((cc) => cc.number === 67)
    .sort((a, b) => a.time - b.time);

  const f80 = new Float32Array(n * OPUSLIN_V4_FEATURE_DIM);
  let ucIdx = 0;
  let curUcMark = 0;

  for (let i = 0; i < n; i++) {
    const sOff = i * OPUSLIN_V3_FEATURE_DIM;
    const dOff = i * OPUSLIN_V4_FEATURE_DIM;
    for (let c = 0; c < OPUSLIN_V3_FEATURE_DIM; c++) f80[dOff + c] = f78[sOff + c];

    // Col 78: `is_singing_melody` (exact mirror of features_v4.py)
    const sky = clamp(f78[sOff + 35], 0, 1);
    const isUp = f78[sOff + 76] > 0 ? 1 : 0;
    const durQ = Math.max(0.02, notes[i].length);
    const durW = clamp((Math.log2(durQ) + 1.5) / 2.5, 0.2, 1.0);
    const inSlur = Math.max(f78[sOff + 52], f78[sOff + 53]);
    const isStacc = f78[sOff + 55];
    const melSal = sky * (0.35 + 0.65 * isUp) * durW + 0.18 * sky * isUp * inSlur * (1 - isStacc);
    f80[dOff + 78] = clamp(melSal, 0, 1);

    // Col 79: `una_corda_mark` in [-1, +1]
    while (ucIdx < ucEvents.length && ucEvents[ucIdx].time <= notes[i].s + 0.02) {
      curUcMark = ucEvents[ucIdx].value >= 64 ? 1.0 : -1.0;
      ucIdx++;
    }
    let uc = curUcMark;
    if (Math.abs(uc) < 0.05 && f78[sOff + 44] > 0.5) {
      const dyn = f78[sOff + 45];
      if (dyn <= -0.70) uc = 0.50;
      else if (dyn >= 0.45) uc = -0.50;
    }
    f80[dOff + 79] = uc;
  }

  return { features: f80, barFeatures, noteBarIdx, nBars, gid, spans };
}

/**
 * Gather 204-dim `[bar_ctx(b) (192), plan(b) (4), plan(b-1) (4), plan(b+1) (4)]` for window `[start, end)`.
 */
export function gatherWindowNoteMacroV4(
  barMacro: Float32Array,
  noteBarIdx: Int16Array,
  start: number,
  end: number,
  nBars: number,
): Float32Array {
  const L = end - start;
  const out = new Float32Array(L * OPUSLIN_V4_MACRO_COND_DIM);
  const maxBar = Math.max(0, nBars - 1);
  for (let i = 0; i < L; i++) {
    const b = clamp(noteBarIdx[start + i], 0, maxBar);
    const bp = Math.max(0, b - 1);
    const bn = Math.min(maxBar, b + 1);
    const dst = i * OPUSLIN_V4_MACRO_COND_DIM;
    const srcCur = b * OPUSLIN_V4_MACRO_RAW_DIM;
    out.set(barMacro.subarray(srcCur, srcCur + OPUSLIN_V4_MACRO_RAW_DIM), dst);
    const srcPrevPlan = bp * OPUSLIN_V4_MACRO_RAW_DIM + 192;
    out.set(barMacro.subarray(srcPrevPlan, srcPrevPlan + 4), dst + 196);
    const srcNextPlan = bn * OPUSLIN_V4_MACRO_RAW_DIM + 192;
    out.set(barMacro.subarray(srcNextPlan, srcNextPlan + 4), dst + 200);
  }
  return out;
}

/**
 * Decode 10-channel OpuslinRubato v4 predictions into expressive MIDI notes + continuous CC64 + CC67 Una Corda.
 */
export interface DecodeV5Options {
  featureDim?: number;
  barFeatureDim?: number;
  nativeArpeggios?: boolean;
  styleId?: number;
}

export function decodeOpuslinV4Performance(
  score: ModelScore,
  pred: Float32Array,
  spans: Array<[number, number]>,
  features: Float32Array,
  globalTempoBias = 0.0,
  barFeatures?: Float32Array,
  nBars = 0,
  v5Options?: DecodeV5Options,
): Performance {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;
  const fDim = v5Options?.featureDim ?? OPUSLIN_V4_FEATURE_DIM;
  const bfDim = v5Options?.barFeatureDim ?? OPUSLIN_V4_BAR_FEATURE_DIM;
  const nativeArp = Boolean(v5Options?.nativeArpeggios);
  let calFeat = features;
  let calBar = barFeatures;
  if (barFeatures && nBars > 0 && (fDim !== OPUSLIN_V4_FEATURE_DIM || bfDim !== OPUSLIN_V4_BAR_FEATURE_DIM)) {
    calFeat = new Float32Array(n * OPUSLIN_V4_FEATURE_DIM);
    for (let i = 0; i < n; i++) calFeat.set(features.subarray(i * fDim, i * fDim + OPUSLIN_V4_FEATURE_DIM), i * OPUSLIN_V4_FEATURE_DIM);
    calBar = new Float32Array(nBars * OPUSLIN_V4_BAR_FEATURE_DIM);
    for (let b = 0; b < nBars; b++) calBar.set(barFeatures.subarray(b * bfDim, b * bfDim + OPUSLIN_V4_BAR_FEATURE_DIM), b * OPUSLIN_V4_BAR_FEATURE_DIM);
  }
  const cal = calBar && nBars > 0 ? calibrateConcertTempo(score, calFeat, calBar, nBars) : null;
  const calScale = cal?.applied ? cal.scale : 1.0;

  const gQ = new Float64Array(gCount);
  const gRefSpq = new Float64Array(gCount);
  const gLogTempo = new Float64Array(gCount);
  const gPedDepth = new Float64Array(gCount);
  const gPedLift = new Float64Array(gCount);
  const gPedTrough = new Float64Array(gCount);
  const gUnaCorda = new Float64Array(gCount);
  const gHold = new Uint8Array(gCount);
  const gDirected = new Uint8Array(gCount);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const sz = e - s;
    gQ[g] = notes[s].quarter;
    gRefSpq[g] = 60 / (clamp(notes[s].bpm || 100, 30, 260) * calScale);
    let lt = 0;
    let pd = 0;
    let pl = 0;
    let pt = 0;
    let uc = 0;
    for (let i = s; i < e; i++) {
      const off = i * OPUSLIN_V4_TARGET_DIM;
      lt += pred[off + 1];
      pd += pred[off + 5];
      pl += pred[off + 6];
      pt += pred[off + 7];
      uc += pred[off + 9];
      const nt = notes[i];
      if (nt.notation[0] || nt.fermataRest) gHold[g] = 1;
      if (nt.tempoWords && (nt.tempoWords[2] !== 0 || nt.tempoWords[3] !== 0)) gDirected[g] = 1;
    }
    gLogTempo[g] = lt / sz;
    gPedDepth[g] = clamp(pd / sz, 0, 1);
    gPedLift[g] = clamp(pl / sz, 0, 1);
    gPedTrough[g] = clamp(pt / sz, 0, 0.85);
    gUnaCorda[g] = clamp(uc / sz, 0, 1);
  }

  // Symmetric log2-space rubato with wide 28q phrasing horizon (preserves full 8-bar Waltz / Romantic arches
  // and eliminates Jensen's-inequality sluggishness!)
  const gStretch = new Float64Array(gCount);
  const gExpressiveStretch = new Float64Array(gCount);
  const rubatoGain = 1.16;
  let lo = 0;
  let hi = 0;
  const radius = 28.0;
  for (let g = 0; g < gCount; g++) {
    while (lo < gCount && gQ[lo] < gQ[g] - radius) lo++;
    while (hi < gCount && gQ[hi] <= gQ[g] + radius) hi++;
    let wSum = 0;
    let vSum = 0;
    for (let k = lo; k < hi; k++) {
      const w = 1 - Math.abs(gQ[k] - gQ[g]) / radius;
      wSum += w;
      vSum += w * gLogTempo[k];
    }
    const drift = wSum > 0 ? vSum / wSum : 0;
    const localDelta = (gLogTempo[g] - drift) * rubatoGain + 0.56 * Math.tanh(drift / 0.36);
    const rawStretch = clamp(Math.pow(2, -localDelta), 0.42, 2.50);
    gExpressiveStretch[g] = rawStretch;
    if (gHold[g]) {
      gStretch[g] = clamp(Math.max(rawStretch, 1.32), 0.72, 2.65);
    } else {
      const limLog = gDirected[g] ? 0.68 : 0.56;
      const boundedLog = limLog * Math.tanh(localDelta / limLog);
      gStretch[g] = Math.pow(2, -boundedLog);
    }
  }

  const smoothStretch = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    let val = gStretch[g];
    const prevConn = g > 0 && gQ[g] - gQ[g - 1] < 2.0 && !gHold[g] && !gHold[g - 1];
    const nextConn = g + 1 < gCount && gQ[g + 1] - gQ[g] < 2.0 && !gHold[g] && !gHold[g + 1];
    if (prevConn) val += 0.04 * (gStretch[g - 1] - gStretch[g]);
    if (nextConn) val += 0.04 * (gStretch[g + 1] - gStretch[g]);
    smoothStretch[g] = val;
  }

  const gTimeNat = new Float64Array(gCount);
  const gTimeEven = new Float64Array(gCount);
  const gTimeExpr = new Float64Array(gCount);
  let nat = 0;
  let even = 0;
  let expr = 0;
  let writtenTotal = 0;
  let extraHoldSec = 0;
  let soundingUntilQ = 0;

  for (let g = 0; g < gCount; g++) {
    gTimeNat[g] = nat;
    gTimeEven[g] = even;
    gTimeExpr[g] = expr;
    const [s, e] = spans[g];
    for (let i = s; i < e; i++) soundingUntilQ = Math.max(soundingUntilQ, notes[i].quarter + notes[i].length);
    if (g + 1 >= gCount) break;
    const dq = Math.max(0, gQ[g + 1] - gQ[g]);
    const writtenSpan =
      notes[s].estimatedTempo || notes[spans[g + 1][0]].estimatedTempo
        ? dq * gRefSpq[g]
        : Math.max(0, notes[spans[g + 1][0]].s - notes[s].s) / calScale;
    const silentQ = Math.max(0, gQ[g + 1] - soundingUntilQ);
    const restSec = dq > 0 ? (writtenSpan * Math.min(dq, silentQ)) / dq : 0;
    const breathSec = gHold[g] ? restSec : Math.min(restSec, gRefSpq[g]) * 0.65;
    writtenTotal += writtenSpan;
    const stepDelta = (smoothStretch[g] - 1) * (writtenSpan - restSec + breathSec);
    if (gHold[g] && stepDelta > 0) extraHoldSec += stepDelta;
    nat += writtenSpan + stepDelta;
    even += gHold[g] ? writtenSpan * smoothStretch[g] : writtenSpan;
    expr += writtenSpan * gExpressiveStretch[g];
  }

  // True tempo rubato ("give and take"): preserve written macro pulse + fermata holds without Jensen slowdown!
  const clampedBias = clamp(globalTempoBias, -0.16, 0.16);
  const styleDurMul = Math.pow(2, -clampedBias);
  const targetTotal =
    writtenTotal > 0
      ? clamp(writtenTotal * styleDurMul + extraHoldSec, 0.85 * writtenTotal, 1.18 * writtenTotal)
      : nat;
  const natScale = nat > 0 ? targetTotal / nat : 1;
  const evenScale = even > 0 ? targetTotal / even : 1;
  const exprScale = expr > 0 ? targetTotal / expr : 1;
  const leadIn = 0.5;

  const tempo: TempoAnchor[] = [];
  for (let g = 0; g < gCount; g++) {
    gTimeNat[g] = leadIn + gTimeNat[g] * natScale;
    gTimeEven[g] = leadIn + gTimeEven[g] * evenScale;
    gTimeExpr[g] = leadIn + gTimeExpr[g] * exprScale;
    tempo.push([gTimeNat[g], gTimeEven[g], gTimeExpr[g]]);
  }

  // Subtle slur velocity continuity
  const gTopVel = new Float64Array(gCount);
  const gInSlur = new Uint8Array(gCount);
  const gSlurStart = new Uint8Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let topIdx = s;
    for (let i = s; i < e; i++) {
      if (notes[i].p > notes[topIdx].p) topIdx = i;
      if ((notes[i].slurBeam[0] || notes[i].slurBeam[1] || notes[i].slurBeam[2]) && !notes[i].notation[3]) {
        gInSlur[g] = 1;
      }
      if (notes[i].slurBeam[0]) gSlurStart[g] = 1;
    }
    gTopVel[g] = pred[topIdx * OPUSLIN_V4_TARGET_DIM + 0] * 32 + 64;
  }
  const gVelShift = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    if (!gInSlur[g]) continue;
    const prevOk = g > 0 && gInSlur[g - 1] && !gSlurStart[g] && gQ[g] - gQ[g - 1] < 1.5;
    const nextOk = g + 1 < gCount && gInSlur[g + 1] && !gSlurStart[g + 1] && gQ[g + 1] - gQ[g] < 1.5;
    if (prevOk && nextOk) {
      gVelShift[g] = 0.14 * (gTopVel[g - 1] - gTopVel[g]) + 0.14 * (gTopVel[g + 1] - gTopVel[g]);
    } else if (prevOk) {
      gVelShift[g] = 0.14 * (gTopVel[g - 1] - gTopVel[g]);
    } else if (nextOk) {
      gVelShift[g] = 0.14 * (gTopVel[g + 1] - gTopVel[g]);
    }
  }

  // Local singing-RH melody envelope for acoustic-grand LH accompaniment clarity
  // (compensates for multi-note LH chord energy & SoundFont velocity-layer warmth under singing melodies)
  const gRhSingVel = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let best = 0;
    for (let i = s; i < e; i++) {
      const fOff = i * fDim;
      if (features[fOff + 76] > 0 && (features[fOff + 78] >= 0.44 || (features[fOff + 35] >= 0.85 && notes[i].p >= 62))) {
        const v = pred[i * OPUSLIN_V4_TARGET_DIM + 0] * 32 + 64 + gVelShift[g];
        if (v > best) best = v;
      }
    }
    gRhSingVel[g] = best;
  }
  const gLocalRhMel = new Float64Array(gCount);
  let mLo = 0;
  let mHi = 0;
  for (let g = 0; g < gCount; g++) {
    while (mLo < gCount && gQ[mLo] < gQ[g] - 1.5) mLo++;
    while (mHi < gCount && gQ[mHi] <= gQ[g] + 1.5) mHi++;
    let best = 0;
    for (let k = mLo; k < mHi; k++) {
      if (gRhSingVel[k] > best) best = gRhSingVel[k];
    }
    gLocalRhMel[g] = best;
  }
  const isBaroquePolyphony = /\b(bach|handel|händel|scarlatti|couperin|rameau|teleman|buxtehude|pachelbel)\b/i.test(
    score.composer || '',
  );
  const accFeatherScale = isBaroquePolyphony ? 0.35 : 1.0;

  // Orthogonal 3-component onset synthesis:
  //   t_start = baseT + melody_rubato(ch8)*72ms + hand_async(ch2)*30ms + chord_roll(ch3)*50ms
  const outNotes = new Array<Performance['notes'][number]>(n);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const localSpq = gRefSpq[g] * smoothStretch[g] * natScale;
    const baseT = gTimeNat[g];
    const nextGap = g + 1 < gCount ? Math.max(0.02, gTimeNat[g + 1] - baseT) : 1.0;
    const prevGap = g > 0 ? Math.max(0.02, baseT - gTimeNat[g - 1]) : 1.0;
    const isArpChord =
      e - s >= 2 &&
      (nativeArp && fDim >= 96
        ? features[s * fDim + 80] > 0.5 || Math.abs(features[s * fDim + 68]) > 0.5
        : Math.abs(features[s * fDim + 68]) > 0.5);
    const maxMelRub = Math.min(0.115, Math.min(nextGap, prevGap) * 0.42);
    const maxAsync = Math.min(0.075, nextGap * 0.35);
    const maxRoll = isArpChord
      ? nativeArp
        ? Math.min(0.40, Math.max(0.14, nextGap * 0.85))
        : Math.min(0.22, Math.max(0.08, nextGap * 0.65))
      : Math.min(0.048, nextGap * 0.32);

    let hasUp = false;
    let hasLo = false;
    let lhCount = 0;
    for (let i = s; i < e; i++) {
      const h = features[i * fDim + 76];
      if (h > 0) hasUp = true;
      else if (h < 0) {
        hasLo = true;
        lhCount++;
      }
    }
    const twoHands = hasUp && hasLo;
    const rhMelRef = gLocalRhMel[g];

    for (let i = s; i < e; i++) {
      const nt = notes[i];
      const off = i * OPUSLIN_V4_TARGET_DIM;
      const fOff = i * fDim;
      const h = features[fOff + 76];
      const sky = features[fOff + 35];
      const melSal = features[fOff + 78];
      const melRubSec = h > 0 && !(nativeArp && isArpChord) ? clamp(pred[off + 8] * 0.072, -maxMelRub, maxMelRub) : 0.0;
      const asyncSec = twoHands && !(nativeArp && isArpChord) ? clamp(pred[off + 2] * 0.030, -maxAsync, maxAsync) : 0.0;
      const rollSec = e - s >= 2 ? clamp(pred[off + 3] * 0.050, -maxRoll, maxRoll) : 0.0;
      const start = Math.max(0, baseT + melRubSec + asyncSec + rollSec);

      const writtenDurSec = Math.max(0.025, nt.length * localSpq);
      const artFactor = Math.pow(2, clamp(pred[off + 4], -2.2, 1.2));
      let dur = clamp(writtenDurSec * artFactor, 0.025, Math.max(0.06, writtenDurSec * 2.0));
      const inSlur = (nt.slurBeam[0] || nt.slurBeam[1]) && !nt.slurBeam[2] && !nt.notation[3];
      if (inSlur && nextGap < 2.0) {
        const legatoFloor = Math.min(writtenDurSec * 0.92, nextGap * 0.96);
        if (dur < legatoFloor) dur = Math.max(dur, legatoFloor);
      }

      let rawVel = pred[off + 0] * 32 + 64 + gVelShift[g];
      const isAccent = (nt.notation[1] ?? 0) > 0 || (nt.notation[2] ?? 0) > 0 || (nt.dynamicShape?.[1] ?? 0) > 0.2;
      if (h < 0 && sky < 0.42 && melSal < 0.25 && !isAccent && rhMelRef >= 46 && rawVel < 78) {
        const curGap = rhMelRef - rawVel;
        const drop =
          lhCount >= 2 && nt.p >= 46
            ? clamp((26 - curGap) * 0.55, 2.5, 9.5)
            : clamp((22 - curGap) * 0.40, 1.5, 5.5);
        rawVel -= drop * accFeatherScale;
      } else if (h > 0 && melSal >= 0.62 && sky >= 0.85 && rawVel >= 42 && rawVel <= 96 && accFeatherScale > 0.5) {
        rawVel += 2.0;
      }
      const vel = clamp(Math.round(rawVel), 12, 125);
      outNotes[i] = { p: nt.p, scoreTime: nt.s, s: start, d: dur, v: vel };
    }
    // Preserve clean monotonic low-to-high sweep order on native upward arpeggio chords
    if (nativeArp && isArpChord && e - s >= 2) {
      const order = Array.from({ length: e - s }, (_, k) => s + k).sort((a, b) => notes[a].p - notes[b].p);
      for (let k = 1; k < order.length; k++) {
        const prevNote = outNotes[order[k - 1]];
        const curNote = outNotes[order[k]];
        if (curNote.s < prevNote.s + 0.008) {
          curNote.s = prevNote.s + 0.008;
        }
      }
    }
  }

  // Physical piano key re-strike clearance
  const nextByPitch = new Map<number, number>();
  for (let i = n - 1; i >= 0; i--) {
    const p = outNotes[i].p;
    const nxt = nextByPitch.get(p);
    if (nxt !== undefined && nxt > outNotes[i].s) {
      outNotes[i].d = Math.min(outNotes[i].d, Math.max(0.015, nxt - outNotes[i].s - 0.008));
    }
    nextByPitch.set(p, outNotes[i].s);
  }

  // Classify grace-only and staccato groups for clean acciaccatura key release & syncopated pedal alignment
  const gIsGrace = new Uint8Array(gCount);
  const gAllStacc = new Uint8Array(gCount);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    let allG = 1;
    let allS = 1;
    for (let i = s; i < e; i++) {
      if (!notes[i].notation[8]) allG = 0;
      if (!notes[i].notation[3]) allS = 0;
    }
    gIsGrace[g] = allG;
    gAllStacc[g] = allS;
  }

  // Clean grace-note key release: a fleeting acciaccatura releases right as its principal beat lands
  // (+10 ms finger-legato overlap, strictly before the principal beat's +16 ms syncopated pedal catch)
  // so dissonant grace notes never bleed into the principal chord's sustain pedal.
  for (let g = 0; g + 1 < gCount; g++) {
    if (!gIsGrace[g] || gIsGrace[g + 1] || gQ[g + 1] - gQ[g] > 0.24) continue;
    const [s0, e0] = spans[g];
    const [s1, e1] = spans[g + 1];
    let nextStrike = Infinity;
    for (let i = s1; i < e1; i++) nextStrike = Math.min(nextStrike, outNotes[i].s);
    for (let i = s0; i < e0; i++) {
      if (outNotes[i].s < nextStrike) {
        outNotes[i].d = Math.min(outNotes[i].d, Math.max(0.035, nextStrike - outNotes[i].s + 0.01));
      }
    }
  }

  // Continuous Disklavier CC64 Half-Pedal + Flutter-Pedal Trough Reconstruction + Physical CC67 Una Corda
  const gScoreRestBeforeQ = new Float64Array(gCount);
  const gPrevWrittenEndT = new Float64Array(gCount);
  let scoreSoundUntilQ = 0;
  let writtenSoundUntilT = 0;
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    gScoreRestBeforeQ[g] = g > 0 ? Math.max(0, gQ[g] - scoreSoundUntilQ) : 0;
    gPrevWrittenEndT[g] = writtenSoundUntilT;
    const localSpq = gRefSpq[g] * smoothStretch[g] * natScale;
    for (let i = s; i < e; i++) {
      scoreSoundUntilQ = Math.max(scoreSoundUntilQ, notes[i].quarter + notes[i].length);
      writtenSoundUntilT = Math.max(writtenSoundUntilT, outNotes[i].s + Math.max(0.025, notes[i].length * localSpq));
    }
  }

  // Align grace-note syncopated pedal intent cleanly onto the immediately following principal beat
  // so a fleeting grace note never grabs a standalone pedal while stranding its principal chord dry.
  const pedDepthPlan = Float64Array.from(gPedDepth);
  const pedLiftPlan = Float64Array.from(gPedLift);
  for (let g = 0; g + 1 < gCount; g++) {
    const gapQ = gQ[g + 1] - gQ[g];
    if (gIsGrace[g] && !gIsGrace[g + 1] && !gAllStacc[g + 1] && gapQ <= 0.24) {
      if (pedDepthPlan[g] >= 0.2 && pedDepthPlan[g + 1] < Math.max(0.24, pedDepthPlan[g])) {
        const carry = Math.max(pedDepthPlan[g], 0.3);
        pedDepthPlan[g + 1] = Math.max(pedDepthPlan[g + 1], carry);
        pedLiftPlan[g + 1] = Math.max(pedLiftPlan[g + 1], 0.65);
        if (g === 0 || pedDepthPlan[g - 1] < 0.2) {
          pedDepthPlan[g] = Math.min(pedDepthPlan[g], 0.12);
        }
      }
    }
  }
  if (
    gCount >= 3 &&
    !gIsGrace[0] &&
    !gAllStacc[0] &&
    notes[spans[0][0]].length >= 0.7 &&
    gIsGrace[1] &&
    !gIsGrace[2] &&
    gScoreRestBeforeQ[1] <= 0.15 &&
    pedDepthPlan[0] < 0.2 &&
    pedDepthPlan[2] >= 0.24
  ) {
    pedDepthPlan[0] = Math.max(pedDepthPlan[0], Math.min(0.36, pedDepthPlan[2]));
  }

  const pedals: Pedal[] = [];
  let curPedal = 0;
  let lastRefreshT = -10;
  let lastEmitT = -1;
  const emitPedal = (time: number, value: number) => {
    const t = Math.max(lastEmitT + 0.002, Math.max(0, time));
    const v = clamp(Math.round(value), 0, 127);
    if (curPedal === v && pedals.length > 0) return;
    pedals.push({ time: t, value: v, number: 64 });
    curPedal = v;
    lastEmitT = t;
  };

  let curUc = 0;
  let lastUcT = -1;
  const emitUnaCorda = (time: number, value: number) => {
    const t = Math.max(lastUcT + 0.010, Math.max(0, time));
    const v = clamp(Math.round(value), 0, 127);
    if (Math.abs(v - curUc) < 18 && !(v === 0 && curUc > 0)) return;
    pedals.push({ time: t, value: v, number: 67 });
    curUc = v;
    lastUcT = t;
  };

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const t = gTimeNat[g];
    let earliestStrike = t;
    let anySlurInterior = false;
    const allStaccato = gAllStacc[g] === 1;
    let minPitch = 127;
    let maxVel = 0;
    for (let i = s; i < e; i++) {
      earliestStrike = Math.min(earliestStrike, outNotes[i].s);
      if ((notes[i].slurBeam[0] || notes[i].slurBeam[1]) && !notes[i].slurBeam[2]) anySlurInterior = true;
      if (notes[i].p < minPitch) minPitch = notes[i].p;
      if (outNotes[i].v > maxVel) maxVel = outNotes[i].v;
    }

    // Physical Una Corda (CC67) with hysteresis & forte guard (never soft-pedal loud f/ff passages!)
    const ucPred = gUnaCorda[g];
    if (maxVel >= 84 || ucPred < 0.28) {
      if (curUc > 0) emitUnaCorda(earliestStrike - 0.012, 0);
    } else if (ucPred >= 0.46) {
      const targetUc = clamp(Math.round(ucPred * 127), 58, 127);
      emitUnaCorda(earliestStrike - 0.010, targetUc);
    }

    const scoreRestQ = gScoreRestBeforeQ[g];
    const writtenGapSec = g > 0 ? Math.max(0, earliestStrike - gPrevWrittenEndT[g]) : 0;
    const isRestBefore = g > 0 && scoreRestQ > 0.35 && writtenGapSec > 0.32;

    const liftProb = pedLiftPlan[g];
    const liftThreshold = anySlurInterior ? 0.45 : 0.42;
    const nextScoreRestQ = g + 1 < gCount ? gScoreRestBeforeQ[g + 1] : 99;
    const nextOnsetGapQ = g + 1 < gCount ? gQ[g + 1] - gQ[g] : 99;
    const nextDepth = g + 1 < gCount ? pedDepthPlan[g + 1] : 0;
    const isPedaledBassLeap = minPitch <= 52 && nextDepth >= 0.72 && nextOnsetGapQ <= 0.75;

    let effectiveDepth = pedDepthPlan[g];
    if (
      curPedal > 0 &&
      !isRestBefore &&
      ((!allStaccato && nextScoreRestQ <= 0.15) || isPedaledBassLeap) &&
      liftProb >= liftThreshold &&
      nextDepth >= 0.22 &&
      effectiveDepth < nextDepth
    ) {
      effectiveDepth = nextDepth;
    }

    let targetCC = 0;
    if (effectiveDepth >= 0.45) {
      targetCC = Math.round(102 + ((effectiveDepth - 0.45) / 0.55) * 25);
    } else if (effectiveDepth >= 0.20) {
      targetCC = Math.round(78 + ((effectiveDepth - 0.20) / 0.25) * 24);
    }

    const heldTooLong = curPedal > 0 && t - lastRefreshT >= 3.8;
    if (isRestBefore && curPedal > 0) {
      emitPedal(Math.min(earliestStrike - 0.015, gPrevWrittenEndT[g] + 0.06), 0);
    }
    if (targetCC === 0) {
      if (curPedal > 0) emitPedal(earliestStrike - 0.006, 0);
    } else if (curPedal === 0) {
      emitPedal(earliestStrike + 0.016, targetCC);
      lastRefreshT = t;
    } else if (liftProb >= liftThreshold || heldTooLong) {
      const trough = gPedTrough[g];
      const harmClash = features[s * fDim + 77];
      const useFlutter = !heldTooLong && trough >= 0.09 && harmClash < 0.78 && targetCC >= 90;
      const liftT = earliestStrike + 0.006;
      if (useFlutter) {
        const troughCC = clamp(Math.round(28 + trough * 72), 36, Math.min(76, targetCC - 24));
        emitPedal(liftT, troughCC);
        emitPedal(liftT + 0.036, targetCC);
      } else {
        emitPedal(liftT, 0);
        emitPedal(liftT + 0.014, targetCC);
      }
      lastRefreshT = t;
    } else if (Math.abs(targetCC - curPedal) >= 12) {
      emitPedal(earliestStrike + 0.020, targetCC);
    }
  }

  const pieceEnd = outNotes.reduce((m, nt) => Math.max(m, nt.s + nt.d), 0);
  if (curPedal > 0) emitPedal(pieceEnd + 0.08, 0);
  if (curUc > 0) emitUnaCorda(pieceEnd + 0.08, 0);
  pedals.sort((a, b) => a.time - b.time);

  return nativeArp
    ? { notes: outNotes, pedals, tempo, nativeArpeggios: true, styleId: v5Options?.styleId }
    : { notes: outNotes, pedals, tempo };
}

interface ScoreV4Cache {
  key: string;
  features: Float32Array;
  barFeatures: Float32Array;
  noteBarIdx: Int16Array;
  nBars: number;
  spans: Array<[number, number]>;
  windows: Array<[number, number]>;
  uncondBarMacro: Float32Array | null;
  uncondCtx: Array<Float32Array | null>;
  uncondMu: Array<Float32Array | null>;
  styledId: number;
  styledBarMacro: Float32Array | null;
  styledTempoBias: number;
  styledCtx: Array<Float32Array | null>;
  styledMu: Array<Float32Array | null>;
}

let cachedV4: ScoreV4Cache | null = null;

function scoreCacheKeyV4(score: ModelScore): string {
  const n = score.notes.length;
  if (!n) return 'empty';
  let h = n * 2654435761;
  const step = Math.max(1, Math.floor(n / 64));
  for (let i = 0; i < n; i += step) {
    const nt = score.notes[i];
    h = (Math.imul(h ^ nt.p, 16777619) ^ Math.round(nt.quarter * 16) ^ Math.round((nt.dynamic || 0) * 100)) | 0;
  }
  return `${score.composer}|${n}|${score.notes[0].p}|${score.notes[n - 1].p}|${h >>> 0}`;
}

function getOrBuildScoreV4Cache(score: ModelScore, styleId: number): ScoreV4Cache {
  const key = scoreCacheKeyV4(score);
  if (cachedV4 && cachedV4.key === key) {
    if (styleId !== 0 && cachedV4.styledId !== styleId) {
      cachedV4.styledId = styleId;
      cachedV4.styledBarMacro = null;
      cachedV4.styledTempoBias = 0.0;
      cachedV4.styledCtx.fill(null);
      cachedV4.styledMu.fill(null);
    }
    return cachedV4;
  }

  const { features, barFeatures, noteBarIdx, nBars, spans } = extractOpuslinV4Features(score);
  const n = score.notes.length;
  const windows: Array<[number, number]> = [];
  if (n <= OPUSLIN_V4_WINDOW_LEN) {
    windows.push([0, n]);
  } else {
    for (let s = 0; s < n; s += OPUSLIN_V4_WINDOW_STRIDE) {
      const e = Math.min(n, s + OPUSLIN_V4_WINDOW_LEN);
      windows.push([s, e]);
      if (e >= n) break;
    }
  }
  cachedV4 = {
    key,
    features,
    barFeatures,
    noteBarIdx,
    nBars,
    spans,
    windows,
    uncondBarMacro: null,
    uncondCtx: new Array(windows.length).fill(null),
    uncondMu: new Array(windows.length).fill(null),
    styledId: styleId,
    styledBarMacro: null,
    styledTempoBias: 0.0,
    styledCtx: new Array(windows.length).fill(null),
    styledMu: new Array(windows.length).fill(null),
  };
  return cachedV4;
}

export async function opuslinPerformerV4(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  options?: { styleId?: number; cfgScale?: number; steps?: 2 | 4; temperature?: number },
): Promise<Performance> {
  const n = score.notes.length;
  if (!n) return { notes: [], pedals: [] };

  const styleId = clamp(Math.round(options?.styleId ?? 0), 0, OPUSLIN_V4_NUM_STYLES - 1);
  const cfgScale = styleId === 0 ? 1.0 : clamp(options?.cfgScale ?? DEFAULT_CFG_SCALE, 1.0, 2.0);
  const useCfg = styleId !== 0 && cfgScale > 1.001;
  const steps: 2 | 4 = options?.steps ?? DEFAULT_WASM_STEPS;
  const temp = options?.temperature ?? DEFAULT_TEMP;

  const cache = getOrBuildScoreV4Cache(score, styleId);
  const { features, barFeatures, noteBarIdx, nBars, spans, windows } = cache;

  const accum = new Float32Array(n * OPUSLIN_V4_TARGET_DIM);
  const weightSum = new Float32Array(n);
  const ts = getV4DistillGrid(steps);

  const totalWork = 1 + windows.length * (steps + 1);
  let doneWork = 0;

  const styleTensor = ints([styleId], [1]);
  const zeroTensor = useCfg ? ints([0], [1]) : null;
  const cfgTensor = float([cfgScale], [1]);

  let activeBarMacro: Float32Array;
  let globalTempoBias = 0.0;

  try {
    let barFeatTensor: ReturnType<typeof float> | null = null;
    const getBarFeatTensor = () => {
      if (!barFeatTensor) barFeatTensor = float(barFeatures, [1, nBars, OPUSLIN_V4_BAR_FEATURE_DIM]);
      return barFeatTensor;
    };

    if (styleId === 0) {
      if (!cache.uncondBarMacro) {
        const mOut = await run('macro', { bar_features: getBarFeatTensor(), style_id: styleTensor });
        cache.uncondBarMacro = values(mOut.bar_macro).slice();
        mOut.bar_macro.dispose();
        mOut.global_tempo_bias.dispose();
      }
      activeBarMacro = cache.uncondBarMacro!;
      globalTempoBias = 0.0;
    } else {
      const needStyledMacro = !cache.styledBarMacro;
      const needUncondMacro = useCfg && !cache.uncondBarMacro;
      if (needStyledMacro && needUncondMacro) {
        const bf2 = new Float32Array(nBars * OPUSLIN_V4_BAR_FEATURE_DIM * 2);
        bf2.set(barFeatures.subarray(0, nBars * OPUSLIN_V4_BAR_FEATURE_DIM), 0);
        bf2.set(barFeatures.subarray(0, nBars * OPUSLIN_V4_BAR_FEATURE_DIM), nBars * OPUSLIN_V4_BAR_FEATURE_DIM);
        const bf2T = float(bf2, [2, nBars, OPUSLIN_V4_BAR_FEATURE_DIM]);
        const s2T = ints([styleId, 0], [2]);
        const mOut2 = await run('macro', { bar_features: bf2T, style_id: s2T });
        bf2T.dispose();
        s2T.dispose();
        const bmAll = values(mOut2.bar_macro);
        const tbAll = values(mOut2.global_tempo_bias);
        const halfBm = nBars * OPUSLIN_V4_MACRO_RAW_DIM;
        cache.styledBarMacro = bmAll.subarray(0, halfBm).slice();
        cache.uncondBarMacro = bmAll.subarray(halfBm, halfBm * 2).slice();
        cache.styledTempoBias = tbAll[0] ?? 0.0;
        mOut2.bar_macro.dispose();
        mOut2.global_tempo_bias.dispose();
      } else {
        if (needStyledMacro) {
          const mOut = await run('macro', { bar_features: getBarFeatTensor(), style_id: styleTensor });
          cache.styledBarMacro = values(mOut.bar_macro).slice();
          cache.styledTempoBias = values(mOut.global_tempo_bias)[0] ?? 0.0;
          mOut.bar_macro.dispose();
          mOut.global_tempo_bias.dispose();
        }
        if (needUncondMacro && zeroTensor) {
          const mOutU = await run('macro', { bar_features: getBarFeatTensor(), style_id: zeroTensor });
          cache.uncondBarMacro = values(mOutU.bar_macro).slice();
          mOutU.bar_macro.dispose();
          mOutU.global_tempo_bias.dispose();
        }
      }
      activeBarMacro = cache.styledBarMacro!;
      globalTempoBias = cache.styledTempoBias;
    }
    if (barFeatTensor) (barFeatTensor as ReturnType<typeof float>).dispose();
    doneWork++;
    progress(doneWork, totalWork);

    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      let featTensor: ReturnType<typeof float> | null = null;
      const getFeatTensor = () => {
        if (!featTensor) {
          featTensor = float(features.subarray(start * OPUSLIN_V4_FEATURE_DIM, end * OPUSLIN_V4_FEATURE_DIM), [1, L, OPUSLIN_V4_FEATURE_DIM]);
        }
        return featTensor;
      };

      let ctxArr: Float32Array;
      let muCond: Float32Array;
      if (styleId === 0) {
        if (cache.uncondCtx[wIdx] && cache.uncondMu[wIdx]) {
          ctxArr = cache.uncondCtx[wIdx]!;
          muCond = cache.uncondMu[wIdx]!;
        } else {
          const nmArr = gatherWindowNoteMacroV4(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmTensor = float(nmArr, [1, L, OPUSLIN_V4_MACRO_COND_DIM]);
          const encOut = await run('encoder', { features: getFeatTensor(), note_macro: nmTensor, style_id: styleTensor });
          nmTensor.dispose();
          ctxArr = values(encOut.score_ctx).slice();
          muCond = values(encOut.mu).slice();
          encOut.score_ctx.dispose();
          encOut.mu.dispose();
          cache.uncondCtx[wIdx] = ctxArr;
          cache.uncondMu[wIdx] = muCond;
        }
      } else {
        const needStyledEnc = !(cache.styledCtx[wIdx] && cache.styledMu[wIdx]);
        const needUncondEnc = useCfg && !cache.uncondMu[wIdx];
        if (needStyledEnc && needUncondEnc) {
          const winFeat = features.subarray(start * OPUSLIN_V4_FEATURE_DIM, end * OPUSLIN_V4_FEATURE_DIM);
          const f2 = new Float32Array(winFeat.length * 2);
          f2.set(winFeat, 0);
          f2.set(winFeat, winFeat.length);
          const nmS = gatherWindowNoteMacroV4(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmU = gatherWindowNoteMacroV4(cache.uncondBarMacro!, noteBarIdx, start, end, nBars);
          const nm2 = new Float32Array(nmS.length * 2);
          nm2.set(nmS, 0);
          nm2.set(nmU, nmS.length);
          const f2T = float(f2, [2, L, OPUSLIN_V4_FEATURE_DIM]);
          const nm2T = float(nm2, [2, L, OPUSLIN_V4_MACRO_COND_DIM]);
          const s2T = ints([styleId, 0], [2]);
          const enc2 = await run('encoder', { features: f2T, note_macro: nm2T, style_id: s2T });
          f2T.dispose();
          nm2T.dispose();
          s2T.dispose();
          const ctxAll = values(enc2.score_ctx);
          const muAll = values(enc2.mu);
          const halfCtx = ctxAll.length >> 1;
          const halfMu = muAll.length >> 1;
          ctxArr = ctxAll.subarray(0, halfCtx).slice();
          muCond = muAll.subarray(0, halfMu).slice();
          cache.styledCtx[wIdx] = ctxArr;
          cache.styledMu[wIdx] = muCond;
          cache.uncondCtx[wIdx] = ctxAll.subarray(halfCtx, halfCtx * 2).slice();
          cache.uncondMu[wIdx] = muAll.subarray(halfMu, halfMu * 2).slice();
          enc2.score_ctx.dispose();
          enc2.mu.dispose();
        } else if (needStyledEnc) {
          const nmArr = gatherWindowNoteMacroV4(activeBarMacro, noteBarIdx, start, end, nBars);
          const nmTensor = float(nmArr, [1, L, OPUSLIN_V4_MACRO_COND_DIM]);
          const encOut = await run('encoder', { features: getFeatTensor(), note_macro: nmTensor, style_id: styleTensor });
          nmTensor.dispose();
          ctxArr = values(encOut.score_ctx).slice();
          muCond = values(encOut.mu).slice();
          encOut.score_ctx.dispose();
          encOut.mu.dispose();
          cache.styledCtx[wIdx] = ctxArr;
          cache.styledMu[wIdx] = muCond;
        } else {
          ctxArr = cache.styledCtx[wIdx]!;
          muCond = cache.styledMu[wIdx]!;
        }
      }

      let muFinal = muCond;
      if (useCfg && zeroTensor) {
        let muU = cache.uncondMu[wIdx];
        if (!muU) {
          const nmU = gatherWindowNoteMacroV4(cache.uncondBarMacro!, noteBarIdx, start, end, nBars);
          const nmUTensor = float(nmU, [1, L, OPUSLIN_V4_MACRO_COND_DIM]);
          const encOutU = await run('encoder', { features: getFeatTensor(), note_macro: nmUTensor, style_id: zeroTensor });
          nmUTensor.dispose();
          cache.uncondCtx[wIdx] = values(encOutU.score_ctx).slice();
          muU = values(encOutU.mu).slice();
          cache.uncondMu[wIdx] = muU;
          encOutU.score_ctx.dispose();
          encOutU.mu.dispose();
        }
        const priorCfg = Math.min(1.0 + 0.50 * (cfgScale - 1.0), 1.45);
        muFinal = new Float32Array(muCond.length);
        for (let i = 0; i < muCond.length; i++) muFinal[i] = muU[i] + priorCfg * (muCond[i] - muU[i]);
      }

      if (featTensor) (featTensor as ReturnType<typeof float>).dispose();
      doneWork++;
      progress(doneWork, totalWork);

      const x = new Float32Array(L * OPUSLIN_V4_TARGET_DIM);
      for (let i = 0; i < x.length; i++) x[i] = normal() * temp;

      const ctxDim = ctxArr.length / L;
      const ctxTensor = float(ctxArr, [1, L, ctxDim]);
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const dt = ts[sIdx + 1] - ts[sIdx];
        const xTensor = float(x, [1, L, OPUSLIN_V4_TARGET_DIM]);
        const tTensor = float([ts[sIdx]], [1]);
        const fOut = await run('flow', {
          x_t: xTensor,
          t: tTensor,
          score_ctx: ctxTensor,
          style_id: styleTensor,
          cfg_scale: cfgTensor,
        });
        const vArr = values(fOut.v);
        for (let i = 0; i < x.length; i++) x[i] += dt * vArr[i];
        xTensor.dispose();
        tTensor.dispose();
        fOut.v.dispose();
        doneWork++;
        progress(doneWork, totalWork);
      }
      ctxTensor.dispose();

      // Overlap-add Hann crossfade across 256-note overlap regions
      const hasPrev = wIdx > 0;
      const hasNext = wIdx + 1 < windows.length;
      const fadeLen = OPUSLIN_V4_WINDOW_LEN - OPUSLIN_V4_WINDOW_STRIDE; // 256
      for (let i = 0; i < L; i++) {
        let w = 1.0;
        if (hasPrev && i < fadeLen) w = Math.min(w, 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / fadeLen));
        if (hasNext && i >= L - fadeLen) w = Math.min(w, 0.5 - 0.5 * Math.cos((Math.PI * (L - i - 0.5)) / fadeLen));
        const gIdx = start + i;
        weightSum[gIdx] += w;
        const src = i * OPUSLIN_V4_TARGET_DIM;
        const dst = gIdx * OPUSLIN_V4_TARGET_DIM;
        for (let c = 0; c < OPUSLIN_V4_TARGET_DIM; c++) {
          let val = muFinal[src + c] + x[src + c] / RESIDUAL_SCALE_V4[c];
          if (c === 5 || c === 6 || c === 9) val = clamp(val, 0, 1);
          else if (c === 7) val = clamp(val, 0, 0.85);
          else if (c === 8) val = clamp(val, -3.0, 3.0);
          accum[dst + c] += w * val;
        }
      }
    }
  } finally {
    styleTensor.dispose();
    if (zeroTensor) zeroTensor.dispose();
    cfgTensor.dispose();
  }

  for (let i = 0; i < n; i++) {
    const inv = weightSum[i] > 0 ? 1 / weightSum[i] : 1;
    const off = i * OPUSLIN_V4_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V4_TARGET_DIM; c++) accum[off + c] *= inv;
  }

  return decodeOpuslinV4Performance(score, accum, spans, features, globalTempoBias, barFeatures, nBars);
}
