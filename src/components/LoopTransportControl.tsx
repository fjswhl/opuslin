import { useEffect, useMemo, useRef, useState } from 'react';
import { Repeat, X } from 'lucide-react';
import {
  BREATH_PAUSE_OPTIONS,
  formatLoopBarLabel,
  resolveLoopRangeFromBars,
  type BreathPauseSec,
  type LoopBarEntry,
  type LoopRange,
} from '../engine/loopRange';
import { t } from '../i18n';
import { Button } from './ui/button';
import { Select, SelectOption } from './ui/select';

export function formatBreathPauseLabel(sec: BreathPauseSec): string {
  if (sec === 0) return t('关');
  return t('{0}秒', sec);
}

export function SeekLoopMarkers({
  loopRange,
  duration,
}: {
  loopRange: LoopRange | null;
  duration: number;
}) {
  if (!loopRange || !Number.isFinite(duration) || duration <= 0) return null;
  const leftPct = Math.max(0, Math.min(100, (loopRange.startTime / duration) * 100));
  const rightPct = Math.max(leftPct, Math.min(100, (loopRange.endTime / duration) * 100));
  const widthPct = Math.max(0.6, rightPct - leftPct);
  return (
    <div
      className="seek-loop-band"
      data-enabled={loopRange.enabled ? 'true' : 'false'}
      aria-hidden="true"
      style={{ left: `${leftPct.toFixed(3)}%`, width: `${widthPct.toFixed(3)}%` }}
    />
  );
}

export function LoopTransportControl({
  loopRange,
  loopBars,
  setLoopRange,
  toggleLoop,
  setLoopPause,
  clearLoop,
  disabled = false,
  idPrefix = 'loop',
}: {
  loopRange: LoopRange | null;
  loopBars: LoopBarEntry[];
  setLoopRange: (range: LoopRange | null) => void;
  toggleLoop: () => void;
  setLoopPause: (sec: BreathPauseSec) => void;
  clearLoop: () => void;
  disabled?: boolean;
  idPrefix?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const uniqueBars = useMemo(() => {
    const seen = new Set<number>();
    const list: number[] = [];
    for (const b of loopBars) {
      if (!seen.has(b.barNumber)) {
        seen.add(b.barNumber);
        list.push(b.barNumber);
      }
    }
    list.sort((a, b) => a - b);
    return list;
  }, [loopBars]);

  const firstBar = uniqueBars[0] ?? 1;
  const lastBar = uniqueBars[uniqueBars.length - 1] ?? firstBar;
  const defaultEnd = uniqueBars[Math.min(3, Math.max(0, uniqueBars.length - 1))] ?? firstBar;

  const [draftStart, setDraftStart] = useState<number>(loopRange?.startBar ?? firstBar);
  const [draftEnd, setDraftEnd] = useState<number>(loopRange?.endBar ?? defaultEnd);
  const [draftPause, setDraftPause] = useState<BreathPauseSec>(loopRange?.breathPauseSec ?? 0);

  useEffect(() => {
    if (loopRange) {
      setDraftStart(loopRange.startBar);
      setDraftEnd(loopRange.endBar);
      setDraftPause(loopRange.breathPauseSec);
    } else {
      setDraftStart(firstBar);
      setDraftEnd(defaultEnd);
      setDraftPause(0);
    }
  }, [loopRange, firstBar, defaultEnd]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (rootRef.current?.contains(target)) return;
      // Ignore clicks inside Radix Select portals
      if (target instanceof Element && target.closest('[data-slot="select-content"]')) return;
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const hasBars = uniqueBars.length > 0;
  const isDisabled = disabled || (!hasBars && !loopRange);
  const badgeText = loopRange ? formatLoopBarLabel(loopRange.startBar, loopRange.endBar) : 'A-B';

  const applyBars = (nextStart: number, nextEnd: number, nextPause: BreathPauseSec, enabled = true) => {
    const start = Math.min(nextStart, nextEnd);
    const end = Math.max(nextStart, nextEnd);
    setDraftStart(start);
    setDraftEnd(end);
    setDraftPause(nextPause);
    const resolved = resolveLoopRangeFromBars(
      loopBars,
      start,
      end,
      loopRange?.pass ?? 0,
      { enabled, breathPauseSec: nextPause },
    );
    if (resolved) setLoopRange(resolved);
  };

  const triggerLabel = loopRange
    ? t('A-B 小节循环：第 {0} 小节（点击设置）', badgeText)
    : t('设置 A-B 小节循环');

  return (
    <div ref={rootRef} className="loop-transport-group" data-active={loopRange?.enabled ? 'true' : 'false'}>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className={loopRange ? 'loop-transport-btn loop-transport-pill' : 'loop-transport-btn'}
        disabled={isDisabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={triggerLabel}
        title={triggerLabel}
        data-loop-active={loopRange?.enabled ? 'true' : 'false'}
        data-has-loop={loopRange ? 'true' : 'false'}
        onClick={() => setOpen((v) => !v)}
      >
        <Repeat aria-hidden="true" className="loop-transport-icon" />
        <span className="loop-transport-label whitespace-nowrap">{badgeText}</span>
      </Button>
      {loopRange && (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="loop-transport-clear"
          aria-label={t('清除循环')}
          title={t('清除循环')}
          onClick={() => {
            clearLoop();
            setOpen(false);
          }}
        >
          <X aria-hidden="true" />
        </Button>
      )}
      {open && (
        <div
          className="loop-popover"
          role="dialog"
          aria-label={t('A-B 小节循环')}
        >
          <div className="loop-popover-head">
            <strong>{t('A-B 小节循环')}</strong>
            {loopRange && (
              <span className="loop-popover-range whitespace-nowrap">
                {t('第 {0} 小节', formatLoopBarLabel(loopRange.startBar, loopRange.endBar))}
              </span>
            )}
          </div>
          {hasBars && (
            <div className="loop-popover-bars">
              <div className="loop-popover-field">
                <label htmlFor={`${idPrefix}-start-bar`}>{t('起始小节 A')}</label>
                <Select
                  id={`${idPrefix}-start-bar`}
                  size="sm"
                  wrapperClassName="w-full"
                  value={String(draftStart)}
                  onValueChange={(val) => {
                    const num = Number(val);
                    const nextEnd = Math.max(num, draftEnd);
                    applyBars(num, nextEnd, draftPause, loopRange?.enabled ?? true);
                  }}
                >
                  {uniqueBars.map((n) => (
                    <SelectOption key={n} value={String(n)}>
                      {t('第 {0} 小节', n)}
                    </SelectOption>
                  ))}
                </Select>
              </div>
              <div className="loop-popover-field">
                <label htmlFor={`${idPrefix}-end-bar`}>{t('结束小节 B')}</label>
                <Select
                  id={`${idPrefix}-end-bar`}
                  size="sm"
                  wrapperClassName="w-full"
                  value={String(Math.min(lastBar, Math.max(draftStart, draftEnd)))}
                  onValueChange={(val) => {
                    const num = Number(val);
                    const nextStart = Math.min(draftStart, num);
                    applyBars(nextStart, num, draftPause, loopRange?.enabled ?? true);
                  }}
                >
                  {uniqueBars.map((n) => (
                    <SelectOption key={n} value={String(n)}>
                      {t('第 {0} 小节', n)}
                    </SelectOption>
                  ))}
                </Select>
              </div>
            </div>
          )}
          <div className="loop-popover-pause">
            <span className="loop-popover-pause-label">{t('换气停顿')}</span>
            <div className="loop-popover-pause-opts" role="group" aria-label={t('换气停顿')}>
              {BREATH_PAUSE_OPTIONS.map((sec) => {
                const active = (loopRange?.breathPauseSec ?? draftPause) === sec;
                return (
                  <Button
                    key={sec}
                    type="button"
                    size="xs"
                    variant={active ? 'default' : 'outline'}
                    aria-pressed={active}
                    onClick={() => {
                      setDraftPause(sec);
                      if (loopRange) setLoopPause(sec);
                      else if (hasBars) applyBars(draftStart, draftEnd, sec, true);
                    }}
                  >
                    {formatBreathPauseLabel(sec)}
                  </Button>
                );
              })}
            </div>
          </div>
          <div className="loop-popover-actions">
            <Button
              type="button"
              size="xs"
              variant={loopRange?.enabled ? 'default' : 'outline'}
              disabled={!hasBars && !loopRange}
              onClick={() => {
                if (loopRange) toggleLoop();
                else applyBars(draftStart, draftEnd, draftPause, true);
              }}
            >
              <Repeat aria-hidden="true" />
              {loopRange?.enabled ? t('循环中') : t('开启循环')}
            </Button>
            {loopRange && (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => {
                  clearLoop();
                  setOpen(false);
                }}
              >
                {t('清除')}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
