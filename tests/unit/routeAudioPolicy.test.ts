import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import { measureGrid, resolveMeasureStartTime } from '@/engine/scoreStructure';
import { pageTitles, type Page } from '@/navigation';
import { resolveRouteAudioPolicy, ROUTE_AUDIO_POLICY } from '@/routeAudioPolicy';
import { useScoreStore } from '@/store/useScoreStore';

describe('ROUTE_AUDIO_POLICY', () => {
  const allPages = Object.keys(pageTitles) as Page[];

  it('defines an explicit unified audio policy entry for all 17 routes in navigation.ts', () => {
    expect(allPages).toHaveLength(17);
    expect(Object.keys(ROUTE_AUDIO_POLICY).sort()).toEqual([...allPages].sort());
    for (const page of allPages) {
      const entry = ROUTE_AUDIO_POLICY[page];
      expect(typeof entry.pausePlayback, `${page}.pausePlayback`).toBe('boolean');
    }
  });

  it('pauses playback only on live-capture and silent-stand routes (identify, transcribe, stand)', () => {
    for (const page of ['identify', 'transcribe', 'stand'] as const) {
      expect(resolveRouteAudioPolicy(page)).toEqual({
        pausePlayback: true,
        pauseOnShare: false,
      });
    }
  });

  it('preserves active playback on studio unless opening a shared take ID', () => {
    expect(resolveRouteAudioPolicy('studio', false)).toEqual({
      pausePlayback: false,
      pauseOnShare: false,
    });
    expect(resolveRouteAudioPolicy('studio', true)).toEqual({
      pausePlayback: true,
      pauseOnShare: true,
    });
  });

  it('preserves active audio seamlessly across all browsing and unified listening routes', () => {
    const keepPages: Page[] = [
      'library',
      'browse',
      'picks',
      'works',
      'composers',
      'albums',
      'playlists',
      'records',
      'profile',
      'about',
      'notFound',
      'listen',
      'editor',
    ];
    for (const page of keepPages) {
      expect(resolveRouteAudioPolicy(page), page).toEqual({
        pausePlayback: false,
        pauseOnShare: false,
      });
    }
  });
});

describe('resolveMeasureStartTime', () => {
  it('maps 1-based measure numbers to scoreStart via measureGrid', () => {
    const midi = new Midi();
    midi.header.setTempo(120); // 0.5s per beat, 2.0s per 4/4 measure
    const track = midi.addTrack();
    // 30 measures of 4/4 at 480 ppq -> 1920 ticks/bar
    for (let bar = 0; bar < 30; bar++) {
      track.addNote({ midi: 60, ticks: bar * 1920, durationTicks: 480, velocity: 0.8 });
    }
    const notes = track.notes.map((n) => ({ scoreTime: n.time, s: n.time }));
    const bars = measureGrid(midi, notes, midi.duration);

    expect(bars.length).toBeGreaterThanOrEqual(24);
    expect(resolveMeasureStartTime(1, bars)).toBeCloseTo(0, 4);
    expect(resolveMeasureStartTime(24, bars)).toBeCloseTo(46, 2);
    // Clamps beyond final bar
    expect(resolveMeasureStartTime(999, bars)).toBe(bars[bars.length - 1].scoreStart);
    // Rejects invalid / empty inputs
    expect(resolveMeasureStartTime(0, bars)).toBeUndefined();
    expect(resolveMeasureStartTime(Number.NaN, bars)).toBeUndefined();
    expect(resolveMeasureStartTime(1, [])).toBeUndefined();
  });
});

describe('useScoreStore PlaybackHandoff contract', () => {
  it('applies play state, score time, measure number, and transpose flag atomically via selectPreset', () => {
    void useScoreStore.getState().selectPreset('ks_chopin_etude_op25_no1', {
      play: true,
      startAtScoreTime: 35.2,
      startAtMeasure: 24,
      openTranspose: true,
    });

    const state = useScoreStore.getState();
    expect(state.selectedPresetId).toBe('ks_chopin_etude_op25_no1');
    expect(state.playOnReady).toBe(true);
    expect(state.startAtScoreTime).toBe(35.2);
    expect(state.startAtMeasure).toBe(24);
    expect(state.openTranspose).toBe(true);
  });

  it('remains backwards-compatible with positional selectPreset arguments', () => {
    void useScoreStore.getState().selectPreset('chopin_op9_2', true, undefined, 12.5);

    const state = useScoreStore.getState();
    expect(state.selectedPresetId).toBe('chopin_op9_2');
    expect(state.playOnReady).toBe(true);
    expect(state.startAtScoreTime).toBe(12.5);
    expect(state.startAtMeasure).toBeUndefined();
    expect(state.openTranspose).toBe(false);
  });
});
