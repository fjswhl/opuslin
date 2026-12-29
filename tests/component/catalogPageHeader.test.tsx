import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CatalogPageHeader } from '@/components/repertoire/CatalogPageHeader';
import { RecordHeader } from '@/components/records/RecordHeader';

describe('CatalogPageHeader', () => {
  it('renders back link, press-dot kicker, h1 title, count, and right-aligned actions', () => {
    render(
      <CatalogPageHeader
        back
        kicker="乐谱"
        title="筛选曲谱"
        count="4,323 部作品"
        actions={<button type="button">导入</button>}
      />,
    );

    const heading = screen.getByRole('heading', { level: 1, name: '筛选曲谱' });
    expect(heading).toHaveClass('catalog-page-title');
    expect(screen.getByRole('link', { name: '曲库' })).toHaveAttribute('href', '/browse');
    expect(screen.getByText('4,323 部作品')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('button', { name: '导入' })).toBeInTheDocument();
    expect(document.querySelector('.catalog-page-header .kicker .press-dot')).not.toBeNull();
  });

  it('omits optional back link, count, and actions when not provided', () => {
    render(<CatalogPageHeader kicker="曲库" title="整套听" />);

    expect(screen.getByRole('heading', { level: 1, name: '整套听' })).toBeInTheDocument();
    expect(document.querySelector('.catalog-page-back')).toBeNull();
    expect(document.querySelector('.catalog-page-count')).toBeNull();
    expect(document.querySelector('.catalog-page-actions')).toBeNull();
  });
});

describe('RecordHeader /picks active navigation state', () => {
  it('marks Discover with aria-current="page" on both library and picks routes', () => {
    const baseProps = {
      detail: false,
      query: '',
      setQuery: vi.fn(),
      submitSearch: vi.fn(),
      resetSearch: vi.fn(),
      importScore: vi.fn(),
      pipelineBusy: false,
      online: true,
      hasAccount: false,
    };

    const { rerender } = render(<RecordHeader {...baseProps} page="picks" />);
    expect(screen.getByRole('link', { name: '发现' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: '曲库' })).not.toHaveAttribute('aria-current');

    rerender(<RecordHeader {...baseProps} page="library" />);
    expect(screen.getByRole('link', { name: '发现' })).toHaveAttribute('aria-current', 'page');

    rerender(<RecordHeader {...baseProps} page="browse" />);
    expect(screen.getByRole('link', { name: '发现' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: '曲库' })).toHaveAttribute('aria-current', 'page');
  });
});
