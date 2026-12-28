import { act, cleanup, render, renderHook, waitFor } from '@testing-library/react';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';
import digests from '@/assets/score-playback/index.json';
import { DEFAULT_RAW_AUDIO_PREFS } from '@/engine/audioDefaults';
import { getCachedScoreIds } from '@/engine/audioCache';
import { clearCachedSyncCache } from '@/engine/audioCacheSync';
import type { KeyProps } from '@/components/music/TransposeTools';
import type { TrackKey } from '@/store/useStudioStore';

const mocks = vi.hoisted(() => ({
  preparePiece: vi.fn(),
  performForListening: vi.fn(),
  prewarmRubatoWorker: vi.fn(async () => {}),
  getPreset: vi.fn(),
  loadPresetSource: vi.fn(),
  fetchUrls: [] as string[],
  midiParseCount: 0,
  lastDeskProps: null as null | {
    recording?: unknown;
    transpose?: KeyProps;
    onTrackChange?: (track: TrackKey) => void;
    below?: React.ReactNode;
  },
  lastStyleOnChange: null as null | ((styleId: number) => void),
}));

vi.mock('@tonejs/midi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tonejs/midi')>();
  class TrackedMidi extends actual.Midi {
    constructor(...args: ConstructorParameters<typeof actual.Midi>) {
      super(...args);
      if (args.length > 0 && args[0] !== undefined) {
        mocks.midiParseCount++;
      }
    }
  }
  return { ...actual, Midi: TrackedMidi };
});

vi.mock('@/engine/piece', () => ({
  preparePiece: (...args: unknown[]) => mocks.preparePiece(...args),
}));

vi.mock('@/engine/performance/listening', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/engine/performance/listening')>();
  return {
    ...actual,
    performForListening: (...args: unknown[]) => mocks.performForListening(...args),
  };
});

vi.mock('@/engine/performance/client', () => ({
  prewarmRubatoWorker: () => mocks.prewarmRubatoWorker(),
}));

vi.mock('@/engine/presets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/engine/presets')>();
  return {
    ...actual,
    getPreset: (...args: unknown[]) => mocks.getPreset(...args),
    useScores: () => ({ items: [], next: null, loading: false, error: false, more: () => {} }),
  };
});

vi.mock('@/store/useScoreStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/store/useScoreStore')>();
  return {
    ...actual,
    loadPresetSource: (...args: unknown[]) => mocks.loadPresetSource(...args),
  };
});

vi.mock('@/components/music/MusicDesk', () => ({
  MusicDesk: (props: {
    recording?: unknown;
    transpose?: KeyProps;
    onTrackChange?: (track: TrackKey) => void;
    below?: React.ReactNode;
  }) => {
    mocks.lastDeskProps = props;
    return (
      <div data-testid="music-desk" data-cached={props.recording ? 'true' : 'false'}>
        {props.below}
      </div>
    );
  },
  PieceHeading: () => null,
}));

vi.mock('@/components/RubatoStylePicker', () => ({
  RubatoStylePicker: ({ onChange }: { onChange: (styleId: number) => void }) => {
    mocks.lastStyleOnChange = onChange;
    return <div data-testid="rubato-style-picker" />;
  },
}));

vi.mock('@/components/repertoire/AlbumLinks', () => ({
  AlbumLinks: () => null,
}));

vi.mock('@/components/repertoire/albumLookup', () => ({
  albumArt: () => '',
  albumTitle: () => 'Test Album',
  trackTitle: (tr: { title?: string }) => tr.title ?? 'Track',
  scoreTitle: () => '',
  useScoreAlbum: () => ({
    id: 'test-album',
    title: 'Test Album',
    tracks: [
      { label: '1', scores: [['clair_de_lune', 'Clair de Lune']] },
      { label: '2', scores: [['chopin_op9_2', 'Nocturne Op. 9 No. 2']] },
      { label: '3', scores: [['beethoven_fur_elise', 'Fur Elise']] },
    ],
  }),
  useScoreArtwork: () => '',
}));

import { ScoreSidebar } from '@/components/ScoreSidebar';
import { useAlbumTracks } from '@/components/music/useAlbumTracks';
import { prefetchNextTrack } from '@/engine/prefetchTrack';
import { usePlaybackStore } from '@/store/playbackStore';
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';

function buildFixture(scoreId: string) {
  const midi = new Midi();
  const track = midi.addTrack();
  track.instrument.number = 0;
  for (let i = 0; i < 8; i++) {
    track.addNote({ midi: 60 + i, time: i * 0.5, duration: 0.4, velocity: 0.7 });
  }
  const midiBytes = new Uint8Array(midi.toArray());
  const notes = Array.from({ length: 8 }, (_, i) => ({
    p: 60 + i,
    s: i * 0.5,
    d: 0.4,
    v: 90,
    scoreTime: i * 0.5,
  }));
  const syncGz = new Uint8Array(
    gzipSync(
      Buffer.from(
        JSON.stringify({
          digest: (digests as Record<string, string>)[scoreId],
          notes,
        }),
      ),
    ),
  );
  return { midi, midiBytes, notes, syncGz };
}

describe('cached playback short-circuit & lazy hydration', () => {
  const originalFetch = globalThis.fetch;
  const origCreateObjectURL = URL.createObjectURL;
  const origRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    window.history.replaceState(null, '', '/editor');
    localStorage.clear();
    clearCachedSyncCache();
    mocks.preparePiece.mockReset();
    mocks.performForListening.mockReset();
    mocks.prewarmRubatoWorker.mockClear();
    mocks.getPreset.mockReset();
    mocks.loadPresetSource.mockReset();
    mocks.fetchUrls = [];
    mocks.midiParseCount = 0;
    mocks.lastDeskProps = null;
    mocks.lastStyleOnChange = null;
    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();

    usePlaybackStore.setState({
      activePiece: null,
      backend: 'none',
      playing: false,
      waiting: false,
      failed: false,
      errorMsg: '',
      duration: 0,
      queue: null,
    });
    useStudioStore.setState({
      takes: [],
      activeTakeId: '',
      busy: false,
      isPlaying: false,
      pianoReady: true,
      pianoLoading: false,
      activeTrack: 'final_restored',
      ...DEFAULT_RAW_AUDIO_PREFS,
      rubatoStyleId: 0,
    });
    useScoreStore.setState({
      loading: false,
      error: '',
      selectedPresetId: '',
      selectedPreset: null,
      lyCode: '',
      importedScore: null,
      originalFile: null,
      transposition: undefined,
      requestedShift: undefined,
      playOnReady: false,
      albumPlayback: undefined,
    });
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
    vi.restoreAllMocks();
  });

  function installMockFetch(scoreId: string, opts?: { failSync?: boolean }) {
    const fixture = buildFixture(scoreId);
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      mocks.fetchUrls.push(url);
      if (url.includes('.sync.bin')) {
        if (opts?.failSync) return new Response(null, { status: 500 });
        return new Response(fixture.syncGz, { status: 200 });
      }
      if (url.includes('.mid')) {
        return new Response(fixture.midiBytes, { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    }) as typeof fetch;
    return fixture;
  }

  it('short-circuits all 6 cached pieces with 0 preparePiece calls, 0 .expression.json fetches, and 1 .mid fetch/Midi parse even while selectPreset is still loading .ly', async () => {
    const cachedIds = getCachedScoreIds();
    expect(cachedIds).toHaveLength(6);

    for (const scoreId of cachedIds) {
      cleanup();
      clearCachedSyncCache();
      mocks.preparePiece.mockClear();
      mocks.fetchUrls = [];
      mocks.midiParseCount = 0;

      installMockFetch(scoreId);
      useScoreStore.setState({
        loading: true,
        error: '',
        selectedPresetId: scoreId,
        selectedPreset: null,
        lyCode: '',
        importedScore: null,
        originalFile: null,
        transposition: undefined,
        playOnReady: false,
      });

      const { getByTestId } = render(<ScoreSidebar publishableKey={null} />);

      // Renders ready cached view immediately while loading is still true
      await waitFor(() => {
        expect(getByTestId('music-desk')).toHaveAttribute('data-cached', 'true');
      });

      expect(mocks.preparePiece).not.toHaveBeenCalled();
      expect(mocks.fetchUrls.filter((u) => u.includes('.expression.json'))).toHaveLength(0);
      expect(mocks.fetchUrls.filter((u) => u.includes('.mid'))).toHaveLength(1);
      expect(mocks.midiParseCount).toBe(1);
      expect(mocks.prewarmRubatoWorker).not.toHaveBeenCalled();

      // Background .ly completion must not tear down or re-fetch cached sync assets
      act(() => {
        useScoreStore.setState({
          lyCode: '\\version "2.24.0" { c4 d4 e4 f4 }',
          loading: false,
        });
      });

      await new Promise((r) => setTimeout(r, 20));
      expect(getByTestId('music-desk')).toHaveAttribute('data-cached', 'true');
      expect(mocks.preparePiece).not.toHaveBeenCalled();
      expect(mocks.fetchUrls.filter((u) => u.includes('.mid'))).toHaveLength(1);
      expect(mocks.midiParseCount).toBe(1);
    }
  });

  it('pre-starts cached MP3 audio immediately on ScoreSidebar queue navigation before selectPreset resolves', async () => {
    installMockFetch('clair_de_lune');
    useScoreStore.setState({
      loading: true,
      selectedPresetId: 'clair_de_lune',
      playOnReady: false,
    });

    const { getByTestId } = render(<ScoreSidebar publishableKey={null} />);
    await waitFor(() => {
      expect(getByTestId('music-desk')).toHaveAttribute('data-cached', 'true');
    });

    const playPieceSpy = vi.spyOn(usePlaybackStore.getState(), 'playPiece').mockImplementation(() => {});
    const selectPresetSpy = vi
      .spyOn(useScoreStore.getState(), 'selectPreset')
      .mockImplementation(() => new Promise(() => {}));

    usePlaybackStore.setState({
      queue: {
        ids: ['clair_de_lune', 'chopin_op9_2', 'beethoven_fur_elise'],
        continuous: true,
      },
      activePiece: {
        scoreId: 'clair_de_lune',
        title: 'Clair de Lune',
        artist: 'Debussy',
        href: '/editor/clair_de_lune',
        source: 'catalog',
      },
    });

    // Skip to cache-eligible next track: playPiece must fire immediately, selectPreset gets play=false
    const skipped = usePlaybackStore.getState().skip(1);
    expect(skipped).toBe(true);
    expect(playPieceSpy).toHaveBeenCalledWith(
      'chopin_op9_2',
      expect.objectContaining({ queue: expect.objectContaining({ ids: ['clair_de_lune', 'chopin_op9_2', 'beethoven_fur_elise'] }) }),
    );
    expect(selectPresetSpy).toHaveBeenCalledWith('chopin_op9_2', false, expect.any(Object));
  });

  it('pre-starts cached MP3 audio on useAlbumTracks playTrack and advance, and skips pre-start for non-cached tracks', () => {
    const playPieceSpy = vi.spyOn(usePlaybackStore.getState(), 'playPiece').mockImplementation(() => {});
    const selectPresetSpy = vi
      .spyOn(useScoreStore.getState(), 'selectPreset')
      .mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useAlbumTracks('clair_de_lune', true, false));
    expect(result.current).toBeDefined();

    // Auto-advance from clair_de_lune -> chopin_op9_2 (cached)
    const advanced = result.current!.advance();
    expect(advanced).toBe(true);
    expect(playPieceSpy).toHaveBeenCalledTimes(1);
    expect(playPieceSpy).toHaveBeenCalledWith('chopin_op9_2', expect.any(Object));
    expect(selectPresetSpy).toHaveBeenCalledWith('chopin_op9_2', false, expect.any(Object));

    // Clicking a non-cached track (beethoven_fur_elise) should NOT pre-start cached MP3
    playPieceSpy.mockClear();
    selectPresetSpy.mockClear();
    const { result: result2 } = renderHook(() => useAlbumTracks('chopin_op9_2', true, false));
    const advancedNonCached = result2.current!.advance();
    expect(advancedNonCached).toBe(true);
    expect(playPieceSpy).not.toHaveBeenCalled();
    expect(selectPresetSpy).toHaveBeenCalledWith('beethoven_fur_elise', true, expect.any(Object));
  });

  it('falls back cleanly to lazy preparePiece and live synthesis when loadCachedSyncData fails', async () => {
    const fixture = installMockFetch('clair_de_lune', { failSync: true });
    const mockPiece = {
      scoreMidi: fixture.midi,
      performanceMarks: undefined,
      ornaments: [],
      rawAnnotations: [],
      writtenChords: [],
      loadPages: vi.fn(async () => ['<svg/>']),
    };
    mocks.getPreset.mockResolvedValue({ id: 'clair_de_lune', url: '/scores/clair_de_lune.ly', file: 'clair_de_lune.ly' });
    mocks.loadPresetSource.mockResolvedValue({
      lyCode: '\\version "2.24.0" { c4 d4 e4 f4 }',
      importedScore: null,
      originalFile: null,
    });
    mocks.preparePiece.mockResolvedValue(mockPiece);
    mocks.performForListening.mockResolvedValue({
      notes: fixture.notes,
      pedals: [],
      duration: 4,
      seed: 1,
    });

    useScoreStore.setState({
      loading: true,
      selectedPresetId: 'clair_de_lune',
      playOnReady: false,
    });

    const { getByTestId } = render(<ScoreSidebar publishableKey={null} />);

    // Simulate selectPreset finishing so non-cached ready check can complete
    act(() => {
      useScoreStore.setState({
        lyCode: '\\version "2.24.0" { c4 d4 e4 f4 }',
        loading: false,
      });
    });

    await waitFor(() => {
      expect(getByTestId('music-desk')).toHaveAttribute('data-cached', 'false');
    });
    expect(mocks.preparePiece).toHaveBeenCalledTimes(1);
    expect(mocks.performForListening).toHaveBeenCalledTimes(1);
  });

  it('lazily hydrates preparePiece when switching Rubato style, transposing, or toggling to score track from a cached view', async () => {
    const fixture = installMockFetch('clair_de_lune');
    const hydratedPiece = {
      scoreMidi: fixture.midi,
      performanceMarks: { noteDynamics: new Map() },
      ornaments: [],
      rawAnnotations: [],
      writtenChords: [],
      loadPages: vi.fn(async () => ['<svg/>']),
    };
    mocks.getPreset.mockResolvedValue({ id: 'clair_de_lune', url: '/scores/clair_de_lune.ly', file: 'clair_de_lune.ly' });
    mocks.loadPresetSource.mockResolvedValue({
      lyCode: '\\version "2.24.0" { c4 d4 e4 f4 }',
      importedScore: null,
      originalFile: null,
    });
    mocks.preparePiece.mockResolvedValue(hydratedPiece);
    mocks.performForListening.mockResolvedValue({
      notes: fixture.notes,
      pedals: [],
      duration: 4,
      seed: 7,
    });

    useScoreStore.setState({
      loading: true,
      selectedPresetId: 'clair_de_lune',
      playOnReady: false,
    });

    const { getByTestId } = render(<ScoreSidebar publishableKey={null} />);
    await waitFor(() => {
      expect(getByTestId('music-desk')).toHaveAttribute('data-cached', 'true');
    });
    expect(mocks.preparePiece).not.toHaveBeenCalled();

    // 1. Transposition lazy hydration helper hydrates original Edition in place
    expect(mocks.lastDeskProps?.transpose?.ensureHydrated).toBeTypeOf('function');
    const hydrated = await mocks.lastDeskProps!.transpose!.ensureHydrated!();
    expect(mocks.preparePiece).toHaveBeenCalledTimes(1);
    expect(hydrated.lyCode).toBe('\\version "2.24.0" { c4 d4 e4 f4 }');
    expect(hydrated.piece).toBe(hydratedPiece);

    // 2. Subsequent style change reuses hydrated Edition without re-calling preparePiece
    expect(mocks.lastStyleOnChange).toBeTypeOf('function');
    await act(async () => {
      mocks.lastStyleOnChange!(1);
    });
    await waitFor(() => {
      expect(mocks.performForListening).toHaveBeenCalledTimes(1);
    });
    expect(mocks.preparePiece).toHaveBeenCalledTimes(1);
  });

  it('toggles from cached view to score track with lazy preparePiece hydration', async () => {
    const fixture = installMockFetch('chopin_op9_2');
    const hydratedPiece = {
      scoreMidi: fixture.midi,
      performanceMarks: undefined,
      ornaments: [],
      rawAnnotations: [],
      writtenChords: [],
      loadPages: vi.fn(async () => ['<svg/>']),
    };
    mocks.getPreset.mockResolvedValue({ id: 'chopin_op9_2', url: '/scores/chopin_op9_2.ly', file: 'chopin_op9_2.ly' });
    mocks.loadPresetSource.mockResolvedValue({
      lyCode: '\\version "2.24.0" { c4 d4 e4 f4 }',
      importedScore: null,
      originalFile: null,
    });
    mocks.preparePiece.mockResolvedValue(hydratedPiece);

    useScoreStore.setState({
      loading: false,
      lyCode: '\\version "2.24.0" { c4 d4 e4 f4 }',
      selectedPresetId: 'chopin_op9_2',
      playOnReady: false,
    });

    const { getByTestId } = render(<ScoreSidebar publishableKey={null} />);
    await waitFor(() => {
      expect(getByTestId('music-desk')).toHaveAttribute('data-cached', 'true');
    });
    expect(mocks.preparePiece).not.toHaveBeenCalled();

    await act(async () => {
      mocks.lastDeskProps!.onTrackChange!('score');
    });

    await waitFor(() => {
      expect(mocks.preparePiece).toHaveBeenCalledTimes(1);
      expect(useStudioStore.getState().activeTrack).toBe('score');
      expect(usePlaybackStore.getState().backend).toBe('live');
    });
  });

  it('prefetchNextTrack prefetches loadCachedSyncData for cache-eligible tracks without fetching .ly or calling preparePiece', async () => {
    installMockFetch('satie_gymnopedie_1');
    const controller = new AbortController();

    await prefetchNextTrack('satie_gymnopedie_1', controller.signal);

    expect(mocks.getPreset).not.toHaveBeenCalled();
    expect(mocks.loadPresetSource).not.toHaveBeenCalled();
    expect(mocks.preparePiece).not.toHaveBeenCalled();
    expect(mocks.fetchUrls.some((u) => u.includes('.sync.bin'))).toBe(true);
    expect(mocks.fetchUrls.some((u) => u.includes('.mid'))).toBe(true);
  });
});
