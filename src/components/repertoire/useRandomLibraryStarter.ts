import { useCallback, useState } from 'react';
import { composerName } from '../../engine/presets';
import { t, useLocale } from '../../i18n';
import type { AlbumPlayback } from '../../store/useScoreStore';

type OpenScoreCallback = (id: string, play: boolean, playback?: AlbumPlayback) => void;

export interface RandomLibraryStarterOptions {
  onStart?: () => void;
  onError?: (error: unknown) => void;
}

export function useRandomLibraryStarter(
  openScore: OpenScoreCallback,
  options?: RandomLibraryStarterOptions,
) {
  const locale = useLocale();
  const [roaming, setRoaming] = useState(false);
  const [roamError, setRoamError] = useState<unknown>(null);

  const clearRoamError = useCallback(() => {
    setRoamError(null);
  }, []);

  async function startRandomLibrary() {
    if (roaming) return;
    setRoaming(true);
    setRoamError(null);
    options?.onStart?.();
    try {
      const [{ loadAlbumIndex }, { piecesFor }, { buildShuffledPlaylist }] = await Promise.all([
        import('./albumIndex'),
        import('./browseIndex'),
        import('../../engine/playlist'),
      ]);
      const index = await loadAlbumIndex();
      const { pieces } = piecesFor(index, locale);
      const playlist = buildShuffledPlaylist(
        pieces.map((p) => ({
          id: p.id,
          title: p.name,
          subtitle: composerName(p.composer),
          composer: p.composer,
        })),
        {
          title: t('全库随心听'),
          href: '/browse/all',
          maxSize: 60,
          diversifyComposers: true,
        },
      );
      if (playlist) openScore(playlist.startId, true, playlist);
    } catch (error) {
      setRoamError(error);
      options?.onError?.(error);
    } finally {
      setRoaming(false);
    }
  }

  return { roaming, startRandomLibrary, roamError, clearRoamError };
}
