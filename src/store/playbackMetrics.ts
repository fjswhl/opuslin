// Only public playback attempts. Never send a title, a track, an exact
// timestamp, an exception, a user/session key, or the current page URL.
import {
  trackPlaybackFailed,
  trackPlaybackStarted,
  type PlaybackMode,
  type StartupBucket,
} from '../lib/analytics';

type Source = 'record' | 'score';
interface StartMeta {
  mode?: PlaybackMode;
  isPublic?: boolean;
  scoreId?: string;
}
let pending: { source: Source; start: number; timer: number; meta?: StartMeta } | undefined;

function isTrackingBlocked(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    (navigator.doNotTrack === '1' ||
      Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl))
  );
}

export function cancelStart() {
  clearTimeout(pending?.timer);
  pending = undefined;
}
export function measureStart(source: Source, meta?: StartMeta, onTimeout?: () => void) {
  cancelStart();
  pending = {
    source,
    start: performance.now(),
    timer: window.setTimeout(() => {
      finishStart(source, 'timeout');
      onTimeout?.();
    }, 30000),
    meta,
  };
}
export function finishStart(source: Source, outcome?: 'error' | 'timeout', meta?: StartMeta) {
  if (!pending || pending.source !== source) return;
  const elapsed = performance.now() - pending.start;
  const info = { ...pending.meta, ...meta };
  cancelStart();
  if (isTrackingBlocked()) return;
  const bucket = outcome ?? (elapsed < 1000 ? 'fast' : elapsed < 3000 ? 'normal' : elapsed < 10000 ? 'delayed' : 'slow');
  void fetch('/api/playback', {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    priority: 'low',
    headers: { 'X-Opuslin-Playback': source + '/' + bucket },
  } as RequestInit).catch(() => {});
  const mode: PlaybackMode = info.mode ?? (source === 'record' ? 'recording' : 'rubato');
  if (outcome) {
    trackPlaybackFailed({ mode, reason: outcome === 'timeout' ? 'timeout' : 'audio_error' });
  } else {
    trackPlaybackStarted({
      mode,
      startupBucket: bucket as StartupBucket,
      isPublic: info.isPublic ?? true,
      scoreId: info.scoreId,
    });
  }
}
