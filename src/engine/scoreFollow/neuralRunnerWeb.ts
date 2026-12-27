/**
 * Browser Web Worker ONNX Runtime Web runner for `OpuslinStreamCRNN` (`score_follow_stream.onnx`).
 *
 * - Lazily downloads the ~1.4 MB quantized INT8 streaming model on demand (zero impact on 1 MiB PWA core).
 * - Persists the model in the browser Cache API so subsequent sessions start in < 50 ms offline!
 * - Executes single-frame causal inference (`x_win: [1, 2, 5, 192]`, `h_in: [2, 1, 256]`) on WASM SIMD
 *   (~0.8–2.0 ms/frame across desktop, iPad, and iPhone — no WebGPU dependency).
 */

import type * as Ort from 'onnxruntime-web';
import { ortWasmPath, packedAsset, unpackAsset } from '../assetPacks';
import { downloadBytes } from '../download';
import type { NeuralStepRunner } from './neuralFrontend';

type OrtModule = typeof Ort;

const MODEL_CACHE_NAME = 'pianora-score-follow-v2';

let ortPromise: Promise<OrtModule> | null = null;

async function loadOrtWasm(): Promise<OrtModule> {
  if (!ortPromise) {
    ortPromise = (async () => {
      const ort = await import('onnxruntime-web');
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = { wasm: new URL(ortWasmPath, location.origin).href };
      const pack = await packedAsset(ortWasmPath);
      if (pack) {
        ort.env.wasm.wasmBinary = await unpackAsset(pack);
      }
      return ort;
    })();
  }
  return ortPromise;
}

async function fetchModelBytesCached(url: string): Promise<Uint8Array<ArrayBuffer>> {
  try {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(MODEL_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit && hit.ok) {
        return new Uint8Array(await hit.arrayBuffer());
      }
      const bytes = await downloadBytes(url);
      try {
        await cache.put(
          url,
          new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream' } }),
        );
      } catch {
        /* Storage quota full — still use in-memory bytes cleanly. */
      }
      return bytes;
    }
  } catch {
    /* Private browsing / disabled Cache API */
  }
  return downloadBytes(url);
}

export async function createWebNeuralStepRunner(modelUrl: string): Promise<NeuralStepRunner> {
  const [ort, bytes] = await Promise.all([loadOrtWasm(), fetchModelBytesCached(modelUrl)]);
  const session = await ort.InferenceSession.create(bytes, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
  // Release cached wasm binary once session is compiled
  ort.env.wasm.wasmBinary = undefined;

  let disposed = false;

  return {
    async runStep(xWin: Float32Array, hIn: Float32Array) {
      if (disposed) {
        return {
          onsetProb: new Float32Array(88),
          frameProb: new Float32Array(88),
          activityProb: 0,
          hOut: hIn,
        };
      }
      const xTensor = new ort.Tensor('float32', xWin, [1, 2, 5, 192]);
      const hTensor = new ort.Tensor('float32', hIn, [2, 1, 256]);
      let out: Ort.InferenceSession.OnnxValueMapType | null = null;
      try {
        out = await session.run({ x_win: xTensor, h_in: hTensor });
        const onsetProb = new Float32Array(out.onset_prob.data as Float32Array);
        const frameProb = new Float32Array(out.frame_prob.data as Float32Array);
        const activityProb = (out.activity_prob.data as Float32Array)[0] ?? 0;
        const hOut = new Float32Array(out.h_out.data as Float32Array);
        return { onsetProb, frameProb, activityProb, hOut };
      } finally {
        xTensor.dispose();
        hTensor.dispose();
        if (out) {
          out.onset_prob?.dispose();
          out.frame_prob?.dispose();
          out.activity_prob?.dispose();
          out.h_out?.dispose();
        }
      }
    },
    dispose() {
      disposed = true;
      void session.release().catch(() => {});
    },
  };
}
