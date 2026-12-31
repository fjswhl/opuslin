import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CachedAudioElementLike } from '@/engine/audioCache';
import { mediaSession } from '@/engine/mediaSession';
import type { LivePlaybackAdapter } from '@/store/playbackStore';

// Mutable mock state so individual tests can override defaultModel, prewarm behavior, and async stage timing.
const mockState = {
  defaultModel: 'rubato' as string,
  prewarmImpl: async () => {},
  getPresetImpl: async (_id: string) => ({
    id: 'chopin_op9_1',
    name: 'Nocturne Op.9 No.1',
    nameEn: 'Nocturne Op.9 No.1',
    composer: 'Chopin',
    url: '/scores/chopin_op9_1.ly',
  }),
  loadPresetSourceImpl: async () => ({
    lyCode: "\\relative c' { c4 d e f }",
    importedScore: null,
    originalFile: null,
  }),
  preparePieceImpl: async () => ({
    scoreMidi: makeKeyboardMidi(),
    performanceMarks: new Map(),
    svgs: [],
    notePositions: [],
  }),
  performForListeningImpl: async () => ({
    notes: [{ p: 60, s: 0, d: 0.5, v: 72 }],
    pedals: [],
  }),
  loadCachedPerformanceMidiImpl: async () => new Uint8Array([0x4d, 0x54, 0x68, 0x64]),
};

const prewarmMock = vi.fn(() => mockState.prewarmImpl());
const getPresetMock = vi.fn((id: string) => mockState.getPresetImpl(id));
const loadPresetSourceMock = vi.fn(() => mockState.loadPresetSourceImpl());
const preparePieceMock = vi.fn(() => mockState.preparePieceImpl());
const performForListeningMock = vi.fn(() => mockState.performForListeningImpl());
const loadCachedPerformanceMidiMock = vi.fn(() => mockState.loadCachedPerformanceMidiImpl());

function makeKeyboardMidi(): Midi {
  const midi = new Midi();
  const track = midi.addTrack();
  track.instrument.number = 0;
  track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.7 });
  return midi;
}

vi.mock('@/engine/performance/client', () => ({
  prewarmRubatoWorker: () => prewarmMock(),
}));

vi.mock('@/engine/performance/types', async () => {
  const actual = await vi.importActual<typeof import('@/engine/performance/types')>(
    '@/engine/performance/types',
  );
  return {
    ...actual,
    get defaultModel() {
      return mockState.defaultModel;
    },
  };
});

vi.mock('@/engine/presets', async () => {
  const actual = await vi.importActual<typeof import('@/engine/presets')>('@/engine/presets');
  return {
    ...actual,
    getPreset: (id: string) => getPresetMock(id),
  };
});

vi.mock('@/engine/piece', () => ({
  preparePiece: () => preparePieceMock(),
}));

vi.mock('@/engine/performance/listening', async () => {
  const actual = await vi.importActual<typeof import('@/engine/performance/listening')>(
    '@/engine/performance/listening',
  );
  return {
    ...actual,
    isKeyboardScore: () => true,
    performForListening: () => performForListeningMock(),
  };
});

vi.mock('@/engine/audioCacheSync', () => ({
  loadCachedPerformanceMidi: () => loadCachedPerformanceMidiMock(),
}));

vi.mock('@/store/useScoreStore', async () => {
  const actual =
    await vi.importActual<typeof import('@/store/useScoreStore')>('@/store/useScoreStore');
  return {
    ...actual,
    loadPresetSource: () => loadPresetSourceMock(),
  };
});

vi.mock('@/engine/instances', () => ({
  pianoPlayer: {
    ready: true,
    isPlaying: false,
    playbackRate: 1,
    playbackOriginMs: null,
    getCurrentTime: () => 0,
    getDuration: () => 120,
    pause: vi.fn(),
    stop: vi.fn(),
    subscribeClock: () => () => {},
    subscribePlayback: () => () => {},
  },
}));

import { ensureLivePlaybackBridge } from '@/engine/livePlaybackBridge';
import {
  getLivePlaybackAdapter,
  mountCachedAudio,
  registerLivePlaybackAdapter,
  usePlaybackStore,
} from '@/store/playbackStore';
import { useStudioStore } from '@/store/useStudioStore';

function installBrowserEnv() {
  const map = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return [...map.keys()][i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
  const fakeMediaSession = {
    metadata: null as MediaMetadata | null,
    playbackState: 'none' as MediaSessionPlaybackState,
    setActionHandler: vi.fn(),
    setPositionState: vi.fn(),
  };
  class FakeMediaMetadata {
    title: string;
    artist: string;
    album: string;
    artwork: MediaImage[];
    constructor(init: MediaMetadataInit = {}) {
      this.title = init.title ?? '';
      this.artist = init.artist ?? '';
      this.album = init.album ?? '';
      this.artwork = init.artwork ?? [];
    }
  }
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('location', {
    origin: 'https://opuslin.uk',
    href: 'https://opuslin.uk/',
    pathname: '/',
    search: '',
    hash: '',
  });
  vi.stubGlobal('navigator', { mediaSession: fakeMediaSession, onLine: true });
  vi.stubGlobal('MediaMetadata', FakeMediaMetadata);
}

class MockHtmlAudio implements CachedAudioElementLike {
  src = '';
  preload = 'none';
  currentTime = 0;
  duration = 211.3;
  paused = true;
  ended = false;
  readyState = 2;
  networkState = 1;
  readonly NETWORK_IDLE = 1;
  playbackRate = 1;
  error: MediaError | null = null;
  played = { length: 1 };
  dataset: DOMStringMap = {} as DOMStringMap;
  private listeners = new Map<string, Set<EventListener>>();

  hasAttribute(name: string): boolean {
    return name === 'src' ? Boolean(this.src) : false;
  }
  removeAttribute(name: string): void {
    if (name === 'src') this.src = '';
  }
  load(): void {}
  play(): Promise<void> {
    this.paused = false;
    this.ended = false;
    this.dispatch('play');
    this.dispatch('playing');
    return Promise.resolve();
  }
  pause(): void {
    const wasPlaying = !this.paused;
    this.paused = true;
    if (wasPlaying) this.dispatch('pause');
  }
  addEventListener(type: string, listener: EventListener): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
  }
  removeEventListener(type: string, listener: EventListener): void {
    this.listeners.get(type)?.delete(listener);
  }
  dispatch(type: string): void {
    const evt = { type } as Event;
    for (const fn of this.listeners.get(type) ?? []) fn(evt);
  }
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function flushAsync() {
  await new Promise((r) => setTimeout(r, 25));
}

function createStubAdapter(): LivePlaybackAdapter & { loadAndPlayPiece: ReturnType<typeof vi.fn> } {
  return {
    play: vi.fn(),
    pause: vi.fn(),
    stop: vi.fn(),
    seek: vi.fn(),
    getCurrentTime: () => 0,
    getDuration: () => 180,
    getPlaybackOriginMs: () => null,
    subscribeClock: () => () => {},
    isReady: () => true,
    isLoading: () => false,
    retryTimbre: vi.fn(async () => {}),
    loadAndPlayPiece: vi.fn(async () => {}),
    cancelPendingLoad: vi.fn(),
  };
}

describe('live playback Rubato worker prewarming', () => {
  let audioEl: MockHtmlAudio;
  let bridgeAdapter: LivePlaybackAdapter;

  beforeEach(() => {
    installBrowserEnv();
    audioEl = new MockHtmlAudio();
    mountCachedAudio(audioEl);
    mediaSession.release();

    mockState.defaultModel = 'rubato';
    mockState.prewarmImpl = async () => {};
    mockState.getPresetImpl = async (id: string) => ({
      id,
      name: 'Nocturne Op.9 No.1',
      nameEn: 'Nocturne Op.9 No.1',
      composer: 'Chopin',
      url: `/scores/${id}.ly`,
    });
    mockState.loadPresetSourceImpl = async () => ({
      lyCode: "\\relative c' { c4 d e f }",
      importedScore: null,
      originalFile: null,
    });
    mockState.preparePieceImpl = async () => ({
      scoreMidi: makeKeyboardMidi(),
      performanceMarks: new Map(),
      svgs: [],
      notePositions: [],
    });
    mockState.performForListeningImpl = async () => ({
      notes: [{ p: 60, s: 0, d: 0.5, v: 72 }],
      pedals: [],
    });
    mockState.loadCachedPerformanceMidiImpl = async () => new Uint8Array([0x4d, 0x54, 0x68, 0x64]);

    prewarmMock.mockClear();
    getPresetMock.mockClear();
    loadPresetSourceMock.mockClear();
    preparePieceMock.mockClear();
    performForListeningMock.mockClear();
    loadCachedPerformanceMidiMock.mockClear();

    useStudioStore.setState({
      pianoReady: true,
      pianoLoading: false,
      takes: [],
      scoreDuration: 120,
      openPerformanceMidi: vi.fn(() => {
        useStudioStore.setState({
          takes: [
            {
              id: 'take-1',
              model: 'rubato',
              restoredDuration: 120,
              restoredNotes: [],
            } as unknown as (typeof useStudioStore.getState extends () => { takes: infer T }
              ? T
              : never)[number],
          ],
        });
      }) as unknown as ReturnType<typeof useStudioStore.getState>['openPerformanceMidi'],
      getActiveTrackData: vi.fn(() => ({
        duration: 120,
        notes: [],
        pedals: [],
      })) as unknown as ReturnType<typeof useStudioStore.getState>['getActiveTrackData'],
      seekTo: vi.fn(),
      playFrom: vi.fn(),
      patchActivePerformance: vi.fn(),
    });

    ensureLivePlaybackBridge();
    bridgeAdapter = getLivePlaybackAdapter()!;
    expect(bridgeAdapter).not.toBeNull();

    usePlaybackStore.setState({
      activePiece: null,
      backend: 'none',
      playing: false,
      waiting: false,
      failed: false,
      errorMsg: '',
      duration: 0,
      queue: null,
      recent: [],
    });
  });

  afterEach(() => {
    bridgeAdapter?.cancelPendingLoad?.();
    usePlaybackStore.getState().pause();
    mediaSession.release();
    mountCachedAudio(null);
    registerLivePlaybackAdapter(bridgeAdapter);
    vi.unstubAllGlobals();
  });

  describe('loadAndPlayLivePiece (livePlaybackBridge.ts)', () => {
    it('invokes prewarmRubatoWorker before getPreset, loadPresetSource, and preparePiece settle', async () => {
      const presetGate = createDeferred<{
        id: string;
        name: string;
        nameEn: string;
        composer: string;
        url: string;
      }>();
      const sourceGate = createDeferred<{
        lyCode: string;
        importedScore: null;
        originalFile: null;
      }>();
      const prepareGate = createDeferred<{
        scoreMidi: Midi;
        performanceMarks: Map<unknown, unknown>;
        svgs: never[];
        notePositions: never[];
      }>();

      mockState.getPresetImpl = () => presetGate.promise;
      mockState.loadPresetSourceImpl = () => sourceGate.promise;
      mockState.preparePieceImpl = () => prepareGate.promise;

      usePlaybackStore.setState({
        backend: 'live',
        playing: true,
        activePiece: {
          scoreId: 'chopin_op9_1',
          title: 'Nocturne Op.9 No.1',
          artist: 'Chopin',
          href: '/score/chopin_op9_1',
          source: 'catalog',
        },
      });

      // Call livePlaybackBridge directly (bypassing playbackStore) so removing prewarm from
      // livePlaybackBridge.ts causes this regression test to fail.
      const loadPromise = bridgeAdapter.loadAndPlayPiece('chopin_op9_1', { autoPlay: true });
      await flushAsync();

      expect(prewarmMock).toHaveBeenCalledTimes(1);
      expect(getPresetMock).toHaveBeenCalledTimes(1);
      expect(loadPresetSourceMock).not.toHaveBeenCalled();
      expect(preparePieceMock).not.toHaveBeenCalled();
      expect(performForListeningMock).not.toHaveBeenCalled();

      presetGate.resolve({
        id: 'chopin_op9_1',
        name: 'Nocturne Op.9 No.1',
        nameEn: 'Nocturne Op.9 No.1',
        composer: 'Chopin',
        url: '/scores/chopin_op9_1.ly',
      });
      await flushAsync();
      expect(loadPresetSourceMock).toHaveBeenCalledTimes(1);
      expect(preparePieceMock).not.toHaveBeenCalled();

      sourceGate.resolve({
        lyCode: "\\relative c' { c4 d e f }",
        importedScore: null,
        originalFile: null,
      });
      await flushAsync();
      expect(preparePieceMock).toHaveBeenCalledTimes(1);
      expect(performForListeningMock).not.toHaveBeenCalled();

      prepareGate.resolve({
        scoreMidi: makeKeyboardMidi(),
        performanceMarks: new Map(),
        svgs: [],
        notePositions: [],
      });
      await loadPromise;
      expect(performForListeningMock).toHaveBeenCalledTimes(1);
    });

    it('does not invoke prewarmRubatoWorker on useCachedPerformanceMidi sound-only fast path', async () => {
      usePlaybackStore.setState({
        backend: 'live',
        playing: true,
        activePiece: {
          scoreId: 'satie_gymnopedie_1',
          title: 'Gymnopédie No.1',
          artist: 'Satie',
          href: '/score/satie_gymnopedie_1',
          source: 'catalog',
        },
      });

      await bridgeAdapter.loadAndPlayPiece('satie_gymnopedie_1', {
        promoteReason: 'sound',
        useCachedPerformanceMidi: true,
        startAtPlaybackTime: 12.5,
        autoPlay: true,
      });
      await flushAsync();

      expect(loadCachedPerformanceMidiMock).toHaveBeenCalledTimes(1);
      expect(prewarmMock).not.toHaveBeenCalled();
      expect(getPresetMock).not.toHaveBeenCalled();
      expect(performForListeningMock).not.toHaveBeenCalled();
    });

    it('does not invoke prewarmRubatoWorker when defaultModel is not rubato', async () => {
      mockState.defaultModel = 'midi';
      usePlaybackStore.setState({
        backend: 'live',
        playing: true,
        activePiece: {
          scoreId: 'chopin_op9_1',
          title: 'Nocturne Op.9 No.1',
          artist: 'Chopin',
          href: '/score/chopin_op9_1',
          source: 'catalog',
        },
      });

      await bridgeAdapter.loadAndPlayPiece('chopin_op9_1', { autoPlay: true });
      await flushAsync();

      expect(prewarmMock).not.toHaveBeenCalled();
      expect(performForListeningMock).toHaveBeenCalledTimes(1);
    });

    it('catches and ignores prewarmRubatoWorker rejections without blocking playback or fallback', async () => {
      mockState.prewarmImpl = async () => {
        throw new Error('simulated prewarm failure');
      };

      usePlaybackStore.setState({
        backend: 'live',
        playing: true,
        activePiece: {
          scoreId: 'chopin_op9_1',
          title: 'Nocturne Op.9 No.1',
          artist: 'Chopin',
          href: '/score/chopin_op9_1',
          source: 'catalog',
        },
      });

      await expect(
        bridgeAdapter.loadAndPlayPiece('chopin_op9_1', { autoPlay: true }),
      ).resolves.toBeUndefined();
      await flushAsync();

      expect(prewarmMock).toHaveBeenCalledTimes(1);
      expect(performForListeningMock).toHaveBeenCalledTimes(1);
      expect(useStudioStore.getState().playFrom).toHaveBeenCalledTimes(1);
      expect(usePlaybackStore.getState().failed).toBe(false);
    });

    it('overlaps Rubato worker boot with getPreset, loadPresetSource, and preparePiece in instrumented timing benchmark', async () => {
      const STAGE_MS = 25;
      const WORKER_BOOT_MS = 70;
      const events: Array<{ name: string; at: number }> = [];
      const t0 = performance.now();
      const mark = (name: string) => events.push({ name, at: performance.now() - t0 });

      let workerReadyPromise: Promise<void> | null = null;
      mockState.prewarmImpl = async () => {
        mark('prewarm:start');
        workerReadyPromise = new Promise<void>((resolve) => {
          setTimeout(() => {
            mark('prewarm:ready');
            resolve();
          }, WORKER_BOOT_MS);
        });
        await workerReadyPromise;
      };
      mockState.getPresetImpl = async (id: string) => {
        mark('getPreset:start');
        await new Promise((r) => setTimeout(r, STAGE_MS));
        mark('getPreset:end');
        return {
          id,
          name: 'Nocturne',
          nameEn: 'Nocturne',
          composer: 'Chopin',
          url: '/scores/n.ly',
        };
      };
      mockState.loadPresetSourceImpl = async () => {
        mark('loadPresetSource:start');
        await new Promise((r) => setTimeout(r, STAGE_MS));
        mark('loadPresetSource:end');
        return { lyCode: "\\relative c' { c4 }", importedScore: null, originalFile: null };
      };
      mockState.preparePieceImpl = async () => {
        mark('preparePiece:start');
        await new Promise((r) => setTimeout(r, STAGE_MS));
        mark('preparePiece:end');
        return {
          scoreMidi: makeKeyboardMidi(),
          performanceMarks: new Map(),
          svgs: [],
          notePositions: [],
        };
      };
      mockState.performForListeningImpl = async () => {
        mark('performForListening:start');
        // Reuse warming worker if already started; otherwise pay full cold boot cost.
        if (workerReadyPromise) {
          await workerReadyPromise;
        } else {
          await new Promise((r) => setTimeout(r, WORKER_BOOT_MS));
        }
        mark('performForListening:workerReady');
        return { notes: [{ p: 60, s: 0, d: 0.5, v: 72 }], pedals: [] };
      };

      usePlaybackStore.setState({
        backend: 'live',
        playing: true,
        activePiece: {
          scoreId: 'chopin_op9_1',
          title: 'Nocturne',
          artist: 'Chopin',
          href: '/score/chopin_op9_1',
          source: 'catalog',
        },
      });

      await bridgeAdapter.loadAndPlayPiece('chopin_op9_1', { autoPlay: true });

      const byName = new Map(events.map((e) => [e.name, e.at]));
      const prewarmStart = byName.get('prewarm:start')!;
      const getPresetEnd = byName.get('getPreset:end')!;
      const prepareEnd = byName.get('preparePiece:end')!;
      const workerReady = byName.get('performForListening:workerReady')!;

      // Prewarm must start before getPreset finishes, and worker must be ready near preparePiece:end
      // rather than serializing an additional WORKER_BOOT_MS after preparePiece:end.
      expect(prewarmStart).toBeLessThan(getPresetEnd);
      expect(workerReady - prepareEnd).toBeLessThan(WORKER_BOOT_MS * 0.6);
    });
  });

  describe('playbackStore playPiece & promoteToLive (playbackStore.ts)', () => {
    let stubAdapter: ReturnType<typeof createStubAdapter>;

    beforeEach(() => {
      // Install a stub adapter whose loadAndPlayPiece is a no-op so any prewarmRubatoWorker
      // invocation MUST originate from playbackStore.ts itself (regression guard).
      stubAdapter = createStubAdapter();
      registerLivePlaybackAdapter(stubAdapter);
    });

    it('prewarms Rubato worker eagerly on non-cached live playPiece', async () => {
      usePlaybackStore.getState().playPiece('chopin_op9_1', {
        meta: { title: 'Nocturne Op.9 No.1', artist: 'Chopin' },
      });
      await flushAsync();

      expect(prewarmMock).toHaveBeenCalledTimes(1);
      expect(stubAdapter.loadAndPlayPiece).toHaveBeenCalledWith(
        'chopin_op9_1',
        expect.objectContaining({ autoPlay: true }),
      );
    });

    it('does not prewarm Rubato worker on cached MP3 playPiece hit', async () => {
      usePlaybackStore.getState().playPiece('chopin_op9_2');
      await flushAsync();

      expect(usePlaybackStore.getState().backend).toBe('cache');
      expect(prewarmMock).not.toHaveBeenCalled();
      expect(stubAdapter.loadAndPlayPiece).not.toHaveBeenCalled();
    });

    it('prewarms Rubato worker eagerly on non-sound promoteToLive (style / transpose / track / error)', async () => {
      usePlaybackStore.getState().playPiece('clair_de_lune');
      await flushAsync();
      expect(prewarmMock).not.toHaveBeenCalled();

      usePlaybackStore.getState().promoteToLive('style');
      await flushAsync();

      expect(prewarmMock).toHaveBeenCalledTimes(1);
      expect(stubAdapter.loadAndPlayPiece).toHaveBeenCalledWith(
        'clair_de_lune',
        expect.objectContaining({
          promoteReason: 'style',
          useCachedPerformanceMidi: false,
        }),
      );
    });

    it('does not prewarm Rubato worker on sound-only promoteToLive or explicit useCachedPerformanceMidi: true', async () => {
      usePlaybackStore.getState().playPiece('satie_gymnopedie_1');
      await flushAsync();

      usePlaybackStore.getState().promoteToLive('sound');
      await flushAsync();

      expect(prewarmMock).not.toHaveBeenCalled();
      expect(stubAdapter.loadAndPlayPiece).toHaveBeenCalledWith(
        'satie_gymnopedie_1',
        expect.objectContaining({
          promoteReason: 'sound',
          useCachedPerformanceMidi: true,
        }),
      );

      // Reset to cache and test explicit useCachedPerformanceMidi: true on a non-sound reason.
      usePlaybackStore.getState().playPiece('satie_gymnopedie_1');
      await flushAsync();
      usePlaybackStore.getState().promoteToLive('style', { useCachedPerformanceMidi: true });
      await flushAsync();

      expect(prewarmMock).not.toHaveBeenCalled();
    });

    it('does not prewarm Rubato worker in playbackStore when defaultModel is not rubato', async () => {
      mockState.defaultModel = 'midi';
      usePlaybackStore.getState().playPiece('chopin_op9_1');
      await flushAsync();

      expect(prewarmMock).not.toHaveBeenCalled();
    });
  });
});
