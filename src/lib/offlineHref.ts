import { editorHref, isPublicScoreId } from '../navigation';
import { albums, useRecords } from '../store/recordPlayer';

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
