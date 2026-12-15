import { albums } from './featured';
import durations from '../assets/records/full/durations.json';

export const seconds = (index: number) => durations[albums[index].score];
export const recordPath = (index: number) => 'listen/' + albums[index].score + '/v1';
export const recordHref = (index: number) => '#' + recordPath(index);
export const isPlayer = (hash: string) => hash === '#listen' || hash.startsWith('#listen/');

export function publicRecord(index: number, time?: number) {
  const url = new URL('/' + recordPath(index) + '/', location.origin);
  if (time !== undefined) url.searchParams.set('t', String(Math.floor(time)));
  return url.href;
}

// A public page has its own crawlable HTML. Enter the same client-side route
// that the player bar uses, dropping referral parameters and never autoplaying.
export function enterRecordPage() {
  if (/^\/listen\/?$/.test(location.pathname)) {
    history.replaceState(history.state, '', '/#picks');
    return;
  }
  const match = /^\/(listen\/[a-z0-9_]+\/v1)\/?$/.exec(location.pathname);
  if (!match) return;
  const at = new URLSearchParams(location.search).get('t') ?? '';
  history.replaceState(history.state, '', '/#' + match[1] + '?t=' + (/^\d{1,5}$/.test(at) ? at : '0'));
}

export function recordRoute(hash: string) {
  const [path, query] = hash.split('?');
  const index = albums.findIndex((_, i) => recordHref(i) === path.replace(/\/$/, ''));
  const at = new URLSearchParams(query).get('t') ?? '';
  const time = index >= 0 && /^\d{1,5}$/.test(at) && Number(at) < seconds(index) ? Number(at) : undefined;
  return { index, time };
}

const key = 'opuslin.listening.v1';
export interface Bookmark { index: number; time: number }
export function readRecent(): Bookmark[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.slice(0, albums.length).flatMap(item => {
      const index = albums.findIndex(a => a.score === item?.score);
      return index >= 0 && Number.isFinite(item.time) && item.time > 0 && item.time < seconds(index)
        ? [{ index, time: item.time }] : [];
    });
  } catch { return []; }
}

export function saveRecent(list: Bookmark[]) {
  try {
    if (!list.length) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(list.map(({index, time}) => ({score: albums[index].score, time}))));
  } catch { /* The player still works without persistent storage. */ }
}
