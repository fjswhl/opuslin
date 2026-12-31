import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@/i18n';
import { indexAlbums, type Album, type AlbumIndex } from '@/components/repertoire/albumIndex';
import * as browseIndex from '@/components/repertoire/browseIndex';

const mockUseAlbumIndex = vi.fn();

vi.mock('@/components/repertoire/albumIndex', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/repertoire/albumIndex')>();
  return {
    ...actual,
    useAlbumIndex: () => mockUseAlbumIndex(),
  };
});

vi.mock('@/components/repertoire/useWorks', () => ({
  useWorks: () => ({
    result: { rows: [], total: 0, error: '' },
    restart: vi.fn(),
  }),
}));

import Browse from '@/components/repertoire/Browse';

function buildSyntheticIndex(count = 40): AlbumIndex {
  const albums: Album[] = [];
  for (let i = 0; i < count; i++) {
    const composer = i % 3 === 0 ? 'Chopin' : i % 3 === 1 ? 'Bach' : 'UnknownComposer';
    const isNocturne = i % 2 === 0;
    albums.push({
      id: `album-${i}`,
      composer,
      name: isNocturne ? `夜曲第 ${i + 1} 号` : `前奏曲第 ${i + 1} 号`,
      en: isNocturne ? `Nocturne No. ${i + 1}` : `Prelude No. ${i + 1}`,
      tracked: true,
      tracks: [
        {
          name: isNocturne ? `夜曲第 ${i + 1} 号` : `前奏曲第 ${i + 1} 号`,
          en: isNocturne ? `Nocturne No. ${i + 1}` : `Prelude No. ${i + 1}`,
          scores: [
            [
              `score_${i}`,
              isNocturne ? `夜曲第 ${i + 1} 号` : `前奏曲第 ${i + 1} 号`,
              isNocturne ? `Nocturne No. ${i + 1}` : `Prelude No. ${i + 1}`,
            ],
          ],
        },
      ],
    });
  }
  return indexAlbums(albums, {});
}

describe('Browse memoization and precomputed counts', () => {
  beforeEach(() => {
    setLocale('zh-CN');
    sessionStorage.clear();
    window.history.replaceState(null, '', '/browse/all');
    mockUseAlbumIndex.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not re-run inCycleOrder or Intl.Collator when clicking Load More in Browser', async () => {
    const user = userEvent.setup();
    const index = buildSyntheticIndex(40);
    mockUseAlbumIndex.mockReturnValue({ index, failed: false, retry: vi.fn() });

    const inCycleSpy = vi.spyOn(browseIndex, 'inCycleOrder');
    const collatorSpy = vi.spyOn(Intl, 'Collator');

    const { container } = render(<Browse pathname="/browse/all" search="" openScore={vi.fn()} />);

    expect(container.querySelectorAll('.browse-row[data-piece]').length).toBe(24);
    const initialInCycleCalls = inCycleSpy.mock.calls.length;
    expect(initialInCycleCalls).toBeGreaterThan(0);

    inCycleSpy.mockClear();
    collatorSpy.mockClear();

    const loadMoreBtn = screen.getByRole('button', { name: /加载更多/ });
    await user.click(loadMoreBtn);

    expect(container.querySelectorAll('.browse-row[data-piece]').length).toBeGreaterThan(24);
    expect(inCycleSpy).not.toHaveBeenCalled();
    expect(collatorSpy).not.toHaveBeenCalled();
  });

  it('does not re-run inCycleOrder or Intl.Collator when toggling filter drawer in Browser', async () => {
    const user = userEvent.setup();
    const index = buildSyntheticIndex(40);
    mockUseAlbumIndex.mockReturnValue({ index, failed: false, retry: vi.fn() });
    window.history.replaceState(null, '', '/browse/genre/nocturne');

    const inCycleSpy = vi.spyOn(browseIndex, 'inCycleOrder');
    const collatorSpy = vi.spyOn(Intl, 'Collator');

    render(<Browse pathname="/browse/genre/nocturne" search="" openScore={vi.fn()} />);

    const toggleBtn = screen.getByRole('button', { name: /筛选/ });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    inCycleSpy.mockClear();
    collatorSpy.mockClear();

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(inCycleSpy).not.toHaveBeenCalled();
    expect(collatorSpy).not.toHaveBeenCalled();

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(inCycleSpy).not.toHaveBeenCalled();
    expect(collatorSpy).not.toHaveBeenCalled();
  });

  it('renders Genres and Eras counts from precomputed maps without scanning data.pieces', () => {
    const index = buildSyntheticIndex(30);
    const realCatalogue = browseIndex.piecesFor(index, 'zh-CN');
    const filterSpy = vi.spyOn(realCatalogue.pieces, 'filter');
    const piecesForSpy = vi.spyOn(browseIndex, 'piecesFor').mockReturnValue(realCatalogue);
    mockUseAlbumIndex.mockReturnValue({ index, failed: false, retry: vi.fn() });

    const { rerender } = render(<Browse pathname="/browse/genres" search="" openScore={vi.fn()} />);
    // Browser still computes `available` once via pieces.filter, so reset before checking Genres/Eras re-renders
    const nocturneCount = realCatalogue.genreCounts.get('nocturne') ?? 0;
    expect(document.getElementById('genre-nocturne')?.textContent).toContain(
      `${nocturneCount} 首可听`,
    );

    filterSpy.mockClear();
    rerender(<Browse pathname="/browse/periods" search="" openScore={vi.fn()} />);
    // Navigating between /browse/genres and /browse/periods keeps view.genre/view.period unchanged,
    // so Browser's memoized `available` does not re-filter and Eras reads periodCounts directly.
    expect(filterSpy).not.toHaveBeenCalled();

    const romanticCount = realCatalogue.periodCounts.get('romantic') ?? 0;
    expect(document.getElementById('period-romantic')?.textContent).toContain(
      `${romanticCount} 首可听`,
    );

    const unknownCount = realCatalogue.periodCounts.get('unknown') ?? 0;
    expect(unknownCount).toBeGreaterThan(0);
    expect(document.getElementById('period-unknown')?.textContent).toContain(`${unknownCount}`);
    piecesForSpy.mockRestore();
  });

  it('renders SearchResults with deferred search term', () => {
    const index = buildSyntheticIndex(10);
    mockUseAlbumIndex.mockReturnValue({ index, failed: false, retry: vi.fn() });

    const { container } = render(
      <Browse pathname="/browse" search="Nocturne" openScore={vi.fn()} />,
    );

    expect(container.querySelector('.browse-results')?.getAttribute('data-query')).toBe('Nocturne');
    expect(container.querySelectorAll('.browse-row[data-piece]').length).toBeGreaterThan(0);
  });
});
