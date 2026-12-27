import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowseBack } from '@/components/repertoire/browseReturn';
import { useListReturn } from '@/components/repertoire/useListReturn';
import { RecordHeader } from '@/components/records/RecordHeader';

function ListHarness({ detail, ready = true }: { detail: boolean; ready?: boolean }) {
  const remember = useListReturn(detail, ready);
  if (detail) return <div data-testid="detail">Detail view</div>;
  return (
    <div>
      <button id="item-1" type="button" onClick={remember}>
        Item 1
      </button>
      <button id="item-2" type="button" onClick={remember}>
        Item 2
      </button>
    </div>
  );
}

describe('catalog filter persistence primitives', () => {
  beforeEach(() => {
    history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
  });

  it('BrowseBack matches browseOrigin by canonical pathname even after query parameters change', () => {
    history.replaceState(
      { browseOrigin: { from: '/', to: '/browse/scores', title: '发现' } },
      '',
      '/browse/scores?genre=nocturne&pages=2',
    );
    render(<BrowseBack />);
    const link = screen.getByRole('link', { name: '发现' });
    expect(link).toHaveAttribute('href', '/');
  });

  it('BrowseBack falls back to /browse when browseOrigin is absent or for another route', () => {
    history.replaceState(null, '', '/browse/scores?genre=nocturne');
    render(<BrowseBack />);
    const link = screen.getByRole('link', { name: '曲库' });
    expect(link).toHaveAttribute('href', '/browse');
  });

  it('useListReturn persists scroll and keyboard focus in history.state across unmount and remount', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 420 });

    const { unmount } = render(<ListHarness detail={false} />);
    const item2 = screen.getByRole('button', { name: 'Item 2' });
    // detail: 0 simulates keyboard activation
    fireEvent.click(item2, { detail: 0 });
    expect(history.state?.listReturn).toEqual({ id: 'item-2', keyboard: true, y: 420 });

    // Unmount (as happens when navigating to /editor/:id)
    unmount();

    // Remount while data is still loading (ready=false): should not restore yet
    const { rerender } = render(<ListHarness detail={false} ready={false} />);
    expect(scrollToSpy).not.toHaveBeenCalled();

    // Once data finishes loading (ready=true): restores scroll and focus, then clears state
    rerender(<ListHarness detail={false} ready={true} />);
    expect(scrollToSpy).toHaveBeenCalledWith(0, 420);
    expect(document.activeElement?.id).toBe('item-2');
    expect(history.state?.listReturn).toBeUndefined();
  });

  it('RecordHeader Tools menu records browseOrigin in history.state when navigating from Discover to /browse/scores', async () => {
    history.replaceState(null, '', '/');
    render(
      <RecordHeader
        page="library"
        detail={false}
        query=""
        setQuery={() => {}}
        resetSearch={() => {}}
        importScore={() => {}}
        pipelineBusy={false}
        online={true}
        hasAccount={false}
      />,
    );

    const toolsTrigger = screen.getByRole('button', { name: '工具' });
    fireEvent.click(toolsTrigger);

    const scoresLink = await screen.findByRole('link', { name: '筛选曲谱' });
    fireEvent.click(scoresLink);

    expect(location.pathname).toBe('/browse/scores');
    expect(history.state?.browseOrigin).toEqual({
      from: '/',
      to: '/browse/scores',
      title: '发现',
    });
  });
});
