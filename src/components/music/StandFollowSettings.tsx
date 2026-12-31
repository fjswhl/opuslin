import { Crosshair, X } from 'lucide-react';
import { t } from '../../i18n';
import { tf } from './standFollowCopy';
import type { FollowEstimate, FollowInputSource, HandPracticeMode } from '../../engine/scoreFollow/types';
import { HandModeToggle } from '../HandModeToggle';
import { Button } from '../ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '../ui/dialog';
import { Label } from '../ui/label';
import { Select, SelectOption } from '../ui/select';

export interface StandFollowSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  midiSupported: boolean;
  systemAudioSupported: boolean;
  followOn: boolean;
  followPhase: 'off' | 'starting' | 'active' | 'interrupted' | 'error';
  followSource: FollowInputSource;
  handMode?: HandPracticeMode;
  handModeDisabled?: boolean;
  followEst: FollowEstimate | null;
  onSourceChange: (source: FollowInputSource) => void;
  onHandModeChange?: (mode: HandPracticeMode) => void;
  onStartReanchor: () => void;
}

export default function StandFollowSettings({
  open,
  onOpenChange,
  midiSupported,
  systemAudioSupported,
  followOn,
  followPhase,
  followSource,
  handMode = 'both',
  handModeDisabled = false,
  followEst,
  onSourceChange,
  onHandModeChange = () => {},
  onStartReanchor,
}: StandFollowSettingsProps) {
  const hasMultipleSources = midiSupported || systemAudioSupported;
  const rawTuningCents = followEst?.tuningCents ?? 0;
  const showTuning =
    followPhase === 'active' &&
    Number.isFinite(rawTuningCents) &&
    Math.abs(rawTuningCents) >= 6;
  const roundedTuningCents = Math.round(rawTuningCents);
  const tuningLabel = showTuning
    ? `A4 ${roundedTuningCents > 0 ? '+' : ''}${roundedTuningCents}c`
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="stand-follow-sheet" aria-describedby={undefined}>
        <div className="stand-follow-sheet-head">
          <DialogTitle>{tf('翻谱设置')}</DialogTitle>
          <DialogClose asChild>
            <Button size="icon" variant="ghost" aria-label={t('关闭')}>
              <X aria-hidden />
            </Button>
          </DialogClose>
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
      </DialogContent>
    </Dialog>
  );
}
