import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import {
  buildMetronomeGrid,
  buildPracticePlayback,
  clampTempoPct,
  extractPracticeTrack,
  meterAtScoreTime,
  meterPulse,
  resolveLoopSpan,
  type PracticeTimeline,
} from '@/engine/standPractice';
import { ScoreAlignmentEngine } from '@/engine/scoreFollow/alignmentEngine';
import { compileScoreForFollow } from '@/engine/scoreFollow/scoreModel';

function makeTwoHandMidi(): Midi {
  const midi = new Midi();
  midi.header.setTempo(120);
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] });

  const rh = midi.addTrack();
  rh.addNote({ midi: 72, time: 0, duration: 0.5, velocity: 0.8 });
  rh.addNote({ midi: 76, time: 0.5, duration: 0.5, velocity: 0.75 });
  rh.addNote({ midi: 79, time: 1.0, duration: 1.0, velocity: 0.85 });

  const lh = midi.addTrack();
  lh.addNote({ midi: 48, time: 0, duration: 1.0, velocity: 0.7 });
  lh.addNote({ midi: 55, time: 1.0, duration: 1.0, velocity: 0.7 });
  lh.addCC({ number: 64, time: 0, value: 1 });
  lh.addCC({ number: 64, time: 1.9, value: 0 });
  return midi;
}

function makeSingleTrackPianoMidi(): Midi {
  const midi = new Midi();
  midi.header.setTempo(120);
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] });
  const track = midi.addTrack();
  // Distinct bass (C3, G2) and treble (C5, E5, G5) notes on one track
  track.addNote({ midi: 48, time: 0, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 72, time: 0, duration: 0.5, velocity: 0.8 });
  track.addNote({ midi: 43, time: 0.5, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 76, time: 0.5, duration: 0.5, velocity: 0.8 });
  track.addNote({ midi: 48, time: 1.0, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 79, time: 1.0, duration: 0.5, velocity: 0.8 });
  return midi;
}

function makeFakeTimeline(bars: Array<{ num: number; start: number; end: number }>): PracticeTimeline {
  return bars.map((b, idx) => ({
    bar: {
      moment: idx,
      end: idx + 1,
      number: b.num,
      left: 0,
      right: 100,
      row: Math.floor(idx / 4),
    },
    scoreStart: b.start,
    scoreEnd: b.end,
    start: b.start,
    end: b.end,
    cues: [],
    pass: 0,
    nextRowIndex: -1,
  }));
}

describe('standPractice engine', () => {
  it('clamps tempo percentage to 50%–150%', () => {
    expect(clampTempoPct(20)).toBe(50);
    expect(clampTempoPct(75)).toBe(75);
    expect(clampTempoPct(220)).toBe(150);
    expect(clampTempoPct(Number.NaN)).toBe(100);
  });

  it('extracts two-track MIDI with exact RH/LH separation and scales tempo without altering pitch', () => {
    const midi = makeTwoHandMidi();
    const track = extractPracticeTrack(midi);

    expect(track.handsEstimated).toBe(false);
    expect(track.hasLeftHand).toBe(true);
    expect(track.hasRightHand).toBe(true);
    expect(track.notes).toHaveLength(5);

    const pbSlow = buildPracticePlayback(track, 50, 'both');
    expect(pbSlow.tempoScale).toBe(2);
    expect(pbSlow.notes.map((n) => n.p)).toEqual(track.notes.map((n) => n.p));
    expect(pbSlow.notes[0].s).toBeCloseTo(0, 5);
    expect(pbSlow.notes[pbSlow.notes.length - 1].s).toBeCloseTo(2.0, 5);
    expect(pbSlow.pedals[1].time).toBeCloseTo(3.8, 5);

    const pbFast = buildPracticePlayback(track, 150, 'both');
    expect(pbFast.tempoScale).toBeCloseTo(100 / 150, 5);
    expect(pbFast.notes.map((n) => n.p)).toEqual(track.notes.map((n) => n.p));

    const pbRh = buildPracticePlayback(track, 100, 'rh');
    expect(pbRh.notes.every((n) => n.p >= 72)).toBe(true);
    expect(pbRh.notes).toHaveLength(3);

    const pbLh = buildPracticePlayback(track, 100, 'lh');
    expect(pbLh.notes.every((n) => n.p <= 55)).toBe(true);
    expect(pbLh.notes).toHaveLength(2);
  });

  it('splits single-track solo piano MIDI via splitSingleTrackPianoMidi and flags handsEstimated', () => {
    const midi = makeSingleTrackPianoMidi();
    const track = extractPracticeTrack(midi);

    expect(track.handsEstimated).toBe(true);
    expect(track.hasLeftHand).toBe(true);
    expect(track.hasRightHand).toBe(true);

    const rh = buildPracticePlayback(track, 100, 'rh');
    const lh = buildPracticePlayback(track, 100, 'lh');
    expect(rh.notes.every((n) => n.p >= 72)).toBe(true);
    expect(lh.notes.every((n) => n.p <= 48)).toBe(true);
  });

  it('resolves A-B loop spans accurately including reversed inputs and repeated sections', () => {
    // Repeat structure: bars 1, 2, 3, 4, then repeat bars 1, 2, 3, 4, then bar 5
    const timeline = makeFakeTimeline([
      { num: 1, start: 0, end: 2 },
      { num: 2, start: 2, end: 4 },
      { num: 3, start: 4, end: 6 },
      { num: 4, start: 6, end: 8 },
      { num: 1, start: 8, end: 10 },
      { num: 2, start: 10, end: 12 },
      { num: 3, start: 12, end: 14 },
      { num: 4, start: 14, end: 16 },
      { num: 5, start: 16, end: 18 },
    ]);

    const reversed = resolveLoopSpan(timeline, 3, 2, 1);
    expect(reversed).toEqual({
      startBar: 2,
      endBar: 3,
      startSec: 2,
      endSec: 6,
      startIndex: 1,
      endIndex: 2,
    });

    const singleBar = resolveLoopSpan(timeline, 5, 5, 5);
    expect(singleBar).toMatchObject({ startBar: 5, endBar: 5, startSec: 16, endSec: 18 });
  });

  it('builds a time-signature-aligned metronome beat grid across meter changes (4/4 -> 3/4 -> 6/8)', () => {
    const midi = new Midi();
    midi.header.setTempo(120); // 0.5s per quarter note
    const ppq = midi.header.ppq;
    midi.header.timeSignatures.push(
      { ticks: 0, timeSignature: [4, 4] },
      { ticks: ppq * 4, timeSignature: [3, 4] },
      { ticks: ppq * 7, timeSignature: [6, 8] },
    );
    const t0 = midi.addTrack();
    t0.addNote({ midi: 60, ticks: 0, durationTicks: ppq * 10, velocity: 0.8 });

    const timeline = makeFakeTimeline([
      { num: 1, start: 0, end: 2.0 },     // 4/4: 4 beats of 0.5s
      { num: 2, start: 2.0, end: 3.5 },   // 3/4: 3 beats of 0.5s
      { num: 3, start: 3.5, end: 5.0 },   // 6/8: 2 dotted-quarter beats of 0.75s
    ]);

    expect(meterPulse(6, 8)).toEqual({ beatsPerBar: 2, beatQuarters: 1.5 });
    const grid = buildMetronomeGrid(midi, timeline);

    const bar1 = grid.filter((b) => b.barNumber === 1);
    const bar2 = grid.filter((b) => b.barNumber === 2);
    const bar3 = grid.filter((b) => b.barNumber === 3);

    expect(bar1).toHaveLength(4);
    expect(bar1[0].isDownbeat).toBe(true);
    expect(bar1[1].isDownbeat).toBe(false);

    expect(bar2).toHaveLength(3);
    expect(bar2[0].isDownbeat).toBe(true);
    expect(bar2[0].scoreSec).toBeCloseTo(2.0, 3);

    expect(bar3).toHaveLength(2);
    expect(bar3[0].isDownbeat).toBe(true);
    expect(bar3[0].beatsPerBar).toBe(2);
    expect(bar3[0].beatDurationSec).toBeCloseTo(0.75, 3);

    expect(meterAtScoreTime(midi, grid, 3.6).beatsPerBar).toBe(2);
    expect(meterAtScoreTime(midi, grid, 2.1).beatsPerBar).toBe(3);
  });

  it('allows updating handMode dynamically on ScoreAlignmentEngine', () => {
    const midi = makeTwoHandMidi();
    const timeline = makeFakeTimeline([{ num: 1, start: 0, end: 2 }]);
    const compiled = compileScoreForFollow(midi, timeline);
    const engine = new ScoreAlignmentEngine(compiled, 'both');

    expect(() => engine.setHandMode('lh')).not.toThrow();
    expect(() => engine.setHandMode('rh')).not.toThrow();
    expect(() => engine.setHandMode('both')).not.toThrow();
  });
});
