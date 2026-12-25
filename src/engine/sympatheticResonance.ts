import { UNDAMPED_TREBLE_MIDI } from './performance/playback';

const MAX_SYMP_SLOTS = 36;

// Harmonically coupled sympathetic string intervals in semitones:
// octave, 12th, 2-oct, 5th, 17th (M3+2oct), 19th, 10th, 4th, 3-oct, major 3rd
const SYMP_INTERVALS = new Map<number, number>([
  [12, 1.0],
  [19, 0.78],
  [24, 0.66],
  [7, 0.54],
  [28, 0.48],
  [31, 0.40],
  [16, 0.38],
  [5, 0.34],
  [36, 0.30],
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

interface SympSlot {
  active: boolean;
  midi: number;
  freq: number;
  y1: number;
  y2: number;
  a1: number;
  a2: number;
  g: number;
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
 * Models four physical acoustic phenomena directly in stereo Float32 blocks without
 * altering dry note phase or attack transients:
 *  1. True cross-string sympathetic resonance across BOTH finger-held AND pedal-sustained
 *     undamped strings (plus naturally undamped top treble F6-C8).
 *  2. Pitch-calibrated felt damper decay (thick copper bass ~145 ms -> crisp treble ~27 ms)
 *     and open-harp bloom when the sustain damper rail lifts.
 *  3. Subtle Steinway duplex-scale upper-treble overtone glow.
 *  4. Low-coloration spruce soundboard diffusion (115 Hz HP + warm wood LP + prime Householder
 *     lines) with gentle pianist-perspective bass-left / treble-right dispersion, plus linear
 *     Una Corda (CC67) velvet warmth and whisper-quiet damper-felt return micro-air.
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

  private readonly heldKeys = new Uint8Array(128);
  private readonly pedaledKeys = new Uint8Array(128);
  private readonly stringEnergy = new Float32Array(128);
  private readonly slots: SympSlot[] = [];
  private readonly activeSlots: SympSlot[];
  private readonly bodyLines: SoundboardLine[];

  private heldCount = 0;
  private undampedCount = 0;
  private pedalDown = false;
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

  // Smooth continuity tail when stealing a ringing slot (zero 1-sample clicks)
  private stealTailL = 0;
  private stealTailR = 0;

  // Damper-felt return micro-air (~-42 dB) & Una Corda velvet warmth filter
  private feltEnv = 0;
  private feltLp1 = 0;
  private feltLp2 = 0;
  private feltSeed = 0x13579bdf;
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
    this.stealDecay = Math.exp(-1.0 / (0.0022 * this.sr)); // ~2.2 ms click-free tail
    this.feltDecay = Math.exp(-1.0 / (0.028 * this.sr)); // ~28 ms wooden felt air
    this.ucLpAlpha = Math.min(0.65, (twoPi * 2100) / (this.sr + twoPi * 2100));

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
    this.heldCount = 0;
    this.undampedCount = 0;
    this.pedalDown = false;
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

  private recomputeUndampedCount() {
    let count = 0;
    for (let m = 21; m <= 108; m++) {
      if (this.heldKeys[m] || this.pedaledKeys[m]) count++;
    }
    this.undampedCount = count;
  }

  private allocateSlot(ownerMidi: number, targetFreq: number, strength: number, decayScale = 1.0, secondary = false) {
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
    const isReuse = slot.active && slot.midi === ownerMidi && Math.abs(slot.freq - targetFreq) < 0.25;
    if (!isReuse && slot.active && secondary && !slot.damped && bestEnergy > 0.012) {
      return;
    }

    const w = (2.0 * Math.PI * targetFreq) / this.sr;
    const pitchNorm = Math.max(0, Math.min(1, (ownerMidi - 21) / 87));
    // Realistic modal pickup bandwidth & decay: bass ~1.85 s -> treble ~0.62 s
    // Wide enough (~0.2-0.5 Hz) to lock naturally onto real stretched piano trichord harmonics!
    const tauOpen = (1.85 - 1.23 * pitchNorm) * decayScale;
    const rOpen = Math.min(0.99988, Math.exp(-1.0 / (Math.max(0.28, tauOpen) * this.sr)));
    // Pitch-calibrated physical felt damping: copper bass ~145 ms -> treble ~27 ms
    const tauDamp = 0.145 - 0.118 * pitchNorm;
    const rDamp = Math.exp(-1.0 / (Math.max(0.022, tauDamp) * this.sr));

    if (!isReuse && slot.active) {
      this.stealTailL += slot.y1 * slot.panL;
      this.stealTailR += slot.y1 * slot.panR;
    }

    slot.active = true;
    slot.midi = ownerMidi;
    slot.rOpen = rOpen;
    slot.rDamp = rDamp;
    slot.damped = false;
    slot.amp = Math.min(1.0, isReuse ? Math.max(slot.amp, strength) : strength);
    slot.age = ++this.tickCounter;
    if (!isReuse) {
      slot.freq = targetFreq;
      slot.cosW = Math.cos(w);
      slot.sinW = Math.sin(w);
      slot.y1 = 0;
      slot.y2 = 0;
    }
    slot.a1 = 2.0 * rOpen * slot.cosW;
    slot.a2 = -(rOpen * rOpen);
    // Normalized passive resonator gain: peak |H(w)| ~= 0.62 * amp (strictly stable, zero howl)
    slot.g = (1.0 - rOpen) * slot.sinW * (1.24 * slot.amp);

    // Natural pianist-perspective stereo placement (bass left -> treble right)
    const pan = Math.max(-0.88, Math.min(0.88, (ownerMidi - 60) / 38));
    const angle = (pan + 1.0) * 0.25 * Math.PI;
    slot.panL = Math.cos(angle);
    slot.panR = Math.sin(angle);
  }

  private dampKeySlots(midi: number) {
    for (let i = 0; i < this.maxSlots; i++) {
      const s = this.slots[i];
      if (s.active && s.midi === midi && !s.damped) {
        s.damped = true;
        const r = s.rDamp;
        s.a1 = 2.0 * r * s.cosW;
        s.a2 = -(r * r);
        s.g = 0;
      }
    }
  }

  noteOn(midi: number, vel: number, isUnaCorda = false) {
    if (midi < 21 || midi > 108) return;
    const wasUndamped = this.heldKeys[midi] === 1 || this.pedaledKeys[midi] === 1;
    if (!this.heldKeys[midi]) {
      this.heldKeys[midi] = 1;
      this.heldCount++;
    }
    if (this.pedalDown || midi >= UNDAMPED_TREBLE_MIDI) {
      this.pedaledKeys[midi] = 1;
    }
    if (!wasUndamped) this.undampedCount++;

    const velFactor = Math.max(0.16, Math.min(1.0, vel / 108));
    this.stringEnergy[midi] = Math.max(this.stringEnergy[midi], velFactor);
    if (isUnaCorda) this.unaCordaActive++;

    // 1. Cross-string sympathetic coupling across ALL currently undamped strings
    //    (both finger-held AND pedal-sustained strings — crucial for Chopin/Debussy!)
    let coupledCount = 0;
    for (let u = 21; u <= 108; u++) {
      if (u === midi) continue;
      if (!this.heldKeys[u] && !this.pedaledKeys[u]) continue;
      const weight = SYMP_INTERVALS.get(Math.abs(u - midi));
      if (!weight) continue;
      const sharedFreq = u > midi ? pianoPartialFreq(u, 1) : pianoPartialFreq(midi, 1);
      const receiverBoost = this.heldKeys[u] ? 1.0 : 0.85;
      this.allocateSlot(u, sharedFreq, weight * velFactor * receiverBoost);
      // When a bass string is open and a higher consonant note strikes, also wake the bass string's
      // 2nd/3rd partial if matched so the low bridge blooms warmly!
      if (u < midi && midi - u === 12) {
        this.allocateSlot(u, pianoPartialFreq(u, 2), 0.72 * velFactor * receiverBoost, 1.0, true);
      }
      if (++coupledCount >= 5) break;
    }

    // 2. Sustain-pedal open-harp overtones & Steinway Duplex Scale aliquot shimmer
    if (this.pedalDown || this.undampedCount >= 2) {
      const pedBoost = this.pedalDown ? 1.0 : 0.58;
      if (midi + 12 <= 104) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 2), 0.54 * velFactor * pedBoost, 1.0, true);
      }
      if (midi + 19 <= 106 && midi >= 31) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 3), 0.34 * velFactor * pedBoost, 0.92, true);
      }
      if (midi - 12 >= 24 && midi <= 78) {
        this.allocateSlot(midi - 12, pianoPartialFreq(midi, 1), 0.42 * velFactor * pedBoost, 1.0, true);
      }
      // Subtle duplex-scale upper-treble aliquot halo (Steinway front/rear duplex strings)
      if (this.pedalDown && midi >= 60 && midi <= 92) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 2), 0.30 * velFactor, 0.72, true);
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
    // Under sustain pedal, string stays open and sympathetically coupled until pedal lifts!
    if (this.pedalDown) {
      this.pedaledKeys[midi] = 1;
      return;
    }
    if (this.pedaledKeys[midi]) {
      this.pedaledKeys[midi] = 0;
    }
    const energy = this.stringEnergy[midi];
    const minFeltGap = Math.round(0.08 * this.sr); // rate-limit damper-air on fast runs so staccato never hisses
    if (energy >= 0.32 && this.sampleClock - this.lastKeyOffFeltSample >= minFeltGap) {
      this.lastKeyOffFeltSample = this.sampleClock;
      // Whisper-subtle physical felt damper settling onto a vibrating string on key release
      const pitchNorm = Math.max(0, Math.min(1, (midi - 21) / 68));
      const keyOffFelt = 0.0006 * (1.2 - 0.65 * pitchNorm) * energy;
      this.feltEnv = Math.min(0.0045, this.feltEnv + keyOffFelt);
    }
    this.stringEnergy[midi] *= 0.2;
    this.dampKeySlots(midi);
    this.recomputeUndampedCount();
  }

  setPedal(down: boolean) {
    const wasDown = this.pedalDown;
    this.pedalDown = down;

    if (down && !wasDown) {
      // Damper rail lifts: all currently finger-held strings become pedal-sustained and bloom softly
      let bloomed = 0;
      for (let m = 21; m <= 108; m++) {
        if (this.heldKeys[m]) {
          this.pedaledKeys[m] = 1;
          const e = Math.max(0.25, this.stringEnergy[m]);
          if (m + 12 <= 104 && bloomed < 5) {
            this.allocateSlot(m, pianoPartialFreq(m, 2), 0.38 * e);
            bloomed++;
          }
        }
      }
      this.recomputeUndampedCount();
      // Feather-soft damper-rail lift inhale bloom (~-48 dB) when lifting dampers off active strings
      if (this.undampedCount > 0) {
        this.feltEnv = Math.min(0.0055, this.feltEnv + 0.0014);
      }
      return;
    }

    if (!down) {
      let dampedNow = 0;
      for (let m = 21; m < UNDAMPED_TREBLE_MIDI; m++) {
        if (this.pedaledKeys[m] && !this.heldKeys[m]) {
          this.pedaledKeys[m] = 0;
          this.stringEnergy[m] = 0;
        }
      }
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (s.active && !s.damped && s.midi >= 21 && s.midi < UNDAMPED_TREBLE_MIDI && !this.heldKeys[s.midi]) {
          s.damped = true;
          const r = s.rDamp;
          s.a1 = 2.0 * r * s.cosW;
          s.a2 = -(r * r);
          s.g = 0;
          dampedNow++;
        }
      }
      this.recomputeUndampedCount();
      // Subtle acoustic damper-felt return micro-air (~-42 dB) when releasing a resonant sustain chord
      if (wasDown && dampedNow >= 2) {
        this.feltEnv = Math.min(0.0075, this.feltEnv + 0.0022 + 0.0005 * Math.min(8, dampedNow));
      }
    }
  }

  get hasUnaCordaActive(): boolean {
    return this.unaCordaActive > 0 || this.ucEnv > 0.002;
  }

  get hasActiveProcessing(): boolean {
    return this.hasUnaCordaActive || this.feltEnv > 1e-6;
  }

  /**
   * Adds wet sympathetic string + spruce soundboard resonance + Una Corda warmth directly
   * into dry stereo block [bufL, bufR] without disturbing dry phase or attack transients.
   */
  mixInto(bufL: Float32Array, bufR: Float32Array, n: number, amount: number) {
    this.sampleClock += n;
    const resEnabled = amount > 0.001;
    if (!resEnabled && !this.hasActiveProcessing) return;

    // Gentle per-block decay of tracked open-string energy
    const blockDecay = Math.exp(-n / (3.2 * this.sr));
    for (let m = 21; m <= 108; m++) {
      if (this.stringEnergy[m] > 1e-3) {
        this.stringEnergy[m] *= blockDecay;
      } else {
        this.stringEnergy[m] = 0;
      }
    }

    const targetBloom = this.pedalDown
      ? 0.92 + Math.min(0.18, this.undampedCount * 0.025)
      : Math.min(0.55, this.heldCount * 0.11);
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
    const b0Buf = b0.buf, b0Len = b0.len;
    const b1Buf = b1.buf, b1Len = b1.len;
    const b2Buf = b2.buf, b2Len = b2.len;
    const b3Buf = b3.buf, b3Len = b3.len;
    let b0Idx = b0.idx, b0Lp = b0.lp;
    let b1Idx = b1.idx, b1Lp = b1.lp;
    let b2Idx = b2.idx, b2Lp = b2.lp;
    let b3Idx = b3.idx, b3Lp = b3.lp;

    const inLpA = this.inputLpAlpha;
    const inHpA = this.inputHpAlpha;
    const bHpA = inHpA * 1.2;
    const bLpBass = this.bodyLpAlphaBass;
    const bLpTreb = this.bodyLpAlphaTreble;
    const sDec = this.stealDecay;
    const fDec = this.feltDecay;
    const ucA = this.ucLpAlpha;
    const ucTarget = this.unaCordaActive > 0 ? 1.0 : 0.0;

    let bloomEnv = this.bloomEnv;
    let stL = this.stealTailL;
    let stR = this.stealTailR;
    let fEnv = this.feltEnv;
    let fLp1 = this.feltLp1;
    let fLp2 = this.feltLp2;
    let fSeed = this.feltSeed;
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
        const blend = 0.40 * ucE;
        const trim = 1.0 - 0.13 * ucE;
        xL = (xL + blend * (ucL - xL)) * trim;
        xR = (xR + blend * (ucR - xR)) * trim;
      } else {
        ucL = xL;
        ucR = xR;
      }

      // 2. Whisper-quiet damper-felt return micro-air (physical, independent of resonance amount)
      let feltSig = 0;
      if (fEnv > 1e-6) {
        fSeed = (Math.imul(fSeed, 1664525) + 1013904223) | 0;
        const white = (fSeed >>> 16) * (1 / 32768) - 1.0;
        fLp1 += 0.055 * (white - fLp1);
        fLp2 += 0.014 * (fLp1 - fLp2);
        feltSig = (fLp1 - fLp2) * fEnv;
        fEnv *= fDec;
      } else {
        fEnv = 0;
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

      const fb = 0.30 + 0.24 * (bloomEnv > 1.0 ? 1.0 : bloomEnv);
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

    b0.idx = b0Idx; b0.lp = b0Lp;
    b1.idx = b1Idx; b1.lp = b1Lp;
    b2.idx = b2Idx; b2.lp = b2Lp;
    b3.idx = b3Idx; b3.lp = b3Lp;
    this.bloomEnv = bloomEnv;
    this.stealTailL = stL;
    this.stealTailR = stR;
    this.feltEnv = fEnv;
    this.feltLp1 = fLp1;
    this.feltLp2 = fLp2;
    this.feltSeed = fSeed;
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
