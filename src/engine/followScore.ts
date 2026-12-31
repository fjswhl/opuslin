import { repeatOrder } from './repeats';
import { scoreToPerformanceTime } from './performanceClock';
import { measureTicksByMidi } from './scoreStructure';
import { rowXml, svgXml } from './scoreSvg';
import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from './arpeggio';

interface Measure {
  moment: number; // LilyPond time in whole notes
  end: number;
  number: number;
  left: number;
  right: number;
  row: number;
  anchors?: { moment: number; x: number; rest?: boolean }[];
}

interface System {
  page: number;
  moment: number;
  end: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  // Full-page harmony labels share space with the header and adjacent systems.
  pageLabelTop?: number;
}

export interface FollowScore {
  rows: System[];
  measures: Measure[];
  repeats: string;
  measureOrder?: number[];
  pages: { box: number[] }[];
}

function translation(element: Element) {
  const match = /translate\(([-+.\deE]+)[,\s]+([-+.\deE]+)\)/.exec(
    element.getAttribute('transform') ?? '',
  );
  return match && [Number(match[1]), Number(match[2])];
}

export const rowDrawings = new WeakMap<System, string>();
const engravedScores = new WeakMap<string[], FollowScore>();
const rowMeta = new WeakMap<System, { score: FollowScore; sources: string[]; done: Set<number> }>();

export function ensureRowDrawing(row: System, pageSource?: string): string | undefined {
  const existing = rowDrawings.get(row);
  if (existing !== undefined) return existing;
  const meta = rowMeta.get(row);
  if (!meta || meta.done.has(row.page)) return undefined;
  meta.done.add(row.page);
  const source = pageSource ?? meta.sources[row.page];
  if (!source?.includes('data-row-ink')) return undefined;
  const rows = meta.score.rows.filter((r) => r.page === row.page);
  if (source.includes('data-system=')) {
    const parsed = readFollowScore([source]);
    for (const r of rows) {
      const m = parsed.rows.find((p) => p.moment === r.moment);
      const d = m && rowDrawings.get(m);
      if (d) rowDrawings.set(r, d);
    }
  } else {
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
    const groups = svg.querySelectorAll('[data-row-ink]');
    if (groups.length === rows.length) {
      groups.forEach((group, i) => {
        const wrapper = group.parentElement!.cloneNode(false) as Element;
        wrapper.append(group);
        rowDrawings.set(rows[i], rowXml(wrapper, svg.documentElement));
      });
    }
  }
  return rowDrawings.get(row);
}

export function registerFollowScore(sources: string[], score: FollowScore): void {
  engravedScores.set(sources, score);
  const meta = { score, sources, done: new Set<number>() };
  for (const row of score.rows) rowMeta.set(row, meta);
}

export function readFollowScore(sources: string[]): FollowScore {
  const cached = engravedScores.get(sources);
  if (cached) return cached;
  const rows: System[] = [];
  const measures: Measure[] = [];
  let repeats = '';
  let number = 1;
  const pages = sources.map((source, page) => {
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
    const box = (svg.documentElement.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
    const systems = new Map<number, System>();
    const staffCenters = new Map<number, number[]>();
    for (const staff of svg.querySelectorAll('[data-system]')) {
      repeats ||= staff.getAttribute('data-repeats') ?? '';
      const moment = Number(staff.getAttribute('data-system'));
      const lines = [...staff.querySelectorAll('line')];
      if (!lines.length) continue;
      const first = lines[0];
      const start = translation(first.parentElement!);
      const last = translation(lines[lines.length - 1].parentElement!);
      if (!start || !last) continue;
      const center = (start[1] + last[1]) / 2;
      const centers = staffCenters.get(moment) ?? [];
      centers.push(center);
      staffCenters.set(moment, centers);
      if (systems.has(moment)) continue;
      systems.set(moment, {
        page,
        moment,
        end: Number(staff.getAttribute('data-end')),
        left: start[0],
        right: start[0] + Number(first.getAttribute('x2')),
        top: center + Number(staff.getAttribute('data-top')),
        bottom: center + Number(staff.getAttribute('data-bottom')),
      });
    }
    const boundaries = new Map<number, Map<number, { x: number; number: number }>>();
    for (const bar of svg.querySelectorAll('[data-line][data-moment]')) {
      const row = Number(bar.getAttribute('data-line'));
      const moment = Number(bar.getAttribute('data-moment'));
      const mark = bar.querySelector('[transform]');
      const position = mark && translation(mark);
      if (!position) continue;
      if (!boundaries.has(row)) boundaries.set(row, new Map());
      boundaries.get(row)!.set(moment, {
        x: position[0],
        number: Number(bar.getAttribute('data-number')),
      });
    }
    const onsets = new Map<number, number>();
    const inferred = new Map<number, { row: System; number: number; x: number }>();
    // A single onset may contain a whole chord on both staves. Include every
    // head in the ink bounds, but use only one X anchor for playback.
    const groups = new Map<Element, System>();
    for (const group of svg.querySelectorAll('[data-row-ink]')) {
      const staff = group.querySelector('[data-system]');
      const system = staff && systems.get(Number(staff.getAttribute('data-system')));
      if (system) groups.set(group, system);
    }
    for (const head of svg.querySelectorAll('[data-onset]')) {
      const onset = Number(head.getAttribute('data-onset'));
      const mark = head.querySelector('[transform]');
      const pos = mark && translation(mark);
      if (!pos) continue;
      if (!onsets.has(onset)) onsets.set(onset, pos[0]);
      const group = head.closest('[data-row-ink]');
      const row = group && groups.get(group);
      if (!row) continue;
      const timing = head.getAttribute('data-measure');
      if (timing) {
        const [number, start] = timing.split(':').map(Number);
        const prev = inferred.get(start);
        if (
          Number.isInteger(number) &&
          number > 0 &&
          start >= row.moment &&
          start <= onset &&
          start < row.end &&
          (!prev || pos[0] < prev.x)
        ) {
          inferred.set(start, { row, number, x: pos[0] });
        }
      }
      row.top = Math.min(row.top, pos[1] - 1);
      row.bottom = Math.max(row.bottom, pos[1] + 1);
      const centers = staffCenters.get(row.moment)!;
      if (centers.length > 1 && pos[1] > (Math.min(...centers) + Math.max(...centers)) / 2)
        head.setAttribute('data-bass', '');
    }
    // Restore only missing boundaries. Keep printed lines in their precise
    // positions and do not draw lines the edition deliberately suppressed.
    for (const [moment, { row, number, x }] of inferred) {
      if (!boundaries.has(row.moment)) boundaries.set(row.moment, new Map());
      const bars = boundaries.get(row.moment)!;
      if (!bars.has(moment))
        bars.set(moment, {
          number,
          x: moment === row.moment ? row.left : Math.max(row.left, x - 1),
        });
    }
    for (const [group, row] of groups) {
      // Browser font ascenders and descenders (octaves, dynamics, bar numbers)
      // can extend beyond LilyPond's stencil by a staff space. This margin is
      // safe only for isolated rows. Keep full-page harmony in its original gap.
      row.pageLabelTop = row.top;
      row.top -= 1;
      row.bottom += 1;
      rowDrawings.set(row, svgXml(group));
    }
    const pageStart = measures.length;
    for (const system of [...systems.values()].sort((a, b) => a.moment - b.moment)) {
      const row = rows.length;
      rows.push(system);
      let left = system.left;
      let moment = system.moment;
      const bars = boundaries.get(moment) ?? [];
      for (const [end, mark] of [...bars].sort(([a], [b]) => a - b)) {
        if (end > moment && mark.x > left) {
          measures.push({ row, left, right: mark.x, moment, end, number });
          moment = end;
          left = mark.x;
        }
        number = mark.number;
      }
      if (system.end > moment && system.right > left)
        measures.push({ row, left, right: system.right, moment, end: system.end, number });
    }
    const points = [...onsets].sort(([a], [b]) => a - b);
    let i = 0;
    for (const bar of measures.slice(pageStart)) {
      bar.anchors = [];
      while (i < points.length && points[i][0] < bar.end) {
        const [moment, x] = points[i++];
        if (moment >= bar.moment) bar.anchors.push({ moment, x });
      }
    }
    return { box };
  });
  const score = { rows, measures, pages, repeats };
  registerFollowScore(sources, score);
  return score;
}

// LilyPond emits repeat and alternative events even when the MIDI score has
// been unfolded separately from the printed score (e.g. Mozart K.331).
export function performanceOrder({ measures, repeats, measureOrder }: FollowScore, midi: Midi) {
  if (
    Array.isArray(measureOrder) &&
    measureOrder.length <= Math.max(100_000, measures.length * 16) &&
    measureOrder.length > measures.length &&
    measureOrder.every((i) => Number.isInteger(i) && measures[i])
  )
    return measureOrder.map((i) => measures[i]);
  const writtenEnd = measures.at(-1)?.end ?? 0;
  if (!repeats) return measures;
  const endTick = midi.tracks.reduce(
    (end, track) => Math.max(end, track.endOfTrackTicks ?? 0),
    midi.durationTicks,
  );
  if (endTick <= writtenEnd * midi.header.ppq * 4 + 1) return measures;
  return repeatOrder(measures, repeats);
}

export function atTime(events: { start: number }[], time: number) {
  let left = 0,
    right = events.length;
  while (left < right) {
    const middle = (left + right) >>> 1;
    if (events[middle].start <= time) left = middle + 1;
    else right = middle;
  }
  return left - 1;
}

// A printed bar can occur several times in a performance. Prefer the current
// pass in either direction, then the next occurrence, then the last ending.
export function barOccurrence(timeline: { pass: number }[], occurrences: number[], pivot: number) {
  return (
    occurrences.find((n) => timeline[n].pass === timeline[pivot].pass) ??
    occurrences.find((n) => n >= pivot) ??
    occurrences[occurrences.length - 1]
  );
}

function nearestTick<T>(map: Map<number, T>, tick: number): T | undefined {
  return (
    map.get(tick) ??
    map.get(tick - 1) ??
    map.get(tick + 1) ??
    map.get(tick - 2) ??
    map.get(tick + 2)
  );
}

export function followTimeline(
  score: FollowScore,
  midi: Midi,
  notes: (Pick<SimpleNote, 'scoreTime' | 's'> & Partial<Pick<SimpleNote, 'd'>>)[],
  duration: number,
  withNotes = true,
) {
  const playbackTime = scoreToPerformanceTime(notes);
  const ticksPerWhole = midi.header.ppq * 4;
  const noteEnds = new Map<number, number>();
  const performed = new Map<number, { first: number; last: number }>();
  if (withNotes) {
    let prevScoreTime = Number.NaN;
    let prevTick = 0;
    for (const n of notes) {
      if (n.scoreTime === undefined || n.d === undefined) continue;
      let tick: number;
      if (n.scoreTime === prevScoreTime) {
        tick = prevTick;
      } else {
        prevScoreTime = n.scoreTime;
        prevTick = midi.header.secondsToTicks(prevScoreTime);
        tick = prevTick;
      }
      const sameAttack = performed.get(tick);
      if (sameAttack) {
        if (n.s < sameAttack.first) sameAttack.first = n.s;
        const endT = n.s + n.d;
        if (endT > sameAttack.last) sameAttack.last = endT;
      } else {
        performed.set(tick, { first: n.s, last: n.s + n.d });
      }
    }
    for (const track of midi.tracks)
      for (const note of track.notes) {
        const endTick = note.ticks + note.durationTicks;
        const prevEnd = noteEnds.get(note.ticks);
        if (prevEnd === undefined || endTick > prevEnd) noteEnds.set(note.ticks, endTick);
      }
  }
  const order = performanceOrder(score, midi);
  const exactSpans = measureTicksByMidi.get(midi);
  const useExactSpans = Boolean(exactSpans && exactSpans.length === order.length);
  const signatures = midi.header.timeSignatures;
  let sigIdx = 0;
  let ticks = 0;
  let previous = 0;
  const timeAt = (tick: number) => playbackTime(midi.header.ticksToSeconds(Math.round(tick)));
  let pass = 0;
  const bars = order.map((bar, i) => {
    if (i > 0 && bar.moment <= order[i - 1].moment) pass++;
    const barStartTick = useExactSpans ? exactSpans![i].startTick : ticks;
    const barMomentSpan = Math.max(1e-7, bar.end - bar.moment);
    const barEndTick = useExactSpans
      ? exactSpans![i].endTick
      : ticks + barMomentSpan * ticksPerWhole;
    const barTickSpan = Math.max(0, barEndTick - barStartTick);

    while (sigIdx + 1 < signatures.length && signatures[sigIdx + 1].ticks <= barStartTick + 1)
      sigIdx++;
    const [tsNum, tsDen] = signatures[sigIdx]?.timeSignature ?? [4, 4];
    const den = tsDen || 4;
    const num = tsNum || 4;
    const beatWhole = den === 8 && num >= 6 && num % 3 === 0 ? 3 / 8 : 1 / den;
    const isPickup = barMomentSpan < num / den - 1e-4;

    const scoreStart = midi.header.ticksToSeconds(Math.round(barStartTick));
    const start = Math.max(previous, playbackTime(scoreStart));
    let lastAttack = start;
    const points = withNotes ? (bar.anchors ?? []) : [];
    const cues = points.map((point, idx) => {
      const frac = Math.max(0, Math.min(1, (point.moment - bar.moment) / barMomentSpan));
      const tick = Math.round(barStartTick + frac * barTickSpan);
      const attack = nearestTick(performed, tick);
      const onset = Math.max(lastAttack, attack?.first ?? timeAt(tick));
      lastAttack = onset;
      const nextMoment = points[idx + 1]?.moment ?? bar.end;
      const nextFrac = Math.max(0, Math.min(1, (nextMoment - bar.moment) / barMomentSpan));
      const nextTick = barStartTick + nextFrac * barTickSpan;
      const release = point.rest
        ? onset
        : (attack?.last ?? timeAt(Math.min(nearestTick(noteEnds, tick) ?? nextTick, nextTick)));
      // Isolate the printed note column; chord seconds can overhang the main stem.
      const left = Math.max(
        bar.left,
        points[idx - 1] ? (point.x + points[idx - 1].x) / 2 : bar.left,
        point.x - 2,
      );
      const right = Math.min(
        bar.right,
        points[idx + 1] ? (point.x + points[idx + 1].x) / 2 : bar.right,
        point.x + 2.8,
      );
      const beatPos = (isPickup ? bar.end - point.moment : point.moment - bar.moment) / beatWhole;
      const beat = Math.abs(beatPos - Math.round(beatPos)) < 0.02;
      return {
        start: onset,
        end: Math.max(onset, release),
        left,
        right,
        x: point.x,
        moment: point.moment,
        beat,
      };
    });
    ticks = barEndTick;
    previous = start;
    const scoreEnd = midi.header.ticksToSeconds(Math.round(barEndTick));
    return { bar, scoreStart, scoreEnd, start, cues, pass, nextRowIndex: -1, end: duration };
  });
  // Preview the next system in performance order, including jumps to repeat signs and alternate endings.
  for (let i = bars.length - 1; i >= 0; i--) {
    const next = bars[i + 1];
    bars[i].end = next?.start ?? Math.max(bars[i].start, duration);
    if (next) bars[i].nextRowIndex = next.bar.row !== bars[i].bar.row ? i + 1 : next.nextRowIndex;
  }
  return bars;
}
