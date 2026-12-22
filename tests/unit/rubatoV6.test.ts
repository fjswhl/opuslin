import { describe, expect, it } from 'vitest';
import {
  buildDualBand2DRoPE,
  buildMusicalGraphEdgesV6,
  buildWindowPhraseInputsV6,
  decodeOpuslinV6Performance,
  extractOpuslinV6Features,
  finalizeOpuslinV6Pedals,
  getStyleLatentV6,
  OPUSLIN_V6_BAR_FEATURE_DIM,
  OPUSLIN_V6_FEATURE_DIM,
  OPUSLIN_V6_STYLE_DIM,
  OPUSLIN_V6_TARGET_DIM,
} from '../../src/engine/performance/opuslinPerformerV6';
import { applyWrittenPedals } from '../../src/engine/performance/pedaling';
import type { InputNote, ModelScore } from '../../src/engine/performance/types';

function makeScore(overrides?: Partial<ModelScore>, noteOverrides?: (i: number) => Partial<InputNote>): ModelScore {
  const notes: InputNote[] = Array.from({ length: 32 }, (_, i) => {
    const bar = Math.floor(i / 4);
    const quarter = i;
    const isLh = i % 2 === 0;
    const p = isLh ? 48 + (i % 4) * 2 : 72 + (i % 5);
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

describe('OpuslinRubato v6 feature extraction, graph/RoPE & true-physics decoder', () => {
  it('extracts finite 112-dim note & 64-dim bar features, phrase IDs, and strips false grace slurs', () => {
    const score = makeScore(
      { composer: 'Frédéric Chopin' },
      (i) => {
        if (i === 4) {
          return {
            quarter: 3.88,
            length: 0.12,
            s: 1.94,
            d: 0.06,
            p: 74,
            notation: [0, 0, 0, 0, 0, 0, 0, 0, 1],
            slurBeam: [1, 0, 0, 0, 0, 0],
          };
        }
        if (i === 5) {
          return {
            quarter: 4.0,
            length: 1.0,
            s: 2.0,
            d: 0.5,
            p: 72,
            slurBeam: [0, 0, 1, 0, 0, 0],
          };
        }
        return {};
      },
    );

    const ext = extractOpuslinV6Features(score);
    expect(ext.features.length).toBe(32 * OPUSLIN_V6_FEATURE_DIM);
    expect(ext.barFeatures.length).toBe(ext.nBars * OPUSLIN_V6_BAR_FEATURE_DIM);
    expect(ext.features.every(Number.isFinite)).toBe(true);
    expect(ext.barFeatures.every(Number.isFinite)).toBe(true);
    // Clean grace flag on note 4, post-grace principal on note 5, false slur_end stripped on note 5
    expect(ext.features[4 * OPUSLIN_V6_FEATURE_DIM + 104]).toBe(1);
    expect(ext.features[5 * OPUSLIN_V6_FEATURE_DIM + 105]).toBe(1);
    expect(ext.features[5 * OPUSLIN_V6_FEATURE_DIM + 54]).toBe(0);

    // 2D-RoPE, phrase pool weights, and 5-edge graph
    const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV6(ext.phraseId, 0, 32);
    expect(nPhrases).toBeGreaterThanOrEqual(1);
    expect(phrasePoolW.length).toBe(nPhrases * 32);
    const { cos, sin } = buildDualBand2DRoPE(score.notes, ext.features, 0, 32);
    expect(cos.length).toBe(32 * 16);
    expect(sin.length).toBe(32 * 16);
    const edges = buildMusicalGraphEdgesV6(ext.gid, ext.features, ext.noteBarIdx, winPhraseIdx, 0, 32);
    expect(edges.length).toBe(5 * 32 * 32);
  });

  it('guards unpedaled non-staccato finger hold when written pedals lift on leaping chords', () => {
    // Score with sparse written pedal (only 0..2s), leaving 2..16s dry
    const score = makeScore(
      {
        composer: 'Badarzewska',
        pedals: [
          { time: 0, value: 127, number: 64 },
          { time: 2.0, value: 0, number: 64 },
          { time: 10.0, value: 127, number: 64 },
          { time: 12.0, value: 0, number: 64 },
        ],
      },
      (i) => (i === 10 ? { ornamentKind: 1, notation: [1, 0, 0, 0, 0, 0, 0, 0, 0] } : {}),
    );
    const ext = extractOpuslinV6Features(score);
    const pred12 = new Float32Array(32 * OPUSLIN_V6_TARGET_DIM);
    for (let i = 0; i < 32; i++) {
      const off = i * OPUSLIN_V6_TARGET_DIM;
      pred12[off + 0] = 0.2;
      pred12[off + 4] = -1.9; // short pedal-dependent key release (~26% written dur)
      pred12[off + 5] = 0.72; // model expected full sustain pedal!
      pred12[off + 6] = i % 4 === 0 ? 0.9 : 0.05;
      pred12[off + 8] = 0.35; // ~49ms syncopated catch delay
      pred12[off + 11] = 0.55; // phrase tension
    }
    const { performance, writtenDurArr } = decodeOpuslinV6Performance(
      score,
      pred12,
      ext.spans,
      ext.features,
      0,
      ext.barFeatures,
      ext.nBars,
      0,
    );
    expect(performance.ornamentContext?.[10]?.[0]).toBeCloseTo(0.55, 2);

    const raw = Object.assign(performance, { _pred12: pred12, _writtenDurArr: writtenDurArr });
    finalizeOpuslinV6Pedals(score, raw, applyWrittenPedals);
    // Unpedaled note at i=12 (t ~ 6.5s, between written pedal strokes) must be held >= 0.78x written dur!
    expect(raw.notes[12].d).toBeGreaterThanOrEqual(writtenDurArr[12] * 0.8);
    expect(raw._pred12).toBeUndefined();
  });

  it('exposes 16 distinct style prototypes with balanced slot 0 at origin', () => {
    const z0 = getStyleLatentV6(0);
    const z1 = getStyleLatentV6(1);
    const z6 = getStyleLatentV6(6);
    expect(z0.length).toBe(OPUSLIN_V6_STYLE_DIM);
    expect(z0.every((v) => v === 0)).toBe(true);
    const dist16 = Math.hypot(...Array.from(z1, (v, i) => v - z6[i]));
    expect(dist16).toBeGreaterThan(1.0);
  });
});
