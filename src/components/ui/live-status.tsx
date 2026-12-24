import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type LiveStatusPoliteness = 'polite' | 'assertive';

export interface LiveStatusProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  children?: ReactNode;
  message?: string | null;
  politeness?: LiveStatusPoliteness;
  atomic?: boolean;
  srOnly?: boolean;
  throttleMs?: number;
  milestone?: string | number | null;
  as?: 'div' | 'p' | 'span';
}

const isEmpty = (v: ReactNode) => v === null || v === undefined || v === false || v === '';

export function LiveStatus({
  children,
  message,
  politeness = 'polite',
  atomic = true,
  srOnly = false,
  throttleMs,
  milestone,
  as: Tag = 'div',
  className,
  ...props
}: LiveStatusProps) {
  const raw = message !== undefined ? message : children;
  const hasMilestone = milestone !== undefined;
  const hasThrottle = typeof throttleMs === 'number' && throttleMs > 0;
  const [announced, setAnnounced] = useState<ReactNode>(() => raw);
  const lastKey = useRef(milestone);
  const lastAt = useRef(isEmpty(raw) ? 0 : Date.now());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  useEffect(() => {
    if (!hasMilestone && !hasThrottle) return;
    if (isEmpty(raw)) {
      clearTimer();
      lastKey.current = milestone;
      lastAt.current = 0;
      setAnnounced('');
      return;
    }
    if (hasMilestone) {
      if (milestone !== lastKey.current) {
        lastKey.current = milestone;
        setAnnounced(raw);
      }
      return;
    }
    if (hasThrottle && throttleMs) {
      const now = Date.now();
      const elapsed = lastAt.current ? now - lastAt.current : throttleMs;
      clearTimer();
      if (elapsed >= throttleMs) {
        lastAt.current = now;
        setAnnounced(raw);
      } else {
        timer.current = setTimeout(() => {
          timer.current = null;
          lastAt.current = Date.now();
          setAnnounced(raw);
        }, throttleMs - elapsed);
      }
    }
  }, [raw, milestone, throttleMs, hasMilestone, hasThrottle]);

  return (
    <Tag
      data-slot="live-status"
      role={politeness === 'assertive' ? 'alert' : 'status'}
      aria-live={politeness}
      aria-atomic={atomic ? 'true' : 'false'}
      className={cn(srOnly && 'sr-only', className)}
      {...props}
    >
      {hasMilestone || hasThrottle ? announced : raw}
    </Tag>
  );
}
