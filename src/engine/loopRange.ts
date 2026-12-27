import type { FollowScore } from './followScore';

export type BreathPauseSec = 0 | 1 | 2;

export interface LoopRange {
  startBar: number;
  endBar: number;
  pass: number;
  startTime: number;
  endTime: number;
  enabled: boolean;
  breathPauseSec: BreathPauseSec;
}

export interface LoopBarEntry {
  barNumber: number;
  pass: number;
  start: number;
  end: number;
}

export interface TimelineBarLike {
  bar: Pick<FollowScore['measures'][number], 'number' | 'row' | 'left' | 'right'>;
  pass: number;
  start: number;
  end: number;
}

export interface LoopPreviewSpan {
  startBar: number;
  endBar: number;
  pass: number;
}

export interface RowLoopSpan {
  left: number;
  right: number;
  isStart: boolean;
  isEnd: boolean;
  startBar: number;
  endBar: number;
}

export const BREATH_PAUSE_OPTIONS: readonly BreathPauseSec[] = [0, 1, 2];

export function nextBreathPause(current: BreathPauseSec): BreathPauseSec {
  if (current === 0) return 1;
  if (current === 1) return 2;
  return 0;
}

export function normalizeLoopBars(a: number, b: number): [number, number] {
  return a <= b ? [a, b] : [b, a];
}

export function formatLoopBarLabel(startBar: number, endBar: number): string {
  return startBar === endBar ? `${startBar}` : `${startBar}\u2013${endBar}`;
}

export function toLoopBarEntries(timeline: readonly TimelineBarLike[]): LoopBarEntry[] {
  return timeline.map((entry) => ({
    barNumber: entry.bar.number,
    pass: entry.pass,
    start: entry.start,
    end: entry.end,
  }));
}

/**
 * Resolve printed bar numbers and repeat pass index against a score/performance timeline
 * into concrete playback timestamps.
 */
export function resolveLoopRangeFromBars(
  bars: readonly LoopBarEntry[],
  rawStartBar: number,
  rawEndBar: number,
  preferredPass = 0,
  existing?: Partial<Pick<LoopRange, 'enabled' | 'breathPauseSec'>>,
): LoopRange | null {
  if (!bars.length) return null;
  const [startBar, endBar] = normalizeLoopBars(rawStartBar, rawEndBar);

  let startIdx = bars.findIndex((b) => b.barNumber === startBar && b.pass === preferredPass);
  if (startIdx < 0) startIdx = bars.findIndex((b) => b.barNumber === startBar);
  if (startIdx < 0) return null;

  const resolvedPass = bars[startIdx].pass;

  let endIdx = -1;
  for (let i = startIdx; i < bars.length; i++) {
    if (bars[i].barNumber === endBar && bars[i].pass === resolvedPass) {
      endIdx = i;
      break;
    }
  }
  if (endIdx < 0) {
    for (let i = startIdx; i < bars.length; i++) {
      if (bars[i].barNumber === endBar) {
        endIdx = i;
        break;
      }
    }
  }
  if (endIdx < 0) {
    endIdx = startIdx;
    for (let i = startIdx; i < bars.length; i++) {
      if (bars[i].pass === resolvedPass && bars[i].barNumber <= endBar) {
        endIdx = i;
      }
    }
  }

  const startEntry = bars[startIdx];
  const endEntry = bars[endIdx];
  const startTime = Math.max(0, startEntry.start);
  const endTime = Math.max(startTime, endEntry.end);
  if (endTime <= startTime + 1e-4) return null;

  return {
    startBar: startEntry.barNumber,
    endBar: endEntry.barNumber,
    pass: resolvedPass,
    startTime,
    endTime,
    enabled: existing?.enabled ?? true,
    breathPauseSec: existing?.breathPauseSec ?? 0,
  };
}

export function resolveLoopRangeFromTimeline(
  timeline: readonly TimelineBarLike[],
  rawStartBar: number,
  rawEndBar: number,
  preferredPass = 0,
  existing?: Partial<Pick<LoopRange, 'enabled' | 'breathPauseSec'>>,
): LoopRange | null {
  if (!timeline.length) return null;
  return resolveLoopRangeFromBars(
    toLoopBarEntries(timeline),
    rawStartBar,
    rawEndBar,
    preferredPass,
    existing,
  );
}

/**
 * Map an SVG X coordinate within a given system row to the nearest printed measure.
 */
export function findBarAtPoint(
  score: FollowScore,
  rowIndex: number,
  svgX: number,
): FollowScore['measures'][number] | null {
  const rowMeasures = score.measures.filter((m) => m.row === rowIndex);
  if (!rowMeasures.length) return null;
  for (const m of rowMeasures) {
    if (svgX >= m.left && svgX <= m.right) return m;
  }
  if (svgX < rowMeasures[0].left) return rowMeasures[0];
  if (svgX > rowMeasures[rowMeasures.length - 1].right) return rowMeasures[rowMeasures.length - 1];
  let nearest = rowMeasures[0];
  let bestDist = Infinity;
  for (const m of rowMeasures) {
    const center = (m.left + m.right) / 2;
    const dist = Math.abs(svgX - center);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = m;
    }
  }
  return nearest;
}

/**
 * Compute the SVG highlight span for a given row and pass from either an active loopRange
 * or an in-progress drag preview.
 */
export function computeRowLoopSpan(
  score: FollowScore,
  rowIndex: number,
  pass: number,
  loopRange: LoopRange | null,
  previewSpan?: LoopPreviewSpan | null,
): RowLoopSpan | null {
  const source = previewSpan ?? loopRange;
  if (!source) return null;
  if (source.pass !== pass) return null;
  const [startBar, endBar] = normalizeLoopBars(source.startBar, source.endBar);
  const matching = score.measures.filter(
    (m) => m.row === rowIndex && m.number >= startBar && m.number <= endBar,
  );
  if (!matching.length) return null;
  const left = matching.reduce((min, m) => Math.min(min, m.left), Infinity);
  const right = matching.reduce((max, m) => Math.max(max, m.right), -Infinity);
  if (!Number.isFinite(left) || !Number.isFinite(right) || right <= left) return null;
  return {
    left,
    right,
    isStart: matching.some((m) => m.number === startBar),
    isEnd: matching.some((m) => m.number === endBar),
    startBar,
    endBar,
  };
}
