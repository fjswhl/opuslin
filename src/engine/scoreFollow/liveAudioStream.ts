/**
 * Low-latency streaming microphone capture for real-time piano score following.
 * Resamples online to 22,050 Hz and emits 512-sample frames with iOS interruption recovery.
 */

import {
  LinearResampler,
  LiveAudioCapture,
  supportsSystemAudio,
  type AudioStreamState,
} from '../liveAudioCapture';
import { FOLLOW_HOP_SIZE, FOLLOW_SAMPLE_RATE } from './dspFrontend';

export type { AudioStreamState };
export const supportsSystemAudioFollow = supportsSystemAudio;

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
  private readonly capture: LiveAudioCapture;
  private readonly resampler = new LinearResampler(FOLLOW_SAMPLE_RATE);
  private pending = new Float32Array(FOLLOW_HOP_SIZE);
  private pendingOffset = 0;
  private totalOutSamples = 0;

  constructor(private readonly opts: LiveFollowAudioOptions) {
    this.capture = new LiveAudioCapture({
      source: opts.source,
      customStream: opts.customStream,
      latencyHint: 'interactive',
      workletBlockSize: 256,
      resumeOnNonRunning: true,
      trackInterruptionState: true,
      errors: {
        systemUnsupported: '当前浏览器不支持采集标签页或电脑系统声音。',
        systemNoAudio: '未获取到系统/标签页声音，请在浏览器弹窗中勾选「共享音频」后重试。',
        micUnsupported: '当前浏览器不支持麦克风采集（需要 HTTPS 或本地安全环境）。',
      },
      onBlock: (block, srcRate) => this.ingest(block, srcRate),
      onStateChange: opts.onStateChange,
      onExternalStop: opts.onExternalStop,
    });
  }

  async start(): Promise<void> {
    this.pendingOffset = 0;
    this.totalOutSamples = 0;
    this.resampler.reset();
    await this.capture.start();
  }

  async resume(): Promise<boolean> {
    return this.capture.resume();
  }

  private ingest(block: Float32Array, srcRate: number): void {
    this.resampler.process(block, srcRate, (sample) => {
      this.pending[this.pendingOffset++] = sample;
      this.totalOutSamples++;
      if (this.pendingOffset >= FOLLOW_HOP_SIZE) {
        const frameStartSec = (this.totalOutSamples - FOLLOW_HOP_SIZE) / FOLLOW_SAMPLE_RATE;
        const out = this.pending;
        this.pending = new Float32Array(FOLLOW_HOP_SIZE);
        this.pendingOffset = 0;
        this.opts.onFrame(out, frameStartSec);
      }
    });
  }

  async stop(): Promise<void> {
    await this.capture.stop();
  }
}
