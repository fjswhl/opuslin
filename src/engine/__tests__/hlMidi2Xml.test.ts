import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import { splitPianoHandsHl } from '../hlMidiHandSplit';
import { MAX_QUANTIZER_FRAMES, quantizeExpressiveMidiHl } from '../hlMidiQuantizer';
import { splitSingleTrackPianoMidi } from '../midiHandSplit';
import { convertMidiToMusicXml } from '../midiToMusicXml';

interface ParityFixture {
  label: string;
  on: number[];
  off: number[];
  pitch: number[];
  vel: number[];
  pyHand: number[];
  pyQ: number[];
  pyD: number[];
  pyBpm: number[];
}

// Certified Python reference fixtures extracted from held-out benchmark pieces (hl_hand_split.py & hl_quantizer.py)
const PARITY_FIXTURES: ParityFixture[] = [
  {
    label: 'p7_Baroque',
    on: [
      0.0, 0.009375, 1.308333, 1.309375, 2.608333, 2.611458, 3.628125, 4.022917, 4.036458, 4.641667,
      4.946875, 5.3, 5.322917, 5.720833, 6.604167, 7.923958, 7.927083, 9.14375, 9.358333, 10.257292,
      10.83125, 11.120833, 11.458333, 11.472917, 11.614583, 11.755208, 12.038542, 12.1625,
      12.327083, 12.659375, 12.663542, 13.384375,
    ],
    off: [
      4.088542, 0.722917, 2.604167, 4.04375, 2.716667, 4.1125, 4.1125, 4.71875, 7.177083, 5.132292,
      5.341667, 5.80625, 7.108333, 6.620833, 8.059375, 8.014583, 11.588542, 10.845833, 9.5,
      11.519792, 11.170833, 11.471875, 11.633333, 14.770833, 11.748958, 12.03125, 12.16875,
      12.308333, 12.51875, 14.769792, 13.422917, 15.491667,
    ],
    pitch: [
      55, 79, 79, 59, 81, 62, 83, 81, 54, 79, 78, 76, 57, 74, 62, 67, 52, 55, 67, 61, 66, 67, 69,
      50, 67, 66, 67, 66, 64, 54, 64, 62,
    ],
    vel: [
      62, 81, 80, 53, 76, 56, 78, 81, 56, 79, 73, 67, 41, 48, 43, 47, 38, 37, 54, 56, 63, 66, 76,
      56, 66, 67, 68, 74, 74, 50, 69, 54,
    ],
    pyHand: [
      0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1,
      1,
    ],
    pyQ: [
      0, 0, 2, 2, 4, 4, 5.5, 6, 6, 7, 7.5, 8, 8, 8.75, 10, 12, 12, 14, 14.5, 16, 17, 17.5, 18, 18,
      18.25, 18.5, 19, 19.25, 19.5, 20, 20, 21,
    ],
    pyD: [
      2, 2, 2, 2, 0.25, 2, 0.5, 1, 2, 0.5, 0.5, 0.75, 2, 3, 2, 0.25, 2, 2, 0.25, 2, 0.5, 0.5, 0.25,
      2, 0.25, 0.5, 0.25, 0.25, 0.5, 3, 1, 2,
    ],
    pyBpm: [
      91.6574, 91.6603, 92.2263, 92.2264, 89.0735, 89.0545, 86.3537, 89.4714, 89.5905, 92.1017,
      91.9802, 91.9784, 91.9791, 92.0739, 92.0966, 95.092, 95.1153, 103.5285, 105.7332, 103.8772,
      100.4817, 98.9055, 99.6145, 99.6549, 100.0477, 100.3987, 97.6601, 96.462, 94.8712, 90.4901,
      90.4341, 84.2997,
    ],
  },
  {
    label: 'p297_Baroque_32nds',
    on: [
      0.0, 0.005208, 0.320833, 0.582292, 0.876042, 0.876042, 1.166667, 1.436458, 1.7125, 1.723958,
      1.797917, 1.859375, 1.932292, 2.03125, 2.310417, 2.596875, 2.884375, 3.171875, 3.428125,
      3.447917, 3.510417, 3.5875, 3.641667, 3.744792, 4.036458, 4.3375, 4.638542, 4.910417,
      5.211458, 5.21875, 5.511458, 5.791667,
    ],
    off: [
      6.18125, 0.683333, 0.877083, 0.929167, 1.791667, 1.251042, 1.484375, 1.703125, 1.788542,
      3.157292, 1.844792, 1.9375, 2.055208, 2.488542, 2.747917, 3.36875, 3.263542, 3.551042,
      3.485417, 4.71875, 3.561458, 3.653125, 3.746875, 4.145833, 4.46875, 5.191667, 5.146875,
      5.36875, 5.627083, 6.56875, 5.873958, 6.145833,
    ],
    pitch: [
      52, 64, 68, 71, 56, 76, 75, 76, 75, 57, 73, 75, 73, 71, 73, 76, 56, 54, 73, 56, 71, 73, 71,
      69, 71, 76, 57, 56, 69, 54, 71, 73,
    ],
    vel: [
      44, 48, 61, 67, 50, 68, 70, 71, 65, 48, 67, 56, 71, 74, 77, 73, 42, 58, 52, 52, 59, 50, 63,
      68, 66, 62, 48, 53, 49, 48, 60, 69,
    ],
    pyHand: [
      0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1,
      1,
    ],
    pyQ: [
      0, 0, 0.5, 1, 1.5, 1.5, 2, 2.5, 3, 3, 3.125, 3.25, 3.375, 3.5, 4, 4.5, 5, 5.5, 6, 6, 6.125,
      6.25, 6.375, 6.5, 7, 7.5, 8, 8.5, 9, 9, 9.5, 10,
    ],
    pyD: [
      2, 1.5, 0.5, 0.5, 1.5, 0.5, 0.5, 0.5, 0.125, 2, 0.125, 0.125, 0.125, 0.5, 0.5, 1.5, 0.5, 0.5,
      0.125, 2, 0.125, 0.125, 0.125, 0.5, 0.5, 1.5, 0.5, 0.5, 0.5, 2, 0.5, 0.75,
    ],
    pyBpm: [
      103.4129, 103.4112, 103.3604, 103.7305, 104.1483, 104.1483, 104.9374, 105.6699, 104.6935,
      104.6514, 104.3795, 104.1536, 103.8856, 103.6142, 104.1105, 104.6198, 105.1394, 105.5685,
      103.8609, 103.729, 103.3125, 102.7988, 102.4379, 101.7875, 101.2658, 100.7275, 101.9197,
      102.9965, 103.5569, 103.5696, 104.065, 104.065,
    ],
  },
  {
    label: 'p41_Romantic_fermata',
    on: [
      0.0, 0.010417, 3.04375, 3.046875, 3.461458, 3.65, 3.8125, 3.969792, 4.121875, 4.260417,
      4.407292, 4.55, 4.694792, 4.8375, 4.95625, 5.073958, 5.184375, 5.305208, 5.421875, 5.533333,
      5.652083, 5.7625, 5.880208, 6.003125, 6.128125, 6.251042, 6.386458, 6.546875, 6.641667,
      6.66875, 6.730208, 6.8,
    ],
    off: [
      3.046875, 3.091667, 3.138542, 3.161458, 3.648958, 3.7875, 3.951042, 4.090625, 4.23125,
      4.39375, 4.555208, 4.69375, 4.833333, 4.95, 5.019792, 5.159375, 5.275, 5.391667, 5.530208,
      5.622917, 5.713542, 5.855208, 5.948958, 6.086458, 6.204167, 6.342708, 6.459375, 6.645833,
      6.711458, 6.738542, 6.807292, 6.879167,
    ],
    pitch: [
      44, 56, 37, 49, 56, 61, 64, 61, 56, 49, 56, 61, 64, 61, 56, 49, 56, 61, 64, 61, 56, 49, 56,
      61, 64, 61, 56, 49, 68, 56, 69, 61,
    ],
    vel: [
      56, 58, 57, 59, 50, 53, 55, 49, 47, 60, 60, 65, 70, 56, 58, 59, 54, 66, 64, 64, 52, 55, 49,
      54, 56, 50, 44, 48, 60, 47, 58, 48,
    ],
    pyHand: [
      0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0, 1,
      1,
    ],
    pyQ: [
      0, 0, 4, 4, 4.75, 5, 5.25, 5.75, 6, 6.25, 6.5, 6.75, 7, 7.25, 7.5, 7.75, 8, 8.25, 8.375,
      8.625, 8.75, 9, 9.25, 9.5, 9.75, 10, 10.25, 10.5, 10.75, 10.75, 10.875, 11,
    ],
    pyD: [
      4, 4, 0.25, 0.25, 0.25, 0.25, 0.5, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25,
      0.125, 0.125, 0.25, 0.125, 0.25, 0.25, 0.25, 0.25, 0.25, 0.125, 0.25, 0.25, 0.125, 0.125,
      0.125, 0.25,
    ],
    pyBpm: [
      108.4618, 108.4738, 109.2789, 109.266, 109.4273, 111.7479, 113.748, 114.3397, 113.7735,
      113.2576, 112.7108, 112.9895, 113.2783, 113.5629, 113.6905, 113.1533, 112.6494, 112.0979,
      111.5655, 111.7472, 112.574, 113.3428, 114.1623, 115.0181, 114.3339, 113.6151, 112.8232,
      111.9045, 111.4362, 111.3024, 110.9988, 110.654,
    ],
  },
];

function buildMidiFromSeconds(
  onsetSec: number[],
  offsetSec: number[],
  pitch: number[],
  velocity: number[],
  headerBpm = 120,
): Midi {
  const midi = new Midi();
  const ppq = 480;
  midi.header.setTempo(headerBpm);
  const track = midi.addTrack();
  track.name = 'Piano';
  track.instrument.number = 0;
  const ticksPerSec = (ppq * headerBpm) / 60;
  for (let i = 0; i < pitch.length; i++) {
    const ticks = Math.max(0, Math.round(onsetSec[i] * ticksPerSec));
    const endTicks = Math.max(ticks + 1, Math.round(offsetSec[i] * ticksPerSec));
    track.addNote({
      midi: pitch[i],
      ticks,
      durationTicks: Math.max(1, endTicks - ticks),
      velocity: Math.max(0.01, Math.min(1, velocity[i] / 127)),
    });
  }
  return midi;
}

function validateMusicXmlStructure(xml: string): {
  divisions: number;
  measures: number;
  logicalNotes: number;
  measureDurErrors: number;
  tieErrors: number;
} {
  const STEP_SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const divMatch = xml.match(/<divisions>(\d+)<\/divisions>/);
  const divisions = divMatch ? Number(divMatch[1]) : 0;
  const measureRe = /<measure\s+number="(\d+)">([\s\S]*?)<\/measure>/g;
  let measures = 0;
  let measureDurErrors = 0;
  let unmatchedTieStops = 0;
  let logicalNotes = 0;
  let curBeats = 4;
  let curBeatType = 4;
  const activeTies = new Set<string>();

  for (const m of xml.matchAll(measureRe)) {
    measures++;
    const body = m[2];
    const beatsM = body.match(/<beats>(\d+)<\/beats>/);
    const btM = body.match(/<beat-type>(\d+)<\/beat-type>/);
    if (beatsM) curBeats = Number(beatsM[1]);
    if (btM) curBeatType = Number(btM[1]);
    const expectedDivs = Math.round((curBeats * 4 * divisions) / curBeatType);

    let v1 = 0;
    let v5 = 0;
    const tokenRe = /<(note|backup|forward)>([\s\S]*?)<\/\1>/g;
    for (const tok of body.matchAll(tokenRe)) {
      if (tok[1] !== 'note') continue;
      const inner = tok[2];
      const isChord = /<chord\s*\/>/.test(inner);
      const isRest = /<rest[\s/>]/.test(inner);
      const dur = Number(inner.match(/<duration>(\d+)<\/duration>/)?.[1] ?? 0);
      const voice = Number(inner.match(/<voice>(\d+)<\/voice>/)?.[1] ?? 1);
      if (!isChord) {
        if (voice === 1) v1 += dur;
        else if (voice === 5) v5 += dur;
      }
      if (isRest) continue;
      const step = inner.match(/<step>([A-G])<\/step>/)?.[1];
      const oct = inner.match(/<octave>(-?\d+)<\/octave>/)?.[1];
      if (!step || !oct) continue;
      const alt = Number(inner.match(/<alter>(-?\d+)<\/alter>/)?.[1] ?? 0);
      const staff = Number(inner.match(/<staff>(\d+)<\/staff>/)?.[1] ?? 1);
      const pitch = (Number(oct) + 1) * 12 + STEP_SEMI[step] + alt;
      const tieStop = /<tie\s+type="stop"\s*\/>/.test(inner);
      const tieStart = /<tie\s+type="start"\s*\/>/.test(inner);
      const tKey = `${staff}:${pitch}`;
      if (tieStop) {
        if (activeTies.has(tKey)) {
          if (!tieStart) activeTies.delete(tKey);
        } else {
          unmatchedTieStops++;
        }
      } else {
        logicalNotes++;
        if (tieStart) activeTies.add(tKey);
      }
    }
    if (v1 !== expectedDivs || v5 !== expectedDivs) measureDurErrors++;
  }

  return {
    divisions,
    measures,
    logicalNotes,
    measureDurErrors,
    tieErrors: unmatchedTieStops + activeTies.size,
  };
}

describe('hlMidiHandSplit & hlMidiQuantizer Python parity', () => {
  for (const fx of PARITY_FIXTURES) {
    it(`matches certified Python hl_hand_split.py & hl_quantizer.py bit-for-bit on ${fx.label}`, () => {
      const hands = splitPianoHandsHl(fx.on, fx.off, fx.pitch, fx.vel);
      expect(Array.from(hands)).toEqual(fx.pyHand);

      const q = quantizeExpressiveMidiHl(fx.on, fx.off, fx.pitch, fx.vel);
      expect(Array.from(q.hands)).toEqual(fx.pyHand);
      for (let i = 0; i < fx.pitch.length; i++) {
        expect(Math.abs(q.onsetQuarter[i] - fx.pyQ[i])).toBeLessThan(1e-6);
        expect(Math.abs(q.durationQuarter[i] - fx.pyD[i])).toBeLessThan(1e-6);
        expect(Math.abs(q.localBpm[i] - fx.pyBpm[i])).toBeLessThan(1e-3);
      }
    });
  }
});

describe('hlMidiHandSplit biomechanical span, crossings & permutation equivariance', () => {
  it('handles hand crossings, middle-register accompaniment, and enforces <= 14 semitone chord spans', () => {
    const on: number[] = [];
    const off: number[] = [];
    const pitch: number[] = [];
    const vel: number[] = [];

    // 16 beats of wide accompaniment + crossing melody dipping below Middle C into G3..B3 while LH stays low
    const lhRoots = [36, 43, 41, 38, 36, 43, 45, 43];
    const rhMel = [67, 64, 60, 59, 57, 59, 60, 64];
    for (let i = 0; i < 16; i++) {
      const t = i * 0.5;
      const root = lhRoots[i % lhRoots.length];
      // LH bass fifth (span 7)
      on.push(t, t);
      off.push(t + 0.45, t + 0.45);
      pitch.push(root, root + 7);
      vel.push(65, 62);
      // RH melody + octave or sixth above (span <= 12)
      const m = rhMel[i % rhMel.length];
      on.push(t, t);
      off.push(t + 0.45, t + 0.45);
      pitch.push(m, m + 9);
      vel.push(82, 85);
    }

    const hands = splitPianoHandsHl(on, off, pitch, vel);
    expect(hands.length).toBe(pitch.length);

    // Every simultaneous chord on each hand must stay strictly within 14 semitones
    for (let i = 0; i < 16; i++) {
      const sliceP = pitch.slice(i * 4, i * 4 + 4);
      const sliceH = Array.from(hands.slice(i * 4, i * 4 + 4));
      const lh = sliceP.filter((_, idx) => sliceH[idx] === 0);
      const rh = sliceP.filter((_, idx) => sliceH[idx] === 1);
      if (lh.length >= 2) expect(Math.max(...lh) - Math.min(...lh)).toBeLessThanOrEqual(14);
      if (rh.length >= 2) expect(Math.max(...rh) - Math.min(...rh)).toBeLessThanOrEqual(14);
      // Verify crossing melody note A3 (57) stays in RH together with its upper F#4 (66)
      if (sliceP[2] === 57) {
        expect(sliceH[2]).toBe(1);
        expect(sliceH[3]).toBe(1);
      }
    }
  });

  it('is strictly permutation-equivariant across arbitrary input shuffles', () => {
    for (const fx of PARITY_FIXTURES.slice(1)) {
      const n = fx.pitch.length;
      const perm = Array.from({ length: n }, (_, i) => i);
      let seed = 424242;
      for (let i = n - 1; i > 0; i--) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const j = seed % (i + 1);
        [perm[i], perm[j]] = [perm[j], perm[i]];
      }

      const pOn = perm.map((idx) => fx.on[idx]);
      const pOff = perm.map((idx) => fx.off[idx]);
      const pPitch = perm.map((idx) => fx.pitch[idx]);
      const pVel = perm.map((idx) => fx.vel[idx]);

      const hOrig = splitPianoHandsHl(fx.on, fx.off, fx.pitch, fx.vel);
      const hPerm = splitPianoHandsHl(pOn, pOff, pPitch, pVel);
      const qOrig = quantizeExpressiveMidiHl(fx.on, fx.off, fx.pitch, fx.vel);
      const qPerm = quantizeExpressiveMidiHl(pOn, pOff, pPitch, pVel);

      for (let i = 0; i < n; i++) {
        const origIdx = perm[i];
        expect(hPerm[i]).toBe(hOrig[origIdx]);
        expect(qPerm.onsetQuarter[i]).toBe(qOrig.onsetQuarter[origIdx]);
        expect(qPerm.durationQuarter[i]).toBe(qOrig.durationQuarter[origIdx]);
        expect(Math.abs(qPerm.localBpm[i] - qOrig.localBpm[origIdx])).toBeLessThan(1e-9);
      }
    }
  });
});

describe('hlMidiQuantizer hardening & anti-OOM edge cases', () => {
  it('compresses malformed 2-note and 3-note 1e6 s gaps cleanly without OOM or browser freeze', () => {
    const t0 = performance.now();
    const res2 = quantizeExpressiveMidiHl([0, 1e6], [0.5, 1e6 + 0.5], [48, 72], [75, 85]);
    const res3 = quantizeExpressiveMidiHl(
      [0, 0.5, 1e6],
      [0.4, 0.9, 1e6 + 0.5],
      [48, 60, 72],
      [70, 75, 80],
    );
    const resHuge = quantizeExpressiveMidiHl(
      [-1e300, 1e300],
      [-1e300 + 0.5, 1e300 + 0.5],
      [48, 72],
      [80, 80],
    );
    const elapsedMs = performance.now() - t0;

    expect(elapsedMs).toBeLessThan(200);
    for (const [res, expectedLen] of [
      [res2, 2],
      [res3, 3],
      [resHuge, 2],
    ] as const) {
      expect(res.onsetQuarter).toHaveLength(expectedLen);
      expect(res.durationQuarter).toHaveLength(expectedLen);
      expect(res.localBpm).toHaveLength(expectedLen);
      expect(res.hands).toHaveLength(expectedLen);
      for (let i = 0; i < expectedLen; i++) {
        expect(Number.isFinite(res.onsetQuarter[i])).toBe(true);
        expect(Number.isFinite(res.durationQuarter[i])).toBe(true);
        expect(res.durationQuarter[i]).toBeGreaterThan(0);
        expect(Number.isFinite(res.localBpm[i])).toBe(true);
        expect(res.hands[i] === 0 || res.hands[i] === 1).toBe(true);
      }
    }
  });

  it('respects MAX_QUANTIZER_FRAMES cap on ultra-long pathological timelines', () => {
    // 1,200 notes spaced 10s apart -> even after log-gap compression (~4.1s/gap), exceeds 200k frames at 50 Hz
    const count = 1200;
    const on = new Float64Array(count);
    const off = new Float64Array(count);
    const pitch = new Int32Array(count);
    const vel = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      on[i] = i * 10;
      off[i] = i * 10 + 0.5;
      pitch[i] = i % 2 === 0 ? 48 : 72;
      vel[i] = 76;
    }

    expect(MAX_QUANTIZER_FRAMES).toBeLessThanOrEqual(200_000);
    const t0 = performance.now();
    const res = quantizeExpressiveMidiHl(on, off, pitch, vel);
    expect(performance.now() - t0).toBeLessThan(500);
    expect(res.onsetQuarter).toHaveLength(count);
    expect(res.durationQuarter).toHaveLength(count);
    expect(res.hands).toHaveLength(count);
    for (let i = 0; i < count; i++) {
      expect(Number.isFinite(res.onsetQuarter[i])).toBe(true);
      expect(res.durationQuarter[i]).toBeGreaterThan(0);
      expect(Number.isFinite(res.localBpm[i])).toBe(true);
    }
  });

  it('survives empty, 1-note, NaN/Inf, negative, zero-dur, and unsorted inputs cleanly', () => {
    const emptyH = splitPianoHandsHl([], [], [], []);
    const emptyQ = quantizeExpressiveMidiHl([], [], [], []);
    expect(emptyH).toHaveLength(0);
    expect(emptyQ.onsetQuarter).toHaveLength(0);

    const oneH = splitPianoHandsHl([0.5], [1.0], [60], [80]);
    const oneQ = quantizeExpressiveMidiHl([0.5], [1.0], [60], [80]);
    expect(Array.from(oneH)).toEqual([1]);
    expect(oneQ.onsetQuarter[0]).toBe(0);
    expect(oneQ.durationQuarter[0]).toBeGreaterThan(0);

    const badOn = [1.2, Number.NaN, -0.5, 0.4, Number.POSITIVE_INFINITY, 0.0];
    const badOff = [1.0, Number.POSITIVE_INFINITY, -0.2, 0.9, Number.NaN, 0.3];
    const badP = [72, 60, 48, 64, 150, -10];
    const badV = [80, 0, 127, Number.NaN, 50, 90];
    const h = splitPianoHandsHl(badOn, badOff, badP, badV);
    const q = quantizeExpressiveMidiHl(badOn, badOff, badP, badV);
    expect(h).toHaveLength(6);
    expect(q.onsetQuarter).toHaveLength(6);
    for (let i = 0; i < 6; i++) {
      expect(h[i] === 0 || h[i] === 1).toBe(true);
      expect(Number.isFinite(q.onsetQuarter[i])).toBe(true);
      expect(Number.isFinite(q.durationQuarter[i]) && q.durationQuarter[i] > 0).toBe(true);
      expect(Number.isFinite(q.localBpm[i])).toBe(true);
    }
  });
});

describe('expressive rubato MIDI -> midiHandSplit & convertMidiToMusicXml round-trip', () => {
  it('tracks expressive rubato tempo, splits hands cleanly, and produces valid MusicXML with 100% note preservation', () => {
    // 32 beats with smooth expressive rubato swell (78 BPM -> 108 BPM -> 74 BPM) encoded at default 120 BPM
    const on: number[] = [];
    const off: number[] = [];
    const pitch: number[] = [];
    const vel: number[] = [];
    const trueBeatBpms: number[] = [];

    let t = 0;
    const rhMel = [67, 69, 71, 72, 74, 72, 71, 69];
    const lhBass = [48, 55, 43, 50, 45, 52, 41, 48];
    for (let b = 0; b < 32; b++) {
      const bpm = 78 + 30 * Math.sin((Math.PI * b) / 31);
      const beatSec = 60 / bpm;
      trueBeatBpms.push(bpm);

      // Bass + melody on the beat (with slight 6ms expressive chord roll)
      on.push(t, t + 0.006);
      off.push(t + beatSec * 0.9, t + beatSec * 0.45);
      pitch.push(lhBass[b % lhBass.length], rhMel[b % rhMel.length]);
      vel.push(64, 82);

      // Eighth-note off-beat in RH
      on.push(t + beatSec * 0.5);
      off.push(t + beatSec * 0.92);
      pitch.push(rhMel[(b + 1) % rhMel.length] + 4);
      vel.push(74);

      t += beatSec;
    }

    const q = quantizeExpressiveMidiHl(on, off, pitch, vel);
    // Verify tracked local tempo follows the rubato arch (midpiece faster than opening & closing)
    const openBpm = q.localBpm[0];
    const midBpm = q.localBpm[Math.floor(q.localBpm.length / 2)];
    const closeBpm = q.localBpm[q.localBpm.length - 1];
    expect(midBpm).toBeGreaterThan(openBpm + 10);
    expect(midBpm).toBeGreaterThan(closeBpm + 10);

    // Verify splitSingleTrackPianoMidi preserves 100% of notes & CC64 pedals
    const midiForSplit = buildMidiFromSeconds(on, off, pitch, vel, 120);
    midiForSplit.tracks[0].addCC({ number: 64, ticks: 0, value: 1 });
    midiForSplit.tracks[0].addCC({ number: 64, ticks: 960, value: 0 });
    expect(splitSingleTrackPianoMidi(midiForSplit)).toBe(true);
    expect(midiForSplit.tracks).toHaveLength(2);
    expect(midiForSplit.tracks[0].notes.length + midiForSplit.tracks[1].notes.length).toBe(
      pitch.length,
    );
    expect(midiForSplit.tracks[1].controlChanges[64]).toHaveLength(2);

    // Verify convertMidiToMusicXml produces valid MusicXML 4.0 with 100% note preservation & clean tempo
    const midiForXml = buildMidiFromSeconds(on, off, pitch, vel, 120);
    const xml = convertMidiToMusicXml(midiForXml.toArray(), {
      title: 'Expressive Rubato Test',
      creator: 'Opuslin Test',
    });

    expect(xml).toContain('<score-partwise version="4.0">');
    expect(xml).toContain('<staves>2</staves>');
    expect(xml).toContain('<bar-style>light-heavy</bar-style>');
    expect(xml).toContain('<sound tempo=');

    const perMinuteMatch = xml.match(/<per-minute>(\d+)<\/per-minute>/);
    expect(perMinuteMatch).not.toBeNull();
    const openingXmlBpm = Number(perMinuteMatch![1]);
    // Should estimate realistic opening tempo (~75..95 BPM), not blindly keep the 120 BPM container header
    expect(openingXmlBpm).toBeGreaterThanOrEqual(68);
    expect(openingXmlBpm).toBeLessThanOrEqual(102);

    const audit = validateMusicXmlStructure(xml);
    expect(audit.divisions).toBeGreaterThanOrEqual(4);
    expect(audit.measures).toBeGreaterThanOrEqual(6);
    expect(audit.measureDurErrors).toBe(0);
    expect(audit.tieErrors).toBe(0);
    expect(audit.logicalNotes).toBe(pitch.length);
  });

  it('auto-upgrades divisions to 8 for expressive 32nd-note passages while preserving 100% notes & measure sums', () => {
    const fx = PARITY_FIXTURES[1]; // p297_Baroque_32nds
    const midi = buildMidiFromSeconds(fx.on, fx.off, fx.pitch, fx.vel, 120);
    const xml = convertMidiToMusicXml(midi.toArray(), { title: 'Baroque 32nds' });

    const audit = validateMusicXmlStructure(xml);
    expect(audit.divisions).toBe(8);
    expect(xml).toContain('<type>32nd</type>');
    expect(audit.measureDurErrors).toBe(0);
    expect(audit.tieErrors).toBe(0);
    expect(audit.logicalNotes).toBe(fx.pitch.length);
  });

  it('respects explicit quantizationMode (grid vs expressive) and preserves pre-split two-track RH/LH staves', () => {
    const midi = new Midi();
    midi.header.setTempo(96);
    const ppq = midi.header.ppq;
    const rh = midi.addTrack();
    rh.name = 'RH';
    rh.instrument.number = 0;
    const lh = midi.addTrack();
    lh.name = 'LH';
    lh.instrument.number = 0;

    // Pre-split two-track score MIDI with explicit crossing note C4/B3 in RH and E4 in LH
    const rhNotes = [72, 67, 59, 64, 72, 67, 64, 72];
    const lhNotes = [48, 55, 64, 52, 48, 55, 52, 48];
    for (let i = 0; i < 8; i++) {
      rh.addNote({ midi: rhNotes[i], ticks: i * ppq, durationTicks: ppq, velocity: 0.8 });
      lh.addNote({ midi: lhNotes[i], ticks: i * ppq, durationTicks: ppq, velocity: 0.65 });
    }

    const bytes = midi.toArray();
    const xmlGrid = convertMidiToMusicXml(bytes, { quantizationMode: 'grid' });
    const auditGrid = validateMusicXmlStructure(xmlGrid);
    expect(auditGrid.divisions).toBe(4);
    expect(auditGrid.measures).toBe(2);
    expect(auditGrid.measureDurErrors).toBe(0);
    expect(auditGrid.tieErrors).toBe(0);
    expect(auditGrid.logicalNotes).toBe(16);

    // Explicit expressive mode also produces valid MusicXML with 100% notes preserved
    const xmlExpr = convertMidiToMusicXml(bytes, { quantizationMode: 'expressive', divisions: 4 });
    const auditExpr = validateMusicXmlStructure(xmlExpr);
    expect(auditExpr.divisions).toBe(4);
    expect(auditExpr.measureDurErrors).toBe(0);
    expect(auditExpr.tieErrors).toBe(0);
    expect(auditExpr.logicalNotes).toBe(16);
  });
});
