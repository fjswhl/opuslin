import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronDown, Play, Square } from 'lucide-react';
import { pianoPlayer } from '../../engine/instances';
import { performanceToScoreTime } from '../../engine/performanceClock';
import { modes, targetInterval, type Arrangement, type Mode } from '../../engine/modes';
import type { Edition, Interval } from '../../engine/transpose';
import { previewMode } from '../../engine/modePreview';
import { useStudioStore } from '../../store/useStudioStore';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { describeKey, methodName, modeNames, offset, tonicName } from './keyLabels';
import { Signature, staffDegree } from './KeySignature';

// Surface the four suggested sounds first in the mode picker.
const moods: Partial<Record<Mode, Parameters<typeof t>[0]>> = {
  major: '明亮',
  minor: '忧郁',
  lydian: '梦幻',
  dorian: '爵士',
};
const options = [...Object.keys(moods), ...Object.keys(modes).filter((m) => !(m in moods))] as Mode[];
type Props = {
  original: Edition;
  preference: ReactNode;
  from: Interval;
  to: Interval;
  choices: Interval[];
  arrangement: Arrangement;
  disabled: boolean;
  change: (n: number, a: Arrangement) => void;
};
export function ModeControls({ original, from, to, choices, arrangement, disabled, preference, change }: Props) {
  const { mode, smart } = arrangement;
  const target = targetInterval(to, arrangement);
  const hint = !smart
    ? t('逐音按目标音阶转换，适合单旋律练习。')
    : mode === 'minor' || mode === 'melodic'
      ? t('结合声部走向和和弦，保留小调终止式中的导音。')
      : modes[mode].scale.length === 5
        ? t('按旋律走向选取最近的五声音阶音。')
        : t('跟随声部走向，保留连续半音和经过音。');
  const [playing, setPlaying] = useState<'original' | 'arranged'>();
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(false);
  const clip = useRef<AbortController | null>(null);
  useEffect(
    () =>
      useStudioStore.subscribe((s, previous) => {
        if (s.isPlaying && !previous.isPlaying) {
          clip.current?.abort();
          setPlaying(undefined);
        }
      }),
    [],
  );
  useEffect(() => {
    setError(false);
    setPlaying(undefined);
    return () => clip.current?.abort();
  }, [original, to.semitones, mode, smart, disabled]);
  function choose(m: Mode) {
    change(to.semitones, { mode: m, smart });
  }
  async function listen(which: 'original' | 'arranged') {
    clip.current?.abort();
    setError(false);
    if (playing === which) {
      setPlaying(undefined);
      return;
    }
    const studio = useStudioStore.getState();
    if (studio.isPlaying) studio.togglePlay();
    const time = pianoPlayer.getCurrentTime();
    const at = studio.activeTrack === 'score' ? time : performanceToScoreTime(studio.getActiveTrackData().notes)(time);
    const controller = new AbortController();
    clip.current = controller;
    setPlaying(which);
    try {
      await previewMode(original, at, to.semitones, which === 'arranged' ? arrangement : undefined, controller.signal);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (!controller.signal.aborted) setPlaying(undefined);
    }
  }
  const raised = staffDegree(target) < 0;
  const preview = (which: 'original' | 'arranged') => {
    const source = which === 'original';
    const active = playing === which;
    const label = source ? t('原版试听') : t('改编试听');
    const key = source ? describeKey(from) : describeKey(target, arrangement);
    return (
      <Button
        variant="ghost"
        disabled={disabled}
        data-clip={which}
        aria-label={label + ' · ' + key}
        aria-pressed={active}
        onClick={() => listen(which)}
      >
        <Signature by={source ? from : target} raised={raised} highlight={!source} />
        <strong>{key}</strong>
        <span className="mode-listen">
          {active ? <Square fill="currentColor" aria-hidden /> : <Play fill="currentColor" aria-hidden />}
          {active ? t('停止试听') : label}
        </span>
      </Button>
    );
  };
  return (
    <div className="mode-controls">
      <div className="mode-auditions" role="group" aria-label={t('从当前位置试听 10 秒')}>
        {preview('original')}
        <ArrowRight aria-hidden />
        {preview('arranged')}
      </div>
      {error && <p role="alert">{t('无法试听，请检查音域或重试。')}</p>}
      <div className="mode-fields">
        <div>
          <label htmlFor="modeTonic">{t('主音')}</label>
          <Select
            id="modeTonic"
            value={to.semitones}
            disabled={disabled}
            valueLabel={tonicName(target) + (to.semitones ? ' · ' + offset(to.semitones) : '')}
            onValueChange={(v) => change(Number(v), arrangement)}
          >
            {choices.map((by) => (
              <SelectOption key={by.semitones} value={by.semitones}>
                {tonicName(targetInterval(by, arrangement))} · {by.semitones ? offset(by.semitones) : t('原主音')}
              </SelectOption>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="targetMode">{t('调式')}</label>
          <Select
            id="targetMode"
            value={mode}
            valueLabel={t(modeNames[mode])}
            disabled={disabled}
            onValueChange={(v) => choose(v as Mode)}
          >
            {options.map((m) => {
              const mood = moods[m];
              return (
                <SelectOption key={m} value={m}>
                  <span className="mode-option">
                    {t(modeNames[m])}
                    {mood && <small>{t(mood)}</small>}
                  </span>
                </SelectOption>
              );
            })}
          </Select>
        </div>
      </div>
      <div className="mode-settings">
        <Button
          id="modeMore"
          variant="ghost"
          disabled={disabled}
          aria-expanded={expanded}
          aria-controls="modePreferences"
          onClick={() => setExpanded(!expanded)}
        >
          {t('改编设置')}
          <span>{expanded ? null : methodName(arrangement)}</span>
          <ChevronDown aria-hidden />
        </Button>
        <div id="modePreferences" hidden={!expanded}>
          <div className="mode-method" role="group" aria-label={t('改编方式')}>
            {[false, true].map((v) => (
              <Button
                key={String(v)}
                variant="ghost"
                size="sm"
                disabled={disabled}
                aria-pressed={smart === v}
                onClick={() => change(to.semitones, { mode, smart: v })}
              >
                {smart === v && <Check aria-hidden />}
                {methodName({ mode, smart: v })}
              </Button>
            ))}
          </div>
          <p>{hint}</p>
          {preference}
          {!original.importedScore?.musicXmlText && <p>{t('改编谱将重新排版，部分演奏标记会简化。')}</p>}
        </div>
      </div>
    </div>
  );
}
