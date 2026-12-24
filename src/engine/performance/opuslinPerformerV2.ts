import { float, ints, values, type Run } from './runtime';
import {
  extractOpuslinV2Features,
  OPUSLIN_V2_FEATURE_DIM,
  OPUSLIN_V2_NUM_STYLES,
} from './rubatoScoreFeatures';
import type { ModelScore, Pedal, Performance, Progress, TempoAnchor } from './types';

export {
  extractOpuslinV2Features,
  OPUSLIN_V2_FEATURE_DIM,
  OPUSLIN_V2_NUM_STYLES,
};
export const OPUSLIN_V2_TARGET_DIM = 6;

export const OPUSLIN_V2_STYLES = [
  { id: 0, key: 'balanced', name: 'Concert Balanced', zh: '均衡音乐厅' },
  { id: 1, key: 'dramatic_romantic', name: 'Dramatic Romantic', zh: '戏剧浪漫' },
  { id: 2, key: 'thunderous_virtuoso', name: 'Thunderous Virtuoso', zh: '雷霆炫技' },
  { id: 3, key: 'crisp_polyphonic', name: 'Crisp Polyphonic', zh: '明晰复调' },
  { id: 4, key: 'fiery_passionate', name: 'Fiery Passionate', zh: '炽烈奔放' },
  { id: 5, key: 'monumental_epic', name: 'Monumental Epic', zh: '宏大史诗' },
  { id: 6, key: 'lyrical_singing', name: 'Lyrical Singing', zh: '典雅歌唱' },
  { id: 7, key: 'architectural_precision', name: 'Architectural Precision', zh: '理性精准' },
  { id: 8, key: 'warm_narrative', name: 'Warm Narrative', zh: '温润叙事' },
  { id: 9, key: 'rich_poetic', name: 'Rich Poetic', zh: '厚重诗意' },
  { id: 10, key: 'symphonic_tension', name: 'Symphonic Tension', zh: '交响张力' },
  { id: 11, key: 'classical_poise', name: 'Classical Poise', zh: '知性古典' },
  { id: 12, key: 'agile_contrapuntal', name: 'Agile Contrapuntal', zh: '灵动线条' },
  { id: 13, key: 'impressionist_mist', name: 'Impressionist Mist', zh: '印象光影' },
  { id: 14, key: 'luminous_delicate', name: 'Luminous Delicate', zh: '澄澈细腻' },
  { id: 15, key: 'pop_lyrical', name: 'Pop Lyrical', zh: '流行抒情' },
] as const;

export type OpuslinV2StyleId = (typeof OPUSLIN_V2_STYLES)[number]['id'];

const RESIDUAL_SCALE_V2 = [2.2, 3.8, 1.8, 1.8, 2.8, 2.5] as const;
const WINDOW_LEN = 512;
const WINDOW_STRIDE = 448;
const DEFAULT_STEPS = 2;
const TEACHER_STEPS = 4;
const STEP_FACTOR = 0.82;
const DEFAULT_TEMP = 0.70;
const DEFAULT_CFG_SCALE = 1.35;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function buildTimeGrid(steps: number, factor = STEP_FACTOR): number[] {
  if (steps <= 1) return [0, 1];
  if (Math.abs(factor - 1) < 1e-4) return Array.from({ length: steps + 1 }, (_, i) => i / steps);
  const raw = Array.from({ length: steps + 1 }, (_, i) => Math.pow(factor, i));
  const diffs: number[] = [];
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const d = raw[i] - raw[i + 1];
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

export function decodeOpuslinV2Performance(
  score: ModelScore,
  pred: Float32Array,
  spans: Array<[number, number]>,
  features: Float32Array,
): Performance {
  const notes = score.notes;
  const n = notes.length;
  const gCount = spans.length;

  const gQ = new Float64Array(gCount);
  const gRefSpq = new Float64Array(gCount);
  const gLogTempo = new Float64Array(gCount);
  const gPedDepth = new Float64Array(gCount);
  const gPedLift = new Float64Array(gCount);
  const gHold = new Uint8Array(gCount);
  const gDirected = new Uint8Array(gCount);

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const sz = e - s;
    gQ[g] = notes[s].quarter;
    gRefSpq[g] = 60 / clamp(notes[s].bpm || 100, 30, 260);
    let lt = 0;
    let pd = 0;
    let pl = 0;
    for (let i = s; i < e; i++) {
      const off = i * OPUSLIN_V2_TARGET_DIM;
      lt += pred[off + 1];
      pd += pred[off + 4];
      pl += pred[off + 5];
      if (notes[i].notation[4] || notes[i].fermataRest) gHold[g] = 1;
      const tw = notes[i].tempoWords;
      if ((tw && (tw[1] || tw[2] || tw[3]) && notes[i].quarter - notes[i].tempoStart < 16) || notes[i].rubatoExpr) {
        gDirected[g] = 1;
      }
    }
    gLogTempo[g] = lt / sz;
    gPedDepth[g] = clamp(pd / sz, 0, 1);
    gPedLift[g] = clamp(pl / sz, 0, 1);
  }

  // Wide baseline drift radius (48 quarters) so full 4-8 bar phrase rubato arches stay completely unclipped
  const gStretch = new Float64Array(gCount);
  const gExpressiveStretch = new Float64Array(gCount);
  const radius = 48;
  const rubatoGain = 1.15;
  let winL = 0;
  for (let g = 0; g < gCount; g++) {
    while (gQ[winL] < gQ[g] - radius) winL++;
    let wSum = 0;
    let vSum = 0;
    for (let k = winL; k < gCount && gQ[k] < gQ[g] + radius; k++) {
      if (Math.abs(gRefSpq[k] - gRefSpq[g]) > 1e-4) continue;
      const w = 1 - Math.abs(gQ[k] - gQ[g]) / radius;
      wSum += w;
      vSum += w * gLogTempo[k];
    }
    const drift = wSum > 0 ? vSum / wSum : 0;
    const localDelta = (gLogTempo[g] - drift) * rubatoGain + 0.20 * Math.tanh(drift / 0.30);
    const rawStretch = clamp(Math.pow(2, -localDelta), 0.45, 2.40);
    gExpressiveStretch[g] = rawStretch;
    if (gHold[g]) {
      gStretch[g] = clamp(Math.max(rawStretch, 1.30), 0.7, 2.6);
    } else {
      const lim = gDirected[g] ? 0.72 : 0.55;
      gStretch[g] = 1 + lim * Math.tanh((rawStretch - 1) / lim);
    }
  }

  const smoothStretch = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    let val = gStretch[g];
    const prevConn = g > 0 && gQ[g] - gQ[g - 1] < 2.0 && !gHold[g] && !gHold[g - 1];
    const nextConn = g + 1 < gCount && gQ[g + 1] - gQ[g] < 2.0 && !gHold[g] && !gHold[g + 1];
    if (prevConn) val += 0.06 * (gStretch[g - 1] - gStretch[g]);
    if (nextConn) val += 0.06 * (gStretch[g + 1] - gStretch[g]);
    smoothStretch[g] = val;
  }

  const gTimeNat = new Float64Array(gCount);
  const gTimeEven = new Float64Array(gCount);
  const gTimeExpr = new Float64Array(gCount);
  let nat = 0;
  let even = 0;
  let expr = 0;
  let writtenTotal = 0;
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
        : Math.max(0, notes[spans[g + 1][0]].s - notes[s].s);
    const silentQ = Math.max(0, gQ[g + 1] - soundingUntilQ);
    const restSec = dq > 0 ? (writtenSpan * Math.min(dq, silentQ)) / dq : 0;
    const breathSec = gHold[g] ? restSec : Math.min(restSec, gRefSpq[g]) * 0.65;
    writtenTotal += writtenSpan;
    nat += writtenSpan + (smoothStretch[g] - 1) * (writtenSpan - restSec + breathSec);
    even += gHold[g] ? writtenSpan * smoothStretch[g] : writtenSpan;
    expr += writtenSpan * gExpressiveStretch[g];
  }

  const targetTotal = writtenTotal > 0 ? clamp(nat, 0.90 * writtenTotal, 1.12 * writtenTotal) : nat;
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

  // Decode per-note onset (allowing wide native arpeggio rolls!), duration, and velocity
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
    gTopVel[g] = pred[topIdx * OPUSLIN_V2_TARGET_DIM + 0] * 32 + 64;
  }
  const gVelShift = new Float64Array(gCount);
  for (let g = 0; g < gCount; g++) {
    if (!gInSlur[g]) continue;
    const prevOk = g > 0 && gInSlur[g - 1] && !gSlurStart[g] && gQ[g] - gQ[g - 1] < 1.5;
    const nextOk = g + 1 < gCount && gInSlur[g + 1] && !gSlurStart[g + 1] && gQ[g + 1] - gQ[g] < 1.5;
    if (prevOk && nextOk) {
      gVelShift[g] = 0.16 * (gTopVel[g - 1] - gTopVel[g]) + 0.16 * (gTopVel[g + 1] - gTopVel[g]);
    } else if (prevOk) {
      gVelShift[g] = 0.16 * (gTopVel[g - 1] - gTopVel[g]);
    } else if (nextOk) {
      gVelShift[g] = 0.16 * (gTopVel[g + 1] - gTopVel[g]);
    }
  }

  const outNotes = new Array<Performance['notes'][number]>(n);
  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const localSpq = gRefSpq[g] * smoothStretch[g] * natScale;
    const baseT = gTimeNat[g];
    const nextGap = g + 1 < gCount ? Math.max(0.02, gTimeNat[g + 1] - baseT) : 1.0;
    const isArpChord = Math.abs(features[s * OPUSLIN_V2_FEATURE_DIM + 68]) > 0.5 && e - s >= 2;
    // Allow full concert rolled-chord span (+-220ms) on explicit arpeggios; tighter +-55ms on normal chords
    const maxMicro = isArpChord ? Math.min(0.22, Math.max(0.08, nextGap * 0.65)) : Math.min(0.055, nextGap * 0.35);

    for (let i = s; i < e; i++) {
      const nt = notes[i];
      const off = i * OPUSLIN_V2_TARGET_DIM;
      const micro = clamp(pred[off + 2] * 0.05, -maxMicro, maxMicro);
      const start = Math.max(0, baseT + micro);
      const writtenDurSec = Math.max(0.025, nt.length * localSpq);
      const artFactor = Math.pow(2, clamp(pred[off + 3], -2.2, 1.2));
      let dur = clamp(writtenDurSec * artFactor, 0.025, Math.max(0.06, writtenDurSec * 2.0));
      const inSlur = (nt.slurBeam[0] || nt.slurBeam[1]) && !nt.slurBeam[2] && !nt.notation[3];
      if (inSlur && nextGap < 2.0) {
        const legatoFloor = Math.min(writtenDurSec * 0.92, nextGap * 0.96);
        if (dur < legatoFloor) dur = Math.max(dur, legatoFloor);
      }
      const vel = clamp(Math.round(pred[off + 0] * 32 + 64 + gVelShift[g]), 10, 125);
      outNotes[i] = { p: nt.p, scoreTime: nt.s, s: start, d: dur, v: vel };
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

  // Concert syncopated sustain pedal reconstruction (true score rests + calibrated withSustain physics)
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

  const pedals: Pedal[] = [];
  let curPedal = 0;
  let lastRefreshT = -10;
  let lastEmitT = -1;
  const emitPedal = (time: number, value: number) => {
    const t = Math.max(lastEmitT + 0.002, Math.max(0, time));
    const v = clamp(Math.round(value), 0, 127);
    if (pedals.length && pedals[pedals.length - 1].value === v) return;
    pedals.push({ time: t, value: v, number: 64 });
    curPedal = v;
    lastEmitT = t;
  };

  for (let g = 0; g < gCount; g++) {
    const [s, e] = spans[g];
    const t = gTimeNat[g];
    let earliestStrike = t;
    let anySlurInterior = false;
    let allStaccato = true;
    let minPitch = 127;
    for (let i = s; i < e; i++) {
      earliestStrike = Math.min(earliestStrike, outNotes[i].s);
      if ((notes[i].slurBeam[0] || notes[i].slurBeam[1]) && !notes[i].slurBeam[2]) anySlurInterior = true;
      if (!notes[i].notation[3]) allStaccato = false;
      if (notes[i].p < minPitch) minPitch = notes[i].p;
    }

    const scoreRestQ = gScoreRestBeforeQ[g];
    const writtenGapSec = g > 0 ? Math.max(0, earliestStrike - gPrevWrittenEndT[g]) : 0;
    const isRestBefore = g > 0 && scoreRestQ > 0.35 && writtenGapSec > 0.32;

    const liftProb = gPedLift[g];
    const liftThreshold = anySlurInterior ? 0.45 : 0.42;
    const nextScoreRestQ = g + 1 < gCount ? gScoreRestBeforeQ[g + 1] : 99;
    const nextOnsetGapQ = g + 1 < gCount ? gQ[g + 1] - gQ[g] : 99;
    const nextDepth = g + 1 < gCount ? gPedDepth[g + 1] : 0;
    const isPedaledBassLeap = minPitch <= 52 && nextDepth >= 0.80 && nextOnsetGapQ <= 0.75;

    let effectiveDepth = gPedDepth[g];
    if (
      curPedal > 0 &&
      !isRestBefore &&
      ((!allStaccato && nextScoreRestQ <= 0.15) || isPedaledBassLeap) &&
      liftProb >= liftThreshold &&
      nextDepth >= 0.55 &&
      effectiveDepth < nextDepth
    ) {
      effectiveDepth = nextDepth;
    }

    let targetCC = 0;
    if (effectiveDepth >= 0.55) targetCC = Math.round(106 + ((effectiveDepth - 0.55) / 0.45) * 21);
    else if (effectiveDepth >= 0.28) targetCC = Math.round(72 + ((effectiveDepth - 0.28) / 0.27) * 34);

    const heldTooLong = curPedal > 0 && t - lastRefreshT >= 3.6;

    if (isRestBefore && curPedal > 0) {
      emitPedal(Math.min(earliestStrike - 0.015, gPrevWrittenEndT[g] + 0.06), 0);
    }

    if (targetCC === 0) {
      if (curPedal > 0) emitPedal(earliestStrike - 0.006, 0);
    } else if (curPedal === 0) {
      emitPedal(earliestStrike + 0.016, targetCC);
      lastRefreshT = t;
    } else if (liftProb >= liftThreshold || heldTooLong) {
      const liftT = earliestStrike + 0.006;
      const catchT = liftT + 0.014;
      emitPedal(liftT, 0);
      emitPedal(catchT, targetCC);
      lastRefreshT = t;
    } else if (Math.abs(targetCC - curPedal) >= 16) {
      emitPedal(earliestStrike + 0.020, targetCC);
    }
  }

  const pieceEnd = outNotes.reduce((m, nt) => Math.max(m, nt.s + nt.d), 0);
  if (curPedal > 0) emitPedal(pieceEnd + 0.08, 0);

  return { notes: outNotes, pedals, tempo };
}

interface ScoreWindowCache {
  key: string;
  features: Float32Array;
  spans: Array<[number, number]>;
  windows: Array<[number, number]>;
  uncondMu: Array<Float32Array | null>;
  uncondCtx: Array<Float32Array | null>;
  styledId: number;
  styledMu: Array<Float32Array | null>;
  styledCtx: Array<Float32Array | null>;
}

let cachedScore: ScoreWindowCache | null = null;

function fingerprintScore(score: ModelScore): string {
  const notes = score.notes;
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  const mix = (v: number) => {
    const x = Math.round(v * 1000) | 0;
    h1 = Math.imul(h1 ^ x, 0x01000193);
    h2 = Math.imul(h2 ^ (x + 0x9e3779b9), 0x01000193);
  };
  mix(notes.length);
  for (let i = 0; i < score.composer.length; i++) mix(score.composer.charCodeAt(i));
  for (let i = 0; i < notes.length; i++) {
    const nt = notes[i];
    mix(nt.p);
    mix(nt.quarter);
    mix(nt.length);
    mix(nt.bpm);
    mix(nt.dynamic);
    mix(nt.voice);
    mix(nt.notation.length * 17 + nt.slurBeam.length);
  }
  return `${notes.length}:${h1 >>> 0}:${h2 >>> 0}`;
}

function getScoreCache(score: ModelScore): ScoreWindowCache {
  const key = fingerprintScore(score);
  if (cachedScore && cachedScore.key === key) return cachedScore;
  const { features, spans } = extractOpuslinV2Features(score);
  const n = score.notes.length;
  const windows: Array<[number, number]> = [];
  if (n <= WINDOW_LEN) {
    windows.push([0, n]);
  } else {
    for (let start = 0; start < n; start += WINDOW_STRIDE) {
      const end = Math.min(n, start + WINDOW_LEN);
      windows.push([start, end]);
      if (end === n) break;
    }
  }
  cachedScore = {
    key,
    features,
    spans,
    windows,
    uncondMu: new Array(windows.length).fill(null),
    uncondCtx: new Array(windows.length).fill(null),
    styledId: -1,
    styledMu: new Array(windows.length).fill(null),
    styledCtx: new Array(windows.length).fill(null),
  };
  return cachedScore;
}

export async function opuslinPerformerV2(
  score: ModelScore,
  run: Run,
  normal: () => number,
  progress: Progress,
  opts?: { styleId?: number; steps?: number; temp?: number; cfgScale?: number },
): Promise<Performance> {
  const styleId = clamp(Math.round(opts?.styleId ?? 0), 0, OPUSLIN_V2_NUM_STYLES - 1);
  const steps = opts?.steps ?? DEFAULT_STEPS;
  const temp = opts?.temp ?? DEFAULT_TEMP;
  const cfgScale = styleId > 0 ? clamp(opts?.cfgScale ?? DEFAULT_CFG_SCALE, 1.0, 1.65) : 1.0;
  const useCfg = styleId > 0 && cfgScale > 1.01;

  const n = score.notes.length;
  const cache = getScoreCache(score);
  const { features, spans, windows } = cache;

  if (styleId > 0 && cache.styledId !== styleId) {
    cache.styledId = styleId;
    cache.styledMu.fill(null);
    cache.styledCtx.fill(null);
  }

  const noise = new Float32Array(n * OPUSLIN_V2_TARGET_DIM);
  for (let i = 0; i < noise.length; i++) noise[i] = normal() * temp;

  const accum = new Float32Array(n * OPUSLIN_V2_TARGET_DIM);
  const weightSum = new Float32Array(n);
  const ts4 = buildTimeGrid(TEACHER_STEPS, STEP_FACTOR);
  const ts = steps === 2 ? [ts4[0], ts4[2], ts4[4]] : buildTimeGrid(steps, STEP_FACTOR);

  const totalWork = windows.length * (steps + 1);
  let doneWork = 0;

  const styleTensor = ints([styleId], [1]);
  const zeroTensor = useCfg ? ints([0], [1]) : null;
  const cfgTensor = float([cfgScale], [1]);

  try {
    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      let featTensor: ReturnType<typeof float> | null = null;
      const getFeatTensor = () => {
        if (!featTensor) {
          const winFeat = features.subarray(start * OPUSLIN_V2_FEATURE_DIM, end * OPUSLIN_V2_FEATURE_DIM);
          featTensor = float(winFeat, [1, L, OPUSLIN_V2_FEATURE_DIM]);
        }
        return featTensor;
      };

      // 1. Obtain style-conditioned score context + prior `mu` (reusing cached encoder outputs when available)
      let ctxArr: Float32Array;
      let muCond: Float32Array;
      if (styleId === 0) {
        if (cache.uncondCtx[wIdx] && cache.uncondMu[wIdx]) {
          ctxArr = cache.uncondCtx[wIdx]!;
          muCond = cache.uncondMu[wIdx]!;
        } else {
          const encOut = await run('encoder', { features: getFeatTensor(), style_id: styleTensor });
          ctxArr = values(encOut.score_ctx).slice();
          muCond = values(encOut.mu).slice();
          encOut.score_ctx.dispose();
          encOut.mu.dispose();
          cache.uncondCtx[wIdx] = ctxArr;
          cache.uncondMu[wIdx] = muCond;
        }
      } else {
        if (cache.styledCtx[wIdx] && cache.styledMu[wIdx]) {
          ctxArr = cache.styledCtx[wIdx]!;
          muCond = cache.styledMu[wIdx]!;
        } else {
          const encOut = await run('encoder', { features: getFeatTensor(), style_id: styleTensor });
          ctxArr = values(encOut.score_ctx).slice();
          muCond = values(encOut.mu).slice();
          encOut.score_ctx.dispose();
          encOut.mu.dispose();
          cache.styledCtx[wIdx] = ctxArr;
          cache.styledMu[wIdx] = muCond;
        }
      }

      let muFinal = muCond;
      if (useCfg && zeroTensor) {
        let muU = cache.uncondMu[wIdx];
        if (!muU) {
          const encU = await run('encoder', { features: getFeatTensor(), style_id: zeroTensor });
          cache.uncondCtx[wIdx] = values(encU.score_ctx).slice();
          muU = values(encU.mu).slice();
          cache.uncondMu[wIdx] = muU;
          encU.score_ctx.dispose();
          encU.mu.dispose();
        }
        muFinal = new Float32Array(muCond.length);
        for (let i = 0; i < L; i++) {
          const off = i * OPUSLIN_V2_TARGET_DIM;
          for (let c = 0; c < 4; c++) muFinal[off + c] = muU[off + c] + cfgScale * (muCond[off + c] - muU[off + c]);
          for (let c = 4; c < 6; c++) muFinal[off + c] = clamp(muU[off + c] + cfgScale * (muCond[off + c] - muU[off + c]), 0, 1);
        }
      }
      if (featTensor) (featTensor as ReturnType<typeof float>).dispose();
      doneWork++;
      progress(doneWork, totalWork);

      // 2. Run 2-step CFG-Distilled Flow Head (single branch — zero 2x CFG overhead!)
      const dModel = ctxArr.length / L;
      const ctxTensor = float(ctxArr, [1, L, dModel]);
      const xt = noise.slice(start * OPUSLIN_V2_TARGET_DIM, end * OPUSLIN_V2_TARGET_DIM);
      try {
        for (let s = 0; s < steps; s++) {
          const t0 = ts[s];
          const dt = ts[s + 1] - t0;
          const xtTensor = float(xt, [1, L, OPUSLIN_V2_TARGET_DIM]);
          const tTensor = float([t0], [1]);
          const flowOut = await run('flow', {
            x_t: xtTensor,
            t: tTensor,
            score_ctx: ctxTensor,
            style_id: styleTensor,
            cfg_scale: cfgTensor,
          });
          const v = values(flowOut.v);
          for (let j = 0; j < xt.length; j++) xt[j] += v[j] * dt;
          flowOut.v.dispose();
          xtTensor.dispose();
          tTensor.dispose();
          doneWork++;
          progress(doneWork, totalWork);
        }
      } finally {
        ctxTensor.dispose();
      }

      // 3. Reconstruct & Hann-blend overlapping window margins
      const hasLeft = wIdx > 0;
      const hasRight = wIdx + 1 < windows.length;
      const overlap = WINDOW_LEN - WINDOW_STRIDE;

      for (let i = 0; i < L; i++) {
        let w = 1.0;
        if (hasLeft && i < overlap) {
          w = 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / overlap);
        } else if (hasRight && i >= L - overlap) {
          const dist = L - i - 0.5;
          w = 0.5 - 0.5 * Math.cos((Math.PI * dist) / overlap);
        }
        const gIdx = start + i;
        weightSum[gIdx] += w;
        const dstOff = gIdx * OPUSLIN_V2_TARGET_DIM;
        const srcOff = i * OPUSLIN_V2_TARGET_DIM;
        for (let c = 0; c < OPUSLIN_V2_TARGET_DIM; c++) {
          let val = muFinal[srcOff + c] + xt[srcOff + c] / RESIDUAL_SCALE_V2[c];
          if (c === 0) val = clamp(val, -1.95, 1.95);
          else if (c === 1) val = clamp(val, -1.40, 1.40);
          else if (c === 2) val = clamp(val, -5.0, 5.0);
          else if (c === 3) val = clamp(val, -2.2, 1.4);
          else {
            const priorVal = clamp(muFinal[srcOff + c], 0, 1);
            const flowVal = clamp(val, 0, 1);
            val = 0.65 * priorVal + 0.35 * flowVal;
          }
          accum[dstOff + c] += w * val;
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
    const off = i * OPUSLIN_V2_TARGET_DIM;
    for (let c = 0; c < OPUSLIN_V2_TARGET_DIM; c++) accum[off + c] *= inv;
  }

  return decodeOpuslinV2Performance(score, accum, spans, features);
}
