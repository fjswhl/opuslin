import type { SimpleNote } from '../arpeggio';
import type { Pedal } from './types';

// SoundFont release time (CC72) is channel-wide, so partial damping routes
// across ch 0..4 while Una Corda (CC67) is shaped linearly in the audio domain
// (avoiding SoundFont velocity-layer filter cutoffs collapsing quiet high notes).
export const releaseCC = [64, 116, 120, 123, 125];
export const UNDAMPED_TREBLE_MIDI = 89; // F6..C8 have no physical dampers on a concert grand

// Dedicated double-escapement soft-felt repetition channels (ch 6 mid/low, ch 7 extreme treble >= F#6)
// simulate a felt hammer kissing an already-vibrating string on rapid sustained trills:
// gentle ~9 ms attack softening (CC73=72) + clean channel volume compensation (CC7), zero CC74 muffling.
export const SOFT_REPEAT_MID_CHANNEL = 6;
export const SOFT_REPEAT_HIGH_CHANNEL = 7;
export const SOFT_REPEAT_CHANNELS = [
  { ch: SOFT_REPEAT_MID_CHANNEL, cc7: 118, cc72: 114, cc73: 72 },
  { ch: SOFT_REPEAT_HIGH_CHANNEL, cc7: 127, cc72: 116, cc73: 72 },
] as const;

export const releaseChannel = (n: SimpleNote) => Math.round((n.pedalRelease ?? 0) * (releaseCC.length - 1));

export function pianoChannel(n: SimpleNote, resume = false): number {
  if (!resume && n.softRepeat) {
    return n.p >= 90 ? SOFT_REPEAT_HIGH_CHANNEL : SOFT_REPEAT_MID_CHANNEL;
  }
  return (resume ? 10 : 0) + releaseChannel(n);
}

// The synthesizer plays note events. Extend key releases until pedal-up or the next strike of that key.
export function withSustain(notes: SimpleNote[], pedals: Pedal[], continuous = false): SimpleNote[] {
  const changes = pedals.filter((cc) => cc.number === 64);
  const softChanges = pedals.filter((cc) => cc.number === 67);
  const byPitch = new Map<number, number[]>();
  for (const n of notes) {
    if (!byPitch.has(n.p)) byPitch.set(n.p, []);
    byPitch.get(n.p)!.push(n.s);
  }
  for (const strikes of byPitch.values()) strikes.sort((a, b) => a - b);
  const tail = notes.reduce((last, n) => Math.max(last, n.s + n.d), 0);
  const threshold = continuous ? 1 : 64;
  const releases = changes.filter((cc, i) => cc.value < threshold && i > 0 && changes[i - 1].value >= threshold);

  function after<T>(events: T[], time: number, getTime: (v: T) => number) {
    let lo = 0,
      hi = events.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (getTime(events[mid]) <= time) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  return notes.map((n) => {
    // Physical Una Corda (CC67): record soft-pedal depth for linear audio-domain velvet warmth
    // (gentle upper-harmonic warmth above 3 kHz without ever cutting note fundamentals) + gentle dynamic trim.
    let noteVel = n.v;
    let ucDepth = 0;
    if (softChanges.length && n.v <= 88) {
      const ucIdx = after(softChanges, n.s + 0.005, (cc) => cc.time) - 1;
      if (ucIdx >= 0 && softChanges[ucIdx].value >= 58) {
        ucDepth = Math.min(1, softChanges[ucIdx].value / 127);
        noteVel = Math.max(10, Math.round(n.v * (1 - 0.05 * ucDepth)));
      }
    }
    const baseNote: SimpleNote =
      noteVel !== n.v || ucDepth > 0
        ? { ...n, v: noteVel, ...(ucDepth > 0 ? { unaCorda: ucDepth } : {}) }
        : n;

    // Acoustic grand top register (F6 / MIDI 89 and above) has no felt dampers:
    // strings shimmer freely until natural decay or key re-strike.
    const strikes = byPitch.get(n.p)!;
    const next = strikes[after(strikes, n.s, (t) => t)] ?? Infinity;
    if (n.ch !== 9 && n.p >= UNDAMPED_TREBLE_MIDI) {
      const naturalRing = Math.min(next - n.s - 0.005, Math.max(n.d, 2.2));
      if (naturalRing > n.d + 0.02) {
        return {
          ...baseNote,
          keyDuration: baseNote.keyDuration ?? n.d,
          d: naturalRing,
          pedalRelease: Math.max(baseNote.pedalRelease ?? 0, 0.45),
        };
      }
    }

    if (!changes.length) return baseNote;
    const off = n.s + n.d,
      current = after(changes, off, (cc) => cc.time) - 1;
    if (current < 0 || changes[current].value < threshold) return baseNote;
    const up = releases[after(releases, off, (cc) => cc.time)]?.time ?? tail;
    const limit = Math.min(next, up);
    const sustained = { ...baseNote, keyDuration: baseNote.keyDuration ?? n.d, d: Math.max(n.d, limit - n.s) };
    if (!continuous) return sustained;

    // Register-calibrated partial damping: thick copper-wound bass strings hold
    // partial-damper inertia longer (~1.35x) while thin treble strings damp crisply (~0.80x).
    const regNorm = Math.max(0, Math.min(1, (n.p - 40) / 48));
    const regInertia = 1.35 - 0.55 * regNorm;
    let remaining = 1;
    for (let i = current; i < changes.length && changes[i].time < limit; i++) {
      const depth = changes[i].value / 127;
      if (depth >= 1 || depth <= 0) continue;
      const from = Math.max(off, changes[i].time);
      const until = Math.min(limit, changes[i + 1]?.time ?? limit);
      const hold = (0.1 * regInertia * depth) / (1 - depth) ** 2;
      if (remaining * hold < until - from) {
        const release = from + remaining * hold;
        sustained.d = release - n.s;
        sustained.pedalRelease = Math.min(depth, (limit - release) / (0.6 * regInertia));
        break;
      }
      remaining -= (until - from) / hold;
    }
    return sustained;
  });
}
