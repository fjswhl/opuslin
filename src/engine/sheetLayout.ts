// Keep original pages for printing, archives and analysis. Only the two-system
// reader asks the engraver for shorter lines on narrow screens.
export type SheetLoader = (compact?: boolean) => Promise<string[]>;

export function sheetLayouts(render: (compact: boolean) => Promise<string[]>): SheetLoader {
  const layouts = new Map<boolean, Promise<string[]>>();
  const load: SheetLoader = (compact = false) => {
    const cached = layouts.get(compact);
    if (cached) return cached;
    const pages = render(compact).catch((error) => {
      layouts.delete(compact);
      // Some editions specify their own page geometry or unbreakable lines.
      if (compact) return load();
      throw error;
    });
    layouts.set(compact, pages);
    return pages;
  };
  return load;
}

const narrowScreen = '(max-width: 560px)';
export const compactScore = () => window.matchMedia(narrowScreen).matches;

export function watchScoreWidth(changed: () => void) {
  const query = window.matchMedia(narrowScreen);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}

const shortLandscape = '(orientation: landscape) and (max-height: 500px)';
export const singleSystemScore = () => window.matchMedia(shortLandscape).matches;

export function watchScoreHeight(changed: () => void) {
  const query = window.matchMedia(shortLandscape);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}
