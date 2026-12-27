import { Midi } from '@tonejs/midi';
import { parseMidi, writeMidi } from 'midi-file';
import { describe, expect, it } from 'vitest';
import { convertMidiToMusicXml } from '@/engine/midiToMusicXml';

function injectKeySignatures(
  bytes: Uint8Array,
  ppq: number,
  keyChanges: Array<{ bar: number; fifths: number; scale: 'major' | 'minor' }>,
): Uint8Array {
  const smf = parseMidi(bytes);
  const track0 = smf.tracks[0];
  // Convert track0 to absolute ticks, insert keySignature meta events, and re-delta
  const absEvents: Array<{ tick: number; order: number; event: (typeof track0)[number] }> = [];
  let tick = 0;
  let order = 0;
  for (const ev of track0) {
    tick += ev.deltaTime;
    if (ev.type === 'keySignature') continue;
    absEvents.push({ tick, order: order++, event: ev });
  }
  for (const kc of keyChanges) {
    absEvents.push({
      tick: kc.bar * 4 * ppq,
      order: order++,
      event: {
        deltaTime: 0,
        meta: true,
        type: 'keySignature',
        key: kc.fifths,
        scale: kc.scale === 'minor' ? 1 : 0,
      },
    });
  }
  absEvents.sort((a, b) => a.tick - b.tick || a.order - b.order);
  // Keep endOfTrack at the very end
  const endIdx = absEvents.findIndex((e) => e.event.type === 'endOfTrack');
  if (endIdx >= 0) {
    const [endEv] = absEvents.splice(endIdx, 1);
    const lastTick = absEvents.at(-1)?.tick ?? 0;
    endEv.tick = Math.max(endEv.tick, lastTick);
    absEvents.push(endEv);
  }
  let prevTick = 0;
  smf.tracks[0] = absEvents.map(({ tick: t, event }) => {
    const deltaTime = t - prevTick;
    prevTick = t;
    return { ...event, deltaTime };
  });
  return new Uint8Array(writeMidi(smf));
}

function buildSyntheticPianoMidi(
  bars: number,
  options?: {
    keyChanges?: Array<{ bar: number; fifths: number; scale: 'major' | 'minor' }>;
    timeChanges?: Array<{ bar: number; num: number; den: number }>;
  },
): Uint8Array {
  const midi = new Midi();
  midi.header.setTempo(120);
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4], measures: 0 });
  const ppq = midi.header.ppq;

  if (options?.timeChanges) {
    for (const tc of options.timeChanges) {
      midi.header.timeSignatures.push({
        ticks: tc.bar * 4 * ppq,
        timeSignature: [tc.num, tc.den],
        measures: tc.bar,
      });
    }
  }

  const track = midi.addTrack();
  track.channel = 0;
  track.instrument.number = 0;
  const rhScale = [60, 62, 64, 65, 67, 69, 71, 72];
  const lhChords = [
    [48, 52, 55],
    [43, 47, 50],
    [45, 48, 52],
    [41, 45, 48],
  ];

  for (let b = 0; b < bars; b++) {
    const barTick = b * 4 * ppq;
    for (let s = 0; s < 8; s++) {
      const pitch = rhScale[(b + s) % rhScale.length];
      // Every 4th bar (except the final bar), tie the final eighth note across the barline
      const dur = s === 7 && b % 4 === 3 && b < bars - 1 ? ppq : ppq / 2;
      track.addNote({
        midi: pitch,
        ticks: barTick + s * (ppq / 2),
        durationTicks: dur,
        velocity: 0.75,
      });
    }
    const chord = lhChords[b % lhChords.length];
    for (const p of chord) {
      track.addNote({ midi: p, ticks: barTick, durationTicks: ppq * 2, velocity: 0.65 });
      track.addNote({ midi: p, ticks: barTick + ppq * 2, durationTicks: ppq * 2, velocity: 0.65 });
    }
  }
  const raw = midi.toArray();
  const keys = options?.keyChanges ?? [{ bar: 0, fifths: 0, scale: 'major' as const }];
  return injectKeySignatures(raw, ppq, keys);
}

describe('convertMidiToMusicXml linear measure scan & key-signature pointer', () => {
  it('preserves chords tied across single and multiple barlines on both staves', () => {
    const midi = new Midi();
    midi.header.setTempo(100);
    midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4], measures: 0 });
    const ppq = midi.header.ppq;
    const track = midi.addTrack();
    track.channel = 0;
    track.instrument.number = 0;

    // RH chord starting on beat 4 of bar 1 and sustaining across bar 2 into bar 3 (10 quarters)
    for (const pitch of [64, 67, 72]) {
      track.addNote({ midi: pitch, ticks: 3 * ppq, durationTicks: 10 * ppq, velocity: 0.8 });
    }
    // LH chord starting on beat 3 of bar 1 and sustaining across bar 2 (6 quarters)
    for (const pitch of [48, 55]) {
      track.addNote({ midi: pitch, ticks: 2 * ppq, durationTicks: 6 * ppq, velocity: 0.7 });
    }

    const xml = convertMidiToMusicXml(midi.toArray(), { title: 'Cross-bar ties' });

    // Extract measures 1..4
    const measures = [...xml.matchAll(/<measure number="(\d+)">([\s\S]*?)<\/measure>/g)];
    expect(measures.map((m) => Number(m[1]))).toEqual([1, 2, 3, 4]);

    // Bar 1 starts ties into bar 2
    expect(measures[0][2]).toContain('<tie type="start"/>');
    expect(measures[0][2]).toContain('<tied type="start"/>');

    // Bar 2 both stops ties from bar 1 and starts ties into bar 3 (RH spans all of bar 2)
    expect(measures[1][2]).toContain('<tie type="stop"/>');
    expect(measures[1][2]).toContain('<tie type="start"/>');

    // Bar 3 spans all of bar 3 and ties into bar 4 (RH runs 3..13 quarters)
    expect(measures[2][2]).toContain('<tie type="stop"/>');
    expect(measures[2][2]).toContain('<tie type="start"/>');

    // Bar 4 stops the RH tie from bar 3 and does not start another
    expect(measures[3][2]).toContain('<tie type="stop"/>');
    expect(measures[3][2]).not.toContain('<tie type="start"/>');

    // Every measure must sum to exactly 16 divisions on both staff 1 (voice 1) and staff 2 (voice 5)
    for (const [, , body] of measures) {
      const notes = [...body.matchAll(/<note>([\s\S]*?)<\/note>/g)].map((m) => m[1]);
      let v1 = 0;
      let v5 = 0;
      for (const note of notes) {
        if (note.includes('<chord/>')) continue;
        const dur = Number(note.match(/<duration>(\d+)<\/duration>/)?.[1] ?? 0);
        const voice = Number(note.match(/<voice>(\d+)<\/voice>/)?.[1] ?? 0);
        if (voice === 1) v1 += dur;
        if (voice === 5) v5 += dur;
      }
      expect(v1).toBe(16);
      expect(v5).toBe(16);
    }
  });

  it('tracks mid-piece key-signature changes (including same-tick overrides) with a forward pointer', () => {
    const bytes = buildSyntheticPianoMidi(12, {
      keyChanges: [
        { bar: 0, fifths: 0, scale: 'major' },
        { bar: 4, fifths: 2, scale: 'major' },
        // Same-bar override: last key signature at bar 4 must win (Eb major = -3 fifths)
        { bar: 4, fifths: -3, scale: 'major' },
        { bar: 8, fifths: 0, scale: 'minor' },
      ],
    });

    const xml = convertMidiToMusicXml(bytes, { title: 'Key Changes' });
    const measures = [...xml.matchAll(/<measure number="(\d+)">([\s\S]*?)<\/measure>/g)];
    expect(measures).toHaveLength(12);

    // Measure 1: C major (0 fifths)
    expect(measures[0][2]).toContain('<fifths>0</fifths>');
    expect(measures[0][2]).toContain('<mode>major</mode>');

    // Measures 2-4: no key change
    for (const idx of [1, 2, 3]) {
      expect(measures[idx][2]).not.toContain('<key>');
    }

    // Measure 5 (bar index 4): Eb major (-3 fifths) overrides D major
    expect(measures[4][2]).toContain('<fifths>-3</fifths>');
    expect(measures[4][2]).toContain('<mode>major</mode>');
    expect(measures[4][2]).not.toContain('<fifths>2</fifths>');

    // Measures 6-8: no key change
    for (const idx of [5, 6, 7]) {
      expect(measures[idx][2]).not.toContain('<key>');
    }

    // Measure 9 (bar index 8): A minor (0 fifths, minor mode)
    expect(measures[8][2]).toContain('<fifths>0</fifths>');
    expect(measures[8][2]).toContain('<mode>minor</mode>');
  });

  it('produces deterministic, complete MusicXML across 20-bar to 300-bar two-hand piano fixtures', () => {
    const bytes300 = buildSyntheticPianoMidi(300, {
      keyChanges: [
        { bar: 0, fifths: 0, scale: 'major' },
        { bar: 20, fifths: 1, scale: 'major' },
      ],
    });
    const xmlA = convertMidiToMusicXml(bytes300, { title: 'Bench', muteChannels: [9] });
    const xmlB = convertMidiToMusicXml(bytes300, { title: 'Bench', muteChannels: [9] });
    expect(xmlA).toBe(xmlB);

    const measureCount = (xmlA.match(/<measure number="/g) ?? []).length;
    expect(measureCount).toBe(300);
    expect(xmlA).toContain(
      '<measure number="21">\n      <attributes>\n        <key>\n          <fifths>1</fifths>',
    );
    expect(xmlA).toContain('<bar-style>light-heavy</bar-style>');
  });
});
