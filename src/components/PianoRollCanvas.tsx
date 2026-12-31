import './pianoRoll.css';
import { t } from '../i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from './ui/button';
import { pianoPlayer } from '../engine/instances';
import { useStudioStore, fmtTime } from '../store/useStudioStore';
import type { SimpleNote } from '../engine/arpeggio';
import type { Midi } from '@tonejs/midi';
import { drawRoll, prepareRoll, resetRollFx, type RollScene } from './pianoRollScene';
import { LiveMidiInput, supportsWebMidi, type MidiInputStatus } from '../engine/scoreFollow/midiInput';
import { WaterfallWaitController, type WaitHandFilter } from '../engine/waterfallWait';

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
  /** Optional pause callback invoked by Wait Mode when playback reaches an unsatisfied onset. */
  onPause?: (atSec?: number) => void;
  /** Optional resume callback invoked by Wait Mode once all required chord pitches are played. */
  onResume?: (atSec?: number) => void;
  /** Show arpeggio audition cue chips beneath the waterfall (Studio only). */
  showCues?: boolean;
  className?: string;
}

const performanceTime = () => pianoPlayer.getCurrentTime();

const defaultPause = (atSec?: number) => {
  if (pianoPlayer.isPlaying) pianoPlayer.pause();
  if (atSec !== undefined) pianoPlayer.seek(atSec);
  useStudioStore.setState({ isPlaying: false });
};

const defaultResume = (atSec?: number) => {
  useStudioStore.getState().playFrom(atSec ?? pianoPlayer.getCurrentTime());
};

export function PianoRollCanvas({
  midi: externalMidi,
  notes: externalNotes,
  clock = performanceTime,
  playing: externalPlaying,
  subscribe: externalSubscribe,
  onPause: externalPause,
  onResume: externalResume,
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
  const pausePlayback = externalPause ?? (usesPianoClock ? defaultPause : undefined);
  const resumePlayback = externalResume ?? (usesPianoClock ? defaultResume : undefined);

  const activeTake = takes.find((item) => item.id === activeTakeId) ?? takes[0] ?? null;
  const arpeggios = showCues && !usesExternalSource ? (activeTake?.arpeggios ?? []) : [];

  const [waitEnabled, setWaitEnabled] = useState(false);
  const [handFilter, setHandFilter] = useState<WaitHandFilter>('both');
  const [midiStatus, setMidiStatus] = useState<MidiInputStatus>({ connected: false, deviceNames: [] });
  const [midiConnecting, setMidiConnecting] = useState(false);
  const [midiUnsupportedNotice, setMidiUnsupportedNotice] = useState(false);
  const [midiError, setMidiError] = useState(false);
  const [waitingLabel, setWaitingLabel] = useState('');

  const waitControllerRef = useRef<WaterfallWaitController | null>(null);
  if (!waitControllerRef.current) {
    waitControllerRef.current = new WaterfallWaitController();
  }
  const selfPausingRef = useRef(false);

  const sourceRef = useRef({
    externalMidi,
    externalNotes,
    usesExternalSource,
    clock,
    isPlaying,
    waitEnabled,
    handFilter,
    pausePlayback,
    resumePlayback,
  });
  sourceRef.current = {
    externalMidi,
    externalNotes,
    usesExternalSource,
    clock,
    isPlaying,
    waitEnabled,
    handFilter,
    pausePlayback,
    resumePlayback,
  };
  const wakeRef = useRef<(() => void) | null>(null);
  const repaintRef = useRef<(() => void) | null>(null);

  const syncWaitingLabel = useCallback(() => {
    const next = waitControllerRef.current?.getWaitingLabel() ?? '';
    setWaitingLabel((prev) => (prev === next ? prev : next));
  }, []);

  const handleToggleWait = useCallback(() => {
    if (waitEnabled) {
      setWaitEnabled(false);
      setMidiError(false);
      setMidiUnsupportedNotice(false);
      setWaitingLabel('');
      waitControllerRef.current?.reset();
      repaintRef.current?.();
      return;
    }
    if (!supportsWebMidi()) {
      setMidiUnsupportedNotice(true);
      setMidiError(false);
      return;
    }
    setMidiUnsupportedNotice(false);
    setMidiError(false);
    setWaitEnabled(true);
  }, [waitEnabled]);

  const handleSelectHand = useCallback((next: WaitHandFilter) => {
    setHandFilter(next);
    const now = sourceRef.current.clock();
    waitControllerRef.current?.setHandFilter(next, now);
    syncWaitingLabel();
    repaintRef.current?.();
  }, [syncWaitingLabel]);

  // Dynamically bind LiveMidiInput only while Wait Mode is active; release cleanly on disable/unmount.
  useEffect(() => {
    if (!waitEnabled) {
      setMidiStatus({ connected: false, deviceNames: [] });
      setMidiConnecting(false);
      return;
    }
    if (!supportsWebMidi()) {
      setWaitEnabled(false);
      setMidiUnsupportedNotice(true);
      return;
    }

    let cancelled = false;
    const controller = waitControllerRef.current!;
    controller.setHandFilter(sourceRef.current.handFilter, sourceRef.current.clock());
    setMidiConnecting(true);
    setMidiError(false);

    const midiInput = new LiveMidiInput({
      onNote: (input) => {
        if (cancelled) return;
        const result = controller.handleMidiNote(input);
        if (result.resumedAt !== undefined) {
          setWaitingLabel('');
          sourceRef.current.resumePlayback?.(result.resumedAt);
        } else if (controller.isWaiting) {
          syncWaitingLabel();
        }
        if (result.dirty) {
          repaintRef.current?.();
        }
      },
      onStatus: (status) => {
        if (cancelled) return;
        setMidiStatus(status);
      },
    });

    void midiInput
      .start()
      .then((status) => {
        if (cancelled) {
          midiInput.stop();
          return;
        }
        setMidiConnecting(false);
        setMidiStatus(status);
      })
      .catch(() => {
        if (cancelled) return;
        setMidiConnecting(false);
        setMidiError(true);
        setMidiStatus({ connected: false, deviceNames: [] });
      });

    return () => {
      cancelled = true;
      midiInput.stop();
      controller.reset();
      setWaitingLabel('');
      repaintRef.current?.();
    };
  }, [waitEnabled, syncWaitingLabel]);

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
        const controller = waitControllerRef.current;
        if (controller) {
          controller.setBars(scene?.bars ?? [], sourceRef.current.clock());
          if (sourceRef.current.waitEnabled) {
            setWaitingLabel(controller.getWaitingLabel());
          }
        }
      }

      const rawNow = sourceRef.current.clock();
      let now = rawNow;
      const controller = waitControllerRef.current;
      const waitActive = sourceRef.current.waitEnabled && Boolean(controller);

      if (waitActive && controller && scene) {
        if (sourceRef.current.isPlaying) {
          const gate = controller.evaluatePlayback(rawNow);
          if (gate) {
            now = gate.time;
            setWaitingLabel(controller.getWaitingLabel());
            if (!selfPausingRef.current) {
              selfPausingRef.current = true;
              try {
                sourceRef.current.pausePlayback?.(gate.time);
              } finally {
                selfPausingRef.current = false;
              }
            }
          }
        } else if (controller.isWaiting && controller.waitingGroup) {
          now = controller.waitingGroup.time;
        }
      }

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
        if (waitActive && controller) {
          const pulseMs = typeof performance !== 'undefined' ? performance.now() : 0;
          fxActive = drawRoll(ctx, w, h, scene, now, motion.matches, controller.getLiveOverlay(pulseMs));
        } else {
          fxActive = drawRoll(ctx, w, h, scene, now, motion.matches);
        }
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
      if (sourceRef.current.waitEnabled && !selfPausingRef.current) {
        const controller = waitControllerRef.current;
        if (controller) {
          const clockNow = sourceRef.current.clock();
          const waitingTime = controller.waitingGroup?.time;
          const isExternalSeek =
            !sourceRef.current.isPlaying
              ? waitingTime === undefined || Math.abs(clockNow - waitingTime) > 0.02
              : Number.isFinite(prevTime) && Math.abs(clockNow - prevTime) > 0.15;
          if (isExternalSeek) {
            controller.seek(clockNow);
            setWaitingLabel('');
          }
        }
      }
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
    repaintRef.current = () => {
      if (!visible || (typeof document !== 'undefined' && document.hidden)) return;
      paint(true);
      if (canAnimate()) schedule();
    };

    paint(true);
    if (canAnimate()) schedule();

    return () => {
      wakeRef.current = null;
      repaintRef.current = null;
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
    wakeRef.current?.();
  }, [isPlaying]);

  const primaryDevice = midiStatus.deviceNames[0];

  return (
    <div className={className ? `roll-surface ${className}` : 'roll-surface'}>
      <div className="roll-stage">
        <canvas
          ref={canvasRef}
          id="pianoCanvas"
          width={1060}
          height={420}
          role="img"
          aria-label={t('实时钢琴卷帘与琴键：音符越宽、色调越暖，力度越强；下落速度随演奏节拍变化。')}
          className="roll-canvas"
        />
        {waitEnabled && waitingLabel && (
          <div className="roll-wait-pill" role="status" aria-live="polite" data-testid="waterfall-wait-pill">
            <span className="roll-wait-pill-dot" aria-hidden="true" />
            <span>{t('等待 {0}', waitingLabel)}</span>
          </div>
        )}
      </div>
      <div className="roll-wait-bar" data-wait-active={waitEnabled ? 'true' : 'false'}>
        <div className="roll-wait-controls">
          <Button
            type="button"
            variant="toggle"
            size="xs"
            className="roll-wait-toggle"
            aria-pressed={waitEnabled}
            onClick={handleToggleWait}
          >
            {t('等待模式')}
          </Button>
          {waitEnabled && (
            <div className="seg seg-sm" role="group" aria-label={t('等待练习手部选择')}>
              <button
                type="button"
                aria-pressed={handFilter === 'both'}
                onClick={() => handleSelectHand('both')}
              >
                {t('双手')}
              </button>
              <button
                type="button"
                aria-pressed={handFilter === 'right'}
                onClick={() => handleSelectHand('right')}
              >
                {t('右手')}
              </button>
              <button
                type="button"
                aria-pressed={handFilter === 'left'}
                onClick={() => handleSelectHand('left')}
              >
                {t('左手')}
              </button>
            </div>
          )}
        </div>
        {waitEnabled && (
          <div className="roll-midi-status" role="status" aria-live="polite">
            <span
              className="roll-midi-dot"
              data-connected={midiStatus.connected ? 'true' : 'false'}
              aria-hidden="true"
            />
            <span>
              {midiConnecting
                ? t('正在连接 MIDI…')
                : midiError
                  ? t('MIDI 权限被拒绝或连接失败')
                  : midiStatus.connected && primaryDevice
                    ? `MIDI · ${primaryDevice}`
                    : t('未检测到 MIDI 键盘')}
            </span>
          </div>
        )}
      </div>
      {midiUnsupportedNotice && (
        <div className="roll-midi-notice" role="status" aria-live="polite">
          <span>{t('Web MIDI 需使用桌面端或 Android 版 Chrome，普通瀑布回放不受影响。')}</span>
        </div>
      )}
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
