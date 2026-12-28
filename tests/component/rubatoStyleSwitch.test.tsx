import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Midi } from '@tonejs/midi';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@/i18n';

const performForListeningMock = vi.fn();
const preparePieceMock = vi.fn();
const loadCachedSyncDataMock = vi.fn();

vi.mock('@/engine/performance/client', () => ({
  prewarmRubatoWorker: vi.fn(async () => {}),
}));

vi.mock('@/engine/performance/listening', async () => {
  const actual = await vi.importActual<typeof import('@/engine/performance/listening')>(
    '@/engine/performance/listening',
  );
  return {
    ...actual,
    performForListening: (...args: unknown[]) => performForListeningMock(...args),
  };
});

vi.mock('@/engine/piece', () => ({
  preparePiece: (...args: unknown[]) => preparePieceMock(...args),
}));

vi.mock('@/engine/audioCache', async () => {
  const actual = await vi.importActual<typeof import('@/engine/audioCache')>('@/engine/audioCache');
  return {
    ...actual,
    hasAudioCache: (scoreId?: string | null) => scoreId === 'chopin_op9_2' || scoreId === 'bach_wtc1_prelude1',
    isCacheEligible: (input: { scoreId?: string | null; rubatoStyleId?: number }) =>
      (input.scoreId === 'chopin_op9_2' || input.scoreId === 'bach_wtc1_prelude1') &&
      (input.rubatoStyleId ?? 0) === 0,
  };
});

vi.mock('@/engine/audioCacheSync', () => ({
  loadCachedSyncData: (...args: unknown[]) => loadCachedSyncDataMock(...args),
  loadCachedPerformanceMidi: vi.fn(),
}));

vi.mock('@/components/TransportBar', () => ({
  PlayerBar: () => null,
}));

vi.mock('@/components/music/MusicDesk', () => ({
  MusicDesk: ({ below }: { below?: ReactNode }) => <div data-testid="mock-music-desk">{below}</div>,
  PieceHeading: () => null,
}));

vi.mock('@/components/music/useAlbumTracks', () => ({
  useAlbumTracks: () => null,
}));

vi.mock('@/components/repertoire/albumLookup', () => ({
  albumArt: () => '',
  albumTitle: () => '',
  scoreTitle: () => '',
  useScoreAlbum: () => undefined,
  useScoreArtwork: () => '',
}));

vi.mock('@/components/records/Collection', () => ({
  FavoriteButton: () => null,
}));

import { ScoreSidebar } from '@/components/ScoreSidebar';
import { AUDIO_PREFS_KEY } from '@/engine/audioDefaults';
import { usePlaybackStore } from '@/store/playbackStore';
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';

function makePianoMidi(): Midi {
  const midi = new Midi();
  const track = midi.addTrack();
  track.instrument.number = 0;
  track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 64, time: 0.5, duration: 0.5, velocity: 0.7 });
  return midi;
}

function makePerformance() {
  return {
    notes: [
      { p: 60, s: 0, d: 0.5, v: 80, sc: 0, sd: 0.5 },
      { p: 64, s: 0.55, d: 0.5, v: 82, sc: 0.5, sd: 0.5 },
    ],
    pedals: [],
    duration: 1.2,
  };
}

describe('Deferred Rubato style switch with inline cancel', () => {
  const originalSwitchTimbre = useStudioStore.getState().switchTimbre;
  const originalPromoteToLive = usePlaybackStore.getState().promoteToLive;
  const originalPlayFrom = useStudioStore.getState().playFrom;

  beforeEach(() => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    window.history.pushState({}, '', '/editor/chopin_op9_2');
    localStorage.clear();
    setLocale('en');
    performForListeningMock.mockReset();
    preparePieceMock.mockReset();
    loadCachedSyncDataMock.mockReset();

    const midi = makePianoMidi();
    preparePieceMock.mockResolvedValue({
      scoreMidi: midi,
      scoreNotes: [
        { midi: 60, time: 0, duration: 0.5, velocity: 0.7 },
        { midi: 64, time: 0.5, duration: 0.5, velocity: 0.7 },
      ],
      rawAnnotations: [],
      writtenChords: [],
      totalBars: 2,
      midiNotation: false,
      performanceMarks: new Map(),
      sheetPages: [],
      loadPages: vi.fn(async () => []),
    });
    loadCachedSyncDataMock.mockResolvedValue({
      scoreId: 'chopin_op9_2',
      midi,
      notes: [
        { p: 60, s: 0, d: 0.5, v: 80, sc: 0, sd: 0.5 },
        { p: 64, s: 0.5, d: 0.5, v: 80, sc: 0.5, sd: 0.5 },
      ],
      duration: 211,
      loadPages: vi.fn(async () => []),
    });

    useStudioStore.setState({
      busy: false,
      exportingWav: false,
      progressPct: 0,
      errorMsg: '',
      takes: [],
      activeTakeId: undefined,
      activeTrack: 'final_restored',
      pianoReady: false,
      pianoLoading: false,
      pianoError: '',
      rubatoStyleId: 0,
      rubatoCfgScale: 1.35,
      switchTimbre: vi.fn(async () => {
        useStudioStore.setState({ pianoReady: true, pianoLoading: false, pianoError: '' });
      }),
      playFrom: vi.fn(),
    });

    usePlaybackStore.setState({
      backend: 'cache',
      playing: true,
      waiting: false,
      failed: false,
      errorMsg: '',
      duration: 211,
      activePiece: {
        scoreId: 'chopin_op9_2',
        title: 'Nocturne Op. 9 No. 2',
        artist: 'Chopin',
        href: '/editor/chopin_op9_2',
        source: 'catalog',
      },
      promoteToLive: vi.fn(() => {
        usePlaybackStore.setState({ backend: 'live', playing: true, waiting: false });
        return { wasPlaying: true, cachedTime: 72, scoreTime: 0.5 };
      }),
    });

    useScoreStore.setState({
      loading: false,
      error: '',
      selectedPresetId: 'chopin_op9_2',
      selectedPreset: null,
      lyCode: '\\relative c\' { c4 e g c }',
      importedScore: null,
      originalFile: null,
      transposition: undefined,
      playOnReady: false,
    });
  });

  afterEach(() => {
    useStudioStore.setState({
      switchTimbre: originalSwitchTimbre,
      playFrom: originalPlayFrom,
    });
    usePlaybackStore.setState({
      promoteToLive: originalPromoteToLive,
    });
    window.history.pushState({}, '', '/');
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('keeps cached playback and audioPrefs intact on failure, and supports Retry and Dismiss', async () => {
    const user = userEvent.setup();
    performForListeningMock.mockRejectedValueOnce(new Error('ONNX inference failed'));

    render(<ScoreSidebar publishableKey={null} />);

    const dramaticBtn = await screen.findByRole('button', { name: 'Dramatic Romantic' });
    await user.click(dramaticBtn);

    await screen.findByText('Couldn’t switch style; please try again.');

    expect(usePlaybackStore.getState().promoteToLive).not.toHaveBeenCalled();
    expect(usePlaybackStore.getState().backend).toBe('cache');
    expect(usePlaybackStore.getState().playing).toBe(true);
    expect(useStudioStore.getState().rubatoStyleId).toBe(0);
    expect(localStorage.getItem(AUDIO_PREFS_KEY)).toBeNull();
    expect(useStudioStore.getState().switchTimbre).toHaveBeenCalledWith(
      useStudioStore.getState().activeTimbreId,
      false,
    );

    // Retry should re-attempt Dramatic Romantic (styleId = 1), not style 0
    performForListeningMock.mockRejectedValueOnce(new Error('Still failing'));
    const picker = screen.getByRole('region', { name: 'Interpretation style' });
    const retryBtn = within(picker).getByRole('button', { name: 'Retry' });
    await user.click(retryBtn);

    await waitFor(() => {
      expect(performForListeningMock).toHaveBeenCalledTimes(2);
    });
    expect(performForListeningMock.mock.calls[1]?.[7]).toMatchObject({ styleId: 1 });
    expect(useStudioStore.getState().rubatoStyleId).toBe(0);

    // Dismiss clears the inline error banner
    const dismissBtn = await within(picker).findByRole('button', { name: 'Dismiss' });
    await user.click(dismissBtn);
    expect(screen.queryByText('Couldn’t switch style; please try again.')).not.toBeInTheDocument();
  });

  it('renders an enabled inline Cancel button during an active switch and aborts cleanly without error', async () => {
    const user = userEvent.setup();
    let capturedSignal: AbortSignal | undefined;
    performForListeningMock.mockImplementation(
      (_midi, _src, _imp, onProgress, signal: AbortSignal) => {
        capturedSignal = signal;
        onProgress?.(42, 100);
        return new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        });
      },
    );

    render(<ScoreSidebar publishableKey={null} />);

    const dramaticBtn = await screen.findByRole('button', { name: 'Dramatic Romantic' });
    await user.click(dramaticBtn);

    const cancelBtn = await screen.findByRole('button', { name: 'Cancel' });
    expect(cancelBtn).toBeEnabled();
    expect(dramaticBtn).toBeDisabled();
    expect(dramaticBtn).toHaveAttribute('data-pending', 'true');
    expect(screen.getByText(/Switching to Dramatic Romantic/)).toBeInTheDocument();
    expect(screen.getByText(/42%/)).toBeInTheDocument();
    expect(usePlaybackStore.getState().promoteToLive).not.toHaveBeenCalled();

    await user.click(cancelBtn);

    expect(capturedSignal?.aborted).toBe(true);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    });
    expect(dramaticBtn).toBeEnabled();
    expect(dramaticBtn).not.toHaveAttribute('data-pending');
    expect(screen.queryByText('Could not switch style. Please try again.')).not.toBeInTheDocument();
    expect(usePlaybackStore.getState().promoteToLive).not.toHaveBeenCalled();
    expect(usePlaybackStore.getState().backend).toBe('cache');
    expect(useStudioStore.getState().rubatoStyleId).toBe(0);
    expect(localStorage.getItem(AUDIO_PREFS_KEY)).toBeNull();
  });

  it('defers live promotion and rubatoStyleId persistence until inference resolves', async () => {
    const user = userEvent.setup();
    let resolveInference!: (perf: ReturnType<typeof makePerformance>) => void;
    performForListeningMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveInference = resolve;
        }),
    );

    render(<ScoreSidebar publishableKey={null} />);

    const dramaticBtn = await screen.findByRole('button', { name: 'Dramatic Romantic' });
    await user.click(dramaticBtn);

    await screen.findByRole('button', { name: 'Cancel' });
    expect(usePlaybackStore.getState().promoteToLive).not.toHaveBeenCalled();
    expect(useStudioStore.getState().rubatoStyleId).toBe(0);
    expect(localStorage.getItem(AUDIO_PREFS_KEY)).toBeNull();

    await act(async () => {
      resolveInference(makePerformance());
    });

    await waitFor(() => {
      expect(usePlaybackStore.getState().promoteToLive).toHaveBeenCalledWith('style', {
        managedByView: true,
      });
    });
    await waitFor(() => {
      expect(useStudioStore.getState().rubatoStyleId).toBe(1);
    });
    const saved = JSON.parse(localStorage.getItem(AUDIO_PREFS_KEY) || '{}');
    expect(saved.rubatoStyleId).toBe(1);
    expect(usePlaybackStore.getState().backend).toBe('live');
  });

  it('aborts and prevents stale inference from committing when navigating to another piece', async () => {
    const user = userEvent.setup();
    let capturedSignal: AbortSignal | undefined;
    let resolveInference!: (perf: ReturnType<typeof makePerformance>) => void;
    performForListeningMock.mockImplementation((_midi, _src, _imp, _prog, signal: AbortSignal) => {
      capturedSignal = signal;
      return new Promise((resolve) => {
        resolveInference = resolve;
      });
    });

    render(<ScoreSidebar publishableKey={null} />);

    const dramaticBtn = await screen.findByRole('button', { name: 'Dramatic Romantic' });
    await user.click(dramaticBtn);
    await screen.findByRole('button', { name: 'Cancel' });

    // Navigate to another piece before inference finishes
    await act(async () => {
      useScoreStore.setState({ selectedPresetId: 'bach_wtc1_prelude1' });
    });

    expect(capturedSignal?.aborted).toBe(true);

    // Even if the stale promise later resolves, it must not promote or persist style
    await act(async () => {
      resolveInference(makePerformance());
    });

    expect(usePlaybackStore.getState().promoteToLive).not.toHaveBeenCalled();
    expect(useStudioStore.getState().rubatoStyleId).toBe(0);
    expect(localStorage.getItem(AUDIO_PREFS_KEY)).toBeNull();
  });
});
