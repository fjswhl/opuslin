/**
 * Shared browser live audio capture and online linear resampling for score following,
 * piece identification, and live transcription.
 */

export type LiveAudioSource = 'mic' | 'system';
export type AudioStreamState = 'running' | 'interrupted' | 'stopped';

export interface LiveAudioErrorMessages {
  systemUnsupported: string;
  systemNoAudio: string;
  micUnsupported: string;
}

export interface LiveAudioCaptureOptions {
  source?: LiveAudioSource;
  customStream?: MediaStream;
  latencyHint?: AudioContextLatencyCategory | number;
  workletBlockSize?: number;
  resumeOnNonRunning?: boolean;
  trackInterruptionState?: boolean;
  errors: LiveAudioErrorMessages;
  onBlock: (block: Float32Array, srcRate: number) => void;
  onStateChange?: (state: AudioStreamState) => void;
  onExternalStop?: () => void;
}

const RAW_AUDIO_CONSTRAINTS = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};

/** Desktop Chrome/Edge support tab/system audio capture via getDisplayMedia; mobile browsers do not. */
export function supportsSystemAudio(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) return false;
  return typeof navigator.mediaDevices?.getDisplayMedia === 'function';
}

/** Stateful online linear resampler preserving continuity across consecutive PCM blocks. */
export class LinearResampler {
  private frac = 0;
  private lastSample = 0;

  constructor(private readonly targetSampleRate: number) {}

  reset(): void {
    this.frac = 0;
    this.lastSample = 0;
  }

  process(block: Float32Array, srcRate: number, onSample: (sample: number) => void): void {
    const step = srcRate / this.targetSampleRate;
    let pos = this.frac;
    while (pos < block.length) {
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = idx === 0 ? this.lastSample : block[idx - 1];
      onSample(s0 + (block[idx] - s0) * frac);
      pos += step;
    }
    this.frac = pos - block.length;
    if (block.length > 0) this.lastSample = block[block.length - 1];
  }
}

export class LiveAudioCapture {
  private stream: MediaStream | null = null;
  private ownsStream = true;
  private ctx: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private active = false;
  private visibilityHandler: (() => void) | null = null;

  constructor(private readonly opts: LiveAudioCaptureOptions) {}

  get audioContext(): AudioContext | null {
    return this.ctx;
  }
  get isActive(): boolean {
    return this.active;
  }

  async start(): Promise<void> {
    const source = this.opts.source ?? 'mic';
    if (this.opts.customStream) {
      this.stream = this.opts.customStream;
      this.ownsStream = false;
    } else if (source === 'system') {
      if (!navigator.mediaDevices?.getDisplayMedia)
        throw new Error(this.opts.errors.systemUnsupported);
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: RAW_AUDIO_CONSTRAINTS as MediaTrackConstraints,
      });
      if (displayStream.getAudioTracks().length === 0) {
        for (const tr of displayStream.getTracks()) tr.stop();
        throw new Error(this.opts.errors.systemNoAudio);
      }
      this.stream = displayStream;
      this.ownsStream = true;
      const handleEnded = () => {
        if (this.active) this.opts.onExternalStop?.();
      };
      for (const tr of displayStream.getTracks())
        tr.addEventListener('ended', handleEnded, { once: true });
    } else {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(this.opts.errors.micUnsupported);
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, ...RAW_AUDIO_CONSTRAINTS },
      });
      this.ownsStream = true;
    }

    this.ctx =
      this.opts.latencyHint !== undefined
        ? new AudioContext({ latencyHint: this.opts.latencyHint })
        : new AudioContext();
    const needsResume = this.opts.resumeOnNonRunning
      ? this.ctx.state !== 'running'
      : this.ctx.state === 'suspended';
    if (needsResume) await this.ctx.resume();

    await this.ctx.audioWorklet.addModule('/audio/pcm_recorder_worklet.js');
    this.sourceNode = this.ctx.createMediaStreamSource(
      new MediaStream(this.stream.getAudioTracks()),
    );
    this.workletNode =
      this.opts.workletBlockSize !== undefined
        ? new AudioWorkletNode(this.ctx, 'pianora-pcm-recorder', {
            processorOptions: { blockSize: this.opts.workletBlockSize },
          })
        : new AudioWorkletNode(this.ctx, 'pianora-pcm-recorder');

    const srcRate = this.ctx.sampleRate;
    this.active = true;
    this.workletNode.port.onmessage = (e: MessageEvent<Float32Array>) => {
      if (this.active) this.opts.onBlock(e.data, srcRate);
    };
    // Never connect capture source to destination (prevents acoustic feedback)
    this.sourceNode.connect(this.workletNode);

    if (this.opts.trackInterruptionState) {
      const checkState = () => {
        if (!this.active || !this.ctx) return;
        this.opts.onStateChange?.(
          (this.ctx.state as string) === 'running' ? 'running' : 'interrupted',
        );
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

  async stop(): Promise<void> {
    this.active = false;
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    try {
      this.sourceNode?.disconnect();
    } catch {
      /* ignore */
    }
    try {
      this.workletNode?.disconnect();
    } catch {
      /* ignore */
    }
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
    if (this.opts.trackInterruptionState) this.opts.onStateChange?.('stopped');
  }
}
