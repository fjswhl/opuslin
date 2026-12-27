import type { PlaybackMode } from '../store/useScoreStore';

const MODE_KEY = 'opuslin.playbackMode';
const VALID_MODES: readonly PlaybackMode[] = ['sequential', 'shuffle', 'repeat-one'];

export function readPlaybackMode(): PlaybackMode {
  try {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved && (VALID_MODES as readonly string[]).includes(saved)) {
      return saved as PlaybackMode;
    }
  } catch {
    /* Private browsing may disable localStorage. */
  }
  return 'sequential';
}

export function savePlaybackMode(mode: PlaybackMode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* Ignore storage quota / privacy errors. */
  }
}

export function nextPlaybackMode(mode: PlaybackMode): PlaybackMode {
  if (mode === 'sequential') return 'shuffle';
  if (mode === 'shuffle') return 'repeat-one';
  return 'sequential';
}
