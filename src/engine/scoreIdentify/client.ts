/**
 * Main-thread controller (`ScoreIdentifySession`) for Opuslin's on-device classical piano
 * audio identification ("听音识曲").
 *
 * Lazily imported ONLY when the user opens "听音识曲" so initial PWA bundle stays < 1 MiB.
 * Reuses `LiveFollowAudioStream` (mic / desktop tab audio) and `LiveMidiInput` (Web MIDI).
 */

import { LiveFollowAudioStream, supportsSystemAudioFollow, type AudioStreamState } from '../scoreFollow/liveAudioStream';
import { LiveMidiInput, supportsWebMidi, type MidiInputStatus } from '../scoreFollow/midiInput';
import ScoreIdentifyWorker from './scoreIdentify.worker?worker';
import type { IdentifyWorkerOutMessage } from './scoreIdentify.worker';
import type { IdentifyInputSource, IdentifySnapshot } from './types';

export { supportsSystemAudioFollow, supportsWebMidi };
export type { AudioStreamState, MidiInputStatus };

export interface ScoreIdentifySessionOptions {
  source: IdentifyInputSource;
  onSnapshot: (snapshot: IdentifySnapshot) => void;
  onAudioState?: (state: AudioStreamState) => void;
  onMidiStatus?: (status: MidiInputStatus) => void;
  onExternalStop?: () => void;
  onError?: (message: string) => void;
}

export class ScoreIdentifySession {
  private worker: Worker | null = null;
  private audio: LiveFollowAudioStream | null = null;
  private midiInput: LiveMidiInput | null = null;
  private disposed = false;

  constructor(private readonly opts: ScoreIdentifySessionOptions) {
    const worker = new ScoreIdentifyWorker();
    this.worker = worker;
    worker.onmessage = (e: MessageEvent<IdentifyWorkerOutMessage>) => {
      if (this.disposed) return;
      if (e.data.type === 'snapshot') {
        this.opts.onSnapshot(e.data.snapshot);
      }
    };
    worker.onerror = (err) => {
      if (this.disposed) return;
      this.opts.onError?.(err.message || '听音识曲引擎异常退出，请重试。');
    };
  }

  async start(): Promise<void> {
    if (this.disposed) return;
    const useAudio = this.opts.source !== 'midi';
    this.worker?.postMessage({ type: 'start', useAudio });

    if (this.opts.source === 'midi') {
      this.midiInput = new LiveMidiInput({
        onNote: (input) => {
          if (!this.disposed) this.worker?.postMessage({ type: 'midi', input });
        },
        onStatus: this.opts.onMidiStatus,
      });
      await this.midiInput.start();
      return;
    }

    this.audio = new LiveFollowAudioStream({
      source: this.opts.source === 'system' ? 'system' : 'mic',
      onFrame: (pcm22k, startTimeSec) => {
        if (!this.disposed) {
          this.worker?.postMessage({ type: 'audio', pcm22k, startTimeSec }, [pcm22k.buffer]);
        }
      },
      onStateChange: this.opts.onAudioState,
      onExternalStop: this.opts.onExternalStop,
    });
    await this.audio.start();
  }

  reset(): void {
    if (!this.disposed) this.worker?.postMessage({ type: 'reset' });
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
      } catch { /* ignore */ }
      this.worker = null;
    }
  }
}
