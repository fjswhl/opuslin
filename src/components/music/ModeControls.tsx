import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, Square, Sparkles } from 'lucide-react';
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

const styles = [
  ['major', '明亮大调'],
  ['minor', '忧郁小调'],
  ['lydian', '梦幻利底亚'],
  ['dorian', '爵士多利亚'],
] as const;
type Props = {
  original: Edition;
  from: Interval;
  to: Interval;
  choices: Interval[];
  arrangement: Arrangement;
  disabled: boolean;
  change: (n: number, a: Arrangement) => void;
};
export function ModeControls({ original, from, to, choices, arrangement, disabled, change }: Props) {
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
  return (
    <div className="mode-controls">
      <div className="mode-result" aria-live="polite">
        <span>{describeKey(from)}</span>
        <ArrowRight aria-hidden />
        <strong>{describeKey(target, arrangement)}</strong>
      </div>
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
          <Select id="targetMode" value={mode} disabled={disabled} onValueChange={(v) => choose(v as Mode)}>
            {(Object.keys(modes) as Mode[]).map((m) => (
              <SelectOption key={m} value={m}>
                {t(modeNames[m])}
              </SelectOption>
            ))}
          </Select>
        </div>
      </div>
      <div className="mode-styles" role="group" aria-label={t('探索不同风格')}>
        {styles.map(([m, name]) => (
          <Button
            key={m}
            size="sm"
            variant="surface"
            disabled={disabled}
            data-mode={m}
            aria-pressed={m === mode}
            onClick={() => choose(m)}
          >
            {t(name)}
          </Button>
        ))}
      </div>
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
            {v && <Sparkles aria-hidden />}
            {methodName({ mode, smart: v })}
          </Button>
        ))}
      </div>
      <p className="mode-explain">{hint}</p>
      <div className="mode-auditions" role="group" aria-label={t('从当前位置试听 10 秒')}>
        {(['original', 'arranged'] as const).map((which) => (
          <Button
            key={which}
            variant="outline"
            size="sm"
            disabled={disabled}
            data-clip={which}
            aria-pressed={playing === which}
            onClick={() => listen(which)}
          >
            {playing === which ? <Square fill="currentColor" aria-hidden /> : <Play aria-hidden />}
            {which === 'original' ? t('原版试听') : t('改编试听')}
          </Button>
        ))}
      </div>
      {error && <p role="alert">{t('无法试听，请检查音域或重试。')}</p>}
      {!original.importedScore?.musicXmlText && (
        <p className="mode-reflow">{t('改编谱将重新排版，部分演奏标记会简化。')}</p>
      )}
    </div>
  );
}
