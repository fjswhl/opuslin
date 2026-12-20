import { unpackAsset } from '../assetPacks';
import graphs from './graphs.json';
import { applyWrittenPedals } from './pedaling';
import { generator, loadGraphs, ModelPackError, watchGpuDevice, type Run } from './runtime';
import { predict } from './predict';
import { RubatoWebGpuEngineV4 } from './rubatoWebGpuV4';
import type { Backend, LocalModel, Progress, Update, WorkerMessage } from './types';

// Keep loaded sessions warm inside the worker so consecutive pieces and style
// switches skip WASM initialization, cache decompression and ONNX compilation.
let loadedKey = '';
let loadedRun: Promise<Run> | null = null;
let loadedRubatoGpu: Promise<RubatoWebGpuEngineV4> | null = null;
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

function getRubatoWebGpu(progress: Progress): Promise<RubatoWebGpuEngineV4> {
  if (loadedRubatoGpu) return loadedRubatoGpu;
  const pack = graphs.rubato_wg;
  const pending = (async () => {
    const bytes = await unpackAsset(
      { path: '/performance-packs/rubato_wg', pack },
      (done) => progress(done, pack.size, true),
    ).catch((error) => {
      throw new ModelPackError(error instanceof Error ? error.message : String(error));
    });
    return RubatoWebGpuEngineV4.create(bytes, () => {
      if (loadedRubatoGpu === pending) loadedRubatoGpu = null;
      send({ status: 'backend-error', message: 'WebGPU device lost' });
    });
  })().catch((error) => {
    if (loadedRubatoGpu === pending) loadedRubatoGpu = null;
    throw error;
  });
  loadedRubatoGpu = pending;
  return pending;
}

const send = (data: Update) => self.postMessage(data);

self.onmessage = async ({ data }: MessageEvent<WorkerMessage>) => {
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

  try {
    const progress: Progress = (done, total, loading) => send({ id, status: 'progress', done, total, loading });
    if (data.model === 'rubato' && data.backend === 'WebGPU') {
      const engine = await getRubatoWebGpu(progress);
      const rng = generator(data.seed);
      const output = await engine.predict(data.score, rng.normal, progress, {
        styleId: data.styleId,
        cfgScale: data.cfgScale,
      });
      if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite))) {
        throw new Error('Non-finite WebGPU model prediction');
      }
      output.pedals.sort((a, b) => a.time - b.time);
      output.pedals = applyWrittenPedals(data.score, output);
      send({ id, status: 'result', output });
      return;
    }

    const run = await getGraphs(data.model, data.backend, progress);
    if (data.backend === 'WebGPU' && !gpuWatched) {
      gpuWatched = true;
      await watchGpuDevice(() => send({ id, status: 'backend-error', message: 'WebGPU device lost' }));
    }
    const output = await predict(data, run, progress);
    send({ id, status: 'result', output });
  } catch (error) {
    const status = data.backend === 'WebGPU' && !(error instanceof ModelPackError) ? 'backend-error' : 'error';
    send({ id, status, message: String(error instanceof Error ? error.message : error) });
  }
};
