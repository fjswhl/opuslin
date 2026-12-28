import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SimpleNote } from '@/engine/arpeggio';

// Controllable module mocks for download, keyBank, playbackContext, and offline synth deps
const downloadBytesMock = vi.fn<
  (url: string, onProgress?: (loaded: number, total: number) => void) => Promise<Uint8Array<ArrayBuffer>>
>();
const loadKeyBankMock = vi.fn();
const playbackContextMock = vi.fn();
const startOfflineRenderMock = vi.fn();
const basicMidiFromArrayBufferMock = vi.fn((_ab: ArrayBuffer) => ({ mockMidi: true }));

vi.mock('@/engine/download', () => ({
  downloadBytes: (...args: Parameters<typeof downloadBytesMock>) => downloadBytesMock(...args),
  assetLoadMessage: (_name: unknown, loaded: number, total: number) =>
    `loading ${loaded}/${total}`,
}));

vi.mock('@/engine/keyBank', () => ({
  loadKeyBank: () => loadKeyBankMock(),
}));

vi.mock('@/engine/playbackContext', () => ({
  configureAudioSession: vi.fn(),
  isCompactAudioDevice: () => false,
  playbackContext: () => playbackContextMock(),
}));

vi.mock('spessasynth_lib', () => ({
  WorkletSynthesizer: class MockWorkletSynthesizer {
    isReady = Promise.resolve();
    midiChannels = Array.from({ length: 16 }, () => ({ lockController: vi.fn() }));
    connect = vi.fn();
    setSystemParameter = vi.fn();
    controllerChange = vi.fn();
    startOfflineRender = (opts: unknown) => startOfflineRenderMock(opts);
  },
  audioBufferToWav: vi.fn(() => new Blob([new Uint8Array([1, 2, 3, 4])])),
}));

vi.mock('spessasynth_core', () => ({
  BasicMIDI: {
    fromArrayBuffer: (ab: ArrayBuffer) => basicMidiFromArrayBufferMock(ab),
  },
  GeneratorTypes: {
    fineTune: 52,
    initialFilterFc: 8,
  },
  SoundBankLoader: {
    fromArrayBuffer: vi.fn((ab: ArrayBuffer) => ({ byteLength: ab.byteLength })),
  },
  SpessaSynthProcessor: class MockSpessaSynthProcessor {
    ready = Promise.resolve();
    soundBankManager = { addSoundBank: vi.fn() };
    midiChannels = Array.from({ length: 16 }, () => ({ stopAllNotes: vi.fn() }));
    setSystemParameter = vi.fn();
    programChange = vi.fn();
    controllerChange = vi.fn();
    noteOn = vi.fn();
    noteOff = vi.fn();
    stopAll = vi.fn();
    process = vi.fn();
  },
}));

vi.mock('@/engine/soundBankSmoothing', () => ({
  smoothPianoSoundBank: vi.fn(),
}));

import { PREVIEW_TIMBRE_ID, StudioGrandPianoPlayer } from '@/engine/pianoAudio';

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Build a valid minimal 2-channel 16-bit PCM WAV so parsePcmWav succeeds without decodeAudioData/slice. */
function makeMinimalStereoPcmWav(frames = 64, sampleRate = 48000): ArrayBuffer {
  const numChannels = 2;
  const bitsPerSample = 16;
  const dataSize = frames * numChannels * (bitsPerSample / 8);
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  return ab;
}

function makeFakeAudioBuffer(channels: number, length: number, sampleRate: number): AudioBuffer {
  const data = Array.from({ length: channels }, () => new Float32Array(length));
  return {
    numberOfChannels: channels,
    length,
    sampleRate,
    duration: length / sampleRate,
    getChannelData: (ch: number) => data[ch],
    copyToChannel: (src: Float32Array, ch: number) => {
      data[ch].set(src);
    },
  } as unknown as AudioBuffer;
}

function makeFakeAudioContext() {
  const makeNode = () => ({
    gain: {
      value: 1,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
      setTargetAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
    },
    frequency: { value: 90 },
    Q: { value: 0.707 },
    threshold: { value: 0 },
    knee: { value: 0 },
    ratio: { value: 1 },
    attack: { value: 0 },
    release: { value: 0 },
    type: 'highpass',
    normalize: true,
    buffer: null as AudioBuffer | null,
    curve: null as Float32Array | null,
    oversample: 'none',
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  });
  return {
    state: 'running' as AudioContextState,
    currentTime: 0,
    sampleRate: 48000,
    baseLatency: 0.01,
    outputLatency: 0.01,
    destination: {},
    audioWorklet: { addModule: vi.fn(async () => {}) },
    resume: vi.fn(async () => {}),
    suspend: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    createGain: vi.fn(makeNode),
    createBiquadFilter: vi.fn(makeNode),
    createConvolver: vi.fn(makeNode),
    createDynamicsCompressor: vi.fn(makeNode),
    createWaveShaper: vi.fn(makeNode),
    createBuffer: vi.fn((ch: number, len: number, sr: number) => makeFakeAudioBuffer(ch, len, sr)),
    createBufferSource: vi.fn(makeNode),
    decodeAudioData: vi.fn(async () => makeFakeAudioBuffer(2, 64, 48000)),
  };
}

interface RecordedPostMessage {
  msg: Record<string, unknown>;
  transfer?: Transferable[];
}

class ControllableMockWorker {
  static instances: ControllableMockWorker[] = [];
  static autoReady = true;
  static autoBankReady = true;

  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  posted: RecordedPostMessage[] = [];

  constructor(
    public readonly scriptUrl: string | URL,
    public readonly options?: WorkerOptions,
  ) {
    ControllableMockWorker.instances.push(this);
  }

  postMessage = vi.fn((msg: Record<string, unknown>, transfer?: Transferable[]) => {
    this.posted.push({ msg, transfer });
    if (msg.type === 'init' && ControllableMockWorker.autoReady) {
      queueMicrotask(() => this.emit({ type: 'ready' }));
    }
    if (msg.type === 'loadBank' && ControllableMockWorker.autoBankReady) {
      queueMicrotask(() =>
        this.emit({ type: 'bankReady', reqId: msg.reqId, id: msg.id }),
      );
    }
  });

  emit(data: unknown) {
    this.onmessage?.({ data } as MessageEvent<unknown>);
  }

  emitError(message: string) {
    this.onerror?.({ message } as ErrorEvent);
  }
}

function makeNotes(count: number, stepSec = 0.25): SimpleNote[] {
  return Array.from({ length: count }, (_, i) => ({
    p: 36 + (i % 48),
    s: i * stepSec,
    d: 0.2,
    v: i % 3 === 0 ? 40 : i % 3 === 1 ? 74 : 110,
  }));
}

describe('StudioGrandPianoPlayer startup optimization (parallel worker, zero-copy SF2, fast-path, offline export)', () => {
  const originalWorker = globalThis.Worker;
  const originalFetch = globalThis.fetch;
  const originalOfflineAudioContext = globalThis.OfflineAudioContext;

  let fetchUrls: string[] = [];

  beforeEach(() => {
    vi.clearAllMocks();
    ControllableMockWorker.instances = [];
    ControllableMockWorker.autoReady = true;
    ControllableMockWorker.autoBankReady = true;
    fetchUrls = [];

    playbackContextMock.mockReturnValue(makeFakeAudioContext());
    loadKeyBankMock.mockResolvedValue([]);
    startOfflineRenderMock.mockResolvedValue(undefined);

    vi.stubGlobal('Worker', ControllableMockWorker as unknown as typeof Worker);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        fetchUrls.push(url);
        if (url.includes('/irs/')) {
          return {
            ok: true,
            arrayBuffer: async () => makeMinimalStereoPcmWav(64, 48000),
          } as unknown as Response;
        }
        return { ok: false, status: 404 } as unknown as Response;
      }),
    );
    vi.stubGlobal(
      'OfflineAudioContext',
      class MockOfflineAudioContext {
        sampleRate: number;
        length: number;
        destination = {};
        audioWorklet = { addModule: vi.fn(async () => {}) };
        constructor(
          private channels: number,
          length: number,
          sampleRate: number,
        ) {
          this.length = length;
          this.sampleRate = sampleRate;
        }
        createBuffer = (ch: number, len: number, sr: number) => makeFakeAudioBuffer(ch, len, sr);
        createBufferSource = () => makeFakeAudioContext().createBufferSource();
        createDynamicsCompressor = () => makeFakeAudioContext().createDynamicsCompressor();
        createBiquadFilter = () => makeFakeAudioContext().createBiquadFilter();
        createConvolver = () => makeFakeAudioContext().createConvolver();
        createGain = () => makeFakeAudioContext().createGain();
        decodeAudioData = vi.fn(async () => makeFakeAudioBuffer(2, 64, 48000));
        startRendering = vi.fn(async () =>
          makeFakeAudioBuffer(this.channels, this.length, this.sampleRate),
        );
      } as unknown as typeof OfflineAudioContext,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('Worker', originalWorker);
    vi.stubGlobal('fetch', originalFetch);
    vi.stubGlobal('OfflineAudioContext', originalOfflineAudioContext);
  });

  it('overlaps Worker spawn and Hall IR fetch with downloadSf2 in loadPreset and file.arrayBuffer in loadCustomSf2File', async () => {
    ControllableMockWorker.autoReady = false;
    const dlDeferred = deferred<Uint8Array<ArrayBuffer>>();
    downloadBytesMock.mockReturnValueOnce(dlDeferred.promise);

    const player = new StudioGrandPianoPlayer();
    const loadPromise = player.loadPreset('abbey_steinway_d');

    // Flush microtasks so ensureSynthWorker starts while downloadBytes is still pending
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    // Both Worker creation and Hall IR fetch MUST have started before downloadSf2 resolves!
    expect(ControllableMockWorker.instances).toHaveLength(1);
    const worker = ControllableMockWorker.instances[0];
    expect(worker.posted.some((p) => p.msg.type === 'init')).toBe(true);
    expect(fetchUrls.some((u) => u.includes('/irs/'))).toBe(true);
    expect(worker.posted.some((p) => p.msg.type === 'loadBank')).toBe(false);

    // Resolve worker ready and download
    worker.emit({ type: 'ready' });
    dlDeferred.resolve(new Uint8Array(new ArrayBuffer(4096)));

    await loadPromise;
    expect(player.ready).toBe(true);
    expect(player.activeEngine).toBe('sf2');
    expect(player.activePresetId).toBe('abbey_steinway_d');

    // Now verify loadCustomSf2File also overlaps Worker spawn with file.arrayBuffer()
    const player2 = new StudioGrandPianoPlayer();
    ControllableMockWorker.instances = [];
    const fileDeferred = deferred<ArrayBuffer>();
    const fakeFile = {
      name: 'concert_grand.sf2',
      arrayBuffer: vi.fn(() => fileDeferred.promise),
    } as unknown as File;

    const customPromise = player2.loadCustomSf2File(fakeFile);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(ControllableMockWorker.instances).toHaveLength(1);
    const worker2 = ControllableMockWorker.instances[0];
    expect(worker2.posted.some((p) => p.msg.type === 'init')).toBe(true);

    worker2.emit({ type: 'ready' });
    fileDeferred.resolve(new ArrayBuffer(2048));
    await customPromise;

    expect(player2.ready).toBe(true);
    expect(player2.activePresetId).toBe('custom_concert_grand.sf2');
  });

  it('transfers SoundFont ArrayBuffer zero-copy without buf.slice(0) and retains no main-thread ArrayBuffer', async () => {
    const sf2Bytes = new Uint8Array(new ArrayBuffer(16 * 1024));
    sf2Bytes.fill(0x5a);
    const expectedBuffer = sf2Bytes.buffer;
    downloadBytesMock.mockResolvedValueOnce(sf2Bytes);

    const sliceSpy = vi.spyOn(ArrayBuffer.prototype, 'slice');

    const player = new StudioGrandPianoPlayer();
    await player.loadPreset('abbey_steinway_d');

    const worker = ControllableMockWorker.instances[0];
    const loadBankCall = worker.posted.find((p) => p.msg.type === 'loadBank');
    expect(loadBankCall).toBeDefined();
    // Exact ArrayBuffer instance transferred, zero full-buffer slice clones
    expect(loadBankCall!.msg.buffer).toBe(expectedBuffer);
    expect(loadBankCall!.transfer).toEqual([expectedBuffer]);
    expect(sliceSpy.mock.contexts).not.toContain(expectedBuffer);

    // Main-thread sf2Bank retains only lightweight metadata, no ArrayBuffer
    const internal = player as unknown as {
      sf2Bank?: Record<string, unknown>;
      workerBankId: string | null;
    };
    expect(internal.sf2Bank).toBeDefined();
    expect(internal.sf2Bank?.id).toBe('abbey_steinway_d');
    expect('buffer' in (internal.sf2Bank ?? {})).toBe(false);
    expect(internal.workerBankId).toBe('abbey_steinway_d');

    // Also verify zero-copy transfer for loadCustomSf2File
    sliceSpy.mockClear();
    const customBuf = new ArrayBuffer(8192);
    const fakeFile = {
      name: 'my_piano.sf3',
      arrayBuffer: vi.fn(async () => customBuf),
    } as unknown as File;

    await player.loadCustomSf2File(fakeFile);
    const customLoadBankCalls = worker.posted.filter((p) => p.msg.type === 'loadBank');
    const customCall = customLoadBankCalls[customLoadBankCalls.length - 1];
    expect(customCall.msg.buffer).toBe(customBuf);
    expect(customCall.transfer).toEqual([customBuf]);
    expect(sliceSpy.mock.contexts).not.toContain(customBuf);
    expect(sliceSpy).not.toHaveBeenCalled();
    expect('buffer' in (internal.sf2Bank ?? {})).toBe(false);
  });

  it('fast-paths same-preset reactivation after preview mode without re-downloading or re-posting loadBank', async () => {
    downloadBytesMock.mockResolvedValueOnce(new Uint8Array(new ArrayBuffer(8192)));

    const player = new StudioGrandPianoPlayer();
    await player.loadPreset('abbey_steinway_d');

    const worker = ControllableMockWorker.instances[0];
    expect(downloadBytesMock).toHaveBeenCalledTimes(1);
    expect(worker.posted.filter((p) => p.msg.type === 'loadBank')).toHaveLength(1);

    // Switch to preview mode
    await player.loadPreset(PREVIEW_TIMBRE_ID);
    expect(player.activeEngine).toBe('preview');
    expect(player.ready).toBe(true);

    // Change track while in preview mode and ensure reactivation re-syncs if needed
    const notes = makeNotes(10);
    player.setTrack(notes, 4.0);

    // Switch back to the same SF2 preset
    await player.loadPreset('abbey_steinway_d');

    expect(downloadBytesMock).toHaveBeenCalledTimes(1);
    expect(worker.posted.filter((p) => p.msg.type === 'loadBank')).toHaveLength(1);
    expect(player.activeEngine).toBe('sf2');
    expect(player.activePresetId).toBe('abbey_steinway_d');
    expect(player.ready).toBe(true);
  });

  it('reconstructs SoundFont bytes on demand in renderOfflineAudio for built-in presets and custom files', async () => {
    const builtInBytes1 = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4]);
    const builtInBytes2 = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4]);
    downloadBytesMock
      .mockResolvedValueOnce(builtInBytes1)
      .mockResolvedValueOnce(builtInBytes2);

    const player = new StudioGrandPianoPlayer();
    await player.loadPreset('abbey_steinway_d');

    const notes = makeNotes(4);
    await player.renderOfflineAudio(notes, 2.0, 0.25, 0);

    expect(downloadBytesMock).toHaveBeenCalledTimes(2);
    expect(startOfflineRenderMock).toHaveBeenCalledTimes(1);
    const builtInRenderArg = startOfflineRenderMock.mock.calls[0][0] as {
      soundBankList: Array<{ soundBankBuffer: ArrayBuffer }>;
    };
    expect(builtInRenderArg.soundBankList[0].soundBankBuffer.byteLength).toBe(
      builtInBytes2.byteLength,
    );

    // Custom file offline export
    const customBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 9, 8, 7, 6, 5, 4]);
    const fakeFile = {
      name: 'custom_export.sf2',
      arrayBuffer: vi.fn(async () => customBytes.slice().buffer),
    } as unknown as File;

    await player.loadCustomSf2File(fakeFile);
    await player.renderOfflineAudio(notes, 2.0, 0.25, 0);

    expect(fakeFile.arrayBuffer).toHaveBeenCalledTimes(2);
    expect(startOfflineRenderMock).toHaveBeenCalledTimes(2);
    const customRenderArg = startOfflineRenderMock.mock.calls[1][0] as {
      soundBankList: Array<{ soundBankBuffer: ArrayBuffer }>;
    };
    expect(customRenderArg.soundBankList[0].soundBankBuffer.byteLength).toBe(
      customBytes.byteLength,
    );
  });

  it('guards stale loadGeneration races and recovers cleanly from ensureSynthWorker failures', async () => {
    const dl1 = deferred<Uint8Array<ArrayBuffer>>();
    const dl2 = deferred<Uint8Array<ArrayBuffer>>();
    downloadBytesMock
      .mockReturnValueOnce(dl1.promise)
      .mockReturnValueOnce(dl2.promise);

    const player = new StudioGrandPianoPlayer();
    const p1 = player.loadPreset('abbey_steinway_d');
    const p2 = player.loadPreset('fazioli_f308');

    // Resolve the newer preset first, then the stale preset
    dl2.resolve(new Uint8Array(new ArrayBuffer(2048)));
    await p2;

    dl1.resolve(new Uint8Array(new ArrayBuffer(1024)));
    await p1;

    const internal = player as unknown as { workerBankId: string | null };
    expect(player.activePresetId).toBe('fazioli_f308');
    expect(internal.workerBankId).toBe('fazioli_f308');
    const worker = ControllableMockWorker.instances[0];
    const loadBankIds = worker.posted
      .filter((p) => p.msg.type === 'loadBank')
      .map((p) => p.msg.id);
    expect(loadBankIds).toEqual(['fazioli_f308']);

    // Worker spawn failure clears workerInitPromise and rolls back state so retry succeeds
    const player2 = new StudioGrandPianoPlayer();
    ControllableMockWorker.instances = [];
    ControllableMockWorker.autoReady = false;
    downloadBytesMock.mockResolvedValueOnce(new Uint8Array(new ArrayBuffer(1024)));

    const failingLoad = player2.loadPreset('fazioli_f308');
    await Promise.resolve();
    await Promise.resolve();
    ControllableMockWorker.instances[0].emitError('worker boot failed');

    await expect(failingLoad).rejects.toThrow('worker boot failed');
    expect(player2.ready).toBe(false);

    // Retry should spawn a fresh worker and succeed
    ControllableMockWorker.autoReady = true;
    downloadBytesMock.mockResolvedValueOnce(new Uint8Array(new ArrayBuffer(1024)));
    await player2.loadPreset('fazioli_f308');
    expect(ControllableMockWorker.instances).toHaveLength(2);
    expect(player2.ready).toBe(true);
    expect(player2.activePresetId).toBe('fazioli_f308');
  });
});

describe('pianoSynthWorker deferred prewarm & play preemption', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('posts bankReady before prewarm decoding, yields slices asynchronously, and lets play preempt idle prewarm', async () => {
    const timeline: string[] = [];
    const postedMessages: Array<Record<string, unknown>> = [];
    let activeWarmupNotes = 0;
    let globalStopAllDuringPlay = 0;
    let inPlay = false;

    const fakeSynth = {
      ready: Promise.resolve(),
      soundBankManager: { addSoundBank: vi.fn() },
      midiChannels: Array.from({ length: 16 }, (_, ch) => ({
        stopAllNotes: vi.fn(() => {
          if (ch === 15) {
            activeWarmupNotes = 0;
            timeline.push('warmupClear');
          }
        }),
      })),
      setSystemParameter: vi.fn(),
      programChange: vi.fn(),
      controllerChange: vi.fn(),
      noteOn: vi.fn((ch: number, pitch: number, vel: number) => {
        if (ch === 15) {
          activeWarmupNotes++;
          timeline.push(`warmup:${pitch}:${vel}`);
        }
      }),
      noteOff: vi.fn(),
      stopAll: vi.fn(() => {
        if (inPlay) globalStopAllDuringPlay++;
      }),
      process: vi.fn(),
    };

    vi.doMock('spessasynth_core', () => ({
      GeneratorTypes: { fineTune: 52, initialFilterFc: 8 },
      SoundBankLoader: {
        fromArrayBuffer: vi.fn(() => ({ mockBank: true })),
      },
      SpessaSynthProcessor: class {
        constructor() {
          return fakeSynth;
        }
      },
    }));

    const workerSelf: {
      onmessage: ((e: MessageEvent<unknown>) => Promise<void> | void) | null;
      postMessage: (msg: Record<string, unknown>, transfer?: Transferable[]) => void;
    } = {
      onmessage: null,
      postMessage: (msg: Record<string, unknown>) => {
        postedMessages.push(msg);
        timeline.push(`post:${String(msg.type)}`);
      },
    };
    vi.stubGlobal('self', workerSelf);

    await import('@/engine/pianoSynthWorker');
    expect(workerSelf.onmessage).toBeTypeOf('function');

    const send = async (data: Record<string, unknown>) => {
      await workerSelf.onmessage!({ data } as MessageEvent<unknown>);
    };

    await send({
      type: 'init',
      sampleRate: 48000,
      compact: false,
      resonanceAmount: 0,
      reverbWet: 0,
    });
    expect(postedMessages.some((m) => m.type === 'ready')).toBe(true);

    // Sync a dense track with 40 unique pitch/velocity combinations before loadBank
    const trackNotes = makeNotes(40, 0.2);
    await send({
      type: 'setTrack',
      notes: trackNotes,
      duration: 12,
      pedalEvents: [],
    });

    // Load bank -> bankReady MUST post BEFORE any warmup noteOn occurs!
    await send({
      type: 'loadBank',
      reqId: 1,
      id: 'abbey_steinway_d',
      buffer: new ArrayBuffer(1024),
      multiChannel: false,
    });

    const bankReadyIdx = timeline.indexOf('post:bankReady');
    expect(bankReadyIdx).toBeGreaterThan(-1);
    const warmupBeforeBankReady = timeline
      .slice(0, bankReadyIdx)
      .filter((e) => e.startsWith('warmup:'));
    expect(warmupBeforeBankReady).toHaveLength(0);

    // Advance one timer tick -> only a single bounded idle slice runs (6 pairs), not all 40
    vi.advanceTimersByTime(0);
    const warmedAfterOneSlice = timeline.filter((e) => e.startsWith('warmup:')).length;
    expect(warmedAfterOneSlice).toBeGreaterThan(0);
    expect(warmedAfterOneSlice).toBeLessThanOrEqual(6);
    expect(activeWarmupNotes).toBe(0);

    // Now send `play` before remaining idle slices finish:
    // play MUST preempt queued idle prewarm and bound synchronous prewarm before first segment!
    const warmedBeforePlay = warmedAfterOneSlice;
    await send({
      type: 'play',
      generation: 1,
      offsetSec: 0,
      targetSongSec: 4.0,
      playbackRate: 1,
    });
    inPlay = true;

    const firstSegmentIdx = timeline.indexOf('post:segment');
    expect(firstSegmentIdx).toBeGreaterThan(bankReadyIdx);
    const warmedAtFirstSegment = timeline
      .slice(0, firstSegmentIdx)
      .filter((e) => e.startsWith('warmup:')).length;
    // Bounded startup slice (<= 8 newly warmed keys during play before segment 0)
    expect(warmedAtFirstSegment - warmedBeforePlay).toBeLessThanOrEqual(8);
    expect(activeWarmupNotes).toBe(0);

    // Advance timers to render subsequent segments; remaining keys warm between segments
    // WITHOUT ever calling global synth.stopAll(true) while playing!
    vi.advanceTimersByTime(10);
    const warmedAfterSegments = timeline.filter((e) => e.startsWith('warmup:')).length;
    expect(warmedAfterSegments).toBeGreaterThan(warmedAtFirstSegment);
    expect(activeWarmupNotes).toBe(0);
    expect(globalStopAllDuringPlay).toBe(0);
  });
});
