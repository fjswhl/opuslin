import bankUrl from '../assets/salamander-keys.bin?url';
import { pianoPlayer } from './instances';

// Salamander Grand Piano v3, Alexander Holm (CC BY 3.0). The small bank
// contains independent attacks every six semitones from C1 through C8.
async function loadSamples(signal: AbortSignal) {
  const response = await fetch(bankUrl, { signal });
  if (!response.ok) throw new Error('Keyboard samples unavailable');
  const bytes = await response.arrayBuffer();
  const view = new DataView(bytes);
  const decoder = new OfflineAudioContext(1, 1, 24000);
  const samples = [];
  for (let pos = 0; pos < bytes.byteLength;) {
    signal.throwIfAborted();
    const size = view.getUint32(pos, true);
    pos += 4;
    const buffer = await decoder.decodeAudioData(bytes.slice(pos, pos + size));
    // Trim MP3 priming silence. Different decoders keep different padding.
    const onset = buffer.getChannelData(0).findIndex(value => Math.abs(value) > .008);
    samples.push({ buffer, offset: Math.max(0, onset / buffer.sampleRate - .002) });
    pos += size;
  }
  return samples;
}

export function createKeyboardSound(signal: AbortSignal) {
  let samples: Awaited<ReturnType<typeof loadSamples>> | undefined;
  void loadSamples(signal).then(bank => { samples = bank; }).catch(() => {
    // The keyboard remains playable on a cold start or a missing offline asset.
  });

  // Keep live voices out of the sequencer's note-off, pedal and stop events.
  return function strike(pitch: number, delay: number) {
    const ctx = pianoPlayer.audioContext();
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    const start = ctx.currentTime + delay;
    const envelope = ctx.createGain();
    envelope.connect(ctx.destination);
    const index = Math.max(0, Math.round((pitch - 24) / 6));
    const sample = samples?.[index];
    let voice: AudioScheduledSourceNode;
    if (sample) {
      const source = ctx.createBufferSource();
      source.buffer = sample.buffer;
      source.playbackRate.value = 2 ** ((pitch - (24 + index * 6)) / 12);
      envelope.gain.value = .22;
      source.connect(envelope);
      source.start(start, sample.offset);
      voice = source;
    } else {
      const tone = ctx.createOscillator();
      tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      tone.setPeriodicWave(ctx.createPeriodicWave([0, 0, 0, 0, 0], [0, 1, .42, .16, .07]));
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(.13, start + .004);
      envelope.gain.setTargetAtTime(0, start + .004, .46);
      tone.connect(envelope);
      tone.start(start);
      tone.stop(start + 4);
      voice = tone;
    }
    return () => {
      // Even a tap or an intermediate key crossed within one frame needs
      // enough attack to sound distinct. Damp the string without a click.
      if (ctx.state !== 'running') void ctx.resume().catch(() => {});
      const damp = Math.max(ctx.currentTime, start + .065);
      envelope.gain.setTargetAtTime(0, damp, .032);
      voice.stop(damp + .2);
    };
  };
}
