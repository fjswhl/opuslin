import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from './arpeggio';
import { scoreToPerformanceTime } from './performanceClock';
import type { HandPracticeMode } from './scoreFollow/types';

export type Hand = 'left' | 'right';
export type MeasureTime = { start: number; end: number; scoreStart: number; scoreEnd: number };
export type MeasureTickSpan = { startTick: number; endTick: number };
// MusicXML can encode two staves in one track. Preserve that information
// separately, without changing a track's exported notes or instrument.
export const staffByMidi = new WeakMap<Midi, Map<string, number>>();
// Preserve exact played-measure MIDI tick spans so followTimeline stays locked
// to every barline even on dense tuplets, cadenzas or irregular measures.
export const measureTicksByMidi = new WeakMap<Midi, MeasureTickSpan[]>();
export function handsFor(midi: Midi, notes: SimpleNote[]) {
  const tracks = midi.tracks.filter((track) => track.notes.length && track.channel !== 9);
  const staves = staffByMidi.get(midi);
  const useStaff = staves && Array.from(staves.values()).some((staff) => staff >= 2);
  const split = new Map<string, Hand>();
  const average = (i: number) =>
    tracks[i].notes.reduce((total, n) => total + n.midi, 0) / tracks[i].notes.length;
  const upper = tracks.length === 2 && average(1) > average(0) ? 1 : 0;
  const separate = tracks.length === 2 && Math.abs(average(0) - average(1)) > 3;
  for (const [i, track] of tracks.entries())
    for (const n of track.notes) {
      const key = n.ticks + '/' + n.midi;
      const staff = useStaff && staves.get(key);
      if (staff) split.set(key, staff >= 2 ? 'left' : 'right');
      else if (separate) split.set(key, i === upper ? 'right' : 'left');
    }
  const hand = new Map<SimpleNote, Hand>();
  let estimated = false;
  for (const n of notes) {
    const hit = split.get(midi.header.secondsToTicks(n.scoreTime ?? n.s) + '/' + n.p);
    if (!hit) estimated = true;
    hand.set(n, hit ?? (n.p < 60 ? 'left' : 'right'));
  }
  return { hand, estimated };
}

export function isNoteAllowedForHand(
  note: Pick<SimpleNote, 'p' | 'hand' | 'ch'>,
  handMode: HandPracticeMode,
): boolean {
  if (handMode === 'both') return true;
  const hand: Hand = note.hand ?? (note.p < 60 ? 'left' : 'right');
  return handMode === 'lh' ? hand === 'left' : hand === 'right';
}

export function annotatePlaybackHands(
  midi: Midi | null,
  notes: SimpleNote[],
  isMultiInstrument = false,
): SimpleNote[] {
  if (isMultiInstrument || !midi || notes.length === 0) return notes;
  const { hand } = handsFor(midi, notes);
  return notes.map((n) => ({
    ...n,
    hand: hand.get(n) ?? (n.p < 60 ? 'left' : 'right'),
  }));
}

export function measureGrid(
  midi: Midi,
  notes: Pick<SimpleNote, 'scoreTime' | 's'>[],
  duration: number,
  printed?: MeasureTime[],
) {
  // The printed timeline already accounts for upbeats, repeats and tempo changes.
  if (printed?.length) return printed;
  const { header } = midi;
  const signatures = header.timeSignatures;
  const time = scoreToPerformanceTime(notes);
  const bars: MeasureTime[] = [];
  let tick = 0,
    sig = 0;
  const endTick = Math.max(1, midi.durationTicks);
  // Fall back to the MIDI grid while engraving and during transcription edits.
  for (let i = 0; i < 100000 && tick < endTick; i++) {
    while (sig + 1 < signatures.length && signatures[sig + 1].ticks <= tick) sig++;
    const [num, den] = signatures[sig]?.timeSignature ?? [4, 4];
    const unit = Math.max(1, (header.ppq * 4) / (den || 4));
    const next = Math.min(tick + unit * (num || 4), signatures[sig + 1]?.ticks ?? Infinity);
    if (next <= tick) break;
    const scoreStart = header.ticksToSeconds(tick);
    const scoreEnd = header.ticksToSeconds(next);
    bars.push({ scoreStart, scoreEnd, start: time(scoreStart), end: Math.min(duration, time(scoreEnd)) });
    tick = next;
  }
  if (bars.length) bars[bars.length - 1] = { ...bars[bars.length - 1], end: duration };
  return bars;
}

export function resolveMeasureStartTime(
  measureNumber: number,
  bars: readonly Pick<MeasureTime, 'scoreStart'>[],
): number | undefined {
  if (!Number.isFinite(measureNumber) || measureNumber < 1 || !bars.length) return undefined;
  const index = Math.min(bars.length - 1, Math.max(0, Math.floor(measureNumber) - 1));
  return bars[index]?.scoreStart;
}

export const pitchName = (p: number) =>
  ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][p % 12] + (Math.floor(p / 12) - 1);
