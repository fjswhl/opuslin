import { Midi } from '@tonejs/midi';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SimpleNote } from '@/engine/arpeggio';
import { getCachedScoreIds, isCacheEligible } from '@/engine/audioCache';
import { pianoPlayer } from '@/engine/instances';
import { StudioGrandPianoPlayer } from '@/engine/pianoAudio';
import { ScoreAlignmentEngine } from '@/engine/scoreFollow/alignmentEngine';
import { compileScoreForFollow } from '@/engine/scoreFollow/scoreModel';
import { annotatePlaybackHands, isNoteAllowedForHand, staffByMidi } from '@/engine/scoreStructure';
import { useStudioStore } from '@/store/useStudioStore';

function buildTwoHandMidi(): { midi: Midi; notes: SimpleNote[]; duration: number } {
  const midi = new Midi();
  midi.header.setTempo(120);
  const rh = midi.addTrack();
  const lh = midi.addTrack();
  rh.addNote({ midi: 72, time: 0, duration: 1, velocity: 0.8 });
  rh.addNote({ midi: 76, time: 1, duration: 1, velocity: 0.8 });
  lh.addNote({ midi: 48, time: 0, duration: 1, velocity: 0.7 });
  lh.addNote({ midi: 55, time: 1, duration: 1, velocity: 0.7 });
  const notes: SimpleNote[] = [
    { p: 48, s: 0, d: 1, v: 90, scoreTime: 0 },
    { p: 72, s: 0, d: 1, v: 100, scoreTime: 0 },
    { p: 55, s: 1, d: 1, v: 88, scoreTime: 1 },
    { p: 76, s: 1, d: 1, v: 102, scoreTime: 1 },
  ];
  return { midi, notes, duration: 2 };
}

function buildMultiInstrumentMidi(): Midi {
  const midi = new Midi();
  midi.header.setTempo(120);
  const violin = midi.addTrack();
  violin.channel = 0;
  violin.instrument.number = 40;
  violin.addNote({ midi: 72, time: 0, duration: 1, velocity: 0.8 });
  const cello = midi.addTrack();
  cello.channel = 1;
  cello.instrument.number = 42;
  cello.addNote({ midi: 48, time: 0, duration: 1, velocity: 0.8 });
  return midi;
}

describe('per-hand playback classification and filtering', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    useStudioStore.setState({
      isMultiInstrument: false,
      handPracticeMode: 'both',
      isPlaying: false,
    });
    pianoPlayer.setHandMode('both');
  });

  it('annotates playback notes with handsFor without mutating original note objects or arrays', () => {
    const { midi, notes } = buildTwoHandMidi();
    const originalSnapshot = notes.map((n) => ({ ...n }));

    const annotated = annotatePlaybackHands(midi, notes, false);
    expect(annotated).not.toBe(notes);
    expect(annotated.map((n) => n.hand)).toEqual(['left', 'right', 'left', 'right']);

    // Stored notes array and objects remain completely untouched
    expect(notes).toEqual(originalSnapshot);
    for (const n of notes) {
      expect(n.hand).toBeUndefined();
    }

    // Multi-instrument returns notes untouched
    expect(annotatePlaybackHands(midi, notes, true)).toBe(notes);
  });

  it('respects MusicXML staffByMidi metadata and middle-C fallback in isNoteAllowedForHand', () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const tr = midi.addTrack();
    // High pitch (C5=72) explicitly on staff 2 (left hand)
    tr.addNote({ midi: 72, ticks: 0, durationTicks: 480, velocity: 0.8 });
    staffByMidi.set(midi, new Map([['0/72', 2]]));

    const notes: SimpleNote[] = [{ p: 72, s: 0, d: 0.5, v: 90, scoreTime: 0 }];
    const annotated = annotatePlaybackHands(midi, notes, false);
    expect(annotated[0].hand).toBe('left');
    expect(isNoteAllowedForHand(annotated[0], 'lh')).toBe(true);
    expect(isNoteAllowedForHand(annotated[0], 'rh')).toBe(false);
    expect(isNoteAllowedForHand(annotated[0], 'both')).toBe(true);

    // Fallback when hand is undefined uses middle C (p < 60 => left)
    expect(isNoteAllowedForHand({ p: 59 }, 'lh')).toBe(true);
    expect(isNoteAllowedForHand({ p: 59 }, 'rh')).toBe(false);
    expect(isNoteAllowedForHand({ p: 60 }, 'rh')).toBe(true);
    expect(isNoteAllowedForHand({ p: 60 }, 'lh')).toBe(false);
  });

  it('filters Engine A preview playback by hand while preserving piece duration', async () => {
    vi.stubGlobal('window', globalThis);
    const player = new StudioGrandPianoPlayer();
    const { midi, notes, duration } = buildTwoHandMidi();
    const annotated = annotatePlaybackHands(midi, notes, false);

    const triggeredPitches: number[] = [];
    const fakeCtx = {
      state: 'running',
      currentTime: 0,
      sampleRate: 48000,
      resume: vi.fn(async () => {}),
    } as unknown as AudioContext;

    const internal = player as unknown as {
      activeEngine: 'preview' | 'sf2';
      ready: boolean;
      ctx: AudioContext | null;
      dryBus: GainNode | null;
      ensurePreviewChain: () => Promise<AudioContext>;
      setPreviewConnected: (on: boolean) => void;
      triggerPreviewNote: (
        ctx: BaseAudioContext,
        dest: AudioNode,
        p: number,
        v: number,
        t: number,
        d: number,
        trackLive: boolean,
      ) => void;
    };
    internal.activeEngine = 'preview';
    internal.ready = true;
    internal.ctx = fakeCtx;
    internal.dryBus = {} as GainNode;
    internal.ensurePreviewChain = vi.fn(async () => fakeCtx);
    internal.setPreviewConnected = vi.fn();
    internal.triggerPreviewNote = vi.fn((_ctx, _dest, p) => {
      triggeredPitches.push(p);
    });

    player.setTrack(annotated, duration);
    player.setHandMode('lh');
    await player.play(0);

    expect(triggeredPitches).toEqual([48]);
    expect((player as unknown as { duration: number }).duration).toBe(duration);
    player.stop(true);

    triggeredPitches.length = 0;
    player.setHandMode('rh');
    await player.play(0);
    expect(triggeredPitches).toEqual([72]);
    expect((player as unknown as { duration: number }).duration).toBe(duration);
    player.stop(true);
  });

  it('posts setHandMode to SF2 worker and triggers scheduleParamResync within 150ms without resetting playhead', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const player = new StudioGrandPianoPlayer();
    const postMessage = vi.fn();
    const playSpy = vi.spyOn(player, 'play').mockResolvedValue(undefined);
    vi.spyOn(player, 'getCurrentTime').mockReturnValue(14.5);

    const internal = player as unknown as {
      synthWorker: { postMessage: typeof postMessage };
      activeEngine: 'preview' | 'sf2';
      isPlaying: boolean;
    };
    internal.synthWorker = { postMessage };
    internal.activeEngine = 'sf2';
    internal.isPlaying = true;

    player.setHandMode('rh');
    expect(postMessage).toHaveBeenCalledWith({ type: 'setHandMode', handMode: 'rh' });
    expect(playSpy).not.toHaveBeenCalled();

    // Resync fires at 120 ms (within 150 ms budget) at current playhead (14.5s, NOT 0)
    vi.advanceTimersByTime(150);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(playSpy).toHaveBeenCalledWith(14.5, undefined);
  });

  it('resets and guards handPracticeMode on multi-instrument scores while keeping MIDI export two-handed', () => {
    const { midi } = buildTwoHandMidi();
    const setHandSpy = vi.spyOn(pianoPlayer, 'setHandMode');

    useStudioStore.getState().openPerformanceMidi(midi, 'Two-Hand Piece', null);
    useStudioStore.getState().setHandPracticeMode('lh');
    expect(useStudioStore.getState().handPracticeMode).toBe('lh');
    expect(setHandSpy).toHaveBeenCalledWith('lh');

    // Exporting MIDI while LH is selected still exports all 4 notes (both hands)
    const exported = new Midi(useStudioStore.getState().activeMidi());
    const exportedPitches = exported.tracks.flatMap((tr) => tr.notes.map((n) => n.midi)).sort((a, b) => a - b);
    expect(exportedPitches).toEqual([48, 55, 72, 76]);

    // Opening a multi-instrument score resets handPracticeMode to 'both' and blocks single-hand mode
    const multiMidi = buildMultiInstrumentMidi();
    useStudioStore.getState().openPerformanceMidi(multiMidi, 'String Duo', null);
    expect(useStudioStore.getState().isMultiInstrument).toBe(true);
    expect(useStudioStore.getState().handPracticeMode).toBe('both');

    useStudioStore.getState().setHandPracticeMode('rh');
    expect(useStudioStore.getState().handPracticeMode).toBe('both');
  });

  it('updates ScoreAlignmentEngine handMode live without resetting the session', () => {
    const { midi } = buildTwoHandMidi();
    const timeline = [
      {
        bar: { number: 1, row: 0, page: 0, left: 0, right: 100, top: 0, bottom: 50, moment: 0, end: 2 },
        scoreStart: 0,
        scoreEnd: 2,
        start: 0,
        end: 2,
        cues: [],
        pass: 0,
        nextRowIndex: -1,
      },
    ];
    const compiled = compileScoreForFollow(midi, timeline);
    const engine = new ScoreAlignmentEngine(compiled, 'both');
    expect(engine.getHandMode()).toBe('both');

    engine.setHandMode('lh');
    expect(engine.getHandMode()).toBe('lh');

    engine.setHandMode('rh');
    expect(engine.getHandMode()).toBe('rh');

    engine.setHandMode('both');
    expect(engine.getHandMode()).toBe('both');
  });

  it('marks cached MP3 ineligible when handPracticeMode is single-hand', () => {
    const cachedId = getCachedScoreIds()[0];
    expect(cachedId).toBeTruthy();
    expect(isCacheEligible({ scoreId: cachedId, handPracticeMode: 'both' })).toBe(true);
    expect(isCacheEligible({ scoreId: cachedId, handPracticeMode: 'lh' })).toBe(false);
    expect(isCacheEligible({ scoreId: cachedId, handPracticeMode: 'rh' })).toBe(false);
  });
});
