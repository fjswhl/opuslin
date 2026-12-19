import type { Performance } from './performance/types';
import { sheetLayouts, type SheetLoader } from './sheetLayout';

// Keep the asset index out of the application shell. Only fetch the current
// edition and the layout actually requested, including after a rotation.
const assets = import.meta.glob<string>('../assets/listening/*.bin', {
  query: '?url&no-inline', eager: true, import: 'default',
});

export function listeningEdition(id: string, digest: string, original: SheetLoader) {
  async function read<T>(kind: string, signal?: AbortSignal, expectedModel?: string): Promise<T | undefined> {
    const url = assets[`../assets/listening/${id}.${kind}.bin`];
    if (!url || typeof DecompressionStream === 'undefined') return;
    try {
      const response = await fetch(url, { signal });
      if (!response.ok || !response.body) return;
      const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
      const pack = await new Response(stream).json();
      if (pack.digest === digest && (!expectedModel || pack.model === expectedModel)) return pack.data;
    } catch {
      // A partially cached release can still be rendered from the source.
      signal?.throwIfAborted();
    }
  }
  return {
    loadPages: sheetLayouts(async compact => {
      const pages = await read<string[]>(compact ? 'compact' : 'wide');
      if (Array.isArray(pages) && pages.length && pages.every(p => typeof p === 'string' && p.includes('</svg>'))
        && pages.some(p => p.includes('data-row-ink'))) return pages;
      return original(compact);
    }),
    loadTake: (signal: AbortSignal, variant?: string) => {
      // Bundled takes correspond to default OpuslinRubato balanced (style 0).
      if (variant && !variant.startsWith('rubato-0-')) return Promise.resolve(undefined);
      return read<Performance>('take', signal, 'rubato');
    },
  };
}
