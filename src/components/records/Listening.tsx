import { StandLink } from '../music/StandLink';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, AudioLines, BookOpen, ChevronDown, Download, ListMusic,
  Pause, Play, SkipBack, SkipForward,
} from 'lucide-react';
import { getLocale, t } from '../../i18n';
import { composerHref, type ReturnPage } from '../../navigation';
import { useAlbumIndex } from '../repertoire/albumIndex';
import {
  albumInfo, albums, clock, mountAudio, recordAudio, seconds, toggleRecord, useRecords,
} from '../../store/recordPlayer';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Jacket, Vinyl } from './Artwork';
import { Caption, FavoriteButton } from './Collection';

const RecordSheet = lazy(() => import('./RecordSheet'));
const downloads = import.meta.glob<string>('../../assets/records/full/*.mid', {
  eager: true, query: '?url&no-inline', import: 'default',
});

export function RecordAudio() {
  return (
    <audio
      ref={mountAudio}
      preload="none"
      onEnded={() => useRecords.getState().pause()}
      onPlay={(event) => {
        if (event.currentTarget.paused) return;
        if (useRecords.getState().studio) event.currentTarget.pause();
        else useRecords.setState({ playing: true, failed: false });
      }}
      onPause={(e) => {
        if (e.currentTarget.paused && e.currentTarget.dataset.score === albums[useRecords.getState().index].score)
          useRecords.setState({ playing: false });
      }}
      onError={() => useRecords.setState({ playing: false, failed: true })}
    />
  );
}
function RecordButton() {
  const playing = useRecords((s) => s.playing);
  return (
    <Button
      className="sample-play"
      size="icon"
      aria-label={playing ? t('暂停') : t('播放')}
      onClick={() => toggleRecord()}
    >
      {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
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
      slider.current.value = String(audio.currentTime);
      slider.current.style.setProperty('--played', (audio.currentTime / length) * 100 + '%');
      now.current.textContent = clock(audio.currentTime);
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
export function RecordBar({ expanded, returnTo }: { expanded: boolean; returnTo: ReturnPage }) {
  const id = useRecords((s) => s.index);
  const failed = useRecords((s) => s.failed);
  const link = expanded ? '#' + returnTo : '#listen';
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
          {t('这首曲子未能播放，请重试。')}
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
}: {
  openScore: (id: string) => void;
  returnTo: ReturnPage;
}) {
  const id = useRecords((s) => s.index);
  const album = albums[id];
  const [sheet, setSheet] = useState(true);
  const composer = useAlbumIndex().index?.byScore.get(album.score)?.composer;
  const credit = album.artist + (getLocale() === 'zh-CN' ? '　·　' + t(album.composer) : '');
  return (
    <section className="listening-view" data-sheet={sheet}>
      <div className="listen-nav">
        <Button variant="ghost" asChild>
          <a href={'#' + returnTo}>
            <ArrowLeft />
            {t(returnTo === 'library' ? '返回唱片馆' : returnTo === 'records' ? '我的音乐' : returnTo === 'works' ? '作品目录' : returnTo === 'albums' ? '作品集' : returnTo === 'composers' ? '作曲家目录' : '作品')}
          </a>
        </Button>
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
