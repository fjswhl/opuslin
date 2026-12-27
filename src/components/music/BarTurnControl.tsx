import { memo, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { atTime } from '../../engine/followScore';
import { t } from '../../i18n';
import { Button } from '../ui/button';

export const BarTurnControl = memo(function BarTurnControl({
  bars,
  getTime,
  onSeek,
  playing,
  subscribe,
  className,
}: {
  bars: { start: number }[];
  getTime: () => number;
  onSeek: (time: number) => void;
  playing: boolean;
  subscribe?: (listener: () => void) => () => void;
  className?: string;
}) {
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });
  const barTextRef = useRef<HTMLElement>(null);
  const count = bars.length;

  useEffect(() => {
    if (!count) {
      if (barTextRef.current) barTextRef.current.textContent = '—';
      setEdges((prev) => (prev.atStart && prev.atEnd ? prev : { atStart: true, atEnd: true }));
      return;
    }
    let timer = 0;
    let lastIdx = -1;
    const clearScheduled = () => {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
    };
    const update = () => {
      clearScheduled();
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = getTime();
      const next = Math.min(count - 1, Math.max(0, atTime(bars, now)));
      if (next !== lastIdx) {
        lastIdx = next;
        if (barTextRef.current) barTextRef.current.textContent = String(next + 1);
        const atStart = next <= 0;
        const atEnd = next >= count - 1;
        setEdges((prev) =>
          prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd },
        );
      }
      if (!playing) return;
      const nextBar = bars[next + 1];
      const delayMs = nextBar
        ? Math.max(40, Math.min(1200, Math.ceil((nextBar.start - now) * 1000) + 12))
        : 1000;
      timer = window.setTimeout(update, delayMs);
    };
    const onVisibility = () => {
      if (!document.hidden) update();
      else clearScheduled();
    };
    update();
    const unsub = subscribe?.(update);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      unsub?.();
      clearScheduled();
    };
  }, [bars, count, getTime, playing, subscribe]);

  function navigate(by: number) {
    if (!count) return;
    const current = Math.min(count - 1, Math.max(0, atTime(bars, getTime())));
    const target = current + by;
    const bar = bars[target];
    if (!bar) return;
    onSeek(bar.start);
    if (barTextRef.current) barTextRef.current.textContent = String(target + 1);
    const atStart = target <= 0;
    const atEnd = target >= count - 1;
    setEdges((prev) =>
      prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd },
    );
  }

  return (
    <div className={className ? `page-turn ${className}` : 'page-turn'}>
      <Button
        size="icon"
        variant="ghost"
        disabled={!count || edges.atStart}
        aria-label={t('上一小节')}
        onClick={() => navigate(-1)}
      >
        <ChevronLeft />
      </Button>
      <span>
        <b ref={barTextRef}>{count ? '1' : '—'}</b> / {count || '—'}
      </span>
      <Button
        size="icon"
        variant="ghost"
        disabled={!count || edges.atEnd}
        aria-label={t('下一小节')}
        onClick={() => navigate(1)}
      >
        <ChevronRight />
      </Button>
    </div>
  );
});
