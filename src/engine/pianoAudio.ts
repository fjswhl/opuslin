import {
  DEFAULT_HALL_ID,
  DEFAULT_RESONANCE_AMOUNT,
  DEFAULT_REVERB_WET,
  DEFAULT_TIMBRE_ID,
} from './audioDefaults';
import { primeMediaSessionAudio } from './mediaSession';
import { configureAudioSession, isCompactAudioDevice, playbackContext } from './playbackContext';
import { loadKeyBank, type KeyBank } from './keyBank';
import { finishStart } from '../store/playbackMetrics';
import { clampPlaybackRate, DEFAULT_PLAYBACK_RATE } from '../store/playbackRate';
import {
  extractPedalDepthEvents,
  pianoChannel,
  releaseCC,
  SOFT_REPEAT_CHANNELS,
  type PedalDepthEvent,
} from './performance/playback';
import type { Pedal } from './performance/types';
import { LocalizedError, t, message, type DisplayText } from '../i18n';
import { Midi } from '@tonejs/midi';
import { releaseUrl, soundfonts } from './assetRelease';
import type { AssetProgress } from './assetPacks';
import type { SimpleNote } from './arpeggio';
import type { LoopRange } from './loopRange';
import { notesToMidiBytes } from './takeMidi';

// AudioWorklet requests are absent from Resource Timing. On a direct first
// visit, also pass the requested module through the worker once it takes over.
function addWorklet(ctx: BaseAudioContext, path: string) {
  if (import.meta.env.PROD && 'serviceWorker' in navigator && !navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      void fetch(path, { priority: 'low' }).catch(() => {});
    }, { once: true });
  }
  return ctx.audioWorklet.addModule(path);
}

const SOFT_CLIP_DRIVE = 4.0;
const MOBILE_IR_MAX_SEC = 1.4;
const DESKTOP_IR_MAX_SEC = 2.6;
const NORMAL_LOOKAHEAD_SEC = 6.0;
const HIDDEN_LOOKAHEAD_SEC = 18.0;
const HIDDEN_LOOKAHEAD_COMPACT_SEC = 15.0;
const PREVIEW_LOOKAHEAD_SEC = 0.65;
const PREVIEW_HIDDEN_LOOKAHEAD_SEC = 4.0;
const PREVIEW_MAX_VOICES = 96;
const PREVIEW_HIDDEN_MAX_VOICES = 144;

type AudioContextStateEx = AudioContextState | 'interrupted';
type TimerHandle = ReturnType<typeof globalThis.setTimeout>;

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && Boolean(document.hidden);
}

function unrefTimer(id: TimerHandle): TimerHandle {
  if (typeof id === 'object' && id !== null && 'unref' in id) {
    (id as { unref?: () => void }).unref?.();
  }
  return id;
}

let softClipCurveCache: Float32Array<ArrayBuffer> | undefined;

/**
 * Odd-length C1-continuous soft-peak transfer curve over input range
 * [-SOFT_CLIP_DRIVE, +SOFT_CLIP_DRIVE] (pre-scaled by 1 / SOFT_CLIP_DRIVE into
 * Web Audio's [-1, +1] WaveShaper domain).
 * - Linear (bit-transparent, zero harmonics) up to |x| <= 0.72 (-2.85 dBFS).
 * - Smooth tanh knee asymptotically approaching +/-0.94 above 0.72 so transient
 *   peaks up to +12 dBFS can never hard-clip at iOS CoreAudio / DAC output.
 */
function getSoftClipCurve(): Float32Array<ArrayBuffer> {
  if (softClipCurveCache) return softClipCurveCache;
  const size = 4097;
  const mid = (size - 1) / 2;
  const knee = 0.72;
  const ceiling = 0.94;
  const headroom = ceiling - knee;
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const u = (i - mid) / mid;
    const x = u * SOFT_CLIP_DRIVE;
    const ax = Math.abs(x);
    const y = ax <= knee ? ax : knee + headroom * Math.tanh((ax - knee) / headroom);
    curve[i] = x < 0 ? -y : y;
  }
  curve[mid] = 0;
  softClipCurveCache = curve;
  return curve;
}

export interface ReleaseBankZone {
  midi: number;
  minKey: number;
  maxKey: number;
  offset: number;
  length: number;
  gain?: number;
}

export interface ReleaseBankPedalClip {
  offset: number;
  length: number;
  gain?: number;
}

interface DecodedHallIr {
  sampleRate: number;
  left: Float32Array;
  right: Float32Array;
  lr?: Float32Array;
  rl?: Float32Array;
}

interface ParsedPcmWav {
  sampleRate: number;
  numChannels: number;
  channels: Float32Array[];
  orelMeta?: {
    version?: number;
    sampleRate?: number;
    gain?: number;
    zones?: ReleaseBankZone[];
    pedalDown?: ReleaseBankPedalClip[];
    pedalUp?: ReleaseBankPedalClip[];
  };
}

/**
 * Safari/WebKit-safe RIFF PCM WAV parser supporting 1/2/4-channel 16-bit, 24-bit,
 * and 32-bit float WAVs plus optional `OREL` JSON metadata chunks (damper release atlas).
 * Returns null for non-PCM / compressed / truncated payloads so callers fall back cleanly.
 */
function parsePcmWav(ab: ArrayBuffer): ParsedPcmWav | null {
  if (ab.byteLength < 44) return null;
  const view = new DataView(ab);
  const tag = (off: number) =>
    String.fromCharCode(
      view.getUint8(off),
      view.getUint8(off + 1),
      view.getUint8(off + 2),
      view.getUint8(off + 3),
    );
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null;

  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;
  let orelMeta: ParsedPcmWav['orelMeta'];

  let pos = 12;
  while (pos + 8 <= ab.byteLength) {
    const id = tag(pos);
    const size = view.getUint32(pos + 4, true);
    const body = pos + 8;
    if (body + size > ab.byteLength) break;

    if (id === 'fmt ' && size >= 16) {
      audioFormat = view.getUint16(body, true);
      numChannels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
      // WAVE_FORMAT_EXTENSIBLE (0xFFFE) embeds the subformat code in bytes 24..25
      if (audioFormat === 0xfffe && size >= 26) {
        audioFormat = view.getUint16(body + 24, true);
      }
    } else if (id === 'data') {
      dataOffset = body;
      dataSize = size;
    } else if (id === 'OREL' && size > 2) {
      try {
        const text = new TextDecoder('utf-8').decode(new Uint8Array(ab, body, size)).trim();
        orelMeta = JSON.parse(text) as ParsedPcmWav['orelMeta'];
      } catch {
        // Ignore malformed metadata chunk
      }
    }
    pos = body + size + (size & 1);
  }

  if (
    dataOffset < 0 ||
    numChannels < 1 ||
    numChannels > 8 ||
    sampleRate < 8000 ||
    (audioFormat !== 1 && audioFormat !== 3)
  ) {
    return null;
  }
  const bytesPerSample = bitsPerSample >> 3;
  if (
    (audioFormat === 1 && bitsPerSample !== 16 && bitsPerSample !== 24) ||
    (audioFormat === 3 && bitsPerSample !== 32)
  ) {
    return null;
  }
  const frameBytes = bytesPerSample * numChannels;
  const frames = Math.floor(dataSize / frameBytes);
  if (frames <= 0) return null;

  const channels = Array.from({ length: numChannels }, () => new Float32Array(frames));
  let off = dataOffset;
  if (audioFormat === 1 && bitsPerSample === 16) {
    for (let i = 0; i < frames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        channels[ch][i] = view.getInt16(off, true) / 32768;
        off += 2;
      }
    }
  } else if (audioFormat === 1 && bitsPerSample === 24) {
    for (let i = 0; i < frames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const b0 = view.getUint8(off);
        const b1 = view.getUint8(off + 1);
        const b2 = view.getInt8(off + 2);
        channels[ch][i] = ((b2 << 16) | (b1 << 8) | b0) / 8388608;
        off += 3;
      }
    }
  } else {
    for (let i = 0; i < frames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        channels[ch][i] = view.getFloat32(off, true);
        off += 4;
      }
    }
  }

  return { sampleRate, numChannels, channels, orelMeta };
}

/**
 * Clean 4-tap Catmull-Rom cubic channel resampler for IRs and release clips.
 */
function resampleChannel(src: Float32Array, srcRate: number, dstRate: number): Float32Array {
  if (srcRate === dstRate || src.length === 0) return src.slice();
  const ratio = srcRate / dstRate;
  const outLen = Math.max(1, Math.round(src.length / ratio));
  const out = new Float32Array(outLen);
  const last = src.length - 1;
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i1 = Math.floor(pos);
    const t = pos - i1;
    const x0 = src[i1 > 0 ? i1 - 1 : 0];
    const x1 = src[i1 <= last ? i1 : last];
    const x2 = src[i1 + 1 <= last ? i1 + 1 : last];
    const x3 = src[i1 + 2 <= last ? i1 + 2 : last];
    const a0 = -0.5 * x0 + 1.5 * x1 - 1.5 * x2 + 0.5 * x3;
    const a1 = x0 - 2.5 * x1 + 2.0 * x2 - 0.5 * x3;
    const a2 = -0.5 * x0 + 0.5 * x2;
    out[i] = ((a0 * t + a1) * t + a2) * t + x1;
  }
  return out;
}

function trimChannelArray(src: Float32Array, sampleRate: number, maxSec: number): Float32Array {
  const maxLen = Math.max(1, Math.round(maxSec * sampleRate));
  if (src.length <= maxLen) return src;
  const out = src.subarray(0, maxLen).slice();
  const fadeLen = Math.min(Math.round(0.25 * sampleRate), maxLen >> 1);
  const fadeStart = maxLen - fadeLen;
  for (let i = 0; i < fadeLen; i++) {
    const w = 0.5 * (1 + Math.cos((Math.PI * (i + 1)) / fadeLen));
    out[fadeStart + i] *= w;
  }
  return out;
}

/**
 * Shorten long concert-hall impulse responses (3–8 s) on touch/mobile devices
 * with a smooth 250 ms cosine fade-out to reduce ConvolverNode FFT load by 55–82%.
 */
function trimIrForMobile(ctx: AudioContext, buf: AudioBuffer, maxSec = MOBILE_IR_MAX_SEC): AudioBuffer {
  if (buf.duration <= maxSec) return buf;
  const len = Math.max(1, Math.round(maxSec * buf.sampleRate));
  const fadeLen = Math.min(Math.round(0.25 * buf.sampleRate), len >> 1);
  const trimmed = ctx.createBuffer(buf.numberOfChannels, len, buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch);
    const dst = trimmed.getChannelData(ch);
    dst.set(src.subarray(0, len));
    const fadeStart = len - fadeLen;
    for (let i = 0; i < fadeLen; i++) {
      const w = 0.5 * (1 + Math.cos((Math.PI * (i + 1)) / fadeLen));
      dst[fadeStart + i] *= w;
    }
  }
  return trimmed;
}

export interface PianoPresetSpec {
  id: string;
  name: string;
  shortName: string;
  desc: string;
  engine: 'sf2' | 'preview';
  sf2Url?: string;
  sizeLabel?: string;
  multiChannel?: boolean;
}

type PedalEvent = PedalDepthEvent;

/**
 * Derives damper-pedal depth transitions from pedal-extended notes as a fallback when
 * raw CC64 events are not provided. When raw CC64 events exist, `resolvePedalEvents`
 * forwards their exact continuous depth (`0..1`) directly.
 */
function derivePedalEvents(notes: SimpleNote[]): PedalEvent[] {
  const spans: Array<[number, number, number]> = [];
  for (const n of notes) {
    if (n.ch === 9) continue;
    const extended = n.keyDuration !== undefined && n.d > n.keyDuration + 0.03;
    const partial = (n.pedalRelease ?? 0) > 0.05;
    if (!extended && !partial) continue;
    const start = Math.max(0, n.s + (n.keyDuration ?? 0.03));
    const end = n.s + Math.max(0.06, n.d);
    const depth = partial ? Math.max(0.45, Math.min(1, n.pedalRelease!)) : 1.0;
    if (end > start + 0.02) spans.push([start, end, depth]);
  }
  if (!spans.length) return [];
  spans.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number, number]> = [spans[0]];
  for (let i = 1; i < spans.length; i++) {
    const prev = merged[merged.length - 1];
    if (spans[i][0] <= prev[1] + 0.06) {
      if (spans[i][1] > prev[1]) prev[1] = spans[i][1];
      if (spans[i][2] > prev[2]) prev[2] = spans[i][2];
    } else {
      merged.push(spans[i]);
    }
  }
  const events: PedalEvent[] = [];
  for (const [start, end, depth] of merged) {
    events.push({ time: start, down: depth >= 0.42, depth }, { time: end, down: false, depth: 0 });
  }
  return events;
}

function resolvePedalEvents(notes: SimpleNote[], pedals?: readonly Pedal[]): PedalEvent[] {
  const continuous = extractPedalDepthEvents(pedals);
  return continuous.length ? continuous : derivePedalEvents(notes);
}

export interface HallIrSpec {
  id: string;
  name: string;
  shortName: string;
  url: string;
}

export const HALL_IR_PRESETS: HallIrSpec[] = [
  {
    id: 'musikverein',
    get name() { return t("维也纳金色大厅 (Musikverein)"); },
    get shortName() { return t("维也纳金色大厅"); },
    url: '/irs/musikverein_hall.wav',
  },
  {
    id: 'french_salon',
    get name() { return t("18 世纪法式沙龙"); },
    get shortName() { return t("法式沙龙"); },
    url: '/irs/french_salon.wav',
  },
  {
    id: 'la_scala',
    get name() { return t("米兰斯卡拉歌剧院 (La Scala)"); },
    get shortName() { return t("斯卡拉歌剧院"); },
    url: '/irs/la_scala_opera.wav',
  },
  {
    id: 'st_nicolaes',
    get name() { return t("圣尼古拉大教堂（深邃长混响）"); },
    get shortName() { return t("圣尼古拉大教堂"); },
    url: '/irs/st_nicolaes_church.wav',
  },
];

export const PREVIEW_TIMBRE_ID = 'piano_preview';
export const PIANO_PRESETS: PianoPresetSpec[] = [
  {
    id: 'abbey_steinway_d',
    get name() { return t("Abbey Road 施坦威 Model D（8.8 MB）"); },
    get shortName() { return t("Abbey 施坦威 D"); },
    get desc() { return t("Abbey Road 录音棚施坦威 Model D 音乐会大三角（5 力度层绒毡扩展）"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.abbey),
    sizeLabel: '8.8 MB',
  },
  {
    id: 'finalencore_g275',
    get name() { return t("FinalEncore G275 音乐会大三角（18 MB）"); },
    get shortName() { return t("FinalEncore G275 大三角"); },
    get desc() { return t("物理建模 30 音区 8 力度层 275 cm 音乐会大三角，木质共鸣丰满、强弱层次丝滑"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.g275),
    sizeLabel: '18 MB',
  },
  {
    id: 'ny_steinway_b_mellow',
    get name() { return t("纽约施坦威 Model B 温润版（20 MB）"); },
    get shortName() { return t("纽约施坦威 B"); },
    get desc() { return t("7 力度层纽约施坦威 Model B 立体声采样，温润细腻、动态均匀"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.nice),
    sizeLabel: '20 MB',
  },
  {
    id: 'chateau_grand_v22',
    get name() { return t("Chateau Grand v2.2 欧式大三角（24 MB）"); },
    get shortName() { return t("Chateau Grand v2.2 欧式三角"); },
    get desc() { return t("5 力度层欧式木质音乐会大三角，低频浑厚温润"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.chateau),
    sizeLabel: '24 MB',
  },
  {
    id: 'fazioli_f308',
    get name() { return t("Fazioli F308 旗舰大三角（28 MB）"); },
    get shortName() { return t("Fazioli F308 大三角"); },
    get desc() { return t("意大利 3.08 米 Fazioli F308 旗舰大三角，动态宽广通透"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.fazioli),
    sizeLabel: '28 MB',
  },
  {
    id: 'salamander_c5',
    get name() { return t("雅马哈 C5 三角（Salamander · 23 MB）"); },
    get shortName() { return t("Yamaha C5 三角"); },
    get desc() { return t("AKG C414 实录 8 力度层大三角，音准校准并搭配琴弦共鸣与音乐厅混响"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.salamander),
    sizeLabel: '18 MB',
  },
  {
    id: PREVIEW_TIMBRE_ID,
    get name() { return t("轻量试听钢琴"); },
    get shortName() { return t("轻量试听钢琴"); },
    get desc() { return t("使用同一架施坦威的轻量采样，长音会较早淡出。"); },
    engine: 'preview',
  },
  {
    id: 'musescore_general_gm',
    get name() { return t("MuseScore 全乐器合奏（38 MB）"); },
    get shortName() { return t("全乐器合奏"); },
    get desc() { return t("全套 128 种管弦、键盘与打击乐音色，适合多乐器扒谱原声回放"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.gm),
    sizeLabel: '38 MB',
    multiChannel: true,
  },
];

/** Multi-instrument General MIDI preset (128 instruments + drums). */
export const GM_TIMBRE_ID = 'musescore_general_gm';

/** Timbre preselected on load: Abbey Road Steinway D 5-Layer Expanded (~8.8 MB SF3). */
export { DEFAULT_TIMBRE_ID };

export const DEFAULT_TIMBRE =
  PIANO_PRESETS.find((preset) => preset.id === DEFAULT_TIMBRE_ID) ?? PIANO_PRESETS[0];

interface ActivePreviewVoice {
  src: AudioBufferSourceNode;
  gain: GainNode;
  midi: number;
  stopAt: number;
}

async function downloadSf2(
  spec: PianoPresetSpec,
  downloadBytes: typeof import('./download').downloadBytes,
  onProgress?: AssetProgress,
): Promise<ArrayBuffer> {
  const url = spec.sf2Url;
  if (!url) throw new LocalizedError("音色 {0} 缺少音源地址", spec.shortName);

  const bytes = await downloadBytes(url, onProgress);
  if (bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength) {
    return bytes.buffer;
  }
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

type Sf2BankSource =
  | { kind: 'preset'; spec: PianoPresetSpec }
  | { kind: 'custom'; file: File };

interface Sf2BankMeta {
  id: string;
  multiChannel: boolean;
  source: Sf2BankSource;
}

export type PianoPlaybackEventType =
  | 'play'
  | 'pause'
  | 'stop'
  | 'seek'
  | 'track'
  | 'end'
  | 'interrupted'
  | 'resumed'
  | 'position';

export type PianoPlaybackReason =
  | 'user'
  | 'system'
  | 'interrupted'
  | 'suspended'
  | 'ended'
  | 'seek'
  | 'track'
  | 'clock';

export interface PianoPlaybackSnapshot {
  event: PianoPlaybackEventType;
  reason: PianoPlaybackReason;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  interrupted: boolean;
}

export class StudioGrandPianoPlayer {
  // Unified Master Acoustic AudioContext & Chain
  // Engine A (preview): lazy dryBus -> hallConvolver -> limiter -> softClipper -> destination (disconnected during SF2/SF3!)
  // Engine B (SF2/3):   pianoSynthWorker (SpessaSynth + click-free resonance + UPOLA FFT hall reverb + limiter/clipper)
  //                     -> native C++ AudioBufferSourceNode segments (0.256s -> 0.512s -> 1.536s, 3.6s lookahead)
  //                     -> activeSegBus (GainNode) -> ctx.destination (ZERO AudioWorklet, ZERO real-time JS/Convolver!)
  private ctx: AudioContext | null = null;
  private dryBus: GainNode | null = null;
  private previewOutput: GainNode | null = null;
  private previewConnected = false;
  private hallConvolver: ConvolverNode | null = null;
  private hallWetGain: GainNode | null = null;
  private hallConvolverTrueStereo = false;
  private previewInitPromise: Promise<void> | null = null;

  // Real Concert Hall IR cache (raw ArrayBuffer for both live & offline contexts)
  private irRawCache = new Map<string, ArrayBuffer>();
  private irDecodedCache = new Map<string, DecodedHallIr>();
  public activeHallId = DEFAULT_HALL_ID;

  // Engine A: Instant Lightweight Preview Key Bank (bundled stereo samples)
  private activeVoices: ActivePreviewVoice[] = [];

  // Engine B: Full-Chain Background Worker Synth + Native C++ AudioBufferSourceNode Streaming
  private synthWorker: Worker | null = null;
  private workerInitPromise: Promise<Worker> | null = null;
  private bankReqId = 0;
  private pendingBankReqs = new Map<
    number,
    { resolve: () => void; reject: (err: Error) => void; id: string; multiChannel: boolean }
  >();
  private workerBankId: string | null = null;
  private workerBankMultiChannel = false;
  private syncedTrackRef: SimpleNote[] | null = null;
  private syncedHallId: string | null = null;
  private streamGeneration = 0;
  private streamClockReady = false;
  private activeSegBus: GainNode | null = null;
  private scheduledSources: AudioBufferSourceNode[] = [];
  private genAnchorAudioTime = 0;
  private genAnchorSample = 0;
  private genAnchorSongSec = 0;
  private genScheduledFrames = 0;
  private genScheduledSongEnd = 0;
  private genEndedScheduled = false;
  private genEndAudioTime = 0;
  private segPumpTimer: TimerHandle | null = null;
  private paramResyncTimer: TimerHandle | null = null;
  public underrunCount = 0;
  public scheduledSegmentCount = 0;

  private cachedOriginMs: number | null = null;
  private originSpeakerCalibrated = false;
  private calibratedLatencySec: number | null = null;
  private calibTimers: TimerHandle[] = [];
  private idleSuspendTimer: TimerHandle | null = null;
  private clockListeners = new Set<() => void>();
  private playbackListeners = new Set<(snapshot: PianoPlaybackSnapshot) => void>();
  private boundCtx: AudioContext | null = null;
  private visibilityAttached = false;
  private startingPlayback = false;
  private selfSuspending = false;
  private interruptedWhilePlaying = false;
  private resumeOnEndAfterInterruption?: () => void;
  private previewScheduleFn: (() => void) | null = null;
  private previewScheduledUntilSec = 0;

  // Retain only lightweight metadata for the active SoundFont bank; live bytes are
  // transferred zero-copy to the synth worker and reloaded on demand for offline WAV export.
  private sf2Bank?: Sf2BankMeta;
  private loadGeneration = 0;
  private activeMultiChannel = false;

  public activePresetId = DEFAULT_TIMBRE_ID;
  private preview?: KeyBank;
  public activeEngine: PianoPresetSpec['engine'] = 'sf2';
  public ready = false;
  public isPlaying = false;

  private reverbWet = DEFAULT_REVERB_WET;
  private resonanceAmount = DEFAULT_RESONANCE_AMOUNT;
  private _playbackRate = DEFAULT_PLAYBACK_RATE;
  private offsetSec = 0;
  private startAudioSec = 0;
  private timer: TimerHandle | null = null;
  private nextIdx = 0;
  private pedalEvents: PedalEvent[] = [];
  private lastScheduledSec = -1;
  private notes: SimpleNote[] = [];
  private duration = 0;
  private onEnd?: () => void;
  /** Natural end of a whole score. Manual stops never advance an album. */
  onScoreEnd?: () => void;
  private playRequest = 0;
  private loopRange: LoopRange | null = null;
  private loopPauseTimer: number | null = null;
  private inLoopPause = false;
  private genLoopEndedScheduled = false;
  private loopPassStartedBeforeEnd = false;

  getLoopRange(): LoopRange | null {
    return this.loopRange ? { ...this.loopRange } : null;
  }

  get isInLoopPause(): boolean {
    return this.inLoopPause;
  }

  private clearLoopPauseTimer() {
    if (this.loopPauseTimer !== null) {
      globalThis.clearTimeout(this.loopPauseTimer);
      this.loopPauseTimer = null;
    }
    this.inLoopPause = false;
  }

  setLoopRange(range: LoopRange | null) {
    const next = range ? { ...range } : null;
    this.loopRange = next;
    if (!next || !next.enabled) {
      if (this.inLoopPause) {
        const resumeAt = this.offsetSec;
        this.clearLoopPauseTimer();
        if (this.isPlaying) {
          void this.play(resumeAt, this.onEnd);
          return;
        }
      }
      if (this.isPlaying && this.activeEngine === 'sf2' && this.synthWorker) {
        this.synthWorker.postMessage({
          type: 'setLoopEnd',
          generation: this.streamGeneration,
          loopEndSec: null,
        });
      }
      return;
    }

    if (this.isPlaying && !this.inLoopPause) {
      const cur = this.getCurrentTime();
      this.loopPassStartedBeforeEnd = cur < next.endTime - 0.01;
      if (this.activeEngine === 'sf2' && this.synthWorker) {
        if (this.loopPassStartedBeforeEnd && this.genScheduledSongEnd > next.endTime + 0.02) {
          // Worker already pre-rendered past the new loop boundary; resync cleanly.
          void this.play(Math.max(0, Math.min(cur, next.endTime - 0.02)), this.onEnd);
        } else {
          this.synthWorker.postMessage({
            type: 'setLoopEnd',
            generation: this.streamGeneration,
            loopEndSec: this.loopPassStartedBeforeEnd ? next.endTime : null,
          });
        }
      }
    }
  }

  private triggerLoopWrap(loop: LoopRange) {
    if (!this.isPlaying || !this.loopRange?.enabled) return;
    const startSec = Math.max(0, Math.min(loop.startTime, this.duration));
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    // Click-free fade-out of active segment bus / preview voices
    this.releaseAll();
    this.offsetSec = startSec;
    this.loopPassStartedBeforeEnd = true;

    const pauseSec = loop.breathPauseSec;
    if (pauseSec > 0) {
      this.inLoopPause = true;
      this.streamClockReady = false;
      this.cachedOriginMs = null;
      this.notifyClock();
      const wrapReq = this.playRequest;
      this.loopPauseTimer = globalThis.setTimeout(() => {
        this.loopPauseTimer = null;
        this.inLoopPause = false;
        if (!this.isPlaying || wrapReq !== this.playRequest) return;
        const activeLoop = this.loopRange;
        if (!activeLoop?.enabled) return;
        void this.play(Math.max(0, Math.min(activeLoop.startTime, this.duration)), this.onEnd);
      }, pauseSec * 1000) as unknown as number;
      return;
    }

    this.notifyClock();
    void this.play(startSec, this.onEnd);
  }

  private readonly handleContextStateChange = () => {
    const ctx = this.ctx;
    if (!ctx) return;
    const state = ctx.state as AudioContextStateEx;
    if (state === 'interrupted') {
      if (this.isPlaying || this.startingPlayback) {
        const savedOnEnd = this.onEnd;
        if (this.isPlaying) {
          this.offsetSec = this.clampTrackTime(this.getCurrentTime());
        }
        this.playRequest++;
        this.startingPlayback = false;
        this.isPlaying = false;
        this.interruptedWhilePlaying = true;
        this.resumeOnEndAfterInterruption = savedOnEnd;
        this.teardownActivePlayback(false);
        this.notifyClock();
        this.notifyPlayback('interrupted', 'interrupted');
      }
      return;
    }

    if (state === 'suspended') {
      if (this.selfSuspending) return;
      if (this.isPlaying || this.startingPlayback) {
        if (this.isPlaying) {
          this.offsetSec = this.clampTrackTime(this.getCurrentTime());
        }
        this.playRequest++;
        this.startingPlayback = false;
        this.isPlaying = false;
        this.interruptedWhilePlaying = false;
        this.resumeOnEndAfterInterruption = undefined;
        this.teardownActivePlayback(false);
        this.notifyClock();
        this.notifyPlayback('interrupted', 'suspended');
      } else if (this.interruptedWhilePlaying) {
        // Interruption ended without OS auto-resume (e.g. another app took focus);
        // stay cleanly paused until the user explicitly resumes.
        this.interruptedWhilePlaying = false;
        this.resumeOnEndAfterInterruption = undefined;
      }
      return;
    }

    if (state === 'running') {
      if (
        !this.isPlaying &&
        !this.startingPlayback &&
        this.interruptedWhilePlaying &&
        this.notes.length > 0 &&
        this.ready
      ) {
        this.interruptedWhilePlaying = false;
        const resumeOnEnd = this.resumeOnEndAfterInterruption;
        this.resumeOnEndAfterInterruption = undefined;
        void this.playInternal(this.offsetSec, resumeOnEnd, undefined, 'resumed', 'system');
      }
      return;
    }

    if (state === 'closed') {
      const wasActive = this.isPlaying || this.startingPlayback;
      if (this.isPlaying) {
        this.offsetSec = this.clampTrackTime(this.getCurrentTime());
      }
      this.playRequest++;
      this.startingPlayback = false;
      this.isPlaying = false;
      this.interruptedWhilePlaying = false;
      this.resumeOnEndAfterInterruption = undefined;
      this.teardownActivePlayback(false);
      this.detachContextListener();
      this.resetPreviewGraphRefs();
      this.ctx = null;
      if (wasActive) {
        this.notifyClock();
        this.notifyPlayback('interrupted', 'system');
      }
    }
  };

  private readonly handleVisibilityChange = () => {
    if (!this.isPlaying) return;
    if (isDocumentHidden()) {
      // Pre-buffer extra audio runway immediately as the screen locks or tab hides.
      if (this.activeEngine === 'sf2') {
        this.pumpMoreSegments();
      } else {
        this.previewScheduleFn?.();
      }
      return;
    }
    if (this.ctx) {
      if (this.activeEngine === 'sf2' && this.streamClockReady) {
        this.updateOriginFromClock(this.ctx, this.genAnchorAudioTime, this.genAnchorSongSec, true);
        this.pumpMoreSegments();
      } else if (this.activeEngine === 'preview') {
        this.updateOriginFromClock(this.ctx, this.startAudioSec, this.offsetSec, true);
        this.previewScheduleFn?.();
      }
      this.notifyClock();
      this.notifyPlayback('position', 'clock');
    }
  };

  private resetPreviewGraphRefs() {
    this.dryBus = null;
    this.previewOutput = null;
    this.previewConnected = false;
    this.hallConvolver = null;
    this.hallWetGain = null;
    this.hallConvolverTrueStereo = false;
    this.previewInitPromise = null;
  }

  private attachContextListener(ctx: AudioContext) {
    if (this.boundCtx === ctx) return;
    this.detachContextListener();
    if (typeof ctx.addEventListener === 'function') {
      ctx.addEventListener('statechange', this.handleContextStateChange);
      this.boundCtx = ctx;
    }
  }

  private detachContextListener() {
    if (this.boundCtx && typeof this.boundCtx.removeEventListener === 'function') {
      this.boundCtx.removeEventListener('statechange', this.handleContextStateChange);
    }
    this.boundCtx = null;
  }

  private setVisibilityListener(active: boolean) {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    if (active && !this.visibilityAttached) {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityAttached = true;
    } else if (!active && this.visibilityAttached) {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityAttached = false;
    }
  }

  private clampTrackTime(sec: number): number {
    if (!Number.isFinite(sec) || sec <= 0) return 0;
    const dur = Number.isFinite(this.duration) && this.duration > 0 ? this.duration : 0;
    return dur > 0 ? Math.min(sec, dur) : sec;
  }

  private getSf2LookaheadSec(): number {
    if (!isDocumentHidden()) return NORMAL_LOOKAHEAD_SEC;
    return isCompactAudioDevice() ? HIDDEN_LOOKAHEAD_COMPACT_SEC : HIDDEN_LOOKAHEAD_SEC;
  }

  private getPreviewLookaheadSec(): number {
    return isDocumentHidden() ? PREVIEW_HIDDEN_LOOKAHEAD_SEC : PREVIEW_LOOKAHEAD_SEC;
  }

  // =========================================================================
  // Master Acoustic Chain Initialization (Real Hall IR + True-Peak Limiter)
  // =========================================================================
  // A manual note must unlock audio inside the gesture, even on the MP3
  // player where no SoundFont, effects or transport have been initialized.
  audioContext(): AudioContext {
    this.clearIdleSuspend();
    if (this.ctx && (this.ctx.state as AudioContextStateEx) === 'closed') {
      this.detachContextListener();
      this.resetPreviewGraphRefs();
      this.ctx = null;
    }
    const ctx = (this.ctx ??= playbackContext());
    this.attachContextListener(ctx);
    if (!this.isPlaying && !this.startingPlayback) this.scheduleIdleSuspend(25000);
    return ctx;
  }

  getDuration(): number {
    return Number.isFinite(this.duration) && this.duration > 0 ? this.duration : 0;
  }

  getPlaybackSnapshot(
    event: PianoPlaybackEventType = this.isPlaying ? 'play' : 'pause',
    reason: PianoPlaybackReason = 'user',
  ): PianoPlaybackSnapshot {
    return {
      event,
      reason,
      isPlaying: this.isPlaying,
      currentTime: this.clampTrackTime(this.getCurrentTime()),
      duration: this.getDuration(),
      interrupted:
        this.interruptedWhilePlaying ||
        (this.ctx?.state as AudioContextStateEx | undefined) === 'interrupted',
    };
  }

  subscribePlayback(listener: (snapshot: PianoPlaybackSnapshot) => void): () => void {
    this.playbackListeners.add(listener);
    return () => {
      this.playbackListeners.delete(listener);
    };
  }

  private notifyPlayback(event: PianoPlaybackEventType, reason: PianoPlaybackReason) {
    if (this.playbackListeners.size === 0) return;
    const snapshot = this.getPlaybackSnapshot(event, reason);
    for (const listener of this.playbackListeners) {
      try {
        listener(snapshot);
      } catch { /* ignore subscriber errors */ }
    }
  }

  subscribeClock(listener: () => void): () => void {
    this.clockListeners.add(listener);
    return () => {
      this.clockListeners.delete(listener);
    };
  }

  private notifyClock() {
    for (const listener of this.clockListeners) {
      try {
        listener();
      } catch { /* ignore subscriber errors */ }
    }
  }

  dispose() {
    this.stop(false);
    this.clearIdleSuspend();
    this.detachContextListener();
    this.setVisibilityListener(false);
    this.clockListeners.clear();
    this.playbackListeners.clear();
  }

  private estimateSpeakerOriginMs(
    ctx: AudioContext | null,
    audioTime: number,
    songSec: number,
  ): { originMs: number; calibrated: boolean } {
    const perfNow = performance.now();
    const rate = this._playbackRate;
    const songWallMs = (songSec / rate) * 1000;
    if (!ctx) return { originMs: perfNow - songWallMs, calibrated: false };
    const ts = typeof ctx.getOutputTimestamp === 'function' ? ctx.getOutputTimestamp() : null;
    const tsFresh = Boolean(
      ts?.performanceTime &&
      ts.contextTime &&
      ts.performanceTime > 0 &&
      ts.contextTime > 0.05 &&
      Math.abs(ts.performanceTime - perfNow) < 400 &&
      Math.abs(ctx.currentTime - ts.contextTime) < 0.45,
    );
    const latKey = `pianora.audioLat.${ctx.sampleRate}`;
    if (tsFresh && ts) {
      const lat = (ctx.currentTime - ts.contextTime!) + (ts.performanceTime! - perfNow) / 1000;
      if (lat >= 0 && lat <= 0.45) {
        this.calibratedLatencySec = this.calibratedLatencySec === null ? lat : 0.7 * this.calibratedLatencySec + 0.3 * lat;
        try { sessionStorage.setItem(latKey, this.calibratedLatencySec.toFixed(4)); } catch {}
      }
      return { originMs: ts.performanceTime! + (audioTime - ts.contextTime!) * 1000 - songWallMs, calibrated: true };
    }
    if (this.calibratedLatencySec === null) {
      try {
        const v = Number(sessionStorage.getItem(latKey));
        if (v > 0 && v <= 0.45) this.calibratedLatencySec = v;
      } catch {}
    }
    const reportedLat =
      Math.min(0.25, Math.max(0, ctx.baseLatency || 0)) + Math.min(0.4, Math.max(0, ctx.outputLatency || 0));
    const coldAndroidLat =
      !ctx.outputLatency && typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent) ? 0.09 : 0;
    const estLat = this.calibratedLatencySec ?? Math.max(reportedLat, coldAndroidLat);
    return { originMs: perfNow + (audioTime - ctx.currentTime + estLat) * 1000 - songWallMs, calibrated: false };
  }

  private updateOriginFromClock(
    ctx: AudioContext | null,
    audioTime: number,
    songSec: number,
    force = false,
  ): boolean {
    const { originMs, calibrated } = this.estimateSpeakerOriginMs(ctx, audioTime, songSec);
    const prev = this.cachedOriginMs;
    const threshold = calibrated && !this.originSpeakerCalibrated ? 12 : 32;
    if (force || prev === null || Math.abs(originMs - prev) > threshold) {
      this.cachedOriginMs = originMs;
      if (calibrated) this.originSpeakerCalibrated = true;
      return true;
    }
    if (calibrated) this.originSpeakerCalibrated = true;
    return false;
  }

  private clearCalibTimers() {
    for (const id of this.calibTimers) globalThis.clearTimeout(id);
    this.calibTimers.length = 0;
  }

  private scheduleFastCalibration() {
    this.clearCalibTimers();
    if (this.originSpeakerCalibrated) return;
    for (const delay of [35, 90, 170]) {
      this.calibTimers.push(unrefTimer(globalThis.setTimeout(() => {
        if (this.isPlaying && this.streamClockReady && this.ctx && !this.originSpeakerCalibrated &&
            this.updateOriginFromClock(this.ctx, this.genAnchorAudioTime, this.genAnchorSongSec)) {
          this.notifyClock();
        }
      }, delay)));
    }
  }

  private clearIdleSuspend() {
    if (this.idleSuspendTimer !== null) {
      globalThis.clearTimeout(this.idleSuspendTimer);
      this.idleSuspendTimer = null;
    }
  }

  private scheduleIdleSuspend(delayMs = 25000) {
    this.clearIdleSuspend();
    if (this.isPlaying || this.startingPlayback) return;
    this.idleSuspendTimer = unrefTimer(globalThis.setTimeout(() => {
      this.idleSuspendTimer = null;
      if (
        !this.isPlaying &&
        !this.startingPlayback &&
        this.activeVoices.length === 0 &&
        this.ctx?.state === 'running'
      ) {
        this.selfSuspending = true;
        void this.ctx
          .suspend()
          .catch(() => {})
          .finally(() => {
            this.selfSuspending = false;
          });
      }
    }, delayMs));
  }

  private async ensureAudioContext(): Promise<AudioContext> {
    if (!this.ctx) {
      const turn = typeof document !== 'undefined'
        ? (document as Document & { activeViewTransition?: ViewTransition }).activeViewTransition
        : undefined;
      if (turn) await turn.finished.catch(() => {});
    }
    return this.audioContext();
  }

  private setPreviewConnected(connected: boolean) {
    if (!this.previewOutput || !this.ctx || this.previewConnected === connected) return;
    try {
      if (connected) this.previewOutput.connect(this.ctx.destination);
      else this.previewOutput.disconnect();
      this.previewConnected = connected;
    } catch { /* ignore */ }
  }

  /**
   * Lazy preview-only audio graph (Engine A). Never instantiated or connected
   * during normal SF2/SF3 playback so iPadOS/Android real-time audio threads
   * stay 100% free of live ConvolverNode / DynamicsCompressor / WaveShaper load.
   */
  private async ensurePreviewChain(): Promise<AudioContext> {
    const ctx = await this.ensureAudioContext();
    if (this.dryBus && this.hallConvolver && this.previewOutput) {
      this.setPreviewConnected(true);
      return ctx;
    }
    if (this.previewInitPromise) {
      await this.previewInitPromise;
      this.setPreviewConnected(true);
      return this.ctx!;
    }

    this.previewInitPromise = (async () => {
      const dryBus = ctx.createGain();
      dryBus.gain.value = 1.0;

      const compact = isCompactAudioDevice();

      const directGain = ctx.createGain();
      directGain.gain.value = 1.0;

      const hallHp = ctx.createBiquadFilter();
      hallHp.type = 'highpass';
      hallHp.frequency.value = 90;
      hallHp.Q.value = 0.707;

      const convolver = ctx.createConvolver();
      convolver.normalize = true;

      const hallWetGain = ctx.createGain();
      hallWetGain.gain.value = this.effectiveConvolverWetGain(this.reverbWet, this.hallConvolverTrueStereo);

      const monitor = ctx.createGain();
      monitor.gain.value = 10 ** (6.0 / 20);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6.5;
      limiter.knee.value = 11;
      limiter.ratio.value = 2.2;
      limiter.attack.value = 0.005;
      limiter.release.value = 0.18;

      const clipPre = ctx.createGain();
      clipPre.gain.value = 1 / SOFT_CLIP_DRIVE;
      const softClipper = ctx.createWaveShaper();
      softClipper.curve = getSoftClipCurve();
      softClipper.oversample = compact ? 'none' : '2x';

      const output = ctx.createGain();
      output.gain.value = 0.96;

      dryBus.connect(directGain);
      directGain.connect(monitor);

      dryBus.connect(hallHp);
      hallHp.connect(convolver);
      convolver.connect(hallWetGain);
      hallWetGain.connect(monitor);

      monitor.connect(limiter);
      limiter.connect(clipPre);
      clipPre.connect(softClipper);
      softClipper.connect(output);
      output.connect(ctx.destination);

      this.dryBus = dryBus;
      this.hallConvolver = convolver;
      this.hallWetGain = hallWetGain;
      this.previewOutput = output;
      this.previewConnected = true;

      await this.loadHallIr(this.activeHallId);
    })();

    await this.previewInitPromise;
    return this.ctx!;
  }

  private async fetchIrRaw(hallId: string): Promise<ArrayBuffer> {
    const cached = this.irRawCache.get(hallId);
    if (cached) return cached;
    const spec = HALL_IR_PRESETS.find((h) => h.id === hallId) ?? HALL_IR_PRESETS[0];
    const resp = await fetch(spec.url);
    if (!resp.ok) throw new LocalizedError("无法加载音乐厅脉冲响应 {0}", spec.url);
    const ab = await resp.arrayBuffer();
    this.irRawCache.set(spec.id, ab);
    return ab;
  }

  private async decodeHallIrForWorker(
    ctx: AudioContext,
    hallId: string,
  ): Promise<DecodedHallIr> {
    const cacheKey = `${hallId}@${ctx.sampleRate}`;
    const cached = this.irDecodedCache.get(cacheKey);
    if (cached) return cached;
    const ab = await this.fetchIrRaw(hallId);
    const maxSec = isCompactAudioDevice() ? MOBILE_IR_MAX_SEC : DESKTOP_IR_MAX_SEC;

    // Parse 4-channel True-Stereo PCM WAV directly so Safari/iOS never rejects or folds 4ch -> 2ch!
    // W3C True-Stereo WAV channel order: ch0=LL, ch1=LR, ch2=RL, ch3=RR.
    const parsed = parsePcmWav(ab);
    if (parsed && parsed.numChannels >= 4) {
      const targetSr = ctx.sampleRate || parsed.sampleRate;
      const ll = trimChannelArray(resampleChannel(parsed.channels[0], parsed.sampleRate, targetSr), targetSr, maxSec);
      const lr = trimChannelArray(resampleChannel(parsed.channels[1], parsed.sampleRate, targetSr), targetSr, maxSec);
      const rl = trimChannelArray(resampleChannel(parsed.channels[2], parsed.sampleRate, targetSr), targetSr, maxSec);
      const rr = trimChannelArray(resampleChannel(parsed.channels[3], parsed.sampleRate, targetSr), targetSr, maxSec);
      const entry: DecodedHallIr = { sampleRate: targetSr, left: ll, right: rr, lr, rl };
      this.irDecodedCache.set(cacheKey, entry);
      return entry;
    }

    const decoded = await ctx.decodeAudioData(ab.slice(0));
    const trimmed = trimIrForMobile(ctx, decoded, maxSec);
    if (trimmed.numberOfChannels >= 4) {
      const entry: DecodedHallIr = {
        sampleRate: trimmed.sampleRate,
        left: trimmed.getChannelData(0).slice(),
        lr: trimmed.getChannelData(1).slice(),
        rl: trimmed.getChannelData(2).slice(),
        right: trimmed.getChannelData(3).slice(),
      };
      this.irDecodedCache.set(cacheKey, entry);
      return entry;
    }
    const left = trimmed.getChannelData(0).slice();
    const right = (trimmed.numberOfChannels > 1 ? trimmed.getChannelData(1) : trimmed.getChannelData(0)).slice();
    const entry: DecodedHallIr = { sampleRate: trimmed.sampleRate, left, right };
    this.irDecodedCache.set(cacheKey, entry);
    return entry;
  }

  private async decodeIrBufferForConvolver(ctx: BaseAudioContext, ab: ArrayBuffer): Promise<AudioBuffer> {
    const parsed = parsePcmWav(ab);
    if (parsed && parsed.numChannels >= 4) {
      const targetSr = ctx.sampleRate || parsed.sampleRate;
      const chs = [0, 1, 2, 3].map((idx) => resampleChannel(parsed.channels[idx], parsed.sampleRate, targetSr));
      const len = chs[0].length;
      const buf = ctx.createBuffer(4, len, targetSr);
      for (let ch = 0; ch < 4; ch++) {
        buf.getChannelData(ch).set(chs[ch]);
      }
      return buf;
    }
    return ctx.decodeAudioData(ab.slice(0));
  }

  private postHallIrToWorker(worker: Worker, entry: DecodedHallIr): void {
    const leftCopy = entry.left.slice();
    const rightCopy = entry.right.slice();
    if (entry.lr && entry.rl) {
      const lrCopy = entry.lr.slice();
      const rlCopy = entry.rl.slice();
      worker.postMessage(
        {
          type: 'setHallIr',
          sampleRate: entry.sampleRate,
          left: leftCopy,
          right: rightCopy,
          lr: lrCopy,
          rl: rlCopy,
        },
        [leftCopy.buffer, rightCopy.buffer, lrCopy.buffer, rlCopy.buffer],
      );
    } else {
      worker.postMessage(
        {
          type: 'setHallIr',
          sampleRate: entry.sampleRate,
          left: leftCopy,
          right: rightCopy,
        },
        [leftCopy.buffer, rightCopy.buffer],
      );
    }
  }

  private async syncHallIrToWorker(ctx: AudioContext, worker: Worker, hallId: string): Promise<void> {
    const entry = await this.decodeHallIrForWorker(ctx, hallId);
    this.postHallIrToWorker(worker, entry);
    this.syncedHallId = hallId;
  }

  private scheduleParamResync() {
    if (!this.isPlaying || this.activeEngine !== 'sf2') return;
    if (this.paramResyncTimer !== null) globalThis.clearTimeout(this.paramResyncTimer);
    this.paramResyncTimer = unrefTimer(globalThis.setTimeout(() => {
      this.paramResyncTimer = null;
      if (this.isPlaying && this.activeEngine === 'sf2') {
        void this.play(this.getCurrentTime(), this.onEnd);
      }
    }, 120));
  }

  /**
   * Compensates Web Audio `ConvolverNode`'s coherent `0.5` matrix scaling on 4-channel
   * True-Stereo buffers by `Math.SQRT2` (+3.01 dB) so direct 4-ch `ConvolverNode` output
   * matches `WorkerHallConvolver`'s equal-power `Math.SQRT1_2` diffuse loudness 1:1.
   * Never applied when a 4-ch buffer was folded to 2-channel stereo or for 2-ch IRs.
   */
  private effectiveConvolverWetGain(wet: number, isTrueStereo4Ch: boolean): number {
    return isTrueStereo4Ch ? wet * Math.SQRT2 : wet;
  }

  /**
   * Assigns an IR buffer to a Web Audio `ConvolverNode`, folding 4-ch True-Stereo to 2-ch
   * if the browser rejects 4-channel convolver buffers.
   * Returns `true` ONLY when a 4-channel True-Stereo buffer was assigned directly.
   */
  private assignConvolverBuffer(ctx: BaseAudioContext, convolver: ConvolverNode, buf: AudioBuffer): boolean {
    try {
      convolver.buffer = buf;
      return buf.numberOfChannels === 4;
    } catch {
      if (buf.numberOfChannels >= 4) {
        // Fallback for browsers rejecting 4-ch ConvolverNode buffers: fold True-Stereo cleanly to 2-ch
        const len = buf.length;
        const stereo = ctx.createBuffer(2, len, buf.sampleRate);
        const ll = buf.getChannelData(0);
        const lr = buf.getChannelData(1);
        const rl = buf.getChannelData(2);
        const rr = buf.getChannelData(3);
        const outL = stereo.getChannelData(0);
        const outR = stereo.getChannelData(1);
        const norm = Math.SQRT1_2;
        for (let i = 0; i < len; i++) {
          outL[i] = (ll[i] + rl[i]) * norm;
          outR[i] = (lr[i] + rr[i]) * norm;
        }
        convolver.buffer = stereo;
        return false;
      } else {
        throw new Error('Failed to assign impulse response buffer');
      }
    }
  }

  async loadHallIr(hallId: string): Promise<HallIrSpec> {
    const spec = HALL_IR_PRESETS.find((h) => h.id === hallId) ?? HALL_IR_PRESETS[0];
    const ab = await this.fetchIrRaw(spec.id);
    if (this.ctx && this.hallConvolver) {
      const decoded = await this.decodeIrBufferForConvolver(this.ctx, ab);
      const buf = isCompactAudioDevice() ? trimIrForMobile(this.ctx, decoded) : decoded;
      this.hallConvolverTrueStereo = this.assignConvolverBuffer(this.ctx, this.hallConvolver, buf);
      if (this.hallWetGain) {
        const targetWet = this.effectiveConvolverWetGain(this.reverbWet, this.hallConvolverTrueStereo);
        if (this.isPlaying || this.activeVoices.length > 0) {
          this.hallWetGain.gain.setTargetAtTime(targetWet, this.ctx.currentTime, 0.02);
        } else {
          this.hallWetGain.gain.cancelScheduledValues?.(this.ctx.currentTime);
          this.hallWetGain.gain.value = targetWet;
        }
      }
    }
    if (this.ctx && this.synthWorker) {
      await this.syncHallIrToWorker(this.ctx, this.synthWorker, spec.id);
      this.scheduleParamResync();
    }
    this.activeHallId = spec.id;
    return spec;
  }

  setReverbWet(v: number) {
    this.reverbWet = Math.max(0, Math.min(0.85, v));
    if (this.hallWetGain && this.ctx) {
      this.hallWetGain.gain.setTargetAtTime(
        this.effectiveConvolverWetGain(this.reverbWet, this.hallConvolverTrueStereo),
        this.ctx.currentTime,
        0.02,
      );
    }
    if (this.synthWorker) {
      this.synthWorker.postMessage({ type: 'setReverbWet', wet: this.reverbWet });
      this.scheduleParamResync();
    }
  }

  setResonanceAmount(v: number) {
    this.resonanceAmount = Math.max(0, Math.min(1.2, v));
    if (this.synthWorker) {
      this.synthWorker.postMessage({ type: 'setResonance', amount: this.resonanceAmount });
      this.scheduleParamResync();
    }
  }

  get playbackRate(): number {
    return this._playbackRate;
  }

  setPlaybackRate(rate: number) {
    const clamped = clampPlaybackRate(rate);
    if (Math.abs(clamped - this._playbackRate) < 1e-4) return;
    const wasPlaying = this.isPlaying;
    const curSongSec = wasPlaying ? this.getCurrentTime() : this.offsetSec;
    this._playbackRate = clamped;
    if (this.synthWorker) {
      this.synthWorker.postMessage({ type: 'setPlaybackRate', playbackRate: clamped });
    }
    if (wasPlaying) {
      this.offsetSec = curSongSec;
      this.genAnchorSongSec = curSongSec;
      if (this.ctx) {
        this.genAnchorAudioTime = this.ctx.currentTime;
        this.startAudioSec = this.ctx.currentTime;
      }
      this.releaseAll();
      this.notifyClock();
      void this.play(curSongSec, this.onEnd);
    } else {
      this.notifyClock();
    }
  }

  // =========================================================================
  // Engine A: Instant Lightweight Preview Key Bank (same default Yamaha C5)
  // =========================================================================
  private triggerPreviewNote(
    targetCtx: BaseAudioContext,
    dest: AudioNode,
    midi: number,
    vel: number,
    startTime: number,
    durSec: number,
    trackLive: boolean,
    pedalRelease = 0,
    elapsed = 0,
  ) {
    const sample = this.preview?.find(zone => midi >= zone.min && midi <= zone.max);
    if (!sample) return;
    const playbackRate = 2 ** ((midi - sample.root) / 12);
    const gain = 0.31 * (vel / 72) ** 1.5;
    const buf = sample.buffer;
    const offset = sample.offset + elapsed * playbackRate;
    if (offset >= buf.duration) return;

    const src = targetCtx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = playbackRate;

    const env = targetCtx.createGain();
    if (elapsed) {
      env.gain.setValueAtTime(0, startTime);
      env.gain.linearRampToValueAtTime(gain, startTime + Math.min(.012, durSec));
    } else {
      // 2.5 ms micro-attack eliminates any sample-0 step click on rapid repeated preview strikes
      env.gain.setValueAtTime(0, startTime);
      env.gain.linearRampToValueAtTime(gain, startTime + 0.0025);
    }

    // Realistic pitch-dependent felt damper release time (longer in bass, crisp in treble)
    const pitchNorm = Math.max(0, Math.min(1, (midi - 21) / 87));
    const releaseSec = (0.32 - 0.16 * pitchNorm) * (1 + 2.5 * pedalRelease);
    const relStart = startTime + (elapsed ? durSec : Math.max(0.05, durSec));
    const stopAt = relStart + releaseSec + 0.04;

    env.gain.setValueAtTime(gain, relStart);
    env.gain.exponentialRampToValueAtTime(0.0008, relStart + releaseSec);
    env.gain.linearRampToValueAtTime(0, stopAt);

    src.connect(env);
    env.connect(dest);

    src.start(startTime, offset);
    src.stop(stopAt + 0.01);

    if (trackLive) {
      // Prune already-ended voices before enforcing voice cap (important when hidden timers are throttled)
      const nowAudio = targetCtx.currentTime;
      for (let i = this.activeVoices.length - 1; i >= 0; i--) {
        if (this.activeVoices[i].stopAt <= nowAudio) {
          this.activeVoices.splice(i, 1);
        }
      }
      const maxVoices = isDocumentHidden() ? PREVIEW_HIDDEN_MAX_VOICES : PREVIEW_MAX_VOICES;
      // Cap live preview voices gracefully so dense pedaled passages never overload Web Audio
      if (this.activeVoices.length >= maxVoices) {
        const oldest = this.activeVoices.shift()!;
        try {
          oldest.gain.gain.cancelScheduledValues(startTime);
          oldest.gain.gain.setValueAtTime(oldest.gain.gain.value, startTime);
          oldest.gain.gain.linearRampToValueAtTime(0, startTime + 0.015);
          oldest.src.stop(startTime + 0.02);
        } catch {}
      }
      const vObj: ActivePreviewVoice = { src, gain: env, midi, stopAt };
      this.activeVoices.push(vObj);
      src.onended = () => {
        const idx = this.activeVoices.indexOf(vObj);
        if (idx !== -1) this.activeVoices.splice(idx, 1);
        if (this.isPlaying && this.activeEngine === 'preview' && isDocumentHidden()) {
          const curSong =
            this.offsetSec +
            Math.max(0, (this.ctx?.currentTime ?? this.startAudioSec) - this.startAudioSec);
          if (
            this.previewScheduledUntilSec < curSong + PREVIEW_HIDDEN_LOOKAHEAD_SEC * 0.6 ||
            curSong >= this.duration
          ) {
            this.previewScheduleFn?.();
          }
        }
      };
    }
  }

  // =========================================================================
  // Engine B: Full-Chain Worker Synth + Native C++ AudioBufferSourceNode Stream
  // =========================================================================
  private handleWorkerSegment(msg: {
    generation?: number;
    seq?: number;
    startSongSec?: number;
    endSongSec?: number;
    frames?: number;
    ended?: boolean;
    loopEnded?: boolean;
    left?: Float32Array;
    right?: Float32Array;
  }) {
    if (
      !this.isPlaying ||
      !this.ctx ||
      !this.activeSegBus ||
      ((msg.generation ?? 0) | 0) !== this.streamGeneration ||
      !msg.left ||
      !msg.right ||
      !msg.frames
    ) {
      return;
    }
    const ctx = this.ctx;
    const sr = ctx.sampleRate;
    const frames = msg.frames;
    const leftData = new Float32Array(msg.left.buffer as ArrayBuffer, msg.left.byteOffset, frames);
    const rightData = new Float32Array(msg.right.buffer as ArrayBuffer, msg.right.byteOffset, frames);

    let startAt: number;
    let hadUnderrun = false;
    if (this.genScheduledFrames === 0) {
      // Snap segment 0 anchor to an EXACT integer sample frame (~32 ms ahead) so every
      // subsequent segment starts at an exact integer sample boundary even at 44.1 kHz!
      // (Avoids Chromium's fractional-sample 0.4-frame interpolation click at every seam.)
      this.genAnchorSample = Math.ceil((ctx.currentTime + 0.032) * sr);
      this.genAnchorAudioTime = this.genAnchorSample / sr;
      this.genAnchorSongSec = msg.startSongSec ?? this.offsetSec;
      startAt = this.genAnchorAudioTime;
    } else {
      let targetSample = this.genAnchorSample + this.genScheduledFrames;
      startAt = targetSample / sr;
      // Only fires if the OS completely froze the browser for > 5 seconds!
      if (startAt < ctx.currentTime + 0.004) {
        const newTargetSample = Math.ceil((ctx.currentTime + 0.032) * sr);
        const shiftSamples = newTargetSample - targetSample;
        this.genAnchorSample += shiftSamples;
        this.genAnchorAudioTime = this.genAnchorSample / sr;
        targetSample = newTargetSample;
        startAt = targetSample / sr;
        this.underrunCount++;
        hadUnderrun = true;
        // Apply a smooth 4 ms micro-fade-in so OS-freeze recovery NEVER clicks at a non-zero sample
        const fade = Math.min(Math.round(0.004 * sr), frames);
        for (let i = 0; i < fade; i++) {
          const g = 0.5 * (1 - Math.cos((Math.PI * i) / fade));
          leftData[i] *= g;
          rightData[i] *= g;
        }
      }
    }

    const audioBuf = ctx.createBuffer(2, frames, sr);
    audioBuf.copyToChannel(leftData, 0);
    audioBuf.copyToChannel(rightData, 1);

    const src = ctx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(this.activeSegBus);
    src.start(startAt);

    this.genScheduledFrames += frames;
    this.genScheduledSongEnd = msg.endSongSec ?? this.genScheduledSongEnd + (frames / sr) * this._playbackRate;
    this.scheduledSegmentCount++;

    const justStarted = !this.streamClockReady;
    if (justStarted) {
      this.streamClockReady = true;
      finishStart('score');
    }
    const originChanged = this.updateOriginFromClock(ctx, this.genAnchorAudioTime, this.genAnchorSongSec, hadUnderrun);
    if (justStarted) {
      this.notifyClock();
      if (!this.originSpeakerCalibrated) this.scheduleFastCalibration();
    } else if (originChanged) {
      this.notifyClock();
      if (hadUnderrun) this.notifyPlayback('position', 'clock');
    }

    this.scheduledSources.push(src);
    const myGen = this.streamGeneration;
    const isEnded = Boolean(msg.ended);
    const isLoopEnded = Boolean(msg.loopEnded);
    if (isEnded || isLoopEnded) {
      this.genEndedScheduled = isEnded;
      this.genLoopEndedScheduled = isLoopEnded;
      this.genEndAudioTime = startAt + frames / sr;
    }

    src.onended = () => {
      const idx = this.scheduledSources.indexOf(src);
      if (idx !== -1) this.scheduledSources.splice(idx, 1);
      try { src.disconnect(); } catch {}
      if (myGen !== this.streamGeneration || !this.isPlaying) return;
      if (isLoopEnded && this.loopRange?.enabled) {
        this.triggerLoopWrap(this.loopRange);
        return;
      }
      if (isEnded) {
        if (this.loopRange?.enabled && this.loopPassStartedBeforeEnd) {
          this.triggerLoopWrap(this.loopRange);
          return;
        }
        this.finishNaturalEnd();
        return;
      }
      this.pumpMoreSegments();
    };
  }

  private pumpMoreSegments() {
    if (!this.isPlaying || this.inLoopPause || this.activeEngine !== 'sf2' || !this.ctx || !this.synthWorker) return;
    if (this.streamClockReady) {
      this.updateOriginFromClock(this.ctx, this.genAnchorAudioTime, this.genAnchorSongSec);
    }
    if (this.genLoopEndedScheduled) {
      if (this.ctx.currentTime >= this.genEndAudioTime + 0.03) {
        if (this.loopRange?.enabled) {
          this.triggerLoopWrap(this.loopRange);
        }
      }
      return;
    }
    if (this.genEndedScheduled) {
      if (this.ctx.currentTime >= this.genEndAudioTime + 0.05) {
        if (this.loopRange?.enabled && this.loopPassStartedBeforeEnd) {
          this.triggerLoopWrap(this.loopRange);
          return;
        }
        this.finishNaturalEnd();
      }
      return;
    }
    const rawAudioSong = this.streamClockReady
      ? this.genAnchorSongSec + Math.max(0, this.ctx.currentTime - this.genAnchorAudioTime) * this._playbackRate
      : this.offsetSec;
    const curSong = Math.max(this.getCurrentTime(), rawAudioSong);
    const activeLoopEnd =
      this.loopRange?.enabled && this.loopPassStartedBeforeEnd ? this.loopRange.endTime : null;
    if (activeLoopEnd !== null && curSong >= activeLoopEnd - 0.015 * this._playbackRate) {
      this.triggerLoopWrap(this.loopRange!);
      return;
    }
    const rawTarget = curSong + this.getSf2LookaheadSec() * this._playbackRate;
    const target = activeLoopEnd !== null ? Math.min(rawTarget, activeLoopEnd) : rawTarget;
    if (this.genScheduledSongEnd < target) {
      this.synthWorker.postMessage({
        type: 'renderUntil',
        generation: this.streamGeneration,
        targetSongSec: target,
        loopEndSec: activeLoopEnd,
      });
    }
  }

  private async ensureSynthWorker(): Promise<Worker> {
    const ctx = await this.ensureAudioContext();
    if (this.synthWorker) {
      if ((ctx.state as AudioContextStateEx) !== 'running' && ctx.state !== 'closed') {
        void ctx.resume().catch(() => {});
      }
      if (this.syncedHallId !== this.activeHallId) {
        await this.syncHallIrToWorker(ctx, this.synthWorker, this.activeHallId).catch(() => {});
      }
      return this.synthWorker;
    }
    if (this.workerInitPromise) return this.workerInitPromise;

    this.workerInitPromise = (async () => {
      const compact = isCompactAudioDevice();
      const worker = new Worker(new URL('./pianoSynthWorker.ts', import.meta.url), {
        type: 'module',
      });

      const readyPromise = new Promise<void>((resolve, reject) => {
        worker.onmessage = (
          event: MessageEvent<{
            type: string;
            reqId?: number;
            error?: string;
            generation?: number;
            seq?: number;
            startSongSec?: number;
            endSongSec?: number;
            frames?: number;
            ended?: boolean;
            loopEnded?: boolean;
            left?: Float32Array;
            right?: Float32Array;
          }>,
        ) => {
          const msg = event.data;
          if (!msg) return;
          if (msg.type === 'segment') {
            this.handleWorkerSegment(msg);
            return;
          }
          if (msg.type === 'ready') {
            resolve();
            return;
          }
          if (msg.type === 'bankReady' && msg.reqId !== undefined) {
            const pending = this.pendingBankReqs.get(msg.reqId);
            if (pending) {
              this.pendingBankReqs.delete(msg.reqId);
              if (this.synthWorker === worker) {
                this.workerBankId = pending.id;
                this.workerBankMultiChannel = pending.multiChannel;
              }
              pending.resolve();
            }
          } else if (msg.type === 'bankError' && msg.reqId !== undefined) {
            const pending = this.pendingBankReqs.get(msg.reqId);
            if (pending) {
              this.pendingBankReqs.delete(msg.reqId);
              pending.reject(new Error(msg.error || 'SoundBank load failed'));
            }
          }
        };
        worker.onerror = (e) => {
          const err = new Error(e.message || 'Synth worker error');
          reject(err);
          for (const [, p] of this.pendingBankReqs) p.reject(err);
          this.pendingBankReqs.clear();
          if (this.synthWorker === worker) {
            this.synthWorker = null;
            this.workerBankId = null;
            this.workerBankMultiChannel = false;
            this.syncedTrackRef = null;
            this.syncedHallId = null;
          }
        };
      });

      worker.postMessage({
        type: 'init',
        sampleRate: ctx.sampleRate,
        compact,
        resonanceAmount: this.resonanceAmount,
        reverbWet: this.reverbWet,
        playbackRate: this._playbackRate,
      });

      // Initialize Worker synth and decode concert hall IR in parallel;
      // lazily fetch optional key-off damper release bank without blocking startup!
      const [, irResult] = await Promise.all([
        readyPromise,
        this.decodeHallIrForWorker(ctx, this.activeHallId).catch(() => null),
      ]);
      if (irResult) {
        this.postHallIrToWorker(worker, irResult);
        this.syncedHallId = this.activeHallId;
      }

      this.synthWorker = worker;
      if (this.notes.length > 0) {
        this.syncTrackToWorker();
      }
      return worker;
    })().catch((err) => {
      this.workerInitPromise = null;
      throw err;
    });

    return this.workerInitPromise;
  }

  private syncTrackToWorker() {
    if (!this.synthWorker) return;
    this.synthWorker.postMessage({
      type: 'setTrack',
      notes: this.notes,
      duration: this.duration,
      pedalEvents: this.pedalEvents,
    });
    this.syncedTrackRef = this.notes;
  }

  private async activateSf2Buffer(
    id: string,
    buf: ArrayBuffer,
    label: DisplayText,
    source: Sf2BankSource,
    onStatus?: (loading: boolean, text: DisplayText) => void,
    multiChannel = false,
    gen = ++this.loadGeneration,
    prewarmedWorker?: Worker,
  ): Promise<void> {
    onStatus?.(true, message("初始化 AudioWorklet 并装载 {0}...", label));
    const worker = prewarmedWorker ?? (await this.ensureSynthWorker());
    if (gen !== this.loadGeneration) return;
    if (buf.byteLength === 0) {
      throw new Error('SoundFont buffer is empty or detached');
    }
    if (this.notes.length > 0 && this.syncedTrackRef !== this.notes) {
      this.syncTrackToWorker();
    }
    const reqId = ++this.bankReqId;
    await new Promise<void>((resolve, reject) => {
      this.pendingBankReqs.set(reqId, { resolve, reject, id, multiChannel });
      worker.postMessage({ type: 'loadBank', reqId, id, buffer: buf, multiChannel }, [buf]);
    });
    if (gen !== this.loadGeneration) return;
    this.sf2Bank = { id, multiChannel, source };
    this.activeMultiChannel = multiChannel;
    this.activeEngine = 'sf2';
    this.activePresetId = id;
    this.ready = true;
    onStatus?.(false, message("{0} 就绪", label));
  }

  async loadPreset(
    presetId: string,
    onStatus?: (loading: boolean, text: DisplayText) => void,
    onProgress?: AssetProgress,
  ): Promise<PianoPresetSpec> {
    const resolvedId = presetId === 'nice_steinway_v38' ? 'ny_steinway_b_mellow' : presetId;
    const spec = PIANO_PRESETS.find((p) => p.id === resolvedId) ?? DEFAULT_TIMBRE;
    const gen = ++this.loadGeneration;
    const prevPresetId = this.activePresetId;
    const prevReady = this.ready;
    this.activePresetId = spec.id;
    this.interruptedWhilePlaying = false;
    this.resumeOnEndAfterInterruption = undefined;
    this.releaseAll();

    try {
      if (spec.engine === 'preview') {
        this.ready = false;
        onStatus?.(true, message("正在准备轻量钢琴…"));
        const [bank] = await Promise.all([loadKeyBank(), this.ensurePreviewChain()]);
        if (gen === this.loadGeneration && this.activePresetId === spec.id) {
          this.preview = bank;
          this.activeEngine = 'preview';
          this.activeMultiChannel = false;
          this.ready = true;
          onStatus?.(false, message("{0} 就绪", () => spec.shortName));
        }
        return spec;
      }

      // SF2/SF3 preset via buffered Web Worker Synthesizer
      this.ready = false;
      const isMulti = Boolean(spec.multiChannel);
      if (
        this.synthWorker &&
        this.workerBankId === spec.id &&
        this.workerBankMultiChannel === isMulti
      ) {
        const worker = await this.ensureSynthWorker();
        if (gen !== this.loadGeneration || this.activePresetId !== spec.id) return spec;
        if (
          this.synthWorker === worker &&
          this.workerBankId === spec.id &&
          this.workerBankMultiChannel === isMulti
        ) {
          if (this.notes.length > 0 && this.syncedTrackRef !== this.notes) {
            this.syncTrackToWorker();
          }
          this.sf2Bank = {
            id: spec.id,
            multiChannel: isMulti,
            source: { kind: 'preset', spec },
          };
          this.activeMultiChannel = isMulti;
          this.activeEngine = 'sf2';
          this.activePresetId = spec.id;
          this.ready = true;
          onStatus?.(false, message("{0} 就绪", () => spec.shortName));
          return spec;
        }
      }

      onStatus?.(true, spec.sizeLabel
        ? message("加载 {0} ({1})...", () => spec.shortName, spec.sizeLabel)
        : message("加载 {0}...", () => spec.shortName));
      const workerPromise = this.ensureSynthWorker();
      void workerPromise.catch(() => {});
      const { assetLoadMessage, downloadBytes } = await import('./download');
      let lastReport = 0;
      const downloadPromise = downloadSf2(spec, downloadBytes, (loaded, total, parts) => {
        if (gen !== this.loadGeneration) return;
        const now = performance.now();
        if (now - lastReport < 120 && loaded < total) return;
        lastReport = now;
        onProgress?.(loaded, total, parts);
        onStatus?.(true, assetLoadMessage(() => spec.shortName, loaded, total, parts));
      });
      const [worker, ab] = await Promise.all([workerPromise, downloadPromise]);

      if (gen === this.loadGeneration && this.activePresetId === spec.id) {
        await this.activateSf2Buffer(
          spec.id,
          ab,
          () => spec.shortName,
          { kind: 'preset', spec },
          onStatus,
          isMulti,
          gen,
          worker,
        );
      }
      return spec;
    } catch (err) {
      if (gen === this.loadGeneration) {
        this.activePresetId = prevPresetId;
        this.ready = prevReady;
      }
      throw err;
    }
  }

  async loadCustomSf2File(
    file: File,
    onStatus?: (loading: boolean, text: DisplayText) => void,
  ): Promise<string> {
    const gen = ++this.loadGeneration;
    this.interruptedWhilePlaying = false;
    this.resumeOnEndAfterInterruption = undefined;
    this.releaseAll();
    this.ready = false;
    const shortName = file.name.replace(/\.(sf2|sf3|dls)$/i, '').slice(0, 24);
    onStatus?.(true, message("读取本地音色 {0}...", shortName));
    const workerPromise = this.ensureSynthWorker();
    void workerPromise.catch(() => {});
    const [worker, ab] = await Promise.all([workerPromise, file.arrayBuffer()]);
    const customId = `custom_${file.name}`;
    if (gen === this.loadGeneration) {
      await this.activateSf2Buffer(
        customId,
        ab,
        shortName,
        { kind: 'custom', file },
        onStatus,
        true,
        gen,
        worker,
      );
    }
    return shortName;
  }

  // =========================================================================
  // Transport & Live Playback
  // =========================================================================
  setTrack(notes: SimpleNote[], duration: number, pedals?: readonly Pedal[]) {
    this.notes = notes;
    this.pedalEvents = resolvePedalEvents(notes, pedals);
    this.duration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    if (this.offsetSec > this.duration) this.offsetSec = 0;
    this.interruptedWhilePlaying = false;
    this.resumeOnEndAfterInterruption = undefined;
    this.syncedTrackRef = null;
    if (this.synthWorker) this.syncTrackToWorker();
    this.notifyClock();
    this.notifyPlayback('track', 'track');
  }

  /**
   * Mode 6 Live Streaming Hot-Update:
   * Replace future notes beyond the current playhead cleanly WITHOUT stopping playback!
   */
  hotReplaceNotes(
    notes: SimpleNote[],
    duration: number,
    warp?: (seconds: number) => number,
    silentBeforeSec?: number,
    pedals?: readonly Pedal[],
  ) {
    const sameLength = notes.length === this.notes.length;
    const prevDuration = this.duration;
    const curSec = this.getCurrentTime();
    const nextDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const warpedSec = warp ? Math.min(nextDuration, warp(curSec)) : undefined;
    this.notes = notes;
    this.pedalEvents = resolvePedalEvents(notes, pedals);
    this.duration = nextDuration;
    this.syncedTrackRef = this.synthWorker ? notes : null;

    if (warpedSec !== undefined) {
      this.offsetSec = warpedSec;
      this.lastScheduledSec = warp!(this.lastScheduledSec);
      if (this.loopRange) {
        const nextStart = Math.max(0, Math.min(duration, warp!(this.loopRange.startTime)));
        const nextEnd = Math.max(nextStart, Math.min(duration, warp!(this.loopRange.endTime)));
        this.loopRange = { ...this.loopRange, startTime: nextStart, endTime: nextEnd };
      }
      if (this.ctx) this.startAudioSec = this.ctx.currentTime;
      this.cachedOriginMs = performance.now() - (warpedSec / this._playbackRate) * 1000;
      this.notifyClock();
      this.notifyPlayback('track', 'track');
    } else if (silentBeforeSec !== undefined) {
      this.notifyClock();
      if (Math.abs(nextDuration - prevDuration) > 0.05) {
        this.notifyPlayback('track', 'track');
      }
    } else if (Math.abs(nextDuration - prevDuration) > 0.05) {
      this.notifyPlayback('track', 'track');
    }

    if (this.synthWorker && this.activeEngine === 'sf2') {
      this.synthWorker.postMessage({
        type: 'hotReplace',
        notes: this.notes,
        duration: this.duration,
        pedalEvents: this.pedalEvents,
        warpToSec: warpedSec,
      });
      if (warpedSec !== undefined && this.isPlaying) {
        // Tempo warped mid-playback: seamlessly crossfade into freshly rendered segments!
        void this.play(warpedSec, this.onEnd);
      } else if (this.isPlaying && silentBeforeSec === undefined) {
        // Only trigger an explicit full resync for non-streaming track edits (e.g. user
        // style/settings change); Rubato streaming patches already splice seamlessly inside
        // the worker without cutting off reverb tails or restarting mid-phrase!
        this.scheduleParamResync();
      }
      return;
    }

    if (warpedSec !== undefined && sameLength) return;
    if (!this.isPlaying) return;
    const cutoff = Math.max(this.lastScheduledSec + 0.001, this.getCurrentTime() + 0.03);
    let lo = 0;
    let hi = notes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (notes[mid].s <= cutoff) lo = mid + 1;
      else hi = mid;
    }
    this.nextIdx = lo;
  }

  getCurrentTime(): number {
    if (!this.isPlaying || this.inLoopPause) return this.offsetSec;
    const rate = this._playbackRate;
    const activeLoopEnd =
      this.loopRange?.enabled && this.loopPassStartedBeforeEnd ? this.loopRange.endTime : null;
    if (this.activeEngine === 'sf2') {
      if (!this.streamClockReady) return this.offsetSec;
      const rawAudio =
        this.genAnchorSongSec +
        Math.max(0, (this.ctx?.currentTime ?? this.genAnchorAudioTime) - this.genAnchorAudioTime) * rate;
      let time = rawAudio;
      if (this.cachedOriginMs !== null) {
        const heard = ((performance.now() - this.cachedOriginMs) / 1000) * rate;
        time = Math.max(this.offsetSec, Math.min(rawAudio + 0.08 * rate, heard));
      }
      return activeLoopEnd !== null ? Math.min(time, activeLoopEnd) : time;
    }
    const rawPreview =
      this.offsetSec +
      Math.max(0, (this.ctx?.currentTime ?? this.startAudioSec) - this.startAudioSec) * rate;
    let time = rawPreview;
    if (this.cachedOriginMs !== null) {
      const heard = ((performance.now() - this.cachedOriginMs) / 1000) * rate;
      time = Math.max(this.offsetSec, Math.min(rawPreview + 0.15 * rate, heard));
    }
    return activeLoopEnd !== null ? Math.min(time, activeLoopEnd) : time;
  }

  // The document animation timeline shares performance.now()'s time origin.
  // Seeking, resuming or changing tempo establishes a new playback origin.
  get playbackOriginMs(): number | null {
    if (!this.isPlaying || this.inLoopPause) return null;
    if (this.activeEngine === 'sf2') {
      return this.streamClockReady ? this.cachedOriginMs : null;
    }
    return this.cachedOriginMs;
  }

  seek(sec: number) {
    const wasPlaying = this.isPlaying;
    this.clearLoopPauseTimer();
    this.offsetSec = this.clampTrackTime(sec);
    if (wasPlaying) {
      this.streamClockReady = false;
      this.cachedOriginMs = null;
    }
    this.notifyClock();
    this.notifyPlayback('seek', 'seek');
    if (wasPlaying) void this.play(this.offsetSec, this.onEnd);
  }

  private releaseAll() {
    this.streamGeneration++;
    this.streamClockReady = false;
    this.cachedOriginMs = null;
    this.originSpeakerCalibrated = false;
    this.genScheduledFrames = 0;
    this.genScheduledSongEnd = 0;
    this.genEndedScheduled = false;
    this.genLoopEndedScheduled = false;
    this.genEndAudioTime = 0;

    if (this.segPumpTimer !== null) {
      globalThis.clearInterval(this.segPumpTimer);
      this.segPumpTimer = null;
    }
    this.clearCalibTimers();
    if (this.paramResyncTimer !== null) {
      globalThis.clearTimeout(this.paramResyncTimer);
      this.paramResyncTimer = null;
    }

    // Click-free 18 ms native GainNode fade-out of active segmented playback generation
    const oldBus = this.activeSegBus;
    const oldSources = this.scheduledSources;
    this.activeSegBus = null;
    this.scheduledSources = [];
    if (oldBus && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setValueAtTime(oldBus.gain.value, now);
        oldBus.gain.linearRampToValueAtTime(0, now + 0.018);
      } catch {}
      for (const s of oldSources) {
        s.onended = null;
        try { s.stop(now + 0.022); } catch {}
      }
      unrefTimer(globalThis.setTimeout(() => {
        try { oldBus.disconnect(); } catch {}
        for (const s of oldSources) {
          try { s.disconnect(); } catch {}
        }
      }, 60));
    }

    if (this.ctx && this.activeVoices.length > 0) {
      const now = this.ctx.currentTime;
      for (const v of this.activeVoices) {
        try {
          v.src.onended = null;
          v.gain.gain.cancelScheduledValues(now);
          v.gain.gain.setValueAtTime(v.gain.gain.value, now);
          v.gain.gain.linearRampToValueAtTime(0, now + 0.04);
          v.src.stop(now + 0.05);
        } catch {}
      }
      this.activeVoices = [];
    }

    this.synthWorker?.postMessage({ type: 'stop', generation: this.streamGeneration });
  }

  private teardownActivePlayback(keepVisibilityListener: boolean) {
    this.clearLoopPauseTimer();
    if (this.timer !== null) {
      globalThis.clearInterval(this.timer);
      this.timer = null;
    }
    this.previewScheduleFn = null;
    this.previewScheduledUntilSec = 0;
    this.releaseAll();
    if (!keepVisibilityListener) {
      this.setVisibilityListener(false);
    }
  }

  private stopInternal(
    resetZero: boolean,
    event: PianoPlaybackEventType,
    reason: PianoPlaybackReason,
  ) {
    this.playRequest++;
    this.startingPlayback = false;
    this.isPlaying = false;
    this.interruptedWhilePlaying = false;
    this.resumeOnEndAfterInterruption = undefined;
    this.teardownActivePlayback(false);
    if (resetZero) this.offsetSec = 0;
    this.scheduleIdleSuspend(25000);
    this.notifyClock();
    this.notifyPlayback(event, reason);
  }

  private finishNaturalEnd() {
    if (!this.isPlaying) return;
    const onEnd = this.onEnd;
    this.stopInternal(true, 'end', 'ended');
    onEnd?.();
    this.onScoreEnd?.();
  }

  stop(resetZero = false) {
    this.stopInternal(resetZero, 'stop', 'user');
  }

  pause() {
    if (!this.isPlaying && !this.startingPlayback) return;
    if (this.isPlaying) {
      this.offsetSec = this.clampTrackTime(this.getCurrentTime());
    }
    this.stopInternal(false, 'pause', 'user');
  }

  async play(fromSec?: number, onEnd?: () => void, isCurrent?: () => boolean) {
    return this.playInternal(fromSec, onEnd, isCurrent, 'play', 'user');
  }

  private async playInternal(
    fromSec: number | undefined,
    onEnd: (() => void) | undefined,
    isCurrent: (() => boolean) | undefined,
    startEvent: 'play' | 'resumed',
    startReason: PianoPlaybackReason,
  ) {
    if (!this.notes.length || !this.ready) return;
    this.clearIdleSuspend();
    this.interruptedWhilePlaying = false;
    this.resumeOnEndAfterInterruption = undefined;
    configureAudioSession();
    // Synchronously prime the OS MediaSession keepalive <audio> and kick off AudioContext
    // resume inside the calling user gesture BEFORE any `await` yields the microtask queue.
    if (startEvent === 'play') {
      try {
        primeMediaSessionAudio();
      } catch { /* ignore keepalive priming failures */ }
    }
    if (this.ctx && (this.ctx.state as AudioContextStateEx) !== 'running' && this.ctx.state !== 'closed') {
      void this.ctx.resume().catch(() => {});
    }
    const request = ++this.playRequest;
    this.startingPlayback = true;
    let started = false;
    try {
      const ctx =
        this.activeEngine === 'sf2'
          ? await this.ensureAudioContext()
          : await this.ensurePreviewChain();
      if (request !== this.playRequest || (isCurrent && !isCurrent())) return;

      if ((ctx.state as AudioContextStateEx) !== 'running') {
        configureAudioSession();
        try {
          await ctx.resume();
        } catch {
          if (request === this.playRequest) {
            this.startingPlayback = false;
            this.isPlaying = false;
            this.teardownActivePlayback(false);
            this.notifyClock();
            this.notifyPlayback('interrupted', 'system');
          }
          return;
        }
      }

      if (request !== this.playRequest || (isCurrent && !isCurrent())) return;

      const postResumeState = ctx.state as AudioContextStateEx;
      if (postResumeState !== 'running') {
        this.startingPlayback = false;
        this.isPlaying = false;
        this.teardownActivePlayback(false);
        this.notifyClock();
        this.notifyPlayback(
          'interrupted',
          postResumeState === 'interrupted' ? 'interrupted' : 'suspended',
        );
        return;
      }

      this.onEnd = onEnd;
      // Cleanly tear down previous timers/sources without emitting a false stop/pause event
      // or arming idle-suspend during seeks, style switches, or resyncs.
      this.teardownActivePlayback(true);
      this.clearIdleSuspend();

      const nextOffset =
        fromSec !== undefined ? this.clampTrackTime(fromSec) : this.offsetSec;
      this.offsetSec = nextOffset >= this.duration || nextOffset < 0 ? 0 : nextOffset;
      this.loopPassStartedBeforeEnd = Boolean(
        this.loopRange?.enabled && this.offsetSec < this.loopRange.endTime - 0.01,
      );

      // Engine B (SF2/SF3): 100% off-thread Worker synthesis + native C++ AudioBufferSourceNode segments!
      if (this.activeEngine === 'sf2') {
        // Disconnect preview graph if it was used earlier so ConvolverNode burns 0% real-time CPU!
        this.setPreviewConnected(false);
        const worker = await this.ensureSynthWorker();
        if (request !== this.playRequest || (isCurrent && !isCurrent())) return;
        if ((ctx.state as AudioContextStateEx) !== 'running') {
          this.startingPlayback = false;
          this.isPlaying = false;
          this.teardownActivePlayback(false);
          this.notifyClock();
          this.notifyPlayback(
            'interrupted',
            (ctx.state as AudioContextStateEx) === 'interrupted' ? 'interrupted' : 'suspended',
          );
          return;
        }
        if (this.syncedTrackRef !== this.notes) this.syncTrackToWorker();

        const gen = ++this.streamGeneration;
        const segBus = ctx.createGain();
        segBus.gain.value = 1.0;
        segBus.connect(ctx.destination);
        this.activeSegBus = segBus;
        this.scheduledSources = [];
        this.genScheduledFrames = 0;
        this.genScheduledSongEnd = this.offsetSec;
        this.genEndedScheduled = false;
        this.genLoopEndedScheduled = false;
        this.genEndAudioTime = 0;
        this.genAnchorSongSec = this.offsetSec;
        this.genAnchorAudioTime = ctx.currentTime;
        this.streamClockReady = false;
        this.cachedOriginMs = null;
        this.originSpeakerCalibrated = false;
        this.underrunCount = 0;
        this.scheduledSegmentCount = 0;
        this.clearIdleSuspend();
        this.startingPlayback = false;
        this.isPlaying = true;
        started = true;
        this.setVisibilityListener(true);

        const activeLoopEnd =
          this.loopRange?.enabled && this.loopPassStartedBeforeEnd ? this.loopRange.endTime : null;
        const rawTarget = this.offsetSec + this.getSf2LookaheadSec() * this._playbackRate;
        const targetSongSec = activeLoopEnd !== null ? Math.min(rawTarget, activeLoopEnd) : rawTarget;

        worker.postMessage({
          type: 'play',
          generation: gen,
          offsetSec: this.offsetSec,
          targetSongSec,
          loopEndSec: activeLoopEnd,
          playbackRate: this._playbackRate,
        });

        this.segPumpTimer = unrefTimer(globalThis.setInterval(() => this.pumpMoreSegments(), 250));
        this.notifyClock();
        this.notifyPlayback(startEvent, startReason);
        return;
      }

      // Engine A (Preview key bank): hardware Web Audio clock scheduling (zero setTimeout!)
      this.setPreviewConnected(true);
      let lo = 0;
      let hi = this.notes.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (this.notes[mid].s < this.offsetSec - 0.01) lo = mid + 1;
        else hi = mid;
      }
      this.nextIdx = lo;
      const held: SimpleNote[] = [];
      const seen = new Set<number>();
      for (let i = lo - 1; i >= 0; i--) {
        const note = this.notes[i];
        const key = note.p;
        if (note.ch === 9 || seen.has(key)) continue;
        seen.add(key);
        if (note.s + note.d > this.offsetSec) held.push(note);
      }

      this.lastScheduledSec = this.offsetSec - 0.02;
      this.startAudioSec = ctx.currentTime + 0.015;
      this.cachedOriginMs = null;
      this.originSpeakerCalibrated = false;
      this.updateOriginFromClock(ctx, this.startAudioSec, this.offsetSec);
      this.clearIdleSuspend();
      this.startingPlayback = false;
      this.isPlaying = true;
      started = true;
      this.setVisibilityListener(true);
      this.notifyClock();
      this.notifyPlayback(startEvent, startReason);

      const INTERVAL_MS = 40;
      let signaledStart = false;

      const schedule = () => {
        if (!this.isPlaying || this.inLoopPause || !this.ctx || !this.dryBus) return;
        const rate = this._playbackRate;
        const nowAudio = this.ctx.currentTime;
        const songSec = this.offsetSec + Math.max(0, nowAudio - this.startAudioSec) * rate;
        this.updateOriginFromClock(this.ctx, this.startAudioSec, this.offsetSec);
        const activeLoop = this.loopRange?.enabled && this.loopPassStartedBeforeEnd ? this.loopRange : null;

        if (activeLoop && songSec >= activeLoop.endTime - 0.015 * rate) {
          this.triggerLoopWrap(activeLoop);
          return;
        }

        const rawHorizon = songSec + this.getPreviewLookaheadSec() * rate;
        const horizon = activeLoop ? Math.min(rawHorizon, activeLoop.endTime - 1e-4) : rawHorizon;
        this.previewScheduledUntilSec = Math.max(this.previewScheduledUntilSec, horizon);

        while (held.length || (this.nextIdx < this.notes.length && this.notes[this.nextIdx].s <= horizon)) {
          const resumed = held.pop();
          const n = resumed ?? this.notes[this.nextIdx++];
          if (n.s > this.lastScheduledSec) this.lastScheduledSec = n.s;
          if (n.ch === 9) continue;

          const elapsedSong = resumed ? Math.max(0, songSec - n.s) : 0;
          let durSong = resumed ? n.d - elapsedSong : Math.max(0.06, n.d);
          if (activeLoop) {
            const remaining = activeLoop.endTime - (resumed ? songSec : n.s);
            if (remaining <= 0.01) continue;
            durSong = Math.min(durSong, remaining);
          }
          if (durSong <= 0.01) continue;
          const durAudio = durSong / rate;
          const elapsedAudio = elapsedSong / rate;
          const targetAudio = resumed
            ? Math.max(nowAudio + 0.005, this.startAudioSec)
            : Math.max(nowAudio + 0.005, this.startAudioSec + (n.s - this.offsetSec) / rate);

          this.triggerPreviewNote(
            this.ctx,
            this.dryBus,
            n.p,
            Math.max(1, Math.min(127, n.v)),
            targetAudio,
            durAudio,
            true,
            n.pedalRelease,
            elapsedAudio,
          );
          if (!signaledStart) {
            signaledStart = true;
            finishStart('score');
          }
        }

        if (songSec >= this.duration + 1.5 * rate) {
          if (activeLoop) {
            this.triggerLoopWrap(activeLoop);
            return;
          }
          this.finishNaturalEnd();
        }
      };
      this.previewScheduleFn = schedule;
      this.timer = unrefTimer(globalThis.setInterval(schedule, INTERVAL_MS));
      schedule();
    } catch (err) {
      if (request === this.playRequest && this.isPlaying) {
        this.isPlaying = false;
        this.teardownActivePlayback(false);
        this.notifyClock();
        this.notifyPlayback('interrupted', 'system');
      }
      throw err;
    } finally {
      if (request === this.playRequest) {
        this.startingPlayback = false;
        if (!started && !this.isPlaying) {
          this.scheduleIdleSuspend(25000);
        }
      }
    }
  }

  // =========================================================================
  // Offline Studio WAV Rendering (Dry + Sympathetic + Hall IR, separate export headroom)
  // =========================================================================
  async renderOfflineWav(
    notes: SimpleNote[],
    duration: number,
    reverbWet: number,
    resonanceAmount = this.resonanceAmount,
  ): Promise<Blob> {
    const { audioBufferToWav } = await import('spessasynth_lib');
    return audioBufferToWav(await this.renderOfflineAudio(notes, duration, reverbWet, resonanceAmount));
  }

  private async resolveActiveSf2Buffer(): Promise<ArrayBuffer | null> {
    if (this.activeEngine !== 'sf2' || !this.sf2Bank) return null;
    if (this.sf2Bank.source.kind === 'custom') {
      return this.sf2Bank.source.file.arrayBuffer();
    }
    const { downloadBytes } = await import('./download');
    return downloadSf2(this.sf2Bank.source.spec, downloadBytes);
  }

  async renderOfflineAudio(notes: SimpleNote[], duration: number, reverbWet: number, resonanceAmount: number, hall = this.activeHallId): Promise<AudioBuffer> {
    const sfBuf = await this.resolveActiveSf2Buffer();
    const sr = 44100;
    const leadIn = 0.05;
    const totalSamples = Math.ceil((duration + 3.8) * sr);

    // 1. Dry render pass: render SoundFont or preview source directly into dry OfflineAudioContext
    const dryCtx = new OfflineAudioContext(2, totalSamples, sr);
    if (sfBuf) {
      const { WorkletSynthesizer } = await import('spessasynth_lib');
      await addWorklet(dryCtx, '/spessa/spessasynth_processor.min.js');
      const offSynth = new WorkletSynthesizer(dryCtx, {
        eventsEnabled: false,
        convolverMode: false,
      });
      offSynth.connect(dryCtx.destination);
      await offSynth.isReady;
      offSynth.setSystemParameter('effectsEnabled', false);
      // Disable built-in reverb across all 16 channels so our real Concert Hall IR handles all reverb
      for (let ch = 0; ch < 16; ch++) {
        offSynth.controllerChange(ch, 91, 0);
        offSynth.controllerChange(ch, 93, 0);
        offSynth.midiChannels[ch]?.lockController(91 as never, true);
      }

      const isMultiRender = this.activeMultiChannel && notes.some((n) => (n.ch ?? 0) !== 0 || (n.prog ?? 0) !== 0);
      let midiBytes: Uint8Array;
      const partialPedal = !this.activeMultiChannel && notes.some((n) => pianoChannel(n) > 0);
      if (isMultiRender || partialPedal) {
        const midi = new Midi();
        midi.header.setTempo(120);
        const byChan = new Map<string, SimpleNote[]>();
        for (const n of notes) {
          if (partialPedal && n.ch === 9) continue;
          const key = partialPedal ? pianoChannel(n) + ':0' : `${n.ch ?? 0}:${n.prog ?? 0}`;
          let arr = byChan.get(key);
          if (!arr) { arr = []; byChan.set(key, arr); }
          arr.push(n);
        }
        for (const [key, list] of byChan.entries()) {
          const [chStr, progStr] = key.split(':');
          const tr = midi.addTrack();
          tr.channel = Number(chStr);
          if (tr.channel !== 9) tr.instrument.number = Number(progStr);
          const softCfg = partialPedal ? SOFT_REPEAT_CHANNELS.find((c) => c.ch === tr.channel) : undefined;
          if (softCfg) {
            tr.addCC({ number: 7, ticks: 0, value: softCfg.cc7 / 127 });
            tr.addCC({ number: 72, ticks: 0, value: softCfg.cc72 / 127 });
            tr.addCC({ number: 73, ticks: 0, value: softCfg.cc73 / 127 });
            tr.addCC({ number: 74, ticks: 0, value: 64 / 127 });
          } else if (partialPedal && tr.channel > 0 && tr.channel < releaseCC.length) {
            tr.addCC({ number: 72, ticks: 0, value: releaseCC[tr.channel] / 127 });
          }
          for (const n of list) {
            tr.addNote({
              midi: Math.max(0, Math.min(127, Math.round(n.p))),
              time: Math.max(0, n.s + leadIn),
              duration: Math.max(0.03, n.d),
              velocity: Math.max(1, Math.min(127, n.v)) / 127,
            });
          }
        }
        midiBytes = midi.toArray();
      } else {
        const shiftedNotes = notes
          .filter((n) => n.ch !== 9)
          .map((n) => ({ ...n, s: n.s + leadIn }));
        midiBytes = notesToMidiBytes(shiftedNotes, 'OpuslinRubato');
      }
      const { BasicMIDI } = await import('spessasynth_core');
      const basicMidi = BasicMIDI.fromArrayBuffer(midiBytes.slice().buffer);
      await offSynth.startOfflineRender({
        midiSequence: basicMidi,
        loopCount: 0,
        soundBankList: [{ bankOffset: 0, soundBankBuffer: sfBuf }],
      });
    } else if (this.preview) {
      for (const n of notes) {
        this.triggerPreviewNote(dryCtx, dryCtx.destination, n.p, n.v, n.s + leadIn, Math.max(.06, n.d), false, n.pedalRelease);
      }
    }
    const dryBuf = await dryCtx.startRendering();

    // 2. Sample-accurate Sympathetic String Resonance pass (canonical TypeScript engine)
    if (resonanceAmount > 0.001) {
      const { applyOfflineSympatheticResonance } = await import('./sympatheticResonance');
      const offPedals = notes === this.notes && this.pedalEvents.length ? this.pedalEvents : derivePedalEvents(notes);
      await applyOfflineSympatheticResonance(
        dryBuf.getChannelData(0),
        dryBuf.getChannelData(1),
        {
          sampleRate: sr,
          notes,
          pedalEvents: offPedals,
          leadInSec: leadIn,
          resonanceAmount,
          muteMechanicalNoise: true,
        },
      );
    }

    // 3. Real Concert Hall Convolution Reverb + Safety Limiter pass
    const mixCtx = new OfflineAudioContext(2, totalSamples, sr);
    const src = mixCtx.createBufferSource();
    src.buffer = dryBuf;

    const offLimiter = mixCtx.createDynamicsCompressor();
    offLimiter.threshold.value = -4.0;
    offLimiter.knee.value = 10.0;
    offLimiter.ratio.value = 3.5;
    offLimiter.attack.value = 0.004;
    offLimiter.release.value = 0.14;
    offLimiter.connect(mixCtx.destination);

    src.connect(offLimiter);

    if (reverbWet > 0.001) {
      const irRaw = await this.fetchIrRaw(hall);
      const irBuf = await this.decodeIrBufferForConvolver(mixCtx, irRaw);
      const hp = mixCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 90;
      const conv = mixCtx.createConvolver();
      conv.normalize = true;
      const isTrueStereo4Ch = this.assignConvolverBuffer(mixCtx, conv, irBuf);
      const wet = mixCtx.createGain();
      wet.gain.value = this.effectiveConvolverWetGain(reverbWet, isTrueStereo4Ch);
      src.connect(hp);
      hp.connect(conv);
      conv.connect(wet);
      wet.connect(offLimiter);
    }

    src.start(0);
    return mixCtx.startRendering();
  }
}
