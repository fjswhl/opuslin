export interface IndexablePlaylistTrack {
  id: string;
  composer: string;
  titleZh: string;
  titleEn: string;
  subtitleZh?: string;
  subtitleEn?: string;
}

export interface IndexablePlaylist {
  id: string;
  category: string;
  title: string;
  tagline?: string;
  description?: string;
  i18n?: Record<string, { title?: string; tagline?: string; description?: string }>;
  tracks?: readonly IndexablePlaylistTrack[];
}

export interface IndexableSet {
  id: string;
  albumId: string;
  kind: string;
  genre: string;
  composer: string;
  title: string;
  enTitle?: string;
  caption?: string;
  i18n?: Record<string, { title?: string; caption?: string }>;
}

export interface IndexableGuide {
  id: string;
  scoreId: string;
  albumId: string;
  composer: string;
  pieceZh: string;
  pieceEn?: string;
  title: string;
  note?: string;
  i18n?: Record<string, { title?: string; note?: string; piece?: string }>;
}

export const CATEGORY_SEARCH_ALIASES: Record<string, string[]>;
export const GENRE_SEARCH_ALIASES: Record<string, string[]>;

export function allComposerSearchAliases(id: string): string[];
export function normalizeComposerKey(value: string): string;
export function tokenizeSearch(text: string): string[];
export function quoteFtsTerm(term: string): string;
export function computePlaylistSearchText(playlist: IndexablePlaylist): string;
export function computeSetSearchText(set: IndexableSet): string;
export function computeGuideSearchText(guide: IndexableGuide): string;
