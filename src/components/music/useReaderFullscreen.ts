import { useEffect, useRef, useState } from 'react';

export function useReaderFullscreen() {
  const [expanded, setExpanded] = useState(false);
  const native = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!expanded) return;
    function exit() {
      setExpanded(false);
      trigger.current?.focus({ preventScroll: true });
    }
    function change() {
      if (native.current && !document.fullscreenElement) exit();
    }
    function onEscape(event: KeyboardEvent) {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !document.querySelector('[role="listbox"]')
      )
        exit();
    }
    document.addEventListener('fullscreenchange', change);
    window.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      window.removeEventListener('keydown', onEscape);
      if (native.current && document.fullscreenElement === document.documentElement) {
        void document.exitFullscreen().catch(() => {});
      }
      native.current = false;
    };
  }, [expanded]);

  function toggle() {
    // Keep the transport and shared Select portal in the same fullscreen tree.
    // A fixed reader also works on devices that don't offer native fullscreen.
    if (!expanded && document.fullscreenEnabled && !document.fullscreenElement) {
      native.current = true;
      void document.documentElement.requestFullscreen().catch(() => {
        native.current = false;
      });
    }
    setExpanded(!expanded);
  }
  return { expanded, trigger, toggle };
}
