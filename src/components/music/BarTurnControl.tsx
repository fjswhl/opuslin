import { memo, useEffect, useState } from 'react';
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
  const [position, setPosition] = useState(0);
  const count = bars.length;
  const idx = count ? Math.min(count - 1, Math.max(0, position)) : 0;

  useEffect(() => {
    if (!count) {
      setPosition(0);
      return;
    }
    const update = () => {
      const next = Math.max(0, atTime(bars, getTime()));
      setPosition((current) => (current === next ? current : next));
    };
    update();
    const unsub = subscribe?.(update);
    const timer = playing ? window.setInterval(update, 180) : 0;
    return () => {
      unsub?.();
      if (timer) clearInterval(timer);
    };
  }, [bars, count, getTime, playing, subscribe]);

  function navigate(by: number) {
    if (!count) return;
    const current = Math.max(0, atTime(bars, getTime()));
    const bar = bars[current + by];
    if (!bar) return;
    onSeek(bar.start);
    setPosition(current + by);
  }

  return (
    <div className={className ? `page-turn ${className}` : 'page-turn'}>
      <Button
        size="icon"
        variant="ghost"
        disabled={!count || idx <= 0}
        aria-label={t('上一小节')}
        onClick={() => navigate(-1)}
      >
        <ChevronLeft />
      </Button>
      <span>
        <b>{count ? idx + 1 : '—'}</b> / {count || '—'}
      </span>
      <Button
        size="icon"
        variant="ghost"
        disabled={!count || idx >= count - 1}
        aria-label={t('下一小节')}
        onClick={() => navigate(1)}
      >
        <ChevronRight />
      </Button>
    </div>
  );
});
