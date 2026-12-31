import type { Note } from '@tonejs/midi/dist/Note';
import { analyzeHarmony, keyNames, type HarmonyEvent } from './harmony';
import { mod, modes, modeSignature, type Arrangement } from './modes';
import type { Edition } from './transpose';

function lastAt<T>(events: T[], tick: number, start: (e: T) => number): number {
  let l = 0,
    r = events.length;
  while (l < r) {
    const m = (l + r) >>> 1;
    if (start(events[m]) <= tick) l = m + 1;
    else r = m;
  }
  return l - 1;
}

// Trace each voice separately. For block chords use the closest member of the
// adjacent attack, rather than interpreting simultaneous thirds as a run.
function voiceMotion({ scoreMidi, performanceMarks }: Edition['piece']) {
  const down = new Set<Note>();
  const chromatic = new Set<Note>();
  const neighbours = new Map<Note, Note[]>();
  for (const track of scoreMidi.tracks) {
    const voices = new Map<number, Note[][]>();
    for (const n of track.notes) {
      const id = performanceMarks?.get(n)?.voice ?? 0;
      const groups = voices.get(id) ?? [];
      if (groups.at(-1)?.[0].ticks !== n.ticks) groups.push([]);
      groups.at(-1)!.push(n);
      voices.set(id, groups);
    }
    for (const groups of voices.values())
      groups.forEach((group, i) => {
        for (const note of group) {
          const nearest = (notes?: Note[]) =>
            notes?.reduce((a, b) =>
              Math.abs(b.midi - note.midi) < Math.abs(a.midi - note.midi) ? b : a,
            );
          const next = nearest(groups[i + 1]),
            prev = nearest(groups[i - 1]);
          const close = [prev, next].filter(
            (n): n is Note =>
              !!n &&
              Math.abs(n.ticks - note.ticks) <= scoreMidi.header.ppq &&
              Math.abs(n.midi - note.midi) === 1,
          );
          if (close.length) neighbours.set(note, close);
          // A chromatic run needs more distinct pitches than the new scale
          // may provide. Keep the run intact rather than retriggering a key.
          if (close.length === 2 && prev!.midi !== next!.midi) {
            chromatic.add(note);
            for (const n of close) chromatic.add(n);
          }
          if (
            next && next.ticks - note.ticks <= scoreMidi.header.ppq * 2 && next.midi !== note.midi
              ? next.midi < note.midi
              : prev && prev.midi > note.midi
          )
            down.add(note);
        }
      });
  }
  return { down, chromatic, neighbours };
}

export function planMode(original: Edition, semitones: number, { mode, smart }: Arrangement) {
  const { scoreMidi: midi, writtenChords } = original.piece;
  const { scale } = modes[mode];
  const keys = midi.header.keySignatures
    .map(({ ticks, key, scale }) => {
      const fifths = keyNames.indexOf(key) - 7;
      if (fifths < -7) throw Error('Unknown key');
      const minor = scale === 'minor';
      return {
        ticks,
        tonic: mod(7 * fifths + (minor ? 9 : 0)),
        source: minor ? modes.minor.scale : modes.major.scale,
        target: modeSignature(fifths, minor, semitones, mode),
      };
    })
    .sort((a, b) => a.ticks - b.ticks);
  if (!keys.length) throw Error('Missing key signature');
  const at = (tick: number) =>
    keys[
      Math.max(
        0,
        lastAt(keys, tick, (k) => k.ticks),
      )
    ];
  const harmony = smart ? analyzeHarmony(midi, writtenChords) : [];
  const motion = mode === 'melodic' || smart ? voiceMotion(original.piece) : undefined;
  const fifth = (event: HarmonyEvent, tonic: number) =>
    event.chord.root === mod(tonic + 7) &&
    ['major', 'dominant', 'dominant-ninth', 'minor', 'minor-seventh'].includes(event.chord.kind);

  function map(p: number, tick: number, down = false) {
    const key = at(tick);
    const relative = mod(p - key.tonic);
    const base = p - relative + semitones;
    const degree = key.source.indexOf(relative);
    if (scale.length === 5) {
      // Include the next octave. Never leave a foreign passing note in
      // a pentatonic part. Voice motion breaks equidistant ties.
      const choices = [...scale, 12];
      return (
        base +
        choices.reduce((a, b) =>
          Math.abs(relative - b) < Math.abs(relative - a) ||
          (smart && !down && Math.abs(relative - b) === Math.abs(relative - a))
            ? b
            : a,
        )
      );
    }
    const target = mode === 'melodic' && down ? modes.minor.scale : scale;
    if (smart && (mode === 'minor' || mode === 'melodic') && (relative === 10 || relative === 11)) {
      const i = lastAt(harmony, tick, (e) => e.tick);
      const chord = harmony[i],
        next = harmony[i + 1];
      // Keep the leading tone on V(7) resolving to the local tonic. A
      // seventh in an ordinary descending line remains diatonic.
      if (
        chord &&
        tick < chord.end &&
        fifth(chord, key.tonic) &&
        next?.chord.root === key.tonic &&
        next.tick - chord.end <= midi.header.ppq &&
        at(next.tick) === key
      )
        return base + 11;
    }
    // Raised sixth and seventh are common minor inflections. Other
    // chromatic notes keep their distance from the local tonic.
    if (degree < 0 && key.source === modes.minor.scale && (relative === 9 || relative === 11))
      return base + target[relative === 9 ? 5 : 6];
    return base + (degree < 0 ? relative : target[degree]);
  }
  function voicePitch(note: Note) {
    const pitch = map(note.midi, note.ticks, motion?.down.has(note));
    if (!smart || !motion || scale.length === 5) return pitch;
    if (motion.chromatic.has(note)) return note.midi + semitones;
    const key = at(note.ticks);
    if (!key.source.includes(mod(note.midi - key.tonic))) {
      for (const n of motion.neighbours.get(note) ?? []) {
        if (at(n.ticks) !== key || !key.source.includes(mod(n.midi - key.tonic))) continue;
        const adjacent = motion.chromatic.has(n)
          ? n.midi + semitones
          : map(n.midi, n.ticks, motion.down.has(n));
        if (pitch === adjacent) return adjacent + note.midi - n.midi;
      }
    }
    return pitch;
  }
  const heads = new Map<number, { pitch: number; tick: number }>();
  const pitches = new Map<Note, number>();
  const notes = midi.tracks
    .flatMap((t) => t.notes)
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
  for (const note of notes) {
    const ids = original.importedScore?.xmlPositions?.heads.get(note);
    const attack = ids && heads.get(ids[0]);
    const pitch = attack?.pitch ?? voicePitch(note);
    if (pitch < 21 || pitch > 108) throw new RangeError('Outside piano range');
    pitches.set(note, pitch);
    for (const id of ids ?? []) heads.set(id, attack ?? { pitch, tick: note.ticks });
  }
  return { notes, keys, mode, semitones, at, map, pitches, heads };
}
export type ModePlan = ReturnType<typeof planMode>;
