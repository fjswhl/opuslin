import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { getRadix2FftPlan } from '@/engine/fft';
import {
  buildTranskunDspTables,
  computeTranskunMelChunk,
  type TranskunDspJson,
  type TranskunDspTables,
} from '@/engine/transcription/transkunDsp';
import transkunDspRaw from '@/engine/transcription/transkun_dsp.json';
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
        1, 2, // t=0
        3, 4, // t=1
        5, 6, // t=2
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

/** Unpacked single-channel-per-FFT reference implementation for verifying dual-real FFT packing. */
function referenceComputeTranskunMelChunk(
  slice44k: Float32Array,
  dsp: TranskunDspTables,
): Float32Array {
  const { hopSize, windowSize, nFrames, nMels, nChannels, wins, eps, logEps, negLogEpsInv } = dsp;
  const fftN = 4096;
  const fftHalf = fftN / 2 + 1;
  const plan = getRadix2FftPlan(fftN);
  const { bitRev } = plan;

  const lPad = windowSize >> 1;
  const paddedLen = (nFrames - 1) * hopSize + windowSize;
  const padded = new Float32Array(paddedLen);
  padded.set(slice44k, lPad);

  const totalElems = nFrames * windowSize;
  let sum = 0;
  let sumSq = 0;
  for (let f = 0; f < nFrames; f++) {
    const base = f * hopSize;
    for (let j = 0; j < windowSize; j++) {
      const v = padded[base + j];
      sum += v;
      sumSq += v * v;
    }
  }
  const mean = sum / totalElems;
  const variance = Math.max(0, (sumSq - sum * mean) / (totalElems - 1));
  const invStd = 1.0 / (Math.sqrt(variance) + 1e-8);

  const out = new Float32Array(nFrames * nMels * nChannels);
  const frameBuf = new Float32Array(windowSize);
  const re = new Float32Array(fftN);
  const im = new Float32Array(fftN);
  const power = new Float32Array(fftHalf);
  const invN = 1.0 / fftN;
  const { melStart, melLen, melOffset, melWeights } = dsp;

  for (let f = 0; f < nFrames; f++) {
    const base = f * hopSize;
    for (let j = 0; j < windowSize; j++) {
      frameBuf[j] = (padded[base + j] - mean) * invStd;
    }
    const frameOutBase = f * nMels * nChannels;
    for (let ch = 0; ch < nChannels; ch++) {
      const wBase = ch * windowSize;
      for (let i = 0; i < fftN; i++) {
        re[bitRev[i]] = frameBuf[i] * wins[wBase + i];
        im[i] = 0;
      }
      plan.transformBitReversed(re, im);
      for (let k = 0; k < fftHalf; k++) {
        power[k] = (re[k] * re[k] + im[k] * im[k]) * invN;
      }
      for (let m = 0; m < nMels; m++) {
        const s0 = melStart[m];
        const len = melLen[m];
        const wOff = melOffset[m];
        let acc = 0;
        for (let k = 0; k < len; k++) {
          acc += power[s0 + k] * melWeights[wOff + k];
        }
        out[frameOutBase + m * nChannels + ch] = (Math.log(acc + eps) - logEps) * negLogEpsInv;
      }
    }
  }

  return out;
}

function makeTestSignal(length: number, fs: number, seedInit = 0x12345678): Float32Array {
  const signal = new Float32Array(length);
  let seed = seedInit >>> 0;
  for (let i = 0; i < length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = (seed / 0xffffffff - 0.5) * 0.2;
    const nyquist = (i & 1 ? 1 : -1) * 0.05;
    signal[i] =
      0.03 +
      nyquist +
      0.5 * Math.sin((2 * Math.PI * 440 * i) / fs) +
      0.25 * Math.sin((2 * Math.PI * 1234.5 * i) / fs) +
      noise;
  }
  return signal;
}

function maxAbsDiff(a: Float32Array, b: Float32Array): number {
  expect(a.length).toBe(b.length);
  let maxErr = 0;
  for (let i = 0; i < a.length; i++) {
    const err = Math.abs(a[i] - b[i]);
    if (err > maxErr) maxErr = err;
  }
  return maxErr;
}

describe('transkunDsp', () => {
  const fullDsp = buildTranskunDspTables(transkunDspRaw as unknown as TranskunDspJson);

  it('produces exact [691 * 229 * 6] shape and matches unpacked reference within 1e-5', () => {
    const sliceLen = Math.ceil(fullDsp.segmentSizeInSecond * fullDsp.fs);
    const slice = makeTestSignal(sliceLen, fullDsp.fs);

    const actual = computeTranskunMelChunk(slice, fullDsp);
    const expected = referenceComputeTranskunMelChunk(slice, fullDsp);

    expect(actual.length).toBe(691 * 229 * 6);
    expect(maxAbsDiff(actual, expected)).toBeLessThan(1e-5);
  });

  it('handles odd nChannels and preserves exact DC (k=0) and Nyquist (k=2048) bins', () => {
    const shortFrames = 12;
    const sliceLen = (shortFrames - 1) * fullDsp.hopSize;
    const slice = makeTestSignal(sliceLen, fullDsp.fs, 0x9e3779b9);

    for (const oddChannels of [5, 1]) {
      const oddDsp: TranskunDspTables = {
        ...fullDsp,
        nFrames: shortFrames,
        nChannels: oddChannels,
        wins: fullDsp.wins.subarray(0, oddChannels * fullDsp.windowSize),
      };
      const actual = computeTranskunMelChunk(slice, oddDsp);
      const expected = referenceComputeTranskunMelChunk(slice, oddDsp);
      expect(actual.length).toBe(shortFrames * fullDsp.nMels * oddChannels);
      expect(maxAbsDiff(actual, expected)).toBeLessThan(1e-5);
    }

    // Explicitly probe DC (bin 0), interior (bin 17), and Nyquist (bin 2048) in paired FFT path
    const edgeBinsDsp: TranskunDspTables = {
      ...fullDsp,
      nFrames: shortFrames,
      nMels: 3,
      melStart: new Int32Array([0, 17, 2048]),
      melLen: new Int32Array([1, 1, 1]),
      melOffset: new Int32Array([0, 1, 2]),
      melWeights: new Float32Array([1, 1, 1]),
    };
    const edgeActual = computeTranskunMelChunk(slice, edgeBinsDsp);
    const edgeExpected = referenceComputeTranskunMelChunk(slice, edgeBinsDsp);
    expect(maxAbsDiff(edgeActual, edgeExpected)).toBeLessThan(1e-5);
  });

  it('handles silent (all-zero) input cleanly without NaN or Infinity', () => {
    const shortDsp: TranskunDspTables = { ...fullDsp, nFrames: 8 };
    const silent = new Float32Array((shortDsp.nFrames - 1) * shortDsp.hopSize);

    const actual = computeTranskunMelChunk(silent, shortDsp);
    expect(actual.length).toBe(shortDsp.nFrames * shortDsp.nMels * shortDsp.nChannels);
    for (let i = 0; i < actual.length; i++) {
      expect(Number.isFinite(actual[i])).toBe(true);
      expect(actual[i]).toBe(0);
    }
  });

  it('returns identical outputs and distinct buffers on repeated calls with reused scratch memory', () => {
    const shortDsp: TranskunDspTables = { ...fullDsp, nFrames: 16 };
    const fullSliceLen = (shortDsp.nFrames - 1) * shortDsp.hopSize;
    const signalA = makeTestSignal(fullSliceLen, shortDsp.fs, 0x11111111);
    const shorterSignal = makeTestSignal(fullSliceLen - 3000, shortDsp.fs, 0x22222222);

    const first = computeTranskunMelChunk(signalA, shortDsp);
    const shorterActual = computeTranskunMelChunk(shorterSignal, shortDsp);
    const shorterExpected = referenceComputeTranskunMelChunk(shorterSignal, shortDsp);
    const second = computeTranskunMelChunk(signalA, shortDsp);

    expect(first).not.toBe(second);
    expect(second).toEqual(first);
    expect(maxAbsDiff(shorterActual, shorterExpected)).toBeLessThan(1e-5);

    // Different paddedLen forces scratch reallocation, followed by returning to original paddedLen
    const altDsp: TranskunDspTables = { ...fullDsp, nFrames: 6 };
    const altSlice = makeTestSignal((altDsp.nFrames - 1) * altDsp.hopSize, altDsp.fs, 0x33333333);
    const altActual = computeTranskunMelChunk(altSlice, altDsp);
    const altExpected = referenceComputeTranskunMelChunk(altSlice, altDsp);
    expect(maxAbsDiff(altActual, altExpected)).toBeLessThan(1e-5);

    const third = computeTranskunMelChunk(signalA, shortDsp);
    expect(third).toEqual(first);
  });
});
