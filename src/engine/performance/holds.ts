import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../arpeggio';
import { scoreToPerformanceTime } from '../performanceClock';
import type { Pedal, PerformanceMarks } from './types';

// Indices refer to the unfolded attacks, before rolled chords or ornaments
// change their order/count. Keep this sparse plan with saved studio sessions.
export interface WrittenHold {
  index: number;
  pitch: number;
  start: number;
  end: number;
  tied: boolean;
}
export const holdsByScore = new WeakMap<Midi, WrittenHold[]>();
/** Tracks scores whose MusicXML `<metronome>` or LilyPond `\tempo` gave an explicit numeric BPM. */
export const metronomeMidi = new WeakSet<Midi>();
/** Tracks written sustain (CC64) and soft-pedal (CC67) marks parsed from LilyPond text/markup without mutating score MIDI. */
export const writtenPedalsByScore = new WeakMap<Midi, Pedal[]>();

export function indexHolds(score: Midi, marks?: PerformanceMarks) {
  const notes = score.tracks
    .flatMap((track) => track.notes)
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
  const holds: WrittenHold[] = [];
  for (const [index, note] of notes.entries()) {
    const mark = marks?.get(note);
    const tied = !!mark?.tied;
    if (
      !tied &&
      (note.durationTicks < 2 * score.header.ppq || mark?.notation[3] || mark?.graceOrder)
    )
      continue;
    holds.push({ index, pitch: note.midi, start: note.time, end: note.time + note.duration, tied });
  }
  holdsByScore.set(score, holds);
  return holds;
}

// Protect the finger release, independently of pedal strokes. Project the
// written end through the actual performance (including tempo changes and
// rests), not through the tempo at the attack or the next note in the voice.
export function holdWrittenNotes(score: Midi, notes: SimpleNote[]): SimpleNote[] {
  const holds = holdsByScore.get(score) ?? indexHolds(score);
  if (!holds.length || !notes.length) return notes;
  const clock = scoreToPerformanceTime(notes);
  const next = new Map<number, number>();
  let result = notes;
  let cursor = holds.length - 1;
  while (cursor >= 0 && holds[cursor].index >= notes.length) cursor--; // live prefix
  for (let i = notes.length - 1; i >= 0 && cursor >= 0; i--) {
    const n = notes[i];
    const repeat = next.get(n.p);
    next.set(n.p, n.s);
    if (holds[cursor].index !== i) continue;
    const hold = holds[cursor--];
    if (n.p !== hold.pitch || n.scoreTime == null || Math.abs(n.scoreTime - hold.start) > 0.001)
      continue;
    const span = clock(hold.end) - n.s;
    // Leave ordinary long notes some articulation and the same 15 ms
    // clearance before a repeated key that we use for rolled chords.
    const floor = Math.min(span * (hold.tied ? 1 : 0.8), (repeat ?? Infinity) - n.s - 0.015);
    if (floor <= (n.keyDuration ?? n.d)) continue;
    if (result === notes) result = notes.slice();
    // Preserve a separate sustained duration in d when keyDuration is tracked.
    result[i] = { ...n, d: Math.max(n.d, floor) };
    if (n.keyDuration != null) result[i].keyDuration = floor;
  }
  return result;
}
