import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import { restoreArpeggios, type SimpleNote } from '@/engine/arpeggio';
import { performanceToScoreTime, scoreToPerformanceTime } from '@/engine/performanceClock';
import { ScoreAlignmentEngine } from '@/engine/scoreFollow/alignmentEngine';
import { PageTurnController } from '@/engine/scoreFollow/pageTurnController';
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
