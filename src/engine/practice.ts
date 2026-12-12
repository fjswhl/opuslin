import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from './arpeggio';
import { scoreToPerformanceTime } from './performanceClock';

export type Hand = 'both' | 'left' | 'right';
export type MeasureTime = { start: number; end: number; scoreStart: number; scoreEnd: number };
export type Beat = { time: number; down: boolean };
export interface PlaybackWindow {
  from: number;
  to: number;
  rate: number;
  repeat: boolean;
  step: number;
  beats: Beat[];
  include?: (note: SimpleNote) => boolean;
  onRepeat?: (rate: number) => void;
}

// MusicXML can encode two staves in one track. Preserve that information
// separately, without changing a track's exported notes or instrument.
export const staffByMidi = new WeakMap<Midi, Map<string, number>>();
export function handsFor(midi: Midi, notes: SimpleNote[]) {
  const tracks = midi.tracks.filter((track) => track.notes.length && track.channel !== 9);
  const staves = staffByMidi.get(midi);
  const useStaff = staves && Array.from(staves.values()).includes(2);
  const split = new Map<string, Hand>();
  const average = (i: number) =>
    tracks[i].notes.reduce((total, n) => total + n.midi, 0) / tracks[i].notes.length;
  const upper = tracks.length === 2 && average(1) > average(0) ? 1 : 0;
  const separate = tracks.length === 2 && Math.abs(average(0) - average(1)) > 3;
  for (const [i, track] of tracks.entries())
    for (const n of track.notes) {
      const key = n.ticks + '/' + n.midi;
      const staff = useStaff && staves.get(key);
      if (staff) split.set(key, staff === 2 ? 'left' : 'right');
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

export function measureGrid(
  midi: Midi,
  notes: Pick<SimpleNote, 'scoreTime' | 's'>[],
  duration: number,
  printed?: MeasureTime[],
) {
  const { header } = midi;
  const signatures = header.timeSignatures;
  const time = scoreToPerformanceTime(notes);
  const bars: MeasureTime[] = [];
  const beats: Beat[] = [];
  let tick = 0,
    sig = 0;
  const endTick = Math.max(1, midi.durationTicks);
  // Prefer actual engraving boundaries (upbeats, repeats, irregular measures).
  // The MIDI grid is immediately available while the page is being engraved.
  for (let i = 0; i < 100000 && (printed?.length ? i < printed.length : tick < endTick); i++) {
    const measure = printed?.[i];
    if (measure) tick = header.secondsToTicks(measure.scoreStart);
    while (sig + 1 < signatures.length && signatures[sig + 1].ticks <= tick) sig++;
    const [num, den] = signatures[sig]?.timeSignature ?? [4, 4];
    const unit = Math.max(1, (header.ppq * 4) / (den || 4));
    const next = measure
      ? header.secondsToTicks(measure.scoreEnd)
      : Math.min(tick + unit * (num || 4), signatures[sig + 1]?.ticks ?? Infinity);
    if (next <= tick && !measure) break;
    const scoreStart = measure?.scoreStart ?? header.ticksToSeconds(tick);
    const scoreEnd = measure?.scoreEnd ?? header.ticksToSeconds(next);
    const start = time(scoreStart);
    const stride = den === 8 && num > 3 && num % 3 === 0 ? unit * 3 : unit;
    for (let b = tick; b < next - 0.01 && b - tick < stride * 128; b += stride) {
      const at = time(header.ticksToSeconds(Math.round(b)));
      if (at < duration) beats.push({ time: at, down: b === tick });
    }
    const end = time(scoreEnd);
    bars.push(measure ?? { scoreStart, scoreEnd, start, end: Math.min(duration, end) });
    tick = next;
  }
  if (bars.length) bars[bars.length - 1] = { ...bars[bars.length - 1], end: duration };
  return { bars, beats };
}

export const pitchName = (p: number) =>
  ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][p % 12] + (Math.floor(p / 12) - 1);
