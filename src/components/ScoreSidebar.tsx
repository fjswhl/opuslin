import { cancelStart, finishStart } from '../store/playbackMetrics';
import { trackPlaybackMilestone, type PlaybackMode } from '../lib/analytics';
import { isChunkLoadError, markReleaseStale, recoverFromStaleRelease } from '../lib/releaseRecovery';
import { scoreIdentity, rememberedShift } from '../store/scoreKeys';
import { changedKey, type KeyChoice } from '../engine/modes';
import type { Edition, Transposition } from '../engine/transpose';
import { compactScore } from '../engine/sheetLayout';
import { t, display, getLocale, showsLocalizedComposer } from '../i18n';
import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';
import { composerHref, currentPage, editorHref, isPublicScoreId } from '../navigation';
import { preparePiece } from '../engine/piece';
import { isKeyboardScore, performForListening } from '../engine/performance/listening';
import { performanceToScoreTime, scoreToPerformanceTime } from '../engine/performanceClock';
import { measureGrid, resolveMeasureStartTime } from '../engine/scoreStructure';
import { albums, clock, seconds, useRecords } from '../store/recordPlayer';
import {
  activeRecordTime,
  featuredIndexForScore,
  useUnifiedPlayback,
  type PerformanceSourceMode,
} from '../store/unifiedPlayback';
import { albumArt, scoreTitle, useScoreAlbum, useScoreArtwork } from './repertoire/albumLookup';
import { MusicDesk, PieceHeading } from './music/MusicDesk';
import { StandLink } from './music/StandLink';
import { useAlbumTracks } from './music/useAlbumTracks';
const AlbumLinks = lazy(() => import('./repertoire/AlbumLinks').then((m) => ({ default: m.AlbumLinks })));
const StudioSettingsDrawer = lazy(() => import('./music/StudioSettingsDrawer'));
const RecordSheet = lazy(() => import('./records/RecordSheet'));
const ShareRecord = lazy(() => import('./records/ShareRecord').then((m) => ({ default: m.ShareRecord })));
import type { Recording } from './ScoreNoteSeek';
import { TooltipProvider } from './ui/tooltip';
import { pianoPlayer } from '../engine/instances';
import { message, type DisplayText } from '../i18n';
import { CLEAR_START, useScoreStore } from '../store/useScoreStore';
import { useScores, label, composerName } from '../engine/presets';
import {
  FileUp,
  AlertCircle,
  SlidersHorizontal,
  ArrowUpRight,
  ArrowUpDown,
  AudioLines,
  Feather,
  ListMusic,
} from 'lucide-react';
const SaveControl = lazy(() => import('./SaveControl').then((m) => ({ default: m.SaveControl })));
import { useStudioStore } from '../store/useStudioStore';

import {
  defaultModel,
  modelDownloadMiB,
  modelNames,
  type Performance,
} from '../engine/performance/types';
import { suggestPopRubatoStyle, type RubatoStyleId } from '../engine/performance/rubatoStyles';
import { Alert, AlertActions, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { FileUploadButton } from './ui/file-upload-button';
import { LiveStatus } from './ui/live-status';
import { Progress } from './ui/progress';
import { Select, SelectOption } from './ui/select';

import { lazyWithRecovery } from '../routes';
const RubatoStylePicker = lazyWithRecovery(() =>
  import('./RubatoStylePicker').then((m) => ({ default: m.RubatoStylePicker })),
);

function CancelAutoPlayButton() {
  const autoPlay = useScoreStore((s) => s.playOnReady);
  if (!autoPlay) return null;
  return (
    <Button
      variant="outline"
      onClick={() => {
        cancelStart();
        useScoreStore.setState({ playOnReady: false, albumPlayback: undefined });
        history.back();
      }}
    >
      {t('取消加载')}
    </Button>
  );
}

export function ScoreSidebar({
  publishableKey,
  featuredRouteIndex,
}: {
  onGenerated?: () => void;
  publishableKey: string | null;
  featuredRouteIndex?: number;
}) {
  const loading = useScoreStore((s) => s.loading);
  const error = useScoreStore((s) => s.error);
  const importedScore = useScoreStore((s) => s.importedScore);
  const originalFile = useScoreStore((s) => s.originalFile);
  const selectedPresetId = useScoreStore((s) => s.selectedPresetId);
  const startAtPlaybackTime = useScoreStore((s) => s.startAtPlaybackTime);
  const activeTrack = useStudioStore((s) => s.activeTrack);
  const recordIndex = useRecords((s) => s.index);
  const studioActive = useRecords((s) => s.studio);
  const effectiveFeaturedIndex =
    featuredRouteIndex !== undefined && featuredRouteIndex >= 0
      ? featuredRouteIndex
      : featuredIndexForScore(selectedPresetId);
  const isFeatured = effectiveFeaturedIndex >= 0;
  const [sourceMode, setSourceMode] = useState<PerformanceSourceMode>(() => {
    if (effectiveFeaturedIndex >= 0) {
      const rec = useRecords.getState();
      const scoreState = useScoreStore.getState();
      const activeFeaturedRecording =
        featuredRouteIndex !== undefined ||
        (!rec.studio &&
          rec.index === effectiveFeaturedIndex &&
          rec.playing &&
          !scoreState.requestedShift &&
          !scoreState.albumPlayback &&
          scoreState.startAtScoreTime === undefined &&
          scoreState.startAtMeasure === undefined &&
          scoreState.startAtPlaybackTime === undefined &&
          !scoreState.openTranspose);
      if (activeFeaturedRecording) {
        return 'recording';
      }
    }
    return useStudioStore.getState().activeTrack === 'score' ? 'original' : 'rubato';
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [featuredBars, setFeaturedBars] = useState(0);
  const recordingRef = useRef<Recording | undefined>(undefined);
  const pendingTrackRef = useRef<'rubato' | 'original' | null>(null);
  const handoffRef = useRef<{ wasPlaying: boolean; scoreTime: number; featuredIndex: number } | null>(null);
  const listeningNoteHeadingId = useId();
  const handleFeaturedBars = useCallback((count: number) => setFeaturedBars(count), []);
  const handleRecordingLoaded = useCallback((rec: Recording | undefined) => {
    recordingRef.current = rec;
  }, []);
  const isRecordingMode = isFeatured && sourceMode === 'recording';

  useEffect(() => {
    useUnifiedPlayback.getState().setSourceMode(sourceMode);
  }, [sourceMode]);

  useEffect(() => {
    if (effectiveFeaturedIndex < 0) {
      setSourceMode((prev) => (prev === 'recording' ? (activeTrack === 'score' ? 'original' : 'rubato') : prev));
      return;
    }
    const rec = useRecords.getState();
    const scoreState = useScoreStore.getState();
    const shouldUseRecording =
      featuredRouteIndex !== undefined ||
      (!studioActive &&
        rec.index === effectiveFeaturedIndex &&
        rec.playing &&
        !scoreState.requestedShift &&
        !scoreState.albumPlayback &&
        scoreState.startAtScoreTime === undefined &&
        scoreState.startAtMeasure === undefined &&
        scoreState.startAtPlaybackTime === undefined &&
        !scoreState.openTranspose &&
        pendingTrackRef.current === null);
    if (shouldUseRecording) {
      setSourceMode('recording');
    }
  }, [effectiveFeaturedIndex, featuredRouteIndex, selectedPresetId, studioActive]);

  useEffect(() => {
    if (isRecordingMode) return;
    setSourceMode(activeTrack === 'score' ? 'original' : 'rubato');
  }, [activeTrack, isRecordingMode]);
  const presets = useScores();
  const current = useScoreStore((s) => s.selectedPreset);
  const lyCode = useScoreStore((s) => s.lyCode);
  const rubatoStyleId = useStudioStore((s) => s.rubatoStyleId);
  const setRubatoStyleId = useStudioStore((s) => s.setRubatoStyleId);
  const listeningTake = useStudioStore((s) => s.takes[0]);
  const busy = useStudioStore((s) => s.busy);
  const progressPct = useStudioStore((s) => s.progressPct);
  const errorMsg = useStudioStore((s) => s.errorMsg);
  const [genDone, setGenDone] = useState(false);
  const wasBusyRef = useRef(false);
  useEffect(() => {
    if (busy) {
      wasBusyRef.current = true;
      setGenDone(false);
    } else if (wasBusyRef.current) {
      wasBusyRef.current = false;
      setGenDone(!errorMsg);
    }
  }, [busy, errorMsg]);
  const pctBucket = Math.floor(Math.max(0, Math.min(100, Math.round(progressPct))) / 25) * 25;
  const genMilestone = busy ? `b${pctBucket}` : genDone && !errorMsg ? 'd' : 'i';
  const genAnnouncement = busy ? `${t('正在生成演奏…')} ${pctBucket}%` : genDone && !errorMsg ? t('演奏生成完成') : '';

  const selectPreset = useScoreStore((s) => s.selectPreset);
  const importFile = useScoreStore((s) => s.importFile);

  const [localUrl, setLocalUrl] = useState('');
  useEffect(() => {
    const source = originalFile ?? (lyCode ? new Blob([lyCode], { type: 'text/plain' }) : null);
    if (!source) {
      setLocalUrl('');
      return;
    }
    const url = URL.createObjectURL(source);
    setLocalUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [originalFile, lyCode]);
  const [dragging, setDragging] = useState(false);
  const [session, opened] = useState<{
    id: string;
    state: Transposition;
    apply: (current: Edition, choice: KeyChoice) => void;
    applyStyle: (next: Edition, nextStyleId: RubatoStyleId) => void;
    startOpen: boolean;
  }>();
  const [switchingStyle, setSwitchingStyle] = useState<RubatoStyleId | null>(null);
  const [switchingPct, setSwitchingPct] = useState<number | undefined>();
  const [styleError, setStyleError] = useState(false);
  const styleSwitchRef = useRef<AbortController | null>(null);
  const [keyError, setKeyError] = useState(false);
  const [failure, failed] = useState<DisplayText>('');
  const [reloadOnRetry, setReloadOnRetry] = useState(false);
  const [compileMsg, setCompileMsg] = useState<DisplayText>('');
  const [attempt, retry] = useState(0);
  const [preparing, setPreparing] = useState<{ controller: AbortController; loadingPct?: number }>();
  const [fallback, setFallback] = useState(false);
  const [streamDone, setStreamDone] = useState(false);
  const score = current?.id === selectedPresetId ? current : null;
  const cover = albums.findIndex((a) => a.score === selectedPresetId);
  const title =
    cover >= 0
      ? t(albums[cover].title)
      : score
        ? label(score, 'displayName') || score.title || label(score, 'name')
        : importedScore?.title ||
          lyCode.match(/^\s*title\s*=\s*"([^"\n]+)"/m)?.[1] ||
          originalFile?.name.replace(/\.[^.]+$/, '') ||
          t('自定义乐谱');
  const artist = score
    ? label(score, 'credit') || composerName(score.composer)
    : importedScore?.composer || lyCode.match(/^\s*composer\s*=\s*"([^"\n]+)"/m)?.[1] || t('本机乐谱');
  const active = useStudioStore((s) => s.takes[0]?.id);
  const ready = !!session && session.id === active && !loading && !error;
  // Use the same sleeve as the originating album while the score and model load.
  // The old preset's LilyPond text may still be in the store during this window.
  const playback = useScoreStore(s => s.albumPlayback);
  const album = useScoreAlbum(
    !isRecordingMode && !ready && !originalFile ? selectedPresetId : undefined,
    !isRecordingMode && !ready && !originalFile ? playback?.albumId : undefined,
  );
  const pending = loading && !score;
  const edition = pending && album?.tracks.flatMap(track => track.scores).find(s => s[0] === selectedPresetId);
  const pieceTitle = pending && cover < 0 ? (edition ? scoreTitle(edition, getLocale()) : '') : title;
  const composer = score?.composer ? <a className="composer-link" href={composerHref(score.composer)}>
    {artist}<ArrowUpRight size={14} aria-hidden/>
  </a> : pending ? album?.composer : artist;
  const byline = score?.sourceName && score.sourceUrl && score.license && score.licenseUrl ? (
    <span className="piece-credits">
      {composer}
      <span className="piece-credit-badges">
        <a href={score.sourceUrl} title={label(score, 'transcriber') || undefined} target="_blank" rel="noreferrer">{score.sourceName}</a>
        <a href={score.licenseUrl} target="_blank" rel="noreferrer"
          title={score.license.startsWith('CC BY-NC') ? t('仅限非商业用途') : undefined}>{score.license}</a>
      </span>
    </span>
  ) : composer;
  const pianoReady = useStudioStore(s => s.pianoReady);
  const pianoLoading = useStudioStore(s => s.pianoLoading);
  const pianoStatus = useStudioStore(s => s.pianoStatus);
  useEffect(() => {
    if (useScoreStore.getState().playOnReady && (failure || error || (ready && !pianoLoading && !pianoReady))) {
      finishStart('score', 'error');
    }
  }, [failure, error, ready, pianoLoading, pianoReady]);
  const tracks = useAlbumTracks(isRecordingMode ? undefined : (score?.id ?? selectedPresetId), ready, busy);
  useEffect(() => {
    if (!tracks || isRecordingMode) {
      useUnifiedPlayback.getState().setQueue(null);
      return;
    }
    useUnifiedPlayback.getState().setQueue({
      previous: tracks.playPrevious,
      next: tracks.playNext,
      hasPrevious: tracks.hasPrevious,
      hasNext: tracks.hasNext,
    });
    return () => {
      useUnifiedPlayback.getState().setQueue(null);
    };
  }, [tracks, isRecordingMode]);
  const isPlayingScore = useStudioStore((s) => s.isPlaying);
  const milestone30 = useRef<string | null>(null);
  useEffect(() => {
    milestone30.current = null;
  }, [session?.id]);
  useEffect(() => {
    if (!ready || !session || !isPlayingScore || milestone30.current === session.id) return;
    const timer = window.setInterval(() => {
      if (milestone30.current === session.id) {
        window.clearInterval(timer);
        return;
      }
      if (pianoPlayer.getCurrentTime() >= 30) {
        milestone30.current = session.id;
        window.clearInterval(timer);
        const studio = useStudioStore.getState();
        const activeModel = studio.activeTrack === 'score' ? 'original' : (studio.takes[0]?.model ?? 'rubato');
        const mode: PlaybackMode = activeModel === 'midi' ? 'original' : activeModel;
        trackPlaybackMilestone({
          milestone: '30s',
          mode,
          isPublic: isPublicScoreId(selectedPresetId),
          scoreId: isPublicScoreId(selectedPresetId) ? selectedPresetId : undefined,
        });
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [ready, session, isPlayingScore, selectedPresetId]);
  useEffect(() => {
    if (!ready || !session) return;
    pianoPlayer.onScoreEnd = () => {
      const source = useScoreStore.getState();
      const studio = useStudioStore.getState();
      if (
        source.loading ||
        studio.busy ||
        currentPage() !== 'editor' ||
        source.selectedPresetId !== selectedPresetId ||
        studio.takes[0]?.id !== session.id
      ) return;
      const activeModel = studio.activeTrack === 'score' ? 'original' : (studio.takes[0]?.model ?? 'rubato');
      const mode: PlaybackMode = activeModel === 'midi' ? 'original' : activeModel;
      trackPlaybackMilestone({
        milestone: 'completed',
        mode,
        isPublic: isPublicScoreId(selectedPresetId),
        scoreId: isPublicScoreId(selectedPresetId) ? selectedPresetId : undefined,
      });
      if (source.playbackMode === 'repeat-one') {
        studio.playFrom(0);
        return;
      }
      tracks?.advance();
    };
    return () => { pianoPlayer.onScoreEnd = undefined; };
  }, [ready, selectedPresetId, session, tracks]);
  useEffect(() => {
    const source = useScoreStore.getState();
    if (!ready || !pianoReady || !source.playOnReady || source.selectedPresetId !== selectedPresetId
      || currentPage() !== 'editor') return;
    const start =
      source.startAtScoreTime === undefined &&
      source.startAtPlaybackTime === undefined &&
      source.startAtMeasure === undefined
        ? 0
        : pianoPlayer.getCurrentTime();
    useScoreStore.setState({ playOnReady: false, ...CLEAR_START });
    useStudioStore.getState().playFrom(start);
  }, [ready, pianoReady, selectedPresetId]);
  useEffect(() => {
    if (isRecordingMode) return;
    let canceled = false;
    opened(undefined);
    setKeyError(false);
    failed('');
    setReloadOnRetry(false);
    setCompileMsg('');
    setPreparing(undefined);
    setFallback(false);
    setStreamDone(false);
    styleSwitchRef.current?.abort();
    styleSwitchRef.current = null;
    setSwitchingStyle(null);
    setSwitchingPct(undefined);
    setStyleError(false);
    const store = useStudioStore.getState;
    const preserveExistingPlayback =
      store().isPlaying && !store().busy && store().pieceId === selectedPresetId;
    const existingTime = preserveExistingPlayback ? pianoPlayer.getCurrentTime() : undefined;
    if (store().isPlaying && !store().busy && !preserveExistingPlayback) store().togglePlay();
    if (loading || error) return;
    if (!importedScore && !lyCode.trim()) {
      if (originalFile) failed(message('无法读取这份乐谱，请检查文件或更换版本。'));
      return;
    }
    const source = originalFile ?? new File([lyCode], selectedPresetId + '.ly');
    const positionKey = score ? 'pianora.position.' + score.id : null;
    const controller = new AbortController();
    const engraving = new AbortController();
    let toScore: ReturnType<typeof performanceToScoreTime> | undefined;
    let id = '',
      timer = 0;
    function savePosition() {
      if (!positionKey || store().takes[0]?.id !== id) return;
      try {
        const now = pianoPlayer.getCurrentTime();
        const position = toScore && store().activeTrack !== 'score' ? toScore(now) : now;
        localStorage.setItem(positionKey, String(position));
      } catch {}
    }
    const previous = useScoreStore.getState().transposition;
    const prepared = previous
      ? Promise.resolve(previous.original.piece)
      : preparePiece(selectedPresetId, lyCode.trim(), importedScore, score?.url, (msg) => {
          if (!canceled) setCompileMsg(msg);
        });
    void prepared
      .then(async (piece) => {
        if (canceled) return;
        let performance: Performance | undefined;
        const initialStyleId: RubatoStyleId = previous?.current.rubatoStyleId ?? store().rubatoStyleId;
        const initialCfgScale = store().rubatoCfgScale;
        const original: Edition = previous
          ? { ...previous.original, performance: undefined, rubatoStyleId: initialStyleId }
          : {
              piece, source, importedScore, lyCode: lyCode.trim(), performance: undefined, rubatoStyleId: initialStyleId,
            };
        const identity = previous?.identity ?? await scoreIdentity(source, score?.id).catch(() => '');
        const selected0 = useScoreStore.getState();
        function stale() {
          const latest = useScoreStore.getState();
          const curPage = currentPage();
          return canceled || latest.loading || latest.selectedPresetId !== selectedPresetId ||
            latest.originalFile !== originalFile || (curPage !== 'editor' && curPage !== 'listen');
        }
        if (stale()) return;
        let shift: KeyChoice = previous
          ? { semitones: previous.semitones, arrangement: previous.arrangement }
          : selected0.requestedShift ?? rememberedShift(identity);
        if (!isKeyboardScore(piece.scoreMidi)) shift = { semitones: 0 };
        function install(
          current: Edition,
          { semitones, arrangement }: KeyChoice,
          startOpen = false,
          interpretation?: import('../engine/performance/interpretation').Interpretation,
        ) {
          const { piece, performance, source, importedScore, rubatoStyleId: editionStyleId } = current;
          store().openPerformanceMidi(piece.scoreMidi, title, t('原谱演奏'), undefined, {
            autoShowSheet: true, isTranscribed: true,
            piece: {
              ...piece,
              source,
              id: score?.id,
              midiNotation: importedScore?.kind === 'midi',
              performance,
              performanceModel: defaultModel,
              rubatoStyleId: editionStyleId ?? store().rubatoStyleId,
              rubatoCfgScale: store().rubatoCfgScale,
              interpretation,
            },
          });
          const take = store().takes[0];
          id = take.id;
          toScore = performance ? performanceToScoreTime(take.restoredNotes) : undefined;
          const state = { original, current, semitones, arrangement, identity };
          useScoreStore.setState({ transposition: state, requestedShift: undefined, openTranspose: false });
          opened({ id, state, apply, applyStyle, startOpen });
          return take;
        }
        function apply(current: Edition, choice: KeyChoice) {
          const before = store();
          if (stale() || before.takes[0]?.id !== id || before.busy || before.exportingWav)
            throw Error('Score changed');
          const time = pianoPlayer.getCurrentTime();
          install(current, choice, false, before.takes[0]?.virtuoso?.style);
          setKeyError(false);
          store().selectTrack(before.activeTrack, time);
          if (before.isPlaying) store().playFrom(time);
        }
        function applyStyle(nextEdition: Edition, nextStyleId: RubatoStyleId) {
          const before = store();
          if (stale() || before.takes[0]?.id !== id || before.busy || before.exportingWav)
            return;
          const wasPlaying = before.isPlaying;
          const curTime = pianoPlayer.getCurrentTime();
          const curScoreTime = before.activeTrack === 'score'
            ? curTime
            : toScore
              ? toScore(curTime)
              : curTime;
          const latest = useScoreStore.getState().transposition;
          const choice: KeyChoice = latest
            ? { semitones: latest.semitones, arrangement: latest.arrangement }
            : { semitones: 0 };
          if (!choice.semitones && !choice.arrangement) {
            original.performance = nextEdition.performance;
            original.rubatoStyleId = nextStyleId;
          }
          const nextTake = install(nextEdition, choice, false, before.takes[0]?.virtuoso?.style);
          const nextPerfTime = nextEdition.performance
            ? scoreToPerformanceTime(nextTake.restoredNotes)(curScoreTime)
            : curScoreTime;
          const clamped = Math.max(0, Math.min(nextPerfTime, nextTake.restoredDuration));
          store().selectTrack('final_restored', clamped);
          if (wasPlaying) store().playFrom(clamped);
        }
        function openInstalled(initialEd: Edition, choice: KeyChoice) {
          const sel = useScoreStore.getState();
          const take = install(initialEd, choice, !!sel.openTranspose);
          const handoff = handoffRef.current;
          handoffRef.current = null;
          const desiredTrack = pendingTrackRef.current;
          pendingTrackRef.current = null;
          const useOriginalTrack = desiredTrack === 'original';
          if (useOriginalTrack) {
            store().selectTrack('score');
          }
          const activeDuration = initialEd.performance && !useOriginalTrack ? take.restoredDuration : store().scoreDuration;
          try {
            if (handoff) {
              const recState = useRecords.getState();
              let liveScoreTime = handoff.scoreTime;
              if (recState.playing && recState.index === handoff.featuredIndex) {
                const liveRecTime = activeRecordTime();
                const rec = recordingRef.current;
                liveScoreTime = rec?.notes?.length
                  ? performanceToScoreTime(rec.notes)(liveRecTime)
                  : liveRecTime;
              }
              const targetTime =
                useOriginalTrack || !initialEd.performance
                  ? liveScoreTime
                  : scoreToPerformanceTime(take.restoredNotes)(liveScoreTime);
              const clamped = Math.max(0, Math.min(targetTime, Math.max(0, activeDuration - 0.1)));
              store().seekTo(clamped);
              if (handoff.wasPlaying && store().pianoReady) {
                useScoreStore.setState({ playOnReady: false, ...CLEAR_START });
                store().playFrom(clamped);
              }
            } else if (existingTime !== undefined) {
              store().seekTo(existingTime);
              store().playFrom(existingTime);
            } else if (sel.startAtPlaybackTime !== undefined) {
              if (sel.startAtPlaybackTime > 0 && sel.startAtPlaybackTime < activeDuration - 0.2) {
                store().seekTo(sel.startAtPlaybackTime);
              }
            } else {
              const at =
                sel.startAtMeasure !== undefined
                  ? resolveMeasureStartTime(sel.startAtMeasure, measureGrid(initialEd.piece.scoreMidi, take.restoredNotes, activeDuration))
                  : (sel.startAtScoreTime ?? (positionKey ? Number(localStorage.getItem(positionKey)) : 0));
              if (at !== undefined && at > 0 && at < store().scoreDuration - 0.2) {
                store().seekTo(initialEd.performance && !useOriginalTrack ? scoreToPerformanceTime(take.restoredNotes)(at) : at);
              }
            }
            if (!sel.playOnReady) useScoreStore.setState(CLEAR_START);
            if (positionKey) localStorage.setItem('pianora.lastPiece', JSON.stringify({ id: score?.id, title }));
          } catch {}
          if (positionKey) {
            timer = window.setInterval(savePosition, 15000);
            window.addEventListener('pagehide', savePosition);
          }
          const sid = score?.id ?? selectedPresetId;
          useRecords.getState().showStudio(
            () => { if (store().isPlaying) store().togglePlay(); },
            () => ({ playing: store().isPlaying, title, time: pianoPlayer.getCurrentTime(), href: editorHref(sid), scoreId: sid }),
          );
        }

        let streamOpened = false;
        let installedPerf: Performance | undefined;
        let installedSafeSec = 0;
        let pendingPartial: { perf: Performance; readyNotes: number } | null = null;
        let unsubStreamClock: (() => void) | null = null;
        let streamFlushTimer = 0;
        const clearStreamWatch = () => {
          if (unsubStreamClock) {
            unsubStreamClock();
            unsubStreamClock = null;
          }
          if (streamFlushTimer) {
            clearInterval(streamFlushTimer);
            streamFlushTimer = 0;
          }
        };
        const firstChangedNoteIndex = (prev: Performance | undefined, next: Performance, fallback: number) => {
          if (!prev || prev.notes.length !== next.notes.length) return fallback;
          const a = prev.notes, b = next.notes;
          for (let i = 0; i < a.length; i++) {
            if (Math.abs(a[i].s - b[i].s) > 0.015 || Math.abs(a[i].v - b[i].v) > 2) return i;
          }
          return a.length - 1;
        };
        const flushPendingPartial = () => {
          if (!pendingPartial || stale() || store().takes[0]?.id !== id) return;
          const { perf, readyNotes } = pendingPartial;
          pendingPartial = null;
          const safeIdx = firstChangedNoteIndex(installedPerf, perf, readyNotes);
          original.performance = perf;
          installedPerf = perf;
          installedSafeSec = perf.notes[Math.min(perf.notes.length - 1, Math.max(0, readyNotes - 1))]?.s ?? installedSafeSec;
          store().patchActivePerformance(perf, safeIdx);
          toScore = performanceToScoreTime(perf.notes);
        };
        const maybeFlushForPlayhead = () => {
          if (!pendingPartial) return;
          if (pianoPlayer.getCurrentTime() >= installedSafeSec - 12) {
            flushPendingPartial();
          }
        };
        if (isKeyboardScore(piece.scoreMidi)) {
          setPreparing({ controller, loadingPct: 0 });
          // Delay eager sheet rendering slightly so first-window streaming audio
          // can start promptly without waiting behind main-thread OSMD.
          const sheetTimer = navigator.hardwareConcurrency >= 4
            ? window.setTimeout(() => {
                if (!canceled && !streamOpened) void piece.loadPages(compactScore()).catch(() => {});
              }, 120)
            : 0;
          // Give slow downloads and long pieces time as long as they advance.
          const stalled = () => controller.abort();
          let timeout = window.setTimeout(stalled, 45000);
          const canStream = !changedKey(shift);
          try {
            performance = await performForListening(
              piece.scoreMidi, importedScore ? source : lyCode.trim(), importedScore,
              (done, total, loading) => {
                clearTimeout(timeout);
                timeout = window.setTimeout(stalled, 45000);
                if (canceled) return;
                const loadingPct = loading ? Math.round(100 * done / total) : undefined;
                if (!streamOpened) setPreparing(prev => prev?.loadingPct === loadingPct ? prev : { controller, loadingPct });
              }, controller.signal, piece.performanceMarks, piece,
              {
                model: defaultModel,
                styleId: initialStyleId,
                cfgScale: initialCfgScale,
                onPartial: canStream
                  ? (partialPerf, _doneW, _totalW, readyNotes) => {
                      clearTimeout(timeout);
                      timeout = window.setTimeout(stalled, 45000);
                      if (stale()) return;
                      original.performance = partialPerf;
                      if (!streamOpened) {
                        streamOpened = true;
                        installedPerf = partialPerf;
                        installedSafeSec =
                          partialPerf.notes[Math.min(partialPerf.notes.length - 1, Math.max(0, readyNotes - 1))]?.s ?? 0;
                        clearTimeout(sheetTimer);
                        setPreparing(undefined);
                        openInstalled(original, shift);
                        unsubStreamClock = pianoPlayer.subscribeClock(maybeFlushForPlayhead);
                        streamFlushTimer = window.setInterval(maybeFlushForPlayhead, 1500);
                      } else if (store().takes[0]?.id === id) {
                        // Buffer intermediate streaming windows at 0 ms main-thread cost; only flush
                        // mid-stream if playback (or a user seek) approaches the installed frontier!
                        pendingPartial = { perf: partialPerf, readyNotes };
                        maybeFlushForPlayhead();
                      }
                    }
                  : undefined,
              },
            );
            original.performance = performance;
          } catch (err) {
            if (!canceled && controller.signal.reason !== 'original') {
              console.error('[pianora] AI performance failed, falling back to score:', err);
              if (!streamOpened) setFallback(true);
            }
          } finally {
            clearTimeout(sheetTimer);
            clearTimeout(timeout);
            clearStreamWatch();
            if (!canceled) setPreparing(undefined);
          }
        }
        if (stale()) return;
        if (streamOpened) {
          if (performance && store().takes[0]?.id === id) {
            original.performance = performance;
            const safeIdx = firstChangedNoteIndex(installedPerf, performance, Math.max(0, performance.notes.length - 1024));
            store().patchActivePerformance(performance, safeIdx);
            toScore = performanceToScoreTime(performance.notes);
          }
          if (!canceled) setStreamDone(true);
          return;
        }
        let initial = original;
        if (changedKey(shift)) {
          setCompileMsg(message('正在移调…'));
          try {
            const { transposeEdition } = await import('../engine/transpose');
            initial = await transposeEdition(original, shift, engraving.signal);
          } catch {
            if (stale()) return;
            shift = { semitones: 0 };
            setKeyError(true);
          }
        }
        if (stale()) return;
        openInstalled(initial, shift);
        if (!canceled) setStreamDone(true);
      })
      .catch((err) => {
        console.error('[pianora] failed to prepare score:', err);
        if (!canceled) {
          const text = err instanceof Error ? err.message : String(err ?? '');
          const isStaleChunk =
            isChunkLoadError(err) || /download failed:\s*404|\b404\b/i.test(text);
          if (isStaleChunk) {
            markReleaseStale();
            if (recoverFromStaleRelease()) return;
          }
          const isNetwork =
            isStaleChunk || /Failed to fetch|NetworkError|Load failed/i.test(text);
          setReloadOnRetry(isStaleChunk);
          failed(
            store().busy
              ? message('请在当前演奏生成结束后试听。')
              : isNetwork
                ? message('乐谱编译器加载失败（站点刚更新或网络波动），请刷新页面后重试。')
                : message('无法读取这份乐谱，请检查文件或更换版本。'),
          );
        }
      });
    return () => {
      canceled = true;
      controller.abort();
      engraving.abort();
      styleSwitchRef.current?.abort();
      styleSwitchRef.current = null;
      if (timer) {
        clearInterval(timer);
        window.removeEventListener('pagehide', savePosition);
        savePosition();
      }
    };
  }, [isRecordingMode, selectedPresetId, lyCode, importedScore, originalFile, loading, error, attempt]);
  useEffect(() => {
    if (ready) useStudioStore.setState({ performanceTitle: title });
  }, [title, ready]);
  useEffect(() => {
    if (!ready || startAtPlaybackTime === undefined) return;
    const st = useStudioStore.getState();
    const { duration } = st.getActiveTrackData();
    if (startAtPlaybackTime >= 0 && startAtPlaybackTime < duration - 0.2) {
      st.seekTo(startAtPlaybackTime);
    }
    useScoreStore.setState({ startAtPlaybackTime: undefined });
  }, [ready, startAtPlaybackTime]);
  const mayUseRubato =
    !isRecordingMode &&
    !error &&
    defaultModel === 'rubato' &&
    (importedScore ? isKeyboardScore(importedScore.midi) : loading || Boolean(lyCode.trim()) || Boolean(selectedPresetId));
  useEffect(() => {
    if (!mayUseRubato) return;
    void import('../engine/performance/client').then((m) => m.prewarmRubatoWorker());
  }, [mayUseRubato, selectedPresetId, importedScore, attempt]);

  const nextTrackId = tracks?.nextTrackId;
  // Once the current track has finished streaming and settled into playback,
  // gently prefetch only the next track's score & sheet layout (never AI performance).
  useEffect(() => {
    if (!ready || !streamDone || busy || switchingStyle || !nextTrackId || nextTrackId === selectedPresetId) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void import('../engine/prefetchTrack').then(m => m.prefetchNextTrack(nextTrackId, controller.signal));
    }, 1500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [ready, streamDone, busy, switchingStyle, nextTrackId, selectedPresetId]);

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && !busy) await importFile(file);
  };

  const handleListeningStyleChange = async (nextStyleId: RubatoStyleId) => {
    setRubatoStyleId(nextStyleId);
    setStyleError(false);
    if (!ready || !session) return;
    const st = useStudioStore.getState();
    if (st.busy || st.exportingWav) return;
    const activeTake = st.takes[0];
    if (!activeTake?.scoreBytes || activeTake.model !== 'rubato') return;
    if ((activeTake.rubatoStyleId ?? 0) === nextStyleId) {
      if (st.activeTrack === 'score') st.selectTrack('final_restored');
      return;
    }
    styleSwitchRef.current?.abort();
    const controller = new AbortController();
    styleSwitchRef.current = controller;
    setSwitchingStyle(nextStyleId);
    setSwitchingPct(undefined);
    try {
      const current = session.state.current;
      const perf = await performForListening(
        current.piece.scoreMidi,
        current.importedScore ? current.source : current.lyCode,
        current.importedScore,
        (done, total) => {
          if (controller.signal.aborted || !total) return;
          const pct = Math.round((100 * done) / total);
          setSwitchingPct((prev) => (prev === pct ? prev : pct));
        },
        controller.signal,
        current.piece.performanceMarks,
        current.piece,
        { model: 'rubato', styleId: nextStyleId, cfgScale: useStudioStore.getState().rubatoCfgScale },
      );
      if (controller.signal.aborted) return;
      session.applyStyle({ ...current, performance: perf, rubatoStyleId: nextStyleId }, nextStyleId);
    } catch {
      if (!controller.signal.aborted) setStyleError(true);
    } finally {
      if (styleSwitchRef.current === controller) {
        styleSwitchRef.current = null;
        setSwitchingStyle(null);
        setSwitchingPct(undefined);
      }
    }
  };

  const scoreArtwork = useScoreArtwork(isRecordingMode ? undefined : selectedPresetId);
  const canSave = !busy && !loading && !error && (Boolean(importedScore) || Boolean(lyCode.trim()));

  const switchFromRecording = (target: 'rubato' | 'original', openTranspose = false) => {
    if (!isFeatured) return;
    const featuredAlbum = albums[effectiveFeaturedIndex];
    const recState = useRecords.getState();
    const wasPlaying = recState.playing && recState.index === effectiveFeaturedIndex;
    const recTime = activeRecordTime();
    const rec = recordingRef.current;
    const scoreTime = rec?.notes?.length ? performanceToScoreTime(rec.notes)(recTime) : recTime;
    const st = useStudioStore.getState();
    if (!st.pianoReady && !st.pianoLoading) {
      void st.switchTimbre(st.activeTimbreId, false);
    }
    pendingTrackRef.current = target;
    handoffRef.current = { wasPlaying, scoreTime, featuredIndex: effectiveFeaturedIndex };
    setSourceMode(target);
    if (ready && session && selectedPresetId === featuredAlbum.score) {
      const take = st.takes[0];
      const targetTime =
        target === 'original' || !take?.restoredNotes?.length
          ? scoreTime
          : scoreToPerformanceTime(take.restoredNotes)(scoreTime);
      const maxDur = target === 'original' || !take?.restoredNotes?.length ? st.scoreDuration : take.restoredDuration;
      const clamped = Math.max(0, Math.min(targetTime, Math.max(0, maxDur - 0.1)));
      handoffRef.current = null;
      pendingTrackRef.current = null;
      useRecords.getState().showStudio(
        () => {
          if (useStudioStore.getState().isPlaying) useStudioStore.getState().togglePlay();
        },
        () => ({
          playing: useStudioStore.getState().isPlaying,
          title,
          time: pianoPlayer.getCurrentTime(),
          href: editorHref(featuredAlbum.score),
          scoreId: featuredAlbum.score,
        }),
      );
      st.selectTrack(target === 'original' ? 'score' : 'final_restored', clamped);
      if (wasPlaying) st.playFrom(clamped);
      if (openTranspose) useScoreStore.setState({ openTranspose: true });
      return;
    }
    void selectPreset(featuredAlbum.score, wasPlaying, undefined, scoreTime);
    if (openTranspose) useScoreStore.setState({ openTranspose: true });
  };

  const switchToRecording = () => {
    if (!isFeatured) return;
    const st = useStudioStore.getState();
    const wasPlaying = st.isPlaying;
    const curTime = pianoPlayer.getCurrentTime();
    const take = st.takes[0];
    const scoreTime =
      st.activeTrack === 'score' || !take?.restoredNotes?.length
        ? curTime
        : performanceToScoreTime(take.restoredNotes)(curTime);
    const rec = recordingRef.current;
    const recTime = rec?.notes?.length ? scoreToPerformanceTime(rec.notes)(scoreTime) : scoreTime;
    if (wasPlaying) st.togglePlay();
    useRecords.getState().leaveStudio();
    useRecords.setState({ index: effectiveFeaturedIndex });
    useRecords.getState().seek(recTime);
    if (wasPlaying) useRecords.getState().play(effectiveFeaturedIndex);
    setSourceMode('recording');
  };

  const handleSelectModel = (model: 'rubato' | 'original') => {
    if (sourceMode === 'recording') {
      switchFromRecording(model);
      return;
    }
    setSourceMode(model);
    useStudioStore.getState().selectTrack(model === 'original' ? 'score' : 'final_restored');
  };

  const sourceSelector = (
    <div
      role="group"
      aria-label={t('演奏来源')}
      className="performance-source-switch"
      data-count={isFeatured ? 3 : 2}
    >
      {isFeatured && (
        <button
          type="button"
          aria-pressed={sourceMode === 'recording'}
          disabled={busy}
          onClick={switchToRecording}
        >
          {t('精选录音')}
        </button>
      )}
      <button
        type="button"
        aria-pressed={sourceMode === 'rubato'}
        disabled={busy}
        onClick={() => handleSelectModel('rubato')}
      >
        Rubato
      </button>
      <button
        type="button"
        aria-pressed={sourceMode === 'original'}
        disabled={busy}
        onClick={() => handleSelectModel('original')}
      >
        {t('原谱演奏')}
      </button>
    </div>
  );

  const drawerNode = drawerOpen ? (
    <Suspense fallback={null}>
      <StudioSettingsDrawer
        onClose={() => setDrawerOpen(false)}
        sourceMode={sourceMode}
        onSelectModel={handleSelectModel}
        canExport={!isRecordingMode}
      />
    </Suspense>
  ) : undefined;

  const audioError = !pianoReady && !pianoLoading;
  const audioLoading = !pianoReady && pianoLoading;
  const editorNotices: string[] = [];
  if (audioError) editorNotices.push(display(pianoStatus));
  if (keyError) editorNotices.push(t('无法应用这次移调，已打开原谱。'));
  if (fallback) editorNotices.push(t('{0} 暂不可用，已切换到原谱。', modelNames[defaultModel]));
  if (audioLoading) editorNotices.push(display(pianoStatus));
  const hasBlockingNotice = audioError || keyError;
  const noticeVariant = hasBlockingNotice ? 'destructive' : fallback ? 'warning' : 'info';

  return (
    <div
      className={dragging ? 'piece-page dragging' : 'piece-page'}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      {isRecordingMode ? (
        (() => {
          const featuredAlbum = albums[effectiveFeaturedIndex];
          const activeRecId = featuredRouteIndex !== undefined ? recordIndex : effectiveFeaturedIndex;
          const displayAlbum = albums[activeRecId] ?? featuredAlbum;
          const artistName = showsLocalizedComposer(getLocale()) ? t(displayAlbum.composer) : displayAlbum.artist;
          const composerLink = displayAlbum.composerSlug ? (
            <a className="composer-link" href={composerHref(displayAlbum.composerSlug)}>
              {artistName}
              <ArrowUpRight size={14} aria-hidden />
            </a>
          ) : (
            artistName
          );
          const license = 'shareAlike' in displayAlbum ? `CC BY-SA ${displayAlbum.shareAlike}` : '';
          const licenseUrl =
            'shareAlike' in displayAlbum
              ? `https://creativecommons.org/licenses/by-sa/${displayAlbum.shareAlike}/`
              : '';
          const sourceUrl = 'source' in displayAlbum ? displayAlbum.source : 'https://www.mutopiaproject.org/';
          const featuredByline = (
            <span className="piece-credits">
              {composerLink}
              <span className="piece-credit-badges">
                <a href={sourceUrl} target="_blank" rel="noreferrer">{displayAlbum.credit}</a>
                {license && (
                  <a href={licenseUrl} target="_blank" rel="noreferrer">{license}</a>
                )}
              </span>
            </span>
          );
          const pad = (n: number) => String(n).padStart(2, '0');
          const fullTitle = `${t(displayAlbum.title)} · ${displayAlbum.opus}`;
          return (
            <section className="music-desk listening-desk-view">
              <div className="piece-identity">
                <PieceHeading cover={activeRecId} priority artist={featuredByline} title={fullTitle}>
                  <div className="piece-meta">
                    <span>
                      {clock(seconds(activeRecId))}
                      {featuredBars > 0 ? ` · ${t('{0} 小节', featuredBars)}` : ''}
                    </span>
                  </div>
                </PieceHeading>
                {sourceSelector}
                <div className="piece-album">
                  <Button asChild variant="ghost" className="album-link">
                    <a href="/picks">
                      <ListMusic aria-hidden />
                      <span>{t('精选演奏')}</span>
                      <ArrowUpRight aria-hidden />
                    </a>
                  </Button>
                  <Select
                    id="albumTrack"
                    aria-label={t('切换播放列表曲目')}
                    title={t('切换播放列表曲目')}
                    value={String(activeRecId)}
                    wrapperClassName="album-picker"
                    onValueChange={(value) => useRecords.getState().play(Number(value))}
                    valueLabel={`${pad(activeRecId + 1)} / ${pad(albums.length)}`}
                  >
                    {albums.map((item, idx) => (
                      <SelectOption value={String(idx)} key={item.score}>
                        {pad(idx + 1)}　{t(item.title)} · {item.opus}
                      </SelectOption>
                    ))}
                  </Select>
                </div>
                <div className="piece-options" role="group" aria-label={t('演奏工具')}>
                  <StandLink mode="record" id={displayAlbum.score} />
                  <Button
                    variant="ghost"
                    className="sound-trigger"
                    aria-label={t('声音设置')}
                    onClick={() => setDrawerOpen((v) => !v)}
                  >
                    <AudioLines aria-hidden />
                    <span>{t('声音')}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    className="key-trigger"
                    onClick={() => switchFromRecording('rubato', true)}
                  >
                    <ArrowUpDown aria-hidden />
                    <span>{t('移调')}</span>
                  </Button>
                  <Suspense fallback={null}>
                    <ShareRecord key={activeRecId} index={activeRecId} />
                  </Suspense>
                  <Button
                    variant="ghost"
                    className="studio-settings-trigger"
                    aria-pressed={drawerOpen}
                    onClick={() => setDrawerOpen((v) => !v)}
                  >
                    <SlidersHorizontal aria-hidden />
                    <span>{t('演奏室设置')}</span>
                  </Button>
                </div>
                {displayAlbum.note && (
                  <section className="piece-below piece-listening-note" aria-labelledby={listeningNoteHeadingId}>
                    <h2 id={listeningNoteHeadingId} className="piece-listening-note-title">
                      <Feather size={14} aria-hidden="true" />
                      <span>{t('聆听导赏')}</span>
                    </h2>
                    <p>{t(displayAlbum.note)}</p>
                  </section>
                )}
              </div>
              <Suspense
                fallback={
                  <div className="desk-reader" data-expanded="false" aria-hidden="true">
                    <div className="score-book">
                      <div className="score-binding" />
                      <div className="score-ribbon" />
                      <div className="score-book-heading">
                        <span className="score-book-title">{t(displayAlbum.title)}</span>
                      </div>
                      <div className="preparing-score" />
                    </div>
                  </div>
                }
              >
                <RecordSheet
                  key={activeRecId}
                  id={activeRecId}
                  onBars={handleFeaturedBars}
                  onRecording={handleRecordingLoaded}
                  headerLeading={<h2>{t('跟着谱子听')}</h2>}
                  overlay={drawerNode}
                />
              </Suspense>
            </section>
          );
        })()
      ) : ready ? (
        <TooltipProvider>
          {editorNotices.length > 0 && (
            <Alert
              variant={noticeVariant}
              role={hasBlockingNotice ? 'alert' : 'status'}
              className="editor-notice-strip"
            >
              <AlertCircle aria-hidden />
              <AlertDescription>
                <div className="editor-notice-copy">
                  <span className={editorNotices.length > 1 ? 'font-medium' : undefined}>{editorNotices[0]}</span>
                  {editorNotices.slice(1).map((msg, i) => (
                    <span key={i} className="editor-notice-secondary">{msg}</span>
                  ))}
                </div>
                {(audioError || fallback) && (
                  <AlertActions>
                    {audioError && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void useStudioStore.getState().retryTimbre();
                        }}
                      >
                        {t('重试音色')}
                      </Button>
                    )}
                    {fallback && (
                      <Button
                        size="sm"
                        variant={audioError ? 'ghost' : 'outline'}
                        onClick={() => {
                          useScoreStore.setState({
                            transposition: undefined,
                            requestedShift: { semitones: session.state.semitones, arrangement: session.state.arrangement },
                          });
                          retry((n) => n + 1);
                        }}
                      >
                        {t('重试 Rubato')}
                      </Button>
                    )}
                  </AlertActions>
                )}
              </AlertDescription>
            </Alert>
          )}
          <MusicDesk
            key={selectedPresetId}
            transpose={isKeyboardScore(session.state.original.piece.scoreMidi) ? { ...session, score, publishableKey } : undefined}
            title={title}
            scoreTitle={score?.title}
            artist={byline}
            tracks={tracks}
            album={score && <Suspense fallback={null}><AlbumLinks scores={[score.id]} albumId={playback?.albumId}/></Suspense>}
            cover={cover >= 0 ? cover : 4}
            share={score && isPublicScoreId(score.id) ? { id: score.id, subtitle: artist } : undefined}
            sourceSelector={sourceSelector}
            drawer={drawerNode}
            drawerOpen={drawerOpen}
            onToggleDrawer={() => setDrawerOpen((v) => !v)}
            below={
              listeningTake?.scoreBytes && listeningTake.model === 'rubato' ? (
                <Suspense fallback={null}>
                  <RubatoStylePicker
                    idPrefix="listening-rubato"
                    variant="sidebar"
                    value={listeningTake.rubatoStyleId ?? rubatoStyleId}
                    onChange={(styleId) => void handleListeningStyleChange(styleId)}
                    disabled={busy}
                    switchingStyleId={switchingStyle}
                    switchingPct={switchingPct}
                    error={styleError}
                    onRetry={() => void handleListeningStyleChange(rubatoStyleId)}
                    suggestPop={suggestPopRubatoStyle(title, typeof artist === 'string' ? artist : '')}
                  />
                </Suspense>
              ) : undefined
            }
          />
          {!pianoReady && <CancelAutoPlayButton />}
        </TooltipProvider>
      ) : failure || error ? (
        <Alert role="alert" variant="destructive">
          <AlertDescription>
            {display(error || failure)}
            <Button
              variant="outline"
              onClick={() => {
                if (reloadOnRetry) {
                  window.location.reload();
                  return;
                }
                if (error) {
                  void selectPreset(
                    selectedPresetId === 'custom' || selectedPresetId === 'imported' ? 'short_etude' : selectedPresetId,
                    useScoreStore.getState().playOnReady,
                    playback,
                  );
                } else {
                  retry((n) => n + 1);
                }
              }}
            >
              {reloadOnRetry ? t('刷新重试') : t('重试')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="music-desk piece-pending" data-album={!!album}>
          <div className="piece-identity">
            <PieceHeading artwork={scoreArtwork ?? (album && albumArt(album, selectedPresetId))} cover={cover >= 0 ? cover : 4}
              artist={byline} title={pieceTitle}>
              <span role="status">
                {!preparing
                  ? compileMsg
                    ? display(compileMsg)
                    : t('正在准备乐谱…')
                  : preparing.loadingPct === undefined
                    ? t('{0} 正在准备演奏…', modelNames[defaultModel])
                    : t('正在加载 {0} · {1}%', modelNames[defaultModel], preparing.loadingPct)}
              </span>
            </PieceHeading>
            {album && <div className="piece-album"><Suspense fallback={null}><AlbumLinks scores={[selectedPresetId]} albumId={playback?.albumId}/></Suspense></div>}
            <div className="preparing-actions">
              <CancelAutoPlayButton />
              {preparing && <>
                <Button variant="outline" onClick={() => preparing.controller.abort('original')}>{t('先听原谱')}</Button>
                {preparing.loadingPct !== undefined && preparing.loadingPct < 100 && <small>{t('首次下载约 {0} MiB', modelDownloadMiB[defaultModel])}</small>}
              </>}
            </div>
          </div>
          <div className="desk-reader" data-expanded="false" aria-hidden="true">
            <div className="score-book">
              <div className="score-binding" />
              <div className="score-ribbon" />
              <div className="score-book-heading">
                <span className="score-book-title">{score?.title || pieceTitle}</span>
              </div>
              <div className="preparing-score" />
            </div>
          </div>
        </div>
      )}
      <LiveStatus srOnly milestone={genMilestone}>
        {genAnnouncement}
      </LiveStatus>
      {busy && (
        <div className="generate-status">
          <div id="progressMsg">
            {t('正在生成演奏…')} {Math.round(progressPct)}%
          </div>
          <Progress
            value={Math.max(0, Math.min(100, progressPct))}
            aria-labelledby="progressMsg"
          />
          <Button variant="outline" onClick={() => useStudioStore.getState().cancelGeneration()}>
            {t('取消生成')}
          </Button>
        </div>
      )}
      {errorMsg && (
        <Alert variant="destructive" id="errBox">
          <AlertCircle />
          <AlertDescription>{display(errorMsg)}</AlertDescription>
        </Alert>
      )}
      {!isRecordingMode && (
      <div className="piece-details">
        <details className="disclosure edition" open={error || failure ? true : undefined}>
          <summary>{t('乐谱与来源')}</summary>
          <div className="source-head">
            <Select
              aria-label={t('选择曲谱')}
              id="presetSelect"
              wrapperClassName="min-w-[220px] flex-1"
              value={selectedPresetId}
              disabled={busy}
              onValueChange={(value) => selectPreset(value)}
            >
              <SelectOption value="custom" hidden>
                {originalFile?.name || t('自定义乐谱')}
              </SelectOption>
              <SelectOption value="imported" hidden>
                {importedScore
                  ? t('已导入：{0} ({1})', importedScore.title, importedScore.kind.toUpperCase())
                  : t('已导入本地乐谱')}
              </SelectOption>
              {current?.id === selectedPresetId && !presets.items.some((p) => p.id === selectedPresetId) && (
                <SelectOption value={current.id}>{label(current, 'name')}</SelectOption>
              )}
              {presets.items.map((p) => (
                <SelectOption key={p.id} value={p.id}>
                  {label(p, 'name')} — {label(p, 'subtitle')}
                </SelectOption>
              ))}
            </Select>
            {(presets.next !== null || presets.error) && (
              <Button size="sm" variant="secondary" disabled={presets.loading} onClick={presets.more}>
                {presets.error ? t('重试') : t('更多曲谱')}
              </Button>
            )}
            <FileUploadButton
              variant="outline"
              disabled={busy}
              id="fileInput"
              accept=".ly,.txt,.mid,.midi,.musicxml,.xml,.mxl"
              onFileSelect={(files) => void importFile(files[0])}
            >
              <FileUp />
              {t('导入乐谱')}
            </FileUploadButton>
          </div>
          {!loading &&
            current?.id === selectedPresetId &&
            (current.sourceUrl || /\.(ly|mxl|musicxml|xml)$/i.test(current.file)) && (
              <p className="source-meta">
                {current.sourceUrl && (
                  <>
                    {current.collection} ·{' '}
                    <a href={current.sourceUrl} target="_blank" rel="noreferrer">
                      {t('版本来源')}
                    </a>
                    {current.transcriber && ' · ' + label(current, 'transcriber')}
                    {current.uploader && <> · {t('发布者：{0}', current.uploader)}</>}
                    {current.license && (
                      <>
                        {' '}
                        ·{' '}
                        {current.licenseUrl ? (
                          <a href={current.licenseUrl} target="_blank" rel="noreferrer">
                            {current.license}
                          </a>
                        ) : (
                          current.license
                        )}
                        {current.license.startsWith('CC BY-NC') && ' · ' + t('仅限非商业用途')}
                      </>
                    )}
                  </>
                )}
                {/\.(ly|mxl|musicxml|xml)$/i.test(current.file) && (
                  <>
                    {current.sourceUrl && ' · '}
                    <a
                      id="sourceDownload"
                      href={localUrl || current.url}
                      download={current.file.split('/').pop()}
                    >
                      {t('下载原谱')}
                    </a>
                  </>
                )}
              </p>
            )}

          {!score && originalFile && (
            <p className="source-meta">
              {originalFile.name} ·{' '}
              <a id="sourceDownload" href={localUrl} download={originalFile.name}>
                {t('下载原谱')}
              </a>
            </p>
          )}
          {publishableKey && (
            <Suspense fallback={null}>
              <SaveControl
                publishableKey={publishableKey}
                intent="editor"
                source={originalFile ?? lyCode}
                disabled={!canSave}
              />
            </Suspense>
          )}
        </details>
      </div>
      )}
    </div>
  );
}
