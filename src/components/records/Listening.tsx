import { useEffect, useRef } from 'react';
import { AlertCircle, ListMusic, LoaderCircle, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import { t } from '../../i18n';
import { linkUrl, standRoute } from '../../navigation';
import { finishStart } from '../../store/playbackMetrics';
import { trackPlaybackMilestone } from '../../lib/analytics';
import { useSpaceShortcut } from '../../lib/spaceShortcut';
import { recordHref } from '../../store/listeningHistory';
import { useScoreStore, type PlaybackMode } from '../../store/useScoreStore';
import {
  albumInfo, albums, applySeek, clock, currentTime, isRecordBreathPausing, mediaControls,
  mountAudio, onRecordBreathCancel, playbackFailed, recordAudio, savePosition, seconds,
  setRecordBreathPausing, toggleRecord, useRecords,
} from '../../store/recordPlayer';
import { LoopTransportControl, SeekLoopMarkers } from '../LoopTransportControl';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Jacket } from './Artwork';
import { Caption, FavoriteButton } from './Collection';

export function playbackModeMeta(mode: PlaybackMode) {
  if (mode === 'shuffle') return { Icon: Shuffle, label: t('随机播放'), active: true };
  if (mode === 'repeat-one') return { Icon: Repeat1, label: t('单曲循环'), active: true };
  return { Icon: Repeat, label: t('顺序连播'), active: false };
}

export function PlaybackModeButton({ className }: { className?: string }) {
  const mode = useScoreStore((s) => s.playbackMode);
  const cycle = useScoreStore((s) => s.cyclePlaybackMode);
  const { Icon, label, active } = playbackModeMeta(mode);
  return (
    <Button
      className={className ? `playback-mode ${className}` : 'playback-mode'}
      size="icon"
      variant="ghost"
      aria-label={t('播放模式：{0}（点击切换）', label)}
      title={t('播放模式：{0}（点击切换）', label)}
      data-mode={mode}
      data-active={active}
      onClick={() => cycle()}
    >
      <Icon aria-hidden />
    </Button>
  );
}

export function returnToResults(event: React.MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
    history.state?.listeningOrigin !== linkUrl(event.currentTarget) || history.length < 2) return;
  event.preventDefault();
  history.back();
}

export function RecordAudio({ stand = false }: { stand?: boolean }) {
  const id = useRecords((s) => s.index);
  const playing = useRecords((s) => s.playing);
  const loopRange = useRecords((s) => s.loopRange);
  const title = t(albums[id].title);
  const milestone30 = useRef<string | null>(null);
  const breathTimerRef = useRef<number | null>(null);
  const loopArmedRef = useRef(false);

  const clearBreathTimer = () => {
    if (breathTimerRef.current !== null) {
      window.clearTimeout(breathTimerRef.current);
      breathTimerRef.current = null;
    }
    setRecordBreathPausing(false);
  };

  const wrapAudioLoop = (audio: HTMLAudioElement) => {
    const loop = useRecords.getState().loopRange;
    if (!loop?.enabled || isRecordBreathPausing()) return false;
    const startSec = Math.max(0, Math.min(seconds(useRecords.getState().index), loop.startTime));
    if (loop.breathPauseSec > 0) {
      setRecordBreathPausing(true);
      audio.pause();
      audio.currentTime = startSec;
      loopArmedRef.current = true;
      if (breathTimerRef.current !== null) window.clearTimeout(breathTimerRef.current);
      breathTimerRef.current = window.setTimeout(() => {
        breathTimerRef.current = null;
        setRecordBreathPausing(false);
        const st = useRecords.getState();
        const activeLoop = st.loopRange;
        if (!st.playing || !activeLoop?.enabled) return;
        const el = recordAudio();
        if (!el) return;
        el.currentTime = Math.max(0, Math.min(seconds(st.index), activeLoop.startTime));
        void el.play().catch(() => {});
      }, loop.breathPauseSec * 1000);
      return true;
    }
    audio.currentTime = startSec;
    loopArmedRef.current = true;
    if (audio.paused || audio.ended) {
      void audio.play().catch(() => {});
    }
    return true;
  };

  useEffect(() => {
    milestone30.current = null;
    clearBreathTimer();
  }, [id]);
  useEffect(() => onRecordBreathCancel(clearBreathTimer), []);
  useEffect(() => () => clearBreathTimer(), []);
  useEffect(() => {
    if (!playing || !loopRange?.enabled) {
      loopArmedRef.current = false;
      return;
    }
    const audio = recordAudio();
    if (!audio) return;
    loopArmedRef.current = (audio.currentTime || 0) < loopRange.endTime - 0.01;
    const timer = window.setInterval(() => {
      const el = recordAudio();
      const st = useRecords.getState();
      const loop = st.loopRange;
      if (!el || !st.playing || !loop?.enabled || isRecordBreathPausing() || el.paused) return;
      const cur = el.currentTime || 0;
      if (cur < loop.endTime - 0.05) {
        loopArmedRef.current = true;
        return;
      }
      if (loopArmedRef.current && cur >= loop.endTime - 0.025) {
        wrapAudioLoop(el);
      }
    }, 30);
    return () => window.clearInterval(timer);
  }, [playing, loopRange, id]);
  useEffect(() => (stand ? undefined : mediaControls(id, title)), [id, title, stand]);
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
      onTimeUpdate={(event) => {
        savePosition();
        const el = event.currentTarget;
        const loop = useRecords.getState().loopRange;
        if (loop?.enabled && useRecords.getState().playing && !isRecordBreathPausing()) {
          if (el.currentTime < loop.endTime - 0.05) {
            loopArmedRef.current = true;
          } else if (loopArmedRef.current && el.currentTime >= loop.endTime - 0.025) {
            wrapAudioLoop(el);
            return;
          }
        }
        const scoreId = albums[useRecords.getState().index]?.score;
        if (scoreId && milestone30.current !== scoreId && el.currentTime >= 30) {
          milestone30.current = scoreId;
          trackPlaybackMilestone({ milestone: '30s', mode: 'recording', isPublic: true, scoreId });
        }
      }}
      onSeeked={(event) => {
        const loop = useRecords.getState().loopRange;
        if (loop?.enabled) {
          loopArmedRef.current = event.currentTarget.currentTime < loop.endTime - 0.01;
        }
        savePosition(true);
      }}
      onEnded={(event) => {
        const loop = useRecords.getState().loopRange;
        if (loop?.enabled && loopArmedRef.current) {
          if (wrapAudioLoop(event.currentTarget)) return;
        }
        const mode = useScoreStore.getState().playbackMode;
        const { index } = useRecords.getState();
        const scoreId = albums[index]?.score;
        if (scoreId) {
          trackPlaybackMilestone({ milestone: 'completed', mode: 'recording', isPublic: true, scoreId });
        }
        if (mode === 'repeat-one') {
          useRecords.getState().seek(0);
          useRecords.getState().play(index);
          return;
        }
        if (mode === 'shuffle' && albums.length > 1) {
          let next = index;
          while (next === index) next = Math.floor(Math.random() * albums.length);
          useRecords.getState().play(next);
          return;
        }
        if (albums.length > 1) {
          useRecords.getState().play((index + 1) % albums.length);
          return;
        }
        useRecords.getState().pause();
      }}
      onPlaying={() => {
        const scoreId = albums[useRecords.getState().index]?.score;
        finishStart('record', undefined, { mode: 'recording', isPublic: true, scoreId });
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
        if (isRecordBreathPausing()) return;
        if (e.currentTarget.paused && e.currentTarget.dataset.score === albums[useRecords.getState().index].score)
          useRecords.setState({ playing: false, waiting: false });
        savePosition(true);
      }}
      onError={e => { if (e.currentTarget.error) playbackFailed(); }}
    />
  );
}

export function RecordButton({ className }: { className?: string }) {
  const playing = useRecords((s) => s.playing);
  const waiting = useRecords(s => s.waiting && s.playing);
  return (
    <Button
      className={className ? `sample-play ${className}` : 'sample-play'}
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
  const loopRange = useRecords((s) => s.loopRange);
  const initial = seconds(id);
  const slider = useRef<HTMLInputElement>(null);
  const now = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const audio = recordAudio();
    if (!audio) return;
    let lastMax = '';
    let lastVal = '';
    let lastPct = '';
    let lastNow = '';
    let lastEnd = '';
    const update = (immediate = false) => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const length = Number.isFinite(audio.duration) ? audio.duration : initial;
      if (!slider.current || !now.current || !end.current) return;
      const cur = currentTime();
      const nextMax = String(length);
      if (nextMax !== lastMax) {
        lastMax = nextMax;
        slider.current.max = nextMax;
      }
      const stepSec = immediate ? 0.01 : Math.max(0.5, Math.min(1, length / 240));
      const quantized = immediate ? cur : Math.round(cur / stepSec) * stepSec;
      const nextVal = quantized.toFixed(2);
      if (nextVal !== lastVal) {
        lastVal = nextVal;
        slider.current.value = nextVal;
      }
      const pctNum = length > 0 ? Math.min(100, (quantized / length) * 100) : 0;
      const nextPct = `${(Math.round(pctNum * 2) / 2).toFixed(1)}%`;
      if (nextPct !== lastPct) {
        lastPct = nextPct;
        slider.current.style.setProperty('--played', nextPct);
      }
      const nowText = clock(cur);
      if (nowText !== lastNow) {
        lastNow = nowText;
        now.current.textContent = nowText;
      }
      const endText = clock(length);
      if (endText !== lastEnd) {
        lastEnd = endText;
        end.current.textContent = endText;
      }
    };
    const onTick = () => update(false);
    const onSnap = () => update(true);
    const onVisibility = () => {
      if (!document.hidden) update(true);
    };
    audio.addEventListener('timeupdate', onTick);
    const snapEvents = ['loadedmetadata', 'seeked', 'emptied'];
    snapEvents.forEach((name) => audio.addEventListener(name, onSnap));
    document.addEventListener('visibilitychange', onVisibility);
    update(true);
    return () => {
      audio.removeEventListener('timeupdate', onTick);
      snapEvents.forEach((name) => audio.removeEventListener(name, onSnap));
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [initial, id]);
  return (
    <div className="sample-progress">
      <span ref={now}>0:00</span>
      <div className="seek-slider-wrap">
        <SeekLoopMarkers loopRange={loopRange} duration={initial} />
        <Slider
          aria-label={t('播放位置')}
          ref={slider}
          min={0}
          max={initial}
          step={0.01}
          defaultValue={0}
          onChange={(e) => useRecords.getState().seek(e.currentTarget.valueAsNumber)}
        />
      </div>
      <span ref={end}>{clock(initial)}</span>
    </div>
  );
}

export function RecordBar({ expanded, returnHref }: { expanded: boolean; returnHref: string }) {
  const id = useRecords((s) => s.index);
  const playing = useRecords((s) => s.playing);
  const failed = useRecords((s) => s.failed);
  const loopRange = useRecords((s) => s.loopRange);
  const loopBars = useRecords((s) => s.loopBars);
  const setLoopRange = useRecords((s) => s.setLoopRange);
  const toggleLoop = useRecords((s) => s.toggleLoop);
  const setLoopPause = useRecords((s) => s.setLoopPause);
  const clearLoop = useRecords((s) => s.clearLoop);
  const link = expanded ? returnHref : recordHref(id);
  const mode = useScoreStore((s) => s.playbackMode);
  function next(direction: number) {
    if (mode === 'shuffle' && albums.length > 1) {
      let pick = id;
      while (pick === id) pick = Math.floor(Math.random() * albums.length);
      useRecords.getState().play(pick);
      return;
    }
    useRecords.getState().play((id + direction + albums.length) % albums.length);
  }
  useSpaceShortcut(() => toggleRecord(), {
    enabled: () => !standRoute(),
  });
  return (
    <div
      className="record-bar"
      data-playing={playing}
      data-active-view={expanded ? 'true' : undefined}
      role="region"
      aria-label={t('唱片播放器')}
    >
      {failed && (
        <Alert variant="destructive" className="sample-error">
          <AlertCircle aria-hidden />
          <AlertDescription>{t('播放中断，请检查网络。频繁切歌后可等一分钟重试。')}</AlertDescription>
          <AlertActions>
            <Button variant="outline" size="sm" onClick={() => useRecords.getState().play()}>{t('重试')}</Button>
          </AlertActions>
        </Alert>
      )}
      <div className="sample-title">
        <a href={link} onClick={expanded ? returnToResults : undefined}>
          <span className="mini-sleeve" aria-hidden="true">
            <i className="vinyl-disc" />
            <Jacket id={id} />
          </span>
          <Caption index={id} />
          <span className="sr-only"> {expanded ? t('收起播放器') : t('展开播放器')}</span>
        </a>
        <FavoriteButton score={albumInfo(id)} />
      </div>
      <div className="preview-controls">
        <PlaybackModeButton />
        <LoopTransportControl
          loopRange={loopRange}
          loopBars={loopBars}
          setLoopRange={setLoopRange}
          toggleLoop={toggleLoop}
          setLoopPause={setLoopPause}
          clearLoop={clearLoop}
          idPrefix="record-loop"
        />
        <Button className="skip-back" size="icon" variant="ghost" aria-label={t('上一首')} onClick={() => next(-1)}>
          <SkipBack fill="currentColor" />
        </Button>
        <RecordButton />
        <Button className="skip-forward" size="icon" variant="ghost" aria-label={t('下一首')} onClick={() => next(1)}>
          <SkipForward fill="currentColor" />
        </Button>
      </div>
      <Progress />
      {!expanded && (
        <div className="player-more">
          <Button asChild className="player-open" variant="ghost" size="icon">
            <a href={link} aria-label={t('展开播放器')}>
              <ListMusic />
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
