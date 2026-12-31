/**
 * Dedicated Web Worker for Opuslin Real-Time Piano Score Following & Auto Page-Turn.
 *
 * Hybrid perception architecture:
 *   - Starts immediately on the zero-download `DspAcousticFrontend` (0 ms cold-start wait).
 *   - Lazily loads & caches the 1.36 MB flat `OSF2` causal `OpuslinStreamCRNN v2`
 *     (`score_follow_stream.bin`) in parallel and seamlessly hot-swaps to synchronous
 *     zero-ORT WASM 128-bit SIMD neural perception (~0.20 ms/frame, ZERO Promise overhead!)
 *     with automatic real-time budget & offline fallback to DSP.
 *   - Runs clean unified HSMM alignment and page-turn evaluation completely off the main thread.
 */

import { releaseUrl, scoreFollowRelease } from '../assetRelease';
import { DspAcousticFrontend } from './dspFrontend';
import { NeuralAcousticFrontend } from './neuralFrontend';
import { createWebNeuralStepRunner } from './neuralRunnerWeb';
import { ScoreAlignmentEngine } from './alignmentEngine';
import { PageTurnController } from './pageTurnController';
import type {
  CompiledScore,
  FollowEstimate,
  HandPracticeMode,
  MidiNoteInput,
  PageTurnDecision,
  StandLayoutSnapshot,
  TurnTimingMode,
} from './types';

type WorkerInMessage =
  | {
      type: 'init';
      score: CompiledScore;
      layout: StandLayoutSnapshot;
      handMode: HandPracticeMode;
      turnTiming: TurnTimingMode;
      startMeasure?: number;
      useNeural?: boolean;
    }
  | { type: 'audio'; pcm22k: Float32Array; startTimeSec: number }
  | { type: 'midi'; input: MidiNoteInput }
  | { type: 'layout'; layout: StandLayoutSnapshot }
  | { type: 'config'; handMode?: HandPracticeMode; turnTiming?: TurnTimingMode }
  | { type: 'reanchor'; measureNumber: number; pass?: number; manual?: boolean }
  | { type: 'stop' };

export type WorkerOutMessage =
  | { type: 'ready' }
  | { type: 'backend'; backend: 'dsp' | 'neural' }
  | { type: 'update'; estimate: FollowEstimate; decision: PageTurnDecision };

let sessionGen = 0;
let score: CompiledScore | null = null;
let dspFrontend: DspAcousticFrontend | null = null;
let neuralFrontend: NeuralAcousticFrontend | null = null;
let engine: ScoreAlignmentEngine | null = null;
let turner: PageTurnController | null = null;
let layout: StandLayoutSnapshot | null = null;
let lastPostMs = 0;
let lastSentEvent = -1;
let lastSentBar = -1;
let lastTimeSec = 0;

let neuralFrames = 0;
let neuralMsEma = 0;
let neuralDisabled = false;
const audioQueue: { pcm22k: Float32Array; startTimeSec: number }[] = [];
let draining = false;

function post(msg: WorkerOutMessage) {
  (self as unknown as { postMessage(m: WorkerOutMessage): void }).postMessage(msg);
}

function handleEstimate(est: FollowEstimate) {
  if (!score || !turner || !layout) return;
  lastTimeSec = est.timeSec;
  const decision = turner.evaluate(score, est, layout);

  const nowMs = performance.now();
  const changed =
    decision.action !== 'none' ||
    est.eventIndex !== lastSentEvent ||
    est.measureNumber !== lastSentBar ||
    est.relocalized;

  // Emit immediately on any event/bar/page-turn change, or at ~20 Hz for smooth level/confidence telemetry
  if (changed || nowMs - lastPostMs >= 50) {
    lastPostMs = nowMs;
    lastSentEvent = est.eventIndex;
    lastSentBar = est.measureNumber;
    post({ type: 'update', estimate: est, decision });
  }
}

function fallbackToDsp(reason: string, err?: unknown) {
  if (err !== undefined) {
    console.warn(`[opuslin-follow] ${reason}, falling back to DSP:`, err);
  } else {
    console.warn(`[opuslin-follow] ${reason}, falling back to DSP`);
  }
  neuralFrontend?.dispose();
  neuralFrontend = null;
  neuralDisabled = true;
  post({ type: 'backend', backend: 'dsp' });
  while (audioQueue.length > 0 && dspFrontend && engine) {
    const rem = audioQueue.shift()!;
    const obsList = dspFrontend.processSamples(rem.pcm22k, rem.startTimeSec);
    for (let i = 0; i < obsList.length; i++) {
      handleEstimate(engine.stepAudio(obsList[i]));
    }
  }
}

function processNeuralChunkSync(pcm22k: Float32Array, startTimeSec: number): void {
  if (!neuralFrontend || !engine) return;
  try {
    const t0 = performance.now();
    const obsList = neuralFrontend.processSamples(pcm22k, startTimeSec);
    if (obsList.length > 0) {
      const dtMs = (performance.now() - t0) / obsList.length;
      neuralFrames += obsList.length;
      neuralMsEma = neuralFrames <= obsList.length ? dtMs : neuralMsEma * 0.9 + dtMs * 0.1;
      for (let i = 0; i < obsList.length; i++) {
        handleEstimate(engine.stepAudio(obsList[i]));
      }
      if (neuralFrames >= 24 && neuralMsEma > 21.0) {
        fallbackToDsp(`Neural inference exceeded real-time budget (${neuralMsEma.toFixed(1)} ms/frame)`);
      }
    }
  } catch (err) {
    fallbackToDsp('Neural inference error', err);
  }
}

async function drainAudioQueue(gen: number): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    while (gen === sessionGen && neuralFrontend && engine && audioQueue.length > 0) {
      const chunk = audioQueue.shift()!;
      const t0 = performance.now();
      const obsList = await neuralFrontend.processSamplesAsync(chunk.pcm22k, chunk.startTimeSec);
      if (gen !== sessionGen || !engine) break;
      if (obsList.length > 0) {
        const dtMs = (performance.now() - t0) / obsList.length;
        neuralFrames += obsList.length;
        neuralMsEma = neuralFrames <= obsList.length ? dtMs : neuralMsEma * 0.9 + dtMs * 0.1;
        for (let i = 0; i < obsList.length; i++) {
          handleEstimate(engine.stepAudio(obsList[i]));
        }
        // Guard against slow legacy devices falling behind the 23.22 ms real-time frame hop
        if (neuralFrames >= 24 && neuralMsEma > 21.0) {
          fallbackToDsp(`Neural inference exceeded real-time budget (${neuralMsEma.toFixed(1)} ms/frame)`);
          break;
        }
      }
    }
  } catch (err) {
    if (gen === sessionGen) {
      fallbackToDsp('Neural inference error', err);
    }
  } finally {
    draining = false;
  }
}

self.onmessage = (e: MessageEvent<WorkerInMessage>) => {
  const msg = e.data;
  if (msg.type === 'init') {
    sessionGen++;
    const gen = sessionGen;
    neuralFrontend?.dispose();
    neuralFrontend = null;
    audioQueue.length = 0;
    draining = false;
    neuralFrames = 0;
    neuralMsEma = 0;
    neuralDisabled = false;

    score = msg.score;
    layout = msg.layout;
    dspFrontend = new DspAcousticFrontend();
    engine = new ScoreAlignmentEngine(score, msg.handMode);
    engine.setLayout(layout);
    turner = new PageTurnController(msg.turnTiming);
    lastPostMs = 0;
    lastSentEvent = -1;
    lastSentBar = -1;
    lastTimeSec = 0;
    if (msg.startMeasure && msg.startMeasure > 1) {
      engine.reanchorToMeasure(msg.startMeasure);
    }
    post({ type: 'ready' });
    post({ type: 'backend', backend: 'dsp' });

    if (msg.useNeural !== false) {
      const modelUrl = releaseUrl(scoreFollowRelease.model);
      void createWebNeuralStepRunner(modelUrl)
        .then((runner) => {
          if (gen !== sessionGen || !engine || neuralDisabled) {
            runner.dispose?.();
            return;
          }
          neuralFrontend = new NeuralAcousticFrontend(runner);
          post({ type: 'backend', backend: 'neural' });
        })
        .catch((err) => {
          if (gen !== sessionGen) return;
          neuralDisabled = true;
          console.warn('[opuslin-follow] Neural model unavailable, continuing with DSP fallback:', err);
        });
    }
    return;
  }

  if (msg.type === 'stop') {
    sessionGen++;
    audioQueue.length = 0;
    draining = false;
    neuralFrontend?.dispose();
    neuralFrontend = null;
    dspFrontend?.reset();
    dspFrontend = null;
    engine = null;
    turner = null;
    score = null;
    layout = null;
    return;
  }

  if (msg.type === 'layout') {
    layout = msg.layout;
    engine?.setLayout(layout);
    return;
  }

  if (msg.type === 'config') {
    if (msg.handMode !== undefined) {
      engine?.setHandMode(msg.handMode);
    }
    if (msg.turnTiming !== undefined && turner) {
      turner = new PageTurnController(msg.turnTiming);
    }
    return;
  }

  if (msg.type === 'reanchor') {
    audioQueue.length = 0;
    engine?.reanchorToMeasure(msg.measureNumber, msg.pass);
    if (msg.manual) {
      turner?.notifyManualAction(lastTimeSec);
    }
    return;
  }

  if (msg.type === 'audio') {
    if (!engine) return;
    if (neuralFrontend) {
      if (neuralFrontend.isSync) {
        // Synchronous zero-Promise WASM SIMD fast path
        processNeuralChunkSync(msg.pcm22k, msg.startTimeSec);
        return;
      }
      audioQueue.push({ pcm22k: msg.pcm22k, startTimeSec: msg.startTimeSec });
      if (audioQueue.length > 24) {
        audioQueue.splice(0, audioQueue.length - 4);
      }
      if (!draining) {
        void drainAudioQueue(sessionGen);
      }
      return;
    }
    if (!dspFrontend) return;
    const obsList = dspFrontend.processSamples(msg.pcm22k, msg.startTimeSec);
    for (let i = 0; i < obsList.length; i++) {
      handleEstimate(engine.stepAudio(obsList[i]));
    }
    return;
  }

  if (msg.type === 'midi') {
    if (!engine) return;
    const est = engine.stepMidi(msg.input);
    if (est) handleEstimate(est);
  }
};
