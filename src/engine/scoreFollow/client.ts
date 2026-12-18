/**
 * Main-thread controller (`ScoreFollowSession`) for Opuslin's real-time audio / MIDI
 * score following and automatic page turning inside Stand (谱架).
 *
 * Dynamically imported ONLY when the user activates auto page-turning in Stand so
 * initial Stand load has zero extra bundle or network overhead.
 */

import type { Midi } from '@tonejs/midi';
import ScoreFollowWorker from './scoreFollow.worker?worker';
import { compileScoreForFollow, type ScoreTimeline } from './scoreModel';
import { LiveFollowAudioStream, supportsSystemAudioFollow, type AudioStreamState } from './liveAudioStream';
import { LiveMidiInput, supportsWebMidi, type MidiInputStatus } from './midiInput';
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
  private worker: Worker | null = null;
  private audio: LiveFollowAudioStream | null = null;
  private midiInput: LiveMidiInput | null = null;
  private disposed = false;
  readonly hasTwoHands: boolean;

  constructor(private readonly opts: ScoreFollowSessionOptions) {
    const compiled = compileScoreForFollow(opts.midi, opts.timeline);
    this.hasTwoHands = compiled.hasTwoHands;
    this.initWorker(compiled);
  }

  private initWorker(compiled: ReturnType<typeof compileScoreForFollow>): void {
    const worker = new ScoreFollowWorker();
    this.worker = worker;
    worker.onmessage = (e: MessageEvent<WorkerOutMessage>) => {
      if (this.disposed) return;
      const msg = e.data;
      if (msg.type === 'update') {
        this.opts.onUpdate(msg.estimate, msg.decision);
      } else if (msg.type === 'backend') {
        this.opts.onBackendChange?.(msg.backend);
      }
    };
    worker.onerror = (err) => {
      if (this.disposed) return;
      this.opts.onError?.(err.message || '听音跟谱引擎异常退出，请重试。');
    };
    worker.postMessage({
      type: 'init',
      score: compiled,
      layout: this.opts.layout,
      handMode: this.opts.handMode,
      turnTiming: this.opts.turnTiming,
      startMeasure: this.opts.startMeasure,
      useNeural: this.opts.source !== 'midi',
    });
  }

  async start(): Promise<void> {
    if (this.disposed) return;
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
      customStream: this.opts.customStream,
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

  async resumeAudio(): Promise<boolean> {
    return (await this.audio?.resume()) ?? false;
  }

  updateLayout(layout: StandLayoutSnapshot): void {
    if (!this.disposed) this.worker?.postMessage({ type: 'layout', layout });
  }

  updateConfig(cfg: { handMode?: HandPracticeMode; turnTiming?: TurnTimingMode }): void {
    if (!this.disposed) this.worker?.postMessage({ type: 'config', ...cfg });
  }

  reanchor(measureNumber: number, opts?: { pass?: number; manual?: boolean }): void {
    if (!this.disposed) {
      this.worker?.postMessage({
        type: 'reanchor',
        measureNumber,
        pass: opts?.pass,
        manual: opts?.manual,
      });
    }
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
