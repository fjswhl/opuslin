import { useState, useEffect } from 'react';
import { ArrowUpRight, AudioLines, BookOpen, Heart, Pause, Play, X } from 'lucide-react';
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
    if (
      typeof recent?.id === 'string' &&
      typeof recent.title === 'string' &&
      Number(localStorage.getItem('pianora.position.' + recent.id)) > 1
    )
      return recent as { id: string; title: string };
  } catch {}
}
export function Discover({ search, openScore }: { search: string; openScore: (id: string) => void }) {
  const [index, choose] = useState(daily);
  const [resume] = useState(lastPiece);
  useEffect(() => {
    const timer = window.setInterval(() => choose(daily()), 60000);
    return () => clearInterval(timer);
  }, []);
  const a = albums[index];
  const playing = useRecords((s) => s.playing && s.index === index);
  const recent = useRecords(s => s.playing ? undefined : s.recent[0]);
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
              THE DAILY SPIN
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
            <Vinyl id={index} />
          </Button>
        </section>
      )}
      {!search && recent && (
        <div className="recent-spin">
          <Button className="resume-piece resume-record" variant="ghost"
            onClick={() => openRecording(recent.index, recent.time)}>
            <Play aria-hidden />{t('继续听')} · {t(albums[recent.index].title)} · {clock(recent.time)}
          </Button>
          <Button variant="ghost" size="icon" aria-label={t('清除唱片播放记录')} title={t('清除唱片播放记录')}
            onClick={clearRecent}><X /></Button>
        </div>
      )}
      {resume && !search && (
        <Button className="resume-piece" variant="ghost" onClick={() => openScore(resume.id)}>
          <Play />
          {t('继续听')} · {resume.title}
          <ArrowUpRight />
        </Button>
      )}
      {order.length > 0 && (
        <section className="album-shelf">
          <div className="shelf-heading">
            <h2><a className="picks-link" href="#picks">{t('精选演奏')} <ArrowUpRight aria-hidden /></a></h2>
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
  const active = useRecords((s) => (s.playing ? s.index : -1));
  return (
    <div className={ids.length === 4 ? 'albums four-albums' : 'albums'}>
      {ids.map((index) => {
        const album = albums[index];
        const playing = active === index;
        return (
          <Button
            variant="ghost"
            className="album"
            key={album.score}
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
          </Button>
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

declare const __CATALOGUE_TOTALS__: number[];

export function Picks() {
  const active = useRecords(s => s.playing ? s.index : -1);
  const length = Math.round(albums.reduce((sum, _, id) => sum + seconds(id), 0) / 60);
  const counts = __CATALOGUE_TOTALS__.map(count => count.toLocaleString(getLocale()));
  return <section className="picks">
    <header>
      <div className="kicker"><i className="press-dot" /> OPUSLIN　/　01—06</div>
      <h1>{t('六首钢琴曲，六种听法')}</h1>
      <p>{t('精选演奏')}　·　{t('听完约 {0} 分钟', length)}</p>
    </header>
    <ol>
      {albums.map((album, index) => <li key={album.score}>
        <a href={recordHref(index)}>
          <Jacket id={index}/>
          <span><Caption index={index}/><span className="pick-note">{t(album.note)}</span></span>
        </a>
        <time>{clock(seconds(index))}</time>
        <Button variant="secondary" size="icon" data-recording={album.score}
          aria-label={t(active === index ? '暂停《{0}》' : '播放《{0}》', t(album.title))}
          onClick={() => active === index ? toggleRecord(index) : openRecording(index)}>
          {active === index ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </Button>
      </li>)}
    </ol>
    <div className="picks-catalog">
      <p>{t('目录收录 {0} 部作品，其中 {1} 部可听，共关联 {2} 份谱本。', ...counts)}</p>
      <Button asChild variant="outline"><a href="#browse">{t('查看全部作品')}<ArrowUpRight /></a></Button>
    </div>
  </section>;
}
