import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
  applyLoopCdV11,
  blendWindowPred12V11,
  buildBarFormEdgesV11,
  buildDualBand2DRoPEFromArraysV11,
  buildDualBand2DRoPEV11,
  buildMacroCriticInputV11,
  buildMusicalGraphEdgesV11,
  clampMacroPlanV11,
  computePrefixInpaintLenV11,
  computePriorCfgV11,
  decodeOpuslinV11Performance,
  extractOpuslinV11Features,
  finalizeOpuslinV11Pedals,
  getStyleLatentV11,
  guardUnpedaledLegatoV11,
  isBarCadenceAnchorV11,
  normalizePred12ByWeightSumV11,
  OPUSLIN_V11_BAR_FEATURE_DIM,
  OPUSLIN_V11_BAR_TARGET_DIM,
  OPUSLIN_V11_CRITIC_DIM,
  OPUSLIN_V11_CRITIC_IN_DIM,
  OPUSLIN_V11_DEFAULT_CFG_SCALE,
  OPUSLIN_V11_ENC_DIM,
  OPUSLIN_V11_FEATURE_DIM,
  OPUSLIN_V11_GLOBAL_TEMPO_BIAS_MAX,
  OPUSLIN_V11_MACRO_COND_DIM,
  OPUSLIN_V11_MACRO_CRITIC_DIM,
  OPUSLIN_V11_MACRO_CRITIC_IN_DIM,
  OPUSLIN_V11_MACRO_DIM,
  OPUSLIN_V11_MACRO_FLOW_DIM,
  OPUSLIN_V11_NUM_BAR_EDGES,
  OPUSLIN_V11_NUM_EDGES,
  OPUSLIN_V11_PHRASE_COND_DIM,
  OPUSLIN_V11_PHRASE_DIM,
  OPUSLIN_V11_STYLE_DIM,
  OPUSLIN_V11_TARGET_DIM,
  opuslinPerformerV11,
  runOpuslinV11SingleWindow,
  scoreCacheKeyV11,
  upgradeScoreV10ToV11,
} from '../../src/engine/performance/opuslinPerformerV11';
import {
  getChunkedGpuPacingV11,
  MAGIC_ORV11,
  packBarGraphAttrV11,
  packGraphAttrV11,
  RubatoWebGpuEngineV11,
} from '../../src/engine/performance/rubatoWebGpuV11';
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

const PY_EXE =
  'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/venv/Scripts/python.exe';
const CACHE_V11_DIR =
  'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/data/cache_v11';
const TRAIN_DIR =
  'c:/Users/Administrator/.gemini/antigravity/scratch/pianora/scripts/performance-models/train';

function makeRichXmlScoreV11(composer = 'Frédéric Chopin', isPop = false): ModelScore {
  const notes: InputNote[] = [];
  const chordProg: Array<Array<[number, number, number, number]>> = [
    [
      [0.0, 48, 1.5, 3],
      [0.0, 55, 1.5, 2],
      [0.0, 64, 1.0, 1],
      [0.0, 72, 1.0, 0],
      [1.5, 74, 0.5, 0],
      [2.0, 52, 1.5, 3],
      [2.0, 60, 1.5, 2],
      [2.5, 76, 1.0, 0],
    ],
    [
      [0.0, 53, 1.5, 3],
      [0.0, 60, 1.5, 2],
      [0.0, 65, 1.0, 1],
      [0.0, 72, 1.0, 0],
      [2.0, 43, 1.5, 3],
      [2.0, 59, 1.5, 2],
      [2.0, 72, 1.0, 0],
      [3.0, 71, 0.5, 0],
    ],
    [
      [0.0, 45, 1.5, 3],
      [0.0, 57, 1.5, 2],
      [0.0, 64, 1.0, 1],
      [0.0, 72, 0.5, 0],
      [0.5, 72, 0.5, 0],
      [1.0, 76, 1.0, 0],
      [2.0, 50, 1.5, 3],
      [2.0, 54, 1.5, 2],
      [2.0, 78, 1.5, 0],
    ],
    [
      [0.0, 43, 1.5, 3],
      [0.0, 59, 1.5, 2],
      [0.0, 65, 1.0, 1],
      [0.0, 77, 1.5, 0],
      [2.0, 36, 1.0, 3],
      [2.0, 55, 1.0, 2],
      [2.0, 64, 1.0, 1],
      [2.0, 76, 1.0, 0],
    ],
  ];

  const spq = 60.0 / 112.0;
  for (let bar = 0; bar < 20; bar++) {
    const shift = bar >= 14 ? 5 : 0;
    const rows = chordProg[bar % 4];
    for (let ri = 0; ri < rows.length; ri++) {
      const [beatOff, p0, dur, voice] = rows[ri];
      const q = bar * 4 + beatOff;
      const isTrill = bar % 4 === 3 && ri === 3;
      const isAcc = bar % 5 === 1 && ri === 4;
      const isApp = bar % 5 === 2 && ri === 4;
      const isTrem = bar % 4 === 2 && ri === 5;
      const hasExplicitRest = bar % 4 === 3 && ri === rows.length - 1;
      const notation = [isTrill ? 1 : 0, 0, 0, 0, 0, 0, 0, 0, isAcc ? 1 : 0];
      notes.push({
        p: p0 + shift,
        s: q * spq,
        d: dur * spq,
        v: 72,
        quarter: q,
        length: dur,
        voice,
        divisions: 480,
        bar,
        barStart: bar * 4,
        numerator: 4,
        denominator: 4,
        bpm: 112,
        tempoStart: 0,
        notation,
        slurBeam: [
          ri === 0 ? 1 : 0,
          ri > 0 && ri < rows.length - 1 ? 1 : 0,
          ri === rows.length - 1 ? 1 : 0,
          0,
          0,
          0,
        ],
        dynamic: bar >= 10 && bar <= 13 ? 0.85 : 0.4,
        dynamicStart: 0,
        tempoWords: bar === 15 ? [0, 0, -0.5, 0] : [0, 0, 0, 0],
        ornamentKind: isTrill ? 1 : isTrem ? 6 : 0,
        graceOrder: isAcc ? -2 : isApp ? -1 : undefined,
        followingRest: hasExplicitRest ? 1.0 : 0,
      });
    }
  }
  notes.sort((a, b) => (a.quarter !== b.quarter ? a.quarter - b.quarter : a.p - b.p));

  // Written <pedal> marks: full press, <pedal type="change"> quick re-catch, half-pedal, and release
  const pedals: ModelScore['pedals'] = [
    { time: 0.0, value: 127, number: 64 },
    { time: 4.0 * spq, value: 0, number: 64 },
    { time: 4.0 * spq + 0.02, value: 127, number: 64 }, // quick re-catch (<pedal type="change">)
    { time: 10.0 * spq, value: 64, number: 64 }, // half-pedal!
    { time: 16.0 * spq, value: 0, number: 64 },
    { time: 24.0 * spq, value: 127, number: 64 },
    { time: 40.0 * spq, value: 0, number: 64 },
  ];

  return {
    notes,
    pedals,
    composer: isPop ? 'Jay Chou' : composer,
    hasMetronome: true,
  };
}

function makeFlatMarkFreeMidiScoreV11(): ModelScore {
  const notes: InputNote[] = [];
  for (let bar = 0; bar < 8; bar++) {
    // 2 beats sounding, 2 beats silent rest gap in both hands — NO explicit marks or followingRest!
    for (const [beatOff, p, voice] of [
      [0.0, 48, 1],
      [0.0, 72, 0],
      [1.0, 55, 1],
      [1.0, 76, 0],
    ] as const) {
      const q = bar * 4 + beatOff;
      notes.push({
        p,
        s: q * 0.5,
        d: 0.45,
        v: 72,
        quarter: q,
        length: 0.9,
        voice,
        divisions: 480,
        bar,
        barStart: bar * 4,
        numerator: 4,
        denominator: 4,
        bpm: 120,
        tempoStart: 0,
        notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        slurBeam: [0, 0, 0, 0, 0, 0],
        dynamic: 0,
        dynamicStart: 0,
      });
    }
  }
  return { notes, pedals: [], composer: 'MIDI Import' };
}

function makeSmallScoreV11(composer: string, bars = 4): ModelScore {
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

describe('OpuslinRubato v11 176-dim/112-dim features, revived col 61, piece-relative Edge 2 & Python parity', () => {
  it('extracts finite 176-dim note features, 112-dim bar features, revived col 61 on mark-free MIDI, and bit-exact bar3/note8 graph packing', () => {
    const score = makeRichXmlScoreV11('Frédéric Chopin', true);
    const ext = extractOpuslinV11Features(score);
    expect(ext.features.length).toBe(score.notes.length * OPUSLIN_V11_FEATURE_DIM);
    expect(ext.barFeatures.length).toBe(ext.nBars * OPUSLIN_V11_BAR_FEATURE_DIM);
    for (let i = 0; i < ext.features.length; i++)
      expect(Number.isFinite(ext.features[i])).toBe(true);
    for (let i = 0; i < ext.barFeatures.length; i++)
      expect(Number.isFinite(ext.barFeatures[i])).toBe(true);

    // Every single v11 note feature (160..175) and bar feature (104..111) must be active on this score!
    for (let c = 160; c < OPUSLIN_V11_FEATURE_DIM; c++) {
      let maxAbs = 0;
      for (let i = 0; i < score.notes.length; i++) {
        maxAbs = Math.max(maxAbs, Math.abs(ext.features[i * OPUSLIN_V11_FEATURE_DIM + c]));
      }
      expect(maxAbs, `note feature col ${c}`).toBeGreaterThan(1e-4);
    }
    for (let c = 104; c < OPUSLIN_V11_BAR_FEATURE_DIM; c++) {
      let maxAbs = 0;
      for (let m = 0; m < ext.nBars; m++) {
        maxAbs = Math.max(maxAbs, Math.abs(ext.barFeatures[m * OPUSLIN_V11_BAR_FEATURE_DIM + c]));
      }
      expect(maxAbs, `bar feature col ${c}`).toBeGreaterThan(1e-4);
    }

    // Revived col 61 works even on completely mark-free MIDI scores (no dynamic/slur/notation/followingRest)!
    const midiScore = makeFlatMarkFreeMidiScoreV11();
    const midiExt = extractOpuslinV11Features(midiScore);
    let maxCol61 = 0;
    let maxCol173 = 0;
    let maxBf73 = 0;
    let maxBf108 = 0;
    for (let i = 0; i < midiScore.notes.length; i++) {
      maxCol61 = Math.max(maxCol61, midiExt.features[i * OPUSLIN_V11_FEATURE_DIM + 61]);
      maxCol173 = Math.max(maxCol173, midiExt.features[i * OPUSLIN_V11_FEATURE_DIM + 173]);
    }
    for (let m = 0; m < midiExt.nBars; m++) {
      maxBf73 = Math.max(maxBf73, midiExt.barFeatures[m * OPUSLIN_V11_BAR_FEATURE_DIM + 73]);
      maxBf108 = Math.max(maxBf108, midiExt.barFeatures[m * OPUSLIN_V11_BAR_FEATURE_DIM + 108]);
    }
    expect(maxCol61).toBeGreaterThan(0.3);
    expect(maxCol173).toBeGreaterThan(0.3);
    expect(maxBf73).toBeGreaterThan(0.3);
    expect(maxBf108).toBeGreaterThan(0.3);

    // 3-Edge Piece-Relative Bar Form Graph matches packBarGraphAttrV11 (WGSL bar3) bit-for-bit!
    const bge = buildBarFormEdgesV11(ext.barFirstOcc, ext.barSectionId, ext.nBars, ext.barFeatures);
    expect(bge.length).toBe(OPUSLIN_V11_NUM_BAR_EDGES * ext.nBars * ext.nBars);
    const barAttr = packBarGraphAttrV11(
      ext.barFirstOcc,
      ext.barSectionId,
      ext.barFeatures,
      ext.nBars,
    );
    const mm = ext.nBars * ext.nBars;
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
        expect(bge[0 * mm + i * ext.nBars + j]).toBe(qRoot === kRoot && dm >= 6 ? 1 : 0);
        expect(bge[1 * mm + i * ext.nBars + j]).toBe(qSec === kSec ? 1 : 0);
        expect(bge[2 * mm + i * ext.nBars + j]).toBe(kAnc !== 0 && (qAnc !== 0 || dm <= 4) ? 1 : 0);
      }
    }

    // Piece-relative Edge 2 anchor: flat uniform etude (Op.25/1 failure mode) does NOT over-fire!
    const flatBf = new Float32Array(20 * OPUSLIN_V11_BAR_FEATURE_DIM);
    for (let m = 0; m < 20; m++) {
      flatBf[m * OPUSLIN_V11_BAR_FEATURE_DIM + 96] = 0.55; // v10 fixed threshold (>=0.45) would fire 100%!
      flatBf[m * OPUSLIN_V11_BAR_FEATURE_DIM + 104] = 0.5; // tied median percentile rank = 0.50!
      flatBf[m * OPUSLIN_V11_BAR_FEATURE_DIM + 105] = 0.5;
    }
    let flatAnchorCount = 0;
    for (let m = 0; m < 20; m++) if (isBarCadenceAnchorV11(flatBf, m)) flatAnchorCount++;
    expect(flatAnchorCount).toBe(0);

    // Genuine top-15% anchor fires with exact Edge 2 asymmetry (query i -> anchor j, NOT j -> i)
    const synthBf = new Float32Array(12 * OPUSLIN_V11_BAR_FEATURE_DIM);
    synthBf[5 * OPUSLIN_V11_BAR_FEATURE_DIM + 96] = 0.5;
    synthBf[5 * OPUSLIN_V11_BAR_FEATURE_DIM + 104] = 0.92; // >= 0.85 piece-relative anchor!
    synthBf[9 * OPUSLIN_V11_BAR_FEATURE_DIM + 104] = 0.95; // high pct rank but zero signal (< 0.30) -> gated off!
    expect(isBarCadenceAnchorV11(synthBf, 5)).toBe(true);
    expect(isBarCadenceAnchorV11(synthBf, 9)).toBe(false);
    const synthBge = buildBarFormEdgesV11(
      new Int16Array(12).fill(-1),
      new Int16Array(12),
      12,
      synthBf,
    );
    expect(synthBge[2 * 144 + 3 * 12 + 5]).toBe(1); // i=3 -> anchor j=5 (dm=2 <= 4)
    expect(synthBge[2 * 144 + 5 * 12 + 3]).toBe(0); // anchor i=5 -> non-anchor j=3
    expect(synthBge[2 * 144 + 0 * 12 + 5]).toBe(0); // i=0 -> anchor j=5 (dm=5 > 4)

    // 8-Edge Musical Graph matches packGraphAttrV11 (WGSL note8) bit-for-bit!
    const L = Math.min(score.notes.length, 64);
    const winPid = new Int32Array(L);
    for (let i = 0; i < L; i++) winPid[i] = Math.max(0, ext.phraseId[i] - ext.phraseId[0]);
    const nge = buildMusicalGraphEdgesV11(ext.gid, ext.features, ext.noteBarIdx, winPid, 0, L);
    const noteAttr = packGraphAttrV11(ext.gid, ext.features, ext.noteBarIdx, winPid, 0, L);
    const ll = L * L;
    for (let i = 0; i < L; i++) {
      const qGid = noteAttr[i * 4 + 0];
      const qFlags = noteAttr[i * 4 + 1];
      const qMel = qFlags & 1;
      const qHup = qFlags & 2;
      const qSt = (qFlags >> 2) & 3;
      const qCnt = qFlags & 16;
      const qOrn = qFlags & 32;
      for (let j = 0; j < L; j++) {
        const kGid = noteAttr[j * 4 + 0];
        const kFlags = noteAttr[j * 4 + 1];
        const dg = Math.abs(qGid - kGid);
        const kSt = (kFlags >> 2) & 3;
        expect(nge[0 * ll + i * L + j]).toBe(dg === 0 ? 1 : 0);
        expect(nge[1 * ll + i * L + j]).toBe(qHup === (kFlags & 2) && dg <= 4 ? 1 : 0);
        expect(nge[2 * ll + i * L + j]).toBe(qMel !== 0 && (kFlags & 1) !== 0 && dg <= 32 ? 1 : 0);
        expect(nge[3 * ll + i * L + j]).toBe(noteAttr[i * 4 + 2] === noteAttr[j * 4 + 2] ? 1 : 0);
        expect(nge[4 * ll + i * L + j]).toBe(noteAttr[i * 4 + 3] === noteAttr[j * 4 + 3] ? 1 : 0);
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

  it('matches live Python features_v11.py & model_v11.py across 5 real eval40_v11 pieces (all 5 genres incl. Chopin Op.25/1) & rich XML score (< 1e-4 maxDiff)', () => {
    if (!existsSync(PY_EXE)) return;

    // 1. Live Python parity across 5 real unseen eval40_v11 pieces spanning ALL 5 genres:
    //    Baroque (336 Bach BWV 852), Classical (1161 Mozart K.545), Romantic (628 Chopin Op.25/1 Harp Study!),
    //    Impressionist (841 Debussy Clair de Lune), Pop/Lyrical (1820 pop909_252).
    if (existsSync(`${CACHE_V11_DIR}/dataset_meta.json`)) {
      const pyCacheScript = [
        'import json, sys, numpy as np, torch',
        `sys.path.insert(0, r"${TRAIN_DIR}")`,
        'from features_v11 import _percentile_rank_01, _compute_same_stream_rest_gaps, _spans_from_gid',
        'from model_v11 import build_bar_form_edges_v11, build_musical_graph_edges_v11, build_macro_critic_input_v11',
        `meta = json.load(open(r"${CACHE_V11_DIR}/dataset_meta.json", encoding="utf-8"))`,
        'n_sc, n_sb = meta["total_score_notes"], meta["total_score_bars"]',
        `sf_mm = np.memmap(r"${CACHE_V11_DIR}/score_features.bin", dtype=np.float16, mode="r", shape=(n_sc, 176))`,
        `bf_mm = np.memmap(r"${CACHE_V11_DIR}/bar_features.bin", dtype=np.float16, mode="r", shape=(n_sb, 112))`,
        `sq_mm = np.memmap(r"${CACHE_V11_DIR}/score_quarter.bin", dtype=np.float32, mode="r", shape=(n_sc,))`,
        `gid_mm = np.memmap(r"${CACHE_V11_DIR}/score_gid.bin", dtype=np.int32, mode="r", shape=(n_sc,))`,
        `bidx_mm = np.memmap(r"${CACHE_V11_DIR}/score_bar_idx.bin", dtype=np.int16, mode="r", shape=(n_sc,))`,
        `pid_mm = np.memmap(r"${CACHE_V11_DIR}/score_phrase_id.bin", dtype=np.int16, mode="r", shape=(n_sc,))`,
        `bfo_mm = np.memmap(r"${CACHE_V11_DIR}/bar_first_occ.bin", dtype=np.int16, mode="r", shape=(n_sb,))`,
        `bsec_mm = np.memmap(r"${CACHE_V11_DIR}/bar_section_id.bin", dtype=np.int16, mode="r", shape=(n_sb,))`,
        'pids = [336, 1161, 628, 841, 1820]',
        'cases = []',
        'for pid in pids:',
        '    pc = meta["pieces"][pid]',
        '    s0, n, b0, m = pc["score_offset"], pc["n_notes"], pc["bar_offset"], pc["n_bars"]',
        '    f_cached = np.array(sf_mm[s0:s0+n], dtype=np.float32)',
        '    bf_cached = np.array(bf_mm[b0:b0+m], dtype=np.float32)',
        '    q = np.array(sq_mm[s0:s0+n], dtype=np.float32)',
        '    gid = np.array(gid_mm[s0:s0+n], dtype=np.int32)',
        '    gid = gid - gid[0]',
        '    bidx = np.array(bidx_mm[s0:s0+n], dtype=np.int16)',
        '    pid_arr = np.array(pid_mm[s0:s0+n], dtype=np.int32)',
        '    bfo = np.array(bfo_mm[b0:b0+m], dtype=np.int64)',
        '    bsec = np.array(bsec_mm[b0:b0+m], dtype=np.int64)',
        '    f160 = f_cached[:, :160].copy()',
        '    bf104 = bf_cached[:, :104].copy()',
        '    xml_ped = f_cached[:, 160:164].copy()',
        '    xml_gacc = f_cached[:, 164].copy()',
        '    xml_gapp = f_cached[:, 165].copy()',
        '    xml_trem = f_cached[:, 166:168].copy()',
        '    has_met = bool(f_cached[:, 168].max() > 0.5)',
        '    is_pop = bool(f_cached[:, 172].max() > 0.5)',
        '    # Exact float32 v10->v11 computation matching features_v11.py:extract_score_features_v11',
        '    spans = _spans_from_gid(gid)',
        '    b_safe = np.clip(bidx.astype(np.int32), 0, m - 1)',
        '    q64 = q.astype(np.float64)',
        '    dur_q = np.maximum(0.02, np.expm1(np.clip(f160[:, 16] * 2.8, 0.0, 2.85))).astype(np.float64)',
        '    stream_id = np.argmax(f160[:, 128:132], axis=1).astype(np.int32)',
        '    f176 = np.zeros((n, 176), dtype=np.float32)',
        '    bf112 = np.zeros((m, 112), dtype=np.float32)',
        '    f176[:, :160] = f160; bf112[:, :104] = bf104',
        '    f176[:, 160:164] = np.clip(xml_ped, 0.0, 1.0)',
        '    f176[:, 164] = np.clip(xml_gacc, 0.0, 1.0)',
        '    f176[:, 165] = np.clip(xml_gapp, 0.0, 1.0)',
        '    f176[:, 166:168] = np.clip(xml_trem, 0.0, 1.0)',
        '    f176[:, 168] = 1.0 if has_met else 0.0',
        '    bar_cad_pct = _percentile_rank_01(np.maximum(bf104[:, 96], bf104[:, 103]))',
        '    bar_clm_pct = _percentile_rank_01(bf104[:, 67])',
        '    same_stream_gaps = _compute_same_stream_rest_gaps(q64, dur_q, spans, stream_id)',
        '    same_stream_norm = (np.log1p(np.minimum(16.0, np.maximum(0.0, same_stream_gaps))) / 2.8).astype(np.float32)',
        '    is_trill = f160[:, 92] > 0.5',
        '    next_dp_semi = np.abs(f160[:, 135] * 12.0)',
        '    is_step_out = (next_dp_semi >= 0.5) & (next_dp_semi <= 2.5)',
        '    nachschlag_cue = (is_trill & (dur_q >= 0.70) & (is_step_out | (f160[:, 147] >= 0.45))).astype(np.float32)',
        '    b_cnt = np.zeros(m, dtype=np.float32); b_ped = np.zeros(m, dtype=np.float32); b_pc = np.zeros(m, dtype=np.float32)',
        '    b_rm = np.zeros(m, dtype=np.float32); b_gt = np.zeros(m, dtype=np.float32); b_td = np.zeros(m, dtype=np.float32)',
        '    for i in range(n):',
        '        bm = int(b_safe[i]); b_cnt[bm] += 1.0; b_ped[bm] += float(f176[i, 160]); b_pc[bm] += float(f176[i, 161])',
        '        r_i = max(float(f176[i, 61]), float(same_stream_norm[i]))',
        '        if r_i > b_rm[bm]: b_rm[bm] = r_i',
        '        if f176[i, 164] > 0.5 or f176[i, 165] > 0.5 or f176[i, 166] > 0.5 or f160[i, 60] > 0.5: b_gt[bm] += 1.0',
        '        b_td[bm] += float(np.clip(f160[i, 50] + f160[i, 51], -1.0, 1.0))',
        '    safe_b = np.maximum(1.0, b_cnt); pop_f = 1.0 if is_pop else 0.0',
        '    bf112[:, 104] = bar_cad_pct; bf112[:, 105] = bar_clm_pct',
        '    bf112[:, 106] = np.clip(b_ped / safe_b, 0.0, 1.0); bf112[:, 107] = np.clip(b_pc / 4.0, 0.0, 1.0)',
        '    bf112[:, 108] = np.clip(b_rm, 0.0, 1.0); bf112[:, 109] = np.clip((b_gt / safe_b) * 4.0, 0.0, 1.0)',
        '    bf112[:, 110] = pop_f; bf112[:, 111] = np.clip(b_td / safe_b, -1.0, 1.0)',
        '    next_b = np.minimum(m - 1, b_safe + 1)',
        '    f176[:, 169] = bar_cad_pct[b_safe]; f176[:, 170] = bar_clm_pct[b_safe]',
        '    f176[:, 171] = bf104[next_b, 96]; f176[:, 172] = pop_f',
        '    f176[:, 173] = f_cached[:, 173]; f176[:, 174] = same_stream_norm; f176[:, 175] = nachschlag_cue',
        '    bge = build_bar_form_edges_v11(torch.from_numpy(bfo)[None], torch.from_numpy(bsec)[None], torch.from_numpy(bf112)[None])[0].numpy()',
        '    L = min(n, 256)',
        '    wp = np.clip(pid_arr[:L] - pid_arr[0], 0, 63).astype(np.int64)',
        '    nge = build_musical_graph_edges_v11(torch.from_numpy(gid[:L].astype(np.int64))[None], torch.from_numpy(f176[:L])[None], torch.from_numpy(bidx[:L].astype(np.int64))[None], torch.from_numpy(wp)[None])[0].numpy()',
        '    mp = np.sin(np.arange(m * 10, dtype=np.float32).reshape(m, 10) * 0.13) * 0.4',
        '    mcin = build_macro_critic_input_v11(torch.from_numpy(bf112)[None], torch.from_numpy(mp)[None], torch.from_numpy(bfo)[None])[0].numpy()',
        '    cases.append({',
        '        "pid": pid, "label": f"{pid}:{pc.get(\'composition\', \'\')}", "n": n, "m": m, "L": L,',
        '        "f160": f160.reshape(-1).tolist(), "bf104": bf104.reshape(-1).tolist(),',
        '        "q": q.tolist(), "gid": gid.tolist(), "bidx": bidx.tolist(), "wp": wp.tolist(),',
        '        "bfo": bfo.tolist(), "bsec": bsec.tolist(),',
        '        "xml_ped": xml_ped.reshape(-1).tolist(), "xml_gacc": xml_gacc.tolist(),',
        '        "xml_gapp": xml_gapp.tolist(), "xml_trem": xml_trem.reshape(-1).tolist(),',
        '        "has_met": has_met, "is_pop": is_pop,',
        '        "f176": f176.reshape(-1).tolist(), "bf112": bf112.reshape(-1).tolist(),',
        '        "f_cached": f_cached.reshape(-1).tolist(), "bf_cached": bf_cached.reshape(-1).tolist(),',
        '        "bge": bge.astype(np.uint8).reshape(-1).tolist(),',
        '        "nge_sums": [int(nge[e].sum()) for e in range(8)],',
        '        "mp": mp.reshape(-1).tolist(), "mcin": mcin.reshape(-1).tolist(),',
        '    })',
        'print(json.dumps(cases))',
      ].join('\n');

      const cases = JSON.parse(
        execFileSync(PY_EXE, ['-c', pyCacheScript], {
          encoding: 'utf-8',
          maxBuffer: 128 * 1024 * 1024,
        }),
      ) as Array<{
        pid: number;
        label: string;
        n: number;
        m: number;
        L: number;
        f160: number[];
        bf104: number[];
        q: number[];
        gid: number[];
        bidx: number[];
        wp: number[];
        bfo: number[];
        bsec: number[];
        xml_ped: number[];
        xml_gacc: number[];
        xml_gapp: number[];
        xml_trem: number[];
        has_met: boolean;
        is_pop: boolean;
        f176: number[];
        bf112: number[];
        f_cached: number[];
        bf_cached: number[];
        bge: number[];
        nge_sums: number[];
        mp: number[];
        mcin: number[];
      }>;

      expect(cases.length).toBe(5);
      for (const c of cases) {
        const f160 = Float32Array.from(c.f160);
        const bf104 = Float32Array.from(c.bf104);
        const q = Float64Array.from(c.q);
        const gid = Int32Array.from(c.gid);
        const bidx = Int16Array.from(c.bidx);
        const bfo = Int16Array.from(c.bfo);
        const bsec = Int16Array.from(c.bsec);
        const wp = Int32Array.from(c.wp);
        const spans: Array<[number, number]> = [];
        for (let i = 0; i < c.n; ) {
          let j = i + 1;
          while (j < c.n && gid[j] === gid[i]) j++;
          spans.push([i, j]);
          i = j;
        }

        const pedalActive = new Float32Array(c.n);
        const pedalChange = new Float32Array(c.n);
        const pedalHalf = new Float32Array(c.n);
        const hasWrittenPedal = new Float32Array(c.n);
        const ornTremolo = new Float32Array(c.n);
        const ornTremoloBars = new Float32Array(c.n);
        const hasExplicitMetronome = new Float32Array(c.n).fill(c.has_met ? 1.0 : 0.0);
        for (let i = 0; i < c.n; i++) {
          pedalActive[i] = c.xml_ped[i * 4 + 0];
          pedalChange[i] = c.xml_ped[i * 4 + 1];
          pedalHalf[i] = c.xml_ped[i * 4 + 2];
          hasWrittenPedal[i] = c.xml_ped[i * 4 + 3];
          ornTremolo[i] = c.xml_trem[i * 2 + 0];
          ornTremoloBars[i] = c.xml_trem[i * 2 + 1];
        }
        const up = upgradeScoreV10ToV11(f160, bf104, q, spans, bidx, c.m, {
          xmlExtras: {
            pedalActive,
            pedalChange,
            pedalHalf,
            hasWrittenPedal,
            graceAcciaccatura: Float32Array.from(c.xml_gacc),
            graceAppoggiatura: Float32Array.from(c.xml_gapp),
            ornTremolo,
            ornTremoloBars,
            hasExplicitMetronome,
          },
          isPop: c.is_pop,
        });

        // Assert < 1e-4 maxDiff across ALL 176 note dims vs float32 Python (skipping col 173 where cache used exact score pitch hand-split)
        let maxNf = 0;
        let worstNfCol = -1;
        for (let i = 0; i < c.n; i++) {
          for (let d = 0; d < OPUSLIN_V11_FEATURE_DIM; d++) {
            if (d === 173) continue; // verified below in full end-to-end ScoreNotes test!
            const diff = Math.abs(
              up.features[i * OPUSLIN_V11_FEATURE_DIM + d] -
                c.f176[i * OPUSLIN_V11_FEATURE_DIM + d],
            );
            if (diff > maxNf) {
              maxNf = diff;
              worstNfCol = d;
            }
          }
        }
        expect(maxNf, `${c.label} worst note col ${worstNfCol}`).toBeLessThan(1e-4);

        // Also compare ALL 112 bar dims against BOTH float32 Python (< 1e-4) AND raw f16 cache_v11!
        let maxBf = 0;
        let worstBfCol = -1;
        for (let m = 0; m < c.m; m++) {
          for (let d = 0; d < OPUSLIN_V11_BAR_FEATURE_DIM; d++) {
            const diff = Math.abs(
              up.barFeatures[m * OPUSLIN_V11_BAR_FEATURE_DIM + d] -
                c.bf112[m * OPUSLIN_V11_BAR_FEATURE_DIM + d],
            );
            if (diff > maxBf) {
              maxBf = diff;
              worstBfCol = d;
            }
          }
        }
        expect(maxBf, `${c.label} worst bar col ${worstBfCol}`).toBeLessThan(1e-4);

        // Exact element-by-element equality on 3-edge Bar Form Graph!
        const tsBge = buildBarFormEdgesV11(bfo, bsec, c.m, up.barFeatures);
        expect(Array.from(tsBge), `${c.label} bar3 graph`).toEqual(c.bge);

        // Verify Chopin Op.25/1 (pid=628) piece-relative Edge 2 anchor rate does NOT over-fire (>80% v10 bug cured!)
        if (c.pid === 628) {
          let anc = 0;
          for (let m = 0; m < c.m; m++) if (isBarCadenceAnchorV11(up.barFeatures, m)) anc++;
          expect(anc / c.m).toBeLessThanOrEqual(0.35);
          expect(anc).toBeGreaterThanOrEqual(2);
        }

        // Exact 8-edge Musical Graph edge counts!
        const tsNge = buildMusicalGraphEdgesV11(gid, up.features, bidx, wp, 0, c.L);
        const tsSums = Array.from({ length: 8 }, (_, e) => {
          let s = 0;
          for (let k = e * c.L * c.L; k < (e + 1) * c.L * c.L; k++) s += tsNge[k];
          return s;
        });
        expect(tsSums, `${c.label} note8 graph`).toEqual(c.nge_sums);

        // Exact 144-dim Browser MacroCriticV11 physics tensor parity (< 1e-4)!
        const tsMcIn = buildMacroCriticInputV11(up.barFeatures, Float32Array.from(c.mp), bfo, c.m);
        let maxMcDiff = 0;
        for (let i = 0; i < tsMcIn.length; i++) {
          maxMcDiff = Math.max(maxMcDiff, Math.abs(tsMcIn[i] - c.mcin[i]));
        }
        expect(maxMcDiff, `${c.label} MacroCritic 144-dim input`).toBeLessThan(1e-4);
      }
    }

    // 2. Full end-to-end live Python `features_v11.py:extract_score_features_v11` vs TS `extractOpuslinV11Features`
    //    on our XML-marked score (tests ALL 176 note cols incl. col 61 & col 173 same-hand rest + all 112 bar cols!)
    const xmlScore = makeRichXmlScoreV11('Frédéric Chopin', true);
    const v11 = extractOpuslinV11Features(xmlScore);
    const n = xmlScore.notes.length;
    const pyFullScript = [
      'import json, sys, numpy as np, torch',
      `sys.path.insert(0, r"${TRAIN_DIR}")`,
      'from features import ScoreNotes',
      'from features_v2 import empty_marks_v2',
      'from features_v11 import empty_xml_extras_v11, extract_score_features_v11',
      'from model_v11 import build_bar_form_edges_v11, build_musical_graph_edges_v11',
      'inp = json.loads(sys.stdin.read())',
      'n = inp["n"]',
      'sc = ScoreNotes(',
      '    pitch=np.array(inp["p"], dtype=np.int16),',
      '    quarter=np.array(inp["q"], dtype=np.float32),',
      '    length=np.array(inp["len"], dtype=np.float32),',
      '    bpm=np.array(inp["bpm"], dtype=np.float32),',
      '    numerator=np.array(inp["num"], dtype=np.int16),',
      '    denominator=np.array(inp["den"], dtype=np.int16),',
      '    bar_start=np.array(inp["barStart"], dtype=np.float32),',
      '    voice=np.array(inp["voice"], dtype=np.int16),',
      '    midi_vel=np.array(inp["vel"], dtype=np.float32),',
      '    sec=np.array(inp["s"], dtype=np.float32),',
      '    dur_sec=np.array(inp["d"], dtype=np.float32),',
      ')',
      'marks = empty_marks_v2(n)',
      'marks.has_marks[:] = 1.0',
      'marks.dynamic = np.array(inp["dyn"], dtype=np.float32)',
      'marks.tempo_ramp = np.array(inp["tramp"], dtype=np.float32)',
      'marks.slur_start = np.array(inp["ss"], dtype=np.float32)',
      'marks.slur_in = np.array(inp["si"], dtype=np.float32)',
      'marks.slur_end = np.array(inp["se"], dtype=np.float32)',
      'marks.trill_ornament = np.array(inp["trill"], dtype=np.float32)',
      'marks.grace = np.array(inp["grace"], dtype=np.float32)',
      'marks.following_rest = np.array(inp["frest"], dtype=np.float32)',
      'ex = empty_xml_extras_v11(n)',
      'ex.pedal_active = np.array(inp["pa"], dtype=np.float32)',
      'ex.pedal_change = np.array(inp["pc"], dtype=np.float32)',
      'ex.pedal_half = np.array(inp["ph"], dtype=np.float32)',
      'ex.has_written_pedal = np.array(inp["hwp"], dtype=np.float32)',
      'ex.grace_acciaccatura = np.array(inp["gacc"], dtype=np.float32)',
      'ex.grace_appoggiatura = np.array(inp["gapp"], dtype=np.float32)',
      'ex.orn_tremolo = np.array(inp["trem"], dtype=np.float32)',
      'ex.orn_tremolo_bars = np.array(inp["tb"], dtype=np.float32)',
      'ex.has_explicit_metronome = np.array(inp["hmet"], dtype=np.float32)',
      'ex.orn_kinds_v11 = np.array(inp["ok"], dtype=np.uint8)',
      'f176, bf112, bidx, gid, bfo, bsec, pid = extract_score_features_v11(sc, composer="Jay Chou", marks=marks, xml_extras=ex, is_pop=True)',
      'bge_from_ts = build_bar_form_edges_v11(torch.from_numpy(np.array(inp["tsBfo"], dtype=np.int64))[None], torch.from_numpy(np.array(inp["tsBsec"], dtype=np.int64))[None], torch.from_numpy(bf112)[None])[0].numpy()',
      'print(json.dumps({"f176": f176.reshape(-1).tolist(), "bf112": bf112.reshape(-1).tolist(), "bfo": bfo.tolist(), "bsec": bsec.tolist(), "bge": bge_from_ts.astype(np.uint8).reshape(-1).tolist()}))',
    ].join('\n');

    const pyFullIn = {
      n,
      p: xmlScore.notes.map((nt) => nt.p),
      s: xmlScore.notes.map((nt) => nt.s),
      d: xmlScore.notes.map((nt) => nt.d),
      voice: xmlScore.notes.map((nt) => nt.voice),
      q: xmlScore.notes.map((nt) => nt.quarter),
      len: xmlScore.notes.map((nt) => nt.length),
      bar: xmlScore.notes.map((nt) => nt.bar),
      barStart: xmlScore.notes.map((nt) => nt.barStart),
      num: xmlScore.notes.map((nt) => nt.numerator),
      den: xmlScore.notes.map((nt) => nt.denominator),
      bpm: xmlScore.notes.map((nt) => nt.bpm),
      vel: xmlScore.notes.map((nt) => nt.v),
      dyn: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 45]),
      tramp: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 50]),
      ss: xmlScore.notes.map((nt) => nt.slurBeam[0]),
      si: xmlScore.notes.map((nt) => nt.slurBeam[1]),
      se: xmlScore.notes.map((nt) => nt.slurBeam[2]),
      trill: xmlScore.notes.map((nt) => nt.notation[0]),
      grace: xmlScore.notes.map((nt) => (nt.notation[8] || nt.graceOrder ? 1 : 0)),
      frest: xmlScore.notes.map((nt) => nt.followingRest ?? 0),
      pa: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 160]),
      pc: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 161]),
      ph: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 162]),
      hwp: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 163]),
      gacc: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 164]),
      gapp: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 165]),
      trem: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 166]),
      tb: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 167]),
      hmet: Array.from({ length: n }, (_, i) => v11.features[i * 176 + 168]),
      ok: xmlScore.notes.map((nt) => nt.ornamentKind ?? 0),
      tsBfo: Array.from(v11.barFirstOcc),
      tsBsec: Array.from(v11.barSectionId),
    };

    const pyFullOut = JSON.parse(
      execFileSync(PY_EXE, ['-c', pyFullScript], {
        input: JSON.stringify(pyFullIn),
        encoding: 'utf-8',
        maxBuffer: 32 * 1024 * 1024,
      }),
    ) as { f176: number[]; bf112: number[]; bfo: number[]; bsec: number[]; bge: number[] };

    // Compare ALL 16 new v11 note dims (160..175, INCLUDING col 173 same-hand rest & col 174 same-stream rest & col 175 Nachschlag!)
    // plus revived col 61!
    for (const col of [
      61, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175,
    ]) {
      let maxDiff = 0;
      for (let i = 0; i < n; i++) {
        maxDiff = Math.max(
          maxDiff,
          Math.abs(v11.features[i * 176 + col] - pyFullOut.f176[i * 176 + col]),
        );
      }
      expect(maxDiff, `full ScoreNotes note col ${col}`).toBeLessThan(1e-4);
    }
    // Compare ALL 8 new v11 bar dims (104..111) + revived bf[73]!
    for (const col of [73, 104, 105, 106, 107, 108, 109, 110, 111]) {
      let maxDiff = 0;
      for (let m = 0; m < v11.nBars; m++) {
        maxDiff = Math.max(
          maxDiff,
          Math.abs(v11.barFeatures[m * 112 + col] - pyFullOut.bf112[m * 112 + col]),
        );
      }
      expect(maxDiff, `full ScoreNotes bar col ${col}`).toBeLessThan(1e-4);
    }
    expect(Array.from(v11.barSectionId)).toEqual(pyFullOut.bsec);
    const tsXmlBge = buildBarFormEdgesV11(
      v11.barFirstOcc,
      v11.barSectionId,
      v11.nBars,
      v11.barFeatures,
    );
    expect(Array.from(tsXmlBge)).toEqual(pyFullOut.bge);
  }, 30000);
});

describe('OpuslinRubato v11 LoopCD, Macro clamping, Prefix-Inpainting length & decoder semantics', () => {
  it('computes exact Zero-Byte LoopCD (mu_K + gamma * (mu_K - mu_1)) with physical channel clamping', () => {
    const mu1 = Float32Array.from([0.2, -0.1, 0.0, 0.0, 0.0, 0.1, 0.2, 0.05, 0.5, 0.0, 0.0, 0.1]);
    const muK = Float32Array.from([0.8, -0.5, 0.3, -0.2, 0.4, 0.9, 0.85, 0.7, 0.95, 0.5, 0.8, 0.9]);
    // gamma = 0 is identity
    expect(Array.from(applyLoopCdV11(muK, mu1, 0))).toEqual(Array.from(muK));

    const cd = applyLoopCdV11(muK, mu1, 0.25);
    expect(cd[0]).toBeCloseTo(0.8 + 0.25 * 0.6, 5);
    expect(cd[1]).toBeCloseTo(-0.5 + 0.25 * -0.4, 5);
    // Clamped channels respect physical bounds (ch5 <= 1.0, ch7 <= 0.85, ch8 <= 1.0, ch11 <= 1.0)
    const cdStrong = applyLoopCdV11(muK, mu1, 1.5);
    expect(cdStrong[5]).toBeCloseTo(1.0, 5);
    expect(cdStrong[7]).toBeCloseTo(0.85, 5);
    expect(cdStrong[8]).toBeCloseTo(1.0, 5);
    expect(cdStrong[11]).toBeCloseTo(1.0, 5);
  });

  it('enforces clampMacroPlanV11 physical bounds and computePrefixInpaintLenV11 (256 vs 128)', () => {
    const raw = Float32Array.from([9.0, -5.0, 3.0, -1.0, 4.0, 2.0, -9.0, 3.0, -4.0, 9.0]);
    const cl = clampMacroPlanV11(raw);
    const expected = [3.0, -1.45, 1.0, 0.0, 2.0, 1.0, -2.2, 1.0, -1.2, 2.5];
    for (let i = 0; i < expected.length; i++) expect(cl[i]).toBeCloseTo(expected[i], 5);

    const wins: Array<[number, number]> = [
      [0, 512],
      [256, 1280],
      [1024, 1400],
    ];
    expect(computePrefixInpaintLenV11(wins, 0)).toBe(0);
    expect(computePrefixInpaintLenV11(wins, 1)).toBe(256); // L=1024 >= 768 -> 256!
    expect(computePrefixInpaintLenV11(wins, 2)).toBe(128); // L=376 < 768 -> min(128, 256) = 128!
  });

  it('applies neural-gated slur hold (including fast dry slurs >= 0.125q), softened climax tanh (1.65/1.75), unfolded-trill guard, and clean pedal finalization', () => {
    const score = makeSmallScoreV11('Wolfgang Amadeus Mozart', 4);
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

    const ext = extractOpuslinV11Features(score);
    const pred12 = new Float32Array(notes.length * OPUSLIN_V11_TARGET_DIM);
    for (let i = 0; i < notes.length; i++) {
      pred12[i * 12 + 4] = -1.0;
      pred12[i * 12 + 5] = i === 1 ? 0.65 : 0.05;
    }

    const { performance, writtenDurArr } = decodeOpuslinV11Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0.0,
      ext.barFeatures,
      ext.nBars,
      0,
    );
    expect(performance.notes[0].d / writtenDurArr[0]).toBeGreaterThanOrEqual(0.91); // dry long slur >= 0.92
    expect(performance.notes[1].d / writtenDurArr[1]).toBeLessThan(0.65); // pedaled slur NOT forced
    expect(performance.notes[2].d / writtenDurArr[2]).toBeGreaterThanOrEqual(0.89); // dry fast slur >= 0.90
    expect(performance.notes[3].d / writtenDurArr[3]).toBeLessThan(0.65); // mordent NOT forced
    expect(performance.notes[4].d / writtenDurArr[4]).toBeGreaterThanOrEqual(0.89); // unfolded trill >= 0.90
    expect(performance.notes[5].d / writtenDurArr[5]).toBeLessThan(0.65); // slur-end NOT smeared
    expect(performance.notes[6].d / writtenDurArr[6]).toBeLessThan(0.65); // staccato NOT smeared
    expect(performance.notes[7].d / writtenDurArr[7]).toBeLessThan(0.65); // unslurred NOT forced

    const raw = Object.assign(performance, { _pred12: pred12, _writtenDurArr: writtenDurArr });
    finalizeOpuslinV11Pedals(score, raw, applyWrittenPedals);
    expect(raw.notes[0].d / writtenDurArr[0]).toBeGreaterThanOrEqual(0.91);
    expect(raw.notes[1].d / writtenDurArr[1]).toBeLessThan(0.65);
    expect(raw.notes[2].d / writtenDurArr[2]).toBeGreaterThanOrEqual(0.89);
    expect(raw.notes[5].d / writtenDurArr[5]).toBeLessThan(0.65);
    expect(raw.notes[6].d / writtenDurArr[6]).toBeLessThan(0.65);
    expect(raw.notes[7].d / writtenDurArr[7]).toBeLessThan(0.65);
    expect(
      raw.notes.every((nt) => Number.isFinite(nt.s) && Number.isFinite(nt.d) && nt.d > 0),
    ).toBe(true);
    expect(computePriorCfgV11(OPUSLIN_V11_DEFAULT_CFG_SCALE)).toBeCloseTo(1.2925, 6);
    expect(Array.from(getStyleLatentV11(0))).toEqual(new Array(OPUSLIN_V11_STYLE_DIM).fill(0));
  });

  it('protects fast descending slurred sextuplets (Winter Wind wd=0.072s) when written pedal lifts without smearing staccato, slur-end, or pedaled notes', () => {
    const bpm = 138;
    const spq = 60 / bpm;
    const lenQ = 1 / 6;
    const wdNom = lenQ * spq; // ~0.07246s
    const notes: InputNote[] = [];
    for (let k = 0; k < 25; k++) {
      const q = k * lenQ;
      const bar = Math.floor(q / 4);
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
    const score: ModelScore = {
      notes,
      pedals: [
        { time: 0, value: 127, number: 64 },
        { time: 2 * spq, value: 0, number: 64 },
      ],
      composer: 'Frédéric Chopin',
      hasMetronome: true,
    };

    const ext = extractOpuslinV11Features(score);
    const pred12 = new Float32Array(notes.length * OPUSLIN_V11_TARGET_DIM);
    for (let i = 0; i < notes.length; i++) {
      pred12[i * 12 + 4] = -1.0; // short raw finger hold = 0.50 * wd
      pred12[i * 12 + 5] = i === 18 ? 0.25 : 0.7;
    }

    const { performance, writtenDurArr } = decodeOpuslinV11Performance(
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
    expect(preFinalizeDurs[0] / writtenDurArr[0]).toBeCloseTo(0.5, 2);
    expect(preFinalizeDurs[12] / writtenDurArr[12]).toBeCloseTo(0.5, 2);

    const raw = Object.assign(performance, { _pred12: pred12, _writtenDurArr: writtenDurArr });
    finalizeOpuslinV11Pedals(score, raw, applyWrittenPedals);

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

    // Direct guardUnpedaledLegatoV11 boundary checks:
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
    const microPred12 = new Float32Array(4 * OPUSLIN_V11_TARGET_DIM);
    microPred12[0 * 12 + 5] = 0.7;
    microPred12[1 * 12 + 5] = 0.7;
    microPred12[2 * 12 + 5] = 0.7;
    microPred12[3 * 12 + 5] = 0.1;
    guardUnpedaledLegatoV11(
      microScore,
      microPerf,
      microPred12,
      Float64Array.from([0.02, 0.072, 0.072, 0.072]),
    );
    expect(microPerf.notes[0].d).toBeCloseTo(0.01, 6);
    expect(microPerf.notes[1].d / 0.072).toBeCloseTo(0.9, 4);
    expect(microPerf.notes[2].d / 0.072).toBeCloseTo(0.88, 4);
    expect(microPerf.notes[3].d).toBeCloseTo(0.036, 6);
  });

  it('decodes smooth continuous ch5->CC64 without piecewise jump or nextDepth smearing, disables Classical/Baroque flutter, and calibrates ch8 catch delay', () => {
    // 1. Romantic continuous half-pedaling (`0.18..1.0 -> CC 24..127`) without piecewise jump (`0.25 -> ~33`, NOT `83`!)
    const romScore = makeSmallScoreV11('Frédéric Chopin', 4);
    const romExt = extractOpuslinV11Features(romScore);
    const romPred = new Float32Array(romScore.notes.length * OPUSLIN_V11_TARGET_DIM);
    const depths = [0.25, 0.4, 0.7, 0.3, 0.9, 0.85, 0.55, 0.95];
    for (let i = 0; i < romScore.notes.length; i++) {
      romPred[i * 12 + 5] = depths[i];
      romPred[i * 12 + 6] = i === 3 ? 0.8 : 0.1; // lift on i=3 (t=3.5s < 3.8s heldTooLong; depth=0.30, next=0.90 -> must NOT smear backward!)
      romPred[i * 12 + 7] = 0.05;
      romPred[i * 12 + 8] = 0.65; // catch delay = 0.65 * 0.100s = 65ms
    }
    const { performance: romPerf } = decodeOpuslinV11Performance(
      romScore,
      romPred,
      romExt.spans,
      romExt.features,
    );
    const romCc64 = romPerf.pedals.filter((p) => p.number === 64);
    expect(romCc64.length).toBeGreaterThanOrEqual(6);
    // ch5 = 0.25 -> round(24 + (0.07/0.82)*103) = 33 (well below old piecewise jump of 83!)
    expect(romCc64[0].value).toBeGreaterThanOrEqual(30);
    expect(romCc64[0].value).toBeLessThanOrEqual(36);
    // ch5 = 0.40 -> ~52 (smooth continuous progression!)
    expect(romCc64[1].value).toBeGreaterThan(romCc64[0].value + 12);
    expect(romCc64[1].value).toBeLessThan(65);
    // At i=3 lift (depth=0.30, next=0.90): re-catch stays at depth=0.30 (~39), proving zero backward nextDepth smearing!
    const liftZeroIdx = romCc64.findIndex(
      (p, idx) =>
        idx > 0 && p.value === 0 && idx + 1 < romCc64.length && romCc64[idx + 1].value > 0,
    );
    expect(liftZeroIdx).toBeGreaterThan(0);
    expect(romCc64[liftZeroIdx + 1].value).toBeLessThan(50);
    const catchMs = (romCc64[liftZeroIdx + 1].time - romCc64[liftZeroIdx].time + 0.005) * 1000;
    expect(catchMs).toBeGreaterThanOrEqual(55);
    expect(catchMs).toBeLessThanOrEqual(75); // calibrated ~65ms vs old ~91ms!

    // 2. Classical/Baroque disables dirty half-lift flutter even when trough is high (0.30), while Romantic allows clean flutter (>= 0.18)!
    const mozScore = makeSmallScoreV11('Wolfgang Amadeus Mozart', 4);
    const mozExt = extractOpuslinV11Features(mozScore);
    const flutPred = new Float32Array(mozScore.notes.length * OPUSLIN_V11_TARGET_DIM);
    for (let i = 0; i < mozScore.notes.length; i++) {
      flutPred[i * 12 + 5] = 0.85;
      flutPred[i * 12 + 6] = i === 3 ? 0.85 : 0.05;
      flutPred[i * 12 + 7] = 0.3; // high trough!
      flutPred[i * 12 + 8] = 0.6;
    }
    // Zero harmonic clash features so only era + trough gate decides flutter
    for (let i = 0; i < mozScore.notes.length; i++) {
      mozExt.features[i * 176 + 77] = 0;
      mozExt.features[i * 176 + 123] = 0;
    }
    const { performance: mozPerf } = decodeOpuslinV11Performance(
      mozScore,
      flutPred,
      mozExt.spans,
      mozExt.features,
    );
    const mozCc64 = mozPerf.pedals.filter((p) => p.number === 64);
    // Mozart lift MUST clear crisply to CC=0 (zero dirty half-lift troughs!)
    const mozLift = mozCc64.find(
      (p, idx) =>
        idx > 0 &&
        p.value < mozCc64[idx - 1].value - 20 &&
        idx + 1 < mozCc64.length &&
        mozCc64[idx + 1].value > p.value + 20,
    );
    expect(mozLift).toBeDefined();
    expect(mozLift!.value).toBe(0);

    // Same trough (0.30) + low clash on Romantic Chopin -> flutter trough allowed (> 0)
    const chopScore = makeSmallScoreV11('Frédéric Chopin', 4);
    const chopExt = extractOpuslinV11Features(chopScore);
    for (let i = 0; i < chopScore.notes.length; i++) {
      chopExt.features[i * 176 + 77] = 0;
      chopExt.features[i * 176 + 123] = 0;
    }
    const { performance: chopPerf } = decodeOpuslinV11Performance(
      chopScore,
      flutPred,
      chopExt.spans,
      chopExt.features,
    );
    const chopCc64 = chopPerf.pedals.filter((p) => p.number === 64);
    const chopLift = chopCc64.find(
      (p, idx) =>
        idx > 0 &&
        p.value < chopCc64[idx - 1].value - 20 &&
        idx + 1 < chopCc64.length &&
        chopCc64[idx + 1].value > p.value + 20,
    );
    expect(chopLift).toBeDefined();
    expect(chopLift!.value).toBeGreaterThan(20);

    // 3. ornamentContext populated for tremolos (ornamentKind === 6) AND grace notes (graceOrder / notation[8])
    const ornScore = makeSmallScoreV11('Franz Liszt', 4);
    ornScore.notes[1].ornamentKind = 6;
    ornScore.notes[2].graceOrder = -1;
    ornScore.notes[3].notation[8] = 1;
    const ornExt = extractOpuslinV11Features(ornScore);
    const { performance: ornPerf } = decodeOpuslinV11Performance(
      ornScore,
      flutPred,
      ornExt.spans,
      ornExt.features,
    );
    expect(ornPerf.ornamentContext?.[1]).toHaveLength(16);
    expect(ornPerf.ornamentContext?.[2]).toHaveLength(16);
    expect(ornPerf.ornamentContext?.[3]).toHaveLength(16);
  });
});

interface MockRunStatsV11 {
  macroCalls: Array<{
    barFeatDim: number;
    barEdgeCount: number;
    nBars: number;
    x0First: number;
    cfgScale: number;
  }>;
  macroCriticCalls: Array<{
    inDim: number;
    barEdgeCount: number;
    nBars: number;
    planFirst: number;
  }>;
  encoderCalls: Array<{ featDim: number; noteEdgeCount: number; L: number }>;
  flowCalls: Array<{
    t: number;
    dtSpan: number;
    hasPrev: number;
    hPrevFirst: number;
    cfgScale: number;
    inpaintCount: number;
    prefixRFirst: number;
    encoderInputsDisposedBeforeFlow: boolean;
  }>;
}

function createMockV11Run(
  opts: {
    failOnFlowCall?: number;
    errorMessage?: string;
    winningMacroCand?: number;
    windowTempoOffset?: (encIdx: number) => number;
  } = {},
): { run: Run; stats: MockRunStatsV11 } {
  const stats: MockRunStatsV11 = {
    macroCalls: [],
    macroCriticCalls: [],
    encoderCalls: [],
    flowCalls: [],
  };
  let lastEncoderInputTensors: TrackedTensor[] = [];

  const run: Run = async (name, feeds) => {
    if (name === 'macro') {
      const nBars = feeds.bar_features.dims[1];
      const barFeatDim = feeds.bar_features.dims[2];
      const barEdgeCount = feeds.bar_graph_edges.dims[1];
      const x0First = (feeds.x0_macro.data as Float32Array)[0] ?? 0;
      const cfgScale = (feeds.cfg_scale.data as Float32Array)[0] ?? 1.0;
      const callIdx = stats.macroCalls.length;
      stats.macroCalls.push({ barFeatDim, barEdgeCount, nBars, x0First, cfgScale });

      const z0 = (feeds.z_style.data as Float32Array)[0] ?? 0;
      const barCtx = new Float32Array(nBars * OPUSLIN_V11_MACRO_DIM).fill(
        0.1 + 0.05 * z0 + callIdx * 0.01,
      );
      const macroPlan = new Float32Array(nBars * OPUSLIN_V11_BAR_TARGET_DIM).fill(
        0.02 + 0.01 * z0 + callIdx * 0.03,
      );
      return {
        bar_ctx: tensorTracker.createFloat(barCtx, [1, nBars, OPUSLIN_V11_MACRO_DIM]),
        macro_plan: tensorTracker.createFloat(macroPlan, [1, nBars, OPUSLIN_V11_BAR_TARGET_DIM]),
        global_tempo_bias: tensorTracker.createFloat([0.08 * z0], [1]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    if (name === 'macro_critic') {
      const nBars = feeds.macro_critic_in.dims[1];
      const inDim = feeds.macro_critic_in.dims[2];
      const barEdgeCount = feeds.bar_graph_edges.dims[1];
      const planFirst =
        (feeds.macro_critic_in.data as Float32Array)[OPUSLIN_V11_BAR_FEATURE_DIM] ?? 0;
      const idx = stats.macroCriticCalls.length;
      stats.macroCriticCalls.push({ inDim, barEdgeCount, nBars, planFirst });
      const winK = opts.winningMacroCand ?? 3;
      const score = idx === winK ? 9.5 : 1.0 - idx * 0.05;
      return {
        score: tensorTracker.createFloat([score], [1]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    if (name === 'encoder') {
      const L = feeds.features.dims[1];
      const featDim = feeds.features.dims[2];
      const noteEdgeCount = feeds.graph_edges.dims[1];
      const encIdx = stats.encoderCalls.length;
      stats.encoderCalls.push({ featDim, noteEdgeCount, L });
      lastEncoderInputTensors = [
        feeds.features as unknown as TrackedTensor,
        feeds.phrase_pool_w as unknown as TrackedTensor,
        feeds.win_phrase_idx as unknown as TrackedTensor,
      ];
      const z = feeds.z_style.data as Float32Array;
      const isZeroZ = z.every((v) => v === 0);
      const nm0 = (feeds.note_macro.data as Float32Array)[0] ?? 0;
      const flowCtx = new Float32Array(L * OPUSLIN_V11_ENC_DIM);
      const mu = new Float32Array(L * OPUSLIN_V11_TARGET_DIM);
      const ltOff = opts.windowTempoOffset?.(encIdx) ?? 0;
      for (let i = 0; i < flowCtx.length; i++) flowCtx[i] = (isZeroZ ? 0.1 : 0.35) + nm0 * 0.1;
      for (let i = 0; i < mu.length; i++) {
        const ch = i % OPUSLIN_V11_TARGET_DIM;
        mu[i] = ch === 1 && ltOff !== 0 ? ltOff : (isZeroZ ? 0.08 : 0.28) + ch * 0.01 + nm0 * 0.05;
      }
      return {
        flow_ctx: tensorTracker.createFloat(flowCtx, [1, L, OPUSLIN_V11_ENC_DIM]),
        mu: tensorTracker.createFloat(mu, [1, L, OPUSLIN_V11_TARGET_DIM]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    if (name === 'flow') {
      const flowCallIdx = stats.flowCalls.length + 1;
      const L = feeds.x_t.dims[1];
      const tVal = (feeds.t.data as Float32Array)[0];
      const dtSpan = (feeds.dt_span.data as Float32Array)[0];
      const hasPrev = (feeds.has_prev.data as Float32Array)[0];
      const hPrevFirst = (feeds.h_prev.data as Float32Array)[0];
      const cfgScale = (feeds.cfg_scale.data as Float32Array)[0];
      const imArr = feeds.inpaint_mask.data as Float32Array;
      let inpaintCount = 0;
      for (let i = 0; i < imArr.length; i++) if (imArr[i] > 0.5) inpaintCount++;
      const prefixRFirst = (feeds.prefix_r.data as Float32Array)[0] ?? 0;
      const encoderInputsDisposedBeforeFlow = lastEncoderInputTensors.every((t) => t.disposed);
      stats.flowCalls.push({
        t: tVal,
        dtSpan,
        hasPrev,
        hPrevFirst,
        cfgScale,
        inpaintCount,
        prefixRFirst,
        encoderInputsDisposedBeforeFlow,
      });

      if (opts.failOnFlowCall === flowCallIdx) {
        throw new Error(opts.errorMessage ?? `v11 flow failed on call ${flowCallIdx}`);
      }

      const fctx0 = (feeds.flow_ctx.data as Float32Array)[0];
      const v = new Float32Array(L * OPUSLIN_V11_TARGET_DIM);
      for (let i = 0; i < v.length; i++)
        v[i] = 0.04 + 0.02 * fctx0 + 0.01 * hasPrev + 0.005 * hPrevFirst + 0.02 * dtSpan;
      const hNext = new Float32Array(L * OPUSLIN_V11_ENC_DIM).fill(flowCallIdx * 0.25);
      return {
        v: tensorTracker.createFloat(v, [1, L, OPUSLIN_V11_TARGET_DIM]),
        h_next: tensorTracker.createFloat(hNext, [1, L, OPUSLIN_V11_ENC_DIM]),
      } as unknown as Awaited<ReturnType<Run>>;
    }

    throw new Error(`Unexpected graph: ${name}`);
  };

  return { run, stats };
}

describe('OpuslinRubato v11 ONNX/WASM Macro-Flow Bo16, Prefix-Inpainting & 0ms streaming lock', () => {
  beforeEach(() => {
    tensorTracker.reset();
  });

  it('passes exact v11 ONNX shapes (112 bar, 3 bar edges, 176 note, 8 note edges, dt_span, prefix_r, inpaint_mask), selects Bo16 macro winner, and leaks zero tensors', async () => {
    const score = makeSmallScoreV11('V11 Macro Bo16 Test', 4);
    const ext = extractOpuslinV11Features(score);
    const zStyle = new Float32Array(OPUSLIN_V11_STYLE_DIM);
    zStyle[0] = 0.8;

    const mock = createMockV11Run({ winningMacroCand: 5 });
    const res = await opuslinPerformerV11(
      score,
      mock.run,
      () => 0.3,
      () => {},
      {
        zStyle,
        steps: 2,
        macroBestOf: 16,
      },
    );

    // 16 styled macro candidates + 1 uncond CFG macro pass = 17 macro calls, 16 MacroCritic calls!
    expect(mock.stats.macroCalls.length).toBe(17);
    expect(mock.stats.macroCalls[0].barFeatDim).toBe(OPUSLIN_V11_BAR_FEATURE_DIM);
    expect(mock.stats.macroCalls[0].barEdgeCount).toBe(OPUSLIN_V11_NUM_BAR_EDGES);
    expect(mock.stats.macroCriticCalls.length).toBe(16);
    expect(mock.stats.macroCriticCalls[0].inDim).toBe(OPUSLIN_V11_MACRO_CRITIC_IN_DIM);
    expect(mock.stats.encoderCalls[0].featDim).toBe(OPUSLIN_V11_FEATURE_DIM);
    expect(mock.stats.encoderCalls[0].noteEdgeCount).toBe(OPUSLIN_V11_NUM_EDGES);
    expect(
      mock.stats.flowCalls.every((c) => c.dtSpan > 0 && c.encoderInputsDisposedBeforeFlow),
    ).toBe(true);
    expect(mock.stats.flowCalls.every((c) => c.inpaintCount === 0)).toBe(true);
    expect(res._pred12!.length).toBe(score.notes.length * OPUSLIN_V11_TARGET_DIM);
    expect(tensorTracker.live.size).toBe(0);

    // Single-window helper with Prefix-Inpainting restores exact observed prefix!
    const L = score.notes.length;
    const obsPref = new Float32Array(4 * OPUSLIN_V11_TARGET_DIM);
    for (let i = 0; i < obsPref.length; i++) obsPref[i] = 0.123 + (i % 12) * 0.01;
    const singleMock = createMockV11Run();
    const singlePred = await runOpuslinV11SingleWindow(
      {
        score,
        start: 0,
        end: L,
        zStyleArr: new Float32Array(OPUSLIN_V11_STYLE_DIM),
        effCfg: 1.0,
        steps: 2,
        activeBarCtx: new Float32Array(ext.nBars * OPUSLIN_V11_MACRO_DIM).fill(0.1),
        activeMacroPlan: new Float32Array(ext.nBars * OPUSLIN_V11_BAR_TARGET_DIM).fill(0.02),
        uncondBarCtx: null,
        uncondMacroPlan: null,
        x0Slice: new Float32Array(L * OPUSLIN_V11_TARGET_DIM).fill(0.05),
        prefixPred12: obsPref,
        prefixLen: 4,
        features: ext.features,
        noteBarIdx: ext.noteBarIdx,
        barFirstOcc: ext.barFirstOcc,
        phraseId: ext.phraseId,
        gid: ext.gid,
        nBars: ext.nBars,
      },
      singleMock.run,
    );
    expect(singleMock.stats.flowCalls.every((c) => c.inpaintCount === 4)).toBe(true);
    for (let i = 0; i < 4 * OPUSLIN_V11_TARGET_DIM; i++) {
      expect(singlePred[i]).toBeCloseTo(obsPref[i], 6);
    }
    expect(tensorTracker.live.size).toBe(0);

    // Error cleanup disposes every tensor
    const errScore = makeSmallScoreV11('V11 Error Cleanup', 4);
    const errMock = createMockV11Run({ failOnFlowCall: 2, errorMessage: 'v11 flow boom' });
    await expect(
      opuslinPerformerV11(
        errScore,
        errMock.run,
        () => 0.1,
        () => {},
        { zStyle, steps: 2 },
      ),
    ).rejects.toThrow('v11 flow boom');
    expect(tensorTracker.live.size).toBe(0);
  });

  it('zero-centers globalTempoBias (styled - uncond) so unconditional macro leakage never rushes Balanced or compounds styled tempos', async () => {
    const score = makeSmallScoreV11('V11 Zero-Center Tempo Bias', 6);
    const zFast = new Float32Array(OPUSLIN_V11_STYLE_DIM);
    zFast[0] = 1.0;

    const leakRun: Run = async (name, feeds) => {
      if (name === 'macro') {
        const nBars = feeds.bar_features.dims[1];
        const z = feeds.z_style.data as Float32Array;
        const isZeroZ = z.every((v) => v === 0);
        return {
          bar_ctx: tensorTracker.createFloat(new Float32Array(nBars * OPUSLIN_V11_MACRO_DIM), [
            1,
            nBars,
            OPUSLIN_V11_MACRO_DIM,
          ]),
          macro_plan: tensorTracker.createFloat(
            new Float32Array(nBars * OPUSLIN_V11_BAR_TARGET_DIM),
            [1, nBars, OPUSLIN_V11_BAR_TARGET_DIM],
          ),
          global_tempo_bias: tensorTracker.createFloat([isZeroZ ? 0.07 : 0.15], [1]),
        } as unknown as Awaited<ReturnType<Run>>;
      }
      if (name === 'macro_critic') {
        return { score: tensorTracker.createFloat([1.0], [1]) } as unknown as Awaited<
          ReturnType<Run>
        >;
      }
      if (name === 'encoder') {
        const L = feeds.features.dims[1];
        return {
          flow_ctx: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V11_ENC_DIM), [
            1,
            L,
            OPUSLIN_V11_ENC_DIM,
          ]),
          mu: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V11_TARGET_DIM), [
            1,
            L,
            OPUSLIN_V11_TARGET_DIM,
          ]),
        } as unknown as Awaited<ReturnType<Run>>;
      }
      const L = feeds.x_t.dims[1];
      return {
        v: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V11_TARGET_DIM), [
          1,
          L,
          OPUSLIN_V11_TARGET_DIM,
        ]),
        h_next: tensorTracker.createFloat(new Float32Array(L * OPUSLIN_V11_ENC_DIM), [
          1,
          L,
          OPUSLIN_V11_ENC_DIM,
        ]),
      } as unknown as Awaited<ReturnType<Run>>;
    };

    const perfZero = await opuslinPerformerV11(
      score,
      leakRun,
      () => 0,
      () => {},
      {
        steps: 2,
        temperature: 0,
        macroBestOf: 2,
      },
    );
    const perfStyled = await opuslinPerformerV11(
      score,
      leakRun,
      () => 0,
      () => {},
      {
        zStyle: zFast,
        cfgScale: 1.0,
        steps: 2,
        temperature: 0,
        macroBestOf: 2,
      },
    );

    const n = score.notes.length;
    const rawSpan = score.notes[n - 1].s - score.notes[0].s;
    const balSpan = perfZero.notes[n - 1].s - perfZero.notes[0].s;
    const stySpan = perfStyled.notes[n - 1].s - perfStyled.notes[0].s;
    expect(balSpan / rawSpan).toBeCloseTo(1.0, 3);
    expect(stySpan / balSpan).toBeCloseTo(Math.pow(2, -0.08), 2);
    expect(tensorTracker.live.size).toBe(0);
  });

  it('chains 256-note Causal Prefix-Inpainting across multi-window pieces AND enforces 0.0 ms zero-seam streaming lock (ONNX & mock-WebGPU)', async () => {
    const longScore = makeSmallScoreV11('V11 Prefix Inpaint + Streaming', 700); // 1400 notes -> [0,512], [256,1280], [1024,1400]
    expect(longScore.notes.length).toBe(1400);

    const mock = createMockV11Run({
      windowTempoOffset: (idx) => (idx === 0 ? -0.22 : idx === 1 ? +0.18 : -0.1),
    });
    const partials: Array<{ readyNotes: number; times: number[] }> = [];
    const finalPerf = await opuslinPerformerV11(
      longScore,
      mock.run,
      () => 0,
      () => {},
      {
        steps: 2,
        onPartial: (partial, _doneW, _totW, readyNotes) => {
          partials.push({ readyNotes, times: partial.notes.map((nt) => nt.s) });
        },
      },
    );

    // W0: inpaint=0; W1 (L=1024): inpaint=256; W2 (L=376): inpaint=128 (streaming mode defaults to Prefix-Inpainting)!
    expect(mock.stats.flowCalls.map((c) => c.inpaintCount)).toEqual([0, 0, 256, 256, 128, 128]);
    expect(partials.length).toBeGreaterThanOrEqual(2);
    expect(partials[0].readyNotes).toBe(256);
    expect(partials[1].readyNotes).toBe(1024);

    // Offline full-piece mode (no onPartial) defaults to bidirectional cosine overlap-add (inpaintCount === 0)!
    const offlineMock = createMockV11Run();
    await opuslinPerformerV11(
      longScore,
      offlineMock.run,
      () => 0,
      () => {},
      { steps: 2 },
    );
    expect(offlineMock.stats.flowCalls.every((c) => c.inpaintCount === 0)).toBe(true);
    expect(tensorTracker.live.size).toBe(0);

    let maxDriftW0 = 0;
    for (let i = 0; i < 256; i++) {
      maxDriftW0 = Math.max(
        maxDriftW0,
        Math.abs(partials[1].times[i] - partials[0].times[i]),
        Math.abs(finalPerf.notes[i].s - partials[0].times[i]),
      );
    }
    expect(maxDriftW0).toBeLessThan(1e-9);

    let maxDriftW1 = 0;
    for (let i = 0; i < 1024; i++) {
      maxDriftW1 = Math.max(maxDriftW1, Math.abs(finalPerf.notes[i].s - partials[1].times[i]));
    }
    expect(maxDriftW1).toBeLessThan(1e-9);
    expect(tensorTracker.live.size).toBe(0);

    // WebGPU streaming path: locks at 256 & 1024 with 0.0 ms drift!
    let readCall = 0;
    const mockWg = installMockWebGpuV11({
      tightGpu: false,
      fillReadback: (arr) => {
        readCall++;
        for (let i = 0; i < arr.length; i++) {
          arr[i] = ((i % 13) - 6) * 0.01 + (readCall % 3) * 0.02;
        }
      },
    });
    try {
      const blob = buildSyntheticOrv11Blob({ hasMacroCritic: true, hasCritic: true });
      const wgEng = await RubatoWebGpuEngineV11.create(blob);
      const wgPartials: Array<{ readyNotes: number; times: number[] }> = [];
      const wgFinal = await wgEng.predict(
        longScore,
        () => 0.1,
        () => {},
        {
          bestOf: 4,
          macroBestOf: 16,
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

function buildSyntheticOrv11Blob(opts?: {
  hasMacroCritic?: boolean;
  hasCritic?: boolean;
  badMagic?: boolean;
  loopCdGamma?: number;
}): Uint8Array {
  const hasMacroCritic = opts?.hasMacroCritic ?? true;
  const hasCritic = opts?.hasCritic ?? true;
  const D_MACRO = OPUSLIN_V11_MACRO_DIM; // 256
  const D_MFLOW = OPUSLIN_V11_MACRO_FLOW_DIM; // 256
  const D_MCRIT = OPUSLIN_V11_MACRO_CRITIC_DIM; // 128
  const D_PHRASE = OPUSLIN_V11_PHRASE_DIM; // 192
  const D_MODEL = OPUSLIN_V11_ENC_DIM; // 384
  const D_CRITIC = OPUSLIN_V11_CRITIC_DIM; // 192
  const STYLE_DIM = OPUSLIN_V11_STYLE_DIM; // 32

  const config = {
    version: 11,
    magic_label: 'ORV11',
    feature_dim: OPUSLIN_V11_FEATURE_DIM, // 176
    bar_feature_dim: OPUSLIN_V11_BAR_FEATURE_DIM, // 112
    target_dim: 12,
    bar_target_dim: 10,
    phrase_target_dim: 6,
    style_dim: STYLE_DIM,
    num_graph_edges: OPUSLIN_V11_NUM_EDGES, // 8
    num_bar_graph_edges: OPUSLIN_V11_NUM_BAR_EDGES, // 3
    global_tempo_bias_max: OPUSLIN_V11_GLOBAL_TEMPO_BIAS_MAX,
    d_macro: D_MACRO,
    macro_cond_dim: OPUSLIN_V11_MACRO_COND_DIM, // 304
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
    macro_flow_dim: D_MFLOW,
    macro_flow_layers: 2,
    macro_flow_heads: 8,
    macro_flow_kernels: [5, 9],
    macro_residual_scale: [2.0, 3.0, 2.2, 2.0, 2.0, 2.5, 2.0, 2.2, 3.0, 2.0],
    macro_flow_ts2: [0.0, 0.5, 1.0],
    has_macro_critic: hasMacroCritic,
    macro_critic_in_dim: hasMacroCritic ? OPUSLIN_V11_MACRO_CRITIC_IN_DIM : 0, // 144
    macro_critic_d: hasMacroCritic ? D_MCRIT : 0,
    macro_critic_heads: hasMacroCritic ? 4 : 0,
    macro_critic_pre_layers: hasMacroCritic ? 1 : 0,
    macro_critic_core_layers: hasMacroCritic ? 2 : 0,
    macro_critic_coda_layers: hasMacroCritic ? 1 : 0,
    macro_critic_max_loops: hasMacroCritic ? 2 : 0,
    macro_critic_default_loops: hasMacroCritic ? 2 : 0,
    macro_critic_gate_rank: hasMacroCritic ? 32 : 0,
    macro_critic_pre_kernels: hasMacroCritic ? [5] : [],
    macro_critic_core_kernels: hasMacroCritic ? [7, 13] : [],
    macro_critic_coda_kernels: hasMacroCritic ? [7] : [],
    d_phrase: D_PHRASE,
    phrase_cond_dim: OPUSLIN_V11_PHRASE_COND_DIM, // 224
    phrase_pre_layers: 1,
    phrase_core_layers: 2,
    phrase_coda_layers: 1,
    phrase_max_loops: 4,
    phrase_default_loops: 3,
    phrase_gate_rank: 32,
    phrase_heads: 6,
    d_model: D_MODEL,
    enc_pre_layers: 1, // Huginn 1+4+1!
    enc_core_layers: 4,
    enc_coda_layers: 1,
    enc_max_loops: 6, // Elastic K=1..6!
    enc_default_loops: 3,
    enc_gate_rank: 64,
    enc_heads: 12,
    enc_pre_kernels: [5],
    enc_core_kernels: [7, 9, 15, 9],
    enc_coda_kernels: [11],
    loop_cd_gamma: opts?.loopCdGamma ?? 0.2,
    flow_dim: D_MODEL,
    flow_layers: 4,
    flow_heads: 12,
    flow_gate_rank: 64,
    flow_kernels: [7, 9, 15, 9],
    has_prefix_inpaint: true,
    has_imf_dt_embed: true,
    window_len: 1024,
    has_critic: hasCritic,
    critic_in_dim: hasCritic ? OPUSLIN_V11_CRITIC_IN_DIM : 0, // 208
    critic_d: hasCritic ? D_CRITIC : 0,
    critic_pre_layers: hasCritic ? 1 : 0,
    critic_core_layers: hasCritic ? 2 : 0,
    critic_coda_layers: hasCritic ? 1 : 0,
    critic_max_loops: hasCritic ? 2 : 0,
    critic_default_loops: hasCritic ? 2 : 0,
    critic_gate_rank: hasCritic ? 32 : 0,
    critic_pre_kernels: hasCritic ? [5] : [],
    critic_core_kernels: hasCritic ? [9, 15] : [],
    critic_coda_kernels: hasCritic ? [9] : [],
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
    const len = shape.reduce((a, b) => a * b, 1) * 4;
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

  // MacroEncoder (in=112, bar3)
  addLinF32('m.s0', 128, STYLE_DIM);
  addLinF32('m.s1', 128, 128);
  addF32('m.lemb', [4, 128]);
  addLinF32('m.sbias', 10, 128);
  addLinF32('m.tb0', 128, D_MACRO + 128);
  addLinF32('m.tb1', 1, 128);
  addLinW8('m.in0', D_MACRO, 112);
  addLN('m.in_ln', D_MACRO);
  addLinW8('m.in1', D_MACRO, D_MACRO);
  addAg('m.ag', D_MACRO, 32, 4);
  addLinW8('m.pre0.film', 4 * D_MACRO, 128);
  addBlock('m.pre0', D_MACRO, 512, true, 5, true, 3, 8, 1);
  for (let i = 0; i < 2; i++) {
    addLinW8(`m.c${i}.film`, 7 * D_MACRO, 128);
    addBlock(`m.c${i}`, D_MACRO, 512, true, config.macro_core_kernels[i], true, 3, 8, 4);
  }
  addLinW8('m.cod0.film', 4 * D_MACRO, 128);
  addBlock('m.cod0', D_MACRO, 512, true, 7, true, 3, 8, 1);
  addLN('m.fln', D_MACRO);
  addLinW8('m.h0', 128, D_MACRO);
  addLinF32('m.h1', 10, 128);

  // MacroFlowHeadV11 (2L, d=256, iMF dt_span, bar3)
  addLinW8('mf.cproj', D_MFLOW, D_MACRO);
  addLinF32('mf.xproj', D_MFLOW, 10);
  addF32('mf.tfreqs', [32]);
  addLinF32('mf.temlp0', 64, 64);
  addLinF32('mf.temlp1', 64, 64);
  addLinF32('mf.tmlp0', 128, 64);
  addLinF32('mf.tmlp1', 128, 128);
  addF32('mf.dtfreqs', [32]);
  addLinF32('mf.dtemlp0', 64, 64);
  addLinF32('mf.dtemlp1', 64, 64);
  addLinF32('mf.dtmlp0', 128, 64);
  addLinF32('mf.dtmlp1', 128, 128);
  addLinF32('mf.smlp0', 128, STYLE_DIM);
  addLinF32('mf.smlp1', 128, 128);
  addLinF32('mf.cmlp0', 64, 1);
  addLinF32('mf.cmlp1', 128, 64);
  for (let i = 0; i < 2; i++) {
    addLinW8(`mf.b${i}.ada`, 9 * D_MFLOW, 128);
    addLinW8(`mf.b${i}.qkv`, 3 * D_MFLOW, D_MFLOW);
    addF32(`mf.b${i}.ebias`, [8, 3]);
    addLinW8(`mf.b${i}.out`, D_MFLOW, D_MFLOW);
    addLinW8(`mf.b${i}.pw1`, 2 * D_MFLOW, D_MFLOW);
    addDw(`mf.b${i}.dw`, D_MFLOW, config.macro_flow_kernels[i]);
    addLN(`mf.b${i}.cln`, D_MFLOW);
    addLinW8(`mf.b${i}.pw2`, D_MFLOW, D_MFLOW);
    addLinW8(`mf.b${i}.ff12`, 2 * 384, D_MFLOW);
    addLinW8(`mf.b${i}.ff3`, D_MFLOW, 384);
  }
  addLinW8('mf.fada', 2 * D_MFLOW, 128);
  addLinF32('mf.out', 10, D_MFLOW);

  // Browser MacroCriticV11 (in=144, d=128, heads=4, bar3)
  if (hasMacroCritic) {
    addF32('mc.cond', [64]);
    addF32('mc.lemb', [2, 64]);
    addLinW8('mc.in0', D_MCRIT, 144);
    addLN('mc.in_ln', D_MCRIT);
    addLinW8('mc.in1', D_MCRIT, D_MCRIT);
    addAg('mc.ag', D_MCRIT, 32, 2);
    addLinW8('mc.pre0.film', 4 * D_MCRIT, 64);
    addBlock('mc.pre0', D_MCRIT, 256, true, 5, true, 3, 4, 1);
    for (let i = 0; i < 2; i++) {
      addLinW8(`mc.c${i}.film`, 7 * D_MCRIT, 64);
      addBlock(`mc.c${i}`, D_MCRIT, 256, true, config.macro_critic_core_kernels[i], true, 3, 4, 2);
    }
    addLinW8('mc.cod0.film', 4 * D_MCRIT, 64);
    addBlock('mc.cod0', D_MCRIT, 256, true, 7, true, 3, 4, 1);
    addLN('mc.fln', D_MCRIT);
    addLinW8('mc.bh0', 64, D_MCRIT);
    addLinF32('mc.bh1', 1, 64);
    addLinF32('mc.pattn', 1, D_MCRIT);
    addLinF32('mc.ah0', 64, 2 * D_MCRIT);
    addLinF32('mc.ah1', 1, 64);
  }

  // Slimmed PhraseArchitectV11 (note_in=176, d=192, heads=6)
  addLinF32('p.s0', 128, STYLE_DIM);
  addLinF32('p.s1', 128, 128);
  addF32('p.lemb', [4, 128]);
  addLinF32('p.sbias', 6, 128);
  addLinW8('p.nproj', 96, 176);
  addLinW8('p.mproj', 96, 304);
  addLN('p.in_ln', D_PHRASE);
  addAg('p.ag', D_PHRASE, 32, 4);
  addLinW8('p.pre0.film', 4 * D_PHRASE, 128);
  addBlock('p.pre0', D_PHRASE, 384, false, 0, false, 0, 6, 1);
  for (let i = 0; i < 2; i++) {
    addLinW8(`p.c${i}.film`, 6 * D_PHRASE, 128);
    addBlock(`p.c${i}`, D_PHRASE, 384, false, 0, false, 0, 6, 4);
  }
  addLinW8('p.cod0.film', 4 * D_PHRASE, 128);
  addBlock('p.cod0', D_PHRASE, 384, false, 0, false, 0, 6, 1);
  addLN('p.fln', D_PHRASE);
  addLinW8('p.h0', 96, D_PHRASE);
  addLinF32('p.h1', 6, 96);

  // Huginn 1+4+1 ScoreEncoderV11 (in=176, K=1..6, climax_note_gate)
  addLinF32('e.s0', 192, STYLE_DIM);
  addLinF32('e.s1', 192, 192);
  addF32('e.lemb', [6, 192]);
  addLinF32('e.sbias', 12, 192);
  addLinW8('e.in0', D_MODEL, 176);
  addLN('e.in_ln', D_MODEL);
  addLinW8('e.in1', D_MODEL, D_MODEL);
  addLinW8('e.min', D_MODEL, 304);
  addLinW8('e.pin', D_MODEL, 224);
  addLinW8('e.mloop', D_MODEL, 304);
  addLinW8('e.ploop', D_MODEL, 224);
  addLinW8('e.mout', D_MODEL, 304);
  addLinW8('e.pout', D_MODEL, 224);
  addAg('e.ag', D_MODEL, 64, 6);
  addLinW8('e.pre0.film', 4 * D_MODEL, 192);
  addBlock('e.pre0', D_MODEL, 640, true, 5, true, 8, 12, 1);
  for (let i = 0; i < 4; i++) {
    addLinW8(`e.c${i}.film`, 7 * D_MODEL, 192);
    addBlock(`e.c${i}`, D_MODEL, 640, true, config.enc_core_kernels[i], true, 8, 12, 6);
  }
  addLinW8('e.cod0.film', 4 * D_MODEL, 192);
  addBlock('e.cod0', D_MODEL, 640, true, 11, true, 8, 12, 1);
  addLN('e.fln', D_MODEL);
  addLinW8('e.p0', 192, D_MODEL);
  addLinF32('e.p1', 12, 192);
  addLinF32('e.clm_gate', 1, D_MODEL);
  addF32('e.clm_gain', [1]);

  // 8-Edge iMF + Causal Prefix-Inpainting FlowHeadV11
  addLinW8('f.cproj', D_MODEL, D_MODEL);
  addLinF32('f.xproj', D_MODEL, 12);
  addLinW8('f.pproj', D_MODEL, 13); // padded to k_pad=16!
  addF32('f.tfreqs', [32]);
  addLinF32('f.temlp0', 64, 64);
  addLinF32('f.temlp1', 64, 64);
  addLinF32('f.tmlp0', 128, 64);
  addLinF32('f.tmlp1', 128, 128);
  addF32('f.dtfreqs', [32]);
  addLinF32('f.dtemlp0', 64, 64);
  addLinF32('f.dtemlp1', 64, 64);
  addLinF32('f.dtmlp0', 128, 64);
  addLinF32('f.dtmlp1', 128, 128);
  addLinF32('f.smlp0', 128, STYLE_DIM);
  addLinF32('f.smlp1', 128, 128);
  addLinF32('f.cmlp0', 64, 1);
  addLinF32('f.cmlp1', 128, 64);
  addLN('f.sg.nc', D_MODEL);
  addLinW8('f.sg.dc', 64, D_MODEL);
  addLN('f.sg.np', D_MODEL);
  addLinW8('f.sg.dp', 64, D_MODEL);
  addLinW8('f.sg.up', D_MODEL, 64);
  for (let i = 0; i < 4; i++) {
    addLinW8(`f.b${i}.ada`, 9 * D_MODEL, 128);
    addLinW8(`f.b${i}.qkv`, 3 * D_MODEL, D_MODEL);
    addF32(`f.b${i}.ebias`, [12, 8]);
    addLinW8(`f.b${i}.out`, D_MODEL, D_MODEL);
    addLinW8(`f.b${i}.pw1`, 2 * D_MODEL, D_MODEL);
    addDw(`f.b${i}.dw`, D_MODEL, config.flow_kernels[i]);
    addLN(`f.b${i}.cln`, D_MODEL);
    addLinW8(`f.b${i}.pw2`, D_MODEL, D_MODEL);
    addLinW8(`f.b${i}.ff12`, 2 * 768, D_MODEL);
    addLinW8(`f.b${i}.ff3`, D_MODEL, 768);
  }
  addLinW8('f.fada', 2 * D_MODEL, 128);
  addLinF32('f.out', 12, D_MODEL);

  // Local CriticV11 (in=208, d=192)
  if (hasCritic) {
    addF32('c.cond', [64]);
    addF32('c.lemb', [2, 64]);
    addLinW8('c.in0', D_CRITIC, 208);
    addLN('c.in_ln', D_CRITIC);
    addLinW8('c.in1', D_CRITIC, D_CRITIC);
    addAg('c.ag', D_CRITIC, 32, 2);
    addLinW8('c.pre0.film', 4 * D_CRITIC, 64);
    addBlock('c.pre0', D_CRITIC, 384, true, 5, false, 0, 6, 1);
    for (let i = 0; i < 2; i++) {
      addLinW8(`c.c${i}.film`, 7 * D_CRITIC, 64);
      addBlock(`c.c${i}`, D_CRITIC, 384, true, config.critic_core_kernels[i], false, 0, 6, 2);
    }
    addLinW8('c.cod0.film', 4 * D_CRITIC, 64);
    addBlock('c.cod0', D_CRITIC, 384, true, 9, false, 0, 6, 1);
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
  dv.setUint32(0, opts?.badMagic ? 0x3031524f : MAGIC_ORV11, true);
  dv.setUint32(4, 1, true);
  dv.setUint32(8, headerBytes.byteLength, true);
  dv.setUint32(12, dataOffset, true);
  blob.set(headerBytes, 16);
  return blob;
}

function installMockWebGpuV11(opts: {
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
      dispatches: dispatches.slice(),
      shaderCodes: shaderCodes.slice(),
    }),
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

describe('RubatoWebGpuEngineV11 ORV11 header, MacroFlow/MacroCritic/LoopCD/Inpaint WGSL, runRawParity & pacing', () => {
  it('validates MAGIC_ORV11 ("OR11"), compiles full v11 WGSL suite, and runs runRawParity across K=2/3/6, LoopCD & Prefix-Inpainting', async () => {
    const mock = installMockWebGpuV11({ tightGpu: false });
    try {
      const badBlob = buildSyntheticOrv11Blob({ badMagic: true });
      await expect(RubatoWebGpuEngineV11.create(badBlob)).rejects.toThrow(
        'Invalid ORV11 weight header',
      );

      const blob = buildSyntheticOrv11Blob({
        hasMacroCritic: true,
        hasCritic: true,
        loopCdGamma: 0.22,
      });
      const eng = await RubatoWebGpuEngineV11.create(blob);
      const { shaderCodes } = mock.getStats();
      expect(shaderCodes.some((s) => s.includes('graphBiasBar3'))).toBe(true);
      expect(shaderCodes.some((s) => s.includes('graphBiasNote8'))).toBe(true);
      expect(shaderCodes.some((s) => s.includes('let bSpan = M * 144u;'))).toBe(true);
      expect(shaderCodes.some((s) => s.includes('let bSpan = L * 208u;'))).toBe(true);
      expect(shaderCodes.some((s) => s.includes('clampMacroCh'))).toBe(true);

      const M = 16,
        L = 64,
        P = 4;
      for (const encLoops of [2, 3, 6] as const) {
        const out = await eng.runRawParity(
          new Float32Array(M * OPUSLIN_V11_BAR_FEATURE_DIM),
          new Int16Array(M).fill(-1),
          new Int16Array(M),
          M,
          new Float32Array(L * OPUSLIN_V11_FEATURE_DIM),
          Float32Array.from({ length: L }, (_, i) => i * 0.5),
          Int32Array.from({ length: L }, (_, i) => i >> 1),
          Int16Array.from({ length: L }, (_, i) => Math.floor((i * M) / L)),
          Int32Array.from({ length: L }, (_, i) => Math.floor((i * P) / L)),
          L,
          P,
          new Float32Array(M * OPUSLIN_V11_BAR_TARGET_DIM),
          new Float32Array(L * OPUSLIN_V11_TARGET_DIM),
          6,
          OPUSLIN_V11_DEFAULT_CFG_SCALE,
          encLoops,
          2,
          {
            loopCdGamma: 0.22,
            prefixPred12: new Float32Array(L * OPUSLIN_V11_TARGET_DIM),
            prefixLen: 16,
          },
        );
        expect(out.barMacro.length).toBe(M * 266);
        expect(out.scoreCtx.length).toBe(L * OPUSLIN_V11_ENC_DIM);
        expect(out.muStyled.length).toBe(L * OPUSLIN_V11_TARGET_DIM);
        expect(out.yOut.length).toBe(L * OPUSLIN_V11_TARGET_DIM);
        expect(Number.isFinite(out.tempoBias)).toBe(true);
        expect(Number.isFinite(out.macroCriticScore)).toBe(true);
        expect(Number.isFinite(out.criticScore)).toBe(true);
      }
      eng.dispose();
    } finally {
      mock.restore();
    }
  });

  it('matches tightGpu vs desktop dispatch/output parity and 3-tier chunked pacing', async () => {
    expect(
      getChunkedGpuPacingV11({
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
    expect(
      getChunkedGpuPacingV11({
        isBg: true,
        isStreamingAfterStart: false,
        maxBatch: 4,
        gpuPaceTier: 2,
      }).isSubLayer,
    ).toBe(true);

    const score = makeRichXmlScoreV11();
    const blob = buildSyntheticOrv11Blob({ hasMacroCritic: true, hasCritic: true });
    const fillDeterministic = (arr: Float32Array) => {
      for (let i = 0; i < arr.length; i++) arr[i] = ((i % 17) - 8) * 0.02;
    };

    const mockTight = installMockWebGpuV11({ tightGpu: true, fillReadback: fillDeterministic });
    let tightOut: Awaited<ReturnType<RubatoWebGpuEngineV11['predict']>>;
    let tightDispatches: Array<{ x: number; y: number; z: number }>;
    try {
      const engine = await RubatoWebGpuEngineV11.create(blob);
      mockTight.resetStats();
      tightOut = await engine.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0, encLoops: 2, bestOf: 2, macroBestOf: 4 },
      );
      expect(mockTight.getStats().submittedWorkDoneCalls).toBeGreaterThanOrEqual(5);
      tightDispatches = mockTight.getStats().dispatches;
      engine.dispose();
    } finally {
      mockTight.restore();
    }

    const mockDesktop = installMockWebGpuV11({ tightGpu: false, fillReadback: fillDeterministic });
    let desktopOut: Awaited<ReturnType<RubatoWebGpuEngineV11['predict']>>;
    let desktopDispatches: Array<{ x: number; y: number; z: number }>;
    try {
      const engine = await RubatoWebGpuEngineV11.create(blob);
      mockDesktop.resetStats();
      desktopOut = await engine.predict(
        score,
        () => 0,
        () => {},
        { styleId: 0, encLoops: 2, bestOf: 2, macroBestOf: 4 },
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
});

describe('OpuslinRubato v11 RoPE, cache key & Hann blending helpers', () => {
  it('computes identical Dual-Band 2D-RoPE from Score notes and raw arrays with zero dead allocations', () => {
    const score = makeRichXmlScoreV11();
    const ext = extractOpuslinV11Features(score);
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
      ropeNotes = buildDualBand2DRoPEV11(score.notes, ext.features, 8, 64);
    } finally {
      globalThis.Float32Array = OrigFloat32Array;
    }
    expect(allocCount).toBe(2);
    const ropeArr = buildDualBand2DRoPEFromArraysV11(quarters, ext.features, 8, 64);
    expect(Array.from(ropeNotes.cos)).toEqual(Array.from(ropeArr.cos));
    expect(Array.from(ropeNotes.sin)).toEqual(Array.from(ropeArr.sin));
  });

  it('computes v11 cache keys and Hann window blends accurately', () => {
    expect(scoreCacheKeyV11({ notes: [], pedals: [], composer: 'Chopin' })).toBe('empty');
    const score = makeSmallScoreV11('Frédéric Chopin', 4);
    expect(scoreCacheKeyV11(score)).toMatch(/^v11\|Frédéric Chopin\|8\|/);

    const T = OPUSLIN_V11_TARGET_DIM;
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
      blendWindowPred12V11(acc, ws, pred, windows, wIdx);
    }
    normalizePred12ByWeightSumV11(acc, ws, 12);
    for (let i = 0; i < acc.length; i++) expect(acc[i]).toBeCloseTo(2.0, 5);
  });
});

describe('OpuslinOrnamentNetV11 (version: 11, in_dim: 44 + Nachschlag flag)', () => {
  function makeSyntheticV11OrnamentJson(): OrnamentNetV6Json {
    const f16B64 = (n: number, seed: number): string => {
      const buf = new Uint8Array(n * 2);
      const dv = new DataView(buf.buffer);
      for (let i = 0; i < n; i++) {
        const v = Math.sin(seed + i * 0.27) * 0.14;
        if (v === 0) {
          dv.setUint16(i * 2, 0, true);
          continue;
        }
        const sign = v < 0 ? 1 : 0;
        const abs = Math.abs(v);
        const exp = Math.floor(Math.log2(abs));
        const mant = Math.round((abs / Math.pow(2, exp) - 1) * 1024);
        dv.setUint16(i * 2, (sign << 15) | ((exp + 15) << 10) | (mant & 0x3ff), true);
      }
      return Buffer.from(buf).toString('base64');
    };
    const hidden = 16;
    const ffn = 32;
    const inTotal = 44 + 32;
    return {
      version: 11,
      rubato_version: 11,
      in_dim: 44,
      style_dim: 32,
      knots: 16,
      style_protos: Array.from({ length: 16 }, (_, s) =>
        Array.from({ length: 32 }, (_, i) => (s === 0 ? 0 : Math.sin(s * 0.5 + i * 0.2) * 0.35)),
      ),
      weights: {
        'in_proj.0.weight': { shape: [hidden, inTotal], b64: f16B64(hidden * inTotal, 1) },
        'in_proj.0.bias': { shape: [hidden], b64: f16B64(hidden, 2) },
        'in_proj.1.weight': { shape: [hidden], b64: f16B64(hidden, 3) },
        'in_proj.1.bias': { shape: [hidden], b64: f16B64(hidden, 4) },
        'blocks.0.norm.weight': { shape: [hidden], b64: f16B64(hidden, 5) },
        'blocks.0.norm.bias': { shape: [hidden], b64: f16B64(hidden, 6) },
        'blocks.0.fc1.weight': { shape: [ffn, hidden], b64: f16B64(ffn * hidden, 7) },
        'blocks.0.fc1.bias': { shape: [ffn], b64: f16B64(ffn, 8) },
        'blocks.0.fc2.weight': { shape: [hidden, ffn], b64: f16B64(hidden * ffn, 9) },
        'blocks.0.fc2.bias': { shape: [hidden], b64: f16B64(hidden, 10) },
        'blocks.1.norm.weight': { shape: [hidden], b64: f16B64(hidden, 11) },
        'blocks.1.norm.bias': { shape: [hidden], b64: f16B64(hidden, 12) },
        'blocks.1.fc1.weight': { shape: [ffn, hidden], b64: f16B64(ffn * hidden, 13) },
        'blocks.1.fc1.bias': { shape: [ffn], b64: f16B64(ffn, 14) },
        'blocks.1.fc2.weight': { shape: [hidden, ffn], b64: f16B64(hidden * ffn, 15) },
        'blocks.1.fc2.bias': { shape: [hidden], b64: f16B64(hidden, 16) },
        'blocks.2.norm.weight': { shape: [hidden], b64: f16B64(hidden, 17) },
        'blocks.2.norm.bias': { shape: [hidden], b64: f16B64(hidden, 18) },
        'blocks.2.fc1.weight': { shape: [ffn, hidden], b64: f16B64(ffn * hidden, 19) },
        'blocks.2.fc1.bias': { shape: [ffn], b64: f16B64(ffn, 20) },
        'blocks.2.fc2.weight': { shape: [hidden, ffn], b64: f16B64(hidden * ffn, 21) },
        'blocks.2.fc2.bias': { shape: [hidden], b64: f16B64(hidden, 22) },
        'final_norm.weight': { shape: [hidden], b64: f16B64(hidden, 23) },
        'final_norm.bias': { shape: [hidden], b64: f16B64(hidden, 24) },
        'head.weight': { shape: [36, hidden], b64: f16B64(36 * hidden, 25) },
        'head.bias': { shape: [36], b64: f16B64(36, 26) },
      },
    };
  }

  it('loads version 11 (in_dim=44), passes ctx[43] Nachschlag flag, works via ensureOrnamentNetV6, and runs real ornament_net_v11.json', async () => {
    const json = makeSyntheticV11OrnamentJson();
    const engine = new NeuralOrnamentEngineV6(json);
    expect(engine.version).toBe(11);
    expect(engine.inDim).toBe(44);

    // Default in_dim inference when omitted for version 11 -> 44
    const noInDim = { ...json, in_dim: undefined as unknown as number };
    const inferred = new NeuralOrnamentEngineV6(noInDim);
    expect(inferred.version).toBe(11);
    expect(inferred.inDim).toBe(44);

    const ctx44 = Float32Array.from({ length: 44 }, (_, i) => Math.sin(i * 0.21) * 0.35);
    const p0 = engine.predict(ctx44, 0);
    const p6 = engine.predict(ctx44, 6);
    expect(p0.kPred).toBeGreaterThanOrEqual(3);
    expect(p0.kPred).toBeLessThanOrEqual(24);
    expect(p0.hostStretch).toBeDefined();
    expect(p0.turnLinger).toBeDefined();
    expect(p6.landing).not.toBe(p0.landing);

    // Verify ctx[43] Nachschlag flag is populated when mark.ending is set
    const capturedCtx: Float32Array[] = [];
    const origPredict = engine.predict.bind(engine);
    vi.spyOn(engine, 'predict').mockImplementation((ctx, sid, zs) => {
      capturedCtx.push(ctx.slice());
      return origPredict(ctx, sid, zs);
    });

    const host: SimpleNote = { p: 79, s: 1.0, d: 1.4, v: 76, scoreIndex: 0 };
    const nextNote: SimpleNote = { p: 77, s: 2.4, d: 0.5, v: 68, scoreIndex: 1 };
    const baseMark: ScoreOrnament = {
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
    const notesPlain = realizeOrnamentNeuralV6(
      host,
      baseMark,
      undefined,
      nextNote,
      engine,
      6,
      0,
      joint16,
    );
    const notesNach = realizeOrnamentNeuralV6(
      host,
      { ...baseMark, ending: true },
      undefined,
      nextNote,
      engine,
      6,
      0,
      joint16,
    );
    expect(notesPlain).not.toBeNull();
    expect(notesNach).not.toBeNull();
    expect(capturedCtx[0].length).toBe(44);
    expect(capturedCtx[0][43]).toBe(0);
    expect(capturedCtx[1][43]).toBe(1);

    // ensureOrnamentNetV6 accepts version: 11
    setOrnamentNetV6(null);
    try {
      const encoded = new TextEncoder().encode(JSON.stringify(json));
      const loaded = await ensureOrnamentNetV6(async () => new Uint8Array(encoded));
      expect(loaded).not.toBeNull();
      expect(loaded!.version).toBe(11);
      expect(loaded!.inDim).toBe(44);
    } finally {
      setOrnamentNetV6(null);
    }

    // Smoke-test real exported ornament_net_v11.json when present on disk
    const realPath =
      'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\3e21f0d4-4200-4ef0-afbb-61ac59ad14a1\\scratch\\runs\\opuslin_rubato_v11\\ornament_net_v11.json';
    if (existsSync(realPath)) {
      const realJson = JSON.parse(readFileSync(realPath, 'utf8')) as OrnamentNetV6Json;
      const realEng = new NeuralOrnamentEngineV6(realJson);
      expect(realEng.version).toBe(11);
      expect(realEng.inDim).toBe(44);
      for (const sid of [0, 1, 3, 6, 13, 15]) {
        const rp = realEng.predict(ctx44, sid);
        expect(Number.isFinite(rp.landing)).toBe(true);
        expect(Number.isFinite(rp.legato)).toBe(true);
        expect(Number.isFinite(rp.hostStretch!)).toBe(true);
        expect(Number.isFinite(rp.turnLinger!)).toBe(true);
      }
      const realNotes = realizeOrnamentNeuralV6(
        host,
        { ...baseMark, ending: true },
        undefined,
        nextNote,
        realEng,
        6,
        0,
        joint16,
      );
      expect(realNotes).not.toBeNull();
      expect(realNotes!.length).toBeGreaterThanOrEqual(10);
      expect(
        realNotes!.every(
          (nt) => Number.isFinite(nt.s) && Number.isFinite(nt.d) && Number.isFinite(nt.v),
        ),
      ).toBe(true);
    }
  });

  it('enforces grace-to-principal clearance (>= 60 ms), preserves tied held bass grace durations, and suppresses redundant double pedal lifts on bass grace rolls', () => {
    const spq = 60 / 56; // Träumerei slow lyrical tempo (~1.07 s/q)
    const mkNote = (
      p: number,
      quarter: number,
      length: number,
      voice: number,
      extra?: Partial<InputNote>,
    ): InputNote => ({
      p,
      s: quarter * spq,
      d: length * spq,
      v: 72,
      quarter,
      length,
      voice,
      divisions: 480,
      bar: Math.floor(quarter / 4),
      barStart: Math.floor(quarter / 4) * 4,
      numerator: 4,
      denominator: 4,
      bpm: 56,
      tempoStart: 0,
      notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
      slurBeam: [0, 0, 0, 0, 0, 0],
      dynamic: 0.2,
      dynamicStart: 0,
      ...extra,
    });

    // Mirror Schumann Träumerei Bar 3: preceding F5 (q=1.5), bass grace Bb2 (q=1.885, gr=-2),
    // tied held bass grace F3~ (q=1.943, len=3.0, gr=-1), and principal chord D4-F4-F5 (q=2.0)
    const notes: InputNote[] = [
      mkNote(72, 1.0, 0.5, 0),
      mkNote(77, 1.5, 0.5, 0),
      mkNote(46, 1.885, 0.058, 3, { graceOrder: -2, notation: [0, 0, 0, 0, 0, 0, 0, 0, 1] }),
      mkNote(53, 1.943, 3.0, 3, { graceOrder: -1 }),
      mkNote(62, 2.0, 2.0, 2),
      mkNote(65, 2.0, 3.0, 1),
      mkNote(77, 2.0, 2.0, 0),
      mkNote(76, 4.0, 0.5, 0),
    ];
    const score: ModelScore = {
      notes,
      pedals: [],
      composer: 'Robert Schumann',
      hasMetronome: false,
    };
    const ext = extractOpuslinV11Features(score);
    const pred12 = new Float32Array(notes.length * OPUSLIN_V11_TARGET_DIM);
    for (let i = 0; i < notes.length; i++) {
      pred12[i * OPUSLIN_V11_TARGET_DIM + 5] = 0.85; // pedal down
      pred12[i * OPUSLIN_V11_TARGET_DIM + 6] = 0.8; // strong lift prob on every group (would double-flap without fix!)
    }
    // Strong negative melody-lead on principal F5 (#6): pushes F5 ~-60 ms ahead of D4/F4!
    pred12[6 * OPUSLIN_V11_TARGET_DIM + 9] = -1.2;
    pred12[6 * OPUSLIN_V11_TARGET_DIM + 2] = -1.2;

    const { performance: perf } = decodeOpuslinV11Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0,
      ext.barFeatures,
      ext.nBars,
      6,
      undefined,
      ext.noteBarIdx,
    );

    const bb2 = perf.notes[2];
    const f3 = perf.notes[3];
    const f5 = perf.notes[6];

    // 1. Grace-to-principal clearance guard prevents F5 melody-lead from collapsing F3->F5 below 62 ms!
    expect(f5.s - f3.s).toBeGreaterThanOrEqual(0.06);
    // 2. Bb2 remains cleanly separated before F3
    expect(f3.s - bb2.s).toBeGreaterThanOrEqual(0.055);
    // 3. Tied held bass grace F3~ (length=3.0) is NEVER chopped to 32 ms
    expect(f3.d).toBeGreaterThan(1.5);
    // 4. At most ONE pedal lift across the entire bass grace roll + chord window (zero double-flap!)
    const liftsNearRoll = perf.pedals.filter(
      (cc) =>
        cc.number === 64 && cc.value === 0 && cc.time >= bb2.s - 0.05 && cc.time <= f5.s + 0.1,
    );
    expect(liftsNearRoll.length).toBeLessThanOrEqual(1);
  });
});
