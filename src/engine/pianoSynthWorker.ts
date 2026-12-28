/**
 * Dedicated background Web Worker full-chain piano synthesizer & segmented renderer.
 *
 * Runs the ENTIRE acoustic pipeline completely off the main thread AND off the
 * real-time OS audio thread (zero AudioWorklet, zero real-time ConvolverNode,
 * zero real-time JS/GC on iPadOS CoreAudio or Android AudioFlinger):
 *
 *   Sample-accurate 128-sample sequencer
 *     -> SpessaSynthProcessor (voiceCap 128 mobile / 200 desktop)
 *     -> Click-free SympatheticResonanceEngine (smooth steal-tail decay)
 *     -> WorkerHallConvolver (exact UPOLA stereo FFT concert hall IR + 90 Hz HP)
 *     -> WorkerMasterLimiter (+2.5 dB monitor + 3:1 soft-knee + C1 true-peak ceiling)
 *
 * Emits exact 1024-aligned stereo Float32 segments (`0.256 s` startup -> `0.512 s`
 * -> `1.536 s` steady) directly to `pianoAudio.ts`, which schedules them via native
 * C++ `AudioBufferSourceNode.start(exactSampleTime)` with 3.5+ seconds of headroom.
 */
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';
import type { SimpleNote } from './arpeggio';
import {
  pianoChannel,
  releaseCC,
  SOFT_REPEAT_CHANNELS,
  SOFT_REPEAT_HIGH_CHANNEL,
  SOFT_REPEAT_MID_CHANNEL,
  UNDAMPED_TREBLE_MIDI,
} from './performance/playback';
import { smoothPianoSoundBank } from './soundBankSmoothing';
import { SympatheticResonanceEngine } from './sympatheticResonance';
import { CONV_BLOCK, WorkerHallConvolver, WorkerMasterLimiter } from './workerConvolver';
import { clampPlaybackRate, DEFAULT_PLAYBACK_RATE } from '../store/playbackRate';

const BLOCK_SIZE = 128;
const BLOCKS_PER_CONV = CONV_BLOCK / BLOCK_SIZE; // 8 x 128 = 1024 frames
const RESUME_CHANNEL = 10;
const WARMUP_CHANNEL = 15;

// Segment lengths (all exact multiples of CONV_BLOCK = 1024 frames):
// - Seg 0: 6 * 1024 on mobile (~0.128 s -> ~25 ms render, instant start!) / 8 * 1024 on desktop
// - Seg 1: 12 * 1024 = 12,288 frames (~0.256 s @ 48 kHz)
// - Seg 2: 24 * 1024 = 24,576 frames (~0.512 s @ 48 kHz)
// - Seg 3+: 72 * 1024 = 73,728 frames (~1.536 s @ 48 kHz -> ~2-3 segments = 3.5-4.5 s ahead!)
const STARTUP_SEG_CONV_BLOCKS_COMPACT = 6;
const STARTUP_SEG_CONV_BLOCKS_DESKTOP = 8;
const RAMP1_SEG_CONV_BLOCKS = 16;
const RAMP2_SEG_CONV_BLOCKS = 32;
const STEADY_SEG_CONV_BLOCKS = 72;

type PedalEvent = {
  time: number;
  down: boolean;
  depth?: number;
};

interface PendingNoteOff {
  offSec: number;
  ch: number;
  pitch: number;
  released: boolean;
  symp: boolean;
  unaCorda: number;
  pedalRelease: number;
}

interface SynthVoiceInternal {
  isActive?: boolean;
  isInRelease?: boolean;
  midiNote?: number;
  channel?: { channel?: number };
  overrideReleaseVolEnv?: number;
  volEnv?: {
    attenuationCb: number;
    releaseStartCb: number;
    releaseStartTimeSamples: number;
    releaseDuration: number;
    sampleTime: number;
  };
}

type InitMsg = {
  type: 'init';
  sampleRate: number;
  compact: boolean;
  resonanceAmount: number;
  reverbWet: number;
  playbackRate?: number;
};

type LoadBankMsg = {
  type: 'loadBank';
  reqId: number;
  id: string;
  buffer: ArrayBuffer;
  multiChannel: boolean;
};

type SetHallIrMsg = {
  type: 'setHallIr';
  sampleRate: number;
  left: Float32Array;
  right: Float32Array;
};

type SetReverbWetMsg = {
  type: 'setReverbWet';
  wet: number;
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
  targetSongSec: number;
  loopEndSec?: number | null;
  playbackRate?: number;
};

type RenderUntilMsg = {
  type: 'renderUntil';
  generation: number;
  targetSongSec: number;
  loopEndSec?: number | null;
};

type SetLoopEndMsg = {
  type: 'setLoopEnd';
  generation: number;
  loopEndSec: number | null;
};

type StopMsg = { type: 'stop'; generation: number };
type ResonanceMsg = { type: 'setResonance'; amount: number };
type SetPlaybackRateMsg = { type: 'setPlaybackRate'; playbackRate: number };

type MainInMsg =
  | InitMsg
  | LoadBankMsg
  | SetHallIrMsg
  | SetReverbWetMsg
  | SetTrackMsg
  | HotReplaceMsg
  | PlayMsg
  | RenderUntilMsg
  | SetLoopEndMsg
  | StopMsg
  | ResonanceMsg
  | SetPlaybackRateMsg;

// =========================================================================
// Worker State & Macrotask-Yielding Segmented Renderer
// =========================================================================
let synth: SpessaSynthProcessor | null = null;
let symp: SympatheticResonanceEngine | null = null;
let hallConv: WorkerHallConvolver | null = null;
let limiter: WorkerMasterLimiter | null = null;

let sr = 48000;
let compactDevice = false;
let resonanceAmount = 0.55;
let reverbWet = 0.28;
let playbackRate = DEFAULT_PLAYBACK_RATE;

let activeMultiChannel = false;
let bankLoaded = false;
const warmedKeys = new Set<string>();
const channelPrograms = new Int16Array(16).fill(-1);

let notes: SimpleNote[] = [];
let pedalEvents: PedalEvent[] = [];
let duration = 0;

let playing = false;
let generation = 0;
let segSeq = 0;
let songSec = 0;
let targetSongSec = 0;
let loopEndSec: number | null = null;
let lastScheduledSec = -1;
let nextIdx = 0;
let nextPedalIdx = 0;
let pendingOffs: PendingNoteOff[] = [];
const activePianoOff: Array<PendingNoteOff | null> = new Array(128).fill(null);
const lastKeyStrikeSec = new Float64Array(128).fill(-10);
const keyRepeatRun = new Uint8Array(128);
let pumpScheduled = false;

const blkL = new Float32Array(BLOCK_SIZE);
const blkR = new Float32Array(BLOCK_SIZE);

function postMain(msg: unknown, transfer?: Transferable[]) {
  if (transfer) {
    (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(msg, transfer);
  } else {
    (self as unknown as { postMessage(m: unknown): void }).postMessage(msg);
  }
}

function prewarmUpcoming(startIdx: number) {
  if (!synth || !bankLoaded || activeMultiChannel || !notes.length) return;
  const maxPairs = compactDevice ? 48 : 72;
  const startNote = notes[Math.min(Math.max(0, startIdx), notes.length - 1)];
  const horizon = (startNote?.s ?? 0) + (compactDevice ? 25 : 40);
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
  let i = pendingOffs.length;
  pendingOffs.push(ev);
  while (i > 0 && pendingOffs[i - 1].offSec > ev.offSec) {
    pendingOffs[i] = pendingOffs[i - 1];
    i--;
  }
  pendingOffs[i] = ev;
}

function getSynthVoices(): SynthVoiceInternal[] | null {
  const list = (synth as unknown as { voices?: SynthVoiceInternal[] } | null)?.voices;
  return Array.isArray(list) ? list : null;
}

/**
 * Physical felt-hammer re-strike damping for solo piano:
 * When the same key is re-struck rapidly (trills, repeated octaves, double-escapement),
 * smoothly damps any prior active or still-releasing voice of the exact same pitch over
 * 48-95 ms (register-calibrated) from its current attenuationCb with zero clicks.
 * Leaves all other pitches AND final trill landing notes completely untouched!
 */
function dampSupersededVoices(pitch: number) {
  const voices = getSynthVoices();
  if (!voices) return;
  const u = Math.max(0, Math.min(1, (pitch - 36) / 48));
  const dampSec = 0.095 - 0.047 * u; // bass ~95 ms -> mid ~71 ms -> treble ~48 ms
  const dampTc = Math.round(1200 * Math.log2(dampSec));
  const dampSamples = Math.max(256, Math.round(dampSec * sr));
  for (let i = 0; i < voices.length; i++) {
    const v = voices[i];
    if (!v.isActive || v.midiNote !== pitch) continue;
    if (!v.isInRelease) {
      v.overrideReleaseVolEnv = dampTc;
    } else if (v.volEnv && v.volEnv.releaseDuration > dampSamples) {
      v.volEnv.releaseStartCb = v.volEnv.attenuationCb;
      v.volEnv.releaseStartTimeSamples = v.volEnv.sampleTime;
      v.volEnv.releaseDuration = dampSamples;
    }
  }
}

/**
 * Continuous per-voice half-pedal release shaping on damped registers (`pitch < 89`):
 * smoothly scales Abbey's release envelope across `pedalRelease ∈ (0, 1]` without 5-step quantization.
 */
function applyHalfPedalReleaseOverride(pitch: number, ch: number, pedalRelease: number) {
  if (pedalRelease <= 0.02 || pitch >= UNDAMPED_TREBLE_MIDI) return;
  const voices = getSynthVoices();
  if (!voices) return;
  const u = Math.max(0, Math.min(1, (pitch - 24) / 64));
  const baseSec = 1.85 - 0.55 * u;
  const extSec = baseSec * (1.0 + 1.45 * Math.min(1, pedalRelease));
  const tc = Math.round(1200 * Math.log2(extSec));
  for (let i = 0; i < voices.length; i++) {
    const v = voices[i];
    if (!v.isActive || v.isInRelease || v.midiNote !== pitch) continue;
    if (v.channel?.channel !== undefined && v.channel.channel !== ch) continue;
    v.overrideReleaseVolEnv = tc;
  }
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
  let vel = Math.max(1, Math.min(127, soften ? Math.round(n.v / (1 + elapsed * 0.38)) : Math.round(n.v)));
  let ch = activeMultiChannel ? (n.ch ?? 0) : pianoChannel(n, soften);
  let dtSinceSameKey = 10;
  // Subtle physical piano-action repetition variation on rapid same-key re-strikes:
  // breaks identical static-sample repetition without affecting phrasing or chord balance.
  if (!activeMultiChannel && !soften && !isDrum) {
    const dt = (blockTime - lastKeyStrikeSec[pitch]) / playbackRate;
    dtSinceSameKey = dt;
    if (dt > 0.005 && dt < 0.28) {
      const run = Math.min(255, keyRepeatRun[pitch] + 1);
      keyRepeatRun[pitch] = run;
      if (!n.softRepeat) {
        vel = Math.max(12, Math.min(127, vel + ((run & 1) ? -1 : 1)));
        if (dt < 0.14 && run >= 2) {
          ch = pitch >= 90 ? SOFT_REPEAT_HIGH_CHANNEL : SOFT_REPEAT_MID_CHANNEL;
        }
      }
    } else if (dt >= 0.28 || dt < 0) {
      keyRepeatRun[pitch] = 0;
    }
    lastKeyStrikeSec[pitch] = blockTime;
  }
  const unaCordaDepth =
    !activeMultiChannel && !soften ? Math.max(0, Math.min(1, n.unaCorda ?? 0)) : 0;
  const prog = activeMultiChannel && ch !== 9 ? (n.prog ?? 0) : 0;

  if (activeMultiChannel && ch !== 9 && channelPrograms[ch] !== prog) {
    synth.programChange(ch, prog);
    channelPrograms[ch] = prog;
  }

  // For solo piano, re-striking an active or recently-released same key applies click-free
  // per-voice hammer-contact damping to superseded copies of that exact pitch, preventing
  // identical-sample comb-filter phasing, zombie voice leaks, and trill volume bloat.
  if (!activeMultiChannel) {
    const prev = activePianoOff[pitch];
    const hasRecentSameKey = Boolean((prev && !prev.released) || (dtSinceSameKey > 0.005 && dtSinceSameKey < 0.42));
    if (hasRecentSameKey) {
      dampSupersededVoices(pitch);
    }
    if (prev && !prev.released) {
      prev.released = true;
      synth.noteOff(prev.ch, pitch);
      if (prev.symp) symp?.noteOff(pitch, prev.unaCorda);
      activePianoOff[pitch] = null;
    }
  }

  synth.noteOn(ch, pitch, vel);

  const useSymp = !isDrum && (!activeMultiChannel || prog < 8);
  if (useSymp) symp?.noteOn(pitch, vel, unaCordaDepth);

  const offEv: PendingNoteOff = {
    offSec: blockTime + dur,
    ch,
    pitch,
    released: false,
    symp: useSymp,
    unaCorda: unaCordaDepth,
    pedalRelease: activeMultiChannel ? 0 : (n.pedalRelease ?? 0),
  };
  if (!activeMultiChannel) activePianoOff[pitch] = offEv;
  insertNoteOff(offEv);
}

function nextSegmentConvBlocks(): number {
  if (segSeq === 0) return compactDevice ? STARTUP_SEG_CONV_BLOCKS_COMPACT : STARTUP_SEG_CONV_BLOCKS_DESKTOP;
  if (segSeq === 1) return RAMP1_SEG_CONV_BLOCKS;
  if (segSeq === 2) return RAMP2_SEG_CONV_BLOCKS;
  return STEADY_SEG_CONV_BLOCKS;
}

function renderOneSegment(): void {
  if (!playing || !synth) return;
  const convBlocks = nextSegmentConvBlocks();
  const totalFrames = convBlocks * CONV_BLOCK;
  const left = new Float32Array(totalFrames);
  const right = new Float32Array(totalFrames);
  const startSongSec = songSec;
  const blockDur = (BLOCK_SIZE / sr) * playbackRate;
  const isFirstSeg = segSeq === 0;
  const endHorizon = duration + (reverbWet > 0.05 ? 2.2 : 1.5) * playbackRate;

  for (let cb = 0; cb < convBlocks; cb++) {
    const convOff = cb * CONV_BLOCK;
    for (let b = 0; b < BLOCKS_PER_CONV; b++) {
      const blockEnd = songSec + blockDur;

      // 1. Sample-accurate note-offs (strict 1:1 paired with noteOn — zero leaked voices)
      let offCount = 0;
      while (offCount < pendingOffs.length && pendingOffs[offCount].offSec <= blockEnd) {
        const ev = pendingOffs[offCount++];
        if (!ev.released) {
          ev.released = true;
          if (!activeMultiChannel && ev.pedalRelease > 0.02) {
            applyHalfPedalReleaseOverride(ev.pitch, ev.ch, ev.pedalRelease);
          }
          synth.noteOff(ev.ch, ev.pitch);
          if (ev.symp) symp?.noteOff(ev.pitch, ev.unaCorda);
          if (!activeMultiChannel && activePianoOff[ev.pitch] === ev) {
            activePianoOff[ev.pitch] = null;
          }
        }
      }
      if (offCount > 0) pendingOffs.splice(0, offCount);

      // 2. Continuous sustain-pedal depth events (supports true half-pedaling & re-pedaling)
      while (nextPedalIdx < pedalEvents.length && pedalEvents[nextPedalIdx].time <= blockEnd) {
        const pev = pedalEvents[nextPedalIdx++];
        symp?.setPedalDepth(pev.depth ?? (pev.down ? 1 : 0));
      }

      // 3. Sample-accurate note-ons (never trigger notes at or past an active loop boundary)
      const noteCutoff = loopEndSec !== null ? Math.min(blockEnd, loopEndSec - 1e-4) : blockEnd;
      while (nextIdx < notes.length && notes[nextIdx].s <= noteCutoff) {
        const n = notes[nextIdx++];
        if (n.s > lastScheduledSec) lastScheduledSec = n.s;
        triggerNote(n, false, Math.max(songSec, n.s));
      }

      // 4. Synthesize dry stereo block + click-free sympathetic resonance
      blkL.fill(0);
      blkR.fill(0);
      synth.process(blkL, blkR, 0, BLOCK_SIZE);
      if (symp && (resonanceAmount > 0.001 || symp.hasActiveProcessing)) {
        symp.mixInto(blkL, blkR, BLOCK_SIZE, resonanceAmount);
      }

      const dst = convOff + b * BLOCK_SIZE;
      left.set(blkL, dst);
      right.set(blkR, dst);
      songSec = blockEnd;
    }

    // 5. Partitioned FFT stereo concert hall convolution (continuous FDL & overlap across segments!)
    if (hallConv && hallConv.ready && reverbWet > 0.001) {
      hallConv.processBlock1024InPlace(left, right, convOff, reverbWet);
    }

    // 6. Mastering limiter + C1 true-peak soft-clipper (-0.89 dBFS ceiling, 0 hard clips)
    limiter?.processInPlace(left, right, convOff, CONV_BLOCK);
  }

  // Click-free 4 ms micro-fade-in when resuming/seeking mid-piece
  if (isFirstSeg && startSongSec > 0.01) {
    const fadeIn = Math.min(Math.round(0.004 * sr), totalFrames);
    for (let i = 0; i < fadeIn; i++) {
      const g = i / fadeIn;
      left[i] *= g;
      right[i] *= g;
    }
  }

  let ended = false;
  let loopEnded = false;
  let outFrames = totalFrames;
  let outLeft = left;
  let outRight = right;
  let endSongSec = songSec;

  if (loopEndSec !== null && startSongSec < loopEndSec && songSec >= loopEndSec) {
    loopEnded = true;
    playing = false;
    outFrames = Math.max(
      1,
      Math.min(totalFrames, Math.round(((loopEndSec - startSongSec) / playbackRate) * sr)),
    );
    endSongSec = loopEndSec;
    if (outFrames < totalFrames) {
      outLeft = left.slice(0, outFrames);
      outRight = right.slice(0, outFrames);
    }
    // Gentle 12 ms cosine fade-out at the loop wrap boundary so repeats are strictly click-free
    const fadeOut = Math.min(Math.round(0.012 * sr), outFrames);
    const startIdx = outFrames - fadeOut;
    for (let i = 0; i < fadeOut; i++) {
      const g = 0.5 * (1 + Math.cos((Math.PI * (i + 1)) / fadeOut));
      outLeft[startIdx + i] *= g;
      outRight[startIdx + i] *= g;
    }
  } else if (songSec >= endHorizon) {
    ended = true;
    playing = false;
    // Gentle 10 ms cosine fade-out on final segment so piece end is strictly click-free
    const fadeOut = Math.min(Math.round(0.01 * sr), totalFrames);
    const startIdx = totalFrames - fadeOut;
    for (let i = 0; i < fadeOut; i++) {
      const g = 0.5 * (1 + Math.cos((Math.PI * (i + 1)) / fadeOut));
      outLeft[startIdx + i] *= g;
      outRight[startIdx + i] *= g;
    }
  }

  const seq = segSeq++;
  postMain(
    {
      type: 'segment',
      generation,
      seq,
      startSongSec,
      endSongSec,
      frames: outFrames,
      ended,
      loopEnded,
      left: outLeft,
      right: outRight,
    },
    [outLeft.buffer, outRight.buffer],
  );
}

function schedulePump(): void {
  if (pumpScheduled || !playing || songSec >= targetSongSec) return;
  pumpScheduled = true;
  // Yield one macrotask between segments so stop / seek messages preempt immediately!
  setTimeout(() => {
    pumpScheduled = false;
    if (!playing || songSec >= targetSongSec) return;
    renderOneSegment();
    if (playing && songSec < targetSongSec) {
      schedulePump();
    }
  }, 0);
}

self.onmessage = async (event: MessageEvent<MainInMsg>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'init') {
    sr = msg.sampleRate || 48000;
    compactDevice = Boolean(msg.compact);
    resonanceAmount = msg.resonanceAmount ?? 0.55;
    reverbWet = msg.reverbWet ?? 0.28;
    playbackRate = clampPlaybackRate(msg.playbackRate ?? DEFAULT_PLAYBACK_RATE);
    synth = new SpessaSynthProcessor(sr, {
      effectsEnabled: false,
      eventsEnabled: false,
      decodedSampleBudget: compactDevice ? 160 * 1024 * 1024 : 384 * 1024 * 1024,
    });
    await synth.ready;
    synth.setSystemParameter('effectsEnabled', false);
    // Generous voice headroom (224 mobile / 384 desktop) prevents zero-fade hard voice-stealing
    // pops on dense, pedaled virtuoso passages (idle voice slots cost zero CPU).
    synth.setSystemParameter('voiceCap', compactDevice ? 224 : 384);
    symp = new SympatheticResonanceEngine(sr, compactDevice ? 24 : 36);
    hallConv = new WorkerHallConvolver(sr);
    limiter = new WorkerMasterLimiter(sr);
    postMain({ type: 'ready' });
    return;
  }

  if (msg.type === 'setHallIr') {
    if (!hallConv) hallConv = new WorkerHallConvolver(sr);
    hallConv.setImpulseResponse(msg.left, msg.right, msg.sampleRate || sr);
    return;
  }

  if (msg.type === 'setReverbWet') {
    reverbWet = Math.max(0, Math.min(0.85, msg.wet));
    return;
  }

  if (msg.type === 'loadBank') {
    try {
      if (!synth) throw new Error('Synthesizer not initialized');
      const bank = SoundBankLoader.fromArrayBuffer(msg.buffer);
      if (!msg.multiChannel) smoothPianoSoundBank(bank);
      synth.soundBankManager.addSoundBank(bank, 'main', 0);
      bankLoaded = true;
      activeMultiChannel = Boolean(msg.multiChannel);
      warmedKeys.clear();
      lastKeyStrikeSec.fill(-10);
      keyRepeatRun.fill(0);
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
      for (const cfg of SOFT_REPEAT_CHANNELS) {
        if (!activeMultiChannel) synth.programChange(cfg.ch, 0);
        synth.controllerChange(cfg.ch, 7, activeMultiChannel ? 100 : cfg.cc7);
        synth.controllerChange(cfg.ch, 72, activeMultiChannel ? 64 : cfg.cc72);
        synth.controllerChange(cfg.ch, 73, activeMultiChannel ? 64 : cfg.cc73);
        synth.controllerChange(cfg.ch, 74, 64);
      }
      for (let i = 0; i < releaseCC.length; i++) {
        const ch = RESUME_CHANNEL + i;
        if (!activeMultiChannel) synth.programChange(ch, 0);
        synth.controllerChange(ch, 72, activeMultiChannel ? 64 : releaseCC[i]);
        synth.controllerChange(ch, 73, activeMultiChannel ? 64 : 112);
      }
      if (!activeMultiChannel) {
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
    if (!playing && !activeMultiChannel) {
      prewarmUpcoming(0);
    }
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
    // Align strictly to the worker's exact rendered sample cursor (never add +30 ms
    // which would silently skip notes falling right after the rendered boundary!).
    const cutoff = Math.max(lastScheduledSec + 1e-4, songSec);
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

  if (msg.type === 'setResonance') {
    resonanceAmount = Math.max(0, Math.min(1.2, msg.amount));
    return;
  }

  if (msg.type === 'setPlaybackRate') {
    playbackRate = clampPlaybackRate(msg.playbackRate);
    return;
  }

  if (msg.type === 'stop') {
    if (msg.generation >= generation) {
      generation = msg.generation;
      playing = false;
      pendingOffs = [];
      activePianoOff.fill(null);
      synth?.stopAll(true);
      symp?.reset();
      hallConv?.reset();
      limiter?.reset();
    }
    return;
  }

  if (msg.type === 'setLoopEnd') {
    if (((msg.generation ?? 0) | 0) === generation) {
      loopEndSec = msg.loopEndSec !== null && Number.isFinite(msg.loopEndSec) && msg.loopEndSec > 0
        ? msg.loopEndSec
        : null;
    }
    return;
  }

  if (msg.type === 'renderUntil') {
    if (playing && ((msg.generation ?? 0) | 0) === generation) {
      if (msg.loopEndSec !== undefined) {
        loopEndSec = msg.loopEndSec !== null && Number.isFinite(msg.loopEndSec) && msg.loopEndSec > 0
          ? msg.loopEndSec
          : null;
      }
      const cappedTarget = loopEndSec !== null ? Math.min(msg.targetSongSec, loopEndSec) : msg.targetSongSec;
      if (cappedTarget > targetSongSec) {
        targetSongSec = cappedTarget;
      }
      schedulePump();
    }
    return;
  }

  if (msg.type === 'play') {
    if (!synth) return;
    generation = msg.generation;
    if (msg.playbackRate !== undefined) {
      playbackRate = clampPlaybackRate(msg.playbackRate);
    }
    segSeq = 0;
    playing = true;
    pendingOffs = [];
    activePianoOff.fill(null);
    lastKeyStrikeSec.fill(-10);
    keyRepeatRun.fill(0);
    synth.stopAll(true);
    symp?.reset();
    hallConv?.reset();
    limiter?.reset();

    songSec = Math.max(0, Math.min(msg.offsetSec, duration));
    if (songSec >= duration || songSec < 0) songSec = 0;
    loopEndSec =
      msg.loopEndSec !== undefined && msg.loopEndSec !== null && Number.isFinite(msg.loopEndSec) && msg.loopEndSec > songSec + 1e-4
        ? msg.loopEndSec
        : null;
    const rawTarget = Math.max(songSec + 0.25, msg.targetSongSec);
    targetSongSec = loopEndSec !== null ? Math.min(rawTarget, loopEndSec) : rawTarget;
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
    if (plo > 0) {
      const prevPed = pedalEvents[plo - 1];
      const depth = prevPed.depth ?? (prevPed.down ? 1 : 0);
      if (depth > 0.02) symp?.setPedalDepth(depth);
    }

    if (!activeMultiChannel) {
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

    // Render startup 0.256 s segment synchronously for instant playback start (~15-25 ms),
    // then yield macrotasks between subsequent segments so seeks preempt immediately!
    renderOneSegment();
    if (playing && songSec < targetSongSec) {
      schedulePump();
    }
  }
};
