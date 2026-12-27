/**
 * Main-thread controller (`ScoreIdentifySession`) for Opuslin's on-device classical piano
 * audio identification ("听音识曲").
 */

import { LiveInputWorkerBridge } from '../liveInputWorkerBridge';
import { supportsSystemAudioFollow, type AudioStreamState } from '../scoreFollow/liveAudioStream';
import { supportsWebMidi, type MidiInputStatus } from '../scoreFollow/midiInput';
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
  private readonly bridge: LiveInputWorkerBridge;

  constructor(private readonly opts: ScoreIdentifySessionOptions) {
    const worker = new ScoreIdentifyWorker();
    this.bridge = new LiveInputWorkerBridge(worker, {
      source: opts.source,
      onAudioState: opts.onAudioState,
      onMidiStatus: opts.onMidiStatus,
      onExternalStop: opts.onExternalStop,
    });
    worker.onmessage = (e: MessageEvent<IdentifyWorkerOutMessage>) => {
      if (!this.bridge.isDisposed && e.data.type === 'snapshot')
        this.opts.onSnapshot(e.data.snapshot);
    };
    worker.onerror = (err) => {
      if (!this.bridge.isDisposed)
        this.opts.onError?.(err.message || '听音识曲引擎异常退出，请重试。');
    };
  }

  async start(): Promise<void> {
    if (this.bridge.isDisposed) return;
    this.bridge.postMessage({ type: 'start', useAudio: this.opts.source !== 'midi' });
    await this.bridge.start();
  }

  reset(): void {
    this.bridge.postMessage({ type: 'reset' });
  }
  async stop(): Promise<void> {
    await this.bridge.stop();
  }
}
