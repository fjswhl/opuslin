import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import { modelScore } from '../../src/engine/performance/client';
import { lilyExpression } from '../../src/engine/performance/lilyExpression';
import {
  buildDualBand2DRoPE,
  buildMusicalGraphEdgesV6,
  buildOpuslinV6Windows,
  buildStreamingPartialPred12,
  buildWindowPhraseInputsV6,
  commitStreamingWindowPred12,
  decodeOpuslinV6Performance,
  extractOpuslinV6Features,
  finalizeOpuslinV6Pedals,
  getStyleLatentV6,
  OPUSLIN_V6_BAR_FEATURE_DIM,
  OPUSLIN_V6_BAR_TARGET_DIM,
  OPUSLIN_V6_FEATURE_DIM,
  OPUSLIN_V6_FIRST_WINDOW_LEN,
  OPUSLIN_V6_OVERLAP,
  OPUSLIN_V6_STYLE_DIM,
  OPUSLIN_V6_TARGET_DIM,
  OPUSLIN_V6_WINDOW_STRIDE,
} from '../../src/engine/performance/opuslinPerformerV6';
import { createArenaLayoutV6 } from '../../src/engine/performance/rubatoWebGpuV6';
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

  it('uses 768-note stride with 256-note overlap and builds finite streaming partial predictions', () => {
    expect(OPUSLIN_V6_WINDOW_STRIDE).toBe(768);

    const n = 16;
    const ready = 8;
    const nBars = 4;
    const T = OPUSLIN_V6_TARGET_DIM;
    const accum = new Float32Array(n * T);
    const weightSum = new Float32Array(n);
    for (let i = 0; i < ready; i++) {
      weightSum[i] = 2;
      for (let c = 0; c < T; c++) accum[i * T + c] = (i * 0.1 + c * 0.01) * 2;
    }
    const noteBarIdx = new Int16Array(n);
    for (let i = 0; i < n; i++) noteBarIdx[i] = Math.floor(i / 4);
    const macroPlan = new Float32Array(nBars * OPUSLIN_V6_BAR_TARGET_DIM);
    for (let b = 0; b < nBars; b++) {
      const mOff = b * OPUSLIN_V6_BAR_TARGET_DIM;
      macroPlan[mOff + 0] = -0.25 + b * 0.15; // bar velocity
      macroPlan[mOff + 1] = 0.05 * b; // bar log-tempo
      macroPlan[mOff + 2] = 0.65; // bar pedal hold
    }

    const partial = buildStreamingPartialPred12(accum, weightSum, ready, n, macroPlan, noteBarIdx, nBars);
    expect(partial.length).toBe(n * T);
    expect(partial.every(Number.isFinite)).toBe(true);
    // Finalized prefix [0, ready) is preserved verbatim (accum / weightSum)
    for (let i = 0; i < ready; i++) {
      for (let c = 0; c < T; c++) {
        expect(partial[i * T + c]).toBeCloseTo(i * 0.1 + c * 0.01, 5);
      }
    }
    // Tail [ready, n) uses Level-1 Bar Macro velocity/tempo/pedal + neutral catch delay 0.5
    expect(partial[12 * T + 0]).toBeCloseTo(-0.25 + 3 * 0.15, 5);
    expect(partial[12 * T + 1]).toBeCloseTo(0.15, 5);
    expect(partial[12 * T + 5]).toBeCloseTo(0.65, 5);
    expect(partial[12 * T + 8]).toBeCloseTo(0.5, 5);

    // Without macroPlan, falls back cleanly to last finalized note's velocity & tempo
    const fallback = buildStreamingPartialPred12(accum, weightSum, ready, n, null, noteBarIdx, 0);
    expect(fallback.every(Number.isFinite)).toBe(true);
    expect(fallback[10 * T + 0]).toBeCloseTo(partial[(ready - 1) * T + 0], 5);
    expect(fallback[10 * T + 1]).toBeCloseTo(partial[(ready - 1) * T + 1], 5);
    expect(fallback[10 * T + 8]).toBeCloseTo(0.5, 5);
  });

  it('builds progressive 512->1024 windows, locks committed prefixes, and halves mobile WebGPU arena VRAM', () => {
    expect(OPUSLIN_V6_FIRST_WINDOW_LEN).toBe(512);
    expect(OPUSLIN_V6_OVERLAP).toBe(256);

    // Short/medium pieces stay a single window
    expect(buildOpuslinV6Windows(640)).toEqual([[0, 640]]);
    expect(buildOpuslinV6Windows(1024)).toEqual([[0, 1024]]);

    // Long pieces start with fast 512-note Window 0, then 1,024-note windows with >= 256-note overlap
    expect(buildOpuslinV6Windows(1025)).toEqual([[0, 512], [256, 1025]]);
    const m3 = buildOpuslinV6Windows(6352);
    expect(m3[0]).toEqual([0, 512]);
    expect(m3[1]).toEqual([256, 1280]);
    expect(m3[2]).toEqual([1024, 2048]);
    expect(m3[m3.length - 1][1]).toBe(6352);
    for (let i = 1; i < m3.length; i++) {
      expect(m3[i - 1][1] - m3[i][0]).toBe(256);
    }

    // Streaming window commit locks [0, start) untouched and smoothly blends [start, start + ovLen)
    const T = OPUSLIN_V6_TARGET_DIM;
    const committed = new Float32Array(12 * T);
    const weightSum = new Float32Array(12);
    const w0 = new Float32Array(6 * T).fill(1.0);
    const w1 = new Float32Array(8 * T).fill(3.0);
    commitStreamingWindowPred12(committed, weightSum, w0, 0, 6, 0);
    commitStreamingWindowPred12(committed, weightSum, w1, 4, 8, 2);
    // [0, 4) strictly untouched
    expect(committed[0 * T]).toBe(1.0);
    expect(committed[3 * T]).toBe(1.0);
    // Overlap [4, 6): start=1.0 (alpha=0), end=3.0 (alpha=1)
    expect(committed[4 * T]).toBeCloseTo(1.0, 5);
    expect(committed[5 * T]).toBeCloseTo(3.0, 5);
    // Tail [6, 12) = 3.0
    expect(committed[11 * T]).toBeCloseTo(3.0, 5);
    expect(weightSum[11]).toBe(1.0);

    // Mobile WebGPU compact arena (maxBatch=2) cuts ~26 MiB of activation VRAM vs desktop (maxBatch=4)
    const desktop = createArenaLayoutV6(4);
    const mobile = createArenaLayoutV6(2);
    expect(desktop.ACT_TOTAL_F32 * 4).toBeLessThan(72 * 1024 * 1024);
    expect(mobile.ACT_TOTAL_F32 * 4).toBeLessThan(44 * 1024 * 1024);
    expect(mobile.ACT_TOTAL_F32).toBeLessThan(desktop.ACT_TOTAL_F32 * 0.68);
  });

  it('aligns LilyPond short grace notes and interior slurs/beams with OpuslinRubato v6 features', () => {
    const midi = new Midi();
    midi.header.setTempo(100);
    midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] });
    midi.header.update();
    const ppq = midi.header.ppq; // 480
    const tr = midi.addTrack();

    // 1) Eighth-note LilyPond acciaccatura (9/40 * 0.5 = 0.1125 quarter) slurred into principal C5,
    //    followed by a 3-note slurred & beamed run, and a tied/held bass grace note (3.05 quarters).
    const graceTick = Math.round(0.8875 * ppq);
    const graceDur = Math.round(0.1125 * ppq);
    tr.addNote({ midi: 74, ticks: graceTick, durationTicks: graceDur, velocity: 0.7 }); // idx 0: short grace
    tr.addNote({ midi: 72, ticks: 1 * ppq, durationTicks: ppq, velocity: 0.75 });       // idx 1: principal
    tr.addNote({ midi: 74, ticks: 2 * ppq, durationTicks: ppq / 2, velocity: 0.75 });   // idx 2: slur+beam start
    tr.addNote({ midi: 76, ticks: 2.5 * ppq, durationTicks: ppq / 2, velocity: 0.75 }); // idx 3: slur+beam interior
    tr.addNote({ midi: 77, ticks: 3 * ppq, durationTicks: ppq, velocity: 0.75 });       // idx 4: slur+beam end
    const heldGraceTick = Math.round(3.945 * ppq);
    tr.addNote({ midi: 48, ticks: heldGraceTick, durationTicks: Math.round(3.055 * ppq), velocity: 0.7 }); // idx 5: tied bass grace

    const mom = (ticks: number) => ticks / (ppq * 4);
    const exprText = [
      `${mom(graceTick)}\t1\t1\tn\t74\tgrace,s`,
      `${mom(1 * ppq)}\t1\t1\tn\t72\tS`,
      `${mom(2 * ppq)}\t1\t1\tn\t74\ts,b`,
      `${mom(2.5 * ppq)}\t1\t1\tn\t76\t`,
      `${mom(3 * ppq)}\t1\t1\tn\t77\tS,B`,
      `${mom(heldGraceTick)}\t1\t2\tn\t48\tgrace`,
      `${mom(4 * ppq)}\t1\t2\tn\t48\t`,
    ].join('\n');

    const marks = lilyExpression(midi, '\\tempo 4 = 100', exprText);
    const score = modelScore(midi, 'Frédéric Chopin', marks);

    // Short LilyPond grace gets notation[8] = 1; tied/held bass grace does NOT
    expect(score.notes[0].notation[8]).toBe(1);
    expect(score.notes[0].graceOrder).toBe(-1);
    expect(score.notes[1].afterGrace).toBe(true);
    expect(score.notes[5].notation[8]).toBe(0);

    // Interior slur & beam flags are populated by completePhrases
    expect(score.notes[3].slurBeam[1]).toBe(1);
    expect(score.notes[3].slurBeam[4]).toBe(1);

    // OpuslinRubato v6 recognizes the 0.1125-quarter acciaccatura and strips the false grace slur_end on note 1
    const ext = extractOpuslinV6Features(score);
    expect(ext.features[0 * OPUSLIN_V6_FEATURE_DIM + 104]).toBe(1);
    expect(ext.features[1 * OPUSLIN_V6_FEATURE_DIM + 105]).toBe(1);
    expect(ext.features[1 * OPUSLIN_V6_FEATURE_DIM + 54]).toBe(0);
    expect(ext.features[5 * OPUSLIN_V6_FEATURE_DIM + 104]).toBe(0);
  });
});
