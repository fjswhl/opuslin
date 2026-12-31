/**
 * Shared real-time MIDI / audio worker input bridge for ScoreFollowSession and ScoreIdentifySession.
 */

import { LiveFollowAudioStream, type AudioStreamState } from './scoreFollow/liveAudioStream';
import { LiveMidiInput, type MidiInputStatus } from './scoreFollow/midiInput';

export type LiveInputSource = 'mic' | 'system' | 'midi';

export interface LiveInputWorkerBridgeOptions {
  source: LiveInputSource;
  customStream?: MediaStream;
  onAudioState?: (state: AudioStreamState) => void;
  onMidiStatus?: (status: MidiInputStatus) => void;
  onExternalStop?: () => void;
}

export class LiveInputWorkerBridge {
  private worker: Worker | null;
  private audio: LiveFollowAudioStream | null = null;
  private midiInput: LiveMidiInput | null = null;
  private disposed = false;

  constructor(
    worker: Worker,
    private readonly opts: LiveInputWorkerBridgeOptions,
  ) {
    this.worker = worker;
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  postMessage(message: unknown, transfer?: Transferable[]): void {
    if (this.disposed || !this.worker) return;
    if (transfer) this.worker.postMessage(message, transfer);
    else this.worker.postMessage(message);
  }

  async start(): Promise<void> {
    if (this.disposed) return;
    if (this.opts.source === 'midi') {
      this.midiInput = new LiveMidiInput({
        onNote: (input) => this.postMessage({ type: 'midi', input }),
        onStatus: this.opts.onMidiStatus,
      });
      await this.midiInput.start();
      return;
    }

    this.audio = new LiveFollowAudioStream({
      source: this.opts.source === 'system' ? 'system' : 'mic',
      customStream: this.opts.customStream,
      onFrame: (pcm22k, startTimeSec) => {
        this.postMessage({ type: 'audio', pcm22k, startTimeSec }, [pcm22k.buffer]);
      },
      onStateChange: this.opts.onAudioState,
      onExternalStop: this.opts.onExternalStop,
    });
    await this.audio.start();
  }

  async resumeAudio(): Promise<boolean> {
    return (await this.audio?.resume()) ?? false;
  }

  async stop(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    await this.audio?.stop();
    this.audio = null;
    this.midiInput?.stop();
    this.midiInput = null;
    if (this.worker) {
      try {
        this.worker.postMessage({ type: 'stop' });
        this.worker.terminate();
      } catch {
        /* ignore */
      }
      this.worker = null;
    }
  }
}
