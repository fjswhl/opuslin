/**
 * Lazy-only runtime bridge connecting Web Audio `pianoPlayer` + `useStudioStore`
 * + `useScoreStore` into the unified `usePlaybackStore` & OS `mediaSession`.
 *
 * Dynamically imported by `playbackStore.ts` on cache miss / mid-playback promotion
 * and by `Workspace` / `ScoreSidebar` / `StudioPanel` on route entry. NEVER import
 * statically from the entry/PWA core bundle.
 */
import { composerName, getPreset, label } from './presets';
import { pianoPlayer } from './instances';
import { mediaSession } from './mediaSession';
import { isCacheEligible } from './audioCache';
import { loadCachedPerformanceMidi } from './audioCacheSync';
import { preparePiece } from './piece';
import { isKeyboardScore, performForListening } from './performance/listening';
import { defaultModel, type Performance } from './performance/types';
import { scoreToPerformanceTime } from './performanceClock';
import { measureGrid, resolveMeasureStartTime } from './scoreStructure';
import { display, t } from '../i18n';
import { trackPlaybackMilestone, type PlaybackMode as AnalyticsMode } from '../lib/analytics';
import { editorHref, isPublicScoreId } from '../navigation';
import { finishStart } from '../store/playbackMetrics';
import {
  buildPieceMeta,
  registerLivePlaybackAdapter,
  saveActivePosition,
  usePlaybackStore,
  type LivePlaybackAdapter,
  type PlaybackState,
  type PromoteReason,
  type StartupPhase,
} from '../store/playbackStore';
import { CLEAR_START, loadPresetSource, useScoreStore } from '../store/useScoreStore';
import { useStudioStore } from '../store/useStudioStore';

const MEDIA_OWNER = 'playback';

let initialized = false;
let pendingController: AbortController | null = null;
let loadSeq = 0;
let milestone30TakeId: string | null = null;

function activeAnalyticsMode(): AnalyticsMode {
  const studio = useStudioStore.getState();
  const model = studio.activeTrack === 'score' ? 'original' : (studio.takes[0]?.model ?? 'rubato');
  return model === 'midi' ? 'original' : model;
}

function clampPct(done: number, total: number): number | undefined {
  if (!Number.isFinite(done) || !Number.isFinite(total) || total <= 0) return undefined;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

function timbreProgressPct(): number | undefined {
  const prog = useStudioStore.getState().pianoProgress;
  return prog ? clampPct(prog.loaded, prog.total) : undefined;
}

function setLiveStartupPhase(phase: StartupPhase, loadingPct?: number): void {
  const pb = usePlaybackStore.getState();
  if (pb.backend !== 'live') return;
  const pct = loadingPct !== undefined && Number.isFinite(loadingPct)
    ? Math.max(0, Math.min(100, Math.round(loadingPct)))
    : undefined;
  if (pb.startupPhase !== phase || pb.loadingPct !== pct) {
    usePlaybackStore.setState({ startupPhase: phase, loadingPct: pct });
  }
}

function failLivePlayback(errorMsg?: string): void {
  finishStart('score', 'error');
  usePlaybackStore.setState({
    playing: false,
    waiting: false,
    failed: true,
    startupPhase: 'failed',
    loadingPct: undefined,
    ...(errorMsg ? { errorMsg } : {}),
  });
  mediaSession.setPlaybackState(MEDIA_OWNER, 'paused');
}

function prewarmRubatoIfDefault(): void {
  if (defaultModel === 'rubato') {
    void import('./performance/client')
      .then((m) => m.prewarmRubatoWorker())
      .catch(() => {});
  }
}

async function ensureTimbreReady(signal?: AbortSignal, reportStage = false): Promise<boolean> {
  const studio = useStudioStore.getState();
  if (pianoPlayer.ready && studio.pianoReady) return true;
  if (reportStage) setLiveStartupPhase('soundfont', timbreProgressPct());
  if (!studio.pianoLoading) {
    await studio.switchTimbre(studio.activeTimbreId, false);
  } else {
    // Wait for an in-flight timbre load to settle.
    await new Promise<void>((resolve) => {
      const unsub = useStudioStore.subscribe((next) => {
        if (!next.pianoLoading) {
          unsub();
          resolve();
        }
      });
      if (!useStudioStore.getState().pianoLoading) {
        unsub();
        resolve();
      }
      signal?.addEventListener(
        'abort',
        () => {
          unsub();
          resolve();
        },
        { once: true },
      );
    });
  }
  return Boolean(pianoPlayer.ready && useStudioStore.getState().pianoReady);
}

/**
 * Returns true if the live engine already has `scoreId` installed and ready,
 * allowing `ScoreSidebar` to adopt an inline/background session without reloading.
 */
export function hasActiveLiveSessionFor(scoreId: string): boolean {
  const studio = useStudioStore.getState();
  return Boolean(scoreId && studio.pieceId === scoreId && studio.takes.length > 0 && studio.scoreMidi);
}

async function loadAndPlayLivePiece(
  scoreId: string,
  opts?: {
    startAtPlaybackTime?: number;
    startAtScoreTime?: number;
    startAtMeasure?: number;
    promoteReason?: PromoteReason;
    useCachedPerformanceMidi?: boolean;
    autoPlay?: boolean;
  },
): Promise<void> {
  pendingController?.abort();
  const controller = new AbortController();
  pendingController = controller;
  const seq = ++loadSeq;
  const autoPlay = opts?.autoPlay ?? true;

  const isStale = () => {
    if (controller.signal.aborted || seq !== loadSeq) return true;
    const pb = usePlaybackStore.getState();
    return pb.backend !== 'live' || pb.activePiece?.scoreId !== scoreId;
  };
  const releaseAudioHold = pianoPlayer.holdAudioContextAwake?.();

  try {
    const studio = useStudioStore.getState;

    // Fast path: sound-only promotion from cached MP3 (timbre/hall/reverb/resonance changed).
    // Uses the 5–24 KB pre-rendered performance MIDI (1:1 timestamps with the MP3, zero Rubato ONNX).
    if (opts?.useCachedPerformanceMidi) {
      setLiveStartupPhase('soundfont', timbreProgressPct());
      const [midiBytes, timbreOk] = await Promise.all([
        loadCachedPerformanceMidi(scoreId, controller.signal),
        ensureTimbreReady(controller.signal, true),
      ]);
      if (isStale()) return;
      const curPiece = usePlaybackStore.getState().activePiece;
      const title = curPiece?.title || scoreId;
      studio().openPerformanceMidi(midiBytes, title, t('均衡音乐厅'), undefined, {
        autoShowSheet: true,
        suppressMissingOriginal: true,
        pieceId: scoreId,
      });
      const dur = studio().getActiveTrackData().duration;
      const startAt = Math.max(0, Math.min(opts.startAtPlaybackTime ?? 0, Math.max(0, dur - 0.1)));
      if (startAt > 0) studio().seekTo(startAt);
      usePlaybackStore.setState({ duration: dur, waiting: !timbreOk });
      if (autoPlay && timbreOk) {
        usePlaybackStore.setState({ waiting: false, startupPhase: 'idle', loadingPct: undefined });
        studio().playFrom(startAt);
      } else if (!timbreOk) {
        failLivePlayback(display(studio().pianoError) || undefined);
      }
      return;
    }

    // General catalog headless loader (inline non-cached play, background queue advance, or full promotion).
    setLiveStartupPhase('score', undefined);
    prewarmRubatoIfDefault();
    const timbrePromise = ensureTimbreReady(controller.signal, false);
    const preset = await getPreset(scoreId, controller.signal);
    if (isStale()) return;

    const title = label(preset, 'displayName') || preset.title || label(preset, 'name');
    const artist = label(preset, 'credit') || composerName(preset.composer);
    usePlaybackStore.getState().updateActivePieceMeta(
      buildPieceMeta(
        scoreId,
        {
          title,
          titleEn: preset.displayNameEn || preset.nameEn,
          artist,
          artistEn: preset.creditEn || preset.composer,
          href: editorHref(scoreId),
          source: 'catalog',
        },
        usePlaybackStore.getState().queue,
        usePlaybackStore.getState().activePiece,
      ),
    );

    const input = await loadPresetSource(preset, controller.signal);
    if (isStale()) return;

    useScoreStore.setState({
      selectedPresetId: scoreId,
      selectedPreset: preset,
      lyCode: input.lyCode,
      importedScore: input.importedScore,
      originalFile: input.originalFile,
      loading: false,
      error: '',
      playOnReady: false,
      ...CLEAR_START,
    });

    const piece = await preparePiece(scoreId, input.lyCode.trim(), input.importedScore, preset.url);
    if (isStale()) return;

    const source = input.originalFile ?? new File([input.lyCode], `${scoreId}.ly`);
    let streamOpened = false;
    let takeId = '';

    const installTake = (performance?: Performance) => {
      studio().openPerformanceMidi(piece.scoreMidi, title, t('原谱演奏'), undefined, {
        autoShowSheet: true,
        suppressMissingOriginal: true,
        piece: {
          ...piece,
          source,
          id: preset.id,
          midiNotation: input.importedScore?.kind === 'midi',
          performance,
          performanceModel: defaultModel,
          rubatoStyleId: studio().rubatoStyleId,
          rubatoCfgScale: studio().rubatoCfgScale,
        },
      });
      const take = studio().takes[0];
      takeId = take.id;
      const activeDuration = performance ? take.restoredDuration : studio().scoreDuration;
      let startSec = 0;
      if (opts?.startAtPlaybackTime !== undefined) {
        startSec = Math.max(0, Math.min(opts.startAtPlaybackTime, Math.max(0, activeDuration - 0.1)));
      } else if (opts?.startAtMeasure !== undefined) {
        const at = resolveMeasureStartTime(
          opts.startAtMeasure,
          measureGrid(piece.scoreMidi, take.restoredNotes, activeDuration),
        );
        if (at !== undefined && at > 0) {
          startSec = performance ? scoreToPerformanceTime(take.restoredNotes)(at) : at;
        }
      } else if (opts?.startAtScoreTime !== undefined && opts.startAtScoreTime > 0) {
        startSec = performance
          ? scoreToPerformanceTime(take.restoredNotes)(opts.startAtScoreTime)
          : opts.startAtScoreTime;
      }
      startSec = Math.max(0, Math.min(startSec, Math.max(0, activeDuration - 0.1)));
      if (startSec > 0) studio().seekTo(startSec);
      usePlaybackStore.setState({ duration: activeDuration });
      return startSec;
    };

    let performance: Performance | undefined;
    if (isKeyboardScore(piece.scoreMidi)) {
      setLiveStartupPhase('rubato', undefined);
      try {
        performance = await performForListening(
          piece.scoreMidi,
          input.importedScore ? source : input.lyCode.trim(),
          input.importedScore,
          (done, total) => {
            if (isStale()) return;
            setLiveStartupPhase('rubato', clampPct(done, total));
          },
          controller.signal,
          piece.performanceMarks,
          piece,
          {
            model: defaultModel,
            styleId: studio().rubatoStyleId,
            cfgScale: studio().rubatoCfgScale,
            onPartial: (partialPerf, _doneW, _totalW, readyNotes) => {
              if (isStale()) return;
              if (!streamOpened) {
                streamOpened = true;
                const startSec = installTake(partialPerf);
                if (!pianoPlayer.ready || !studio().pianoReady) {
                  setLiveStartupPhase('soundfont', timbreProgressPct());
                }
                void timbrePromise.then((ok) => {
                  if (isStale()) return;
                  if (ok && autoPlay) {
                    usePlaybackStore.setState({ waiting: false, startupPhase: 'idle', loadingPct: undefined });
                    studio().playFrom(startSec);
                  } else if (!ok) {
                    failLivePlayback(display(studio().pianoError) || undefined);
                  }
                });
              } else if (studio().takes[0]?.id === takeId) {
                studio().patchActivePerformance(partialPerf, readyNotes);
              }
            },
          },
        );
      } catch {
        // Fall back to mechanical score if AI performance is unavailable or aborted.
        if (isStale()) return;
      }
    }

    if (isStale()) return;
    if (streamOpened) {
      if (performance && studio().takes[0]?.id === takeId) {
        const safeIdx = Math.max(0, performance.notes.length - 1024);
        studio().patchActivePerformance(performance, safeIdx);
      }
      return;
    }

    const startSec = installTake(performance);
    if (!pianoPlayer.ready || !studio().pianoReady) {
      setLiveStartupPhase('soundfont', timbreProgressPct());
    }
    const timbreOk = await timbrePromise;
    if (isStale()) return;
    if (timbreOk && autoPlay) {
      usePlaybackStore.setState({ waiting: false, startupPhase: 'idle', loadingPct: undefined });
      studio().playFrom(startSec);
    } else if (!timbreOk) {
      failLivePlayback(display(studio().pianoError) || undefined);
    }
  } catch {
    if (!isStale()) {
      failLivePlayback();
    }
  } finally {
    releaseAudioHold?.();
    if (pendingController === controller) {
      pendingController = null;
    }
  }
}

export function ensureLivePlaybackBridge(): void {
  if (initialized) return;
  initialized = true;

  const adapter: LivePlaybackAdapter = {
    play(fromSec) {
      const studio = useStudioStore.getState();
      if (fromSec !== undefined) {
        studio.playFrom(fromSec);
      } else if (!pianoPlayer.isPlaying) {
        studio.togglePlay();
      }
    },
    pause() {
      const studio = useStudioStore.getState();
      if (pianoPlayer.isPlaying) pianoPlayer.pause();
      if (studio.isPlaying) useStudioStore.setState({ isPlaying: false });
    },
    stop(resetZero = false) {
      pianoPlayer.stop(resetZero);
      if (useStudioStore.getState().isPlaying) useStudioStore.setState({ isPlaying: false });
    },
    seek(sec) {
      useStudioStore.getState().seekTo(sec);
    },
    getCurrentTime() {
      return pianoPlayer.getCurrentTime();
    },
    getDuration() {
      return pianoPlayer.getDuration() || useStudioStore.getState().getActiveTrackData().duration;
    },
    getPlaybackOriginMs() {
      return pianoPlayer.playbackOriginMs;
    },
    subscribeClock(listener) {
      return pianoPlayer.subscribeClock(listener);
    },
    isReady() {
      return Boolean(pianoPlayer.ready && useStudioStore.getState().pianoReady);
    },
    isLoading() {
      return useStudioStore.getState().pianoLoading;
    },
    retryTimbre() {
      const studio = useStudioStore.getState();
      if (pianoPlayer.ready && studio.pianoReady) return Promise.resolve();
      if (studio.pianoLoading) {
        return ensureTimbreReady().then(() => {});
      }
      return studio.retryTimbre();
    },
    loadAndPlayPiece: loadAndPlayLivePiece,
    cancelPendingLoad() {
      pendingController?.abort();
      pendingController = null;
      loadSeq++;
    },
  };

  registerLivePlaybackAdapter(adapter);

  // Subscribe to PianoAudio playback lifecycle events (from @audio-engine #10).
  pianoPlayer.subscribePlayback((snap) => {
    const pb = usePlaybackStore.getState();
    const studio = useStudioStore.getState();

    // Keep Studio store isPlaying synchronized on all play/pause/stop/interruption/end transitions
    // so adapter.play() calling studio.togglePlay() can never hit a desynced flag.
    if (
      snap.isPlaying !== studio.isPlaying &&
      (snap.event === 'play' ||
        snap.event === 'pause' ||
        snap.event === 'stop' ||
        snap.event === 'interrupted' ||
        snap.event === 'resumed' ||
        snap.event === 'end')
    ) {
      useStudioStore.setState({ isPlaying: snap.isPlaying });
    }

    if (pb.backend !== 'live') return;

    switch (snap.event) {
      case 'play':
      case 'resumed': {
        const pieceId = pb.activePiece?.scoreId;
        finishStart('score', undefined, {
          mode: activeAnalyticsMode(),
          isPublic: isPublicScoreId(pieceId),
          scoreId: isPublicScoreId(pieceId) ? pieceId : undefined,
        });
        usePlaybackStore.setState({
          playing: true,
          waiting: false,
          failed: false,
          errorMsg: '',
          startupPhase: 'idle',
          loadingPct: undefined,
          duration: snap.duration || pb.duration,
        });
        mediaSession.setPlaybackState(MEDIA_OWNER, 'playing');
        if (snap.duration > 0) {
          mediaSession.setPositionState(
            MEDIA_OWNER,
            { duration: snap.duration, position: snap.currentTime, playbackRate: pianoPlayer.playbackRate },
            { force: true },
          );
        }
        break;
      }
      case 'pause':
      case 'interrupted':
      case 'stop': {
        saveActivePosition(true);
        usePlaybackStore.setState({
          playing: false,
          waiting: false,
          startupPhase: pb.failed ? 'failed' : 'idle',
          loadingPct: undefined,
        });
        mediaSession.setPlaybackState(MEDIA_OWNER, 'paused');
        if (snap.duration > 0) {
          mediaSession.setPositionState(
            MEDIA_OWNER,
            { duration: snap.duration, position: snap.currentTime, playbackRate: pianoPlayer.playbackRate },
            { force: true },
          );
        }
        break;
      }
      case 'seek': {
        if (snap.duration > 0) {
          mediaSession.setPositionState(
            MEDIA_OWNER,
            { duration: snap.duration, position: snap.currentTime, playbackRate: pianoPlayer.playbackRate },
            { force: true },
          );
        }
        break;
      }
      case 'track': {
        usePlaybackStore.setState({ duration: snap.duration || pb.duration });
        if (snap.duration > 0) {
          mediaSession.setPositionState(
            MEDIA_OWNER,
            { duration: snap.duration, position: snap.currentTime, playbackRate: pianoPlayer.playbackRate },
            { force: true },
          );
        }
        break;
      }
      case 'position': {
        saveActivePosition(false);
        const takeId = studio.takes[0]?.id ?? pb.activePiece?.scoreId ?? null;
        if (takeId && milestone30TakeId !== takeId && snap.currentTime >= 30) {
          milestone30TakeId = takeId;
          const sid = pb.activePiece?.scoreId;
          trackPlaybackMilestone({
            milestone: '30s',
            mode: activeAnalyticsMode(),
            isPublic: isPublicScoreId(sid),
            scoreId: isPublicScoreId(sid) ? sid : undefined,
          });
        }
        if (snap.duration > 0) {
          mediaSession.setPositionState(MEDIA_OWNER, {
            duration: snap.duration,
            position: snap.currentTime,
            playbackRate: pianoPlayer.playbackRate,
          });
        }
        break;
      }
      case 'end': {
        pb.handleEnded();
        break;
      }
    }
  });

  // Watch Studio store sound settings & readiness:
  // If user modifies timbre/hall/reverb/resonance while playing from cache, seamlessly promote to live!
  useStudioStore.subscribe((next, prev) => {
    const pb = usePlaybackStore.getState();

    const soundChanged =
      next.activeTimbreId !== prev.activeTimbreId ||
      next.activeHallId !== prev.activeHallId ||
      next.reverbWet !== prev.reverbWet ||
      next.resonanceAmount !== prev.resonanceAmount;

    if (soundChanged && pb.backend === 'cache' && pb.activePiece) {
      const stillEligible = isCacheEligible({
        scoreId: pb.activePiece.scoreId,
        activeTimbreId: next.activeTimbreId,
        activeHallId: next.activeHallId,
        reverbWet: next.reverbWet,
        resonanceAmount: next.resonanceAmount,
        rubatoStyleId: next.rubatoStyleId,
        rubatoCfgScale: next.rubatoCfgScale,
        activeTrack: next.activeTrack,
      });
      if (!stillEligible) {
        pb.promoteToLive('sound', { useCachedPerformanceMidi: true });
        return;
      }
    }

    if (pb.backend === 'live') {
      const waiting = next.pianoLoading || (next.busy && !next.streamingReady);
      const timbreSettledFailed =
        prev.pianoLoading && !next.pianoLoading && !next.pianoReady && !pianoPlayer.ready;
      if (timbreSettledFailed && (pb.playing || pb.waiting)) {
        pendingController?.abort();
        pendingController = null;
        loadSeq++;
        failLivePlayback(display(next.pianoError) || pb.errorMsg || undefined);
      } else {
        const patch: Partial<PlaybackState> = {};
        if (waiting !== pb.waiting) {
          patch.waiting = waiting;
          if (!waiting && !pb.failed) {
            patch.startupPhase = 'idle';
            patch.loadingPct = undefined;
          }
        }
        if (next.pianoLoading && (pb.startupPhase === 'soundfont' || pb.startupPhase === 'idle')) {
          if (pb.startupPhase !== 'soundfont') patch.startupPhase = 'soundfont';
          if (next.pianoProgress && next.pianoProgress.total > 0) {
            const pct = clampPct(next.pianoProgress.loaded, next.pianoProgress.total);
            if (pb.loadingPct !== pct) patch.loadingPct = pct;
          }
        }
        if (Object.keys(patch).length > 0) {
          usePlaybackStore.setState(patch);
        }
      }
      const nextTitle = display(next.performanceTitle);
      if (next.performanceTitle !== prev.performanceTitle && nextTitle && pb.activePiece?.source === 'studio') {
        pb.updateActivePieceMeta({ title: nextTitle });
      }
    }
  });
}
