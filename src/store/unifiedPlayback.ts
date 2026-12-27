import { create } from 'zustand';
import { editorHref, isPublicScoreId, sharedTake, studioHref } from '../navigation';
import { albums, currentTime as recordCurrentTime, useRecords } from './recordPlayer';

export type PerformanceSourceMode = 'recording' | 'rubato' | 'original';

export interface StudyQueueControls {
  previous?: () => void;
  next?: () => void;
  hasPrevious?: boolean;
  hasNext?: boolean;
}

interface UnifiedPlaybackState {
  /** Requested performance source mode for the active Listening & Study piece. */
  sourceMode: PerformanceSourceMode;
  /** Optional queue prev/next handlers registered by Listening & Study when an album/playlist is active. */
  queue: StudyQueueControls | null;
  setSourceMode: (mode: PerformanceSourceMode) => void;
  setQueue: (queue: StudyQueueControls | null) => void;
}

export const useUnifiedPlayback = create<UnifiedPlaybackState>((set) => ({
  sourceMode: 'recording',
  queue: null,
  setSourceMode: (sourceMode) => set({ sourceMode }),
  setQueue: (queue) => set({ queue }),
}));

/**
 * Resolve the target href for the bottom transport bar's now-playing link.
 * Casual listeners always return to Listening & Study (/editor/<id>);
 * only explicit shared takes (/studio/<shareId>) link to /studio/<shareId>.
 */
export function resolveNowPlayingHref(pieceId?: string | null, pathname?: string): string {
  const shareId = sharedTake(pathname);
  if (shareId) return studioHref(shareId);
  if (isPublicScoreId(pieceId)) return editorHref(pieceId);
  return '/editor';
}

/**
 * Resolve the target href for the offline availability badge.
 * Routes returning offline listeners to the last cached piece in Listening & Study
 * or to My music (/records) — never to /studio.
 */
export function resolveOfflineHref(): string {
  try {
    const recent = JSON.parse(localStorage.getItem('pianora.lastPiece') || 'null');
    if (isPublicScoreId(recent?.id)) return editorHref(recent.id);
  } catch {
    /* Private browsing may disable localStorage. */
  }
  const latestRecord = useRecords.getState().recent[0];
  if (latestRecord && albums[latestRecord.index]) {
    return editorHref(albums[latestRecord.index].score);
  }
  return '/records';
}

/**
 * Find the featured recording index for a score ID, or -1 if not a featured recording.
 */
export function featuredIndexForScore(scoreId?: string | null): number {
  if (!scoreId) return -1;
  return albums.findIndex((album) => album.score === scoreId);
}

/**
 * Read the active playback clock from the featured recording engine.
 */
export function activeRecordTime(): number {
  return recordCurrentTime();
}
