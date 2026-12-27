import { keyLabel } from './music/keyLabels';
import type { Transposition } from '../engine/transpose';
import { useScoreArtwork } from './repertoire/scoreArtwork';
import { Slider } from './ui/slider';
import { t, display } from '../i18n';
import { sharedTake, studioHref } from '../navigation';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import {
  Play,
  Pause,
  Square,
  LoaderCircle,
  FolderOpen,
  Download,
  AudioWaveform,
  ChevronRight,
} from 'lucide-react';
import { formatTakeModelLabel, getRubatoStyle } from '../engine/performance/rubatoStyles';
import { PIANO_PRESETS, HALL_IR_PRESETS } from '../engine/pianoAudio';
import { pianoPlayer } from '../engine/instances';
import { useStudioStore, fmtTime } from '../store/useStudioStore';
import { useScoreStore } from '../store/useScoreStore';
import { takeLetter } from './PipelineHeader';
import { Card } from './ui/card';
import { Select, SelectOption } from './ui/select';
import { albums } from '../store/recordPlayer';
import { Jacket } from './records/Artwork';
import { PlaybackModeButton } from './records/Listening';
import type { useAlbumTracks } from './music/useAlbumTracks';
import { TooltipProvider, Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

export function StudioBar() {
  const title = useStudioStore((s) => s.performanceTitle);
  return (
    <TooltipProvider>
      <PlayerBar title={display(title)} />
    </TooltipProvider>
  );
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
  const base = useStudioStore((s) =>
    Boolean(
      s.performanceSource && s.takes[0]?.id === s.activeTakeId && s.takes[0].model === 'midi',
    ),
  );
  const listening = useStudioStore((s) =>
    Boolean(s.takes[0]?.id === s.activeTakeId && s.takes[0].scoreBytes),
  );
  const selectedPresetId = useScoreStore((s) => s.selectedPresetId);
  const pieceId = useStudioStore((s) => s.pieceId) || (loading ? selectedPresetId : undefined);
  const artwork = useScoreArtwork(pieceId);
  const cover = albums.findIndex((a) => a.score === pieceId);
  const hasScore = useStudioStore((s) => Boolean(s.scoreMidi));
  const pianoReady = useStudioStore((s) => s.pianoReady);
  const busy = useStudioStore((s) => s.busy);
  const streamingReady = useStudioStore((s) => s.streamingReady);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const togglePlay = useStudioStore((s) => s.togglePlay);
  const stopPlayback = useStudioStore((s) => s.stopPlayback);
  const seekTo = useStudioStore((s) => s.seekTo);
  const track = useStudioStore((s) => s.activeTrack);
  const activeTake = useStudioStore((s) => s.takes.find((take) => take.id === s.activeTakeId));
  const takeIndex = useStudioStore((s) => s.takes.findIndex((take) => take.id === s.activeTakeId));
  const finalTake = Boolean(activeTake?.finalMidi);

  // Update seek bar & clock via direct DOM refs -> zero React re-renders during playback.
  // Use a 100 ms visible-tab timer (instead of 60/120 Hz rAF) and pause while tab is hidden.
  const seekRef = useRef<HTMLInputElement>(null);
  const nowRef = useRef<HTMLSpanElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const isScrubbingRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);
  const syncRef = useRef<((force?: boolean) => void) | null>(null);

  const commitScrub = useCallback(() => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    const target = pendingSeekRef.current;
    pendingSeekRef.current = null;
    if (target !== null) {
      seekTo(target);
    } else {
      syncRef.current?.(true);
    }
  }, [seekTo]);

  const cancelScrub = useCallback(() => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    pendingSeekRef.current = null;
    syncRef.current?.(true);
  }, []);

  useEffect(() => {
    void pieceId;
    void track;
    void activeTake?.id;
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
  }, [commitScrub, cancelScrub]);

  useEffect(() => {
    void pieceId;
    void track;
    void activeTake?.id;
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

  const trackName = loading
    ? t('正在准备乐谱…')
    : base
      ? t('原谱演奏')
      : track === 'score' && !finalTake
        ? t('原谱演奏')
        : listening && activeTake
          ? activeTake.model === 'rubato'
            ? t(getRubatoStyle(activeTake.rubatoStyleId).shortKey)
            : formatTakeModelLabel(activeTake.model, activeTake.rubatoStyleId, t)
          : t('版本 {0}', takeLetter(Math.max(0, takeIndex)));
  const playDisabled = loading || (busy && !streamingReady) || !hasScore || !pianoReady;
  const playLabel = loading || !pianoReady ? t('准备音色…') : isPlaying ? t('暂停') : t('播放');
  return (
    <section
      className="player"
      data-playing={isPlaying}
      data-active-view={activeView ? 'true' : undefined}
      data-tracks={tracks ? 'true' : undefined}
      aria-label={t('播放')}
    >
      <div className="player-now-wrap">
        <a className="player-now" href={studioHref(sharedTake())}>
          <span className="mini-sleeve" aria-hidden="true">
            <i className="vinyl-disc" />
            <Jacket {...(artwork ?? { id: cover < 0 ? 4 : cover })} />
          </span>
          <div className="player-caption">
            <b title={title}>{title}</b>
            <span>
              {trackName}
              {transposition && (transposition.semitones || transposition.arrangement)
                ? ' · ' + keyLabel(transposition)
                : ''}
            </span>
          </div>
        </a>
        {actions}
      </div>
      <div className="player-controls">
        <PlaybackModeButton />
        {tracks?.previous}
        <button
          type="button"
          id="playBtn"
          disabled={playDisabled}
          onClick={togglePlay}
          aria-keyshortcuts="Space"
          aria-label={playLabel}
          title={`${isPlaying ? t('暂停') : t('播放')} (Space)`}
        >
          {loading || !pianoReady ? (
            <LoaderCircle aria-hidden="true" className="spin" />
          ) : isPlaying ? (
            <Pause aria-hidden="true" />
          ) : (
            <Play aria-hidden="true" style={{ marginLeft: 2 }} />
          )}
          <span className="sr-only">{isPlaying ? t('暂停') : t('播放')}</span>
        </button>
        {tracks?.next}
        {(!activeView || !tracks) && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                id="stopBtn"
                disabled={loading || !hasScore}
                onClick={stopPlayback}
                aria-label={t('停止')}
              >
                <Square />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t('停止')}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <div className="player-timeline">
        <span ref={nowRef} id="timeTxt">
          00:00
        </span>
        <Slider
          ref={seekRef}
          aria-label={t('播放位置')}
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
                if (nowRef.current.textContent !== previewText)
                  nowRef.current.textContent = previewText;
              }
              return;
            }
            seekTo(clamped);
          }}
        />
        <span ref={endRef}>00:00</span>
      </div>
    </section>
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
  const switchTimbre = useStudioStore((s) => s.switchTimbre);
  const importCustomSf2 = useStudioStore((s) => s.importCustomSf2);
  const switchHallIr = useStudioStore((s) => s.switchHallIr);
  const setReverbWet = useStudioStore((s) => s.setReverbWet);
  const setResonanceAmount = useStudioStore((s) => s.setResonanceAmount);

  const handleSf2 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void importCustomSf2(f);
    e.target.value = '';
  };

  const timbreId = idPrefix + 'timbreSelect';
  const hallId = idPrefix + 'hallSelect';
  const reverbId = idPrefix + 'reverbSlider';
  const resId = idPrefix + 'resSlider';

  return (
    <div className={compact ? 'sound-fields sound-fields-compact' : 'sound-fields'}>
      <div className="sound-select-grid">
        <div className="mixer-field">
          <label htmlFor={timbreId}>{isMultiInstrument ? t('演奏音色') : t('钢琴音色')}</label>
          <Select
            id={timbreId}
            size={compact ? 'sm' : 'default'}
            wrapperClassName="w-full"
            title={display(timbreDesc)}
            value={activeTimbreId}
            onValueChange={(value) => void switchTimbre(value)}
          >
            {PIANO_PRESETS.map((p) => (
              <SelectOption key={p.id} value={p.id}>
                {p.shortName}
              </SelectOption>
            ))}
            {customTimbres.map((c) => (
              <SelectOption key={c.id} value={c.id}>
                {c.name}
              </SelectOption>
            ))}
          </Select>
        </div>
        <div className="mixer-field">
          <label htmlFor={hallId}>{t('演奏空间')}</label>
          <Select
            id={hallId}
            size={compact ? 'sm' : 'default'}
            wrapperClassName="w-full"
            value={activeHallId}
            onValueChange={(value) => void switchHallIr(value)}
          >
            {HALL_IR_PRESETS.map((h) => (
              <SelectOption key={h.id} value={h.id}>
                {h.shortName}
              </SelectOption>
            ))}
          </Select>
        </div>
      </div>
      <div className="sound-slider-grid">
        <label className="level-control">
          {t('厅堂混响')} <output>{Math.round(reverbWet * 100)}%</output>
          <Slider
            id={reverbId}
            min={0}
            max={0.65}
            step={0.05}
            value={reverbWet}
            onChange={(e) => setReverbWet(Number(e.target.value))}
          />
        </label>
        <label className="level-control">
          {t('琴弦共鸣')} <output>{Math.round(resonanceAmount * 100)}%</output>
          <Slider
            id={resId}
            min={0}
            max={1}
            step={0.05}
            value={resonanceAmount}
            onChange={(e) => setResonanceAmount(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="sound-meta-row">
        <small>{pianoStatus}</small>
        <label className="sf-import">
          <FolderOpen size={14} aria-hidden="true" />
          {t('导入本地音色')}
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
    <Card
      asChild
      className={compact ? 'studio-mixer studio-mixer-compact grid' : 'studio-mixer grid'}
    >
      <aside>
        <div className="studio-card-head">
          <h2 className="panel-title" style={{ marginBottom: 0 }}>
            {t('声音与声场')}
          </h2>
        </div>
        <SoundFields pianoStatus={pianoStatus} compact={compact} />
        {showExport && (
          <footer>
            <h2 className="panel-title" style={{ margin: '4px 0 4px' }}>
              {t('带走这一版')}
            </h2>
            <button
              type="button"
              id="dlMidiBtn"
              className="row-link"
              disabled={!hasScore}
              onClick={downloadMidi}
            >
              <i>
                <Download />
              </i>
              <span>
                <b>{t('下载 MIDI')}</b>
                <small>{t('含踏板控制')}</small>
              </span>
              <ChevronRight />
            </button>
            <button
              type="button"
              id="exportWavBtn"
              className="row-link"
              disabled={!hasScore || exportingWav}
              onClick={() => void exportWav()}
            >
              <i>
                <AudioWaveform />
              </i>
              <span>
                <b>{exportingWav ? t('渲染中…') : t('导出 WAV')}</b>
                <small>{t('包含音色与厅堂混响')}</small>
              </span>
              <ChevronRight />
            </button>
          </footer>
        )}
      </aside>
    </Card>
  );
}
