import { catalogComposer, publicComposer } from '../catalog/composers';
import {
  BROWSE_ERA_IDS,
  BROWSE_GENRE_IDS,
  canonicalPathname,
  isAppRoute,
  legacyHashToUrl,
} from './appRoutes';
import { isPlayer } from './store/listeningHistory';
import type { Locale } from './i18n';

export { canonicalPathname, isAppRoute, legacyHashToUrl };

export const HOME_PATH = '/';
export const NAVIGATE_EVENT = 'opuslin:navigate';
export const SYNC_ROUTE_EVENT = 'opuslin:sync-route';

const HELP_PATHS: Record<Locale, string> = {
  'zh-CN': '/help/',
  'zh-TW': '/help/zh-tw/',
  en: '/help/en/',
  ja: '/help/ja/',
  ko: '/help/ko/',
  de: '/help/de/',
  fr: '/help/fr/',
};

export const helpPath = (language: Locale) => HELP_PATHS[language] ?? '/help/en/';

export const pageTitles = {
  library: '发现',
  browse: '曲库',
  picks: '精选演奏',
  works: '作品目录',
  composers: '作曲家',
  albums: '作品集',
  playlists: '播放列表',
  records: '我的音乐',
  listen: '唱片播放器',
  profile: '个人中心',
  about: '关于谱林',
  transcribe: '听音扒谱',
  identify: '听音识曲',
  editor: '作品',
  studio: '演奏室',
  stand: '谱架',
  notFound: '找不到此页面',
} as const;
export type Page = keyof typeof pageTitles;
export type ReturnPage = 'browse' | 'picks' | 'records' | 'library' | 'editor' | 'works' | 'albums' | 'composers' | 'playlists' | 'about';
export type StandMode = 'score' | 'track' | 'record';

const BROWSE_STATIC = new Set(['', 'scores', 'all', 'sets', 'themes', 'genres', 'periods']);
const BROWSE_GENRES = new Set<string>(BROWSE_GENRE_IDS);
const BROWSE_ERAS = new Set<string>(BROWSE_ERA_IDS);
const SCORE_ID = /^[A-Za-z0-9_-]{1,128}$/;

export function isPublicScoreId(id?: string | null): id is string {
  return Boolean(id && id !== 'custom' && id !== 'imported' && SCORE_ID.test(id));
}

export function editorHref(id?: string | null, time?: number) {
  const base = isPublicScoreId(id) ? '/editor/' + id : '/editor';
  if (time !== undefined && Number.isFinite(time) && time >= 0) {
    return base + '?t=' + Math.floor(time);
  }
  return base;
}

export function publicEditorUrl(id: string, time?: number) {
  if (!isPublicScoreId(id)) return '';
  return new URL(editorHref(id, time), location.origin).href;
}

export function editorPageId(pathname = location.pathname) {
  const match = /^\/editor\/([A-Za-z0-9_-]{1,128})\/?$/.exec(pathname);
  return match && isPublicScoreId(match[1]) ? match[1] : '';
}

export function editorStartTime(search = location.search) {
  const raw = new URLSearchParams(search).get('t') ?? '';
  return /^\d{1,5}$/.test(raw) ? Number(raw) : undefined;
}

export function composerHref(name: string) {
  return '/composers/' + encodeURIComponent(publicComposer(name));
}

export function playlistHref(id: string) {
  return '/playlists/' + id;
}

export function standHref(id: string, mode: StandMode = 'score', setlistId?: string) {
  const base = '/stand/' + mode + '/' + encodeURIComponent(id);
  return setlistId ? base + '?setlist=' + encodeURIComponent(setlistId) : base;
}

export function studioHref(shareId?: string | null) {
  return shareId ? '/studio/' + shareId : '/studio';
}

export function currentUrl(loc: Pick<Location, 'pathname' | 'search'> = location) {
  return canonicalPathname(loc.pathname) + loc.search;
}

export function linkUrl(anchor: Pick<HTMLAnchorElement, 'pathname' | 'search'>) {
  return canonicalPathname(anchor.pathname) + anchor.search;
}

export function urlSearchQuery(search = location.search) {
  return new URLSearchParams(search).get('q') ?? '';
}

export function searchHref(pathname: string, query: string, currentSearch = '') {
  const params = new URLSearchParams(currentSearch);
  const trimmed = query.trim();
  if (trimmed) params.set('q', trimmed);
  else params.delete('q');
  const qs = params.toString();
  return canonicalPathname(pathname) + (qs ? '?' + qs : '');
}

export function composerPageId(pathname = location.pathname) {
  const match = /^\/composers\/([^/]+)$/.exec(pathname);
  if (!match) return '';
  try {
    const decoded = decodeURIComponent(match[1]);
    if (decoded === '.' || decoded === '..' || /[/?#\\]/.test(decoded)) return '';
    return catalogComposer(decoded);
  } catch {
    return '';
  }
}

export function albumPageId(pathname = location.pathname) {
  const match = /^\/albums\/([A-Za-z0-9_-]{1,128})\/?$/.exec(pathname);
  return match ? match[1] : '';
}

export function playlistPageId(pathname = location.pathname) {
  const match = /^\/playlists\/([a-z0-9-]{1,64})\/?$/.exec(pathname);
  return match ? match[1] : '';
}

export function workPageId(pathname = location.pathname) {
  const match = /^\/works\/(\d{1,10})\/?$/.exec(pathname);
  return match ? Number(match[1]) : 0;
}

export function workPart(search = location.search) {
  const raw = new URLSearchParams(search).get('part') ?? '';
  return /^[1-9]\d{0,3}$/.test(raw) ? Number(raw) : 0;
}

export function sharedTake(pathname = location.pathname) {
  return /^\/studio\/([0-9a-f]{32})\/?$/.exec(pathname)?.[1] ?? null;
}

export function standRoute(pathname = location.pathname, search = location.search) {
  const rawSetlist = new URLSearchParams(search).get('setlist')?.trim() || '';
  const setlistId = rawSetlist && rawSetlist.length <= 128 && !/[/?#\\]/.test(rawSetlist) ? rawSetlist : undefined;
  if (/^\/stand\/?$/.test(pathname)) return { mode: 'score' as const, id: '', ...(setlistId ? { setlistId } : {}) };
  const match = /^\/stand\/(score|track|record)\/([^/]*)$/.exec(pathname);
  if (!match) return null;
  try {
    const id = decodeURIComponent(match[2]);
    if (id === '.' || id === '..' || /[/?#\\]/.test(id)) return null;
    return { mode: match[1] as StandMode, id, ...(setlistId ? { setlistId } : {}) };
  } catch {
    return null;
  }
}

export function browseSubpath(pathname = location.pathname): string | null {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (clean === '/browse') return '';
  if (!clean.startsWith('/browse/')) return null;
  const sub = clean.slice('/browse/'.length);
  if (BROWSE_STATIC.has(sub)) return sub;
  const [kind, id, extra] = sub.split('/');
  if (extra !== undefined || !id) return null;
  if (kind === 'genre' && BROWSE_GENRES.has(id)) return sub;
  if (kind === 'period' && BROWSE_ERAS.has(id)) return sub;
  return null;
}

export function currentPage(pathname = location.pathname): Page {
  const clean = canonicalPathname(pathname);
  if (clean === '/') return 'library';
  if (isPlayer(clean)) return 'listen';
  if (standRoute(clean)) return 'stand';
  if (editorPageId(clean)) return 'editor';
  if (sharedTake(clean)) return 'studio';
  if (browseSubpath(clean) !== null) return 'browse';
  if (workPageId(clean)) return 'works';
  if (albumPageId(clean)) return 'albums';
  if (playlistPageId(clean)) return 'playlists';
  if (composerPageId(clean)) return 'composers';
  const segment = clean.slice(1);
  if (segment !== 'notFound' && segment !== 'listen' && Object.hasOwn(pageTitles, segment)) {
    return segment as Page;
  }
  return 'notFound';
}

export interface NavigateOptions {
  replace?: boolean;
  state?: unknown;
}

function resolveTarget(to: string): string {
  const converted = to.startsWith('#') ? legacyHashToUrl(to) : null;
  const raw = converted ?? to;
  const url = new URL(raw, location.origin);
  return canonicalPathname(url.pathname) + url.search;
}

export function navigate(to: string, options?: NavigateOptions): boolean {
  const nextUrl = resolveTarget(to);
  const prevUrl = currentUrl();
  if (nextUrl === prevUrl && !options?.replace && options?.state === undefined) return false;
  if (options?.replace) {
    history.replaceState(options.state !== undefined ? options.state : history.state, '', nextUrl);
  } else {
    history.pushState(options?.state ?? null, '', nextUrl);
  }
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail: { prevUrl, nextUrl, replace: !!options?.replace } }));
  return true;
}

// Update the URL without triggering a page transition (e.g. switching tracks in the player
// or stripping one-shot query params such as `?t=45`).
export function replaceUrl(to: string, state: unknown = history.state) {
  const nextUrl = resolveTarget(to);
  const current = location.pathname + location.search + (location.hash.startsWith('#/') ? location.hash : '');
  if (current === nextUrl) return;
  history.replaceState(state, '', nextUrl);
  window.dispatchEvent(new CustomEvent(SYNC_ROUTE_EVENT));
}

// Normalize legacy hash URLs, `?opuslin-login`, `?pianora-upgrade`, and trailing slashes
// synchronously before React mounts so the first render uses the canonical path.
export function normalizeInitialUrl(defaultRecordHref?: () => string) {
  const url = new URL(location.href);
  let targetPathname = url.pathname;
  let targetSearch = url.search;
  let targetHash = url.hash;
  let changed = false;

  if (targetSearch === '?pianora-upgrade') {
    targetSearch = '';
    changed = true;
  }

  const params = new URLSearchParams(targetSearch);
  const loginKey = params.has('opuslin-login') ? 'opuslin-login' : params.has('pianora-login') ? 'pianora-login' : null;
  if (loginKey) {
    const loginTarget = params.get(loginKey) ?? '';
    params.delete(loginKey);
    const nextSearch = params.toString();
    targetSearch = nextSearch ? '?' + nextSearch : '';
    if ((targetPathname === '/' || targetPathname === '/index.html') && loginTarget) {
      const migrated = legacyHashToUrl('#' + loginTarget);
      if (migrated) {
        const parsed = new URL(migrated, location.origin);
        targetPathname = parsed.pathname;
        if (parsed.search) targetSearch = parsed.search;
      }
    }
    changed = true;
  }

  const legacy = legacyHashToUrl(targetHash);
  if (legacy) {
    const resolved = legacy === '/listen' || legacy.startsWith('/listen?')
      ? (defaultRecordHref?.() ?? '/picks') + (legacy.includes('?') ? legacy.slice(legacy.indexOf('?')) : '')
      : legacy;
    const parsed = new URL(resolved, location.origin);
    targetPathname = parsed.pathname;
    if (parsed.search) targetSearch = parsed.search;
    targetHash = '';
    changed = true;
  }

  const canonical = isAppRoute(targetPathname) ? canonicalPathname(targetPathname) : targetPathname;
  if (canonical !== targetPathname) {
    targetPathname = canonical;
    changed = true;
  }

  if (changed) {
    history.replaceState(history.state, '', targetPathname + targetSearch + targetHash);
  }
}
