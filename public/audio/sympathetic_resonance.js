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

    this.heldKeys = new Uint8Array(128);
    this.pedaledKeys = new Uint8Array(128);
    this.stringEnergy = new Float32Array(128);
    this.heldCount = 0;
    this.undampedCount = 0;
    this.pedalDown = false;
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
        this.handlePedal(Boolean(msg.down));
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
    this.heldCount = 0;
    this.undampedCount = 0;
    this.pedalDown = false;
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

  recomputeUndampedCount() {
    let count = 0;
    for (let m = 21; m <= 108; m++) {
      if (this.heldKeys[m] || this.pedaledKeys[m]) count++;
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
    const tauOpen = (1.85 - 1.23 * pitchNorm) * decayScale;
    const rOpen = Math.min(0.99988, Math.exp(-1.0 / (Math.max(0.28, tauOpen) * this.sr)));
    const tauDamp = 0.145 - 0.118 * pitchNorm;
    const rDamp = Math.exp(-1.0 / (Math.max(0.022, tauDamp) * this.sr));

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
    slot.rOpen = rOpen;
    slot.rDamp = rDamp;
    slot.damped = false;
    slot.amp = Math.min(1.0, isReuse ? Math.max(slot.amp, strength) : strength);
    slot.age = ++this.tickCounter;
    slot.a1 = 2.0 * rOpen * slot.cosW;
    slot.a2 = -(rOpen * rOpen);
    slot.g = (1.0 - rOpen) * slot.sinW * (1.24 * slot.amp);

    if (!isReuse) {
      slot.y1 = 0;
      slot.y2 = 0;
    }

    const pan = Math.max(-0.88, Math.min(0.88, (ownerMidi - 60) / 38));
    const angle = (pan + 1.0) * 0.25 * Math.PI;
    slot.panL = Math.cos(angle);
    slot.panR = Math.sin(angle);
  }

  dampKeySlots(midi) {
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

  handleNoteOn(midi, vel) {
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

    let coupledCount = 0;
    for (let u = 21; u <= 108; u++) {
      if (u === midi) continue;
      if (!this.heldKeys[u] && !this.pedaledKeys[u]) continue;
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

    if (this.pedalDown || this.undampedCount >= 2) {
      const pedBoost = this.pedalDown ? 1.0 : 0.58;
      if (midi + 12 <= 104) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 2), 0.54 * velFactor * pedBoost);
      }
      if (midi + 19 <= 106 && midi >= 31) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 3), 0.34 * velFactor * pedBoost, 0.92);
      }
      if (midi - 12 >= 24 && midi <= 78) {
        this.allocateSlot(midi - 12, pianoPartialFreq(midi, 1), 0.42 * velFactor * pedBoost);
      }
      if (this.pedalDown && midi >= 60 && midi <= 92) {
        this.allocateSlot(midi, pianoPartialFreq(midi, 2), 0.30 * velFactor, 0.72);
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
    if (this.pedalDown) {
      this.pedaledKeys[midi] = 1;
      return;
    }
    if (this.pedaledKeys[midi]) this.pedaledKeys[midi] = 0;
    this.stringEnergy[midi] *= 0.2;
    this.dampKeySlots(midi);
    this.recomputeUndampedCount();
  }

  handlePedal(down) {
    const wasDown = this.pedalDown;
    this.pedalDown = down;
    if (down && !wasDown) {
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
      return;
    }
    if (!down) {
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
      else if (ev.type === 'pedal') this.handlePedal(ev.down);
    }
    this.samplePos = blockEnd;

    const blockDecay = Math.exp(-n / (3.2 * this.sr));
    for (let m = 21; m <= 108; m++) {
      if (this.stringEnergy[m] > 1e-3) this.stringEnergy[m] *= blockDecay;
      else this.stringEnergy[m] = 0;
    }

    const inL = input && input[0] ? input[0] : null;
    const inR = input && input[1] ? input[1] : inL;

    const targetBloom = this.pedalDown
      ? 0.92 + Math.min(0.18, this.undampedCount * 0.025)
      : Math.min(0.55, this.heldCount * 0.11);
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
