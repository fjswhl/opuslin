import { lazy, Suspense, useState, useEffect } from 'react';
import { ArrowUpRight, BookOpen, Heart, LoaderCircle, Pause, Play, Plus, Shuffle, X } from 'lucide-react';
import { getLocale, isChineseLocale, showsLocalizedComposer, t, useLocale, type MessageKey } from '../../i18n';
import { editorHref } from '../../navigation';
import { getCachedIndex } from '../../engine/audioCache';
import { buildFeaturedPicksQueue, usePlaybackStore } from '../../store/playbackStore';
import { albums, clock, daily, matchingAlbums, seconds, useRecords, useSetlists, type SetlistItemRef } from '../../store/recordPlayer';
import type { AlbumPlayback, PlaybackHandoff } from '../../store/useScoreStore';
import { Button } from '../ui/button';
import { Jacket, Vinyl } from './Artwork';

const AddToSetlistPopover = lazy(() => import('./AddToSetlistPopover'));

export function AddToSetlistButton({ item }: { item: SetlistItemRef }) {
  const [open, setOpen] = useState(false);
  const inSetlist = useSetlists((s) =>
    s.setlists.some((sl) => sl.items.some((x) => x.kind === item.kind && x.id === item.id)),
  );
  const locale = getLocale();
  const label = t('将《{0}》加入曲单', !isChineseLocale(locale) && item.titleEn ? item.titleEn : item.title);
  return (
    <span className="setlist-trigger-wrap">
      <Button
        className="setlist-trigger"
        variant="ghost"
        size="icon"
        data-in-setlist={inSetlist ? 'true' : undefined}
        title={label}
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        <Plus aria-hidden />
      </Button>
      {open && (
        <Suspense fallback={null}>
          <AddToSetlistPopover item={item} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </span>
  );
}

type SavedScore = ReturnType<typeof useRecords.getState>['favorites'][number];
export function FavoriteButton({ score, hideSetlist = false }: { score: SavedScore; hideSetlist?: boolean }) {
  const liked = useRecords((s) => s.favorites.some((x) => x.id === score.id));
  const locale = getLocale();
  const displayName = !isChineseLocale(locale) && score.nameEn ? score.nameEn : score.name;
  const label = t(liked ? '取消收藏《{0}》' : '收藏《{0}》', displayName);
  const albumIdx = albums.findIndex((a) => a.score === score.id);
  const setlistItem: SetlistItemRef = {
    kind: 'score',
    id: score.id,
    title: score.displayName || score.name,
    titleEn: score.displayNameEn || score.nameEn,
    composer: score.composer,
    seconds: albumIdx >= 0 ? seconds(albumIdx) : undefined,
  };
  return (
    <span className="favorite-group">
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
      {!hideSetlist && <AddToSetlistButton item={setlistItem} />}
    </span>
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
export function Discover({
  search,
  openScore,
}: {
  search: string;
  openScore: (id: string, play?: boolean | PlaybackHandoff, playback?: AlbumPlayback) => void;
}) {
  const [index, choose] = useState(daily);
  const [roaming, setRoaming] = useState(false);
  const [roamError, setRoamError] = useState<unknown>(null);
  const locale = useLocale();
  const clearRoamError = () => setRoamError(null);
  async function startRandomLibrary() {
    if (roaming) return;
    setRoaming(true);
    setRoamError(null);
    try {
      const [{ loadAlbumIndex }, { piecesFor }, { buildShuffledPlaylist }, { composerName }] = await Promise.all([
        import('../repertoire/albumIndex'),
        import('../repertoire/browseIndex'),
        import('../../engine/playlist'),
        import('../../engine/presets'),
      ]);
      const { pieces } = piecesFor(await loadAlbumIndex(), locale);
      const playlist = buildShuffledPlaylist(
        pieces.map((p) => ({
          id: p.id,
          title: p.name,
          subtitle: composerName(p.composer),
          composer: p.composer,
        })),
        { title: t('全库随心听'), href: '/browse/all', maxSize: 60, diversifyComposers: true },
      );
      if (playlist) openScore(playlist.startId, true, playlist);
    } catch (error) {
      setRoamError(error);
    } finally {
      setRoaming(false);
    }
  }
  useEffect(() => {
    const timer = window.setInterval(() => choose(daily()), 60000);
    return () => clearInterval(timer);
  }, []);
  const a = albums[index];
  const playing = usePlaybackStore((s) => s.playing && s.activePiece?.scoreId === a.score);
  const recent = usePlaybackStore((s) => (s.playing ? undefined : s.recent[0]));
  const recentCoverIndex = recent ? getCachedIndex(recent.scoreId) : -1;
  const recentTitle = recent
    ? recentCoverIndex >= 0
      ? t(albums[recentCoverIndex].title as MessageKey)
      : !isChineseLocale(locale) && recent.titleEn
        ? recent.titleEn
        : recent.title
    : '';
  const dockCount = 1 + Number(Boolean(recent));
  function showFeatured() {
    clearRoamError();
    openScore(a.score, { play: true, albumPlayback: buildFeaturedPicksQueue() });
  }
  const order = matchingAlbums(search).filter(id => search || id !== index);
  return (
    <>
      {!search && (
        <section className="featured-record">
          <div className="featured-intro">
            <div className="kicker">
              <i className="press-dot" />
              <b className="daily-label">{t('今日选曲')}</b>
              <span />
              <span className="daily-en">{t('每日一曲')}</span>
            </div>
            <h1>{t(a.title)}</h1>
            <p>
              {showsLocalizedComposer(locale) ? t(a.composer) : a.artist}{' '}
              <span className="daily-opus">{a.opus}</span>{' '}
              <span className="daily-opus">{clock(seconds(index))}</span>
            </p>
            <p className="listening-note">{t(a.note)}</p>
            <div className="album-actions">
              <Button
                data-recording={a.score}
                onClick={() => {
                  clearRoamError();
                  usePlaybackStore.getState().togglePlayPiece(a.score, { queue: buildFeaturedPicksQueue() });
                }}
              >
                {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                {playing ? t('暂停') : t('播放全曲')}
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
            <Vinyl id={index} priority />
          </Button>
        </section>
      )}
      {!search && <div id="discover-holiday-slot" />}
      {!search && (
        <section className="resume-dock" data-count={dockCount} aria-label={t('继续听')}>
          <div className="resume-card roam-card">
            <Button
              className="resume-piece"
              variant="ghost"
              disabled={roaming}
              onClick={() => void startRandomLibrary()}
            >
              <span className="resume-emblem roam-emblem" aria-hidden="true">
                {roaming ? <LoaderCircle className="spin" /> : <Shuffle />}
              </span>
              <span className="resume-body">
                <span className="resume-meta">
                  <span className="resume-tag">{t('随心漫游')}</span>
                  <span className="resume-subtitle">{t('开放的古典钢琴数字图书馆')}</span>
                </span>
                <strong>{t('全库随心听 · 免费听全曲、跟谱看和声')}</strong>
              </span>
              <span className="resume-go" aria-hidden="true">
                <Play fill="currentColor" />
              </span>
            </Button>
          </div>
          {recent && (
            <div className="resume-card recent-spin">
              <Button
                className="resume-piece resume-record"
                variant="ghost"
                onClick={() => {
                  clearRoamError();
                  openScore(recent.scoreId, {
                    play: true,
                    startAtPlaybackTime: recent.time,
                    albumPlayback: recentCoverIndex >= 0 ? buildFeaturedPicksQueue() : undefined,
                  });
                }}
              >
                {recentCoverIndex >= 0 ? (
                  <Jacket id={recentCoverIndex} />
                ) : (
                  <Jacket scoreId={recent.scoreId} title={recent.artist || 'Opuslin'} subtitle={recentTitle} />
                )}
                <span className="resume-body">
                  <span className="resume-meta">
                    <span className="resume-tag">{t('继续听')}</span>
                    <span className="resume-time">
                      {recent.duration && recent.duration > 0
                        ? `${clock(recent.time)} / ${clock(recent.duration)}`
                        : t('已听至 {0}', clock(recent.time))}
                    </span>
                  </span>
                  <strong>{recentTitle}</strong>
                  {recent.duration && recent.duration > 0 && (
                    <span className="resume-bar" aria-hidden="true">
                      <i
                        style={{
                          width: `${Math.min(100, Math.max(4, (recent.time / recent.duration) * 100))}%`,
                        }}
                      />
                    </span>
                  )}
                </span>
                <span className="resume-go" aria-hidden="true">
                  <Play fill="currentColor" />
                </span>
              </Button>
              <Button
                className="resume-dismiss"
                variant="ghost"
                size="icon"
                aria-label={t('清除唱片播放记录')}
                title={t('清除唱片播放记录')}
                onClick={() => usePlaybackStore.getState().clearRecent(recent.scoreId)}
              >
                <X />
              </Button>
            </div>
          )}
        </section>
      )}
      {!search && Boolean(roamError) && (
        <div role="alert" data-slot="alert" className="roam-alert">
          <span>{t('作品目录加载失败。')}</span>
          <div>
            <Button variant="outline" size="sm" disabled={roaming} onClick={() => void startRandomLibrary()}>
              {t('重试')}
            </Button>
            <Button variant="ghost" size="sm" onClick={clearRoamError}>
              {t('关闭')}
            </Button>
          </div>
        </div>
      )}
      {order.length > 0 && (
        <section className="album-shelf">
          <div className="shelf-heading discover-shelf-head">
            <div className="shelf-title-group">
              <h2>
                <a className="picks-link" href="/picks">
                  {t('精选演奏')} <ArrowUpRight aria-hidden />
                </a>
              </h2>
              <p className="shelf-subtitle">
                {t('六首完整演奏，随时切入实时乐谱与和声')}
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <a href="/picks">
                {t('全部节目单')}
                <ArrowUpRight aria-hidden />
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
  const activeScoreId = usePlaybackStore((s) => (s.playing ? s.activePiece?.scoreId : undefined));
  return (
    <div className={ids.length === 4 ? 'albums four-albums' : 'albums'}>
      {ids.map((index) => {
        const album = albums[index];
        const playing = activeScoreId === album.score;
        const cueId = `album-cue-${album.score}`;
        return (
          <div className="album-item" key={album.score}>
            <Button
              variant="ghost"
              className="album"
              data-recording={album.score}
              aria-describedby={cueId}
              aria-pressed={playing}
              onClick={() => usePlaybackStore.getState().togglePlayPiece(album.score, { queue: buildFeaturedPicksQueue() })}
            >
              <span className="cover">
                <Jacket id={index} />
                <span className="record-length" aria-hidden>{clock(seconds(index))}</span>
                <span className="cover-action" aria-hidden>{playing ? <Pause /> : <Play />}</span>
              </span>
              <Caption index={index} />
              <span className="sr-only"> {playing ? t('暂停') : t('播放')}</span>
              <span className="album-cue" id={cueId} aria-hidden>{t(album.note)}</span>
            </Button>
            <a
              className="album-follow-link"
              href={editorHref(album.score)}
            >
              <BookOpen aria-hidden />
              <span>{t('跟谱听')}</span>
              <span className="sr-only"> {t(album.title)}</span>
            </a>
          </div>
        );
      })}
    </div>
  );
}
export function Collection({ children, cloud }: { children: React.ReactNode; cloud?: React.ReactNode }) {
  const [online, setOnline] = useState(false);
  return (
    <section className="collection">
      <div className="page-title">
        <div>
          <div className="eyebrow">{online && cloud ? t('云端曲库') : t('本机收藏')}</div>
          <h1>{t('我的音乐')}</h1>
        </div>
        <div className="collection-banner-actions">
          {(!online || !cloud) && (
            <>
              <Button onClick={() => useSetlists.getState().setCreateOpen(true)}>
                <Plus aria-hidden />
                <span>{t('新建曲单')}</span>
              </Button>
              <Button asChild variant="outline">
                <a href="/studio">{t('演奏室')}</a>
              </Button>
            </>
          )}
          {cloud && (
            <div className="music-tabs" role="group" aria-label={t('我的音乐')}>
              <Button variant="ghost" aria-pressed={!online} onClick={() => setOnline(false)}>
                {t('本机保存')}
              </Button>
              <Button variant="ghost" aria-pressed={online} onClick={() => setOnline(true)}>
                {t('云端曲库')}
              </Button>
            </div>
          )}
        </div>
      </div>
      {online && cloud ? cloud : children}
    </section>
  );
}
