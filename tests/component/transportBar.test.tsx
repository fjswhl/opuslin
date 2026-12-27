import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Profiler } from 'react';
import { Midi } from '@tonejs/midi';
import { PlayerBar } from '@/components/TransportBar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { pianoPlayer } from '@/engine/instances';
import { StudioGrandPianoPlayer } from '@/engine/pianoAudio';
import { useStudioStore } from '@/store/useStudioStore';

const MOCK_SCORE_MIDI = new Midi();
const MOCK_TRACK_NOTES = [{ p: 60, s: 0, d: 1, v: 80 }];

function renderPlayerBar(onRender?: () => void) {
  return render(
    <TooltipProvider>
      <Profiler
        id="player-bar"
        onRender={() => {
          onRender?.();
        }}
      >
        <PlayerBar title="Prelude in C major" />
      </Profiler>
    </TooltipProvider>,
  );
}

describe('PlayerBar seek bar drag guard and smooth progress', () => {
  let mockTime = 12.34;
  let mockDuration = 120;
  let clockListeners: Set<() => void>;
  let subscribeSpy: ReturnType<typeof vi.spyOn>;
  let getTimeSpy: ReturnType<typeof vi.spyOn>;
  let seekToMock: ReturnType<typeof vi.fn<(sec: number) => void>>;
  let originalSeekTo: (sec: number) => void;
  let originalGetActiveTrackData: ReturnType<typeof useStudioStore.getState>['getActiveTrackData'];

  const emitClockAt = (seconds: number) => {
    mockTime = seconds;
    for (const listener of [...clockListeners]) listener();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    mockTime = 12.34;
    mockDuration = 120;
    clockListeners = new Set();

    subscribeSpy = vi.spyOn(pianoPlayer, 'subscribeClock').mockImplementation((listener) => {
      clockListeners.add(listener);
      return () => {
        clockListeners.delete(listener);
      };
    });
    getTimeSpy = vi.spyOn(pianoPlayer, 'getCurrentTime').mockImplementation(() => mockTime);

    const prev = useStudioStore.getState();
    originalSeekTo = prev.seekTo;
    originalGetActiveTrackData = prev.getActiveTrackData;
    seekToMock = vi.fn<(sec: number) => void>();

    useStudioStore.setState({
      pieceId: 'bach_wtc1_prelude1',
      scoreMidi: MOCK_SCORE_MIDI,
      pianoReady: true,
      busy: false,
      streamingReady: false,
      isPlaying: true,
      activeTrack: 'score',
      takes: [],
      activeTakeId: '',
      seekTo: seekToMock,
      getActiveTrackData: () => ({
        notes: MOCK_TRACK_NOTES,
        pedals: [],
        duration: mockDuration,
      }),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    subscribeSpy.mockRestore();
    getTimeSpy.mockRestore();
    useStudioStore.setState({
      pieceId: '',
      scoreMidi: null,
      pianoReady: false,
      busy: false,
      streamingReady: false,
      isPlaying: false,
      activeTrack: 'score',
      takes: [],
      activeTakeId: '',
      seekTo: originalSeekTo,
      getActiveTrackData: originalGetActiveTrackData,
    });
  });

  it('suppresses syncOnce overwrites during pointer drags, previews time and --played, and commits one seekTo on release', () => {
    renderPlayerBar();

    const slider = document.querySelector<HTMLInputElement>('#seekSlider')!;
    const timeTxt = document.querySelector<HTMLSpanElement>('#timeTxt')!;
    expect(slider).not.toBeNull();
    expect(slider.value).toBe('12.34');
    expect(timeTxt.textContent).toBe('00:12');

    // Spy on programmatic writes to slider.value during the drag.
    const valueDescriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
    let valueWrites = 0;
    Object.defineProperty(slider, 'value', {
      configurable: true,
      get() {
        return valueDescriptor.get!.call(this);
      },
      set(v: string) {
        valueWrites += 1;
        valueDescriptor.set!.call(this, v);
      },
    });

    fireEvent.pointerDown(slider, { pointerType: 'mouse', button: 0 });
    valueWrites = 0;

    // Simulate a multi-step drag while playback timer and clock events keep firing.
    for (const stepVal of [24.0, 36.5, 48.0, 61.2]) {
      valueDescriptor.set!.call(slider, String(stepVal));
      fireEvent.change(slider, { target: { value: String(stepVal) } });

      // Advance 100 ms playback timer and emit clock notifications while dragging.
      mockTime += 0.3;
      act(() => {
        vi.advanceTimersByTime(100);
        emitClockAt(mockTime);
      });
    }

    // Zero programmatic value overwrites from syncOnce during drag.
    expect(valueWrites).toBe(0);
    // Zero seekTo calls before pointer release.
    expect(seekToMock).not.toHaveBeenCalled();
    // Local preview reflects the dragged position.
    expect(timeTxt.textContent).toBe('01:01');
    expect(slider.style.getPropertyValue('--played')).toBe('51.00%');

    // Release pointer on slider -> commits exactly once.
    fireEvent.pointerUp(slider);
    // Bubbling window pointerup should not double-commit.
    fireEvent.pointerUp(window);

    expect(seekToMock).toHaveBeenCalledTimes(1);
    expect(seekToMock).toHaveBeenCalledWith(61.2);

    // Subsequent playback clock updates resume writing to the slider.
    act(() => {
      emitClockAt(62.5);
    });
    expect(valueWrites).toBeGreaterThan(0);
    expect(slider.value).toBe('62.50');
    expect(timeTxt.textContent).toBe('01:02');
  });

  it('commits once when pointer is released outside the slider on window pointerup', () => {
    renderPlayerBar();

    const slider = document.querySelector<HTMLInputElement>('#seekSlider')!;
    fireEvent.pointerDown(slider, { pointerType: 'mouse', button: 0 });
    fireEvent.change(slider, { target: { value: '75' } });
    expect(seekToMock).not.toHaveBeenCalled();

    fireEvent.pointerUp(window);

    expect(seekToMock).toHaveBeenCalledTimes(1);
    expect(seekToMock).toHaveBeenCalledWith(75);
  });

  it('recovers cleanly on pointercancel without seeking and snaps back to live playback position', () => {
    renderPlayerBar();

    const slider = document.querySelector<HTMLInputElement>('#seekSlider')!;
    const timeTxt = document.querySelector<HTMLSpanElement>('#timeTxt')!;
    expect(slider.value).toBe('12.34');

    fireEvent.pointerDown(slider, { pointerType: 'touch' });
    fireEvent.change(slider, { target: { value: '90' } });
    expect(timeTxt.textContent).toBe('01:30');
    expect(slider.style.getPropertyValue('--played')).toBe('75.00%');

    // Playback continues while dragging, then pointer is cancelled.
    mockTime = 15.0;
    fireEvent.pointerCancel(slider);

    expect(seekToMock).not.toHaveBeenCalled();
    expect(slider.value).toBe('15.00');
    expect(slider.style.getPropertyValue('--played')).toBe('12.50%');
    expect(timeTxt.textContent).toBe('00:15');
  });

  it('keeps keyboard scrubbing immediate when not pointer-dragging', () => {
    renderPlayerBar();

    const slider = document.querySelector<HTMLInputElement>('#seekSlider')!;
    fireEvent.change(slider, { target: { value: '30.5' } });
    fireEvent.change(slider, { target: { value: '31.0' } });

    expect(seekToMock).toHaveBeenCalledTimes(2);
    expect(seekToMock).toHaveBeenNthCalledWith(1, 30.5);
    expect(seekToMock).toHaveBeenNthCalledWith(2, 31);
  });

  it('advances playback progress smoothly every 100 ms with continuous --played precision and zero React re-renders', () => {
    let renderCount = 0;
    renderPlayerBar(() => {
      renderCount += 1;
    });

    const slider = document.querySelector<HTMLInputElement>('#seekSlider')!;
    const initialRenders = renderCount;

    mockTime = 12.44;
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(slider.value).toBe('12.44');
    // 12.44 / 120 * 100 = 10.3666... -> 10.37% (continuous precision, not 0.5% quantized).
    expect(slider.style.getPropertyValue('--played')).toBe('10.37%');

    mockTime = 12.54;
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(slider.value).toBe('12.54');
    expect(slider.style.getPropertyValue('--played')).toBe('10.45%');
    expect(renderCount).toBe(initialRenders);
  });

  it('clamps preview values to [0, dur] when duration is zero and clears drag guard on piece/track changes', () => {
    mockDuration = 0;
    mockTime = 0;
    renderPlayerBar();

    const slider = document.querySelector<HTMLInputElement>('#seekSlider')!;
    const timeTxt = document.querySelector<HTMLSpanElement>('#timeTxt')!;

    fireEvent.pointerDown(slider, { pointerType: 'mouse', button: 0 });
    fireEvent.change(slider, { target: { value: '50' } });

    expect(timeTxt.textContent).toBe('00:00');
    expect(slider.style.getPropertyValue('--played')).toBe('0.00%');

    // Switch piece while still dragging -> cleanup must clear isScrubbingRef so it never sticks.
    mockDuration = 100;
    mockTime = 20;
    act(() => {
      useStudioStore.setState({ pieceId: 'chopin_op9_2' });
    });

    expect(slider.value).toBe('20.00');
    expect(slider.style.getPropertyValue('--played')).toBe('20.00%');
    expect(timeTxt.textContent).toBe('00:20');

    // A stray pointerup after piece switch must not commit the stale drag from the previous piece.
    fireEvent.pointerUp(window);
    expect(seekToMock).not.toHaveBeenCalled();
  });
});

describe('StudioGrandPianoPlayer.seek stream clock reset', () => {
  it('resets streamClockReady and cachedOriginMs before notifyClock on backward seeks while playing', () => {
    const player = new StudioGrandPianoPlayer();
    const internal = player as unknown as {
      isPlaying: boolean;
      activeEngine: 'sf2' | 'preview';
      duration: number;
      offsetSec: number;
      streamClockReady: boolean;
      cachedOriginMs: number | null;
      genAnchorSongSec: number;
      genAnchorAudioTime: number;
      play: ReturnType<typeof vi.fn>;
    };

    internal.isPlaying = true;
    internal.activeEngine = 'sf2';
    internal.duration = 120;
    internal.offsetSec = 40;
    internal.streamClockReady = true;
    internal.cachedOriginMs = performance.now() - 40_000;
    internal.genAnchorSongSec = 40;
    internal.genAnchorAudioTime = 0;
    internal.play = vi.fn().mockResolvedValue(undefined);

    const observedTimes: number[] = [];
    const unsub = player.subscribeClock(() => {
      observedTimes.push(player.getCurrentTime());
    });

    player.seek(10);
    unsub();

    expect(observedTimes).toEqual([10]);
    expect(internal.streamClockReady).toBe(false);
    expect(internal.cachedOriginMs).toBeNull();
    expect(internal.play).toHaveBeenCalledTimes(1);
    expect(internal.play).toHaveBeenCalledWith(10, undefined);
  });
});
