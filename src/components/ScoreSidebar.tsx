import { cancelStart, finishStart } from '../store/playbackMetrics';
import { isChunkLoadError, markReleaseStale, recoverFromStaleRelease } from '../lib/releaseRecovery';
import { scoreIdentity, rememberedShift } from '../store/scoreKeys';
import { changedKey, type KeyChoice } from '../engine/modes';
import type { Edition, Transposition } from '../engine/transpose';
import { compactScore, watchScoreWidth } from '../engine/sheetLayout';
import type { FollowScore } from '../engine/followScore';
import { t, display, useLocale, showsLocalizedComposer, type MessageKey } from '../i18n';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { composerHref, currentPage, editorHref, isPublicScoreId, navigate } from '../navigation';
import { preparePiece } from '../engine/piece';
import { isKeyboardScore, performForListening } from '../engine/performance/listening';
import { performanceToScoreTime, scoreToPerformanceTime } from '../engine/performanceClock';
import { measureGrid, resolveMeasureStartTime } from '../engine/scoreStructure';
import { hasAudioCache, isCacheEligible, isCacheEligibleWithStoredPrefs } from '../engine/audioCache';
import { loadCachedPerformanceMidi, loadCachedSyncData, type CachedSyncData } from '../engine/audioCacheSync';
import { ensureLivePlaybackBridge, hasActiveLiveSessionFor } from '../engine/livePlaybackBridge';
import { unlockPlayback } from '../engine/playbackContext';
import {
  buildPieceMeta,
  getPlaybackOriginMs,
  getPlaybackRate,
  getPlaybackTime,
  queueFromAlbumPlayback,
  registerQueueNavigationHandler,
  registerScoreTimeResolver,
  subscribePlaybackClock,
  usePlaybackStore,
} from '../store/playbackStore';
import { albums } from '../store/recordPlayer';
import { albumArt, albumTitle, scoreTitle, useScoreAlbum, useScoreArtwork } from './repertoire/albumLookup';
import { MusicDesk, PieceHeading } from './music/MusicDesk';
import { InstantSheetPreview } from './music/InstantSheetPreview';
import {
  extractCatalogFile,
  fetchEarlySheet,
  hasBundledSheet,
  parseValidFollowScore,
  peekEarlySheet,
  wrapWithResolvedPages,
} from './music/earlySheet';
import { keyLabel } from './music/keyLabels';
import { useAlbumTracks } from './music/useAlbumTracks';
import type { Recording } from './ScoreNoteSeek';
const AlbumLinks = lazy(() => import('./repertoire/AlbumLinks').then((m) => ({ default: m.AlbumLinks })));
import { TooltipProvider } from './ui/tooltip';
import { pianoPlayer } from '../engine/instances';
import { message, type DisplayText } from '../i18n';
import { CLEAR_START, loadPresetSource, useScoreStore, type AlbumPlayback } from '../store/useScoreStore';
import { useScores, label, composerName } from '../engine/presets';
import { FileUp, AlertCircle, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
const SaveControl = lazy(() => import('./SaveControl').then((m) => ({ default: m.SaveControl })));
import { useStudioStore, type TrackKey } from '../store/useStudioStore';

import {
  defaultModel,
  modelDownloadMiB,
  type Performance,
} from '../engine/performance/types';
import { formatTakeModelLabel, getRubatoStyle, suggestPopRubatoStyle, type RubatoStyleId } from '../engine/performance/rubatoStyles';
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

let nextLocalFileKey = 1;
const localFileKeys = new WeakMap<File, number>();
function getLocalFileKey(file: File): number {
  let key = localFileKeys.get(file);
  if (!key) localFileKeys.set(file, (key = nextLocalFileKey++));
  return key;
}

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
}: {
  onGenerated?: () => void;
  publishableKey: string | null;
}) {
  const locale = useLocale();
  const loading = useScoreStore((s) => s.loading);
  const error = useScoreStore((s) => s.error);
  const importedScore = useScoreStore((s) => s.importedScore);
  const originalFile = useScoreStore((s) => s.originalFile);
  const selectedPresetId = useScoreStore((s) => s.selectedPresetId);
  const requestedShift = useScoreStore((s) => s.requestedShift);
  const storedTransposition = useScoreStore((s) => s.transposition);
  const startAtPlaybackTime = useScoreStore((s) => s.startAtPlaybackTime);
  const presets = useScores();
  const current = useScoreStore((s) => s.selectedPreset);
  const lyCode = useScoreStore((s) => s.lyCode);
  const rubatoStyleId = useStudioStore((s) => s.rubatoStyleId);
  const setRubatoStyleId = useStudioStore((s) => s.setRubatoStyleId);
  const listeningTake = useStudioStore((s) => s.takes[0]);
  const activeTrack = useStudioStore((s) => s.activeTrack);
  const busy = useStudioStore((s) => s.busy);
  const progressPct = useStudioStore((s) => s.progressPct);
  const errorMsg = useStudioStore((s) => s.errorMsg);
  const pbBackend = usePlaybackStore((s) => s.backend);
  const pbScoreId = usePlaybackStore((s) => s.activePiece?.scoreId);
  const [cachedSync, setCachedSync] = useState<CachedSyncData | null>(null);
  const isCachedView = pbBackend === 'cache' && pbScoreId === selectedPresetId && cachedSync?.scoreId === selectedPresetId;

  useEffect(() => {
    ensureLivePlaybackBridge();
  }, []);

  useEffect(() => {
    if (pbBackend !== 'cache' && cachedSync) {
      setCachedSync(null);
    }
  }, [pbBackend, cachedSync]);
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
    applyStyle: (
      next: Edition,
      nextStyleId: RubatoStyleId,
      handoff?: { wasPlaying: boolean; scoreTime: number } | null,
    ) => void;
    applyScoreTrack: (
      hydrated: Edition,
      handoff?: { wasPlaying: boolean; scoreTime: number } | null,
    ) => void;
    ensureHydrated: (signal?: AbortSignal) => Promise<Edition>;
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
  const narrow = useSyncExternalStore(watchScoreWidth, compactScore);
  const score = current?.id === selectedPresetId ? current : null;
  const catalogFile = extractCatalogFile(score?.url);
  const isLocalImport = Boolean(originalFile && !score && !isPublicScoreId(selectedPresetId));
  const earlyKey = catalogFile
    ? `catalog:${selectedPresetId}:${catalogFile.hash}`
    : !isLocalImport && hasBundledSheet(selectedPresetId)
      ? `bundled:${selectedPresetId}`
      : isLocalImport && originalFile
        ? `local:${selectedPresetId}:${getLocalFileKey(originalFile)}`
        : `score:${selectedPresetId}`;
  const hasPendingShift = Boolean(
    (storedTransposition && changedKey(storedTransposition)) ||
    (requestedShift && changedKey(requestedShift)) ||
    (!isLocalImport &&
      selectedPresetId &&
      isPublicScoreId(selectedPresetId) &&
      changedKey(rememberedShift('catalog:' + selectedPresetId))),
  );
  const [earlySheet, setEarlySheet] = useState<{
    key: string;
    compact: boolean;
    pages: string[];
    score: FollowScore;
  } | null>(null);
  const earlyResolvedRef = useRef<{
    key: string;
    byCompact: Map<boolean, { sources: string[]; score: FollowScore; previewed: boolean }>;
  }>({ key: '', byCompact: new Map() });
  const recordEarlySheet = useCallback(
    (key: string, compact: boolean, pages: string[]) => {
      const parsed = parseValidFollowScore(pages);
      if (!parsed) return false;
      if (earlyResolvedRef.current.key !== key) {
        earlyResolvedRef.current = { key, byCompact: new Map() };
      }
      earlyResolvedRef.current.byCompact.set(compact, {
        sources: pages,
        score: parsed,
        previewed: true,
      });
      setEarlySheet((prev) =>
        prev && prev.key === key && prev.compact === compact && prev.pages === pages
          ? prev
          : { key, compact, pages, score: parsed },
      );
      return true;
    },
    [],
  );
  const handleEarlySheetError = useCallback(() => {
    setEarlySheet((prev) => {
      if (!prev) return null;
      if (earlyResolvedRef.current.key === prev.key) {
        earlyResolvedRef.current.byCompact.delete(prev.compact);
      }
      return null;
    });
  }, []);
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
  const artist =
    cover >= 0
      ? showsLocalizedComposer(locale)
        ? t(albums[cover].composer as MessageKey)
        : albums[cover].artist
      : score
        ? label(score, 'credit') || composerName(score.composer)
        : importedScore?.composer || lyCode.match(/^\s*composer\s*=\s*"([^"\n]+)"/m)?.[1] || t('本机乐谱');
  const active = useStudioStore((s) => s.takes[0]?.id);
  const ready = !!session && session.id === active && (!loading || isCachedView) && !error;

  // Fetch precompiled catalog sheets or bundled listening sheets immediately — even while
  // raw source download/parsing or OpuslinRubato inference is still in progress.
  const scoreUrl = score?.url;
  useEffect(() => {
    if (ready || error || failure || hasPendingShift || isLocalImport) return;
    if (!catalogFile && !hasBundledSheet(selectedPresetId)) return;
    const syncPages = peekEarlySheet(selectedPresetId, scoreUrl, narrow);
    if (syncPages && recordEarlySheet(earlyKey, narrow, syncPages)) return;
    const controller = new AbortController();
    void fetchEarlySheet(selectedPresetId, scoreUrl, narrow, controller.signal)
      .then((pages) => {
        if (!controller.signal.aborted && pages) {
          recordEarlySheet(earlyKey, narrow, pages);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [
    ready,
    error,
    failure,
    hasPendingShift,
    isLocalImport,
    catalogFile?.hash,
    selectedPresetId,
    scoreUrl,
    narrow,
    earlyKey,
    recordEarlySheet,
  ]);
  // Use the same sleeve as the originating album while the score and model load.
  // The old preset's LilyPond text may still be in the store during this window.
  const playback = useScoreStore((s) => s.albumPlayback);
  const album = useScoreAlbum(
    !originalFile ? selectedPresetId : undefined,
    !originalFile ? playback?.albumId : undefined,
  );
  const pending = loading && !score;
  const edition = pending && album?.tracks.flatMap((track) => track.scores).find((s) => s[0] === selectedPresetId);
  const pieceTitle = pending && cover < 0 ? (edition ? scoreTitle(edition, locale) : '') : title;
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
    if (
      useScoreStore.getState().playOnReady &&
      (failure || error || (ready && !isCachedView && !pianoLoading && !pianoReady))
    ) {
      finishStart('score', 'error');
    }
  }, [failure, error, ready, isCachedView, pianoLoading, pianoReady]);
  const tracks = useAlbumTracks(score?.id ?? selectedPresetId, ready, busy);
  const resolvedAlbumTitle = tracks?.albumName || playback?.playlistTitle || (album ? albumTitle(album, locale) : undefined);

  // Register active queue navigation handler so OS Next/Prev & PlayerBar skip navigate the editor cleanly.
  useEffect(() => {
    registerQueueNavigationHandler((nextId, nextQueue) => {
      unlockPlayback();
      const nextAlbumPlayback: AlbumPlayback = {
        albumId: nextQueue.albumId,
        playlistTitle: nextQueue.playlistTitle,
        playlistHref: nextQueue.playlistHref,
        tracks: nextQueue.tracks,
        ids: nextQueue.ids,
        continuous: nextQueue.continuous,
        shuffleOrder: nextQueue.shuffleOrder,
        daCapo: nextQueue.daCapo,
      };
      const shift = rememberedShift('catalog:' + nextId);
      const canStartCacheNow = isCacheEligibleWithStoredPrefs(nextId, {
        semitones: shift.semitones,
        hasArrangement: Boolean(shift.arrangement),
      });
      if (canStartCacheNow) {
        usePlaybackStore.getState().playPiece(nextId, { queue: nextQueue });
      }
      if (currentPage() === 'listen') {
        navigate(editorHref(nextId));
      }
      void useScoreStore.getState().selectPreset(nextId, !canStartCacheNow, nextAlbumPlayback);
    });
    return () => registerQueueNavigationHandler(null);
  }, []);

  // Keep unified playbackStore & OS MediaSession synced with localized piece metadata and album/playlist queue.
  useEffect(() => {
    if (!ready || !session) return;
    const pb = usePlaybackStore.getState();
    const sid = score?.id ?? selectedPresetId;
    if (pb.activePiece?.scoreId !== sid) return;
    const keyBadge =
      session.state.semitones || session.state.arrangement ? keyLabel(session.state) : undefined;
    const trackLabel =
      activeTrack === 'score'
        ? t('原谱演奏')
        : listeningTake?.model === 'rubato'
          ? t(getRubatoStyle(listeningTake.rubatoStyleId).shortKey)
          : listeningTake
            ? formatTakeModelLabel(listeningTake.model, listeningTake.rubatoStyleId, t)
            : undefined;
    const metaPatch = {
      title,
      titleEn: cover >= 0 ? albums[cover].titleEn : (score?.displayNameEn || score?.nameEn),
      artist,
      artistEn: cover >= 0 ? albums[cover].artist : (score?.creditEn || score?.composer),
      albumTitle: resolvedAlbumTitle,
      albumId: playback?.albumId ?? album?.id,
      keyBadge,
      trackLabel,
    };
    const cur = pb.activePiece;
    if (
      cur.title !== metaPatch.title ||
      cur.titleEn !== metaPatch.titleEn ||
      cur.artist !== metaPatch.artist ||
      cur.artistEn !== metaPatch.artistEn ||
      cur.albumTitle !== metaPatch.albumTitle ||
      cur.albumId !== metaPatch.albumId ||
      cur.keyBadge !== metaPatch.keyBadge ||
      cur.trackLabel !== metaPatch.trackLabel
    ) {
      pb.updateActivePieceMeta(metaPatch);
    }
    const nextQueue = tracks?.queue ?? queueFromAlbumPlayback(playback);
    if (nextQueue) {
      pb.setQueue(nextQueue);
    } else if (pb.queue && !pb.queue.ids.includes(sid)) {
      pb.setQueue(null);
    }
  }, [
    ready,
    session,
    locale,
    score,
    selectedPresetId,
    title,
    artist,
    cover,
    resolvedAlbumTitle,
    playback,
    album?.id,
    tracks?.queue,
    activeTrack,
    listeningTake,
  ]);

  useEffect(() => {
    const source = useScoreStore.getState();
    const pg = currentPage();
    if (!ready || !source.playOnReady || source.selectedPresetId !== selectedPresetId || (pg !== 'editor' && pg !== 'listen')) {
      return;
    }
    if (isCachedView) {
      const start =
        source.startAtScoreTime === undefined &&
        source.startAtPlaybackTime === undefined &&
        source.startAtMeasure === undefined
          ? undefined
          : getPlaybackTime();
      useScoreStore.setState({ playOnReady: false, ...CLEAR_START });
      usePlaybackStore.getState().playPiece(selectedPresetId, {
        queue: tracks?.queue ?? queueFromAlbumPlayback(source.albumPlayback),
        startAtPlaybackTime: start,
      });
      return;
    }
    if (!pianoReady) return;
    const start =
      source.startAtScoreTime === undefined &&
      source.startAtPlaybackTime === undefined &&
      source.startAtMeasure === undefined
        ? 0
        : pianoPlayer.getCurrentTime();
    useScoreStore.setState({ playOnReady: false, ...CLEAR_START });
    useStudioStore.getState().playFrom(start);
  }, [ready, pianoReady, isCachedView, selectedPresetId, tracks?.queue]);
  const shortCircuitRef = useRef<{ key: string; eligible: boolean }>({ key: '', eligible: false });
  const hasRequestedShift = Boolean(requestedShift && changedKey(requestedShift));
  const cacheLoadKey = `${selectedPresetId}|${attempt}|${originalFile ? 'f' : ''}|${importedScore ? 'i' : ''}|${error ? 'e' : ''}|${hasRequestedShift ? 's' : ''}`;
  if (shortCircuitRef.current.key !== cacheLoadKey) {
    const st = useStudioStore.getState();
    const sc = useScoreStore.getState();
    const identity = isPublicScoreId(selectedPresetId) ? 'catalog:' + selectedPresetId : '';
    const prev = sc.transposition;
    const shift: KeyChoice = prev
      ? { semitones: prev.semitones, arrangement: prev.arrangement }
      : sc.requestedShift ?? (identity ? rememberedShift(identity) : { semitones: 0 });
    const eligible = Boolean(
      !error &&
      !originalFile &&
      !importedScore &&
      !prev &&
      isPublicScoreId(selectedPresetId) &&
      !changedKey(shift) &&
      isCacheEligible({
        scoreId: selectedPresetId,
        isCustomOrImported: false,
        isMultiInstrument: false,
        isStudioCustomTake: false,
        activeTrack: 'final_restored',
        semitones: shift.semitones,
        hasArrangement: Boolean(shift.arrangement),
        rubatoStyleId: st.rubatoStyleId,
        rubatoCfgScale: st.rubatoCfgScale,
        activeTimbreId: st.activeTimbreId,
        activeHallId: st.activeHallId,
        reverbWet: st.reverbWet,
        resonanceAmount: st.resonanceAmount,
      }),
    );
    shortCircuitRef.current = { key: cacheLoadKey, eligible };
  }
  const canShortCircuitCache = shortCircuitRef.current.eligible;
  const effectiveLoading = canShortCircuitCache ? false : loading;
  const effectiveLyCode = canShortCircuitCache ? '' : lyCode;

  useEffect(() => {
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
    const initialPb = usePlaybackStore.getState();
    const adoptingLiveAtStart =
      initialPb.backend === 'live' &&
      initialPb.activePiece?.scoreId === selectedPresetId &&
      hasActiveLiveSessionFor(selectedPresetId);
    if (!adoptingLiveAtStart && store().isPlaying && !store().busy) store().togglePlay();
    if (effectiveLoading || error) return;
    if (!canShortCircuitCache && !importedScore && !effectiveLyCode.trim()) {
      if (originalFile) failed(message('无法读取这份乐谱，请检查文件或更换版本。'));
      return;
    }
    const catalogId = score?.id ?? (isPublicScoreId(selectedPresetId) ? selectedPresetId : undefined);
    const positionKey = catalogId ? 'pianora.position.' + catalogId : null;
    const controller = new AbortController();
    const engraving = new AbortController();
    let toScore: ReturnType<typeof performanceToScoreTime> | undefined;
    let id = '',
      timer = 0;
    function savePosition() {
      if (!positionKey || store().takes[0]?.id !== id) return;
      try {
        const now = getPlaybackTime();
        const position = toScore && store().activeTrack !== 'score' ? toScore(now) : now;
        localStorage.setItem(positionKey, String(position));
      } catch {}
    }
    const onPiecePage = () => {
      const pg = currentPage();
      return pg === 'editor' || pg === 'listen';
    };
    function stale() {
      const latest = useScoreStore.getState();
      return (
        canceled ||
        (!canShortCircuitCache && latest.loading) ||
        latest.selectedPresetId !== selectedPresetId ||
        latest.originalFile !== originalFile ||
        !onPiecePage()
      );
    }
    const previous = useScoreStore.getState().transposition;
    const initialStyleId: RubatoStyleId = previous?.current.rubatoStyleId ?? store().rubatoStyleId;
    const initialCfgScale = store().rubatoCfgScale;
    let original!: Edition;
    let identity = '';
    let hydratedEdition: Edition | null = null;
    let hydrationJob: Promise<Edition> | null = null;

    async function ensureHydrated(signal?: AbortSignal): Promise<Edition> {
      if (hydratedEdition) return hydratedEdition;
      signal?.throwIfAborted();
      if (canceled || !onPiecePage()) throw new DOMException('Aborted', 'AbortError');
      if (!hydrationJob) {
        hydrationJob = (async (): Promise<Edition> => {
          const latest = useScoreStore.getState();
          let loadedLy = '';
          let loadedImported = importedScore;
          let loadedFile = originalFile;
          let presetUrl = score?.url;
          if (
            latest.selectedPresetId === selectedPresetId &&
            !latest.loading &&
            (latest.importedScore || latest.lyCode.trim())
          ) {
            loadedLy = latest.lyCode.trim();
            loadedImported = latest.importedScore;
            loadedFile = latest.originalFile;
            presetUrl = latest.selectedPreset?.url ?? presetUrl;
          } else {
            const { getPreset } = await import('../engine/presets');
            const preset = await getPreset(selectedPresetId);
            if (canceled || controller.signal.aborted) {
              throw new DOMException('Aborted', 'AbortError');
            }
            presetUrl = preset.url;
            const input = await loadPresetSource(preset, controller.signal);
            loadedLy = input.lyCode.trim();
            loadedImported = input.importedScore;
            loadedFile = input.originalFile;
          }
          if (canceled || controller.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }
          const fullPiece = await preparePiece(
            selectedPresetId,
            loadedLy,
            loadedImported,
            presetUrl,
            (msg) => {
              if (!canceled) setCompileMsg(msg);
            },
          );
          if (canceled || controller.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }
          const fullSource = loadedFile ?? new File([loadedLy], selectedPresetId + '.ly');
          if (original) {
            original.piece = fullPiece;
            original.source = fullSource;
            original.importedScore = loadedImported;
            original.lyCode = loadedLy;
          } else {
            original = {
              piece: fullPiece,
              source: fullSource,
              importedScore: loadedImported,
              lyCode: loadedLy,
              performance: undefined,
              rubatoStyleId: initialStyleId,
            };
          }
          hydratedEdition = original;
          return original;
        })().catch((err) => {
          hydrationJob = null;
          throw err;
        });
      }
      const hydrated = await hydrationJob;
      signal?.throwIfAborted();
      if (canceled || !onPiecePage()) throw new DOMException('Aborted', 'AbortError');
      return hydrated;
    }

    const buildMeta = (edChoice: KeyChoice) => {
      const sid = catalogId ?? selectedPresetId;
      const pbNow = usePlaybackStore.getState();
      const q = queueFromAlbumPlayback(useScoreStore.getState().albumPlayback) ?? (pbNow.queue?.ids.includes(sid) ? pbNow.queue : null);
      return buildPieceMeta(
        sid,
        {
          title,
          titleEn: cover >= 0 ? albums[cover].titleEn : (score?.displayNameEn || score?.nameEn),
          artist,
          artistEn: cover >= 0 ? albums[cover].artist : (score?.creditEn || score?.composer),
          albumTitle: resolvedAlbumTitle,
          href: currentPage() === 'listen' ? location.pathname : editorHref(sid),
          source: isPublicScoreId(sid) ? 'catalog' : 'imported',
          keyBadge: edChoice.semitones || edChoice.arrangement ? keyLabel({
            ...edChoice,
            original,
            current: original,
            identity,
          }) : undefined,
        },
        q,
        pbNow.activePiece,
      );
    };

    function install(
      current: Edition,
      { semitones, arrangement }: KeyChoice,
      startOpen = false,
      interpretation?: import('../engine/performance/interpretation').Interpretation,
      cacheOpts?: { skipTimbreLoad?: boolean; syncData?: CachedSyncData },
    ) {
      const { piece, performance, source, importedScore, rubatoStyleId: editionStyleId } = current;
      const baseLoadPages = cacheOpts?.syncData?.loadPages ?? piece.loadPages;
      const loadPages =
        !cacheOpts?.syncData &&
        !changedKey({ semitones, arrangement }) &&
        earlyResolvedRef.current.key === earlyKey &&
        earlyResolvedRef.current.byCompact.size > 0
          ? wrapWithResolvedPages(baseLoadPages, earlyResolvedRef.current.byCompact)
          : baseLoadPages;
      store().openPerformanceMidi(piece.scoreMidi, title, t('原谱演奏'), undefined, {
        autoShowSheet: true,
        suppressMissingOriginal: true,
        artist,
        album: resolvedAlbumTitle ?? '',
        skipTimbreLoad: cacheOpts?.skipTimbreLoad,
        piece: {
          ...piece,
          loadPages,
          source,
          id: catalogId,
          midiNotation: importedScore?.kind === 'midi',
          performance,
          performanceModel: defaultModel,
          rubatoStyleId: editionStyleId ?? store().rubatoStyleId,
          rubatoCfgScale: store().rubatoCfgScale,
          interpretation,
          cachedSyncNotes: cacheOpts?.syncData?.notes,
          cachedSyncDuration: cacheOpts?.syncData?.duration,
        },
      });
      const take = store().takes[0];
      id = take.id;
      toScore = performance
        ? performanceToScoreTime(take.restoredNotes)
        : cacheOpts?.syncData
          ? performanceToScoreTime(cacheOpts.syncData.notes)
          : undefined;
      registerScoreTimeResolver(toScore ?? null);
      const state = { original, current, semitones, arrangement, identity };
      useScoreStore.setState({ transposition: state, requestedShift: undefined, openTranspose: false });
      opened({ id, state, apply, applyStyle, applyScoreTrack, ensureHydrated, startOpen });
      return take;
    }

    function apply(current: Edition, choice: KeyChoice) {
      const before = store();
      if (stale() || before.takes[0]?.id !== id || before.busy || before.exportingWav)
        throw Error('Score changed');
      const pb = usePlaybackStore.getState();
      const fromCache = pb.backend === 'cache' && pb.activePiece?.scoreId === selectedPresetId;
      const handoff = fromCache ? pb.promoteToLive('transpose', { managedByView: true }) : null;
      const wasPlaying = handoff ? handoff.wasPlaying : before.isPlaying;
      const time = handoff ? handoff.scoreTime : pianoPlayer.getCurrentTime();
      setCachedSync(null);
      const nextTake = install(current, choice, false, before.takes[0]?.virtuoso?.style);
      setKeyError(false);
      const finish = () => {
        if (stale()) return;
        const targetTime =
          current.performance && fromCache
            ? scoreToPerformanceTime(nextTake.restoredNotes)(time)
            : time;
        store().selectTrack(before.activeTrack, targetTime);
        usePlaybackStore.getState().syncActiveSession({
          piece: buildMeta(choice),
          backend: 'live',
          duration: store().getActiveTrackData().duration,
          playing: wasPlaying,
          waiting: !store().pianoReady,
          activateMediaSession: true,
        });
        if (wasPlaying) store().playFrom(targetTime);
      };
      if (fromCache && !store().pianoReady) {
        void store().switchTimbre(store().activeTimbreId, false).then(finish);
      } else {
        finish();
      }
    }

    function applyStyle(
      nextEdition: Edition,
      nextStyleId: RubatoStyleId,
      handoff?: { wasPlaying: boolean; scoreTime: number } | null,
    ) {
      const before = store();
      if (stale() || before.takes[0]?.id !== id || before.busy || before.exportingWav)
        return;
      const wasPlaying = handoff ? handoff.wasPlaying : before.isPlaying;
      const curTime = pianoPlayer.getCurrentTime();
      const curScoreTime = handoff
        ? handoff.scoreTime
        : before.activeTrack === 'score'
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
      setCachedSync(null);
      const nextTake = install(nextEdition, choice, false, before.takes[0]?.virtuoso?.style);
      const nextPerfTime = nextEdition.performance
        ? scoreToPerformanceTime(nextTake.restoredNotes)(curScoreTime)
        : curScoreTime;
      const clamped = Math.max(0, Math.min(nextPerfTime, nextTake.restoredDuration));
      const finish = () => {
        if (stale()) return;
        store().selectTrack('final_restored', clamped);
        usePlaybackStore.getState().syncActiveSession({
          piece: buildMeta(choice),
          backend: 'live',
          duration: nextTake.restoredDuration,
          playing: wasPlaying,
          waiting: !store().pianoReady,
          activateMediaSession: true,
        });
        if (wasPlaying) store().playFrom(clamped);
      };
      if (handoff && !store().pianoReady) {
        void store().switchTimbre(store().activeTimbreId, false).then(finish);
      } else {
        finish();
      }
    }

    function applyScoreTrack(
      hydrated: Edition,
      handoff?: { wasPlaying: boolean; scoreTime: number } | null,
    ) {
      const before = store();
      if (stale() || before.takes[0]?.id !== id || before.busy || before.exportingWav)
        return;
      const latest = useScoreStore.getState().transposition;
      const choice: KeyChoice = latest
        ? { semitones: latest.semitones, arrangement: latest.arrangement }
        : { semitones: 0 };
      setCachedSync(null);
      install(hydrated, choice, false, before.takes[0]?.virtuoso?.style);
      const target = handoff?.scoreTime ?? 0;
      store().selectTrack('score', target);
      usePlaybackStore.getState().syncActiveSession({
        piece: buildMeta(choice),
        backend: 'live',
        duration: store().getActiveTrackData().duration,
        playing: Boolean(handoff?.wasPlaying),
        waiting: !store().pianoReady,
        activateMediaSession: true,
      });
      if (handoff?.wasPlaying) store().playFrom(target);
    }

    function openInstalled(initialEd: Edition, choice: KeyChoice) {
      const sel = useScoreStore.getState();
      const pb = usePlaybackStore.getState();
      const sid = catalogId ?? selectedPresetId;
      if (pb.backend === 'cache' && pb.activePiece?.scoreId !== sid) {
        pb.pause();
      }
      const take = install(initialEd, choice, !!sel.openTranspose);
      const activeDuration = initialEd.performance ? take.restoredDuration : store().scoreDuration;
      try {
        if (sel.startAtPlaybackTime !== undefined) {
          if (sel.startAtPlaybackTime > 0 && sel.startAtPlaybackTime < activeDuration - 0.2) store().seekTo(sel.startAtPlaybackTime);
        } else {
          const at =
            sel.startAtMeasure !== undefined
              ? resolveMeasureStartTime(sel.startAtMeasure, measureGrid(initialEd.piece.scoreMidi, take.restoredNotes, activeDuration))
              : (sel.startAtScoreTime ?? (positionKey ? Number(localStorage.getItem(positionKey)) : 0));
          if (at !== undefined && at > 0 && at < store().scoreDuration - 0.2) {
            store().seekTo(initialEd.performance ? scoreToPerformanceTime(take.restoredNotes)(at) : at);
          }
        }
        if (!sel.playOnReady) useScoreStore.setState(CLEAR_START);
        if (positionKey) localStorage.setItem('pianora.lastPiece', JSON.stringify({ id: catalogId, title }));
      } catch {}
      if (positionKey) {
        timer = window.setInterval(savePosition, 15000);
        window.addEventListener('pagehide', savePosition);
      }
      const nextQueue = queueFromAlbumPlayback(sel.albumPlayback) ?? (pb.queue?.ids.includes(sid) ? pb.queue : null);
      pb.syncActiveSession({
        piece: buildMeta(choice),
        backend: 'live',
        duration: activeDuration,
        queue: nextQueue,
        playing: store().isPlaying,
        waiting: !store().pianoReady && Boolean(sel.playOnReady),
        activateMediaSession: store().isPlaying || Boolean(sel.playOnReady),
      });
    }

    void (async () => {
      let shift: KeyChoice = { semitones: 0 };
      let performance: Performance | undefined;

      // Fast path 1: Short-circuit pre-generated audio cache hit BEFORE awaiting .ly or preparePiece!
      if (canShortCircuitCache) {
        identity = 'catalog:' + selectedPresetId;
        try {
          const syncData = await loadCachedSyncData(selectedPresetId, controller.signal);
          if (stale()) return;
          const effectiveSync =
            !changedKey(shift) &&
            earlyResolvedRef.current.key === earlyKey &&
            earlyResolvedRef.current.byCompact.size > 0
              ? {
                  ...syncData,
                  loadPages: wrapWithResolvedPages(syncData.loadPages, earlyResolvedRef.current.byCompact),
                }
              : syncData;
          const cachedPiece: Edition['piece'] = {
            scoreMidi: syncData.midi,
            performanceMarks: undefined,
            ornaments: [],
            rawAnnotations: [],
            writtenChords: [],
            loadPages: effectiveSync.loadPages,
          };
          original = {
            piece: cachedPiece,
            source: new File([], selectedPresetId + '.ly'),
            importedScore: null,
            lyCode: '',
            performance: undefined,
            rubatoStyleId: initialStyleId,
          };
          const sel = useScoreStore.getState();
          const pb = usePlaybackStore.getState();
          const sid = catalogId ?? selectedPresetId;
          const adoptingCache = pb.backend === 'cache' && pb.activePiece?.scoreId === sid;
          install(original, shift, !!sel.openTranspose, undefined, { skipTimbreLoad: true, syncData: effectiveSync });
          setCachedSync(effectiveSync);
          const activeDuration = syncData.duration;
          let explicitStart: number | undefined;
          if (sel.startAtPlaybackTime !== undefined) {
            if (sel.startAtPlaybackTime > 0 && sel.startAtPlaybackTime < activeDuration - 0.2) {
              explicitStart = sel.startAtPlaybackTime;
            }
          } else if (sel.startAtMeasure !== undefined) {
            const at = resolveMeasureStartTime(
              sel.startAtMeasure,
              measureGrid(syncData.midi, syncData.notes, activeDuration),
            );
            if (at !== undefined && at > 0) {
              explicitStart = scoreToPerformanceTime(syncData.notes)(at);
            }
          } else if (sel.startAtScoreTime !== undefined && sel.startAtScoreTime > 0) {
            explicitStart = scoreToPerformanceTime(syncData.notes)(sel.startAtScoreTime);
          }
          const nextQueue =
            queueFromAlbumPlayback(sel.albumPlayback) ??
            (pb.queue?.ids.includes(sid) ? pb.queue : null);
          const meta = buildMeta(shift);
          if (positionKey) {
            try { localStorage.setItem('pianora.lastPiece', JSON.stringify({ id: catalogId, title })); } catch {}
            timer = window.setInterval(savePosition, 15000);
            window.addEventListener('pagehide', savePosition);
          }
          if (adoptingCache) {
            pb.syncActiveSession({
              piece: meta,
              backend: 'cache',
              duration: activeDuration,
              queue: nextQueue,
              playing: pb.playing,
              waiting: pb.waiting,
              activateMediaSession: pb.playing,
            });
            if (explicitStart !== undefined) pb.seek(explicitStart);
            if (sel.playOnReady && !pb.playing) {
              useScoreStore.setState({ playOnReady: false, ...CLEAR_START });
              pb.playPiece(sid, { meta, queue: nextQueue, startAtPlaybackTime: explicitStart });
            } else {
              useScoreStore.setState({ playOnReady: false, ...CLEAR_START });
            }
          } else {
            if (pb.playing) pb.pause();
            const savedPos = positionKey ? Number(localStorage.getItem(positionKey)) : 0;
            const startSec =
              explicitStart !== undefined
                ? explicitStart
                : Number.isFinite(savedPos) && savedPos > 0 && savedPos < activeDuration - 0.2
                  ? scoreToPerformanceTime(syncData.notes)(savedPos)
                  : 0;
            if (sel.playOnReady) {
              useScoreStore.setState({ playOnReady: false, ...CLEAR_START });
              pb.playPiece(sid, { meta, queue: nextQueue, startAtPlaybackTime: startSec });
            } else {
              useScoreStore.setState(CLEAR_START);
              pb.syncActiveSession({
                piece: meta,
                backend: 'cache',
                duration: activeDuration,
                queue: nextQueue,
                playing: false,
                waiting: false,
                activateMediaSession: false,
              });
              if (startSec > 0) pb.seek(startSec);
            }
          }
          if (!canceled) setStreamDone(true);
          return;
        } catch {
          // Fall through seamlessly to lazy hydration and live synthesis if cached sync assets fail to load.
          if (stale()) return;
          setCachedSync(null);
          await ensureHydrated(controller.signal);
          if (stale()) return;
        }
      } else {
        const source = originalFile ?? new File([effectiveLyCode], selectedPresetId + '.ly');
        const piece = previous
          ? previous.original.piece
          : await preparePiece(selectedPresetId, effectiveLyCode.trim(), importedScore, score?.url, (msg) => {
              if (!canceled) setCompileMsg(msg);
            });
        if (canceled) return;
        original = previous
          ? { ...previous.original, performance: undefined, rubatoStyleId: initialStyleId }
          : {
              piece,
              source,
              importedScore,
              lyCode: effectiveLyCode.trim(),
              performance: undefined,
              rubatoStyleId: initialStyleId,
            };
        hydratedEdition = original;
        identity = previous?.identity ?? (await scoreIdentity(source, catalogId).catch(() => ''));
        const selected0 = useScoreStore.getState();
        if (stale()) return;
        shift = previous
          ? { semitones: previous.semitones, arrangement: previous.arrangement }
          : selected0.requestedShift ?? rememberedShift(identity);
        if (!isKeyboardScore(piece.scoreMidi)) shift = { semitones: 0 };
      }

      const piece = original.piece;

      // Fast path 2: Adopt an already-active headless live session (inline play -> Follow score) without restarting!
        const pbLive = usePlaybackStore.getState();
        if (
          !originalFile &&
          !changedKey(shift) &&
          pbLive.backend === 'live' &&
          pbLive.activePiece?.scoreId === selectedPresetId &&
          hasActiveLiveSessionFor(selectedPresetId)
        ) {
          const existingTake = store().takes[0];
          if (existingTake) {
            id = existingTake.id;
            toScore = performanceToScoreTime(existingTake.restoredNotes);
            registerScoreTimeResolver(toScore);
            const state = { original, current: original, semitones: 0, arrangement: undefined, identity };
            useScoreStore.setState({ transposition: state, requestedShift: undefined, openTranspose: false, playOnReady: false, ...CLEAR_START });
            opened({ id, state, apply, applyStyle, applyScoreTrack, ensureHydrated, startOpen: false });
            pbLive.updateActivePieceMeta(buildMeta(shift));
            if (positionKey) {
              timer = window.setInterval(savePosition, 15000);
              window.addEventListener('pagehide', savePosition);
            }
            if (!canceled) setStreamDone(true);
            return;
          }
        }

        // Ensure timbre is loading for live synthesis (Workspace may have skipped it for cached pieces).
        if (!store().pianoReady && !store().pianoLoading) {
          void store().switchTimbre(store().activeTimbreId, false);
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
          const currentCompact = compactScore();
          const alreadyPreviewed =
            earlyResolvedRef.current.key === earlyKey &&
            earlyResolvedRef.current.byCompact.has(currentCompact);
          let sheetTimer = 0;
          if (!changedKey(shift) && !alreadyPreviewed) {
            const triggerEarlyPages = () => {
              if (canceled || streamOpened) return;
              void piece
                .loadPages(currentCompact)
                .then((pages) => {
                  if (!canceled && !streamOpened && !stale()) {
                    recordEarlySheet(earlyKey, currentCompact, pages);
                  }
                })
                .catch(() => {});
            };
            if (!importedScore) {
              // Bundled 31 .ly scores and LilyPond worker sheets render immediately without blocking main thread.
              triggerEarlyPages();
            } else {
              void Promise.resolve(piece.hasCachedPages?.(currentCompact))
                .then((cached) => {
                  if (canceled || streamOpened) return;
                  if (cached) {
                    triggerEarlyPages();
                  } else {
                    // Yield briefly so first-window Rubato worker kicks off before main-thread OSMD.
                    sheetTimer = window.setTimeout(triggerEarlyPages, 120);
                  }
                })
                .catch(() => {
                  if (!canceled && !streamOpened) {
                    sheetTimer = window.setTimeout(triggerEarlyPages, 120);
                  }
                });
            }
          }
          // Give slow downloads and long pieces time as long as they advance.
          const stalled = () => controller.abort();
          let timeout = window.setTimeout(stalled, 45000);
          const canStream = !changedKey(shift);
          try {
            performance = await performForListening(
              piece.scoreMidi, original.importedScore ? original.source : original.lyCode, original.importedScore,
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
      })()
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
      registerScoreTimeResolver(null);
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
  }, [selectedPresetId, effectiveLyCode, importedScore, originalFile, effectiveLoading, error, attempt, canShortCircuitCache]);
  useEffect(() => {
    if (ready) {
      useStudioStore.setState({
        performanceTitle: title,
        performanceArtist: artist,
        performanceAlbum: resolvedAlbumTitle ?? '',
      });
    }
  }, [title, artist, resolvedAlbumTitle, ready]);
  useEffect(() => {
    if (!ready || startAtPlaybackTime === undefined) return;
    const dur = isCachedView
      ? (cachedSync?.duration ?? 0)
      : useStudioStore.getState().getActiveTrackData().duration;
    if (startAtPlaybackTime >= 0 && startAtPlaybackTime < dur - 0.2) {
      usePlaybackStore.getState().seek(startAtPlaybackTime);
    }
    useScoreStore.setState({ startAtPlaybackTime: undefined });
  }, [ready, startAtPlaybackTime, isCachedView, cachedSync?.duration]);
  const mayUseRubato =
    !error &&
    !isCachedView &&
    !canShortCircuitCache &&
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
    const pb = usePlaybackStore.getState();
    const fromCache = pb.backend === 'cache' && pb.activePiece?.scoreId === selectedPresetId;
    if (!fromCache && (activeTake.rubatoStyleId ?? 0) === nextStyleId) {
      if (st.activeTrack === 'score') st.selectTrack('final_restored');
      return;
    }
    if (fromCache && nextStyleId === 0) return;

    const handoff = fromCache ? pb.promoteToLive('style', { managedByView: true }) : null;
    if (fromCache && !st.pianoReady && !st.pianoLoading) {
      void st.switchTimbre(st.activeTimbreId, false);
    }
    styleSwitchRef.current?.abort();
    const controller = new AbortController();
    styleSwitchRef.current = controller;
    setSwitchingStyle(nextStyleId);
    setSwitchingPct(undefined);
    try {
      const hydrated = await session.ensureHydrated(controller.signal);
      if (controller.signal.aborted) return;
      const current =
        session.state.current === session.state.original ? hydrated : session.state.current;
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
      session.applyStyle({ ...current, performance: perf, rubatoStyleId: nextStyleId }, nextStyleId, handoff);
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

  const handleTrackChange = useCallback(
    async (nextTrack: TrackKey) => {
      if (!ready || !session) return;
      const st = useStudioStore.getState();
      const pb = usePlaybackStore.getState();
      if (nextTrack === 'score' && pb.backend === 'cache' && pb.activePiece?.scoreId === selectedPresetId) {
        const handoff = pb.promoteToLive('track', { managedByView: true });
        setCachedSync(null);
        styleSwitchRef.current?.abort();
        const controller = new AbortController();
        styleSwitchRef.current = controller;
        const timbreJob =
          !st.pianoReady && !st.pianoLoading
            ? st.switchTimbre(st.activeTimbreId, false)
            : Promise.resolve();
        try {
          const [hydrated] = await Promise.all([
            session.ensureHydrated(controller.signal),
            timbreJob,
          ]);
          if (controller.signal.aborted) return;
          session.applyScoreTrack(hydrated, handoff);
        } catch {
          if (controller.signal.aborted) return;
          await timbreJob;
          if (controller.signal.aborted) return;
          const target = handoff?.scoreTime ?? 0;
          useStudioStore.getState().selectTrack('score', target);
          if (handoff?.wasPlaying) useStudioStore.getState().playFrom(target);
        } finally {
          if (styleSwitchRef.current === controller) {
            styleSwitchRef.current = null;
          }
        }
        return;
      }
      if (nextTrack === 'final_restored' && st.activeTrack === 'score') {
        const canRehitCache = Boolean(
          !originalFile &&
          isPublicScoreId(selectedPresetId) &&
          isCacheEligible({
            scoreId: selectedPresetId,
            activeTrack: 'final_restored',
            semitones: session.state.semitones,
            hasArrangement: Boolean(session.state.arrangement),
            rubatoStyleId: st.rubatoStyleId,
            rubatoCfgScale: st.rubatoCfgScale,
            activeTimbreId: st.activeTimbreId,
            activeHallId: st.activeHallId,
            reverbWet: st.reverbWet,
            resonanceAmount: st.resonanceAmount,
          }),
        );
        if (canRehitCache) {
          const wasPlaying = st.isPlaying;
          const curScoreTime = pianoPlayer.getCurrentTime();
          try {
            const syncData = await loadCachedSyncData(selectedPresetId);
            setCachedSync(syncData);
            registerScoreTimeResolver(performanceToScoreTime(syncData.notes));
            const mapped = scoreToPerformanceTime(syncData.notes)(curScoreTime);
            if (wasPlaying) {
              useStudioStore.setState({ activeTrack: 'final_restored' });
              usePlaybackStore.getState().playPiece(selectedPresetId, { startAtPlaybackTime: mapped });
            } else {
              pianoPlayer.stop(false);
              useStudioStore.setState({ activeTrack: 'final_restored', isPlaying: false });
              usePlaybackStore.getState().syncActiveSession({
                piece: pb.activePiece!,
                backend: 'cache',
                duration: syncData.duration,
                playing: false,
                waiting: false,
              });
              usePlaybackStore.getState().seek(mapped);
            }
            return;
          } catch { /* fall through to live track switch */ }
        }
        const take = st.takes[0];
        if (take && !take.virtuoso && !take.finalMidi && hasAudioCache(selectedPresetId)) {
          const wasPlaying = st.isPlaying;
          const curScoreTime = pianoPlayer.getCurrentTime();
          try {
            const midiBytes = await loadCachedPerformanceMidi(selectedPresetId);
            const syncData = await loadCachedSyncData(selectedPresetId);
            const mapped = scoreToPerformanceTime(syncData.notes)(curScoreTime);
            useStudioStore.getState().openPerformanceMidi(midiBytes, title, t('均衡音乐厅'), undefined, {
              autoShowSheet: true,
              suppressMissingOriginal: true,
              pieceId: selectedPresetId,
              artist,
              album: resolvedAlbumTitle ?? '',
            });
            useStudioStore.getState().seekTo(mapped);
            if (wasPlaying) useStudioStore.getState().playFrom(mapped);
            return;
          } catch { /* fall through */ }
        }
      }
      st.selectTrack(nextTrack);
    },
    [ready, session, selectedPresetId, originalFile, title, artist, resolvedAlbumTitle],
  );

  const cachedRecording = useMemo<Recording | undefined>(() => {
    if (!isCachedView || !cachedSync || cachedSync.scoreId !== selectedPresetId) return undefined;
    return {
      midi: cachedSync.midi,
      notes: cachedSync.notes,
      duration: cachedSync.duration,
      loadPages: cachedSync.loadPages,
      time: () => getPlaybackTime(),
      originMs: () => getPlaybackOriginMs(),
      playbackRate: () => getPlaybackRate(),
      seek: (sec: number) => usePlaybackStore.getState().seek(sec),
      subscribe: subscribePlaybackClock,
    };
  }, [isCachedView, cachedSync, selectedPresetId]);

  const scoreArtwork = useScoreArtwork(selectedPresetId);
  const canSave = !busy && !loading && !error && (Boolean(importedScore) || Boolean(lyCode.trim()));

  const audioError = !isCachedView && !pianoReady && !pianoLoading;
  const audioLoading = !isCachedView && !pianoReady && pianoLoading;
  const editorNotices: string[] = [];
  if (audioError) editorNotices.push(display(pianoStatus));
  if (keyError) editorNotices.push(t('无法应用这次移调，已打开原谱。'));
  if (fallback) editorNotices.push(t('表现力演奏暂不可用，已切换到原谱。'));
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
      {ready ? (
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
                        {t('重试表现力演奏')}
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
            recording={cachedRecording}
            onTrackChange={(nextTrack) => void handleTrackChange(nextTrack)}
            footer={
              <Button asChild variant="ghost">
                <a href="/studio">
                  <SlidersHorizontal aria-hidden />
                  <span>{t('演奏室')}</span>
                </a>
              </Button>
            }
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
          {!isCachedView && !pianoReady && <CancelAutoPlayButton />}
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
        (() => {
          const activeEarlySheet =
            !hasPendingShift && earlySheet?.key === earlyKey ? earlySheet : null;
          const previewStatusText =
            preparing && preparing.loadingPct !== undefined
              ? t('乐谱已就绪 · 正在加载表现力演奏 · {0}%', preparing.loadingPct)
              : t('乐谱已就绪 · 正在准备钢琴演奏…');
          return (
            <div
              className="music-desk piece-pending"
              data-album={!!album}
              data-sheet-ready={activeEarlySheet ? 'true' : undefined}
            >
              <div className="piece-identity">
                <PieceHeading
                  artwork={scoreArtwork ?? (album && albumArt(album, selectedPresetId))}
                  cover={cover >= 0 ? cover : 4}
                  artist={byline}
                  title={pieceTitle}
                >
                  {activeEarlySheet ? (
                    <div className="piece-meta">
                      <span className="whitespace-nowrap">
                        {t('{0} 小节', activeEarlySheet.score.measures.length)}
                      </span>
                    </div>
                  ) : (
                    <span role="status">
                      {!preparing
                        ? compileMsg
                          ? display(compileMsg)
                          : t('正在准备乐谱…')
                        : preparing.loadingPct === undefined
                          ? t('正在准备表现力演奏…')
                          : t('正在加载表现力演奏 · {0}%', preparing.loadingPct)}
                    </span>
                  )}
                </PieceHeading>
                {album && (
                  <div className="piece-album">
                    <Suspense fallback={null}>
                      <AlbumLinks scores={[selectedPresetId]} albumId={playback?.albumId} />
                    </Suspense>
                  </div>
                )}
                <div className="preparing-actions">
                  <CancelAutoPlayButton />
                  {preparing && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => preparing.controller.abort('original')}
                      >
                        {t('先听原谱')}
                      </Button>
                      {preparing.loadingPct !== undefined && preparing.loadingPct < 100 && (
                        <small>{t('首次下载约 {0} MiB', modelDownloadMiB[defaultModel])}</small>
                      )}
                    </>
                  )}
                </div>
              </div>
              {activeEarlySheet ? (
                <InstantSheetPreview
                  score={activeEarlySheet.score}
                  pages={activeEarlySheet.pages}
                  compact={activeEarlySheet.compact}
                  bookTitle={score?.title || pieceTitle}
                  statusText={previewStatusText}
                  onError={handleEarlySheetError}
                />
              ) : (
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
              )}
            </div>
          );
        })()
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
    </div>
  );
}
