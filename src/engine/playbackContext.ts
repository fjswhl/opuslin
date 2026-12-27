import { primeMediaSessionAudio } from './mediaSession';

// Share the device context with the lazy score engine. A touch browser may
// only unlock output during the tap, before a module or score can be fetched.
let context: AudioContext | undefined;

/**
 * Phones and tablets (including iPadOS Safari in desktop mode) have tighter
 * real-time audio budgets and higher touch/scroll main-thread jitter.
 */
export function isCompactAudioDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (navigator.maxTouchPoints > 0) return true;
  if (typeof matchMedia === 'function') {
    try {
      return matchMedia('(pointer: coarse)').matches;
    } catch {
      /* ignore */
    }
  }
  return false;
}

export function configureAudioSession() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    /* ignore browsers without AudioSession API */
  }
}

export function playbackContext() {
  configureAudioSession();
  if (context && context.state !== 'closed') return context;
  // Use 'playback' on desktop/iOS so CoreAudio & OS mixers allocate a power-efficient,
  // glitch-proof hardware buffer (~20–40 ms) with 4–8x fewer audio-thread wakeups.
  // Keep 'balanced' on Android to avoid AUDIO_OUTPUT_FLAG_DEEP_BUFFER burst stalls.
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  try {
    context = new AudioContext({ latencyHint: isAndroid ? 'balanced' : 'playback' });
  } catch {
    context = new AudioContext();
  }
  return context;
}

export function unlockPlayback() {
  configureAudioSession();
  try {
    primeMediaSessionAudio();
  } catch {
    /* Keep AudioContext unlock resilient even if keepalive priming fails. */
  }
  try {
    const output = playbackContext();
    if (output.state !== 'running') void output.resume().catch(() => {});
  } catch {
    /* The editor can still open and offer a retry. */
  }
}
