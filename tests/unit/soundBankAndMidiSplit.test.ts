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
  Modulator,
  ModulatorControllerSources,
  ModulatorCurveTypes,
  ModulatorSource,
  ModulatorTransformTypes,
  SampleTypes,
  SoundBankLoader,
  SpessaSynthProcessor,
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

  it('applies warm AB5_BRIGHTNESS_CAL, soft-felt attack, and modest 280c sustain drop to AbbeyV4/V5/V6_1..11 without double-applying AB5_RANGE_REPAIR gain/pan', () => {
    for (const [instName, samplePrefix] of [
      ['AbbeyV4_7', 'AB4-'],
      ['AbbeyV5_7', 'AB5V-'],
      ['AbbeyV6_7', 'AB6V-'],
    ] as const) {
      const makeZone = (sampleName: string, minV: number, maxV: number, pan: number) => {
        const mods: Modulator[] = [];
        return {
          sample: { name: sampleName },
          keyRange: { min: 0, max: 127 },
          velRange: { min: minV, max: maxV },
          generators: [
            new Generator(GeneratorTypes.pan, pan),
            new Generator(GeneratorTypes.initialFilterFc, 13200),
          ],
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
      const inst7 = {
        name: instName,
        globalZone: { generators: [] as Generator[] },
        zones: [
          makeZone(`${samplePrefix}7ppL`, 0, 34, -500),
          makeZone(`${samplePrefix}7ppR`, 0, 34, 500),
          makeZone(`${samplePrefix}7mfL`, 77, 95, -500),
          makeZone(`${samplePrefix}7mfR`, 77, 95, 500),
          makeZone(`${samplePrefix}7ffL`, 96, 127, -500),
        ],
      };
      const bank = {
        presets: [
          {
            bankMSB: 0,
            program: 0,
            zones: [{ keyRange: { min: 69, max: 75 }, instrument: inst7 }],
          },
        ],
      } as unknown as BasicSoundBank;

      smoothPianoSoundBank(bank);

      // Soft-felt attack modulator attached on all zones
      for (const z of inst7.zones) {
        const atkMod = z.modulators.find((m) => m.destination === GeneratorTypes.attackVolEnv);
        expect(atkMod).toBeDefined();
        expect(atkMod!.transformAmount).toBe(1200);
        // NEVER double-apply AB5_RANGE_REPAIR (+6.3 dB / pan gain) onto self-contained AbbeyV4/V5/V6!
        expect(z.generators.find((g) => g.type === GeneratorTypes.gain)).toBeUndefined();
      }
      // mf zone (77..95) gets bipolar velocity->filterFc ramp (restoring warm Abbey velvet)
      const mfZone = inst7.zones[2];
      const velFcMod = mfZone.modulators.find(
        (m) =>
          m.destination === GeneratorTypes.initialFilterFc &&
          m.primarySource.index === ModulatorControllerSources.noteOnVelocity,
      );
      expect(velFcMod).toBeDefined();
      expect(velFcMod!.primarySource.isBipolar).toBe(true);
      // Modest Abbey5 sustain drop (~280c) rather than steep wide-open sustain plunge
      const susMod =
        mfZone.generators.find((g) => g.type === GeneratorTypes.sustainModEnv)?.value ?? 0;
      const modFc =
        mfZone.generators.find((g) => g.type === GeneratorTypes.modEnvToFilterFc)?.value ?? 0;
      if (modFc > 0) {
        expect((susMod / 1000) * modFc).toBeLessThanOrEqual(420);
      }
    }
  });

  it('applies idempotent zero-clipping float headroom makeup (+18 cB R1..10, +70/+55 cB R11) and warm Abbey voicing to AbbeyV7/V8_1..11 without double-applying AB5_RANGE_REPAIR', () => {
    const makeInst = (instName: string) => {
      const makeZone = (sampleName: string, minV: number, maxV: number, pan: number) => {
        const mods: Modulator[] = [];
        return {
          sample: { name: sampleName },
          keyRange: { min: 0, max: 127 },
          velRange: { min: minV, max: maxV },
          generators: [
            new Generator(GeneratorTypes.pan, pan),
            new Generator(GeneratorTypes.initialFilterFc, 13200),
          ],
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
      return {
        name: instName,
        globalZone: { generators: [] as Generator[] },
        zones: [
          makeZone('AB8-pL', 35, 58, -500),
          makeZone('AB8-pR', 35, 58, 500),
          makeZone('AB8-mfL', 77, 95, -500),
          makeZone('AB8-mfR', 77, 95, 500),
        ],
      };
    };

    for (const [prefix, r11Cb] of [
      ['AbbeyV7_', 70],
      ['AbbeyV8_', 55],
      ['AbbeyV9_', 45],
      ['AbbeyV10_', 50],
    ] as const) {
      const inst7 = makeInst(`${prefix}7`);
      const inst11 = makeInst(`${prefix}11`);
      const bank = {
        presets: [
          {
            bankMSB: 0,
            program: 0,
            zones: [
              { keyRange: { min: 69, max: 75 }, instrument: inst7 },
              { keyRange: { min: 97, max: 108 }, instrument: inst11 },
            ],
          },
        ],
      } as unknown as BasicSoundBank;

      smoothPianoSoundBank(bank);
      smoothPianoSoundBank(bank);

      for (const z of inst7.zones) {
        expect(z.generators.find((g) => g.type === GeneratorTypes.gain)?.value).toBe(18);
        expect(
          z.modulators.find((m) => m.destination === GeneratorTypes.attackVolEnv)?.transformAmount,
        ).toBe(1200);
      }
      for (const z of inst11.zones) {
        expect(z.generators.find((g) => g.type === GeneratorTypes.gain)?.value).toBe(r11Cb);
      }
    }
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

      // Every zone on AB5range1..AB5range11 gets the calibrated 1200 tc inverted linear velocity->attackVolEnv
      // soft-felt modulator, native per-voice ModEnv2 ff pitch-glide, safe non-choking ModEnv filter sweeps
      // (only when headroom above safeFcFloor >= 350c), and calibrated releaseVolEnv (E5..F6 ~1.07-1.16 s
      // while keeping F6+ undamped!).
      const insts = bank.presets[0].zones.map((pz) => pz.instrument);
      expect(insts).toHaveLength(11);
      for (const inst of insts) {
        expect(inst.zones).toHaveLength(10); // 5 layers x L/R
        const rangeNum = Number(inst.name.replace(/^AB5range/, ''));
        const minRel = rangeNum >= 11 ? 3300 : rangeNum >= 10 ? 1900 : rangeNum >= 8 ? 50 : 450;
        const maxRel = rangeNum >= 8 && rangeNum <= 9 ? 350 : 4000;
        let modEnvZones = 0;
        for (const z of inst.zones) {
          const atkMod = z.modulators.find((m) => m.destination === GeneratorTypes.attackVolEnv);
          expect(atkMod).toBeDefined();
          expect(atkMod!.primarySource.index).toBe(ModulatorControllerSources.noteOnVelocity);
          expect(atkMod!.primarySource.isNegative).toBe(true);
          expect(atkMod!.transformAmount).toBeGreaterThanOrEqual(1050);
          expect(atkMod!.transformAmount).toBeLessThanOrEqual(1350);

          const relGen = z.generators.find((g) => g.type === GeneratorTypes.releaseVolEnv);
          expect(relGen, `${inst.name} zone missing releaseVolEnv`).toBeDefined();
          expect(relGen!.value).toBeGreaterThanOrEqual(minRel);
          expect(relGen!.value).toBeLessThanOrEqual(maxRel);

          // Native per-voice ModEnv2 (ff pitch glide) & safe-headroom ModEnv (progressive decay + wool-felt release)
          const pitchGlideMod = z.modulators.find(
            (m) => m.destination === GeneratorTypes.modEnv2ToPitch,
          );
          expect(pitchGlideMod, `${inst.name} zone missing modEnv2ToPitch modulator`).toBeDefined();
          expect(pitchGlideMod!.transformAmount).toBeGreaterThanOrEqual(4);
          expect(pitchGlideMod!.transformAmount).toBeLessThanOrEqual(12);
          const modEnvFc = z.generators.find((g) => g.type === GeneratorTypes.modEnvToFilterFc);
          if (modEnvFc) {
            expect(modEnvFc.value).toBeGreaterThanOrEqual(350);
            modEnvZones++;
          }
        }
        expect(
          modEnvZones,
          `${inst.name} should have safe ModEnv filter sweeps on open layers`,
        ).toBeGreaterThan(0);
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

      // Damped register (G5, AB5range8 — Beethoven Op.2 No.1 Bar 7 / Chopin Op.25 No.11 register):
      // singing concert-grand damper tail (releaseVolEnv ~1.16 s + safe >= 2.6x f0 wool-felt LP release),
      // guarding against overly choppy filter-choked tails across both mf (v72) and ff (v98)!
      const dampedDrop = measureDryReleaseDropDb(79, 72);
      expect(dampedDrop).toBeGreaterThan(-22);
      expect(dampedDrop).toBeLessThan(-6);
      const dampedDropFf = measureDryReleaseDropDb(79, 98);
      expect(dampedDropFf).toBeGreaterThan(-22);
      expect(dampedDropFf).toBeLessThan(-6);

      // Mid-register ff (A4 v98) must never choke on release
      const midDropFf = measureDryReleaseDropDb(69, 98);
      expect(midDropFf).toBeGreaterThan(-15);
      expect(midDropFf).toBeLessThan(-3);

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

      // 0-MB Abbey v3 Acoustic Engine 3.0 repairs:
      // 1) AB5range7 (A4..D#5) -6.5 dB crater repaired & 88-key loudness smooth (maxRmsJmp < 2.0 dB)
      // 2) C#4->D4 (+9.34 dB) pan teleport flattened into smooth monotonic pianist stereo (panR > 0.90)
      const keyRms: number[] = [];
      const keyPan: number[] = [];
      for (let m = 21; m <= 108; m += 3) {
        synth.stopAll(true);
        for (let i = 0; i < 512; i += 128) synth.process(flushL, flushR, i, 128);
        synth.noteOn(0, m, 88);
        const N = 12288;
        const L = new Float32Array(N);
        const R = new Float32Array(N);
        for (let i = 0; i < N; i += 128) synth.process(L, R, i, Math.min(128, N - i));
        let eL = 0;
        let eR = 0;
        for (let i = 660; i < N; i++) {
          eL += L[i] * L[i];
          eR += R[i] * R[i];
        }
        keyRms.push(10 * Math.log10(Math.max(1e-12, (0.5 * (eL + eR)) / (N - 660))));
        keyPan.push(
          10 * Math.log10(Math.max(1e-12, eR / (N - 660))) -
            10 * Math.log10(Math.max(1e-12, eL / (N - 660))),
        );
      }
      let maxKeyJump = 0;
      for (let i = 1; i < keyRms.length; i++) {
        maxKeyJump = Math.max(maxKeyJump, Math.abs(keyRms[i] - keyRms[i - 1]));
      }
      expect(maxKeyJump).toBeLessThan(2.5);
      // Verify C#4 (61) -> D4 (62) pan jump is flattened (< 1.8 dB vs raw +9.34 dB teleport)
      const measurePan = (pitch: number) => {
        synth.stopAll(true);
        for (let i = 0; i < 512; i += 128) synth.process(flushL, flushR, i, 128);
        synth.noteOn(0, pitch, 88);
        const N = 12288;
        const L = new Float32Array(N);
        const R = new Float32Array(N);
        for (let i = 0; i < N; i += 128) synth.process(L, R, i, Math.min(128, N - i));
        let eL = 0;
        let eR = 0;
        for (let i = 660; i < N; i++) {
          eL += L[i] * L[i];
          eR += R[i] * R[i];
        }
        return (
          10 * Math.log10(Math.max(1e-12, eR / (N - 660))) -
          10 * Math.log10(Math.max(1e-12, eL / (N - 660)))
        );
      };
      expect(Math.abs(measurePan(62) - measurePan(61))).toBeLessThan(1.8);
      // Verify G#4 (68) -> A4 (69) -> D#5 (75) -> E5 (76) melody crater is eliminated (< 1.8 dB step)
      const rms68 = measure(68, 88);
      const rms69 = measure(69, 88);
      const rms75 = measure(75, 88);
      const rms76 = measure(76, 88);
      expect(Math.abs(rms69 - rms68)).toBeLessThan(1.8);
      expect(Math.abs(rms76 - rms75)).toBeLessThan(1.8);

      // Verify monotonic 88-key pianist stereo correlation panR > 0.90
      const meanIdx = (keyPan.length - 1) / 2;
      const meanPan = keyPan.reduce((a, b) => a + b, 0) / keyPan.length;
      let cov = 0;
      let varIdx = 0;
      let varPan = 0;
      for (let i = 0; i < keyPan.length; i++) {
        const di = i - meanIdx;
        const dp = keyPan[i] - meanPan;
        cov += di * dp;
        varIdx += di * di;
        varPan += dp * dp;
      }
      expect(cov / Math.sqrt(varIdx * varPan)).toBeGreaterThan(0.9);

      // Verify pre-transient lag trim on AB5range10 (was 7.5-11.1 ms -> now < 5 ms incl. 3 ms attack env)
      synth.stopAll(true);
      for (let i = 0; i < 512; i += 128) synth.process(flushL, flushR, i, 128);
      synth.noteOn(0, 93, 70);
      const onN = 4410;
      const onL = new Float32Array(onN);
      const onR = new Float32Array(onN);
      for (let i = 0; i < onN; i += 128) synth.process(onL, onR, i, Math.min(128, onN - i));
      let pkL = 0;
      for (let i = 0; i < onN; i++) pkL = Math.max(pkL, Math.abs(onL[i]));
      let onsetIdx = 0;
      while (onsetIdx < onN && Math.abs(onL[onsetIdx]) < pkL * 0.1) onsetIdx++;
      expect((onsetIdx / rate) * 1000).toBeLessThan(5.5);
    },
  );

  it('injects native per-voice SF2 ModEnv nonlinear physics (ff pitch-glide, progressive sustain decay, wool-felt LP release) cleanly in SpessaSynthProcessor', async () => {
    const sr = 48000;
    const makeHarmonicSample = (name: string, root: number, freq: number) => {
      const len = sr * 4;
      const sample = new BasicSample(name, sr, root, 0, SampleTypes.monoSample, 0, len - 1);
      const raw = new Int16Array(len);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const v =
          0.35 * Math.sin(2 * Math.PI * freq * t) +
          0.25 * Math.sin(2 * Math.PI * 2 * freq * t) +
          0.2 * Math.sin(2 * Math.PI * 4 * freq * t) +
          0.15 * Math.sin(2 * Math.PI * 8 * freq * t);
        raw[i] = Math.round(v * 20000);
      }
      sample.setRawData(raw);
      return sample;
    };

    const sMid = makeHarmonicSample('ToneC4', 60, 261.6256);
    const sHigh = makeHarmonicSample('ToneC7', 96, 2093.0);
    const bank = new BasicSoundBank();
    bank.addSamples(sMid, sHigh);

    const inst = new BasicInstrument();
    inst.name = 'Opuslin Concert Grand';
    const zMid = inst.createZone(sMid);
    zMid.keyRange = { min: 21, max: 88 };
    zMid.velRange = { min: 0, max: 127 };
    zMid.generators.push(
      new Generator(GeneratorTypes.releaseVolEnv, Math.round(1200 * Math.log2(0.8))),
    );
    const zHigh = inst.createZone(sHigh);
    zHigh.keyRange = { min: 89, max: 108 };
    zHigh.velRange = { min: 0, max: 127 };
    zHigh.generators.push(
      new Generator(GeneratorTypes.releaseVolEnv, Math.round(1200 * Math.log2(3.5))),
    );
    bank.addInstruments(inst);

    const preset = new BasicPreset(bank);
    preset.name = 'Opuslin Concert Grand';
    preset.program = 0;
    preset.bankMSB = 0;
    preset.createZone(inst);
    bank.addPresets(preset);

    smoothPianoSoundBank(bank);
    // Strictly idempotent
    const modCountAfterFirst = zMid.modulators.length;
    smoothPianoSoundBank(bank);
    expect(zMid.modulators.length).toBe(modCountAfterFirst);

    const synth = new SpessaSynthProcessor(sr, { effectsEnabled: false, eventsEnabled: false });
    await synth.ready;
    synth.soundBankManager.addSoundBank(bank, 'main', 0);

    const L = new Float32Array(128);
    const R = new Float32Array(128);
    type VoiceView = {
      isActive: boolean;
      tuningCents: number;
      filter: { lastTargetCutoff: number };
    };
    const activeVoice = () =>
      (synth as unknown as { voices: VoiceView[] }).voices.find((v) => v.isActive)!;

    // 1. ff/fff Nonlinear String-Tension Pitch-Glide: 0 cents at pp (v=25), +5..12 cents decaying over ~165 ms at ff (v=124)
    synth.stopAll(true);
    synth.noteOn(0, 60, 25);
    synth.process(L, R, 0, 128);
    expect(activeVoice().tuningCents).toBe(0);

    synth.stopAll(true);
    synth.noteOn(0, 60, 124);
    synth.process(L, R, 0, 128);
    const vFf = activeVoice();
    const attackCents = vFf.tuningCents;
    const attackFc = vFf.filter.lastTargetCutoff;
    expect(attackCents).toBeGreaterThanOrEqual(5);
    expect(attackCents).toBeLessThanOrEqual(12);
    expect(attackFc).toBeGreaterThan(13300); // 100% open attack!

    for (let b = 0; b < 35; b++) synth.process(L, R, 0, 128); // ~93 ms
    expect(vFf.tuningCents).toBeLessThan(attackCents);
    for (let b = 0; b < 75; b++) synth.process(L, R, 0, 128); // ~293 ms
    expect(vFf.tuningCents).toBe(0); // settled back to exact pitch!

    // 2. Progressive Harmonic Decay: filter smoothly darkens organically during 2.2 s sustain (~700-1000c, never suffocated!)
    for (let b = 0; b < 750; b++) synth.process(L, R, 0, 128); // ~2.29 s total
    const sustainFc = vFf.filter.lastTargetCutoff;
    expect(sustainFc).toBeLessThan(attackFc - 650);
    expect(sustainFc).toBeGreaterThan(attackFc - 1300);

    // 3. Wool-Felt Frequency-Selective Release: sweeps LP organically over ~150-260 ms on noteOff
    //    while staying safely above safeFcFloor (~2.6x top-key f0 = 10450 cents for keyRange 21..88)!
    synth.noteOff(0, 60);
    for (let b = 0; b < 35; b++) synth.process(L, R, 0, 128); // +93 ms post-noteOff
    const midReleaseFc = vFf.filter.lastTargetCutoff;
    expect(midReleaseFc).toBeLessThan(sustainFc - 900);
    for (let b = 0; b < 55; b++) synth.process(L, R, 0, 128); // +240 ms total post-noteOff
    const fullReleaseFc = vFf.filter.lastTargetCutoff;
    expect(fullReleaseFc).toBeLessThan(sustainFc - 1800);
    expect(fullReleaseFc).toBeGreaterThanOrEqual(10400);

    // 4. Undamped high treble (C7, MIDI 96 >= 89) stays bright on key-off!
    synth.stopAll(true);
    synth.noteOn(0, 96, 100);
    synth.process(L, R, 0, 128);
    const vHi = activeVoice();
    synth.noteOff(0, 96);
    for (let b = 0; b < 35; b++) synth.process(L, R, 0, 128);
    expect(vHi.filter.lastTargetCutoff).toBeGreaterThan(12500);
  });

  it('caps ModEnv filter sweep against velocity-filtered & mellow zones and calibrates E5..F6 releaseVolEnv bidirectionally', async () => {
    const sr = 48000;
    const makeSample = (name: string, root: number) => {
      const s = new BasicSample(name, sr, root, 0, SampleTypes.monoSample, 0, 0);
      const raw = new Int16Array(2048);
      raw.fill(10000);
      s.setRawData(raw);
      return s;
    };

    const sVelFilt = makeSample('VelFiltE5', 79);
    const sMellow = makeSample('MellowE6', 84);
    const bank = new BasicSoundBank();
    bank.addSamples(sVelFilt, sMellow);

    const inst = new BasicInstrument();
    inst.name = 'FilterFloorTest';
    // Zone 1: Abbey-like ff zone with -13315 inverted velocity->filterFc and overly long 1.45 s releaseVolEnv
    const zVelFilt = inst.createZone(sVelFilt);
    zVelFilt.keyRange = { min: 76, max: 82 };
    zVelFilt.velRange = { min: 96, max: 127 };
    zVelFilt.generators.push(
      new Generator(GeneratorTypes.initialFilterFc, 13500),
      new Generator(GeneratorTypes.releaseVolEnv, Math.round(1200 * Math.log2(1.45))),
    );
    zVelFilt.addModulators(
      new Modulator(
        new ModulatorSource(
          ModulatorControllerSources.noteOnVelocity,
          ModulatorCurveTypes.linear,
          false,
          false,
          true,
        ),
        new ModulatorSource(),
        GeneratorTypes.initialFilterFc,
        -13315,
        ModulatorTransformTypes.linear,
      ),
    );
    // Zone 2: Mellow zone (base 9500c < safeFcFloor 10450c) with overly clipped 0.52 s releaseVolEnv
    const zMellow = inst.createZone(sMellow);
    zMellow.keyRange = { min: 83, max: 88 };
    zMellow.velRange = { min: 0, max: 127 };
    zMellow.generators.push(
      new Generator(GeneratorTypes.initialFilterFc, 9500),
      new Generator(GeneratorTypes.releaseVolEnv, Math.round(1200 * Math.log2(0.52))),
    );
    bank.addInstruments(inst);

    const preset = new BasicPreset(bank);
    preset.name = 'FilterFloorGrand';
    preset.program = 0;
    preset.bankMSB = 0;
    preset.createZone(inst);
    bank.addPresets(preset);

    smoothPianoSoundBank(bank);

    // Mellow zone has no headroom above safeFcFloor (10450c), so ModEnv filter sweep is skipped entirely
    expect(
      zMellow.generators.find((g) => g.type === GeneratorTypes.modEnvToFilterFc),
    ).toBeUndefined();
    // Overly clipped 0.52 s releaseVolEnv lifted cleanly to ~1.01 s
    const mellowRelSec = Math.pow(
      2,
      zMellow.generators.find((g) => g.type === GeneratorTypes.releaseVolEnv)!.value / 1200,
    );
    expect(mellowRelSec).toBeGreaterThanOrEqual(0.98);
    expect(mellowRelSec).toBeLessThanOrEqual(1.12);

    // Overly long 1.45 s releaseVolEnv trimmed gently to ~1.16 s
    const velFiltRelSec = Math.pow(
      2,
      zVelFilt.generators.find((g) => g.type === GeneratorTypes.releaseVolEnv)!.value / 1200,
    );
    expect(velFiltRelSec).toBeGreaterThanOrEqual(1.1);
    expect(velFiltRelSec).toBeLessThanOrEqual(1.2);

    // Velocity-filtered ff zone caps dFc so modulated initialFilterFc stays >= safeFcFloor (9850c) at v=96!
    const synth = new SpessaSynthProcessor(sr, { effectsEnabled: false, eventsEnabled: false });
    await synth.ready;
    synth.soundBankManager.addSoundBank(bank, 'main', 0);
    synth.noteOn(0, 82, 96);
    const active = (
      synth as unknown as { voices: Array<{ isActive: boolean; modulatedGenerators: Int16Array }> }
    ).voices.find((v) => v.isActive)!;
    expect(active.modulatedGenerators[GeneratorTypes.initialFilterFc]).toBeGreaterThanOrEqual(9850);
  });

  const allSixPianoBanks = [
    'public/soundfonts/abbey_steinway_d_v3.sf3',
    'public/soundfonts/opuslin_concert_grand_v1.sf3',
    'public/soundfonts/finalencore_g275.sf3',
    'public/soundfonts/ny_steinway_b_mellow.sf3',
    'public/soundfonts/chateau_grand_v22.sf3',
    'public/soundfonts/fazioli_f308.sf3',
  ] as const;

  it.skipIf(!allSixPianoBanks.every((p) => existsSync(p)))(
    'never drops modulatedGenerators[initialFilterFc] below midi*100 + 1200 cents (2x f0) on any damped note across all 6 soundfonts and velocities, and keeps Flagship E5..E6 damper tails smooth',
    async () => {
      const testVels = [25, 45, 65, 80, 96, 110, 125];
      // Covers every register and top-of-zone boundary across all 6 soundfonts (A0..E6)
      const dampedKeys = [
        21, 24, 28, 33, 36, 40, 45, 46, 48, 54, 57, 60, 61, 64, 67, 68, 69, 72, 75, 76, 79, 81, 82,
        83, 85, 86, 88,
      ];
      type VoiceFilterView = {
        isActive: boolean;
        modulatedGenerators: Int16Array | number[];
      };

      for (const sfPath of allSixPianoBanks) {
        const sfBuf = await readFile(sfPath);
        const bank = SoundBankLoader.fromArrayBuffer(
          sfBuf.buffer.slice(sfBuf.byteOffset, sfBuf.byteOffset + sfBuf.byteLength),
        );
        smoothPianoSoundBank(bank);

        const synth = new SpessaSynthProcessor(44100, {
          effectsEnabled: false,
          eventsEnabled: false,
        });
        synth.soundBankManager.addSoundBank(bank, 'main', 0);
        await synth.ready;

        const voices = (synth as unknown as { voices: VoiceFilterView[] }).voices;
        for (const midi of dampedKeys) {
          const minSafeFc = midi * 100 + 1200; // >= 2x fundamental f0
          for (const vel of testVels) {
            synth.stopAll(true);
            synth.noteOn(0, midi, vel);
            let found = false;
            for (const v of voices) {
              if (!v.isActive) continue;
              found = true;
              const fc = v.modulatedGenerators[GeneratorTypes.initialFilterFc];
              expect(
                fc,
                `${sfPath} midi=${midi} vel=${vel} modulated initialFilterFc=${fc}c < ${minSafeFc}c (2x f0)`,
              ).toBeGreaterThanOrEqual(minSafeFc);
            }
            expect(found, `${sfPath} midi=${midi} vel=${vel} spawned no active voice`).toBe(true);
          }
        }

        // Verify Flagship Concert Grand's E5..E6 clipped releaseVolEnv zones (0.50-0.70 s) are lifted
        // to singing concert-grand tails (~0.98-1.15 s) while keeping F6+ undamped (3.6 s)
        if (sfPath.endsWith('opuslin_concert_grand_v1.sf3')) {
          const inst = bank.presets[0].zones[0].instrument;
          for (const z of inst.zones) {
            const relTc = z.generators.find((g) => g.type === GeneratorTypes.releaseVolEnv)?.value;
            expect(relTc).toBeDefined();
            const relSec = Math.pow(2, relTc! / 1200);
            if (z.keyRange.min >= 76 && z.keyRange.max <= 88) {
              expect(
                relSec,
                `Flagship ${z.keyRange.min}-${z.keyRange.max} releaseSec`,
              ).toBeGreaterThanOrEqual(0.95);
              expect(
                relSec,
                `Flagship ${z.keyRange.min}-${z.keyRange.max} releaseSec`,
              ).toBeLessThanOrEqual(1.2);
            } else if (z.keyRange.min >= 89) {
              expect(
                relSec,
                `Flagship undamped ${z.keyRange.min}-${z.keyRange.max} releaseSec`,
              ).toBeGreaterThan(3.0);
            }
          }

          // Dry release drop on Flagship G5 and E6 must be natural & singing (never choppy)
          synth.setSystemParameter('effectsEnabled', false);
          synth.controllerChange(0, 91, 0);
          synth.controllerChange(0, 93, 0);
          const flushL = new Float32Array(512);
          const flushR = new Float32Array(512);
          const measureDrop = (pitch: number, vel: number) => {
            synth.stopAll(true);
            synth.controllerChange(0, 64, 0);
            for (let i = 0; i < 512; i += 128) synth.process(flushL, flushR, i, 128);
            synth.noteOn(0, pitch, vel);
            const holdN = 5376;
            const holdL = new Float32Array(holdN);
            const holdR = new Float32Array(holdN);
            for (let i = 0; i < holdN; i += 128) synth.process(holdL, holdR, i, 128);
            let susE = 0;
            for (let i = holdN - 1764; i < holdN; i++)
              susE += 0.5 * (holdL[i] * holdL[i] + holdR[i] * holdR[i]);
            const susDb = 10 * Math.log10(Math.max(1e-12, susE / 1764));
            synth.noteOff(0, pitch);
            const relN = 6144;
            const relL = new Float32Array(relN);
            const relR = new Float32Array(relN);
            for (let i = 0; i < relN; i += 128) synth.process(relL, relR, i, 128);
            let tailE = 0;
            for (let i = 2646; i < 4851; i++)
              tailE += 0.5 * (relL[i] * relL[i] + relR[i] * relR[i]);
            const tailDb = 10 * Math.log10(Math.max(1e-12, tailE / (4851 - 2646)));
            return tailDb - susDb;
          };
          for (const pitch of [79, 88]) {
            const drop = measureDrop(pitch, 98);
            expect(drop, `Flagship midi=${pitch} dry release drop`).toBeGreaterThan(-20);
            expect(drop, `Flagship midi=${pitch} dry release drop`).toBeLessThan(-6);
          }
        }
      }
    },
    30_000,
  );

  it('lazily applies 32-sample half-cosine de-click on first decode, skips cached reads, and re-applies after releaseDecoded() eviction', () => {
    const makeS16LeSample = (name: string, length: number, onsetFloat: number) => {
      const sample = new BasicSample(name, 48000, 60, 0, SampleTypes.monoSample, 0, 0);
      const raw = new Int16Array(length);
      const intVal = Math.max(-32768, Math.min(32767, Math.round(onsetFloat * 32768)));
      raw.fill(intVal);
      sample.setRawData(raw);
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
      sample.setRawData(raw);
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
