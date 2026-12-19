import { cancelStart, finishStart } from '../store/playbackMetrics';
import { useGuestAllowance } from './GuestAllowance';
import { scoreIdentity, rememberedShift } from '../store/scoreKeys';
import { changedKey, type KeyChoice } from '../engine/modes';
import { transposeEdition, type Edition, type Transposition } from '../engine/transpose';
import { compactScore } from '../engine/sheetLayout';
import { Slider } from './ui/slider';
import { t, display, getLocale } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import { composerHref, currentPage } from '../navigation';
import { preparePiece } from '../engine/piece';
import { prewarmRubatoWorker } from '../engine/performance/client';
import { isKeyboardScore, performForListening } from '../engine/performance/listening';
import { performanceToScoreTime, scoreToPerformanceTime } from '../engine/performanceClock';
import { albums, useRecords } from '../store/recordPlayer';
import { FavoriteButton } from './records/Collection';
import { albumArt, scoreTitle, useAlbumIndex } from './repertoire/albumIndex';
import { MusicDesk, PieceHeading } from './music/MusicDesk';
import { useAlbumTracks } from './music/useAlbumTracks';
import { AlbumLinks } from './repertoire/AlbumLinks';
import { PlayerBar } from './TransportBar';
import { TooltipProvider } from './ui/tooltip';
import { pianoPlayer } from '../engine/instances';
import { message, type DisplayText } from '../i18n';
import { useScoreStore } from '../store/useScoreStore';
import { useScores, label, composerName } from '../engine/presets';
import { FileUp, Sparkles, AlertCircle, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import { SaveControl } from './SaveControl';
import { useStudioStore } from '../store/useStudioStore';

import {
  defaultModel,
  modelDownloadMiB,
  modelNames,
  supportsLiveInterpretation,
  type Performance,
} from '../engine/performance/types';
import { suggestPopRubatoStyle, type RubatoStyleId } from '../engine/performance/rubatoStyles';
import { Alert, AlertDescription } from './ui/alert';
import { Button, buttonVariants } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectOption } from './ui/select';
import { Progress } from './ui/progress';

import { RubatoStylePicker } from './RubatoStylePicker';
import { VirtuosoStyle } from './VirtuosoStyle';

export function ScoreSidebar({
  onGenerated,
  publishableKey,
}: {
  onGenerated: () => void;
  publishableKey: string | null;
}) {
  const { loading, error, importedScore, originalFile } = useScoreStore();
  const selectedPresetId = useScoreStore((s) => s.selectedPresetId);
  const presets = useScores();
  const current = useScoreStore((s) => s.selectedPreset);
  const lyCode = useScoreStore((s) => s.lyCode);
  const model = useStudioStore((s) => s.model);
  const rubatoStyleId = useStudioStore((s) => s.rubatoStyleId);
  const rubatoCfgScale = useStudioStore((s) => s.rubatoCfgScale);
  const setRubatoStyleId = useStudioStore((s) => s.setRubatoStyleId);
  const setRubatoCfgScale = useStudioStore((s) => s.setRubatoCfgScale);
  const listeningTake = useStudioStore((s) => s.takes[0]);
  const dexSteps = useStudioStore((s) => s.dexSteps);
  const cfmSteps = useStudioStore((s) => s.cfmSteps);
  const stepFactor = useStudioStore((s) => s.stepFactor);
  const seed = useStudioStore((s) => s.seed);
  const batchCount = useStudioStore((s) => s.batchCount);
  const arpMs = useStudioStore((s) => s.arpMs);
  const busy = useStudioStore((s) => s.busy);
  const progressMsg = useStudioStore((s) => s.progressMsg);
  const progressPct = useStudioStore((s) => s.progressPct);
  const errorMsg = useStudioStore((s) => s.errorMsg);

  const selectPreset = useScoreStore((s) => s.selectPreset);
  const importFile = useScoreStore((s) => s.importFile);
  const setCfmSteps = useStudioStore((s) => s.setCfmSteps);
  const setStepFactor = useStudioStore((s) => s.setStepFactor);
  const setSeed = useStudioStore((s) => s.setSeed);
  const setBatchCount = useStudioStore((s) => s.setBatchCount);
  const setArpMs = useStudioStore((s) => s.setArpMs);
  const runFullPipeline = useStudioStore((s) => s.runFullPipeline);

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
  const { index } = useAlbumIndex(!ready && !originalFile);
  const playback = useScoreStore(s => s.albumPlayback);
  const album = playback?.albumId ? index?.byId.get(playback.albumId) : index?.byScore.get(selectedPresetId);
  const pending = loading && !score;
  const edition = pending && album?.tracks.flatMap(track => track.scores).find(s => s[0] === selectedPresetId);
  const pieceTitle = pending && cover < 0 ? (edition ? scoreTitle(edition, getLocale()) : '') : title;
  const composer = score?.composer ? <a className="composer-link" href={composerHref(score.composer)}>
    {artist}<ArrowUpRight size={14} aria-hidden/>
  </a> : pending ? album?.composer : artist;
  const byline = score?.sourceName && score.sourceUrl && score.license && score.licenseUrl ? (
    <span className="piece-credits">
      {composer}
      <a href={score.sourceUrl} title={label(score, 'transcriber') || undefined} target="_blank" rel="noreferrer">{score.sourceName}</a>
      <a href={score.licenseUrl} target="_blank" rel="noreferrer"
        title={score.license.startsWith('CC BY-NC') ? t('仅限非商业用途') : undefined}>{score.license}</a>
    </span>
  ) : composer;
  const pianoReady = useStudioStore(s => s.pianoReady);
  const autoPlay = useScoreStore(s => s.playOnReady);
  const pianoLoading = useStudioStore(s => s.pianoLoading);
  useEffect(() => {
    if (autoPlay && (failure || error || (ready && !pianoLoading && !pianoReady))) finishStart('score', 'error');
  }, [autoPlay, failure, error, ready, pianoLoading, pianoReady]);
  const cancel = autoPlay && <Button variant="outline" onClick={() => {
    cancelStart();
    useScoreStore.setState({ playOnReady: false, albumPlayback: undefined });
    history.back();
  }}>{t('取消加载')}</Button>;
  const tracks = useAlbumTracks(score?.id, ready, busy);
  const position = playback?.ids.indexOf(selectedPresetId) ?? -1;
  const queued = playback?.continuous && position >= 0
    ? playback.ids.length - position - 1 + Number(!!playback.daCapo) : 0;
  useEffect(() => {
    if (!ready || !queued || !playback) return;
    pianoPlayer.onScoreEnd = () => {
      const source = useScoreStore.getState();
      const returning = playback.daCapo && position === playback.ids.length - 1;
      const next = playback.ids[returning ? 0 : position + 1];
      const studio = useStudioStore.getState();
      if (next && source.albumPlayback === playback && !source.loading && !studio.busy && !studio.liveActive && currentPage() === 'editor'
        && source.selectedPresetId === selectedPresetId && studio.takes[0]?.id === session.id)
        void source.selectPreset(next, true, returning ? { ...playback, continuous: false, daCapo: false } : playback);
    };
    return () => { pianoPlayer.onScoreEnd = undefined; };
  }, [ready, queued, playback, position, selectedPresetId, session]);
  useEffect(() => {
    const source = useScoreStore.getState();
    if (!ready || !pianoReady || !source.playOnReady || source.selectedPresetId !== selectedPresetId
      || currentPage() !== 'editor') return;
    const start = source.startAtScoreTime === undefined ? 0 : pianoPlayer.getCurrentTime();
    useScoreStore.setState({playOnReady: false, startAtScoreTime: undefined});
    useStudioStore.getState().playFrom(start);
  }, [ready, pianoReady, selectedPresetId]);
  useEffect(() => {
    let canceled = false;
    opened(undefined);
    setKeyError(false);
    failed('');
    setReloadOnRetry(false);
    setCompileMsg('');
    setPreparing(undefined);
    setFallback(false);
    styleSwitchRef.current?.abort();
    styleSwitchRef.current = null;
    setSwitchingStyle(null);
    setSwitchingPct(undefined);
    setStyleError(false);
    const store = useStudioStore.getState;
    if (store().isPlaying && !store().busy && !store().liveActive) store().togglePlay();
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
    const prepared = previous ? Promise.resolve(previous.current.piece) : preparePiece(selectedPresetId, lyCode.trim(), importedScore, score?.url, (msg) => {
      if (!canceled) setCompileMsg(msg);
    });
    void prepared
      .then(async (piece) => {
        if (canceled) return;
        let performance: Performance | undefined = previous?.current.performance;
        const initialStyleId: RubatoStyleId = previous?.current.rubatoStyleId ?? store().rubatoStyleId;
        const initialCfgScale = store().rubatoCfgScale;
        if (!previous && isKeyboardScore(piece.scoreMidi)) {
          // Publish a single version. Neither a late model nor a previous
          // selection may replace the track under a listener mid-phrase.
          setPreparing({ controller, loadingPct: 0 });
          if (navigator.hardwareConcurrency >= 4) void piece.loadPages(compactScore()).catch(() => {});
          // Give slow downloads and long pieces time as long as they advance.
          const stalled = () => controller.abort();
          let timeout = window.setTimeout(stalled, 20000);
          try {
            performance = await performForListening(
              piece.scoreMidi, importedScore ? source : lyCode.trim(), importedScore,
              (done, total, loading) => {
                clearTimeout(timeout);
                timeout = window.setTimeout(stalled, 20000);
                if (canceled) return;
                const loadingPct = loading ? Math.round(100 * done / total) : undefined;
                setPreparing(prev => prev?.loadingPct === loadingPct ? prev : { controller, loadingPct });
              }, controller.signal, piece.performanceMarks, piece,
              { model: defaultModel, styleId: initialStyleId, cfgScale: initialCfgScale },
            );
          } catch {
            if (!canceled && controller.signal.reason !== 'original') setFallback(true);
          } finally {
            clearTimeout(timeout);
            if (!canceled) setPreparing(undefined);
          }
        }
        const original = previous?.original ?? {
          piece, source, importedScore, lyCode: lyCode.trim(), performance, rubatoStyleId: initialStyleId,
        };
        const identity = previous?.identity ?? await scoreIdentity(source, score?.id).catch(() => '');
        const selected = useScoreStore.getState();
        function stale() {
          const latest = useScoreStore.getState();
          return canceled || latest.loading || latest.selectedPresetId !== selectedPresetId ||
            latest.originalFile !== originalFile || currentPage() !== 'editor';
        }
        if (stale()) return;
        let shift: KeyChoice = previous ?? selected.requestedShift ?? rememberedShift(identity);
        let initial = previous?.current ?? original;
        if (!isKeyboardScore(piece.scoreMidi)) shift = { semitones: 0 };
        if (!previous && changedKey(shift)) {
          setCompileMsg(message('正在移调…'));
          try {
            initial = await transposeEdition(original, shift, engraving.signal);
          } catch {
            if (stale()) return;
            shift = { semitones: 0 };
            setKeyError(true);
          }
        }
        if (stale()) return;
        function install(current: Edition, { semitones, arrangement }: KeyChoice, startOpen = false) {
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
          if (stale() || before.takes[0]?.id !== id || before.busy || before.liveActive || before.exportingWav)
            throw Error('Score changed');
          // The interpretation and tempo map have not changed. Retain the exact
          // transport time, including repeats, even if playback advanced while engraving.
          const time = pianoPlayer.getCurrentTime();
          install(current, choice);
          setKeyError(false);
          store().selectTrack(before.activeTrack, time);
          if (before.isPlaying) store().playFrom(time);
        }
        function applyStyle(nextEdition: Edition, nextStyleId: RubatoStyleId) {
          const before = store();
          if (stale() || before.takes[0]?.id !== id || before.busy || before.liveActive || before.exportingWav)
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
          const nextTake = install(nextEdition, choice);
          const nextPerfTime = nextEdition.performance
            ? scoreToPerformanceTime(nextTake.restoredNotes)(curScoreTime)
            : curScoreTime;
          const clamped = Math.max(0, Math.min(nextPerfTime, nextTake.restoredDuration));
          store().selectTrack('final_restored', clamped);
          if (wasPlaying) store().playFrom(clamped);
        }
        const take = install(initial, shift, !!selected.openTranspose);
        if (positionKey) {
          try {
            const at = selected.startAtScoreTime ?? Number(localStorage.getItem(positionKey));
            if (at > 0 && at < store().scoreDuration - 0.2)
              store().seekTo(performance ? scoreToPerformanceTime(take.restoredNotes)(at) : at);
            localStorage.setItem('pianora.lastPiece', JSON.stringify({ id: score?.id, title }));
          } catch {}
          timer = window.setInterval(savePosition, 2500);
          window.addEventListener('pagehide', savePosition);
        }
        useRecords.getState().showStudio(() => {
          if (store().isPlaying) store().togglePlay();
        });
      })
      .catch((err) => {
        console.error('[pianora] failed to prepare score:', err);
        if (!canceled) {
          const text = err instanceof Error ? err.message : String(err ?? '');
          const isStaleChunk =
            /dynamically imported module|Importing a module script failed|Loading chunk|download failed:\s*404|\b404\b/i.test(
              text,
            );
          const isNetwork =
            isStaleChunk || /Failed to fetch|NetworkError|Load failed/i.test(text);
          setReloadOnRetry(isStaleChunk);
          failed(
            store().busy || store().liveActive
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
  }, [selectedPresetId, lyCode, importedScore, originalFile, loading, error, attempt]);
  useEffect(() => {
    if (ready) useStudioStore.setState({ performanceTitle: title });
  }, [title, ready]);
  useEffect(() => {
    if (!ready || !listeningTake?.scoreBytes || listeningTake.model !== 'rubato') return;
    let idle = 0;
    const timer = window.setTimeout(() => {
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(() => void prewarmRubatoWorker());
      else void prewarmRubatoWorker();
    }, 900);
    return () => {
      clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [ready, listeningTake?.id]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file && !busy) await importFile(file);
  };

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
    if (st.busy || st.liveActive || st.exportingWav) return;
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

  const trial = useGuestAllowance('render',publishableKey);
  const canGenerate = !busy && !loading && !error && (Boolean(importedScore) || Boolean(lyCode.trim()));
  const generate = (
    <Button
      id="renderBtn"
      title={trial.hint}
      variant="ghost"
      aria-label={busy ? t('正在生成演奏…') + ' ' + Math.round(progressPct) + '%' : t('生成演奏')}
      disabled={!canGenerate || !ready}
      onClick={async () => {
        if (!trial.allow()) return;
        await runFullPipeline();
        if (!useStudioStore.getState().errorMsg) onGenerated();
      }}
    >
      <Sparkles aria-hidden className={busy ? 'spin' : ''} />
      <span>{busy ? Math.round(progressPct) + '%' : t('生成演奏')}</span>
    </Button>
  );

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
      {trial.gate}
      {ready ? (
        <TooltipProvider>
          {keyError && <p role="alert">{t('无法应用这次移调，已打开原谱。')}</p>}
          {fallback && <div className="listening-fallback" role="status">
            {t('{0} 暂不可用，已切换到原谱。', modelNames[defaultModel])}
            <Button variant="ghost" size="sm" onClick={() => {
              useScoreStore.setState({ transposition: undefined, requestedShift: { semitones: session.state.semitones, arrangement: session.state.arrangement } });
              retry(n => n + 1);
            }}>{t('重试')}</Button>
          </div>}
          <MusicDesk
            key={selectedPresetId}
            transpose={isKeyboardScore(session.state.original.piece.scoreMidi) ? { ...session, score, publishableKey } : undefined}
            title={title}
            scoreTitle={score?.title}
            artist={byline}
            tracks={tracks}
            album={score && <AlbumLinks scores={[score.id]} albumId={playback?.albumId}/>}
            queue={queued > 0 && playback && <Button size="sm" variant="ghost" className="cancel-queue"
              onClick={() => useScoreStore.setState({albumPlayback: {...playback, continuous: false}})}>
              {t('取消连播 · 余 {0} 首', queued)}
            </Button>}
            cover={cover >= 0 ? cover : 4}
            actions={score ? <FavoriteButton score={score} /> : null}
            footer={
              <>
                {generate}
                <Button asChild variant="ghost">
                  <a href="/studio">
                    <SlidersHorizontal aria-hidden />
                    <span>{t('演奏室')}</span>
                  </a>
                </Button>
              </>
            }
          />
          {listeningTake?.scoreBytes && listeningTake.model === 'rubato' && (
            <RubatoStylePicker
              idPrefix="listening-rubato"
              variant="strip"
              value={listeningTake.rubatoStyleId ?? rubatoStyleId}
              onChange={(styleId) => void handleListeningStyleChange(styleId)}
              disabled={busy}
              switchingStyleId={switchingStyle}
              switchingPct={switchingPct}
              error={styleError}
              onRetry={() => void handleListeningStyleChange(rubatoStyleId)}
              suggestPop={suggestPopRubatoStyle(title, typeof artist === 'string' ? artist : '')}
            />
          )}
          {!pianoReady && cancel}
          <PlayerBar title={title} transposition={session.state} />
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
                    selectedPresetId === 'custom' ? 'short_etude' : selectedPresetId,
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
            <PieceHeading artwork={album && albumArt(album, selectedPresetId)} cover={cover >= 0 ? cover : 4}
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
            {album && <div className="piece-album"><AlbumLinks scores={[selectedPresetId]} albumId={playback?.albumId}/></div>}
            <div className="preparing-actions">
              {cancel}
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
      {busy && (
        <div className="generate-status">
          <div id="progressMsg">
            {t('正在生成演奏…')} {Math.round(progressPct)}%
          </div>
          <Progress value={Math.max(0, Math.min(100, progressPct))} />
          {model !== 'pianoflow' && (
            <Button variant="outline" onClick={() => useStudioStore.getState().cancelGeneration()}>
              {t('取消生成')}
            </Button>
          )}
        </div>
      )}
      {errorMsg && (
        <Alert variant="destructive" id="errBox">
          <AlertCircle />
          <AlertDescription>{display(errorMsg)}</AlertDescription>
        </Alert>
      )}
      <div className="piece-details">
        <details className="disclosure advanced">
          <summary>{t('高级演奏设置')}</summary>
          <div className="advanced-settings">
            <div className="field">
              <Label htmlFor="performanceModel">{t('演奏模型')}</Label>
              <Select
                id="performanceModel"
                wrapperClassName="w-full"
                disabled={busy}
                value={model}
                onValueChange={(value) =>
                  useStudioStore.getState().setModel(value as keyof typeof modelNames)
                }
              >
                {Object.entries(modelNames).map(([id, name]) => (
                  <SelectOption key={id} value={id}>
                    {name}
                  </SelectOption>
                ))}
              </Select>
              {model !== 'pianoflow' && (
                <small className="muted">
                  {t('首次下载约 {0} MiB', modelDownloadMiB[model])}
                </small>
              )}
            </div>

            <div className="param-grid">
              {model === 'dexter' && (
                <label className="field wide">
                  {t('扩散采样步数')}
                  <Select
                    wrapperClassName="w-full"
                    value={dexSteps}
                    onValueChange={(value) => useStudioStore.getState().setDexSteps(Number(value))}
                  >
                    <SelectOption value={32}>32 · DDIM</SelectOption>
                    <SelectOption value={999}>999 · DDPM</SelectOption>
                  </Select>
                </label>
              )}
              {model === 'pianoflow' && (
                <>
                  <div className="field wide">
                    <label htmlFor="cfmSteps" className="field-row">
                      <span>{t('Flow Matching 步数')}</span>
                      <output>{cfmSteps}</output>
                    </label>
                    <Slider
                      min={4}
                      max={20}
                      step={1}
                      id="cfmSteps"
                      value={cfmSteps}
                      onChange={(e) => setCfmSteps(Number(e.target.value))}
                    />
                  </div>
                  <div className="field wide">
                    <label htmlFor="stepFactor" className="field-row">
                      <span>{t('演绎自由度')}</span>
                      <output>{stepFactor.toFixed(2)}</output>
                    </label>
                    <Slider
                      min={0.5}
                      max={1.0}
                      step={0.05}
                      id="stepFactor"
                      value={stepFactor}
                      onChange={(e) => setStepFactor(Number(e.target.value))}
                    />
                  </div>
                </>
              )}
              <div className="field">
                <Label htmlFor="seed">{t('随机种子')}</Label>
                <Input
                  type="number"
                  id="seed"
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value) || 42)}
                />
              </div>
              <div className="field">
                <Label htmlFor="batchCount">{t('生成版本数')}</Label>
                <Select
                  id="batchCount"
                  wrapperClassName="w-full"
                  value={batchCount}
                  onValueChange={(value) => setBatchCount(Number(value))}
                >
                  <SelectOption value={1}>{t('1 版')}</SelectOption>
                  <SelectOption value={2}>{t('2 版')}</SelectOption>
                  <SelectOption value={4}>{t('4 版')}</SelectOption>
                  <SelectOption value={6}>{t('6 版')}</SelectOption>
                  <SelectOption value={8}>{t('8 版')}</SelectOption>
                </Select>
              </div>
              <div className="field wide">
                <label htmlFor="arpMs" className="field-row">
                  <span>{t('琶音滚奏时长')}</span>
                  <output>{arpMs} ms</output>
                </label>
                <Slider
                  min={100}
                  max={400}
                  step={10}
                  id="arpMs"
                  value={arpMs}
                  onChange={(e) => setArpMs(Number(e.target.value))}
                />
              </div>
            </div>

            {model === 'rubato' && (
              <RubatoStylePicker
                idPrefix="advanced-rubato"
                variant="panel"
                value={rubatoStyleId}
                onChange={(styleId) => void handleListeningStyleChange(styleId)}
                disabled={busy}
                switchingStyleId={switchingStyle}
                switchingPct={switchingPct}
                showIntensity
                cfgScale={rubatoCfgScale}
                onCfgScaleChange={setRubatoCfgScale}
              />
            )}
            {supportsLiveInterpretation(model) && <VirtuosoStyle />}
            {busy && progressMsg && <p>{display(progressMsg)}</p>}
          </div>
        </details>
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
            <label className={buttonVariants({ variant: 'outline' })}>
              <FileUp />
              {t('导入乐谱')}
              <input
                disabled={busy}
                id="fileInput"
                type="file"
                accept=".ly,.txt,.mid,.midi,.musicxml,.xml,.mxl"
                className="sr-only"
                onChange={handleFileUpload}
              />
            </label>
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
            <SaveControl
              publishableKey={publishableKey}
              intent="editor"
              source={originalFile ?? lyCode}
              disabled={!canGenerate}
            />
          )}
        </details>
      </div>
    </div>
  );
}
