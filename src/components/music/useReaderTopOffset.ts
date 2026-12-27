import { useLayoutEffect, type DependencyList, type RefObject } from 'react';

const WIDE_VIEWPORT_QUERY = '(min-width: 881px) and (min-height: 501px)';

/**
 * Measures the `.desk-reader` top offset on narrow viewports and writes
 * `--reader-top` onto the element so responsive CSS rules size the score
 * cleanly above the fixed transport bar.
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
      if (!window.matchMedia(WIDE_VIEWPORT_QUERY).matches) {
        const top = element.getBoundingClientRect().top + window.scrollY;
        element.style.setProperty('--reader-top', Math.round(top) + 'px');
      }
    };
    const observer = new ResizeObserver(measure);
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
