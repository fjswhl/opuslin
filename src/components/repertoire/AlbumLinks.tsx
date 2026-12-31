import { ArrowUpRight, LibraryBig } from 'lucide-react';
import { t, useLocale } from '../../i18n';
import { Button } from '../ui/button';
import {
  albumHref,
  albumTitle,
  useAlbumIndex,
  useScoreAlbum,
  useScoreAlbums,
  type Album,
} from './albumIndex';

const EMPTY_SCORES: readonly string[] = [];

export function AlbumLinks({
  scores,
  composer,
  collection,
  albumId,
}: {
  scores?: string[];
  composer?: string;
  collection?: string;
  albumId?: string;
}) {
  const single = useScoreAlbum(undefined, albumId);
  const byScores = useScoreAlbums(!albumId && scores?.length ? scores : EMPTY_SCORES);
  const { index } = useAlbumIndex(!albumId && !scores?.length && Boolean(composer || collection));
  const locale = useLocale();
  let albums: (Album | undefined)[];
  if (albumId) {
    albums = [single];
  } else if (scores) {
    const seen = new Map<string, Album>();
    for (const id of scores) {
      const a = byScores.get(id);
      if (a) seen.set(a.id, a);
    }
    albums = [...seen.values()];
  } else {
    albums = [
      index?.entries.find(
        ({ album }) =>
          album.composer === composer &&
          (album.name === collection || (collection && album.collections?.includes(collection))),
      )?.album,
    ];
  }
  return albums.map(
    (a) =>
      a && (
        <Button key={a.id} asChild variant="ghost" className="album-link">
          <a href={albumHref(a)}>
            <LibraryBig aria-hidden />
            {scores ? (
              <span>
                {t('作品集')} · {albumTitle(a, locale)}
              </span>
            ) : (
              t('查看作品集')
            )}
            <ArrowUpRight aria-hidden />
          </a>
        </Button>
      ),
  );
}
