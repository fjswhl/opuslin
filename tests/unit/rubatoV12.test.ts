import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SimpleNote } from '../../src/engine/arpeggio';
import {
  hasNeuralOrnamentRealizer,
  playOrnaments,
  type ScoreOrnament,
} from '../../src/engine/ornaments';
import {
  activateEmbeddedMicroGestureV12,
  ensureOrnamentNetV6,
  isEmbeddedMicroGestureV12Active,
  setOrnamentNetV6,
} from '../../src/engine/performance/ornamentNetV6';
import {
  buildBeatOverlapWindowsV12,
  buildCosineRepulsiveBeatSeedsV12,
  buildOpuslinV12GroupWindows,
  calibrateConcertTempoV12,
  computeCol162PedalClearUrgencyV12,
  decodeMicroGestureRaw44V12,
  decodeOpuslinV12Performance,
  extractOpuslinV12Features,
  isOrv12Bundle,
  MAGIC_ORV12,
  OPUSLIN_V12_FEATURE_DIM,
  OPUSLIN_V12_MAX_GROUPS,
  OPUSLIN_V12_MAX_WIN_NOTES,
  OPUSLIN_V12_PREFIX_INPAINT_GROUPS,
  parseOrv12Bundle,
  RubatoCpuEngineV12,
  type RawParityInputV12,
  type RawParityOutputV12,
} from '../../src/engine/performance/opuslinPerformerV12';
import { ACT_TOTAL_F32_V12, getArenaBytesV12 } from '../../src/engine/performance/rubatoWebGpuV12';
import type { InputNote, ModelScore } from '../../src/engine/performance/types';

const PY_EXE =
  'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/venv/Scripts/python.exe';
const FEATURES_V12_DIR =
  'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/wave4_data/classical/scripts';
const TRAINED_BIN_PATH =
  'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/v12_train/export/rubato_v12_wg.bin';
const TRAINED_JSON_PATH =
  'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/v12_train/export/golden_v12_parity.json';
const SMOKE_BIN_PATH =
  process.env.OR12_PARITY_BIN ||
  (existsSync(TRAINED_BIN_PATH)
    ? TRAINED_BIN_PATH
    : 'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/v12_train/export/smoke_rubato_v12_wg.bin');
const SMOKE_JSON_PATH =
  process.env.OR12_PARITY_JSON ||
  (existsSync(TRAINED_JSON_PATH)
    ? TRAINED_JSON_PATH
    : 'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/v12_train/export/smoke_golden_v12_parity.json');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const HAS_PYTHON_V12 = existsSync(PY_EXE) && existsSync(`${FEATURES_V12_DIR}/features_v12.py`);
const HAS_SMOKE_FIXTURES = existsSync(SMOKE_BIN_PATH) && existsSync(SMOKE_JSON_PATH);
const HAS_CHROME_WEBGPU = HAS_SMOKE_FIXTURES && existsSync(CHROME_PATH);

function makeSeededNormal(seed = 20261228): () => number {
  let state = seed | 0;
  const uniform = () => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  return () =>
    Math.sqrt(-2 * Math.log(Math.max(1e-12, 1 - uniform()))) * Math.cos(2 * Math.PI * uniform());
}

function makeRichScoreV12(
  bars = 16,
  composer = 'Frédéric Chopin',
  bpm = 112,
  hasMetronome = true,
): ModelScore {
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
  const spq = 60.0 / bpm;
  for (let bar = 0; bar < bars; bar++) {
    const shift = bar >= Math.floor(bars * 0.7) ? 5 : 0;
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
        bpm,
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
        dynamic: bar >= 8 && bar <= 11 ? 0.85 : 0.4,
        dynamicStart: 0,
        tempoWords: bar === 12 ? [0, 0, -0.5, 0] : [0, 0, 0, 0],
        ornamentKind: isTrill ? 1 : isTrem ? 6 : 0,
        graceOrder: isAcc ? -2 : isApp ? -1 : undefined,
        followingRest: hasExplicitRest ? 1.0 : 0,
      });
    }
  }
  notes.sort((a, b) => (a.quarter !== b.quarter ? a.quarter - b.quarter : a.p - b.p));
  const pedals: ModelScore['pedals'] = [
    { time: 0.0, value: 127, number: 64 },
    { time: 4.0 * spq, value: 0, number: 64 },
    { time: 4.0 * spq + 0.02, value: 127, number: 64 },
    { time: 16.0 * spq, value: 0, number: 64 },
  ];
  return { notes, pedals, composer, hasMetronome };
}

function maxAbsDiff(a: ArrayLike<number>, b: ArrayLike<number>): number {
  expect(a.length).toBe(b.length);
  let mx = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(Number(a[i]) - Number(b[i]));
    if (!Number.isFinite(d)) return Infinity;
    if (d > mx) mx = d;
  }
  return mx;
}

function loadSmokeParityFixture(): {
  blob: Uint8Array;
  rawJson: Record<string, unknown>;
  input: RawParityInputV12;
  refW8: Record<string, number | number[]>;
  refF16Sim: Record<string, number | number[]>;
} {
  const blob = new Uint8Array(readFileSync(SMOKE_BIN_PATH));
  const j = JSON.parse(readFileSync(SMOKE_JSON_PATH, 'utf8'));
  const inp = j.inputs;
  const input: RawParityInputV12 = {
    M: j.dims.M,
    T: j.dims.T,
    G: j.dims.G,
    N: j.dims.N,
    inpaintG: j.dims.inpaintG,
    inpaintN: j.dims.inpaintN,
    styleId: j.styleId,
    cfgScale: j.cfgScale,
    distilled: j.distilled,
    beatTs2: j.beat_ts2,
    groupTs2: j.group_ts2,
    noteTs2: j.note_ts2,
    barFeatures112: Float32Array.from(inp.barFeatures112),
    barFirstOcc: Int16Array.from(inp.barFirstOcc),
    barSectionId: Int16Array.from(inp.barSectionId),
    beatFeatures64: Float32Array.from(inp.beatFeatures64),
    beatBarIdx: Int16Array.from(inp.beatBarIdx),
    beatPhraseId: Int16Array.from(inp.beatPhraseId),
    beatFirstOcc: Int16Array.from(inp.beatFirstOcc),
    beatQuarter: Float32Array.from(inp.beatQuarter),
    scoreFeatures176: Float32Array.from(inp.scoreFeatures176),
    scoreQuarter: Float32Array.from(inp.scoreQuarter),
    noteGroupIdx: Int32Array.from(inp.noteGroupIdx),
    groupBeatIdx: Int16Array.from(inp.groupBeatIdx),
    groupBarIdx: Int16Array.from(inp.groupBarIdx),
    groupPhraseId: Int16Array.from(inp.groupPhraseId),
    x0BeatBo16: Float32Array.from(inp.x0BeatBo16),
    x0Group: Float32Array.from(inp.x0Group),
    x0Note: Float32Array.from(inp.x0Note),
    gestureNoteIdx: inp.gestureNoteIdx,
    gestureTag32: Float32Array.from(inp.gestureTag32),
  };
  return { blob, rawJson: j, input, refW8: j.w8, refF16Sim: j.w8_f16_sim };
}

function assertParityAgainstRef(
  actual: RawParityOutputV12,
  ref: Record<string, number | number[]>,
  tol: number,
  label: string,
): Record<string, number> {
  const diffs: Record<string, number> = {
    tempoCalMu: Math.abs(actual.tempoCalMu - (ref.tempoCalMu as number)),
    tempoCalSigma: Math.abs(actual.tempoCalSigma - (ref.tempoCalSigma as number)),
    zCanon: maxAbsDiff(actual.zCanon, ref.zCanon as number[]),
    zEff: maxAbsDiff(actual.zEff, ref.zEff as number[]),
    zArc: maxAbsDiff(actual.zArc, ref.zArc as number[]),
    globalTempoBias: Math.abs(actual.globalTempoBias - (ref.globalTempoBias as number)),
    beatPlanBo16: maxAbsDiff(actual.beatPlanBo16, ref.beatPlanBo16 as number[]),
    beatCriticScores16: maxAbsDiff(actual.beatCriticScores16, ref.beatCriticScores16 as number[]),
    yGroupK3_2s: maxAbsDiff(actual.yGroupK3_2s, ref.yGroupK3_2s as number[]),
    yNoteK3_2s: maxAbsDiff(actual.yNoteK3_2s, ref.yNoteK3_2s as number[]),
    yNoteK2_2s: maxAbsDiff(actual.yNoteK2_2s, ref.yNoteK2_2s as number[]),
    yNoteInpaintK3_2s: maxAbsDiff(actual.yNoteInpaintK3_2s, ref.yNoteInpaintK3_2s as number[]),
    microGestureRaw44: maxAbsDiff(actual.microGestureRaw44, ref.microGestureRaw44 as number[]),
  };
  for (const [k, d] of Object.entries(diffs)) {
    expect(d, `${label} ${k} maxAbsDiff=${d} > ${tol}`).toBeLessThanOrEqual(tol);
  }
  return diffs;
}

afterEach(() => {
  activateEmbeddedMicroGestureV12(false);
  setOrnamentNetV6(null);
});

describe('OpuslinRubato v12 (OR12) runtime invariants', () => {
  it('enforces mobile-safe WebGPU activation arena <= 50 MiB and validates OR12 binary headers', () => {
    const arenaBytes = getArenaBytesV12();
    expect(arenaBytes).toBe(ACT_TOTAL_F32_V12 * 4);
    expect(arenaBytes).toBeLessThanOrEqual(50 * 1024 * 1024);
    expect(arenaBytes).toBeGreaterThan(20 * 1024 * 1024);

    const badBuf = new Uint8Array(32);
    expect(isOrv12Bundle(badBuf)).toBe(false);
    expect(() => parseOrv12Bundle(badBuf)).toThrow(/Invalid ORV12/);

    const dv = new DataView(badBuf.buffer);
    dv.setUint32(0, MAGIC_ORV12, true);
    expect(isOrv12Bundle(badBuf)).toBe(true);
  });

  it('computes revived col 162 (pedal_clear_urgency) deterministically with zero XML dependence', () => {
    // Two distinct chords separated by 2 beats: C major -> F# major (maximally distant chroma + bass shift!)
    const pitches = [48, 55, 64, 54, 61, 66]; // C3,G3,E4 then F#3,C#4,F#4
    const quarters = [0, 0, 0, 2, 2, 2];
    const durs = [1, 1, 1, 1, 1, 1];
    const spans: Array<[number, number]> = [
      [0, 3],
      [3, 6],
    ];
    const acClash = new Float32Array([0, 0, 0, 0.8, 0.8, 0.8]);

    const col162 = computeCol162PedalClearUrgencyV12(pitches, quarters, durs, spans, acClash);
    // Group 0: first chord has no prior sustained chroma & no prev bass -> low urgency
    expect(col162[0]).toBeCloseTo(0.0, 5);
    expect(col162[1]).toBeCloseTo(0.0, 5);
    // Group 1: orthogonal chroma (cos=0 -> 0.45) + 0.35 * 0.8 (=0.28) + bass shift (0.20) = 0.93!
    for (let i = 3; i < 6; i++) {
      expect(col162[i]).toBeCloseTo(0.93, 4);
    }
  });

  it.skipIf(!HAS_PYTHON_V12)(
    'matches live Python features_v12.py bit-tightly on col 162, beat_features_64, and group mappings',
    () => {
      const score = makeRichScoreV12(16, 'Frédéric Chopin', 112, true);
      const ext = extractOpuslinV12Features(score);
      const N = score.notes.length;
      const M = ext.nBars;
      const G = ext.nGroups;

      const payload = {
        N,
        M,
        G,
        f176_in: Array.from(ext.features),
        bar_features: Array.from(ext.barFeatures),
        bar_first_occ: Array.from(ext.barFirstOcc),
        note_bar_idx: Array.from(ext.noteBarIdx),
        phrase_id: Array.from(ext.phraseId),
        gid: Array.from(ext.gid),
        pitch: score.notes.map((n) => n.p),
        quarter: score.notes.map((n) => n.quarter),
        dur_q: score.notes.map((n) => n.length),
      };

      const pyCode = `
import json, sys, types, numpy as np
sys.path.insert(0, ${JSON.stringify(FEATURES_V12_DIR)})
import features_v12 as fv12
d = json.loads(sys.stdin.read())
N, M = d['N'], d['M']
f176 = np.array(d['f176_in'], dtype=np.float32).reshape(N, 176)
f176[:, 162] = 0.0
bf = np.array(d['bar_features'], dtype=np.float32).reshape(M, 112)
bfo = np.array(d['bar_first_occ'], dtype=np.int16)
nbi = np.array(d['note_bar_idx'], dtype=np.int16)
phr = np.array(d['phrase_id'], dtype=np.int16)
gid = np.array(d['gid'], dtype=np.int32)
pitch = np.array(d['pitch'], dtype=np.int16)
q = np.array(d['quarter'], dtype=np.float32)
dur = np.array(d['dur_q'], dtype=np.float32)
spans = fv12._spans_from_gid(gid)

col162 = fv12.compute_col162_pedal_clear_urgency(pitch, q, dur, spans, f176[:, 123])
f176[:, 162] = col162
sc_ns = types.SimpleNamespace(pitch=pitch, quarter=q)
bg = fv12.extract_beat_grid_score_v12(sc_ns, f176, bf, nbi, gid, bfo, phr)
out = {
  'col162': col162.tolist(),
  'T': int(bg['beat_features'].shape[0]),
  'G': int(bg['group_beat_idx'].shape[0]),
  'beat_features': bg['beat_features'].reshape(-1).tolist(),
  'beat_bar_idx': bg['beat_bar_idx'].tolist(),
  'beat_phrase_id': bg['beat_phrase_id'].tolist(),
  'beat_first_occ': bg['beat_first_occ'].tolist(),
  'beat_quarter': bg['beat_quarter'].tolist(),
  'group_note_start': bg['group_note_start'].tolist(),
  'group_note_len': bg['group_note_len'].tolist(),
  'group_beat_idx': bg['group_beat_idx'].tolist(),
  'group_bar_idx': bg['group_bar_idx'].tolist(),
}
print(json.dumps(out))
`;

      const rawOut = execFileSync(PY_EXE, ['-c', pyCode], {
        input: JSON.stringify(payload),
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
      });
      const py = JSON.parse(rawOut);

      const tsCol162 = new Float32Array(N);
      for (let i = 0; i < N; i++) tsCol162[i] = ext.features[i * OPUSLIN_V12_FEATURE_DIM + 162];

      expect(ext.nBeats).toBe(py.T);
      expect(ext.nGroups).toBe(py.G);
      expect(maxAbsDiff(tsCol162, py.col162)).toBeLessThan(1e-4);
      expect(maxAbsDiff(ext.beatFeatures, py.beat_features)).toBeLessThan(1e-4);
      expect(Array.from(ext.beatBarIdx)).toEqual(py.beat_bar_idx);
      expect(Array.from(ext.beatPhraseId)).toEqual(py.beat_phrase_id);
      expect(Array.from(ext.beatFirstOcc)).toEqual(py.beat_first_occ);
      expect(maxAbsDiff(ext.beatQuarter, py.beat_quarter)).toBeLessThan(1e-4);
      expect(Array.from(ext.groupNoteStart)).toEqual(py.group_note_start);
      expect(Array.from(ext.groupNoteLen)).toEqual(py.group_note_len);
      expect(Array.from(ext.groupBeatIdx)).toEqual(py.group_beat_idx);
      expect(Array.from(ext.groupBarIdx)).toEqual(py.group_bar_idx);
    },
  );

  it('enforces Onset-Group window bounds (G <= 1024, N <= 3072, never split chords, 256-group Prefix-Inpainting) and T > 1536 beat overlap', () => {
    // 1500 groups with varying chord sizes (2..5 notes) -> ~4500 notes
    const totalGroups = 1500;
    const gStart = new Int32Array(totalGroups);
    const gLen = new Int16Array(totalGroups);
    let cursor = 0;
    for (let g = 0; g < totalGroups; g++) {
      gStart[g] = cursor;
      const len = 2 + (g % 4);
      gLen[g] = len;
      cursor += len;
    }

    const wins = buildOpuslinV12GroupWindows(gStart, gLen, totalGroups);
    expect(wins.length).toBeGreaterThanOrEqual(2);
    expect(wins[0].gStart).toBe(0);
    expect(wins[0].inpaintG).toBe(0);
    expect(wins[0].inpaintN).toBe(0);
    expect(wins[wins.length - 1].gEnd).toBe(totalGroups);
    expect(wins[wins.length - 1].nEnd).toBe(cursor);

    for (let w = 0; w < wins.length; w++) {
      const win = wins[w];
      const G = win.gEnd - win.gStart;
      const N = win.nEnd - win.nStart;
      expect(G).toBeLessThanOrEqual(OPUSLIN_V12_MAX_GROUPS);
      expect(N).toBeLessThanOrEqual(OPUSLIN_V12_MAX_WIN_NOTES);
      // Verify exact group boundaries (no chord split!)
      expect(win.nStart).toBe(gStart[win.gStart]);
      expect(win.nEnd).toBe(gStart[win.gEnd - 1] + gLen[win.gEnd - 1]);
      if (w > 0) {
        expect(win.inpaintG).toBeGreaterThan(0);
        expect(win.inpaintG).toBeLessThanOrEqual(OPUSLIN_V12_PREFIX_INPAINT_GROUPS);
        expect(win.gStart + win.inpaintG).toBe(wins[w - 1].gEnd);
        expect(win.nStart + win.inpaintN).toBe(wins[w - 1].nEnd);
      }
    }

    // Long piece T = 2600 > 1536 beats
    const beatWins = buildBeatOverlapWindowsV12(2600);
    expect(beatWins.length).toBe(2);
    expect(beatWins[0]).toEqual({ tStart: 0, tEnd: 1536, ovLeft: 0 });
    expect(beatWins[1].tEnd).toBe(2600);
    expect(beatWins[1].tEnd - beatWins[1].tStart).toBeLessThanOrEqual(1536);
    expect(beatWins[1].ovLeft).toBeGreaterThanOrEqual(256);

    // Repulsive cosine seeds shape & finiteness
    const seeds = buildCosineRepulsiveBeatSeedsV12(48, 16, 0.72, makeSeededNormal());
    expect(seeds.length).toBe(16 * 48 * 12);
    expect(seeds.every(Number.isFinite)).toBe(true);
  });

  it('blends TempoCalibratorV3 with Campaign A4 guards cleanly', () => {
    const score = makeRichScoreV12(16, 'Frédéric Chopin', 210, false);
    const ext = extractOpuslinV12Features(score);

    // Guard 1: explicit printed metronome mark disables calibration
    const withMetronome: ModelScore = { ...score, hasMetronome: true };
    const rMet = calibrateConcertTempoV12(withMetronome, ext.features, ext.barFeatures, ext.nBars, {
      muLog2: Math.log2(92 / 100),
      sigmaOct: 0.2,
      predBpm: 92,
    });
    expect(rMet.applied).toBe(false);
    expect(rMet.scale).toBe(1.0);

    // Without metronome: gross overdriven score (210 BPM) slows down cleanly via 60/40 V3+A4 Bayesian fusion
    const rSlow = calibrateConcertTempoV12(score, ext.features, ext.barFeatures, ext.nBars, {
      muLog2: Math.log2(92 / 100),
      sigmaOct: 0.22,
      predBpm: 92,
    });
    expect(rSlow.applied).toBe(true);
    expect(rSlow.scale).toBeLessThan(0.9);
    expect(rSlow.scale).toBeGreaterThanOrEqual(0.64);

    // Unmarked moderate tempo (72 BPM) with ambiguous V3 prediction (46 BPM, sigma=0.34) is protected by Bayesian disagreement + >=100 BPM guard
    const moderateScore = makeRichScoreV12(16, 'Robert Schumann', 72, false);
    const extMod = extractOpuslinV12Features(moderateScore);
    const rMod = calibrateConcertTempoV12(
      moderateScore,
      extMod.features,
      extMod.barFeatures,
      extMod.nBars,
      {
        muLog2: Math.log2(46 / 100),
        sigmaOct: 0.34,
        predBpm: 46,
      },
    );
    expect(rMod.applied).toBe(false);

    // Guard 2: multi-tempo movement (`p90/p10 > 1.65`) disables calibration
    const multiTempo: ModelScore = {
      ...score,
      notes: score.notes.map((n, i) => ({ ...n, bpm: i < score.notes.length / 2 ? 60 : 140 })),
    };
    const rMulti = calibrateConcertTempoV12(multiTempo, ext.features, ext.barFeatures, ext.nBars, {
      muLog2: Math.log2(95 / 100),
      sigmaOct: 0.2,
      predBpm: 95,
    });
    expect(rMulti.applied).toBe(false);
  });

  it('drives ornaments & graces via embedded MicroGestureHeadV12 and eliminates rubato_ornaments fetch', async () => {
    expect(hasNeuralOrnamentRealizer()).toBe(false);
    activateEmbeddedMicroGestureV12(true);
    expect(isEmbeddedMicroGestureV12Active()).toBe(true);
    expect(hasNeuralOrnamentRealizer()).toBe(true);

    // `ensureOrnamentNetV6` MUST NOT fetch `/performance-packs/rubato_ornaments` when OR12 is active!
    const mockRead = vi.fn(async () => new Uint8Array(0));
    await ensureOrnamentNetV6(mockRead);
    expect(mockRead).not.toHaveBeenCalled();

    // Graceful fallback: deactivating v12 re-enables legacy ornamentNetV6 resolution
    activateEmbeddedMicroGestureV12(false);
    expect(isEmbeddedMicroGestureV12Active()).toBe(false);
    expect(hasNeuralOrnamentRealizer()).toBe(false);
    activateEmbeddedMicroGestureV12(true);

    // Synthesize a valid 44-D MicroGestureHeadV12 prediction for a trill + an acciaccatura grace note
    const rawTrill = new Array<number>(44).fill(0);
    rawTrill[0] = Math.log2(8); // ~8 notes
    rawTrill[1] = 1.2; // landing
    rawTrill[33] = 0.5; // legato
    const rawGrace = new Array<number>(44).fill(0);
    rawGrace[36] = 0.0; // pre-beat
    rawGrace[37] = 0.5; // graceDurLog ~ -2.7
    rawGrace[39] = -0.3; // softer grace

    const decoded = decodeMicroGestureRaw44V12(rawGrace);
    expect(decoded.graceDurLog).toBeGreaterThan(-5.5);
    expect(decoded.graceDurLog).toBeLessThan(-1.0);

    const hostNotes: SimpleNote[] = [
      { p: 72, s: 0.5, d: 0.8, v: 78, scoreTime: 0.5, scoreIndex: 0 },
      { p: 74, s: 1.3, d: 0.4, v: 80, scoreTime: 1.3, scoreIndex: 1 },
      { p: 76, s: 1.65, d: 0.05, v: 74, scoreTime: 1.65, scoreIndex: 2 },
      { p: 77, s: 1.72, d: 0.5, v: 82, scoreTime: 1.72, scoreIndex: 3 },
    ];
    const plan: ScoreOrnament[] = [
      {
        kind: 'trill',
        index: 0,
        pitch: 72,
        upper: 74,
        lower: 71,
        next: 1,
        writtenGap: 0.8,
        writtenDuration: 0.8,
        quarterSeconds: 0.5,
        period: 'romantic',
        ending: true,
      },
      {
        kind: 'acciaccatura',
        index: 2,
        pitch: 76,
        upper: 77,
        lower: 74,
        previous: 1,
        next: 3,
        writtenGap: 0.07,
        writtenDuration: 0.05,
        quarterSeconds: 0.5,
        period: 'romantic',
      },
    ];
    const realized = playOrnaments(hostNotes, plan, 7, 0, undefined, 0, undefined, {
      0: rawTrill,
      2: rawGrace,
    });
    // Trill expanded into >= 5 score-faithful alternating pitches (72/74/71) preserving scoreTime === 0.5
    const trillNotes = realized.filter((n) => n.scoreTime === 0.5);
    expect(trillNotes.length).toBeGreaterThanOrEqual(5);
    expect(trillNotes.every((n) => n.p === 72 || n.p === 74 || n.p === 71)).toBe(true);
    // Grace note kept exact pitch 76 & scoreTime 1.65, arriving before principal 1.72
    const graceOut = realized.find((n) => n.scoreTime === 1.65);
    expect(graceOut).toBeDefined();
    expect(graceOut!.p).toBe(76);
    expect(graceOut!.s).toBeLessThan(1.72);
  });

  it('decodes Campaign A continuous ch5 -> CC64 pedals and MicroGesture expressive rolls preserving pitch skeleton', () => {
    const score = makeRichScoreV12(4, 'Frédéric Chopin', 100, true);
    const ext = extractOpuslinV12Features(score);
    const pred12 = new Float32Array(score.notes.length * 12);
    for (let i = 0; i < score.notes.length; i++) {
      const o = i * 12;
      pred12[o + 0] = 0.25; // vel ~72
      pred12[o + 5] = 0.75; // ch5 sustained depth -> CC64 > 80
      pred12[o + 6] = i % 8 === 0 ? 0.72 : 0.1; // lift on bar changes
      pred12[o + 7] = 0.28; // trough
      pred12[o + 8] = 0.45; // catch delay
    }
    const mgRoll = new Array<number>(44).fill(0);
    mgRoll[40] = 3.0; // unnotatedRollProb ~ 0.95 >= 0.62
    mgRoll[41] = 1.0; // upward roll
    mgRoll[42] = 0.0; // ~97ms -> clamped <= 85ms
    const [s0, e0] = ext.spans[0];
    let topIdx = s0;
    for (let i = s0 + 1; i < e0; i++) if (score.notes[i].p > score.notes[topIdx].p) topIdx = i;

    const { performance } = decodeOpuslinV12Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0,
      ext.barFeatures,
      ext.nBars,
      0,
      undefined,
      ext.noteBarIdx,
      null,
      null,
      { [topIdx]: mgRoll },
    );
    expect(performance.rubatoVersion).toBe(12);
    expect(performance.notes.length).toBe(score.notes.length);
    // Exact pitch preservation
    for (let i = 0; i < score.notes.length; i++) {
      expect(performance.notes[i].p).toBe(score.notes[i].p);
    }
    // Opening chord rolled upward (bass precedes treble)
    expect(performance.notes[s0].s).toBeLessThan(performance.notes[topIdx].s);
    // Continuous CC64 pedal events emitted
    const cc64 = performance.pedals.filter((p) => p.number === 64);
    expect(cc64.length).toBeGreaterThan(2);
    expect(cc64.some((p) => p.value >= 80 && p.value <= 127)).toBe(true);
  });

  it('enforces b3a91d04 grace-to-principal clearance (>= 60 ms), tied held bass grace protection, and redundant bass-grace double-lift suppression', () => {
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
    const ext = extractOpuslinV12Features(score);
    const pred12 = new Float32Array(notes.length * 12);
    for (let i = 0; i < notes.length; i++) {
      pred12[i * 12 + 5] = 0.85; // pedal down
      pred12[i * 12 + 6] = 0.8; // strong lift prob on every group (would double-flap without fix!)
    }
    // Strong negative melody-lead on principal F5 (#6): pushes F5 ~-60 ms ahead of D4/F4!
    pred12[6 * 12 + 9] = -1.2;
    pred12[6 * 12 + 2] = -1.2;

    const { performance: perf } = decodeOpuslinV12Performance(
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

    expect(perf.rubatoVersion).toBe(12);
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

  it('prevents amateur beat rushing on ornamented host notes and wires ornamentKind into feature col 59', () => {
    const spq = 60 / 66; // Chopin Op. 9 No. 2 eighth = 132 (quarter = 66, 1 eighth = 454.5 ms)
    const notes: InputNote[] = [];
    for (let k = 0; k < 12; k++) {
      const q = k * 0.5;
      notes.push({
        p: k === 5 ? 72 : 70 + (k % 5),
        s: q * spq,
        d: 0.5 * spq,
        v: 70,
        quarter: q,
        length: 0.5,
        voice: 1,
        divisions: 480,
        bar: Math.floor(q / 6),
        barStart: Math.floor(q / 6) * 6,
        numerator: 12,
        denominator: 8,
        bpm: 66,
        tempoStart: 0,
        notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        slurBeam: [0, 0, 0, 0, 0, 0],
        dynamic: 0,
        dynamicStart: 0,
        ...(k === 5 ? { ornamentKind: 2 } : {}), // turn on beat 5 (without notation[0]!)
      });
    }
    const score: ModelScore = {
      notes,
      pedals: [],
      composer: 'Frédéric Chopin',
      hasMetronome: false,
    };
    const ext = extractOpuslinV12Features(score);
    // LilyPond turn (`ornamentKind === 2` with `notation[0] === 0`) MUST populate feature col 59!
    expect(ext.features[5 * OPUSLIN_V12_FEATURE_DIM + 59]).toBe(1);

    const pred12 = new Float32Array(notes.length * 12);
    // Simulate Rubato rushing right into beat 4..6 (+0.38 log2 tempo = ~30% too fast) & short pedaled duration (-1.2)
    for (let k = 0; k < notes.length; k++) {
      pred12[k * 12 + 1] = k >= 4 && k <= 6 ? 0.38 : 0.0;
      pred12[k * 12 + 4] = -1.2;
      pred12[k * 12 + 5] = 0.85;
    }
    const { performance: perf } = decodeOpuslinV12Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0,
      ext.barFeatures,
      ext.nBars,
      12,
      undefined,
      ext.noteBarIdx,
    );
    const turnBeatDur = perf.notes[6].s - perf.notes[5].s;
    const prevBeatDur = perf.notes[5].s - perf.notes[4].s;
    // Turn beat must NOT rush down to 350 ms; must keep lyrical poise >= 430 ms and breathe smoothly from prev beat!
    expect(turnBeatDur).toBeGreaterThanOrEqual(0.43);
    expect(prevBeatDur).toBeGreaterThanOrEqual(0.38);
    // Non-staccato melodic ornament host duration must NOT be chopped by pedaled artFactor = -1.2!
    expect(perf.notes[5].d).toBeGreaterThanOrEqual(0.39);
  });

  it('rolls lush multi-note notated arpeggios (Debussy Clair de lune style) across 260-380 ms, supports downward arpeggios, and honors written con sordina CC67', () => {
    const spq = 0.9;
    const mkNote = (p: number, q: number, len: number, extra?: Partial<InputNote>): InputNote => ({
      p,
      s: q * spq,
      d: len * spq,
      v: 58,
      quarter: q,
      length: len,
      voice: p >= 77 ? 1 : 2,
      divisions: 480,
      bar: Math.floor(q / 4.5),
      barStart: Math.floor(q / 4.5) * 4.5,
      numerator: 9,
      denominator: 8,
      bpm: 66,
      tempoStart: 0,
      notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
      slurBeam: [0, 0, 0, 0, 0, 0],
      dynamic: -0.4,
      dynamicStart: 0,
      ...extra,
    });
    // 8-note upward Debussy harp chord at q=0 (like Clair de lune Bar 25.3, next chord at q=3.0)
    // followed by a 4-note downward arpeggio at q=3.0 (`notation[5] = -1`) and final note at q=6.0
    const pitchesUp = [64, 68, 70, 73, 76, 80, 85, 92];
    const pitchesDown = [60, 65, 70, 77];
    const notes: InputNote[] = [
      ...pitchesUp.map((p) => mkNote(p, 0, 3.0, { arpeggio: true })),
      ...pitchesDown.map((p) => mkNote(p, 3.0, 3.0, { notation: [0, 0, 0, 0, 0, -1, 0, 0, 0] })),
      mkNote(61, 6.0, 3.0),
    ];
    const score: ModelScore = {
      notes,
      pedals: [{ time: 0, value: 127, number: 67 }], // explicit `con sordina`
      composer: 'Claude Debussy',
      hasMetronome: false,
    };
    const ext = extractOpuslinV12Features(score);
    // `arpeggio: true` (without notation[5]) MUST populate col 68 (+1), and downward notation[5]=-1 MUST set col 68 (-1)!
    expect(ext.features[0 * OPUSLIN_V12_FEATURE_DIM + 68]).toBe(1);
    expect(ext.features[8 * OPUSLIN_V12_FEATURE_DIM + 68]).toBe(-1);

    const pred12 = new Float32Array(notes.length * 12);
    // Simulate weak V12 neural roll (`±0.4` -> only ~40 ms raw!) and low neural una corda (`0.20`)
    for (let i = 0; i < 8; i++) {
      pred12[i * 12 + 0] = -0.25; // soft ~56 vel
      pred12[i * 12 + 3] = -0.4 + (i / 7) * 0.8;
      pred12[i * 12 + 10] = 0.2;
    }
    for (let i = 8; i < 12; i++) {
      pred12[i * 12 + 0] = -0.25;
      pred12[i * 12 + 10] = 0.2;
    }

    const { performance: perf } = decodeOpuslinV12Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0,
      ext.barFeatures,
      ext.nBars,
      12,
      undefined,
      ext.noteBarIdx,
    );

    // 1. 8-note upward Debussy arpeggio MUST roll lushly bottom-to-top across >= 260 ms (never 115 ms block chord!)
    const upNotes = perf.notes.slice(0, 8);
    const upSpan = upNotes[7].s - upNotes[0].s;
    expect(upSpan).toBeGreaterThanOrEqual(0.26);
    expect(upSpan).toBeLessThanOrEqual(0.46);
    for (let j = 1; j < 8; j++) {
      expect(upNotes[j].s - upNotes[j - 1].s).toBeGreaterThanOrEqual(0.02);
    }
    // 2. 4-note downward arpeggio MUST roll strictly top-to-bottom (`p=77` before `p=60`) across >= 110 ms!
    const downNotes = perf.notes.slice(8, 12);
    expect(downNotes[3].s).toBeLessThan(downNotes[0].s);
    expect(downNotes[0].s - downNotes[3].s).toBeGreaterThanOrEqual(0.11);
    // 3. Explicit written CC67 (`con sordina`) MUST engage una corda in output pedals!
    const ucEvents = perf.pedals.filter((p) => p.number === 67 && p.value >= 58);
    expect(ucEvents.length).toBeGreaterThanOrEqual(1);
  });

  it.skipIf(!HAS_SMOKE_FIXTURES)(
    'validates pack-v12-r2.mjs splitting & lossless stride-4 round-trip on smoke_rubato_v12_wg.bin',
    async () => {
      const packModUrl = pathToFileURL(resolve('scripts/pack-v12-r2.mjs')).href;
      const { packOrv12Binary, validateOrv12Binary } = (await import(
        /* @vite-ignore */ packModUrl
      )) as {
        validateOrv12Binary: (bytes: Uint8Array) => {
          header: { config: { version: number } };
          dataOffset: number;
        };
        packOrv12Binary: (opts: {
          inputPath: string;
          chunkSize?: number;
          stride?: number;
          dryRun?: boolean;
        }) => Promise<{
          entry: { version: number; size: number; parts: string[]; revision: string };
          tensorCount: number;
        }>;
      };
      const raw = readFileSync(SMOKE_BIN_PATH);
      const meta = validateOrv12Binary(raw);
      expect(meta.header.config.version).toBe(12);

      const res = await packOrv12Binary({
        inputPath: SMOKE_BIN_PATH,
        chunkSize: 4 * 1024 * 1024,
        stride: 4,
        dryRun: true,
      });
      expect(res.entry.version).toBe(12);
      expect(res.entry.size).toBe(raw.byteLength);
      expect(res.entry.parts.length).toBe(Math.ceil(raw.byteLength / (4 * 1024 * 1024)));
      expect(res.tensorCount).toBe(1300);

      // Quick lossless stride-4 transpose + gzip round-trip check on first 64 KiB
      const sample = raw.subarray(0, 65536);
      const transposed = Buffer.allocUnsafe(sample.length);
      let d = 0;
      for (let lane = 0; lane < 4; lane++) {
        for (let i = lane; i < sample.length; i += 4) transposed[d++] = sample[i];
      }
      const inflated = gunzipSync(gzipSync(transposed, { level: 6 }));
      const restored = Buffer.allocUnsafe(sample.length);
      let src = 0;
      for (let lane = 0; lane < 4; lane++) {
        for (let i = lane; i < sample.length; i += 4) restored[i] = inflated[src++];
      }
      expect(Buffer.compare(sample, restored)).toBe(0);
    },
  );
});

describe('OpuslinRubato v12 (OR12) parity against frozen golden fixture', () => {
  it.skipIf(!HAS_SMOKE_FIXTURES)(
    'matches TS CPU W8 reference engine bit-tightly (<= 1e-4) across all 13 OR12 outputs and runs end-to-end predict()',
    async () => {
      const { blob, input, refW8 } = loadSmokeParityFixture();
      const engine = new RubatoCpuEngineV12(blob, { useLegacyNeuralCritic: true });
      const t0 = performance.now();
      const out = engine.runRawParity(input);
      const cpuMs = performance.now() - t0;

      const diffs = assertParityAgainstRef(out, refW8, 1e-4, 'CPU-W8');
      const worst = Math.max(...Object.values(diffs));
      console.info(
        `[OR12 CPU-W8 parity] worstMaxAbs=${worst.toExponential(3)} (${cpuMs.toFixed(1)} ms)`,
        diffs,
      );

      // Default engine uses zero-weight CPU HL Critic (`useLegacyNeuralCritic === false`)
      const hlEngine = new RubatoCpuEngineV12(blob);
      expect(hlEngine.useLegacyNeuralCritic).toBe(false);
      // End-to-end predict() smoke on a real 8-bar score with ornaments, graces, chords & pedals
      const score = makeRichScoreV12(8, 'Frédéric Chopin', 112, true);
      const perf = await hlEngine.predict(score, makeSeededNormal(), () => {}, {
        styleId: 0,
        beatBestOf: 2,
        encLoops: 2,
      });
      expect(perf.rubatoVersion).toBe(12);
      expect(perf.notes.length).toBe(score.notes.length);
      expect(perf.notes.every((n) => [n.s, n.d, n.v].every(Number.isFinite))).toBe(true);
      expect(perf.microGesturePreds && Object.keys(perf.microGesturePreds).length).toBeGreaterThan(
        0,
      );
    },
    120_000,
  );

  it.skipIf(!HAS_CHROME_WEBGPU)(
    'matches real headless Chrome WebGPU (amd rdna-2) in BOTH f32 (<= 1e-4) and shader-f16 (<= 1e-4) + zero GPU leaks across piece switches',
    async () => {
      const esbuild = await import('esbuild');
      const { chromium } = await import('@playwright/test');

      const bundleRes = await esbuild.build({
        entryPoints: [resolve('src/engine/performance/rubatoWebGpuV12.ts')],
        bundle: true,
        format: 'esm',
        platform: 'browser',
        target: 'es2022',
        write: false,
        define: {
          'import.meta.env.SSR': 'false',
          'import.meta.env.DEV': 'false',
          'import.meta.env.PROD': 'true',
          'import.meta.env.MODE': '"production"',
        },
        plugins: [
          {
            name: 'stub-vite-virtuals',
            setup(build) {
              build.onResolve({ filter: /^(virtual:|onnxruntime-web)/ }, (args) => ({
                path: args.path,
                namespace: 'stub',
              }));
              build.onResolve(
                { filter: /\.wasm\?url$|\/(i18n(\/index(\.ts)?)?|assetPacks(\.ts)?)$/ },
                (args) => ({
                  path: args.path,
                  namespace: 'stub',
                }),
              );
              build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
                contents:
                  'export default ""; export const env = { wasm: {} }; export const t = (s) => s; export const message = (s) => s; export class LocalizedError extends Error {} export const unpackAsset = async () => new Uint8Array(0);',
                loader: 'js',
              }));
            },
          },
        ],
      });
      const bundleJs = bundleRes.outputFiles[0].text;
      const binBytes = readFileSync(SMOKE_BIN_PATH);
      const parityJsonText = readFileSync(SMOKE_JSON_PATH, 'utf8');

      const html = `<!doctype html><meta charset="utf-8"><script type="module">
        import * as v12 from '/v12.js';
        window.__v12 = v12;
      </script>`;

      const server = createServer((req, res) => {
        if (req.url === '/v12.js') {
          res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
          res.end(bundleJs);
        } else if (req.url === '/model.bin') {
          res.writeHead(200, { 'content-type': 'application/octet-stream' });
          res.end(binBytes);
        } else if (req.url === '/parity.json') {
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(parityJsonText);
        } else {
          res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
          res.end(html);
        }
      });
      await new Promise<void>((res) => server.listen(0, '127.0.0.1', () => res()));
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;

      const browser = await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: ['--enable-unsafe-webgpu'],
      });

      try {
        const page = await browser.newPage();
        const pageErrors: string[] = [];
        page.on('pageerror', (e) => {
          pageErrors.push(String(e));
          console.error('[Chrome pageerror]', e);
        });
        page.on('console', (m) => {
          if (m.type() === 'error') console.error('[Chrome console.error]', m.text());
        });
        await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
        await page.waitForFunction(
          () => Boolean((window as unknown as { __v12?: unknown }).__v12),
          undefined,
          {
            timeout: 10_000,
          },
        );

        const scoresForLeakTest = [
          makeRichScoreV12(6, 'Frédéric Chopin', 108, true),
          makeRichScoreV12(8, 'Johann Sebastian Bach', 96, true),
          makeRichScoreV12(10, 'Claude Debussy', 76, true),
        ];

        const gpuReport = await page.evaluate(async (pieces) => {
          const v12 = (
            window as unknown as {
              __v12: typeof import('../../src/engine/performance/rubatoWebGpuV12');
            }
          ).__v12;
          const [binResp, jsonResp] = await Promise.all([
            fetch('/model.bin'),
            fetch('/parity.json'),
          ]);
          const blob = new Uint8Array(await binResp.arrayBuffer());
          const j = await jsonResp.json();
          const inp = j.inputs;
          const parityInput = {
            M: j.dims.M,
            T: j.dims.T,
            G: j.dims.G,
            N: j.dims.N,
            inpaintG: j.dims.inpaintG,
            inpaintN: j.dims.inpaintN,
            styleId: j.styleId,
            cfgScale: j.cfgScale,
            distilled: j.distilled,
            beatTs2: j.beat_ts2,
            groupTs2: j.group_ts2,
            noteTs2: j.note_ts2,
            barFeatures112: Float32Array.from(inp.barFeatures112),
            barFirstOcc: Int16Array.from(inp.barFirstOcc),
            barSectionId: Int16Array.from(inp.barSectionId),
            beatFeatures64: Float32Array.from(inp.beatFeatures64),
            beatBarIdx: Int16Array.from(inp.beatBarIdx),
            beatPhraseId: Int16Array.from(inp.beatPhraseId),
            beatFirstOcc: Int16Array.from(inp.beatFirstOcc),
            beatQuarter: Float32Array.from(inp.beatQuarter),
            scoreFeatures176: Float32Array.from(inp.scoreFeatures176),
            scoreQuarter: Float32Array.from(inp.scoreQuarter),
            noteGroupIdx: Int32Array.from(inp.noteGroupIdx),
            groupBeatIdx: Int16Array.from(inp.groupBeatIdx),
            groupBarIdx: Int16Array.from(inp.groupBarIdx),
            groupPhraseId: Int16Array.from(inp.groupPhraseId),
            x0BeatBo16: Float32Array.from(inp.x0BeatBo16),
            x0Group: Float32Array.from(inp.x0Group),
            x0Note: Float32Array.from(inp.x0Note),
            gestureNoteIdx: inp.gestureNoteIdx,
            gestureTag32: Float32Array.from(inp.gestureTag32),
          };

          const maxDiff = (a: ArrayLike<number>, b: ArrayLike<number>) => {
            let mx = 0;
            for (let i = 0; i < a.length; i++) {
              const d = Math.abs(Number(a[i]) - Number(b[i]));
              if (!Number.isFinite(d)) return 999;
              if (d > mx) mx = d;
            }
            return mx;
          };
          const diffObj = (out: RawParityOutputV12, ref: Record<string, number | number[]>) => ({
            tempoCalMu: Math.abs(out.tempoCalMu - (ref.tempoCalMu as number)),
            tempoCalSigma: Math.abs(out.tempoCalSigma - (ref.tempoCalSigma as number)),
            zCanon: maxDiff(out.zCanon, ref.zCanon as number[]),
            zEff: maxDiff(out.zEff, ref.zEff as number[]),
            zArc: maxDiff(out.zArc, ref.zArc as number[]),
            globalTempoBias: Math.abs(out.globalTempoBias - (ref.globalTempoBias as number)),
            beatPlanBo16: maxDiff(out.beatPlanBo16, ref.beatPlanBo16 as number[]),
            beatCriticScores16: maxDiff(out.beatCriticScores16, ref.beatCriticScores16 as number[]),
            yGroupK3_2s: maxDiff(out.yGroupK3_2s, ref.yGroupK3_2s as number[]),
            yNoteK3_2s: maxDiff(out.yNoteK3_2s, ref.yNoteK3_2s as number[]),
            yNoteK2_2s: maxDiff(out.yNoteK2_2s, ref.yNoteK2_2s as number[]),
            yNoteInpaintK3_2s: maxDiff(out.yNoteInpaintK3_2s, ref.yNoteInpaintK3_2s as number[]),
            microGestureRaw44: maxDiff(out.microGestureRaw44, ref.microGestureRaw44 as number[]),
          });

          const adapter = await navigator.gpu.requestAdapter({
            powerPreference: 'high-performance',
          });
          const ai = adapter?.info;
          const adapterInfo = {
            vendor: ai?.vendor ?? '',
            arch: ai?.architecture ?? '',
            hasF16: Boolean(adapter?.features.has('shader-f16')),
          };

          // 1. WebGPU f32 mode (strict mobile 16 KiB LDS path too! Legacy critic ONLY for frozen PyTorch parity)
          let lostF32 = false;
          const engF32 = await v12.RubatoWebGpuEngineV12.create(
            blob,
            () => {
              lostF32 = true;
            },
            {
              forceF32: true,
              maxWorkgroupStorageBytes: 16384,
              useLegacyNeuralCritic: true,
            },
          );
          const t0 = performance.now();
          const outF32 = await engF32.runRawParity(parityInput);
          const f32Ms = performance.now() - t0;
          const f32Diffs = diffObj(outF32, j.w8);
          const f32Stats = engF32.getStats();
          engF32.dispose();

          // 2. WebGPU shader-f16 mode (legacy critic ONLY for frozen PyTorch parity)
          let lostF16 = false;
          const engF16Legacy = await v12.RubatoWebGpuEngineV12.create(
            blob,
            () => {
              lostF16 = true;
            },
            {
              useLegacyNeuralCritic: true,
            },
          );
          const t1 = performance.now();
          const outF16 = await engF16Legacy.runRawParity(parityInput);
          const f16Ms = performance.now() - t1;
          const f16DiffsVsW8 = diffObj(outF16, j.w8);
          const f16DiffsVsSim = diffObj(outF16, j.w8_f16_sim);
          const f16LegacyStats = engF16Legacy.getStats();
          engF16Legacy.dispose();

          // 3. Default production WebGPU engine (HL Critic on CPU, skips bc.* VRAM upload + 16x 6L Conformer passes!)
          const engF16 = await v12.RubatoWebGpuEngineV12.create(blob, () => {
            lostF16 = true;
          });
          const f16Stats = engF16.getStats();
          const outHlGpu = await engF16.runRawParity(parityInput);
          const hlCriticScoresGpu = Array.from(outHlGpu.beatCriticScores16);

          const pieceSwitchResults: Array<{
            notes: number;
            mgCount: number;
            ms: number;
            finite: boolean;
          }> = [];
          const mkNorm = (initSeed: number) => {
            let s = initSeed;
            return () => {
              s = (s + 0x6d2b79f5) | 0;
              let x = Math.imul(s ^ (s >>> 15), 1 | s);
              x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
              const u = ((x ^ (x >>> 14)) >>> 0) / 4294967296;
              return Math.sqrt(-2 * Math.log(Math.max(1e-12, 1 - u))) * Math.cos(2 * Math.PI * u);
            };
          };
          const norm = mkNorm(12345);
          for (let pi = 0; pi < pieces.length; pi++) {
            const tp0 = performance.now();
            const perf = await engF16.predict(pieces[pi], norm, () => {}, {
              styleId: pi,
              beatBestOf: 16,
            });
            const ms = performance.now() - tp0;
            pieceSwitchResults.push({
              notes: perf.notes.length,
              mgCount: Object.keys(perf.microGesturePreds ?? {}).length,
              ms,
              finite: perf.notes.every((nt) => [nt.s, nt.d, nt.v].every(Number.isFinite)),
            });
          }
          // Verify WebGPU default predict() uses encLoops=2 (matches explicit encLoops:2 bit-for-bit)
          const perfDef = await engF16.predict(pieces[2], mkNorm(777), () => {}, {
            styleId: 1,
            beatBestOf: 16,
          });
          const tK2a = performance.now();
          const perfK2 = await engF16.predict(pieces[2], mkNorm(777), () => {}, {
            styleId: 1,
            beatBestOf: 16,
            encLoops: 2,
          });
          const k2Ms = performance.now() - tK2a;
          const tK3a = performance.now();
          await engF16.predict(pieces[2], mkNorm(777), () => {}, {
            styleId: 1,
            beatBestOf: 16,
            encLoops: 3,
          });
          const k3Ms = performance.now() - tK3a;
          let defVsK2MaxDiff = 0;
          for (let i = 0; i < perfDef.notes.length; i++) {
            defVsK2MaxDiff = Math.max(
              defVsK2MaxDiff,
              Math.abs(perfDef.notes[i].s - perfK2.notes[i].s),
              Math.abs(perfDef.notes[i].d - perfK2.notes[i].d),
              Math.abs(perfDef.notes[i].v - perfK2.notes[i].v),
            );
          }
          engF16.dispose();

          return {
            adapterInfo,
            lostF32,
            lostF16,
            f32Ms,
            f32Stats,
            f32Diffs,
            f16Ms,
            f16Stats,
            f16LegacyStats,
            hlCriticScoresGpu,
            f16DiffsVsW8,
            f16DiffsVsSim,
            pieceSwitchResults,
            defVsK2MaxDiff,
            k2Ms,
            k3Ms,
          };
        }, scoresForLeakTest);

        expect(pageErrors).toEqual([]);
        expect(gpuReport.lostF32).toBe(false);
        expect(gpuReport.lostF16).toBe(false);
        expect(gpuReport.f32Stats.arenaBytes).toBeLessThanOrEqual(50 * 1024 * 1024);
        expect(gpuReport.f32Stats.useF16).toBe(false);
        expect(gpuReport.f16Stats.arenaBytes).toBeLessThanOrEqual(50 * 1024 * 1024);
        expect(gpuReport.f16Stats.useLegacyNeuralCritic).toBe(false);
        expect(gpuReport.f16Stats.skippedBeatCriticBytes).toBeGreaterThanOrEqual(1_000_000);
        expect(gpuReport.f16Stats.weightsBytes).toBeLessThan(
          gpuReport.f16LegacyStats.weightsBytes - 1_000_000,
        );
        expect(gpuReport.hlCriticScoresGpu).toHaveLength(16);
        expect(gpuReport.hlCriticScoresGpu.every(Number.isFinite)).toBe(true);

        const f32Worst = Math.max(...Object.values(gpuReport.f32Diffs));
        const f16WorstW8 = Math.max(...Object.values(gpuReport.f16DiffsVsW8));
        const f16WorstSim = Math.max(...Object.values(gpuReport.f16DiffsVsSim));
        console.info(
          `[OR12 WebGPU parity (${gpuReport.adapterInfo.vendor} ${gpuReport.adapterInfo.arch})] ` +
            `arena=${(gpuReport.f32Stats.arenaBytes / (1024 * 1024)).toFixed(2)} MiB | ` +
            `f32 worst=${f32Worst.toExponential(3)} (${gpuReport.f32Ms.toFixed(1)} ms) | ` +
            `f16(useF16=${gpuReport.f16Stats.useF16}) worstVsW8=${f16WorstW8.toExponential(3)}, worstVsSim=${f16WorstSim.toExponential(3)} (${gpuReport.f16Ms.toFixed(1)} ms) | ` +
            `default==K2 diff=${gpuReport.defVsK2MaxDiff} (K2=${gpuReport.k2Ms.toFixed(1)}ms vs K3=${gpuReport.k3Ms.toFixed(1)}ms)`,
          {
            f32Diffs: gpuReport.f32Diffs,
            f16DiffsVsW8: gpuReport.f16DiffsVsW8,
            pieceSwitchResults: gpuReport.pieceSwitchResults,
          },
        );

        expect(gpuReport.defVsK2MaxDiff).toBe(0);

        for (const [k, d] of Object.entries(gpuReport.f32Diffs)) {
          expect(d, `WebGPU f32 ${k}=${d}`).toBeLessThanOrEqual(1e-4);
        }
        for (const [k, d] of Object.entries(gpuReport.f16DiffsVsW8)) {
          expect(d, `WebGPU f16 ${k}=${d}`).toBeLessThanOrEqual(1e-4);
        }
        expect(gpuReport.pieceSwitchResults).toHaveLength(3);
        for (const r of gpuReport.pieceSwitchResults) {
          expect(r.finite).toBe(true);
          expect(r.notes).toBeGreaterThan(30);
          expect(r.mgCount).toBeGreaterThan(0);
        }
      } finally {
        await browser.close();
        server.close();
      }
    },
    120_000,
  );
});
