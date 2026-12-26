import { describe, expect, it, afterEach } from 'vitest';
import { DOMParser } from 'linkedom';
import { Midi } from '@tonejs/midi';
import { parseMusicXmlFile } from '../../src/engine/scoreImport';
import { playOrnaments, type ScoreOrnament } from '../../src/engine/ornaments';
import { modelScore } from '../../src/engine/performance/client';
import {
  decodeOpuslinV5Performance,
  extractOpuslinV5Features,
  OPUSLIN_V5_BAR_FEATURE_DIM,
  OPUSLIN_V5_FEATURE_DIM,
  OPUSLIN_V5_TARGET_DIM,
} from '../../src/engine/performance/opuslinPerformerV5';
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
  withSustain,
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
      const file = new File([MAIDENS_PRAYER_M12_XML], 'maidens_m12.musicxml', { type: 'application/xml' });
      const parsed = await parseMusicXmlFile(file);
      const notes = parsed.midi.tracks.flatMap((t) => t.notes).sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);

      // Exactly 1 trill on Bb5 (MIDI 82); resolution Eb6 (MIDI 87) MUST NOT be trilled!
      expect(parsed.ornaments).toHaveLength(1);
      expect(parsed.ornaments![0].kind).toBe('trill');
      expect(parsed.ornaments![0].pitch).toBe(82);

      // 4 unslashed 32nd grace notes (A5=81, Bb5=82, G6=91, F6=89) must each get lyrical >= 0.10 beat (~75ms+ at 80 BPM)
      const graces = notes.slice(1, 5);
      expect(graces.map((g) => g.midi)).toEqual([81, 82, 91, 89]);
      for (const g of graces) {
        expect(g.durationTicks / parsed.midi.header.ppq).toBeGreaterThanOrEqual(0.10);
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
      const file = new File([WALDSTEIN_TIED_TRILL_XML], 'waldstein.musicxml', { type: 'application/xml' });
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

describe('OpuslinRubato v5 features, native arpeggios, and NeuralOrnamentEngineV6', () => {
  afterEach(() => setOrnamentNetV6(null));

  it('extracts finite 96-dim note & 48-dim repeat-aware bar features and preserves native cross-hand arpeggios', () => {
    const midi = new Midi();
    midi.header.setTempo(90);
    const tr = midi.addTrack();
    // 8 bars: bars 0-3 repeat identically in bars 4-7 to exercise repeat memory; bar 0 beat 0 is a 4-note arpeggio chord
    const motif = [48, 55, 64, 72];
    for (let bar = 0; bar < 8; bar++) {
      const baseTick = bar * 4 * midi.header.ppq;
      for (let k = 0; k < 4; k++) {
        const p = motif[k];
        tr.addNote({
          midi: p,
          ticks: baseTick + (bar === 0 && k < 4 ? 0 : k * midi.header.ppq),
          durationTicks: midi.header.ppq,
          velocity: 0.65,
        });
      }
    }
    const arps = [{ bar: 1, num: 0, den: midi.header.ppq * 4 }];
    const score = modelScore(midi, 'Debussy', undefined, [], arps);
    const ext = extractOpuslinV5Features(score);

    expect(ext.features.length).toBe(score.notes.length * OPUSLIN_V5_FEATURE_DIM);
    expect(ext.barFeatures.length).toBe(ext.nBars * OPUSLIN_V5_BAR_FEATURE_DIM);
    expect(Array.from(ext.features).every(Number.isFinite)).toBe(true);
    expect(Array.from(ext.barFeatures).every(Number.isFinite)).toBe(true);

    // Bar 0 chord notes must be marked as native arpeggios (col 80 = 1) with rank [-1..+1] (col 81)
    expect(ext.features[0 * OPUSLIN_V5_FEATURE_DIM + 80]).toBe(1);
    expect(ext.features[0 * OPUSLIN_V5_FEATURE_DIM + 81]).toBeCloseTo(-1, 3);
    expect(ext.features[3 * OPUSLIN_V5_FEATURE_DIM + 81]).toBeCloseTo(1, 3);

    // Construct synthetic predictions with a wide +300 ms native cross-hand arpeggio roll on bar 0 chord
    const pred = new Float32Array(score.notes.length * OPUSLIN_V5_TARGET_DIM);
    for (let i = 0; i < score.notes.length; i++) pred[i * OPUSLIN_V5_TARGET_DIM + 0] = 0.0; // vel 64
    pred[0 * OPUSLIN_V5_TARGET_DIM + 3] = -3.0; // -150ms
    pred[1 * OPUSLIN_V5_TARGET_DIM + 3] = -1.0; // -50ms
    pred[2 * OPUSLIN_V5_TARGET_DIM + 3] = 1.0;  // +50ms
    pred[3 * OPUSLIN_V5_TARGET_DIM + 3] = 3.0;  // +150ms

    const perf = decodeOpuslinV5Performance(score, pred, ext.spans, ext.features, 0, ext.barFeatures, ext.nBars, 2);
    expect(perf.nativeArpeggios).toBe(true);
    expect(perf.styleId).toBe(2);
    // Monotonic low-to-high sweep across all 4 arpeggio notes with wide neural span (> 200ms)
    expect(perf.notes[3].s - perf.notes[0].s).toBeGreaterThan(0.2);
    for (let k = 1; k < 4; k++) expect(perf.notes[k].s).toBeGreaterThan(perf.notes[k - 1].s);

    // restorePerformance preserves native neural arpeggio onsets untouched at default sweep
    const restored = restorePerformance(midi, perf.notes, arps, defaultArpeggioMs, [], 0, 0, true, 2);
    expect(restored.notes[0].s).toBeCloseTo(perf.notes[0].s, 5);
    expect(restored.notes[3].s).toBeCloseTo(perf.notes[3].s, 5);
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
    const mordent = realizeOrnamentNeuralV6({ p: 72, s: 0, d: 0.25, v: 70 }, mordentMark, undefined, undefined, engine, 0);
    expect(mordent).not.toBeNull();
    expect(mordent!.every((n) => !n.softRepeat)).toBe(true);

    // playOrnaments dispatches cleanly to the active NeuralOrnamentEngineV6
    const expanded = playOrnaments([host, nextGrace], [mark], 42, 0, undefined, 0);
    expect(expanded.length).toBe(realized!.length + 1);
  });

  it('transfers grace-note syncopated half-pedal onto principal beats and releases grace keys cleanly before pedal catch', () => {
    const midi = new Midi();
    midi.header.setTempo(80);
    const ppq = midi.header.ppq;
    const tr = midi.addTrack();
    // Mirror Maiden's Prayer opening: Eb -> [grace Eb] -> D -> [grace D] -> C -> [grace C] -> Bb
    const pattern = [
      { p: 75, t: 0, d: Math.round(ppq * 0.88), grace: false },
      { p: 75, t: Math.round(ppq * 0.88), d: Math.round(ppq * 0.12), grace: true },
      { p: 74, t: ppq, d: Math.round(ppq * 0.88), grace: false },
      { p: 74, t: Math.round(ppq * 1.88), d: Math.round(ppq * 0.12), grace: true },
      { p: 72, t: ppq * 2, d: Math.round(ppq * 0.88), grace: false },
      { p: 72, t: Math.round(ppq * 2.88), d: Math.round(ppq * 0.12), grace: true },
      { p: 70, t: ppq * 3, d: ppq, grace: false },
    ];
    const marks = new Map();
    for (const item of pattern) {
      tr.addNote({ midi: item.p, ticks: item.t, durationTicks: item.d, velocity: 0.8 });
      const added = tr.notes[tr.notes.length - 1];
      if (item.grace) {
        marks.set(added, {
          notation: [0, 0, 0, 0, 0, 0, 0, 0, 1],
          slurBeam: [1, 0, 0, 0, 0, 0],
        });
      }
    }
    const score = modelScore(midi, 'Badarzewska', marks);
    const ext = extractOpuslinV5Features(score);
    const pred = new Float32Array(score.notes.length * OPUSLIN_V5_TARGET_DIM);
    for (let i = 0; i < score.notes.length; i++) {
      const isGrace = pattern[i].grace;
      const off = i * OPUSLIN_V5_TARGET_DIM;
      pred[off + 0] = 0.6;
      // Simulate bounced octave finger hold (art ~ 0.35x) on principal beats + stretched grace (1.8x)
      // and syncopated half-pedal attack dip (pedDepth=0, pedLift=1 on principal; pedDepth=0.27 on grace)
      pred[off + 4] = isGrace ? 0.85 : -1.5;
      pred[off + 5] = isGrace ? 0.27 : 0.0;
      pred[off + 6] = isGrace ? 0.04 : 1.0;
    }

    const perf = decodeOpuslinV5Performance(score, pred, ext.spans, ext.features, 0, ext.barFeatures, ext.nBars, 0);
    const sustained = withSustain(perf.notes, perf.pedals, true);

    // Every principal beat (0, 2, 4) must ring smoothly into the next beat via syncopated half-pedal!
    for (const idx of [0, 2, 4]) {
      const nextOnset = perf.notes[idx + 1].s;
      expect(sustained[idx].d).toBeGreaterThan((nextOnset - perf.notes[idx].s) * 0.8);
    }
    // Every grace note (1, 3, 5) must release cleanly right at its principal note (+10ms) and NEVER blur into its sustain!
    for (const idx of [1, 3, 5]) {
      const principalOnset = perf.notes[idx + 1].s;
      expect(sustained[idx].s + sustained[idx].d).toBeLessThan(principalOnset + 0.025);
    }
  });
});
