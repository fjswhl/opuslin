import { unpackAsset } from '../assetPacks';
import graphs from './graphs.json';
import {
  finalizeOpuslinV11Pedals,
  runOpuslinV11SingleWindow,
  type OpuslinV11RawResult,
  type OpuslinV11WindowJob,
} from './opuslinPerformerV11';
import {
  finalizeOpuslinV12Pedals,
  isOrv12Bundle,
  RubatoCpuEngineV12,
  type OpuslinV12RawResult,
} from './opuslinPerformerV12';
import { applyWrittenPedals } from './pedaling';
import { generator, loadGraphs, ModelPackError, type Run } from './runtime';
import { predict, predictOrv12 } from './predict';
import { RubatoWebGpuEngineV11 } from './rubatoWebGpuV11';
import { RubatoWebGpuEngineV12 } from './rubatoWebGpuV12';
import type { LocalModel, Progress, Update, WorkerMessage } from './types';

type RubatoGpuEngine = RubatoWebGpuEngineV12 | RubatoWebGpuEngineV11;

// Keep loaded sessions warm inside the worker so consecutive pieces and style
// switches skip WASM initialization, cache decompression and ONNX compilation.
let loadedKey = '';
let loadedRun: Promise<Run> | null = null;
let loadedRubatoGpu: Promise<RubatoGpuEngine> | null = null;
let loadedRubatoCpuV12: Promise<RubatoCpuEngineV12> | null = null;

function isV12Manifest(): boolean {
  const g = graphs as Record<string, { version?: number }>;
  return g.rubato_wg?.version === 12 || !('rubato-encoder' in g);
}

function hasLegacyV11Onnx(): boolean {
  const g = graphs as Record<string, { parts?: string[] }>;
  return Boolean(
    g['rubato-encoder']?.parts?.length &&
      g['rubato-flow']?.parts?.length &&
      g['rubato-macro']?.parts?.length,
  );
}

function getGraphs(model: LocalModel, backend: 'WASM', progress: Progress): Promise<Run> {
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

function unpackRubatoWg(progress: Progress): Promise<Uint8Array> {
  const pack = graphs.rubato_wg;
  // Signal immediately that asset loading has begun so cold downloads use the download stall watchdog.
  progress(0, pack.size, true);
  return unpackAsset({ path: '/performance-packs/rubato_wg', pack }, (done) =>
    progress(done, pack.size, true),
  ).catch((error) => {
    throw new ModelPackError(error instanceof Error ? error.message : String(error));
  });
}

function getRubatoWebGpu(progress: Progress): Promise<RubatoGpuEngine> {
  if (loadedRubatoGpu) return loadedRubatoGpu;
  const pending = (async (): Promise<RubatoGpuEngine> => {
    const bytes = await unpackRubatoWg(progress);
    const onLost = () => {
      if (loadedRubatoGpu === pending) loadedRubatoGpu = null;
      send({ status: 'backend-error', message: 'WebGPU device lost' });
    };
    if (isOrv12Bundle(bytes)) {
      return RubatoWebGpuEngineV12.create(bytes, onLost);
    }
    return RubatoWebGpuEngineV11.create(bytes, onLost);
  })().catch((error) => {
    if (loadedRubatoGpu === pending) loadedRubatoGpu = null;
    throw error;
  });
  loadedRubatoGpu = pending;
  return pending;
}

function getRubatoCpuV12(progress: Progress): Promise<RubatoCpuEngineV12> {
  if (loadedRubatoCpuV12) return loadedRubatoCpuV12;
  const pending = (async () => {
    const bytes = await unpackRubatoWg(progress);
    if (!isOrv12Bundle(bytes)) {
      throw new ModelPackError('Expected ORV12 bundle for pure-TS CPU engine');
    }
    return new RubatoCpuEngineV12(bytes);
  })().catch((error) => {
    if (loadedRubatoCpuV12 === pending) loadedRubatoCpuV12 = null;
    throw error;
  });
  loadedRubatoCpuV12 = pending;
  return pending;
}

const send = (data: Update) => self.postMessage(data);

function attachRubatoWindowHelper(port: MessagePort) {
  let pieceSetup: Omit<OpuslinV11WindowJob, 'start' | 'end' | 'x0Slice'> | null = null;
  let helperRun: Promise<Run> | null = null;
  const getHelperRun = () =>
    (helperRun ??= loadGraphs('rubato', 'WASM', () => {}, undefined, [
      'rubato-encoder',
      'rubato-flow',
    ]));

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
          const pred12 = await runOpuslinV11SingleWindow(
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
        const pred12 = await runOpuslinV11SingleWindow(
          { ...pieceSetup, start: msg.start, end: msg.end, x0Slice: msg.x0Slice },
          run,
          () => port.postMessage({ type: 'step' }),
        );
        port.postMessage({ type: 'win-done', wIdx: msg.wIdx, pred12 }, [pred12.buffer]);
      } else if (msg.type === 'done') {
        port.close();
      }
    } catch (error) {
      port.postMessage({
        type: 'win-error',
        message: String(error instanceof Error ? error.message : error),
      });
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
      if (data.backend === 'WebGPU') {
        await getRubatoWebGpu(() => {});
      } else if (hasLegacyV11Onnx()) {
        await getGraphs(data.prewarmModel, data.backend, () => {});
      } else if (isV12Manifest()) {
        await getRubatoCpuV12(() => {});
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
      ? (
          partial: OpuslinV11RawResult | OpuslinV12RawResult,
          doneWindows: number,
          totalWindows: number,
          readyNotes: number,
        ) => {
          if (isCancelled()) return;
          if (partial.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite))) return;
          if (partial.rubatoVersion === 12) {
            finalizeOpuslinV12Pedals(data.score, partial, applyWrittenPedals);
          } else {
            finalizeOpuslinV11Pedals(data.score, partial, applyWrittenPedals);
          }
          send({ id, status: 'partial', output: partial, doneWindows, totalWindows, readyNotes });
        }
      : undefined;
    if (data.backend === 'WebGPU') {
      const engine = await getRubatoWebGpu(progress);
      if (isCancelled()) {
        send({ id, status: 'cancelled' });
        return;
      }
      const rng = generator(data.seed);
      const output =
        engine instanceof RubatoWebGpuEngineV12
          ? await engine.predict(data.score, rng.normal, progress, {
              styleId: data.styleId,
              cfgScale: data.cfgScale,
              arcMode: data.arcMode,
              background: data.background,
              shouldAbort: isCancelled,
              onPartial,
            })
          : await engine.predict(data.score, rng.normal, progress, {
              styleId: data.styleId,
              cfgScale: data.cfgScale,
              background: data.background,
              shouldAbort: isCancelled,
              onPartial,
            });
      if (isCancelled()) {
        send({ id, status: 'cancelled' });
        return;
      }
      if (output.notes.some((n) => ![n.s, n.d, n.v].every(Number.isFinite))) {
        throw new Error('Non-finite WebGPU model prediction');
      }
      if (output.rubatoVersion === 12) {
        finalizeOpuslinV12Pedals(data.score, output, applyWrittenPedals);
      } else {
        finalizeOpuslinV11Pedals(data.score, output, applyWrittenPedals);
      }
      send({ id, status: 'result', output });
      return;
    }

    // On non-WebGPU / WASM fallback, prefer 128-bit SIMD ONNX Runtime (v11) when available:
    // pure-JS RubatoCpuEngineV12 runs ~15-30x slower on multi-hundred-note pieces and can trip
    // the 45s UI stall timeout on cold CPU devices. Keep RubatoCpuEngineV12 as fallback when
    // ONNX graphs are absent or unavailable.
    if (hasLegacyV11Onnx()) {
      try {
        const run = await getGraphs(data.model, data.backend, progress);
        const output = await predict(
          data,
          run,
          progress,
          data.stream
            ? (partial, doneWindows, totalWindows, readyNotes) => {
                if (!isCancelled())
                  send({
                    id,
                    status: 'partial',
                    output: partial,
                    doneWindows,
                    totalWindows,
                    readyNotes,
                  });
              }
            : undefined,
          data.helperPorts,
        );
        if (isCancelled()) {
          send({ id, status: 'cancelled' });
          return;
        }
        send({ id, status: 'result', output });
        return;
      } catch (err) {
        if (
          isCancelled() ||
          (err instanceof DOMException && err.name === 'AbortError') ||
          !isV12Manifest()
        ) {
          throw err;
        }
        console.warn('ONNX WASM unavailable; falling back to pure-TS ORV12 CPU engine:', err);
      }
    }

    if (isV12Manifest()) {
      const cpuEngine = await getRubatoCpuV12(progress);
      if (isCancelled()) {
        send({ id, status: 'cancelled' });
        return;
      }
      const output = await predictOrv12(
        data,
        cpuEngine,
        progress,
        data.stream
          ? (partial, doneWindows, totalWindows, readyNotes) => {
              if (!isCancelled())
                send({
                  id,
                  status: 'partial',
                  output: partial,
                  doneWindows,
                  totalWindows,
                  readyNotes,
                });
            }
          : undefined,
        isCancelled,
      );
      if (isCancelled()) {
        send({ id, status: 'cancelled' });
        return;
      }
      send({ id, status: 'result', output });
      return;
    }

    const run = await getGraphs(data.model, data.backend, progress);
    const output = await predict(
      data,
      run,
      progress,
      data.stream
        ? (partial, doneWindows, totalWindows, readyNotes) => {
            if (!isCancelled())
              send({
                id,
                status: 'partial',
                output: partial,
                doneWindows,
                totalWindows,
                readyNotes,
              });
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
    const status = data.backend === 'WebGPU' ? 'backend-error' : 'error';
    send({ id, status, message: String(error instanceof Error ? error.message : error) });
  } finally {
    if (id !== undefined) cancelledIds.delete(id);
  }
};
