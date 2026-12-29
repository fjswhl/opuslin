import { AlertCircle, Repeat, X } from 'lucide-react';
import { Alert, AlertActions, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { LoadingStatus } from './ui/loading-status';
import { useScoreTimeline, ScoreNoteTargets, type Recording } from './ScoreNoteSeek';
import { HarmonyLabels, useHarmonyLayout, type Harmony } from './HarmonyAnalysis';
import { useScoreLoopSelection } from './scoreLoopSelection';
import { formatBreathPauseLabel } from './LoopTransportControl';
import {
  computeRowLoopSpan,
  formatLoopBarLabel,
  nextBreathPause,
  resolveLoopRangeFromTimeline,
  toLoopBarEntries,
} from '../engine/loopRange';
import { t } from '../i18n';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { compactScore, singleSystemScore, watchScoreHeight, watchScoreWidth } from '../engine/sheetLayout';
import { animateCursor, cursorPaths } from '../engine/scoreCursor';
import { atTime, ensureRowDrawing, followTimeline, readFollowScore, type FollowScore } from '../engine/followScore';
import { pianoPlayer } from '../engine/instances';
import { useStudioStore } from '../store/useStudioStore';
import { useRecords } from '../store/recordPlayer';
import { forgetResolvedSheet, peekResolvedSheet, rememberResolvedSheet } from './music/earlySheet';

type HarmonyProps = { harmony?: Harmony; degrees?: boolean;
  recording?: Recording;
  playing?: boolean;
  onTimeline?: (timeline:ReturnType<typeof followTimeline>)=>void;
};
type Bar = ReturnType<typeof followTimeline>[number]['bar'];
type SystemRow = FollowScore['rows'][number];
type Cue = ReturnType<typeof followTimeline>[number]['cues'][number];
type CursorPath = ReturnType<typeof cursorPaths>[number];

interface RowImage {
  original: string;
  highlighted: string;
  box: number[];
  fallback: boolean;
}

const ROW_IMAGE_CACHE_MAX = 24;
const rowImageCache = new Map<string, RowImage>();
const rowIdMap = new WeakMap<SystemRow, number>();
let nextRowCacheId = 1;

function predecode(url: string) {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  void img.decode?.().catch(() => {});
}

function getRowImage(row: SystemRow, page: string, pageBox: number[], book: boolean, forceFallback = false): RowImage {
  let id = rowIdMap.get(row);
  if (!id) rowIdMap.set(row, (id = nextRowCacheId++));
  const key = `${id}:${book ? 1 : 0}:${forceFallback ? 1 : 0}`;
  const hit = rowImageCache.get(key);
  if (hit) {
    rowImageCache.delete(key);
    rowImageCache.set(key, hit);
    return hit;
  }
  const treble = book ? '#bf4923' : '#874bb5';
  const bass = book ? '#a5681d' : '#176cc0';
  const printInk = book
    ? '<style>' +
      'svg{color:#251e18;fill:#251e18}' +
      '[fill="#000000"],[fill="#000"],[fill="black"],[fill="rgb(0,0,0)"]{fill:#251e18}' +
      '[stroke="#000000"],[stroke="#000"],[stroke="black"],[stroke="rgb(0,0,0)"]{stroke:#251e18}' +
      '[data-system] line,.vf-stave path{opacity:.82}' +
      '</style>'
    : '';
  const ink = '<style>path,line,rect,text,polygon,polyline,ellipse,circle,use{visibility:hidden}' +
    `[data-onset] path,.vf-notehead,.vf-notehead path{visibility:visible;fill:${treble}!important;color:${treble}!important}` +
    `[data-onset][data-bass] path,[data-bass] .vf-notehead,[data-bass] .vf-notehead path{fill:${bass}!important;color:${bass}!important}</style>`;
  const rx = row.left - 3, ry = row.top - 0.7, rw = row.right - row.left + 4, rh = row.bottom - row.top + 1.4;
  const drawing = forceFallback ? undefined : ensureRowDrawing(row, page);
  const fallback = !drawing;
  const box = drawing ? [rx, ry, rw, rh] : pageBox;
  const source = drawing
    ? `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box.join(' ')}"><style>tspan{white-space:pre}</style>${drawing}</svg>`
    : page.replace(/<\/svg>\s*$/, '<style>.osmd-title,.osmd-subtitle,.osmd-composer,.osmd-lyricist,.osmd-copyright{display:none}</style></svg>');
  const end = source.lastIndexOf('</svg>');
  const original = URL.createObjectURL(
    new Blob(printInk ? [source.slice(0, end), printInk, source.slice(end)] : [source], { type: 'image/svg+xml' }),
  );
  const highlighted = URL.createObjectURL(new Blob([source.slice(0, end), ink, source.slice(end)], { type: 'image/svg+xml' }));
  const entry: RowImage = { original, highlighted, box, fallback };
  rowImageCache.set(key, entry);
  if (rowImageCache.size > ROW_IMAGE_CACHE_MAX) {
    const k = rowImageCache.keys().next().value!;
    const old = rowImageCache.get(k)!;
    rowImageCache.delete(k);
    URL.revokeObjectURL(old.original);
    URL.revokeObjectURL(old.highlighted);
  }
  predecode(original);
  predecode(highlighted);
  return entry;
}

function sameCursorPath(a: CursorPath | undefined, b: CursorPath | undefined): boolean {
  return a === b || Boolean(a && b && a.length === b.length && a.every((p, i) =>
    Math.abs(p.start - b[i].start) <= 1e-4 && Math.abs(p.x - b[i].x) <= 1e-4 && Math.abs(p.speed - b[i].speed) <= 1e-3,
  ));
}

// A keyed system stays mounted when the preview becomes the current line.
// In FollowScorePanel, the active notehead highlight renders in a GPU-isolated
// sibling overlay so `<svg class="follow-system">` never mutates or repaints.
export const SystemImages = memo(function SystemImages({ row, page, pageBox, book, fail }: {
  row: SystemRow; page: string; pageBox: number[]; book: boolean;
  fail: () => void;
}) {
  const [forceFallback, setForceFallback] = useState(false);
  useEffect(() => { setForceFallback(false); }, [row, page]);

  const image = useMemo(
    () => getRowImage(row, page, pageBox, book, forceFallback),
    [row, page, pageBox, book, forceFallback],
  );
  const handleError = useCallback(() => {
    if (!image.fallback) setForceFallback(true);
    else fail();
  }, [image.fallback, fail]);

  const width = row.right - row.left + 4, height = row.bottom - row.top;
  const [x, y, w, h] = image.box;
  return (
    <svg x={row.left-3} y={row.top-0.7} width={width} height={height+1.4}
      viewBox={`${row.left-3} ${row.top-0.7} ${width} ${height+1.4}`} overflow="hidden">
      <image href={image.original} onError={handleError} x={x} y={y} width={w} height={h} />
    </svg>
  );
});

function ScoreWindow({ score, sources, fail, instantHandoff = false, harmony, degrees = false, onTimeline, recording, playing }: { score: FollowScore; sources: string[]; fail: () => void; instantHandoff?: boolean } & HarmonyProps) {
  const book = !!(recording || onTimeline);
  const labels = useHarmonyLayout(score, harmony);
  const isPlaying = useStudioStore(s => playing ?? s.isPlaying);
  const track = useStudioStore(s => recording ? 'final_restored' : s.activeTrack);
  const playback = useScoreTimeline(score, recording);
  const { timeline } = playback;
  const studioLoopRange = useStudioStore(s => s.loopRange);
  const studioSetLoopRange = useStudioStore(s => s.setLoopRange);
  const studioSetLoopBars = useStudioStore(s => s.setLoopBars);
  const studioToggleLoop = useStudioStore(s => s.toggleLoop);
  const studioSetLoopPause = useStudioStore(s => s.setLoopPause);
  const studioClearLoop = useStudioStore(s => s.clearLoop);
  const recordLoopRange = useRecords(s => s.loopRange);
  const recordSetLoopRange = useRecords(s => s.setLoopRange);
  const recordSetLoopBars = useRecords(s => s.setLoopBars);
  const recordToggleLoop = useRecords(s => s.toggleLoop);
  const recordSetLoopPause = useRecords(s => s.setLoopPause);
  const recordClearLoop = useRecords(s => s.clearLoop);

  const loopRange = recording ? recordLoopRange : studioLoopRange;
  const setLoopRange = recording ? recordSetLoopRange : studioSetLoopRange;
  const setLoopBars = recording ? recordSetLoopBars : studioSetLoopBars;
  const toggleLoop = recording ? recordToggleLoop : studioToggleLoop;
  const setLoopPause = recording ? recordSetLoopPause : studioSetLoopPause;
  const clearLoop = recording ? recordClearLoop : studioClearLoop;

  const systemsRef = useRef<HTMLDivElement>(null);
  const loopSelection = useScoreLoopSelection({
    score,
    timeline,
    loopRange,
    setLoopRange,
    containerRef: systemsRef,
  });

  useEffect(() => {
    if (!timeline.length) return;
    onTimeline?.(timeline);
    setLoopBars(toLoopBarEntries(timeline));
    // Recompute loop timestamps from the latest timeline when track, style, or tempo changes.
    const currentLoop = recording ? useRecords.getState().loopRange : useStudioStore.getState().loopRange;
    if (currentLoop) {
      const updated = resolveLoopRangeFromTimeline(
        timeline,
        currentLoop.startBar,
        currentLoop.endBar,
        currentLoop.pass,
        { enabled: currentLoop.enabled, breathPauseSec: currentLoop.breathPauseSec },
      );
      if (
        updated &&
        (Math.abs(updated.startTime - currentLoop.startTime) > 1e-4 ||
          Math.abs(updated.endTime - currentLoop.endTime) > 1e-4 ||
          updated.pass !== currentLoop.pass)
      ) {
        setLoopRange(updated);
      }
    }
  }, [timeline, onTimeline, recording, setLoopBars, setLoopRange]);
  // Red pencil: bars where the AI pianist noticeably slows down or presses on against the score.
  const pencil = useMemo(() => {
    const marks = new Map<string, [Bar, string][]>();
    if (track === 'score' || timeline.length < 2) return marks;
    // Compare complete downbeat intervals only. Neither the player's lead-in
    // nor the final decay is part of the tempo. Don't trim a written pickup rest.
    const opening = timeline[0], last = timeline[timeline.length - 1];
    const cue = opening.cues[0];
    const first = cue?.moment === opening.bar.moment && !opening.bar.anchors?.[0]?.rest ? 0 : 1;
    const start = first ? timeline[1].start : cue.start;
    if (last.start <= start) return marks;
    const pace = (last.scoreStart - timeline[first].scoreStart) / (last.start - start);
    for (let i = first; i < timeline.length - 1; i++) {
      const { bar, pass, scoreStart, scoreEnd, start: downbeat, end } = timeline[i];
      const duration = end - (i === first ? start : downbeat);
      if (duration <= 0 || scoreEnd <= scoreStart || !pace) continue;
      const ratio = (scoreEnd - scoreStart) / duration / pace;
      const change = Math.round((ratio - 1) * 100);
      if (Math.abs(change) < 15) continue;
      const key = `${bar.row}/${pass}`;
      if (!marks.has(key)) marks.set(key, []);
      marks.get(key)!.push([bar, change < 0 ? `rit. ${change}%` : `accel. +${change}%`]);
    }
    return marks;
  }, [timeline, track]);
  const fullWidth = useMemo(
    () => score.rows.reduce((max, row) => Math.max(max, row.right - row.left + 4), 0),
    [score],
  );
  // Pad ragged short lines (e.g. a 1–2 bar final system) to fullWidth so they
  // keep the same staff size instead of zooming in and inflating slotHeight.
  const rowFrameWidth = useCallback(
    (width: number) => (fullWidth > 0 && width < fullWidth * 0.85 ? fullWidth : width),
    [fullWidth],
  );
  // Keep the keyboard still on page turns. Share this height between the two
  // systems in proportion to their drawings so both staves have the same scale.
  const slotHeight = useMemo(() => {
    if (!book) return;
    const ratio = score.rows.reduce((max, row) => {
      const w = rowFrameWidth(row.right - row.left + 4);
      return w > 0 ? Math.max(max, (row.bottom - row.top + 1.4) / w) : max;
    }, 0);
    return `min(${ratio * 100}cqw, var(--row-limit))`;
  }, [score, book, rowFrameWidth]);
  const [barPos, setBarPos] = useState(0);
  const [highlightFallback, setHighlightFallback] = useState(false);
  const shortLandscape = useSyncExternalStore(watchScoreHeight, singleSystemScore);
  const singleRow = book && shortLandscape;
  const index = timeline[barPos] ? barPos : 0;
  const system = useRef<SVGSVGElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const highlightCanvas = useRef<HTMLCanvasElement | null>(null);
  const highlightBitmapRef = useRef<{
    url: string;
    w: number;
    h: number;
    canvas: HTMLCanvasElement;
  } | null>(null);
  const highlightLoadedImgRef = useRef<{ url: string; img: HTMLImageElement; image: RowImage } | null>(null);
  const highlightExpectedUrlRef = useRef<string>('');
  const highlightDirtySliceRef = useRef<{ x0: number; x1: number } | null>(null);
  const activeRowEl = useRef<HTMLDivElement | null>(null);
  const measureNumEl = useRef<HTMLSpanElement | null>(null);
  const lastMatrixRef = useRef<DOMMatrix | null>(null);
  const activeCueRef = useRef<{ row: number; pass: number; cue?: Cue }>({ row: -1, pass: -1 });
  const mountedRowRef = useRef<{ row: number; pass: number; rx: number; ry: number; rw: number; rh: number }>({
    row: -1, pass: -1, rx: 0, ry: 0, rw: 1, rh: 1,
  });
  const lastHighlightKey = useRef('');
  const timelineRef = useRef(timeline);
  timelineRef.current = timeline;

  const paths = useMemo(() => cursorPaths(timeline), [timeline]);
  const rawPath = paths[index];
  const stablePathRef = useRef<CursorPath | undefined>(undefined);
  if (!sameCursorPath(stablePathRef.current, rawPath)) {
    stablePathRef.current = rawPath;
  }
  const stablePath = stablePathRef.current;

  const mountedEntry = timeline[index];
  const mountedRowObj = mountedEntry ? score.rows[mountedEntry.bar.row] : undefined;
  mountedRowRef.current = mountedEntry && mountedRowObj
    ? {
        row: mountedEntry.bar.row,
        pass: mountedEntry.pass,
        rx: mountedRowObj.left - 3,
        ry: mountedRowObj.top - 0.7,
        rw: mountedRowObj.right - mountedRowObj.left + 4,
        rh: mountedRowObj.bottom - mountedRowObj.top + 1.4,
      }
    : { row: -1, pass: -1, rx: 0, ry: 0, rw: 1, rh: 1 };

  useEffect(() => {
    setHighlightFallback(false);
  }, [mountedRowObj]);

  const activeHighlightImage = useMemo(() => {
    if (!mountedRowObj) return undefined;
    return getRowImage(mountedRowObj, sources[mountedRowObj.page], score.pages[mountedRowObj.page].box, book, highlightFallback);
  }, [mountedRowObj, sources, score, book, highlightFallback]);
  highlightExpectedUrlRef.current = activeHighlightImage?.highlighted ?? '';

  const bakeHighlightBitmap = useCallback((w: number, h: number) => {
    const loaded = highlightLoadedImgRef.current;
    if (!loaded || loaded.url !== highlightExpectedUrlRef.current || w <= 0 || h <= 0 || typeof document === 'undefined') return null;
    const cur = highlightBitmapRef.current;
    if (cur && cur.url === loaded.url && cur.w === w && cur.h === h) return cur.canvas;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return null;
    const { image, img } = loaded;
    if (image.fallback) {
      const { rx, ry, rw, rh } = mountedRowRef.current;
      const [bx, by, bw, bh] = image.box;
      octx.drawImage(
        img,
        ((bx - rx) / rw) * w,
        ((by - ry) / rh) * h,
        (bw / rw) * w,
        (bh / rh) * h,
      );
    } else {
      octx.drawImage(img, 0, 0, w, h);
    }
    highlightBitmapRef.current = { url: loaded.url, w, h, canvas: off };
    return off;
  }, []);

  const paintHighlight = useCallback((force = false) => {
    const canvas = highlightCanvas.current;
    if (!canvas) return;
    const target = activeCueRef.current;
    const mounted = mountedRowRef.current;
    const matchesRow = target.row === mounted.row && target.pass === mounted.pass;
    const cue = matchesRow ? target.cue : undefined;
    const has = Boolean(cue && cue.right > cue.left);
    const key = has ? `${mounted.row}:${cue!.moment}:${cue!.left}:${cue!.right}` : '';
    if (!force && key === lastHighlightKey.current) return;
    lastHighlightKey.current = key;

    const ctx = canvas.getContext('2d');
    if (!ctx || canvas.width <= 0 || canvas.height <= 0) return;

    const prev = highlightDirtySliceRef.current;
    if (force) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    } else if (prev) {
      ctx.clearRect(prev.x0, 0, prev.x1 - prev.x0, canvas.height);
    }
    highlightDirtySliceRef.current = null;

    if (!has) return;
    const bitmap = bakeHighlightBitmap(canvas.width, canvas.height);
    if (!bitmap) return;
    const x0 = Math.max(0, Math.floor(((cue!.left - mounted.rx) / mounted.rw) * canvas.width));
    const x1 = Math.min(canvas.width, Math.ceil(((cue!.right - mounted.rx) / mounted.rw) * canvas.width));
    if (x1 > x0) {
      ctx.drawImage(bitmap, x0, 0, x1 - x0, canvas.height, x0, 0, x1 - x0, canvas.height);
      highlightDirtySliceRef.current = { x0, x1 };
    }
  }, [bakeHighlightBitmap]);

  const positionHighlightLayer = useCallback((matrix: DOMMatrix | null) => {
    const canvas = highlightCanvas.current;
    if (!canvas || !matrix || !matrix.a) return;
    const { rx, ry, rw, rh } = mountedRowRef.current;
    const cssW = rw * matrix.a;
    const cssH = rh * matrix.d;
    canvas.style.left = `${matrix.e + rx * matrix.a}px`;
    canvas.style.top = `${matrix.f + ry * matrix.d}px`;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    const dpr = Math.min(typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1, 2);
    const pxW = Math.max(1, Math.round(cssW * dpr));
    const pxH = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
      highlightDirtySliceRef.current = null;
      paintHighlight(true);
    }
  }, [paintHighlight]);

  // Pre-rasterize each row's highlighted noteheads SVG ONCE into an offscreen bitmap so
  // per-note highlight updates only blit a tiny ~30px strip with zero SVG re-rasterization!
  useEffect(() => {
    if (!activeHighlightImage || typeof Image === 'undefined') return;
    const url = activeHighlightImage.highlighted;
    if (highlightLoadedImgRef.current?.url === url) {
      paintHighlight(true);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (cancelled) return;
      highlightLoadedImgRef.current = { url, img, image: activeHighlightImage };
      highlightBitmapRef.current = null;
      paintHighlight(true);
    };
    img.onerror = () => {
      if (cancelled) return;
      if (!activeHighlightImage.fallback) setHighlightFallback(true);
      else fail();
    };
    img.src = url;
    return () => {
      cancelled = true;
    };
  }, [activeHighlightImage, fail, paintHighlight]);

  const bindHighlightLayer = useCallback((el: HTMLCanvasElement | null) => {
    highlightCanvas.current = el;
    highlightDirtySliceRef.current = null;
    if (el) {
      positionHighlightLayer(lastMatrixRef.current);
      paintHighlight(true);
    }
  }, [positionHighlightLayer, paintHighlight]);

  // Pre-create and decode the next 2 upcoming rows during idle time so row turns never hitch.
  useEffect(() => {
    if (!mountedEntry) return;
    const upcoming: number[] = [];
    let cursorIdx = mountedEntry.nextRowIndex;
    for (let step = 0; step < 2 && cursorIdx >= 0 && cursorIdx < timeline.length; step++) {
      const nextEntry = timeline[cursorIdx];
      upcoming.push(nextEntry.bar.row);
      cursorIdx = nextEntry.nextRowIndex;
    }
    if (!upcoming.length) return;
    let idleId = 0;
    const run = () => {
      for (const rIdx of upcoming) {
        const r = score.rows[rIdx];
        if (r) getRowImage(r, sources[r.page], score.pages[r.page].box, book);
      }
    };
    const timer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(run, { timeout: 600 });
      } else {
        run();
      }
    }, 32);
    return () => {
      clearTimeout(timer);
      if (idleId && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleId);
    };
  }, [mountedEntry?.bar.row, mountedEntry?.pass, score, sources, book, timeline]);

  useLayoutEffect(() => {
    const motion = system.current && cursor.current && stablePath?.length
      ? animateCursor(system.current, cursor.current, stablePath, (matrix) => {
          lastMatrixRef.current = matrix;
          positionHighlightLayer(matrix);
        })
      : null;
    const shouldAnimate = isPlaying || (Boolean(recording) && playing === undefined);
    let timer = 0;
    let lastTime = -1;
    let lastBarNum = -1;
    let lastRow = mountedRowRef.current.row;
    let lastPass = mountedRowRef.current.pass;

    function clearScheduled() {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
    }

    function syncNow() {
      clearScheduled();
      const hidden = typeof document !== 'undefined' && document.hidden;
      const tl = timelineRef.current;
      const now = recording?.time() ?? pianoPlayer.getCurrentTime();
      const origin = hidden ? null : (recording ? (recording.originMs?.() ?? null) : pianoPlayer.playbackOriginMs);
      const rate = recording ? (recording.playbackRate?.() ?? 1) : pianoPlayer.playbackRate;
      motion?.sync(now, origin, undefined, rate);
      if (hidden) return;

      let nextBoundary = Infinity;
      const barIndex = Math.max(0, atTime(tl, now));
      const barEntry = tl[barIndex];
      const cues = barEntry?.cues ?? [];
      const candidate = atTime(cues, now);
      const cue = candidate >= 0 && now < cues[candidate].end ? cues[candidate] : undefined;
      if (now !== lastTime) {
        lastTime = now;
        activeCueRef.current = barEntry ? { row: barEntry.bar.row, pass: barEntry.pass, cue } : { row: -1, pass: -1 };
        paintHighlight();
        if (barEntry) {
          if (barEntry.bar.number !== lastBarNum) {
            lastBarNum = barEntry.bar.number;
            activeRowEl.current?.setAttribute('data-bar', String(barEntry.bar.number));
            if (measureNumEl.current) measureNumEl.current.textContent = t('第 {0} 小节', barEntry.bar.number);
          }
          if (barEntry.bar.row !== lastRow || barEntry.pass !== lastPass) {
            lastRow = barEntry.bar.row;
            lastPass = barEntry.pass;
            setBarPos(current => current === barIndex ? current : barIndex);
            return;
          }
        }
      }
      if (barEntry) {
        if (cue) nextBoundary = Math.min(nextBoundary, cue.end);
        const nextCue = cues[candidate + 1];
        if (nextCue && nextCue.start > now) nextBoundary = Math.min(nextBoundary, nextCue.start);
        if (barEntry.end > now) nextBoundary = Math.min(nextBoundary, barEntry.end);
      }

      if (!shouldAnimate) return;
      const delayMs = origin === null
        ? 45
        : Number.isFinite(nextBoundary)
          ? Math.max(12, Math.min(500, Math.ceil(((nextBoundary - now) / Math.max(0.1, rate)) * 1000) + 2))
          : 400;
      timer = window.setTimeout(syncNow, delayMs);
    }

    const onVisibility = () => {
      lastTime = -1;
      syncNow();
    };
    syncNow();
    const unsub = recording
      ? (recording.subscribe?.(syncNow) ?? null)
      : pianoPlayer.subscribeClock(syncNow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      unsub?.();
      clearScheduled();
      motion?.dispose();
    };
  }, [stablePath, recording, isPlaying, playing, paintHighlight, positionHighlightLayer]);
  const entry = timeline[index];
  if (!entry) return <p>{t("这份乐谱没有可跟随的小节。")}</p>;
  const active = entry.bar;
  const visible = singleRow || entry.nextRowIndex < 0 ? [index] : [index, entry.nextRowIndex];
  const layouts = visible.map(barIndex => {
    const rowIndex = timeline[barIndex].bar.row;
    const row = score.rows[rowIndex];
    const height = row.bottom - row.top;
    const width = row.right - row.left + 4;
    const frameWidth = rowFrameWidth(width);
    const harmonyBand = labels[rowIndex]?.length ? (degrees ? 4.8 : 3) : 0;
    const rowMarks = pencil.get(`${rowIndex}/${timeline[barIndex].pass}`) ?? [];
    const band = harmonyBand + (rowMarks.length ? 2.8 : 0);
    return { barIndex, rowIndex, row, height, width, frameWidth, harmonyBand, rowMarks, band,
      ratio: (height + 1.4 + band) / frameWidth };
  });
  const averageRatio = layouts.reduce((sum, r) => sum + r.ratio, 0) / layouts.length;
  let toolbarAnchorRow = -1;
  const rowLoopSpans = layouts.map(({ rowIndex, barIndex }, idx) => {
    const pass = timeline[barIndex].pass;
    const span = computeRowLoopSpan(score, rowIndex, pass, loopRange, loopSelection.previewSpan);
    if (span && toolbarAnchorRow < 0) toolbarAnchorRow = idx;
    return span;
  });
  return <div>
    {!book && <p className="follow-measure">{playback.rows.has(active.row) && <small>{t('点击音符可定位播放，拖选小节可循环')}</small>}<span ref={measureNumEl}>{t("第 {0} 小节", active.number)}</span></p>}
    <div
      ref={systemsRef}
      className="follow-systems"
      data-playing={isPlaying}
      data-dragging-loop={loopSelection.isDragging ? 'true' : undefined}
      data-rows={singleRow ? 1 : 2}
      style={{
        ...(slotHeight ? { minHeight: singleRow ? slotHeight : `calc(2 * ${slotHeight} + var(--system-gap))` } : {}),
        ...(instantHandoff ? { animation: 'none' } : {}),
      }}
      {...loopSelection.handlers}
    >
      {layouts.map(({ barIndex, rowIndex, row, height, width, frameWidth, harmonyBand, rowMarks, band, ratio }, layoutIdx) => {
        const pass = timeline[barIndex].pass;
        const here = active.row === rowIndex && entry.pass === pass;
        const viewBox = `${row.left - 3} ${row.top - 0.7 - band} ${frameWidth} ${height + 1.4 + band}`;
        const rowSvgStyle = slotHeight ? { height: `calc(${slotHeight} * ${ratio / averageRatio})` } : undefined;
        const loopSpan = rowLoopSpans[layoutIdx];
        const showFloatingBar = Boolean(loopRange && !loopSelection.isDragging && loopSpan && layoutIdx === toolbarAnchorRow);
        const spanCenterPct = loopSpan
          ? Math.max(12, Math.min(88, (((loopSpan.left + loopSpan.right) / 2 - (row.left - 3)) / frameWidth) * 100))
          : 50;
        return <div key={`${rowIndex}/${pass}`} ref={here ? activeRowEl : undefined}
          className={here ? 'follow-row follow-highlight' : 'follow-row'}
          data-bar={here ? active.number : undefined}>
          <svg ref={here ? system : undefined} className="follow-system" role="group"
            style={rowSvgStyle}
            aria-label={t("第 {0} 行钢琴谱", rowIndex + 1)} data-row={rowIndex + 1} data-pass={pass} data-current={here}
            viewBox={viewBox}>
            <SystemImages row={row} page={sources[row.page]} pageBox={score.pages[row.page].box}
              book={book} fail={fail} />
            {!book && band > 0 && <rect x={row.left-3} y={row.top-band-0.7} width={width} height={band} fill="white" />}
            {harmonyBand > 0 && <HarmonyLabels labels={labels[rowIndex]} y={row.top-1.1} harmony={harmony} active={here} degrees={degrees} />}
            {rowMarks.length > 0 && <g className="pencil" aria-hidden="true">
              {rowMarks.map(([bar, text]) => <g key={bar.left}>
                <rect x={bar.left + 0.3} y={row.top - harmonyBand - 0.9} width={Math.max(1, bar.right - bar.left - 0.6)} height=".16" fill="var(--red)" />
                <text x={bar.left + 0.4} y={row.top - harmonyBand - 1.4}>{text}</text>
              </g>)}
            </g>}
            <ScoreNoteTargets
              score={score}
              rowIndex={rowIndex}
              playback={playback}
              index={barIndex}
              onKeyLoop={loopSelection.selectBarByKeyboard}
            />
          </svg>
          {loopSpan && (
            <svg
              className="follow-loop-overlay"
              aria-hidden="true"
              style={rowSvgStyle}
              viewBox={viewBox}
              data-enabled={loopSelection.previewSpan || loopRange?.enabled ? 'true' : 'false'}
            >
              <rect
                className="follow-loop-fill"
                x={loopSpan.left}
                y={row.top - 0.45}
                width={Math.max(0.5, loopSpan.right - loopSpan.left)}
                height={height + 0.9}
                rx="0.45"
              />
              {loopSpan.isStart && (
                <g className="follow-loop-bracket" data-edge="start">
                  <rect x={loopSpan.left - 0.14} y={row.top - 0.65} width="0.28" height={height + 1.3} rx="0.1" />
                  <rect x={loopSpan.left - 0.14} y={row.top - 0.65} width="1.15" height="0.24" rx="0.08" />
                  <rect x={loopSpan.left - 0.14} y={row.bottom + 0.41} width="1.15" height="0.24" rx="0.08" />
                  <rect className="follow-loop-tag" x={loopSpan.left - 0.14} y={row.top - 2.35} width="2.1" height="1.7" rx="0.35" />
                  <text className="follow-loop-tag-text" x={loopSpan.left + 0.91} y={row.top - 1.05} textAnchor="middle">A</text>
                </g>
              )}
              {loopSpan.isEnd && (
                <g className="follow-loop-bracket" data-edge="end">
                  <rect x={loopSpan.right - 0.14} y={row.top - 0.65} width="0.28" height={height + 1.3} rx="0.1" />
                  <rect x={loopSpan.right - 1.01} y={row.top - 0.65} width="1.15" height="0.24" rx="0.08" />
                  <rect x={loopSpan.right - 1.01} y={row.bottom + 0.41} width="1.15" height="0.24" rx="0.08" />
                  <rect className="follow-loop-tag" x={loopSpan.right - 1.96} y={row.top - 2.35} width="2.1" height="1.7" rx="0.35" />
                  <text className="follow-loop-tag-text" x={loopSpan.right - 0.91} y={row.top - 1.05} textAnchor="middle">B</text>
                </g>
              )}
            </svg>
          )}
          {showFloatingBar && loopRange && (
            <div
              className="score-loop-bar"
              role="toolbar"
              aria-label={t('小节循环控制')}
              style={{ left: `${spanCenterPct.toFixed(1)}%` }}
            >
              <span className="score-loop-range whitespace-nowrap">
                {t('第 {0} 小节', formatLoopBarLabel(loopRange.startBar, loopRange.endBar))}
              </span>
              <Button
                type="button"
                size="xs"
                variant={loopRange.enabled ? 'default' : 'outline'}
                className="score-loop-toggle"
                data-active={loopRange.enabled ? 'true' : 'false'}
                aria-pressed={loopRange.enabled}
                onClick={toggleLoop}
              >
                <Repeat aria-hidden="true" />
                {t('循环')}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="score-loop-pause"
                aria-label={t('换气停顿：{0}', formatBreathPauseLabel(loopRange.breathPauseSec))}
                onClick={() => setLoopPause(nextBreathPause(loopRange.breathPauseSec))}
              >
                {t('换气：{0}', formatBreathPauseLabel(loopRange.breathPauseSec))}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                className="score-loop-clear"
                aria-label={t('清除循环')}
                onClick={clearLoop}
              >
                <X aria-hidden="true" />
                <span>{t('清除')}</span>
              </Button>
            </div>
          )}
          {here && activeHighlightImage && (
            <canvas ref={bindHighlightLayer} className="follow-note" aria-hidden="true" />
          )}
          {here && (
            <div ref={cursor} className="follow-cue" aria-hidden="true">
              <svg viewBox={`-.6 ${row.top - 0.7} 1.2 ${height + 1.4}`} preserveAspectRatio="none">
                {book ? <>
                  <rect x=".03" y={row.top - 0.45} width=".21" height={height + 0.9} fill="#4a220e" fillOpacity=".13" />
                  <rect x="-.095" y={row.top - 0.45} width=".19" height={height + 0.9} fill="var(--needle)" />
                  <path transform={`translate(0 ${row.top - 0.6})`} d="M-.48 0H.48V.38L0 .89L-.48 .38Z" fill="var(--needle)" />
                </> : <>
                  <rect x="-.52" y={row.top - 0.45} width="1.04" height={height + 0.9} fill="#f2b345" fillOpacity=".25" />
                  <rect x="-.085" y={row.top - 0.45} width=".17" height={height + 0.9} fill="#ce8c20" />
                </>}
              </svg>
            </div>
          )}
        </div>;
      })}
    </div>
  </div>;
}

export function FollowScorePanel(props: HarmonyProps) {
  const takeId = useStudioStore(s => s.activeTakeId);
  const track = useStudioStore(s => s.activeTrack);
  const load = useStudioStore(s => props.recording?.loadPages ?? s.loadSheetPages);
  const narrow = useSyncExternalStore(watchScoreWidth, compactScore);
  const book = !!(props.recording || props.onTimeline);
  const compact = book && narrow;
  const [loaded, setLoaded] = useState<{
    score: FollowScore;
    sources: string[];
    load: typeof load;
    compact: boolean;
    previewed?: boolean;
  } | undefined>(() => {
    const hit = peekResolvedSheet(load, compact);
    return hit && load ? { ...hit, load } : undefined;
  });
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => {
    forgetResolvedSheet(load, compact);
    setLoaded(undefined);
    setFailed(true);
  }, [load, compact]);
  // Keep the previous layout usable during rotation until the next one is ready.
  useEffect(() => {
    if (!load) return;
    const hit = peekResolvedSheet(load, compact);
    if (hit) {
      setFailed(false);
      setLoaded((prev) =>
        prev && prev.load === load && prev.compact === compact && prev.sources === hit.sources
          ? prev
          : { ...hit, load },
      );
      return;
    }
    let mounted = true;
    setFailed(false);
    load(compact).then(sources => {
      if (!mounted) return;
      const score = readFollowScore(sources);
      rememberResolvedSheet(load, compact, sources, score, false);
      setLoaded({ sources, score, load, compact, previewed: false });
    }).catch(() => { if (mounted) fail(); });
    return () => { mounted = false; };
  }, [load, attempt, compact, fail]);
  if (!load) return null;
  const syncHit = !failed ? peekResolvedSheet(load, compact) : undefined;
  const activeLoaded =
    loaded && loaded.load === load && loaded.compact === compact
      ? loaded
      : syncHit
        ? { ...syncHit, load }
        : loaded?.load === load
          ? loaded
          : undefined;
  return <div className="follow-score" role="group" data-compact={activeLoaded?.compact} aria-label={t("随奏谱")}>
    {activeLoaded ? <ScoreWindow key={`${takeId}/${track}`} fail={fail} instantHandoff={Boolean(activeLoaded.previewed)} {...activeLoaded} {...props} /> : failed
      ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{t("随奏谱加载失败。")}</AlertDescription>
          <AlertActions>
            <Button variant="outline" size="sm" onClick={() => retry(n => n + 1)}>{t("重试")}</Button>
          </AlertActions>
        </Alert>
      )
      : <LoadingStatus>{t("正在准备随奏谱…")}</LoadingStatus>}
  </div>;
}
