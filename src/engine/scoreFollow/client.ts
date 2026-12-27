/**
 * Main-thread controller (`ScoreFollowSession`) for Opuslin's real-time audio / MIDI
 * score following and automatic page turning inside Stand (谱架).
 */

import type { Midi } from '@tonejs/midi';
import { LiveInputWorkerBridge } from '../liveInputWorkerBridge';
import ScoreFollowWorker from './scoreFollow.worker?worker';
import { compileScoreForFollow, type ScoreTimeline } from './scoreModel';
import { supportsSystemAudioFollow, type AudioStreamState } from './liveAudioStream';
import { supportsWebMidi, type MidiInputStatus } from './midiInput';
import type { WorkerOutMessage } from './scoreFollow.worker';
import type {
  FollowEstimate,
  FollowInputSource,
  HandPracticeMode,
  PageTurnDecision,
  StandLayoutSnapshot,
  TurnTimingMode,
} from './types';

export { supportsWebMidi, supportsSystemAudioFollow };
export type { AudioStreamState, MidiInputStatus };

export interface ScoreFollowSessionOptions {
  midi: Midi;
  timeline: ScoreTimeline;
  layout: StandLayoutSnapshot;
  source: FollowInputSource;
  handMode: HandPracticeMode;
  turnTiming: TurnTimingMode;
  startMeasure?: number;
  /** Optional custom MediaStream (for external audio routing). */
  customStream?: MediaStream;
  onUpdate: (estimate: FollowEstimate, decision: PageTurnDecision) => void;
  onBackendChange?: (backend: 'dsp' | 'neural') => void;
  onAudioState?: (state: AudioStreamState) => void;
  onMidiStatus?: (status: MidiInputStatus) => void;
  onExternalStop?: () => void;
  onError?: (message: string) => void;
}

export class ScoreFollowSession {
  private readonly bridge: LiveInputWorkerBridge;
  readonly hasTwoHands: boolean;

  constructor(private readonly opts: ScoreFollowSessionOptions) {
    const compiled = compileScoreForFollow(opts.midi, opts.timeline);
    this.hasTwoHands = compiled.hasTwoHands;

    const worker = new ScoreFollowWorker();
    this.bridge = new LiveInputWorkerBridge(worker, {
      source: opts.source,
      customStream: opts.customStream,
      onAudioState: opts.onAudioState,
      onMidiStatus: opts.onMidiStatus,
      onExternalStop: opts.onExternalStop,
    });

    worker.onmessage = (e: MessageEvent<WorkerOutMessage>) => {
      if (this.bridge.isDisposed) return;
      const msg = e.data;
      if (msg.type === 'update') this.opts.onUpdate(msg.estimate, msg.decision);
      else if (msg.type === 'backend') this.opts.onBackendChange?.(msg.backend);
    };
    worker.onerror = (err) => {
      if (!this.bridge.isDisposed)
        this.opts.onError?.(err.message || '听音跟谱引擎异常退出，请重试。');
    };
    this.bridge.postMessage({
      type: 'init',
      score: compiled,
      layout: opts.layout,
      handMode: opts.handMode,
      turnTiming: opts.turnTiming,
      startMeasure: opts.startMeasure,
      useNeural: opts.source !== 'midi',
    });
  }

  async start(): Promise<void> {
    await this.bridge.start();
  }
  async resumeAudio(): Promise<boolean> {
    return this.bridge.resumeAudio();
  }
  updateLayout(layout: StandLayoutSnapshot): void {
    this.bridge.postMessage({ type: 'layout', layout });
  }
  updateConfig(cfg: { handMode?: HandPracticeMode; turnTiming?: TurnTimingMode }): void {
    this.bridge.postMessage({ type: 'config', ...cfg });
  }
  reanchor(measureNumber: number, opts?: { pass?: number; manual?: boolean }): void {
    this.bridge.postMessage({
      type: 'reanchor',
      measureNumber,
      pass: opts?.pass,
      manual: opts?.manual,
    });
  }
  async stop(): Promise<void> {
    await this.bridge.stop();
  }
}
