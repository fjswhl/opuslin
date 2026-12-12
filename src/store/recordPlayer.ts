import { normalizeSearch, searchTerms } from '../../catalog/search';
import { create } from 'zustand';
import { t } from '../i18n';
import { formatMessage } from '../i18n/catalog';
import type { ScorePreset } from '../engine/presets';

export const albums = [
  {
    score: 'bach_wtc1_prelude1',
    title: 'C 大调前奏曲',
    artist: 'J. S. Bach',
    composer: '巴赫',
    opus: 'BWV 846',
    sample: 'bwv846-0',
    seconds: 16.65,
  },
  {
    score: 'satie_gymnopedie_1',
    title: '第一号裸体舞曲',
    artist: 'Erik Satie',
    composer: '萨蒂',
    opus: 'Gymnopédie No. 1',
    sample: 'satie_gymnopedie_1-5-6-steady',
    seconds: 6.7,
  },
  {
    score: 'mozart_sonata_k545_1',
    title: 'C 大调钢琴奏鸣曲',
    artist: 'W. A. Mozart',
    composer: '莫扎特',
    opus: 'K. 545',
    sample: 'mozart_sonata_k545_1-1-2-steady',
    seconds: 4.36,
  },
  {
    score: 'bach_invention_01',
    title: 'C 大调二部创意曲',
    artist: 'J. S. Bach',
    composer: '巴赫',
    opus: 'BWV 772',
    sample: 'bach_invention_01-1-2-steady',
    seconds: 6.7,
  },
  {
    score: 'short_etude',
    title: '月光小品',
    artist: 'Pianora',
    composer: '琴境',
    opus: 'Lune Miniature',
    sample: 'short_etude-3-4-steady',
    seconds: 8.53,
  },
] as const;
export const recordOrder = [0, 1, 2, 3, 4];
export const variants = ['保持原速', '末拍放慢', '两小节渐慢'] as const;

const urls = import.meta.glob<string>('../assets/{records,studies}/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});
const tracks = new Map(Object.entries(urls).map(([key, url]) => [key.split('/').pop()!.slice(0, -4), url]));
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
export function albumIndex(clip: string) {
  return Math.max(
    0,
    albums.findIndex((album) => clip.startsWith(album.score + '-')),
  );
}
export function matchingAlbums(query: string) {
  const terms = searchTerms(query);
  return recordOrder.filter((i) => {
    const a = albums[i];
    const name = normalizeSearch(
      [a.title, formatMessage('en', a.title), a.composer, a.artist, a.opus].join(' '),
    );
    return terms.every((term) => name.includes(term));
  });
}

// The four-bar record and the practice excerpts use the same timing functions
// as scripts/render-catalog-studies.mjs. Keep musical position when comparing.
function timing(clip: string) {
  if (clip.startsWith('bwv846-')) return { offset: 0, variant: Number(clip.at(-1)) };
  if (clip.startsWith('bach_wtc1_prelude1-3-4-'))
    return { offset: 8, variant: clip.endsWith('rit') ? 2 : clip.endsWith('lastbeat') ? 1 : 0 };
  return { offset: 0, variant: 0 };
}
export function scoreTime(sec: number, clip: string) {
  const { offset, variant } = timing(clip);
  const s = sec + offset;
  if (variant === 1 && s > 15) return 15 + (s - 15) / 1.65;
  if (variant === 2 && s > 8) return 8 + (Math.sqrt(1 + 0.19 * (s - 8)) - 1) / 0.095;
  return s;
}
export function audioTime(tick: number, clip: string) {
  const { offset, variant } = timing(clip);
  const extra =
    variant === 2 ? 0.0475 * Math.max(0, tick - 8) ** 2 : variant === 1 ? 0.65 * Math.max(0, tick - 15) : 0;
  return Math.max(0, tick + extra - offset);
}
export function excerpt(clip: string) {
  const [first, last] = clip.startsWith('bwv846-') ? [1, 4] : clip.split('-').slice(-3, -1).map(Number);
  return t('第 {0}–{1} 小节', first, last);
}

interface Records {
  clip: string;
  playing: boolean;
  practice: boolean;
  failed: boolean;
  favoriteError: boolean;
  favorites: Favorite[];
  studio: boolean;
  toggleFavorite: (item: Favorite) => void;
  play: (clip?: string, start?: number, practice?: boolean) => void;
  pause: () => void;
  seek: (time: number) => void;
  compare: (variant: number) => void;
  showStudio: (stop: () => void) => void;
  leaveStudio: () => void;
}
let audio: HTMLAudioElement | null = null;
let playRequest = 0;
// Some static hosts ignore byte ranges. An object URL keeps the short samples
// seekable there too. Only the current recording needs a live object URL.
let loadedUrl: string | undefined;
let pending: AbortController | undefined;
function releasePreview() {
  pending?.abort();
  pending = undefined;
  if (loadedUrl) URL.revokeObjectURL(loadedUrl);
  loadedUrl = undefined;
}
async function cue(clip: string, start: number | undefined, play: boolean) {
  const element = audio;
  const src = tracks.get(clip);
  if (!element || !src) return;
  const request = ++playRequest;
  try {
    if (element.dataset.clip !== clip || useRecords.getState().failed) {
      delete element.dataset.clip;
      element.pause();
      // Clear the previous clock immediately while the next file loads.
      element.removeAttribute('src');
      element.load();
      releasePreview();
      const task = new AbortController();
      pending = task;
      const response = await fetch(src, { signal: task.signal });
      if (!response.ok) throw new Error('Missing preview');
      const data = await response.blob();
      if (request !== playRequest) return;
      pending = undefined;
      loadedUrl = URL.createObjectURL(data);
      element.src = loadedUrl;
      element.dataset.clip = clip;
      element.preload = 'auto';
    }
    if (start !== undefined) element.currentTime = Math.max(0, start);
    if (play) await element.play();
  } catch {
    if (request === playRequest) useRecords.setState({ playing: false, failed: true });
  }
}
// Keep the heavy MIDI engine out of the discovery bundle.
let stopStudio: (() => void) | undefined;
export function mountAudio(element: HTMLAudioElement | null) {
  if (!element && audio) {
    playRequest++;
    audio.pause();
    releasePreview();
  }
  audio = element;
}
export function previewAudio() {
  return audio;
}
export const useRecords = create<Records>((set, get) => ({
  clip: albums[0].sample,
  playing: false,
  practice: false,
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
  play: (clip = get().clip, start, practice = false) => {
    if (!tracks.has(clip)) {
      set({ failed: true });
      return;
    }
    if (get().studio) get().leaveStudio();
    if (get().failed && audio) delete audio.dataset.clip;
    set({ clip, playing: true, practice, studio: false, failed: false });
    void cue(clip, start, true);
  },
  pause: () => {
    playRequest++;
    pending?.abort();
    audio?.pause();
    set({ playing: false });
  },
  seek: (time) => {
    const { clip, playing } = get();
    if (audio && audio.dataset.clip === clip && !get().failed) audio.currentTime = Math.max(0, time);
    else void cue(clip, time, playing);
  },
  compare: (variant) => {
    const { playing, clip, play } = get();
    const tick = scoreTime(audio?.currentTime ?? 0, clip);
    const next = 'bwv846-' + variant;
    play(next, audioTime(playing && tick >= 8 && tick < 16 ? tick : 8, next));
  },
}));
export function togglePreview(clip = useRecords.getState().clip) {
  const s = useRecords.getState();
  if (s.playing && clip === s.clip) s.pause();
  else s.play(clip);
}
