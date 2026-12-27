import { Midi } from '@tonejs/midi';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Performance, RenderRequest } from '@/engine/performance/types';

const renderLocalMock = vi.fn();

vi.mock('@/engine/performance/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/engine/performance/client')>();
  return {
    ...actual,
    renderLocal: (...args: unknown[]) => renderLocalMock(...args),
  };
});

import { catalogListening } from '@/engine/catalogListening';
import { listeningEdition } from '@/engine/listeningEdition';
import {
  isKeyboardScore,
  performForListening,
  randomListeningSeed,
} from '@/engine/performance/listening';
import { DEFAULT_TIMBRE_ID } from '@/engine/pianoAudio';

function makeSimplePianoMidi(): Midi {
  const midi = new Midi();
  midi.header.setTempo(120);
  const track = midi.addTrack();
  track.instrument.number = 0;
  track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 64, time: 0.5, duration: 0.5, velocity: 0.72 });
  track.addNote({ midi: 67, time: 1.0, duration: 0.5, velocity: 0.75 });
  return midi;
}

describe('listening defaults, no-cache AI generation, and random seeds', () => {
  beforeEach(() => {
    renderLocalMock.mockReset();
  });

  it('defaults piano timbre to Abbey Road Steinway D', () => {
    expect(DEFAULT_TIMBRE_ID).toBe('abbey_steinway_d');
  });

  it('generates positive 31-bit random listening seeds', () => {
    const seeds = new Set<number>();
    for (let i = 0; i < 16; i++) {
      const seed = randomListeningSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThan(0);
      expect(seed).toBeLessThanOrEqual(0x7fffffff);
      seeds.add(seed);
    }
    expect(seeds.size).toBeGreaterThan(1);
  });

  it('regenerates AI performance on every call without caching and propagates each random seed', async () => {
    const midi = makeSimplePianoMidi();
    expect(isKeyboardScore(midi)).toBe(true);

    const seenSeeds: number[] = [];
    renderLocalMock.mockImplementation(
      async (
        request: RenderRequest,
        _progress: unknown,
        _signal: AbortSignal,
        _preferGpu: boolean,
        onPartial?: (
          perf: Performance & { backend: 'WebGPU' | 'WASM' },
          done: number,
          total: number,
          ready: number,
        ) => void,
      ) => {
        seenSeeds.push(request.seed);
        const notes = request.score.notes.map((n) => ({
          p: n.p,
          s: n.s + (request.seed % 7) * 0.001,
          d: n.d,
          v: n.v,
          scoreTime: n.s,
        }));
        const out = {
          notes,
          pedals: [],
          tempo: [[0, 0, 0] as [number, number, number]],
          backend: 'WASM' as const,
        };
        onPartial?.(out, 1, 2, notes.length);
        return out;
      },
    );

    const source = '\\score { { c4 e4 g4 } }';
    const partialSeeds: Array<number | undefined> = [];
    const controller = new AbortController();

    const first = await performForListening(
      midi,
      source,
      null,
      () => {},
      controller.signal,
      undefined,
      undefined,
      {
        onPartial: (partial) => partialSeeds.push(partial.seed),
      },
    );
    const second = await performForListening(
      midi,
      source,
      null,
      () => {},
      controller.signal,
      undefined,
      undefined,
      {
        onPartial: (partial) => partialSeeds.push(partial.seed),
      },
    );

    expect(renderLocalMock).toHaveBeenCalledTimes(2);
    expect(seenSeeds).toHaveLength(2);
    expect(first.seed).toBe(seenSeeds[0]);
    expect(second.seed).toBe(seenSeeds[1]);
    expect(partialSeeds).toEqual(seenSeeds);
    expect(first.seed).not.toBe(second.seed);
  });

  it('does not expose AI take caching helpers on listeningEdition or catalogListening', () => {
    const bundled = listeningEdition('short_etude', 'deadbeef', async () => []);
    expect('loadTake' in bundled).toBe(false);
    expect('saveTake' in bundled).toBe(false);
    expect(typeof bundled.loadPages).toBe('function');

    vi.stubGlobal('caches', { open: vi.fn().mockResolvedValue(undefined) });
    const catalog = catalogListening('/prefix/', async () => [], false);
    expect('loadTake' in catalog).toBe(false);
    expect('saveTake' in catalog).toBe(false);
    expect(typeof catalog.loadPages).toBe('function');
    expect(typeof catalog.hasCachedPages).toBe('function');
    vi.unstubAllGlobals();
  });
});
