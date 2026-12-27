import { useEffect, useMemo, useRef } from 'react';
import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../../engine/arpeggio';
import { pianoPlayer } from '../../engine/instances';
import { handsFor, pitchName } from '../../engine/scoreStructure';
import { useStudioStore } from '../../store/useStudioStore';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { bindKeyboard } from './keyboardInput';
import {
  createKeyboardSurface,
  paintKeyboardDiff,
  paintKeyboardFull,
  SHARP_OFFSET,
  SHARP_WIDTH,
  type KeyPaintState,
  type KeyboardSurface,
} from './keyboardCanvas';
import { pianoKeys, whiteKeyCount } from '../pianoKeys';
import { atTime } from '../../engine/followScore';

function keyboardLayout(midi: Midi, notes: SimpleNote[]) {
  const pitched: SimpleNote[] = [];
  let sorted = true;
  let prevS = -Infinity;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (n.p >= 21 && n.p <= 108 && n.ch !== 9) {
      if (n.s < prevS) sorted = false;
      prevS = n.s;
      pitched.push(n);
    }
  }
  if (!sorted) pitched.sort((a, b) => a.s - b.s);
  const { hand } = handsFor(midi, pitched);
  // Keep a stable four-octave core. Extend it once for the whole piece, so a
  // leap never moves middle C and a black key always has both its neighbours.
  let left = 11,
    right = 41,
    latest = 0;
  const events = pitched.map((n) => {
    const { center } = pianoKeys[n.p - 21];
    left = Math.max(0, Math.min(left, Math.floor(center - 1)));
    right = Math.min(whiteKeyCount, Math.max(right, Math.ceil(center + 1)));
    const end = n.s + Math.min(n.keyDuration ?? n.d, n.d);
    latest = Math.max(latest, end);
    return { start: n.s, end, latest, pitch: n.p, hand: hand.get(n)! };
  });
  return { events, left, right, width: 100 / (right - left) };
}

const performanceTime = () => pianoPlayer.getCurrentTime();

export function PlaybackKeyboard({
  midi,
  notes,
  clock = performanceTime,
  playing,
  subscribe,
}: {
  midi: Midi;
  notes: SimpleNote[];
  clock?: () => number;
  playing?: boolean;
  subscribe?: (listener: () => void) => () => void;
}) {
  const { events, left, right, width } = useMemo(() => keyboardLayout(midi, notes), [midi, notes]);
  const keys = useMemo(
    () => pianoKeys.filter((k) => k.center > left && k.center < right),
    [left, right],
  );
  const piano = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const manualRef = useRef(new Set<number>());
  const paintedRef = useRef(new Map<number, KeyPaintState>());
  const playbackRef = useRef(new Map<number, 'left' | 'right'>());
  const surfaceRef = useRef<KeyboardSurface | null>(null);
  const studioPlaying = useStudioStore((s) => s.isPlaying);
  const handPracticeMode = useStudioStore((s) => s.handPracticeMode);
  const isMultiInstrument = useStudioStore((s) => s.isMultiInstrument);
  const effectiveHandMode = isMultiInstrument ? 'both' : handPracticeMode;
  const handModeRef = useRef(effectiveHandMode);
  handModeRef.current = effectiveHandMode;
  const usesPianoClock = clock === performanceTime;
  const isActive = playing !== undefined ? playing : (!usesPianoClock || studioPlaying);

  // Merge automated playback keys + manual user presses and repaint ONLY changed strips.
  const flushPaint = (forceFull = false) => {
    const canvas = canvasRef.current;
    const surface = surfaceRef.current;
    if (!canvas || !surface) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const mode = handModeRef.current;
    const next = new Map<number, KeyPaintState>();
    for (const [pitch, hand] of playbackRef.current) {
      const muted = (mode === 'lh' && hand === 'right') || (mode === 'rh' && hand === 'left');
      next.set(pitch, muted ? (hand === 'left' ? 'left-muted' : 'right-muted') : hand);
    }
    for (const pitch of manualRef.current) next.set(pitch, 'manual');

    if (forceFull) {
      paintedRef.current = next;
      paintKeyboardFull(ctx, surface, next);
      return;
    }

    const prev = paintedRef.current;
    const changed: number[] = [];
    for (const [pitch, state] of next) {
      if (prev.get(pitch) !== state) changed.push(pitch);
    }
    for (const pitch of prev.keys()) {
      if (!next.has(pitch)) changed.push(pitch);
    }
    if (changed.length === 0) return;

    paintedRef.current = next;
    paintKeyboardDiff(ctx, surface, changed, next);
  };
  const flushPaintRef = useRef(flushPaint);
  flushPaintRef.current = flushPaint;

  useEffect(() => {
    flushPaintRef.current(false);
  }, [effectiveHandMode]);

  // Bind pointer/touch/keyboard input and forward manual presses straight to the canvas.
  useEffect(() => {
    const manual = manualRef.current;
    manual.clear();
    return bindKeyboard(piano.current!, (pitch, pressed) => {
      if (pressed) manual.add(pitch);
      else manual.delete(pitch);
      flushPaintRef.current(false);
    });
  }, [keys]);

  // Bake static unpressed keybed bitmap ONCE on resize or keyboard range change.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rebuild = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) return;
      const dpr = Math.min(typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1, 2);
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      surfaceRef.current = createKeyboardSurface(w, h, dpr, left, right, keys, pitchName);
      flushPaintRef.current(true);
    };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(rebuild) : null;
    observer?.observe(canvas);
    rebuild();
    return () => {
      observer?.disconnect();
    };
  }, [keys, left, right]);

  // Event-driven playback key highlighter: sleeps until exact next note onset/release,
  // zero 60/120fps rAF polling, zero DOM attribute mutations, zero CSS transitions!
  useEffect(() => {
    let timer = 0;
    let previous = -1;

    function clearScheduled() {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
    }

    function syncOnce() {
      clearScheduled();
      if (typeof document !== 'undefined' && document.hidden) return;
      const time = clock();
      const list = eventsRef.current;
      let nextChange = Infinity;
      const changedTime = time !== previous;
      const active = playbackRef.current;
      if (changedTime) {
        previous = time;
        active.clear();
      }
      if (time > 0) {
        const idx = atTime(list, time);
        for (let i = idx; i >= 0 && list[i].latest > time; i--) {
          const ev = list[i];
          if (ev.end > time) {
            if (changedTime && !active.has(ev.pitch)) active.set(ev.pitch, ev.hand);
            if (ev.end < nextChange) nextChange = ev.end;
          }
        }
        const up = list[idx + 1];
        if (up && up.start > time && up.start < nextChange) nextChange = up.start;
      } else if (list.length > 0) {
        nextChange = list[0].start;
      }
      if (changedTime) flushPaintRef.current(false);

      if (!isActive) return;
      const delayMs = Number.isFinite(nextChange)
        ? Math.max(12, Math.min(400, Math.ceil((nextChange - time) * 1000) + 1))
        : 400;
      timer = window.setTimeout(syncOnce, delayMs);
    }

    const onVisibility = () => {
      previous = -1;
      syncOnce();
    };
    syncOnce();
    const unsub = usesPianoClock
      ? pianoPlayer.subscribeClock(syncOnce)
      : (subscribe?.(syncOnce) ?? null);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      unsub?.();
      clearScheduled();
    };
  }, [keys, clock, usesPianoClock, isActive, subscribe]);

  return (
    <div
      className="playback-keyboard"
      ref={piano}
      data-hand-mode={effectiveHandMode}
      role="group"
      aria-label={t('钢琴键盘')}
      aria-description={t('点击或滑动琴键演奏。用左右方向键选音，按空格或回车弹奏。')}
    >
      <canvas ref={canvasRef} className="playback-keyboard-canvas" aria-hidden="true" />
      {keys.map(({ pitch, center, black }) => (
        <Button
          key={pitch}
          type="button"
          variant="ghost"
          tabIndex={pitch === 60 ? 0 : -1}
          data-pitch={pitch}
          aria-label={pitchName(pitch)}
          className={black ? 'black' : 'white'}
          style={{
            left: (center - left - (black ? SHARP_WIDTH * (0.5 - SHARP_OFFSET[pitch % 12]) : 0.5)) * width + '%',
            width: (black ? SHARP_WIDTH : 1) * width + '%',
          }}
        >
          {pitch % 12 === 0 && pitch < 108 && pitchName(pitch)}
        </Button>
      ))}
    </div>
  );
}
