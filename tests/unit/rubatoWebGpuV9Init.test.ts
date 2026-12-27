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
