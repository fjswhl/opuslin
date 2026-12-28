import durations from '../assets/records/full/durations.json';
import { albums } from '../store/featured';
import { clampPlaybackRate, DEFAULT_PLAYBACK_RATE } from '../store/playbackRate';
import {
  DEFAULT_HALL_ID,
  DEFAULT_RESONANCE_AMOUNT,
  DEFAULT_REVERB_WET,
  DEFAULT_RUBATO_CFG,
  DEFAULT_RUBATO_STYLE_ID,
  DEFAULT_TIMBRE_ID,
  readRawAudioPrefs,
} from './audioDefaults';

export type CachedScoreMeta = (typeof albums)[number];

const mp3Urls = import.meta.glob<string>('../assets/records/full/*.mp3', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});

const durationMap = durations as Record<string, number>;
const indexById = new Map<string, number>(albums.map((a, i) => [a.score, i]));

export const getCachedAudioUrl = (scoreId: string): string | undefined =>
  mp3Urls['../assets/records/full/' + scoreId + '.mp3'];

export const hasAudioCache = (scoreId?: string | null): scoreId is string =>
  Boolean(scoreId && Object.hasOwn(durationMap, scoreId) && getCachedAudioUrl(scoreId));

export const getCachedDuration = (scoreId: string): number | undefined => {
  const d = durationMap[scoreId];
  return Number.isFinite(d) && d > 0 ? d : undefined;
};

export const getCachedIndex = (scoreId: string): number => indexById.get(scoreId) ?? -1;

export const getCachedMeta = (scoreId: string): CachedScoreMeta | undefined => {
  const i = indexById.get(scoreId);
  return i === undefined ? undefined : albums[i];
};

export const getCachedSocialArtwork = (scoreId: string): string | undefined =>
  hasAudioCache(scoreId) ? `/social/${scoreId}.jpg` : undefined;

export const getCachedScoreIds = (): readonly string[] => albums.map((a) => a.score);

export interface CacheEligibilityInput {
  scoreId?: string | null;
  isCustomOrImported?: boolean;
  isMultiInstrument?: boolean;
  isStudioCustomTake?: boolean;
  activeTrack?: 'final_restored' | 'score';
  semitones?: number;
  hasArrangement?: boolean;
  rubatoStyleId?: number;
  rubatoCfgScale?: number;
  activeTimbreId?: string;
  activeHallId?: string;
  reverbWet?: number;
  resonanceAmount?: number;
}

const EPS = 1e-3;
const eq = (v: number | undefined, d: number) => Math.abs((v ?? d) - d) <= EPS;

export function isCacheEligible(i: CacheEligibilityInput): boolean {
  return (
    hasAudioCache(i.scoreId) &&
    !i.isCustomOrImported &&
    !i.isMultiInstrument &&
    !i.isStudioCustomTake &&
    (i.activeTrack ?? 'final_restored') === 'final_restored' &&
    !(i.semitones ?? 0) &&
    !i.hasArrangement &&
    (i.rubatoStyleId ?? DEFAULT_RUBATO_STYLE_ID) === DEFAULT_RUBATO_STYLE_ID &&
    eq(i.rubatoCfgScale, DEFAULT_RUBATO_CFG) &&
    (i.activeTimbreId ?? DEFAULT_TIMBRE_ID) === DEFAULT_TIMBRE_ID &&
    (i.activeHallId ?? DEFAULT_HALL_ID) === DEFAULT_HALL_ID &&
    eq(i.reverbWet, DEFAULT_REVERB_WET) &&
    eq(i.resonanceAmount, DEFAULT_RESONANCE_AMOUNT)
  );
}

export function isCacheEligibleWithStoredPrefs(
  scoreId?: string | null,
  overrides?: Omit<CacheEligibilityInput, 'scoreId'>,
): boolean {
  return (
    hasAudioCache(scoreId) && isCacheEligible({ ...readRawAudioPrefs(), scoreId, ...overrides })
  );
}

export interface CachedAudioElementLike {
  src: string;
  preload: string;
  currentTime: number;
  readonly duration: number;
  readonly paused: boolean;
  readonly ended: boolean;
  readonly readyState: number;
  readonly networkState: number;
  readonly NETWORK_IDLE: number;
  playbackRate: number;
  defaultPlaybackRate?: number;
  preservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
  mozPreservesPitch?: boolean;
  readonly error: MediaError | null;
  readonly played: { readonly length: number };
  readonly dataset: DOMStringMap;
  hasAttribute(name: string): boolean;
  removeAttribute(name: string): void;
  load(): void;
  play(): Promise<void> | void;
  pause(): void;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}

export interface CachedAudioCallbacks {
  onPlay?: (scoreId: string) => void;
  onPlaying?: (scoreId: string) => void;
  onWaiting?: (scoreId: string) => void;
  onPause?: (scoreId: string, timeSec: number) => void;
  onEnded?: (scoreId: string) => void;
  onTimeUpdate?: (scoreId: string, timeSec: number) => void;
  onSeeked?: (scoreId: string, timeSec: number) => void;
  onError?: (scoreId: string, error: MediaError | null) => void;
}

export interface CachedAudioTransportDeps {
  now?: () => number;
  getAudioUrl?: (scoreId: string) => string | undefined;
  getFallbackDuration?: (scoreId: string) => number | undefined;
}

export interface CachedAudioTransport {
  setCallbacks(callbacks: CachedAudioCallbacks): void;
  mount(element: CachedAudioElementLike | null): void;
  getElement(): CachedAudioElementLike | null;
  getActiveScoreId(): string | null;
  subscribeClock(listener: () => void): () => void;
  select(scoreId: string, initialTime?: number): CachedAudioElementLike | null;
  applyPendingSeek(): void;
  play(scoreId: string, fromSec?: number): Promise<boolean>;
  pause(options?: { silent?: boolean }): void;
  stop(resetZero?: boolean, options?: { silent?: boolean }): void;
  seek(timeSec: number): void;
  setPlaybackRate(rate: number): void;
  getPlaybackRate(): number;
  getCurrentTime(): number;
  getPlaybackOriginMs(): number | null;
  getDuration(): number;
}

const EVENTS = [
  'loadedmetadata',
  'timeupdate',
  'seeked',
  'play',
  'playing',
  'pause',
  'waiting',
  'ended',
  'error',
  'ratechange',
] as const;

export function createCachedAudioTransport(
  deps: CachedAudioTransportDeps = {},
): CachedAudioTransport {
  const now =
    deps.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const getUrl = deps.getAudioUrl ?? getCachedAudioUrl;
  const getDur = deps.getFallbackDuration ?? getCachedDuration;

  let el: CachedAudioElementLike | null = null;
  let scoreId: string | null = null;
  let pending: number | undefined;
  let playSeq = 0;
  let waiting = false;
  let suppressed: string | null = null;
  let rate = DEFAULT_PLAYBACK_RATE;
  let cb: CachedAudioCallbacks = {};
  const listeners = new Set<() => void>();

  let originMs: number | null = null;
  let lastRaw = -1;
  let lastPerf = 0;
  let lastRate = DEFAULT_PLAYBACK_RATE;

  const reset = () => {
    originMs = null;
    lastRaw = -1;
    lastPerf = 0;
    lastRate = rate;
  };
  const notify = () => {
    for (const fn of listeners)
      try {
        fn();
      } catch {}
  };
  const run = (fn: () => void) => {
    try {
      fn();
    } catch {}
  };

  const applyRate = (node: CachedAudioElementLike | null, nextRate: number) => {
    if (!node) return;
    const c = clampPlaybackRate(nextRate);
    run(() => {
      node.preservesPitch = node.webkitPreservesPitch = node.mozPreservesPitch = true;
      node.defaultPlaybackRate = node.playbackRate = c;
    });
  };

  const sample = () => {
    if (pending !== undefined) return { now: pending, origin: null as number | null };
    if (!el || !scoreId || el.dataset.score !== scoreId) {
      reset();
      return { now: 0, origin: null };
    }
    const raw = el.currentTime || 0;
    const effectiveRate = el.playbackRate > 0 ? el.playbackRate : rate;
    const perf = now();
    if (el.paused || el.ended || waiting || el.readyState < 2 || !(effectiveRate > 0)) {
      originMs = null;
      lastRaw = raw;
      lastPerf = perf;
      lastRate = effectiveRate;
      return { now: raw, origin: null };
    }
    if (lastRaw < 0 || effectiveRate !== lastRate) {
      originMs = null;
      lastRaw = raw;
      lastPerf = perf;
      lastRate = effectiveRate;
      return { now: raw, origin: null };
    }
    if (raw !== lastRaw) {
      const est = perf - (raw / effectiveRate) * 1000;
      if (originMs === null || Math.abs(est - originMs) > 45) originMs = est;
      lastRaw = raw;
      lastPerf = perf;
    } else if (originMs !== null && perf - lastPerf > 300) originMs = null;
    if (originMs !== null) {
      const smooth = Math.max(0, ((perf - originMs) / 1000) * effectiveRate);
      return {
        now: Math.max(raw - 0.08 * effectiveRate, Math.min(raw + 0.08 * effectiveRate, smooth)),
        origin: originMs,
      };
    }
    return { now: raw, origin: null };
  };

  const getCurrentTime = () => sample().now;
  const getDuration = () =>
    el && scoreId && el.dataset.score === scoreId && Number.isFinite(el.duration) && el.duration > 0
      ? el.duration
      : scoreId
        ? (getDur(scoreId) ?? 0)
        : 0;

  const applyPendingSeek = () => {
    if (el && pending !== undefined && el.readyState >= 1) {
      el.currentTime = pending;
      pending = undefined;
      reset();
      notify();
    }
  };

  const select = (id: string, initial?: number) => {
    const url = getUrl(id);
    if (!url) return null;
    scoreId = id;
    if (!el) {
      if (initial !== undefined) pending = initial;
      return null;
    }
    if (el.dataset.score !== id || el.error || !el.hasAttribute('src')) {
      const retry = el.dataset.score === id;
      if (!el.paused) {
        suppressed = el.dataset.score || id;
        run(() => el!.pause());
      }
      pending = initial !== undefined ? initial : retry ? getCurrentTime() : undefined;
      reset();
      el.dataset.score = id;
      el.preload = 'none';
      el.src = url;
      applyRate(el, rate);
    } else if (initial !== undefined) seek(initial);
    return el;
  };

  const seek = (sec: number) => {
    if (!scoreId) return;
    const node = select(scoreId);
    const dur = getDuration();
    pending = Math.ceil(Math.max(0, dur > 0 ? Math.min(dur, sec) : sec) * 1e6) / 1e6;
    reset();
    if (node) {
      node.preload = 'auto';
      applyPendingSeek();
      if (node.networkState === node.NETWORK_IDLE && !node.readyState) run(() => node.load());
    }
    notify();
  };

  const pause = (opts?: { silent?: boolean }) => {
    playSeq++;
    const wasWaiting = waiting;
    waiting = false;
    reset();
    if (!el) return;
    if (opts?.silent) suppressed = el.dataset.score || scoreId;
    run(() => el!.pause());
    if (wasWaiting && !el.readyState) {
      pending = getCurrentTime();
      run(() => {
        el!.removeAttribute('src');
        el!.load();
      });
    }
    notify();
  };

  const stop = (resetZero = false, opts?: { silent?: boolean }) => {
    pause(opts);
    if (resetZero) {
      pending = 0;
      if (el && el.readyState >= 1) {
        run(() => {
          el!.currentTime = 0;
        });
        pending = undefined;
      }
      reset();
      notify();
    }
  };

  const play = (id: string, fromSec?: number): Promise<boolean> => {
    const node = select(id, fromSec);
    if (!node) return Promise.resolve(false);
    suppressed = null;
    const seq = ++playSeq;
    waiting = node.paused;
    applyRate(node, rate);
    if (fromSec !== undefined) seek(fromSec);
    else if (node.ended) {
      node.currentTime = 0;
      reset();
    }
    const fail = () => {
      if (seq === playSeq) {
        waiting = false;
        cb.onError?.(id, node.error);
      }
      return false;
    };
    try {
      const res = node.play();
      return res && typeof res.then === 'function'
        ? res.then(() => seq === playSeq, fail)
        : Promise.resolve(true);
    } catch {
      return Promise.resolve(fail());
    }
  };

  const onEvent: EventListener = (e) => {
    if (!el) return;
    const id = el.dataset.score;
    if (!id || id !== scoreId) return;
    const t = e.type;
    if (t === 'loadedmetadata') {
      applyPendingSeek();
      applyRate(el, rate);
      return notify();
    }
    if (t === 'timeupdate') {
      cb.onTimeUpdate?.(id, getCurrentTime());
      return notify();
    }
    if (t === 'seeked') {
      reset();
      cb.onSeeked?.(id, getCurrentTime());
      return notify();
    }
    if (t === 'ratechange') {
      reset();
      return notify();
    }
    if (t === 'play') {
      if (!el.paused) {
        applyRate(el, rate);
        suppressed = null;
        cb.onPlay?.(id);
        notify();
      }
      return;
    }
    if (t === 'playing') {
      waiting = false;
      suppressed = null;
      cb.onPlaying?.(id);
      return notify();
    }
    if (t === 'waiting') {
      if (!el.paused) {
        waiting = true;
        cb.onWaiting?.(id);
      }
      return;
    }
    if (t === 'pause') {
      waiting = false;
      reset();
      if (suppressed === id) {
        suppressed = null;
        return;
      }
      if (el.paused) {
        cb.onPause?.(id, el.currentTime || 0);
        notify();
      }
      return;
    }
    if (t === 'ended') {
      waiting = false;
      reset();
      cb.onEnded?.(id);
      return notify();
    }
    if (t === 'error' && el.error) {
      waiting = false;
      reset();
      cb.onError?.(id, el.error);
    }
  };

  const mount = (node: CachedAudioElementLike | null) => {
    if (el === node) return;
    if (el) {
      for (const t of EVENTS) el.removeEventListener(t, onEvent);
      playSeq++;
      suppressed = scoreId;
      run(() => {
        el!.pause();
        el!.removeAttribute('src');
        delete el!.dataset.score;
      });
      pending = undefined;
      reset();
    }
    el = node;
    if (node) {
      for (const t of EVENTS) node.addEventListener(t, onEvent);
      applyRate(node, rate);
    }
  };

  const setPlaybackRate = (nextRate: number) => {
    const clamped = clampPlaybackRate(nextRate);
    const changed = Math.abs(clamped - rate) >= 1e-4;
    rate = clamped;
    applyRate(el, clamped);
    if (changed) {
      reset();
      notify();
    }
  };

  return {
    setCallbacks: (n) => {
      cb = n;
    },
    mount,
    getElement: () => el,
    getActiveScoreId: () => scoreId,
    subscribeClock: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    select,
    applyPendingSeek,
    play,
    pause,
    stop,
    seek,
    setPlaybackRate,
    getPlaybackRate: () => rate,
    getCurrentTime,
    getPlaybackOriginMs: () => sample().origin,
    getDuration,
  };
}

export const cachedAudio = createCachedAudioTransport();
