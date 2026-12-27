import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cachedAudio,
  getCachedScoreIds,
  getCachedSocialArtwork,
  isCacheEligible,
  isCacheEligibleWithStoredPrefs,
  type CachedAudioElementLike,
} from '@/engine/audioCache';
import {
  createMediaSessionController,
  mediaSession,
  resolveMediaArtwork,
  type KeepaliveAudioEvent,
  type KeepaliveAudioLike,
  type MediaSessionLike,
} from '@/engine/mediaSession';
import { loadLocale, setLocale } from '@/i18n';
import { resolveRouteAudioPolicy } from '@/routeAudioPolicy';
import {
  buildFeaturedPicksQueue,
  buildPieceMeta,
  mountCachedAudio,
  registerLivePlaybackAdapter,
  registerScoreTimeResolver,
  usePlaybackStore,
  type LivePlaybackAdapter,
} from '@/store/playbackStore';
import { useScoreStore } from '@/store/useScoreStore';

class FakeMediaMetadata {
  title: string;
  artist: string;
  album: string;
  artwork: MediaImage[];
  constructor(init: MediaMetadataInit = {}) {
    this.title = init.title ?? '';
    this.artist = init.artist ?? '';
    this.album = init.album ?? '';
    this.artwork = Array.from(init.artwork ?? []);
  }
}

function createMockMediaSession() {
  const handlers = new Map<MediaSessionAction, MediaSessionActionHandler | null>();
  const positions: Array<MediaPositionState | undefined> = [];
  const ms: MediaSessionLike = {
    metadata: null,
    playbackState: 'none',
    setActionHandler(action, handler) {
      handlers.set(action, handler);
    },
    setPositionState(state) {
      positions.push(state ? { ...state } : undefined);
    },
  };
  return { ms, handlers, positions };
}

function createFakeCachedAudioElement() {
  const listeners = new Map<string, Set<EventListener>>();
  const attrs = new Map<string, string>();
  let paused = true;
  let src = '';
  let currentTime = 0;

  const el: CachedAudioElementLike & {
    emit: (type: string) => void;
    pauseSpy: ReturnType<typeof vi.fn<() => void>>;
    playSpy: ReturnType<typeof vi.fn<() => void>>;
  } = {
    get src() {
      return src;
    },
    set src(v: string) {
      src = v;
      if (v) attrs.set('src', v);
      else attrs.delete('src');
    },
    preload: 'none',
    get currentTime() {
      return currentTime;
    },
    set currentTime(v: number) {
      currentTime = v;
    },
    duration: 180,
    get paused() {
      return paused;
    },
    ended: false,
    readyState: 4,
    networkState: 1,
    NETWORK_IDLE: 1,
    playbackRate: 1,
    error: null,
    played: { length: 1 },
    dataset: {} as DOMStringMap,
    hasAttribute: (name: string) => attrs.has(name),
    removeAttribute: (name: string) => {
      attrs.delete(name);
      if (name === 'src') src = '';
    },
    load: vi.fn<() => void>(),
    playSpy: vi.fn<() => void>(),
    pauseSpy: vi.fn<() => void>(),
    play() {
      paused = false;
      el.playSpy();
      el.emit('play');
      el.emit('playing');
      return Promise.resolve();
    },
    pause() {
      paused = true;
      el.pauseSpy();
      el.emit('pause');
    },
    addEventListener(type: string, listener: EventListener) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener(type: string, listener: EventListener) {
      listeners.get(type)?.delete(listener);
    },
    emit(type: string) {
      for (const fn of listeners.get(type) ?? []) {
        fn({ type } as Event);
      }
    },
  };
  return el;
}

function createFakeLiveAdapter() {
  let time = 0;
  let duration = 210;
  let playing = false;
  const clockListeners = new Set<() => void>();
  const adapter: LivePlaybackAdapter & {
    setTime: (t: number) => void;
    setDuration: (d: number) => void;
    playMock: ReturnType<typeof vi.fn<(fromSec?: number) => void>>;
    pauseMock: ReturnType<typeof vi.fn<() => void>>;
    stopMock: ReturnType<typeof vi.fn<(resetZero?: boolean) => void>>;
    seekMock: ReturnType<typeof vi.fn<(sec: number) => void>>;
    loadAndPlayMock: ReturnType<typeof vi.fn<LivePlaybackAdapter['loadAndPlayPiece']>>;
  } = {
    playMock: vi.fn<(fromSec?: number) => void>(),
    pauseMock: vi.fn<() => void>(),
    stopMock: vi.fn<(resetZero?: boolean) => void>(),
    seekMock: vi.fn<(sec: number) => void>(),
    loadAndPlayMock: vi.fn<LivePlaybackAdapter['loadAndPlayPiece']>().mockResolvedValue(undefined),
    play(fromSec) {
      if (fromSec !== undefined) time = fromSec;
      playing = true;
      adapter.playMock(fromSec);
    },
    pause() {
      playing = false;
      adapter.pauseMock();
    },
    stop(resetZero = false) {
      playing = false;
      if (resetZero) time = 0;
      adapter.stopMock(resetZero);
    },
    seek(sec) {
      time = sec;
      adapter.seekMock(sec);
    },
    getCurrentTime: () => time,
    getDuration: () => duration,
    getPlaybackOriginMs: () => (playing ? performance.now() - time * 1000 : null),
    subscribeClock(listener) {
      clockListeners.add(listener);
      return () => clockListeners.delete(listener);
    },
    isReady: () => true,
    isLoading: () => false,
    retryTimbre: vi.fn().mockResolvedValue(undefined),
    loadAndPlayPiece: (scoreId, opts) => adapter.loadAndPlayMock(scoreId, opts),
    cancelPendingLoad: vi.fn(),
    setTime(t: number) {
      time = t;
    },
    setDuration(d: number) {
      duration = d;
    },
  };
  return adapter;
}

function createFakeKeepaliveAudio(): KeepaliveAudioLike & {
  emit: (type: KeepaliveAudioEvent) => void;
} {
  const listeners = new Map<KeepaliveAudioEvent, Set<() => void>>();
  let paused = true;
  const el: KeepaliveAudioLike & { emit: (type: KeepaliveAudioEvent) => void } = {
    src: '',
    loop: false,
    muted: false,
    volume: 1,
    preload: 'none',
    currentTime: 0,
    get paused() {
      return paused;
    },
    play() {
      paused = false;
      return Promise.resolve();
    },
    pause() {
      paused = true;
    },
    addEventListener(type, listener) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
    emit(type) {
      for (const fn of listeners.get(type) ?? []) fn();
    },
  };
  return el;
}

describe('Unified OS MediaSession wiring across Opuslin playback surfaces', () => {
  const originalNavigator = globalThis.navigator;
  const originalMediaMetadata = globalThis.MediaMetadata;
  let mockSession: ReturnType<typeof createMockMediaSession>;
  let fakeAudio: ReturnType<typeof createFakeCachedAudioElement>;
  let fakeLive: ReturnType<typeof createFakeLiveAdapter>;

  beforeEach(async () => {
    localStorage.clear();
    await loadLocale('en');
    setLocale('zh-CN');

    mockSession = createMockMediaSession();
    Object.defineProperty(globalThis, 'MediaMetadata', {
      configurable: true,
      writable: true,
      value: FakeMediaMetadata,
    });
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      writable: true,
      value: {
        ...originalNavigator,
        mediaSession: mockSession.ms,
      },
    });

    fakeAudio = createFakeCachedAudioElement();
    fakeLive = createFakeLiveAdapter();
    mountCachedAudio(fakeAudio);
    registerLivePlaybackAdapter(fakeLive);
    registerScoreTimeResolver(null);
    useScoreStore.setState({ playbackMode: 'sequential' });
    mediaSession.release();
    usePlaybackStore.setState({
      activePiece: buildPieceMeta('bach_wtc1_prelude1'),
      backend: 'none',
      playing: false,
      waiting: false,
      failed: false,
      errorMsg: '',
      duration: 130,
      queue: null,
      recent: [],
    });
  });

  afterEach(() => {
    mediaSession.release();
    mountCachedAudio(null);
    registerLivePlaybackAdapter(null);
    registerScoreTimeResolver(null);
    setLocale('zh-CN');
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      writable: true,
      value: originalNavigator,
    });
    Object.defineProperty(globalThis, 'MediaMetadata', {
      configurable: true,
      writable: true,
      value: originalMediaMetadata,
    });
  });

  it('publishes localized zh-CN and en metadata and updates live when switching locale', () => {
    const picks = buildFeaturedPicksQueue();
    usePlaybackStore.getState().playPiece('chopin_op9_2', { queue: picks });

    expect(usePlaybackStore.getState().backend).toBe('cache');
    expect(mediaSession.getState().transport).toBe('media-element');
    expect(mockSession.ms.playbackState).toBe('playing');
    expect(mockSession.ms.metadata?.title).toBe('降 E 大调夜曲');
    expect(mockSession.ms.metadata?.artist).toBe('肖邦');
    expect(mockSession.ms.metadata?.album).toBe('精选演奏');

    // Switch language to English -> OS metadata immediately refreshes in-place
    setLocale('en');
    expect(mockSession.ms.metadata?.title).toBe('Nocturne in E-flat Major');
    expect(mockSession.ms.metadata?.artist).toBe('F. Chopin');
    expect(mockSession.ms.playbackState).toBe('playing');
  });

  it('filters SVG artwork and falls back cleanly to raster Opuslin PNG icons for non-cached scores', () => {
    const resolved = resolveMediaArtwork(
      ['data:image/svg+xml;charset=utf-8,<svg/>', '/icons/opuslin.svg'],
      'https://opuslin.uk/',
    );
    expect(resolved).toEqual([
      { src: 'https://opuslin.uk/icons/opuslin-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'https://opuslin.uk/icons/opuslin-512.png', sizes: '512x512', type: 'image/png' },
    ]);

    // Non-cached catalog score activates webaudio transport with raster fallback icons
    usePlaybackStore.getState().playPiece('chopin_op9_1', {
      meta: {
        title: '降 B 小调夜曲 · Op. 9 No. 1',
        titleEn: 'Nocturne in B-flat minor, Op. 9 No. 1',
        artist: '肖邦',
        artistEn: 'F. Chopin',
        albumTitle: '夜曲 · Op. 9',
      },
      queue: null,
    });

    expect(usePlaybackStore.getState().backend).toBe('live');
    expect(mediaSession.getState().transport).toBe('webaudio');
    expect(mockSession.ms.metadata?.title).toBe('降 B 小调夜曲 · Op. 9 No. 1');
    expect(mockSession.ms.metadata?.artist).toBe('肖邦');
    expect(mockSession.ms.metadata?.album).toBe('夜曲 · Op. 9');
    expect(mockSession.ms.metadata?.artwork.every((img) => img.type === 'image/png')).toBe(true);
  });

  it('registers previoustrack/nexttrack ONLY for multi-track queues and clears them for single pieces & Studio', () => {
    const queue = buildFeaturedPicksQueue();
    usePlaybackStore.getState().playPiece('bach_wtc1_prelude1', { queue });

    expect(mockSession.handlers.get('play')).toBeTypeOf('function');
    expect(mockSession.handlers.get('pause')).toBeTypeOf('function');
    expect(mockSession.handlers.get('stop')).toBeTypeOf('function');
    expect(mockSession.handlers.get('seekto')).toBeTypeOf('function');
    expect(mockSession.handlers.get('seekbackward')).toBeTypeOf('function');
    expect(mockSession.handlers.get('seekforward')).toBeTypeOf('function');
    expect(mockSession.handlers.get('previoustrack')).toBeTypeOf('function');
    expect(mockSession.handlers.get('nexttrack')).toBeTypeOf('function');

    // OS Next Track skips cleanly inside the queue
    mockSession.handlers.get('nexttrack')?.({ action: 'nexttrack' });
    expect(usePlaybackStore.getState().activePiece?.scoreId).toBe(getCachedScoreIds()[1]);

    // Switching to Studio / standalone single piece clears previoustrack and nexttrack to null
    usePlaybackStore.getState().syncActiveSession({
      piece: {
        scoreId: 'studio',
        title: '月光小品',
        artist: '钢琴独奏',
        albumTitle: '演奏室',
        href: '/studio',
        source: 'studio',
      },
      backend: 'live',
      duration: 95,
      queue: null,
      playing: true,
      activateMediaSession: true,
    });

    expect(mockSession.handlers.get('previoustrack')).toBeNull();
    expect(mockSession.handlers.get('nexttrack')).toBeNull();
    expect(mockSession.handlers.get('play')).toBeTypeOf('function');
    expect(mockSession.handlers.get('pause')).toBeTypeOf('function');
    expect(mockSession.handlers.get('stop')).toBeTypeOf('function');
  });

  it('switches OS MediaSession transport from media-element to webaudio BEFORE pausing cached audio on promotion', () => {
    const events: string[] = [];
    const setTransportSpy = vi
      .spyOn(mediaSession, 'setTransport')
      .mockImplementation((owner, transport) => {
        events.push(`setTransport:${owner}:${transport}`);
      });
    fakeAudio.pauseSpy.mockImplementation(() => {
      events.push('cachedAudio.pause');
    });

    usePlaybackStore.getState().playPiece('clair_de_lune', { queue: buildFeaturedPicksQueue() });
    fakeAudio.currentTime = 42.5;
    registerScoreTimeResolver((t) => t * 0.95);

    const handoff = usePlaybackStore.getState().promoteToLive('style', { managedByView: true });

    expect(handoff).not.toBeNull();
    expect(handoff!.wasPlaying).toBe(true);
    expect(handoff!.cachedTime).toBeCloseTo(42.5, 2);
    expect(handoff!.scoreTime).toBeCloseTo(42.5 * 0.95, 2);
    expect(usePlaybackStore.getState().backend).toBe('live');

    const transportIdx = events.indexOf('setTransport:playback:webaudio');
    const pauseIdx = events.indexOf('cachedAudio.pause');
    expect(transportIdx).toBeGreaterThanOrEqual(0);
    expect(pauseIdx).toBeGreaterThan(transportIdx);

    // Metadata stays intact throughout transport flip (no flicker / null clear)
    expect(mockSession.ms.metadata?.title).toBe('月光');
    expect(mockSession.ms.playbackState).toBe('playing');
    setTransportSpy.mockRestore();
  });

  it('releases OS MediaSession completely and returns PausedAudioNotice on Stand, Identify, and Transcribe', () => {
    expect(resolveRouteAudioPolicy('stand').pausePlayback).toBe(true);
    expect(resolveRouteAudioPolicy('identify').pausePlayback).toBe(true);
    expect(resolveRouteAudioPolicy('transcribe').pausePlayback).toBe(true);
    expect(resolveRouteAudioPolicy('browse').pausePlayback).toBe(false);
    expect(resolveRouteAudioPolicy('editor').pausePlayback).toBe(false);
    expect(resolveRouteAudioPolicy('listen').pausePlayback).toBe(false);
    expect(resolveRouteAudioPolicy('studio', false).pausePlayback).toBe(false);
    expect(resolveRouteAudioPolicy('studio', true).pausePlayback).toBe(true);

    usePlaybackStore.getState().playPiece('chopin_op9_2', { queue: buildFeaturedPicksQueue() });
    fakeAudio.currentTime = 35;

    const notice = usePlaybackStore.getState().pauseAndReleaseForCapture();

    expect(notice).toMatchObject({
      scoreId: 'chopin_op9_2',
      title: '降 E 大调夜曲',
      time: 35,
      isStudio: false,
    });
    expect(usePlaybackStore.getState().playing).toBe(false);
    expect(mediaSession.getState().owner).toBeNull();
    expect(mediaSession.getState().playbackState).toBe('none');
    expect(mockSession.ms.metadata).toBeNull();
    expect(mockSession.ms.playbackState).toBe('none');
    expect(mockSession.handlers.get('play')).toBeNull();
    expect(mockSession.handlers.get('nexttrack')).toBeNull();
  });

  it('propagates external OS pause on keepalive audio back to playback controller without loops', () => {
    const { ms } = createMockMediaSession();
    const keepalive = createFakeKeepaliveAudio();
    const onPause = vi.fn();
    const ctrl = createMediaSessionController({
      navigator: { mediaSession: ms },
      MediaMetadata: FakeMediaMetadata as unknown as typeof MediaMetadata,
      createAudioElement: () => keepalive,
      createObjectURL: () => 'blob:mock-silent',
      revokeObjectURL: vi.fn(),
    });

    ctrl.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: 'Nocturne in B-flat minor', artist: 'Chopin', album: 'Opuslin' },
      playbackState: 'playing',
      position: { duration: 240, position: 12 },
      handlers: { onPause },
    });

    expect(keepalive.paused).toBe(false);
    expect(ctrl.getState().keepaliveActive).toBe(true);

    // Simulate OS pausing the keepalive element (e.g. headphone unplug or incoming call)
    keepalive.pause();
    keepalive.emit('pause');

    expect(onPause).toHaveBeenCalledTimes(1);
    expect(ctrl.getState().playbackState).toBe('paused');
    expect(ms.playbackState).toBe('paused');
    ctrl.dispose();
  });

  it('respects cache eligibility truth table for featured cache layer', () => {
    expect(isCacheEligible({ scoreId: 'chopin_op9_2' })).toBe(true);
    expect(isCacheEligible({ scoreId: 'chopin_op9_1' })).toBe(false);
    expect(isCacheEligible({ scoreId: 'chopin_op9_2', semitones: 2 })).toBe(false);
    expect(isCacheEligible({ scoreId: 'chopin_op9_2', rubatoStyleId: 1 })).toBe(false);
    expect(isCacheEligible({ scoreId: 'chopin_op9_2', activeTrack: 'score' })).toBe(false);
    expect(isCacheEligible({ scoreId: 'chopin_op9_2', activeTimbreId: 'fazioli_f308' })).toBe(
      false,
    );
    expect(isCacheEligibleWithStoredPrefs('chopin_op9_2')).toBe(true);
    expect(cachedAudio.getElement()).toBe(fakeAudio);
  });

  it('preserves playing state and lock-screen artwork across cache-to-Studio promotion handoff', () => {
    usePlaybackStore.getState().playPiece('chopin_op9_2', { queue: buildFeaturedPicksQueue() });
    fakeAudio.currentTime = 24;

    const handoff = usePlaybackStore
      .getState()
      .promoteToLive('studio', { useCachedPerformanceMidi: true });
    expect(handoff).not.toBeNull();
    expect(usePlaybackStore.getState().backend).toBe('live');
    expect(usePlaybackStore.getState().playing).toBe(true);
    expect(usePlaybackStore.getState().waiting).toBe(true);

    // Simulate StudioPanel Effect 2 syncing while useStudioStore.isPlaying is still false during MIDI/timbre load
    const pb = usePlaybackStore.getState();
    const promotingLive = pb.backend === 'live' && pb.playing && pb.waiting;
    pb.syncActiveSession({
      piece: {
        scoreId: 'chopin_op9_2',
        title: '降 E 大调夜曲',
        titleEn: 'Nocturne in E-flat Major',
        artist: '肖邦',
        artistEn: 'F. Chopin',
        albumTitle: '演奏室',
        artworkUrl: getCachedSocialArtwork('chopin_op9_2'),
        coverIndex: 0,
        href: '/studio',
        source: 'studio',
      },
      backend: 'live',
      duration: 210,
      queue: null,
      playing: false || promotingLive,
      waiting: promotingLive,
      activateMediaSession: true,
    });

    expect(usePlaybackStore.getState().playing).toBe(true);
    expect(usePlaybackStore.getState().waiting).toBe(true);
    expect(mockSession.ms.playbackState).toBe('playing');
    expect(
      mockSession.ms.metadata?.artwork.some((img) => img.src.includes('/social/chopin_op9_2.jpg')),
    ).toBe(true);

    // Entering Stand pauses and releases OS MediaSession; a paused Studio sync with activateMediaSession:false must NOT resurrect it
    usePlaybackStore.getState().pauseAndReleaseForCapture();
    expect(mockSession.ms.metadata).toBeNull();
    expect(mockSession.ms.playbackState).toBe('none');

    usePlaybackStore.getState().syncActiveSession({
      piece: {
        scoreId: 'chopin_op9_2',
        title: '降 E 大调夜曲',
        artist: '肖邦',
        albumTitle: '演奏室',
        href: '/studio',
        source: 'studio',
      },
      backend: 'live',
      duration: 210,
      queue: null,
      playing: false,
      waiting: false,
      activateMediaSession: false,
    });
    expect(mockSession.ms.metadata).toBeNull();
    expect(mockSession.ms.playbackState).toBe('none');
    expect(mockSession.handlers.get('play')).toBeNull();
  });
});
