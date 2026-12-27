import { display, t, useLocale, type MessageKey } from './i18n';
import {
  HOME_PATH,
  currentUrl,
  editorHref,
  navigate,
  replaceUrl,
  searchHref,
  studioHref,
  urlSearchQuery,
  type ReturnPage,
} from './navigation';
import { resolveRouteAudioPolicy, type PausedAudioNotice } from './routeAudioPolicy';
import { readRoute, watchNavigation } from './routeMotion';
import { RecordHeader } from './components/records/RecordHeader';
import { RouteSkeleton, type RouteSkeletonVariant } from './components/RouteSkeleton';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Collection, Discover } from './components/records/Collection';
import { RecordAudio, RecordBar } from './components/records/Listening';
import { unlockPlayback } from './engine/playbackContext';
import { cancelStart, measureStart } from './store/playbackMetrics';
import {
  initAnalytics,
  setAnalyticsLocale,
  trackPageview,
  trackPieceOpened,
  trackStandOpened,
  type PieceSource,
} from './lib/analytics';
import { syncRouteSeo, useSeoOverride } from './lib/seo';
import {
  activeStudioPlayback,
  albums,
  currentTime as currentRecordTime,
  followRecordLink,
  openRecording,
  pauseForStand,
  useRecords,
  watchFavorites,
} from './store/recordPlayer';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrowseBack } from './components/repertoire/browseReturn';
import { composerName, label, useComposers } from './engine/presets';
import {
  CLEAR_START,
  followEditorLink,
  useScoreStore,
  type AlbumPlayback,
  type PlaybackHandoff,
} from './store/useScoreStore';
import {
  About,
  AccountLibrary,
  AlbumBrowser,
  Browse,
  Composers,
  DiscoverShowcase,
  IdentifyPanel,
  Library,
  Listening,
  MyPerformances,
  Picks,
  Playlists,
  Repertoire,
  SiteFooter,
  Stand,
  StudioBar,
  TranscribePanel,
  Workspace,
  prepareRoute,
} from './routes';

export function App() {
  const sk = (variant: RouteSkeletonVariant, key: MessageKey = '正在打开曲库…') => (
    <RouteSkeleton variant={variant} label={t(key)} />
  );
  const language = useLocale();
  const record = useRecords((s) => s.index);
  const selectedPreset = useScoreStore((s) => s.selectedPreset);
  const selectedPresetId = useScoreStore((s) => s.selectedPresetId);
  const editorScore = selectedPreset?.id === selectedPresetId ? selectedPreset : null;
  const editorTitle = editorScore
    ? label(editorScore, 'displayName') || editorScore.title || label(editorScore, 'name')
    : '';
  const editorArtist = editorScore
    ? label(editorScore, 'credit') || composerName(editorScore.composer)
    : '';
  const [{ url, pathname, page, workId, albumId, playlistId, composerId, shareId }, setRoute] =
    useState(readRoute);
  useEffect(watchFavorites, []);
  useEffect(followRecordLink, []);
  const initialLanguageRef = useRef(language);
  useEffect(() => {
    initAnalytics(initialLanguageRef.current);
    trackPageview(location.pathname);
    const initial = readRoute();
    if (initial.stand) {
      trackStandOpened({
        entry: 'direct_url',
        isPublic: initial.stand.mode !== 'score' || Boolean(initial.stand.id),
      });
    }
  }, []);
  useEffect(() => {
    setAnalyticsLocale(language);
  }, [language]);
  const seoOverride = useSeoOverride();
  useEffect(() => {
    syncRouteSeo(
      {
        locale: language,
        page,
        pathname,
        record,
        editorTitle,
        editorArtist,
        selectedPresetId,
      },
      seoOverride,
    );
  }, [language, page, pathname, record, editorTitle, editorArtist, selectedPresetId, seoOverride]);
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
  const [pausedAudio, setPausedAudio] = useState<PausedAudioNotice | null>(null);
  const beneath = useRef<{ url: string; focus: Element | null } | undefined>(undefined);
  const scores = pathname === '/browse/scores';
  const composers = useComposers(scores || (page === 'composers' && !composerId));
  const canSearch =
    page === 'browse' ||
    page === 'library' ||
    page === 'records' ||
    page === 'works' ||
    page === 'albums' ||
    page === 'playlists' ||
    page === 'composers';
  const detail = !!(albumId || playlistId || workId || composerId);
  const [returnTo, setReturnTo] = useState<ReturnPage>('library');
  const [returnHref, setReturnHref] = useState(HOME_PATH);
  useEffect(() => {
    if (canSearch || page === 'editor' || page === 'about' || page === 'picks') {
      setReturnTo(page);
      setReturnHref(url);
    }
  }, [canSearch, page, url]);
  const [query, changeQuery] = useState<string>(() => urlSearchQuery(location.search));
  function setQuery(value: string) {
    changeQuery(value);
    replaceUrl(searchHref(location.pathname, value, location.search));
  }
  function submitSearch(value: string) {
    const trimmed = value.trim();
    if (!detail && canSearch && page !== 'library') {
      setQuery(trimmed);
      return;
    }
    if (!trimmed) return;
    changeQuery(trimmed);
    navigate(searchHref(playlistId ? '/playlists' : '/browse', trimmed));
  }
  const studioPlayer = useRecords((s) => s.studio);
  const favoriteError = useRecords((s) => s.favoriteError);
  const search = query.trim();
  // A listener should never download the full studio bank in the background.
  const skipWarmup = !!stand || !!shareId || page !== 'studio';
  useEffect(() => {
    if (skipWarmup) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      void import('./engine/assetPacks')
        .then(({ warmPerformanceAssets }) => (disposed ? undefined : warmPerformanceAssets()))
        .then((cancel) => {
          if (disposed) cancel?.();
          else stop = cancel;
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
  useEffect(
    () =>
      watchNavigation((route, from) => {
        setStand(route.stand);
        if (route.stand) {
          if (!from.stand) {
            beneath.current = { url: from.url, focus: document.activeElement };
            trackStandOpened({
              entry: 'player',
              isPublic: route.stand.mode !== 'score' || Boolean(route.stand.id),
            });
          }
          trackPageview(route.pathname);
          cancelStart();
          if (resolveRouteAudioPolicy('stand').pauseRecord) pauseForStand();
          useScoreStore.setState({ playOnReady: false });
          return;
        }
        if (from.stand) {
          const original = beneath.current;
          beneath.current = undefined;
          if (original?.url === route.url) {
            const focus = original.focus;
            if (focus instanceof HTMLElement)
              requestAnimationFrame(() => focus.focus({ preventScroll: true }));
            return;
          }
          window.scrollTo(0, 0);
        }
        const next = route.page;
        if (from.page === 'editor' && next !== 'editor') cancelStart();
        if (next === 'listen') followRecordLink();
        if (next === 'editor') followEditorLink(route.editorId, route.search);
        changeQuery(urlSearchQuery(route.search));
        if (next === 'identify') {
          const rec = useRecords.getState();
          const snap = rec.playing ? null : activeStudioPlayback();
          setPausedAudio(
            rec.playing
              ? { source: 'record', recordIndex: rec.index, time: currentRecordTime() }
              : snap?.playing
                ? { ...snap, source: 'studio' }
                : null,
          );
        } else setPausedAudio(null);
        setRoute(route);
        trackPageview(route.pathname);
        if (next !== 'editor')
          useScoreStore.setState({ playOnReady: false, albumPlayback: undefined, ...CLEAR_START });
        const policy = resolveRouteAudioPolicy(next, Boolean(route.shareId));
        if (policy.pauseRecord) useRecords.getState().pause();
        if (policy.leaveStudio) useRecords.getState().leaveStudio();
      }, prepareRoute),
    [],
  );

  const showFooter =
    page === 'picks' || canSearch || page === 'profile' || page === 'about' || page === 'notFound';
  const showBar = showFooter || page === 'listen';
  const compactFooter =
    canSearch && (Boolean(search) || (page !== 'library' && page !== 'records'));
  function openScore(
    id: string,
    playOrHandoff: boolean | PlaybackHandoff = false,
    playback?: AlbumPlayback,
    startAtScoreTime?: number,
  ) {
    const handoff: PlaybackHandoff =
      typeof playOrHandoff === 'object' && playOrHandoff
        ? playOrHandoff
        : { play: playOrHandoff, albumPlayback: playback, startAtScoreTime };
    const play = Boolean(handoff.play);
    const pieceSource: PieceSource =
      page === 'library'
        ? 'discover'
        : page === 'browse'
          ? search
            ? 'search'
            : 'browse'
          : page === 'albums'
            ? 'album'
            : page === 'playlists'
              ? 'playlist'
              : page === 'works'
                ? 'work'
                : page === 'composers'
                  ? 'composer'
                  : 'direct_url';
    // Only a complete, matching edition can use its own MP3 and score clock.
    // A queued album or an explicit Editor handoff keeps the Editor transport.
    const hasOffset =
      handoff.startAtScoreTime ?? handoff.startAtMeasure ?? handoff.startAtPlaybackTime;
    if (play && !handoff.albumPlayback && !handoff.openTranspose && hasOffset === undefined) {
      const index = albums.findIndex((album) => album.score === id);
      if (index >= 0) {
        trackPieceOpened({ source: pieceSource, isPublic: true, scoreId: id, format: 'mp3' });
        const from = currentUrl();
        openRecording(
          index,
          undefined,
          page === 'browse' || page === 'library' ? { listeningOrigin: from } : undefined,
        );
        return;
      }
    }
    trackPieceOpened({ source: pieceSource, isPublic: true, scoreId: id });
    if (play) {
      useRecords.getState().pause();
      measureStart('score');
      unlockPlayback();
    }
    void Workspace.preload().catch(() => {});
    void selectPreset(id, handoff);
    navigate(editorHref(id));
  }
  const importScore = () => upload.current?.click();
  function closeStand() {
    if (beneath.current !== undefined) history.back();
    else navigate(HOME_PATH, { replace: true });
  }
  function listenFrom(id: string, time: number) {
    unlockPlayback();
    void Workspace.preload().catch(() => {});
    void selectPreset(id, { play: true, startAtScoreTime: time });
    navigate(editorHref(id), { replace: true });
  }
  function openInStudio(id: string, measureNumber?: number) {
    trackPieceOpened({ source: 'direct_url', isPublic: true, scoreId: id });
    useRecords.getState().pause();
    unlockPlayback();
    void Workspace.preload().catch(() => {});
    navigate(studioHref());
    void import('./store/useStudioStore').then(({ useStudioStore }) =>
      useStudioStore.getState().openPresetInStudio(id, measureNumber),
    );
  }
  const shell = (
    <div
      inert={!!stand}
      aria-hidden={!!stand || undefined}
      className={
        'shell page-' +
        page +
        (showBar || page === 'studio' || page === 'editor' ? ' has-player' : '') +
        (showFooter ? ' has-footer' : '') +
        (page === 'transcribe' ? ' is-transcriber' : '')
      }
    >
      <a className="skip-link" href="#main-content">
        {t('跳至主内容')}
      </a>
      <RecordAudio stand={!!stand} />
      <RecordHeader
        page={page}
        detail={detail}
        query={query}
        resetSearch={() => changeQuery('')}
        setQuery={setQuery}
        submitSearch={submitSearch}
        importScore={importScore}
        pipelineBusy={pipelineBusy}
        online={online}
        hasAccount={Boolean(publishableKey)}
      />
      <main id="main-content" className="content" tabIndex={-1}>
        {[
          favoriteError && [
            'favorite-error',
            t('浏览器无法保存收藏，刷新后更改会丢失。'),
            () => useRecords.setState({ favoriteError: false }),
          ],
          page !== 'editor' &&
            fileError && [
              'file-error',
              display(fileError),
              () => useScoreStore.setState({ error: '' }),
            ],
        ].map(
          (item) =>
            item && (
              <div
                key={item[0] as string}
                className="bg-danger text-danger-foreground rounded-md px-4 py-3 mb-4 text-sm justify-between"
                role="alert"
              >
                <span>{item[1] as string}</span>
                <Button size="sm" variant="outline" onClick={item[2] as () => void}>
                  {t('关闭')}
                </Button>
              </div>
            ),
        )}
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
            if (ok) navigate('/editor');
          }}
        />
        <ErrorBoundary level="route" key={pathname}>
          {page === 'composers' && (
            <Suspense fallback={sk(composerId ? 'detail' : 'catalog')}>
              <Composers
                id={composerId}
                catalogue={composers}
                search={composerId ? '' : search}
                preview={false}
                openScore={openScore}
              />
            </Suspense>
          )}
          {page === 'works' && (
            <Suspense fallback={sk(workId ? 'detail' : 'catalog')}>
              <Repertoire
                search={search}
                preview={false}
                id={workId}
                changeSearch={setQuery}
                openScore={openScore}
              />
            </Suspense>
          )}
          {page === 'albums' && (
            <Suspense fallback={sk(albumId ? 'detail' : 'catalog')}>
              <AlbumBrowser
                search={search}
                id={albumId}
                preview={false}
                changeSearch={setQuery}
                openScore={openScore}
              />
            </Suspense>
          )}
          {page === 'playlists' && (
            <Suspense fallback={sk(playlistId ? 'detail' : 'catalog', '正在打开播放列表…')}>
              <Playlists
                id={playlistId}
                search={search}
                clearSearch={() => setQuery('')}
                openScore={openScore}
              />
            </Suspense>
          )}
          {page === 'browse' && !scores && (
            <Suspense fallback={sk('catalog')}>
              <Browse
                key={pathname}
                pathname={pathname}
                search={search}
                clearSearch={() => setQuery('')}
                openScore={openScore}
              />
            </Suspense>
          )}
          {page === 'library' && (
            <>
              <Discover search="" openScore={openScore} />
              <Suspense fallback={null}>
                <DiscoverShowcase
                  openScore={openScore}
                  importScore={importScore}
                  pipelineBusy={pipelineBusy}
                />
              </Suspense>
            </>
          )}
          {scores && (
            <>
              <BrowseBack />
              <div className="shelf-heading catalog-title">
                <h1>{t('筛选曲谱')}</h1>
                <Button
                  variant="ghost"
                  disabled={pipelineBusy}
                  onClick={importScore}
                  aria-label={t('导入乐谱 (.ly / .mid / MusicXML)')}
                >
                  <Plus />
                  <span className="import-long">{t('导入乐谱 (.ly / .mid / MusicXML)')}</span>
                  <span className="import-short">{t('导入')}</span>
                </Button>
              </div>
              <Suspense fallback={sk('catalog')}>
                <Library
                  search={search}
                  clearSearch={() => setQuery('')}
                  openScore={openScore}
                  composers={composers}
                />
              </Suspense>
            </>
          )}
          {page === 'picks' && (
            <Suspense fallback={null}>
              <Picks />
            </Suspense>
          )}
          {page === 'about' && (
            <Suspense fallback={sk('detail', '正在打开关于谱林…')}>
              <About />
            </Suspense>
          )}
          {page === 'listen' && (
            <Suspense fallback={null}>
              <Listening returnTo={returnTo} returnHref={returnHref} openScore={openScore} />
            </Suspense>
          )}
          {page === 'records' && (
            <>
              <Collection
                cloud={
                  online && publishableKey ? (
                    <Suspense fallback={sk('catalog')}>
                      <AccountLibrary publishableKey={publishableKey} search={search} embedded />
                    </Suspense>
                  ) : null
                }
              >
                <Suspense fallback={null}>
                  <MyPerformances search={search} openScore={openScore} />
                </Suspense>
              </Collection>
            </>
          )}
          {page === 'transcribe' && (
            <Suspense fallback={sk('workspace', '正在打开听音扒谱…')}>
              <TranscribePanel
                publishableKey={online ? publishableKey : null}
                onOpenStudio={() => {
                  navigate('/studio');
                }}
                onImported={() => {
                  navigate('/editor');
                }}
              />
            </Suspense>
          )}
          {page === 'identify' && (
            <Suspense fallback={sk('workspace', '正在打开听音识曲…')}>
              <IdentifyPanel
                openScore={openScore}
                openInStudio={openInStudio}
                pausedAudio={pausedAudio}
                onDismissPausedAudio={() => setPausedAudio(null)}
              />
            </Suspense>
          )}
          {page === 'profile' &&
            (!online ? (
              <div
                className="studio-empty items-center text-center rounded-xl bg-card"
                role="status"
              >
                <h1>{t('个人中心')}</h1>
                <p>{t('联网后即可打开个人曲库。')}</p>
                <div className="studio-empty-actions">
                  <Button asChild>
                    <a href="/records">{t('我的音乐')}</a>
                  </Button>
                  <Button asChild variant="outline">
                    <a href="/">{t('发现')}</a>
                  </Button>
                </div>
              </div>
            ) : publishableKey ? (
              <Suspense fallback={sk('catalog')}>
                <AccountLibrary publishableKey={publishableKey} />
              </Suspense>
            ) : accountChecked ? (
              <div
                className="studio-empty items-center text-center rounded-xl bg-card"
                role="status"
              >
                <h1>{t('账户服务尚未启用')}</h1>
                <p>{t('本机移调、记住调性和导出乐谱都无需登录。')}</p>
                <div className="studio-empty-actions">
                  <Button asChild>
                    <a href="/records">{t('我的音乐')}</a>
                  </Button>
                  <Button asChild variant="outline">
                    <a href="/browse">{t('浏览曲库')}</a>
                  </Button>
                </div>
              </div>
            ) : (
              sk('catalog')
            ))}
          {page === 'notFound' && (
            <Card className="studio-empty grid items-center text-center" role="status">
              <h1>{t('找不到此页面')}</h1>
              <p>{t('链接可能已失效，或此页面不存在。')}</p>
              <div className="studio-empty-actions">
                <Button asChild>
                  <a href="/">{t('返回发现')}</a>
                </Button>
                <Button asChild variant="outline">
                  <a href="/browse">{t('浏览曲库')}</a>
                </Button>
              </div>
            </Card>
          )}
          {(page === 'editor' || page === 'studio') && (
            <Suspense fallback={sk('workspace', '正在打开工作区…')}>
              <Workspace
                page={page}
                shareId={shareId}
                publishableKey={online ? publishableKey : null}
              />
            </Suspense>
          )}
        </ErrorBoundary>
      </main>
      {showFooter && (
        <Suspense
          fallback={
            <footer
              className="site-footer site-footer-placeholder"
              data-compact={compactFooter}
              aria-hidden="true"
            />
          }
        >
          <SiteFooter compact={compactFooter} about={page === 'about'} />
        </Suspense>
      )}
      {showBar &&
        (studioPlayer ? (
          <Suspense fallback={null}>
            <StudioBar />
          </Suspense>
        ) : (
          <RecordBar returnHref={returnHref} expanded={page === 'listen'} />
        ))}
    </div>
  );
  return (
    <>
      {shell}
      {stand && (
        <div className="stand-layer">
          <ErrorBoundary level="stand" key={stand.mode + '/' + stand.id} onClose={closeStand}>
            <Suspense
              fallback={
                <main id="stand-main" tabIndex={-1} className="stand-status">
                  <h1>{t('谱架')}</h1>
                  {sk('stand', '正在打开谱架…')}
                </main>
              }
            >
              <Stand
                key={stand.mode + '/' + stand.id}
                request={stand}
                direct={page === 'stand'}
                close={closeStand}
                listenFrom={listenFrom}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}
    </>
  );
}
