import { unpackAsset } from '../assetPacks';
import graphs from './graphs.json';
import {
  finalizeOpuslinV7Pedals,
  runOpuslinV7SingleWindow,
  type OpuslinV7RawResult,
  type OpuslinV7WindowJob,
} from './opuslinPerformerV7';
import { applyWrittenPedals } from './pedaling';
import { generator, loadGraphs, ModelPackError, watchGpuDevice, type Run } from './runtime';
import { predict } from './predict';
import { MAGIC_ORV7, RubatoWebGpuEngineV7 } from './rubatoWebGpuV7';
import { MAGIC_ORV6, RubatoWebGpuEngineV6 } from './rubatoWebGpuV6';
import { RubatoWebGpuEngineV4 } from './rubatoWebGpuV4';
import type { Backend, LocalModel, Progress, Update, WorkerMessage } from './types';

type ActiveRubatoGpu = RubatoWebGpuEngineV7 | RubatoWebGpuEngineV6 | RubatoWebGpuEngineV4;

// Keep loaded sessions warm inside the worker so consecutive pieces and style
// switches skip WASM initialization, cache decompression and ONNX compilation.
let loadedKey = '';
let loadedRun: Promise<Run> | null = null;
let loadedRubatoGpu: Promise<ActiveRubatoGpu> | null = null;
let gpuWatched = false;

function getGraphs(model: LocalModel, backend: Backend, progress: Progress): Promise<Run> {
  const key = model + ':' + backend;
  if (loadedKey === key && loadedRun) return loadedRun;
  loadedKey = key;
  const pending = loadGraphs(model, backend, progress).catch((error) => {
    if (loadedRun === pending) {
      loadedKey = '';
      loadedRun = null;
    }
    throw error;
  });
  loadedRun = pending;
  return pending;
}

function getRubatoWebGpu(progress: Progress): Promise<ActiveRubatoGpu> {
  if (loadedRubatoGpu) return loadedRubatoGpu;
  const pack = graphs.rubato_wg;
  const pending = (async () => {
    const bytes = await unpackAsset(
      { path: '/performance-packs/rubato_wg', pack },
      (done) => progress(done, pack.size, true),
    ).catch((error) => {
      throw new ModelPackError(error instanceof Error ? error.message : String(error));
    });
    const magic = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true);
    const onLost = () => {
      if (loadedRubatoGpu === pending) loadedRubatoGpu = null;
      send({ status: 'backend-error', message: 'WebGPU device lost' });
    };
    return magic === MAGIC_ORV7
      ? RubatoWebGpuEngineV7.create(bytes, onLost)
      : magic === MAGIC_ORV6
        ? RubatoWebGpuEngineV6.create(bytes, onLost)
        : RubatoWebGpuEngineV4.create(bytes, onLost);
  })().catch((error) => {
    if (loadedRubatoGpu === pending) loadedRubatoGpu = null;
    throw error;
  });
  loadedRubatoGpu = pending;
  return pending;
}

const send = (data: Update) => self.postMessage(data);

function attachRubatoWindowHelper(port: MessagePort) {
  let pieceSetup: Omit<OpuslinV7WindowJob, 'start' | 'end' | 'x0Slice'> | null = null;
  let helperRun: Promise<Run> | null = null;
  const getHelperRun = () =>
    (helperRun ??= loadGraphs('rubato', 'WASM', () => {}, undefined, ['rubato-encoder', 'rubato-flow']));

  port.onmessage = async ({ data: msg }: MessageEvent) => {
    try {
      if (msg.type === 'setup') {
        pieceSetup = {
          score: msg.score,
          zStyleArr: msg.zStyleArr,
          effCfg: msg.effCfg,
          steps: msg.steps,
          activeBarCtx: msg.activeBarCtx,
          activeMacroPlan: msg.activeMacroPlan,
          uncondBarCtx: msg.uncondBarCtx,
          uncondMacroPlan: msg.uncondMacroPlan,
          features: msg.features,
          noteBarIdx: msg.noteBarIdx,
          barFirstOcc: msg.barFirstOcc,
          phraseId: msg.phraseId,
          gid: msg.gid,
          nBars: msg.nBars,
        };
        await getHelperRun();
        if (msg.initialWin) {
          const run = await getHelperRun();
          const iw = msg.initialWin;
          const pred12 = await runOpuslinV7SingleWindow(
            { ...pieceSetup, start: iw.start, end: iw.end, x0Slice: iw.x0Slice },
            run,
            () => port.postMessage({ type: 'step' }),
          );
          port.postMessage({ type: 'win-done', wIdx: iw.wIdx, pred12 }, [pred12.buffer]);
        } else {
          port.postMessage({ type: 'ready' });
        }
      } else if (msg.type === 'win' && pieceSetup) {
        const run = await getHelperRun();
        const pred12 = await runOpuslinV7SingleWindow(
          { ...pieceSetup, start: msg.start, end: msg.end, x0Slice: msg.x0Slice },
          run,
          () => port.postMessage({ type: 'step' }),
        );
        port.postMessage({ type: 'win-done', wIdx: msg.wIdx, pred12 }, [pred12.buffer]);
      } else if (msg.type === 'done') {
        port.close();
      }
    } catch (error) {
      port.postMessage({ type: 'win-error', message: String(error instanceof Error ? error.message : error) });
    }
  };
  port.start();
}

const cancelledIds = new Set<number>();

self.onmessage = async ({ data }: MessageEvent<WorkerMessage>) => {
  if ('helperPort' in data) {
    attachRubatoWindowHelper(data.helperPort);
    return;
  }
  if ('cancelId' in data) {
    cancelledIds.add(data.cancelId);
    return;
  }
  const id = data.id;
  if ('prewarmModel' in data) {
    try {
      if (data.prewarmModel === 'rubato' && data.backend === 'WebGPU') {
        await getRubatoWebGpu(() => {});
      } else {
        await getGraphs(data.prewarmModel, data.backend, () => {});
      }
      send({ id, status: 'ready' });
    } catch {
      send({ id, status: 'error', message: 'Prewarm failed' });
    }
    return;
  }

  const isCancelled = () => id !== undefined && cancelledIds.has(id);
  try {
    if (isCancelled()) {
      send({ id, status: 'cancelled' });
      return;
    }
    const progress: Progress = (done, total, loading) => {
      if (!isCancelled()) send({ id, status: 'progress', done, total, loading });
    };
    const onPartial = data.stream
      ? (partial: OpuslinV7RawResult, doneWindows: number, totalWindows: number, readyNotes: number) => {
          if (isCancelled()) return;
          if (partial.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite))) return;
          finalizeOpuslinV7Pedals(data.score, partial, applyWrittenPedals);
          send({ id, status: 'partial', output: partial, doneWindows, totalWindows, readyNotes });
        }
      : undefined;
    if (data.model === 'rubato' && data.backend === 'WebGPU') {
      const engine = await getRubatoWebGpu(progress);
      if (isCancelled()) {
        send({ id, status: 'cancelled' });
        return;
      }
      const rng = generator(data.seed);
      const output =
        engine instanceof RubatoWebGpuEngineV7 || engine instanceof RubatoWebGpuEngineV6
          ? await engine.predict(data.score, rng.normal, progress, {
              styleId: data.styleId,
              cfgScale: data.cfgScale,
              background: data.background,
              shouldAbort: isCancelled,
              onPartial,
            })
          : await engine.predict(data.score, rng.normal, progress, {
              styleId: data.styleId,
              cfgScale: data.cfgScale,
            });
      if (isCancelled()) {
        send({ id, status: 'cancelled' });
        return;
      }
      if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite))) {
        throw new Error('Non-finite WebGPU model prediction');
      }
      finalizeOpuslinV7Pedals(data.score, output as OpuslinV7RawResult, applyWrittenPedals);
      send({ id, status: 'result', output });
      return;
    }

    const run = await getGraphs(data.model, data.backend, progress);
    if (data.backend === 'WebGPU' && !gpuWatched) {
      gpuWatched = true;
      await watchGpuDevice(() => send({ id, status: 'backend-error', message: 'WebGPU device lost' }));
    }
    const output = await predict(
      data,
      run,
      progress,
      data.stream
        ? (partial, doneWindows, totalWindows, readyNotes) => {
            if (!isCancelled()) send({ id, status: 'partial', output: partial, doneWindows, totalWindows, readyNotes });
          }
        : undefined,
      data.helperPorts,
    );
    if (isCancelled()) {
      send({ id, status: 'cancelled' });
      return;
    }
    send({ id, status: 'result', output });
  } catch (error) {
    if (isCancelled() || (error instanceof DOMException && error.name === 'AbortError')) {
      send({ id, status: 'cancelled' });
      return;
    }
    const status = data.backend === 'WebGPU' && !(error instanceof ModelPackError) ? 'backend-error' : 'error';
    send({ id, status, message: String(error instanceof Error ? error.message : error) });
  } finally {
    if (id !== undefined) cancelledIds.delete(id);
  }
};
