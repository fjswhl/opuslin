import { loadGraphs, ModelPackError, watchGpuDevice, type Run } from './runtime';
import { predict } from './predict';
import type { Backend, LocalModel, Progress, Update, WorkerMessage } from './types';

// Keep loaded sessions warm inside the worker so consecutive pieces and style
// switches skip WASM initialization, cache decompression and ONNX compilation.
let loadedKey = '';
let loadedRun: Promise<Run> | null = null;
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

const send = (data: Update) => self.postMessage(data);

self.onmessage = async ({ data }: MessageEvent<WorkerMessage>) => {
  const id = data.id;
  if ('prewarmModel' in data) {
    try {
      await getGraphs(data.prewarmModel, data.backend, () => {});
      send({ id, status: 'ready' });
    } catch {
      send({ id, status: 'error', message: 'Prewarm failed' });
    }
    return;
  }

  try {
    const progress: Progress = (done, total, loading) => send({ id, status: 'progress', done, total, loading });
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
