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
 * Click-free Concert-Grand Sympathetic String, Duplex Scale & Spruce Soundboard Engine.
 *
 * Models six physical acoustic phenomena directly in stereo Float32 blocks without
 * altering dry note phase or attack transients:
 *  1. True cross-string sympathetic resonance across BOTH finger-held AND pedal-sustained
 *     undamped strings (plus naturally undamped top treble F6-C8).
 *  2. Register-aware continuous half-pedaling & re-pedaling (catch-pedaling): bass strings
 *     open earlier and survive rapid flutter-pedal clears (~60-110 ms) while treble strings
 *     damp crisply (~27-45 ms).
 *  3. Physical felt-hammer re-strike damping: re-striking an already-vibrating string smoothly
 *     absorbs excess standing-wave energy over ~2.2 ms hammer contact time with zero clicks.
 *  4. Duration-adaptive damper-felt release realism: releasing a freshly struck high-energy
 *     string produces subtle warm low-mid damper-felt settle, while long-decayed notes release
 *     silently.
 *  5. Subtle Steinway duplex-scale upper-treble overtone glow.
 *  6. Low-coloration spruce soundboard diffusion (115 Hz HP + warm wood LP + prime Householder
 *     lines) with pianist-perspective stereo dispersion & linear Una Corda (CC67) velvet warmth.
 */
export class SympatheticResonanceEngine {
  private readonly sr: number;
  private readonly maxSlots: number;
  private readonly inputLpAlpha: number;
  private readonly inputHpAlpha: number;
  private readonly bodyLpAlphaBass: number;
  private readonly bodyLpAlphaTreble: number;
  private readonly bloomUpCoeff: number;
  private readonly bloomDownCoeff: number;
  private readonly stealDecay: number;
  private readonly feltDecay: number;
  private readonly ucLpAlpha: number;
  private readonly keyOpenTau = new Float32Array(128);
  private readonly keyDampTau = new Float32Array(128);

  private readonly heldKeys = new Uint8Array(128);
  private readonly pedaledKeys = new Uint8Array(128);
  private readonly stringEnergy = new Float32Array(128);
  private readonly noteOnSample = new Float64Array(128).fill(-1e9);
  private readonly slots: SympSlot[] = [];
  private readonly activeSlots: SympSlot[];
  private readonly bodyLines: SoundboardLine[];

  private heldCount = 0;
  private undampedCount = 0;
  private pedalDepth = 0;
  private tickCounter = 0;
  private bloomEnv = 0;

  // Bridge excitation bandpass state (85 Hz HP .. ~4.4 kHz LP)
  private inputLpL = 0;
  private inputLpR = 0;
  private inputHpL = 0;
  private inputHpR = 0;

  // Soundboard send 115 Hz HP state (prevents bass mud)
  private bodyHpL = 0;
  private bodyHpR = 0;

  // Smooth continuity tail when stealing or re-strike-damping a ringing slot (zero 1-sample clicks)
  private stealTailL = 0;
  private stealTailR = 0;

  // Duration-adaptive damper-felt return micro-air (~-38..-44 dB) & woody thump body + Una Corda velvet
  private feltEnv = 0;
  private feltLp1 = 0;
  private feltLp2 = 0;
  private feltSeed = 0x13579bdf;
  private thumpEnv = 0;
  private thumpY1 = 0;
  private thumpY2 = 0;
  private thumpA1 = 0;
  private thumpA2 = 0;
  private thumpG = 0;
  private sampleClock = 0;
  private lastKeyOffFeltSample = -100000;
  private unaCordaActive = 0;
  private ucEnv = 0;
  private ucLpL = 0;
  private ucLpR = 0;

  constructor(sr: number, maxSlots = 32) {
    this.sr = sr || 48000;
    this.maxSlots = Math.max(8, Math.min(MAX_SYMP_SLOTS, Math.round(maxSlots)));

    const twoPi = 2.0 * Math.PI;
    this.inputLpAlpha = Math.min(0.82, (twoPi * 4400) / (this.sr + twoPi * 4400));
    this.inputHpAlpha = Math.min(0.15, (twoPi * 95) / (this.sr + twoPi * 95));
    this.bodyLpAlphaBass = Math.min(0.45, (twoPi * 1550) / (this.sr + twoPi * 1550));
    this.bodyLpAlphaTreble = Math.min(0.55, (twoPi * 2150) / (this.sr + twoPi * 2150));

    const srScale = Math.min(1, 44100 / this.sr);
    this.bloomUpCoeff = 0.0028 * srScale;
    this.bloomDownCoeff = 0.00075 * srScale;
    this.stealDecay = Math.exp(-1.0 / (0.0022 * this.sr)); // ~2.2 ms click-free hammer/steal tail
    this.feltDecay = Math.exp(-1.0 / (0.028 * this.sr)); // ~28 ms wooden felt air
    this.ucLpAlpha = Math.min(0.65, (twoPi * 2100) / (this.sr + twoPi * 2100));

    // Warm ~175 Hz wooden damper-felt settle resonator (unity-normalized peak gain, ~18 ms)
    const wThump = (twoPi * 175) / this.sr;
    const rThump = Math.exp(-1.0 / (0.018 * this.sr));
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
    this.noteOnSample.fill(-1e9);
    this.heldCount = 0;
    this.undampedCount = 0;
    this.pedalDepth = 0;
    this.bloomEnv = 0;
    this.inputLpL = 0;
    this.inputLpR = 0;
    this.inputHpL = 0;
    this.inputHpR = 0;
    this.bodyHpL = 0;
    this.bodyHpR = 0;
    this.stealTailL = 0;
    this.stealTailR = 0;
    this.feltEnv = 0;
    this.feltLp1 = 0;
    this.feltLp2 = 0;
    this.thumpEnv = 0;
    this.thumpY1 = 0;
    this.thumpY2 = 0;
    this.sampleClock = 0;
    this.lastKeyOffFeltSample = -100000;
    this.unaCordaActive = 0;
    this.ucEnv = 0;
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
   * bass strings open earlier under partial pedal (floor ~0.12) while upper treble strings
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

  noteOn(midi: number, vel: number, isUnaCorda = false) {
    if (midi < 21 || midi > 108) return;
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
    if (isUnaCorda) this.unaCordaActive++;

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
      if (midi + 12 <= 104) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 2), 0.54 * velFactor * harpOpen, 1.0, true);
      }
      if (midi + 19 <= 106 && midi >= 31) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 3), 0.34 * velFactor * harpOpen, 0.92, true);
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
          0.3 * velFactor * this.pedalDepth,
          0.72,
          true,
        );
      }
    }
  }

  noteOff(midi: number, isUnaCorda = false) {
    if (midi < 21 || midi > 108) return;
    if (this.heldKeys[midi]) {
      this.heldKeys[midi] = 0;
      this.heldCount = Math.max(0, this.heldCount - 1);
    }
    if (isUnaCorda) this.unaCordaActive = Math.max(0, this.unaCordaActive - 1);

    // Concert-grand top treble (F6 / MIDI 89+) has no physical felt dampers
    if (midi >= UNDAMPED_TREBLE_MIDI) {
      this.pedaledKeys[midi] = 1;
      return;
    }

    const open = this.registerOpenness(midi);
    // Under full or deep half-pedal for this register, string stays open/partially coupled!
    if (open >= 0.2) {
      this.pedaledKeys[midi] = 1;
      this.dampKeySlots(midi);
      this.recomputeUndampedCount();
      return;
    }

    // Dry (or light-pedal-damped) key release: keep stringEnergy decaying along physical tauDamp
    // rather than zeroing instantly so a syncopated pedal press within ~40-100 ms can catch bass!
    this.pedaledKeys[midi] = 1;
    const energy = this.stringEnergy[midi];
    const holdSec = Math.max(0.01, (this.sampleClock - this.noteOnSample[midi]) / this.sr);
    const minFeltGap = Math.round(0.065 * this.sr); // rate-limit damper-air on fast runs so staccato never hisses
    if (energy >= 0.24 && this.sampleClock - this.lastKeyOffFeltSample >= minFeltGap) {
      this.lastKeyOffFeltSample = this.sampleClock;
      const pitchNorm = Math.max(0, Math.min(1, (midi - 21) / 68));
      // Duration-adaptive freshness: short energetic notes have higher remaining string swing
      // (warmer felt contact), whereas long-decayed notes release silently.
      const freshness = Math.exp(-holdSec / Math.max(0.6, this.keyOpenTau[midi] * 0.75));
      const contactStrength = energy * (0.45 + 0.55 * freshness) * (1.0 - open);
      const keyOffFelt = 0.00065 * (1.25 - 0.65 * pitchNorm) * contactStrength;
      this.feltEnv = Math.min(0.0048, this.feltEnv + keyOffFelt);
      // Warm woody damper-stop body (~175 Hz) strongest on short energetic bass/mid releases
      if (midi <= 72 && contactStrength >= 0.35) {
        this.thumpEnv = Math.min(
          0.0036,
          this.thumpEnv + 0.00075 * (1.15 - 0.8 * pitchNorm) * contactStrength,
        );
      }
    }
    this.dampKeySlots(midi);
    this.recomputeUndampedCount();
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

    // 1. Rising pedal: lift damper rail -> finger-held strings bloom AND still-vibrating recently
    //    released bass/tenor strings are seamlessly RE-CAUGHT (true physical catch-pedaling)!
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
      if (prevDepth < 0.25 && depth >= 0.45 && (this.undampedCount > 0 || caughtCount > 0)) {
        this.feltEnv = Math.min(0.0055, this.feltEnv + 0.0012 * depth);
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
      // Note: Do NOT instantly zero `pedaledKeys[m]` or `stringEnergy[m]` when lowering pedal!
      // Letting `mixInto()` decay `stringEnergy[m]` along real physical `tauDamp[m]` (bass 145 ms,
      // treble 27 ms) is what makes true flutter-pedal bass retention vs treble clearing work!
      this.recomputeUndampedCount();

      // Energy-adaptive damper-felt return micro-air (~-40 dB) when releasing a resonant chord
      if (prevDepth >= 0.42 && depth < 0.18 && dampedNow >= 2 && dampedEnergySum > 0.4) {
        const eNorm = Math.min(1.5, dampedEnergySum * 0.35);
        this.feltEnv = Math.min(0.0075, this.feltEnv + (0.0016 + 0.0018 * eNorm));
        this.thumpEnv = Math.min(0.0042, this.thumpEnv + 0.0012 * eNorm);
      }
    }
  }

  get currentPedalDepth(): number {
    return this.pedalDepth;
  }

  get hasUnaCordaActive(): boolean {
    return this.unaCordaActive > 0 || this.ucEnv > 0.002;
  }

  get hasActiveProcessing(): boolean {
    return this.hasUnaCordaActive || this.feltEnv > 1e-6 || this.thumpEnv > 1e-6;
  }

  /**
   * Adds wet sympathetic string + spruce soundboard resonance + Una Corda warmth directly
   * into dry stereo block [bufL, bufR] without disturbing dry phase or attack transients.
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
          clearedAny = true;
        }
      } else {
        this.stringEnergy[m] = nextE;
      }
    }
    if (clearedAny) this.recomputeUndampedCount();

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
    const bHpA = inHpA * 1.2;
    const bLpBass = this.bodyLpAlphaBass;
    const bLpTreb = this.bodyLpAlphaTreble;
    const sDec = this.stealDecay;
    const fDec = this.feltDecay;
    const tA1 = this.thumpA1;
    const tA2 = this.thumpA2;
    const tG = this.thumpG;
    const ucA = this.ucLpAlpha;
    const ucTarget = this.unaCordaActive > 0 ? 1.0 : 0.0;

    let bloomEnv = this.bloomEnv;
    let stL = this.stealTailL;
    let stR = this.stealTailR;
    let fEnv = this.feltEnv;
    let fLp1 = this.feltLp1;
    let fLp2 = this.feltLp2;
    let fSeed = this.feltSeed;
    let tEnv = this.thumpEnv;
    let tY1 = this.thumpY1;
    let tY2 = this.thumpY2;
    let ucE = this.ucEnv;
    let ucL = this.ucLpL;
    let ucR = this.ucLpR;
    let inLpL = this.inputLpL;
    let inLpR = this.inputLpR;
    let inHpL = this.inputHpL;
    let inHpR = this.inputHpR;
    let bHpL = this.bodyHpL;
    let bHpR = this.bodyHpR;

    for (let i = 0; i < n; i++) {
      let xL = bufL[i];
      let xR = bufR[i];

      // 1. Linear audio-domain Una Corda velvet warmth (~2.1 kHz felt shelf + ~-1.2 dB 2-string intimacy)
      ucE += 0.0018 * (ucTarget - ucE);
      if (ucE > 0.002) {
        ucL += ucA * (xL - ucL);
        ucR += ucA * (xR - ucR);
        const blend = 0.4 * ucE;
        const trim = 1.0 - 0.13 * ucE;
        xL = (xL + blend * (ucL - xL)) * trim;
        xR = (xR + blend * (ucR - xR)) * trim;
      } else {
        ucL = xL;
        ucR = xR;
      }

      // 2. Duration-adaptive damper-felt return micro-air + warm woody damper-stop body (~-38..-44 dB)
      let feltSig = 0;
      if (fEnv > 1e-6 || tEnv > 1e-6 || Math.abs(tY1) > 1e-7) {
        fSeed = (Math.imul(fSeed, 1664525) + 1013904223) | 0;
        const white = (fSeed >>> 16) * (1 / 32768) - 1.0;
        if (fEnv > 1e-6) {
          fLp1 += 0.055 * (white - fLp1);
          fLp2 += 0.014 * (fLp1 - fLp2);
          feltSig += (fLp1 - fLp2) * fEnv;
          fEnv *= fDec;
        } else {
          fEnv = 0;
        }
        if (tEnv > 1e-6 || Math.abs(tY1) > 1e-7) {
          const tExc = tEnv > 1e-6 ? white * tEnv * tG : 0;
          const tY = tExc + tA1 * tY1 + tA2 * tY2;
          tY2 = tY1;
          tY1 = tY;
          feltSig += tY;
          tEnv *= sDec;
          if (tEnv <= 1e-6) tEnv = 0;
        }
      }

      if (!resEnabled) {
        bufL[i] = xL + feltSig;
        bufR[i] = xR + feltSig;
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

      // 4. Low-coloration spruce soundboard diffuser (115 Hz HP, warm wooden LP, gentle Householder FDN)
      bloomEnv += bloomCoeff * (targetBloom - bloomEnv);
      bHpL += bHpA * (xL - bHpL);
      bHpR += bHpA * (xR - bHpR);
      const sbL = xL - bHpL;
      const sbR = xR - bHpR;
      const sbMono = 0.5 * (sbL + sbR);

      const fb = 0.3 + 0.24 * (bloomEnv > 1.0 ? 1.0 : bloomEnv);
      b0Lp += bLpBass * (b0Buf[b0Idx] - b0Lp);
      b1Lp += bLpBass * (b1Buf[b1Idx] - b1Lp);
      b2Lp += bLpTreb * (b2Buf[b2Idx] - b2Lp);
      b3Lp += bLpTreb * (b3Buf[b3Idx] - b3Lp);

      const avg = 0.5 * (b0Lp + b1Lp + b2Lp + b3Lp);
      b0Buf[b0Idx] = sbMono * 0.11 + fb * (avg - b0Lp);
      b1Buf[b1Idx] = sbL * 0.11 + fb * (avg - b1Lp);
      b2Buf[b2Idx] = sbMono * 0.11 + fb * (avg - b2Lp);
      b3Buf[b3Idx] = sbR * 0.11 + fb * (avg - b3Lp);

      if (++b0Idx >= b0Len) b0Idx = 0;
      if (++b1Idx >= b1Len) b1Idx = 0;
      if (++b2Idx >= b2Len) b2Idx = 0;
      if (++b3Idx >= b3Len) b3Idx = 0;

      const bodyGain = 0.16 * bloomEnv;
      const bodyL = (b0Lp + b1Lp - 0.72 * b3Lp) * bodyGain;
      const bodyR = (b2Lp + b3Lp - 0.72 * b1Lp) * bodyGain;

      // Balanced stereo blend with smooth polyphony normalization so dense fortissimo
      // pedaled passages remain warm and linear instead of saturating into fuzz.
      const resScale = 1.45 / Math.sqrt(1 + activeCount * 0.09);
      const wetL = fastTanh(resL * resScale + bodyL) * amount;
      const wetR = fastTanh(resR * resScale + bodyR) * amount;
      bufL[i] = xL + wetL + feltSig;
      bufR[i] = xR + wetR + feltSig;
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
    this.feltLp1 = fLp1;
    this.feltLp2 = fLp2;
    this.feltSeed = fSeed;
    this.thumpEnv = tEnv;
    this.thumpY1 = tY1;
    this.thumpY2 = tY2;
    this.ucEnv = ucE;
    this.ucLpL = ucL;
    this.ucLpR = ucR;
    this.inputLpL = inLpL;
    this.inputLpR = inLpR;
    this.inputHpL = inHpL;
    this.inputHpR = inHpR;
    this.bodyHpL = bHpL;
    this.bodyHpR = bHpR;
  }
}

export type OfflineResonanceEvent =
  | { frame: number; type: 'noteOn'; midi: number; vel: number; unaCorda: boolean }
  | { frame: number; type: 'noteOff'; midi: number; unaCorda: boolean }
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
 * sympathetic resonance events for offline rendering.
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
    const unaCorda = (n.unaCorda ?? 0) >= 0.45;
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
