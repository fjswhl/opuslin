import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeWholePieceFormV9,
  extractOpuslinV9Features,
  trackPolyphonicVoicesV9,
} from '../../src/engine/performance/opuslinPerformerV9';
import {
  blendWindowPred12V10,
  buildBarFormEdgesV10,
  buildDualBand2DRoPEFromArraysV10,
  buildDualBand2DRoPEV10,
  buildMusicalGraphEdgesV10,
  computePriorCfgV10,
  decodeOpuslinV10Performance,
  extractOpuslinV10Features,
  finalizeOpuslinV10Pedals,
  getStyleLatentV10,
  guardUnpedaledLegatoV10,
  isBarCadenceAnchorV10,
  normalizePred12ByWeightSumV10,
  OPUSLIN_V10_BAR_FEATURE_DIM,
  OPUSLIN_V10_BAR_TARGET_DIM,
  OPUSLIN_V10_CRITIC_IN_DIM,
  OPUSLIN_V10_DEFAULT_CFG_SCALE,
  OPUSLIN_V10_ENC_DIM,
  OPUSLIN_V10_FEATURE_DIM,
  OPUSLIN_V10_GLOBAL_TEMPO_BIAS_MAX,
  OPUSLIN_V10_MACRO_DIM,
  OPUSLIN_V10_NUM_BAR_EDGES,
  OPUSLIN_V10_NUM_EDGES,
  OPUSLIN_V10_STYLE_DIM,
  OPUSLIN_V10_TARGET_DIM,
  opuslinPerformerV10,
  runOpuslinV10SingleWindow,
  scoreCacheKeyV10,
  upgradeScoreV9ToV10,
} from '../../src/engine/performance/opuslinPerformerV10';
import type { SimpleNote } from '../../src/engine/arpeggio';
import type { ScoreOrnament } from '../../src/engine/ornaments';
import {
  ensureOrnamentNetV6,
  NeuralOrnamentEngineV6,
  realizeOrnamentNeuralV6,
  setOrnamentNetV6,
  type OrnamentNetV6Json,
} from '../../src/engine/performance/ornamentNetV6';
import { applyWrittenPedals } from '../../src/engine/performance/pedaling';
import {
  getChunkedGpuPacingV10,
  MAGIC_ORV10,
  packBarGraphAttrV10,
  packGraphAttrV10,
  RubatoWebGpuEngineV10,
} from '../../src/engine/performance/rubatoWebGpuV10';
import type { Run, Tensor } from '../../src/engine/performance/runtime';
import type { InputNote, ModelScore, Performance } from '../../src/engine/performance/types';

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

function makePolyphonicScoreV10(): ModelScore {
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

function makeRichHarmonySyncopationScoreV10(): ModelScore {
  const chordProg: Array<Array<[number, number, number, number]>> = [
    [
      [0.0, 48, 2.0, 3],
      [0.0, 55, 2.0, 2],
      [0.0, 64, 1.0, 1],
      [0.0, 72, 1.5, 0],
      [1.5, 74, 1.0, 0],
      [2.0, 52, 2.0, 3],
      [2.0, 60, 2.0, 2],
      [2.0, 67, 2.0, 1],
      [2.5, 76, 1.5, 0],
    ],
    [
      [0.0, 53, 2.0, 3],
      [0.0, 60, 2.0, 2],
      [0.0, 65, 2.0, 1],
      [0.0, 72, 2.0, 0],
      [2.0, 43, 2.0, 3],
      [2.0, 59, 2.0, 2],
      [2.0, 65, 2.0, 1],
      [2.0, 72, 1.0, 0],
      [3.0, 71, 1.0, 0],
    ],
    [
      [0.0, 45, 2.0, 3],
      [0.0, 57, 2.0, 2],
      [0.0, 64, 2.0, 1],
      [0.0, 72, 0.5, 0],
      [0.5, 72, 0.5, 0],
      [1.0, 76, 1.0, 0],
      [2.0, 50, 2.0, 3],
      [2.0, 54, 2.0, 2],
      [2.0, 60, 2.0, 1],
      [2.0, 78, 2.0, 0],
    ],
    [
      [0.0, 43, 2.0, 3],
      [0.0, 59, 2.0, 2],
      [0.0, 65, 2.0, 1],
      [0.0, 77, 2.0, 0],
      [2.0, 36, 2.0, 3],
      [2.0, 55, 2.0, 2],
      [2.0, 64, 2.0, 1],
      [2.0, 76, 2.0, 0],
    ],
  ];
  const raw: Array<{ q: number; p: number; len: number; v: number; bar: number }> = [];
  for (let bar = 0; bar < 16; bar++) {
    const shift = bar >= 12 ? 7 : 0;
    for (const [beatOff, p, dur, v] of chordProg[bar % 4]) {
      raw.push({ q: bar * 4 + beatOff, p: p + shift, len: dur, v, bar });
    }
  }
  raw.sort((a, b) => (a.q !== b.q ? a.q - b.q : a.p - b.p));
  const spq = 60.0 / 112.0;
  const notes: InputNote[] = raw.map((x) => ({
    p: x.p,
    s: x.q * spq,
    d: x.len * spq,
    v: 72,
    quarter: x.q,
    length: x.len,
    voice: x.v,
    divisions: 480,
    bar: x.bar,
    barStart: x.bar * 4,
    numerator: 4,
    denominator: 4,
    bpm: 112,
    tempoStart: 0,
    notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    slurBeam: [0, 0, 0, 0, 0, 0],
    dynamic: 0,
    dynamicStart: 0,
  }));
  return { notes, pedals: [], composer: 'Frédéric Chopin' };
}

function makeSmallScoreV10(composer: string, bars = 4): ModelScore {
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

describe('OpuslinRubato v10 160-dim/104-dim features, 3-edge form graph & Python parity', () => {
  it('extracts finite 160-dim note features, 104-dim bar features, 3-edge bar form graph & 8-edge musical graph', () => {
    const score = makeRichHarmonySyncopationScoreV10();
    const ext = extractOpuslinV10Features(score);
    expect(ext.features.length).toBe(score.notes.length * OPUSLIN_V10_FEATURE_DIM);
    expect(ext.barFeatures.length).toBe(ext.nBars * OPUSLIN_V10_BAR_FEATURE_DIM);
    for (let i = 0; i < ext.features.length; i++)
      expect(Number.isFinite(ext.features[i])).toBe(true);
    for (let i = 0; i < ext.barFeatures.length; i++)
      expect(Number.isFinite(ext.barFeatures[i])).toBe(true);

    // Every one of the 16 new note features (144..159) and 8 new bar features (96..103) must be non-degenerate
    for (let c = 144; c < OPUSLIN_V10_FEATURE_DIM; c++) {
      let maxAbs = 0;
      for (let i = 0; i < score.notes.length; i++) {
        maxAbs = Math.max(maxAbs, Math.abs(ext.features[i * OPUSLIN_V10_FEATURE_DIM + c]));
      }
      expect(maxAbs, `note feature col ${c}`).toBeGreaterThan(1e-4);
    }
    for (let c = 96; c < OPUSLIN_V10_BAR_FEATURE_DIM; c++) {
      let maxAbs = 0;
      for (let m = 0; m < ext.nBars; m++) {
        maxAbs = Math.max(maxAbs, Math.abs(ext.barFeatures[m * OPUSLIN_V10_BAR_FEATURE_DIM + c]));
      }
      expect(maxAbs, `bar feature col ${c}`).toBeGreaterThan(1e-4);
    }

    // 3-edge Bar Form Graph matches packBarGraphAttrV10 (used by WGSL bar3) bit-for-bit!
    const bge = buildBarFormEdgesV10(ext.barFirstOcc, ext.barSectionId, ext.nBars, ext.barFeatures);
    expect(bge.length).toBe(OPUSLIN_V10_NUM_BAR_EDGES * ext.nBars * ext.nBars);
    const barAttr = packBarGraphAttrV10(
      ext.barFirstOcc,
      ext.barSectionId,
      ext.barFeatures,
      ext.nBars,
    );
    const mm = ext.nBars * ext.nBars;
    for (let e = 0; e < OPUSLIN_V10_NUM_BAR_EDGES; e++) {
      let sum = 0;
      for (let k = e * mm; k < (e + 1) * mm; k++) sum += bge[k];
      expect(sum, `bar graph edge ${e}`).toBeGreaterThan(0);
    }
    // Verify WGSL graphBiasBar3 logic against buildBarFormEdgesV10 on every (i, j) pair!
    for (let i = 0; i < ext.nBars; i++) {
      const qRoot = barAttr[i * 4 + 0];
      const qSec = barAttr[i * 4 + 1];
      const qM = barAttr[i * 4 + 2];
      const qAnc = barAttr[i * 4 + 3];
      for (let j = 0; j < ext.nBars; j++) {
        const kRoot = barAttr[j * 4 + 0];
        const kSec = barAttr[j * 4 + 1];
        const kM = barAttr[j * 4 + 2];
        const kAnc = barAttr[j * 4 + 3];
        const dm = Math.abs(qM - kM);
        const w0 = qRoot === kRoot && dm >= 6 ? 1 : 0;
        const w1 = qSec === kSec ? 1 : 0;
        const w2 = kAnc !== 0 && (qAnc !== 0 || dm <= 4) ? 1 : 0;
        expect(bge[0 * mm + i * ext.nBars + j]).toBe(w0);
        expect(bge[1 * mm + i * ext.nBars + j]).toBe(w1);
        expect(bge[2 * mm + i * ext.nBars + j]).toBe(w2);
      }
    }

    // Verify Edge 2 asymmetry: non-anchor query i within <=4 bars of anchor key j connects (i->j), NOT (j->i)!
    const synthBf = new Float32Array(12 * OPUSLIN_V10_BAR_FEATURE_DIM);
    synthBf[5 * OPUSLIN_V10_BAR_FEATURE_DIM + 96] = 0.8; // only bar 5 is an anchor
    const synthBfo = new Int16Array(12).fill(-1);
    const synthBsec = new Int16Array(12);
    const synthBge = buildBarFormEdgesV10(synthBfo, synthBsec, 12, synthBf);
    expect(isBarCadenceAnchorV10(synthBf, 5)).toBe(true);
    expect(isBarCadenceAnchorV10(synthBf, 3)).toBe(false);
    expect(synthBge[2 * 144 + 3 * 12 + 5]).toBe(1); // query i=3 -> anchor key j=5 (dm=2 <= 4)
    expect(synthBge[2 * 144 + 5 * 12 + 3]).toBe(0); // query i=5 -> non-anchor key j=3!
    expect(synthBge[2 * 144 + 0 * 12 + 5]).toBe(0); // query i=0 -> anchor key j=5 (dm=5 > 4)

    // 8-edge Musical Graph matches packGraphAttrV10 (used by WGSL note8) bit-for-bit!
    const poly = makePolyphonicScoreV10();
    const polyExt = extractOpuslinV10Features(poly);
    const L = poly.notes.length;
    const winPid = new Int32Array(L);
    for (let i = 0; i < L; i++) winPid[i] = Math.max(0, polyExt.phraseId[i] - polyExt.phraseId[0]);
    const nge = buildMusicalGraphEdgesV10(
      polyExt.gid,
      polyExt.features,
      polyExt.noteBarIdx,
      winPid,
      0,
      L,
    );
    const noteAttr = packGraphAttrV10(
      polyExt.gid,
      polyExt.features,
      polyExt.noteBarIdx,
      winPid,
      0,
      L,
    );
    const ll = L * L;
    for (let e = 0; e < OPUSLIN_V10_NUM_EDGES; e++) {
      let sum = 0;
      for (let k = e * ll; k < (e + 1) * ll; k++) sum += nge[k];
      expect(sum, `note graph edge ${e}`).toBeGreaterThan(0);
    }
    for (let i = 0; i < Math.min(L, 48); i++) {
      const qGid = noteAttr[i * 4 + 0];
      const qFlags = noteAttr[i * 4 + 1];
      const qMel = qFlags & 1;
      const qHup = qFlags & 2;
      const qSt = (qFlags >> 2) & 3;
      const qCnt = qFlags & 16;
      const qOrn = qFlags & 32;
      const qPhr = noteAttr[i * 4 + 2];
      const qBar = noteAttr[i * 4 + 3];
      for (let j = 0; j < Math.min(L, 48); j++) {
        const kGid = noteAttr[j * 4 + 0];
        const kFlags = noteAttr[j * 4 + 1];
        const dg = Math.abs(qGid - kGid);
        const kSt = (kFlags >> 2) & 3;
        expect(nge[0 * ll + i * L + j]).toBe(dg === 0 ? 1 : 0);
        expect(nge[1 * ll + i * L + j]).toBe(qHup === (kFlags & 2) && dg <= 4 ? 1 : 0);
        expect(nge[2 * ll + i * L + j]).toBe(qMel !== 0 && (kFlags & 1) !== 0 && dg <= 32 ? 1 : 0);
        expect(nge[3 * ll + i * L + j]).toBe(qPhr === noteAttr[j * 4 + 2] ? 1 : 0);
        expect(nge[4 * ll + i * L + j]).toBe(qBar === noteAttr[j * 4 + 3] ? 1 : 0);
        expect(nge[5 * ll + i * L + j]).toBe(qSt === kSt && dg <= 28 ? 1 : 0);
        expect(nge[6 * ll + i * L + j]).toBe(
          qSt !== kSt && qCnt !== 0 && (kFlags & 16) !== 0 && dg <= 4 ? 1 : 0,
        );
        expect(nge[7 * ll + i * L + j]).toBe(
          (qOrn !== 0 || (kFlags & 32) !== 0) && dg <= 6 ? 1 : 0,
        );
      }
    }
  });

  it('matches Python features_v10.py & model_v10.py across all 160 note dims, 104 bar dims, 3 bar edges & 8 note edges (< 1e-4 maxDiff)', () => {
    const parityPaths = [
      'C:/Users/Administrator/.gemini/antigravity/brain/f0ff2905-5796-4aa6-9cd2-4cf9540dad13/scratch/py_v10_parity.json',
      'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/eval_v10/py_v10_feature_parity.json',
    ];
    const refPath = parityPaths.find((p) => existsSync(p));
    if (refPath) {
      const payload = JSON.parse(readFileSync(refPath, 'utf-8')) as {
        cases: Array<{
          label: string;
          n: number;
          nBars: number;
          L: number;
          f128: number[];
          bf80: number[];
          quarter: number[];
          gid: number[];
          bidx: number[];
          wpid: number[];
          bfo: number[];
          bsec: number[];
          f160: number[];
          bf104: number[];
          bge: number[];
          nge_sums: number[];
        }>;
      };

      // 1. Real 5-genre eval40 cache_v10 pieces (Baroque, Classical, Romantic, Impressionist, POP909)
      //    Exercises full TS v7 -> v9 -> v10 upgrade across ALL 160 note dims & ALL 104 bar dims!
      expect(payload.cases.length).toBeGreaterThanOrEqual(5);
      for (const c of payload.cases) {
        const f128 = Float32Array.from(c.f128);
        const bf80 = Float32Array.from(c.bf80);
        const quarter = Float64Array.from(c.quarter);
        const gid = Int32Array.from(c.gid);
        const bidx = Int16Array.from(c.bidx);
        const wpid = Int32Array.from(c.wpid);

        const spans: Array<[number, number]> = [];
        for (let i = 0; i < c.n; ) {
          let j = i + 1;
          while (j < c.n && gid[j] === gid[i]) j++;
          spans.push([i, j]);
          i = j;
        }

        // Exact v7 -> v9 step
        const pitch = new Float32Array(c.n);
        const durQV9 = new Float32Array(c.n);
        for (let i = 0; i < c.n; i++) {
          pitch[i] = Math.round(f128[i * 128 + 0] * 24 + 60);
          durQV9[i] = Math.max(
            0.02,
            Math.expm1(Math.min(2.85, Math.max(0, f128[i * 128 + 16] * 2.8))),
          );
        }
        const pv = trackPolyphonicVoicesV9(pitch, quarter, durQV9, spans, f128);
        const form = computeWholePieceFormV9(
          bf80,
          c.nBars,
          bidx,
          pitch,
          durQV9,
          f128,
          pv.streamId,
          pv.cantabile,
        );
        expect(Array.from(form.barFirstOcc), `${c.label} barFirstOcc`).toEqual(c.bfo);
        expect(Array.from(form.barSectionId), `${c.label} barSectionId`).toEqual(c.bsec);

        const f144 = new Float32Array(c.n * 144);
        for (let i = 0; i < c.n; i++) f144.set(f128.subarray(i * 128, (i + 1) * 128), i * 144);
        const gHs = spans.map(([s]) => f128[s * 128 + 116]);
        for (let g = 0; g < spans.length; g++) {
          const [s, e] = spans[g];
          const dHs = Math.max(
            -1,
            Math.min(1, (g + 1 < spans.length ? gHs[g + 1] : gHs[g]) - gHs[g]),
          );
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
            f144[o + 141] = isOrn ? Math.log1p(Math.min(8, durQV9[i])) / 2.2 : 0;
            f144[o + 142] = form.bfExtra[bidx[i] * 16 + 0];
            f144[o + 143] = form.bfExtra[bidx[i] * 16 + 7];
          }
        }
        const bf96 = new Float32Array(c.nBars * 96);
        for (let m = 0; m < c.nBars; m++) {
          bf96.set(bf80.subarray(m * 80, (m + 1) * 80), m * 96);
          bf96.set(form.bfExtra.subarray(m * 16, (m + 1) * 16), m * 96 + 80);
        }

        // Exact v9 -> v10 step
        const { features: f160, barFeatures: bf104 } = upgradeScoreV9ToV10(
          f144,
          bf96,
          quarter,
          spans,
          bidx,
          c.nBars,
        );

        // Compare ALL 160 note dims (< 1e-4 maxDiff vs Python!)
        let maxNfDiff = 0;
        let worstNfCol = -1;
        for (let i = 0; i < c.n; i++) {
          for (let d = 0; d < OPUSLIN_V10_FEATURE_DIM; d++) {
            const diff = Math.abs(f160[i * 160 + d] - c.f160[i * 160 + d]);
            if (diff > maxNfDiff) {
              maxNfDiff = diff;
              worstNfCol = d;
            }
          }
        }
        expect(maxNfDiff, `${c.label} worst note col ${worstNfCol}`).toBeLessThan(1e-4);

        // Compare ALL 104 bar dims (< 1e-4 maxDiff vs Python!)
        let maxBfDiff = 0;
        let worstBfCol = -1;
        for (let m = 0; m < c.nBars; m++) {
          for (let d = 0; d < OPUSLIN_V10_BAR_FEATURE_DIM; d++) {
            const diff = Math.abs(bf104[m * 104 + d] - c.bf104[m * 104 + d]);
            if (diff > maxBfDiff) {
              maxBfDiff = diff;
              worstBfCol = d;
            }
          }
        }
        expect(maxBfDiff, `${c.label} worst bar col ${worstBfCol}`).toBeLessThan(1e-4);

        // Compare 3-edge Bar Form Graph EXACT element-by-element equality!
        const bge = buildBarFormEdgesV10(form.barFirstOcc, form.barSectionId, c.nBars, bf104);
        expect(Array.from(bge), `${c.label} bar3 graph`).toEqual(c.bge);

        // Compare 8-edge Musical Graph exact sums!
        const nge = buildMusicalGraphEdgesV10(gid, f160, bidx, wpid, 0, c.L);
        const ngeSums = Array.from({ length: 8 }, (_, e) => {
          let s = 0;
          for (let k = e * c.L * c.L; k < (e + 1) * c.L * c.L; k++) s += nge[k];
          return s;
        });
        expect(ngeSums, `${c.label} note8 graph`).toEqual(c.nge_sums);
      }
    }

    // 2. Live Python `features_v10.py` + `model_v10.py` subprocess parity check on `extractOpuslinV10Features`
    const pyExe =
      'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/venv/Scripts/python.exe';
    if (existsSync(pyExe)) {
      const score = makeRichHarmonySyncopationScoreV10();
      const v9 = extractOpuslinV9Features(score);
      const v10 = extractOpuslinV10Features(score);
      const n = score.notes.length;
      const wp = new Int32Array(n);
      for (let i = 0; i < n; i++)
        wp[i] = Math.min(63, Math.max(0, v10.phraseId[i] - v10.phraseId[0]));

      const pyScript = [
        'import json, sys, numpy as np, torch',
        'sys.path.insert(0, r"c:\\Users\\Administrator\\.gemini\\antigravity\\scratch\\pianora\\scripts\\performance-models\\train")',
        'from features_v10 import upgrade_score_v9_to_v10',
        'from model_v10 import build_bar_form_edges_v10, build_musical_graph_edges_v10',
        'inp = json.loads(sys.stdin.read())',
        'n, m = inp["n"], inp["nBars"]',
        'f144 = np.array(inp["f144"], dtype=np.float32).reshape(n, 144)',
        'bf96 = np.array(inp["bf96"], dtype=np.float32).reshape(m, 96)',
        'q = np.array(inp["q"], dtype=np.float32)',
        'gid = np.array(inp["gid"], dtype=np.int32)',
        'bidx = np.array(inp["bidx"], dtype=np.int16)',
        'bfo = np.array(inp["bfo"], dtype=np.int64)',
        'bsec = np.array(inp["bsec"], dtype=np.int64)',
        'wp = np.array(inp["wp"], dtype=np.int64)',
        'f160, bf104, _, _ = upgrade_score_v9_to_v10(f144, bf96, q, gid, bidx)',
        'bge = build_bar_form_edges_v10(torch.from_numpy(bfo)[None], torch.from_numpy(bsec)[None], torch.from_numpy(bf104)[None])[0].numpy()',
        'nge = build_musical_graph_edges_v10(torch.from_numpy(gid.astype(np.int64))[None], torch.from_numpy(f160)[None], torch.from_numpy(bidx.astype(np.int64))[None], torch.from_numpy(wp)[None])[0].numpy()',
        'print(json.dumps({"f160": f160.reshape(-1).tolist(), "bf104": bf104.reshape(-1).tolist(), "bge": bge.astype(np.uint8).reshape(-1).tolist(), "nge_sums": [int(nge[e].sum()) for e in range(8)]}))',
      ].join('\n');

      const pyInput = JSON.stringify({
        n,
        nBars: v9.nBars,
        f144: Array.from(v9.features),
        bf96: Array.from(v9.barFeatures),
        q: score.notes.map((nt) => Math.fround(nt.quarter)),
        gid: Array.from(v9.gid),
        bidx: Array.from(v9.noteBarIdx),
        bfo: Array.from(v9.barFirstOcc),
        bsec: Array.from(v9.barSectionId),
        wp: Array.from(wp),
      });
      const pyOut = JSON.parse(
        execFileSync(pyExe, ['-c', pyScript], {
          input: pyInput,
          encoding: 'utf-8',
          maxBuffer: 32 * 1024 * 1024,
        }),
      ) as { f160: number[]; bf104: number[]; bge: number[]; nge_sums: number[] };

      let maxLiveNf = 0;
      for (let i = 0; i < v10.features.length; i++) {
        maxLiveNf = Math.max(maxLiveNf, Math.abs(v10.features[i] - pyOut.f160[i]));
      }
      expect(maxLiveNf).toBeLessThan(1e-4);

      let maxLiveBf = 0;
      for (let i = 0; i < v10.barFeatures.length; i++) {
        maxLiveBf = Math.max(maxLiveBf, Math.abs(v10.barFeatures[i] - pyOut.bf104[i]));
      }
      expect(maxLiveBf).toBeLessThan(1e-4);

      const tsBge = buildBarFormEdgesV10(
        v10.barFirstOcc,
        v10.barSectionId,
        v10.nBars,
        v10.barFeatures,
      );
      expect(Array.from(tsBge)).toEqual(pyOut.bge);

      const tsNge = buildMusicalGraphEdgesV10(v10.gid, v10.features, v10.noteBarIdx, wp, 0, n);
      const tsNgeSums = Array.from({ length: 8 }, (_, e) => {
        let s = 0;
        for (let k = e * n * n; k < (e + 1) * n * n; k++) s += tsNge[k];
        return s;
      });
      expect(tsNgeSums).toEqual(pyOut.nge_sums);
    }
  }, 15000);
});

describe('OpuslinRubato v10 4-voice decoder, widened style tempo & OrnamentContext', () => {
  it('decodes independent 4-voice timing (S/A/T/B), widened ±0.24 style tempo envelope & 16-value OrnamentContext', () => {
    const score = makePolyphonicScoreV10();
    const ext = extractOpuslinV10Features(score);
    const n = score.notes.length;
    const pred12 = new Float32Array(n * OPUSLIN_V10_TARGET_DIM);
    for (let i = 0; i < n; i++) {
      const fOff = i * OPUSLIN_V10_FEATURE_DIM;
      const isSoprano = ext.features[fOff + 128] > 0.5;
      const isAlto = ext.features[fOff + 129] > 0.5;
      const isTenor = ext.features[fOff + 130] > 0.5;
      pred12[i * 12 + 0] = 0.2;
      pred12[i * 12 + 9] = isTenor ? 1.0 : isSoprano ? -0.5 : 0.0;
      pred12[i * 12 + 2] = isAlto ? 0.8 : 0.0;
      pred12[i * 12 + 11] = 0.4;
    }
    const macroPlan = new Float32Array(ext.nBars * OPUSLIN_V10_BAR_TARGET_DIM);
    for (let m = 0; m < ext.nBars; m++) {
      macroPlan[m * 10 + 0] = 0.3;
      macroPlan[m * 10 + 1] = -0.15;
      macroPlan[m * 10 + 7] = 0.5;
    }

    const { performance: perfNeutral } = decodeOpuslinV10Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0.0,
      ext.barFeatures,
      ext.nBars,
      0,
      undefined,
      ext.noteBarIdx,
      macroPlan,
    );
    const [s0, e0] = ext.spans[0];
    let tSoprano = 0,
      tAlto = 0,
      tTenor = 0,
      tBass = 0;
    for (let i = s0; i < e0; i++) {
      const fOff = i * OPUSLIN_V10_FEATURE_DIM;
      if (ext.features[fOff + 128] > 0.5) tSoprano = perfNeutral.notes[i].s;
      if (ext.features[fOff + 129] > 0.5) tAlto = perfNeutral.notes[i].s;
      if (ext.features[fOff + 130] > 0.5) tTenor = perfNeutral.notes[i].s;
      if (ext.features[fOff + 131] > 0.5) tBass = perfNeutral.notes[i].s;
    }
    expect(tTenor - tBass).toBeGreaterThan(0.03);
    expect(tAlto - tBass).toBeGreaterThan(0.015);
    expect(tTenor - tSoprano).toBeGreaterThan(0.05);

    // 16-value joint OrnamentContextTuple attached on ornament host note 0
    const ctx0 = perfNeutral.ornamentContext?.[0];
    expect(ctx0).toBeDefined();
    expect(ctx0!.length).toBe(16);
    expect(ctx0!.every(Number.isFinite)).toBe(true);

    // Widened ±0.24 style tempo envelope (`0.76..1.30x`) vs neutral
    const { performance: perfFast } = decodeOpuslinV10Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      OPUSLIN_V10_GLOBAL_TEMPO_BIAS_MAX,
      ext.barFeatures,
      ext.nBars,
      4,
    );
    const { performance: perfSlow } = decodeOpuslinV10Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      -OPUSLIN_V10_GLOBAL_TEMPO_BIAS_MAX,
      ext.barFeatures,
      ext.nBars,
      5,
    );
    const spanOf = (p: typeof perfNeutral) => p.notes[n - 1].s - p.notes[0].s;
    const ratioFast = spanOf(perfFast) / spanOf(perfNeutral);
    const ratioSlow = spanOf(perfSlow) / spanOf(perfNeutral);
    expect(ratioFast).toBeCloseTo(Math.pow(2, -0.24), 2);
    expect(ratioSlow).toBeCloseTo(Math.pow(2, 0.24), 2);
    expect(ratioSlow / ratioFast).toBeGreaterThan(1.35);

    // Calibrated v10 priorCfg formula: min(1 + 0.65 * (cfg - 1), 1.55)
    expect(computePriorCfgV10(1.0)).toBeCloseTo(1.0, 6);
    expect(computePriorCfgV10(OPUSLIN_V10_DEFAULT_CFG_SCALE)).toBeCloseTo(1.2925, 6);
    expect(computePriorCfgV10(2.5)).toBeCloseTo(1.55, 6);

    // Balanced prototype (id=0) is exact zero; Pop Lyrical (id=15) & Romantic (id=1) carry exported v10 protos
    expect(Array.from(getStyleLatentV10(0))).toEqual(new Array(OPUSLIN_V10_STYLE_DIM).fill(0));
    expect(getStyleLatentV10(15)[7]).toBeCloseTo(1.55, 5);
    expect(getStyleLatentV10(1)[1]).toBeCloseTo(1.8, 5);
    expect(getStyleLatentV10(1)[8]).toBeCloseTo(0.10644, 5);
  });

  it('finalizes pedals cleanly on v10 decoder output without non-finite values', () => {
    const score = makeRichHarmonySyncopationScoreV10();
    const ext = extractOpuslinV10Features(score);
    const pred12 = new Float32Array(score.notes.length * OPUSLIN_V10_TARGET_DIM);
    for (let i = 0; i < score.notes.length; i++) {
      pred12[i * 12 + 5] = 0.65;
      pred12[i * 12 + 6] = i % 8 === 0 ? 0.8 : 0.1;
    }
    const { performance, writtenDurArr } = decodeOpuslinV10Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0.0,
      ext.barFeatures,
      ext.nBars,
      0,
    );
    const raw = Object.assign(performance, { _pred12: pred12, _writtenDurArr: writtenDurArr });
    finalizeOpuslinV10Pedals(score, raw, applyWrittenPedals);
    expect(
      raw.notes.every((nt) => Number.isFinite(nt.s) && Number.isFinite(nt.d) && nt.d > 0),
    ).toBe(true);
    expect(raw.pedals.length).toBeGreaterThan(0);
  });

  it('applies neural-gated slur hold (including fast dry slurs >= 0.125q), unfolded-trill-only 0.90 guard, and 3s written-pedal simile gap', () => {
    const score = makeSmallScoreV10('Wolfgang Amadeus Mozart', 4);
    // Customize note shapes:
    // 0: dry long slur (len=1.0q, ped=0.05) -> SHOULD get >= 0.92 slur floor
    // 1: pedaled long slur (len=1.0q, ped=0.65) -> must NOT be forced to 0.92!
    // 2: dry fast slur (len=0.25q, ped=0.05) -> SHOULD get >= 0.90 fast slur floor!
    // 3: mordent host (ornamentKind=4, len=1.0q, ped=0.05, no slur) -> must NOT be forced to 0.90!
    // 4: unfolded trill host (ornamentKind=1, len=1.0q, ped=0.05, no slur) -> SHOULD get >= 0.90 floor!
    // 5: dry short slur-end (len=0.25q, ped=0.05) -> must NOT be smeared!
    // 6: dry short staccato inside slur (len=0.25q, ped=0.05) -> must NOT be smeared!
    // 7: dry unslurred short note (len=0.25q, ped=0.05) -> must NOT be forced!
    const notes = score.notes;
    notes[0].length = 1.0;
    notes[0].slurBeam = [0, 1, 0, 0, 0, 0];
    notes[1].length = 1.0;
    notes[1].slurBeam = [0, 1, 0, 0, 0, 0];
    notes[2].length = 0.25;
    notes[2].slurBeam = [0, 1, 0, 0, 0, 0];
    notes[3].length = 1.0;
    notes[3].slurBeam = [0, 0, 0, 0, 0, 0];
    notes[3].ornamentKind = 4;
    notes[3].notation = [1, 0, 0, 0, 0, 0, 0, 0, 0];
    notes[4].length = 1.0;
    notes[4].slurBeam = [0, 0, 0, 0, 0, 0];
    notes[4].ornamentKind = 1;
    notes[4].notation = [1, 0, 0, 0, 0, 0, 0, 0, 0];
    notes[5].length = 0.25;
    notes[5].slurBeam = [0, 0, 1, 0, 0, 0];
    notes[6].length = 0.25;
    notes[6].slurBeam = [0, 1, 0, 0, 0, 0];
    notes[6].notation = [0, 0, 0, 1, 0, 0, 0, 0, 0];
    notes[7].length = 0.25;
    notes[7].slurBeam = [0, 0, 0, 0, 0, 0];

    const ext = extractOpuslinV10Features(score);
    const pred12 = new Float32Array(notes.length * OPUSLIN_V10_TARGET_DIM);
    for (let i = 0; i < notes.length; i++) {
      pred12[i * 12 + 4] = -1.0; // neural artFactor = 0.50 (detached)
      pred12[i * 12 + 5] = i === 1 ? 0.65 : 0.05;
    }

    const { performance, writtenDurArr } = decodeOpuslinV10Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0.0,
      ext.barFeatures,
      ext.nBars,
      0,
    );
    expect(performance.notes[0].d / writtenDurArr[0]).toBeGreaterThanOrEqual(0.91);
    expect(performance.notes[1].d / writtenDurArr[1]).toBeLessThan(0.65);
    expect(performance.notes[2].d / writtenDurArr[2]).toBeGreaterThanOrEqual(0.89);
    expect(performance.notes[3].d / writtenDurArr[3]).toBeLessThan(0.65);
    expect(performance.notes[4].d / writtenDurArr[4]).toBeGreaterThanOrEqual(0.89);
    expect(performance.notes[5].d / writtenDurArr[5]).toBeLessThan(0.65);
    expect(performance.notes[6].d / writtenDurArr[6]).toBeLessThan(0.65);
    expect(performance.notes[7].d / writtenDurArr[7]).toBeLessThan(0.65);

    // Finalization keeps dry slurs legato while preserving pedaled, slur-end, staccato, and unslurred articulation
    const raw = Object.assign(performance, { _pred12: pred12, _writtenDurArr: writtenDurArr });
    finalizeOpuslinV10Pedals(score, raw, applyWrittenPedals);
    expect(raw.notes[0].d / writtenDurArr[0]).toBeGreaterThanOrEqual(0.91);
    expect(raw.notes[1].d / writtenDurArr[1]).toBeLessThan(0.65);
    expect(raw.notes[2].d / writtenDurArr[2]).toBeGreaterThanOrEqual(0.89);
    expect(raw.notes[5].d / writtenDurArr[5]).toBeLessThan(0.65);
    expect(raw.notes[6].d / writtenDurArr[6]).toBeLessThan(0.65);
    expect(raw.notes[7].d / writtenDurArr[7]).toBeLessThan(0.65);

    // applyWrittenPedals 3s simile gap: keeps neural pedals in a 4s unmarked gap (> 3s), suppresses inside a 2s gap (<= 3s)
    const simileScore = makeSmallScoreV10('Frédéric Chopin', 8); // 0..15s
    simileScore.pedals = [
      { time: 0.0, value: 127, number: 64 },
      { time: 1.0, value: 0, number: 64 },
      // 2.0s gap [1.0 .. 3.0] -> <= 3s, neural pedal suppressed
      { time: 3.0, value: 127, number: 64 },
      { time: 4.0, value: 0, number: 64 },
      // 4.5s gap [4.0 .. 8.5] -> > 3s, neural simile pedal preserved!
      { time: 8.5, value: 127, number: 64 },
      { time: 9.5, value: 0, number: 64 },
    ];
    const take: Parameters<typeof applyWrittenPedals>[1] = {
      notes: simileScore.notes.map((nt) => ({
        p: nt.p,
        s: nt.s,
        d: nt.d,
        v: nt.v,
        scoreTime: nt.s,
      })),
      pedals: [
        { time: 1.5, value: 110, number: 64 },
        { time: 2.5, value: 0, number: 64 },
        { time: 5.0, value: 112, number: 64 },
        { time: 7.5, value: 0, number: 64 },
      ],
    };
    const mergedPedals = applyWrittenPedals(simileScore, take);
    expect(mergedPedals.some((cc) => cc.value === 110)).toBe(false); // 2s gap stays dry
    expect(mergedPedals.some((cc) => cc.value === 112)).toBe(true); // 4.5s simile gap preserved!
  });

  it('protects fast descending slurred sextuplets (Winter Wind wd=0.072s) when written pedal lifts without smearing staccato, slur-end, or pedaled notes', () => {
    // Winter Wind Allegro con brio: half=69 -> quarter=138 BPM, sextuplet 16th length=1/6, wd≈0.0725s (< 0.08s)
    const bpm = 138;
    const spq = 60 / bpm;
    const lenQ = 1 / 6;
    const wdNom = lenQ * spq; // ~0.07246s
    const notes: InputNote[] = [];
    for (let k = 0; k < 25; k++) {
      const q = k * lenQ;
      const bar = Math.floor(q / 4);
      // Descending E6..E4 sextuplet run, with an intentional same-pitch re-strike at k=19 -> k=20
      const pitch = k === 20 ? 88 - 19 : 88 - k;
      const isStaccato = k === 21;
      const isStaccatissimo = k === 22;
      const isSlurEnd = k === 23;
      const isTrailingPedalNote = k === 24;
      notes.push({
        p: pitch,
        s: q * spq,
        d: wdNom,
        v: 96,
        quarter: q,
        length: lenQ,
        voice: 0,
        divisions: 480,
        bar,
        barStart: bar * 4,
        numerator: 4,
        denominator: 4,
        bpm,
        tempoStart: 0,
        notation: [0, 0, 0, isStaccato ? 1 : 0, 0, 0, 0, 0, isStaccatissimo ? 1 : 0],
        slurBeam: isTrailingPedalNote
          ? [1, 0, 0, 0, 0, 0]
          : isSlurEnd
            ? [0, 0, 1, 0, 0, 0]
            : k === 0
              ? [1, 0, 0, 0, 0, 0]
              : [0, 1, 0, 0, 0, 0],
        dynamic: 0.85,
        dynamicStart: 0,
      });
    }
    // Written pedal DOWN on beats 1-2 [0..2q], LIFTS (*) at beat 3 (2q -> note 12), re-presses at bar 2 (4q)
    const score: ModelScore = {
      notes,
      pedals: [
        { time: 0, value: 127, number: 64 },
        { time: 2 * spq, value: 0, number: 64 },
      ],
      composer: 'Frédéric Chopin',
      hasMetronome: true,
    };

    const ext = extractOpuslinV10Features(score);
    const pred12 = new Float32Array(notes.length * OPUSLIN_V10_TARGET_DIM);
    for (let i = 0; i < notes.length; i++) {
      pred12[i * 12 + 4] = -1.0; // short raw finger hold = 0.50 * wd
      pred12[i * 12 + 5] = i === 18 ? 0.25 : 0.7; // note 18 exercises 0.20..0.35 predPed band too
    }

    const { performance, writtenDurArr } = decodeOpuslinV10Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0.0,
      undefined,
      0,
      0,
    );
    expect(writtenDurArr[12]).toBeCloseTo(wdNom, 3);
    expect(writtenDurArr[12]).toBeLessThan(0.08);
    const preFinalizeDurs = performance.notes.map((nt) => nt.d);
    // Before pedal finalization, neural model predicted pedal (0.70) so raw finger holds are ~0.50 * wd
    expect(preFinalizeDurs[0] / writtenDurArr[0]).toBeCloseTo(0.5, 2);
    expect(preFinalizeDurs[12] / writtenDurArr[12]).toBeCloseTo(0.5, 2);

    const raw = Object.assign(performance, { _pred12: pred12, _writtenDurArr: writtenDurArr });
    finalizeOpuslinV10Pedals(score, raw, applyWrittenPedals);

    // Pedaled beats 1-2 (cc64 = 127): keep exact detached finger articulation!
    for (let k = 0; k <= 11; k++) {
      expect(raw.notes[k].d, `pedaled sextuplet ${k}`).toBeCloseTo(preFinalizeDurs[k], 6);
      expect(raw.notes[k].d / writtenDurArr[k]).toBeLessThan(0.55);
    }

    // Unpedaled beats 3-4 after written `*` (cc64 = 0): slurred sextuplets extended to >= 0.88 * wd (0.90 * wd)!
    for (let k = 12; k <= 18; k++) {
      expect(
        raw.notes[k].d / writtenDurArr[k],
        `unpedaled slurred sextuplet ${k}`,
      ).toBeGreaterThanOrEqual(0.88);
    }

    // Same-pitch re-strike at k=19 -> k=20: extended for legato yet strictly capped with >= 8ms clearance!
    expect(raw.notes[19].d / writtenDurArr[19]).toBeGreaterThanOrEqual(0.85);
    expect(raw.notes[20].s - (raw.notes[19].s + raw.notes[19].d)).toBeGreaterThanOrEqual(0.0079);

    // Staccato (k=21), staccatissimo (k=22), and slur-end (k=23) keep their EXACT raw articulation!
    expect(raw.notes[21].d).toBeCloseTo(preFinalizeDurs[21], 6);
    expect(raw.notes[22].d).toBeCloseTo(preFinalizeDurs[22], 6);
    expect(raw.notes[23].d).toBeCloseTo(preFinalizeDurs[23], 6);

    // Direct guardUnpedaledLegatoV10 boundary checks:
    // 0: sub-25ms grace fragment (< 0.025s) stays untouched
    // 1: fast 72ms slurred sextuplet (cc64=0) -> 0.90 * wd
    // 2: fast 72ms unslurred pedal-dependent note (predPed=0.70, cc64=0) -> 0.88 * wd
    // 3: fast 72ms unslurred dry note (predPed=0.10, cc64=0) -> stays untouched
    const microScore: ModelScore = {
      notes: [
        {
          ...notes[12],
          s: 0,
          d: 0.02,
          length: 0.04,
          slurBeam: [0, 1, 0, 0, 0, 0],
          notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        {
          ...notes[13],
          s: 0.1,
          d: 0.072,
          length: 1 / 6,
          slurBeam: [0, 1, 0, 0, 0, 0],
          notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        {
          ...notes[14],
          s: 0.2,
          d: 0.072,
          length: 1 / 6,
          slurBeam: [0, 0, 0, 0, 0, 0],
          notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        {
          ...notes[15],
          s: 0.3,
          d: 0.072,
          length: 1 / 6,
          slurBeam: [0, 0, 0, 0, 0, 0],
          notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        },
      ],
      pedals: [],
      composer: 'Frédéric Chopin',
    };
    const microPerf: Performance = {
      notes: [
        { p: 76, scoreTime: 0, s: 0, d: 0.01, v: 96 },
        { p: 75, scoreTime: 0.1, s: 0.1, d: 0.036, v: 96 },
        { p: 74, scoreTime: 0.2, s: 0.2, d: 0.036, v: 96 },
        { p: 73, scoreTime: 0.3, s: 0.3, d: 0.036, v: 96 },
      ],
      pedals: [],
    };
    const microPred12 = new Float32Array(4 * OPUSLIN_V10_TARGET_DIM);
    microPred12[0 * 12 + 5] = 0.7;
    microPred12[1 * 12 + 5] = 0.7;
    microPred12[2 * 12 + 5] = 0.7;
    microPred12[3 * 12 + 5] = 0.1;
    guardUnpedaledLegatoV10(
      microScore,
      microPerf,
      microPred12,
      Float64Array.from([0.02, 0.072, 0.072, 0.072]),
    );
    expect(microPerf.notes[0].d).toBeCloseTo(0.01, 6); // sub-25ms fragment untouched
    expect(microPerf.notes[1].d / 0.072).toBeCloseTo(0.9, 4); // 72ms slurred sextuplet protected
    expect(microPerf.notes[2].d / 0.072).toBeCloseTo(0.88, 4); // 72ms unslurred pedal-guard protected
    expect(microPerf.notes[3].d).toBeCloseTo(0.036, 6); // 72ms unslurred dry note untouched
  });

  it('eliminates streaming clock jumps (0.0 ms drift across W0->W1->Final at lockEndNote=256 and notes[512]) and pins winBestK in WebGPU streaming', async () => {
    // 1400-note piece -> 3 streaming windows: [0, 512], [256, 1280], [1024, 1400]
    const longScore = makeSmallScoreV10('Streaming Zero-Seam Test', 700);
    expect(longScore.notes.length).toBe(1400);

    // 1. ONNX streaming path (opuslinPerformerV10) with window-dependent tempo offset to stress-test seams!
    let encCall = 0;
    const mockStreamRun: Run = async (name, feeds) => {
      if (name === 'macro') {
        const nBars = feeds.bar_features.dims[1];
        return {
          bar_ctx: tensorTracker.createFloat(
            new Float32Array(nBars * OPUSLIN_V10_MACRO_DIM).fill(0.1),
            [1, nBars, OPUSLIN_V10_MACRO_DIM],
          ),
          macro_plan: tensorTracker.createFloat(
            new Float32Array(nBars * OPUSLIN_V10_BAR_TARGET_DIM).fill(0.02),
            [1, nBars, OPUSLIN_V10_BAR_TARGET_DIM],
          ),
          global_tempo_bias: tensorTracker.createFloat([0.0], [1]),
        } as unknown as Awaited<ReturnType<Run>>;
      }
      if (name === 'encoder') {
        const L = feeds.features.dims[1];
        const call = encCall++;
        const mu = new Float32Array(L * OPUSLIN_V10_TARGET_DIM);
        // Deliberately give W0, W1, W2 markedly different log_tempo (ch1) to trigger worst-case seam pressure!
        const ltBias = call === 0 ? -0.22 : call === 1 ? +0.18 : -0.1;
        for (let i = 0; i < L; i++) mu[i * 12 + 1] = ltBias;
        return {
          flow_ctx: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V10_ENC_DIM), [
            1,
            L,
            OPUSLIN_V10_ENC_DIM,
          ]),
          mu: tensorTracker.createFloat(mu, [1, L, OPUSLIN_V10_TARGET_DIM]),
        } as unknown as Awaited<ReturnType<Run>>;
      }
      const L = feeds.x_t.dims[1];
      return {
        v: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V10_TARGET_DIM), [
          1,
          L,
          OPUSLIN_V10_TARGET_DIM,
        ]),
        h_next: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V10_ENC_DIM), [
          1,
          L,
          OPUSLIN_V10_ENC_DIM,
        ]),
      } as unknown as Awaited<ReturnType<Run>>;
    };

    const partials: Array<{ doneW: number; readyNotes: number; times: number[] }> = [];
    const finalPerf = await opuslinPerformerV10(
      longScore,
      mockStreamRun,
      () => 0,
      () => {},
      {
        steps: 2,
        onPartial: (partial, doneW, _totW, readyNotes) => {
          partials.push({ doneW, readyNotes, times: partial.notes.map((nt) => nt.s) });
        },
      },
    );
    expect(partials.length).toBeGreaterThanOrEqual(2);
    // W0 locks at windows[1][0] = 256 (NOT 512!), W1 locks at windows[2][0] = 1024!
    expect(partials[0].readyNotes).toBe(256);
    expect(partials[1].readyNotes).toBe(1024);

    // Every note in W0's locked prefix [0..256) has EXACT 0.0000 ms drift vs W1 and Final!
    let maxDriftW0 = 0;
    for (let i = 0; i < 256; i++) {
      maxDriftW0 = Math.max(
        maxDriftW0,
        Math.abs(partials[1].times[i] - partials[0].times[i]),
        Math.abs(finalPerf.notes[i].s - partials[0].times[i]),
      );
    }
    expect(maxDriftW0).toBeLessThan(1e-9);

    // Every note in W1's locked prefix [0..1024) (including notes[512]!) has EXACT 0.0000 ms drift vs Final!
    let maxDriftW1 = 0;
    for (let i = 0; i < 1024; i++) {
      maxDriftW1 = Math.max(maxDriftW1, Math.abs(finalPerf.notes[i].s - partials[1].times[i]));
    }
    expect(maxDriftW1).toBeLessThan(1e-9);

    // 2. WebGPU streaming path (RubatoWebGpuEngineV10): locks at 256 & pins winBestK = win0BestK on W1+!
    let readCall = 0;
    const mockWg = installMockWebGpuV10({
      tightGpu: false,
      fillReadback: (arr) => {
        readCall++;
        // On W0 critic readback, make candidate k=2 win decisively; give distinct candidate predictions
        for (let i = 0; i < arr.length; i++) {
          arr[i] = ((i % 13) - 6) * 0.01 + (readCall % 3) * 0.03;
        }
      },
    });
    try {
      const blob = buildSyntheticOrv10Blob({ hasCritic: true });
      const wgEng = await RubatoWebGpuEngineV10.create(blob);
      const wgPartials: Array<{ readyNotes: number; times: number[] }> = [];
      const wgFinal = await wgEng.predict(
        longScore,
        () => 0.1,
        () => {},
        {
          bestOf: 4,
          onPartial: (partial, _doneW, _totW, readyNotes) => {
            wgPartials.push({ readyNotes, times: partial.notes.map((nt) => nt.s) });
          },
        },
      );
      expect(wgPartials.length).toBeGreaterThanOrEqual(2);
      expect(wgPartials[0].readyNotes).toBe(256);
      expect(wgPartials[1].readyNotes).toBe(1024);
      for (let i = 0; i < 256; i++) {
        expect(Math.abs(wgPartials[1].times[i] - wgPartials[0].times[i])).toBeLessThan(1e-9);
        expect(Math.abs(wgFinal.notes[i].s - wgPartials[0].times[i])).toBeLessThan(1e-9);
      }
      for (let i = 0; i < 1024; i++) {
        expect(Math.abs(wgFinal.notes[i].s - wgPartials[1].times[i])).toBeLessThan(1e-9);
      }
      wgEng.dispose();
    } finally {
      mockWg.restore();
    }
  });
});

interface MockRunStatsV10 {
  macroCalls: Array<{ barFeatDim: number; barEdgeCount: number; nBars: number }>;
  encoderCalls: Array<{ featDim: number; noteEdgeCount: number; L: number }>;
  flowCalls: Array<{
    t: number;
    hasPrev: number;
    hPrevFirst: number;
    cfgScale: number;
    encoderInputsDisposedBeforeFlow: boolean;
  }>;
}

function createMockV10Run(
  opts: { failOnEncoderCall?: number; failOnFlowCall?: number; errorMessage?: string } = {},
): { run: Run; stats: MockRunStatsV10 } {
  const stats: MockRunStatsV10 = { macroCalls: [], encoderCalls: [], flowCalls: [] };
  let lastEncoderInputTensors: TrackedTensor[] = [];

  const run: Run = async (name, feeds) => {
    if (name === 'macro') {
      const nBars = feeds.bar_features.dims[1];
      const barFeatDim = feeds.bar_features.dims[2];
      const barEdgeCount = feeds.bar_graph_edges.dims[1];
      stats.macroCalls.push({ barFeatDim, barEdgeCount, nBars });
      const z0 = (feeds.z_style.data as Float32Array)[0] ?? 0;
      const barCtx = new Float32Array(nBars * OPUSLIN_V10_MACRO_DIM).fill(0.1 + 0.05 * z0);
      const macroPlan = new Float32Array(nBars * OPUSLIN_V10_BAR_TARGET_DIM).fill(0.02 + 0.01 * z0);
      return {
        bar_ctx: tensorTracker.createFloat(barCtx, [1, nBars, OPUSLIN_V10_MACRO_DIM]),
        macro_plan: tensorTracker.createFloat(macroPlan, [1, nBars, OPUSLIN_V10_BAR_TARGET_DIM]),
        global_tempo_bias: tensorTracker.createFloat([0.08 * z0], [1]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    if (name === 'encoder') {
      const L = feeds.features.dims[1];
      const featDim = feeds.features.dims[2];
      const noteEdgeCount = feeds.graph_edges.dims[1];
      stats.encoderCalls.push({ featDim, noteEdgeCount, L });
      lastEncoderInputTensors = [
        feeds.features as unknown as TrackedTensor,
        feeds.phrase_pool_w as unknown as TrackedTensor,
        feeds.win_phrase_idx as unknown as TrackedTensor,
      ];
      if (opts.failOnEncoderCall === stats.encoderCalls.length) {
        throw new Error(opts.errorMessage ?? `encoder failed on call ${stats.encoderCalls.length}`);
      }
      const z = feeds.z_style.data as Float32Array;
      const isZeroZ = z.every((v) => v === 0);
      const nm0 = (feeds.note_macro.data as Float32Array)[0] ?? 0;
      const flowCtx = new Float32Array(L * OPUSLIN_V10_ENC_DIM);
      const mu = new Float32Array(L * OPUSLIN_V10_TARGET_DIM);
      for (let i = 0; i < L * OPUSLIN_V10_ENC_DIM; i++) {
        flowCtx[i] = (isZeroZ ? 0.1 : 0.35) + nm0 * 0.1;
      }
      for (let i = 0; i < L * OPUSLIN_V10_TARGET_DIM; i++) {
        const ch = i % OPUSLIN_V10_TARGET_DIM;
        mu[i] = (isZeroZ ? 0.08 : 0.28) + ch * 0.01 + nm0 * 0.05;
      }
      return {
        flow_ctx: tensorTracker.createFloat(flowCtx, [1, L, OPUSLIN_V10_ENC_DIM]),
        mu: tensorTracker.createFloat(mu, [1, L, OPUSLIN_V10_TARGET_DIM]),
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
      const v = new Float32Array(L * OPUSLIN_V10_TARGET_DIM);
      for (let i = 0; i < v.length; i++) {
        v[i] = 0.04 + 0.02 * fctx0 + 0.01 * hasPrev + 0.005 * hPrevFirst;
      }
      const hNext = new Float32Array(L * OPUSLIN_V10_ENC_DIM).fill(flowCallIdx * 0.25);
      return {
        v: tensorTracker.createFloat(v, [1, L, OPUSLIN_V10_TARGET_DIM]),
        h_next: tensorTracker.createFloat(hNext, [1, L, OPUSLIN_V10_ENC_DIM]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    throw new Error(`Unexpected graph: ${name}`);
  };

  return { run, stats };
}

describe('OpuslinRubato v10 ONNX/WASM single-window & full-performer inference', () => {
  beforeEach(() => {
    tensorTracker.reset();
  });

  it('passes exact v10 ONNX shapes (104 bar, 3 bar edges, 160 note, 8 note edges), chains h_prev, and leaks zero tensors', async () => {
    const score = makeSmallScoreV10('V10 Single Window', 4);
    const ext = extractOpuslinV10Features(score);
    const L = score.notes.length;
    const x0Slice = new Float32Array(L * OPUSLIN_V10_TARGET_DIM).fill(0.05);
    const activeBarCtx = new Float32Array(ext.nBars * OPUSLIN_V10_MACRO_DIM).fill(0.1);
    const activeMacroPlan = new Float32Array(ext.nBars * OPUSLIN_V10_BAR_TARGET_DIM).fill(0.02);

    for (const steps of [2, 4] as const) {
      tensorTracker.reset();
      const { run, stats } = createMockV10Run();
      let stepCount = 0;
      const pred = await runOpuslinV10SingleWindow(
        {
          score,
          start: 0,
          end: L,
          zStyleArr: new Float32Array(OPUSLIN_V10_STYLE_DIM),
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

      expect(pred.length).toBe(L * OPUSLIN_V10_TARGET_DIM);
      expect(pred.every(Number.isFinite)).toBe(true);
      expect(stats.encoderCalls).toEqual([
        { featDim: OPUSLIN_V10_FEATURE_DIM, noteEdgeCount: OPUSLIN_V10_NUM_EDGES, L },
      ]);
      expect(stepCount).toBe(1 + steps);
      expect(stats.flowCalls.map((c) => c.hasPrev)).toEqual(
        Array.from({ length: steps }, (_, i) => (i > 0 ? 1 : 0)),
      );
      expect(stats.flowCalls[0].hPrevFirst).toBe(0);
      expect(stats.flowCalls[1].hPrevFirst).toBeCloseTo(0.25, 6);
      expect(stats.flowCalls.every((c) => c.encoderInputsDisposedBeforeFlow)).toBe(true);
      expect(tensorTracker.live.size).toBe(0);
    }
  });

  it('matches opuslinPerformerV10 vs runOpuslinV10SingleWindow with v10 CFG (1.45 default) & cache hits, and disposes tensors on error', async () => {
    const score = makeSmallScoreV10('V10 Primary vs Helper', 4);
    const ext = extractOpuslinV10Features(score);
    const L = score.notes.length;
    const zStyle = new Float32Array(OPUSLIN_V10_STYLE_DIM);
    zStyle[0] = 0.8;
    const temp = 0.25;
    const constNormal = () => 0.4;

    const primaryRun = createMockV10Run();
    const progressEvents: Array<[number, number]> = [];
    const primaryResult = await opuslinPerformerV10(
      score,
      primaryRun.run,
      constNormal,
      (done, total) => progressEvents.push([done, total]),
      { zStyle, temperature: temp, steps: 2 },
    );

    expect(primaryRun.stats.macroCalls).toEqual([
      {
        barFeatDim: OPUSLIN_V10_BAR_FEATURE_DIM,
        barEdgeCount: OPUSLIN_V10_NUM_BAR_EDGES,
        nBars: ext.nBars,
      },
      {
        barFeatDim: OPUSLIN_V10_BAR_FEATURE_DIM,
        barEdgeCount: OPUSLIN_V10_NUM_BAR_EDGES,
        nBars: ext.nBars,
      },
    ]);
    expect(primaryRun.stats.encoderCalls.length).toBe(2);
    expect(
      primaryRun.stats.flowCalls.every(
        (c) => Math.abs(c.cfgScale - OPUSLIN_V10_DEFAULT_CFG_SCALE) < 1e-5,
      ),
    ).toBe(true);
    expect(progressEvents).toEqual([
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ]);
    expect(tensorTracker.live.size).toBe(0);

    // Single-window helper bit-exact parity
    const helperRun = createMockV10Run();
    const helperPred = await runOpuslinV10SingleWindow(
      {
        score,
        start: 0,
        end: L,
        zStyleArr: zStyle,
        effCfg: OPUSLIN_V10_DEFAULT_CFG_SCALE,
        steps: 2,
        activeBarCtx: new Float32Array(ext.nBars * OPUSLIN_V10_MACRO_DIM).fill(
          0.1 + 0.05 * zStyle[0],
        ),
        activeMacroPlan: new Float32Array(ext.nBars * OPUSLIN_V10_BAR_TARGET_DIM).fill(
          0.02 + 0.01 * zStyle[0],
        ),
        uncondBarCtx: new Float32Array(ext.nBars * OPUSLIN_V10_MACRO_DIM).fill(0.1),
        uncondMacroPlan: new Float32Array(ext.nBars * OPUSLIN_V10_BAR_TARGET_DIM).fill(0.02),
        x0Slice: new Float32Array(L * OPUSLIN_V10_TARGET_DIM).fill(0.4 * temp),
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

    // Warm cache hit skips macro and encoder
    tensorTracker.reset();
    const warmRun = createMockV10Run();
    const warmResult = await opuslinPerformerV10(score, warmRun.run, constNormal, () => {}, {
      zStyle,
      temperature: temp,
      steps: 2,
    });
    expect(warmRun.stats.macroCalls.length).toBe(0);
    expect(warmRun.stats.encoderCalls.length).toBe(0);
    expect(Array.from(warmResult._pred12!)).toEqual(Array.from(primaryResult._pred12!));
    expect(tensorTracker.live.size).toBe(0);

    // Error cleanup check
    tensorTracker.reset();
    const errScore = makeSmallScoreV10('V10 Error Cleanup', 4);
    const errMock = createMockV10Run({ failOnFlowCall: 2, errorMessage: 'v10 flow boom' });
    await expect(
      opuslinPerformerV10(
        errScore,
        errMock.run,
        () => 0.1,
        () => {},
        { zStyle, cfgScale: 1.45, steps: 2 },
      ),
    ).rejects.toThrow('v10 flow boom');
    expect(tensorTracker.allocated.length).toBeGreaterThan(0);
    expect(tensorTracker.live.size).toBe(0);
  });

  it('zero-centers globalTempoBias (styled - uncond) so unconditional macro leakage never rushes Balanced or compounds styled tempos', async () => {
    const score = makeSmallScoreV10('V10 Zero-Center Tempo Bias', 6);
    const zFast = new Float32Array(OPUSLIN_V10_STYLE_DIM);
    zFast[0] = 1.0;

    // Mock macro model with +0.07 unconditional baseline leakage on z_style = 0, and +0.15 raw on styled zFast!
    // After zero-centering: Balanced gets EXACT 0.00 (NOT +0.07!), and styled gets +0.15 - 0.07 = +0.08!
    const leakRun: Run = async (name, feeds) => {
      if (name === 'macro') {
        const nBars = feeds.bar_features.dims[1];
        const z = feeds.z_style.data as Float32Array;
        const isZeroZ = z.every((v) => v === 0);
        return {
          bar_ctx: tensorTracker.createFloat(new Float32Array(nBars * OPUSLIN_V10_MACRO_DIM), [
            1,
            nBars,
            OPUSLIN_V10_MACRO_DIM,
          ]),
          macro_plan: tensorTracker.createFloat(
            new Float32Array(nBars * OPUSLIN_V10_BAR_TARGET_DIM),
            [1, nBars, OPUSLIN_V10_BAR_TARGET_DIM],
          ),
          global_tempo_bias: tensorTracker.createFloat([isZeroZ ? 0.07 : 0.15], [1]),
        } as unknown as Awaited<ReturnType<Run>>;
      }
      if (name === 'encoder') {
        const L = feeds.features.dims[1];
        return {
          flow_ctx: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V10_ENC_DIM), [
            1,
            L,
            OPUSLIN_V10_ENC_DIM,
          ]),
          mu: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V10_TARGET_DIM), [
            1,
            L,
            OPUSLIN_V10_TARGET_DIM,
          ]),
        } as unknown as Awaited<ReturnType<Run>>;
      }
      const L = feeds.x_t.dims[1];
      return {
        v: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V10_TARGET_DIM), [
          1,
          L,
          OPUSLIN_V10_TARGET_DIM,
        ]),
        h_next: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V10_ENC_DIM), [
          1,
          L,
          OPUSLIN_V10_ENC_DIM,
        ]),
      } as unknown as Awaited<ReturnType<Run>>;
    };

    const perfZero = await opuslinPerformerV10(
      score,
      leakRun,
      () => 0,
      () => {},
      { steps: 2, temperature: 0 },
    );
    const perfStyled = await opuslinPerformerV10(
      score,
      leakRun,
      () => 0,
      () => {},
      {
        zStyle: zFast,
        cfgScale: 1.0, // cfgScale=1.0 still captures uncondTempoBias for zero-centering!
        steps: 2,
        temperature: 0,
      },
    );

    const n = score.notes.length;
    const rawSpan = score.notes[n - 1].s - score.notes[0].s;
    const balSpan = perfZero.notes[n - 1].s - perfZero.notes[0].s;
    const stySpan = perfStyled.notes[n - 1].s - perfStyled.notes[0].s;
    // Balanced has ZERO leakage (+0.07 ignored -> 1.00x written span)
    expect(balSpan / rawSpan).toBeCloseTo(1.0, 3);
    // Styled applies ONLY delta (+0.15 - 0.07 = +0.08 log2 -> 2^-0.08), NOT raw +0.15 (2^-0.15)!
    expect(stySpan / balSpan).toBeCloseTo(Math.pow(2, -0.08), 2);
    expect(tensorTracker.live.size).toBe(0);
  });
});

function buildSyntheticOrv10Blob(opts?: { hasCritic?: boolean; badMagic?: boolean }): Uint8Array {
  const hasCritic = opts?.hasCritic ?? true;
  const D_MACRO = 256;
  const D_PHRASE = 256;
  const D_MODEL = 384;
  const D_CRITIC = 192;
  const STYLE_DIM = 32;
  const MACRO_COND_DIM = 128;
  const PHRASE_COND_DIM = 128;
  const ENC_STYLE_DIM = 192;
  const FLOW_DIM = 384;
  const FLOW_COND_DIM = 128;

  const config = {
    version: 10,
    magic_label: 'ORV10',
    feature_dim: OPUSLIN_V10_FEATURE_DIM, // 160
    bar_feature_dim: OPUSLIN_V10_BAR_FEATURE_DIM, // 104
    target_dim: 12,
    bar_target_dim: 10,
    phrase_target_dim: 6,
    style_dim: STYLE_DIM,
    num_graph_edges: OPUSLIN_V10_NUM_EDGES, // 8
    num_bar_graph_edges: OPUSLIN_V10_NUM_BAR_EDGES, // 3
    global_tempo_bias_max: OPUSLIN_V10_GLOBAL_TEMPO_BIAS_MAX, // 0.24
    d_macro: D_MACRO,
    macro_cond_dim: 304,
    macro_pre_layers: 1,
    macro_core_layers: 2,
    macro_coda_layers: 1,
    macro_max_loops: 4,
    macro_default_loops: 4,
    macro_gate_rank: 32,
    macro_heads: 8,
    macro_pre_kernels: [5],
    macro_core_kernels: [9, 15],
    macro_coda_kernels: [7],
    d_phrase: D_PHRASE,
    phrase_cond_dim: 288,
    phrase_pre_layers: 1,
    phrase_core_layers: 2,
    phrase_coda_layers: 1,
    phrase_max_loops: 4,
    phrase_default_loops: 3,
    phrase_gate_rank: 32,
    phrase_heads: 8,
    d_model: D_MODEL,
    enc_pre_layers: 2,
    enc_core_layers: 4,
    enc_coda_layers: 2,
    enc_max_loops: 4,
    enc_default_loops: 3,
    enc_gate_rank: 64,
    enc_heads: 12,
    enc_pre_kernels: [5, 7],
    enc_core_kernels: [7, 9, 15, 9],
    enc_coda_kernels: [7, 15],
    flow_dim: FLOW_DIM,
    flow_layers: 4,
    flow_heads: 12,
    flow_gate_rank: 64,
    flow_kernels: [7, 9, 15, 9],
    window_len: 1024,
    has_critic: hasCritic,
    critic_in_dim: OPUSLIN_V10_CRITIC_IN_DIM, // 192
    critic_d: D_CRITIC,
    critic_pre_layers: 1,
    critic_core_layers: 2,
    critic_coda_layers: 1,
    critic_max_loops: 2,
    critic_default_loops: 2,
    critic_gate_rank: 32,
    critic_pre_kernels: [5],
    critic_core_kernels: [9, 15],
    critic_coda_kernels: [9],
    residual_scale: [2.2, 3.6, 2.0, 1.8, 1.8, 2.8, 2.5, 2.5, 2.6, 2.0, 2.8, 2.4],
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
  const addAg = (prefix: string, d: number, r: number, maxLoops: number) => {
    addLN(`${prefix}.n0`, d);
    addLinW8(`${prefix}.d0`, r, d);
    addLN(`${prefix}.nh`, d);
    addLinW8(`${prefix}.dh`, r, d);
    addLinW8(`${prefix}.up`, d, r);
    addF32(`${prefix}.lb`, [maxLoops, r]);
  };
  const addBlock = (
    prefix: string,
    d: number,
    ffn: number,
    hasConv: boolean,
    kernel: number,
    hasEbias: boolean,
    edges: number,
    heads: number,
    loops: number,
  ) => {
    addLN(`${prefix}.ln1`, d);
    addLinW8(`${prefix}.qkv`, 3 * d, d);
    if (hasEbias) addF32(`${prefix}.ebias`, loops > 1 ? [loops, heads, edges] : [heads, edges]);
    addLinW8(`${prefix}.out`, d, d);
    if (hasConv) {
      addLN(`${prefix}.ln2`, d);
      addLinW8(`${prefix}.pw1`, 2 * d, d);
      addDw(`${prefix}.dw`, d, kernel);
      addLN(`${prefix}.cln`, d);
      addLinW8(`${prefix}.pw2`, d, d);
    }
    addLN(`${prefix}.ln3`, d);
    addLinW8(`${prefix}.ff12`, 2 * ffn, d);
    addLinW8(`${prefix}.ff3`, d, ffn);
  };

  addF32('style.protos', [16, STYLE_DIM]);
  addF32('rope.bar_cos', [1024, 16]);
  addF32('rope.bar_sin', [1024, 16]);
  addF32('rope.phr_cos', [64, 16]);
  addF32('rope.phr_sin', [64, 16]);

  // Macro (in=104, 3 bar edges!)
  addLinF32('m.s0', MACRO_COND_DIM, STYLE_DIM);
  addLinF32('m.s1', MACRO_COND_DIM, MACRO_COND_DIM);
  addF32('m.lemb', [config.macro_max_loops, MACRO_COND_DIM]);
  addLinF32('m.sbias', config.bar_target_dim, MACRO_COND_DIM);
  addLinF32('m.tb0', 128, D_MACRO + MACRO_COND_DIM);
  addLinF32('m.tb1', 1, 128);
  addLinW8('m.in0', D_MACRO, config.bar_feature_dim);
  addLN('m.in_ln', D_MACRO);
  addLinW8('m.in1', D_MACRO, D_MACRO);
  addAg('m.ag', D_MACRO, config.macro_gate_rank, config.macro_max_loops);
  for (let i = 0; i < config.macro_pre_layers; i++) {
    addLinW8(`m.pre${i}.film`, 4 * D_MACRO, MACRO_COND_DIM);
    addBlock(
      `m.pre${i}`,
      D_MACRO,
      512,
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
      512,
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
      512,
      true,
      config.macro_coda_kernels[i],
      true,
      config.num_bar_graph_edges,
      config.macro_heads,
      1,
    );
  }
  addLN('m.fln', D_MACRO);
  addLinW8('m.h0', 128, D_MACRO);
  addLinF32('m.h1', config.bar_target_dim, 128);

  // Phrase (note_in=160)
  addLinF32('p.s0', PHRASE_COND_DIM, STYLE_DIM);
  addLinF32('p.s1', PHRASE_COND_DIM, PHRASE_COND_DIM);
  addF32('p.lemb', [config.phrase_max_loops, PHRASE_COND_DIM]);
  addLinF32('p.sbias', config.phrase_target_dim, PHRASE_COND_DIM);
  addLinW8('p.nproj', 128, config.feature_dim);
  addLinW8('p.mproj', 128, 304);
  addLN('p.in_ln', D_PHRASE);
  addAg('p.ag', D_PHRASE, config.phrase_gate_rank, config.phrase_max_loops);
  for (let i = 0; i < config.phrase_pre_layers; i++) {
    addLinW8(`p.pre${i}.film`, 4 * D_PHRASE, PHRASE_COND_DIM);
    addBlock(`p.pre${i}`, D_PHRASE, 512, false, 0, false, 0, config.phrase_heads, 1);
  }
  for (let i = 0; i < config.phrase_core_layers; i++) {
    addLinW8(`p.c${i}.film`, 6 * D_PHRASE, PHRASE_COND_DIM);
    addBlock(
      `p.c${i}`,
      D_PHRASE,
      512,
      false,
      0,
      false,
      0,
      config.phrase_heads,
      config.phrase_max_loops,
    );
  }
  for (let i = 0; i < config.phrase_coda_layers; i++) {
    addLinW8(`p.cod${i}.film`, 4 * D_PHRASE, PHRASE_COND_DIM);
    addBlock(`p.cod${i}`, D_PHRASE, 512, false, 0, false, 0, config.phrase_heads, 1);
  }
  addLN('p.fln', D_PHRASE);
  addLinW8('p.h0', 128, D_PHRASE);
  addLinF32('p.h1', config.phrase_target_dim, 128);

  // Encoder (in=160, 8 note edges)
  addLinF32('e.s0', ENC_STYLE_DIM, STYLE_DIM);
  addLinF32('e.s1', ENC_STYLE_DIM, ENC_STYLE_DIM);
  addF32('e.lemb', [config.enc_max_loops, ENC_STYLE_DIM]);
  addLinF32('e.sbias', config.target_dim, ENC_STYLE_DIM);
  addLinW8('e.in0', D_MODEL, config.feature_dim);
  addLN('e.in_ln', D_MODEL);
  addLinW8('e.in1', D_MODEL, D_MODEL);
  addLinW8('e.min', D_MODEL, 304);
  addLinW8('e.pin', D_MODEL, 288);
  addLinW8('e.mloop', D_MODEL, 304);
  addLinW8('e.ploop', D_MODEL, 288);
  addLinW8('e.mout', D_MODEL, 304);
  addLinW8('e.pout', D_MODEL, 288);
  addAg('e.ag', D_MODEL, config.enc_gate_rank, config.enc_max_loops);
  for (let i = 0; i < config.enc_pre_layers; i++) {
    addLinW8(`e.pre${i}.film`, 4 * D_MODEL, ENC_STYLE_DIM);
    addBlock(
      `e.pre${i}`,
      D_MODEL,
      640,
      true,
      config.enc_pre_kernels[i],
      true,
      config.num_graph_edges,
      config.enc_heads,
      1,
    );
  }
  for (let i = 0; i < config.enc_core_layers; i++) {
    addLinW8(`e.c${i}.film`, 7 * D_MODEL, ENC_STYLE_DIM);
    addBlock(
      `e.c${i}`,
      D_MODEL,
      640,
      true,
      config.enc_core_kernels[i],
      true,
      config.num_graph_edges,
      config.enc_heads,
      config.enc_max_loops,
    );
  }
  for (let i = 0; i < config.enc_coda_layers; i++) {
    addLinW8(`e.cod${i}.film`, 4 * D_MODEL, ENC_STYLE_DIM);
    addBlock(
      `e.cod${i}`,
      D_MODEL,
      640,
      true,
      config.enc_coda_kernels[i],
      true,
      config.num_graph_edges,
      config.enc_heads,
      1,
    );
  }
  addLN('e.fln', D_MODEL);
  addLinW8('e.p0', 192, D_MODEL);
  addLinF32('e.p1', config.target_dim, 192);

  // Flow
  addLinW8('f.cproj', FLOW_DIM, D_MODEL);
  addLinF32('f.xproj', FLOW_DIM, config.target_dim);
  addF32('f.tfreqs', [32]);
  addLinF32('f.temlp0', 64, 64);
  addLinF32('f.temlp1', 64, 64);
  addLinF32('f.tmlp0', FLOW_COND_DIM, 64);
  addLinF32('f.tmlp1', FLOW_COND_DIM, FLOW_COND_DIM);
  addLinF32('f.smlp0', FLOW_COND_DIM, STYLE_DIM);
  addLinF32('f.smlp1', FLOW_COND_DIM, FLOW_COND_DIM);
  addLinF32('f.cmlp0', 64, 1);
  addLinF32('f.cmlp1', FLOW_COND_DIM, 64);
  addLN('f.sg.nc', FLOW_DIM);
  addLinW8('f.sg.dc', config.flow_gate_rank, FLOW_DIM);
  addLN('f.sg.np', FLOW_DIM);
  addLinW8('f.sg.dp', config.flow_gate_rank, FLOW_DIM);
  addLinW8('f.sg.up', FLOW_DIM, config.flow_gate_rank);
  for (let i = 0; i < config.flow_layers; i++) {
    addLinW8(`f.b${i}.ada`, 9 * FLOW_DIM, FLOW_COND_DIM);
    addLinW8(`f.b${i}.qkv`, 3 * FLOW_DIM, FLOW_DIM);
    addF32(`f.b${i}.ebias`, [config.flow_heads, config.num_graph_edges]);
    addLinW8(`f.b${i}.out`, FLOW_DIM, FLOW_DIM);
    addLinW8(`f.b${i}.pw1`, 2 * FLOW_DIM, FLOW_DIM);
    addDw(`f.b${i}.dw`, FLOW_DIM, config.flow_kernels[i]);
    addLN(`f.b${i}.cln`, FLOW_DIM);
    addLinW8(`f.b${i}.pw2`, FLOW_DIM, FLOW_DIM);
    addLinW8(`f.b${i}.ff12`, 2 * 768, FLOW_DIM);
    addLinW8(`f.b${i}.ff3`, FLOW_DIM, 768);
  }
  addLinW8('f.fada', 2 * FLOW_DIM, FLOW_COND_DIM);
  addLinF32('f.out', config.target_dim, FLOW_DIM);

  // CriticV10 (in=192)
  if (hasCritic) {
    addF32('c.cond', [64]);
    addF32('c.lemb', [config.critic_max_loops, 64]);
    addLinW8('c.in0', D_CRITIC, config.critic_in_dim);
    addLN('c.in_ln', D_CRITIC);
    addLinW8('c.in1', D_CRITIC, D_CRITIC);
    addAg('c.ag', D_CRITIC, config.critic_gate_rank, config.critic_max_loops);
    for (let i = 0; i < config.critic_pre_layers; i++) {
      addLinW8(`c.pre${i}.film`, 4 * D_CRITIC, 64);
      addBlock(`c.pre${i}`, D_CRITIC, 384, true, config.critic_pre_kernels[i], false, 0, 6, 1);
    }
    for (let i = 0; i < config.critic_core_layers; i++) {
      addLinW8(`c.c${i}.film`, 7 * D_CRITIC, 64);
      addBlock(
        `c.c${i}`,
        D_CRITIC,
        384,
        true,
        config.critic_core_kernels[i],
        false,
        0,
        6,
        config.critic_max_loops,
      );
    }
    for (let i = 0; i < config.critic_coda_layers; i++) {
      addLinW8(`c.cod${i}.film`, 4 * D_CRITIC, 64);
      addBlock(`c.cod${i}`, D_CRITIC, 384, true, config.critic_coda_kernels[i], false, 0, 6, 1);
    }
    addLN('c.fln', D_CRITIC);
    addLinW8('c.th0', 64, D_CRITIC);
    addLinF32('c.th1', 1, 64);
    addLinF32('c.pattn', 1, D_CRITIC);
    addLinF32('c.sh0', 64, 2 * D_CRITIC);
    addLinF32('c.sh1', 1, 64);
  }

  const headerBytes = new TextEncoder().encode(JSON.stringify({ config, tensors }));
  const dataOffset = (16 + headerBytes.byteLength + 15) & ~15;
  const blob = new Uint8Array(dataOffset + maxBytes);
  const dv = new DataView(blob.buffer);
  dv.setUint32(0, opts?.badMagic ? 0x3956524f : MAGIC_ORV10, true);
  dv.setUint32(4, 1, true);
  dv.setUint32(8, headerBytes.byteLength, true);
  dv.setUint32(12, dataOffset, true);
  blob.set(headerBytes, 16);
  return blob;
}

function installMockWebGpuV10(opts: {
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
  let mapAsyncCalls = 0;
  const timeline: Array<'submit' | 'mapAsync'> = [];
  const shaderCodes: string[] = [];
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
        async mapAsync() {
          mapAsyncCalls++;
          timeline.push('mapAsync');
        },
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
    createShaderModule: ({ code }: { code: string }) => {
      shaderCodes.push(code);
      return {};
    },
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
        timeline.push('submit');
      },
      async onSubmittedWorkDone() {
        submittedWorkDoneCalls++;
      },
    },
  };

  const mockAdapter = {
    features: new Set<string>(),
    limits,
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
    getStats: () => ({
      submittedWorkDoneCalls,
      queueSubmits,
      mapAsyncCalls,
      timeline: timeline.slice(),
      dispatches: dispatches.slice(),
      shaderCodes: shaderCodes.slice(),
    }),
    resetStats: () => {
      submittedWorkDoneCalls = 0;
      queueSubmits = 0;
      mapAsyncCalls = 0;
      timeline.length = 0;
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

describe('RubatoWebGpuEngineV10 ORV10 header, 3-edge bar3 WGSL, runRawParity & pacing', () => {
  it('validates MAGIC_ORV10 ("OR10") and compiles bar3 + note8 + 192-dim CriticV10 WGSL pipelines', async () => {
    const mock = installMockWebGpuV10({ tightGpu: false });
    try {
      const badBlob = buildSyntheticOrv10Blob({ badMagic: true });
      await expect(RubatoWebGpuEngineV10.create(badBlob)).rejects.toThrow(
        'Invalid ORV10 weight header',
      );

      const blob = buildSyntheticOrv10Blob({ hasCritic: true });
      const eng = await RubatoWebGpuEngineV10.create(blob);
      const { shaderCodes } = mock.getStats();
      expect(shaderCodes.some((s) => s.includes('graphBiasBar3'))).toBe(true);
      expect(shaderCodes.some((s) => s.includes('graphBiasNote8'))).toBe(true);
      expect(shaderCodes.some((s) => s.includes('let bSpan = L * 192u;'))).toBe(true);

      // Smoke-test runRawParity (matching wg_v10_parity_ref.json schema!)
      const M = 16,
        L = 64,
        P = 4;
      const parityOut = await eng.runRawParity(
        new Float32Array(M * OPUSLIN_V10_BAR_FEATURE_DIM),
        new Int16Array(M).fill(-1),
        new Int16Array(M),
        M,
        new Float32Array(L * OPUSLIN_V10_FEATURE_DIM),
        Float32Array.from({ length: L }, (_, i) => i * 0.5),
        Int32Array.from({ length: L }, (_, i) => i >> 1),
        Int16Array.from({ length: L }, (_, i) => Math.floor((i * M) / L)),
        Int32Array.from({ length: L }, (_, i) => Math.floor((i * P) / L)),
        L,
        P,
        new Float32Array(L * OPUSLIN_V10_TARGET_DIM),
        6,
        OPUSLIN_V10_DEFAULT_CFG_SCALE,
        3,
        4,
      );
      expect(parityOut.barMacro.length).toBe(M * 266);
      expect(parityOut.scoreCtx.length).toBe(L * OPUSLIN_V10_ENC_DIM);
      expect(parityOut.muStyled.length).toBe(L * OPUSLIN_V10_TARGET_DIM);
      expect(parityOut.yOut.length).toBe(L * OPUSLIN_V10_TARGET_DIM);
      expect(Number.isFinite(parityOut.tempoBias)).toBe(true);
      expect(Number.isFinite(parityOut.criticScore)).toBe(true);
      eng.dispose();
    } finally {
      mock.restore();
    }
  });

  it('preserves tightGpu Window 0 pacing (7 unstyled / 11 styled CFG) and tightGpu vs desktop dispatch parity', async () => {
    expect(
      getChunkedGpuPacingV10({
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

    const score = makePolyphonicScoreV10();
    const blob = buildSyntheticOrv10Blob({ hasCritic: true });
    const fillDeterministic = (arr: Float32Array) => {
      for (let i = 0; i < arr.length; i++) arr[i] = ((i % 17) - 8) * 0.02;
    };

    const mockTight = installMockWebGpuV10({ tightGpu: true, fillReadback: fillDeterministic });
    let tightOut: Awaited<ReturnType<RubatoWebGpuEngineV10['predict']>>;
    let tightDispatches: Array<{ x: number; y: number; z: number }>;
    try {
      const engine = await RubatoWebGpuEngineV10.create(blob);
      mockTight.resetStats();
      tightOut = await engine.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0, encLoops: 2, bestOf: 2 },
      );
      expect(mockTight.getStats().submittedWorkDoneCalls).toBe(7);
      tightDispatches = mockTight.getStats().dispatches;
      engine.dispose();

      const engineStyled = await RubatoWebGpuEngineV10.create(blob);
      mockTight.resetStats();
      await engineStyled.predict(
        score,
        () => 0,
        () => {},
        { styleId: 1, cfgScale: OPUSLIN_V10_DEFAULT_CFG_SCALE },
      );
      expect(mockTight.getStats().submittedWorkDoneCalls).toBe(11);
      engineStyled.dispose();
    } finally {
      mockTight.restore();
    }

    const mockDesktop = installMockWebGpuV10({ tightGpu: false, fillReadback: fillDeterministic });
    let desktopOut: Awaited<ReturnType<RubatoWebGpuEngineV10['predict']>>;
    let desktopDispatches: Array<{ x: number; y: number; z: number }>;
    try {
      const engine = await RubatoWebGpuEngineV10.create(blob);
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

    expect(tightDispatches).toEqual(desktopDispatches);
    expect(tightOut.notes).toEqual(desktopOut.notes);
    expect(tightOut.pedals).toEqual(desktopOut.pedals);
  });

  it('packs all CPU-side tensors into one shared ArrayBuffer without retaining blob.buffer or per-tensor slicing', async () => {
    const mock = installMockWebGpuV10({ tightGpu: false });
    try {
      const blob = buildSyntheticOrv10Blob({ hasCritic: true });
      const sliceSpy = vi.spyOn(blob.buffer, 'slice');
      const engine = await RubatoWebGpuEngineV10.create(blob);
      expect(sliceSpy).toHaveBeenCalledTimes(0);
      sliceSpy.mockRestore();

      const internal = engine as unknown as {
        styleProtos: Float32Array;
        mS0: { w: Float32Array; b: Float32Array };
        mS1: { w: Float32Array; b: Float32Array };
        mLemb: Float32Array;
        mPreFilms: Array<{ w: Int8Array; s: Float32Array; b: Float32Array }>;
        mCoreFilms: Array<{ w: Int8Array; s: Float32Array; b: Float32Array }>;
        mCodaFilms: Array<{ w: Int8Array; s: Float32Array; b: Float32Array }>;
        mSbias: { w: Float32Array; b: Float32Array };
        mTb0: { w: Float32Array; b: Float32Array };
        mTb1: { w: Float32Array; b: Float32Array };
        pS0: { w: Float32Array; b: Float32Array };
        pPreFilms: Array<{ w: Int8Array; s: Float32Array; b: Float32Array }>;
        eS0: { w: Float32Array; b: Float32Array };
        ePreFilms: Array<{ w: Int8Array; s: Float32Array; b: Float32Array }>;
        fTfreqs: Float32Array;
        fBada: Array<{ w: Int8Array; s: Float32Array; b: Float32Array }>;
        fFada: { w: Int8Array; s: Float32Array; b: Float32Array };
      };

      const views: ArrayBufferView[] = [
        internal.styleProtos,
        internal.mS0.w,
        internal.mS0.b,
        internal.mS1.w,
        internal.mS1.b,
        internal.mLemb,
        ...internal.mPreFilms.flatMap((f) => [f.w, f.s, f.b]),
        ...internal.mCoreFilms.flatMap((f) => [f.w, f.s, f.b]),
        ...internal.mCodaFilms.flatMap((f) => [f.w, f.s, f.b]),
        internal.mSbias.w,
        internal.mSbias.b,
        internal.mTb0.w,
        internal.mTb0.b,
        internal.mTb1.w,
        internal.mTb1.b,
        internal.pS0.w,
        internal.pS0.b,
        ...internal.pPreFilms.flatMap((f) => [f.w, f.s, f.b]),
        internal.eS0.w,
        internal.eS0.b,
        ...internal.ePreFilms.flatMap((f) => [f.w, f.s, f.b]),
        internal.fTfreqs,
        ...internal.fBada.flatMap((f) => [f.w, f.s, f.b]),
        internal.fFada.w,
        internal.fFada.s,
        internal.fFada.b,
      ];

      const uniqueBuffers = new Set(views.map((v) => v.buffer));
      expect(uniqueBuffers.size).toBe(1);
      expect(uniqueBuffers.has(blob.buffer)).toBe(false);
      engine.dispose();
    } finally {
      mock.restore();
    }
  });

  it('defers macro GPU readback until Window 0 with zero mapAsync calls before Window 0 and bit-exact parity across tightGpu and desktop paths', async () => {
    const score = makePolyphonicScoreV10();
    const blob = buildSyntheticOrv10Blob({ hasCritic: true });
    const fillDeterministic = (arr: Float32Array) => {
      for (let i = 0; i < arr.length; i++) arr[i] = ((i % 19) - 9) * 0.015;
    };

    const runPath = async (tightGpu: boolean) => {
      const mock = installMockWebGpuV10({ tightGpu, fillReadback: fillDeterministic });
      try {
        const engine = await RubatoWebGpuEngineV10.create(blob);
        mock.resetStats();
        const styledOut = await engine.predict(
          score,
          () => 0,
          () => {},
          {
            styleId: 1,
            cfgScale: OPUSLIN_V10_DEFAULT_CFG_SCALE,
            encLoops: 2,
            bestOf: 2,
          },
        );
        const stats = mock.getStats();
        // Macro pass submits first, followed by Window 0 submit(s), with ZERO mapAsync calls in between.
        expect(stats.mapAsyncCalls).toBe(1);
        expect(stats.timeline[0]).toBe('submit');
        expect(stats.timeline[1]).toBe('submit');
        expect(stats.timeline.at(-1)).toBe('mapAsync');
        expect(stats.timeline.indexOf('mapAsync')).toBe(stats.timeline.length - 1);
        engine.dispose();
        return styledOut;
      } finally {
        mock.restore();
      }
    };

    const tightStyled = await runPath(true);
    const desktopStyled = await runPath(false);
    expect(tightStyled.notes).toEqual(desktopStyled.notes);
    expect(tightStyled.pedals).toEqual(desktopStyled.pedals);
    expect(Array.from(tightStyled._pred12 ?? [])).toEqual(Array.from(desktopStyled._pred12 ?? []));
  });
});

describe('OpuslinRubato v10 RoPE, cache key & Hann blending helpers', () => {
  it('computes identical Dual-Band 2D-RoPE from Score notes and raw arrays with zero dead allocations', () => {
    const score = makePolyphonicScoreV10();
    const ext = extractOpuslinV10Features(score);
    const quarters = Float32Array.from(score.notes, (nt) => nt.quarter);

    const OrigFloat32Array = globalThis.Float32Array;
    let allocCount = 0;
    globalThis.Float32Array = new Proxy(OrigFloat32Array, {
      construct(target, args, newTarget) {
        allocCount++;
        return Reflect.construct(target, args, newTarget);
      },
    });
    let ropeNotes: { cos: Float32Array; sin: Float32Array };
    try {
      ropeNotes = buildDualBand2DRoPEV10(score.notes, ext.features, 16, 80);
    } finally {
      globalThis.Float32Array = OrigFloat32Array;
    }
    expect(allocCount).toBe(2);
    const ropeArr = buildDualBand2DRoPEFromArraysV10(quarters, ext.features, 16, 80);
    expect(Array.from(ropeNotes.cos)).toEqual(Array.from(ropeArr.cos));
    expect(Array.from(ropeNotes.sin)).toEqual(Array.from(ropeArr.sin));
  });

  it('computes v10 cache keys and Hann window blends accurately', () => {
    expect(scoreCacheKeyV10({ notes: [], pedals: [], composer: 'Chopin' })).toBe('empty');
    const score = makeSmallScoreV10('Frédéric Chopin', 4);
    expect(scoreCacheKeyV10(score)).toMatch(/^v10\|Frédéric Chopin\|8\|/);

    const T = OPUSLIN_V10_TARGET_DIM;
    const windows: Array<[number, number]> = [
      [0, 6],
      [3, 9],
      [6, 12],
    ];
    const acc = new Float32Array(12 * T);
    const ws = new Float32Array(12);
    for (let wIdx = 0; wIdx < windows.length; wIdx++) {
      const [s, e] = windows[wIdx];
      const pred = new Float32Array((e - s) * T).fill(2.0);
      blendWindowPred12V10(acc, ws, pred, windows, wIdx);
    }
    normalizePred12ByWeightSumV10(acc, ws, 12);
    for (let i = 0; i < acc.length; i++) expect(acc[i]).toBeCloseTo(2.0, 5);
  });
});

describe('OpuslinOrnamentNetV10 compatibility in NeuralOrnamentEngineV6', () => {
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

  function makeSyntheticV10OrnamentJson(hidden = 16, ffn = 32): OrnamentNetV6Json {
    const mk = (n: number, seed: number) =>
      encodeF16Array(Array.from({ length: n }, (_, i) => Math.sin(seed + i * 0.31) * 0.2));
    return {
      version: 10,
      rubato_version: 10,
      in_dim: 40,
      style_dim: 32,
      knots: 16,
      style_protos: Array.from({ length: 16 }, (_, s) =>
        Array.from({ length: 32 }, (_, i) => Math.sin(s * 0.5 + i * 0.17) * 0.35),
      ),
      weights: {
        'in_proj.0.weight': { shape: [hidden, 72], b64: mk(hidden * 72, 1) },
        'in_proj.0.bias': { shape: [hidden], b64: mk(hidden, 2) },
        'in_proj.1.weight': { shape: [hidden], b64: mk(hidden, 3) },
        'in_proj.1.bias': { shape: [hidden], b64: mk(hidden, 4) },
        'blocks.0.norm.weight': { shape: [hidden], b64: mk(hidden, 5) },
        'blocks.0.norm.bias': { shape: [hidden], b64: mk(hidden, 6) },
        'blocks.0.fc1.weight': { shape: [ffn, hidden], b64: mk(ffn * hidden, 7) },
        'blocks.0.fc1.bias': { shape: [ffn], b64: mk(ffn, 8) },
        'blocks.0.fc2.weight': { shape: [hidden, ffn], b64: mk(hidden * ffn, 9) },
        'blocks.0.fc2.bias': { shape: [hidden], b64: mk(hidden, 10) },
        'blocks.1.norm.weight': { shape: [hidden], b64: mk(hidden, 11) },
        'blocks.1.norm.bias': { shape: [hidden], b64: mk(hidden, 12) },
        'blocks.1.fc1.weight': { shape: [ffn, hidden], b64: mk(ffn * hidden, 13) },
        'blocks.1.fc1.bias': { shape: [ffn], b64: mk(ffn, 14) },
        'blocks.1.fc2.weight': { shape: [hidden, ffn], b64: mk(hidden * ffn, 15) },
        'blocks.1.fc2.bias': { shape: [hidden], b64: mk(hidden, 16) },
        'blocks.2.norm.weight': { shape: [hidden], b64: mk(hidden, 17) },
        'blocks.2.norm.bias': { shape: [hidden], b64: mk(hidden, 18) },
        'blocks.2.fc1.weight': { shape: [ffn, hidden], b64: mk(ffn * hidden, 19) },
        'blocks.2.fc1.bias': { shape: [ffn], b64: mk(ffn, 20) },
        'blocks.2.fc2.weight': { shape: [hidden, ffn], b64: mk(hidden * ffn, 21) },
        'blocks.2.fc2.bias': { shape: [hidden], b64: mk(hidden, 22) },
        'final_norm.weight': { shape: [hidden], b64: mk(hidden, 23) },
        'final_norm.bias': { shape: [hidden], b64: mk(hidden, 24) },
        'head.weight': { shape: [36, hidden], b64: mk(36 * hidden, 25) },
        'head.bias': { shape: [36], b64: mk(36, 26) },
      },
    };
  }

  it('accepts version 10 (40-dim + hostStretch/turnLinger) without falling back to v6 and loads via ensureOrnamentNetV6', async () => {
    const json = makeSyntheticV10OrnamentJson();
    const engine = new NeuralOrnamentEngineV6(json);
    expect(engine.version).toBe(10);
    expect(engine.inDim).toBe(40);

    // Verify in_dim default inference when omitted for version 10
    const noInDimJson = { ...json, in_dim: undefined as unknown as number };
    const engineInferred = new NeuralOrnamentEngineV6(noInDimJson);
    expect(engineInferred.version).toBe(10);
    expect(engineInferred.inDim).toBe(40);

    const ctx40 = Float32Array.from({ length: 40 }, (_, i) => Math.sin(i * 0.25) * 0.4);
    const pred0 = engine.predict(ctx40, 0);
    const pred6 = engine.predict(ctx40, 6);
    expect(pred0.kPred).toBeGreaterThanOrEqual(3);
    expect(pred0.kPred).toBeLessThanOrEqual(24);
    expect(pred0.hostStretch).toBeDefined();
    expect(pred0.turnLinger).toBeDefined();
    expect(Math.abs(pred0.hostStretch!)).toBeLessThanOrEqual(0.25);
    expect(pred0.turnLinger!).toBeGreaterThan(0);
    expect(pred0.turnLinger!).toBeLessThan(1);
    expect(pred6.landing).not.toBe(pred0.landing);

    const host: SimpleNote = { p: 79, s: 1.0, d: 1.4, v: 76, scoreIndex: 0 };
    const nextNote: SimpleNote = { p: 77, s: 2.4, d: 0.5, v: 68, scoreIndex: 1 };
    const mark: ScoreOrnament = {
      kind: 'trill',
      index: 0,
      pitch: 79,
      upper: 81,
      lower: 77,
      next: 1,
      writtenDuration: 1.4,
      writtenGap: 1.4,
      quarterSeconds: 0.65,
      period: 'romantic',
    };
    const joint16 = [
      0.7, 0.85, 0.9, -0.2, 0.2, -0.1, 0.6, 0.3, 0.4, -0.15, 0.8, 0.5, 0.8, 0.4, 0.45, 0.2,
    ] as const;
    const notes = realizeOrnamentNeuralV6(host, mark, undefined, nextNote, engine, 6, 0, joint16);
    expect(notes).not.toBeNull();
    expect(notes!.length).toBeGreaterThanOrEqual(10);
    expect(
      notes!.every((n) => Number.isFinite(n.s) && Number.isFinite(n.d) && Number.isFinite(n.v)),
    ).toBe(true);

    // ensureOrnamentNetV6 loader accepts version: 10
    setOrnamentNetV6(null);
    try {
      const encoded = new TextEncoder().encode(JSON.stringify(json));
      const loaded = await ensureOrnamentNetV6(async () => new Uint8Array(encoded));
      expect(loaded).not.toBeNull();
      expect(loaded!.version).toBe(10);
      expect(loaded!.inDim).toBe(40);
    } finally {
      setOrnamentNetV6(null);
    }

    // Smoke-test real exported ornament_net_v10.json when present on disk
    const realPath =
      'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\3e21f0d4-4200-4ef0-afbb-61ac59ad14a1\\scratch\\runs\\opuslin_rubato_v10\\export\\ornament_net_v10.json';
    if (existsSync(realPath)) {
      const realJson = JSON.parse(readFileSync(realPath, 'utf8')) as OrnamentNetV6Json;
      const realEng = new NeuralOrnamentEngineV6(realJson);
      expect(realEng.version).toBe(10);
      expect(realEng.inDim).toBe(40);
      for (const sid of [0, 1, 3, 6, 13, 15]) {
        const rp = realEng.predict(ctx40, sid);
        expect(Number.isFinite(rp.landing)).toBe(true);
        expect(Number.isFinite(rp.legato)).toBe(true);
        expect(Number.isFinite(rp.hostStretch!)).toBe(true);
        expect(Number.isFinite(rp.turnLinger!)).toBe(true);
      }
      const realNotes = realizeOrnamentNeuralV6(
        host,
        mark,
        undefined,
        nextNote,
        realEng,
        6,
        0,
        joint16,
      );
      expect(realNotes).not.toBeNull();
      expect(realNotes!.length).toBeGreaterThanOrEqual(10);
    }
  });
});
