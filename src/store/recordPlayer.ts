import { normalizeSearch, searchTerms } from '../../catalog/searchText';
import { create } from 'zustand';
import { albums } from './featured';
import { isPlayer, readRecent, recordHref, recordRoute, saveRecent, seconds, type Bookmark } from './listeningHistory';
import { navigate, replaceUrl } from '../navigation';
import { cancelStart, finishStart, measureStart } from './playbackMetrics';
import { allComposerSearchAliases } from '../../catalog/composerLocales';
import type { BreathPauseSec, LoopBarEntry, LoopRange } from '../engine/loopRange';
import type { ScorePreset } from '../engine/presets';

export { albums };
const files = import.meta.glob<string>('../assets/records/full/*.mp3', {
  eager: true, query: '?url&no-inline', import: 'default',
});
export { seconds };
export function daily() {
  const day = new Date();
  return Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000) % albums.length;
}

const savedKey = 'pianora.favoriteScores.v1';
type Favorite = Pick<
  ScorePreset,
  'id' | 'name' | 'nameEn' | 'credit' | 'creditEn' | 'composer' | 'title' | 'displayName' | 'displayNameEn'
>;
function readFavorites(): Favorite[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(savedKey) || '[]');
    if (Array.isArray(data))
      return data.filter(
        (row) =>
          row &&
          typeof row.id === 'string' &&
          typeof row.name === 'string' &&
          typeof row.composer === 'string',
      );
  } catch {
    /* Private browsing may disable local storage. */
  }
  return [];
}
export function watchFavorites() {
  const sync = (event: StorageEvent) => {
    if (event.key === savedKey || event.key === null) {
      useRecords.setState({ favorites: readFavorites(), favoriteError: false });
    }
  };
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}
export function albumInfo(id: number) {
  const record = albums[id];
  return {
    id: record.score,
    name: record.title,
    nameEn: record.titleEn,
    composer: record.artist,
  };
}
export function matchingAlbums(query: string) {
  const terms = searchTerms(query);
  return albums.map((_, i) => i).filter((i) => {
    const a = albums[i];
    const surname = a.artist.split(' ').at(-1) ?? a.artist;
    const name = normalizeSearch(
      [a.title, a.titleEn, a.composer, a.artist, ...allComposerSearchAliases(surname), a.opus].join(' '),
    );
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
  recent: Bookmark[];
  failed: boolean;
  favoriteError: boolean;
  favorites: Favorite[];
  studio: boolean;
  loopRange: LoopRange | null;
  loopBars: LoopBarEntry[];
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
let audio: HTMLAudioElement | null = null;
let playRequest = 0;
let pendingTime: number | undefined;
let lastSave = 0;
let historyCleared = false;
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

export function currentTime() {
  return pendingTime ?? audio?.currentTime ?? 0;
}
export function applySeek() {
  if (audio && pendingTime !== undefined && audio.readyState >= 1) {
    audio.currentTime = pendingTime;
    pendingTime = undefined;
  }
}
export function savePosition(force = false) {
  if (historyCleared || !audio || pendingTime !== undefined || audio.readyState < 1) return;
  const { index, recent } = useRecords.getState();
  if (audio.dataset.score !== albums[index].score) return;
  const time = audio.currentTime;
  const now = performance.now();
  if (!force && now - lastSave < 15000) return;
  lastSave = now;
  const rest = recent.filter(row => row.index !== index);
  if (!audio.ended && time >= 1 && time < seconds(index) - .5) rest.unshift({ index, time });
  else if (time === 0 && !audio.played.length) return;
  saveRecent(rest);
  if (force || recent[0]?.index !== index) {
    useRecords.setState({ recent: rest });
  }
}
export function clearRecent() {
  historyCleared = true;
  saveRecent([]);
  useRecords.setState({ recent: [] });
}

export function openRecording(index: number, time?: number, state?: unknown) {
  const prevIndex = useRecords.getState().index;
  if (index !== prevIndex) {
    cancelRecordBreathPause();
    useRecords.setState({ loopRange: null, loopBars: [] });
  }
  if (time !== undefined) {
    select(index);
    useRecords.setState({ index });
    useRecords.getState().seek(time);
  }
  useRecords.getState().play(index);
  if (!isPlayer(location.pathname)) {
    navigate(recordHref(index), state !== undefined ? { state } : undefined);
  }
}

export function followRecordLink() {
  const pathname = location.pathname;
  if (!isPlayer(pathname)) return;
  const state = useRecords.getState();
  const route = recordRoute(pathname, location.search);
  if (route.index < 0) {
    state.pause();
    return;
  }
  const index = route.index;
  if (index !== state.index || route.time !== undefined || !audio?.dataset.score) {
    state.pause();
    const time = route.time ?? state.recent.find(row => row.index === index)?.time ?? 0;
    select(index);
    useRecords.setState(
      index !== state.index
        ? { index, failed: false, loopRange: null, loopBars: [] }
        : { index, failed: false },
    );
    if (time || currentTime()) state.seek(time);
  }
  // A timestamp is an instruction for this visit. A reload should use the
  // latest local position instead of replaying the shared excerpt.
  if (location.pathname + location.search !== recordHref(index)) {
    replaceUrl(recordHref(index));
  }
}
export function playbackFailed() {
  if (!audio || audio.dataset.score !== albums[useRecords.getState().index].score) return;
  finishStart('record', 'error');
  useRecords.setState({ playing: false, waiting: false, failed: true });
}

// Assign the selected URL synchronously inside the user gesture. The browser
// can start playback and seek by Range without materializing a whole MP3 blob.
function select(index: number) {
  const score = albums[index].score;
  if (audio && (audio.dataset.score !== score || audio.error || !audio.hasAttribute('src'))) {
    const retry = audio.dataset.score === score;
    if (!retry) savePosition(true);
    pendingTime = retry ? currentTime() : undefined;
    audio.dataset.score = score;
    audio.preload = 'none';
    audio.src = files['../assets/records/full/' + score + '.mp3'];
  }
  return audio;
}

// Keep the heavy MIDI engine out of the discovery bundle.
let stopStudio: (() => void) | undefined;
let inspectStudio: (() => StudioPlaybackSnapshot | null) | undefined;
export function activeStudioPlayback(): StudioPlaybackSnapshot | null {
  return inspectStudio?.() ?? null;
}
export function mountAudio(element: HTMLAudioElement | null) {
  if (!element && audio) {
    playRequest++;
    audio.pause();
    audio.removeAttribute('src');
    delete audio.dataset.score;
    pendingTime = undefined;
  }
  audio = element;
}
export function recordAudio() {
  return audio;
}
export function pauseForStand() {
  useRecords.getState().pause();
  stopStudio?.();
}

const recent = readRecent();
const initialRecord = recordRoute(
  isPlayer(location.pathname) ? location.pathname : location.hash,
  location.search,
).index;

export const useRecords = create<Records>((set, get) => ({
  index: initialRecord >= 0 ? initialRecord : recent[0]?.index ?? daily(),
  waiting: false,
  recent,
  playing: false,
  failed: false,
  studio: false,
  favorites: readFavorites(),
  favoriteError: false,
  loopRange: null,
  loopBars: [],
  toggleFavorite: ({ id, name, nameEn, credit, creditEn, title, composer, displayName, displayNameEn }) => {
    const old = get().favorites;
    const favorites = old.some((row) => row.id === id)
      ? old.filter((row) => row.id !== id)
      : [{ id, name, nameEn, credit, creditEn, title, composer, displayName, displayNameEn }, ...old];
    let favoriteError = false;
    try {
      localStorage.setItem(savedKey, JSON.stringify(favorites));
    } catch {
      favoriteError = true;
    }
    set({ favorites, favoriteError });
  },
  showStudio: (stop, inspect) => {
    get().pause();
    stopStudio = stop;
    inspectStudio = inspect;
    set({ studio: true });
  },
  leaveStudio: () => {
    stopStudio?.();
    stopStudio = undefined;
    inspectStudio = undefined;
    set({ studio: false });
  },
  play: (index = get().index) => {
    if (get().studio) get().leaveStudio();
    cancelRecordBreathPause();
    const switching = index !== get().index;
    const element = select(index);
    if (!element) return;
    historyCleared = false;
    const request = ++playRequest;
    if (isPlayer(location.pathname) && location.pathname + location.search !== recordHref(index))
      replaceUrl(recordHref(index));
    if (element.paused) measureStart('record');
    if (switching) {
      set({ index, playing: true, waiting: element.paused, failed: false, loopRange: null, loopBars: [] });
    } else {
      set({ index, playing: true, waiting: element.paused, failed: false });
      const loop = get().loopRange;
      if (loop?.enabled) {
        const cur = currentTime();
        if (cur < loop.startTime - 0.02 || cur >= loop.endTime - 0.02) {
          get().seek(loop.startTime);
        }
      }
    }
    if (element.ended) element.currentTime = 0;
    void element.play().catch(() => {
      if (request === playRequest) playbackFailed();
    });
  },
  pause: () => {
    playRequest++;
    cancelRecordBreathPause();
    if (get().playing) cancelStart();
    savePosition(true);
    audio?.pause();
    if (get().waiting && audio && !audio.readyState) {
      pendingTime = currentTime();
      audio.removeAttribute('src');
      audio.load();
    }
    set({ playing: false, waiting: false });
  },
  seek: (time) => {
    cancelRecordBreathPause();
    const element = select(get().index);
    if (element) {
      element.preload = 'auto';
      // A pending MP3 seek can be truncated to whole microseconds when its
      // metadata arrives. Keep an exact downbeat on the selected side of the bar.
      pendingTime = Math.ceil(Math.max(0, Math.min(seconds(get().index), time)) * 1e6) / 1e6;
      applySeek();
      if (element.networkState === element.NETWORK_IDLE && !element.readyState) element.load();
    }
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

export function toggleRecord(index = useRecords.getState().index) {
  const s = useRecords.getState();
  if (s.playing && index === s.index) s.pause();
  else s.play(index);
}

export const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// Scope OS controls to a recording. Studio playback and the stand have their
// own transports, so a headset cannot wake a hidden recording underneath them.
export function mediaControls(index: number, title: string) {
  const session = navigator.mediaSession;
  if (!session || typeof MediaMetadata === 'undefined') return;
  const controls: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
    play: () => useRecords.getState().play(),
    pause: () => useRecords.getState().pause(),
    previoustrack: () => useRecords.getState().play((index + albums.length - 1) % albums.length),
    nexttrack: () => useRecords.getState().play((index + 1) % albums.length),
    seekto: ({seekTime}) => { if (seekTime !== undefined) useRecords.getState().seek(seekTime); },
    seekbackward: ({seekOffset}) => useRecords.getState().seek(currentTime() - (seekOffset ?? 10)),
    seekforward: ({seekOffset}) => useRecords.getState().seek(currentTime() + (seekOffset ?? 10)),
  };
  const actions = Object.keys(controls) as MediaSessionAction[];
  try {
    session.metadata = new MediaMetadata({ title, artist: albums[index].artist, album: 'Opuslin',
      artwork: [{src: '/icons/opuslin-512.png', sizes: '512x512', type: 'image/png'}] });
  } catch { /* Older embedded browsers may only support a subset of the API. */ }
  for (const action of actions) {
    try { session.setActionHandler(action, controls[action]!); } catch { /* Unsupported action. */ }
  }
  return () => {
    for (const action of actions) {
      try { session.setActionHandler(action, null); } catch { /* Unsupported action. */ }
    }
    session.metadata = null;
  };
}
