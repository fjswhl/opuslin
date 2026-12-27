import { isCompactAudioDevice, playbackContext } from './playbackContext';
import { loadKeyBank, type KeyBank } from './keyBank';
import { finishStart } from '../store/playbackMetrics';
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
    sizeLabel: '23 MB',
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
export const DEFAULT_TIMBRE_ID = 'abbey_steinway_d';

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

  return (await downloadBytes(url, onProgress)).buffer;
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
  private previewInitPromise: Promise<void> | null = null;

  // Real Concert Hall IR cache (raw ArrayBuffer for both live & offline contexts)
  private irRawCache = new Map<string, ArrayBuffer>();
  private irDecodedCache = new Map<string, { sampleRate: number; left: Float32Array; right: Float32Array }>();
  public activeHallId = 'musikverein';

  // Engine A: Instant Lightweight Preview Key Bank (bundled stereo samples)
  private activeVoices: ActivePreviewVoice[] = [];

  // Engine B: Full-Chain Background Worker Synth + Native C++ AudioBufferSourceNode Streaming
  private synthWorker: Worker | null = null;
  private workerInitPromise: Promise<Worker> | null = null;
  private bankReqId = 0;
  private pendingBankReqs = new Map<number, { resolve: () => void; reject: (err: Error) => void }>();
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
  private segPumpTimer: number | null = null;
  private paramResyncTimer: number | null = null;
  public underrunCount = 0;
  public scheduledSegmentCount = 0;

  private cachedOriginMs: number | null = null;
  private originSpeakerCalibrated = false;
  private calibratedLatencySec: number | null = null;
  private calibTimers: number[] = [];
  private idleSuspendTimer: number | null = null;
  private clockListeners = new Set<() => void>();

  // Retain just the active bank for offline WAV export. Released instruments
  // can be reconstructed from the verified, compressed parts on disk.
  private sf2Bank?: { id: string; buffer: ArrayBuffer };
  private loadGeneration = 0;
  private activeMultiChannel = false;

  public activePresetId = DEFAULT_TIMBRE_ID;
  private preview?: KeyBank;
  public activeEngine: PianoPresetSpec['engine'] = 'sf2';
  public ready = false;
  public isPlaying = false;

  private reverbWet = 0.28;
  private resonanceAmount = 0.55;
  private offsetSec = 0;
  private startAudioSec = 0;
  private timer: number | null = null;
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

  // =========================================================================
  // Master Acoustic Chain Initialization (Real Hall IR + True-Peak Limiter)
  // =========================================================================
  // A manual note must unlock audio inside the gesture, even on the MP3
  // player where no SoundFont, effects or transport have been initialized.
  audioContext(): AudioContext {
    this.clearIdleSuspend();
    if (!this.isPlaying) this.scheduleIdleSuspend(25000);
    return this.ctx ??= playbackContext();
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

  private estimateSpeakerOriginMs(
    ctx: AudioContext | null,
    audioTime: number,
    songSec: number,
  ): { originMs: number; calibrated: boolean } {
    const perfNow = performance.now();
    if (!ctx) return { originMs: perfNow - songSec * 1000, calibrated: false };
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
      return { originMs: ts.performanceTime! + (audioTime - ts.contextTime!) * 1000 - songSec * 1000, calibrated: true };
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
    return { originMs: perfNow + (audioTime - ctx.currentTime + estLat) * 1000 - songSec * 1000, calibrated: false };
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
    for (const id of this.calibTimers) window.clearTimeout(id);
    this.calibTimers.length = 0;
  }

  private scheduleFastCalibration() {
    this.clearCalibTimers();
    if (typeof window === 'undefined' || this.originSpeakerCalibrated) return;
    for (const delay of [35, 90, 170]) {
      this.calibTimers.push(window.setTimeout(() => {
        if (this.isPlaying && this.streamClockReady && this.ctx && !this.originSpeakerCalibrated &&
            this.updateOriginFromClock(this.ctx, this.genAnchorAudioTime, this.genAnchorSongSec)) {
          this.notifyClock();
        }
      }, delay));
    }
  }

  private clearIdleSuspend() {
    if (this.idleSuspendTimer !== null) {
      window.clearTimeout(this.idleSuspendTimer);
      this.idleSuspendTimer = null;
    }
  }

  private scheduleIdleSuspend(delayMs = 25000) {
    this.clearIdleSuspend();
    if (typeof window === 'undefined') return;
    this.idleSuspendTimer = window.setTimeout(() => {
      this.idleSuspendTimer = null;
      if (!this.isPlaying && this.activeVoices.length === 0 && this.ctx?.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    }, delayMs);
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
      hallWetGain.gain.value = this.reverbWet;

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
  ): Promise<{ sampleRate: number; left: Float32Array; right: Float32Array }> {
    const cacheKey = `${hallId}@${ctx.sampleRate}`;
    const cached = this.irDecodedCache.get(cacheKey);
    if (cached) return cached;
    const ab = await this.fetchIrRaw(hallId);
    const decoded = await ctx.decodeAudioData(ab.slice(0));
    const maxSec = isCompactAudioDevice() ? MOBILE_IR_MAX_SEC : DESKTOP_IR_MAX_SEC;
    const trimmed = trimIrForMobile(ctx, decoded, maxSec);
    const left = trimmed.getChannelData(0).slice();
    const right = (trimmed.numberOfChannels > 1 ? trimmed.getChannelData(1) : trimmed.getChannelData(0)).slice();
    const entry = { sampleRate: trimmed.sampleRate, left, right };
    this.irDecodedCache.set(cacheKey, entry);
    return entry;
  }

  private async syncHallIrToWorker(ctx: AudioContext, worker: Worker, hallId: string): Promise<void> {
    const entry = await this.decodeHallIrForWorker(ctx, hallId);
    const leftCopy = entry.left.slice();
    const rightCopy = entry.right.slice();
    worker.postMessage(
      {
        type: 'setHallIr',
        sampleRate: entry.sampleRate,
        left: leftCopy,
        right: rightCopy,
      },
      [leftCopy.buffer, rightCopy.buffer],
    );
    this.syncedHallId = hallId;
  }

  private scheduleParamResync() {
    if (!this.isPlaying || this.activeEngine !== 'sf2') return;
    if (this.paramResyncTimer !== null) window.clearTimeout(this.paramResyncTimer);
    this.paramResyncTimer = window.setTimeout(() => {
      this.paramResyncTimer = null;
      if (this.isPlaying && this.activeEngine === 'sf2') {
        void this.play(this.getCurrentTime(), this.onEnd);
      }
    }, 120);
  }

  async loadHallIr(hallId: string): Promise<HallIrSpec> {
    const spec = HALL_IR_PRESETS.find((h) => h.id === hallId) ?? HALL_IR_PRESETS[0];
    const ab = await this.fetchIrRaw(spec.id);
    if (this.ctx && this.hallConvolver) {
      const decoded = await this.ctx.decodeAudioData(ab.slice(0));
      this.hallConvolver.buffer = isCompactAudioDevice() ? trimIrForMobile(this.ctx, decoded) : decoded;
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
      this.hallWetGain.gain.setTargetAtTime(this.reverbWet, this.ctx.currentTime, 0.02);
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
      // Cap live preview voices gracefully at 96 so dense pedaled passages never overload Web Audio
      if (this.activeVoices.length >= 96) {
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
    this.genScheduledSongEnd = msg.endSongSec ?? this.genScheduledSongEnd + frames / sr;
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
        this.stop(true);
        this.onEnd?.();
        this.onScoreEnd?.();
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
        this.stop(true);
        this.onEnd?.();
        this.onScoreEnd?.();
      }
      return;
    }
    const curSong = this.getCurrentTime();
    const activeLoopEnd =
      this.loopRange?.enabled && this.loopPassStartedBeforeEnd ? this.loopRange.endTime : null;
    if (activeLoopEnd !== null && curSong >= activeLoopEnd - 0.015) {
      this.triggerLoopWrap(this.loopRange!);
      return;
    }
    const rawTarget = curSong + NORMAL_LOOKAHEAD_SEC;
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
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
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
        };
      });

      worker.postMessage({
        type: 'init',
        sampleRate: ctx.sampleRate,
        compact,
        resonanceAmount: this.resonanceAmount,
        reverbWet: this.reverbWet,
      });

      // Initialize Worker synth and decode concert hall IR in parallel!
      const [, irResult] = await Promise.all([
        readyPromise,
        this.decodeHallIrForWorker(ctx, this.activeHallId).catch(() => null),
      ]);
      if (irResult) {
        const leftCopy = irResult.left.slice();
        const rightCopy = irResult.right.slice();
        worker.postMessage(
          {
            type: 'setHallIr',
            sampleRate: irResult.sampleRate,
            left: leftCopy,
            right: rightCopy,
          },
          [leftCopy.buffer, rightCopy.buffer],
        );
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
    onStatus?: (loading: boolean, text: DisplayText) => void,
    multiChannel = false,
    gen = ++this.loadGeneration,
  ): Promise<void> {
    onStatus?.(true, message("初始化 AudioWorklet 并装载 {0}...", label));
    const worker = await this.ensureSynthWorker();
    if (gen !== this.loadGeneration) return;
    if (this.notes.length > 0 && this.syncedTrackRef !== this.notes) {
      this.syncTrackToWorker();
    }
    const reqId = ++this.bankReqId;
    const copy = buf.slice(0);
    await new Promise<void>((resolve, reject) => {
      this.pendingBankReqs.set(reqId, { resolve, reject });
      worker.postMessage({ type: 'loadBank', reqId, id, buffer: copy, multiChannel }, [copy]);
    });
    if (gen !== this.loadGeneration) return;
    this.sf2Bank = { id, buffer: buf };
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
      if (this.sf2Bank?.id === spec.id) {
        await this.activateSf2Buffer(spec.id, this.sf2Bank.buffer, () => spec.shortName, onStatus, isMulti, gen);
        return spec;
      }

      onStatus?.(true, spec.sizeLabel
        ? message("加载 {0} ({1})...", () => spec.shortName, spec.sizeLabel)
        : message("加载 {0}...", () => spec.shortName));
      const { assetLoadMessage, downloadBytes } = await import('./download');
      let lastReport = 0;
      const ab = await downloadSf2(spec, downloadBytes, (loaded, total, parts) => {
        const now = performance.now();
        if (now - lastReport < 120 && loaded < total) return;
        lastReport = now;
        onProgress?.(loaded, total, parts);
        onStatus?.(true, assetLoadMessage(() => spec.shortName, loaded, total, parts));
      });

      if (gen === this.loadGeneration && this.activePresetId === spec.id) {
        await this.activateSf2Buffer(spec.id, ab, () => spec.shortName, onStatus, isMulti, gen);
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
    this.releaseAll();
    this.ready = false;
    const shortName = file.name.replace(/\.(sf2|sf3|dls)$/i, '').slice(0, 24);
    onStatus?.(true, message("读取本地音色 {0}...", shortName));
    const ab = await file.arrayBuffer();
    const customId = `custom_${file.name}`;
    if (gen === this.loadGeneration) {
      await this.activateSf2Buffer(customId, ab, shortName, onStatus, true, gen);
    }
    return shortName;
  }

  // =========================================================================
  // Transport & Live Playback
  // =========================================================================
  setTrack(notes: SimpleNote[], duration: number, pedals?: readonly Pedal[]) {
    this.notes = notes;
    this.pedalEvents = resolvePedalEvents(notes, pedals);
    this.duration = duration;
    if (this.offsetSec > duration) this.offsetSec = 0;
    this.syncedTrackRef = null;
    if (this.synthWorker) this.syncTrackToWorker();
    this.notifyClock();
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
    const curSec = this.getCurrentTime();
    const warpedSec = warp ? Math.min(duration, warp(curSec)) : undefined;
    this.notes = notes;
    this.pedalEvents = resolvePedalEvents(notes, pedals);
    this.duration = duration;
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
      this.cachedOriginMs = performance.now() - warpedSec * 1000;
      this.notifyClock();
    } else if (silentBeforeSec !== undefined) {
      this.notifyClock();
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
    const activeLoopEnd =
      this.loopRange?.enabled && this.loopPassStartedBeforeEnd ? this.loopRange.endTime : null;
    if (this.activeEngine === 'sf2') {
      if (!this.streamClockReady) return this.offsetSec;
      const rawAudio =
        this.genAnchorSongSec +
        Math.max(0, (this.ctx?.currentTime ?? this.genAnchorAudioTime) - this.genAnchorAudioTime);
      let time = rawAudio;
      if (this.cachedOriginMs !== null) {
        const heard = (performance.now() - this.cachedOriginMs) / 1000;
        time = Math.max(this.offsetSec, Math.min(rawAudio + 0.08, heard));
      }
      return activeLoopEnd !== null ? Math.min(time, activeLoopEnd) : time;
    }
    const rawPreview = this.offsetSec + Math.max(0, (this.ctx?.currentTime ?? this.startAudioSec) - this.startAudioSec);
    let time = rawPreview;
    if (this.cachedOriginMs !== null) {
      const heard = (performance.now() - this.cachedOriginMs) / 1000;
      time = Math.max(this.offsetSec, Math.min(rawPreview + 0.15, heard));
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
    this.offsetSec = Math.max(0, Math.min(sec, this.duration));
    if (wasPlaying) {
      this.streamClockReady = false;
      this.cachedOriginMs = null;
    }
    this.notifyClock();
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
      window.clearInterval(this.segPumpTimer);
      this.segPumpTimer = null;
    }
    this.clearCalibTimers();
    if (this.paramResyncTimer !== null) {
      window.clearTimeout(this.paramResyncTimer);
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
      window.setTimeout(() => {
        try { oldBus.disconnect(); } catch {}
        for (const s of oldSources) {
          try { s.disconnect(); } catch {}
        }
      }, 60);
    }

    if (this.ctx && this.activeVoices.length > 0) {
      const now = this.ctx.currentTime;
      for (const v of this.activeVoices) {
        try {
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

  stop(resetZero = false) {
    this.playRequest++;
    this.isPlaying = false;
    this.clearLoopPauseTimer();
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.releaseAll();
    if (resetZero) this.offsetSec = 0;
    this.scheduleIdleSuspend(25000);
    this.notifyClock();
  }

  pause() {
    if (!this.isPlaying) return;
    this.offsetSec = this.getCurrentTime();
    this.stop(false);
  }

  async play(fromSec?: number, onEnd?: () => void, isCurrent?: () => boolean) {
    if (!this.notes.length || !this.ready) return;
    this.clearIdleSuspend();
    const request = ++this.playRequest;
    const ctx =
      this.activeEngine === 'sf2'
        ? await this.ensureAudioContext()
        : await this.ensurePreviewChain();
    if (ctx.state === 'suspended') await ctx.resume();

    if (request !== this.playRequest || (isCurrent && !isCurrent())) return;
    this.onEnd = onEnd;
    this.stop(false);
    this.clearIdleSuspend();
    const activePlayGen = this.playRequest;
    this.offsetSec = fromSec !== undefined ? Math.max(0, Math.min(fromSec, this.duration)) : this.offsetSec;
    if (this.offsetSec >= this.duration || this.offsetSec < 0) this.offsetSec = 0;
    this.loopPassStartedBeforeEnd = Boolean(
      this.loopRange?.enabled && this.offsetSec < this.loopRange.endTime - 0.01,
    );

    // Engine B (SF2/SF3): 100% off-thread Worker synthesis + native C++ AudioBufferSourceNode segments!
    if (this.activeEngine === 'sf2') {
      // Disconnect preview graph if it was used earlier so ConvolverNode burns 0% real-time CPU!
      this.setPreviewConnected(false);
      const worker = await this.ensureSynthWorker();
      if (activePlayGen !== this.playRequest || (isCurrent && !isCurrent())) return;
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
      this.isPlaying = true;

      const activeLoopEnd =
        this.loopRange?.enabled && this.loopPassStartedBeforeEnd ? this.loopRange.endTime : null;
      const targetSongSec =
        activeLoopEnd !== null
          ? Math.min(this.offsetSec + NORMAL_LOOKAHEAD_SEC, activeLoopEnd)
          : this.offsetSec + NORMAL_LOOKAHEAD_SEC;

      worker.postMessage({
        type: 'play',
        generation: gen,
        offsetSec: this.offsetSec,
        targetSongSec,
        loopEndSec: activeLoopEnd,
      });

      this.segPumpTimer = window.setInterval(() => this.pumpMoreSegments(), 250);
      this.notifyClock();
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
    this.isPlaying = true;
    this.notifyClock();

    const LOOKAHEAD = 0.65;
    const INTERVAL_MS = 40;
    let signaledStart = false;

    const schedule = () => {
      if (!this.isPlaying || this.inLoopPause || !this.ctx || !this.dryBus) return;
      const nowAudio = this.ctx.currentTime;
      const songSec = this.offsetSec + Math.max(0, nowAudio - this.startAudioSec);
      this.updateOriginFromClock(this.ctx, this.startAudioSec, this.offsetSec);
      const activeLoop = this.loopRange?.enabled && this.loopPassStartedBeforeEnd ? this.loopRange : null;

      if (activeLoop && songSec >= activeLoop.endTime - 0.015) {
        this.triggerLoopWrap(activeLoop);
        return;
      }

      const rawHorizon = songSec + LOOKAHEAD;
      const horizon = activeLoop ? Math.min(rawHorizon, activeLoop.endTime - 1e-4) : rawHorizon;

      while (held.length || (this.nextIdx < this.notes.length && this.notes[this.nextIdx].s <= horizon)) {
        const resumed = held.pop();
        const n = resumed ?? this.notes[this.nextIdx++];
        if (n.s > this.lastScheduledSec) this.lastScheduledSec = n.s;
        if (n.ch === 9) continue;

        const elapsed = resumed ? Math.max(0, songSec - n.s) : 0;
        let dur = resumed ? n.d - elapsed : Math.max(0.06, n.d);
        if (activeLoop) {
          const remaining = activeLoop.endTime - (resumed ? songSec : n.s);
          if (remaining <= 0.01) continue;
          dur = Math.min(dur, remaining);
        }
        if (dur <= 0.01) continue;
        const targetAudio = resumed
          ? Math.max(nowAudio + 0.005, this.startAudioSec)
          : Math.max(nowAudio + 0.005, this.startAudioSec + (n.s - this.offsetSec));

        this.triggerPreviewNote(
          this.ctx,
          this.dryBus,
          n.p,
          Math.max(1, Math.min(127, n.v)),
          targetAudio,
          dur,
          true,
          n.pedalRelease,
          elapsed,
        );
        if (!signaledStart) {
          signaledStart = true;
          finishStart('score');
        }
      }

      if (songSec >= this.duration + 1.5) {
        if (activeLoop) {
          this.triggerLoopWrap(activeLoop);
          return;
        }
        this.stop(true);
        this.onEnd?.();
        this.onScoreEnd?.();
      }
    };
    this.timer = window.setInterval(schedule, INTERVAL_MS);
    schedule();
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

  async renderOfflineAudio(notes: SimpleNote[], duration: number, reverbWet: number, resonanceAmount: number, hall = this.activeHallId): Promise<AudioBuffer> {
    const sfBuf = this.activeEngine === 'sf2' ? this.sf2Bank?.buffer : null;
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
        soundBankList: [{ bankOffset: 0, soundBankBuffer: sfBuf.slice(0) }],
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
      const irBuf = await mixCtx.decodeAudioData(irRaw.slice(0));
      const hp = mixCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 90;
      const conv = mixCtx.createConvolver();
      conv.normalize = true;
      conv.buffer = irBuf;
      const wet = mixCtx.createGain();
      wet.gain.value = reverbWet;
      src.connect(hp);
      hp.connect(conv);
      conv.connect(wet);
      wet.connect(offLimiter);
    }

    src.start(0);
    return mixCtx.startRendering();
  }
}
