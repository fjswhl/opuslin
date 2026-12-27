/**
 * Deterministic musical fixtures (SMF Type 0/1 MIDI, MusicXML, LilyPond)
 * for pure engine and Worker tests.
 */

export function makeMinimalMidi(
  notes: { pitch: number; durationTicks?: number; velocity?: number }[] = [{ pitch: 60 }],
): Uint8Array<ArrayBuffer> {
  // Single-track SMF Type 0 at 480 TPQ
  const events: number[] = [
    // Set tempo 120 BPM (500000 us / quarter)
    0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
  ];

  const writeVlq = (val: number) => {
    const bytes: number[] = [val & 0x7f];
    let v = val >> 7;
    while (v > 0) {
      bytes.unshift((v & 0x7f) | 0x80);
      v >>= 7;
    }
    events.push(...bytes);
  };

  for (const note of notes) {
    const vel = note.velocity ?? 80;
    const dur = note.durationTicks ?? 480;
    writeVlq(0);
    events.push(0x90, note.pitch & 0x7f, vel & 0x7f);
    writeVlq(dur);
    events.push(0x80, note.pitch & 0x7f, 0x00);
  }
  // End of track
  events.push(0x00, 0xff, 0x2f, 0x00);

  const trackLen = events.length;
  const header = [
    0x4d,
    0x54,
    0x68,
    0x64, // "MThd"
    0x00,
    0x00,
    0x00,
    0x06, // header length = 6
    0x00,
    0x00, // format 0
    0x00,
    0x01, // 1 track
    0x01,
    0xe0, // 480 ticks per quarter
    0x4d,
    0x54,
    0x72,
    0x6b, // "MTrk"
    (trackLen >> 24) & 0xff,
    (trackLen >> 16) & 0xff,
    (trackLen >> 8) & 0xff,
    trackLen & 0xff,
  ];
  return new Uint8Array([...header, ...events]);
}

export function makeMinimalMp3(bodyLength = 16): Uint8Array<ArrayBuffer> {
  // Valid MPEG-1 Layer III frame sync header (0xFF 0xFB 0x90 0x64)
  const bytes = new Uint8Array(Math.max(4, bodyLength));
  bytes[0] = 0xff;
  bytes[1] = 0xfb;
  bytes[2] = 0x90;
  bytes[3] = 0x64;
  for (let i = 4; i < bytes.length; i++) {
    bytes[i] = i & 0xff;
  }
  return bytes;
}

export function makeMinimalMusicXml(options?: {
  title?: string;
  fifths?: number;
  mode?: 'major' | 'minor';
  measures?: string[];
}): string {
  const title = options?.title ?? 'Test Study';
  const fifths = options?.fifths ?? 0;
  const mode = options?.mode ?? 'major';
  const measures = options?.measures ?? [
    `<measure number="1">
        <attributes>
          <divisions>1</divisions>
          <key><fifths>${fifths}</fifths><mode>${mode}</mode></key>
          <time><beats>4</beats><beat-type>4</beat-type></time>
          <clef><sign>G</sign><line>2</line></clef>
        </attributes>
        <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
        <note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
        <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
        <note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
      </measure>`,
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <work><work-title>${title}</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Piano</part-name></score-part>
  </part-list>
  <part id="P1">
    ${measures.join('\n')}
  </part>
</score-partwise>`;
}
