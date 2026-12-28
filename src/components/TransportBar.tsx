import { keyLabel } from './music/keyLabels';
import type { Transposition } from '../engine/transpose';
import { useScoreArtwork } from './repertoire/albumLookup';
import { Slider } from './ui/slider';
import { t, display } from '../i18n';
import { sharedTake, studioHref } from '../navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Play,
  Pause,
  Square,
  Loader2,
  LoaderCircle,
  RotateCw,
  FolderOpen,
  Download,
  AudioWaveform,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { CountInPulsePill, MetronomeIcon, MetronomePopover } from './MetronomePopover';
import { formatTakeModelLabel, getRubatoStyle } from '../engine/performance/rubatoStyles';
import { PIANO_PRESETS, HALL_IR_PRESETS, PREVIEW_TIMBRE_ID } from '../engine/pianoAudio';
import { pianoPlayer } from '../engine/instances';
import { useStudioStore, fmtTime } from '../store/useStudioStore';
import { useScoreStore } from '../store/useScoreStore';
import { takeLetter } from './PipelineHeader';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Select, SelectOption } from './ui/select';
import { albums } from '../store/recordPlayer';
import { Jacket } from './records/Artwork';
import { PlaybackModeButton } from './records/Listening';
import { PlaybackSpeedControl } from './PlaybackSpeedControl';
import type { useAlbumTracks } from './music/useAlbumTracks';
import { TooltipProvider, Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

export function StudioBar() {
  const title = useStudioStore(s=>s.performanceTitle);
  return <TooltipProvider><PlayerBar title={display(title)} /></TooltipProvider>;
}

function formatPlayedPct(sec: number, dur: number): string {
  const pctNum = dur > 0 ? Math.min(100, Math.max(0, (sec / dur) * 100)) : 0;
  return `${pctNum.toFixed(2)}%`;
}

function safeDuration(rawDur: number): number {
  return Number.isFinite(rawDur) && rawDur > 0 ? rawDur : 0;
}

function clampToDuration(sec: number, dur: number): number {
  if (!Number.isFinite(sec)) return 0;
  return Math.max(0, Math.min(sec, dur));
}

/** Persistent transport, synchronised with the piano audio clock. */
export function PlayerBar({
  title,
  transposition,
  tracks,
  actions,
  activeView = false,
  loading = false,
}: {
  title: string;
  transposition?: Transposition;
  tracks?: ReturnType<typeof useAlbumTracks>;
  actions?: ReactNode;
  activeView?: boolean;
  loading?: boolean;
}) {
  const base=useStudioStore(s=>Boolean(s.performanceSource&&s.takes[0]?.id===s.activeTakeId&&s.takes[0].model==='midi'));
  const listening=useStudioStore(s=>Boolean(s.takes[0]?.id===s.activeTakeId&&s.takes[0].scoreBytes));
  const selectedPresetId = useScoreStore((s) => s.selectedPresetId);
  const pieceId = useStudioStore(s => s.pieceId) || (loading ? selectedPresetId : undefined);
  const artwork = useScoreArtwork(pieceId);
  const cover = albums.findIndex(a => a.score === pieceId);
  const hasScore = useStudioStore((s) => Boolean(s.scoreMidi));
  const pianoReady = useStudioStore(s => s.pianoReady);
  const pianoLoading = useStudioStore(s => s.pianoLoading);
  const busy = useStudioStore((s) => s.busy);
  const streamingReady = useStudioStore((s) => s.streamingReady);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const togglePlay = useStudioStore((s) => s.togglePlay);
  const retryTimbre = useStudioStore((s) => s.retryTimbre);
  const stopPlayback = useStudioStore((s) => s.stopPlayback);
  const seekTo = useStudioStore((s) => s.seekTo);
  const metronomeEnabled = useStudioStore((s) => s.metronomeEnabled);
  const countInBars = useStudioStore((s) => s.countInBars);
  const countingIn = useStudioStore((s) => s.countingIn);
  const countInBeat = useStudioStore((s) => s.countInBeat);
  const setMetronomeEnabled = useStudioStore((s) => s.setMetronomeEnabled);
  const cancelCountIn = useStudioStore((s) => s.cancelCountIn);
  const [metroOpen, setMetroOpen] = useState(false);
  const metroBtnRef = useRef<HTMLButtonElement>(null);
  const playbackRate = useStudioStore((s) => s.playbackRate);
  const setPlaybackRate = useStudioStore((s) => s.setPlaybackRate);
  const track = useStudioStore((s) => s.activeTrack);
  const activeTake = useStudioStore((s) => s.takes.find(take => take.id === s.activeTakeId));
  const takeIndex = useStudioStore((s) => s.takes.findIndex(take => take.id === s.activeTakeId));
  const finalTake = Boolean(activeTake?.finalMidi);

  // Update seek bar & clock via direct DOM refs -> zero React re-renders during playback.
  // Use a 100 ms visible-tab timer (instead of 60/120 Hz rAF) and pause while tab is hidden.
  const seekRef = useRef<HTMLInputElement>(null);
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
      seekTo(target);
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
  }, [pieceId, track, activeTake?.id]);

  useEffect(() => {
    const onWindowPointerUp = () => commitScrub();
    const onWindowPointerCancel = () => cancelScrub();
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    return () => {
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
    };
  }, [seekTo]);

  useEffect(() => {
    let pulseTimer = 0;
    const unsub = pianoPlayer.subscribeMetronomePulse?.((pulse) => {
      const btn = metroBtnRef.current;
      if (!btn) return;
      if (pulseTimer) {
        window.clearTimeout(pulseTimer);
        pulseTimer = 0;
      }
      if (!pulse) {
        delete btn.dataset.pulse;
        return;
      }
      btn.dataset.pulse = pulse.isDownbeat ? 'downbeat' : 'beat';
      pulseTimer = window.setTimeout(() => {
        if (metroBtnRef.current) delete metroBtnRef.current.dataset.pulse;
        pulseTimer = 0;
      }, 130);
    });
    return () => {
      unsub?.();
      if (pulseTimer) window.clearTimeout(pulseTimer);
    };
  }, []);

  useEffect(() => {
    let timer = 0;
    let lastMax = '';
    let lastVal = '';
    let lastPct = '';
    const syncOnce = (force = false) => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const state = useStudioStore.getState();
      const cur = pianoPlayer.getCurrentTime();
      const dur = safeDuration(state.getActiveTrackData().duration);
      if (isScrubbingRef.current) {
        lastVal = '';
        lastPct = '';
      } else {
        const clamped = clampToDuration(cur, dur);
        if (seekRef.current) {
          const nextMax = String(dur || 100);
          if (force || nextMax !== lastMax) {
            lastMax = nextMax;
            seekRef.current.max = nextMax;
          }
          const nextVal = clamped.toFixed(2);
          if (force || nextVal !== lastVal) {
            lastVal = nextVal;
            seekRef.current.value = nextVal;
          }
          const nextPct = formatPlayedPct(clamped, dur);
          if (force || nextPct !== lastPct) {
            lastPct = nextPct;
            seekRef.current.style.setProperty('--played', nextPct);
          }
        }
        if (nowRef.current) {
          const curText = fmtTime(clamped);
          if (nowRef.current.textContent !== curText) nowRef.current.textContent = curText;
        }
      }
      if (endRef.current) {
        const endText = fmtTime(dur);
        if (endRef.current.textContent !== endText) endRef.current.textContent = endText;
      }
    };
    syncRef.current = syncOnce;
    const onVisibility = () => {
      if (!document.hidden) syncOnce();
    };
    const onClock = () => syncOnce();
    syncOnce();
    const unsub = pianoPlayer.subscribeClock(onClock);
    document.addEventListener('visibilitychange', onVisibility);
    if (isPlaying) {
      timer = window.setInterval(() => syncOnce(), 100);
    }
    return () => {
      syncRef.current = null;
      document.removeEventListener('visibilitychange', onVisibility);
      unsub();
      if (timer) window.clearInterval(timer);
    };
  }, [isPlaying, pieceId, track, activeTake?.id]);

  const trackName = loading ? t('正在准备乐谱…') : base ? t('原谱演奏') : track === 'score' && !finalTake ? t("原谱演奏")
    : listening && activeTake
      ? (activeTake.model === 'rubato' ? t(getRubatoStyle(activeTake.rubatoStyleId).shortKey) : formatTakeModelLabel(activeTake.model, activeTake.rubatoStyleId, t))
    : t("版本 {0}", takeLetter(Math.max(0, takeIndex)));
  const isWaiting = loading || pianoLoading;
  const needsRetry = !loading && !pianoLoading && !pianoReady;
  const playDisabled = isWaiting || (!needsRetry && ((busy && !streamingReady) || !hasScore));
  const playLabel = isWaiting
    ? t('准备音色…')
    : needsRetry
      ? t('重试音色')
      : isPlaying
        ? t('暂停')
        : t('播放');
  const playTitle = isWaiting
    ? t('准备音色…')
    : needsRetry
      ? t('重试音色')
      : `${isPlaying ? t("暂停") : t("播放")} (Space)`;
  return (
    <div
      className="player"
      data-playing={isPlaying}
      data-active-view={activeView ? 'true' : undefined}
      data-tracks={tracks ? 'true' : undefined}
      role="region"
      aria-label={t("播放")}
    >
      <div className="player-now-wrap">
        <a className="player-now" href={studioHref(sharedTake())}>
          <span className="mini-sleeve" aria-hidden="true">
            <i className="vinyl-disc"/><Jacket {...(artwork ?? { id: cover < 0 ? 4 : cover })} />
          </span>
          <div className="player-caption"><b title={title}>{title}</b><span>{trackName}{transposition && (transposition.semitones || transposition.arrangement) ? ' · ' + keyLabel(transposition) : ''}</span></div>
        </a>
        {actions}
      </div>
      <div className="player-controls">
        <PlaybackModeButton />
        {tracks?.previous}
        <button
          id="playBtn"
          data-retry={needsRetry ? 'true' : undefined}
          disabled={playDisabled}
          onClick={needsRetry ? () => void retryTimbre() : togglePlay}
          aria-keyshortcuts={needsRetry ? undefined : 'Space'}
          aria-label={playLabel}
          title={playTitle}
        >
          {isWaiting ? (
            <LoaderCircle aria-hidden="true" className="spin" />
          ) : needsRetry ? (
            <RotateCw aria-hidden="true" className="retry-icon" />
          ) : isPlaying ? (
            <Pause aria-hidden="true" />
          ) : (
            <Play aria-hidden="true" style={{ marginLeft: 2 }} />
          )}
          <span className="sr-only">{playLabel}</span>
        </button>
        {tracks?.next}
        {(!activeView || !tracks) && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button id="stopBtn" disabled={loading || !hasScore} onClick={stopPlayback} aria-label={t("停止")}>
                <Square />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t("停止")}</TooltipContent>
          </Tooltip>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              ref={metroBtnRef}
              id="metronomeBtn"
              type="button"
              className="metronome-toggle"
              aria-pressed={metronomeEnabled}
              aria-label={metronomeEnabled ? t('关闭节拍器') : t('开启节拍器')}
              onClick={() => setMetronomeEnabled(!metronomeEnabled)}
            >
              <MetronomeIcon />
            </button>
          </TooltipTrigger>
          <TooltipContent>{metronomeEnabled ? t('关闭节拍器') : t('开启节拍器')}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              id="metronomeSettingsBtn"
              type="button"
              className="metronome-settings-btn"
              data-metronome-trigger="true"
              data-countin={countInBars > 0 ? String(countInBars) : undefined}
              aria-expanded={metroOpen}
              aria-controls="player-metronome-sheet"
              aria-label={t('节拍器设置')}
              onClick={() => setMetroOpen((v) => !v)}
            >
              {countInBars > 0 ? (
                <span className="metronome-countin-tag whitespace-nowrap">{countInBars}×</span>
              ) : (
                <SlidersHorizontal aria-hidden="true" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>{t('节拍器设置')}</TooltipContent>
        </Tooltip>
        <PlaybackSpeedControl
          rate={playbackRate}
          onRateChange={setPlaybackRate}
          disabled={loading}
        />
      </div>
      {countingIn && countInBeat && (
        <CountInPulsePill
          beat={countInBeat}
          onCancel={cancelCountIn}
          className="player-countin-pill"
        />
      )}
      {metroOpen && (
        <MetronomePopover
          id="player-metronome-sheet"
          className="player-metronome-sheet"
          onClose={() => setMetroOpen(false)}
        />
      )}
      <div className="player-timeline">
        <span ref={nowRef} id="timeTxt">00:00</span>
        <Slider
          ref={seekRef}
          aria-label={t("播放位置")}
          id="seekSlider"
          min={0}
          max={100}
          step={0.1}
          defaultValue={0}
          disabled={loading || !hasScore}
          onPointerDown={(e) => {
            if (e.currentTarget.disabled) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            isScrubbingRef.current = true;
            pendingSeekRef.current = null;
          }}
          onPointerUp={() => commitScrub()}
          onPointerCancel={() => cancelScrub()}
          onChange={(e) => {
            const dur = safeDuration(useStudioStore.getState().getActiveTrackData().duration);
            const clamped = clampToDuration(Number(e.target.value), dur);
            if (isScrubbingRef.current) {
              pendingSeekRef.current = clamped;
              if (seekRef.current) {
                seekRef.current.style.setProperty('--played', formatPlayedPct(clamped, dur));
              }
              if (nowRef.current) {
                const previewText = fmtTime(clamped);
                if (nowRef.current.textContent !== previewText) nowRef.current.textContent = previewText;
              }
              return;
            }
            seekTo(clamped);
          }}
        />
        <span ref={endRef}>00:00</span>
      </div>
    </div>
  );
}

export function SoundFields({
  pianoStatus,
  compact = false,
  idPrefix = '',
}: {
  pianoStatus: string;
  compact?: boolean;
  idPrefix?: string;
}) {
  const isMultiInstrument = useStudioStore((s) => s.isMultiInstrument);
  const activeTimbreId = useStudioStore((s) => s.activeTimbreId);
  const timbreDesc = useStudioStore((s) => s.timbreDesc);
  const customTimbres = useStudioStore((s) => s.customTimbres);
  const activeHallId = useStudioStore((s) => s.activeHallId);
  const reverbWet = useStudioStore((s) => s.reverbWet);
  const resonanceAmount = useStudioStore((s) => s.resonanceAmount);
  const pianoReady = useStudioStore((s) => s.pianoReady);
  const pianoLoading = useStudioStore((s) => s.pianoLoading);
  const pianoProgress = useStudioStore((s) => s.pianoProgress);
  const failedTimbreId = useStudioStore((s) => s.failedTimbreId);
  const hallError = useStudioStore((s) => s.hallError);
  const switchTimbre = useStudioStore((s) => s.switchTimbre);
  const retryTimbre = useStudioStore((s) => s.retryTimbre);
  const importCustomSf2 = useStudioStore((s) => s.importCustomSf2);
  const switchHallIr = useStudioStore((s) => s.switchHallIr);
  const retryHallIr = useStudioStore((s) => s.retryHallIr);
  const setReverbWet = useStudioStore((s) => s.setReverbWet);
  const setResonanceAmount = useStudioStore((s) => s.setResonanceAmount);
  const [cachedUrls, setCachedUrls] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    const urls = PIANO_PRESETS.map((p) => p.sf2Url).filter((u): u is string => Boolean(u));
    void import('../engine/assetPacks')
      .then(({ getCachedAssetUrls }) => getCachedAssetUrls(urls))
      .then((found) => {
        if (active) setCachedUrls(found);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pianoReady, activeTimbreId]);

  const handleSf2 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void importCustomSf2(f);
    e.target.value = '';
  };

  const timbreId = idPrefix + 'timbreSelect';
  const hallId = idPrefix + 'hallSelect';
  const reverbId = idPrefix + 'reverbSlider';
  const resId = idPrefix + 'resSlider';
  const needsRetry = !pianoLoading && !pianoReady;
  const showTimbreRecovery = !pianoLoading && (!pianoReady || Boolean(failedTimbreId));
  const progressPct =
    pianoProgress && pianoProgress.total > 0
      ? Math.max(0, Math.min(100, Math.round((pianoProgress.loaded / pianoProgress.total) * 100)))
      : null;
  const hallErrorText = display(hallError);

  return (
    <div className={compact ? 'sound-fields sound-fields-compact' : 'sound-fields'}>
      <div className="sound-select-grid">
        <div className="mixer-field">
          <label htmlFor={timbreId}>{isMultiInstrument ? t("演奏音色") : t("钢琴音色")}</label>
          <Select
            id={timbreId}
            size={compact ? 'sm' : 'default'}
            wrapperClassName="w-full"
            title={display(timbreDesc)}
            value={activeTimbreId}
            onValueChange={value => void switchTimbre(value)}
          >
            {PIANO_PRESETS.map((p) => {
              const isCached = Boolean(p.sf2Url && cachedUrls.has(p.sf2Url));
              const meta = p.sizeLabel
                ? `${p.sizeLabel} · ${isCached ? t('已缓存') : t('需下载')}`
                : t('即时');
              return (
                <SelectOption key={p.id} value={p.id}>
                  <span className="sound-option">
                    <span className="sound-option-name">{p.shortName}</span>
                    <span className="sound-option-meta">{meta}</span>
                  </span>
                </SelectOption>
              );
            })}
            {customTimbres.map((c) => (
              <SelectOption key={c.id} value={c.id}>{c.name}</SelectOption>
            ))}
          </Select>
        </div>
        <div className="mixer-field">
          <label htmlFor={hallId}>{t("演奏空间")}</label>
          <Select
            id={hallId}
            size={compact ? 'sm' : 'default'}
            wrapperClassName="w-full"
            value={activeHallId}
            onValueChange={value => void switchHallIr(value)}
          >
            {HALL_IR_PRESETS.map((h) => (
              <SelectOption key={h.id} value={h.id}>{h.shortName}</SelectOption>
            ))}
          </Select>
        </div>
      </div>
      {hallErrorText && (
        <div className="sound-inline-alert" role="alert">
          <span>{hallErrorText}</span>
          <Button size="xs" variant="outline" onClick={() => void retryHallIr()}>
            <RotateCw aria-hidden="true" />
            {t('重试')}
          </Button>
        </div>
      )}
      <div className="sound-slider-grid">
        <label className="level-control">
          {t("厅堂混响")} <output>{Math.round(reverbWet * 100)}%</output>
          <Slider id={reverbId} min={0} max={0.65} step={0.05} value={reverbWet}
            onChange={(e) => setReverbWet(Number(e.target.value))} />
        </label>
        <label className="level-control">
          {t("琴弦共鸣")} <output>{Math.round(resonanceAmount * 100)}%</output>
          <Slider id={resId} min={0} max={1} step={0.05} value={resonanceAmount}
            onChange={(e) => setResonanceAmount(Number(e.target.value))} />
        </label>
      </div>
      {pianoLoading && (
        <div
          className="sound-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct ?? undefined}
          aria-label={pianoStatus}
        >
          <span
            className={progressPct === null ? 'sound-progress-bar sound-progress-indeterminate' : 'sound-progress-bar'}
            style={progressPct === null ? undefined : { width: `${progressPct}%` }}
          />
        </div>
      )}
      {showTimbreRecovery && (
        <div className="sound-inline-alert" role="alert">
          <span>{pianoStatus}</span>
          <div className="sound-recovery-actions">
            <Button size="xs" variant="outline" onClick={() => void retryTimbre()}>
              <RotateCw aria-hidden="true" />
              {t('重试')}
            </Button>
            {needsRetry && activeTimbreId !== PREVIEW_TIMBRE_ID && (
              <Button size="xs" variant="ghost" onClick={() => void switchTimbre(PREVIEW_TIMBRE_ID)}>
                {t('使用轻量钢琴')}
              </Button>
            )}
          </div>
        </div>
      )}
      <div className="sound-meta-row">
        {!showTimbreRecovery && (
          <div className="sound-status-group" role="status">
            <small>{pianoStatus}</small>
          </div>
        )}
        <label className="sf-import">
          <FolderOpen size={14} aria-hidden="true" />
          {t("导入本地音色")}
          <input type="file" accept=".sf2,.sf3,.dls" className="sr-only" onChange={handleSf2} />
        </label>
      </div>
    </div>
  );
}

export function SoundPanel({
  pianoStatus,
  showExport = true,
  compact = false,
}: {
  pianoStatus: string;
  showExport?: boolean;
  compact?: boolean;
}) {
  const hasScore = useStudioStore((s) => Boolean(s.scoreMidi));
  const exportingWav = useStudioStore((s) => s.exportingWav);
  const downloadMidi = useStudioStore((s) => s.downloadMidi);
  const exportWav = useStudioStore((s) => s.exportWav);

  return (
    <Card asChild className={compact ? 'studio-mixer studio-mixer-compact grid' : 'studio-mixer grid'}><aside>
      <div className="studio-card-head">
        <h2 className="panel-title" style={{ marginBottom: 0 }}>{t("声音与声场")}</h2>
      </div>
      <SoundFields pianoStatus={pianoStatus} compact={compact} />
      {showExport && (
        <footer>
          <h2 className="panel-title" style={{ margin: '4px 0 4px' }}>{t("带走这一版")}</h2>
          <button id="dlMidiBtn" className="row-link" disabled={!hasScore} onClick={downloadMidi}>
            <i><Download /></i>
            <span><b>{t("下载 MIDI")}</b><small>{t("含踏板控制")}</small></span>
            <ChevronRight />
          </button>
          <button
            id="exportWavBtn"
            type="button"
            className="row-link"
            disabled={!hasScore || exportingWav}
            aria-busy={exportingWav ? 'true' : undefined}
            onClick={() => void exportWav()}
          >
            <i>
              {exportingWav ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <AudioWaveform aria-hidden />}
            </i>
            <span><b>{exportingWav ? t("渲染中…") : t("导出 WAV")}</b><small>{t("包含音色与厅堂混响")}</small></span>
            <ChevronRight aria-hidden />
          </button>
        </footer>
      )}
    </aside></Card>
  );
}
