import { describe, expect, it } from 'vitest';
import {
  buildOpuslinV7Windows,
  buildStreamingPartialPred12V7,
  buildWindowPhraseInputsV7,
  commitStreamingWindowPred12V7,
  extractOpuslinV7Features,
  finalizeOpuslinV7Pedals,
  gatherWindowNoteMacroV7,
  OPUSLIN_V7_BAR_FEATURE_DIM,
  OPUSLIN_V7_BAR_TARGET_DIM,
  OPUSLIN_V7_FEATURE_DIM,
  OPUSLIN_V7_MACRO_COND_DIM,
  OPUSLIN_V7_MACRO_DIM,
  OPUSLIN_V7_TARGET_DIM,
  type OpuslinV7RawResult,
} from '../../src/engine/performance/opuslinPerformerV7';
import { applyWrittenPedals } from '../../src/engine/performance/pedaling';
import type { InputNote, ModelScore } from '../../src/engine/performance/types';

function makeScoreV7(
  overrides?: Partial<ModelScore>,
  noteOverrides?: (i: number) => Partial<InputNote>,
): ModelScore {
  const notes: InputNote[] = Array.from({ length: 32 }, (_, i) => {
    const bar = Math.floor(i / 4);
    const quarter = i;
    const isLh = i % 2 === 0;
    const p = isLh ? 48 + (i % 4) * 2 : 72 + (i % 5) * 2;
    const base: InputNote = {
      p,
      s: quarter * 0.5,
      d: 0.5,
      v: 72,
      quarter,
      length: 1.0,
      voice: isLh ? 2 : 1,
      divisions: 480,
      bar,
      barStart: bar * 4,
      numerator: 4,
      denominator: 4,
      bpm: 120,
      tempoStart: 0,
      dynamic: 0,
      dynamicStart: 0,
      slurBeam: [0, 0, 0, 0, 0, 0],
      notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    };
    return noteOverrides ? { ...base, ...noteOverrides(i) } : base;
  });
  return {
    notes,
    pedals: [],
    composer: 'Frédéric Chopin',
    ...overrides,
  };
}

describe('OpuslinRubato v7 shared feature extraction, windowing, streaming & pedal helpers', () => {
  it('extracts finite 128-dim note & 80-dim bar features with voice roles, apex leap and acoustic clash', () => {
    const score = makeScoreV7({ composer: 'Frédéric Chopin' }, (i) =>
      i === 17 ? { p: 93, length: 1.5, d: 0.75 } : {},
    );
    const ext = extractOpuslinV7Features(score);
    expect(ext.features.length).toBe(32 * OPUSLIN_V7_FEATURE_DIM);
    expect(ext.barFeatures.length).toBe(ext.nBars * OPUSLIN_V7_BAR_FEATURE_DIM);
    expect(ext.features.every(Number.isFinite)).toBe(true);
    expect(ext.barFeatures.every(Number.isFinite)).toBe(true);

    // High apex leap at note 17 (F6-like jump!) should trigger positive pitch_pct, leap_into_apex & voice_role=+1
    expect(ext.features[17 * OPUSLIN_V7_FEATURE_DIM + 112]).toBeGreaterThan(0.5);
    expect(ext.features[17 * OPUSLIN_V7_FEATURE_DIM + 114]).toBeGreaterThan(0.5);
    expect(ext.features[17 * OPUSLIN_V7_FEATURE_DIM + 118]).toBe(1.0);

    // Window phrase pooling + ±2-bar 304-dim gather
    const { phrasePoolW, nPhrases } = buildWindowPhraseInputsV7(ext.phraseId, 0, 32);
    expect(nPhrases).toBeGreaterThanOrEqual(1);
    expect(phrasePoolW.length).toBe(nPhrases * 32);

    const barCtx = new Float32Array(ext.nBars * OPUSLIN_V7_MACRO_DIM).fill(0.25);
    const macroPlan = new Float32Array(ext.nBars * OPUSLIN_V7_BAR_TARGET_DIM);
    for (let m = 0; m < ext.nBars; m++) macroPlan[m * OPUSLIN_V7_BAR_TARGET_DIM + 8] = m * 0.1;
    const nm = gatherWindowNoteMacroV7(
      barCtx,
      macroPlan,
      ext.noteBarIdx,
      ext.barFirstOcc,
      0,
      32,
      ext.nBars,
    );
    expect(nm.length).toBe(32 * OPUSLIN_V7_MACRO_COND_DIM);
    // Lookahead b+2 channel 8 stored at offset 299
    expect(nm[0 * OPUSLIN_V7_MACRO_COND_DIM + 299]).toBeCloseTo(0.2, 5);
  });

  it('builds progressive windows, blends streaming predictions, and finalizes written pedals', () => {
    expect(buildOpuslinV7Windows(1500)).toEqual([
      [0, 512],
      [256, 1280],
      [1024, 1500],
    ]);
    const committed = new Float32Array(12 * OPUSLIN_V7_TARGET_DIM);
    const wSum = new Float32Array(12);
    commitStreamingWindowPred12V7(
      committed,
      wSum,
      new Float32Array(6 * OPUSLIN_V7_TARGET_DIM).fill(1),
      0,
      6,
      0,
    );
    const partial = buildStreamingPartialPred12V7(
      committed,
      wSum,
      6,
      12,
      null,
      new Int16Array(12),
      0,
    );
    expect(partial.every(Number.isFinite)).toBe(true);

    const score = makeScoreV7();
    const pred12 = new Float32Array(score.notes.length * OPUSLIN_V7_TARGET_DIM);
    const writtenDurArr = Float64Array.from(score.notes, (nt) => nt.d);
    const raw: OpuslinV7RawResult = {
      notes: score.notes.map((nt) => ({ p: nt.p, s: nt.s, d: nt.d, v: nt.v })),
      pedals: [],
      _pred12: pred12,
      _writtenDurArr: writtenDurArr,
    };
    finalizeOpuslinV7Pedals(score, raw, applyWrittenPedals);
    expect(raw._pred12).toBeUndefined();
    expect(raw._writtenDurArr).toBeUndefined();
  });
});
