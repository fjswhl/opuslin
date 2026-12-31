import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import {
  describeKey,
  formatTonic,
  modeScaleTag,
  modeSummary,
  offset,
} from '@/components/music/keyLabels';
import { handsFor, measureGrid, pitchName, staffByMidi } from '@/engine/scoreStructure';
import { loadLocale, setLocale } from '@/i18n';

describe('scoreStructure', () => {
  it('names MIDI pitches across the full 88-key compass accurately', () => {
    expect(pitchName(21)).toBe('A0');
    expect(pitchName(60)).toBe('C4');
    expect(pitchName(61)).toBe('C♯4');
    expect(pitchName(69)).toBe('A4');
    expect(pitchName(108)).toBe('C8');
  });

  it('separates right and left hands using two-track averages, staffByMidi hints, or C4 split fallback', () => {
    const midi = new Midi();
    const rh = midi.addTrack();
    const lh = midi.addTrack();
    rh.addNote({ midi: 72, ticks: 0, durationTicks: 480, velocity: 0.8 });
    lh.addNote({ midi: 48, ticks: 0, durationTicks: 480, velocity: 0.8 });

    const notes = [
      { p: 72, s: 0, d: 0.5, v: 80, scoreTime: 0 },
      { p: 48, s: 0, d: 0.5, v: 80, scoreTime: 0 },
    ];
    const { hand, estimated } = handsFor(midi, notes);
    expect(estimated).toBe(false);
    expect(hand.get(notes[0])).toBe('right');
    expect(hand.get(notes[1])).toBe('left');

    // Single track with explicit staffByMidi (MusicXML grand staff)
    const singleStaffMidi = new Midi();
    const tr = singleStaffMidi.addTrack();
    tr.addNote({ midi: 55, ticks: 0, durationTicks: 480, velocity: 0.8 }); // G3 played by RH (staff 1)
    tr.addNote({ midi: 64, ticks: 0, durationTicks: 480, velocity: 0.8 }); // E4 played by LH (staff 2)
    staffByMidi.set(
      singleStaffMidi,
      new Map([
        ['0/55', 1],
        ['0/64', 2],
      ]),
    );
    const crossed = [
      { p: 55, s: 0, d: 0.5, v: 80, scoreTime: 0 },
      { p: 64, s: 0, d: 0.5, v: 80, scoreTime: 0 },
    ];
    const res = handsFor(singleStaffMidi, crossed);
    expect(res.estimated).toBe(false);
    expect(res.hand.get(crossed[0])).toBe('right');
    expect(res.hand.get(crossed[1])).toBe('left');
  });

  it('assigns staff 3 organ pedal notes to the left hand alongside staff 2', () => {
    const midi = new Midi();
    const tr = midi.addTrack();
    tr.addNote({ midi: 74, ticks: 0, durationTicks: 480, velocity: 0.8 }); // D5 (staff 1)
    tr.addNote({ midi: 57, ticks: 0, durationTicks: 480, velocity: 0.8 }); // A3 (staff 2)
    tr.addNote({ midi: 28, ticks: 0, durationTicks: 480, velocity: 0.8 }); // E1 organ pedal (staff 3)
    staffByMidi.set(
      midi,
      new Map([
        ['0/74', 1],
        ['0/57', 2],
        ['0/28', 3],
      ]),
    );
    const notes = [
      { p: 74, s: 0, d: 0.5, v: 80, scoreTime: 0 },
      { p: 57, s: 0, d: 0.5, v: 80, scoreTime: 0 },
      { p: 28, s: 0, d: 0.5, v: 80, scoreTime: 0 },
    ];
    const res = handsFor(midi, notes);
    expect(res.estimated).toBe(false);
    expect(res.hand.get(notes[0])).toBe('right');
    expect(res.hand.get(notes[1])).toBe('left');
    expect(res.hand.get(notes[2])).toBe('left');

    // Also activates staff hints when only staves 1 and 3 contain notes.
    const sparseMidi = new Midi();
    const sparseTr = sparseMidi.addTrack();
    sparseTr.addNote({ midi: 69, ticks: 0, durationTicks: 480, velocity: 0.8 });
    sparseTr.addNote({ midi: 62, ticks: 0, durationTicks: 480, velocity: 0.8 }); // D4 on staff 3
    staffByMidi.set(
      sparseMidi,
      new Map([
        ['0/69', 1],
        ['0/62', 3],
      ]),
    );
    const sparseNotes = [
      { p: 69, s: 0, d: 0.5, v: 80, scoreTime: 0 },
      { p: 62, s: 0, d: 0.5, v: 80, scoreTime: 0 },
    ];
    const sparseRes = handsFor(sparseMidi, sparseNotes);
    expect(sparseRes.estimated).toBe(false);
    expect(sparseRes.hand.get(sparseNotes[0])).toBe('right');
    expect(sparseRes.hand.get(sparseNotes[1])).toBe('left');
  });

  it('builds a measure grid respecting time signature changes and clamps the final bar to duration', () => {
    const midi = new Midi();
    const ppq = midi.header.ppq;
    midi.header.setTempo(120);
    midi.header.timeSignatures.push(
      { ticks: 0, timeSignature: [4, 4] },
      { ticks: ppq * 4, timeSignature: [3, 4] },
    );
    midi.header.update();
    const tr = midi.addTrack();
    tr.addNote({ midi: 60, ticks: 0, durationTicks: ppq * 7, velocity: 0.8 });

    const bars = measureGrid(midi, [], 3.8);
    expect(bars).toHaveLength(2);
    expect(bars[0].scoreStart).toBeCloseTo(0, 4);
    expect(bars[0].scoreEnd).toBeCloseTo(2.0, 4);
    expect(bars[1].scoreStart).toBeCloseTo(2.0, 4);
    expect(bars[1].scoreEnd).toBeCloseTo(3.5, 4);
    expect(bars[1].end).toBeCloseTo(3.8, 4);
  });
});

describe('keyLabels multilingual music nomenclature', () => {
  it('formats signed semitone offsets with typographic minus sign', () => {
    expect(offset(3)).toBe('+3');
    expect(offset(0)).toBe('0');
    expect(offset(-2)).toBe('−2');
  });

  it('formats German (H/B/Dur/Moll), French (solfège), Japanese, and zh-CN key descriptions', async () => {
    expect(formatTonic('Bb', 'de')).toBe('B');
    expect(formatTonic('B', 'de')).toBe('H');
    expect(formatTonic('F#', 'de')).toBe('Fis');
    expect(formatTonic('Eb', 'fr')).toBe('Mi♭');
    expect(formatTonic('C#', 'en')).toBe('C♯');

    const cMinor = {
      delta: -3,
      steps: 0,
      semitones: 0,
      key: -3,
      minor: true,
      tonic: 'C',
      known: true,
    };
    const bFlatMajor = {
      delta: -2,
      steps: 0,
      semitones: 0,
      key: -2,
      minor: false,
      tonic: 'Bb',
      known: true,
    };

    await loadLocale('de');
    setLocale('de');
    expect(describeKey(cMinor)).toBe('c-Moll');
    expect(describeKey(bFlatMajor)).toBe('B-Dur');

    await loadLocale('ja');
    setLocale('ja');
    expect(describeKey(cMinor)).toBe('ハ短調');
    expect(describeKey(bFlatMajor)).toBe('変ロ長調');

    setLocale('zh-CN');
    expect(describeKey(cMinor)).toBe('C 小调');
    expect(modeSummary('dorian')).toContain('♭3 ♮6');
    expect(modeScaleTag('major', 'major')).toBe('原调式');
  });
});
