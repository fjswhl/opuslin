import { render, waitFor } from '@testing-library/react';
import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FollowScorePanel } from '@/components/FollowScorePanel';
import { registerFollowScore, type FollowScore } from '@/engine/followScore';
import { pianoPlayer } from '@/engine/instances';
import { engravingSource } from '@/engine/musicXmlSheet';
import { useStudioStore } from '@/store/useStudioStore';

function asDocument(result: string | Document): Document {
  if (typeof result !== 'string') return result;
  return new DOMParser().parseFromString(result, 'application/xml');
}

describe('engravingSource MusicXML layout sanitization', () => {
  it('strips display-step/display-octave from hidden rests and extreme visible rests while keeping valid 1..7 rests', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <note print-object="no"><rest><display-step>F</display-step><display-octave>15</display-octave></rest><duration>480</duration><staff>2</staff></note>
      <note print-object="no"><rest><display-step>D</display-step><display-octave>-1</display-octave></rest><duration>480</duration><staff>2</staff></note>
      <note><rest><display-step>C</display-step><display-octave>16</display-octave></rest><duration>60</duration><type>32nd</type><staff>1</staff></note>
      <note><rest><display-step>B</display-step><display-octave>0</display-octave></rest><duration>60</duration><type>32nd</type><staff>1</staff></note>
      <note><rest><display-step>G</display-step><display-octave>1</display-octave></rest><duration>240</duration><type>eighth</type><staff>2</staff></note>
      <note><rest><display-step>C</display-step><display-octave>7</display-octave></rest><duration>240</duration><type>eighth</type><staff>1</staff></note>
    </measure>
  </part>
</score-partwise>`;

    const result = engravingSource(xml);
    expect(typeof result).not.toBe('string');
    const notes = [...asDocument(result).querySelectorAll('measure > note')];

    // Hidden rests lose display-step/display-octave so OSMD won't inflate skylines or staff gaps.
    expect(notes[0].querySelector('display-octave')).toBeNull();
    expect(notes[0].querySelector('display-step')).toBeNull();
    expect(notes[0].getAttribute('print-object')).toBe('no');
    expect(notes[1].querySelector('display-octave')).toBeNull();

    // Off-page dragged rest (octave 16 >= 10) loses position and is hidden for engraving.
    expect(notes[2].querySelector('display-octave')).toBeNull();
    expect(notes[2].getAttribute('print-object')).toBe('no');

    // Out-of-range but nearby visible rest (octave 0) is reset to default staff position and stays visible.
    expect(notes[3].querySelector('display-octave')).toBeNull();
    expect(notes[3].getAttribute('print-object')).toBeNull();

    // Legitimate low bass (1) and high treble (7) rests remain untouched.
    expect(notes[4].querySelector('display-octave')?.textContent).toBe('1');
    expect(notes[5].querySelector('display-octave')?.textContent).toBe('7');
  });

  it('reorders same-measure cross-voice wedge stop-before-start to the exact matching tick without splitting chords', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="6">
      <note><pitch><step>G</step><octave>3</octave></pitch><duration>960</duration><voice>1</voice><staff>1</staff></note>
      <direction placement="above"><direction-type><wedge type="stop" number="1"/></direction-type><staff>1</staff></direction>
      <backup><duration>960</duration></backup>
      <forward><duration>720</duration></forward>
      <direction placement="above"><direction-type><wedge type="diminuendo" number="1"/></direction-type><staff>1</staff></direction>
      <note><pitch><step>G</step><octave>3</octave></pitch><duration>240</duration><voice>2</voice><staff>1</staff></note>
      <note><chord/><pitch><step>B</step><octave>3</octave></pitch><duration>240</duration><voice>2</voice><staff>1</staff></note>
      <backup><duration>960</duration></backup>
    </measure>
  </part>
</score-partwise>`;

    const result = engravingSource(xml);
    expect(typeof result).not.toBe('string');
    const doc = asDocument(result);
    const children = [...doc.querySelector('measure')!.children];
    const dimIdx = children.findIndex((el) => el.querySelector('wedge[type="diminuendo"]'));
    const chordIdx = children.findIndex((el) => el.tagName === 'note' && el.querySelector('chord'));
    const stopIdx = children.findIndex((el) => el.querySelector('wedge[type="stop"]'));
    const secondBackupIdx = children.lastIndexOf(
      children.filter((el) => el.tagName === 'backup')[1],
    );

    expect(dimIdx).toBeGreaterThan(-1);
    expect(stopIdx).toBeGreaterThan(dimIdx);
    // Stop is placed after the chord tone at tick 960 and before the trailing backup.
    expect(stopIdx).toBeGreaterThan(chordIdx);
    expect(stopIdx).toBeLessThan(secondBackupIdx);
  });

  it('omits off-page dragged playback-only tempo directions while preserving printed tempo marks and non-tempo footnotes', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <direction placement="above">
        <direction-type><words relative-x="-59" relative-y="11">Lento a capriccio</words></direction-type>
        <staff>1</staff><sound tempo="48"/>
      </direction>
      <direction placement="above">
        <direction-type><words relative-x="170" relative-y="309">Lento a capriccio</words></direction-type>
        <staff>1</staff><sound tempo="48"/>
      </direction>
      <direction placement="above">
        <direction-type><metronome default-y="725" relative-y="38"><beat-unit>quarter</beat-unit><per-minute>10</per-minute></metronome></direction-type>
        <staff>1</staff><sound tempo="10"/>
      </direction>
      <direction placement="above">
        <direction-type><words relative-x="-891" relative-y="137">Lento</words></direction-type>
        <staff>1</staff><sound tempo="20"/>
      </direction>
      <direction placement="below">
        <direction-type><words relative-x="-877" relative-y="-932">*Perhaps two B</words></direction-type>
        <staff>1</staff>
      </direction>
      <direction placement="above">
        <direction-type><words relative-x="7" relative-y="252">ritardando</words></direction-type>
        <staff>1</staff><sound tempo="60"/>
      </direction>
    </measure>
  </part>
</score-partwise>`;

    const result = engravingSource(xml);
    expect(typeof result).not.toBe('string');
    const doc = asDocument(result);
    const remainingWords = [...doc.querySelectorAll('words')].map((w) => w.textContent);
    const remainingMetronomes = [...doc.querySelectorAll('metronome')];

    expect(remainingWords).toEqual(['Lento a capriccio', '*Perhaps two B', 'ritardando']);
    expect(remainingMetronomes).toHaveLength(0);
  });

  it('preserves converter21 crimson warning stripping and returns clean XML string unchanged', () => {
    const cleanXml = `<?xml version="1.0"?><score-partwise><part id="P1"><measure number="1"><note><pitch><step>C</step><octave>4</octave></pitch><duration>480</duration></note></measure></part></score-partwise>`;
    expect(engravingSource(cleanXml)).toBe(cleanXml);

    const flaggedXml = `<?xml version="1.0"?><score-partwise><identification><encoding><software>converter21</software></encoding></identification><part id="P1"><measure number="1"><direction><direction-type><words color="#dc143c">⚠</words></direction-type></direction></measure></part></score-partwise>`;
    const cleaned = asDocument(engravingSource(flaggedXml));
    expect(cleaned.querySelector('words')).toBeNull();
    expect(cleaned.querySelector('direction')).toBeNull();
  });
});

describe('FollowScorePanel ragged short system scaling', () => {
  let subscribeSpy: ReturnType<typeof vi.spyOn>;
  let getTimeSpy: ReturnType<typeof vi.spyOn>;
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let originalGetCTM: typeof SVGSVGElement.prototype.getCTM | undefined;

  beforeEach(() => {
    subscribeSpy = vi.spyOn(pianoPlayer, 'subscribeClock').mockImplementation(() => () => {});
    getTimeSpy = vi.spyOn(pianoPlayer, 'getCurrentTime').mockReturnValue(0);
    createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-row');
    revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    originalGetCTM = SVGSVGElement.prototype.getCTM;
    Object.defineProperty(SVGSVGElement.prototype, 'getCTM', {
      configurable: true,
      value: () => ({ a: 10, b: 0, c: 0, d: 10, e: 0, f: 0 }) as DOMMatrix,
    });
  });

  afterEach(() => {
    subscribeSpy.mockRestore();
    getTimeSpy.mockRestore();
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
    if (originalGetCTM) {
      Object.defineProperty(SVGSVGElement.prototype, 'getCTM', {
        configurable: true,
        value: originalGetCTM,
      });
    } else {
      delete (SVGSVGElement.prototype as Partial<SVGSVGElement>).getCTM;
    }
  });

  it('keeps a short final system at full system scale instead of inflating slotHeight or zooming in', async () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const track = midi.addTrack();
    track.addNote({ midi: 60, time: 0, duration: 1.9, velocity: 0.75 });
    track.addNote({ midi: 64, time: 2, duration: 1.9, velocity: 0.75 });

    const pages = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 100"><rect width="110" height="100" /></svg>',
    ];
    // Row 0 is full width (100 + 4 = 104); Row 1 is a short 2-bar final line (40 + 4 = 44 < 0.85 * 104).
    const score: FollowScore = {
      pages: [{ box: [0, 0, 110, 100] }],
      repeats: '',
      rows: [
        { page: 0, moment: 0, end: 1, left: 5, right: 105, top: 10, bottom: 34 },
        { page: 0, moment: 1, end: 2, left: 5, right: 45, top: 50, bottom: 74 },
      ],
      measures: [
        { moment: 0, end: 1, number: 1, left: 5, right: 105, row: 0 },
        { moment: 1, end: 2, number: 2, left: 5, right: 45, row: 1 },
      ],
    };
    registerFollowScore(pages, score);

    const notes = track.notes.map((n) => ({ p: n.midi, s: n.time, d: n.duration, v: n.velocity }));
    useStudioStore.setState({
      pieceId: 'ragged-last-test',
      performanceTitle: 'Ragged Last Test',
      scoreMidi: midi,
      activeTrack: 'score',
      activeTakeId: 'take-1',
      isPlaying: false,
      busy: false,
      loadSheetPages: async () => pages,
      takes: [
        {
          id: 'take-1',
          label: 'Take 1',
          model: 'rubato',
          scoreNotes: notes,
          restoredNotes: notes,
          aiNotes: notes,
          duration: 4,
          arpeggios: [],
        } as never,
      ],
    });

    const { container } = render(<FollowScorePanel onTimeline={() => {}} />);

    await waitFor(() => {
      expect(container.querySelectorAll('svg.follow-system')).toHaveLength(2);
    });

    const systems = [...container.querySelectorAll<SVGSVGElement>('svg.follow-system')];
    const vb0 = systems[0].getAttribute('viewBox')!.split(' ').map(Number);
    const vb1 = systems[1].getAttribute('viewBox')!.split(' ').map(Number);

    // Both systems share fullWidth (104) so the short final line keeps the same staff scale.
    expect(vb0[2]).toBe(104);
    expect(vb1[2]).toBe(104);
    // Same engraved height and same frameWidth -> equal height ratio (no 2.3x zoom distortion).
    expect(systems[0].style.height).toBe(systems[1].style.height);

    // slotHeight should reflect 25.4 / 104 ≈ 24.42cqw, NOT 25.4 / 44 ≈ 57.7cqw.
    const wrapper = container.querySelector<HTMLDivElement>('.follow-systems')!;
    const cqwMatch = wrapper.style.minHeight.match(/min\(([0-9.]+)cqw/);
    expect(cqwMatch).not.toBeNull();
    expect(Number(cqwMatch![1])).toBeLessThan(30);
  });
});
