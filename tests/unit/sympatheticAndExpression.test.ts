import { describe, expect, it } from 'vitest';
import { Midi } from '@tonejs/midi';
import {
  HammerWireExciter,
  KeyOffReleaseBankPlayer,
  SympatheticResonanceEngine,
  applyOfflineSympatheticResonance,
  buildOfflineResonanceEvents,
  pianoPartialFreq,
} from '../../src/engine/sympatheticResonance';
import type { SimpleNote } from '../../src/engine/arpeggio';
import { withSustain, type PedalDepthEvent } from '../../src/engine/performance/playback';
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

    // At t = 0.1 + 0.05 = 0.15s: noteOff(36) -> pedal(0.65) -> noteOn(60, unaCorda=0.8)
    const frame015 = Math.round(0.15 * sr);
    const at015 = events.filter((e) => e.frame === frame015);
    expect(at015).toEqual([
      { frame: frame015, type: 'noteOff', midi: 36, unaCorda: 0 },
      { frame: frame015, type: 'pedal', depth: 0.65 },
      { frame: frame015, type: 'noteOn', midi: 60, vel: 84, unaCorda: 0.8 },
    ]);

    // Short noteOff clamped to 0.06s minimum duration
    const noteOff60 = events.find((e) => e.type === 'noteOff' && e.midi === 60);
    expect(noteOff60).toEqual({
      frame: Math.round((0.1 + leadIn + 0.06) * sr),
      type: 'noteOff',
      midi: 60,
      unaCorda: 0.8,
    });
  });

  it('shapes continuous Una Corda (CC67) velvet shelf, transient softening, 2-string stereo intimacy, and treble fundamental preservation', () => {
    const sr = 48000;
    const measureDepth = (depth: number) => {
      const eng = new SympatheticResonanceEngine(sr, 24);
      eng.noteOn(60, 64, depth);
      expect(eng.currentUnaCordaDepth).toBeCloseTo(depth, 5);
      const N = 4800;
      const L = new Float32Array(N);
      const R = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        L[i] = 0.2 * Math.sin((2 * Math.PI * 6500 * i) / sr);
        R[i] = 0.2 * Math.sin((2 * Math.PI * 6500 * i) / sr + 1.2);
      }
      const dryL = L.slice();
      const dryR = R.slice();
      for (let pos = 0; pos < N; pos += 128) {
        const len = Math.min(128, N - pos);
        eng.mixInto(L.subarray(pos, pos + len), R.subarray(pos, pos + len), len, 0);
      }
      const rmsDb = (arr: Float32Array, a: number, b: number) => {
        let e = 0;
        for (let i = a; i < b; i++) e += arr[i] * arr[i];
        return 10 * Math.log10(Math.max(1e-12, e / (b - a)));
      };
      const atkAttenDb = rmsDb(L, 0, 864) - rmsDb(dryL, 0, 864);
      const susAttenDb = rmsDb(L, 2400, 4800) - rmsDb(dryL, 2400, 4800);
      let midE = 0;
      let sideE = 0;
      let dMidE = 0;
      let dSideE = 0;
      for (let i = 2400; i < 4800; i++) {
        const m = 0.5 * (L[i] + R[i]);
        const s = 0.5 * (L[i] - R[i]);
        const dm = 0.5 * (dryL[i] + dryR[i]);
        const ds = 0.5 * (dryL[i] - dryR[i]);
        midE += m * m;
        sideE += s * s;
        dMidE += dm * dm;
        dSideE += ds * ds;
      }
      const widthRatio = Math.sqrt(sideE / midE) / Math.sqrt(dSideE / dMidE);
      return { atkAttenDb, susAttenDb, widthRatio };
    };

    const m0 = measureDepth(0.0);
    const m35 = measureDepth(0.35);
    const m70 = measureDepth(0.7);
    const m100 = measureDepth(1.0);

    // Strictly monotonic upper-harmonic velvet attenuation with continuous depth
    expect(m0.susAttenDb).toBeCloseTo(0, 3);
    expect(m35.susAttenDb).toBeLessThan(m0.susAttenDb - 0.8);
    expect(m70.susAttenDb).toBeLessThan(m35.susAttenDb - 0.8);
    expect(m100.susAttenDb).toBeLessThan(m70.susAttenDb - 0.8);

    // Soft-pedaled hammer transient (0..18 ms) is softer than steady sustain
    expect(m70.atkAttenDb).toBeLessThan(m70.susAttenDb - 0.4);
    expect(m100.atkAttenDb).toBeLessThan(m100.susAttenDb - 0.5);

    // Subtle 2-string stereo intimacy narrowing scales monotonically without collapsing stereo image
    expect(m0.widthRatio).toBeCloseTo(1.0, 3);
    expect(m35.widthRatio).toBeLessThan(m0.widthRatio - 0.02);
    expect(m70.widthRatio).toBeLessThan(m35.widthRatio - 0.02);
    expect(m100.widthRatio).toBeLessThan(m70.widthRatio - 0.02);
    expect(m100.widthRatio).toBeGreaterThan(0.8);

    // Zero collapse of quiet high-treble fundamentals (C7 = 2093 Hz, C8 = 4186 Hz) at full Una Corda
    for (const midi of [96, 108]) {
      const f0 = 440 * Math.pow(2, (midi - 69) / 12);
      const eng = new SympatheticResonanceEngine(sr, 24);
      eng.noteOn(midi, 42, 1.0);
      const N = 4800;
      const L = new Float32Array(N);
      const R = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const s = 0.1 * Math.sin((2 * Math.PI * f0 * i) / sr);
        L[i] = s;
        R[i] = s;
      }
      const dryL = L.slice();
      for (let pos = 0; pos < N; pos += 128) {
        const len = Math.min(128, N - pos);
        eng.mixInto(L.subarray(pos, pos + len), R.subarray(pos, pos + len), len, 0);
      }
      let eIn = 0;
      let eOut = 0;
      for (let i = 2400; i < 4800; i++) {
        eIn += dryL[i] * dryL[i];
        eOut += L[i] * L[i];
      }
      const fundDb = 10 * Math.log10(eOut / eIn);
      expect(fundDb).toBeGreaterThan(-3.0);
    }

    // withSustain propagates continuous partial CC67 depths (not just hard >= 58 threshold)
    const continuousOut = withSustain(
      [
        { p: 64, s: 0.1, d: 0.4, v: 56 },
        { p: 67, s: 0.6, d: 0.4, v: 56 },
        { p: 72, s: 1.1, d: 0.4, v: 56 },
      ],
      [
        { time: 0.0, value: 32, number: 67 },
        { time: 0.5, value: 76, number: 67 },
        { time: 1.0, value: 120, number: 67 },
      ],
      true,
    );
    expect(continuousOut[0].unaCorda).toBeCloseTo(32 / 127, 3);
    expect(continuousOut[1].unaCorda).toBeCloseTo(76 / 127, 3);
    expect(continuousOut[2].unaCorda).toBeCloseTo(120 / 127, 3);
  });

  it('produces click-free 88-damper pedal-lift cavity air bloom and register-calibrated quiet dry key-off settle', () => {
    const sr = 48000;

    // 1. Pedal lift air bloom from low -> high depth even before striking a chord (zero sample-0 click!)
    const liftEng = new SympatheticResonanceEngine(sr, 24);
    liftEng.setPedalDepth(0.0);
    liftEng.setPedalDepth(0.95);
    expect(liftEng.hasActiveProcessing).toBe(true);
    const N = 4800;
    const L = new Float32Array(N);
    const R = new Float32Array(N);
    for (let pos = 0; pos < N; pos += 128) {
      const len = Math.min(128, N - pos);
      liftEng.mixInto(L.subarray(pos, pos + len), R.subarray(pos, pos + len), len, 0.55);
    }
    // Exact zero at sample 0 (2-pole attack-decay envelope prevents clicks)
    expect(Math.abs(L[0])).toBe(0);
    expect(Math.abs(R[0])).toBe(0);
    let eLift = 0;
    let maxStep = 0;
    for (let i = 0; i < N; i++) {
      eLift += 0.5 * (L[i] * L[i] + R[i] * R[i]);
      if (i > 0) maxStep = Math.max(maxStep, Math.abs(L[i] - L[i - 1]), Math.abs(R[i] - R[i - 1]));
    }
    const liftDryRmsDb = 10 * Math.log10(Math.max(1e-12, eLift / N));
    // Sub-350 Hz warm cavity bloom: dry RMS around -68..-75 dBFS (~-59..-66 dBFS mastered), zero sample-0 click
    expect(liftDryRmsDb).toBeGreaterThan(-76);
    expect(liftDryRmsDb).toBeLessThan(-66);
    expect(maxStep).toBeLessThan(0.002);

    // Verify 3-pole 260 Hz cavity LP rejects 3.5-9 kHz hiss by > 45 dB relative to 60-400 Hz warmth
    const M = 4096;
    const re = new Float64Array(M);
    const im = new Float64Array(M);
    for (let i = 0; i < M; i++) {
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (M - 1)));
      re[i] = L[i] * w;
    }
    for (let i = 1, j = 0; i < M; i++) {
      let bit = M >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        const t = re[i];
        re[i] = re[j];
        re[j] = t;
      }
    }
    for (let len = 2; len <= M; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      const wRe = Math.cos(ang);
      const wIm = Math.sin(ang);
      for (let i = 0; i < M; i += len) {
        let curRe = 1;
        let curIm = 0;
        for (let j = 0; j < len / 2; j++) {
          const uRe = re[i + j];
          const uIm = im[i + j];
          const vRe = re[i + j + len / 2] * curRe - im[i + j + len / 2] * curIm;
          const vIm = re[i + j + len / 2] * curIm + im[i + j + len / 2] * curRe;
          re[i + j] = uRe + vRe;
          im[i + j] = uIm + vIm;
          re[i + j + len / 2] = uRe - vRe;
          im[i + j + len / 2] = uIm - vIm;
          const nextRe = curRe * wRe - curIm * wIm;
          curIm = curRe * wIm + curIm * wRe;
          curRe = nextRe;
        }
      }
    }
    let warmPwr = 0;
    let hissPwr = 0;
    for (let k = 1; k < M / 2; k++) {
      const freq = (k * sr) / M;
      const pwr = re[k] * re[k] + im[k] * im[k];
      if (freq >= 60 && freq <= 400) warmPwr += pwr;
      if (freq >= 3500 && freq <= 9000) hissPwr += pwr;
    }
    const hissRejectDb = 10 * Math.log10(Math.max(1e-18, hissPwr) / Math.max(1e-18, warmPwr));
    expect(hissRejectDb).toBeLessThan(-45);

    // 2. Register-calibrated quiet dry key-off settle (left-biased bass, right-biased treble, silent undamped C7)
    const measureDryQuiet = (midi: number) => {
      const eng = new SympatheticResonanceEngine(sr, 24);
      const bL = new Float32Array(128);
      const bR = new Float32Array(128);
      eng.noteOn(midi, 54, 0);
      for (let b = 0; b < 90; b++) {
        bL.fill(0);
        bR.fill(0);
        eng.mixInto(bL, bR, 128, 0);
      }
      eng.noteOff(midi, 0);
      let eL = 0;
      let eR = 0;
      for (let b = 0; b < 24; b++) {
        bL.fill(0);
        bR.fill(0);
        eng.mixInto(bL, bR, 128, 0);
        for (let i = 0; i < 128; i++) {
          eL += bL[i] * bL[i];
          eR += bR[i] * bR[i];
        }
      }
      return { eL, eR, total: eL + eR };
    };

    const bass = measureDryQuiet(36);
    const treble = measureDryQuiet(84);
    const undamped = measureDryQuiet(96);
    expect(bass.total).toBeGreaterThan(0);
    expect(bass.eL).toBeGreaterThan(bass.eR * 1.5); // pianist-perspective left bias
    expect(treble.total).toBeGreaterThan(0);
    expect(treble.eR).toBeGreaterThan(treble.eL * 1.5); // pianist-perspective right bias
    expect(bass.total).toBeGreaterThan(treble.total); // heavier bass felt damper
    expect(undamped.total).toBe(0); // F6..C8 has no physical dampers
  });

  it('keeps dense fortissimo pedaled climaxes linear with low-end soundboard mud control', () => {
    const sr = 48000;
    const measureBand = (freq: number) => {
      const eng = new SympatheticResonanceEngine(sr, 36);
      eng.setPedalDepth(1.0);
      const N = 12288;
      const L = new Float32Array(N);
      const R = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const s = 0.25 * Math.sin((2 * Math.PI * freq * i) / sr);
        L[i] = s;
        R[i] = s;
      }
      const dryL = L.slice();
      for (let pos = 0; pos < N; pos += 128) {
        eng.mixInto(L.subarray(pos, pos + 128), R.subarray(pos, pos + 128), 128, 0.55);
      }
      let wE = 0;
      let dE = 0;
      for (let i = 4096; i < N; i++) {
        const w = L[i] - dryL[i];
        wE += w * w;
        dE += dryL[i] * dryL[i];
      }
      return 10 * Math.log10(Math.max(1e-12, wE / dE));
    };

    // 2-stage 145 Hz HP cuts 80 Hz mud cleanly relative to 440 Hz warm midrange
    expect(measureBand(80)).toBeLessThan(measureBand(440) - 5.0);

    // Dense 11-note fortissimo pedaled excitation stays clean (< -40 dB 3rd-harmonic distortion, zero fuzz)
    const eng = new SympatheticResonanceEngine(sr, 36);
    eng.setPedalDepth(1.0);
    for (const m of [36, 43, 48, 52, 55, 60, 64, 67, 72, 76, 79]) eng.noteOn(m, 118, 0);
    const f = pianoPartialFreq(60, 1);
    const N = 16384;
    const L = new Float32Array(N);
    const R = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const s = 0.55 * Math.sin((2 * Math.PI * f * i) / sr);
      L[i] = s;
      R[i] = s;
    }
    const dryL = L.slice();
    for (let pos = 0; pos < N; pos += 128) {
      eng.mixInto(L.subarray(pos, pos + 128), R.subarray(pos, pos + 128), 128, 0.75);
    }
    const goertzel = (arr: Float32Array, start: number, len: number, freq: number) => {
      const w = (2 * Math.PI * freq) / sr;
      let re = 0;
      let im = 0;
      for (let i = 0; i < len; i++) {
        const win = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (len - 1)));
        const x = arr[start + i] * win;
        re += x * Math.cos(w * i);
        im -= x * Math.sin(w * i);
      }
      return Math.hypot(re, im);
    };
    const wet = new Float32Array(N);
    for (let i = 0; i < N; i++) wet[i] = L[i] - dryL[i];
    const thd3Db =
      20 *
      Math.log10(
        Math.max(
          1e-12,
          goertzel(wet, 8192, 8192, 3 * f) / Math.max(1e-12, goertzel(wet, 8192, 8192, f)),
        ),
      );
    expect(thd3Db).toBeLessThan(-40);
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

describe('Acoustic Engine 3.0 KeyOffReleaseBankPlayer & HammerWireExciter', () => {
  it('plays resampled click-free real key-off damper clips scaled by energy/freshness with pianist stereo pan and clean fallback', () => {
    const sr = 48000;
    const bankSr = 32000;
    const clipLen = Math.round(0.18 * bankSr); // 180 ms clip @ 32 kHz
    const pcm = new Float32Array(clipLen * 2);
    for (let i = 0; i < clipLen; i++) {
      const env = Math.exp(-i / (0.045 * bankSr));
      // Bass damper clip (offset 0) & treble damper clip (offset clipLen)
      pcm[i] = 0.6 * env * Math.sin((2 * Math.PI * 180 * i) / bankSr);
      pcm[clipLen + i] = 0.5 * env * Math.sin((2 * Math.PI * 420 * i) / bankSr);
    }

    const player = new KeyOffReleaseBankPlayer(sr);
    expect(player.ready).toBe(false);
    player.setBank({
      sampleRate: bankSr,
      pcm,
      zones: [
        { midi: 36, minKey: 21, maxKey: 59, offset: 0, length: clipLen },
        { midi: 76, minKey: 60, maxKey: 88, offset: clipLen, length: clipLen },
      ],
    });
    expect(player.ready).toBe(true);

    // Undamped F6+ (MIDI 89+) never triggers damper release
    expect(player.triggerKeyOff(92, 0.9, 0.9, 0)).toBe(false);
    // Fully pedaled open key never triggers dry damper contact
    expect(player.triggerKeyOff(48, 0.9, 0.9, 0.9)).toBe(false);

    // Bass key-off (C2 = 36): click-free sample-0 onset & pianist-perspective Left bias
    expect(player.triggerKeyOff(36, 0.9, 0.95, 0)).toBe(true);
    expect(player.hasActiveVoices).toBe(true);
    const bL = new Float32Array(2048);
    const bR = new Float32Array(2048);
    player.mixInto(bL, bR, 2048);
    expect(bL[0]).toBe(0); // exact 3 ms cosine onset -> zero sample-0 click
    expect(bR[0]).toBe(0);
    let bassEL = 0;
    let bassER = 0;
    for (let i = 0; i < 2048; i++) {
      bassEL += bL[i] * bL[i];
      bassER += bR[i] * bR[i];
    }
    expect(bassEL + bassER).toBeGreaterThan(1e-5);
    expect(bassEL).toBeGreaterThan(bassER * 1.4);

    // Treble key-off (E5 = 76) with low freshness/energy is quieter than fresh energetic release & Right-biased
    player.reset();
    expect(player.triggerKeyOff(76, 0.85, 0.95, 0)).toBe(true);
    const tFreshL = new Float32Array(2048);
    const tFreshR = new Float32Array(2048);
    player.mixInto(tFreshL, tFreshR, 2048);
    let freshEL = 0;
    let freshER = 0;
    for (let i = 0; i < 2048; i++) {
      freshEL += tFreshL[i] * tFreshL[i];
      freshER += tFreshR[i] * tFreshR[i];
    }
    expect(freshER).toBeGreaterThan(freshEL * 1.25);

    player.reset();
    expect(player.triggerKeyOff(76, 0.35, 0.1, 0)).toBe(true);
    const tDecL = new Float32Array(2048);
    const tDecR = new Float32Array(2048);
    player.mixInto(tDecL, tDecR, 2048);
    let decE = 0;
    for (let i = 0; i < 2048; i++) decE += tDecL[i] * tDecL[i] + tDecR[i] * tDecR[i];
    expect(freshEL + freshER).toBeGreaterThan(decE * 6);

    // Clearing with empty zones cleanly disables release bank (fallback path)
    player.setBank({ sampleRate: bankSr, pcm: new Float32Array(0), zones: [] });
    expect(player.ready).toBe(false);
    expect(player.triggerKeyOff(36, 0.9, 0.9, 0)).toBe(false);

    // SympatheticResonanceEngine suppresses redundant synthetic dry key-off puff when external release bank is active
    const symp = new SympatheticResonanceEngine(sr, 16);
    symp.setExternalReleaseBankActive(true);
    symp.noteOn(48, 96, 0);
    symp.noteOff(48, 0);
    const sL = new Float32Array(256);
    const sR = new Float32Array(256);
    symp.mixInto(sL, sR, 256, 0);
    let synthFeltE = 0;
    for (let i = 0; i < 256; i++) synthFeltE += sL[i] * sL[i] + sR[i] * sR[i];
    expect(synthFeltE).toBe(0);
  });

  it('bypasses HammerWireExciter bit-transparently on pp..mf (vel <= 86) and adds clean 0-45 ms concert brilliance on ff/fff', () => {
    const sr = 48000;
    const f0 = 523.25; // C5 (harmonics 2f0=1046, 3f0=1570, 5f0=2616 Hz)
    const makeTone = (N: number) => {
      const L = new Float32Array(N);
      const R = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const s = 0.35 * Math.sin((2 * Math.PI * f0 * i) / sr);
        L[i] = s;
        R[i] = s;
      }
      return { L, R };
    };

    // 1. vel <= 86 -> 100% bit-transparent bypass (zero pp/mp/mf noise!)
    const exLow = new HammerWireExciter(sr);
    exLow.noteOn(72, 25, 0);
    exLow.noteOn(72, 86, 0);
    expect(exLow.hasActiveProcessing).toBe(false);
    const dryLow = makeTone(2048);
    const outLowL = dryLow.L.slice();
    const outLowR = dryLow.R.slice();
    exLow.processInPlace(outLowL, outLowR, 2048);
    expect(outLowL).toEqual(dryLow.L);
    expect(outLowR).toEqual(dryLow.R);

    // 2. ff (v115) vs fff (v127): clean monotonic harmonic bite in 0..45 ms, decays to 0 in sustain (>150 ms)!
    const measureHarmDiff = (vel: number) => {
      const ex = new HammerWireExciter(sr);
      ex.noteOn(72, vel, 0);
      expect(ex.hasActiveProcessing).toBe(true);
      const N = 12000; // 250 ms
      const dry = makeTone(N);
      const L = dry.L.slice();
      const R = dry.R.slice();
      for (let pos = 0; pos < N; pos += 128) {
        const len = Math.min(128, N - pos);
        ex.processInPlace(L.subarray(pos, pos + len), R.subarray(pos, pos + len), len);
      }
      let atkDiffSq = 0;
      let susDiffSq = 0;
      const atkEnd = Math.round(0.045 * sr);
      const susStart = Math.round(0.18 * sr);
      for (let i = 0; i < atkEnd; i++) {
        const d = L[i] - dry.L[i];
        atkDiffSq += d * d;
      }
      for (let i = susStart; i < N; i++) {
        const d = L[i] - dry.L[i];
        susDiffSq += d * d;
      }
      return {
        atkRms: Math.sqrt(atkDiffSq / atkEnd),
        susRms: Math.sqrt(susDiffSq / (N - susStart)),
      };
    };

    const m115 = measureHarmDiff(115);
    const m127 = measureHarmDiff(127);
    expect(m115.atkRms).toBeGreaterThan(0.002);
    expect(m127.atkRms).toBeGreaterThan(m115.atkRms * 1.4); // clear v115 -> v127 separation!
    expect(m127.atkRms).toBeLessThan(0.08); // tasteful, never harsh or clipped
    expect(m127.susRms).toBeLessThan(1e-4); // completely silent in sustain (>180 ms)!
  });
});
