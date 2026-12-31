import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ModelScore,
  Performance,
  RenderRequest,
  Update,
} from '../../src/engine/performance/types';

vi.mock('../../src/engine/performance/ornamentNetV6', () => ({
  ensureOrnamentNetV6: vi.fn(async () => null),
}));

import {
  isWebGpuDisabledForSession,
  prewarmRubatoWorker,
  renderLocal,
  resetRubatoClientStateForTests,
  setRubatoPlaybackActive,
  setRubatoPlaybackActivePredicate,
  WARM_IDLE_MS,
  WEBGPU_DOWNLOAD_STALL_MS,
  WEBGPU_STARTUP_WATCHDOG_MS,
} from '../../src/engine/performance/client';

type Listener = (ev: { data: Update }) => void;

class FakeWorker {
  static instances: FakeWorker[] = [];
  static onPostMessage?: (worker: FakeWorker, msg: Record<string, unknown>) => void;

  readonly posted: Array<Record<string, unknown>> = [];
  terminated = false;
  private listeners = new Map<string, Set<Listener>>();

  constructor() {
    FakeWorker.instances.push(this);
  }

  addEventListener(type: string, fn: Listener) {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(fn);
  }

  removeEventListener(type: string, fn: Listener) {
    this.listeners.get(type)?.delete(fn);
  }

  postMessage(msg: Record<string, unknown>) {
    this.posted.push(msg);
    FakeWorker.onPostMessage?.(this, msg);
  }

  emitMessage(data: Update) {
    for (const fn of [...(this.listeners.get('message') ?? [])]) {
      fn({ data });
    }
  }

  terminate() {
    this.terminated = true;
  }
}

function makeRequest(): RenderRequest {
  const score: ModelScore = {
    composer: 'Chopin',
    pedals: [],
    notes: [
      {
        p: 60,
        s: 0,
        d: 0.5,
        v: 72,
        quarter: 0,
        length: 1,
        voice: 1,
        divisions: 4,
        bar: 0,
        barStart: 0,
        numerator: 4,
        denominator: 4,
        bpm: 120,
        tempoStart: 0,
        dynamic: 0.5,
        dynamicStart: 0,
        slurBeam: [],
        notation: [],
      },
    ],
  };
  return { model: 'rubato', score, seed: 42, styleId: 0, cfgScale: 1.35 };
}

function makePerformance(): Performance {
  return {
    notes: [{ p: 60, s: 0, d: 0.5, v: 74 }],
    pedals: [],
  };
}

function stubCacheKeys(paths: string[]) {
  vi.stubGlobal('caches', {
    open: vi.fn(async () => ({
      keys: vi.fn(async () => paths.map((p) => ({ url: `https://opuslin.example${p}` }))),
    })),
  });
}

describe('performance client prewarm and WebGPU startup watchdog fallback', () => {
  beforeEach(() => {
    FakeWorker.instances = [];
    FakeWorker.onPostMessage = undefined;
    vi.stubGlobal('Worker', FakeWorker);
    vi.stubGlobal('navigator', {
      gpu: {},
      hardwareConcurrency: 2,
    });
    resetRubatoClientStateForTests();
  });

  afterEach(() => {
    resetRubatoClientStateForTests();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('keeps prewarmRubatoWorker strictly cache-only and hands off the warming worker to renderLocal without duplicates', async () => {
    stubCacheKeys([]);
    await prewarmRubatoWorker();
    expect(FakeWorker.instances).toHaveLength(0);

    stubCacheKeys(['/performance-packs/rubato_wg-0.bin']);
    await prewarmRubatoWorker();
    expect(FakeWorker.instances).toHaveLength(1);
    const warmWorker = FakeWorker.instances[0];
    expect(warmWorker.posted[0]).toMatchObject({ prewarmModel: 'rubato', backend: 'WebGPU' });

    // Render arrives while prewarming is still in-flight: must reuse warmWorker without spawning a second worker.
    FakeWorker.onPostMessage = (worker, msg) => {
      if ('model' in msg) {
        queueMicrotask(() => {
          worker.emitMessage({ id: msg.id as number, status: 'result', output: makePerformance() });
        });
      }
    };

    const controller = new AbortController();
    const result = await renderLocal(makeRequest(), () => {}, controller.signal, true);
    expect(FakeWorker.instances).toHaveLength(1);
    expect(result.backend).toBe('WebGPU');
    expect(warmWorker.terminated).toBe(false);
  });

  it('triggers the WebGPU startup watchdog within 10s on hung init, terminates the stalled worker, falls back to WASM, and disables WebGPU for the session', async () => {
    vi.useFakeTimers();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    FakeWorker.onPostMessage = (worker, msg) => {
      if (msg.backend === 'WASM' && 'model' in msg) {
        queueMicrotask(() => {
          worker.emitMessage({ id: msg.id as number, status: 'result', output: makePerformance() });
        });
      }
      // WebGPU worker intentionally hangs and never sends any message.
    };

    const controller = new AbortController();
    const promise = renderLocal(makeRequest(), () => {}, controller.signal, true);

    await vi.waitFor(() => {
      expect(FakeWorker.instances).toHaveLength(1);
    });
    const stalledGpuWorker = FakeWorker.instances[0];
    expect(stalledGpuWorker.posted[0]).toMatchObject({ backend: 'WebGPU' });
    expect(WEBGPU_STARTUP_WATCHDOG_MS).toBe(8_000);

    await vi.advanceTimersByTimeAsync(WEBGPU_STARTUP_WATCHDOG_MS);
    const result = await promise;

    expect(stalledGpuWorker.terminated).toBe(true);
    expect(result.backend).toBe('WASM');
    expect(isWebGpuDisabledForSession()).toBe(true);
    expect(FakeWorker.instances).toHaveLength(2);
    expect(FakeWorker.instances[1].posted[0]).toMatchObject({ backend: 'WASM' });
    expect(warnSpy).toHaveBeenCalled();

    // Subsequent renderLocal in the same session skips WebGPU and goes straight to WASM.
    const secondResult = await renderLocal(makeRequest(), () => {}, controller.signal, true);
    expect(secondResult.backend).toBe('WASM');
    expect(FakeWorker.instances[1].posted.filter((m) => m.backend === 'WASM')).toHaveLength(2);

    warnSpy.mockRestore();
  });

  it('disarms the startup watchdog once the first streaming window (onPartial) is delivered', async () => {
    vi.useFakeTimers();
    let gpuReqId = 0;
    FakeWorker.onPostMessage = (_worker, msg) => {
      if (msg.backend === 'WebGPU' && 'model' in msg) {
        gpuReqId = msg.id as number;
      }
    };

    const partials: Array<{ backend: string; doneWindows: number }> = [];
    const controller = new AbortController();
    const promise = renderLocal(
      makeRequest(),
      () => {},
      controller.signal,
      true,
      (out, doneWindows) => partials.push({ backend: out.backend, doneWindows }),
    );

    await vi.waitFor(() => {
      expect(FakeWorker.instances).toHaveLength(1);
    });
    const gpuWorker = FakeWorker.instances[0];

    // First window arrives at 2s, disarming the startup watchdog.
    await vi.advanceTimersByTimeAsync(2_000);
    gpuWorker.emitMessage({
      id: gpuReqId,
      status: 'partial',
      output: makePerformance(),
      doneWindows: 1,
      totalWindows: 6,
      readyNotes: 1,
    });

    // Remaining windows take 15s (> 9s watchdog) without tripping fallback.
    await vi.advanceTimersByTimeAsync(15_000);
    expect(gpuWorker.terminated).toBe(false);
    expect(isWebGpuDisabledForSession()).toBe(false);

    gpuWorker.emitMessage({ id: gpuReqId, status: 'result', output: makePerformance() });
    const result = await promise;
    expect(result.backend).toBe('WebGPU');
    expect(partials).toEqual([{ backend: 'WebGPU', doneWindows: 1 }]);
  });

  it('skips WebGPU in prewarmRubatoWorker once a watchdog fallback disabled WebGPU for the session', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    FakeWorker.onPostMessage = (worker, msg) => {
      if (msg.backend === 'WASM' && 'model' in msg) {
        queueMicrotask(() => {
          worker.emitMessage({ id: msg.id as number, status: 'result', output: makePerformance() });
        });
      }
    };

    const controller = new AbortController();
    const p = renderLocal(makeRequest(), () => {}, controller.signal, true);
    await vi.advanceTimersByTimeAsync(WEBGPU_STARTUP_WATCHDOG_MS);
    await p;
    expect(isWebGpuDisabledForSession()).toBe(true);

    // Reclaim the warm WASM worker after idle timeout so prewarmRubatoWorker will pick a fresh backend.
    await vi.advanceTimersByTimeAsync(WARM_IDLE_MS);

    stubCacheKeys(['/performance-packs/rubato_wg-0.bin', '/performance-packs/rubato-0.bin']);
    await prewarmRubatoWorker();
    const prewarmWorker = FakeWorker.instances.at(-1)!;
    expect(prewarmWorker.posted[0]).toMatchObject({ prewarmModel: 'rubato', backend: 'WASM' });
  });

  it('triggers the startup watchdog when first-window WebGPU inference stalls after macro progress', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    FakeWorker.onPostMessage = (worker, msg) => {
      if (msg.backend === 'WebGPU' && 'model' in msg) {
        // Macro step completes (done=1), then window 0 stalls forever.
        queueMicrotask(() => {
          worker.emitMessage({
            id: msg.id as number,
            status: 'progress',
            done: 1,
            total: 4,
            loading: false,
          });
        });
      } else if (msg.backend === 'WASM' && 'model' in msg) {
        queueMicrotask(() => {
          worker.emitMessage({ id: msg.id as number, status: 'result', output: makePerformance() });
        });
      }
    };

    const controller = new AbortController();
    const p = renderLocal(makeRequest(), () => {}, controller.signal, true);
    await vi.advanceTimersByTimeAsync(WEBGPU_STARTUP_WATCHDOG_MS);
    const result = await p;

    expect(FakeWorker.instances[0].terminated).toBe(true);
    expect(result.backend).toBe('WASM');
    expect(isWebGpuDisabledForSession()).toBe(true);
  });

  it('does not trip the WebGPU watchdog while asset download bytes advance (loading === true)', async () => {
    vi.useFakeTimers();
    let gpuReqId = 0;
    FakeWorker.onPostMessage = (_worker, msg) => {
      if (msg.backend === 'WebGPU' && 'model' in msg) {
        gpuReqId = msg.id as number;
      }
    };

    const progressCalls: Array<[number, number, boolean | undefined]> = [];
    const controller = new AbortController();
    const promise = renderLocal(
      makeRequest(),
      (done, total, loading) => progressCalls.push([done, total, loading]),
      controller.signal,
      true,
    );

    await vi.waitFor(() => {
      expect(FakeWorker.instances).toHaveLength(1);
    });
    const gpuWorker = FakeWorker.instances[0];

    // Simulate a 12s download (exceeding 3.5s watchdog) with steady byte progress every 2s.
    const total = 40_925_060;
    for (let step = 1; step <= 6; step++) {
      await vi.advanceTimersByTimeAsync(2_000);
      gpuWorker.emitMessage({
        id: gpuReqId,
        status: 'progress',
        done: step * 6_500_000,
        total,
        loading: true,
      });
    }

    expect(gpuWorker.terminated).toBe(false);
    expect(isWebGpuDisabledForSession()).toBe(false);

    // Download completes and WebGPU finishes within watchdog window.
    await vi.advanceTimersByTimeAsync(2_000);
    gpuWorker.emitMessage({ id: gpuReqId, status: 'result', output: makePerformance() });

    const result = await promise;
    expect(result.backend).toBe('WebGPU');
    expect(FakeWorker.instances).toHaveLength(1);
    expect(progressCalls).toHaveLength(6);
  });

  it('uses the longer download stall timeout during cold network fetches and never disables WebGPU on download stall', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    let gpuReqId = 0;
    FakeWorker.onPostMessage = (worker, msg) => {
      if (msg.backend === 'WebGPU' && 'model' in msg) {
        gpuReqId = msg.id as number;
        // Worker signals download start (0 / 39.7 MB, loading=true) right away.
        queueMicrotask(() => {
          worker.emitMessage({
            id: gpuReqId,
            status: 'progress',
            done: 0,
            total: 39_713_736,
            loading: true,
          });
        });
      } else if (msg.backend === 'WASM' && 'model' in msg) {
        queueMicrotask(() => {
          worker.emitMessage({ id: msg.id as number, status: 'result', output: makePerformance() });
        });
      }
    };

    const controller = new AbortController();
    const promise = renderLocal(makeRequest(), () => {}, controller.signal, true);
    await vi.waitFor(() => {
      expect(FakeWorker.instances).toHaveLength(1);
    });
    const gpuWorker = FakeWorker.instances[0];

    // Exceeds WEBGPU_STARTUP_WATCHDOG_MS (8s), but stays under WEBGPU_DOWNLOAD_STALL_MS (20s):
    // must NOT kill WebGPU while cold network chunk is still downloading!
    await vi.advanceTimersByTimeAsync(WEBGPU_STARTUP_WATCHDOG_MS + 4_000);
    expect(gpuWorker.terminated).toBe(false);
    expect(isWebGpuDisabledForSession()).toBe(false);

    // If the network truly stalls past WEBGPU_DOWNLOAD_STALL_MS, fall back to WASM WITHOUT permanently banning WebGPU.
    await vi.advanceTimersByTimeAsync(WEBGPU_DOWNLOAD_STALL_MS);
    const result = await promise;
    expect(gpuWorker.terminated).toBe(true);
    expect(result.backend).toBe('WASM');
    expect(isWebGpuDisabledForSession()).toBe(false);
  });

  it('refreshes the GPU watchdog between download completion, shader compile (done=1), and BeatSpine (done=2)', async () => {
    vi.useFakeTimers();
    let gpuReqId = 0;
    FakeWorker.onPostMessage = (_worker, msg) => {
      if (msg.backend === 'WebGPU' && 'model' in msg) {
        gpuReqId = msg.id as number;
      }
    };

    const controller = new AbortController();
    const promise = renderLocal(makeRequest(), () => {}, controller.signal, true);
    await vi.waitFor(() => {
      expect(FakeWorker.instances).toHaveLength(1);
    });
    const gpuWorker = FakeWorker.instances[0];

    // Cold download starts and finishes at 14s
    gpuWorker.emitMessage({
      id: gpuReqId,
      status: 'progress',
      done: 0,
      total: 40_000_000,
      loading: true,
    });
    await vi.advanceTimersByTimeAsync(7_000);
    gpuWorker.emitMessage({
      id: gpuReqId,
      status: 'progress',
      done: 20_000_000,
      total: 40_000_000,
      loading: true,
    });
    await vi.advanceTimersByTimeAsync(7_000);
    gpuWorker.emitMessage({
      id: gpuReqId,
      status: 'progress',
      done: 40_000_000,
      total: 40_000_000,
      loading: true,
    });

    // Cold WGSL shader compilation + weight upload + TempoCalibrator takes 6s (< 8s) -> emits done=1
    await vi.advanceTimersByTimeAsync(6_000);
    gpuWorker.emitMessage({ id: gpuReqId, status: 'progress', done: 1, total: 3, loading: false });

    // BarForm + BeatSpine takes another 5s (total 11s since download, but < 8s since done=1) -> emits done=2
    await vi.advanceTimersByTimeAsync(5_000);
    gpuWorker.emitMessage({ id: gpuReqId, status: 'progress', done: 2, total: 3, loading: false });
    expect(gpuWorker.terminated).toBe(false);

    // Watchdog is now disarmed -> result succeeds on WebGPU
    await vi.advanceTimersByTimeAsync(12_000);
    gpuWorker.emitMessage({ id: gpuReqId, status: 'result', output: makePerformance() });
    const result = await promise;
    expect(result.backend).toBe('WebGPU');
    expect(isWebGpuDisabledForSession()).toBe(false);
  });

  it('preserves caller AbortSignal cancellation without falling back to WASM or disabling WebGPU', async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const promise = renderLocal(makeRequest(), () => {}, controller.signal, true);

    await vi.waitFor(() => {
      expect(FakeWorker.instances).toHaveLength(1);
    });

    controller.abort(new DOMException('Cancelled by user', 'AbortError'));
    await expect(promise).rejects.toThrow('Cancelled by user');
    expect(isWebGpuDisabledForSession()).toBe(false);
    expect(FakeWorker.instances).toHaveLength(1);
  });

  it('retains the warm Rubato worker while playback is active and reclaims after 300s of post-playback idle time', async () => {
    vi.useFakeTimers();
    expect(WARM_IDLE_MS).toBe(300_000);

    FakeWorker.onPostMessage = (worker, msg) => {
      if (msg.backend === 'WebGPU' && 'model' in msg) {
        queueMicrotask(() => {
          worker.emitMessage({ id: msg.id as number, status: 'result', output: makePerformance() });
        });
      }
    };

    let playing = true;
    setRubatoPlaybackActivePredicate(() => playing);
    setRubatoPlaybackActive(true);

    const controller = new AbortController();
    const first = await renderLocal(makeRequest(), () => {}, controller.signal, true);
    expect(first.backend).toBe('WebGPU');
    expect(FakeWorker.instances).toHaveLength(1);
    const warmWorker = FakeWorker.instances[0];

    // Playback lasts 12 minutes (> 2x WARM_IDLE_MS): warm worker must remain alive and reusable.
    await vi.advanceTimersByTimeAsync(WARM_IDLE_MS * 2 + 120_000);
    expect(warmWorker.terminated).toBe(false);

    // Next piece reuses the same warm WebGPU worker without spawning a new one.
    const second = await renderLocal(makeRequest(), () => {}, controller.signal, true);
    expect(second.backend).toBe('WebGPU');
    expect(FakeWorker.instances).toHaveLength(1);
    expect(warmWorker.terminated).toBe(false);

    // Stop playback mid-interval; worker must survive until a full WARM_IDLE_MS after playback ends.
    await vi.advanceTimersByTimeAsync(150_000);
    playing = false;
    setRubatoPlaybackActive(false);

    await vi.advanceTimersByTimeAsync(WARM_IDLE_MS - 1);
    expect(warmWorker.terminated).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(warmWorker.terminated).toBe(true);
  });
});
