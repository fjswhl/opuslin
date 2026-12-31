import { normalizeSearch, searchTerms } from '../../catalog/searchText';
import { create } from 'zustand';
import { albums } from './featured';
import { isPlayer, readRecent, recordHref, recordRoute, seconds, type Bookmark } from './listeningHistory';
import { editorHref, navigate, replaceUrl } from '../navigation';
import type { BreathPauseSec, LoopBarEntry, LoopRange } from '../engine/loopRange';
import type { ScorePreset } from '../engine/presets';
import { cachedAudio, getCachedIndex } from '../engine/audioCache';
import { getSharedPlaybackRate, subscribePlaybackRate } from './playbackRate';
import {
  buildFeaturedPicksQueue,
  dailyFeaturedIndex,
  getPlaybackTime,
  mountCachedAudio,
  saveActivePosition,
  usePlaybackStore,
} from './playbackStore';

export { albums, seconds };
export const daily = dailyFeaturedIndex;

const savedKey = 'pianora.favoriteScores.v1';
type Favorite = Pick<
  ScorePreset,
  'id' | 'name' | 'nameEn' | 'credit' | 'creditEn' | 'composer' | 'title' | 'displayName' | 'displayNameEn'
>;

function readFavorites(): Favorite[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(savedKey) || '[]');
    if (Array.isArray(data)) {
      return data.filter((r) => r && typeof r.id === 'string' && typeof r.name === 'string' && typeof r.composer === 'string');
    }
  } catch {}
  return [];
}

export function watchFavorites() {
  const sync = (e: StorageEvent) => {
    if (e.key === savedKey || e.key === null) useRecords.setState({ favorites: readFavorites(), favoriteError: false });
  };
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}

export function albumInfo(id: number) {
  const r = albums[id];
  return { id: r.score, name: r.title, nameEn: r.titleEn, composer: r.artist };
}

// Inline localized search aliases for the 5 featured composers so the entry chunk
// never statically pulls in `catalog/composer-locales.json` (~27 KB).
const FEATURED_ALIASES: Record<string, string> = {
  Bach: '巴哈 バッハ 바흐',
  Mozart: '莫札特 モーツァルト 모차르트',
  Chopin: '蕭邦 ショパン 쇼팽',
  Debussy: '德布西 ドビュッシー 드뷔시',
  Satie: '薩提 サティ 사티',
};

export function matchingAlbums(query: string) {
  const terms = searchTerms(query);
  return albums.map((_, i) => i).filter((i) => {
    const a = albums[i];
    const surname = a.artist.split(' ').at(-1) ?? a.artist;
    const name = normalizeSearch([a.title, a.titleEn, a.composer, a.artist, FEATURED_ALIASES[surname] ?? '', a.opus].join(' '));
    return terms.every((term) => name.includes(term));
  });
}

export interface StudioPlaybackSnapshot {
  playing: boolean;
  title: string;
  time?: number;
  href: string;
  scoreId?: string;
}

interface Records {
  index: number;
  playing: boolean;
  waiting: boolean;
  playbackRate: number;
  recent: Bookmark[];
  failed: boolean;
  favoriteError: boolean;
  favorites: Favorite[];
  studio: boolean;
  loopRange: LoopRange | null;
  loopBars: LoopBarEntry[];
  liveLoopRange: LoopRange | null;
  liveLoopBars: LoopBarEntry[];
  setPlaybackRate: (rate: number) => void;
  toggleFavorite: (item: Favorite) => void;
  play: (index?: number) => void;
  pause: () => void;
  seek: (time: number) => void;
  setLoopRange: (range: LoopRange | null) => void;
  setLoopBars: (bars: LoopBarEntry[]) => void;
  toggleLoop: () => void;
  setLoopPause: (sec: BreathPauseSec) => void;
  clearLoop: () => void;
  showStudio: (stop: () => void, inspect?: () => StudioPlaybackSnapshot | null) => void;
  leaveStudio: () => void;
}
let recordBreathPausing = false;
const breathCancelListeners = new Set<() => void>();

export function isRecordBreathPausing() {
  return recordBreathPausing;
}

export function setRecordBreathPausing(active: boolean) {
  recordBreathPausing = active;
}

export function onRecordBreathCancel(listener: () => void): () => void {
  breathCancelListeners.add(listener);
  return () => {
    breathCancelListeners.delete(listener);
  };
}

export function cancelRecordBreathPause() {
  recordBreathPausing = false;
  for (const listener of breathCancelListeners) {
    try {
      listener();
    } catch { /* ignore */ }
  }
}

export interface LiveLoopController {
  setLoopRange: (range: LoopRange | null) => void;
  toggleLoop: () => void;
  setLoopPause: (sec: BreathPauseSec) => void;
  clearLoop: () => void;
}

let liveLoopController: LiveLoopController | null = null;

export function registerLiveLoopController(controller: LiveLoopController | null) {
  liveLoopController = controller;
}

export function getLiveLoopController(): LiveLoopController | null {
  return liveLoopController;
}

export function syncLiveLoopMirror(loopRange: LoopRange | null, loopBars: LoopBarEntry[]) {
  const cur = useRecords.getState();
  if (cur.liveLoopRange === loopRange && cur.liveLoopBars === loopBars) return;
  useRecords.setState({ liveLoopRange: loopRange, liveLoopBars: loopBars });
}

let stopStudio: (() => void) | undefined;
let inspectStudio: (() => StudioPlaybackSnapshot | null) | undefined;

export const currentTime = getPlaybackTime;
export const applySeek = () => cachedAudio.applyPendingSeek();
export const syncAudioPlaybackRate = () => cachedAudio.setPlaybackRate(useRecords.getState().playbackRate);
export const savePosition = (force = false) => saveActivePosition(force);
export const clearRecent = () => usePlaybackStore.getState().clearRecent();
export const playbackFailed = () => usePlaybackStore.setState({ playing: false, waiting: false, failed: true });
export const activeStudioPlayback = () => inspectStudio?.() ?? null;
export const mountAudio = (el: HTMLAudioElement | null) => mountCachedAudio(el);
export const recordAudio = () => cachedAudio.getElement() as HTMLAudioElement | null;
export function pauseForStand(
  policy: { pauseRecord: boolean; stopStudio: boolean } = { pauseRecord: true, stopStudio: true },
) {
  if (policy.pauseRecord && policy.stopStudio) {
    usePlaybackStore.getState().pauseAndReleaseForCapture();
    stopStudio?.();
    return;
  }
  if (policy.pauseRecord) {
    const pb = usePlaybackStore.getState();
    if (pb.backend === 'cache') pb.pause();
  }
  if (policy.stopStudio) {
    const pb = usePlaybackStore.getState();
    if (pb.backend === 'live') pb.pause();
    stopStudio?.();
  }
}

export function openRecording(index: number, time?: number, state?: unknown) {
  const a = albums[index];
  if (!a) return;
  const prevIndex = useRecords.getState().index;
  if (index !== prevIndex) {
    cancelRecordBreathPause();
    useRecords.setState({ loopRange: null, loopBars: [] });
  }
  usePlaybackStore.getState().playPiece(a.score, { queue: buildFeaturedPicksQueue(), startAtPlaybackTime: time });
  if (!isPlayer(location.pathname)) navigate(editorHref(a.score), state !== undefined ? { state } : undefined);
}

export function followRecordLink() {
  if (!isPlayer(location.pathname)) return;
  const route = recordRoute(location.pathname, location.search);
  const pb = usePlaybackStore.getState();
  if (route.index < 0) { pb.pause(); return; }
  const a = albums[route.index];
  if (pb.activePiece?.scoreId !== a.score || route.time !== undefined) {
    const same = pb.activePiece?.scoreId === a.score;
    pb.syncActiveSession({
      piece: { scoreId: a.score, title: a.title, titleEn: a.titleEn, artist: a.composer, artistEn: a.artist, opus: a.opus, coverIndex: route.index, href: recordHref(route.index), source: 'catalog' },
      backend: pb.backend === 'cache' && same ? 'cache' : 'none',
      duration: seconds(route.index),
      queue: buildFeaturedPicksQueue(),
      playing: same ? pb.playing : false,
    });
    if (route.time !== undefined) pb.seek(route.time);
  }
  if (route.index !== useRecords.getState().index) {
    cancelRecordBreathPause();
    useRecords.setState({ loopRange: null, loopBars: [] });
  }
  if (location.pathname + location.search !== recordHref(route.index)) replaceUrl(recordHref(route.index));
}

const initialRecent = readRecent();
const initialRoute = recordRoute(isPlayer(location.pathname) ? location.pathname : location.hash, location.search).index;

export const useRecords = create<Records>((set, get) => ({
  index: initialRoute >= 0 ? initialRoute : initialRecent[0]?.index ?? daily(),
  waiting: false,
  playbackRate: getSharedPlaybackRate(),
  recent: initialRecent,
  playing: false,
  failed: false,
  studio: false,
  favorites: readFavorites(),
  favoriteError: false,
  loopRange: null,
  loopBars: [],
  liveLoopRange: null,
  liveLoopBars: [],
  setPlaybackRate: (rate) => {
    usePlaybackStore.getState().setPlaybackRate(rate);
  },
  toggleFavorite(item) {
    const old = get().favorites;
    const { id, name, nameEn, credit, creditEn, title, composer, displayName, displayNameEn } = item;
    const favorites = old.some((r) => r.id === id)
      ? old.filter((r) => r.id !== id)
      : [{ id, name, nameEn, credit, creditEn, title, composer, displayName, displayNameEn }, ...old];
    let favoriteError = false;
    try { localStorage.setItem(savedKey, JSON.stringify(favorites)); } catch { favoriteError = true; }
    set({ favorites, favoriteError });
  },
  showStudio(stop, inspect) { stopStudio = stop; inspectStudio = inspect; set({ studio: true }); },
  leaveStudio() { stopStudio?.(); stopStudio = undefined; inspectStudio = undefined; set({ studio: false }); },
  play(index = get().index) {
    const a = albums[index];
    if (!a) return;
    cancelRecordBreathPause();
    const switching = index !== get().index;
    let startAtPlaybackTime: number | undefined;
    if (switching) {
      set({ loopRange: null, loopBars: [] });
    } else {
      const loop = get().loopRange;
      if (loop?.enabled) {
        const cur = currentTime();
        if (cur < loop.startTime - 0.02 || cur >= loop.endTime - 0.02) {
          startAtPlaybackTime = loop.startTime;
        }
      }
    }
    usePlaybackStore.getState().playPiece(a.score, {
      queue: buildFeaturedPicksQueue(),
      ...(startAtPlaybackTime !== undefined ? { startAtPlaybackTime } : {}),
    });
  },
  pause: () => {
    cancelRecordBreathPause();
    usePlaybackStore.getState().pause();
  },
  seek: (time) => {
    cancelRecordBreathPause();
    usePlaybackStore.getState().seek(time);
  },
  setLoopRange: (range) => {
    cancelRecordBreathPause();
    const next = range ? { ...range } : null;
    set({ loopRange: next });
    if (next?.enabled && get().playing) {
      const cur = currentTime();
      if (cur < next.startTime - 0.05 || cur >= next.endTime - 0.05) {
        get().seek(next.startTime);
      }
    }
  },
  setLoopBars: (bars) => {
    set({ loopBars: bars });
  },
  toggleLoop: () => {
    const cur = get().loopRange;
    if (!cur) return;
    cancelRecordBreathPause();
    const next: LoopRange = { ...cur, enabled: !cur.enabled };
    set({ loopRange: next });
    if (next.enabled) {
      const now = currentTime();
      if (now < next.startTime - 0.05 || now >= next.endTime - 0.05) {
        get().seek(next.startTime);
      }
    }
  },
  setLoopPause: (sec) => {
    const cur = get().loopRange;
    if (!cur) return;
    set({ loopRange: { ...cur, breathPauseSec: sec } });
  },
  clearLoop: () => {
    cancelRecordBreathPause();
    set({ loopRange: null });
  },
}));

usePlaybackStore.subscribe((pb, prev) => {
  const idx = pb.activePiece ? getCachedIndex(pb.activePiece.scoreId) : -1;
  const hit = idx >= 0;
  const cur = useRecords.getState();
  const nextIndex = hit ? idx : cur.index;
  const nextPlaying = hit ? pb.playing : false;
  const nextWaiting = hit ? pb.waiting : false;
  const nextFailed = hit ? pb.failed : false;
  const nextStudio = pb.backend === 'live';
  const recChanged = pb.recent !== prev.recent;
  const switchedIndex = nextIndex !== cur.index;
  if (!recChanged && !switchedIndex && nextPlaying === cur.playing && nextWaiting === cur.waiting && nextFailed === cur.failed && nextStudio === cur.studio) return;
  if (switchedIndex) cancelRecordBreathPause();
  useRecords.setState({
    index: nextIndex,
    playing: nextPlaying,
    waiting: nextWaiting,
    failed: nextFailed,
    studio: nextStudio,
    ...(switchedIndex ? { loopRange: null, loopBars: [] } : {}),
    ...(recChanged ? { recent: pb.recent.flatMap((r) => { const i = getCachedIndex(r.scoreId); return i >= 0 && r.time > 0 && r.time < seconds(i) ? [{ index: i, time: r.time }] : []; }) } : {}),
  });
});

export function toggleRecord(index = useRecords.getState().index) {
  const a = albums[index];
  if (a) usePlaybackStore.getState().togglePlayPiece(a.score, { queue: buildFeaturedPicksQueue() });
}

export const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export const mediaControls = (_index?: number, _title?: string): (() => void) | undefined => undefined;

subscribePlaybackRate((rate) => {
  if (useRecords.getState().playbackRate !== rate) {
    useRecords.setState({ playbackRate: rate });
  }
});
