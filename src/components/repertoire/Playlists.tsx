import { useEffect, useState, type CSSProperties } from 'react';
import { AlertCircle, ArrowUpRight, Check, ChevronRight, ListMusic, ListPlus, LoaderCircle, Play, Shuffle } from 'lucide-react';
import { t, useLocale } from '../../i18n';
import { composerHref, playlistHref } from '../../navigation';
import { useSetlists, type SetlistItemRef } from '../../store/setlists';
import { buildBreadcrumbLd, CANONICAL_ORIGIN, usePageSeo } from '../../lib/seo';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { LoadingStatus } from '../ui/loading-status';
import { LiveStatus } from '../ui/live-status';
import { Jacket } from '../records/Artwork';
import { StandLink } from '../music/StandLink';
import { BrowseBack, useBrowseReturn } from './browseReturn';
import {
  buildCuratedPlaylistQueue,
  fetchCuratedPlaylist,
  fetchCuratedPlaylists,
  formatTrackSeconds,
  localizePlaylistText,
  localizePlaylistTrack,
  playlistCategoryLabel,
  type CuratedPlaylist,
  type CuratedPlaylistListResponse,
  type CuratedPlaylistSummary,
  type PlaylistCover,
} from './playlistCatalog';
import { PlaylistStarterAlert } from './PlaylistStarterAlert';
import { useCuratedPlaylistStarter } from './usePlaylistDiscovery';
import type { OpenScore } from './types';
import './albums.css';
import './playlists.css';

interface Props {
  id: string;
  search: string;
  clearSearch: () => void;
  openScore: OpenScore;
}

export function PlaylistCoverStack({ covers }: { covers: readonly PlaylistCover[] }) {
  return (
    <span className="playlist-cover-stack" aria-hidden="true">
      {covers.map((cover, i) => (
        <Jacket
          key={cover.albumId + '-' + i}
          albumId={cover.albumId}
          art={cover.art}
          title={cover.title}
          subtitle={cover.subtitle}
        />
      ))}
    </span>
  );
}

function PlaylistCard({
  playlist,
  playing,
  onPlay,
}: {
  playlist: CuratedPlaylistSummary;
  playing: boolean;
  onPlay: () => void;
}) {
  const locale = useLocale();
  const title = localizePlaylistText(playlist, 'title', locale);
  const tagline = localizePlaylistText(playlist, 'tagline', locale);
  const category = playlistCategoryLabel(playlist.category);
  const style = { '--playlist-accent': playlist.accent } as CSSProperties;

  return (
    <article className="playlist-card" style={style}>
      <a className="playlist-card-link" href={playlistHref(playlist.id)} id={'playlist-' + playlist.id}>
        <div className="playlist-card-top">
          <PlaylistCoverStack covers={playlist.covers} />
          <div className="playlist-card-head">
            <span className="playlist-cat-tag">
              <span className="playlist-cat-dot" aria-hidden="true" />
              <span>{category}</span>
            </span>
            <strong>{title}</strong>
          </div>
        </div>
        <p className="playlist-card-tagline">{tagline}</p>
        <div className="playlist-card-meta">
          <span className="whitespace-nowrap">{t('{0} 首可听', playlist.trackCount)}</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">{t('约 {0} 分钟', playlist.estimatedMinutes)}</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">{t('{0} 位作曲家', playlist.composerCount)}</span>
        </div>
      </a>
      <Button
        className="playlist-card-play"
        variant="secondary"
        size="icon"
        disabled={playing}
        aria-label={t('播放《{0}》', title)}
        onClick={onPlay}
      >
        {playing ? <LoaderCircle className="spin" aria-hidden /> : <Play fill="currentColor" aria-hidden />}
      </Button>
    </article>
  );
}

function PlaylistSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="playlist-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="playlist-card playlist-skeleton-card" key={i}>
          <div className="playlist-card-top">
            <span className="playlist-skeleton-art" />
            <div className="playlist-skeleton-lines">
              <span className="short" />
              <span />
            </div>
          </div>
          <span className="playlist-skeleton-bar" />
          <span className="playlist-skeleton-bar short" />
        </div>
      ))}
    </div>
  );
}

function PlaylistDetailView({
  id,
  openScore,
}: {
  id: string;
  openScore: OpenScore;
}) {
  const locale = useLocale();
  const [playlist, setPlaylist] = useState<CuratedPlaylist | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [savedSetlistId, setSavedSetlistId] = useState<string | null>(null);
  const setlistStorageError = useSetlists((s) => s.storageError);
  const {
    startingPlaylist: startingOther,
    startPlaylist: launchOther,
    retryPlaylist: retryOther,
    playlistError: otherPlayError,
    clearPlaylistError: clearOtherPlayError,
  } = useCuratedPlaylistStarter(openScore);

  useEffect(() => {
    const abort = new AbortController();
    setPlaylist(undefined);
    setFailed(false);
    fetchCuratedPlaylist(id, abort.signal).then(
      (data) => {
        if (!abort.signal.aborted) setPlaylist(data);
      },
      () => {
        if (!abort.signal.aborted) setFailed(true);
      },
    );
    return () => abort.abort();
  }, [id, attempt]);

  const title = playlist ? localizePlaylistText(playlist, 'title', locale) : t('播放列表');
  const { remember } = useBrowseReturn(null, title, Boolean(playlist), '');
  const playlistTagline = playlist ? localizePlaylistText(playlist, 'tagline', locale) : '';
  const playlistDesc = playlist ? localizePlaylistText(playlist, 'description', locale) : '';
  const detailPath = playlistHref(id);

  usePageSeo(
    playlist === undefined ? null : detailPath,
    playlist
      ? {
          title: `${title} · ${t('播放列表')} | Opuslin`,
          description: playlistDesc || playlistTagline,
          canonicalPath: detailPath,
          ogType: 'music.playlist',
          ldJson: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'MusicPlaylist',
                url: CANONICAL_ORIGIN + detailPath,
                name: title,
                description: playlistDesc || playlistTagline,
                numTracks: playlist.trackCount,
                isAccessibleForFree: true,
              },
              buildBreadcrumbLd([
                ['Opuslin', '/'],
                [t('播放列表'), '/playlists'],
                [title, detailPath],
              ]),
            ],
          },
        }
      : {
          title: `${t('找不到此播放列表')} | Opuslin`,
          description: t('该播放列表链接可能已调整，欢迎浏览全部精选歌单。'),
          canonicalPath: detailPath,
          robots: 'noindex, follow',
          ldJson: null,
        },
    `${id}:${locale}:${playlist ? playlist.trackCount : String(playlist)}`,
  );

  if (failed) {
    return (
      <section className="playlists-page" aria-label={t('精选播放列表')}>
        <BrowseBack fallback="/playlists" label="播放列表" />
        <Card className="playlist-empty grid items-center text-center" role="alert">
          <h2>{t('播放列表加载失败。')}</h2>
          <p>{t('请检查网络连接后重试。')}</p>
          <div className="playlist-empty-actions">
            <Button
              variant="outline"
              onClick={() => {
                setFailed(false);
                setAttempt((n) => n + 1);
              }}
            >
              {t('重试')}
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  if (playlist === undefined) {
    return (
      <section className="playlists-page" aria-label={t('精选播放列表')}>
        <BrowseBack fallback="/playlists" label="播放列表" />
        <div className="work-loading" aria-busy="true">
          <LoadingStatus className="work-quiet">{t('正在打开播放列表…')}</LoadingStatus>
          <PlaylistSkeletonGrid count={3} />
        </div>
      </section>
    );
  }

  if (playlist === null) {
    return (
      <section className="playlists-page" aria-label={t('精选播放列表')}>
        <BrowseBack fallback="/playlists" label="播放列表" />
        <Card className="playlist-empty grid items-center text-center" role="status">
          <h2>{t('找不到此播放列表')}</h2>
          <p>{t('该播放列表链接可能已调整，欢迎浏览全部精选歌单。')}</p>
          <div className="playlist-empty-actions">
            <Button asChild>
              <a href="/playlists">{t('查看全部播放列表')}</a>
            </Button>
            <Button asChild variant="outline">
              <a href="/browse">{t('浏览曲库')}</a>
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  const description = localizePlaylistText(playlist, 'description', locale);
  const related = playlist.related ?? [];

  function launch(options?: { shuffle?: boolean; startId?: string }) {
    if (!playlist) return;
    const built = buildCuratedPlaylistQueue(playlist, locale, options);
    if (built) openScore(built.startId, true, built.playback);
  }

  function saveAsSetlist() {
    if (!playlist || !playlist.tracks.length) return;
    const items: SetlistItemRef[] = playlist.tracks.map((track) => ({
      kind: 'score',
      id: track.id,
      title: track.titleZh || track.titleEn,
      titleEn: track.titleEn || track.titleZh,
      composer: track.composer,
      seconds: track.seconds,
    }));
    const created = useSetlists.getState().clonePlaylist(title, items);
    if (created) setSavedSetlistId(created.id);
  }

  const headStyle = { '--playlist-accent': playlist.accent } as CSSProperties;

  return (
    <section className="playlists-page" aria-label={title}>
      <article className="playlist-detail" onClickCapture={remember}>
        <BrowseBack fallback="/playlists" label="播放列表" />
        <header className="playlist-detail-head" style={headStyle}>
          <PlaylistCoverStack covers={playlist.covers} />
          <div className="playlist-detail-copy">
            <div className="playlist-cat-tag">
              <span className="playlist-cat-dot" aria-hidden="true" />
              <span>{playlistCategoryLabel(playlist.category)}</span>
            </div>
            <h1>{title}</h1>
            {description && <p className="playlist-detail-desc">{description}</p>}
            <div className="playlist-detail-meta">
              <ListMusic aria-hidden />
              <span className="whitespace-nowrap">{t('{0} 首可听', playlist.trackCount)}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{t('约 {0} 分钟', playlist.estimatedMinutes)}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{t('{0} 位作曲家', playlist.composerCount)}</span>
            </div>
            <div className="playlist-detail-actions">
              <Button onClick={() => launch({ shuffle: false })} disabled={!playlist.tracks.length}>
                <Play fill="currentColor" aria-hidden />
                {t('顺序播放')}
              </Button>
              <Button variant="outline" onClick={() => launch({ shuffle: true })} disabled={!playlist.tracks.length}>
                <Shuffle aria-hidden />
                {t('随机播放')}
              </Button>
              <Button variant="outline" onClick={saveAsSetlist} disabled={!playlist.tracks.length}>
                {savedSetlistId ? <Check aria-hidden /> : <ListPlus aria-hidden />}
                {savedSetlistId ? t('已存为曲单') : t('存为曲单')}
              </Button>
              {savedSetlistId && (
                <Button asChild variant="secondary">
                  <a href={`/records?setlist=${encodeURIComponent(savedSetlistId)}`}>
                    {t('在我的音乐中打开')}
                    <ArrowUpRight aria-hidden />
                  </a>
                </Button>
              )}
            </div>
            {setlistStorageError && (
              <Alert variant="destructive" className="playlist-inline-alert mt-3">
                <AlertCircle aria-hidden className="size-4 shrink-0" />
                <AlertDescription>{t('无法保存曲单，请检查浏览器存储空间或隐私模式设置。')}</AlertDescription>
              </Alert>
            )}
          </div>
        </header>

        <PlaylistStarterAlert
          error={otherPlayError}
          busy={Boolean(startingOther)}
          onRetry={() => void retryOther()}
          onDismiss={clearOtherPlayError}
          className="playlist-inline-alert"
        />

        <section className="playlist-track-section" aria-labelledby="playlist-tracks-heading">
          <h2 id="playlist-tracks-heading">
            {t('曲目列表')} <small>{playlist.tracks.length}</small>
          </h2>
          {playlist.tracks.length > 0 ? (
            <ol className="set-tracks playlist-tracks">
              {playlist.tracks.map((track, idx) => {
                const info = localizePlaylistTrack(track, locale);
                const dur = formatTrackSeconds(track.seconds);
                const albumLink = track.albumId
                  ? `/albums/${track.albumId}${track.position ? '?track=' + track.position : ''}`
                  : undefined;
                return (
                  <li key={track.id} id={'playlist-track-' + (idx + 1)}>
                    <span className="set-pos">{String(idx + 1).padStart(2, '0')}</span>
                    <div className="set-name">
                      {albumLink ? (
                        <a className="playlist-track-title" href={albumLink}>
                          {info.title}
                        </a>
                      ) : (
                        <strong className="playlist-track-title">{info.title}</strong>
                      )}
                      <div className="playlist-track-sub">
                        <a className="playlist-track-composer" href={composerHref(track.composer)}>
                          {info.artist}
                        </a>
                        {info.secondaryTitle && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span lang="en">{info.secondaryTitle}</span>
                          </>
                        )}
                        {info.subtitle && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{info.subtitle}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="set-controls">
                      {dur && <span className="playlist-track-duration whitespace-nowrap">{dur}</span>}
                      <StandLink id={track.id} name={info.title} />
                      <Button
                        className="set-play"
                        variant="secondary"
                        aria-label={t('播放《{0}》', info.title)}
                        onClick={() => launch({ shuffle: false, startId: track.id })}
                      >
                        <Play fill="currentColor" aria-hidden />
                        <span>{t('播放')}</span>
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <Card className="playlist-empty grid items-center text-center" role="status">
              <p>{t('暂无匹配的可听曲目')}</p>
            </Card>
          )}
        </section>

        {related.length > 0 && (
          <section className="playlist-related" aria-labelledby="playlist-related-heading">
            <div className="playlist-related-head">
              <h2 id="playlist-related-heading">{t('更多精选播放列表')}</h2>
              <Button asChild variant="ghost" size="sm">
                <a href="/playlists">
                  {t('查看全部播放列表')}
                  <ChevronRight aria-hidden />
                </a>
              </Button>
            </div>
            <div className="playlist-grid">
              {related.map((item) => (
                <PlaylistCard
                  key={item.id}
                  playlist={item}
                  playing={startingOther === item.id}
                  onPlay={() => void launchOther(item.id)}
                />
              ))}
            </div>
          </section>
        )}
      </article>
    </section>
  );
}

function PlaylistHubView({
  search,
  clearSearch,
  openScore,
}: {
  search: string;
  clearSearch: () => void;
  openScore: OpenScore;
}) {
  const locale = useLocale();
  const [data, setData] = useState<CuratedPlaylistListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshDismissed, setRefreshDismissed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const {
    startingPlaylist: startingId,
    startPlaylist: playById,
    retryPlaylist,
    playlistError,
    clearPlaylistError,
  } = useCuratedPlaylistStarter(openScore);
  const { view, setView, remember } = useBrowseReturn(
    { category: 'all' },
    t('播放列表'),
    Boolean(data),
    search,
  );
  const category = view.category;
  const setCategory = (next: string) => setView({ category: next });

  useEffect(() => {
    const abort = new AbortController();
    const timer = window.setTimeout(
      () => {
        setLoading(true);
        setFailed(false);
        setRefreshDismissed(false);
        fetchCuratedPlaylists(
          {
            category: category === 'all' ? undefined : category,
            q: search || undefined,
          },
          abort.signal,
        ).then(
          (res) => {
            if (!abort.signal.aborted) {
              setData(res);
              setLoading(false);
            }
          },
          () => {
            if (!abort.signal.aborted) {
              setFailed(true);
              setLoading(false);
            }
          },
        );
      },
      search ? 150 : 0,
    );
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [category, search, attempt]);

  function surpriseMe() {
    const pool = data?.items ?? [];
    if (!pool.length) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    void playById(chosen.id, { shuffle: false });
  }

  function retryHubFetch() {
    setFailed(false);
    setRefreshDismissed(false);
    setAttempt((n) => n + 1);
  }

  const refreshErrorMessage = search
    ? t('无法更新“{0}”的播放列表，当前显示的是先前结果。', search)
    : category !== 'all'
      ? t('无法更新“{0}”分类的播放列表，当前显示的是先前结果。', playlistCategoryLabel(category))
      : t('无法更新播放列表，当前显示的是先前结果。');
  const showRefreshBanner = failed && Boolean(data) && !refreshDismissed;

  const items = data?.items ?? [];
  const categories = data?.categories ?? [];
  const totalCount = data?.total ?? 0;
  const uniqueTracks = data?.uniqueTracks ?? 0;

  return (
    <section className="playlists-page" aria-label={t('精选播放列表')}>
      <div onClickCapture={remember}>
        <BrowseBack fallback="/browse" label="曲库" />
        <header className="playlists-hero">
          <div>
            <div className="kicker">
              <i className="press-dot" />
              {t('谱林')}
              <span />
              {t('播放列表')}
            </div>
            <h1>{t('精选播放列表')}</h1>
            <p>
              {data
                ? t(
                    '预制 {0} 个主题歌单 · 精选 {1} 首代表曲目，一键连播、随时跟谱',
                    totalCount.toLocaleString(locale),
                    uniqueTracks.toLocaleString(locale),
                  )
                : t('按心情、场景与风格编排的钢琴歌单，一键连播、随时跟谱')}
            </p>
          </div>
          <div className="playlists-hero-actions">
            <Button onClick={surpriseMe} disabled={!items.length || Boolean(startingId)}>
              {startingId ? <LoaderCircle className="spin" aria-hidden /> : <Shuffle aria-hidden />}
              {t('随机开启歌单')}
            </Button>
            <Button asChild variant="outline">
              <a href="/browse">
                {t('浏览曲库')}
                <ArrowUpRight aria-hidden />
              </a>
            </Button>
          </div>
        </header>

        {categories.length > 0 && (
          <div className="playlist-tabs" role="group" aria-label={t('按主题筛选播放列表')}>
            <Button
              variant={category === 'all' ? 'default' : 'secondary'}
              size="sm"
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              <span>{t('全部')}</span>
              <span className="playlist-tab-count whitespace-nowrap">{totalCount}</span>
            </Button>
            {categories.map((cat) => {
              const active = category === cat.id;
              return (
                <Button
                  key={cat.id}
                  variant={active ? 'default' : 'secondary'}
                  size="sm"
                  aria-pressed={active}
                  onClick={() => setCategory(cat.id)}
                >
                  <span>{playlistCategoryLabel(cat.id)}</span>
                  <span className="playlist-tab-count whitespace-nowrap">{cat.count}</span>
                </Button>
              );
            })}
          </div>
        )}

        <PlaylistStarterAlert
          error={playlistError}
          busy={Boolean(startingId)}
          onRetry={() => void retryPlaylist()}
          onDismiss={clearPlaylistError}
          className="playlist-inline-alert"
        />

        <LiveStatus
          as="p"
          politeness={failed ? 'assertive' : 'polite'}
          srOnly={!search || loading || failed}
          className={search && !loading && !failed ? 'playlist-search-status' : undefined}
        >
          {failed
            ? data
              ? refreshErrorMessage
              : t('播放列表加载失败。')
            : !loading && data
              ? search
                ? t('找到 {0} 个相关播放列表', items.length)
                : category === 'all'
                  ? t('全部 {0} 个播放列表', items.length)
                  : `${playlistCategoryLabel(category)} · ${t('找到 {0} 个相关播放列表', items.length)}`
              : ''}
        </LiveStatus>

        {showRefreshBanner && (
          <Alert
            variant="destructive"
            className="playlist-inline-alert flex flex-col gap-3 rounded-2xl sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="size-4 shrink-0" aria-hidden />
              <AlertDescription className="text-sm font-medium">
                {refreshErrorMessage}
              </AlertDescription>
            </div>
            <AlertActions className="shrink-0 self-end pt-0 sm:self-auto">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full bg-background"
                disabled={loading}
                onClick={retryHubFetch}
              >
                {t('重试')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full"
                onClick={() => setRefreshDismissed(true)}
              >
                {t('忽略')}
              </Button>
            </AlertActions>
          </Alert>
        )}

        {failed && !data ? (
          <Card className="playlist-empty grid items-center text-center" role="alert">
            <h2>{t('播放列表加载失败。')}</h2>
            <p>{t('请检查网络连接后重试。')}</p>
            <div className="playlist-empty-actions">
              <Button variant="outline" onClick={retryHubFetch}>
                {t('重试')}
              </Button>
            </div>
          </Card>
        ) : loading && !data ? (
          <div className="work-loading" aria-busy="true">
            <LoadingStatus className="work-quiet">{t('正在打开播放列表…')}</LoadingStatus>
            <PlaylistSkeletonGrid count={6} />
          </div>
        ) : items.length > 0 ? (
          <div
            className={showRefreshBanner ? 'playlist-grid playlist-grid-stale' : 'playlist-grid'}
            aria-busy={loading}
          >
            {items.map((item) => (
              <PlaylistCard
                key={item.id}
                playlist={item}
                playing={startingId === item.id}
                onPlay={() => void playById(item.id, { shuffle: false })}
              />
            ))}
          </div>
        ) : (
          <Card className="playlist-empty grid items-center text-center" role="status">
            <h2>{t('暂无匹配的播放列表')}</h2>
            <p>{t('试试切换其他分类，或清除搜索词查看全部精选歌单。')}</p>
            <div className="playlist-empty-actions">
              {(search || category !== 'all') && (
                <Button
                  onClick={() => {
                    setCategory('all');
                    clearSearch();
                  }}
                >
                  {t('查看全部播放列表')}
                </Button>
              )}
              <Button asChild variant="outline">
                <a href="/browse">{t('浏览曲库')}</a>
              </Button>
            </div>
          </Card>
        )}
      </div>
    </section>
  );
}

export default function Playlists({ id, search, clearSearch, openScore }: Props) {
  if (id) {
    return <PlaylistDetailView key={id} id={id} openScore={openScore} />;
  }
  return <PlaylistHubView search={search} clearSearch={clearSearch} openScore={openScore} />;
}
