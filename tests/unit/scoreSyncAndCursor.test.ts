import { Midi } from '@tonejs/midi';
import { describe, expect, it, vi } from 'vitest';
import {
  ensureRowDrawing,
  followTimeline,
  registerFollowScore,
  rowDrawings,
  type FollowScore,
} from '@/engine/followScore';
import { animateCursor, cursorPaths } from '@/engine/scoreCursor';
import { parseMusicXmlFile } from '@/engine/scoreImport';
import { measureTicksByMidi } from '@/engine/scoreStructure';

function makeUnSospiroTupletXml(measureCount: number): string {
  // Mirrors Liszt "Un sospiro" (S.144 No. 3): divisions=10080, 4/4, 7-tuplet 16ths (1440 each),
  // 28 notes per measure in voice 1 + <backup>40320</backup> + 28 notes in voice 2.
  const septNote = (step: string, octave: number, voice: number, staff: number) =>
    `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>1440</duration><voice>${voice}</voice><type>16th</type><time-modification><actual-notes>7</actual-notes><normal-notes>4</normal-notes></time-modification><staff>${staff}</staff></note>`;
  const measures: string[] = [];
  for (let m = 1; m <= measureCount; m++) {
    const attrs =
      m === 1
        ? '<attributes><divisions>10080</divisions><key><fifths>-5</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes><direction><sound tempo="72"/></direction>'
        : '';
    const v1 = Array.from({ length: 28 }, (_, i) => septNote('CDEFGAB'[i % 7], 5, 1, 1)).join('');
    const v2 = Array.from({ length: 28 }, (_, i) => septNote('CDEFGAB'[i % 7], 3, 2, 2)).join('');
    measures.push(
      `<measure number="${m}">${attrs}${v1}<backup><duration>40320</duration></backup>${v2}</measure>`,
    );
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">${measures.join('')}</part>
</score-partwise>`;
}

describe('MusicXML exact timing & score cursor alignment', () => {
  it('eliminates cumulative tuplet tick drift and backup voice offset (Un Sospiro 7-tuplets)', async () => {
    const bars = 24;
    const file = new File([makeUnSospiroTupletXml(bars)], 'un_sospiro_test.musicxml', {
      type: 'application/xml',
    });
    const parsed = await parseMusicXmlFile(file);
    const ppq = parsed.midi.header.ppq; // 480
    const barTicks = ppq * 4; // 1920

    const spans = measureTicksByMidi.get(parsed.midi);
    expect(spans).toHaveLength(bars);
    for (let i = 0; i < bars; i++) {
      expect(spans![i].startTick).toBe(i * barTicks);
      expect(spans![i].endTick).toBe((i + 1) * barTicks);
    }

    const notes = parsed.midi.tracks.flatMap((t) => t.notes);
    // Voice 1 (RH, octave 5 -> MIDI >= 72) and Voice 2 (LH, octave 3 -> MIDI <= 60)
    // must BOTH start at exact tick 0 on bar 1 and exact tick 1920 * i on bar i + 1!
    for (let i = 0; i < bars; i++) {
      const barStart = i * barTicks;
      const atDownbeat = notes.filter((n) => n.ticks === barStart);
      expect(atDownbeat.some((n) => n.midi >= 72)).toBe(true);
      expect(atDownbeat.some((n) => n.midi <= 60)).toBe(true);
    }
    const lastEndTick = Math.max(...notes.map((n) => n.ticks + n.durationTicks));
    expect(lastEndTick).toBe(bars * barTicks);
  });

  it('matches +/-2 tick rounded attacks in followTimeline and keeps beat anchors locked during smoothRuns', () => {
    const midi = new Midi();
    midi.header.setTempo(120); // 1 quarter = 0.5s, 1 whole = 2.0s, ppq = 480
    midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] });
    midi.header.update();
    const tr = midi.addTrack();

    // 1 bar of 4/4 with 16 fast 16th-note attacks (0.125s each <= 0.15s so smoothRuns activates).
    // Deliberately jitter one non-beat note by +1 tick in scoreTime and put an accidental spacing jump
    // right before beat 2 (anchor index 4) to verify smoothRuns does NOT shift beat 2's X coordinate.
    const anchors: Array<{ moment: number; x: number }> = [];
    const perfNotes: Array<{ p: number; s: number; d: number; v: number; scoreTime: number }> = [];
    let x = 10;
    for (let k = 0; k < 16; k++) {
      const moment = k / 16;
      const exactTick = k * 120;
      const storedTick = k === 3 ? exactTick + 1 : exactTick; // +1 tick rounding mismatch
      tr.addNote({ midi: 60 + (k % 12), ticks: storedTick, durationTicks: 120, velocity: 0.8 });
      const scoreTime = midi.header.ticksToSeconds(storedTick);
      const playedSec = k * 0.11 + (k >= 4 ? 0.03 : 0); // subtle expressive rubato
      perfNotes.push({ p: 60 + (k % 12), s: playedSec, d: 0.1, v: 80, scoreTime });
      anchors.push({ moment, x });
      // Wide accidental gap right before beat 2 (k = 3 -> 4), narrow gap after (k = 4 -> 5)
      x += k === 3 ? 6.0 : 2.0;
    }

    const score: FollowScore = {
      rows: [{ page: 0, moment: 0, end: 1, left: 8, right: x + 2, top: 0, bottom: 10 }],
      measures: [{ row: 0, number: 1, moment: 0, end: 1, left: 8, right: x + 2, anchors }],
      repeats: '',
      pages: [{ box: [0, 0, 100, 100] }],
    };

    const timeline = followTimeline(score, midi, perfNotes, 2.2, true);
    expect(timeline).toHaveLength(1);
    const cues = timeline[0].cues;
    // Note k = 3 (+1 tick offset) MUST hit performed onset directly (0.33s), not fallback interpolation
    expect(cues[3].start).toBeCloseTo(0.33, 5);
    // Beat boundaries k = 0, 4, 8, 12 must be tagged beat = true; others false
    expect(cues.map((c) => c.beat)).toEqual([
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
    ]);

    const paths = cursorPaths(timeline);
    const path = paths[0];
    // Beat 2 (k = 4) must keep its exact printed X + halfHead (0.45), untouched by smoothRuns
    const beat2Point = path.find((p) => Math.abs(p.start - cues[4].start) < 1e-6);
    expect(beat2Point).toBeDefined();
    expect(beat2Point!.x).toBeCloseTo(anchors[4].x + 0.45, 6);
    // Non-beat point k = 3 right before the wide accidental jump IS smoothed slightly rightward
    const note3Point = path.find((p) => Math.abs(p.start - cues[3].start) < 1e-6);
    expect(note3Point).toBeDefined();
    expect(note3Point!.x).toBeGreaterThan(anchors[3].x + 0.45);
  });

  it('avoids baking main-thread frame-stall delay into Web Animation startTime on row switches', () => {
    const fakeAnimation = {
      startTime: null as number | null,
      cancel: vi.fn(),
    };
    const line = {
      viewBox: { baseVal: { x: -0.6, y: 0, width: 1.2, height: 10 } },
      style: {} as CSSStyleDeclaration,
      animate: vi.fn(() => fakeAnimation),
    } as unknown as SVGSVGElement;
    const system = {
      getCTM: () => ({ a: 2, d: 2, e: 0, f: 0 }),
    } as unknown as SVGSVGElement;

    const prevRO = globalThis.ResizeObserver;
    const prevDoc = globalThis.document;
    const perfSpy = vi.spyOn(performance, 'now');

    class MockRO {
      observe() {}
      disconnect() {}
    }
    (globalThis as unknown as { ResizeObserver: typeof MockRO }).ResizeObserver = MockRO;

    try {
      // Simulate Chrome/Firefox where document.timeline.currentTime == rAF frameTime (10000 ms),
      // while main thread stalled 28 ms in layout/React commit so performance.now() is 10028 ms.
      (globalThis as unknown as { document: { timeline: { currentTime: number } } }).document = {
        timeline: { currentTime: 10000 },
      };
      perfSpy.mockReturnValue(10028);

      const path = [
        { start: 4.0, x: 10, speed: 5, anchor: true },
        { start: 6.0, x: 20, speed: 5, anchor: true },
      ];
      const ctrl = animateCursor(system, line, path);

      // Sync with rAF frameTime = 10000 (origin = 5000 ms -> song t=4.0s should start at 9000 ms)
      ctrl.sync(4.5, 5000, 10000);
      expect(fakeAnimation.startTime).toBeCloseTo(9000, 3);

      // Next row mounts synchronously inside useLayoutEffect (no frameTime arg) during a 35 ms stall
      (globalThis as unknown as { document: { timeline: { currentTime: number } } }).document = {
        timeline: { currentTime: 12000 },
      };
      perfSpy.mockReturnValue(12035);
      const nextPath = [
        { start: 6.0, x: 10, speed: 5, anchor: true },
        { start: 8.0, x: 20, speed: 5, anchor: true },
      ];
      const ctrl2 = animateCursor(system, line, nextPath);
      ctrl2.sync(6.0, 5000);
      // Must be 5000 + 6000 = 11000 ms, NOT 10965 ms (-35 ms ahead)!
      expect(fakeAnimation.startTime).toBeCloseTo(11000, 3);

      // Simulate iOS/iPadOS Safari +/-16 ms timeline/rAF quantization jitter over 60 frames:
      // `animation.startTime` must NOT be rewritten once anchored so CoreAnimation stays GPU-composited!
      let startWrites = 0;
      let storedStart: number | null = fakeAnimation.startTime;
      Object.defineProperty(fakeAnimation, 'startTime', {
        get: () => storedStart,
        set: (v: number | null) => {
          startWrites++;
          storedStart = v;
        },
        configurable: true,
      });
      for (let f = 1; f <= 60; f++) {
        const frameT = 12000 + f * 16.67;
        const jitter = (f % 2 === 0 ? 1 : -1) * 14; // +/-14 ms Safari ProMotion / coarsened clock jitter
        (globalThis as unknown as { document: { timeline: { currentTime: number } } }).document = {
          timeline: { currentTime: frameT + jitter },
        };
        ctrl2.sync(6.0 + f * 0.016, 5000, frameT);
      }
      expect(startWrites).toBe(0);

      ctrl.dispose();
      ctrl2.dispose();
    } finally {
      perfSpy.mockRestore();
      (globalThis as unknown as { ResizeObserver: typeof prevRO }).ResizeObserver = prevRO;
      (globalThis as unknown as { document: typeof prevDoc }).document = prevDoc;
    }
  });

  it('animates an HTML wrapper playhead (GPU-compositable) and reports layout matrix via onResize', () => {
    const fakeAnimation = {
      startTime: null as number | null,
      cancel: vi.fn(),
    };
    const innerSvg = {
      viewBox: { baseVal: { x: -0.6, y: 0, width: 1.2, height: 10 } },
    };
    const animateSpy = vi.fn(
      (_frames: Keyframe[], _opts?: KeyframeAnimationOptions) => fakeAnimation,
    );
    const lineDiv = {
      style: {} as CSSStyleDeclaration,
      querySelector: vi.fn((sel: string) => (sel === 'svg' ? innerSvg : null)),
      animate: animateSpy,
    } as unknown as HTMLElement;
    const matrix = { a: 2.5, d: 2.5, e: 4, f: 8 };
    const system = {
      getCTM: () => matrix,
    } as unknown as SVGSVGElement;

    const prevRO = globalThis.ResizeObserver;
    const prevDoc = globalThis.document;
    const observers: Array<() => void> = [];
    class MockRO {
      constructor(cb: () => void) {
        observers.push(cb);
      }
      observe() {}
      disconnect() {}
    }
    (globalThis as unknown as { ResizeObserver: typeof MockRO }).ResizeObserver = MockRO;
    (globalThis as unknown as { document: { timeline: { currentTime: number } } }).document = {
      timeline: { currentTime: 1000 },
    };

    try {
      const onResize = vi.fn();
      const path = [
        { start: 0, x: 10, speed: 5, anchor: true },
        { start: 2, x: 20, speed: 5, anchor: true },
      ];
      const ctrl = animateCursor(system, lineDiv, path, onResize);

      expect(onResize).toHaveBeenCalledTimes(1);
      expect(onResize).toHaveBeenCalledWith(matrix);
      expect(lineDiv.style.width).toBe(`${1.2 * 2.5}px`);

      // Trigger active playback sync so WAAPI animation is created with translate3d keyframes
      ctrl.sync(0.5, 500, 1000);
      expect(animateSpy).toHaveBeenCalledTimes(1);
      const frames = animateSpy.mock.calls[0][0];
      expect(frames[0].transform).toContain('translate3d(');

      observers.forEach((cb) => {
        cb();
      });
      expect(onResize).toHaveBeenCalledTimes(2);
      ctrl.dispose();
    } finally {
      (globalThis as unknown as { ResizeObserver: typeof prevRO }).ResizeObserver = prevRO;
      (globalThis as unknown as { document: typeof prevDoc }).document = prevDoc;
    }
  });

  it('lazily extracts row drawings per page via registerFollowScore + ensureRowDrawing', () => {
    const makePage = (label: string) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g class="wrap"><g data-row-ink="1"><text>${label}</text></g></g></svg>`;
    const pages = [makePage('page-0'), makePage('page-1')];
    const score: FollowScore = {
      rows: [
        { page: 0, moment: 0, end: 1, left: 0, right: 100, top: 0, bottom: 50 },
        { page: 1, moment: 1, end: 2, left: 0, right: 100, top: 0, bottom: 50 },
      ],
      measures: [],
      repeats: '',
      pages: [{ box: [0, 0, 100, 100] }, { box: [0, 0, 100, 100] }],
    };

    const prevParser = globalThis.DOMParser;
    const prevSerializer = globalThis.XMLSerializer;
    let parseCount = 0;

    class MockParser {
      parseFromString(src: string) {
        parseCount++;
        const label = /<text>([^<]+)<\/text>/.exec(src)?.[1] ?? '';
        const group = {
          xml: `<g data-row-ink="1"><text>${label}</text></g>`,
          parentElement: {
            cloneNode: () => {
              let childXml = '';
              return {
                append: (c: { xml: string }) => {
                  childXml += c.xml;
                },
                querySelector: () => null,
                get xml() {
                  return `<g class="wrap">${childXml}</g>`;
                },
              };
            },
          },
        };
        return {
          documentElement: {
            cloneNode: () => {
              let childXml = '';
              return {
                append: (c: { xml: string }) => {
                  childXml += c.xml;
                },
                get xml() {
                  return `<svg viewBox="0 0 100 100">${childXml}</svg>`;
                },
              };
            },
          },
          querySelectorAll: () => [group],
        };
      }
    }
    class MockSerializer {
      serializeToString(el: { xml?: string }) {
        return el.xml ?? '';
      }
    }

    (globalThis as unknown as { DOMParser: typeof MockParser }).DOMParser = MockParser;
    (globalThis as unknown as { XMLSerializer: typeof MockSerializer }).XMLSerializer =
      MockSerializer;

    try {
      registerFollowScore(pages, score);
      // Registration must be O(1): zero DOMParser calls and zero eager row extractions
      expect(parseCount).toBe(0);
      expect(rowDrawings.get(score.rows[0])).toBeUndefined();
      expect(rowDrawings.get(score.rows[1])).toBeUndefined();

      // Requesting row 0 parses page 0 only, leaving page 1 untouched
      const row0 = ensureRowDrawing(score.rows[0]);
      expect(row0).toContain('page-0');
      expect(parseCount).toBe(1);
      expect(rowDrawings.get(score.rows[1])).toBeUndefined();

      // Repeated lookup hits WeakMap cache with zero extra DOMParser calls
      expect(ensureRowDrawing(score.rows[0])).toBe(row0);
      expect(parseCount).toBe(1);

      // Requesting row 1 parses page 1 on demand
      const row1 = ensureRowDrawing(score.rows[1]);
      expect(row1).toContain('page-1');
      expect(parseCount).toBe(2);
    } finally {
      (globalThis as unknown as { DOMParser: typeof prevParser }).DOMParser = prevParser;
      (globalThis as unknown as { XMLSerializer: typeof prevSerializer }).XMLSerializer =
        prevSerializer;
    }
  });
});
