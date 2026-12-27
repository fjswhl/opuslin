import { describe, expect, it, vi } from 'vitest';
import {
  createMediaSessionController,
  createSilentWavBuffer,
  DEFAULT_MEDIA_ARTWORK_URLS,
  resolveMediaArtwork,
  type KeepaliveAudioEvent,
  type KeepaliveAudioLike,
  type MediaSessionLike,
} from '../../src/engine/mediaSession';

interface FakeAudioOptions {
  asyncEvents?: boolean;
  playMode?: 'resolve' | 'reject' | 'deferred' | 'sync';
}

interface Deferred {
  promise: Promise<void>;
  resolve: () => void;
  reject: (err?: unknown) => void;
}

function makeDeferred(): Deferred {
  let resolve!: () => void;
  let reject!: (err?: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

class FakeKeepaliveAudio implements KeepaliveAudioLike {
  src = '';
  loop = false;
  muted = false;
  volume = 1;
  preload = '';
  currentTime = 0;
  paused = true;
  playsInline?: boolean;
  controls?: boolean;
  tabIndex?: number;
  parentNode: unknown = null;
  attributes = new Map<string, string>();
  playCalls = 0;
  pauseCalls = 0;
  loadCalls = 0;
  removed = false;
  playMode: NonNullable<FakeAudioOptions['playMode']>;
  asyncEvents: boolean;
  pendingPlays: Deferred[] = [];
  private listeners = new Map<KeepaliveAudioEvent, Set<() => void>>();
  queuedEvents: KeepaliveAudioEvent[] = [];

  constructor(opts: FakeAudioOptions = {}) {
    this.playMode = opts.playMode ?? 'resolve';
    this.asyncEvents = opts.asyncEvents ?? false;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  addEventListener(type: KeepaliveAudioEvent, listener: () => void): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
  }

  removeEventListener(type: KeepaliveAudioEvent, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  listenerCount(type: KeepaliveAudioEvent): number {
    return this.listeners.get(type)?.size ?? 0;
  }

  dispatch(type: KeepaliveAudioEvent): void {
    for (const fn of [...(this.listeners.get(type) ?? [])]) {
      fn();
    }
  }

  flushQueuedEvents(): void {
    const queue = this.queuedEvents.splice(0);
    for (const type of queue) this.dispatch(type);
  }

  private emit(type: KeepaliveAudioEvent): void {
    if (this.asyncEvents) this.queuedEvents.push(type);
    else this.dispatch(type);
  }

  play(): Promise<void> | void {
    this.playCalls++;
    if (this.playMode === 'reject') {
      return Promise.reject(new Error('NotAllowedError'));
    }
    this.paused = false;
    this.emit('play');
    if (this.playMode === 'sync') return undefined;
    if (this.playMode === 'deferred') {
      const d = makeDeferred();
      this.pendingPlays.push(d);
      return d.promise;
    }
    return Promise.resolve();
  }

  pause(): void {
    this.pauseCalls++;
    if (!this.paused) {
      this.paused = true;
      this.emit('pause');
    }
  }

  load(): void {
    this.loadCalls++;
  }

  remove(): void {
    this.removed = true;
    this.parentNode = null;
  }

  /** Simulate OS-initiated pause (headphone unplug, incoming call, audio focus loss). */
  simulateExternalPause(): void {
    this.paused = true;
    this.dispatch('pause');
  }

  /** Simulate OS-initiated play/resume directly on the keepalive element. */
  simulateExternalPlay(): void {
    this.paused = false;
    this.dispatch('play');
  }
}

class FakeMediaMetadata {
  title: string;
  artist: string;
  album: string;
  artwork: MediaImage[];

  constructor(init: MediaMetadataInit = {}) {
    this.title = init.title ?? '';
    this.artist = init.artist ?? '';
    this.album = init.album ?? '';
    this.artwork = init.artwork ? [...init.artwork] : [];
  }
}

function createHarness(
  opts: {
    audioOpts?: FakeAudioOptions;
    unsupportedActions?: MediaSessionAction[];
    positionThrottleMs?: number;
    withAudioSession?: boolean;
    withDocumentBody?: boolean;
    baseUrl?: string;
  } = {},
) {
  let currentTimeMs = 1000;
  let audioEl: FakeKeepaliveAudio | null = null;
  const createdUrls: string[] = [];
  const revokedUrls: string[] = [];
  const createdBlobs: Blob[] = [];
  const metadataAssignments: Array<MediaMetadata | null> = [];
  const playbackStateAssignments: MediaSessionPlaybackState[] = [];
  const actionHandlers = new Map<MediaSessionAction, MediaSessionActionHandler | null>();
  const setActionCalls: Array<{
    action: MediaSessionAction;
    handler: MediaSessionActionHandler | null;
  }> = [];
  const positionCalls: Array<MediaPositionState | undefined> = [];
  const appendedNodes: unknown[] = [];
  const unsupported = new Set(opts.unsupportedActions ?? []);

  let metadataValue: MediaMetadata | null = null;
  let playbackStateValue: MediaSessionPlaybackState = 'none';

  const mediaSessionMock: MediaSessionLike = {
    get metadata() {
      return metadataValue;
    },
    set metadata(value) {
      metadataValue = value;
      metadataAssignments.push(value);
    },
    get playbackState() {
      return playbackStateValue;
    },
    set playbackState(value) {
      playbackStateValue = value;
      playbackStateAssignments.push(value);
    },
    setActionHandler(action, handler) {
      if (unsupported.has(action)) throw new TypeError(`Unsupported action: ${action}`);
      actionHandlers.set(action, handler);
      setActionCalls.push({ action, handler });
    },
    setPositionState(state) {
      positionCalls.push(state ? { ...state } : undefined);
    },
  };

  const audioSession = opts.withAudioSession === false ? undefined : { type: 'auto' };
  const docBody =
    opts.withDocumentBody === false
      ? null
      : {
          appendChild(node: unknown) {
            appendedNodes.push(node);
            if (node && typeof node === 'object') {
              (node as { parentNode?: unknown }).parentNode = docBody;
            }
            return node;
          },
        };

  const controller = createMediaSessionController({
    navigator: { mediaSession: mediaSessionMock, audioSession },
    document: { body: docBody },
    MediaMetadata: FakeMediaMetadata as unknown as typeof MediaMetadata,
    createAudioElement: () => {
      audioEl = new FakeKeepaliveAudio(opts.audioOpts);
      return audioEl;
    },
    createObjectURL: (blob) => {
      createdBlobs.push(blob);
      const url = `blob:opuslin-silent-${createdUrls.length + 1}`;
      createdUrls.push(url);
      return url;
    },
    revokeObjectURL: (url) => {
      revokedUrls.push(url);
    },
    now: () => currentTimeMs,
    baseUrl: () => opts.baseUrl ?? 'https://opuslin.uk/albums/chopin-nocturnes',
    positionThrottleMs: opts.positionThrottleMs ?? 1000,
  });

  return {
    controller,
    mediaSessionMock,
    audioSession,
    getAudio: () => audioEl,
    createdUrls,
    revokedUrls,
    createdBlobs,
    metadataAssignments,
    playbackStateAssignments,
    actionHandlers,
    setActionCalls,
    positionCalls,
    appendedNodes,
    advanceTime: (ms: number) => {
      currentTimeMs += ms;
    },
    setTime: (ms: number) => {
      currentTimeMs = ms;
    },
  };
}

function readAscii(view: DataView, offset: number, len: number): string {
  let s = '';
  for (let i = 0; i < len; i++) s += String.fromCharCode(view.getUint8(offset + i));
  return s;
}

describe('createSilentWavBuffer', () => {
  it('generates a valid 15s 22050Hz mono 16-bit pure-zero PCM WAV buffer by default', () => {
    const buf = createSilentWavBuffer();
    const view = new DataView(buf);
    const expectedFrames = 15 * 22050;
    const expectedDataSize = expectedFrames * 2;

    expect(buf.byteLength).toBe(44 + expectedDataSize);
    expect(readAscii(view, 0, 4)).toBe('RIFF');
    expect(view.getUint32(4, true)).toBe(36 + expectedDataSize);
    expect(readAscii(view, 8, 4)).toBe('WAVE');
    expect(readAscii(view, 12, 4)).toBe('fmt ');
    expect(view.getUint32(16, true)).toBe(16);
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(22050);
    expect(view.getUint32(28, true)).toBe(44100); // byteRate
    expect(view.getUint16(32, true)).toBe(2); // blockAlign
    expect(view.getUint16(34, true)).toBe(16); // bitsPerSample
    expect(readAscii(view, 36, 4)).toBe('data');
    expect(view.getUint32(40, true)).toBe(expectedDataSize);

    // Every PCM sample byte must be exact zero (bit-transparent silence)
    const pcm = new Uint8Array(buf, 44);
    let nonZero = 0;
    for (let i = 0; i < pcm.length; i++) {
      if (pcm[i] !== 0) nonZero++;
    }
    expect(nonZero).toBe(0);
  });

  it('supports custom duration/sampleRate and falls back safely on invalid values', () => {
    const custom = createSilentWavBuffer(10, 44100);
    expect(custom.byteLength).toBe(44 + 10 * 44100 * 2);

    const fallback = createSilentWavBuffer(-5, Number.NaN);
    expect(fallback.byteLength).toBe(44 + 15 * 22050 * 2);
  });
});

describe('resolveMediaArtwork', () => {
  const base = 'https://opuslin.uk/albums/chopin';

  it('falls back to Opuslin PNG icons with absolute URLs when artwork is omitted or empty', () => {
    const resolved = resolveMediaArtwork(undefined, base);
    expect(resolved).toEqual(
      DEFAULT_MEDIA_ARTWORK_URLS.map((icon) => ({
        src: `https://opuslin.uk${icon.src}`,
        sizes: icon.sizes,
        type: icon.type,
      })),
    );
  });

  it('resolves relative URLs, infers MIME types, preserves absolute/data/blob URLs, and filters out SVG', () => {
    const resolved = resolveMediaArtwork(
      [
        '/social/chopin_op9_2.jpg',
        { src: 'https://cdn.example/cover.webp', sizes: '512x512' },
        'data:image/png;base64,AAAA',
        '/icons/opuslin.svg',
        'data:image/svg+xml;utf8,<svg/>',
        { src: '/icons/custom.png', type: 'image/svg+xml' },
      ],
      base,
    );
    expect(resolved).toEqual([
      { src: 'https://opuslin.uk/social/chopin_op9_2.jpg', type: 'image/jpeg' },
      { src: 'https://cdn.example/cover.webp', sizes: '512x512', type: 'image/webp' },
      { src: 'data:image/png;base64,AAAA', type: 'image/png' },
    ]);

    // SVG-only input falls back cleanly to raster PNG defaults
    const svgOnly = resolveMediaArtwork(
      ['/icons/opuslin.svg', 'data:image/svg+xml;utf8,<svg/>'],
      base,
    );
    expect(svgOnly).toHaveLength(2);
    expect(svgOnly[0].type).toBe('image/png');
    expect(svgOnly[1].src).toBe('https://opuslin.uk/icons/opuslin-512.png');
  });
});

describe('UnifiedMediaSessionController', () => {
  it('lazily creates and configures the keepalive audio element only for webaudio or prime()', () => {
    const h = createHarness();

    // Media-element transport never allocates a keepalive element or Blob URL
    h.controller.activate({
      owner: 'playback',
      transport: 'media-element',
      metadata: { title: 'Prelude in C Major', artist: 'J. S. Bach' },
      playbackState: 'playing',
    });
    expect(h.getAudio()).toBeNull();
    expect(h.createdUrls).toHaveLength(0);
    expect(h.mediaSessionMock.metadata?.title).toBe('Prelude in C Major');
    expect(h.mediaSessionMock.metadata?.album).toBe('Opuslin');
    expect(h.mediaSessionMock.playbackState).toBe('playing');

    // Switching to webaudio lazily creates the keepalive element with full cross-platform attributes
    h.controller.setTransport('playback', 'webaudio');
    const el = h.getAudio()!;
    expect(el).not.toBeNull();
    expect(el.loop).toBe(true);
    expect(el.muted).toBe(false);
    expect(el.volume).toBe(1);
    expect(el.preload).toBe('auto');
    expect(el.playsInline).toBe(true);
    expect(el.controls).toBe(false);
    expect(el.tabIndex).toBe(-1);
    expect(el.attributes.get('playsinline')).toBe('');
    expect(el.attributes.get('webkit-playsinline')).toBe('');
    expect(el.attributes.get('aria-hidden')).toBe('true');
    expect(el.attributes.get('tabindex')).toBe('-1');
    expect(el.attributes.get('data-media-session-keepalive')).toBe('true');
    expect(el.src).toBe('blob:opuslin-silent-1');
    expect(h.appendedNodes).toEqual([el]);
    expect(h.audioSession?.type).toBe('playback');
    expect(el.paused).toBe(false);
    expect(h.controller.getState().keepaliveActive).toBe(true);
  });

  it('primes keepalive synchronously inside a user gesture and pauses back if not wanted', async () => {
    const onPlay = vi.fn();
    const onPause = vi.fn();
    const h = createHarness({ audioOpts: { asyncEvents: true, playMode: 'deferred' } });

    h.controller.prime();
    const el = h.getAudio()!;
    expect(el.playCalls).toBe(1);
    expect(el.paused).toBe(false);
    expect(h.controller.getState().keepalivePrimed).toBe(false);

    // Resolve play promise -> should mark primed and pause back cleanly
    el.pendingPlays[0].resolve();
    await Promise.resolve();
    await Promise.resolve();
    el.flushQueuedEvents();

    expect(el.paused).toBe(true);
    expect(el.currentTime).toBe(0);
    expect(h.controller.getState().keepalivePrimed).toBe(true);
    expect(onPlay).not.toHaveBeenCalled();
    expect(onPause).not.toHaveBeenCalled();

    // Subsequent prime() is a no-op once unlocked
    h.controller.prime();
    expect(el.playCalls).toBe(1);
  });

  it('does not pause keepalive if playback starts while prime() is still in flight', async () => {
    const h = createHarness({ audioOpts: { playMode: 'deferred' } });

    h.controller.prime();
    const el = h.getAudio()!;
    expect(el.playCalls).toBe(1);

    // Web Audio starts playing BEFORE prime() resolves
    h.controller.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: 'Clair de lune', artist: 'Claude Debussy' },
      playbackState: 'playing',
    });

    el.pendingPlays[0].resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(el.paused).toBe(false);
    expect(el.pauseCalls).toBe(0);
    expect(h.controller.getState().keepaliveActive).toBe(true);
  });

  it('allows retry on next gesture when prime() is rejected by autoplay policy', async () => {
    const h = createHarness({ audioOpts: { playMode: 'reject' } });

    h.controller.prime();
    await Promise.resolve();
    await Promise.resolve();
    expect(h.controller.getState().keepalivePrimed).toBe(false);

    // Next user gesture succeeds
    const el = h.getAudio()!;
    el.playMode = 'resolve';
    h.controller.prime();
    await Promise.resolve();
    await Promise.resolve();
    expect(h.controller.getState().keepalivePrimed).toBe(true);
    expect(el.paused).toBe(true);
  });

  it('switches seamlessly between media-element and webaudio mid-session without dropping OS metadata or triggering onPause', () => {
    const onPause = vi.fn();
    const onPlay = vi.fn();
    const h = createHarness({ audioOpts: { asyncEvents: true } });

    h.controller.activate({
      owner: 'playback',
      transport: 'media-element',
      metadata: { title: 'Nocturne Op. 9 No. 2', artist: 'F. Chopin' },
      playbackState: 'playing',
      position: { duration: 255, position: 42 },
      handlers: { onPlay, onPause },
    });

    const initialMetaCount = h.metadataAssignments.length;
    expect(initialMetaCount).toBe(1);
    expect(h.mediaSessionMock.playbackState).toBe('playing');

    // Cache hit -> user transposes -> switch to webaudio in-place
    h.controller.setTransport('playback', 'webaudio');
    const el = h.getAudio()!;
    el.flushQueuedEvents();

    expect(h.metadataAssignments.length).toBe(initialMetaCount); // zero metadata churn/clear
    expect(h.mediaSessionMock.metadata?.title).toBe('Nocturne Op. 9 No. 2');
    expect(h.mediaSessionMock.playbackState).toBe('playing');
    expect(el.paused).toBe(false);
    expect(onPlay).not.toHaveBeenCalled();

    // Switch back to media-element (e.g. next track is a cache hit)
    h.controller.setTransport('playback', 'media-element');
    el.flushQueuedEvents();

    expect(h.metadataAssignments.length).toBe(initialMetaCount);
    expect(h.mediaSessionMock.metadata?.title).toBe('Nocturne Op. 9 No. 2');
    expect(h.mediaSessionMock.playbackState).toBe('playing');
    expect(el.paused).toBe(true);
    expect(onPause).not.toHaveBeenCalled();
  });

  it('deduplicates identical MediaMetadata assignments and updates when locale/title changes', () => {
    const h = createHarness();
    h.controller.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: '月光', artist: '德彪西', album: '贝加马斯克组曲' },
      playbackState: 'paused',
    });
    expect(h.metadataAssignments).toHaveLength(1);

    // Same metadata -> no redundant MediaMetadata allocation
    h.controller.updateMetadata('playback', {
      title: '月光',
      artist: '德彪西',
      album: '贝加马斯克组曲',
    });
    expect(h.metadataAssignments).toHaveLength(1);

    // Locale switch -> updates immediately
    h.controller.updateMetadata('playback', {
      title: 'Clair de lune',
      artist: 'Claude Debussy',
      album: 'Suite bergamasque',
    });
    expect(h.metadataAssignments).toHaveLength(2);
    expect(h.mediaSessionMock.metadata?.title).toBe('Clair de lune');
    expect(h.mediaSessionMock.metadata?.album).toBe('Suite bergamasque');
  });

  it('protects active owner from stale updates and stale release closures', () => {
    const h = createHarness();
    const releaseA1 = h.controller.activate({
      owner: 'editor',
      transport: 'webaudio',
      metadata: { title: 'Piece A1', artist: 'Bach' },
      playbackState: 'playing',
    });

    // Re-activating same owner invalidates older release closure
    const releaseA2 = h.controller.activate({
      owner: 'editor',
      transport: 'webaudio',
      metadata: { title: 'Piece A2', artist: 'Bach' },
      playbackState: 'playing',
    });
    releaseA1();
    expect(h.controller.getState().owner).toBe('editor');
    expect(h.mediaSessionMock.metadata?.title).toBe('Piece A2');

    // New owner takes over seamlessly
    const releaseB = h.controller.activate({
      owner: 'studio',
      transport: 'webaudio',
      metadata: { title: 'Studio Take', artist: 'Chopin' },
      playbackState: 'playing',
    });

    // Stale editor calls and releaseA2 must all be no-ops
    h.controller.updateMetadata('editor', { title: 'Stale' });
    h.controller.setPlaybackState('editor', 'paused');
    h.controller.setPositionState('editor', { duration: 100, position: 50 }, { force: true });
    h.controller.release('editor');
    releaseA2();

    expect(h.controller.getState().owner).toBe('studio');
    expect(h.mediaSessionMock.metadata?.title).toBe('Studio Take');
    expect(h.mediaSessionMock.playbackState).toBe('playing');

    // Current owner release clears session cleanly
    releaseB();
    expect(h.controller.getState().owner).toBeNull();
    expect(h.mediaSessionMock.metadata).toBeNull();
    expect(h.mediaSessionMock.playbackState).toBe('none');
    expect(h.getAudio()!.paused).toBe(true);
  });

  it('force-releases any active owner when release() is called with no arguments (Stand/Identify/Transcribe)', async () => {
    const h = createHarness();
    h.controller.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: 'Etude', artist: 'Chopin' },
      playbackState: 'playing',
      position: { duration: 180, position: 30 },
      handlers: {
        onPlay: vi.fn(),
        onPause: vi.fn(),
        onNextTrack: vi.fn(),
      },
    });
    await Promise.resolve();

    h.controller.release();

    expect(h.controller.getState()).toEqual({
      owner: null,
      transport: null,
      playbackState: 'none',
      keepaliveActive: false,
      keepalivePrimed: true,
    });
    expect(h.mediaSessionMock.metadata).toBeNull();
    expect(h.mediaSessionMock.playbackState).toBe('none');
    expect(h.getAudio()!.paused).toBe(true);
    expect(h.actionHandlers.get('play')).toBeNull();
    expect(h.actionHandlers.get('pause')).toBeNull();
    expect(h.actionHandlers.get('nexttrack')).toBeNull();
    expect(h.positionCalls.at(-1)).toBeUndefined();
  });

  it('registers selective action handlers, clears omitted prev/next to null, and tolerates unsupported actions', () => {
    const onPlay = vi.fn();
    const onPause = vi.fn();
    const onSeekTo = vi.fn();
    const onSeekBackward = vi.fn();
    const onSeekForward = vi.fn();
    const onPreviousTrack = vi.fn();
    const onNextTrack = vi.fn();

    const h = createHarness({ unsupportedActions: ['stop'] });
    h.controller.activate({
      owner: 'playback',
      transport: 'media-element',
      metadata: { title: 'Album Track 1' },
      handlers: {
        onPlay,
        onPause,
        onStop: vi.fn(), // unsupported in harness -> should be caught cleanly
        onSeekTo,
        onSeekBackward,
        onSeekForward,
        onPreviousTrack,
        onNextTrack,
      },
    });

    expect(typeof h.actionHandlers.get('play')).toBe('function');
    expect(typeof h.actionHandlers.get('pause')).toBe('function');
    expect(typeof h.actionHandlers.get('seekto')).toBe('function');
    expect(typeof h.actionHandlers.get('seekbackward')).toBe('function');
    expect(typeof h.actionHandlers.get('seekforward')).toBe('function');
    expect(typeof h.actionHandlers.get('previoustrack')).toBe('function');
    expect(typeof h.actionHandlers.get('nexttrack')).toBe('function');

    // Invoke handlers with valid & edge-case details
    h.actionHandlers.get('seekto')!({ action: 'seekto', seekTime: 45.5, fastSeek: true });
    h.actionHandlers.get('seekto')!({ action: 'seekto', seekTime: -10 });
    h.actionHandlers.get('seekto')!({ action: 'seekto', seekTime: Number.NaN });
    expect(onSeekTo).toHaveBeenCalledTimes(2);
    expect(onSeekTo).toHaveBeenNthCalledWith(1, 45.5, true);
    expect(onSeekTo).toHaveBeenNthCalledWith(2, 0, false);

    h.actionHandlers.get('seekbackward')!({ action: 'seekbackward' });
    h.actionHandlers.get('seekbackward')!({ action: 'seekbackward', seekOffset: 15 });
    expect(onSeekBackward).toHaveBeenNthCalledWith(1, 10);
    expect(onSeekBackward).toHaveBeenNthCalledWith(2, 15);

    h.actionHandlers.get('seekforward')!({ action: 'seekforward', seekOffset: -3 });
    h.actionHandlers.get('seekforward')!({ action: 'seekforward', seekOffset: 30 });
    expect(onSeekForward).toHaveBeenNthCalledWith(1, 10);
    expect(onSeekForward).toHaveBeenNthCalledWith(2, 30);

    h.actionHandlers.get('previoustrack')!({ action: 'previoustrack' });
    h.actionHandlers.get('nexttrack')!({ action: 'nexttrack' });
    expect(onPreviousTrack).toHaveBeenCalledTimes(1);
    expect(onNextTrack).toHaveBeenCalledTimes(1);

    // Updating handlers for a standalone piece clears previoustrack/nexttrack to null
    h.controller.setHandlers('playback', { onPlay, onPause, onSeekTo });
    expect(h.actionHandlers.get('previoustrack')).toBeNull();
    expect(h.actionHandlers.get('nexttrack')).toBeNull();
    expect(h.actionHandlers.get('seekbackward')).toBeNull();
    expect(h.actionHandlers.get('seekforward')).toBeNull();
    expect(typeof h.actionHandlers.get('play')).toBe('function');
  });

  it('forwards external OS pause/resume on keepalive audio without infinite feedback loops', () => {
    const h = createHarness({ audioOpts: { asyncEvents: true } });
    const onPause = vi.fn(() => {
      // Simulate real app callback updating playbackState back to paused
      h.controller.setPlaybackState('playback', 'paused');
    });
    const onPlay = vi.fn(() => {
      h.controller.setPlaybackState('playback', 'playing');
    });

    h.controller.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: 'Gymnopédie No. 1', artist: 'Erik Satie' },
      playbackState: 'playing',
      handlers: { onPlay, onPause },
    });

    const el = h.getAudio()!;
    el.flushQueuedEvents();
    expect(onPlay).not.toHaveBeenCalled();
    expect(onPause).not.toHaveBeenCalled();

    // 1. Programmatic pause -> must NOT fire onPause
    h.controller.setPlaybackState('playback', 'paused');
    el.flushQueuedEvents();
    expect(onPause).not.toHaveBeenCalled();

    // 2. Programmatic play -> must NOT fire onPlay
    h.controller.setPlaybackState('playback', 'playing');
    el.flushQueuedEvents();
    expect(onPlay).not.toHaveBeenCalled();

    // 3. Rapid pause -> play with stale async pause event -> must NOT falsely pause
    h.controller.setPlaybackState('playback', 'paused');
    h.controller.setPlaybackState('playback', 'playing');
    el.flushQueuedEvents();
    expect(onPause).not.toHaveBeenCalled();
    expect(h.mediaSessionMock.playbackState).toBe('playing');

    // 4. Genuine external OS pause (e.g. headphone unplug / phone call)
    el.simulateExternalPause();
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(h.mediaSessionMock.playbackState).toBe('paused');
    expect(h.controller.getState().keepaliveActive).toBe(false);

    // 5. Genuine external OS resume while paused
    el.simulateExternalPlay();
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(h.mediaSessionMock.playbackState).toBe('playing');
    expect(h.controller.getState().keepaliveActive).toBe(true);
  });

  it('does not double-invoke onPause when OS triggers both mediaSession pause action and DOM pause event', () => {
    const h = createHarness();
    const onPause = vi.fn();

    h.controller.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: 'Sonata K. 545' },
      playbackState: 'playing',
      handlers: { onPause },
    });

    const el = h.getAudio()!;
    // OS invokes mediaSession pause action AND also dispatches DOM pause on keepalive
    h.actionHandlers.get('pause')!({ action: 'pause' });
    el.simulateExternalPause();

    expect(onPause).toHaveBeenCalledTimes(1);
    expect(h.mediaSessionMock.playbackState).toBe('paused');
    expect(el.paused).toBe(true);
  });

  it('unlocks keepalive synchronously on OS play action and pauses back if handler declines playback', async () => {
    const h = createHarness();
    let allowPlay = false;
    const onPlay = vi.fn(async () => {
      await Promise.resolve();
      if (allowPlay) {
        h.controller.setPlaybackState('playback', 'playing');
      }
    });

    h.controller.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: 'Prelude' },
      playbackState: 'paused',
      handlers: { onPlay },
    });

    // Keepalive is lazy until playback or gesture priming starts
    expect(h.getAudio()).toBeNull();

    // Case 1: handler declines playback -> keepalive creates & unlocks inside gesture then pauses back
    h.actionHandlers.get('play')!({ action: 'play' });
    const el = h.getAudio()!;
    expect(el.playCalls).toBe(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(el.paused).toBe(true);

    // Case 2: async handler starts playback -> keepalive stays playing seamlessly
    allowPlay = true;
    h.actionHandlers.get('play')!({ action: 'play' });
    await new Promise((r) => setTimeout(r, 0));
    expect(onPlay).toHaveBeenCalledTimes(2);
    expect(el.paused).toBe(false);
    expect(h.controller.getState().keepaliveActive).toBe(true);
  });

  it('clamps, validates, throttles setPositionState and re-syncs projected position on keepalive loop wrap', () => {
    const h = createHarness({ positionThrottleMs: 1000 });
    h.controller.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: 'Ballade No. 1', artist: 'Chopin' },
      playbackState: 'playing',
      position: { duration: 540, position: 10, playbackRate: 1 },
    });

    expect(h.positionCalls).toEqual([{ duration: 540, position: 10, playbackRate: 1 }]);

    // Routine tick within 1000ms throttle window -> skipped
    h.advanceTime(400);
    h.controller.setPositionState('playback', { duration: 540, position: 10.4 });
    expect(h.positionCalls).toHaveLength(1);

    // Tick after >= 1000ms -> pushed
    h.advanceTime(700);
    h.controller.setPositionState('playback', { duration: 540, position: 11.1 });
    expect(h.positionCalls).toHaveLength(2);
    expect(h.positionCalls[1]).toEqual({ duration: 540, position: 11.1, playbackRate: 1 });

    // Seek jump (> 0.75s drift) bypasses throttle immediately and clamps out-of-range values
    h.advanceTime(100);
    h.controller.setPositionState('playback', { duration: 540, position: 999, playbackRate: 0 });
    expect(h.positionCalls).toHaveLength(3);
    expect(h.positionCalls[2]).toEqual({ duration: 540, position: 540, playbackRate: 1 });

    // Negative position clamped to 0, negative playbackRate coerced to 1
    h.controller.setPositionState(
      'playback',
      { duration: 540, position: -5, playbackRate: -2 },
      { force: true },
    );
    expect(h.positionCalls[3]).toEqual({ duration: 540, position: 0, playbackRate: 1 });

    // Keepalive 15s loop wrap ('seeked' / 'playing') re-syncs projected real piece position
    // so Safari/Chromium never overwrite the OS scrubber with 0:00 / 0:15
    h.controller.setPositionState(
      'playback',
      { duration: 540, position: 30, playbackRate: 1 },
      { force: true },
    );
    h.advanceTime(15000);
    const el = h.getAudio()!;
    el.dispatch('seeked');
    expect(h.positionCalls.at(-1)).toEqual({ duration: 540, position: 45, playbackRate: 1 });

    // Pausing freezes cached position so resuming later doesn't jump ahead by paused duration
    h.advanceTime(5000); // played to 50s
    h.controller.setPlaybackState('playback', 'paused');
    h.advanceTime(60000); // paused for 60s
    h.controller.setPlaybackState('playback', 'playing');
    el.dispatch('playing');
    expect(h.positionCalls.at(-1)).toEqual({ duration: 540, position: 50, playbackRate: 1 });

    // Non-positive / non-finite duration clears position state cleanly without throwing
    h.controller.setPositionState('playback', { duration: 0, position: 0 });
    expect(h.positionCalls.at(-1)).toBeUndefined();
    h.controller.setPositionState(
      'playback',
      { duration: Number.NaN, position: 5 },
      { force: true },
    );
    expect(h.positionCalls.at(-1)).toBeUndefined();
  });

  it('is SSR/unsupported-browser safe and cleans up DOM/Blob/listeners on dispose()', () => {
    // 1. SSR / unsupported browser environment (no navigator, no document, no MediaMetadata)
    const ssrController = createMediaSessionController({
      navigator: {},
      document: {},
      MediaMetadata: undefined,
      createAudioElement: () => null,
    });
    expect(() => {
      ssrController.prime();
      const rel = ssrController.activate({
        owner: 'ssr',
        transport: 'webaudio',
        metadata: { title: 'SSR Piece' },
        playbackState: 'playing',
        position: { duration: 120, position: 10 },
        handlers: { onPlay: vi.fn(), onPause: vi.fn() },
      });
      ssrController.setPositionState('ssr', { duration: 120, position: 20 });
      rel();
      ssrController.dispose();
    }).not.toThrow();

    // 2. Full dispose cleanup in browser environment
    const h = createHarness();
    h.controller.activate({
      owner: 'playback',
      transport: 'webaudio',
      metadata: { title: 'Cleanup Piece' },
      playbackState: 'playing',
      handlers: { onPlay: vi.fn(), onPause: vi.fn() },
    });
    const el = h.getAudio()!;
    expect(el.listenerCount('pause')).toBe(1);
    expect(el.listenerCount('play')).toBe(1);
    expect(el.listenerCount('playing')).toBe(1);
    expect(el.listenerCount('seeked')).toBe(1);

    h.controller.dispose();

    expect(el.paused).toBe(true);
    expect(el.removed).toBe(true);
    expect(el.src).toBe('');
    expect(el.listenerCount('pause')).toBe(0);
    expect(el.listenerCount('play')).toBe(0);
    expect(el.listenerCount('playing')).toBe(0);
    expect(el.listenerCount('seeked')).toBe(0);
    expect(h.revokedUrls).toEqual(['blob:opuslin-silent-1']);
    expect(h.mediaSessionMock.metadata).toBeNull();
    expect(h.mediaSessionMock.playbackState).toBe('none');

    // Calls after dispose are safe no-ops
    h.controller.activate({
      owner: 'after-dispose',
      transport: 'webaudio',
      metadata: { title: 'Ignored' },
      playbackState: 'playing',
    });
    expect(h.controller.getState().owner).toBeNull();
  });
});
