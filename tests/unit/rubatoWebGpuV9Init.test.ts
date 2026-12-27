import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OPUSLIN_V9_BAR_TARGET_DIM,
  OPUSLIN_V9_ENC_DIM,
  OPUSLIN_V9_MACRO_COND_DIM,
  OPUSLIN_V9_MACRO_DIM,
  OPUSLIN_V9_NUM_STYLES,
  OPUSLIN_V9_PHRASE_COND_DIM,
  OPUSLIN_V9_PHRASE_DIM,
  OPUSLIN_V9_PHRASE_TARGET_DIM,
  OPUSLIN_V9_STYLE_DIM,
} from '../../src/engine/performance/opuslinPerformerV9';
import { MAGIC_ORV9, RubatoWebGpuEngineV9 } from '../../src/engine/performance/rubatoWebGpuV9';

function buildMinimalOrv9Blob(): Uint8Array {
  const tensors: Record<
    string,
    { off: number; len: number; dtype: 'f32' | 'i8'; shape: number[]; k_pad?: number }
  > = {};
  let dataBytes = 0;

  const addF32 = (name: string, shape: number[]) => {
    const count = shape.reduce((a, b) => a * b, 1);
    const len = count * 4;
    tensors[name] = { off: dataBytes, len, dtype: 'f32', shape };
    dataBytes += len;
  };
  const addLinF32 = (prefix: string, n: number, k: number) => {
    addF32(`${prefix}.w`, [n, k]);
    addF32(`${prefix}.b`, [n]);
  };
  const addLinW8 = (prefix: string, n: number, k: number) => {
    const len = n * k;
    tensors[`${prefix}.w`] = { off: dataBytes, len, dtype: 'i8', shape: [n, k], k_pad: k };
    dataBytes += (len + 3) & ~3;
    addF32(`${prefix}.s`, [n]);
    addF32(`${prefix}.b`, [n]);
  };

  addF32('style.protos', [OPUSLIN_V9_NUM_STYLES, OPUSLIN_V9_STYLE_DIM]);

  addLinF32('m.s0', OPUSLIN_V9_MACRO_COND_DIM, OPUSLIN_V9_STYLE_DIM);
  addLinF32('m.s1', OPUSLIN_V9_MACRO_COND_DIM, OPUSLIN_V9_MACRO_COND_DIM);
  addF32('m.lemb', [1, OPUSLIN_V9_MACRO_COND_DIM]);
  addLinF32('m.sbias', OPUSLIN_V9_BAR_TARGET_DIM, OPUSLIN_V9_MACRO_COND_DIM);
  addLinF32('m.tb0', 16, OPUSLIN_V9_MACRO_COND_DIM);
  addLinF32('m.tb1', 1, 16);

  addLinF32('p.s0', OPUSLIN_V9_PHRASE_COND_DIM, OPUSLIN_V9_STYLE_DIM);
  addLinF32('p.s1', OPUSLIN_V9_PHRASE_COND_DIM, OPUSLIN_V9_PHRASE_COND_DIM);
  addF32('p.lemb', [1, OPUSLIN_V9_PHRASE_COND_DIM]);
  addLinF32('p.sbias', OPUSLIN_V9_PHRASE_TARGET_DIM, OPUSLIN_V9_PHRASE_COND_DIM);

  addLinF32('e.s0', OPUSLIN_V9_ENC_DIM, OPUSLIN_V9_STYLE_DIM);
  addLinF32('e.s1', OPUSLIN_V9_ENC_DIM, OPUSLIN_V9_ENC_DIM);
  addF32('e.lemb', [1, OPUSLIN_V9_ENC_DIM]);
  addLinF32('e.sbias', OPUSLIN_V9_ENC_DIM, OPUSLIN_V9_ENC_DIM);

  addF32('f.tfreqs', [16]);
  addLinF32('f.temlp0', 32, 32);
  addLinF32('f.temlp1', 32, 32);
  addLinF32('f.tmlp0', 32, 32);
  addLinF32('f.tmlp1', 32, 32);
  addLinF32('f.smlp0', 32, OPUSLIN_V9_STYLE_DIM);
  addLinF32('f.smlp1', 32, 32);
  addLinF32('f.cmlp0', 32, 32);
  addLinF32('f.cmlp1', 32, 32);
  addLinW8('f.fada', 64, 32);

  const header = {
    config: {
      version: 9,
      feature_dim: 144,
      bar_feature_dim: 96,
      target_dim: 12,
      bar_target_dim: OPUSLIN_V9_BAR_TARGET_DIM,
      phrase_target_dim: OPUSLIN_V9_PHRASE_TARGET_DIM,
      style_dim: OPUSLIN_V9_STYLE_DIM,
      num_graph_edges: 8,
      num_bar_graph_edges: 2,
      d_macro: OPUSLIN_V9_MACRO_DIM,
      macro_cond_dim: OPUSLIN_V9_MACRO_COND_DIM,
      macro_pre_layers: 0,
      macro_core_layers: 0,
      macro_coda_layers: 0,
      macro_max_loops: 1,
      macro_default_loops: 1,
      macro_gate_rank: 8,
      macro_heads: 4,
      macro_pre_kernels: [],
      macro_core_kernels: [],
      macro_coda_kernels: [],
      d_phrase: OPUSLIN_V9_PHRASE_DIM,
      phrase_cond_dim: OPUSLIN_V9_PHRASE_COND_DIM,
      phrase_pre_layers: 0,
      phrase_core_layers: 0,
      phrase_coda_layers: 0,
      phrase_max_loops: 1,
      phrase_default_loops: 1,
      phrase_gate_rank: 8,
      phrase_heads: 4,
      d_model: OPUSLIN_V9_ENC_DIM,
      enc_pre_layers: 0,
      enc_core_layers: 0,
      enc_coda_layers: 0,
      enc_max_loops: 1,
      enc_default_loops: 1,
      enc_gate_rank: 8,
      enc_heads: 8,
      enc_pre_kernels: [],
      enc_core_kernels: [],
      enc_coda_kernels: [],
      flow_layers: 0,
      flow_heads: 8,
      flow_kernels: [],
      flow_steps: 4,
      has_critic: false,
      critic_in_dim: 176,
      d_critic: 128,
      critic_pre_layers: 0,
      critic_core_layers: 0,
      critic_coda_layers: 0,
      critic_max_loops: 1,
      critic_default_loops: 1,
      critic_gate_rank: 8,
      critic_heads: 4,
    },
    tensors,
  };

  const headerBytes = new TextEncoder().encode(JSON.stringify(header));
  const dataOffset = (16 + headerBytes.byteLength + 15) & ~15;
  const totalBytes = dataOffset + ((dataBytes + 15) & ~15);
  const blob = new Uint8Array(totalBytes);
  const dv = new DataView(blob.buffer);
  dv.setUint32(0, MAGIC_ORV9, true);
  dv.setUint32(4, 9, true);
  dv.setUint32(8, headerBytes.byteLength, true);
  dv.setUint32(12, dataOffset, true);
  blob.set(headerBytes, 16);
  return blob;
}

function installWebGpuGlobals() {
  vi.stubGlobal('GPUBufferUsage', {
    MAP_READ: 0x0001,
    COPY_SRC: 0x0004,
    COPY_DST: 0x0008,
    UNIFORM: 0x0040,
    STORAGE: 0x0080,
  });
  vi.stubGlobal('GPUShaderStage', {
    COMPUTE: 0x0004,
  });
}

function createMockWebGpuDevice(options?: {
  createComputePipelineAsync?: ReturnType<typeof vi.fn>;
  popErrorScope?: ReturnType<typeof vi.fn>;
}) {
  const buffers: Array<{ destroy: ReturnType<typeof vi.fn> }> = [];
  const pushedScopes: string[] = [];
  const poppedScopes: number[] = [];
  const createComputePipeline = vi.fn(() => ({ label: 'sync-pipe' }));
  const createComputePipelineAsync =
    options?.createComputePipelineAsync ?? vi.fn(async () => ({ label: 'async-pipe' }));
  const popErrorScope =
    options?.popErrorScope ??
    vi.fn(async () => {
      poppedScopes.push(Date.now());
      return null;
    });
  const destroyDevice = vi.fn();

  const device = {
    limits: {
      maxStorageBufferBindingSize: 256 * 1024 * 1024,
      maxBufferSize: 512 * 1024 * 1024,
      maxComputeInvocationsPerWorkgroup: 256,
      maxComputeWorkgroupStorageSize: 32768,
    },
    lost: new Promise<never>(() => {}),
    queue: { writeBuffer: vi.fn() },
    createBuffer: vi.fn(() => {
      const buf = { destroy: vi.fn() };
      buffers.push(buf);
      return buf;
    }),
    createBindGroupLayout: vi.fn(() => ({ label: 'bgl' })),
    createPipelineLayout: vi.fn(() => ({ label: 'layout' })),
    createShaderModule: vi.fn(({ code }: { code: string }) => ({ code })),
    createBindGroup: vi.fn(() => ({ label: 'bg' })),
    createComputePipeline,
    createComputePipelineAsync,
    pushErrorScope: vi.fn((filter: string) => {
      pushedScopes.push(filter);
    }),
    popErrorScope,
    destroy: destroyDevice,
  };

  const adapter = {
    features: new Set<string>(['shader-f16']),
    limits: device.limits,
    requestDevice: vi.fn(async () => device),
  };

  const gpu = {
    requestAdapter: vi.fn(async () => adapter),
  };

  vi.stubGlobal('navigator', {
    gpu,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    maxTouchPoints: 0,
    deviceMemory: 8,
  });

  return {
    device,
    buffers,
    pushedScopes,
    poppedScopes,
    createComputePipeline,
    createComputePipelineAsync,
    popErrorScope,
    destroyDevice,
  };
}

describe('RubatoWebGpuEngineV9 parallel pipeline compilation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('compiles all 8 compute pipelines concurrently via createComputePipelineAsync with zero sync calls', async () => {
    installWebGpuGlobals();
    const deferred: Array<() => void> = [];
    const createComputePipelineAsync = vi.fn(
      () =>
        new Promise<{ label: string }>((resolve) => {
          deferred.push(() => resolve({ label: `pipe-${deferred.length}` }));
        }),
    );
    const mock = createMockWebGpuDevice({ createComputePipelineAsync });
    const blob = buildMinimalOrv9Blob();

    const createPromise = RubatoWebGpuEngineV9.create(blob);
    // Allow adapter/device microtasks to run and launch all 8 pipeline compilations.
    await vi.waitFor(() => {
      expect(createComputePipelineAsync).toHaveBeenCalledTimes(8);
    });

    // All 8 async pipeline compilations must be in flight simultaneously before any resolves.
    expect(deferred).toHaveLength(8);
    expect(mock.createComputePipeline).not.toHaveBeenCalled();
    expect(mock.pushedScopes).toEqual(['validation', 'out-of-memory']);
    expect(mock.popErrorScope).not.toHaveBeenCalled();

    for (const resolve of deferred) resolve();
    const engine = await createPromise;

    expect(mock.popErrorScope).toHaveBeenCalledTimes(2);
    expect(mock.buffers).toHaveLength(4);
    engine.dispose();
    expect(mock.buffers.every((b) => b.destroy.mock.calls.length === 1)).toBe(true);
    expect(mock.destroyDevice).toHaveBeenCalledTimes(1);
  });

  it('disposes all allocated buffers and pops error scopes if any async pipeline fails', async () => {
    installWebGpuGlobals();
    let callIdx = 0;
    const createComputePipelineAsync = vi.fn(async () => {
      callIdx++;
      if (callIdx === 4) {
        throw new Error('WGSL compilation failed for flash attention');
      }
      return { label: `pipe-${callIdx}` };
    });
    const mock = createMockWebGpuDevice({ createComputePipelineAsync });
    const blob = buildMinimalOrv9Blob();

    await expect(RubatoWebGpuEngineV9.create(blob)).rejects.toThrow(
      'WGSL compilation failed for flash attention',
    );

    expect(createComputePipelineAsync).toHaveBeenCalledTimes(8);
    expect(mock.popErrorScope).toHaveBeenCalledTimes(2);
    expect(mock.buffers).toHaveLength(4);
    for (const buf of mock.buffers) {
      expect(buf.destroy).toHaveBeenCalledTimes(1);
    }
    expect(mock.destroyDevice).toHaveBeenCalledTimes(1);
  });

  it('disposes allocated buffers and throws when validation or OOM error scope reports an error', async () => {
    installWebGpuGlobals();
    const popErrorScope = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ message: 'Invalid storage binding' });
    const mock = createMockWebGpuDevice({ popErrorScope });
    const blob = buildMinimalOrv9Blob();

    await expect(RubatoWebGpuEngineV9.create(blob)).rejects.toThrow(
      'WebGPU v9 init failed: Invalid storage binding',
    );

    expect(mock.buffers).toHaveLength(4);
    for (const buf of mock.buffers) {
      expect(buf.destroy).toHaveBeenCalledTimes(1);
    }
    expect(mock.destroyDevice).toHaveBeenCalledTimes(1);
  });

  it('achieves parallel wall-clock speedup over sequential compilation of 8 pipelines', async () => {
    installWebGpuGlobals();
    const perPipelineMs = 20;
    const createComputePipelineAsync = vi.fn(
      () =>
        new Promise<{ label: string }>((resolve) =>
          setTimeout(() => resolve({ label: 'pipe' }), perPipelineMs),
        ),
    );
    createMockWebGpuDevice({ createComputePipelineAsync });
    const blob = buildMinimalOrv9Blob();

    const t0 = performance.now();
    const engine = await RubatoWebGpuEngineV9.create(blob);
    const elapsedMs = performance.now() - t0;
    engine.dispose();

    // Sequential compilation of 8 x 20ms pipelines would take >= 160ms; parallel should finish well under 100ms.
    expect(elapsedMs).toBeLessThan(perPipelineMs * 5);
  });
});

interface LoopedLayerStepView {
  prefix: string;
  kernel: number;
  gated: boolean;
  filmOff: number;
  loopIdx: number;
  saveH0After: boolean;
  anchorBeforeLoop: number;
}

interface RubatoWebGpuEngineV9Internals {
  cfg: Record<string, unknown>;
  arena: {
    OFF_X: number;
    OFF_H: number;
    OFF_H0: number;
    OFF_D0: number;
    OFF_LOOP_INJ: number;
    OFF_T1: number;
    OFF_T2: number;
    OFF_FILM_CRIT: number;
  };
  u32Off: (name: string) => number;
  dispW8: (...args: unknown[]) => void;
  dispLN: (...args: unknown[]) => void;
  dispF32: (...args: unknown[]) => void;
  dispUtil: (...args: unknown[]) => void;
  encodeAnchorGate: (...args: unknown[]) => void;
  encodeConformerBlock: (...args: unknown[]) => void;
  encodeSaveAnchorH0: (...args: unknown[]) => void;
  buildEncLayerPlan: (eFilmBaseOff: number, encLoops: number) => LoopedLayerStepView[];
  encodeEncoderPlanStep: (
    pass: GPUComputePassEncoder,
    L: number,
    step: LoopedLayerStepView,
  ) => void;
  buildCriticLayerPlan: () => LoopedLayerStepView[];
  encodeCriticPlanStep: (
    pass: GPUComputePassEncoder,
    L: number,
    B: number,
    step: LoopedLayerStepView,
  ) => void;
  encodeMacroPass: (
    pass: GPUComputePassEncoder,
    M: number,
    filmBaseOff: number,
    sbiasOff: number,
    outBarMacroOff: number,
  ) => void;
  encodePhraseAndEncoderStem: (
    pass: GPUComputePassEncoder,
    L: number,
    M: number,
    P: number,
    barMacroOff: number,
    pFilmBaseOff: number,
    pSbiasOff: number,
  ) => void;
}

describe('RubatoWebGpuEngineV9 looped layer plan and step dispatch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function createTestEngine(): Promise<{
    engine: RubatoWebGpuEngineV9;
    internals: RubatoWebGpuEngineV9Internals;
  }> {
    installWebGpuGlobals();
    createMockWebGpuDevice();
    const engine = await RubatoWebGpuEngineV9.create(buildMinimalOrv9Blob());
    return { engine, internals: engine as unknown as RubatoWebGpuEngineV9Internals };
  }

  it('builds encoder and critic plans with 7*D conv core stride, maxLoops coda offset, and anchor flags', async () => {
    const { engine, internals } = await createTestEngine();
    try {
      const D_ENC = OPUSLIN_V9_ENC_DIM;
      const D_CRIT = 192;
      internals.cfg.enc_pre_layers = 2;
      internals.cfg.enc_core_layers = 2;
      internals.cfg.enc_coda_layers = 1;
      internals.cfg.enc_max_loops = 4;
      internals.cfg.enc_pre_kernels = [7, 15];
      internals.cfg.enc_core_kernels = [15, 31];
      internals.cfg.enc_coda_kernels = [7];

      const encBase = 1000;
      const encPlan = internals.buildEncLayerPlan(encBase, 2);
      const encCoreBase = encBase + 2 * 4 * D_ENC;
      const encCoreStride = 7 * D_ENC;
      // Coda must advance by maxLoops (4), not active encLoops (2).
      const encCodaBase = encCoreBase + 4 * 2 * encCoreStride;

      expect(encPlan).toEqual([
        {
          prefix: 'e.pre0',
          kernel: 7,
          gated: false,
          filmOff: encBase,
          loopIdx: 0,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'e.pre1',
          kernel: 15,
          gated: false,
          filmOff: encBase + 4 * D_ENC,
          loopIdx: 0,
          saveH0After: true,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'e.c0',
          kernel: 15,
          gated: true,
          filmOff: encCoreBase,
          loopIdx: 0,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'e.c1',
          kernel: 31,
          gated: true,
          filmOff: encCoreBase + encCoreStride,
          loopIdx: 0,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'e.c0',
          kernel: 15,
          gated: true,
          filmOff: encCoreBase + 2 * encCoreStride,
          loopIdx: 1,
          saveH0After: false,
          anchorBeforeLoop: 1,
        },
        {
          prefix: 'e.c1',
          kernel: 31,
          gated: true,
          filmOff: encCoreBase + 3 * encCoreStride,
          loopIdx: 1,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'e.cod0',
          kernel: 7,
          gated: false,
          filmOff: encCodaBase,
          loopIdx: 0,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
      ]);

      internals.cfg.critic_pre_layers = 1;
      internals.cfg.critic_core_layers = 2;
      internals.cfg.critic_coda_layers = 1;
      internals.cfg.critic_max_loops = 3;
      internals.cfg.critic_default_loops = 2;
      internals.cfg.critic_pre_kernels = [7];
      internals.cfg.critic_core_kernels = [15, 31];
      internals.cfg.critic_coda_kernels = [7];

      const critBase = internals.arena.OFF_FILM_CRIT;
      const critCoreBase = critBase + 1 * 4 * D_CRIT;
      const critCoreStride = 7 * D_CRIT;
      const critCodaBase = critCoreBase + 3 * 2 * critCoreStride;

      const critPlan = internals.buildCriticLayerPlan();
      expect(critPlan).toEqual([
        {
          prefix: 'c.pre0',
          kernel: 7,
          gated: false,
          filmOff: critBase,
          loopIdx: 0,
          saveH0After: true,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'c.c0',
          kernel: 15,
          gated: true,
          filmOff: critCoreBase,
          loopIdx: 0,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'c.c1',
          kernel: 31,
          gated: true,
          filmOff: critCoreBase + critCoreStride,
          loopIdx: 0,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'c.c0',
          kernel: 15,
          gated: true,
          filmOff: critCoreBase + 2 * critCoreStride,
          loopIdx: 1,
          saveH0After: false,
          anchorBeforeLoop: 1,
        },
        {
          prefix: 'c.c1',
          kernel: 31,
          gated: true,
          filmOff: critCoreBase + 3 * critCoreStride,
          loopIdx: 1,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
        {
          prefix: 'c.cod0',
          kernel: 7,
          gated: false,
          filmOff: critCodaBase,
          loopIdx: 0,
          saveH0After: false,
          anchorBeforeLoop: -1,
        },
      ]);
    } finally {
      engine.dispose();
    }
  });

  it('uses 6*D non-conv core stride, maxLoops coda offset, and unconditional saveH0 when nPre === 0 in phrase pass', async () => {
    const { engine, internals } = await createTestEngine();
    try {
      const D = OPUSLIN_V9_PHRASE_DIM;
      internals.cfg.phrase_pre_layers = 0;
      internals.cfg.phrase_core_layers = 2;
      internals.cfg.phrase_coda_layers = 1;
      internals.cfg.phrase_max_loops = 4;
      internals.cfg.phrase_default_loops = 2;
      internals.cfg.phrase_heads = 4;
      internals.cfg.phrase_gate_rank = 16;

      const events: string[] = [];
      vi.spyOn(internals, 'u32Off').mockImplementation((name) =>
        name === 'rope.phr_cos' ? 111 : 222,
      );
      vi.spyOn(internals, 'dispW8').mockImplementation(() => {});
      vi.spyOn(internals, 'dispLN').mockImplementation(() => {});
      vi.spyOn(internals, 'dispF32').mockImplementation(() => {});
      vi.spyOn(internals, 'dispUtil').mockImplementation(() => {});
      const saveSpy = vi.spyOn(internals, 'encodeSaveAnchorH0').mockImplementation((...args) => {
        events.push(`save:${String(args[1])}`);
      });
      const gateSpy = vi.spyOn(internals, 'encodeAnchorGate').mockImplementation((...args) => {
        events.push(`gate:${String(args[1])}:k${String(args[5])}`);
      });
      const blockSpy = vi.spyOn(internals, 'encodeConformerBlock').mockImplementation((...args) => {
        events.push(
          `block:${String(args[1])}:conv=${String(args[7])}:gated=${String(args[8])}:film=${String(args[9])}:ebias=${String(args[17])}:mode=${String(args[19])}`,
        );
      });

      const fakePass = {} as GPUComputePassEncoder;
      const pFilmBase = 5000;
      internals.encodePhraseAndEncoderStem(fakePass, 64, 8, 12, 0, pFilmBase, 0);

      const coreStride = 6 * D;
      const codaBase = pFilmBase + 4 * 2 * coreStride;
      expect(events).toEqual([
        'save:p.ag',
        `block:p.c0:conv=false:gated=true:film=${pFilmBase}:ebias=null:mode=none`,
        `block:p.c1:conv=false:gated=true:film=${pFilmBase + coreStride}:ebias=null:mode=none`,
        'gate:p.ag:k1',
        `block:p.c0:conv=false:gated=true:film=${pFilmBase + 2 * coreStride}:ebias=null:mode=none`,
        `block:p.c1:conv=false:gated=true:film=${pFilmBase + 3 * coreStride}:ebias=null:mode=none`,
        `block:p.cod0:conv=false:gated=false:film=${codaBase}:ebias=null:mode=none`,
      ]);
      expect(saveSpy).toHaveBeenCalledTimes(1);
      expect(gateSpy).toHaveBeenCalledTimes(1);
      expect(blockSpy).toHaveBeenCalledTimes(5);
    } finally {
      engine.dispose();
    }
  });

  it('preserves 7*D conv stride, bar2 edge bias, and nPre === 0 saveH0 in macro pass', async () => {
    const { engine, internals } = await createTestEngine();
    try {
      const D = OPUSLIN_V9_MACRO_DIM;
      internals.cfg.macro_pre_layers = 0;
      internals.cfg.macro_core_layers = 1;
      internals.cfg.macro_coda_layers = 1;
      internals.cfg.macro_max_loops = 3;
      internals.cfg.macro_default_loops = 2;
      internals.cfg.macro_heads = 4;
      internals.cfg.macro_gate_rank = 8;
      internals.cfg.macro_pre_kernels = [];
      internals.cfg.macro_core_kernels = [15];
      internals.cfg.macro_coda_kernels = [7];

      const events: string[] = [];
      vi.spyOn(internals, 'u32Off').mockImplementation((name) =>
        name === 'rope.bar_cos' ? 333 : 444,
      );
      vi.spyOn(internals, 'dispW8').mockImplementation(() => {});
      vi.spyOn(internals, 'dispLN').mockImplementation(() => {});
      vi.spyOn(internals, 'dispF32').mockImplementation(() => {});
      vi.spyOn(internals, 'dispUtil').mockImplementation(() => {});
      vi.spyOn(internals, 'encodeSaveAnchorH0').mockImplementation((...args) => {
        events.push(`save:${String(args[1])}`);
      });
      vi.spyOn(internals, 'encodeAnchorGate').mockImplementation((...args) => {
        events.push(`gate:${String(args[1])}:k${String(args[5])}`);
      });
      vi.spyOn(internals, 'encodeConformerBlock').mockImplementation((...args) => {
        events.push(
          `block:${String(args[1])}:k=${String(args[6])}:film=${String(args[9])}:ebias=${String(args[17])}:loop=${String(args[18])}:mode=${String(args[19])}`,
        );
      });

      const fakePass = {} as GPUComputePassEncoder;
      const mFilmBase = 2000;
      internals.encodeMacroPass(fakePass, 16, mFilmBase, 0, 0);

      const coreStride = 7 * D;
      const codaBase = mFilmBase + 3 * 1 * coreStride;
      expect(events).toEqual([
        'save:m.ag',
        `block:m.c0:k=15:film=${mFilmBase}:ebias=m.c0.ebias:loop=0:mode=bar2`,
        'gate:m.ag:k1',
        `block:m.c0:k=15:film=${mFilmBase + coreStride}:ebias=m.c0.ebias:loop=1:mode=bar2`,
        `block:m.cod0:k=7:film=${codaBase}:ebias=m.cod0.ebias:loop=0:mode=bar2`,
      ]);
    } finally {
      engine.dispose();
    }
  });

  it('dispatches encoder and critic plan steps with exact gate injection, heads, and edge-bias modes', async () => {
    const { engine, internals } = await createTestEngine();
    try {
      const gateSpy = vi.spyOn(internals, 'encodeAnchorGate').mockImplementation(() => {});
      const blockSpy = vi.spyOn(internals, 'encodeConformerBlock').mockImplementation(() => {});
      const saveSpy = vi.spyOn(internals, 'encodeSaveAnchorH0').mockImplementation(() => {});
      const fakePass = {} as GPUComputePassEncoder;

      const encStep: LoopedLayerStepView = {
        prefix: 'e.c0',
        kernel: 15,
        gated: true,
        filmOff: 4096,
        loopIdx: 2,
        saveH0After: true,
        anchorBeforeLoop: 2,
      };
      internals.encodeEncoderPlanStep(fakePass, 128, encStep);

      expect(gateSpy).toHaveBeenCalledWith(
        fakePass,
        'e.ag',
        128,
        OPUSLIN_V9_ENC_DIM,
        internals.cfg.enc_gate_rank,
        2,
        internals.arena.OFF_X,
        internals.arena.OFF_H0,
        internals.arena.OFF_D0,
        internals.arena.OFF_H,
        internals.arena.OFF_T1,
        internals.arena.OFF_T2,
        internals.arena.OFF_LOOP_INJ,
        true,
      );
      expect(blockSpy).toHaveBeenCalledWith(
        fakePass,
        'e.c0',
        128,
        1,
        OPUSLIN_V9_ENC_DIM,
        internals.cfg.enc_heads,
        15,
        true,
        true,
        4096,
        internals.arena.OFF_X,
        internals.arena.OFF_H,
        internals.arena.OFF_T1,
        internals.arena.OFF_T2,
        expect.any(Number),
        expect.any(Number),
        true,
        'e.c0.ebias',
        2,
        'note8',
      );
      expect(saveSpy).toHaveBeenCalledWith(
        fakePass,
        'e.ag',
        128,
        OPUSLIN_V9_ENC_DIM,
        internals.arena.OFF_X,
        internals.arena.OFF_H0,
        internals.arena.OFF_D0,
        internals.arena.OFF_H,
      );

      gateSpy.mockClear();
      blockSpy.mockClear();
      saveSpy.mockClear();

      const critStep: LoopedLayerStepView = {
        prefix: 'c.c0',
        kernel: 31,
        gated: true,
        filmOff: 8192,
        loopIdx: 1,
        saveH0After: false,
        anchorBeforeLoop: 1,
      };
      internals.encodeCriticPlanStep(fakePass, 64, 2, critStep);

      expect(gateSpy).toHaveBeenCalledWith(
        fakePass,
        'c.ag',
        128,
        192,
        internals.cfg.critic_gate_rank,
        1,
        internals.arena.OFF_X,
        internals.arena.OFF_H0,
        internals.arena.OFF_D0,
        internals.arena.OFF_H,
        internals.arena.OFF_T1,
        internals.arena.OFF_T2,
      );
      expect(blockSpy).toHaveBeenCalledWith(
        fakePass,
        'c.c0',
        64,
        2,
        192,
        6,
        31,
        true,
        true,
        8192,
        internals.arena.OFF_X,
        internals.arena.OFF_H,
        internals.arena.OFF_T1,
        internals.arena.OFF_T2,
        expect.any(Number),
        expect.any(Number),
        true,
        null,
        1,
        'none',
      );
      expect(saveSpy).not.toHaveBeenCalled();
    } finally {
      engine.dispose();
    }
  });
});
