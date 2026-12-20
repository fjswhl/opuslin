import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { xmlMeasureOrder } from '@/engine/musicXmlRepeats';
import { repeatOrder } from '@/engine/repeats';

function bars(count: number) {
  return Array.from({ length: count }, (_, moment) => ({ moment }));
}

function parseParts(measuresXml: string[]): Element[][] {
  const doc = new DOMParser().parseFromString(
    `<score-partwise><part id="P1">${measuresXml.join('')}</part></score-partwise>`,
    'application/xml',
  );
  return [[...doc.querySelectorAll('part > measure')]];
}

describe('repeatOrder', () => {
  it('expands a simple binary repeat cleanly', () => {
    const order = repeatOrder(bars(4), '0:start:2;2:end:');
    expect(order.map((m) => m.moment)).toEqual([0, 1, 0, 1, 2, 3]);
  });

  it('expands 1st and 2nd volta endings accurately', () => {
    // Bars 0,1 common; bar 2 is 1st ending; bar 3 is 2nd ending; bar 4 coda
    const order = repeatOrder(bars(5), '0:start:2;2:ending:1;3:ending:2;4:ending:');
    expect(order.map((m) => m.moment)).toEqual([0, 1, 2, 0, 1, 3, 4]);
  });

  it('deduplicates repeated voice annotations on the same moment', () => {
    const order = repeatOrder(bars(4), '0:start:2;0:start:2;2:end:;2:end:');
    expect(order.map((m) => m.moment)).toEqual([0, 1, 0, 1, 2, 3]);
  });

  it('falls back safely on invalid counts, unclosed stacks, or exponential repeat bombs', () => {
    const input = bars(4);
    // Count > 64 rejected
    expect(repeatOrder(input, '0:start:999;2:end:')).toBe(input);
    // Count = 0 rejected
    expect(repeatOrder(input, '0:start:0;2:end:')).toBe(input);
    // Unclosed repeat falls back to written order
    expect(repeatOrder(input, '0:start:2')).toBe(input);
    // Nested exponential repeat bomb (64^3 > budget) with distinct moments hits budget guard safely
    const nestedInput = bars(8);
    const bomb = '0:start:64;1:start:64;2:start:64;4:end:;5:end:;6:end:';
    expect(repeatOrder(nestedInput, bomb)).toBe(nestedInput);
  });

  it('never throws or hangs on arbitrary fuzzed repeat strings', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 16 }),
        fc.array(
          fc.tuple(
            fc.integer({ min: -2, max: 20 }),
            fc.constantFrom('start', 'end', 'ending', 'bogus'),
            fc.constantFrom('', '1', '2', '1,2', '65', 'NaN'),
          ),
          { maxLength: 12 },
        ),
        (count, triples) => {
          const input = bars(count);
          const str = triples.map(([m, k, n]) => `${m}:${k}:${n}`).join(';');
          const out = repeatOrder(input, str);
          expect(out.length).toBeGreaterThanOrEqual(1);
          expect(out.every((m) => m.moment >= 0 && m.moment < count)).toBe(true);
        },
      ),
    );
  });
});

describe('xmlMeasureOrder', () => {
  it('unfolds implicit start repeat (backward repeat without opening forward repeat)', () => {
    const parts = parseParts([
      '<measure number="1"><note><pitch><step>C</step><octave>4</octave></pitch></note></measure>',
      '<measure number="2"><barline location="right"><repeat direction="backward"/></barline></measure>',
      '<measure number="3"></measure>',
    ]);
    expect(xmlMeasureOrder(parts)).toEqual([0, 1, 0, 1, 2]);
  });

  it('unfolds explicit forward/backward repeats with 1st and 2nd endings', () => {
    const parts = parseParts([
      '<measure number="1"><barline location="left"><repeat direction="forward"/></barline></measure>',
      '<measure number="2"><barline location="left"><ending number="1" type="start"/></barline><barline location="right"><repeat direction="backward"/><ending number="1" type="stop"/></barline></measure>',
      '<measure number="3"><barline location="left"><ending number="2" type="start"/></barline><barline location="right"><ending number="2" type="stop"/></barline></measure>',
      '<measure number="4"></measure>',
    ]);
    expect(xmlMeasureOrder(parts)).toEqual([0, 1, 0, 2, 3]);
  });

  it('follows D.C. al Fine back to the beginning and stops at Fine', () => {
    const parts = parseParts([
      '<measure number="1"><note><pitch><step>C</step><octave>4</octave></pitch></note></measure>',
      '<measure number="2"><direction><direction-type><words>Fine</words></direction-type></direction></measure>',
      '<measure number="3"><note><pitch><step>G</step><octave>4</octave></pitch></note></measure>',
      '<measure number="4"><direction><direction-type><words>D.C. al Fine</words></direction-type></direction></measure>',
    ]);
    expect(xmlMeasureOrder(parts)).toEqual([0, 1, 2, 3, 0, 1]);
  });

  it('follows D.S. al Fine from Segno to Fine', () => {
    const parts = parseParts([
      '<measure number="1"></measure>',
      '<measure number="2"><sound segno="S1"/></measure>',
      '<measure number="3"><sound fine="yes"/></measure>',
      '<measure number="4"><sound dalsegno="S1"/></measure>',
    ]);
    expect(xmlMeasureOrder(parts)).toEqual([0, 1, 2, 3, 1, 2]);
  });

  it('follows D.C. al Coda cleanly', () => {
    const parts = parseParts([
      '<measure number="1"></measure>',
      '<measure number="2"><sound tocoda="C1"/></measure>',
      '<measure number="3"><sound dacapo="yes"/></measure>',
      '<measure number="4"><sound coda="C1"/></measure>',
    ]);
    expect(xmlMeasureOrder(parts)).toEqual([0, 1, 2, 0, 1, 3]);
  });

  it('returns undefined when no repeats are present or part lengths disagree', () => {
    const plain = parseParts(['<measure number="1"/>', '<measure number="2"/>']);
    expect(xmlMeasureOrder(plain)).toBeUndefined();
    expect(xmlMeasureOrder([plain[0], plain[0].slice(0, 1)])).toBeUndefined();
  });
});
