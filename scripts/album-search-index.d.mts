import type { Plugin } from 'vite';
import type { PrecomputedAlbumSearchIndex } from '../src/components/repertoire/albumSearchNormalize';

export function computeBuildAlbumSearchIndex(root?: string): PrecomputedAlbumSearchIndex;
export function albumSearchIndex(): Plugin;
