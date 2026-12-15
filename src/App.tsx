import { display, t, useLocale } from './i18n';
import { pageTitles, type ReturnPage } from './navigation';
import { readRoute, watchNavigation } from './routeMotion';
import { SiteFooter } from './components/SiteFooter';
import { RecordHeader } from './components/records/RecordHeader';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Collection, Discover } from './components/records/Collection';
import { Listening, RecordAudio, RecordBar } from './components/records/Listening';
import { pauseForStand, useRecords, watchFavorites } from './store/recordPlayer';
import { Button } from './components/ui/button';
import { Library } from './components/Library';
import { useComposers } from './engine/presets';
import { useScoreStore, type AlbumPlayback } from './store/useScoreStore';
import {
  About, AccountLibrary, AlbumBrowser, Composers, MyPerformances, Repertoire, Stand, StudioBar,
  TranscribePanel, Workspace, prepareRoute,
} from './routes';

export function App() {
  const language = useLocale();
  const [{page, workId, albumId, composerId, shareId}, setRoute] = useState(readRoute);
  useEffect(watchFavorites, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = page === 'about' ? t(pageTitles.about) : t('Opuslin 谱林 · 看见音乐');
  }, [language, page]);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  const [accountChecked, setAccountChecked] = useState(false);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  useEffect(() => {
    if (!online) return;
    const abort = new AbortController();
    fetch('/api/account/options', { signal: abort.signal })
      .then((r) => r.json())
      .then((options) => setPublishableKey(options.publishableKey ?? null))
      .catch(() => {})
      .finally(() => {
        if (!abort.signal.aborted) setAccountChecked(true);
      });
    return () => abort.abort();
  }, [online]);
  const [stand, setStand] = useState(() => readRoute().stand);
  const beneath = useRef<{ hash: string; focus: Element | null } | undefined>(undefined);
  const [composerQuery, setComposerQuery] = useState('');
  const composers = useComposers(page === 'library' || (page === 'composers' && !composerId));
  const canSearch = page === 'library' || page === 'records' || page === 'works' || page === 'albums' || page === 'composers';
  const [returnTo, setReturnTo] = useState<ReturnPage>('library');
  useEffect(() => {
    if (canSearch || page === 'editor' || page === 'about') setReturnTo(page);
  }, [canSearch, page]);
  const [query, setQuery] = useState('');
  const studioPlayer = useRecords((s) => s.studio);
  const favoriteError = useRecords((s) => s.favoriteError);
  const search = query.trim();
  const skipWarmup = !!stand || !!shareId || page === 'profile' || page === 'about';
  useEffect(() => {
    if (skipWarmup) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      void import('./engine/assetPacks')
        .then(({ warmPerformanceAssets }) => {
          if (!disposed) stop = warmPerformanceAssets();
        })
        .catch(() => {});
    }, 1000);
    return () => {
      disposed = true;
      clearTimeout(timer);
      stop?.();
    };
  }, [skipWarmup]);
  const upload = useRef<HTMLInputElement>(null);
  const pipelineBusy = useScoreStore((s) => s.pipelineBusy);
  const { selectPreset, importFile } = useScoreStore.getState();
  const fileError = useScoreStore((s) => s.error);
  useEffect(() => watchNavigation((route, from) => {
    setStand(route.stand);
    if (route.stand) {
      if (!from.stand) beneath.current = { hash: from.hash, focus: document.activeElement };
      pauseForStand();
      useScoreStore.setState({ playOnReady: false });
      return;
    }
    if (from.stand) {
      const original = beneath.current;
      beneath.current = undefined;
      if (original?.hash === route.hash) {
        const focus = original.focus;
        if (focus instanceof HTMLElement) requestAnimationFrame(() => focus.focus({ preventScroll: true }));
        return;
      }
      window.scrollTo(0, 0);
    }
    const next = route.page;
    setRoute(route);
    if (next !== 'editor') useScoreStore.setState({playOnReady: false, albumPlayback: undefined});
    if (next === 'transcribe' || next === 'studio' || next === 'editor') useRecords.getState().pause();
    if (next === 'listen' || next === 'transcribe' || next === 'editor' || route.shareId)
      useRecords.getState().leaveStudio();
  }, prepareRoute), []);

  const showFooter = canSearch || page === 'profile' || page === 'about';
  const showBar = showFooter || page === 'listen';
  const compactFooter = canSearch && (Boolean(search) || (page !== 'library' && page !== 'records'));
  function openScore(id: string, play = false, playback?: AlbumPlayback) {
    void Workspace.preload().catch(() => {});
    void selectPreset(id, play, playback);
    location.hash = 'editor';
  }
  const importScore = () => upload.current?.click();
  function closeStand() {
    if (beneath.current !== undefined) history.back();
    else location.replace('#library');
  }
  function listenFrom(id: string, time: number) {
    void Workspace.preload().catch(() => {});
    void selectPreset(id, true, undefined, time);
    location.replace('#editor');
  }
  const shell = (
    <div inert={!!stand}
      className={
        'shell page-' +
        page +
        (showBar || page === 'studio' || page==='editor' ? ' has-player' : '') +
        (showFooter ? ' has-footer' : '') +
        (page === 'transcribe' ? ' is-transcriber' : '')
      }
    >
      <RecordAudio />
      <RecordHeader
        page={page}
        detail={!!(albumId || workId || composerId)}
        query={page === 'composers' ? composerQuery : query}
        resetSearch={() => {
          setQuery('');
          setComposerQuery('');
        }}
        setQuery={value => {
          if (page === 'composers') {
            setComposerQuery(value);
            if (!value) setQuery('');
            if (composerId) location.hash = 'composers';
            return;
          }
          setQuery(value);
          if (workId) location.hash = 'works';
          if (albumId) location.hash = 'albums';
        }}
        importScore={importScore}
        pipelineBusy={pipelineBusy}
        online={online}
        hasAccount={Boolean(publishableKey)}
      />
      <main className="content">
        {favoriteError && <p role="alert">{t('浏览器无法保存收藏，刷新后更改会丢失。')}</p>}
        <input
          type="file"
          hidden
          ref={upload}
          accept=".ly,.txt,.mid,.midi,.musicxml,.xml,.mxl"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            const ok = await importFile(file);
            if (ok) location.hash = 'editor';
          }}
        />
        {page !== 'editor' && fileError && <p role="alert">{display(fileError)}</p>}
        {(page === 'composers' || (page === 'library' && search)) && (
          <Suspense fallback={page === 'library' ? null : <p role="status" aria-busy="true">{t('正在打开曲库…')}</p>}>
            <Composers id={composerId} catalogue={composers} search={page === 'composers' ? composerQuery.trim() : search}
              preview={page === 'library'} openScore={openScore} />
          </Suspense>
        )}
        {(page === 'works' || (page === 'library' && search)) && (
          <Suspense fallback={<p role="status" aria-busy="true">{t('正在打开曲库…')}</p>}>
            <Repertoire search={search} preview={page === 'library'} id={workId}
              changeSearch={setQuery} openScore={openScore} />
          </Suspense>
        )}
        {(page === 'albums' || (page === 'library' && search)) && (
          <Suspense fallback={<p role="status" aria-busy="true">{t('正在打开曲库…')}</p>}>
            <AlbumBrowser search={search} id={albumId} preview={page === 'library'}
              changeSearch={setQuery} openScore={openScore} />
          </Suspense>
        )}
        {page === 'library' && (
          <>
            <Discover search={search} openScore={openScore} />
            <div className="shelf-heading catalog-title">
              <h2>{t(pageTitles.library)}</h2>
              <Button variant="ghost" disabled={pipelineBusy} onClick={importScore}
                aria-label={t('导入乐谱 (.ly / .mid / MusicXML)')}>
                <Plus />
                <span className="import-long">{t('导入乐谱 (.ly / .mid / MusicXML)')}</span>
                <span className="import-short">{t('导入')}</span>
              </Button>
            </div>
            <Library search={search} openScore={openScore} composers={composers} />
          </>
        )}
        {page === 'about' && (
          <Suspense fallback={<p role="status" aria-busy="true">{t('正在打开关于谱林…')}</p>}>
            <About />
          </Suspense>
        )}
        {page === 'listen' && <Listening returnTo={returnTo} openScore={openScore} />}
        {page === 'records' && (
          <>
            <Collection cloud={online&&publishableKey?<Suspense fallback={<p role="status" aria-busy="true">{t('正在打开曲库…')}</p>}><AccountLibrary publishableKey={publishableKey} search={search}/></Suspense>:null}>
              <Suspense fallback={null}>
                <MyPerformances search={search} openScore={openScore} />
              </Suspense>
            </Collection>
          </>
        )}
        {page === 'transcribe' && (
          <Suspense fallback={<p role="status" aria-busy="true">{t('正在打开听音扒谱…')}</p>}>
            <TranscribePanel
              publishableKey={online ? publishableKey : null}
              onOpenStudio={() => {
                location.hash = 'studio';
              }}
              onImported={() => {
                location.hash = 'editor';
              }}
            />
          </Suspense>
        )}
        {page === 'profile' &&
          (!online ? (
            <p role="status">{t('联网后即可打开个人曲库。')}</p>
          ) : publishableKey ? (
            <Suspense fallback={<p role="status" aria-busy="true">{t('正在打开曲库…')}</p>}>
              <AccountLibrary publishableKey={publishableKey} />
            </Suspense>
          ) : (
            <p role="status" aria-busy={!accountChecked}>{accountChecked ? t('账户服务尚未启用') : t('正在打开曲库…')}</p>
          ))}
        {(page === 'editor' || page === 'studio') && (
          <Suspense fallback={<p role="status" aria-busy="true">{t('正在打开工作区…')}</p>}>
            <Workspace
              page={page}
              shareId={shareId}
              publishableKey={online ? publishableKey : null}
            />
          </Suspense>
        )}
      </main>
      {showFooter && <SiteFooter compact={compactFooter} about={page === 'about'} />}
      {showBar &&
        (studioPlayer && page !== 'listen' ? (
          <Suspense fallback={null}>
            <StudioBar />
          </Suspense>
        ) : (
          <RecordBar returnTo={returnTo} expanded={page === 'listen'} />
        ))}
    </div>
  );
  return <>
    {shell}
    {stand && <div className="stand-layer">
      <Suspense fallback={<p role="status">{t('正在打开谱架…')}</p>}>
        <Stand key={stand.mode + '/' + stand.id} request={stand} direct={page === 'stand'}
          close={closeStand} listenFrom={listenFrom} />
      </Suspense>
    </div>}
  </>;
}
