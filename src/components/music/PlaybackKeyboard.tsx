import { useEffect, useMemo, useRef } from 'react';
import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../../engine/arpeggio';
import { pianoPlayer } from '../../engine/instances';
import { handsFor, pitchName } from '../../engine/scoreStructure';
import { t } from '../../i18n';
import { pianoKeys, whiteKeyCount } from '../pianoKeys';
import { atTime } from '../../engine/followScore';

// Offset the sharps within each group so the exposed backs of C–E and
// F–B are equally wide. Keep the note centers used by the piano roll intact.
const sharpWidth = 0.6;
const sharpOffset = [0, -1 / 6, 0, 1 / 6, 0, 0, -1 / 4, 0, 0, 0, 1 / 4, 0];

function keyboardLayout(midi: Midi, notes: SimpleNote[]) {
  const pitched = notes.filter((n) => n.p >= 21 && n.p <= 108 && n.ch !== 9).sort((a, b) => a.s - b.s);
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
  const keys = pianoKeys.filter((k) => k.center > left && k.center < right);
  return { keys, events, left, width: 100 / (right - left) };
}

const performanceTime = () => pianoPlayer.getCurrentTime();

export function PlaybackKeyboard({
  midi,
  notes,
  clock = performanceTime,
}: {
  midi: Midi;
  notes: SimpleNote[];
  clock?: () => number;
}) {
  const { keys, events, left, width } = useMemo(() => keyboardLayout(midi, notes), [midi, notes]);
  const piano = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elements = new Map(
      [...piano.current!.querySelectorAll<HTMLElement>('[data-pitch]')].map(
        (key) => [Number(key.dataset.pitch), key] as const,
      ),
    );
    const active = new Map<number, string>();
    let frame = 0,
      previous = -1;
    function draw() {
      frame = requestAnimationFrame(draw);
      const time = clock();
      if (time === previous) return;
      previous = time;
      active.clear();
      // A seek may land in the middle of a chord. The running maximum release
      // lets us stop scanning as soon as all earlier voices have ended.
      if (time > 0) {
        for (let i = atTime(events, time); i >= 0 && events[i].latest > time; i--) {
          const event = events[i];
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
    draw();
    return () => cancelAnimationFrame(frame);
  }, [events, clock]);

  return (
    <div className="playback-keyboard" ref={piano} role="img" aria-label={t('随演奏亮起的钢琴键盘')}>
      {keys.map(({ pitch, center, black }) => (
        <span
          key={pitch}
          data-pitch={pitch}
          aria-hidden="true"
          className={black ? 'black' : 'white'}
          style={{
            left: (center - left - (black ? sharpWidth * (0.5 - sharpOffset[pitch % 12]) : 0.5)) * width + '%',
            width: (black ? sharpWidth : 1) * width + '%',
          }}
        >
          {pitch % 12 === 0 && pitch < 108 && pitchName(pitch)}
        </span>
      ))}
    </div>
  );
}
