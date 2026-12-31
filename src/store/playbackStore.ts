import { create } from 'zustand';
import {
  cachedAudio,
  getCachedDuration,
  getCachedIndex,
  getCachedMeta,
  getCachedSocialArtwork,
  isCacheEligibleWithStoredPrefs,
  type CacheEligibilityInput,
  type CachedAudioElementLike,
} from '../engine/audioCache';
import { mediaSession, type MediaSessionActionHandlers, type MediaSessionMetadataInput } from '../engine/mediaSession';
import { defaultModel } from '../engine/performance/types';
import { unlockPlayback } from '../engine/playbackContext';
import { getLocale, isChineseLocale, showsLocalizedComposer, t, useLocale, type MessageKey } from '../i18n';
import { trackPlaybackMilestone } from '../lib/analytics';
import { editorHref, isPublicScoreId } from '../navigation';
import type { PausedAudioNotice } from '../routeAudioPolicy';
import { albums } from './featured';
import {
  clearUnifiedRecent,
  getSavedPosition,
  isPlayer,
  readUnifiedRecent,
  recordRecentPosition,
  recordRoute,
  type RecentPiece,
} from './listeningHistory';
import { cancelStart, finishStart, measureStart } from './playbackMetrics';
import {
  clampPlaybackRate,
  getSharedPlaybackRate,
  setSharedPlaybackRate,
  subscribePlaybackRate,
} from './playbackRate';
import { useScoreStore, type AlbumPlayback, type PlaybackMode, type QueueTrack } from './useScoreStore';

export type PlaybackBackend = 'cache' | 'live' | 'none';
export type PromoteReason = 'style' | 'transpose' | 'track' | 'sound' | 'studio' | 'error';
export type StartupPhase = 'idle' | 'score' | 'soundfont' | 'rubato' | 'buffering' | 'failed';

export interface ActivePieceMeta {
  scoreId: string;
  title: string;
  titleEn?: string;
  artist: string;
  artistEn?: string;
  opus?: string;
  albumTitle?: string;
  albumId?: string;
  artworkUrl?: string;
  coverIndex?: number;
  href: string;
  source: 'catalog' | 'studio' | 'imported' | 'shared';
  keyBadge?: string;
  trackLabel?: string;
}

export interface PlaybackQueue {
  albumId?: string;
  playlistTitle?: string;
  playlistHref?: string;
  tracks?: QueueTrack[];
  ids: string[];
  continuous: boolean;
  shuffleOrder?: string[];
  daCapo?: boolean;
}

export interface PlayPieceOptions {
  meta?: Partial<ActivePieceMeta>;
  queue?: PlaybackQueue | null;
  startAtPlaybackTime?: number;
  startAtScoreTime?: number;
  startAtMeasure?: number;
  forceLive?: boolean;
  eligibility?: Omit<CacheEligibilityInput, 'scoreId'>;
  managedByView?: boolean;
}

export interface PromoteOptions {
  scoreTime?: number;
  autoPlay?: boolean;
  useCachedPerformanceMidi?: boolean;
  managedByView?: boolean;
}

export interface PromoteHandoffSnapshot {
  wasPlaying: boolean;
  cachedTime: number;
  scoreTime: number;
}

export interface LivePlaybackAdapter {
  play: (fromSec?: number) => void | Promise<void>;
  pause: () => void;
  stop: (resetZero?: boolean) => void;
  seek: (sec: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlaybackOriginMs: () => number | null;
  subscribeClock: (listener: () => void) => () => void;
  isReady: () => boolean;
  isLoading: () => boolean;
  retryTimbre: () => Promise<void>;
  loadAndPlayPiece: (
    scoreId: string,
    opts?: {
      startAtPlaybackTime?: number;
      startAtScoreTime?: number;
      startAtMeasure?: number;
      promoteReason?: PromoteReason;
      useCachedPerformanceMidi?: boolean;
      autoPlay?: boolean;
    },
  ) => Promise<void>;
  cancelPendingLoad?: () => void;
}

export interface SyncActiveSessionInput {
  piece: ActivePieceMeta;
  backend: PlaybackBackend;
  duration?: number;
  queue?: PlaybackQueue | null;
  playing?: boolean;
  waiting?: boolean;
  failed?: boolean;
  errorMsg?: string;
  startupPhase?: StartupPhase;
  loadingPct?: number;
  activateMediaSession?: boolean;
}

export interface PlaybackState {
  activePiece: ActivePieceMeta | null;
  backend: PlaybackBackend;
  playing: boolean;
  waiting: boolean;
  failed: boolean;
  errorMsg: string;
  startupPhase: StartupPhase;
  loadingPct?: number;
  duration: number;
  playbackRate: number;
  queue: PlaybackQueue | null;
  recent: RecentPiece[];
  setPlaybackRate: (rate: number) => void;
  playPiece: (scoreId: string, opts?: PlayPieceOptions) => void;
  togglePlayPiece: (scoreId: string, opts?: PlayPieceOptions) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  stop: () => void;
  seek: (sec: number) => void;
  skip: (direction: -1 | 1) => boolean;
  handleEnded: () => void;
  promoteToLive: (reason: PromoteReason, opts?: PromoteOptions) => PromoteHandoffSnapshot | null;
  syncActiveSession: (input: SyncActiveSessionInput) => void;
  updateActivePieceMeta: (patch: Partial<ActivePieceMeta>) => void;
  setQueue: (queue: PlaybackQueue | null) => void;
  clearRecent: (scoreId?: string) => void;
  pauseAndReleaseForCapture: () => PausedAudioNotice | null;
  retry: () => void;
}

const OWNER = 'playback';
let standActive = false;
export function setStandActive(active: boolean): void {
  standActive = active;
}

export function dailyFeaturedIndex(): number {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % albums.length;
}

export function buildFeaturedPicksQueue(): PlaybackQueue {
  return {
    playlistTitle: t('精选演奏'),
    playlistHref: '/picks',
    ids: albums.map((a) => a.score),
    tracks: albums.map((a) => ({ id: a.score, title: t(a.title), subtitle: `${a.artist} · ${a.opus}` })),
    continuous: true,
  };
}

export const queueFromAlbumPlayback = (p?: AlbumPlayback | null): PlaybackQueue | null =>
  p?.ids.length
    ? { albumId: p.albumId, playlistTitle: p.playlistTitle, playlistHref: p.playlistHref, tracks: p.tracks, ids: p.ids, continuous: p.continuous, shuffleOrder: p.shuffleOrder, daCapo: p.daCapo }
    : null;

function shuffle(ids: readonly string[]): string[] {
  const out = ids.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function stepQueueTrack(
  ids: readonly string[],
  cur: string,
  dir: -1 | 1,
  mode: PlaybackMode,
  opts?: { shuffleOrder?: readonly string[]; daCapo?: boolean },
): { nextId: string | null; returning?: boolean; shuffleOrder?: string[] } {
  const n = ids.length;
  if (n < 2) return { nextId: null };
  if (mode === 'shuffle') {
    const ex = opts?.shuffleOrder;
    const order =
      ex && ex.length === n && ex.includes(cur) && ids.every((x) => ex.includes(x))
        ? ex.slice()
        : ids.includes(cur) ? [cur, ...shuffle(ids.filter((x) => x !== cur))] : shuffle(ids);
    const i = order.indexOf(cur);
    if (dir < 0) return { nextId: order[i > 0 ? i - 1 : n - 1], shuffleOrder: order };
    if (i + 1 < n) return { nextId: order[i + 1], shuffleOrder: order };
    const fresh = shuffle(ids);
    if (fresh[0] === cur) [fresh[0], fresh[n - 1]] = [fresh[n - 1], fresh[0]];
    return { nextId: fresh[0], shuffleOrder: fresh };
  }
  const i = ids.indexOf(cur);
  if (i < 0) return { nextId: ids[0] };
  if (dir > 0) return i === n - 1 ? { nextId: ids[0], ...(opts?.daCapo ? { returning: true } : {}) } : { nextId: ids[i + 1] };
  return { nextId: ids[i === 0 ? n - 1 : i - 1] };
}

export function buildPieceMeta(
  scoreId: string,
  p?: Partial<ActivePieceMeta>,
  q?: PlaybackQueue | null,
  prev?: ActivePieceMeta | null,
): ActivePieceMeta {
  const c = getCachedMeta(scoreId);
  const idx = getCachedIndex(scoreId);
  const qt = q?.tracks?.find((x) => x.id === scoreId);
  const same = prev?.scoreId === scoreId ? prev : undefined;
  const source = p?.source ?? same?.source ?? (isPublicScoreId(scoreId) ? 'catalog' : 'imported');
  return {
    scoreId,
    title: p?.title || c?.title || qt?.title || same?.title || scoreId,
    titleEn: p?.titleEn ?? c?.titleEn ?? same?.titleEn,
    artist: p?.artist || c?.composer || qt?.subtitle || same?.artist || '',
    artistEn: p?.artistEn ?? c?.artist ?? same?.artistEn,
    opus: p?.opus ?? c?.opus ?? same?.opus,
    albumTitle: p?.albumTitle ?? q?.playlistTitle ?? same?.albumTitle,
    albumId: p?.albumId ?? q?.albumId ?? same?.albumId,
    artworkUrl: p?.artworkUrl ?? getCachedSocialArtwork(scoreId) ?? same?.artworkUrl,
    coverIndex: p?.coverIndex ?? (idx >= 0 ? idx : same?.coverIndex),
    href: p?.href || same?.href || (source === 'studio' || source === 'shared' ? '/studio' : editorHref(scoreId)),
    source,
    keyBadge: p?.keyBadge ?? same?.keyBadge,
    trackLabel: p?.trackLabel ?? same?.trackLabel,
  };
}

function localizedTitle(p: ActivePieceMeta): string {
  if (!isChineseLocale(getLocale()) && p.titleEn) return p.titleEn;
  return getCachedMeta(p.scoreId) ? t(p.title as MessageKey) : p.title;
}

function localizedArtist(p: ActivePieceMeta): string {
  const c = getCachedMeta(p.scoreId);
  const loc = getLocale();
  if (c) return showsLocalizedComposer(loc) ? t(c.composer as MessageKey) : c.artist;
  return (!showsLocalizedComposer(loc) && p.artistEn) || p.artist || p.artistEn || 'Opuslin';
}

const buildMeta = (p: ActivePieceMeta, q: PlaybackQueue | null): MediaSessionMetadataInput => ({
  title: localizedTitle(p),
  artist: localizedArtist(p),
  album: q?.playlistTitle || p.albumTitle || 'Opuslin',
  artwork: p.artworkUrl ? [p.artworkUrl] : undefined,
});

let live: LivePlaybackAdapter | null = null;
let liveUnsub: (() => void) | null = null;
let liveLoading: Promise<LivePlaybackAdapter | null> | null = null;
let scoreTimeFn: ((t: number) => number) | null = null;
let navFn: ((nextId: string, q: PlaybackQueue, opts: { returning?: boolean }) => void) | null = null;
const clockSubs = new Set<() => void>();
let playSeq = 0;
let lastSaveMs = 0;
let ms30Id: string | null = null;
let msOwned = false;
let historyCleared = false;

const notifyClock = () => { for (const fn of clockSubs) try { fn(); } catch {} };
const setMsState = (s: 'playing' | 'paused') => { if (msOwned) mediaSession.setPlaybackState(OWNER, s); };
const setMsPos = (duration: number, position: number, force = false) => {
  if (msOwned && duration > 0) {
    mediaSession.setPositionState(
      OWNER,
      { duration, position, playbackRate: usePlaybackStore.getState().playbackRate },
      force ? { force: true } : undefined,
    );
  }
};
const startMetric = (src: 'record' | 'score', mode: 'recording' | 'rubato', scoreId: string, seq: number) => {
  if (typeof window === 'undefined') return;
  measureStart(src, { mode, isPublic: isPublicScoreId(scoreId), scoreId }, () => {
    if (seq !== playSeq) return;
    const cur = usePlaybackStore.getState();
    if (!cur.playing && !cur.waiting) return;
    if (cur.backend === 'live') {
      live?.cancelPendingLoad?.();
      live?.pause();
    } else if (cur.backend === 'cache') {
      cachedAudio.pause({ silent: true });
    }
    usePlaybackStore.setState({
      playing: false,
      waiting: false,
      failed: true,
      startupPhase: 'failed',
      loadingPct: undefined,
      errorMsg: t('加载超时，请检查网络后重试。'),
    });
    setMsState('paused');
  });
};

export function registerLivePlaybackAdapter(adapter: LivePlaybackAdapter | null): void {
  liveUnsub?.();
  liveUnsub = null;
  live = adapter;
  if (adapter) liveUnsub = adapter.subscribeClock(() => { if (usePlaybackStore.getState().backend === 'live') notifyClock(); });
}

export const getLivePlaybackAdapter = () => live;
export const registerScoreTimeResolver = (fn: ((t: number) => number) | null) => { scoreTimeFn = fn; };
export const registerQueueNavigationHandler = (fn: typeof navFn) => { navFn = fn; };
export const mountCachedAudio = (el: CachedAudioElementLike | null) => cachedAudio.mount(el);

function prewarmRubatoIfDefault(): void {
  if (defaultModel === 'rubato') {
    void import('../engine/performance/client')
      .then((m) => m.prewarmRubatoWorker())
      .catch(() => {});
  }
}

function ensureLive(): Promise<LivePlaybackAdapter | null> {
  if (live) return Promise.resolve(live);
  return (liveLoading ??= import('../engine/livePlaybackBridge')
    .then((m) => { m.ensureLivePlaybackBridge(); return live; })
    .catch(() => null)
    .finally(() => { liveLoading = null; }));
}

export function getPlaybackTime(): number {
  const { backend, activePiece } = usePlaybackStore.getState();
  if (backend === 'cache') return cachedAudio.getCurrentTime();
  if (backend === 'live') return live?.getCurrentTime() ?? 0;
  return activePiece && cachedAudio.getActiveScoreId() === activePiece.scoreId ? cachedAudio.getCurrentTime() : 0;
}

export function getPlaybackDuration(): number {
  const { backend, duration } = usePlaybackStore.getState();
  if (backend === 'cache') return cachedAudio.getDuration() || duration;
  if (backend === 'live') return live?.getDuration() || duration;
  return duration;
}

export function getPlaybackOriginMs(): number | null {
  const b = usePlaybackStore.getState().backend;
  return b === 'cache' ? cachedAudio.getPlaybackOriginMs() : b === 'live' ? (live?.getPlaybackOriginMs() ?? null) : null;
}

export function getPlaybackRate(): number {
  return usePlaybackStore.getState().playbackRate;
}

export const subscribePlaybackClock = (fn: () => void) => {
  clockSubs.add(fn);
  return () => { clockSubs.delete(fn); };
};

function buildHandlers(): MediaSessionActionHandlers {
  const st = usePlaybackStore.getState();
  const h: MediaSessionActionHandlers = {
    onPlay: () => usePlaybackStore.getState().play(),
    onPause: () => usePlaybackStore.getState().pause(),
    onStop: () => usePlaybackStore.getState().stop(),
    onSeekTo: (s) => usePlaybackStore.getState().seek(s),
    onSeekBackward: (o) => usePlaybackStore.getState().seek(getPlaybackTime() - o),
    onSeekForward: (o) => usePlaybackStore.getState().seek(getPlaybackTime() + o),
  };
  if (st.queue && st.queue.ids.length >= 2) {
    h.onPreviousTrack = () => usePlaybackStore.getState().skip(-1);
    h.onNextTrack = () => usePlaybackStore.getState().skip(1);
  }
  return h;
}

function syncMs(forcePos = false): void {
  const st = usePlaybackStore.getState();
  if (!st.activePiece || st.backend === 'none') return;
  const duration = getPlaybackDuration();
  const position = getPlaybackTime();
  msOwned = true;
  mediaSession.activate({
    owner: OWNER,
    transport: st.backend === 'cache' ? 'media-element' : 'webaudio',
    metadata: buildMeta(st.activePiece, st.queue),
    playbackState: st.playing ? 'playing' : 'paused',
    position: duration > 0 ? { duration, position, playbackRate: st.playbackRate } : undefined,
    handlers: buildHandlers(),
  });
  if (forcePos) setMsPos(duration, position, true);
}

export function saveActivePosition(force = false): void {
  if (historyCleared) return;
  const st = usePlaybackStore.getState();
  const p = st.activePiece;
  if (!p || st.backend === 'none' || !isPublicScoreId(p.scoreId)) return;
  if (st.backend === 'cache' && (cachedAudio.getElement()?.readyState ?? 1) < 1) return;
  const time = getPlaybackTime();
  const dur = getPlaybackDuration();
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!force && now - lastSaveMs < 15_000) return;
  if (time < 1 && !(dur > 0 && time >= dur - 0.5)) return;
  lastSaveMs = now;
  const next = recordRecentPosition(
    { scoreId: p.scoreId, title: p.title, titleEn: p.titleEn, artist: p.artist || p.artistEn, opus: p.opus, time, duration: dur > 0 ? dur : undefined },
    st.recent,
  );
  if (force || st.recent[0]?.scoreId !== next[0]?.scoreId || next.length !== st.recent.length) {
    usePlaybackStore.setState({ recent: next });
  }
}

function initState() {
  const recent = readUnifiedRecent();
  const path = typeof location !== 'undefined' ? location.pathname : '/';
  const route = recordRoute(
    isPlayer(path) ? path : (typeof location !== 'undefined' ? location.hash : ''),
    typeof location !== 'undefined' ? location.search : '',
  );
  if (route.index >= 0) {
    const id = albums[route.index].score;
    const queue = buildFeaturedPicksQueue();
    return { activePiece: buildPieceMeta(id, undefined, queue), duration: getCachedDuration(id) ?? 0, queue, recent };
  }
  const r = recent[0];
  if (r) {
    const queue = getCachedIndex(r.scoreId) >= 0 ? buildFeaturedPicksQueue() : null;
    return { activePiece: buildPieceMeta(r.scoreId, r, queue), duration: r.duration ?? getCachedDuration(r.scoreId) ?? 0, queue, recent };
  }
  const id = albums[dailyFeaturedIndex()].score;
  const queue = buildFeaturedPicksQueue();
  return { activePiece: buildPieceMeta(id, undefined, queue), duration: getCachedDuration(id) ?? 0, queue, recent };
}

const sameArr = (a?: readonly string[], b?: readonly string[]) =>
  a === b || (Boolean(a && b) && a!.length === b!.length && a!.every((v, i) => v === b![i]));

const sameQueue = (a: PlaybackQueue | null, b: PlaybackQueue | null) =>
  a === b || (Boolean(a && b) &&
    a!.albumId === b!.albumId && a!.playlistTitle === b!.playlistTitle && a!.playlistHref === b!.playlistHref &&
    a!.continuous === b!.continuous && a!.daCapo === b!.daCapo &&
    sameArr(a!.ids, b!.ids) && sameArr(a!.shuffleOrder, b!.shuffleOrder) &&
    (a!.tracks?.length ?? 0) === (b!.tracks?.length ?? 0) &&
    (!a!.tracks || a!.tracks.every((tr, i) => tr.id === b!.tracks![i].id && tr.title === b!.tracks![i].title && tr.subtitle === b!.tracks![i].subtitle)));

const samePiece = (a: ActivePieceMeta | null, b: ActivePieceMeta | null) =>
  a === b || (Boolean(a && b) && (Object.keys(b!) as (keyof ActivePieceMeta)[]).every((k) => a![k] === b![k]));

const init = initState();

export const usePlaybackStore = create<PlaybackState>((set, get) => ({
  ...init,
  backend: 'none',
  playing: false,
  waiting: false,
  failed: false,
  errorMsg: '',
  startupPhase: 'idle',
  loadingPct: undefined,
  playbackRate: getSharedPlaybackRate(),

  setPlaybackRate(rate) {
    const clamped = clampPlaybackRate(rate);
    set({ playbackRate: clamped });
    cachedAudio.setPlaybackRate(clamped);
    setSharedPlaybackRate(clamped);
    if (msOwned) {
      const dur = getPlaybackDuration();
      if (dur > 0) setMsPos(dur, getPlaybackTime(), true);
    }
    notifyClock();
  },

  playPiece(scoreId, opts) {
    const prev = get();
    const seq = ++playSeq;
    historyCleared = false;
    unlockPlayback();

    const queue = opts?.queue !== undefined ? opts.queue : (prev.queue?.ids.includes(scoreId) ? prev.queue : null);
    const piece = buildPieceMeta(scoreId, opts?.meta, queue, prev.activePiece);
    const same = prev.activePiece?.scoreId === scoreId;
    const hit = !opts?.forceLive && opts?.startAtMeasure === undefined && isCacheEligibleWithStoredPrefs(scoreId, opts?.eligibility);

    if (!same) { saveActivePosition(true); ms30Id = null; }

    if (hit) {
      if (prev.backend === 'live') live?.cancelPendingLoad?.();
      const duration = getCachedDuration(scoreId) ?? 0;
      const startSec = opts?.startAtPlaybackTime ?? (same && prev.backend === 'cache' ? undefined : (getSavedPosition(scoreId, prev.recent) ?? 0));
      startMetric('record', 'recording', scoreId, seq);
      set({
        activePiece: piece,
        backend: 'cache',
        playing: true,
        waiting: true,
        failed: false,
        errorMsg: '',
        startupPhase: 'buffering',
        loadingPct: undefined,
        duration,
        queue,
      });
      // Start cached <audio> BEFORE stopping Web Audio / keepalive so Safari never sees a 0-active-audio gap.
      void cachedAudio.play(scoreId, startSec);
      if (prev.backend === 'live') live?.stop(false);
      if (msOwned) mediaSession.setTransport(OWNER, 'media-element');
      syncMs(true);
      if (opts?.startAtScoreTime && opts.startAtScoreTime > 0) {
        const target = opts.startAtScoreTime;
        void Promise.all([import('../engine/audioCacheSync'), import('../engine/performanceClock')])
          .then(([s, c]) => s.loadCachedSyncData(scoreId).then((d) => ({ d, c })))
          .then(({ d, c }) => {
            const cur = get();
            if (seq === playSeq && cur.backend === 'cache' && cur.activePiece?.scoreId === scoreId) {
              cur.seek(c.scoreToPerformanceTime(d.notes)(target));
            }
          })
          .catch(() => {});
      }
      return;
    }

    if (prev.backend === 'cache') {
      if (msOwned) mediaSession.setTransport(OWNER, 'webaudio');
      cachedAudio.pause({ silent: true });
    }
    startMetric('score', 'rubato', scoreId, seq);
    set({
      activePiece: piece,
      backend: 'live',
      playing: true,
      waiting: true,
      failed: false,
      errorMsg: '',
      startupPhase: 'score',
      loadingPct: undefined,
      duration: same ? prev.duration : 0,
      queue,
    });
    syncMs(true);
    if (!opts?.managedByView) prewarmRubatoIfDefault();
    void ensureLive().then((a) => {
      if (seq === playSeq && a && !opts?.managedByView) {
        void a.loadAndPlayPiece(scoreId, {
          startAtPlaybackTime: opts?.startAtPlaybackTime,
          startAtScoreTime: opts?.startAtScoreTime,
          startAtMeasure: opts?.startAtMeasure,
          autoPlay: true,
        });
      }
    });
  },

  togglePlayPiece(scoreId, opts) {
    const st = get();
    if (st.activePiece?.scoreId === scoreId && st.playing && st.backend !== 'none') st.pause();
    else st.playPiece(scoreId, opts);
  },

  play() {
    const st = get();
    const p = st.activePiece;
    if (!p) return;
    unlockPlayback();
    historyCleared = false;
    if (st.backend === 'none') {
      st.playPiece(p.scoreId, { meta: p, queue: st.queue, forceLive: p.source !== 'catalog' });
      return;
    }
    if (st.backend === 'cache') {
      const seq = ++playSeq;
      startMetric('record', 'recording', p.scoreId, seq);
      set({ playing: true, waiting: true, failed: false, errorMsg: '', startupPhase: 'buffering', loadingPct: undefined });
      syncMs(true);
      void cachedAudio.play(p.scoreId);
      return;
    }
    if (live?.isReady()) {
      set({ playing: true, waiting: false, failed: false, errorMsg: '', startupPhase: 'idle', loadingPct: undefined });
      syncMs(true);
      void live.play();
    } else if (live) {
      const seq = ++playSeq;
      startMetric('score', 'rubato', p.scoreId, seq);
      set({ playing: true, waiting: true, failed: false, errorMsg: '', startupPhase: 'soundfont', loadingPct: undefined });
      syncMs(true);
      const failTimbreStart = () => {
        if (seq !== playSeq) return;
        const cur = get();
        if (cur.backend !== 'live' || !cur.playing) return;
        if (typeof window !== 'undefined') finishStart('score', 'error');
        set({ playing: false, waiting: false, failed: true, startupPhase: 'failed', loadingPct: undefined });
        setMsState('paused');
      };
      void live.retryTimbre().then(
        () => {
          if (seq !== playSeq) return;
          const cur = get();
          if (cur.backend !== 'live' || !cur.playing) return;
          if (live?.isReady()) {
            void live.play();
          } else {
            failTimbreStart();
          }
        },
        () => failTimbreStart(),
      );
    } else {
      st.playPiece(p.scoreId, { meta: p, queue: st.queue, forceLive: true });
    }
  },

  pause() {
    const st = get();
    playSeq++;
    if (st.playing || st.waiting) cancelStart();
    saveActivePosition(true);
    if (st.backend === 'cache') cachedAudio.pause();
    else if (st.backend === 'live') { live?.cancelPendingLoad?.(); live?.pause(); }
    set({ playing: false, waiting: false, startupPhase: st.failed ? 'failed' : 'idle', loadingPct: undefined });
    setMsState('paused');
  },

  togglePlay() { const st = get(); if (st.playing) st.pause(); else st.play(); },

  stop() {
    const st = get();
    playSeq++;
    cancelStart();
    saveActivePosition(true);
    if (st.backend === 'cache') cachedAudio.stop(true);
    else if (st.backend === 'live') { live?.cancelPendingLoad?.(); live?.stop(true); }
    set({ playing: false, waiting: false, startupPhase: st.failed ? 'failed' : 'idle', loadingPct: undefined });
    setMsState('paused');
    setMsPos(getPlaybackDuration(), 0, true);
    notifyClock();
  },

  seek(sec) {
    const st = get();
    const dur = getPlaybackDuration();
    const clamped = Math.max(0, dur > 0 ? Math.min(dur, sec) : sec);
    if (st.backend === 'cache') cachedAudio.seek(clamped);
    else if (st.backend === 'live') live?.seek(clamped);
    else if (st.activePiece && isCacheEligibleWithStoredPrefs(st.activePiece.scoreId)) cachedAudio.select(st.activePiece.scoreId, clamped);
    setMsPos(dur, clamped, true);
    notifyClock();
  },

  skip(dir) {
    const st = get();
    const q = st.queue;
    const id = st.activePiece?.scoreId;
    if (!q || q.ids.length < 2 || !id) return false;
    const step = stepQueueTrack(q.ids, id, dir, useScoreStore.getState().playbackMode, { shuffleOrder: q.shuffleOrder, daCapo: q.daCapo });
    if (!step.nextId) return false;
    const nextQ: PlaybackQueue = { ...q, continuous: !step.returning, shuffleOrder: step.shuffleOrder ?? q.shuffleOrder, daCapo: Boolean(q.daCapo) && !step.returning };
    if (navFn) navFn(step.nextId, nextQ, { returning: step.returning });
    else st.playPiece(step.nextId, { queue: nextQ, startAtPlaybackTime: 0 });
    return true;
  },

  handleEnded() {
    const st = get();
    const p = st.activePiece;
    if (!p) return;
    const dur = getPlaybackDuration();
    if (isPublicScoreId(p.scoreId)) {
      trackPlaybackMilestone({ milestone: 'completed', mode: st.backend === 'cache' ? 'recording' : 'rubato', isPublic: true, scoreId: p.scoreId });
      if (dur > 0) set({ recent: recordRecentPosition({ scoreId: p.scoreId, title: p.title, time: dur, duration: dur }, st.recent) });
    }
    if (standActive) {
      set({ playing: false, waiting: false, startupPhase: 'idle', loadingPct: undefined });
      setMsState('paused');
      return;
    }
    if (useScoreStore.getState().playbackMode === 'repeat-one') { st.seek(0); st.play(); return; }
    if (st.queue && st.queue.ids.length >= 2 && st.skip(1)) return;
    set({ playing: false, waiting: false, startupPhase: 'idle', loadingPct: undefined });
    setMsState('paused');
  },

  promoteToLive(reason, opts) {
    const st = get();
    if (st.backend !== 'cache' || !st.activePiece) return null;
    const seq = ++playSeq;
    const wasPlaying = opts?.autoPlay ?? st.playing;
    const cachedTime = cachedAudio.getCurrentTime();
    const scoreTime = opts?.scoreTime ?? (scoreTimeFn ? scoreTimeFn(cachedTime) : cachedTime);
    const scoreId = st.activePiece.scoreId;
    if (msOwned) mediaSession.setTransport(OWNER, 'webaudio');
    cachedAudio.pause({ silent: true });
    const usePerf = opts?.useCachedPerformanceMidi ?? (reason === 'sound');
    if (wasPlaying) startMetric('score', 'rubato', scoreId, seq);
    set({
      backend: 'live',
      playing: wasPlaying,
      waiting: true,
      failed: false,
      errorMsg: '',
      startupPhase: usePerf ? 'soundfont' : 'score',
      loadingPct: undefined,
    });
    setMsState(wasPlaying ? 'playing' : 'paused');
    if (!opts?.managedByView) {
      if (!usePerf) prewarmRubatoIfDefault();
      void ensureLive().then((a) => {
        if (seq === playSeq && a) {
          void a.loadAndPlayPiece(scoreId, {
            promoteReason: reason,
            startAtPlaybackTime: usePerf ? cachedTime : undefined,
            startAtScoreTime: usePerf ? undefined : scoreTime,
            useCachedPerformanceMidi: usePerf,
            autoPlay: wasPlaying,
          });
        }
      });
    }
    return { wasPlaying, cachedTime, scoreTime };
  },

  syncActiveSession(i) {
    const prev = get();
    const playing = i.playing ?? prev.playing;
    const waiting = i.waiting ?? false;
    const failed = i.failed ?? false;
    const errorMsg = i.errorMsg ?? '';
    const startupPhase: StartupPhase =
      i.startupPhase ??
      (failed
        ? 'failed'
        : waiting
          ? prev.startupPhase !== 'idle' && prev.startupPhase !== 'failed'
            ? prev.startupPhase
            : i.backend === 'cache'
              ? 'buffering'
              : 'soundfont'
          : 'idle');
    const loadingPct = waiting ? (i.loadingPct !== undefined ? i.loadingPct : prev.loadingPct) : undefined;
    const duration = i.duration ?? prev.duration;
    const activePiece = samePiece(prev.activePiece, i.piece) ? prev.activePiece! : i.piece;
    const queue = i.queue !== undefined ? (sameQueue(prev.queue, i.queue) ? prev.queue : i.queue) : prev.queue;
    const changed =
      activePiece !== prev.activePiece ||
      queue !== prev.queue ||
      i.backend !== prev.backend ||
      duration !== prev.duration ||
      playing !== prev.playing ||
      waiting !== prev.waiting ||
      failed !== prev.failed ||
      errorMsg !== prev.errorMsg ||
      startupPhase !== prev.startupPhase ||
      loadingPct !== prev.loadingPct;
    if (changed) {
      set({ activePiece, backend: i.backend, duration, queue, playing, waiting, failed, errorMsg, startupPhase, loadingPct });
    }
    if ((i.activateMediaSession || msOwned || playing) && i.backend !== 'none') syncMs(true);
    if (changed) notifyClock();
  },

  updateActivePieceMeta(patch) {
    const prev = get();
    const cur = prev.activePiece;
    if (!cur) return;
    const keys = Object.keys(patch) as (keyof ActivePieceMeta)[];
    if (keys.every((k) => cur[k] === patch[k])) return;
    const next = { ...cur, ...patch };
    set({ activePiece: next });
    if (msOwned && prev.backend !== 'none') mediaSession.updateMetadata(OWNER, buildMeta(next, prev.queue));
  },

  setQueue(queue) {
    const prev = get();
    if (sameQueue(prev.queue, queue)) return;
    set({ queue });
    if (msOwned && prev.activePiece && prev.backend !== 'none') {
      mediaSession.setHandlers(OWNER, buildHandlers());
      mediaSession.updateMetadata(OWNER, buildMeta(prev.activePiece, queue));
    }
  },

  clearRecent(scoreId) {
    if (!scoreId) historyCleared = true;
    set({ recent: clearUnifiedRecent(scoreId) });
  },

  pauseAndReleaseForCapture() {
    const st = get();
    let notice: PausedAudioNotice | null = null;
    if (st.playing && !st.waiting && !st.failed && st.activePiece) {
      const p = st.activePiece;
      const isStudio = p.source === 'studio' || p.source === 'shared';
      const idx = getCachedIndex(p.scoreId);
      notice = {
        scoreId: isPublicScoreId(p.scoreId) ? p.scoreId : undefined,
        title: localizedTitle(p),
        time: getPlaybackTime(),
        href: p.href,
        isStudio,
        source: isStudio ? 'studio' : idx >= 0 ? 'record' : 'playback',
        recordIndex: idx >= 0 ? idx : undefined,
      };
    }
    st.pause();
    msOwned = false;
    mediaSession.release();
    return notice;
  },

  retry() {
    const st = get();
    if (!st.activePiece) return;
    if (st.backend === 'live' && live) {
      const seq = ++playSeq;
      startMetric('score', 'rubato', st.activePiece.scoreId, seq);
      set({ playing: true, failed: false, errorMsg: '', waiting: true, startupPhase: 'soundfont', loadingPct: undefined });
      syncMs(true);
      const failRetry = () => {
        if (seq !== playSeq) return;
        const cur = get();
        if (cur.backend !== 'live') return;
        if (typeof window !== 'undefined') finishStart('score', 'error');
        set({ playing: false, waiting: false, failed: true, startupPhase: 'failed', loadingPct: undefined });
        setMsState('paused');
      };
      void live.retryTimbre().then(
        () => {
          if (seq !== playSeq) return;
          const cur = get();
          if (cur.backend !== 'live') return;
          if (live?.isReady()) {
            set({ playing: true, waiting: false, failed: false, errorMsg: '', startupPhase: 'idle', loadingPct: undefined });
            syncMs(true);
            void live.play();
          } else {
            failRetry();
          }
        },
        () => failRetry(),
      );
      return;
    }
    st.playPiece(st.activePiece.scoreId, { meta: st.activePiece, queue: st.queue, forceLive: st.backend === 'live' });
  },
}));

const activeCache = (id: string) => {
  const st = usePlaybackStore.getState();
  return st.backend === 'cache' && st.activePiece?.scoreId === id ? st : null;
};

cachedAudio.setCallbacks({
  onPlay(id) {
    if (!activeCache(id)) { cachedAudio.pause({ silent: true }); return; }
    usePlaybackStore.setState({ playing: true, failed: false, errorMsg: '' });
    setMsState('playing');
  },
  onPlaying(id) {
    const st = activeCache(id);
    if (!st) return;
    if (typeof window !== 'undefined') finishStart('record', undefined, { mode: 'recording', isPublic: true, scoreId: id });
    const dur = cachedAudio.getDuration();
    usePlaybackStore.setState({ playing: true, waiting: false, startupPhase: 'idle', loadingPct: undefined, duration: dur || st.duration });
    setMsState('playing');
    setMsPos(dur, cachedAudio.getCurrentTime(), true);
  },
  onWaiting(id) { if (activeCache(id)) usePlaybackStore.setState({ waiting: true, startupPhase: 'buffering', loadingPct: undefined }); },
  onPause(id) {
    if (!activeCache(id)) return;
    saveActivePosition(true);
    const cur = usePlaybackStore.getState();
    usePlaybackStore.setState({ playing: false, waiting: false, startupPhase: cur.failed ? 'failed' : 'idle', loadingPct: undefined });
    setMsState('paused');
  },
  onTimeUpdate(id, sec) {
    if (!activeCache(id)) return;
    saveActivePosition(false);
    if (ms30Id !== id && sec >= 30) {
      ms30Id = id;
      trackPlaybackMilestone({ milestone: '30s', mode: 'recording', isPublic: true, scoreId: id });
    }
    setMsPos(cachedAudio.getDuration(), sec);
  },
  onSeeked(id, sec) {
    if (!activeCache(id)) return;
    saveActivePosition(true);
    setMsPos(cachedAudio.getDuration(), sec, true);
  },
  onEnded(id) { activeCache(id)?.handleEnded(); },
  onError(id, err) {
    const st = activeCache(id);
    if (!st) return;
    if (typeof window !== 'undefined') finishStart('record', 'error');
    if (err && (err.code === 3 || err.code === 4)) { st.promoteToLive('error', { useCachedPerformanceMidi: false }); return; }
    usePlaybackStore.setState({ playing: false, waiting: false, failed: true, startupPhase: 'failed', loadingPct: undefined });
    setMsState('paused');
  },
});

cachedAudio.setPlaybackRate(getSharedPlaybackRate());

cachedAudio.subscribeClock(() => { if (usePlaybackStore.getState().backend === 'cache') notifyClock(); });

subscribePlaybackRate((rate) => {
  if (usePlaybackStore.getState().playbackRate !== rate) {
    usePlaybackStore.setState({ playbackRate: rate });
  }
  if (cachedAudio.getPlaybackRate() !== rate) {
    cachedAudio.setPlaybackRate(rate);
  }
  if (msOwned) {
    const dur = getPlaybackDuration();
    if (dur > 0) setMsPos(dur, getPlaybackTime(), true);
  }
  notifyClock();
});

useLocale.subscribe(() => {
  const st = usePlaybackStore.getState();
  if (msOwned && st.activePiece && st.backend !== 'none') mediaSession.updateMetadata(OWNER, buildMeta(st.activePiece, st.queue));
});

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const save = () => saveActivePosition(true);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
}
