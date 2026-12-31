import { lazy, Suspense, useEffect, useRef } from 'react';
import {
  AlertCircle,
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCw,
  Shuffle,
  SkipBack,
  SkipForward,
  Square,
} from 'lucide-react';
import { isChineseLocale, showsLocalizedComposer, t, useLocale, type Locale, type MessageKey } from '../i18n';
import { useSpaceShortcut } from '../lib/spaceShortcut';
import { HOME_PATH, canonicalPathname, currentUrl, editorHref, isPublicScoreId, linkUrl, standRoute } from '../navigation';
import {
  getPlaybackDuration,
  getPlaybackTime,
  subscribePlaybackClock,
  usePlaybackStore,
  type ActivePieceMeta,
} from '../store/playbackStore';
import { albumInfo, albums, clock, getLiveLoopController, useRecords } from '../store/recordPlayer';
import type { BreathPauseSec, LoopRange } from '../engine/loopRange';
import { useScoreStore, type PlaybackMode } from '../store/useScoreStore';
import { Jacket } from './records/Artwork';
import { FavoriteButton } from './records/Collection';
import { Alert, AlertActions, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Slider } from './ui/slider';
import { PlaybackSpeedControl } from './PlaybackSpeedControl';

const LazyLoopTransportControl = lazy(() =>
  import('./LoopTransportControl').then((m) => ({ default: m.LoopTransportControl })),
);

function PlayerSeekLoopBand({ loopRange, duration }: { loopRange: LoopRange | null; duration: number }) {
  if (!loopRange || !Number.isFinite(duration) || duration <= 0) return null;
  const leftPct = Math.max(0, Math.min(100, (loopRange.startTime / duration) * 100));
  const rightPct = Math.max(leftPct, Math.min(100, (loopRange.endTime / duration) * 100));
  const widthPct = Math.max(0.6, rightPct - leftPct);
  return (
    <div
      className="seek-loop-band"
      data-enabled={loopRange.enabled ? 'true' : 'false'}
      aria-hidden="true"
      style={{ left: `${leftPct.toFixed(3)}%`, width: `${widthPct.toFixed(3)}%` }}
    />
  );
}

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
  if (
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    history.state?.listeningOrigin !== linkUrl(event.currentTarget) ||
    history.length < 2
  ) {
    return;
  }
  event.preventDefault();
  history.back();
}

function safeDuration(raw: number): number {
  return Number.isFinite(raw) && raw > 0 ? raw : 0;
}

function clampToDuration(sec: number, dur: number): number {
  if (!Number.isFinite(sec)) return 0;
  return Math.max(0, dur > 0 ? Math.min(sec, dur) : sec);
}

function resolveDisplayTitle(piece: ActivePieceMeta | null, locale: Locale): string {
  if (!piece) return t(albums[0].title);
  if (piece.coverIndex !== undefined && piece.coverIndex >= 0 && albums[piece.coverIndex]) {
    return t(albums[piece.coverIndex].title);
  }
  if (!isChineseLocale(locale) && piece.titleEn) return piece.titleEn;
  return piece.title;
}

function resolveDisplayArtist(piece: ActivePieceMeta | null, locale: Locale): string {
  if (!piece) return albums[0].artist;
  if (piece.coverIndex !== undefined && piece.coverIndex >= 0 && albums[piece.coverIndex]) {
    const a = albums[piece.coverIndex];
    return showsLocalizedComposer(locale) ? t(a.composer as MessageKey) : a.artist;
  }
  if (!showsLocalizedComposer(locale) && piece.artistEn) return piece.artistEn;
  return piece.artist || piece.artistEn || '';
}

function PlayerTimeline({
  pieceKey,
  playing,
  initialDuration,
  loopRange,
}: {
  pieceKey: string;
  playing: boolean;
  initialDuration: number;
  loopRange: LoopRange | null;
}) {
  const sliderRef = useRef<HTMLInputElement>(null);
  const nowRef = useRef<HTMLSpanElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const isScrubbingRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);
  const syncRef = useRef<((force?: boolean) => void) | null>(null);

  const commitScrub = () => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    const target = pendingSeekRef.current;
    pendingSeekRef.current = null;
    if (target !== null) {
      usePlaybackStore.getState().seek(target);
    } else {
      syncRef.current?.(true);
    }
  };

  const cancelScrub = () => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    pendingSeekRef.current = null;
    syncRef.current?.(true);
  };

  useEffect(() => {
    return () => {
      isScrubbingRef.current = false;
      pendingSeekRef.current = null;
    };
  }, [pieceKey]);

  useEffect(() => {
    const onUp = () => commitScrub();
    const onCancel = () => cancelScrub();
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, []);

  useEffect(() => {
    let timer = 0;
    let lastMax = '';
    let lastVal = '';
    let lastPct = '';
    let lastNow = '';
    let lastEnd = '';

    const syncOnce = (force = false) => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const dur = safeDuration(getPlaybackDuration()) || safeDuration(initialDuration);
      const cur = clampToDuration(getPlaybackTime(), dur);
      if (isScrubbingRef.current) {
        lastVal = '';
        lastPct = '';
      } else {
        if (sliderRef.current) {
          const nextMax = String(dur || 100);
          if (force || nextMax !== lastMax) {
            lastMax = nextMax;
            sliderRef.current.max = nextMax;
          }
          const nextVal = cur.toFixed(2);
          if (force || nextVal !== lastVal) {
            lastVal = nextVal;
            sliderRef.current.value = nextVal;
          }
          const pctNum = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
          const nextPct = `${pctNum.toFixed(2)}%`;
          if (force || nextPct !== lastPct) {
            lastPct = nextPct;
            sliderRef.current.style.setProperty('--played', nextPct);
          }
        }
        if (nowRef.current) {
          const nowText = clock(cur);
          if (force || nowText !== lastNow) {
            lastNow = nowText;
            nowRef.current.textContent = nowText;
          }
        }
      }
      if (endRef.current) {
        const endText = clock(dur);
        if (force || endText !== lastEnd) {
          lastEnd = endText;
          endRef.current.textContent = endText;
        }
      }
    };

    syncRef.current = syncOnce;
    const onVisibility = () => {
      if (!document.hidden) syncOnce(true);
    };
    const unsub = subscribePlaybackClock(() => syncOnce(false));
    document.addEventListener('visibilitychange', onVisibility);
    syncOnce(true);
    if (playing) {
      timer = window.setInterval(() => syncOnce(false), 100);
    }
    return () => {
      syncRef.current = null;
      document.removeEventListener('visibilitychange', onVisibility);
      unsub();
      if (timer) window.clearInterval(timer);
    };
  }, [pieceKey, playing, initialDuration]);

  return (
    <div className="player-timeline sample-progress">
      <span ref={nowRef} id="timeTxt">0:00</span>
      <div className="seek-slider-wrap">
        <PlayerSeekLoopBand loopRange={loopRange} duration={safeDuration(initialDuration)} />
        <Slider
          ref={sliderRef}
          id="seekSlider"
          aria-label={t('播放位置')}
          min={0}
          max={safeDuration(initialDuration) || 100}
          step={0.1}
          defaultValue={0}
          onPointerDown={(e) => {
            if (e.currentTarget.disabled) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            isScrubbingRef.current = true;
            pendingSeekRef.current = null;
          }}
          onPointerUp={() => commitScrub()}
          onPointerCancel={() => cancelScrub()}
          onChange={(e) => {
            const dur = safeDuration(getPlaybackDuration()) || safeDuration(initialDuration);
            const clamped = clampToDuration(e.currentTarget.valueAsNumber, dur);
            if (isScrubbingRef.current) {
              pendingSeekRef.current = clamped;
              if (sliderRef.current) {
                const pctNum = dur > 0 ? Math.min(100, Math.max(0, (clamped / dur) * 100)) : 0;
                sliderRef.current.style.setProperty('--played', `${pctNum.toFixed(2)}%`);
              }
              if (nowRef.current) {
                const previewText = clock(clamped);
                if (nowRef.current.textContent !== previewText) nowRef.current.textContent = previewText;
              }
              return;
            }
            usePlaybackStore.getState().seek(clamped);
          }}
        />
      </div>
      <span ref={endRef}>{clock(safeDuration(initialDuration))}</span>
    </div>
  );
}

/** Single unified persistent bottom player bar across all listening, browsing, editor, and studio views. */
export function PlayerBar({
  activeView = false,
  returnHref = '/',
  onReturn,
}: {
  activeView?: boolean;
  returnHref?: string;
  onReturn?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const locale = useLocale();
  const activePiece = usePlaybackStore((s) => s.activePiece);
  const backend = usePlaybackStore((s) => s.backend);
  const playing = usePlaybackStore((s) => s.playing);
  const waiting = usePlaybackStore((s) => s.waiting);
  const failed = usePlaybackStore((s) => s.failed);
  const errorMsg = usePlaybackStore((s) => s.errorMsg);
  const duration = usePlaybackStore((s) => s.duration);
  const playbackRate = usePlaybackStore((s) => s.playbackRate);
  const setPlaybackRate = usePlaybackStore((s) => s.setPlaybackRate);
  const queue = usePlaybackStore((s) => s.queue);
  const useLiveLoop = backend === 'live';
  const recordLoopRange = useRecords((s) => s.loopRange);
  const recordLoopBars = useRecords((s) => s.loopBars);
  const liveLoopRange = useRecords((s) => s.liveLoopRange);
  const liveLoopBars = useRecords((s) => s.liveLoopBars);
  const loopRange = useLiveLoop ? liveLoopRange : recordLoopRange;
  const loopBars = useLiveLoop ? liveLoopBars : recordLoopBars;
  const setLoopRange = (range: LoopRange | null) =>
    useLiveLoop ? getLiveLoopController()?.setLoopRange(range) : useRecords.getState().setLoopRange(range);
  const toggleLoop = () =>
    useLiveLoop ? getLiveLoopController()?.toggleLoop() : useRecords.getState().toggleLoop();
  const setLoopPause = (sec: BreathPauseSec) =>
    useLiveLoop ? getLiveLoopController()?.setLoopPause(sec) : useRecords.getState().setLoopPause(sec);
  const clearLoop = () =>
    useLiveLoop ? getLiveLoopController()?.clearLoop() : useRecords.getState().clearLoop();

  const hasQueue = Boolean(queue && queue.ids.length >= 2);
  const isWaiting = waiting && playing;
  const needsRetry = failed && backend === 'live';

  useSpaceShortcut(() => usePlaybackStore.getState().togglePlay(), {
    enabled: () => !standRoute(),
  });

  const displayTitle = resolveDisplayTitle(activePiece, locale);
  const displayArtist = resolveDisplayArtist(activePiece, locale);
  const subtitleParts = activeView && activePiece?.trackLabel
    ? [activePiece.trackLabel, activePiece.keyBadge]
    : [displayArtist, activePiece?.opus || activePiece?.trackLabel, activePiece?.keyBadge];
  const displaySubtitle = subtitleParts.filter(Boolean).join(' · ');

  const curUrl = currentUrl();
  const curPath = canonicalPathname(location.pathname);
  const safeReturnHref =
    returnHref && returnHref !== curUrl && returnHref !== curPath
      ? returnHref
      : HOME_PATH;
  const linkHref = activeView
    ? safeReturnHref
    : (activePiece?.href || editorHref(activePiece?.scoreId));

  const coverIndex = activePiece?.coverIndex;
  const jacketProps =
    coverIndex !== undefined && coverIndex >= 0
      ? { id: coverIndex }
      : {
          scoreId: activePiece?.scoreId,
          albumId: activePiece?.albumId,
          title: displayArtist || 'Opuslin',
          subtitle: displayTitle,
        };

  const favoriteScore =
    activePiece && isPublicScoreId(activePiece.scoreId)
      ? coverIndex !== undefined && coverIndex >= 0
        ? albumInfo(coverIndex)
        : {
            id: activePiece.scoreId,
            name: activePiece.title,
            nameEn: activePiece.titleEn,
            composer: activePiece.artistEn || activePiece.artist,
          }
      : null;

  const playLabel = isWaiting
    ? t('取消加载')
    : needsRetry
      ? t('重试音色')
      : playing
        ? t('暂停')
        : t('播放');
  const playTitle = isWaiting
    ? t('取消加载')
    : needsRetry
      ? t('重试音色')
      : `${playing ? t('暂停') : t('播放')} (Space)`;

  const handlePlayClick = () => {
    const store = usePlaybackStore.getState();
    if (needsRetry) {
      store.retry();
    } else if (isWaiting) {
      store.pause();
    } else {
      store.togglePlay();
    }
  };

  return (
    <div
      className="record-bar player"
      data-playing={playing}
      data-active-view={activeView ? 'true' : undefined}
      data-tracks={hasQueue ? 'true' : undefined}
      role="region"
      aria-label={t('唱片播放器')}
    >
      {failed && (
        <Alert variant="destructive" className="sample-error">
          <AlertCircle aria-hidden />
          <AlertDescription>
            {errorMsg || t('播放中断，请检查网络。频繁切歌后可等一分钟重试。')}
          </AlertDescription>
          <AlertActions>
            <Button variant="outline" size="sm" onClick={() => usePlaybackStore.getState().retry()}>
              {t('重试')}
            </Button>
          </AlertActions>
        </Alert>
      )}
      <div className="sample-title player-now-wrap">
        <a className="player-now" href={linkHref} onClick={activeView ? onReturn : undefined}>
          <span className="mini-sleeve" aria-hidden="true">
            <i className="vinyl-disc" />
            <Jacket {...jacketProps} />
          </span>
          <span className="trackname player-caption">
            <strong title={displayTitle}>{displayTitle}</strong>
            <small>{displaySubtitle}</small>
          </span>
          <span className="sr-only"> {activeView ? t('收起播放器') : t('展开播放器')}</span>
        </a>
        {favoriteScore && <FavoriteButton score={favoriteScore} />}
      </div>
      <div className="player-controls preview-controls">
        <PlaybackModeButton />
        {(loopBars.length > 0 || loopRange !== null) && (
          <Suspense fallback={null}>
            <LazyLoopTransportControl
              loopRange={loopRange}
              loopBars={loopBars}
              setLoopRange={setLoopRange}
              toggleLoop={toggleLoop}
              setLoopPause={setLoopPause}
              clearLoop={clearLoop}
              idPrefix="player-loop"
            />
          </Suspense>
        )}
        {hasQueue && (
          <Button
            id="albumPrevious"
            className="album-skip skip-back"
            size="icon"
            variant="ghost"
            aria-label={t('上一首')}
            onClick={() => usePlaybackStore.getState().skip(-1)}
          >
            <SkipBack fill="currentColor" aria-hidden />
          </Button>
        )}
        <button
          id="playBtn"
          type="button"
          className="sample-play"
          data-retry={needsRetry ? 'true' : undefined}
          disabled={!activePiece}
          onClick={handlePlayClick}
          aria-keyshortcuts={needsRetry ? undefined : 'Space'}
          aria-label={playLabel}
          title={playTitle}
        >
          {isWaiting ? (
            <LoaderCircle aria-hidden="true" className="spin" />
          ) : needsRetry ? (
            <RotateCw aria-hidden="true" className="retry-icon" />
          ) : playing ? (
            <Pause aria-hidden="true" fill="currentColor" />
          ) : (
            <Play aria-hidden="true" fill="currentColor" style={{ marginLeft: 2 }} />
          )}
          <span className="sr-only">{playLabel}</span>
        </button>
        {hasQueue && (
          <Button
            id="albumNext"
            className="album-skip skip-forward"
            size="icon"
            variant="ghost"
            aria-label={t('下一首')}
            onClick={() => usePlaybackStore.getState().skip(1)}
          >
            <SkipForward fill="currentColor" aria-hidden />
          </Button>
        )}
        {(!activeView || !hasQueue) && (
          <button
            id="stopBtn"
            type="button"
            disabled={!activePiece}
            onClick={() => usePlaybackStore.getState().stop()}
            aria-label={t('停止')}
            title={t('停止')}
          >
            <Square aria-hidden />
          </button>
        )}
        <PlaybackSpeedControl
          rate={playbackRate}
          onRateChange={setPlaybackRate}
          disabled={!activePiece}
        />
      </div>
      <PlayerTimeline
        pieceKey={`${activePiece?.scoreId ?? ''}:${backend}`}
        playing={playing}
        initialDuration={duration}
        loopRange={loopRange}
      />
    </div>
  );
}
