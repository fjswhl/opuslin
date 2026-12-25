/**
 * Pure Web AudioWorkletProcessor: Concert-Grand Sympathetic String, Duplex Scale & Spruce Soundboard Resonance
 *
 * Mirrors `src/engine/sympatheticResonance.ts` 1:1 for offline WAV export via OfflineAudioContext:
 *  1. Cross-string sympathetic resonance across BOTH finger-held AND pedal-sustained strings
 *     (plus naturally undamped top treble F6-C8, MIDI >= 89).
 *  2. Pitch-calibrated felt damping (copper bass ~145 ms -> crisp treble ~27 ms) and open-harp bloom.
 *  3. Subtle Steinway duplex-scale upper-treble overtone glow.
 *  4. Low-coloration spruce soundboard diffusion (115 Hz HP + warm wood LP + prime Householder lines)
 *     and smooth 2.2 ms slot-steal continuity tail.
 *
 * Outputs WET-ONLY stereo resonance so dry direct sound stays 100% phase-clean and latency-free.
 */

const MAX_SLOTS = 36;
const UNDAMPED_TREBLE_MIDI = 89;

const SYMPATHETIC_INTERVALS = new Map([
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

function pianoPartialFreq(midi, harmonic = 1) {
  const f0 = 440.0 * Math.pow(2, (midi - 69) / 12);
  const B = 0.00004 * Math.pow(2, (midi - 48) / 18);
  return f0 * harmonic * Math.sqrt(1.0 + B * harmonic * harmonic);
}

function registerDamperTau(midi) {
  const u = Math.max(0, Math.min(1, (midi - 21) / (UNDAMPED_TREBLE_MIDI - 1 - 21)));
  return 0.165 * Math.pow(0.164, Math.pow(u, 1.15));
}

function openStringDecayTau(midi) {
  const u = Math.max(0, Math.min(1, (midi - 21) / 87));
  return 6.8 * Math.pow(0.22, u);
}

class SympatheticResonanceProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const sr = sampleRate || 44100;
    this.sr = sr;
    const requestedSlots = options?.processorOptions?.maxSlots;
    this.maxSlots = Number.isFinite(requestedSlots)
      ? Math.max(8, Math.min(MAX_SLOTS, Math.round(requestedSlots)))
      : 32;

    const twoPi = 2.0 * Math.PI;
    this.inputLpAlpha = Math.min(0.82, (twoPi * 4400) / (sr + twoPi * 4400));
    this.inputHpAlpha = Math.min(0.15, (twoPi * 95) / (sr + twoPi * 95));
    this.bodyLpAlphaBass = Math.min(0.45, (twoPi * 1550) / (sr + twoPi * 1550));
    this.bodyLpAlphaTreble = Math.min(0.55, (twoPi * 2150) / (sr + twoPi * 2150));

    const srScale = Math.min(1, 44100 / sr);
    this.bloomUpCoeff = 0.0028 * srScale;
    this.bloomDownCoeff = 0.00075 * srScale;
    this.stealDecay = Math.exp(-1.0 / (0.0022 * sr));
    this.keyOpenTau = new Float32Array(128);
    this.keyDampTau = new Float32Array(128);
    for (let m = 0; m < 128; m++) {
      this.keyOpenTau[m] = openStringDecayTau(m);
      this.keyDampTau[m] = registerDamperTau(m);
    }

    this.heldKeys = new Uint8Array(128);
    this.pedaledKeys = new Uint8Array(128);
    this.stringEnergy = new Float32Array(128);
    this.noteOnSample = new Float64Array(128).fill(-1e9);
    this.heldCount = 0;
    this.undampedCount = 0;
    this.pedalDown = false;
    this.pedalDepth = 0;
    this.samplePos = 0;

    this.scheduled = [];
    this.schedIdx = 0;

    this.slots = [];
    this.activeSlots = new Array(this.maxSlots);
    const defaultDamp = Math.exp(-1.0 / (0.065 * sr));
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
    this.tickCounter = 0;

    const delayMs = [19.7, 27.1, 35.3, 46.7];
    this.bodyLines = delayMs.map((ms) => {
      const len = Math.max(48, Math.round((ms * sr) / 1000));
      return { buf: new Float32Array(len), idx: 0, lp: 0, len };
    });
    this.bloomEnv = 0;
    this.inputLpL = 0;
    this.inputLpR = 0;
    this.inputHpL = 0;
    this.inputHpR = 0;
    this.bodyHpL = 0;
    this.bodyHpR = 0;
    this.stealTailL = 0;
    this.stealTailR = 0;

    this.port.onmessage = (e) => {
      const msg = e.data;
      if (!msg) return;
      if (msg.type === 'noteOn') {
        this.handleNoteOn(msg.midi | 0, msg.vel ?? 80);
      } else if (msg.type === 'noteOff') {
        this.handleNoteOff(msg.midi | 0);
      } else if (msg.type === 'pedal') {
        this.handlePedalDepth(typeof msg.depth === 'number' ? msg.depth : msg.down ? 1 : 0);
      } else if (msg.type === 'reset') {
        this.resetState();
      } else if (msg.type === 'scheduleEvents' && Array.isArray(msg.events)) {
        this.resetState();
        this.scheduled = msg.events;
        this.schedIdx = 0;
      }
    };
  }

  resetState() {
    this.heldKeys.fill(0);
    this.pedaledKeys.fill(0);
    this.stringEnergy.fill(0);
    this.noteOnSample.fill(-1e9);
    this.heldCount = 0;
    this.undampedCount = 0;
    this.pedalDown = false;
    this.pedalDepth = 0;
    this.samplePos = 0;
    this.scheduled = [];
    this.schedIdx = 0;
    this.bloomEnv = 0;
    this.inputLpL = 0;
    this.inputLpR = 0;
    this.inputHpL = 0;
    this.inputHpR = 0;
    this.bodyHpL = 0;
    this.bodyHpR = 0;
    this.stealTailL = 0;
    this.stealTailR = 0;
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

  registerOpenness(midi, depth = this.pedalDepth) {
    if (midi >= UNDAMPED_TREBLE_MIDI || this.heldKeys[midi]) return 1.0;
    if (depth <= 0.02) return 0.0;
    if (depth >= 0.94) return 1.0;
    const u = Math.max(0, Math.min(1, (midi - 21) / (UNDAMPED_TREBLE_MIDI - 1 - 21)));
    const floor = 0.10 + 0.28 * u;
    if (depth <= floor) return 0.0;
    return Math.max(0, Math.min(1, (depth - floor) / (0.94 - floor)));
  }

  applySlotOpenness(s, open) {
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
    s.damped = false;
    const tauEff = s.tauDamp * Math.pow(Math.max(1.01, s.tauOpen / s.tauDamp), open);
    const r = Math.min(0.99988, Math.exp(-1.0 / (tauEff * this.sr)));
    s.a1 = 2.0 * r * s.cosW;
    s.a2 = -(r * r);
    s.g = (1.0 - r) * s.sinW * (1.24 * s.amp * open);
  }

  recomputeUndampedCount() {
    let count = 0;
    for (let m = 21; m <= 108; m++) {
      if (this.heldKeys[m] || (this.pedaledKeys[m] && this.registerOpenness(m) > 0.15)) count++;
    }
    this.undampedCount = count;
  }

  allocateSlot(ownerMidi, targetFreq, strength, decayScale = 1.0) {
    if (targetFreq < 36 || targetFreq > Math.min(5400, this.sr * 0.36)) return;

    let slot = null;
    for (let i = 0; i < this.maxSlots; i++) {
      const s = this.slots[i];
      if (s.active && s.midi === ownerMidi && Math.abs(s.freq - targetFreq) < 1.8) {
        slot = s;
        break;
      }
    }
    if (!slot) {
      let bestScore = Infinity;
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (!s.active) {
          slot = s;
          break;
        }
        const energy = Math.abs(s.y1) + Math.abs(s.y2);
        const score = (s.damped ? 0.04 : 1.0) * (energy + 1e-4) - (this.tickCounter - s.age) * 1e-6;
        if (score < bestScore) {
          bestScore = score;
          slot = s;
        }
      }
    }
    if (!slot) return;

    const w = (2.0 * Math.PI * targetFreq) / this.sr;
    const pitchNorm = Math.max(0, Math.min(1, (ownerMidi - 21) / 87));
    const tauOpen = Math.max(0.28, (1.85 - 1.23 * pitchNorm) * decayScale);
    const rOpen = Math.min(0.99988, Math.exp(-1.0 / (tauOpen * this.sr)));
    const tauDamp = Math.max(0.022, this.keyDampTau[ownerMidi] ?? 0.065);
    const rDamp = Math.exp(-1.0 / (tauDamp * this.sr));

    const isReuse = slot.active && slot.midi === ownerMidi && Math.abs(slot.freq - targetFreq) < 1.8;
    if (!isReuse && slot.active) {
      this.stealTailL += slot.y1 * slot.panL;
      this.stealTailR += slot.y1 * slot.panR;
    }

    slot.active = true;
    slot.midi = ownerMidi;
    slot.freq = targetFreq;
    slot.cosW = Math.cos(w);
    slot.sinW = Math.sin(w);
    slot.tauOpen = tauOpen;
    slot.tauDamp = tauDamp;
    slot.rOpen = rOpen;
    slot.rDamp = rDamp;
    slot.amp = Math.min(1.0, isReuse ? Math.max(slot.amp, strength) : strength);
    slot.age = ++this.tickCounter;

    if (!isReuse) {
      slot.y1 = 0;
      slot.y2 = 0;
    }

    const pan = Math.max(-0.88, Math.min(0.88, (ownerMidi - 60) / 38));
    const angle = (pan + 1.0) * 0.25 * Math.PI;
    slot.panL = Math.cos(angle);
    slot.panR = Math.sin(angle);
    this.applySlotOpenness(slot, this.registerOpenness(ownerMidi));
  }

  dampKeySlots(midi) {
    const open = this.registerOpenness(midi);
    for (let i = 0; i < this.maxSlots; i++) {
      const s = this.slots[i];
      if (s.active && s.midi === midi) {
        this.applySlotOpenness(s, open);
      }
    }
  }

  handleNoteOn(midi, vel) {
    if (midi < 21 || midi > 108) return;
    const dt = (this.samplePos - this.noteOnSample[midi]) / this.sr;
    const isReStrike = dt > 0.005 && dt < 0.45 && this.stringEnergy[midi] > 0.14;
    if (isReStrike) {
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (s.active && s.midi === midi) {
          this.stealTailL += s.y1 * 0.55 * s.panL;
          this.stealTailR += s.y1 * 0.55 * s.panR;
          s.y1 *= 0.45;
          s.y2 *= 0.45;
        }
      }
    }

    const wasUndamped = this.heldKeys[midi] === 1 || (this.pedaledKeys[midi] === 1 && this.registerOpenness(midi) > 0.15);
    if (!this.heldKeys[midi]) {
      this.heldKeys[midi] = 1;
      this.heldCount++;
    }
    if (this.pedalDepth >= 0.16 || midi >= UNDAMPED_TREBLE_MIDI) {
      this.pedaledKeys[midi] = 1;
    }
    if (!wasUndamped) this.undampedCount++;

    const velFactor = Math.max(0.16, Math.min(1.0, vel / 108));
    this.stringEnergy[midi] = Math.max(this.stringEnergy[midi] * (isReStrike ? 0.5 : 1.0), velFactor);
    this.noteOnSample[midi] = this.samplePos;
    this.dampKeySlots(midi);

    let coupledCount = 0;
    for (let u = 21; u <= 108; u++) {
      if (u === midi) continue;
      const openU = this.heldKeys[u] ? 1.0 : this.pedaledKeys[u] ? this.registerOpenness(u) : 0.0;
      if (openU < 0.18) continue;
      const weight = SYMPATHETIC_INTERVALS.get(Math.abs(u - midi));
      if (!weight) continue;
      const sharedFreq = u > midi ? pianoPartialFreq(u, 1) : pianoPartialFreq(midi, 1);
      const receiverBoost = this.heldKeys[u] ? 1.0 : 0.85;
      this.allocateSlot(u, sharedFreq, weight * velFactor * receiverBoost);
      if (u < midi && midi - u === 12) {
        this.allocateSlot(u, pianoPartialFreq(u, 2), 0.72 * velFactor * receiverBoost);
      }
      if (++coupledCount >= 8) break;
    }

    const harpOpen = Math.max(this.pedalDepth, this.undampedCount >= 2 ? 0.58 : 0);
    if (harpOpen >= 0.22) {
      if (midi + 12 <= 104) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 2), 0.54 * velFactor * harpOpen);
      }
      if (midi + 19 <= 106 && midi >= 31) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 3), 0.34 * velFactor * harpOpen, 0.92);
      }
      if (midi - 12 >= 24 && midi <= 78) {
        this.allocateSlot(midi - 12, pianoPartialFreq(midi, 1), 0.42 * velFactor * harpOpen);
      }
      if (this.pedalDepth >= 0.35 && midi >= 60 && midi <= 92) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 2), 0.30 * velFactor * this.pedalDepth, 0.72);
      }
    }
  }

  handleNoteOff(midi) {
    if (midi < 21 || midi > 108) return;
    if (this.heldKeys[midi]) {
      this.heldKeys[midi] = 0;
      this.heldCount = Math.max(0, this.heldCount - 1);
    }
    if (midi >= UNDAMPED_TREBLE_MIDI) {
      this.pedaledKeys[midi] = 1;
      return;
    }
    this.pedaledKeys[midi] = 1;
    this.dampKeySlots(midi);
    this.recomputeUndampedCount();
  }

  handlePedalDepth(depthIn) {
    const depth = Math.max(0, Math.min(1, depthIn));
    const prevDepth = this.pedalDepth;
    this.pedalDepth = depth;
    this.pedalDown = depth >= 0.42;

    if (depth > prevDepth + 0.04) {
      let bloomed = 0;
      for (let m = 21; m <= 108; m++) {
        const open = this.registerOpenness(m, depth);
        if (open < 0.20) continue;
        if (this.heldKeys[m]) {
          this.pedaledKeys[m] = 1;
          const e = Math.max(0.25, this.stringEnergy[m]);
          if (m + 12 <= 104 && bloomed < 5 && prevDepth < 0.35 && depth >= 0.42) {
            this.allocateSlot(m, pianoPartialFreq(m, 2), 0.36 * e * depth);
            bloomed++;
          }
        } else if (this.stringEnergy[m] >= 0.16) {
          this.pedaledKeys[m] = 1;
        }
      }
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (s.active && s.midi >= 21 && s.midi < UNDAMPED_TREBLE_MIDI && !this.heldKeys[s.midi]) {
          if (this.pedaledKeys[s.midi] || this.stringEnergy[s.midi] >= 0.16) {
            this.applySlotOpenness(s, this.registerOpenness(s.midi, depth));
          }
        }
      }
      this.recomputeUndampedCount();
      return;
    }

    if (depth < prevDepth - 0.02) {
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (s.active && s.midi >= 21 && s.midi < UNDAMPED_TREBLE_MIDI && !this.heldKeys[s.midi]) {
          this.applySlotOpenness(s, this.registerOpenness(s.midi, depth));
        }
      }
      this.recomputeUndampedCount();
    }
  }

  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (!output || output.length === 0) return true;

    const outL = output[0];
    const outR = output[1] || outL;
    const n = outL.length;

    const blockEnd = this.samplePos + n;
    while (this.schedIdx < this.scheduled.length && this.scheduled[this.schedIdx].frame < blockEnd) {
      const ev = this.scheduled[this.schedIdx++];
      if (ev.type === 'noteOn') this.handleNoteOn(ev.midi, ev.vel);
      else if (ev.type === 'noteOff') this.handleNoteOff(ev.midi);
      else if (ev.type === 'pedal') this.handlePedalDepth(typeof ev.depth === 'number' ? ev.depth : ev.down ? 1 : 0);
    }
    this.samplePos = blockEnd;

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
      const tau = open >= 0.99 ? tauOpen : open <= 0.04 ? tauDamp : tauDamp * Math.pow(tauOpen / tauDamp, open);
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

    const inL = input && input[0] ? input[0] : null;
    const inR = input && input[1] ? input[1] : inL;

    const targetBloom =
      0.92 * this.pedalDepth +
      Math.min(0.18, this.undampedCount * 0.025) * this.pedalDepth +
      (1.0 - this.pedalDepth) * Math.min(0.55, this.heldCount * 0.11);
    const bloomCoeff = targetBloom > this.bloomEnv ? this.bloomUpCoeff : this.bloomDownCoeff;

    let activeCount = 0;
    const activeSlots = this.activeSlots;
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

    const b0 = this.bodyLines[0];
    const b1 = this.bodyLines[1];
    const b2 = this.bodyLines[2];
    const b3 = this.bodyLines[3];
    const inLpA = this.inputLpAlpha;
    const inHpA = this.inputHpAlpha;
    const bLpBass = this.bodyLpAlphaBass;
    const bLpTreb = this.bodyLpAlphaTreble;
    const sDec = this.stealDecay;

    for (let i = 0; i < n; i++) {
      const xL = inL ? inL[i] : 0;
      const xR = inR ? inR[i] : 0;

      this.inputHpL += inHpA * (xL - this.inputHpL);
      this.inputHpR += inHpA * (xR - this.inputHpR);
      const hpL = xL - this.inputHpL;
      const hpR = xR - this.inputHpR;
      this.inputLpL += inLpA * (hpL - this.inputLpL);
      this.inputLpR += inLpA * (hpR - this.inputLpR);
      const exc = 0.5 * (this.inputLpL + this.inputLpR);

      let resL = 0;
      let resR = 0;
      for (let k = 0; k < activeCount; k++) {
        const s = activeSlots[k];
        const y = s.g * exc + s.a1 * s.y1 + s.a2 * s.y2;
        s.y2 = s.y1;
        s.y1 = y;
        resL += y * s.panL;
        resR += y * s.panR;
      }

      if (Math.abs(this.stealTailL) > 1e-7 || Math.abs(this.stealTailR) > 1e-7) {
        this.stealTailL *= sDec;
        this.stealTailR *= sDec;
        resL += this.stealTailL;
        resR += this.stealTailR;
      } else {
        this.stealTailL = 0;
        this.stealTailR = 0;
      }

      this.bloomEnv += bloomCoeff * (targetBloom - this.bloomEnv);
      this.bodyHpL += inHpA * 1.2 * (xL - this.bodyHpL);
      this.bodyHpR += inHpA * 1.2 * (xR - this.bodyHpR);
      const sbL = xL - this.bodyHpL;
      const sbR = xR - this.bodyHpR;
      const sbMono = 0.5 * (sbL + sbR);

      const fb = 0.30 + 0.24 * Math.min(1.0, this.bloomEnv);
      const d0 = b0.buf[b0.idx];
      const d1 = b1.buf[b1.idx];
      const d2 = b2.buf[b2.idx];
      const d3 = b3.buf[b3.idx];

      b0.lp += bLpBass * (d0 - b0.lp);
      b1.lp += bLpBass * (d1 - b1.lp);
      b2.lp += bLpTreb * (d2 - b2.lp);
      b3.lp += bLpTreb * (d3 - b3.lp);

      const avg = 0.5 * (b0.lp + b1.lp + b2.lp + b3.lp);
      b0.buf[b0.idx] = sbMono * 0.11 + fb * (avg - b0.lp);
      b1.buf[b1.idx] = sbL * 0.11 + fb * (avg - b1.lp);
      b2.buf[b2.idx] = sbMono * 0.11 + fb * (avg - b2.lp);
      b3.buf[b3.idx] = sbR * 0.11 + fb * (avg - b3.lp);

      if (++b0.idx >= b0.len) b0.idx = 0;
      if (++b1.idx >= b1.len) b1.idx = 0;
      if (++b2.idx >= b2.len) b2.idx = 0;
      if (++b3.idx >= b3.len) b3.idx = 0;

      const bodyGain = 0.16 * this.bloomEnv;
      const bodyL = (b0.lp + b1.lp - 0.72 * b3.lp) * bodyGain;
      const bodyR = (b2.lp + b3.lp - 0.72 * b1.lp) * bodyGain;

      outL[i] = Math.tanh(resL * 1.45 + bodyL);
      outR[i] = Math.tanh(resR * 1.45 + bodyR);
    }

    return true;
  }
}

registerProcessor('sympathetic-resonance-processor', SympatheticResonanceProcessor);
