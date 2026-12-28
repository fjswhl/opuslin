import { useEffect, useId, useLayoutEffect, useRef, type RefObject } from 'react';
import { RotateCcw } from 'lucide-react';
import { t } from '../i18n';
import {
  DEFAULT_PLAYBACK_RATE,
  MAX_PLAYBACK_RATE,
  MIN_PLAYBACK_RATE,
  PLAYBACK_RATE_PRESETS,
  PLAYBACK_RATE_STEP,
  formatPlaybackRate,
} from '../store/playbackRate';
import { Button } from './ui/button';
import { Slider } from './ui/slider';

const MIN_PCT = Math.round(MIN_PLAYBACK_RATE * 100);
const MAX_PCT = Math.round(MAX_PLAYBACK_RATE * 100);
const STEP_PCT = Math.round(PLAYBACK_RATE_STEP * 100);

export interface PlaybackSpeedPopoverProps {
  rootRef: RefObject<HTMLSpanElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  popoverId: string;
  align: 'start' | 'center' | 'end';
  clamped: number;
  pct: number;
  label: string;
  isModified: boolean;
  onRateChange: (rate: number) => void;
  onClose: () => void;
}

export default function PlaybackSpeedPopover({
  rootRef,
  triggerRef,
  popoverId,
  align,
  clamped,
  pct,
  label,
  isModified,
  onRateChange,
  onClose,
}: PlaybackSpeedPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const sliderId = useId();

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [rootRef, triggerRef, onClose]);

  useLayoutEffect(() => {
    const clampToViewport = () => {
      const el = popoverRef.current;
      if (!el || typeof window === 'undefined') return;
      el.style.setProperty('--speed-shift-x', '0px');
      const rect = el.getBoundingClientRect();
      const pad = 12;
      let dx = 0;
      if (rect.left < pad) dx = pad - rect.left;
      else if (rect.right > window.innerWidth - pad) dx = window.innerWidth - pad - rect.right;
      el.style.setProperty('--speed-shift-x', `${Math.round(dx)}px`);
    };
    clampToViewport();
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
  }, []);

  return (
    <div
      ref={popoverRef}
      id={popoverId}
      data-slot="speed-popover"
      data-align={align}
      role="dialog"
      aria-label={t('播放速度')}
      className="speed-popover"
    >
      <div className="speed-popover-head">
        <label className="speed-popover-title" htmlFor={sliderId}>
          <strong>{t('播放速度')}</strong>
          <output htmlFor={sliderId}>{pct}%</output>
        </label>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="speed-popover-reset speed-btn"
          disabled={!isModified}
          onClick={() => onRateChange(DEFAULT_PLAYBACK_RATE)}
        >
          <RotateCcw aria-hidden="true" />
          {t('恢复默认')}
        </Button>
      </div>
      <div className="speed-popover-slider">
        <Slider
          id={sliderId}
          min={MIN_PCT}
          max={MAX_PCT}
          step={STEP_PCT}
          value={pct}
          aria-label={t('播放速度')}
          aria-valuetext={`${pct}% (${label})`}
          onChange={(e) => onRateChange(Number(e.target.value) / 100)}
        />
        <div className="speed-popover-scale" aria-hidden="true">
          <span>{MIN_PCT}%</span>
          <span>100%</span>
          <span>{MAX_PCT}%</span>
        </div>
      </div>
      <div className="speed-popover-presets" role="group" aria-label={t('播放速度')}>
        {PLAYBACK_RATE_PRESETS.map((preset) => {
          const active = Math.abs(clamped - preset) < 0.005;
          const text = formatPlaybackRate(preset);
          return (
            <Button
              key={preset}
              type="button"
              variant="toggle"
              size="xs"
              className="speed-popover-preset speed-btn"
              aria-pressed={active}
              onClick={() => onRateChange(preset)}
            >
              {text}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
