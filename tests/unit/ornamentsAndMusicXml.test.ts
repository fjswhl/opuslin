import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, afterEach } from 'vitest';
import { DOMParser } from 'linkedom';
import { Midi } from '@tonejs/midi';
import { parseMusicXmlFile } from '../../src/engine/scoreImport';
import { mergeGraceOrnaments, playOrnaments, type ScoreOrnament } from '../../src/engine/ornaments';
import { lilyExpression } from '../../src/engine/performance/lilyExpression';
import { defaultArpeggioMs, restorePerformance } from '../../src/engine/performance/render';
import {
  NeuralOrnamentEngineV6,
  realizeOrnamentNeuralV6,
  setOrnamentNetV6,
  type OrnamentNetV6Json,
} from '../../src/engine/performance/ornamentNetV6';
import {
  pianoChannel,
  SOFT_REPEAT_HIGH_CHANNEL,
  SOFT_REPEAT_MID_CHANNEL,
} from '../../src/engine/performance/playback';
import type { SimpleNote } from '../../src/engine/arpeggio';

// Minimal valid MusicXML fixture mirroring A Maiden's Prayer Measure 12:
// Bb5 half note with split <ornaments><wavy-line start/></ornaments><ornaments><trill-mark/></ornaments>,
// followed by 4 unslashed 32nd grace notes (A5-Bb5-G6-F6) and Eb6 quarter resolution with <wavy-line stop/>.
const MAIDENS_PRAYER_M12_XML = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>480</divisions>
        <key><fifths>-3</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <staves>2</staves>
      </attributes>
      <direction><sound tempo="80"/></direction>
      <note>
        <pitch><step>B</step><alter>-1</alter><octave>5</octave></pitch>
        <duration>960</duration><voice>1</voice><type>half</type><staff>1</staff>
        <notations>
          <ornaments><wavy-line number="1" type="start"/></ornaments>
          <ornaments><trill-mark/></ornaments>
        </notations>
      </note>
      <note><grace slash="no"/><pitch><step>A</step><alter>0</alter><octave>5</octave></pitch><voice>1</voice><type>32nd</type><staff>1</staff></note>
      <note><grace slash="no"/><pitch><step>B</step><alter>-1</alter><octave>5</octave></pitch><voice>1</voice><type>32nd</type><staff>1</staff></note>
      <note><grace slash="no"/><pitch><step>G</step><octave>6</octave></pitch><voice>1</voice><type>32nd</type><staff>1</staff></note>
      <note><grace slash="no"/><pitch><step>F</step><octave>6</octave></pitch><voice>1</voice><type>32nd</type><staff>1</staff></note>
      <note>
        <pitch><step>E</step><alter>-1</alter><octave>6</octave></pitch>
        <duration>480</duration><voice>1</voice><type>quarter</type><staff>1</staff>
        <notations><ornaments><wavy-line number="1" type="stop"/></ornaments></notations>
      </note>
      <note><rest/><duration>480</duration><voice>1</voice><type>quarter</type><staff>1</staff></note>
    </measure>
  </part>
</score-partwise>`;

// Minimal Waldstein-style tied same-pitch trill across two measures
const WALDSTEIN_TIED_TRILL_XML = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>480</divisions>
        <key><fifths>0</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note>
        <pitch><step>G</step><octave>5</octave></pitch>
        <duration>1920</duration><tie type="start"/><voice>1</voice><type>whole</type>
        <notations><tied type="start"/><ornaments><trill-mark/><wavy-line number="1" type="start"/></ornaments></notations>
      </note>
    </measure>
    <measure number="2">
      <note>
        <pitch><step>G</step><octave>5</octave></pitch>
        <duration>960</duration><tie type="stop"/><voice>1</voice><type>half</type>
        <notations><tied type="stop"/><ornaments><wavy-line number="1" type="stop"/></ornaments></notations>
      </note>
      <note>
        <pitch><step>C</step><octave>6</octave></pitch>
        <duration>960</duration><voice>1</voice><type>half</type>
      </note>
    </measure>
  </part>
</score-partwise>`;

function encodeF16Array(vals: number[]): string {
  const buf = new Uint8Array(vals.length * 2);
  const view = new DataView(buf.buffer);
  for (let i = 0; i < vals.length; i++) {
    // Simple exact encoder for 0 and small finite floats
    const v = vals[i];
    if (v === 0) {
      view.setUint16(i * 2, 0, true);
      continue;
    }
    const sign = v < 0 ? 1 : 0;
    const abs = Math.abs(v);
    const exp = Math.floor(Math.log2(abs));
    const mant = Math.round((abs / Math.pow(2, exp) - 1) * 1024);
    const h = (sign << 15) | ((exp + 15) << 10) | (mant & 0x3ff);
    view.setUint16(i * 2, h, true);
  }
  let bin = '';
  for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
  return btoa(bin);
}

function makeZeroOrnamentModel(): OrnamentNetV6Json {
  const z1d = (n: number, val = 0) => ({ shape: [n], b64: encodeF16Array(new Array(n).fill(val)) });
  const z2d = (r: number, c: number) => ({ shape: [r, c], b64: btoa('\0'.repeat(r * c * 2)) });
  // headB[0] = log2(10) ~ 3.32 so kPred=10; headB[1] = 1.0 -> landing ~ 0.76
  const headBias = new Array(34).fill(0);
  headBias[0] = 3.32;
  headBias[1] = 1.0;
  return {
    version: 6,
    in_dim: 28,
    style_dim: 32,
    knots: 16,
    style_protos: [new Array(32).fill(0)],
    weights: {
      'in_proj.0.weight': z2d(256, 60),
      'in_proj.0.bias': z1d(256),
      'in_proj.1.weight': z1d(256, 1),
      'in_proj.1.bias': z1d(256),
      'blocks.0.norm.weight': z1d(256, 1),
      'blocks.0.norm.bias': z1d(256),
      'blocks.0.fc1.weight': z2d(512, 256),
      'blocks.0.fc1.bias': z1d(512),
      'blocks.0.fc2.weight': z2d(256, 512),
      'blocks.0.fc2.bias': z1d(256),
      'blocks.1.norm.weight': z1d(256, 1),
      'blocks.1.norm.bias': z1d(256),
      'blocks.1.fc1.weight': z2d(512, 256),
      'blocks.1.fc1.bias': z1d(512),
      'blocks.1.fc2.weight': z2d(256, 512),
      'blocks.1.fc2.bias': z1d(256),
      'blocks.2.norm.weight': z1d(256, 1),
      'blocks.2.norm.bias': z1d(256),
      'blocks.2.fc1.weight': z2d(512, 256),
      'blocks.2.fc1.bias': z1d(512),
      'blocks.2.fc2.weight': z2d(256, 512),
      'blocks.2.fc2.bias': z1d(256),
      'final_norm.weight': z1d(256, 1),
      'final_norm.bias': z1d(256),
      'head.weight': z2d(34, 256),
      'head.bias': { shape: [34], b64: encodeF16Array(headBias) },
    },
  };
}

describe('MusicXML trill stop & unslashed grace note fixes', () => {
  it('never creates a phantom trill on a wavy-line stop resolution note and keeps unslashed 32nd grace turns lyrical', async () => {
    const prevDom = globalThis.DOMParser;
    (globalThis as unknown as { DOMParser: typeof DOMParser }).DOMParser = DOMParser;
    try {
      const file = new File([MAIDENS_PRAYER_M12_XML], 'maidens_m12.musicxml', {
        type: 'application/xml',
      });
      const parsed = await parseMusicXmlFile(file);
      const notes = parsed.midi.tracks
        .flatMap((t) => t.notes)
        .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);

      // Exactly 1 trill on Bb5 (MIDI 82, flagged nachschlag due to closing graces); resolution Eb6 (MIDI 87) MUST NOT be trilled!
      const trills = parsed.ornaments!.filter((o) => o.kind === 'trill');
      expect(trills).toHaveLength(1);
      expect(trills[0].pitch).toBe(82);
      expect(trills[0].nachschlag).toBe(true);
      // 4 unslashed 32nd grace notes emitted as grouped appoggiaturas for OrnamentNetV11 ctx[42]
      const graceOrns = parsed.ornaments!.filter((o) => o.kind === 'appoggiatura');
      expect(graceOrns).toHaveLength(4);
      expect(graceOrns.every((g) => g.group !== undefined && g.group === graceOrns[0].group)).toBe(
        true,
      );

      // 4 unslashed 32nd grace notes (A5=81, Bb5=82, G6=91, F6=89) must each get lyrical >= 0.10 beat (~75ms+ at 80 BPM)
      const graces = notes.slice(1, 5);
      expect(graces.map((g) => g.midi)).toEqual([81, 82, 91, 89]);
      for (const g of graces) {
        expect(g.durationTicks / parsed.midi.header.ppq).toBeGreaterThanOrEqual(0.1);
      }
      // Landing Eb6 (MIDI 87) remains intact as a single quarter note
      expect(notes[5].midi).toBe(87);
    } finally {
      (globalThis as unknown as { DOMParser: typeof prevDom }).DOMParser = prevDom;
    }
  });

  it('keeps tied same-pitch trills (Waldstein style) spanning the full tied duration', async () => {
    const prevDom = globalThis.DOMParser;
    (globalThis as unknown as { DOMParser: typeof DOMParser }).DOMParser = DOMParser;
    try {
      const file = new File([WALDSTEIN_TIED_TRILL_XML], 'waldstein.musicxml', {
        type: 'application/xml',
      });
      const parsed = await parseMusicXmlFile(file);
      expect(parsed.ornaments).toHaveLength(1);
      expect(parsed.ornaments![0].pitch).toBe(79);
      const notes = parsed.midi.tracks.flatMap((t) => t.notes);
      // Whole (4 beats) + tied half (2 beats) = 6 beats merged
      expect(notes[0].durationTicks / parsed.midi.header.ppq).toBeCloseTo(6.0, 2);
    } finally {
      (globalThis as unknown as { DOMParser: typeof prevDom }).DOMParser = prevDom;
    }
  });
});

describe('MusicXML single-pass note scan & joinScheduledTies equivalence', () => {
  async function parseXml(xml: string, name = 'fixture.musicxml') {
    const prevDom = globalThis.DOMParser;
    (globalThis as unknown as { DOMParser: typeof DOMParser }).DOMParser = DOMParser;
    try {
      const file = new File([xml], name, { type: 'application/xml' });
      return await parseMusicXmlFile(file);
    } finally {
      (globalThis as unknown as { DOMParser: typeof prevDom }).DOMParser = prevDom;
    }
  }

  it('extracts beams, articulations, fermatas, arpeggios, cue notes, slashed graces, and split notations', async () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>480</divisions>
        <key><fifths>0</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <staves>2</staves>
      </attributes>
      <direction><sound tempo="100"/></direction>
      <!-- Slashed grace note -->
      <note>
        <grace slash="yes"/>
        <pitch><step>B</step><octave>4</octave></pitch>
        <voice>1</voice><type>16th</type><staff>1</staff>
      </note>
      <!-- Beam begin + slur start + multiple notations blocks (tenuto, accent, arpeggiate, local dynamics) -->
      <note>
        <pitch><step>C</step><octave>5</octave></pitch>
        <duration>240</duration><voice>1</voice><type>eighth</type><staff>1</staff>
        <beam number="1">begin</beam>
        <notations>
          <slur type="start"/>
          <arpeggiate/>
          <dynamics><ff/></dynamics>
        </notations>
        <notations>
          <articulations><tenuto/><accent/></articulations>
        </notations>
      </note>
      <!-- Beam continue + slur continue + staccatissimo + strong-accent -->
      <note>
        <pitch><step>D</step><octave>5</octave></pitch>
        <duration>240</duration><voice>1</voice><type>eighth</type><staff>1</staff>
        <beam number="1">continue</beam>
        <notations>
          <slur type="continue"/>
          <articulations><staccatissimo/><strong-accent/></articulations>
        </notations>
      </note>
      <!-- Beam end + slur stop + fermata + played cue + split ornaments -->
      <note>
        <cue/>
        <pitch><step>E</step><octave>5</octave></pitch>
        <duration>240</duration><voice>1</voice><type>eighth</type><staff>1</staff>
        <beam number="1">end</beam>
        <notations>
          <slur type="stop"/>
          <fermata/>
          <ornaments><wavy-line number="1" type="start"/></ornaments>
        </notations>
        <notations>
          <ornaments><trill-mark/></ornaments>
        </notations>
      </note>
      <!-- Silent zero-dynamics cue note (skipped from sounding notes, preserves cursor) -->
      <note dynamics="0">
        <cue/>
        <pitch><step>F</step><octave>5</octave></pitch>
        <duration>240</duration><voice>1</voice><type>eighth</type><staff>1</staff>
      </note>
      <!-- Rest with fermata -->
      <note>
        <rest/><duration>960</duration><voice>1</voice><type>half</type><staff>1</staff>
        <notations><fermata/></notations>
      </note>
      <!-- Backup to staff 2 reusing voice 1 (tests parallelVoices direct child scan) -->
      <backup><duration>1920</duration></backup>
      <note>
        <pitch><step>C</step><octave>3</octave></pitch>
        <duration>1920</duration><voice>1</voice><type>whole</type><staff>2</staff>
      </note>
    </measure>
  </part>
</score-partwise>`;

    const parsed = await parseXml(xml, 'scan_features.musicxml');
    const allNotes = parsed.midi.tracks.flatMap((t) => t.notes);
    const marks = parsed.performanceMarks!;

    // 5 sounding notes: slashed grace B4, C5, D5, E5 (played cue), C3 (LH); silent cue F5 excluded
    expect(allNotes).toHaveLength(5);
    expect(allNotes.find((n) => n.midi === 77)).toBeUndefined(); // F5 silent cue

    // Arpeggiate annotation recorded for C5 at tick 0
    expect(parsed.rawAnnotations).toHaveLength(1);
    expect(parsed.rawAnnotations[0].bar).toBe(1);
    expect(parsed.rawAnnotations[0].num).toBe(0);

    // Split <ornaments> across two <notations> blocks linked as 1 trill on E5 (+ 1 slashed grace acciaccatura on B4)
    const trills = parsed.ornaments!.filter((o) => o.kind === 'trill');
    const graces = parsed.ornaments!.filter((o) => o.kind === 'acciaccatura');
    expect(trills).toHaveLength(1);
    expect(trills[0].pitch).toBe(76);
    expect(graces).toHaveLength(1);
    expect(graces[0].pitch).toBe(71);
    expect(parsed.linkedOrnamentNotes).toBe(1);

    const byMidi = new Map(allNotes.map((n) => [n.midi, { note: n, mark: marks.get(n)! }]));

    // Slashed grace B4 (MIDI 71): notation[8] (slash) === 1
    expect(byMidi.get(71)!.mark.notation[8]).toBe(1);

    // C5 (MIDI 72): slur start, beam begin, tenuto[1], accent[2], arpeggiate[5], local ff dynamic
    const c5 = byMidi.get(72)!.mark;
    expect(c5.slurBeam).toEqual([1, 0, 0, 1, 0, 0]);
    expect(c5.notation).toEqual([0, 1, 1, 0, 0, 1, 0, 0, 0]);
    expect(c5.dynamic).toBeGreaterThan(0);

    // D5 (MIDI 74): slur continue, beam continue, staccatissimo[3], strong-accent[6]
    const d5 = byMidi.get(74)!.mark;
    expect(d5.slurBeam).toEqual([0, 1, 0, 0, 1, 0]);
    expect(d5.notation).toEqual([0, 0, 0, 1, 0, 0, 1, 0, 0]);

    // E5 (MIDI 76): slur stop, beam end, trill-mark[0], fermata[4], cue[7]
    const e5 = byMidi.get(76)!.mark;
    expect(e5.slurBeam).toEqual([0, 0, 1, 0, 0, 1]);
    expect(e5.notation).toEqual([1, 0, 0, 0, 1, 0, 0, 1, 0]);

    // Parallel voices: staff 1 voice 1 and staff 2 voice 1 must get distinct voice IDs
    expect(byMidi.get(72)!.mark.voice).not.toBe(byMidi.get(48)!.mark.voice);
  });

  it('prefers sounding <tie> over <notations><tied> and handles cross-voice tie stops carrying a slur start', async () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>480</divisions>
        <key><fifths>0</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <!-- Voice 1: G4 quarter with tie start (handed off to voice 2 at beat 2) -->
      <note>
        <pitch><step>G</step><octave>4</octave></pitch>
        <duration>480</duration><tie type="start"/><voice>1</voice><type>quarter</type><staff>1</staff>
        <notations><tied type="start"/></notations>
      </note>
      <!-- Voice 1: A4 quarter with <tie type="let-ring"/> overriding <notations><tied type="start"/> -->
      <note>
        <pitch><step>A</step><octave>4</octave></pitch>
        <duration>480</duration><tie type="let-ring"/><voice>1</voice><type>quarter</type><staff>1</staff>
        <notations><tied type="start"/></notations>
      </note>
      <!-- Voice 1: A4 quarter with notated <tied type="stop"/> only (must NOT merge with let-ring A4) -->
      <note>
        <pitch><step>A</step><octave>4</octave></pitch>
        <duration>480</duration><voice>1</voice><type>quarter</type><staff>1</staff>
        <notations><tied type="stop"/></notations>
      </note>
      <note><rest/><duration>480</duration><voice>1</voice><type>quarter</type><staff>1</staff></note>
      <!-- Voice 2: rest beat 1, then cross-voice G4 tie stop carrying slur start, followed by two equal-tick chord tones -->
      <backup><duration>1920</duration></backup>
      <note><rest/><duration>480</duration><voice>2</voice><type>quarter</type><staff>1</staff></note>
      <note>
        <pitch><step>G</step><octave>4</octave></pitch>
        <duration>480</duration><tie type="stop"/><voice>2</voice><type>quarter</type><staff>1</staff>
        <notations><tied type="stop"/><slur type="start"/></notations>
      </note>
      <!-- First chord note in voice 2 at beat 3 (must inherit carried slur start via tie-breaking order) -->
      <note>
        <pitch><step>E</step><octave>4</octave></pitch>
        <duration>480</duration><voice>2</voice><type>quarter</type><staff>1</staff>
      </note>
      <!-- Second chord note in voice 2 at beat 3 (same tick, later in array -> must NOT inherit slur start) -->
      <note>
        <chord/>
        <pitch><step>C</step><octave>4</octave></pitch>
        <duration>480</duration><voice>2</voice><type>quarter</type><staff>1</staff>
      </note>
      <note><rest/><duration>480</duration><voice>2</voice><type>quarter</type><staff>1</staff></note>
    </measure>
  </part>
</score-partwise>`;

    const parsed = await parseXml(xml, 'ties_and_slurs.musicxml');
    const allNotes = parsed.midi.tracks.flatMap((t) => t.notes);
    const marks = parsed.performanceMarks!;

    // Cross-voice G4 tie (voice 1 -> voice 2) merged into one half note (2 beats = 960 ticks)
    const g4 = allNotes.find((n) => n.midi === 67)!;
    expect(g4).toBeDefined();
    expect(allNotes.filter((n) => n.midi === 67)).toHaveLength(1);
    expect(g4.durationTicks / parsed.midi.header.ppq).toBeCloseTo(2.0, 2);
    expect(marks.get(g4)!.tied).toBe(true);

    // Sounding <tie type="let-ring"/> prevented fallback to <notations><tied type="start"/>, so two separate A4 notes remain
    expect(allNotes.filter((n) => n.midi === 69)).toHaveLength(2);

    // Slur start from the joined voice-2 G4 tie stop transfers to the FIRST equal-tick note in voice 2 (E4, MIDI 64), not C4 (MIDI 60)
    const e4 = allNotes.find((n) => n.midi === 64)!;
    const c4 = allNotes.find((n) => n.midi === 60)!;
    expect(marks.get(e4)!.slurBeam[0]).toBe(1);
    expect(marks.get(c4)!.slurBeam[0]).toBe(0);
  });
});

describe('NeuralOrnamentEngineV6, pianoChannel routing, and restorePerformance native arpeggios', () => {
  afterEach(() => setOrnamentNetV6(null));

  it('preserves native neural arpeggio onsets untouched in restorePerformance at default sweep', () => {
    const midi = new Midi();
    midi.header.setTempo(90);
    const tr = midi.addTrack();
    const motif = [48, 55, 64, 72];
    for (let k = 0; k < motif.length; k++) {
      tr.addNote({
        midi: motif[k],
        ticks: 0,
        durationTicks: midi.header.ppq,
        velocity: 0.65,
      });
    }
    const arps = [{ bar: 1, num: 0, den: midi.header.ppq * 4 }];
    // Direct synthetic performance notes with a wide +300 ms native cross-hand arpeggio roll
    const principals: SimpleNote[] = [
      { p: 48, s: 0.0, d: 0.67, v: 64 },
      { p: 55, s: 0.1, d: 0.67, v: 64 },
      { p: 64, s: 0.2, d: 0.67, v: 64 },
      { p: 72, s: 0.3, d: 0.67, v: 64 },
    ];

    const restored = restorePerformance(
      midi,
      principals,
      arps,
      defaultArpeggioMs,
      [],
      0,
      0,
      true,
      2,
    );
    expect(restored.notes[0].s).toBeCloseTo(principals[0].s, 5);
    expect(restored.notes[3].s).toBeCloseTo(principals[3].s, 5);
    expect(restored.notes[3].s - restored.notes[0].s).toBeGreaterThan(0.2);
    for (let k = 1; k < 4; k++)
      expect(restored.notes[k].s).toBeGreaterThan(restored.notes[k - 1].s);
  });

  it('realizes long Romantic trills at sparkling piano speed and aligns final pitch to resolution', () => {
    const engine = new NeuralOrnamentEngineV6(makeZeroOrnamentModel());
    setOrnamentNetV6(engine);

    const host: SimpleNote = { p: 82, s: 1.0, d: 2.0, v: 76, scoreIndex: 0 };
    const nextGrace: SimpleNote = { p: 81, s: 3.0, d: 0.12, v: 64, scoreIndex: 1 };
    const mark: ScoreOrnament = {
      kind: 'trill',
      index: 0,
      pitch: 82,
      upper: 84,
      lower: 81,
      next: 1,
      writtenDuration: 1.5,
      writtenGap: 1.5,
      quarterSeconds: 0.75,
      period: 'romantic',
    };

    const realized = realizeOrnamentNeuralV6(host, mark, undefined, nextGrace, engine, 0);
    expect(realized).not.toBeNull();
    // 2-second Romantic trill should have sparkling concert density (24-36 notes, ~58-82ms avg IOI)
    expect(realized!.length).toBeGreaterThanOrEqual(24);
    expect(realized!.length).toBeLessThanOrEqual(36);
    // Must end on main pitch Bb5 (82) so it flows cleanly into A5 (81) turnaround!
    expect(realized![realized!.length - 1].p).toBe(82);
    // Opening note keeps crisp full strike; repeating strokes engage double-escapement softRepeat routing!
    expect(realized![0].softRepeat).toBeFalsy();
    expect(realized![1].softRepeat).toBe(true);
    expect(pianoChannel(realized![1])).toBe(SOFT_REPEAT_MID_CHANNEL);
    expect(pianoChannel({ ...realized![1], p: 99 })).toBe(SOFT_REPEAT_HIGH_CHANNEL);
    expect(pianoChannel(realized![1], true)).toBeGreaterThanOrEqual(10);
    // Vocal opening breath (first IOI slower than shimmering mid-body IOI) & graceful tail ritard
    const firstIoi = realized![1].s - realized![0].s;
    const midIdx = Math.floor(realized!.length / 2);
    const midIoi = realized![midIdx + 1].s - realized![midIdx].s;
    const tailIoi = realized![realized!.length - 1].s - realized![realized!.length - 2].s;
    expect(firstIoi).toBeGreaterThan(midIoi * 1.2);
    expect(tailIoi).toBeGreaterThan(midIoi * 1.1);
    // Strictly monotonic onsets, controlled velvety velocity & safe same-key clearance (no key collision)
    for (let i = 1; i < realized!.length; i++) {
      expect(realized![i].s).toBeGreaterThan(realized![i - 1].s);
      expect(realized![i].v).toBeGreaterThanOrEqual(16);
      expect(realized![i].v).toBeLessThanOrEqual(118);
      if (i >= 2 && realized![i].p === realized![i - 2].p) {
        expect(realized![i - 2].s + realized![i - 2].d).toBeLessThan(realized![i].s);
      }
    }

    // Short Baroque mordents must stay crisp without softRepeat
    const mordentMark: ScoreOrnament = {
      kind: 'mordent',
      index: 0,
      pitch: 72,
      upper: 74,
      lower: 71,
      writtenDuration: 0.25,
      writtenGap: 0.25,
      quarterSeconds: 0.5,
      period: 'baroque',
    };
    const mordent = realizeOrnamentNeuralV6(
      { p: 72, s: 0, d: 0.25, v: 70 },
      mordentMark,
      undefined,
      undefined,
      engine,
      0,
    );
    expect(mordent).not.toBeNull();
    expect(mordent!.every((n) => !n.softRepeat)).toBe(true);

    // playOrnaments dispatches cleanly to the active NeuralOrnamentEngineV6
    const expanded = playOrnaments([host, nextGrace], [mark], 42, 0, undefined, 0);
    expect(expanded.length).toBe(realized!.length + 1);
  });

  it('wires single tremolos, grace notes, tailTurn Nachschlag (before split), hostStretch, and OrnamentNetV11 ctx[40..43] cleanly', async () => {
    const prevDom = globalThis.DOMParser;
    (globalThis as unknown as { DOMParser: typeof DOMParser }).DOMParser = DOMParser;
    try {
      // Single-note tremolo (`type="single"`) + slashed acciaccatura + unslashed appoggiatura
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>480</divisions>
        <key><fifths>0</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <direction><sound tempo="96"/></direction>
      <note>
        <pitch><step>C</step><octave>5</octave></pitch>
        <duration>960</duration><voice>1</voice><type>half</type><staff>1</staff>
        <notations><ornaments><tremolo type="single">2</tremolo></ornaments></notations>
      </note>
      <note><grace slash="yes"/><pitch><step>F</step><octave>5</octave></pitch><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note>
        <pitch><step>E</step><octave>5</octave></pitch>
        <duration>480</duration><voice>1</voice><type>quarter</type><staff>1</staff>
      </note>
      <note><grace slash="no"/><pitch><step>D</step><octave>5</octave></pitch><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note>
        <pitch><step>C</step><octave>5</octave></pitch>
        <duration>480</duration><voice>1</voice><type>quarter</type><staff>1</staff>
      </note>
    </measure>
  </part>
</score-partwise>`;

      const parsed = await parseMusicXmlFile(new File([xml], 'single_trem_grace.musicxml'));
      expect(parsed.linkedOrnamentNotes).toBe(1);
      const trem = parsed.ornaments!.find((o) => o.kind === 'tremolo');
      const acc = parsed.ornaments!.find((o) => o.kind === 'acciaccatura');
      const app = parsed.ornaments!.find((o) => o.kind === 'appoggiatura');
      expect(trem).toBeDefined();
      expect(trem!.beats).toBe(8); // half note (2q) * 2^2 = 8 16th attacks
      expect(trem!.upper).toBe(72);
      expect(trem!.lower).toBe(72);
      expect(acc?.pitch).toBe(77);
      expect(app?.pitch).toBe(74);

      // Verify modelScore assigns ornamentKind === 6 for tremolos (un-zeroing f176[:, 166..167]!)
      const { modelScore } = await import('../../src/engine/performance/client');
      const { extractOpuslinV11Features } = await import(
        '../../src/engine/performance/opuslinPerformerV11'
      );
      const mScore = modelScore(
        parsed.midi,
        'Franz Schubert',
        parsed.performanceMarks,
        parsed.ornaments,
      );
      expect(mScore.notes[trem!.index].ornamentKind).toBe(6);
      const ext = extractOpuslinV11Features(mScore);
      expect(ext.features[trem!.index * 176 + 166]).toBe(1);
      expect(ext.features[trem!.index * 176 + 167]).toBe(1);

      // Build a v11 (in_dim=44) engine spy that records ctx[40..43] and emits non-flat timing16 & hostStretch
      const z1d = (n: number, val = 0) => ({
        shape: [n],
        b64: encodeF16Array(new Array(n).fill(val)),
      });
      const z2d = (r: number, c: number) => ({ shape: [r, c], b64: btoa('\0'.repeat(r * c * 2)) });
      const headBias = new Array(36).fill(0);
      headBias[0] = 3.5; // kPred ~ 11
      headBias[1] = 0.8;
      // Curved timing16 (dtMax/dtMin > 1.4) + positive hostStretch
      for (let i = 0; i < 15; i++) headBias[2 + i] = i < 3 ? 0.35 : i > 11 ? 0.3 : -0.15;
      headBias[34] = 0.85; // hostStretch ~ +0.17
      const v11Engine = new NeuralOrnamentEngineV6({
        version: 11,
        in_dim: 44,
        style_dim: 32,
        knots: 16,
        style_protos: [new Array(32).fill(0)],
        weights: {
          'in_proj.0.weight': z2d(16, 76),
          'in_proj.0.bias': z1d(16),
          'in_proj.1.weight': z1d(16, 1),
          'in_proj.1.bias': z1d(16),
          'blocks.0.norm.weight': z1d(16, 1),
          'blocks.0.norm.bias': z1d(16),
          'blocks.0.fc1.weight': z2d(32, 16),
          'blocks.0.fc1.bias': z1d(32),
          'blocks.0.fc2.weight': z2d(16, 32),
          'blocks.0.fc2.bias': z1d(16),
          'blocks.1.norm.weight': z1d(16, 1),
          'blocks.1.norm.bias': z1d(16),
          'blocks.1.fc1.weight': z2d(32, 16),
          'blocks.1.fc1.bias': z1d(32),
          'blocks.1.fc2.weight': z2d(16, 32),
          'blocks.1.fc2.bias': z1d(16),
          'blocks.2.norm.weight': z1d(16, 1),
          'blocks.2.norm.bias': z1d(16),
          'blocks.2.fc1.weight': z2d(32, 16),
          'blocks.2.fc1.bias': z1d(32),
          'blocks.2.fc2.weight': z2d(16, 32),
          'blocks.2.fc2.bias': z1d(16),
          'final_norm.weight': z1d(16, 1),
          'final_norm.bias': z1d(16),
          'head.weight': z2d(36, 16),
          'head.bias': { shape: [36], b64: encodeF16Array(headBias) },
        },
      });
      const seenCtx: Float32Array[] = [];
      const origPred = v11Engine.predict.bind(v11Engine);
      v11Engine.predict = (ctx, sid, zs) => {
        seenCtx.push(ctx.slice());
        return origPred(ctx, sid, zs);
      };
      setOrnamentNetV6(v11Engine);

      const baseNotes: SimpleNote[] = mScore.notes.map((n, i) => ({
        p: n.p,
        s: n.s,
        d: n.d,
        v: n.v,
        scoreTime: n.s,
        scoreIndex: i,
      }));
      const realized = playOrnaments(baseNotes, parsed.ornaments!, 7, 0, undefined, 0);
      // 1 tremolo (1 -> 8) + 2 graces (1 -> 1 each) + 2 principals = 12 notes, zero wrong pitches!
      expect(realized).toHaveLength(12);
      expect(seenCtx.some((c) => c[40] === 1 && c[0] === 0.5)).toBe(true); // tremolo
      expect(seenCtx.some((c) => c[41] === 1 && c[3] === 0.5)).toBe(true); // acciaccatura
      expect(seenCtx.some((c) => c[42] === 1 && c[3] === 0.5)).toBe(true); // appoggiatura

      // tailTurn Nachschlag triggers ctx[43]=1 BEFORE split on both head & tail!
      const beforeSplit = seenCtx.length;
      const hostTT: SimpleNote = { p: 79, s: 1.0, d: 1.2, v: 74, scoreTime: 1.0, scoreIndex: 0 };
      const nextTT: SimpleNote = { p: 77, s: 2.5, d: 0.5, v: 70, scoreTime: 2.5, scoreIndex: 1 };
      const markTT: ScoreOrnament = {
        kind: 'trill',
        index: 0,
        pitch: 79,
        upper: 81,
        lower: 77,
        next: 1,
        writtenDuration: 1.2,
        writtenGap: 1.5,
        quarterSeconds: 0.6,
        period: 'romantic',
        tailTurn: { offset: 0.72, upper: 81, lower: 77 },
      };
      const ttOut = realizeOrnamentNeuralV6(hostTT, markTT, undefined, nextTT, v11Engine, 0);
      expect(ttOut).not.toBeNull();
      const splitCtxs = seenCtx.slice(beforeSplit);
      expect(splitCtxs.length).toBeGreaterThanOrEqual(2);
      expect(splitCtxs.every((c) => c[43] === 1)).toBe(true);

      // pred.hostStretch safely expands/contracts span within slack without shifting host.s or colliding with next.s
      const mkStretchEng = (hs: number) =>
        Object.assign(Object.create(Object.getPrototypeOf(v11Engine)), v11Engine, {
          predict: (ctx: Float32Array, sid?: number) => ({
            ...origPred(ctx, sid),
            hostStretch: hs,
          }),
        }) as NeuralOrnamentEngineV6;
      const turnHost: SimpleNote = { p: 74, s: 2.0, d: 0.7, v: 72, scoreTime: 2.0, scoreIndex: 0 };
      const turnNext: SimpleNote = { p: 76, s: 3.0, d: 0.5, v: 72, scoreTime: 3.0, scoreIndex: 1 };
      const turnMark: ScoreOrnament = {
        kind: 'turn',
        index: 0,
        pitch: 74,
        upper: 76,
        lower: 72,
        next: 1,
        writtenDuration: 0.7,
        writtenGap: 1.0,
        quarterSeconds: 0.5,
        period: 'romantic',
      };
      const negOut = realizeOrnamentNeuralV6(
        turnHost,
        turnMark,
        undefined,
        turnNext,
        mkStretchEng(-0.2),
        0,
      )!;
      const posOut = realizeOrnamentNeuralV6(
        turnHost,
        turnMark,
        undefined,
        turnNext,
        mkStretchEng(+0.2),
        0,
      )!;
      const negEnd = negOut[negOut.length - 1].s + negOut[negOut.length - 1].d;
      const posEnd = posOut[posOut.length - 1].s + posOut[posOut.length - 1].d;
      expect(posOut[0].s).toBe(turnHost.s);
      expect(posEnd).toBeGreaterThan(negEnd + 0.04);
      expect(posEnd).toBeLessThanOrEqual(turnNext.s);
    } finally {
      (globalThis as unknown as { DOMParser: typeof prevDom }).DOMParser = prevDom;
    }
  });

  it('extracts LilyPond grace ornaments via mergeGraceOrnaments on bundled Schumann Träumerei without chopping tied held bass graces', () => {
    const ly = readFileSync(
      resolve('catalog/seed/files/schumann/schumann_traumerei_op15_no7.ly'),
      'utf8',
    );
    const midi = new Midi(
      readFileSync(resolve('src/assets/score-playback/schumann_traumerei.mid')),
    );
    const exprText = JSON.parse(
      readFileSync(resolve('src/assets/score-playback/schumann_traumerei.expression.json'), 'utf8'),
    ) as string;
    const marks = lilyExpression(midi, ly, exprText);
    const orns = mergeGraceOrnaments(midi, marks, [], 'Robert Alexander Schumann');

    // Must emit Bar 3 Bb2->F3~, Bar 7 C#3->A3~, and Bar 17 C4->F4 grace ornaments
    expect(orns.length).toBeGreaterThanOrEqual(4);
    const bar3Grace = orns.find((o) => o.index === 12);
    expect(bar3Grace).toBeDefined();
    expect(bar3Grace!.kind).toBe('appoggiatura');
    expect(bar3Grace!.pitch).toBe(46); // Bb2
    expect(bar3Grace!.next).toBe(13); // tied F3~
    // Tied held bass F3~ (#13) must NOT be tagged as an untied grace ornament (keeps its full dotted-half hold!)
    expect(orns.find((o) => o.index === 13)).toBeUndefined();
  });

  it('keeps Romantic turns, pralls, and short trills lyrical without pedaled-duration rushing or dead freezes, and preserves long Nachschlag trill flow', async () => {
    const { realizeOrnamentMicroGestureV12 } = await import(
      '../../src/engine/performance/ornamentNetV6'
    );
    setOrnamentNetV6(null);

    // 1. Chopin Op. 9 No. 2 Bar 2 / Bar 26 style turn on an eighth note (`writtenGap=0.45s`)
    //    even when sustain pedal shortens `host.d` to `0.18s` and neural `raw44` predicts extreme landing!
    const turnHost: SimpleNote = { p: 72, s: 7.4, d: 0.18, v: 66, scoreTime: 6.818, scoreIndex: 0 };
    const turnNext: SimpleNote = {
      p: 84,
      s: 7.85,
      d: 0.65,
      v: 78,
      scoreTime: 7.273,
      scoreIndex: 1,
    };
    const turnMark: ScoreOrnament = {
      kind: 'turn',
      index: 0,
      pitch: 72,
      upper: 73,
      lower: 71,
      next: 1,
      writtenDuration: 0.45,
      writtenGap: 0.45,
      quarterSeconds: 0.9,
      period: 'romantic',
    };
    // Test BOTH extreme-low landing (-1.2) and extreme-high landing (+2.0) + spiky timing16
    for (const landLogit of [-1.2, 2.0]) {
      const raw44 = new Array<number>(44).fill(0);
      raw44[0] = Math.log2(6);
      raw44[1] = landLogit;
      for (let i = 0; i < 15; i++) raw44[2 + i] = i % 2 === 0 ? 1.4 : -1.2;
      const out = realizeOrnamentMicroGestureV12(
        turnHost,
        turnMark,
        undefined,
        turnNext,
        raw44,
        0,
      )!;
      expect(out).toHaveLength(4);
      const iois = [out[1].s - out[0].s, out[2].s - out[1].s, out[3].s - out[2].s];
      const tail = turnNext.s - out[3].s;
      for (const dt of iois) expect(dt).toBeGreaterThanOrEqual(0.085);
      // Smooth adjacent-note flow (no jerky beginner stumble) and balanced arrival into C6 (no freeze or last-note hurry)
      expect(Math.max(...iois) / Math.min(...iois)).toBeLessThanOrEqual(1.38);
      expect(tail).toBeGreaterThanOrEqual(0.095);
      expect(tail).toBeLessThanOrEqual(0.155);
    }

    // Rule fallback (`playOrnaments` with no neural engine) must also be smooth & unhurried
    const fallbackTurn = playOrnaments([turnHost, turnNext], [turnMark], 42, 0).filter(
      (n) => n.scoreTime === 6.818,
    );
    expect(fallbackTurn).toHaveLength(4);
    const fbIois = [
      fallbackTurn[1].s - fallbackTurn[0].s,
      fallbackTurn[2].s - fallbackTurn[1].s,
      fallbackTurn[3].s - fallbackTurn[2].s,
    ];
    expect(Math.min(...fbIois)).toBeGreaterThanOrEqual(0.09);
    expect(turnNext.s - fallbackTurn[3].s).toBeLessThanOrEqual(0.145);

    // 2. Sixteenth-note Romantic prall with pedaled short `host.d=0.07s` inside `0.22s` slot:
    //    must NEVER collapse to 21-26 ms machine-gun twitches!
    const prallHost: SimpleNote = {
      p: 75,
      s: 20.0,
      d: 0.07,
      v: 68,
      scoreTime: 20.0,
      scoreIndex: 0,
    };
    const prallNext: SimpleNote = {
      p: 74,
      s: 20.22,
      d: 0.22,
      v: 66,
      scoreTime: 20.22,
      scoreIndex: 1,
    };
    const prallMark: ScoreOrnament = {
      kind: 'prall',
      index: 0,
      pitch: 75,
      upper: 77,
      lower: 74,
      next: 1,
      writtenDuration: 0.22,
      writtenGap: 0.22,
      quarterSeconds: 0.9,
      period: 'romantic',
    };
    const rawPrall = new Array<number>(44).fill(0);
    rawPrall[1] = -1.5; // would have produced 21 ms twitches before fix!
    const prallOut = realizeOrnamentMicroGestureV12(
      prallHost,
      prallMark,
      undefined,
      prallNext,
      rawPrall,
      0,
    )!;
    expect(prallOut).toHaveLength(3);
    expect(prallOut[1].s - prallOut[0].s).toBeGreaterThanOrEqual(0.058);
    expect(prallOut[2].s - prallOut[1].s).toBeGreaterThanOrEqual(0.058);
    expect(prallNext.s - prallOut[2].s).toBeGreaterThanOrEqual(0.06);

    // 3. Long Nachschlag trill with negative neural `hostStretch` (-0.20):
    //    must NOT shrink below `baseSpan` or leave a >120 ms dead pause before the closing grace notes!
    const trillHost: SimpleNote = {
      p: 77,
      s: 30.0,
      d: 0.85,
      v: 67,
      scoreTime: 30.0,
      scoreIndex: 0,
    };
    const trillGrace: SimpleNote = {
      p: 76,
      s: 31.0,
      d: 0.07,
      v: 66,
      scoreTime: 31.0,
      scoreIndex: 1,
    };
    const trillMark: ScoreOrnament = {
      kind: 'trill',
      index: 0,
      pitch: 77,
      upper: 79,
      lower: 75,
      next: 1,
      writtenDuration: 1.0,
      writtenGap: 1.0,
      quarterSeconds: 0.9,
      period: 'romantic',
      nachschlag: true,
    };
    const rawTrill = new Array<number>(44).fill(0);
    rawTrill[0] = Math.log2(16);
    rawTrill[1] = 2.4;
    rawTrill[34] = -1.8; // negative hostStretch ~ -0.24
    const trillOut = realizeOrnamentMicroGestureV12(
      trillHost,
      trillMark,
      undefined,
      trillGrace,
      rawTrill,
      0,
    )!;
    expect(trillOut.length).toBeGreaterThanOrEqual(12);
    expect(trillGrace.s - trillOut[trillOut.length - 1].s).toBeLessThanOrEqual(0.11);
  });

  it('extracts LilyPond French expression marks, con sordina CC67, markup Ped. CC64, and MusicXML downward arpeggios', async () => {
    const { modelScore } = await import('../../src/engine/performance/client');
    const { extractModelScoreXmlExtrasV11, extractOpuslinV11Features } = await import(
      '../../src/engine/performance/opuslinPerformerV11'
    );

    // 1. Bundled Debussy Clair de lune: 'Andante très expressif' -> rubatoExpr=1, 'con sordina' -> CC67=127
    const clairLy = readFileSync(resolve('catalog/seed/files/clair_de_lune.ly'), 'utf8');
    const clairMidi = new Midi(
      readFileSync(resolve('src/assets/score-playback/clair_de_lune.mid')),
    );
    const clairExpr = JSON.parse(
      readFileSync(resolve('src/assets/score-playback/clair_de_lune.expression.json'), 'utf8'),
    ) as string;
    const clairMarks = lilyExpression(clairMidi, clairLy, clairExpr);
    const clairScore = modelScore(clairMidi, 'Claude Debussy', clairMarks);
    expect(clairScore.notes[0].rubatoExpr).toBe(1);
    expect(clairScore.pedals.some((p) => p.number === 67 && p.value === 127)).toBe(true);

    // 2. Bundled Chopin Op. 9 No. 2: 145 markup `pedal.Ped` / `pedal.*` events -> CC64 written pedal features!
    const op9Ly = readFileSync(resolve('catalog/works/editions/chopin_op9_2.ly'), 'utf8');
    const op9Midi = new Midi(readFileSync(resolve('src/assets/score-playback/chopin_op9_2.mid')));
    const op9Expr = JSON.parse(
      readFileSync(resolve('src/assets/score-playback/chopin_op9_2.expression.json'), 'utf8'),
    ) as string;
    const op9Marks = lilyExpression(op9Midi, op9Ly, op9Expr);
    const op9Score = modelScore(op9Midi, 'Frédéric Chopin', op9Marks);
    expect(op9Score.pedals.filter((p) => p.number === 64).length).toBeGreaterThanOrEqual(100);
    const op9Ext = extractOpuslinV11Features(op9Score);
    const xmlEx = extractModelScoreXmlExtrasV11(op9Score, op9Ext.spans);
    expect(xmlEx.hasWrittenPedal[0]).toBe(1);

    // 3. MusicXML downward `<arpeggiate direction="down"/>` + `<detached-legato/>` + `con sordina`
    const prevDom = globalThis.DOMParser;
    (globalThis as unknown as { DOMParser: typeof DOMParser }).DOMParser = DOMParser;
    try {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>480</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
      <direction><direction-type><words>con sordina</words></direction-type></direction>
      <note>
        <pitch><step>C</step><octave>4</octave></pitch><duration>960</duration><voice>1</voice><type>half</type>
        <notations><arpeggiate direction="down"/><articulations><detached-legato/></articulations></notations>
      </note>
      <note>
        <chord/><pitch><step>G</step><octave>4</octave></pitch><duration>960</duration><voice>1</voice><type>half</type>
        <notations><arpeggiate direction="down"/></notations>
      </note>
    </measure>
  </part>
</score-partwise>`;
      const parsed = await parseMusicXmlFile(new File([xml], 'down_arp.musicxml'));
      const mScore = modelScore(
        parsed.midi,
        'Claude Debussy',
        parsed.performanceMarks,
        parsed.ornaments,
        parsed.rawAnnotations,
      );
      expect(mScore.notes[0].notation[5]).toBe(-1);
      expect(mScore.notes[0].notation[1]).toBe(1); // detached-legato -> tenuto
      expect(mScore.pedals.some((p) => p.number === 67 && p.value === 127)).toBe(true);
    } finally {
      (globalThis as unknown as { DOMParser: typeof prevDom }).DOMParser = prevDom;
    }
  });
});

describe('playOrnaments inspect semantics for grace groups', () => {
  const auditIssues = (notes: SimpleNote[], plan: ScoreOrnament[]) => {
    const issues: string[] = [];
    playOrnaments(notes, plan, 0, 0, (m, hits) => {
      if (
        hits.length < 2 ||
        hits.some((h, i) => !Number.isFinite(h.s) || (i && h.s <= hits[i - 1].s))
      ) {
        issues.push(`Check ${m.kind} at note index ${m.index}`);
      }
    });
    return issues;
  };

  const graceMark = (
    index: number,
    pitch: number,
    next: number | undefined,
    group = 1,
  ): ScoreOrnament => ({
    kind: 'acciaccatura',
    index,
    pitch,
    upper: Math.max(pitch, 75),
    lower: Math.min(pitch, 75),
    next,
    group,
    writtenGap: 0.055,
    quarterSeconds: 0.6,
    writtenDuration: 0.053,
    period: 'romantic',
  });

  it('passes simultaneous distinct-pitch grace chords and chordal grace runs', () => {
    const chordNotes: SimpleNote[] = [
      { p: 72, s: 200.8976, d: 0.053, v: 80 },
      { p: 84, s: 200.8976, d: 0.053, v: 80 },
      { p: 75, s: 200.9522, d: 0.25, v: 90 },
    ];
    expect(auditIssues(chordNotes, [graceMark(0, 72, 2), graceMark(1, 84, 2)])).toEqual([]);

    const runNotes: SimpleNote[] = [
      { p: 72, s: 1.0, d: 0.04, v: 80 },
      { p: 84, s: 1.0, d: 0.04, v: 80 },
      { p: 74, s: 1.05, d: 0.04, v: 82 },
      { p: 75, s: 1.1, d: 0.25, v: 90 },
    ];
    const inspectedNext = new Map<number, number>();
    playOrnaments(
      runNotes,
      [graceMark(0, 72, 2), graceMark(1, 84, 2), graceMark(2, 74, 3)],
      0,
      0,
      (m, hits) => {
        expect(hits).toHaveLength(2);
        expect(hits[1].s).toBeGreaterThan(hits[0].s);
        inspectedNext.set(m.index, hits[1].s);
      },
    );
    expect(inspectedNext.get(0)).toBe(1.05);
    expect(inspectedNext.get(1)).toBe(1.05);
    expect(inspectedNext.get(2)).toBe(1.1);
  });

  it('still flags duplicate same-pitch hits, overlapping or out-of-order principals, and missing principals', () => {
    const dupNotes: SimpleNote[] = [
      { p: 72, s: 1.0, d: 0.05, v: 80 },
      { p: 72, s: 1.0, d: 0.05, v: 80 },
      { p: 75, s: 1.1, d: 0.25, v: 90 },
    ];
    expect(auditIssues(dupNotes, [graceMark(0, 72, 2), graceMark(1, 72, 2)])).toEqual([
      'Check acciaccatura at note index 0',
    ]);

    const sandwichDupNotes: SimpleNote[] = [
      { p: 72, s: 1.0, d: 0.05, v: 80 },
      { p: 84, s: 1.0, d: 0.05, v: 80 },
      { p: 72, s: 1.0, d: 0.05, v: 80 },
      { p: 75, s: 1.1, d: 0.25, v: 90 },
    ];
    expect(
      auditIssues(sandwichDupNotes, [
        graceMark(0, 72, 3),
        graceMark(1, 84, 3),
        graceMark(2, 72, 3),
      ]),
    ).toEqual(['Check acciaccatura at note index 0']);

    const sameOnsetPrinc: SimpleNote[] = [
      { p: 72, s: 1.0, d: 0.05, v: 80 },
      { p: 84, s: 1.0, d: 0.05, v: 80 },
      { p: 75, s: 1.0, d: 0.25, v: 90 },
    ];
    expect(auditIssues(sameOnsetPrinc, [graceMark(0, 72, 2), graceMark(1, 84, 2)])).toEqual([
      'Check acciaccatura at note index 0',
      'Check acciaccatura at note index 1',
    ]);

    const earlierPrinc: SimpleNote[] = [
      { p: 72, s: 1.0, d: 0.05, v: 80 },
      { p: 84, s: 1.0, d: 0.05, v: 80 },
      { p: 75, s: 0.95, d: 0.25, v: 90 },
    ];
    expect(auditIssues(earlierPrinc, [graceMark(0, 72, 2), graceMark(1, 84, 2)])).toEqual([
      'Check acciaccatura at note index 0',
      'Check acciaccatura at note index 1',
    ]);

    const missingPrinc: SimpleNote[] = [
      { p: 72, s: 1.0, d: 0.05, v: 80 },
      { p: 84, s: 1.0, d: 0.05, v: 80 },
    ];
    expect(
      auditIssues(missingPrinc, [graceMark(0, 72, undefined), graceMark(1, 84, undefined)]),
    ).toEqual(['Check acciaccatura at note index 0', 'Check acciaccatura at note index 1']);
  });
});
