import { useEffect, useRef, type SVGProps } from 'react';
import { Volume2, X } from 'lucide-react';
import { t } from '../i18n';
import { useStudioStore } from '../store/useStudioStore';
import type { CountInBars, MetronomeMode } from '../engine/metronome';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Slider } from './ui/slider';

export function MetronomeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M5.5 20h13l-2.6-15.2A1.5 1.5 0 0 0 14.4 3.5H9.6a1.5 1.5 0 0 0-1.5 1.3L5.5 20Z" />
      <path d="M12 16 18 7" />
      <circle cx="15.5" cy="10.75" r="1.25" fill="currentColor" stroke="none" />
      <path d="M8.5 16h7" />
    </svg>
  );
}

export interface MetronomePopoverProps {
  id: string;
  className?: string;
  onClose: () => void;
}

const MODE_OPTIONS: ReadonlyArray<{ value: MetronomeMode; labelKey: '每拍' | '仅重拍' }> = [
  { value: 'beat', labelKey: '每拍' },
  { value: 'downbeat', labelKey: '仅重拍' },
];

const COUNT_IN_OPTIONS: ReadonlyArray<{ value: CountInBars; labelKey: '无预备拍' | '1 小节' | '2 小节' }> = [
  { value: 0, labelKey: '无预备拍' },
  { value: 1, labelKey: '1 小节' },
  { value: 2, labelKey: '2 小节' },
];

export function MetronomePopover({ id, className, onClose }: MetronomePopoverProps) {
  const metronomeEnabled = useStudioStore((s) => s.metronomeEnabled);
  const metronomeMode = useStudioStore((s) => s.metronomeMode);
  const metronomeVolume = useStudioStore((s) => s.metronomeVolume);
  const countInBars = useStudioStore((s) => s.countInBars);
  const setMetronomeEnabled = useStudioStore((s) => s.setMetronomeEnabled);
  const setMetronomeMode = useStudioStore((s) => s.setMetronomeMode);
  const setMetronomeVolume = useStudioStore((s) => s.setMetronomeVolume);
  const setCountInBars = useStudioStore((s) => s.setCountInBars);

  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement;
    sheetRef.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (sheetRef.current?.contains(target)) return;
      if (target.closest('[data-metronome-trigger="true"]')) return;
      onClose();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [onClose]);

  const volPct = Math.round(metronomeVolume * 100);
  const volumeInputId = `${id}-volume`;

  return (
    <div
      id={id}
      ref={sheetRef}
      className={className ? `metronome-sheet ${className}` : 'metronome-sheet'}
      role="dialog"
      aria-label={t('节拍器设置')}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="metronome-sheet-head">
        <strong>{t('节拍器')}</strong>
        <Button size="icon" variant="ghost" aria-label={t('关闭')} onClick={onClose}>
          <X aria-hidden />
        </Button>
      </div>

      <div className="metronome-field">
        <div className="metronome-row">
          <span className="metronome-field-label">{t('节拍器')}</span>
          <Button
            size="sm"
            variant="toggle"
            aria-pressed={metronomeEnabled}
            onClick={() => setMetronomeEnabled(!metronomeEnabled)}
          >
            {metronomeEnabled ? t('关闭节拍器') : t('开启节拍器')}
          </Button>
        </div>
      </div>

      <div className="metronome-field">
        <span className="metronome-field-label">{t('节拍模式')}</span>
        <div className="metronome-seg" role="group" aria-label={t('节拍模式')}>
          {MODE_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              size="sm"
              variant="toggle"
              aria-pressed={metronomeMode === opt.value}
              onClick={() => setMetronomeMode(opt.value)}
            >
              {t(opt.labelKey)}
            </Button>
          ))}
        </div>
      </div>

      <div className="metronome-field">
        <span className="metronome-field-label">{t('预备拍')}</span>
        <div className="metronome-seg" role="group" aria-label={t('预备拍')}>
          {COUNT_IN_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              size="sm"
              variant="toggle"
              aria-pressed={countInBars === opt.value}
              onClick={() => setCountInBars(opt.value)}
            >
              {t(opt.labelKey)}
            </Button>
          ))}
        </div>
      </div>

      <div className="metronome-field">
        <div className="metronome-row">
          <Label htmlFor={volumeInputId} className="metronome-volume-label">
            <Volume2 aria-hidden className="w-3.5 h-3.5" />
            <span>{t('节拍器音量')}</span>
          </Label>
          <span className="metronome-volume-val whitespace-nowrap">{volPct}%</span>
        </div>
        <Slider
          id={volumeInputId}
          aria-label={t('节拍器音量')}
          min={0}
          max={100}
          step={5}
          value={volPct}
          onChange={(e) => setMetronomeVolume(Number(e.target.value) / 100)}
        />
      </div>
    </div>
  );
}

export function CountInPulsePill({
  beat,
  onCancel,
  className,
}: {
  beat: { beatInBar: number; beatsPerBar: number; index: number; total: number };
  onCancel?: () => void;
  className?: string;
}) {
  const dots = Math.max(1, Math.min(12, beat.beatsPerBar));
  return (
    <div
      className={className ? `countin-pill ${className}` : 'countin-pill'}
      role="status"
      aria-live="polite"
    >
      <span className="countin-dots" aria-hidden="true">
        {Array.from({ length: dots }, (_, i) => (
          <i
            key={i}
            className="countin-dot"
            data-active={i === beat.beatInBar ? 'true' : undefined}
            data-downbeat={i === 0 ? 'true' : undefined}
          />
        ))}
      </span>
      <span className="countin-text whitespace-nowrap">
        {t('预备拍 {0}/{1}', beat.index, beat.total)}
      </span>
      {onCancel && (
        <Button
          size="icon"
          variant="ghost"
          className="countin-cancel"
          aria-label={t('取消预备拍')}
          title={t('取消预备拍')}
          onClick={onCancel}
        >
          <X aria-hidden />
        </Button>
      )}
    </div>
  );
}
