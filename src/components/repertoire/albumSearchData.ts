import type { PrecomputedAlbumSearchIndex } from './albumSearchNormalize';

// In Node, Vitest, and Workers, indexAlbums falls back to lazy normalization.
// Vite builds replace this module via scripts/album-search-index.mjs so the
// precomputed search index is emitted as a hashed static JSON asset (?url&no-inline)
// and fetched in parallel with catalog/works/albums.json.
export async function fetchAlbumSearchIndex(): Promise<PrecomputedAlbumSearchIndex | null> {
  return null;
}
