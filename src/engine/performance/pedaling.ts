import { scoreToPerformanceTime } from '../performanceClock';
import {
  inferHlPedalEra,
  predictHlPedalPure,
  refinePedalWithHlHybrid,
  type HlPedalInput,
  type HlPedalOutput,
} from './hlPedal';
import type { ModelScore, Pedal, Performance } from './types';

export {
  inferHlPedalEra,
  predictHlPedalPure,
  refinePedalWithHlHybrid,
  type HlPedalInput,
  type HlPedalOutput,
};

type Stroke = { start: number; end: number; changes: Pedal[] };
const damper = (time: number, value: number): Pedal => ({ time, value, number: 64 });

// Score CCs are on the notated clock. Keep depth changes within each stroke,
// including an explicit lift followed by a new depression at the same tick.
function writtenStrokes(score: ModelScore, take: Performance, end: number) {
  if (!score.pedals.length) return [];
  const clock = scoreToPerformanceTime(take.notes);
  const strokes: Stroke[] = [];
  let changes: Pedal[] = [];
  let time = 0;
  const seen = new Set<string>();
  for (const cc of score.pedals) {
    const id = cc.time + '/' + cc.value;
    if (cc.number !== 64 || seen.has(id)) continue;
    seen.add(id);
    time = Math.min(end, Math.max(time, clock(cc.time)));
    if (cc.value) {
      if (changes.at(-1)?.value !== cc.value) changes.push(damper(time, cc.value));
    } else if (changes.length) {
      const start = changes[0].time;
      if (time > start) strokes.push({ start, end: time, changes: [...changes, damper(time, 0)] });
      changes = [];
    }
  }
  // A dangling pedal-on alone provides no reliable release time.
  return strokes;
}

// Honor composer-written damper pedal marks on the performed clock while keeping
// OpuslinRubato's own learned concert pedals in unmarked `simile` sections (> 3 s).
const WRITTEN_PEDAL_SIMILE_GAP_SEC = 3;

export function applyWrittenPedals(score: ModelScore, take: Performance): Pedal[] {
  const end = take.notes.reduce((t, n) => Math.max(t, n.s + n.d), 0);
  const written = writtenStrokes(score, take, end);
  if (!written.length) return take.pedals;
  const result = take.pedals.filter((cc) => cc.number !== 64);
  for (const stroke of written) for (const cc of stroke.changes) result.push(cc);
  const gaps: [number, number][] = [];
  let from = 0;
  for (const stroke of written) {
    if (stroke.start - from > WRITTEN_PEDAL_SIMILE_GAP_SEC) gaps.push([from, stroke.start]);
    from = stroke.end;
  }
  if (end - from > WRITTEN_PEDAL_SIMILE_GAP_SEC) gaps.push([from, end]);
  if (gaps.length) {
    const strokes: Stroke[] = [];
    let active: Pedal[] = [];
    for (const cc of take.pedals) {
      if (cc.number !== 64) continue;
      if (cc.value > 0) {
        active.push(cc);
      } else if (active.length) {
        strokes.push({ start: active[0].time, end: cc.time, changes: [...active, cc] });
        active = [];
      }
    }
    let i = 0;
    for (const stroke of strokes) {
      while (i < gaps.length && gaps[i][1] <= stroke.start) i++;
      if (i >= gaps.length) break;
      const [left, right] = gaps[i];
      if (stroke.start >= left && stroke.end <= right) result.push(...stroke.changes);
    }
  }
  return result.sort((a, b) => a.time - b.time);
}

const clampPedal = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/**
 * Standalone Mode A Pure-HL sustain (CC64) + Una Corda (CC67) synthesizer for
 * non-ORV12 / CPU-only playback. Respects explicit written damper (`CC64`) marks via
 * `applyWrittenPedals` and explicit written `una corda` / `tre corde` (`CC67`) marks.
 */
export function synthesizePureHlPedals(
  score: ModelScore,
  take: Performance,
  hlInput: HlPedalInput,
): { pedals: Pedal[]; prediction: HlPedalOutput } {
  const prediction = predictHlPedalPure(hlInput);
  const gCount = prediction.groupDepth.length;
  const spans = hlInput.spans;
  const gStarts = hlInput.groupNoteStart;
  const gLens = hlInput.groupNoteLen;
  const notes = take.notes;

  const pedals: Pedal[] = [];
  let curPedal = 0;
  let lastRefreshT = -10;
  let lastEmitT = -1;
  const emitPedal = (time: number, value: number) => {
    const t = Math.max(lastEmitT + 0.002, Math.max(0, time));
    const v = clampPedal(Math.round(value), 0, 127);
    if (curPedal === v && pedals.length > 0) return;
    pedals.push({ time: t, value: v, number: 64 });
    curPedal = v;
    lastEmitT = t;
  };
  let curUc = 0;
  let lastUcT = -1;
  const emitUnaCorda = (time: number, value: number) => {
    const t = Math.max(lastUcT + 0.01, Math.max(0, time));
    const v = clampPedal(Math.round(value), 0, 127);
    if (Math.abs(v - curUc) < 18 && !(v === 0 && curUc > 0)) return;
    pedals.push({ time: t, value: v, number: 67 });
    curUc = v;
    lastUcT = t;
  };

  const era = hlInput.era ?? inferHlPedalEra(hlInput.features176);
  const isDryEra = era === 0 || era === 1;
  const scoreCc67 = (score.pedals ?? [])
    .filter((p) => p.number === 67)
    .sort((a, b) => a.time - b.time);
  let scoreCc67Idx = 0;
  let scoreUcState: 'none' | 'una_corda' | 'tre_corde' = 'none';

  for (let g = 0; g < gCount; g++) {
    const s = spans ? spans[g][0] : (gStarts?.[g] ?? 0);
    const e = spans ? spans[g][1] : s + (gLens?.[g] ?? 0);
    if (s >= notes.length || e <= s) continue;
    let earliestStrike = notes[s].s;
    let maxVel = notes[s].v;
    for (let i = s + 1; i < Math.min(e, notes.length); i++) {
      if (notes[i].s < earliestStrike) earliestStrike = notes[i].s;
      if (notes[i].v > maxVel) maxVel = notes[i].v;
    }
    const nextStart =
      g + 1 < gCount
        ? (notes[Math.min(notes.length - 1, spans ? spans[g + 1][0] : (gStarts?.[g + 1] ?? s))]
            ?.s ?? earliestStrike + 1)
        : earliestStrike + 1;
    const nextGap = Math.max(0.03, nextStart - earliestStrike);

    if (scoreCc67.length > 0 && s < score.notes.length) {
      const scoreT = score.notes[s].s + 0.03;
      while (scoreCc67Idx < scoreCc67.length && scoreCc67[scoreCc67Idx].time <= scoreT) {
        scoreUcState = scoreCc67[scoreCc67Idx].value >= 64 ? 'una_corda' : 'tre_corde';
        scoreCc67Idx++;
      }
    }
    const ucBase = prediction.groupPureUnaCorda[g];
    const ucPred =
      scoreUcState === 'una_corda'
        ? maxVel < 86
          ? Math.max(ucBase, 0.62)
          : ucBase
        : scoreUcState === 'tre_corde'
          ? 0
          : ucBase;
    if (maxVel >= 84 || ucPred < 0.28) {
      if (curUc > 0) emitUnaCorda(earliestStrike - 0.012, 0);
    } else if (ucPred >= 0.46) {
      emitUnaCorda(earliestStrike - 0.01, clampPedal(Math.round(ucPred * 127), 58, 127));
    }

    const depth = prediction.groupDepth[g];
    const lift = prediction.groupLift[g];
    const trough = prediction.groupTrough[g];
    const catchDelay = clampPedal(
      prediction.groupCatch[g] * 0.1,
      0.016,
      Math.min(0.095, nextGap * 0.58),
    );
    const minPedalDepth = 0.18;
    const targetCC =
      depth >= minPedalDepth
        ? Math.round(24 + ((depth - minPedalDepth) / (1.0 - minPedalDepth)) * (127 - 24))
        : 0;
    const heldTooLong = curPedal > 0 && earliestStrike - lastRefreshT >= 3.8;

    if (targetCC === 0) {
      if (curPedal > 0) emitPedal(earliestStrike - 0.006, 0);
    } else if (curPedal === 0) {
      emitPedal(earliestStrike + Math.min(0.028, catchDelay * 0.6), targetCC);
      lastRefreshT = earliestStrike;
    } else if (lift >= 0.44 || heldTooLong) {
      const liftT = earliestStrike + 0.005;
      if (!isDryEra && !heldTooLong && trough >= 0.18 && targetCC >= 82) {
        const troughCC = clampPedal(Math.round(24 + trough * 68), 30, Math.min(72, targetCC - 22));
        emitPedal(liftT, troughCC);
        emitPedal(Math.max(liftT + 0.018, earliestStrike + catchDelay), targetCC);
      } else {
        emitPedal(liftT, 0);
        emitPedal(Math.max(liftT + 0.014, earliestStrike + catchDelay), targetCC);
      }
      lastRefreshT = earliestStrike;
    } else if (Math.abs(targetCC - curPedal) >= 4) {
      emitPedal(earliestStrike + 0.02, targetCC);
    }
  }

  const pieceEnd = notes.reduce((m, nt) => Math.max(m, nt.s + nt.d), 0);
  if (curPedal > 0) emitPedal(pieceEnd + 0.08, 0);
  if (curUc > 0) emitUnaCorda(pieceEnd + 0.08, 0);
  pedals.sort((a, b) => a.time - b.time);

  const merged = applyWrittenPedals(score, { ...take, pedals });
  return { pedals: merged, prediction };
}
