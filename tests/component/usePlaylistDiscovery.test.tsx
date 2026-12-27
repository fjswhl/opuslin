import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import showcase from '../../catalog/works/discover-showcase.json';
import {
  clearPlaylistClientCache,
  type CuratedPlaylist,
} from '@/components/repertoire/playlistCatalog';
import {
  useCuratedPlaylistStarter,
  useFeaturedPlaylists,
  useRandomLibraryStarter,
} from '@/components/repertoire/usePlaylistDiscovery';

const mockLoadAlbumIndex = vi.fn();
const mockPiecesFor = vi.fn();

vi.mock('@/components/repertoire/albumIndex', () => ({
  loadAlbumIndex: () => mockLoadAlbumIndex(),
}));

vi.mock('@/components/repertoire/browseIndex', () => ({
  piecesFor: (index: unknown, locale: unknown) => mockPiecesFor(index, locale),
}));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('usePlaylistDiscovery hooks', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearPlaylistClientCache();
    mockLoadAlbumIndex.mockReset();
    mockPiecesFor.mockReset();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('useFeaturedPlaylists initializes from showcase and refreshes from API', async () => {
    const liveItem = { ...showcase.playlists[0], id: 'live-featured', title: 'Live Featured' };
    globalThis.fetch = vi.fn().mockResolvedValue(
      jsonResponse({
        items: [liveItem],
        total: 42,
        filteredTotal: 1,
        categories: [{ id: 'essentials', count: 1 }],
        uniqueTracks: 10,
        source: 'd1',
      }),
    ) as typeof fetch;

    const { result } = renderHook(() => useFeaturedPlaylists());
    expect(result.current.playlists.length).toBe(showcase.playlists.length);
    expect(result.current.totalPlaylists).toBe(showcase.stats.playlists);

    await waitFor(() => {
      expect(result.current.totalPlaylists).toBe(42);
    });
    expect(result.current.playlists[0].id).toBe('live-featured');
  });

  it('useFeaturedPlaylists silently keeps offline showcase snapshot when API fails', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as typeof fetch;

    const { result } = renderHook(() => useFeaturedPlaylists());
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });
    expect(result.current.playlists.length).toBe(showcase.playlists.length);
    expect(result.current.totalPlaylists).toBe(showcase.stats.playlists);
  });

  it('useCuratedPlaylistStarter fetches detail, launches queue, and resets loading state on error', async () => {
    const sampleDetail: CuratedPlaylist = {
      id: 'sample-playlist',
      category: 'essentials',
      featured: true,
      accent: '#ab3018',
      title: 'Sample Playlist',
      tagline: 'Sample tagline',
      description: 'Sample description',
      trackCount: 2,
      composerCount: 2,
      estimatedMinutes: 5,
      covers: [],
      tracks: [
        { id: 'track_1', composer: 'Chopin', titleZh: '夜曲', titleEn: 'Nocturne' },
        { id: 'track_2', composer: 'Bach', titleZh: '前奏曲', titleEn: 'Prelude' },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue(jsonResponse(sampleDetail)) as typeof fetch;
    const openScore = vi.fn();

    const { result } = renderHook(() => useCuratedPlaylistStarter(openScore));
    await act(async () => {
      await result.current.startPlaylist('sample-playlist');
    });

    expect(openScore).toHaveBeenCalledTimes(1);
    expect(openScore).toHaveBeenCalledWith(
      'track_1',
      true,
      expect.objectContaining({
        playlistHref: '/playlists/sample-playlist',
        mode: 'sequential',
        ids: ['track_1', 'track_2'],
      }),
    );
    expect(result.current.startingPlaylist).toBe('');

    // Verify optional onError callback and finally cleanup
    clearPlaylistClientCache();
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('network')) as typeof fetch;
    const onStart = vi.fn();
    const onError = vi.fn();
    const { result: errResult } = renderHook(() =>
      useCuratedPlaylistStarter(openScore, { onStart, onError }),
    );
    await act(async () => {
      await errResult.current.startPlaylist('failing-playlist', { shuffle: true });
    });

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'network',
        playlistId: 'failing-playlist',
        shuffle: true,
        cause: expect.any(Error),
      }),
    );
    expect(errResult.current.startingPlaylist).toBe('');
    expect(errResult.current.playlistError).toEqual(
      expect.objectContaining({
        kind: 'network',
        playlistId: 'failing-playlist',
        shuffle: true,
        cause: expect.any(Error),
      }),
    );

    // Retry reuses the failed playlist ID and shuffle option
    clearPlaylistClientCache();
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(jsonResponse({ ...sampleDetail, id: 'failing-playlist' })) as typeof fetch;
    await act(async () => {
      await errResult.current.retryPlaylist();
    });
    expect(errResult.current.playlistError).toBeNull();
    expect(openScore).toHaveBeenCalledWith(
      expect.stringMatching(/^track_[12]$/),
      true,
      expect.objectContaining({
        playlistHref: '/playlists/failing-playlist',
        mode: 'shuffle',
      }),
    );

    // HTTP 404 returns null from fetchCuratedPlaylist -> typed not_found error
    clearPlaylistClientCache();
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 404 })) as typeof fetch;
    const onNotFoundError = vi.fn();
    const { result: notFoundResult } = renderHook(() =>
      useCuratedPlaylistStarter(openScore, { onError: onNotFoundError }),
    );
    await act(async () => {
      await notFoundResult.current.startPlaylist('missing-playlist');
    });
    expect(notFoundResult.current.startingPlaylist).toBe('');
    expect(notFoundResult.current.playlistError).toEqual({
      kind: 'not_found',
      playlistId: 'missing-playlist',
      shuffle: undefined,
    });
    expect(onNotFoundError).toHaveBeenCalledWith({
      kind: 'not_found',
      playlistId: 'missing-playlist',
      shuffle: undefined,
    });

    act(() => {
      notFoundResult.current.clearPlaylistError();
    });
    expect(notFoundResult.current.playlistError).toBeNull();

    // Verify omitting onError does not throw an unhandled rejection and still sets typed playlistError
    clearPlaylistClientCache();
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as typeof fetch;
    const { result: defaultErrResult } = renderHook(() => useCuratedPlaylistStarter(openScore));
    await act(async () => {
      await defaultErrResult.current.startPlaylist('offline-playlist');
    });
    expect(defaultErrResult.current.playlistError).toEqual(
      expect.objectContaining({
        kind: 'network',
        playlistId: 'offline-playlist',
        cause: expect.any(Error),
      }),
    );
    expect(defaultErrResult.current.startingPlaylist).toBe('');
  });

  it('useRandomLibraryStarter lazily loads indices, builds shuffled queue, and resets roaming state', async () => {
    mockLoadAlbumIndex.mockResolvedValue({ fakeIndex: true });
    mockPiecesFor.mockReturnValue({
      pieces: [
        { id: 'p1', name: 'Piece 1', composer: 'Chopin' },
        { id: 'p2', name: 'Piece 2', composer: 'Bach' },
      ],
    });
    const openScore = vi.fn();

    const { result } = renderHook(() => useRandomLibraryStarter(openScore));
    expect(result.current.roaming).toBe(false);

    await act(async () => {
      await result.current.startRandomLibrary();
    });

    expect(mockLoadAlbumIndex).toHaveBeenCalledTimes(1);
    expect(mockPiecesFor).toHaveBeenCalledTimes(1);
    expect(openScore).toHaveBeenCalledTimes(1);
    expect(openScore).toHaveBeenCalledWith(
      expect.stringMatching(/^p[12]$/),
      true,
      expect.objectContaining({
        playlistHref: '/browse/all',
        mode: 'shuffle',
      }),
    );
    expect(result.current.roaming).toBe(false);
    expect(result.current.roamError).toBeNull();
  });

  it('useRandomLibraryStarter catches loadAlbumIndex errors, sets roamError, and clears on retry or clearRoamError', async () => {
    const err = new Error('catalog offline');
    mockLoadAlbumIndex.mockRejectedValueOnce(err);
    const openScore = vi.fn();
    const onStart = vi.fn();
    const onError = vi.fn();

    const { result } = renderHook(() => useRandomLibraryStarter(openScore, { onStart, onError }));

    await act(async () => {
      await result.current.startRandomLibrary();
    });

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(err);
    expect(result.current.roaming).toBe(false);
    expect(result.current.roamError).toBe(err);
    expect(openScore).not.toHaveBeenCalled();

    act(() => {
      result.current.clearRoamError();
    });
    expect(result.current.roamError).toBeNull();
  });
});
