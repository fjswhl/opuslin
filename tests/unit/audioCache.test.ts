import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUDIO_PREFS_KEY,
  DEFAULT_HALL_ID,
  DEFAULT_RESONANCE_AMOUNT,
  DEFAULT_REVERB_WET,
  DEFAULT_RUBATO_CFG,
  DEFAULT_RUBATO_STYLE_ID,
  DEFAULT_TIMBRE_ID,
} from '@/engine/audioDefaults';
import {
  createCachedAudioTransport,
  getCachedAudioUrl,
  getCachedDuration,
  getCachedMeta,
  getCachedScoreIds,
  getCachedSocialArtwork,
  hasAudioCache,
  isCacheEligible,
  isCacheEligibleWithStoredPrefs,
  type CachedAudioElementLike,
} from '@/engine/audioCache';

function installMemoryStorage() {
  const map = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return [...map.keys()][i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
  vi.stubGlobal('localStorage', storage);
  return map;
}

class FakeAudioElement implements CachedAudioElementLike {
  src = '';
  preload = 'none';
  currentTime = 0;
  duration = Number.NaN;
  paused = true;
  ended = false;
  readyState = 0;
  networkState = 1;
  readonly NETWORK_IDLE = 1;
  playbackRate = 1;
  error: MediaError | null = null;
  played = { length: 0 };
  dataset: DOMStringMap = {} as DOMStringMap;
  private listeners = new Map<string, Set<EventListener>>();
  loadCalls = 0;
  playCalls = 0;
  pauseCalls = 0;
  playRejectWith: unknown = null;

  hasAttribute(name: string): boolean {
    return name === 'src' ? Boolean(this.src) : false;
  }
  removeAttribute(name: string): void {
    if (name === 'src') this.src = '';
  }
  load(): void {
    this.loadCalls++;
  }
  play(): Promise<void> {
    this.playCalls++;
    if (this.playRejectWith !== null) {
      return Promise.reject(this.playRejectWith);
    }
    this.paused = false;
    this.ended = false;
    this.dispatch('play');
    return Promise.resolve();
  }
  pause(): void {
    this.pauseCalls++;
    const wasPlaying = !this.paused;
    this.paused = true;
    if (wasPlaying) this.dispatch('pause');
  }
  addEventListener(type: string, listener: EventListener): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
  }
  removeEventListener(type: string, listener: EventListener): void {
    this.listeners.get(type)?.delete(listener);
  }
  dispatch(type: string): void {
    const evt = { type } as Event;
    for (const fn of this.listeners.get(type) ?? []) {
      fn(evt);
    }
  }
}

describe('audioCache registry & eligibility predicate', () => {
  beforeEach(() => {
    installMemoryStorage();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('recognizes all 6 pre-rendered pieces with valid URLs, durations, metadata, and social artwork', () => {
    const ids = getCachedScoreIds();
    expect(ids).toHaveLength(6);
    for (const id of ids) {
      expect(hasAudioCache(id)).toBe(true);
      expect(getCachedAudioUrl(id)).toBeTruthy();
      expect(getCachedDuration(id)).toBeGreaterThan(60);
      expect(getCachedMeta(id)?.score).toBe(id);
      expect(getCachedSocialArtwork(id)).toBe(`/social/${id}.jpg`);
    }
    expect(hasAudioCache('chopin_op9_1')).toBe(false);
    expect(hasAudioCache('')).toBe(false);
    expect(hasAudioCache(null)).toBe(false);
    expect(getCachedSocialArtwork('chopin_op9_1')).toBeUndefined();
  });

  it('returns true only when piece is cached and all playback settings match pre-rendered defaults', () => {
    const base = {
      scoreId: 'chopin_op9_2',
      activeTrack: 'final_restored' as const,
      semitones: 0,
      hasArrangement: false,
      rubatoStyleId: DEFAULT_RUBATO_STYLE_ID,
      rubatoCfgScale: DEFAULT_RUBATO_CFG,
      activeTimbreId: DEFAULT_TIMBRE_ID,
      activeHallId: DEFAULT_HALL_ID,
      reverbWet: DEFAULT_REVERB_WET,
      resonanceAmount: DEFAULT_RESONANCE_AMOUNT,
    };

    expect(isCacheEligible(base)).toBe(true);
    expect(isCacheEligible({ scoreId: 'clair_de_lune' })).toBe(true);

    // Every disqualifying condition must flip eligibility to false
    expect(isCacheEligible({ ...base, scoreId: 'beethoven_fur_elise' })).toBe(false);
    expect(isCacheEligible({ ...base, isCustomOrImported: true })).toBe(false);
    expect(isCacheEligible({ ...base, isMultiInstrument: true })).toBe(false);
    expect(isCacheEligible({ ...base, isStudioCustomTake: true })).toBe(false);
    expect(isCacheEligible({ ...base, activeTrack: 'score' })).toBe(false);
    expect(isCacheEligible({ ...base, semitones: 2 })).toBe(false);
    expect(isCacheEligible({ ...base, semitones: -3 })).toBe(false);
    expect(isCacheEligible({ ...base, hasArrangement: true })).toBe(false);
    expect(isCacheEligible({ ...base, rubatoStyleId: 6 })).toBe(false);
    expect(isCacheEligible({ ...base, rubatoCfgScale: 1.5 })).toBe(false);
    expect(isCacheEligible({ ...base, activeTimbreId: 'fazioli_f308' })).toBe(false);
    expect(isCacheEligible({ ...base, activeHallId: 'french_salon' })).toBe(false);
    expect(isCacheEligible({ ...base, reverbWet: 0.45 })).toBe(false);
    expect(isCacheEligible({ ...base, resonanceAmount: 0.8 })).toBe(false);
  });

  it('checks persisted localStorage audioPrefs in isCacheEligibleWithStoredPrefs', () => {
    expect(isCacheEligibleWithStoredPrefs('clair_de_lune')).toBe(true);

    localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify({ activeTimbreId: 'fazioli_f308' }));
    expect(isCacheEligibleWithStoredPrefs('clair_de_lune')).toBe(false);

    localStorage.setItem(
      AUDIO_PREFS_KEY,
      JSON.stringify({ activeTimbreId: DEFAULT_TIMBRE_ID, rubatoStyleId: 1 }),
    );
    expect(isCacheEligibleWithStoredPrefs('clair_de_lune')).toBe(false);

    // Explicit overrides can supersede stored prefs (e.g. testing style 0 explicitly)
    expect(isCacheEligibleWithStoredPrefs('clair_de_lune', { rubatoStyleId: 0 })).toBe(true);
  });
});

describe('CachedAudioTransport', () => {
  it('assigns src synchronously, queues pending seek with microsecond ceiling, and applies on loadedmetadata', async () => {
    let clockMs = 1000;
    const transport = createCachedAudioTransport({
      now: () => clockMs,
      getAudioUrl: (id) => `/recordings/${id}.mp3`,
      getFallbackDuration: () => 200,
    });
    const el = new FakeAudioElement();
    transport.mount(el);

    const ok = await transport.play('clair_de_lune', 12.1234561);
    expect(ok).toBe(true);
    expect(el.src).toBe('/recordings/clair_de_lune.mp3');
    expect(el.dataset.score).toBe('clair_de_lune');
    // Before metadata arrives, currentTime returns pending microsecond-ceiled value
    expect(transport.getCurrentTime()).toBeCloseTo(12.123457, 6);

    el.readyState = 2;
    el.duration = 245.65;
    el.dispatch('loadedmetadata');
    expect(el.currentTime).toBeCloseTo(12.123457, 6);
    expect(transport.getDuration()).toBe(245.65);

    // Smooth wall-clock anchor activates after steady playback updates
    el.dispatch('playing');
    el.currentTime = 12.5;
    clockMs = 1500;
    expect(transport.getCurrentTime()).toBeCloseTo(12.5, 2);
    el.currentTime = 12.7;
    clockMs = 1700;
    expect(transport.getPlaybackOriginMs()).not.toBeNull();
    clockMs = 1730;
    expect(transport.getCurrentTime()).toBeCloseTo(12.73, 2);
  });

  it('suppresses onPause callback during silent transport switch but forwards real external OS pauses', async () => {
    const onPause = vi.fn();
    const transport = createCachedAudioTransport({
      getAudioUrl: (id) => `/recordings/${id}.mp3`,
      getFallbackDuration: () => 180,
    });
    transport.setCallbacks({ onPause });
    const el = new FakeAudioElement();
    el.readyState = 2;
    transport.mount(el);

    await transport.play('chopin_op9_2');
    // Silent pause during 'media-element' -> 'webaudio' promotion must NOT fire onPause
    transport.pause({ silent: true });
    expect(onPause).not.toHaveBeenCalled();

    // Restart and trigger an external OS pause directly on the audio element
    await transport.play('chopin_op9_2');
    el.pause();
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onPause).toHaveBeenCalledWith('chopin_op9_2', 0);
  });

  it('aborts stalled fetch on pause when readyState is 0 and cleans up on unmount', async () => {
    const transport = createCachedAudioTransport({
      getAudioUrl: (id) => `/recordings/${id}.mp3`,
      getFallbackDuration: () => 140,
    });
    const el = new FakeAudioElement();
    transport.mount(el);

    await transport.play('bach_wtc1_prelude1', 15);
    expect(el.readyState).toBe(0);
    transport.pause();
    expect(el.src).toBe('');
    expect(el.loadCalls).toBeGreaterThanOrEqual(1);
    expect(transport.getCurrentTime()).toBeCloseTo(15, 4);

    transport.mount(null);
    expect(transport.getElement()).toBeNull();
  });
});
