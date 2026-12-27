import { describe, expect, it } from 'vitest';
import { Midi } from '@tonejs/midi';
import {
  SympatheticResonanceEngine,
  applyOfflineSympatheticResonance,
  buildOfflineResonanceEvents,
  pianoPartialFreq,
} from '../../src/engine/sympatheticResonance';
import type { SimpleNote } from '../../src/engine/arpeggio';
import type { PedalDepthEvent } from '../../src/engine/performance/playback';
import { interpret, naturalStyle, timeChange } from '../../src/engine/performance/interpretation';
import type { Performance, TempoAnchor } from '../../src/engine/performance/types';

function makeTwoHandMidi(): Midi {
  const midi = new Midi();
  const rh = midi.addTrack();
  rh.addNote({ midi: 76, time: 0, duration: 0.5, velocity: 0.68 }); // RH melody E5
  rh.addNote({ midi: 64, time: 0, duration: 0.5, velocity: 0.55 }); // RH inner E4
  rh.addNote({ midi: 79, time: 0.5, duration: 0.5, velocity: 0.72 }); // RH melody G5
  const lh = midi.addTrack();
  lh.addNote({ midi: 48, time: 0, duration: 0.5, velocity: 0.6 }); // LH bass C3
  lh.addNote({ midi: 55, time: 0.5, duration: 0.5, velocity: 0.58 }); // LH accomp G3
  return midi;
}

describe('SympatheticResonanceEngine v2', () => {
  it('computes stretched concert-grand inharmonicity frequencies', () => {
    const f1 = pianoPartialFreq(69, 1);
    const f2 = pianoPartialFreq(69, 2);
    expect(f1).toBeGreaterThan(440);
    expect(f2).toBeGreaterThan(2 * f1);
  });

  it('keeps pedal-sustained strings sympathetically coupled after key release', () => {
    const sr = 48000;
    const render = (withPedal: boolean) => {
      const eng = new SympatheticResonanceEngine(sr, 36);
      eng.setPedal(withPedal);
      eng.noteOn(36, 96); // C2 bass
      eng.noteOff(36); // Finger lifts while pedal stays down (when withPedal=true)
      eng.noteOn(60, 88); // C4 melody (2 octaves above open C2!)
      eng.noteOn(67, 84); // G4 (19th above open C2!)

      const dryL = new Float32Array(128);
      const dryR = new Float32Array(128);
      let wetSq = 0;
      const fC4 = pianoPartialFreq(60, 1);
      const fG4 = pianoPartialFreq(67, 1);
      for (let blk = 0; blk < 60; blk++) {
        for (let i = 0; i < 128; i++) {
          const t = (blk * 128 + i) / sr;
          const env = Math.exp(-t * 2.5);
          const s =
            0.25 * env * (Math.sin(2 * Math.PI * fC4 * t) + 0.7 * Math.sin(2 * Math.PI * fG4 * t));
          dryL[i] = s;
          dryR[i] = s;
        }
        const L = dryL.slice();
        const R = dryR.slice();
        eng.mixInto(L, R, 128, 0.55);
        for (let i = 0; i < 128; i++) {
          expect(Number.isFinite(L[i])).toBe(true);
          expect(Number.isFinite(R[i])).toBe(true);
          const wL = L[i] - dryL[i];
          const wR = R[i] - dryR[i];
          wetSq += 0.5 * (wL * wL + wR * wR);
        }
      }
      return Math.sqrt(wetSq / (60 * 128));
    };

    const pedaledWet = render(true);
    const dryWet = render(false);
    expect(pedaledWet).toBeGreaterThan(dryWet * 1.8);
    expect(pedaledWet).toBeGreaterThan(0.002);
    expect(pedaledWet).toBeLessThan(0.15);
  });

  it('applies linear Una Corda velvet softening even when resonanceAmount is 0', () => {
    const sr = 48000;
    const eng = new SympatheticResonanceEngine(sr, 24);
    eng.noteOn(72, 60, true);
    expect(eng.hasUnaCordaActive).toBe(true);
    const L = new Float32Array(128);
    const R = new Float32Array(128);
    let diff = 0;
    for (let blk = 0; blk < 20; blk++) {
      for (let i = 0; i < 128; i++) {
        const s = 0.2 * Math.sin((2 * Math.PI * 6500 * (blk * 128 + i)) / sr);
        L[i] = s;
        R[i] = s;
      }
      const before = L.slice();
      eng.mixInto(L, R, 128, 0);
      for (let i = 0; i < 128; i++) diff += Math.abs(L[i] - before[i]);
    }
    expect(diff).toBeGreaterThan(0.1);
  });

  it('scales sympathetic resonance smoothly with continuous half-pedal depth and catches bass across brief flutter lifts', () => {
    const sr = 48000;
    const measureDepth = (depth: number) => {
      const eng = new SympatheticResonanceEngine(sr, 36);
      eng.setPedalDepth(depth);
      eng.noteOn(36, 94); // C2 bass
      eng.noteOff(36);
      eng.noteOn(60, 88); // C4 (2 octaves above C2)
      const f = pianoPartialFreq(60, 1);
      const L = new Float32Array(128);
      const R = new Float32Array(128);
      let wetSq = 0;
      for (let blk = 0; blk < 60; blk++) {
        for (let i = 0; i < 128; i++) {
          const t = (blk * 128 + i) / sr;
          const s = 0.25 * Math.exp(-t * 2.5) * Math.sin(2 * Math.PI * f * t);
          L[i] = s;
          R[i] = s;
        }
        const dryL = L.slice();
        eng.mixInto(L, R, 128, 0.55);
        for (let i = 0; i < 128; i++) {
          const w = L[i] - dryL[i];
          wetSq += w * w;
        }
      }
      return Math.sqrt(wetSq / (60 * 128));
    };

    const dry = measureDepth(0.0);
    const half = measureDepth(0.5);
    const full = measureDepth(1.0);
    expect(half).toBeGreaterThan(dry * 1.15);
    expect(full).toBeGreaterThan(half * 1.15);

    // Flutter-pedal catch: 55 ms lift catches bass C2 resonance while 400 ms lift clears it
    const runFlutter = (gapMs: number) => {
      const eng = new SympatheticResonanceEngine(sr, 36);
      const L = new Float32Array(128);
      const R = new Float32Array(128);
      eng.setPedalDepth(1.0);
      eng.noteOn(36, 98);
      eng.noteOff(36);
      eng.setPedalDepth(0.0);
      const gapBlocks = Math.round(((gapMs / 1000) * sr) / 128);
      for (let b = 0; b < gapBlocks; b++) {
        L.fill(0);
        R.fill(0);
        eng.mixInto(L, R, 128, 0.55);
      }
      eng.setPedalDepth(1.0); // Catch!
      eng.noteOn(60, 88); // Should couple to C2 if C2 survived the flutter!
      const f = pianoPartialFreq(60, 1);
      let wetSq = 0;
      for (let blk = 0; blk < 40; blk++) {
        for (let i = 0; i < 128; i++) {
          const t = (blk * 128 + i) / sr;
          const s = 0.25 * Math.exp(-t * 2.5) * Math.sin(2 * Math.PI * f * t);
          L[i] = s;
          R[i] = s;
        }
        const dryL = L.slice();
        eng.mixInto(L, R, 128, 0.55);
        for (let i = 0; i < 128; i++) {
          const w = L[i] - dryL[i];
          wetSq += w * w;
        }
      }
      return Math.sqrt(wetSq / (40 * 128));
    };

    expect(runFlutter(55)).toBeGreaterThan(runFlutter(400) * 1.12);
  });

  it('produces stronger damper-felt settle on short energetic key releases than long-decayed holds', () => {
    const sr = 48000;
    const measureReleaseFelt = (holdSec: number) => {
      const eng = new SympatheticResonanceEngine(sr, 24);
      const L = new Float32Array(128);
      const R = new Float32Array(128);
      eng.noteOn(48, 100, false);
      const holdBlocks = Math.round((holdSec * sr) / 128);
      for (let b = 0; b < holdBlocks; b++) {
        L.fill(0);
        R.fill(0);
        eng.mixInto(L, R, 128, 0); // resonanceAmount=0 isolates pure physical damper-felt settle!
      }
      eng.noteOff(48, false);
      let e = 0;
      for (let b = 0; b < 12; b++) {
        L.fill(0);
        R.fill(0);
        eng.mixInto(L, R, 128, 0);
        for (let i = 0; i < 128; i++) e += L[i] * L[i] + R[i] * R[i];
      }
      return e;
    };

    const shortFelt = measureReleaseFelt(0.12);
    const longFelt = measureReleaseFelt(4.0);
    expect(shortFelt).toBeGreaterThan(0);
    expect(shortFelt).toBeGreaterThan(longFelt * 2.0);
    expect(shortFelt).toBeLessThan(1e-2);
  });

  it('builds sample-ordered offline resonance events with pedal depth and same-frame tie-breaking', () => {
    const sr = 44100;
    const leadIn = 0.05;
    const notes: SimpleNote[] = [
      { p: 36, s: 0.0, d: 0.1, v: 96 },
      { p: 60, s: 0.1, d: 0.02, v: 84, unaCorda: 0.8 }, // duration clamped to 0.06s
      { p: 42, s: 0.05, d: 0.2, v: 100, ch: 9 }, // percussion skipped
    ];
    const pedals: PedalDepthEvent[] = [
      { time: 0.1, down: true, depth: 0.65 },
      { time: 0.0, down: true, depth: 1.0 },
    ];

    const events = buildOfflineResonanceEvents(notes, pedals, sr, leadIn);
    expect(events.some((e) => e.type !== 'pedal' && e.midi === 42)).toBe(false);

    // Strictly monotonic by frame
    for (let i = 1; i < events.length; i++) {
      expect(events[i].frame).toBeGreaterThanOrEqual(events[i - 1].frame);
    }

    // At t = 0.1 + 0.05 = 0.15s: noteOff(36) -> pedal(0.65) -> noteOn(60, unaCorda=true)
    const frame015 = Math.round(0.15 * sr);
    const at015 = events.filter((e) => e.frame === frame015);
    expect(at015).toEqual([
      { frame: frame015, type: 'noteOff', midi: 36, unaCorda: false },
      { frame: frame015, type: 'pedal', depth: 0.65 },
      { frame: frame015, type: 'noteOn', midi: 60, vel: 84, unaCorda: true },
    ]);

    // Short noteOff clamped to 0.06s minimum duration
    const noteOff60 = events.find((e) => e.type === 'noteOff' && e.midi === 60);
    expect(noteOff60).toEqual({
      frame: Math.round((0.1 + leadIn + 0.06) * sr),
      type: 'noteOff',
      midi: 60,
      unaCorda: true,
    });
  });

  it('matches SympatheticResonanceEngine output bit-for-bit in offline 128-sample block processing', async () => {
    const sr = 44100;
    const leadIn = 0.05;
    const totalSamples = 128 * 45 + 37; // Non-128-multiple tail length
    const notes: SimpleNote[] = [
      { p: 36, s: 0.0, d: 0.04, v: 96 }, // C2 bass released early while pedaled
      { p: 60, s: 0.03, d: 0.12, v: 88 }, // C4 coupled overtone
      { p: 67, s: 0.05, d: 0.1, v: 82, unaCorda: 0.6 },
    ];
    const pedals: PedalDepthEvent[] = [
      { time: 0.0, down: true, depth: 0.9 },
      { time: 0.09, down: false, depth: 0.15 },
    ];
    const resonanceAmount = 0.55;

    const fC4 = pianoPartialFreq(60, 1);
    const fG4 = pianoPartialFreq(67, 1);
    const dryL = new Float32Array(totalSamples);
    const dryR = new Float32Array(totalSamples);
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 3.0);
      dryL[i] =
        0.22 * env * (Math.sin(2 * Math.PI * fC4 * t) + 0.6 * Math.sin(2 * Math.PI * fG4 * t));
      dryR[i] =
        0.2 *
        env *
        (Math.sin(2 * Math.PI * fC4 * t + 0.1) + 0.65 * Math.sin(2 * Math.PI * fG4 * t));
    }

    // Reference direct SympatheticResonanceEngine pass
    const refL = dryL.slice();
    const refR = dryR.slice();
    const refEvents = buildOfflineResonanceEvents(notes, pedals, sr, leadIn);
    const refEng = new SympatheticResonanceEngine(sr, 36);
    let evIdx = 0;
    for (let pos = 0; pos < totalSamples; pos += 128) {
      const end = Math.min(pos + 128, totalSamples);
      while (evIdx < refEvents.length && refEvents[evIdx].frame < end) {
        const ev = refEvents[evIdx++];
        if (ev.type === 'noteOn') refEng.noteOn(ev.midi, ev.vel, ev.unaCorda);
        else if (ev.type === 'noteOff') refEng.noteOff(ev.midi, ev.unaCorda);
        else refEng.setPedalDepth(ev.depth);
      }
      refEng.mixInto(refL.subarray(pos, end), refR.subarray(pos, end), end - pos, resonanceAmount);
    }

    // Helper under test with periodic yield spy
    const outL = dryL.slice();
    const outR = dryR.slice();
    let yields = 0;
    await applyOfflineSympatheticResonance(outL, outR, {
      sampleRate: sr,
      notes,
      pedalEvents: pedals,
      leadInSec: leadIn,
      resonanceAmount,
      yieldEveryBlocks: 16,
      onYield: async () => {
        yields++;
      },
    });

    expect(yields).toBe(2); // 46 blocks total -> yields after block 16 and block 32
    expect(outL).toEqual(refL);
    expect(outR).toEqual(refR);

    // Ensure resonance actually modified the dry signal
    let wetDiff = 0;
    for (let i = 0; i < totalSamples; i++) {
      wetDiff += Math.abs(outL[i] - dryL[i]) + Math.abs(outR[i] - dryR[i]);
    }
    expect(wetDiff).toBeGreaterThan(1.0);

    // No-op when resonanceAmount <= 0.001
    const bypassL = dryL.slice();
    const bypassR = dryR.slice();
    await applyOfflineSympatheticResonance(bypassL, bypassR, {
      sampleRate: sr,
      notes,
      pedalEvents: pedals,
      leadInSec: leadIn,
      resonanceAmount: 0.001,
    });
    expect(bypassL).toEqual(dryL);
    expect(bypassR).toEqual(dryR);
  });
});

describe('Expression micro-sliders (lhSoftness, rubato, pedal)', () => {
  it('softens left-hand accompaniment without altering right-hand singing melody velocity', () => {
    const midi = makeTwoHandMidi();
    const original: Performance = {
      notes: [
        { p: 48, s: 0, d: 0.5, v: 76, scoreTime: 0 }, // LH bass
        { p: 64, s: 0, d: 0.5, v: 70, scoreTime: 0 }, // RH inner
        { p: 76, s: 0, d: 0.5, v: 88, scoreTime: 0 }, // RH melody top
        { p: 55, s: 0.5, d: 0.5, v: 74, scoreTime: 0.5 }, // LH accomp
        { p: 79, s: 0.5, d: 0.5, v: 92, scoreTime: 0.5 }, // RH melody top
      ],
      pedals: [
        { time: 0.02, value: 92, number: 64 },
        { time: 0.98, value: 0, number: 64 },
      ],
    };

    const softer = interpret({ original, style: { ...naturalStyle, lhSoftness: 80 } }, midi);
    // RH top melody stays untouched
    expect(softer.notes[2].v).toBe(88);
    expect(softer.notes[4].v).toBe(92);
    // LH notes get noticeably softer
    expect(softer.notes[0].v).toBeLessThan(62);
    expect(softer.notes[3].v).toBeLessThan(60);
    // RH inner chord voice softens only subtly
    expect(softer.notes[1].v).toBeLessThan(70);
    expect(softer.notes[1].v).toBeGreaterThan(softer.notes[0].v);

    const bolder = interpret({ original, style: { ...naturalStyle, lhSoftness: -80 } }, midi);
    expect(bolder.notes[2].v).toBe(88);
    expect(bolder.notes[0].v).toBeGreaterThan(95);
  });

  it('scales pedal richness cleanly from completely dry (-100) to lush (+80)', () => {
    const midi = makeTwoHandMidi();
    const original: Performance = {
      notes: [
        { p: 48, s: 0, d: 0.5, v: 76, scoreTime: 0 },
        { p: 64, s: 0, d: 0.5, v: 70, scoreTime: 0 },
        { p: 76, s: 0, d: 0.5, v: 88, scoreTime: 0 },
        { p: 55, s: 0.5, d: 0.5, v: 74, scoreTime: 0.5 },
        { p: 79, s: 0.5, d: 0.5, v: 92, scoreTime: 0.5 },
      ],
      pedals: [
        { time: 0.02, value: 88, number: 64 },
        { time: 0.48, value: 0, number: 64 },
        { time: 0.52, value: 84, number: 64 },
      ],
    };

    const dry = interpret({ original, style: { ...naturalStyle, pedal: -100 } }, midi);
    expect(dry.pedals.every((p) => p.value === 0)).toBe(true);

    const lush = interpret({ original, style: { ...naturalStyle, pedal: 80 } }, midi);
    expect(lush.pedals[0].value).toBeGreaterThan(115);
    expect(lush.pedals[2].value).toBeGreaterThan(115);
  });

  it('warps beat clocks monotonically across negative and positive rubato settings', () => {
    const tempo: TempoAnchor[] = [
      [0.5, 0.5, 0.5],
      [1.1, 1.0, 1.25],
      [2.0, 2.0, 2.0],
    ];
    const steady = timeChange(tempo, { ...naturalStyle, rubato: -100 })!;
    const free = timeChange(tempo, { ...naturalStyle, rubato: 100 })!;
    expect(steady(1.1)).toBeCloseTo(1.0, 3);
    expect(free(1.1)).toBeCloseTo(1.25, 3);
    expect(free(0.8)).toBeLessThan(free(1.4));
  });
});
