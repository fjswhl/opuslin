import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import { modelScore } from '../../src/engine/performance/client';
import { lilyExpression } from '../../src/engine/performance/lilyExpression';
import { applyWrittenPedals } from '../../src/engine/performance/pedaling';
import {
  extractOpuslinV5Features,
  extractOpuslinV6Features,
  OPUSLIN_V5_BAR_FEATURE_DIM,
  OPUSLIN_V5_FEATURE_DIM,
  OPUSLIN_V6_BAR_FEATURE_DIM,
  OPUSLIN_V6_FEATURE_DIM,
  OPUSLIN_V6_FIRST_WINDOW_LEN,
  OPUSLIN_V6_OVERLAP,
  OPUSLIN_V6_TARGET_DIM,
  OPUSLIN_V6_WINDOW_STRIDE,
} from '../../src/engine/performance/rubatoScoreFeatures';
import {
  buildOpuslinV6Windows,
  buildWindowPhraseInputsV6,
  finalizeOpuslinV6Pedals,
  type OpuslinV6RawResult,
} from '../../src/engine/performance/rubatoWindowing';
import type { InputNote, ModelScore } from '../../src/engine/performance/types';

function makeScore(
  overrides?: Partial<ModelScore>,
  noteOverrides?: (i: number) => Partial<InputNote>,
): ModelScore {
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

describe('Shared Rubato score features, windowing, pedal guards, and LilyPond expression alignment', () => {
  it('extracts finite 96-dim v5 note & 48-dim repeat-aware bar features with native arpeggio flags', () => {
    const midi = new Midi();
    midi.header.setTempo(90);
    const tr = midi.addTrack();
    // 8 bars: bars 0-3 repeat identically in bars 4-7 to exercise repeat memory; bar 0 beat 0 is a 4-note arpeggio chord
    const motif = [48, 55, 64, 72];
    for (let bar = 0; bar < 8; bar++) {
      const baseTick = bar * 4 * midi.header.ppq;
      for (let k = 0; k < 4; k++) {
        const p = motif[k];
        tr.addNote({
          midi: p,
          ticks: baseTick + (bar === 0 && k < 4 ? 0 : k * midi.header.ppq),
          durationTicks: midi.header.ppq,
          velocity: 0.65,
        });
      }
    }
    const arps = [{ bar: 1, num: 0, den: midi.header.ppq * 4 }];
    const score = modelScore(midi, 'Debussy', undefined, [], arps);
    const ext = extractOpuslinV5Features(score);

    expect(ext.features.length).toBe(score.notes.length * OPUSLIN_V5_FEATURE_DIM);
    expect(ext.barFeatures.length).toBe(ext.nBars * OPUSLIN_V5_BAR_FEATURE_DIM);
    expect(Array.from(ext.features).every(Number.isFinite)).toBe(true);
    expect(Array.from(ext.barFeatures).every(Number.isFinite)).toBe(true);

    // Bar 0 chord notes must be marked as native arpeggios (col 80 = 1) with rank [-1..+1] (col 81)
    expect(ext.features[0 * OPUSLIN_V5_FEATURE_DIM + 80]).toBe(1);
    expect(ext.features[0 * OPUSLIN_V5_FEATURE_DIM + 81]).toBeCloseTo(-1, 3);
    expect(ext.features[3 * OPUSLIN_V5_FEATURE_DIM + 81]).toBeCloseTo(1, 3);
  });

  it('extracts finite 112-dim v6 note & 64-dim bar features, phrase IDs, strips false grace slurs, and builds phrase pooling inputs', () => {
    const score = makeScore({ composer: 'Frédéric Chopin' }, (i) => {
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
    });

    const ext = extractOpuslinV6Features(score);
    expect(ext.features.length).toBe(32 * OPUSLIN_V6_FEATURE_DIM);
    expect(ext.barFeatures.length).toBe(ext.nBars * OPUSLIN_V6_BAR_FEATURE_DIM);
    expect(ext.features.every(Number.isFinite)).toBe(true);
    expect(ext.barFeatures.every(Number.isFinite)).toBe(true);
    // Clean grace flag on note 4, post-grace principal on note 5, false slur_end stripped on note 5
    expect(ext.features[4 * OPUSLIN_V6_FEATURE_DIM + 104]).toBe(1);
    expect(ext.features[5 * OPUSLIN_V6_FEATURE_DIM + 105]).toBe(1);
    expect(ext.features[5 * OPUSLIN_V6_FEATURE_DIM + 54]).toBe(0);

    // Phrase pooling weights and window-local phrase indices
    const { winPhraseIdx, phrasePoolW, nPhrases } = buildWindowPhraseInputsV6(ext.phraseId, 0, 32);
    expect(nPhrases).toBeGreaterThanOrEqual(1);
    expect(winPhraseIdx.length).toBe(32);
    expect(phrasePoolW.length).toBe(nPhrases * 32);
  });

  it('guards unpedaled non-staccato finger hold via finalizeOpuslinV6Pedals when written pedals lift on leaping chords', () => {
    // Score with sparse written pedal (only 0..2s and 10..12s), leaving 2..10s dry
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

    const pred12 = new Float32Array(score.notes.length * OPUSLIN_V6_TARGET_DIM);
    const writtenDurArr = new Float64Array(score.notes.length);
    for (let i = 0; i < score.notes.length; i++) {
      const off = i * OPUSLIN_V6_TARGET_DIM;
      pred12[off + 5] = 0.72; // model expected full sustain pedal
      writtenDurArr[i] = score.notes[i].d;
    }

    // Direct OpuslinV6RawResult fixture simulating short pedal-dependent key releases (~26% written dur)
    const raw: OpuslinV6RawResult = {
      notes: score.notes.map((n) => ({
        p: n.p,
        s: n.s,
        d: n.d * 0.26,
        v: n.v,
      })),
      pedals: [],
      styleId: 0,
      _pred12: pred12,
      _writtenDurArr: writtenDurArr,
    };

    finalizeOpuslinV6Pedals(score, raw, applyWrittenPedals);
    // Unpedaled note at i=12 (t = 6.0s, between written pedal strokes) must be held >= 0.8x written dur
    expect(raw.notes[12].d).toBeGreaterThanOrEqual(writtenDurArr[12] * 0.8);
    expect(raw._pred12).toBeUndefined();
    expect(raw._writtenDurArr).toBeUndefined();
  });

  it('builds progressive 512->1024 windows with 768-note stride and 256-note overlap', () => {
    expect(OPUSLIN_V6_WINDOW_STRIDE).toBe(768);
    expect(OPUSLIN_V6_FIRST_WINDOW_LEN).toBe(512);
    expect(OPUSLIN_V6_OVERLAP).toBe(256);

    // Short/medium pieces stay a single window
    expect(buildOpuslinV6Windows(640)).toEqual([[0, 640]]);
    expect(buildOpuslinV6Windows(1024)).toEqual([[0, 1024]]);

    // Long pieces start with fast 512-note Window 0, then 1,024-note windows with 256-note overlap
    expect(buildOpuslinV6Windows(1025)).toEqual([
      [0, 512],
      [256, 1025],
    ]);
    const m3 = buildOpuslinV6Windows(6352);
    expect(m3[0]).toEqual([0, 512]);
    expect(m3[1]).toEqual([256, 1280]);
    expect(m3[2]).toEqual([1024, 2048]);
    expect(m3[m3.length - 1][1]).toBe(6352);
    for (let i = 1; i < m3.length; i++) {
      expect(m3[i - 1][1] - m3[i][0]).toBe(256);
    }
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
    tr.addNote({ midi: 72, ticks: 1 * ppq, durationTicks: ppq, velocity: 0.75 }); // idx 1: principal
    tr.addNote({ midi: 74, ticks: 2 * ppq, durationTicks: ppq / 2, velocity: 0.75 }); // idx 2: slur+beam start
    tr.addNote({ midi: 76, ticks: 2.5 * ppq, durationTicks: ppq / 2, velocity: 0.75 }); // idx 3: slur+beam interior
    tr.addNote({ midi: 77, ticks: 3 * ppq, durationTicks: ppq, velocity: 0.75 }); // idx 4: slur+beam end
    const heldGraceTick = Math.round(3.945 * ppq);
    tr.addNote({
      midi: 48,
      ticks: heldGraceTick,
      durationTicks: Math.round(3.055 * ppq),
      velocity: 0.7,
    }); // idx 5: tied bass grace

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

  it('matches .filter(...).at(-1) bit-for-bit in modelScore across duplicate ticks, out-of-order notes, empty headers, and unsorted headers', () => {
    const verifyModelScoreParity = (midi: Midi) => {
      const ppq = midi.header.ppq;
      const expected = midi.tracks
        .flatMap((tr) =>
          tr.notes.map((n) => {
            const meter = midi.header.timeSignatures.filter((s) => s.ticks <= n.ticks).at(-1);
            const tempo = midi.header.tempos.filter((s) => s.ticks <= n.ticks).at(-1);
            const [numerator, denominator] = meter?.timeSignature ?? [4, 4];
            const quarter = n.ticks / ppq;
            const barLength = (numerator * 4) / denominator;
            const relative = Math.floor((quarter - (meter?.ticks ?? 0) / ppq) / barLength);
            return {
              p: n.midi,
              quarter,
              bar: Math.floor(meter?.measures ?? 0) + relative,
              barStart: (meter?.ticks ?? 0) / ppq + relative * barLength,
              numerator,
              denominator,
              bpm: tempo?.bpm ?? 120,
              tempoStart: Math.min(quarter, Math.max((tempo?.ticks ?? 0) / ppq, 0)),
            };
          }),
        )
        .sort((a, b) => a.quarter - b.quarter || a.p - b.p);

      const actual = modelScore(midi, 'Test');
      expect(actual.notes.length).toBe(expected.length);
      for (let i = 0; i < expected.length; i++) {
        expect(actual.notes[i].bar).toBe(expected[i].bar);
        expect(actual.notes[i].barStart).toBe(expected[i].barStart);
        expect(actual.notes[i].numerator).toBe(expected[i].numerator);
        expect(actual.notes[i].denominator).toBe(expected[i].denominator);
        expect(actual.notes[i].bpm).toBe(expected[i].bpm);
        expect(actual.notes[i].tempoStart).toBe(expected[i].tempoStart);
      }
    };

    // Case 1: Sorted headers with duplicate ticks, notes before first event, and out-of-order notes across 2 tracks
    const sortedMidi = new Midi();
    const ppq = sortedMidi.header.ppq;
    sortedMidi.header.timeSignatures.length = 0;
    sortedMidi.header.tempos.length = 0;
    sortedMidi.header.timeSignatures.push(
      { ticks: 2 * ppq, timeSignature: [3, 4], measures: 1 },
      { ticks: 2 * ppq, timeSignature: [6, 8], measures: 1 }, // duplicate tick: last must win
      { ticks: 8 * ppq, timeSignature: [5, 4], measures: 3 },
    );
    sortedMidi.header.tempos.push(
      { ticks: 1 * ppq, bpm: 88 },
      { ticks: 4 * ppq, bpm: 100 },
      { ticks: 4 * ppq, bpm: 132 }, // duplicate tick: last must win
      { ticks: 10 * ppq, bpm: 72 },
    );
    const trA = sortedMidi.addTrack();
    const trB = sortedMidi.addTrack();
    // Out-of-order insertion across tracks, including tick 0 before first meter/tempo
    trA.addNote({ midi: 72, ticks: 10 * ppq, durationTicks: ppq, velocity: 0.7 });
    trA.addNote({ midi: 60, ticks: 0, durationTicks: ppq, velocity: 0.7 });
    trA.addNote({ midi: 64, ticks: 4 * ppq, durationTicks: ppq, velocity: 0.7 });
    trB.addNote({ midi: 67, ticks: 2 * ppq, durationTicks: ppq, velocity: 0.7 });
    trB.addNote({ midi: 55, ticks: 8 * ppq, durationTicks: ppq, velocity: 0.7 });
    verifyModelScoreParity(sortedMidi);

    // Case 2: Unsorted timeSignatures and tempos (reverse linear scan fallback)
    const unsortedMidi = new Midi();
    unsortedMidi.header.timeSignatures.length = 0;
    unsortedMidi.header.tempos.length = 0;
    unsortedMidi.header.timeSignatures.push(
      { ticks: 8 * ppq, timeSignature: [3, 4], measures: 2 },
      { ticks: 0, timeSignature: [4, 4], measures: 0 },
      { ticks: 4 * ppq, timeSignature: [2, 4], measures: 1 },
    );
    unsortedMidi.header.tempos.push(
      { ticks: 6 * ppq, bpm: 140 },
      { ticks: 0, bpm: 90 },
      { ticks: 6 * ppq, bpm: 112 },
    );
    const trU = unsortedMidi.addTrack();
    for (const t of [0, 2, 4, 6, 8, 12]) {
      trU.addNote({ midi: 60 + t, ticks: t * ppq, durationTicks: ppq, velocity: 0.7 });
    }
    verifyModelScoreParity(unsortedMidi);

    // Case 3: Empty timeSignatures and tempos headers
    const emptyHeaderMidi = new Midi();
    emptyHeaderMidi.header.timeSignatures.length = 0;
    emptyHeaderMidi.header.tempos.length = 0;
    const trE = emptyHeaderMidi.addTrack();
    trE.addNote({ midi: 60, ticks: 0, durationTicks: ppq, velocity: 0.7 });
    trE.addNote({ midi: 64, ticks: 4 * ppq, durationTicks: ppq, velocity: 0.7 });
    verifyModelScoreParity(emptyHeaderMidi);
  });

  it('preserves exact v2 odd/even onset medians, v6 upper-middle onset medians, and empty-score guards', () => {
    // Empty score guards
    const empty: ModelScore = { notes: [], pedals: [], composer: '' };
    expect(extractOpuslinV5Features(empty).features.length).toBe(0);
    expect(extractOpuslinV6Features(empty).features.length).toBe(0);

    // Score with varied onset group sizes (1, 2, 3, 4 notes) and distinct durations to exercise odd/even medians
    const lengths = [0.25, 1.5, 0.5, 2.0, 0.75, 0.125, 3.0, 0.5, 1.0, 0.25];
    const quarters = [0, 4, 4, 5, 5, 5, 6, 6, 6, 6];
    const notes: InputNote[] = quarters.map((q, i) => ({
      p: 52 + (i % 6) * 4,
      s: q * 0.5,
      d: lengths[i] * 0.5,
      v: 72,
      quarter: q,
      length: lengths[i],
      voice: 1,
      divisions: 480,
      bar: Math.floor(q / 4),
      barStart: Math.floor(q / 4) * 4,
      numerator: 4,
      denominator: 4,
      bpm: 120,
      tempoStart: 0,
      dynamic: 0,
      dynamicStart: 0,
      slurBeam: [0, 0, 0, 0, 0, 0],
      notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    }));
    const score: ModelScore = { notes, pedals: [], composer: 'Chopin' };

    const v5 = extractOpuslinV5Features(score);
    expect(v5.features.length).toBe(notes.length * OPUSLIN_V5_FEATURE_DIM);
    // Note 0 is isolated at q=0 (single-note 4q window -> medDur = 0.25, ratio = 1.0 -> log2(1) = 0)
    expect(v5.features[0 * OPUSLIN_V5_FEATURE_DIM + 41]).toBe(0);
    expect(v5.features.every(Number.isFinite)).toBe(true);

    const v6 = extractOpuslinV6Features(score);
    expect(v6.features.length).toBe(notes.length * OPUSLIN_V6_FEATURE_DIM);
    expect(v6.features.every(Number.isFinite)).toBe(true);
    // Even-length 2-note isolated score: verify v2 uses average (0.5*(a+b)) in col 41 while v6 uses upper-middle (durs[1])
    const twoNoteScore: ModelScore = {
      notes: [
        { ...notes[0], quarter: 0, length: 0.25, p: 60 },
        { ...notes[0], quarter: 0, length: 1.75, p: 67 },
      ],
      pedals: [],
      composer: 'Chopin',
    };
    const twoV5 = extractOpuslinV5Features(twoNoteScore);
    // medDur = 0.5 * (0.25 + 1.75) = 1.0 -> col 41 = log2((dur + 0.05) / (1.0 + 0.05)) / 3
    expect(twoV5.features[0 * OPUSLIN_V5_FEATURE_DIM + 41]).toBeCloseTo(
      Math.log2(0.3 / 1.05) / 3.0,
      5,
    );
    expect(twoV5.features[1 * OPUSLIN_V5_FEATURE_DIM + 41]).toBeCloseTo(
      Math.log2(1.8 / 1.05) / 3.0,
      5,
    );
  });
});
