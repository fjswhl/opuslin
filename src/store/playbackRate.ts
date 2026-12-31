export const MIN_PLAYBACK_RATE = 0.5;
export const MAX_PLAYBACK_RATE = 1.5;
export const DEFAULT_PLAYBACK_RATE = 1.0;
export const PLAYBACK_RATE_STEP = 0.05;
export const PLAYBACK_RATE_PRESETS = [0.5, 0.75, 0.85, 1.0, 1.25, 1.5] as const;

export function clampPlaybackRate(rate: number): number {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return DEFAULT_PLAYBACK_RATE;
  const clamped = Math.max(MIN_PLAYBACK_RATE, Math.min(MAX_PLAYBACK_RATE, rate));
  return Math.round(clamped * 100) / 100;
}

export function formatPlaybackRate(rate: number): string {
  const clamped = clampPlaybackRate(rate);
  const pct = Math.round(clamped * 100);
  return pct % 10 === 0 ? `${clamped.toFixed(1)}x` : `${clamped.toFixed(2)}x`;
}

let sharedRate = DEFAULT_PLAYBACK_RATE;
const listeners = new Set<(rate: number) => void>();

export function getSharedPlaybackRate(): number {
  return sharedRate;
}

export function setSharedPlaybackRate(rate: number): number {
  const next = clampPlaybackRate(rate);
  if (next === sharedRate) return sharedRate;
  sharedRate = next;
  for (const listener of listeners) {
    try {
      listener(sharedRate);
    } catch {
      /* ignore subscriber errors */
    }
  }
  return sharedRate;
}

export function subscribePlaybackRate(listener: (rate: number) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
