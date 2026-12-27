import { parseMidi, writeMidi } from 'midi-file';
import { keyNames } from './keyNames';
import { Midi } from '@tonejs/midi';
import type { TakeRecord } from '../store/useStudioStore';
import { takeModelNames } from './performance/types';
import type { SimpleNote } from './arpeggio';

export function finalTakeMidi(take: TakeRecord) {
  if (take.finalMidi) return take.finalMidi;
  const label = take.model in takeModelNames ? takeModelNames[take.model] : takeModelNames.rubato;
  return take.midi
    ? notesToMidiBytes(take.midi.restored, label, take.midi.pedals)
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
  notes: SimpleNote[],
  name = 'OpuslinRubato',
  pedals: import('./performance/types').Pedal[] = [],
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
  for (const cc of pedals) tr.addCC({ number: cc.number, time: cc.time, value: cc.value / 127 });
  return midi.toArray();
}
