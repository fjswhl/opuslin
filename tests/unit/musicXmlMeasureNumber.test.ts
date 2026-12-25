import { describe, expect, it } from 'vitest';
import { resolveSourceMeasureNumber } from '@/engine/musicXmlSheet';

describe('resolveSourceMeasureNumber', () => {
  it('preserves pickup bar 0 when the opening measure is implicit', () => {
    const measures = [
      { measureNumber: 0, isImplicit: true, index: 0 },
      { measureNumber: 1, isImplicit: false, index: 1 },
      { measureNumber: 2, isImplicit: false, index: 2 },
    ];
    expect(
      measures.map((m) => resolveSourceMeasureNumber(m.measureNumber, m.isImplicit, m.index)),
    ).toEqual([0, 1, 2]);
  });

  it('falls back to 1-based physical index for non-pickup or mid-score missing numbers', () => {
    expect(resolveSourceMeasureNumber(0, false, 0)).toBe(1);
    expect(resolveSourceMeasureNumber(0, true, 4)).toBe(5);
    expect(resolveSourceMeasureNumber(-1, false, 2)).toBe(3);
    expect(resolveSourceMeasureNumber(Number.NaN, false, 1)).toBe(2);
    expect(resolveSourceMeasureNumber(7, true, 6)).toBe(7);
  });
});
