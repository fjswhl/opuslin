/**
 * Main-thread client for Pianora's on-device audio transcription (upload + live mic/system).
 *
 * Routes solo-piano (`variant === 'piano'`) to the dedicated Transkun 2.0 +
 * MIDI2ScoreTransformer worker (44.1 kHz expressive MIDI with velocity & pedal +
 * grand-staff MusicXML 4.0), and multi-instrument / piano-reduction modes to
 * the MuScriptor Q4 WebGPU worker (16 kHz).
 */

import TranscribeWorker from './transcribe.worker?worker';
import PianoTranscribeWorker from './pianoTranscribe.worker?worker';
import type { TranscriberVariant } from '../assetRelease';
import {
  LiveMicCapture,
  supportsSystemAudioCapture,
  type CaptureSource,
} from './micCapture';

export { supportsSystemAudioCapture, type CaptureSource, type TranscriberVariant };

export const TRANSCRIBER_MODELS: Record<
  TranscriberVariant,
  { label: string; shortLabel: string; sizeMb: number }
> = {
  piano: { label: 'Transkun + M2ST', shortLabel: 'Transkun + M2ST', sizeMb: 54 },
  small: { label: 'MuScriptor-small Q4', shortLabel: 'Small Q4', sizeMb: 52 },
  medium: { label: 'MuScriptor-medium Q4', shortLabel: 'Medium Q4', sizeMb: 145 },
};

export interface TranscriberModelStatus {
  variant: TranscriberVariant;
  phase: 'idle' | 'loading' | 'ready' | 'error';
  progress: number;
  adapter?: string;
  maxBatch?: number;
  message: string;
}

export interface LiveNoteEvent {
  type: 'start' | 'end';
  pitch?: number;
  start?: number;
  end?: number;
  index: number;
  instrument?: string;
}

export interface TranscriptionDoneResult {
  variant: TranscriberVariant;
  midiFile: File;
  midiBytes: Uint8Array<ArrayBuffer>;
  /** Publication-grade grand-staff MusicXML produced directly by MIDI2ScoreTransformer (solo piano). */
  musicXml?: string;
  bpm: number;
  noteCount: number;
  elapsedSec: number;
  tokens: number;
  adapter: string;
}

export type TranscriptionTrackMode = 'piano_only' | 'all_to_piano' | 'multi_instrument';

export interface TranscribeOptions {
  variant?: TranscriberVariant;
  trackMode: TranscriptionTrackMode;
  bpm: number | null;
  timeSigNum: number;
  timeSigDen: number;
  onNotes?: (events: LiveNoteEvent[]) => void;
  onProgress?: (completed: number, total: number) => void;
}

let muscriptorWorker: Worker | null = null;
let pianoWorker: Worker | null = null;

const statusByVariant: Record<TranscriberVariant, TranscriberModelStatus> = {
  piano: {
    variant: 'piano',
    phase: 'idle',
    progress: 0,
    message: '点击开始时将按需加载纯钢琴专用模型',
  },
  small: {
    variant: 'small',
    phase: 'idle',
    progress: 0,
    message: '点击开始时将按需加载离线扒谱模型',
  },
  medium: {
    variant: 'medium',
    phase: 'idle',
    progress: 0,
    message: '点击开始时将按需加载离线扒谱模型',
  },
};

let lastUpdatedStatus: TranscriberModelStatus = statusByVariant.piano;
const statusListeners = new Set<(s: TranscriberModelStatus) => void>();

type ActiveCallbacks = {
  variant: TranscriberVariant;
  onNotes?: (events: LiveNoteEvent[]) => void;
  onProgress?: (completed: number, total: number) => void;
  onLiveProgress?: (processed: number, queued: number) => void;
  onLiveReady?: () => void;
  onComplete: (res: TranscriptionDoneResult) => void;
  onError: (msg: string) => void;
  filename: string;
};

let activeCb: ActiveCallbacks | null = null;

function setStatus(next: TranscriberModelStatus) {
  statusByVariant[next.variant] = next;
  lastUpdatedStatus = next;
  for (const fn of statusListeners) fn(next);
}

export function getTranscriberModelStatus(variant: TranscriberVariant): TranscriberModelStatus {
  return statusByVariant[variant];
}

function normalizeVariant(v: unknown, fallback: TranscriberVariant): TranscriberVariant {
  if (v === 'piano' || v === 'small' || v === 'medium') return v;
  return fallback;
}

function attachWorkerHandlers(w: Worker, kind: 'piano' | 'muscriptor') {
  w.onmessage = (e: MessageEvent) => {
    const msg = e.data;
    if (msg.type === 'model_status') {
      const v = normalizeVariant(msg.variant, kind === 'piano' ? 'piano' : 'small');
      setStatus({
        variant: v,
        phase: msg.phase,
        progress: msg.progress ?? 0,
        adapter: msg.adapter,
        maxBatch: msg.maxBatch,
        message: msg.message ?? '',
      });
    } else if (msg.type === 'notes') {
      activeCb?.onNotes?.(msg.events as LiveNoteEvent[]);
    } else if (msg.type === 'progress') {
      activeCb?.onProgress?.(msg.completed, msg.total);
    } else if (msg.type === 'live_progress') {
      activeCb?.onLiveProgress?.(msg.processed, msg.queued);
    } else if (msg.type === 'live_ready') {
      activeCb?.onLiveReady?.();
    } else if (msg.type === 'complete') {
      const cb = activeCb;
      activeCb = null;
      if (!cb) return;
      const bytes = msg.midiBytes as Uint8Array<ArrayBuffer>;
      const midiFile = new File([bytes], cb.filename, { type: 'audio/midi' });
      cb.onComplete({
        variant: normalizeVariant(msg.variant, cb.variant),
        midiFile,
        midiBytes: bytes,
        musicXml: typeof msg.musicXml === 'string' && msg.musicXml.length > 0 ? msg.musicXml : undefined,
        bpm: msg.bpm,
        noteCount: msg.noteCount,
        elapsedSec: msg.elapsedSec,
        tokens: msg.tokens,
        adapter: msg.adapter,
      });
    } else if (msg.type === 'error') {
      const cb = activeCb;
      activeCb = null;
      cb?.onError(msg.message || '音频扒谱失败');
    }
  };

  w.onerror = (err) => {
    const fallbackVariant: TranscriberVariant =
      kind === 'piano' ? 'piano' : activeCb?.variant === 'medium' ? 'medium' : 'small';
    const msg =
      err.message ||
      (kind === 'piano'
        ? '纯钢琴扒谱引擎异常退出，请重试或切换至 Small 模型。'
        : '扒谱引擎异常退出（可能是设备内存不足，请尝试切换回 Small 模型）');
    try {
      w.terminate();
    } catch {
      // Ignore termination errors
    }
    if (kind === 'piano') pianoWorker = null;
    else muscriptorWorker = null;
    setStatus({ variant: fallbackVariant, phase: 'error', progress: 0, message: msg });
    const cb = activeCb;
    activeCb = null;
    cb?.onError(msg);
  };
}

function getWorkerFor(variant: TranscriberVariant): Worker {
  if (variant === 'piano') {
    if (!pianoWorker) {
      pianoWorker = new PianoTranscribeWorker();
      attachWorkerHandlers(pianoWorker, 'piano');
    }
    return pianoWorker;
  }
  if (!muscriptorWorker) {
    muscriptorWorker = new TranscribeWorker();
    attachWorkerHandlers(muscriptorWorker, 'muscriptor');
  }
  return muscriptorWorker;
}

export function subscribeTranscriberStatus(cb: (s: TranscriberModelStatus) => void): () => void {
  statusListeners.add(cb);
  cb(lastUpdatedStatus);
  return () => {
    statusListeners.delete(cb);
  };
}

export function preloadTranscriberModel(variant: TranscriberVariant = 'piano'): void {
  const w = getWorkerFor(variant);
  const cur = statusByVariant[variant];
  if (cur.phase === 'ready' || cur.phase === 'loading') {
    setStatus(cur);
    return;
  }
  const info = TRANSCRIBER_MODELS[variant];
  setStatus({ variant, phase: 'loading', progress: 0, message: `正在准备 ${info.label}…` });
  w.postMessage({ type: 'preload', variant });
}

export function abortTranscription(): void {
  activeCb = null;
  muscriptorWorker?.postMessage({ type: 'abort' });
  pianoWorker?.postMessage({ type: 'abort' });
}

async function decodeAudioFileToSampleRate(
  file: File,
  targetSampleRate: number,
): Promise<{ pcm: Float32Array; durationSec: number }> {
  const ab = await file.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    let decoded: AudioBuffer;
    try {
      decoded = await ctx.decodeAudioData(ab.slice(0));
    } catch {
      throw new Error('无法解析该文件的音轨，请确认音频或录屏视频包含声音且格式受浏览器支持。');
    }
    const targetLen = Math.max(1, Math.ceil(decoded.duration * targetSampleRate));
    const offline = new OfflineAudioContext(1, targetLen, targetSampleRate);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start(0);
    const rendered = await offline.startRendering();
    return {
      pcm: new Float32Array(rendered.getChannelData(0)),
      durationSec: decoded.duration,
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}

/** Decode any browser-supported audio or video file (MP3/WAV/OGG/M4A/FLAC/MP4/MOV) to 16 kHz mono PCM. */
export async function decodeAudioFileTo16k(file: File): Promise<{ pcm16k: Float32Array; durationSec: number }> {
  const { pcm, durationSec } = await decodeAudioFileToSampleRate(file, 16000);
  return { pcm16k: pcm, durationSec };
}

/** Decode any browser-supported audio or video file to 44.1 kHz mono PCM for Transkun. */
export async function decodeAudioFileTo44k(file: File): Promise<{ pcm44k: Float32Array; durationSec: number }> {
  const { pcm, durationSec } = await decodeAudioFileToSampleRate(file, 44100);
  return { pcm44k: pcm, durationSec };
}

function resolveEffectiveVariant(opts: { variant?: TranscriberVariant; trackMode: TranscriptionTrackMode }): TranscriberVariant {
  if (opts.trackMode !== 'piano_only') {
    return opts.variant === 'medium' ? 'medium' : 'small';
  }
  return opts.variant ?? 'piano';
}

/** Transcribe an uploaded audio File completely locally in the browser. */
export async function transcribeAudioFile(
  file: File,
  opts: TranscribeOptions,
): Promise<TranscriptionDoneResult> {
  const variant = resolveEffectiveVariant(opts);
  const w = getWorkerFor(variant);
  const baseName = file.name.replace(/\.[^/.]+$/, '') || 'transcribed';
  const cleanTitle = baseName.replace(/[_-]+/g, ' ').trim() || 'Piano Transcription';

  if (variant === 'piano') {
    const { pcm44k } = await decodeAudioFileTo44k(file);
    return new Promise<TranscriptionDoneResult>((resolve, reject) => {
      activeCb = {
        variant: 'piano',
        filename: `${baseName}.mid`,
        onNotes: opts.onNotes,
        onProgress: opts.onProgress,
        onComplete: resolve,
        onError: (msg) => reject(new Error(msg)),
      };
      w.postMessage(
        {
          type: 'transcribe_file',
          variant: 'piano',
          pcm44k,
          bpm: opts.bpm,
          timeSigNum: opts.timeSigNum,
          timeSigDen: opts.timeSigDen,
          title: cleanTitle,
        },
        [pcm44k.buffer],
      );
    });
  }

  const { pcm16k } = await decodeAudioFileTo16k(file);
  const instruments = opts.trackMode === 'piano_only' ? ['acoustic_piano'] : [];
  const pianoOnly = opts.trackMode !== 'multi_instrument';

  return new Promise<TranscriptionDoneResult>((resolve, reject) => {
    activeCb = {
      variant,
      filename: `${baseName}.mid`,
      onNotes: opts.onNotes,
      onProgress: opts.onProgress,
      onComplete: resolve,
      onError: (msg) => reject(new Error(msg)),
    };
    w.postMessage(
      {
        type: 'transcribe_file',
        variant,
        pcm16k,
        instruments,
        bpm: opts.bpm,
        timeSigNum: opts.timeSigNum,
        timeSigDen: opts.timeSigDen,
        pianoOnly,
      },
      [pcm16k.buffer],
    );
  });
}

export interface LiveSessionController {
  stopAndFinish: () => Promise<TranscriptionDoneResult>;
  cancel: () => Promise<void>;
}

/** Start a real-time microphone or desktop system/tab audio streaming transcription session. */
export async function startLiveRecordingTranscription(opts: {
  variant?: TranscriberVariant;
  source?: CaptureSource;
  trackMode: TranscriptionTrackMode;
  bpm: number | null;
  timeSigNum: number;
  timeSigDen: number;
  metronomeEnabled: boolean;
  onLevel?: (rms: number) => void;
  onElapsed?: (seconds: number) => void;
  onExternalStop?: () => void;
  onNotes?: (events: LiveNoteEvent[]) => void;
  onLiveProgress?: (processed: number, queued: number) => void;
}): Promise<LiveSessionController> {
  const variant = resolveEffectiveVariant(opts);
  const w = getWorkerFor(variant);
  const instruments = opts.trackMode === 'piano_only' ? ['acoustic_piano'] : [];
  const pianoOnly = opts.trackMode !== 'multi_instrument';
  const source: CaptureSource = opts.source ?? 'mic';

  let resolveComplete!: (res: TranscriptionDoneResult) => void;
  let rejectComplete!: (err: Error) => void;
  const donePromise = new Promise<TranscriptionDoneResult>((resolve, reject) => {
    resolveComplete = resolve;
    rejectComplete = reject;
  });

  // 1. Initialize worker live session (loads model first if not cached yet)
  const prefix = source === 'system' ? 'system-audio' : 'live-recording';
  const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
  const filename = `${prefix}-${stamp}.mid`;

  await new Promise<void>((resolve, reject) => {
    activeCb = {
      variant,
      filename,
      onNotes: opts.onNotes,
      onLiveProgress: opts.onLiveProgress,
      onLiveReady: resolve,
      onComplete: resolveComplete,
      onError: (msg) => {
        const e = new Error(msg);
        reject(e);
        rejectComplete(e);
      },
    };
    if (variant === 'piano') {
      w.postMessage({
        type: 'live_start',
        variant: 'piano',
        bpm: opts.bpm,
        timeSigNum: opts.timeSigNum,
        timeSigDen: opts.timeSigDen,
        title: `${prefix} ${stamp}`,
      });
    } else {
      w.postMessage({
        type: 'live_start',
        variant,
        instruments,
        bpm: opts.bpm,
        timeSigNum: opts.timeSigNum,
        timeSigDen: opts.timeSigDen,
        pianoOnly,
      });
    }
  });

  // 2. Start microphone or desktop tab/system audio AudioWorklet capture
  const isPiano = variant === 'piano';
  const mic = new LiveMicCapture({
    source,
    sampleRate: isPiano ? 44100 : 16000,
    chunkSeconds: isPiano ? 8 : 5,
    metronomeEnabled: opts.metronomeEnabled,
    bpm: opts.bpm ?? 100,
    beatsPerBar: opts.timeSigNum,
    onLevel: opts.onLevel,
    onElapsed: opts.onElapsed,
    onExternalStop: opts.onExternalStop,
    onChunk: (pcm, chunkIndex, rms) => {
      if (isPiano) {
        w.postMessage({ type: 'live_chunk', pcm44k: pcm, chunkIndex, rms }, [pcm.buffer]);
      } else {
        w.postMessage({ type: 'live_chunk', pcm16k: pcm, chunkIndex, rms }, [pcm.buffer]);
      }
    },
  });

  try {
    await mic.start();
  } catch (err) {
    abortTranscription();
    throw err;
  }

  return {
    async stopAndFinish() {
      const { chunksEmitted } = await mic.stop();
      if (chunksEmitted === 0) {
        abortTranscription();
        throw new Error('录音时间过短，未采集到有效音频。');
      }
      w.postMessage({ type: 'live_finish' });
      return donePromise;
    },
    async cancel() {
      await mic.stop();
      abortTranscription();
    },
  };
}
