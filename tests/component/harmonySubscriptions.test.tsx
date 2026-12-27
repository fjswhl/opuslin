import { Profiler } from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';

const renderCounts = vi.hoisted(() => ({
  StudioPanel: 0,
  FollowScorePanel: 0,
  SheetMusicPanel: 0,
  PlaybackKeyboard: 0,
}));

vi.mock('@/components/StudioPanel', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/StudioPanel')>();
  return {
    ...actual,
    StudioPanel: (props: Parameters<typeof actual.StudioPanel>[0]) => {
      renderCounts.StudioPanel++;
      return actual.StudioPanel(props);
    },
  };
});

vi.mock('@/components/FollowScorePanel', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/FollowScorePanel')>();
  return {
    ...actual,
    FollowScorePanel: (props: Parameters<typeof actual.FollowScorePanel>[0]) => {
      renderCounts.FollowScorePanel++;
      return actual.FollowScorePanel(props);
    },
  };
});

vi.mock('@/components/SheetMusicPanel', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/SheetMusicPanel')>();
  return {
    ...actual,
    SheetMusicPanel: (props: Parameters<typeof actual.SheetMusicPanel>[0]) => {
      renderCounts.SheetMusicPanel++;
      return actual.SheetMusicPanel(props);
    },
  };
});

vi.mock('@/components/music/PlaybackKeyboard', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/music/PlaybackKeyboard')>();
  return {
    ...actual,
    PlaybackKeyboard: (props: Parameters<typeof actual.PlaybackKeyboard>[0]) => {
      renderCounts.PlaybackKeyboard++;
      return actual.PlaybackKeyboard(props);
    },
  };
});

import { FollowScorePanel } from '@/components/FollowScorePanel';
import {
  HarmonyLabels,
  HarmonyReadout,
  useHarmony,
  useHarmonyLayout,
} from '@/components/HarmonyAnalysis';
import { SheetMusicPanel } from '@/components/SheetMusicPanel';
import { StudioPanel } from '@/components/StudioPanel';
import { PlaybackKeyboard } from '@/components/music/PlaybackKeyboard';
import { TooltipProvider } from '@/components/ui/tooltip';
import { registerFollowScore, type FollowScore } from '@/engine/followScore';
import type { WrittenChord } from '@/engine/harmony';
import { pianoPlayer } from '@/engine/instances';
import { useStudioStore } from '@/store/useStudioStore';

function createChordMidi(): { midi: Midi; writtenChords: WrittenChord[] } {
  const midi = new Midi();
  midi.header.setTempo(120); // 1 beat = 0.5s, 1 whole note (4 beats) = 2.0s
  const track = midi.addTrack();
  const ppq = midi.header.ppq; // 480 ticks per quarter, 1920 ticks per whole note

  const chords = [
    { start: 0, pitches: [60, 64, 67], root: 0, kind: 'major', symbol: 'C' },
    { start: 1, pitches: [67, 71, 74], root: 7, kind: 'major', symbol: 'G' },
    { start: 2, pitches: [57, 60, 64], root: 9, kind: 'minor', symbol: 'Am' },
    { start: 3, pitches: [65, 69, 72], root: 5, kind: 'major', symbol: 'F' },
  ];

  const writtenChords: WrittenChord[] = [];
  for (const c of chords) {
    const startSec = c.start; // 1 second per chord (2 beats at 120 BPM)
    const tick = c.start * ppq * 2;
    const endTick = (c.start + 1) * ppq * 2;
    for (const pitch of c.pitches) {
      track.addNote({ midi: pitch, time: startSec, duration: 0.95, velocity: 0.75 });
    }
    writtenChords.push({
      tick,
      endTick,
      chord: { root: c.root, kind: c.kind, symbol: c.symbol },
    });
  }

  return { midi, writtenChords };
}

function createTwoRowScore(): { pages: string[]; score: FollowScore } {
  const pages = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80"><rect width="100" height="80" /></svg>',
  ];
  // Each bar is 1 whole note (2s at 120 BPM):
  // Row 0 covers bar 1 (moment 0..1 -> 0..2s -> chords C at 0s, G at 1s)
  // Row 1 covers bar 2 (moment 1..2 -> 2..4s -> chords Am at 2s, F at 3s)
  const score: FollowScore = {
    pages: [{ box: [0, 0, 100, 80] }],
    repeats: '',
    rows: [
      { page: 0, moment: 0, end: 1, left: 10, right: 90, top: 10, bottom: 30, pageLabelTop: 8 },
      { page: 0, moment: 1, end: 2, left: 10, right: 90, top: 45, bottom: 65, pageLabelTop: 43 },
    ],
    measures: [
      { moment: 0, end: 1, number: 1, left: 10, right: 90, row: 0 },
      { moment: 1, end: 2, number: 2, left: 10, right: 90, row: 1 },
    ],
  };
  registerFollowScore(pages, score);
  return { pages, score };
}

function setupStudioState(midi: Midi, writtenChords: WrittenChord[], pages: string[]) {
  const notes = midi.tracks[0].notes.map((n) => ({
    p: n.midi,
    s: n.time,
    d: n.duration,
    v: n.velocity,
  }));
  useStudioStore.setState({
    pieceId: 'test-harmony-piece',
    performanceTitle: 'Test Harmony Piece',
    scoreMidi: midi,
    writtenChords,
    activeTrack: 'score',
    activeTakeId: 'take-1',
    isPlaying: true,
    busy: false,
    midiNotation: false,
    autoShowSheet: true,
    loadSheetPages: async () => pages,
    takes: [
      {
        id: 'take-1',
        label: 'Take 1',
        model: 'rubato',
        scoreNotes: notes,
        restoredNotes: notes,
        aiNotes: notes,
        duration: 4,
        arpeggios: [],
      } as never,
    ],
  });
}

interface HarmonyHarnessProps {
  score: ReturnType<typeof createTwoRowScore>['score'];
  midi: Midi;
  strikes: Array<{ p: number; s: number; d: number; v: number }>;
  counts: { host: number; readout: number; row0: number; row1: number };
}

function HarmonyHarness({ score, midi, strikes, counts }: HarmonyHarnessProps) {
  counts.host++;
  const harmony = useHarmony(true);
  const labels = useHarmonyLayout(score, harmony);
  return (
    <TooltipProvider>
      <FollowScorePanel harmony={harmony} degrees={false} />
      <SheetMusicPanel harmony={harmony} degrees={false} />
      <PlaybackKeyboard midi={midi} notes={strikes} />
      <Profiler
        id="HarmonyReadout"
        onRender={() => {
          counts.readout++;
        }}
      >
        <HarmonyReadout harmony={harmony} degrees={false} />
      </Profiler>
      <svg aria-hidden="true">
        <Profiler
          id="Row0"
          onRender={() => {
            counts.row0++;
          }}
        >
          <HarmonyLabels labels={labels[0]} y={8} harmony={harmony} degrees={false} />
        </Profiler>
        <Profiler
          id="Row1"
          onRender={() => {
            counts.row1++;
          }}
        >
          <HarmonyLabels labels={labels[1]} y={43} harmony={harmony} degrees={false} />
        </Profiler>
      </svg>
    </TooltipProvider>
  );
}

function HarmonyToggleHarness({
  enabled,
  score,
}: {
  enabled: boolean;
  score: ReturnType<typeof createTwoRowScore>['score'];
}) {
  const harmony = useHarmony(enabled);
  const labels = useHarmonyLayout(score, harmony);
  return (
    <>
      <HarmonyReadout harmony={harmony} degrees={false} />
      <svg aria-hidden="true">
        <HarmonyLabels labels={labels[0]} y={8} harmony={harmony} degrees={false} />
        <HarmonyLabels labels={labels[1]} y={43} harmony={harmony} degrees={false} />
      </svg>
    </>
  );
}

describe('Leaf harmony subscriptions', () => {
  let mockTime = 0;
  let clockListeners = new Set<() => void>();
  let subscribeSpy: ReturnType<typeof vi.spyOn>;
  let getTimeSpy: ReturnType<typeof vi.spyOn>;
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let fetchSpy: ReturnType<typeof vi.spyOn>;
  let originalGetCTM: typeof SVGSVGElement.prototype.getCTM | undefined;

  const emitClockAt = (seconds: number) => {
    mockTime = seconds;
    for (const listener of [...clockListeners]) listener();
  };

  beforeEach(() => {
    renderCounts.StudioPanel = 0;
    renderCounts.FollowScorePanel = 0;
    renderCounts.SheetMusicPanel = 0;
    renderCounts.PlaybackKeyboard = 0;
    mockTime = 0.2;
    clockListeners = new Set();
    originalGetCTM = SVGSVGElement.prototype.getCTM;
    SVGSVGElement.prototype.getCTM = () => null;
    subscribeSpy = vi.spyOn(pianoPlayer, 'subscribeClock').mockImplementation((listener) => {
      clockListeners.add(listener);
      return () => {
        clockListeners.delete(listener);
      };
    });
    getTimeSpy = vi.spyOn(pianoPlayer, 'getCurrentTime').mockImplementation(() => mockTime);
    createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-svg');
    revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ albums: [], works: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  });

  afterEach(() => {
    if (originalGetCTM) SVGSVGElement.prototype.getCTM = originalGetCTM;
    else delete (SVGSVGElement.prototype as { getCTM?: unknown }).getCTM;
    subscribeSpy.mockRestore();
    getTimeSpy.mockRestore();
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
    fetchSpy.mockRestore();
    useStudioStore.setState({
      scoreMidi: null,
      writtenChords: undefined,
      isPlaying: false,
      loadSheetPages: null,
      takes: [],
      activeTakeId: '',
    });
  });

  it('triggers zero re-renders of StudioPanel, FollowScorePanel, and PlaybackKeyboard across chord transitions while updating HarmonyReadout and HarmonyLabels', async () => {
    const { midi, writtenChords } = createChordMidi();
    const { pages } = createTwoRowScore();
    setupStudioState(midi, writtenChords, pages);

    const { container } = render(<StudioPanel publishableKey={null} />);

    // Wait for async harmony analyzer and sheet pages to finish loading
    await waitFor(() => {
      expect(container.querySelector('[data-current-chord="C"]')).toBeInTheDocument();
      expect(
        container.querySelector('.harmony-labels g.current[data-symbol="C"]'),
      ).toBeInTheDocument();
    });

    // Reset render counters after initial load settles
    renderCounts.StudioPanel = 0;
    renderCounts.FollowScorePanel = 0;
    renderCounts.PlaybackKeyboard = 0;

    // Advance across chord boundary C (0.2s) -> G (1.2s) within row 0
    act(() => {
      emitClockAt(1.2);
    });

    expect(container.querySelector('[data-current-chord="G"]')).toBeInTheDocument();
    expect(
      container.querySelector('.harmony-labels g.current[data-symbol="G"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('.harmony-labels g.current[data-symbol="C"]'),
    ).not.toBeInTheDocument();
    expect(renderCounts.StudioPanel).toBe(0);
    expect(renderCounts.FollowScorePanel).toBe(0);
    expect(renderCounts.PlaybackKeyboard).toBe(0);

    // Advance to Am (2.2s) -> F (3.2s)
    act(() => {
      emitClockAt(2.2);
    });
    expect(container.querySelector('[data-current-chord="Am"]')).toBeInTheDocument();
    expect(renderCounts.StudioPanel).toBe(0);
    expect(renderCounts.PlaybackKeyboard).toBe(0);

    act(() => {
      emitClockAt(3.2);
    });
    expect(container.querySelector('[data-current-chord="F"]')).toBeInTheDocument();
    expect(renderCounts.StudioPanel).toBe(0);
    expect(renderCounts.PlaybackKeyboard).toBe(0);
  });

  it('keeps FollowScorePanel, SheetMusicPanel, and PlaybackKeyboard at 0 re-renders across chord transitions and only re-renders affected HarmonyLabels rows', async () => {
    const { midi, writtenChords } = createChordMidi();
    const { pages, score } = createTwoRowScore();
    setupStudioState(midi, writtenChords, pages);

    const counts = {
      host: 0,
      readout: 0,
      row0: 0,
      row1: 0,
    };

    const strikes = midi.tracks[0].notes.map((n) => ({
      p: n.midi,
      s: n.time,
      d: n.duration,
      v: n.velocity,
    }));

    const { container } = render(
      <HarmonyHarness score={score} midi={midi} strikes={strikes} counts={counts} />,
    );

    await waitFor(() => {
      expect(container.querySelector('[data-current-chord="C"]')).toBeInTheDocument();
      expect(
        container.querySelectorAll('.harmony-labels g.current[data-symbol="C"]').length,
      ).toBeGreaterThanOrEqual(2);
    });

    // Reset all counters after initial mount and async layout load
    counts.host = 0;
    counts.readout = 0;
    counts.row0 = 0;
    counts.row1 = 0;
    renderCounts.FollowScorePanel = 0;
    renderCounts.SheetMusicPanel = 0;
    renderCounts.PlaybackKeyboard = 0;

    // Transition within row 0: C (0.2s) -> G (1.2s)
    act(() => {
      emitClockAt(1.2);
    });

    expect(container.querySelector('[data-current-chord="G"]')).toBeInTheDocument();
    expect(counts.host).toBe(0);
    expect(renderCounts.FollowScorePanel).toBe(0);
    expect(renderCounts.SheetMusicPanel).toBe(0);
    expect(renderCounts.PlaybackKeyboard).toBe(0);
    expect(counts.readout).toBe(1);
    expect(counts.row0).toBe(1);
    // Row 1 does not contain C or G, so it must not re-render
    expect(counts.row1).toBe(0);

    // Transition across rows: G (row 0, 1.2s) -> Am (row 1, 2.2s)
    counts.readout = 0;
    counts.row0 = 0;
    counts.row1 = 0;

    act(() => {
      emitClockAt(2.2);
    });

    expect(container.querySelector('[data-current-chord="Am"]')).toBeInTheDocument();
    expect(counts.host).toBe(0);
    expect(renderCounts.SheetMusicPanel).toBe(0);
    expect(renderCounts.PlaybackKeyboard).toBe(0);
    expect(counts.readout).toBe(1);
    // Row 0 loses G, Row 1 gains Am
    expect(counts.row0).toBe(1);
    expect(counts.row1).toBe(1);

    // Transition within row 1: Am (2.2s) -> F (3.2s)
    counts.readout = 0;
    counts.row0 = 0;
    counts.row1 = 0;

    act(() => {
      emitClockAt(3.2);
    });

    expect(container.querySelector('[data-current-chord="F"]')).toBeInTheDocument();
    expect(counts.host).toBe(0);
    expect(renderCounts.SheetMusicPanel).toBe(0);
    expect(renderCounts.PlaybackKeyboard).toBe(0);
    expect(counts.readout).toBe(1);
    // Row 0 is unaffected
    expect(counts.row0).toBe(0);
    expect(counts.row1).toBe(1);
  });

  it('uses a single shared clock listener and cleans up timers and listeners on disable, pause, and unmount', async () => {
    const { midi, writtenChords } = createChordMidi();
    const { pages, score } = createTwoRowScore();
    setupStudioState(midi, writtenChords, pages);

    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');

    const { rerender, unmount, container } = render(
      <HarmonyToggleHarness enabled={true} score={score} />,
    );

    await waitFor(() => {
      expect(container.querySelector('[data-current-chord="C"]')).toBeInTheDocument();
    });

    // Only ONE shared clock listener for HarmonyReadout + both HarmonyLabels rows
    expect(clockListeners.size).toBe(1);

    // Stopping playback clears the scheduled timeout without leaving timers running
    clearTimeoutSpy.mockClear();
    setTimeoutSpy.mockClear();
    act(() => {
      useStudioStore.setState({ isPlaying: false });
    });
    expect(clearTimeoutSpy).toHaveBeenCalled();
    expect(setTimeoutSpy).not.toHaveBeenCalled();

    // Disabling harmony immediately unsubscribes from pianoPlayer.subscribeClock
    rerender(<HarmonyToggleHarness enabled={false} score={score} />);
    expect(clockListeners.size).toBe(0);

    // Re-enabling harmony re-subscribes with a single listener
    rerender(<HarmonyToggleHarness enabled={true} score={score} />);
    await waitFor(() => {
      expect(clockListeners.size).toBe(1);
    });

    // Unmounting cleans up the shared listener immediately
    unmount();
    expect(clockListeners.size).toBe(0);

    setTimeoutSpy.mockRestore();
    clearTimeoutSpy.mockRestore();
  });
});
