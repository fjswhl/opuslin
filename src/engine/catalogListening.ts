import { readFollowScore, registerFollowScore, type FollowScore } from './followScore';
import { sheetLayouts, type SheetLoader } from './sheetLayout';
import type { Performance } from './performance/types';

// A bounded disk cache for public, content-addressed catalog files only.
// Keep the two layouts separate. A phone never has to load the desktop SVG.
const maxEntries = 40;
const maxBytes = 2 * 1024 * 1024;
const maxChars = 8 * 1024 * 1024;

export function catalogListening(prefix: string, original: SheetLoader, xml: boolean) {
  const cache = caches.open('pianora-listening-v1').catch(() => undefined);
  async function read<T>(kind: string): Promise<T | undefined> {
    try {
      const response = await (await cache)?.match(prefix + kind);
      if (response?.body) {
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
        return await new Response(stream).json();
      }
    } catch {
      // Recompute from the original edition if storage is incomplete.
    }
  }
  async function save(kind: string, value: unknown) {
    try {
      const storage = await cache;
      if (!storage) return;
      const text = JSON.stringify(value);
      if (text.length > maxChars) return;
      const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
      const blob = await new Response(stream).blob();
      if (blob.size > maxBytes) return;
      await storage.put(prefix + kind, new Response(blob));
      const keys = await storage.keys();
      for (const old of keys.slice(0, -maxEntries)) await storage.delete(old);
    } catch {
      // A storage quota or private browsing restriction must never block playback.
    }
  }
  return {
    loadPages: sheetLayouts(async compact => {
      const kind = compact ? 'compact' : 'wide';
      const saved = await read<{ pages: string[]; layout?: FollowScore }>(kind);
      if (Array.isArray(saved?.pages) && saved.pages.length &&
          saved.pages.every(p => typeof p === 'string' && p.includes('</svg>'))) {
        if (!xml) return saved.pages;
        // OSMD stores the bar coordinates separately from the SVG. LilyPond
        // embeds them in each page and needs no separate numeric layout.
        const { pages, layout } = saved;
        if (layout?.pages?.length === pages.length && layout.rows?.length && layout.measures?.length) {
          registerFollowScore(pages, layout);
          return pages;
        }
      }
      const pages = await original(compact);
      if (pages.length && pages.reduce((n, page) => n + page.length, 0) <= maxChars) {
        void save(kind, { pages, layout: xml ? readFollowScore(pages) : undefined });
      }
      return pages;
    }),
    loadTake: (_signal: AbortSignal, variant = 'take') => read<Performance>('take:' + variant),
    saveTake: (result: Performance, variant = 'take') => void save('take:' + variant, result),
  };
}
