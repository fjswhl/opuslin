import { useEffect, useRef } from 'react';
import { Crosshair, X } from 'lucide-react';
import { t } from '../../i18n';
import { tf } from './standFollowCopy';
import type { FollowEstimate, FollowInputSource, HandPracticeMode } from '../../engine/scoreFollow/types';
import { HandModeToggle } from '../HandModeToggle';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Select, SelectOption } from '../ui/select';

export interface StandFollowSettingsProps {
  midiSupported: boolean;
  systemAudioSupported: boolean;
  followOn: boolean;
  followPhase: 'off' | 'starting' | 'active' | 'interrupted' | 'error';
  followSource: FollowInputSource;
  handMode: HandPracticeMode;
  handModeDisabled?: boolean;
  followEst: FollowEstimate | null;
  onSourceChange: (source: FollowInputSource) => void;
  onHandModeChange: (mode: HandPracticeMode) => void;
  onStartReanchor: () => void;
  onClose: () => void;
}

export default function StandFollowSettings({
  midiSupported,
  systemAudioSupported,
  followOn,
  followPhase,
  followSource,
  handMode,
  handModeDisabled = false,
  followEst,
  onSourceChange,
  onHandModeChange,
  onStartReanchor,
  onClose,
}: StandFollowSettingsProps) {
  const hasMultipleSources = midiSupported || systemAudioSupported;
  const sheetRef = useRef<HTMLDivElement>(null);
  const rawTuningCents = followEst?.tuningCents ?? 0;
  const showTuning =
    followPhase === 'active' &&
    Number.isFinite(rawTuningCents) &&
    Math.abs(rawTuningCents) >= 6;
  const roundedTuningCents = Math.round(rawTuningCents);
  const tuningLabel = showTuning
    ? `A4 ${roundedTuningCents > 0 ? '+' : ''}${roundedTuningCents}c`
    : null;

  useEffect(() => {
    const previous = document.activeElement;
    sheetRef.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <div
      ref={sheetRef}
      className="stand-follow-sheet"
      role="dialog"
      aria-label={tf('翻谱设置')}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="stand-follow-sheet-head">
        <strong>{tf('翻谱设置')}</strong>
        <Button size="icon" variant="ghost" aria-label={t('关闭')} onClick={onClose}>
          <X aria-hidden />
        </Button>
      </div>
      <div className="stand-follow-field">
        <Label asChild>
          <span id="stand-follow-hand-label">{tf('跟谱声部')}</span>
        </Label>
        <HandModeToggle
          id="stand-follow-hand"
          className="stand-follow-hand-toggle"
          value={handMode}
          onChange={onHandModeChange}
          disabled={handModeDisabled}
          disabledReason={handModeDisabled ? tf('分手模式仅适用于钢琴独奏乐谱') : undefined}
          ariaLabel={tf('跟谱声部')}
        />
      </div>
      {hasMultipleSources && (
        <div className="stand-follow-field">
          <Label htmlFor="stand-follow-source">{tf('输入')}</Label>
          <Select
            id="stand-follow-source"
            wrapperClassName="w-full"
            className="w-full justify-between"
            value={followSource}
            onValueChange={(v) => onSourceChange(v as FollowInputSource)}
          >
            <SelectOption value="mic">{tf('麦克风')}</SelectOption>
            {systemAudioSupported && <SelectOption value="system">{tf('电脑/标签页声音')}</SelectOption>}
            {midiSupported && <SelectOption value="midi">{tf('MIDI 电钢')}</SelectOption>}
          </Select>
        </div>
      )}
      <div className="stand-follow-sheet-foot">
        <div className="stand-follow-status">
          <div className="stand-follow-status-row">
            <div className="stand-follow-meter" aria-hidden="true">
              <span
                className="stand-follow-meter-fill"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, followEst?.level ?? 0))})` }}
              />
            </div>
            <span className="stand-follow-telemetry">
              {followEst && followEst.confidence >= 0.25
                ? t('第 {0} 小节', followEst.measureNumber)
                : tf('本机实时听音')}
            </span>
          </div>
          {tuningLabel && (
            <span
              className="stand-follow-tuning whitespace-nowrap"
              data-tuning={roundedTuningCents}
              title={`${t('音高')} ${tuningLabel}`}
            >
              {tuningLabel}
            </span>
          )}
        </div>
        {followOn && (
          <Button size="sm" variant="outline" className="shrink-0" onClick={onStartReanchor}>
            <Crosshair aria-hidden />
            <span>{tf('小节纠偏')}</span>
          </Button>
        )}
      </div>
    </div>
  );
}
