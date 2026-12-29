import type { Midi } from '@tonejs/midi';
import { splitPianoHandsHl } from './hlMidiHandSplit';

/**
 * Splits a raw single-track piano MIDI (e.g., Type-0 exports or audio transcriptions) into
 * coherent Right Hand (Track 0) and Left Hand (Track 1) tracks using the 2-pass non-causal
 * EM-Viterbi HL piano hand splitter (`hlMidiHandSplit.ts`) with biomechanical 14-semitone
 * hand-span and adaptive home-register tracking. Preserves every note, exact tick, duration,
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
  const count = sorted.length;
  const ppq = midi.header.ppq || 480;
  const onsetSec = new Float64Array(count);
  const offsetSec = new Float64Array(count);
  const pitch = new Int32Array(count);
  const velocity = new Float64Array(count);

  for (let i = 0; i < count; i++) {
    const n = sorted[i];
    const t0 = Number.isFinite(n.time) ? n.time : (n.ticks / ppq) * 0.5;
    const dur =
      Number.isFinite(n.duration) && n.duration > 0
        ? n.duration
        : Math.max(0.015, (n.durationTicks / ppq) * 0.5);
    onsetSec[i] = t0;
    offsetSec[i] = t0 + dur;
    pitch[i] = n.midi;
    const v = n.velocity ?? 0.7;
    velocity[i] = v <= 1 ? v * 127 : v;
  }

  const hands = splitPianoHandsHl(onsetSec, offsetSec, pitch, velocity);
  const rhNotes: typeof sorted = [];
  const lhNotes: typeof sorted = [];
  for (let i = 0; i < count; i++) {
    if (hands[i] === 1) rhNotes.push(sorted[i]);
    else lhNotes.push(sorted[i]);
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
