import type * as Ort from 'onnxruntime-web';
import type { TranskunDspTables } from './transkunDsp';
import type { M2STMeta } from './m2stMusicXml';

export type OrtModule = typeof Ort;
export type ModelStatusPhase = 'idle' | 'loading' | 'ready' | 'error';

export interface AssetDescriptor {
  path: string;
  revision: string;
}

export interface StageAssetSpec<K extends string = string> {
  key: K;
  label: string;
  asset: AssetDescriptor;
  weight: number;
}

export type TranskunAssetKey = 'bb' | 'sc' | 'at';
export type M2stAssetKey = 'me' | 'ms';

export type PostStatusFn = (
  phase: ModelStatusPhase,
  progress: number,
  message: string,
  adapter?: string,
) => void;

export interface PianoModelLoaderDeps {
  initOrtRuntime: () => Promise<OrtModule>;
  loadTranskunDsp: () => Promise<TranskunDspTables>;
  loadM2stMeta: () => Promise<M2STMeta>;
  downloadBytes: (
    url: string,
    onProgress?: (loaded: number, total: number) => void,
  ) => Promise<Uint8Array>;
  resolveAssetUrl: (asset: AssetDescriptor) => string;
  createSessionWithFallback: (
    ort: OrtModule,
    bytes: Uint8Array,
    preferWebGpu: boolean,
  ) => Promise<{ session: Ort.InferenceSession; ep: 'WebGPU' | 'WASM' }>;
  postStatus: PostStatusFn;
  transkunAssets: readonly [StageAssetSpec<'bb'>, StageAssetSpec<'sc'>, StageAssetSpec<'at'>];
  m2stAssets: readonly [StageAssetSpec<'me'>, StageAssetSpec<'ms'>];
  onBackgroundM2stError?: (err: unknown) => void;
}

export interface StageLoadOptions {
  reportProgress?: boolean;
  emitReady?: boolean;
  initProgress?: number;
  downloadStart?: number;
  downloadEnd?: number;
  compileProgress?: number;
}

export interface PianoModelState {
  ortMod: OrtModule | null;
  dspTables: TranskunDspTables | null;
  m2stMeta: M2STMeta | null;
  transkunBackbone: Ort.InferenceSession | null;
  transkunScorer: Ort.InferenceSession | null;
  transkunAttrs: Ort.InferenceSession | null;
  m2stEncoder: Ort.InferenceSession | null;
  m2stStep: Ort.InferenceSession | null;
  transkunBackend: 'WebGPU' | 'WASM';
  activeAdapterLabel: string;
}

export interface PianoModelLoader {
  ensureTranskunLoaded(opts?: StageLoadOptions): Promise<void>;
  ensureM2stLoaded(opts?: StageLoadOptions): Promise<void>;
  ensureAllModelsLoaded(): Promise<void>;
  warmM2stInBackground(): Promise<void>;
  getState(): Readonly<PianoModelState>;
  getRetainedBufferBytes(): number;
  getRetainedBufferKeys(): string[];
  hasPendingM2stLoad(): boolean;
}

export function createPianoModelLoader(deps: PianoModelLoaderDeps): PianoModelLoader {
  const state: PianoModelState = {
    ortMod: null,
    dspTables: null,
    m2stMeta: null,
    transkunBackbone: null,
    transkunScorer: null,
    transkunAttrs: null,
    m2stEncoder: null,
    m2stStep: null,
    transkunBackend: 'WASM',
    activeAdapterLabel: 'Transkun + M2ST (WASM)',
  };

  let transkunLoadPromise: Promise<void> | null = null;
  let transkunLoadEmitsReady = false;
  let m2stLoadPromise: Promise<void> | null = null;
  let m2stLoadReportsProgress = false;
  let allLoadPromise: Promise<void> | null = null;

  const retainedBuffers = new Map<string, Uint8Array>();

  const isTranskunReady = () =>
    Boolean(
      state.transkunBackbone &&
        state.transkunScorer &&
        state.transkunAttrs &&
        state.dspTables &&
        state.ortMod,
    );

  const isM2stReady = () =>
    Boolean(state.m2stEncoder && state.m2stStep && state.m2stMeta && state.ortMod);

  function maybeReleaseWasmBinary(ort: OrtModule) {
    if (
      state.transkunBackbone &&
      state.transkunScorer &&
      state.transkunAttrs &&
      state.m2stEncoder &&
      state.m2stStep
    ) {
      ort.env.wasm.wasmBinary = undefined;
    }
  }

  async function downloadStageAssets<K extends string>(
    assets: readonly StageAssetSpec<K>[],
    opts: {
      reportProgress: boolean;
      downloadStart: number;
      downloadEnd: number;
      initialMaxProgress: number;
    },
  ): Promise<{ buffers: Partial<Record<K, Uint8Array>>; maxProgress: number }> {
    const buffers: Partial<Record<K, Uint8Array>> = {};
    const totalWeight = assets.reduce((sum, item) => sum + item.weight, 0) || 1;
    const dlSpan = Math.max(0, opts.downloadEnd - opts.downloadStart);
    const progressByKey = new Map<K, number>();
    for (const item of assets) {
      progressByKey.set(item.key, 0);
    }

    let maxProgress = opts.initialMaxProgress;

    const computeWeightedProgress = () => {
      let weighted = 0;
      for (const item of assets) {
        weighted += (item.weight / totalWeight) * (progressByKey.get(item.key) ?? 0);
      }
      return opts.downloadStart + dlSpan * weighted;
    };

    try {
      await Promise.all(
        assets.map(async (item) => {
          const url = deps.resolveAssetUrl(item.asset);
          const bytes = await deps.downloadBytes(url, (loaded, total) => {
            if (!opts.reportProgress) return;
            const frac = total > 0 ? Math.min(1, Math.max(0, loaded / total)) : 0;
            const prev = progressByKey.get(item.key) ?? 0;
            if (frac > prev) {
              progressByKey.set(item.key, frac);
            }
            const pct = Math.max(maxProgress, computeWeightedProgress());
            maxProgress = pct;
            deps.postStatus(
              'loading',
              pct,
              `加载 ${item.label} · ${(loaded / 1e6).toFixed(1)} / ${(Math.max(loaded, total) / 1e6).toFixed(1)} MB`,
            );
          });
          progressByKey.set(item.key, 1);
          buffers[item.key] = bytes;
          retainedBuffers.set(item.key, bytes);
        }),
      );
      return { buffers, maxProgress };
    } catch (err) {
      for (const item of assets) {
        buffers[item.key] = undefined;
        retainedBuffers.delete(item.key);
      }
      throw err;
    }
  }

  async function ensureTranskunLoaded(opts?: StageLoadOptions): Promise<void> {
    const reportProgress = opts?.reportProgress ?? true;
    const emitReady = opts?.emitReady ?? reportProgress;

    if (isTranskunReady()) {
      if (emitReady) {
        deps.postStatus('ready', 1, '纯钢琴专用引擎已就绪', state.activeAdapterLabel);
      }
      return;
    }

    if (transkunLoadPromise) {
      await transkunLoadPromise;
      if (emitReady && !transkunLoadEmitsReady && isTranskunReady()) {
        deps.postStatus('ready', 1, '纯钢琴专用引擎已就绪', state.activeAdapterLabel);
      }
      return;
    }

    const initProgress = opts?.initProgress ?? 0.01;
    const downloadStart = opts?.downloadStart ?? 0.02;
    const downloadEnd = opts?.downloadEnd ?? 0.86;
    const compileProgress = opts?.compileProgress ?? 0.9;

    transkunLoadEmitsReady = emitReady;
    transkunLoadPromise = (async () => {
      try {
        if (reportProgress) {
          deps.postStatus('loading', initProgress, '正在初始化纯钢琴推理运行时…');
        }
        const [ort, dspTables] = await Promise.all([deps.initOrtRuntime(), deps.loadTranskunDsp()]);
        state.ortMod = ort;
        state.dspTables = dspTables;

        const { buffers, maxProgress } = await downloadStageAssets(deps.transkunAssets, {
          reportProgress,
          downloadStart,
          downloadEnd,
          initialMaxProgress: reportProgress ? initProgress : 0,
        });

        try {
          if (reportProgress) {
            deps.postStatus(
              'loading',
              Math.max(maxProgress, compileProgress),
              '正在编译纯钢琴识别模型 (Transkun)…',
            );
          }

          const bbRes = await deps.createSessionWithFallback(ort, buffers.bb!, true);
          state.transkunBackbone = bbRes.session;
          state.transkunBackend = bbRes.ep;
          buffers.bb = undefined;
          retainedBuffers.delete('bb');

          const scRes = await deps.createSessionWithFallback(
            ort,
            buffers.sc!,
            bbRes.ep === 'WebGPU',
          );
          state.transkunScorer = scRes.session;
          buffers.sc = undefined;
          retainedBuffers.delete('sc');

          const atRes = await deps.createSessionWithFallback(ort, buffers.at!, false);
          state.transkunAttrs = atRes.session;
          buffers.at = undefined;
          retainedBuffers.delete('at');
        } finally {
          buffers.bb = undefined;
          buffers.sc = undefined;
          buffers.at = undefined;
          retainedBuffers.delete('bb');
          retainedBuffers.delete('sc');
          retainedBuffers.delete('at');
        }

        state.activeAdapterLabel = `Transkun (${state.transkunBackend}) + M2ST (WASM)`;
        maybeReleaseWasmBinary(ort);

        if (emitReady) {
          deps.postStatus('ready', 1, '纯钢琴专用引擎已就绪', state.activeAdapterLabel);
        }
      } catch (err) {
        transkunLoadPromise = null;
        transkunLoadEmitsReady = false;
        if (reportProgress) {
          const msg = err instanceof Error ? err.message : String(err);
          deps.postStatus('error', 0, msg);
        }
        throw err;
      }
    })();

    return transkunLoadPromise;
  }

  async function ensureM2stLoaded(opts?: StageLoadOptions): Promise<void> {
    const reportProgress = opts?.reportProgress ?? false;
    const emitReady = opts?.emitReady ?? false;

    if (isM2stReady()) {
      if (emitReady) {
        deps.postStatus('ready', 1, '纯钢琴专用引擎已就绪', state.activeAdapterLabel);
      }
      return;
    }

    if (m2stLoadPromise) {
      const existingReported = m2stLoadReportsProgress;
      try {
        await m2stLoadPromise;
      } catch (err) {
        if (reportProgress && !existingReported) {
          const msg = err instanceof Error ? err.message : String(err);
          deps.postStatus('error', 0, msg);
        }
        throw err;
      }
      if (emitReady && isM2stReady()) {
        deps.postStatus('ready', 1, '纯钢琴专用引擎已就绪', state.activeAdapterLabel);
      }
      return;
    }

    const downloadStart = opts?.downloadStart ?? 0.5;
    const downloadEnd = opts?.downloadEnd ?? 0.9;
    const compileProgress = opts?.compileProgress ?? 0.94;

    m2stLoadReportsProgress = reportProgress;
    m2stLoadPromise = (async () => {
      try {
        const [ort, m2stMeta] = await Promise.all([deps.initOrtRuntime(), deps.loadM2stMeta()]);
        state.ortMod = ort;
        state.m2stMeta = m2stMeta;

        const { buffers, maxProgress } = await downloadStageAssets(deps.m2stAssets, {
          reportProgress,
          downloadStart,
          downloadEnd,
          initialMaxProgress: reportProgress ? downloadStart : 0,
        });

        try {
          if (reportProgress) {
            deps.postStatus(
              'loading',
              Math.max(maxProgress, compileProgress),
              '正在编译 AI 打谱模型 (MIDI2ScoreTransformer)…',
            );
          }

          state.m2stEncoder = await ort.InferenceSession.create(buffers.me!, {
            executionProviders: ['wasm'],
          });
          buffers.me = undefined;
          retainedBuffers.delete('me');

          state.m2stStep = await ort.InferenceSession.create(buffers.ms!, {
            executionProviders: ['wasm'],
          });
          buffers.ms = undefined;
          retainedBuffers.delete('ms');
        } finally {
          buffers.me = undefined;
          buffers.ms = undefined;
          retainedBuffers.delete('me');
          retainedBuffers.delete('ms');
        }

        // Release cached wasm binary reference only after M2ST sessions are also constructed
        maybeReleaseWasmBinary(ort);

        if (emitReady) {
          deps.postStatus('ready', 1, '纯钢琴专用引擎已就绪', state.activeAdapterLabel);
        }
      } catch (err) {
        m2stLoadPromise = null;
        const reported = m2stLoadReportsProgress;
        m2stLoadReportsProgress = false;
        if (reported) {
          const msg = err instanceof Error ? err.message : String(err);
          deps.postStatus('error', 0, msg);
        }
        throw err;
      }
    })();

    return m2stLoadPromise;
  }

  async function ensureAllModelsLoaded(): Promise<void> {
    if (isTranskunReady() && isM2stReady()) {
      deps.postStatus('ready', 1, '纯钢琴专用引擎已就绪', state.activeAdapterLabel);
      return;
    }
    if (allLoadPromise) return allLoadPromise;

    allLoadPromise = (async () => {
      try {
        await ensureTranskunLoaded({
          reportProgress: true,
          emitReady: false,
          initProgress: 0.01,
          downloadStart: 0.02,
          downloadEnd: 0.46,
          compileProgress: 0.48,
        });
        await ensureM2stLoaded({
          reportProgress: true,
          emitReady: false,
          downloadStart: 0.5,
          downloadEnd: 0.9,
          compileProgress: 0.94,
        });
        deps.postStatus('ready', 1, '纯钢琴专用引擎已就绪', state.activeAdapterLabel);
      } finally {
        allLoadPromise = null;
      }
    })();

    return allLoadPromise;
  }

  function warmM2stInBackground(): Promise<void> {
    return ensureM2stLoaded({ reportProgress: false, emitReady: false }).catch((err) => {
      deps.onBackgroundM2stError?.(err);
    });
  }

  return {
    ensureTranskunLoaded,
    ensureM2stLoaded,
    ensureAllModelsLoaded,
    warmM2stInBackground,
    getState: () => state,
    getRetainedBufferBytes: () => {
      let total = 0;
      for (const buf of retainedBuffers.values()) {
        total += buf.byteLength;
      }
      return total;
    },
    getRetainedBufferKeys: () => Array.from(retainedBuffers.keys()),
    hasPendingM2stLoad: () => m2stLoadPromise !== null,
  };
}
