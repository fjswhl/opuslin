// Share the device context with the lazy score engine. A touch browser may
// only unlock output during the tap, before a module or score can be fetched.
let context: AudioContext | undefined;

export function playbackContext() {
  return context ??= new AudioContext({ sampleRate: 44100, latencyHint: 'interactive' });
}

export function unlockPlayback() {
  try {
    const output = playbackContext();
    if (output.state !== 'running') void output.resume().catch(() => {});
  } catch { /* The editor can still open and offer a retry. */ }
}
