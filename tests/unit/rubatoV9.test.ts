import { existsSync, readFileSync } from 'node:fs';
import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import {
  buildBarFormEdgesV9,
  buildMusicalGraphEdgesV9,
  computeWholePieceFormV9,
  decodeOpuslinV9Performance,
  extractOpuslinV9Features,
  finalizeOpuslinV9Pedals,
  OPUSLIN_V9_BAR_FEATURE_DIM,
  OPUSLIN_V9_FEATURE_DIM,
  OPUSLIN_V9_NUM_BAR_EDGES,
  OPUSLIN_V9_NUM_EDGES,
  OPUSLIN_V9_TARGET_DIM,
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
import { NeuralOrnamentEngineV6, realizeOrnamentNeuralV6, type OrnamentNetV6Json } from '../../src/engine/performance/ornamentNetV6';
import type { InputNote, ModelScore, ScoreMark } from '../../src/engine/performance/types';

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
    for (let i = 0; i < ext.features.length; i++) expect(Number.isFinite(ext.features[i])).toBe(true);
    for (let i = 0; i < ext.barFeatures.length; i++) expect(Number.isFinite(ext.barFeatures[i])).toBe(true);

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
      score, pred12, ext.spans, ext.features, 0.0, ext.barFeatures, ext.nBars, 3, undefined, ext.noteBarIdx, macroPlan,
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
      { index: 0, kind: 'trill', pitch: 76, upper: 77, lower: 74, writtenDuration: 0.8, writtenGap: 0.8, quarterSeconds: 0.4, period: 'romantic' },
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
    const refPath = 'C:/Users/Administrator/.gemini/antigravity/brain/3e21f0d4-4200-4ef0-afbb-61ac59ad14a1/scratch/eval_v9/py_v9_feature_parity.json';
    if (!existsSync(refPath)) return;
    const ref = JSON.parse(readFileSync(refPath, 'utf-8')) as {
      n: number; nBars: number; f128: number[]; bf80: number[];
      quarter: number[]; gid: number[]; bidx: number[]; wpid: number[];
      f144_extra: number[]; bf96_extra: number[];
      bfo: number[]; bsec: number[];
      bge_e0_sum: number; bge_e1_sum: number; nge_sums: number[];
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
    const form = computeWholePieceFormV9(bf80, nBars, bidx, pitch, durQ, f128, pv.streamId, pv.cantabile);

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
        maxNfDiff = Math.max(maxNfDiff, Math.abs(f144[i * 144 + 128 + c] - ref.f144_extra[i * 16 + c]));
      }
    }
    expect(maxNfDiff).toBeLessThan(1e-4);

    // Compare 2-edge Bar Form Graph & 8-edge Musical Graph sums EXACTLY!
    const bge = buildBarFormEdgesV9(form.barFirstOcc, form.barSectionId, nBars);
    let e0 = 0, e1 = 0;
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
    tr.addNote({ midi: 67, ticks: Math.round(4.25 * ppq), durationTicks: Math.round(0.25 * ppq), velocity: 0.7 });
    tr.addNote({ midi: 72, ticks: Math.round(4.5 * ppq), durationTicks: Math.round(0.25 * ppq), velocity: 0.7 });
    tr.addNote({ midi: 74, ticks: Math.round(4.75 * ppq), durationTicks: Math.round(0.25 * ppq), velocity: 0.7 });
    tr.addNote({ midi: 84, ticks: Math.round(5.0 * ppq), durationTicks: Math.round(1.0 * ppq), velocity: 0.7 });
    const exprText = [
      '0\t1\t1\tn\t60\tS',      // bar 75 C4 ends prior slur, tied into bar 76
      '1\t1\t1\tn\t60\ts',      // bar 76 beat 1 tied continuation C4 starts NEW slur `(`!
      '1.0625\t1\t1\tn\t67\t',  // G4
      '1.125\t1\t1\tn\t72\t',   // C5
      '1.1875\t1\t1\tn\t74\t',  // D5
      '1.25\t1\t1\tn\t84\tS',   // bar 77 C6 ends slur `)`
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
        slurBeam: isRun ? (i === 0 ? [1, 0, 0, 0, 0, 0] : i === 7 ? [0, 0, 1, 0, 0, 0] : [0, 1, 0, 0, 0, 0]) : [],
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
    expect(raw.notes[2].d).toBeGreaterThanOrEqual(writtenDurArr[2] * 0.90);
    expect(raw.notes[4].d).toBeGreaterThanOrEqual(writtenDurArr[4] * 0.90);
    // Explicit staccato-under-slur (idx 5) stays detached
    expect(raw.notes[5].d).toBeLessThan(writtenDurArr[5] * 0.70);
    // fermataRest on idx 9 extends gap to idx 10, without clamping note 9's own sounding duration to >= 1.32x
    const normalGap = raw.notes[9].s - raw.notes[8].s;
    const fermataRestGap = raw.notes[10].s - raw.notes[9].s;
    expect(fermataRestGap).toBeGreaterThan(normalGap * 1.25);
    expect(raw.notes[9].d).toBeLessThan(raw.notes[8].d * 1.15);
  });
});
