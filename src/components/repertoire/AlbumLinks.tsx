import { ArrowUpRight, LibraryBig } from 'lucide-react';
import { t, useLocale } from '../../i18n';
import { Button } from '../ui/button';
import { albumHref, albumTitle, useAlbumIndex } from './albumIndex';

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
  const { index } = useAlbumIndex();
  const locale = useLocale();
  if (!index) return null;
  const albums = albumId
    ? [index.byId.get(albumId)]
    : scores
      ? [...new Set(scores.map((id) => index.byScore.get(id)))]
      : [
          index.entries.find(
            ({ album }) =>
              album.composer === composer &&
              (album.name === collection ||
                (collection && album.collections?.includes(collection))),
          )?.album,
        ];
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
