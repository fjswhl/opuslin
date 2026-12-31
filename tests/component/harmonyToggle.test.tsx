import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';

vi.mock('@/components/music/PlaybackKeyboard', () => ({
  PlaybackKeyboard: () => (
    <div data-testid="mock-playback-keyboard" className="playback-keyboard" />
  ),
}));

import {
  HarmonyLabels,
  HarmonyReadout,
  useHarmonyLayout,
  useRecordingHarmony,
} from '@/components/HarmonyAnalysis';
import { MusicDesk } from '@/components/music/MusicDesk';
import { useHarmonyPreferences } from '@/components/music/useHarmonyPreferences';
import type { Recording } from '@/components/ScoreNoteSeek';
import { registerFollowScore, type FollowScore } from '@/engine/followScore';
import type { WrittenChord } from '@/engine/harmony';
import { pianoPlayer } from '@/engine/instances';
import { useRecords } from '@/store/recordPlayer';
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';
import { expectNoA11yViolations } from '../helpers/a11y';

function createChordMidi(): { midi: Midi; writtenChords: WrittenChord[] } {
  const midi = new Midi();
  midi.header.setTempo(120);
  const track = midi.addTrack();
  const ppq = midi.header.ppq;

  const chords = [
    { start: 0, pitches: [60, 64, 67], root: 0, kind: 'major', symbol: 'C' },
    { start: 1, pitches: [67, 71, 74], root: 7, kind: 'major', symbol: 'G' },
    { start: 2, pitches: [57, 60, 64], root: 9, kind: 'minor', symbol: 'Am' },
    { start: 3, pitches: [65, 69, 72], root: 5, kind: 'major', symbol: 'F' },
  ];

  const writtenChords: WrittenChord[] = [];
  for (const c of chords) {
    const startSec = c.start;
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

function HarmonyPreferencesView({ name }: { name: string }) {
  const { showHarmony, degrees, toggleHarmony, toggleDegrees } = useHarmonyPreferences();
  return (
    <div>
      <span data-testid={`${name}-state`}>{`${showHarmony}:${degrees}`}</span>
      <button type="button" onClick={toggleHarmony}>{`${name}-harmony`}</button>
      <button type="button" onClick={toggleDegrees}>{`${name}-degrees`}</button>
    </div>
  );
}

function RecordingHarmonyHarness({
  enabled,
  degrees,
  recording,
  score,
}: {
  enabled: boolean;
  degrees: boolean;
  recording: Recording;
  score: FollowScore;
}) {
  const harmony = useRecordingHarmony(enabled, recording);
  const labels = useHarmonyLayout(score, enabled ? harmony : undefined);
  return (
    <>
      {enabled && <HarmonyReadout harmony={harmony} degrees={degrees} />}
      <svg>
        <title>Harmony labels</title>
        <HarmonyLabels
          labels={labels[0]}
          y={8}
          harmony={enabled ? harmony : undefined}
          degrees={degrees}
        />
      </svg>
    </>
  );
}

describe('useHarmonyPreferences', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('defaults to off, persists to localStorage, and syncs across views', () => {
    const { unmount } = render(
      <>
        <HarmonyPreferencesView name="record" />
        <HarmonyPreferencesView name="desk" />
      </>,
    );

    expect(screen.getByTestId('record-state')).toHaveTextContent('false:false');
    expect(screen.getByTestId('desk-state')).toHaveTextContent('false:false');

    fireEvent.click(screen.getByRole('button', { name: 'record-harmony' }));
    expect(screen.getByTestId('record-state')).toHaveTextContent('true:false');
    expect(screen.getByTestId('desk-state')).toHaveTextContent('true:false');

    fireEvent.click(screen.getByRole('button', { name: 'desk-degrees' }));
    expect(screen.getByTestId('record-state')).toHaveTextContent('true:true');
    expect(screen.getByTestId('desk-state')).toHaveTextContent('true:true');

    // Remounting reads persisted localStorage state
    unmount();
    render(<HarmonyPreferencesView name="reopened" />);
    expect(screen.getByTestId('reopened-state')).toHaveTextContent('true:true');
  });
});

describe('useRecordingHarmony', () => {
  beforeEach(() => {
    useRecords.setState({ playing: true });
  });

  afterEach(() => {
    useRecords.setState({ playing: false });
  });

  it('synchronizes chord highlights and HarmonyReadout with recording clock and cleans up on disable', async () => {
    const { midi } = createChordMidi();
    const { score } = createTwoRowScore();
    const notes = midi.tracks[0].notes.map((n) => ({
      p: n.midi,
      s: n.time,
      d: n.duration,
      v: n.velocity,
    }));

    let mockTime = 0.2;
    const listeners = new Set<() => void>();
    const recording: Recording = {
      midi,
      notes,
      duration: 4,
      loadPages: async () => [],
      time: () => mockTime,
      seek: () => {},
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    };

    const { container, rerender, unmount } = render(
      <RecordingHarmonyHarness
        enabled={false}
        degrees={false}
        recording={recording}
        score={score}
      />,
    );
    expect(container.querySelector('.harmony-readout')).not.toBeInTheDocument();
    expect(listeners.size).toBe(0);

    rerender(
      <RecordingHarmonyHarness enabled={true} degrees={true} recording={recording} score={score} />,
    );
    await waitFor(() => {
      expect(container.querySelector('[data-current-chord="C"]')).toBeInTheDocument();
      expect(
        container.querySelector('.harmony-labels g.current[data-symbol="C"]'),
      ).toBeInTheDocument();
      expect(container.querySelector('.harmony-labels .harmony-degree')).toBeInTheDocument();
    });
    expect(listeners.size).toBe(1);

    // Advance recording clock to second chord (G at 1.2s)
    act(() => {
      mockTime = 1.2;
      for (const listener of [...listeners]) listener();
    });
    expect(container.querySelector('[data-current-chord="G"]')).toBeInTheDocument();
    expect(
      container.querySelector('.harmony-labels g.current[data-symbol="G"]'),
    ).toBeInTheDocument();

    // Disabling immediately unsubscribes
    rerender(
      <RecordingHarmonyHarness
        enabled={false}
        degrees={true}
        recording={recording}
        score={score}
      />,
    );
    expect(listeners.size).toBe(0);

    unmount();
  });
});

describe('MusicDesk one-tap Harmony toggle', () => {
  let subscribeSpy: ReturnType<typeof vi.spyOn>;
  let getTimeSpy: ReturnType<typeof vi.spyOn>;
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let fetchSpy: ReturnType<typeof vi.spyOn>;
  let originalGetCTM: typeof SVGSVGElement.prototype.getCTM | undefined;

  beforeEach(() => {
    localStorage.clear();
    useScoreStore.setState({ stageView: 'score' });
    originalGetCTM = SVGSVGElement.prototype.getCTM;
    SVGSVGElement.prototype.getCTM = () => null;
    subscribeSpy = vi.spyOn(pianoPlayer, 'subscribeClock').mockImplementation(() => () => {});
    getTimeSpy = vi.spyOn(pianoPlayer, 'getCurrentTime').mockReturnValue(0.2);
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
    cleanup();
    localStorage.clear();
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

  it('keeps Harmony off by default, toggles chords & degrees on in one tap without interrupting playback, and passes a11y', async () => {
    const { midi, writtenChords } = createChordMidi();
    const { pages } = createTwoRowScore();
    const notes = midi.tracks[0].notes.map((n) => ({
      p: n.midi,
      s: n.time,
      d: n.duration,
      v: n.velocity,
    }));

    useStudioStore.setState({
      pieceId: 'moonlight_miniature',
      performanceTitle: 'Moonlight Miniature',
      scoreMidi: midi,
      writtenChords,
      activeTrack: 'score',
      activeTakeId: 'take-1',
      isPlaying: true,
      busy: false,
      pianoReady: true,
      pianoLoading: false,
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

    const { container } = render(
      <main>
        <MusicDesk title="Moonlight Miniature" artist="Opuslin" cover={0} />
      </main>,
    );

    // Wait for FollowScorePanel to mount
    await waitFor(() => {
      expect(container.querySelector('.follow-system')).toBeInTheDocument();
    });

    // Harmony is off by default
    const harmonyBtn = screen.getByRole('button', { name: '和声' });
    expect(harmonyBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: '级数' })).not.toBeInTheDocument();
    expect(container.querySelector('.score-book-harmony-foot')).not.toBeInTheDocument();
    expect(container.querySelector('.harmony-labels')).not.toBeInTheDocument();

    // One-tap Harmony enable
    fireEvent.click(harmonyBtn);
    await waitFor(() => {
      expect(container.querySelector('[data-current-chord="C"]')).toBeInTheDocument();
      expect(
        container.querySelector('.harmony-labels g.current[data-symbol="C"]'),
      ).toBeInTheDocument();
    });
    expect(harmonyBtn).toHaveAttribute('aria-pressed', 'true');
    const degreesBtn = screen.getByRole('button', { name: '级数' });
    expect(degreesBtn).toHaveAttribute('aria-pressed', 'false');
    expect(container.querySelector('.harmony-labels .harmony-degree')).not.toBeInTheDocument();

    // One-tap Degrees enable
    fireEvent.click(degreesBtn);
    expect(degreesBtn).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('.harmony-labels .harmony-degree')).toBeInTheDocument();
    expect(container.querySelector('.score-book-harmony-foot b')).toBeInTheDocument();

    await expectNoA11yViolations(container);

    // Turning Harmony off removes labels and footer without stopping playback
    fireEvent.click(harmonyBtn);
    expect(harmonyBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: '级数' })).not.toBeInTheDocument();
    expect(container.querySelector('.score-book-harmony-foot')).not.toBeInTheDocument();
    expect(container.querySelector('.harmony-labels')).not.toBeInTheDocument();
    expect(useStudioStore.getState().isPlaying).toBe(true);
  });
});
