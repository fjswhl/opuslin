import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeRowLoopSpan,
  findBarAtPoint,
  formatLoopBarLabel,
  nextBreathPause,
  normalizeLoopBars,
  resolveLoopRangeFromBars,
  resolveLoopRangeFromTimeline,
  type LoopRange,
  type TimelineBarLike,
} from '@/engine/loopRange';
import type { FollowScore } from '@/engine/followScore';
import { StudioGrandPianoPlayer } from '@/engine/pianoAudio';
import { useStudioStore } from '@/store/useStudioStore';
import { useRecords } from '@/store/recordPlayer';

function makeScore(): FollowScore {
  return {
    rows: [
      { page: 0, moment: 0, end: 4, left: 10, right: 90, top: 10, bottom: 26 },
      { page: 0, moment: 4, end: 8, left: 10, right: 90, top: 34, bottom: 50 },
    ],
    measures: [
      { row: 0, number: 1, left: 10, right: 30, moment: 0, end: 1 },
      { row: 0, number: 2, left: 30, right: 50, moment: 1, end: 2 },
      { row: 0, number: 3, left: 50, right: 70, moment: 2, end: 3 },
      { row: 0, number: 4, left: 70, right: 90, moment: 3, end: 4 },
      { row: 1, number: 5, left: 10, right: 50, moment: 4, end: 6 },
      { row: 1, number: 6, left: 50, right: 90, moment: 6, end: 8 },
    ],
    repeats: '',
    pages: [{ box: [0, 0, 100, 60] }],
  };
}

function makeTimeline(score: FollowScore, scale = 1): TimelineBarLike[] {
  const pass0 = score.measures.map((bar, i) => ({
    bar,
    pass: 0,
    start: i * 2 * scale,
    end: (i + 1) * 2 * scale,
  }));
  const pass1 = score.measures.slice(0, 4).map((bar, i) => ({
    bar,
    pass: 1,
    start: (12 + i * 2) * scale,
    end: (14 + i * 2) * scale,
  }));
  return [...pass0, ...pass1];
}

describe('loopRange pure helpers', () => {
  const score = makeScore();
  const timeline = makeTimeline(score, 1);

  it('normalizes reversed bar selections and formats labels', () => {
    expect(normalizeLoopBars(16, 12)).toEqual([12, 16]);
    expect(normalizeLoopBars(12, 12)).toEqual([12, 12]);
    expect(formatLoopBarLabel(12, 16)).toBe('12\u201316');
    expect(formatLoopBarLabel(12, 12)).toBe('12');
    expect(nextBreathPause(0)).toBe(1);
    expect(nextBreathPause(1)).toBe(2);
    expect(nextBreathPause(2)).toBe(0);
  });

  it('resolves loop timestamps anchored to bar numbers and repeat pass', () => {
    const pass0 = resolveLoopRangeFromTimeline(timeline, 4, 2, 0, {
      enabled: true,
      breathPauseSec: 1,
    });
    expect(pass0).toEqual({
      startBar: 2,
      endBar: 4,
      pass: 0,
      startTime: 2,
      endTime: 8,
      enabled: true,
      breathPauseSec: 1,
    });

    const pass1 = resolveLoopRangeFromTimeline(timeline, 2, 4, 1);
    expect(pass1).toEqual({
      startBar: 2,
      endBar: 4,
      pass: 1,
      startTime: 14,
      endTime: 20,
      enabled: true,
      breathPauseSec: 0,
    });

    // Recomputes timestamps when tempo/expressive style scales the timeline
    const slower = makeTimeline(score, 1.25);
    const recomputed = resolveLoopRangeFromTimeline(slower, pass1!.startBar, pass1!.endBar, pass1!.pass, pass1!);
    expect(recomputed?.startTime).toBeCloseTo(17.5, 4);
    expect(recomputed?.endTime).toBeCloseTo(25, 4);
    expect(recomputed?.pass).toBe(1);
  });

  it('maps SVG X points to printed measures and clamps edges', () => {
    expect(findBarAtPoint(score, 0, 15)?.number).toBe(1);
    expect(findBarAtPoint(score, 0, 55)?.number).toBe(3);
    expect(findBarAtPoint(score, 0, 0)?.number).toBe(1);
    expect(findBarAtPoint(score, 0, 120)?.number).toBe(4);
    expect(findBarAtPoint(score, 1, 60)?.number).toBe(6);
  });

  it('computes single-row and multi-row SVG highlight spans with A/B edges', () => {
    const loop: LoopRange = {
      startBar: 3,
      endBar: 5,
      pass: 0,
      startTime: 4,
      endTime: 10,
      enabled: true,
      breathPauseSec: 0,
    };
    const row0 = computeRowLoopSpan(score, 0, 0, loop);
    expect(row0).toEqual({
      left: 50,
      right: 90,
      isStart: true,
      isEnd: false,
      startBar: 3,
      endBar: 5,
    });
    const row1 = computeRowLoopSpan(score, 1, 0, loop);
    expect(row1).toEqual({
      left: 10,
      right: 50,
      isStart: false,
      isEnd: true,
      startBar: 3,
      endBar: 5,
    });
    // Different pass does not highlight
    expect(computeRowLoopSpan(score, 0, 1, loop)).toBeNull();
  });

  it('returns null for empty bar lists', () => {
    expect(resolveLoopRangeFromBars([], 1, 4)).toBeNull();
  });
});

describe('Studio and Record store loop actions', () => {
  const sampleLoop: LoopRange = {
    startBar: 12,
    endBar: 16,
    pass: 0,
    startTime: 24,
    endTime: 36,
    enabled: true,
    breathPauseSec: 0,
  };

  afterEach(() => {
    useStudioStore.getState().clearLoop();
    useRecords.getState().clearLoop();
  });

  it('sets, toggles, updates breath pause, and clears loopRange in useStudioStore', () => {
    const store = useStudioStore.getState();
    store.setLoopRange(sampleLoop);
    expect(useStudioStore.getState().loopRange).toEqual(sampleLoop);

    store.setLoopPause(2);
    expect(useStudioStore.getState().loopRange?.breathPauseSec).toBe(2);

    store.toggleLoop();
    expect(useStudioStore.getState().loopRange?.enabled).toBe(false);

    store.toggleLoop();
    expect(useStudioStore.getState().loopRange?.enabled).toBe(true);

    store.clearLoop();
    expect(useStudioStore.getState().loopRange).toBeNull();
  });

  it('sets, toggles, updates breath pause, and clears loopRange in useRecords', () => {
    const store = useRecords.getState();
    store.setLoopRange(sampleLoop);
    expect(useRecords.getState().loopRange).toEqual(sampleLoop);

    store.setLoopPause(1);
    expect(useRecords.getState().loopRange?.breathPauseSec).toBe(1);

    store.toggleLoop();
    expect(useRecords.getState().loopRange?.enabled).toBe(false);

    store.clearLoop();
    expect(useRecords.getState().loopRange).toBeNull();
  });
});

describe('StudioGrandPianoPlayer loop wraparound and breath pause', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('warps active loopRange timestamps during hotReplaceNotes', () => {
    const player = new StudioGrandPianoPlayer();
    player.setTrack(
      [
        { p: 60, s: 0, d: 1, v: 80 },
        { p: 64, s: 10, d: 1, v: 80 },
      ],
      20,
    );
    player.setLoopRange({
      startBar: 2,
      endBar: 4,
      pass: 0,
      startTime: 4,
      endTime: 10,
      enabled: true,
      breathPauseSec: 1,
    });

    player.hotReplaceNotes(
      [
        { p: 60, s: 0, d: 1.5, v: 80 },
        { p: 64, s: 15, d: 1.5, v: 80 },
      ],
      30,
      (sec) => sec * 1.5,
    );

    const updated = player.getLoopRange();
    expect(updated?.startTime).toBeCloseTo(6, 4);
    expect(updated?.endTime).toBeCloseTo(15, 4);
    expect(updated?.startBar).toBe(2);
    expect(updated?.endBar).toBe(4);
    expect(updated?.breathPauseSec).toBe(1);
  });

  it('parks clock during breath pause and restarts at loop startTime when timer completes', () => {
    const player = new StudioGrandPianoPlayer();
    const playSpy = vi.spyOn(player, 'play').mockResolvedValue(undefined);
    player.setTrack([{ p: 60, s: 0, d: 1, v: 80 }], 30);
    const loop: LoopRange = {
      startBar: 3,
      endBar: 5,
      pass: 0,
      startTime: 6,
      endTime: 12,
      enabled: true,
      breathPauseSec: 1,
    };
    player.setLoopRange(loop);
    player.isPlaying = true;

    // Trigger private loop wrap helper via type-safe access
    (player as unknown as { triggerLoopWrap: (l: LoopRange) => void }).triggerLoopWrap(loop);

    expect(player.isInLoopPause).toBe(true);
    expect(player.getCurrentTime()).toBe(6);
    expect(player.playbackOriginMs).toBeNull();
    expect(playSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(player.isInLoopPause).toBe(false);
    expect(playSpy).toHaveBeenCalledWith(6, undefined);
  });
});
