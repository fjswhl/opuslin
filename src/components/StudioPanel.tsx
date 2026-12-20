import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Popover } from 'radix-ui';
import {
  ArrowLeft,
  AudioWaveform,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Download,
  Expand,
  PanelRightClose,
  PanelRightOpen,
  Shrink,
  Sparkles,
} from 'lucide-react';
import { atTime } from '../engine/followScore';
import { pianoPlayer } from '../engine/instances';
import { measureGrid, type MeasureTime } from '../engine/scoreStructure';
import {
  modelDownloadMiB,
  modelNames,
  supportsLiveInterpretation,
} from '../engine/performance/types';
import { display, t } from '../i18n';
import { editorHref, isPublicScoreId } from '../navigation';
import { Unavailable } from '../routes';
import { recordSheet } from '../store/localRecords';
import { albums, useRecords } from '../store/recordPlayer';
import { useScoreStore } from '../store/useScoreStore';
import { fmtTime, useStudioStore } from '../store/useStudioStore';
import { FollowScorePanel } from './FollowScorePanel';
import { useGuestAllowance } from './GuestAllowance';
import { HarmonyReadout, useHarmony } from './HarmonyAnalysis';
import { GenerationRecord, TakeRail, TrackSwitch } from './PipelineHeader';
import { RubatoStylePicker } from './RubatoStylePicker';
import { SaveControl } from './SaveControl';
import { SoundPanel } from './TransportBar';
import { VirtuosoStyle } from './VirtuosoStyle';
import { PlaybackKeyboard } from './music/PlaybackKeyboard';
import { StandLink } from './music/StandLink';
import { useReaderFullscreen } from './music/useReaderFullscreen';
import { Jacket } from './records/Artwork';
import { SaveRecord } from './records/SaveRecord';
import { useScoreArtwork } from './repertoire/albumIndex';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Progress } from './ui/progress';
import { Select, SelectOption } from './ui/select';
import { Slider } from './ui/slider';
import { TooltipProvider } from './ui/tooltip';

const WorkbenchPanel = lazy(() =>
  import('./WorkbenchPanel').then(
    (module) => ({ default: module.WorkbenchPanel }),
    () => ({ default: Unavailable }),
  ),
);
const SheetMusicPanel = lazy(() =>
  import('./SheetMusicPanel').then(
    (module) => ({ default: module.SheetMusicPanel }),
    () => ({ default: Unavailable }),
  ),
);
const PianoRollCanvas = lazy(() =>
  import('./PianoRollCanvas').then(
    (module) => ({ default: module.PianoRollCanvas }),
    () => ({ default: Unavailable }),
  ),
);
const LiveConductorControls = lazy(() =>
  import('./LiveConductorControls').then(
    (module) => ({ default: module.LiveConductorControls }),
    () => ({ default: Unavailable }),
  ),
);

type StageView = 'follow' | 'sheet' | 'roll';

export function StudioPanel({ publishableKey }: { publishableKey: string | null }) {
  useEffect(() => {
    useRecords.getState().showStudio(() => {
      const player = useStudioStore.getState();
      if (player.liveActive) player.stopPlayback();
      else if (player.isPlaying) player.togglePlay();
    });
  }, []);

  const pieceId = useStudioStore((s) => s.pieceId);
  const artwork = useScoreArtwork(pieceId);
  const cover = albums.findIndex((a) => a.score === pieceId);
  const takes = useStudioStore((s) => s.takes);
  const activeTakeId = useStudioStore((s) => s.activeTakeId);
  const activeTake = takes.find((item) => item.id === activeTakeId) ?? takes[0];
  const live = useStudioStore((s) => s.liveActive);
  const playing = useStudioStore((s) => s.isPlaying);
  const [stageView, setStageView] = useState<StageView>('follow');
  const [focusScore, setFocusScore] = useState(false);
  const [showHarmony, setShowHarmony] = useState(true);
  const [degrees, setDegrees] = useState(false);
  const [labOpen, setLabOpen] = useState(false);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [localSaveOpen, setLocalSaveOpen] = useState(false);
  const labRef = useRef<HTMLDetailsElement>(null);

  const harmony = useHarmony(showHarmony && !live);
  const hasFlowTake = activeTake?.model === 'pianoflow';
  const hasVirtuosoTake = Boolean(activeTake?.virtuoso);
  const title = useStudioStore((s) => s.performanceTitle);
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
  const model = useStudioStore((s) => s.model);
  const rubatoStyleId = useStudioStore((s) => s.rubatoStyleId);
  const rubatoCfgScale = useStudioStore((s) => s.rubatoCfgScale);
  const setRubatoStyleId = useStudioStore((s) => s.setRubatoStyleId);
  const setRubatoCfgScale = useStudioStore((s) => s.setRubatoCfgScale);
  const dexSteps = useStudioStore((s) => s.dexSteps);
  const cfmSteps = useStudioStore((s) => s.cfmSteps);
  const stepFactor = useStudioStore((s) => s.stepFactor);
  const seed = useStudioStore((s) => s.seed);
  const batchCount = useStudioStore((s) => s.batchCount);
  const arpMs = useStudioStore((s) => s.arpMs);
  const setCfmSteps = useStudioStore((s) => s.setCfmSteps);
  const setStepFactor = useStudioStore((s) => s.setStepFactor);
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
  const strikes =
    track === 'score' || !activeTake?.midi
      ? notes
      : track === 'pianoflow_raw'
        ? activeTake.midi.raw
        : activeTake.midi.restored;
  const clock = track === 'final_restored' && activeTake?.scoreClock ? activeTake.scoreClock : notes;

  const [layout, setLayout] = useState<{ clock: typeof clock; bars: MeasureTime[] }>();
  const receive = useMemo(() => (bars: MeasureTime[]) => setLayout({ clock, bars }), [clock]);
  const bars = useMemo(
    () => (score ? measureGrid(score, clock, duration, layout?.clock === clock ? layout.bars : undefined) : []),
    [score, clock, duration, layout],
  );
  const [position, setPosition] = useState(0);
  const { expanded, toggle: toggleFullscreen, trigger: fullscreenTrigger } = useReaderFullscreen();
  const count = bars.length;
  const idx = count ? Math.min(count - 1, Math.max(0, position)) : 0;

  useEffect(() => {
    if (!count || stageView !== 'follow' || live) return;
    const update = () => setPosition(Math.max(0, atTime(bars, pianoPlayer.getCurrentTime())));
    update();
    const timer = window.setInterval(update, 130);
    return () => clearInterval(timer);
  }, [bars, count, stageView, live]);

  function stepBar(by: number) {
    const current = Math.max(0, atTime(bars, pianoPlayer.getCurrentTime()));
    const bar = bars[current + by];
    if (!bar) return;
    useStudioStore.getState().seekTo(bar.start);
    setPosition(current + by);
  }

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

  const backHref = isPublicScoreId(pieceId) ? editorHref(pieceId) : hasSource ? '/editor' : '/browse';
  const backLabel = hasSource || isPublicScoreId(pieceId) ? t('返回播放页') : t('浏览曲库');
  const displayBars = writtenBars ?? performanceBars;
  const effectiveView: StageView = live ? 'roll' : stageView;
  const showFollowBook = effectiveView === 'follow' && Boolean(score);
  const canSaveLocal = !busy && !live;

  return (
    <TooltipProvider delayDuration={300}>
      <section className="studio-session studio-v2">
        <header className="studio-topbar">
          <div className="studio-topbar-id">
            <Button asChild variant="outline" size="sm" className="studio-back">
              <a href={backHref}>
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
                      <SaveControl
                        publishableKey={publishableKey}
                        intent="studio"
                        source={activeTakeId}
                        disabled={!canSaveLocal}
                      />
                    </div>
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            ) : (
              <SaveRecord
                notation={() => recordSheet(useStudioStore.getState())}
                pieceId={pieceId}
                key={activeTakeId + track}
                title={display(title)}
                midi={() => useStudioStore.getState().activeMidi()}
                disabled={!canSaveLocal}
              />
            )}

            <Popover.Root open={exportMenuOpen} onOpenChange={setExportMenuOpen}>
              <Popover.Trigger asChild>
                <Button size="sm" disabled={!score || busy}>
                  <Download aria-hidden />
                  <span>{t('导出')}</span>
                  <ChevronDown aria-hidden />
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
        </header>

        {publishableKey && (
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
        )}

        {takeCount > 1 && <TakeRail compact onMore={openLab} />}

        {missingOriginal && (
          <p role="status" className="muted studio-notice">
            {t('这份旧演奏没有保存原谱。显示的谱面由演奏 MIDI 估算。')}
          </p>
        )}
        {busy && (
          <div role="status" className="studio-busy-banner">
            <span>{display(progress)}</span>
            <Progress value={Math.max(0, Math.min(100, progressPct))} />
          </div>
        )}
        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{display(error)}</AlertDescription>
          </Alert>
        )}

        <div className="studio-workspace" data-focus={focusScore ? 'true' : 'false'}>
          <div className="studio-stage">
            <div className="studio-stage-bar">
              <div className="seg seg-sm studio-stage-tabs" role="group" aria-label={t('演奏工具')}>
                {!live && (
                  <button
                    type="button"
                    aria-pressed={effectiveView === 'follow'}
                    onClick={() => showStageView('follow')}
                  >
                    {t('随奏谱')}
                  </button>
                )}
                <button
                  type="button"
                  aria-pressed={effectiveView === 'sheet'}
                  onClick={() => showStageView('sheet')}
                >
                  {t('查看谱面')}
                </button>
                <button
                  type="button"
                  aria-pressed={effectiveView === 'roll'}
                  onClick={() => showStageView('roll')}
                >
                  {t('钢琴卷帘')}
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

                {!busy && !live && <StandLink id={pieceId} mode="track" />}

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
            </div>

            {(!savedMidi || (effectiveView !== 'roll' && !live) || (showFollowBook && count > 0)) && (
              <div className="studio-stage-subbar">
                {!savedMidi && <TrackSwitch />}
                <div className="studio-stage-tools">
                  {effectiveView !== 'roll' && !live && (
                    <div className="studio-harmony-checks">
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
                    <div className="page-turn studio-page-turn">
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={idx <= 0}
                        aria-label={t('上一小节')}
                        onClick={() => stepBar(-1)}
                      >
                        <ChevronLeft />
                      </Button>
                      <span>
                        <b>{idx + 1}</b> / {count}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={idx >= count - 1}
                        aria-label={t('下一小节')}
                        onClick={() => stepBar(1)}
                      >
                        <ChevronRight />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {showFollowBook && score ? (
              <div
                className="desk-reader studio-reader"
                data-expanded={expanded}
                data-keys="true"
                data-playing={playing}
              >
                {expanded && (
                  <div className="desk-header">
                    <h2>{display(title)}</h2>
                    {count > 0 && (
                      <div className="page-turn">
                        <Button size="icon" variant="ghost" disabled={idx <= 0} aria-label={t('上一小节')} onClick={() => stepBar(-1)}>
                          <ChevronLeft />
                        </Button>
                        <span><b>{idx + 1}</b> / {count}</span>
                        <Button size="icon" variant="ghost" disabled={idx >= count - 1} aria-label={t('下一小节')} onClick={() => stepBar(1)}>
                          <ChevronRight />
                        </Button>
                      </div>
                    )}
                    <div className="desk-tools">
                      <Button size="icon" variant="ghost" aria-label={t('退出全屏')} onClick={toggleFullscreen}>
                        <Shrink />
                      </Button>
                    </div>
                  </div>
                )}
                <div className="score-stage">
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
                  <PlaybackKeyboard midi={score} notes={strikes} />
                </div>
              </div>
            ) : effectiveView === 'sheet' ? (
              <Suspense fallback={<p role="status" className="muted">{t('正在准备五线谱…')}</p>}>
                <SheetMusicPanel
                  harmony={harmony}
                  degrees={degrees}
                  tools={
                    <>
                      {showHarmony && <HarmonyReadout harmony={harmony} degrees={degrees} />}
                      {hasFlowTake && <LiveConductorControls playback />}
                    </>
                  }
                />
              </Suspense>
            ) : (
              <Card asChild className="roll-card">
                <section>
                  <Suspense fallback={<p role="status" className="muted">{t('正在加载…')}</p>}>
                    <PianoRollCanvas />
                    {hasFlowTake && <LiveConductorControls playback />}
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
                <VirtuosoStyle key={activeTakeId} live compact />
              ) : hasFlowTake ? (
                <Card asChild className="studio-expr-card">
                  <section>
                    <Suspense fallback={<p role="status" className="muted">{t('正在加载…')}</p>}>
                      <LiveConductorControls playback />
                    </Suspense>
                    <Button variant="outline" size="sm" onClick={openLab}>
                      <Sparkles aria-hidden />
                      {t('高级编辑与局部重演')}
                    </Button>
                  </section>
                </Card>
              ) : (
                <Card asChild className="studio-expr-card">
                  <section>
                    <h2>{t('演绎微调')}</h2>
                    <p>{t('当前为已录制的 MIDI 演奏，可调整上方音色与声场实时试听。')}</p>
                    {hasSource && !live && (
                      <Button variant="outline" size="sm" onClick={openLab}>
                        <Sparkles aria-hidden />
                        {t('使用 AI 模型重新演绎')}
                      </Button>
                    )}
                  </section>
                </Card>
              )}
            </div>
          )}
        </div>

        {(hasSource || hasFlowTake) && !live && (
          <details
            ref={labRef}
            className="disclosure studio-advanced"
            open={labOpen}
            onToggle={(e) => setLabOpen(e.currentTarget.open)}
          >
            <summary>{t('模型与重新生成')}</summary>
            {trial.gate}
            <div className="advanced-settings">
              {hasSource && (
                <>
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
                      idPrefix="studio-advanced-rubato"
                      variant="panel"
                      value={rubatoStyleId}
                      onChange={setRubatoStyleId}
                      disabled={busy}
                      showIntensity
                      cfgScale={rubatoCfgScale}
                      onCfgScaleChange={setRubatoCfgScale}
                    />
                  )}
                  {supportsLiveInterpretation(model) && <VirtuosoStyle />}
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
                    {busy && model !== 'pianoflow' && (
                      <Button variant="outline" onClick={() => useStudioStore.getState().cancelGeneration()}>
                        {t('取消生成')}
                      </Button>
                    )}
                  </div>
                  {busy && <Progress value={Math.max(0, Math.min(100, progressPct))} />}
                </>
              )}
              {(hasFlowTake || model === 'pianoflow') && (
                <div className="studio-lab-workbench">
                  <Suspense fallback={<p role="status">{t('正在打开工作区…')}</p>}>
                    <WorkbenchPanel />
                  </Suspense>
                </div>
              )}
            </div>
          </details>
        )}
      </section>
    </TooltipProvider>
  );
}
