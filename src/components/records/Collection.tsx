import { normalizeSearch, searchTerms } from '../../../catalog/search';
import { ArrowUpRight, AudioLines, BookOpen, ChevronRight, Heart, Pause, Play } from 'lucide-react';
import { getLocale, t } from '../../i18n';
import { albums, matchingAlbums, togglePreview, useRecords } from '../../store/recordPlayer';
import { Button } from '../ui/button';
import { Jacket, Vinyl } from './Artwork';

type SavedScore = ReturnType<typeof useRecords.getState>['favorites'][number];
export function FavoriteButton({ score }: { score: SavedScore }) {
  const liked = useRecords((s) => s.favorites.some((x) => x.id === score.id));
  const label = t(
    liked ? '取消收藏《{0}》' : '收藏《{0}》',
    getLocale() === 'en' && score.nameEn ? score.nameEn : score.name,
  );
  return (
    <Button
      className="favorite"
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      aria-pressed={liked}
      onClick={() => useRecords.getState().toggleFavorite(score)}
    >
      <Heart fill={liked ? 'currentColor' : 'none'} />
    </Button>
  );
}
export function Caption({ index }: { index: number }) {
  const a = albums[index];
  return (
    <span className="trackname">
      <strong>{t(a.title)}</strong>
      <small>
        {a.artist} · {a.opus}
      </small>
    </span>
  );
}
function albumClip(index: number, clip: string) {
  return index === 0 && clip.startsWith('bwv846-') ? clip : albums[index].sample;
}
function showFeatured() {
  const s = useRecords.getState();
  if (!s.playing || !s.clip.startsWith('bwv846-')) s.play(albumClip(0, s.clip));
  location.hash = 'listen';
}
export function Discover({ search }: { search: string }) {
  const a = albums[0];
  const playing = useRecords((s) => s.playing && s.clip.startsWith('bwv846-'));
  const matches = matchingAlbums(search);
  const order = [1, 2, 3, 4, 0].filter((id) => matches.includes(id));
  return (
    <>
      {!search && (
        <section className="featured-record">
          <div className="featured-intro">
            <div className="kicker">
              <i className="press-dot" />
              {t('今日选曲')}
              <span />
              THE DAILY SPIN
            </div>
            <h1>{t(a.title)}</h1>
            <p>
              {t('约翰·塞巴斯蒂安·巴赫')} <span>/</span> {a.opus}
            </p>
            <div className="album-actions">
              <Button
                onClick={() =>
                  playing
                    ? useRecords.getState().pause()
                    : togglePreview(albumClip(0, useRecords.getState().clip))
                }
              >
                {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                {playing ? t('暂停') : t('播放片段')}
              </Button>
              <Button variant="outline" onClick={showFeatured}>
                <BookOpen />
                {t('跟谱听')}
              </Button>
            </div>
          </div>
          <Button
            className="record-art"
            variant="ghost"
            aria-label={t('打开今日唱片')}
            onClick={showFeatured}
          >
            <Vinyl />
          </Button>
        </section>
      )}
      {order.length > 0 && (
        <section className="album-shelf">
          <div className="shelf-heading">
            <h2>{search ? t('可试听的唱片') : t('换一首听听')}</h2>
            <Button asChild variant="ghost">
              <a href="#transcribe">
                <AudioLines />
                {t('从录音制谱')}
                <ArrowUpRight />
              </a>
            </Button>
          </div>
          <Albums ids={order} />
        </section>
      )}
    </>
  );
}
function Albums({ ids }: { ids: number[] }) {
  const clip = useRecords((s) => s.clip);
  const active = useRecords((s) => (s.playing ? s.clip : ''));
  return (
    <div className="albums">
      {ids.map((index) => {
        const album = albums[index];
        const sample = albumClip(index, clip);
        const playing = active === sample;
        return (
          <Button
            variant="ghost"
            className="album"
            key={album.score}
            aria-label={t(playing ? '暂停《{0}》' : '试听《{0}》', t(album.title))}
            aria-pressed={playing}
            onClick={() => togglePreview(sample)}
          >
            <span className="cover">
              <Jacket id={index} />
              <span className="cover-action">{playing ? <Pause /> : <Play />}</span>
            </span>
            <Caption index={index} />
          </Button>
        );
      })}
    </div>
  );
}
export function Collection({
  openScore,
  search,
  children,
}: {
  openScore: (id: string) => void;
  search: string;
  children: React.ReactNode;
}) {
  const favorites = useRecords((s) => s.favorites);
  const term = search.trim();
  const terms = searchTerms(term);
  const matchedAlbums = matchingAlbums(term);
  const rows = favorites.filter((f) => {
    const idx = albums.findIndex((a) => a.score === f.id);
    return (
      !term ||
      (idx !== -1 && matchedAlbums.includes(idx)) ||
      terms.every((word) => normalizeSearch(Object.values(f).join(' ')).includes(word))
    );
  });
  const ids = rows.map((f) => albums.findIndex((a) => a.score === f.id)).filter((i) => i !== -1);
  return (
    <section className="collection">
      <div className="page-title">
        <div>
          <div className="eyebrow">{t('本机收藏')}</div>
          <h1>{t('我的唱片')}</h1>
        </div>
        <Button asChild variant="outline">
          <a href="#library">
            {t('发现')}
            <ArrowUpRight />
          </a>
        </Button>
      </div>
      <div className="record-shelves">
        <div>
          {ids.length > 0 && <Albums ids={ids} />}
          <div className="shelf-heading">
            <h2>
              {t('收藏的曲谱')} · {rows.length}
            </h2>
          </div>
          {!rows.length && (
            <p className="empty-records">
              {term ? t('没有符合这些条件的曲谱。') : t('点曲目旁的爱心，把喜欢的作品收进这台设备。')}
            </p>
          )}
          {rows.map((row) => {
            const name =
              getLocale() === 'en'
                ? row.displayNameEn || row.nameEn || row.name
                : row.displayName || row.name;
            return (
              <div className="catalog-row" key={row.id}>
                <Button variant="ghost" className="favorite-row" onClick={() => openScore(row.id)}>
                  <BookOpen />
                  <span>{name}</span>
                  <ChevronRight />
                </Button>
                <FavoriteButton score={row} />
              </div>
            );
          })}
        </div>
        {children}
      </div>
    </section>
  );
}
