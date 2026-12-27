import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerNeuralOrnamentRealizer, type ScoreOrnament } from '@/engine/ornaments';
import type { ModelScore, Performance, RenderRequest } from '@/engine/performance/types';

const ensureOrnamentNetV6Mock = vi.fn();

vi.mock('@/engine/performance/ornamentNetV6', () => ({
  ensureOrnamentNetV6: (...args: unknown[]) => ensureOrnamentNetV6Mock(...args),
}));

const renderLocalStoreMock = vi.fn();
const rememberGenerationMock = vi.fn().mockResolvedValue(undefined);

vi.mock('@/store/generationHistory', () => ({
  rememberGeneration: (...args: unknown[]) => rememberGenerationMock(...args),
}));

function makePianoMidi(): Midi {
  const midi = new Midi();
  midi.header.setTempo(120);
  const track = midi.addTrack();
  track.instrument.number = 0;
  track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 64, time: 0.5, duration: 0.5, velocity: 0.72 });
  track.addNote({ midi: 67, time: 1.0, duration: 0.5, velocity: 0.75 });
  return midi;
}

function makePerformance(midi: Midi, seed = 42): Performance {
  const notes = midi.tracks[0].notes.map((n) => ({
    p: n.midi,
    s: n.time,
    d: n.duration,
    v: Math.round(n.velocity * 127),
    scoreTime: n.time,
  }));
  return {
    notes,
    pedals: [],
    tempo: [[0, 0, 0]],
    seed,
  };
}

function makeTrillOrnament(): ScoreOrnament {
  return {
    index: 0,
    pitch: 60,
    kind: 'trill',
    upper: 62,
    lower: 59,
    writtenGap: 0.5,
    quarterSeconds: 0.5,
    writtenDuration: 0.5,
    period: 'classical',
  };
}

function makeRenderRequest(): RenderRequest {
  return {
    model: 'rubato',
    seed: 42,
    score: {
      composer: 'Mozart',
      hasMetronome: false,
      pedals: [],
      notes: [
        {
          p: 60,
          s: 0,
          d: 0.5,
          v: 80,
          quarter: 0,
          length: 1,
          voice: 1,
          divisions: 480,
          bar: 0,
          barStart: 0,
          numerator: 4,
          denominator: 4,
          estimatedTempo: false,
          bpm: 120,
          tempoStart: 0,
          dynamic: 0.5,
          dynamicStart: 0,
          slurBeam: [],
          notation: [],
        },
      ],
    },
  };
}

class ImmediateWorker {
  private listeners = new Map<string, Set<(e: { data: unknown }) => void>>();
  addEventListener(type: string, fn: (e: { data: unknown }) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: (e: { data: unknown }) => void) {
    this.listeners.get(type)?.delete(fn);
  }
  postMessage(msg: { id: number; score: ModelScore }) {
    const out: Performance = {
      notes: msg.score.notes.map((n) => ({ p: n.p, s: n.s, d: n.d, v: n.v, scoreTime: n.s })),
      pedals: [],
      tempo: [[0, 0, 0]],
    };
    queueMicrotask(() => {
      for (const fn of this.listeners.get('message') ?? []) {
        fn({
          data: {
            id: msg.id,
            status: 'partial',
            output: out,
            doneWindows: 1,
            totalWindows: 2,
            readyNotes: out.notes.length,
          },
        });
      }
      queueMicrotask(() => {
        for (const fn of this.listeners.get('message') ?? []) {
          fn({ data: { id: msg.id, status: 'result', output: out } });
        }
      });
    });
  }
  terminate() {}
}

describe('renderLocal non-blocking startup', () => {
  beforeEach(() => {
    ensureOrnamentNetV6Mock.mockReset();
    registerNeuralOrnamentRealizer(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    registerNeuralOrnamentRealizer(null);
  });

  it('emits Window 0 onPartial and resolves without calling or waiting on ensureOrnamentNetV6', async () => {
    vi.stubGlobal('Worker', ImmediateWorker);
    vi.stubGlobal('window', globalThis);
    // Regression guard: if renderLocal ever awaits ensureOrnamentNetV6 again, this test will time out / fail.
    ensureOrnamentNetV6Mock.mockReturnValue(new Promise(() => {}));

    const { renderLocal } = await import('@/engine/performance/client');
    const partials: Array<{ doneW: number; totalW: number; readyNotes: number; backend: string }> =
      [];

    const result = await renderLocal(
      makeRenderRequest(),
      () => {},
      new AbortController().signal,
      false,
      (out, doneW, totalW, readyNotes) => {
        partials.push({ doneW, totalW, readyNotes, backend: out.backend });
      },
    );

    expect(partials).toEqual([{ doneW: 1, totalW: 2, readyNotes: 1, backend: 'WASM' }]);
    expect(result.backend).toBe('WASM');
    expect(result.notes).toHaveLength(1);
    expect(ensureOrnamentNetV6Mock).not.toHaveBeenCalled();
  });

  it('regression guard: client.ts does not gate renderLocal on ensureOrnamentNetV6', () => {
    const clientSource = readFileSync(
      resolve(process.cwd(), 'src/engine/performance/client.ts'),
      'utf8',
    );
    expect(clientSource).not.toContain('ensureOrnamentNetV6');
    expect(clientSource).not.toContain('ornReady');
  });
});

describe('useStudioStore lazy ornament loading and hot-replacement', () => {
  let useStudioStore: typeof import('@/store/useStudioStore').useStudioStore;
  let useScoreStore: typeof import('@/store/useScoreStore').useScoreStore;
  let pianoPlayer: typeof import('@/engine/instances').pianoPlayer;
  let ornamentsMod: typeof import('@/engine/ornaments');

  const flushAsync = async () => {
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => setTimeout(r, 0));
    }
  };

  beforeEach(async () => {
    vi.resetModules();
    ensureOrnamentNetV6Mock.mockReset();
    renderLocalStoreMock.mockReset();
    rememberGenerationMock.mockClear();

    vi.stubGlobal('window', {
      dispatchEvent: vi.fn(),
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    });

    vi.doMock('@/engine/performance/client', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/engine/performance/client')>();
      return {
        ...actual,
        renderLocal: (...args: unknown[]) => renderLocalStoreMock(...args),
      };
    });

    ornamentsMod = await import('@/engine/ornaments');
    ornamentsMod.registerNeuralOrnamentRealizer(null);
    ({ useStudioStore } = await import('@/store/useStudioStore'));
    ({ useScoreStore } = await import('@/store/useScoreStore'));
    ({ pianoPlayer } = await import('@/engine/instances'));

    vi.spyOn(pianoPlayer, 'stop').mockImplementation(() => {});
    vi.spyOn(pianoPlayer, 'setTrack').mockImplementation(() => {});
    vi.spyOn(pianoPlayer, 'seek').mockImplementation(() => {});
    vi.spyOn(pianoPlayer, 'getCurrentTime').mockReturnValue(0);
    vi.spyOn(pianoPlayer, 'hotReplaceNotes').mockImplementation(() => {});

    useStudioStore.setState({
      busy: false,
      streamingReady: false,
      isPlaying: false,
      pianoReady: true,
      pianoLoading: false,
      takes: [],
      activeTakeId: '',
      activeTrack: 'final_restored',
      ornaments: [],
      batchCount: 1,
      seed: 42,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    ornamentsMod?.registerNeuralOrnamentRealizer(null);
  });

  it('openPerformanceMidi skips ensureOrnamentNetV6 when ornaments.length === 0', async () => {
    const midi = makePianoMidi();
    const perf = makePerformance(midi);

    useStudioStore.getState().openPerformanceMidi(midi, 'Prelude', null, undefined, {
      piece: {
        source: new File([''], 'prelude.mid'),
        ornaments: [],
        loadPages: async () => [],
        writtenChords: [],
        midiNotation: false,
        rawAnnotations: [],
        performance: perf,
      },
    });

    await flushAsync();
    expect(ensureOrnamentNetV6Mock).not.toHaveBeenCalled();
    expect(pianoPlayer.hotReplaceNotes).not.toHaveBeenCalled();
  });

  it('openPerformanceMidi lazily loads ensureOrnamentNetV6 and hot-replaces when ornaments.length > 0', async () => {
    const midi = makePianoMidi();
    const perf = makePerformance(midi);
    const ornament = makeTrillOrnament();

    let resolveOrn!: (v: unknown) => void;
    ensureOrnamentNetV6Mock.mockReturnValue(
      new Promise((resolve) => {
        resolveOrn = resolve;
      }),
    );

    useStudioStore.getState().openPerformanceMidi(midi, 'Sonata', null, undefined, {
      piece: {
        source: new File([''], 'sonata.mid'),
        ornaments: [ornament],
        loadPages: async () => [],
        writtenChords: [],
        midiNotation: false,
        rawAnnotations: [],
        performance: perf,
      },
    });

    // Starts immediately without waiting for ensureOrnamentNetV6
    expect(pianoPlayer.setTrack).toHaveBeenCalledTimes(1);
    expect(pianoPlayer.hotReplaceNotes).not.toHaveBeenCalled();
    await flushAsync();
    expect(ensureOrnamentNetV6Mock).toHaveBeenCalledTimes(1);

    // Resolve ornament model with a distinct neural realizer (velocity 111 marker)
    ornamentsMod.registerNeuralOrnamentRealizer((host) => [{ ...host, v: 111 }]);
    resolveOrn({ loaded: true });
    await flushAsync();

    expect(pianoPlayer.hotReplaceNotes).toHaveBeenCalledTimes(1);
    const updatedTake = useStudioStore.getState().takes[0];
    expect(updatedTake.restoredNotes.some((n) => n.v === 111)).toBe(true);
  });

  it('runFullPipeline skips ensureOrnamentNetV6 when compiled.ornaments.length === 0', async () => {
    const midi = makePianoMidi();
    const perf = makePerformance(midi);

    useScoreStore.setState({
      importedScore: {
        kind: 'musicxml',
        title: 'Etude',
        composer: 'Chopin',
        midi,
        noteCount: 3,
        rawAnnotations: [],
        ornaments: [],
        writtenChords: [],
      } as never,
      lyCode: '',
      loading: false,
      error: '',
      transposition: undefined,
    });

    renderLocalStoreMock.mockImplementation(
      async (
        _req: RenderRequest,
        _progress: unknown,
        _signal: AbortSignal,
        _preferGpu: boolean,
        onPartial?: (
          out: Performance & { backend: 'WASM' },
          d: number,
          t: number,
          r: number,
        ) => void,
      ) => {
        onPartial?.({ ...perf, backend: 'WASM' }, 1, 2, perf.notes.length);
        return { ...perf, backend: 'WASM' };
      },
    );

    await useStudioStore.getState().runFullPipeline();
    await flushAsync();

    expect(ensureOrnamentNetV6Mock).not.toHaveBeenCalled();
    expect(pianoPlayer.hotReplaceNotes).not.toHaveBeenCalled();
  });

  it('runFullPipeline triggers lazy ornament upgrade during Window 0 streaming and upgrades without duplicates', async () => {
    const midi = makePianoMidi();
    const perf = makePerformance(midi);
    const ornament = makeTrillOrnament();

    let resolveOrn!: (v: unknown) => void;
    const ornPromise = new Promise((resolve) => {
      resolveOrn = resolve;
    });
    ensureOrnamentNetV6Mock.mockReturnValue(ornPromise);

    useScoreStore.setState({
      importedScore: {
        kind: 'musicxml',
        title: 'Streaming Ornamented Sonata',
        composer: 'Mozart',
        midi,
        noteCount: 3,
        rawAnnotations: [],
        ornaments: [ornament],
        writtenChords: [],
      } as never,
      lyCode: '',
      loading: false,
      error: '',
      transposition: undefined,
    });

    renderLocalStoreMock.mockImplementation(
      async (
        _req: RenderRequest,
        _progress: unknown,
        _signal: AbortSignal,
        _preferGpu: boolean,
        onPartial?: (
          out: Performance & { backend: 'WASM' },
          d: number,
          t: number,
          r: number,
        ) => void,
      ) => {
        onPartial?.({ ...perf, backend: 'WASM' }, 1, 2, perf.notes.length);
        return { ...perf, backend: 'WASM' };
      },
    );

    await useStudioStore.getState().runFullPipeline();
    await flushAsync();

    expect(ensureOrnamentNetV6Mock).toHaveBeenCalled();
    expect(pianoPlayer.hotReplaceNotes).not.toHaveBeenCalled();

    ornamentsMod.registerNeuralOrnamentRealizer((host) => [{ ...host, v: 112 }]);
    resolveOrn({ loaded: true });
    await flushAsync();

    expect(useStudioStore.getState().takes[0].restoredNotes.some((n) => n.v === 112)).toBe(true);
    expect(pianoPlayer.hotReplaceNotes).toHaveBeenCalledTimes(1);
  });

  it('runFullPipeline triggers lazy ornament upgrade for multi-take batch runs', async () => {
    const midi = makePianoMidi();
    const ornament = makeTrillOrnament();

    let resolveOrn!: (v: unknown) => void;
    ensureOrnamentNetV6Mock.mockReturnValue(
      new Promise((resolve) => {
        resolveOrn = resolve;
      }),
    );

    useScoreStore.setState({
      importedScore: {
        kind: 'musicxml',
        title: 'Ornamented Sonata',
        composer: 'Mozart',
        midi,
        noteCount: 3,
        rawAnnotations: [],
        ornaments: [ornament],
        writtenChords: [],
      } as never,
      lyCode: '',
      loading: false,
      error: '',
      transposition: undefined,
    });

    useStudioStore.setState({ batchCount: 2 });
    renderLocalStoreMock.mockImplementation(async (req: RenderRequest) => ({
      ...makePerformance(midi, req.seed),
      backend: 'WASM',
    }));

    await useStudioStore.getState().runFullPipeline();
    await flushAsync();

    expect(useStudioStore.getState().takes).toHaveLength(2);
    expect(ensureOrnamentNetV6Mock).toHaveBeenCalledTimes(1);
    expect(pianoPlayer.hotReplaceNotes).not.toHaveBeenCalled();

    // Resolve neural realizer and verify BOTH takes are upgraded and active take hot-replaces once
    ornamentsMod.registerNeuralOrnamentRealizer((host) => [{ ...host, v: 113 }]);
    resolveOrn({ loaded: true });
    await flushAsync();

    const takes = useStudioStore.getState().takes;
    expect(takes[0].restoredNotes.some((n) => n.v === 113)).toBe(true);
    expect(takes[1].restoredNotes.some((n) => n.v === 113)).toBe(true);
    expect(pianoPlayer.hotReplaceNotes).toHaveBeenCalledTimes(1);
  });

  it('patchActivePerformance renders with neural realizer after resolution and avoids duplicate hotReplaceNotes', async () => {
    const midi = makePianoMidi();
    const perf = makePerformance(midi);
    const ornament = makeTrillOrnament();

    let resolveOrn!: (v: unknown) => void;
    ensureOrnamentNetV6Mock.mockReturnValue(
      new Promise((resolve) => {
        resolveOrn = resolve;
      }),
    );

    useStudioStore.getState().openPerformanceMidi(midi, 'Streaming Nocturne', null, undefined, {
      piece: {
        source: new File([''], 'nocturne.mid'),
        ornaments: [ornament],
        loadPages: async () => [],
        writtenChords: [],
        midiNotation: false,
        rawAnnotations: [],
        performance: perf,
      },
    });
    await flushAsync();
    expect(ensureOrnamentNetV6Mock).toHaveBeenCalledTimes(1);

    // Neural realizer finishes registering, then a streaming patchActivePerformance arrives
    // BEFORE the lazy upgrade callback runs.
    ornamentsMod.registerNeuralOrnamentRealizer((host) => [{ ...host, v: 115 }]);
    expect(ornamentsMod.hasNeuralOrnamentRealizer()).toBe(true);

    const nextPerf = makePerformance(midi, 42);
    useStudioStore.getState().patchActivePerformance(nextPerf, 1);

    // Now resolve the ensureOrnamentNetV6 promise; it must NOT trigger a second hotReplaceNotes!
    resolveOrn({ loaded: true });
    await flushAsync();

    expect(pianoPlayer.hotReplaceNotes).toHaveBeenCalledTimes(1);
    const take = useStudioStore.getState().takes[0];
    expect(take.restoredNotes.some((n) => n.v === 115)).toBe(true);
  });
});
