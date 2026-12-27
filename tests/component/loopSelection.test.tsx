import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';
import { FollowScorePanel } from '@/components/FollowScorePanel';
import { LoopTransportControl, SeekLoopMarkers } from '@/components/LoopTransportControl';
import { registerFollowScore, type FollowScore } from '@/engine/followScore';
import { pianoPlayer } from '@/engine/instances';
import { useStudioStore } from '@/store/useStudioStore';

function createTestMidi(): Midi {
  const midi = new Midi();
  midi.header.setTempo(120);
  const track = midi.addTrack();
  // 4 measures of 4/4 at 120 BPM = 2s per bar (0..8s)
  for (let bar = 0; bar < 4; bar++) {
    track.addNote({
      midi: 60 + bar * 2,
      time: bar * 2,
      duration: 1.5,
      velocity: 0.7,
    });
  }
  return midi;
}

function createTestScoreAndSources(): { score: FollowScore; sources: string[] } {
  const sources = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 30"><rect width="100" height="30" fill="none"/></svg>',
  ];
  const score: FollowScore = {
    rows: [{ page: 0, moment: 0, end: 4, left: 10, right: 90, top: 6, bottom: 24 }],
    measures: [
      {
        row: 0,
        number: 1,
        left: 10,
        right: 30,
        moment: 0,
        end: 1,
        anchors: [{ moment: 0, x: 16 }],
      },
      {
        row: 0,
        number: 2,
        left: 30,
        right: 50,
        moment: 1,
        end: 2,
        anchors: [{ moment: 1, x: 36 }],
      },
      {
        row: 0,
        number: 3,
        left: 50,
        right: 70,
        moment: 2,
        end: 3,
        anchors: [{ moment: 2, x: 56 }],
      },
      {
        row: 0,
        number: 4,
        left: 70,
        right: 90,
        moment: 3,
        end: 4,
        anchors: [{ moment: 3, x: 76 }],
      },
    ],
    repeats: '',
    pages: [{ box: [0, 0, 100, 30] }],
  };
  registerFollowScore(sources, score);
  return { score, sources };
}

describe('LoopTransportControl & SeekLoopMarkers', () => {
  it('opens the A-B popover, picks start/end bars, sets breath pause, and clears', () => {
    const setLoopRange = vi.fn();
    const toggleLoop = vi.fn();
    const setLoopPause = vi.fn();
    const clearLoop = vi.fn();
    const loopBars = [
      { barNumber: 1, pass: 0, start: 0, end: 2 },
      { barNumber: 2, pass: 0, start: 2, end: 4 },
      { barNumber: 3, pass: 0, start: 4, end: 6 },
      { barNumber: 4, pass: 0, start: 6, end: 8 },
    ];

    const { rerender, container } = render(
      <LoopTransportControl
        loopRange={null}
        loopBars={loopBars}
        setLoopRange={setLoopRange}
        toggleLoop={toggleLoop}
        setLoopPause={setLoopPause}
        clearLoop={clearLoop}
      />,
    );

    const trigger = screen.getByRole('button', { name: /设置 A-B 小节循环/i });
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: /A-B 小节循环/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '1秒' }));
    expect(setLoopRange).toHaveBeenCalledWith(
      expect.objectContaining({
        startBar: 1,
        endBar: 4,
        breathPauseSec: 1,
        enabled: true,
      }),
    );

    const activeLoop = {
      startBar: 2,
      endBar: 4,
      pass: 0,
      startTime: 2,
      endTime: 8,
      enabled: true,
      breathPauseSec: 1 as const,
    };
    rerender(
      <>
        <LoopTransportControl
          loopRange={activeLoop}
          loopBars={loopBars}
          setLoopRange={setLoopRange}
          toggleLoop={toggleLoop}
          setLoopPause={setLoopPause}
          clearLoop={clearLoop}
        />
        <SeekLoopMarkers loopRange={activeLoop} duration={8} />
      </>,
    );

    expect(screen.getByText('2\u20134')).toBeInTheDocument();
    const band = container.querySelector('.seek-loop-band') as HTMLElement;
    expect(band).toBeTruthy();
    expect(parseFloat(band.style.left)).toBeCloseTo(25, 2);
    expect(parseFloat(band.style.width)).toBeCloseTo(75, 2);

    fireEvent.click(screen.getByRole('button', { name: /清除循环/i }));
    expect(clearLoop).toHaveBeenCalledTimes(1);
  });
});

describe('FollowScorePanel drag-to-loop selection and note seeking', () => {
  let seekToSpy: ReturnType<typeof vi.fn<(sec: number) => void>>;
  let originalSeekTo: (sec: number) => void;
  let originalGetCTM: unknown;

  beforeEach(() => {
    const midi = createTestMidi();
    const { sources } = createTestScoreAndSources();
    const prev = useStudioStore.getState();
    originalSeekTo = prev.seekTo;
    seekToSpy = vi.fn<(sec: number) => void>();
    originalGetCTM = (SVGElement.prototype as unknown as { getCTM?: unknown }).getCTM;
    (SVGElement.prototype as unknown as { getCTM?: () => null }).getCTM = () => null;

    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-score-row');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(pianoPlayer, 'getCurrentTime').mockReturnValue(0);
    vi.spyOn(pianoPlayer, 'subscribeClock').mockReturnValue(() => {});

    useStudioStore.setState({
      scoreMidi: midi,
      scoreDuration: 8,
      activeTrack: 'score',
      activeTakeId: 'take-1',
      takes: [],
      isPlaying: false,
      loopRange: null,
      loopBars: [],
      seekTo: seekToSpy,
      loadSheetPages: async () => sources,
    });
  });

  afterEach(() => {
    (SVGElement.prototype as unknown as { getCTM?: unknown }).getCTM = originalGetCTM;
    useStudioStore.setState({ seekTo: originalSeekTo, loopRange: null, loopBars: [] });
    vi.restoreAllMocks();
  });

  it('creates a loop on >=6px drag, cycles breath pause, toggles, clears, and preserves single-note click seeking', async () => {
    const { container } = render(<FollowScorePanel />);
    await waitFor(() => {
      expect(container.querySelector('svg.follow-system')).toBeTruthy();
    });
    const rowSvg = container.querySelector('svg.follow-system') as SVGSVGElement;
    const systemsEl = container.querySelector('.follow-systems') as HTMLDivElement;

    // Mock bounding rect on the SVG so clientPointToSvgX maps [0..100px] cleanly to viewBox [7..91]
    vi.spyOn(rowSvg, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 100,
      bottom: 40,
      width: 100,
      height: 40,
      toJSON: () => ({}),
    });

    // 1. Single click on a note target (< 6px drag) seeks without creating a loop
    const firstNote = container.querySelector('.score-note-hit[data-seek-bar="2"]') as SVGRectElement;
    expect(firstNote).toBeTruthy();
    fireEvent.pointerDown(firstNote, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 40, clientY: 20 });
    fireEvent.pointerMove(systemsEl, { pointerId: 1, pointerType: 'mouse', clientX: 43, clientY: 20 });
    fireEvent.pointerUp(systemsEl, { pointerId: 1, pointerType: 'mouse', clientX: 43, clientY: 20 });
    fireEvent.click(firstNote);

    expect(seekToSpy).toHaveBeenCalledTimes(1);
    expect(useStudioStore.getState().loopRange).toBeNull();

    // 2. Dragging across bars 2 to 4 (>= 6px) highlights span and opens floating loop bar
    // viewBox is x=7, width=84 -> clientX=35 => svgX ~ 36.4 (bar 2), clientX=85 => svgX ~ 78.4 (bar 4)
    fireEvent.pointerDown(rowSvg, { pointerId: 2, pointerType: 'mouse', button: 0, clientX: 35, clientY: 20 });
    fireEvent.pointerMove(systemsEl, { pointerId: 2, pointerType: 'mouse', clientX: 85, clientY: 20 });
    fireEvent.pointerUp(systemsEl, { pointerId: 2, pointerType: 'mouse', clientX: 85, clientY: 20 });

    const loop = useStudioStore.getState().loopRange;
    expect(loop).not.toBeNull();
    expect(loop?.startBar).toBe(2);
    expect(loop?.endBar).toBe(4);
    expect(loop?.enabled).toBe(true);

    // Floating toolbar & SVG overlay are rendered
    expect(screen.getByRole('toolbar', { name: /小节循环控制/i })).toBeInTheDocument();
    expect(container.querySelector('.follow-loop-overlay')).toBeTruthy();
    expect(container.querySelector('[data-edge="start"]')).toBeTruthy();
    expect(container.querySelector('[data-edge="end"]')).toBeTruthy();

    // 3. Single-note click while loop is active seeks without clearing the loop
    fireEvent.pointerDown(firstNote, { pointerId: 3, pointerType: 'mouse', button: 0, clientX: 40, clientY: 20 });
    fireEvent.pointerUp(systemsEl, { pointerId: 3, pointerType: 'mouse', clientX: 40, clientY: 20 });
    fireEvent.click(firstNote);
    expect(seekToSpy).toHaveBeenCalledTimes(2);
    expect(useStudioStore.getState().loopRange?.startBar).toBe(2);

    // 4. Breath pause button cycles Off -> 1s -> 2s -> Off
    const pauseBtn = screen.getByRole('button', { name: /换气停顿：关/i });
    fireEvent.click(pauseBtn);
    expect(useStudioStore.getState().loopRange?.breathPauseSec).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: /换气停顿：1秒/i }));
    expect(useStudioStore.getState().loopRange?.breathPauseSec).toBe(2);

    // 5. Loop toggle disables/enables loop
    const loopBtn = screen.getByRole('button', { name: /^循环$/i });
    fireEvent.click(loopBtn);
    expect(useStudioStore.getState().loopRange?.enabled).toBe(false);

    // 6. Clear removes loopRange and floating toolbar
    fireEvent.click(screen.getByRole('button', { name: /清除循环/i }));
    expect(useStudioStore.getState().loopRange).toBeNull();
    expect(screen.queryByRole('toolbar', { name: /小节循环控制/i })).toBeNull();
  });
});
