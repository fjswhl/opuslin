import { useLayoutEffect, useRef, type MouseEvent } from 'react';

// A detail replaces its list but keeps its filters and page. Restore the exact
// viewport before the browser captures the return trip, including on Back.
export function useListReturn(detail: boolean) {
  const last = useRef<{ id: string; keyboard: boolean; y: number } | null>(null);
  useLayoutEffect(() => {
    if (detail || !last.current) return;
    const { id, keyboard, y } = last.current;
    last.current = null;
    const item = document.getElementById(id);
    if (!item) return;
    if (keyboard) item.focus({ preventScroll: true });
    window.scrollTo(0, y);
  }, [detail]);
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    last.current = { id: event.currentTarget.id, keyboard: event.detail === 0, y: window.scrollY };
  };
}
