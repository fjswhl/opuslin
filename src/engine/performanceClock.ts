import type { SimpleNote } from './arpeggio';

type Attack = Pick<SimpleNote, 'scoreTime' | 's'>;

// Use the earliest attack when a chord is rolled.
function attacks(notes: Attack[]) {
  const earliest = new Map<number, number>();
  for (const note of notes) {
    if (note.scoreTime !== undefined)
      earliest.set(note.scoreTime, Math.min(earliest.get(note.scoreTime) ?? Infinity, note.s));
  }
  return [...earliest].sort(([a], [b]) => a - b);
}

export function scoreToPerformanceTime(notes: Attack[]) {
  return interpolate(attacks(notes));
}

// Ignore crossed attacks when inverting the clock. Scrubbing and switching
// versions can query these times in either direction.
export function performanceToScoreTime(notes: Attack[]) {
  const reversed: [number, number][] = [];
  for (const [written, played] of attacks(notes)) {
    if (!reversed.length || played > reversed[reversed.length - 1][0])
      reversed.push([played, written]);
  }
  return interpolate(reversed);
}

function interpolate(anchors: [number, number][]) {
  return (seconds: number) => {
    if (!anchors.length || seconds <= 0) return seconds;
    // Score note onsets are stored to four decimals.
    seconds = Number(seconds.toFixed(4));
    let next = 0,
      high = anchors.length;
    while (next < high) {
      const mid = (next + high) >>> 1;
      if (anchors[mid][0] < seconds) next = mid + 1;
      else high = mid;
    }
    const left = anchors[next - 1] ?? [0, 0];
    const right = anchors[next];
    if (!right) return left[1] + seconds - left[0];
    if (right[0] === seconds) return right[1];
    return left[1] + ((right[1] - left[1]) * (seconds - left[0])) / (right[0] - left[0]);
  };
}
