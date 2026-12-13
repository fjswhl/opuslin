import type { InputNote } from './types';

// Seconds per quarter. Separate a slow drift in log tempo from the shape
// of each phrase. Use musical distance, not a fixed count of notes: a trill
// shouldn't outweigh several measures of sustained chords.
export function calibratedBeats(notes: InputNote[], beats: number[][], raw: Float32Array[]) {
  const pulse = beats.map((indices, i) => {
    const n = notes[indices[0]];
    const reference = 60 / n.bpm;
    const period = 60 / 10 ** raw[indices[0]][0];
    // A metronome change can fall inside a rest. The original MIDI
    // clock already integrates these changes, even without an attack.
    const next = beats[i + 1] && notes[beats[i + 1][0]];
    const span = !next
      ? 0
      : n.estimatedTempo || next.estimatedTempo
        ? (next.quarter - n.quarter) * reference
        : next.s - n.s;
    return { at: n.quarter, reference, span, deviation: Math.log(period / reference) };
  });
  const radius = 16;
  let start = 0;
  let written = 0,
    played = 0;
  const periods = pulse.map(({ at, reference, span, deviation }) => {
    while (pulse[start].at < at - radius) start++;
    let weighted = 0,
      weight = 0;
    for (let j = start; j < pulse.length && pulse[j].at < at + radius; j++) {
      const other = pulse[j];
      if (other.reference !== reference) continue;
      const w = 1 - Math.abs(other.at - at) / radius;
      weight += w;
      weighted += w * other.deviation;
    }
    const drift = weighted / weight;
    // Preserve rubato while keeping the local base pulse near the edition.
    const relative = Math.exp(deviation - drift + 0.055 * Math.tanh(drift / 0.12));
    const stretch = Math.max(0.62, Math.min(1.8, relative));
    written += span;
    played += span * stretch;
    return { period: reference * stretch, elapsed: span * stretch };
  });
  // Limit total drift to 5% of written time even on sparse scores. This
  // multiplier is constant across tempo changes and precedes user edits.
  const scale = played > 0 ? (Math.max(0.95, Math.min(1.05, played / written)) * written) / played : 1;
  return periods.map(({ period, elapsed }) => ({ period: period * scale, elapsed: elapsed * scale }));
}
