import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';
import type { SimpleNote } from '@/engine/arpeggio';

const sceneMocks = vi.hoisted(() => ({
  prepareRoll: vi.fn(),
  drawRoll: vi.fn(),
  resetRollFx: vi.fn(),
}));

vi.mock('@/components/pianoRollScene', () => ({
  prepareRoll: sceneMocks.prepareRoll,
  drawRoll: sceneMocks.drawRoll,
  resetRollFx: sceneMocks.resetRollFx,
}));

import { PianoRollCanvas } from '@/components/PianoRollCanvas';
import { pianoPlayer } from '@/engine/instances';
import { useStudioStore } from '@/store/useStudioStore';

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

    sceneMocks.prepareRoll.mockReset().mockImplementation((midi, notes) => ({
      midi,
      bars: notes,
      beat: (s: number) => s * 2,
      left: 0,
      right: 52,
      whiteCount: 52,
      keys: [],
      beatsPerBar: 4,
    }));
    sceneMocks.drawRoll.mockReset().mockReturnValue(false);
    sceneMocks.resetRollFx.mockReset();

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
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    if (originalClientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', originalClientWidth);
    else delete (HTMLElement.prototype as { clientWidth?: unknown }).clientWidth;
    if (originalClientHeight) Object.defineProperty(HTMLElement.prototype, 'clientHeight', originalClientHeight);
    else delete (HTMLElement.prototype as { clientHeight?: unknown }).clientHeight;
    if (originalHidden) Object.defineProperty(document, 'hidden', originalHidden);
    else delete (document as { hidden?: unknown }).hidden;
    globalThis.ResizeObserver = originalResizeObserver;
    globalThis.IntersectionObserver = originalIntersectionObserver;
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

    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.resetRollFx).toHaveBeenCalledTimes(1);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(1);
    expect(rafSpy).toHaveBeenCalledTimes(0);

    // Toggle play -> should schedule rAF without rebuilding scene or tearing down observers
    act(() => {
      useStudioStore.setState({ isPlaying: true });
    });

    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.resetRollFx).toHaveBeenCalledTimes(1);
    expect(roDisconnectSpy).toHaveBeenCalledTimes(0);
    expect(ioDisconnectSpy).toHaveBeenCalledTimes(0);
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Run one animation frame with active embers (fxActive = true)
    sceneMocks.drawRoll.mockReturnValue(true);
    mockTime = 0.25;
    act(() => {
      flushRaf(16);
    });
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(2);
    expect(rafSpy).toHaveBeenCalledTimes(2);

    // Pause while embers are active -> must NOT reset FX or rebuild scene, and lets embers decay
    act(() => {
      useStudioStore.setState({ isPlaying: false });
    });
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.resetRollFx).toHaveBeenCalledTimes(1);
    expect(roDisconnectSpy).toHaveBeenCalledTimes(0);
    expect(ioDisconnectSpy).toHaveBeenCalledTimes(0);

    // Ember decay frame finishes (drawRoll returns false) -> rAF loop stops cleanly
    sceneMocks.drawRoll.mockReturnValue(false);
    act(() => {
      flushRaf(32);
    });
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(3);
    expect(rafCallbacks.size).toBe(0);

    // Resume play again -> wakes rAF immediately without prepareRoll or resetRollFx
    const rafBeforeResume = rafSpy.mock.calls.length;
    act(() => {
      useStudioStore.setState({ isPlaying: true });
    });
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.resetRollFx).toHaveBeenCalledTimes(1);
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

    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.resetRollFx).toHaveBeenCalledTimes(1);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(1);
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

    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.resetRollFx).toHaveBeenCalledTimes(1);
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

    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.resetRollFx).toHaveBeenCalledTimes(1);
    expect(roDisconnectSpy).toHaveBeenCalledTimes(0);

    // External seek via subscribe still repaints immediately
    externalTime = 1.5;
    act(() => {
      for (const listener of listeners) listener();
    });
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(2);
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
  });

  it('ignores unrelated Studio store updates and still repaints on score, track, or take changes', () => {
    const { midi: midi1, notes: scoreNotes1 } = createMidi([60, 64, 67]);
    const { midi: midi2, notes: scoreNotes2 } = createMidi([62, 65, 69]);
    const aiNotes1: SimpleNote[] = [{ p: 60, s: 0.05, d: 0.35, v: 0.8 }];
    const aiNotes2: SimpleNote[] = [{ p: 67, s: 0.1, d: 0.4, v: 0.9 }];

    setupStudio(midi1, scoreNotes1, aiNotes1);
    render(<PianoRollCanvas />);

    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(1);

    sceneMocks.prepareRoll.mockClear();
    sceneMocks.drawRoll.mockClear();
    sceneMocks.resetRollFx.mockClear();

    // Unrelated slider / status mutations should trigger zero drawRoll or prepareRoll calls
    act(() => {
      useStudioStore.setState({ reverbWet: 0.42 });
      useStudioStore.setState({ resonanceAmount: 0.75 });
      useStudioStore.setState({ rubatoCfgScale: 2.1 });
      useStudioStore.setState({ arpMs: 45 });
      useStudioStore.setState({ busy: true });
    });

    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(0);
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(0);
    expect(sceneMocks.resetRollFx).toHaveBeenCalledTimes(0);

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
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(0);
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(0);

    // Switching activeTrack from 'score' to 'final_restored' changes resolved notes -> must rebuild and repaint
    act(() => {
      useStudioStore.setState({ activeTrack: 'final_restored' });
    });
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(1);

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
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(2);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(2);

    // Loading a new scoreMidi / scoreNotes -> must rebuild and repaint
    act(() => {
      useStudioStore.setState({
        activeTrack: 'score',
        scoreMidi: midi2,
        scoreNotes: scoreNotes2,
      });
    });
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(3);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(3);
  });

  it('defers rAF and store rebuilds while hidden or off-screen and resumes on visibility', () => {
    const { midi: midi1, notes: notes1 } = createMidi([60, 64]);
    const { midi: midi2, notes: notes2 } = createMidi([65, 69]);
    setupStudio(midi1, notes1);

    render(<PianoRollCanvas />);
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(1);

    sceneMocks.prepareRoll.mockClear();
    sceneMocks.drawRoll.mockClear();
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
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(0);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(0);

    // Scroll back into view -> rebuilds scene, repaints, and schedules rAF
    act(() => {
      ioCallback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(sceneMocks.prepareRoll).toHaveBeenCalledTimes(1);
    expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(1);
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

  describe('Web MIDI Wait Mode & live key highlighting', () => {
    let originalRequestMidiAccess: unknown;

    beforeEach(() => {
      originalRequestMidiAccess = (navigator as { requestMIDIAccess?: unknown }).requestMIDIAccess;
      sceneMocks.prepareRoll.mockImplementation((midi: Midi, notes: SimpleNote[]) => ({
        midi,
        bars: notes.map((n) => ({
          n,
          start: n.s * 2,
          end: (n.s + n.d) * 2,
          hold: n.d,
          latest: n.s + n.d,
          hand: n.p < 60 ? 'left' : 'right',
        })),
        beat: (s: number) => s * 2,
        left: 0,
        right: 52,
        whiteCount: 52,
        keys: [],
        beatsPerBar: 4,
      }));
    });

    afterEach(() => {
      if (originalRequestMidiAccess === undefined) {
        delete (navigator as { requestMIDIAccess?: unknown }).requestMIDIAccess;
      } else {
        Object.defineProperty(navigator, 'requestMIDIAccess', {
          configurable: true,
          value: originalRequestMidiAccess,
        });
      }
    });

    function createMockMidiAccess(deviceName = 'Yamaha P-125') {
      const port = {
        name: deviceName,
        state: 'connected',
        onmidimessage: null as ((ev: { data: Uint8Array }) => void) | null,
      };
      const inputs = new Map([['port-1', port]]);
      const access = {
        inputs,
        onstatechange: null as (() => void) | null,
      };
      return { port, access };
    }

    it('connects LiveMidiInput on toggle, lights keys while paused, gates playback on chords, handles wrong keys, and cleans up on disable/unmount', async () => {
      const { port, access } = createMockMidiAccess('Yamaha P-125');
      const requestMidiSpy = vi.fn(async () => access);
      Object.defineProperty(navigator, 'requestMIDIAccess', {
        configurable: true,
        value: requestMidiSpy,
      });

      const { midi } = createMidi([48, 67]);
      const notes: SimpleNote[] = [
        { p: 48, s: 1.0, d: 0.4, v: 90 }, // LH C3
        { p: 67, s: 1.015, d: 0.4, v: 95 }, // RH G4 (within 35 ms -> chord)
        { p: 72, s: 2.0, d: 0.4, v: 95 }, // RH C5
      ];

      let externalTime = 0;
      const listeners = new Set<() => void>();
      const externalSubscribe = (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      };
      const onPause = vi.fn();
      const onResume = vi.fn();

      const { rerender, unmount } = render(
        <PianoRollCanvas
          midi={midi}
          notes={notes}
          clock={() => externalTime}
          playing={false}
          subscribe={externalSubscribe}
          onPause={onPause}
          onResume={onResume}
          showCues={false}
        />,
      );

      // Initial mount must NOT prompt for MIDI access
      expect(requestMidiSpy).not.toHaveBeenCalled();

      // Enable Wait Mode
      const waitToggle = screen.getByRole('button', { name: '等待模式' });
      await act(async () => {
        fireEvent.click(waitToggle);
        await Promise.resolve();
      });

      expect(requestMidiSpy).toHaveBeenCalledTimes(1);
      expect(waitToggle).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('MIDI · Yamaha P-125')).toBeInTheDocument();

      // Live key press while playback is paused lights up key on canvas within 1 frame
      sceneMocks.drawRoll.mockClear();
      act(() => {
        port.onmidimessage?.({ data: new Uint8Array([0x90, 60, 100]) });
      });
      expect(sceneMocks.drawRoll).toHaveBeenCalledTimes(1);
      const pausedLiveArg = sceneMocks.drawRoll.mock.calls[0][6];
      expect(pausedLiveArg.userPressed.get(60)).toBe(100);
      act(() => {
        port.onmidimessage?.({ data: new Uint8Array([0x80, 60, 0]) });
      });

      // Start playback and advance to chord at t=1.0 -> pauses and shows Waiting pill
      externalTime = 1.0;
      rerender(
        <PianoRollCanvas
          midi={midi}
          notes={notes}
          clock={() => externalTime}
          playing={true}
          subscribe={externalSubscribe}
          onPause={onPause}
          onResume={onResume}
          showCues={false}
        />,
      );
      act(() => {
        flushRaf(16);
      });

      expect(onPause).toHaveBeenCalledWith(1.0);
      expect(screen.getByTestId('waterfall-wait-pill')).toHaveTextContent('等待 C3 · G4');

      // Wrong note (61) does NOT resume playback
      act(() => {
        port.onmidimessage?.({ data: new Uint8Array([0x90, 61, 80]) });
      });
      expect(onResume).not.toHaveBeenCalled();
      const wrongOverlay = sceneMocks.drawRoll.mock.calls.at(-1)?.[6];
      expect(wrongOverlay.wrongPressed?.has(61)).toBe(true);

      // Play first chord pitch (48) -> still waiting for G4
      act(() => {
        port.onmidimessage?.({ data: new Uint8Array([0x90, 48, 90]) });
      });
      expect(onResume).not.toHaveBeenCalled();
      expect(screen.getByTestId('waterfall-wait-pill')).toHaveTextContent('等待 G4');

      // Play second chord pitch (67) -> resumes automatically!
      act(() => {
        port.onmidimessage?.({ data: new Uint8Array([0x90, 67, 95]) });
      });
      expect(onResume).toHaveBeenCalledWith(1.0);
      expect(screen.queryByTestId('waterfall-wait-pill')).not.toBeInTheDocument();

      // Switch hand filter to Right hand -> pauses only on RH notes
      const rightBtn = screen.getByRole('button', { name: '右手' });
      fireEvent.click(rightBtn);
      expect(rightBtn).toHaveAttribute('aria-pressed', 'true');

      // Seeking via subscribe resets pending target to next onset at or after new timestamp
      externalTime = 1.8;
      act(() => {
        for (const listener of listeners) listener();
      });
      externalTime = 2.0;
      act(() => {
        flushRaf(32);
      });
      expect(screen.getByTestId('waterfall-wait-pill')).toHaveTextContent('等待 C5');

      // Unmount releases LiveMidiInput listeners cleanly
      unmount();
      expect(port.onmidimessage).toBeNull();
      expect(access.onstatechange).toBeNull();
    });

    it('shows a clear inline notice without throwing when Web MIDI is unsupported', () => {
      delete (navigator as { requestMIDIAccess?: unknown }).requestMIDIAccess;
      const { midi, notes } = createMidi([60, 64]);

      render(
        <PianoRollCanvas
          midi={midi}
          notes={notes}
          clock={() => 0}
          playing={false}
          showCues={false}
        />,
      );

      const waitToggle = screen.getByRole('button', { name: '等待模式' });
      expect(() => fireEvent.click(waitToggle)).not.toThrow();
      expect(waitToggle).toHaveAttribute('aria-pressed', 'false');
      expect(
        screen.getByText('Web MIDI 需使用桌面端或 Android 版 Chrome，普通瀑布回放不受影响。'),
      ).toBeInTheDocument();
    });
  });
});
