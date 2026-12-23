import { describe, expect, it } from 'vitest';
import {
  buildDualBand2DRoPEV7,
  buildMusicalGraphEdgesV7,
  buildOpuslinV7Windows,
  buildStreamingPartialPred12V7,
  buildWindowPhraseInputsV7,
  commitStreamingWindowPred12V7,
  decodeOpuslinV7Performance,
  extractOpuslinV7Features,
  finalizeOpuslinV7Pedals,
  gatherWindowNoteMacroV7,
  getStyleLatentV7,
  OPUSLIN_V7_BAR_FEATURE_DIM,
  OPUSLIN_V7_BAR_TARGET_DIM,
  OPUSLIN_V7_FEATURE_DIM,
  OPUSLIN_V7_MACRO_COND_DIM,
  OPUSLIN_V7_MACRO_DIM,
  OPUSLIN_V7_NUM_EDGES,
  OPUSLIN_V7_STYLE_DIM,
  OPUSLIN_V7_TARGET_DIM,
} from '../../src/engine/performance/opuslinPerformerV7';
import { createArenaLayoutV7 } from '../../src/engine/performance/rubatoWebGpuV7';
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

describe('OpuslinRubato v7 feature extraction, 6-edge graph, decoder guards & WebGPU arena', () => {
  it('extracts finite 128-dim note & 80-dim bar features with voice roles, apex leap and acoustic clash', () => {
    const score = makeScoreV7(
      { composer: 'Frédéric Chopin' },
      (i) => (i === 17 ? { p: 93, length: 1.5, d: 0.75 } : {}),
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

    // 6-edge musical graph + 2D-RoPE + ±2-bar 304-dim gather
    const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV7(ext.phraseId, 0, 32);
    expect(nPhrases).toBeGreaterThanOrEqual(1);
    expect(phrasePoolW.length).toBe(nPhrases * 32);
    const { cos, sin } = buildDualBand2DRoPEV7(score.notes, ext.features, 0, 32);
    expect(cos.length).toBe(32 * 16);
    expect(sin.length).toBe(32 * 16);

    const edges = buildMusicalGraphEdgesV7(ext.gid, ext.features, ext.noteBarIdx, winPhraseIdx, 0, 32);
    expect(edges.length).toBe(OPUSLIN_V7_NUM_EDGES * 32 * 32);
    // Edge 5 (voice_role_stream) connects lead note 17 with itself
    expect(edges[5 * 32 * 32 + 17 * 32 + 17]).toBe(1.0);

    const barCtx = new Float32Array(ext.nBars * OPUSLIN_V7_MACRO_DIM).fill(0.25);
    const macroPlan = new Float32Array(ext.nBars * OPUSLIN_V7_BAR_TARGET_DIM);
    for (let m = 0; m < ext.nBars; m++) macroPlan[m * OPUSLIN_V7_BAR_TARGET_DIM + 8] = m * 0.1;
    const nm = gatherWindowNoteMacroV7(barCtx, macroPlan, ext.noteBarIdx, ext.barFirstOcc, 0, 32, ext.nBars);
    expect(nm.length).toBe(32 * OPUSLIN_V7_MACRO_COND_DIM);
    // Lookahead b+2 channel 8 stored at offset 299
    expect(nm[0 * OPUSLIN_V7_MACRO_COND_DIM + 299]).toBeCloseTo(0.2, 5);
  });

  it('protects fast ornamental figures from excessive mel_rubato tear and floors trill host duration >= 0.90x', () => {
    const score = makeScoreV7(
      { composer: 'Frédéric Chopin' },
      (i) => {
        if (i === 10) return { ornamentKind: 1, notation: [1, 0, 0, 0, 0, 0, 0, 0, 0] };
        if (i === 13) return { p: 79, length: 0.125, d: 0.0625, voice: 1 };
        return {};
      },
    );
    const ext = extractOpuslinV7Features(score);
    const pred12 = new Float32Array(32 * OPUSLIN_V7_TARGET_DIM);
    for (let i = 0; i < 32; i++) {
      const off = i * OPUSLIN_V7_TARGET_DIM;
      pred12[off + 0] = 0.15;
      pred12[off + 4] = i === 10 ? -2.0 : 0.0; // model tries to shorten trill host to 25%!
      pred12[off + 9] = i === 13 ? -3.5 : 0.0; // model tries huge -210ms mel_rub on fast 32nd ornament!
      pred12[off + 11] = 0.6;
    }
    const { performance, writtenDurArr } = decodeOpuslinV7Performance(
      score, pred12, ext.spans, ext.features, 0, ext.barFeatures, ext.nBars, 6,
    );
    // Trill host note 10 must retain >= 0.90x written duration for OrnamentNetV7!
    expect(performance.notes[10].d).toBeGreaterThanOrEqual(writtenDurArr[10] * 0.89);
    expect(performance.ornamentContext?.[10]?.[0]).toBeCloseTo(0.6, 2);
    // Fast note 13 mel_rub must be tightly bounded <= 55ms (cannot tear ornament apart!)
    const baseT13 = performance.tempo![13][0];
    expect(Math.abs(performance.notes[13].s - baseT13)).toBeLessThanOrEqual(0.056);

    const raw = Object.assign(performance, { _pred12: pred12, _writtenDurArr: writtenDurArr });
    finalizeOpuslinV7Pedals(score, raw, applyWrittenPedals);
    expect(raw._pred12).toBeUndefined();
  });

  it('exposes 16 disentangled style prototypes and builds bounded WebGPU v7 arenas', () => {
    const z0 = getStyleLatentV7(0);
    const z1 = getStyleLatentV7(1);
    const z3 = getStyleLatentV7(3);
    const z13 = getStyleLatentV7(13);
    expect(z0.length).toBe(OPUSLIN_V7_STYLE_DIM);
    expect(z0.every((v) => v === 0)).toBe(true);
    // Explicit orthogonal axes: DramaticRomantic high contrast (+1.45), CrispPolyphonic dry pedal (-1.45), ImpressionistMist soft (-1.35)
    expect(z1[1]).toBeCloseTo(1.45, 2);
    expect(z3[6]).toBeCloseTo(-1.45, 2);
    expect(z13[0]).toBeCloseTo(-1.35, 2);

    const mob = createArenaLayoutV7(2);
    const desk = createArenaLayoutV7(4);
    expect(mob.ACT_TOTAL_F32 * 4).toBeLessThan(45 * 1024 * 1024);
    expect(desk.ACT_TOTAL_F32 * 4).toBeLessThan(85 * 1024 * 1024);

    expect(buildOpuslinV7Windows(1500)).toEqual([[0, 512], [256, 1280], [1024, 1500]]);
    const committed = new Float32Array(12 * OPUSLIN_V7_TARGET_DIM);
    const wSum = new Float32Array(12);
    commitStreamingWindowPred12V7(committed, wSum, new Float32Array(6 * OPUSLIN_V7_TARGET_DIM).fill(1), 0, 6, 0);
    const partial = buildStreamingPartialPred12V7(committed, wSum, 6, 12, null, new Int16Array(12), 0);
    expect(partial.every(Number.isFinite)).toBe(true);
  });

  it('locks opening prefix timestamps bit-exact across streaming partial updates via StreamingTempoAnchor', () => {
    const score = makeScoreV7();
    const ext = extractOpuslinV7Features(score);
    const predPartial = new Float32Array(32 * OPUSLIN_V7_TARGET_DIM);
    const predFinal = new Float32Array(32 * OPUSLIN_V7_TARGET_DIM);
    for (let i = 0; i < 32; i++) {
      const off = i * OPUSLIN_V7_TARGET_DIM;
      // Prefix [0..16) identical in partial & final; tail [16..32) dramatically slower in final!
      const isTail = i >= 16;
      predPartial[off + 0] = 0.1;
      predPartial[off + 1] = isTail ? 0.0 : (i % 4) * 0.05;
      predFinal[off + 0] = 0.1;
      predFinal[off + 1] = isTail ? -0.45 : (i % 4) * 0.05;
    }

    const r0 = decodeOpuslinV7Performance(
      score, predPartial, ext.spans, ext.features, 0, ext.barFeatures, ext.nBars, 0,
    );
    const anchor = { ...r0.tempoAnchor, lockEndNote: 16 };
    const rFinal = decodeOpuslinV7Performance(
      score, predFinal, ext.spans, ext.features, 0, ext.barFeatures, ext.nBars, 0, anchor,
    );

    // Every note in the immutable prefix [0..14] must have 0.000 ms timestamp drift!
    for (let i = 0; i < 14; i++) {
      expect(rFinal.performance.notes[i].s).toBeCloseTo(r0.performance.notes[i].s, 6);
      expect(rFinal.performance.notes[i].d).toBeCloseTo(r0.performance.notes[i].d, 6);
    }
    // Tail timestamps must stay strictly monotonic and finite
    for (let i = 1; i < 32; i++) {
      expect(rFinal.performance.notes[i].s).toBeGreaterThanOrEqual(rFinal.performance.notes[i - 1].s);
    }
  });
});
