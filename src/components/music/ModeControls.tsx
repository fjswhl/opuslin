import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Info,
  Minus,
  Play,
  Plus,
  Square,
} from 'lucide-react';
import { pianoPlayer } from '../../engine/instances';
import { performanceToScoreTime } from '../../engine/performanceClock';
import { modes, targetInterval, type Arrangement, type Mode } from '../../engine/modes';
import type { Edition, Interval } from '../../engine/transpose';
import { previewMode } from '../../engine/modePreview';
import { useStudioStore } from '../../store/useStudioStore';
import { t } from '../../i18n';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import {
  describeKey,
  methodName,
  modeCharacter,
  modeNames,
  modeOrder,
  modeScaleTag,
  modeSummary,
  offset,
  tonicName,
} from './keyLabels';
import { KeyName, Signature, staffDegree } from './KeySignature';

type Clip = 'original' | 'arranged';

type Props = {
  original: Edition;
  from: Interval;
  to: Interval;
  choices: Interval[];
  easiest: Interval[];
  originalMode: Mode;
  mode: Mode;
  smart: boolean;
  isModeChanged: boolean;
  isApplied: boolean;
  atLimit: boolean;
  low: number;
  preference: ReactNode;
  disabled: boolean;
  pickShift: (n: number) => void;
  pickMode: (m: Mode) => void;
  pickSmart: (v: boolean) => void;
};

export function ModeControls({
  original,
  from,
  to,
  choices,
  easiest,
  originalMode,
  mode,
  smart,
  isModeChanged,
  isApplied,
  atLimit,
  low,
  preference,
  disabled,
  pickShift,
  pickMode,
  pickSmart,
}: Props) {
  const arrangement: Arrangement | undefined =
    from.known && isModeChanged ? { mode, smart } : undefined;
  const target = targetInterval(to, arrangement);
  const isModified = to.semitones !== 0 || isModeChanged;
  const thirdChanged =
    from.known &&
    isModeChanged &&
    modes[mode].scale.includes(3) !== modes[originalMode].scale.includes(3);
  const hint = !smart
    ? t('逐音按目标音阶转换，适合单旋律练习。')
    : mode === 'minor' || mode === 'melodic'
      ? t('结合声部走向和和弦，保留小调终止式中的导音。')
      : modes[mode].scale.length === 5
        ? t('按旋律走向选取最近的五声音阶音。')
        : t('跟随声部走向，保留连续半音和经过音。');

  const [playing, setPlaying] = useState<Clip>();
  const [progress, setProgress] = useState<{ clip: Clip; duration: number; token: number } | null>(
    null,
  );
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(false);
  const clip = useRef<AbortController | null>(null);

  useEffect(
    () =>
      useStudioStore.subscribe((s, previous) => {
        if (s.isPlaying && !previous.isPlaying) {
          clip.current?.abort();
          setPlaying(undefined);
          setProgress(null);
        }
      }),
    [],
  );

  useEffect(() => {
    void original;
    void to.semitones;
    void mode;
    void smart;
    void disabled;
    setError(false);
    setPlaying(undefined);
    setProgress(null);
    return () => clip.current?.abort();
  }, [original, to.semitones, mode, smart, disabled]);

  async function listen(which: Clip) {
    clip.current?.abort();
    setError(false);
    if (playing === which) {
      setPlaying(undefined);
      setProgress(null);
      return;
    }
    const studio = useStudioStore.getState();
    if (studio.isPlaying) studio.togglePlay();
    const time = pianoPlayer.getCurrentTime();
    const at =
      studio.activeTrack === 'score'
        ? time
        : performanceToScoreTime(studio.getActiveTrackData().notes)(time);
    const controller = new AbortController();
    clip.current = controller;
    setPlaying(which);
    setProgress(null);
    try {
      await previewMode(
        original,
        at,
        which === 'original' ? 0 : to.semitones,
        which === 'arranged' ? arrangement : undefined,
        controller.signal,
        (duration) => {
          if (!controller.signal.aborted) setProgress({ clip: which, duration, token: Date.now() });
        },
      );
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (!controller.signal.aborted) {
        setPlaying(undefined);
        setProgress(null);
      }
    }
  }

  const raised = staffDegree(from) < 0 || staffDegree(target) < 0;
  const fromLabel = from.known ? describeKey(from) : t('未标调');
  const targetLabel = describeKey(target, arrangement);

  const renderPlate = (which: Clip) => {
    const source = which === 'original';
    const active = playing === which;
    const sweep = active && progress?.clip === which ? progress : null;
    const labelText = source ? t('试听原版') : isModeChanged ? t('试听改编') : t('试听移调');
    const keyText = source ? fromLabel : targetLabel;
    const eyebrow = source
      ? t('原谱')
      : !isModified
        ? t('目标调性')
        : isApplied
          ? t('当前版本')
          : isModeChanged
            ? t('改编预览')
            : t('移调预览');

    return (
      <Button
        type="button"
        variant="ghost"
        className="specimen-plate"
        disabled={disabled}
        data-clip={which}
        data-modified={!source && isModified}
        aria-pressed={active}
        onClick={() => listen(which)}
      >
        <span className="plate-eyebrow">
          {!source && isModified && <i className="plate-dot" aria-hidden />}
          {eyebrow}
        </span>
        <Signature
          by={source ? from : target}
          raised={raised}
          highlight={!source && isModified ? (isModeChanged ? 'mode' : 'shift') : false}
          thirdChanged={!source && thirdChanged}
        />
        <strong className="plate-key">
          <KeyName text={keyText} />
        </strong>
        <span className="plate-play" data-active={active}>
          <span className="audition-disc" aria-hidden>
            <svg className="audition-ring" viewBox="0 0 32 32" aria-hidden="true">
              <circle className="ring-track" cx="16" cy="16" r="14" />
              {active && (
                <circle
                  key={sweep?.token ?? 'pending'}
                  className="ring-fill"
                  cx="16"
                  cy="16"
                  r="14"
                  data-running={!!sweep}
                  style={sweep ? { animationDuration: `${sweep.duration}s` } : undefined}
                />
              )}
            </svg>
            {active ? (
              <Square className="audition-glyph" fill="currentColor" />
            ) : (
              <Play className="audition-glyph is-play" fill="currentColor" />
            )}
          </span>
          <span className="audition-text">{active ? t('停止') : labelText}</span>
        </span>
      </Button>
    );
  };

  return (
    <div className="key-console">
      <fieldset className="key-stage" aria-label={t('从当前位置试听 10 秒')}>
        {renderPlate('original')}
        <ArrowRight className="stage-arrow" aria-hidden />
        {renderPlate('arranged')}
      </fieldset>
      {error && (
        <Alert variant="destructive" className="stage-error">
          <AlertCircle aria-hidden />
          <AlertDescription>{t('无法试听，请检查音域或重试。')}</AlertDescription>
        </Alert>
      )}

      <div className="key-fields">
        <div className="control-block">
          <div className="field-head">
            <label htmlFor="targetKey">{from.known ? t('主音') : t('移调幅度')}</label>
            <output className="field-meta" aria-live="polite">
              {to.semitones
                ? t('{0} 个半音', offset(to.semitones))
                : from.known
                  ? t('原主音')
                  : t('原调')}
            </output>
          </div>
          <div className="tonic-bar">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="tonic-step"
              aria-label={t('降低半音')}
              onClick={() => pickShift(to.semitones - 1)}
              disabled={disabled || !choices.some((v) => v.semitones === to.semitones - 1)}
            >
              <Minus />
            </Button>
            <Select
              aria-label={from.known ? t('主音') : t('目标调性')}
              id="targetKey"
              value={to.semitones}
              disabled={disabled}
              valueLabel={<KeyName text={from.known ? tonicName(target) : describeKey(to)} />}
              wrapperClassName="tonic-select"
              onValueChange={(v) => pickShift(Number(v))}
            >
              {choices.map((by) => {
                const resolved = targetInterval(by, arrangement);
                const text = !by.known
                  ? describeKey(by)
                  : isModeChanged
                    ? tonicName(resolved) +
                      ' · ' +
                      (by.semitones ? offset(by.semitones) : t('原主音'))
                    : describeKey(by) + ' · ' + (by.semitones ? offset(by.semitones) : t('原调'));
                return (
                  <SelectOption key={by.semitones} value={by.semitones}>
                    <KeyName text={text} />
                  </SelectOption>
                );
              })}
            </Select>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="tonic-step"
              aria-label={t('升高半音')}
              onClick={() => pickShift(to.semitones + 1)}
              disabled={disabled || !choices.some((v) => v.semitones === to.semitones + 1)}
            >
              <Plus />
            </Button>
          </div>
          {atLimit && (
            <Alert variant="info" role="status" className="key-note compact">
              <Info aria-hidden />
              <AlertDescription>
                {to.semitones === low
                  ? t('再降将低于钢琴最低音 A0。')
                  : t('再升将超出钢琴最高音 C8。')}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {from.known ? (
          <div className="control-block">
            <div className="field-head">
              <label htmlFor="targetMode">{t('调式')}</label>
              <span className="field-meta">{modeScaleTag(mode, originalMode)}</span>
            </div>
            <Select
              id="targetMode"
              value={mode}
              disabled={disabled}
              wrapperClassName="mode-select"
              valueLabel={
                <span className="mode-trigger-label">
                  <span>{t(modeNames[mode])}</span>
                  <small>{t(modeCharacter[mode].mood)}</small>
                </span>
              }
              onValueChange={(v) => pickMode(v as Mode)}
            >
              {modeOrder.map((m) => (
                <SelectOption key={m} value={m}>
                  <span className="mode-option" data-native={m === originalMode}>
                    <b>{t(modeNames[m])}</b>
                    <small>{modeSummary(m, originalMode)}</small>
                  </span>
                </SelectOption>
              ))}
            </Select>
          </div>
        ) : (
          <p className="key-note">
            <Info />
            {t('这份谱未标明原调。请先在源文件中标注大小调，也可以使用半音移调。')}
          </p>
        )}
      </div>

      {from.known && !isModeChanged && easiest.length > 0 && (
        <div className="key-suggestions">
          <div className="field-head">
            <h3>{t('推荐易读调性')}</h3>
            <span className="field-meta">{t('按调号和移调幅度推荐')}</span>
          </div>
          <div className="suggestion-grid">
            {easiest.map((v) => (
              <Button
                type="button"
                variant="ghost"
                key={v.semitones}
                aria-pressed={v.semitones === to.semitones}
                disabled={disabled}
                onClick={() => pickShift(v.semitones)}
              >
                <strong>
                  <KeyName text={describeKey(v)} />
                </strong>
                <small>
                  {!v.key
                    ? t('无升降号')
                    : t(v.key > 0 ? '{0} 个升号' : '{0} 个降号', Math.abs(v.key))}{' '}
                  · {offset(v.semitones)}
                </small>
                {v.semitones === to.semitones && <Check aria-hidden />}
              </Button>
            ))}
          </div>
        </div>
      )}

      {from.known && isModeChanged ? (
        <div className="mode-settings">
          <Button
            type="button"
            id="modeMore"
            variant="ghost"
            disabled={disabled}
            aria-expanded={expanded}
            aria-controls="modePreferences"
            onClick={() => setExpanded(!expanded)}
          >
            {t('改编设置')}
            <span>{expanded ? null : methodName({ mode, smart })}</span>
            <ChevronDown aria-hidden />
          </Button>
          <div id="modePreferences" hidden={!expanded}>
            <fieldset className="mode-method" aria-label={t('改编方式')}>
              {[false, true].map((v) => (
                <Button
                  type="button"
                  key={String(v)}
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  aria-pressed={smart === v}
                  onClick={() => pickSmart(v)}
                >
                  {smart === v && <Check aria-hidden />}
                  {methodName({ mode, smart: v })}
                </Button>
              ))}
            </fieldset>
            <p className="mode-hint">{hint}</p>
            {(preference || !original.importedScore?.musicXmlText) && (
              <div className="mode-pref-divider" />
            )}
            {preference}
            {!original.importedScore?.musicXmlText && (
              <p className="mode-footnote">{t('改编谱将重新排版，部分演奏标记会简化。')}</p>
            )}
          </div>
        </div>
      ) : (
        preference
      )}
    </div>
  );
}
