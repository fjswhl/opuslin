import type { Midi } from '@tonejs/midi';
import { keyNames } from './keyNames';

const minorNames = [
  'Ab',
  'Eb',
  'Bb',
  'F',
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'C#',
  'G#',
  'D#',
  'A#',
];

// A signed interval is measured from the source every time. Pick a single
// spelling for the whole piece, including subsequent key changes.
export function interval(midi: Midi, semitones: number) {
  const signatures = midi.header.keySignatures;
  const fifths = signatures.map((s) => keyNames.indexOf(s.key) - 7);
  const initial = fifths[0] ?? 0;
  const minor = signatures[0]?.scale === 'minor';
  const candidates = [];
  for (let change = -14; change <= 14; change++) {
    if ((7 * semitones - change) % 12) continue;
    if (Math.abs(initial + change) > 7 || fifths.some((f) => Math.abs(f + change) > 7)) continue;
    candidates.push(change);
  }
  const delta =
    semitones % 12 === 0
      ? 0
      : candidates.sort(
          (a, b) => Math.abs(initial + a) - Math.abs(initial + b) || Math.abs(a) - Math.abs(b),
        )[0];
  if (delta === undefined) return null;
  const key = initial + delta;
  const tonic = (minor ? minorNames : keyNames)[7 + key];
  return {
    delta,
    steps: (semitones * 7 - delta) / 12,
    semitones,
    key,
    minor,
    tonic,
    known: !!signatures.length && !!tonic,
  };
}
export type Interval = NonNullable<ReturnType<typeof interval>>;
