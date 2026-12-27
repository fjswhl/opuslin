import type { Midi } from '@tonejs/midi';

/**
 * Splits a raw single-track piano MIDI (e.g., Type-0 exports or audio transcriptions) into
 * coherent Right Hand (Track 0) and Left Hand (Track 1) tracks using a moving hand-center
 * and realistic 14-semitone hand-span partition. Preserves every note, exact tick, duration,
 * velocity, and CC64 sustain pedal event.
 */
export function splitSingleTrackPianoMidi(midi: Midi): boolean {
  if (midi.tracks.length !== 1) return false;
  const src = midi.tracks[0];
  if (src.notes.length < 4) return false;
  let minP = 127;
  let maxP = 0;
  for (const n of src.notes) {
    if (n.midi < minP) minP = n.midi;
    if (n.midi > maxP) maxP = n.midi;
  }
  if (maxP - minP < 18 || minP >= 58 || maxP <= 64) return false;

  const sorted = [...src.notes].sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
  const clusterGap = Math.max(1, Math.round(midi.header.ppq / 12));
  const groups: Array<typeof sorted> = [];
  for (const n of sorted) {
    const last = groups[groups.length - 1];
    if (last && n.ticks - last[0].ticks <= clusterGap) last.push(n);
    else groups.push([n]);
  }

  const rhNotes: typeof sorted = [];
  const lhNotes: typeof sorted = [];
  let lhCenter = 48;
  let rhCenter = 72;

  for (const grp of groups) {
    grp.sort((a, b) => a.midi - b.midi);
    const m = grp.length;
    let bestK = 0;
    let bestCost = Infinity;
    for (let k = 0; k <= m; k++) {
      let cost = 0;
      if (k > 0) {
        const lhLo = grp[0].midi;
        const lhHi = grp[k - 1].midi;
        const lhSpan = lhHi - lhLo;
        if (lhSpan > 14) cost += (lhSpan - 14) * 18;
        const lhMean = 0.5 * (lhLo + lhHi);
        cost += Math.abs(lhMean - lhCenter) * 0.75 + Math.max(0, lhHi - 65) * 4.5;
      }
      if (k < m) {
        const rhLo = grp[k].midi;
        const rhHi = grp[m - 1].midi;
        const rhSpan = rhHi - rhLo;
        if (rhSpan > 14) cost += (rhSpan - 14) * 18;
        const rhMean = 0.5 * (rhLo + rhHi);
        cost += Math.abs(rhMean - rhCenter) * 0.75 + Math.max(0, 56 - rhLo) * 4.5;
      }
      if (m === 1) {
        const p = grp[0].midi;
        cost += k === 1 ? Math.max(0, p - 60) * 1.4 : Math.max(0, 60 - p) * 1.4;
      }
      if (cost < bestCost) {
        bestCost = cost;
        bestK = k;
      }
    }
    for (let i = 0; i < bestK; i++) lhNotes.push(grp[i]);
    for (let i = bestK; i < m; i++) rhNotes.push(grp[i]);
    if (bestK > 0) {
      const lhMean = 0.5 * (grp[0].midi + grp[bestK - 1].midi);
      lhCenter = lhCenter * 0.72 + lhMean * 0.28;
    }
    if (bestK < m) {
      const rhMean = 0.5 * (grp[bestK].midi + grp[m - 1].midi);
      rhCenter = rhCenter * 0.72 + rhMean * 0.28;
    }
  }

  if (!rhNotes.length || !lhNotes.length) return false;
  const pedals = (src.controlChanges[64] ?? []).map((cc) => ({ ticks: cc.ticks, value: cc.value }));
  midi.tracks.length = 0;
  const rhTrack = midi.addTrack();
  rhTrack.name = 'Right Hand';
  rhTrack.instrument.number = 0;
  for (const n of rhNotes) {
    rhTrack.addNote({
      midi: n.midi,
      ticks: n.ticks,
      durationTicks: n.durationTicks,
      velocity: n.velocity,
    });
  }
  const lhTrack = midi.addTrack();
  lhTrack.name = 'Left Hand';
  lhTrack.instrument.number = 0;
  for (const cc of pedals) lhTrack.addCC({ number: 64, ticks: cc.ticks, value: cc.value });
  for (const n of lhNotes) {
    lhTrack.addNote({
      midi: n.midi,
      ticks: n.ticks,
      durationTicks: n.durationTicks,
      velocity: n.velocity,
    });
  }
  return true;
}
