import type * as Ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { ortWasmPath, packedAsset, unpackAsset } from '../assetPacks';
import graphs from './graphs.json';
import type { Backend, LocalModel, Progress } from './types';

// Each worker owns one backend. Construct tensors with the same ORT build as its sessions.
let ort: typeof Ort;

export class ModelPackError extends Error {}

export const float = (data: Float32Array | number[], dims: number[]) =>
  new ort.Tensor('float32', data instanceof Float32Array ? data : Float32Array.from(data), dims);
export const ints = (data: number[], dims: number[]) =>
  new ort.Tensor('int64', BigInt64Array.from(data, BigInt), dims);
export const values = (t: Ort.Tensor) => t.data as Float32Array;
export type Tensor = Ort.Tensor;
export type Feeds = Record<string, Tensor>;

export function generator(seed: number) {
  let state = seed | 0;
  const uniform = () => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  return {
    uniform,
    normal: () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform()),
  };
}

export async function loadGraphs(
  model: LocalModel,
  backend: Backend,
  progress: Progress,
  read = unpackAsset,
  graphNames?: string[],
) {
  ort = backend === 'WebGPU' ? await import('onnxruntime-web') : await import('onnxruntime-web/wasm');
  ort.env.wasm.numThreads =
    typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated
      ? Math.min(2, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2)))
      : 1;
  const binaryPath = backend === 'WebGPU' ? ortWasmPath : wasmUrl;
  if (!import.meta.env.SSR) {
    const wasmHref = new URL(binaryPath, location.origin).href;
    ort.env.wasm.wasmPaths =
      backend === 'WASM' && ort.env.wasm.numThreads > 1
        ? { mjs: new URL('/ort/ort-wasm-simd-threaded.mjs', location.origin).href, wasm: wasmHref }
        : { wasm: wasmHref };
  }
  const runtimePack = backend === 'WebGPU' && await packedAsset(ortWasmPath);
  if (runtimePack) ort.env.wasm.wasmBinary = await unpackAsset(runtimePack);
  const sessions = new Map<string, Ort.InferenceSession>();
  const allow = graphNames ? new Set(graphNames) : null;
  const selected = Object.entries(graphs).filter(
    ([name]) => name.startsWith(model + '-') && (!allow || allow.has(name)),
  );
  const total = selected.reduce((s, [, g]) => s + g.size, 0);
  let loaded = 0;
  let next = 0;
  let ready = Promise.resolve();
  // Overlap the small VirtuosoNet downloads with WASM startup. Keep ORT
  // initialization serial and never buffer several large-model graphs.
  async function load() {
    while (next < selected.length) {
      const [name, pack] = selected[next++];
      let previous = 0;
      const bytes = await read({ path: '/performance-packs/' + name, pack }, (done) => {
        loaded += done - previous;
        previous = done;
        progress(loaded, total, true);
      }).catch(error => {
        throw new ModelPackError(error instanceof Error ? error.message : String(error));
      });
      ready = ready.then(async () => {
        const session = await ort.InferenceSession.create(bytes, {
          executionProviders: [backend.toLowerCase()],
          graphOptimizationLevel: 'all',
          enableMemPattern: true,
          enableCpuMemArena: true,
        });
        sessions.set(name.slice(model.length + 1), session);
      });
      await ready;
    }
  }
  await Promise.all(Array.from({ length: model === 'virtuosonet' || model === 'rubato' ? 3 : 1 }, load));
  ort.env.wasm.wasmBinary = undefined;
  return (name: string, feeds: Feeds) => sessions.get(name)!.run(feeds);
}
export type Run = Awaited<ReturnType<typeof loadGraphs>>;

export async function watchGpuDevice(onLoss: () => void) {
  const device = await ort.env.webgpu.device as { lost: Promise<unknown> } | undefined;
  if (!device) throw new Error('WebGPU device unavailable');
  void device.lost.then(onLoss);
}
