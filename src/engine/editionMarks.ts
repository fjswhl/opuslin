import type { Midi } from '@tonejs/midi';
import signs from '../assets/score-playback/ornaments.json';
import rolls from '../assets/score-playback/arpeggios.json';
import type { RawArpeggioAnnotation } from './arpeggio';
import { readLilyOrnaments } from './ornaments';

// These tables describe the precompiled MIDI editions only. Other scores
// carry their own annotations from the importer or the LilyPond compiler.
export function editionMarks(id: string, midi: Midi, source: string) {
  const composer = source.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1] ?? '';
  return {
    rawAnnotations: (rolls as Record<string, RawArpeggioAnnotation[]>)[id] ?? [],
    ornaments: readLilyOrnaments(midi, (signs as Record<string, string>)[id] ?? '', composer),
  };
}
