import { atTime, type followTimeline } from './followScore';

type Point = { start: number; x: number; speed: number };

// Share a continuous path across consecutive measures. A row change, repeat
// or skipped ending starts a new path in its own printed coordinates.
export function cursorPaths(timeline: ReturnType<typeof followTimeline>) {
  const paths: Point[][] = [];
  let points: Point[] = [];
  function add(start: number, x: number) {
    const last = points.at(-1);
    if (last && (start < last.start || x <= last.x)) return;
    // Spread chords and displaced attacks can share a timestamp.
    if (last && start === last.start) last.x = x;
    else points.push({ start, x, speed: 0 });
  }

  timeline.forEach(({ bar, start, end, cues, pass }, index) => {
    paths.push(points);
    // A leading or whole-bar rest may have no engraved noteheads.
    if (!cues.length || cues[0].moment > bar.moment) add(start, bar.left);
    for (const cue of cues) {
      if (cue.right > cue.left && cue.start < end) add(cue.start, cue.x + 0.45);
    }
    const next = timeline[index + 1];
    if (next && next.bar.row === bar.row && next.pass === pass && Math.abs(next.bar.moment - bar.end) < 1e-7)
      return;
    add(end, bar.right);

    // Harmonic mean of neighboring slopes keeps the cubic monotone and
    // preserves velocity at noteheads even where spacing or tempo changes.
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const speed = (b.x - a.x) / (b.start - a.start);
      a.speed = i === 1 ? speed : 2 * a.speed * speed / (a.speed + speed);
      b.speed = speed;
    }
    points = [];
  });
  return paths;
}

export function cursorX(path: Point[], time: number) {
  const index = atTime(path, time);
  if (index < 0) return path[0].x;
  const a = path[index], b = path[index + 1];
  if (!b) return a.x;
  const duration = b.start - a.start;
  const t = (time - a.start) / duration;
  // Cubic Hermite interpolation passes through each attack at its exact time.
  return a.x + (b.x - a.x) * t * t * (3 - 2 * t)
    + duration * t * (1 - t) * ((1 - t) * a.speed - t * b.speed);
}
