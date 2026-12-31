import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Library from '@/components/Library';
import { SheetMusicPanel } from '@/components/SheetMusicPanel';
import { SiteFooter } from '@/components/SiteFooter';
import ListeningPage from '@/components/records/ListeningPage';
import { RecordHeader } from '@/components/records/RecordHeader';
import { TooltipProvider } from '@/components/ui/tooltip';
import enDict from 'virtual:i18n-locale/en';
import { registerLocale } from '@/i18n/catalog';
import { setLocale } from '@/i18n';
import { albums, useRecords } from '@/store/recordPlayer';
import { useStudioStore } from '@/store/useStudioStore';
import { expectNoA11yViolations } from '../helpers/a11y';

registerLocale('en', enDict);

const SAMPLE_SVG_PAGE =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><rect width="100" height="140" /></svg>';

beforeEach(() => {
  setLocale('zh-CN');
});

afterEach(() => {
  setLocale('zh-CN');
  useStudioStore.setState({ loadSheetPages: null });
});

describe('Semantic markup fixes across shared components', () => {
  it('labels each engraved score SVG in SheetMusicPanel with role="img" and localized page labels', async () => {
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-score');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    useStudioStore.setState({
      loadSheetPages: async () => [SAMPLE_SVG_PAGE, SAMPLE_SVG_PAGE],
    });

    const { container, rerender } = render(
      <TooltipProvider>
        <SheetMusicPanel degrees={false} />
      </TooltipProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('img', { name: '第 1 页钢琴谱，共 2 页' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: '第 2 页钢琴谱，共 2 页' })).toBeInTheDocument();
    });

    const svgs = container.querySelectorAll('.harmony-page > svg[role="img"]');
    expect(svgs).toHaveLength(2);
    expect(svgs[0]).toHaveAttribute('aria-label', '第 1 页钢琴谱，共 2 页');
    expect(svgs[1]).toHaveAttribute('aria-label', '第 2 页钢琴谱，共 2 页');

    await expectNoA11yViolations(container);

    // Verify English locale renders localized page labels
    setLocale('en');
    rerender(
      <TooltipProvider>
        <SheetMusicPanel degrees={false} />
      </TooltipProvider>,
    );

    expect(screen.getByRole('img', { name: 'Piano score, page 1 of 2' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Piano score, page 2 of 2' })).toBeInTheDocument();

    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
  });

  it('renders ListeningPage listening note as h2 linked to section via aria-labelledby without heading-order violations', async () => {
    const noteAlbumIndex = albums.findIndex((album) => Boolean(album.note));
    expect(noteAlbumIndex).toBeGreaterThanOrEqual(0);
    useRecords.setState({ index: noteAlbumIndex });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ albums: [], works: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const { container } = render(
      <main>
        <ListeningPage openScore={vi.fn()} returnTo="library" returnHref="/" />
      </main>,
    );

    const h1 = container.querySelector('h1');
    const h2 = screen.getByRole('heading', { level: 2, name: '聆听导赏' });
    expect(h1).toBeInTheDocument();
    expect(h2).toBeInTheDocument();
    expect(container.querySelector('.piece-listening-note h3')).toBeNull();

    const noteSection = container.querySelector('section.piece-listening-note');
    expect(noteSection).toHaveAttribute('aria-labelledby', h2.id);
    expect(noteSection).not.toHaveAttribute('aria-label');

    await expectNoA11yViolations(container);
    fetchSpy.mockRestore();
  });

  it('renders Library score cards with span title/subtitle and zero nested headings or paragraphs inside buttons', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ items: [], total: 0, next: null }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const { container } = render(
      <main>
        <h1>曲谱目录</h1>
        <Library
          openScore={vi.fn()}
          search=""
          composers={{
            items: [],
            total: 0,
            loading: false,
            error: false,
            next: null,
            more: vi.fn(async () => {}),
          }}
        />
      </main>,
    );

    const scoreCards = container.querySelectorAll('button.score-card');
    expect(scoreCards.length).toBeGreaterThan(0);

    for (const card of scoreCards) {
      expect(card.querySelector('h1, h2, h3, h4, h5, h6, p')).toBeNull();
      expect(card.querySelector('span.score-card-title')).toBeInTheDocument();
      expect(card.querySelector('span.score-card-subtitle')).toBeInTheDocument();
    }

    await expectNoA11yViolations(container);
    fetchSpy.mockRestore();
  });

  it('assigns unique localized aria-labels to every nav landmark in RecordHeader popovers and SiteFooter', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <RecordHeader
          page="library"
          detail={false}
          query=""
          setQuery={vi.fn()}
          resetSearch={vi.fn()}
          importScore={vi.fn()}
          pipelineBusy={false}
          online={true}
          hasAccount={false}
        />
        <main>
          <h1>Opuslin</h1>
        </main>
        <SiteFooter compact={false} about={false} />
      </>,
    );

    // Base landmarks: header primary nav + footer nav
    const initialLabels = [...document.querySelectorAll('nav')].map((nav) =>
      nav.getAttribute('aria-label'),
    );
    expect(initialLabels).toEqual(['工作空间', '站点导航']);

    // Open Music tools popover and inspect its nav landmark
    await user.click(screen.getByRole('button', { name: '工具' }));
    const toolsNav = await screen.findByRole('navigation', { name: '音乐工具' });
    expect(toolsNav).toBeInTheDocument();
    await expectNoA11yViolations(container);

    // Close Tools popover and open More actions popover
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: '更多操作' }));
    const moreNav = await screen.findByRole('navigation', { name: '更多操作' });
    expect(moreNav).toBeInTheDocument();

    const allLabels = [
      '工作空间',
      '站点导航',
      toolsNav.getAttribute('aria-label'),
      moreNav.getAttribute('aria-label'),
    ];
    expect(new Set(allLabels).size).toBe(4);
    expect(allLabels.every((label) => Boolean(label && label.trim().length > 0))).toBe(true);
  });

  it('marks Library active and omits data-active on Tools for /browse/scores', () => {
    const previousPath = window.location.pathname;
    window.history.replaceState({}, '', '/browse/scores');
    try {
      render(
        <RecordHeader
          page="browse"
          detail={false}
          query=""
          setQuery={vi.fn()}
          resetSearch={vi.fn()}
          importScore={vi.fn()}
          pipelineBusy={false}
          online={true}
          hasAccount={false}
        />,
      );

      const nav = screen.getByRole('navigation', { name: '工作空间' });
      const libraryLink = nav.querySelector('a.library-nav');
      const toolsButton = screen.getByRole('button', { name: '工具' });

      expect(libraryLink).toHaveAttribute('aria-current', 'page');
      expect(toolsButton).not.toHaveAttribute('data-active');
    } finally {
      window.history.replaceState({}, '', previousPath);
    }
  });
});
