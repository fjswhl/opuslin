import { useState } from 'react';
import { composerName } from '../../engine/presets';
import { t, useLocale } from '../../i18n';
import type { AlbumPlayback } from '../../store/useScoreStore';

type OpenScoreCallback = (id: string, play: boolean, playback?: AlbumPlayback) => void;

export function useRandomLibraryStarter(openScore: OpenScoreCallback) {
  const locale = useLocale();
  const [roaming, setRoaming] = useState(false);

  async function startRandomLibrary() {
    if (roaming) return;
    setRoaming(true);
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
    } finally {
      setRoaming(false);
    }
  }

  return { roaming, startRandomLibrary };
}
