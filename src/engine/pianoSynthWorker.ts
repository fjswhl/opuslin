/**
 * Dedicated background Web Worker piano synthesizer & sample-accurate sequencer.
 *
 * Runs SpessaSynthProcessor, SF3 Vorbis decoding, sample-accurate note/pedal
 * scheduling, and sympathetic string/soundboard resonance completely off BOTH
 * the UI main thread and the real-time 2.67 ms AudioWorklet thread.
 *
 * Transfers recycled 1024-frame stereo Float32 chunks (~21.3 ms @ 48 kHz) over
 * a direct MessagePort to `stream_playback_worklet.js` (~47 transfers/sec),
 * giving mobile devices an ~85–128 ms jitter buffer so neither UI/SVG repaints
 * nor mobile CPU spikes can ever scramble note timing or cause audio crackles.
 */
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';
import type { SimpleNote } from './arpeggio';
import { releaseCC, releaseChannel } from './performance/playback';

const BLOCK_SIZE = 128;
const CHUNK_BLOCKS = 8; // 1024 frames = 21.3 ms @ 48 kHz
const CHUNK_FRAMES = BLOCK_SIZE * CHUNK_BLOCKS;
const RESUME_CHANNEL = 10;
const WARMUP_CHANNEL = 15;
const SF3_PREDECODE_MAX_BYTES = 8 * 1024 * 1024;

interface PedalEvent {
  time: number;
  down: boolean;
}

interface PendingNoteOff {
  offSec: number;
  ch: number;
  pitch: number;
  token: number;
  symp: boolean;
}

type InitMsg = {
  type: 'init';
  sampleRate: number;
  compact: boolean;
  targetChunks: number;
  resonanceAmount: number;
};

type LoadBankMsg = {
  type: 'loadBank';
  reqId: number;
  id: string;
  buffer: ArrayBuffer;
  multiChannel: boolean;
};

type SetTrackMsg = {
  type: 'setTrack';
  notes: SimpleNote[];
  duration: number;
  pedalEvents: PedalEvent[];
};

type HotReplaceMsg = {
  type: 'hotReplace';
  notes: SimpleNote[];
  duration: number;
  pedalEvents: PedalEvent[];
  warpToSec?: number;
};

type PlayMsg = {
  type: 'play';
  generation: number;
  offsetSec: number;
  liveStream: boolean;
};

type FinishLiveMsg = {
  type: 'finishLiveStream';
  finalDuration: number;
};

type StopMsg = { type: 'stop'; generation: number };
type ResonanceMsg = { type: 'setResonance'; amount: number };

type MainInMsg =
  | InitMsg
  | LoadBankMsg
  | SetTrackMsg
  | HotReplaceMsg
  | PlayMsg
  | FinishLiveMsg
  | StopMsg
  | ResonanceMsg;

// =========================================================================
// Inline Sympathetic String & Soundboard Resonance Engine (runs in Worker!)
// =========================================================================
const MAX_SYMP_SLOTS = 28;
const SYMP_INTERVALS = new Map<number, number>([
  [12, 1.0],
  [19, 0.72],
  [24, 0.62],
  [7, 0.48],
  [28, 0.42],
  [31, 0.36],
  [36, 0.3],
  [5, 0.34],
]);

function midiToFreq(midi: number, harmonic = 1): number {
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

class SympatheticResonanceEngine {
  private readonly sr: number;
  private readonly maxSlots: number;
  private readonly inputLpAlpha: number;
  private readonly bodyLpAlphaA: number;
  private readonly bodyLpAlphaB: number;
  private readonly bloomUpCoeff: number;
  private readonly bloomDownCoeff: number;
  private readonly heldKeys = new Uint8Array(128);
  private readonly slots: SympSlot[] = [];
  private readonly activeSlots: SympSlot[];
  private readonly bodyLines: Array<{ buf: Float32Array; idx: number; lp: number; len: number }>;
  private openCount = 0;
  private pedalDown = false;
  private tickCounter = 0;
  private bloomEnv = 0;
  private inputLpL = 0;
  private inputLpR = 0;

  constructor(sr: number, maxSlots: number) {
    this.sr = sr || 48000;
    this.maxSlots = Math.max(8, Math.min(MAX_SYMP_SLOTS, Math.round(maxSlots)));
    const srScale = Math.min(1, 44100 / this.sr);
    this.inputLpAlpha = 0.28 * srScale;
    this.bodyLpAlphaA = 0.20 * srScale;
    this.bodyLpAlphaB = 0.18 * srScale;
    this.bloomUpCoeff = 0.0025 * srScale;
    this.bloomDownCoeff = 0.0008 * srScale;

    this.activeSlots = new Array<SympSlot>(this.maxSlots);
    const rDamp = Math.exp(-1.0 / (0.055 * this.sr));
    for (let i = 0; i < this.maxSlots; i++) {
      this.slots.push({
        active: false, midi: -1, freq: 440, y1: 0, y2: 0, a1: 0, a2: 0, g: 0,
        rOpen: 0.9996, rDamp, cosW: 0, sinW: 0, amp: 0, panL: 0.707, panR: 0.707,
        damped: true, age: 0,
      });
    }
    this.bodyLines = [11.3, 15.7, 21.1, 27.9].map((ms) => {
      const len = Math.max(32, Math.round((ms * this.sr) / 1000));
      return { buf: new Float32Array(len), idx: 0, lp: 0, len };
    });
  }

  reset() {
    this.heldKeys.fill(0);
    this.openCount = 0;
    this.pedalDown = false;
    this.bloomEnv = 0;
    this.inputLpL = 0;
    this.inputLpR = 0;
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

  private allocateSlot(ownerMidi: number, targetFreq: number, strength: number) {
    if (targetFreq < 30 || targetFreq > this.sr * 0.38) return;
    let slot: SympSlot | null = null;
    for (let i = 0; i < this.maxSlots; i++) {
      const s = this.slots[i];
      if (s.active && s.midi === ownerMidi && Math.abs(s.freq - targetFreq) < 1.5) {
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
        const score = (s.damped ? 0.05 : 1.0) * (energy + 1e-4) - (this.tickCounter - s.age) * 1e-6;
        if (score < bestScore) {
          bestScore = score;
          slot = s;
        }
      }
    }
    if (!slot) return;

    const w = (2.0 * Math.PI * targetFreq) / this.sr;
    const pitchNorm = Math.max(0, Math.min(1, (ownerMidi - 21) / 87));
    const tauOpen = 2.9 - 2.0 * pitchNorm;
    const rOpen = Math.min(0.99992, Math.exp(-1.0 / (tauOpen * this.sr)));
    const isReuse = slot.active && slot.midi === ownerMidi && Math.abs(slot.freq - targetFreq) < 1.5;

    slot.active = true;
    slot.midi = ownerMidi;
    slot.freq = targetFreq;
    slot.cosW = Math.cos(w);
    slot.sinW = Math.sin(w);
    slot.rOpen = rOpen;
    slot.damped = false;
    slot.amp = Math.min(1.0, isReuse ? Math.max(slot.amp, strength) : strength);
    slot.age = ++this.tickCounter;
    slot.a1 = 2.0 * rOpen * slot.cosW;
    slot.a2 = -(rOpen * rOpen);
    slot.g = (1.0 - rOpen) * slot.sinW * (0.28 * slot.amp);
    if (!isReuse) {
      slot.y1 = 0;
      slot.y2 = 0;
    }
    const pan = Math.max(-0.75, Math.min(0.75, (ownerMidi - 60) / 48));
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

  noteOn(midi: number, vel: number) {
    if (midi < 21 || midi > 108) return;
    if (!this.heldKeys[midi]) {
      this.heldKeys[midi] = 1;
      this.openCount++;
    }
    const velFactor = Math.max(0.18, Math.min(1.0, vel / 110));
    let coupledCount = 0;
    for (let u = 21; u <= 108; u++) {
      if (u === midi || !this.heldKeys[u]) continue;
      const weight = SYMP_INTERVALS.get(Math.abs(u - midi));
      if (weight) {
        const sharedFreq = u > midi ? midiToFreq(u, 1) : midiToFreq(midi, 1);
        this.allocateSlot(u, sharedFreq, weight * velFactor * 0.95);
        if (++coupledCount >= 6) break;
      }
    }
    if (this.pedalDown || this.openCount >= 2) {
      const pedBoost = this.pedalDown ? 1.0 : 0.65;
      if (midi + 12 <= 104) this.allocateSlot(midi, midiToFreq(midi, 2), 0.52 * velFactor * pedBoost);
      if (midi + 19 <= 106 && midi >= 33) this.allocateSlot(midi, midiToFreq(midi, 3), 0.30 * velFactor * pedBoost);
      if (midi - 12 >= 24 && midi <= 76) this.allocateSlot(midi - 12, midiToFreq(midi, 1), 0.38 * velFactor * pedBoost);
    }
  }

  noteOff(midi: number) {
    if (midi < 21 || midi > 108) return;
    if (this.heldKeys[midi]) {
      this.heldKeys[midi] = 0;
      this.openCount = Math.max(0, this.openCount - 1);
    }
    if (!this.pedalDown) this.dampKeySlots(midi);
  }

  setPedal(down: boolean) {
    this.pedalDown = down;
    if (!down) {
      for (let i = 0; i < this.maxSlots; i++) {
        const s = this.slots[i];
        if (s.active && !s.damped && s.midi >= 21 && !this.heldKeys[s.midi]) {
          s.damped = true;
          const r = s.rDamp;
          s.a1 = 2.0 * r * s.cosW;
          s.a2 = -(r * r);
          s.g = 0;
        }
      }
    }
  }

  /** Adds wet sympathetic resonance directly into dry stereo block [L, R]. */
  mixInto(bufL: Float32Array, bufR: Float32Array, n: number, amount: number) {
    if (amount <= 0.001) return;
    const targetBloom = this.pedalDown ? 1.0 : Math.min(0.85, this.openCount * 0.16);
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
    const inA = this.inputLpAlpha;
    const bA = this.bodyLpAlphaA;
    const bB = this.bodyLpAlphaB;

    for (let i = 0; i < n; i++) {
      const xL = bufL[i];
      const xR = bufR[i];
      const xMono = 0.5 * (xL + xR);

      this.inputLpL += inA * (xL - this.inputLpL);
      this.inputLpR += inA * (xR - this.inputLpR);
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

      this.bloomEnv += bloomCoeff * (targetBloom - this.bloomEnv);
      const fb = 0.42 + 0.28 * this.bloomEnv;

      const d0 = b0.buf[b0.idx];
      const d1 = b1.buf[b1.idx];
      const d2 = b2.buf[b2.idx];
      const d3 = b3.buf[b3.idx];

      b0.lp += bA * (d0 - b0.lp);
      b1.lp += bA * (d1 - b1.lp);
      b2.lp += bB * (d2 - b2.lp);
      b3.lp += bB * (d3 - b3.lp);

      const avg = 0.5 * (b0.lp + b1.lp + b2.lp + b3.lp);
      b0.buf[b0.idx] = xMono * 0.14 + fb * (avg - b0.lp);
      b1.buf[b1.idx] = xMono * 0.14 + fb * (avg - b1.lp);
      b2.buf[b2.idx] = xL * 0.14 + fb * (avg - b2.lp);
      b3.buf[b3.idx] = xR * 0.14 + fb * (avg - b3.lp);

      if (++b0.idx >= b0.len) b0.idx = 0;
      if (++b1.idx >= b1.len) b1.idx = 0;
      if (++b2.idx >= b2.len) b2.idx = 0;
      if (++b3.idx >= b3.len) b3.idx = 0;

      const bodyL = (b0.lp - b1.lp + b2.lp) * 0.24 * this.bloomEnv;
      const bodyR = (b0.lp + b1.lp + b3.lp) * 0.24 * this.bloomEnv;

      bufL[i] = xL + Math.tanh(resL * 1.35 + bodyL) * amount;
      bufR[i] = xR + Math.tanh(resR * 1.35 + bodyR) * amount;
    }
  }
}

// =========================================================================
// Worker State & Sample-Accurate Playback Loop
// =========================================================================
let synth: SpessaSynthProcessor | null = null;
let symp: SympatheticResonanceEngine | null = null;
let workletPort: MessagePort | null = null;
let sr = 48000;
let compactDevice = false;
let targetChunks = 8;
let resonanceAmount = 0.55;

let activeMultiChannel = false;
let activeBankPredecoded = false;
const warmedKeys = new Set<string>();
const channelPrograms = new Int16Array(16).fill(-1);

let notes: SimpleNote[] = [];
let pedalEvents: PedalEvent[] = [];
let duration = 0;

let playing = false;
let liveStream = false;
let generation = 0;
let chunkSeq = 0;
let ackedSeq = 0;
let songSec = 0;
let lastScheduledSec = -1;
let nextIdx = 0;
let nextPedalIdx = 0;
let pendingOffs: PendingNoteOff[] = [];
const activeNoteToken = new Int32Array(16 * 128);
let noteTokenSeq = 1;

const freeBuffers: Float32Array[] = [];
const blkL = new Float32Array(BLOCK_SIZE);
const blkR = new Float32Array(BLOCK_SIZE);

function postMain(msg: unknown) {
  (self as unknown as { postMessage(m: unknown): void }).postMessage(msg);
}

function takeBuffer(): Float32Array {
  return freeBuffers.pop() ?? new Float32Array(CHUNK_FRAMES * 2);
}

function prewarmUpcoming(startIdx: number) {
  if (!synth || activeBankPredecoded || activeMultiChannel || !notes.length) return;
  const maxPairs = compactDevice ? 36 : 64;
  const startNote = notes[Math.min(Math.max(0, startIdx), notes.length - 1)];
  const horizon = (startNote?.s ?? 0) + (compactDevice ? 22 : 35);
  let warmed = 0;
  for (let i = Math.max(0, startIdx); i < notes.length && warmed < maxPairs; i++) {
    const n = notes[i];
    if (n.s > horizon) break;
    if (n.ch === 9) continue;
    const velBucket = n.v < 56 ? 40 : n.v < 92 ? 74 : 110;
    const key = `${n.p}:${velBucket}`;
    if (warmedKeys.has(key)) continue;
    warmedKeys.add(key);
    synth.noteOn(WARMUP_CHANNEL, n.p, velBucket);
    synth.noteOff(WARMUP_CHANNEL, n.p);
    warmed++;
  }
  if (warmed > 0) synth.stopAll(true);
}

function insertNoteOff(ev: PendingNoteOff) {
  // Keep sorted ascending by offSec via fast tail insertion (usually already near end)
  let i = pendingOffs.length;
  pendingOffs.push(ev);
  while (i > 0 && pendingOffs[i - 1].offSec > ev.offSec) {
    pendingOffs[i] = pendingOffs[i - 1];
    i--;
  }
  pendingOffs[i] = ev;
}

function triggerNote(n: SimpleNote, resumed: boolean, blockTime: number) {
  if (!synth) return;
  const isDrum = n.ch === 9;
  if (isDrum && !activeMultiChannel) return;
  const elapsed = resumed ? Math.max(0, blockTime - n.s) : 0;
  const dur = resumed ? n.d - elapsed : Math.max(0.06, n.d);
  if (dur <= 0.01) return;

  const pitch = Math.max(0, Math.min(127, Math.round(n.p)));
  const soften = resumed && !activeMultiChannel;
  const vel = Math.max(1, Math.min(127, soften ? Math.round(n.v / (1 + elapsed * 0.38)) : Math.round(n.v)));
  const ch = activeMultiChannel ? (n.ch ?? 0) : releaseChannel(n) + (soften ? RESUME_CHANNEL : 0);
  const prog = activeMultiChannel && ch !== 9 ? (n.prog ?? 0) : 0;

  if (activeMultiChannel && ch !== 9 && channelPrograms[ch] !== prog) {
    synth.programChange(ch, prog);
    channelPrograms[ch] = prog;
  }

  const slotIdx = (ch & 15) * 128 + pitch;
  const token = ++noteTokenSeq;
  activeNoteToken[slotIdx] = token;
  synth.noteOn(ch, pitch, vel);

  const useSymp = !isDrum && (!activeMultiChannel || prog < 8);
  if (useSymp) symp?.noteOn(pitch, vel);

  insertNoteOff({
    offSec: blockTime + dur,
    ch,
    pitch,
    token,
    symp: useSymp,
  });
}

function renderOneChunk() {
  if (!playing || !synth || !workletPort) return;
  const out = takeBuffer();
  const startSongSec = songSec;
  const blockDur = BLOCK_SIZE / sr;
  let ended = false;

  for (let b = 0; b < CHUNK_BLOCKS; b++) {
    const blockEnd = songSec + blockDur;

    // 1. Fire any note-offs due up to this 2.67 ms quantum (generation-guarded)
    let offCount = 0;
    while (offCount < pendingOffs.length && pendingOffs[offCount].offSec <= blockEnd) {
      const ev = pendingOffs[offCount++];
      const slotIdx = (ev.ch & 15) * 128 + ev.pitch;
      if (activeNoteToken[slotIdx] === ev.token) {
        synth.noteOff(ev.ch, ev.pitch);
        if (ev.symp) symp?.noteOff(ev.pitch);
      }
    }
    if (offCount > 0) pendingOffs.splice(0, offCount);

    // 2. Fire pedal events due in this block
    while (nextPedalIdx < pedalEvents.length && pedalEvents[nextPedalIdx].time <= blockEnd) {
      symp?.setPedal(pedalEvents[nextPedalIdx++].down);
    }

    // 3. Fire note-ons due in this block (sample-accurate lockstep!)
    while (nextIdx < notes.length && notes[nextIdx].s <= blockEnd) {
      const n = notes[nextIdx++];
      if (n.s > lastScheduledSec) lastScheduledSec = n.s;
      triggerNote(n, false, Math.max(songSec, n.s));
    }

    // 4. Synthesize dry stereo block + inline sympathetic resonance
    blkL.fill(0);
    blkR.fill(0);
    synth.process(blkL, blkR, 0, BLOCK_SIZE);
    if (symp && resonanceAmount > 0.001) {
      symp.mixInto(blkL, blkR, BLOCK_SIZE, resonanceAmount);
    }

    const destOff = b * BLOCK_SIZE;
    out.set(blkL, destOff);
    out.set(blkR, CHUNK_FRAMES + destOff);
    songSec = blockEnd;
  }

  if (!liveStream && songSec >= duration + 1.5) {
    ended = true;
    playing = false;
  }

  const seq = ++chunkSeq;
  workletPort.postMessage(
    {
      buf: out,
      generation,
      seq,
      startSongSec,
      endSongSec: songSec,
      frames: CHUNK_FRAMES,
      ended,
    },
    [out.buffer],
  );
}

function topUpBuffer() {
  while (playing && chunkSeq - ackedSeq < targetChunks) {
    renderOneChunk();
  }
}

function bindWorkletPort(port: MessagePort) {
  workletPort = port;
  port.onmessage = (
    event: MessageEvent<{
      type: string;
      generation?: number;
      consumedSeq?: number;
      targetChunks?: number;
      buf?: Float32Array;
    }>,
  ) => {
    const msg = event.data;
    if (!msg) return;
    if (msg.buf && freeBuffers.length < 48) freeBuffers.push(msg.buf);
    if (
      (msg.type === 'needChunk' || msg.type === 'underrun') &&
      playing &&
      ((msg.generation ?? 0) | 0) === generation
    ) {
      if (typeof msg.consumedSeq === 'number' && msg.consumedSeq > ackedSeq) {
        ackedSeq = msg.consumedSeq;
      }
      if (typeof msg.targetChunks === 'number' && msg.targetChunks > targetChunks) {
        targetChunks = Math.max(4, Math.min(32, Math.round(msg.targetChunks)));
      }
      topUpBuffer();
    }
  };
}

self.onmessage = async (event: MessageEvent<MainInMsg>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'init') {
    sr = msg.sampleRate || 48000;
    compactDevice = Boolean(msg.compact);
    targetChunks = Math.max(4, Math.min(32, msg.targetChunks || 8));
    resonanceAmount = msg.resonanceAmount ?? 0.55;
    if (event.ports && event.ports[0]) {
      bindWorkletPort(event.ports[0]);
    }
    synth = new SpessaSynthProcessor(sr, {
      effectsEnabled: false,
      eventsEnabled: false,
      decodedSampleBudget: compactDevice ? 144 * 1024 * 1024 : 384 * 1024 * 1024,
    });
    await synth.ready;
    synth.setSystemParameter('effectsEnabled', false);
    synth.setSystemParameter('voiceCap', compactDevice ? 72 : 160);
    symp = new SympatheticResonanceEngine(sr, compactDevice ? 14 : 28);
    postMain({ type: 'ready' });
    return;
  }

  if (msg.type === 'loadBank') {
    try {
      if (!synth) throw new Error('Synthesizer not initialized');
      const bank = SoundBankLoader.fromArrayBuffer(msg.buffer);
      const isCompactPcm = !msg.multiChannel && msg.buffer.byteLength <= SF3_PREDECODE_MAX_BYTES;
      if (isCompactPcm) {
        // Decode all compact SF3 Vorbis samples once in-place inside Worker (zero runtime decode stalls!)
        for (const s of bank.samples) {
          if (s.isCompressed) s.getAudioData();
        }
      }
      synth.soundBankManager.addSoundBank(bank, 'main', 0);
      activeMultiChannel = Boolean(msg.multiChannel);
      activeBankPredecoded = isCompactPcm;
      warmedKeys.clear();
      channelPrograms.fill(-1);
      synth.programChange(0, 0);
      channelPrograms[0] = 0;
      for (let ch = 0; ch < 16; ch++) {
        synth.controllerChange(ch, 91, 0);
        synth.controllerChange(ch, 93, 0);
      }
      for (let ch = 1; ch < releaseCC.length; ch++) {
        synth.programChange(ch, 0);
        synth.controllerChange(ch, 72, activeMultiChannel ? 64 : releaseCC[ch]);
      }
      for (let i = 0; i < releaseCC.length; i++) {
        const ch = RESUME_CHANNEL + i;
        if (!activeMultiChannel) synth.programChange(ch, 0);
        synth.controllerChange(ch, 72, activeMultiChannel ? 64 : releaseCC[i]);
        synth.controllerChange(ch, 73, activeMultiChannel ? 64 : 112);
      }
      if (!activeMultiChannel && !activeBankPredecoded) {
        synth.programChange(WARMUP_CHANNEL, 0);
        synth.controllerChange(WARMUP_CHANNEL, 7, 0);
        synth.controllerChange(WARMUP_CHANNEL, 11, 0);
        prewarmUpcoming(0);
      }
      postMain({ type: 'bankReady', reqId: msg.reqId, id: msg.id });
    } catch (error) {
      postMain({
        type: 'bankError',
        reqId: msg.reqId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }

  if (msg.type === 'setTrack') {
    notes = msg.notes;
    duration = msg.duration;
    pedalEvents = msg.pedalEvents;
    return;
  }

  if (msg.type === 'hotReplace') {
    const sameLength = msg.notes.length === notes.length;
    const prevSongSec = songSec;
    notes = msg.notes;
    duration = msg.duration;
    pedalEvents = msg.pedalEvents;
    if (msg.warpToSec !== undefined) {
      songSec = Math.min(duration, msg.warpToSec);
      const dt = songSec - prevSongSec;
      for (const o of pendingOffs) {
        o.offSec = Math.max(songSec + 0.04, o.offSec + dt);
      }
      lastScheduledSec = songSec;
      if (sameLength) return;
    }
    if (!playing) return;
    const cutoff = Math.max(lastScheduledSec + 0.001, songSec + 0.03);
    let lo = 0;
    let hi = notes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (notes[mid].s <= cutoff) lo = mid + 1;
      else hi = mid;
    }
    nextIdx = lo;
    let plo = 0;
    let phi = pedalEvents.length;
    while (plo < phi) {
      const mid = (plo + phi) >> 1;
      if (pedalEvents[mid].time <= cutoff) plo = mid + 1;
      else phi = mid;
    }
    nextPedalIdx = plo;
    return;
  }

  if (msg.type === 'finishLiveStream') {
    liveStream = false;
    duration = Math.max(songSec + 0.2, msg.finalDuration);
    return;
  }

  if (msg.type === 'setResonance') {
    resonanceAmount = Math.max(0, Math.min(1.2, msg.amount));
    return;
  }

  if (msg.type === 'stop') {
    if (msg.generation >= generation) {
      generation = msg.generation;
      playing = false;
      liveStream = false;
      pendingOffs = [];
      activeNoteToken.fill(0);
      synth?.stopAll(true);
      symp?.reset();
    }
    return;
  }

  if (msg.type === 'play') {
    if (!synth || !workletPort) return;
    generation = msg.generation;
    chunkSeq = 0;
    ackedSeq = 0;
    playing = true;
    liveStream = Boolean(msg.liveStream);
    pendingOffs = [];
    activeNoteToken.fill(0);
    synth.stopAll(true);
    symp?.reset();

    songSec = Math.max(0, Math.min(msg.offsetSec, duration));
    if (songSec >= duration || songSec < 0) songSec = 0;
    lastScheduledSec = songSec - 0.02;

    // Locate first future note
    let lo = 0;
    let hi = notes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (notes[mid].s < songSec - 0.01) lo = mid + 1;
      else hi = mid;
    }
    nextIdx = lo;

    // Locate & restore damper pedal state
    let plo = 0;
    let phi = pedalEvents.length;
    while (plo < phi) {
      const mid = (plo + phi) >> 1;
      if (pedalEvents[mid].time < songSec) plo = mid + 1;
      else phi = mid;
    }
    nextPedalIdx = plo;
    if (plo > 0 && pedalEvents[plo - 1].down) {
      symp?.setPedal(true);
    }

    // Prewarm upcoming uncached Vorbis zones for 21-28 MB banks before filling chunks
    if (!activeBankPredecoded && !activeMultiChannel) {
      prewarmUpcoming(lo);
    }

    // Recover held sounding voices cleanly (softened attack on resume channels)
    const seen = new Set<number>();
    for (let i = lo - 1; i >= 0; i--) {
      const n = notes[i];
      const key = n.p + (activeMultiChannel ? (n.ch ?? 0) * 128 : 0);
      if (n.ch === 9 || seen.has(key)) continue;
      seen.add(key);
      if (n.s + n.d > songSec) {
        triggerNote(n, true, songSec);
      }
    }

    // Pre-fill ring buffer immediately (~106-170 ms default, adaptive up to ~680 ms)
    topUpBuffer();
  }
};
