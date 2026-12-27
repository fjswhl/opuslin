// Shared type-only editorial API DTOs for Complete Sets ("整套听") and
// Listening Guides ("跟着谱听"), used by both the Cloudflare Worker
// (`worker/editorial.ts`, `worker/catalog.ts`) and the web client.

import type { PlaylistCover } from './playlistTypes';

export type { PlaylistCover };

export type CuratedSetKind = 'cycle' | 'album';

export interface EditorialSetI18nEntry {
  title?: string;
  caption?: string;
}

export interface EditorialGuideI18nEntry {
  title?: string;
  note?: string;
  piece?: string;
}

export interface CuratedSetSummary {
  id: string;
  kind: CuratedSetKind;
  albumId: string;
  composer: string;
  genre: string;
  featured: boolean;
  sortOrder?: number;
  title: string;
  enTitle: string;
  caption: string;
  i18n?: Record<string, EditorialSetI18nEntry>;
  covers: PlaylistCover[];
  volumeCount: number;
  trackCount: number;
  daCapo?: boolean;
  updatedAt?: number;
}

export interface CuratedSetDetail extends CuratedSetSummary {
  scoreIds: string[];
}

export interface CuratedSetListResponse {
  items: CuratedSetSummary[];
  total: number;
  filteredTotal: number;
  source: 'd1' | 'seed';
}

export interface CuratedGuideItem {
  id: string;
  scoreId: string;
  composer: string;
  albumId: string;
  position: number;
  featured: boolean;
  sortOrder?: number;
  pieceZh: string;
  pieceEn: string;
  title: string;
  note: string;
  i18n?: Record<string, EditorialGuideI18nEntry>;
  cover: PlaylistCover;
  updatedAt?: number;
}

export interface CuratedGuideListResponse {
  items: CuratedGuideItem[];
  total: number;
  filteredTotal: number;
  source: 'd1' | 'seed';
}
