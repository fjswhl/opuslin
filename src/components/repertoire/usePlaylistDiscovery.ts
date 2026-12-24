import { useEffect, useState } from 'react';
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
  const [playlists, setPlaylists] = useState<readonly CuratedPlaylistSummary[]>(
    showcase.playlists as unknown as readonly CuratedPlaylistSummary[],
  );
  const [totalPlaylists, setTotalPlaylists] = useState<number>(showcase.stats.playlists);

  useEffect(() => {
    const abort = new AbortController();
    fetchCuratedPlaylists({ featured: true }, abort.signal)
      .then((res) => {
        if (abort.signal.aborted) return;
        setPlaylists(res.items);
        setTotalPlaylists(res.total);
      })
      .catch(() => {
        /* Keep offline showcase snapshot if server is unreachable. */
      });
    return () => abort.abort();
  }, []);

  return { playlists, totalPlaylists };
}

export interface CuratedPlaylistStarterOptions {
  onStart?: () => void;
  onError?: (error: unknown) => void;
}

export function useCuratedPlaylistStarter(
  openScore: OpenScoreCallback,
  options?: CuratedPlaylistStarterOptions,
) {
  const locale = useLocale();
  const [startingPlaylist, setStartingPlaylist] = useState('');

  async function startPlaylist(playlistId: string, playOptions?: { shuffle?: boolean }) {
    if (startingPlaylist) return;
    setStartingPlaylist(playlistId);
    options?.onStart?.();
    try {
      const found = await fetchCuratedPlaylist(playlistId);
      if (!found) return;
      const built = buildCuratedPlaylistQueue(
        found,
        locale,
        playOptions?.shuffle ? { shuffle: true } : undefined,
      );
      if (built) openScore(built.startId, true, built.playback);
    } catch (error) {
      if (options?.onError) {
        options.onError(error);
      } else {
        throw error;
      }
    } finally {
      setStartingPlaylist((current) => (current === playlistId ? '' : current));
    }
  }

  return { startingPlaylist, startPlaylist };
}
