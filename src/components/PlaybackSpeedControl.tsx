import { lazy, Suspense, useCallback, useId, useRef, useState } from 'react';
import { t } from '../i18n';
import {
  DEFAULT_PLAYBACK_RATE,
  clampPlaybackRate,
  formatPlaybackRate,
} from '../store/playbackRate';
import { Button } from './ui/button';
import './playbackSpeed.css';

const PlaybackSpeedPopover = lazy(() => import('./PlaybackSpeedPopover'));

export interface PlaybackSpeedControlProps {
  rate: number;
  onRateChange: (rate: number) => void;
  disabled?: boolean;
  className?: string;
  align?: 'start' | 'center' | 'end';
}

export function PlaybackSpeedControl({
  rate,
  onRateChange,
  disabled = false,
  className,
  align = 'end',
}: PlaybackSpeedControlProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();
  const clamped = clampPlaybackRate(rate);
  const pct = Math.round(clamped * 100);
  const label = formatPlaybackRate(clamped);
  const isModified = Math.abs(clamped - DEFAULT_PLAYBACK_RATE) >= 0.005;
  const triggerLabel = t('播放速度：{0}', label);
  const isOpen = !disabled && open;
  const close = useCallback(() => setOpen(false), []);

  return (
    <span ref={rootRef} className="speed-control">
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        className={className ? `speed-trigger speed-btn ${className}` : 'speed-trigger speed-btn'}
        disabled={disabled}
        data-active={isModified ? 'true' : undefined}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={isOpen ? popoverId : undefined}
        aria-label={triggerLabel}
        title={triggerLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        {label}
      </Button>
      {isOpen && (
        <Suspense fallback={null}>
          <PlaybackSpeedPopover
            rootRef={rootRef}
            triggerRef={triggerRef}
            popoverId={popoverId}
            align={align}
            clamped={clamped}
            pct={pct}
            label={label}
            isModified={isModified}
            onRateChange={onRateChange}
            onClose={close}
          />
        </Suspense>
      )}
    </span>
  );
}
