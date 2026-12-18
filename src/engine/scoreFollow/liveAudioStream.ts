/**
 * Low-latency streaming microphone capture for real-time piano score following.
 *
 * - Disables echoCancellation, noiseSuppression, and autoGainControl so browser voice DSP
 *   never distorts piano harmonics or sustain tails.
 * - Uses `pcm_recorder_worklet.js` with `blockSize: 512` (~10.7 ms @ 48 kHz) and resamples
 *   online to exact 22,050 Hz, emitting 512-sample (23.22 ms) frames with zero-copy transfer.
 * - Handles iOS/iPadOS Safari background / lock-screen `interrupted` state gracefully with
 *   explicit status reporting and one-tap resume.
 */

import { FOLLOW_HOP_SIZE, FOLLOW_SAMPLE_RATE } from './dspFrontend';

export type AudioStreamState = 'running' | 'interrupted' | 'stopped';

export function supportsSystemAudioFollow(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) return false;
  return typeof navigator.mediaDevices?.getDisplayMedia === 'function';
}

export interface LiveFollowAudioOptions {
  /** Capture source: `'mic'` (microphone) or `'system'` (desktop tab/system audio via getDisplayMedia). */
  source?: 'mic' | 'system';
  /** Optional custom MediaStream (useful for testing or external audio interfaces). */
  customStream?: MediaStream;
  onFrame: (pcm22k: Float32Array, startTimeSec: number) => void;
  onStateChange?: (state: AudioStreamState) => void;
  onExternalStop?: () => void;
}

export class LiveFollowAudioStream {
  private stream: MediaStream | null = null;
  private ownsStream = true;
  private ctx: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private active = false;

  private pending = new Float32Array(FOLLOW_HOP_SIZE);
  private pendingOffset = 0;
  private totalOutSamples = 0;
  private resampleFrac = 0;
  private lastSample = 0;
  private readonly opts: LiveFollowAudioOptions;
  private visibilityHandler: (() => void) | null = null;

  constructor(opts: LiveFollowAudioOptions) {
    this.opts = opts;
  }

  async start(): Promise<void> {
    const source = this.opts.source ?? 'mic';
    if (this.opts.customStream) {
      this.stream = this.opts.customStream;
      this.ownsStream = false;
    } else if (source === 'system') {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error('当前浏览器不支持采集标签页或电脑系统声音。');
      }
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        } as MediaTrackConstraints,
      });
      if (displayStream.getAudioTracks().length === 0) {
        for (const tr of displayStream.getTracks()) tr.stop();
        throw new Error('未获取到系统/标签页声音，请在浏览器弹窗中勾选「共享音频」后重试。');
      }
      this.stream = displayStream;
      this.ownsStream = true;
      const handleEnded = () => {
        if (this.active) this.opts.onExternalStop?.();
      };
      for (const tr of displayStream.getTracks()) {
        tr.addEventListener('ended', handleEnded, { once: true });
      }
    } else {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('当前浏览器不支持麦克风采集（需要 HTTPS 或本地安全环境）。');
      }
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      this.ownsStream = true;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx({ latencyHint: 'interactive' });
    if (this.ctx.state !== 'running') {
      await this.ctx.resume();
    }

    await this.ctx.audioWorklet.addModule('/audio/pcm_recorder_worklet.js');
    const audioOnly = new MediaStream(this.stream.getAudioTracks());
    this.sourceNode = this.ctx.createMediaStreamSource(audioOnly);
    this.workletNode = new AudioWorkletNode(this.ctx, 'pianora-pcm-recorder', {
      processorOptions: { blockSize: 256 },
    });

    const srcRate = this.ctx.sampleRate;
    this.active = true;
    this.pendingOffset = 0;
    this.totalOutSamples = 0;
    this.resampleFrac = 0;
    this.lastSample = 0;

    this.workletNode.port.onmessage = (e: MessageEvent<Float32Array>) => {
      if (!this.active) return;
      this.ingest(e.data, srcRate);
    };

    // Never connect mic source to destination (prevents acoustic feedback)
    this.sourceNode.connect(this.workletNode);

    const checkState = () => {
      if (!this.active || !this.ctx) return;
      const st = this.ctx.state as string;
      if (st === 'running') {
        this.opts.onStateChange?.('running');
      } else {
        this.opts.onStateChange?.('interrupted');
      }
    };

    this.ctx.onstatechange = checkState;
    this.visibilityHandler = () => {
      if (!this.active || !this.ctx) return;
      if (!document.hidden && this.ctx.state !== 'running') {
        void this.ctx.resume().then(checkState).catch(checkState);
      } else {
        checkState();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
    this.opts.onStateChange?.('running');
  }

  async resume(): Promise<boolean> {
    if (!this.ctx || !this.active) return false;
    try {
      await this.ctx.resume();
      const ok = this.ctx.state === 'running';
      this.opts.onStateChange?.(ok ? 'running' : 'interrupted');
      return ok;
    } catch {
      this.opts.onStateChange?.('interrupted');
      return false;
    }
  }

  private ingest(block: Float32Array, srcRate: number): void {
    const step = srcRate / FOLLOW_SAMPLE_RATE;
    let pos = this.resampleFrac;
    while (pos < block.length) {
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = idx === 0 ? this.lastSample : block[idx - 1];
      const s1 = block[idx];
      this.pending[this.pendingOffset++] = s0 + (s1 - s0) * frac;
      this.totalOutSamples++;

      if (this.pendingOffset >= FOLLOW_HOP_SIZE) {
        const frameStartSec = (this.totalOutSamples - FOLLOW_HOP_SIZE) / FOLLOW_SAMPLE_RATE;
        const out = this.pending;
        this.pending = new Float32Array(FOLLOW_HOP_SIZE);
        this.pendingOffset = 0;
        this.opts.onFrame(out, frameStartSec);
      }
      pos += step;
    }
    this.resampleFrac = pos - block.length;
    if (block.length > 0) this.lastSample = block[block.length - 1];
  }

  async stop(): Promise<void> {
    this.active = false;
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    try { this.sourceNode?.disconnect(); } catch { /* ignore */ }
    try { this.workletNode?.disconnect(); } catch { /* ignore */ }
    if (this.stream && this.ownsStream) {
      for (const tr of this.stream.getTracks()) tr.stop();
    }
    if (this.ctx) {
      this.ctx.onstatechange = null;
      await this.ctx.close().catch(() => {});
    }
    this.stream = null;
    this.ctx = null;
    this.sourceNode = null;
    this.workletNode = null;
    this.opts.onStateChange?.('stopped');
  }
}
