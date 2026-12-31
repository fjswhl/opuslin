import { Midi } from '@tonejs/midi';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../helpers/a11y';

const mockPianoPlayer = vi.hoisted(() => ({
  ready: true,
  isPlaying: false,
  loadPreset: vi.fn(async () => {
    mockPianoPlayer.ready = true;
    return { id: 'preview', shortName: 'Preview', desc: '', engine: 'preview' as const };
  }),
  setTrack: vi.fn(),
  hotReplaceNotes: vi.fn(),
  play: vi.fn(async () => {
    mockPianoPlayer.isPlaying = true;
  }),
  pause: vi.fn(() => {
    mockPianoPlayer.isPlaying = false;
  }),
  stop: vi.fn(() => {
    mockPianoPlayer.isPlaying = false;
  }),
  seek: vi.fn(),
  getCurrentTime: vi.fn(() => 0),
  audioContext: vi.fn(() => null),
}));

const mockFollowConstructor = vi.hoisted(() => vi.fn());
const mockFollowSetHandMode = vi.hoisted(() => vi.fn());
const mockFollowStart = vi.hoisted(() => vi.fn(async () => {}));
const mockFollowStop = vi.hoisted(() => vi.fn(async () => {}));

vi.mock('@/engine/instances', () => ({
  pianoPlayer: mockPianoPlayer,
}));

vi.mock('@/engine/scoreFollow/client', () => ({
  ScoreFollowSession: class MockScoreFollowSession {
    hasTwoHands = true;
    constructor(opts: unknown) {
      mockFollowConstructor(opts);
    }
    start = mockFollowStart;
    stop = mockFollowStop;
    updateLayout = vi.fn();
    setHandMode = mockFollowSetHandMode;
    reanchor = vi.fn();
    resumeAudio = vi.fn(async () => true);
  },
}));

vi.mock('@/components/FollowScorePanel', () => ({
  SystemImages: () => null,
}));

const mockOpenBook = vi.hoisted(() => vi.fn());
vi.mock('@/components/music/standBook', async () => {
  const actual = await vi.importActual<typeof import('@/components/music/standBook')>('@/components/music/standBook');
  return {
    ...actual,
    openBook: mockOpenBook,
  };
});

import Stand from '@/components/music/Stand';

function buildMockBook(singleTrack = false) {
  const midi = new Midi();
  midi.header.setTempo(120);
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] });
  if (singleTrack) {
    const tr = midi.addTrack();
    tr.addNote({ midi: 48, time: 0, duration: 0.5, velocity: 0.7 });
    tr.addNote({ midi: 72, time: 0, duration: 0.5, velocity: 0.8 });
    tr.addNote({ midi: 43, time: 0.5, duration: 0.5, velocity: 0.7 });
    tr.addNote({ midi: 76, time: 0.5, duration: 0.5, velocity: 0.8 });
    tr.addNote({ midi: 48, time: 2.0, duration: 0.5, velocity: 0.7 });
    tr.addNote({ midi: 79, time: 2.0, duration: 0.5, velocity: 0.8 });
  } else {
    const rh = midi.addTrack();
    rh.addNote({ midi: 72, time: 0, duration: 0.5, velocity: 0.8 });
    rh.addNote({ midi: 76, time: 2.0, duration: 0.5, velocity: 0.8 });
    rh.addNote({ midi: 79, time: 4.0, duration: 0.5, velocity: 0.8 });
    const lh = midi.addTrack();
    lh.addNote({ midi: 48, time: 0, duration: 1.0, velocity: 0.7 });
    lh.addNote({ midi: 55, time: 2.0, duration: 1.0, velocity: 0.7 });
    lh.addNote({ midi: 48, time: 4.0, duration: 1.0, velocity: 0.7 });
  }

  const measures = [
    { moment: 0, end: 1, number: 1, left: 10, right: 90, row: 0 },
    { moment: 1, end: 2, number: 2, left: 90, right: 170, row: 0 },
    { moment: 2, end: 3, number: 3, left: 170, right: 250, row: 0 },
  ];
  const row = { page: 0, moment: 0, end: 3, left: 10, right: 250, top: 10, bottom: 80 };
  const timeline = measures.map((bar, i) => ({
    bar,
    scoreStart: i * 2,
    scoreEnd: (i + 1) * 2,
    start: i * 2,
    end: (i + 1) * 2,
    cues: [],
    pass: 0,
    nextRowIndex: -1,
  }));
  const times = new Map(timeline.map((t) => [t.bar, t]));
  return {
    title: '降E大调夜曲',
    credit: 'F. Chopin · Op. 9 No. 2',
    composer: 'F. Chopin',
    ornaments: [],
    rawAnnotations: [],
    notes: [],
    anchor: 1,
    midi,
    pages: ['<svg viewBox="0 0 300 120"></svg>'],
    score: { rows: [row], measures, repeats: '', pages: [{ box: [0, 0, 300, 120] }] },
    rows: [{ row, index: 0, measures, ratio: 0.3 }],
    times,
    timeline,
    play: undefined,
    pausedBar: undefined,
  };
}

describe('Stand inline practice bar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPianoPlayer.ready = true;
    mockPianoPlayer.isPlaying = false;
    localStorage.clear();
    // Ensure ResizeObserver gives Stand a non-zero viewport so systems mount
    globalThis.ResizeObserver = class ResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
      }
      observe(target: Element) {
        this.cb([{ target, contentRect: { width: 1200, height: 640 } as DOMRectReadOnly } as ResizeObserverEntry], this);
      }
      unobserve() {}
      disconnect() {}
    };
  });

  it('auditions a selected measure in place without calling listenFrom or close, and passes a11y', async () => {
    mockOpenBook.mockResolvedValue(buildMockBook(false));
    const close = vi.fn();
    const listenFrom = vi.fn();

    const { container, unmount } = render(
      <Stand request={{ mode: 'score', id: 'chopin_op9_2' }} direct close={close} listenFrom={listenFrom} />,
    );

    const practiceBar = await screen.findByRole('region', { name: '练习栏' });
    expect(practiceBar).toBeInTheDocument();

    // Tap "选小节试听" and pick measure 2
    fireEvent.click(screen.getByRole('button', { name: '选小节试听' }));
    const bar2Btn = await screen.findByRole('button', { name: '从第 2 小节试听' });
    fireEvent.click(bar2Btn);

    await waitFor(() => {
      expect(mockPianoPlayer.setTrack).toHaveBeenCalled();
      expect(mockPianoPlayer.play).toHaveBeenCalled();
    });
    expect(listenFrom).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();

    // Tempo control: -5% step button updates tempo to 95% and hot-replaces notes
    fireEvent.click(screen.getByRole('button', { name: '放慢速度' }));
    expect(screen.getByRole('button', { name: /95%/ })).toBeInTheDocument();
    expect(mockPianoPlayer.hotReplaceNotes).toHaveBeenCalled();

    // Hands-separate control: switch to LH and verify ScoreFollowSession receives handMode='lh'
    fireEvent.click(screen.getByRole('button', { name: '左手' }));
    expect(screen.getByRole('button', { name: '左手' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /自动翻谱/ }));
    await waitFor(() => {
      expect(mockFollowConstructor).toHaveBeenCalled();
    });
    expect(mockFollowConstructor.mock.calls[0][0]).toMatchObject({ handMode: 'lh' });

    // Switching hand mode while follow is active updates the running session
    fireEvent.click(screen.getByRole('button', { name: '右手' }));
    expect(mockFollowSetHandMode).toHaveBeenCalledWith('rh');

    // A-B Loop: pick bars 1 and 3 on the score
    fireEvent.click(screen.getByRole('button', { name: 'A-B 循环' }));
    fireEvent.click(await screen.findByRole('button', { name: '设为循环起点 A：第 1 小节' }));
    fireEvent.click(await screen.findByRole('button', { name: '设为循环终点 B：第 3 小节' }));
    expect(screen.getByRole('button', { name: '循环 1–3' })).toBeInTheDocument();
    expect(container.querySelector('.stand-loop-tag-a')).toBeInTheDocument();
    expect(container.querySelector('.stand-loop-tag-b')).toBeInTheDocument();

    // Clear loop
    fireEvent.click(screen.getByRole('button', { name: '清除循环' }));
    expect(container.querySelector('.stand-loop-tag-a')).not.toBeInTheDocument();

    // Metronome and count-in cycle
    fireEvent.click(screen.getByRole('button', { name: '节拍器' }));
    expect(screen.getByRole('button', { name: '节拍器' })).toHaveAttribute('aria-pressed', 'true');
    const countInBtn = screen.getByRole('button', { name: /预备拍/ });
    fireEvent.click(countInBtn);
    expect(countInBtn).toHaveTextContent('1 小节');
    fireEvent.click(countInBtn);
    expect(countInBtn).toHaveTextContent('2 小节');

    await expectNoA11yViolations(container);

    // Unmounting Stand stops playback cleanly
    unmount();
    expect(mockPianoPlayer.stop).toHaveBeenCalled();
  });

  it('shows non-blocking hint when hand assignment is estimated and hides Practice Bar in quiet fullscreen', async () => {
    mockOpenBook.mockResolvedValue(buildMockBook(true));
    const { container } = render(
      <Stand request={{ mode: 'score', id: 'single_track_demo' }} direct close={vi.fn()} listenFrom={vi.fn()} />,
    );

    await screen.findByRole('region', { name: '练习栏' });
    const lhBtn = screen.getByRole('button', { name: '左手' });
    expect(lhBtn).not.toBeDisabled();
    fireEvent.click(lhBtn);
    expect(screen.getByText('按音高估算分声部')).toBeInTheDocument();

    // Enter quiet fullscreen -> Practice Bar is hidden
    const fullscreenBtn = screen.getByRole('button', { name: '全屏看谱' });
    act(() => {
      fireEvent.click(fullscreenBtn);
    });
    expect(container.querySelector('.stand-page')).toHaveAttribute('data-quiet', 'true');
    expect(screen.queryByRole('region', { name: '练习栏' })).not.toBeInTheDocument();
  });
});
