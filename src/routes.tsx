import { createElement, lazy, useReducer, type ComponentType } from 'react';
import type { PianoRollCanvasProps } from './components/PianoRollCanvas';
import type { GrandPianoStageProps } from './components/GrandPianoStage';
import type { Page } from './navigation';
import { Button } from './components/ui/button';
import { t } from './i18n';
import {
  isChunkLoadError,
  isReleaseStale,
  markReleaseStale,
  recoverFromStaleRelease,
} from './lib/releaseRecovery';

export function Unavailable({ onRetry }: { onRetry?: () => void }) {
  return <div className="route-unavailable" role="alert">
    <span>{t('此页面暂时无法打开。')}</span>
    <div className="route-unavailable-actions">
      {onRetry && <Button variant="secondary" onClick={onRetry}>{t('重试')}</Button>}
      <Button variant="outline" onClick={() => location.reload()}>{t('重新加载页面')}</Button>
    </div>
  </div>;
}

function shouldRecover(error: unknown): boolean {
  return isChunkLoadError(error) || isReleaseStale();
}

// Navigation can warm a route while the current screen is still interactive.
// A resolved component must render immediately, including on its first visit.
// Failed loads never latch permanently, and stale-release chunk 404s reload
// seamlessly into the target URL instead of flashing Unavailable.
export function routePage<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | undefined;
  let promise: Promise<ComponentType<P> | null> | undefined;
  let failed = false;

  const preload = () => {
    if (loaded) return Promise.resolve(loaded);
    if (!promise) {
      failed = false;
      promise = load().then(
        (m) => {
          loaded = m.default;
          return loaded;
        },
        (error) => {
          promise = undefined;
          if (shouldRecover(error)) {
            markReleaseStale();
            if (recoverFromStaleRelease()) {
              return new Promise<ComponentType<P> | null>(() => {});
            }
          }
          failed = true;
          return null;
        },
      );
    }
    return promise;
  };

  function Screen(props: P) {
    const [, bump] = useReducer((n: number) => n + 1, 0);
    if (loaded) return createElement(loaded, props);
    if (failed) {
      return createElement(Unavailable, {
        onRetry: () => {
          failed = false;
          promise = undefined;
          bump();
        },
      });
    }
    throw preload();
  }
  const isLoaded = () => Boolean(loaded);
  return Object.assign(Screen, { preload, isLoaded });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRecovery<T extends ComponentType<any>>(
  load: () => Promise<{ default: T }>,
) {
  return lazy<T>(() =>
    load().catch((error) => {
      if (shouldRecover(error)) {
        markReleaseStale();
        if (recoverFromStaleRelease()) {
          return new Promise<{ default: T }>(() => {});
        }
      }
      return { default: (() => createElement(Unavailable)) as unknown as T };
    }),
  );
}

export const Stand = routePage(() => import('./components/music/Stand'));
export const SiteFooter = routePage(async () => ({ default: (await import('./components/SiteFooter')).SiteFooter }));
export const HeaderMenu = routePage(async () => ({ default: (await import('./components/records/HeaderMenu')).HeaderMenu }));
export const StudioBar = routePage(async () => ({ default: (await import('./components/TransportBar')).StudioBar }));
export const MyPerformances = routePage(() => import('./components/records/MyPerformances'));
export const About = routePage(() => import('./components/About'));
export const AccountLibrary = routePage(() => import('./components/AccountLibrary'));

export const StudioPanel = routePage(async () => ({ default: (await import('./components/StudioPanel')).StudioPanel }));
export const PianoRoll = routePage<PianoRollCanvasProps>(async () => ({ default: (await import('./components/PianoRollCanvas')).PianoRollCanvas }));
export const GrandPianoStage = routePage<GrandPianoStageProps>(async () => ({ default: (await import('./components/GrandPianoStage')).GrandPianoStage }));
// TransportBar is already part of Workspace. Resolve its persistent version
// at the same time so it can move out of the score without a Suspense gap.
export const Workspace = routePage(async () => {
  const [module] = await Promise.all([import('./components/Workspace'), StudioBar.preload()]);
  return module;
});
export const Library = routePage(() => import('./components/Library'));
export const DiscoverShowcase = routePage(() => import('./components/records/DiscoverShowcase'));
export const Listening = routePage(() => import('./components/records/ListeningPage'));
export const Picks = routePage(() => import('./components/records/Picks'));
export const Browse = routePage(() => import('./components/repertoire/Browse'));
export const Repertoire = routePage(() => import('./components/repertoire/Repertoire'));
export const AlbumBrowser = routePage(() => import('./components/repertoire/AlbumBrowser'));
export const Playlists = routePage(() => import('./components/repertoire/Playlists'));
export const Composers = routePage(() => import('./components/repertoire/Composers'));
export const TranscribePanel = routePage(() => import('./components/TranscribePanel'));
export const IdentifyPanel = routePage(() => import('./components/IdentifyPanel'));

export function isRouteLoaded(page: Page, pathname = typeof location !== 'undefined' ? location.pathname : '/'): boolean {
  switch (page) {
    case 'library': return DiscoverShowcase.isLoaded();
    case 'about': return About.isLoaded();
    case 'listen': return Listening.isLoaded();
    case 'picks': return Picks.isLoaded();
    case 'browse':
      return pathname === '/browse/scores' || pathname === '/browse/scores/'
        ? Library.isLoaded()
        : Browse.isLoaded();
    case 'composers': return Composers.isLoaded();
    case 'albums': return AlbumBrowser.isLoaded();
    case 'playlists': return Playlists.isLoaded();
    case 'works': return Repertoire.isLoaded();
    case 'records': return MyPerformances.isLoaded();
    case 'transcribe': return TranscribePanel.isLoaded();
    case 'identify': return IdentifyPanel.isLoaded();
    case 'editor': return Workspace.isLoaded();
    case 'studio': return Workspace.isLoaded() && StudioPanel.isLoaded();
    case 'stand': return Stand.isLoaded();
    case 'profile': return AccountLibrary.isLoaded();
    case 'notFound': return true;
  }
}

export function prepareRoute(page: Page) {
  switch (page) {
    case 'about': return About.preload();
    case 'listen': return Listening.preload();
    case 'picks': return Picks.preload();
    case 'browse':
      if (location.pathname === '/browse/scores' || location.pathname === '/browse/scores/') return Library.preload();
      return Promise.all([Browse.preload(), import('./components/repertoire/albumIndex').then(m => m.loadAlbumIndex())]);
    case 'composers':
    case 'albums':
      return Promise.all([
        (page === 'albums' ? AlbumBrowser : Composers).preload(),
        import('./components/repertoire/albumIndex').then(m => m.loadAlbumIndex()),
      ]);
    case 'playlists': return Playlists.preload();
    case 'works': return Repertoire.preload();
    case 'records': return MyPerformances.preload();
    case 'transcribe': return TranscribePanel.preload();
    case 'identify': return IdentifyPanel.preload();
    case 'editor': return Workspace.preload();
    case 'studio': return Promise.all([Workspace.preload(), StudioPanel.preload()]);
    case 'profile': return navigator.onLine ? AccountLibrary.preload() : undefined;
  }
}
