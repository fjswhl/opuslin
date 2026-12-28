import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createRecordPlaybackController,
  createScorePlaybackController,
  createTrackPlaybackController,
  resolvePlaybackPageAction,
} from '@/components/music/standBook';
import { pianoPlayer } from '@/engine/instances';
import { useRecords } from '@/store/recordPlayer';
import { useStudioStore } from '@/store/useStudioStore';

function makeTimeline(barCount: number, barDurationSec = 4) {
  return Array.from({ length: barCount }, (_, i) => ({
    bar: { number: i + 1, row: i },
    start: i * barDurationSec,
    end: (i + 1) * barDurationSec,
    pass: 0,
  }));
}

describe('resolvePlaybackPageAction', () => {
  it('pre-turns the finished half in half-page mode before reaching the end of the visible spread', () => {
    // 6 rows, 1 system per group => 6 groups (0..5)
    const timeline = makeTimeline(6, 4);
    const layoutStart = {
      systemsPerGroup: 1,
      groupCount: 6,
      half: true,
      first: 0,
      second: 1,
      base: 0,
      preview: false,
    };

    // On leading group (group 0): no turn needed
    expect(resolvePlaybackPageAction(layoutStart, timeline, 0, 1.0)).toEqual({ action: 'none' });

    // Early in trailing group (group 1, 3.5s left > 2.2s lead, and only 1 bar in group => remainingBars === 0 triggers pre-turn)
    // Test with 2 bars per group to verify lead time threshold cleanly:
    const multiBarTimeline = Array.from({ length: 12 }, (_, i) => ({
      bar: { number: i + 1, row: Math.floor(i / 2) },
      start: i * 3,
      end: (i + 1) * 3,
      pass: 0,
    }));
    // Group 1 has bars 3 (6..9s) and 4 (9..12s). At t=6.5s (5.5s remaining, 1 bar left): no pre-turn yet.
    expect(resolvePlaybackPageAction(layoutStart, multiBarTimeline, 2, 6.5)).toEqual({
      action: 'none',
    });
    // At bar 4, t=10.2s (1.8s remaining <= 2.2s): pre-turn!
    expect(resolvePlaybackPageAction(layoutStart, multiBarTimeline, 3, 10.2)).toEqual({
      action: 'turn_next',
    });
  });

  it('pre-turns the next half when crossing onto the previewed leading page', () => {
    const multiBarTimeline = Array.from({ length: 12 }, (_, i) => ({
      bar: { number: i + 1, row: Math.floor(i / 2) },
      start: i * 3,
      end: (i + 1) * 3,
      pass: 0,
    }));
    // Preview state: first=2 (pre-turned), second=1 (finishing), base=0
    const layoutPreview = {
      systemsPerGroup: 1,
      groupCount: 6,
      half: true,
      first: 2,
      second: 1,
      base: 0,
      preview: true,
    };

    // Still finishing group 1: no turn
    expect(resolvePlaybackPageAction(layoutPreview, multiBarTimeline, 3, 11.5)).toEqual({
      action: 'none',
    });
    // Just crossed onto group 2 (bar 5, t=12.5s, 5.5s left): no turn yet
    expect(resolvePlaybackPageAction(layoutPreview, multiBarTimeline, 4, 12.5)).toEqual({
      action: 'none',
    });
    // Approaching end of group 2 (bar 6, t=16.5s, 1.5s left): pre-turn second to group 3!
    expect(resolvePlaybackPageAction(layoutPreview, multiBarTimeline, 5, 16.5)).toEqual({
      action: 'turn_next',
    });
  });

  it('turns pages on spread boundary in full-page mode and jumps on non-adjacent bars', () => {
    const timeline = makeTimeline(8, 4);
    const fullSpread = {
      systemsPerGroup: 1,
      groupCount: 8,
      half: false,
      first: 0,
      second: 1,
      base: 0,
      preview: false,
    };

    // In full-page mode, never pre-turn while still on group 1
    expect(resolvePlaybackPageAction(fullSpread, timeline, 1, 7.5)).toEqual({ action: 'none' });
    // Crossing into group 2 triggers turn_next
    expect(resolvePlaybackPageAction(fullSpread, timeline, 2, 8.1)).toEqual({
      action: 'turn_next',
    });
    // Jumping far ahead (group 5) triggers jump
    expect(resolvePlaybackPageAction(fullSpread, timeline, 5, 20.1)).toEqual({
      action: 'jump',
      bar: 6,
      preview: false,
    });
  });

  it('does not turn past the final group of the score', () => {
    const timeline = makeTimeline(2, 4);
    const layoutLast = {
      systemsPerGroup: 1,
      groupCount: 2,
      half: true,
      first: 0,
      second: 1,
      base: 0,
      preview: false,
    };
    expect(resolvePlaybackPageAction(layoutLast, timeline, 1, 7.5)).toEqual({ action: 'none' });
  });
});

describe('StandPlaybackController implementations', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('score controller lazy-loads SoundFont only on first play and stops cleanly on dispose', async () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const tr = midi.addTrack();
    tr.addNote({ midi: 60, time: 0, duration: 1, velocity: 0.8 });
    tr.addNote({ midi: 64, time: 1, duration: 1, velocity: 0.8 });

    pianoPlayer.ready = false;
    pianoPlayer.isPlaying = false;
    const switchTimbreSpy = vi
      .spyOn(useStudioStore.getState(), 'switchTimbre')
      .mockImplementation(async () => {
        pianoPlayer.ready = true;
      });
    const setTrackSpy = vi.spyOn(pianoPlayer, 'setTrack').mockImplementation(() => {});
    const playSpy = vi.spyOn(pianoPlayer, 'play').mockImplementation(async () => {
      pianoPlayer.isPlaying = true;
    });
    const pauseSpy = vi.spyOn(pianoPlayer, 'pause').mockImplementation(() => {
      pianoPlayer.isPlaying = false;
    });
    const stopSpy = vi.spyOn(pianoPlayer, 'stop').mockImplementation(() => {
      pianoPlayer.isPlaying = false;
    });

    const controller = createScorePlaybackController(midi, []);

    // Silent reading: no SoundFont load or playback calls on creation
    expect(switchTimbreSpy).not.toHaveBeenCalled();
    expect(setTrackSpy).not.toHaveBeenCalled();
    expect(controller.getSnapshot().playing).toBe(false);

    // User initiates audition from 1.0s
    await controller.play(1.0);
    expect(switchTimbreSpy).toHaveBeenCalledTimes(1);
    expect(setTrackSpy).toHaveBeenCalledTimes(1);
    expect(playSpy).toHaveBeenCalledWith(1.0, expect.any(Function), expect.any(Function));
    expect(controller.getSnapshot().playing).toBe(true);

    // Pause
    controller.pause();
    expect(pauseSpy).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().playing).toBe(false);

    // Dispose stops pianoPlayer cleanly
    controller.dispose();
    expect(stopSpy).toHaveBeenCalledWith(false);
  });

  it('record controller plays, pauses, and preserves playback on dispose for clean handoff', () => {
    const playSpy = vi.spyOn(useRecords.getState(), 'play').mockImplementation(() => {
      useRecords.setState({ index: 0, playing: true, waiting: false, studio: false });
    });
    const pauseSpy = vi.spyOn(useRecords.getState(), 'pause').mockImplementation(() => {
      useRecords.setState({ playing: false, waiting: false });
    });
    let recTime = 12.5;
    const seekSpy = vi.fn((sec: number) => {
      recTime = sec;
    });

    useRecords.setState({ index: 0, playing: false, waiting: false, studio: false, failed: false });
    const controller = createRecordPlaybackController(0, {
      duration: 120,
      time: () => recTime,
      seek: seekSpy,
    });

    controller.play(24.0);
    expect(seekSpy).toHaveBeenCalledWith(24.0);
    expect(playSpy).toHaveBeenCalledWith(0);
    expect(controller.getSnapshot().playing).toBe(true);
    expect(controller.getCurrentTime()).toBe(24.0);

    // Dispose must NOT pause active recording
    controller.dispose();
    expect(pauseSpy).not.toHaveBeenCalled();
    expect(controller.getSnapshot().playing).toBe(true);

    // Explicit pause still pauses
    controller.pause();
    expect(pauseSpy).toHaveBeenCalledTimes(1);
  });

  it('track controller plays, pauses, and preserves playback on dispose for studio handoff', async () => {
    pianoPlayer.ready = true;
    pianoPlayer.isPlaying = false;
    useStudioStore.setState({ isPlaying: false, pianoLoading: false, pianoError: '' });

    const playFromSpy = vi.spyOn(useStudioStore.getState(), 'playFrom').mockImplementation(() => {
      pianoPlayer.isPlaying = true;
      useStudioStore.setState({ isPlaying: true });
    });
    const togglePlaySpy = vi
      .spyOn(useStudioStore.getState(), 'togglePlay')
      .mockImplementation(() => {
        const next = !useStudioStore.getState().isPlaying;
        pianoPlayer.isPlaying = next;
        useStudioStore.setState({ isPlaying: next });
      });
    const stopSpy = vi.spyOn(pianoPlayer, 'stop');

    const controller = createTrackPlaybackController(90);
    await controller.play(15.0);
    expect(playFromSpy).toHaveBeenCalledWith(15.0);
    expect(controller.getSnapshot().playing).toBe(true);

    // Dispose must NOT stop studio playback
    controller.dispose();
    expect(stopSpy).not.toHaveBeenCalled();
    expect(controller.getSnapshot().playing).toBe(true);

    controller.pause();
    expect(togglePlaySpy).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().playing).toBe(false);
  });
});
