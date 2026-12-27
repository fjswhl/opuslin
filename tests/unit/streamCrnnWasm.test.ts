import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { describe, expect, it, vi } from 'vitest';
import { NeuralAcousticFrontend } from '@/engine/scoreFollow/neuralFrontend';
import { createWebNeuralStepRunner } from '@/engine/scoreFollow/neuralRunnerWeb';
import {
  createStreamCrnnWasmRunner,
  getStreamCrnnWasmBinary,
  isWasmSimdSupported,
  parseOsf2,
} from '@/engine/scoreFollow/streamCrnnWasm';

const ROOT = resolve('.');

function findFirstExisting(paths: string[]): string | null {
  for (const p of paths) {
    if (existsSync(p)) return p;
  }
  return null;
}

const REAL_BIN_PATH = findFirstExisting([
  join(ROOT, 'public/models/score_follow_stream.bin'),
  'C:/Users/Administrator/.gemini/antigravity/brain/c825bed2-6883-48b1-aa3f-8592de63cc68/scratch/stream_v2/score_follow_stream.bin',
]);

const GOLDEN_REF_PATH = findFirstExisting([
  'C:/Users/Administrator/.gemini/antigravity/brain/c825bed2-6883-48b1-aa3f-8592de63cc68/scratch/stream_v2/golden_step_ref.json',
]);

/** Build a deterministic, fully populated synthetic OSF2 v1 binary matching OpuslinStreamCRNN v2 shapes. */
function buildSyntheticOsf2(): Uint8Array<ArrayBuffer> {
  let seed = 0x12345678;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  interface TensorDef {
    name: string;
    dtype: 0 | 1;
    dims: number[];
    data: Uint8Array;
  }

  const tensors: TensorDef[] = [];
  const addF32 = (name: string, dims: number[], scale = 0.08, offset = 0) => {
    const count = dims.reduce((a, b) => a * b, 1);
    const arr = new Float32Array(count);
    for (let i = 0; i < count; i++) arr[i] = rand() * scale + offset;
    tensors.push({ name, dtype: 0, dims, data: new Uint8Array(arr.buffer) });
  };
  const addQ8 = (name: string, dims: number[], ocCount: number, scale = 0.002) => {
    const count = dims.reduce((a, b) => a * b, 1);
    const q = new Int8Array(count);
    for (let i = 0; i < count; i++) q[i] = Math.round(rand() * 90);
    tensors.push({ name: `${name}.w`, dtype: 1, dims, data: new Uint8Array(q.buffer) });
    const s = new Float32Array(ocCount);
    for (let i = 0; i < ocCount; i++) s[i] = scale * (0.6 + 0.4 * Math.abs(rand()));
    tensors.push({ name: `${name}.s`, dtype: 0, dims: [ocCount], data: new Uint8Array(s.buffer) });
    addF32(`${name}.b`, [ocCount], 0.12);
  };
  const addGru = (prefix: string) => {
    for (const kind of ['ih', 'hh'] as const) {
      const q = new Int8Array(768 * 256);
      for (let i = 0; i < q.length; i++) q[i] = Math.round(rand() * 80);
      tensors.push({
        name: `${prefix}.w_${kind}`,
        dtype: 1,
        dims: [768, 256],
        data: new Uint8Array(q.buffer),
      });
      const s = new Float32Array(768);
      for (let i = 0; i < 768; i++) s[i] = 0.0012 * (0.5 + 0.5 * Math.abs(rand()));
      tensors.push({
        name: `${prefix}.s_${kind}`,
        dtype: 0,
        dims: [768],
        data: new Uint8Array(s.buffer),
      });
    }
    addF32(`${prefix}.b`, [4, 256], 0.1);
  };

  addF32('conv1a.w', [3, 3, 2, 32], 0.12);
  addF32('conv1a.b', [32], 0.25, 0.05);
  addQ8('conv1b', [1, 3, 32, 32], 32, 0.0015);
  addQ8('conv2a', [3, 3, 64, 32], 64, 0.0012);

  addQ8('harm1.b0', [1, 5, 24, 64], 24, 0.001);
  addQ8('harm1.b1', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm1.b2', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm1.b3', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm1.fuse', [1, 1, 64, 96], 64, 0.001);
  addF32('harm1.se1.w', [16, 64], 0.08);
  addF32('harm1.se1.b', [16], 0.05);
  addF32('harm1.se2.w', [64, 16], 0.08);
  addF32('harm1.se2.b', [64], 0.05);

  addQ8('harm2.b0', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm2.b1', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm2.b2', [1, 3, 24, 64], 24, 0.001);
  addQ8('harm2.fuse', [1, 1, 64, 72], 64, 0.001);
  addF32('harm2.se1.w', [16, 64], 0.08);
  addF32('harm2.se1.b', [16], 0.05);
  addF32('harm2.se2.w', [64, 16], 0.08);
  addF32('harm2.se2.b', [64], 0.05);

  addQ8('local_conv', [1, 3, 16, 64], 16, 0.001);
  addF32('local_head.w', [2, 16], 0.1);
  addF32('local_head.b', [2], 0.05);
  addQ8('freq_proj', [1, 1, 16, 64], 16, 0.001);
  addQ8('in_linear', [256, 1536], 256, 0.0005);
  addF32('in_norm.w', [256], 0.1, 1.0);
  addF32('in_norm.b', [256], 0.05);

  addGru('gru0');
  addGru('gru1');

  addF32('local_gate.w', [2, 256], 0.05);
  addF32('local_gate.b', [2], 0.05);
  addQ8('onset_head', [88, 256], 88, 0.0015);
  addQ8('frame_head', [88, 344], 88, 0.0015);
  addF32('activity_head.w', [1, 320], 0.05);
  addF32('activity_head.b', [1], 0.05);

  const headerSize = 64;
  const dirSize = tensors.length * 64;
  const dataOffset = (headerSize + dirSize + 15) & ~15;
  let offset = dataOffset;
  const offsets: number[] = [];
  for (const t of tensors) {
    offset = (offset + 15) & ~15;
    offsets.push(offset);
    offset += t.data.byteLength;
  }
  const totalBytes = (offset + 15) & ~15;
  const out = new Uint8Array(totalBytes);
  const dv = new DataView(out.buffer);
  const enc = new TextEncoder();

  dv.setUint32(0, 0x3246534f, true); // "OSF2"
  dv.setUint32(4, 1, true); // version
  dv.setUint32(8, 0, true); // flags
  dv.setUint32(12, tensors.length, true);
  dv.setUint32(16, 192, true);
  dv.setUint32(20, 96, true);
  dv.setUint32(24, 256, true);
  dv.setUint32(28, 2, true);
  dv.setUint32(32, 88, true);
  dv.setUint32(36, 5, true);
  dv.setUint32(40, dataOffset, true);
  dv.setUint32(44, totalBytes, true);

  for (let i = 0; i < tensors.length; i++) {
    const t = tensors[i];
    const base = 64 + i * 64;
    out.set(enc.encode(t.name).subarray(0, 31), base);
    dv.setUint32(base + 32, t.dtype, true);
    dv.setUint32(base + 36, t.dims.length, true);
    for (let d = 0; d < 4; d++) dv.setUint32(base + 40 + d * 4, t.dims[d] ?? 0, true);
    dv.setUint32(base + 56, offsets[i], true);
    dv.setUint32(base + 60, t.data.byteLength, true);
    out.set(t.data, offsets[i]);
  }

  return out;
}

describe('StreamCrnnWasm zero-ORT 128-bit SIMD engine', () => {
  it('has ZERO onnxruntime-web imports anywhere in src/engine/scoreFollow', () => {
    const dir = join(ROOT, 'src/engine/scoreFollow');
    const files = readdirSync(dir).filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const content = readFileSync(join(dir, file), 'utf8');
      expect(content, `${file} must not import onnxruntime-web`).not.toMatch(/onnxruntime-web/);
    }
  });

  it('emits a compact valid WASM 128-bit SIMD module (< 16 KB) and matches JS fallback across multi-frame causal steps', () => {
    expect(isWasmSimdSupported()).toBe(true);
    const wasmBytes = getStreamCrnnWasmBinary();
    expect(wasmBytes.byteLength).toBeGreaterThan(2048);
    expect(wasmBytes.byteLength).toBeLessThan(16384);
    expect(WebAssembly.validate(wasmBytes as BufferSource)).toBe(true);

    const synthetic = buildSyntheticOsf2();
    const parsed = parseOsf2(synthetic);
    expect(parsed.numTensors).toBe(76);

    const wasmRunner = createStreamCrnnWasmRunner(synthetic);
    const jsRunner = createStreamCrnnWasmRunner(synthetic, { forceJsFallback: true });
    expect(wasmRunner.backend).toBe('wasm-simd');
    expect(jsRunner.backend).toBe('js-fallback');

    let maxProbDiff = 0;
    let maxHDiff = 0;
    for (let t = 0; t < 8; t++) {
      for (let i = 0; i < 384; i++) {
        const v = Math.sin((t + 1) * 0.7 + i * 0.13) * 1.4 + 1.5;
        wasmRunner.xFrameView[i] = v;
        jsRunner.xFrameView[i] = v;
      }
      const wOut = wasmRunner.runStepSync();
      const jOut = jsRunner.runStepSync();
      for (let k = 0; k < 88; k++) {
        maxProbDiff = Math.max(
          maxProbDiff,
          Math.abs(wOut.onsetProb[k] - jOut.onsetProb[k]),
          Math.abs(wOut.frameProb[k] - jOut.frameProb[k]),
        );
      }
      maxProbDiff = Math.max(maxProbDiff, Math.abs(wOut.activityProb - jOut.activityProb));
      for (let i = 0; i < 512; i++) {
        maxHDiff = Math.max(maxHDiff, Math.abs(wasmRunner.hStateView[i] - jsRunner.hStateView[i]));
      }
    }
    expect(maxProbDiff).toBeLessThan(2e-3);
    expect(maxHDiff).toBeLessThan(5e-3);

    wasmRunner.dispose();
    jsRunner.dispose();
  });

  it('isolates state cleanly on reset() with zero ring-cache or GRU hidden bleed', () => {
    const bytes = REAL_BIN_PATH ? readFileSync(REAL_BIN_PATH) : buildSyntheticOsf2();
    const runner = createStreamCrnnWasmRunner(bytes);

    const makeFrame = (t: number): Float32Array => {
      const f = new Float32Array(384);
      for (let i = 0; i < 384; i++) f[i] = Math.abs(Math.sin(t * 1.31 + i * 0.07)) * 2.5;
      return f;
    };

    const runSequence = () => {
      runner.reset();
      const snapshots: Array<{ on: Float32Array; fr: Float32Array; act: number; h: Float32Array }> =
        [];
      for (let t = 0; t < 6; t++) {
        runner.xFrameView.set(makeFrame(t));
        const res = runner.runStepSync();
        snapshots.push({
          on: new Float32Array(res.onsetProb),
          fr: new Float32Array(res.frameProb),
          act: res.activityProb,
          h: new Float32Array(runner.hStateView),
        });
      }
      return snapshots;
    };

    const first = runSequence();

    // Pollute ring buffers & GRU hidden states with large noisy frames
    for (let t = 0; t < 12; t++) {
      runner.xFrameView.fill(5.0 * Math.cos(t + 0.5));
      runner.runStepSync();
    }

    const second = runSequence();
    for (let t = 0; t < first.length; t++) {
      expect(second[t].act).toBe(first[t].act);
      expect(Array.from(second[t].on)).toEqual(Array.from(first[t].on));
      expect(Array.from(second[t].fr)).toEqual(Array.from(first[t].fr));
      expect(Array.from(second[t].h)).toEqual(Array.from(first[t].h));
    }

    runner.dispose();
  });

  it('drives NeuralAcousticFrontend via synchronous zero-copy processSamples matching processSamplesAsync and preserving observation immutability', async () => {
    const bytes = REAL_BIN_PATH ? readFileSync(REAL_BIN_PATH) : buildSyntheticOsf2();
    const runnerSync = createStreamCrnnWasmRunner(bytes);
    const runnerAsync = createStreamCrnnWasmRunner(bytes);
    const feSync = new NeuralAcousticFrontend(runnerSync);
    const feAsync = new NeuralAcousticFrontend(runnerAsync);

    expect(feSync.isSync).toBe(true);

    // 4 hops (2048 samples @ 22.05 kHz) of synthetic A440 piano-like tone
    const pcm = new Float32Array(512 * 4);
    for (let i = 0; i < pcm.length; i++) {
      const t = i / 22050;
      pcm[i] = 0.2 * Math.sin(2 * Math.PI * 440 * t) + 0.08 * Math.sin(2 * Math.PI * 880 * t);
    }

    const obsSync = feSync.processSamples(pcm, 0);
    const obsAsync = await feAsync.processSamplesAsync(pcm, 0);

    expect(obsSync).toHaveLength(4);
    expect(obsAsync).toHaveLength(4);
    // Ensure distinct Float32Array buffers per returned observation (no scratch aliasing!)
    expect(obsSync[0].onset88).not.toBe(obsSync[1].onset88);
    expect(obsSync[0].frame88).not.toBe(obsSync[1].frame88);

    for (let f = 0; f < 4; f++) {
      expect(obsSync[f].pianoActivity).toBe(obsAsync[f].pianoActivity);
      expect(Array.from(obsSync[f].onset88)).toEqual(Array.from(obsAsync[f].onset88));
      expect(Array.from(obsSync[f].frame88)).toEqual(Array.from(obsAsync[f].frame88));
    }

    feSync.dispose();
    feAsync.dispose();
  });

  it('matches PyTorch golden_step_ref.json (20 real Bach frames) within tight tolerances', () => {
    if (!REAL_BIN_PATH || !GOLDEN_REF_PATH) {
      return;
    }
    const bin = readFileSync(REAL_BIN_PATH);
    const golden = JSON.parse(readFileSync(GOLDEN_REF_PATH, 'utf8')) as {
      frames: Array<{
        t: number;
        x_frame: [number[], number[]];
        fp32: {
          onset_prob: number[];
          frame_prob: number[];
          activity_prob: number;
          h_out: number[][];
        };
        int8: {
          onset_prob: number[];
          frame_prob: number[];
          activity_prob: number;
          h_out: number[][];
        };
        w8a16: {
          onset_prob: number[];
          frame_prob: number[];
          activity_prob: number;
          h_out: number[][];
        };
      }>;
    };

    const wasmRunner = createStreamCrnnWasmRunner(bin);
    const jsRunner = createStreamCrnnWasmRunner(bin, { forceJsFallback: true });

    let maxWasmVsW8a16 = 0;
    let maxWasmVsInt8 = 0;
    let maxWasmVsFp32 = 0;
    let meanWasmVsFp32 = 0;
    let countFp32 = 0;
    let maxJsVsInt8 = 0;
    let maxHDiff = 0;

    for (const fr of golden.frames) {
      for (let i = 0; i < 192; i++) {
        wasmRunner.xFrameView[i] = fr.x_frame[0][i];
        wasmRunner.xFrameView[192 + i] = fr.x_frame[1][i];
        jsRunner.xFrameView[i] = fr.x_frame[0][i];
        jsRunner.xFrameView[192 + i] = fr.x_frame[1][i];
      }
      const wOut = wasmRunner.runStepSync();
      const jOut = jsRunner.runStepSync();

      for (let k = 0; k < 88; k++) {
        maxWasmVsW8a16 = Math.max(
          maxWasmVsW8a16,
          Math.abs(wOut.onsetProb[k] - fr.w8a16.onset_prob[k]),
          Math.abs(wOut.frameProb[k] - fr.w8a16.frame_prob[k]),
        );
        maxWasmVsInt8 = Math.max(
          maxWasmVsInt8,
          Math.abs(wOut.onsetProb[k] - fr.int8.onset_prob[k]),
          Math.abs(wOut.frameProb[k] - fr.int8.frame_prob[k]),
        );
        const dOn = Math.abs(wOut.onsetProb[k] - fr.fp32.onset_prob[k]);
        const dFr = Math.abs(wOut.frameProb[k] - fr.fp32.frame_prob[k]);
        maxWasmVsFp32 = Math.max(maxWasmVsFp32, dOn, dFr);
        meanWasmVsFp32 += dOn + dFr;
        countFp32 += 2;
        maxJsVsInt8 = Math.max(
          maxJsVsInt8,
          Math.abs(jOut.onsetProb[k] - fr.int8.onset_prob[k]),
          Math.abs(jOut.frameProb[k] - fr.int8.frame_prob[k]),
        );
      }
      maxWasmVsW8a16 = Math.max(
        maxWasmVsW8a16,
        Math.abs(wOut.activityProb - fr.w8a16.activity_prob),
      );
      maxWasmVsInt8 = Math.max(maxWasmVsInt8, Math.abs(wOut.activityProb - fr.int8.activity_prob));
      maxWasmVsFp32 = Math.max(maxWasmVsFp32, Math.abs(wOut.activityProb - fr.fp32.activity_prob));
      maxJsVsInt8 = Math.max(maxJsVsInt8, Math.abs(jOut.activityProb - fr.int8.activity_prob));

      const hRef = fr.w8a16.h_out.flat();
      for (let i = 0; i < 512; i++) {
        maxHDiff = Math.max(maxHDiff, Math.abs(wasmRunner.hStateView[i] - hRef[i]));
      }
    }

    meanWasmVsFp32 /= countFp32;
    expect(maxWasmVsW8a16).toBeLessThan(1e-3);
    expect(maxWasmVsInt8).toBeLessThan(1e-3);
    expect(maxJsVsInt8).toBeLessThan(1e-5);
    expect(maxHDiff).toBeLessThan(2e-3);
    expect(meanWasmVsFp32).toBeLessThan(2e-3);
    expect(maxWasmVsFp32).toBeLessThan(0.035);

    wasmRunner.dispose();
    jsRunner.dispose();
  });

  it('executes single-frame WASM SIMD inference well under 0.45 ms/frame', () => {
    const bytes = REAL_BIN_PATH ? readFileSync(REAL_BIN_PATH) : buildSyntheticOsf2();
    const runner = createStreamCrnnWasmRunner(bytes);
    expect(runner.backend).toBe('wasm-simd');

    for (let i = 0; i < 384; i++) runner.xFrameView[i] = Math.abs(Math.sin(i * 0.17)) * 2.0;
    // Warm up TurboFan tier-up
    for (let i = 0; i < 80; i++) runner.runStepSync();

    const iters = 400;
    const t0 = performance.now();
    for (let i = 0; i < iters; i++) runner.runStepSync();
    const msPerFrame = (performance.now() - t0) / iters;

    expect(msPerFrame).toBeLessThan(0.45);
    runner.dispose();
  });

  it('validates OSF2 magic before caching, falls back on SPA 200 HTML, and evicts poisoned Cache API entries', async () => {
    const validBytes = buildSyntheticOsf2();
    const htmlBytes = new TextEncoder().encode(
      '<!doctype html><html><body>SPA fallback</body></html>',
    );

    const store = new Map<string, Response>();
    const deleted: string[] = [];
    const putKeys: string[] = [];
    const fakeCache = {
      async match(key: string) {
        const hit = store.get(key);
        return hit ? hit.clone() : undefined;
      },
      async put(key: string, resp: Response) {
        putKeys.push(key);
        store.set(key, resp.clone());
      },
      async delete(key: string) {
        deleted.push(key);
        return store.delete(key);
      },
    };
    const fakeCaches = {
      async open() {
        return fakeCache;
      },
    };

    const origLocation = globalThis.location;
    const origCaches = globalThis.caches;
    const origFetch = globalThis.fetch;

    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      value: { origin: 'https://opuslin.local', href: 'https://opuslin.local/' },
    });
    Object.defineProperty(globalThis, 'caches', { configurable: true, value: fakeCaches });

    try {
      // Case 1: Remote CDN returns 200 OK HTML (SPA fallback), same-origin returns valid OSF2
      const remoteUrl = 'https://cdn.example.test/models/score_follow_stream.bin?rev=test1';
      const localUrl = 'https://opuslin.local/models/score_follow_stream.bin?rev=test1';
      const fetchedUrls: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const u = String(input);
        fetchedUrls.push(u);
        if (u === remoteUrl) return new Response(htmlBytes, { status: 200 });
        if (u === localUrl) return new Response(validBytes, { status: 200 });
        return new Response(null, { status: 404 });
      }) as unknown as typeof fetch;

      const runner1 = await createWebNeuralStepRunner(remoteUrl);
      expect(runner1.backend).toBe('wasm-simd');
      expect(fetchedUrls).toEqual([remoteUrl, localUrl]);
      expect(putKeys).toEqual([remoteUrl]);
      runner1.dispose();

      // Case 2: Poisoned Cache API entry containing HTML is auto-evicted & refetched cleanly
      store.set(localUrl, new Response(htmlBytes, { status: 200 }));
      fetchedUrls.length = 0;
      const runner2 = await createWebNeuralStepRunner(localUrl);
      expect(runner2.backend).toBe('wasm-simd');
      expect(deleted).toContain(localUrl);
      expect(fetchedUrls).toEqual([localUrl]);
      runner2.dispose();

      // Case 3: Both remote & local return 200 OK HTML -> rejects WITHOUT poisoning Cache API
      const badUrl = 'https://cdn.example.test/models/score_follow_stream.bin?rev=bad';
      putKeys.length = 0;
      globalThis.fetch = vi.fn(
        async () => new Response(htmlBytes, { status: 200 }),
      ) as unknown as typeof fetch;
      await expect(createWebNeuralStepRunner(badUrl)).rejects.toThrow(/OSF2/);
      expect(putKeys).toEqual([]);
      expect(store.has(badUrl)).toBe(false);
    } finally {
      Object.defineProperty(globalThis, 'location', { configurable: true, value: origLocation });
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: origCaches });
      globalThis.fetch = origFetch;
    }
  });
});
