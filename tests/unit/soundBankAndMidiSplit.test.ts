import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { Midi } from '@tonejs/midi';
import {
  Generator,
  GeneratorTypes,
  ModulatorControllerSources,
  SoundBankLoader,
  SpessaSynthProcessor,
  type BasicSoundBank,
  type Modulator,
} from 'spessasynth_core';
import { smoothPianoSoundBank } from '../../src/engine/soundBankSmoothing';
import { splitSingleTrackPianoMidi } from '../../src/engine/midiHandSplit';
import { SympatheticResonanceEngine } from '../../src/engine/sympatheticResonance';

function makeSyntheticAbbeyBank(): BasicSoundBank {
  const makeZone = (sampleName: string, minV: number, maxV: number, fc?: number) => {
    const mods: Modulator[] = [];
    return {
      sample: { name: sampleName },
      keyRange: { min: 0, max: 127 },
      velRange: { min: minV, max: maxV },
      generators: fc !== undefined ? [new Generator(GeneratorTypes.initialFilterFc, fc)] : [],
      get modulators() {
        return mods;
      },
      setModulators(next: readonly Modulator[]) {
        mods.length = 0;
        mods.push(...next);
      },
      addModulators(...added: Modulator[]) {
        mods.push(...added);
      },
    };
  };
  const inst = {
    name: 'ABrange7',
    globalZone: { generators: [new Generator(GeneratorTypes.initialAttenuation, 20)] },
    zones: [
      makeZone('SteinwayAB-19L', 0, 58, 8637),
      makeZone('SteinwayAB-19L', 59, 68, 9290),
      makeZone('SteinwayAB-19L', 69, 85),
      makeZone('SteinwayAB-20L', 86, 92, 9521),
      makeZone('SteinwayAB-20L', 93, 100, 10490),
      makeZone('SteinwayAB-20L', 101, 127),
    ],
  };
  return {
    presets: [
      {
        bankMSB: 0,
        program: 0,
        zones: [{ keyRange: { min: 69, max: 75 }, instrument: inst }],
      },
    ],
  } as unknown as BasicSoundBank;
}

describe('smoothPianoSoundBank (velocity-layer timbre & loudness continuity)', () => {
  it('collapses stepped identical-sample filter staircases into continuous velocity-modulated zones with global attenuation preserved', () => {
    const bank = makeSyntheticAbbeyBank();
    expect(smoothPianoSoundBank(bank)).toBe(2);
    // Strictly idempotent
    expect(smoothPianoSoundBank(bank)).toBe(0);

    const zones = bank.presets[0].zones[0].instrument.zones.sort((a, b) => a.velRange.min - b.velRange.min);
    expect(zones).toHaveLength(2);
    expect(zones[0].velRange).toEqual({ min: 0, max: 85 });
    expect(zones[1].velRange).toEqual({ min: 86, max: 127 });

    // Lower layer has positive linear velocity->filterFc modulator & calibrated attenuation (global 20 + 16 = 36)
    const modLo = zones[0].modulators.find((m) => m.destination === GeneratorTypes.initialFilterFc);
    expect(modLo).toBeDefined();
    expect(modLo!.primarySource.index).toBe(ModulatorControllerSources.noteOnVelocity);
    expect(modLo!.primarySource.isNegative).toBe(false);
    expect(modLo!.transformAmount).toBeGreaterThan(1000);
    const attenLo = zones[0].generators.find((g) => g.type === GeneratorTypes.initialAttenuation);
    expect(attenLo?.value).toBe(36);

    // Upper layer starts warm at v=86 via negative linear modulator from 13500
    const modHi = zones[1].modulators.find((m) => m.destination === GeneratorTypes.initialFilterFc);
    expect(modHi).toBeDefined();
    expect(modHi!.primarySource.isNegative).toBe(true);
    expect(modHi!.transformAmount).toBeLessThan(-1000);
  });

  it.skipIf(!existsSync('public/soundfonts/abbey_steinway_d_v3.sf3'))(
    'attaches soft-felt hammer attack modulators, preserves per-register releaseVolEnv damper tails, and maintains strictly monotonic loudness across all 4 boundaries on the real 5-layer Abbey Steinway D SF3',
    async () => {
      const sfBuf = await readFile('public/soundfonts/abbey_steinway_d_v3.sf3');
      const bank = SoundBankLoader.fromArrayBuffer(sfBuf.buffer.slice(sfBuf.byteOffset, sfBuf.byteOffset + sfBuf.byteLength));
      // 5-layer Abbey uses 5 distinct stereo samples per register (zero duplicate staircases to merge)
      expect(smoothPianoSoundBank(bank)).toBe(0);
      expect(smoothPianoSoundBank(bank)).toBe(0);

      // Every zone on AB5range1..AB5range11 gets the inverted linear velocity->attackVolEnv soft-felt modulator
      // AND carries the explicit per-register releaseVolEnv generator (never defaulting to 1 ms hard-gate cut).
      const insts = bank.presets[0].zones.map((pz) => pz.instrument);
      expect(insts).toHaveLength(11);
      for (const inst of insts) {
        expect(inst.zones).toHaveLength(10); // 5 layers x L/R
        const rangeNum = Number(inst.name.replace(/^AB5range/, ''));
        const minRel = rangeNum >= 11 ? 3300 : rangeNum >= 10 ? 1900 : 450;
        for (const z of inst.zones) {
          const atkMod = z.modulators.find((m) => m.destination === GeneratorTypes.attackVolEnv);
          expect(atkMod).toBeDefined();
          expect(atkMod!.primarySource.index).toBe(ModulatorControllerSources.noteOnVelocity);
          expect(atkMod!.primarySource.isNegative).toBe(true);
          expect(atkMod!.transformAmount).toBeGreaterThan(1500);

          const relGen = z.generators.find((g) => g.type === GeneratorTypes.releaseVolEnv);
          expect(relGen, `${inst.name} zone missing releaseVolEnv`).toBeDefined();
          expect(relGen!.value).toBeGreaterThanOrEqual(minRel);
        }
      }

      const rate = 44100;
      const synth = new SpessaSynthProcessor(rate, { effectsEnabled: false, eventsEnabled: false });
      synth.soundBankManager.addSoundBank(bank, 'main', 0);
      await synth.ready;
      synth.setSystemParameter('effectsEnabled', false);
      synth.controllerChange(0, 91, 0);
      synth.controllerChange(0, 93, 0);
      const flushL = new Float32Array(512);
      const flushR = new Float32Array(512);
      const measure = (pitch: number, vel: number) => {
        synth.stopAll(true);
        for (let i = 0; i < 512; i += 128) synth.process(flushL, flushR, i, 128);
        synth.noteOn(0, pitch, vel);
        const N = 16384;
        const L = new Float32Array(N);
        const R = new Float32Array(N);
        for (let i = 0; i < N; i += 128) synth.process(L, R, i, Math.min(128, N - i));
        let rms = 0;
        for (let i = 660; i < N; i++) {
          rms += 0.5 * (L[i] * L[i] + R[i] * R[i]);
        }
        return 10 * Math.log10(Math.max(1e-12, rms / (N - 660)));
      };

      // Verify all 4 layer boundaries (pp->p, p->mp, mp->mf, mf->ff) are smoothly monotonic across bass/mid/treble
      for (const pitch of [45, 73, 94]) {
        for (const [vLo, vHi] of [[33, 36], [57, 60], [75, 78], [94, 98]] as const) {
          const d = measure(pitch, vHi) - measure(pitch, vLo);
          expect(d).toBeGreaterThan(0.4);
          expect(d).toBeLessThan(1.8);
        }
      }

      // Regression guard: dry non-pedaled notes must decay naturally after noteOff (never 1 ms hard-gate chop)
      const measureDryReleaseDropDb = (pitch: number, vel: number) => {
        synth.stopAll(true);
        synth.controllerChange(0, 64, 0);
        for (let i = 0; i < 512; i += 128) synth.process(flushL, flushR, i, 128);
        synth.noteOn(0, pitch, vel);
        const holdN = 5376; // ~122 ms
        const holdL = new Float32Array(holdN);
        const holdR = new Float32Array(holdN);
        for (let i = 0; i < holdN; i += 128) synth.process(holdL, holdR, i, 128);
        let susE = 0;
        const susStart = holdN - 1764; // last 40 ms before noteOff
        for (let i = susStart; i < holdN; i++) susE += 0.5 * (holdL[i] * holdL[i] + holdR[i] * holdR[i]);
        const susDb = 10 * Math.log10(Math.max(1e-12, susE / (holdN - susStart)));

        synth.noteOff(0, pitch);
        const relN = 6144; // ~139 ms after noteOff
        const relL = new Float32Array(relN);
        const relR = new Float32Array(relN);
        for (let i = 0; i < relN; i += 128) synth.process(relL, relR, i, 128);
        let tailE = 0;
        const t0 = 2646; // 60 ms post-noteOff
        const t1 = 4851; // 110 ms post-noteOff
        for (let i = t0; i < t1; i++) tailE += 0.5 * (relL[i] * relL[i] + relR[i] * relR[i]);
        const tailDb = 10 * Math.log10(Math.max(1e-12, tailE / (t1 - t0)));
        return tailDb - susDb;
      };

      // Damped register (G5, AB5range8 — Beethoven Op.2 No.1 Bar 7 register): audible warm damper tail 60-110ms post-noteOff
      const dampedDrop = measureDryReleaseDropDb(79, 72);
      expect(dampedDrop).toBeGreaterThan(-25);
      expect(dampedDrop).toBeLessThan(-1);

      // Undamped upper treble (C7, AB5range11): long natural ring-out
      const undampedDrop = measureDryReleaseDropDb(96, 72);
      expect(undampedDrop).toBeGreaterThan(-15);
      expect(undampedDrop).toBeLessThan(0);
    },
  );
});

describe('splitSingleTrackPianoMidi (smart two-hand separation for raw Type-0 piano MIDI)', () => {
  it('separates a single-track piano MIDI into coherent Right Hand and Left Hand tracks while preserving every note and pedal', () => {
    const midi = new Midi();
    midi.header.setTempo(90);
    const ppq = midi.header.ppq;
    const tr = midi.addTrack();
    tr.addCC({ number: 64, ticks: 0, value: 1 });
    tr.addCC({ number: 64, ticks: ppq * 4, value: 0 });
    const bass = [
      [48, 55, 60],
      [43, 50, 55],
      [45, 52, 57],
      [41, 48, 53],
    ];
    const mel = [76, 79, 77, 76];
    for (let b = 0; b < 4; b++) {
      for (const p of bass[b]) tr.addNote({ midi: p, ticks: b * ppq, durationTicks: ppq, velocity: 0.6 });
      tr.addNote({ midi: mel[b], ticks: b * ppq, durationTicks: ppq, velocity: 0.8 });
    }

    expect(splitSingleTrackPianoMidi(midi)).toBe(true);
    expect(midi.tracks).toHaveLength(2);
    expect(midi.tracks[0].name).toBe('Right Hand');
    expect(midi.tracks[1].name).toBe('Left Hand');
    expect(midi.tracks[0].notes.map((n) => n.midi)).toEqual(mel);
    expect(midi.tracks[1].notes).toHaveLength(12);
    expect(midi.tracks[1].controlChanges[64]).toHaveLength(2);
  });

  it('leaves already multi-track or single-hand narrow-range MIDI untouched', () => {
    const narrow = new Midi();
    const tr = narrow.addTrack();
    for (let i = 0; i < 6; i++) tr.addNote({ midi: 64 + i, ticks: i * 480, durationTicks: 480, velocity: 0.7 });
    expect(splitSingleTrackPianoMidi(narrow)).toBe(false);
    expect(narrow.tracks).toHaveLength(1);
  });
});

describe('SympatheticResonanceEngine damper-felt and pedal-lift micro-details', () => {
  it('activates subtle key-off damper-felt settle on dry release and pedal-lift bloom on active chords', () => {
    const eng = new SympatheticResonanceEngine(48000, 16);
    eng.noteOn(48, 92, false);
    eng.noteOff(48, false);
    expect(eng.hasActiveProcessing).toBe(true);
    const L = new Float32Array(256);
    const R = new Float32Array(256);
    eng.mixInto(L, R, 256, 0.55);
    let energy = 0;
    for (let i = 0; i < 256; i++) energy += L[i] * L[i] + R[i] * R[i];
    expect(energy).toBeGreaterThan(0);
    expect(energy).toBeLessThan(1e-2);
  });
});
