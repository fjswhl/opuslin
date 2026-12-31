/**
 * Dedicated background Web Worker full-chain piano synthesizer & segmented renderer
 * (Acoustic Physics Engine 4.0).
 *
 * Runs the ENTIRE acoustic pipeline completely off the main thread AND off the
 * real-time OS audio thread (zero AudioWorklet, zero real-time ConvolverNode,
 * zero real-time JS/GC on iPadOS CoreAudio or Android AudioFlinger):
 *
 *   Sample-accurate 128-sample sequencer
 *     + Zone-Aware 3-Way Neighbor-Sample Round-Robin (`[native, lo-1, hi+1]`, `-shift` coarseTune)
 *     + Per-strike duplex micro-detuning & felt re-strike damping
 *     -> SpessaSynthProcessor (voiceCap 224 mobile / 384 desktop, per-voice SF2 ModEnv physics)
 *     -> Fast-FiLM-NEWT 4-Band Hammer-Felt & Copper-Bass Shaper (zero IMD, RMS-normalized LUTs)
 *     -> Sympathetic 3.0 (SoA 104-mode bank: 88 strings + 16 Steinway duplex + pedal-lift bloom)
 *     -> KeyOffReleaseBankPlayer (real dry key-off damper clips + OREL v2 pedalD/pedalU felt-rail)
 *     -> WorkerHallConvolver (True-Stereo 4-ch NUPOLA FFT + Dynamic Early/Diffuse Hall Send)
 *     -> WorkerMasterLimiter (DG Mastering Calibration: +5.0 dB, -2.5 dB 1.5:1 glue, -1.0 dBFS guard)
 *
 * Emits exact 1024-aligned stereo Float32 segments (`0.128/0.171 s` startup -> `0.34 s`
 * -> `0.68 s` -> `1.536 s` steady) directly to `pianoAudio.ts`, which schedules them via native
 * C++ `AudioBufferSourceNode.start(exactSampleTime)` with 3.5+ seconds of headroom.
 */
import { GeneratorTypes, SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';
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
import { FastFilmNewtShaper, type FilmNewtWeights } from './hammerFeltShaper';
import { KeyOffReleaseBankPlayer, type PedalClipZone, type ReleaseSampleZone } from './keyOffReleaseBank';
import { NeighborRoundRobinTable } from './neighborRoundRobin';
import { computeStrikeMicroVariation, DynamicHallSendController } from './pianoMicroAcoustics';
import { SympatheticResonanceEngine } from './sympatheticResonance';
import { CONV_BLOCK, WorkerHallConvolver } from './workerConvolver';
import { WorkerMasterLimiter } from './workerMasterLimiter';
import { clampPlaybackRate, DEFAULT_PLAYBACK_RATE } from '../store/playbackRate';

const BLOCK_SIZE = 128;
const BLOCKS_PER_CONV = CONV_BLOCK / BLOCK_SIZE; // 8 x 128 = 1024 frames
const RESUME_CHANNEL = 10;
const WARMUP_CHANNEL = 15;
const PREWARM_SLICE_SIZE_IDLE = 6;
const PREWARM_SLICE_SIZE_PLAY_STARTUP = 8;
const PREWARM_SLICE_SIZE_BETWEEN_SEGMENTS = 6;

// Segment lengths (all exact multiples of CONV_BLOCK = 1024 frames):
// - Seg 0: 6 * 1024 on mobile (~0.128 s -> ~25 ms render, instant start!) / 8 * 1024 on desktop
// - Seg 1: 16 * 1024 = 16,384 frames (~0.341 s @ 48 kHz)
// - Seg 2: 32 * 1024 = 32,768 frames (~0.683 s @ 48 kHz)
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
  rrVoices?: SynthVoiceInternal[];
}

interface SynthChannelInternal {
  channel?: number;
  noteOnID?: Uint32Array | number[];
  playingNotes?: boolean[];
  stopAllNotes?: (force?: boolean) => void;
}

interface SynthVoiceInternal {
  isActive?: boolean;
  isInRelease?: boolean;
  midiNote?: number;
  noteID?: number;
  channel?: number | SynthChannelInternal;
  overrideReleaseVolEnv?: number;
  modulatedGenerators?: Int16Array | Float32Array | number[];
  releaseVoice?: (currentTime: number) => void;
  rootKey?: number;
  wavetable?: {
    cursor?: number;
    end?: number;
    sampleData?: Float32Array;
    playbackStep?: number;
  };
  volEnv?: {
    attenuationCb: number;
    releaseStartCb: number;
    releaseStartTimeSamples: number;
    releaseDuration: number;
    sampleTime: number;
  };
}

function getVoiceChannel(v: SynthVoiceInternal): number | undefined {
  return typeof v.channel === 'number' ? v.channel : v.channel?.channel;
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
  lr?: Float32Array;
  rl?: Float32Array;
};

type SetReleaseBankMsg = {
  type: 'setReleaseBank';
  sampleRate: number;
  pcm?: Float32Array;
  left?: Float32Array;
  right?: Float32Array;
  zones: ReleaseSampleZone[];
  pedalDown?: PedalClipZone[];
  pedalUp?: PedalClipZone[];
  gain?: number;
};

type SetShaperWeightsMsg = {
  type: 'setShaperWeights';
  weights: FilmNewtWeights;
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
  | SetReleaseBankMsg
  | SetShaperWeightsMsg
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
let releasePlayer: KeyOffReleaseBankPlayer | null = null;
let feltShaper: FastFilmNewtShaper | null = null;
let hallConv: WorkerHallConvolver | null = null;
let limiter: WorkerMasterLimiter | null = null;
const neighborRR = new NeighborRoundRobinTable();
const hallSend = new DynamicHallSendController();
const voiceLogicalPitch = new WeakMap<object, number>();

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
let strikePrng = 0x243f6a88;
let pumpScheduled = false;
let prewarmToken = 0;
let prewarmTimer: ReturnType<typeof setTimeout> | null = null;
let prewarmCursorIdx = 0;
let prewarmHorizonSec = 0;
let prewarmRemainingPairs = 0;

const blkL = new Float32Array(BLOCK_SIZE);
const blkR = new Float32Array(BLOCK_SIZE);

function nextPrng(): number {
  strikePrng = (Math.imul(strikePrng, 1664525) + 1013904223) | 0;
  return (strikePrng >>> 0) / 4294967296;
}

function postMain(msg: unknown, transfer?: Transferable[]) {
  if (transfer) {
    (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(msg, transfer);
  } else {
    (self as unknown as { postMessage(m: unknown): void }).postMessage(msg);
  }
}

function clearWarmupChannel(): void {
  if (!synth) return;
  const warmupCh = synth.midiChannels?.[WARMUP_CHANNEL];
  if (warmupCh && typeof warmupCh.stopAllNotes === 'function') {
    warmupCh.stopAllNotes(true);
  } else if (!playing) {
    synth.stopAll(true);
  } else {
    synth.controllerChange(WARMUP_CHANNEL, 120, 0);
  }
}

function cancelDeferredPrewarm(): void {
  prewarmToken++;
  if (prewarmTimer !== null) {
    clearTimeout(prewarmTimer);
    prewarmTimer = null;
  }
  prewarmRemainingPairs = 0;
}

function initPrewarmPlan(startIdx: number): boolean {
  if (!synth || !bankLoaded || activeMultiChannel || !notes.length) {
    prewarmRemainingPairs = 0;
    return false;
  }
  const clampedIdx = Math.min(Math.max(0, startIdx), notes.length - 1);
  prewarmCursorIdx = clampedIdx;
  prewarmHorizonSec = (notes[clampedIdx]?.s ?? 0) + (compactDevice ? 25 : 40);
  prewarmRemainingPairs = compactDevice ? 48 : 72;
  return true;
}

function prewarmSlice(maxPairsInSlice: number): boolean {
  if (!synth || !bankLoaded || activeMultiChannel || !notes.length || prewarmRemainingPairs <= 0) {
    prewarmRemainingPairs = 0;
    return false;
  }
  const budget = Math.min(maxPairsInSlice, prewarmRemainingPairs);
  let warmed = 0;
  while (prewarmCursorIdx < notes.length && warmed < budget) {
    const n = notes[prewarmCursorIdx];
    if (n.s > prewarmHorizonSec) {
      prewarmRemainingPairs = 0;
      break;
    }
    prewarmCursorIdx++;
    if (n.ch === 9) continue;
    const velBucket = n.v < 56 ? 40 : n.v < 92 ? 74 : 110;
    const key = `${n.p}:${velBucket}`;
    if (warmedKeys.has(key)) continue;
    warmedKeys.add(key);
    synth.noteOn(WARMUP_CHANNEL, n.p, velBucket);
    synth.noteOff(WARMUP_CHANNEL, n.p);
    warmed++;
  }
  if (warmed > 0) {
    clearWarmupChannel();
    prewarmRemainingPairs = Math.max(0, prewarmRemainingPairs - warmed);
  }
  if (prewarmCursorIdx >= notes.length) {
    prewarmRemainingPairs = 0;
  }
  return prewarmRemainingPairs > 0;
}

function scheduleDeferredPrewarm(startIdx: number): void {
  cancelDeferredPrewarm();
  if (!initPrewarmPlan(startIdx)) return;
  const token = prewarmToken;
  const runSlice = () => {
    prewarmTimer = null;
    if (token !== prewarmToken || playing || !synth || !bankLoaded || activeMultiChannel) return;
    const hasMore = prewarmSlice(PREWARM_SLICE_SIZE_IDLE);
    if (hasMore && token === prewarmToken && !playing) {
      prewarmTimer = setTimeout(runSlice, 0);
    }
  };
  prewarmTimer = setTimeout(runSlice, 0);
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
    if (!v.isActive) continue;
    const logicalPitch = voiceLogicalPitch.get(v) ?? v.midiNote;
    if (logicalPitch !== pitch) continue;
    if (!v.isInRelease) {
      v.overrideReleaseVolEnv = dampTc;
    } else if (v.volEnv && v.volEnv.releaseDuration > dampSamples) {
      v.volEnv.releaseStartCb = v.volEnv.attenuationCb;
      v.volEnv.releaseStartTimeSamples = v.volEnv.sampleTime;
      v.volEnv.releaseDuration = dampSamples;
    }
  }
}

function applyPerStrikeMicroVariationToVoices(
  targetVoices: readonly SynthVoiceInternal[],
  isRapidRepeat: boolean,
  repeatRun: number,
  skipCursorJitter = false,
) {
  if (targetVoices.length === 0) return;
  const { detuneCents, cursorJitterSamples, fcJitterCents } = computeStrikeMicroVariation(
    sr,
    isRapidRepeat,
    repeatRun,
    nextPrng(),
    nextPrng(),
  );
  if (detuneCents === 0 && (skipCursorJitter || cursorJitterSamples === 0) && fcJitterCents === 0) return;

  for (let i = 0; i < targetVoices.length; i++) {
    const v = targetVoices[i];
    if (v.modulatedGenerators) {
      if (detuneCents !== 0) {
        v.modulatedGenerators[GeneratorTypes.fineTune] += detuneCents;
      }
      if (fcJitterCents !== 0) {
        const curFc = v.modulatedGenerators[GeneratorTypes.initialFilterFc];
        const modEnvFc = Math.max(0, v.modulatedGenerators[GeneratorTypes.modEnvToFilterFc] ?? 0);
        const effFc = curFc + modEnvFc;
        if (effFc < 13400) {
          v.modulatedGenerators[GeneratorTypes.initialFilterFc] = Math.max(
            1500,
            Math.min(13500, curFc + fcJitterCents),
          );
        }
      }
    }
    if (!skipCursorJitter && cursorJitterSamples > 0 && v.wavetable && typeof v.wavetable.cursor === 'number') {
      const maxCursor = typeof v.wavetable.end === 'number' ? Math.max(0, v.wavetable.end - 64) : 0;
      if (v.wavetable.cursor < 8 && v.wavetable.cursor + cursorJitterSamples < maxCursor) {
        v.wavetable.cursor += cursorJitterSamples;
      }
    }
  }
}

function collectFreshVoices(
  ch: number,
  synthPitch: number,
  expectedNoteId: number | null,
): SynthVoiceInternal[] {
  const voices = getSynthVoices();
  if (!voices) return [];
  const out: SynthVoiceInternal[] = [];
  for (let i = 0; i < voices.length; i++) {
    const v = voices[i];
    if (!v.isActive || v.isInRelease || v.midiNote !== synthPitch) continue;
    const vCh = getVoiceChannel(v);
    if (vCh !== undefined && vCh !== ch) continue;
    if (expectedNoteId !== null && v.noteID !== expectedNoteId) continue;
    if (v.volEnv && v.volEnv.sampleTime > 0) continue;
    out.push(v);
  }
  return out;
}

function halfPedalReleaseTimecents(pitch: number, pedalRelease: number): number {
  const u = Math.max(0, Math.min(1, (pitch - 24) / 64));
  const baseSec = 1.85 - 0.55 * u;
  const extSec = baseSec * (1.0 + 1.45 * Math.min(1, pedalRelease));
  return Math.round(1200 * Math.log2(extSec));
}

function applyHalfPedalReleaseOverride(
  pitch: number,
  ch: number,
  pedalRelease: number,
  rrVoices?: readonly SynthVoiceInternal[],
) {
  if (pedalRelease <= 0.02 || pitch >= UNDAMPED_TREBLE_MIDI) return;
  const tc = halfPedalReleaseTimecents(pitch, pedalRelease);
  if (rrVoices && rrVoices.length > 0) {
    for (let i = 0; i < rrVoices.length; i++) {
      const v = rrVoices[i];
      if (v.isActive && !v.isInRelease) v.overrideReleaseVolEnv = tc;
    }
    return;
  }
  const voices = getSynthVoices();
  if (!voices) return;
  for (let i = 0; i < voices.length; i++) {
    const v = voices[i];
    if (!v.isActive || v.isInRelease) continue;
    const logicalPitch = voiceLogicalPitch.get(v) ?? v.midiNote;
    if (logicalPitch !== pitch) continue;
    const vCh = getVoiceChannel(v);
    if (vCh !== undefined && vCh !== ch) continue;
    v.overrideReleaseVolEnv = tc;
  }
}

function releaseEventVoices(ev: PendingNoteOff): void {
  if (!synth) return;
  if (ev.rrVoices && ev.rrVoices.length > 0) {
    const nowTime = (synth as unknown as { currentTime?: number }).currentTime ?? 0;
    for (let i = 0; i < ev.rrVoices.length; i++) {
      const v = ev.rrVoices[i];
      if (v.isActive && !v.isInRelease && typeof v.releaseVoice === 'function') {
        v.releaseVoice(nowTime);
      }
    }
    return;
  }
  synth.noteOff(ev.ch, ev.pitch);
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
  let isRapidRepeat = false;
  let repeatRun = 0;
  // Subtle physical piano-action repetition variation on rapid same-key re-strikes:
  // breaks identical static-sample repetition without affecting phrasing or chord balance.
  if (!activeMultiChannel && !soften && !isDrum) {
    const dt = (blockTime - lastKeyStrikeSec[pitch]) / playbackRate;
    dtSinceSameKey = dt;
    if (dt > 0.005 && dt < 0.25) {
      repeatRun = Math.min(255, keyRepeatRun[pitch] + 1);
      keyRepeatRun[pitch] = repeatRun;
      isRapidRepeat = true;
      if (!n.softRepeat) {
        vel = Math.max(12, Math.min(127, vel + ((repeatRun & 1) ? -1 : 1)));
        if (dt < 0.14 && repeatRun >= 2) {
          ch = pitch >= 90 ? SOFT_REPEAT_HIGH_CHANNEL : SOFT_REPEAT_MID_CHANNEL;
        }
      }
    } else if (dt >= 0.25 || dt < 0) {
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
      releaseEventVoices(prev);
      if (prev.symp) symp?.noteOff(pitch, prev.unaCorda);
      activePianoOff[pitch] = null;
    }
  }

  // Zone-Aware 3-Way Neighbor-Sample Round-Robin for solo piano repeats:
  // selects `[native, lo-1, hi+1]` with exact `-shift` coarseTune & zero noteOnID collision!
  let rrVoices: SynthVoiceInternal[] | undefined;
  if (!activeMultiChannel && !soften && !isDrum && neighborRR.ready) {
    const cand = neighborRR.selectCandidate(pitch, isRapidRepeat, dtSinceSameKey);
    if (cand.shift !== 0) {
      const midiCh = (synth.midiChannels?.[ch] ?? null) as SynthChannelInternal | null;
      const prevOnId = midiCh?.noteOnID ? midiCh.noteOnID[cand.synthPitch] : null;
      const prevPlaying = midiCh?.playingNotes ? midiCh.playingNotes[cand.synthPitch] : false;
      synth.noteOn(ch, cand.synthPitch, vel);
      const spawned = collectFreshVoices(ch, cand.synthPitch, prevOnId);
      if (spawned.length > 0) {
        for (let i = 0; i < spawned.length; i++) {
          spawned[i].noteID = -1; // Isolate from normal synth.noteOff(ch, cand.synthPitch)
          voiceLogicalPitch.set(spawned[i], pitch);
        }
        if (midiCh?.noteOnID && prevOnId !== null) {
          midiCh.noteOnID[cand.synthPitch] = prevOnId;
        }
        if (midiCh?.playingNotes) {
          midiCh.playingNotes[cand.synthPitch] = prevPlaying;
        }
        neighborRR.applyToVoices(spawned, cand, pitch, sr);
        applyPerStrikeMicroVariationToVoices(spawned, isRapidRepeat, repeatRun, true);
        rrVoices = spawned;
      }
    } else {
      synth.noteOn(ch, pitch, vel);
      const spawned = collectFreshVoices(ch, pitch, null);
      for (let i = 0; i < spawned.length; i++) voiceLogicalPitch.set(spawned[i], pitch);
      neighborRR.applyToVoices(spawned, cand, pitch, sr);
      applyPerStrikeMicroVariationToVoices(spawned, isRapidRepeat, repeatRun, true);
    }
  } else {
    synth.noteOn(ch, pitch, vel);
    if (!activeMultiChannel && !soften && !isDrum) {
      const spawned = collectFreshVoices(ch, pitch, null);
      for (let i = 0; i < spawned.length; i++) voiceLogicalPitch.set(spawned[i], pitch);
      applyPerStrikeMicroVariationToVoices(spawned, isRapidRepeat, repeatRun);
    }
  }

  if (!activeMultiChannel && !soften && !isDrum) {
    feltShaper?.noteOn(pitch, vel, unaCordaDepth);
    hallSend.noteOn();
  }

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
    rrVoices,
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

  // Pre-record dynamic hall gains per 1024-sample block so Pass B (hall + limiter) runs
  // consecutively with 100% cache-hot IR tables (bit-exact output, ~2x lower hall CPU!).
  const useHall = Boolean(hallConv && hallConv.ready && reverbWet > 0.001);
  const blockEarlyWet = useHall ? new Float32Array(convBlocks) : null;
  const blockDiffuseWet = useHall ? new Float32Array(convBlocks) : null;

  // Pass A: Sample-accurate sequencing -> SpessaSynth -> Fast-FiLM-NEWT -> Sympathetic 3.0 -> Releases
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
            applyHalfPedalReleaseOverride(ev.pitch, ev.ch, ev.pedalRelease, ev.rrVoices);
          }
          releaseEventVoices(ev);
          if (ev.symp) symp?.noteOff(ev.pitch, ev.unaCorda);
          if (!activeMultiChannel && activePianoOff[ev.pitch] === ev) {
            activePianoOff[ev.pitch] = null;
          }
        }
      }
      if (offCount > 0) pendingOffs.splice(0, offCount);

      // 2. Continuous sustain-pedal depth events (half-pedaling, re-pedaling & sympathetic open-harp bloom;
      //    mechanical foot/damper-rail thump clips intentionally muted for clean concert-hall listening).
      while (nextPedalIdx < pedalEvents.length && pedalEvents[nextPedalIdx].time <= blockEnd) {
        const pev = pedalEvents[nextPedalIdx++];
        const nextDepth = pev.depth ?? (pev.down ? 1 : 0);
        symp?.setPedalDepth(nextDepth);
        feltShaper?.setPedalDepth(nextDepth);
        hallSend.setPedalDepth(nextDepth);
      }

      // 3. Sample-accurate note-ons (never trigger notes at or past an active loop boundary)
      const noteCutoff = loopEndSec !== null ? Math.min(blockEnd, loopEndSec - 1e-4) : blockEnd;
      while (nextIdx < notes.length && notes[nextIdx].s <= noteCutoff) {
        const n = notes[nextIdx++];
        if (n.s > lastScheduledSec) lastScheduledSec = n.s;
        triggerNote(n, false, Math.max(songSec, n.s));
      }

      // 4. Synthesize dry stereo block -> Fast-FiLM-NEWT 4-band shaper -> Sympathetic 3.0 -> Damper/Pedal clips
      blkL.fill(0);
      blkR.fill(0);
      synth.process(blkL, blkR, 0, BLOCK_SIZE);
      if (!activeMultiChannel && feltShaper) {
        feltShaper.processInPlace(blkL, blkR, BLOCK_SIZE);
      }
      if (symp && (resonanceAmount > 0.001 || symp.hasActiveProcessing)) {
        symp.mixInto(blkL, blkR, BLOCK_SIZE, resonanceAmount);
      }
      if (releasePlayer && releasePlayer.hasActiveVoices) {
        releasePlayer.mixInto(blkL, blkR, BLOCK_SIZE);
      }

      const dst = convOff + b * BLOCK_SIZE;
      left.set(blkL, dst);
      right.set(blkR, dst);
      songSec = blockEnd;
    }

    if (useHall) {
      if (activeMultiChannel) {
        blockEarlyWet![cb] = reverbWet;
        blockDiffuseWet![cb] = reverbWet;
      } else {
        const { earlyWet, diffuseWet } = hallSend.stepBlock(
          reverbWet,
          CONV_BLOCK / sr,
          symp?.currentPedalDepth ?? 0,
        );
        blockEarlyWet![cb] = earlyWet;
        blockDiffuseWet![cb] = diffuseWet;
      }
    }
  }

  // Pass B: Cache-hot True-Stereo 4-ch NUPOLA FFT Hall Convolution + DG Mastering Limiter
  if (useHall) {
    for (let cb = 0; cb < convBlocks; cb++) {
      hallConv!.processBlock1024InPlace(
        left,
        right,
        cb * CONV_BLOCK,
        blockEarlyWet![cb],
        blockDiffuseWet![cb],
      );
    }
  }
  if (limiter) {
    limiter.processInPlace(left, right, 0, totalFrames);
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
    if (!activeMultiChannel && prewarmRemainingPairs > 0) {
      prewarmSlice(PREWARM_SLICE_SIZE_BETWEEN_SEGMENTS);
    }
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
    symp = new SympatheticResonanceEngine(sr);
    // Keep synthetic mechanical pedal & key-off damper noise permanently off for clean concert-hall listening
    symp.setExternalPedalClipsActive(true);
    symp.setExternalReleaseBankActive(true);
    releasePlayer = new KeyOffReleaseBankPlayer(sr);
    feltShaper = new FastFilmNewtShaper(sr);
    hallConv = new WorkerHallConvolver(sr);
    limiter = new WorkerMasterLimiter(sr);
    postMain({ type: 'ready' });
    return;
  }

  if (msg.type === 'setHallIr') {
    if (!hallConv) hallConv = new WorkerHallConvolver(sr);
    hallConv.setImpulseResponse(msg.left, msg.right, msg.sampleRate || sr, msg.lr, msg.rl);
    return;
  }

  if (msg.type === 'setReleaseBank') {
    if (!releasePlayer) releasePlayer = new KeyOffReleaseBankPlayer(sr);
    releasePlayer.setBank({
      sampleRate: msg.sampleRate || sr,
      pcm: msg.pcm,
      left: msg.left,
      right: msg.right,
      zones: msg.zones ?? [],
      pedalDown: msg.pedalDown,
      pedalUp: msg.pedalUp,
      gain: msg.gain,
    });
    symp?.setExternalReleaseBankActive(true);
    symp?.setExternalPedalClipsActive(true);
    return;
  }

  if (msg.type === 'setShaperWeights') {
    if (!feltShaper) feltShaper = new FastFilmNewtShaper(sr);
    feltShaper.setWeights(msg.weights);
    return;
  }

  if (msg.type === 'setReverbWet') {
    reverbWet = Math.max(0, Math.min(0.85, msg.wet));
    return;
  }

  if (msg.type === 'loadBank') {
    cancelDeferredPrewarm();
    try {
      if (!synth) throw new Error('Synthesizer not initialized');
      const bank = SoundBankLoader.fromArrayBuffer(msg.buffer);
      if (!msg.multiChannel) {
        smoothPianoSoundBank(bank);
        neighborRR.buildFromSoundBank(bank);
      } else {
        neighborRR.clear();
      }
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
      }
      postMain({ type: 'bankReady', reqId: msg.reqId, id: msg.id });
      if (!activeMultiChannel && !playing) {
        scheduleDeferredPrewarm(0);
      }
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
      scheduleDeferredPrewarm(0);
    } else {
      cancelDeferredPrewarm();
    }
    return;
  }

  if (msg.type === 'hotReplace') {
    prewarmRemainingPairs = 0;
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
      cancelDeferredPrewarm();
      generation = msg.generation;
      playing = false;
      pendingOffs = [];
      activePianoOff.fill(null);
      synth?.stopAll(true);
      symp?.reset();
      releasePlayer?.reset();
      feltShaper?.reset();
      neighborRR.reset();
      hallSend.reset();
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
    cancelDeferredPrewarm();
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
    strikePrng = 0x243f6a88;
    synth.stopAll(true);
    symp?.reset();
    releasePlayer?.reset();
    feltShaper?.reset();
    neighborRR.reset();
    hallSend.reset();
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
      if (depth > 0.02) {
        symp?.setPedalDepth(depth);
        feltShaper?.setPedalDepth(depth);
        hallSend.setPedalDepth(depth);
      }
    }

    if (!activeMultiChannel && initPrewarmPlan(lo)) {
      prewarmSlice(PREWARM_SLICE_SIZE_PLAY_STARTUP);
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

    // Render startup segment synchronously for instant playback start (~15-25 ms),
    // then yield macrotasks between subsequent segments so seeks preempt immediately!
    renderOneSegment();
    if (playing && songSec < targetSongSec) {
      schedulePump();
    }
  }
};
