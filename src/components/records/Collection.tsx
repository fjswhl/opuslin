import { useState, useEffect } from 'react';
import { ArrowUpRight, BookOpen, Heart, Pause, Play, X } from 'lucide-react';
import { getLocale, t } from '../../i18n';
import { albums, clearRecent, clock, daily, matchingAlbums, openRecording, seconds, toggleRecord, useRecords } from '../../store/recordPlayer';
import { recordHref } from '../../store/listeningHistory';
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
export function Discover({ search, openScore }: { search: string; openScore: (id: string) => void }) {
  const [index, choose] = useState(daily);
  const [resume, setResume] = useState(lastPiece);
  useEffect(() => {
    const timer = window.setInterval(() => choose(daily()), 60000);
    return () => clearInterval(timer);
  }, []);
  const a = albums[index];
  const zh = getLocale() === 'zh-CN';
  const playing = useRecords((s) => s.playing && s.index === index);
  const recent = useRecords(s => s.playing ? undefined : s.recent[0]);
  const showResume = resume && (!recent || resume.id !== albums[recent.index].score) ? resume : undefined;
  const resumeCount = Number(Boolean(recent)) + Number(Boolean(showResume));
  function clearLastPiece() {
    try {
      if (resume?.id) localStorage.removeItem('pianora.position.' + resume.id);
      localStorage.removeItem('pianora.lastPiece');
    } catch {}
    setResume(undefined);
  }
  function showFeatured() { openRecording(index); }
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
              <span className="daily-en">THE DAILY SPIN</span>
            </div>
            <h1>{t(a.title)}</h1>
            <p>
              {getLocale() === 'zh-CN' ? t(a.composer) : a.artist} <span>/</span> <span className="daily-opus">{a.opus}</span> <span>/</span> <span className="daily-opus">{clock(seconds(index))}</span>
            </p>
            <p className="listening-note">{t(a.note)}</p>
            <div className="album-actions">
              <Button data-recording={a.score} onClick={() => toggleRecord(index)}>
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
      {!search && resumeCount > 0 && (
        <section className="resume-dock" data-count={resumeCount} aria-label={t('继续听')}>
          {recent && (
            <div className="resume-card recent-spin">
              <Button
                className="resume-piece resume-record"
                variant="ghost"
                onClick={() => openRecording(recent.index, recent.time)}
              >
                <Jacket id={recent.index} />
                <span className="resume-body">
                  <span className="resume-meta">
                    <span className="resume-tag">{zh ? '唱片续播' : 'Recent recording'}</span>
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
                onClick={() => openScore(showResume.id)}
              >
                <span className="resume-emblem" aria-hidden="true">
                  <BookOpen />
                </span>
                <span className="resume-body">
                  <span className="resume-meta">
                    <span className="resume-tag">{zh ? '乐谱续播' : 'Recent score'}</span>
                    <span className="resume-time">
                      {zh ? '已听至 ' + clock(showResume.time) : 'At ' + clock(showResume.time)}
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
                aria-label={zh ? '清除乐谱播放记录' : 'Clear score history'}
                title={zh ? '清除乐谱播放记录' : 'Clear score history'}
                onClick={clearLastPiece}
              >
                <X />
              </Button>
            </div>
          )}
        </section>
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
                {zh
                  ? '六首完整演奏，随时切入实时乐谱与和声'
                  : 'Six complete performances with synchronized notation and harmony'}
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <a href="/picks">
                {zh ? '全部节目单' : 'Full programme'}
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
        return (
          <div className="album-item" key={album.score}>
            <Button
              variant="ghost"
              className="album"
              data-recording={album.score}
              aria-label={t(playing ? '暂停《{0}》' : '播放《{0}》', t(album.title))}
              aria-pressed={playing}
              onClick={() => toggleRecord(index)}
            >
              <span className="cover">
                <Jacket id={index} />
                <span className="record-length">{clock(seconds(index))}</span>
                <span className="cover-action">{playing ? <Pause /> : <Play />}</span>
              </span>
              <Caption index={index} />
              <span className="album-cue">{t(album.note)}</span>
            </Button>
            <a
              className="album-follow-link"
              href={recordHref(index)}
              aria-label={t('跟谱听《{0}》', t(album.title))}
            >
              <BookOpen aria-hidden />
              <span>{t('跟谱听')}</span>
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
      {online && cloud ? cloud : children}
    </section>
  );
}
