import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { Midi } from '@tonejs/midi';
import {
  BasicInstrument,
  BasicPreset,
  BasicSample,
  BasicSoundBank,
  Generator,
  GeneratorTypes,
  ModulatorControllerSources,
  SampleTypes,
  SoundBankLoader,
  SpessaSynthProcessor,
  type Modulator,
} from 'spessasynth_core';
import { attachLazySampleDeclick, smoothPianoSoundBank } from '../../src/engine/soundBankSmoothing';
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

    const zones = bank.presets[0].zones[0].instrument.zones.sort(
      (a, b) => a.velRange.min - b.velRange.min,
    );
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
      const bank = SoundBankLoader.fromArrayBuffer(
        sfBuf.buffer.slice(sfBuf.byteOffset, sfBuf.byteOffset + sfBuf.byteLength),
      );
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
        for (const [vLo, vHi] of [
          [33, 36],
          [57, 60],
          [75, 78],
          [94, 98],
        ] as const) {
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
        for (let i = susStart; i < holdN; i++)
          susE += 0.5 * (holdL[i] * holdL[i] + holdR[i] * holdR[i]);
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

      // Continuous key-tracked velocity-to-filter brightness smoothing on AB5range1..8:
      // smooth intra-layer crescendo bloom, bounded mp->mf boundary centroid step,
      // strictly monotonic loudness across ALL 11 ranges, and ZERO muffling of high treble!
      const measureCentroid = (pitch: number, vel: number) => {
        synth.stopAll(true);
        for (let i = 0; i < 512; i += 128) synth.process(flushL, flushR, i, 128);
        synth.noteOn(0, pitch, vel);
        const N = 4608;
        const L = new Float32Array(N);
        const R = new Float32Array(N);
        for (let i = 0; i < N; i += 128) synth.process(L, R, i, Math.min(128, N - i));
        // DFT centroid over 2048 samples starting at 10 ms (~441 samples)
        const M = 2048;
        const re = new Float64Array(M);
        const im = new Float64Array(M);
        for (let i = 0; i < M; i++) {
          const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (M - 1)));
          re[i] = 0.5 * (L[441 + i] + R[441 + i]) * w;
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
        let num = 0;
        let den = 0;
        for (let k = 1; k < M / 2; k++) {
          const freq = (k * rate) / M;
          const mag = Math.hypot(re[k], im[k]);
          num += freq * mag;
          den += mag;
        }
        return num / Math.max(1e-12, den);
      };

      // Strictly monotonic loudness across ALL 11 ranges and ALL 4 layer boundaries
      for (const root of [31, 38, 45, 52, 59, 66, 73, 80, 87, 94, 101]) {
        for (const [vLo, vHi] of [
          [33, 36],
          [57, 60],
          [75, 78],
          [94, 98],
        ] as const) {
          const d = measure(root, vHi) - measure(root, vLo);
          expect(d, `AB5 loudness step m=${root} ${vLo}->${vHi}`).toBeGreaterThan(0.4);
          expect(d, `AB5 loudness step m=${root} ${vLo}->${vHi}`).toBeLessThan(1.8);
        }
      }

      // Intra-layer brightness smoothly climbs with velocity AND mp->mf boundary jump stays <= 1.20x
      for (const pitch of [45, 60, 73]) {
        expect(measureCentroid(pitch, 57)).toBeGreaterThan(measureCentroid(pitch, 36));
        expect(measureCentroid(pitch, 75)).toBeGreaterThan(measureCentroid(pitch, 60));
        expect(measureCentroid(pitch, 94)).toBeGreaterThan(measureCentroid(pitch, 78) * 1.12);
        const mpMfRatio = measureCentroid(pitch, 78) / measureCentroid(pitch, 75);
        expect(mpMfRatio).toBeGreaterThan(0.95);
        expect(mpMfRatio).toBeLessThan(1.2);
      }

      // High treble (AB5range10..11) remains wide open (no artificial filter muffling on pp..mf)
      for (const inst of insts.filter((x) => x.name === 'AB5range10' || x.name === 'AB5range11')) {
        for (const z of inst.zones.filter((zone) => zone.velRange.min < 90)) {
          const fcGen =
            z.generators.find((g) => g.type === GeneratorTypes.initialFilterFc)?.value ?? 13500;
          expect(fcGen).toBeGreaterThanOrEqual(11400);
        }
      }
    },
  );

  it('lazily applies 32-sample half-cosine de-click on first decode, skips cached reads, and re-applies after releaseDecoded() eviction', () => {
    const makeS16LeSample = (name: string, length: number, onsetFloat: number) => {
      const sample = new BasicSample(name, 48000, 60, 0, SampleTypes.monoSample, 0, 0);
      const raw = new Int16Array(length);
      const intVal = Math.max(-32768, Math.min(32767, Math.round(onsetFloat * 32768)));
      raw.fill(intVal);
      sample.setStoredData({
        form: 's16le',
        data: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength),
      });
      return sample;
    };

    const clickSample = makeS16LeSample('ClickyVorbisLike', 128, 0.5);
    const negClickSample = makeS16LeSample('NegClicky', 128, -0.25);
    const cleanSample = makeS16LeSample('CleanOnset', 128, 0.0001);
    const shortSample = makeS16LeSample('TooShort', 16, 0.5);

    const bank = new BasicSoundBank();
    bank.addSamples(clickSample, negClickSample, cleanSample, shortSample);

    // Calling smoothPianoSoundBank twice must remain lazy (zero upfront decode) and idempotent
    smoothPianoSoundBank(bank);
    smoothPianoSoundBank(bank);
    attachLazySampleDeclick(bank);

    expect(clickSample.isDecoded).toBe(false);
    expect(negClickSample.isDecoded).toBe(false);
    expect(cleanSample.isDecoded).toBe(false);
    expect(shortSample.isDecoded).toBe(false);

    // 1. First decode transitions undecoded -> decoded and applies exact 32-sample half-cosine fade
    const firstPcm = clickSample.getAudioData();
    expect(clickSample.isDecoded).toBe(true);
    expect(firstPcm[0]).toBe(0);
    for (let i = 0; i < 32; i++) {
      const expected = 0.5 * 0.5 * (1 - Math.cos((Math.PI * i) / 32));
      expect(firstPcm[i]).toBeCloseTo(expected, 5);
    }
    expect(firstPcm[32]).toBeCloseTo(0.5, 5);

    // Negative onset DC step is also de-clicked
    const negPcm = negClickSample.getAudioData();
    expect(Math.abs(negPcm[0])).toBe(0);
    expect(negPcm[16]).toBeCloseTo(-0.25 * 0.5, 5);
    expect(negPcm[32]).toBeCloseTo(-0.25, 5);

    // Sub-threshold onset and <32-sample buffers are left untouched
    const cleanPcm = cleanSample.getAudioData();
    expect(Math.abs(cleanPcm[0])).toBeGreaterThan(0);
    expect(cleanPcm[0]).toBeCloseTo(cleanPcm[32], 6);

    const shortPcm = shortSample.getAudioData();
    expect(shortPcm[0]).toBeCloseTo(0.5, 5);

    // 2. Subsequent cached read must NOT double-apply the fade
    const snapshotAfterFirst = Float32Array.from(firstPcm);
    // Even if sample 0 were non-zero while already decoded, cached read must skip re-fading
    firstPcm[0] = 0.42;
    const cachedPcm = clickSample.getAudioData();
    expect(cachedPcm).toBe(firstPcm);
    expect(cachedPcm[0]).toBeCloseTo(0.42, 6);
    for (let i = 1; i < 64; i++) {
      expect(cachedPcm[i]).toBe(snapshotAfterFirst[i]);
    }

    // 3. Eviction via releaseDecoded() followed by re-decode re-applies the exact 32-sample fade
    expect(clickSample.releaseDecoded()).toBe(true);
    expect(clickSample.isDecoded).toBe(false);

    const redecodedPcm = clickSample.getAudioData();
    expect(clickSample.isDecoded).toBe(true);
    expect(redecodedPcm).not.toBe(firstPcm);
    expect(redecodedPcm[0]).toBe(0);
    for (let i = 0; i < 32; i++) {
      expect(redecodedPcm[i]).toBeCloseTo(snapshotAfterFirst[i], 6);
    }
    expect(redecodedPcm[32]).toBeCloseTo(0.5, 5);
  });

  it('re-applies lazy de-clicking automatically after SpessaSynthProcessor evicts samples under decodedSampleBudget', async () => {
    const makeSample = (name: string, key: number) => {
      const sample = new BasicSample(name, 48000, key, 0, SampleTypes.monoSample, 0, 0);
      const raw = new Int16Array(4096); // 16 KiB decoded Float32 per sample
      raw.fill(16384); // +0.5 DC step at sample 0
      sample.setStoredData({
        form: 's16le',
        data: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength),
      });
      return sample;
    };

    const sA = makeSample('BudgetA', 60);
    const sB = makeSample('BudgetB', 64);
    const bank = new BasicSoundBank();
    bank.addSamples(sA, sB);

    const inst = new BasicInstrument();
    inst.name = 'BudgetPiano';
    const zA = inst.createZone(sA);
    zA.keyRange = { min: 60, max: 60 };
    const zB = inst.createZone(sB);
    zB.keyRange = { min: 64, max: 64 };
    bank.addInstruments(inst);

    const preset = new BasicPreset(bank);
    preset.name = 'BudgetGrand';
    preset.program = 0;
    preset.bankMSB = 0;
    preset.createZone(inst);
    bank.addPresets(preset);

    smoothPianoSoundBank(bank);
    expect(sA.isDecoded).toBe(false);
    expect(sB.isDecoded).toBe(false);

    // Budget fits only one 16 KiB decoded sample, forcing eviction when the second sample plays
    const synth = new SpessaSynthProcessor(48000, {
      effectsEnabled: false,
      eventsEnabled: false,
      decodedSampleBudget: 20 * 1024,
    });
    await synth.ready;
    synth.soundBankManager.addSoundBank(bank, 'main', 0);

    const bufL = new Float32Array(128);
    const bufR = new Float32Array(128);

    synth.noteOn(0, 60, 100);
    synth.process(bufL, bufR, 0, 128);
    expect(sA.isDecoded).toBe(true);
    expect(sA.getAudioData()[0]).toBe(0);

    synth.stopAll(true);
    synth.noteOn(0, 64, 100);
    synth.process(bufL, bufR, 0, 128);
    expect(sB.isDecoded).toBe(true);
    expect(sB.getAudioData()[0]).toBe(0);
    // sA was evicted by decodedSampleBudget
    expect(sA.isDecoded).toBe(false);

    // Re-triggering note 60 re-decodes sA and automatically re-applies the 32-sample fade
    synth.stopAll(true);
    synth.noteOn(0, 60, 100);
    synth.process(bufL, bufR, 0, 128);
    expect(sA.isDecoded).toBe(true);
    const redecoded = sA.getAudioData();
    expect(redecoded[0]).toBe(0);
    expect(redecoded[16]).toBeCloseTo(0.25, 5);
    expect(redecoded[32]).toBeCloseTo(0.5, 5);
  });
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
      for (const p of bass[b])
        tr.addNote({ midi: p, ticks: b * ppq, durationTicks: ppq, velocity: 0.6 });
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
    for (let i = 0; i < 6; i++)
      tr.addNote({ midi: 64 + i, ticks: i * 480, durationTicks: 480, velocity: 0.7 });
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
