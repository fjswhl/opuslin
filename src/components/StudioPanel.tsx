import { StandLink } from './music/StandLink';
import { useScoreArtwork } from './repertoire/albumIndex';
import { useScoreStore } from '../store/useScoreStore';
import { recordSheet } from '../store/localRecords';
import { MusicDesk } from './music/MusicDesk';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Progress } from './ui/progress';
import { Select, SelectOption } from './ui/select';
import { Slider } from './ui/slider';
import { t, display } from '../i18n';
import { navigate } from '../navigation';
import { SaveRecord } from './records/SaveRecord';
import { Vinyl } from './records/Artwork';
import { albums, useRecords } from '../store/recordPlayer';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { GenerationRecord, TakeRail, TrackSwitch } from './PipelineHeader';
import { useHarmony, HarmonyReadout } from './HarmonyAnalysis';
import { SoundPanel } from './TransportBar';
import { PianoRollCanvas } from './PianoRollCanvas';
import { LiveConductorControls } from './LiveConductorControls';
import { Unavailable } from '../routes';
import { VirtuosoStyle } from './VirtuosoStyle';
import { RubatoStylePicker } from './RubatoStylePicker';
import { useGuestAllowance } from './GuestAllowance';
import { FollowScorePanel } from './FollowScorePanel';
import { SheetMusicPanel } from './SheetMusicPanel';
import { SaveControl } from './SaveControl';
import { Alert, AlertDescription } from './ui/alert';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { TooltipProvider } from './ui/tooltip';
import { fmtTime, useStudioStore } from '../store/useStudioStore';
import {
  modelDownloadMiB,
  modelNames,
  supportsLiveInterpretation,
} from '../engine/performance/types';

const WorkbenchPanel = lazy(() => import('./WorkbenchPanel')
  .then(module => ({default:module.WorkbenchPanel}), () => ({default:Unavailable})));

const views = [
  {
    id: 'music',
    get label() {
      return t('跟谱听');
    },
  },
  {
    id: 'listen',
    get label() {
      return t('音色与导出');
    },
  },
  {
    id: 'shape',
    get label() {
      return t('调整演绎');
    },
  },
  {
    id: 'sheet',
    get label() {
      return t('查看谱面');
    },
  },
] as const;
type View = (typeof views)[number]['id'];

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
  const activeTakeId = useStudioStore((s) => s.activeTakeId);
  const live = useStudioStore((s) => s.liveActive);
  const [view, setView] = useState<View>('music');
  const [showHarmony, setShowHarmony] = useState(true);
  const [degrees, setDegrees] = useState(false);
  const harmony = useHarmony(showHarmony && view !== 'shape');
  const hasFlowTake = useStudioStore(
    (s) => s.takes.find((take) => take.id === s.activeTakeId)?.model === 'pianoflow',
  );
  const hasVirtuosoTake = useStudioStore(s => s.takes.some(t => t.id === s.activeTakeId && !!t.virtuoso));
  const title = useStudioStore((s) => s.performanceTitle);
  const savedMidi = useStudioStore((s) => s.takes[0]?.model === 'midi');
  const takeCount = useStudioStore((s) => s.takes.length);
  const showTakeRail = !savedMidi || takeCount > 1;
  const missingOriginal = useStudioStore(
    (s) => s.takes[0]?.model === 'midi' && !s.savedNotation && !s.suppressMissingOriginal,
  );
  const midiNotation = useStudioStore((s) => s.midiNotation);
  const autoShowSheet = useStudioStore((s) => s.autoShowSheet);
  const isMultiInstrument = useStudioStore((s) => s.isMultiInstrument);
  const score = useStudioStore((s) => s.scoreMidi);
  const [requestedScore, setRequestedScore] = useState<typeof score>(null);
  const busy = useStudioStore((s) => s.busy);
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
  const duration = useStudioStore((s) => s.scoreDuration);
  const track = useStudioStore((s) => s.activeTrack);
  const showView = (id: View) => {
    if (id === 'shape' && hasVirtuosoTake && track === 'score') useStudioStore.getState().selectTrack('final_restored');
    if (id === 'sheet' && midiNotation) setRequestedScore(score);
    setView(id);
  };

  const harmonyTools = (
    <div className="harmony-tools">
      <label>
        <Checkbox checked={showHarmony} onChange={setShowHarmony} /> {t('和声分析')}
      </label>
      {showHarmony && (
        <label>
          <Checkbox checked={degrees} onChange={setDegrees} /> {t('显示级数')}
        </label>
      )}
      {showHarmony && <HarmonyReadout harmony={harmony} degrees={degrees} />}
    </div>
  );

  return (
    <TooltipProvider delayDuration={300}>
      <section className="studio-session">
        <header className="session-head record-session">
          <Vinyl {...(artwork ?? { id: cover < 0 ? 4 : cover })} />
          <div className="session-info">
            <div className="eyebrow">
              {t('演奏室')} · {isMultiInstrument ? t('多乐器合奏') : t('钢琴独奏')}
            </div>
            <h1>{display(title)}</h1>
            <div className="chips">
              {view !== 'music' && <Badge variant="surface">
                <b className="tn">{writtenBars ?? performanceBars}</b> {t('小节')}
              </Badge>}
              <Badge variant="surface">
                {savedMidi ? t('演奏时长') : t('原谱')} <b className="tn">{fmtTime(duration)}</b>
              </Badge>
              {!busy && !live && <StandLink id={pieceId} mode="track" />}
              <SaveRecord
                notation={() => recordSheet(useStudioStore.getState())}
                pieceId={pieceId}
                key={activeTakeId + track}
                title={display(title)}
                midi={() => useStudioStore.getState().activeMidi()}
                disabled={busy || live}
              />
              {publishableKey && (
                <div className="studio-save">
                  <SaveControl
                    publishableKey={publishableKey}
                    intent="studio"
                    source={activeTakeId}
                    disabled={busy || live}
                  />
                </div>
              )}
            </div>
          </div>
          <div className="seg studio-views" role="group" aria-label={t('演奏工具')}>
            {views
              .filter(
                (v) =>
                  (v.id !== 'shape' || hasFlowTake || hasVirtuosoTake) && (!live || v.id !== 'music'),
              )
              .map(({ id, label }) => (
                <button key={id} aria-pressed={view === id} onClick={() => showView(id)}>
                  {label}
                </button>
              ))}
          </div>
        </header>
        {missingOriginal && (
          <p role="status" className="muted" style={{ marginBottom: 12 }}>
            {t('这份旧演奏没有保存原谱。显示的谱面由演奏 MIDI 估算。')}
          </p>
        )}
        {busy && (
          <p role="status" className="muted" style={{ marginBottom: 12 }}>
            {display(progress)}
          </p>
        )}
        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{display(error)}</AlertDescription>
          </Alert>
        )}
        {view === 'music' && score && !live ? (
          <div className="studio-work">
            <MusicDesk studio title={display(title)} artist="" cover={4} />
            {takeCount > 1 && (
              <TakeRail onMore={() => (hasFlowTake ? setView('shape') : navigate('/editor'))} />
            )}
          </div>
        ) : (
          <div className={showTakeRail ? 'studio-grid console' : 'studio-grid studio-solo console'}>
            {showTakeRail && (
              <TakeRail onMore={() => (hasFlowTake ? setView('shape') : navigate('/editor'))} />
            )}
            <div style={{ minWidth: 0, display: 'grid', gap: 16 }}>
              {view === 'listen' && (
                <Card asChild className="roll-card listening-desk">
                  <section>
                    <div className="stage-head">
                      <h2>
                        {t('跟着谱子听')}
                        {track !== 'score' && !savedMidi && (
                          <small className="pencil-legend">
                            <i />
                            {t('红笔：AI 相对原谱的快慢处理')}
                          </small>
                        )}
                      </h2>
                      <TrackSwitch />
                      {harmonyTools}
                    </div>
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
                      <FollowScorePanel harmony={harmony} degrees={degrees} />
                    )}
                    <PianoRollCanvas />
                    {hasFlowTake && <LiveConductorControls playback />}
                    <GenerationRecord />
                  </section>
                </Card>
              )}
              <div hidden={view !== 'shape'}>
                {hasVirtuosoTake ? <VirtuosoStyle key={activeTakeId} live /> :
                  <Suspense fallback={<p role="status">{t('正在打开工作区…')}</p>}><WorkbenchPanel /></Suspense>}
              </div>
              {view === 'sheet' && (
                <SheetMusicPanel
                  harmony={harmony}
                  degrees={degrees}
                  tools={
                    <>
                      {harmonyTools}
                      {hasFlowTake && <LiveConductorControls playback />}
                    </>
                  }
                />
              )}
            </div>
            <SoundPanel pianoStatus={display(pianoStatus)} />
          </div>
        )}
        {hasSource && !live && (
          <details className="disclosure studio-advanced">
            <summary>{t('模型与重新生成')}</summary>
            {trial.gate}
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
            </div>
          </details>
        )}
      </section>
    </TooltipProvider>
  );
}
