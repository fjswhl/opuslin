import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Midi } from '@tonejs/midi';

const callOrder: string[] = [];
const mockAudioInstances: Array<{
  opts: Record<string, unknown>;
  start: ReturnType<typeof vi.fn>;
  resume: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}> = [];
const mockMidiInstances: Array<{
  opts: Record<string, unknown>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}> = [];
const mockWorkers: Array<{
  postMessage: ReturnType<typeof vi.fn>;
  terminate: ReturnType<typeof vi.fn>;
  onmessage: ((e: MessageEvent) => void) | null;
  onerror: ((e: ErrorEvent) => void) | null;
}> = [];

vi.mock('@/engine/scoreFollow/liveAudioStream', () => {
  class MockLiveFollowAudioStream {
    start = vi.fn(async () => {
      callOrder.push('audio.start');
    });
    resume = vi.fn(async () => true);
    stop = vi.fn(async () => {
      callOrder.push('audio.stop');
    });
    constructor(public readonly opts: Record<string, unknown>) {
      mockAudioInstances.push(this);
    }
  }
  return {
    LiveFollowAudioStream: MockLiveFollowAudioStream,
    supportsSystemAudioFollow: vi.fn(() => true),
  };
});

vi.mock('@/engine/scoreFollow/midiInput', () => {
  class MockLiveMidiInput {
    start = vi.fn(async () => {
      callOrder.push('midi.start');
      return { connected: true, deviceNames: ['Test Piano'] };
    });
    stop = vi.fn(() => {
      callOrder.push('midi.stop');
    });
    constructor(public readonly opts: Record<string, unknown>) {
      mockMidiInstances.push(this);
    }
  }
  return {
    LiveMidiInput: MockLiveMidiInput,
    supportsWebMidi: vi.fn(() => true),
  };
});

function createFakeWorker() {
  const worker = {
    postMessage: vi.fn((msg: { type?: string }) => {
      callOrder.push(`worker.postMessage:${msg?.type ?? 'unknown'}`);
    }),
    terminate: vi.fn(() => {
      callOrder.push('worker.terminate');
    }),
    onmessage: null as ((e: MessageEvent) => void) | null,
    onerror: null as ((e: ErrorEvent) => void) | null,
  };
  mockWorkers.push(worker);
  return worker;
}

vi.mock('@/engine/scoreFollow/scoreFollow.worker?worker', () => ({
  default: class MockScoreFollowWorker {
    constructor() {
      return createFakeWorker() as unknown as MockScoreFollowWorker;
    }
  },
}));

vi.mock('@/engine/scoreIdentify/scoreIdentify.worker?worker', () => ({
  default: class MockScoreIdentifyWorker {
    constructor() {
      return createFakeWorker() as unknown as MockScoreIdentifyWorker;
    }
  },
}));

vi.mock('@/engine/scoreFollow/scoreModel', () => ({
  compileScoreForFollow: vi.fn(() => ({ hasTwoHands: true, events: [] })),
}));

import { LiveInputWorkerBridge } from '@/engine/liveInputWorkerBridge';
import { ScoreFollowSession } from '@/engine/scoreFollow/client';
import { ScoreIdentifySession } from '@/engine/scoreIdentify/client';

describe('LiveInputWorkerBridge & session clients', () => {
  beforeEach(() => {
    callOrder.length = 0;
    mockAudioInstances.length = 0;
    mockMidiInstances.length = 0;
    mockWorkers.length = 0;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('transfers audio frames zero-copy, supports resumeAudio, and terminates worker idempotently', async () => {
    const worker = createFakeWorker();
    const bridge = new LiveInputWorkerBridge(worker as unknown as Worker, {
      source: 'mic',
    });

    await bridge.start();
    const audioInst = mockAudioInstances[0];
    const pcm = new Float32Array([0.1, 0.2, 0.3, 0.4]);
    (audioInst.opts.onFrame as (p: Float32Array, t: number) => void)(pcm, 1.25);

    expect(worker.postMessage).toHaveBeenCalledWith(
      { type: 'audio', pcm22k: pcm, startTimeSec: 1.25 },
      [pcm.buffer],
    );
    expect(await bridge.resumeAudio()).toBe(true);

    await bridge.stop();
    await bridge.stop(); // idempotent second call
    expect(audioInst.stop).toHaveBeenCalledTimes(1);
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'stop' });
    expect(worker.terminate).toHaveBeenCalledTimes(1);
    expect(callOrder.slice(-3)).toEqual(['audio.stop', 'worker.postMessage:stop', 'worker.terminate']);
  });

  it('forwards MIDI notes through LiveInputWorkerBridge and returns false for resumeAudio', async () => {
    const worker = createFakeWorker();
    const bridge = new LiveInputWorkerBridge(worker as unknown as Worker, { source: 'midi' });

    await bridge.start();
    const midiInst = mockMidiInstances[0];
    const note = { timeSec: 0.5, pitch: 60, velocity: 90, isNoteOn: true };
    (midiInst.opts.onNote as (input: typeof note) => void)(note);

    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'midi', input: note });
    expect(await bridge.resumeAudio()).toBe(false);

    await bridge.stop();
    expect(midiInst.stop).toHaveBeenCalledTimes(1);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('posts { type: "init", ... } in ScoreFollowSession constructor and passes customStream', async () => {
    const fakeStream = { id: 'ext-stream' } as unknown as MediaStream;
    const session = new ScoreFollowSession({
      midi: {} as Midi,
      timeline: {} as never,
      layout: { pages: [], totalMeasures: 1 } as never,
      source: 'mic',
      handMode: 'both',
      turnTiming: 'smart',
      customStream: fakeStream,
      onUpdate: vi.fn(),
    });

    expect(session.hasTwoHands).toBe(true);
    expect(mockWorkers[0].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'init', useNeural: true, handMode: 'both', turnTiming: 'smart' }),
    );

    await session.start();
    expect(mockAudioInstances[0].opts.customStream).toBe(fakeStream);
    expect(await session.resumeAudio()).toBe(true);

    await session.stop();
    await session.stop();
    expect(mockWorkers[0].terminate).toHaveBeenCalledTimes(1);
  });

  it('posts { type: "start", useAudio } strictly before capture starts in ScoreIdentifySession', async () => {
    const audioSession = new ScoreIdentifySession({
      source: 'mic',
      onSnapshot: vi.fn(),
    });
    await audioSession.start();
    expect(callOrder).toEqual(['worker.postMessage:start', 'audio.start']);
    expect(mockWorkers[0].postMessage).toHaveBeenCalledWith({ type: 'start', useAudio: true });

    audioSession.reset();
    expect(mockWorkers[0].postMessage).toHaveBeenCalledWith({ type: 'reset' });

    await audioSession.stop();
    await audioSession.stop();
    expect(mockWorkers[0].terminate).toHaveBeenCalledTimes(1);

    // Also verify MIDI ordering
    callOrder.length = 0;
    const midiSession = new ScoreIdentifySession({
      source: 'midi',
      onSnapshot: vi.fn(),
    });
    await midiSession.start();
    expect(callOrder).toEqual(['worker.postMessage:start', 'midi.start']);
    expect(mockWorkers[1].postMessage).toHaveBeenCalledWith({ type: 'start', useAudio: false });

    await midiSession.stop();
    expect(mockWorkers[1].terminate).toHaveBeenCalledTimes(1);
  });
});
