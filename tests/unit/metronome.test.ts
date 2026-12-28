import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';
import { beatGrid, resolveCountInPlan } from '@/engine/scoreStructure';
import {
  CountInRunner,
  DryMetronomeBus,
  ScoreMetronomeScheduler,
  SteadyMetronomeScheduler,
} from '@/engine/metronome';
import { StudioGrandPianoPlayer } from '@/engine/pianoAudio';
import { pianoPlayer } from '@/engine/instances';
import { loadAudioPrefs, saveAudioPrefs, validateAudioPrefs } from '@/store/audioPrefs';
import { useStudioStore } from '@/store/useStudioStore';

interface MockOscRecord {
  type: OscillatorType;
  frequencyAt: Array<[number, number]>;
  startedAt: number | null;
  stoppedAt: number | null;
  peakGain: number | null;
  cancelledAt: number | null;
  connectedToDestination: boolean;
}

function createMockAudioContext(initialTime = 10.0) {
  let currentTime = initialTime;
  const oscillators: MockOscRecord[] = [];
  const destination = { __isDestination: true } as unknown as AudioDestinationNode;

  const ctx = {
    get currentTime() {
      return currentTime;
    },
    setCurrentTime(t: number) {
      currentTime = t;
    },
    sampleRate: 44100,
    state: 'running' as AudioContextState,
    destination,
    resume: vi.fn(async () => {}),
    createGain: vi.fn(() => {
      const node: Record<string, unknown> = {
        connectedToDestination: false,
        firstGainValue: null as number | null,
        gain: {
          value: 1,
          setValueAtTime: vi.fn((val: number) => {
            if (node.firstGainValue === null) node.firstGainValue = val;
            if (node.__oscRecord && (node.__oscRecord as MockOscRecord).peakGain === null) {
              (node.__oscRecord as MockOscRecord).peakGain = val;
            }
          }),
          exponentialRampToValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          cancelScheduledValues: vi.fn((at: number) => {
            if (node.__oscRecord) {
              (node.__oscRecord as MockOscRecord).cancelledAt = at;
            }
          }),
        },
        connect: vi.fn((dest: Record<string, unknown>) => {
          if (dest === (destination as unknown) || dest?.connectedToDestination) {
            node.connectedToDestination = true;
            if (node.__oscRecord) {
              (node.__oscRecord as MockOscRecord).connectedToDestination = true;
            }
          }
        }),
        disconnect: vi.fn(),
      };
      return node as unknown as GainNode;
    }),
    createOscillator: vi.fn(() => {
      const rec: MockOscRecord = {
        type: 'sine',
        frequencyAt: [],
        startedAt: null,
        stoppedAt: null,
        peakGain: null,
        cancelledAt: null,
        connectedToDestination: false,
      };
      oscillators.push(rec);
      const osc = {
        get type() {
          return rec.type;
        },
        set type(v: OscillatorType) {
          rec.type = v;
        },
        frequency: {
          setValueAtTime: vi.fn((freq: number, at: number) => {
            rec.frequencyAt.push([freq, at]);
          }),
        },
        onended: null as (() => void) | null,
        connect: vi.fn((dest: Record<string, unknown>) => {
          dest.__oscRecord = rec;
          if (dest.firstGainValue !== null && rec.peakGain === null) {
            rec.peakGain = dest.firstGainValue as number;
          }
          if (dest.connectedToDestination) rec.connectedToDestination = true;
        }),
        disconnect: vi.fn(),
        start: vi.fn((at: number) => {
          rec.startedAt = at;
        }),
        stop: vi.fn((at: number) => {
          rec.stoppedAt = at;
        }),
      };
      return osc as unknown as OscillatorNode;
    }),
  };

  return { ctx: ctx as unknown as AudioContext & { setCurrentTime: (t: number) => void }, oscillators };
}

describe('beatGrid and resolveCountInPlan', () => {
  it('falls back cleanly to 4/4 at 120 BPM when MIDI lacks time signature and tempo events', () => {
    const midi = new Midi();
    const track = midi.addTrack();
    track.addNote({ midi: 60, time: 0, duration: 2.0 });
    midi.header.timeSignatures = [];
    midi.header.tempos = [];
    midi.header.update();

    const beats = beatGrid(midi, [], 2.0);
    expect(beats.length).toBe(4);
    expect(beats.map((b) => b.bar)).toEqual([1, 1, 1, 1]);
    expect(beats.map((b) => b.beatInBar)).toEqual([0, 1, 2, 3]);
    expect(beats.map((b) => b.isDownbeat)).toEqual([true, false, false, false]);
    expect(beats[0].beatsPerBar).toBe(4);
    expect(beats[0].beatDuration).toBeCloseTo(0.5, 3);
    expect(beats[1].time).toBeCloseTo(0.5, 3);
  });

  it('tracks meter changes and warps beat timestamps through scoreToPerformanceTime for rubato takes', () => {
    const midi = new Midi();
    midi.header.setTempo(120); // 0.5s per quarter note
    midi.header.timeSignatures = [
      { ticks: 0, timeSignature: [3, 4], measures: 0 },
      { ticks: midi.header.ppq * 3, timeSignature: [4, 4], measures: 1 },
    ];
    midi.header.update();
    const track = midi.addTrack();
    // 3 beats in 3/4 (1.5s) + 4 beats in 4/4 (2.0s) = 3.5s written
    track.addNote({ midi: 60, time: 0, duration: 3.5 });

    // Expressive rubato: bar 1 stretched 1.2x (0..1.5 -> 0..1.8), bar 2 compressed 0.8x (1.5..3.5 -> 1.8..3.4)
    const rubatoNotes = [
      { scoreTime: 0, s: 0 },
      { scoreTime: 1.5, s: 1.8 },
      { scoreTime: 3.5, s: 3.4 },
    ];

    const beats = beatGrid(midi, rubatoNotes, 3.4);
    expect(beats.length).toBe(7);

    // Bar 1: 3/4 with 0.6s performed beats
    expect(beats.slice(0, 3).map((b) => [b.bar, b.beatInBar, b.beatsPerBar, b.isDownbeat])).toEqual([
      [1, 0, 3, true],
      [1, 1, 3, false],
      [1, 2, 3, false],
    ]);
    expect(beats[0].time).toBeCloseTo(0, 3);
    expect(beats[1].time).toBeCloseTo(0.6, 3);
    expect(beats[2].time).toBeCloseTo(1.2, 3);
    expect(beats[0].beatDuration).toBeCloseTo(0.6, 3);

    // Bar 2: 4/4 with 0.4s performed beats starting at 1.8s
    expect(beats.slice(3, 7).map((b) => [b.bar, b.beatInBar, b.beatsPerBar, b.isDownbeat])).toEqual([
      [2, 0, 4, true],
      [2, 1, 4, false],
      [2, 2, 4, false],
      [2, 3, 4, false],
    ]);
    expect(beats[3].time).toBeCloseTo(1.8, 3);
    expect(beats[4].time).toBeCloseTo(2.2, 3);
    expect(beats[3].beatDuration).toBeCloseTo(0.4, 3);

    // Count-in at bar 1 (3/4) vs bar 2 (4/4)
    const planBar1 = resolveCountInPlan(beats, 0, 1);
    expect(planBar1).toMatchObject({ beatsPerBar: 3, bars: 1, totalBeats: 3, startBar: 1 });
    expect(planBar1.beatDuration).toBeCloseTo(0.6, 3);

    const planBar2 = resolveCountInPlan(beats, 1.8, 2);
    expect(planBar2).toMatchObject({ beatsPerBar: 4, bars: 2, totalBeats: 8, startBar: 2 });
    expect(planBar2.beatDuration).toBeCloseTo(0.4, 3);
  });
});

describe('WebAudio metronome schedulers and CountInRunner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('routes clicks directly to ctx.destination, accents downbeats, and honors downbeat-only mode', () => {
    const { ctx, oscillators } = createMockAudioContext(10.0);
    const scheduler = new ScoreMetronomeScheduler();
    scheduler.setBeats([
      { time: 0.0, scoreTime: 0.0, bar: 1, beatInBar: 0, beatsPerBar: 4, beatDuration: 0.5, isDownbeat: true },
      { time: 0.5, scoreTime: 0.5, bar: 1, beatInBar: 1, beatsPerBar: 4, beatDuration: 0.5, isDownbeat: false },
      { time: 1.0, scoreTime: 1.0, bar: 1, beatInBar: 2, beatsPerBar: 4, beatDuration: 0.5, isDownbeat: false },
    ]);
    scheduler.setSettings({ enabled: true, mode: 'beat', volume: 0.8 });

    const count = scheduler.scheduleAhead(ctx, 10.05, 0.0, 1.2);
    expect(count).toBe(3);
    expect(oscillators).toHaveLength(3);
    expect(oscillators[0].type).toBe('triangle');
    expect(oscillators[0].connectedToDestination).toBe(true);
    expect(oscillators[0].frequencyAt[0][0]).toBe(1180);
    expect(oscillators[1].frequencyAt[0][0]).toBe(820);
    expect(oscillators[0].peakGain!).toBeGreaterThan(oscillators[1].peakGain!);
    expect(oscillators[0].startedAt).toBeCloseTo(10.05, 3);
    expect(oscillators[1].startedAt).toBeCloseTo(10.55, 3);

    // Downbeat-only mode skips unaccented beats
    oscillators.length = 0;
    scheduler.setSettings({ mode: 'downbeat' }, 0.0);
    const downbeatCount = scheduler.scheduleAhead(ctx, 10.05, 0.0, 1.2);
    expect(downbeatCount).toBe(1);
    expect(oscillators).toHaveLength(1);
    expect(oscillators[0].frequencyAt[0][0]).toBe(1180);

    // Cancelling immediately silences pending scheduled oscillators
    scheduler.cancelScheduled();
    expect(oscillators[0].cancelledAt).toBe(10.0);
    expect(oscillators[0].stoppedAt).toBe(10.0);
  });

  it('scales scheduled beat timestamps by playbackRate (e.g. 0.5x and 1.5x)', () => {
    const { ctx, oscillators } = createMockAudioContext(20.0);
    const scheduler = new ScoreMetronomeScheduler();
    scheduler.setBeats([
      { time: 0.0, scoreTime: 0.0, bar: 1, beatInBar: 0, beatsPerBar: 4, beatDuration: 0.5, isDownbeat: true },
      { time: 0.5, scoreTime: 0.5, bar: 1, beatInBar: 1, beatsPerBar: 4, beatDuration: 0.5, isDownbeat: false },
    ]);
    scheduler.setSettings({ enabled: true, mode: 'beat', volume: 0.8 });

    // At 0.5x speed, a 0.5s song interval takes 1.0s of audio clock time
    expect(scheduler.scheduleAhead(ctx, 20.05, 0.0, 1.5, 0.5)).toBe(2);
    expect(oscillators[0].startedAt).toBeCloseTo(20.05, 3);
    expect(oscillators[1].startedAt).toBeCloseTo(21.05, 3);

    // At 1.5x speed, a 0.5s song interval takes 0.5 / 1.5 = 0.3333s of audio clock time
    oscillators.length = 0;
    scheduler.resetToSongTime(0.0);
    expect(scheduler.scheduleAhead(ctx, 20.05, 0.0, 1.5, 1.5)).toBe(2);
    expect(oscillators[0].startedAt).toBeCloseTo(20.05, 3);
    expect(oscillators[1].startedAt).toBeCloseTo(20.05 + 0.5 / 1.5, 3);
  });

  it('CountInRunner schedules exact beats and resolves true on completion or false immediately on cancel', async () => {
    const { ctx, oscillators } = createMockAudioContext(5.0);
    const pulses: number[] = [];
    const runner = new CountInRunner((p) => {
      if (p?.countInIndex) pulses.push(p.countInIndex);
    });

    const donePromise = runner.start(
      ctx,
      { beatsPerBar: 3, beatDuration: 0.5, bars: 1, totalBeats: 3, startBar: 1 },
      0.8,
    );
    await Promise.resolve();
    expect(oscillators).toHaveLength(3);
    expect(oscillators[0].frequencyAt[0][0]).toBe(1180);
    expect(oscillators[1].frequencyAt[0][0]).toBe(820);
    expect(oscillators[2].frequencyAt[0][0]).toBe(820);

    await vi.advanceTimersByTimeAsync(1600);
    expect(await donePromise).toBe(true);
    expect(pulses).toEqual([1, 2, 3]);

    // Mid-count-in cancel silences oscillators and resolves false immediately
    oscillators.length = 0;
    const cancelPromise = runner.start(
      ctx,
      { beatsPerBar: 4, beatDuration: 0.5, bars: 2, totalBeats: 8, startBar: 2 },
      0.8,
    );
    await Promise.resolve();
    expect(oscillators).toHaveLength(8);
    runner.cancel();
    expect(await cancelPromise).toBe(false);
    expect(oscillators.every((o) => o.stoppedAt === 5.0)).toBe(true);
  });

  it('SteadyMetronomeScheduler uses hardware lookahead and stops cleanly', () => {
    const { ctx, oscillators } = createMockAudioContext(2.0);
    const steady = new SteadyMetronomeScheduler();
    steady.start(ctx, 120, 4);
    expect(oscillators.length).toBeGreaterThanOrEqual(1);
    expect(oscillators[0].frequencyAt[0][0]).toBe(1180);
    steady.stop();
    expect(oscillators[0].stoppedAt).toBe(2.0);
  });

  it('DryMetronomeBus respects zero volume without creating oscillators', () => {
    const { ctx, oscillators } = createMockAudioContext(1.0);
    const bus = new DryMetronomeBus();
    expect(bus.scheduleClick(ctx, 1.05, true, 0)).toBe(false);
    expect(oscillators).toHaveLength(0);
  });
});

describe('audioPrefs persistence and useStudioStore count-in orchestration', () => {
  let startCountInSpy: ReturnType<typeof vi.spyOn>;
  let cancelCountInSpy: ReturnType<typeof vi.spyOn>;
  let playSpy: ReturnType<typeof vi.spyOn>;
  let stopSpy: ReturnType<typeof vi.spyOn>;
  let seekSpy: ReturnType<typeof vi.spyOn>;
  let origReady: boolean;

  beforeEach(() => {
    localStorage.clear();
    origReady = pianoPlayer.ready;
    pianoPlayer.ready = true;
    playSpy = vi.spyOn(pianoPlayer, 'play').mockResolvedValue(undefined);
    stopSpy = vi.spyOn(pianoPlayer, 'stop').mockImplementation(() => {});
    seekSpy = vi.spyOn(pianoPlayer, 'seek').mockImplementation(() => {});
    cancelCountInSpy = vi.spyOn(pianoPlayer, 'cancelCountIn').mockImplementation(() => {});
    startCountInSpy = vi.spyOn(pianoPlayer, 'startCountIn');

    const midi = new Midi();
    midi.header.setTempo(120);
    midi.header.timeSignatures = [{ ticks: 0, timeSignature: [3, 4], measures: 0 }];
    midi.header.update();
    midi.addTrack().addNote({ midi: 60, time: 0, duration: 3.0 });

    useStudioStore.setState({
      scoreMidi: midi,
      scoreNotes: [{ p: 60, s: 0, d: 3.0, v: 80 }],
      scoreDuration: 3.0,
      activeTrack: 'score',
      takes: [],
      activeTakeId: '',
      isPlaying: false,
      countingIn: false,
      countInBeat: null,
      countInBars: 0,
      metronomeEnabled: false,
      metronomeMode: 'beat',
      metronomeVolume: 0.7,
    });
  });

  afterEach(() => {
    pianoPlayer.ready = origReady;
    playSpy.mockRestore();
    stopSpy.mockRestore();
    seekSpy.mockRestore();
    cancelCountInSpy.mockRestore();
    startCountInSpy.mockRestore();
  });

  it('persists and validates metronome and count-in preferences in audioPrefs', () => {
    saveAudioPrefs({
      metronomeEnabled: true,
      metronomeMode: 'downbeat',
      metronomeVolume: 0.45,
      countInBars: 2,
    });
    const loaded = loadAudioPrefs();
    expect(loaded.metronomeEnabled).toBe(true);
    expect(loaded.metronomeMode).toBe('downbeat');
    expect(loaded.metronomeVolume).toBeCloseTo(0.45, 3);
    expect(loaded.countInBars).toBe(2);

    const sanitized = validateAudioPrefs({
      metronomeEnabled: 'yes',
      metronomeMode: 'invalid',
      metronomeVolume: 5,
      countInBars: 99,
    });
    expect(sanitized.metronomeEnabled).toBe(false);
    expect(sanitized.metronomeMode).toBe('beat');
    expect(sanitized.metronomeVolume).toBe(1);
    expect(sanitized.countInBars).toBe(0);
  });

  it('runs count-in before pianoPlayer.play and cancels cleanly on pause, stop, or seek', async () => {
    let resolveCountIn!: (ok: boolean) => void;
    startCountInSpy.mockImplementation(
      () => new Promise<boolean>((resolve) => { resolveCountIn = resolve; }),
    );

    useStudioStore.getState().setCountInBars(1);
    useStudioStore.getState().togglePlay();

    expect(useStudioStore.getState().countingIn).toBe(true);
    expect(startCountInSpy).toHaveBeenCalledTimes(1);
    expect(startCountInSpy.mock.calls[0][0]).toMatchObject({ beatsPerBar: 3, bars: 1, totalBeats: 3 });
    expect(playSpy).not.toHaveBeenCalled();

    // Pause during count-in -> cancels immediately, never calls play
    useStudioStore.getState().togglePlay();
    expect(cancelCountInSpy).toHaveBeenCalled();
    expect(useStudioStore.getState().countingIn).toBe(false);
    expect(useStudioStore.getState().isPlaying).toBe(false);
    resolveCountIn(false);
    await Promise.resolve();
    expect(playSpy).not.toHaveBeenCalled();

    // Seek during count-in -> cancels immediately, does not start playback
    useStudioStore.getState().playFrom(0);
    expect(useStudioStore.getState().countingIn).toBe(true);
    useStudioStore.getState().seekTo(1.5);
    expect(useStudioStore.getState().countingIn).toBe(false);
    expect(useStudioStore.getState().isPlaying).toBe(false);
    expect(seekSpy).toHaveBeenCalledWith(1.5);
    resolveCountIn(false);
    await Promise.resolve();
    expect(playSpy).not.toHaveBeenCalled();

    // Completing count-in starts playback on the downbeat
    useStudioStore.getState().playFrom(1.5);
    resolveCountIn(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(useStudioStore.getState().countingIn).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(playSpy.mock.calls[0][0]).toBe(1.5);
  });

  it('skips count-in when skipCountIn is true (e.g. automatic album transitions)', () => {
    useStudioStore.getState().setCountInBars(2);
    useStudioStore.getState().playFrom(0, { skipCountIn: true });

    expect(startCountInSpy).not.toHaveBeenCalled();
    expect(useStudioStore.getState().countingIn).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(1);
  });

  it('never mixes metronome clicks into offline WAV export even when metronome is enabled', async () => {
    const player = new StudioGrandPianoPlayer();
    player.setMetronomeSettings({ enabled: true, mode: 'beat', volume: 1 });
    player.setBeatGrid([
      { time: 0, scoreTime: 0, bar: 1, beatInBar: 0, beatsPerBar: 4, beatDuration: 0.5, isDownbeat: true },
    ]);

    const offlineCreateOsc = vi.fn();
    class FakeOfflineAudioContext {
      sampleRate: number;
      length: number;
      destination = {};
      createOscillator = offlineCreateOsc;
      createGain = () => ({ gain: { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() }, connect: vi.fn() });
      createBiquadFilter = () => ({ type: 'highshelf', frequency: { value: 0 }, gain: { value: 0 }, Q: { value: 0 }, connect: vi.fn() });
      createWaveShaper = () => ({ curve: null, oversample: 'none', connect: vi.fn() });
      createDynamicsCompressor = () => ({
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 1 },
        attack: { value: 0 },
        release: { value: 0 },
        connect: vi.fn(),
      });
      createBuffer = (_ch: number, len: number) => ({
        length: len,
        sampleRate: this.sampleRate,
        numberOfChannels: 2,
        getChannelData: () => new Float32Array(len),
      });
      createBufferSource = () => ({ buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() });
      constructor(_ch: number, length: number, sampleRate: number) {
        this.length = length;
        this.sampleRate = sampleRate;
      }
      async startRendering() {
        return this.createBuffer(2, this.length) as unknown as AudioBuffer;
      }
    }

    const origOffline = globalThis.OfflineAudioContext;
    (globalThis as unknown as Record<string, unknown>).OfflineAudioContext = FakeOfflineAudioContext;
    try {
      await player.renderOfflineAudio([{ p: 60, s: 0, d: 0.5, v: 80 }], 1.0, 0, 0);
      expect(offlineCreateOsc).not.toHaveBeenCalled();
    } finally {
      (globalThis as unknown as Record<string, unknown>).OfflineAudioContext = origOffline;
    }
  });
});
