import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUDIO_PREFS_KEY } from '@/engine/audioDefaults';
import { type CachedAudioElementLike } from '@/engine/audioCache';
import { mediaSession } from '@/engine/mediaSession';
import { loadLocale, setLocale } from '@/i18n';
import {
  clearUnifiedRecent,
  readUnifiedRecent,
  recordRecentPosition,
  saveRecent,
} from '@/store/listeningHistory';
import {
  buildFeaturedPicksQueue,
  getPlaybackTime,
  mountCachedAudio,
  registerLivePlaybackAdapter,
  registerQueueNavigationHandler,
  registerScoreTimeResolver,
  stepQueueTrack,
  usePlaybackStore,
  type LivePlaybackAdapter,
} from '@/store/playbackStore';
import { useScoreStore } from '@/store/useScoreStore';

function installBrowserEnv() {
  const map = new Map<string, string>();
  const storage: Storage = {
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
    key(i: number) { return [...map.keys()][i] ?? null; },
    removeItem(k: string) { map.delete(k); },
    setItem(k: string, v: string) { map.set(k, v); },
  };
  const actionHandlers = new Map<MediaSessionAction, MediaSessionActionHandler | null>();
  const positionCalls: Array<MediaPositionState | undefined> = [];
  const fakeMediaSession = {
    metadata: null as MediaMetadata | null,
    playbackState: 'none' as MediaSessionPlaybackState,
    setActionHandler: vi.fn((action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      actionHandlers.set(action, handler);
    }),
    setPositionState: vi.fn((state?: MediaPositionState) => {
      positionCalls.push(state);
    }),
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
  vi.stubGlobal('location', { origin: 'https://opuslin.uk', href: 'https://opuslin.uk/', pathname: '/', search: '', hash: '' });
  vi.stubGlobal('navigator', { mediaSession: fakeMediaSession, onLine: true });
  vi.stubGlobal('MediaMetadata', FakeMediaMetadata);
  return { map, fakeMediaSession, actionHandlers, positionCalls };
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

  hasAttribute(name: string): boolean { return name === 'src' ? Boolean(this.src) : false; }
  removeAttribute(name: string): void { if (name === 'src') this.src = ''; }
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
    if (!set) { set = new Set(); this.listeners.set(type, set); }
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

function createMockLiveAdapter() {
  let time = 0;
  const duration = 180;
  let ready = true;
  const clockListeners = new Set<() => void>();
  const play = vi.fn<(fromSec?: number) => void | Promise<void>>();
  const pause = vi.fn<() => void>();
  const stop = vi.fn<(resetZero?: boolean) => void>((resetZero) => { if (resetZero) time = 0; });
  const seek = vi.fn<(sec: number) => void>((sec) => { time = sec; });
  const retryTimbre = vi.fn<() => Promise<void>>(async () => { ready = true; });
  const loadAndPlayPiece = vi.fn<LivePlaybackAdapter['loadAndPlayPiece']>(async () => {});
  const cancelPendingLoad = vi.fn<() => void>();
  const adapter: LivePlaybackAdapter & {
    play: typeof play;
    pause: typeof pause;
    stop: typeof stop;
    seek: typeof seek;
    retryTimbre: typeof retryTimbre;
    loadAndPlayPiece: typeof loadAndPlayPiece;
    cancelPendingLoad: typeof cancelPendingLoad;
    setTime: (t: number) => void;
    setReady: (r: boolean) => void;
  } = {
    play,
    pause,
    stop,
    seek,
    getCurrentTime: () => time,
    getDuration: () => duration,
    getPlaybackOriginMs: () => null,
    subscribeClock: (fn) => {
      clockListeners.add(fn);
      return () => clockListeners.delete(fn);
    },
    isReady: () => ready,
    isLoading: () => false,
    retryTimbre,
    loadAndPlayPiece,
    cancelPendingLoad,
    setTime: (t: number) => { time = t; },
    setReady: (r: boolean) => { ready = r; },
  };
  return adapter;
}

describe('usePlaybackStore unified cache & live playback', () => {
  let env: ReturnType<typeof installBrowserEnv>;
  let audioEl: MockHtmlAudio;
  let live: ReturnType<typeof createMockLiveAdapter>;

  beforeEach(() => {
    env = installBrowserEnv();
    setLocale('zh-CN');
    audioEl = new MockHtmlAudio();
    live = createMockLiveAdapter();
    mountCachedAudio(audioEl);
    registerLivePlaybackAdapter(live);
    registerScoreTimeResolver(null);
    registerQueueNavigationHandler(null);
    useScoreStore.setState({ playbackMode: 'sequential' });
    mediaSession.release();
    usePlaybackStore.setState({
      activePiece: null,
      backend: 'none',
      playing: false,
      waiting: false,
      failed: false,
      errorMsg: '',
      startupPhase: 'idle',
      loadingPct: undefined,
      duration: 0,
      queue: null,
      recent: [],
    });
  });

  afterEach(() => {
    usePlaybackStore.getState().pause();
    mediaSession.release();
    mountCachedAudio(null);
    registerLivePlaybackAdapter(null);
    registerScoreTimeResolver(null);
    registerQueueNavigationHandler(null);
    setLocale('zh-CN');
    vi.unstubAllGlobals();
  });

  it('hits pre-generated cache on default settings without touching live adapter and sets media-element transport & OS metadata', () => {
    usePlaybackStore.getState().playPiece('chopin_op9_2');

    const st = usePlaybackStore.getState();
    expect(st.backend).toBe('cache');
    expect(st.playing).toBe(true);
    expect(st.activePiece?.scoreId).toBe('chopin_op9_2');
    expect(audioEl.paused).toBe(false);
    expect(audioEl.dataset.score).toBe('chopin_op9_2');
    expect(live.loadAndPlayPiece).not.toHaveBeenCalled();

    const ms = mediaSession.getState();
    expect(ms.owner).toBe('playback');
    expect(ms.transport).toBe('media-element');
    expect(ms.playbackState).toBe('playing');

    // Verify OS MediaSession metadata & single-piece action handlers (no prev/next)
    expect(env.fakeMediaSession.metadata?.title).toBe('降 E 大调夜曲');
    expect(env.fakeMediaSession.metadata?.artist).toBe('肖邦');
    expect(env.fakeMediaSession.metadata?.artwork?.[0]?.src).toBe('https://opuslin.uk/social/chopin_op9_2.jpg');
    expect(env.actionHandlers.get('play')).toBeTypeOf('function');
    expect(env.actionHandlers.get('pause')).toBeTypeOf('function');
    expect(env.actionHandlers.get('previoustrack')).toBeNull();
    expect(env.actionHandlers.get('nexttrack')).toBeNull();
  });

  it('routes non-cached catalog pieces to live Web Audio engine with webaudio MediaSession transport', async () => {
    usePlaybackStore.getState().playPiece('chopin_op9_1', {
      meta: { title: '降 B 小调夜曲', artist: '肖邦' },
    });

    const st = usePlaybackStore.getState();
    expect(st.backend).toBe('live');
    expect(st.playing).toBe(true);
    expect(audioEl.paused).toBe(true);

    const ms = mediaSession.getState();
    expect(ms.owner).toBe('playback');
    expect(ms.transport).toBe('webaudio');
    expect(ms.playbackState).toBe('playing');
    expect(env.fakeMediaSession.metadata?.title).toBe('降 B 小调夜曲');
    expect(env.fakeMediaSession.metadata?.artwork?.[0]?.src).toBe('https://opuslin.uk/icons/opuslin-192.png');

    await Promise.resolve();
    expect(live.loadAndPlayPiece).toHaveBeenCalledWith(
      'chopin_op9_1',
      expect.objectContaining({ autoPlay: true }),
    );
  });

  it('bypasses cache for featured pieces when persisted audioPrefs diverge from defaults', async () => {
    localStorage.setItem(
      AUDIO_PREFS_KEY,
      JSON.stringify({ activeTimbreId: 'fazioli_f308' }),
    );

    usePlaybackStore.getState().playPiece('clair_de_lune');

    const st = usePlaybackStore.getState();
    expect(st.backend).toBe('live');
    expect(audioEl.paused).toBe(true);
    await Promise.resolve();
    expect(live.loadAndPlayPiece).toHaveBeenCalledWith(
      'clair_de_lune',
      expect.objectContaining({ autoPlay: true }),
    );
  });

  it('promotes seamlessly from cache to live synth mid-playback preserving score time and OS Now Playing', async () => {
    usePlaybackStore.getState().playPiece('clair_de_lune');
    audioEl.currentTime = 42.5;
    registerScoreTimeResolver((t) => t * 0.96);

    const setTransportSpy = vi.spyOn(mediaSession, 'setTransport');
    const handoff = usePlaybackStore.getState().promoteToLive('transpose');

    expect(handoff).toEqual({
      wasPlaying: true,
      cachedTime: 42.5,
      scoreTime: 42.5 * 0.96,
    });
    expect(setTransportSpy).toHaveBeenCalledWith('playback', 'webaudio');
    expect(audioEl.paused).toBe(true);

    // Must remain playing on OS MediaSession without dropping Now Playing
    const st = usePlaybackStore.getState();
    expect(st.backend).toBe('live');
    expect(st.playing).toBe(true);
    expect(mediaSession.getState().transport).toBe('webaudio');
    expect(mediaSession.getState().playbackState).toBe('playing');

    await Promise.resolve();
    expect(live.loadAndPlayPiece).toHaveBeenCalledWith(
      'clair_de_lune',
      expect.objectContaining({
        promoteReason: 'transpose',
        startAtScoreTime: 42.5 * 0.96,
        useCachedPerformanceMidi: false,
        autoPlay: true,
      }),
    );

    setTransportSpy.mockRestore();
  });

  it('uses fast cached performance MIDI on sound-only promotion with exact 1:1 timestamp parity', async () => {
    usePlaybackStore.getState().playPiece('satie_gymnopedie_1');
    audioEl.currentTime = 31.25;

    usePlaybackStore.getState().promoteToLive('sound');
    await Promise.resolve();

    expect(live.loadAndPlayPiece).toHaveBeenCalledWith(
      'satie_gymnopedie_1',
      expect.objectContaining({
        promoteReason: 'sound',
        startAtPlaybackTime: 31.25,
        useCachedPerformanceMidi: true,
        autoPlay: true,
      }),
    );
  });

  it('switches cleanly across mixed live + cached album queues on skip, OS nexttrack, and track end', () => {
    const queue = {
      albumId: 'chopin-nocturnes-op-9',
      playlistTitle: 'Chopin Nocturnes Op. 9',
      ids: ['chopin_op9_1', 'chopin_op9_2', 'chopin_op9_3'],
      continuous: true,
    };

    // Track 1 (non-cached) -> live; queue registers OS prev/next handlers
    usePlaybackStore.getState().playPiece('chopin_op9_1', { queue });
    expect(usePlaybackStore.getState().backend).toBe('live');
    expect(mediaSession.getState().transport).toBe('webaudio');
    expect(env.actionHandlers.get('previoustrack')).toBeTypeOf('function');
    expect(env.actionHandlers.get('nexttrack')).toBeTypeOf('function');

    // Track 1 ends -> Track 2 (cached!) -> instant cache hit + media-element transport
    usePlaybackStore.getState().handleEnded();
    expect(usePlaybackStore.getState().activePiece?.scoreId).toBe('chopin_op9_2');
    expect(usePlaybackStore.getState().backend).toBe('cache');
    expect(audioEl.dataset.score).toBe('chopin_op9_2');
    expect(mediaSession.getState().transport).toBe('media-element');
    expect(live.stop).toHaveBeenCalled();

    // Repeat-one replays Track 2 from 0 without advancing
    useScoreStore.setState({ playbackMode: 'repeat-one' });
    audioEl.currentTime = 95;
    audioEl.dispatch('ended');
    expect(usePlaybackStore.getState().activePiece?.scoreId).toBe('chopin_op9_2');
    expect(getPlaybackTime()).toBe(0);

    // Triggering OS nexttrack action handler advances Track 2 -> Track 3 (non-cached -> live)
    useScoreStore.setState({ playbackMode: 'sequential' });
    env.actionHandlers.get('nexttrack')!({ action: 'nexttrack' });
    expect(usePlaybackStore.getState().activePiece?.scoreId).toBe('chopin_op9_3');
    expect(usePlaybackStore.getState().backend).toBe('live');
    expect(mediaSession.getState().transport).toBe('webaudio');
  });

  it('auto-promotes to live synthesis if cached MP3 hits a media decode error', async () => {
    usePlaybackStore.getState().playPiece('chopin_op9_2');
    audioEl.currentTime = 18;
    audioEl.error = { code: 3, message: 'MEDIA_ERR_DECODE' } as MediaError;
    audioEl.dispatch('error');

    expect(usePlaybackStore.getState().backend).toBe('live');
    await Promise.resolve();
    expect(live.loadAndPlayPiece).toHaveBeenCalledWith(
      'chopin_op9_2',
      expect.objectContaining({
        promoteReason: 'error',
        useCachedPerformanceMidi: false,
      }),
    );
  });

  it('syncs external OS pause on cached <audio> and releases MediaSession on capture/Stand entry', () => {
    usePlaybackStore.getState().playPiece('bach_wtc1_prelude1', {
      queue: buildFeaturedPicksQueue(),
    });
    audioEl.currentTime = 27;

    // External OS pause (e.g. headphone unplug)
    audioEl.pause();
    expect(usePlaybackStore.getState().playing).toBe(false);
    expect(mediaSession.getState().playbackState).toBe('paused');

    // Resume then enter Identify / Stand
    usePlaybackStore.getState().play();
    const notice = usePlaybackStore.getState().pauseAndReleaseForCapture();
    expect(notice).not.toBeNull();
    expect(notice?.scoreId).toBe('bach_wtc1_prelude1');
    expect(notice?.time).toBeCloseTo(27, 2);
    expect(usePlaybackStore.getState().playing).toBe(false);
    expect(audioEl.paused).toBe(true);
    expect(mediaSession.getState().owner).toBeNull();
    expect(mediaSession.getState().playbackState).toBe('none');
  });

  it('steps shuffle queues deterministically without immediate repeat on wrap', () => {
    const ids = ['a', 'b', 'c', 'd'];
    const order = ['b', 'd', 'a', 'c'];
    expect(stepQueueTrack(ids, 'b', 1, 'shuffle', { shuffleOrder: order })).toEqual({
      nextId: 'd',
      shuffleOrder: order,
    });
    for (let i = 0; i < 15; i++) {
      const wrapped = stepQueueTrack(ids, 'c', 1, 'shuffle', { shuffleOrder: order });
      expect(wrapped.nextId).not.toBe('c');
      expect(wrapped.shuffleOrder).toHaveLength(4);
    }
  });

  it('guards updateActivePieceMeta and setQueue against redundant object-churn notifications', () => {
    const queue = {
      albumId: 'chopin-nocturnes-op-9',
      playlistTitle: 'Chopin Nocturnes Op. 9',
      ids: ['chopin_op9_1', 'chopin_op9_2'],
      tracks: [
        { id: 'chopin_op9_1', title: 'No. 1' },
        { id: 'chopin_op9_2', title: 'No. 2' },
      ],
      continuous: true,
    };
    usePlaybackStore.getState().playPiece('chopin_op9_2', { queue });

    const listener = vi.fn();
    const unsub = usePlaybackStore.subscribe(listener);
    try {
      const cur = usePlaybackStore.getState().activePiece!;
      usePlaybackStore.getState().updateActivePieceMeta({ title: cur.title, artist: cur.artist });
      usePlaybackStore.getState().setQueue({
        ...queue,
        ids: [...queue.ids],
        tracks: queue.tracks.map((tr) => ({ ...tr })),
      });
      expect(listener).not.toHaveBeenCalled();

      // Actual change still notifies
      usePlaybackStore.getState().updateActivePieceMeta({ albumTitle: 'Op. 9 Complete' });
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      unsub();
    }
  });

  it('starts cached <audio> before switching MediaSession transport from webaudio to media-element', () => {
    usePlaybackStore.getState().playPiece('chopin_op9_1');
    expect(usePlaybackStore.getState().backend).toBe('live');

    const callOrder: string[] = [];
    const origPlay = audioEl.play.bind(audioEl);
    audioEl.play = () => {
      callOrder.push('cachedAudio.play');
      return origPlay();
    };
    const transportSpy = vi.spyOn(mediaSession, 'setTransport').mockImplementation((owner, t) => {
      callOrder.push(`mediaSession.setTransport:${t}`);
      return Object.getPrototypeOf(mediaSession).setTransport?.call(mediaSession, owner, t);
    });

    usePlaybackStore.getState().playPiece('chopin_op9_2');
    expect(callOrder.indexOf('cachedAudio.play')).toBeGreaterThanOrEqual(0);
    expect(callOrder.indexOf('mediaSession.setTransport:media-element')).toBeGreaterThan(
      callOrder.indexOf('cachedAudio.play'),
    );
    transportSpy.mockRestore();
  });

  it('aborts stalled live starts after 30 seconds, sets failed state with timeout message, and logs timeout metric', async () => {
    await loadLocale('en');
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('fetch', fetchMock);
    setLocale('en');

    try {
      usePlaybackStore.getState().playPiece('chopin_op9_1', {
        meta: { title: 'Nocturne in B-flat minor', artist: 'Chopin' },
      });

      expect(usePlaybackStore.getState().playing).toBe(true);
      expect(usePlaybackStore.getState().waiting).toBe(true);
      expect(usePlaybackStore.getState().startupPhase).toBe('score');

      vi.advanceTimersByTime(30000);

      const st = usePlaybackStore.getState();
      expect(live.cancelPendingLoad).toHaveBeenCalledTimes(1);
      expect(st.playing).toBe(false);
      expect(st.waiting).toBe(false);
      expect(st.failed).toBe(true);
      expect(st.startupPhase).toBe('failed');
      expect(st.errorMsg).toBe('Loading timed out. Check your connection and try again.');
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/playback',
        expect.objectContaining({
          headers: { 'X-Opuslin-Playback': 'score/timeout' },
        }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('transitions play() and retry() to failed state when live.retryTimbre() finishes unready or rejects', async () => {
    live.setReady(false);
    live.retryTimbre.mockImplementation(async () => {
      // Simulates soundfont download failure where pianoPlayer remains unready.
    });
    usePlaybackStore.getState().syncActiveSession({
      piece: {
        scoreId: 'chopin_op9_1',
        title: 'Nocturne in B-flat minor',
        artist: 'Chopin',
        href: '/editor/chopin_op9_1',
        source: 'catalog',
      },
      backend: 'live',
      playing: false,
      waiting: false,
    });

    usePlaybackStore.getState().play();
    expect(usePlaybackStore.getState().waiting).toBe(true);
    expect(usePlaybackStore.getState().startupPhase).toBe('soundfont');

    await Promise.resolve();
    await Promise.resolve();

    let st = usePlaybackStore.getState();
    expect(st.playing).toBe(false);
    expect(st.waiting).toBe(false);
    expect(st.failed).toBe(true);
    expect(st.startupPhase).toBe('failed');
    expect(live.play).not.toHaveBeenCalled();

    // Also handle rejected retryTimbre() in retry()
    live.retryTimbre.mockRejectedValueOnce(new Error('network error'));
    usePlaybackStore.getState().retry();
    await Promise.resolve();
    await Promise.resolve();

    st = usePlaybackStore.getState();
    expect(st.playing).toBe(false);
    expect(st.waiting).toBe(false);
    expect(st.failed).toBe(true);
    expect(st.startupPhase).toBe('failed');
  });

  it('does not emit a paused-audio notice from pauseAndReleaseForCapture() when waiting or failed', () => {
    usePlaybackStore.getState().playPiece('chopin_op9_1', {
      meta: { title: 'Nocturne in B-flat minor', artist: 'Chopin' },
    });
    expect(usePlaybackStore.getState().waiting).toBe(true);
    expect(usePlaybackStore.getState().pauseAndReleaseForCapture()).toBeNull();

    usePlaybackStore.setState({
      playing: true,
      waiting: false,
      failed: true,
      startupPhase: 'failed',
    });
    expect(usePlaybackStore.getState().pauseAndReleaseForCapture()).toBeNull();
  });

  it('waits for in-flight timbre load on live play() and starts playback once ready or reports failure cleanly', async () => {
    let resolveLoad!: () => void;
    let ready = false;
    const playSpy = vi.fn();
    const retryTimbre = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveLoad = resolve;
        }),
    );
    registerLivePlaybackAdapter({
      ...live,
      isReady: () => ready,
      isLoading: () => !ready,
      play: playSpy,
      retryTimbre,
    });

    usePlaybackStore.getState().syncActiveSession({
      piece: {
        scoreId: 'chopin_op9_1',
        title: 'Nocturne Op. 9 No. 1',
        artist: 'Chopin',
        href: '/editor/chopin_op9_1',
        source: 'catalog',
      },
      backend: 'live',
      duration: 180,
      playing: false,
      waiting: false,
    });

    // User clicks Play while SoundFont is still loading on cold cache
    usePlaybackStore.getState().play();
    expect(usePlaybackStore.getState().playing).toBe(true);
    expect(usePlaybackStore.getState().waiting).toBe(true);
    expect(retryTimbre).toHaveBeenCalledTimes(1);
    expect(playSpy).not.toHaveBeenCalled();

    // Timbre finishes loading -> playback starts immediately
    ready = true;
    resolveLoad();
    await Promise.resolve();
    await Promise.resolve();
    expect(playSpy).toHaveBeenCalledTimes(1);

    // If timbre fails to become ready, playbackStore must clear playing and set failed=true
    ready = false;
    playSpy.mockClear();
    usePlaybackStore.setState({ playing: false, waiting: false, failed: false });
    usePlaybackStore.getState().play();
    resolveLoad();
    await Promise.resolve();
    await Promise.resolve();
    expect(playSpy).not.toHaveBeenCalled();
    expect(usePlaybackStore.getState().playing).toBe(false);
    expect(usePlaybackStore.getState().waiting).toBe(false);
    expect(usePlaybackStore.getState().failed).toBe(true);
  });
});

describe('unified listeningHistory migration & persistence', () => {
  beforeEach(() => {
    installBrowserEnv();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('migrates legacy pianora.lastPiece and opuslin.listening.v1 into unified recent history', () => {
    localStorage.setItem(
      'pianora.lastPiece',
      JSON.stringify({ id: 'beethoven_fur_elise', title: '致爱丽丝' }),
    );
    localStorage.setItem('pianora.position.beethoven_fur_elise', '48.5');
    saveRecent([{ index: 2, time: 33 }]);

    const recent = readUnifiedRecent();
    expect(recent).toHaveLength(2);
    expect(recent[0].scoreId).toBe('beethoven_fur_elise');
    expect(recent[0].time).toBe(48.5);
    expect(recent[1].scoreId).toBe('chopin_op9_2');
    expect(recent[1].time).toBe(33);

    const updated = recordRecentPosition(
      { scoreId: 'chopin_op9_2', title: '降 E 大调夜曲', time: 64, duration: 211 },
      recent,
    );
    expect(updated[0].scoreId).toBe('chopin_op9_2');
    expect(updated[0].time).toBe(64);

    const finished = recordRecentPosition(
      { scoreId: 'chopin_op9_2', title: '降 E 大调夜曲', time: 211, duration: 211 },
      updated,
    );
    expect(finished.some((r) => r.scoreId === 'chopin_op9_2')).toBe(false);

    expect(clearUnifiedRecent()).toEqual([]);
    expect(readUnifiedRecent()).toEqual([]);
  });
});
