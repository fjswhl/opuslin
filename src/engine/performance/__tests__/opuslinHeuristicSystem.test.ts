/**
 * Opuslin Heuristic System (HS) Regression Suite
 *
 * Implements the HS "Absorb feedback + Regression Lock + Compress history" architecture:
 *   - Every verified musical listening failure from real piano repertoire is locked here
 *     against real bundled catalog scores (`chopin_op9_2`, `clair_de_lune`, `op25_no1`)
 *     and realistic concert fixtures so no future change can silently regress them.
 *   - Exercises ALL 5 integrated pure-TS HL engines end-to-end through Opuslin's
 *     production runtime (`opuslinPerformerV12`, `ornamentNetV6`, `pedaling`,
 *     `midiHandSplit`, `midiToMusicXml`) and verifies zero NaN/Inf/out-of-range outputs.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Midi } from '@tonejs/midi';
import { afterEach, describe, expect, it } from 'vitest';

import type { RawArpeggioAnnotation, SimpleNote } from '@/engine/arpeggio';
import { splitPianoHandsHl } from '@/engine/hlMidiHandSplit';
import { quantizeExpressiveMidiHl } from '@/engine/hlMidiQuantizer';
import { splitSingleTrackPianoMidi } from '@/engine/midiHandSplit';
import { convertMidiToMusicXml } from '@/engine/midiToMusicXml';
import {
  playOrnaments,
  readLilyOrnaments,
  registerNeuralOrnamentRealizer,
  type ScoreOrnament,
} from '@/engine/ornaments';
import { modelScore } from '@/engine/performance/client';
import { scoreCandidatesHlCritic } from '@/engine/performance/hlCritic';
import { lilyExpression } from '@/engine/performance/lilyExpression';
import {
  HL_ORNAMENT_TAG_DIM,
  populateOrnamentNeighborCtx,
  predictHlArpeggioRoll,
  predictHlOrnament,
} from '@/engine/performance/hlOrnaments';
import {
  inferHlPedalEra,
  predictHlPedalPure,
  refinePedalWithHlHybrid,
} from '@/engine/performance/hlPedal';
import {
  blendHlWithOrv12Tempo,
  extractHlTempoBioStats,
  predictHlTempoFull,
} from '@/engine/performance/hlTempoCalibrator';
import {
  calibrateConcertTempoV12,
  decodeOpuslinV12Performance,
  extractOpuslinV12Features,
  OPUSLIN_V12_BAR_FEATURE_DIM,
  OPUSLIN_V12_FEATURE_DIM,
} from '@/engine/performance/opuslinPerformerV12';
import {
  activateEmbeddedMicroGestureV12,
  activateHlOrnamentFallback,
  realizeOrnamentHl,
  realizeOrnamentHybridV12,
  setOrnamentNetV6,
} from '@/engine/performance/ornamentNetV6';
import { synthesizePureHlPedals } from '@/engine/performance/pedaling';
import { extractTempoFingerprint } from '@/engine/performance/tempoCalibrator';
import type { InputNote, ModelScore } from '@/engine/performance/types';

function assertAllFinite(arr: ArrayLike<number>, label: string): void {
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isFinite(arr[i])) {
      throw new Error(`${label}[${i}] is non-finite: ${arr[i]}`);
    }
  }
}

function loadBundledChopinOp9No2() {
  const ly = readFileSync(resolve('catalog/works/editions/chopin_op9_2.ly'), 'utf8');
  const midi = new Midi(readFileSync(resolve('src/assets/score-playback/chopin_op9_2.mid')));
  const expr = JSON.parse(
    readFileSync(resolve('src/assets/score-playback/chopin_op9_2.expression.json'), 'utf8'),
  ) as string;
  const ornsAll = JSON.parse(
    readFileSync(resolve('src/assets/score-playback/ornaments.json'), 'utf8'),
  ) as Record<string, string>;
  const marks = lilyExpression(midi, ly, expr);
  const ornaments = readLilyOrnaments(midi, ornsAll.chopin_op9_2, 'Frédéric Chopin');
  const score = modelScore(midi, 'Frédéric Chopin', marks, ornaments);
  return { midi, marks, ornaments, score };
}

function loadBundledClairDeLune() {
  const ly = readFileSync(resolve('catalog/seed/files/clair_de_lune.ly'), 'utf8');
  const midi = new Midi(readFileSync(resolve('src/assets/score-playback/clair_de_lune.mid')));
  const expr = JSON.parse(
    readFileSync(resolve('src/assets/score-playback/clair_de_lune.expression.json'), 'utf8'),
  ) as string;
  const arpsAll = JSON.parse(
    readFileSync(resolve('src/assets/score-playback/arpeggios.json'), 'utf8'),
  ) as Record<string, RawArpeggioAnnotation[]>;
  const marks = lilyExpression(midi, ly, expr);
  const score = modelScore(midi, 'Claude Debussy', marks, undefined, arpsAll.clair_de_lune);
  return { midi, marks, arpeggios: arpsAll.clair_de_lune, score };
}

function loadBundledChopinOp25No1() {
  const ly = readFileSync(resolve('catalog/seed/featured/etude-op25-no1.ly'), 'utf8');
  const midi = new Midi(
    readFileSync(resolve('src/assets/score-playback/ks_chopin_etude_op25_no1.mid')),
  );
  const expr = JSON.parse(
    readFileSync(
      resolve('src/assets/score-playback/ks_chopin_etude_op25_no1.expression.json'),
      'utf8',
    ),
  ) as string;
  const marks = lilyExpression(midi, ly, expr);
  const score = modelScore(midi, 'Frédéric Chopin', marks);
  return { midi, marks, score };
}

function makeMoonlight3PrestoScore(bpm: number, nBars = 32): ModelScore {
  // Authentic Beethoven Op. 27 No. 2 Mvt. 3 (Presto agitato, 4/4, C# minor):
  // Driving ascending 16th-note RH arpeggio waves (C#4-E4-G#4-C#5 -> C#5-E5-G#5-C#6)
  // punctuated by sf chords over pulsating 8th-note LH C# minor bass pedals.
  const spq = 60 / bpm;
  const notes: InputNote[] = [];
  const rhWave = [61, 64, 68, 73, 64, 68, 73, 76, 68, 73, 76, 80, 73, 76, 80, 85];
  const lhBass = [37, 49, 44, 49, 37, 49, 44, 49];

  for (let bar = 0; bar < nBars; bar++) {
    const barQ = bar * 4;
    const transp = bar % 4 === 2 ? -2 : bar % 4 === 3 ? 2 : 0;
    for (let step = 0; step < 16; step++) {
      const q = barQ + step * 0.25;
      const isPeak = step === 14 || step === 15;
      notes.push({
        p: rhWave[step] + transp,
        s: q * spq,
        d: 0.25 * spq,
        v: isPeak ? 104 : 68 + (step % 4) * 4,
        quarter: q,
        length: 0.25,
        voice: 1,
        divisions: 480,
        bar,
        barStart: barQ,
        numerator: 4,
        denominator: 4,
        bpm,
        tempoStart: 0,
        tempoWords: [0.85, 0, 0, 0], // Presto agitato
        notation: [0, 0, isPeak ? 1 : 0, 0, 0, 0, 0, 0, 0],
        slurBeam: [0, 0, 0, 1, 1, 0],
        dynamic: isPeak ? 0.65 : -0.15,
        dynamicStart: barQ * spq,
      });
    }
    for (let step = 0; step < 8; step++) {
      const q = barQ + step * 0.5;
      notes.push({
        p: lhBass[step] + (bar % 4 === 3 ? -5 : 0),
        s: q * spq,
        d: 0.45 * spq,
        v: step === 0 ? 82 : 66,
        quarter: q,
        length: 0.5,
        voice: 2,
        divisions: 480,
        bar,
        barStart: barQ,
        numerator: 4,
        denominator: 4,
        bpm,
        tempoStart: 0,
        tempoWords: [0.85, 0, 0, 0],
        notation: [0, 0, 0, step % 2 === 1 ? 1 : 0, 0, 0, 0, 0, 0],
        slurBeam: [0, 0, 0, 1, 0, 0],
        dynamic: -0.1,
        dynamicStart: barQ * spq,
      });
    }
  }
  notes.sort((a, b) => a.quarter - b.quarter || a.p - b.p);
  return {
    notes,
    pedals: [],
    composer: 'Ludwig van Beethoven',
    hasMetronome: false,
  };
}

describe('Opuslin Heuristic System (HS) Regression Suite', () => {
  afterEach(() => {
    activateEmbeddedMicroGestureV12(false);
    activateHlOrnamentFallback(false);
    setOrnamentNetV6(null);
    registerNeuralOrnamentRealizer(null);
  });

  // ==========================================================================
  // HS-LOCK-01: Track 2 — Chopin Nocturne Op. 9 No. 2 turn & prall >= 60 ms
  // ==========================================================================
  it('HS-LOCK-01: keeps real Chopin Op. 9 No. 2 turns & pralls >= 60 ms per sub-note with zero <48 ms rushes under ORV12 Hybrid', () => {
    const { score, ornaments } = loadBundledChopinOp9No2();
    const ext = extractOpuslinV12Features(score);
    const n = score.notes.length;

    // Neutral ORV12 prediction with shortened pedaled finger durations (-0.9) and mild rush (+0.20)
    // to verify HS agogic poise + HL ornament physics protect every turn & prall!
    const pred12 = new Float32Array(n * 12);
    for (let i = 0; i < n; i++) {
      const o = i * 12;
      pred12[o + 0] = 0.05;
      pred12[o + 1] = 0.2;
      pred12[o + 4] = -0.9;
      pred12[o + 5] = 0.8;
    }

    const { performance: perf } = decodeOpuslinV12Performance(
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
      undefined,
      {
        beatFeatures64: ext.beatFeatures,
        groupBarIdx: ext.groupBarIdx,
        groupBeatIdx: ext.groupBeatIdx,
      },
    );

    const turnsAndPralls = ornaments.filter(
      (m) =>
        m.kind === 'turn' || m.kind === 'reverseturn' || m.kind === 'prall' || m.kind === 'mordent',
    );
    expect(turnsAndPralls.length).toBeGreaterThanOrEqual(4);

    // Activate ORV12 Hybrid realizer (HL for turns/pralls/mordents/graces/tremolos, neural for trills)
    activateEmbeddedMicroGestureV12(true);

    // Feed aggressive synthetic neural raw44 with rushed landing (-1.8) on every ornament:
    // Hybrid MUST route turns/pralls to hlOrnaments and enforce >= 60 ms sub-notes (and >= 48 ms on trills)!
    const aggressiveRaw44: Record<number, number[]> = {};
    for (const m of ornaments) {
      const raw = new Array<number>(44).fill(0);
      raw[0] = Math.log2(10);
      raw[1] = -1.8; // extreme rush logit
      raw[33] = 0.2;
      aggressiveRaw44[m.index] = raw;
    }

    const simpleNotes: SimpleNote[] = perf.notes.map((nt, i) => ({
      p: nt.p,
      s: nt.s,
      d: nt.d,
      v: nt.v,
      scoreTime: nt.scoreTime,
      scoreIndex: i,
    }));

    const turnPrallMinIois: number[] = [];
    const trillMinIois: number[] = [];
    playOrnaments(
      simpleNotes,
      ornaments,
      17,
      0,
      (mark, attacks) => {
        if (attacks.length < 2) return;
        if (mark.kind === 'acciaccatura' || mark.kind === 'appoggiatura' || mark.kind === 'tremolo')
          return;
        let minDt = Infinity;
        for (let k = 1; k < attacks.length; k++) {
          const dt = attacks[k].s - attacks[k - 1].s;
          if (dt < minDt) minDt = dt;
        }
        if (
          mark.kind === 'turn' ||
          mark.kind === 'reverseturn' ||
          mark.kind === 'prall' ||
          mark.kind === 'mordent'
        ) {
          turnPrallMinIois.push(minDt);
        } else if (mark.kind === 'trill') {
          trillMinIois.push(minDt);
        }
      },
      0,
      perf.ornamentContext,
      aggressiveRaw44,
    );

    expect(turnPrallMinIois.length).toBeGreaterThanOrEqual(4);
    for (const dt of turnPrallMinIois) {
      expect(dt).toBeGreaterThanOrEqual(0.06);
    }
    for (const dt of trillMinIois) {
      expect(dt).toBeGreaterThanOrEqual(0.0475);
    }
  });

  // ==========================================================================
  // HS-LOCK-02: Track 2 + Track 3 — Debussy Clair de lune Bar 25-26 & 72 rolls
  // ==========================================================================
  it('HS-LOCK-02: preserves lush >= 220 ms harp arpeggio rolls on real Debussy Clair de lune Bar 25-26 & Bar 72 plus con sordina / tre corde CC67', () => {
    const { score } = loadBundledClairDeLune();
    const ext = extractOpuslinV12Features(score);
    const n = score.notes.length;

    // Simulate flat neural roll (pred12[ch3] = 0 -> 0 ms neural roll!) and low neural una corda (0.15)
    // so Track 2 `predictHlArpeggioRoll` & Track 3 PureHL Una Corda + written CC67 are directly tested!
    const pred12 = new Float32Array(n * 12);
    for (let i = 0; i < n; i++) {
      const o = i * 12;
      pred12[o + 0] = -0.35; // soft lyrical ~53 vel
      pred12[o + 3] = 0.0; // zero neural arpeggio roll
      pred12[o + 5] = 0.78; // sustain down
      pred12[o + 10] = 0.15; // weak neural una corda
    }

    const { performance: perf } = decodeOpuslinV12Performance(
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
      undefined,
      {
        beatFeatures64: ext.beatFeatures,
        groupBarIdx: ext.groupBarIdx,
        groupBeatIdx: ext.groupBeatIdx,
      },
    );

    // Check REAL Bar 25 (q=108, q=111), Bar 26 (q=112.5, q=115.5), and Bar 72 (q=319.5) harp chords!
    const targetQuarters = [108, 111, 112.5, 115.5, 319.5];
    const verifiedRolls: Array<{ q: number; k: number; spanMs: number }> = [];

    for (const tq of targetQuarters) {
      const gIdx = ext.spans.findIndex(
        ([s, e]) => e - s >= 7 && Math.abs(score.notes[s].quarter - tq) < 0.05,
      );
      expect(gIdx, `Expected >=7-note harp chord at q=${tq}`).toBeGreaterThanOrEqual(0);
      const [s, e] = ext.spans[gIdx];
      // Verify feature col 68 or 80 flagged this chord as a notated arpeggio
      const fOff = s * OPUSLIN_V12_FEATURE_DIM;
      expect(ext.features[fOff + 80] > 0.5 || Math.abs(ext.features[fOff + 68]) > 0.5).toBe(true);

      const chordNotes = perf.notes.slice(s, e).sort((a, b) => a.p - b.p);
      const rollSpanSec = chordNotes[chordNotes.length - 1].s - chordNotes[0].s;
      expect(rollSpanSec).toBeGreaterThanOrEqual(0.22);
      expect(rollSpanSec).toBeLessThanOrEqual(0.5);
      for (let j = 1; j < chordNotes.length; j++) {
        expect(chordNotes[j].s - chordNotes[j - 1].s).toBeGreaterThanOrEqual(0.0115);
      }
      verifiedRolls.push({ q: tq, k: e - s, spanMs: Math.round(rollSpanSec * 1000) });
    }
    expect(verifiedRolls).toHaveLength(5);

    // Verify `con sordina` engages Una Corda CC67 >= 58 in opening
    const ucOn = perf.pedals.filter((p) => p.number === 67 && p.value >= 58);
    expect(ucOn.length).toBeGreaterThanOrEqual(1);

    // Verify explicit written `tre corde` (CC67 = 0) cleanly cancels PureHL Una Corda!
    const treCordeTime = score.notes[Math.floor(n * 0.25)].s;
    const scoreWithTreCorde: ModelScore = {
      ...score,
      pedals: [
        ...score.pedals.filter((p) => p.number !== 67),
        { time: 0, value: 127, number: 67 },
        { time: treCordeTime, value: 0, number: 67 },
      ],
    };
    const { performance: perfTc } = decodeOpuslinV12Performance(
      scoreWithTreCorde,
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
      undefined,
      {
        beatFeatures64: ext.beatFeatures,
        groupBarIdx: ext.groupBarIdx,
        groupBeatIdx: ext.groupBeatIdx,
      },
    );
    const tcReleases = perfTc.pedals.filter((p) => p.number === 67 && p.value === 0);
    expect(tcReleases.length).toBeGreaterThanOrEqual(1);
    // After tre corde release, no spurious CC67 > 0 re-triggers!
    const firstReleaseT = tcReleases[0].time;
    const spuriousAfterTc = perfTc.pedals.filter(
      (p) => p.number === 67 && p.value > 0 && p.time > firstReleaseT + 0.05,
    );
    expect(spuriousAfterTc).toHaveLength(0);
  });

  // ==========================================================================
  // HS-LOCK-03: Track 3 + Track 4 — Chopin Op. 25/1 Bar 39 F6 poise & bass-change pedal clear
  // ==========================================================================
  it('HS-LOCK-03: rewards climax poise on real Chopin Op. 25/1 Bar 39 F6 (hlCritic) and clears clashing bass harmony changes (hlPedal Hybrid)', () => {
    const { score } = loadBundledChopinOp25No1();
    const ext = extractOpuslinV12Features(score);
    const n = score.notes.length;

    // Locate the iconic Bar 39 climax high-note F6 (MIDI 89, q = 155)
    const f6NoteIdx = score.notes.findIndex(
      (nt) => nt.p === 89 && nt.quarter >= 152 && nt.quarter <= 156,
    );
    expect(f6NoteIdx).toBeGreaterThan(0);
    const f6GroupIdx = ext.spans.findIndex(([s, e]) => f6NoteIdx >= s && f6NoteIdx < e);
    expect(f6GroupIdx).toBeGreaterThan(0);
    const f6BeatIdx = ext.groupBeatIdx[f6GroupIdx];
    const T = ext.nBeats;
    expect(f6BeatIdx).toBeGreaterThan(10);
    expect(f6BeatIdx).toBeLessThan(T);

    // 1. Track 4 `hlCritic`: rank an 8-candidate BeatSpine batch (7 poised phrase-arched candidates
    //    around Bar 39 F6 climax + 1 erratic rushed outlier at index 7). Verify `hlCritic` ranks
    //    the poised climax arch above the jerky rushed outlier and never selects the outlier.
    const K = 8;
    const candPlans = new Float32Array(K * T * 12);
    for (let c = 0; c < K; c++) {
      const isOutlier = c === K - 1;
      const jitter = (c - 3) * 0.03;
      for (let t = 0; t < T; t++) {
        const bIdx = ext.beatBarIdx[t];
        const phrasePos = ext.beatFeatures[t * 64 + 19] || (t % 16) / 16;
        const distF6 = Math.abs(t - f6BeatIdx);
        const climaxArch = Math.exp(-(distF6 * distF6) / 18);
        const off = (c * T + t) * 12;

        if (!isOutlier) {
          candPlans[off + 0] =
            0.15 + 0.45 * Math.sin(phrasePos * Math.PI) + 0.35 * climaxArch + jitter;
          candPlans[off + 1] = -0.18 * climaxArch - 0.1 * Math.pow(phrasePos, 3) + jitter * 0.4;
          candPlans[off + 3] = 0.72;
          candPlans[off + 4] = bIdx > 0 && ext.beatBarIdx[t - 1] !== bIdx ? 0.65 : 0.08;
          candPlans[off + 7] = 0.12;
          candPlans[off + 9] = 0.35 * climaxArch;
        } else {
          // Jerky rushed outlier: wild beat-to-beat tempo spikes, saturated velocity, rushing into F6
          candPlans[off + 0] = t % 2 === 0 ? 2.4 : -1.9;
          candPlans[off + 1] = 0.95 * climaxArch + (t % 2 === 0 ? 1.45 : -1.25);
          candPlans[off + 3] = 0.99;
          candPlans[off + 4] = 0.0;
          candPlans[off + 7] = t % 2 === 0 ? -1.8 : 1.6;
          candPlans[off + 9] = -0.8;
        }
      }
    }

    const critic = scoreCandidatesHlCritic(
      candPlans,
      ext.beatFeatures,
      ext.beatBarIdx,
      ext.barFeatures,
      { numCandidates: K, numBeats: T },
    );
    assertAllFinite(critic.scores, 'op25_critic_scores');
    expect(critic.bestIdx).not.toBe(K - 1);
    expect(critic.scores[critic.bestIdx]).toBeGreaterThan(critic.scores[K - 1]);

    // 2. Track 3 `hlPedal` Hybrid: feed a blurry neural sustain pedal (`ch5 = 0.88`, `ch6 = 0.08` —
    //    never lifting on bass harmony changes!) across real Op. 25 No. 1 (including Bar 38-40 bass
    //    changes around F6!) and verify `refinePedalWithHlHybrid` detects the 128-string bass residue
    //    clash and injects clean syncopated pedal clears (`groupLift >= 0.45` and CC64 lifts)!
    const blurryPred12 = new Float32Array(n * 12);
    for (let i = 0; i < n; i++) {
      const o = i * 12;
      blurryPred12[o + 0] = 0.25;
      blurryPred12[o + 5] = 0.88; // continuous muddy sustain
      blurryPred12[o + 6] = 0.08; // neural forgot to clear on bass changes!
      blurryPred12[o + 7] = 0.45; // high trough (muddy)
      blurryPred12[o + 8] = 0.2;
    }
    const hybridPedal = refinePedalWithHlHybrid(blurryPred12, {
      nNotes: n,
      features176: ext.features,
      barFeatures112: ext.barFeatures,
      beatFeatures64: ext.beatFeatures,
      scoreQuarter: ext.scoreQuarter,
      spans: ext.spans,
      groupBarIdx: ext.groupBarIdx,
      groupBeatIdx: ext.groupBeatIdx,
      era: 2,
    });
    assertAllFinite(hybridPedal.ped5, 'op25_hybrid_ped5');

    // Count injected bass-change lifts across bars 36..42 (around Bar 39 F6!)
    let bar39WindowLifts = 0;
    let totalInjectedLifts = 0;
    for (let g = 0; g < ext.nGroups; g++) {
      if (hybridPedal.groupLift[g] >= 0.45) {
        totalInjectedLifts++;
        const q = score.notes[ext.spans[g][0]].quarter;
        if (q >= 140 && q <= 168) bar39WindowLifts++;
      }
    }
    expect(totalInjectedLifts).toBeGreaterThanOrEqual(20);
    expect(bar39WindowLifts).toBeGreaterThanOrEqual(2);

    // Also verify full ORV12 decoder emits clean CC64 clears around Bar 39!
    const { performance: perf } = decodeOpuslinV12Performance(
      score,
      blurryPred12,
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
      undefined,
      {
        beatFeatures64: ext.beatFeatures,
        groupBarIdx: ext.groupBarIdx,
        groupBeatIdx: ext.groupBeatIdx,
      },
    );
    const f6PerfT = perf.notes[f6NoteIdx].s;
    const cc64ClearsNearBar39 = perf.pedals.filter(
      (cc) =>
        cc.number === 64 && cc.value === 0 && cc.time >= f6PerfT - 8 && cc.time <= f6PerfT + 8,
    );
    expect(cc64ClearsNearBar39.length).toBeGreaterThanOrEqual(2);
  });

  // ==========================================================================
  // HS-LOCK-04: Track 1 — Beethoven Moonlight 3 realistic concert tempo
  // ==========================================================================
  it('HS-LOCK-04: keeps Beethoven Moonlight 3 Presto agitato at realistic concert tempo (never rushed to 5:22)', () => {
    // 1. Overdriven score (195 BPM -> ~5:22 rushed machine duration) + overly-fast neural V3 prediction (198 BPM):
    //    Track 1 HL biomechanical finger-speed ceiling + Hybrid fusion MUST bring predicted tempo back into
    //    realistic playable concert territory (well below 195 BPM)!
    const rushedScore = makeMoonlight3PrestoScore(195, 32);
    const rushedExt = extractOpuslinV12Features(rushedScore);
    const n = rushedScore.notes.length;
    const f80 = new Float32Array(n * 80);
    for (let i = 0; i < n; i++) {
      f80.set(
        rushedExt.features.subarray(i * OPUSLIN_V12_FEATURE_DIM, i * OPUSLIN_V12_FEATURE_DIM + 80),
        i * 80,
      );
    }
    const bf36 = new Float32Array(rushedExt.nBars * 36);
    for (let m = 0; m < rushedExt.nBars; m++) {
      bf36.set(
        rushedExt.barFeatures.subarray(
          m * OPUSLIN_V12_BAR_FEATURE_DIM,
          m * OPUSLIN_V12_BAR_FEATURE_DIM + 36,
        ),
        m * 36,
      );
    }
    const fp128 = extractTempoFingerprint(f80, n, bf36, rushedExt.nBars);
    const bio = extractHlTempoBioStats(
      rushedExt.features,
      n,
      rushedExt.barFeatures,
      rushedExt.nBars,
    );
    const hlPred = predictHlTempoFull(fp128, null, bio);

    expect(Number.isFinite(hlPred.predBpm)).toBe(true);
    // Biomechanical 16th-arpeggio finger ceiling: Pure HL must NOT predict reckless >= 175 BPM!
    expect(hlPred.predBpm).toBeLessThan(175);
    expect(hlPred.predBpm).toBeGreaterThan(60);

    const neuralRushed = { muLog2: Math.log2(198 / 100), sigmaOct: 0.24, predBpm: 198 };
    const hybridFused = blendHlWithOrv12Tempo(hlPred, neuralRushed);
    // Hybrid must meaningfully damp the +5.5% neural speedup bias and enforce biomechanical ceiling!
    expect(hybridFused.predBpm).toBeLessThan(172);
    expect(hybridFused.predBpm).toBeLessThan(neuralRushed.predBpm - 25);

    // 2. Realistic concert Moonlight 3 score (156 BPM, ~6:40-7:00 movement):
    //    Even if neural V3 tries to push it up to 198 BPM (~5:22), Hybrid + V12 guards MUST NOT speed it up!
    const concertScore = makeMoonlight3PrestoScore(156, 32);
    const concertExt = extractOpuslinV12Features(concertScore);
    const cal = calibrateConcertTempoV12(
      concertScore,
      concertExt.features,
      concertExt.barFeatures,
      concertExt.nBars,
      neuralRushed,
    );
    const effBpm = cal.scoreMedBpm * cal.scale;
    expect(effBpm).toBeLessThanOrEqual(162);
    expect(effBpm).toBeGreaterThanOrEqual(120);
  });

  // ==========================================================================
  // HS-LOCK-05: Track 5 — Expressive Rubato MIDI Import (0 Dropped Notes)
  // ==========================================================================
  it('HS-LOCK-05: splits & quantizes expressive rubato piano MIDI with 0 dropped notes, <=14st hand span, and O(n) anti-OOM guard', () => {
    const midi = new Midi();
    midi.header.setTempo(96);
    const track = midi.addTrack();
    track.instrument.number = 0;

    // 64-note expressive Romantic rubato passage:
    // - RH cantabile melody + 32nd-note turn flourish + brief hand-crossing into C4/B3
    // - LH arpeggiated waltz/nocturne accompaniment
    // - +-22% organic rubato tempo curve + fermata hold + CC64 sustain pedal
    let t = 0.0;
    const expectedNoteCount = 66;
    const rhMelody = [72, 74, 76, 79, 77, 76, 74, 72, 69, 67, 64, 62, 60, 64, 67, 72];
    const lhPattern = [48, 52, 55, 52, 45, 48, 52, 48, 43, 47, 50, 47, 48, 52, 55, 48];

    for (let beat = 0; beat < 16; beat++) {
      // Smooth rubato: swells faster in middle, broadens at phrase end & fermata on beat 15
      const rubatoMul = beat === 15 ? 1.55 : 1.0 + 0.22 * Math.sin((beat / 15) * Math.PI * 2);
      const beatDur = 0.625 * rubatoMul;

      // LH bass + inner accompaniment (2 notes per beat = 32 notes)
      const lhP1 = lhPattern[beat];
      const lhP2 = lhP1 + 7;
      track.addNote({ midi: lhP1, time: t, duration: beatDur * 0.9, velocity: 0.55 });
      track.addNote({
        midi: lhP2,
        time: t + beatDur * 0.5,
        duration: beatDur * 0.45,
        velocity: 0.48,
      });

      // RH melody (2 eighth notes per beat, with beat 7 unfolding into a 4-sixteenth melodic turn -> 66 total!)
      const rhP1 = rhMelody[beat];
      const rhP2 = rhP1 + (beat % 2 === 0 ? 2 : -1);
      if (beat === 7) {
        const turnP = [74, 72, 71, 72];
        const step = beatDur / 4;
        for (let k = 0; k < 4; k++) {
          track.addNote({
            midi: turnP[k],
            time: t + 0.012 + k * step,
            duration: step * 0.9,
            velocity: 0.68,
          });
        }
      } else {
        track.addNote({ midi: rhP1, time: t + 0.014, duration: beatDur * 0.52, velocity: 0.72 });
        track.addNote({
          midi: rhP2,
          time: t + beatDur * 0.52,
          duration: beatDur * 0.44,
          velocity: 0.68,
        });
      }

      // Sustain pedal refresh every 2 beats
      if (beat % 2 === 0) {
        track.addCC({ number: 64, time: Math.max(0, t - 0.01), value: 0 });
        track.addCC({ number: 64, time: t + 0.02, value: 1.0 });
      }
      t += beatDur;
    }
    track.addCC({ number: 64, time: t + 0.05, value: 0 });
    expect(track.notes).toHaveLength(expectedNoteCount);

    // 1. Direct HL hand splitter + quantizer (parallel typed arrays)
    const onsets = Float64Array.from(track.notes, (n) => n.time);
    const offsets = Float64Array.from(track.notes, (n) => n.time + n.duration);
    const pitches = Int32Array.from(track.notes, (n) => n.midi);
    const velocities = Uint8Array.from(track.notes, (n) => Math.round(n.velocity * 127));

    const hands = splitPianoHandsHl(onsets, offsets, pitches, velocities);
    expect(hands).toHaveLength(expectedNoteCount);
    let rhCount = 0;
    let lhCount = 0;
    for (const h of hands) {
      expect(h === 0 || h === 1).toBe(true);
      if (h === 1) rhCount++;
      else lhCount++;
    }
    expect(rhCount).toBeGreaterThanOrEqual(20);
    expect(lhCount).toBeGreaterThanOrEqual(20);

    const quant = quantizeExpressiveMidiHl(onsets, offsets, pitches, velocities);
    expect(quant.onsetQuarter).toHaveLength(expectedNoteCount);
    expect(quant.durationQuarter).toHaveLength(expectedNoteCount);
    assertAllFinite(quant.onsetQuarter, 'hs_quant_onset');
    assertAllFinite(quant.durationQuarter, 'hs_quant_dur');
    for (let i = 0; i < expectedNoteCount; i++) {
      expect(quant.durationQuarter[i]).toBeGreaterThan(0);
    }

    // 2. Production `splitSingleTrackPianoMidi` preserves 100% of notes & CC64 pedals
    const splitMidi = new Midi(midi.toArray());
    const didSplit = splitSingleTrackPianoMidi(splitMidi);
    expect(didSplit).toBe(true);
    expect(splitMidi.tracks).toHaveLength(2);
    const totalSplitNotes = splitMidi.tracks.reduce((sum, tr) => sum + tr.notes.length, 0);
    expect(totalSplitNotes).toBe(expectedNoteCount);
    const splitCc64 = splitMidi.tracks.reduce(
      (sum, tr) => sum + (tr.controlChanges[64]?.length ?? 0),
      0,
    );
    expect(splitCc64).toBeGreaterThanOrEqual(8);

    // 3. Production `convertMidiToMusicXml` (expressive auto mode) drops 0 logical notes
    const xml = convertMidiToMusicXml(midi.toArray(), {
      title: 'HS Rubato Regression',
      quantizationMode: 'auto',
    });
    expect(xml).toContain('<score-partwise');
    expect(xml).toContain('<staves>2</staves>');
    const pitchedNotes = xml.match(/<note>[\s\S]*?<pitch>[\s\S]*?<\/note>/g) ?? [];
    const logicalStarts = pitchedNotes.filter((blk) => !blk.includes('<tie type="stop"/>'));
    expect(logicalStarts.length).toBe(expectedNoteCount);
    // Verify biomechanical single-hand chord span <= 14 semitones across all simultaneous hand clusters
    const byHandBucket = new Map<string, number[]>();
    for (let i = 0; i < expectedNoteCount; i++) {
      const bucket = `${hands[i]}:${Math.round(onsets[i] * 25)}`;
      const arr = byHandBucket.get(bucket);
      if (arr) arr.push(pitches[i]);
      else byHandBucket.set(bucket, [pitches[i]]);
    }
    for (const ps of byHandBucket.values()) {
      expect(Math.max(...ps) - Math.min(...ps)).toBeLessThanOrEqual(14);
    }

    // 4. Anti-OOM 2-note 1e6 s gap guard executes in bounded O(n) time without throwing or NaN
    const t0 = performance.now();
    const extremeQuant = quantizeExpressiveMidiHl([0, 1e6], [0.5, 1e6 + 0.5], [60, 64], [72, 72]);
    const elapsedMs = performance.now() - t0;
    expect(elapsedMs).toBeLessThan(200);
    assertAllFinite(extremeQuant.onsetQuarter, 'anti_oom_onset');
    assertAllFinite(extremeQuant.durationQuarter, 'anti_oom_dur');
  });

  // ==========================================================================
  // HS-SAFETY-ALL-5: Zero NaN/Inf/out-of-range across ALL 5 HS modules
  // ==========================================================================
  it('HS-SAFETY-ALL-5: guarantees zero NaN, Inf, or out-of-range outputs across all 5 HS engines under edge & adversarial inputs', () => {
    // 1. Track 4: `hlCritic` with NaN/Inf beat plans & unknown era
    const T = 8;
    const K = 4;
    const badPlans = new Float32Array(K * T * 12);
    for (let i = 0; i < badPlans.length; i++) {
      badPlans[i] =
        i % 11 === 0
          ? Number.NaN
          : i % 13 === 0
            ? Number.POSITIVE_INFINITY
            : i % 17 === 0
              ? -1e9
              : 0.25;
    }
    const badBf = new Float32Array(T * 64).fill(Number.NaN);
    const badBarF = new Float32Array(2 * 112).fill(Number.POSITIVE_INFINITY);
    const criticRes = scoreCandidatesHlCritic(
      badPlans,
      badBf,
      Int16Array.from([0, 0, 0, 0, 1, 1, 1, 1]),
      badBarF,
      { numCandidates: K, numBeats: T },
    );
    expect(criticRes.scores).toHaveLength(K);
    assertAllFinite(criticRes.scores, 'adversarial_critic_scores');
    expect(criticRes.bestIdx).toBeGreaterThanOrEqual(0);
    expect(criticRes.bestIdx).toBeLessThan(K);

    // 2. Track 1: `hlTempoCalibrator` with NaN/Inf fingerprints & bio stats
    const badFp = new Float32Array(128).fill(Number.NaN);
    badFp[0] = Number.POSITIVE_INFINITY;
    badFp[1] = Number.NEGATIVE_INFINITY;
    const hlTmp = predictHlTempoFull(badFp, null, {
      ioiP05: Number.NaN,
      ioiP50: Number.POSITIVE_INFINITY,
      veryFastIoiFrac: Number.NEGATIVE_INFINITY,
      durP10: Number.NaN,
      barOnsetsPerQP75: 0,
      barOnsetsPerQP90: Number.NaN,
      chordalGe3Frac: Number.POSITIVE_INFINITY,
      twMed: Number.NaN,
      twP90: Number.NaN,
      twPresentFrac: Number.NaN,
      twOpening: Number.NaN,
      dynP90: Number.NaN,
    });
    expect(Number.isFinite(hlTmp.muLog2)).toBe(true);
    expect(Number.isFinite(hlTmp.sigmaOct)).toBe(true);
    expect(hlTmp.sigmaOct).toBeGreaterThan(0);
    expect(hlTmp.predBpm).toBeGreaterThanOrEqual(20);
    expect(hlTmp.predBpm).toBeLessThanOrEqual(350);

    const badHybridTmp = blendHlWithOrv12Tempo(hlTmp, { muLog2: Number.NaN, sigmaOct: Number.NaN });
    expect(Number.isFinite(badHybridTmp.muLog2)).toBe(true);
    expect(Number.isFinite(badHybridTmp.sigmaOct)).toBe(true);
    expect(badHybridTmp.predBpm).toBeGreaterThanOrEqual(20);
    expect(badHybridTmp.predBpm).toBeLessThanOrEqual(350);

    // 3. Track 2: `hlOrnaments` (all 9 kinds + adversarial NaN/Inf tags + out-of-range pitches + Hybrid & Standalone)
    const badTag = new Float32Array(HL_ORNAMENT_TAG_DIM);
    badTag.fill(Number.NaN);
    badTag[10] = Number.POSITIVE_INFINITY;
    badTag[11] = Number.NEGATIVE_INFINITY;
    populateOrnamentNeighborCtx(badTag, Number.NaN, Number.POSITIVE_INFINITY);
    expect(badTag[22]).toBe(0);
    expect(badTag[23]).toBe(0);

    for (let kindId = 0; kindId <= 8; kindId++) {
      const p = predictHlOrnament(badTag, { kindId });
      expect(Number.isFinite(p.logK)).toBe(true);
      expect(p.kPred).toBeGreaterThanOrEqual(2);
      expect(p.kPred).toBeLessThanOrEqual(24);
      expect(p.landing).toBeGreaterThanOrEqual(0.15);
      expect(p.landing).toBeLessThanOrEqual(0.99);
      expect(p.legato).toBeGreaterThanOrEqual(0.35);
      expect(p.legato).toBeLessThanOrEqual(2.0);
      expect(p.hostStretch).toBeGreaterThanOrEqual(-0.25);
      expect(p.hostStretch).toBeLessThanOrEqual(0.25);
      assertAllFinite(p.timing16, `orn_timing16_k${kindId}`);
      assertAllFinite(p.vel16, `orn_vel16_k${kindId}`);
      assertAllFinite(p.subNoteOnsetsSec, `orn_onsets_k${kindId}`);
      for (let j = 1; j < p.timing16.length; j++) {
        expect(p.timing16[j]).toBeGreaterThanOrEqual(p.timing16[j - 1]);
      }
    }

    const badArp = predictHlArpeggioRoll({
      pitches: [-50, Number.NaN, 250, 64, Number.POSITIVE_INFINITY],
      hands: [-1, -1, 1, 1, Number.NaN],
      direction: Number.NaN,
      era: -1,
      bpm: Number.NaN,
      durQ: Number.NEGATIVE_INFINITY,
      nextGapQ: Number.NaN,
    });
    assertAllFinite(badArp.offsetsMs, 'adversarial_arp_ms');
    assertAllFinite(badArp.offsetsSec, 'adversarial_arp_sec');
    expect(badArp.sweepMs).toBeGreaterThanOrEqual(16);
    expect(badArp.sweepMs).toBeLessThanOrEqual(360);

    // Standalone `realizeOrnamentHl` + ORV12 `realizeOrnamentHybridV12` smoke
    const host: SimpleNote = { p: 72, s: 1.0, d: 0.45, v: 72, scoreTime: 1.0 };
    const next: SimpleNote = { p: 74, s: 1.45, d: 0.5, v: 76, scoreTime: 1.45 };
    const turnMark: ScoreOrnament = {
      kind: 'turn',
      index: 0,
      pitch: 72,
      upper: 74,
      lower: 71,
      next: 1,
      writtenDuration: 0.45,
      writtenGap: 0.45,
      quarterSeconds: 0.9,
      period: 'romantic',
    };
    const hlRealized = realizeOrnamentHl(host, turnMark, undefined, next)!;
    const hybRealized = realizeOrnamentHybridV12(host, turnMark, undefined, next)!;
    expect(hlRealized).toHaveLength(4);
    expect(hybRealized).toHaveLength(4);
    for (const nt of [...hlRealized, ...hybRealized]) {
      expect(Number.isFinite(nt.s) && Number.isFinite(nt.d) && Number.isFinite(nt.v)).toBe(true);
      expect(nt.v).toBeGreaterThanOrEqual(1);
      expect(nt.v).toBeLessThanOrEqual(127);
    }

    // 4. Track 3: `hlPedal` Mode A, Mode B & standalone `synthesizePureHlPedals` with NaN/Inf & unknown era
    const nPed = 12;
    const badF176 = new Float32Array(nPed * 176).fill(Number.NaN);
    badF176[0] = Number.POSITIVE_INFINITY;
    const spansPed: Array<[number, number]> = [
      [0, 2],
      [2, 4],
      [4, 6],
      [6, 8],
      [8, 10],
      [10, 12],
    ];
    const sqPed = Float32Array.from([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    const gbPed = Int16Array.from([0, 0, 0, 0, 1, 1]);
    const gbtPed = Int16Array.from([0, 1, 2, 3, 4, 5]);
    expect(inferHlPedalEra(badF176)).toBe(-1);

    const purePed = predictHlPedalPure({
      nNotes: nPed,
      features176: badF176,
      barFeatures112: new Float32Array(2 * 112).fill(Number.NaN),
      beatFeatures64: new Float32Array(6 * 64).fill(Number.NEGATIVE_INFINITY),
      scoreQuarter: sqPed,
      spans: spansPed,
      groupBarIdx: gbPed,
      groupBeatIdx: gbtPed,
      era: -1,
    });
    assertAllFinite(purePed.ped5, 'adversarial_pure_ped5');
    assertAllFinite(purePed.pureUnaCorda, 'adversarial_pure_uc');
    for (let i = 0; i < nPed; i++) {
      expect(purePed.depth[i]).toBeGreaterThanOrEqual(0);
      expect(purePed.depth[i]).toBeLessThanOrEqual(1);
      expect(purePed.lift[i]).toBeGreaterThanOrEqual(0);
      expect(purePed.lift[i]).toBeLessThanOrEqual(1);
      expect(purePed.trough[i]).toBeGreaterThanOrEqual(0);
      expect(purePed.trough[i]).toBeLessThanOrEqual(0.8501);
      expect(purePed.catchTiming[i]).toBeGreaterThanOrEqual(0.0299);
      expect(purePed.catchTiming[i]).toBeLessThanOrEqual(1);
      expect(purePed.pureUnaCorda[i]).toBeGreaterThanOrEqual(0);
      expect(purePed.pureUnaCorda[i]).toBeLessThanOrEqual(1);
    }

    const synthScore: ModelScore = {
      composer: 'Unknown',
      hasMetronome: false,
      pedals: [],
      notes: Array.from({ length: nPed }, (_, i) => ({
        p: 48 + i * 2,
        s: Math.floor(i / 2) * 0.5,
        d: 0.45,
        v: 60,
        quarter: Math.floor(i / 2),
        length: 1,
        voice: i % 2 === 0 ? 2 : 1,
        divisions: 480,
        bar: Math.floor(i / 8),
        barStart: Math.floor(i / 8) * 4,
        numerator: 4,
        denominator: 4,
        bpm: 120,
        tempoStart: 0,
        notation: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        slurBeam: [0, 0, 0, 0, 0, 0],
        dynamic: -0.2,
        dynamicStart: 0,
      })),
    };
    const synthOut = synthesizePureHlPedals(
      synthScore,
      {
        notes: synthScore.notes.map((nt) => ({
          p: nt.p,
          s: nt.s,
          d: nt.d,
          v: nt.v,
          scoreTime: nt.s,
        })),
        pedals: [],
        tempo: [[0, 0, 0]],
      },
      {
        nNotes: nPed,
        features176: badF176,
        barFeatures112: new Float32Array(0),
        beatFeatures64: new Float32Array(0),
        scoreQuarter: sqPed,
        spans: spansPed,
        groupBarIdx: gbPed,
        groupBeatIdx: gbtPed,
        era: -1,
      },
    );
    for (const cc of synthOut.pedals) {
      expect(Number.isFinite(cc.time) && cc.time >= 0).toBe(true);
      expect(cc.value).toBeGreaterThanOrEqual(0);
      expect(cc.value).toBeLessThanOrEqual(127);
      expect(cc.number === 64 || cc.number === 67).toBe(true);
    }

    // 5. Track 5: `hlMidiHandSplit` & `hlMidiQuantizer` on empty, 1-note, and extreme/NaN notes
    expect(splitPianoHandsHl([], [], [])).toHaveLength(0);
    expect(splitPianoHandsHl([0], [0.5], [60], [72])).toHaveLength(1);
    const badHands = splitPianoHandsHl([0, 1e300], [0.25, 1e300 + 0.5], [60, 72], [70, 70]);
    const badQuant = quantizeExpressiveMidiHl([0, 1e300], [0.25, 1e300 + 0.5], [60, 72], [70, 70]);
    expect(badHands).toHaveLength(2);
    assertAllFinite(badQuant.onsetQuarter, 'adversarial_midi_onset');
    assertAllFinite(badQuant.durationQuarter, 'adversarial_midi_dur');
  });
});
