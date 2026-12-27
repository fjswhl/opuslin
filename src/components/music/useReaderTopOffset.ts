import { useLayoutEffect, type DependencyList, type RefObject } from 'react';

/**
 * Measures the `.desk-reader` top offset on desktop and mobile viewports and
 * writes `--reader-top` onto the element so responsive CSS rules size the
 * stage cleanly above the fixed transport bar.
 */
export function useReaderTopOffset(
  reader: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  deps: DependencyList = [],
) {
  useLayoutEffect(() => {
    const element = reader.current;
    const desk = element?.parentElement;
    if (!element || !desk || !enabled) return;
    const measure = () => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      const next = Math.round(top) + 'px';
      if (element.style.getPropertyValue('--reader-top') !== next) {
        element.style.setProperty('--reader-top', next);
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(desk);
    if (desk.parentElement) observer.observe(desk.parentElement);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reader, enabled, ...deps]);
}
