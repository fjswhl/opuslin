import attacksUrl from '../assets/abbey-attacks.bin?url&inline';
import bankUrl from '../assets/abbey-keys.bin?url';
import { pianoPlayer } from './instances';

// Both banks are rendered by scripts/render-keyboard.mjs. Keep the original
// Abbey Steinway D sample boundaries, including the asymmetric end zones.
async function decodeBank(bytes: ArrayBuffer) {
  const decoder = new OfflineAudioContext(2, 1, 32000);
  const view = new DataView(bytes);
  const zones = [];
  for (let pos = 0; pos < bytes.byteLength;) {
    const min = view.getUint8(pos), max = view.getUint8(pos + 1), root = view.getUint8(pos + 2);
    const size = view.getUint32(pos + 3, true);
    pos += 7;
    zones.push(decoder.decodeAudioData(bytes.slice(pos, pos + size)).then(buffer => {
      // Skip any priming silence left by the browser's MP3 decoder.
      const onset = buffer.getChannelData(0).findIndex(value => Math.abs(value) > .004);
      return { min, max, root, buffer, offset: Math.max(0, onset / buffer.sampleRate - .002) };
    }));
    pos += size;
  }
  return Promise.all(zones);
}

export function createKeyboardSound(signal: AbortSignal) {
  // The short attacks travel with the keyboard. Only switch to longer samples
  // for future strikes, never restart a note that is already sounding.
  let bank: Awaited<ReturnType<typeof decodeBank>> | undefined;
  const encoded = attacksUrl.slice(attacksUrl.indexOf(',') + 1);
  const attacks = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  const ready = decodeBank(attacks.buffer).then(samples => { bank ??= samples; }).catch(() => {});
  void fetch(bankUrl, { signal }).then(async response => {
    if (!response.ok) return;
    const bytes = await response.arrayBuffer();
    signal.throwIfAborted();
    bank = await decodeBank(bytes);
  }).catch(() => { /* Short Abbey notes also work offline. */ });

  // Keep manual voices independent of playback's pedal, note-off and stop events.
  return function strike(pitch: number, delay: number) {
    const ctx = pianoPlayer.audioContext();
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    let held = true;
    let release: (() => void) | undefined;

    function play() {
      const sample = bank?.find(zone => pitch >= zone.min && pitch <= zone.max);
      if (!sample || signal.aborted) return;
      const start = ctx.currentTime + delay;
      const voice = ctx.createBufferSource();
      voice.buffer = sample.buffer;
      voice.playbackRate.value = 2 ** ((pitch - sample.root) / 12);
      const envelope = ctx.createGain();
      envelope.gain.value = .36;
      voice.connect(envelope).connect(ctx.destination);
      voice.start(start, sample.offset);
      release = () => {
        // Allow even a key crossed in a single frame to finish its attack.
        const damp = Math.max(ctx.currentTime, start + .065);
        envelope.gain.setTargetAtTime(0, damp, .032);
        voice.stop(damp + .2);
      };
      if (!held) release();
    }
    if (bank) play();
    else void ready.then(play);

    return () => {
      if (ctx.state !== 'running') void ctx.resume().catch(() => {});
      held = false;
      release?.();
    };
  };
}
