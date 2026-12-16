import { parseMidi, writeMidi } from 'midi-file';
import { keyNames } from './harmony';
import { Midi } from '@tonejs/midi';
import type { TakeRecord } from '../store/useStudioStore';
import { takeModelNames } from './performance/types';
import type { SimpleNote } from './arpeggio';

export function finalTakeMidi(take: TakeRecord, header: Midi['header']) {
  if (take.finalMidi) return take.finalMidi;
  return take.midi
    ? notesToMidiBytes(take.midi.restored, takeModelNames[take.model], take.midi.pedals,
      take.model === 'pianist' ? header : undefined)
    : notesToMidiBytes(take.restoredNotes, 'final_restored');
}

// @tonejs/midi 2.0.28 writes the key index plus seven. MIDI needs the
// signed number of fifths (-7..7). Repair only the key events on export.
export function scoreMidiBytes(midi: Midi) {
  const bytes = new Uint8Array(midi.toArray());
  const signatures = midi.header.keySignatures;
  if (!signatures.length) return bytes;
  const data = parseMidi(bytes);
  let i = 0;
  for (const event of data.tracks[0]) {
    if (event.type !== 'keySignature') continue;
    const key = keyNames.indexOf(signatures[i++].key);
    event.key = key < 0 ? 0 : key - 7;
  }
  return new Uint8Array(writeMidi(data));
}

/** Serialize SimpleNote[] back to a standard downloadable .mid Uint8Array */
export function notesToMidiBytes(
  notes: SimpleNote[], name = 'PianoFlow', pedals: import('./performance/types').Pedal[] = [],
  scoreHeader?: Midi['header'],
): Uint8Array {
  const midi = new Midi();
  if (scoreHeader) {
    const { ppq, tempos, timeSignatures } = scoreHeader;
    midi.header.fromJSON({ ...midi.header.toJSON(), ppq, tempos, timeSignatures });
  } else {
    midi.header.setTempo(120);
  }
  const tr = midi.addTrack();
  tr.name = name;
  tr.instrument.number = 0;
  for (const n of notes) {
    tr.addNote({
      midi: n.p,
      time: n.s,
      duration: n.d,
      velocity: Math.max(0.01, Math.min(1.0, n.v / 127)),
    });
  }
  for (const cc of pedals) tr.addCC({number:cc.number,time:cc.time,value:cc.value/127});
  return midi.toArray();
}

/**
 * Create a realistic built-in "Romantic Master Intro" performance MIDI from any score
 * (so users can immediately test Mode 7 Style Relay even without supplying an external .mid file).
 */
export function synthesizeRomanticDemoMidi(
  scoreMidi: Midi,
  style: 'debussy_poetic' | 'horowitz_dramatic' = 'debussy_poetic',
): Midi {
  const out = new Midi();
  out.header.setTempo(120);
  const tr = out.addTrack();
  const notes: Array<{ midi: number; time: number; dur: number; vel: number }> = [];
  for (const t of scoreMidi.tracks) {
    for (const n of t.notes) {
      notes.push({ midi: n.midi, time: n.time, dur: n.duration, vel: n.velocity });
    }
  }
  notes.sort((a, b) => a.time - b.time || a.midi - b.midi);

  let warpedT = 0;
  let prevRawT = notes.length ? notes[0].time : 0;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    const dtRaw = Math.max(0, n.time - prevRawT);
    prevRawT = n.time;

    // Expressive rubato curve + melody voicing + lush sustain
    const phrasePhase = (i % 16) / 16;
    const rubato =
      style === 'debussy_poetic'
        ? 1.24 + 0.18 * Math.sin(phrasePhase * Math.PI * 2) // slower, dreamy rubato
        : 0.84 - 0.12 * Math.sin(phrasePhase * Math.PI * 2); // urgent, virtuosic drive
    warpedT += dtRaw * rubato;

    // Right-hand melody singing slightly louder than accompaniment
    const melodyBoost = n.midi >= 64 ? 0.14 : -0.06;
    const baseVel = style === 'debussy_poetic' ? 0.36 : 0.68;
    const dynArch = 0.14 * Math.sin(phrasePhase * Math.PI);
    const vel = Math.max(0.14, Math.min(0.96, baseVel + melodyBoost + dynArch));
    const susScale = style === 'debussy_poetic' ? 1.85 : 1.15;

    tr.addNote({
      midi: n.midi,
      time: warpedT,
      duration: Math.max(0.08, n.dur * rubato * susScale),
      velocity: vel,
    });
  }
  return out;
}
