import type { SimpleNote } from '../arpeggio';
import type { Pedal } from './types';

// SoundFont release time (CC72) is channel-wide. Reserve separate piano
// channels for partial damping so a new stroke cannot retime an older voice.
// Use the same channel map for the internal offline sequence only. Downloads
// keep the original finger releases and continuous damper CC64 instead.
export const releaseCC = [64, 116, 120, 123, 125];
export const releaseChannel = (n: SimpleNote) => Math.round((n.pedalRelease ?? 0) * (releaseCC.length - 1));

// The synthesizer plays note events. Extend key releases until pedal-up or the next strike of that key.
export function withSustain(notes: SimpleNote[], pedals: Pedal[], continuous = false): SimpleNote[] {
  const changes = pedals.filter((cc) => cc.number === 64);
  if (!changes.length) return notes.slice();
  const threshold = continuous ? 1 : 64;
  const releases = changes.filter((cc, i) => cc.value < threshold && i > 0 && changes[i - 1].value >= threshold);
  const byPitch = new Map<number, number[]>();
  for (const n of notes) {
    if (!byPitch.has(n.p)) byPitch.set(n.p, []);
    byPitch.get(n.p)!.push(n.s);
  }
  for (const strikes of byPitch.values()) strikes.sort((a, b) => a - b);
  const tail = notes.reduce((last, n) => Math.max(last, n.s + n.d), 0);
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
    const off = n.s + n.d,
      current = after(changes, off, (cc) => cc.time) - 1;
    if (current < 0 || changes[current].value < threshold) return n;
    const strikes = byPitch.get(n.p)!;
    const next = strikes[after(strikes, n.s, (t) => t)] ?? Infinity;
    const up = releases[after(releases, off, (cc) => cc.time)]?.time ?? tail;
    const limit = Math.min(next, up);
    const sustained = { ...n, keyDuration: n.keyDuration ?? n.d, d: Math.max(n.d, limit - n.s) };
    if (!continuous) return sustained;

    // Approximate partial damping with a shorter hold and a slower release
    // envelope. Integrate pressure changes until the damper touches the string.
    let remaining = 1;
    for (let i = current; i < changes.length && changes[i].time < limit; i++) {
      const depth = changes[i].value / 127;
      if (depth >= 1 || depth <= 0) continue;
      const from = Math.max(off, changes[i].time);
      const until = Math.min(limit, changes[i + 1]?.time ?? limit);
      const hold = .1 * depth / ((1 - depth) ** 2);
      if (remaining * hold < until - from) {
        const release = from + remaining * hold;
        sustained.d = release - n.s;
        sustained.pedalRelease = Math.min(depth, (limit - release) / .6);
        break;
      }
      remaining -= (until - from) / hold;
    }
    return sustained;
  });
}
