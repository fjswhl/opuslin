import { afterEach, describe, expect, it, vi } from 'vitest';
import type * as Ort from 'onnxruntime-web';
import {
  createPianoModelLoader,
  type ModelStatusPhase,
  type OrtModule,
  type PianoModelLoaderDeps,
} from '@/engine/transcription/pianoModelLoader';
import type { TranskunDspTables } from '@/engine/transcription/transkunDsp';
import type { M2STMeta } from '@/engine/transcription/m2stMusicXml';

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeFakeDsp(): TranskunDspTables {
  return {
    fs: 44100,
    hopSize: 1024,
    nFrames: 689,
    nMels: 229,
    nChannels: 1,
    segmentSizeInSecond: 16,
    segmentHopSizeInSecond: 8,
    targetMidiPitch: new Int32Array([60, 62]),
  } as unknown as TranskunDspTables;
}

function makeFakeM2stMeta(): M2STMeta {
  return {
    chunk: 512,
    overlap: 64,
    numLayers: 2,
    numHeads: 2,
    headDim: 8,
    vocabSlices: [],
  } as unknown as M2STMeta;
}

const TEST_TRANSKUN_ASSETS = [
  {
    key: 'bb',
    label: 'Transkun 声学主干',
    asset: { path: '/models/transkun_backbone.onnx', revision: '1' },
    weight: 0.46,
  },
  {
    key: 'sc',
    label: 'Transkun 区间解码器',
    asset: { path: '/models/transkun_scorer.onnx', revision: '1' },
    weight: 0.02,
  },
  {
    key: 'at',
    label: 'Transkun 力度/踏板头',
    asset: { path: '/models/transkun_attrs.onnx', revision: '1' },
    weight: 0.04,
  },
] as const;

const TEST_M2ST_ASSETS = [
  {
    key: 'me',
    label: 'M2ST 打谱编码器',
    asset: { path: '/models/m2st_encoder.onnx', revision: '1' },
    weight: 0.24,
  },
  {
    key: 'ms',
    label: 'M2ST 打谱解码器',
    asset: { path: '/models/m2st_step.onnx', revision: '1' },
    weight: 0.24,
  },
] as const;

function createMockOrt() {
  const wasmBinary = new ArrayBuffer(16);
  const create = vi.fn(
    async (bytes: Uint8Array) =>
      ({
        __bytesLen: bytes.byteLength,
        run: vi.fn(),
      }) as unknown as Ort.InferenceSession,
  );

  const ort = {
    env: {
      wasm: {
        numThreads: 1,
        wasmPaths: {},
        wasmBinary,
      },
    },
    InferenceSession: {
      create,
    },
  } as unknown as OrtModule;

  return { ort, create, wasmBinary };
}

function createHarness(overrides: Partial<PianoModelLoaderDeps> = {}) {
  const { ort, create: ortCreate, wasmBinary } = createMockOrt();
  const statuses: Array<{
    phase: ModelStatusPhase;
    progress: number;
    message: string;
    adapter?: string;
  }> = [];
  const createSessionWithFallback = vi.fn(
    async (_ort: OrtModule, bytes: Uint8Array, preferWebGpu: boolean) => ({
      session: { __bytesLen: bytes.byteLength, run: vi.fn() } as unknown as Ort.InferenceSession,
      ep: (preferWebGpu ? 'WebGPU' : 'WASM') as 'WebGPU' | 'WASM',
    }),
  );

  const downloadBytes = vi.fn(
    async (url: string, onProgress?: (loaded: number, total: number) => void) => {
      const size = url.includes('backbone')
        ? 4600
        : url.includes('scorer')
          ? 200
          : url.includes('attrs')
            ? 400
            : 2400;
      onProgress?.(size / 2, size);
      onProgress?.(size, size);
      return new Uint8Array(size);
    },
  );

  const deps: PianoModelLoaderDeps = {
    initOrtRuntime: vi.fn(async () => ort),
    loadTranskunDsp: vi.fn(async () => makeFakeDsp()),
    loadM2stMeta: vi.fn(async () => makeFakeM2stMeta()),
    downloadBytes,
    resolveAssetUrl: (a) => `https://cdn.example${a.path}?rev=${a.revision}`,
    createSessionWithFallback,
    postStatus: (phase, progress, message, adapter) => {
      statuses.push({ phase, progress, message, adapter });
    },
    transkunAssets: TEST_TRANSKUN_ASSETS,
    m2stAssets: TEST_M2ST_ASSETS,
    ...overrides,
  };

  const loader = createPianoModelLoader(deps);
  return {
    loader,
    deps,
    ort,
    ortCreate,
    wasmBinary,
    statuses,
    createSessionWithFallback,
    downloadBytes,
  };
}

describe('createPianoModelLoader', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('dispatches stage downloadBytes calls concurrently via Promise.all', async () => {
    const startedUrls: string[] = [];
    const gates = new Map<string, ReturnType<typeof deferred<Uint8Array>>>();

    const { loader } = createHarness({
      downloadBytes: vi.fn((url: string) => {
        startedUrls.push(url);
        const gate = deferred<Uint8Array>();
        gates.set(url, gate);
        return gate.promise;
      }),
    });

    const transkunPromise = loader.ensureTranskunLoaded();
    await vi.waitFor(() => {
      expect(startedUrls).toHaveLength(3);
    });

    // All three Transkun assets started before any resolved; M2ST not started yet
    expect(startedUrls.some((u) => u.includes('transkun_backbone'))).toBe(true);
    expect(startedUrls.some((u) => u.includes('transkun_scorer'))).toBe(true);
    expect(startedUrls.some((u) => u.includes('transkun_attrs'))).toBe(true);
    expect(startedUrls.some((u) => u.includes('m2st_'))).toBe(false);

    for (const gate of gates.values()) {
      gate.resolve(new Uint8Array(64));
    }
    await transkunPromise;

    const m2stPromise = loader.ensureM2stLoaded({ reportProgress: false });
    await vi.waitFor(() => {
      expect(startedUrls).toHaveLength(5);
    });

    // Both M2ST assets started concurrently before either resolved
    expect(startedUrls.slice(3).some((u) => u.includes('m2st_encoder'))).toBe(true);
    expect(startedUrls.slice(3).some((u) => u.includes('m2st_step'))).toBe(true);

    for (const [url, gate] of gates.entries()) {
      if (url.includes('m2st_')) gate.resolve(new Uint8Array(64));
    }
    await m2stPromise;
  });

  it('reports monotonic weighted progress even with interleaved or out-of-order callbacks', async () => {
    const progressHandlers = new Map<string, (loaded: number, total: number) => void>();
    const gates = new Map<string, ReturnType<typeof deferred<Uint8Array>>>();

    const { loader, statuses } = createHarness({
      downloadBytes: vi.fn((url: string, onProgress?: (loaded: number, total: number) => void) => {
        if (onProgress) progressHandlers.set(url, onProgress);
        const gate = deferred<Uint8Array>();
        gates.set(url, gate);
        return gate.promise;
      }),
    });

    const p = loader.ensureTranskunLoaded();
    await vi.waitFor(() => expect(gates.size).toBe(3));

    const bbUrl = [...gates.keys()].find((u) => u.includes('backbone'))!;
    const scUrl = [...gates.keys()].find((u) => u.includes('scorer'))!;
    const atUrl = [...gates.keys()].find((u) => u.includes('attrs'))!;

    progressHandlers.get(scUrl)?.(100, 100);
    progressHandlers.get(bbUrl)?.(500, 1000);
    // Out-of-order regression on bb should not decrease overall progress
    progressHandlers.get(bbUrl)?.(200, 1000);
    progressHandlers.get(atUrl)?.(50, 100);
    progressHandlers.get(bbUrl)?.(1000, 1000);
    progressHandlers.get(atUrl)?.(100, 100);

    for (const gate of gates.values()) gate.resolve(new Uint8Array(128));
    await p;

    const loadingProgresses = statuses.filter((s) => s.phase === 'loading').map((s) => s.progress);
    expect(loadingProgresses.length).toBeGreaterThan(3);
    for (let i = 1; i < loadingProgresses.length; i++) {
      expect(loadingProgresses[i]).toBeGreaterThanOrEqual(loadingProgresses[i - 1]);
    }
    expect(statuses.at(-1)?.phase).toBe('ready');
    expect(statuses.at(-1)?.progress).toBe(1);
  });

  it('compiles Transkun in order, forwards bbRes.ep === WebGPU to scorer, releases buffers after each compile, and retains wasmBinary until M2ST finishes', async () => {
    const retainedAtCompileStart: Array<{ stage: string; keys: string[]; bytes: number }> = [];
    const preferWebGpuCalls: boolean[] = [];

    const { ort, wasmBinary } = createMockOrt();
    let loaderRef!: ReturnType<typeof createPianoModelLoader>;

    const ortCreateSpy = vi.fn(async (bytes: Uint8Array) => {
      const stage = loaderRef.getRetainedBufferKeys().includes('me') ? 'me' : 'ms';
      retainedAtCompileStart.push({
        stage,
        keys: loaderRef.getRetainedBufferKeys(),
        bytes: loaderRef.getRetainedBufferBytes(),
      });
      // wasmBinary must still be present while M2ST sessions are compiling
      expect(ort.env.wasm.wasmBinary).toBe(wasmBinary);
      return { __bytesLen: bytes.byteLength, run: vi.fn() } as unknown as Ort.InferenceSession;
    });
    ort.InferenceSession.create = ortCreateSpy as unknown as typeof Ort.InferenceSession.create;

    const createSessionWithFallback = vi.fn(
      async (_ort: OrtModule, bytes: Uint8Array, preferWebGpu: boolean) => {
        preferWebGpuCalls.push(preferWebGpu);
        const keys = loaderRef.getRetainedBufferKeys();
        const stage = keys.includes('bb') ? 'bb' : keys.includes('sc') ? 'sc' : 'at';
        retainedAtCompileStart.push({
          stage,
          keys,
          bytes: loaderRef.getRetainedBufferBytes(),
        });
        expect(ort.env.wasm.wasmBinary).toBe(wasmBinary);
        return {
          session: {
            __bytesLen: bytes.byteLength,
            run: vi.fn(),
          } as unknown as Ort.InferenceSession,
          ep: (preferWebGpu ? 'WebGPU' : 'WASM') as 'WebGPU' | 'WASM',
        };
      },
    );

    loaderRef = createPianoModelLoader({
      initOrtRuntime: vi.fn(async () => ort),
      loadTranskunDsp: vi.fn(async () => makeFakeDsp()),
      loadM2stMeta: vi.fn(async () => makeFakeM2stMeta()),
      downloadBytes: vi.fn(async (url: string) => {
        if (url.includes('backbone')) return new Uint8Array(4600);
        if (url.includes('scorer')) return new Uint8Array(200);
        if (url.includes('attrs')) return new Uint8Array(400);
        return new Uint8Array(2400);
      }),
      resolveAssetUrl: (a) => `https://cdn.example${a.path}`,
      createSessionWithFallback,
      postStatus: vi.fn(),
      transkunAssets: TEST_TRANSKUN_ASSETS,
      m2stAssets: TEST_M2ST_ASSETS,
    });

    await loaderRef.ensureTranskunLoaded();

    // bb -> true (WebGPU), sc -> true (inherits bbRes.ep === 'WebGPU'), at -> false
    expect(preferWebGpuCalls).toEqual([true, true, false]);
    expect(loaderRef.getRetainedBufferKeys()).toEqual([]);
    expect(loaderRef.getRetainedBufferBytes()).toBe(0);
    // wasmBinary MUST remain retained after Transkun finishes so M2ST can still compile on WASM
    expect(ort.env.wasm.wasmBinary).toBe(wasmBinary);

    await loaderRef.ensureM2stLoaded({ reportProgress: false });

    expect(loaderRef.getRetainedBufferKeys()).toEqual([]);
    expect(loaderRef.getRetainedBufferBytes()).toBe(0);
    // Now cleared once m2stEncoder and m2stStep have finished compiling
    expect(ort.env.wasm.wasmBinary).toBeUndefined();

    // Verify each buffer slot was released immediately after its session compiled
    expect(retainedAtCompileStart).toEqual([
      { stage: 'bb', keys: ['bb', 'sc', 'at'], bytes: 5200 },
      { stage: 'sc', keys: ['sc', 'at'], bytes: 600 },
      { stage: 'at', keys: ['at'], bytes: 400 },
      { stage: 'me', keys: ['me', 'ms'], bytes: 4800 },
      { stage: 'ms', keys: ['ms'], bytes: 2400 },
    ]);
  });

  it('resets m2stLoadPromise on silent background failure without unhandled rejections and succeeds on retry', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);

    let m2stAttempts = 0;
    const onBackgroundM2stError = vi.fn();

    const { loader, statuses, ort, wasmBinary } = createHarness({
      onBackgroundM2stError,
      downloadBytes: vi.fn(async (url: string) => {
        if (url.includes('m2st_encoder')) {
          m2stAttempts++;
          if (m2stAttempts === 1) {
            throw new Error('offline network error');
          }
        }
        return new Uint8Array(128);
      }),
    });

    try {
      await loader.ensureTranskunLoaded();
      const statusCountAfterTranskun = statuses.length;
      expect(statuses.at(-1)?.phase).toBe('ready');

      await loader.warmM2stInBackground();
      await new Promise((r) => setTimeout(r, 10));

      expect(unhandled).toHaveLength(0);
      expect(onBackgroundM2stError).toHaveBeenCalledTimes(1);
      expect(loader.hasPendingM2stLoad()).toBe(false);
      expect(loader.getRetainedBufferBytes()).toBe(0);
      // Background failure must stay silent so modelStatus.phase remains 'ready'
      expect(statuses).toHaveLength(statusCountAfterTranskun);
      // wasmBinary must still be retained for the retry
      expect(ort.env.wasm.wasmBinary).toBe(wasmBinary);

      // Stage 2 retry succeeds
      await loader.ensureM2stLoaded({ reportProgress: false });
      expect(loader.getState().m2stEncoder).not.toBeNull();
      expect(loader.getState().m2stStep).not.toBeNull();
      expect(ort.env.wasm.wasmBinary).toBeUndefined();
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('ensureAllModelsLoaded awaits all five models before posting ready', async () => {
    const m2stGate = deferred<Uint8Array>();
    const { loader, statuses } = createHarness({
      downloadBytes: vi.fn(async (url: string) => {
        if (url.includes('m2st_')) return m2stGate.promise;
        return new Uint8Array(128);
      }),
    });

    const preloadPromise = loader.ensureAllModelsLoaded();
    await vi.waitFor(() => {
      expect(loader.getState().transkunAttrs).not.toBeNull();
    });

    // Transkun finished, but M2ST is still pending so ready must NOT be posted yet
    expect(statuses.some((s) => s.phase === 'ready')).toBe(false);

    m2stGate.resolve(new Uint8Array(128));
    await preloadPromise;

    expect(loader.getState().m2stEncoder).not.toBeNull();
    expect(loader.getState().m2stStep).not.toBeNull();
    expect(statuses.at(-1)?.phase).toBe('ready');
  });

  it('deterministic benchmark: parallel staged loading cuts time to live_ready and peak retained buffer bytes', async () => {
    const PER_ASSET_LATENCY_MS = 50;
    // Proportional to the 54 MB bundle weights (0.46, 0.02, 0.04, 0.24, 0.24)
    const ASSET_SIZES: Record<string, number> = {
      transkun_backbone: 24_840,
      transkun_scorer: 1_080,
      transkun_attrs: 2_160,
      m2st_encoder: 12_960,
      m2st_step: 12_960,
    };
    const sizeForUrl = (url: string) => {
      for (const [key, size] of Object.entries(ASSET_SIZES)) {
        if (url.includes(key)) return size;
      }
      return 1024;
    };

    const timedDownload = async (url: string) => {
      await new Promise((r) => setTimeout(r, PER_ASSET_LATENCY_MS));
      return new Uint8Array(sizeForUrl(url));
    };

    // --- Baseline (before): serial download of all 5 models, retaining all 5 raw buffers ---
    const allAssets = [...TEST_TRANSKUN_ASSETS, ...TEST_M2ST_ASSETS];
    const baselineStart = performance.now();
    const baselineBuffers: Record<string, Uint8Array> = {};
    let baselinePeakBytes = 0;
    for (const item of allAssets) {
      baselineBuffers[item.key] = await timedDownload(`https://cdn.example${item.asset.path}`);
      const currentBytes = Object.values(baselineBuffers).reduce((sum, b) => sum + b.byteLength, 0);
      baselinePeakBytes = Math.max(baselinePeakBytes, currentBytes);
    }
    const baselineTimeToLiveReadyMs = performance.now() - baselineStart;

    // --- After: parallel staged loader releasing each buffer right after compile ---
    let stagedPeakBytes = 0;
    let loaderRef!: ReturnType<typeof createPianoModelLoader>;
    const { ort } = createMockOrt();
    const origCreate = ort.InferenceSession.create;
    ort.InferenceSession.create = vi.fn(
      async (bytes: Uint8Array, opts?: Ort.InferenceSession.SessionOptions) => {
        stagedPeakBytes = Math.max(stagedPeakBytes, loaderRef.getRetainedBufferBytes());
        return origCreate(bytes, opts);
      },
    ) as unknown as typeof Ort.InferenceSession.create;

    loaderRef = createPianoModelLoader({
      initOrtRuntime: vi.fn(async () => ort),
      loadTranskunDsp: vi.fn(async () => makeFakeDsp()),
      loadM2stMeta: vi.fn(async () => makeFakeM2stMeta()),
      downloadBytes: vi.fn(timedDownload),
      resolveAssetUrl: (a) => `https://cdn.example${a.path}`,
      createSessionWithFallback: vi.fn(async (_ort, bytes, preferWebGpu) => {
        stagedPeakBytes = Math.max(stagedPeakBytes, loaderRef.getRetainedBufferBytes());
        return {
          session: {
            __bytesLen: bytes.byteLength,
            run: vi.fn(),
          } as unknown as Ort.InferenceSession,
          ep: (preferWebGpu ? 'WebGPU' : 'WASM') as 'WebGPU' | 'WASM',
        };
      }),
      postStatus: vi.fn(),
      transkunAssets: TEST_TRANSKUN_ASSETS,
      m2stAssets: TEST_M2ST_ASSETS,
    });

    const stagedStart = performance.now();
    await loaderRef.ensureTranskunLoaded();
    const stagedTimeToLiveReadyMs = performance.now() - stagedStart;

    // Warm M2ST in background and wait for completion to measure full-pipeline peak retained bytes
    await loaderRef.warmM2stInBackground();

    // Baseline downloads 5 models serially (~250ms); staged downloads 3 Transkun models in parallel (~50ms)
    expect(baselineTimeToLiveReadyMs).toBeGreaterThanOrEqual(220);
    expect(stagedTimeToLiveReadyMs).toBeLessThan(baselineTimeToLiveReadyMs * 0.5);

    // Baseline retains all 54,000 bytes; staged peaks at Transkun stage (28,080 bytes = 52%)
    expect(baselinePeakBytes).toBe(54_000);
    expect(stagedPeakBytes).toBe(28_080);
    expect(stagedPeakBytes).toBeLessThan(baselinePeakBytes);
  });
});

describe('pianoTranscribe.worker staged message lifecycle', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('onnxruntime-web');
    vi.doUnmock('@/engine/download');
    vi.doUnmock('@/engine/assetPacks');
    vi.doUnmock('@/engine/assetRelease');
    vi.unstubAllGlobals();
  });

  async function bootWorker(opts: {
    downloadBytes: (
      url: string,
      onProgress?: (loaded: number, total: number) => void,
    ) => Promise<Uint8Array>;
  }) {
    const posted: Array<Record<string, unknown>> = [];
    const fakeSelf: {
      postMessage: (msg: Record<string, unknown>) => void;
      onmessage: ((e: MessageEvent) => Promise<void> | void) | null;
    } = {
      postMessage: (msg) => {
        posted.push(msg);
      },
      onmessage: null,
    };

    vi.stubGlobal('self', fakeSelf);
    vi.stubGlobal('location', { origin: 'https://opuslin.test', href: 'https://opuslin.test/' });

    const { ort } = createMockOrt();

    vi.doMock('onnxruntime-web', () => ort);
    vi.doMock('@/engine/download', () => ({
      downloadBytes: opts.downloadBytes,
    }));
    vi.doMock('@/engine/assetPacks', () => ({
      ortWasmPath: '/ort/ort-wasm.wasm',
      packedAsset: vi.fn(async () => null),
      unpackAsset: vi.fn(),
    }));
    vi.doMock('@/engine/assetRelease', () => ({
      pianoTranscriberRelease: {
        transkun: {
          backbone: TEST_TRANSKUN_ASSETS[0].asset,
          scorer: TEST_TRANSKUN_ASSETS[1].asset,
          attrs: TEST_TRANSKUN_ASSETS[2].asset,
          dsp: async () => ({
            default: {
              fs: 44100,
              hopSize: 1024,
              nFrames: 689,
              nMels: 229,
              nChannels: 1,
              segmentSizeInSecond: 16,
              segmentHopSizeInSecond: 8,
              targetMidiPitch: [60, 62],
              filterBank: [[0]],
              window: [0],
            },
          }),
        },
        m2st: {
          encoder: TEST_M2ST_ASSETS[0].asset,
          step: TEST_M2ST_ASSETS[1].asset,
          meta: async () => ({ default: makeFakeM2stMeta() }),
        },
      },
      releaseUrl: (asset: { path: string; revision: string }) =>
        `https://opuslin.test${asset.path}?rev=${asset.revision}`,
    }));
    vi.doMock('@/engine/transcription/transkunDsp', () => ({
      buildTranskunDspTables: () => makeFakeDsp(),
      computeTranskunMelChunk: vi.fn(),
    }));

    await import('@/engine/transcription/pianoTranscribe.worker');
    expect(fakeSelf.onmessage).toBeTypeOf('function');

    const send = (data: Record<string, unknown>) =>
      Promise.resolve(fakeSelf.onmessage!({ data } as MessageEvent));

    return { send, posted, ort };
  }

  it('live_start posts live_ready before M2ST resolves and keeps model_status ready during background warmup', async () => {
    const m2stEncoderGate = deferred<Uint8Array>();
    const m2stStepGate = deferred<Uint8Array>();

    const { send, posted } = await bootWorker({
      downloadBytes: vi.fn(async (url: string) => {
        if (url.includes('m2st_encoder')) return m2stEncoderGate.promise;
        if (url.includes('m2st_step')) return m2stStepGate.promise;
        return new Uint8Array(64);
      }),
    });

    await send({ type: 'live_start', bpm: 120, timeSigNum: 4, timeSigDen: 4, title: 'Live Test' });

    // live_ready was posted even though M2ST gates are still unresolved
    expect(posted.some((m) => m.type === 'live_ready')).toBe(true);
    const statusBeforeM2st = posted.filter((m) => m.type === 'model_status');
    expect(statusBeforeM2st.at(-1)?.phase).toBe('ready');

    // Resolve M2ST background load and confirm no loading/error status messages were emitted
    m2stEncoderGate.resolve(new Uint8Array(64));
    m2stStepGate.resolve(new Uint8Array(64));
    await new Promise((r) => setTimeout(r, 15));

    const statusAfterM2st = posted.filter((m) => m.type === 'model_status');
    expect(statusAfterM2st).toHaveLength(statusBeforeM2st.length);
  });

  it('preload awaits all five models before posting ready', async () => {
    const m2stGate = deferred<Uint8Array>();

    const { send, posted } = await bootWorker({
      downloadBytes: vi.fn(async (url: string) => {
        if (url.includes('m2st_')) return m2stGate.promise;
        return new Uint8Array(64);
      }),
    });

    const preloadDone = send({ type: 'preload' });
    await new Promise((r) => setTimeout(r, 15));

    // Must NOT post ready until M2ST finishes
    expect(posted.some((m) => m.type === 'model_status' && m.phase === 'ready')).toBe(false);

    m2stGate.resolve(new Uint8Array(64));
    await preloadDone;

    const statuses = posted.filter((m) => m.type === 'model_status');
    expect(statuses.at(-1)?.phase).toBe('ready');
  });

  it('abort during live_start loading cancels live_ready without corrupting shared loader promises', async () => {
    const bbGate = deferred<Uint8Array>();

    const { send, posted } = await bootWorker({
      downloadBytes: vi.fn(async (url: string) => {
        if (url.includes('transkun_backbone')) return bbGate.promise;
        return new Uint8Array(64);
      }),
    });

    const firstLive = send({ type: 'live_start', bpm: 120, timeSigNum: 4, timeSigDen: 4 });
    await new Promise((r) => setTimeout(r, 10));

    // Abort while Transkun is still downloading
    await send({ type: 'abort' });
    bbGate.resolve(new Uint8Array(64));
    await firstLive;

    // First job must NOT post live_ready
    expect(posted.some((m) => m.type === 'live_ready')).toBe(false);

    // Subsequent live_start reuses the loaded Transkun models cleanly and posts live_ready
    await send({ type: 'live_start', bpm: 120, timeSigNum: 4, timeSigDen: 4 });
    expect(posted.filter((m) => m.type === 'live_ready')).toHaveLength(1);
  });
});
