import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import { restoreArpeggios, type SimpleNote } from '@/engine/arpeggio';
import { performanceToScoreTime, scoreToPerformanceTime } from '@/engine/performanceClock';
import { PageTurnController } from '@/engine/scoreFollow/pageTurnController';
import type { CompiledScore, FollowEstimate, StandLayoutSnapshot } from '@/engine/scoreFollow/types';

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
        makeEstimate({ timeSec: 7.0, scoreTime: 7.0, timelineIndex: 3, measureNumber: 4, rowIndex: 0 }),
        layout,
      ),
    ).toEqual({ action: 'none' });

    // Enter lookahead zone at the end of trailing group 1 (bar 8, scoreTime = 14.5 -> 1.5s remaining)
    const firstTick = controller.evaluate(
      score,
      makeEstimate({ timeSec: 14.5, scoreTime: 14.5, timelineIndex: 7, measureNumber: 8, rowIndex: 1 }),
      layout,
    );
    // Requires sustained hold >= 0.24s before firing
    expect(firstTick.action).toBe('none');

    const confirmed = controller.evaluate(
      score,
      makeEstimate({ timeSec: 14.8, scoreTime: 14.8, timelineIndex: 7, measureNumber: 8, rowIndex: 1 }),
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
        makeEstimate({ timeSec: 14.5, scoreTime: 14.5, timelineIndex: 7, rowIndex: 1, confidence: 0.25 }),
        layout,
      ).action,
    ).toBe('none');
    expect(
      controller.evaluate(
        score,
        makeEstimate({ timeSec: 15.2, scoreTime: 15.2, timelineIndex: 7, rowIndex: 1, confidence: 0.30 }),
        layout,
      ).action,
    ).toBe('none');

    // Manual override locks out auto turns for 1.5s
    controller.notifyManualAction(15.0);
    expect(
      controller.evaluate(
        score,
        makeEstimate({ timeSec: 15.8, scoreTime: 15.8, timelineIndex: 7, rowIndex: 1, confidence: 0.95 }),
        layout,
      ).action,
    ).toBe('none');

    // After manual lockout expires (> 16.5s) + confirmation hold (>= 0.24s)
    expect(
      controller.evaluate(
        score,
        makeEstimate({ timeSec: 16.6, scoreTime: 15.0, timelineIndex: 7, rowIndex: 1, confidence: 0.95 }),
        layout,
      ).action,
    ).toBe('none');
    expect(
      controller.evaluate(
        score,
        makeEstimate({ timeSec: 16.9, scoreTime: 15.3, timelineIndex: 7, rowIndex: 1, confidence: 0.95 }),
        layout,
      ).action,
    ).toBe('turn_next');

    // Immediately after turning, cooldown blocks a second turn within 1.3s
    const nextLayout = makeLayout({ first: 2, second: 1, base: 0, preview: true });
    expect(
      controller.evaluate(
        score,
        makeEstimate({ timeSec: 17.5, scoreTime: 23.0, timelineIndex: 11, rowIndex: 2, confidence: 0.95 }),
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
        makeEstimate({ timeSec: 5.0, timelineIndex: 20, measureNumber: 21, rowIndex: 5, jumpKind: 'global' }),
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
        makeEstimate({ timeSec: 20.0, timelineIndex: 0, measureNumber: 1, rowIndex: 0, jumpKind: 'repeat', confidence: 0.8 }),
        laterLayout,
      ).action,
    ).toBe('none');
    expect(
      controller.evaluate(
        score,
        makeEstimate({ timeSec: 20.2, timelineIndex: 0, measureNumber: 1, rowIndex: 0, jumpKind: 'repeat', confidence: 0.8 }),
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
