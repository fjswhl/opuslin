// Only public playback attempts. Never send a title, a track, an exact
// timestamp, an exception, a user/session key, or the current page URL.
type Source = 'record' | 'score';
let pending: { source: Source; start: number; timer: number } | undefined;

export function cancelStart() {
  clearTimeout(pending?.timer);
  pending = undefined;
}
export function measureStart(source: Source) {
  cancelStart();
  if (navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
  pending = { source, start: performance.now(), timer: window.setTimeout(() => finishStart(source, 'timeout'), 30000) };
}
export function finishStart(source: Source, outcome?: 'error' | 'timeout') {
  if (!pending || pending.source !== source) return;
  const elapsed = performance.now() - pending.start;
  cancelStart();
  const bucket = outcome ?? (elapsed < 1000 ? 'fast' : elapsed < 3000 ? 'normal' : elapsed < 10000 ? 'delayed' : 'slow');
  void fetch('/api/playback', {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    priority: 'low',
    headers: { 'X-Opuslin-Playback': source + '/' + bucket },
  } as RequestInit).catch(() => {});
}
