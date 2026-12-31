import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HeaderMenu } from '@/components/records/HeaderMenu';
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

  it('keeps catalog search collapsed by default with a working search-toggle and stays open while a query is active', () => {
    const catalogPages: Page[] = ['browse', 'works', 'albums', 'composers', 'playlists'];
    for (const page of catalogPages) {
      const setQuery = vi.fn();
      const { unmount } = render(
        <RecordHeader {...baseProps} page={page} detail={false} setQuery={setQuery} />,
      );
      const header = document.querySelector('header.record-header')!;
      expect(header, `route ${page}`).not.toHaveAttribute('data-compact-search');
      const toggle = header.querySelector<HTMLButtonElement>('button.search-toggle');
      const form = header.querySelector<HTMLFormElement>('form.record-search');
      expect(toggle, `route ${page} toggle`).not.toBeNull();
      expect(toggle, `route ${page} collapsed`).toHaveAttribute('aria-expanded', 'false');
      expect(form, `route ${page} form`).not.toHaveClass('is-open');

      fireEvent.click(toggle!);
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(form).toHaveClass('is-open');

      const input = screen.getByRole('textbox');
      fireEvent.change(input, { target: { value: 'chopin' } });
      expect(setQuery).toHaveBeenCalledWith('chopin');

      // Clicking cancel collapses search and clears live filter
      fireEvent.click(toggle!);
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(form).not.toHaveClass('is-open');
      expect(setQuery).toHaveBeenLastCalledWith('');

      // Re-open and dismiss with Escape
      fireEvent.click(toggle!);
      expect(form).toHaveClass('is-open');
      fireEvent.keyDown(input, { key: 'Escape' });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(form).not.toHaveClass('is-open');
      unmount();
    }

    // Active query keeps search open by default
    const { unmount } = render(
      <RecordHeader {...baseProps} page="playlists" detail={false} query="nocturne" />,
    );
    const header = document.querySelector('header.record-header')!;
    expect(header.querySelector('button.search-toggle')).toHaveAttribute('aria-expanded', 'true');
    expect(header.querySelector('form.record-search')).toHaveClass('is-open');
    unmount();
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

  it('marks Tools active on studio, identify, and transcribe while keeping browse highlighted under Library', () => {
    for (const toolPage of ['identify', 'transcribe', 'studio'] as const) {
      const { unmount } = render(
        <RecordHeader {...baseProps} page={toolPage} detail={false} />,
      );
      const toolsTrigger = document.querySelector('header.record-header .nav-tools-trigger');
      const libraryLink = document.querySelector('header.record-header a.library-nav');
      expect(toolsTrigger, `route ${toolPage} tools active`).toHaveAttribute('data-active', 'true');
      expect(libraryLink, `route ${toolPage} library inactive`).not.toHaveAttribute('aria-current');
      unmount();
    }

    const { unmount } = render(
      <RecordHeader {...baseProps} page="browse" detail={false} />,
    );
    const toolsTrigger = document.querySelector('header.record-header .nav-tools-trigger');
    const libraryLink = document.querySelector('header.record-header a.library-nav');
    expect(toolsTrigger).not.toHaveAttribute('data-active');
    expect(libraryLink).toHaveAttribute('aria-current', 'page');
    unmount();
  });

  it('lists only audio and creation tools (Identify, Transcribe, Import score, Studio) in desktop and mobile menus', () => {
    for (const kind of ['tools', 'more'] as const) {
      const { unmount } = render(
        <HeaderMenu
          kind={kind}
          open={true}
          onOpenChange={vi.fn()}
          page="studio"
          hasAccount={false}
          pipelineBusy={false}
          importScore={vi.fn()}
          trigger={<button type="button">Trigger</button>}
        />,
      );
      const nav = document.querySelector('.record-menu nav');
      expect(nav, `${kind} menu nav`).not.toBeNull();
      const hrefs = [...nav!.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      expect(hrefs).toContain('/identify');
      expect(hrefs).toContain('/transcribe');
      expect(hrefs).toContain('/studio');
      expect(hrefs).not.toContain('/browse/scores');
      expect(hrefs).not.toContain('/composers');
      expect(screen.getByRole('button', { name: '导入乐谱 (.ly / .mid / MusicXML)' })).toBeInTheDocument();
      if (kind === 'tools') {
        expect(nav!.querySelector('a[href="/studio"]')).toHaveAttribute('aria-current', 'page');
      }
      unmount();
    }
  });
});
