import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import type { FollowScore } from '../engine/followScore';
import {
  findBarAtPoint,
  normalizeLoopBars,
  resolveLoopRangeFromTimeline,
  type LoopPreviewSpan,
  type LoopRange,
  type TimelineBarLike,
} from '../engine/loopRange';

export const LOOP_DRAG_THRESHOLD_PX = 6;

interface DragState {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  anchorBar: number;
  anchorPass: number;
  currentBar: number;
  dragging: boolean;
}

/**
 * Convert client coordinates into the SVG viewBox X coordinate of a `.follow-system` SVG.
 * Uses `getScreenCTM()` when available and falls back to `getBoundingClientRect()` + `viewBox`
 * (which also works cleanly in jsdom / headless environments).
 */
export function clientPointToSvgX(svg: SVGSVGElement, clientX: number, clientY: number): number | null {
  if (typeof svg.getScreenCTM === 'function') {
    const ctm = svg.getScreenCTM();
    if (ctm && ctm.a) {
      const inv = ctm.inverse();
      return clientX * inv.a + clientY * inv.c + inv.e;
    }
  }
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return null;
  const vb = svg.viewBox?.baseVal;
  if (vb && vb.width > 0) {
    return vb.x + ((clientX - rect.left) / rect.width) * vb.width;
  }
  const attr = (svg.getAttribute('viewBox') ?? '').trim().split(/\s+/).map(Number);
  if (attr.length === 4 && attr[2] > 0) {
    return attr[0] + ((clientX - rect.left) / rect.width) * attr[2];
  }
  return null;
}

function findRowSvgAtClientY(
  container: HTMLElement | null,
  clientY: number,
): { svg: SVGSVGElement; rowIndex: number; pass: number } | null {
  if (!container) return null;
  const svgs = Array.from(container.querySelectorAll<SVGSVGElement>('svg.follow-system'));
  if (!svgs.length) return null;
  let best: { svg: SVGSVGElement; rowIndex: number; pass: number; dist: number } | null = null;
  for (const svg of svgs) {
    const rowAttr = Number(svg.dataset.row);
    if (!Number.isFinite(rowAttr) || rowAttr < 1) continue;
    const rowIndex = rowAttr - 1;
    const passAttr = Number(svg.dataset.pass ?? '0');
    const pass = Number.isFinite(passAttr) ? passAttr : 0;
    const rect = svg.getBoundingClientRect();
    if (clientY >= rect.top && clientY <= rect.bottom) {
      return { svg, rowIndex, pass };
    }
    const dist = clientY < rect.top ? rect.top - clientY : clientY - rect.bottom;
    if (!best || dist < best.dist) {
      best = { svg, rowIndex, pass, dist };
    }
  }
  return best ? { svg: best.svg, rowIndex: best.rowIndex, pass: best.pass } : null;
}

export function useScoreLoopSelection({
  score,
  timeline,
  loopRange,
  setLoopRange,
  containerRef,
}: {
  score: FollowScore;
  timeline: readonly TimelineBarLike[];
  loopRange: LoopRange | null;
  setLoopRange: (range: LoopRange | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [previewSpan, setPreviewSpan] = useState<LoopPreviewSpan | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  const commitSpan = useCallback(
    (startBar: number, endBar: number, pass: number) => {
      const resolved = resolveLoopRangeFromTimeline(timeline, startBar, endBar, pass, {
        enabled: true,
        breathPauseSec: loopRange?.breathPauseSec ?? 0,
      });
      if (resolved) setLoopRange(resolved);
    },
    [timeline, loopRange?.breathPauseSec, setLoopRange],
  );

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      suppressClickRef.current = false;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('.score-loop-bar')) return;

      const svg = target?.closest<SVGSVGElement>('svg.follow-system') ?? null;
      const rowHit = svg
        ? {
            svg,
            rowIndex: Number(svg.dataset.row) - 1,
            pass: Number(svg.dataset.pass ?? '0') || 0,
          }
        : findRowSvgAtClientY(containerRef.current, event.clientY);
      if (!rowHit || !Number.isFinite(rowHit.rowIndex) || rowHit.rowIndex < 0) return;

      const svgX = clientPointToSvgX(rowHit.svg, event.clientX, event.clientY);
      if (svgX === null) return;
      const bar = findBarAtPoint(score, rowHit.rowIndex, svgX);
      if (!bar) return;

      dragRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        anchorBar: bar.number,
        anchorPass: rowHit.pass,
        currentBar: bar.number,
        dragging: false,
      };
    },
    [score, containerRef],
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const dist = Math.hypot(
        event.clientX - drag.startClientX,
        event.clientY - drag.startClientY,
      );
      if (!drag.dragging) {
        if (dist < LOOP_DRAG_THRESHOLD_PX) return;
        drag.dragging = true;
        setIsDragging(true);
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId);
        } catch { /* ignore unsupported synthetic pointerId */ }
      }

      const rowHit = findRowSvgAtClientY(containerRef.current, event.clientY);
      if (!rowHit) return;
      const svgX = clientPointToSvgX(rowHit.svg, event.clientX, event.clientY);
      if (svgX === null) return;
      const bar = findBarAtPoint(score, rowHit.rowIndex, svgX);
      if (!bar) return;

      drag.currentBar = bar.number;
      const [startBar, endBar] = normalizeLoopBars(drag.anchorBar, drag.currentBar);
      setPreviewSpan((prev) =>
        prev &&
        prev.startBar === startBar &&
        prev.endBar === endBar &&
        prev.pass === drag.anchorPass
          ? prev
          : { startBar, endBar, pass: drag.anchorPass },
      );
    },
    [score, containerRef],
  );

  const finishDrag = useCallback(
    (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      const wasDragging = drag.dragging;
      if (wasDragging) {
        try {
          if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        } catch { /* ignore */ }
        setIsDragging(false);
        setPreviewSpan(null);
        // Suppress the trailing synthetic click after a pointer drag so ScoreNoteTargets doesn't seek.
        suppressClickRef.current = true;
        if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
          suppressTimerRef.current = null;
        }, 0);
        if (!cancelled) {
          commitSpan(drag.anchorBar, drag.currentBar, drag.anchorPass);
        }
      }
    },
    [commitSpan],
  );

  const onPointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => finishDrag(event, false),
    [finishDrag],
  );

  const onPointerCancel = useCallback(
    (event: PointerEvent<HTMLDivElement>) => finishDrag(event, true),
    [finishDrag],
  );

  const onClickCapture = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      event.preventDefault();
      event.stopPropagation();
    }
  }, []);

  /**
   * Keyboard measure-range selection from a focused bar target:
   * - `extend(barNumber, pass, direction)`: extends/creates a loop from the focused bar.
   * - `selectSingle(barNumber, pass)`: toggles or sets a single-bar loop on the focused bar.
   */
  const selectBarByKeyboard = useCallback(
    (barNumber: number, pass: number, delta: -1 | 0 | 1) => {
      if (delta === 0) {
        commitSpan(barNumber, barNumber, pass);
        return;
      }
      const existing = loopRange && loopRange.pass === pass ? loopRange : null;
      if (!existing) {
        const nextBar = Math.max(1, barNumber + delta);
        commitSpan(barNumber, nextBar, pass);
        return;
      }
      if (delta > 0) {
        const nextEnd = Math.max(existing.endBar + 1, barNumber + 1);
        commitSpan(existing.startBar, nextEnd, pass);
      } else {
        const nextStart = Math.max(1, Math.min(existing.startBar - 1, barNumber - 1));
        commitSpan(nextStart, existing.endBar, pass);
      }
    },
    [loopRange, commitSpan],
  );

  return {
    previewSpan,
    isDragging,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onClickCapture,
    },
    selectBarByKeyboard,
  };
}
