/**
 * Live microphone capture for Opuslin real-time piano transcription.
 * Resamples to target sample rate, emits fixed-duration chunks plus a tail chunk on stop,
 * and supports optional WebAudio metronome clicks and Screen WakeLock.
 */

import { LinearResampler, LiveAudioCapture, supportsSystemAudio, type LiveAudioSource } from '../liveAudioCapture';

const DEFAULT_TARGET_SR = 16000;
const DEFAULT_CHUNK_SECONDS = 5;

export type CaptureSource = LiveAudioSource;
export const supportsSystemAudioCapture = supportsSystemAudio;

export interface MicCaptureOptions {
  source?: CaptureSource;
  /** Target output sample rate in Hz (default 16000 for MuScriptor; 44100 for Transkun). */
  sampleRate?: number;
  /** Emitted chunk duration in seconds (default 5 for MuScriptor; 8 for Transkun). */
  chunkSeconds?: number;
  metronomeEnabled?: boolean;
  bpm?: number;
  beatsPerBar?: number;
  onLevel?: (rms: number) => void;
  onElapsed?: (seconds: number) => void;
  onExternalStop?: () => void;
  onChunk: (pcm: Float32Array, chunkIndex: number, rms: number) => void;
}

export class LiveMicCapture {
  private readonly capture: LiveAudioCapture;
  private readonly resampler: LinearResampler;
  private wakeLock: { release(): Promise<void> } | null = null;
  private metroTimer = 0;
  private metroBeat = 0;
  private readonly targetSr: number;
  private readonly chunkSamples: number;
  private pending: Float32Array;
  private pendingOffset = 0;
  private chunkIndex = 0;
  private totalSamplesOut = 0;

  constructor(private readonly opts: MicCaptureOptions) {
    this.targetSr = opts.sampleRate ?? DEFAULT_TARGET_SR;
    this.chunkSamples = Math.max(1, Math.round(this.targetSr * (opts.chunkSeconds ?? DEFAULT_CHUNK_SECONDS)));
    this.pending = new Float32Array(this.chunkSamples);
    this.resampler = new LinearResampler(this.targetSr);
    this.capture = new LiveAudioCapture({
      source: opts.source,
      resumeOnNonRunning: false,
      trackInterruptionState: false,
      errors: {
        systemUnsupported: '当前浏览器不支持录制标签页或系统声音。',
        systemNoAudio: '未获取到系统/标签页声音，请在浏览器弹窗中勾选「共享音频」后重试。',
        micUnsupported: '当前浏览器不支持麦克风录音（需要 HTTPS 或 localhost 环境）。',
      },
      onBlock: (block, srcRate) => this.ingestBlock(block, srcRate),
      onExternalStop: opts.onExternalStop,
    });
  }

  async start(): Promise<void> {
    const source: CaptureSource = this.opts.source ?? 'mic';
    this.pendingOffset = 0;
    this.chunkIndex = 0;
    this.totalSamplesOut = 0;
    this.resampler.reset();
    await this.capture.start();

    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> };
      };
      if (nav.wakeLock) this.wakeLock = await nav.wakeLock.request('screen');
    } catch { /* ignore wake lock denial */ }

    if (source === 'mic' && this.opts.metronomeEnabled && this.opts.bpm) {
      this.startMetronome(this.opts.bpm, this.opts.beatsPerBar ?? 4);
    }
  }

  private startMetronome(bpm: number, beatsPerBar: number) {
    this.metroBeat = 0;
    const intervalMs = Math.max(150, Math.round(60000 / Math.max(30, Math.min(240, bpm))));
    const click = () => {
      const ctx = this.capture.audioContext;
      if (!ctx || !this.capture.isActive) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isDownbeat = this.metroBeat % beatsPerBar === 0;
      this.metroBeat++;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isDownbeat ? 1180 : 820, now);
      gain.gain.setValueAtTime(isDownbeat ? 0.14 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    };
    click();
    this.metroTimer = window.setInterval(click, intervalMs);
  }

  private ingestBlock(block: Float32Array, srcRate: number) {
    let sq = 0;
    for (let i = 0; i < block.length; i++) sq += block[i] * block[i];
    this.opts.onLevel?.(Math.min(1, Math.sqrt(sq / Math.max(1, block.length)) * 4.5));

    this.resampler.process(block, srcRate, (sample) => {
      this.pending[this.pendingOffset++] = sample;
      this.totalSamplesOut++;
      if (this.pendingOffset >= this.chunkSamples) this.flushChunk(false);
    });
    this.opts.onElapsed?.(this.totalSamplesOut / this.targetSr);
  }

  private flushChunk(isTail: boolean) {
    if (this.pendingOffset === 0) return;
    if (isTail && this.pendingOffset < this.targetSr * 0.25) {
      this.pendingOffset = 0;
      return;
    }
    const out = new Float32Array(this.chunkSamples);
    out.set(this.pending.subarray(0, this.pendingOffset), 0);
    let sq = 0;
    for (let i = 0; i < this.pendingOffset; i++) sq += out[i] * out[i];
    const chunkRms = Math.sqrt(sq / Math.max(1, this.pendingOffset));
    const idx = this.chunkIndex++;
    this.pendingOffset = 0;
    this.opts.onChunk(out, idx, chunkRms);
  }

  /** Stop recording, flush any remaining audio tail, and release the microphone. */
  async stop(): Promise<{ totalSeconds: number; chunksEmitted: number }> {
    if (this.metroTimer) {
      clearInterval(this.metroTimer);
      this.metroTimer = 0;
    }
    this.flushChunk(true);
    await this.capture.stop();
    if (this.wakeLock) {
      await this.wakeLock.release().catch(() => {});
      this.wakeLock = null;
    }
    return { totalSeconds: this.totalSamplesOut / this.targetSr, chunksEmitted: this.chunkIndex };
  }
}
