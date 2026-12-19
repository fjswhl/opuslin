import { useEffect, useRef } from 'react';
import { ChevronDown, ListMusic, LoaderCircle, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { t } from '../../i18n';
import { linkUrl, standRoute } from '../../navigation';
import { finishStart } from '../../store/playbackMetrics';
import { recordHref } from '../../store/listeningHistory';
import {
  albumInfo, albums, applySeek, clock, currentTime, mediaControls, mountAudio, playbackFailed,
  recordAudio, savePosition, seconds, toggleRecord, useRecords,
} from '../../store/recordPlayer';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Jacket } from './Artwork';
import { Caption, FavoriteButton } from './Collection';

export function returnToResults(event: React.MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
    history.state?.listeningOrigin !== linkUrl(event.currentTarget) || history.length < 2) return;
  event.preventDefault();
  history.back();
}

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

export function RecordButton() {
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
      if (e.code === 'Space' && !standRoute() && !e.defaultPrevented && e.target === document.body) {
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
        <a href={link} onClick={expanded ? returnToResults : undefined} aria-label={expanded ? t('收起播放器') : t('展开播放器')}>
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
          <a href={link} onClick={expanded ? returnToResults : undefined} aria-label={expanded ? t('收起播放器') : t('展开播放器')}>
            {expanded ? <ChevronDown /> : <ListMusic />}
          </a>
        </Button>
      </div>
    </div>
  );
}
