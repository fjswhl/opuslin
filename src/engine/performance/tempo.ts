import type { InputNote, TempoAnchor } from './types';

function hasTempoDirection(n: InputNote) {
  const words = n.tempoWords;
  // Absolute indications such as Allegro define the reference. Relative
  // directions can persist in the input long after the phrase has ended.
  return !!(words?.[1] || words?.[2] || words?.[3]) && n.quarter - n.tempoStart < 16;
}

// Seconds per quarter. Separate a slow drift in log tempo from the shape
// of each phrase. Use musical distance, not a fixed count of notes: a trill
// shouldn't outweigh several measures of sustained chords.
export function calibratedBeats(notes: InputNote[], beats: number[][], raw: Float32Array[]) {
  let soundingUntil = 0;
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
    // A rest in one hand doesn't interrupt the other hand or a tied note.
    // Require an actual rest sign so staccato alone doesn't break a phrase.
    let restLength = 0, hold = false, directed = false;
    for (const index of indices) {
      const note = notes[index];
      soundingUntil = Math.max(soundingUntil, note.quarter + note.length);
      restLength = Math.max(restLength, note.followingRest ?? 0);
      hold ||= !!(note.notation[4] || note.fermataRest);
      directed ||= hasTempoDirection(note);
    }
    const gap = next ? next.quarter - n.quarter : 0;
    const silent = next ? Math.max(0, Math.min(restLength, next.quarter - soundingUntil)) : 0;
    const rest = gap > 0 ? span * silent / gap : 0;
    return { at: n.quarter, reference, span, rest, hold, directed, deviation: Math.log(period / reference) };
  });
  const radius = 16;
  let start = 0;
  const model = pulse.map(({ at, reference, deviation }) => {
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
    return Math.max(0.62, Math.min(1.8, relative));
  });
  // Work in relative time, never absolute BPM. Preserve a fermata, and
  // leave room for a written ritardando or accelerando to develop.
  const bounded = model.map((stretch, i) => {
    const { hold, directed } = pulse[i];
    if (hold) return stretch;
    const limit = directed ? 0.42 : 0.14;
    return 1 + limit * Math.tanh((stretch - 1) / limit);
  });
  function connected(i: number) {
    const a = pulse[i], b = pulse[i + 1];
    return a && b && !a.rest && !a.hold && !b.hold && a.directed === b.directed && a.reference === b.reference;
  }
  let written = 0, natural = 0, even = 0, expressive = 0;
  const tempo: TempoAnchor[] = [];
  const periods = pulse.map(({ reference, span, rest, hold }, i) => {
    tempo.push([natural, even, expressive]);
    let stretch = bounded[i];
    if (connected(i - 1)) stretch += 0.2 * (bounded[i - 1] - bounded[i]);
    if (connected(i)) stretch += 0.2 * (bounded[i + 1] - bounded[i]);
    // Give the cadence a breath, but don't stretch an entire silent
    // measure by the last chord's rubato. A written fermata may linger.
    const breath = hold ? rest : Math.min(rest, reference) * 0.6;
    written += span;
    natural += span + (stretch - 1) * (span - rest + breath);
    even += hold ? span * stretch : span;
    expressive += span * model[i];
    return reference * stretch;
  });
  // Limit overall drift to 5%. Matching the endpoints also keeps the
  // rubato control independent of the studio's overall speed control.
  const total = Math.max(0.95 * written, Math.min(1.05 * written, natural));
  const scale = natural ? total / natural : 1;
  for (const anchor of tempo) {
    anchor[0] = 0.5 + anchor[0] * scale;
    anchor[1] = 0.5 + anchor[1] * (even ? total / even : 1);
    anchor[2] = 0.5 + anchor[2] * (expressive ? total / expressive : 1);
  }
  return { periods: periods.map(p => p * scale), tempo };
}
