import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '@/engine/arpeggio';
import { useScoreStore } from '@/store/useScoreStore';

const pianoRollPreload = vi.fn(() => Promise.resolve(null));
const grandPianoPreload = vi.fn(() => Promise.resolve(null));

vi.mock('@/routes', () => {
  const PianoRoll = Object.assign(
    ({ className, onSeek }: { className?: string; onSeek?: (t: number) => void }) => (
      <div data-testid="mock-piano-roll" className={className} data-has-seek={Boolean(onSeek)} />
    ),
    { preload: () => pianoRollPreload() },
  );
  const GrandPianoStage = Object.assign(
    ({ className, onFallbackView }: { className?: string; onFallbackView?: () => void }) => (
      <div data-testid="mock-grand-stage" className={className}>
        <button type="button" onClick={onFallbackView}>fallback-to-score</button>
      </div>
    ),
    { preload: () => grandPianoPreload() },
  );
  return { PianoRoll, GrandPianoStage };
});

vi.mock('@/components/music/PlaybackKeyboard', () => ({
  PlaybackKeyboard: () => <div data-testid="mock-playback-keyboard" className="playback-keyboard" />,
}));

import { ScoreReaderShell } from '@/components/music/ScoreReaderShell';
import { useReaderFullscreen } from '@/components/music/useReaderFullscreen';
import { useReaderTopOffset } from '@/components/music/useReaderTopOffset';

const fakeMidi = {} as Midi;
const fakeNotes: SimpleNote[] = [{ p: 60, s: 0, d: 1, v: 80, ch: 0 }];
const fakeBars = [{ start: 0 }, { start: 2 }];

describe('useReaderTopOffset', () => {
  let resizeCallbacks: ResizeObserverCallback[] = [];
  let observedTargets: Element[] = [];
  let disconnectSpy: ReturnType<typeof vi.fn<() => void>>;
  let originalResizeObserver: typeof ResizeObserver;
  let originalMatchMedia: typeof window.matchMedia;
  let originalScrollY: PropertyDescriptor | undefined;

  beforeEach(() => {
    resizeCallbacks = [];
    observedTargets = [];
    disconnectSpy = vi.fn();
    originalResizeObserver = globalThis.ResizeObserver;
    originalMatchMedia = window.matchMedia;
    originalScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');

    class TrackingResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        resizeCallbacks.push(cb);
      }
      observe(target: Element) {
        observedTargets.push(target);
      }
      unobserve() {}
      disconnect() {
        disconnectSpy();
      }
      trigger() {
        this.cb([], this as unknown as ResizeObserver);
      }
    }
    globalThis.ResizeObserver = TrackingResizeObserver as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    window.matchMedia = originalMatchMedia;
    if (originalScrollY) {
      Object.defineProperty(window, 'scrollY', originalScrollY);
    } else {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    }
  });

  function OffsetHarness({
    enabled,
    dep = 0,
    topValue = 120.4,
  }: {
    enabled: boolean;
    dep?: number;
    topValue?: number;
  }) {
    const reader = useRef<HTMLDivElement>(null);
    useReaderTopOffset(reader, enabled, [dep]);
    return (
      <div data-testid="outer">
        <div data-testid="desk">
          <div
            data-testid="reader"
            ref={(el) => {
              reader.current = el;
              if (el) {
                el.getBoundingClientRect = () =>
                  ({ top: topValue, left: 0, right: 0, bottom: topValue + 200, width: 360, height: 200, x: 0, y: topValue, toJSON: () => {} }) as DOMRect;
              }
            }}
          />
        </div>
      </div>
    );
  }

  it('sets --reader-top on both desktop and mobile viewports, observes desk and desk.parentElement, and cleans up on unmount', () => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 40 });
    const removeListenerSpy = vi.spyOn(window, 'removeEventListener');

    const { rerender, unmount } = render(<OffsetHarness enabled topValue={120.4} />);
    const readerEl = screen.getByTestId('reader');
    const deskEl = screen.getByTestId('desk');
    const outerEl = screen.getByTestId('outer');

    expect(readerEl.style.getPropertyValue('--reader-top')).toBe('160px');
    expect(observedTargets).toContain(deskEl);
    expect(observedTargets).toContain(outerEl);

    // Re-measure on window resize
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 55 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(readerEl.style.getPropertyValue('--reader-top')).toBe('175px');

    // Re-measure on ResizeObserver callback
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 70 });
    act(() => {
      resizeCallbacks.forEach((cb) => cb([], {} as ResizeObserver));
    });
    expect(readerEl.style.getPropertyValue('--reader-top')).toBe('190px');

    // Re-measure when deps change
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 10 });
    rerender(<OffsetHarness enabled dep={1} topValue={100} />);
    expect(readerEl.style.getPropertyValue('--reader-top')).toBe('110px');

    unmount();
    expect(disconnectSpy).toHaveBeenCalled();
    expect(removeListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function));
  });

  it('skips setting --reader-top when disabled', () => {
    render(<OffsetHarness enabled={false} topValue={120} />);
    const readerEl = screen.getByTestId('reader');
    expect(readerEl.style.getPropertyValue('--reader-top')).toBe('');
  });
});

describe('ScoreReaderShell', () => {
  beforeEach(() => {
    useScoreStore.setState({ stageView: 'score' });
    pianoRollPreload.mockClear();
    grandPianoPreload.mockClear();
  });

  it('renders score view with headerLeading, book heading, scorePanel, and PlaybackKeyboard', () => {
    const { container } = render(
      <ScoreReaderShell
        headerLeading={<h2>跟着谱子听</h2>}
        bars={fakeBars}
        getTime={() => 0}
        onSeek={() => {}}
        playing={true}
        midi={fakeMidi}
        notes={fakeNotes}
        bookTitle="降E大调夜曲"
        bookKey="Op. 9 No. 2"
        scorePanel={<div data-testid="score-panel">Score SVG</div>}
      />,
    );

    const reader = container.querySelector('.desk-reader');
    expect(reader).toHaveAttribute('data-expanded', 'false');
    expect(reader).toHaveAttribute('data-keys', 'true');
    expect(reader).toHaveAttribute('data-playing', 'true');
    expect(reader).toHaveAttribute('data-view', 'score');

    expect(screen.getByRole('heading', { name: '跟着谱子听' })).toBeInTheDocument();
    expect(container.querySelector('.score-book-title')?.textContent).toBe('降E大调夜曲');
    expect(container.querySelector('.score-book-key')?.textContent).toBe('Op. 9 No. 2');
    expect(screen.getByTestId('score-panel')).toBeInTheDocument();
    expect(screen.getByTestId('mock-playback-keyboard')).toBeInTheDocument();
  });

  it('switches between score, waterfall, and grand views and preloads on pointer enter', () => {
    const { container } = render(
      <ScoreReaderShell
        headerLeading={<h2>跟着谱子听</h2>}
        bars={fakeBars}
        getTime={() => 0}
        onSeek={() => {}}
        playing={false}
        midi={fakeMidi}
        notes={fakeNotes}
        bookTitle="Nocturne"
        scorePanel={<div data-testid="score-panel">Score</div>}
      />,
    );

    const scoreBtn = screen.getByRole('button', { name: '曲谱' });
    const waterfallBtn = screen.getByRole('button', { name: '瀑布' });
    const grandBtn = screen.getByRole('button', { name: '钢琴' });

    expect(scoreBtn).toHaveAttribute('aria-pressed', 'true');
    expect(waterfallBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.pointerEnter(waterfallBtn);
    expect(pianoRollPreload).toHaveBeenCalledTimes(1);

    fireEvent.click(waterfallBtn);
    expect(container.querySelector('.desk-reader')).toHaveAttribute('data-view', 'waterfall');
    expect(waterfallBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('mock-piano-roll')).toHaveClass('desk-roll');
    expect(screen.getByTestId('mock-piano-roll')).toHaveAttribute('data-has-seek', 'true');
    expect(screen.getByRole('button', { name: '全屏瀑布' })).toBeInTheDocument();
    expect(screen.queryByTestId('score-panel')).not.toBeInTheDocument();

    fireEvent.pointerEnter(grandBtn);
    expect(grandPianoPreload).toHaveBeenCalledTimes(1);

    fireEvent.click(grandBtn);
    expect(container.querySelector('.desk-reader')).toHaveAttribute('data-view', 'grand');
    expect(grandBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('mock-grand-stage')).toHaveClass('desk-grand');
    expect(screen.getByRole('button', { name: '全屏钢琴' })).toBeInTheDocument();

    // GrandPianoStage fallback returns to score view
    fireEvent.click(screen.getByRole('button', { name: 'fallback-to-score' }));
    expect(container.querySelector('.desk-reader')).toHaveAttribute('data-view', 'score');
    expect(screen.getByTestId('score-panel')).toBeInTheDocument();
  });

  it('toggles fullscreen state via button and exits on Escape', () => {
    const { container } = render(
      <ScoreReaderShell
        headerLeading={<h2>跟着谱子听</h2>}
        bars={fakeBars}
        getTime={() => 0}
        onSeek={() => {}}
        playing={false}
        midi={fakeMidi}
        notes={fakeNotes}
        bookTitle="Nocturne"
        scorePanel={<div>Score</div>}
      />,
    );

    const reader = container.querySelector('.desk-reader');
    const expandBtn = screen.getByRole('button', { name: '全屏看谱' });
    expect(reader).toHaveAttribute('data-expanded', 'false');

    fireEvent.click(expandBtn);
    expect(reader).toHaveAttribute('data-expanded', 'true');
    expect(screen.getByRole('button', { name: '退出全屏' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(reader).toHaveAttribute('data-expanded', 'false');
    expect(screen.getByRole('button', { name: '全屏看谱' })).toBeInTheDocument();
  });

  it('renders scoreFallback, waterfallFallback, and grandFallback when data is absent', () => {
    render(
      <ScoreReaderShell
        headerLeading={<button type="button">精选演奏</button>}
        bars={[]}
        getTime={() => 0}
        onSeek={() => {}}
        playing={false}
        bookTitle="Nocturne"
        scoreFallback={<p role="alert">随奏谱加载失败。</p>}
        waterfallFallback={<div className="desk-roll-wait" role="alert">瀑布加载失败</div>}
        grandFallback={<div className="desk-roll-wait" role="alert">钢琴加载失败</div>}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('随奏谱加载失败。');
    expect(screen.queryByTestId('mock-playback-keyboard')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '瀑布' }));
    expect(screen.getByRole('alert')).toHaveTextContent('瀑布加载失败');

    fireEvent.click(screen.getByRole('button', { name: '钢琴' }));
    expect(screen.getByRole('alert')).toHaveTextContent('钢琴加载失败');
  });

  it('renders default loading status in waterfall and grand views when fallbacks are omitted', () => {
    render(
      <ScoreReaderShell
        headerLeading={<button type="button">精选演奏</button>}
        bars={[]}
        getTime={() => 0}
        onSeek={() => {}}
        playing={false}
        bookTitle="Nocturne"
        scoreFallback={<p role="status">正在准备随奏谱…</p>}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('正在准备随奏谱…');

    fireEvent.click(screen.getByRole('button', { name: '瀑布' }));
    expect(screen.getByRole('status')).toHaveTextContent('正在准备钢琴瀑布…');

    fireEvent.click(screen.getByRole('button', { name: '钢琴' }));
    expect(screen.getByRole('status')).toHaveTextContent('正在准备 3D 施坦威钢琴…');
  });

  it('renders Harmony toggle, conditional Degrees pill, and HarmonyReadout footer in score view', () => {
    const onToggleHarmony = vi.fn();
    const onToggleDegrees = vi.fn();
    const harmonyData = {
      midi: null,
      events: [
        {
          tick: 0,
          end: 960,
          chord: { root: 0, kind: 'major', symbol: 'C' },
          degree: 'I',
          written: true,
        },
        {
          tick: 960,
          end: 1920,
          chord: { root: 7, kind: 'major', symbol: 'G' },
          degree: 'V',
          written: false,
        },
      ],
      times: [
        { start: 0, end: 1 },
        { start: 1, end: 2 },
      ],
      live: {
        subscribe: () => () => {},
        getSnapshot: () => 0,
      },
    };

    const { container, rerender } = render(
      <ScoreReaderShell
        headerLeading={<h2>跟着谱子听</h2>}
        bars={fakeBars}
        getTime={() => 0}
        onSeek={() => {}}
        playing={false}
        midi={fakeMidi}
        notes={fakeNotes}
        bookTitle="Nocturne"
        harmony={{
          enabled: false,
          degrees: false,
          onToggleHarmony,
          onToggleDegrees,
          data: harmonyData,
        }}
        scorePanel={<div data-testid="score-panel">Score</div>}
      />,
    );

    const harmonyBtn = screen.getByRole('button', { name: '和声' });
    expect(harmonyBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: '级数' })).not.toBeInTheDocument();
    expect(container.querySelector('.score-book-harmony-foot')).not.toBeInTheDocument();

    fireEvent.click(harmonyBtn);
    expect(onToggleHarmony).toHaveBeenCalledTimes(1);

    rerender(
      <ScoreReaderShell
        headerLeading={<h2>跟着谱子听</h2>}
        bars={fakeBars}
        getTime={() => 0}
        onSeek={() => {}}
        playing={false}
        midi={fakeMidi}
        notes={fakeNotes}
        bookTitle="Nocturne"
        harmony={{
          enabled: true,
          degrees: true,
          onToggleHarmony,
          onToggleDegrees,
          data: harmonyData,
        }}
        scorePanel={<div data-testid="score-panel">Score</div>}
      />,
    );

    expect(screen.getByRole('button', { name: '和声' })).toHaveAttribute('aria-pressed', 'true');
    const degreesBtn = screen.getByRole('button', { name: '级数' });
    expect(degreesBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(degreesBtn);
    expect(onToggleDegrees).toHaveBeenCalledTimes(1);

    const footer = container.querySelector('.score-book-harmony-foot');
    expect(footer).toBeInTheDocument();
    expect(footer?.querySelector('[data-current-chord="C"]')).toBeInTheDocument();
    expect(footer?.textContent).toContain('I');
    expect(footer?.textContent).toContain('G · V');

    // Fullscreen preserves harmony controls and footer
    fireEvent.click(screen.getByRole('button', { name: '全屏看谱' }));
    expect(container.querySelector('.desk-reader')).toHaveAttribute('data-expanded', 'true');
    expect(screen.getByRole('button', { name: '和声' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '级数' })).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('.score-book-harmony-foot')).toBeInTheDocument();

    // Switching to waterfall hides harmony controls; returning to score restores them
    fireEvent.click(screen.getByRole('button', { name: '瀑布' }));
    expect(screen.queryByRole('button', { name: '和声' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '曲谱' }));
    expect(screen.getByRole('button', { name: '和声' })).toBeInTheDocument();
  });

  it('switches to split view, preloads PianoRoll on hover, stacks waterfall above score book without PlaybackKeyboard, and preserves harmony controls', () => {
    const harmonyData = {
      midi: null,
      events: [
        {
          tick: 0,
          end: 960,
          chord: { root: 0, kind: 'major', symbol: 'C' },
          degree: 'I',
          written: true,
        },
      ],
      times: [{ start: 0, end: 1 }],
      live: {
        subscribe: () => () => {},
        getSnapshot: () => 0,
      },
    };

    const { container } = render(
      <ScoreReaderShell
        headerLeading={<h2>跟着谱子听</h2>}
        bars={fakeBars}
        getTime={() => 0}
        onSeek={() => {}}
        playing={true}
        midi={fakeMidi}
        notes={fakeNotes}
        bookTitle="Moonlight Miniature"
        harmony={{
          enabled: true,
          degrees: false,
          onToggleHarmony: () => {},
          onToggleDegrees: () => {},
          data: harmonyData,
        }}
        scorePanel={<div data-testid="score-panel">Score SVG</div>}
      />,
    );

    const scoreBtn = screen.getByRole('button', { name: '曲谱' });
    const splitBtn = screen.getByRole('button', { name: '分屏' });
    const waterfallBtn = screen.getByRole('button', { name: '瀑布' });
    const grandBtn = screen.getByRole('button', { name: '钢琴' });

    expect(splitBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.pointerEnter(splitBtn);
    expect(pianoRollPreload).toHaveBeenCalledTimes(1);

    fireEvent.click(splitBtn);
    const reader = container.querySelector('.desk-reader');
    expect(reader).toHaveAttribute('data-view', 'split');
    expect(reader).toHaveAttribute('data-keys', 'false');
    expect(splitBtn).toHaveAttribute('aria-pressed', 'true');
    expect(scoreBtn).toHaveAttribute('aria-pressed', 'false');
    expect(waterfallBtn).toHaveAttribute('aria-pressed', 'false');
    expect(grandBtn).toHaveAttribute('aria-pressed', 'false');

    const roll = screen.getByTestId('mock-piano-roll');
    const scoreBook = container.querySelector('.score-book');
    expect(roll).toHaveClass('desk-roll', 'desk-roll-split');
    expect(scoreBook).toBeInTheDocument();
    expect(screen.getByTestId('score-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-playback-keyboard')).not.toBeInTheDocument();
    // Waterfall appears before score book in DOM order
    expect(roll.compareDocumentPosition(scoreBook!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Harmony controls & footer remain intact in split mode
    expect(screen.getByRole('button', { name: '和声' })).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('.score-book-harmony-foot')).toBeInTheDocument();

    // Returning to score restores PlaybackKeyboard and removes PianoRoll
    fireEvent.click(scoreBtn);
    expect(reader).toHaveAttribute('data-view', 'score');
    expect(reader).toHaveAttribute('data-keys', 'true');
    expect(screen.queryByTestId('mock-piano-roll')).not.toBeInTheDocument();
    expect(screen.getByTestId('mock-playback-keyboard')).toBeInTheDocument();
  });

  it('renders waterfallFallback above scoreFallback in split view when midi/notes are absent', () => {
    render(
      <ScoreReaderShell
        headerLeading={<button type="button">精选演奏</button>}
        bars={[]}
        getTime={() => 0}
        onSeek={() => {}}
        playing={false}
        bookTitle="Nocturne"
        scoreFallback={<p data-testid="score-fallback">准备随奏谱</p>}
        waterfallFallback={<div data-testid="waterfall-fallback">准备瀑布</div>}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '分屏' }));
    expect(screen.getByTestId('waterfall-fallback')).toBeInTheDocument();
    expect(screen.getByTestId('score-fallback')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-playback-keyboard')).not.toBeInTheDocument();
  });
});

describe('useReaderFullscreen', () => {
  let originalFullscreenEnabled: PropertyDescriptor | undefined;
  let originalFullscreenElement: PropertyDescriptor | undefined;
  let originalRequestFullscreen: typeof document.documentElement.requestFullscreen;
  let originalExitFullscreen: typeof document.exitFullscreen;

  beforeEach(() => {
    originalFullscreenEnabled = Object.getOwnPropertyDescriptor(document, 'fullscreenEnabled');
    originalFullscreenElement = Object.getOwnPropertyDescriptor(document, 'fullscreenElement');
    originalRequestFullscreen = document.documentElement.requestFullscreen;
    originalExitFullscreen = document.exitFullscreen;
  });

  afterEach(() => {
    if (originalFullscreenEnabled) {
      Object.defineProperty(document, 'fullscreenEnabled', originalFullscreenEnabled);
    } else {
      delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled;
    }
    if (originalFullscreenElement) {
      Object.defineProperty(document, 'fullscreenElement', originalFullscreenElement);
    } else {
      delete (document as { fullscreenElement?: Element | null }).fullscreenElement;
    }
    document.documentElement.requestFullscreen = originalRequestFullscreen;
    document.exitFullscreen = originalExitFullscreen;
  });

  function SplitTriggerHarness({ hideTrigger = false }: { hideTrigger?: boolean }) {
    const { expanded, trigger, exitTrigger, toggle } = useReaderFullscreen();
    return (
      <div data-testid="reader" data-expanded={String(expanded)}>
        {!hideTrigger && (
          <button type="button" ref={trigger} onClick={toggle}>
            Enter fullscreen
          </button>
        )}
        {expanded && (
          <button type="button" ref={exitTrigger} onClick={toggle}>
            Exit fullscreen
          </button>
        )}
      </div>
    );
  }

  function SingleTriggerHarness() {
    const { expanded, trigger, toggle } = useReaderFullscreen();
    return (
      <div data-testid="reader" data-expanded={String(expanded)}>
        <button type="button" ref={trigger} onClick={toggle}>
          {expanded ? 'Exit fullscreen' : 'Enter fullscreen'}
        </button>
        <button type="button">Inner control</button>
      </div>
    );
  }

  it('does not steal focus on initial mount', () => {
    render(
      <>
        <button type="button">Outside control</button>
        <SplitTriggerHarness />
      </>,
    );
    expect(document.activeElement).toBe(document.body);
  });

  it('focuses exitTrigger on enter and restores trigger focus on toggle, Escape, and fullscreenchange', () => {
    let fsEl: Element | null = null;
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => fsEl,
    });
    document.documentElement.requestFullscreen = vi.fn(async () => {
      fsEl = document.documentElement;
    });
    document.exitFullscreen = vi.fn(async () => {
      fsEl = null;
    });

    render(<SplitTriggerHarness />);
    const reader = screen.getByTestId('reader');
    const enterBtn = screen.getByRole('button', { name: 'Enter fullscreen' });

    // 1. Enter via toggle -> focus moves to exitTrigger
    enterBtn.focus();
    fireEvent.click(enterBtn);
    expect(reader).toHaveAttribute('data-expanded', 'true');
    const exitBtn = screen.getByRole('button', { name: 'Exit fullscreen' });
    expect(document.activeElement).toBe(exitBtn);

    // 2. Exit via toggle -> focus returns to trigger
    fireEvent.click(exitBtn);
    expect(reader).toHaveAttribute('data-expanded', 'false');
    expect(document.activeElement).toBe(enterBtn);

    // 3. Re-enter and exit via Escape -> focus returns to trigger
    fireEvent.click(enterBtn);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Exit fullscreen' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(reader).toHaveAttribute('data-expanded', 'false');
    expect(document.activeElement).toBe(enterBtn);

    // 4. Re-enter and exit via native fullscreenchange -> focus returns to trigger
    fireEvent.click(enterBtn);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Exit fullscreen' }));
    act(() => {
      fsEl = null;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(reader).toHaveAttribute('data-expanded', 'false');
    expect(document.activeElement).toBe(enterBtn);
  });

  it('keeps single-trigger readers focused on enter and restores trigger focus on exit', () => {
    render(<SingleTriggerHarness />);
    const reader = screen.getByTestId('reader');
    const triggerBtn = screen.getByRole('button', { name: 'Enter fullscreen' });

    triggerBtn.focus();
    fireEvent.click(triggerBtn);
    expect(reader).toHaveAttribute('data-expanded', 'true');
    expect(document.activeElement).toBe(triggerBtn);

    const innerBtn = screen.getByRole('button', { name: 'Inner control' });
    innerBtn.focus();
    expect(document.activeElement).toBe(innerBtn);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(reader).toHaveAttribute('data-expanded', 'false');
    expect(document.activeElement).toBe(triggerBtn);
  });

  it('handles unmounted trigger safely when exiting fullscreen', () => {
    const { rerender } = render(<SplitTriggerHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Enter fullscreen' }));
    expect(screen.getByTestId('reader')).toHaveAttribute('data-expanded', 'true');

    rerender(<SplitTriggerHarness hideTrigger />);
    expect(() => fireEvent.keyDown(window, { key: 'Escape' })).not.toThrow();
    expect(screen.getByTestId('reader')).toHaveAttribute('data-expanded', 'false');
  });
});
