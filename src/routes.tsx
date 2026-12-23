import { createElement, type ComponentType } from 'react';
import type { PianoRollCanvasProps } from './components/PianoRollCanvas';
import type { Page } from './navigation';
import { Button } from './components/ui/button';
import { t } from './i18n';

export function Unavailable() {
  return <div className="route-unavailable" role="alert">
    {t('此页面暂时无法打开。')}
    <Button variant="outline" onClick={() => location.reload()}>{t('重新加载页面')}</Button>
  </div>;
}

// Navigation can warm a route while the current screen is still interactive.
// A resolved component must render immediately, including on its first visit.
function routePage<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | undefined;
  let promise: Promise<ComponentType<P>> | undefined;
  const preload = () => promise ??= load().then(m => m.default, () => Unavailable)
    .then(component => loaded = component);
  function Screen(props: P) {
    if (loaded) return createElement(loaded, props);
    throw preload();
  }
  return Object.assign(Screen, { preload });
}

export const Stand = routePage(() => import('./components/music/Stand'));
export const StudioBar = routePage(async () => ({ default: (await import('./components/TransportBar')).StudioBar }));
export const MyPerformances = routePage(() => import('./components/records/MyPerformances'));
export const About = routePage(() => import('./components/About'));
export const AccountLibrary = routePage(() => import('./components/AccountLibrary'));

export const StudioPanel = routePage(async () => ({ default: (await import('./components/StudioPanel')).StudioPanel }));
export const PianoRoll = routePage<PianoRollCanvasProps>(async () => ({ default: (await import('./components/PianoRollCanvas')).PianoRollCanvas }));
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
