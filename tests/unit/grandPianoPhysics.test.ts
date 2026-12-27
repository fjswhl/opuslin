import { describe, expect, it } from 'vitest';
import {
  GrandPianoPhysics,
  MIN_MIDI,
  prepareGrandTimeline,
  sympatheticHarmonicMode,
} from '@/components/grandPiano/stringPhysics';
import { UNDAMPED_TREBLE_MIDI } from '@/engine/performance/playback';
import type { SimpleNote } from '@/engine/arpeggio';

describe('GrandPianoPhysics & Steinway sympathetic resonance', () => {
  it('computes accurate standing-wave harmonic modes for lower and upper sympathetic strings', () => {
    // Upper note C4 (60) exciting open lower bass C3 (48) -> 2nd harmonic
    expect(sympatheticHarmonicMode(60, 48)).toBe(2);
    // Upper note G4 (67) exciting open lower bass C3 (48) -> 3rd harmonic (12th)
    expect(sympatheticHarmonicMode(67, 48)).toBe(3);
    // Upper note C5 (72) exciting open lower bass C3 (48) -> 4th harmonic (2 octaves)
    expect(sympatheticHarmonicMode(72, 48)).toBe(4);
    // Lower bass C3 (48) exciting open upper C4 (60) -> fundamental
    expect(sympatheticHarmonicMode(48, 60)).toBe(1);
  });

  it('excites sympathetic resonance on held bass strings when higher consonant notes strike', () => {
    const physics = new GrandPianoPhysics();
    // Hold low C2 (MIDI 36) silently / gently
    physics.triggerManualNote(36, 0.25, 'key', true);
    // Let direct strike settle while key stays held
    for (let i = 0; i < 60; i++) physics.step(0, 0.05, false, true);

    // Strike C3 (MIDI 48, octave above) -> must sympathetically excite open bass string C2!
    physics.triggerManualNote(48, 0.9, 'key', true);
    for (let i = 0; i < 6; i++) physics.step(0, 0.02, false, true);

    const bassIdx = 36 - MIN_MIDI;
    expect(physics.sympEnergy[bassIdx]).toBeGreaterThan(0.35);
    expect(physics.harmonicMode[bassIdx]).toBe(2);
    expect(physics.damperLift[bassIdx]).toBeGreaterThan(0.9);
  });

  it('keeps top treble F6..C8 physically undamped while lifting lower dampers under sustain pedal', () => {
    const physics = new GrandPianoPhysics();
    const midIdx = 60 - MIN_MIDI;
    const topIdx = UNDAMPED_TREBLE_MIDI - MIN_MIDI;

    expect(physics.damperLift[midIdx]).toBe(0);
    expect(physics.damperLift[topIdx]).toBe(1);

    physics.setManualSustain(true);
    for (let i = 0; i < 15; i++) physics.step(0, 0.02, false, true);
    expect(physics.sustainDepth).toBeGreaterThan(0.95);
    expect(physics.damperLift[midIdx]).toBeGreaterThan(0.95);

    // Striking middle C4 (60) under sustain lights up both C3 (48) and C5 (72) sympathetically
    physics.triggerManualNote(60, 0.9, 'key', true);
    for (let i = 0; i < 8; i++) physics.step(0, 0.02, false, true);
    expect(physics.sympEnergy[48 - MIN_MIDI]).toBeGreaterThan(0.3);
    expect(physics.sympEnergy[72 - MIN_MIDI]).toBeGreaterThan(0.3);

    // Releasing sustain pedal drops dampers and damps ringing energy cleanly
    physics.releaseManualNote(60);
    physics.setManualSustain(false);
    for (let i = 0; i < 25; i++) physics.step(0, 0.03, false, true);
    expect(physics.damperLift[midIdx]).toBeLessThan(0.05);
    expect(physics.damperLift[topIdx]).toBe(1);
    expect(physics.sympEnergy[48 - MIN_MIDI]).toBeLessThan(0.05);
  });

  it('derives sustain spans from pedal-extended notes and syncs cleanly across seeks', () => {
    const notes: SimpleNote[] = [
      { p: 36, s: 0.2, d: 2.0, keyDuration: 0.3, v: 90, ch: 0 },
      { p: 60, s: 0.6, d: 1.6, keyDuration: 0.4, v: 85, ch: 0 },
      { p: 67, s: 1.0, d: 1.2, keyDuration: 0.4, v: 82, ch: 0 },
    ];
    const timeline = prepareGrandTimeline(null, notes);
    expect(timeline.sustainSpans.length).toBe(1);
    expect(timeline.sustainSpans[0][0]).toBeCloseTo(0.5, 2);
    expect(timeline.sustainSpans[0][1]).toBeCloseTo(2.2, 2);

    const physics = new GrandPianoPhysics();
    physics.setTimeline(timeline);

    // Advance monotonically across the three strikes
    for (let t = 0; t <= 1.1; t += 0.02) {
      physics.step(t, 0.02, true, true);
    }
    expect(physics.isSustainDown()).toBe(true);
    expect(physics.strikeEnergy[67 - MIN_MIDI]).toBeGreaterThan(0.5);
    expect(physics.activeStruckCount).toBeGreaterThan(0);

    // Seek backwards cleanly resets future strikes
    physics.step(0.05, 0.02, false, true);
    expect(physics.isSustainDown()).toBe(false);
  });

  it('lets a plucked string ring undamped without sustain or hammer strike', () => {
    const physics = new GrandPianoPhysics();
    const midC = 60;
    const idx = midC - MIN_MIDI;

    physics.triggerManualNote(midC, 0.9, 'pluck', true);
    expect(physics.hammerPos[idx]).toBe(0);

    // Step for 0.6s — a damped string (~90ms tau) would decay below 0.01,
    // whereas an undamped plucked string keeps ringing with its damper lifted.
    for (let i = 0; i < 30; i++) {
      physics.step(0, 0.02, false, true);
    }

    expect(physics.damperLift[idx]).toBeGreaterThan(0.95);
    expect(physics.strikeEnergy[idx]).toBeGreaterThan(0.6);
    expect(physics.activeStruckCount).toBe(1);
  });
});
