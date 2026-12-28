import { scoreToPerformanceTime } from '../performanceClock';
import type { ModelScore, Pedal, Performance } from './types';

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
