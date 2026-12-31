import { useLayoutEffect, type MouseEvent } from 'react';

interface ListReturnState {
  id: string;
  keyboard: boolean;
  y: number;
}

// A detail or editor replaces its list. Persist focus and viewport offset in
// history.state so returning via Back restores them even after remounting.
export function useListReturn(detail: boolean, ready = true) {
  useLayoutEffect(() => {
    if (detail || !ready) return;
    const saved = history.state?.listReturn as ListReturnState | undefined;
    if (!saved || typeof saved.y !== 'number') return;
    const item = saved.id ? document.getElementById(saved.id) : null;
    if (saved.keyboard && item) item.focus({ preventScroll: true });
    window.scrollTo(0, saved.y);
    const nextState =
      history.state && typeof history.state === 'object' ? { ...history.state } : {};
    delete (nextState as Record<string, unknown>).listReturn;
    history.replaceState(nextState, '');
  }, [detail, ready]);

  return (event: MouseEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const listReturn: ListReturnState = {
      id: event.currentTarget.id,
      keyboard: event.detail === 0,
      y: window.scrollY,
    };
    const nextState =
      history.state && typeof history.state === 'object'
        ? { ...history.state, listReturn }
        : { listReturn };
    history.replaceState(nextState, '');
  };
}
