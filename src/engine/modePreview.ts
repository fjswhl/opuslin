import { pianoPlayer } from './instances';
import { loadKeyBank } from './keyBank';
import { planMode } from './modePlan';
import type { Arrangement } from './modes';
import type { Edition } from './transpose';

// Use the keyboard's sample bank on a separate bus. No temporary replacement
// of the selected take, playhead, pedal state, or the player's end callback.
export async function previewMode(
  original: Edition,
  at: number,
  semitones: number,
  arrangement: Arrangement | undefined,
  signal: AbortSignal,
  onStart?: (duration: number) => void,
) {
  const ctx = pianoPlayer.audioContext();
  const [, bank] = await Promise.all([ctx.resume(), loadKeyBank()]);
  signal.throwIfAborted();
  const plan = arrangement && planMode(original, semitones, arrangement);
  const notes =
    plan?.notes ??
    original.piece.scoreMidi.tracks.flatMap((t) => t.notes).sort((a, b) => a.ticks - b.ticks);
  const start = notes.find((n) => n.time >= at - 0.04)?.time ?? notes[0].time;
  const when = ctx.currentTime + 0.05;
  const bus = ctx.createGain();
  bus.connect(ctx.destination);
  const voices: AudioBufferSourceNode[] = [];
  let end = 0;
  for (const note of notes) {
    const offset = note.time - start;
    if (offset < 0) continue;
    if (offset >= 10) break;
    const p = plan ? plan.pitches.get(note) : note.midi + semitones;
    if (p === undefined) continue;
    const zone = bank.find((z) => p >= z.min && p <= z.max);
    if (!zone) continue;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = zone.buffer;
    source.playbackRate.value = 2 ** ((p - zone.root) / 12);
    gain.gain.value = 0.36 * note.velocity;
    const release = Math.min(10, offset + Math.max(0.08, note.duration));
    gain.gain.setTargetAtTime(0, when + release, 0.044);
    source.connect(gain).connect(bus);
    source.start(when + offset, zone.offset);
    source.stop(when + release + 0.25);
    voices.push(source);
    end = Math.max(end, release);
  }
  const duration = Math.max(0.4, end + 0.3);
  onStart?.(duration);
  await new Promise<void>((resolve) => {
    function stop() {
      clearTimeout(timer);
      bus.disconnect();
      for (const voice of voices) voice.stop();
      signal.removeEventListener('abort', stop);
      resolve();
    }
    const timer = window.setTimeout(stop, 1000 * duration);
    signal.addEventListener('abort', stop, { once: true });
  });
}
