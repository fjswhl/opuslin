import {
  Generator,
  GeneratorTypes,
  Modulator,
  ModulatorControllerSources,
  ModulatorCurveTypes,
  ModulatorSource,
  ModulatorTransformTypes,
  type BasicSample,
  type BasicSoundBank,
} from 'spessasynth_core';

// Measured per-register 85 -> 86 calibration for Abbey Steinway D (ABrange1..ABrange11):
// tuple = [attenSoftDb, attenLoudDb, upperStartFc] (10 SF2 units = 1.00 dB over globalZone attenuation).
const ABBEY_CAL: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1.9, 9000],
  [0, 0.5, 7600],
  [0, 0.8, 6600],
  [3.6, 0, 8700],
  [0, 0.2, 7400],
  [0, 1.1, 9300],
  [1.6, 0, 7950],
  [0, 1.1, 9800],
  [0, 0.5, 10800],
  [2.5, 0, 11800],
  [0, 0.4, 12100],
];

function getAbbeyCal(name: string) {
  if (!name.startsWith('ABrange')) return undefined;
  const idx = Number(name.slice(7)) - 1;
  return idx >= 0 && idx < ABBEY_CAL.length ? ABBEY_CAL[idx] : undefined;
}

const MIN_CLICK_FREE_ATTACK_TC = -10400; // ~2.46 ms: guarantees startsAtPeak=false (zero sample-0 click) while preserving crisp hammer transient
const ABBEY5_SOFT_FELT_ATTACK_MOD_TC = 1950; // Expands click-free 2.46 ms ff attack smoothly to ~7.4 ms soft-felt cushion at pp
const DECLICK_SAMPLES = 32;
const DECLICK_ONSET_THRESHOLD = 0.0003;
const lazyDeclickWrappedSamples = new WeakSet<object>();

/**
 * De-clicks SF3 Ogg-Vorbis priming DC/step offsets at sample 0 using a 32-sample
 * (~0.67 ms @ 48 kHz) half-cosine fade-in, applied in place.
 */
export function applySampleOnsetDeclick(pcm: Float32Array): void {
  if (pcm.length >= DECLICK_SAMPLES && Math.abs(pcm[0]) > DECLICK_ONSET_THRESHOLD) {
    for (let i = 0; i < DECLICK_SAMPLES; i++) {
      pcm[i] *= 0.5 * (1 - Math.cos((Math.PI * i) / DECLICK_SAMPLES));
    }
  }
}

/**
 * Attaches an idempotent lazy de-click wrapper to every sample in `bank.samples`.
 * Runs `applySampleOnsetDeclick` only when `getAudioData()` transitions a sample
 * from undecoded (`isDecoded === false`) to decoded (`isDecoded === true`), so
 * cached reads are never double-faded and evicted samples (`releaseDecoded()`)
 * are automatically de-clicked again on subsequent decode.
 */
export function attachLazySampleDeclick(bank: BasicSoundBank): void {
  if (!Array.isArray(bank.samples)) return;
  for (const sample of bank.samples) {
    if (
      !sample ||
      typeof sample.getAudioData !== 'function' ||
      lazyDeclickWrappedSamples.has(sample)
    ) {
      continue;
    }
    const origGetAudioData = sample.getAudioData;
    lazyDeclickWrappedSamples.add(sample);
    sample.getAudioData = function (this: BasicSample): Float32Array {
      const wasDecoded = this.isDecoded;
      const pcm = origGetAudioData.call(this);
      if (!wasDecoded && this.isDecoded) {
        applySampleOnsetDeclick(pcm);
      }
      return pcm;
    };
  }
}

function ensureClickFreeAttack(generators: Generator[], globalAttack: number | undefined) {
  const existing = generators.find((g) => g.type === GeneratorTypes.attackVolEnv);
  if (existing) {
    if (existing.value < MIN_CLICK_FREE_ATTACK_TC) existing.value = MIN_CLICK_FREE_ATTACK_TC;
    return;
  }
  if (globalAttack === undefined || globalAttack < MIN_CLICK_FREE_ATTACK_TC) {
    generators.push(new Generator(GeneratorTypes.attackVolEnv, MIN_CLICK_FREE_ATTACK_TC));
  }
}

function applyAbbey5SoftFeltAttack(inst: {
  name: string;
  zones: Array<{
    sample?: object | null;
    generators: Generator[];
    modulators: readonly Modulator[];
    setModulators(m: readonly Modulator[]): void;
    addModulators(...m: Modulator[]): void;
  }>;
}) {
  if (!inst.name.startsWith('AB5range')) return;
  for (const iz of inst.zones) {
    if (!iz.sample) continue;
    iz.generators = iz.generators.filter((g) => g.type !== GeneratorTypes.attackVolEnv);
    iz.generators.push(new Generator(GeneratorTypes.attackVolEnv, MIN_CLICK_FREE_ATTACK_TC));
    iz.setModulators(iz.modulators.filter((m) => m.destination !== GeneratorTypes.attackVolEnv));
    const atkSrc = new ModulatorSource(
      ModulatorControllerSources.noteOnVelocity,
      ModulatorCurveTypes.linear,
      false,
      false,
      true, // inverted: 1 at vel=0 (+1950 tc -> ~7.4ms velvet cushion), 0 at vel=127 (2.46ms crisp ff)
    );
    iz.addModulators(
      new Modulator(
        atkSrc,
        new ModulatorSource(),
        GeneratorTypes.attackVolEnv,
        ABBEY5_SOFT_FELT_ATTACK_MOD_TC,
        ModulatorTransformTypes.linear,
      ),
    );
  }
}

function addAttenuation(generators: Generator[], globalAtten: number, db: number) {
  const add = Math.round(db * 10);
  if (add <= 0) return;
  const existing = generators.find((g) => g.type === GeneratorTypes.initialAttenuation);
  if (existing) existing.value += add;
  else generators.push(new Generator(GeneratorTypes.initialAttenuation, globalAtten + add));
}

/**
 * Eliminates hard velocity-layer filter staircases and layer-boundary loudness reversals
 * in piano SoundBanks directly in memory (< 1 ms, zero audio phase artifacts, zero extra download).
 *
 * 1. Detects identical-sample velocity buckets separated only by hard-stepped static `initialFilterFc`
 *    (such as Abbey Steinway D's 44 stepped zones and Chateau Grand's 12 stepped zones) and collapses
 *    each staircase into a single zone driven by a smooth key-tracked `noteOnVelocity -> initialFilterFc`
 *    SF2 modulator.
 * 2. Applies measured per-register boundary loudness & brightness alignment for Abbey Steinway D
 *    (`ABrange1..ABrange11`) so `vel 1..127` progresses smoothly without sudden hard/soft timbre jumps
 *    or negative loudness drops across the 85->86 layer boundary.
 */
export function smoothPianoSoundBank(bank: BasicSoundBank): number {
  attachLazySampleDeclick(bank);
  let mergedGroups = 0;

  for (const preset of bank.presets) {
    // Only acoustic piano family presets (GM bank 0, program 0..7)
    if (preset.bankMSB !== 0 || preset.program > 7) continue;

    const visitedInsts = new Set<object>();
    for (const pz of preset.zones) {
      const inst = pz.instrument;
      if (!inst || visitedInsts.has(inst)) continue;
      visitedInsts.add(inst);

      // Guarantee click-free volume-envelope onset across every piano zone (including
      // lazily-decoded SF3 Ogg-Vorbis samples that can have non-zero priming at sample 0).
      const globalAttack = inst.globalZone.generators.find(
        (g) => g.type === GeneratorTypes.attackVolEnv,
      )?.value;
      for (const iz of inst.zones) {
        if (iz.sample) ensureClickFreeAttack(iz.generators, globalAttack);
      }
      // Physical soft-felt hammer velocity-to-attack response for 5-layer Abbey Steinway D
      applyAbbey5SoftFeltAttack(inst);

      // Group instrument zones sharing the exact same sample & keyRange
      const groups = new Map<string, typeof inst.zones>();
      for (const iz of inst.zones) {
        if (!iz.sample) continue;
        const key = `${iz.sample.name}|${iz.keyRange.min}-${iz.keyRange.max}`;
        let list = groups.get(key);
        if (!list) {
          list = [];
          groups.set(key, list);
        }
        list.push(iz);
      }

      const steppedEntries: Array<{
        key: string;
        zones: typeof inst.zones;
        minV: number;
        maxV: number;
      }> = [];
      for (const [key, list] of groups.entries()) {
        if (list.length < 2) continue;
        list.sort((a, b) => a.velRange.min - b.velRange.min);
        steppedEntries.push({
          key,
          zones: list,
          minV: list[0].velRange.min,
          maxV: list[list.length - 1].velRange.max,
        });
      }
      if (!steppedEntries.length) continue;

      const abbeyCal = getAbbeyCal(inst.name);
      const globalAtten =
        inst.globalZone.generators.find((g) => g.type === GeneratorTypes.initialAttenuation)
          ?.value ?? 0;
      const keepZones: typeof inst.zones = [];
      const handled = new Set<object>();

      for (const iz of inst.zones) {
        if (handled.has(iz)) continue;
        const key = iz.sample ? `${iz.sample.name}|${iz.keyRange.min}-${iz.keyRange.max}` : null;
        const entry = key ? steppedEntries.find((e) => e.key === key) : undefined;
        if (!entry) {
          keepZones.push(iz);
          continue;
        }

        const { zones: grp, minV, maxV } = entry;
        for (const z of grp) handled.add(z);

        const fcs = grp.map((z) => {
          const g = z.generators.find((x) => x.type === GeneratorTypes.initialFilterFc);
          return g ? g.value : 13500;
        });
        const loFc = Math.min(...fcs);
        const hiFc = Math.max(...fcs);
        if (hiFc - loFc < 400) {
          for (const z of grp) keepZones.push(z);
          continue;
        }

        // Collapse staircase into a single continuous zone spanning [minV..maxV]
        const baseZone = grp[grp.length - 1];
        baseZone.velRange = { min: minV, max: maxV };
        baseZone.generators = baseZone.generators.filter(
          (g) => g.type !== GeneratorTypes.initialFilterFc,
        );
        // Avoid double-adding if called more than once on the same bank instance
        baseZone.setModulators(
          baseZone.modulators.filter((m) => m.destination !== GeneratorTypes.initialFilterFc),
        );

        // Key-tracked minimum cutoff (at least +1400 cents above top key fundamental so high treble never muffles)
        const topKey =
          pz.keyRange.max >= 0
            ? pz.keyRange.max
            : baseZone.keyRange.max >= 0
              ? baseZone.keyRange.max
              : 72;
        const safeMinFc = Math.min(13000, Math.max(6400, topKey * 100 + 1400));

        const isUpperLayer = minV >= 70 && maxV >= 120;
        if (isUpperLayer) {
          const fracAtMin = Math.max(0.15, (127 - minV) / 127);
          const rawStartFc = abbeyCal ? abbeyCal[2] : Math.max(8200, Math.min(9200, loFc - 800));
          const targetAtMin = Math.max(safeMinFc, Math.min(13200, rawStartFc));
          const negAmount = -Math.min(18000, Math.round((13500 - targetAtMin) / fracAtMin));
          baseZone.generators.push(new Generator(GeneratorTypes.initialFilterFc, 13500));
          if (negAmount < -150) {
            const src = new ModulatorSource(
              ModulatorControllerSources.noteOnVelocity,
              ModulatorCurveTypes.linear,
              false,
              false,
              true,
            );
            baseZone.addModulators(
              new Modulator(
                src,
                new ModulatorSource(),
                GeneratorTypes.initialFilterFc,
                negAmount,
                ModulatorTransformTypes.linear,
              ),
            );
          }
          if (abbeyCal && abbeyCal[1] > 0) {
            addAttenuation(baseZone.generators, globalAtten, abbeyCal[1]);
          }
        } else {
          // Soft/lower layer (e.g. 0..85): smooth linear ramp reaching 13500 (open) right at maxV
          const targetAtLow = Math.max(safeMinFc, loFc - 250);
          const vLo = Math.max(20, Math.round(maxV * 0.35));
          const slopePerVel = (13500 - targetAtLow) / Math.max(15, maxV - vLo);
          const posAmount = Math.min(16000, Math.round(slopePerVel * 127));
          const baseFc = Math.max(1500, Math.min(13500, Math.round(13500 - slopePerVel * maxV)));
          baseZone.generators.push(new Generator(GeneratorTypes.initialFilterFc, baseFc));
          if (posAmount > 150) {
            const src = new ModulatorSource(
              ModulatorControllerSources.noteOnVelocity,
              ModulatorCurveTypes.linear,
              false,
              false,
              false,
            );
            baseZone.addModulators(
              new Modulator(
                src,
                new ModulatorSource(),
                GeneratorTypes.initialFilterFc,
                posAmount,
                ModulatorTransformTypes.linear,
              ),
            );
          }
          if (abbeyCal && abbeyCal[0] > 0) {
            addAttenuation(baseZone.generators, globalAtten, abbeyCal[0]);
          }
        }

        keepZones.push(baseZone);
        mergedGroups++;
      }

      inst.zones = keepZones;
    }
  }

  return mergedGroups;
}
