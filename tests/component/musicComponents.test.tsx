import { Midi } from '@tonejs/midi';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouteSkeleton, type RouteSkeletonVariant } from '@/components/RouteSkeleton';
import { BarTurnControl } from '@/components/music/BarTurnControl';
import { KeyName, Signature, staffDegree } from '@/components/music/KeySignature';
import { PieceHeading } from '@/components/music/PieceHeading';
import Stand from '@/components/music/Stand';
import {
  bookmarksKey,
  clampMeasureNumber,
  loadStandBookmarks,
  saveStandBookmarks,
  type Book,
} from '@/components/music/standBook';
import { StandLink } from '@/components/music/StandLink';
import { Discover } from '@/components/records/Collection';
import DiscoverShowcase from '@/components/records/DiscoverShowcase';
import { RecordHeader } from '@/components/records/RecordHeader';
import { clearEditorialClientCache } from '@/components/repertoire/editorialCatalog';
import { setLocale } from '@/i18n';
import { expectNoA11yViolations } from '../helpers/a11y';

const mockOpenBook = vi.fn();
const openBookMock = mockOpenBook;
vi.mock('@/components/music/standBook', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/music/standBook')>();
  return {
    ...actual,
    openBook: (...args: unknown[]) => mockOpenBook(...args),
  };
});

let latestFollowOptions: {
  onUpdate?: (est: Record<string, unknown>, decision: { action: string }) => void;
} | null = null;
vi.mock('@/engine/scoreFollow/client', () => ({
  ScoreFollowSession: class MockScoreFollowSession {
    constructor(opts: typeof latestFollowOptions) {
      latestFollowOptions = opts;
    }
    async start() {
      latestFollowOptions?.onUpdate?.(
        {
          measureNumber: 1,
          rowIndex: 0,
          timelineIndex: 0,
          confidence: 0.9,
          listeningActive: true,
          level: 0.5,
          timeSec: 1.0,
          barProgress: 0.4,
        },
        { action: 'none' },
      );
    }
    async stop() {}
    updateLayout() {}
    reanchor() {}
    async resumeAudio() {
      return true;
    }
  },
}));
const mockLoadAlbumIndex = vi.fn();
vi.mock('@/components/repertoire/albumIndex', () => ({
  loadAlbumIndex: () => mockLoadAlbumIndex(),
}));

const mockPiecesFor = vi.fn();
vi.mock('@/components/repertoire/browseIndex', () => ({
  piecesFor: (...args: unknown[]) => mockPiecesFor(...args),
}));

(globalThis as Record<string, unknown>).__CATALOGUE_TOTALS__ = [1200, 800, 60];

afterEach(() => {
  clearEditorialClientCache();
  mockLoadAlbumIndex.mockReset();
  mockPiecesFor.mockReset();
  mockOpenBook.mockReset();
  latestFollowOptions = null;
  localStorage.removeItem('opuslin.stand.theme');
  localStorage.removeItem('opuslin.stand.half');
  localStorage.removeItem('opuslin.stand.large');
});

describe('KeySignature & KeyName', () => {
  it('wraps flat and sharp accidentals in dedicated typographic spans', () => {
    const { container } = render(<KeyName text="E♭ major / F♯ minor" />);
    const accs = container.querySelectorAll('.key-acc');
    expect(accs).toHaveLength(2);
    expect(accs[0].textContent).toBe('♭');
    expect(accs[1].textContent).toBe('♯');
  });

  it('renders exact sharp/flat count and tonic triad highlight on treble staff SVG', () => {
    const eMajor = { delta: 4, steps: 2, semitones: 4, key: 4, minor: false, tonic: 'E', known: true };
    expect(staffDegree(eMajor)).toBe(2);

    const { container } = render(<Signature by={eMajor} highlight="mode" thirdChanged />);
    const svg = container.querySelector('svg.key-staff');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    // 1 treble clef + 4 sharp glyphs = 5 <text> elements
    expect(svg?.querySelectorAll('text')).toHaveLength(5);
    // Tonic triad has 3 notehead paths inside <g>; third notehead (index 1) highlighted in var(--red)
    const noteheads = svg?.querySelectorAll('g > path[fill-rule="evenodd"]');
    expect(noteheads).toHaveLength(3);
    expect(noteheads?.[1]).toHaveAttribute('fill', 'var(--red)');
    expect(noteheads?.[0]).toHaveAttribute('fill', 'var(--ink)');
  });
});

describe('PieceHeading', () => {
  it('splits primary title and subtitle on " · ", displays artist byline, and passes a11y checks', async () => {
    const { container } = render(
      <main>
        <PieceHeading
          cover={1}
          artist="Frédéric Chopin"
          title="降E大调夜曲 · Op. 9 No. 2"
        />
      </main>,
    );

    expect(screen.getByRole('heading', { level: 1, name: '降E大调夜曲' })).toBeInTheDocument();
    expect(screen.getByText('Op. 9 No. 2')).toBeInTheDocument();
    expect(screen.getByText('Frédéric Chopin')).toBeInTheDocument();

    await expectNoA11yViolations(container);
  });
});

describe('StandLink', () => {
  it('exposes aria-label when showLabel is true with or without a piece name', async () => {
    const { container } = render(
      <main>
        <StandLink id="clair_de_lune" name="月光" showLabel />
        <StandLink id="clair_de_lune" showLabel />
      </main>,
    );

    const links = container.querySelectorAll('a.stand-link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('aria-label', '在谱架打开《月光》');
    expect(links[0]).toHaveAttribute('title', '在谱架打开《月光》');
    expect(links[0].querySelector('.sr-only')?.textContent?.trim()).toBe('月光');

    expect(links[1]).toHaveAttribute('aria-label', '谱架');
    expect(links[1]).toHaveAttribute('title', '谱架');
    expect(links[1].querySelector('.sr-only')).toBeNull();

    await expectNoA11yViolations(container);
  });
});

describe('RouteSkeleton', () => {
  it('renders role="progressbar", aria-busy="true", accessible label, and passes a11y across all variants', async () => {
    const variants: RouteSkeletonVariant[] = ['catalog', 'detail', 'workspace', 'stand'];
    for (const variant of variants) {
      const { container, unmount } = render(
        <main>
          <RouteSkeleton variant={variant} label={`Loading ${variant}…`} />
        </main>,
      );

      const bar = screen.getByRole('progressbar', { name: `Loading ${variant}…` });
      expect(bar).toHaveAttribute('aria-busy', 'true');
      expect(bar).toHaveAttribute('data-slot', 'route-skeleton');
      expect(bar).toHaveAttribute('data-variant', variant);

      await expectNoA11yViolations(container);
      unmount();
    }
  });
});

describe('Discover & DiscoverShowcase retry alerts', () => {
  it('Discover shows a dismissible retry alert when startRandomLibrary fails and retries cleanly', async () => {
    const user = userEvent.setup();
    const openScore = vi.fn();
    mockLoadAlbumIndex
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ fakeIndex: true });
    mockPiecesFor.mockReturnValue({
      pieces: [{ id: 'chopin_op9_2', name: '夜曲', composer: 'Chopin' }],
    });

    render(<Discover search="" openScore={openScore} />);

    const roamBtn = screen.getByRole('button', { name: /全库随心听/ });
    await user.click(roamBtn);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('作品目录加载失败。');

    const retryBtn = screen.getByRole('button', { name: '重试' });
    await user.click(retryBtn);

    await waitFor(() => {
      expect(openScore).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('DiscoverShowcase retries failed cycles and random library loads and supports dismissing alerts', async () => {
    const user = userEvent.setup();
    const openScore = vi.fn();
    const cycleAlbum = {
      id: 'chopin-nocturnes',
      daCapo: false,
      tracks: [{ scores: [['chopin_op9_2', 'Nocturne Op. 9 No. 2']] }],
    };

    mockLoadAlbumIndex
      .mockRejectedValueOnce(new Error('cycle failed'))
      .mockResolvedValueOnce({ cycles: new Map([['chopin-nocturnes', cycleAlbum]]) })
      .mockRejectedValueOnce(new Error('roam failed'));

    render(<DiscoverShowcase openScore={openScore} importScore={vi.fn()} pipelineBusy={false} />);

    const cycleBtn = screen.getAllByRole('button', { name: /^播放整套《/ })[0];
    await user.click(cycleBtn);

    const cycleAlert = await screen.findByRole('alert');
    expect(cycleAlert).toHaveTextContent('作品集加载失败。');

    await user.click(screen.getByRole('button', { name: '重试' }));
    await waitFor(() => {
      expect(openScore).toHaveBeenCalledWith(
        'chopin_op9_2',
        true,
        expect.objectContaining({ albumId: 'chopin-nocturnes' }),
      );
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '随机听全库' }));
    const roamAlert = await screen.findByRole('alert');
    expect(roamAlert).toHaveTextContent('作品目录加载失败。');

    await user.click(screen.getByRole('button', { name: '关闭' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('RecordHeader IME composition gating', () => {
  it('blocks partial Pinyin queries during composition, commits on compositionEnd, and syncs resets', () => {
    const setQuery = vi.fn();
    const resetSearch = vi.fn();
    const { rerender } = render(
      <RecordHeader
        page="browse"
        detail={false}
        query=""
        setQuery={setQuery}
        resetSearch={resetSearch}
        importScore={vi.fn()}
        pipelineBusy={false}
        online
        hasAccount={false}
      />,
    );

    const input = screen.getByRole('textbox');
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "tan'x" } });
    fireEvent.change(input, { target: { value: '谈心' } });
    expect(setQuery).not.toHaveBeenCalled();

    fireEvent.compositionEnd(input, { target: { value: '谈心' } });
    expect(setQuery).toHaveBeenCalledTimes(1);
    expect(setQuery).toHaveBeenCalledWith('谈心');

    // Syncing query prop clear resets local draft
    rerender(
      <RecordHeader
        page="browse"
        detail={false}
        query="谈心"
        setQuery={setQuery}
        resetSearch={resetSearch}
        importScore={vi.fn()}
        pipelineBusy={false}
        online
        hasAccount={false}
      />,
    );
    rerender(
      <RecordHeader
        page="browse"
        detail={false}
        query=""
        setQuery={setQuery}
        resetSearch={resetSearch}
        importScore={vi.fn()}
        pipelineBusy={false}
        online
        hasAccount={false}
      />,
    );
    expect(input).toHaveValue('');

    // Escape clears draft and live query
    fireEvent.change(input, { target: { value: 'chopin' } });
    expect(input).toHaveValue('chopin');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('');
    expect(setQuery).toHaveBeenLastCalledWith('');
  });
});

function createMockStandBook() {
  const row = { page: 0, left: 0, right: 100, top: 0, bottom: 20 };
  const measure1 = { number: 1, row: 0, left: 4, right: 48, moment: 0, end: 1, anchors: [] };
  const measure2 = { number: 2, row: 0, left: 48, right: 96, moment: 1, end: 2, anchors: [] };
  const times = new Map([
    [measure1, { bar: measure1, start: 0, end: 1, scoreStart: 0, scoreEnd: 1 }],
    [measure2, { bar: measure2, start: 1, end: 2, scoreStart: 1, scoreEnd: 2 }],
  ]);
  const midi = new Midi();
  const track = midi.addTrack();
  track.addNote({ midi: 60, time: 0, duration: 2 });
  return {
    title: '月光',
    credit: 'Claude Debussy · L. 75',
    score: {
      pages: [{ box: [0, 0, 100, 140] }],
      rows: [row],
      measures: [measure1, measure2],
    },
    rows: [{ row, index: 0, measures: [measure1, measure2], ratio: 0.22 }],
    pages: ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"></svg>'],
    anchor: 1,
    times,
    play: undefined,
    midi,
    ornaments: [],
    rawAnnotations: [],
    composer: 'Claude Debussy',
    notes: [],
    pausedBar: measure1,
  };
}

describe('Stand appearance toggle & dark/sepia themes', () => {
  const OriginalResizeObserver = globalThis.ResizeObserver;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  afterEach(() => {
    globalThis.ResizeObserver = OriginalResizeObserver;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  function stubRackResizeObserver() {
    URL.createObjectURL = vi.fn(() => 'blob:mock-score');
    URL.revokeObjectURL = vi.fn();
    globalThis.ResizeObserver = class MockResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
      }
      observe(target: Element) {
        this.cb(
          [{ target, contentRect: { width: 960, height: 640 } } as ResizeObserverEntry],
          this as unknown as ResizeObserver,
        );
      }
      unobserve() {}
      disconnect() {}
    };
  }

  it('defaults to Paper mode, cycles Paper -> Dark -> Sepia -> Paper via button click and d/D keys, and persists to localStorage', async () => {
    stubRackResizeObserver();
    mockOpenBook.mockResolvedValue(createMockStandBook());
    const user = userEvent.setup();

    const { container } = render(
      <Stand
        request={{ mode: 'score', id: 'clair_de_lune' }}
        direct
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    const stand = container.querySelector('.stand');
    expect(stand).toHaveAttribute('data-theme', 'paper');

    const themeBtn = await screen.findByRole('button', { name: /谱面外观：纸张/ });
    expect(themeBtn).toHaveAttribute('aria-pressed', 'false');

    // Click cycles Paper -> Dark -> Sepia -> Paper
    await user.click(themeBtn);
    expect(stand).toHaveAttribute('data-theme', 'dark');
    expect(themeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(themeBtn).toHaveAttribute('aria-label', expect.stringContaining('深色'));
    expect(localStorage.getItem('opuslin.stand.theme')).toBe('dark');

    await user.click(themeBtn);
    expect(stand).toHaveAttribute('data-theme', 'sepia');
    expect(themeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(themeBtn).toHaveAttribute('aria-label', expect.stringContaining('暖色'));
    expect(localStorage.getItem('opuslin.stand.theme')).toBe('sepia');

    await user.click(themeBtn);
    expect(stand).toHaveAttribute('data-theme', 'paper');
    expect(themeBtn).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem('opuslin.stand.theme')).toBe('paper');

    // Keyboard shortcut 'd' and 'D' cycle themes
    fireEvent.keyDown(window, { key: 'd' });
    expect(stand).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('opuslin.stand.theme')).toBe('dark');

    fireEvent.keyDown(window, { key: 'D', shiftKey: true });
    expect(stand).toHaveAttribute('data-theme', 'sepia');
    expect(localStorage.getItem('opuslin.stand.theme')).toBe('sepia');
  });

  it('restores saved theme from localStorage and falls back to paper for invalid values', async () => {
    stubRackResizeObserver();
    mockOpenBook.mockResolvedValue(createMockStandBook());

    localStorage.setItem('opuslin.stand.theme', 'sepia');
    const { container, unmount } = render(
      <Stand
        request={{ mode: 'score', id: 'clair_de_lune' }}
        direct
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );
    expect(container.querySelector('.stand')).toHaveAttribute('data-theme', 'sepia');
    unmount();

    localStorage.setItem('opuslin.stand.theme', 'neon-invalid');
    const { container: fallbackContainer } = render(
      <Stand
        request={{ mode: 'score', id: 'clair_de_lune' }}
        direct
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );
    expect(fallbackContainer.querySelector('.stand')).toHaveAttribute('data-theme', 'paper');
  });

  it('keeps .stand-cue and .stand-follow-bar as direct uninverted siblings of <svg> inside .stand-system in dark mode', async () => {
    stubRackResizeObserver();
    mockOpenBook.mockResolvedValue(createMockStandBook());
    localStorage.setItem('opuslin.stand.theme', 'dark');
    const user = userEvent.setup();

    const { container } = render(
      <Stand
        request={{ mode: 'score', id: 'clair_de_lune' }}
        direct
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    await screen.findByRole('button', { name: /谱面外观：深色/ });

    // Pause cue renders as a direct sibling of <svg> inside .stand-system (not nested inside <svg>)
    const system = container.querySelector('.stand-system');
    expect(system).not.toBeNull();
    const svg = system!.querySelector(':scope > svg');
    const cue = system!.querySelector(':scope > .stand-cue');
    expect(svg).not.toBeNull();
    expect(cue).not.toBeNull();
    expect(svg!.contains(cue)).toBe(false);

    // Start live score following and verify .stand-follow-bar is also an uninverted sibling of <svg>
    const followBtn = screen.getByRole('button', { name: /自动翻谱/ });
    await user.click(followBtn);

    await waitFor(() => {
      const followBar = container.querySelector('.stand-system > .stand-follow-bar');
      expect(followBar).not.toBeNull();
      expect(container.querySelector('.stand-system > svg')?.contains(followBar!)).toBe(false);
    });
  });
});

function createSyntheticStandBook(measureNumbers: number[] = [1, 2, 3, 4, 5, 6]): Book {
  const rows = measureNumbers.map((num, i) => {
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
      number: num,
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
  return {
    score: {
      rows: rows.map((r) => r.row),
      measures: rows.flatMap((r) => r.measures),
      repeats: '',
      pages: [{ box: [0, 0, 100, rows.length * 20] }],
    },
    rows,
    pages: ['<svg></svg>'],
    anchor: measureNumbers[0] ?? 1,
    times: new Map(),
    title: 'Test Nocturne',
    credit: 'F. Chopin',
    play: undefined,
    midi: { duration: 60 } as Book['midi'],
    pausedBar: undefined,
    ornaments: [],
    rawAnnotations: [],
    composer: undefined,
    notes: [],
  };
}

describe('standBook helpers', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('clamps measure numbers across bounds and gaps', () => {
    const measures = [{ number: 1 }, { number: 2 }, { number: 5 }, { number: 10 }];
    expect(clampMeasureNumber(measures, 1)).toBe(1);
    expect(clampMeasureNumber(measures, -4)).toBe(1);
    expect(clampMeasureNumber(measures, 99)).toBe(10);
    expect(clampMeasureNumber(measures, 4)).toBe(5);
    expect(clampMeasureNumber(measures, 3)).toBe(2);
    expect(clampMeasureNumber([], 5)).toBeUndefined();
  });

  it('persists bookmarks per score id and degrades gracefully when storage throws or id is empty', () => {
    expect(bookmarksKey('chopin_op9_2')).toBe('opuslin.stand.bookmarks.chopin_op9_2');

    saveStandBookmarks('chopin_op9_2', [
      { id: 'b2', bar: 17, label: 'Coda' },
      { id: 'b1', bar: 1, label: 'Theme A' },
    ]);
    expect(loadStandBookmarks('chopin_op9_2')).toEqual([
      { id: 'b1', bar: 1, label: 'Theme A' },
      { id: 'b2', bar: 17, label: 'Coda' },
    ]);

    saveStandBookmarks('', [{ id: 'b3', bar: 3, label: '' }]);
    expect(loadStandBookmarks('')).toEqual([]);

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(loadStandBookmarks('chopin_op9_2')).toEqual([]);
    expect(() => saveStandBookmarks('chopin_op9_2', [{ id: 'b1', bar: 1, label: '' }])).not.toThrow();
  });
});

describe('Stand navigation popover and bookmarks', () => {
  beforeEach(() => {
    setLocale('zh-CN');
    localStorage.clear();
    openBookMock.mockReset();
    openBookMock.mockResolvedValue(createSyntheticStandBook([1, 2, 5, 6, 9, 10]));
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  async function renderStand(id = 'chopin_op9_2', close = vi.fn()) {
    const view = render(
      <Stand
        request={{ mode: 'score', id }}
        direct={true}
        close={close}
        listenFrom={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(view.container.querySelector('.stand-page')).not.toBeNull();
    });
    return { ...view, close };
  }

  it('scrubs pages, jumps to clamped measures, ignores Stand keys while open, and dismisses on Escape', async () => {
    const user = userEvent.setup();
    const { container, close } = await renderStand();

    const trigger = container.querySelector<HTMLButtonElement>('.stand-page-trigger')!;
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelector('.stand-progress b')?.textContent?.trim()).toBe('1 / 3');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const dialog = screen.getByRole('dialog', { name: '跳转页码或小节' });
    expect(dialog).toBeInTheDocument();

    // Scrub slider to page 3
    const slider = screen.getByRole('slider', { name: '页码滑块' });
    fireEvent.change(slider, { target: { value: '3' } });
    expect(container.querySelector('.stand-progress b')?.textContent?.trim()).toBe('3 / 3');
    expect(dialog).toHaveTextContent('第 3 / 3 页 · 第 9–10 小节');

    // Navigation keys do not turn pages while popover is open
    fireEvent.keyDown(window, { key: 'Home', code: 'Home' });
    expect(container.querySelector('.stand-progress b')?.textContent?.trim()).toBe('3 / 3');

    // Escape closes popover without closing Stand
    fireEvent.keyDown(dialog, { key: 'Escape', code: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '跳转页码或小节' })).not.toBeInTheDocument();
    expect(close).not.toHaveBeenCalled();

    // G shortcut opens popover and focuses the measure input
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', code: 'KeyG', bubbles: true, cancelable: true }));
    });
    const measureInput = screen.getByRole('spinbutton', { name: '跳至小节' });
    expect(document.activeElement).toBe(measureInput);

    // Entering a measure in a gap (4 -> clamps to 5, on page 2) jumps and closes popover
    fireEvent.change(measureInput, { target: { value: '4' } });
    await user.click(screen.getByRole('button', { name: '跳转' }));
    expect(container.querySelector('.stand-progress b')?.textContent?.trim()).toBe('2 / 3');
    expect(screen.queryByRole('dialog', { name: '跳转页码或小节' })).not.toBeInTheDocument();

    // Entering a measure above max clamps to last measure (page 3)
    await user.click(trigger);
    fireEvent.change(screen.getByRole('spinbutton', { name: '跳至小节' }), { target: { value: '999' } });
    await user.click(screen.getByRole('button', { name: '跳转' }));
    expect(container.querySelector('.stand-progress b')?.textContent?.trim()).toBe('3 / 3');
  });

  it('adds, persists, jumps to, and deletes per-score bookmarks and dismisses on outside rack tap', async () => {
    const user = userEvent.setup();
    const { container } = await renderStand('bookmark_piece');

    const trigger = container.querySelector<HTMLButtonElement>('.stand-page-trigger')!;
    await user.click(trigger);

    // Bookmark current bar (bar 1)
    await user.click(screen.getByRole('button', { name: /收藏第 1 小节/ }));
    expect(screen.getByRole('button', { name: '第 1 小节' })).toBeInTheDocument();
    expect(loadStandBookmarks('bookmark_piece')).toHaveLength(1);

    // Jump to page 3, then use bookmark to return to bar 1 (page 1)
    fireEvent.change(screen.getByRole('slider', { name: '页码滑块' }), { target: { value: '3' } });
    expect(container.querySelector('.stand-progress b')?.textContent?.trim()).toBe('3 / 3');

    await user.click(screen.getByRole('button', { name: '第 1 小节' }));
    expect(container.querySelector('.stand-progress b')?.textContent?.trim()).toBe('1 / 3');

    // Reopen, delete bookmark, and verify localStorage is updated
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: '删除第 1 小节书签' }));
    expect(screen.getByText('暂无书签')).toBeInTheDocument();
    expect(loadStandBookmarks('bookmark_piece')).toEqual([]);

    // Outside pointer tap on stand-rack dismisses popover
    const rack = container.querySelector('.stand-rack')!;
    fireEvent.pointerDown(rack, { pointerId: 1, isPrimary: true, clientX: 50, clientY: 50, button: 0 });
    fireEvent.pointerUp(rack, { pointerId: 1, isPrimary: true, clientX: 50, clientY: 50, button: 0 });
    expect(screen.queryByRole('dialog', { name: '跳转页码或小节' })).not.toBeInTheDocument();
  });
});

describe('BarTurnControl inline bar jump', () => {
  const bars = [
    { start: 0 },
    { start: 2 },
    { start: 4 },
    { start: 6 },
    { start: 8 },
  ];

  it('switches to numeric input on click, seeks clamped bar on Enter and blur, and cancels on Escape', async () => {
    setLocale('zh-CN');
    const user = userEvent.setup();
    let currentTime = 0;
    const onSeek = vi.fn((time: number) => {
      currentTime = time;
    });

    render(
      <BarTurnControl
        bars={bars}
        getTime={() => currentTime}
        onSeek={onSeek}
        playing={false}
      />,
    );

    // Click counter to enter edit mode and jump to bar 4 on Enter
    const counterBtn = screen.getByRole('button', { name: /1 \/ 5/ });
    await user.click(counterBtn);

    const input = screen.getByRole('spinbutton', { name: '跳至小节' });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue(1);

    fireEvent.change(input, { target: { value: '4' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek).toHaveBeenCalledWith(6);
    expect(screen.queryByRole('spinbutton', { name: '跳至小节' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /4 \/ 5/ })).toBeInTheDocument();

    // Clamp out-of-range high value on blur
    await user.click(screen.getByRole('button', { name: /4 \/ 5/ }));
    const blurInput = screen.getByRole('spinbutton', { name: '跳至小节' });
    fireEvent.change(blurInput, { target: { value: '99' } });
    fireEvent.blur(blurInput);
    expect(onSeek).toHaveBeenCalledTimes(2);
    expect(onSeek).toHaveBeenLastCalledWith(8);
    expect(screen.getByRole('button', { name: /5 \/ 5/ })).toBeInTheDocument();

    // Cancel on Escape without calling onSeek
    await user.click(screen.getByRole('button', { name: /5 \/ 5/ }));
    const cancelInput = screen.getByRole('spinbutton', { name: '跳至小节' });
    fireEvent.change(cancelInput, { target: { value: '2' } });
    fireEvent.keyDown(cancelInput, { key: 'Escape', code: 'Escape' });
    expect(onSeek).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('spinbutton', { name: '跳至小节' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /5 \/ 5/ })).toBeInTheDocument();
  });
});
