import { Midi } from '@tonejs/midi';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  analyzeHarmony,
  keyNames,
  readLilyChords,
  readWrittenChord,
} from '@/engine/harmony';
import { interval } from '@/engine/keyInterval';
import {
  changedKey,
  modes,
  modeSignature,
  sameChoice,
  targetInterval,
  xmlMode,
  type Mode,
} from '@/engine/modes';
import { pitchRange, suggestions, type Edition } from '@/engine/transpose';

function makeMidiWithKey(key: string, scale: 'major' | 'minor' = 'major', notes: { midi: number; ticks: number; durationTicks: number }[] = []): Midi {
  const midi = new Midi();
  midi.header.keySignatures.push({ key, scale, ticks: 0 });
  const track = midi.addTrack();
  for (const note of notes) {
    track.addNote({
      midi: note.midi,
      ticks: note.ticks,
      durationTicks: note.durationTicks,
      velocity: 0.8,
    });
  }
  return midi;
}

describe('keyInterval & circle-of-fifths transposition', () => {
  it('computes exact circle-of-fifths deltas and diatonic steps for major and minor keys', () => {
    const cMajor = makeMidiWithKey('C', 'major');
    const up2 = interval(cMajor, 2)!;
    expect(up2.known).toBe(true);
    expect(up2.tonic).toBe('D');
    expect(up2.key).toBe(2); // 2 sharps
    expect(up2.steps).toBe(1); // C -> D is 1 diatonic step

    const up5 = interval(cMajor, 5)!;
    expect(up5.tonic).toBe('F');
    expect(up5.key).toBe(-1); // 1 flat
    expect(up5.steps).toBe(3); // C -> F

    const aMinor = makeMidiWithKey('C', 'minor'); // 0 accidentals minor = A minor
    const up3Minor = interval(aMinor, 3)!;
    expect(up3Minor.minor).toBe(true);
    expect(up3Minor.tonic).toBe('C'); // A minor + 3 semitones = C minor (3 flats)
    expect(up3Minor.key).toBe(-3);
  });

  it('satisfies circle-of-fifths algebraic invariants for every valid key and semitone shift', () => {
    const modeArb = fc.constantFrom<'major' | 'minor'>('major', 'minor');
    const keyArb = fc.constantFrom(...keyNames);
    const semiArb = fc.integer({ min: -12, max: 12 });

    fc.assert(
      fc.property(keyArb, modeArb, semiArb, (key, scale, semitones) => {
        const midi = makeMidiWithKey(key, scale);
        const result = interval(midi, semitones);
        expect(result).not.toBeNull();
        if (!result) return;
        expect(Math.abs(result.key)).toBeLessThanOrEqual(7);
        // Fundamental circle-of-fifths relation: 12 * diatonicSteps + fifthsDelta === 7 * semitones
        expect(result.steps * 12 + result.delta).toBe(7 * semitones);
        if (semitones % 12 === 0) {
          expect(result.delta).toBe(0);
        }
      }),
    );
  });

  it('ranks easiest transposition suggestions by fewest accidentals and smallest distance', () => {
    const fSharpMajor = makeMidiWithKey('F#', 'major'); // 6 sharps
    const { choices, easiest } = suggestions(fSharpMajor, -6, 6);
    expect(choices.length).toBe(13);
    expect(easiest.length).toBe(3);
    // Moving F# major by +1 (G major, 1 sharp) or -1 (F major, 1 flat) should beat harder keys
    const easiestTonics = easiest.map((e) => e.tonic);
    expect(easiestTonics).toContain('G');
    expect(easiestTonics).toContain('F');
  });

  it('clamps pitchRange to the 88-key piano compass [21..108]', () => {
    const midi = makeMidiWithKey('C', 'major', [
      { midi: 25, ticks: 0, durationTicks: 480 }, // 4 semitones above A0 (21)
      { midi: 103, ticks: 480, durationTicks: 480 }, // 5 semitones below C8 (108)
    ]);
    const edition = {
      piece: { scoreMidi: midi, ornaments: [{ upper: 105 }] },
      performance: { notes: [{ p: 24 }] },
    } as unknown as Edition;
    // Lowest note is 24 -> low >= 21 - 24 = -3; highest ornament is 105 -> high <= 108 - 105 = 3
    expect(pitchRange(edition)).toEqual({ low: -3, high: 3 });
  });
});

describe('modes & modal signatures', () => {
  const allModes = Object.keys(modes) as Mode[];

  it('produces valid key signatures within [-7, 7] for every mode, key, and semitone shift', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -7, max: 7 }),
        fc.boolean(),
        fc.integer({ min: -12, max: 12 }),
        fc.constantFrom(...allModes),
        (fifths, minor, semitones, mode) => {
          const sig = modeSignature(fifths, minor, semitones, mode);
          expect(sig.key).toBeGreaterThanOrEqual(-7);
          expect(sig.key).toBeLessThanOrEqual(7);
          expect(sig.known).toBe(true);
          expect(sig.tonic).toMatch(/^[A-G][b#]?$/);
        },
      ),
    );
  });

  it('tracks key choice equality and MusicXML mode names accurately', () => {
    expect(changedKey(undefined)).toBe(false);
    expect(changedKey({ semitones: 0 })).toBe(false);
    expect(changedKey({ semitones: 2 })).toBe(true);
    expect(changedKey({ semitones: 0, arrangement: { mode: 'dorian', smart: true } })).toBe(true);

    expect(
      sameChoice(
        { semitones: 2, arrangement: { mode: 'dorian', smart: true } },
        { semitones: 2, arrangement: { mode: 'dorian', smart: true } },
      ),
    ).toBe(true);
    expect(
      sameChoice(
        { semitones: 2, arrangement: { mode: 'dorian', smart: true } },
        { semitones: 2, arrangement: { mode: 'dorian', smart: false } },
      ),
    ).toBe(false);

    expect(xmlMode('major')).toBe('major');
    expect(xmlMode('pentatonic')).toBe('major');
    expect(xmlMode('minor')).toBe('minor');
    expect(xmlMode('harmonic')).toBe('minor');
    expect(xmlMode('melodic')).toBe('minor');
    expect(xmlMode('minorPentatonic')).toBe('minor');
    expect(xmlMode('dorian')).toBe('dorian');

    const base = interval(makeMidiWithKey('C', 'major'), 0)!;
    const dorianC = targetInterval(base, { mode: 'dorian', smart: true });
    expect(dorianC.tonic).toBe('C');
    expect(dorianC.key).toBe(-2); // C dorian shares Bb major signature (2 flats)
  });
});

describe('harmony analysis', () => {
  it('parses MusicXML harmony nodes including inversions and alterations', () => {
    const doc = new DOMParser().parseFromString(
      `<harmony>
        <root><root-step>G</root-step></root>
        <kind>dominant</kind>
        <bass><bass-step>B</bass-step></bass>
        <degree><degree-value>9</degree-value><degree-alter>-1</degree-alter><degree-type>add</degree-type></degree>
      </harmony>`,
      'application/xml',
    );
    const chord = readWrittenChord(doc.documentElement);
    expect(chord).toEqual({
      root: 7,
      kind: 'dominant',
      symbol: 'G7♭9/B',
    });
  });

  it('parses LilyPond chord streams into WrittenChord spans', () => {
    const chords = readLilyChords('0|0|0|0,4,7|-1|0|1|C\n1|4|0|7,11,14,17|6|0|1|G7/B', 480);
    expect(chords).toHaveLength(2);
    expect(chords[0]).toMatchObject({
      tick: 0,
      endTick: 1920,
      chord: { root: 0, kind: 'major', symbol: 'C' },
    });
    expect(chords[1]).toMatchObject({
      tick: 1920,
      endTick: 3840,
      chord: { root: 7, kind: 'dominant', symbol: 'G7/B' },
    });
  });

  it('recognizes I - IV - V7 - I progression and Roman numeral degrees from MIDI', () => {
    const ppq = 480;
    const beat = ppq;
    const midi = makeMidiWithKey('C', 'major', [
      // Beat 0: C major (C3, E4, G4)
      { midi: 48, ticks: 0, durationTicks: beat },
      { midi: 64, ticks: 0, durationTicks: beat },
      { midi: 67, ticks: 0, durationTicks: beat },
      // Beat 1: F major in first inversion (A3, C4, F4)
      { midi: 57, ticks: beat, durationTicks: beat },
      { midi: 60, ticks: beat, durationTicks: beat },
      { midi: 65, ticks: beat, durationTicks: beat },
      // Beat 2: G7 (G3, B3, D4, F4)
      { midi: 55, ticks: beat * 2, durationTicks: beat },
      { midi: 59, ticks: beat * 2, durationTicks: beat },
      { midi: 62, ticks: beat * 2, durationTicks: beat },
      { midi: 65, ticks: beat * 2, durationTicks: beat },
      // Beat 3: C major (C3, E4, G4)
      { midi: 48, ticks: beat * 3, durationTicks: beat },
      { midi: 64, ticks: beat * 3, durationTicks: beat },
      { midi: 67, ticks: beat * 3, durationTicks: beat },
    ]);

    const events = analyzeHarmony(midi, []);
    expect(events.map((e) => [e.chord.symbol, e.degree])).toEqual([
      ['C', 'I'],
      ['F/A', 'IV'],
      ['G7', 'V7'],
      ['C', 'I'],
    ]);
    expect(events.every((e) => e.written === false)).toBe(true);
  });

  it('gives authored written chords precedence over acoustic recognition', () => {
    const midi = makeMidiWithKey('C', 'major', [
      { midi: 60, ticks: 0, durationTicks: 480 },
      { midi: 64, ticks: 0, durationTicks: 480 },
      { midi: 67, ticks: 0, durationTicks: 480 },
    ]);
    const events = analyzeHarmony(midi, [
      { tick: 0, endTick: 480, chord: { root: 9, kind: 'minor', symbol: 'Am' } },
    ]);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      chord: { symbol: 'Am' },
      degree: 'vi',
      written: true,
    });
  });
});
