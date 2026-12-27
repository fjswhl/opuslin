import type { KeyboardEvent } from 'react';
import type { HandPracticeMode } from '../engine/scoreFollow/types';
import { t } from '../i18n';
import { Button } from './ui/button';

const HAND_OPTIONS: ReadonlyArray<{
  mode: HandPracticeMode;
  labelKey: '左手' | '双手' | '右手';
  compactLabelKey: '手部：左手' | '双手' | '手部：右手';
  titleKey: '仅播放左手' | '播放双手' | '仅播放右手';
}> = [
  { mode: 'lh', labelKey: '左手', compactLabelKey: '手部：左手', titleKey: '仅播放左手' },
  { mode: 'both', labelKey: '双手', compactLabelKey: '双手', titleKey: '播放双手' },
  { mode: 'rh', labelKey: '右手', compactLabelKey: '手部：右手', titleKey: '仅播放右手' },
];

export interface HandModeToggleProps {
  value: HandPracticeMode;
  onChange: (mode: HandPracticeMode) => void;
  disabled?: boolean;
  disabledReason?: string;
  compact?: boolean;
  ariaLabel?: string;
  className?: string;
  id?: string;
}

export function HandModeToggle({
  value,
  onChange,
  disabled = false,
  disabledReason,
  compact = false,
  ariaLabel,
  className = '',
  id,
}: HandModeToggleProps) {
  const effectiveValue: HandPracticeMode = disabled ? 'both' : value;

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (disabled) return;
    let nextIndex = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % HAND_OPTIONS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + HAND_OPTIONS.length) % HAND_OPTIONS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = HAND_OPTIONS.length - 1;
    }
    if (nextIndex === -1) return;
    e.preventDefault();
    const target = HAND_OPTIONS[nextIndex];
    onChange(target.mode);
    const group = e.currentTarget.parentElement;
    const buttons = group?.querySelectorAll<HTMLButtonElement>('button[data-hand-mode]');
    buttons?.[nextIndex]?.focus();
  };

  return (
    <div
      id={id}
      role="group"
      className={`hand-mode-toggle ${className}`.trim()}
      aria-label={ariaLabel ?? t('分手练习')}
      aria-description={disabled && disabledReason ? disabledReason : undefined}
      title={disabled && disabledReason ? disabledReason : undefined}
      data-disabled={disabled ? 'true' : undefined}
      data-hand-mode={effectiveValue}
    >
      {HAND_OPTIONS.map((opt, index) => {
        const active = effectiveValue === opt.mode;
        return (
          <Button
            key={opt.mode}
            type="button"
            variant="toggle"
            size="sm"
            className="bg-transparent text-ink-2 hover:bg-input hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:hover:text-primary-foreground"
            disabled={disabled}
            aria-pressed={active}
            data-hand-mode={opt.mode}
            title={disabled && disabledReason ? disabledReason : t(opt.titleKey)}
            onClick={() => onChange(opt.mode)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {t(compact ? opt.compactLabelKey : opt.labelKey)}
          </Button>
        );
      })}
    </div>
  );
}
