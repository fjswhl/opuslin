import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IdentifySnapshot } from '@/engine/scoreIdentify/types';
import { setLocale } from '@/i18n';
import { clearEditorialClientCache } from '@/components/repertoire/editorialCatalog';
import { clearPlaylistClientCache } from '@/components/repertoire/playlistCatalog';
import { useStudioStore } from '@/store/useStudioStore';
import { useScoreStore } from '@/store/useScoreStore';
import { useRecords } from '@/store/recordPlayer';
import { expectNoA11yViolations } from '../helpers/a11y';
import showcase from '../../catalog/works/discover-showcase.json';

let capturedIdentifyOnSnapshot: ((snap: IdentifySnapshot) => void) | null = null;
const mockLoadAlbumIndex = vi.fn();
const mockUseAlbumIndex = vi.fn();
const mockListRecords = vi.fn();

vi.mock('@/engine/scoreIdentify/client', () => ({
  ScoreIdentifySession: class MockScoreIdentifySession {
    private onSnapshot: (snap: IdentifySnapshot) => void;
    constructor(opts: { onSnapshot: (snap: IdentifySnapshot) => void }) {
      this.onSnapshot = opts.onSnapshot;
      capturedIdentifyOnSnapshot = opts.onSnapshot;
    }
    async start() {
      this.onSnapshot({
        phase: 'listening',
        activeSec: 0.5,
        detectedNotes: 3,
        level: 0.4,
        listeningActive: true,
        locked: false,
        switching: false,
        candidates: [],
      });
    }
    async stop() {}
  },
}));

vi.mock('@/components/repertoire/albumIndex', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/repertoire/albumIndex')>();
  return {
    ...actual,
    loadAlbumIndex: () => mockLoadAlbumIndex(),
    useAlbumIndex: () => mockUseAlbumIndex(),
  };
});

vi.mock('@/store/localRecords', () => ({
  listRecords: () => mockListRecords(),
  readRecord: vi.fn(),
  removeRecord: vi.fn(),
}));

vi.mock('@clerk/react', () => ({
  ClerkProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  ClerkFailed: () => null,
  SignIn: () => <div>SignIn</div>,
  useAuth: () => ({
    isLoaded: true,
    userId: 'user_clara',
    getToken: vi.fn().mockResolvedValue('mock-token'),
  }),
  useUser: () => ({
    user: {
      fullName: 'Clara Schumann',
      username: 'clara',
      primaryEmailAddress: { emailAddress: 'clara@example.com' },
    },
  }),
  useClerk: () => ({
    signOut: vi.fn().mockResolvedValue(undefined),
  }),
}));

import Playlists from '@/components/repertoire/Playlists';
import Browse from '@/components/repertoire/Browse';
import DiscoverShowcase from '@/components/records/DiscoverShowcase';
import MyPerformances from '@/components/records/MyPerformances';
import AccountLibrary from '@/components/AccountLibrary';
import { ScoreSidebar } from '@/components/ScoreSidebar';
import IdentifyPanel from '@/components/IdentifyPanel';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('Scoped live regions and error alerts across all seven views', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    setLocale('zh-CN');
    sessionStorage.clear();
    window.history.replaceState(null, '', '/');
    (globalThis as Record<string, unknown>).__CATALOGUE_TOTALS__ = [3900, 940, 230];
    clearPlaylistClientCache();
    clearEditorialClientCache();
    capturedIdentifyOnSnapshot = null;
    mockLoadAlbumIndex.mockReset();
    mockUseAlbumIndex.mockReset();
    mockUseAlbumIndex.mockReturnValue({ index: null, failed: false, retry: vi.fn() });
    mockListRecords.mockReset();
    mockListRecords.mockResolvedValue([]);
    useRecords.setState({ favorites: [], recent: [] });
    useStudioStore.setState({ busy: false, progressPct: 0, errorMsg: '' });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('Playlists.tsx announces category filter counts via a pre-mounted polite LiveStatus even when search is empty', async () => {
    const user = userEvent.setup();
    const allItems = showcase.playlists.slice(0, 3);
    const nightItems = showcase.playlists.slice(0, 1);

    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('category=night')) {
        return Promise.resolve(
          jsonResponse({
            items: nightItems,
            total: 3,
            filteredTotal: 1,
            categories: [
              { id: 'essentials', count: 2 },
              { id: 'night', count: 1 },
            ],
            uniqueTracks: 20,
            source: 'd1',
          }),
        );
      }
      return Promise.resolve(
        jsonResponse({
          items: allItems,
          total: 3,
          filteredTotal: 3,
          categories: [
            { id: 'essentials', count: 2 },
            { id: 'night', count: 1 },
          ],
          uniqueTracks: 20,
          source: 'd1',
        }),
      );
    }) as typeof fetch;

    const { container } = render(
      <Playlists id="" search="" clearSearch={vi.fn()} openScore={vi.fn()} />,
    );

    const liveRegion = container.querySelector('[data-slot="live-status"]') as HTMLElement;
    expect(liveRegion).not.toBeNull();
    expect(liveRegion).toHaveAttribute('role', 'status');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');

    await waitFor(() => {
      expect(liveRegion.textContent).toContain('3');
    });

    const nightChip = screen.getByRole('button', { name: /1/ });
    await user.click(nightChip);

    await waitFor(() => {
      expect(liveRegion.textContent).toContain('1');
    });
    // Same live-region DOM node remains mounted across category transitions
    expect(container.querySelector('[data-slot="live-status"]')).toBe(liveRegion);
  });

  it('Browse.tsx renders a visible Alert on playlist failure and polite live regions on dynamic filter counts', async () => {
    const user = userEvent.setup();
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
    const fakeIndex = {
      entries: [{ album: albumA, key: albumA.id, composer: 'Chopin', title: 'Nocturnes', year: 1832 }],
      cycles: new Map([['chopin-nocturnes', albumA]]),
      composers: new Map([['Chopin', [albumA]]]),
      byId: new Map([['chopin-nocturnes', albumA]]),
      byScore: new Map([['chopin_nocturne_9_2', albumA]]),
    };
    mockUseAlbumIndex.mockReturnValue({ index: fakeIndex, failed: false, retry: vi.fn() });

    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as typeof fetch;

    // 1. Home view playlist failure -> visible Alert with role="alert"
    const { unmount } = render(<Browse pathname="/browse" search="" openScore={vi.fn()} />);
    const firstPlayBtn = screen.getAllByRole('button', { name: /播放《/ })[0];
    await user.click(firstPlayBtn);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveAttribute('data-slot', 'alert');
    expect(alert).toHaveTextContent('播放列表加载失败。');
    unmount();

    // 2. Complete-sets view -> count <small> has aria-live="polite" and role="status"
    const { container: setsContainer, unmount: unmountSets } = render(
      <Browse pathname="/browse/sets" search="" openScore={vi.fn()} />,
    );
    const setsCount = setsContainer.querySelector('h2 small');
    expect(setsCount).toHaveAttribute('aria-live', 'polite');
    expect(setsCount).toHaveAttribute('role', 'status');
    unmountSets();

    // 3. Piece-list view -> count <small> has aria-live="polite" and role="status"
    const { container: listContainer } = render(
      <Browse pathname="/browse/all" search="" openScore={vi.fn()} />,
    );
    const listCount = listContainer.querySelector('h2 small');
    expect(listCount).toHaveAttribute('aria-live', 'polite');
    expect(listCount).toHaveAttribute('role', 'status');
  });

  it('DiscoverShowcase.tsx renders visible Alert banners for both curated playlist and playCycle failures', async () => {
    const user = userEvent.setup();
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('network error')) as typeof fetch;
    mockLoadAlbumIndex.mockRejectedValue(new Error('cycle fetch failed'));

    render(
      <DiscoverShowcase openScore={vi.fn()} importScore={vi.fn()} pipelineBusy={false} />,
    );

    const playlistPlayBtn = screen.getAllByRole('button', { name: /^播放《/ })[0];
    await user.click(playlistPlayBtn);

    await waitFor(() => {
      const alerts = screen.getAllByRole('alert');
      expect(alerts.some((el) => el.textContent?.includes('播放列表加载失败。'))).toBe(true);
    });

    const cyclePlayBtn = screen.getAllByRole('button', { name: /^播放整套《/ })[0];
    await user.click(cyclePlayBtn);

    await waitFor(() => {
      const alerts = screen.getAllByRole('alert');
      expect(alerts.some((el) => el.textContent?.includes('作品集加载失败。'))).toBe(true);
    });
  });

  it('MyPerformances.tsx exposes polite LiveStatus for dynamic work counts and empty search state', () => {
    mockUseAlbumIndex.mockReturnValue({ index: null, failed: false, retry: vi.fn() });
    useRecords.setState({
      favorites: [
        {
          id: 'chopin_nocturne_9_2',
          name: 'Nocturne Op. 9 No. 2',
          composer: 'Chopin',
        },
      ],
      recent: [],
    });

    const { container, rerender } = render(
      <MyPerformances openScore={vi.fn()} search="" />,
    );

    const liveRegions = container.querySelectorAll('[data-slot="live-status"]');
    expect(liveRegions.length).toBeGreaterThanOrEqual(2);
    const countRegion = liveRegions[0] as HTMLElement;
    const emptyRegion = liveRegions[1] as HTMLElement;
    expect(countRegion).toHaveAttribute('role', 'status');
    expect(countRegion).toHaveTextContent('1 部作品');
    expect(emptyRegion).toHaveAttribute('role', 'status');
    expect(emptyRegion).toHaveTextContent('');

    rerender(<MyPerformances openScore={vi.fn()} search="nonexistent-piece-xyz" />);

    expect(countRegion).toHaveTextContent('0 部作品');
    expect(emptyRegion).toHaveTextContent('没有符合这些条件的曲谱。');
  });

  it('AccountLibrary.tsx announces filtered work counts and empty states via pre-mounted LiveStatus without moving focus', async () => {
    const user = userEvent.setup();
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/usage')) {
        return Promise.resolve(jsonResponse({ used: 1, limit: 100, closing: null }));
      }
      return Promise.resolve(
        jsonResponse([
          {
            id: 'item-1',
            title: 'Prelude in C',
            filename: 'prelude.ly',
            take_label: '',
            has_performance: false,
            has_audio: false,
            share_id: null,
            created_at: Date.now(),
          },
        ]),
      );
    }) as typeof fetch;

    const { container } = render(<AccountLibrary publishableKey="pk_test" search="" />);

    const liveRegion = container.querySelector('[data-slot="live-status"]') as HTMLElement;
    expect(liveRegion).not.toBeNull();
    expect(liveRegion).toHaveAttribute('role', 'status');

    await waitFor(() => {
      expect(liveRegion.textContent).toContain('1 部作品');
    });

    const takesFilterBtn = screen.getByRole('button', { name: '仅看演奏' });
    await user.click(takesFilterBtn);

    expect(takesFilterBtn).toHaveFocus();
    await waitFor(() => {
      expect(liveRegion.textContent).toContain('暂无此类作品');
    });
    expect(container.querySelector('.collection-empty')).toHaveAttribute('role', 'status');
  });

  it('ScoreSidebar.tsx throttles generation progress announcements to 25% milestones and announces completion', async () => {
    useScoreStore.setState({
      loading: false,
      error: '',
      lyCode: '',
      selectedPresetId: '',
      selectedPreset: null,
      importedScore: null,
      originalFile: null,
    });
    useStudioStore.setState({ busy: false, progressPct: 0, errorMsg: '' });

    const { container } = render(<ScoreSidebar publishableKey={null} />);

    // Pre-mounted before busy becomes true
    const liveRegion = container.querySelector('[data-slot="live-status"]') as HTMLElement;
    expect(liveRegion).not.toBeNull();
    expect(liveRegion).toHaveAttribute('role', 'status');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
    expect(liveRegion).toHaveTextContent('');

    // Start generation at 0%
    act(() => {
      useStudioStore.setState({ busy: true, progressPct: 0, errorMsg: '' });
    });
    expect(liveRegion).toHaveTextContent('正在生成演奏… 0%');
    expect(container.querySelector('#progressMsg')).toHaveTextContent('正在生成演奏… 0%');

    // Intermediate ticks (12%, 24%) update visual #progressMsg but keep live region silent
    act(() => {
      useStudioStore.setState({ progressPct: 12 });
    });
    expect(container.querySelector('#progressMsg')).toHaveTextContent('正在生成演奏… 12%');
    expect(liveRegion).toHaveTextContent('正在生成演奏… 0%');

    act(() => {
      useStudioStore.setState({ progressPct: 24 });
    });
    expect(container.querySelector('#progressMsg')).toHaveTextContent('正在生成演奏… 24%');
    expect(liveRegion).toHaveTextContent('正在生成演奏… 0%');

    // Crossing 25% and 50% milestones updates the live region
    act(() => {
      useStudioStore.setState({ progressPct: 27 });
    });
    expect(container.querySelector('#progressMsg')).toHaveTextContent('正在生成演奏… 27%');
    expect(liveRegion).toHaveTextContent('正在生成演奏… 25%');

    act(() => {
      useStudioStore.setState({ progressPct: 55 });
    });
    expect(liveRegion).toHaveTextContent('正在生成演奏… 50%');

    // Completion announces completion message
    act(() => {
      useStudioStore.setState({ busy: false, progressPct: 100, errorMsg: '' });
    });
    await waitFor(() => {
      expect(liveRegion).toHaveTextContent('演奏生成完成');
    });
  });

  it('IdentifyPanel.tsx removes aria-live from id-ledger card, announces match transitions only, and stays silent on bar ticks', async () => {
    const user = userEvent.setup();
    const { container } = render(<IdentifyPanel openScore={vi.fn()} />);

    const heroCard = container.querySelector('section.id-ledger.id-hero-card') as HTMLElement;
    expect(heroCard).not.toBeNull();
    expect(heroCard).not.toHaveAttribute('aria-live');

    const liveStats = container.querySelector('.id-live-stats');
    expect(liveStats).toHaveAttribute('role', 'status');

    const matchLiveRegion = container.querySelector('[data-slot="live-status"]') as HTMLElement;
    expect(matchLiveRegion).not.toBeNull();
    expect(matchLiveRegion).toHaveAttribute('role', 'status');
    expect(matchLiveRegion).toHaveAttribute('aria-live', 'polite');
    expect(matchLiveRegion.className).toContain('sr-only');
    expect(matchLiveRegion).toHaveTextContent('');

    // Start listening
    const orbButton = screen.getByRole('button', { name: '点击开始听音' });
    await user.click(orbButton);
    await waitFor(() => {
      expect(capturedIdentifyOnSnapshot).not.toBeNull();
    });

    // Lock onto Piece A at bar 1
    act(() => {
      capturedIdentifyOnSnapshot!({
        phase: 'listening',
        activeSec: 4.2,
        detectedNotes: 24,
        level: 0.5,
        listeningActive: true,
        locked: true,
        switching: false,
        matchSeq: 1,
        candidates: [
          {
            id: 'beethoven_moonlight_1',
            titleZh: '月光奏鸣曲第一乐章',
            titleEn: 'Moonlight Sonata, 1st mov.',
            composer: 'Beethoven',
            bars: 69,
            measureNumber: 1,
            confidence: 0.94,
            rawScore: 0.94,
          },
        ],
      });
    });

    const firstAnnouncement = matchLiveRegion.textContent;
    expect(firstAnnouncement).toContain('已识别');
    expect(firstAnnouncement).toContain('月光奏鸣曲第一乐章');

    // Bar counter ticks from bar 1 -> bar 2 -> bar 15: live region text must stay identical
    act(() => {
      capturedIdentifyOnSnapshot!({
        phase: 'listening',
        activeSec: 8.5,
        detectedNotes: 50,
        level: 0.5,
        listeningActive: true,
        locked: true,
        switching: false,
        matchSeq: 1,
        candidates: [
          {
            id: 'beethoven_moonlight_1',
            titleZh: '月光奏鸣曲第一乐章',
            titleEn: 'Moonlight Sonata, 1st mov.',
            composer: 'Beethoven',
            bars: 69,
            measureNumber: 15,
            confidence: 0.96,
            rawScore: 0.96,
          },
        ],
      });
    });

    expect(matchLiveRegion.textContent).toBe(firstAnnouncement);
    expect(heroCard.textContent).toContain('15');

    // Switch to Piece B -> live region updates to Piece B
    act(() => {
      capturedIdentifyOnSnapshot!({
        phase: 'listening',
        activeSec: 16.0,
        detectedNotes: 92,
        level: 0.5,
        listeningActive: true,
        locked: true,
        switching: false,
        matchSeq: 2,
        candidates: [
          {
            id: 'chopin_nocturne_9_2',
            titleZh: '降E大调夜曲',
            titleEn: 'Nocturne in E-flat major, Op. 9 No. 2',
            composer: 'Chopin',
            bars: 34,
            measureNumber: 1,
            confidence: 0.95,
            rawScore: 0.95,
          },
        ],
      });
    });

    expect(matchLiveRegion.textContent).toContain('降E大调夜曲');

    // no_match state keeps role="status"
    act(() => {
      capturedIdentifyOnSnapshot!({
        phase: 'no_match',
        activeSec: 18.0,
        detectedNotes: 92,
        level: 0.1,
        listeningActive: false,
        locked: false,
        switching: false,
        candidates: [],
      });
    });
    expect(heroCard.querySelector('.id-ledger-state')).toHaveAttribute('role', 'status');

    // error state keeps role="alert"
    act(() => {
      capturedIdentifyOnSnapshot!({
        phase: 'error',
        activeSec: 18.0,
        detectedNotes: 92,
        level: 0,
        listeningActive: false,
        locked: false,
        switching: false,
        error: 'Microphone permission denied',
        candidates: [],
      });
    });
    expect(heroCard.querySelector('.id-ledger-state')).toHaveAttribute('role', 'alert');
  });

  it('IdentifyPanel.tsx renders .id-col-alts as a semantic section region with valid accessible names and zero axe violations', async () => {
    const user = userEvent.setup();
    const { container } = render(<IdentifyPanel openScore={vi.fn()} />);

    // Idle state: semantic <section> with region role and accessible name "曲目特点"
    const idleRegion = screen.getByRole('region', { name: '曲目特点' });
    expect(idleRegion.tagName).toBe('SECTION');
    expect(idleRegion).toHaveClass('id-col-alts');
    await expectNoA11yViolations(container);

    // Start listening and match a piece
    const orbButton = screen.getByRole('button', { name: '点击开始听音' });
    await user.click(orbButton);
    await waitFor(() => {
      expect(capturedIdentifyOnSnapshot).not.toBeNull();
    });

    act(() => {
      capturedIdentifyOnSnapshot!({
        phase: 'listening',
        activeSec: 5.0,
        detectedNotes: 32,
        level: 0.5,
        listeningActive: true,
        locked: true,
        switching: false,
        matchSeq: 1,
        candidates: [
          {
            id: 'beethoven_moonlight_1',
            titleZh: '月光奏鸣曲第一乐章',
            titleEn: 'Moonlight Sonata, 1st mov.',
            composer: 'Beethoven',
            bars: 69,
            measureNumber: 1,
            confidence: 0.94,
            rawScore: 0.94,
          },
          {
            id: 'chopin_nocturne_9_2',
            titleZh: '降E大调夜曲',
            titleEn: 'Nocturne in E-flat major, Op. 9 No. 2',
            composer: 'Chopin',
            bars: 34,
            measureNumber: 4,
            confidence: 0.62,
            rawScore: 0.62,
          },
        ],
      });
    });

    // Matched state: semantic <section> with region role and accessible name "其他相近作品"
    const matchedRegion = screen.getByRole('region', { name: '其他相近作品' });
    expect(matchedRegion.tagName).toBe('SECTION');
    expect(matchedRegion).toHaveClass('id-col-alts');
    await expectNoA11yViolations(container);
  });
});
