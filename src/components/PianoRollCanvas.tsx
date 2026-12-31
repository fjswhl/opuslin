import './pianoRoll.css';
import { t } from '../i18n';
import { useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { pianoPlayer } from '../engine/instances';
import { useStudioStore, fmtTime } from '../store/useStudioStore';
import type { SimpleNote } from '../engine/arpeggio';
import type { Midi } from '@tonejs/midi';
import { drawRoll, prepareRoll, resetRollFx, type RollScene } from './pianoRollScene';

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

  const activeTake = takes.find((item) => item.id === activeTakeId) ?? takes[0] ?? null;
  const arpeggios = showCues && !usesExternalSource ? (activeTake?.arpeggios ?? []) : [];

  const sourceRef = useRef({
    externalMidi,
    externalNotes,
    usesExternalSource,
    clock,
    isPlaying,
  });
  sourceRef.current = { externalMidi, externalNotes, usesExternalSource, clock, isPlaying };
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    void externalMidi;
    void externalNotes;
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

      if (
        w &&
        h &&
        (force ||
          resized ||
          changed ||
          now !== prevTime ||
          prevReduced !== motion.matches ||
          fxActive)
      ) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        fxActive = drawRoll(ctx, w, h, scene, now, motion.matches);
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

    wakeRef.current = () => {
      if (canAnimate()) schedule();
    };

    paint(true);
    if (canAnimate()) schedule();

    return () => {
      wakeRef.current = null;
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
    void isPlaying;
    wakeRef.current?.();
  }, [isPlaying]);

  return (
    <div className={className ? `roll-surface ${className}` : 'roll-surface'}>
      <div className="roll-stage">
        <canvas
          ref={canvasRef}
          id="pianoCanvas"
          width={1060}
          height={420}
          role="img"
          aria-label={t(
            '实时钢琴卷帘与琴键：音符越宽、色调越暖，力度越强；下落速度随演奏节拍变化。',
          )}
          className="roll-canvas"
        />
      </div>
      <div className="roll-label">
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
        <span className="roll-hint">{t('光泽越亮力度越强')}</span>
      </div>
      {arpeggios.length > 0 && (
        <div className="cues">
          <span>{t('试听琶音片段')}</span>
          {arpeggios.map((a) => (
            <Button
              key={`${a.bar}-${a.time_sec}`}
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
