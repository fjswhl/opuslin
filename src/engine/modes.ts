import { keyNames } from './keyNames';
import type { Interval } from './transpose';

// Fifth offsets are relative to the major key on the same tonic. Harmonic
// and melodic inflections belong to notes, never to the printed signature.
export const modes = {
  major: { scale: [0, 2, 4, 5, 7, 9, 11], fifths: 0 },
  minor: { scale: [0, 2, 3, 5, 7, 8, 10], fifths: -3 },
  harmonic: { scale: [0, 2, 3, 5, 7, 8, 11], fifths: -3 },
  melodic: { scale: [0, 2, 3, 5, 7, 9, 11], fifths: -3 },
  dorian: { scale: [0, 2, 3, 5, 7, 9, 10], fifths: -2 },
  lydian: { scale: [0, 2, 4, 6, 7, 9, 11], fifths: 1 },
  mixolydian: { scale: [0, 2, 4, 5, 7, 9, 10], fifths: -1 },
  phrygian: { scale: [0, 1, 3, 5, 7, 8, 10], fifths: -4 },
  pentatonic: { scale: [0, 2, 4, 7, 9], fifths: 0 },
  minorPentatonic: { scale: [0, 3, 5, 7, 10], fifths: -3 },
};
export type Mode = keyof typeof modes;
export type Arrangement = { mode: Mode; smart: boolean };
export type KeyChoice = { semitones: number; arrangement?: Arrangement };
export function changedKey(value?: KeyChoice) {
  return !!(value?.arrangement || value?.semitones);
}
export function sameChoice(a: KeyChoice, b: KeyChoice) {
  return (
    a.semitones === b.semitones &&
    a.arrangement?.mode === b.arrangement?.mode &&
    a.arrangement?.smart === b.arrangement?.smart
  );
}
export const mod = (x: number, n = 12) => ((x % n) + n) % n;
export function modeSignature(fifths: number, minor: boolean, semitones: number, mode: Mode) {
  const from = fifths + (minor ? 3 : 0);
  const offset = modes[mode].fifths;
  const target = from + semitones * 7;
  // Prefer the original tonic spelling, then the more readable signature.
  const key = keyNames
    .map((_, i) => i - 7)
    .filter((f) => mod(f - offset - target) === 0)
    .sort((a, b) =>
      Math.abs(a - offset - from) === 0
        ? -1
        : Math.abs(b - offset - from) === 0
          ? 1
          : Math.abs(a) - Math.abs(b) || Math.abs(a - offset - from) - Math.abs(b - offset - from),
    )[0];
  const tonicFifths = key - offset;
  const tonic =
    'FCGDAEB'[mod(tonicFifths + 1, 7)] + (tonicFifths < -1 ? 'b' : tonicFifths > 5 ? '#' : '');
  const steps = (target - tonicFifths) / 12;
  return { key, tonic, steps, minor: offset === -3, delta: key - fifths, semitones, known: true };
}
export function targetInterval(by: Interval, arrangement?: Arrangement) {
  if (!arrangement || !by.known) return by;
  return modeSignature(by.key - by.delta, by.minor, by.semitones, arrangement.mode);
}
export function xmlMode(mode: Mode) {
  if (modes[mode].fifths === -3) return 'minor';
  return mode === 'pentatonic' ? 'major' : mode;
}
