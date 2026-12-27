import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from './arpeggio';
import { scoreToPerformanceTime } from './performanceClock';

type Hand = 'left' | 'right';
export type MeasureTime = { start: number; end: number; scoreStart: number; scoreEnd: number };
export type MeasureTickSpan = { startTick: number; endTick: number };
export interface BeatPoint {
  /** Performed timestamp in seconds (warped via scoreToPerformanceTime). */
  time: number;
  /** Written score timestamp in seconds. */
  scoreTime: number;
  /** 1-based bar number. */
  bar: number;
  /** 0-based beat index within the bar (0 = downbeat). */
  beatInBar: number;
  /** Number of beats in the active bar's time signature. */
  beatsPerBar: number;
  /** Local performed beat duration in seconds. */
  beatDuration: number;
  /** True when beatInBar === 0. */
  isDownbeat: boolean;
}
export interface CountInPlan {
  beatsPerBar: number;
  beatDuration: number;
  bars: 1 | 2;
  totalBeats: number;
  startBar: number;
}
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

/**
 * Generate a score-aligned beat grid from MIDI header time signatures, warped onto
 * performed timestamps via scoreToPerformanceTime. Falls back cleanly to a 4/4 grid
 * at the MIDI header default tempo (or 120 BPM) when explicit events are absent.
 */
export function beatGrid(
  midi: Midi,
  notes: Pick<SimpleNote, 'scoreTime' | 's'>[],
  duration: number,
): BeatPoint[] {
  if (!midi?.header) return [];
  const { header } = midi;
  const ppq = Math.max(1, header.ppq || 480);
  const signatures = header.timeSignatures;
  const time = scoreToPerformanceTime(notes);
  const beats: BeatPoint[] = [];

  const durationTicksFromSec = duration > 0 ? Math.ceil(header.secondsToTicks(duration)) : 0;
  const endTick = Math.max(1, midi.durationTicks || 0, durationTicksFromSec);
  const defaultBpm = header.tempos[0]?.bpm && header.tempos[0].bpm > 0 ? header.tempos[0].bpm : 120;
  const fallbackBeatDur = 60 / defaultBpm;

  let tick = 0;
  let sig = 0;
  for (let barIndex = 0; barIndex < 100000 && tick < endTick; barIndex++) {
    while (sig + 1 < signatures.length && signatures[sig + 1].ticks <= tick) sig++;
    const [rawNum, rawDen] = signatures[sig]?.timeSignature ?? [4, 4];
    const num = Math.max(1, Math.round(rawNum || 4));
    const den = Math.max(1, Math.round(rawDen || 4));
    const unit = Math.max(1, (ppq * 4) / den);
    const barEndTick = Math.min(tick + unit * num, signatures[sig + 1]?.ticks ?? Infinity);
    if (barEndTick <= tick) break;

    const barNumber = barIndex + 1;
    const beatsInThisBar = Math.max(1, Math.ceil((barEndTick - tick - 1e-6) / unit));
    for (let beatInBar = 0; beatInBar < beatsInThisBar; beatInBar++) {
      const beatTick = tick + beatInBar * unit;
      if (beatTick >= barEndTick || beatTick >= endTick) break;
      const nextBeatTick = Math.min(beatTick + unit, barEndTick);
      const scoreStart = header.ticksToSeconds(beatTick);
      const scoreEnd = header.ticksToSeconds(nextBeatTick);
      const perfStart = time(scoreStart);
      const perfEnd = time(scoreEnd);
      const perfDelta = perfEnd - perfStart;
      const scoreDelta = scoreEnd - scoreStart;
      const beatDuration = Math.max(
        0.05,
        perfDelta > 1e-4 ? perfDelta : scoreDelta > 1e-4 ? scoreDelta : fallbackBeatDur,
      );
      beats.push({
        time: Math.max(0, perfStart),
        scoreTime: Math.max(0, scoreStart),
        bar: barNumber,
        beatInBar,
        beatsPerBar: num,
        beatDuration,
        isDownbeat: beatInBar === 0,
      });
    }
    tick = barEndTick;
  }

  return beats;
}

/**
 * Compute a 1-bar or 2-bar count-in plan matching the active measure's time signature
 * and local tempo at `startSec`.
 */
export function resolveCountInPlan(
  beats: readonly BeatPoint[],
  startSec: number,
  bars: 1 | 2,
  fallbackBpm = 120,
): CountInPlan {
  const safeFallbackDur = Math.max(0.15, Math.min(2.5, 60 / Math.max(30, Math.min(240, fallbackBpm || 120))));
  if (!beats.length) {
    return {
      beatsPerBar: 4,
      beatDuration: safeFallbackDur,
      bars,
      totalBeats: 4 * bars,
      startBar: 1,
    };
  }
  const target = Math.max(0, startSec);
  let idx = 0;
  for (let i = 0; i < beats.length; i++) {
    if (beats[i].time <= target + 0.02) idx = i;
    else break;
  }
  const anchor = beats[idx];
  const beatsPerBar = Math.max(1, anchor.beatsPerBar || 4);
  const beatDuration = Math.max(0.15, Math.min(2.5, anchor.beatDuration || safeFallbackDur));
  return {
    beatsPerBar,
    beatDuration,
    bars,
    totalBeats: beatsPerBar * bars,
    startBar: anchor.bar,
  };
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
