import attacksUrl from '../assets/piano-attacks.bin?url';
import { pianoPlayer } from './instances';
import { decodeBank, loadKeyBank } from './keyBank';

export function createKeyboardSound(signal: AbortSignal) {
  // The short attacks travel with the keyboard. Only switch to longer samples
  // for future strikes, never restart a note that is already sounding.
  let bank: Awaited<ReturnType<typeof decodeBank>> | undefined;
  const attacks = fetch(attacksUrl, { signal }).then(async (response) => {
    if (!response.ok) throw new Error('Missing piano attacks');
    const samples = await decodeBank(await response.arrayBuffer());
    bank ??= samples;
  });
  const full = loadKeyBank().then((samples) => {
    if (!signal.aborted) bank = samples;
  });
  const ready = Promise.any([attacks, full]).catch(() => {});

  // Keep manual voices independent of playback's pedal, note-off and stop events.
  return function strike(pitch: number, delay: number) {
    const ctx = pianoPlayer.audioContext();
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    let held = true;
    let release: (() => void) | undefined;

    function play() {
      const sample = bank?.find((zone) => pitch >= zone.min && pitch <= zone.max);
      if (!sample || signal.aborted) return;
      const start = ctx.currentTime + delay;
      const voice = ctx.createBufferSource();
      voice.buffer = sample.buffer;
      voice.playbackRate.value = 2 ** ((pitch - sample.root) / 12);
      const envelope = ctx.createGain();
      envelope.gain.value = 0.36;
      voice.connect(envelope).connect(ctx.destination);
      voice.start(start, sample.offset);
      release = () => {
        // Allow even a key crossed in a single frame to finish its attack.
        const damp = Math.max(ctx.currentTime, start + 0.065);
        envelope.gain.setTargetAtTime(0, damp, 0.032);
        voice.stop(damp + 0.2);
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
