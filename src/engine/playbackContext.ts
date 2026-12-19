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
    } catch { /* ignore */ }
  }
  return false;
}

function configureAudioSession() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch { /* ignore browsers without AudioSession API */ }
}

export function playbackContext() {
  configureAudioSession();
  if (context) return context;
  // Let the OS / Bluetooth / CoreAudio run at its native hardware sample rate
  // (usually 48 kHz on phones, iPads and headphones) instead of forcing 44.1 kHz
  // resampling in WebKit, and request a larger buffer on touch devices.
  const latencyHint: AudioContextLatencyCategory = isCompactAudioDevice() ? 'playback' : 'balanced';
  try {
    context = new AudioContext({ latencyHint });
  } catch {
    context = new AudioContext();
  }
  return context;
}

export function unlockPlayback() {
  configureAudioSession();
  try {
    const output = playbackContext();
    if (output.state !== 'running') void output.resume().catch(() => {});
  } catch { /* The editor can still open and offer a retry. */ }
}
