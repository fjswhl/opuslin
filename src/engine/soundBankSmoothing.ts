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
const ABBEY5_SOFT_FELT_ATTACK_MOD_TC = 1200; // Crisp 2.46 ms ff -> ~3.33 ms mf -> ~4.42 ms warm soft-felt cushion at pp
const DECLICK_SAMPLES = 32;
const DECLICK_ONSET_THRESHOLD = 0.0003;
const UNDAMPED_TREBLE_MIDI = 89; // F6..C8 have no physical felt dampers on a concert grand
const LN10_OVER_20 = Math.LN10 / 20;

const lazyDeclickWrappedSamples = new WeakSet<object>();
const abbey5BrightnessInsts = new WeakSet<object>();
const abbey5AttackInsts = new WeakSet<object>();
const abbey5RepairedInsts = new WeakSet<object>();
const abbey7MakeupInsts = new WeakSet<object>();
const physicsAppliedZones = new WeakSet<object>();

// Measured per-register key-tracked layer-bottom filter cutoffs (SF2 cents) for 5-layer Abbey Steinway D
// (`AB5range1..AB5range11`): tuple = [pp@v10, p@v35, mp@v59, mf@v77].
// Each layer smoothly ramps to 13500 cents (completely open) at its top velocity so Abbey's authentic
// natural tone is preserved at every layer peak while intra-layer crescendo blooms seamlessly and
// layer-boundary spectral centroid jumps (especially p->mp and mp->mf) smooth from up to 1.55x down to <= 1.15x.
// High treble (`AB5range9..11`) stays wide open so bell-like treble harmonics are NEVER muffled.
const AB5_BRIGHTNESS_CAL: ReadonlyArray<readonly [number, number, number, number]> = [
  [7600, 8200, 8100, 7850], // AB5range1  (A0..A1,   21..33)
  [7600, 8100, 8000, 7750], // AB5range2  (A#1..E2,  34..40)
  [7700, 8200, 8100, 7850], // AB5range3  (F2..B2,   41..47)
  [8400, 9100, 8900, 8650], // AB5range4  (C3..F#3,  48..54)
  [8500, 8900, 8750, 8500], // AB5range5  (G3..C#4,  55..61)
  [8900, 9400, 9200, 8950], // AB5range6  (D4..G#4,  62..68)
  [9500, 9900, 9750, 9400], // AB5range7  (A4..D#5,  69..75)
  [10400, 10800, 10600, 10050], // AB5range8  (E5..A#5,  76..82)
  [12200, 13500, 13500, 13500], // AB5range9  (B5..F6,   83..89) - gentle ppp velvet only, treble wide open
  [13500, 13500, 13500, 13500], // AB5range10 (F#6..C7,  90..96) - untouched crystalline treble
  [13500, 13500, 13500, 13500], // AB5range11 (C#7..C8,  97..108) - untouched crystalline treble
];

// Measured 0-MB Acoustic Engine 3.0 calibration for 5-layer Abbey Steinway D (`AB5range1..AB5range11`):
// tuple = [levelGainDb, rawPanDiffDb (R - L), targetPanDiffDb (smooth monotonic pianist perspective)].
// Compensates the -6.5 dB melody-register crater in AB5range7 (A4..D#5), follows a natural warm
// concert-grand register slope (preserving full 100-300 Hz bass weight vs 1-3 kHz upper midrange),
// and flattens the chaotic C#4->D4 (+9.34 dB) stereo pan teleport while keeping all 44 boundaries monotonic!
const AB5_RANGE_REPAIR: ReadonlyArray<readonly [number, number, number]> = [
  [-0.2, 0.72, -3.0], // AB5range1  (A0..A1)
  [0.2, -0.96, -2.4], // AB5range2  (A#1..E2)
  [0.2, 0.52, -1.8], // AB5range3  (F2..B2)
  [-1.0, -0.59, -1.1], // AB5range4  (C3..F#3)
  [0.5, -2.96, -0.4], // AB5range5  (G3..C#4)
  [1.1, 6.88, 0.3], // AB5range6  (D4..G#4)  - flattens +9.34 dB C#4->D4 teleport!
  [6.3, 5.07, 1.0], // AB5range7  (A4..D#5) - repairs -6.5 dB melody crater along natural concert slope!
  [-2.7, 0.26, 1.6], // AB5range8  (E5..A#5) - natural upper-mid taper (restores warm bass balance)
  [1.8, 3.77, 2.2], // AB5range9  (B5..F6)
  [-0.5, 1.97, 2.7], // AB5range10 (F#6..C7)
  [4.5, -0.7, 3.2], // AB5range11 (C#7..C8)
];

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function secToTimecents(sec: number): number {
  return Math.round(1200 * Math.log2(Math.max(1e-4, sec)));
}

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
 * Trims excessive pre-transient digital silence baked into legacy Abbey v3 (`AB5-*`)
 * samples (e.g. 19 ms lag in `AB5range1`, 7.5–11.1 ms lag in `AB5range10`) down to
 * a clean 0.5 ms pre-attack guard, keeping loop points aligned and strictly idempotent
 * across lazy decode & `releaseDecoded()` eviction.
 */
function trimAbbey5PreTransientLag(sample: BasicSample, pcm: Float32Array): void {
  const sr = sample.sampleRate || 48000;
  const peakScanEnd = Math.min(pcm.length, Math.round(0.06 * sr));
  if (peakScanEnd <= DECLICK_SAMPLES) return;

  let peak = 0;
  for (let i = 0; i < peakScanEnd; i++) {
    const a = pcm[i] < 0 ? -pcm[i] : pcm[i];
    if (a > peak) peak = a;
  }
  if (peak <= 1e-4) return;

  const thr = peak * 0.04;
  const onsetScanEnd = Math.min(pcm.length, Math.round(0.035 * sr));
  let onset = 0;
  while (onset < onsetScanEnd && Math.abs(pcm[onset]) < thr) onset++;

  const guard = Math.round(0.0005 * sr); // preserve 0.5 ms pre-transient hammer rise
  const minTrim = Math.round(0.002 * sr); // only trim lags >= 2 ms
  const trim = onset - guard;
  if (trim < minTrim) return;

  const loopStart = sample.loopStart ?? 0;
  const loopEnd = sample.loopEnd ?? 0;
  if (loopStart > 0 && loopEnd > loopStart && loopStart < pcm.length) {
    // Keep loopStart/loopEnd bit-exact (WavetableOscillator reads them before getPlayableAudio!)
    // by shifting only the pre-loop region and cosine-crossfading smoothly into the loop boundary.
    const xfade = Math.min(2048, Math.max(128, loopStart >> 3));
    if (trim + xfade >= loopStart) return;
    const xStart = loopStart - xfade;
    pcm.copyWithin(0, trim, trim + xStart);
    for (let i = 0; i < xfade; i++) {
      const w = 0.5 * (1 - Math.cos((Math.PI * i) / xfade));
      const shifted = pcm[xStart + i + trim];
      const orig = pcm[xStart + i];
      pcm[xStart + i] = shifted * (1 - w) + orig * w;
    }
    return;
  }

  pcm.copyWithin(0, trim);
  pcm.fill(0, pcm.length - trim);
}

type PlayableSampleInternal = BasicSample & {
  getPlayableAudio?: () => Float32Array | undefined;
};

/**
 * Attaches an idempotent lazy de-click (and Abbey v3 pre-transient onset-lag trim)
 * wrapper to every sample in `bank.samples`. Intercepts `getPlayableAudio()` (used by
 * both `WavetableOscillator` and `getAudioData()` in `spessasynth_core` v4+) and falls
 * back to `getAudioData()` when `getPlayableAudio` is absent. Runs only when a sample
 * transitions from undecoded (`isDecoded === false`) to decoded (`isDecoded === true`),
 * so cached reads are never double-processed and evicted samples (`releaseDecoded()`)
 * are automatically trimmed and de-clicked identically on subsequent decode.
 */
export function attachLazySampleDeclick(bank: BasicSoundBank): void {
  if (!Array.isArray(bank.samples)) return;
  for (const rawSample of bank.samples) {
    const sample = rawSample as PlayableSampleInternal;
    if (!sample || lazyDeclickWrappedSamples.has(sample)) continue;
    const isAbbey5Sample = typeof sample.name === 'string' && sample.name.startsWith('AB5-');

    if (typeof sample.getPlayableAudio === 'function') {
      const origGetPlayable = sample.getPlayableAudio;
      lazyDeclickWrappedSamples.add(sample);
      sample.getPlayableAudio = function (this: PlayableSampleInternal): Float32Array | undefined {
        const wasDecoded = this.isDecoded;
        const pcm = origGetPlayable.call(this);
        if (!wasDecoded && this.isDecoded && pcm) {
          if (isAbbey5Sample) trimAbbey5PreTransientLag(this, pcm);
          applySampleOnsetDeclick(pcm);
        }
        return pcm;
      };
      continue;
    }

    if (typeof sample.getAudioData === 'function') {
      const origGetAudioData = sample.getAudioData;
      lazyDeclickWrappedSamples.add(sample);
      sample.getAudioData = function (this: BasicSample): Float32Array {
        const wasDecoded = this.isDecoded;
        const pcm = origGetAudioData.call(this);
        if (!wasDecoded && this.isDecoded) {
          if (isAbbey5Sample) trimAbbey5PreTransientLag(this, pcm);
          applySampleOnsetDeclick(pcm);
        }
        return pcm;
      };
    }
  }
}

function setOrReplaceGenerator(
  generators: Generator[],
  type: (typeof GeneratorTypes)[keyof typeof GeneratorTypes],
  value: number,
) {
  const existing = generators.find((g) => g.type === type);
  if (existing) existing.value = value;
  else generators.push(new Generator(type, value));
}

function addGainCb(generators: Generator[], deltaCb: number) {
  const add = Math.round(deltaCb);
  if (add === 0) return;
  const existing = generators.find((g) => g.type === GeneratorTypes.gain);
  const next = clamp((existing?.value ?? 0) + add, -1440, 1440);
  if (existing) existing.value = next;
  else generators.push(new Generator(GeneratorTypes.gain, next));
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

type SmoothableZone = {
  sample?: { name?: string } | null;
  keyRange: { min: number; max: number };
  velRange: { min: number; max: number };
  generators: Generator[];
  modulators: readonly Modulator[];
  setModulators(m: readonly Modulator[]): void;
  addModulators(...m: Modulator[]): void;
};

function setAbbey5VelFilterRamp(iz: SmoothableZone, vStart: number, vEnd: number, fcStart: number) {
  const targetStart = Math.max(1500, Math.min(13500, Math.round(fcStart)));
  if (targetStart >= 13350) return;

  iz.generators = iz.generators.filter((g) => g.type !== GeneratorTypes.initialFilterFc);
  iz.setModulators(iz.modulators.filter((m) => m.destination !== GeneratorTypes.initialFilterFc));

  if (vEnd <= 64) {
    // Lower layers (`pp: 0..34`, `p: 35..58`): unipolar linear velocity -> filterFc hitting 13500 at vEnd
    const uStart = vStart / 127;
    const uEnd = vEnd / 127;
    const spanU = Math.max(0.05, uEnd - uStart);
    let amt = Math.round((13500 - targetStart) / spanU);
    let baseFc = Math.round(13500 - amt * uEnd);
    if (baseFc < 1500) {
      baseFc = 1500;
      amt = Math.round((13500 - 1500) / Math.max(0.05, uEnd));
    }
    amt = Math.min(32000, Math.max(0, amt));
    iz.generators.push(new Generator(GeneratorTypes.initialFilterFc, baseFc));
    const src = new ModulatorSource(
      ModulatorControllerSources.noteOnVelocity,
      ModulatorCurveTypes.linear,
      false,
      false,
      false,
    );
    iz.addModulators(
      new Modulator(
        src,
        new ModulatorSource(),
        GeneratorTypes.initialFilterFc,
        amt,
        ModulatorTransformTypes.linear,
      ),
    );
    return;
  }

  if (vEnd < 120) {
    // Upper-mid layers (`mp: 59..76`, `mf: 77..95`): bipolar linear velocity -> filterFc gives 2x slope
    // headroom inside valid SF2 int16 modulator range so narrow 18-vel layers bloom smoothly to 13500 at vEnd.
    const bOf = (v: number) => (v >= 64 ? (v - 64) / 63 : (v - 64) / 64);
    const bStart = bOf(vStart);
    const bEnd = bOf(vEnd);
    const spanB = Math.max(0.08, bEnd - bStart);
    let amt = Math.round((13500 - targetStart) / spanB);
    let baseFc = Math.round(13500 - amt * bEnd);
    if (baseFc < 1500) {
      baseFc = 1500;
      amt = Math.round((13500 - 1500) / Math.max(0.05, bEnd));
    }
    amt = Math.min(32000, Math.max(0, amt));
    iz.generators.push(new Generator(GeneratorTypes.initialFilterFc, baseFc));
    const src = new ModulatorSource(
      ModulatorControllerSources.noteOnVelocity,
      ModulatorCurveTypes.linear,
      false,
      true, // bipolar
      false,
    );
    iz.addModulators(
      new Modulator(
        src,
        new ModulatorSource(),
        GeneratorTypes.initialFilterFc,
        amt,
        ModulatorTransformTypes.linear,
      ),
    );
  }
}

function getAbbey5RangeIndex(name: string): number {
  if (name.startsWith('AbbeyV10_')) {
    const idx = Number(name.slice(9)) - 1;
    return idx >= 0 && idx < AB5_BRIGHTNESS_CAL.length ? idx : -1;
  }
  if (
    name.startsWith('AB5range') ||
    name.startsWith('AbbeyV4_') ||
    name.startsWith('AbbeyV5_') ||
    name.startsWith('AbbeyV6_') ||
    name.startsWith('AbbeyV7_') ||
    name.startsWith('AbbeyV8_') ||
    name.startsWith('AbbeyV9_')
  ) {
    const idx = Number(name.slice(8)) - 1;
    return idx >= 0 && idx < AB5_BRIGHTNESS_CAL.length ? idx : -1;
  }
  return -1;
}

/**
 * Zero-clipping 32-bit-float headroom makeup for Abbey Steinway D v7/v8/v9/v10 (`AbbeyV7_1..11`,
 * `AbbeyV8_1..11`, `AbbeyV9_1..11`, `AbbeyV10_1..11`): stores all 110 PCM channels strictly
 * unclipped (`peak = 0.880`, zero `tanh` clipping) and executes all pan/boundary regulation via
 * SF2 `initialAttenuation >= 0`; applying clean float makeup here lifts `R1..R10` (`+1.8 dB`) and
 * `R11` (`+5.0 dB` on v10 / `+4.5 dB` on v9 / `+5.5 dB` on v8 / `+7.0 dB` on v7) onto the
 * concert-grand loudness target with generous `fff` headroom and smooth boundary balance.
 */
function applyAbbey7FloatHeadroomMakeup(inst: { name: string; zones: SmoothableZone[] }) {
  const isV7 = inst.name.startsWith('AbbeyV7_');
  const isV8 = inst.name.startsWith('AbbeyV8_');
  const isV9 = inst.name.startsWith('AbbeyV9_');
  const isV10 = inst.name.startsWith('AbbeyV10_');
  if ((!isV7 && !isV8 && !isV9 && !isV10) || abbey7MakeupInsts.has(inst)) return;
  const idx = Number(inst.name.slice(isV10 ? 9 : 8)) - 1;
  if (idx < 0 || idx >= AB5_BRIGHTNESS_CAL.length) return;
  abbey7MakeupInsts.add(inst);
  const makeupCb = idx === 10 ? (isV10 ? 50 : isV9 ? 45 : isV8 ? 55 : 70) : 18;
  for (const iz of inst.zones) {
    if (!iz.sample) continue;
    addGainCb(iz.generators, makeupCb);
  }
}

function applyAbbey5VelBrightness(
  inst: { name: string; zones: SmoothableZone[] },
  presetTopKey: number,
) {
  const idx = getAbbey5RangeIndex(inst.name);
  if (idx < 0 || abbey5BrightnessInsts.has(inst)) return;
  abbey5BrightnessInsts.add(inst);
  const [fcPp, fcP, fcMp, fcMf] = AB5_BRIGHTNESS_CAL[idx];
  const topKey = presetTopKey >= 0 ? presetTopKey : 72;
  // Key-tracked safety floor: always >= +2000 cents (~3.17x) above top key fundamental so high treble never muffles
  const safeMinFc = Math.min(13500, topKey * 100 + 2000);

  for (const iz of inst.zones) {
    if (!iz.sample) continue;
    const { min: minV, max: maxV } = iz.velRange;
    // Preserve Abbey's already-calibrated ff layer (`96..127`) negative velocity-to-filter curve
    if (minV >= 90) continue;

    let fcStart = 13500;
    let vAnchor = minV;
    if (minV >= 70) {
      fcStart = fcMf;
    } else if (minV >= 50) {
      fcStart = fcMp;
    } else if (minV >= 30) {
      fcStart = fcP;
    } else {
      fcStart = fcPp;
      vAnchor = 10;
    }

    fcStart = Math.max(safeMinFc, fcStart);
    if (fcStart < 13350) {
      setAbbey5VelFilterRamp(iz, vAnchor, maxV, fcStart);
    }
  }
}

function applyAbbey5SoftFeltAttack(inst: { name: string; zones: SmoothableZone[] }) {
  if (getAbbey5RangeIndex(inst.name) < 0 || abbey5AttackInsts.has(inst)) return;
  abbey5AttackInsts.add(inst);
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
      true, // inverted: 1 at vel=0 (+850 tc -> ~4.0 ms velvet cushion), 0 at vel=127 (2.46 ms crisp ff)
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

/**
 * 0-MB Abbey v3 (`AB5range1..AB5range11`) emergency acoustic repair:
 * - Compensates the -6.5 dB melody-register crater in `AB5range7` (`A4..D#5`) and upper-treble dips
 * - Flattens chaotic zone pan jumps (`C#4->D4` `+9.34 dB` teleport) into smooth monotonic pianist stereo
 * - Uses power-preserving L/R `GeneratorTypes.gain` trims uniformly across all 5 velocity layers so
 *   all 44 velocity-boundary loudness steps remain strictly monotonic (`0.4..1.8 dB`).
 */
function applyAbbey5LevelAndPanRepair(inst: { name: string; zones: SmoothableZone[] }) {
  if (!inst.name.startsWith('AB5range') || abbey5RepairedInsts.has(inst)) return;
  const idx = Number(inst.name.slice(8)) - 1;
  if (idx < 0 || idx >= AB5_RANGE_REPAIR.length) return;
  abbey5RepairedInsts.add(inst);

  const [levelDb, rawPanDb, targetPanDb] = AB5_RANGE_REPAIR[idx];
  const powerCompDb =
    10 * Math.log10(Math.cosh(rawPanDb * LN10_OVER_20) / Math.cosh(targetPanDb * LN10_OVER_20));
  const deltaPanDb = targetPanDb - rawPanDb;
  const gainLCb = Math.round((levelDb + powerCompDb - 0.5 * deltaPanDb) * 10);
  const gainRCb = Math.round((levelDb + powerCompDb + 0.5 * deltaPanDb) * 10);

  for (const iz of inst.zones) {
    if (!iz.sample) continue;
    const panVal = iz.generators.find((g) => g.type === GeneratorTypes.pan)?.value;
    const name = iz.sample.name ?? '';
    const isLeft = panVal !== undefined ? panVal < 0 : name.endsWith('L');
    const isRight = panVal !== undefined ? panVal > 0 : name.endsWith('R');
    if (isLeft) addGainCb(iz.generators, gainLCb);
    else if (isRight) addGainCb(iz.generators, gainRCb);
    else addGainCb(iz.generators, Math.round(levelDb * 10));
  }
}

function raw7ToUnit(v: number): number {
  const c = clamp(Math.round(v), 0, 127);
  return c <= 64 ? c / 128 : 0.5 + (0.5 * (c - 64)) / 63;
}

function evalSf2ModCurve(
  u: number,
  curveType: number,
  isBipolar: boolean,
  isNegative: boolean,
): number {
  const val = isNegative ? 1 - u : u;
  const evalUni = (x: number): number => {
    if (curveType === ModulatorCurveTypes.concave) {
      return x <= 0 ? 0 : x >= 1 ? 1 : clamp((-400 / 960) * Math.log10(1 - x), 0, 1);
    }
    if (curveType === ModulatorCurveTypes.convex) {
      return x <= 0 ? 0 : x >= 1 ? 1 : 1 - clamp((-400 / 960) * Math.log10(x), 0, 1);
    }
    if (curveType === ModulatorCurveTypes.switch) {
      return x >= 0.5 ? 1 : 0;
    }
    return x;
  };
  if (isBipolar) {
    if (curveType === ModulatorCurveTypes.linear) return val * 2 - 1;
    if (curveType === ModulatorCurveTypes.switch) return val >= 0.5 ? 1 : -1;
    const b = val * 2 - 1;
    return b < 0 ? -evalUni(-b) : evalUni(b);
  }
  return evalUni(val);
}

function evalModulatorSourceAt(src: ModulatorSource, vel: number, key: number): number {
  let u = 1;
  if (src.isCC) {
    if (src.index === 74 || src.index === 71 || src.index === 10) u = 0.5;
    else if (src.index === 7) u = raw7ToUnit(100);
    else if (src.index === 11) u = 1;
    else u = 0;
  } else {
    switch (src.index) {
      case ModulatorControllerSources.noteOnVelocity:
        u = raw7ToUnit(vel);
        break;
      case ModulatorControllerSources.noteOnKeyNum:
        u = raw7ToUnit(key);
        break;
      case ModulatorControllerSources.polyPressure:
      case ModulatorControllerSources.channelPressure:
        u = 0;
        break;
      case ModulatorControllerSources.pitchWheel:
        u = 0.5;
        break;
      default:
        u = 1;
        break;
    }
  }
  const curveType = src.curve?.type ?? ModulatorCurveTypes.linear;
  return evalSf2ModCurve(u, curveType, src.isBipolar, src.isNegative);
}

function modulatorsShareSourceAndDest(a: Modulator, b: Modulator): boolean {
  return (
    a.destination === b.destination &&
    a.transformType === b.transformType &&
    a.primarySource.index === b.primarySource.index &&
    a.primarySource.isCC === b.primarySource.isCC &&
    a.primarySource.isBipolar === b.primarySource.isBipolar &&
    a.primarySource.isNegative === b.primarySource.isNegative &&
    (a.primarySource.curve?.type ?? 0) === (b.primarySource.curve?.type ?? 0) &&
    a.secondarySource.index === b.secondarySource.index &&
    a.secondarySource.isCC === b.secondarySource.isCC &&
    a.secondarySource.isBipolar === b.secondarySource.isBipolar &&
    a.secondarySource.isNegative === b.secondarySource.isNegative &&
    (a.secondarySource.curve?.type ?? 0) === (b.secondarySource.curve?.type ?? 0)
  );
}

/**
 * Computes the worst-case minimum attack `initialFilterFc` (cents) across an instrument zone's
 * playable `[max(1, velRange.min)..velRange.max]` velocity range and `[kMin..kMax]` key range,
 * accounting for zone/global `initialFilterFc` generators, additive preset offsets, and all
 * active modulators targeting `initialFilterFc`.
 */
function computeZoneMinAttackFc(
  iz: SmoothableZone,
  globalFc: number | undefined,
  globalMods: readonly Modulator[],
  presetFcOffset: number,
  kMin: number,
  kMax: number,
): number {
  const zoneFc = iz.generators.find((g) => g.type === GeneratorTypes.initialFilterFc)?.value;
  const baseFc = (zoneFc ?? globalFc ?? 13500) + presetFcOffset;

  const activeMods: Modulator[] = [];
  for (const m of iz.modulators) {
    if (m.destination === GeneratorTypes.initialFilterFc) activeMods.push(m);
  }
  for (const gm of globalMods) {
    if (gm.destination !== GeneratorTypes.initialFilterFc) continue;
    if (!activeMods.some((zm) => modulatorsShareSourceAndDest(zm, gm))) {
      activeMods.push(gm);
    }
  }
  if (activeMods.length === 0) return Math.min(13500, baseFc);

  const rawMinV = iz.velRange.min >= 0 ? iz.velRange.min : 0;
  const rawMaxV = iz.velRange.max >= 0 ? iz.velRange.max : 127;
  const vLo = clamp(Math.max(1, rawMinV), 1, 127);
  const vHi = clamp(rawMaxV, vLo, 127);

  const velSamples = new Set<number>([
    vLo,
    vHi,
    Math.round(0.5 * (vLo + vHi)),
    Math.round(vLo + 0.25 * (vHi - vLo)),
    Math.round(vLo + 0.75 * (vHi - vLo)),
  ]);
  if (vLo <= 63 && 63 <= vHi) velSamples.add(63);
  if (vLo <= 64 && 64 <= vHi) velSamples.add(64);
  for (let v = vLo; v <= vHi; v += 8) velSamples.add(v);

  const usesKeyNum = activeMods.some(
    (m) =>
      (!m.primarySource.isCC &&
        m.primarySource.index === ModulatorControllerSources.noteOnKeyNum) ||
      (!m.secondarySource.isCC &&
        m.secondarySource.index === ModulatorControllerSources.noteOnKeyNum),
  );
  const keySamples = usesKeyNum ? [kMin, Math.round(0.5 * (kMin + kMax)), kMax] : [kMax];

  let minAtkFc = Infinity;
  for (const key of keySamples) {
    for (const vel of velSamples) {
      let fc = baseFc;
      for (const m of activeMods) {
        let modOut =
          evalModulatorSourceAt(m.primarySource, vel, key) *
          evalModulatorSourceAt(m.secondarySource, vel, key) *
          m.transformAmount;
        if (m.transformType === ModulatorTransformTypes.absolute) modOut = Math.abs(modOut);
        fc += modOut;
      }
      if (fc < minAtkFc) minAtkFc = fc;
    }
  }

  return Math.min(13500, Math.round(minAtkFc));
}

/**
 * Injects 3 native per-voice SF2/SFe nonlinear concert-grand physics laws (`0 MB`, `< 0.2% CPU`)
 * across all acoustic piano presets (`bankMSB === 0`, `program 0..7`):
 *  1. **`ff/fff` Nonlinear String-Tension Pitch-Glide (`modEnv2`)**:
 *     Quadratic `noteOnVelocity^2 -> modEnv2ToPitch` (`+5..12 cents` bass->treble at `ff/fff`,
 *     `0 cents` at `pp`), decaying cleanly back to exact pitch over `120–220 ms`.
 *  2. **Progressive Harmonic Decay (`modEnv` -> `modEnvToFilterFc` + `keyNumToModEnvDecay`)**:
 *     Smoothly darkens upper partials over `0.9–4.0 s` of sustain while keeping attack cutoff
 *     100% transparent at `t = 0`.
 *  3. **Wool-Felt Frequency-Selective Release (`releaseModEnv`) + Treble `releaseVolEnv` Calibration**:
 *     Caps each damped zone's filter sweep against its actual worst-case minimum attack cutoff so
 *     `initialFilterFc` never dips below `~2.6× f0` (preserving fundamental & 2nd harmonic cleanly),
 *     relaxes `releaseModEnv` to organic `150–260 ms` wool-felt damping, calibrates `E5..F6`
 *     `releaseVolEnv` to a singing concert-grand tail (`~0.98–1.20 s`), and keeps `F6+` (`MIDI 89+`)
 *     completely undamped!
 */
function applyPerVoiceNonlinearPhysics(
  inst: {
    name: string;
    globalZone: { generators: Generator[]; modulators?: readonly Modulator[] };
    zones: SmoothableZone[];
  },
  presetKeyRange: { min: number; max: number },
  presetFcOffset = 0,
) {
  const isAbbey5 = getAbbey5RangeIndex(inst.name) >= 0;
  const globalFc = inst.globalZone.generators.find(
    (g) => g.type === GeneratorTypes.initialFilterFc,
  )?.value;
  const globalMods = inst.globalZone.modulators ?? [];
  const globalRel = inst.globalZone.generators.find(
    (g) => g.type === GeneratorTypes.releaseVolEnv,
  )?.value;
  const globalModEnvFc = inst.globalZone.generators.find(
    (g) => g.type === GeneratorTypes.modEnvToFilterFc,
  )?.value;
  const globalModEnvPitch = inst.globalZone.generators.find(
    (g) => g.type === GeneratorTypes.modEnvToPitch || g.type === GeneratorTypes.modEnv2ToPitch,
  )?.value;

  const pMin = presetKeyRange.min >= 0 ? presetKeyRange.min : 0;
  const pMax = presetKeyRange.max >= 0 ? presetKeyRange.max : 127;

  for (const iz of inst.zones) {
    if (!iz.sample || physicsAppliedZones.has(iz)) continue;
    physicsAppliedZones.add(iz);

    const zMin = iz.keyRange.min >= 0 ? iz.keyRange.min : 0;
    const zMax = iz.keyRange.max >= 0 ? iz.keyRange.max : 127;
    const kMin = clamp(Math.max(pMin, zMin), 21, 108);
    const kMax = clamp(Math.min(pMax, zMax), kMin, 108);
    const kMid = 0.5 * (kMin + kMax);
    const kHi = kMax;

    // 1. ff/fff Nonlinear String-Tension Pitch-Glide on dedicated `modEnv2`
    const hasPitchEnv =
      Boolean(globalModEnvPitch && globalModEnvPitch !== 0) ||
      iz.generators.some(
        (g) =>
          (g.type === GeneratorTypes.modEnvToPitch || g.type === GeneratorTypes.modEnv2ToPitch) &&
          g.value !== 0,
      ) ||
      iz.modulators.some(
        (m) =>
          m.destination === GeneratorTypes.modEnvToPitch ||
          m.destination === GeneratorTypes.modEnv2ToPitch,
      );
    if (!hasPitchEnv) {
      const uPitch = clamp((kMid - 21) / (96 - 21), 0, 1);
      const glideCents = Math.round(12 - 7.5 * Math.pow(uPitch, 0.85)); // +12 bass -> +8 C4 -> +5 C6 -> +4 C7
      setOrReplaceGenerator(iz.generators, GeneratorTypes.attackModEnv2, -12000);
      setOrReplaceGenerator(iz.generators, GeneratorTypes.holdModEnv2, -12000);
      setOrReplaceGenerator(iz.generators, GeneratorTypes.decayModEnv2, secToTimecents(0.165)); // 165 ms @ C4
      setOrReplaceGenerator(iz.generators, GeneratorTypes.keyNumToModEnv2Decay, 14); // ~220 ms bass -> ~125 ms treble
      setOrReplaceGenerator(iz.generators, GeneratorTypes.sustainModEnv2, 1000); // settles completely to 0 cents
      setOrReplaceGenerator(iz.generators, GeneratorTypes.releaseModEnv2, secToTimecents(0.08));
      const vLin = new ModulatorSource(
        ModulatorControllerSources.noteOnVelocity,
        ModulatorCurveTypes.linear,
        false,
        false,
        false,
      );
      // Quadratic velocity scaling (v/127)^2: 0 cents at pp, +5..12 cents at ff/fff!
      iz.addModulators(
        new Modulator(
          vLin,
          vLin,
          GeneratorTypes.modEnv2ToPitch,
          glideCents,
          ModulatorTransformTypes.linear,
        ),
      );
    }

    // 2 & 3. Progressive Harmonic Decay + Wool-Felt Frequency-Selective Release on `modEnv`
    const hasFilterEnv =
      Boolean(globalModEnvFc && globalModEnvFc !== 0) ||
      iz.generators.some((g) => g.type === GeneratorTypes.modEnvToFilterFc && g.value !== 0) ||
      iz.modulators.some((m) => m.destination === GeneratorTypes.modEnvToFilterFc);
    if (!hasFilterEnv) {
      const isUndampedTreble = kMin >= UNDAMPED_TREBLE_MIDI;
      const isNarrowPianoZone = kMax - kMin <= 12;
      // Safe release floor ~2.6x above top-key fundamental f0 (+1650 cents) so fundamental
      // and 2nd harmonic are NEVER attenuated on release, even at the lowest zone velocity!
      const safeFcFloor = clamp(Math.round(kHi * 100 + 1650), 4200, 12200);
      const minAtkFc = computeZoneMinAttackFc(iz, globalFc, globalMods, presetFcOffset, kMin, kMax);
      const maxSafeDFc = Math.max(0, minAtkFc - safeFcFloor);

      let dFc = 0;
      let sustainModEnv = 0;
      let decayModEnvTc = 0;
      let keyToDecay = 0;
      let releaseModEnvTc = 0;

      if (isUndampedTreble) {
        // F6..C8 has no physical felt dampers: gentle HF shimmer melt only, never dulls on key-off!
        dFc = Math.min(1600, maxSafeDFc);
        if (dFc >= 350) {
          sustainModEnv = clamp(Math.round((350 / dFc) * 1000), 100, 350);
          decayModEnvTc = Math.min(7200, secToTimecents(1.1 / (sustainModEnv / 1000)));
          keyToDecay = 20;
          releaseModEnvTc = secToTimecents(2.6);
        }
      } else {
        // Damped compass (A0..E6): wool felt gently sweeps LP down to >= safeFcFloor on release,
        // keeping fundamental & 2nd harmonic intact across all dynamics.
        // Acoustic Engine 4.0 fix: wide-open flagship zones (`initialFilterFc = 13500` / 19.9 kHz)
        // sweep sustain cutoff cleanly into the musical upper-harmonic region so held notes across
        // C2..A4..E6 naturally darken `-2.5..-4.5 dB` over 2-4 s while attack at `t = 0` remains
        // 100% open (`19.9 kHz`) and release keeps clean wool-felt sweep headroom!
        const desiredDFc = clamp(13500 - safeFcFloor, 1300, 8600);
        dFc = Math.min(desiredDFc, maxSafeDFc);
        if (dFc >= 350) {
          let targetSustainDrop: number;
          let maxSustainFrac: number;
          if (isAbbey5) {
            targetSustainDrop = 280;
            maxSustainFrac = 350;
          } else if (isNarrowPianoZone) {
            // Musical sustain cutoff target across multi-sampled piano zones:
            // C2 ~8850c (1.36 kHz) -> C4 ~9040c (1.51 kHz) -> A4 ~9500c (1.97 kHz) -> C6 ~10380c
            const sustainFcTarget = clamp(
              Math.round(8850 + Math.max(0, kMid - 36) * 8 + Math.max(0, kMid - 60) * 44),
              8850,
              10800,
            );
            const rawDrop = Math.max(850, minAtkFc - sustainFcTarget);
            // Always preserve >= 850 cents of wool-felt release sweep above safeFcFloor
            const maxDropForRelease = dFc > 1700 ? dFc - 850 : Math.round(dFc * 0.45);
            targetSustainDrop = Math.min(rawDrop, Math.max(850, maxDropForRelease));
            maxSustainFrac = 840;
          } else {
            // Wide/single-zone fallback (e.g., synthetic full-compass zone 21..88): preserve >= 1860c release headroom
            const maxDropForRelease = dFc > 2460 ? dFc - 1860 : Math.round(dFc * 0.4);
            targetSustainDrop = Math.min(1150, Math.max(850, maxDropForRelease));
            maxSustainFrac = 650;
          }
          sustainModEnv = clamp(Math.round((targetSustainDrop / dFc) * 1000), 40, maxSustainFrac);
          // Actual decay time = tc2Sec(decay + (60 - key)*34) * (sustainModEnv/1000) => ~2.6 s bass -> ~1.65 s C4 -> ~0.85 s E6
          decayModEnvTc = Math.min(7200, secToTimecents(1.65 / (sustainModEnv / 1000)));
          keyToDecay = 34;
          const uDamp = clamp((kMid - 21) / (88 - 21), 0, 1);
          const relModSec = 0.26 * Math.pow(0.58, uDamp); // 260 ms bass -> 189 ms C4 -> 151 ms E6
          releaseModEnvTc = secToTimecents(relModSec);
        }
      }

      if (dFc >= 350) {
        setOrReplaceGenerator(iz.generators, GeneratorTypes.attackModEnv, -12000);
        setOrReplaceGenerator(iz.generators, GeneratorTypes.holdModEnv, -12000);
        setOrReplaceGenerator(iz.generators, GeneratorTypes.decayModEnv, decayModEnvTc);
        setOrReplaceGenerator(iz.generators, GeneratorTypes.keyNumToModEnvDecay, keyToDecay);
        setOrReplaceGenerator(iz.generators, GeneratorTypes.sustainModEnv, sustainModEnv);
        setOrReplaceGenerator(iz.generators, GeneratorTypes.releaseModEnv, releaseModEnvTc);
        setOrReplaceGenerator(iz.generators, GeneratorTypes.modEnvToFilterFc, dFc);

        // Offset initialFilterFc by -dFc via constant modulator (appended AFTER any velocity->filterFc
        // modulator so attack cutoff at t=0 is exact 1:1 and release floor stays >= safeFcFloor!).
        iz.addModulators(
          new Modulator(
            new ModulatorSource(),
            new ModulatorSource(),
            GeneratorTypes.initialFilterFc,
            -dFc,
            ModulatorTransformTypes.linear,
          ),
        );
      }
    }

    // 3b. Calibrate damped treble releaseVolEnv (E5..F6) to a singing concert-grand damper tail
    //     (~0.98-1.20 s): gently trim overly long tails (> ~1.22 s, e.g. Abbey 1.3-1.5 s) AND lift
    //     overly clipped tails (< ~0.92 s, e.g. Flagship 0.50-0.70 s) while keeping F6+ (`kMin >= 89`)
    //     and intentionally long pad/undamped tails (> 1.9 s) untouched!
    if (kMin >= 76 && kMin < UNDAMPED_TREBLE_MIDI && kMax <= UNDAMPED_TREBLE_MIDI) {
      const existingRel = iz.generators.find((g) => g.type === GeneratorTypes.releaseVolEnv);
      const effRel = existingRel?.value ?? globalRel;
      if (effRel !== undefined) {
        const uTreb = clamp((kMid - 76) / 12, 0, 1);
        if (effRel > secToTimecents(1.22) && effRel <= secToTimecents(1.9)) {
          const targetRelSec = 1.2 - 0.16 * uTreb; // ~1.16 s @ AB5range8 (E5..A#5), ~1.07 s @ AB5range9 (B5..F6)
          setOrReplaceGenerator(
            iz.generators,
            GeneratorTypes.releaseVolEnv,
            secToTimecents(targetRelSec),
          );
        } else if (effRel < secToTimecents(0.92) && effRel > secToTimecents(0.15)) {
          const targetFloorSec = 1.14 - 0.16 * uTreb; // ~1.11 s @ F5..G5 -> ~0.99 s @ D6..E6
          setOrReplaceGenerator(
            iz.generators,
            GeneratorTypes.releaseVolEnv,
            secToTimecents(targetFloorSec),
          );
        }
      }
    }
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
 * Eliminates hard velocity-layer filter staircases, repairs Abbey v3 level/pan/lag seams,
 * and injects native per-voice SF2 nonlinear concert-grand physics (`ff` tension pitch-glide,
 * progressive harmonic sustain decay, wool-felt frequency-selective release) directly in memory
 * (< 1 ms, zero audio phase artifacts, zero extra download).
 */
export function smoothPianoSoundBank(bank: BasicSoundBank): number {
  attachLazySampleDeclick(bank);
  if (!bank || !Array.isArray(bank.presets)) return 0;
  let mergedGroups = 0;

  for (const preset of bank.presets) {
    // Only acoustic piano family presets (GM bank 0, program 0..7, non-drum)
    if (preset.isDrum || preset.bankMSB !== 0 || preset.program > 7) continue;

    const presetGlobalFc = preset.globalZone?.generators?.find(
      (g) => g.type === GeneratorTypes.initialFilterFc,
    )?.value;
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
      // Physical soft-felt hammer velocity-to-attack, key-tracked velocity-to-brightness,
      // and 0-MB level/pan repair for 5-layer Abbey Steinway D (`AB5range1..AB5range11`).
      applyAbbey5SoftFeltAttack(inst);
      applyAbbey5VelBrightness(inst, pz.keyRange.max);
      applyAbbey5LevelAndPanRepair(inst);
      applyAbbey7FloatHeadroomMakeup(inst);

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

      if (steppedEntries.length) {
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

      // Apply generic per-voice SF2 nonlinear physics AFTER all velocity-to-filter modulators
      // are finalized so attack timbre is preserved 1:1 across every piano SoundFont!
      const pzFc = pz.generators?.find((g) => g.type === GeneratorTypes.initialFilterFc)?.value;
      const presetFcOffset = pzFc ?? presetGlobalFc ?? 0;
      applyPerVoiceNonlinearPhysics(inst, pz.keyRange, presetFcOffset);
    }
  }

  return mergedGroups;
}
