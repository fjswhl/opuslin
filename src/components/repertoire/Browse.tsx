import { useCallback, useDeferredValue, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { trackCatalogFilter, trackCatalogSearched } from '../../lib/analytics';
import { AlertCircle, ArrowRight, ArrowUpRight, BookOpen, ChevronRight, Headphones, LoaderCircle, Pause, Play, Shuffle, X } from 'lucide-react';
import { isChineseLocale, t, useLocale, type MessageKey } from '../../i18n';
import { allComposerSearchAliases, localizeCatalogText } from '../../../catalog/composerLocales';
import { buildOrderedPlaylist, buildShuffledPlaylist } from '../../engine/playlist';
import { composerName } from '../../engine/presets';
import { browseSubpath, composerHref, editorHref, playlistHref, searchHref } from '../../navigation';
import { usePlaybackStore } from '../../store/playbackStore';
import type { OpenScore } from './types';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { LiveStatus } from '../ui/live-status';
import { LoadingStatus } from '../ui/loading-status';
import { Select, SelectOption } from '../ui/select';
import { Jacket } from '../records/Artwork';
import type { EditionArt } from '../records/coverDesign';
import { AlbumCover } from './AlbumCover';
import { StandLink } from '../music/StandLink';
import { albumArt, albumHref, albumSearchTerms, albumSize, albumTitle, matchAlbums, searchable, useAlbumIndex, type Album } from './albumIndex';
import { cycles, eras, genres, inCycleOrder, leads, pieceHref, pieceMatchesQuery, piecesFor, searchCatalogue, type Catalogue, type Piece } from './browseIndex';
import { canonicalComposer } from './composerNames';
import { useBrowseReturn } from './browseReturn';
import { CatalogPageHeader } from './CatalogPageHeader';
import {
  curatedSetsHeading,
  guideHref,
  localizeGuideText,
  localizeSetText,
  setHref,
  type CuratedGuideItem,
  type CuratedSetSummary,
  type PlaylistCover,
} from './editorialCatalog';
import {
  SHOWCASE_FEATURED_GUIDES,
  SHOWCASE_FEATURED_SETS,
  useCuratedGuides,
  useCuratedSets,
  useCuratedSetStarter,
  useFeaturedGuides,
  useFeaturedSets,
  type CuratedSetError,
} from './useEditorialDiscovery';
import {
  fetchCuratedPlaylists,
  localizePlaylistText,
  playlistCategoryLabel,
  type CuratedPlaylistSummary,
} from './playlistCatalog';
import {
  useCuratedPlaylistStarter,
  useFeaturedPlaylists,
} from './usePlaylistDiscovery';
import { PlaylistStarterAlert } from './PlaylistStarterAlert';
import { useWorks } from './useWorks';
import './albums.css';
import './browse.css';

interface Props {
  pathname: string;
  search: string;
  clearSearch?: () => void;
  openScore: OpenScore;
}

function Heading({children, href, label = t('查看全部')}: {children: ReactNode; href?: string; label?: string}) {
  return <div className="browse-heading">
    <h2>{children}</h2>
    {href && <Button asChild variant="ghost" size="sm"><a href={href}>{label}<ChevronRight aria-hidden/></a></Button>}
  </div>;
}

function PlayButton({name, play}: {name: string; play: () => void}) {
  return <Button variant="secondary" size="icon" onClick={play} aria-label={t('播放《{0}》', name)}>
    <Play fill="currentColor" aria-hidden/>
  </Button>;
}

const MOVEMENT_CYCLE_IDS = new Set([
  'beethoven-sonatas',
  'mozart-sonatas',
  'jc-bach-sonatas',
  'bach-french-suites',
  'bach-partitas',
  'bach-english-suites',
  'kuhlau-op55',
  'kuhlau-op20',
]);

function AlbumRow({album, openScore}: {album: Album; openScore: OpenScore}) {
  const locale = useLocale();
  const title = composerName(album.composer) + ' · ' + albumTitle(album, locale);
  const caption = album.id === 'chopin-nocturnes' ? t('从 Op. 9 到遗作') :
    MOVEMENT_CYCLE_IDS.has(album.id) ? t('共 {0} 个乐章', album.tracks.length) : t('{0} 首可听', albumSize(album));
  return <div className="browse-row">
    <a className="browse-title" href={albumHref(album)} id={'set-' + album.id}>
      <AlbumCover album={album}/>
      <span><strong>{title}</strong><small>{caption}</small></span>
    </a>
    <PlayButton name={title} play={() => {
      const ids = album.tracks.map(track => track.scores[0][0]);
      openScore(ids[0], true, {albumId: album.id, ids, continuous: true, daCapo: album.daCapo});
    }}/>
  </div>;
}

function SetCoverStack({ covers }: { covers: readonly PlaylistCover[] }) {
  if (!covers.length) return null;
  if (covers.length === 1) {
    const cover = covers[0];
    return (
      <Jacket
        albumId={cover.albumId}
        art={cover.art as EditionArt}
        title={cover.title}
        subtitle={cover.subtitle}
      />
    );
  }
  return (
    <span className="series-cover" aria-hidden="true">
      {covers.slice(0, 3).map((cover, i) => (
        <Jacket
          key={cover.albumId + '-' + i}
          albumId={cover.albumId}
          art={cover.art as EditionArt}
          title={cover.title}
          subtitle={cover.subtitle}
        />
      ))}
    </span>
  );
}

function SetStarterAlert({
  error,
  busy,
  onRetry,
  onDismiss,
}: {
  error: CuratedSetError | null;
  busy: boolean;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  if (!error) return null;
  return (
    <Alert variant="destructive" className="mb-3">
      <AlertCircle aria-hidden />
      <AlertDescription>{t('作品集加载失败。')}</AlertDescription>
      <AlertActions>
        <Button variant="outline" size="sm" disabled={busy} onClick={onRetry}>
          {t('重试')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onDismiss}>
          {t('关闭')}
        </Button>
      </AlertActions>
    </Alert>
  );
}

function EditorialRowsSkeleton({ count = 6, grid = false }: { count?: number; grid?: boolean }) {
  return (
    <div className={grid ? 'browse-rows browse-grid' : 'browse-rows'} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="browse-row" key={i}>
          <div className="browse-title">
            <span className="h-14 w-14 shrink-0 rounded-md bg-[var(--bg-2)] animate-pulse" />
            <span className="grid flex-1 gap-2 min-w-0">
              <span className="h-4 w-3/5 rounded bg-[var(--bg-2)] animate-pulse" />
              <span className="h-3.5 w-2/5 rounded bg-[var(--bg-2)] animate-pulse" />
            </span>
          </div>
          <span className="h-11 w-11 shrink-0 rounded-full bg-[var(--bg-2)] animate-pulse" />
        </div>
      ))}
    </div>
  );
}

function CuratedSetRow({
  set,
  idPrefix = 'set-',
  playing,
  onPlay,
}: {
  set: CuratedSetSummary;
  idPrefix?: string;
  playing: boolean;
  onPlay: () => void;
}) {
  const locale = useLocale();
  const title = composerName(set.composer) + ' · ' + localizeSetText(set, 'title', locale);
  const caption = localizeSetText(set, 'caption', locale);
  return (
    <div className="browse-row" data-curated-set={set.id}>
      <a className="browse-title" href={setHref(set)} id={idPrefix + set.id}>
        <SetCoverStack covers={set.covers} />
        <span>
          <strong>{title}</strong>
          <small>{caption}</small>
        </span>
      </a>
      <Button
        variant="secondary"
        size="icon"
        disabled={playing}
        onClick={onPlay}
        aria-label={t('播放《{0}》', title)}
      >
        {playing ? (
          <LoaderCircle className="spin" aria-hidden />
        ) : (
          <Play fill="currentColor" aria-hidden />
        )}
      </Button>
    </div>
  );
}

function CuratedGuideRow({
  guide,
  openScore,
  preview,
}: {
  guide: CuratedGuideItem;
  openScore: OpenScore;
  preview?: boolean;
}) {
  const locale = useLocale();
  const title = localizeGuideText(guide, 'title', locale);
  const pieceName = localizeGuideText(guide, 'piece', locale);
  const note = localizeGuideText(guide, 'note', locale);
  return (
    <div className="browse-row" data-curated-guide={guide.id}>
      <a className="browse-title" href={guideHref(guide)} id={'theme-' + guide.scoreId}>
        <Jacket
          albumId={guide.cover.albumId}
          art={guide.cover.art as EditionArt}
          title={guide.cover.title}
          subtitle={guide.cover.subtitle}
        />
        <span>
          <strong>{title}</strong>
          <small>
            {composerName(guide.composer)} · {pieceName}
          </small>
          {!preview && <small>{note}</small>}
        </span>
      </a>
      <Button
        size="icon"
        variant="secondary"
        aria-label={t('跟谱听《{0}》', pieceName)}
        onClick={() => openScore(guide.scoreId, true, { ids: [guide.scoreId], continuous: false })}
      >
        <Play fill="currentColor" aria-hidden />
      </Button>
    </div>
  );
}

function toCandidates(list: readonly Piece[]) {
  return list.map((p) => ({
    id: p.id,
    title: p.name,
    subtitle: composerName(p.composer),
    composer: p.composer,
  }));
}

function PieceRow({
  piece,
  openScore,
  playlist,
}: {
  piece: Piece;
  openScore: OpenScore;
  playlist?: { list: readonly Piece[]; title: string; href?: string };
}) {
  const href = pieceHref(piece);
  const text = <span><strong>{piece.name}</strong>
    <small>{[composerName(piece.composer), piece.subtitle].filter(Boolean).join(' · ')}</small></span>;
  return <div className="browse-row" data-piece={piece.id}>
    {href ? <a className="browse-title" href={href} id={'piece-' + piece.id}>{text}</a> :
      <div className="browse-title">{text}</div>}
    <StandLink id={piece.id} name={piece.name}/>
    <PlayButton name={piece.name} play={() => {
      if (!piece.position && piece.album) {
        const ids = piece.album.tracks.flatMap(tr => tr.scores.length ? [tr.scores[0][0]] : []);
        openScore(ids[0], true, {albumId:piece.album.id, ids, continuous:true, daCapo:piece.album.daCapo});
      } else if (playlist && playlist.list.length > 1) {
        const built = buildOrderedPlaylist(toCandidates(playlist.list), {
          title: playlist.title,
          href: playlist.href,
          startId: piece.id,
        });
        if (built) openScore(built.startId, true, { ...built, mode: undefined }, piece.cue?.at);
        else openScore(piece.id, true, undefined, piece.cue?.at);
      } else openScore(piece.id, true, undefined, piece.cue?.at);
    }}/>
  </div>;
}

function Lead({piece, note, openScore}: {piece: Piece; note: string; openScore: OpenScore}) {
  const locale = useLocale();
  const playing = usePlaybackStore((s) => s.activePiece?.scoreId === piece.id && s.playing);
  return <section className="browse-lead">
    <a className="browse-title" href={pieceHref(piece)} id={'lead-' + piece.id}>
      {piece.album && <Jacket {...albumArt(piece.album, piece.id)}/>}
      <span>
        <span className="browse-kicker"><Headphones size={15} aria-hidden/>{t('先听这一首')}</span>
        <strong>{piece.name}</strong>
        <small>{[composerName(piece.composer), piece.subtitle].filter(Boolean).join(' · ')}</small>
      </span>
    </a>
    {note && <p>{note}</p>}
    <div>
      <Button
        onClick={() =>
          usePlaybackStore.getState().togglePlayPiece(piece.id, {
            meta: {
              title: piece.name,
              artist: composerName(piece.composer),
              artistEn: piece.composer,
              albumTitle: piece.album ? albumTitle(piece.album, locale) : undefined,
              albumId: piece.album?.id,
              href: editorHref(piece.id),
              source: 'catalog',
            },
          })
        }
      >
        {playing ? <Pause aria-hidden fill="currentColor"/> : <Play aria-hidden fill="currentColor"/>}
        {playing ? t('暂停') : t('播放')}
      </Button>
      <Button variant="outline" onClick={() => openScore(piece.id, true, {ids:[piece.id], continuous:false})}>
        <BookOpen aria-hidden/>{t('跟谱听')}
      </Button>
    </div>
  </section>;
}

const eraMeta = [
  { id: 'baroque', years: '≈ 1600–1750', summary: '巴赫、斯卡拉蒂等复调与键盘名作' as MessageKey },
  { id: 'classical', years: '≈ 1750–1820', summary: '莫扎特、贝多芬奏鸣曲与古典变奏' as MessageKey },
  { id: 'romantic', years: '≈ 1820–1900', summary: '肖邦、舒曼、李斯特的诗意与炫技' as MessageKey },
  { id: 'modern', years: '1900–', summary: '德彪西、萨蒂、拉赫玛尼诺夫的现代音色' as MessageKey },
] as const;

function useDebouncedSearch(value: string, delay = 150) {
  const trimmed = value.trim();
  const [debounced, setDebounced] = useState(trimmed);
  useEffect(() => {
    if (trimmed === debounced) return;
    const timer = window.setTimeout(() => setDebounced(trimmed), trimmed ? delay : 0);
    return () => clearTimeout(timer);
  }, [trimmed, debounced, delay]);
  return debounced;
}

function SubrouteSearchScope({
  search,
  clearSearch,
  className,
}: {
  search: string;
  clearSearch?: () => void;
  className?: string;
}) {
  const trimmed = search.trim();
  if (!trimmed) return null;
  return (
    <div className={'browse-scope-actions' + (className ? ' ' + className : '')}>
      <a className="browse-scope-link" href={searchHref('/browse', trimmed)}>
        <span>{t('在全部曲库中搜索“{0}”', trimmed)}</span>
        <ArrowRight size={14} aria-hidden />
      </a>
      {clearSearch && (
        <Button variant="ghost" size="sm" onClick={clearSearch}>
          {t('清除搜索')}
        </Button>
      )}
    </div>
  );
}

function CuratedPlaylistCard({
  playlist,
  idPrefix = 'browse-playlist-',
  playing,
  onPlay,
}: {
  playlist: CuratedPlaylistSummary;
  idPrefix?: string;
  playing: boolean;
  onPlay: () => void;
}) {
  const locale = useLocale();
  const title = localizePlaylistText(playlist, 'title', locale);
  const category = playlistCategoryLabel(playlist.category);
  const style = { '--playlist-accent': playlist.accent } as CSSProperties;
  return (
    <article className="browse-playlist-card" style={style} data-curated-playlist={playlist.id}>
      <a className="browse-playlist-link" href={playlistHref(playlist.id)} id={idPrefix + playlist.id}>
        <span className="browse-playlist-stack" aria-hidden="true">
          {playlist.covers.map((cover, i) => (
            <Jacket
              key={cover.albumId + '-' + i}
              albumId={cover.albumId}
              art={cover.art as EditionArt}
              title={cover.title}
              subtitle={cover.subtitle}
            />
          ))}
        </span>
        <span className="browse-playlist-info">
          <small className="browse-playlist-cat">{category}</small>
          <strong>{title}</strong>
          <small className="browse-playlist-meta">
            <span className="whitespace-nowrap">{t('{0} 首可听', playlist.trackCount)}</span>
            {' · '}
            <span className="whitespace-nowrap">{t('约 {0} 分钟', playlist.estimatedMinutes)}</span>
          </small>
        </span>
      </a>
      <Button
        className="browse-playlist-play"
        variant="secondary"
        size="icon"
        disabled={playing}
        aria-label={t('播放《{0}》', title)}
        onClick={onPlay}
      >
        {playing ? (
          <LoaderCircle className="spin" aria-hidden />
        ) : (
          <Play fill="currentColor" aria-hidden />
        )}
      </Button>
    </article>
  );
}

function ThemesPage({
  search,
  clearSearch,
  openScore,
}: {
  search: string;
  clearSearch?: () => void;
  openScore: OpenScore;
}) {
  const debouncedSearch = useDebouncedSearch(search, 150);
  const { items, loading, error, retry } = useCuratedGuides({
    q: debouncedSearch || undefined,
  });
  const displayItems = useMemo(() => {
    if (items.length > 0) return items;
    if (!error) return [];
    if (!debouncedSearch) return SHOWCASE_FEATURED_GUIDES;
    const words = albumSearchTerms(debouncedSearch);
    if (!words.length) return SHOWCASE_FEATURED_GUIDES;
    return SHOWCASE_FEATURED_GUIDES.filter((guide) => {
      const text = searchable([
        guide.composer,
        ...allComposerSearchAliases(guide.composer),
        composerName(guide.composer),
        guide.title,
        guide.pieceZh,
        guide.pieceEn,
        guide.note,
      ]);
      return words.every((w) => text.includes(w));
    });
  }, [items, error, debouncedSearch]);
  const trimmedSearch = search.trim();

  return (
    <section aria-label={t('跟着谱听')}>
      <SubrouteSearchScope search={search} clearSearch={clearSearch} className="browse-scope-bar" />
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle aria-hidden />
          <AlertDescription>
            {t('作品目录加载失败。')} {t('请检查网络连接后重试。')}
          </AlertDescription>
          <AlertActions>
            <Button variant="outline" size="sm" onClick={retry}>
              {t('重试')}
            </Button>
          </AlertActions>
        </Alert>
      )}
      {loading && items.length === 0 ? (
        <>
          <LoadingStatus className="mb-3">{t('正在加载…')}</LoadingStatus>
          <EditorialRowsSkeleton count={6} />
        </>
      ) : displayItems.length > 0 ? (
        <div className="browse-rows">
          {displayItems.map((guide) => (
            <CuratedGuideRow key={guide.id} guide={guide} openScore={openScore} />
          ))}
        </div>
      ) : (
        <Card className="grid items-center gap-3 p-6 text-center" role="status">
          <p className="m-0 text-sm text-[var(--ink-2)]">{t('暂无匹配的可听曲目')}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {trimmedSearch && clearSearch && (
              <Button variant="outline" size="sm" onClick={clearSearch}>
                {t('清除搜索')}
              </Button>
            )}
            {trimmedSearch ? (
              <Button asChild variant="ghost" size="sm">
                <a href={searchHref('/browse', trimmedSearch)}>{t('在全部曲库中搜索“{0}”', trimmedSearch)}</a>
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={retry}>
                  {t('重试')}
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <a href="/browse">{t('返回曲库')}</a>
                </Button>
              </>
            )}
          </div>
        </Card>
      )}
    </section>
  );
}

function setMatchesPeriod(set: CuratedSetSummary, period: string, data: Catalogue): boolean {
  if (!period) return true;
  const album = data.index.byId.get(set.albumId) ?? data.index.cycles.get(set.id);
  if (!album) return true;
  return album.tracks.some((track) => {
    const scoreId = track.scores[0]?.[0];
    const piece = scoreId ? data.byScore.get(scoreId) : undefined;
    return Boolean(piece && piece.periods.includes(period));
  });
}

function CuratedSetsSection({
  genre,
  composer,
  period,
  search,
  data,
  openScore,
}: {
  genre: string;
  composer: string;
  period: string;
  search: string;
  data: Catalogue;
  openScore: OpenScore;
}) {
  const locale = useLocale();
  const debouncedSearch = useDebouncedSearch(search, 150);
  const { items, loading, error, retry } = useCuratedSets({
    genre: genre || undefined,
    composer: composer || undefined,
    q: debouncedSearch || undefined,
  });
  const {
    startingSet,
    startSet,
    retrySet,
    setError,
    clearSetError,
  } = useCuratedSetStarter(openScore);

  const visibleSets = useMemo(() => {
    const words = debouncedSearch ? albumSearchTerms(debouncedSearch) : [];
    const base =
      items.length > 0
        ? items
        : error
          ? SHOWCASE_FEATURED_SETS.filter(
              (set) =>
                (!genre || set.genre === genre) &&
                (!composer || set.composer === composer) &&
                (!words.length ||
                  words.every((w) =>
                    searchable([
                      set.composer,
                      ...allComposerSearchAliases(set.composer),
                      composerName(set.composer),
                      set.title,
                      set.enTitle,
                      set.caption,
                    ]).includes(w),
                  )),
            )
          : [];
    return period ? base.filter((set) => setMatchesPeriod(set, period, data)) : base;
  }, [items, error, genre, composer, period, debouncedSearch, data]);

  return (
    <section className="curated-sets-section" aria-labelledby="curated-sets-heading">
      <div className="browse-heading">
        <h2 id="curated-sets-heading">
          {curatedSetsHeading(locale)}{' '}
          <small role="status" aria-live="polite" aria-atomic="true">
            {visibleSets.length}
          </small>
        </h2>
      </div>
      <SetStarterAlert
        error={setError}
        busy={Boolean(startingSet)}
        onRetry={() => void retrySet()}
        onDismiss={clearSetError}
      />
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle aria-hidden />
          <AlertDescription>
            {t('作品集加载失败。')} {t('请检查网络连接后重试。')}
          </AlertDescription>
          <AlertActions>
            <Button variant="outline" size="sm" onClick={retry}>
              {t('重试')}
            </Button>
          </AlertActions>
        </Alert>
      )}
      {loading && items.length === 0 ? (
        <>
          <LoadingStatus className="mb-3">{t('正在加载…')}</LoadingStatus>
          <EditorialRowsSkeleton count={6} grid />
        </>
      ) : visibleSets.length > 0 ? (
        <div
          className={
            'browse-rows browse-grid' + (visibleSets.length === 1 ? ' browse-grid-single' : '')
          }
        >
          {visibleSets.map((set) => (
            <CuratedSetRow
              key={set.id}
              set={set}
              idPrefix="curated-set-"
              playing={startingSet === set.id}
              onPlay={() => void startSet(set.id, set.albumId)}
            />
          ))}
        </div>
      ) : (
        <Alert variant="info" role="status" className="mb-4">
          <AlertDescription>{t('暂无匹配作品集')}</AlertDescription>
        </Alert>
      )}
    </section>
  );
}

function Genres({data, preview}: {data: Catalogue; preview?: boolean}) {
  return <div className={'genre-links' + (preview ? '' : ' genre-full')}>
    {Object.entries(genres).slice(0,preview ? 7 : undefined).map(([id, label]) => {
      const n = data.genreCounts.get(id) ?? 0;
      return <Button key={id} variant="secondary" asChild>
        <a href={'/browse/genre/'+id} id={'genre-'+id}>
          <span>{t(label)}</span>
          {!preview && <small>{t('{0} 首可听', n)}</small>}
        </a>
      </Button>;
    })}
    {preview && <Button asChild variant="secondary"><a href="/browse/genres">{t('更多')}<ChevronRight aria-hidden/></a></Button>}
  </div>;
}

function Eras({data, compact}: {data: Catalogue; compact?: boolean}) {
  const locale = useLocale();
  const unknownCount = data.periodCounts.get('unknown') ?? 0;
  return <>
    <div className="browse-era-grid">
      {eraMeta.map(era => {
        const count = data.periodCounts.get(era.id) ?? 0;
        return <a key={era.id} id={'period-' + era.id} className="browse-era-card" data-era={era.id}
          href={'/browse/period/' + era.id}>
          <span className="browse-era-top"><span>{era.years}</span><ArrowUpRight size={15} aria-hidden/></span>
          <strong>{t(eras[era.id])}</strong>
          {!compact && <span className="browse-era-desc">{t(era.summary)}</span>}
          <small>{t('{0} 首可听', count.toLocaleString(locale))}</small>
        </a>;
      })}
    </div>
    {!compact && unknownCount > 0 && (
      <a id="period-unknown" className="browse-unknown-link" href="/browse/period/unknown">
        {t('查看其余 {0} 首未标注时期曲目', unknownCount.toLocaleString(locale))}
        <ChevronRight size={15} aria-hidden/>
      </a>
    )}
  </>;
}

function Tools() {
  return <div className="browse-tools">
    <Button variant="outline" asChild><a href="/browse/scores">{t('筛选曲谱')}<ArrowUpRight aria-hidden/></a></Button>
    <Button variant="ghost" asChild><a href="/playlists">{t('精选播放列表')}<ArrowUpRight aria-hidden/></a></Button>
    <Button variant="ghost" asChild><a href="/works">{t('完整目录')}<ArrowUpRight aria-hidden/></a></Button>
    <Button variant="ghost" asChild><a href="/albums">{t('全部作品集')}<ArrowUpRight aria-hidden/></a></Button>
  </div>;
}

function Home({data, openScore}: {data: Catalogue; openScore: OpenScore}) {
  const locale = useLocale();
  const { playlists: featuredPlaylists, totalPlaylists } = useFeaturedPlaylists();
  const { sets: featuredSets } = useFeaturedSets();
  const { guides: featuredGuides } = useFeaturedGuides();
  const {
    startingPlaylist,
    startPlaylist: playPresetPlaylist,
    retryPlaylist,
    playlistError,
    clearPlaylistError,
  } = useCuratedPlaylistStarter(openScore);
  const {
    startingSet,
    startSet,
    retrySet,
    setError,
    clearSetError,
  } = useCuratedSetStarter(openScore);

  const composerCount = useMemo(
    () => new Set([...data.index.composers.keys(), ...data.pieces.map(p => p.composer)].map(canonicalComposer)).size,
    [data],
  );
  function shuffleAll() {
    const built = buildShuffledPlaylist(toCandidates(data.pieces), {
      title: t('全库随心听'),
      href: '/browse/all',
      maxSize: 60,
      diversifyComposers: true,
    });
    if (built) openScore(built.startId, true, built);
  }
  return <div className="browse-home">
    <header className="browse-hero">
      <div>
        <div className="kicker"><i className="press-dot"/>{t('谱林')}<span/>{t('曲库')}</div>
        <h1>{t('曲库')}</h1>
        <p>{t(
          '{0} 首可听 · {1} 个作品集 · {2} 位作曲家',
          data.pieces.length.toLocaleString(locale),
          data.index.entries.length.toLocaleString(locale),
          composerCount.toLocaleString(locale),
        )}</p>
      </div>
      <div className="browse-hero-actions">
        <Button className="rounded-full" onClick={shuffleAll} disabled={!data.pieces.length}>
          <Shuffle aria-hidden/>
          {t('随心漫游')}
        </Button>
        <Button className="rounded-full" variant="outline" asChild>
          <a href="/browse/scores">{t('筛选曲谱')}</a>
        </Button>
      </div>
    </header>
    <section className="browse-playlists-section">
      <Heading href="/playlists" label={t('全部 {0} 个播放列表', totalPlaylists)}>{t('精选播放列表')}</Heading>
      <PlaylistStarterAlert
        error={playlistError}
        busy={Boolean(startingPlaylist)}
        onRetry={() => void retryPlaylist()}
        onDismiss={clearPlaylistError}
        className="mb-3"
      />
      <div className="browse-playlist-grid">
        {featuredPlaylists.map((playlist) => (
          <CuratedPlaylistCard
            key={playlist.id}
            playlist={playlist}
            playing={startingPlaylist === playlist.id}
            onPlay={() => void playPresetPlaylist(playlist.id)}
          />
        ))}
      </div>
    </section>
    <section>
      <Heading href="/browse/all" label={t('全部曲目')}>{t('按体裁')}</Heading>
      <Genres data={data} preview/>
      <Eras data={data} compact/>
      <div className="browse-ways">
        <Button asChild variant="secondary"><a href="/composers">{t('按作曲家')}<ChevronRight aria-hidden/></a></Button>
        <Button asChild variant="secondary"><a href="/works">{t('完整目录')}<ChevronRight aria-hidden/></a></Button>
        <Button asChild variant="secondary"><a href="/albums">{t('全部作品集')}<ChevronRight aria-hidden/></a></Button>
      </div>
    </section>
    <div className="browse-columns">
      <section>
        <Heading href="/browse/sets">{t('整套听')}</Heading>
        <SetStarterAlert
          error={setError}
          busy={Boolean(startingSet)}
          onRetry={() => void retrySet()}
          onDismiss={clearSetError}
        />
        <div className="browse-rows">
          {featuredSets.map((set) => (
            <CuratedSetRow
              key={set.id}
              set={set}
              playing={startingSet === set.id}
              onPlay={() => void startSet(set.id, set.albumId)}
            />
          ))}
        </div>
      </section>
      <section>
        <Heading href="/browse/themes" label={t('更多主题')}>{t('跟着谱听')}</Heading>
        <div className="browse-rows">
          {featuredGuides.map((guide) => (
            <CuratedGuideRow key={guide.id} guide={guide} openScore={openScore} preview />
          ))}
        </div>
      </section>
    </div>
  </div>;
}

function SearchResults({data, search, clearSearch, openScore}: {data: Catalogue; search: string; clearSearch?: () => void; openScore: OpenScore}) {
  const locale = useLocale();
  const chinese = isChineseLocale(locale);
  const deferredSearch = useDeferredValue(search);
  const debouncedSearch = useDebouncedSearch(search, 150);
  const {result, restart} = useWorks({term:search, id:0, state:'', group:'', limit:120, offset:0});
  const {composers, series, results} = useMemo(() => searchCatalogue(data, deferredSearch, result?.rows ?? [], locale),
    [data, deferredSearch, result, locale]);

  const [playlists, setPlaylists] = useState<readonly CuratedPlaylistSummary[]>([]);
  const [playlistsLoading, setPlaylistsLoading] = useState(true);
  const [playlistsError, setPlaylistsError] = useState(false);
  const [playlistsAttempt, setPlaylistsAttempt] = useState(0);
  const retryPlaylists = useCallback(() => setPlaylistsAttempt((n) => n + 1), []);

  useEffect(() => {
    const abort = new AbortController();
    setPlaylistsLoading(true);
    setPlaylistsError(false);
    fetchCuratedPlaylists(
      { q: debouncedSearch },
      abort.signal,
      playlistsAttempt > 0 ? { bypassCache: true } : undefined,
    )
      .then((res) => {
        if (abort.signal.aborted) return;
        setPlaylists(res.items);
        setPlaylistsLoading(false);
        setPlaylistsError(false);
      })
      .catch(() => {
        if (abort.signal.aborted) return;
        setPlaylists([]);
        setPlaylistsLoading(false);
        setPlaylistsError(true);
      });
    return () => abort.abort();
  }, [debouncedSearch, playlistsAttempt]);

  const {
    items: guides,
    loading: guidesLoading,
    error: guidesError,
    retry: retryGuides,
  } = useCuratedGuides({ q: debouncedSearch });

  const {
    startingPlaylist,
    startPlaylist,
    retryPlaylist,
    playlistError,
    clearPlaylistError,
  } = useCuratedPlaylistStarter(openScore);

  const hasAnyMatch =
    results.length > 0 ||
    series.length > 0 ||
    playlists.length > 0 ||
    guides.length > 0;
  const stillLoading = !result || playlistsLoading || guidesLoading;

  useEffect(() => {
    if (!result || result.error || !search.trim()) return;
    const timer = window.setTimeout(() => {
      trackCatalogSearched({
        surface: 'browse',
        query: search,
        resultCount: results.length + series.length + playlists.length + guides.length,
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [search, result, results.length, series.length, playlists.length, guides.length]);
  const {view, setView, remember} = useBrowseReturn({search, count:24}, t('搜索结果'), !!result, search);
  const missing = !hasAnyMatch ? result?.rows.filter(w => !w.scores.length).slice(0,5) : undefined;
  const limit = view.search === search ? view.count : 24;

  const summaryParts: string[] = [];
  if (result && !result.error) {
    summaryParts.push(
      t(
        '{0} 首可听 · {1} 个作品集 · {2} 位作曲家',
        results.length.toLocaleString(locale),
        series.length.toLocaleString(locale),
        composers.length.toLocaleString(locale),
      ),
    );
  }
  if (!playlistsLoading && !playlistsError && playlists.length > 0) {
    summaryParts.push(t('{0} 个播放列表', playlists.length.toLocaleString(locale)));
  }
  if (!guidesLoading && !guidesError && guides.length > 0) {
    summaryParts.push(t('{0} 篇导听', guides.length.toLocaleString(locale)));
  }

  return <section onClickCapture={remember} className="browse-results" data-query={search} aria-busy={stillLoading}>
    <header className="browse-hero">
      <div>
        <div className="kicker"><i className="press-dot"/>{t('谱林')}<span/>{t('搜索')}</div>
        <h1>{t('“{0}”的搜索结果', search)}</h1>
        {summaryParts.length > 0 && <p>{summaryParts.join(' · ')}</p>}
      </div>
      {clearSearch && (
        <div className="browse-hero-actions">
          <Button variant="outline" className="rounded-full" onClick={clearSearch}>
            <X aria-hidden/>
            {t('清除搜索')}
          </Button>
        </div>
      )}
    </header>
    {composers.length > 0 && <section>
      <Heading>{chinese ? t('作曲家') : t('作曲家目录')}</Heading>
      <div className="browse-people">
        {composers.map(c => <Button key={c} asChild variant="secondary">
          <a href={composerHref(c)}>{composerName(c)}<ChevronRight aria-hidden/></a>
        </Button>)}
      </div>
    </section>}
    {(playlists.length > 0 || playlistsError) && (
      <section className="browse-playlists-section">
        <Heading href="/playlists" label={t('查看全部')}>{t('精选播放列表')}</Heading>
        <PlaylistStarterAlert
          error={playlistError}
          busy={Boolean(startingPlaylist)}
          onRetry={() => void retryPlaylist()}
          onDismiss={clearPlaylistError}
          className="mb-3"
        />
        {playlistsError && (
          <Alert variant="destructive" className="mb-3">
            <AlertCircle aria-hidden />
            <AlertDescription>{t('播放列表加载失败。')}</AlertDescription>
            <AlertActions>
              <Button variant="outline" size="sm" onClick={retryPlaylists}>{t('重试')}</Button>
            </AlertActions>
          </Alert>
        )}
        {playlists.length > 0 && (
          <div className="browse-playlist-grid">
            {playlists.map((playlist) => (
              <CuratedPlaylistCard
                key={playlist.id}
                playlist={playlist}
                idPrefix="search-playlist-"
                playing={startingPlaylist === playlist.id}
                onPlay={() => void startPlaylist(playlist.id)}
              />
            ))}
          </div>
        )}
      </section>
    )}
    {(guides.length > 0 || guidesError) && (
      <section>
        <Heading href="/browse/themes" label={t('更多主题')}>{t('跟着谱听')}</Heading>
        {guidesError && (
          <Alert variant="destructive" className="mb-3">
            <AlertCircle aria-hidden />
            <AlertDescription>{t('导听加载失败。')}</AlertDescription>
            <AlertActions>
              <Button variant="outline" size="sm" onClick={retryGuides}>{t('重试')}</Button>
            </AlertActions>
          </Alert>
        )}
        {guides.length > 0 && (
          <div className={'browse-rows browse-grid' + (guides.length === 1 ? ' browse-grid-single' : '')}>
            {guides.map((guide) => (
              <CuratedGuideRow key={guide.id} guide={guide} openScore={openScore} />
            ))}
          </div>
        )}
      </section>
    )}
    {!!series.length && <section>
      <Heading>{t('作品集')}</Heading>
      <div className="browse-rows browse-grid">{series.map(album =>
        <AlbumRow key={album.id} album={album} openScore={openScore}/>)}</div>
    </section>}
    {!result && <LoadingStatus>{t('正在查找作品…')}</LoadingStatus>}
    {result?.error && (
      <Alert variant="destructive">
        <AlertCircle aria-hidden />
        <AlertDescription>{t('作品目录加载失败。')}</AlertDescription>
        <AlertActions>
          <Button variant="outline" size="sm" onClick={restart}>{t('重试')}</Button>
        </AlertActions>
      </Alert>
    )}
    {result && !stillLoading && !result.error && !hasAnyMatch && (
      <Alert variant="info" role="status" className="set-notice">
        <AlertDescription>{t('暂无匹配的可听曲目')}</AlertDescription>
      </Alert>
    )}
    {!!missing?.length && <section className="browse-missing">
      <Heading href="/works" label={t('完整目录')}>{t('待补谱')}</Heading>
      {missing.map(w => <a className="browse-row" href={'/works/' + w.id} id={'missing-' + w.id} key={w.id}>
        <span className="browse-title"><span><strong>{chinese && w.cn ? localizeCatalogText(w.cn, locale) : w.title}</strong>
          <small>{[chinese && w.zh ? localizeCatalogText(w.zh, locale) : w.author, w.opus].filter(Boolean).join(' · ')}</small>
        </span></span><ChevronRight size={18} aria-hidden/>
      </a>)}
    </section>}
    {!!results.length && <section>
      <Heading>{t('曲目列表')}</Heading>
      <div className="browse-rows browse-grid">
        {results.slice(0,limit).map(p => <PieceRow key={p.id} piece={p} openScore={openScore}/>)}
      </div>
      {results.length > limit && <Button variant="outline" onClick={() => setView({search, count:limit+24})}>{t('加载更多')}</Button>}
    </section>}
    <Tools/>
  </section>;
}

function Drop({value, label, options, change}: {
  value: string; label: string; options: [string,string][]; change: (value:string) => void;
}) {
  return <Select aria-label={label} value={value} onValueChange={change}>
    <SelectOption value="">{label}</SelectOption>
    {options.map(([id, text]) => <SelectOption key={id} value={id}>{text}</SelectOption>)}
  </Select>;
}

const batch = 24;
function Browser({
  data,
  pathname,
  search,
  clearSearch,
  openScore,
}: {
  data: Catalogue;
  pathname: string;
  search: string;
  clearSearch?: () => void;
  openScore: OpenScore;
}) {
  const sub = browseSubpath(pathname) ?? '';
  const [path, id] = sub ? sub.split('/') : [];
  const genre = path === 'genre' && Object.hasOwn(genres, id) ? id : '';
  const period = path === 'period' && Object.hasOwn(eras, id) ? id : '';
  const sets = path === 'sets';
  const home = !path;
  const title = genre ? t(genres[genre]) : period ? t(eras[period]) : sets ? t('整套听') :
    path === 'themes' ? t('跟着谱听') : path === 'genres' ? t('按体裁') :
    path === 'periods' ? t('按时期') : home ? t('曲库') : t('全部曲目');
  const {view, setView, remember} = useBrowseReturn(
    {artist:'', genre, period, count:batch, order:'', filters:!genre}, title, true, search);
  const {artist, order, count} = view;
  const {pieces, index} = data;
  const locale = useLocale();
  const deferredSearch = useDeferredValue(search);
  const queryWords = useMemo(
    () => (deferredSearch ? albumSearchTerms(deferredSearch) : []),
    [deferredSearch],
  );
  const matchedAlbums = useMemo(
    () => (deferredSearch ? new Set(matchAlbums(index, deferredSearch, artist)) : null),
    [index, deferredSearch, artist],
  );
  const update = (changes: Partial<typeof view>) => setView({...view, count:batch, ...changes});
  const available = useMemo(
    () => pieces.filter(p => (!view.genre || p.genres.includes(view.genre)) &&
      (!view.period || p.periods.includes(view.period))),
    [pieces, view.genre, view.period],
  );
  const composers = useMemo(() => {
    const setAlbums = sets ? new Set(data.sets) : undefined;
    return [...new Set(available.filter(p => !setAlbums || p.album && setAlbums.has(p.album)).map(p => p.composer))]
      .sort((a,b) => composerName(a).localeCompare(composerName(b)));
  }, [available, data.sets, sets, locale]);
  const collator = useMemo(() => new Intl.Collator(locale, {numeric:true}), [locale]);
  const matches = useMemo(() => {
    const filtered = available.filter(
      (p) => (!artist || p.composer === artist) && (!queryWords.length || pieceMatchesQuery(p, queryWords, data)),
    );
    const list = inCycleOrder(filtered, view.genre);
    if (order) list.sort((a,b) => order === 'name' ? collator.compare(a.name, b.name) :
      collator.compare(composerName(a.composer), composerName(b.composer)));
    return list;
  }, [available, artist, queryWords, data, view.genre, order, collator, locale]);
  const lead = genre && !artist && !view.period && !order && !deferredSearch ? leads[genre] : undefined;
  const first = useMemo(() => lead && matches.find(p => p.id === lead[0]), [lead, matches]);
  const related = useMemo(
    () => cycles.filter(([,g]) => g === genre).map(([key]) => index.cycles.get(key))
      .filter((a): a is Album => !!a && (!artist || a.composer === artist) && !view.period && (!matchedAlbums || matchedAlbums.has(a))),
    [genre, index.cycles, artist, view.period, matchedAlbums],
  );
  const others = useMemo(() => {
    const list = matches.filter(p => p !== first);
    // Introduce other composers before the rest of a long cycle on genre pages.
    if (first) list.sort((a,b) => Number(a.composer === first.composer) - Number(b.composer === first.composer));
    return list;
  }, [matches, first]);
  const complete = useMemo(
    () => sets ? data.sets.filter(a => (!artist || a.composer === artist) &&
      (!matchedAlbums || matchedAlbums.has(a)) &&
      a.tracks.some(track => {
        const p = data.byScore.get(track.scores[0][0]);
        return p && (!view.genre || p.genres.includes(view.genre)) && (!view.period || p.periods.includes(view.period));
      })) : [],
    [sets, data.sets, data.byScore, artist, matchedAlbums, view.genre, view.period],
  );
  const list = sets ? complete : others;
  const playlistPieces = useMemo(() => first ? [first, ...others] : others, [first, others]);
  const playlistLabel = [
    artist ? composerName(artist) : '',
    view.genre ? t(genres[view.genre]) : '',
    view.period ? t(eras[view.period]) : '',
  ].filter(Boolean).join(' · ') || title;
  const playlistHref = pathname || '/browse/all';
  const playShuffled = () => {
    const built = buildShuffledPlaylist(toCandidates(playlistPieces), {
      title: playlistLabel,
      href: playlistHref,
      maxSize: 60,
      diversifyComposers: !artist,
    });
    if (built) openScore(built.startId, true, built);
  };
  const playOrdered = () => {
    const built = buildOrderedPlaylist(toCandidates(playlistPieces), {
      title: playlistLabel,
      href: playlistHref,
      maxSize: 100,
    });
    if (built) openScore(built.startId, true, built);
  };
  const more = list.length > count && <Button className="browse-more" variant="outline"
    onClick={() => setView({...view, count:count+batch})}>{t('加载更多')} · {list.length-count}</Button>;
  const series = (items: Album[]) => <div className={'browse-rows browse-grid' + (items.length === 1 ? ' browse-grid-single' : '')}>{items.map(album =>
    <AlbumRow key={album.id} album={album} openScore={openScore}/>)}</div>;
  const filters = <div className="browse-filters" id="browse-filters">
    {!genre && <Drop value={view.genre} label={t('全部体裁')} change={genre => { if (genre) trackCatalogFilter({ dimension: 'genre', value: genre }); update({genre, artist:''}); }}
      options={Object.entries(genres).map(([k,v]) => [k,t(v)])}/>}
    {!period && <Drop value={view.period} label={t('全部时期')} change={period => { if (period) trackCatalogFilter({ dimension: 'period', value: period }); update({period, artist:''}); }}
      options={Object.entries(eras).map(([k,v]) => [k,t(v)])}/>}
    <Drop value={artist} label={t('全部作曲家')} change={artist => { if (artist) trackCatalogFilter({ dimension: 'composer', value: artist }); update({artist}); }}
      options={composers.map(c => [c,composerName(c)])}/>
    {!sets && <Drop value={order} label={t('推荐顺序')} change={order => update({order})}
      options={[['name',t('按曲名')],['composer',t('按作曲家')]]}/>}
    <SubrouteSearchScope search={search} clearSearch={clearSearch} />
  </div>;
  const trimmedSearch = search.trim();
  return <div onClickCapture={remember}>
    {!home && (
      <CatalogPageHeader
        back
        kicker={genre ? t('按体裁') : period ? t('按时期') : t('曲库')}
        title={title}
      />
    )}
    {home ? <Home data={data} openScore={openScore}/> :
      path === 'genres' ? <>
        <SubrouteSearchScope search={search} clearSearch={clearSearch} className="browse-scope-bar" />
        <Genres data={data}/>
      </> :
      path === 'periods' ? <>
        <SubrouteSearchScope search={search} clearSearch={clearSearch} className="browse-scope-bar" />
        <Eras data={data}/>
      </> :
      path === 'themes' ? <ThemesPage search={search} clearSearch={clearSearch} openScore={openScore}/> :
      sets ? <>
        {filters}
        <CuratedSetsSection
          genre={view.genre}
          composer={artist}
          period={view.period}
          search={search}
          data={data}
          openScore={openScore}
        />
        <Heading href="/albums" label={t('全部作品集')}>{t('完整收录')} <small role="status" aria-live="polite" aria-atomic="true">{complete.length}</small></Heading>
        {series(complete.slice(0,count))}{more}
        <LiveStatus as="p" srOnly={complete.length > 0} className={!complete.length ? 'set-notice' : undefined}>
          {!complete.length ? t('暂无匹配作品集') : ''}
        </LiveStatus>
      </> :
      <>
        {first && lead && <Lead piece={first} note={t(lead[1])} openScore={openScore}/>}
        {!!related.length && <section><Heading href="/browse/sets">{t('整套听')}</Heading>{series(related)}</section>}
        <section>
          <div className="browse-heading">
            <h2>{first ? t('更多{0}', title) : t('曲目列表')} <small role="status" aria-live="polite" aria-atomic="true">{others.length}</small></h2>
            <div className="browse-list-actions">
              {playlistPieces.length > 1 && (
                <>
                  <Button size="sm" onClick={playShuffled}>
                    <Shuffle aria-hidden/>
                    {t('随机连播')}
                  </Button>
                  <Button size="sm" variant="outline" onClick={playOrdered}>
                    <Play fill="currentColor" aria-hidden/>
                    {t('顺序连播')}
                  </Button>
                </>
              )}
              {genre && <Button variant="ghost" size="sm" aria-expanded={view.filters} aria-controls="browse-filters"
                onClick={() => setView({...view, filters:!view.filters})}>
                {view.filters ? t('收起筛选') : t('筛选')}<ChevronRight aria-hidden/>
              </Button>}
            </div>
          </div>
          {view.filters ? filters : <SubrouteSearchScope search={search} clearSearch={clearSearch} className="browse-scope-bar" />}
          {others.length > 0 ? (
            <div className="browse-rows browse-grid">{others.slice(0,count).map(p =>
              <PieceRow
                key={p.id}
                piece={p}
                openScore={openScore}
                playlist={{ list: playlistPieces, title: playlistLabel, href: playlistHref }}
              />)}</div>
          ) : trimmedSearch ? (
            <Card className="grid items-center gap-3 p-6 text-center" role="status">
              <p className="m-0 text-sm text-[var(--ink-2)]">{t('暂无匹配的可听曲目')}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {clearSearch && (
                  <Button variant="outline" size="sm" onClick={clearSearch}>
                    {t('清除搜索')}
                  </Button>
                )}
                <Button asChild variant="ghost" size="sm">
                  <a href={searchHref('/browse', trimmedSearch)}>{t('在全部曲库中搜索“{0}”', trimmedSearch)}</a>
                </Button>
              </div>
            </Card>
          ) : null}
          <LiveStatus as="p" srOnly={others.length > 0 || Boolean(trimmedSearch)} className={!others.length && !trimmedSearch ? 'set-notice' : undefined}>
            {!others.length ? t('暂无匹配的可听曲目') : ''}
          </LiveStatus>
          {more}
        </section>
        <Tools/>
      </>}
  </div>;
}

export default function Browse({pathname, search, clearSearch, openScore}: Props) {
  const locale = useLocale();
  const {index, failed, retry} = useAlbumIndex();
  const data = useMemo(() => index && piecesFor(index, locale), [index, locale]);
  if (failed) return (
    <Alert variant="destructive" className="set-notice">
      <AlertCircle aria-hidden />
      <AlertDescription>{t('作品集加载失败。')}</AlertDescription>
      <AlertActions>
        <Button variant="outline" size="sm" onClick={retry}>{t('重试')}</Button>
      </AlertActions>
    </Alert>
  );
  if (!data) return <LoadingStatus className="set-notice">{t('正在打开曲库…')}</LoadingStatus>;
  const isRootBrowse = !browseSubpath(pathname);
  return <section className="set-browser browse" aria-label={t('曲库')}>
    {search && isRootBrowse ? (
      <SearchResults data={data} search={search} clearSearch={clearSearch} openScore={openScore}/>
    ) : (
      <Browser data={data} pathname={pathname} search={search} clearSearch={clearSearch} openScore={openScore}/>
    )}
  </section>;
}
