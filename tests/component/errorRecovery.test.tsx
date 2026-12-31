import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { DetailLoadError } from '@/lib/routeError';
import { useSeoOverride } from '@/lib/seo';
import { useRecords } from '@/store/recordPlayer';
import { useScoreStore } from '@/store/useScoreStore';

const openBookMock = vi.fn();
vi.mock('@/components/music/standBook', () => ({
  openBook: (...args: unknown[]) => openBookMock(...args),
  fitBook: () => ({ count: 1, groups: [] }),
  positionKey: (id: string) => 'opuslin.stand.measure.' + id,
}));

const fetchCuratedPlaylistsMock = vi.fn();
const fetchCuratedPlaylistMock = vi.fn();
vi.mock('@/components/repertoire/playlistCatalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/repertoire/playlistCatalog')>();
  return {
    ...actual,
    fetchCuratedPlaylists: (...args: unknown[]) => fetchCuratedPlaylistsMock(...args),
    fetchCuratedPlaylist: (...args: unknown[]) => fetchCuratedPlaylistMock(...args),
  };
});

import Stand from '@/components/music/Stand';
import Workspace from '@/components/Workspace';
import { ScoreSidebar } from '@/components/ScoreSidebar';
import AlbumBrowser from '@/components/repertoire/AlbumBrowser';
import Composers from '@/components/repertoire/Composers';
import Playlists from '@/components/repertoire/Playlists';
import { App } from '@/App';

describe('ErrorBoundary', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    consoleErrorSpy.mockRestore();
  });

  it('renders root fallback with Reload Page and Return to Discover actions', async () => {
    const reloadSpy = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload: reloadSpy },
    });

    function Boom(): never {
      throw new Error('shell crash');
    }

    try {
      render(
        <ErrorBoundary level="root">
          <Boom />
        </ErrorBoundary>,
      );

      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
      const discoverLink = screen.getByRole('link', { name: '返回发现' });
      expect(discoverLink).toHaveAttribute('href', '/');

      await userEvent.click(screen.getByRole('button', { name: '重新加载页面' }));
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it('renders route fallback, recovers on Retry, and resets on key change', async () => {
    let shouldThrow = true;
    function FlakyRoute() {
      if (shouldThrow) throw new Error('route crash');
      return <h2>Route Recovered</h2>;
    }

    const { rerender } = render(
      <ErrorBoundary level="route" key="/broken">
        <FlakyRoute />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '返回发现' })).toHaveAttribute('href', '/');

    shouldThrow = false;
    await userEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(screen.getByRole('heading', { name: 'Route Recovered' })).toBeInTheDocument();

    // Crash again and verify navigation (key change) resets error state
    shouldThrow = true;
    rerender(
      <ErrorBoundary level="route" key="/broken-2">
        <FlakyRoute />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    shouldThrow = false;
    rerender(
      <ErrorBoundary level="route" key="/other">
        <FlakyRoute />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { name: 'Route Recovered' })).toBeInTheDocument();
  });

  it('renders stand fallback with Retry and Back close callback', async () => {
    const onClose = vi.fn();
    function StandBoom(): never {
      throw new Error('stand crash');
    }

    render(
      <ErrorBoundary level="stand" onClose={onClose}>
        <StandBoom />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Stand recovery flows', () => {
  beforeEach(() => {
    openBookMock.mockReset();
    useRecords.setState({ recent: [] });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders headered parchment score picker with 4 public scores on direct /stand visit', async () => {
    const close = vi.fn();
    render(
      <Stand
        request={{ mode: 'score', id: '' }}
        direct
        close={close}
        listenFrom={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: '谱架' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: '谱架上还没有乐谱' })).toBeInTheDocument();
    expect(openBookMock).not.toHaveBeenCalled();

    const scoreLinks = screen.getAllByRole('listitem');
    expect(scoreLinks).toHaveLength(4);
    for (const link of scoreLinks) {
      expect(link.getAttribute('href')).toMatch(/^\/stand\/score\/[A-Za-z0-9_-]+$/);
    }

    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');
    await userEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('renders headered failure card with Retry and Browse Library when score load fails', async () => {
    openBookMock.mockRejectedValue(new Error('network error'));
    render(
      <Stand
        request={{ mode: 'score', id: 'missing_score' }}
        direct
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    await screen.findByRole('alert');
    expect(screen.getByRole('heading', { level: 1, name: '谱架' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');

    const retryBtn = screen.getByRole('button', { name: '重试' });
    await userEvent.click(retryBtn);
    await waitFor(() => {
      expect(openBookMock).toHaveBeenCalledTimes(2);
    });
  });

  it('renders not-found recovery card with suggested scores and no Retry or network blame on HTTP 404', async () => {
    openBookMock.mockRejectedValue(new DetailLoadError('not_found', 'HTTP 404', 404));
    render(
      <Stand
        request={{ mode: 'score', id: 'nonexistent' }}
        direct
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    await screen.findByRole('heading', { level: 2, name: '找不到这份乐谱。' });
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('找不到这份乐谱。');
    expect(status).not.toHaveTextContent('请检查网络连接后重试。');
    expect(screen.getByRole('heading', { level: 1, name: '谱架' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');
  });
});

describe('Workspace failed /studio/:shareId recovery', () => {
  beforeEach(() => {
    useSeoOverride.setState({ path: null, meta: null });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useSeoOverride.setState({ path: null, meta: null });
  });

  it('renders not-found card with role=status, no Retry, no zlib error, and noindex metadata on 404 or HTML fallback', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response('<!doctype html><html><body>SPA</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    );

    render(
      <Workspace
        page="studio"
        shareId="00000000000000000000000000000000"
        publishableKey={null}
      />,
    );

    await screen.findByRole('heading', { level: 1, name: '这场演奏暂不可用。' });
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('这场演奏暂不可用。');
    expect(status).not.toHaveTextContent(/compressed data|incorrect header/i);
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');
    expect(screen.getByRole('link', { name: '发现' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /作品集|Albums/ })).toHaveAttribute('href', '/albums');
    expect(screen.getByRole('link', { name: /作曲家|Composers/ })).toHaveAttribute('href', '/composers');
    expect(screen.getByRole('link', { name: '播放列表' })).toHaveAttribute('href', '/playlists');
    expect(useSeoOverride.getState().meta?.robots).toBe('noindex, follow');
  });

  it('renders error alert with working Retry on HTTP 503 failure', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response('Service Unavailable', { status: 503 }),
    );

    render(
      <Workspace
        page="studio"
        shareId="0123456789abcdef0123456789abcdef"
        publishableKey={null}
      />,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('这场演奏暂不可用。');
    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');
    expect(screen.getByRole('link', { name: '发现' })).toHaveAttribute('href', '/');

    const initialCalls = fetchSpy.mock.calls.length;
    await userEvent.click(screen.getByRole('button', { name: '重试' }));
    await waitFor(() => {
      expect(fetchSpy.mock.calls.length).toBeGreaterThan(initialCalls);
    });
  });
});

describe('ScoreSidebar /editor/:id recovery', () => {
  beforeEach(() => {
    useSeoOverride.setState({ path: null, meta: null });
    useScoreStore.setState({
      selectedPresetId: 'nonexistent',
      selectedPreset: null,
      lyCode: '',
      importedScore: null,
      loading: false,
      error: '',
      errorKind: null,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useSeoOverride.setState({ path: null, meta: null });
    useScoreStore.setState({ error: '', errorKind: null });
  });

  it('replaces broken editor shell with not-found RouteRecoveryCard and noindex metadata on 404', async () => {
    useScoreStore.setState({
      selectedPresetId: 'nonexistent',
      error: '找不到这份乐谱。',
      errorKind: 'not_found',
    });

    render(<ScoreSidebar publishableKey={null} />);

    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('找不到这份乐谱。');
    expect(screen.getByRole('heading', { level: 1, name: '找不到这份乐谱。' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    expect(screen.queryByText('乐谱与来源')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');
    expect(screen.getByRole('link', { name: '发现' })).toHaveAttribute('href', '/');
    expect(useSeoOverride.getState().meta?.robots).toBe('noindex, follow');
  });

  it('keeps alert role and working Retry button on transient 503 failure', async () => {
    const selectPresetSpy = vi.fn().mockResolvedValue(undefined);
    useScoreStore.setState({
      selectedPresetId: 'flaky_score',
      error: '曲谱加载失败，请重新选择。',
      errorKind: 'network',
      selectPreset: selectPresetSpy,
    });

    render(<ScoreSidebar publishableKey={null} />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('曲谱加载失败，请重新选择。');
    await userEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(selectPresetSpy).toHaveBeenCalledTimes(1);
  });
});

describe('Album and Composer not-found recovery cards', () => {
  beforeEach(() => {
    useSeoOverride.setState({ path: null, meta: null });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useSeoOverride.setState({ path: null, meta: null });
  });

  it('renders structured recovery card with h1, directory links, and noindex on missing album', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    render(
      <AlbumBrowser
        id="nonexistent"
        search=""
        changeSearch={vi.fn()}
        preview={false}
        openScore={vi.fn()}
      />,
    );

    await screen.findByRole('heading', { level: 1, name: '找不到这个作品集。' });
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('找不到这个作品集。');
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: '返回作品集' }).some((el) => el.getAttribute('href') === '/albums')).toBe(true);
    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');
    expect(useSeoOverride.getState().meta?.robots).toBe('noindex, follow');
  });

  it('renders structured recovery card with h1, directory links, and noindex on missing composer', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/catalog/scores')) {
        return new Response(JSON.stringify({ items: [], next: null }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    render(
      <Composers
        id="nonexistent"
        search=""
        preview={false}
        openScore={vi.fn()}
        catalogue={{ items: [], next: null, pages: 1, error: false, loading: false, more: vi.fn() }}
      />,
    );

    await screen.findByRole('heading', { level: 1, name: '找不到这位作曲家。' });
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('找不到这位作曲家。');
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: '返回作曲家目录' }).some((el) => el.getAttribute('href') === '/composers')).toBe(true);
    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');
    expect(useSeoOverride.getState().meta?.robots).toBe('noindex, follow');
  });
});

describe('App dismissible global alerts', () => {
  beforeEach(() => {
    useRecords.setState({ favoriteError: false });
    useScoreStore.setState({ error: '' });
  });

  afterEach(() => {
    cleanup();
    useRecords.setState({ favoriteError: false });
    useScoreStore.setState({ error: '' });
  });

  it('dismisses favoriteError and fileError banners when Close is clicked', async () => {
    useRecords.setState({ favoriteError: true });
    useScoreStore.setState({ error: '导入乐谱失败' });

    render(<App />);

    const alerts = screen.getAllByRole('alert');
    expect(alerts.some((el) => el.textContent?.includes('浏览器无法保存收藏'))).toBe(true);
    expect(alerts.some((el) => el.textContent?.includes('导入乐谱失败'))).toBe(true);

    const closeButtons = screen.getAllByRole('button', { name: '关闭' });
    expect(closeButtons.length).toBeGreaterThanOrEqual(2);
    await userEvent.click(closeButtons[0]);
    await userEvent.click(screen.getByRole('button', { name: '关闭' }));

    expect(useRecords.getState().favoriteError).toBe(false);
    expect(useScoreStore.getState().error).toBe('');
    expect(screen.queryByText('导入乐谱失败')).not.toBeInTheDocument();
  });
});

describe('PlaylistHubView cached error banner and playError dismiss', () => {
  const sampleResponse = {
    total: 1,
    totalCount: 2,
    uniqueTracks: 10,
    categories: [
      { id: 'mood', count: 1 },
      { id: 'focus', count: 1 },
    ],
    items: [
      {
        id: 'evening-nocturnes',
        category: 'mood',
        accent: '#8a5a3b',
        title: '夜曲精选',
        titleEn: 'Evening Nocturnes',
        tagline: '安静的夜晚钢琴曲',
        taglineEn: 'Quiet evening piano',
        trackCount: 5,
        estimatedMinutes: 20,
        composerCount: 3,
        covers: [],
      },
    ],
  };

  beforeEach(() => {
    fetchCuratedPlaylistsMock.mockReset();
    fetchCuratedPlaylistMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('shows inline error banner with Retry above cached grid when filter fetch fails and allows playError dismissal', async () => {
    fetchCuratedPlaylistsMock
      .mockResolvedValueOnce(sampleResponse)
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(sampleResponse);

    render(
      <Playlists
        id=""
        search=""
        clearSearch={vi.fn()}
        openScore={vi.fn()}
      />,
    );

    await screen.findByText('夜曲精选');

    // Switch category -> triggers failing fetch while cached data is present
    const tabGroup = screen.getByRole('group', { name: '按主题筛选播放列表' });
    const categoryButtons = Array.from(tabGroup.querySelectorAll('button'));
    await userEvent.click(categoryButtons[categoryButtons.length - 1]);

    const alert = await waitFor(() => {
      const found = screen
        .getAllByRole('alert')
        .find((el) => el.getAttribute('data-slot') === 'alert');
      expect(found).toBeDefined();
      return found!;
    });
    expect(alert).toHaveTextContent(/无法更新.*播放列表，当前显示的是先前结果。/);
    // Cached card remains visible
    expect(screen.getByText('夜曲精选')).toBeInTheDocument();

    // Retry recovers and hides inline alert
    await userEvent.click(screen.getByRole('button', { name: '重试' }));
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
    expect(fetchCuratedPlaylistsMock).toHaveBeenCalledTimes(3);

    // Trigger playError and dismiss it
    fetchCuratedPlaylistMock.mockRejectedValueOnce(new Error('playlist fetch failed'));
    await userEvent.click(screen.getByRole('button', { name: '播放《夜曲精选》' }));

    const playAlert = await screen.findByRole('alert');
    expect(playAlert).toHaveTextContent('播放列表加载失败。');
    await userEvent.click(screen.getByRole('button', { name: '忽略' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
