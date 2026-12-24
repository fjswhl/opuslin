// Shared type-only playlist API DTOs used by both the Cloudflare Worker
// (`worker/playlists.ts`, `worker/seo.ts`) and the web client
// (`src/components/repertoire/playlistCatalog.ts`).

export interface PlaylistI18nEntry {
  title?: string;
  tagline?: string;
  description?: string;
}

export interface PlaylistCoverArt {
  scene:
    | 'night'
    | 'arcade'
    | 'garden'
    | 'mobile'
    | 'peaks'
    | 'ribbons'
    | 'fan'
    | 'bloom'
    | 'rosette'
    | 'stairs'
    | 'collage'
    | 'hills'
    | 'orbit'
    | 'keys';
  paper:
    | 'midnight'
    | 'marine'
    | 'petal'
    | 'cypress'
    | 'dusk'
    | 'parchment'
    | 'saffron'
    | 'lagoon'
    | 'oxblood'
    | 'paprika'
    | 'azure'
    | 'lemon'
    | 'shadow'
    | 'vermilion'
    | 'mint'
    | 'indigo'
    | 'apricot'
    | 'plum'
    | 'sky'
    | 'olive'
    | 'lavender'
    | 'sand'
    | 'forest'
    | 'coal';
  frame: 'bleed' | 'disc' | 'windows' | 'folio';
  notes: number[];
}

export interface PlaylistCover {
  albumId: string;
  title: string;
  subtitle: string;
  art?: PlaylistCoverArt;
}

export interface PlaylistTrack {
  id: string;
  composer: string;
  titleZh: string;
  titleEn: string;
  subtitleZh?: string;
  subtitleEn?: string;
  albumId?: string;
  position?: number;
  seconds?: number;
}

export interface PlaylistSummary {
  id: string;
  category: string;
  featured: boolean;
  sortOrder?: number;
  accent: string;
  title: string;
  tagline: string;
  i18n?: Record<string, PlaylistI18nEntry>;
  covers: readonly PlaylistCover[];
  trackCount: number;
  composerCount: number;
  estimatedMinutes: number;
  updatedAt?: number;
}

export interface PlaylistDetail extends PlaylistSummary {
  description: string;
  tracks: readonly PlaylistTrack[];
  related?: readonly PlaylistSummary[];
}

export interface PlaylistListResponse {
  items: readonly PlaylistSummary[];
  total: number;
  filteredTotal: number;
  categories: readonly { id: string; count: number }[];
  uniqueTracks: number;
  source?: 'd1' | 'seed';
}
