import { loadCachedSyncData } from '../../engine/audioCacheSync';
import {
  getPlaybackOriginMs,
  getPlaybackRate,
  getPlaybackTime,
  subscribePlaybackClock,
  usePlaybackStore,
} from '../../store/playbackStore';
import { albums } from '../../store/recordPlayer';
import type { Recording } from '../ScoreNoteSeek';

/**
 * Compatibility shim delegating to `src/engine/audioCacheSync.ts` + unified `playbackStore`.
 * Duplicate `RecordSheet` UI has been retired into unified `ScoreSidebar` + `MusicDesk`.
 */
export async function loadRecording(id: number, signal: AbortSignal): Promise<Recording> {
  const album = albums[id];
  if (!album) throw new Error('Unknown recording index');
  const data = await loadCachedSyncData(album.score, signal);
  return {
    midi: data.midi,
    notes: data.notes,
    duration: data.duration,
    loadPages: data.loadPages,
    time: () => getPlaybackTime(),
    originMs: () => getPlaybackOriginMs(),
    playbackRate: () => getPlaybackRate(),
    seek: (time: number) => usePlaybackStore.getState().seek(time),
    subscribe: subscribePlaybackClock,
  };
}

export default function RecordSheet() {
  return null;
}
