import { sheetLayouts, type SheetLoader } from './sheetLayout';

// Keep the asset index out of the application shell. Only fetch the current
// edition's sheet layout actually requested, including after a rotation.
const assets = import.meta.glob<string>(
  ['../assets/listening/*.compact.bin', '../assets/listening/*.wide.bin'],
  { query: '?url&no-inline', eager: true, import: 'default' },
);

export function listeningEdition(id: string, digest: string, original: SheetLoader) {
  async function read<T>(kind: 'compact' | 'wide', signal?: AbortSignal): Promise<T | undefined> {
    const url = assets[`../assets/listening/${id}.${kind}.bin`];
    if (!url || typeof DecompressionStream === 'undefined') return;
    try {
      const response = await fetch(url, { signal });
      if (!response.ok || !response.body) return;
      const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
      const pack = await new Response(stream).json();
      if (pack.digest === digest) return pack.data;
    } catch {
      // A partially cached release can still be rendered from the source.
      signal?.throwIfAborted();
    }
  }
  return {
    loadPages: sheetLayouts(async (compact) => {
      const pages = await read<string[]>(compact ? 'compact' : 'wide');
      if (
        Array.isArray(pages) &&
        pages.length &&
        pages.every((p) => typeof p === 'string' && p.includes('</svg>')) &&
        pages.some((p) => p.includes('data-row-ink'))
      )
        return pages;
      return original(compact);
    }),
  };
}
