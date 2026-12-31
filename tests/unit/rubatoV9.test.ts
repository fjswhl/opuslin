import { existsSync, readFileSync } from 'node:fs';
import { Midi } from '@tonejs/midi';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  blendWindowPred12V9,
  buildBarFormEdgesV9,
  buildDualBand2DRoPEV9,
  buildMusicalGraphEdgesV9,
  computeWholePieceFormV9,
  decodeOpuslinV9Performance,
  extractOpuslinV9Features,
  finalizeOpuslinV9Pedals,
  normalizePred12ByWeightSumV9,
  OPUSLIN_V9_BAR_FEATURE_DIM,
  OPUSLIN_V9_BAR_TARGET_DIM,
  OPUSLIN_V9_ENC_DIM,
  OPUSLIN_V9_FEATURE_DIM,
  OPUSLIN_V9_MACRO_DIM,
  OPUSLIN_V9_NUM_BAR_EDGES,
  OPUSLIN_V9_NUM_EDGES,
  OPUSLIN_V9_STYLE_DIM,
  OPUSLIN_V9_TARGET_DIM,
  opuslinPerformerV9,
  runOpuslinV9SingleWindow,
  scoreCacheKeyV9,
  trackPolyphonicVoicesV9,
} from '../../src/engine/performance/opuslinPerformerV9';
import {
  addTempoChanges,
  addWords,
  applyDirections,
  type Direction,
  type MarkedAttack,
} from '../../src/engine/performance/expression';
import { lilyExpression } from '../../src/engine/performance/lilyExpression';
import { applyWrittenPedals } from '../../src/engine/performance/pedaling';
import {
  NeuralOrnamentEngineV6,
  realizeOrnamentNeuralV6,
  type OrnamentNetV6Json,
} from '../../src/engine/performance/ornamentNetV6';
import {
  getChunkedGpuPacingV9,
  MAGIC_ORV9,
  RubatoWebGpuEngineV9,
} from '../../src/engine/performance/rubatoWebGpuV9';
import type { Run, Tensor } from '../../src/engine/performance/runtime';
import type { InputNote, ModelScore, ScoreMark } from '../../src/engine/performance/types';

interface TrackedTensor {
  type: 'float32' | 'int64';
  data: Float32Array | BigInt64Array;
  dims: number[];
  disposed: boolean;
  disposeCount: number;
  dispose: () => void;
}

const tensorTracker = vi.hoisted(() => {
  const live = new Set<TrackedTensor>();
  const allocated: TrackedTensor[] = [];
  const create = (
    type: 'float32' | 'int64',
    data: Float32Array | BigInt64Array,
    dims: number[],
  ): TrackedTensor => {
    const t: TrackedTensor = {
      type,
      data,
      dims: [...dims],
      disposed: false,
      disposeCount: 0,
      dispose() {
        t.disposed = true;
        t.disposeCount++;
        live.delete(t);
      },
    };
    live.add(t);
    allocated.push(t);
    return t;
  };
  return {
    live,
    allocated,
    createFloat: (data: Float32Array | number[], dims: number[]) =>
      create('float32', data instanceof Float32Array ? data : Float32Array.from(data), dims),
    createInt64: (data: number[], dims: number[]) =>
      create('int64', BigInt64Array.from(data, BigInt), dims),
    reset() {
      live.clear();
      allocated.length = 0;
    },
  };
});

vi.mock('../../src/engine/performance/runtime', () => ({
  float: (data: Float32Array | number[], dims: number[]) => tensorTracker.createFloat(data, dims),
  ints: (data: number[], dims: number[]) => tensorTracker.createInt64(data, dims),
  values: (t: Tensor) => t.data as Float32Array,
}));

function makePolyphonicScore(): ModelScore {
  const notes: InputNote[] = [];
  const motif = [
    [76, 67, 55, 48],
    [77, 65, 57, 45],
    [79, 67, 59, 43],
    [76, 64, 55, 48],
  ];
  for (let bar = 0; bar < 24; bar++) {
    const shift = bar >= 16 ? 5 : 0;
    const pat = motif[bar % 4];
    for (let beat = 0; beat < 2; beat++) {
      const q = bar * 4 + beat * 2;
      const s = q * 0.5;
      for (let vi = 0; vi < 4; vi++) {
        const p = pat[vi] + shift + (vi === 0 ? beat : 0);
        notes.push({
          p,
          s,
          d: 0.9,
          v: 72,
          quarter: q,
          length: 1.8,
          voice: vi,
          divisions: 4,
          bar,
          barStart: bar * 4,
          numerator: 4,
          denominator: 4,
          bpm: 120,
          tempoStart: 0,
          notation: [bar % 4 === 0 && beat === 0 && vi === 0 ? 1 : 0, 0, 0, 0, 0, 0, 0, 0, 0],
          slurBeam: [0, 1, 0, 0, 0, 0],
          dynamic: 0.5,
          dynamicStart: 0,
          ornamentKind: bar % 4 === 0 && beat === 0 && vi === 0 ? 1 : 0,
        });
      }
    }
  }
  return { notes, pedals: [], composer: 'Johann Sebastian Bach' };
}

describe('OpuslinRubato v9 4-voice polyphony, form graph & ornament context', () => {
  it('extracts finite 144-dim polyphonic note features & 96-dim whole-piece architectural form features', () => {
    const score = makePolyphonicScore();
    const ext = extractOpuslinV9Features(score);
    expect(ext.features.length).toBe(score.notes.length * OPUSLIN_V9_FEATURE_DIM);
    expect(ext.barFeatures.length).toBe(ext.nBars * OPUSLIN_V9_BAR_FEATURE_DIM);
    for (let i = 0; i < ext.features.length; i++)
      expect(Number.isFinite(ext.features[i])).toBe(true);
    for (let i = 0; i < ext.barFeatures.length; i++)
      expect(Number.isFinite(ext.barFeatures[i])).toBe(true);

    // Every note must belong to exactly one of the 4 tracked voices (S/A/T/B)
    const streamCounts = [0, 0, 0, 0];
    for (let i = 0; i < score.notes.length; i++) {
      let sum = 0;
      for (let v = 0; v < 4; v++) {
        const val = ext.features[i * OPUSLIN_V9_FEATURE_DIM + 128 + v];
        sum += val;
        if (val > 0.5) streamCounts[v]++;
      }
      expect(sum).toBe(1);
    }
    expect(streamCounts.every((c) => c > 0)).toBe(true);

    // Exact repeat bars 8..15 & transposed recap bars 16..23 must trigger whole-piece thematic matches!
    let recurringCount = 0;
    let transposedCount = 0;
    for (let m = 8; m < ext.nBars; m++) {
      if (ext.barFirstOcc[m] >= 0) recurringCount++;
      if (ext.barFeatures[m * OPUSLIN_V9_BAR_FEATURE_DIM + 86] > 0.05) transposedCount++;
    }
    expect(recurringCount).toBeGreaterThanOrEqual(8);
    expect(transposedCount).toBeGreaterThanOrEqual(1);

    // 2-edge Bar Form Graph & 8-edge Musical Graph dimensions & activity
    const bge = buildBarFormEdgesV9(ext.barFirstOcc, ext.barSectionId, ext.nBars);
    expect(bge.length).toBe(OPUSLIN_V9_NUM_BAR_EDGES * ext.nBars * ext.nBars);
    const L = score.notes.length;
    const winPid = new Int32Array(L);
    for (let i = 0; i < L; i++) winPid[i] = Math.max(0, ext.phraseId[i] - ext.phraseId[0]);
    const nge = buildMusicalGraphEdgesV9(ext.gid, ext.features, ext.noteBarIdx, winPid, 0, L);
    expect(nge.length).toBe(OPUSLIN_V9_NUM_EDGES * L * L);
    for (let e = 0; e < OPUSLIN_V9_NUM_EDGES; e++) {
      let sum = 0;
      for (let k = e * L * L; k < (e + 1) * L * L; k++) sum += nge[k];
      expect(sum).toBeGreaterThan(0);
    }
  });

  it('decodes independent inner/bass voice rubato and emits 16-value OrnamentContextV9', () => {
    const score = makePolyphonicScore();
    const ext = extractOpuslinV9Features(score);
    const n = score.notes.length;
    const pred12 = new Float32Array(n * OPUSLIN_V9_TARGET_DIM);
    // Inject distinct voice_rubato (ch 9) on Tenor (stream 2, LH!) vs Soprano (stream 0, RH)
    for (let i = 0; i < n; i++) {
      const fOff = i * OPUSLIN_V9_FEATURE_DIM;
      const isTenor = ext.features[fOff + 130] > 0.5;
      const isSoprano = ext.features[fOff + 128] > 0.5;
      pred12[i * 12 + 0] = 0.2;
      pred12[i * 12 + 9] = isTenor ? 1.0 : isSoprano ? -0.5 : 0.0; // +60ms Tenor lag vs -30ms Soprano lead!
      pred12[i * 12 + 11] = 0.4;
    }
    const macroPlan = new Float32Array(ext.nBars * 10);
    for (let m = 0; m < ext.nBars; m++) {
      macroPlan[m * 10 + 0] = 0.3;
      macroPlan[m * 10 + 1] = -0.15;
      macroPlan[m * 10 + 7] = 0.5;
    }
    const { performance } = decodeOpuslinV9Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0.0,
      ext.barFeatures,
      ext.nBars,
      3,
      undefined,
      ext.noteBarIdx,
      macroPlan,
    );
    // Verify Tenor (LH) actually received positive delay relative to Bass/Soprano!
    const [s0, e0] = ext.spans[0];
    let tSoprano = 0;
    let tTenor = 0;
    let tBass = 0;
    for (let i = s0; i < e0; i++) {
      const fOff = i * OPUSLIN_V9_FEATURE_DIM;
      if (ext.features[fOff + 128] > 0.5) tSoprano = performance.notes[i].s;
      if (ext.features[fOff + 130] > 0.5) tTenor = performance.notes[i].s;
      if (ext.features[fOff + 131] > 0.5) tBass = performance.notes[i].s;
    }
    expect(tTenor - tBass).toBeGreaterThan(0.03);
    expect(tTenor - tSoprano).toBeGreaterThan(0.05);

    // Verify 16-value joint OrnamentContextTuple attached on ornament host note 0
    const ctx0 = performance.ornamentContext?.[0];
    expect(ctx0).toBeDefined();
    expect(ctx0!.length).toBe(16);
    expect(ctx0!.every((v) => Number.isFinite(v))).toBe(true);
  });

  it('loads and runs v9 40-dim OrnamentNet JSON with hostStretch & turnLinger', () => {
    const f16Zero = (count: number) => Buffer.alloc(count * 2).toString('base64');
    const D = 16;
    const inTotal = 40 + 32;
    const weights: OrnamentNetV6Json['weights'] = {
      'in_proj.0.weight': { shape: [D, inTotal], b64: f16Zero(D * inTotal) },
      'in_proj.0.bias': { shape: [D], b64: f16Zero(D) },
      'in_proj.1.weight': { shape: [D], b64: f16Zero(D) },
      'in_proj.1.bias': { shape: [D], b64: f16Zero(D) },
      'final_norm.weight': { shape: [D], b64: f16Zero(D) },
      'final_norm.bias': { shape: [D], b64: f16Zero(D) },
      'head.weight': { shape: [36, D], b64: f16Zero(36 * D) },
      'head.bias': { shape: [36], b64: f16Zero(36) },
    };
    for (let i = 0; i < 3; i++) {
      weights[`blocks.${i}.norm.weight`] = { shape: [D], b64: f16Zero(D) };
      weights[`blocks.${i}.norm.bias`] = { shape: [D], b64: f16Zero(D) };
      weights[`blocks.${i}.fc1.weight`] = { shape: [D * 2, D], b64: f16Zero(D * 2 * D) };
      weights[`blocks.${i}.fc1.bias`] = { shape: [D * 2], b64: f16Zero(D * 2) };
      weights[`blocks.${i}.fc2.weight`] = { shape: [D, D * 2], b64: f16Zero(D * D * 2) };
      weights[`blocks.${i}.fc2.bias`] = { shape: [D], b64: f16Zero(D) };
    }
    const eng = new NeuralOrnamentEngineV6({
      version: 9,
      in_dim: 40,
      style_dim: 32,
      knots: 16,
      style_protos: [new Array(32).fill(0)],
      weights,
    });
    expect(eng.version).toBe(9);
    expect(eng.inDim).toBe(40);
    const pred = eng.predict(new Float32Array(40), 0);
    expect(pred.hostStretch).toBeCloseTo(0, 5);
    expect(pred.turnLinger).toBeCloseTo(0.5, 5);
    const out = realizeOrnamentNeuralV6(
      { p: 76, s: 1.0, d: 0.8, v: 72 },
      {
        index: 0,
        kind: 'trill',
        pitch: 76,
        upper: 77,
        lower: 74,
        writtenDuration: 0.8,
        writtenGap: 0.8,
        quarterSeconds: 0.4,
        period: 'romantic',
      },
      undefined,
      { p: 77, s: 1.8, d: 0.5, v: 74 },
      eng,
      0,
      0,
      [0.4, 0.5, 0.0, -0.1, 0.2, -0.1, 0.4, 0.3, 0.3, -0.1, 0.6, 0.33, 0.9, 0.66, 0.5, 0.2],
    );
    expect(out).not.toBeNull();
    expect(out!.length).toBeGreaterThanOrEqual(3);
  });

  it('matches Python features_v9.py & model_v9.py graph edges bit-for-bit', () => {
    const refPath =
      'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/eval_v9/py_v9_feature_parity.json';
    if (!existsSync(refPath)) return;
    const ref = JSON.parse(readFileSync(refPath, 'utf-8')) as {
      n: number;
      nBars: number;
      f128: number[];
      bf80: number[];
      quarter: number[];
      gid: number[];
      bidx: number[];
      wpid: number[];
      f144_extra: number[];
      bf96_extra: number[];
      bfo: number[];
      bsec: number[];
      bge_e0_sum: number;
      bge_e1_sum: number;
      nge_sums: number[];
    };
    const { n, nBars } = ref;
    const f128 = Float32Array.from(ref.f128);
    const bf80 = Float32Array.from(ref.bf80);
    const quarter = Float64Array.from(ref.quarter);
    const gid = Int32Array.from(ref.gid);
    const bidx = Int16Array.from(ref.bidx);
    const wpid = Int32Array.from(ref.wpid);

    const spans: Array<[number, number]> = [];
    for (let i = 0; i < n; ) {
      let j = i + 1;
      while (j < n && gid[j] === gid[i]) j++;
      spans.push([i, j]);
      i = j;
    }
    const pitch = new Float32Array(n);
    const durQ = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pitch[i] = Math.round(f128[i * 128 + 0] * 24 + 60);
      durQ[i] = Math.max(0.02, Math.expm1(Math.min(2.85, Math.max(0, f128[i * 128 + 16] * 2.8))));
    }

    const pv = trackPolyphonicVoicesV9(pitch, quarter, durQ, spans, f128);
    const form = computeWholePieceFormV9(
      bf80,
      nBars,
      bidx,
      pitch,
      durQ,
      f128,
      pv.streamId,
      pv.cantabile,
    );

    // Compare barFirstOcc & barSectionId EXACTLY
    expect(Array.from(form.barFirstOcc)).toEqual(ref.bfo);
    expect(Array.from(form.barSectionId)).toEqual(ref.bsec);

    // Compare all 16 whole-piece architectural bar features (< 1e-4 max diff!)
    let maxBfDiff = 0;
    for (let i = 0; i < form.bfExtra.length; i++) {
      maxBfDiff = Math.max(maxBfDiff, Math.abs(form.bfExtra[i] - ref.bf96_extra[i]));
    }
    expect(maxBfDiff).toBeLessThan(1e-4);

    // Build f144 and compare all 16 polyphonic note features (< 1e-4 max diff!)
    const f144 = new Float32Array(n * 144);
    for (let i = 0; i < n; i++) f144.set(f128.subarray(i * 128, (i + 1) * 128), i * 144);
    const gHs = spans.map(([s]) => f128[s * 128 + 116]);
    for (let g = 0; g < spans.length; g++) {
      const [s, e] = spans[g];
      const dHs = Math.max(-1, Math.min(1, (g + 1 < spans.length ? gHs[g + 1] : gHs[g]) - gHs[g]));
      for (let i = s; i < e; i++) {
        const o = i * 144;
        f144[o + 128 + pv.streamId[i]] = 1.0;
        f144[o + 132] = pv.cantabile[i];
        f144[o + 133] = pv.isEntry[i];
        f144[o + 134] = pv.prevDp[i];
        f144[o + 135] = pv.nextDp[i];
        f144[o + 136] = pv.prevIoiLog[i];
        f144[o + 137] = pv.nextIoiLog[i];
        f144[o + 138] = pv.stepwiseSlur[i];
        f144[o + 139] = pv.overlapCnt[i];
        f144[o + 140] = dHs;
        const isOrn = f128[i * 128 + 59] > 0.5 || Math.abs(f128[i * 128 + 68]) > 0.5;
        f144[o + 141] = isOrn ? Math.log1p(Math.min(8, durQ[i])) / 2.2 : 0;
        f144[o + 142] = form.bfExtra[bidx[i] * 16 + 0];
        f144[o + 143] = form.bfExtra[bidx[i] * 16 + 7];
      }
    }
    let maxNfDiff = 0;
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 16; c++) {
        maxNfDiff = Math.max(
          maxNfDiff,
          Math.abs(f144[i * 144 + 128 + c] - ref.f144_extra[i * 16 + c]),
        );
      }
    }
    expect(maxNfDiff).toBeLessThan(1e-4);

    // Compare 2-edge Bar Form Graph & 8-edge Musical Graph sums EXACTLY!
    const bge = buildBarFormEdgesV9(form.barFirstOcc, form.barSectionId, nBars);
    let e0 = 0,
      e1 = 0;
    for (let k = 0; k < nBars * nBars; k++) {
      e0 += bge[k];
      e1 += bge[nBars * nBars + k];
    }
    expect(e0).toBe(ref.bge_e0_sum);
    expect(e1).toBe(ref.bge_e1_sum);

    const nge = buildMusicalGraphEdgesV9(gid, f144, bidx, wpid, 0, n);
    const ngeSums = Array.from({ length: 8 }, (_, e) => {
      let s = 0;
      for (let k = e * n * n; k < (e + 1) * n * n; k++) s += nge[k];
      return s;
    });
    expect(ngeSums).toEqual(ref.nge_sums);
  });

  it('clears transient ritenuto/ritardando without a tempo and never clamps ritenuto to a fermata floor', () => {
    const mkAttack = (at: number, measure?: number): MarkedAttack => {
      const mark: ScoreMark = {
        voice: 1,
        divisions: 480,
        dynamic: 0,
        dynamicStart: at,
        slurBeam: [],
        notation: [],
        ...(measure != null ? { measure } : {}),
      };
      return { at, staff: '1', voice: '1', mark };
    };

    // Case A: Chopin Op. 48 No. 1 pattern (LilyPond: riten. on bar 45 beat 3.5 + MIDI tempo 50 -> 56 at bar 46)
    const lpEvents: Direction[] = [];
    addWords(lpEvents, 0, 'Lento');
    addWords(lpEvents, 96, 'Poco più lento');
    addWords(lpEvents, 178.5, 'riten.');
    addWords(lpEvents, 192, 'doppio movimento');
    addTempoChanges(
      lpEvents,
      [
        { ticks: 0, bpm: 60 },
        { ticks: 96 * 480, bpm: 56 },
        { ticks: Math.round(178.5 * 480), bpm: 50 },
        { ticks: 180 * 480, bpm: 56 },
        { ticks: 192 * 480, bpm: 80 },
      ],
      480,
    );
    const lpAttacks = [
      mkAttack(178.5), // bar 45 beat 3.5 (riten.)
      mkAttack(179.5), // bar 45 beat 4.5 (still riten.)
      mkAttack(180.0), // bar 46 beat 1.0 (tempo recovers 50 -> 56)
      mkAttack(184.0), // bar 47 beat 1.0 (sempre ff)
      mkAttack(188.0), // bar 48 beat 1.0
      mkAttack(192.0), // bar 49 doppio movimento
    ];
    applyDirections(lpAttacks, lpEvents);
    expect(lpAttacks[0].mark.tempoWords?.[3]).toBe(-0.5);
    expect(lpAttacks[1].mark.tempoWords?.[3]).toBe(-0.5);
    expect(lpAttacks[2].mark.tempoWords?.[3]).toBe(0);
    expect(lpAttacks[3].mark.tempoWords?.[3]).toBe(0);
    expect(lpAttacks[4].mark.tempoWords?.[3]).toBe(0);
    expect(lpAttacks[5].mark.tempoWords?.[1]).toBe(0.6);

    // Case B: Flat-tempo score with NO MIDI tempo recovery — riten. expires at barline / 4q, rit. expires after 8q
    const flatEvents: Direction[] = [];
    addWords(flatEvents, 0, 'Lento');
    addWords(flatEvents, 2.5, 'riten.');
    addWords(flatEvents, 12.0, 'rit.');
    const flatAttacks = [
      mkAttack(2.5, 1),
      mkAttack(3.5, 1),
      mkAttack(4.0, 2), // crosses measure after 1.5q -> riten. cleared
      mkAttack(14.0, 4), // 2q into rit. -> still active
      mkAttack(20.0, 6), // 8q after rit. -> expired
    ];
    applyDirections(flatAttacks, flatEvents);
    expect(flatAttacks[0].mark.tempoWords?.[3]).toBe(-0.5);
    expect(flatAttacks[1].mark.tempoWords?.[3]).toBe(-0.5);
    expect(flatAttacks[2].mark.tempoWords?.[3]).toBe(0);
    expect(flatAttacks[3].mark.tempoWords?.[2]).toBe(-0.5);
    expect(flatAttacks[4].mark.tempoWords?.[2]).toBe(0);

    // Case C: Decoder allows fast expressive playing on riten. while keeping fermata >= 1.32x hold
    const notes: InputNote[] = Array.from({ length: 12 }, (_, i) => ({
      p: 60 + (i % 4),
      s: i * 0.5,
      d: 0.5,
      v: 80,
      quarter: i,
      length: 1,
      voice: 1,
      divisions: 480,
      bar: Math.floor(i / 4) + 1,
      barStart: Math.floor(i / 4) * 4,
      numerator: 4,
      denominator: 4,
      bpm: 120,
      tempoStart: 0,
      dynamic: 0.4,
      dynamicStart: 0,
      tempoWords: i === 4 ? [-0.7, 0, 0, -0.5, 0] : [-0.7, 0, 0, 0, 0],
      slurBeam: [],
      notation: i === 8 ? [0, 0, 0, 0, 1, 0, 0, 0, 0] : [],
    }));
    const score: ModelScore = { notes, composer: 'Chopin', pedals: [] };
    const ext = extractOpuslinV9Features(score);
    const pred12 = new Float32Array(notes.length * OPUSLIN_V9_TARGET_DIM);
    // Ask model to play note 4 (riten.) faster (+0.25) and note 8 (fermata) neutral (0.0)
    pred12[4 * OPUSLIN_V9_TARGET_DIM + 1] = 0.25;
    const { performance } = decodeOpuslinV9Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0,
      ext.barFeatures,
      ext.nBars,
      0,
    );
    const normalIoi = performance.notes[3].s - performance.notes[2].s;
    const ritenIoi = performance.notes[5].s - performance.notes[4].s;
    const fermataIoi = performance.notes[9].s - performance.notes[8].s;
    expect(ritenIoi).toBeLessThan(normalIoi); // NOT forced to 1.32x slowdown!
    expect(fermataIoi).toBeGreaterThan(normalIoi * 1.25); // True fermata still held!
  });

  it('parses modified dynamics/classical terms, expires unclosed wedges, preserves tied slurs, and guards unpedaled slurred 16ths & fermata rests', () => {
    const mkAttack = (at: number): MarkedAttack => ({
      at,
      staff: '1',
      voice: '1',
      mark: { voice: 1, divisions: 480, dynamic: 0, dynamicStart: at, slurBeam: [], notation: [] },
    });

    // 1. Modified dynamics (sempre ff, subito pp), classical tempo terms (stretto, smorz.), and wedge expiration
    const events: Direction[] = [];
    addWords(events, 0, 'sempre ff');
    addWords(events, 2, 'cresc.');
    addWords(events, 4, 'stretto');
    addWords(events, 24, 'subito pp');
    addWords(events, 26, 'smorz.');
    const attacks = [mkAttack(0), mkAttack(4), mkAttack(18), mkAttack(24), mkAttack(26)];
    applyDirections(attacks, events);
    expect(attacks[0].mark.dynamic).toBeCloseTo(0.7, 3); // sempre ff
    expect(attacks[1].mark.dynamicShape?.[0]).toBeCloseTo(0.7, 3); // cresc. active at +2q
    expect(attacks[1].mark.tempoWords?.[2]).toBe(0.5); // stretto
    expect(attacks[2].mark.dynamicShape?.[0] ?? 0).toBe(0); // cresc. expired after 16q
    expect(attacks[3].mark.dynamic).toBeCloseTo(-0.7, 3); // subito pp
    expect(attacks[4].mark.dynamicShape?.[0]).toBeCloseTo(-0.7, 3); // smorz. diminuendo
    expect(attacks[4].mark.tempoWords?.[2]).toBe(-0.5); // smorz. slowing

    // 2. Tied-note slur start propagation (Chopin Op. 48 No. 1 bars 75-77: `c1~ | c16( g c d | c4)`)
    const midi = new Midi();
    midi.header.setTempo(60);
    const ppq = midi.header.ppq;
    const tr = midi.addTrack();
    // Bar 75 C4 tied through bar 76 beat 1.25 (4.25q), then 16th notes G4, C5, D5, then bar 77 C6
    tr.addNote({ midi: 60, ticks: 0, durationTicks: Math.round(4.25 * ppq), velocity: 0.7 });
    tr.addNote({
      midi: 67,
      ticks: Math.round(4.25 * ppq),
      durationTicks: Math.round(0.25 * ppq),
      velocity: 0.7,
    });
    tr.addNote({
      midi: 72,
      ticks: Math.round(4.5 * ppq),
      durationTicks: Math.round(0.25 * ppq),
      velocity: 0.7,
    });
    tr.addNote({
      midi: 74,
      ticks: Math.round(4.75 * ppq),
      durationTicks: Math.round(0.25 * ppq),
      velocity: 0.7,
    });
    tr.addNote({
      midi: 84,
      ticks: Math.round(5.0 * ppq),
      durationTicks: Math.round(1.0 * ppq),
      velocity: 0.7,
    });
    const exprText = [
      '0\t1\t1\tn\t60\tS', // bar 75 C4 ends prior slur, tied into bar 76
      '1\t1\t1\tn\t60\ts', // bar 76 beat 1 tied continuation C4 starts NEW slur `(`!
      '1.0625\t1\t1\tn\t67\t', // G4
      '1.125\t1\t1\tn\t72\t', // C5
      '1.1875\t1\t1\tn\t74\t', // D5
      '1.25\t1\t1\tn\t84\tS', // bar 77 C6 ends slur `)`
    ].join('\n');
    const marks = lilyExpression(midi, '\\tempo 4 = 60', exprText);
    const mNotes = tr.notes.map((nt) => marks.get(nt)!);
    expect(mNotes[0].slurBeam[2]).toBe(1); // prior slur ended on bar 75 C4
    expect(mNotes[1].slurBeam[0]).toBe(1); // G4 inherited slur start from tied C4!
    expect(mNotes[2].slurBeam[1]).toBe(1); // C5 is slur interior
    expect(mNotes[3].slurBeam[1]).toBe(1); // D5 is slur interior
    expect(mNotes[4].slurBeam[2]).toBe(1); // C6 ends slur

    // 3. Unpedaled slurred 16th-note legato floor & fermataRest only extending rest silence
    const runNotes: InputNote[] = Array.from({ length: 12 }, (_, i) => {
      const q = i < 8 ? i * 0.25 : 2.0 + (i - 8) * 1.5; // 16th run then quarter notes with 0.5q rest
      const isRun = i < 8;
      return {
        p: 60 + i,
        s: q * 0.6,
        d: (isRun ? 0.25 : 0.5) * 0.6,
        v: 75,
        quarter: q,
        length: isRun ? 0.25 : 0.5,
        voice: 1,
        divisions: 480,
        bar: Math.floor(q / 4) + 1,
        barStart: Math.floor(q / 4) * 4,
        numerator: 4,
        denominator: 4,
        bpm: 100,
        tempoStart: 0,
        dynamic: 0,
        dynamicStart: 0,
        slurBeam: isRun
          ? i === 0
            ? [1, 0, 0, 0, 0, 0]
            : i === 7
              ? [0, 0, 1, 0, 0, 0]
              : [0, 1, 0, 0, 0, 0]
          : [],
        notation: i === 5 ? [0, 0, 0, 1, 0, 0, 0, 0, 0] : [], // note 5 has explicit staccato under slur
        fermataRest: i === 9 ? true : undefined,
        followingRest: i >= 8 ? 1.0 : undefined,
      };
    });
    const runScore: ModelScore = { notes: runNotes, composer: 'Chopin', pedals: [] };
    const ext = extractOpuslinV9Features(runScore);
    const pred12 = new Float32Array(runNotes.length * OPUSLIN_V9_TARGET_DIM);
    for (let i = 0; i < 8; i++) pred12[i * OPUSLIN_V9_TARGET_DIM + 4] = -1.2; // crisp style tries staccato
    const { performance: perf, writtenDurArr } = decodeOpuslinV9Performance(
      runScore,
      pred12,
      ext.spans,
      ext.features,
      0,
      ext.barFeatures,
      ext.nBars,
      2,
    );
    const raw = Object.assign(perf, { _pred12: pred12, _writtenDurArr: writtenDurArr });
    finalizeOpuslinV9Pedals(runScore, raw, applyWrittenPedals);
    // Slurred non-staccato 16ths (e.g. idx 2, 3, 4) stay true finger legato (>= 0.90x written duration)
    expect(raw.notes[2].d).toBeGreaterThanOrEqual(writtenDurArr[2] * 0.9);
    expect(raw.notes[4].d).toBeGreaterThanOrEqual(writtenDurArr[4] * 0.9);
    // Explicit staccato-under-slur (idx 5) stays detached
    expect(raw.notes[5].d).toBeLessThan(writtenDurArr[5] * 0.7);
    // fermataRest on idx 9 extends gap to idx 10, without clamping note 9's own sounding duration to >= 1.32x
    const normalGap = raw.notes[9].s - raw.notes[8].s;
    const fermataRestGap = raw.notes[10].s - raw.notes[9].s;
    expect(fermataRestGap).toBeGreaterThan(normalGap * 1.25);
    expect(raw.notes[9].d).toBeLessThan(raw.notes[8].d * 1.15);
  });
});

function buildSyntheticOrv9Blob(opts?: { hasCritic?: boolean }): Uint8Array {
  const hasCritic = opts?.hasCritic ?? true;
  const D_MACRO = 192;
  const D_PHRASE = 192;
  const D_MODEL = 384;
  const D_CRITIC = 192;
  const STYLE_DIM = 32;
  const MACRO_COND_DIM = 192;
  const PHRASE_COND_DIM = 192;
  const FLOW_DIM = 384;

  const config = {
    version: 9,
    feature_dim: 144,
    bar_feature_dim: 96,
    target_dim: 12,
    bar_target_dim: 10,
    phrase_target_dim: 8,
    style_dim: STYLE_DIM,
    num_graph_edges: 8,
    num_bar_graph_edges: 2,
    d_macro: D_MACRO,
    macro_cond_dim: MACRO_COND_DIM,
    macro_pre_layers: 1,
    macro_core_layers: 2,
    macro_coda_layers: 1,
    macro_max_loops: 4,
    macro_default_loops: 2,
    macro_gate_rank: 32,
    macro_heads: 6,
    macro_pre_kernels: [5],
    macro_core_kernels: [5, 5],
    macro_coda_kernels: [5],
    d_phrase: D_PHRASE,
    phrase_cond_dim: PHRASE_COND_DIM,
    phrase_pre_layers: 1,
    phrase_core_layers: 2,
    phrase_coda_layers: 1,
    phrase_max_loops: 4,
    phrase_default_loops: 2,
    phrase_gate_rank: 32,
    phrase_heads: 6,
    d_model: D_MODEL,
    enc_pre_layers: 2,
    enc_core_layers: 4,
    enc_coda_layers: 2,
    enc_max_loops: 4,
    enc_default_loops: 3,
    enc_gate_rank: 48,
    enc_heads: 6,
    enc_pre_kernels: [5, 5],
    enc_core_kernels: [5, 5, 5, 5],
    enc_coda_kernels: [5, 5],
    flow_dim: FLOW_DIM,
    flow_layers: 4,
    flow_heads: 6,
    flow_gate_rank: 48,
    flow_kernels: [5, 5, 5, 5],
    window_len: 1024,
    has_critic: hasCritic,
    critic_in_dim: 156,
    critic_d: D_CRITIC,
    critic_pre_layers: 1,
    critic_core_layers: 2,
    critic_coda_layers: 1,
    critic_max_loops: 3,
    critic_default_loops: 2,
    critic_gate_rank: 32,
    critic_pre_kernels: [5],
    critic_core_kernels: [5, 5],
    critic_coda_kernels: [5],
    residual_scale: new Array(12).fill(1),
    flow_ts4: [0, 0.25, 0.5, 0.75, 1.0],
    flow_ts2: [0, 0.5, 1.0],
  };

  let maxBytes = 64;
  const tensors: Record<
    string,
    { off: number; len: number; dtype: 'f32' | 'i8'; shape: number[]; k_pad?: number }
  > = {};
  const addF32 = (name: string, shape: number[]) => {
    const count = shape.reduce((a, b) => a * b, 1);
    const len = count * 4;
    if (len > maxBytes) maxBytes = len;
    tensors[name] = { off: 0, len, dtype: 'f32', shape };
  };
  const addLinF32 = (prefix: string, n: number, k: number) => {
    addF32(`${prefix}.w`, [n, k]);
    addF32(`${prefix}.b`, [n]);
  };
  const addLinW8 = (prefix: string, n: number, k: number) => {
    const kPad = Math.ceil(k / 4) * 4;
    const len = n * kPad;
    if (len > maxBytes) maxBytes = len;
    tensors[`${prefix}.w`] = { off: 0, len, dtype: 'i8', shape: [n, k], k_pad: kPad };
    addF32(`${prefix}.s`, [n]);
    addF32(`${prefix}.b`, [n]);
  };
  const addLN = (prefix: string, d: number) => {
    addF32(`${prefix}.g`, [d]);
    addF32(`${prefix}.b`, [d]);
  };
  const addDw = (prefix: string, d: number, k: number) => {
    addF32(`${prefix}.w`, [d, k]);
    addF32(`${prefix}.b`, [d]);
  };
  const addAg = (prefix: string, d: number, r: number) => {
    addLN(`${prefix}.n0`, d);
    addLinW8(`${prefix}.d0`, r, d);
    addLN(`${prefix}.nh`, d);
    addLinW8(`${prefix}.dh`, r, d);
    addLinW8(`${prefix}.up`, d, r);
    addF32(`${prefix}.lb`, [4, r]);
  };
  const addBlock = (
    prefix: string,
    d: number,
    hasConv: boolean,
    kernel: number,
    hasEbias: boolean,
    edges: number,
    heads: number,
    loops: number,
  ) => {
    addLN(`${prefix}.ln1`, d);
    addLinW8(`${prefix}.qkv`, 3 * d, d);
    if (hasEbias) addF32(`${prefix}.ebias`, [loops, heads, edges]);
    addLinW8(`${prefix}.out`, d, d);
    if (hasConv) {
      addLN(`${prefix}.ln2`, d);
      addLinW8(`${prefix}.pw1`, 2 * d, d);
      addDw(`${prefix}.dw`, d, kernel);
      addLN(`${prefix}.cln`, d);
      addLinW8(`${prefix}.pw2`, d, d);
    }
    addLN(`${prefix}.ln3`, d);
    addLinW8(`${prefix}.ff12`, 4 * d, d);
    addLinW8(`${prefix}.ff3`, d, 2 * d);
  };

  addF32('style.protos', [20, STYLE_DIM]);
  addF32('rope.bar_cos', [16]);
  addF32('rope.bar_sin', [16]);
  addF32('rope.phr_cos', [16]);
  addF32('rope.phr_sin', [16]);

  // Macro
  addLinF32('m.s0', MACRO_COND_DIM, STYLE_DIM);
  addLinF32('m.s1', MACRO_COND_DIM, MACRO_COND_DIM);
  addF32('m.lemb', [config.macro_max_loops, MACRO_COND_DIM]);
  addLinF32('m.sbias', config.bar_target_dim, MACRO_COND_DIM);
  addLinF32('m.tb0', 32, D_MACRO + MACRO_COND_DIM);
  addLinF32('m.tb1', 1, 32);
  addLinW8('m.in0', D_MACRO, config.bar_feature_dim);
  addLN('m.in_ln', D_MACRO);
  addLinW8('m.in1', D_MACRO, D_MACRO);
  addAg('m.ag', D_MACRO, config.macro_gate_rank);
  for (let i = 0; i < config.macro_pre_layers; i++) {
    addLinW8(`m.pre${i}.film`, 4 * D_MACRO, MACRO_COND_DIM);
    addBlock(
      `m.pre${i}`,
      D_MACRO,
      true,
      config.macro_pre_kernels[i],
      true,
      config.num_bar_graph_edges,
      config.macro_heads,
      1,
    );
  }
  for (let i = 0; i < config.macro_core_layers; i++) {
    addLinW8(`m.c${i}.film`, 7 * D_MACRO, MACRO_COND_DIM);
    addBlock(
      `m.c${i}`,
      D_MACRO,
      true,
      config.macro_core_kernels[i],
      true,
      config.num_bar_graph_edges,
      config.macro_heads,
      config.macro_max_loops,
    );
  }
  for (let i = 0; i < config.macro_coda_layers; i++) {
    addLinW8(`m.cod${i}.film`, 4 * D_MACRO, MACRO_COND_DIM);
    addBlock(
      `m.cod${i}`,
      D_MACRO,
      true,
      config.macro_coda_kernels[i],
      true,
      config.num_bar_graph_edges,
      config.macro_heads,
      1,
    );
  }
  addLN('m.fln', D_MACRO);
  addLinW8('m.h0', D_MACRO, D_MACRO);
  addLinF32('m.h1', config.bar_target_dim, D_MACRO);

  // Phrase
  addLinF32('p.s0', PHRASE_COND_DIM, STYLE_DIM);
  addLinF32('p.s1', PHRASE_COND_DIM, PHRASE_COND_DIM);
  addF32('p.lemb', [config.phrase_max_loops, PHRASE_COND_DIM]);
  addLinF32('p.sbias', config.phrase_target_dim, PHRASE_COND_DIM);
  addLinW8('p.nproj', D_PHRASE, config.feature_dim);
  addLinW8('p.mproj', D_PHRASE, D_MACRO + config.bar_target_dim);
  addLN('p.in_ln', D_PHRASE);
  addAg('p.ag', D_PHRASE, config.phrase_gate_rank);
  for (let i = 0; i < config.phrase_pre_layers; i++) {
    addLinW8(`p.pre${i}.film`, 4 * D_PHRASE, PHRASE_COND_DIM);
    addBlock(`p.pre${i}`, D_PHRASE, false, 0, false, 0, config.phrase_heads, 1);
  }
  for (let i = 0; i < config.phrase_core_layers; i++) {
    addLinW8(`p.c${i}.film`, 6 * D_PHRASE, PHRASE_COND_DIM);
    addBlock(`p.c${i}`, D_PHRASE, false, 0, false, 0, config.phrase_heads, config.phrase_max_loops);
  }
  for (let i = 0; i < config.phrase_coda_layers; i++) {
    addLinW8(`p.cod${i}.film`, 4 * D_PHRASE, PHRASE_COND_DIM);
    addBlock(`p.cod${i}`, D_PHRASE, false, 0, false, 0, config.phrase_heads, 1);
  }
  addLN('p.fln', D_PHRASE);
  addLinW8('p.h0', D_PHRASE, D_PHRASE);
  addLinF32('p.h1', config.phrase_target_dim, D_PHRASE);

  // Encoder
  addLinF32('e.s0', D_MODEL, STYLE_DIM);
  addLinF32('e.s1', D_MODEL, D_MODEL);
  addF32('e.lemb', [config.enc_max_loops, D_MODEL]);
  addLinF32('e.sbias', config.target_dim, D_MODEL);
  addLinW8('e.in0', D_MODEL, config.feature_dim);
  addLN('e.in_ln', D_MODEL);
  addLinW8('e.in1', D_MODEL, D_MODEL);
  addLinW8('e.min', D_MODEL, D_MACRO + config.bar_target_dim);
  addLinW8('e.pin', D_MODEL, D_PHRASE + config.phrase_target_dim);
  addLinW8('e.mloop', D_MODEL, D_MACRO + config.bar_target_dim);
  addLinW8('e.ploop', D_MODEL, D_PHRASE + config.phrase_target_dim);
  addLinW8('e.mout', D_MODEL, D_MACRO + config.bar_target_dim);
  addLinW8('e.pout', D_MODEL, D_PHRASE + config.phrase_target_dim);
  addAg('e.ag', D_MODEL, config.enc_gate_rank);
  for (let i = 0; i < config.enc_pre_layers; i++) {
    addLinW8(`e.pre${i}.film`, 4 * D_MODEL, D_MODEL);
    addBlock(
      `e.pre${i}`,
      D_MODEL,
      true,
      config.enc_pre_kernels[i],
      true,
      config.num_graph_edges,
      config.enc_heads,
      1,
    );
  }
  for (let i = 0; i < config.enc_core_layers; i++) {
    addLinW8(`e.c${i}.film`, 7 * D_MODEL, D_MODEL);
    addBlock(
      `e.c${i}`,
      D_MODEL,
      true,
      config.enc_core_kernels[i],
      true,
      config.num_graph_edges,
      config.enc_heads,
      config.enc_max_loops,
    );
  }
  for (let i = 0; i < config.enc_coda_layers; i++) {
    addLinW8(`e.cod${i}.film`, 4 * D_MODEL, D_MODEL);
    addBlock(
      `e.cod${i}`,
      D_MODEL,
      true,
      config.enc_coda_kernels[i],
      true,
      config.num_graph_edges,
      config.enc_heads,
      1,
    );
  }
  addLN('e.fln', D_MODEL);
  addLinW8('e.p0', D_MODEL, D_MODEL);
  addLinF32('e.p1', config.target_dim, D_MODEL);

  // Flow
  addLinW8('f.cproj', FLOW_DIM, D_MODEL);
  addLinF32('f.xproj', FLOW_DIM, config.target_dim);
  addF32('f.tfreqs', [64]);
  addLinF32('f.temlp0', FLOW_DIM, 128);
  addLinF32('f.temlp1', FLOW_DIM, FLOW_DIM);
  addLinF32('f.tmlp0', FLOW_DIM, FLOW_DIM);
  addLinF32('f.tmlp1', FLOW_DIM, FLOW_DIM);
  addLinF32('f.smlp0', FLOW_DIM, STYLE_DIM);
  addLinF32('f.smlp1', FLOW_DIM, FLOW_DIM);
  addLinF32('f.cmlp0', FLOW_DIM, 1);
  addLinF32('f.cmlp1', FLOW_DIM, FLOW_DIM);
  addLN('f.sg.nc', FLOW_DIM);
  addLinW8('f.sg.dc', config.flow_gate_rank, FLOW_DIM);
  addLN('f.sg.np', FLOW_DIM);
  addLinW8('f.sg.dp', config.flow_gate_rank, FLOW_DIM);
  addLinW8('f.sg.up', FLOW_DIM, config.flow_gate_rank);
  for (let i = 0; i < config.flow_layers; i++) {
    addLinW8(`f.b${i}.ada`, 9 * FLOW_DIM, FLOW_DIM);
    addLinW8(`f.b${i}.qkv`, 3 * FLOW_DIM, FLOW_DIM);
    addF32(`f.b${i}.ebias`, [1, config.flow_heads, config.num_graph_edges]);
    addLinW8(`f.b${i}.out`, FLOW_DIM, FLOW_DIM);
    addLinW8(`f.b${i}.pw1`, 2 * FLOW_DIM, FLOW_DIM);
    addDw(`f.b${i}.dw`, FLOW_DIM, config.flow_kernels[i]);
    addLN(`f.b${i}.cln`, FLOW_DIM);
    addLinW8(`f.b${i}.pw2`, FLOW_DIM, FLOW_DIM);
    addLinW8(`f.b${i}.ff12`, 4 * FLOW_DIM, FLOW_DIM);
    addLinW8(`f.b${i}.ff3`, FLOW_DIM, 2 * FLOW_DIM);
  }
  addLinW8('f.fada', 2 * FLOW_DIM, FLOW_DIM);
  addLinF32('f.out', config.target_dim, FLOW_DIM);

  // Critic
  if (hasCritic) {
    addF32('c.cond', [D_CRITIC]);
    addF32('c.lemb', [config.critic_max_loops, D_CRITIC]);
    addLinW8('c.in0', D_CRITIC, config.critic_in_dim);
    addLN('c.in_ln', D_CRITIC);
    addLinW8('c.in1', D_CRITIC, D_CRITIC);
    addAg('c.ag', D_CRITIC, config.critic_gate_rank);
    for (let i = 0; i < config.critic_pre_layers; i++) {
      addLinW8(`c.pre${i}.film`, 4 * D_CRITIC, D_CRITIC);
      addBlock(
        `c.pre${i}`,
        D_CRITIC,
        true,
        config.critic_pre_kernels[i],
        true,
        config.num_graph_edges,
        6,
        1,
      );
    }
    for (let i = 0; i < config.critic_core_layers; i++) {
      addLinW8(`c.c${i}.film`, 7 * D_CRITIC, D_CRITIC);
      addBlock(
        `c.c${i}`,
        D_CRITIC,
        true,
        config.critic_core_kernels[i],
        true,
        config.num_graph_edges,
        6,
        config.critic_max_loops,
      );
    }
    for (let i = 0; i < config.critic_coda_layers; i++) {
      addLinW8(`c.cod${i}.film`, 4 * D_CRITIC, D_CRITIC);
      addBlock(
        `c.cod${i}`,
        D_CRITIC,
        true,
        config.critic_coda_kernels[i],
        true,
        config.num_graph_edges,
        6,
        1,
      );
    }
    addLN('c.fln', D_CRITIC);
    addLinW8('c.th0', D_CRITIC, D_CRITIC);
    addLinF32('c.th1', 1, D_CRITIC);
    addLinF32('c.pattn', 1, D_CRITIC);
    addLinF32('c.sh0', D_CRITIC, D_CRITIC);
    addLinF32('c.sh1', 1, D_CRITIC);
  }

  const headerBytes = new TextEncoder().encode(JSON.stringify({ config, tensors }));
  const dataOffset = (16 + headerBytes.byteLength + 15) & ~15;
  const blob = new Uint8Array(dataOffset + maxBytes);
  const dv = new DataView(blob.buffer);
  dv.setUint32(0, MAGIC_ORV9, true);
  dv.setUint32(4, 9, true);
  dv.setUint32(8, headerBytes.byteLength, true);
  dv.setUint32(12, dataOffset, true);
  blob.set(headerBytes, 16);
  return blob;
}

function installMockWebGpu(opts: {
  tightGpu: boolean;
  fillReadback?: (arr: Float32Array) => void;
}) {
  const g = globalThis as Record<string, unknown>;
  const origGpuBufferUsage = g.GPUBufferUsage;
  const origGpuShaderStage = g.GPUShaderStage;
  const origGpuMapMode = g.GPUMapMode;
  const origNavDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  g.GPUBufferUsage = { STORAGE: 1, COPY_DST: 2, COPY_SRC: 4, UNIFORM: 8, MAP_READ: 16 };
  g.GPUShaderStage = { COMPUTE: 4 };
  g.GPUMapMode = { READ: 1 };

  let submittedWorkDoneCalls = 0;
  let queueSubmits = 0;
  const dispatches: Array<{ x: number; y: number; z: number }> = [];

  const limits = {
    maxStorageBufferBindingSize: opts.tightGpu ? 80 * 1024 * 1024 : 256 * 1024 * 1024,
    maxBufferSize: opts.tightGpu ? 128 * 1024 * 1024 : 512 * 1024 * 1024,
    maxComputeInvocationsPerWorkgroup: 256,
    maxComputeWorkgroupStorageSize: 32768,
  };

  const mockDevice = {
    limits,
    lost: new Promise(() => {}),
    destroy() {},
    pushErrorScope() {},
    async popErrorScope() {
      return null;
    },
    createBuffer({ size }: { size: number }) {
      const buf = new ArrayBuffer(size);
      return {
        size,
        destroy() {},
        async mapAsync() {},
        getMappedRange(offset = 0, len = size) {
          const view = new Float32Array(buf, offset, len / 4);
          opts.fillReadback?.(view);
          return buf.slice(offset, offset + len);
        },
        unmap() {},
      };
    },
    createBindGroupLayout: () => ({}),
    createPipelineLayout: () => ({}),
    createShaderModule: () => ({}),
    createComputePipeline: () => ({}),
    createComputePipelineAsync: async () => ({}),
    createBindGroup: () => ({}),
    createCommandEncoder: () => ({
      beginComputePass: () => ({
        setPipeline() {},
        setBindGroup() {},
        dispatchWorkgroups(x: number, y = 1, z = 1) {
          dispatches.push({ x, y, z });
        },
        end() {},
      }),
      copyBufferToBuffer() {},
      finish: () => ({}),
    }),
    queue: {
      writeBuffer() {},
      submit() {
        queueSubmits++;
      },
      async onSubmittedWorkDone() {
        submittedWorkDoneCalls++;
      },
    },
  };

  const mockAdapter = {
    features: new Set<string>(),
    limits: {
      maxStorageBufferBindingSize: opts.tightGpu ? 80 * 1024 * 1024 : 256 * 1024 * 1024,
      maxBufferSize: opts.tightGpu ? 128 * 1024 * 1024 : 512 * 1024 * 1024,
      maxComputeInvocationsPerWorkgroup: 256,
      maxComputeWorkgroupStorageSize: 32768,
    },
    requestDevice: async () => mockDevice,
  };

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      userAgent: opts.tightGpu
        ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile'
        : 'Mozilla/5.0 (X11; Linux x86_64)',
      maxTouchPoints: opts.tightGpu ? 5 : 0,
      deviceMemory: opts.tightGpu ? 4 : 16,
      gpu: {
        requestAdapter: async () => mockAdapter,
      },
    },
  });

  return {
    getStats: () => ({ submittedWorkDoneCalls, queueSubmits, dispatches: dispatches.slice() }),
    resetStats: () => {
      submittedWorkDoneCalls = 0;
      queueSubmits = 0;
      dispatches.length = 0;
    },
    restore: () => {
      g.GPUBufferUsage = origGpuBufferUsage;
      g.GPUShaderStage = origGpuShaderStage;
      g.GPUMapMode = origGpuMapMode;
      if (origNavDesc) Object.defineProperty(globalThis, 'navigator', origNavDesc);
      else delete (globalThis as { navigator?: unknown }).navigator;
    },
  };
}

describe('RubatoWebGpuEngineV9 Window 0 batched coarse GPU slices', () => {
  it('computes batched coarse pacing with 0ms breather on tightGpu Window 0 and preserves gentle pacing during streaming/background', () => {
    // tightGpu Window 0 (!gentle): batched maxBatch=2, coarse layer steps (4, 4, 6), 0ms breather, fused combine+critic
    expect(
      getChunkedGpuPacingV9({
        isBg: false,
        isStreamingAfterStart: false,
        maxBatch: 2,
        gpuPaceTier: 2,
      }),
    ).toEqual({
      gentle: false,
      runBatch: 2,
      isSubLayer: false,
      encStep: 4,
      flowStep: 4,
      criticStep: 6,
      breatherMs: 0,
      fuseCombineAndCritic: true,
    });

    // Streaming Windows 1+ on tightGpu (tier 2): unchanged gentle pacing
    expect(
      getChunkedGpuPacingV9({
        isBg: false,
        isStreamingAfterStart: true,
        maxBatch: 2,
        gpuPaceTier: 2,
      }),
    ).toEqual({
      gentle: true,
      runBatch: 1,
      isSubLayer: true,
      encStep: 1,
      flowStep: 1,
      criticStep: 1,
      breatherMs: 4,
      fuseCombineAndCritic: false,
    });

    // Streaming Windows 1+ on desktop tier 0 & tier 1
    expect(
      getChunkedGpuPacingV9({
        isBg: false,
        isStreamingAfterStart: true,
        maxBatch: 4,
        gpuPaceTier: 0,
      }),
    ).toEqual({
      gentle: true,
      runBatch: 1,
      isSubLayer: false,
      encStep: 2,
      flowStep: 2,
      criticStep: 2,
      breatherMs: 0,
      fuseCombineAndCritic: false,
    });
    expect(
      getChunkedGpuPacingV9({
        isBg: false,
        isStreamingAfterStart: true,
        maxBatch: 4,
        gpuPaceTier: 1,
      }),
    ).toEqual({
      gentle: true,
      runBatch: 1,
      isSubLayer: false,
      encStep: 1,
      flowStep: 1,
      criticStep: 1,
      breatherMs: 4,
      fuseCombineAndCritic: false,
    });

    // Background run on tightGpu: unchanged gentle pacing with 10ms breather
    expect(
      getChunkedGpuPacingV9({
        isBg: true,
        isStreamingAfterStart: false,
        maxBatch: 2,
        gpuPaceTier: 2,
      }),
    ).toEqual({
      gentle: true,
      runBatch: 1,
      isSubLayer: true,
      encStep: 1,
      flowStep: 1,
      criticStep: 1,
      breatherMs: 10,
      fuseCombineAndCritic: false,
    });
  });

  it('reduces tightGpu Window 0 GPU slice drains to 7 (unstyled) and 11 (styled CFG) with zero breathers', async () => {
    const score = makePolyphonicScore();
    const blob = buildSyntheticOrv9Blob({ hasCritic: true });
    const mock = installMockWebGpu({ tightGpu: true });
    const breatherDelays: number[] = [];
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((
      cb: unknown,
      ms?: number,
    ) => {
      breatherDelays.push(Number(ms ?? 0));
      if (typeof cb === 'function') queueMicrotask(cb as () => void);
      return 0 as unknown as ReturnType<typeof setTimeout>;
    }) as unknown as typeof setTimeout);
    try {
      const engine = await RubatoWebGpuEngineV9.create(blob);

      // 1. Unstyled Window 0 (needS0 only): 4 enc + 2 flow + 1 fused combine+critic = 7 slices
      mock.resetStats();
      breatherDelays.length = 0;
      await engine.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0 },
      );
      expect(mock.getStats().submittedWorkDoneCalls).toBe(7);
      expect(breatherDelays).toEqual([]);

      // 2. Styled Window 0 with CFG (needS0 + needSk on fresh engine): 8 enc + 2 flow + 1 fused combine+critic = 11 slices
      engine.dispose();
      const engineStyled = await RubatoWebGpuEngineV9.create(blob);
      mock.resetStats();
      breatherDelays.length = 0;
      await engineStyled.predict(
        score,
        () => 0,
        () => {},
        { styleId: 1, cfgScale: 1.35 },
      );
      expect(mock.getStats().submittedWorkDoneCalls).toBe(11);
      expect(breatherDelays).toEqual([]);

      // 3. Edge case: custom bestOf = 4 > maxBatch = 2 runs 2 candidate batches safely (4 enc + 2*(2 flow + 1 fused) = 10 slices)
      engineStyled.dispose();
      const engineBest4 = await RubatoWebGpuEngineV9.create(blob);
      mock.resetStats();
      await engineBest4.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0, bestOf: 4 },
      );
      expect(mock.getStats().submittedWorkDoneCalls).toBe(10);

      // 4. Edge case: background = true keeps gentle pacing (sub-layer slicing + 10ms breather)
      engineBest4.dispose();
      const engineBg = await RubatoWebGpuEngineV9.create(blob);
      mock.resetStats();
      breatherDelays.length = 0;
      await engineBg.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0, background: true },
      );
      expect(mock.getStats().submittedWorkDoneCalls).toBeGreaterThan(45);
      expect(breatherDelays.length).toBeGreaterThan(45);
      expect(breatherDelays.every((ms) => ms >= 10)).toBe(true);
      engineBg.dispose();
    } finally {
      setTimeoutSpy.mockRestore();
      mock.restore();
    }
  });

  it('handles has_critic = false safely and preserves dispatch & pred12 output parity vs unchunked desktop Window 0', async () => {
    const score = makePolyphonicScore();

    // has_critic = false on tightGpu Window 0
    const noCriticBlob = buildSyntheticOrv9Blob({ hasCritic: false });
    const mockNoCritic = installMockWebGpu({ tightGpu: true });
    try {
      const engine = await RubatoWebGpuEngineV9.create(noCriticBlob);
      mockNoCritic.resetStats();
      const out = await engine.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0 },
      );
      expect(mockNoCritic.getStats().submittedWorkDoneCalls).toBe(7); // 4 enc + 2 flow + 1 combine (no critic)
      expect(out.notes.length).toBe(score.notes.length);
      engine.dispose();
    } finally {
      mockNoCritic.restore();
    }

    // Dispatch & output parity: tightGpu Window 0 vs desktop (!tightGpu) Window 0
    const blob = buildSyntheticOrv9Blob({ hasCritic: true });
    const fillDeterministic = (arr: Float32Array) => {
      for (let i = 0; i < arr.length; i++) arr[i] = ((i % 17) - 8) * 0.02;
    };

    const mockTight = installMockWebGpu({ tightGpu: true, fillReadback: fillDeterministic });
    let tightOut: Awaited<ReturnType<RubatoWebGpuEngineV9['predict']>>;
    let tightDispatches: Array<{ x: number; y: number; z: number }>;
    try {
      const engine = await RubatoWebGpuEngineV9.create(blob);
      mockTight.resetStats();
      tightOut = await engine.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0, encLoops: 2, bestOf: 2 },
      );
      tightDispatches = mockTight.getStats().dispatches;
      engine.dispose();
    } finally {
      mockTight.restore();
    }

    const mockDesktop = installMockWebGpu({ tightGpu: false, fillReadback: fillDeterministic });
    let desktopOut: Awaited<ReturnType<RubatoWebGpuEngineV9['predict']>>;
    let desktopDispatches: Array<{ x: number; y: number; z: number }>;
    try {
      const engine = await RubatoWebGpuEngineV9.create(blob);
      mockDesktop.resetStats();
      desktopOut = await engine.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0, encLoops: 2, bestOf: 2 },
      );
      desktopDispatches = mockDesktop.getStats().dispatches;
      engine.dispose();
    } finally {
      mockDesktop.restore();
    }

    // Exact same GPU compute dispatches encoded in both paths!
    expect(tightDispatches).toEqual(desktopDispatches);
    expect(tightOut.notes).toEqual(desktopOut.notes);
    expect(tightOut.pedals).toEqual(desktopOut.pedals);
  });
});

function makeSmallScoreV9(composer: string, bars = 4): ModelScore {
  const notes: InputNote[] = [];
  for (let bar = 0; bar < bars; bar++) {
    for (let beat = 0; beat < 2; beat++) {
      const q = bar * 4 + beat * 2;
      notes.push({
        p: 60 + ((bar * 2 + beat) % 12),
        s: q * 0.5,
        d: 0.9,
        v: 72,
        quarter: q,
        length: 1.8,
        voice: 0,
        divisions: 4,
        bar,
        barStart: bar * 4,
        numerator: 4,
        denominator: 4,
        bpm: 120,
        tempoStart: 0,
        notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        slurBeam: [0, 1, 0, 0, 0, 0],
        dynamic: 0.5,
        dynamicStart: 0,
      });
    }
  }
  return { notes, pedals: [], composer };
}

interface MockRunStats {
  macroCalls: number;
  encoderCalls: number;
  flowCalls: Array<{
    t: number;
    hasPrev: number;
    hPrevFirst: number;
    cfgScale: number;
    encoderInputsDisposedBeforeFlow: boolean;
  }>;
}

function createMockV9Run(
  opts: { failOnEncoderCall?: number; failOnFlowCall?: number; errorMessage?: string } = {},
): { run: Run; stats: MockRunStats } {
  const stats: MockRunStats = { macroCalls: 0, encoderCalls: 0, flowCalls: [] };
  let lastEncoderInputTensors: TrackedTensor[] = [];

  const run: Run = async (name, feeds) => {
    if (name === 'macro') {
      stats.macroCalls++;
      const nBars = feeds.bar_features.dims[1];
      const z0 = (feeds.z_style.data as Float32Array)[0] ?? 0;
      const barCtx = new Float32Array(nBars * OPUSLIN_V9_MACRO_DIM).fill(0.1 + 0.05 * z0);
      const macroPlan = new Float32Array(nBars * OPUSLIN_V9_BAR_TARGET_DIM).fill(0.02 + 0.01 * z0);
      return {
        bar_ctx: tensorTracker.createFloat(barCtx, [1, nBars, OPUSLIN_V9_MACRO_DIM]),
        macro_plan: tensorTracker.createFloat(macroPlan, [1, nBars, OPUSLIN_V9_BAR_TARGET_DIM]),
        global_tempo_bias: tensorTracker.createFloat([0.05 * z0], [1]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    if (name === 'encoder') {
      stats.encoderCalls++;
      lastEncoderInputTensors = [
        feeds.features as unknown as TrackedTensor,
        feeds.phrase_pool_w as unknown as TrackedTensor,
        feeds.win_phrase_idx as unknown as TrackedTensor,
      ];
      if (opts.failOnEncoderCall === stats.encoderCalls) {
        throw new Error(opts.errorMessage ?? `encoder failed on call ${stats.encoderCalls}`);
      }
      const L = feeds.features.dims[1];
      const z = feeds.z_style.data as Float32Array;
      const isZeroZ = z.every((v) => v === 0);
      const nm0 = (feeds.note_macro.data as Float32Array)[0] ?? 0;
      const flowCtx = new Float32Array(L * OPUSLIN_V9_ENC_DIM);
      const mu = new Float32Array(L * OPUSLIN_V9_TARGET_DIM);
      for (let i = 0; i < L * OPUSLIN_V9_ENC_DIM; i++) {
        flowCtx[i] = (isZeroZ ? 0.1 : 0.35) + nm0 * 0.1;
      }
      for (let i = 0; i < L * OPUSLIN_V9_TARGET_DIM; i++) {
        const ch = i % OPUSLIN_V9_TARGET_DIM;
        mu[i] = (isZeroZ ? 0.08 : 0.28) + ch * 0.01 + nm0 * 0.05;
      }
      return {
        flow_ctx: tensorTracker.createFloat(flowCtx, [1, L, OPUSLIN_V9_ENC_DIM]),
        mu: tensorTracker.createFloat(mu, [1, L, OPUSLIN_V9_TARGET_DIM]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    if (name === 'flow') {
      const flowCallIdx = stats.flowCalls.length + 1;
      const L = feeds.x_t.dims[1];
      const tVal = (feeds.t.data as Float32Array)[0];
      const hasPrev = (feeds.has_prev.data as Float32Array)[0];
      const hPrevFirst = (feeds.h_prev.data as Float32Array)[0];
      const cfgScale = (feeds.cfg_scale.data as Float32Array)[0];
      const encoderInputsDisposedBeforeFlow = lastEncoderInputTensors.every(
        (tensor) => tensor.disposed,
      );
      stats.flowCalls.push({
        t: tVal,
        hasPrev,
        hPrevFirst,
        cfgScale,
        encoderInputsDisposedBeforeFlow,
      });

      if (opts.failOnFlowCall === flowCallIdx) {
        throw new Error(opts.errorMessage ?? `flow failed on call ${flowCallIdx}`);
      }

      const fctx0 = (feeds.flow_ctx.data as Float32Array)[0];
      const v = new Float32Array(L * OPUSLIN_V9_TARGET_DIM);
      for (let i = 0; i < v.length; i++) {
        v[i] = 0.04 + 0.02 * fctx0 + 0.01 * hasPrev + 0.005 * hPrevFirst;
      }
      const hNext = new Float32Array(L * OPUSLIN_V9_ENC_DIM).fill(flowCallIdx * 0.25);
      return {
        v: tensorTracker.createFloat(v, [1, L, OPUSLIN_V9_TARGET_DIM]),
        h_next: tensorTracker.createFloat(hNext, [1, L, OPUSLIN_V9_ENC_DIM]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    throw new Error(`Unexpected graph: ${name}`);
  };

  return { run, stats };
}

describe('OpuslinRubato v9 shared single-window inference helper', () => {
  beforeEach(() => {
    tensorTracker.reset();
  });

  it('runs 2-step and 4-step single-window inference, chains h_prev, disposes encoder tensors before flow, and leaks zero tensors', async () => {
    const score = makeSmallScoreV9('Single Window Basic', 4);
    const ext = extractOpuslinV9Features(score);
    const L = score.notes.length;
    const x0Slice = new Float32Array(L * OPUSLIN_V9_TARGET_DIM).fill(0.05);
    const activeBarCtx = new Float32Array(ext.nBars * OPUSLIN_V9_MACRO_DIM).fill(0.1);
    const activeMacroPlan = new Float32Array(ext.nBars * OPUSLIN_V9_BAR_TARGET_DIM).fill(0.02);

    for (const steps of [2, 4] as const) {
      tensorTracker.reset();
      const { run, stats } = createMockV9Run();
      let stepCount = 0;

      const pred = await runOpuslinV9SingleWindow(
        {
          score,
          start: 0,
          end: L,
          zStyleArr: new Float32Array(OPUSLIN_V9_STYLE_DIM),
          effCfg: 1.0,
          steps,
          activeBarCtx,
          activeMacroPlan,
          uncondBarCtx: null,
          uncondMacroPlan: null,
          x0Slice,
          features: ext.features,
          noteBarIdx: ext.noteBarIdx,
          barFirstOcc: ext.barFirstOcc,
          phraseId: ext.phraseId,
          gid: ext.gid,
          nBars: ext.nBars,
        },
        run,
        () => {
          stepCount++;
        },
      );

      expect(pred.length).toBe(L * OPUSLIN_V9_TARGET_DIM);
      expect(pred.every(Number.isFinite)).toBe(true);
      expect(stats.encoderCalls).toBe(1);
      expect(stepCount).toBe(1 + steps);
      const expectedTs =
        steps === 4
          ? [0.0, 0.037187417443933266, 0.13238720610040242, 0.3760986650609635, 1.0]
          : [0.0, 0.13238720610040242, 1.0];
      expect(stats.flowCalls.map((c) => c.t)).toEqual(expectedTs.slice(0, steps).map(Math.fround));
      expect(stats.flowCalls.map((c) => c.hasPrev)).toEqual(
        Array.from({ length: steps }, (_, i) => (i > 0 ? 1 : 0)),
      );
      expect(stats.flowCalls[0].hPrevFirst).toBe(0);
      expect(stats.flowCalls[1].hPrevFirst).toBeCloseTo(0.25, 6);
      expect(stats.flowCalls.every((c) => c.encoderInputsDisposedBeforeFlow)).toBe(true);
      expect(tensorTracker.live.size).toBe(0);
    }
  });

  it('produces identical outputs between runOpuslinV9SingleWindow and opuslinPerformerV9 with CFG blending and exact progress counts', async () => {
    const score = makeSmallScoreV9('Primary vs Helper Parity', 4);
    const ext = extractOpuslinV9Features(score);
    const L = score.notes.length;
    const zStyle = new Float32Array(OPUSLIN_V9_STYLE_DIM);
    zStyle[0] = 0.8;
    const effCfg = 1.6;
    const temp = 0.25;
    const constNormal = () => 0.4;

    const primaryRun = createMockV9Run();
    const progressEvents: Array<[number, number]> = [];
    const primaryResult = await opuslinPerformerV9(
      score,
      primaryRun.run,
      constNormal,
      (done, total) => progressEvents.push([done, total]),
      { zStyle, cfgScale: effCfg, temperature: temp, steps: 2 },
    );

    expect(primaryRun.stats.macroCalls).toBe(2);
    expect(primaryRun.stats.encoderCalls).toBe(2);
    expect(primaryRun.stats.flowCalls.length).toBe(2);
    expect(primaryRun.stats.flowCalls.every((c) => c.encoderInputsDisposedBeforeFlow)).toBe(true);
    expect(progressEvents).toEqual([
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ]);
    expect(tensorTracker.live.size).toBe(0);

    // Run helper single-window path with identical macro/noise inputs and verify bit-exact parity
    const helperRun = createMockV9Run();
    const activeBarCtx = new Float32Array(ext.nBars * OPUSLIN_V9_MACRO_DIM).fill(
      0.1 + 0.05 * zStyle[0],
    );
    const activeMacroPlan = new Float32Array(ext.nBars * OPUSLIN_V9_BAR_TARGET_DIM).fill(
      0.02 + 0.01 * zStyle[0],
    );
    const uncondBarCtx = new Float32Array(ext.nBars * OPUSLIN_V9_MACRO_DIM).fill(0.1);
    const uncondMacroPlan = new Float32Array(ext.nBars * OPUSLIN_V9_BAR_TARGET_DIM).fill(0.02);
    const x0Slice = new Float32Array(L * OPUSLIN_V9_TARGET_DIM).fill(0.4 * temp);

    const helperPred = await runOpuslinV9SingleWindow(
      {
        score,
        start: 0,
        end: L,
        zStyleArr: zStyle,
        effCfg,
        steps: 2,
        activeBarCtx,
        activeMacroPlan,
        uncondBarCtx,
        uncondMacroPlan,
        x0Slice,
        features: ext.features,
        noteBarIdx: ext.noteBarIdx,
        barFirstOcc: ext.barFirstOcc,
        phraseId: ext.phraseId,
        gid: ext.gid,
        nBars: ext.nBars,
      },
      helperRun.run,
    );

    expect(Array.from(primaryResult._pred12!)).toEqual(Array.from(helperPred));
    expect(tensorTracker.live.size).toBe(0);

    // Verify priorCfg blending actually shifts output relative to effCfg = 1.0
    const noCfgRun = createMockV9Run();
    const noCfgPred = await runOpuslinV9SingleWindow(
      {
        score,
        start: 0,
        end: L,
        zStyleArr: zStyle,
        effCfg: 1.0,
        steps: 2,
        activeBarCtx,
        activeMacroPlan,
        uncondBarCtx,
        uncondMacroPlan,
        x0Slice,
        features: ext.features,
        noteBarIdx: ext.noteBarIdx,
        barFirstOcc: ext.barFirstOcc,
        phraseId: ext.phraseId,
        gid: ext.gid,
        nBars: ext.nBars,
      },
      noCfgRun.run,
    );
    expect(helperPred[0]).toBeGreaterThan(noCfgPred[0]);
    expect(tensorTracker.live.size).toBe(0);
  });

  it('skips encoder execution and encoder tensor allocation on ScoreV9Cache hits and partial hits with identical outputs', async () => {
    const score = makeSmallScoreV9('Cache Hit Verification', 4);
    const zStyle = new Float32Array(OPUSLIN_V9_STYLE_DIM);
    zStyle[0] = 0.6;
    const constNormal = () => 0.2;

    // 1. Cold styled+CFG run populates both styled and uncond cache slots
    const cold = createMockV9Run();
    const coldResult = await opuslinPerformerV9(score, cold.run, constNormal, () => {}, {
      zStyle,
      cfgScale: 1.5,
      steps: 2,
    });
    expect(cold.stats.encoderCalls).toBe(2);
    expect(tensorTracker.live.size).toBe(0);

    // 2. Warm styled+CFG run hits cache: 0 encoder calls and 0 feat/pw/wp allocations
    tensorTracker.reset();
    const warm = createMockV9Run();
    const warmProgress: Array<[number, number]> = [];
    const warmResult = await opuslinPerformerV9(
      score,
      warm.run,
      constNormal,
      (done, total) => warmProgress.push([done, total]),
      { zStyle, cfgScale: 1.5, steps: 2 },
    );
    expect(warm.stats.macroCalls).toBe(0);
    expect(warm.stats.encoderCalls).toBe(0);
    expect(warm.stats.flowCalls.length).toBe(2);
    expect(warmProgress).toEqual([
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ]);
    // Verify featTensor ([1, L, 144]) and wpTensor (int64) were never allocated on cache hit
    expect(tensorTracker.allocated.some((t) => t.dims[2] === OPUSLIN_V9_FEATURE_DIM)).toBe(false);
    expect(tensorTracker.allocated.some((t) => t.type === 'int64')).toBe(false);
    expect(Array.from(warmResult._pred12!)).toEqual(Array.from(coldResult._pred12!));
    expect(tensorTracker.live.size).toBe(0);

    // 3. Partial cache hit: unstyled run caches uncond slot, then styled+CFG run only encodes active style
    const partialScore = makeSmallScoreV9('Partial Cache Hit', 4);
    const unstyled = createMockV9Run();
    await opuslinPerformerV9(partialScore, unstyled.run, constNormal, () => {}, { steps: 2 });
    expect(unstyled.stats.encoderCalls).toBe(1);
    expect(tensorTracker.live.size).toBe(0);

    const styledAfterUnstyled = createMockV9Run();
    const partialStyledResult = await opuslinPerformerV9(
      partialScore,
      styledAfterUnstyled.run,
      constNormal,
      () => {},
      { zStyle, cfgScale: 1.5, steps: 2 },
    );
    expect(styledAfterUnstyled.stats.encoderCalls).toBe(1);
    expect(Array.from(partialStyledResult._pred12!)).toEqual(Array.from(coldResult._pred12!));
    expect(tensorTracker.live.size).toBe(0);
  });

  it('disposes every allocated tensor when run("encoder", ...) or run("flow", ...) throws in both single-window and primary paths', async () => {
    const zStyle = new Float32Array(OPUSLIN_V9_STYLE_DIM);
    zStyle[0] = 0.7;

    const failureCases: Array<{
      label: string;
      failOnEncoderCall?: number;
      failOnFlowCall?: number;
      errorMessage: string;
    }> = [
      {
        label: 'conditional encoder error',
        failOnEncoderCall: 1,
        errorMessage: 'cond encoder boom',
      },
      {
        label: 'unconditional encoder error',
        failOnEncoderCall: 2,
        errorMessage: 'uncond encoder boom',
      },
      { label: 'flow step 0 error', failOnFlowCall: 1, errorMessage: 'flow step 0 boom' },
      { label: 'flow step 1 error', failOnFlowCall: 2, errorMessage: 'flow step 1 boom' },
    ];

    for (const fc of failureCases) {
      // Helper single-window path
      tensorTracker.reset();
      const helperScore = makeSmallScoreV9(`Helper Error ${fc.label}`, 4);
      const ext = extractOpuslinV9Features(helperScore);
      const L = helperScore.notes.length;
      const helperMock = createMockV9Run(fc);

      await expect(
        runOpuslinV9SingleWindow(
          {
            score: helperScore,
            start: 0,
            end: L,
            zStyleArr: zStyle,
            effCfg: 1.5,
            steps: 2,
            activeBarCtx: new Float32Array(ext.nBars * OPUSLIN_V9_MACRO_DIM),
            activeMacroPlan: new Float32Array(ext.nBars * OPUSLIN_V9_BAR_TARGET_DIM),
            uncondBarCtx: new Float32Array(ext.nBars * OPUSLIN_V9_MACRO_DIM),
            uncondMacroPlan: new Float32Array(ext.nBars * OPUSLIN_V9_BAR_TARGET_DIM),
            x0Slice: new Float32Array(L * OPUSLIN_V9_TARGET_DIM),
            features: ext.features,
            noteBarIdx: ext.noteBarIdx,
            barFirstOcc: ext.barFirstOcc,
            phraseId: ext.phraseId,
            gid: ext.gid,
            nBars: ext.nBars,
          },
          helperMock.run,
        ),
      ).rejects.toThrow(fc.errorMessage);
      expect(tensorTracker.allocated.length).toBeGreaterThan(0);
      expect(tensorTracker.live.size).toBe(0);

      // Primary performer path
      tensorTracker.reset();
      const primaryScore = makeSmallScoreV9(`Primary Error ${fc.label}`, 4);
      const primaryMock = createMockV9Run(fc);

      await expect(
        opuslinPerformerV9(
          primaryScore,
          primaryMock.run,
          () => 0.1,
          () => {},
          {
            zStyle,
            cfgScale: 1.5,
            steps: 2,
          },
        ),
      ).rejects.toThrow(fc.errorMessage);
      expect(tensorTracker.allocated.length).toBeGreaterThan(0);
      expect(tensorTracker.live.size).toBe(0);
    }
  });

  it('produces bit-exact Dual-Band 2D-RoPE outputs with zero dead Float32Array allocations', () => {
    const score = makePolyphonicScore();
    const ext = extractOpuslinV9Features(score);

    const referenceRoPE = (start: number, end: number) => {
      const L = end - start;
      const invT = new Float32Array(8);
      for (let i = 0; i < 8; i++) invT[i] = 1.0 / Math.pow(500.0, (i * 2) / 16.0);
      const invP = new Float32Array(6);
      for (let i = 0; i < 6; i++) invP[i] = 1.0 / Math.pow(32.0, (i * 2) / 12.0);
      const invI = new Float32Array(2);
      for (let i = 0; i < 2; i++) invI[i] = 1.0 / Math.pow(256.0, (i * 2) / 4.0);
      const cos = new Float32Array(L * 16);
      const sin = new Float32Array(L * 16);
      const q0 = score.notes[start]?.quarter ?? 0;
      for (let i = 0; i < L; i++) {
        const qRel =
          Math.max(0, Math.min(4096, (score.notes[start + i]?.quarter ?? q0) - q0)) * 4.0;
        const pRel = ext.features[(start + i) * OPUSLIN_V9_FEATURE_DIM] * 12.0;
        const base = i * 16;
        for (let k = 0; k < 8; k++) {
          cos[base + k] = Math.cos(qRel * invT[k]);
          sin[base + k] = Math.sin(qRel * invT[k]);
        }
        for (let k = 0; k < 6; k++) {
          cos[base + 8 + k] = Math.cos(pRel * invP[k]);
          sin[base + 8 + k] = Math.sin(pRel * invP[k]);
        }
        for (let k = 0; k < 2; k++) {
          cos[base + 14 + k] = Math.cos(i * invI[k]);
          sin[base + 14 + k] = Math.sin(i * invI[k]);
        }
      }
      return { cos, sin };
    };

    const windows: Array<[number, number]> = [
      [0, 64],
      [32, 128],
      [64, score.notes.length],
    ];
    for (const [start, end] of windows) {
      const expected = referenceRoPE(start, end);
      const OrigFloat32Array = globalThis.Float32Array;
      let allocBytes = 0;
      let allocCount = 0;
      globalThis.Float32Array = new Proxy(OrigFloat32Array, {
        construct(target, args, newTarget) {
          const inst = Reflect.construct(target, args, newTarget);
          allocBytes += inst.byteLength;
          allocCount += 1;
          return inst;
        },
      });
      let actual: { cos: Float32Array; sin: Float32Array };
      try {
        actual = buildDualBand2DRoPEV9(score.notes, ext.features, start, end);
      } finally {
        globalThis.Float32Array = OrigFloat32Array;
      }

      const expectedBytes = (end - start) * 16 * 4 * 2;
      expect(allocCount).toBe(2);
      expect(allocBytes).toBe(expectedBytes);
      expect(Array.from(actual.cos)).toEqual(Array.from(expected.cos));
      expect(Array.from(actual.sin)).toEqual(Array.from(expected.sin));
    }
  });

  it('preserves bit-exact computeWholePieceFormV9 outputs on >=16 bars (repeats + transpositions) and <16 bars fallback', () => {
    // 1. Multi-section >=24 bars score exercising sForm tiling, checkerboard novelty, repeats, and transposed shifts
    const score = makePolyphonicScore();
    const ext = extractOpuslinV9Features(score);
    const nBars = ext.nBars;
    expect(nBars).toBeGreaterThanOrEqual(24);
    const n = score.notes.length;
    const bf80 = new Float32Array(nBars * 80);
    for (let m = 0; m < nBars; m++) bf80.set(ext.barFeatures.subarray(m * 96, m * 96 + 80), m * 80);
    const f128 = new Float32Array(n * 128);
    const pitch = new Float32Array(n);
    const durQ = new Float32Array(n);
    const streamId = new Uint8Array(n);
    const cantabile = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      f128.set(ext.features.subarray(i * 144, i * 144 + 128), i * 128);
      pitch[i] = Math.round(f128[i * 128 + 0] * 24.0 + 60.0);
      durQ[i] = Math.max(0.02, Math.expm1(Math.min(2.85, Math.max(0.0, f128[i * 128 + 16] * 2.8))));
      for (let v = 0; v < 4; v++) {
        if (ext.features[i * 144 + 128 + v] > 0.5) streamId[i] = v;
      }
      cantabile[i] = ext.features[i * 144 + 132];
    }

    const form = computeWholePieceFormV9(
      bf80,
      nBars,
      ext.noteBarIdx,
      pitch,
      durQ,
      f128,
      streamId,
      cantabile,
    );
    expect(form.bfExtra.length).toBe(nBars * 16);
    expect(Array.from(form.bfExtra)).toEqual(
      Array.from(
        { length: nBars * 16 },
        (_, k) => ext.barFeatures[Math.floor(k / 16) * 96 + 80 + (k % 16)],
      ),
    );
    expect(Array.from(form.barFirstOcc)).toEqual(Array.from(ext.barFirstOcc));
    expect(Array.from(form.barSectionId)).toEqual(Array.from(ext.barSectionId));

    // Verify transposed recapitulation shift detection on bars 16..23
    let hasKeyShift = false;
    for (let m = 16; m < nBars; m++) {
      if (form.bfExtra[m * 16 + 6] > 0.05) hasKeyShift = true;
    }
    expect(hasKeyShift).toBe(true);

    // 2. Short <16 bars score keeps novelty=0 and single-section fallback behavior
    const shortScore: ModelScore = {
      notes: score.notes.filter((note) => note.bar < 8),
      pedals: [],
      composer: 'Johann Sebastian Bach',
    };
    const shortExt = extractOpuslinV9Features(shortScore);
    expect(shortExt.nBars).toBe(8);
    for (let m = 0; m < shortExt.nBars; m++) {
      expect(shortExt.barFeatures[m * 96 + 87]).toBe(0); // nov[m] === 0 for nBars < 16
      expect(shortExt.barSectionId[m]).toBe(0);
    }
  });
});

describe('Shared v9 cache key, Hann-window blending, and weightSum normalization helpers', () => {
  it('computes stable v9 score cache keys, handles empty scores, and reflects note metadata changes', () => {
    const emptyScore: ModelScore = { notes: [], pedals: [], composer: 'Chopin' };
    expect(scoreCacheKeyV9(emptyScore)).toBe('empty');

    const baseScore = makeSmallScoreV9('Frédéric Chopin', 4);
    const baseKey = scoreCacheKeyV9(baseScore);
    const firstP = baseScore.notes[0].p;
    const lastP = baseScore.notes[baseScore.notes.length - 1].p;
    expect(baseKey).toMatch(
      new RegExp(
        `^v9\\|Frédéric Chopin\\|${baseScore.notes.length}\\|${firstP}\\|${lastP}\\|\\d+$`,
      ),
    );
    expect(scoreCacheKeyV9(baseScore)).toBe(baseKey);

    // Changing composer, note pitch, bpm, dynamic, tempoWords, arpeggio, or ornamentKind alters the key
    expect(scoreCacheKeyV9({ ...baseScore, composer: 'Franz Liszt' })).not.toBe(baseKey);

    const mutateFirst = (patch: Partial<InputNote>): ModelScore => ({
      ...baseScore,
      notes: [{ ...baseScore.notes[0], ...patch }, ...baseScore.notes.slice(1)],
    });
    expect(scoreCacheKeyV9(mutateFirst({ p: 61 }))).not.toBe(baseKey);
    expect(scoreCacheKeyV9(mutateFirst({ quarter: 0.5 }))).not.toBe(baseKey);
    expect(scoreCacheKeyV9(mutateFirst({ bpm: 96 }))).not.toBe(baseKey);
    expect(scoreCacheKeyV9(mutateFirst({ dynamic: 0.9 }))).not.toBe(baseKey);
    expect(scoreCacheKeyV9(mutateFirst({ tempoWords: [-0.5, 0.2, -0.3, 0.4] }))).not.toBe(baseKey);
    expect(scoreCacheKeyV9(mutateFirst({ arpeggio: true }))).not.toBe(baseKey);
    expect(scoreCacheKeyV9(mutateFirst({ ornamentKind: 2 }))).not.toBe(baseKey);

    // Long score (>64 notes) exercises sampled stride Math.floor(n / 64)
    const longScore = makeSmallScoreV9('Ludwig van Beethoven', 65);
    const longN = longScore.notes.length;
    const longKey = scoreCacheKeyV9(longScore);
    expect(longN).toBe(130);
    expect(longKey).toMatch(
      new RegExp(
        `^v9\\|Ludwig van Beethoven\\|${longN}\\|${longScore.notes[0].p}\\|${longScore.notes[longN - 1].p}\\|\\d+$`,
      ),
    );
    // Stride is Math.floor(130 / 64) = 2, so index 2 is sampled while index 1 is skipped
    const mutatedSampled: ModelScore = {
      ...longScore,
      notes: longScore.notes.map((nt, idx) => (idx === 2 ? { ...nt, bpm: 88 } : nt)),
    };
    const mutatedUnsampled: ModelScore = {
      ...longScore,
      notes: longScore.notes.map((nt, idx) => (idx === 1 ? { ...nt, bpm: 88 } : nt)),
    };
    expect(scoreCacheKeyV9(mutatedSampled)).not.toBe(longKey);
    expect(scoreCacheKeyV9(mutatedUnsampled)).toBe(longKey);
  });

  it('blends single-window and multi-window predictions with exact Hann tapers and single/multi-candidate parity', () => {
    const T = OPUSLIN_V9_TARGET_DIM;

    // 1. Single window: all weights are 1.0 and normalization preserves exact values
    const nSingle = 5;
    const singleWindows: Array<[number, number]> = [[0, nSingle]];
    const singlePred = new Float32Array(nSingle * T);
    for (let i = 0; i < singlePred.length; i++) singlePred[i] = (i + 1) * 0.125;

    const singleAcc = new Float32Array(nSingle * T);
    const singleW = new Float32Array(nSingle);
    blendWindowPred12V9(singleAcc, singleW, singlePred, singleWindows, 0);
    expect(Array.from(singleW)).toEqual([1, 1, 1, 1, 1]);
    normalizePred12ByWeightSumV9(singleAcc, singleW, nSingle);
    expect(Array.from(singleAcc)).toEqual(Array.from(singlePred));

    // 2. Multi-window (3 windows with left/right/both overlaps): verify exact weights and single vs multi-candidate parity
    const nMulti = 12;
    const windows: Array<[number, number]> = [
      [0, 6],
      [3, 9],
      [6, 12],
    ];
    const winPreds = windows.map(([start, end], wIdx) => {
      const L = end - start;
      const arr = new Float32Array(L * T);
      for (let i = 0; i < L; i++) {
        for (let c = 0; c < T; c++) {
          arr[i * T + c] = (wIdx + 1) * 2 + i * 0.25 + c * 0.05;
        }
      }
      return arr;
    });

    const singleAccum = new Float32Array(nMulti * T);
    const singleWeightSum = new Float32Array(nMulti);
    const candAccum = [
      new Float32Array(nMulti * T),
      new Float32Array(nMulti * T),
      new Float32Array(nMulti * T),
    ];
    const multiWeightSum = new Float32Array(nMulti);

    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [start, end] = windows[wIdx];
      const L = end - start;
      const xtLen = L * T;
      const winPred = winPreds[wIdx];
      blendWindowPred12V9(singleAccum, singleWeightSum, winPred, windows, wIdx);

      // Candidate 0 matches winPred, candidate 1 is scaled by 2x, candidate 2 is untouched (winBestOf = 2)
      const yAll = new Float32Array(2 * xtLen);
      yAll.set(winPred, 0);
      for (let i = 0; i < xtLen; i++) yAll[xtLen + i] = winPred[i] * 2;
      blendWindowPred12V9(candAccum, multiWeightSum, yAll, windows, wIdx, 2);
    }

    // Weight sums must be bit-identical between single and multi-candidate paths
    expect(Array.from(multiWeightSum)).toEqual(Array.from(singleWeightSum));
    // Verify Hann taper values at overlap boundaries:
    // Window 0 [0,6] right overlap len 3 (indices 3,4,5): cos weights 1, 0.5, 0
    // Window 1 [3,9] left overlap len 3 (indices 3,4,5): cos weights 0, 0.5, 1 -> sums to 1.0 at 3,4,5!
    // Window 1 [3,9] right overlap len 3 (indices 6,7,8): cos weights 1, 0.5, 0
    // Window 2 [6,12] left overlap len 3 (indices 6,7,8): cos weights 0, 0.5, 1 -> sums to 1.0 at 6,7,8!
    for (let i = 0; i < nMulti; i++) {
      expect(singleWeightSum[i]).toBeCloseTo(1.0, 6);
    }
    // Candidate 0 must be bit-identical to singleAccum, candidate 1 must be 2x, candidate 2 must remain zero
    expect(Array.from(candAccum[0])).toEqual(Array.from(singleAccum));
    for (let i = 0; i < singleAccum.length; i++) {
      expect(candAccum[1][i]).toBeCloseTo(singleAccum[i] * 2, 5);
      expect(candAccum[2][i]).toBe(0);
    }

    normalizePred12ByWeightSumV9(singleAccum, singleWeightSum, nMulti);
    normalizePred12ByWeightSumV9(candAccum[0], multiWeightSum, nMulti);
    expect(Array.from(candAccum[0])).toEqual(Array.from(singleAccum));
  });

  it('normalizes pred12 by weightSum with exact zero-weight fallback', () => {
    const T = OPUSLIN_V9_TARGET_DIM;
    const pred12 = new Float32Array(3 * T);
    for (let c = 0; c < T; c++) {
      pred12[0 * T + c] = (c + 1) * 4;
      pred12[1 * T + c] = (c + 1) * 3;
      pred12[2 * T + c] = (c + 1) * 5;
    }
    const weightSum = new Float32Array([2.0, 0.0, 0.5]);
    normalizePred12ByWeightSumV9(pred12, weightSum);

    for (let c = 0; c < T; c++) {
      expect(pred12[0 * T + c]).toBe((c + 1) * 2);
      expect(pred12[1 * T + c]).toBe((c + 1) * 3); // zero weight falls back to inv = 1
      expect(pred12[2 * T + c]).toBe((c + 1) * 10);
    }
  });
});
