import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import { restoreArpeggios, type RawArpeggioAnnotation, type SimpleNote } from '@/engine/arpeggio';
import type { ScoreOrnament } from '@/engine/ornaments';
import { performanceToScoreTime, scoreToPerformanceTime } from '@/engine/performanceClock';
import { ScoreAlignmentEngine } from '@/engine/scoreFollow/alignmentEngine';
import { PageTurnController } from '@/engine/scoreFollow/pageTurnController';
import { compileScoreForFollow } from '@/engine/scoreFollow/scoreModel';
import type {
  AcousticObservation,
  CompiledBarSpan,
  CompiledScore,
  FollowEstimate,
  ScoreEvent,
  StandLayoutSnapshot,
} from '@/engine/scoreFollow/types';
import { DenseReferenceAlignmentEngine } from './helpers/denseAlignmentReference';

function makeCompiledScore(groupCount = 4, barsPerGroup = 4, barDuration = 2.0): CompiledScore {
  const bars = [];
  let timelineIndex = 0;
  for (let g = 0; g < groupCount; g++) {
    for (let b = 0; b < barsPerGroup; b++) {
      const scoreStart = timelineIndex * barDuration;
      bars.push({
        timelineIndex,
        measureNumber: timelineIndex + 1,
        rowIndex: g,
        pass: 0,
        scoreStart,
        scoreEnd: scoreStart + barDuration,
        firstEventIndex: timelineIndex,
        lastEventIndex: timelineIndex,
        sectionStartBarIndex: 0,
      });
      timelineIndex++;
    }
  }
  return {
    events: [],
    bars,
    totalScoreDuration: timelineIndex * barDuration,
    hasTwoHands: true,
    medianIoi: 0.5,
  };
}

function makeLayout(overrides?: Partial<StandLayoutSnapshot>): StandLayoutSnapshot {
  return {
    systemsPerGroup: 1,
    groupCount: 4,
    groupFirstBar: [1, 5, 9, 13],
    groupLastBar: [4, 8, 12, 16],
    groupFirstRow: [0, 1, 2, 3],
    groupLastRow: [0, 1, 2, 3],
    half: true,
    first: 0,
    second: 1,
    base: 0,
    preview: false,
    ...overrides,
  };
}

function makeEstimate(overrides: Partial<FollowEstimate> = {}): FollowEstimate {
  return {
    timeSec: 1.0,
    eventIndex: 0,
    scoreTime: 1.0,
    timelineIndex: 0,
    measureNumber: 1,
    rowIndex: 0,
    cueIndex: 0,
    pass: 0,
    tempoRatio: 1.0,
    confidence: 0.85,
    tuningCents: 0,
    level: 0.5,
    listeningActive: true,
    relocalized: false,
    ...overrides,
  };
}

describe('PageTurnController', () => {
  it('holds position while playing the leading group and triggers half-page pre-turn near end of trailing group', () => {
    const score = makeCompiledScore(4, 4, 2.0);
    const layout = makeLayout({ half: true, first: 0, second: 1, base: 0, preview: false });
    const controller = new PageTurnController('smart');

    // Playing near end of leading group (row 0): trailing group 1 is already visible -> NO turn
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 7.0,
          scoreTime: 7.0,
          timelineIndex: 3,
          measureNumber: 4,
          rowIndex: 0,
        }),
        layout,
      ),
    ).toEqual({ action: 'none' });

    // Enter lookahead zone at the end of trailing group 1 (bar 8, scoreTime = 14.5 -> 1.5s remaining)
    const firstTick = controller.evaluate(
      score,
      makeEstimate({
        timeSec: 14.5,
        scoreTime: 14.5,
        timelineIndex: 7,
        measureNumber: 8,
        rowIndex: 1,
      }),
      layout,
    );
    // Requires sustained hold >= 0.24s before firing
    expect(firstTick.action).toBe('none');

    const confirmed = controller.evaluate(
      score,
      makeEstimate({
        timeSec: 14.8,
        scoreTime: 14.8,
        timelineIndex: 7,
        measureNumber: 8,
        rowIndex: 1,
      }),
      layout,
    );
    expect(confirmed.action).toBe('turn_next');
  });

  it('enforces confidence gate, post-turn cooldown, and manual-override lockout', () => {
    const score = makeCompiledScore(4, 4, 2.0);
    const layout = makeLayout();
    const controller = new PageTurnController('smart');

    // Low confidence (< 0.42) never turns
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 14.5,
          scoreTime: 14.5,
          timelineIndex: 7,
          rowIndex: 1,
          confidence: 0.25,
        }),
        layout,
      ).action,
    ).toBe('none');
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 15.2,
          scoreTime: 15.2,
          timelineIndex: 7,
          rowIndex: 1,
          confidence: 0.3,
        }),
        layout,
      ).action,
    ).toBe('none');

    // Manual override locks out auto turns for 1.5s
    controller.notifyManualAction(15.0);
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 15.8,
          scoreTime: 15.8,
          timelineIndex: 7,
          rowIndex: 1,
          confidence: 0.95,
        }),
        layout,
      ).action,
    ).toBe('none');

    // After manual lockout expires (> 16.5s) + confirmation hold (>= 0.24s)
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 16.6,
          scoreTime: 15.0,
          timelineIndex: 7,
          rowIndex: 1,
          confidence: 0.95,
        }),
        layout,
      ).action,
    ).toBe('none');
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 16.9,
          scoreTime: 15.3,
          timelineIndex: 7,
          rowIndex: 1,
          confidence: 0.95,
        }),
        layout,
      ).action,
    ).toBe('turn_next');

    // Immediately after turning, cooldown blocks a second turn within 1.3s
    const nextLayout = makeLayout({ first: 2, second: 1, base: 0, preview: true });
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 17.5,
          scoreTime: 23.0,
          timelineIndex: 11,
          rowIndex: 2,
          confidence: 0.95,
        }),
        nextLayout,
      ).action,
    ).toBe('none');
  });

  it('rejects unverified distant global teleports while honoring verified phrase_reloc and written repeats', () => {
    const score = makeCompiledScore(6, 4, 2.0);
    const layout = makeLayout({
      groupCount: 6,
      groupFirstBar: [1, 5, 9, 13, 17, 21],
      groupLastBar: [4, 8, 12, 16, 20, 24],
      groupFirstRow: [0, 1, 2, 3, 4, 5],
      groupLastRow: [0, 1, 2, 3, 4, 5],
      first: 0,
      second: 1,
      base: 0,
    });
    const controller = new PageTurnController('smart');

    // Unverified global teleport to group 5 must NEVER hijack the user's open spread
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 5.0,
          timelineIndex: 20,
          measureNumber: 21,
          rowIndex: 5,
          jumpKind: 'global',
        }),
        layout,
      ),
    ).toEqual({ action: 'none' });

    // Verified cross-page phrase_reloc jumps immediately
    const reloc = controller.evaluate(
      score,
      makeEstimate({
        timeSec: 6.0,
        timelineIndex: 16,
        measureNumber: 17,
        rowIndex: 4,
        jumpKind: 'phrase_reloc',
        confidence: 0.72,
      }),
      layout,
    );
    expect(reloc).toMatchObject({ action: 'jump_bar', targetBar: 17, targetPreview: false });

    // Written repeat back from group 2 to group 0 jumps after REPEAT_HOLD_SEC (0.14s)
    const laterLayout = makeLayout({ first: 2, second: 3, base: 2 });
    controller.reset();
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 20.0,
          timelineIndex: 0,
          measureNumber: 1,
          rowIndex: 0,
          jumpKind: 'repeat',
          confidence: 0.8,
        }),
        laterLayout,
      ).action,
    ).toBe('none');
    expect(
      controller.evaluate(
        score,
        makeEstimate({
          timeSec: 20.2,
          timelineIndex: 0,
          measureNumber: 1,
          rowIndex: 0,
          jumpKind: 'repeat',
          confidence: 0.8,
        }),
        laterLayout,
      ),
    ).toMatchObject({ action: 'jump_bar', targetBar: 1 });
  });
});

describe('performanceClock', () => {
  it('maps score time <-> performance time monotonically and anchors rolled chords to earliest attack', () => {
    const notes = [
      // Rolled chord at scoreTime = 1.0 (played at 1.05, 1.12, 1.18 -> anchor should be 1.05)
      { scoreTime: 1.0, s: 1.18 },
      { scoreTime: 1.0, s: 1.05 },
      { scoreTime: 1.0, s: 1.12 },
      // Next beat with rubato stretch: scoreTime = 2.0 -> played at 2.45
      { scoreTime: 2.0, s: 2.45 },
    ];
    const toPerf = scoreToPerformanceTime(notes);
    const toScore = performanceToScoreTime(notes);

    expect(toPerf(0)).toBe(0);
    expect(toPerf(1.0)).toBeCloseTo(1.05, 4);
    expect(toPerf(1.5)).toBeCloseTo(1.75, 4);
    expect(toPerf(2.0)).toBeCloseTo(2.45, 4);
    // Beyond last anchor, extrapolates at unit tempo
    expect(toPerf(3.0)).toBeCloseTo(3.45, 4);

    // Exact inverse within monotonic segment
    expect(toScore(toPerf(1.5))).toBeCloseTo(1.5, 4);
    expect(toScore(toPerf(2.0))).toBeCloseTo(2.0, 4);
  });
});

describe('restoreArpeggios', () => {
  it('rolls simultaneous annotated chords bottom-to-top while preserving AI rolls >= 280ms', () => {
    const midi = new Midi();
    const tr = midi.addTrack();
    const ppq = midi.header.ppq;
    // Chord 1 at tick 0: C4, E4, G4 (simultaneous in perf -> should be rolled)
    for (const pitch of [60, 64, 67]) {
      tr.addNote({ midi: pitch, ticks: 0, durationTicks: ppq, velocity: 0.8 });
    }
    // Chord 2 at whole-note 1 (4 beats): C4, E4, G4 (already AI-rolled >= 300ms -> should be preserved)
    for (const pitch of [60, 64, 67]) {
      tr.addNote({ midi: pitch, ticks: ppq * 4, durationTicks: ppq, velocity: 0.8 });
    }

    const perfNotes: SimpleNote[] = [
      { p: 60, s: 0.2, d: 0.5, v: 80 },
      { p: 64, s: 0.2, d: 0.5, v: 80 },
      { p: 67, s: 0.2, d: 0.5, v: 80 },
      { p: 60, s: 2.0, d: 0.8, v: 80 },
      { p: 64, s: 2.16, d: 0.64, v: 80 },
      { p: 67, s: 2.32, d: 0.48, v: 80 },
    ];

    const result = restoreArpeggios(midi, perfNotes, [
      { bar: 1, num: 0, den: 1 },
      { bar: 2, num: 1, den: 1 },
    ]);

    expect(result.arpeggios).toHaveLength(2);
    expect(result.arpeggios[0].action).toBe('restored bottom-to-top roll');
    expect(result.arpeggios[1].action).toBe('preserved (AI already rolled upward)');

    // First chord notes must be strictly ascending in start time by pitch
    const firstChord = result.notes.slice(0, 3);
    expect(firstChord.map((n) => n.p)).toEqual([60, 64, 67]);
    expect(firstChord[0].s).toBeLessThan(firstChord[1].s);
    expect(firstChord[1].s).toBeLessThan(firstChord[2].s);
    // Original input array must not be mutated
    expect(perfNotes[0].s).toBe(0.2);
  });
});

function makeChroma(pitches: number[]): Float32Array {
  const c = new Float32Array(12);
  for (const p of pitches) c[p % 12] += 1;
  let norm = 0;
  for (let i = 0; i < 12; i++) norm += c[i] * c[i];
  if (norm > 0) {
    const inv = 1 / Math.sqrt(norm);
    for (let i = 0; i < 12; i++) c[i] *= inv;
  }
  return c;
}

/**
 * Deterministic multi-page two-hand synthetic score with:
 * - Distinct pitch motifs per bar (so off-page shadow retrieval is unambiguous)
 * - Written repeat sign from Bar 8 back to Bar 1 (`repeatBackToBarIndex` + `repeatFrom`)
 * - Single-hand rest span in Bar 5 (RH silent across 6 events, bridged via `prevRhEvent`/`nextRhEvent`)
 */
function makeSyntheticAlignmentScore(numBars = 24, eventsPerBar = 8, ioi = 0.22): CompiledScore {
  const events: ScoreEvent[] = [];
  const bars: CompiledBarSpan[] = [];
  const numEvents = numBars * eventsPerBar;

  for (let b = 0; b < numBars; b++) {
    const firstEventIndex = b * eventsPerBar;
    const lastEventIndex = firstEventIndex + eventsPerBar - 1;
    bars.push({
      timelineIndex: b,
      measureNumber: b + 1,
      rowIndex: Math.floor(b / 2),
      pass: 0,
      scoreStart: firstEventIndex * ioi,
      scoreEnd: (lastEventIndex + 1) * ioi,
      firstEventIndex,
      lastEventIndex,
      sectionStartBarIndex: Math.floor(b / 8) * 8,
      repeatBackToBarIndex: b === 7 ? 0 : undefined,
      repeatSkipToBarIndex: b === 7 ? 8 : undefined,
    });
  }

  const whiteScale = [0, 2, 4, 5, 7, 9, 11];
  const blackScale = [1, 3, 6, 8, 10];

  for (let e = 0; e < numEvents; e++) {
    const b = Math.floor(e / eventsPerBar);
    const localIdx = e % eventsPerBar;
    // Use disjoint pitch-class sets for Bars 1..16 (white keys) vs Bars 17..24 (black keys)
    // so playing Bar 1..4 while anchored at Bar 17 cleanly triggers off-page shadow retrieval
    // in both neural and DSP modes, while keeping per-bar motifs non-periodic.
    const scale = b >= 16 && b < 24 ? blackScale : whiteScale;
    const rhStep = (b * 5 + localIdx * 2 + b * b) % scale.length;
    const rhOct = 60 + 12 * ((b + localIdx) % 2);
    const rhBase = rhOct + scale[rhStep];
    const rhTop = rhOct + 12 + scale[(rhStep + 2) % scale.length];
    const lhStep = (b * 3 + localIdx + b * b) % scale.length;
    const lhBase = 36 + scale[lhStep];
    // Bar 4 (index 4): RH rests for events 1..6 to exercise single-hand rest bridges
    const rhSilent = b === 4 && localIdx >= 1 && localIdx <= 6;
    const rhOnsetPitches = rhSilent ? [] : [rhBase, Math.min(96, rhTop)];
    const lhOnsetPitches = localIdx % 2 === 0 || rhSilent ? [lhBase] : [];
    const onsetPitches = [...lhOnsetPitches, ...rhOnsetPitches];
    const rhActivePitches = rhSilent ? [] : rhOnsetPitches;
    const lhActivePitches = [lhBase];
    const activePitches = [...lhActivePitches, ...rhActivePitches];

    events.push({
      index: e,
      scoreTime: e * ioi,
      duration: ioi,
      onsetPitches,
      rhOnsetPitches,
      lhOnsetPitches,
      activePitches,
      rhActivePitches,
      lhActivePitches,
      chromaBoth: makeChroma(activePitches),
      chromaRh: makeChroma(rhActivePitches),
      chromaLh: makeChroma(lhActivePitches),
      timelineIndex: b,
      measureNumber: b + 1,
      rowIndex: Math.floor(b / 2),
      cueIndex: localIdx,
      pass: 0,
      isBarStart: localIdx === 0,
      repeatFrom: e === 0 ? [8 * eventsPerBar - 1] : [],
    });
  }

  return {
    events,
    bars,
    totalScoreDuration: numEvents * ioi,
    hasTwoHands: true,
    medianIoi: ioi,
  };
}

function makeLayoutForScore(score: CompiledScore, systemsPerGroup = 2): StandLayoutSnapshot {
  const maxRow = score.bars.at(-1)?.rowIndex ?? 0;
  const groupCount = Math.max(1, Math.ceil((maxRow + 1) / systemsPerGroup));
  const groupFirstBar: number[] = [];
  const groupLastBar: number[] = [];
  const groupFirstRow: number[] = [];
  const groupLastRow: number[] = [];
  for (let g = 0; g < groupCount; g++) {
    const r0 = g * systemsPerGroup;
    const r1 = Math.min(maxRow, r0 + systemsPerGroup - 1);
    const bs = score.bars.filter((b) => b.rowIndex >= r0 && b.rowIndex <= r1);
    groupFirstBar.push(bs[0]?.measureNumber ?? 1);
    groupLastBar.push(bs.at(-1)?.measureNumber ?? 1);
    groupFirstRow.push(r0);
    groupLastRow.push(r1);
  }
  return {
    systemsPerGroup,
    groupCount,
    groupFirstBar,
    groupLastBar,
    groupFirstRow,
    groupLastRow,
    half: true,
    first: 0,
    second: Math.min(1, groupCount - 1),
    base: 0,
    preview: false,
  };
}

function makeObsForEvent(
  ev: ScoreEvent,
  timeSec: number,
  isAttack: boolean,
  isNeural: boolean,
  hand: 'both' | 'rh' | 'lh' = 'both',
): AcousticObservation {
  const onset88 = new Float32Array(88);
  const frame88 = new Float32Array(88);
  const onsetPitches =
    hand === 'rh' ? ev.rhOnsetPitches : hand === 'lh' ? ev.lhOnsetPitches : ev.onsetPitches;
  const activePitches =
    hand === 'rh' ? ev.rhActivePitches : hand === 'lh' ? ev.lhActivePitches : ev.activePitches;
  const chroma12 = new Float32Array(
    hand === 'rh' ? ev.chromaRh : hand === 'lh' ? ev.chromaLh : ev.chromaBoth,
  );
  for (const p of activePitches) {
    frame88[p - 21] = isNeural ? 0.92 : 0.78;
  }
  if (isAttack) {
    for (const p of onsetPitches) {
      onset88[p - 21] = isNeural ? 0.96 : 0.88;
    }
  }
  return {
    timeSec,
    onset88,
    frame88,
    chroma12,
    onsetStrength: isAttack && onsetPitches.length > 0 ? 2.6 : 0.18,
    rms: 0.25,
    pianoActivity: 0.95,
    tuningCents: 0,
    isSilent: false,
    isNeural,
  };
}

function makeSilentObs(timeSec: number, isNeural: boolean): AcousticObservation {
  return {
    timeSec,
    onset88: new Float32Array(88),
    frame88: new Float32Array(88),
    chroma12: new Float32Array(12),
    onsetStrength: 0,
    rms: 0,
    pianoActivity: 0,
    tuningCents: 0,
    isSilent: true,
    isNeural,
  };
}

function expectEstimatesEqual(
  sparse: FollowEstimate,
  dense: FollowEstimate,
  frameLabel: string,
): void {
  expect(sparse.eventIndex, `${frameLabel} eventIndex`).toBe(dense.eventIndex);
  expect(sparse.timelineIndex, `${frameLabel} timelineIndex`).toBe(dense.timelineIndex);
  expect(sparse.measureNumber, `${frameLabel} measureNumber`).toBe(dense.measureNumber);
  expect(sparse.rowIndex, `${frameLabel} rowIndex`).toBe(dense.rowIndex);
  expect(sparse.cueIndex, `${frameLabel} cueIndex`).toBe(dense.cueIndex);
  expect(sparse.pass, `${frameLabel} pass`).toBe(dense.pass);
  expect(sparse.listeningActive, `${frameLabel} listeningActive`).toBe(dense.listeningActive);
  expect(sparse.relocalized, `${frameLabel} relocalized`).toBe(dense.relocalized);
  expect(sparse.jumpKind, `${frameLabel} jumpKind`).toBe(dense.jumpKind);
  expect(Math.abs(sparse.timeSec - dense.timeSec), `${frameLabel} timeSec`).toBeLessThanOrEqual(
    1e-5,
  );
  expect(
    Math.abs(sparse.scoreTime - dense.scoreTime),
    `${frameLabel} scoreTime`,
  ).toBeLessThanOrEqual(1e-5);
  expect(
    Math.abs(sparse.tempoRatio - dense.tempoRatio),
    `${frameLabel} tempoRatio`,
  ).toBeLessThanOrEqual(1e-5);
  expect(
    Math.abs(sparse.confidence - dense.confidence),
    `${frameLabel} confidence`,
  ).toBeLessThanOrEqual(1e-5);
  expect(
    Math.abs(sparse.tuningCents - dense.tuningCents),
    `${frameLabel} tuningCents`,
  ).toBeLessThanOrEqual(1e-5);
  expect(Math.abs(sparse.level - dense.level), `${frameLabel} level`).toBeLessThanOrEqual(1e-5);
  expect(
    Math.abs((sparse.barProgress ?? 0) - (dense.barProgress ?? 0)),
    `${frameLabel} barProgress`,
  ).toBeLessThanOrEqual(1e-5);
}

describe('ScoreAlignmentEngine sparse active-set HSMM', () => {
  it('matches dense reference engine within 1e-5 across cruising, pause-retry, repeat-jump, single-hand, and off-page shadow retrieval', () => {
    const score = makeSyntheticAlignmentScore(24, 8, 0.22);
    const eventsPerBar = 8;

    for (const isNeural of [true, false]) {
      const dt = isNeural ? 512 / 22050 : 256 / 22050;
      const framesPerEvent = Math.max(2, Math.round(0.22 / dt));
      const sparse = new ScoreAlignmentEngine(score, 'both');
      const dense = new DenseReferenceAlignmentEngine(score, 'both');
      const layout = makeLayoutForScore(score, 2);
      sparse.setLayout(layout);
      dense.setLayout(layout);

      let t = 0;
      let frameIdx = 0;
      let sawRepeatJump = false;
      let sawShadowReloc = false;

      const stepBoth = (obs: AcousticObservation, phase: string): FollowEstimate => {
        const sEst = sparse.stepAudio(obs);
        const dEst = dense.stepAudio(obs);
        expectEstimatesEqual(sEst, dEst, `${isNeural ? 'neural' : 'dsp'}:${phase}:f${frameIdx}`);
        if (sEst.jumpKind === 'repeat') sawRepeatJump = true;
        if (sEst.jumpKind === 'phrase_reloc') sawShadowReloc = true;
        frameIdx++;
        return sEst;
      };

      const playRange = (
        startEv: number,
        endEv: number,
        phase: string,
        hand: 'both' | 'rh' | 'lh' = 'both',
      ) => {
        for (let e = startEv; e <= endEv; e++) {
          const ev = score.events[e];
          for (let f = 0; f < framesPerEvent; f++) {
            stepBoth(makeObsForEvent(ev, t, f === 0, isNeural, hand), phase);
            t += dt;
          }
        }
      };

      // 1. Cruising: play Bars 1..3 (events 0..23)
      playRange(0, 3 * eventsPerBar - 1, 'cruising');

      // 2. Pause-retry: 0.9s silence to trigger postPauseSec, then retry Bar 2 (events 8..23)
      const pauseFrames = Math.ceil(0.9 / dt);
      for (let f = 0; f < pauseFrames; f++) {
        stepBoth(makeSilentObs(t, isNeural), 'pause');
        t += dt;
      }
      playRange(eventsPerBar, 3 * eventsPerBar - 1, 'pause-retry');

      // 3. Single-hand RH across Bar 4..6 (Bar 5 has a 6-event RH rest bridged via nextRhEvent)
      playRange(3 * eventsPerBar, 6 * eventsPerBar - 1, 'single-hand-rh', 'rh');

      // 4. Repeat-jump: continue through Bar 7..8 (written repeat back to Bar 1), then play Bar 1..2
      playRange(6 * eventsPerBar, 8 * eventsPerBar - 1, 'pre-repeat');
      playRange(0, 2 * eventsPerBar - 1, 'repeat-jump');
      expect(sawRepeatJump).toBe(true);

      // 5. Off-page shadow retrieval: reanchor to Bar 17 on spread [4, 5], then play Bar 1..4 off-page
      const distantLayout: StandLayoutSnapshot = {
        ...layout,
        first: 4,
        second: 5,
        base: 4,
      };
      sparse.setLayout(distantLayout);
      dense.setLayout(distantLayout);
      sparse.reanchorToMeasure(17);
      dense.reanchorToMeasure(17);
      playRange(0, 4 * eventsPerBar - 1, 'shadow-retrieval');
      expect(sawShadowReloc).toBe(true);

      // 6. Explicit single-hand mode ('rh') parity + MIDI input parity
      const sparseRh = new ScoreAlignmentEngine(score, 'rh');
      const denseRh = new DenseReferenceAlignmentEngine(score, 'rh');
      sparseRh.setLayout(layout);
      denseRh.setLayout(layout);
      let tr = 0;
      for (let e = 3 * eventsPerBar; e < 6 * eventsPerBar; e++) {
        const ev = score.events[e];
        for (let f = 0; f < framesPerEvent; f++) {
          const obs = makeObsForEvent(ev, tr, f === 0, isNeural, 'rh');
          expectEstimatesEqual(
            sparseRh.stepAudio(obs),
            denseRh.stepAudio(obs),
            `${isNeural ? 'neural' : 'dsp'}:explicit-rh:e${e}:f${f}`,
          );
          tr += dt;
        }
      }
    }
  });

  it('evaluates emissions for fewer than 5% of score events per track on cruising frames of a 3,000-event score', () => {
    const score = makeSyntheticAlignmentScore(375, 8, 0.25); // 3,000 events
    expect(score.events.length).toBe(3000);
    const maxAllowedPerTrack = score.events.length * 0.05; // 150 events

    for (const isNeural of [true, false]) {
      const dt = isNeural ? 512 / 22050 : 256 / 22050;
      const engine = new ScoreAlignmentEngine(score, 'both');
      const layout = makeLayoutForScore(score, 2);
      engine.setLayout(layout);

      let maxCruisingPerTrack = 0;
      let cruisingFramesChecked = 0;
      let lastEst = null as FollowEstimate | null;
      const totalFrames = isNeural ? 240 : 480;
      for (let f = 0; f < totalFrames; f++) {
        const t = f * dt;
        const evIdx = Math.min(score.events.length - 1, Math.floor(t / 0.25));
        const ev = score.events[evIdx];
        const isAttack = t - ev.scoreTime < dt * 1.5;
        lastEst = engine.stepAudio(makeObsForEvent(ev, t, isAttack, isNeural, 'both'));
        // After initial lock-in (t >= 1.8s, once fgForwardAdvanceStreak >= 4), every cruising frame
        // must stay strictly below 5% of total score events per track.
        if (t >= 1.8) {
          cruisingFramesChecked++;
          const stats = engine.getLastStepEmissionStats();
          if (stats.maxTrackEmissionEvals > maxCruisingPerTrack) {
            maxCruisingPerTrack = stats.maxTrackEmissionEvals;
          }
        }
      }

      expect(cruisingFramesChecked).toBeGreaterThan(100);
      expect(lastEst?.eventIndex ?? 0).toBeGreaterThan(16);
      expect(maxCruisingPerTrack).toBeGreaterThan(0);
      expect(maxCruisingPerTrack).toBeLessThan(maxAllowedPerTrack);
    }
  });
});

function makeShiftedObs(obs: AcousticObservation, semitoneDelta: number): AcousticObservation {
  const onset88 = new Float32Array(88);
  const frame88 = new Float32Array(88);
  const chroma12 = new Float32Array(12);
  for (let k = 0; k < 88; k++) {
    const dst = k + semitoneDelta;
    if (dst >= 0 && dst < 88) {
      onset88[dst] = obs.onset88[k];
      frame88[dst] = obs.frame88[k];
    }
  }
  for (let c = 0; c < 12; c++) {
    const dst = (((c + semitoneDelta) % 12) + 12) % 12;
    chroma12[dst] = obs.chroma12[c];
  }
  return {
    ...obs,
    onset88,
    frame88,
    chroma12,
  };
}

describe('P0 & P2 Score-Following Engine Upgrades', () => {
  it('separates single-track MIDI hands intelligently across middle C without mutating input Midi', () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const tr = midi.addTrack();
    const ppq = midi.header.ppq;

    // Classic Romantic single-track Nocturne pattern:
    // RH sustains a high singing melody (B4=71 -> C5=72 -> D5=74) while LH plays bass + mid-register
    // waltz chord reaching ABOVE middle C (E4=64, G4=67), impossible for naive midi >= 60 split.
    for (let bar = 0; bar < 4; bar++) {
      const barTick = bar * ppq * 4;
      // Beat 0: Bass note + sustained RH melody
      tr.addNote({ midi: 48, ticks: barTick, durationTicks: ppq, velocity: 0.72 }); // C3 (LH)
      tr.addNote({
        midi: 74 + (bar % 2),
        ticks: barTick,
        durationTicks: ppq * 3.5,
        velocity: 0.85,
      }); // D5/Eb5 (RH held)
      // Beat 1: Mid-register LH triad crossing above middle C while RH still holds D5!
      tr.addNote({ midi: 55, ticks: barTick + ppq, durationTicks: ppq, velocity: 0.6 }); // G3 (LH)
      tr.addNote({ midi: 60, ticks: barTick + ppq, durationTicks: ppq, velocity: 0.6 }); // C4 (LH)
      tr.addNote({ midi: 64, ticks: barTick + ppq, durationTicks: ppq, velocity: 0.6 }); // E4 (LH, > 60!)
      // Beat 2: Repeat LH mid-register triad
      tr.addNote({ midi: 55, ticks: barTick + ppq * 2, durationTicks: ppq, velocity: 0.58 }); // G3 (LH)
      tr.addNote({ midi: 60, ticks: barTick + ppq * 2, durationTicks: ppq, velocity: 0.58 }); // C4 (LH)
      tr.addNote({ midi: 64, ticks: barTick + ppq * 2, durationTicks: ppq, velocity: 0.58 }); // E4 (LH, > 60!)
    }

    const originalNoteCount = tr.notes.length;
    const compiled = compileScoreForFollow(midi, undefined, { composer: 'Chopin' });

    // Input Midi must remain untouched (still 1 track, same notes)
    expect(midi.tracks).toHaveLength(1);
    expect(midi.tracks[0].notes).toHaveLength(originalNoteCount);
    expect(compiled.hasTwoHands).toBe(true);
    expect(compiled.era).toBe('romantic');

    // Beat 1 & Beat 2 triads (G3, C4, E4) while RH holds D5 must be classified as LH, not split at 60!
    const triadEvents = compiled.events.filter(
      (ev) =>
        ev.onsetPitches.includes(55) &&
        ev.onsetPitches.includes(60) &&
        ev.onsetPitches.includes(64),
    );
    expect(triadEvents.length).toBeGreaterThanOrEqual(6);
    for (const ev of triadEvents) {
      expect(ev.lhOnsetPitches).toEqual([55, 60, 64]);
      expect(ev.rhOnsetPitches).toEqual([]);
    }
    // High melody notes on downbeats must stay in RH
    const downbeatEvents = compiled.events.filter((ev) => ev.onsetPitches.includes(48));
    expect(downbeatEvents).toHaveLength(4);
    for (const ev of downbeatEvents) {
      expect(ev.lhOnsetPitches).toContain(48);
      expect(ev.rhOnsetPitches.some((p) => p >= 74)).toBe(true);
    }
  });

  it('tolerates explicit and auto-detected trill oscillations without losing lock or drifting', () => {
    const midi = new Midi();
    midi.header.setTempo(120); // 1 beat = 0.5s
    const tr = midi.addTrack();
    const ppq = midi.header.ppq;

    // Bar 1: Beat 0 C4+E5, Beat 1 trilled G5 (2 beats = 1.0s), Beat 3 resolution A5, Bar 2 B5, C6
    tr.addNote({ midi: 48, ticks: 0, durationTicks: ppq, velocity: 0.8 });
    tr.addNote({ midi: 76, ticks: 0, durationTicks: ppq, velocity: 0.8 });
    tr.addNote({ midi: 79, ticks: ppq, durationTicks: ppq * 2, velocity: 0.85 }); // index 2: trilled G5
    tr.addNote({ midi: 81, ticks: ppq * 3, durationTicks: ppq, velocity: 0.82 }); // index 3: A5
    tr.addNote({ midi: 83, ticks: ppq * 4, durationTicks: ppq, velocity: 0.82 }); // index 4: B5
    tr.addNote({ midi: 84, ticks: ppq * 5, durationTicks: ppq, velocity: 0.85 }); // index 5: C6

    const ornaments: ScoreOrnament[] = [
      {
        index: 2,
        kind: 'trill',
        pitch: 79,
        upper: 81,
        lower: 77,
        start: 'upper',
        writtenGap: 1.0,
        quarterSeconds: 0.5,
        writtenDuration: 1.0,
        period: 'baroque',
      },
    ];

    const compiled = compileScoreForFollow(midi, undefined, { ornaments, composer: 'J.S. Bach' });
    expect(compiled.era).toBe('baroque');
    expect(compiled.events[1].ornamentPitches).toEqual(expect.arrayContaining([79, 81]));

    const engine = new ScoreAlignmentEngine(compiled, 'both');
    const dt = 512 / 22050;
    let t = 0;

    // Play event 0 (C4 + E5) cleanly for 0.5s
    for (let f = 0; f < Math.round(0.5 / dt); f++) {
      engine.stepAudio(makeObsForEvent(compiled.events[0], t, f === 0, true));
      t += dt;
    }

    // Play 8 rapid trill oscillations (upper note 81 -> main 79 alternating every ~125ms)
    const trillPitches = [81, 79, 81, 79, 81, 79, 81, 79];
    let lastTrillEst = null as FollowEstimate | null;
    for (const p of trillPitches) {
      const steps = Math.max(3, Math.round(0.125 / dt));
      for (let f = 0; f < steps; f++) {
        const onset88 = new Float32Array(88);
        const frame88 = new Float32Array(88);
        frame88[p - 21] = 0.92;
        if (f === 0) onset88[p - 21] = 0.96;
        lastTrillEst = engine.stepAudio({
          timeSec: t,
          onset88,
          frame88,
          chroma12: makeChroma([p]),
          onsetStrength: f === 0 ? 2.6 : 0.2,
          rms: 0.25,
          pianoActivity: 0.95,
          tuningCents: 0,
          isSilent: false,
          isNeural: true,
        });
        t += dt;
      }
    }
    // Must remain anchored on or immediately resolving from the trilled event with solid confidence
    expect(lastTrillEst!.eventIndex).toBeGreaterThanOrEqual(1);
    expect(lastTrillEst!.eventIndex).toBeLessThanOrEqual(2);
    expect(lastTrillEst!.confidence).toBeGreaterThan(0.5);

    // Exit trill cleanly onto resolution A5 -> B5 -> C6
    let finalEst = lastTrillEst!;
    for (const evIdx of [2, 3, 4]) {
      for (let f = 0; f < Math.round(0.5 / dt); f++) {
        finalEst = engine.stepAudio(makeObsForEvent(compiled.events[evIdx], t, f === 0, true));
        t += dt;
      }
    }
    expect(finalEst.eventIndex).toBe(4);

    // Also verify automatic rapid-alternation trill detection when no annotations are supplied
    const autoMidi = new Midi();
    autoMidi.header.setTempo(120);
    const atr = autoMidi.addTrack();
    const stepTicks = Math.round(ppq * 0.12); // 60ms rapid alternation
    for (let i = 0; i < 6; i++) {
      atr.addNote({
        midi: i % 2 === 0 ? 72 : 74,
        ticks: i * stepTicks,
        durationTicks: stepTicks,
        velocity: 0.8,
      });
    }
    const autoCompiled = compileScoreForFollow(autoMidi);
    expect(autoCompiled.events[0].ornamentPitches).toEqual(expect.arrayContaining([72, 74]));
  });

  it('handles rolled arpeggios and 100ms LH->RH hand-asynchrony without double-advancing', () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const rh = midi.addTrack();
    rh.name = 'Right Hand';
    const lh = midi.addTrack();
    lh.name = 'Left Hand';
    const ppq = midi.header.ppq;

    // Beat 0: lead-in chord; Beat 1: wide rolled arpeggio (C3, G3, E4, C5); Beat 2: D3+F4+D5; Beat 3: G3+G4+B4
    lh.addNote({ midi: 43, ticks: 0, durationTicks: ppq, velocity: 0.78 });
    rh.addNote({ midi: 67, ticks: 0, durationTicks: ppq, velocity: 0.82 });

    lh.addNote({ midi: 48, ticks: ppq, durationTicks: ppq, velocity: 0.75 });
    lh.addNote({ midi: 55, ticks: ppq, durationTicks: ppq, velocity: 0.75 });
    rh.addNote({ midi: 64, ticks: ppq, durationTicks: ppq, velocity: 0.8 });
    rh.addNote({ midi: 72, ticks: ppq, durationTicks: ppq, velocity: 0.88 });

    lh.addNote({ midi: 50, ticks: ppq * 2, durationTicks: ppq, velocity: 0.78 });
    rh.addNote({ midi: 65, ticks: ppq * 2, durationTicks: ppq, velocity: 0.8 });
    rh.addNote({ midi: 74, ticks: ppq * 2, durationTicks: ppq, velocity: 0.85 });

    lh.addNote({ midi: 55, ticks: ppq * 3, durationTicks: ppq, velocity: 0.78 });
    rh.addNote({ midi: 71, ticks: ppq * 3, durationTicks: ppq, velocity: 0.85 });

    const arpeggios: RawArpeggioAnnotation[] = [{ bar: 1, num: 1, den: 4 }];
    const compiled = compileScoreForFollow(midi, undefined, { arpeggios, composer: 'Chopin' });

    expect(compiled.events[1].isArpeggio).toBe(true);
    expect(compiled.events[1].rolledSpanSec ?? 0).toBeGreaterThanOrEqual(0.08);

    const engine = new ScoreAlignmentEngine(compiled, 'both');
    const dt = 512 / 22050;
    let t = 0;

    // Event 0 cleanly
    for (let f = 0; f < Math.round(0.5 / dt); f++) {
      engine.stepAudio(makeObsForEvent(compiled.events[0], t, f === 0, true));
      t += dt;
    }

    // Event 1 rolled across 105ms: LH bass (48, 55) at +0ms, E4 (64) at +55ms, RH top C5 (72) at +105ms
    const rollFrames = Math.round(0.5 / dt);
    let afterRollEst = null as FollowEstimate | null;
    for (let f = 0; f < rollFrames; f++) {
      const rel = f * dt;
      const onset88 = new Float32Array(88);
      const frame88 = new Float32Array(88);
      const active: number[] = [48, 55];
      if (f === 0) {
        onset88[48 - 21] = 0.94;
        onset88[55 - 21] = 0.92;
      }
      if (rel >= 0.055) active.push(64);
      if (Math.abs(rel - 0.055) < dt * 0.6) onset88[64 - 21] = 0.94;
      if (rel >= 0.105) active.push(72);
      if (Math.abs(rel - 0.105) < dt * 0.6) onset88[72 - 21] = 0.96;
      for (const p of active) frame88[p - 21] = 0.9;
      const isStrike = onset88.some((v) => v > 0.5);
      afterRollEst = engine.stepAudio({
        timeSec: t,
        onset88,
        frame88,
        chroma12: makeChroma(active),
        onsetStrength: isStrike ? 2.5 : 0.2,
        rms: 0.26,
        pianoActivity: 0.95,
        tuningCents: 0,
        isSilent: false,
        isNeural: true,
      });
      t += dt;
    }

    // Must land squarely on event 1 (not stall at 0, not double-advance to 2!)
    expect(afterRollEst!.eventIndex).toBe(1);
    expect(afterRollEst!.confidence).toBeGreaterThan(0.55);

    // Then advance cleanly to events 2 and 3
    let finalEst = afterRollEst!;
    for (const evIdx of [2, 3]) {
      for (let f = 0; f < Math.round(0.5 / dt); f++) {
        finalEst = engine.stepAudio(makeObsForEvent(compiled.events[evIdx], t, f === 0, true));
        t += dt;
      }
    }
    expect(finalEst.eventIndex).toBe(3);
  });

  it('forgivingly whitelists lingering sustain-pedal frame resonance while still rejecting fresh wrong-note onsets', () => {
    const midi = new Midi();
    midi.header.setTempo(90); // 0.667s per beat
    const tr = midi.addTrack();
    const ppq = midi.header.ppq;
    const chords = [
      [48, 55, 64], // C major
      [53, 60, 69], // F major
      [55, 62, 71], // G major
      [48, 55, 64, 72], // C major resolution
    ];
    chords.forEach((chord, idx) => {
      for (const p of chord) {
        tr.addNote({ midi: p, ticks: idx * ppq, durationTicks: ppq, velocity: 0.78 });
      }
    });

    const compiled = compileScoreForFollow(midi, undefined, { composer: 'Debussy' });
    expect(compiled.era).toBe('impressionist');
    const engine = new ScoreAlignmentEngine(compiled, 'both');
    const dt = 512 / 22050;
    let t = 0;

    // Play Chord 0 cleanly
    for (let f = 0; f < Math.round(0.65 / dt); f++) {
      engine.stepAudio(makeObsForEvent(compiled.events[0], t, f === 0, true));
      t += dt;
    }

    // Play Chord 1 while Chord 0 lingers loudly in frame88 (damper pedal down!)
    let pedalEst = null as FollowEstimate | null;
    for (let f = 0; f < Math.round(0.65 / dt); f++) {
      const obs = makeObsForEvent(compiled.events[1], t, f === 0, true);
      for (const p of chords[0]) obs.frame88[p - 21] = 0.84;
      pedalEst = engine.stepAudio(obs);
      t += dt;
    }
    expect(pedalEst!.eventIndex).toBe(1);
    expect(pedalEst!.confidence).toBeGreaterThan(0.55);

    // Now strike crisp wrong notes (unrelated pitches: C#3, F#3, F#4) instead of Chord 2 -> must NOT advance to Chord 2!
    let wrongEst = pedalEst!;
    for (let f = 0; f < 10; f++) {
      const wrongPitches = [49, 54, 66];
      const onset88 = new Float32Array(88);
      const frame88 = new Float32Array(88);
      for (const p of wrongPitches) {
        frame88[p - 21] = 0.92;
        if (f === 0) onset88[p - 21] = 0.96;
      }
      wrongEst = engine.stepAudio({
        timeSec: t,
        onset88,
        frame88,
        chroma12: makeChroma(wrongPitches),
        onsetStrength: f === 0 ? 2.8 : 0.18,
        rms: 0.28,
        pianoActivity: 0.95,
        tuningCents: 0,
        isSilent: false,
        isNeural: true,
      });
      t += dt;
    }
    expect(wrongEst.eventIndex).toBe(1);
  });

  it('derives Rubato pitchWeights, durationElasticity, and phraseBreath priors and prefers musical breaths in PageTurnController', () => {
    const midi = new Midi();
    midi.header.setTempo(120); // 0.5s/beat
    const rh = midi.addTrack();
    rh.name = 'Right Hand';
    const lh = midi.addTrack();
    lh.name = 'Left Hand';
    const ppq = midi.header.ppq;

    // 4-event phrase ending with a stretched cadential chord & breath gap
    const eventsSpec = [
      {
        tick: 0,
        pitches: [48, 60, 64, 72],
        perfStart: 0.0,
        perfDur: 0.48,
        vels: [82, 42, 40, 102],
      },
      {
        tick: ppq,
        pitches: [53, 60, 65, 74],
        perfStart: 0.5,
        perfDur: 0.48,
        vels: [80, 44, 42, 100],
      },
      {
        tick: ppq * 2,
        pitches: [55, 62, 67, 76],
        perfStart: 1.02,
        perfDur: 0.5,
        vels: [84, 42, 40, 104],
      },
      // Cadential arrival stretched 1.8x in performance with clear breath gap before next phrase!
      {
        tick: ppq * 3,
        pitches: [48, 60, 64, 72],
        perfStart: 1.56,
        perfDur: 0.72,
        vels: [88, 45, 42, 106],
      },
      {
        tick: ppq * 4,
        pitches: [50, 62, 65, 74],
        perfStart: 2.52,
        perfDur: 0.48,
        vels: [78, 44, 40, 96],
      },
    ];
    const perfNotes: Array<{ p: number; s: number; d: number; v?: number; scoreTime?: number }> =
      [];
    for (const sp of eventsSpec) {
      const scoreTime = (sp.tick / ppq) * 0.5;
      sp.pitches.forEach((p, i) => {
        const track = p < 60 ? lh : rh;
        track.addNote({ midi: p, ticks: sp.tick, durationTicks: ppq, velocity: sp.vels[i] / 127 });
        perfNotes.push({ p, s: sp.perfStart, d: sp.perfDur, v: sp.vels[i], scoreTime });
      });
    }

    const compiled = compileScoreForFollow(midi, undefined, {
      composer: 'Chopin',
      performanceNotes: perfNotes,
    });

    // Soprano (index 3) and bass (index 0) must carry higher pitchWeights than quiet inner voices (indices 1, 2)
    const ev0 = compiled.events[0];
    expect(ev0.pitchWeights).toBeDefined();
    expect(ev0.pitchWeights!.length).toBe(4);
    expect(ev0.pitchWeights![3]).toBeGreaterThan(ev0.pitchWeights![1]);
    expect(ev0.pitchWeights![0]).toBeGreaterThan(ev0.pitchWeights![2]);

    // Stretched cadential arrival (event 3: scoreDur=0.5s, perfIoi=0.96s -> 1.92x + breath gap)
    const cadenceEv = compiled.events[3];
    expect(cadenceEv.durationElasticity ?? 1).toBeGreaterThan(1.1);
    expect(cadenceEv.phraseBreath ?? 0).toBeGreaterThanOrEqual(0.5);

    // PageTurnController must honor strong phraseBreath with faster confirmation hold (0.15s vs 0.24s)
    const score = makeCompiledScore(4, 4, 2.0);
    score.events = Array.from({ length: 16 }, (_, idx) => ({
      index: idx,
      scoreTime: idx * 2.0,
      duration: 0.25,
      onsetPitches: [60],
      rhOnsetPitches: [60],
      lhOnsetPitches: [],
      activePitches: [60],
      rhActivePitches: [60],
      lhActivePitches: [],
      chromaBoth: makeChroma([60]),
      chromaRh: makeChroma([60]),
      chromaLh: makeChroma([]),
      timelineIndex: idx,
      measureNumber: idx + 1,
      rowIndex: Math.floor(idx / 4),
      cueIndex: 0,
      pass: 0,
      isBarStart: false,
      repeatFrom: [],
      phraseBreath: idx === 7 ? 0.85 : 0.0,
    }));
    const layout = makeLayout({ half: true, first: 0, second: 1, base: 0, preview: false });
    const ctrl = new PageTurnController('smart');
    // Enter lookahead zone on event 7 (phraseBreath = 0.85 -> requiredHold = 0.15s)
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 14.5,
          scoreTime: 14.5,
          eventIndex: 7,
          timelineIndex: 7,
          measureNumber: 8,
          rowIndex: 1,
        }),
        layout,
      ).action,
    ).toBe('none');
    // After 0.17s (< 0.24s default, >= 0.15s strong breath), triggers cleanly!
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 14.67,
          scoreTime: 14.67,
          eventIndex: 7,
          timelineIndex: 7,
          measureNumber: 8,
          rowIndex: 1,
        }),
        layout,
      ).action,
    ).toBe('turn_next');
  });

  it('reports monotonic continuous barProgress in [0..1] and resets cleanly across barlines', () => {
    const score = makeSyntheticAlignmentScore(4, 4, 0.25);
    const engine = new ScoreAlignmentEngine(score, 'both');
    const dt = 512 / 22050;
    let t = 0;

    const bar1Progress: number[] = [];
    let bar2FirstProgress: number | undefined;
    for (let e = 0; e < 8; e++) {
      const ev = score.events[e];
      const frames = Math.round(0.25 / dt);
      for (let f = 0; f < frames; f++) {
        const est = engine.stepAudio(makeObsForEvent(ev, t, f === 0, true));
        expect(est.barProgress).toBeDefined();
        expect(est.barProgress!).toBeGreaterThanOrEqual(0);
        expect(est.barProgress!).toBeLessThanOrEqual(1);
        if (est.measureNumber === 1) {
          bar1Progress.push(est.barProgress!);
        } else if (est.measureNumber === 2 && bar2FirstProgress === undefined) {
          bar2FirstProgress = est.barProgress!;
        }
        t += dt;
      }
    }

    expect(bar1Progress.length).toBeGreaterThan(20);
    // Bar 1 progress grows monotonically toward the end of the measure
    expect(bar1Progress.at(-1)!).toBeGreaterThan(bar1Progress[0] + 0.5);
    for (let i = 1; i < bar1Progress.length; i++) {
      expect(bar1Progress[i]).toBeGreaterThanOrEqual(bar1Progress[i - 1] - 1e-6);
    }
    // Crossing into Bar 2 resets progress back into the lower half of the new measure
    expect(bar2FirstProgress).toBeDefined();
    expect(bar2FirstProgress!).toBeLessThan(0.5);
  });

  it('gates out startup speech, room noise, and off-pitch clicks (DistractorGate maxEvent === 0)', () => {
    const score = makeSyntheticAlignmentScore(8, 8, 0.22);
    const engine = new ScoreAlignmentEngine(score, 'both');
    engine.setLayout(makeLayoutForScore(score, 2));
    const dt = 512 / 22050;

    // Collect pitches NOT present in Bar 1's opening events to simulate speech/metronome distractors
    const openingPitches = new Set<number>([
      ...score.events[0].activePitches,
      ...score.events[1].activePitches,
      ...score.events[2].activePitches,
    ]);
    const distractorPitches = [37, 42, 46, 54, 61, 66, 70, 78].filter(
      (p) => !openingPitches.has(p),
    );

    let maxEventIndex = 0;
    let maxConfidence = 0;
    for (let f = 0; f < 130; f++) {
      const t = f * dt;
      const onset88 = new Float32Array(88);
      const frame88 = new Float32Array(88);
      const isClick = f % 17 === 3;
      const active = [
        distractorPitches[f % distractorPitches.length],
        distractorPitches[(f + 2) % distractorPitches.length],
      ];
      for (const p of active) {
        frame88[p - 21] = 0.72;
        if (isClick) onset88[p - 21] = 0.85;
      }
      const est = engine.stepAudio({
        timeSec: t,
        onset88,
        frame88,
        chroma12: makeChroma(active),
        onsetStrength: isClick ? 2.4 : 0.14,
        rms: 0.22,
        pianoActivity: 0.85,
        tuningCents: 0,
        isSilent: false,
        isNeural: true,
      });
      if (est.eventIndex > maxEventIndex) maxEventIndex = est.eventIndex;
      if (est.confidence > maxConfidence) maxConfidence = est.confidence;
    }

    expect(maxEventIndex).toBe(0);
    expect(maxConfidence).toBeLessThan(0.45);
  });

  it('auto-calibrates global semiShift = -1 for A4=415Hz (-100c) Baroque tuning on both neural and DSP frontends', () => {
    const score = makeSyntheticAlignmentScore(8, 8, 0.22);
    for (const isNeural of [true, false]) {
      const dt = isNeural ? 512 / 22050 : 256 / 22050;
      const framesPerEvent = Math.max(3, Math.round(0.22 / dt));
      const engine = new ScoreAlignmentEngine(score, 'both');
      engine.setLayout(makeLayoutForScore(score, 2));

      let t = 0;
      let lastEst = null as FollowEstimate | null;
      for (let e = 0; e < 24; e++) {
        const ev = score.events[e];
        for (let f = 0; f < framesPerEvent; f++) {
          const baseObs = makeObsForEvent(ev, t, f === 0, isNeural);
          lastEst = engine.stepAudio(makeShiftedObs(baseObs, -1));
          t += dt;
        }
      }

      expect(engine.getSemiShift(), `${isNeural ? 'neural' : 'dsp'} semiShift`).toBe(-1);
      expect(
        lastEst!.eventIndex,
        `${isNeural ? 'neural' : 'dsp'} tracked event`,
      ).toBeGreaterThanOrEqual(20);
      expect(lastEst!.tuningCents, `${isNeural ? 'neural' : 'dsp'} tuningCents`).toBeCloseTo(
        -100,
        3,
      );
    }
  });

  it('flips semiShift = -1 on distressed partial-chord -65c neural input (+42.4c frontend wrap) with dense parity while keeping 0c tuned playback stable', () => {
    const score = makeSyntheticAlignmentScore(8, 8, 0.28);
    const dt = 512 / 22050;
    const framesPerEvent = Math.max(4, Math.round(0.28 / dt));
    const layout = makeLayoutForScore(score, 2);

    const sparse = new ScoreAlignmentEngine(score, 'both');
    const dense = new DenseReferenceAlignmentEngine(score, 'both');
    sparse.setLayout(layout);
    dense.setLayout(layout);

    let t = 0;
    let lastSparse = null as FollowEstimate | null;
    // Simulate -65c piano on a 442Hz (+7.4c) recording -> frontend auto-tuner locks +42.4c at -1st,
    // with only 2 of 3 chord pitches strongly detected (hit ~ 0.58, sc ~ 1.45) after a brief event-0 lock.
    for (let e = 0; e < 24; e++) {
      const ev = score.events[e];
      for (let f = 0; f < framesPerEvent; f++) {
        const base = makeObsForEvent(ev, t, f === 0, true);
        if (e > 0 && ev.onsetPitches.length >= 3) {
          // Drop the lowest chord tone to simulate a soft/masked bass note (2/3 chord hit ~ 0.58)
          const dropKey = ev.onsetPitches[0] - 21;
          base.onset88[dropKey] = 0;
          base.frame88[dropKey] = 0;
          for (let i = 1; i < ev.onsetPitches.length; i++) {
            const k = ev.onsetPitches[i] - 21;
            if (f === 0) base.onset88[k] = 0.87;
          }
        }
        const obs =
          e === 0
            ? { ...base, tuningCents: 42.4 }
            : { ...makeShiftedObs(base, -1), tuningCents: 42.4 };
        const sEst = sparse.stepAudio(obs);
        const dEst = dense.stepAudio(obs);
        expectEstimatesEqual(sEst, dEst, `detune-m65c-partial:e${e}:f${f}`);
        lastSparse = sEst;
        t += dt;
      }
    }

    expect(sparse.getSemiShift()).toBe(-1);
    expect(lastSparse!.eventIndex).toBeGreaterThanOrEqual(20);
    expect(lastSparse!.tuningCents).toBeCloseTo(-57.6, 3);

    // Tuned 0c playback with the same partial-chord drops must NEVER falsely flip semiShift
    const tuned = new ScoreAlignmentEngine(score, 'both');
    tuned.setLayout(layout);
    t = 0;
    for (let e = 0; e < 24; e++) {
      const ev = score.events[e];
      for (let f = 0; f < framesPerEvent; f++) {
        const obs = makeObsForEvent(ev, t, f === 0, true);
        if (ev.onsetPitches.length >= 3) {
          const dropKey = ev.onsetPitches[0] - 21;
          obs.onset88[dropKey] = 0;
          obs.frame88[dropKey] = 0;
        }
        tuned.stepAudio(obs);
        t += dt;
      }
    }
    expect(tuned.getSemiShift()).toBe(0);
  });

  it('accelerates off-page ShadowPhraseRetriever via inverted index on large scores (>= 400 events) with exact dense parity', () => {
    const score = makeSyntheticAlignmentScore(60, 8, 0.22); // 480 events (>= 256 threshold)
    expect(score.events.length).toBe(480);
    // Make Bars 1..4 uniquely black-key high-register motifs while Bars 5..60 remain white-key
    // so off-page retrieval from Bar 53 back to Bar 1 is globally unambiguous across all 60 bars.
    const blackScale = [1, 3, 6, 8, 10];
    for (let e = 0; e < 32; e++) {
      const ev = score.events[e];
      const b = ev.timelineIndex;
      const localIdx = e % 8;
      const p1 = 60 + blackScale[(b * 3 + localIdx) % blackScale.length];
      const p2 = 72 + blackScale[(b * 2 + localIdx + 1) % blackScale.length];
      const lhP = 36 + blackScale[(b + localIdx * 2) % blackScale.length];
      ev.rhOnsetPitches = [p1, p2];
      ev.rhActivePitches = [p1, p2];
      ev.lhOnsetPitches = localIdx % 2 === 0 ? [lhP] : [];
      ev.lhActivePitches = [lhP];
      ev.onsetPitches = [...ev.lhOnsetPitches, ...ev.rhOnsetPitches];
      ev.activePitches = [lhP, p1, p2];
      ev.chromaBoth = makeChroma(ev.activePitches);
      ev.chromaRh = makeChroma(ev.rhActivePitches);
      ev.chromaLh = makeChroma(ev.lhActivePitches);
    }
    const layout = makeLayoutForScore(score, 2);
    const distantLayout: StandLayoutSnapshot = {
      ...layout,
      first: Math.max(0, layout.groupCount - 2),
      second: layout.groupCount - 1,
      base: Math.max(0, layout.groupCount - 2),
    };

    const sparse = new ScoreAlignmentEngine(score, 'both');
    const dense = new DenseReferenceAlignmentEngine(score, 'both');
    sparse.setLayout(distantLayout);
    dense.setLayout(distantLayout);
    const anchorBar = score.bars[score.bars.length - 8].measureNumber;
    sparse.reanchorToMeasure(anchorBar);
    dense.reanchorToMeasure(anchorBar);

    const dt = 512 / 22050;
    const framesPerEvent = Math.max(2, Math.round(0.22 / dt));
    let t = 0;
    let sawShadowReloc = false;
    let shadowActiveSteps = 0;
    let maxShadowCells = 0;

    // Play Bars 1..4 off-page while anchored near the end of the 60-bar score
    for (let e = 0; e < 32; e++) {
      const ev = score.events[e];
      for (let f = 0; f < framesPerEvent; f++) {
        const obs = makeObsForEvent(ev, t, f === 0, true, 'both');
        const sEst = sparse.stepAudio(obs);
        const dEst = dense.stepAudio(obs);
        expectEstimatesEqual(sEst, dEst, `large-shadow:e${e}:f${f}`);
        const cells = sparse.getLastShadowEvaluatedCells();
        if (cells > 0) {
          shadowActiveSteps++;
          if (cells > maxShadowCells) maxShadowCells = cells;
        }
        if (sEst.jumpKind === 'phrase_reloc') sawShadowReloc = true;
        t += dt;
      }
    }

    expect(sawShadowReloc).toBe(true);
    expect(shadowActiveSteps).toBeGreaterThan(2);
    // Inverted-index sparse frontier evaluates strictly < 35% of dense 3 * E (= 1,440) cells!
    expect(maxShadowCells).toBeLessThan(score.events.length * 3 * 0.35);
  });

  it('blocks false mid-spread backward local_retry jumps while preserving left-margin retry and final odd-group settle', () => {
    const score = makeCompiledScore(5, 4, 2.0); // 20 bars, 5 groups (final group 4 is odd)
    const layout = makeLayout({
      groupCount: 5,
      groupFirstBar: [1, 5, 9, 13, 17],
      groupLastBar: [4, 8, 12, 16, 20],
      groupFirstRow: [0, 1, 2, 3, 4],
      groupLastRow: [0, 1, 2, 3, 4],
      first: 2,
      second: 3,
      base: 2,
      preview: false,
    });
    const ctrl = new PageTurnController('smart');

    // Pianist is deep inside spread [2, 3] at Bar 14 (row 3)
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 10.0,
          scoreTime: 27.0,
          timelineIndex: 13,
          measureNumber: 14,
          rowIndex: 3,
        }),
        layout,
      ).action,
    ).toBe('none');

    // Sudden unverified off-page local_retry backward to Bar 8 (group 1 = minVis - 1) from Bar 14 -> MUST REJECT!
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 10.2,
          scoreTime: 15.0,
          timelineIndex: 7,
          measureNumber: 8,
          rowIndex: 1,
          jumpKind: 'local_retry',
        }),
        layout,
      ).action,
    ).toBe('none');
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 10.6,
          scoreTime: 15.4,
          timelineIndex: 7,
          measureNumber: 8,
          rowIndex: 1,
          jumpKind: 'local_retry',
        }),
        layout,
      ).action,
    ).toBe('none');

    // Conversely, stepping back from the left margin (Bar 9 -> Bar 8) IS allowed after LOCAL_RETRY_HOLD_SEC
    ctrl.reset();
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 12.0,
          scoreTime: 16.5,
          timelineIndex: 8,
          measureNumber: 9,
          rowIndex: 2,
        }),
        layout,
      ).action,
    ).toBe('none');
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 12.2,
          scoreTime: 15.0,
          timelineIndex: 7,
          measureNumber: 8,
          rowIndex: 1,
          jumpKind: 'local_retry',
        }),
        layout,
      ).action,
    ).toBe('none');
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 12.5,
          scoreTime: 15.3,
          timelineIndex: 7,
          measureNumber: 8,
          rowIndex: 1,
          jumpKind: 'local_retry',
        }),
        layout,
      ),
    ).toMatchObject({ action: 'jump_bar', targetBar: 8 });

    // Final odd group settle (groupCount = 5, preview = true, first = 4, second = 3, base = 2)
    ctrl.reset();
    const finalOddLayout = makeLayout({
      groupCount: 5,
      groupFirstBar: [1, 5, 9, 13, 17],
      groupLastBar: [4, 8, 12, 16, 20],
      groupFirstRow: [0, 1, 2, 3, 4],
      groupLastRow: [0, 1, 2, 3, 4],
      half: true,
      first: 4,
      second: 3,
      base: 2,
      preview: true,
    });
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 38.5,
          scoreTime: 38.5,
          timelineIndex: 19,
          measureNumber: 20,
          rowIndex: 4,
        }),
        finalOddLayout,
      ).action,
    ).toBe('none');
    expect(
      ctrl.evaluate(
        score,
        makeEstimate({
          timeSec: 38.8,
          scoreTime: 38.8,
          timelineIndex: 19,
          measureNumber: 20,
          rowIndex: 4,
        }),
        finalOddLayout,
      ).action,
    ).toBe('turn_next');
  });
});
