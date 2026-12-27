import type { Page, StandMode } from './navigation';

export interface RouteAudioPolicy {
  /** Pause HTMLAudio recording playback (useRecords) when entering this route. */
  pauseRecord: boolean;
  /** Stop/leave Studio or Editor MIDI playback when entering this route. */
  leaveStudio: boolean;
  /** Also leave any active studio session when entering with a shared take ID. */
  leaveStudioOnShare?: boolean;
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
  source: 'record' | 'studio';
  title?: string;
  time?: number;
  href?: string;
  recordIndex?: number;
  scoreId?: string;
}

/**
 * Declarative per-route audio policy covering all 17 routes in `src/navigation.ts`.
 * Routes that hide playback controls or capture live audio (`identify`, `transcribe`, `stand`)
 * pause both recording and studio playback immediately on entry.
 */
const KEEP: RouteAudioPolicy = { pauseRecord: false, leaveStudio: false };
const PAUSE_ALL: RouteAudioPolicy = { pauseRecord: true, leaveStudio: true };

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
  listen: { pauseRecord: false, leaveStudio: true },
  studio: { pauseRecord: true, leaveStudio: false, leaveStudioOnShare: true },
  editor: PAUSE_ALL,
  transcribe: PAUSE_ALL,
  identify: PAUSE_ALL,
  stand: PAUSE_ALL,
};

export function resolveRouteAudioPolicy(
  page: Page,
  hasShareId = false,
): { pauseRecord: boolean; leaveStudio: boolean } {
  const policy = ROUTE_AUDIO_POLICY[page];
  return {
    pauseRecord: policy.pauseRecord,
    leaveStudio: policy.leaveStudio || (hasShareId && Boolean(policy.leaveStudioOnShare)),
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
    stand.mode === 'record' &&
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
