import type { Page, StandMode } from './navigation';

export interface RouteAudioPolicy {
  /** Pause active playback and release OS MediaSession when entering this route. */
  pausePlayback: boolean;
  /** Stop/replace active playback when entering with a shared take ID (e.g. /studio/:shareId). */
  pauseOnShare?: boolean;
}

export interface StandEntryTarget {
  mode: StandMode;
  id: string;
}

export interface ActivePlaybackState {
  recordPlaying: boolean;
  recordScoreId?: string;
  studioPlaying: boolean;
  studioScoreId?: string;
}

export interface StandAudioPolicy {
  pauseRecord: boolean;
  stopStudio: boolean;
}

export interface PausedAudioNotice {
  scoreId?: string;
  title?: string;
  time?: number;
  href?: string;
  /** True when paused from a Studio-only or custom session rather than a public catalog piece. */
  isStudio?: boolean;
  /** Legacy fields kept optional for smooth transition of callers/tests. */
  source?: 'record' | 'studio' | 'playback';
  recordIndex?: number;
}

/**
 * Declarative per-route audio policy covering all 17 routes in `src/navigation.ts`.
 * Under unified playback, browsing and listening routes preserve active audio seamlessly;
 * only routes that capture live audio or present a silent music stand (`identify`, `transcribe`, `stand`)
 * pause playback and release OS media controls immediately on entry.
 */
const KEEP: RouteAudioPolicy = { pausePlayback: false };
const PAUSE: RouteAudioPolicy = { pausePlayback: true };

export const ROUTE_AUDIO_POLICY: Record<Page, RouteAudioPolicy> = {
  library: KEEP,
  browse: KEEP,
  picks: KEEP,
  works: KEEP,
  composers: KEEP,
  albums: KEEP,
  playlists: KEEP,
  records: KEEP,
  profile: KEEP,
  about: KEEP,
  notFound: KEEP,
  listen: KEEP,
  editor: KEEP,
  studio: { pausePlayback: false, pauseOnShare: true },
  transcribe: PAUSE,
  identify: PAUSE,
  stand: PAUSE,
};

export function resolveRouteAudioPolicy(
  page: Page,
  hasShareId = false,
): { pausePlayback: boolean; pauseOnShare: boolean } {
  const policy = ROUTE_AUDIO_POLICY[page];
  const pauseOnShare = hasShareId && Boolean(policy.pauseOnShare);
  return {
    pausePlayback: policy.pausePlayback || pauseOnShare,
    pauseOnShare,
  };
}

/**
 * Determine whether active background playback should continue when entering Music Stand.
 * Preserves playback when the Stand opens the exact same piece that is already playing in
 * the matching transport (`record` or `track`); pauses background audio otherwise.
 */
export function resolveStandAudioPolicy(
  stand: StandEntryTarget,
  active: ActivePlaybackState,
): StandAudioPolicy {
  const keepRecord =
    (stand.mode === 'record' || stand.mode === 'track') &&
    active.recordPlaying &&
    Boolean(stand.id) &&
    active.recordScoreId === stand.id;
  const keepStudio =
    stand.mode === 'track' &&
    active.studioPlaying &&
    (active.studioScoreId ?? '') === stand.id;

  return {
    pauseRecord: !keepRecord,
    stopStudio: !keepStudio,
  };
}
