import { display, t, useLocale } from './i18n';
import {
  currentPage,
  workPageId,
  albumPageId,
  composerPageId,
  sharedTake,
  pageTitles,
  type Page,
  type ReturnPage,
} from './navigation';
import { RecordHeader } from './components/records/RecordHeader';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Collection, Discover } from './components/records/Collection';
import { Listening, PreviewAudio, RecordBar } from './components/records/Listening';
import { useRecords, watchFavorites } from './store/recordPlayer';
import { Button } from './components/ui/button';
import { Library } from './components/Library';
import { useComposers } from './engine/presets';
import { useScoreStore, type AlbumPlayback } from './store/useScoreStore';

const StudioBar = lazy(() => import('./components/TransportBar').then((m) => ({ default: m.StudioBar })));
const MyPerformances = lazy(() => import('./components/records/MyPerformances'));
const AccountLibrary = lazy(() => import('./components/AccountLibrary'));

const Workspace = lazy(() => import('./components/Workspace'));
const Repertoire = lazy(() => import('./components/repertoire/Repertoire'));
const AlbumBrowser = lazy(() => import('./components/repertoire/AlbumBrowser'));
const Composers = lazy(() => import('./components/repertoire/Composers'));
const TranscribePanel = lazy(() => import('./components/TranscribePanel'));

export function App() {
  const language = useLocale();
  useEffect(watchFavorites, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('Pianora 琴境 · 钢琴演奏工作站');
  }, [language]);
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
  const [page, setPage] = useState<Page>(currentPage);
  const [workId, setWorkId] = useState(workPageId);
  const [albumId, setAlbumId] = useState(albumPageId);
  const [composerId, setComposerId] = useState(composerPageId);
  const [composerQuery, setComposerQuery] = useState('');
  const composers = useComposers(page === 'library' || (page === 'composers' && !composerId));
  const [returnTo, setReturnTo] = useState<ReturnPage>('library');
  useEffect(() => {
    if (page === 'records' || page === 'library' || page === 'editor' || page === 'works' || page === 'albums' || page === 'composers') setReturnTo(page);
  }, [page]);
  const [shareId, setShareId] = useState(sharedTake);
  const [query, setQuery] = useState('');
  const studioPlayer = useRecords((s) => s.studio);
  const favoriteError = useRecords((s) => s.favoriteError);
  const search = query.trim();
  useEffect(() => {
    if (shareId || page === 'profile') return;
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
  }, [shareId, page === 'profile']);
  const upload = useRef<HTMLInputElement>(null);
  const pipelineBusy = useScoreStore((s) => s.pipelineBusy);
  const { selectPreset, importFile } = useScoreStore.getState();
  const fileError = useScoreStore((s) => s.error);
  useEffect(() => {
    const navigate = () => {
      const next = currentPage();
      setPage(next);
      setWorkId(workPageId());
      setAlbumId(albumPageId());
      setComposerId(composerPageId());
      if (next !== 'editor') useScoreStore.setState({playOnReady: false, albumPlayback: undefined});
      if (next === 'transcribe' || next === 'studio' || next === 'editor') useRecords.getState().pause();
      if (next === 'listen' || next === 'transcribe' || next === 'editor' || sharedTake())
        useRecords.getState().leaveStudio();
      setShareId(sharedTake());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  const canSearch = page === 'library' || page === 'records' || page === 'works' || page === 'albums' || page === 'composers';
  const showBar = canSearch || page === 'listen' || page === 'profile';
  function openScore(id: string, play = false, playback?: AlbumPlayback) {
    void selectPreset(id, play, playback);
    location.hash = 'editor';
  }
  const importScore = () => upload.current?.click();
  return (
    <div
      className={
        'shell page-' +
        page +
        (showBar || page === 'studio' || page==='editor' ? ' has-player' : '') +
        (page === 'transcribe' ? ' is-transcriber' : '')
      }
    >
      <PreviewAudio />
      <RecordHeader
        page={page}
        detail={!!(albumId || workId || composerId)}
        query={page === 'composers' ? composerQuery : query}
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
          <Suspense fallback={null}>
            <Composers id={composerId} catalogue={composers} search={page === 'composers' ? composerQuery.trim() : search}
              preview={page === 'library'} openScore={openScore} />
          </Suspense>
        )}
        {(page === 'works' || (page === 'library' && search)) && (
          <Suspense fallback={<p role="status">{t('正在打开曲库…')}</p>}>
            <Repertoire search={search} preview={page === 'library'} id={workId}
              changeSearch={setQuery} openScore={openScore} />
          </Suspense>
        )}
        {(page === 'albums' || (page === 'library' && search)) && (
          <Suspense fallback={<p role="status">{t('正在打开曲库…')}</p>}>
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
        {page === 'listen' && <Listening returnTo={returnTo} openScore={openScore} />}
        {page === 'records' && (
          <>
            <Collection cloud={online&&publishableKey?<Suspense fallback={<p role="status">{t('正在打开曲库…')}</p>}><AccountLibrary publishableKey={publishableKey} search={search}/></Suspense>:null}>
              <Suspense fallback={null}>
                <MyPerformances search={search} openScore={openScore} />
              </Suspense>
            </Collection>
          </>
        )}
        {page === 'transcribe' && (
          <Suspense fallback={<p role="status">{t('正在打开听音扒谱…')}</p>}>
            <TranscribePanel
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
            <Suspense fallback={<p role="status">{t('正在打开曲库…')}</p>}>
              <AccountLibrary publishableKey={publishableKey} />
            </Suspense>
          ) : (
            <p role="status">{accountChecked ? t('账户服务尚未启用') : t('正在打开曲库…')}</p>
          ))}
        {(page === 'editor' || page === 'studio') && (
          <Suspense fallback={<p role="status">{t('正在打开工作区…')}</p>}>
            <Workspace
              page={page}
              shareId={shareId}
              publishableKey={online ? publishableKey : null}
            />
          </Suspense>
        )}
      </main>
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
}
