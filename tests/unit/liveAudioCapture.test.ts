import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LinearResampler, supportsSystemAudio } from '@/engine/liveAudioCapture';
import {
  LiveFollowAudioStream,
  supportsSystemAudioFollow,
  type AudioStreamState,
} from '@/engine/scoreFollow/liveAudioStream';
import { LiveMicCapture, supportsSystemAudioCapture } from '@/engine/transcription/micCapture';

interface FakeTrack {
  kind: 'audio' | 'video';
  stop: ReturnType<typeof vi.fn>;
  addEventListener: ReturnType<typeof vi.fn>;
  triggerEnded: () => void;
}

function createFakeTrack(kind: 'audio' | 'video'): FakeTrack {
  const listeners: Array<() => void> = [];
  return {
    kind,
    stop: vi.fn(),
    addEventListener: vi.fn((ev: string, fn: () => void) => {
      if (ev === 'ended') listeners.push(fn);
    }),
    triggerEnded: () => {
      for (const fn of listeners) fn();
    },
  };
}

function createFakeStream(tracks: FakeTrack[]): MediaStream {
  return {
    getTracks: () => tracks,
    getAudioTracks: () => tracks.filter((t) => t.kind === 'audio'),
  } as unknown as MediaStream;
}

interface FakeAudioEnv {
  ctxOptions: unknown[];
  workletArgs: unknown[][];
  ctx: {
    state: string;
    sampleRate: number;
    currentTime: number;
    destination: { __dest: true };
    onstatechange: (() => void) | null;
    resume: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    audioWorklet: { addModule: ReturnType<typeof vi.fn> };
    createMediaStreamSource: ReturnType<typeof vi.fn>;
    createOscillator: ReturnType<typeof vi.fn>;
    createGain: ReturnType<typeof vi.fn>;
  };
  sourceNode: { connect: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> };
  workletNode: {
    port: { onmessage: ((e: MessageEvent<Float32Array>) => void) | null };
    disconnect: ReturnType<typeof vi.fn>;
  };
  oscGainConnections: unknown[];
  docListeners: Map<string, Set<() => void>>;
  docHidden: { value: boolean };
}

function installBrowserAudioMocks(initialState = 'running', sampleRate = 48000): FakeAudioEnv {
  const ctxOptions: unknown[] = [];
  const workletArgs: unknown[][] = [];
  const oscGainConnections: unknown[] = [];
  const destination = { __dest: true as const };

  const sourceNode = { connect: vi.fn(), disconnect: vi.fn() };
  const workletNode = {
    port: { onmessage: null as ((e: MessageEvent<Float32Array>) => void) | null },
    disconnect: vi.fn(),
  };

  const ctx = {
    state: initialState,
    sampleRate,
    currentTime: 1.0,
    destination,
    onstatechange: null as (() => void) | null,
    resume: vi.fn(async () => {
      ctx.state = 'running';
    }),
    close: vi.fn(async () => {
      ctx.state = 'closed';
    }),
    audioWorklet: { addModule: vi.fn(async () => {}) },
    createMediaStreamSource: vi.fn(() => sourceNode),
    createOscillator: vi.fn(() => ({
      type: 'sine',
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createGain: vi.fn(() => ({
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn((dest: unknown) => oscGainConnections.push(dest)),
    })),
  };

  const FakeAudioContext = vi.fn(function fakeAudioContext(opts?: unknown) {
    if (opts !== undefined) ctxOptions.push(opts);
    return ctx;
  });
  const FakeAudioWorkletNode = vi.fn(function fakeAudioWorkletNode(...args: unknown[]) {
    workletArgs.push(args);
    return workletNode;
  });
  class FakeMediaStream {
    constructor(public readonly tracks: unknown[]) {}
  }

  const docListeners = new Map<string, Set<() => void>>();
  const docHidden = { value: false };
  const fakeDocument = {
    get hidden() {
      return docHidden.value;
    },
    addEventListener: vi.fn((ev: string, fn: () => void) => {
      if (!docListeners.has(ev)) docListeners.set(ev, new Set());
      docListeners.get(ev)!.add(fn);
    }),
    removeEventListener: vi.fn((ev: string, fn: () => void) => {
      docListeners.get(ev)?.delete(fn);
    }),
  };

  vi.stubGlobal('window', {
    AudioContext: FakeAudioContext,
    setInterval: vi.fn(() => 42),
    clearInterval: vi.fn(),
  });
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('AudioWorkletNode', FakeAudioWorkletNode);
  vi.stubGlobal('MediaStream', FakeMediaStream);
  vi.stubGlobal('document', fakeDocument);

  return {
    ctxOptions,
    workletArgs,
    ctx,
    sourceNode,
    workletNode,
    oscGainConnections,
    docListeners,
    docHidden,
  };
}

describe('LinearResampler', () => {
  it('preserves exact sample continuity across block boundaries', () => {
    const srcRate = 48000;
    const targetRate = 22050;
    const total = new Float32Array(2048);
    for (let i = 0; i < total.length; i++) {
      total[i] = Math.sin((2 * Math.PI * 440 * i) / srcRate);
    }

    const wholeOut: number[] = [];
    const whole = new LinearResampler(targetRate);
    whole.process(total, srcRate, (s) => wholeOut.push(s));

    const splitOut: number[] = [];
    const split = new LinearResampler(targetRate);
    let offset = 0;
    for (const size of [128, 256, 333, 512, 819]) {
      split.process(total.subarray(offset, offset + size), srcRate, (s) => splitOut.push(s));
      offset += size;
    }

    expect(splitOut.length).toBe(wholeOut.length);
    for (let i = 0; i < wholeOut.length; i++) {
      expect(splitOut[i]).toBeCloseTo(wholeOut[i], 6);
    }
  });

  it('resets state cleanly and ignores empty blocks', () => {
    const resampler = new LinearResampler(16000);
    const first: number[] = [];
    const block = new Float32Array([0.1, 0.5, 0.9, -0.2, 0.3, 0.7]);
    resampler.process(block, 48000, (s) => first.push(s));
    resampler.process(new Float32Array(0), 48000, (s) => first.push(s));

    resampler.reset();
    const second: number[] = [];
    resampler.process(block, 48000, (s) => second.push(s));
    expect(second).toEqual(first);
  });
});

describe('supportsSystemAudio helpers', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns true on desktop with getDisplayMedia and false on mobile or missing API', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/125.0',
      mediaDevices: { getDisplayMedia: vi.fn() },
    });
    expect(supportsSystemAudio()).toBe(true);
    expect(supportsSystemAudioFollow()).toBe(true);
    expect(supportsSystemAudioCapture()).toBe(true);

    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      mediaDevices: { getDisplayMedia: vi.fn() },
    });
    expect(supportsSystemAudio()).toBe(false);
    expect(supportsSystemAudioFollow()).toBe(false);
    expect(supportsSystemAudioCapture()).toBe(false);

    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/125.0',
      mediaDevices: {},
    });
    expect(supportsSystemAudio()).toBe(false);
  });
});

describe('LiveFollowAudioStream & LiveMicCapture error messages, ownership, and lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('preserves exact localized error strings for LiveFollowAudioStream', async () => {
    vi.stubGlobal('navigator', { mediaDevices: {} });

    const sysUnsupported = new LiveFollowAudioStream({ source: 'system', onFrame: vi.fn() });
    await expect(sysUnsupported.start()).rejects.toThrow(
      '当前浏览器不支持采集标签页或电脑系统声音。',
    );

    const micUnsupported = new LiveFollowAudioStream({ source: 'mic', onFrame: vi.fn() });
    await expect(micUnsupported.start()).rejects.toThrow(
      '当前浏览器不支持麦克风采集（需要 HTTPS 或本地安全环境）。',
    );

    const videoTrack = createFakeTrack('video');
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getDisplayMedia: vi.fn(async () => createFakeStream([videoTrack])),
      },
    });
    const noAudio = new LiveFollowAudioStream({ source: 'system', onFrame: vi.fn() });
    await expect(noAudio.start()).rejects.toThrow(
      '未获取到系统/标签页声音，请在浏览器弹窗中勾选「共享音频」后重试。',
    );
    expect(videoTrack.stop).toHaveBeenCalledTimes(1);
  });

  it('preserves exact localized error strings for LiveMicCapture', async () => {
    vi.stubGlobal('navigator', { mediaDevices: {} });

    const sysUnsupported = new LiveMicCapture({ source: 'system', onChunk: vi.fn() });
    await expect(sysUnsupported.start()).rejects.toThrow('当前浏览器不支持录制标签页或系统声音。');

    const micUnsupported = new LiveMicCapture({ source: 'mic', onChunk: vi.fn() });
    await expect(micUnsupported.start()).rejects.toThrow(
      '当前浏览器不支持麦克风录音（需要 HTTPS 或 localhost 环境）。',
    );

    const videoTrack = createFakeTrack('video');
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getDisplayMedia: vi.fn(async () => createFakeStream([videoTrack])),
      },
    });
    const noAudio = new LiveMicCapture({ source: 'system', onChunk: vi.fn() });
    await expect(noAudio.start()).rejects.toThrow(
      '未获取到系统/标签页声音，请在浏览器弹窗中勾选「共享音频」后重试。',
    );
    expect(videoTrack.stop).toHaveBeenCalledTimes(1);
  });

  it('does not stop customStream tracks on stop(), stops owned tracks, and never connects source to destination', async () => {
    const env = installBrowserAudioMocks('running', 48000);
    const customTrack = createFakeTrack('audio');
    const customStream = createFakeStream([customTrack]);

    const follow = new LiveFollowAudioStream({ customStream, onFrame: vi.fn() });
    await follow.start();

    expect(env.ctxOptions).toEqual([{ latencyHint: 'interactive' }]);
    expect(env.workletArgs[0]).toEqual([
      env.ctx,
      'pianora-pcm-recorder',
      { processorOptions: { blockSize: 256 } },
    ]);
    expect(env.sourceNode.connect).toHaveBeenCalledTimes(1);
    expect(env.sourceNode.connect).toHaveBeenCalledWith(env.workletNode);
    expect(env.sourceNode.connect).not.toHaveBeenCalledWith(env.ctx.destination);

    await follow.stop();
    expect(customTrack.stop).not.toHaveBeenCalled();

    // Now verify owned stream IS stopped
    const ownedTrack = createFakeTrack('audio');
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia: vi.fn(async () => createFakeStream([ownedTrack])) },
    });
    const ownedFollow = new LiveFollowAudioStream({ source: 'mic', onFrame: vi.fn() });
    await ownedFollow.start();
    await ownedFollow.stop();
    expect(ownedTrack.stop).toHaveBeenCalledTimes(1);
  });

  it('tracks iOS onstatechange, visibilitychange recovery, and resume() in LiveFollowAudioStream', async () => {
    const env = installBrowserAudioMocks('interrupted', 48000);
    const customTrack = createFakeTrack('audio');
    const states: AudioStreamState[] = [];

    const stream = new LiveFollowAudioStream({
      customStream: createFakeStream([customTrack]),
      onFrame: vi.fn(),
      onStateChange: (st) => states.push(st),
    });

    await stream.start();
    // resumeOnNonRunning resumed from 'interrupted' -> 'running'
    expect(env.ctx.resume).toHaveBeenCalledTimes(1);
    expect(states).toEqual(['running']);

    // Simulate iOS interruption
    env.ctx.state = 'interrupted';
    env.ctx.onstatechange?.();
    expect(states).toEqual(['running', 'interrupted']);

    // Simulate returning to foreground -> visibilitychange auto-resumes
    env.docHidden.value = false;
    for (const fn of env.docListeners.get('visibilitychange') ?? []) fn();
    await Promise.resolve();
    await Promise.resolve();
    expect(states).toEqual(['running', 'interrupted', 'running']);

    // Simulate manual resume failure
    env.ctx.resume.mockRejectedValueOnce(new Error('blocked'));
    expect(await stream.resume()).toBe(false);
    expect(states.at(-1)).toBe('interrupted');

    await stream.stop();
    expect(states.at(-1)).toBe('stopped');
    expect(env.docListeners.get('visibilitychange')?.size ?? 0).toBe(0);
  });

  it('keeps LiveMicCapture opt-out of visibilitychange, resumes only on suspended, schedules metronome, and flushes tail', async () => {
    const env = installBrowserAudioMocks('interrupted', 16000);
    const track = createFakeTrack('audio');
    const release = vi.fn(async () => {});
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia: vi.fn(async () => createFakeStream([track])) },
      wakeLock: { request: vi.fn(async () => ({ release })) },
    });

    const chunks: Array<{ len: number; index: number; rms: number }> = [];
    const levels: number[] = [];
    const elapsed: number[] = [];

    const mic = new LiveMicCapture({
      source: 'mic',
      sampleRate: 16000,
      chunkSeconds: 1,
      metronomeEnabled: true,
      bpm: 120,
      onLevel: (v) => levels.push(v),
      onElapsed: (s) => elapsed.push(s),
      onChunk: (pcm, idx, rms) => chunks.push({ len: pcm.length, index: idx, rms }),
    });

    await mic.start();
    // Should NOT resume when state is 'interrupted' (only 'suspended')
    expect(env.ctx.resume).not.toHaveBeenCalled();
    expect(env.ctxOptions).toEqual([]);
    expect(env.workletArgs[0]).toEqual([env.ctx, 'pianora-pcm-recorder']);
    expect(env.docListeners.get('visibilitychange')?.size ?? 0).toBe(0);
    // Metronome click connected to ctx.destination, while capture sourceNode was NOT
    expect(env.oscGainConnections).toContain(env.ctx.destination);
    expect(env.sourceNode.connect).not.toHaveBeenCalledWith(env.ctx.destination);

    // Feed 0.5s (>= 0.25s tail threshold) at 16 kHz
    const block = new Float32Array(8000).fill(0.2);
    env.workletNode.port.onmessage?.({ data: block } as MessageEvent<Float32Array>);
    expect(levels.length).toBe(1);
    expect(elapsed.at(-1)).toBeCloseTo(0.5, 3);
    expect(chunks.length).toBe(0);

    const summary = await mic.stop();
    expect(chunks.length).toBe(1);
    expect(chunks[0].len).toBe(16000);
    expect(summary.chunksEmitted).toBe(1);
    expect(summary.totalSeconds).toBeCloseTo(0.5, 3);
    expect(release).toHaveBeenCalledTimes(1);
    expect(track.stop).toHaveBeenCalledTimes(1);
  });
});
