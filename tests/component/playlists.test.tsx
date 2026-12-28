import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@/i18n';
import {
  clearPlaylistClientCache,
  type CuratedPlaylist,
  type CuratedPlaylistListResponse,
} from '@/components/repertoire/playlistCatalog';
import showcase from '../../catalog/works/discover-showcase.json';

const mockUseAlbumIndex = vi.fn();

vi.mock('@/components/repertoire/albumIndex', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/repertoire/albumIndex')>();
  return {
    ...actual,
    useAlbumIndex: () => mockUseAlbumIndex(),
  };
});

import Playlists from '@/components/repertoire/Playlists';
import Browse from '@/components/repertoire/Browse';
import DiscoverShowcase from '@/components/records/DiscoverShowcase';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function makeListResponse(
  items = showcase.playlists.slice(0, 3),
): CuratedPlaylistListResponse {
  return {
    items: items as unknown as CuratedPlaylistListResponse['items'],
    total: 10,
    filteredTotal: items.length,
    categories: [
      { id: 'essentials', count: 4 },
      { id: 'mood', count: 6 },
    ],
    uniqueTracks: 48,
    source: 'd1',
  };
}

function makeDetail(id: string): CuratedPlaylist {
  const related = showcase.playlists.slice(0, 2) as unknown as CuratedPlaylist['related'];
  return {
    id,
    category: 'mood',
    featured: true,
    accent: '#1d4e89',
    title: '深度专注与学习',
    tagline: '适合学习与阅读的钢琴曲目',
    description: '精选舒缓清晰的钢琴作品。',
    trackCount: 2,
    composerCount: 2,
    estimatedMinutes: 7,
    covers: [],
    tracks: [
      { id: 'track_1', composer: 'Bach', titleZh: '前奏曲', titleEn: 'Prelude' },
      { id: 'track_2', composer: 'Chopin', titleZh: '夜曲', titleEn: 'Nocturne' },
    ],
    related,
  };
}

describe('Playlists alerts, post-load recovery, and category persistence', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    setLocale('zh-CN');
    window.history.replaceState(null, '', '/playlists');
    (globalThis as Record<string, unknown>).__CATALOGUE_TOTALS__ = [3900, 940, 230];
    clearPlaylistClientCache();
    mockUseAlbumIndex.mockReset();
    mockUseAlbumIndex.mockReturnValue({ index: null, failed: false, retry: vi.fn() });
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('shows unavailable alert on HTTP 404 playback across hub, detail, Browse, and DiscoverShowcase', async () => {
    const user = userEvent.setup();
    const openScore = vi.fn();

    // 1. /playlists hub 404 playback
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/catalog/playlists/')) {
        return Promise.resolve(new Response(null, { status: 404 }));
      }
      return Promise.resolve(jsonResponse(makeListResponse()));
    }) as typeof fetch;

    const { unmount: unmountHub } = render(
      <Playlists id="" search="" clearSearch={vi.fn()} openScore={openScore} />,
    );
    const hubPlayBtns = await screen.findAllByRole('button', { name: /播放《/ });
    await user.click(hubPlayBtns[0]);

    const hubAlert = await screen.findByRole('alert');
    expect(hubAlert).toHaveTextContent('该播放列表已不可用。');
    expect(within(hubAlert).queryByRole('button', { name: '重试' })).toBeNull();
    await user.click(within(hubAlert).getByRole('button', { name: '忽略' }));
    expect(screen.queryByText('该播放列表已不可用。')).toBeNull();
    expect(openScore).not.toHaveBeenCalled();
    unmountHub();

    // 2. Playlist detail related-card 404 playback
    clearPlaylistClientCache();
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/catalog/playlists/deep-focus') {
        return Promise.resolve(jsonResponse(makeDetail('deep-focus')));
      }
      return Promise.resolve(new Response(null, { status: 404 }));
    }) as typeof fetch;

    const { unmount: unmountDetail } = render(
      <Playlists id="deep-focus" search="" clearSearch={vi.fn()} openScore={openScore} />,
    );
    await screen.findByRole('heading', { name: '深度专注与学习' });
    const relatedSection = screen.getByRole('region', { name: '更多精选播放列表' });
    const relatedPlayBtn = within(relatedSection).getAllByRole('button', { name: /播放《/ })[0];
    await user.click(relatedPlayBtn);

    const detailAlert = await screen.findByRole('alert');
    expect(detailAlert).toHaveTextContent('该播放列表已不可用。');
    expect(within(detailAlert).queryByRole('button', { name: '重试' })).toBeNull();
    unmountDetail();

    // 3. Browse Home 404 playback
    clearPlaylistClientCache();
    const albumA = {
      id: 'chopin-nocturnes',
      title: 'Nocturnes',
      composer: 'Chopin',
      genre: 'nocturne',
      period: 'romantic',
      complete: true,
      tracks: [
        {
          id: 'chopin_nocturne_9_2',
          title: 'Nocturne Op. 9 No. 2',
          composer: 'Chopin',
          scores: [['chopin_nocturne_9_2', 'Nocturne Op. 9 No. 2']],
        },
      ],
    };
    mockUseAlbumIndex.mockReturnValue({
      index: {
        entries: [{ album: albumA, key: albumA.id, composer: 'Chopin', title: 'Nocturnes', year: 1832 }],
        cycles: new Map([['chopin-nocturnes', albumA]]),
        composers: new Map([['Chopin', [albumA]]]),
        byId: new Map([['chopin-nocturnes', albumA]]),
        byScore: new Map([['chopin_nocturne_9_2', albumA]]),
      },
      failed: false,
      retry: vi.fn(),
    });
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/catalog/playlists/')) {
        return Promise.resolve(new Response(null, { status: 404 }));
      }
      return Promise.resolve(jsonResponse(makeListResponse()));
    }) as typeof fetch;

    const { unmount: unmountBrowse } = render(
      <Browse pathname="/browse" search="" openScore={openScore} />,
    );
    await user.click(screen.getAllByRole('button', { name: /播放《/ })[0]);
    const browseAlert = await screen.findByRole('alert');
    expect(browseAlert).toHaveTextContent('该播放列表已不可用。');
    expect(within(browseAlert).queryByRole('button', { name: '重试' })).toBeNull();
    unmountBrowse();

    // 4. DiscoverShowcase 404 playback
    clearPlaylistClientCache();
    const { unmount: unmountDiscover } = render(
      <DiscoverShowcase openScore={openScore} importScore={vi.fn()} pipelineBusy={false} />,
    );
    await user.click(screen.getAllByRole('button', { name: /^播放《/ })[0]);
    const discoverAlert = await screen.findByRole('alert');
    expect(discoverAlert).toHaveTextContent('该播放列表已不可用。');
    expect(within(discoverAlert).queryByRole('button', { name: '重试' })).toBeNull();
    unmountDiscover();
  });

  it('offers Retry and Dismiss on network playback failure and recovers on Retry', async () => {
    const user = userEvent.setup();
    const openScore = vi.fn();
    let detailCalls = 0;

    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/catalog/playlists/')) {
        detailCalls += 1;
        if (detailCalls === 1) return Promise.reject(new Error('network down'));
        return Promise.resolve(jsonResponse(makeDetail('recovered-playlist')));
      }
      return Promise.resolve(jsonResponse(makeListResponse()));
    }) as typeof fetch;

    render(<Playlists id="" search="" clearSearch={vi.fn()} openScore={openScore} />);
    const playBtns = await screen.findAllByRole('button', { name: /播放《/ });
    await user.click(playBtns[0]);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('播放列表加载失败。');
    const retryBtn = within(alert).getByRole('button', { name: '重试' });
    await user.click(retryBtn);

    await waitFor(() => {
      expect(openScore).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps previous cards visible with inline retry banner and assertive LiveStatus on post-load hub fetch failure', async () => {
    const user = userEvent.setup();
    const allItems = showcase.playlists.slice(0, 3);
    const moodItems = showcase.playlists.slice(0, 1);
    let moodAttempts = 0;

    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('category=mood')) {
        moodAttempts += 1;
        if (moodAttempts === 1) {
          return Promise.reject(new Error('offline'));
        }
        return Promise.resolve(jsonResponse(makeListResponse(moodItems)));
      }
      return Promise.resolve(jsonResponse(makeListResponse(allItems)));
    }) as typeof fetch;

    const { container } = render(
      <Playlists id="" search="" clearSearch={vi.fn()} openScore={vi.fn()} />,
    );

    const liveRegion = container.querySelector('[data-slot="live-status"]') as HTMLElement;
    await waitFor(() => {
      expect(liveRegion.textContent).toContain('3');
    });

    // Switch to Moods & Moments (场景心境) -> fails post-load
    const moodTab = screen.getByRole('button', { name: /场景心境/ });
    await user.click(moodTab);

    const banner = await waitFor(() => {
      const alerts = screen.getAllByRole('alert');
      const found = alerts.find((el) => el.getAttribute('data-slot') === 'alert');
      expect(found).toBeDefined();
      return found!;
    });
    expect(banner).toHaveTextContent('无法更新“场景心境”分类的播放列表，当前显示的是先前结果。');

    // Previous cards stay visible and dimmed
    const grid = container.querySelector('.playlist-grid') as HTMLElement;
    expect(grid).not.toBeNull();
    expect(grid.className).toContain('playlist-grid-stale');
    expect(container.querySelectorAll('.playlist-card').length).toBe(3);

    // LiveStatus announces failure assertively on the same mounted DOM node
    expect(liveRegion).toHaveAttribute('role', 'alert');
    expect(liveRegion).toHaveAttribute('aria-live', 'assertive');
    expect(liveRegion.textContent).toContain('无法更新“场景心境”分类的播放列表，当前显示的是先前结果。');

    // Retry recovers and updates cards + returns LiveStatus to polite
    await user.click(within(banner).getByRole('button', { name: '重试' }));

    await waitFor(() => {
      expect(container.querySelectorAll('.playlist-card').length).toBe(1);
    });
    expect(grid.className).not.toContain('playlist-grid-stale');
    expect(liveRegion).toHaveAttribute('role', 'status');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
  });

  it('restores selected category tab and scroll position via useBrowseReturn after returning from detail', async () => {
    const user = userEvent.setup();
    const allItems = showcase.playlists.slice(0, 3);
    const moodItems = showcase.playlists.slice(0, 2);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('category=mood')) {
        return Promise.resolve(jsonResponse(makeListResponse(moodItems)));
      }
      return Promise.resolve(jsonResponse(makeListResponse(allItems)));
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const { unmount } = render(
      <Playlists id="" search="" clearSearch={vi.fn()} openScore={vi.fn()} />,
    );

    const moodTab = await screen.findByRole('button', { name: /场景心境/ });
    await user.click(moodTab);

    await waitFor(() => {
      expect(moodTab).toHaveAttribute('aria-pressed', 'true');
    });

    // Simulate scrolling and clicking a playlist card so remember() saves browseView into history.state
    Object.defineProperty(window, 'scrollY', { value: 420, configurable: true });
    const firstCardLink = document.querySelector<HTMLAnchorElement>('.playlist-card-link')!;
    const savedStateBeforeNav = window.history.state;
    const replaceSpy = vi.spyOn(window.history, 'replaceState');

    await user.click(firstCardLink);

    expect(replaceSpy).toHaveBeenCalled();
    const replacedState = replaceSpy.mock.calls[0][0] as {
      browseView?: { view: { category: string; count: number }; y: number; search: string };
    };
    expect(replacedState?.browseView?.view).toEqual({ category: 'mood', count: 24 });
    expect(replacedState?.browseView?.y).toBe(420);
    unmount();

    // Simulate clicking Back: history.state holds the saved browseView for /playlists
    window.history.replaceState(
      { ...(savedStateBeforeNav as Record<string, unknown> | null), ...replacedState },
      '',
      '/playlists',
    );
    clearPlaylistClientCache();
    fetchMock.mockClear();

    render(<Playlists id="" search="" clearSearch={vi.fn()} openScore={vi.fn()} />);

    const restoredMoodTab = await screen.findByRole('button', { name: /场景心境/ });
    expect(restoredMoodTab).toHaveAttribute('aria-pressed', 'true');
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/playlists?category=mood');
    await waitFor(() => {
      expect(window.scrollTo).toHaveBeenCalledWith(0, 420);
    });
  });

  it('batches 24 cards per step with Load more, keeps Surprise me over full list, resets on filter/search, and restores expanded count on return', async () => {
    const user = userEvent.setup();
    const openScore = vi.fn();
    const template = showcase.playlists[0];
    const sixtyFour = Array.from({ length: 64 }, (_, i) => ({
      ...template,
      id: `playlist-${i + 1}`,
      title: `歌单 ${i + 1}`,
      titleEn: `Playlist ${i + 1}`,
    }));

    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/catalog/playlists/')) {
        const id = url.split('/').pop()!;
        return Promise.resolve(jsonResponse(makeDetail(id)));
      }
      return Promise.resolve(
        jsonResponse({
          ...makeListResponse(sixtyFour),
          total: 64,
          filteredTotal: 64,
        }),
      );
    }) as typeof fetch;

    const { container, rerender, unmount } = render(
      <Playlists id="" search="" clearSearch={vi.fn()} openScore={openScore} />,
    );

    await waitFor(() => {
      expect(container.querySelectorAll('.playlist-card').length).toBe(24);
    });
    const loadMoreBtn = screen.getByRole('button', { name: /加载更多 · 40/ });
    expect(loadMoreBtn).toBeInTheDocument();

    // Surprise me picks from full 64-item pool (index 63 when Math.random = 0.99), not just visible 24
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: /随机开启歌单/ }));
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith('/api/catalog/playlists/playlist-64');
    });
    randomSpy.mockRestore();

    // Load next 24 -> 48 visible, 16 remaining
    await user.click(loadMoreBtn);
    expect(container.querySelectorAll('.playlist-card').length).toBe(48);
    expect(screen.getByRole('button', { name: /加载更多 · 16/ })).toBeInTheDocument();

    // Changing search resets count back to 24
    rerender(<Playlists id="" search="piano" clearSearch={vi.fn()} openScore={openScore} />);
    await waitFor(() => {
      expect(container.querySelectorAll('.playlist-card').length).toBe(24);
    });

    // Clear search, expand to 48, click a card, and verify return restores 48
    rerender(<Playlists id="" search="" clearSearch={vi.fn()} openScore={openScore} />);
    await waitFor(() => {
      expect(container.querySelectorAll('.playlist-card').length).toBe(24);
    });
    await user.click(screen.getByRole('button', { name: /加载更多 · 40/ }));
    expect(container.querySelectorAll('.playlist-card').length).toBe(48);

    Object.defineProperty(window, 'scrollY', { value: 980, configurable: true });
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const savedStateBeforeNav = window.history.state;
    await user.click(container.querySelector<HTMLAnchorElement>('.playlist-card-link')!);
    const replacedState = replaceSpy.mock.calls[0][0] as {
      browseView?: { view: { category: string; count: number }; y: number; search: string };
    };
    expect(replacedState?.browseView?.view).toEqual({ category: 'all', count: 48 });
    unmount();

    window.history.replaceState(
      { ...(savedStateBeforeNav as Record<string, unknown> | null), ...replacedState },
      '',
      '/playlists',
    );
    clearPlaylistClientCache();
    const { container: restoredContainer } = render(
      <Playlists id="" search="" clearSearch={vi.fn()} openScore={openScore} />,
    );
    await waitFor(() => {
      expect(restoredContainer.querySelectorAll('.playlist-card').length).toBe(48);
    });
    expect(screen.getByRole('button', { name: /加载更多 · 16/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(window.scrollTo).toHaveBeenCalledWith(0, 980);
    });
  });
});
