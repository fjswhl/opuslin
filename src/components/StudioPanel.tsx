import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Popover } from 'radix-ui';
import {
  ArrowLeft,
  AudioWaveform,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Disc3,
  Download,
  Ellipsis,
  Expand,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  Shrink,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { getCachedSocialArtwork } from '../engine/audioCache';
import { pianoPlayer } from '../engine/instances';
import { ensureLivePlaybackBridge } from '../engine/livePlaybackBridge';
import { composerName, label } from '../engine/presets';
import { measureGrid, type MeasureTime } from '../engine/scoreStructure';
import { display, showsLocalizedComposer, t, useLocale, type MessageKey } from '../i18n';
import { currentPage, editorHref, isPublicScoreId, sharedTake, standRoute } from '../navigation';
import { GrandPianoStage, lazyWithRecovery, PianoRoll } from '../routes';
import { recordSheet } from '../store/localRecords';
import { usePlaybackStore } from '../store/playbackStore';
import { albums } from '../store/recordPlayer';
import { useScoreStore } from '../store/useScoreStore';
import { fmtTime, useStudioStore } from '../store/useStudioStore';
import { FollowScorePanel } from './FollowScorePanel';
import { useGuestAllowance } from './GuestAllowance';
import { HarmonyReadout, useHarmony } from './HarmonyAnalysis';
import { GenerationRecord, TakeRail, TrackSwitch } from './PipelineHeader';
const RubatoStylePicker = lazyWithRecovery(() =>
  import('./RubatoStylePicker').then((m) => ({ default: m.RubatoStylePicker })),
);
const SaveControl = lazy(() => import('./SaveControl').then((m) => ({ default: m.SaveControl })));
import { SoundPanel } from './TransportBar';
import { BarTurnControl } from './music/BarTurnControl';
import { PlaybackKeyboard } from './music/PlaybackKeyboard';
import { StandLink } from './music/StandLink';
import { useReaderFullscreen } from './music/useReaderFullscreen';
import { Jacket } from './records/Artwork';
const SaveRecord = lazy(() =>
  import('./records/SaveRecord').then((m) => ({ default: m.SaveRecord })),
);
import { useScoreArtwork } from './repertoire/albumLookup';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { LoadingStatus } from './ui/loading-status';
import { Progress } from './ui/progress';
import { Select, SelectOption } from './ui/select';
import { Slider } from './ui/slider';
import { TooltipProvider } from './ui/tooltip';

const SheetMusicPanel = lazyWithRecovery(() =>
  import('./SheetMusicPanel').then((module) => ({ default: module.SheetMusicPanel })),
);
const VirtuosoStyle = lazyWithRecovery(() =>
  import('./VirtuosoStyle').then((module) => ({ default: module.VirtuosoStyle })),
);

type StageView = 'follow' | 'split' | 'sheet' | 'roll' | 'grand';

export function StudioPanel({ publishableKey }: { publishableKey: string | null }) {
  const locale = useLocale();
  const pieceId = useStudioStore((s) => s.pieceId);
  const returnOrigin = useStudioStore((s) => s.returnOrigin);
  const artwork = useScoreArtwork(pieceId);
  const cover = albums.findIndex((a) => a.score === pieceId);
  const takes = useStudioStore((s) => s.takes);
  const activeTakeId = useStudioStore((s) => s.activeTakeId);
  const activeTake = takes.find((item) => item.id === activeTakeId) ?? takes[0];
  const playing = useStudioStore((s) => s.isPlaying);
  const [stageView, setStageView] = useState<StageView>('follow');
  const [focusScore, setFocusScore] = useState(false);
  const [showHarmony, setShowHarmony] = useState(true);
  const [degrees, setDegrees] = useState(false);
  const [labOpen, setLabOpen] = useState(false);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [mobileActionsOpen, setMobileActionsOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [localSaveOpen, setLocalSaveOpen] = useState(false);
  const labRef = useRef<HTMLDetailsElement>(null);

  const harmony = useHarmony(showHarmony);
  const hasVirtuosoTake = Boolean(activeTake?.virtuoso);
  const title = useStudioStore((s) => s.performanceTitle);
  const studioArtist = useStudioStore((s) => s.performanceArtist);
  const studioAlbum = useStudioStore((s) => s.performanceAlbum);
  const selectedPreset = useScoreStore((s) => (s.selectedPreset?.id === pieceId ? s.selectedPreset : null));
  const savedMidi = takes[0]?.model === 'midi';
  const takeCount = takes.length;
  const missingOriginal = useStudioStore(
    (s) => s.takes[0]?.model === 'midi' && !s.savedNotation && !s.suppressMissingOriginal,
  );
  const midiNotation = useStudioStore((s) => s.midiNotation);
  const autoShowSheet = useStudioStore((s) => s.autoShowSheet);
  const isMultiInstrument = useStudioStore((s) => s.isMultiInstrument);
  const score = useStudioStore((s) => s.scoreMidi);
  const [requestedScore, setRequestedScore] = useState<typeof score>(null);
  const busy = useStudioStore((s) => s.busy);
  const exportingWav = useStudioStore((s) => s.exportingWav);
  const progress = useStudioStore((s) => s.progressMsg);
  const progressPct = useStudioStore((s) => s.progressPct);
  const error = useStudioStore((s) => s.errorMsg);
  const pianoStatus = useStudioStore((s) => s.pianoStatus);
  const rubatoStyleId = useStudioStore((s) => s.rubatoStyleId);
  const rubatoCfgScale = useStudioStore((s) => s.rubatoCfgScale);
  const setRubatoStyleId = useStudioStore((s) => s.setRubatoStyleId);
  const setRubatoCfgScale = useStudioStore((s) => s.setRubatoCfgScale);
  const seed = useStudioStore((s) => s.seed);
  const batchCount = useStudioStore((s) => s.batchCount);
  const arpMs = useStudioStore((s) => s.arpMs);
  const setSeed = useStudioStore((s) => s.setSeed);
  const setBatchCount = useStudioStore((s) => s.setBatchCount);
  const setArpMs = useStudioStore((s) => s.setArpMs);
  const runFullPipeline = useStudioStore((s) => s.runFullPipeline);
  const downloadMidi = useStudioStore((s) => s.downloadMidi);
  const exportWav = useStudioStore((s) => s.exportWav);
  const trial = useGuestAllowance('render', publishableKey);
  const hasSource = useScoreStore(
    (s) => Boolean(s.importedScore) || Boolean(s.lyCode.trim()),
  );
  const canGenerate = useScoreStore(
    (s) => !busy && !s.loading && !s.error && (Boolean(s.importedScore) || Boolean(s.lyCode.trim())),
  );
  const source = useStudioStore((s) => s.performanceSource);
  const performanceBars = useStudioStore((s) => s.totalBars);
  const writtenBars = useScoreStore((s) =>
    source && (s.transposition?.current.source ?? s.originalFile) === source && s.importedScore?.kind === 'musicxml'
      ? s.importedScore.barCount
      : undefined,
  );
  const track = useStudioStore((s) => s.activeTrack);
  const activeData = useStudioStore.getState().getActiveTrackData();
  const { notes, duration } = activeData;

  useEffect(() => {
    ensureLivePlaybackBridge();
    if (standRoute() || currentPage() !== 'studio') return;
    const pb = usePlaybackStore.getState();
    if (pb.backend === 'cache') {
      pb.promoteToLive('studio', { useCachedPerformanceMidi: true });
    }
  }, []);

  useEffect(() => {
    if (standRoute() || currentPage() !== 'studio') return;
    const pb = usePlaybackStore.getState();
    const studioState = useStudioStore.getState();
    const resolvedScoreId = pieceId || sharedTake(location.pathname) || 'studio';
    // Avoid clobbering an in-flight cache->live promotion for a different piece before it installs.
    if (
      pb.backend === 'live' &&
      pb.waiting &&
      pb.activePiece &&
      pb.activePiece.scoreId !== resolvedScoreId
    ) {
      return;
    }
    const promotingLive = pb.backend === 'live' && pb.playing && pb.waiting;
    const effectivePlaying = playing || promotingLive;
    const effectiveWaiting =
      studioState.pianoLoading ||
      (busy && !studioState.streamingReady) ||
      (pb.backend === 'live' && pb.waiting && !playing);
    const resolvedTitle = display(title) || t('演奏室');
    const cached = cover >= 0 ? albums[cover] : undefined;
    const resolvedArtist =
      display(studioArtist) ||
      (cached
        ? showsLocalizedComposer(locale)
          ? t(cached.composer as MessageKey)
          : cached.artist
        : selectedPreset
          ? label(selectedPreset, 'credit') || composerName(selectedPreset.composer)
          : isMultiInstrument
            ? t('多乐器合奏')
            : t('钢琴独奏'));
    const resolvedAlbum = display(studioAlbum) || t('演奏室');
    const preservesQueue = Boolean(
      pb.queue &&
      (pb.queue.ids.includes(resolvedScoreId) || pb.activePiece?.scoreId === resolvedScoreId),
    );
    const resolvedHref = isPublicScoreId(pieceId)
      ? editorHref(pieceId)
      : location.pathname + location.search;
    pb.syncActiveSession({
      piece: {
        scoreId: resolvedScoreId,
        title: resolvedTitle,
        titleEn: cached?.titleEn ?? selectedPreset?.displayNameEn ?? selectedPreset?.nameEn,
        artist: resolvedArtist,
        artistEn: cached?.artist ?? selectedPreset?.creditEn ?? selectedPreset?.composer,
        albumTitle: resolvedAlbum,
        albumId: artwork?.albumId,
        artworkUrl: pieceId ? getCachedSocialArtwork(pieceId) : undefined,
        coverIndex: cover >= 0 ? cover : undefined,
        href: resolvedHref,
        source: pieceId ? 'studio' : 'imported',
      },
      backend: 'live',
      duration,
      queue: preservesQueue ? undefined : null,
      playing: effectivePlaying,
      waiting: effectiveWaiting,
      activateMediaSession: effectivePlaying,
    });
  }, [locale, title, studioArtist, studioAlbum, pieceId, cover, selectedPreset, isMultiInstrument, artwork?.albumId, duration, playing, busy]);
  const strikes =
    track === 'score' || !activeTake?.midi
      ? notes
      : activeTake.midi.restored;
  const clock = track === 'final_restored' && activeTake?.scoreClock ? activeTake.scoreClock : notes;

  const [layout, setLayout] = useState<{ clock: typeof clock; bars: MeasureTime[] }>();
  const receive = useMemo(() => (bars: MeasureTime[]) => setLayout({ clock, bars }), [clock]);
  const bars = useMemo(
    () => (score ? measureGrid(score, clock, duration, layout?.clock === clock ? layout.bars : undefined) : []),
    [score, clock, duration, layout],
  );
  const {
    expanded,
    toggle: toggleFullscreen,
    trigger: fullscreenTrigger,
    exitTrigger: fullscreenExitTrigger,
  } = useReaderFullscreen();
  const count = bars.length;
  const getPianoTime = useCallback(() => pianoPlayer.getCurrentTime(), []);
  const seekPiano = useCallback((time: number) => useStudioStore.getState().seekTo(time), []);
  const subscribePiano = useCallback((listener: () => void) => pianoPlayer.subscribeClock(listener), []);

  function openLab() {
    setLabOpen(true);
    requestAnimationFrame(() => {
      labRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const showStageView = (next: StageView) => {
    if (next === 'sheet' && midiNotation) setRequestedScore(score);
    setStageView(next);
  };

  const backHref =
    returnOrigin === 'records'
      ? '/records'
      : returnOrigin === 'transcribe'
        ? '/transcribe'
        : isPublicScoreId(pieceId)
          ? editorHref(pieceId)
          : hasSource
            ? '/editor'
            : '/browse';
  const backLabel =
    returnOrigin === 'records'
      ? t('返回我的音乐')
      : returnOrigin === 'transcribe'
        ? t('返回听音扒谱')
        : hasSource || isPublicScoreId(pieceId)
          ? t('返回播放页')
          : t('浏览曲库');
  const displayBars = writtenBars ?? performanceBars;
  const showFollowBook = (stageView === 'follow' || stageView === 'split') && Boolean(score);
  const canSaveLocal = !busy;
  const showTrackSwitch = !savedMidi && !activeTake?.finalMidi;
  const showHarmonyControls = stageView !== 'roll' && stageView !== 'grand';
  const hasMobileTools = showTrackSwitch || showHarmonyControls || !busy;
  const hasStageSubbar = !savedMidi || showHarmonyControls || (showFollowBook && count > 0);

  return (
    <TooltipProvider delayDuration={300}>
      <section className="studio-session studio-v2">
        <header className="studio-topbar">
          <div className="studio-topbar-id">
            <Button asChild variant="outline" size="sm" className="studio-back">
              <a href={backHref} aria-label={backLabel}>
                <ArrowLeft aria-hidden />
                <span>{backLabel}</span>
              </a>
            </Button>
            <span className="studio-mini-cover" aria-hidden="true">
              <Jacket {...(artwork ?? { id: cover < 0 ? 4 : cover })} />
            </span>
            <div className="studio-title-group">
              <h1>{display(title)}</h1>
              <p>
                {isMultiInstrument ? t('多乐器合奏') : t('钢琴独奏')}
                {displayBars > 0 && <> · <span className="tn">{t('{0} 小节', displayBars)}</span></>}
                {' · '}
                <span className="tn">{fmtTime(duration)}</span>
              </p>
            </div>
          </div>

          <div className="studio-topbar-actions">
            <div className="studio-topbar-actions-desktop">
              {publishableKey ? (
                <Popover.Root open={saveMenuOpen} onOpenChange={setSaveMenuOpen}>
                  <Popover.Trigger asChild>
                    <Button variant="outline" size="sm" disabled={!canSaveLocal}>
                      <Bookmark aria-hidden />
                      <span>{t('保存')}</span>
                      <ChevronDown aria-hidden />
                    </Button>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Content className="studio-menu-popover" align="end" sideOffset={8} collisionPadding={12}>
                      <button
                        type="button"
                        className="row-link save-disc"
                        disabled={!canSaveLocal}
                        onClick={() => {
                          setSaveMenuOpen(false);
                          setLocalSaveOpen(true);
                        }}
                      >
                        <i><Disc3 /></i>
                        <span>
                          <b>{t('收进唱片架')}</b>
                          <small>{t('保存演奏和可用的谱面，仅保存在本机。')}</small>
                        </span>
                        <ChevronRight />
                      </button>
                      <div className="studio-menu-divider" />
                      <div className="studio-menu-cloud">
                        <Suspense fallback={null}>
                          <SaveControl
                            publishableKey={publishableKey}
                            intent="studio"
                            source={activeTakeId}
                            disabled={!canSaveLocal}
                          />
                        </Suspense>
                      </div>
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>
              ) : (
                <Suspense fallback={null}>
                  <SaveRecord
                    notation={() => recordSheet(useStudioStore.getState())}
                    pieceId={pieceId}
                    key={activeTakeId + track}
                    title={display(title)}
                    midi={() => useStudioStore.getState().activeMidi()}
                    disabled={!canSaveLocal}
                  />
                </Suspense>
              )}

              <Popover.Root open={exportMenuOpen} onOpenChange={setExportMenuOpen}>
                <Popover.Trigger asChild>
                  <Button
                    size="sm"
                    disabled={!score || busy || exportingWav}
                    aria-busy={exportingWav ? 'true' : undefined}
                  >
                    {exportingWav ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Download aria-hidden />}
                    <span>{exportingWav ? t('渲染中…') : t('导出')}</span>
                    {!exportingWav && <ChevronDown aria-hidden />}
                  </Button>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Content className="studio-menu-popover" align="end" sideOffset={8} collisionPadding={12}>
                    <button
                      id="exportWavBtn"
                      type="button"
                      className="row-link"
                      disabled={!score || exportingWav}
                      onClick={() => {
                        setExportMenuOpen(false);
                        void exportWav();
                      }}
                    >
                      <i><AudioWaveform /></i>
                      <span>
                        <b>{exportingWav ? t('渲染中…') : t('导出 WAV')}</b>
                        <small>{t('包含音色与厅堂混响')}</small>
                      </span>
                      <ChevronRight />
                    </button>
                    <button
                      id="dlMidiBtn"
                      type="button"
                      className="row-link"
                      disabled={!score}
                      onClick={() => {
                        setExportMenuOpen(false);
                        downloadMidi();
                      }}
                    >
                      <i><Download /></i>
                      <span>
                        <b>{t('下载 MIDI')}</b>
                        <small>{t('含踏板控制')}</small>
                      </span>
                      <ChevronRight />
                    </button>
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            </div>

            <div className="studio-mobile-overflow">
              <Popover.Root open={mobileActionsOpen} onOpenChange={setMobileActionsOpen}>
                <Popover.Trigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="studio-mobile-overflow-trigger"
                    aria-label={t('更多操作')}
                  >
                    <Ellipsis aria-hidden />
                  </Button>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Content className="studio-menu-popover" align="end" sideOffset={8} collisionPadding={12}>
                    <button
                      type="button"
                      className="row-link save-disc"
                      disabled={!canSaveLocal}
                      onClick={() => {
                        setMobileActionsOpen(false);
                        setLocalSaveOpen(true);
                      }}
                    >
                      <i><Disc3 /></i>
                      <span>
                        <b>{t('收进唱片架')}</b>
                        <small>{t('保存演奏和可用的谱面，仅保存在本机。')}</small>
                      </span>
                      <ChevronRight />
                    </button>
                    {publishableKey && (
                      <>
                        <div className="studio-menu-divider" />
                        <div className="studio-menu-cloud">
                          <Suspense fallback={null}>
                            <SaveControl
                              publishableKey={publishableKey}
                              intent="studio"
                              source={activeTakeId}
                              disabled={!canSaveLocal}
                            />
                          </Suspense>
                        </div>
                      </>
                    )}
                    <div className="studio-menu-divider" />
                    <button
                      type="button"
                      className="row-link"
                      disabled={!score || busy || exportingWav}
                      onClick={() => {
                        setMobileActionsOpen(false);
                        void exportWav();
                      }}
                    >
                      <i><AudioWaveform /></i>
                      <span>
                        <b>{exportingWav ? t('渲染中…') : t('导出 WAV')}</b>
                        <small>{t('包含音色与厅堂混响')}</small>
                      </span>
                      <ChevronRight />
                    </button>
                    <button
                      type="button"
                      className="row-link"
                      disabled={!score || busy}
                      onClick={() => {
                        setMobileActionsOpen(false);
                        downloadMidi();
                      }}
                    >
                      <i><Download /></i>
                      <span>
                        <b>{t('下载 MIDI')}</b>
                        <small>{t('含踏板控制')}</small>
                      </span>
                      <ChevronRight />
                    </button>
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            </div>
          </div>
        </header>

        {localSaveOpen && (
          <Suspense fallback={null}>
            <SaveRecord
              hideTrigger
              open={localSaveOpen}
              onOpenChange={setLocalSaveOpen}
              notation={() => recordSheet(useStudioStore.getState())}
              pieceId={pieceId}
              key={activeTakeId + track}
              title={display(title)}
              midi={() => useStudioStore.getState().activeMidi()}
              disabled={!canSaveLocal}
            />
          </Suspense>
        )}

        {takeCount > 1 && <TakeRail compact onMore={openLab} />}

        {missingOriginal && (
          <Alert variant="info" role="status" className="studio-notice">
            <AlertDescription>
              {t('这份旧演奏没有保存原谱。显示的谱面由演奏 MIDI 估算。')}
            </AlertDescription>
          </Alert>
        )}
        {busy && (
          <div role="status" className="studio-busy-banner">
            <span>{display(progress)}</span>
            <Progress
              value={Math.max(0, Math.min(100, progressPct))}
              aria-label={t('生成演奏进度')}
            />
          </div>
        )}
        {!busy && exportingWav && (
          <div role="status" className="studio-busy-banner">
            <span className="inline-flex items-center gap-2">
              <Loader2 size={14} className="animate-spin shrink-0" aria-hidden />
              <span>{t('正在渲染 WAV 音频，部分操作暂不可用…')}</span>
            </span>
          </div>
        )}
        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{display(error)}</AlertDescription>
          </Alert>
        )}

        <div className="studio-workspace" data-focus={focusScore ? 'true' : 'false'}>
          <div className="studio-stage">
            <div className="studio-stage-chrome">
              <div className="seg seg-sm studio-stage-tabs" role="group" aria-label={t('演奏工具')}>
                <button
                  type="button"
                  aria-pressed={stageView === 'follow'}
                  onClick={() => showStageView('follow')}
                >
                  {t('随奏谱')}
                </button>
                <button
                  type="button"
                  aria-pressed={stageView === 'split'}
                  onPointerEnter={() => void PianoRoll.preload()}
                  onClick={() => showStageView('split')}
                >
                  {t('分屏')}
                </button>
                <button
                  type="button"
                  aria-pressed={stageView === 'sheet'}
                  onClick={() => showStageView('sheet')}
                >
                  {t('查看谱面')}
                </button>
                <button
                  type="button"
                  aria-pressed={stageView === 'roll'}
                  onPointerEnter={() => void PianoRoll.preload()}
                  onClick={() => showStageView('roll')}
                >
                  {t('钢琴卷帘')}
                </button>
                <button
                  type="button"
                  aria-pressed={stageView === 'grand'}
                  onPointerEnter={() => void GrandPianoStage.preload()}
                  onClick={() => showStageView('grand')}
                >
                  {t('三角钢琴')}
                </button>
              </div>

              <div className="studio-stage-actions">
                <Button
                  variant="ghost"
                  size="sm"
                  className="studio-focus-toggle"
                  aria-pressed={focusScore}
                  onClick={() => setFocusScore((v) => !v)}
                >
                  {focusScore ? <PanelRightOpen aria-hidden /> : <PanelRightClose aria-hidden />}
                  <span>{focusScore ? t('退出专注') : t('专注研谱')}</span>
                </Button>

                {!busy && (
                  <span className="studio-desktop-stand">
                    <StandLink id={pieceId} mode="track" />
                  </span>
                )}

                {hasMobileTools && (
                  <div className="studio-mobile-tools">
                    <Popover.Root open={mobileToolsOpen} onOpenChange={setMobileToolsOpen}>
                      <Popover.Trigger asChild>
                        <Button
                          variant="surface"
                          size="sm"
                          className="studio-mobile-tools-trigger"
                          aria-label={t('工具')}
                        >
                          <SlidersHorizontal aria-hidden />
                          <span>{t('工具')}</span>
                        </Button>
                      </Popover.Trigger>
                      <Popover.Portal>
                        <Popover.Content
                          className="studio-menu-popover studio-tools-popover"
                          align="end"
                          sideOffset={8}
                          collisionPadding={12}
                        >
                          {showTrackSwitch && (
                            <div className="studio-tools-section">
                              <TrackSwitch />
                            </div>
                          )}
                          {showTrackSwitch && (showHarmonyControls || !busy) && (
                            <div className="studio-menu-divider" />
                          )}
                          {showHarmonyControls && (
                            <div className="studio-tools-checks">
                              <label>
                                <Checkbox checked={showHarmony} onChange={setShowHarmony} />
                                <span>{t('和声分析')}</span>
                              </label>
                              {showHarmony && (
                                <label>
                                  <Checkbox checked={degrees} onChange={setDegrees} />
                                  <span>{t('显示级数')}</span>
                                </label>
                              )}
                            </div>
                          )}
                          {showHarmonyControls && !busy && <div className="studio-menu-divider" />}
                          {!busy && (
                            <div className="studio-tools-stand">
                              <StandLink id={pieceId} mode="track" />
                            </div>
                          )}
                        </Popover.Content>
                      </Popover.Portal>
                    </Popover.Root>
                  </div>
                )}

                {showFollowBook && (
                  <Button
                    className="desk-expand"
                    ref={fullscreenTrigger}
                    size="icon"
                    variant="ghost"
                    aria-label={expanded ? t('退出全屏') : t('全屏看谱')}
                    title={expanded ? t('退出全屏') : t('全屏看谱')}
                    onClick={toggleFullscreen}
                  >
                    {expanded ? <Shrink /> : <Expand />}
                  </Button>
                )}
              </div>

              {hasStageSubbar && (
                <div className="studio-stage-subbar">
                  {!savedMidi && (
                    <div className="studio-desktop-track">
                      <TrackSwitch />
                    </div>
                  )}
                  <div className="studio-stage-tools">
                    {showHarmonyControls && (
                      <div className="studio-harmony-checks studio-desktop-harmony">
                        <label>
                          <Checkbox checked={showHarmony} onChange={setShowHarmony} />
                          <span>{t('和声分析')}</span>
                        </label>
                        {showHarmony && (
                          <label>
                            <Checkbox checked={degrees} onChange={setDegrees} />
                            <span>{t('显示级数')}</span>
                          </label>
                        )}
                      </div>
                    )}

                    {showFollowBook && count > 0 && (
                      <BarTurnControl
                        className="studio-page-turn"
                        bars={bars}
                        getTime={getPianoTime}
                        onSeek={seekPiano}
                        playing={playing}
                        subscribe={subscribePiano}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {showFollowBook && score ? (
              <div
                className="desk-reader studio-reader"
                data-expanded={expanded}
                data-keys={stageView === 'follow'}
                data-playing={playing}
                data-view={stageView === 'split' ? 'split' : 'score'}
              >
                {expanded && (
                  <div className="desk-header">
                    <h2>{display(title)}</h2>
                    {count > 0 && (
                      <BarTurnControl
                        bars={bars}
                        getTime={getPianoTime}
                        onSeek={seekPiano}
                        playing={playing}
                        subscribe={subscribePiano}
                      />
                    )}
                    <div className="desk-tools">
                      <Button
                        ref={fullscreenExitTrigger}
                        size="icon"
                        variant="ghost"
                        aria-label={t('退出全屏')}
                        onClick={toggleFullscreen}
                      >
                        <Shrink />
                      </Button>
                    </div>
                  </div>
                )}
                <div className="score-stage">
                  {stageView === 'split' && (
                    <Suspense fallback={<div className="desk-roll-wait desk-roll-wait-split" role="status">{t('正在准备钢琴瀑布…')}</div>}>
                      <PianoRoll
                        midi={score}
                        notes={strikes}
                        clock={getPianoTime}
                        playing={playing}
                        subscribe={subscribePiano}
                        showCues={false}
                        className="desk-roll desk-roll-split"
                      />
                    </Suspense>
                  )}
                  <div className="score-book">
                    <div className="score-binding" aria-hidden="true" />
                    <div className="score-ribbon" aria-hidden="true" />
                    <div className="score-book-heading" aria-hidden="true">
                      <span className="score-book-caption">
                        <span className="score-book-title">{display(title)}</span>
                        {track !== 'score' && !savedMidi && (
                          <small className="pencil-legend">
                            <i />
                            {t('红笔：AI 相对原谱的快慢处理')}
                          </small>
                        )}
                      </span>
                    </div>
                    <div>
                      {midiNotation && !autoShowSheet && requestedScore !== score ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="mb-3"
                          onClick={() => setRequestedScore(score)}
                        >
                          {t('显示 MIDI 随奏谱')}
                        </Button>
                      ) : (
                        <FollowScorePanel harmony={harmony} degrees={degrees} onTimeline={receive} />
                      )}
                    </div>
                    {showHarmony && (
                      <div className="studio-harmony-foot">
                        <HarmonyReadout harmony={harmony} degrees={degrees} />
                      </div>
                    )}
                  </div>
                  {stageView === 'follow' && <PlaybackKeyboard midi={score} notes={strikes} />}
                </div>
              </div>
            ) : stageView === 'sheet' ? (
              <Suspense fallback={<LoadingStatus className="muted">{t('正在准备五线谱…')}</LoadingStatus>}>
                <SheetMusicPanel
                  harmony={harmony}
                  degrees={degrees}
                  tools={showHarmony ? <HarmonyReadout harmony={harmony} degrees={degrees} /> : undefined}
                />
              </Suspense>
            ) : stageView === 'grand' ? (
              <Card asChild className="roll-card">
                <section>
                  <Suspense fallback={<div className="desk-roll-wait" role="status">{t('正在准备 3D 施坦威钢琴…')}</div>}>
                    <GrandPianoStage onFallbackView={() => showStageView('follow')} />
                  </Suspense>
                  <GenerationRecord />
                </section>
              </Card>
            ) : (
              <Card asChild className="roll-card">
                <section>
                  <Suspense fallback={<LoadingStatus className="muted">{t('正在加载…')}</LoadingStatus>}>
                    <PianoRoll />
                  </Suspense>
                  <GenerationRecord />
                </section>
              </Card>
            )}
          </div>

          {!focusScore && (
            <div className="studio-console">
              <SoundPanel pianoStatus={display(pianoStatus)} compact showExport={false} />
              {hasVirtuosoTake ? (
                <Suspense fallback={null}>
                  <VirtuosoStyle key={activeTakeId} live compact />
                </Suspense>
              ) : (
                <Card asChild className="studio-expr-card">
                  <section>
                    <h2>{t('演绎微调')}</h2>
                    <p>{t('当前为已录制的 MIDI 演奏，可调整上方音色与声场实时试听。')}</p>
                    {hasSource && (
                      <Button variant="outline" size="sm" onClick={openLab}>
                        <Sparkles aria-hidden />
                        {t('重新演绎')}
                      </Button>
                    )}
                  </section>
                </Card>
              )}
            </div>
          )}
        </div>

        {hasSource && (
          <details
            ref={labRef}
            className="disclosure studio-advanced"
            open={labOpen}
            onToggle={(e) => setLabOpen(e.currentTarget.open)}
          >
            <summary>{t('重新生成演奏')}</summary>
            {trial.gate}
            <div className="advanced-settings">
              <div className="param-grid">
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

              <details className="disclosure">
                <summary>{t('技术参数')}</summary>
                <div className="param-grid">
                  <div className="field">
                    <Label htmlFor="seed">{t('变体编号')}</Label>
                    <Input
                      type="number"
                      id="seed"
                      value={seed}
                      onChange={(e) => setSeed(Number(e.target.value) || 42)}
                    />
                  </div>
                </div>
              </details>

              <Suspense fallback={null}>
                <RubatoStylePicker
                  idPrefix="studio-advanced-rubato"
                  variant="panel"
                  value={rubatoStyleId}
                  onChange={setRubatoStyleId}
                  disabled={busy}
                  showIntensity
                  cfgScale={rubatoCfgScale}
                  onCfgScaleChange={setRubatoCfgScale}
                />
                <VirtuosoStyle />
              </Suspense>
              <div className="studio-generate-row">
                <Button
                  id="renderBtn"
                  title={trial.hint}
                  disabled={!canGenerate}
                  onClick={async () => {
                    if (!trial.allow()) return;
                    await runFullPipeline();
                  }}
                >
                  <Sparkles aria-hidden className={busy ? 'spin' : ''} />
                  <span>{busy ? `${t('正在生成演奏…')} ${Math.round(progressPct)}%` : t('生成演奏')}</span>
                </Button>
                {busy && (
                  <Button variant="outline" onClick={() => useStudioStore.getState().cancelGeneration()}>
                    {t('取消生成')}
                  </Button>
                )}
              </div>
              {busy && (
                <Progress
                  value={Math.max(0, Math.min(100, progressPct))}
                  aria-label={t('生成演奏进度')}
                />
              )}
            </div>
          </details>
        )}
      </section>
    </TooltipProvider>
  );
}
