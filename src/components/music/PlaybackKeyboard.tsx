import { useEffect, useMemo, useRef } from 'react';
import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../../engine/arpeggio';
import { pianoPlayer } from '../../engine/instances';
import { handsFor, pitchName } from '../../engine/scoreStructure';
import { useStudioStore } from '../../store/useStudioStore';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { bindKeyboard } from './keyboardInput';
import { pianoKeys, whiteKeyCount } from '../pianoKeys';
import { atTime } from '../../engine/followScore';

// Offset the sharps within each group so the exposed backs of C–E and
// F–B are equally wide. Keep the note centers used by the piano roll intact.
const sharpWidth = 0.6;
const sharpOffset = [0, -1 / 6, 0, 1 / 6, 0, 0, -1 / 4, 0, 0, 0, 1 / 4, 0];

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
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const studioPlaying = useStudioStore((s) => s.isPlaying);
  const liveActive = useStudioStore((s) => s.liveActive);
  const usesPianoClock = clock === performanceTime;
  const isActive = playing !== undefined ? playing : (!usesPianoClock || studioPlaying || liveActive);

  useEffect(() => bindKeyboard(piano.current!), [keys]);

  useEffect(() => {
    const elements = new Map(
      [...piano.current!.querySelectorAll<HTMLElement>('[data-pitch]')].map(
        (key) => [Number(key.dataset.pitch), key] as const,
      ),
    );
    const active = new Map<number, string>();
    let frame = 0,
      previous = -1;
    function syncOnce() {
      const time = clock();
      if (time === previous) return;
      previous = time;
      const list = eventsRef.current;
      active.clear();
      // A seek may land in the middle of a chord. The running maximum release
      // lets us stop scanning as soon as all earlier voices have ended.
      if (time > 0) {
        for (let i = atTime(list, time); i >= 0 && list[i].latest > time; i--) {
          const event = list[i];
          if (event.end > time && !active.has(event.pitch)) active.set(event.pitch, event.hand);
        }
      }
      for (const [pitch, key] of elements) {
        const side = active.get(pitch);
        if (side === key.dataset.hand) continue;
        if (side) key.dataset.hand = side;
        else delete key.dataset.hand;
      }
    }
    function draw() {
      syncOnce();
      frame = requestAnimationFrame(draw);
    }
    syncOnce();
    const unsub = usesPianoClock
      ? pianoPlayer.subscribeClock(syncOnce)
      : (subscribe?.(syncOnce) ?? null);
    if (isActive) {
      frame = requestAnimationFrame(draw);
    }
    return () => {
      unsub?.();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [keys, clock, usesPianoClock, isActive, subscribe]);

  return (
    <div
      className="playback-keyboard"
      ref={piano}
      role="group"
      aria-label={t('钢琴键盘')}
      aria-description={t('点击或滑动琴键演奏。用左右方向键选音，按空格或回车弹奏。')}
    >
      {keys.map(({ pitch, center, black }) => (
        <Button
          key={pitch}
          type="button"
          variant="ghost"
          tabIndex={pitch === 60 ? 0 : -1}
          data-pitch={pitch}
          aria-label={pitchName(pitch)}
          className={
            black
              ? 'black transition-transform duration-75 ease-out'
              : 'white transition-transform duration-75 ease-out'
          }
          style={{
            left: (center - left - (black ? sharpWidth * (0.5 - sharpOffset[pitch % 12]) : 0.5)) * width + '%',
            width: (black ? sharpWidth : 1) * width + '%',
          }}
        >
          {pitch % 12 === 0 && pitch < 108 && pitchName(pitch)}
        </Button>
      ))}
    </div>
  );
}
