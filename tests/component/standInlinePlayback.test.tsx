import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import Stand from '@/components/music/Stand';
import type {
  Book,
  StandPlaybackController,
  StandPlaybackSnapshot,
} from '@/components/music/standBook';

const openBookMock = vi.fn();
const scoreFollowStartMock = vi.fn().mockResolvedValue(undefined);
const scoreFollowStopMock = vi.fn().mockResolvedValue(undefined);

vi.mock('@/components/music/standBook', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/music/standBook')>();
  return {
    ...actual,
    openBook: (...args: unknown[]) => openBookMock(...args),
  };
});

vi.mock('@/engine/scoreFollow/client', () => ({
  ScoreFollowSession: class MockScoreFollowSession {
    start = scoreFollowStartMock;
    stop = scoreFollowStopMock;
    updateLayout = vi.fn();
    reanchor = vi.fn();
    resumeAudio = vi.fn().mockResolvedValue(true);
  },
}));

function createMockPlayback(initial: Partial<StandPlaybackSnapshot> = {}) {
  let state: StandPlaybackSnapshot = {
    playing: false,
    loading: false,
    time: 0,
    duration: 24,
    ...initial,
  };
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const fn of listeners) fn();
  };

  const controller: StandPlaybackController & {
    setTime: (t: number) => void;
    setState: (patch: Partial<StandPlaybackSnapshot>) => void;
    playSpy: Mock<(fromSec?: number) => void>;
    pauseSpy: Mock<() => void>;
    disposeSpy: Mock<() => void>;
  } = {
    playSpy: vi.fn((fromSec?: number) => {
      if (fromSec !== undefined) state = { ...state, time: fromSec };
      state = { ...state, playing: true, loading: false };
      notify();
    }),
    pauseSpy: vi.fn(() => {
      state = { ...state, playing: false, loading: false };
      notify();
    }),
    disposeSpy: vi.fn(),
    getSnapshot: () => state,
    getCurrentTime: () => state.time,
    play(fromSec?: number) {
      controller.playSpy(fromSec);
    },
    pause() {
      controller.pauseSpy();
    },
    toggle() {
      if (state.playing) controller.pause();
      else controller.play();
    },
    seek(timeSec: number) {
      state = { ...state, time: timeSec };
      notify();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      controller.disposeSpy();
    },
    setTime(t: number) {
      state = { ...state, time: t };
      notify();
    },
    setState(patch: Partial<StandPlaybackSnapshot>) {
      state = { ...state, ...patch };
      notify();
    },
  };
  return controller;
}

function createPlayableBook(playback: StandPlaybackController, rowCount = 6): Book {
  const rows = Array.from({ length: rowCount }, (_, i) => {
    const row = {
      page: 0,
      moment: i,
      end: i + 1,
      left: 0,
      right: 100,
      top: i * 20,
      bottom: i * 20 + 18,
    };
    const measure = {
      moment: i,
      end: i + 1,
      number: i + 1,
      left: 0,
      right: 100,
      row: i,
    };
    return {
      row,
      index: i,
      measures: [measure],
      ratio: (row.bottom - row.top + 1.4) / (row.right - row.left + 4),
    };
  });

  const timeline = rows.map((r, i) => ({
    bar: r.measures[0],
    scoreStart: i * 4,
    scoreEnd: (i + 1) * 4,
    start: i * 4,
    end: (i + 1) * 4,
    cues: [],
    pass: 0,
    nextRowIndex: i + 1 < rows.length ? i + 1 : -1,
  }));

  const times = new Map(timeline.map((entry) => [entry.bar, entry]));

  return {
    score: {
      rows: rows.map((r) => r.row),
      measures: rows.flatMap((r) => r.measures),
      repeats: '',
      pages: [{ box: [0, 0, 100, rowCount * 20] }],
    },
    rows,
    pages: ['<svg></svg>'],
    anchor: 1,
    times,
    timeline,
    playback,
    title: 'Nocturne Op. 9 No. 2',
    credit: 'Chopin',
    play: (sec: number) => playback.play(sec),
    midi: {
      duration: rowCount * 4,
      header: { ppq: 480, timeSignatures: [], ticksToSeconds: (t: number) => t / 480 },
      tracks: [],
    } as unknown as Book['midi'],
    pausedBar: undefined,
    ornaments: [],
    rawAnnotations: [],
    composer: 'Chopin',
    notes: [],
  };
}

describe('Stand inline playback dock and page sync', () => {
  const originalResizeObserver = globalThis.ResizeObserver;

  beforeEach(() => {
    localStorage.clear();
    scoreFollowStartMock.mockClear();
    scoreFollowStopMock.mockClear();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-page');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    // Provide a deterministic non-zero rack size so systems and measure buttons mount in jsdom
    globalThis.ResizeObserver = class MockResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
      }
      observe(target: Element) {
        this.cb(
          [
            {
              target,
              contentRect: { width: 900, height: 600 } as DOMRectReadOnly,
            } as ResizeObserverEntry,
          ],
          this as unknown as ResizeObserver,
        );
      }
      unobserve() {}
      disconnect() {}
    };
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    vi.restoreAllMocks();
  });

  it('auditions a selected measure inline without calling listenFrom or close', async () => {
    const playback = createMockPlayback();
    openBookMock.mockResolvedValue(createPlayableBook(playback));
    const closeSpy = vi.fn();
    const listenFromSpy = vi.fn();

    const { container } = render(
      <Stand
        request={{ mode: 'score', id: 'chopin_op9_2' }}
        direct={true}
        close={closeSpy}
        listenFrom={listenFromSpy}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector('.stand-listen')).not.toBeNull();
    });

    // Activate bar picking and select bar 2
    fireEvent.click(container.querySelector('.stand-listen')!);
    const pickButtons = container.querySelectorAll<HTMLButtonElement>('.stand-pick');
    expect(pickButtons.length).toBeGreaterThan(1);

    fireEvent.click(pickButtons[1]);

    // Starts inline playback from bar 2 (4s) while keeping Stand open
    expect(playback.playSpy).toHaveBeenCalledWith(4);
    expect(closeSpy).not.toHaveBeenCalled();
    expect(listenFromSpy).not.toHaveBeenCalled();
    expect(container.querySelector('.stand-page')).not.toBeNull();
    expect(container.querySelector('.stand-play')).toHaveAttribute('aria-pressed', 'true');
  });

  it('toggles playback from both the footer control and the quiet-mode fullscreen pill', async () => {
    const playback = createMockPlayback({ playing: true, time: 0.5 });
    openBookMock.mockResolvedValue(createPlayableBook(playback));

    const { container } = render(
      <Stand
        request={{ mode: 'record', id: 'chopin_op9_2' }}
        direct={false}
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector('.stand-play')).not.toBeNull();
    });

    // Entering from an active recording preserves playing state in the footer
    const footerPlay = container.querySelector<HTMLButtonElement>('.stand-play')!;
    expect(footerPlay).toHaveAttribute('aria-pressed', 'true');

    // Toggle pause via footer button
    fireEvent.click(footerPlay);
    expect(playback.pauseSpy).toHaveBeenCalledTimes(1);
    expect(footerPlay).toHaveAttribute('aria-pressed', 'false');

    // Toggle play via footer button
    fireEvent.click(footerPlay);
    expect(playback.playSpy).toHaveBeenCalledTimes(1);
    expect(footerPlay).toHaveAttribute('aria-pressed', 'true');

    // Enter fullscreen quiet mode and toggle via quiet-mode pill
    fireEvent.click(container.querySelector('.stand-expand')!);
    const quietPill = container.querySelector<HTMLButtonElement>('.stand-play-quiet');
    expect(quietPill).not.toBeNull();
    expect(quietPill).toHaveAttribute('data-playing', 'true');

    fireEvent.click(quietPill!);
    expect(playback.pauseSpy).toHaveBeenCalledTimes(2);
    expect(quietPill).toHaveAttribute('data-playing', 'false');
  });

  it('highlights the active measure and turns pages automatically as playback advances', async () => {
    const playback = createMockPlayback({ playing: true, time: 0.5 });
    openBookMock.mockResolvedValue(createPlayableBook(playback, 6));

    const { container } = render(
      <Stand
        request={{ mode: 'track', id: 'chopin_op9_2' }}
        direct={false}
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector('.stand-follow-bar[data-bar="1"]')).not.toBeNull();
    });

    // Advance playback into bar 5 (t = 16.5s) which is on a later page
    act(() => {
      playback.setTime(16.5);
    });

    await waitFor(() => {
      expect(container.querySelector('.stand-follow-bar[data-bar="5"]')).not.toBeNull();
      expect(container.querySelector('.stand-progress b')?.textContent?.trim()).not.toBe('1 / 3');
    });
  });

  it('pauses inline playback when score following starts and stops score following when inline playback starts', async () => {
    const playback = createMockPlayback({ playing: true, time: 1.0 });
    openBookMock.mockResolvedValue(createPlayableBook(playback));

    const { container } = render(
      <Stand
        request={{ mode: 'score', id: 'chopin_op9_2' }}
        direct={true}
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector('.stand-follow')).not.toBeNull();
    });

    // Starting score following pauses inline playback
    fireEvent.click(container.querySelector('.stand-follow')!);
    await waitFor(() => {
      expect(playback.pauseSpy).toHaveBeenCalled();
      expect(scoreFollowStartMock).toHaveBeenCalledTimes(1);
    });

    // Starting inline playback stops active ScoreFollowSession
    fireEvent.click(container.querySelector('.stand-play')!);
    await waitFor(() => {
      expect(scoreFollowStopMock).toHaveBeenCalled();
      expect(playback.playSpy).toHaveBeenCalled();
    });
  });

  it('disposes the playback controller cleanly when Music Stand unmounts', async () => {
    const playback = createMockPlayback();
    openBookMock.mockResolvedValue(createPlayableBook(playback));

    const { container, unmount } = render(
      <Stand
        request={{ mode: 'score', id: 'chopin_op9_2' }}
        direct={true}
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector('.stand-play')).not.toBeNull();
    });

    unmount();
    expect(playback.disposeSpy).toHaveBeenCalledTimes(1);
  });
});
