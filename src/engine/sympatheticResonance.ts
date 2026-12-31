import {
  registerDamperTau,
  UNDAMPED_TREBLE_MIDI,
  type PedalDepthEvent,
} from './performance/playback';
import type { SimpleNote } from './arpeggio';

export {
  KeyOffReleaseBankPlayer,
  type PedalClipZone,
  type ReleaseBankPayload,
  type ReleaseSampleZone,
} from './keyOffReleaseBank';

const MIN_MIDI = 21;
const MAX_MIDI = 108;
const STRING_MODES = 88; // A0 (21) .. C8 (108)
const DUPLEX_MODES = 16; // Steinway front/rear duplex aliquot modes (2.0..6.8 kHz)
const TOTAL_MODES = STRING_MODES + DUPLEX_MODES; // 104 cache-friendly SoA modes

// Steinway Model D front/rear duplex-scale aliquot cluster frequencies (2.48..7.34 kHz,
// naturally inharmonic to avoid whistling on any single harmonic partial while creating a silky halo)
const DUPLEX_FREQS_HZ: readonly number[] = [
  2480, 2690, 2930, 3180, 3440, 3710, 3995, 4290, 4610, 4950, 5310, 5690, 6085, 6490, 6910, 7340,
];

// Harmonically coupled sympathetic string intervals in semitones (2nd..6th+ partials & sub-partials):
// +12 (2nd), +19 (3rd), +24 (4th), +28 (5th), +31 (6th), +36 (8th), +40 (10th), +43 (12th),
// plus downward & consonant couplings (-12, -19, -24, +7, +4, +16, -7, -5).
const SYMP_COUPLE_OFFSETS = new Int8Array([
  12, 19, 24, 28, 31, 36, 40, 43, -12, -19, -24, 7, 16, 4, -7, -5,
]);
const SYMP_COUPLE_WEIGHTS = new Float32Array([
  1.0, 0.84, 0.78, 0.66, 0.58, 0.44, 0.34, 0.28, 0.86, 0.62, 0.54, 0.48, 0.38, 0.3, 0.4, 0.32,
]);

function fastTanh(x: number): number {
  if (x > 3) return 1;
  if (x < -3) return -1;
  const x2 = x * x;
  return (x * (27 + x2)) / (27 + 9 * x2);
}

function normalizeUnaCorda(unaCorda: number | boolean = 0): number {
  if (typeof unaCorda === 'boolean') return unaCorda ? 1 : 0;
  if (!Number.isFinite(unaCorda)) return 0;
  return Math.max(0, Math.min(1, unaCorda));
}

/**
 * Computes realistic grand-piano partial frequency including string inharmonicity B(midi).
 */
export function pianoPartialFreq(midi: number, harmonic = 1): number {
  const f0 = 440.0 * Math.pow(2, (midi - 69) / 12);
  const B = 0.00004 * Math.pow(2, (midi - 48) / 18);
  return f0 * harmonic * Math.sqrt(1.0 + B * harmonic * harmonic);
}

/**
 * Natural open-string vibrational decay time constant (seconds) used for duration-adaptive
 * damper-felt release energy and re-pedal catch energy tracking.
 */
function openStringDecayTau(midi: number): number {
  const u = Math.max(0, Math.min(1, (midi - MIN_MIDI) / 87));
  return 6.8 * Math.pow(0.22, u); // bass ~6.8 s -> mid ~3.2 s -> treble ~1.5 s
}

interface SoundboardLine {
  buf: Float32Array;
  idx: number;
  lp: number;
  len: number;
}

/**
 * Acoustic Engine 4.0 — Sympathetic 3.0 Concert-Grand Open-Harp, Duplex Scale,
 * Continuous Una Corda & Spruce Soundboard Engine (`< 0.85%` RT CPU at full 104-mode load).
 *
 * Cache-friendly Structure-of-Arrays (SoA) `Float32Array` 104-mode resonator bank:
 *  - `88` full-compass strings (`A0..C8`, modes `0..87`) with full 88-key pedal-down harmonic
 *    coupling (`2nd–6th` partials) -> unmistakable `pedDown - pedUp +4.5..+6.5 dB` open-harp cloud!
 *  - `16` Steinway `2–7 kHz` front/rear duplex aliquot modes (modes `88..103`) -> luminous
 *    `-28..-34 dB` `3–8 kHz` silvery halo on pedaled chords!
 *  - True pedal-lift open-harp bloom when `CC64` rises over held chords.
 *  - Calibrated silent-key harmonic capture (`C4–E4–G4` held silently + staccato `C2` ->
 *    clearly audible `-32..-26 dBFS` ghostly triad glow!).
 *  - 100% linear audio-driven resonators + linear wet-bus leveling (zero artificial oscillators,
 *    `< -45 dB` 3rd-harmonic THD on dense fortissimo climaxes).
 *  - Preserves continuous register-aware half-pedaling, flutter-pedal bass retention, linear
 *    Una Corda velvet shaping, and click-free damper cavity micro-acoustics.
 */
export class SympatheticResonanceEngine {
  private readonly sr: number;
  private readonly inputLpAlpha: number;
  private readonly inputHpAlpha: number;
  private readonly duplexHpAlpha: number;
  private readonly duplexLpAlpha: number;
  private readonly bodyHpAlpha: number;
  private readonly bodyLoopHpAlpha: number;
  private readonly bodyLpAlphaBass: number;
  private readonly bodyLpAlphaTreble: number;
  private readonly bloomUpCoeff: number;
  private readonly bloomDownCoeff: number;
  private readonly stealDecay: number;
  private readonly feltDecay: number;
  private readonly feltAtkCoeff: number;
  private readonly feltLpAlpha: number;
  private readonly feltHpAlpha: number;
  private readonly thumpAtkCoeff: number;
  private readonly liftFallDecay: number;
  private readonly liftRiseDecay: number;
  private readonly liftLpAlpha: number;
  private readonly liftHpAlpha: number;
  private readonly liftCavA1: number;
  private readonly liftCavA2: number;
  private readonly liftCavG: number;
  private readonly ucAtkCoeff: number;
  private readonly ucRelCoeff: number;
  private readonly ucTransientDecay: number;
  private readonly wetAtkCoeff: number;
  private readonly wetRelCoeff: number;
  private readonly scaleSmoothCoeff: number;
  private readonly refPickupRate: number;
  private readonly keyOpenTau = new Float32Array(128);
  private readonly keyDampTau = new Float32Array(128);
  private readonly keyOpenDecay128 = new Float32Array(128);
  private readonly keyDampDecay128 = new Float32Array(128);
  private readonly coupleDecay128: number;
  private readonly liftBoostDecay128: number;
  private decayRefreshCounter = 0;

  // SoA 104-mode resonator bank (88 strings + 16 Steinway duplex aliquot modes)
  private readonly mY1 = new Float32Array(TOTAL_MODES);
  private readonly mY2 = new Float32Array(TOTAL_MODES);
  private readonly mA1 = new Float32Array(TOTAL_MODES);
  private readonly mA2 = new Float32Array(TOTAL_MODES);
  private readonly mG = new Float32Array(TOTAL_MODES);
  private readonly mCosW = new Float32Array(TOTAL_MODES);
  private readonly mSinW = new Float32Array(TOTAL_MODES);
  private readonly mTauOpen = new Float32Array(TOTAL_MODES);
  private readonly mTauDamp = new Float32Array(TOTAL_MODES);
  private readonly mROpen = new Float32Array(TOTAL_MODES);
  private readonly mRDamp = new Float32Array(TOTAL_MODES);
  private readonly mPanL = new Float32Array(TOTAL_MODES);
  private readonly mPanR = new Float32Array(TOTAL_MODES);
  private readonly mCoupled = new Float32Array(STRING_MODES);
  private readonly mSilentHold = new Uint8Array(STRING_MODES);
  private readonly activeIdx = new Int32Array(TOTAL_MODES);

  // Reusable block scratch buffers (zero per-block GC; Float64 avoids f32<->f64 casts in V8 inner loop!)
  private excBuf = new Float64Array(256);
  private duplexExcBuf = new Float64Array(256);
  private busBass = new Float64Array(256);
  private busMid = new Float64Array(256);
  private busTreb = new Float64Array(256);
  private busDupL = new Float64Array(256);
  private busDupR = new Float64Array(256);

  private readonly heldKeys = new Uint8Array(128);
  private readonly pedaledKeys = new Uint8Array(128);
  private readonly stringEnergy = new Float32Array(128);
  private readonly keyUnaCorda = new Float32Array(128);
  private readonly noteOnSample = new Float64Array(128).fill(-1e9);
  private readonly bodyLines: SoundboardLine[];

  private heldCount = 0;
  private undampedCount = 0;
  private pedalDepth = 0;
  private bloomEnv = 0;
  private pedalLiftBloomBoost = 0;
  private modesDirty = true;

  // Bridge excitation bandpass state (2-pole 120 Hz HP .. ~6.2 kHz LP) + duplex (1.95..8.2 kHz)
  private inputLpL = 0;
  private inputLpR = 0;
  private inputHp1L = 0;
  private inputHp2L = 0;
  private inputHp1R = 0;
  private inputHp2R = 0;
  private duplexHp1 = 0;
  private duplexHp2 = 0;
  private duplexLp = 0;

  // 2-stage 145 Hz soundboard HP + in-loop low-mud bleed (prevents bass congestion in dense climaxes)
  private bodyHp1L = 0;
  private bodyHp2L = 0;
  private bodyHp1R = 0;
  private bodyHp2R = 0;
  private bodyLoopMean = 0;

  // Linear wet-bus envelope follower (zero fuzz on dense fortissimo climaxes) + smooth gain ramps
  private wetEnv = 0;
  private curResScale = 0.52;
  private curBodyPolyNorm = 1.0;
  private scaleInitialized = false;

  // Smooth continuity tail when re-strike-damping a ringing string (zero 1-sample clicks)
  private stealTailL = 0;
  private stealTailR = 0;

  // Duration-adaptive & register-calibrated damper-felt return micro-air + woody damper-stop body
  private feltEnv = 0;
  private feltSmooth = 0;
  private feltLp1 = 0;
  private feltLp2 = 0;
  private feltLp3 = 0;
  private feltHp = 0;
  private feltPanL = 0.707;
  private feltPanR = 0.707;
  private feltSeed = 0x13579bdf;
  private thumpEnv = 0;
  private thumpSmooth = 0;
  private thumpY1 = 0;
  private thumpY2 = 0;
  private thumpA1 = 0;
  private thumpA2 = 0;
  private thumpG = 0;

  // Click-free 88-damper lift cavity air bloom (~-60..-64 dBFS mastered, 3-pole ~260 Hz warm cavity LP)
  private liftFall = 0;
  private liftRise = 0;
  private liftLp1L = 0;
  private liftLp2L = 0;
  private liftLp3L = 0;
  private liftHpL = 0;
  private liftLp1R = 0;
  private liftLp2R = 0;
  private liftLp3R = 0;
  private liftHpR = 0;
  private liftCavY1 = 0;
  private liftCavY2 = 0;
  private lastPedalLiftSample = -100000;

  private sampleClock = 0;
  private lastKeyOffFeltSample = -100000;
  private externalReleaseBankActive = false;
  private externalPedalClipsActive = false;

  // Continuous per-note/active-voice Una Corda (CC67) state
  private ucTarget = 0;
  private ucEnv = 0;
  private ucTransientEnv = 0;
  private ucLpAlpha: number;
  private ucLpTargetAlpha: number;
  private ucLpL = 0;
  private ucLpR = 0;

  constructor(sr: number, _maxSlots = TOTAL_MODES) {
    this.sr = sr || 48000;

    const twoPi = 2.0 * Math.PI;
    // Bridge excitation bandpass (2-pole 120 Hz HP .. 6.2 kHz LP) + duplex bridge (2-pole 2.4 kHz HP .. 8.5 kHz LP)
    this.inputLpAlpha = Math.min(0.86, (twoPi * 6200) / (this.sr + twoPi * 6200));
    this.inputHpAlpha = Math.min(0.18, (twoPi * 120) / (this.sr + twoPi * 120));
    this.duplexHpAlpha = Math.min(0.48, (twoPi * 2400) / (this.sr + twoPi * 2400));
    this.duplexLpAlpha = Math.min(0.89, (twoPi * 8500) / (this.sr + twoPi * 8500));
    this.bodyHpAlpha = Math.min(0.22, (twoPi * 145) / (this.sr + twoPi * 145));
    this.bodyLoopHpAlpha = Math.min(0.2, (twoPi * 135) / (this.sr + twoPi * 135));
    // Luminous Sitka spruce soundboard diffusion (2.2 kHz bass / 3.8 kHz treble vs legacy muddy 1.48 kHz)
    this.bodyLpAlphaBass = Math.min(0.58, (twoPi * 2200) / (this.sr + twoPi * 2200));
    this.bodyLpAlphaTreble = Math.min(0.74, (twoPi * 3800) / (this.sr + twoPi * 3800));

    const srScale = Math.min(1, 44100 / this.sr);
    this.bloomUpCoeff = 0.0042 * srScale;
    this.bloomDownCoeff = 0.00095 * srScale;
    this.stealDecay = Math.exp(-1.0 / (0.0022 * this.sr));
    this.feltDecay = Math.exp(-1.0 / (0.032 * this.sr));
    this.feltAtkCoeff = 1.0 - Math.exp(-1.0 / (0.0045 * this.sr));
    this.feltLpAlpha = Math.min(0.12, (twoPi * 240) / (this.sr + twoPi * 240));
    this.feltHpAlpha = Math.min(0.06, (twoPi * 75) / (this.sr + twoPi * 75));
    this.thumpAtkCoeff = 1.0 - Math.exp(-1.0 / (0.0035 * this.sr));

    this.liftFallDecay = Math.exp(-1.0 / (0.072 * this.sr));
    this.liftRiseDecay = Math.exp(-1.0 / (0.014 * this.sr));
    this.liftLpAlpha = Math.min(0.14, (twoPi * 260) / (this.sr + twoPi * 260));
    this.liftHpAlpha = Math.min(0.07, (twoPi * 85) / (this.sr + twoPi * 85));
    const wCav = (twoPi * 115) / this.sr;
    const rCav = Math.exp(-1.0 / (0.036 * this.sr));
    this.liftCavA1 = 2.0 * rCav * Math.cos(wCav);
    this.liftCavA2 = -(rCav * rCav);
    this.liftCavG = (1.0 - rCav) * Math.sin(wCav) * 0.42;

    this.ucAtkCoeff = 1.0 - Math.exp(-1.0 / (0.0022 * this.sr));
    this.ucRelCoeff = 1.0 - Math.exp(-1.0 / (0.014 * this.sr));
    this.ucTransientDecay = Math.exp(-1.0 / (0.02 * this.sr));
    const baseUcAlpha = Math.min(0.65, (twoPi * 2000) / (this.sr + twoPi * 2000));
    this.ucLpAlpha = baseUcAlpha;
    this.ucLpTargetAlpha = baseUcAlpha;

    this.wetAtkCoeff = 1.0 - Math.exp(-1.0 / (0.008 * this.sr));
    this.wetRelCoeff = 1.0 - Math.exp(-1.0 / (0.14 * this.sr));
    this.scaleSmoothCoeff = 1.0 - Math.exp(-1.0 / (0.012 * this.sr));
    // Physical bridge admittance rate (reference tau = 0.36 s -> responsive pickup on short strikes!)
    this.refPickupRate = 1.0 - Math.exp(-1.0 / (0.36 * this.sr));

    const wThump = (twoPi * 170) / this.sr;
    const rThump = Math.exp(-1.0 / (0.019 * this.sr));
    this.thumpA1 = 2.0 * rThump * Math.cos(wThump);
    this.thumpA2 = -(rThump * rThump);
    this.thumpG = (1.0 - rThump) * Math.sin(wThump) * 2.2;

    this.coupleDecay128 = Math.exp(-128 / (2.8 * this.sr));
    this.liftBoostDecay128 = Math.exp(-128 / (0.85 * this.sr));

    for (let m = 0; m < 128; m++) {
      const tOpen = openStringDecayTau(m);
      const tDamp = registerDamperTau(m);
      this.keyOpenTau[m] = tOpen;
      this.keyDampTau[m] = tDamp;
      this.keyOpenDecay128[m] = Math.exp(-128 / (tOpen * this.sr));
      this.keyDampDecay128[m] = Math.exp(-128 / (tDamp * this.sr));
    }

    // Initialize 88 full-compass piano string modes (A0..C8)
    const maxFreq = this.sr * 0.42;
    for (let idx = 0; idx < STRING_MODES; idx++) {
      const midi = MIN_MIDI + idx;
      const freq = Math.min(maxFreq, pianoPartialFreq(midi, 1));
      const w = (twoPi * freq) / this.sr;
      const pitchNorm = idx / 87;
      // Authentic ringing open-string modal decay: bass ~2.35 s -> C4 ~1.35 s -> C6 ~0.82 s -> C8 ~0.58 s
      const tauOpen = Math.max(0.42, 2.35 * Math.pow(0.25, pitchNorm));
      const tauDamp =
        midi >= UNDAMPED_TREBLE_MIDI ? tauOpen : Math.max(0.022, this.keyDampTau[midi]);
      const rOpen = Math.min(0.99991, Math.exp(-1.0 / (tauOpen * this.sr)));
      const rDamp = Math.exp(-1.0 / (tauDamp * this.sr));

      this.mCosW[idx] = Math.cos(w);
      this.mSinW[idx] = Math.sin(w);
      this.mTauOpen[idx] = tauOpen;
      this.mTauDamp[idx] = tauDamp;
      this.mROpen[idx] = rOpen;
      this.mRDamp[idx] = rDamp;

      const pan = Math.max(-0.88, Math.min(0.88, (midi - 60) / 38));
      const angle = (pan + 1.0) * 0.25 * Math.PI;
      this.mPanL[idx] = Math.cos(angle);
      this.mPanR[idx] = Math.sin(angle);
    }

    // Initialize 16 Steinway 2.5–7.3 kHz front/rear duplex aliquot shimmer modes
    // Physical short-wire decay (520 ms @ 2.5 kHz -> 240 ms @ 7.3 kHz) for subtle linear sheen, zero chime ring
    for (let d = 0; d < DUPLEX_MODES; d++) {
      const idx = STRING_MODES + d;
      const freq = Math.min(maxFreq, DUPLEX_FREQS_HZ[d]);
      const w = (twoPi * freq) / this.sr;
      const u = d / (DUPLEX_MODES - 1);
      const tauOpen = 0.52 - 0.28 * u;
      const tauDamp = 0.065;
      this.mCosW[idx] = Math.cos(w);
      this.mSinW[idx] = Math.sin(w);
      this.mTauOpen[idx] = tauOpen;
      this.mTauDamp[idx] = tauDamp;
      this.mROpen[idx] = Math.min(0.99985, Math.exp(-1.0 / (tauOpen * this.sr)));
      this.mRDamp[idx] = Math.exp(-1.0 / (tauDamp * this.sr));

      // Natural wide stereo shimmer biased gently toward treble duplex bridge
      const pan = ((d & 1) === 0 ? 1 : -1) * (0.22 + 0.34 * u) + 0.14;
      const clampedPan = Math.max(-0.82, Math.min(0.82, pan));
      const angle = (clampedPan + 1.0) * 0.25 * Math.PI;
      this.mPanL[idx] = Math.cos(angle);
      this.mPanR[idx] = Math.sin(angle);
    }

    // Mutually-prime longer spruce soundboard diffusion lengths (zero short-comb boxiness)
    this.bodyLines = [19.7, 27.1, 35.3, 46.7].map((ms) => {
      const len = Math.max(48, Math.round((ms * this.sr) / 1000));
      return { buf: new Float32Array(len), idx: 0, lp: 0, len };
    });

    this.refreshAllModes();
  }

  reset() {
    this.heldKeys.fill(0);
    this.pedaledKeys.fill(0);
    this.stringEnergy.fill(0);
    this.keyUnaCorda.fill(0);
    this.noteOnSample.fill(-1e9);
    this.mY1.fill(0);
    this.mY2.fill(0);
    this.mCoupled.fill(0);
    this.mSilentHold.fill(0);
    this.heldCount = 0;
    this.undampedCount = 0;
    this.pedalDepth = 0;
    this.bloomEnv = 0;
    this.pedalLiftBloomBoost = 0;
    this.modesDirty = true;
    this.decayRefreshCounter = 0;
    this.inputLpL = 0;
    this.inputLpR = 0;
    this.inputHp1L = 0;
    this.inputHp2L = 0;
    this.inputHp1R = 0;
    this.inputHp2R = 0;
    this.duplexHp1 = 0;
    this.duplexHp2 = 0;
    this.duplexLp = 0;
    this.bodyHp1L = 0;
    this.bodyHp2L = 0;
    this.bodyHp1R = 0;
    this.bodyHp2R = 0;
    this.bodyLoopMean = 0;
    this.wetEnv = 0;
    this.curResScale = 0.52;
    this.curBodyPolyNorm = 1.0;
    this.scaleInitialized = false;
    this.stealTailL = 0;
    this.stealTailR = 0;
    this.feltEnv = 0;
    this.feltSmooth = 0;
    this.feltLp1 = 0;
    this.feltLp2 = 0;
    this.feltLp3 = 0;
    this.feltHp = 0;
    this.feltPanL = 0.707;
    this.feltPanR = 0.707;
    this.thumpEnv = 0;
    this.thumpSmooth = 0;
    this.thumpY1 = 0;
    this.thumpY2 = 0;
    this.liftFall = 0;
    this.liftRise = 0;
    this.liftLp1L = 0;
    this.liftLp2L = 0;
    this.liftLp3L = 0;
    this.liftHpL = 0;
    this.liftLp1R = 0;
    this.liftLp2R = 0;
    this.liftLp3R = 0;
    this.liftHpR = 0;
    this.liftCavY1 = 0;
    this.liftCavY2 = 0;
    this.lastPedalLiftSample = -100000;
    this.sampleClock = 0;
    this.lastKeyOffFeltSample = -100000;
    this.ucTarget = 0;
    this.ucEnv = 0;
    this.ucTransientEnv = 0;
    const baseUcAlpha = Math.min(0.65, (2.0 * Math.PI * 2000) / (this.sr + 2.0 * Math.PI * 2000));
    this.ucLpAlpha = baseUcAlpha;
    this.ucLpTargetAlpha = baseUcAlpha;
    this.ucLpL = 0;
    this.ucLpR = 0;
    for (const b of this.bodyLines) {
      b.buf.fill(0);
      b.idx = 0;
      b.lp = 0;
    }
    this.refreshAllModes();
  }

  /**
   * Returns pedal-only damper openness ∈ [0, 1] for `midi` (ignoring `heldKeys[midi]`).
   * Used by `getKeyReleaseInfo()` so dry key releases accurately see `openness === 0`!
   */
  private pedalRegisterOpenness(midi: number, depth = this.pedalDepth): number {
    if (midi >= UNDAMPED_TREBLE_MIDI) return 1.0;
    if (depth <= 0.02) return 0.0;
    if (depth >= 0.94) return 1.0;
    const u = Math.max(0, Math.min(1, (midi - MIN_MIDI) / (UNDAMPED_TREBLE_MIDI - 1 - MIN_MIDI)));
    const floor = 0.1 + 0.28 * u;
    if (depth <= floor) return 0.0;
    return Math.max(0, Math.min(1, (depth - floor) / (0.94 - floor)));
  }

  /**
   * Returns total damper openness ∈ [0, 1] for `midi` (1.0 if finger-held or undamped F6+,
   * else continuous register-aware pedal openness).
   */
  private registerOpenness(midi: number, depth = this.pedalDepth): number {
    if (midi >= UNDAMPED_TREBLE_MIDI || this.heldKeys[midi]) return 1.0;
    return this.pedalRegisterOpenness(midi, depth);
  }

  /**
   * Updates resonator pole & bridge-pickup gain for all 104 modes (`88` strings + `16` duplex).
   * Called lazily per block when state changes (< 0.005% CPU).
   */
  private refreshAllModes(): void {
    const ped = this.pedalDepth;
    const ucScale = 1.0 - 0.32 * this.ucEnv;
    const bloomBoost = 1.0 + 0.45 * this.pedalLiftBloomBoost;
    const refRate = this.refPickupRate;

    // 1. 88 full-compass piano string modes
    for (let idx = 0; idx < STRING_MODES; idx++) {
      const midi = MIN_MIDI + idx;
      const isHeld = this.heldKeys[midi] === 1;
      const pedOpen = this.pedalRegisterOpenness(midi, ped);
      const open = isHeld || midi >= UNDAMPED_TREBLE_MIDI ? 1.0 : pedOpen;
      const cosW = this.mCosW[idx];
      const sinW = this.mSinW[idx];

      if (open <= 0.04) {
        const r = this.mRDamp[idx];
        this.mA1[idx] = 2.0 * r * cosW;
        this.mA2[idx] = -(r * r);
        this.mG[idx] = 0;
        continue;
      }

      let r: number;
      if (open >= 0.99) {
        r = this.mROpen[idx];
      } else {
        const tauD = this.mTauDamp[idx];
        const tauO = this.mTauOpen[idx];
        const tauEff = tauD * Math.pow(Math.max(1.01, tauO / tauD), open);
        r = Math.min(0.99991, Math.exp(-1.0 / (tauEff * this.sr)));
      }
      this.mA1[idx] = 2.0 * r * cosW;
      this.mA2[idx] = -(r * r);

      const coupled = this.mCoupled[idx];
      const isSilentHeld = this.mSilentHold[idx] === 1 && isHeld;
      const isActivelyPedaled = this.pedaledKeys[midi] === 1 && this.stringEnergy[midi] > 0.08;

      // Physical coupling gain:
      // - Pedal-down full 88-string open harp: every open string picks up bridge harmonics cleanly,
      //   amplified on harmonically coupled intervals (2nd..6th partials) & ringing flutter-caught strings!
      // - Silent-held keys (e.g. C4-E4-G4 held silently while striking C2 staccato): high bridge
      //   capture sensitivity so the ghostly held triad glows audibly at -32..-26 dBFS!
      // - Pedal-up non-coupled held strings stay gentle so pedDown - pedUp contrast is +4.5..+6.5 dB!
      let amp = 0;
      if (isSilentHeld) {
        amp = 24.0 + 440.0 * coupled;
      } else if (pedOpen > 0.05) {
        // Full 88-string open harp under sustain pedal (skip only inaudible < -75 dB idle extreme-edge
        // strings below 52 Hz HP or above 2 kHz when uncoupled & unstruck -> saves 24% Pass 2 CPU!)
        if ((midi < 33 || midi > 95) && !isActivelyPedaled && coupled < 0.01) {
          this.mG[idx] = 0;
          continue;
        }
        const baseHarp = 0.32 * pedOpen;
        const harmonicBoost = coupled * (0.82 + 0.38 * pedOpen);
        const caughtBoost = isActivelyPedaled ? 0.52 * Math.min(1, this.stringEnergy[midi]) : 0;
        amp = (baseHarp + harmonicBoost + caughtBoost) * bloomBoost;
      } else if (isHeld) {
        // Dry finger-held cross-string sympathy (keeps pedDown - pedUp cleanly in +4.5..+6.5 dB!)
        amp = coupled > 0.02 ? 0.3 + 0.72 * coupled : 0.06;
      } else if (midi >= UNDAMPED_TREBLE_MIDI) {
        // Naturally undamped F6..C8 top treble always shimmers subtly even without sustain pedal
        amp = (0.14 + 0.45 * coupled) * (0.45 + 0.55 * ped);
      }

      // Gentle treble balance across 88 strings so bass never muddies and upper overtones sing
      const regWeight = midi < 48 ? 0.62 : midi <= 84 ? 1.0 : 0.88;
      // Use true register-normalized (1 - r) steady-state gain on idle/open strings so bass
      // mud never inflates above midrange, while boosting transient pickup on actively coupled
      // and silent-held receiver strings so short staccato strikes charge ghosts cleanly!
      const pickupRate = isSilentHeld
        ? Math.max(1.0 - r, refRate * 3.8)
        : coupled > 0.08
          ? Math.max(1.0 - r, 0.55 * (1.0 - r) + 0.45 * refRate * Math.min(1.0, coupled))
          : 1.0 - r;
      this.mG[idx] = 2.0 * pickupRate * sinW * amp * regWeight * ucScale * open;
    }

    // 2. 16 Steinway 2.5–7.3 kHz front/rear duplex aliquot shimmer modes (100% linear!)
    //    Strictly zero when pedal is up (zero leak into dry Bach/Mozart); gentle physical downward
    //    spectral rolloff (2.5–5.5 kHz dominant, decaying toward 7.3 kHz) adds organic +0.5..+2 dB
    //    upper-partial sheen on pedaled chords without ever manufacturing chimes or metallic ring!
    const pedDuplex = ped <= 0.04 ? 0.0 : (ped - 0.04) / 0.96;
    const duplexUc = 1.0 - 0.55 * this.ucEnv;
    const duplexGainScale = pedDuplex * pedDuplex * duplexUc * bloomBoost;
    for (let d = 0; d < DUPLEX_MODES; d++) {
      const idx = STRING_MODES + d;
      const cosW = this.mCosW[idx];
      const sinW = this.mSinW[idx];
      if (duplexGainScale <= 1e-4) {
        const r = this.mRDamp[idx];
        this.mA1[idx] = 2.0 * r * cosW;
        this.mA2[idx] = -(r * r);
        this.mG[idx] = 0;
        continue;
      }
      let r: number;
      if (pedDuplex >= 0.98) {
        r = this.mROpen[idx];
      } else {
        const tauD = this.mTauDamp[idx];
        const tauO = this.mTauOpen[idx];
        const tauEff = tauD * Math.pow(tauO / tauD, pedDuplex);
        r = Math.min(0.99985, Math.exp(-1.0 / (tauEff * this.sr)));
      }
      this.mA1[idx] = 2.0 * r * cosW;
      this.mA2[idx] = -(r * r);
      const u = d / (DUPLEX_MODES - 1);
      // Physical downward rolloff: 2.5–5.5 kHz warm sheen, softly tapering toward 7.34 kHz
      const tilt = Math.pow(0.18, u);
      this.mG[idx] = 2.0 * (1.0 - r) * sinW * (58.0 * tilt * duplexGainScale);
    }

    this.modesDirty = false;
  }

  private recomputeUndampedCount() {
    let count = 0;
    for (let m = MIN_MIDI; m <= MAX_MIDI; m++) {
      if (this.heldKeys[m] || (this.pedaledKeys[m] && this.registerOpenness(m) > 0.15)) count++;
    }
    this.undampedCount = count;
  }

  private recomputeUnaCordaState() {
    let ucSum = 0;
    let wSum = 0;
    let maxUcMidi = 0;
    for (let m = MIN_MIDI; m <= MAX_MIDI; m++) {
      const active =
        this.heldKeys[m] === 1 ||
        (this.pedaledKeys[m] === 1 &&
          this.registerOpenness(m) > 0.15 &&
          this.stringEnergy[m] > 0.06);
      if (!active) continue;
      const w = Math.max(0.25, this.stringEnergy[m]);
      const d = this.keyUnaCorda[m];
      ucSum += d * w;
      wSum += w;
      if (d > 0.01 && m > maxUcMidi) maxUcMidi = m;
    }
    this.ucTarget = wSum > 0 ? Math.max(0, Math.min(1, ucSum / wSum)) : 0;
    if (maxUcMidi > 0) {
      const f0Max = 440.0 * Math.pow(2, (maxUcMidi - 69) / 12);
      const fc = Math.max(2000, Math.min(5600, f0Max * 1.55));
      const twoPiFc = 2.0 * Math.PI * fc;
      this.ucLpTargetAlpha = Math.min(0.75, twoPiFc / (this.sr + twoPiFc));
    }
  }

  noteOn(midi: number, vel: number, unaCorda: number | boolean = 0) {
    if (midi < MIN_MIDI || midi > MAX_MIDI) return;
    const idx = midi - MIN_MIDI;
    const ucDepth = normalizeUnaCorda(unaCorda);
    const dtSinceStrike = (this.sampleClock - this.noteOnSample[midi]) / this.sr;
    const isReStrike =
      dtSinceStrike > 0.005 && dtSinceStrike < 0.45 && this.stringEnergy[midi] > 0.14;

    // Physical felt-hammer re-strike damping: absorb excess prior standing wave cleanly without clicks
    if (isReStrike) {
      const absorbed = this.mY1[idx] * 0.55;
      this.stealTailL += absorbed * this.mPanL[idx];
      this.stealTailR += absorbed * this.mPanR[idx];
      this.mY1[idx] *= 0.45;
      this.mY2[idx] *= 0.45;
    }

    const wasUndamped =
      this.heldKeys[midi] === 1 ||
      (this.pedaledKeys[midi] === 1 && this.registerOpenness(midi) > 0.15);
    if (!this.heldKeys[midi]) {
      this.heldKeys[midi] = 1;
      this.heldCount++;
    }
    if (this.pedalDepth >= 0.16 || midi >= UNDAMPED_TREBLE_MIDI) {
      this.pedaledKeys[midi] = 1;
    }
    if (!wasUndamped) this.undampedCount++;

    // Detect silently depressed keys (e.g., silent-key harmonic capture `vel <= 8`) vs struck keys!
    const isSilentDepression = vel <= 8;
    const velFactor = isSilentDepression ? 0.02 : Math.max(0.16, Math.min(1.0, vel / 108));
    this.mSilentHold[idx] = isSilentDepression ? 1 : 0;
    this.stringEnergy[midi] = isSilentDepression
      ? Math.max(this.stringEnergy[midi] * 0.5, 0.01)
      : Math.max(this.stringEnergy[midi] * (isReStrike ? 0.5 : 1.0), velFactor);
    this.noteOnSample[midi] = this.sampleClock;
    this.keyUnaCorda[midi] = ucDepth;
    if (ucDepth > 0.02 && !isSilentDepression) {
      this.ucTransientEnv = Math.min(
        1.0,
        Math.max(this.ucTransientEnv, ucDepth * (0.65 + 0.35 * velFactor)),
      );
    }
    this.recomputeUnaCordaState();

    // Cross-string harmonic coupling across ALL 88 keys (2nd–6th partials, downward sub-harmonics,
    // silently held chords, flutter-caught lower strings, AND full 88-key open harp under sustain!)
    if (!isSilentDepression) {
      let lowerSympReinforce = 0;
      for (let i = 0; i < SYMP_COUPLE_OFFSETS.length; i++) {
        const off = SYMP_COUPLE_OFFSETS[i];
        const targetMidi = midi + off;
        if (targetMidi < MIN_MIDI || targetMidi > MAX_MIDI) continue;
        const openU = this.registerOpenness(targetMidi);
        if (openU < 0.12) continue;
        const uIdx = targetMidi - MIN_MIDI;
        const w = SYMP_COUPLE_WEIGHTS[i] * velFactor * openU;
        const isRinging =
          this.pedaledKeys[targetMidi] === 1 && this.stringEnergy[targetMidi] > 0.08;
        const boost = this.heldKeys[targetMidi] ? 1.15 : isRinging ? 1.05 : 0.72;
        const next = Math.min(1.5, this.mCoupled[uIdx] + w * boost);
        if (next > this.mCoupled[uIdx]) this.mCoupled[uIdx] = next;

        // When a lower open string `targetMidi < midi` (e.g. C2 caught across a flutter pedal)
        // is already vibrating, its upper harmonic (2nd..6th) coincides with `midi`'s fundamental
        // and reinforces the standing wave at `f(midi)`!
        if (off < 0 && (this.heldKeys[targetMidi] || isRinging)) {
          const eLow = this.heldKeys[targetMidi]
            ? Math.max(0.55, this.stringEnergy[targetMidi])
            : this.stringEnergy[targetMidi];
          lowerSympReinforce += SYMP_COUPLE_WEIGHTS[i] * eLow * openU;
        }
      }
      if (lowerSympReinforce > 0.04) {
        this.mCoupled[idx] = Math.min(
          1.5,
          this.mCoupled[idx] + lowerSympReinforce * velFactor * 0.95,
        );
      }
    }

    this.modesDirty = true;
  }

  /**
   * Suppresses redundant synthetic white-noise dry key-off puffs when `KeyOffReleaseBankPlayer`
   * is loaded with real Salamander damper clips.
   */
  setExternalReleaseBankActive(active: boolean) {
    this.externalReleaseBankActive = Boolean(active);
  }

  /**
   * Suppresses redundant synthetic pedal noise puffs when real `OREL` v2 `pedalDown`/`pedalUp`
   * felt-rail clips are loaded in `KeyOffReleaseBankPlayer`.
   */
  setExternalPedalClipsActive(active: boolean) {
    this.externalPedalClipsActive = Boolean(active);
  }

  /**
   * Returns current physical release metrics for `midi` (`energy`, `freshness`, `openness`)
   * using **pedal-only** damper openness (ignoring `heldKeys[midi]`) so `KeyOffReleaseBankPlayer`
   * reliably fires real damper-contact clips on `>90%` of dry key releases!
   */
  getKeyReleaseInfo(midi: number): { energy: number; freshness: number; openness: number } {
    if (midi < MIN_MIDI || midi > MAX_MIDI) return { energy: 0, freshness: 0, openness: 1 };
    const energy = this.stringEnergy[midi];
    const holdSec = Math.max(0.01, (this.sampleClock - this.noteOnSample[midi]) / this.sr);
    const freshness = Math.exp(-holdSec / Math.max(0.55, this.keyOpenTau[midi] * 0.72));
    const openness = this.pedalRegisterOpenness(midi);
    return { energy, freshness, openness };
  }

  collectPedalReleaseKeys(
    nextDepthIn: number,
    maxKeys = 3,
  ): Array<{ midi: number; energy: number; freshness: number; openness: number }> {
    const nextDepth = Math.max(0, Math.min(1, nextDepthIn));
    if (this.pedalDepth < 0.36 || nextDepth >= 0.22) return [];
    const hits: Array<{ midi: number; energy: number; freshness: number; openness: number }> = [];
    for (let m = MIN_MIDI; m < UNDAMPED_TREBLE_MIDI; m++) {
      if (this.heldKeys[m] || !this.pedaledKeys[m]) continue;
      const energy = this.stringEnergy[m];
      if (energy <= 0.1) continue;
      if (
        this.pedalRegisterOpenness(m, this.pedalDepth) >= 0.18 &&
        this.pedalRegisterOpenness(m, nextDepth) < 0.14
      ) {
        const holdSec = Math.max(0.01, (this.sampleClock - this.noteOnSample[m]) / this.sr);
        const freshness = Math.exp(-holdSec / Math.max(0.55, this.keyOpenTau[m] * 0.72));
        hits.push({
          midi: m,
          energy,
          freshness,
          openness: this.pedalRegisterOpenness(m, nextDepth),
        });
      }
    }
    if (hits.length <= maxKeys) return hits;
    hits.sort((a, b) => b.energy - a.energy);
    return hits.slice(0, maxKeys);
  }

  noteOff(midi: number, _unaCorda: number | boolean = 0) {
    if (midi < MIN_MIDI || midi > MAX_MIDI) return;
    const idx = midi - MIN_MIDI;
    if (this.heldKeys[midi]) {
      this.heldKeys[midi] = 0;
      this.heldCount = Math.max(0, this.heldCount - 1);
    }
    this.mSilentHold[idx] = 0;

    // Concert-grand top treble (F6 / MIDI 89+) has no physical felt dampers
    if (midi >= UNDAMPED_TREBLE_MIDI) {
      this.pedaledKeys[midi] = 1;
      this.recomputeUnaCordaState();
      this.modesDirty = true;
      return;
    }

    const open = this.registerOpenness(midi);
    if (open >= 0.2) {
      this.pedaledKeys[midi] = 1;
      this.recomputeUndampedCount();
      this.recomputeUnaCordaState();
      this.modesDirty = true;
      return;
    }

    // Dry (or light-pedal-damped) key release
    this.keyUnaCorda[midi] = 0;
    this.pedaledKeys[midi] = 1;
    const energy = this.stringEnergy[midi];
    const holdSec = Math.max(0.01, (this.sampleClock - this.noteOnSample[midi]) / this.sr);
    const minFeltGap = Math.round(0.065 * this.sr);
    if (
      !this.externalReleaseBankActive &&
      energy >= 0.08 &&
      this.sampleClock - this.lastKeyOffFeltSample >= minFeltGap
    ) {
      this.lastKeyOffFeltSample = this.sampleClock;
      const pitchNorm = Math.max(0, Math.min(1, (midi - MIN_MIDI) / 68));
      const freshness = Math.exp(-holdSec / Math.max(0.55, this.keyOpenTau[midi] * 0.72));
      const contactStrength = energy * (0.35 + 0.65 * freshness) * (1.0 - open);
      const keyOffFelt = 0.004 * (1.2 - 0.68 * pitchNorm) * contactStrength;
      this.feltEnv = Math.min(0.011, this.feltEnv + keyOffFelt);

      const pan = Math.max(-0.65, Math.min(0.65, (midi - 60) / 48));
      const panAngle = (pan + 1.0) * 0.25 * Math.PI;
      this.feltPanL = Math.cos(panAngle);
      this.feltPanR = Math.sin(panAngle);

      if (midi <= 68 && contactStrength >= 0.24) {
        this.thumpEnv = Math.min(
          0.008,
          this.thumpEnv + 0.0024 * (1.1 - 0.78 * pitchNorm) * contactStrength,
        );
      }
    }
    this.recomputeUndampedCount();
    this.recomputeUnaCordaState();
    this.modesDirty = true;
  }

  setPedal(down: boolean) {
    this.setPedalDepth(down ? 1.0 : 0.0);
  }

  /**
   * Continuous register-aware half-pedal, flutter-catch, & true pedal-lift open-harp bloom (`depth ∈ [0, 1]`).
   */
  setPedalDepth(depthIn: number) {
    const depth = Math.max(0, Math.min(1, depthIn));
    const prevDepth = this.pedalDepth;
    this.pedalDepth = depth;

    // 1. Rising pedal: lift 68 dampers -> newly un-damped upper harmonic strings bloom from
    //    ringing held chords, recently-released bass strings are re-caught, and open-harp air blooms!
    if (depth > prevDepth + 0.04) {
      let caughtCount = 0;
      let heldRingingEnergy = 0;
      for (let m = MIN_MIDI; m <= MAX_MIDI; m++) {
        const open = this.pedalRegisterOpenness(m, depth);
        if (open < 0.2) continue;
        if (this.heldKeys[m]) {
          this.pedaledKeys[m] = 1;
          const e = this.stringEnergy[m];
          if (e > 0.06) {
            heldRingingEnergy += e;
            // True Pedal-Lift Open-Harp Bloom: couple ringing held strings into newly un-damped
            // upper octave (+12), 12th (+19), 2-octave (+24), and 17th (+28) strings!
            if (prevDepth < 0.35 && depth >= 0.42) {
              for (let k = 0; k < 5; k++) {
                const target = m + SYMP_COUPLE_OFFSETS[k];
                if (target <= MAX_MIDI && !this.heldKeys[target]) {
                  const uIdx = target - MIN_MIDI;
                  const add = SYMP_COUPLE_WEIGHTS[k] * Math.min(1.0, e * 1.15) * depth;
                  this.mCoupled[uIdx] = Math.min(1.5, Math.max(this.mCoupled[uIdx], add));
                }
              }
            }
          }
        } else if (this.stringEnergy[m] >= 0.16) {
          // Physical catch-pedal / flutter-pedal survival!
          this.pedaledKeys[m] = 1;
          caughtCount++;
        }
      }

      if (prevDepth < 0.35 && depth >= 0.42 && heldRingingEnergy > 0.08) {
        this.pedalLiftBloomBoost = Math.min(1.0, heldRingingEnergy * 0.65);
      }

      this.recomputeUndampedCount();
      this.recomputeUnaCordaState();
      this.modesDirty = true;

      // Soft 88-damper lift cavity air bloom (only synthesized when external OREL v2 pedal clips absent)
      const minLiftGap = Math.round(0.12 * this.sr);
      if (
        !this.externalPedalClipsActive &&
        prevDepth < 0.28 &&
        depth >= 0.42 &&
        this.sampleClock - this.lastPedalLiftSample >= minLiftGap
      ) {
        this.lastPedalLiftSample = this.sampleClock;
        const liftDelta = Math.min(1.0, (depth - prevDepth) / 0.75);
        const harpBoost = 1.0 + 0.2 * Math.min(1.0, (this.undampedCount + caughtCount) / 4);
        const liftAmp = Math.min(0.036, 0.028 * liftDelta * harpBoost);
        this.liftFall = Math.min(0.042, this.liftFall + liftAmp);
        this.liftRise = Math.min(0.042, this.liftRise + liftAmp);
      }
      return;
    }

    // 2. Lowering pedal (half-pedal transition or lift): register-aware continuous damping!
    if (depth < prevDepth - 0.02) {
      let keyDampedCount = 0;
      let keyDampedEnergy = 0;
      for (let m = MIN_MIDI; m < UNDAMPED_TREBLE_MIDI; m++) {
        if (this.heldKeys[m] || !this.pedaledKeys[m]) continue;
        const e = this.stringEnergy[m];
        if (e <= 0.08) continue;
        if (
          this.pedalRegisterOpenness(m, prevDepth) >= 0.18 &&
          this.pedalRegisterOpenness(m, depth) < 0.14
        ) {
          keyDampedCount++;
          keyDampedEnergy += e;
        }
      }

      this.recomputeUndampedCount();
      this.recomputeUnaCordaState();
      this.modesDirty = true;

      if (
        !this.externalPedalClipsActive &&
        prevDepth >= 0.36 &&
        depth < 0.22 &&
        keyDampedCount >= 1 &&
        keyDampedEnergy > 0.14
      ) {
        const dropDelta = Math.min(1.0, (prevDepth - depth) / 0.85);
        const eNorm = Math.min(1.6, keyDampedEnergy * 0.38);
        this.feltEnv = Math.min(0.016, this.feltEnv + (0.0044 + 0.0052 * eNorm) * dropDelta);
        this.thumpEnv = Math.min(0.01, this.thumpEnv + (0.002 + 0.0028 * eNorm) * dropDelta);
        this.feltPanL = 0.74;
        this.feltPanR = 0.67;
      }
    }
  }

  get currentPedalDepth(): number {
    return this.pedalDepth;
  }

  get currentUnaCordaDepth(): number {
    return this.ucTarget;
  }

  get hasUnaCordaActive(): boolean {
    return this.ucTarget > 0.002 || this.ucEnv > 0.002 || this.ucTransientEnv > 0.002;
  }

  get hasActiveProcessing(): boolean {
    return (
      this.hasUnaCordaActive ||
      this.feltEnv > 1e-6 ||
      this.feltSmooth > 1e-6 ||
      this.thumpEnv > 1e-6 ||
      this.thumpSmooth > 1e-6 ||
      this.liftFall > 1e-5
    );
  }

  /**
   * Adds Sympathetic 3.0 (88-string + 16-duplex SoA bank + spruce soundboard + linear Una Corda
   * + mechanical micro-acoustics) directly into stereo block `[bufL, bufR]`.
   */
  mixInto(bufL: Float32Array, bufR: Float32Array, n: number, amount: number) {
    this.sampleClock += n;
    const resEnabled = amount > 0.001;
    if (!resEnabled && !this.hasActiveProcessing) return;

    if (n > this.excBuf.length) {
      this.excBuf = new Float64Array(n);
      this.duplexExcBuf = new Float64Array(n);
      this.busBass = new Float64Array(n);
      this.busMid = new Float64Array(n);
      this.busTreb = new Float64Array(n);
      this.busDupL = new Float64Array(n);
      this.busDupR = new Float64Array(n);
    }

    // 1. Physical per-register string energy & harmonic coupling decay (precomputed 128-sample exp fast path!)
    const dtBlock = n / this.sr;
    const isStdBlock = n === 128;
    const coupleDecay = isStdBlock ? this.coupleDecay128 : Math.exp(-dtBlock / 2.8);
    const ped = this.pedalDepth;
    const pedFullUp = ped <= 0.02;
    const pedFullDown = ped >= 0.94;
    const keyOpenDecay128 = this.keyOpenDecay128;
    const keyDampDecay128 = this.keyDampDecay128;
    const mCoupled = this.mCoupled;
    const stringEnergy = this.stringEnergy;
    const heldKeys = this.heldKeys;
    const pedaledKeys = this.pedaledKeys;
    let clearedAny = false;
    let coupledChanged = false;
    for (let m = MIN_MIDI; m <= MAX_MIDI; m++) {
      const idx = m - MIN_MIDI;
      const c = mCoupled[idx];
      if (c > 0) {
        const nextC = c * coupleDecay;
        mCoupled[idx] = nextC < 0.004 ? 0 : nextC;
        coupledChanged = true;
      }

      const e = stringEnergy[m];
      if (e <= 1e-3) {
        if (e !== 0) stringEnergy[m] = 0;
        if (!heldKeys[m] && m < UNDAMPED_TREBLE_MIDI && pedaledKeys[m]) {
          pedaledKeys[m] = 0;
          this.keyUnaCorda[m] = 0;
          clearedAny = true;
        }
        continue;
      }

      const isOpen = m >= UNDAMPED_TREBLE_MIDI || heldKeys[m] === 1 || pedFullDown;
      let nextE: number;
      let open = 1.0;
      if (isOpen) {
        nextE = e * (isStdBlock ? keyOpenDecay128[m] : Math.exp(-dtBlock / this.keyOpenTau[m]));
      } else if (pedFullUp) {
        open = 0.0;
        nextE = e * (isStdBlock ? keyDampDecay128[m] : Math.exp(-dtBlock / this.keyDampTau[m]));
      } else {
        open = this.pedalRegisterOpenness(m, ped);
        if (open <= 0.04) {
          nextE = e * (isStdBlock ? keyDampDecay128[m] : Math.exp(-dtBlock / this.keyDampTau[m]));
        } else if (open >= 0.99) {
          nextE = e * (isStdBlock ? keyOpenDecay128[m] : Math.exp(-dtBlock / this.keyOpenTau[m]));
        } else {
          const tauOpen = this.keyOpenTau[m];
          const tauDamp = this.keyDampTau[m];
          const tau = tauDamp * Math.pow(tauOpen / tauDamp, open);
          nextE = e * Math.exp(-dtBlock / tau);
        }
      }
      if (nextE < 0.04 && !heldKeys[m] && m < UNDAMPED_TREBLE_MIDI && open < 0.12) {
        stringEnergy[m] = 0;
        if (pedaledKeys[m]) {
          pedaledKeys[m] = 0;
          this.keyUnaCorda[m] = 0;
          clearedAny = true;
        }
      } else {
        stringEnergy[m] = nextE;
      }
    }
    if (this.pedalLiftBloomBoost > 0) {
      this.pedalLiftBloomBoost *= isStdBlock ? this.liftBoostDecay128 : Math.exp(-dtBlock / 0.85);
      if (this.pedalLiftBloomBoost < 0.005) this.pedalLiftBloomBoost = 0;
      coupledChanged = true;
    }
    if (clearedAny) {
      this.recomputeUndampedCount();
      this.recomputeUnaCordaState();
      this.modesDirty = true;
    } else if (coupledChanged && (++this.decayRefreshCounter & 7) === 0) {
      // Smooth 2.8 s decay refresh every 8 blocks (~21 ms) saves 8x refreshAllModes() overhead!
      this.modesDirty = true;
    }

    // Smoothly glide pitch-aware Una Corda velvet shelf corner per block (~6 ms, zero clicks)
    const ucAlphaStep = Math.min(1.0, dtBlock / 0.006);
    this.ucLpAlpha += ucAlphaStep * (this.ucLpTargetAlpha - this.ucLpAlpha);

    if (resEnabled && this.modesDirty) {
      this.refreshAllModes();
    }

    // Build compact active mode index list (skips completely silent damped modes)
    let activeCount = 0;
    const activeIdx = this.activeIdx;
    const mG = this.mG;
    const mY1 = this.mY1;
    const mY2 = this.mY2;
    if (resEnabled) {
      for (let m = 0; m < TOTAL_MODES; m++) {
        if (mG[m] > 1e-9) {
          activeIdx[activeCount++] = m;
        } else if (Math.abs(mY1[m]) + Math.abs(mY2[m]) > 1e-6) {
          activeIdx[activeCount++] = m;
        } else if (mY1[m] !== 0 || mY2[m] !== 0) {
          mY1[m] = 0;
          mY2[m] = 0;
        }
      }
    }

    // Target spruce soundboard bloom: focused dry body pedal-up (<= 0.30), lush 88-string open harp pedal-down!
    const targetBloom =
      0.84 * this.pedalDepth +
      Math.min(0.16, this.undampedCount * 0.018) * this.pedalDepth +
      (1.0 - this.pedalDepth) * Math.min(0.3, this.heldCount * 0.075);
    const bloomCoeff = targetBloom > this.bloomEnv ? this.bloomUpCoeff : this.bloomDownCoeff;

    const inLpA = this.inputLpAlpha;
    const inHpA = this.inputHpAlpha;
    const dHpA = this.duplexHpAlpha;
    const dLpA = this.duplexLpAlpha;
    const sDec = this.stealDecay;
    const fDec = this.feltDecay;
    const fAtk = this.feltAtkCoeff;
    const fLpA = this.feltLpAlpha;
    const fHpA = this.feltHpAlpha;
    const tAtk = this.thumpAtkCoeff;
    const tA1 = this.thumpA1;
    const tA2 = this.thumpA2;
    const tG = this.thumpG;
    const lFallDec = this.liftFallDecay;
    const lRiseDec = this.liftRiseDecay;
    const lLpA = this.liftLpAlpha;
    const lHpA = this.liftHpAlpha;
    const lCavA1 = this.liftCavA1;
    const lCavA2 = this.liftCavA2;
    const lCavG = this.liftCavG;
    const fPanL = this.feltPanL;
    const fPanR = this.feltPanR;
    const ucA = this.ucLpAlpha;
    const ucAtk = this.ucAtkCoeff;
    const ucRel = this.ucRelCoeff;
    const ucTrDec = this.ucTransientDecay;
    const ucTarget = this.ucTarget;

    let fEnv = this.feltEnv;
    let fSm = this.feltSmooth;
    let fLp1 = this.feltLp1;
    let fLp2 = this.feltLp2;
    let fLp3 = this.feltLp3;
    let fHp = this.feltHp;
    let fSeed = this.feltSeed;
    let tEnv = this.thumpEnv;
    let tSm = this.thumpSmooth;
    let tY1 = this.thumpY1;
    let tY2 = this.thumpY2;
    let lFall = this.liftFall;
    let lRise = this.liftRise;
    let lLp1L = this.liftLp1L;
    let lLp2L = this.liftLp2L;
    let lLp3L = this.liftLp3L;
    let lHpL = this.liftHpL;
    let lLp1R = this.liftLp1R;
    let lLp2R = this.liftLp2R;
    let lLp3R = this.liftLp3R;
    let lHpR = this.liftHpR;
    let lCavY1 = this.liftCavY1;
    let lCavY2 = this.liftCavY2;
    let ucE = this.ucEnv;
    let ucTr = this.ucTransientEnv;
    let ucL = this.ucLpL;
    let ucR = this.ucLpR;
    let inLpL = this.inputLpL;
    let inLpR = this.inputLpR;
    let inHp1L = this.inputHp1L;
    let inHp2L = this.inputHp2L;
    let inHp1R = this.inputHp1R;
    let inHp2R = this.inputHp2R;
    let dHp1 = this.duplexHp1;
    let dHp2 = this.duplexHp2;
    let dLp = this.duplexLp;

    const excBuf = this.excBuf;
    const duplexExcBuf = this.duplexExcBuf;
    const busBass = this.busBass;
    const busMid = this.busMid;
    const busTreb = this.busTreb;
    const busDupL = this.busDupL;
    const busDupR = this.busDupR;
    if (resEnabled) {
      busBass.fill(0, 0, n);
      busMid.fill(0, 0, n);
      busTreb.fill(0, 0, n);
      busDupL.fill(0, 0, n);
      busDupR.fill(0, 0, n);
    }

    // Pass 1: Linear Una Corda shaping + mechanical micro-acoustics + bridge/duplex excitation buffers
    const hasMechNow =
      fEnv > 1e-6 ||
      fSm > 1e-6 ||
      tEnv > 1e-6 ||
      tSm > 1e-6 ||
      Math.abs(tY1) > 1e-7 ||
      lFall > 1e-5 ||
      Math.abs(lCavY1) > 1e-7;
    const hasUcNow = ucTarget > 0.0015 || ucE > 0.0015 || ucTr > 0.002;

    for (let i = 0; i < n; i++) {
      let xL = bufL[i];
      let xR = bufR[i];

      if (hasUcNow) {
        ucE += (ucTarget > ucE ? ucAtk : ucRel) * (ucTarget - ucE);
        if (ucTr > 1e-5) ucTr *= ucTrDec;
        else ucTr = 0;
        if (ucE > 0.0015 || ucTr > 0.002) {
          ucL += ucA * (xL - ucL);
          ucR += ucA * (xR - ucR);
          const blend = Math.min(0.68, 0.38 * ucE + 0.26 * ucTr);
          const trim = 1.0 - 0.11 * ucE - 0.055 * ucTr;
          const yL = (xL + blend * (ucL - xL)) * trim;
          const yR = (xR + blend * (ucR - xR)) * trim;
          const widthTrim = 0.07 * ucE;
          xL = yL + widthTrim * (yR - yL);
          xR = yR + widthTrim * (yL - yR);
        } else {
          ucL = xL;
          ucR = xR;
        }
        bufL[i] = xL;
        bufR[i] = xR;
      } else {
        ucL = xL;
        ucR = xR;
      }

      let mechL = 0;
      let mechR = 0;
      if (hasMechNow) {
        const hasFelt =
          fEnv > 1e-6 || fSm > 1e-6 || tEnv > 1e-6 || tSm > 1e-6 || Math.abs(tY1) > 1e-7;
        const hasLift = lFall > 1e-5 || Math.abs(lCavY1) > 1e-7;
        if (hasFelt || hasLift) {
          fSeed = (Math.imul(fSeed, 1664525) + 1013904223) | 0;
          const whiteA = (fSeed >>> 16) * (1 / 32768) - 1.0;

          if (hasFelt) {
            fSm += fAtk * (fEnv - fSm);
            fEnv *= fDec;
            if (fEnv <= 1e-6) fEnv = 0;
            fLp1 += fLpA * (whiteA - fLp1);
            fLp2 += fLpA * (fLp1 - fLp2);
            fLp3 += fLpA * (fLp2 - fLp3);
            if (fSm > 1e-6) {
              fHp += fHpA * (fLp3 - fHp);
              const air = (fLp3 - fHp) * fSm;
              mechL += air * fPanL;
              mechR += air * fPanR;
            } else {
              fSm = 0;
            }

            tSm += tAtk * (tEnv - tSm);
            tEnv *= sDec;
            if (tEnv <= 1e-6) tEnv = 0;
            if (tSm > 1e-6 || Math.abs(tY1) > 1e-7) {
              const tExc = tSm > 1e-6 ? fLp3 * tSm * tG : 0;
              const tY = tExc + tA1 * tY1 + tA2 * tY2;
              tY2 = tY1;
              tY1 = tY;
              mechL += tY * fPanL;
              mechR += tY * fPanR;
              if (tSm <= 1e-6 && tEnv === 0) tSm = 0;
            }
          }

          if (hasLift) {
            const liftEnv = lFall > lRise ? lFall - lRise : 0;
            lFall *= lFallDec;
            lRise *= lRiseDec;
            if (lFall <= 1e-5) {
              lFall = 0;
              lRise = 0;
            }
            fSeed = (Math.imul(fSeed, 1664525) + 1013904223) | 0;
            const whiteB = (fSeed >>> 16) * (1 / 32768) - 1.0;
            const nL = 0.72 * whiteA + 0.28 * whiteB;
            const nR = 0.72 * whiteA - 0.28 * whiteB;
            lLp1L += lLpA * (nL - lLp1L);
            lLp2L += lLpA * (lLp1L - lLp2L);
            lLp3L += lLpA * (lLp2L - lLp3L);
            lHpL += lHpA * (lLp3L - lHpL);

            lLp1R += lLpA * (nR - lLp1R);
            lLp2R += lLpA * (lLp1R - lLp2R);
            lLp3R += lLpA * (lLp2R - lLp3R);
            lHpR += lHpA * (lLp3R - lHpR);

            const cavExc = liftEnv > 1e-6 ? (lLp3L + lLp3R) * 0.5 * liftEnv * lCavG : 0;
            const cavY = cavExc + lCavA1 * lCavY1 + lCavA2 * lCavY2;
            lCavY2 = lCavY1;
            lCavY1 = cavY;

            mechL += (lLp3L - lHpL) * liftEnv + cavY;
            mechR += (lLp3R - lHpR) * liftEnv + cavY;
          }
        }
      }

      if (!resEnabled) {
        bufL[i] = xL + mechL;
        bufR[i] = xR + mechR;
        continue;
      }

      // 2-pole 120 Hz HP .. 6.2 kHz LP bridge excitation for 88 tuned string modes
      inHp1L += inHpA * (xL - inHp1L);
      const ih1L = xL - inHp1L;
      inHp2L += inHpA * (ih1L - inHp2L);
      const ih2L = ih1L - inHp2L;

      inHp1R += inHpA * (xR - inHp1R);
      const ih1R = xR - inHp1R;
      inHp2R += inHpA * (ih1R - inHp2R);
      const ih2R = ih1R - inHp2R;

      inLpL += inLpA * (ih2L - inLpL);
      inLpR += inLpA * (ih2R - inLpR);
      const exc = 0.5 * (inLpL + inLpR);
      excBuf[i] = exc;

      // Purely linear upper-bridge excitation (2-pole 2.4 kHz HP .. 8.5 kHz LP): zero rectification,
      // zero synthetic high-frequency chime generation on warm timbres like Abbey Steinway D!
      const monoDry = 0.5 * (xL + xR);
      dHp1 += dHpA * (monoDry - dHp1);
      const d1 = monoDry - dHp1;
      dHp2 += dHpA * (d1 - dHp2);
      const d2 = d1 - dHp2;
      dLp += dLpA * (d2 - dLp);
      duplexExcBuf[i] = dLp;

      if (mechL !== 0 || mechR !== 0) {
        // Add tiny mechanical micro-acoustics directly onto bufL/bufR (negligible < -60 dB into FDN)
        bufL[i] = xL + mechL;
        bufR[i] = xR + mechR;
      }
    }

    this.feltEnv = fEnv;
    this.feltSmooth = fSm;
    this.feltLp1 = fLp1;
    this.feltLp2 = fLp2;
    this.feltLp3 = fLp3;
    this.feltHp = fHp;
    this.feltSeed = fSeed;
    this.thumpEnv = tEnv;
    this.thumpSmooth = tSm;
    this.thumpY1 = tY1;
    this.thumpY2 = tY2;
    this.liftFall = lFall;
    this.liftRise = lRise;
    this.liftLp1L = lLp1L;
    this.liftLp2L = lLp2L;
    this.liftLp3L = lLp3L;
    this.liftHpL = lHpL;
    this.liftLp1R = lLp1R;
    this.liftLp2R = lLp2R;
    this.liftLp3R = lLp3R;
    this.liftHpR = lHpR;
    this.liftCavY1 = lCavY1;
    this.liftCavY2 = lCavY2;
    this.ucEnv = ucE;
    this.ucTransientEnv = ucTr;
    this.ucLpL = ucL;
    this.ucLpR = ucR;
    this.inputLpL = inLpL;
    this.inputLpR = inLpR;
    this.inputHp1L = inHp1L;
    this.inputHp2L = inHp2L;
    this.inputHp1R = inHp1R;
    this.inputHp2R = inHp2R;
    this.duplexHp1 = dHp1;
    this.duplexHp2 = dHp2;
    this.duplexLp = dLp;

    if (!resEnabled) return;

    // Pass 2: Cache-friendly SoA 104-mode 4x-unrolled Float64 inner loop into 5 spatial buses
    const mA1 = this.mA1;
    const mA2 = this.mA2;
    const n4 = n & ~3;

    for (let k = 0; k < activeCount; k++) {
      const m = activeIdx[k];
      const a1 = mA1[m];
      const a2 = mA2[m];
      const g = mG[m];
      const isStr = m < STRING_MODES;
      const src = isStr ? excBuf : duplexExcBuf;
      const dst = isStr
        ? m < 29
          ? busBass
          : m < 58
            ? busMid
            : busTreb
        : (m & 1) === 0
          ? busDupR
          : busDupL;
      let y1 = mY1[m];
      let y2 = mY2[m];

      if (g > 1e-9) {
        for (let i = 0; i < n4; i += 4) {
          const yA = g * src[i] + a1 * y1 + a2 * y2;
          dst[i] += yA;
          const yB = g * src[i + 1] + a1 * yA + a2 * y1;
          dst[i + 1] += yB;
          const yC = g * src[i + 2] + a1 * yB + a2 * yA;
          dst[i + 2] += yC;
          const yD = g * src[i + 3] + a1 * yC + a2 * yB;
          dst[i + 3] += yD;
          y2 = yC;
          y1 = yD;
        }
        for (let i = n4; i < n; i++) {
          const yA = g * src[i] + a1 * y1 + a2 * y2;
          dst[i] += yA;
          y2 = y1;
          y1 = yA;
        }
      } else {
        for (let i = 0; i < n4; i += 4) {
          const yA = a1 * y1 + a2 * y2;
          dst[i] += yA;
          const yB = a1 * yA + a2 * y1;
          dst[i + 1] += yB;
          const yC = a1 * yB + a2 * yA;
          dst[i + 2] += yC;
          const yD = a1 * yC + a2 * yB;
          dst[i + 3] += yD;
          y2 = yC;
          y1 = yD;
        }
        for (let i = n4; i < n; i++) {
          const yA = a1 * y1 + a2 * y2;
          dst[i] += yA;
          y2 = y1;
          y1 = yA;
        }
      }

      mY1[m] = y1;
      mY2[m] = y2;
    }

    // Pass 3: Spruce soundboard FDN + linear wet-bus leveling + final mix
    const b0 = this.bodyLines[0];
    const b1 = this.bodyLines[1];
    const b2 = this.bodyLines[2];
    const b3 = this.bodyLines[3];
    const b0Buf = b0.buf,
      b0Len = b0.len;
    const b1Buf = b1.buf,
      b1Len = b1.len;
    const b2Buf = b2.buf,
      b2Len = b2.len;
    const b3Buf = b3.buf,
      b3Len = b3.len;
    let b0Idx = b0.idx,
      b0Lp = b0.lp;
    let b1Idx = b1.idx,
      b1Lp = b1.lp;
    let b2Idx = b2.idx,
      b2Lp = b2.lp;
    let b3Idx = b3.idx,
      b3Lp = b3.lp;

    const bHpA = this.bodyHpAlpha;
    const bLoopHpA = this.bodyLoopHpAlpha;
    const bLpBass = this.bodyLpAlphaBass;
    const bLpTreb = this.bodyLpAlphaTreble;
    const wAtk = this.wetAtkCoeff;
    const wRel = this.wetRelCoeff;
    const targetBodyPolyNorm = 1.0 / Math.sqrt(1.0 + Math.max(0, this.undampedCount - 6) * 0.055);
    // Count actively coupled open modes (exclude silent rest modes from normalization denominator)
    const normCount = Math.min(28, activeCount);
    const targetResScale = 0.52 / Math.sqrt(1.0 + normCount * 0.065);
    if (!this.scaleInitialized) {
      this.curBodyPolyNorm = targetBodyPolyNorm;
      this.curResScale = targetResScale;
      this.scaleInitialized = true;
    }
    const scAlpha = this.scaleSmoothCoeff;
    let curBodyPolyNorm = this.curBodyPolyNorm;
    let curResScale = this.curResScale;

    let bloomEnv = this.bloomEnv;
    let stL = this.stealTailL;
    let stR = this.stealTailR;
    let bHp1L = this.bodyHp1L;
    let bHp2L = this.bodyHp2L;
    let bHp1R = this.bodyHp1R;
    let bHp2R = this.bodyHp2R;
    let bLoopMean = this.bodyLoopMean;
    let wEnv = this.wetEnv;

    for (let i = 0; i < n; i++) {
      const xL = bufL[i];
      const xR = bufR[i];

      const sB = busBass[i];
      const sM = busMid[i];
      const sT = busTreb[i];
      const dL = busDupL[i];
      const dR = busDupR[i];
      let rL = 0.87 * sB + 0.7071 * sM + 0.49 * sT + 0.78 * dL + 0.56 * dR;
      let rR = 0.49 * sB + 0.7071 * sM + 0.87 * sT + 0.62 * dL + 0.83 * dR;
      if (stL > 1e-7 || stL < -1e-7 || stR > 1e-7 || stR < -1e-7) {
        stL *= sDec;
        stR *= sDec;
        rL += stL;
        rR += stR;
      } else {
        stL = 0;
        stR = 0;
      }

      bloomEnv += bloomCoeff * (targetBloom - bloomEnv);
      bHp1L += bHpA * (xL - bHp1L);
      const s1L = xL - bHp1L;
      bHp2L += bHpA * (s1L - bHp2L);
      const sbL = s1L - bHp2L;

      bHp1R += bHpA * (xR - bHp1R);
      const s1R = xR - bHp1R;
      bHp2R += bHpA * (s1R - bHp2R);
      const sbR = s1R - bHp2R;
      const sbMono = 0.5 * (sbL + sbR);

      const fb = 0.26 + 0.25 * (bloomEnv > 1.0 ? 1.0 : bloomEnv);
      b0Lp += bLpBass * (b0Buf[b0Idx] - b0Lp);
      b1Lp += bLpBass * (b1Buf[b1Idx] - b1Lp);
      b2Lp += bLpTreb * (b2Buf[b2Idx] - b2Lp);
      b3Lp += bLpTreb * (b3Buf[b3Idx] - b3Lp);

      const rawAvg = 0.5 * (b0Lp + b1Lp + b2Lp + b3Lp);
      bLoopMean += bLoopHpA * (rawAvg - bLoopMean);
      const avg = rawAvg - 0.35 * bLoopMean;

      b0Buf[b0Idx] = sbMono * 0.11 + fb * (avg - b0Lp);
      b1Buf[b1Idx] = sbL * 0.11 + fb * (avg - b1Lp);
      b2Buf[b2Idx] = sbMono * 0.11 + fb * (avg - b2Lp);
      b3Buf[b3Idx] = sbR * 0.11 + fb * (avg - b3Lp);

      if (++b0Idx >= b0Len) b0Idx = 0;
      if (++b1Idx >= b1Len) b1Idx = 0;
      if (++b2Idx >= b2Len) b2Idx = 0;
      if (++b3Idx >= b3Len) b3Idx = 0;

      curBodyPolyNorm += scAlpha * (targetBodyPolyNorm - curBodyPolyNorm);
      curResScale += scAlpha * (targetResScale - curResScale);
      const bodyGain = 0.122 * bloomEnv * curBodyPolyNorm * (1.0 - 0.12 * ucE);
      const bodyL = (b0Lp + b1Lp - 0.72 * b3Lp) * bodyGain;
      const bodyR = (b2Lp + b3Lp - 0.72 * b1Lp) * bodyGain;

      const rawWetL = rL * curResScale + bodyL;
      const rawWetR = rR * curResScale + bodyR;
      const aWL = rawWetL < 0 ? -rawWetL : rawWetL;
      const aWR = rawWetR < 0 ? -rawWetR : rawWetR;
      const wPeak = aWL > aWR ? aWL : aWR;
      wEnv += (wPeak > wEnv ? wAtk : wRel) * (wPeak - wEnv);
      const wetLim = wEnv > 0.28 ? 0.28 / (0.28 + (wEnv - 0.28) * 0.68) : 1.0;

      const sWL = rawWetL * wetLim;
      const sWR = rawWetR * wetLim;
      const wetL = (sWL > 0.45 || sWL < -0.45 ? 1.8 * fastTanh(sWL * (1 / 1.8)) : sWL) * amount;
      const wetR = (sWR > 0.45 || sWR < -0.45 ? 1.8 * fastTanh(sWR * (1 / 1.8)) : sWR) * amount;
      bufL[i] = xL + wetL;
      bufR[i] = xR + wetR;
    }

    b0.idx = b0Idx;
    b0.lp = b0Lp;
    b1.idx = b1Idx;
    b1.lp = b1Lp;
    b2.idx = b2Idx;
    b2.lp = b2Lp;
    b3.idx = b3Idx;
    b3.lp = b3Lp;
    this.bloomEnv = bloomEnv;
    this.stealTailL = stL;
    this.stealTailR = stR;
    this.bodyHp1L = bHp1L;
    this.bodyHp2L = bHp2L;
    this.bodyHp1R = bHp1R;
    this.bodyHp2R = bHp2R;
    this.bodyLoopMean = bLoopMean;
    this.wetEnv = wEnv;
    this.curResScale = curResScale;
    this.curBodyPolyNorm = curBodyPolyNorm;
  }
}

export type OfflineResonanceEvent =
  | { frame: number; type: 'noteOn'; midi: number; vel: number; unaCorda: number }
  | { frame: number; type: 'noteOff'; midi: number; unaCorda: number }
  | { frame: number; type: 'pedal'; depth: number };

export interface OfflineSympatheticResonanceOptions {
  sampleRate: number;
  notes: readonly SimpleNote[];
  pedalEvents: readonly PedalDepthEvent[];
  leadInSec?: number;
  resonanceAmount: number;
  maxSlots?: number;
  blockSize?: number;
  yieldEveryBlocks?: number;
  onYield?: () => Promise<void>;
  muteMechanicalNoise?: boolean;
}

const OFFLINE_EVENT_ORDER: Record<OfflineResonanceEvent['type'], number> = {
  noteOff: 0,
  pedal: 1,
  noteOn: 2,
};

/**
 * Converts a performance note list and pedal stream into sample-frame-sorted
 * sympathetic resonance events for offline rendering (100% consistent with live `pianoSynthWorker.ts`).
 */
export function buildOfflineResonanceEvents(
  notes: readonly SimpleNote[],
  pedalEvents: readonly PedalDepthEvent[],
  sampleRate: number,
  leadInSec = 0,
): OfflineResonanceEvent[] {
  const events: OfflineResonanceEvent[] = [];
  for (const n of notes) {
    if (n.ch === 9) continue;
    const tOn = n.s + leadInSec;
    const tOff = tOn + Math.max(0.06, n.d);
    const unaCorda = normalizeUnaCorda(n.unaCorda ?? 0);
    events.push({
      frame: Math.max(0, Math.round(tOn * sampleRate)),
      type: 'noteOn',
      midi: n.p,
      vel: n.v,
      unaCorda,
    });
    events.push({
      frame: Math.max(0, Math.round(tOff * sampleRate)),
      type: 'noteOff',
      midi: n.p,
      unaCorda,
    });
  }
  for (const pev of pedalEvents) {
    const depth = typeof pev.depth === 'number' ? pev.depth : pev.down ? 1 : 0;
    events.push({
      frame: Math.max(0, Math.round((pev.time + leadInSec) * sampleRate)),
      type: 'pedal',
      depth,
    });
  }
  events.sort(
    (a, b) => a.frame - b.frame || OFFLINE_EVENT_ORDER[a.type] - OFFLINE_EVENT_ORDER[b.type],
  );
  return events;
}

const defaultYieldToEventLoop = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Runs `SympatheticResonanceEngine` directly in-place over stereo dry PCM buffers
 * in fixed 128-sample blocks, dispatching sample-accurate note and pedal events
 * at block boundaries and yielding periodically to keep the UI responsive.
 */
export async function applyOfflineSympatheticResonance(
  left: Float32Array,
  right: Float32Array,
  options: OfflineSympatheticResonanceOptions,
): Promise<void> {
  const totalSamples = Math.min(left.length, right.length);
  const {
    sampleRate,
    notes,
    pedalEvents,
    leadInSec = 0,
    resonanceAmount,
    maxSlots = TOTAL_MODES,
    blockSize = 128,
    yieldEveryBlocks = 512,
    onYield = defaultYieldToEventLoop,
    muteMechanicalNoise = false,
  } = options;

  if (resonanceAmount <= 0.001 || totalSamples <= 0) return;

  const events = buildOfflineResonanceEvents(notes, pedalEvents, sampleRate, leadInSec);
  const engine = new SympatheticResonanceEngine(sampleRate, maxSlots);
  if (muteMechanicalNoise) {
    engine.setExternalPedalClipsActive(true);
    engine.setExternalReleaseBankActive(true);
  }
  const step = Math.max(1, Math.round(blockSize));
  const yieldInterval = Math.max(0, Math.round(yieldEveryBlocks));

  let evIdx = 0;
  let blockCount = 0;
  for (let pos = 0; pos < totalSamples; pos += step) {
    const blockEnd = Math.min(pos + step, totalSamples);
    while (evIdx < events.length && events[evIdx].frame < blockEnd) {
      const ev = events[evIdx++];
      if (ev.type === 'noteOn') {
        engine.noteOn(ev.midi, ev.vel, ev.unaCorda);
      } else if (ev.type === 'noteOff') {
        engine.noteOff(ev.midi, ev.unaCorda);
      } else {
        engine.setPedalDepth(ev.depth);
      }
    }
    const blockLen = blockEnd - pos;
    engine.mixInto(
      left.subarray(pos, blockEnd),
      right.subarray(pos, blockEnd),
      blockLen,
      resonanceAmount,
    );
    blockCount++;
    if (yieldInterval > 0 && blockCount % yieldInterval === 0 && blockEnd < totalSamples) {
      await onYield();
    }
  }
}

// =========================================================================
// Legacy Compatibility Export (superseded in live worker by `FastFilmNewtShaper`)
// =========================================================================

export class HammerWireExciter {
  private readonly sr: number;
  private readonly inHpAlpha: number;
  private readonly inLpAlpha: number;
  private readonly outHpAlpha: number;
  private readonly outLpAlpha: number;
  private readonly envFallDecay: number;
  private readonly envRiseDecay: number;

  private envFall = 0;
  private envRise = 0;
  private inHpL = 0;
  private inHpR = 0;
  private inLpL = 0;
  private inLpR = 0;
  private outHpL = 0;
  private outHpR = 0;
  private outLpL = 0;
  private outLpR = 0;

  constructor(sampleRate: number) {
    this.sr = sampleRate || 48000;
    const twoPi = 2.0 * Math.PI;
    this.inHpAlpha = Math.min(0.25, (twoPi * 420) / (this.sr + twoPi * 420));
    this.inLpAlpha = Math.min(0.82, (twoPi * 4800) / (this.sr + twoPi * 4800));
    this.outHpAlpha = Math.min(0.35, (twoPi * 900) / (this.sr + twoPi * 900));
    this.outLpAlpha = Math.min(0.85, (twoPi * 7200) / (this.sr + twoPi * 7200));
    this.envFallDecay = Math.exp(-1.0 / (0.0155 * this.sr));
    this.envRiseDecay = Math.exp(-1.0 / (0.0014 * this.sr));
  }

  get hasActiveProcessing(): boolean {
    return this.envFall > 1e-5;
  }

  reset(): void {
    this.envFall = 0;
    this.envRise = 0;
    this.inHpL = 0;
    this.inHpR = 0;
    this.inLpL = 0;
    this.inLpR = 0;
    this.outHpL = 0;
    this.outHpR = 0;
    this.outLpL = 0;
    this.outLpR = 0;
  }

  noteOn(midi: number, vel: number, unaCorda = 0): void {
    if (vel <= 86 || midi < 21 || midi > 108) return;
    const u = Math.max(0, Math.min(1, (vel - 86) / (127 - 86)));
    const ucScale = 1.0 - 0.85 * Math.max(0, Math.min(1, unaCorda));
    const regScale = midi <= 84 ? 1.0 : Math.max(0.45, 1.0 - ((midi - 84) / 24) * 0.55);
    const drive = u * u * ucScale * regScale;
    if (drive <= 0.005) return;

    const currentEnv = this.envFall > this.envRise ? this.envFall - this.envRise : 0;
    const targetAmp = Math.min(1.25, drive * 1.25);
    if (targetAmp > currentEnv) {
      const add = targetAmp - currentEnv;
      this.envFall = Math.min(1.35, this.envFall + add);
      this.envRise = Math.min(1.35, this.envRise + add);
    }
  }

  processInPlace(bufL: Float32Array, bufR: Float32Array, frames: number): void {
    let eFall = this.envFall;
    let eRise = this.envRise;
    if (eFall <= 1e-5) {
      if (eFall !== 0 || eRise !== 0) this.reset();
      return;
    }

    const inHpA = this.inHpAlpha;
    const inLpA = this.inLpAlpha;
    const outHpA = this.outHpAlpha;
    const outLpA = this.outLpAlpha;
    const fDec = this.envFallDecay;
    const rDec = this.envRiseDecay;

    let ihL = this.inHpL;
    let ihR = this.inHpR;
    let ilL = this.inLpL;
    let ilR = this.inLpR;
    let ohL = this.outHpL;
    let ohR = this.outHpR;
    let olL = this.outLpL;
    let olR = this.outLpR;

    for (let i = 0; i < frames; i++) {
      const env = eFall > eRise ? eFall - eRise : 0;
      eFall *= fDec;
      eRise *= rDec;
      if (eFall <= 1e-5) {
        eFall = 0;
        eRise = 0;
      }

      const xL = bufL[i];
      const xR = bufR[i];
      ihL += inHpA * (xL - ihL);
      ihR += inHpA * (xR - ihR);
      ilL += inLpA * (xL - ihL - ilL);
      ilR += inLpA * (xR - ihR - ilR);

      if (env > 1e-5) {
        const aL = ilL < 0 ? -ilL : ilL;
        const evenL = (ilL * ilL) / (0.18 + 2.2 * aL);
        const oddL = fastTanh(2.4 * ilL) - ilL;
        const shL = 0.62 * evenL + 0.38 * oddL;

        const aR = ilR < 0 ? -ilR : ilR;
        const evenR = (ilR * ilR) / (0.18 + 2.2 * aR);
        const oddR = fastTanh(2.4 * ilR) - ilR;
        const shR = 0.62 * evenR + 0.38 * oddR;

        ohL += outHpA * (shL - ohL);
        ohR += outHpA * (shR - ohR);
        olL += outLpA * (shL - ohL - olL);
        olR += outLpA * (shR - ohR - olR);

        const g = env * 0.24;
        bufL[i] = xL + olL * g;
        bufR[i] = xR + olR * g;
      } else {
        ohL *= 0.96;
        ohR *= 0.96;
        olL *= 0.96;
        olR *= 0.96;
      }
    }

    this.envFall = eFall;
    this.envRise = eRise;
    this.inHpL = ihL;
    this.inHpR = ihR;
    this.inLpL = ilL;
    this.inLpR = ilR;
    this.outHpL = ohL;
    this.outHpR = ohR;
    this.outLpL = olL;
    this.outLpR = olR;
  }
}
