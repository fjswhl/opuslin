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
  // (usually 48 kHz on phones, iPads and headphones). Always use 'balanced'
  // rather than 'playback': on Android, 'playback' routes to AUDIO_OUTPUT_FLAG_DEEP_BUFFER
  // (~300+ ms latency) which wakes the AudioWorklet in giant 150–540 ms bursts
  // that starve MessagePort-fed worklets and lag score cursor sync.
  try {
    context = new AudioContext({ latencyHint: 'balanced' });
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
