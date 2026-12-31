import type { SimpleNote } from '../arpeggio';
import type { Pedal } from './types';

// SoundFont release time (CC72) is channel-wide, so partial damping routes
// across ch 0..4 (while pianoSynthWorker also refines continuous half-pedal
// release per voice). Una Corda (CC67) is shaped linearly in the audio domain
// (avoiding SoundFont velocity-layer filter cutoffs collapsing quiet high notes).
export const releaseCC = [64, 116, 120, 123, 125];
export const UNDAMPED_TREBLE_MIDI = 89; // F6..C8 have no physical dampers on a concert grand

// Dedicated double-escapement soft-felt repetition channels (ch 6 mid/low, ch 7 extreme treble >= F#6)
// simulate a felt hammer kissing an already-vibrating string on rapid sustained trills:
// gentle ~9 ms attack softening (CC73=72) + clean channel volume compensation (CC7), zero CC74 muffling.
// CC72 stays neutral (64) because superseded same-pitch strikes are damped per-voice on re-strike,
// while final trill landing notes preserve Abbey's full natural concert-grand damper tail.
export const SOFT_REPEAT_MID_CHANNEL = 6;
export const SOFT_REPEAT_HIGH_CHANNEL = 7;
export const SOFT_REPEAT_CHANNELS = [
  { ch: SOFT_REPEAT_MID_CHANNEL, cc7: 118, cc72: 64, cc73: 72 },
  { ch: SOFT_REPEAT_HIGH_CHANNEL, cc7: 127, cc72: 64, cc73: 72 },
] as const;

export interface PedalDepthEvent {
  time: number;
  down: boolean;
  depth: number;
}

/**
 * Physical felt-damper stop time constant (seconds) across a concert grand's damped compass:
 * thick copper-wound bass (~165 ms at A0, ~135 ms at E2) -> tenor (~85 ms at C4) -> crisp treble (~27 ms at E6).
 */
export function registerDamperTau(midi: number): number {
  const u = Math.max(0, Math.min(1, (midi - 21) / (UNDAMPED_TREBLE_MIDI - 1 - 21)));
  return 0.165 * Math.pow(0.164, Math.pow(u, 1.15));
}

/**
 * Extracts a compact, time-sorted continuous sustain-pedal depth stream (`depth ∈ [0, 1]`)
 * from raw CC64 events so the sympathetic resonance & damper physics engines see real half-pedaling
 * and rapid re-pedaling dips instead of a coarse binary approximation.
 */
export function extractPedalDepthEvents(pedals?: readonly Pedal[]): PedalDepthEvent[] {
  if (!pedals?.length) return [];
  const cc64 = pedals.filter((cc) => cc.number === 64).sort((a, b) => a.time - b.time);
  if (!cc64.length) return [];
  const out: PedalDepthEvent[] = [];
  for (let i = 0; i < cc64.length; i++) {
    const cc = cc64[i];
    const depth = Math.max(0, Math.min(1, cc.value / 127));
    const down = depth >= 0.42;
    const prev = out[out.length - 1];
    if (prev && Math.abs(cc.time - prev.time) < 0.004) {
      // Preserve explicit same-tick written harmony clears (`* Ped.` -> CC64=0 then CC64>=42)
      // as a crisp 32 ms damper-touch clear so Sympathetic 3.0 clears the previous chord cleanly!
      if (prev.depth < 0.04 && down) {
        const nextTime = cc64[i + 1]?.time;
        const repressGap =
          nextTime !== undefined && nextTime > cc.time + 0.006
            ? Math.min(0.032, (nextTime - cc.time) * 0.5)
            : 0.032;
        out.push({ time: Math.max(0, cc.time) + repressGap, down, depth });
        continue;
      }
      prev.depth = depth;
      prev.down = down;
      continue;
    }
    if (prev && Math.abs(depth - prev.depth) < 0.02 && down === prev.down) continue;
    out.push({ time: Math.max(0, cc.time), down, depth });
  }
  return out;
}

export const releaseChannel = (n: SimpleNote) =>
  Math.round((n.pedalRelease ?? 0) * (releaseCC.length - 1));

export function pianoChannel(n: SimpleNote, resume = false): number {
  if (!resume && n.softRepeat) {
    return n.p >= 90 ? SOFT_REPEAT_HIGH_CHANNEL : SOFT_REPEAT_MID_CHANNEL;
  }
  return (resume ? 10 : 0) + releaseChannel(n);
}

// The synthesizer plays note events. Extend key releases with register-calibrated
// continuous half-pedaling and physical re-pedaling (catch-pedaling) until damped or re-struck.
export function withSustain(
  notes: SimpleNote[],
  pedals: Pedal[],
  continuous = false,
): SimpleNote[] {
  const changes = pedals.filter((cc) => cc.number === 64).sort((a, b) => a.time - b.time);
  const softChanges = pedals.filter((cc) => cc.number === 67).sort((a, b) => a.time - b.time);
  const byPitch = new Map<number, number[]>();
  for (const n of notes) {
    if (!byPitch.has(n.p)) byPitch.set(n.p, []);
    byPitch.get(n.p)!.push(n.s);
  }
  for (const strikes of byPitch.values()) strikes.sort((a, b) => a - b);
  const tail = notes.reduce((last, n) => Math.max(last, n.s + n.d), 0);
  const threshold = continuous ? 4 : 64;
  const releases = changes.filter(
    (cc, i) => cc.value < threshold && i > 0 && changes[i - 1].value >= threshold,
  );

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
    // Physical Una Corda (CC67): record continuous soft-pedal depth ∈ [0, 1] for linear audio-domain
    // velvet shaping (register-aware upper-harmonic warmth, soft-felt transient cushion, and subtle
    // 2-string stereo intimacy without ever collapsing quiet treble fundamentals) + gentle dynamic trim.
    let noteVel = n.v;
    let ucDepth = 0;
    const ucThreshold = continuous ? 6 : 32;
    if (softChanges.length && n.v <= 88) {
      const ucIdx = after(softChanges, n.s + 0.005, (cc) => cc.time) - 1;
      if (ucIdx >= 0 && softChanges[ucIdx].value >= ucThreshold) {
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
    const off = n.s + n.d;
    const tauDamp = registerDamperTau(n.p);
    let segIdx = after(changes, off, (cc) => cc.time) - 1;
    let remaining = 1.0;

    // Syncopated / late catch-pedal physics: when a substantial bass/low-tenor note (<= Bb3, hold >= 160 ms)
    // lifts just before the pedal drops down (exp(-gap / tauDamp) >= 0.45: up to ~105 ms in bass),
    // the thick copper string is still vibrating strongly and gets caught cleanly by the pedal!
    // Short grace notes (< 160 ms) and upper-register notes (> 58) are never accidentally smeared.
    if (segIdx < 0 || changes[segIdx].value < threshold) {
      if (n.p > 58 || n.d < 0.16) return baseNote;
      const nextIdx = segIdx + 1;
      if (nextIdx >= changes.length) return baseNote;
      const nextEv = changes[nextIdx];
      const gap = nextEv.time - off;
      const minCatchVal = continuous ? 52 : 64;
      if (gap < 0 || gap >= next - off || nextEv.value < minCatchVal) return baseNote;
      const survive = Math.exp(-gap / tauDamp);
      if (survive < 0.45) return baseNote;
      segIdx = nextIdx;
      remaining = survive;
    }

    if (!continuous) {
      const up = releases[after(releases, changes[segIdx].time, (cc) => cc.time)]?.time ?? tail;
      const limit = Math.min(next, up);
      if (limit <= off + 0.005) return baseNote;
      return {
        ...baseNote,
        keyDuration: baseNote.keyDuration ?? n.d,
        d: Math.max(n.d, limit - n.s),
      };
    }

    // Continuous register-aware half-pedaling & rapid flutter/re-pedaling physics:
    // Thick copper-wound bass strings retain vibrational energy through brief flutter-pedal clears
    // (~60-110 ms) and light half-pedal pressure (~1.38x inertia), while thin treble strings damp
    // crisply (~0.78x inertia, ~27-45 ms damper stop) so upper harmonies clear cleanly!
    const regNorm = Math.max(0, Math.min(1, (n.p - 40) / 48));
    const regInertia = 1.38 - 0.6 * regNorm;
    const pedalHorizon = Math.max(tail, changes[changes.length - 1].time);
    const limit = Math.min(next, pedalHorizon);
    const E_CATCH_MIN = 0.3;
    let endTime = limit;
    let releaseSoftness = 0;

    for (let i = segIdx; i < changes.length && changes[i].time < limit; i++) {
      const from = Math.max(off, changes[i].time);
      const until = Math.min(limit, changes[i + 1]?.time ?? limit);
      const dt = until - from;
      const depth = Math.max(0, Math.min(1, changes[i].value / 127));
      // Explicit same-tick written pedal change (`* Ped.` -> CC64=0 followed immediately by CC64>0
      // at the exact same timestamp): clear the prior harmony cleanly at `from` instead of skipping!
      if (dt <= 0) {
        if (depth < 0.04 && i > segIdx && changes[i].time >= off) {
          endTime = from;
          releaseSoftness = 0;
          break;
        }
        continue;
      }

      // 1. Full open pedal (no felt contact)
      if (depth >= 0.94) continue;

      // 2. Pedal lifted (depth < 0.04): distinguish clean harmony lift vs rapid flutter/re-pedal catch!
      if (depth < 0.04) {
        const nextEv = changes[i + 1];
        const nextDepth = nextEv ? nextEv.value / 127 : 0;
        const canReCatch = Boolean(nextEv && nextEv.time < limit && nextDepth >= 0.42);
        if (canReCatch) {
          const afterDip = remaining * Math.exp(-dt / tauDamp);
          if (afterDip >= E_CATCH_MIN) {
            // Bass/tenor string survives the brief flutter clear and is re-caught by the pedal!
            remaining = afterDip;
            continue;
          }
        }
        // Harmony cleared (or treble damped out during flutter): release immediately at damper drop
        // so Abbey's natural damper-release envelope begins cleanly on the beat with zero smear.
        endTime = from;
        releaseSoftness = 0;
        break;
      }

      // 3. True continuous half-pedal (0.04 <= depth < 0.94): register-aware partial felt brushing
      const hold = (0.105 * regInertia * depth) / Math.pow(1 - depth, 2);
      if (remaining * hold < dt) {
        const release = from + remaining * hold;
        endTime = release;
        releaseSoftness = Math.min(
          1,
          Math.max(0.08, Math.min(depth, (limit - release) / (0.6 * regInertia))),
        );
        break;
      }
      remaining -= dt / hold;
    }

    if (endTime <= off + 0.005) return baseNote;
    const sustained: SimpleNote = {
      ...baseNote,
      keyDuration: baseNote.keyDuration ?? n.d,
      d: Math.max(n.d, endTime - n.s),
    };
    if (releaseSoftness > 0.01) {
      sustained.pedalRelease = releaseSoftness;
    }
    return sustained;
  });
}
