import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PLAYBACK_RATE,
  MAX_PLAYBACK_RATE,
  MIN_PLAYBACK_RATE,
  PLAYBACK_RATE_PRESETS,
  PLAYBACK_RATE_STEP,
  clampPlaybackRate,
  formatPlaybackRate,
  setSharedPlaybackRate,
} from '@/store/playbackRate';
import { mountAudio, useRecords } from '@/store/recordPlayer';
import { usePlaybackStore } from '@/store/playbackStore';
import { useStudioStore } from '@/store/useStudioStore';
import { pianoPlayer } from '@/engine/instances';
import { StudioGrandPianoPlayer } from '@/engine/pianoAudio';
import { animateCursor } from '@/engine/scoreCursor';

afterEach(() => {
  setSharedPlaybackRate(DEFAULT_PLAYBACK_RATE);
  mountAudio(null);
});

describe('playbackRate helpers and cross-store sync', () => {
  it('clamps and formats playback rates across 50% to 150% with expected presets', () => {
    expect(MIN_PLAYBACK_RATE).toBe(0.5);
    expect(MAX_PLAYBACK_RATE).toBe(1.5);
    expect(PLAYBACK_RATE_STEP).toBe(0.05);
    expect(PLAYBACK_RATE_PRESETS).toEqual([0.5, 0.75, 0.85, 1.0, 1.25, 1.5]);

    expect(clampPlaybackRate(0.2)).toBe(0.5);
    expect(clampPlaybackRate(2.0)).toBe(1.5);
    expect(clampPlaybackRate(Number.NaN)).toBe(1.0);
    expect(clampPlaybackRate(0.7500001)).toBe(0.75);

    expect(formatPlaybackRate(0.5)).toBe('0.5x');
    expect(formatPlaybackRate(0.6)).toBe('0.6x');
    expect(formatPlaybackRate(0.75)).toBe('0.75x');
    expect(formatPlaybackRate(0.85)).toBe('0.85x');
    expect(formatPlaybackRate(1.0)).toBe('1.0x');
    expect(formatPlaybackRate(1.25)).toBe('1.25x');
    expect(formatPlaybackRate(1.5)).toBe('1.5x');
  });

  it('synchronizes playbackRate across useRecords, useStudioStore, pianoPlayer, and HTMLAudioElement with pitch preservation', () => {
    const fakeAudio = {
      paused: true,
      ended: false,
      readyState: 4,
      currentTime: 0,
      playbackRate: 1,
      defaultPlaybackRate: 1,
      preservesPitch: false,
      webkitPreservesPitch: false,
      mozPreservesPitch: false,
      dataset: {} as Record<string, string>,
      pause: vi.fn(),
      removeAttribute: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as HTMLAudioElement & {
      preservesPitch: boolean;
      webkitPreservesPitch: boolean;
      mozPreservesPitch: boolean;
    };

    mountAudio(fakeAudio);
    expect(fakeAudio.preservesPitch).toBe(true);
    expect(fakeAudio.webkitPreservesPitch).toBe(true);
    expect(fakeAudio.playbackRate).toBe(1);
    expect(fakeAudio.defaultPlaybackRate).toBe(1);

    useRecords.getState().setPlaybackRate(0.75);
    expect(useRecords.getState().playbackRate).toBe(0.75);
    expect(usePlaybackStore.getState().playbackRate).toBe(0.75);
    expect(useStudioStore.getState().playbackRate).toBe(0.75);
    expect(pianoPlayer.playbackRate).toBe(0.75);
    expect(fakeAudio.playbackRate).toBe(0.75);
    expect(fakeAudio.defaultPlaybackRate).toBe(0.75);
    expect(fakeAudio.preservesPitch).toBe(true);
    expect(fakeAudio.webkitPreservesPitch).toBe(true);

    useStudioStore.getState().setPlaybackRate(1.25);
    expect(useStudioStore.getState().playbackRate).toBe(1.25);
    expect(usePlaybackStore.getState().playbackRate).toBe(1.25);
    expect(useRecords.getState().playbackRate).toBe(1.25);
    expect(pianoPlayer.playbackRate).toBe(1.25);
    expect(fakeAudio.playbackRate).toBe(1.25);
    expect(fakeAudio.defaultPlaybackRate).toBe(1.25);
  });
});

describe('StudioGrandPianoPlayer playback speed and pitch preservation', () => {
  it('scales SF2 getCurrentTime by playbackRate and re-anchors live speed switches without position jump', () => {
    const player = new StudioGrandPianoPlayer();
    const internal = player as unknown as {
      isPlaying: boolean;
      activeEngine: 'sf2' | 'preview';
      streamClockReady: boolean;
      offsetSec: number;
      genAnchorSongSec: number;
      genAnchorAudioTime: number;
      cachedOriginMs: number | null;
      ctx: { currentTime: number } | null;
      synthWorker: { postMessage: ReturnType<typeof vi.fn> } | null;
      play: (fromSec?: number, onEnd?: () => void) => Promise<void>;
    };

    const postMessage = vi.fn();
    internal.activeEngine = 'sf2';
    internal.isPlaying = true;
    internal.streamClockReady = true;
    internal.offsetSec = 10;
    internal.genAnchorSongSec = 10;
    internal.genAnchorAudioTime = 100;
    internal.cachedOriginMs = null;
    internal.ctx = { currentTime: 104 }; // 4 real seconds elapsed
    internal.synthWorker = { postMessage };

    // At 1.0x: 10 + 4 * 1.0 = 14s
    expect(player.getCurrentTime()).toBeCloseTo(14, 5);

    // Switch live to 0.5x: captures curSongSec = 14, re-anchors, posts to worker, restarts play(14)
    const playSpy = vi.spyOn(player, 'play').mockResolvedValue(undefined);
    player.setPlaybackRate(0.5);

    expect(player.playbackRate).toBe(0.5);
    expect(postMessage).toHaveBeenCalledWith({ type: 'setPlaybackRate', playbackRate: 0.5 });
    expect(playSpy).toHaveBeenCalledWith(14, undefined);
    expect(internal.offsetSec).toBeCloseTo(14, 5);
    expect(internal.genAnchorSongSec).toBeCloseTo(14, 5);
    expect(internal.genAnchorAudioTime).toBe(104);

    // After worker resumes at 0.5x and 4 more real seconds pass (currentTime = 108):
    // song time = 14 + 4 * 0.5 = 16s
    internal.streamClockReady = true;
    internal.ctx.currentTime = 108;
    expect(player.getCurrentTime()).toBeCloseTo(16, 5);

    playSpy.mockRestore();
    player.stop(true);
  });

  it('scales preview note onset and duration timing while keeping sample pitch constant across speeds', async () => {
    const startedNotes: Array<{ startTime: number; stopAt: number; sampleRateRatio: number }> = [];
    const fakeCtx = {
      state: 'running',
      currentTime: 10,
      sampleRate: 48000,
      baseLatency: 0,
      outputLatency: 0,
      destination: {},
      resume: vi.fn(async () => {}),
      createGain: () => ({
        gain: {
          value: 1,
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
          cancelScheduledValues: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      }),
      createBufferSource: () => {
        const entry = { startTime: 0, stopAt: 0, sampleRateRatio: 1 };
        return {
          buffer: null as unknown,
          playbackRate: {
            get value() {
              return entry.sampleRateRatio;
            },
            set value(v: number) {
              entry.sampleRateRatio = v;
            },
          },
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: (when: number) => {
            entry.startTime = when;
            startedNotes.push(entry);
          },
          stop: (when: number) => {
            entry.stopAt = when;
          },
          onended: null as (() => void) | null,
        };
      },
    };

    const player = new StudioGrandPianoPlayer();
    const internal = player as unknown as {
      ctx: typeof fakeCtx;
      dryBus: object;
      activeEngine: 'sf2' | 'preview';
      ready: boolean;
      preview: Array<{
        min: number;
        max: number;
        root: number;
        offset: number;
        buffer: { duration: number };
      }>;
      ensurePreviewChain: () => Promise<typeof fakeCtx>;
    };
    internal.ctx = fakeCtx;
    internal.dryBus = {};
    internal.activeEngine = 'preview';
    internal.ready = true;
    internal.preview = [{ min: 21, max: 108, root: 60, offset: 0, buffer: { duration: 10 } }];
    internal.ensurePreviewChain = async () => fakeCtx;

    // Two notes: middle C (60) at 0s (dur 0.2s) and E4 (64) at 0.3s (dur 0.2s)
    player.setTrack(
      [
        { p: 60, s: 0.0, d: 0.2, v: 80 },
        { p: 64, s: 0.3, d: 0.2, v: 80 },
      ],
      1.0,
    );

    const expectedPitchC4 = 1;
    const expectedPitchE4 = 2 ** ((64 - 60) / 12);

    const prevWindow = globalThis.window;
    if (typeof prevWindow === 'undefined') {
      (
        globalThis as unknown as {
          window: Pick<Window, 'setInterval' | 'clearInterval' | 'setTimeout' | 'clearTimeout'>;
        }
      ).window = {
        setInterval: globalThis.setInterval.bind(globalThis) as unknown as Window['setInterval'],
        clearInterval: globalThis.clearInterval.bind(
          globalThis,
        ) as unknown as Window['clearInterval'],
        setTimeout: globalThis.setTimeout.bind(globalThis) as unknown as Window['setTimeout'],
        clearTimeout: globalThis.clearTimeout.bind(globalThis) as unknown as Window['clearTimeout'],
      };
    }

    try {
      for (const rate of [0.5, 0.75, 1.0, 1.25, 1.5]) {
        startedNotes.length = 0;
        player.setPlaybackRate(rate);
        await player.play(0);

        expect(startedNotes.length).toBe(2);
        // Sample playbackRate (pitch) MUST stay constant regardless of transport speed!
        expect(startedNotes[0].sampleRateRatio).toBeCloseTo(expectedPitchC4, 6);
        expect(startedNotes[1].sampleRateRatio).toBeCloseTo(expectedPitchE4, 6);
        // Onset gap between note 0 (0.0s) and note 1 (0.3s) scales inversely with playbackRate!
        const onsetDelta = startedNotes[1].startTime - startedNotes[0].startTime;
        expect(onsetDelta).toBeCloseTo(0.3 / rate, 4);

        player.stop(true);
      }
    } finally {
      if (typeof prevWindow === 'undefined') {
        delete (globalThis as unknown as { window?: Window }).window;
      }
    }
  });
});

describe('scoreCursor animateCursor playbackRate scaling', () => {
  it('scales animation playbackRate and startTime across 0.5x to 1.5x without cursor jump', () => {
    const fakeAnimation = {
      startTime: null as number | null,
      playbackRate: 1,
      cancel: vi.fn(),
    };
    const line = {
      viewBox: { baseVal: { x: -0.6, y: 0, width: 1.2, height: 10 } },
      style: {} as CSSStyleDeclaration,
      animate: vi.fn(() => fakeAnimation),
    } as unknown as SVGSVGElement;
    const system = {
      getCTM: () => ({ a: 2, d: 2, e: 0, f: 0 }),
    } as unknown as SVGSVGElement;

    const prevRO = globalThis.ResizeObserver;
    const prevDoc = globalThis.document;
    class MockRO {
      observe() {}
      disconnect() {}
    }
    (globalThis as unknown as { ResizeObserver: typeof MockRO }).ResizeObserver = MockRO;

    try {
      (globalThis as unknown as { document: { timeline: { currentTime: number } } }).document = {
        timeline: { currentTime: 10000 },
      };

      const path = [
        { start: 4.0, x: 10, speed: 5, anchor: true },
        { start: 8.0, x: 30, speed: 5, anchor: true },
      ];
      const ctrl = animateCursor(system, line, path);

      // At songSec = 5.0s, wallClock = 10000ms, rate = 0.5x:
      // origin = 10000 - (5.0 / 0.5) * 1000 = 0
      // startTime = origin + 4000 / 0.5 = 8000
      // WAAPI currentTime = (10000 - 8000) * 0.5 = 1000ms (= 5.0s - 4.0s)
      ctrl.sync(5.0, 0, 10000, 0.5);
      expect(fakeAnimation.playbackRate).toBe(0.5);
      expect(fakeAnimation.startTime).toBeCloseTo(8000, 3);

      // Switch to 1.5x at songSec = 5.0s, wallClock = 10000ms:
      // origin = 10000 - (5.0 / 1.5) * 1000 = 6666.667
      // startTime = 6666.667 + 4000 / 1.5 = 9333.333
      // WAAPI currentTime = (10000 - 9333.333) * 1.5 = 1000ms (zero jump!)
      const originAt150 = 10000 - (5.0 / 1.5) * 1000;
      ctrl.sync(5.0, originAt150, 10000, 1.5);
      expect(fakeAnimation.playbackRate).toBe(1.5);
      expect(fakeAnimation.startTime).toBeCloseTo(originAt150 + 4000 / 1.5, 3);
      const waapiCurrentTime = (10000 - fakeAnimation.startTime!) * fakeAnimation.playbackRate;
      expect(waapiCurrentTime).toBeCloseTo(1000, 2);

      ctrl.dispose();
    } finally {
      (globalThis as unknown as { ResizeObserver: typeof prevRO }).ResizeObserver = prevRO;
      (globalThis as unknown as { document: typeof prevDoc }).document = prevDoc;
    }
  });
});
