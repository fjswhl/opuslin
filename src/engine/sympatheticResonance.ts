import {
  registerDamperTau,
  UNDAMPED_TREBLE_MIDI,
  type PedalDepthEvent,
} from './performance/playback';
import type { SimpleNote } from './arpeggio';

const MAX_SYMP_SLOTS = 36;

// Harmonically coupled sympathetic string intervals in semitones:
// octave, 12th, 2-oct, 5th, 17th (M3+2oct), 19th, 10th, 4th, 3-oct, major 3rd
const SYMP_INTERVALS = new Map<number, number>([
  [12, 1.0],
  [19, 0.78],
  [24, 0.66],
  [7, 0.54],
  [28, 0.48],
  [31, 0.4],
  [16, 0.38],
  [5, 0.34],
  [36, 0.3],
  [4, 0.28],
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
  const u = Math.max(0, Math.min(1, (midi - 21) / 87));
  return 6.8 * Math.pow(0.22, u); // bass ~6.8 s -> mid ~3.2 s -> treble ~1.5 s
}

interface SympSlot {
  active: boolean;
  midi: number;
  freq: number;
  y1: number;
  y2: number;
  a1: number;
  a2: number;
  g: number;
  tauOpen: number;
  tauDamp: number;
  rOpen: number;
  rDamp: number;
  cosW: number;
  sinW: number;
  amp: number;
  panL: number;
  panR: number;
  damped: boolean;
  age: number;
}

interface SoundboardLine {
  buf: Float32Array;
  idx: number;
  lp: number;
  len: number;
}

/**
 * Click-free Concert-Grand Sympathetic String, Duplex Scale, Mechanical Micro-Acoustics
 * & Spruce Soundboard Engine (Acoustic Physics Engine 2.0).
 *
 * Models seven physical acoustic phenomena directly in stereo Float32 blocks without
 * altering dry note phase or introducing clicks:
 *  1. True cross-string sympathetic resonance across BOTH finger-held AND pedal-sustained
 *     undamped strings (plus naturally undamped top treble F6-C8).
 *  2. Register-aware continuous half-pedaling & re-pedaling (catch-pedaling): bass strings
 *     open earlier and survive rapid flutter-pedal clears (~60-110 ms) while treble strings
 *     damp crisply (~27-45 ms).
 *  3. Physical felt-hammer re-strike damping: re-striking an already-vibrating string smoothly
 *     absorbs excess standing-wave energy over ~2.2 ms hammer contact time with zero clicks.
 *  4. Continuous per-note/active-voice Una Corda (CC67 ∈ [0, 1]) shaping: pitch-aware velvet
 *     upper-harmonic shelf (zero collapse of quiet treble fundamentals), gentle ~18 ms soft-felt
 *     hammer-transient cushion, and subtle 2-string stereo intimacy narrowing.
 *  5. Recording-grade physical mechanical micro-acoustics: click-free 88-damper lift cavity
 *     air bloom (~-42..-46 dB), energy-scaled woody damper-felt return settle on pedal/key lift,
 *     and subtle register-calibrated key-off mechanical settle on quiet/moderate dry releases.
 *  6. Subtle Steinway duplex-scale upper-treble overtone glow.
 *  7. Low-coloration spruce soundboard diffusion (2-stage 145 Hz HP + in-loop low-mud bleed
 *     + warm prime Householder lines) with linear soft-knee wet-bus leveling (zero fuzz on
 *     dense fortissimo pedaled climaxes).
 */
export class SympatheticResonanceEngine {
  private readonly sr: number;
  private readonly maxSlots: number;
  private readonly inputLpAlpha: number;
  private readonly inputHpAlpha: number;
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
  private readonly keyOpenTau = new Float32Array(128);
  private readonly keyDampTau = new Float32Array(128);

  private readonly heldKeys = new Uint8Array(128);
  private readonly pedaledKeys = new Uint8Array(128);
  private readonly stringEnergy = new Float32Array(128);
  private readonly keyUnaCorda = new Float32Array(128);
  private readonly noteOnSample = new Float64Array(128).fill(-1e9);
  private readonly slots: SympSlot[] = [];
  private readonly activeSlots: SympSlot[];
  private readonly bodyLines: SoundboardLine[];

  private heldCount = 0;
  private undampedCount = 0;
  private pedalDepth = 0;
  private tickCounter = 0;
  private bloomEnv = 0;

  // Bridge excitation bandpass state (95 Hz HP .. ~4.4 kHz LP)
  private inputLpL = 0;
  private inputLpR = 0;
  private inputHpL = 0;
  private inputHpR = 0;

  // 2-stage 145 Hz soundboard HP + in-loop low-mud bleed (prevents bass congestion in dense climaxes)
  private bodyHp1L = 0;
  private bodyHp2L = 0;
  private bodyHp1R = 0;
  private bodyHp2R = 0;
  private bodyLoopMean = 0;

  // Linear wet-bus envelope follower (replaces distorting tanh saturation on dense fortissimo climaxes)
  private wetEnv = 0;

  // Smooth continuity tail when stealing or re-strike-damping a ringing slot (zero 1-sample clicks)
  private stealTailL = 0;
  private stealTailR = 0;

  // Duration-adaptive & register-calibrated damper-felt return micro-air + woody damper-stop body
  // (3-pole cascaded ~240 Hz wool-felt LP -> -52..-74 dB in 3.5-9 kHz brilliance band, zero hiss!)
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

  // Continuous per-note/active-voice Una Corda (CC67) state
  private ucTarget = 0;
  private ucEnv = 0;
  private ucTransientEnv = 0;
  private ucLpAlpha: number;
  private ucLpTargetAlpha: number;
  private ucLpL = 0;
  private ucLpR = 0;

  constructor(sr: number, maxSlots = 32) {
    this.sr = sr || 48000;
    this.maxSlots = Math.max(8, Math.min(MAX_SYMP_SLOTS, Math.round(maxSlots)));

    const twoPi = 2.0 * Math.PI;
    this.inputLpAlpha = Math.min(0.82, (twoPi * 4400) / (this.sr + twoPi * 4400));
    this.inputHpAlpha = Math.min(0.15, (twoPi * 95) / (this.sr + twoPi * 95));
    this.bodyHpAlpha = Math.min(0.22, (twoPi * 145) / (this.sr + twoPi * 145));
    this.bodyLoopHpAlpha = Math.min(0.2, (twoPi * 135) / (this.sr + twoPi * 135));
    this.bodyLpAlphaBass = Math.min(0.45, (twoPi * 1480) / (this.sr + twoPi * 1480));
    this.bodyLpAlphaTreble = Math.min(0.6, (twoPi * 2450) / (this.sr + twoPi * 2450));

    const srScale = Math.min(1, 44100 / this.sr);
    this.bloomUpCoeff = 0.0028 * srScale;
    this.bloomDownCoeff = 0.00075 * srScale;
    this.stealDecay = Math.exp(-1.0 / (0.0022 * this.sr)); // ~2.2 ms click-free hammer/steal tail
    this.feltDecay = Math.exp(-1.0 / (0.032 * this.sr)); // ~32 ms muted wool-felt settle
    this.feltAtkCoeff = 1.0 - Math.exp(-1.0 / (0.0045 * this.sr)); // ~4.5 ms click-free felt rise
    this.feltLpAlpha = Math.min(0.12, (twoPi * 240) / (this.sr + twoPi * 240)); // 3-pole 240 Hz wool LP (-60 dB @ 5 kHz)
    this.feltHpAlpha = Math.min(0.06, (twoPi * 75) / (this.sr + twoPi * 75));
    this.thumpAtkCoeff = 1.0 - Math.exp(-1.0 / (0.0035 * this.sr)); // ~3.5 ms soft muted wood-felt rise

    // 88-damper lift cavity air bloom: exact zero at sample 0 -> 28 ms velvet bloom peak -> 72 ms decay
    // 3-pole 260 Hz warm cavity LP removes >2.5 kHz hiss completely (-50..-72 dB in 3.5-9 kHz brilliance band!)
    this.liftFallDecay = Math.exp(-1.0 / (0.072 * this.sr));
    this.liftRiseDecay = Math.exp(-1.0 / (0.014 * this.sr));
    this.liftLpAlpha = Math.min(0.14, (twoPi * 260) / (this.sr + twoPi * 260));
    this.liftHpAlpha = Math.min(0.07, (twoPi * 85) / (this.sr + twoPi * 85));
    const wCav = (twoPi * 115) / this.sr;
    const rCav = Math.exp(-1.0 / (0.036 * this.sr));
    this.liftCavA1 = 2.0 * rCav * Math.cos(wCav);
    this.liftCavA2 = -(rCav * rCav);
    this.liftCavG = (1.0 - rCav) * Math.sin(wCav) * 0.42;

    // Continuous Una Corda smoothers (fast 2.2 ms click-free onset so hammer strikes get full
    // soft-felt shaping immediately; smooth 14 ms release) & default 2.0 kHz velvet shelf corner
    this.ucAtkCoeff = 1.0 - Math.exp(-1.0 / (0.0022 * this.sr));
    this.ucRelCoeff = 1.0 - Math.exp(-1.0 / (0.014 * this.sr));
    this.ucTransientDecay = Math.exp(-1.0 / (0.02 * this.sr));
    const baseUcAlpha = Math.min(0.65, (twoPi * 2000) / (this.sr + twoPi * 2000));
    this.ucLpAlpha = baseUcAlpha;
    this.ucLpTargetAlpha = baseUcAlpha;

    // Linear dynamic wet-bus leveler (8 ms attack, 140 ms release)
    this.wetAtkCoeff = 1.0 - Math.exp(-1.0 / (0.008 * this.sr));
    this.wetRelCoeff = 1.0 - Math.exp(-1.0 / (0.14 * this.sr));

    // Warm ~170 Hz wooden damper-felt settle resonator (unity-normalized peak gain, ~19 ms)
    const wThump = (twoPi * 170) / this.sr;
    const rThump = Math.exp(-1.0 / (0.019 * this.sr));
    this.thumpA1 = 2.0 * rThump * Math.cos(wThump);
    this.thumpA2 = -(rThump * rThump);
    this.thumpG = (1.0 - rThump) * Math.sin(wThump) * 2.2;

    for (let m = 0; m < 128; m++) {
      this.keyOpenTau[m] = openStringDecayTau(m);
      this.keyDampTau[m] = registerDamperTau(m);
    }

    this.activeSlots = new Array<SympSlot>(this.maxSlots);
    const defaultDamp = Math.exp(-1.0 / (0.065 * this.sr));
    for (let i = 0; i < this.maxSlots; i++) {
      this.slots.push({
        active: false,
        midi: -1,
        freq: 440,
        y1: 0,
        y2: 0,
        a1: 0,
        a2: 0,
        g: 0,
        tauOpen: 1.2,
        tauDamp: 0.065,
        rOpen: 0.9995,
        rDamp: defaultDamp,
        cosW: 0,
        sinW: 0,
        amp: 0,
        panL: 0.707,
        panR: 0.707,
        damped: true,
        age: 0,
      });
    }

    // Mutually-prime longer spruce soundboard diffusion lengths (zero short-comb boxiness)
    this.bodyLines = [19.7, 27.1, 35.3, 46.7].map((ms) => {
      const len = Math.max(48, Math.round((ms * this.sr) / 1000));
      return { buf: new Float32Array(len), idx: 0, lp: 0, len };
    });
  }

  reset() {
    this.heldKeys.fill(0);
    this.pedaledKeys.fill(0);
    this.stringEnergy.fill(0);
    this.keyUnaCorda.fill(0);
    this.noteOnSample.fill(-1e9);
    this.heldCount = 0;
    this.undampedCount = 0;
    this.pedalDepth = 0;
    this.bloomEnv = 0;
    this.inputLpL = 0;
    this.inputLpR = 0;
    this.inputHpL = 0;
    this.inputHpR = 0;
    this.bodyHp1L = 0;
    this.bodyHp2L = 0;
    this.bodyHp1R = 0;
    this.bodyHp2R = 0;
    this.bodyLoopMean = 0;
    this.wetEnv = 0;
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
    for (const s of this.slots) {
      s.active = false;
      s.midi = -1;
      s.y1 = 0;
      s.y2 = 0;
      s.damped = true;
    }
    for (const b of this.bodyLines) {
      b.buf.fill(0);
      b.idx = 0;
      b.lp = 0;
    }
  }

  /**
   * Returns continuous damper openness ∈ [0, 1] for `midi` at current `pedalDepth`:
   * bass strings open earlier under partial pedal (floor ~0.10) while upper treble strings
   * require deeper pedal travel (floor ~0.38) before lifting completely clear of the felt.
   */
  private registerOpenness(midi: number, depth = this.pedalDepth): number {
    if (midi >= UNDAMPED_TREBLE_MIDI || this.heldKeys[midi]) return 1.0;
    if (depth <= 0.02) return 0.0;
    if (depth >= 0.94) return 1.0;
    const u = Math.max(0, Math.min(1, (midi - 21) / (UNDAMPED_TREBLE_MIDI - 1 - 21)));
    const floor = 0.1 + 0.28 * u;
    if (depth <= floor) return 0.0;
    return Math.max(0, Math.min(1, (depth - floor) / (0.94 - floor)));
  }

  private applySlotOpenness(s: SympSlot, open: number) {
    if (open >= 0.99) {
      s.damped = false;
      const r = s.rOpen;
      s.a1 = 2.0 * r * s.cosW;
      s.a2 = -(r * r);
      s.g = (1.0 - r) * s.sinW * (1.24 * s.amp);
      return;
    }
    if (open <= 0.04) {
      s.damped = true;
      const r = s.rDamp;
      s.a1 = 2.0 * r * s.cosW;
      s.a2 = -(r * r);
      s.g = 0;
      return;
    }
    // Smooth continuous half-pedal pole interpolation in log-tau domain (zero clicks!)
    s.damped = false;
    const tauEff = s.tauDamp * Math.pow(Math.max(1.01, s.tauOpen / s.tauDamp), open);
    const r = Math.min(0.99988, Math.exp(-1.0 / (tauEff * this.sr)));
    s.a1 = 2.0 * r * s.cosW;
    s.a2 = -(r * r);
    s.g = (1.0 - r) * s.sinW * (1.24 * s.amp * open);
  }

  private recomputeUndampedCount() {
    let count = 0;
    for (let m = 21; m <= 108; m++) {
      if (this.heldKeys[m] || (this.pedaledKeys[m] && this.registerOpenness(m) > 0.15)) count++;
    }
    this.undampedCount = count;
  }

  /**
   * Computes energy-weighted continuous Una Corda target ∈ [0, 1] across all currently active
   * voices AND pitch-aware velvet shelf corner frequency so quiet treble fundamentals (C6..C8)
   * NEVER collapse while upper metallic harmonics still receive smooth soft-felt velvet.
   */
  private recomputeUnaCordaState() {
    let ucSum = 0;
    let wSum = 0;
    let maxUcMidi = 0;
    for (let m = 21; m <= 108; m++) {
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

  private allocateSlot(
    ownerMidi: number,
    targetFreq: number,
    strength: number,
    decayScale = 1.0,
    secondary = false,
  ) {
    if (targetFreq < 36 || targetFreq > Math.min(5400, this.sr * 0.36)) return;
    let slot: SympSlot | null = null;
    for (let i = 0; i < this.maxSlots; i++) {
      const s = this.slots[i];
      if (s.active && s.midi === ownerMidi && Math.abs(s.freq - targetFreq) < 0.25) {
        slot = s;
        break;
      }
    }
    let bestEnergy = 0;
    if (!slot) {
      let bestScore = Infinity;
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (!s.active) {
          slot = s;
          bestEnergy = 0;
          break;
        }
        const energy = Math.abs(s.y1) + Math.abs(s.y2);
        const score = (s.damped ? 0.04 : 1.0) * (energy + 1e-4) - (this.tickCounter - s.age) * 1e-6;
        if (score < bestScore) {
          bestScore = score;
          bestEnergy = energy;
          slot = s;
        }
      }
    }
    if (!slot) return;
    // On dense fast passages, never steal a loudly ringing string just to add a secondary overtone
    const isReuse =
      slot.active && slot.midi === ownerMidi && Math.abs(slot.freq - targetFreq) < 0.25;
    if (!isReuse && slot.active && secondary && !slot.damped && bestEnergy > 0.012) {
      return;
    }

    const w = (2.0 * Math.PI * targetFreq) / this.sr;
    const pitchNorm = Math.max(0, Math.min(1, (ownerMidi - 21) / 87));
    // Realistic modal pickup bandwidth & decay: bass ~1.85 s -> treble ~0.62 s
    // Wide enough (~0.2-0.5 Hz) to lock naturally onto real stretched piano trichord harmonics!
    const tauOpen = Math.max(0.28, (1.85 - 1.23 * pitchNorm) * decayScale);
    const rOpen = Math.min(0.99988, Math.exp(-1.0 / (tauOpen * this.sr)));
    // Pitch-calibrated physical felt damping: copper bass ~165 ms -> treble ~27 ms
    const tauDamp = Math.max(0.022, this.keyDampTau[ownerMidi] ?? 0.065);
    const rDamp = Math.exp(-1.0 / (tauDamp * this.sr));

    if (!isReuse && slot.active) {
      this.stealTailL += slot.y1 * slot.panL;
      this.stealTailR += slot.y1 * slot.panR;
    }

    slot.active = true;
    slot.midi = ownerMidi;
    slot.tauOpen = tauOpen;
    slot.tauDamp = tauDamp;
    slot.rOpen = rOpen;
    slot.rDamp = rDamp;
    slot.amp = Math.min(1.0, isReuse ? Math.max(slot.amp, strength) : strength);
    slot.age = ++this.tickCounter;
    if (!isReuse) {
      slot.freq = targetFreq;
      slot.cosW = Math.cos(w);
      slot.sinW = Math.sin(w);
      slot.y1 = 0;
      slot.y2 = 0;
    }

    // Natural pianist-perspective stereo placement (bass left -> treble right)
    const pan = Math.max(-0.88, Math.min(0.88, (ownerMidi - 60) / 38));
    const angle = (pan + 1.0) * 0.25 * Math.PI;
    slot.panL = Math.cos(angle);
    slot.panR = Math.sin(angle);

    this.applySlotOpenness(slot, this.registerOpenness(ownerMidi));
  }

  private dampKeySlots(midi: number) {
    const open = this.registerOpenness(midi);
    for (let i = 0; i < this.maxSlots; i++) {
      const s = this.slots[i];
      if (s.active && s.midi === midi) {
        this.applySlotOpenness(s, open);
      }
    }
  }

  noteOn(midi: number, vel: number, unaCorda: number | boolean = 0) {
    if (midi < 21 || midi > 108) return;
    const ucDepth = normalizeUnaCorda(unaCorda);
    const dtSinceStrike = (this.sampleClock - this.noteOnSample[midi]) / this.sr;
    const isReStrike =
      dtSinceStrike > 0.005 && dtSinceStrike < 0.45 && this.stringEnergy[midi] > 0.14;

    // Physical felt-hammer re-strike damping: when a hammer hits an already-vibrating string,
    // its ~2.2 ms felt contact absorbs excess prior standing-wave energy cleanly without clicks!
    if (isReStrike) {
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (s.active && s.midi === midi) {
          const absorbed = s.y1 * 0.55;
          this.stealTailL += absorbed * s.panL;
          this.stealTailR += absorbed * s.panR;
          s.y1 *= 0.45;
          s.y2 *= 0.45;
        }
      }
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

    const velFactor = Math.max(0.16, Math.min(1.0, vel / 108));
    this.stringEnergy[midi] = Math.max(
      this.stringEnergy[midi] * (isReStrike ? 0.5 : 1.0),
      velFactor,
    );
    this.noteOnSample[midi] = this.sampleClock;
    this.keyUnaCorda[midi] = ucDepth;
    if (ucDepth > 0.02) {
      // Gentle ~18 ms soft-felt hammer-transient cushion for Una Corda strikes
      this.ucTransientEnv = Math.min(
        1.0,
        Math.max(this.ucTransientEnv, ucDepth * (0.65 + 0.35 * velFactor)),
      );
    }
    this.recomputeUnaCordaState();

    // Ensure any existing slots owned by this key immediately open as the finger holds the damper up
    this.dampKeySlots(midi);

    // 1. Cross-string sympathetic coupling across ALL currently open strings
    //    (both finger-held AND register-open pedal-sustained strings — crucial for Chopin/Debussy!)
    let coupledCount = 0;
    for (let u = 21; u <= 108; u++) {
      if (u === midi) continue;
      const openU = this.heldKeys[u] ? 1.0 : this.pedaledKeys[u] ? this.registerOpenness(u) : 0.0;
      if (openU < 0.18) continue;
      const weight = SYMP_INTERVALS.get(Math.abs(u - midi));
      if (!weight) continue;
      const sharedFreq = u > midi ? pianoPartialFreq(u, 1) : pianoPartialFreq(midi, 1);
      const receiverBoost = this.heldKeys[u] ? 1.0 : 0.85;
      this.allocateSlot(u, sharedFreq, weight * velFactor * receiverBoost);
      if (u < midi && midi - u === 12) {
        this.allocateSlot(u, pianoPartialFreq(u, 2), 0.72 * velFactor * receiverBoost, 1.0, true);
      }
      if (++coupledCount >= 5) break;
    }

    // 2. Sustain-pedal open-harp overtones & Steinway Duplex Scale aliquot shimmer
    const harpOpen = Math.max(this.pedalDepth, this.undampedCount >= 2 ? 0.58 : 0);
    if (harpOpen >= 0.22) {
      const ucDuplexScale = 1.0 - 0.24 * ucDepth;
      if (midi + 12 <= 104) {
        this.allocateSlot(
          midi,
          pianoPartialFreq(midi, 2),
          0.54 * velFactor * harpOpen * ucDuplexScale,
          1.0,
          true,
        );
      }
      if (midi + 19 <= 106 && midi >= 31) {
        this.allocateSlot(
          midi,
          pianoPartialFreq(midi, 3),
          0.34 * velFactor * harpOpen * ucDuplexScale,
          0.92,
          true,
        );
      }
      if (midi - 12 >= 24 && midi <= 78) {
        this.allocateSlot(
          midi - 12,
          pianoPartialFreq(midi, 1),
          0.42 * velFactor * harpOpen,
          1.0,
          true,
        );
      }
      // Subtle duplex-scale upper-treble aliquot halo (Steinway front/rear duplex strings)
      if (this.pedalDepth >= 0.35 && midi >= 60 && midi <= 92) {
        this.allocateSlot(
          midi,
          pianoPartialFreq(midi, 2),
          0.3 * velFactor * this.pedalDepth * ucDuplexScale,
          0.72,
          true,
        );
      }
    }
  }

  /**
   * When a real key-off damper micro-sample bank (`KeyOffReleaseBankPlayer`) is loaded in the
   * synth worker, suppresses redundant synthetic white-noise key-off puffs on dry releases while
   * retaining 88-damper lift cavity air bloom and full-rail woody damper-return body.
   */
  setExternalReleaseBankActive(active: boolean) {
    this.externalReleaseBankActive = Boolean(active);
  }

  /**
   * Returns current physical release metrics for `midi` (`energy`, `freshness`, `openness`)
   * so `KeyOffReleaseBankPlayer` scales real damper-contact micro-samples identically to the
   * string's live vibrational state. Call immediately before `noteOff(midi)`.
   */
  getKeyReleaseInfo(midi: number): { energy: number; freshness: number; openness: number } {
    if (midi < 21 || midi > 108) return { energy: 0, freshness: 0, openness: 1 };
    const energy = this.stringEnergy[midi];
    const holdSec = Math.max(0.01, (this.sampleClock - this.noteOnSample[midi]) / this.sr);
    const freshness = Math.exp(-holdSec / Math.max(0.55, this.keyOpenTau[midi] * 0.72));
    const openness = this.registerOpenness(midi);
    return { energy, freshness, openness };
  }

  /**
   * Collects up to `maxKeys` highest-energy pedaled strings that will transition from open to
   * damped when the sustain pedal lowers from current `pedalDepth` to `nextDepth`, enabling
   * realistic multi-string damper-contact release triggers on pedal lift.
   */
  collectPedalReleaseKeys(
    nextDepthIn: number,
    maxKeys = 3,
  ): Array<{ midi: number; energy: number; freshness: number; openness: number }> {
    const nextDepth = Math.max(0, Math.min(1, nextDepthIn));
    if (this.pedalDepth < 0.36 || nextDepth >= 0.22) return [];
    const hits: Array<{ midi: number; energy: number; freshness: number; openness: number }> = [];
    for (let m = 21; m < UNDAMPED_TREBLE_MIDI; m++) {
      if (this.heldKeys[m] || !this.pedaledKeys[m]) continue;
      const energy = this.stringEnergy[m];
      if (energy <= 0.1) continue;
      if (
        this.registerOpenness(m, this.pedalDepth) >= 0.18 &&
        this.registerOpenness(m, nextDepth) < 0.14
      ) {
        const holdSec = Math.max(0.01, (this.sampleClock - this.noteOnSample[m]) / this.sr);
        const freshness = Math.exp(-holdSec / Math.max(0.55, this.keyOpenTau[m] * 0.72));
        hits.push({ midi: m, energy, freshness, openness: this.registerOpenness(m, nextDepth) });
      }
    }
    if (hits.length <= maxKeys) return hits;
    hits.sort((a, b) => b.energy - a.energy);
    return hits.slice(0, maxKeys);
  }

  noteOff(midi: number, _unaCorda: number | boolean = 0) {
    if (midi < 21 || midi > 108) return;
    if (this.heldKeys[midi]) {
      this.heldKeys[midi] = 0;
      this.heldCount = Math.max(0, this.heldCount - 1);
    }

    // Concert-grand top treble (F6 / MIDI 89+) has no physical felt dampers
    if (midi >= UNDAMPED_TREBLE_MIDI) {
      this.pedaledKeys[midi] = 1;
      this.recomputeUnaCordaState();
      return;
    }

    const open = this.registerOpenness(midi);
    // Under full or deep half-pedal for this register, string stays open/partially coupled!
    if (open >= 0.2) {
      this.pedaledKeys[midi] = 1;
      this.dampKeySlots(midi);
      this.recomputeUndampedCount();
      this.recomputeUnaCordaState();
      return;
    }

    // Dry (or light-pedal-damped) key release: clear key's active Una Corda state while keeping
    // stringEnergy decaying along physical tauDamp so syncopated pedal press within ~40-100 ms catches bass!
    this.keyUnaCorda[midi] = 0;
    this.pedaledKeys[midi] = 1;
    const energy = this.stringEnergy[midi];
    const holdSec = Math.max(0.01, (this.sampleClock - this.noteOnSample[midi]) / this.sr);
    const minFeltGap = Math.round(0.065 * this.sr); // rate-limit damper-air on fast runs so staccato never hisses
    if (
      !this.externalReleaseBankActive &&
      energy >= 0.08 &&
      this.sampleClock - this.lastKeyOffFeltSample >= minFeltGap
    ) {
      this.lastKeyOffFeltSample = this.sampleClock;
      const pitchNorm = Math.max(0, Math.min(1, (midi - 21) / 68));
      // Duration-adaptive freshness: short energetic notes have higher remaining string swing
      // (warmer felt contact), whereas long-decayed notes release silently; quiet/moderate dry
      // releases still get tasteful register-calibrated key-off mechanical settle.
      const freshness = Math.exp(-holdSec / Math.max(0.55, this.keyOpenTau[midi] * 0.72));
      const contactStrength = energy * (0.35 + 0.65 * freshness) * (1.0 - open);
      const keyOffFelt = 0.004 * (1.2 - 0.68 * pitchNorm) * contactStrength;
      this.feltEnv = Math.min(0.011, this.feltEnv + keyOffFelt);

      // Register-calibrated pianist-perspective stereo placement for dry key-off settle
      const pan = Math.max(-0.65, Math.min(0.65, (midi - 60) / 48));
      const panAngle = (pan + 1.0) * 0.25 * Math.PI;
      this.feltPanL = Math.cos(panAngle);
      this.feltPanR = Math.sin(panAngle);

      // Whisper-soft woody damper-stop body (~170 Hz, fed by 3-pole 240 Hz LP) only on energetic bass/tenor releases
      if (midi <= 68 && contactStrength >= 0.24) {
        this.thumpEnv = Math.min(
          0.008,
          this.thumpEnv + 0.0024 * (1.1 - 0.78 * pitchNorm) * contactStrength,
        );
      }
    }
    this.dampKeySlots(midi);
    this.recomputeUndampedCount();
    this.recomputeUnaCordaState();
  }

  /**
   * Binary sustain-pedal convenience wrapper (delegates to continuous `setPedalDepth`).
   */
  setPedal(down: boolean) {
    this.setPedalDepth(down ? 1.0 : 0.0);
  }

  /**
   * Continuous register-aware half-pedal & re-pedaling (catch-pedaling) controller (`depth ∈ [0, 1]`).
   */
  setPedalDepth(depthIn: number) {
    const depth = Math.max(0, Math.min(1, depthIn));
    const prevDepth = this.pedalDepth;
    this.pedalDepth = depth;

    // 1. Rising pedal: lift damper rail -> finger-held strings bloom, still-vibrating recently
    //    released bass/tenor strings are seamlessly RE-CAUGHT, AND lifting all 68 felt dampers
    //    produces a subtle, click-free 88-damper cavity air bloom (~-42..-46 dB)!
    if (depth > prevDepth + 0.04) {
      let bloomed = 0;
      let caughtCount = 0;
      for (let m = 21; m <= 108; m++) {
        const open = this.registerOpenness(m, depth);
        if (open < 0.2) continue;
        if (this.heldKeys[m]) {
          this.pedaledKeys[m] = 1;
          const e = Math.max(0.25, this.stringEnergy[m]);
          if (m + 12 <= 104 && bloomed < 5 && prevDepth < 0.35 && depth >= 0.42) {
            this.allocateSlot(m, pianoPartialFreq(m, 2), 0.36 * e * depth);
            bloomed++;
          }
        } else if (this.stringEnergy[m] >= 0.16) {
          // Physical catch-pedal / flutter-pedal survival!
          this.pedaledKeys[m] = 1;
          caughtCount++;
        }
      }
      // Smoothly re-open all active slots according to each register's new openness (zero clicks!)
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (s.active && s.midi >= 21 && s.midi < UNDAMPED_TREBLE_MIDI && !this.heldKeys[s.midi]) {
          if (this.pedaledKeys[s.midi] || this.stringEnergy[s.midi] >= 0.16) {
            this.applySlotOpenness(s, this.registerOpenness(s.midi, depth));
          }
        }
      }
      this.recomputeUndampedCount();
      this.recomputeUnaCordaState();

      // Soft 88-damper lift cavity air bloom when sustain pedal engages from low -> high depth
      // (sub-300 Hz warm spruce-box breath ~-60..-64 dBFS mastered; zero hiss; rate-limited >= 120 ms!)
      const minLiftGap = Math.round(0.12 * this.sr);
      if (
        prevDepth < 0.28 &&
        depth >= 0.42 &&
        this.sampleClock - this.lastPedalLiftSample >= minLiftGap
      ) {
        this.lastPedalLiftSample = this.sampleClock;
        const liftDelta = Math.min(1.0, (depth - prevDepth) / 0.75);
        const harpBoost = 1.0 + 0.2 * Math.min(1.0, (this.undampedCount + caughtCount) / 4);
        const liftAmp = Math.min(0.036, 0.028 * liftDelta * harpBoost);
        // Add identically to liftFall & liftRise -> liftEnv = liftFall - liftRise stays 0 at t=0 (strictly click-free!)
        this.liftFall = Math.min(0.042, this.liftFall + liftAmp);
        this.liftRise = Math.min(0.042, this.liftRise + liftAmp);
      }
      return;
    }

    // 2. Lowering pedal (half-pedal transition or lift): register-aware continuous damping!
    if (depth < prevDepth - 0.02) {
      let dampedEnergySum = 0;
      let dampedNow = 0;
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (!s.active || s.midi < 21 || s.midi >= UNDAMPED_TREBLE_MIDI || this.heldKeys[s.midi])
          continue;
        const wasOpen = !s.damped;
        const nextOpen = this.registerOpenness(s.midi, depth);
        this.applySlotOpenness(s, nextOpen);
        if (wasOpen && nextOpen < 0.12) {
          dampedNow++;
          dampedEnergySum += this.stringEnergy[s.midi];
        }
      }
      // Also account for pedaled strings whose energy is still ringing even without a modal slot
      let keyDampedCount = 0;
      let keyDampedEnergy = 0;
      for (let m = 21; m < UNDAMPED_TREBLE_MIDI; m++) {
        if (this.heldKeys[m] || !this.pedaledKeys[m]) continue;
        const e = this.stringEnergy[m];
        if (e <= 0.08) continue;
        if (this.registerOpenness(m, prevDepth) >= 0.18 && this.registerOpenness(m, depth) < 0.14) {
          keyDampedCount++;
          keyDampedEnergy += e;
        }
      }
      const totalDampedCount = Math.max(dampedNow, keyDampedCount);
      const totalDampedEnergy = Math.max(dampedEnergySum, keyDampedEnergy);

      // Note: Do NOT instantly zero `pedaledKeys[m]` or `stringEnergy[m]` when lowering pedal!
      // Letting `mixInto()` decay `stringEnergy[m]` along real physical `tauDamp[m]` (bass 145 ms,
      // treble 27 ms) is what makes true flutter-pedal bass retention vs treble clearing work!
      this.recomputeUndampedCount();
      this.recomputeUnaCordaState();

      // Energy-scaled woody damper-felt return settle when pedal releases resonant strings
      if (prevDepth >= 0.36 && depth < 0.22 && totalDampedCount >= 1 && totalDampedEnergy > 0.14) {
        const dropDelta = Math.min(1.0, (prevDepth - depth) / 0.85);
        const eNorm = Math.min(1.6, totalDampedEnergy * 0.38);
        this.feltEnv = Math.min(0.016, this.feltEnv + (0.0044 + 0.0052 * eNorm) * dropDelta);
        this.thumpEnv = Math.min(0.01, this.thumpEnv + (0.002 + 0.0028 * eNorm) * dropDelta);
        // Heavier bass dampers bias full damper-rail drop slightly left of center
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
   * Adds wet sympathetic string + spruce soundboard resonance + continuous Una Corda shaping
   * + recording-grade mechanical micro-acoustics directly into dry stereo block [bufL, bufR].
   */
  mixInto(bufL: Float32Array, bufR: Float32Array, n: number, amount: number) {
    this.sampleClock += n;
    const resEnabled = amount > 0.001;
    if (!resEnabled && !this.hasActiveProcessing) return;

    // Physical per-register string energy decay:
    // - Open/held strings decay slowly (~6.8 s bass -> ~1.5 s treble)
    // - Half-pedaled strings decay continuously between tauDamp and tauOpen
    // - Damped unheld strings decay at exact register felt-stop rate (bass ~145 ms -> treble ~27 ms),
    //   naturally enabling flutter-pedal bass catch while clearing treble strings!
    const dtBlock = n / this.sr;
    let clearedAny = false;
    for (let m = 21; m <= 108; m++) {
      const e = this.stringEnergy[m];
      if (e <= 1e-3) {
        if (e !== 0) this.stringEnergy[m] = 0;
        if (!this.heldKeys[m] && m < UNDAMPED_TREBLE_MIDI && this.pedaledKeys[m]) {
          this.pedaledKeys[m] = 0;
          this.keyUnaCorda[m] = 0;
          clearedAny = true;
        }
        continue;
      }
      const open = this.registerOpenness(m);
      const tauOpen = this.keyOpenTau[m];
      const tauDamp = this.keyDampTau[m];
      const tau =
        open >= 0.99
          ? tauOpen
          : open <= 0.04
            ? tauDamp
            : tauDamp * Math.pow(tauOpen / tauDamp, open);
      const nextE = e * Math.exp(-dtBlock / tau);
      if (nextE < 0.04 && !this.heldKeys[m] && m < UNDAMPED_TREBLE_MIDI && open < 0.12) {
        this.stringEnergy[m] = 0;
        if (this.pedaledKeys[m]) {
          this.pedaledKeys[m] = 0;
          this.keyUnaCorda[m] = 0;
          clearedAny = true;
        }
      } else {
        this.stringEnergy[m] = nextE;
      }
    }
    if (clearedAny) {
      this.recomputeUndampedCount();
      this.recomputeUnaCordaState();
    }

    // Smoothly glide pitch-aware Una Corda velvet shelf corner per block (~6 ms, zero clicks)
    const ucAlphaStep = Math.min(1.0, dtBlock / 0.006);
    this.ucLpAlpha += ucAlphaStep * (this.ucLpTargetAlpha - this.ucLpAlpha);

    const targetBloom =
      0.92 * this.pedalDepth +
      Math.min(0.18, this.undampedCount * 0.025) * this.pedalDepth +
      (1.0 - this.pedalDepth) * Math.min(0.55, this.heldCount * 0.11);
    const bloomCoeff = targetBloom > this.bloomEnv ? this.bloomUpCoeff : this.bloomDownCoeff;

    let activeCount = 0;
    const activeSlots = this.activeSlots;
    if (resEnabled) {
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (!s.active) continue;
        if (s.damped && Math.abs(s.y1) + Math.abs(s.y2) < 1e-6) {
          s.active = false;
          s.y1 = 0;
          s.y2 = 0;
          continue;
        }
        activeSlots[activeCount++] = s;
      }
    }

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

    const inLpA = this.inputLpAlpha;
    const inHpA = this.inputHpAlpha;
    const bHpA = this.bodyHpAlpha;
    const bLoopHpA = this.bodyLoopHpAlpha;
    const bLpBass = this.bodyLpAlphaBass;
    const bLpTreb = this.bodyLpAlphaTreble;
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
    const wAtk = this.wetAtkCoeff;
    const wRel = this.wetRelCoeff;
    const bodyPolyNorm = 1.0 / Math.sqrt(1.0 + Math.max(0, this.undampedCount - 6) * 0.055);
    const resScale = 1.45 / Math.sqrt(1.0 + activeCount * 0.09);

    let bloomEnv = this.bloomEnv;
    let stL = this.stealTailL;
    let stR = this.stealTailR;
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
    let inHpL = this.inputHpL;
    let inHpR = this.inputHpR;
    let bHp1L = this.bodyHp1L;
    let bHp2L = this.bodyHp2L;
    let bHp1R = this.bodyHp1R;
    let bHp2R = this.bodyHp2R;
    let bLoopMean = this.bodyLoopMean;
    let wEnv = this.wetEnv;

    for (let i = 0; i < n; i++) {
      let xL = bufL[i];
      let xR = bufR[i];

      // 1. Continuous linear audio-domain Una Corda shaping:
      //    - Pitch-aware upper-harmonic velvet shelf (zero collapse of quiet treble fundamentals)
      //    - Gentle ~20 ms hammer-transient soft-felt cushion on soft-pedaled strikes
      //    - Subtle 2-string stereo intimacy narrowing (preserves 100% mono Mid energy)
      ucE += (ucTarget > ucE ? ucAtk : ucRel) * (ucTarget - ucE);
      if (ucTr > 1e-5) {
        ucTr *= ucTrDec;
      } else {
        ucTr = 0;
      }
      if (ucE > 0.0015 || ucTr > 0.002) {
        ucL += ucA * (xL - ucL);
        ucR += ucA * (xR - ucR);
        const blend = Math.min(0.68, 0.38 * ucE + 0.26 * ucTr);
        const trim = 1.0 - 0.11 * ucE - 0.055 * ucTr;
        const yL = (xL + blend * (ucL - xL)) * trim;
        const yR = (xR + blend * (ucR - xR)) * trim;
        const widthTrim = 0.07 * ucE; // narrows Side by up to 14% at full Una Corda (2-string focus)
        xL = yL + widthTrim * (yR - yL);
        xR = yR + widthTrim * (yL - yR);
      } else {
        ucL = xL;
        ucR = xR;
      }

      // 2. Recording-grade click-free mechanical micro-acoustics:
      //    (a) 88-damper lift cavity air bloom (~-42..-46 dB, smooth 2-pole rise/decay)
      //    (b) Energy-scaled woody damper-felt return settle & quiet dry key-off micro-detail
      let mechL = 0;
      let mechR = 0;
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
          // 3-pole 240 Hz wool-felt LP + 75 Hz HP: warm muffled wool touch, -60 dB @ 5 kHz (zero hiss!)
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
          // 3-pole 260 Hz warm cavity LP + 85 Hz HP: sub-350 Hz spruce-box breath, zero >2.5 kHz hiss!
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

      if (!resEnabled) {
        bufL[i] = xL + mechL;
        bufR[i] = xR + mechR;
        continue;
      }

      // 3. Band-limited bridge excitation (95 Hz HP .. 4.4 kHz LP) for tuned modal strings
      inHpL += inHpA * (xL - inHpL);
      inHpR += inHpA * (xR - inHpR);
      inLpL += inLpA * (xL - inHpL - inLpL);
      inLpR += inLpA * (xR - inHpR - inLpR);
      const exc = 0.5 * (inLpL + inLpR);

      let resL = 0;
      let resR = 0;
      for (let k = 0; k < activeCount; k++) {
        const s = activeSlots[k];
        const y1 = s.y1;
        const y = s.g * exc + s.a1 * y1 + s.a2 * s.y2;
        s.y2 = y1;
        s.y1 = y;
        resL += y * s.panL;
        resR += y * s.panR;
      }

      if (stL > 1e-7 || stL < -1e-7 || stR > 1e-7 || stR < -1e-7) {
        stL *= sDec;
        stR *= sDec;
        resL += stL;
        resR += stR;
      } else {
        stL = 0;
        stR = 0;
      }

      // 4. Low-coloration spruce soundboard diffuser:
      //    2-stage 145 Hz HP (12 dB/oct) + in-loop low-mud bleed + prime Householder FDN
      //    keeps dense pedaled climaxes (Chopin Op.25/1, Clair de Lune) warm, luminous, and clear.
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

      const fb = 0.28 + 0.22 * (bloomEnv > 1.0 ? 1.0 : bloomEnv);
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

      const bodyGain = 0.148 * bloomEnv * bodyPolyNorm * (1.0 - 0.12 * ucE);
      const bodyL = (b0Lp + b1Lp - 0.72 * b3Lp) * bodyGain;
      const bodyR = (b2Lp + b3Lp - 0.72 * b1Lp) * bodyGain;

      // 5. Linear soft-knee wet-bus leveling (zero odd-harmonic fuzz on dense fortissimo climaxes!)
      const rawWetL = resL * resScale + bodyL;
      const rawWetR = resR * resScale + bodyR;
      const aWL = rawWetL < 0 ? -rawWetL : rawWetL;
      const aWR = rawWetR < 0 ? -rawWetR : rawWetR;
      const wPeak = aWL > aWR ? aWL : aWR;
      wEnv += (wPeak > wEnv ? wAtk : wRel) * (wPeak - wEnv);
      const wetLim = wEnv > 0.24 ? 0.24 / (0.24 + (wEnv - 0.24) * 0.72) : 1.0;

      // Ultra-high transparent belt-and-suspenders guard (1.8 linear -> 99.95% linear at normal levels)
      const wetL = 1.8 * fastTanh((rawWetL * wetLim) / 1.8) * amount;
      const wetR = 1.8 * fastTanh((rawWetR * wetLim) / 1.8) * amount;
      bufL[i] = xL + wetL + mechL;
      bufR[i] = xR + wetR + mechR;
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
    this.inputHpL = inHpL;
    this.inputHpR = inHpR;
    this.bodyHp1L = bHp1L;
    this.bodyHp2L = bHp2L;
    this.bodyHp1R = bHp1R;
    this.bodyHp2R = bHp2R;
    this.bodyLoopMean = bLoopMean;
    this.wetEnv = wEnv;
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
    maxSlots = MAX_SYMP_SLOTS,
    blockSize = 128,
    yieldEveryBlocks = 512,
    onYield = defaultYieldToEventLoop,
  } = options;

  if (resonanceAmount <= 0.001 || totalSamples <= 0) return;

  const events = buildOfflineResonanceEvents(notes, pedalEvents, sampleRate, leadInSec);
  const engine = new SympatheticResonanceEngine(sampleRate, maxSlots);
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
// Acoustic Engine 3.0: Real Key-Off Damper Micro-Sample Bank Player
// =========================================================================

export interface ReleaseSampleZone {
  midi: number;
  minKey: number;
  maxKey: number;
  offset: number;
  length: number;
  gain?: number;
}

export interface ReleaseBankPayload {
  sampleRate: number;
  pcm?: Float32Array;
  left?: Float32Array;
  right?: Float32Array;
  zones: readonly ReleaseSampleZone[];
  gain?: number;
}

interface ActiveReleaseVoice {
  active: boolean;
  offset: number;
  end: number;
  pos: number;
  step: number;
  gainL: number;
  gainR: number;
  sampleIdx: number;
  fadeInSamples: number;
  fadeOutStartPos: number;
  fadeOutInvLen: number;
  age: number;
}

const MAX_RELEASE_VOICES = 16;

/**
 * Zero-allocation, click-free key-off damper-contact micro-sample player (`setReleaseBank`).
 * Plays real short felt-on-string damper release recordings (e.g. Salamander v3 CC BY 3.0 `rel`
 * clips) on dry and pedal-release `noteOff`, scaled by live string energy & hold freshness with
 * automatic linear resampling (`32 kHz -> 44.1/48 kHz`), pianist-perspective stereo panning,
 * 3 ms cosine fade-in, 8 ms cosine fade-out, and 2 ms steal-tail anti-click protection.
 */
export class KeyOffReleaseBankPlayer {
  private readonly sr: number;
  private readonly fadeInSamples: number;
  private readonly stealDecay: number;
  private readonly minKeyGapSamples: number;
  private readonly lastKeyTriggerSample = new Float64Array(128).fill(-1e9);
  private readonly zoneByKey: Array<ReleaseSampleZone | null> = new Array(128).fill(null);
  private readonly voices: ActiveReleaseVoice[] = [];

  private bankSr = 48000;
  private pcmMono: Float32Array | null = null;
  private pcmLeft: Float32Array | null = null;
  private pcmRight: Float32Array | null = null;
  private masterGain = 1.0;
  private activeCount = 0;
  private sampleClock = 0;
  private ageCounter = 0;
  private stealTailL = 0;
  private stealTailR = 0;

  constructor(sampleRate: number) {
    this.sr = sampleRate || 48000;
    this.fadeInSamples = Math.max(16, Math.round(0.003 * this.sr)); // 3 ms click-free onset
    this.stealDecay = Math.exp(-1.0 / (0.002 * this.sr)); // 2 ms smooth steal tail
    this.minKeyGapSamples = Math.round(0.032 * this.sr); // 32 ms per-key rate limit
    for (let i = 0; i < MAX_RELEASE_VOICES; i++) {
      this.voices.push({
        active: false,
        offset: 0,
        end: 0,
        pos: 0,
        step: 1,
        gainL: 0,
        gainR: 0,
        sampleIdx: 0,
        fadeInSamples: this.fadeInSamples,
        fadeOutStartPos: 0,
        fadeOutInvLen: 0,
        age: 0,
      });
    }
  }

  get ready(): boolean {
    return Boolean(this.pcmMono || (this.pcmLeft && this.pcmRight));
  }

  get hasActiveVoices(): boolean {
    return (
      this.activeCount > 0 || Math.abs(this.stealTailL) > 1e-7 || Math.abs(this.stealTailR) > 1e-7
    );
  }

  setBank(payload: ReleaseBankPayload | null): void {
    this.reset();
    this.zoneByKey.fill(null);
    this.pcmMono = null;
    this.pcmLeft = null;
    this.pcmRight = null;
    this.masterGain = 1.0;
    if (!payload || !Array.isArray(payload.zones) || payload.zones.length === 0) return;

    const hasStereo = Boolean(
      payload.left && payload.right && payload.left.length > 0 && payload.right.length > 0,
    );
    const hasMono = Boolean(payload.pcm && payload.pcm.length > 0);
    if (!hasStereo && !hasMono) return;

    const atlasLen = hasStereo
      ? Math.min(payload.left!.length, payload.right!.length)
      : payload.pcm!.length;
    this.bankSr = payload.sampleRate > 0 ? payload.sampleRate : this.sr;
    this.masterGain = Number.isFinite(payload.gain) ? Math.max(0, Math.min(4, payload.gain!)) : 1.0;
    if (hasStereo) {
      this.pcmLeft = payload.left!;
      this.pcmRight = payload.right!;
    } else {
      this.pcmMono = payload.pcm!;
    }

    let validZones = 0;
    for (const z of payload.zones) {
      if (!z || z.length < 16 || z.offset < 0 || z.offset + z.length > atlasLen) continue;
      const lo = Math.max(21, Math.min(UNDAMPED_TREBLE_MIDI - 1, Math.round(z.minKey)));
      const hi = Math.max(lo, Math.min(UNDAMPED_TREBLE_MIDI - 1, Math.round(z.maxKey)));
      for (let k = lo; k <= hi; k++) {
        this.zoneByKey[k] = z;
      }
      validZones++;
    }
    if (validZones === 0) {
      this.pcmMono = null;
      this.pcmLeft = null;
      this.pcmRight = null;
    }
  }

  reset(): void {
    for (const v of this.voices) v.active = false;
    this.activeCount = 0;
    this.sampleClock = 0;
    this.ageCounter = 0;
    this.stealTailL = 0;
    this.stealTailR = 0;
    this.lastKeyTriggerSample.fill(-1e9);
  }

  triggerKeyOff(
    midi: number,
    energy: number,
    freshness: number,
    damperOpenness: number,
    isPedalRelease = false,
  ): boolean {
    if (!this.ready || midi < 21 || midi >= UNDAMPED_TREBLE_MIDI) return false;
    if (energy < 0.08 || damperOpenness >= 0.25) return false;
    if (this.sampleClock - this.lastKeyTriggerSample[midi] < this.minKeyGapSamples) return false;

    const zone = this.zoneByKey[midi];
    if (!zone) return false;

    this.lastKeyTriggerSample[midi] = this.sampleClock;
    const contact =
      Math.max(0, Math.min(1.15, energy)) *
      (0.35 + 0.65 * Math.max(0, Math.min(1, freshness))) *
      (1.0 - Math.max(0, Math.min(1, damperOpenness)));
    const polyScale = 1.0 / Math.sqrt(1.0 + this.activeCount * 0.55);
    const baseGain = isPedalRelease ? 0.11 : 0.145;
    const zoneGain = zone.gain !== undefined && Number.isFinite(zone.gain) ? zone.gain : 1.0;
    const gain = Math.min(0.26, baseGain * contact * zoneGain * this.masterGain * polyScale);
    if (gain <= 1e-4) return false;

    // Pick free voice or steal oldest voice with smooth continuity tail
    let slot: ActiveReleaseVoice | null = null;
    let oldestAge = Infinity;
    for (let i = 0; i < MAX_RELEASE_VOICES; i++) {
      const v = this.voices[i];
      if (!v.active) {
        slot = v;
        break;
      }
      if (v.age < oldestAge) {
        oldestAge = v.age;
        slot = v;
      }
    }
    if (!slot) return false;

    if (slot.active) {
      // Capture current sample into 2 ms steal tail to eliminate any discontinuity click
      const idx = Math.min(slot.end - 1, Math.floor(slot.pos));
      if (this.pcmMono) {
        const s = this.pcmMono[idx];
        this.stealTailL += s * slot.gainL;
        this.stealTailR += s * slot.gainR;
      } else if (this.pcmLeft && this.pcmRight) {
        this.stealTailL += this.pcmLeft[idx] * slot.gainL;
        this.stealTailR += this.pcmRight[idx] * slot.gainR;
      }
    } else {
      this.activeCount++;
    }

    // Subtle organic ±1-semitone pitch scaling across minor-third zone neighbors + exact sr ratio
    const semiRatio = Math.max(0.92, Math.min(1.09, Math.pow(2, (midi - zone.midi) / 12)));
    const step = (this.bankSr / this.sr) * semiRatio;
    const fadeOutBankSamples = Math.min(zone.length * 0.35, Math.max(16, 0.008 * this.bankSr));

    if (this.pcmMono) {
      const pan = Math.max(-0.65, Math.min(0.65, (midi - 60) / 48));
      const angle = (pan + 1.0) * 0.25 * Math.PI;
      slot.gainL = gain * Math.cos(angle);
      slot.gainR = gain * Math.sin(angle);
    } else {
      slot.gainL = gain;
      slot.gainR = gain;
    }

    slot.active = true;
    slot.offset = zone.offset;
    slot.end = zone.offset + zone.length;
    slot.pos = zone.offset;
    slot.step = step;
    slot.sampleIdx = 0;
    slot.fadeInSamples = this.fadeInSamples;
    slot.fadeOutStartPos = slot.end - fadeOutBankSamples;
    slot.fadeOutInvLen = fadeOutBankSamples > 0 ? 1.0 / fadeOutBankSamples : 0;
    slot.age = ++this.ageCounter;
    return true;
  }

  mixInto(bufL: Float32Array, bufR: Float32Array, frames: number): void {
    this.sampleClock += frames;
    if (!this.hasActiveVoices) return;

    const mono = this.pcmMono;
    const stereoL = this.pcmLeft;
    const stereoR = this.pcmRight;
    if (!mono && (!stereoL || !stereoR)) return;

    let stL = this.stealTailL;
    let stR = this.stealTailR;
    const sDec = this.stealDecay;
    const hasSteal = Math.abs(stL) > 1e-7 || Math.abs(stR) > 1e-7;
    if (hasSteal) {
      for (let i = 0; i < frames; i++) {
        stL *= sDec;
        stR *= sDec;
        bufL[i] += stL;
        bufR[i] += stR;
      }
      this.stealTailL = Math.abs(stL) > 1e-7 ? stL : 0;
      this.stealTailR = Math.abs(stR) > 1e-7 ? stR : 0;
    }

    for (let k = 0; k < MAX_RELEASE_VOICES; k++) {
      const v = this.voices[k];
      if (!v.active) continue;
      let pos = v.pos;
      const end = v.end;
      const lastValid = end - 1;
      const step = v.step;
      const gL = v.gainL;
      const gR = v.gainR;
      const fadeInN = v.fadeInSamples;
      const fadeOutStart = v.fadeOutStartPos;
      const fadeOutInv = v.fadeOutInvLen;
      let sIdx = v.sampleIdx;

      for (let i = 0; i < frames; i++) {
        if (pos >= lastValid) {
          v.active = false;
          this.activeCount = Math.max(0, this.activeCount - 1);
          break;
        }
        const i0 = pos | 0;
        const frac = pos - i0;
        let env = 1.0;
        if (sIdx < fadeInN) {
          env *= 0.5 * (1.0 - Math.cos((Math.PI * sIdx) / fadeInN));
        }
        if (pos > fadeOutStart && fadeOutInv > 0) {
          const u = Math.min(1.0, (pos - fadeOutStart) * fadeOutInv);
          env *= 0.5 * (1.0 + Math.cos(Math.PI * u));
        }
        if (mono) {
          const s = mono[i0] + frac * (mono[i0 + 1] - mono[i0]);
          const se = s * env;
          bufL[i] += se * gL;
          bufR[i] += se * gR;
        } else {
          const l = stereoL![i0] + frac * (stereoL![i0 + 1] - stereoL![i0]);
          const r = stereoR![i0] + frac * (stereoR![i0 + 1] - stereoR![i0]);
          bufL[i] += l * env * gL;
          bufR[i] += r * env * gR;
        }
        pos += step;
        sIdx++;
      }
      v.pos = pos;
      v.sampleIdx = sIdx;
    }
  }
}

// =========================================================================
// Acoustic Engine 3.0: Gated 0–45 ms ff/fff Nonlinear Hammer-Wire Exciter
// =========================================================================

/**
 * Velocity-gated `0–45 ms` nonlinear hammer-wire harmonic exciter for concert-grand `ff/fff` bite:
 *  - 100% bit-transparent bypass at `vel <= 86` (`pp/p/mp/mf` -> zero noise, zero coloration!)
 *  - Quadratic velocity ramp (`vel 87..127`) with clean `v115 -> v127` brilliance separation
 *  - Smooth 2-pole `0–45 ms` transient envelope (`0` at sample 0 -> decays `< -80 dB` by `150 ms`
 *    so sustained chords stay 100% linear and distortion-free!)
 *  - Band-split (`420..4800 Hz` input -> asymmetric even+odd harmonic shaper -> `900..7200 Hz`
 *    silk-limited output) adds warm singing 2nd harmonic + crisp 3rd/5th concert-wire presence
 *    without bass mud or brittle > 8 kHz fizz.
 */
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
    // 2-pole click-free transient gate: 0 at t=0 -> peak ~3.8 ms -> -20 dB by ~42 ms!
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
    // Target peak of (fall - rise) occurs near 0.78 * amp; raise smoothly from current level (zero click!)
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
      if (eFall !== 0 || eRise !== 0) {
        this.reset();
      }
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
        // Asymmetric concert hammer-wire shaper: singing 2nd harmonic + crisp 3rd/5th wire edge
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
