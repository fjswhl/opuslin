import { normalizeSearch, searchTerms } from '../../catalog/search';
import { create } from 'zustand';
import { albums } from './featured';
import durations from '../assets/records/full/durations.json';
import { formatMessage } from '../i18n/catalog';
import type { ScorePreset } from '../engine/presets';

export { albums };
const files = import.meta.glob<string>('../assets/records/full/*.mp3', {
  eager: true, query: '?url&no-inline', import: 'default',
});
export function seconds(index: number) {
  return durations[albums[index].score];
}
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
    nameEn: formatMessage('en', record.title),
    composer: record.artist,
  };
}
export function matchingAlbums(query: string) {
  const terms = searchTerms(query);
  return albums.map((_, i) => i).filter((i) => {
    const a = albums[i];
    const name = normalizeSearch(
      [a.title, formatMessage('en', a.title), a.composer, a.artist, a.opus].join(' '),
    );
    return terms.every((term) => name.includes(term));
  });
}

interface Records {
  index: number;
  playing: boolean;
  failed: boolean;
  favoriteError: boolean;
  favorites: Favorite[];
  studio: boolean;
  toggleFavorite: (item: Favorite) => void;
  play: (index?: number) => void;
  pause: () => void;
  seek: (time: number) => void;
  showStudio: (stop: () => void) => void;
  leaveStudio: () => void;
}
let audio: HTMLAudioElement | null = null;
let playRequest = 0;
// Assign the selected URL synchronously inside the user gesture. The browser
// can start playback and seek by Range without materializing a whole MP3 blob.
function select(index: number) {
  const score = albums[index].score;
  if (audio && (audio.dataset.score !== score || audio.error)) {
    audio.dataset.score = score;
    audio.src = files['../assets/records/full/' + score + '.mp3'];
  }
  return audio;
}

// Keep the heavy MIDI engine out of the discovery bundle.
let stopStudio: (() => void) | undefined;
export function mountAudio(element: HTMLAudioElement | null) {
  if (!element && audio) {
    playRequest++;
    audio.pause();
    audio.removeAttribute('src');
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

export const useRecords = create<Records>((set, get) => ({
  index: daily(),
  playing: false,
  failed: false,
  studio: false,
  favorites: readFavorites(),
  favoriteError: false,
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
  showStudio: (stop) => {
    get().pause();
    stopStudio = stop;
    set({ studio: true });
  },
  leaveStudio: () => {
    stopStudio?.();
    stopStudio = undefined;
    set({ studio: false });
  },
  play: (index = get().index) => {
    if (get().studio) get().leaveStudio();
    const element = select(index);
    if (!element) return;
    const request = ++playRequest;
    set({ index, playing: true, failed: false });
    if (element.ended) element.currentTime = 0;
    void element.play().catch(() => {
      if (request === playRequest) set({ playing: false, failed: true });
    });
  },
  pause: () => {
    playRequest++;
    audio?.pause();
    set({ playing: false });
  },
  seek: (time) => {
    const element = select(get().index);
    if (element) {
      element.preload = 'auto';
      // A pending MP3 seek can be truncated to whole microseconds when its
      // metadata arrives. Keep an exact downbeat on the selected side of the bar.
      element.currentTime = Math.ceil(Math.max(0, time) * 1e6) / 1e6;
    }
  },
}));

export function toggleRecord(index = useRecords.getState().index) {
  const s = useRecords.getState();
  if (s.playing && index === s.index) s.pause();
  else s.play(index);
}

export const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
