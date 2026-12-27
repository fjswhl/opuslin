import { flushSync } from 'react-dom';
import './routeMotion.css';
import {
  NAVIGATE_EVENT,
  SYNC_ROUTE_EVENT,
  albumPageId,
  canonicalPathname,
  composerPageId,
  currentPage,
  currentUrl,
  editorPageId,
  isAppRoute,
  legacyHashToUrl,
  navigate,
  playlistPageId,
  sharedTake,
  standRoute,
  workPageId,
  type Page,
} from './navigation';
import { recordHref } from './store/listeningHistory';
import { useRecords } from './store/recordPlayer';
import { isReleaseStale, markUserNavigation, recoverFromStaleRelease } from './lib/releaseRecovery';
import { isRouteLoaded } from './routes';

export function readRoute() {
  const pathname = canonicalPathname(location.pathname);
  const search = location.search;
  return {
    url: pathname + search,
    pathname,
    search,
    stand: standRoute(pathname),
    page: currentPage(pathname),
    albumId: albumPageId(pathname),
    playlistId: playlistPageId(pathname),
    composerId: composerPageId(pathname),
    workId: workPageId(pathname),
    editorId: editorPageId(pathname),
    shareId: sharedTake(pathname),
  };
}
export type Route = ReturnType<typeof readRoute>;

const order: Page[] = [
  'library',
  'browse',
  'playlists',
  'works',
  'albums',
  'composers',
  'records',
  'transcribe',
];
function depth(r: Route) {
  if (r.page === 'studio') return 3;
  if (r.page === 'editor' || r.page === 'listen') return 2;
  if (r.pathname.startsWith('/browse/')) return 1;
  return r.albumId ||
    r.playlistId ||
    r.workId ||
    r.composerId ||
    r.page === 'profile' ||
    r.page === 'about'
    ? 1
    : 0;
}
function direction(from: Route, to: Route) {
  // The two detail pages are nested when browsing a composer's albums.
  if (from.composerId && to.albumId) return 'open';
  if (from.albumId && to.composerId) return 'close';
  const diff = depth(to) - depth(from);
  if (diff) return diff > 0 ? 'open' : 'close';
  return order.indexOf(to.page) < order.indexOf(from.page) ? 'previous' : 'next';
}

// Only lift the selected sleeve. A composer or a search page can have several
// copies of the same illustration, including one inside the fixed player.
function cover(route: Route, other: Route) {
  let selector: string | undefined;
  if (route.albumId) selector = '.set-cover';
  else if (route.page === 'editor') selector = '.piece-art';
  else if (other.albumId) selector = '.set-card[href="/albums/' + CSS.escape(other.albumId) + '"]';
  else if (route.composerId) selector = '.composer-covers';
  else if (other.composerId) selector = '#composer-' + CSS.escape(other.composerId);
  else if (route.page === 'library' && other.page === 'editor') selector = '.record-art';
  if (!selector) return;
  const node = document.querySelector<HTMLElement>(selector + ' .jacket');
  if (!node) return;
  const { top, bottom, width } = node.getBoundingClientRect();
  if (width && top < innerHeight && bottom > 0) return node;
}

export function watchNavigation(
  render: (next: Route, from: Route) => void,
  prepare: (page: Page) => Promise<unknown> | undefined,
) {
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  let shown = readRoute();
  let revision = 0;
  let active: ViewTransition | undefined;
  let fallback: Animation | undefined;

  function stop() {
    active?.skipTransition();
    fallback?.cancel();
    if (active) {
      active = undefined;
      delete root.dataset.motion;
      document.querySelectorAll('[data-lift]').forEach((node) => {
        node.removeAttribute('data-lift');
      });
    }
  }

  async function transition() {
    const id = ++revision;
    const to = readRoute();
    const from = shown;
    if (to.url === from.url && to.page === from.page) return;
    markUserNavigation();
    if (isReleaseStale() && !isRouteLoaded(to.page, to.pathname) && recoverFromStaleRelease()) {
      return;
    }
    stop();
    // The stand covers a mounted player. Returning must not remount it,
    // reset its queue or move the catalogue underneath the reader.
    if (to.stand || from.stand) {
      shown = to;
      flushSync(() => render(to, from));
      return;
    }
    const loading = prepare(to.page);
    // Never hold the browser's snapshot lock across a network request.
    if (loading)
      await Promise.race([
        loading.catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 120)),
      ]);
    if (id !== revision) return;
    function commit() {
      if (id !== revision) return;
      shown = to;
      window.scrollTo(0, 0);
      flushSync(() => render(to, from));
    }
    if (motion.matches || document.hidden) return commit();
    if (typeof document.startViewTransition !== 'function') {
      commit();
      // Transforming main would re-anchor the fixed player to the document.
      fallback = document
        .querySelector('main')
        ?.animate?.([{ opacity: 0.5 }, { opacity: 1 }], { duration: 175, easing: 'ease-out' });
      return;
    }
    const dir = direction(from, to);
    const supportsTypes =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('selector(:active-view-transition-type(next))');
    if (!supportsTypes) root.dataset.motion = dir;
    const sleeve = cover(from, to);
    sleeve?.setAttribute('data-lift', '');
    let target: HTMLElement | undefined;
    const update = () => {
      if (id !== revision) return;
      commit();
      if (!sleeve) return;
      target = cover(to, from);
      if (target && target.dataset.sleeve === sleeve.dataset.sleeve)
        target.setAttribute('data-lift', '');
    };
    const start = document.startViewTransition.bind(document) as unknown as (
      arg: (() => void) | { update: () => void; types: string[] },
    ) => ViewTransition;
    const transitionRef = supportsTypes ? start({ update, types: [dir] }) : start(update);
    active = transitionRef;
    // A superseding tap can skip capture. The route itself is independent of
    // the animation and only the most recent navigation may clear its styles.
    transitionRef.ready.catch(() => {});
    const finish = () => {
      if (transitionRef !== active) return;
      active = undefined;
      delete root.dataset.motion;
      sleeve?.removeAttribute('data-lift');
      target?.removeAttribute('data-lift');
    };
    void transitionRef.finished.then(finish, finish);
  }

  function onDocumentClick(event: MouseEvent) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download')) return;
    const targetAttr = link.getAttribute('target');
    if (targetAttr && targetAttr.toLowerCase() !== '_self') return;
    if (link.getAttribute('rel')?.split(/\s+/).includes('external')) return;
    const raw = link.getAttribute('href') ?? '';
    if (raw.startsWith('#')) {
      const legacy = legacyHashToUrl(raw);
      if (!legacy) return;
      event.preventDefault();
      navigate(legacy === '/listen' ? recordHref(useRecords.getState().index) : legacy);
      return;
    }
    let url: URL;
    try {
      url = new URL(link.href);
    } catch {
      return;
    }
    if (url.origin !== location.origin || !isAppRoute(url.pathname)) return;
    markUserNavigation();
    const target = canonicalPathname(url.pathname) + url.search;
    if (target === currentUrl()) {
      event.preventDefault();
      if (window.scrollY > 0) window.scrollTo(0, 0);
      return;
    }
    // When a newer release has already activated in the background and the
    // destination route chunk is not in memory, let the browser perform a clean
    // document navigation instead of fetching a deleted hashed chunk.
    if (
      isReleaseStale() &&
      navigator.onLine !== false &&
      !isRouteLoaded(currentPage(url.pathname), url.pathname)
    ) {
      return;
    }
    event.preventDefault();
    navigate(target);
  }

  function onHashChange() {
    const legacy = legacyHashToUrl(location.hash);
    if (!legacy) return;
    const resolved =
      legacy === '/listen' || legacy.startsWith('/listen?')
        ? recordHref(useRecords.getState().index) +
          (legacy.includes('?') ? legacy.slice(legacy.indexOf('?')) : '')
        : legacy;
    history.replaceState(history.state, '', resolved);
    void transition();
  }

  function onPopState() {
    const canonical = isAppRoute(location.pathname)
      ? canonicalPathname(location.pathname)
      : location.pathname;
    if (canonical !== location.pathname) {
      history.replaceState(history.state, '', canonical + location.search);
    }
    void transition();
  }

  const onNavigate = () => {
    void transition();
  };
  const onSyncRoute = () => {
    shown = readRoute();
  };
  const reduce = () => {
    if (motion.matches) stop();
  };

  motion.addEventListener('change', reduce);
  document.addEventListener('click', onDocumentClick);
  window.addEventListener(NAVIGATE_EVENT, onNavigate);
  window.addEventListener(SYNC_ROUTE_EVENT, onSyncRoute);
  window.addEventListener('popstate', onPopState);
  window.addEventListener('hashchange', onHashChange);
  return () => {
    revision++;
    stop();
    history.scrollRestoration = restoration;
    document.removeEventListener('click', onDocumentClick);
    window.removeEventListener(NAVIGATE_EVENT, onNavigate);
    window.removeEventListener(SYNC_ROUTE_EVENT, onSyncRoute);
    window.removeEventListener('popstate', onPopState);
    window.removeEventListener('hashchange', onHashChange);
    motion.removeEventListener('change', reduce);
  };
}
