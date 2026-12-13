import { parseMidi, writeMidi } from 'midi-file';
import { keyNames } from './harmony';
import type { Midi } from '@tonejs/midi';
import type { TakeRecord } from '../store/useStudioStore';
import { takeModelNames } from './performance/types';
import { notesToMidiBytes } from './pianoflow';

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
