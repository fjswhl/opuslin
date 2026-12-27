import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  buildAttributeInputs,
  continuousBernoulliOffset,
  decodeChunkEvents,
  resolveOverlappingEvents,
  TranskunEventMerger,
  viterbiBackwardSlice,
  type TranskunRawEvent,
} from '@/engine/transcription/transkunViterbi';

describe('transkunViterbi', () => {
  describe('viterbiBackwardSlice', () => {
    it('decodes optimal non-overlapping interval path and respects forcedStartPos', () => {
      // 1 symbol, T = 6 frames
      const T = 6;
      const scores = new Float32Array(T * T).fill(-1);
      // Put a strong note interval [1, 3] (score 5.0) and [3, 5] (score 4.0)
      scores[3 * T + 1] = 5.0;
      scores[5 * T + 3] = 4.0;
      // Put a weaker competing span [1, 5] (score 6.0 < 5 + 4)
      scores[5 * T + 1] = 6.0;

      const fromStart = viterbiBackwardSlice(scores, 1, T, [0]);
      expect(fromStart[0]).toEqual([
        [1, 3],
        [3, 5],
      ]);

      // Forced start at frame 3 skips [1, 3] and decodes only [3, 5]
      const fromMid = viterbiBackwardSlice(scores, 1, T, [3]);
      expect(fromMid[0]).toEqual([[3, 5]]);
    });

    it('emits zero-length diagonal intervals when diagonal scores are positive', () => {
      const T = 4;
      const scores = new Float32Array(T * T).fill(-2);
      scores[2 * T + 2] = 1.5;
      scores[3 * T + 3] = 0.8;

      const paths = viterbiBackwardSlice(scores, 1, T, [0]);
      expect(paths[0]).toEqual([
        [2, 2],
        [3, 3],
      ]);
    });
  });

  describe('continuousBernoulliOffset', () => {
    it('is smooth around 0 (Taylor regime), odd-symmetric, monotonic, and clamped to [-0.5, 0.5]', () => {
      expect(continuousBernoulliOffset(0)).toBeCloseTo(0, 6);
      expect(continuousBernoulliOffset(1e-5)).toBeGreaterThan(0);
      expect(continuousBernoulliOffset(-1e-5)).toBeLessThan(0);
      expect(continuousBernoulliOffset(100)).toBe(0.5);
      expect(continuousBernoulliOffset(-100)).toBe(-0.5);

      fc.assert(
        fc.property(
          fc.double({ min: -50, max: 50, noNaN: true }),
          fc.double({ min: -50, max: 50, noNaN: true }),
          (a, b) => {
            const oa = continuousBernoulliOffset(a);
            const ob = continuousBernoulliOffset(b);
            expect(oa).toBeGreaterThanOrEqual(-0.5);
            expect(oa).toBeLessThanOrEqual(0.5);
            // Odd symmetry: f(-x) = -f(x)
            expect(continuousBernoulliOffset(-a)).toBeCloseTo(-oa, 6);
            // Non-decreasing monotonicity
            if (a <= b) expect(oa).toBeLessThanOrEqual(ob + 1e-12);
          },
        ),
      );
    });
  });

  describe('buildAttributeInputs & decodeChunkEvents', () => {
    it('packs [ctx_a, ctx_b, ctx_a * ctx_b] features accurately for decoded intervals', () => {
      // 1 symbol, T = 3, D = 2
      const ctx = new Float32Array([
        1,
        2, // t=0
        3,
        4, // t=1
        5,
        6, // t=2
      ]);
      const { attrInput, count } = buildAttributeInputs(ctx, 3, 2, [[[0, 2]]]);
      expect(count).toBe(1);
      expect([...attrInput]).toEqual([1, 2, 5, 6, 5, 12]);
    });

    it('extracts argmax velocities, refined onset/offset timestamps, and tracks lastP', () => {
      const paths: Array<Array<[number, number]>> = [[[1, 4]], []];
      const velLogits = new Float32Array(128).fill(-10);
      velLogits[92] = 3.5; // argmax velocity = 92
      const refinedOf = new Float32Array([0, 0, 1, 1]); // zero offset, onset+offset present

      const { events, lastP } = decodeChunkEvents(paths, [60, 62], velLogits, refinedOf, 0.02, 10);
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        pitch: 60,
        velocity: 92,
        hasOnset: true,
        hasOffset: true,
      });
      expect(events[0].start).toBeCloseTo(0.02, 5);
      expect(events[0].end).toBeCloseTo(0.08, 5);
      expect(lastP).toEqual([4, 0]);
    });
  });

  describe('TranskunEventMerger & resolveOverlappingEvents', () => {
    it('stitches a sustained note that spans across overlapping chunk boundaries', () => {
      const merger = new TranskunEventMerger();
      // Chunk 1 [0..8s]: C4 starts at 6.0s and runs to chunk boundary (hasOffset = false)
      const c1 = merger.addChunk(
        [{ start: 6.0, end: 8.0, pitch: 60, velocity: 84, hasOnset: true, hasOffset: false }],
        0,
      );
      expect(c1).toHaveLength(1);

      // Chunk 2 [4..12s]: continuation without onset extends the same note to 9.5s
      const c2 = merger.addChunk(
        [{ start: 2.5, end: 5.5, pitch: 60, velocity: 84, hasOnset: false, hasOffset: true }],
        4,
      );
      expect(c2).toHaveLength(0);

      const finalEvents = merger.finalize();
      expect(finalEvents).toHaveLength(1);
      expect(finalEvents[0].start).toBeCloseTo(6.0, 5);
      expect(finalEvents[0].end).toBeCloseTo(9.5, 5);
    });

    it('guarantees zero same-pitch overlaps and strictly positive durations for arbitrary inputs', () => {
      const eventArb: fc.Arbitrary<TranskunRawEvent> = fc
        .record({
          start: fc.double({ min: 0, max: 30, noNaN: true }),
          dur: fc.double({ min: 0.01, max: 5, noNaN: true }),
          pitch: fc.integer({ min: 58, max: 64 }),
          velocity: fc.integer({ min: 1, max: 127 }),
        })
        .map(({ start, dur, pitch, velocity }) => ({
          start,
          end: start + dur,
          pitch,
          velocity,
          hasOnset: true,
          hasOffset: true,
        }));

      fc.assert(
        fc.property(fc.array(eventArb, { maxLength: 30 }), (raw) => {
          const resolved = resolveOverlappingEvents(raw);
          const lastEndByPitch = new Map<number, number>();
          for (const ev of resolved) {
            expect(ev.start).toBeLessThan(ev.end);
            const prevEnd = lastEndByPitch.get(ev.pitch);
            if (prevEnd !== undefined) {
              expect(prevEnd).toBeLessThanOrEqual(ev.start + 1e-12);
            }
            lastEndByPitch.set(ev.pitch, ev.end);
          }
        }),
      );
    });
  });
});
