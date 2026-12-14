import { loadGraphs, ModelPackError, watchGpuDevice } from './runtime';
import { predict } from './predict';
import type { Progress, WorkerRequest, Update } from './types';

const send = (data: Update) => self.postMessage(data);
self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    const progress: Progress = (done, total, loading) => send({ status: 'progress', done, total, loading });
    const run = await loadGraphs(data.model, data.backend, progress);
    if (data.backend === 'WebGPU') {
      await watchGpuDevice(() => send({ status: 'backend-error', message: 'WebGPU device lost' }));
    }
    const output = await predict(data, run, progress);
    send({ status: 'result', output });
  } catch (error) {
    const status = data.backend === 'WebGPU' && !(error instanceof ModelPackError) ? 'backend-error' : 'error';
    send({ status, message: String(error instanceof Error ? error.message : error) });
  }
};
