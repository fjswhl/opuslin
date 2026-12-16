import { flushSync } from 'react-dom';
import './routeMotion.css';
import { albumPageId, composerPageId, currentPage, sharedTake, standRoute, workPageId, type Page } from './navigation';

export function readRoute() {
  return { hash: location.hash, stand: standRoute(), page: currentPage(), albumId: albumPageId(), composerId: composerPageId(), workId: workPageId(), shareId: sharedTake() };
}
type Route = ReturnType<typeof readRoute>;

const order: Page[] = ['library', 'browse', 'works', 'albums', 'composers', 'records', 'transcribe'];
function depth(r: Route) {
  if (r.page === 'studio') return 3;
  if (r.page === 'editor' || r.page === 'listen') return 2;
  if (r.hash.startsWith('#browse/')) return 1;
  return r.albumId || r.workId || r.composerId || r.page === 'profile' || r.page === 'about' ? 1 : 0;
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
  else if (other.albumId) selector = '.set-card[href="#albums/' + CSS.escape(other.albumId) + '"]';
  else if (route.composerId) selector = '.composer-covers';
  else if (other.composerId) selector = '#composer-' + CSS.escape(other.composerId);
  else if (route.page === 'library' && other.page === 'editor') selector = '.record-art';
  if (!selector) return;
  const node = document.querySelector<HTMLElement>(selector + ' .jacket');
  if (!node) return;
  const { top, bottom, width } = node.getBoundingClientRect();
  if (width && top < innerHeight && bottom > 0) return node;
}

export function watchNavigation(render: (next: Route, from: Route) => void, prepare: (page: Page) => Promise<unknown> | undefined) {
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
      document.querySelectorAll('[data-lift]').forEach(node => node.removeAttribute('data-lift'));
    }
  }

  async function navigate(event: HashChangeEvent) {
    if (event.newURL !== location.href) return;
    const id = ++revision;
    const to = readRoute();
    // Switching tracks replaces the hash without adding a history entry.
    const from = shown.page === 'listen' ? { ...shown, hash: new URL(event.oldURL).hash } : shown;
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
    if (loading) await Promise.race([loading.catch(() => {}), new Promise(resolve => setTimeout(resolve, 120))]);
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
      fallback = document.querySelector('main')?.animate?.([{ opacity: .5 }, { opacity: 1 }],
        { duration: 175, easing: 'ease-out' });
      return;
    }
    root.dataset.motion = direction(from, to);
    const sleeve = cover(from, to);
    sleeve?.setAttribute('data-lift', '');
    let target: HTMLElement | undefined;
    const transition = document.startViewTransition(() => {
      if (id !== revision) return;
      commit();
      if (!sleeve) return;
      target = cover(to, from);
      if (target && target.dataset.sleeve === sleeve.dataset.sleeve) target.setAttribute('data-lift', '');
    });
    active = transition;
    // A superseding tap can skip capture. The route itself is independent of
    // the animation and only the most recent navigation may clear its styles.
    transition.ready.catch(() => {});
    const finish = () => {
      if (transition !== active) return;
      active = undefined;
      delete root.dataset.motion;
      sleeve?.removeAttribute('data-lift');
      target?.removeAttribute('data-lift');
    };
    void transition.finished.then(finish, finish);
  }
  const reduce = () => { if (motion.matches) stop(); };
  motion.addEventListener('change', reduce);
  window.addEventListener('hashchange', navigate);
  return () => {
    revision++;
    stop();
    history.scrollRestoration = restoration;
    window.removeEventListener('hashchange', navigate);
    motion.removeEventListener('change', reduce);
  };
}
