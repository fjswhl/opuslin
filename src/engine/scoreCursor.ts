import { atTime, type followTimeline } from './followScore';

type Point = { start: number; x: number; speed: number; anchor?: boolean };
const halfHead = 0.45;
const MIN_SEGMENT_SEC = 0.002;

// Shared skew between document.timeline.currentTime and rAF frameTime (both
// sampled at vsync start), avoiding main-thread frame-stall bias on row switches.
// WebKit/iOS Safari (especially 120Hz ProMotion) quantizes rAF vs timeline clocks
// by 4–16 ms, so snap near-zero jitter (< 25 ms) straight to 0 to keep WAAPI
// permanently off the main thread on the GPU compositor!
const SKEW_DEADBAND_MS = 25;
let measuredTimelineSkewMs: number | null = null;

function resolveTimelineSkew(tlNow: number, frameTime?: number): number {
  if (frameTime !== undefined && Number.isFinite(frameTime) && frameTime > 0) {
    const raw = tlNow - frameTime;
    const sample = Math.abs(raw) < SKEW_DEADBAND_MS ? 0 : raw;
    if (
      measuredTimelineSkewMs === null ||
      Math.abs(sample - measuredTimelineSkewMs) >= SKEW_DEADBAND_MS
    ) {
      measuredTimelineSkewMs = sample;
    }
    return measuredTimelineSkewMs;
  }
  if (measuredTimelineSkewMs !== null) return measuredTimelineSkewMs;
  const raw = tlNow - performance.now();
  return Math.abs(raw) > 40 ? raw : 0;
}

// In fast runs, an accidental or a barline can double the space between two
// attacks. Ease that isolated jump within the width of each notehead while
// keeping every beat boundary, barline, attack time and row end locked.
function smoothRuns(points: Point[]) {
  const x = points.map((point) => point.x);
  for (let i = 1; i + 1 < points.length; i++) {
    if (points[i].anchor) continue;
    const before = points[i].start - points[i - 1].start;
    const after = points[i + 1].start - points[i].start;
    if (Math.max(before, after) > 0.15) continue;
    const left = x[i] - x[i - 1],
      right = x[i + 1] - x[i];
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
  function add(start: number, x: number, anchor = false) {
    const last = points.at(-1);
    if (last && (start < last.start || x <= last.x)) {
      if (anchor && start >= last.start && start - last.start < MIN_SEGMENT_SEC) {
        last.anchor = true;
      }
      return;
    }
    // Spread chords and displaced attacks can share (or nearly share) a timestamp.
    if (last && start - last.start < MIN_SEGMENT_SEC) {
      if (anchor || !last.anchor) {
        last.x = x;
        if (anchor) {
          last.start = start;
          last.anchor = true;
        }
      }
    } else {
      points.push({ start, x, speed: 0, anchor });
    }
  }

  timeline.forEach(({ bar, start, end, cues, pass }, index) => {
    paths.push(points);
    // A leading or whole-bar rest may have no engraved noteheads.
    if (!cues.length || cues[0].moment > bar.moment) add(start, bar.left, true);
    for (const cue of cues) {
      if (cue.right > cue.left && cue.start < end) add(cue.start, cue.x + halfHead, cue.beat);
    }
    const next = timeline[index + 1];
    if (
      next &&
      next.bar.row === bar.row &&
      next.pass === pass &&
      Math.abs(next.bar.moment - bar.end) < 1e-7
    )
      return;
    add(end, bar.right, true);
    smoothRuns(points);

    // Harmonic mean of neighboring slopes keeps the cubic monotone and
    // preserves velocity at noteheads even where spacing or tempo changes.
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const dt = Math.max(MIN_SEGMENT_SEC, b.start - a.start);
      const speed = (b.x - a.x) / dt;
      a.speed = i === 1 ? speed : (2 * a.speed * speed) / (a.speed + speed);
      b.speed = speed;
    }
    points = [];
  });
  return paths;
}

function cursorX(path: Point[], time: number) {
  const index = atTime(path, time);
  if (index < 0) return path[0].x;
  const a = path[index],
    b = path[index + 1];
  if (!b) return a.x;
  const duration = b.start - a.start;
  if (!(duration > 0)) return b.x;
  const t = (time - a.start) / duration;
  // Cubic Hermite interpolation passes through each attack at its exact time.
  return (
    a.x +
    (b.x - a.x) * t * t * (3 - 2 * t) +
    duration * t * (1 - t) * ((1 - t) * a.speed - t * b.speed)
  );
}

// Convert each Hermite segment to a Bézier with linear time. The line still
// crosses each note at its attack, but the compositor can run the entire row.
function keyframes(path: Point[], scale: number): Keyframe[] {
  const duration = Math.max(MIN_SEGMENT_SEC, path.at(-1)!.start - path[0].start);
  return path.map((point, i) => {
    const frame: Keyframe = {
      transform: `translate3d(${point.x * scale}px, 0, 0)`,
      offset: Math.max(0, Math.min(1, (point.start - path[0].start) / duration)),
    };
    const next = path[i + 1];
    if (next && next.x > point.x && next.start > point.start) {
      const handle = (next.start - point.start) / (3 * (next.x - point.x));
      const y1 = Math.max(0, Math.min(1, point.speed * handle));
      const y2 = Math.max(0, Math.min(1, 1 - next.speed * handle));
      frame.easing = `cubic-bezier(${1 / 3}, ${y1}, ${2 / 3}, ${y2})`;
    }
    return frame;
  });
}

function cursorViewBox(line: HTMLElement | SVGSVGElement) {
  if ('viewBox' in line && line.viewBox?.baseVal) return line.viewBox.baseVal;
  const svg = line.querySelector?.('svg');
  return svg?.viewBox?.baseVal ?? null;
}

export function animateCursor(
  system: SVGSVGElement,
  line: HTMLElement | SVGSVGElement,
  path: Point[],
  onResize?: (matrix: DOMMatrix) => void,
) {
  const startMs = path[0].start * 1000;
  const durationMs = path.at(-1)!.start * 1000 - startMs;
  let animation: Animation | undefined;
  let scale = 0;
  let origin: number | null = null;
  let seconds = 0;
  let rate = 1;

  function align(frameTime?: number, forceOriginChange = false) {
    if (!scale) return;
    // A paused score (or inactive document timeline) has no pending animation.
    // A seek paints its exact position immediately, even if the browser finishes all animations.
    const tlNow = Number(document.timeline?.currentTime ?? 0);
    if (origin === null || path.length === 1 || !(durationMs > 0) || !(tlNow > 0) || !(rate > 0)) {
      animation?.cancel();
      animation = undefined;
      line.style.transform = `translate3d(${cursorX(path, seconds) * scale}px, 0, 0)`;
      return;
    }
    const created = !animation;
    animation ??= line.animate(keyframes(path, scale), {
      duration: durationMs,
      fill: 'both',
    });
    if (animation.playbackRate !== rate) {
      animation.playbackRate = rate;
    }
    const targetStart = origin + resolveTimelineSkew(tlNow, frameTime) + startMs / rate;
    const currentStart = typeof animation.startTime === 'number' ? animation.startTime : NaN;
    // Never poke `animation.startTime` for tiny timer jitter once running; writing
    // `startTime` in WebKit (iPhone/iPad Safari) forces a main-thread compositor resync!
    const threshold = created || forceOriginChange ? 2 : SKEW_DEADBAND_MS;
    if (!Number.isFinite(currentStart) || Math.abs(targetStart - currentStart) > threshold) {
      animation.startTime = targetStart;
    }
  }

  // An HTML wrapper around a tiny playhead SVG lets Chromium Blink composite WAAPI
  // transforms 100% on the GPU (Blink refuses to accelerate WAAPI transforms on <svg>
  // targets directly with compositeFailed=1024), while keeping WebKit Safari smooth too.
  function resize() {
    const matrix = system.getCTM();
    if (!matrix || !matrix.a) return;
    onResize?.(matrix);
    const box = cursorViewBox(line);
    if (!box) return;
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
    sync(time: number, playbackOrigin: number | null, frameTime?: number, playbackRate = 1) {
      const nextRate = Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1;
      if (origin === playbackOrigin && rate === nextRate) {
        if (origin !== null) {
          if (animation !== undefined) {
            // Only re-anchor if document.timeline genuinely jumped (e.g. tab resume > 25 ms).
            if (frameTime !== undefined) {
              const tlNow = Number(document.timeline?.currentTime ?? 0);
              const prevSkew = measuredTimelineSkewMs ?? 0;
              if (
                tlNow > 0 &&
                Math.abs(resolveTimelineSkew(tlNow, frameTime) - prevSkew) >= SKEW_DEADBAND_MS
              ) {
                align(frameTime, false);
              }
            }
            return;
          }
          if (path.length === 1) return;
        } else if (seconds === time) {
          return;
        }
      }
      origin = playbackOrigin;
      seconds = time;
      rate = nextRate;
      align(frameTime, true);
    },
    dispose() {
      observer.disconnect();
      animation?.cancel();
    },
  };
}
