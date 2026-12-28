import { memo, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { atTime } from '../../engine/followScore';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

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
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const barTextRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const currentIdxRef = useRef(0);
  const activeEditRef = useRef(false);
  const count = bars.length;

  useEffect(() => {
    if (!count) {
      currentIdxRef.current = 0;
      if (barTextRef.current) barTextRef.current.textContent = '—';
      setEdges((prev) => (prev.atStart && prev.atEnd ? prev : { atStart: true, atEnd: true }));
      setEditing(false);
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
        currentIdxRef.current = next;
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

  useEffect(() => {
    if (!editing) return;
    const input = inputRef.current;
    if (input) {
      input.focus({ preventScroll: true });
      input.select();
    }
  }, [editing]);

  function navigate(by: number) {
    if (!count) return;
    const current = Math.min(count - 1, Math.max(0, atTime(bars, getTime())));
    const target = current + by;
    const bar = bars[target];
    if (!bar) return;
    currentIdxRef.current = target;
    onSeek(bar.start);
    if (barTextRef.current) barTextRef.current.textContent = String(target + 1);
    const atStart = target <= 0;
    const atEnd = target >= count - 1;
    setEdges((prev) =>
      prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd },
    );
  }

  function startEditing() {
    if (!count) return;
    const current = Math.min(count - 1, Math.max(0, atTime(bars, getTime())));
    currentIdxRef.current = current;
    setDraft(String(current + 1));
    activeEditRef.current = true;
    setEditing(true);
  }

  function commitEdit() {
    if (!activeEditRef.current) return;
    activeEditRef.current = false;
    if (count > 0) {
      const parsed = Number.parseInt(draft.trim(), 10);
      if (Number.isFinite(parsed)) {
        const targetIndex = Math.max(0, Math.min(count - 1, parsed - 1));
        const bar = bars[targetIndex];
        if (bar) {
          currentIdxRef.current = targetIndex;
          onSeek(bar.start);
          const atStart = targetIndex <= 0;
          const atEnd = targetIndex >= count - 1;
          setEdges((prev) =>
            prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd },
          );
        }
      }
    }
    setEditing(false);
  }

  function cancelEdit() {
    activeEditRef.current = false;
    setEditing(false);
  }

  function handleInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      commitEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cancelEdit();
    }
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
      {count > 0 && editing ? (
        <span className="page-turn-editor">
          <Input
            ref={inputRef}
            type="number"
            inputMode="numeric"
            min={1}
            max={count}
            className="page-turn-input"
            aria-label={t('跳至小节')}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleInputKeyDown}
            onBlur={commitEdit}
          />
          <span>/ {count}</span>
        </span>
      ) : count > 0 ? (
        <Button
          type="button"
          variant="ghost"
          className="page-turn-counter"
          title={t('点击输入小节号跳转')}
          onClick={startEditing}
        >
          <span>
            <b ref={barTextRef}>{currentIdxRef.current + 1}</b> / {count}
          </span>
          <span className="sr-only"> {t('跳至小节')}</span>
        </Button>
      ) : (
        <span>
          <b ref={barTextRef}>—</b> / —
        </span>
      )}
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
