import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUDIO_PREFS_KEY,
  DEFAULT_HALL_ID,
  DEFAULT_RAW_AUDIO_PREFS,
  DEFAULT_RESONANCE_AMOUNT,
  DEFAULT_REVERB_WET,
  DEFAULT_RUBATO_CFG,
  DEFAULT_RUBATO_STYLE_ID,
  DEFAULT_TIMBRE_ID,
  readRawAudioPrefs,
} from '@/engine/audioDefaults';
import { mediaSession } from '@/engine/mediaSession';
import {
  DEFAULT_TIMBRE_ID as PIANO_DEFAULT_TIMBRE_ID,
  StudioGrandPianoPlayer,
  type PianoPlaybackSnapshot,
} from '@/engine/pianoAudio';
import { playbackContext, unlockPlayback } from '@/engine/playbackContext';
import type { SimpleNote } from '@/engine/arpeggio';

type FakeAudioContextState = AudioContextState | 'interrupted';

interface MockBufferSource {
  buffer: AudioBuffer | null;
  playbackRate: { value: number };
  onended: (() => void) | null;
  startedAt: number | null;
  stoppedAt: number | null;
  disconnected: boolean;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}

interface MockGainNode {
  gain: {
    value: number;
    setValueAtTime: ReturnType<typeof vi.fn>;
    linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    setTargetAtTime: ReturnType<typeof vi.fn>;
    cancelScheduledValues: ReturnType<typeof vi.fn>;
  };
  disconnected: boolean;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

class MockAudioContext {
  state: FakeAudioContextState;
  currentTime = 0;
  sampleRate = 48000;
  baseLatency = 0.01;
  outputLatency = 0.02;
  destination = {};
  createdSources: MockBufferSource[] = [];
  createdGains: MockGainNode[] = [];
  private listeners = new Map<string, Set<() => void>>();

  resumeBehavior: 'running' | 'stay-interrupted' | 'stay-suspended' | 'reject' = 'running';

  resume = vi.fn(async () => {
    if (this.resumeBehavior === 'reject') {
      throw new Error('AudioContext resume blocked');
    }
    if (this.resumeBehavior === 'stay-interrupted') {
      this.state = 'interrupted';
      return;
    }
    if (this.resumeBehavior === 'stay-suspended') {
      this.state = 'suspended';
      return;
    }
    if (this.state !== 'closed') {
      this.state = 'running';
    }
  });

  suspend = vi.fn(async () => {
    if (this.state !== 'closed') {
      this.setState('suspended');
    }
  });

  close = vi.fn(async () => {
    this.setState('closed');
  });

  constructor(initialState: FakeAudioContextState = 'running') {
    this.state = initialState;
  }

  addEventListener(type: string, listener: () => void) {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
  }

  removeEventListener(type: string, listener: () => void) {
    this.listeners.get(type)?.delete(listener);
  }

  listenerCount(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }

  setState(next: FakeAudioContextState) {
    this.state = next;
    for (const fn of [...(this.listeners.get('statechange') ?? [])]) {
      fn();
    }
  }

  createGain(): MockGainNode {
    const node: MockGainNode = {
      gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        setTargetAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
      },
      disconnected: false,
      connect: vi.fn(),
      disconnect: vi.fn(() => {
        node.disconnected = true;
      }),
    };
    this.createdGains.push(node);
    return node;
  }

  createBuffer(channels: number, length: number, sampleRate: number): AudioBuffer {
    const channelData = Array.from({ length: channels }, () => new Float32Array(length));
    return {
      numberOfChannels: channels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: (ch: number) => channelData[ch],
      copyToChannel: (src: Float32Array, ch: number) => {
        channelData[ch].set(src);
      },
    } as unknown as AudioBuffer;
  }

  createBufferSource(): MockBufferSource {
    const src: MockBufferSource = {
      buffer: null,
      playbackRate: { value: 1 },
      onended: null,
      startedAt: null,
      stoppedAt: null,
      disconnected: false,
      connect: vi.fn(),
      disconnect: vi.fn(() => {
        src.disconnected = true;
      }),
      start: vi.fn((when = 0) => {
        src.startedAt = when;
      }),
      stop: vi.fn((when = 0) => {
        src.stoppedAt = when;
      }),
    };
    this.createdSources.push(src);
    return src;
  }
}

interface MockWorkerMessage {
  type: string;
  generation?: number;
  offsetSec?: number;
  targetSongSec?: number;
  [key: string]: unknown;
}

class MockSynthWorker {
  messages: MockWorkerMessage[] = [];
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
  postMessage = vi.fn((msg: MockWorkerMessage) => {
    this.messages.push(msg);
  });
}

function createFakeDocument(initialHidden = false) {
  let hidden = initialHidden;
  const listeners = new Map<string, Set<() => void>>();
  const doc = {
    get hidden() {
      return hidden;
    },
    addEventListener(type: string, fn: () => void) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(fn);
    },
    removeEventListener(type: string, fn: () => void) {
      listeners.get(type)?.delete(fn);
    },
    setHidden(next: boolean) {
      hidden = next;
      for (const fn of [...(listeners.get('visibilitychange') ?? [])]) {
        fn();
      }
    },
    listenerCount(type: string): number {
      return listeners.get(type)?.size ?? 0;
    },
  };
  return doc;
}

function makeNotes(count: number, stepSec = 0.5, durSec = 0.4): SimpleNote[] {
  return Array.from({ length: count }, (_, i) => ({
    p: 60 + (i % 12),
    s: i * stepSec,
    d: durSec,
    v: 72,
  }));
}

function configureSf2Player(
  player: StudioGrandPianoPlayer,
  ctx: MockAudioContext,
  worker: MockSynthWorker,
  notes: SimpleNote[],
  duration: number,
) {
  const internal = player as unknown as {
    ctx: AudioContext | null;
    synthWorker: Worker | null;
    syncedHallId: string | null;
    activeEngine: 'sf2' | 'preview';
    ready: boolean;
  };
  internal.ctx = ctx as unknown as AudioContext;
  internal.synthWorker = worker as unknown as Worker;
  internal.syncedHallId = player.activeHallId;
  internal.activeEngine = 'sf2';
  internal.ready = true;
  player.setTrack(notes, duration);
}

function emitSegment(
  player: StudioGrandPianoPlayer,
  opts: {
    generation: number;
    startSongSec: number;
    endSongSec: number;
    frames?: number;
    ended?: boolean;
  },
) {
  const frames =
    opts.frames ?? Math.max(1024, Math.round((opts.endSongSec - opts.startSongSec) * 48000));
  const internal = player as unknown as {
    handleWorkerSegment: (msg: {
      generation: number;
      startSongSec: number;
      endSongSec: number;
      frames: number;
      ended?: boolean;
      left: Float32Array;
      right: Float32Array;
    }) => void;
  };
  internal.handleWorkerSegment({
    generation: opts.generation,
    startSongSec: opts.startSongSec,
    endSongSec: opts.endSongSec,
    frames,
    ended: opts.ended,
    left: new Float32Array(frames),
    right: new Float32Array(frames),
  });
}

describe('audioDefaults (zero-dep entry-safe constants & reader)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('matches pianoAudio default constants and parses/sanitizes persisted preferences', () => {
    expect(DEFAULT_TIMBRE_ID).toBe(PIANO_DEFAULT_TIMBRE_ID);
    expect(DEFAULT_HALL_ID).toBe('musikverein');
    expect(DEFAULT_REVERB_WET).toBe(0.28);
    expect(DEFAULT_RESONANCE_AMOUNT).toBe(0.55);
    expect(DEFAULT_RUBATO_STYLE_ID).toBe(0);
    expect(DEFAULT_RUBATO_CFG).toBe(1.35);
    expect(readRawAudioPrefs()).toEqual(DEFAULT_RAW_AUDIO_PREFS);

    localStorage.setItem(
      AUDIO_PREFS_KEY,
      JSON.stringify({
        activeTimbreId: 'fazioli_f308',
        activeHallId: 'la_scala',
        reverbWet: 0.42,
        resonanceAmount: 0.75,
        rubatoStyleId: 6,
        rubatoCfgScale: 1.5,
      }),
    );
    expect(readRawAudioPrefs()).toEqual({
      activeTimbreId: 'fazioli_f308',
      activeHallId: 'la_scala',
      reverbWet: 0.42,
      resonanceAmount: 0.75,
      rubatoStyleId: 6,
      rubatoCfgScale: 1.5,
    });

    // Rejects custom_* handles, invalid rubato style ids, and clamps numeric bounds
    localStorage.setItem(
      AUDIO_PREFS_KEY,
      JSON.stringify({
        activeTimbreId: 'custom_piano.sf2',
        activeHallId: '',
        reverbWet: 9,
        resonanceAmount: -2,
        rubatoStyleId: 99,
        rubatoCfgScale: 0.2,
      }),
    );
    expect(readRawAudioPrefs()).toEqual({
      activeTimbreId: DEFAULT_TIMBRE_ID,
      activeHallId: DEFAULT_HALL_ID,
      reverbWet: 0.65,
      resonanceAmount: 0,
      rubatoStyleId: DEFAULT_RUBATO_STYLE_ID,
      rubatoCfgScale: 1,
    });

    localStorage.setItem(AUDIO_PREFS_KEY, '{corrupted json');
    expect(readRawAudioPrefs()).toEqual(DEFAULT_RAW_AUDIO_PREFS);
  });
});

describe('playbackContext & unlockPlayback gesture priming', () => {
  let createdContexts: MockAudioContext[];

  beforeEach(() => {
    createdContexts = [];
    vi.stubGlobal(
      'AudioContext',
      class extends MockAudioContext {
        constructor() {
          super('suspended');
          createdContexts.push(this);
        }
      },
    );
  });

  afterEach(() => {
    for (const c of createdContexts) c.state = 'closed';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('synchronously configures audioSession, primes MediaSession keepalive, and resumes AudioContext', () => {
    const audioSession = { type: 'auto' };
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      maxTouchPoints: 5,
      audioSession,
    });
    const primeSpy = vi.spyOn(mediaSession, 'prime').mockImplementation(() => {});

    unlockPlayback();

    expect(audioSession.type).toBe('playback');
    expect(primeSpy).toHaveBeenCalledTimes(1);
    expect(createdContexts).toHaveLength(1);
    expect(createdContexts[0].resume).toHaveBeenCalledTimes(1);
  });

  it('still primes MediaSession keepalive even if AudioContext construction throws, and replaces closed contexts', () => {
    const primeSpy = vi.spyOn(mediaSession, 'prime').mockImplementation(() => {});
    vi.stubGlobal('AudioContext', function throwingAudioContext() {
      throw new Error('NotAllowedError');
    });

    expect(() => unlockPlayback()).not.toThrow();
    expect(primeSpy).toHaveBeenCalledTimes(1);

    // Restoring AudioContext allows playbackContext() to allocate a live context and replace a closed one
    const freshContexts: MockAudioContext[] = [];
    vi.stubGlobal(
      'AudioContext',
      class extends MockAudioContext {
        constructor() {
          super('running');
          freshContexts.push(this);
        }
      },
    );

    const first = playbackContext();
    expect(playbackContext()).toBe(first);
    expect(freshContexts).toHaveLength(1);

    freshContexts[0].state = 'closed';
    const second = playbackContext();
    expect(second).not.toBe(first);
    expect(freshContexts).toHaveLength(2);
    for (const c of freshContexts) c.state = 'closed';
  });
});

describe('StudioGrandPianoPlayer lifecycle notifications & seamless seek', () => {
  let player: StudioGrandPianoPlayer;
  let ctx: MockAudioContext;
  let worker: MockSynthWorker;
  let fakeDoc: ReturnType<typeof createFakeDocument>;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeDoc = createFakeDocument(false);
    vi.stubGlobal('document', fakeDoc);
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Macintosh)', maxTouchPoints: 0 });
    ctx = new MockAudioContext('running');
    worker = new MockSynthWorker();
    player = new StudioGrandPianoPlayer();
    configureSf2Player(player, ctx, worker, makeNotes(40, 0.5, 0.4), 60);
  });

  afterEach(() => {
    player.dispose();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('emits accurate play, seek (without false pause/stop), pause, track, stop, and natural end snapshots', async () => {
    const events: PianoPlaybackSnapshot[] = [];
    const unsub = player.subscribePlayback((snap) => events.push(snap));
    const primeSpy = vi.spyOn(mediaSession, 'prime').mockImplementation(() => {});

    expect(player.getDuration()).toBe(60);

    // Play primes MediaSession synchronously inside the calling gesture before awaiting
    const playPromise = player.play(0);
    expect(primeSpy).toHaveBeenCalledTimes(1);
    await playPromise;

    expect(player.isPlaying).toBe(true);
    expect(events.at(-1)).toMatchObject({
      event: 'play',
      reason: 'user',
      isPlaying: true,
      currentTime: 0,
      duration: 60,
      interrupted: false,
    });

    // Seek while playing: MUST NOT emit a spurious 'stop' or 'pause' between 'seek' and 'play'
    events.length = 0;
    player.seek(24);
    await vi.advanceTimersByTimeAsync(0);

    expect(events.map((e) => e.event)).toEqual(['seek', 'play']);
    expect(events[0]).toMatchObject({
      event: 'seek',
      isPlaying: true,
      currentTime: 24,
      duration: 60,
    });
    expect(events[1]).toMatchObject({
      event: 'play',
      isPlaying: true,
      currentTime: 24,
      duration: 60,
    });

    // Deliver segment 0 at t=24 and advance audio clock by 2.5s
    const playMsg = worker.messages.filter((m) => m.type === 'play').at(-1)!;
    emitSegment(player, {
      generation: playMsg.generation!,
      startSongSec: 24,
      endSongSec: 26,
    });
    ctx.currentTime = 2.532;
    vi.advanceTimersByTime(2500);

    // Pause captures accurate playhead and emits 'pause' (never 'stop')
    events.length = 0;
    player.pause();
    expect(player.isPlaying).toBe(false);
    expect(events).toHaveLength(1);
    expect(events[0].event).toBe('pause');
    expect(events[0].isPlaying).toBe(false);
    expect(events[0].currentTime).toBeGreaterThan(25.5);
    expect(events[0].currentTime).toBeLessThan(27);

    // Natural end via final segment src.onended emits 'end' once and triggers onEnd + onScoreEnd
    const onEnd = vi.fn();
    const onScoreEnd = vi.fn();
    player.onScoreEnd = onScoreEnd;
    await player.play(58, onEnd);
    events.length = 0;

    const endPlayMsg = worker.messages.filter((m) => m.type === 'play').at(-1)!;
    emitSegment(player, {
      generation: endPlayMsg.generation!,
      startSongSec: 58,
      endSongSec: 60,
      ended: true,
    });

    const lastSource = ctx.createdSources.at(-1)!;
    lastSource.onended?.();
    // Second firing must be a no-op (never double-fires natural end)
    lastSource.onended?.();

    expect(player.isPlaying).toBe(false);
    expect(player.getCurrentTime()).toBe(0);
    expect(events.map((e) => e.event)).toEqual(['end']);
    expect(events[0]).toMatchObject({
      event: 'end',
      reason: 'ended',
      isPlaying: false,
      currentTime: 0,
    });
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onScoreEnd).toHaveBeenCalledTimes(1);

    // Explicit stop(true) emits 'stop'
    events.length = 0;
    player.stop(true);
    expect(events.map((e) => e.event)).toEqual(['stop']);

    // Track change & hotReplaceNotes duration change emit 'track'
    events.length = 0;
    player.setTrack(makeNotes(20), 42);
    expect(player.getDuration()).toBe(42);
    expect(events.at(-1)).toMatchObject({ event: 'track', duration: 42 });

    events.length = 0;
    player.hotReplaceNotes(makeNotes(25), 48);
    expect(player.getDuration()).toBe(48);
    expect(events.at(-1)).toMatchObject({ event: 'track', duration: 48 });

    unsub();
  });
});

describe('StudioGrandPianoPlayer iOS interrupted / suspended / closed AudioContext handling', () => {
  let player: StudioGrandPianoPlayer;
  let ctx: MockAudioContext;
  let worker: MockSynthWorker;
  let fakeDoc: ReturnType<typeof createFakeDocument>;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeDoc = createFakeDocument(false);
    vi.stubGlobal('document', fakeDoc);
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      maxTouchPoints: 5,
      audioSession: { type: 'auto' },
    });
    vi.spyOn(mediaSession, 'prime').mockImplementation(() => {});
    ctx = new MockAudioContext('running');
    worker = new MockSynthWorker();
    player = new StudioGrandPianoPlayer();
    configureSf2Player(player, ctx, worker, makeNotes(60, 0.5, 0.4), 90);
  });

  afterEach(() => {
    player.dispose();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('resumes AudioContext from iOS interrupted state on play(), and never gets stuck playing if resume fails', async () => {
    ctx.state = 'interrupted';
    ctx.resumeBehavior = 'running';

    await player.play(12);
    expect(ctx.resume).toHaveBeenCalled();
    expect(player.isPlaying).toBe(true);
    expect(player.getCurrentTime()).toBe(12);

    // If OS blocks resume (active phone call leaves state === 'interrupted'), do not get stuck playing!
    player.pause();
    ctx.state = 'interrupted';
    ctx.resumeBehavior = 'stay-interrupted';

    const events: PianoPlaybackSnapshot[] = [];
    player.subscribePlayback((s) => events.push(s));

    await player.play(12);
    expect(player.isPlaying).toBe(false);
    expect(events.at(-1)).toMatchObject({
      event: 'interrupted',
      reason: 'interrupted',
      isPlaying: false,
      interrupted: true,
    });

    // If resume() rejects outright, also cleanly stays paused instead of throwing unhandled
    ctx.state = 'suspended';
    ctx.resumeBehavior = 'reject';
    events.length = 0;
    await expect(player.play(12)).resolves.toBeUndefined();
    expect(player.isPlaying).toBe(false);
    expect(events.at(-1)).toMatchObject({ event: 'interrupted', isPlaying: false });
  });

  it('pauses cleanly on iOS running -> interrupted and auto-resumes from exact offset on interrupted -> running', async () => {
    const events: PianoPlaybackSnapshot[] = [];
    player.subscribePlayback((s) => events.push(s));
    const onEnd = vi.fn();

    await player.play(10, onEnd);
    const firstPlay = worker.messages.filter((m) => m.type === 'play').at(-1)!;
    emitSegment(player, {
      generation: firstPlay.generation!,
      startSongSec: 10,
      endSongSec: 15,
    });
    ctx.currentTime = 3.032;
    vi.advanceTimersByTime(3000);
    events.length = 0;

    // Incoming phone call / Siri interrupts iOS AudioContext
    ctx.setState('interrupted');

    expect(player.isPlaying).toBe(false);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      event: 'interrupted',
      reason: 'interrupted',
      isPlaying: false,
      interrupted: true,
    });
    const savedPos = player.getCurrentTime();
    expect(savedPos).toBeGreaterThan(12.5);
    expect(savedPos).toBeLessThan(13.5);

    // Interruption ends with iOS ShouldResume (interrupted -> running) -> auto-resumes at savedPos!
    events.length = 0;
    ctx.setState('running');
    await vi.advanceTimersByTimeAsync(0);

    expect(player.isPlaying).toBe(true);
    expect(events.at(-1)).toMatchObject({
      event: 'resumed',
      reason: 'system',
      isPlaying: true,
      interrupted: false,
    });
    const resumedPlay = worker.messages.filter((m) => m.type === 'play').at(-1)!;
    expect(resumedPlay.offsetSec).toBeCloseTo(savedPos, 1);
  });

  it('stays paused when interrupted transitions to suspended (another app took focus) or user stops during interruption', async () => {
    await player.play(15);
    ctx.setState('interrupted');
    expect(player.isPlaying).toBe(false);

    // Interruption ends without ShouldResume: interrupted -> suspended
    ctx.setState('suspended');
    // Later unrelated AudioContext resume (e.g. tapping a piano key) must NOT auto-start the song
    ctx.setState('running');
    await vi.advanceTimersByTimeAsync(0);
    expect(player.isPlaying).toBe(false);

    // Also: user explicitly stopping during interruption prevents auto-resume
    await player.play(15);
    ctx.setState('interrupted');
    player.stop(false);
    ctx.setState('running');
    await vi.advanceTimersByTimeAsync(0);
    expect(player.isPlaying).toBe(false);
  });

  it('handles external suspended and closed states cleanly without spurious self-suspend interruptions', async () => {
    const events: PianoPlaybackSnapshot[] = [];
    player.subscribePlayback((s) => events.push(s));

    await player.play(8);
    events.length = 0;

    // External OS suspension while playing pauses cleanly
    ctx.setState('suspended');
    expect(player.isPlaying).toBe(false);
    expect(events.at(-1)).toMatchObject({
      event: 'interrupted',
      reason: 'suspended',
      isPlaying: false,
    });

    // Idle suspend (25s after pause) suspends context cleanly WITHOUT emitting an interruption event
    ctx.state = 'running';
    await player.play(8);
    player.pause();
    events.length = 0;

    await vi.advanceTimersByTimeAsync(25_100);
    expect(ctx.suspend).toHaveBeenCalledTimes(1);
    expect(events).toEqual([]);

    // Unexpected closed state clears stale context and lets next play() allocate a fresh one
    const replacementCtx = new MockAudioContext('running');
    vi.stubGlobal('AudioContext', function replacementAudioContext() {
      return replacementCtx;
    });
    ctx.state = 'running';
    await player.play(5);
    events.length = 0;
    ctx.setState('closed');

    expect(player.isPlaying).toBe(false);
    expect(ctx.listenerCount('statechange')).toBe(0);
    expect(events.at(-1)).toMatchObject({
      event: 'interrupted',
      reason: 'system',
      isPlaying: false,
    });

    await player.play(5);
    expect(player.isPlaying).toBe(true);
    expect(replacementCtx.listenerCount('statechange')).toBe(1);
  });
});

describe('StudioGrandPianoPlayer background / lock-screen playback resilience', () => {
  let player: StudioGrandPianoPlayer;
  let ctx: MockAudioContext;
  let worker: MockSynthWorker;
  let fakeDoc: ReturnType<typeof createFakeDocument>;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeDoc = createFakeDocument(false);
    vi.stubGlobal('document', fakeDoc);
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Macintosh)', maxTouchPoints: 0 });
    vi.spyOn(mediaSession, 'prime').mockImplementation(() => {});
    ctx = new MockAudioContext('running');
    worker = new MockSynthWorker();
    player = new StudioGrandPianoPlayer();
    configureSf2Player(player, ctx, worker, makeNotes(120, 0.5, 0.4), 120);
  });

  afterEach(() => {
    player.dispose();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('expands SF2 lookahead on screen lock, pumps via native src.onended without timers, and never idle-suspends active playback', async () => {
    await player.play(0);
    const firstPlay = worker.messages.find((m) => m.type === 'play')!;
    expect(firstPlay.targetSongSec).toBeCloseTo(6.0, 2);

    emitSegment(player, {
      generation: firstPlay.generation!,
      startSongSec: 0,
      endSongSec: 6.0,
    });

    // Screen locks / tab goes hidden: immediately pumps ahead to 18s desktop lookahead!
    fakeDoc.setHidden(true);
    const renderMsgs = worker.messages.filter((m) => m.type === 'renderUntil');
    expect(renderMsgs).toHaveLength(1);
    expect(renderMsgs[0].targetSongSec).toBeCloseTo(18.0, 1);

    // Emit next segment ending at 18s, advance playback to 4s WITHOUT relying on setInterval:
    // native audio-thread src.onended must top up lookahead back to curSong + 18s = 22s!
    emitSegment(player, {
      generation: firstPlay.generation!,
      startSongSec: 6.0,
      endSongSec: 18.0,
    });
    const seg0Source = ctx.createdSources[0];
    ctx.currentTime = 4.032;
    vi.setSystemTime(Date.now() + 4000);
    seg0Source.onended?.();

    const afterEndedRender = worker.messages.filter((m) => m.type === 'renderUntil').at(-1)!;
    expect(afterEndedRender.targetSongSec).toBeGreaterThanOrEqual(21.5);

    // Active background playback past 30s must NEVER be suspended by scheduleIdleSuspend(25000)!
    await vi.advanceTimersByTimeAsync(30_000);
    expect(ctx.suspend).not.toHaveBeenCalled();
    expect(player.isPlaying).toBe(true);

    // Returning to foreground recalibrates clock and notifies position subscribers
    const events: PianoPlaybackSnapshot[] = [];
    player.subscribePlayback((s) => events.push(s));
    fakeDoc.setHidden(false);
    expect(events.some((e) => e.event === 'position')).toBe(true);

    // Stopping while hidden cleanly stops & disconnects all pre-buffered sources and removes visibility listener
    fakeDoc.setHidden(true);
    const bufferedCount = ctx.createdSources.length;
    expect(bufferedCount).toBeGreaterThanOrEqual(2);
    player.stop(false);
    expect(fakeDoc.listenerCount('visibilitychange')).toBe(0);
    expect(worker.messages.at(-1)?.type).toBe('stop');
    await vi.advanceTimersByTimeAsync(100);
    for (const s of ctx.createdSources) {
      expect(s.disconnected).toBe(true);
    }
  });

  it('uses compact hidden lookahead (15s) on touch devices when starting playback while already locked', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      maxTouchPoints: 5,
    });
    fakeDoc.setHidden(true);

    await player.play(10);
    const playMsg = worker.messages.filter((m) => m.type === 'play').at(-1)!;
    expect(playMsg.targetSongSec).toBeCloseTo(25.0, 2);
  });

  it('expands Engine A (preview bank) lookahead on hidden and drives continuation via src.onended', async () => {
    const previewNotes = makeNotes(40, 0.25, 0.2); // 10 seconds of notes
    const previewCtx = new MockAudioContext('running');
    const dryBus = previewCtx.createGain();
    const previewOutput = previewCtx.createGain();
    const sampleBuf = previewCtx.createBuffer(2, 48000, 48000);
    const previewPlayer = new StudioGrandPianoPlayer();

    const internal = previewPlayer as unknown as {
      ctx: AudioContext | null;
      dryBus: GainNode | null;
      hallConvolver: ConvolverNode | null;
      previewOutput: GainNode | null;
      previewConnected: boolean;
      preview: Array<{
        min: number;
        max: number;
        root: number;
        offset: number;
        buffer: AudioBuffer;
      }>;
      activeEngine: 'sf2' | 'preview';
      ready: boolean;
    };
    internal.ctx = previewCtx as unknown as AudioContext;
    internal.dryBus = dryBus as unknown as GainNode;
    internal.hallConvolver = {} as ConvolverNode;
    internal.previewOutput = previewOutput as unknown as GainNode;
    internal.previewConnected = true;
    internal.preview = [{ min: 21, max: 108, root: 60, offset: 0, buffer: sampleBuf }];
    internal.activeEngine = 'preview';
    internal.ready = true;
    previewPlayer.setTrack(previewNotes, 10);

    // Visible start: schedules only within 0.65s lookahead (~3 notes: t=0, 0.25, 0.50)
    await previewPlayer.play(0);
    const visibleScheduled = previewCtx.createdSources.length;
    expect(visibleScheduled).toBeGreaterThanOrEqual(3);
    expect(visibleScheduled).toBeLessThanOrEqual(4);

    // Screen locks / tab hides: immediately expands lookahead to 4.0s (~17 notes)!
    fakeDoc.setHidden(true);
    const hiddenScheduled = previewCtx.createdSources.length;
    expect(hiddenScheduled).toBeGreaterThanOrEqual(16);

    // Advance time to t=2.2s (within 2.4s of 4.0s horizon) WITHOUT setInterval:
    // a finishing preview note's src.onended must automatically top up the next batch!
    previewCtx.currentTime = 2.215;
    const countBeforeOnEnded = previewCtx.createdSources.length;
    previewCtx.createdSources[0].onended?.();
    expect(previewCtx.createdSources.length).toBeGreaterThan(countBeforeOnEnded);

    previewPlayer.dispose();
    expect(fakeDoc.listenerCount('visibilitychange')).toBe(0);
  });

  it('prevents idle AudioContext suspension while holdAudioContextAwake is held and resumes idle suspend after release', () => {
    vi.useFakeTimers();
    const ctx = new MockAudioContext('running');
    const player = new StudioGrandPianoPlayer();
    (player as unknown as { ctx: AudioContext | null }).ctx = ctx as unknown as AudioContext;

    const release = player.holdAudioContextAwake();
    player.audioContext();
    vi.advanceTimersByTime(60_000);
    expect(ctx.suspend).not.toHaveBeenCalled();
    expect(ctx.state).toBe('running');

    release();
    vi.advanceTimersByTime(24_999);
    expect(ctx.suspend).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(ctx.suspend).toHaveBeenCalledTimes(1);
    expect(ctx.state).toBe('suspended');

    player.dispose();
    vi.useRealTimers();
  });
});
