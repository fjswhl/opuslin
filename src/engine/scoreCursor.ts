import { atTime, type followTimeline } from './followScore';

type Point = { start: number; x: number; speed: number };
const halfHead = 0.45;

// In fast runs, an accidental or a barline can double the space between two
// attacks. Ease that isolated jump within the width of each notehead. Keep
// every attack time, the row ends and the order of even the closest notes.
function smoothRuns(points: Point[]) {
  const x = points.map(point => point.x);
  for (let i = 1; i + 1 < points.length; i++) {
    const before = points[i].start - points[i - 1].start;
    const after = points[i + 1].start - points[i].start;
    if (Math.max(before, after) > 0.15) continue;
    const left = x[i] - x[i - 1], right = x[i + 1] - x[i];
    const limit = Math.min(halfHead, left / 3, right / 3);
    const shift = (right * before - left * after) / (before + after);
    points[i].x += Math.max(-limit, Math.min(limit, shift / 2));
  }
}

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
      if (cue.right > cue.left && cue.start < end) add(cue.start, cue.x + halfHead);
    }
    const next = timeline[index + 1];
    if (next && next.bar.row === bar.row && next.pass === pass && Math.abs(next.bar.moment - bar.end) < 1e-7)
      return;
    add(end, bar.right);
    smoothRuns(points);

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

function cursorX(path: Point[], time: number) {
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

// Convert each Hermite segment to a Bézier with linear time. The line still
// crosses each note at its attack, but the compositor can run the entire row.
function keyframes(path: Point[], scale: number): Keyframe[] {
  const duration = path.at(-1)!.start - path[0].start;
  return path.map((point, i) => {
    const frame: Keyframe = {
      transform: `translateX(${point.x * scale}px)`,
      offset: (point.start - path[0].start) / duration,
    };
    const next = path[i + 1];
    if (next) {
      const handle = (next.start - point.start) / (3 * (next.x - point.x));
      frame.easing = `cubic-bezier(${1 / 3}, ${point.speed * handle}, ${2 / 3}, ${1 - next.speed * handle})`;
    }
    return frame;
  });
}

export function animateCursor(system: SVGSVGElement, line: SVGSVGElement, path: Point[]) {
  const startMs = path[0].start * 1000;
  let animation: Animation | undefined;
  let scale = 0;
  let origin: number | null = null;
  let seconds = 0;

  function align() {
    if (!scale) return;
    // A paused score (or inactive document timeline) has no pending animation.
    // A seek paints its exact position immediately, even if the browser finishes all animations.
    const tlNow = Number(document.timeline?.currentTime ?? 0);
    if (origin === null || path.length === 1 || !(tlNow > 0)) {
      animation?.cancel();
      animation = undefined;
      line.style.transform = `translateX(${cursorX(path, seconds) * scale}px)`;
      return;
    }
    animation ??= line.animate(keyframes(path, scale), {
      duration: path.at(-1)!.start * 1000 - startMs, fill: 'both',
    });
    // Compensate any skew between document.timeline.currentTime and performance.now().
    animation.startTime = origin + (tlNow - performance.now()) + startMs;
  }

  // A small, independent SVG keeps the engraved page out of the moving layer.
  // Use the staff's actual viewBox transform, including any centered margins.
  function resize() {
    const matrix = system.getCTM();
    if (!matrix || !matrix.a) return;
    const box = line.viewBox.baseVal;
    line.style.left = `${matrix.e + box.x * matrix.a}px`;
    line.style.top = `${matrix.f + box.y * matrix.d}px`;
    if (scale === matrix.a) return;
    scale = matrix.a;
    line.style.width = `${box.width * scale}px`;
    line.style.height = `${box.height * scale}px`;
    animation?.cancel();
    animation = undefined;
    align();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(system);
  resize();
  return {
    sync(time: number, playbackOrigin: number | null) {
      if (origin === playbackOrigin && (origin !== null ? (animation !== undefined || path.length === 1) : seconds === time)) return;
      origin = playbackOrigin;
      seconds = time;
      align();
    },
    dispose() {
      observer.disconnect();
      animation?.cancel();
    },
  };
}
