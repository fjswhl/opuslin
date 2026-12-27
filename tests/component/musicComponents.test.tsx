import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouteSkeleton, type RouteSkeletonVariant } from '@/components/RouteSkeleton';
import { KeyName, Signature, staffDegree } from '@/components/music/KeySignature';
import { PieceHeading } from '@/components/music/PieceHeading';
import { StandLink } from '@/components/music/StandLink';
import { Discover } from '@/components/records/Collection';
import DiscoverShowcase from '@/components/records/DiscoverShowcase';
import { RecordHeader } from '@/components/records/RecordHeader';
import { clearEditorialClientCache } from '@/components/repertoire/editorialCatalog';
import { expectNoA11yViolations } from '../helpers/a11y';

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
    const eMajor = {
      delta: 4,
      steps: 2,
      semitones: 4,
      key: 4,
      minor: false,
      tonic: 'E',
      known: true,
    };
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
        <PieceHeading cover={1} artist="Frédéric Chopin" title="降E大调夜曲 · Op. 9 No. 2" />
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
