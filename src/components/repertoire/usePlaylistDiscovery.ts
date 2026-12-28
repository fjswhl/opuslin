import { useCallback, useEffect, useState } from 'react';
import showcase from '../../../catalog/works/discover-showcase.json';
import { useLocale } from '../../i18n';
import type { AlbumPlayback } from '../../store/useScoreStore';
import {
  buildCuratedPlaylistQueue,
  fetchCuratedPlaylist,
  fetchCuratedPlaylists,
  type CuratedPlaylistSummary,
} from './playlistCatalog';

export { useRandomLibraryStarter } from './useRandomLibraryStarter';

type OpenScoreCallback = (id: string, play: boolean, playback?: AlbumPlayback) => void;

export function useFeaturedPlaylists() {
  const locale = useLocale();
  const [playlists, setPlaylists] = useState<readonly CuratedPlaylistSummary[]>(
    showcase.playlists as unknown as readonly CuratedPlaylistSummary[],
  );
  const [totalPlaylists, setTotalPlaylists] = useState<number>(showcase.stats.playlists);

  useEffect(() => {
    const abort = new AbortController();
    fetchCuratedPlaylists({ featured: true, lang: locale }, abort.signal)
      .then((res) => {
        if (abort.signal.aborted) return;
        if (res.items.length > 0) {
          setPlaylists(res.items);
          if (res.total > 0) setTotalPlaylists(res.total);
        }
      })
      .catch(() => {
        /* Keep offline showcase snapshot if server is unreachable. */
      });
    return () => abort.abort();
  }, [locale]);

  return { playlists, totalPlaylists };
}

export type CuratedPlaylistErrorKind = 'not_found' | 'network';

export interface CuratedPlaylistError {
  kind: CuratedPlaylistErrorKind;
  playlistId: string;
  shuffle?: boolean;
  cause?: unknown;
}

export interface CuratedPlaylistStarterOptions {
  onStart?: () => void;
  onError?: (error: CuratedPlaylistError) => void;
}

export function useCuratedPlaylistStarter(
  openScore: OpenScoreCallback,
  options?: CuratedPlaylistStarterOptions,
) {
  const locale = useLocale();
  const [startingPlaylist, setStartingPlaylist] = useState('');
  const [playlistError, setPlaylistError] = useState<CuratedPlaylistError | null>(null);

  const clearPlaylistError = useCallback(() => {
    setPlaylistError(null);
  }, []);

  async function startPlaylist(
    playlistId: string,
    playOptions?: { shuffle?: boolean; bypassCache?: boolean },
  ) {
    if (startingPlaylist) return;
    setStartingPlaylist(playlistId);
    setPlaylistError(null);
    options?.onStart?.();
    try {
      const found = await fetchCuratedPlaylist(
        playlistId,
        undefined,
        playOptions?.bypassCache ? { bypassCache: true } : undefined,
      );
      if (!found) {
        const notFoundError: CuratedPlaylistError = {
          kind: 'not_found',
          playlistId,
          shuffle: playOptions?.shuffle,
        };
        setPlaylistError(notFoundError);
        options?.onError?.(notFoundError);
        return;
      }
      const built = buildCuratedPlaylistQueue(
        found,
        locale,
        playOptions?.shuffle ? { shuffle: true } : undefined,
      );
      if (built) openScore(built.startId, true, built.playback);
    } catch (error) {
      const networkError: CuratedPlaylistError = {
        kind: 'network',
        playlistId,
        shuffle: playOptions?.shuffle,
        cause: error,
      };
      setPlaylistError(networkError);
      options?.onError?.(networkError);
    } finally {
      setStartingPlaylist((current) => (current === playlistId ? '' : current));
    }
  }

  function retryPlaylist() {
    if (!playlistError) return Promise.resolve();
    return startPlaylist(playlistError.playlistId, {
      ...(playlistError.shuffle ? { shuffle: true } : {}),
      bypassCache: true,
    });
  }

  return {
    startingPlaylist,
    startPlaylist,
    retryPlaylist,
    playlistError,
    clearPlaylistError,
  };
}
