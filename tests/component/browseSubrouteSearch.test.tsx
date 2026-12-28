import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLocale, setLocale } from '@/i18n';
import { indexAlbums, type Album, type AlbumIndex } from '@/components/repertoire/albumIndex';
import { clearEditorialClientCache, type CuratedGuideItem, type CuratedSetSummary } from '@/components/repertoire/editorialCatalog';
import { clearPlaylistClientCache, type CuratedPlaylistSummary } from '@/components/repertoire/playlistCatalog';

const mockUseAlbumIndex = vi.fn();
const mockUseWorks = vi.fn();

vi.mock('@/components/repertoire/albumIndex', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/repertoire/albumIndex')>();
  return {
    ...actual,
    useAlbumIndex: () => mockUseAlbumIndex(),
  };
});

vi.mock('@/components/repertoire/useWorks', () => ({
  useWorks: (args: unknown) => mockUseWorks(args),
}));

import Browse from '@/components/repertoire/Browse';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function buildIndex(): AlbumIndex {
  const albums: Album[] = [
    {
      id: 'chopin-nocturnes-op9',
      composer: 'Chopin',
      name: '肖邦夜曲 Op. 9',
      en: 'Chopin Nocturnes Op. 9',
      tracked: true,
      tracks: [
        {
          name: '降 E 大调夜曲 Op. 9 No. 2',
          en: 'Nocturne in E-flat Major Op. 9 No. 2',
          style: 'Romantic',
          scores: [['chopin_op9_2', '降 E 大调夜曲 Op. 9 No. 2', 'Nocturne in E-flat Major Op. 9 No. 2']],
        },
        {
          name: '降 B 小调夜曲 Op. 9 No. 1',
          en: 'Nocturne in B-flat Minor Op. 9 No. 1',
          style: 'Romantic',
          scores: [['chopin_op9_1', '降 B 小调夜曲 Op. 9 No. 1', 'Nocturne in B-flat Minor Op. 9 No. 1']],
        },
      ],
    },
    {
      id: 'bach-wtc-1',
      composer: 'Bach',
      name: '平均律钢琴曲集第一册',
      en: 'Well-Tempered Clavier Book I',
      tracked: true,
      tracks: [
        {
          name: 'C 大调前奏曲 BWV 846',
          en: 'Prelude in C Major BWV 846',
          style: 'Baroque',
          scores: [['bach_wtc1_prelude1', 'C 大调前奏曲 BWV 846', 'Prelude in C Major BWV 846']],
        },
        {
          name: 'C 大调赋格 BWV 846',
          en: 'Fugue in C Major BWV 846',
          style: 'Baroque',
          scores: [['bach_wtc1_fugue1', 'C 大调赋格 BWV 846', 'Fugue in C Major BWV 846']],
        },
      ],
    },
  ];
  return indexAlbums(albums, {});
}

const CHOPIN_SET: CuratedSetSummary = {
  id: 'chopin-nocturnes',
  kind: 'cycle',
  albumId: 'chopin-nocturnes',
  composer: 'Chopin',
  genre: 'nocturne',
  featured: true,
  sortOrder: 10,
  title: '21 首夜曲全集',
  enTitle: '21 Nocturnes',
  caption: '从 Op. 9 到遗作',
  i18n: { en: { title: '21 Nocturnes', caption: 'From Op. 9 to the posthumous works' } },
  covers: [{ albumId: 'chopin-nocturnes-op9', title: 'Chopin', subtitle: 'Nocturnes' }],
  volumeCount: 1,
  trackCount: 21,
};

const CHOPIN_GUIDE: CuratedGuideItem = {
  id: 'chopin-op9-2-guide',
  scoreId: 'chopin_op9_2',
  composer: 'Chopin',
  albumId: 'chopin-nocturnes-op9',
  position: 1,
  featured: true,
  sortOrder: 10,
  pieceZh: '降 E 大调夜曲 · Op. 9 No. 2',
  pieceEn: 'Nocturne in E-flat Major · Op. 9 No. 2',
  title: '听旋律怎样一次次回来',
  note: '每次回来时右手装饰音都会多出一层花纹。',
  i18n: {
    en: {
      title: 'How a melody returns with new ornaments',
      note: 'Each return adds a fresh layer of right-hand filigree.',
      piece: 'Nocturne in E-flat Major · Op. 9 No. 2',
    },
  },
  cover: { albumId: 'chopin-nocturnes-op9', title: 'Chopin', subtitle: 'Nocturnes Op. 9' },
};

const SLEEP_PLAYLIST: CuratedPlaylistSummary = {
  id: 'midnight-sleep-nocturnes',
  category: 'mood',
  featured: true,
  sortOrder: 10,
  title: '深夜助眠与夜曲',
  tagline: '温柔缓慢的夜色钢琴',
  accent: '#275680',
  i18n: {
    en: {
      title: 'Midnight Sleep & Nocturnes',
      tagline: 'Gentle late-night piano for rest',
    },
  },
  trackCount: 18,
  estimatedMinutes: 64,
  composerCount: 6,
  covers: [{ albumId: 'chopin-nocturnes-op9', title: 'Chopin', subtitle: 'Nocturnes' }],
};

describe('Browse sub-route in-place filtering and global playlist/guide search', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    await loadLocale('en');
    setLocale('en');
    sessionStorage.clear();
    clearEditorialClientCache();
    clearPlaylistClientCache();
    mockUseAlbumIndex.mockReset();
    mockUseAlbumIndex.mockReturnValue({ index: buildIndex(), failed: false, retry: vi.fn() });
    mockUseWorks.mockReset();
    mockUseWorks.mockReturnValue({ result: { rows: [], total: 0, error: '' }, restart: vi.fn() });
    window.history.replaceState(null, '', '/browse');
  });

  afterEach(async () => {
    await setLocale('zh-CN');
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('filters /browse/sets in place while preserving heading, back link, filters, and scope link', async () => {
    const user = userEvent.setup();
    const clearSearch = vi.fn();
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/catalog/sets?q=Chopin') {
        return Promise.resolve(jsonResponse({ items: [CHOPIN_SET], total: 24, filteredTotal: 1, source: 'd1' }));
      }
      return Promise.reject(new Error('unexpected url: ' + url));
    });
    globalThis.fetch = fetchMock as typeof fetch;
    window.history.replaceState(null, '', '/browse/sets?q=Chopin');

    const { container } = render(
      <Browse pathname="/browse/sets" search="Chopin" clearSearch={clearSearch} openScore={vi.fn()} />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Complete sets' })).toBeInTheDocument();
    expect(container.querySelector('.set-back')).toBeInTheDocument();
    expect(container.querySelector('#browse-filters')).toBeInTheDocument();
    expect(container.querySelector('.browse-results')).toBeNull();

    await waitFor(() => {
      expect(container.querySelectorAll('[data-curated-set]')).toHaveLength(1);
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/sets?q=Chopin');

    // Complete albums list is filtered to Chopin only (Bach WTC is excluded)
    expect(container.querySelector('#set-chopin-nocturnes-op9')).toBeInTheDocument();
    expect(container.querySelector('#set-bach-wtc-1')).toBeNull();

    // Scope link points to /browse?q=Chopin and Clear search calls clearSearch
    const scopeLink = screen.getByRole('link', { name: /Search all Library for “Chopin”/ });
    expect(scopeLink).toHaveAttribute('href', '/browse?q=Chopin');

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(clearSearch).toHaveBeenCalledTimes(1);
  });

  it('filters /browse/themes in place and shows scoped empty state with Clear search when 0 guides match', async () => {
    const user = userEvent.setup();
    const clearSearch = vi.fn();
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/catalog/guides?q=Chopin') {
        return Promise.resolve(jsonResponse({ items: [CHOPIN_GUIDE], total: 20, filteredTotal: 1, source: 'd1' }));
      }
      if (url === '/api/catalog/guides?q=zzzz') {
        return Promise.resolve(jsonResponse({ items: [], total: 20, filteredTotal: 0, source: 'd1' }));
      }
      return Promise.reject(new Error('unexpected url: ' + url));
    }) as typeof fetch;
    window.history.replaceState(null, '', '/browse/themes?q=Chopin');

    const { container, rerender } = render(
      <Browse pathname="/browse/themes" search="Chopin" clearSearch={clearSearch} openScore={vi.fn()} />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Listening guides' })).toBeInTheDocument();
    expect(container.querySelector('.set-back')).toBeInTheDocument();
    await waitFor(() => {
      expect(container.querySelectorAll('[data-curated-guide]')).toHaveLength(1);
    });
    expect(screen.getByRole('link', { name: /Search all Library for “Chopin”/ })).toHaveAttribute(
      'href',
      '/browse?q=Chopin',
    );

    rerender(
      <Browse pathname="/browse/themes" search="zzzz" clearSearch={clearSearch} openScore={vi.fn()} />,
    );
    await waitFor(() => {
      expect(container.querySelectorAll('[data-curated-guide]')).toHaveLength(0);
    });
    expect(screen.getByText('No playable pieces found')).toBeInTheDocument();
    const clearButtons = screen.getAllByRole('button', { name: 'Clear search' });
    expect(clearButtons.length).toBeGreaterThanOrEqual(1);
    await user.click(clearButtons[clearButtons.length - 1]);
    expect(clearSearch).toHaveBeenCalledTimes(1);
  });

  it('filters piece lists in place on /browse/all, /browse/genre/*, and /browse/period/* with scope link', () => {
    const clearSearch = vi.fn();
    window.history.replaceState(null, '', '/browse/all?q=Bach');

    const { container, rerender } = render(
      <Browse pathname="/browse/all" search="Bach" clearSearch={clearSearch} openScore={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'All pieces' })).toBeInTheDocument();
    expect(container.querySelectorAll('.browse-row[data-piece="bach_wtc1_prelude1"]')).toHaveLength(1);
    expect(container.querySelector('.browse-row[data-piece="chopin_op9_2"]')).toBeNull();
    expect(screen.getByRole('link', { name: /Search all Library for “Bach”/ })).toHaveAttribute(
      'href',
      '/browse?q=Bach',
    );

    // Genre sub-route with collapsed filters still renders scope link and filters in place
    window.history.replaceState(null, '', '/browse/genre/nocturne?q=Op.+9');
    rerender(
      <Browse pathname="/browse/genre/nocturne" search="Op. 9" clearSearch={clearSearch} openScore={vi.fn()} />,
    );
    expect(container.querySelector('.browse-results')).toBeNull();
    expect(container.querySelectorAll('.browse-row[data-piece]').length).toBe(2);
    expect(screen.getByRole('link', { name: /Search all Library for “Op\. 9”/ })).toHaveAttribute(
      'href',
      '/browse?q=Op.+9',
    );
  });

  it('renders Curated Playlists on /browse?q=sleep and hides the No playable pieces found notice', async () => {
    const openScore = vi.fn();
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/catalog/playlists?q=sleep') {
        return Promise.resolve(
          jsonResponse({
            items: [SLEEP_PLAYLIST],
            total: 64,
            filteredTotal: 1,
            categories: [{ id: 'mood', count: 16 }],
            uniqueTracks: 18,
            source: 'd1',
          }),
        );
      }
      if (url === '/api/catalog/playlists/midnight-sleep-nocturnes') {
        return Promise.resolve(
          jsonResponse({
            ...SLEEP_PLAYLIST,
            description: 'Sleep',
            tracks: [
              {
                id: 'chopin_op9_2',
                composer: 'Chopin',
                titleZh: '降 E 大调夜曲',
                titleEn: 'Nocturne Op. 9 No. 2',
              },
            ],
          }),
        );
      }
      if (url === '/api/catalog/guides?q=sleep') {
        return Promise.resolve(jsonResponse({ items: [], total: 20, filteredTotal: 0, source: 'd1' }));
      }
      return Promise.reject(new Error('unexpected url: ' + url));
    }) as typeof fetch;

    render(<Browse pathname="/browse" search="sleep" clearSearch={vi.fn()} openScore={openScore} />);

    await waitFor(() => {
      expect(screen.getByText('Midnight Sleep & Nocturnes')).toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { name: 'Curated Playlists' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Midnight Sleep & Nocturnes/ })).toHaveAttribute(
      'href',
      '/playlists/midnight-sleep-nocturnes',
    );
    expect(screen.queryByText('No playable pieces found')).not.toBeInTheDocument();
    expect(screen.getByText(/1 playlists/)).toBeInTheDocument();

    // Direct play button works
    fireEvent.click(screen.getByRole('button', { name: /Play.*Midnight Sleep & Nocturnes/ }));
    await waitFor(() => {
      expect(openScore).toHaveBeenCalledWith('chopin_op9_2', true, expect.anything());
    });
  });

  it('shows inline section-level retry alerts when playlist or guide API fails without blocking local results', async () => {
    const user = userEvent.setup();
    let failPlaylists = true;
    let failGuides = true;
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/catalog/playlists?q=Chopin') {
        if (failPlaylists) {
          failPlaylists = false;
          return Promise.reject(new Error('playlists failed'));
        }
        return Promise.resolve(
          jsonResponse({
            items: [SLEEP_PLAYLIST],
            total: 64,
            filteredTotal: 1,
            categories: [],
            uniqueTracks: 18,
            source: 'd1',
          }),
        );
      }
      if (url === '/api/catalog/guides?q=Chopin') {
        if (failGuides) {
          failGuides = false;
          return Promise.reject(new Error('guides failed'));
        }
        return Promise.resolve(
          jsonResponse({ items: [CHOPIN_GUIDE], total: 20, filteredTotal: 1, source: 'd1' }),
        );
      }
      return Promise.reject(new Error('unexpected url: ' + url));
    }) as typeof fetch;

    const { container } = render(
      <Browse pathname="/browse" search="Chopin" clearSearch={vi.fn()} openScore={vi.fn()} />,
    );

    // Local Chopin results render immediately even while remote playlist/guide calls fail
    expect(container.querySelectorAll('.browse-row[data-piece]').length).toBeGreaterThan(0);

    await waitFor(() => {
      expect(screen.getByText('Could not load playlists.')).toBeInTheDocument();
      expect(screen.getByText('Failed to load listening guides.')).toBeInTheDocument();
    });

    // Retry both sections
    const retryButtons = screen.getAllByRole('button', { name: 'Retry' });
    expect(retryButtons).toHaveLength(2);
    await user.click(retryButtons[0]);
    await user.click(retryButtons[1]);

    await waitFor(() => {
      expect(screen.getByText('Midnight Sleep & Nocturnes')).toBeInTheDocument();
      expect(container.querySelector('[data-curated-guide="chopin-op9-2-guide"]')).toBeInTheDocument();
    });
    expect(
      container.querySelector('#theme-chopin_op9_2')?.getAttribute('href'),
    ).toBe('/albums/chopin-nocturnes-op9?track=1');
  });

  it('debounces remote playlist and guide search requests by 150ms on query changes', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/catalog/playlists')) {
        return Promise.resolve(
          jsonResponse({ items: [], total: 64, filteredTotal: 0, categories: [], uniqueTracks: 0 }),
        );
      }
      if (url.startsWith('/api/catalog/guides')) {
        return Promise.resolve(jsonResponse({ items: [], total: 20, filteredTotal: 0 }));
      }
      return Promise.reject(new Error('unexpected url: ' + url));
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const { rerender } = render(
      <Browse pathname="/browse" search="s" clearSearch={vi.fn()} openScore={vi.fn()} />,
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    fetchMock.mockClear();

    // Rapid typing within 150ms should not fire intermediate fetches
    rerender(<Browse pathname="/browse" search="sl" clearSearch={vi.fn()} openScore={vi.fn()} />);
    act(() => { vi.advanceTimersByTime(50); });
    rerender(<Browse pathname="/browse" search="sle" clearSearch={vi.fn()} openScore={vi.fn()} />);
    act(() => { vi.advanceTimersByTime(50); });
    rerender(<Browse pathname="/browse" search="sleep" clearSearch={vi.fn()} openScore={vi.fn()} />);
    act(() => { vi.advanceTimersByTime(100); });
    expect(fetchMock).not.toHaveBeenCalled();

    // After 150ms from last keystroke, fires once for "sleep"
    await act(async () => { vi.advanceTimersByTime(60); });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/playlists?q=sleep');
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/guides?q=sleep');
  });
});
