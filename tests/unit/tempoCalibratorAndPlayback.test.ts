import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';
import { DEFAULT_TIMBRE_ID, PIANO_PRESETS } from '@/engine/pianoAudio';
import { smoothPianoSoundBank } from '@/engine/soundBankSmoothing';
import { Midi } from '@tonejs/midi';
import {
  extractPedalDepthEvents,
  pianoChannel,
  UNDAMPED_TREBLE_MIDI,
  withSustain,
} from '@/engine/performance/playback';
import { wordTempo } from '@/engine/performance/expression';
import { metronomeMidi } from '@/engine/performance/holds';
import { lilyExpression } from '@/engine/performance/lilyExpression';
import { extractOpuslinV4Features } from '@/engine/performance/rubatoScoreFeatures';
import {
  calibrateConcertTempo,
  clampStyledTempoBias,
  extractTempoFingerprint,
  predictConcertTempoFromFingerprint,
} from '@/engine/performance/tempoCalibrator';
import { parseDirectScoreFile } from '@/engine/scoreImport';
import type { InputNote, ModelScore } from '@/engine/performance/types';

function makeWaltzScore(opts: {
  bpm: number;
  bars?: number;
  hasMetronome?: boolean;
  sparseSlow?: boolean;
  tempoAbs?: number;
  multiTempo?: boolean;
}): ModelScore {
  const bars = opts.bars ?? 24;
  const notes: InputNote[] = [];
  const secPerBeat = 60 / opts.bpm;
  for (let b = 0; b < bars; b++) {
    const barBpm = opts.multiTempo && b >= bars / 2 ? opts.bpm * 2.1 : opts.bpm;
    const spb = 60 / barBpm;
    const barQ = b * 3;
    const tempoWords = opts.tempoAbs != null ? [opts.tempoAbs, 0, 0, 0, 0] : undefined;
    if (opts.sparseSlow) {
      // Satie Gymnopedie-like sparse 3/4: 1 bass quarter + 1 RH chord quarter + 1 melody half (<= 5 notes/bar, 0 fast subdivs)
      notes.push(
        {
          p: 45,
          s: barQ * spb,
          d: spb,
          v: 54,
          quarter: barQ,
          length: 1,
          voice: 2,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.4,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
        {
          p: 57,
          s: (barQ + 1) * spb,
          d: spb,
          v: 50,
          quarter: barQ + 1,
          length: 1,
          voice: 2,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.4,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
        {
          p: 61,
          s: (barQ + 1) * spb,
          d: spb,
          v: 50,
          quarter: barQ + 1,
          length: 1,
          voice: 2,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.4,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
        {
          p: 73 + (b % 4),
          s: (barQ + 1) * spb,
          d: 2 * spb,
          v: 64,
          quarter: barQ + 1,
          length: 2,
          voice: 1,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.2,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
      );
    } else {
      // Chopin-like oom-pah-pah 3/4 waltz with flowing eighth-note RH melody (~11 notes/bar)
      notes.push(
        {
          p: 44,
          s: barQ * spb,
          d: spb,
          v: 64,
          quarter: barQ,
          length: 1,
          voice: 2,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.2,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
        {
          p: 56,
          s: (barQ + 1) * spb,
          d: spb,
          v: 54,
          quarter: barQ + 1,
          length: 1,
          voice: 2,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.2,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
        {
          p: 61,
          s: (barQ + 1) * spb,
          d: spb,
          v: 54,
          quarter: barQ + 1,
          length: 1,
          voice: 2,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.2,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
        {
          p: 56,
          s: (barQ + 2) * spb,
          d: spb,
          v: 52,
          quarter: barQ + 2,
          length: 1,
          voice: 2,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.2,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
        {
          p: 61,
          s: (barQ + 2) * spb,
          d: spb,
          v: 52,
          quarter: barQ + 2,
          length: 1,
          voice: 2,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: -0.2,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        },
      );
      for (let e = 0; e < 6; e++) {
        const q = barQ + e * 0.5;
        notes.push({
          p: 68 + ((b + e) % 9),
          s: q * secPerBeat,
          d: 0.5 * secPerBeat,
          v: 74,
          quarter: q,
          length: 0.5,
          voice: 1,
          divisions: 480,
          bar: b,
          barStart: barQ,
          numerator: 3,
          denominator: 4,
          bpm: barBpm,
          tempoStart: 0,
          dynamic: 0.1,
          dynamicStart: 0,
          tempoWords,
          slurBeam: [],
          notation: [],
        });
      }
    }
  }
  notes.sort((a, b) => a.quarter - b.quarter || a.p - b.p);
  return {
    notes,
    pedals: [],
    composer: 'Frederic Chopin',
    hasMetronome: opts.hasMetronome,
  };
}

describe('Concert-grand playback physics', () => {
  it('records CC67 Una Corda depth for linear velvet warmth without routing onto nonlinear filter channels', () => {
    const notes = [
      { p: 64, s: 0.2, d: 0.5, v: 52 },
      { p: 67, s: 0.4, d: 0.5, v: 98 }, // forte: not softened by Una Corda
      { p: 72, s: 1.5, d: 0.5, v: 48 }, // after CC67 release
    ];
    const pedals = [
      { time: 0.0, value: 120, number: 67 as const },
      { time: 1.0, value: 0, number: 67 as const },
    ];
    const out = withSustain(notes, pedals, true);

    expect(out[0].unaCorda).toBeGreaterThan(0.85);
    expect(out[0].v).toBeLessThan(52);
    expect(out[0].v).toBeGreaterThanOrEqual(48);
    expect(pianoChannel(out[0])).toBe(0);

    expect(out[1].unaCorda).toBeUndefined();
    expect(pianoChannel(out[1])).toBe(0);

    expect(out[2].unaCorda).toBeUndefined();
    expect(pianoChannel(out[0], true)).toBeGreaterThanOrEqual(10);
  });

  it('lets undamped top treble (MIDI >= 89, F6..C8) ring naturally while damping E6 (MIDI 88)', () => {
    const notes = [
      { p: UNDAMPED_TREBLE_MIDI - 1, s: 0.0, d: 0.2, v: 64 }, // E6: damped
      { p: UNDAMPED_TREBLE_MIDI, s: 0.0, d: 0.2, v: 64 }, // F6: undamped
      { p: 96, s: 0.0, d: 0.15, v: 60 }, // C7: undamped, re-struck at 0.9s
      { p: 96, s: 0.9, d: 0.15, v: 60 },
    ];
    const out = withSustain(notes, [], true);
    expect(out[0].d).toBeCloseTo(0.2, 4);
    expect(out[1].d).toBeCloseTo(2.2, 2);
    expect(out[1].keyDuration).toBeCloseTo(0.2, 4);
    expect(out[2].d).toBeCloseTo(0.895, 2);
    expect(out[3].d).toBeCloseTo(2.2, 2);
  });

  it('applies longer half-pedal inertia to bass strings than treble strings', () => {
    const notes = [
      { p: 40, s: 0.0, d: 0.2, v: 70 }, // E2 bass
      { p: 84, s: 0.0, d: 0.2, v: 70 }, // C6 treble
    ];
    const pedals = [
      { time: 0.0, value: 92, number: 64 as const },
      { time: 6.0, value: 0, number: 64 as const },
    ];
    const out = withSustain(notes, pedals, true);
    expect(out[0].d).toBeGreaterThan(out[1].d + 0.15);
  });

  it('retains bass through rapid flutter-pedal re-pedaling while clearing treble harmonies', () => {
    const notes = [
      { p: 36, s: 0.0, d: 0.25, v: 76 }, // C2 bass (heavy copper string)
      { p: 81, s: 0.0, d: 0.25, v: 72 }, // A5 treble (fast felt damping)
      { p: 60, s: 2.5, d: 0.2, v: 64 }, // anchor tail at 2.7 s
    ];
    // Rapid 75 ms flutter clear (1.00 -> 1.075), then re-catch pedal through 2.40
    const pedals = [
      { time: 0.0, value: 127, number: 64 as const },
      { time: 1.0, value: 0, number: 64 as const },
      { time: 1.075, value: 127, number: 64 as const },
      { time: 2.4, value: 0, number: 64 as const },
    ];
    const out = withSustain(notes, pedals, true);
    expect(out[0].d).toBeGreaterThan(2.2); // Bass survives flutter clear!
    expect(out[1].d).toBeLessThan(1.1); // Treble clears cleanly on flutter!

    // Clean 200 ms harmony change clears BOTH bass and treble right at t=1.00 (zero smear)
    const cleanLift = [
      { time: 0.0, value: 127, number: 64 as const },
      { time: 1.0, value: 0, number: 64 as const },
      { time: 1.2, value: 127, number: 64 as const },
      { time: 2.4, value: 0, number: 64 as const },
    ];
    const cleared = withSustain(notes, cleanLift, true);
    expect(cleared[0].d).toBeCloseTo(1.0, 2);
    expect(cleared[1].d).toBeCloseTo(1.0, 2);
  });

  it('catches recently released bass on syncopated pedal press without smearing treble', () => {
    const notes = [
      { p: 36, s: 0.0, d: 0.4, v: 78 }, // C2 bass finger lifts at 0.40
      { p: 76, s: 0.0, d: 0.4, v: 72 }, // E5 treble finger lifts at 0.40
      { p: 60, s: 1.8, d: 0.2, v: 64 },
    ];
    const pedals = [
      { time: 0.45, value: 120, number: 64 as const }, // 50 ms syncopated catch
      { time: 1.6, value: 0, number: 64 as const },
    ];
    const out = withSustain(notes, pedals, true);
    expect(out[0].d).toBeGreaterThan(1.4); // Bass caught by syncopated pedal!
    expect(out[1].d).toBeCloseTo(0.4, 2); // Treble already damped -> not smeared!
  });

  it('clears prior harmonies cleanly on same-tick written * Ped. changes in both withSustain and extractPedalDepthEvents', () => {
    const notes = [
      { p: 44, s: 0.0, d: 0.08, v: 82 }, // Beat 1 bass
      { p: 68, s: 0.1, d: 0.08, v: 78 }, // Beat 1 arpeggio
      { p: 39, s: 0.5, d: 0.08, v: 86 }, // Beat 2 new harmony bass
      { p: 73, s: 0.5, d: 0.08, v: 84 }, // Beat 2 melody
      { p: 60, s: 1.2, d: 0.1, v: 64 },
    ];
    // Same-tick * Ped. (CC64=0 followed immediately by CC64=127 at t=0.50, as emitted by writtenStrokes)
    const pedals = [
      { time: 0.0, value: 127, number: 64 as const },
      { time: 0.5, value: 0, number: 64 as const },
      { time: 0.5, value: 127, number: 64 as const },
      { time: 1.0, value: 0, number: 64 as const },
    ];
    const out = withSustain(notes, pedals, true);
    expect(out[0].s + out[0].d).toBeCloseTo(0.5, 2);
    expect(out[1].s + out[1].d).toBeCloseTo(0.5, 2);
    expect(out[2].s + out[2].d).toBeCloseTo(1.0, 2);
    expect(out[3].s + out[3].d).toBeCloseTo(1.0, 2);

    const depthEvents = extractPedalDepthEvents(pedals);
    const lift = depthEvents.find((e) => Math.abs(e.time - 0.5) < 0.005 && !e.down);
    const repress = depthEvents.find((e) => e.time > 0.5 && e.time < 0.56 && e.down);
    expect(lift).toBeDefined();
    expect(repress).toBeDefined();
  });
});

describe('Expression relative tempo grammar', () => {
  it('treats relative modifiers and Da Capo Valse as non-absolute tempos and uses concert-calibrated defaults', () => {
    expect(wordTempo('Più lento')).toBeUndefined();
    expect(wordTempo('Piu lento')).toBeUndefined();
    expect(wordTempo('Meno allegro')).toBeUndefined();
    expect(wordTempo('Da Capo Valse')).toBeUndefined();
    expect(wordTempo('Lento')).toBe(52);
    expect(wordTempo('Adagio')).toBe(54);
    expect(wordTempo('Andante')).toBe(70);
    expect(wordTempo('Moderato')).toBe(96);
    expect(wordTempo('Allegretto')).toBe(110);
    expect(wordTempo('Allegro')).toBe(126);
    expect(wordTempo('Vivace')).toBe(144);
    expect(wordTempo('Presto')).toBe(162);
    expect(wordTempo('Presto agitato')).toBe(162);
    expect(wordTempo('Presto assai')).toBe(176);
    expect(wordTempo('Prestissimo')).toBe(180);
    expect(wordTempo('Valse')).toBe(168);
  });
});

describe('hasMetronome detection hygiene (LilyPond & MusicXML)', () => {
  it('ignores \\hideTempo, \\set Score.tempoHideNote, \\midi tempo blocks, and tempoWholesPerMinute in LilyPond', () => {
    const makeMidi = () => {
      const m = new Midi();
      m.header.setTempo(90);
      return m;
    };

    const mPrinted = makeMidi();
    lilyExpression(
      mPrinted,
      '\\score { \\relative c\' { \\tempo "Andante" 4 = 72 c4 d e f } }',
      '',
    );
    expect(metronomeMidi.has(mPrinted)).toBe(true);

    const mHide = makeMidi();
    lilyExpression(mHide, "\\score { \\relative c' { \\hideTempo \\tempo 4 = 120 c4 d e f } }", '');
    expect(metronomeMidi.has(mHide)).toBe(false);

    const mHideProp = makeMidi();
    lilyExpression(
      mHideProp,
      '\\score { \\relative c\' { \\set Score.tempoHideNote = ##t \\tempo "Allegro" 4 = 140 c4 d e f } }',
      '',
    );
    expect(metronomeMidi.has(mHideProp)).toBe(false);

    const mMidiOnly = makeMidi();
    lilyExpression(
      mMidiOnly,
      '\\score { \\relative c\' { \\tempo "Adagio" c4 d e f } \\midi { \\tempo 4 = 54 } }',
      '',
    );
    expect(metronomeMidi.has(mMidiOnly)).toBe(false);

    const mWholes = makeMidi();
    lilyExpression(
      mWholes,
      "\\score { \\relative c' { c4 d e f } \\midi { \\context { \\Score tempoWholesPerMinute = #(ly:make-moment 120/4) } } }",
      '',
    );
    expect(metronomeMidi.has(mWholes)).toBe(false);

    // Hidden LilyPond MetronomeMark overrides (e.g. Träumerei transparent rit hacks, \omit, \hide, stencil = ##f)
    for (const hiddenSnippet of [
      "\\score { \\relative c' { \\override Score.MetronomeMark.transparent = ##t \\tempo 4 = 56 c4 d e f } }",
      "\\score { \\relative c' { \\override Score.MetronomeMark #'transparent = ##t \\tempo 4 = 64 c4 d e f } }",
      "\\score { \\relative c' { \\omit Score.MetronomeMark \\tempo 4 = 72 c4 d e f } }",
      "\\score { \\relative c' { \\hide MetronomeMark \\tempo 4 = 80 c4 d e f } }",
      "\\score { \\relative c' { \\override Score.MetronomeMark.stencil = ##f \\tempo 4 = 90 c4 d e f } }",
    ]) {
      const mHidden = makeMidi();
      lilyExpression(mHidden, hiddenSnippet, '');
      expect(metronomeMidi.has(mHidden), hiddenSnippet).toBe(false);
    }

    // Pure cosmetic MetronomeMark styling (font-size/padding) still counts as a genuine printed metronome!
    const mStyledMetro = makeMidi();
    lilyExpression(
      mStyledMetro,
      "\\score { \\relative c' { \\override Score.MetronomeMark.font-size = 1 \\tempo 4 = 84 c4 d e f } }",
      '',
    );
    expect(metronomeMidi.has(mStyledMetro)).toBe(true);
  });

  it('ignores hidden <metronome print-object="no"> and mid-piece playback-hack clusters in MusicXML while honoring genuine opening marks', async () => {
    const makeXml = (measuresBody: string) =>
      `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">${measuresBody}</part>
</score-partwise>`;

    const noteXml =
      '<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note>';
    const attrXml =
      '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>';
    const metDir = (bpm: number, extra = '') =>
      `<direction${extra}><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${bpm}</per-minute></metronome></direction-type><sound tempo="${bpm}"/></direction>`;

    // 1. Genuine opening printed metronome -> hasMetronome = true
    const openingXml = makeXml(
      `<measure number="1">${attrXml}${metDir(120)}${noteXml}</measure><measure number="2">${noteXml}</measure>`,
    );
    const parsedOpening = await parseDirectScoreFile(new File([openingXml], 'opening.musicxml'));
    expect(metronomeMidi.has(parsedOpening.midi)).toBe(true);

    // 2. Hidden <direction print-object="no"><metronome> -> hasMetronome = false
    const hiddenXml = makeXml(
      `<measure number="1">${attrXml}${metDir(188, ' print-object="no"')}${noteXml}</measure><measure number="2">${noteXml}</measure>`,
    );
    const parsedHidden = await parseDirectScoreFile(new File([hiddenXml], 'hidden.musicxml'));
    expect(metronomeMidi.has(parsedHidden.midi)).toBe(false);

    // 3. MuseScore mid-piece playback-hack cluster (4 visible metronomes across later bars) -> hasMetronome = false
    const clusterXml = makeXml(
      `<measure number="1">${attrXml}${metDir(188)}${noteXml}</measure>` +
        `<measure number="2">${noteXml}</measure>` +
        `<measure number="3">${metDir(170)}${noteXml}</measure>` +
        `<measure number="4">${metDir(150)}${noteXml}</measure>` +
        `<measure number="5">${metDir(188)}${noteXml}</measure>`,
    );
    const parsedCluster = await parseDirectScoreFile(new File([clusterXml], 'cluster.musicxml'));
    expect(metronomeMidi.has(parsedCluster.midi)).toBe(false);
  });
});

describe('OpuslinTempoCalibrator', () => {
  it('produces a 100% BPM-blind fingerprint and finite ensemble prediction', () => {
    const sSlow = makeWaltzScore({ bpm: 95 });
    const sFast = makeWaltzScore({ bpm: 185 });
    const fSlow = extractOpuslinV4Features(sSlow);
    const fFast = extractOpuslinV4Features(sFast);
    const fpSlow = extractTempoFingerprint(
      fSlow.features,
      sSlow.notes.length,
      fSlow.barFeatures,
      fSlow.nBars,
    );
    const fpFast = extractTempoFingerprint(
      fFast.features,
      sFast.notes.length,
      fFast.barFeatures,
      fFast.nBars,
    );

    expect(fpSlow.length).toBe(128);
    let maxDiff = 0;
    for (let i = 0; i < 128; i++) maxDiff = Math.max(maxDiff, Math.abs(fpSlow[i] - fpFast[i]));
    expect(maxDiff).toBeLessThan(1e-5);

    const pred = predictConcertTempoFromFingerprint(fpSlow);
    expect(pred.predBpm).toBeGreaterThan(70);
    expect(pred.predBpm).toBeLessThan(260);
    expect(pred.sigmaOct).toBeGreaterThan(0.12);
    expect(pred.sigmaOct).toBeLessThan(0.8);
  });

  it('rescues a grossly mis-tagged tempo while enforcing metronome, multi-tempo, slow-word, and sparse-slow guards', () => {
    // 1. Grossly slow-tagged score (50 BPM vs ~104 BPM musical texture) -> rescued upward
    const slowTagged = makeWaltzScore({ bpm: 50 });
    const f1 = extractOpuslinV4Features(slowTagged);
    const r1 = calibrateConcertTempo(slowTagged, f1.features, f1.barFeatures, f1.nBars);
    expect(r1.applied).toBe(true);
    expect(r1.scale).toBeGreaterThan(1.25);

    // 2. Printed metronome lock -> never touched
    const locked = makeWaltzScore({ bpm: 50, hasMetronome: true });
    const f2 = extractOpuslinV4Features(locked);
    expect(calibrateConcertTempo(locked, f2.features, f2.barFeatures, f2.nBars).applied).toBe(
      false,
    );

    // 3. Multi-tempo movement -> never touched
    const multi = makeWaltzScore({ bpm: 50, multiTempo: true });
    const f3 = extractOpuslinV4Features(multi);
    expect(calibrateConcertTempo(multi, f3.features, f3.barFeatures, f3.nBars).applied).toBe(false);

    // 4. Explicit slow tempo word (Lento/Adagio) -> never sped up
    const slowWord = makeWaltzScore({ bpm: 50, tempoAbs: -0.6 });
    const f4 = extractOpuslinV4Features(slowWord);
    expect(calibrateConcertTempo(slowWord, f4.features, f4.barFeatures, f4.nBars).applied).toBe(
      false,
    );

    // 5. Sparse contemplative slow 3/4 (Gymnopedie texture) -> never sped up
    const sparse = makeWaltzScore({ bpm: 60, sparseSlow: true });
    const f5 = extractOpuslinV4Features(sparse);
    expect(calibrateConcertTempo(sparse, f5.features, f5.barFeatures, f5.nBars).applied).toBe(
      false,
    );

    // 6. Brief 2-bar Adagio coda (<10% of notes) does NOT trigger p90/p10 multi-tempo guard
    const withBriefCoda = makeWaltzScore({ bpm: 50, bars: 26 });
    for (const nt of withBriefCoda.notes) {
      if (nt.bar >= 24) nt.bpm = 24; // 2/26 bars = 7.7% -> p10 still 50, p90/p10 = 1.0!
    }
    const f6 = extractOpuslinV4Features(withBriefCoda);
    expect(
      calibrateConcertTempo(withBriefCoda, f6.features, f6.barFeatures, f6.nBars).applied,
    ).toBe(true);

    // 7. Subdivision-density anti-half-tempo floor (Op.25/1 sextuplet texture: fp[120] > 0.55 & notesPerBar >= 16)
    //    Never slashes a dense rapid-subdivision etude below 0.80x even if the BPM-blind MLP predicts half-tempo!
    const sextupletNotes: InputNote[] = [];
    const etudeBpm = 104;
    const etudeSpq = 60 / etudeBpm;
    for (let b = 0; b < 16; b++) {
      for (let k = 0; k < 24; k++) {
        const q = b * 4 + k / 6;
        sextupletNotes.push({
          p: 52 + ((k * 5 + b) % 24),
          s: q * etudeSpq,
          d: (1 / 6) * etudeSpq,
          v: 68,
          quarter: q,
          length: 1 / 6, // 0.1667q < 0.18q -> fp[120] = 1.0!
          voice: k % 2 === 0 ? 1 : 2,
          divisions: 480,
          bar: b,
          barStart: b * 4,
          numerator: 4,
          denominator: 4,
          bpm: etudeBpm,
          tempoStart: 0,
          dynamic: 0,
          dynamicStart: 0,
          slurBeam: [],
          notation: [],
        });
      }
    }
    const denseEtude: ModelScore = { notes: sextupletNotes, pedals: [], composer: '' };
    const f7 = extractOpuslinV4Features(denseEtude);
    const r7 = calibrateConcertTempo(denseEtude, f7.features, f7.barFeatures, f7.nBars);
    expect(r7.scale).toBeGreaterThanOrEqual(0.8);
  });

  it('asymmetric clampStyledTempoBias preserves full ±0.24 below 130 BPM and bounds fast Prestos cleanly', () => {
    // Below 130 BPM: full expressive range in both directions
    expect(clampStyledTempoBias(0.24, 0.24, 96)).toBeCloseTo(0.24, 6);
    expect(clampStyledTempoBias(-0.24, 0.24, 96)).toBeCloseTo(-0.24, 6);

    // Fast Presto (>= 165 BPM): positive ceiling <= +0.11, negative floor >= -0.16
    expect(clampStyledTempoBias(0.24, 0.24, 165)).toBeCloseTo(0.11, 6);
    expect(clampStyledTempoBias(-0.24, 0.24, 165)).toBeCloseTo(-0.16, 6);

    // Score already faster than confident neural prediction (eff=165 > pred=145, sig=0.26): extra upward damping!
    const damped = clampStyledTempoBias(0.14, 0.24, 165, 145, 0.26);
    expect(damped).toBeLessThan(0.1);
    expect(damped).toBeGreaterThan(0.05);
  });
});

describe('NY Steinway Model B Mellow SF3 soundbank', () => {
  const sfPath = resolve(process.cwd(), 'public/soundfonts/ny_steinway_b_v2.sf3');

  it('exposes Abbey Steinway D as default and replaces single-layer Nice Steinway with 7-layer NY Steinway Model B Mellow', () => {
    expect(DEFAULT_TIMBRE_ID).toBe('abbey_steinway_d');
    const ny = PIANO_PRESETS.find((p) => p.id === 'ny_steinway_b_mellow');
    expect(ny).toBeDefined();
    expect(ny?.sf2Url).toContain('/soundfonts/ny_steinway_b_v2.sf3');
    expect(PIANO_PRESETS.find((p) => p.id === 'nice_steinway_v38')).toBeUndefined();
  });

  it.skipIf(!existsSync(sfPath))(
    'promotes S&S Mellow Model B to program 0 with even 7-velocity-layer response across D5..G5',
    async () => {
      const raw = readFileSync(sfPath);
      const bank = SoundBankLoader.fromArrayBuffer(Uint8Array.from(raw).buffer);
      const p0 = bank.presets.find((p) => p.program === 0);
      expect(p0?.name).toContain('Mellow');

      const measureLevel = async (pitch: number, vel = 62) => {
        const rate = 44100;
        const len = Math.round(rate * 0.15);
        const synth = new SpessaSynthProcessor(rate, { eventsEnabled: false });
        synth.soundBankManager.addSoundBank(bank, 'grand');
        await synth.ready;
        synth.controllerChange(0, 91, 0);
        synth.noteOn(0, pitch, vel);
        const L = new Float32Array(len);
        const R = new Float32Array(len);
        for (let i = 0; i < len; i += 128) synth.process(L, R, i, Math.min(128, len - i));
        let pk = 0;
        let energy = 0;
        for (let i = 0; i < len; i++) {
          pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
          energy += L[i] * L[i] + R[i] * R[i];
        }
        return {
          rmsDb: 10 * Math.log10(energy / (2 * len) + 1e-12),
          peakDb: 20 * Math.log10(pk + 1e-9),
        };
      };

      const levels = await Promise.all([74, 75, 76, 77, 79].map((p) => measureLevel(p)));
      const rmsVals = levels.map((m) => m.rmsDb);
      const peakVals = levels.map((m) => m.peakDb);
      // v2 is stereo phase-aligned & RMS-leveled (0.83 dB RMS spread vs v1's peak-only leveling)
      expect(Math.max(...rmsVals) - Math.min(...rmsVals)).toBeLessThan(1.2);
      expect(Math.max(...peakVals) - Math.min(...peakVals)).toBeLessThan(2.5);
    },
  );
});

describe('FinalEncore G275 30x8 SF3 soundbank', () => {
  const sfPath = resolve(process.cwd(), 'public/soundfonts/finalencore_g275.sf3');

  it('registers FinalEncore G275 concert grand without replacing default Abbey Steinway D', () => {
    expect(DEFAULT_TIMBRE_ID).toBe('abbey_steinway_d');
    const g275 = PIANO_PRESETS.find((p) => p.id === 'finalencore_g275');
    expect(g275).toBeDefined();
    expect(g275?.sf2Url).toContain('/soundfonts/finalencore_g275.sf3');
    expect(g275?.sizeLabel).toBe('18 MB');
  });

  it.skipIf(!existsSync(sfPath))(
    'ships 30-zone x 8-velocity stereo SF3 with zero runtime smoothing merges and monotonic velocity seams',
    async () => {
      const raw = readFileSync(sfPath);
      const bank = SoundBankLoader.fromArrayBuffer(Uint8Array.from(raw).buffer);
      const p0 = bank.presets.find((p) => p.program === 0);
      expect(p0?.name).toContain('G275');
      expect(bank.samples.length).toBe(480);
      expect(smoothPianoSoundBank(bank)).toBe(0);

      const measureRmsDb = async (pitch: number, vel: number) => {
        const rate = 44100;
        const len = Math.round(rate * 0.2);
        const synth = new SpessaSynthProcessor(rate, { eventsEnabled: false });
        synth.soundBankManager.addSoundBank(bank, 'grand');
        await synth.ready;
        synth.controllerChange(0, 91, 0);
        synth.noteOn(0, pitch, vel);
        const L = new Float32Array(len);
        const R = new Float32Array(len);
        for (let i = 0; i < len; i += 128) synth.process(L, R, i, Math.min(128, len - i));
        let e = 0;
        for (let i = 0; i < len; i++) e += L[i] * L[i] + R[i] * R[i];
        return 10 * Math.log10(e / (2 * len) + 1e-12);
      };

      const contour = await Promise.all([74, 75, 76, 77, 79].map((p) => measureRmsDb(p, 72)));
      expect(Math.max(...contour) - Math.min(...contour)).toBeLessThan(2.0);

      const vels = [16, 30, 46, 62, 78, 94, 109, 124];
      const ladder = await Promise.all(vels.map((v) => measureRmsDb(60, v)));
      for (let i = 1; i < ladder.length; i++) {
        expect(ladder[i]).toBeGreaterThan(ladder[i - 1] + 0.5);
      }
    },
  );
});
