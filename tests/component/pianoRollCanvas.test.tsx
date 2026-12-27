import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SimpleNote } from '@/engine/arpeggio';
import * as sceneMod from '@/components/pianoRollScene';
import { PianoRollCanvas } from '@/components/PianoRollCanvas';
import { pianoPlayer } from '@/engine/instances';
import { useStudioStore } from '@/store/useStudioStore';

function makeFixture() {
  const midi = new Midi();
  midi.header.setTempo(120);
  const tr = midi.addTrack();
  tr.addNote({ midi: 60, ticks: 0, durationTicks: 1920, velocity: 0.85 });
  const notes: SimpleNote[] = [
    { p: 48, s: 0, d: 1.0, v: 80, scoreTime: 0 },
    { p: 60, s: 1.0, d: 1.0, v: 95, scoreTime: 1.0 },
    { p: 72, s: 2.0, d: 2.0, v: 100, scoreTime: 2.0 },
  ];
  return { midi, notes };
}

function createMockCanvasContext() {
  const grad = { addColorStop: vi.fn() };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'start' as CanvasTextAlign,
    setTransform: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    arcTo: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 6 })),
    drawImage: vi.fn(),
    createPattern: vi.fn(() => null),
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
  } as unknown as CanvasRenderingContext2D;
}

describe('PianoRollCanvas', () => {
  let resizeCbs: ResizeObserverCallback[] = [];
  let disconnectSpy: ReturnType<typeof vi.fn<() => void>>;
  let originalRO: typeof ResizeObserver;
  let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;
  let mockCtx: CanvasRenderingContext2D;

  beforeEach(() => {
    resizeCbs = [];
    disconnectSpy = vi.fn();
    originalRO = globalThis.ResizeObserver;
    originalGetContext = HTMLCanvasElement.prototype.getContext;
    mockCtx = createMockCanvasContext();

    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        resizeCbs.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        disconnectSpy();
      }
    }
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => mockCtx) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    cleanup();
    globalThis.ResizeObserver = originalRO;
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    vi.restoreAllMocks();
  });

  it('preserves ResizeObserver, scene, and active FX across play/pause transitions', () => {
    const { midi, notes } = makeFixture();
    const prepareSpy = vi.spyOn(sceneMod, 'prepareRoll');
    const resetFxSpy = vi.spyOn(sceneMod, 'resetRollFx');

    const { rerender } = render(
      <PianoRollCanvas midi={midi} notes={notes} clock={() => 0.5} playing={true} showCues={false} />,
    );

    expect(prepareSpy).toHaveBeenCalledTimes(1);
    expect(resetFxSpy).toHaveBeenCalledTimes(1);
    expect(disconnectSpy).not.toHaveBeenCalled();

    // Pause playback
    rerender(
      <PianoRollCanvas midi={midi} notes={notes} clock={() => 0.5} playing={false} showCues={false} />,
    );
    // Resume playback
    rerender(
      <PianoRollCanvas midi={midi} notes={notes} clock={() => 0.5} playing={true} showCues={false} />,
    );

    expect(disconnectSpy).not.toHaveBeenCalled();
    expect(prepareSpy).toHaveBeenCalledTimes(1);
    expect(resetFxSpy).toHaveBeenCalledTimes(1);
  });

  it('defaults narrow canvases to Fit mode, wide canvases to 88-key mode, and toggles cleanly in the footer', () => {
    const { midi, notes } = makeFixture();
    const { container } = render(
      <PianoRollCanvas midi={midi} notes={notes} clock={() => 0} playing={false} showCues={false} />,
    );
    const canvas = container.querySelector('#pianoCanvas') as HTMLCanvasElement;
    const fitBtn = screen.getByRole('button', { name: '自适应' });
    const fullBtn = screen.getByRole('button', { name: '88 键' });

    // Simulate narrow mobile canvas (358x260)
    act(() => {
      for (const cb of resizeCbs) {
        cb([{ contentRect: { width: 358, height: 260 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });
    expect(canvas).toHaveAttribute('data-range', 'fit');
    expect(fitBtn).toHaveAttribute('aria-pressed', 'true');
    expect(fullBtn).toHaveAttribute('aria-pressed', 'false');

    // Switch to wide desktop canvas (840x380) without user override -> defaults to 88-key
    act(() => {
      for (const cb of resizeCbs) {
        cb([{ contentRect: { width: 840, height: 380 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });
    expect(canvas).toHaveAttribute('data-range', 'full');
    expect(fullBtn).toHaveAttribute('aria-pressed', 'true');

    // Explicit click overrides to Fit without disconnecting ResizeObserver
    fireEvent.click(fitBtn);
    expect(canvas).toHaveAttribute('data-range', 'fit');
    expect(fitBtn).toHaveAttribute('aria-pressed', 'true');
    expect(disconnectSpy).not.toHaveBeenCalled();
  });

  it('seeks via pointer click/drag and ArrowLeft/ArrowRight keys and exposes updated backlit-glass aria-label', () => {
    const { midi, notes } = makeFixture();
    const onSeek = vi.fn();
    let currentTime = 1.0;

    const { container } = render(
      <PianoRollCanvas
        midi={midi}
        notes={notes}
        clock={() => currentTime}
        playing={false}
        onSeek={onSeek}
        showCues={false}
      />,
    );

    const canvas = container.querySelector('#pianoCanvas') as HTMLCanvasElement;
    expect(canvas.getAttribute('aria-label')).toContain('光泽越亮');
    expect(canvas.getAttribute('aria-label')).not.toContain('音符越宽');
    expect(canvas).toHaveAttribute('tabindex', '0');

    canvas.getBoundingClientRect = () =>
      ({
        top: 0,
        left: 0,
        right: 358,
        bottom: 260,
        width: 358,
        height: 260,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;

    act(() => {
      for (const cb of resizeCbs) {
        cb([{ contentRect: { width: 358, height: 260 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });

    // Pointer click/drag inside falling note stage seeks forward
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 1, clientY: 100, pointerType: 'mouse' });
    fireEvent.pointerMove(canvas, { button: 0, pointerId: 1, clientY: 80, pointerType: 'mouse' });
    fireEvent.pointerUp(canvas, { button: 0, pointerId: 1, clientY: 80, pointerType: 'mouse' });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek.mock.calls[0][0]).toBeGreaterThan(1.0);

    // Keyboard ArrowRight seeks forward by 1 beat (0.5s at 120 BPM)
    onSeek.mockClear();
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek.mock.calls[0][0]).toBeCloseTo(1.5, 1);

    // Keyboard ArrowLeft seeks backward by 1 beat
    onSeek.mockClear();
    fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek.mock.calls[0][0]).toBeCloseTo(0.5, 1);

    // Keyboard Home seeks to 0
    onSeek.mockClear();
    fireEvent.keyDown(canvas, { key: 'Home' });
    expect(onSeek).toHaveBeenCalledWith(0);
  });
});

function createMidi(pitches: number[] = [60, 64, 67]): { midi: Midi; notes: SimpleNote[] } {
  const midi = new Midi();
  midi.header.setTempo(120);
  const track = midi.addTrack();
  const notes: SimpleNote[] = pitches.map((p, idx) => {
    const s = idx * 0.5;
    track.addNote({ midi: p, time: s, duration: 0.4, velocity: 0.7 });
    return { p, s, d: 0.4, v: 0.7 };
  });
  return { midi, notes };
}

function setupStudio(midi: Midi, scoreNotes: SimpleNote[], restoredNotes: SimpleNote[] = scoreNotes) {
  useStudioStore.setState({
    scoreMidi: midi,
    scoreNotes,
    activeTrack: 'score',
    activeTakeId: 'take-1',
    isPlaying: false,
    takes: [
      {
        id: 'take-1',
        label: 'Take 1',
        model: 'rubato',
        scoreNotes,
        restoredNotes,
        restoredDuration: 4,
        aiNotes: restoredNotes,
        duration: 4,
        arpeggios: [],
      } as never,
    ],
  });
}

describe('PianoRollCanvas playback decoupling and filtered store repaints', () => {
  let mockTime = 0;
  let rafId = 0;
  let rafCallbacks = new Map<number, FrameRequestCallback>();
  let ioCallback: IntersectionObserverCallback | null = null;
  let ioDisconnectSpy: ReturnType<typeof vi.fn<() => void>>;
  let roDisconnectSpy: ReturnType<typeof vi.fn<() => void>>;

  let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;
  let originalClientWidth: PropertyDescriptor | undefined;
  let originalClientHeight: PropertyDescriptor | undefined;
  let originalResizeObserver: typeof ResizeObserver;
  let originalIntersectionObserver: typeof IntersectionObserver;
  let originalHidden: PropertyDescriptor | undefined;

  let prepareRollSpy: ReturnType<typeof vi.spyOn>;
  let drawRollSpy: ReturnType<typeof vi.spyOn>;
  let resetRollFxSpy: ReturnType<typeof vi.spyOn>;
  let rafSpy: ReturnType<typeof vi.spyOn>;
  let cancelRafSpy: ReturnType<typeof vi.spyOn>;
  let getTimeSpy: ReturnType<typeof vi.spyOn>;
  let subscribeClockSpy: ReturnType<typeof vi.spyOn>;

  const flushRaf = (timestamp = 16) => {
    const entries = [...rafCallbacks.entries()];
    rafCallbacks.clear();
    for (const [, cb] of entries) cb(timestamp);
  };

  beforeEach(() => {
    mockTime = 0;
    rafId = 0;
    rafCallbacks = new Map();
    ioCallback = null;
    ioDisconnectSpy = vi.fn();
    roDisconnectSpy = vi.fn();

    prepareRollSpy = vi.spyOn(sceneMod, 'prepareRoll').mockImplementation((midi, notes) => ({
      midi,
      bars: notes as unknown as sceneMod.RollScene['bars'],
      beat: (s: number) => s * 2,
      timeAtBeat: (b: number) => b / 2,
      duration: 4,
      left: 0,
      right: 52,
      whiteCount: 52,
      keys: [],
      fit: { left: 11, right: 41, whiteCount: 30, keys: [] },
      beatsPerBar: 4,
    }));
    drawRollSpy = vi.spyOn(sceneMod, 'drawRoll').mockReturnValue(false);
    resetRollFxSpy = vi.spyOn(sceneMod, 'resetRollFx').mockImplementation(() => {});

    originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      setTransform: vi.fn(),
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    originalClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 1060 });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 420 });

    originalHidden = Object.getOwnPropertyDescriptor(document, 'hidden');
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });

    originalResizeObserver = globalThis.ResizeObserver;
    class TrackingResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {
        roDisconnectSpy();
      }
    }
    globalThis.ResizeObserver = TrackingResizeObserver as unknown as typeof ResizeObserver;

    originalIntersectionObserver = globalThis.IntersectionObserver;
    class TrackingIntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [0];
      constructor(cb: IntersectionObserverCallback) {
        ioCallback = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {
        ioDisconnectSpy();
      }
      takeRecords() {
        return [];
      }
    }
    globalThis.IntersectionObserver = TrackingIntersectionObserver as unknown as typeof IntersectionObserver;

    rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      const id = ++rafId;
      rafCallbacks.set(id, cb);
      return id;
    });
    cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      rafCallbacks.delete(id);
    });
    getTimeSpy = vi.spyOn(pianoPlayer, 'getCurrentTime').mockImplementation(() => mockTime);
    subscribeClockSpy = vi.spyOn(pianoPlayer, 'subscribeClock').mockImplementation(() => () => {});
  });

  afterEach(() => {
    cleanup();
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    if (originalClientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', originalClientWidth);
    else delete (HTMLElement.prototype as { clientWidth?: unknown }).clientWidth;
    if (originalClientHeight) Object.defineProperty(HTMLElement.prototype, 'clientHeight', originalClientHeight);
    else delete (HTMLElement.prototype as { clientHeight?: unknown }).clientHeight;
    if (originalHidden) Object.defineProperty(document, 'hidden', originalHidden);
    else delete (document as { hidden?: unknown }).hidden;
    globalThis.ResizeObserver = originalResizeObserver;
    globalThis.IntersectionObserver = originalIntersectionObserver;
    prepareRollSpy.mockRestore();
    drawRollSpy.mockRestore();
    resetRollFxSpy.mockRestore();
    rafSpy.mockRestore();
    cancelRafSpy.mockRestore();
    getTimeSpy.mockRestore();
    subscribeClockSpy.mockRestore();
    useStudioStore.setState({
      scoreMidi: null,
      scoreNotes: [],
      activeTrack: 'score',
      activeTakeId: '',
      takes: [],
      isPlaying: false,
    });
  });

  it('keeps prepareRoll, resetRollFx, and observers intact across Studio play/pause toggles while waking rAF', () => {
    const { midi, notes } = createMidi();
    setupStudio(midi, notes);

    render(<PianoRollCanvas />);

    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(resetRollFxSpy).toHaveBeenCalledTimes(1);
    expect(drawRollSpy).toHaveBeenCalledTimes(1);
    expect(rafSpy).toHaveBeenCalledTimes(0);

    // Toggle play -> should schedule rAF without rebuilding scene or tearing down observers
    act(() => {
      useStudioStore.setState({ isPlaying: true });
    });

    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(resetRollFxSpy).toHaveBeenCalledTimes(1);
    expect(roDisconnectSpy).toHaveBeenCalledTimes(0);
    expect(ioDisconnectSpy).toHaveBeenCalledTimes(0);
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Run one animation frame with active embers (fxActive = true)
    drawRollSpy.mockReturnValue(true);
    mockTime = 0.25;
    act(() => {
      flushRaf(16);
    });
    expect(drawRollSpy).toHaveBeenCalledTimes(2);
    expect(rafSpy).toHaveBeenCalledTimes(2);

    // Pause while embers are active -> must NOT reset FX or rebuild scene, and lets embers decay
    act(() => {
      useStudioStore.setState({ isPlaying: false });
    });
    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(resetRollFxSpy).toHaveBeenCalledTimes(1);
    expect(roDisconnectSpy).toHaveBeenCalledTimes(0);
    expect(ioDisconnectSpy).toHaveBeenCalledTimes(0);

    // Ember decay frame finishes (drawRoll returns false) -> rAF loop stops cleanly
    drawRollSpy.mockReturnValue(false);
    act(() => {
      flushRaf(32);
    });
    expect(drawRollSpy).toHaveBeenCalledTimes(3);
    expect(rafCallbacks.size).toBe(0);

    // Resume play again -> wakes rAF immediately without prepareRoll or resetRollFx
    const rafBeforeResume = rafSpy.mock.calls.length;
    act(() => {
      useStudioStore.setState({ isPlaying: true });
    });
    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(resetRollFxSpy).toHaveBeenCalledTimes(1);
    expect(rafSpy.mock.calls.length).toBe(rafBeforeResume + 1);
  });

  it('keeps prepareRoll and resetRollFx intact across external playing prop toggles while preserving seek redraws', () => {
    const { midi, notes } = createMidi();
    let externalTime = 0;
    const listeners = new Set<() => void>();
    const externalSubscribe = (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    };

    const { rerender } = render(
      <PianoRollCanvas
        midi={midi}
        notes={notes}
        clock={() => externalTime}
        playing={false}
        subscribe={externalSubscribe}
        showCues={false}
      />,
    );

    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(resetRollFxSpy).toHaveBeenCalledTimes(1);
    expect(drawRollSpy).toHaveBeenCalledTimes(1);
    expect(rafSpy).toHaveBeenCalledTimes(0);

    // Toggle playing prop to true
    rerender(
      <PianoRollCanvas
        midi={midi}
        notes={notes}
        clock={() => externalTime}
        playing={true}
        subscribe={externalSubscribe}
        showCues={false}
      />,
    );

    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(resetRollFxSpy).toHaveBeenCalledTimes(1);
    expect(roDisconnectSpy).toHaveBeenCalledTimes(0);
    expect(ioDisconnectSpy).toHaveBeenCalledTimes(0);
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Toggle playing prop back to false
    rerender(
      <PianoRollCanvas
        midi={midi}
        notes={notes}
        clock={() => externalTime}
        playing={false}
        subscribe={externalSubscribe}
        showCues={false}
      />,
    );

    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(resetRollFxSpy).toHaveBeenCalledTimes(1);
    expect(roDisconnectSpy).toHaveBeenCalledTimes(0);

    // External seek via subscribe still repaints immediately
    externalTime = 1.5;
    act(() => {
      for (const listener of listeners) listener();
    });
    expect(drawRollSpy).toHaveBeenCalledTimes(2);
    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
  });

  it('ignores unrelated Studio store updates and still repaints on score, track, or take changes', () => {
    const { midi: midi1, notes: scoreNotes1 } = createMidi([60, 64, 67]);
    const { midi: midi2, notes: scoreNotes2 } = createMidi([62, 65, 69]);
    const aiNotes1: SimpleNote[] = [{ p: 60, s: 0.05, d: 0.35, v: 0.8 }];
    const aiNotes2: SimpleNote[] = [{ p: 67, s: 0.1, d: 0.4, v: 0.9 }];

    setupStudio(midi1, scoreNotes1, aiNotes1);
    render(<PianoRollCanvas />);

    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(drawRollSpy).toHaveBeenCalledTimes(1);

    prepareRollSpy.mockClear();
    drawRollSpy.mockClear();
    resetRollFxSpy.mockClear();

    // Unrelated slider / status mutations should trigger zero drawRoll or prepareRoll calls
    act(() => {
      useStudioStore.setState({ reverbWet: 0.42 });
      useStudioStore.setState({ resonanceAmount: 0.75 });
      useStudioStore.setState({ rubatoCfgScale: 2.1 });
      useStudioStore.setState({ arpMs: 45 });
      useStudioStore.setState({ busy: true });
    });

    expect(drawRollSpy).toHaveBeenCalledTimes(0);
    expect(prepareRollSpy).toHaveBeenCalledTimes(0);
    expect(resetRollFxSpy).toHaveBeenCalledTimes(0);

    // Updating takes without changing the resolved notes (activeTrack is still 'score') skips drawRoll via paint(false)
    act(() => {
      useStudioStore.setState((s) => ({
        takes: [
          ...s.takes,
          {
            id: 'take-background',
            label: 'Background Take',
            model: 'rubato',
            scoreNotes: scoreNotes1,
            restoredNotes: aiNotes2,
            restoredDuration: 4,
            aiNotes: aiNotes2,
            duration: 4,
            arpeggios: [],
          } as never,
        ],
      }));
    });
    expect(drawRollSpy).toHaveBeenCalledTimes(0);
    expect(prepareRollSpy).toHaveBeenCalledTimes(0);

    // Switching activeTrack from 'score' to 'final_restored' changes resolved notes -> must rebuild and repaint
    act(() => {
      useStudioStore.setState({ activeTrack: 'final_restored' });
    });
    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(drawRollSpy).toHaveBeenCalledTimes(1);

    // Updating takes / activeTakeId changes resolved notes -> must rebuild and repaint
    act(() => {
      useStudioStore.setState((s) => ({
        takes: [
          ...s.takes,
          {
            id: 'take-2',
            label: 'Take 2',
            model: 'rubato',
            scoreNotes: scoreNotes1,
            restoredNotes: aiNotes2,
            restoredDuration: 4,
            aiNotes: aiNotes2,
            duration: 4,
            arpeggios: [],
          } as never,
        ],
        activeTakeId: 'take-2',
      }));
    });
    expect(prepareRollSpy).toHaveBeenCalledTimes(2);
    expect(drawRollSpy).toHaveBeenCalledTimes(2);

    // Loading a new scoreMidi / scoreNotes -> must rebuild and repaint
    act(() => {
      useStudioStore.setState({
        activeTrack: 'score',
        scoreMidi: midi2,
        scoreNotes: scoreNotes2,
      });
    });
    expect(prepareRollSpy).toHaveBeenCalledTimes(3);
    expect(drawRollSpy).toHaveBeenCalledTimes(3);
  });

  it('defers rAF and store rebuilds while hidden or off-screen and resumes on visibility', () => {
    const { midi: midi1, notes: notes1 } = createMidi([60, 64]);
    const { midi: midi2, notes: notes2 } = createMidi([65, 69]);
    setupStudio(midi1, notes1);

    render(<PianoRollCanvas />);
    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(drawRollSpy).toHaveBeenCalledTimes(1);

    prepareRollSpy.mockClear();
    drawRollSpy.mockClear();
    rafSpy.mockClear();

    // Mark canvas off-screen via IntersectionObserver
    act(() => {
      ioCallback?.([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
    });

    // Play and update score while off-screen -> must NOT schedule rAF or repaint yet
    act(() => {
      useStudioStore.setState({ isPlaying: true, scoreMidi: midi2, scoreNotes: notes2 });
    });
    expect(rafSpy).toHaveBeenCalledTimes(0);
    expect(prepareRollSpy).toHaveBeenCalledTimes(0);
    expect(drawRollSpy).toHaveBeenCalledTimes(0);

    // Scroll back into view -> rebuilds scene, repaints, and schedules rAF
    act(() => {
      ioCallback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(prepareRollSpy).toHaveBeenCalledTimes(1);
    expect(drawRollSpy).toHaveBeenCalledTimes(1);
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Hide document tab -> cancels pending rAF
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(cancelRafSpy).toHaveBeenCalled();

    // Show document tab again -> repaints and schedules rAF
    rafSpy.mockClear();
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(rafSpy).toHaveBeenCalledTimes(1);
  });
});
