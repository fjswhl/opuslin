import './pianoRoll.css';
import { t } from '../i18n';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from './ui/button';
import { pianoPlayer } from '../engine/instances';
import { useStudioStore, fmtTime } from '../store/useStudioStore';
import type { SimpleNote } from '../engine/arpeggio';
import type { Midi } from '@tonejs/midi';
import {
  drawRoll,
  prepareRoll,
  resetRollFx,
  rollMetrics,
  seekTimeForY,
  type RollRangeMode,
  type RollScene,
} from './pianoRollScene';

export interface PianoRollCanvasProps {
  /** Optional external MIDI source (defaults to active Studio score). */
  midi?: Midi | null;
  /** Optional external performed note stream (defaults to active Studio track). */
  notes?: SimpleNote[];
  /** Optional playback clock in seconds (defaults to pianoPlayer). */
  clock?: () => number;
  /** Optional playing flag for external audio sources (e.g. Listening recordings). */
  playing?: boolean;
  /** Optional clock subscription for immediate redraws on seek/pause. */
  subscribe?: (listener: () => void) => () => void;
  /** Optional seek callback in seconds (defaults to Studio seekTo when using Studio store). */
  onSeek?: (sec: number) => void;
  /** Show arpeggio audition cue chips beneath the waterfall (Studio only). */
  showCues?: boolean;
  className?: string;
}

const performanceTime = () => pianoPlayer.getCurrentTime();

export function PianoRollCanvas({
  midi: externalMidi,
  notes: externalNotes,
  clock = performanceTime,
  playing: externalPlaying,
  subscribe: externalSubscribe,
  onSeek: externalOnSeek,
  showCues = true,
  className,
}: PianoRollCanvasProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const takes = useStudioStore((s) => s.takes);
  const activeTakeId = useStudioStore((s) => s.activeTakeId);
  const playFrom = useStudioStore((s) => s.playFrom);
  const studioPlaying = useStudioStore((s) => s.isPlaying);

  const usesExternalSource = externalMidi !== undefined || externalNotes !== undefined;
  const usesPianoClock = clock === performanceTime;
  const isPlaying = externalPlaying !== undefined ? externalPlaying : studioPlaying;
  const seekHandler =
    externalOnSeek ??
    (!usesExternalSource ? (sec: number) => useStudioStore.getState().seekTo(sec) : undefined);

  const [isNarrow, setIsNarrow] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth < 520 : false),
  );
  const [rangeOverride, setRangeOverride] = useState<RollRangeMode | null>(null);
  const rangeMode: RollRangeMode = rangeOverride ?? (isNarrow ? 'fit' : 'full');

  const activeTake = takes.find((item) => item.id === activeTakeId) ?? takes[0] ?? null;
  const arpeggios = showCues && !usesExternalSource ? (activeTake?.arpeggios ?? []) : [];

  const sourceRef = useRef({
    externalMidi,
    externalNotes,
    usesExternalSource,
    clock,
    isPlaying,
    rangeMode,
    seekHandler,
  });
  sourceRef.current = {
    externalMidi,
    externalNotes,
    usesExternalSource,
    clock,
    isPlaying,
    rangeMode,
    seekHandler,
  };

  const sceneRef = useRef<RollScene | undefined>(undefined);
  const boxRef = useRef({ w: 0, h: 0 });
  const scheduleRef = useRef<(() => void) | null>(null);
  const paintRef = useRef<((force?: boolean) => void) | null>(null);
  const seekPreviewRef = useRef<{ y: number; time: number; label: string } | null>(null);
  const dragRef = useRef<{ pointerId: number; startY: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    const motion =
      typeof matchMedia === 'function'
        ? matchMedia('(prefers-reduced-motion: reduce)')
        : ({ matches: false } as MediaQueryList);

    let raf = 0;
    let visible = true;
    let prevNotes: SimpleNote[] | undefined;
    let prevMidi: Midi | null = null;
    let prevCount = -1;
    let prevLast: SimpleNote | undefined;
    let prevTime = NaN;
    let prevReduced = motion.matches;
    let scene: RollScene | undefined;
    let fxActive = false;
    // Cache layout box outside rAF so reading dimensions never triggers per-frame layout reflow.
    let boxW = canvas.clientWidth;
    let boxH = canvas.clientHeight;
    boxRef.current = { w: boxW, h: boxH };
    if (boxW > 0) setIsNarrow(boxW < 520);

    const canAnimate = () =>
      visible &&
      !(typeof document !== 'undefined' && document.hidden) &&
      (sourceRef.current.isPlaying || fxActive);

    const resolveSource = () => {
      const ref = sourceRef.current;
      if (ref.usesExternalSource) {
        return { midi: ref.externalMidi ?? null, notes: ref.externalNotes ?? [] };
      }
      const state = useStudioStore.getState();
      return { midi: state.scoreMidi, notes: state.getActiveTrackData().notes };
    };

    function paint(force = false) {
      if (!canvas || !ctx) return;
      const { midi, notes } = resolveSource();
      const changed =
        prevNotes !== notes ||
        prevMidi !== midi ||
        prevCount !== notes.length ||
        prevLast !== notes.at(-1);
      if (changed) {
        scene = midi ? prepareRoll(midi, notes) : undefined;
        sceneRef.current = scene;
        prevMidi = midi;
        prevNotes = notes;
        prevCount = notes.length;
        prevLast = notes.at(-1);
        resetRollFx(ctx);
      }

      const now = sourceRef.current.clock();
      const w = boxW;
      const h = boxH;
      const rawDpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
      // Cap wide desktop waterfall backing store at 1.25x DPR (~61% less GPU fill/bandwidth than 2x)
      // while keeping crisp vector edges on keys and capsules.
      const ratio = Math.min(rawDpr, w > 640 ? 1.25 : 2);
      const cw = Math.round(w * ratio);
      const ch = Math.round(h * ratio);
      const resized = canvas.width !== cw || canvas.height !== ch;
      if (resized && cw > 0 && ch > 0) {
        canvas.width = cw;
        canvas.height = ch;
      }

      if (w && h && (force || resized || changed || now !== prevTime || prevReduced !== motion.matches || fxActive)) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const preview = seekPreviewRef.current;
        fxActive = drawRoll(ctx, w, h, scene, now, motion.matches, {
          rangeMode: sourceRef.current.rangeMode,
          seekPreviewY: preview?.y ?? null,
          seekPreviewLabel: preview?.label ?? null,
        });
        prevTime = now;
        prevReduced = motion.matches;
      }
    }

    function schedule() {
      if (raf || !canAnimate()) return;
      raf = requestAnimationFrame(tick);
    }

    function tick() {
      raf = 0;
      if (!visible || (typeof document !== 'undefined' && document.hidden)) return;
      paint(false);
      if (canAnimate()) {
        schedule();
      }
    }

    const triggerPaint = () => {
      if (!visible || (typeof document !== 'undefined' && document.hidden)) return;
      paint(true);
      if (canAnimate()) schedule();
    };

    scheduleRef.current = schedule;
    paintRef.current = paint;

    const unsubClock = usesPianoClock
      ? pianoPlayer.subscribeClock(triggerPaint)
      : (externalSubscribe?.(triggerPaint) ?? null);
    const unsubStore = usesExternalSource
      ? null
      : useStudioStore.subscribe((state, prevState) => {
          if (
            state.scoreMidi === prevState.scoreMidi &&
            state.activeTrack === prevState.activeTrack &&
            state.activeTakeId === prevState.activeTakeId &&
            state.takes === prevState.takes &&
            state.scoreNotes === prevState.scoreNotes
          ) {
            return;
          }
          if (!visible || (typeof document !== 'undefined' && document.hidden)) return;
          paint(false);
          if (canAnimate()) schedule();
        });

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const entry = entries[0];
            if (entry) {
              boxW = entry.contentRect.width;
              boxH = entry.contentRect.height;
            } else {
              boxW = canvas.clientWidth;
              boxH = canvas.clientHeight;
            }
            boxRef.current = { w: boxW, h: boxH };
            if (boxW > 0) setIsNarrow(boxW < 520);
            paint(true);
          })
        : null;
    observer?.observe(canvas);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            visible = entries[0]?.isIntersecting ?? true;
            if (visible) {
              paint(true);
              if (canAnimate()) schedule();
            } else if (raf) {
              cancelAnimationFrame(raf);
              raf = 0;
            }
          })
        : null;
    io?.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else if (visible) {
        paint(true);
        if (canAnimate()) schedule();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onMotionChange = () => paint(true);
    motion.addEventListener?.('change', onMotionChange);

    paint(true);
    if (canAnimate()) schedule();

    return () => {
      scheduleRef.current = null;
      paintRef.current = null;
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
      io?.disconnect();
      unsubClock?.();
      unsubStore?.();
      observer?.disconnect();
      motion.removeEventListener?.('change', onMotionChange);
    };
  }, [usesExternalSource, usesPianoClock, externalSubscribe, externalMidi, externalNotes]);

  useEffect(() => {
    scheduleRef.current?.();
  }, [isPlaying]);

  const prevRangeModeRef = useRef(rangeMode);
  useEffect(() => {
    if (prevRangeModeRef.current === rangeMode) return;
    prevRangeModeRef.current = rangeMode;
    paintRef.current?.(true);
  }, [rangeMode]);

  const resolveCanvasPointer = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const w = rect.width || boxRef.current.w || e.currentTarget.clientWidth;
    const h = rect.height || boxRef.current.h || e.currentTarget.clientHeight;
    const y = e.clientY - rect.top;
    return { y, w, h };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || !sourceRef.current.seekHandler || !sceneRef.current) return;
    const { y, w, h } = resolveCanvasPointer(e);
    if (!w || !h) return;
    const { railY } = rollMetrics(w, h);
    if (y > railY + 6) return;

    const target = seekTimeForY(sceneRef.current, sourceRef.current.clock(), y, w, h);
    dragRef.current = { pointerId: e.pointerId, startY: y };
    if (e.pointerType !== 'touch') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      seekPreviewRef.current = { y, time: target.time, label: fmtTime(target.time) };
      paintRef.current?.(true);
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !sceneRef.current) return;
    const { y, w, h } = resolveCanvasPointer(e);
    if (!w || !h) return;
    const target = seekTimeForY(sceneRef.current, sourceRef.current.clock(), y, w, h);
    seekPreviewRef.current = { y, time: target.time, label: fmtTime(target.time) };
    paintRef.current?.(true);
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    seekPreviewRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
    if (sceneRef.current && sourceRef.current.seekHandler) {
      const { y, w, h } = resolveCanvasPointer(e);
      if (w && h) {
        const target = seekTimeForY(sceneRef.current, sourceRef.current.clock(), y, w, h);
        sourceRef.current.seekHandler(target.time);
      }
    }
    paintRef.current?.(true);
  };

  const handlePointerCancel = (e: PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.pointerId !== e.pointerId) return;
    dragRef.current = null;
    seekPreviewRef.current = null;
    paintRef.current?.(true);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const seek = sourceRef.current.seekHandler;
    const scene = sceneRef.current;
    if (!seek || !scene) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home') return;

    e.preventDefault();
    if (e.key === 'Home') {
      seek(0);
      paintRef.current?.(true);
      return;
    }
    const now = sourceRef.current.clock();
    const currentBeat = scene.beat(now);
    const step = e.shiftKey ? scene.beatsPerBar : 1;
    const targetBeat = Math.max(0, currentBeat + (e.key === 'ArrowRight' ? step : -step));
    const rawTime = scene.timeAtBeat(targetBeat);
    const clamped = scene.duration > 0 ? Math.max(0, Math.min(scene.duration, rawTime)) : Math.max(0, rawTime);
    seek(clamped);
    paintRef.current?.(true);
  };

  return (
    <div className={className ? `roll-surface ${className}` : 'roll-surface'}>
      <div className="roll-stage">
        <canvas
          ref={canvasRef}
          id="pianoCanvas"
          width={1060}
          height={420}
          role="img"
          tabIndex={seekHandler ? 0 : undefined}
          data-seekable={seekHandler ? 'true' : undefined}
          data-range={rangeMode}
          aria-label={t('实时钢琴瀑布与琴键：音符光泽越亮，力度越强；下落速度随演奏节拍变化，可点击、拖拽或按左右方向键跳转。')}
          className="roll-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onKeyDown={handleKeyDown}
        />
      </div>
      <div className="roll-label">
        <div className="roll-label-top">
          <span className="roll-hands">
            <span className="roll-hand">
              <i className="roll-dot roll-dot-rh" aria-hidden="true" />
              {t('右手')}
            </span>
            <span className="roll-hand">
              <i className="roll-dot roll-dot-lh" aria-hidden="true" />
              {t('左手')}
            </span>
          </span>
          <div className="seg seg-sm roll-range-seg" role="group" aria-label={t('键盘音域')}>
            <button
              type="button"
              aria-pressed={rangeMode === 'fit'}
              onClick={() => setRangeOverride('fit')}
            >
              {t('自适应')}
            </button>
            <button
              type="button"
              aria-pressed={rangeMode === 'full'}
              onClick={() => setRangeOverride('full')}
            >
              {t('88 键')}
            </button>
          </div>
        </div>
        <span className="roll-hint">{t('光泽越亮力度越强')}</span>
      </div>
      {arpeggios.length > 0 && (
        <div className="cues">
          <span>{t('试听琶音片段')}</span>
          {arpeggios.map((a, idx) => (
            <Button
              key={`${a.bar}-${idx}`}
              variant="toggle"
              size="xs"
              onClick={() => playFrom(Math.max(0, a.time_sec - 1.5))}
              className="cue-chip"
              title={t('琶音跨度 {0} → {1} ms', a.before_ms, a.after_ms)}
            >
              {t('第 {0} 小节', a.bar)} · {fmtTime(a.time_sec)}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
