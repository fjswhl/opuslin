import { useEffect, useRef, useState } from 'react';
import {
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  Timer,
  Wind,
  X,
} from 'lucide-react';
import type { HandPracticeMode } from '../../engine/scoreFollow/types';
import {
  MAX_TEMPO_PCT,
  MIN_TEMPO_PCT,
  TEMPO_STEP_PCT,
  type CountInBars,
  type CountInTick,
} from '../../engine/standPractice';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Slider } from '../ui/slider';

export interface StandPracticeBarProps {
  isPlaying: boolean;
  audioBusy: boolean;
  disabled: boolean;
  currentBar: number;
  minBar: number;
  maxBar: number;
  countInTick: CountInTick | null;
  tempoPct: number;
  loopRange: { a: number; b: number } | null;
  loopPicking: 'idle' | 'a' | 'b';
  loopPendingA: number | null;
  loopBreath: boolean;
  metronomeOn: boolean;
  metronomePulse: boolean;
  countInBars: CountInBars;
  handMode: HandPracticeMode;
  handsEstimated: boolean;
  onTogglePlay: () => void;
  onTempoChange: (nextPct: number) => void;
  onToggleLoopPick: () => void;
  onSetLoopBars: (a: number, b: number) => void;
  onClearLoop: () => void;
  onToggleLoopBreath: () => void;
  onToggleMetronome: () => void;
  onCycleCountIn: () => void;
  onHandModeChange: (mode: HandPracticeMode) => void;
}

export function StandPracticeBar({
  isPlaying,
  audioBusy,
  disabled,
  currentBar,
  minBar,
  maxBar,
  countInTick,
  tempoPct,
  loopRange,
  loopPicking,
  loopPendingA,
  loopBreath,
  metronomeOn,
  metronomePulse,
  countInBars,
  handMode,
  handsEstimated,
  onTogglePlay,
  onTempoChange,
  onToggleLoopPick,
  onSetLoopBars,
  onClearLoop,
  onToggleLoopBreath,
  onToggleMetronome,
  onCycleCountIn,
  onHandModeChange,
}: StandPracticeBarProps) {
  const [draftA, setDraftA] = useState(() => String(loopRange?.a ?? currentBar));
  const [draftB, setDraftB] = useState(() => String(loopRange?.b ?? Math.min(maxBar, currentBar + 3)));
  const startInputRef = useRef<HTMLInputElement>(null);
  const endInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (loopRange) {
      setDraftA(String(loopRange.a));
      setDraftB(String(loopRange.b));
    } else if (loopPendingA !== null) {
      setDraftA(String(loopPendingA));
    }
  }, [loopRange, loopPendingA]);

  function commitLoopInputs(rawA: string, rawB: string) {
    const parsedA = Number.parseInt(rawA, 10);
    const parsedB = Number.parseInt(rawB, 10);
    if (!Number.isFinite(parsedA) || !Number.isFinite(parsedB)) return;
    const clampedA = Math.max(minBar, Math.min(maxBar, parsedA));
    const clampedB = Math.max(minBar, Math.min(maxBar, parsedB));
    onSetLoopBars(Math.min(clampedA, clampedB), Math.max(clampedA, clampedB));
  }

  const countInLabel =
    countInBars === 0 ? t('无预备') : countInBars === 1 ? t('1 小节') : t('2 小节');

  const loopLabel =
    loopPicking === 'a'
      ? t('点选循环起点 A')
      : loopPicking === 'b' && loopPendingA !== null
        ? t('点选循环终点 B（起点第 {0} 小节）', loopPendingA)
        : loopRange
          ? t('循环 {0}–{1}', loopRange.a, loopRange.b)
          : t('A-B 循环');

  const transportActive = isPlaying || countInTick !== null;

  return (
    <section className="stand-practice-bar" aria-label={t('练习栏')}>
      <div className="stand-practice-group stand-practice-transport">
        <Button
          variant="default"
          size="icon"
          className="stand-practice-play"
          disabled={disabled || audioBusy}
          aria-pressed={transportActive}
          aria-label={transportActive ? t('暂停') : t('播放')}
          title={transportActive ? t('暂停') : t('播放')}
          onClick={onTogglePlay}
        >
          {transportActive ? <Pause aria-hidden /> : <Play aria-hidden />}
        </Button>
        <span className="stand-practice-bar-pill whitespace-nowrap" aria-live="polite">
          {countInTick
            ? t('预备第 {0} 拍', countInTick.beatInBar)
            : t('第 {0} 小节', currentBar)}
        </span>
      </div>

      <div className="stand-practice-divider" aria-hidden="true" />

      <div className="stand-practice-group stand-practice-tempo" role="group" aria-label={t('速度')}>
        <Button
          variant="ghost"
          size="icon"
          className="stand-practice-step"
          disabled={tempoPct <= MIN_TEMPO_PCT}
          aria-label={t('放慢速度')}
          title={t('放慢速度')}
          onClick={() => onTempoChange(Math.max(MIN_TEMPO_PCT, tempoPct - TEMPO_STEP_PCT))}
        >
          <Minus aria-hidden />
        </Button>
        <div className="stand-practice-slider-wrap">
          <Slider
            className="stand-practice-slider"
            min={MIN_TEMPO_PCT}
            max={MAX_TEMPO_PCT}
            step={TEMPO_STEP_PCT}
            value={tempoPct}
            aria-label={t('速度')}
            aria-valuetext={`${tempoPct}%`}
            onChange={(e) => onTempoChange(Number(e.target.value))}
          />
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="stand-practice-step"
          disabled={tempoPct >= MAX_TEMPO_PCT}
          aria-label={t('加快速度')}
          title={t('加快速度')}
          onClick={() => onTempoChange(Math.min(MAX_TEMPO_PCT, tempoPct + TEMPO_STEP_PCT))}
        >
          <Plus aria-hidden />
        </Button>
        <Button
          variant="ghost"
          className="stand-practice-tempo-readout whitespace-nowrap"
          aria-label={`${t('速度')} ${tempoPct}% — ${t('重置为原速')}`}
          title={t('重置为原速')}
          onClick={() => onTempoChange(100)}
        >
          {tempoPct}%
        </Button>
      </div>

      <div className="stand-practice-divider" aria-hidden="true" />

      <div className="stand-practice-group stand-practice-loop" role="group" aria-label={t('A-B 循环')}>
        <Button
          variant="ghost"
          className="stand-practice-loop-pill"
          aria-pressed={loopPicking !== 'idle' || Boolean(loopRange)}
          data-active={loopRange ? 'true' : undefined}
          title={t('设置循环')}
          onClick={onToggleLoopPick}
        >
          <Repeat aria-hidden />
          <span>{loopLabel}</span>
        </Button>
        {loopRange && (
          <Button
            variant="ghost"
            size="icon"
            className="stand-practice-loop-clear"
            aria-label={t('清除循环')}
            title={t('清除循环')}
            onClick={onClearLoop}
          >
            <X aria-hidden />
          </Button>
        )}
        <div className="stand-practice-loop-inputs">
          <Input
            ref={startInputRef}
            type="number"
            inputMode="numeric"
            min={minBar}
            max={maxBar}
            value={draftA}
            aria-label={t('循环起点小节')}
            className="stand-practice-bar-input"
            onChange={(e) => setDraftA(e.target.value)}
            onBlur={(e) => {
              if (e.relatedTarget === endInputRef.current) return;
              commitLoopInputs(e.currentTarget.value, draftB);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitLoopInputs(e.currentTarget.value, draftB);
              }
            }}
          />
          <span className="stand-practice-dash" aria-hidden="true">–</span>
          <Input
            ref={endInputRef}
            type="number"
            inputMode="numeric"
            min={minBar}
            max={maxBar}
            value={draftB}
            aria-label={t('循环终点小节')}
            className="stand-practice-bar-input"
            onChange={(e) => setDraftB(e.target.value)}
            onBlur={(e) => {
              if (e.relatedTarget === startInputRef.current) return;
              commitLoopInputs(draftA, e.currentTarget.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitLoopInputs(draftA, e.currentTarget.value);
              }
            }}
          />
        </div>
        {loopRange && (
          <Button
            variant="ghost"
            className="stand-practice-breath"
            aria-pressed={loopBreath}
            title={t('循环间停顿')}
            onClick={onToggleLoopBreath}
          >
            <Wind aria-hidden />
            <span>{t('呼吸')}</span>
            <span className="sr-only"> {t('循环间停顿')}</span>
          </Button>
        )}
      </div>

      <div className="stand-practice-divider" aria-hidden="true" />

      <div className="stand-practice-group stand-practice-metronome" role="group" aria-label={t('节拍器')}>
        <Button
          variant="ghost"
          className="stand-practice-metro-btn"
          aria-pressed={metronomeOn}
          data-pulse={metronomePulse ? 'true' : undefined}
          onClick={onToggleMetronome}
        >
          <Timer aria-hidden />
          <span>{t('节拍器')}</span>
        </Button>
        <Button
          variant="ghost"
          className="stand-practice-countin whitespace-nowrap"
          aria-pressed={countInBars > 0}
          aria-label={`${t('预备拍')}: ${countInLabel}`}
          title={t('预备拍')}
          onClick={onCycleCountIn}
        >
          {countInLabel}
        </Button>
      </div>

      <div className="stand-practice-divider" aria-hidden="true" />

      <div className="stand-practice-group stand-practice-hands">
        <div role="group" className="stand-practice-segmented" aria-label={t('分声部')}>
          {(
            [
              ['both', t('双手')],
              ['rh', t('右手')],
              ['lh', t('左手')],
            ] as const
          ).map(([mode, labelText]) => (
            <Button
              key={mode}
              variant="toggle"
              aria-pressed={handMode === mode}
              onClick={() => onHandModeChange(mode)}
            >
              {labelText}
            </Button>
          ))}
        </div>
        {handsEstimated && handMode !== 'both' && (
          <span className="stand-practice-hint" title={t('按音高估算分声部')}>
            {t('按音高估算分声部')}
          </span>
        )}
      </div>
    </section>
  );
}
