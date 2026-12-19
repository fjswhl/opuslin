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

interface Attack {
  time: number;
  off: number;
  writtenOff: number;
  low: number;
  pitches: number[];
  beat: number;
}

// Group slightly staggered chords before comparing the two sides of a change.
// A single passing tone above an unchanged bass rarely needs its own pedal.
function attacks(score: ModelScore, take: Performance) {
  const groups: Attack[] = [];
  const clock = scoreToPerformanceTime(take.notes);
  for (const [i, note] of take.notes.entries()) {
    const written = score.notes[i];
    const writtenOff = clock(written.s + written.d);
    const last = groups.at(-1);
    if (last && note.s - last.time < .045) {
      last.off = Math.max(last.off, note.s + note.d);
      last.writtenOff = Math.max(last.writtenOff, writtenOff);
      last.low = Math.min(last.low, note.p);
      last.pitches.push(note.p % 12);
    } else {
      const compound = written.denominator === 8 && written.numerator % 3 === 0 && written.numerator >= 6;
      const beat = (compound ? 1.5 : 1) * 60 / written.bpm;
      groups.push({ time: note.s, off: note.s + note.d, writtenOff, low: note.p,
        pitches: [note.p % 12], beat: Math.min(1.15, Math.max(.42, beat)) });
    }
  }
  return groups;
}

function needsChange(groups: Attack[], i: number, held: number) {
  const { time, low, beat, pitches } = groups[i];
  if (held < Math.max(.32, beat * .48)) return false;
  if (held >= Math.min(3.45, beat * 4.4)) return true;
  const before = new Set<number>(), after = new Set<number>();
  let oldBass = Infinity, newBass = Infinity;
  for (let j = i - 1; j >= 0 && time - groups[j].time <= beat + .12; j--) {
    oldBass = Math.min(oldBass, groups[j].low);
    for (const p of groups[j].pitches) before.add(p);
  }
  for (let j = i; j < groups.length && groups[j].time - time < beat; j++) {
    newBass = Math.min(newBass, groups[j].low);
    for (const p of groups[j].pitches) after.add(p);
  }
  if (low <= 53 && low === newBass && low !== oldBass) return true;
  if (before.size < 2 || after.size < 2 || (pitches.length === 1 && low > 60)) return false;
  let common = 0;
  for (const p of before) if (after.has(p)) common++;
  return common * 2 < Math.max(before.size, after.size);
}

function inferredStrokes(score: ModelScore, take: Performance, end: number) {
  const predictions = take.pedals.filter(c => c.number === 64);
  const groups = attacks(score, take);
  const strokes: Stroke[] = [];
  let first = 0, off = 0, writtenOff = 0, next = 0;
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i], following = groups[i + 1];
    off = Math.max(off, group.off);
    // Fingers often release early to move to the next chord. An actual
    // breath needs space in both the performance and the written voices.
    writtenOff = Math.max(writtenOff, group.writtenOff);
    const start = groups[first].time;
    const rest = !following || following.time - Math.max(off, writtenOff) > .22;
    if (!rest && !needsChange(groups, i + 1, following.time - start)) continue;
    const stop = Math.min(end, rest ? Math.max(off + .09, writtenOff) : following.time - .025, start + 4.5);
    const values: number[] = [];
    while (next < predictions.length && predictions[next].time < (following?.time ?? Infinity)) {
      values.push(predictions[next++].value);
    }
    // The model predicts several overlapping samples per note, even for a
    // chord. Use a robust phrase depth, keeping low-confidence passages dry.
    values.sort((a, b) => a - b);
    const median = values[values.length >> 1] ?? 0;
    if (median >= 60 && stop - start > .12) {
      const depth = Math.round(32 + (median - 60) * 1.14);
      const down = start + .03;
      strokes.push({ start: down, end: stop, changes: [damper(down, depth), damper(stop, 0)] });
    }
    first = i + 1;
  }
  return strokes;
}

export function planPedals(score: ModelScore, take: Performance): Pedal[] {
  const end = take.notes.reduce((t, n) => Math.max(t, n.s + n.d), 0);
  const written = writtenStrokes(score, take, end);
  const result = take.pedals.filter(cc => cc.number !== 64);
  for (const stroke of written) for (const cc of stroke.changes) result.push(cc);
  // Preserve deliberate short dry passages. Fill only extended unmarked
  // sections, never replacing an explicit stroke or crossing a written lift.
  const gaps: [number, number][] = [];
  let from = 0;
  for (const stroke of written) {
    if (stroke.start - from > 10) gaps.push([from, stroke.start]);
    from = stroke.end;
  }
  if (!written.length || end - from > 10) gaps.push([from, end]);
  if (gaps.length) {
    let i = 0;
    for (const stroke of inferredStrokes(score, take, end)) {
      while (i < gaps.length && gaps[i][1] <= stroke.start) i++;
      if (i >= gaps.length) break;
      const [left, right] = gaps[i];
      if (stroke.start >= left && stroke.end <= right) result.push(...stroke.changes);
    }
  }
  return result.sort((a, b) => a.time - b.time);
}

// Honor composer-written damper pedal marks on the performed clock while keeping
// OpuslinRubato's own learned concert pedals in extended unmarked sections (> 10 s).
export function applyWrittenPedals(score: ModelScore, take: Performance): Pedal[] {
  const end = take.notes.reduce((t, n) => Math.max(t, n.s + n.d), 0);
  const written = writtenStrokes(score, take, end);
  if (!written.length) return take.pedals;
  const result = take.pedals.filter((cc) => cc.number !== 64);
  for (const stroke of written) for (const cc of stroke.changes) result.push(cc);
  const gaps: [number, number][] = [];
  let from = 0;
  for (const stroke of written) {
    if (stroke.start - from > 10) gaps.push([from, stroke.start]);
    from = stroke.end;
  }
  if (end - from > 10) gaps.push([from, end]);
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
