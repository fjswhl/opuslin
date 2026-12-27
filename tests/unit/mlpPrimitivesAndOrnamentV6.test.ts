import { afterEach, describe, expect, it } from 'vitest';
import { playOrnaments, type ScoreOrnament } from '@/engine/ornaments';
import type { SimpleNote } from '@/engine/arpeggio';
import {
  base64ToBytes,
  clamp,
  decodeF16ToF32,
  decodeOrnamentHead,
  layerNorm,
  layerNormSiluInPlace,
  linear,
  loadResidualMlpWeights,
  runResidualMlp,
  silu,
  type DenseMatrix,
} from '@/engine/performance/mlpPrimitives';
import { NeuralOrnamentEngineV5 } from '@/engine/performance/ornamentNetV5';
import {
  getLoadedOrnamentNetV6,
  NeuralOrnamentEngineV6,
  realizeOrnamentNeuralV6,
  setOrnamentNetV6,
  type OrnamentNetV6Json,
} from '@/engine/performance/ornamentNetV6';
import { predictConcertTempoFromFingerprint } from '@/engine/performance/tempoCalibrator';

function encodeUint16ToB64(words: number[]): string {
  const buf = new Uint8Array(words.length * 2);
  const view = new DataView(buf.buffer);
  for (let i = 0; i < words.length; i++) view.setUint16(i * 2, words[i], true);
  return Buffer.from(buf).toString('base64');
}

function encodeF16Array(vals: number[]): string {
  const buf = new Uint8Array(vals.length * 2);
  const view = new DataView(buf.buffer);
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i];
    if (v === 0) {
      view.setUint16(i * 2, 0, true);
      continue;
    }
    const sign = v < 0 ? 1 : 0;
    const abs = Math.abs(v);
    const exp = Math.floor(Math.log2(abs));
    const mant = Math.round((abs / Math.pow(2, exp) - 1) * 1024);
    view.setUint16(i * 2, (sign << 15) | ((exp + 15) << 10) | (mant & 0x3ff), true);
  }
  return Buffer.from(buf).toString('base64');
}

function mkF16(n: number, seed: number): string {
  const vals: number[] = [];
  for (let i = 0; i < n; i++) vals.push(Math.sin(seed + i * 0.37) * 0.25);
  return encodeF16Array(vals);
}

function mkQ8(r: number, c: number, seed: number) {
  const raw = new Int8Array(r * c);
  for (let i = 0; i < raw.length; i++) raw[i] = Math.round(Math.sin(seed + i * 0.13) * 40);
  const scale = Array.from({ length: r }, (_, i) => 0.01 + (i % 5) * 0.002);
  return { shape: [r, c], q8: Buffer.from(raw.buffer).toString('base64'), scale };
}

function makeSyntheticV6Model(hidden = 16, ffn = 32): OrnamentNetV6Json {
  return {
    version: 6,
    in_dim: 28,
    style_dim: 32,
    knots: 16,
    style_protos: [
      Array.from({ length: 32 }, (_, i) => Math.sin(i * 0.2) * 0.3),
      Array.from({ length: 32 }, (_, i) => Math.cos(i * 0.2) * 0.3),
    ],
    weights: {
      'in_proj.0.weight': { shape: [hidden, 60], b64: mkF16(hidden * 60, 2) },
      'in_proj.0.bias': { shape: [hidden], b64: mkF16(hidden, 3) },
      'in_proj.1.weight': { shape: [hidden], b64: mkF16(hidden, 4) },
      'in_proj.1.bias': { shape: [hidden], b64: mkF16(hidden, 5) },
      'blocks.0.norm.weight': { shape: [hidden], b64: mkF16(hidden, 6) },
      'blocks.0.norm.bias': { shape: [hidden], b64: mkF16(hidden, 7) },
      'blocks.0.fc1.weight': { shape: [ffn, hidden], b64: mkF16(ffn * hidden, 8) },
      'blocks.0.fc1.bias': { shape: [ffn], b64: mkF16(ffn, 9) },
      'blocks.0.fc2.weight': { shape: [hidden, ffn], b64: mkF16(hidden * ffn, 10) },
      'blocks.0.fc2.bias': { shape: [hidden], b64: mkF16(hidden, 11) },
      'blocks.1.norm.weight': { shape: [hidden], b64: mkF16(hidden, 12) },
      'blocks.1.norm.bias': { shape: [hidden], b64: mkF16(hidden, 13) },
      'blocks.1.fc1.weight': { shape: [ffn, hidden], b64: mkF16(ffn * hidden, 14) },
      'blocks.1.fc1.bias': { shape: [ffn], b64: mkF16(ffn, 15) },
      'blocks.1.fc2.weight': { shape: [hidden, ffn], b64: mkF16(hidden * ffn, 16) },
      'blocks.1.fc2.bias': { shape: [hidden], b64: mkF16(hidden, 17) },
      'blocks.2.norm.weight': { shape: [hidden], b64: mkF16(hidden, 18) },
      'blocks.2.norm.bias': { shape: [hidden], b64: mkF16(hidden, 19) },
      'blocks.2.fc1.weight': { shape: [ffn, hidden], b64: mkF16(ffn * hidden, 20) },
      'blocks.2.fc1.bias': { shape: [ffn], b64: mkF16(ffn, 21) },
      'blocks.2.fc2.weight': { shape: [hidden, ffn], b64: mkF16(hidden * ffn, 22) },
      'blocks.2.fc2.bias': { shape: [hidden], b64: mkF16(hidden, 23) },
      'final_norm.weight': { shape: [hidden], b64: mkF16(hidden, 24) },
      'final_norm.bias': { shape: [hidden], b64: mkF16(hidden, 25) },
      'head.weight': { shape: [34, hidden], b64: mkF16(34 * hidden, 26) },
      'head.bias': { shape: [34], b64: mkF16(34, 27) },
    },
  };
}

describe('mlpPrimitives', () => {
  it('clamps values to [lo, hi]', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(4.5, 0, 10)).toBe(4.5);
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('decodes base64 via atob and via Buffer fallback when atob is unavailable', () => {
    const sample = Uint8Array.from([0, 1, 127, 128, 255, 42]);
    const b64 = Buffer.from(sample).toString('base64');

    const viaAtob = base64ToBytes(b64);
    expect(Array.from(viaAtob)).toEqual(Array.from(sample));

    const prevAtob = globalThis.atob;
    (globalThis as unknown as { atob?: typeof atob }).atob = undefined;
    try {
      const viaBuffer = base64ToBytes(b64);
      expect(Array.from(viaBuffer)).toEqual(Array.from(sample));
    } finally {
      (globalThis as unknown as { atob?: typeof atob }).atob = prevAtob;
    }
  });

  it('decodes IEEE 754 binary16 normals, subnormals, signed zeros, infinities, and NaN', () => {
    // 0x0000 (+0), 0x8000 (-0), 0x3c00 (1.0), 0xc000 (-2.0), 0x0001 (2^-24 subnormal),
    // 0x7c00 (+Infinity), 0xfc00 (-Infinity), 0x7e00 (NaN)
    const b64 = encodeUint16ToB64([0x0000, 0x8000, 0x3c00, 0xc000, 0x0001, 0x7c00, 0xfc00, 0x7e00]);
    const out = decodeF16ToF32(b64);

    expect(out.length).toBe(8);
    expect(Object.is(out[0], 0)).toBe(true);
    expect(Object.is(out[1], -0)).toBe(true);
    expect(out[2]).toBe(1.0);
    expect(out[3]).toBe(-2.0);
    expect(out[4]).toBeCloseTo(Math.pow(2, -24), 10);
    expect(out[5]).toBe(Infinity);
    expect(out[6]).toBe(-Infinity);
    expect(Number.isNaN(out[7])).toBe(true);
  });

  it('computes linear, layerNorm, silu, and allocation-free layerNormSiluInPlace accurately', () => {
    const lin: DenseMatrix = {
      rows: 2,
      cols: 3,
      w: Float32Array.from([1, 2, 3, -1, 0.5, 2]),
    };
    const x = Float32Array.from([2, -1, 4]);
    const bias = Float32Array.from([0.5, -2]);
    const y = linear(x, lin, bias);
    expect(y[0]).toBeCloseTo(12.5, 5);
    expect(y[1]).toBeCloseTo(3.5, 5);

    const lnInput = Float32Array.from([1, 2, 3, 4]);
    const w = Float32Array.from([1, 1.5, 0.5, 2]);
    const b = Float32Array.from([0.1, -0.2, 0.3, -0.4]);
    const lnOut = layerNorm(lnInput, w, b);
    const siluOut = silu(lnOut);

    const inPlace = Float32Array.from(lnInput);
    layerNormSiluInPlace(inPlace, w, b);
    for (let i = 0; i < inPlace.length; i++) {
      expect(inPlace[i]).toBeCloseTo(siluOut[i], 6);
    }
  });

  it('loads residual MLP weights and executes the residual forward pass with skip connections', () => {
    const matrices: Record<string, DenseMatrix> = {
      'in_proj.0.weight': { rows: 2, cols: 2, w: Float32Array.from([1, 0, 0, 1]) },
      'blocks.0.fc1.weight': { rows: 2, cols: 2, w: Float32Array.from([0.5, -0.5, 0.25, 0.75]) },
      'blocks.0.fc2.weight': { rows: 2, cols: 2, w: Float32Array.from([0.2, 0.1, -0.3, 0.4]) },
      'head.weight': { rows: 2, cols: 2, w: Float32Array.from([1, -1, 0.5, 0.5]) },
    };
    const vecs: Record<string, Float32Array> = {
      'in_proj.0.bias': Float32Array.from([0.1, -0.1]),
      'in_proj.1.weight': Float32Array.from([1, 1]),
      'in_proj.1.bias': Float32Array.from([0, 0]),
      'blocks.0.norm.weight': Float32Array.from([1, 1]),
      'blocks.0.norm.bias': Float32Array.from([0, 0]),
      'blocks.0.fc1.bias': Float32Array.from([0.05, -0.05]),
      'blocks.0.fc2.bias': Float32Array.from([0.02, 0.03]),
      'final_norm.weight': Float32Array.from([1, 1]),
      'final_norm.bias': Float32Array.from([0, 0]),
      'head.bias': Float32Array.from([0.25, -0.25]),
    };

    const weights = loadResidualMlpWeights(
      (name) => matrices[name],
      (name) => vecs[name],
      1,
    );
    expect(weights.blocks).toHaveLength(1);

    const inp = Float32Array.from([1.2, -0.4]);
    const actual = runResidualMlp(inp, weights);

    // Manually compute expected forward pass
    let h = silu(layerNorm(linear(inp, weights.inW, weights.inB), weights.inLnW, weights.inLnB));
    const blk = weights.blocks[0];
    const f2 = linear(
      silu(linear(layerNorm(h, blk.lnW, blk.lnB), blk.fc1W, blk.fc1B)),
      blk.fc2W,
      blk.fc2B,
    );
    h = Float32Array.from([h[0] + f2[0], h[1] + f2[1]]);
    const expected = linear(layerNorm(h, weights.fLnW, weights.fLnB), weights.headW, weights.headB);

    expect(Array.from(actual)).toEqual(Array.from(expected));
  });

  it('decodes ornament head outputs with valid ranges and monotonic timing16', () => {
    const raw = new Float32Array(34);
    raw[0] = 3.321928; // 2^3.321928 ~ 10
    raw[1] = 0; // sigmoid(0) = 0.5 -> 0.15 + 0.42 = 0.57
    for (let i = 0; i < 15; i++) raw[2 + i] = i * 0.1;
    for (let i = 0; i < 16; i++) raw[17 + i] = (i - 8) * 0.5;
    raw[33] = 0; // 0.35 + 1.65 * 0.5 = 1.175

    const pred = decodeOrnamentHead(raw);
    expect(pred.kPred).toBe(10);
    expect(pred.landing).toBeCloseTo(0.57, 5);
    expect(pred.legato).toBeCloseTo(1.175, 5);
    expect(pred.timing16.length).toBe(16);
    expect(pred.timing16[0]).toBe(0);
    expect(pred.timing16[15]).toBe(1.0);
    for (let i = 1; i < 16; i++) {
      expect(pred.timing16[i]).toBeGreaterThanOrEqual(pred.timing16[i - 1]);
    }
    expect(pred.vel16.length).toBe(16);
    for (let i = 0; i < 16; i++) {
      expect(pred.vel16[i]).toBeGreaterThanOrEqual(-1.5);
      expect(pred.vel16[i]).toBeLessThanOrEqual(1.5);
    }

    // Extreme kPred clamping [3, 24]
    raw[0] = -10;
    expect(decodeOrnamentHead(raw).kPred).toBe(3);
    raw[0] = 10;
    expect(decodeOrnamentHead(raw).kPred).toBe(24);
  });
});

describe('NeuralOrnamentEngineV6 and numerical parity across refactored modules', () => {
  afterEach(() => setOrnamentNetV6(null));

  it('supports style_protos selection, styleId clamping, continuous zStyle override, and ornament realization', () => {
    const engine = new NeuralOrnamentEngineV6(makeSyntheticV6Model());
    const ctx28 = Float32Array.from({ length: 28 }, (_, i) => Math.cos(i * 0.5) * 0.4);

    const pStyle0 = engine.predict(ctx28, 0);
    const pStyle1 = engine.predict(ctx28, 1);
    const pStyleClamped = engine.predict(ctx28, 99);
    expect(pStyleClamped).toEqual(pStyle1);
    expect(pStyle0.landing).not.toBe(pStyle1.landing);

    const customZ = Float32Array.from({ length: 32 }, (_, i) => (i % 2 === 0 ? 0.6 : -0.6));
    const pCustom = engine.predict(ctx28, 0, customZ);
    expect(pCustom.landing).not.toBe(pStyle0.landing);

    setOrnamentNetV6(engine);
    expect(getLoadedOrnamentNetV6()).toBe(engine);

    const host: SimpleNote = { p: 79, s: 0.5, d: 1.2, v: 74, scoreIndex: 0 };
    const nextNote: SimpleNote = { p: 77, s: 1.7, d: 0.5, v: 68, scoreIndex: 1 };
    const mark: ScoreOrnament = {
      kind: 'trill',
      index: 0,
      pitch: 79,
      upper: 81,
      lower: 77,
      next: 1,
      writtenDuration: 1.2,
      writtenGap: 1.2,
      quarterSeconds: 0.6,
      period: 'romantic',
    };

    const withoutJoint = realizeOrnamentNeuralV6(host, mark, undefined, nextNote, engine, 1, 0);
    const withJoint = realizeOrnamentNeuralV6(
      host,
      mark,
      undefined,
      nextNote,
      engine,
      1,
      0,
      [0.8, 0.9, 1.0, -0.3],
    );
    expect(withoutJoint).not.toBeNull();
    expect(withJoint).not.toBeNull();
    expect(withJoint!.length).toBeGreaterThanOrEqual(10);

    const expanded = playOrnaments([host, nextNote], [mark], 42, 0, undefined, 1);
    expect(expanded.length).toBe(withoutJoint!.length + 1);
  });

  it('produces bit-for-bit identical predictions to pre-refactor baselines for V5, V6, and tempoCalibrator', () => {
    const v5 = new NeuralOrnamentEngineV5({
      version: 5,
      tensors: {
        'style_emb.weight': mkQ8(16, 32, 1),
        'in_proj.0.weight': mkQ8(16, 56, 2),
        'in_proj.0.bias': { shape: [16], f16: mkF16(16, 3) },
        'in_proj.1.weight': { shape: [16], f16: mkF16(16, 4) },
        'in_proj.1.bias': { shape: [16], f16: mkF16(16, 5) },
        'blocks.0.norm.weight': { shape: [16], f16: mkF16(16, 6) },
        'blocks.0.norm.bias': { shape: [16], f16: mkF16(16, 7) },
        'blocks.0.fc1.weight': mkQ8(32, 16, 8),
        'blocks.0.fc1.bias': { shape: [32], f16: mkF16(32, 9) },
        'blocks.0.fc2.weight': mkQ8(16, 32, 10),
        'blocks.0.fc2.bias': { shape: [16], f16: mkF16(16, 11) },
        'blocks.1.norm.weight': { shape: [16], f16: mkF16(16, 12) },
        'blocks.1.norm.bias': { shape: [16], f16: mkF16(16, 13) },
        'blocks.1.fc1.weight': mkQ8(32, 16, 14),
        'blocks.1.fc1.bias': { shape: [32], f16: mkF16(32, 15) },
        'blocks.1.fc2.weight': mkQ8(16, 32, 16),
        'blocks.1.fc2.bias': { shape: [16], f16: mkF16(16, 17) },
        'blocks.2.norm.weight': { shape: [16], f16: mkF16(16, 18) },
        'blocks.2.norm.bias': { shape: [16], f16: mkF16(16, 19) },
        'blocks.2.fc1.weight': mkQ8(32, 16, 20),
        'blocks.2.fc1.bias': { shape: [32], f16: mkF16(32, 21) },
        'blocks.2.fc2.weight': mkQ8(16, 32, 22),
        'blocks.2.fc2.bias': { shape: [16], f16: mkF16(16, 23) },
        'final_norm.weight': { shape: [16], f16: mkF16(16, 24) },
        'final_norm.bias': { shape: [16], f16: mkF16(16, 25) },
        'head.weight': mkQ8(34, 16, 26),
        'head.bias': { shape: [34], f16: mkF16(34, 27) },
      },
    });
    const ctx24 = Float32Array.from({ length: 24 }, (_, i) => Math.cos(i * 0.5) * 0.4);
    const p5 = v5.predict(ctx24, 3);
    expect(p5.kPred).toBe(3);
    expect(p5.landing).toBe(0.6310351756907421);
    expect(p5.legato).toBe(1.4749257642378741);
    expect(Array.from(p5.timing16)).toEqual([
      0, 0.02519521489739418, 0.16165988147258759, 0.22483676671981812, 0.24973498284816742,
      0.33417385816574097, 0.3862244784832001, 0.4009585678577423, 0.5101584196090698,
      0.5652639865875244, 0.5876734852790833, 0.6964111924171448, 0.779068648815155,
      0.7982985973358154, 0.9077848792076111, 1,
    ]);
    expect(Array.from(p5.vel16)).toEqual([
      -0.7014381885528564, 0.8399137258529663, 0.5823330283164978, -0.6369880437850952,
      0.45647668838500977, 0.26418137550354004, -1.088489055633545, 0.47444823384284973,
      0.07094931602478027, -0.9425773024559021, 0.35968783497810364, 0.4624921381473541,
      -1.056917667388916, 0.4475938379764557, 0.600750207901001, -0.7176893353462219,
    ]);

    const v6 = new NeuralOrnamentEngineV6(makeSyntheticV6Model());
    const ctx28 = Float32Array.from({ length: 28 }, (_, i) => Math.cos(i * 0.5) * 0.4);
    const p6 = v6.predict(ctx28, 1);
    expect(p6.kPred).toBe(3);
    expect(p6.landing).toBe(0.7177078736179062);
    expect(p6.legato).toBe(1.4121824270548942);
    expect(Array.from(p6.timing16)).toEqual([
      0, 0.12276342511177063, 0.22354307770729065, 0.3018367290496826, 0.36135226488113403,
      0.4072438180446625, 0.444396048784256, 0.4768601059913635, 0.5080283284187317,
      0.5410688519477844, 0.5794445276260376, 0.6273154020309448, 0.689601719379425,
      0.7712357640266418, 0.8752404451370239, 1,
    ]);
    expect(Array.from(p6.vel16)).toEqual([
      0.7084897756576538, 0.7093239426612854, 0.6290886998176575, 0.42121827602386475,
      0.20077699422836304, -0.03711164742708206, -0.3198397755622864, -0.49499475955963135,
      -0.6464290618896484, -0.7023757100105286, -0.6816050410270691, -0.5690898895263672,
      -0.3759499490261078, -0.11890154331922531, 0.16024690866470337, 0.40844038128852844,
    ]);

    const fp = Float32Array.from({ length: 128 }, (_, i) => Math.sin(i * 0.17) * 0.2);
    const tc = predictConcertTempoFromFingerprint(fp);
    expect(tc).toEqual({
      muLog2: 0.8367734551429749,
      predBpm: 178.60512209738462,
      sigmaOct: 0.35759753619409435,
    });
  });
});
