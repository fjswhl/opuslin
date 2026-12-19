import type { KeyChoice } from './modes';
import type { Midi } from '@tonejs/midi';
import { parseMidi, writeMidi } from 'midi-file';
import { keyNames } from './harmony';
import { preparePiece } from './piece';
import { parseDirectScoreFile } from './scoreFormat';
import { compactScore } from './sheetLayout';
import { readFollowScore } from './followScore';
import type { ImportedScoreData } from './scoreImport';
import type { Performance } from './performance/types';
import type { RubatoStyleId } from './performance/rubatoStyles';

export interface Edition {
  piece: Awaited<ReturnType<typeof preparePiece>>;
  source: File;
  importedScore: ImportedScoreData | null;
  lyCode: string;
  performance?: Performance;
  rubatoStyleId?: RubatoStyleId;
}
export interface Transposition extends KeyChoice {
  original: Edition;
  current: Edition;
  identity: string;
}

export function pitchRange(original: Edition) {
  let low = -12,
    high = 12;
  function include(p: number) {
    low = Math.max(low, 21 - p);
    high = Math.min(high, 108 - p);
  }
  for (const track of original.piece.scoreMidi.tracks) for (const note of track.notes) include(note.midi);
  for (const note of original.performance?.notes ?? []) include(note.p);
  for (const mark of original.piece.ornaments) {
    for (const pitch of [
      mark.upper,
      mark.lower,
      mark.approach,
      mark.departure,
      mark.tailTurn?.upper,
      mark.tailTurn?.lower,
    ])
      if (pitch !== undefined) include(pitch);
  }
  return { low, high };
}

const minorNames = ['Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#'];
const natural = [0, 2, 4, 5, 7, 9, 11];
const letters = 'CDEFGAB';
const mod = (v: number, d: number) => ((v % d) + d) % d;

// A signed interval is measured from the source every time. Pick a single
// spelling for the whole piece, including subsequent key changes.
export function interval(midi: Midi, semitones: number) {
  const signatures = midi.header.keySignatures;
  const fifths = signatures.map((s) => keyNames.indexOf(s.key) - 7);
  const initial = fifths[0] ?? 0;
  const minor = signatures[0]?.scale === 'minor';
  const candidates = [];
  for (let change = -14; change <= 14; change++) {
    if ((7 * semitones - change) % 12) continue;
    if (Math.abs(initial + change) > 7 || fifths.some((f) => Math.abs(f + change) > 7)) continue;
    candidates.push(change);
  }
  const delta =
    semitones % 12 === 0
      ? 0
      : candidates.sort((a, b) => Math.abs(initial + a) - Math.abs(initial + b) || Math.abs(a) - Math.abs(b))[0];
  if (delta === undefined) return null;
  const key = initial + delta;
  const tonic = (minor ? minorNames : keyNames)[7 + key];
  return {
    delta,
    steps: (semitones * 7 - delta) / 12,
    semitones,
    key,
    minor,
    tonic,
    known: !!signatures.length && !!tonic,
  };
}
export type Interval = NonNullable<ReturnType<typeof interval>>;

export function suggestions(midi: Midi, low: number, high: number) {
  const choices: Interval[] = [];
  for (let n = low; n <= high; n++) {
    const option = interval(midi, n);
    if (option) choices.push(option);
  }
  const rank = (v: Interval) => 2 * Math.abs(v.key) + Math.abs(v.semitones);
  const ordered = choices
    .filter((v) => v.known && v.semitones % 12 !== 0)
    .sort((a, b) => rank(a) - rank(b) || Math.abs(a.key) - Math.abs(b.key));
  const easiest = ordered.filter((v, i) => ordered.findIndex((k) => k.key === v.key) === i).slice(0, 3);
  return { choices, easiest };
}

const accidentalNames = ['flat-flat', 'flat', 'natural', 'sharp', 'double-sharp'];

function transposeAccidental(letter: number, alter: number, steps: number, semitones: number) {
  const to = mod(letter + steps, 7);
  const carry = Math.floor((letter + steps) / 7);
  const diff = natural[letter] + alter + semitones - natural[to] - 12 * carry;
  if (!Number.isInteger(diff) || Math.abs(diff) > 2) throw Error('Unsupported accidental');
  return { to, carry, diff };
}

function shiftOrnamentSigns(note: Element, from: number, steps: number, semitones: number) {
  for (const ornament of note.querySelectorAll('ornaments')) {
    const signs = ornament.querySelectorAll('accidental-mark');
    for (const sign of signs) {
      // Follow readXmlOrnament's convention for a single-neighbour sign.
      const below =
        signs.length === 1 && ornament.querySelector('mordent, inverted-mordent')
          ? !!ornament.querySelector('mordent')
          : sign.getAttribute('placement') === 'below';
      const alter = accidentalNames.indexOf(sign.textContent?.trim() ?? '') - 2;
      if (alter < -2) throw Error('Unsupported ornament sign');
      const neighbor = mod(from + (below ? -1 : 1), 7);
      const { diff } = transposeAccidental(neighbor, alter, steps, semitones);
      sign.textContent = accidentalNames[diff + 2];
    }
  }
}

function shiftXml(text: string, { steps, delta, semitones }: Interval) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror, key-step, unpitched')) throw Error('Unsupported score');
  for (const k of doc.querySelectorAll('key > fifths, key > cancel')) {
    const fifths = Number(k.textContent) + delta;
    if (!Number.isInteger(fifths) || Math.abs(fifths) > 7) throw Error('Unsupported signature');
    k.textContent = String(fifths);
  }
  for (const pitch of doc.querySelectorAll('pitch, harmony > root, harmony > bass')) {
    const prefix = pitch.localName === 'pitch' ? '' : pitch.localName + '-';
    const step = pitch.querySelector(prefix + 'step');
    const octave = pitch.querySelector('octave');
    let alter = pitch.querySelector(prefix + 'alter');
    const letter = step?.textContent?.trim();
    const from = letter?.length === 1 ? letters.indexOf(letter) : -1;
    if (from < 0 || !step) throw Error('Invalid pitch');
    const { to, carry, diff } = transposeAccidental(from, Number(alter?.textContent ?? 0), steps, semitones);
    if (prefix) step.removeAttribute('text');
    step.textContent = letters[to];
    if (octave) octave.textContent = String(Number(octave.textContent) + carry);
    if (diff) {
      if (!alter) {
        alter = doc.createElementNS(pitch.namespaceURI, prefix + 'alter');
        step.after(alter);
      }
      alter.textContent = String(diff);
    } else alter?.remove();
    if (!prefix && pitch.parentElement) {
      const note = pitch.parentElement;
      const sign = note.querySelector('accidental');
      if (sign?.getAttribute('cautionary') === 'yes' || sign?.getAttribute('parentheses') === 'yes')
        sign.textContent = accidentalNames[diff + 2];
      else sign?.remove(); // Let the engraver derive the sign from the new key.
      shiftOrnamentSigns(note, from, steps, semitones);
    }
  }
  return new XMLSerializer().serializeToString(doc);
}

async function shiftFile(original: Edition, by: Interval) {
  const { source, importedScore, lyCode } = original;
  const stem = source.name.replace(/\.[^.]*$/, '') + '-' + by.semitones;
  if (!importedScore) {
    const octave = Math.floor(by.steps / 7);
    const letter = mod(by.steps, 7);
    const alter = by.semitones - 12 * octave - natural[letter];
    // Transpose resolved music, after relative pitches and variable references
    // have been expanded. Deep-copy shared expressions before each score.
    const hook =
      '\n#(set! toplevel-music-functions (cons (lambda (music) ' +
      '(ly:music-transpose (ly:music-deep-copy music) (ly:make-pitch ' +
      [octave, letter, alter + '/2'].join(' ') +
      '))) toplevel-music-functions))\n';
    const index = /^\s*\\version\s+"[^"]+"/m.exec(lyCode);
    const at = index ? index.index + index[0].length : 0;
    const code = lyCode.slice(0, at) + hook + lyCode.slice(at);
    return { source: new File([code], stem + '.ly'), lyCode: code, importedScore: null };
  }
  let file: File;
  if (importedScore.musicXmlText) {
    file = new File([shiftXml(importedScore.musicXmlText, by)], stem + '.musicxml');
  } else {
    const data = parseMidi(new Uint8Array(await source.arrayBuffer()));
    for (const track of data.tracks)
      for (const e of track) {
        if ('noteNumber' in e && e.channel !== 9) {
          e.noteNumber += by.semitones;
          if (e.noteNumber < 0 || e.noteNumber > 127) throw Error('MIDI out of range');
        }
        if (e.type === 'keySignature') e.key += by.delta;
      }
    file = new File([new Uint8Array(writeMidi(data))], stem + '.mid', { type: 'audio/midi' });
  }
  const parsed = await parseDirectScoreFile(file);
  return {
    importedScore: { ...parsed, title: importedScore.title, composer: importedScore.composer },
    source: file,
    lyCode: '',
  };
}

export async function transposeEdition(
  original: Edition,
  { semitones, arrangement }: KeyChoice,
  signal: AbortSignal,
): Promise<Edition> {
  if (!semitones && !arrangement) return original;
  const midi = original.piece.scoreMidi;
  const { low, high } = pitchRange(original);
  const by = interval(midi, semitones);
  if (!Number.isInteger(semitones) || semitones < low || semitones > high || !by) throw Error('Unplayable interval');
  if (arrangement) {
    const { arrangeEdition } = await import('./modeEdition');
    signal.throwIfAborted();
    const edition = await arrangeEdition(original, semitones, arrangement, signal);
    await checkPages(edition.piece, signal);
    return edition;
  }
  const input = await shiftFile(original, by);
  signal.throwIfAborted();
  const piece = await preparePiece('custom', input.lyCode, input.importedScore);
  signal.throwIfAborted();
  // Avoid pairing a stale score cache or a changed repeat unfolding with the
  // original interpretation. Do not switch the player until engraving succeeds.
  if (
    piece.scoreMidi.tracks.length !== midi.tracks.length ||
    midi.tracks.some((track, i) => {
      const notes = piece.scoreMidi.tracks[i].notes;
      return (
        track.notes.length !== notes.length ||
        track.notes.some((n, j) => {
          const target = notes[j];
          return (
            target.ticks !== n.ticks || target.durationTicks !== n.durationTicks || target.midi !== n.midi + semitones
          );
        })
      );
    })
  )
    throw Error('Score and performance diverged');
  await checkPages(piece, signal);
  // The source can contain hand-placed ornament glyphs whose chromatic
  // neighbours cannot be inferred from the target key alone. The verified
  // attack ordering lets us reuse the original plan, including tied turns.
  const ornaments = original.piece.ornaments.map((mark) => ({
    ...mark,
    pitch: mark.pitch + semitones,
    upper: mark.upper + semitones,
    lower: mark.lower + semitones,
    approach: mark.approach === undefined ? undefined : mark.approach + semitones,
    departure: mark.departure === undefined ? undefined : mark.departure + semitones,
    tailTurn: mark.tailTurn && {
      ...mark.tailTurn,
      upper: mark.tailTurn.upper + semitones,
      lower: mark.tailTurn.lower + semitones,
    },
  }));
  const interpretation = original.performance;
  return {
    ...input,
    piece: { ...piece, ornaments },
    rubatoStyleId: original.rubatoStyleId,
    performance: interpretation && {
      ...interpretation,
      notes: interpretation.notes.map((n) => ({ ...n, p: n.p + semitones })),
    },
  };
}

async function checkPages(piece: Edition['piece'], signal: AbortSignal) {
  signal.throwIfAborted();
  const pages = await piece.loadPages(compactScore());
  signal.throwIfAborted();
  if (!readFollowScore(pages).measures.length) throw Error('Empty engraving');
}
