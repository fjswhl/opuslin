import { StandLink } from '../music/StandLink';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, AudioLines, BookOpen, ChevronDown, Download, ListMusic,
  Pause, Play, SkipBack, SkipForward, LoaderCircle,
} from 'lucide-react';
import { getLocale, t } from '../../i18n';
import { composerHref, pageTitles, type ReturnPage } from '../../navigation';
import { useAlbumIndex } from '../repertoire/albumIndex';
import {
  albumInfo, albums, applySeek, clock, currentTime, mediaControls, mountAudio, playbackFailed,
  recordAudio, savePosition, seconds, toggleRecord, useRecords,
} from '../../store/recordPlayer';
import { finishStart } from '../../store/playbackMetrics';
import { recordHref, recordRoute } from '../../store/listeningHistory';
import { ShareRecord } from './ShareRecord';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Jacket, Vinyl } from './Artwork';
import { Caption, FavoriteButton } from './Collection';

const RecordSheet = lazy(() => import('./RecordSheet'));
const downloads = import.meta.glob<string>('../../assets/records/full/*.mid', {
  eager: true, query: '?url&no-inline', import: 'default',
});

export function RecordAudio() {
  useEffect(() => {
    const save = () => savePosition(true);
    const hide = () => { if (document.hidden) save(); };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  return (
    <audio
      ref={mountAudio}
      preload="none"
      onLoadedMetadata={applySeek}
      onTimeUpdate={() => savePosition()}
      onSeeked={() => savePosition(true)}
      onEnded={() => useRecords.getState().pause()}
      onPlaying={() => {
        finishStart('record');
        useRecords.setState({ waiting: false });
      }}
      onWaiting={event => {
        if (!event.currentTarget.paused) useRecords.setState({ waiting: true });
      }}
      onPlay={(event) => {
        if (event.currentTarget.paused) return;
        if (useRecords.getState().studio) event.currentTarget.pause();
        else useRecords.setState({ playing: true, failed: false });
      }}
      onPause={(e) => {
        if (e.currentTarget.paused && e.currentTarget.dataset.score === albums[useRecords.getState().index].score)
          useRecords.setState({ playing: false, waiting: false });
        savePosition(true);
      }}
      onError={e => { if (e.currentTarget.error) playbackFailed(); }}
    />
  );
}
function RecordButton() {
  const playing = useRecords((s) => s.playing);
  const waiting = useRecords(s => s.waiting && s.playing);
  return (
    <Button
      className="sample-play"
      size="icon"
      aria-label={waiting ? t('取消加载') : playing ? t('暂停') : t('播放')}
      onClick={() => toggleRecord()}
    >
      {waiting ? <LoaderCircle className="spin" /> : playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
    </Button>
  );
}
function Progress() {
  const id = useRecords((s) => s.index);
  const initial = seconds(id);
  const slider = useRef<HTMLInputElement>(null);
  const now = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const audio = recordAudio();
    if (!audio) return;
    const update = () => {
      const length = Number.isFinite(audio.duration) ? audio.duration : initial;
      if (!slider.current || !now.current || !end.current) return;
      slider.current.max = String(length);
      slider.current.value = String(currentTime());
      slider.current.style.setProperty('--played', (currentTime() / length) * 100 + '%');
      now.current.textContent = clock(currentTime());
      end.current.textContent = clock(length);
    };
    const events = ['loadedmetadata', 'timeupdate', 'seeked', 'emptied'];
    events.forEach((name) => audio.addEventListener(name, update));
    update();
    return () => events.forEach((name) => audio.removeEventListener(name, update));
  }, [initial, id]);
  return (
    <div className="sample-progress">
      <span ref={now}>0:00</span>
      <Slider
        aria-label={t('播放位置')}
        ref={slider}
        min={0}
        max={initial}
        step={0.01}
        defaultValue={0}
        onChange={(e) => useRecords.getState().seek(e.currentTarget.valueAsNumber)}
      />
      <span ref={end}>{clock(initial)}</span>
    </div>
  );
}
export function RecordBar({ expanded, returnHref, stand }: { expanded: boolean; returnHref: string; stand: boolean }) {
  const id = useRecords((s) => s.index);
  const failed = useRecords((s) => s.failed);
  const link = expanded ? returnHref : recordHref(id);
  const title = t(albums[id].title);
  useEffect(() => stand ? undefined : mediaControls(id, title), [id, title, stand]);
  function next(direction: number) {
    useRecords.getState().play((id + direction + albums.length) % albums.length);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !location.hash.startsWith('#stand/') && !e.defaultPrevented && e.target === document.body) {
        e.preventDefault();
        toggleRecord();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <div className="record-bar" role="region" aria-label={t('唱片播放器')}>
      {failed && (
        <p className="sample-error" role="alert">
          {t('播放中断，请检查网络。频繁切歌后可等一分钟重试。')}
          <Button variant="outline" onClick={() => useRecords.getState().play()}>{t('重试')}</Button>
        </p>
      )}
      <div className="sample-title">
        <a href={link} aria-label={expanded ? t('收起播放器') : t('展开播放器')}>
          <Jacket id={id} />
          <Caption index={id} />
        </a>
        <FavoriteButton score={albumInfo(id)} />
      </div>
      <div className="preview-controls">
        <Button size="icon" variant="ghost" aria-label={t('上一首')} onClick={() => next(-1)}>
          <SkipBack fill="currentColor" />
        </Button>
        <RecordButton />
        <Button size="icon" variant="ghost" aria-label={t('下一首')} onClick={() => next(1)}>
          <SkipForward fill="currentColor" />
        </Button>
      </div>
      <Progress />
      <div className="player-more">
        <Button asChild className="player-open" variant="ghost" size="icon">
          <a href={link} aria-label={expanded ? t('收起播放器') : t('展开播放器')}>
            {expanded ? <ChevronDown /> : <ListMusic />}
          </a>
        </Button>
      </div>
    </div>
  );
}
export function Listening({
  openScore,
  returnTo,
  returnHref,
}: {
  openScore: (id: string) => void;
  returnTo: ReturnPage;
  returnHref: string;
}) {
  const id = useRecords((s) => s.index);
  const album = albums[id];
  const [sheet, setSheet] = useState(true);
  const composer = useAlbumIndex().index?.byScore.get(album.score)?.composer;
  if (location.hash.startsWith('#listen/') && recordRoute(location.hash).index < 0)
    return <div role="alert">{t('找不到这版演奏。')} <Button asChild variant="outline"><a href="#library">{t('返回唱片馆')}</a></Button></div>;
  const credit = album.artist + (getLocale() === 'zh-CN' ? '　·　' + t(album.composer) : '');
  return (
    <section className="listening-view" data-sheet={sheet}>
      <div className="listen-nav">
        <Button variant="ghost" asChild>
          <a href={returnHref}>
            <ArrowLeft />
            {t(returnTo === 'library' ? '返回唱片馆' : returnTo === 'composers' ? '作曲家目录' : pageTitles[returnTo])}
          </a>
        </Button>
        <ShareRecord key={id} index={id} />
        <Button variant="ghost" asChild>
          <a href={downloads['../../assets/records/full/' + album.score + '.mid']} download={album.score + '.mid'}>
            <Download />
            {t('下载 MIDI')}
          </a>
        </Button>
      </div>
      <div className="listening-record">
        <Vinyl id={id} />
        <div className="record-info">
          <div className="kicker">
            <AudioLines />
            VirtuosoNet　/　{album.opus}<span className="take-time">/　{clock(seconds(id))}</span>
          </div>
          <h1>{t(album.title)}</h1>
          <p>{composer ? <a className="composer-link" href={composerHref(composer)}>{credit}</a> : credit}</p>
          <div className="album-actions">
            <RecordButton />
            <FavoriteButton score={albumInfo(id)} />
            <Button variant="ghost" aria-label={t('随奏谱')} aria-pressed={sheet} onClick={() => setSheet(!sheet)}>
              <BookOpen />
              <span>{t('随奏谱')}</span>
            </Button>
            <StandLink mode="record" id={album.score} />
            <Button variant="outline" className="open-edition" aria-label={t('打开作品')} title={t('打开作品')}
              onClick={() => openScore(album.score)}>
              <span>{t('打开作品')}</span>
              <ArrowUpRight />
            </Button>
          </div>
        </div>
      </div>
      {sheet && (
        <Suspense fallback={<p role="status">{t('正在准备随奏谱…')}</p>}>
          <RecordSheet key={album.score} id={id} />
        </Suspense>
      )}
      <p className="record-credit">
        {'source' in album
          ? <a href={album.source} target="_blank" rel="noreferrer">{album.credit}</a>
          : <>Mutopia · {album.credit}</>}
        {'shareAlike' in album && (
          <> · <a href={`https://creativecommons.org/licenses/by-sa/${album.shareAlike}/`} target="_blank" rel="noreferrer">
            CC BY-SA {album.shareAlike}
          </a></>
        )}
      </p>
    </section>
  );
}
