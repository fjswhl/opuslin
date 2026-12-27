import { lazy, Suspense, useState, useEffect } from 'react';
import { ArrowUpRight, BookOpen, Heart, LoaderCircle, Pause, Play, Plus, Shuffle, X } from 'lucide-react';
import { getLocale, isChineseLocale, showsLocalizedComposer, t } from '../../i18n';
import { localizeCatalogText } from '../../../catalog/composerLocales';
import { albums, clearRecent, clock, daily, matchingAlbums, openRecording, seconds, toggleRecord, useRecords, useSetlists, type SetlistItemRef } from '../../store/recordPlayer';
import { recordHref } from '../../store/listeningHistory';
import type { AlbumPlayback } from '../../store/useScoreStore';
import { useRandomLibraryStarter } from '../repertoire/useRandomLibraryStarter';
import { Button } from '../ui/button';
import { Jacket, Vinyl } from './Artwork';

const AddToSetlistPopover = lazy(() => import('./AddToSetlistPopover'));

export function AddToSetlistButton({ item }: { item: SetlistItemRef }) {
  const [open, setOpen] = useState(false);
  const inSetlist = useSetlists((s) =>
    s.setlists.some((sl) => sl.items.some((x) => x.kind === item.kind && x.id === item.id)),
  );
  const locale = getLocale();
  const label = t('将《{0}》加入曲单', !isChineseLocale(locale) && item.titleEn ? item.titleEn : localizeCatalogText(item.title, locale));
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
  const displayName = !isChineseLocale(locale) && score.nameEn ? score.nameEn : localizeCatalogText(score.name, locale);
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
function lastPiece() {
  try {
    const recent = JSON.parse(localStorage.getItem('pianora.lastPiece') || 'null');
    const time = typeof recent?.id === 'string'
      ? Number(localStorage.getItem('pianora.position.' + recent.id))
      : 0;
    if (typeof recent?.id === 'string' && typeof recent.title === 'string' && time > 1)
      return { id: recent.id, title: recent.title, time };
  } catch {}
}
export function Discover({
  search,
  openScore,
}: {
  search: string;
  openScore: (id: string, play?: boolean, playback?: AlbumPlayback) => void;
}) {
  const [index, choose] = useState(daily);
  const [resume, setResume] = useState(lastPiece);
  const { roaming, startRandomLibrary, roamError, clearRoamError } = useRandomLibraryStarter(openScore);
  useEffect(() => {
    const timer = window.setInterval(() => choose(daily()), 60000);
    return () => clearInterval(timer);
  }, []);
  const a = albums[index];
  const locale = getLocale();
  const playing = useRecords((s) => s.playing && s.index === index);
  const recent = useRecords(s => s.playing ? undefined : s.recent[0]);
  const showResume = resume && (!recent || resume.id !== albums[recent.index].score) ? resume : undefined;
  const dockCount = 1 + Number(Boolean(recent)) + Number(Boolean(showResume));
  function clearLastPiece() {
    try {
      if (resume?.id) localStorage.removeItem('pianora.position.' + resume.id);
      localStorage.removeItem('pianora.lastPiece');
    } catch {}
    setResume(undefined);
  }
  function showFeatured() {
    clearRoamError();
    openRecording(index);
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
              <Button data-recording={a.score} onClick={() => { clearRoamError(); toggleRecord(index); }}>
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
                onClick={() => { clearRoamError(); openRecording(recent.index, recent.time); }}
              >
                <Jacket id={recent.index} />
                <span className="resume-body">
                  <span className="resume-meta">
                    <span className="resume-tag">{t('继续听')}</span>
                    <span className="resume-time">
                      {clock(recent.time)} / {clock(seconds(recent.index))}
                    </span>
                  </span>
                  <strong>{t(albums[recent.index].title)}</strong>
                  <span className="resume-bar" aria-hidden="true">
                    <i
                      style={{
                        width: `${Math.min(100, Math.max(4, (recent.time / seconds(recent.index)) * 100))}%`,
                      }}
                    />
                  </span>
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
                onClick={clearRecent}
              >
                <X />
              </Button>
            </div>
          )}
          {showResume && (
            <div className="resume-card resume-score-card">
              <Button
                className="resume-piece"
                variant="ghost"
                onClick={() => { clearRoamError(); openScore(showResume.id); }}
              >
                <span className="resume-emblem" aria-hidden="true">
                  <BookOpen />
                </span>
                <span className="resume-body">
                  <span className="resume-meta">
                    <span className="resume-tag">{t('继续听')}</span>
                    <span className="resume-time">
                      {t('已听至 {0}', clock(showResume.time))}
                    </span>
                  </span>
                  <strong>{showResume.title}</strong>
                </span>
                <span className="resume-go" aria-hidden="true">
                  <ArrowUpRight />
                </span>
              </Button>
              <Button
                className="resume-dismiss"
                variant="ghost"
                size="icon"
                aria-label={t('清除乐谱播放记录')}
                title={t('清除乐谱播放记录')}
                onClick={clearLastPiece}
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
  const active = useRecords((s) => (s.playing ? s.index : -1));
  return (
    <div className={ids.length === 4 ? 'albums four-albums' : 'albums'}>
      {ids.map((index) => {
        const album = albums[index];
        const playing = active === index;
        const cueId = `album-cue-${album.score}`;
        return (
          <div className="album-item" key={album.score}>
            <Button
              variant="ghost"
              className="album"
              data-recording={album.score}
              aria-describedby={cueId}
              aria-pressed={playing}
              onClick={() => toggleRecord(index)}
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
              href={recordHref(index)}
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
