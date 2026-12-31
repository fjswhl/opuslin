import { display, isChineseLocale, t, useLocale, type MessageKey } from './i18n';
import {
  HOME_PATH,
  editorHref,
  editorPageId,
  navigate,
  replaceUrl,
  searchHref,
  studioHref,
  urlSearchQuery,
  type ReturnPage,
} from './navigation';
import {
  resolveRouteAudioPolicy,
  resolveStandAudioPolicy,
  type PausedAudioNotice,
} from './routeAudioPolicy';
import { readRoute, watchNavigation } from './routeMotion';
import { RecordHeader } from './components/records/RecordHeader';
import { RouteSkeleton, type RouteSkeletonVariant } from './components/RouteSkeleton';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Collection, Discover } from './components/records/Collection';
import { RecordAudio } from './components/records/Listening';
import { PlayerBar, returnToResults } from './components/PlayerBar';
import { isCacheEligibleWithStoredPrefs } from './engine/audioCache';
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
import { recordHref, recordRoute } from './store/listeningHistory';
import {
  buildFeaturedPicksQueue,
  queueFromAlbumPlayback,
  usePlaybackStore,
} from './store/playbackStore';
import {
  activeStudioPlayback,
  albums,
  pauseForStand,
  useRecords,
  watchFavorites,
} from './store/recordPlayer';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { ComposerCatalogue } from './engine/presets';
import {
  CLEAR_START,
  followEditorLink,
  useScoreStore,
  type AlbumPlayback,
  type PlaybackHandoff,
} from './store/useScoreStore';

const CatalogPageHeader = lazy(() =>
  import('./components/repertoire/CatalogPageHeader').then((m) => ({
    default: m.CatalogPageHeader,
  })),
);
const CatalogImportButton = lazy(() =>
  import('./components/repertoire/CatalogPageHeader').then((m) => ({
    default: m.CatalogImportButton,
  })),
);

function useLazyComposers(enabled: boolean): ComposerCatalogue {
  const [state, setState] = useState<{
    items: { composer: string; pieces: number }[];
    next: string | number | null;
    total?: number;
    pages?: number;
    error: boolean;
    loading: boolean;
  }>({ items: [], next: null, pages: 0, error: false, loading: enabled });
  const active = useRef<AbortController | null>(null);
  const load = useCallback(
    async (cursor: string | number | null) => {
      active.current?.abort();
      if (!enabled) {
        setState({ items: [], next: null, pages: 0, error: false, loading: false });
        return;
      }
      const controller = new AbortController();
      active.current = controller;
      setState((prev) => ({ ...prev, loading: true, error: false }));
      try {
        let next = cursor;
        let items: { composer: string; pieces: number }[] = cursor === null ? [] : [];
        let pages = 0;
        let total: number | undefined;
        do {
          const url = new URL('/api/catalog/composers', window.location.origin);
          if (next !== null) url.searchParams.set('after', String(next));
          const res = await fetch(url.toString(), { signal: controller.signal });
          if (!res.ok) throw Error('Catalog HTTP ' + res.status);
          const data = (await res.json()) as {
            items: { composer: string; pieces: number }[];
            next: string | number | null;
            total?: number;
          };
          if (controller.signal.aborted) return;
          items = [...items, ...data.items];
          next = data.next;
          total = data.total;
          pages++;
        } while (next !== null);
        setState({ items, next, total, pages, error: false, loading: false });
      } catch {
        if (!controller.signal.aborted)
          setState((prev) => ({ ...prev, error: true, loading: false }));
      }
    },
    [enabled],
  );
  useEffect(() => {
    void load(null);
    return () => active.current?.abort();
  }, [load]);
  return { ...state, more: () => load(state.next) };
}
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
  TranscribePanel,
  Workspace,
  prepareRoute,
} from './routes';

export function App() {
  const sk = (variant: RouteSkeletonVariant, key: MessageKey = '正在打开曲库…') => (
    <RouteSkeleton variant={variant} label={t(key)} />
  );
  const language = useLocale();
  const activePiece = usePlaybackStore((s) => s.activePiece);
  const recordIdx = albums.findIndex((a) => a.score === activePiece?.scoreId);
  const record = recordIdx >= 0 ? recordIdx : 0;
  const selectedPreset = useScoreStore((s) => s.selectedPreset);
  const selectedPresetId = useScoreStore((s) => s.selectedPresetId);
  const editorScore = selectedPreset?.id === selectedPresetId ? selectedPreset : null;
  const zh = isChineseLocale(language);
  const editorTitle =
    activePiece?.scoreId === selectedPresetId && activePiece.title
      ? !zh && activePiece.titleEn
        ? activePiece.titleEn
        : activePiece.title
      : editorScore
        ? (!zh && (editorScore.displayNameEn || editorScore.nameEn)) ||
          editorScore.displayName ||
          editorScore.title ||
          editorScore.name
        : '';
  const editorArtist =
    activePiece?.scoreId === selectedPresetId && (activePiece.artist || activePiece.artistEn)
      ? !zh && activePiece.artistEn
        ? activePiece.artistEn
        : activePiece.artist
      : editorScore
        ? (!zh && editorScore.creditEn) || editorScore.credit || editorScore.composer
        : '';
  const [{ url, pathname, page, workId, albumId, playlistId, composerId, shareId }, setRoute] =
    useState(readRoute);
  const initialLanguageRef = useRef(language);
  useEffect(watchFavorites, []);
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
  const composers = useLazyComposers(scores || (page === 'composers' && !composerId));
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
  const [studioDisplayedScoreId, setStudioDisplayedScoreId] = useState<string | null>(null);
  useEffect(() => {
    if (canSearch || page === 'about' || page === 'picks') {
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
  const syncListenRouteRef = useRef((nextPath: string, nextSearch: string) => {
    const match = recordRoute(nextPath, nextSearch);
    if (match.index < 0) {
      usePlaybackStore.getState().pause();
      return;
    }
    const album = albums[match.index];
    const pb = usePlaybackStore.getState();
    const keepQueue = pb.queue?.ids.includes(album.score) ? pb.queue : buildFeaturedPicksQueue();
    const scoreState = useScoreStore.getState();
    const same =
      scoreState.selectedPresetId === album.score &&
      (scoreState.loading ||
        Boolean(scoreState.lyCode) ||
        Boolean(scoreState.importedScore) ||
        scoreState.selectedPreset?.id === album.score);
    if (!same) {
      void scoreState.selectPreset(album.score, {
        play: false,
        albumPlayback: {
          playlistTitle: keepQueue.playlistTitle,
          playlistHref: keepQueue.playlistHref,
          tracks: keepQueue.tracks,
          ids: keepQueue.ids,
          continuous: keepQueue.continuous,
          shuffleOrder: keepQueue.shuffleOrder,
          daCapo: keepQueue.daCapo,
        },
        startAtPlaybackTime: match.time,
      });
    } else if (match.time !== undefined) {
      useScoreStore.setState({ startAtPlaybackTime: match.time });
    }
    if (nextPath + nextSearch !== recordHref(match.index)) {
      replaceUrl(recordHref(match.index));
    }
  });
  const initialListenRouteRef = useRef({ page, pathname });
  useEffect(() => {
    const initial = initialListenRouteRef.current;
    if (initial.page === 'listen') syncListenRouteRef.current(initial.pathname, location.search);
  }, []);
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
          const pb = usePlaybackStore.getState();
          const studioSnap = activeStudioPlayback();
          const standPolicy = resolveStandAudioPolicy(route.stand, {
            recordPlaying: pb.backend === 'cache' && pb.playing,
            recordScoreId: pb.activePiece?.scoreId,
            studioPlaying: Boolean(studioSnap?.playing) || (pb.backend === 'live' && pb.playing),
            studioScoreId:
              studioSnap?.scoreId ?? (pb.backend === 'live' ? pb.activePiece?.scoreId : undefined),
          });
          if (standPolicy.pauseRecord || standPolicy.stopStudio) cancelStart();
          pauseForStand(standPolicy);
          useScoreStore.setState({ playOnReady: false });
          return;
        }
        if (from.stand) {
          const original = beneath.current;
          beneath.current = undefined;
          const same = original?.url === route.url;
          const focus = same && original.focus instanceof HTMLElement ? original.focus : null;
          if (!same) window.scrollTo(0, 0);
          requestAnimationFrame(() =>
            (focus?.isConnected ? focus : document.getElementById('main-content'))?.focus({
              preventScroll: true,
            }),
          );
          if (same) return;
        }
        const next = route.page;
        if (
          (from.page === 'editor' || from.page === 'listen') &&
          next !== 'editor' &&
          next !== 'listen'
        )
          cancelStart();
        if (next === 'listen') syncListenRouteRef.current(route.pathname, route.search);
        if (next === 'editor') followEditorLink(route.editorId, route.search);
        changeQuery(urlSearchQuery(route.search));
        const policy = resolveRouteAudioPolicy(next, Boolean(route.shareId));
        if (policy.pausePlayback) {
          const notice = usePlaybackStore.getState().pauseAndReleaseForCapture();
          setPausedAudio(next === 'identify' ? notice : null);
        } else {
          setPausedAudio(null);
        }
        setRoute(route);
        trackPageview(route.pathname);
        if (next !== 'editor' && next !== 'listen') {
          useScoreStore.setState({ playOnReady: false, ...CLEAR_START });
        }
      }, prepareRoute),
    [],
  );

  const showFooter =
    page === 'picks' || canSearch || page === 'profile' || page === 'about' || page === 'notFound';
  const showPlayerBar = !stand && page !== 'stand' && page !== 'identify' && page !== 'transcribe';
  const compactFooter =
    canSearch && (Boolean(search) || (page !== 'library' && page !== 'records'));
  const listenMatch = page === 'listen' ? recordRoute(pathname, location.search) : null;
  const listenScoreId =
    listenMatch && listenMatch.index >= 0 ? albums[listenMatch.index].score : null;
  const displayedEditorId = page === 'editor' ? editorPageId(pathname) || selectedPresetId : '';
  const playerActiveView = Boolean(
    activePiece &&
      ((page === 'listen' && Boolean(listenScoreId) && listenScoreId === activePiece.scoreId) ||
        (page === 'studio' &&
          Boolean(studioDisplayedScoreId) &&
          studioDisplayedScoreId === activePiece.scoreId) ||
        (page === 'editor' &&
          Boolean(displayedEditorId) &&
          displayedEditorId === activePiece.scoreId)),
  );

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
    const hasOffset =
      handoff.startAtScoreTime ?? handoff.startAtMeasure ?? handoff.startAtPlaybackTime;
    const pb = usePlaybackStore.getState();
    const nextQueue = handoff.albumPlayback
      ? queueFromAlbumPlayback(handoff.albumPlayback)
      : undefined;
    const alreadyPlayingSame =
      pb.activePiece?.scoreId === id &&
      pb.playing &&
      pb.backend !== 'none' &&
      !handoff.requestedShift &&
      !handoff.openTranspose &&
      hasOffset === undefined;
    const canStartCacheNow =
      play &&
      !alreadyPlayingSame &&
      !handoff.requestedShift &&
      !handoff.openTranspose &&
      handoff.startAtMeasure === undefined &&
      isCacheEligibleWithStoredPrefs(id);

    trackPieceOpened({
      source: pieceSource,
      isPublic: true,
      scoreId: id,
      ...(canStartCacheNow || (alreadyPlayingSame && pb.backend === 'cache')
        ? { format: 'mp3' as const }
        : {}),
    });

    if (play) {
      unlockPlayback();
      if (alreadyPlayingSame) {
        if (nextQueue) pb.setQueue(nextQueue);
      } else if (canStartCacheNow) {
        pb.playPiece(id, {
          queue: nextQueue,
          startAtPlaybackTime: handoff.startAtPlaybackTime,
          startAtScoreTime: handoff.startAtScoreTime,
        });
      } else {
        measureStart('score');
      }
    }

    const effectiveHandoff: PlaybackHandoff =
      alreadyPlayingSame || canStartCacheNow
        ? { ...handoff, play: false, ...CLEAR_START }
        : handoff;
    void Workspace.preload().catch(() => {});
    void selectPreset(id, effectiveHandoff);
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
    usePlaybackStore.getState().pause();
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
        (showPlayerBar ? ' has-player' : '') +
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
          favoriteError &&
            ([
              'favorite-error',
              t('浏览器无法保存收藏，刷新后更改会丢失。'),
              () => useRecords.setState({ favoriteError: false }),
            ] as const),
          page !== 'editor' &&
            fileError &&
            ([
              'file-error',
              display(fileError),
              () => useScoreStore.setState({ error: '' }),
            ] as const),
        ].map(
          (item) =>
            item && (
              <div
                key={item[0]}
                className="bg-danger text-danger-foreground rounded-md px-4 py-3 mb-4 text-sm justify-between"
                role="alert"
              >
                <span>{item[1]}</span>
                <Button size="sm" variant="outline" onClick={item[2]}>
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
                routeUrl={url}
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
              <Suspense fallback={null}>
                <CatalogPageHeader
                  back
                  kicker={t('乐谱')}
                  title={t('筛选曲谱')}
                  count={
                    composers.total != null
                      ? composers.total === 1
                        ? t('1 部作品')
                        : t('{0} 部作品', composers.total.toLocaleString(language))
                      : undefined
                  }
                  actions={<CatalogImportButton disabled={pipelineBusy} onClick={importScore} />}
                />
              </Suspense>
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
          {page === 'listen' && !listenScoreId && (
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
            (online && publishableKey ? (
              <Suspense fallback={sk('catalog')}>
                <AccountLibrary publishableKey={publishableKey} />
              </Suspense>
            ) : !online || accountChecked ? (
              <div
                className="studio-empty items-center text-center rounded-xl bg-card"
                role="status"
              >
                <h1>{t(online ? '账户服务尚未启用' : '个人中心')}</h1>
                <p>
                  {t(
                    online
                      ? '本机移调、记住调性和导出乐谱都无需登录。'
                      : '联网后即可打开个人曲库。',
                  )}
                </p>
                <div className="studio-empty-actions">
                  <Button asChild>
                    <a href="/records">{t('我的音乐')}</a>
                  </Button>
                  <Button asChild variant="outline">
                    <a href={online ? '/browse' : '/'}>{t(online ? '浏览曲库' : '发现')}</a>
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
          {(page === 'editor' ||
            page === 'studio' ||
            (page === 'listen' && Boolean(listenScoreId))) && (
            <Suspense fallback={sk('workspace', '正在打开工作区…')}>
              <Workspace
                page={page === 'studio' ? 'studio' : 'editor'}
                listenScoreId={listenScoreId ?? undefined}
                shareId={shareId}
                publishableKey={online ? publishableKey : null}
                onStudioDisplayedScoreChange={setStudioDisplayedScoreId}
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
      {showPlayerBar && (
        <PlayerBar
          activeView={playerActiveView}
          returnHref={returnHref}
          onReturn={page === 'listen' ? returnToResults : undefined}
        />
      )}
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
