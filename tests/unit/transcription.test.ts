import * as fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { buildMT3Vocab, FRAME_RATE, OpenNoteTracker } from '@/engine/transcription/mt3';
import {
  createCollector,
  type CollectorNoteEvent,
} from '@/engine/transcription/transcribe.worker';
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

describe('transcribe.worker createCollector chunk batching', () => {
  it('buffers multi-note token sequences and posts one notes IPC message per flush with identical event order and finishedNotes', () => {
    const vocab = buildMT3Vocab();
    const tok = (type: string, value: number) => vocab.tokenIndex.get(`${type}:${value}`)!;

    const posted: Array<{ type: 'notes'; jobId: number; events: CollectorNoteEvent[] }> = [];
    const postSpy = vi.fn((msg: { type: 'notes'; jobId: number; events: CollectorNoteEvent[] }) => {
      posted.push(msg);
    });

    const tracker = new OpenNoteTracker(vocab, FRAME_RATE, 0);
    const collector = createCollector(42, postSpy);

    // Chunk 0 (0..5s): two piano notes (60 ends at 1.0s, 64 stays open across boundary) + one drum hit
    const chunk0Tokens = [
      vocab.tieId,
      tok('shift', 0),
      tok('program', 0),
      tok('velocity', 1),
      tok('pitch', 60),
      tok('shift', 50),
      tok('pitch', 64),
      tok('drum', 36),
      tok('shift', 100),
      tok('velocity', 0),
      tok('pitch', 60),
    ];

    collector.emitActions(tracker.feedBoundary({ seekTime: 0, nextSeekTime: 5 }));
    for (const tokenId of chunk0Tokens) {
      collector.emitActions(tracker.feedToken(tokenId));
    }

    // No IPC messages should be posted during per-token emitActions
    expect(postSpy).not.toHaveBeenCalled();

    // Flush chunk 0 -> single IPC message with all events in exact order
    collector.flush();
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(posted[0]).toEqual({
      type: 'notes',
      jobId: 42,
      events: [
        { type: 'start', pitch: 60, start: 0, index: 0, instrument: 'acoustic_piano' },
        { type: 'start', pitch: 64, start: 0.5, index: 1, instrument: 'acoustic_piano' },
        { type: 'start', pitch: 36, start: 0.5, index: 2, instrument: 'drums' },
        { type: 'end', end: 0.51, index: 2 },
        { type: 'end', end: 1, index: 0 },
      ],
    });

    // Flushing again with no buffered events must not post an empty message
    collector.flush();
    expect(postSpy).toHaveBeenCalledTimes(1);

    // Chunk 1 (5..10s, silent chunk): closes previously open pitch 64 at boundary 5.0s
    collector.emitActions(tracker.feedBoundary({ seekTime: 5, nextSeekTime: 10 }));
    collector.emitActions(tracker.feedToken(vocab.tieId));
    expect(postSpy).toHaveBeenCalledTimes(1);

    collector.flush();
    expect(postSpy).toHaveBeenCalledTimes(2);
    expect(posted[1]).toEqual({
      type: 'notes',
      jobId: 42,
      events: [{ type: 'end', end: 5, index: 1 }],
    });

    // Chunk 2 (10..15s): opens pitch 67 and leaves it open until finish()
    collector.emitActions(tracker.feedBoundary({ seekTime: 10, nextSeekTime: null }));
    for (const tokenId of [vocab.tieId, tok('shift', 20), tok('program', 40), tok('velocity', 1), tok('pitch', 67)]) {
      collector.emitActions(tracker.feedToken(tokenId));
    }
    expect(postSpy).toHaveBeenCalledTimes(2);

    collector.flush();
    expect(postSpy).toHaveBeenCalledTimes(3);
    expect(posted[2]).toEqual({
      type: 'notes',
      jobId: 42,
      events: [{ type: 'start', pitch: 67, start: 10.2, index: 3, instrument: 'violin' }],
    });

    // Final finish() closes pitch 67 in one final flush
    collector.emitActions(tracker.finish());
    expect(postSpy).toHaveBeenCalledTimes(3);
    collector.flush();
    expect(postSpy).toHaveBeenCalledTimes(4);
    expect(posted[3].type).toBe('notes');
    expect(posted[3].jobId).toBe(42);
    expect(posted[3].events).toHaveLength(1);
    expect(posted[3].events[0]).toMatchObject({ type: 'end', index: 3 });

    // finishedNotes preserves exact order and timing for MIDI generation
    expect(collector.finishedNotes).toEqual([
      { instrument: 'drums', pitch: 36, start: 0.5, end: 0.51 },
      { instrument: 'acoustic_piano', pitch: 60, start: 0, end: 1 },
      { instrument: 'acoustic_piano', pitch: 64, start: 0.5, end: 5 },
      {
        instrument: 'violin',
        pitch: 67,
        start: 10.2,
        end: (posted[3].events[0] as { type: 'end'; end: number }).end,
      },
    ]);
  });

  it('reduces 2,000-note multi-chunk IPC messages from O(N) to O(chunks) and drawPreview iterations by >90%', () => {
    const vocab = buildMT3Vocab();
    const tok = (type: string, value: number) => vocab.tokenIndex.get(`${type}:${value}`)!;

    const numChunks = 40;
    const notesPerChunk = 50;
    const chunkTokens: number[][] = [];
    for (let c = 0; c < numChunks; c++) {
      const toks = [vocab.tieId, tok('program', 0)];
      for (let n = 0; n < notesPerChunk; n++) {
        const startShift = n * 9;
        const endShift = startShift + 5;
        const pitch = 48 + (n % 36);
        toks.push(tok('shift', startShift), tok('velocity', 1), tok('pitch', pitch));
        toks.push(tok('shift', endShift), tok('velocity', 0), tok('pitch', pitch));
      }
      chunkTokens.push(toks);
    }

    // Baseline (before): per-token IPC post + synchronous drawPreview scan per message
    const baselineTracker = new OpenNoteTracker(vocab, FRAME_RATE, 0);
    let baselineIpc = 0;
    let baselineNotes = 0;
    let baselineIterations = 0;
    const emitBaseline = (actions: ReturnType<OpenNoteTracker['feedToken']>) => {
      let emitted = 0;
      let starts = 0;
      for (const a of actions) {
        if (a.kind === 'start') {
          emitted++;
          starts++;
        } else if (a.kind === 'end') {
          emitted++;
        } else if (a.kind === 'drum') {
          emitted += 2;
          starts++;
        }
      }
      if (emitted > 0) {
        baselineIpc++;
        baselineNotes += starts;
        baselineIterations += baselineNotes;
      }
    };
    for (let c = 0; c < numChunks; c++) {
      emitBaseline(
        baselineTracker.feedBoundary({
          seekTime: c * 5,
          nextSeekTime: c + 1 < numChunks ? (c + 1) * 5 : null,
        }),
      );
      for (const t of chunkTokens[c]) emitBaseline(baselineTracker.feedToken(t));
    }
    emitBaseline(baselineTracker.finish());

    // After: per-chunk collector flush + 1 rAF-coalesced drawPreview per chunk
    const batchedTracker = new OpenNoteTracker(vocab, FRAME_RATE, 0);
    let batchedIpc = 0;
    let batchedNotes = 0;
    let batchedIterations = 0;
    const collector = createCollector(99, (msg) => {
      batchedIpc++;
      for (const ev of msg.events) {
        if (ev.type === 'start') batchedNotes++;
      }
      batchedIterations += batchedNotes;
    });

    for (let c = 0; c < numChunks; c++) {
      collector.emitActions(
        batchedTracker.feedBoundary({
          seekTime: c * 5,
          nextSeekTime: c + 1 < numChunks ? (c + 1) * 5 : null,
        }),
      );
      for (const t of chunkTokens[c]) collector.emitActions(batchedTracker.feedToken(t));
      collector.flush();
    }
    collector.emitActions(batchedTracker.finish());
    collector.flush();

    expect(baselineNotes).toBe(2000);
    expect(batchedNotes).toBe(2000);
    expect(collector.finishedNotes).toHaveLength(2000);

    // IPC drops from 4,000 (2 per note) to 40 (1 per chunk)
    expect(baselineIpc).toBe(4000);
    expect(batchedIpc).toBe(numChunks);

    // drawPreview note-loop iterations drop from 4,002,000 to 41,000 (98.98% reduction)
    const reductionRatio = 1 - batchedIterations / baselineIterations;
    expect(baselineIterations).toBe(4002000);
    expect(batchedIterations).toBe(41000);
    expect(reductionRatio).toBeGreaterThan(0.9);
  });
});
