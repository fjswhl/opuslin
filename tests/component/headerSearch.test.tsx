import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RecordHeader } from '@/components/records/RecordHeader';
import { searchHref, urlSearchQuery, type Page } from '@/navigation';

const baseProps = {
  query: '',
  setQuery: vi.fn(),
  submitSearch: vi.fn(),
  resetSearch: vi.fn(),
  importScore: vi.fn(),
  pipelineBusy: false,
  online: true,
  hasAccount: false,
};

describe('navigation URL search query helpers', () => {
  it('reads, updates, and clears ?q= while preserving other query parameters', () => {
    expect(urlSearchQuery('')).toBe('');
    expect(urlSearchQuery('?q=chopin')).toBe('chopin');
    expect(urlSearchQuery('?part=2&q=nocturne')).toBe('nocturne');

    expect(searchHref('/browse', '  Chopin  ')).toBe('/browse?q=Chopin');
    expect(searchHref('/browse/', 'chopin', '?part=2')).toBe('/browse?part=2&q=chopin');
    expect(searchHref('/browse', '   ', '?part=2&q=chopin')).toBe('/browse?part=2');
    expect(searchHref('/playlists', '', '?q=sleep')).toBe('/playlists');
  });
});

describe('RecordHeader search behavior', () => {
  it('gates live search updates on IME compositionstart / compositionend', () => {
    const setQuery = vi.fn();
    const submitSearch = vi.fn();
    render(
      <RecordHeader
        {...baseProps}
        page="browse"
        detail={false}
        setQuery={setQuery}
        submitSearch={submitSearch}
      />,
    );

    const input = screen.getByRole('textbox');
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: 'xiao' } });
    expect(input).toHaveValue('xiao');
    expect(setQuery).not.toHaveBeenCalled();

    // Pressing Enter during composition must not submit
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(submitSearch).not.toHaveBeenCalled();

    fireEvent.compositionEnd(input, { target: { value: '肖邦' } });
    expect(input).toHaveValue('肖邦');
    expect(setQuery).toHaveBeenCalledTimes(1);
    expect(setQuery).toHaveBeenCalledWith('肖邦');
  });

  it('holds local draft without calling setQuery on Discover and detail routes until submit', () => {
    const setQuery = vi.fn();
    const submitSearch = vi.fn();
    const { rerender } = render(
      <RecordHeader
        {...baseProps}
        page="library"
        detail={false}
        setQuery={setQuery}
        submitSearch={submitSearch}
      />,
    );

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'chopin' } });
    expect(input).toHaveValue('chopin');
    expect(setQuery).not.toHaveBeenCalled();
    expect(submitSearch).not.toHaveBeenCalled();

    // Submit button and clear button appear when draft is non-empty
    expect(screen.getByRole('button', { name: '清除搜索' })).toBeInTheDocument();
    fireEvent.submit(input.closest('form')!);
    expect(submitSearch).toHaveBeenCalledWith('chopin');

    // Detail route collapses search and only submits on form submit
    setQuery.mockClear();
    submitSearch.mockClear();
    rerender(
      <RecordHeader
        {...baseProps}
        page="albums"
        detail={true}
        setQuery={setQuery}
        submitSearch={submitSearch}
      />,
    );
    const header = document.querySelector('header.record-header');
    expect(header).toHaveAttribute('data-compact-search', 'true');
    const toggle = header!.querySelector<HTMLButtonElement>('button.search-toggle');
    expect(toggle).not.toBeNull();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle!);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const detailInput = screen.getByRole('textbox');
    fireEvent.change(detailInput, { target: { value: 'n' } });
    expect(setQuery).not.toHaveBeenCalled();
    expect(submitSearch).not.toHaveBeenCalled();

    fireEvent.submit(detailInput.closest('form')!);
    expect(submitSearch).toHaveBeenCalledWith('n');
  });

  it('renders a compact search trigger on all eight non-catalog routes', () => {
    const nonCatalogPages: Page[] = [
      'listen',
      'editor',
      'studio',
      'transcribe',
      'identify',
      'profile',
      'picks',
      'about',
    ];
    for (const page of nonCatalogPages) {
      const { unmount } = render(
        <RecordHeader {...baseProps} page={page} detail={false} />,
      );
      const header = document.querySelector('header.record-header');
      expect(header, `route ${page}`).toHaveAttribute('data-compact-search', 'true');
      const toggle = header!.querySelector<HTMLButtonElement>('button.search-toggle');
      expect(toggle, `route ${page} toggle`).not.toBeNull();
      expect(header!.querySelector('form.record-search'), `route ${page} form`).not.toBeNull();
      unmount();
    }
  });
});
