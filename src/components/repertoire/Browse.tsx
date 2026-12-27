import { useDeferredValue, useEffect, useMemo, type CSSProperties, type ReactNode } from 'react';
import { trackCatalogFilter, trackCatalogSearched } from '../../lib/analytics';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Headphones,
  LoaderCircle,
  Pause,
  Play,
  Shuffle,
  X,
} from 'lucide-react';
import { isChineseLocale, t, useLocale, type MessageKey } from '../../i18n';
import { localizeCatalogText } from '../../../catalog/composerLocales';
import { buildOrderedPlaylist, buildShuffledPlaylist } from '../../engine/playlist';
import { composerName } from '../../engine/presets';
import { browseSubpath, composerHref, playlistHref } from '../../navigation';
import { albums, toggleRecord, useRecords } from '../../store/recordPlayer';
import type { OpenScore } from './types';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { LiveStatus } from '../ui/live-status';
import { LoadingStatus } from '../ui/loading-status';
import { Select, SelectOption } from '../ui/select';
import { Jacket } from '../records/Artwork';
import type { EditionArt } from '../records/coverDesign';
import { AlbumCover } from './AlbumCover';
import { StandLink } from '../music/StandLink';
import {
  albumArt,
  albumHref,
  albumSize,
  albumTitle,
  useAlbumIndex,
  type Album,
} from './albumIndex';
import {
  cycles,
  eras,
  genres,
  inCycleOrder,
  leads,
  pieceHref,
  piecesFor,
  searchCatalogue,
  themes,
  type Catalogue,
  type Piece,
} from './browseIndex';
import { canonicalComposer } from './composerNames';
import { BrowseBack, useBrowseReturn } from './browseReturn';
import { localizePlaylistText, playlistCategoryLabel } from './playlistCatalog';
import { useCuratedPlaylistStarter, useFeaturedPlaylists } from './usePlaylistDiscovery';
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

function Heading({
  children,
  href,
  label = t('查看全部'),
}: {
  children: ReactNode;
  href?: string;
  label?: string;
}) {
  return (
    <div className="browse-heading">
      <h2>{children}</h2>
      {href && (
        <Button asChild variant="ghost" size="sm">
          <a href={href}>
            {label}
            <ChevronRight aria-hidden />
          </a>
        </Button>
      )}
    </div>
  );
}

function PlayButton({ name, play }: { name: string; play: () => void }) {
  return (
    <Button variant="secondary" size="icon" onClick={play} aria-label={t('播放《{0}》', name)}>
      <Play fill="currentColor" aria-hidden />
    </Button>
  );
}

function AlbumRow({ album, openScore }: { album: Album; openScore: OpenScore }) {
  const locale = useLocale();
  const title = composerName(album.composer) + ' · ' + albumTitle(album, locale);
  const caption =
    album.id === 'chopin-nocturnes'
      ? t('从 Op. 9 到遗作')
      : album.id.endsWith('-sonatas')
        ? t('共 {0} 个乐章', album.tracks.length)
        : t('{0} 首可听', albumSize(album));
  return (
    <div className="browse-row">
      <a className="browse-title" href={albumHref(album)} id={'set-' + album.id}>
        <AlbumCover album={album} />
        <span>
          <strong>{title}</strong>
          <small>{caption}</small>
        </span>
      </a>
      <PlayButton
        name={title}
        play={() => {
          const ids = album.tracks.map((track) => track.scores[0][0]);
          openScore(ids[0], true, {
            albumId: album.id,
            ids,
            continuous: true,
            daCapo: album.daCapo,
          });
        }}
      />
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
  const text = (
    <span>
      <strong>{piece.name}</strong>
      <small>{[composerName(piece.composer), piece.subtitle].filter(Boolean).join(' · ')}</small>
    </span>
  );
  return (
    <div className="browse-row" data-piece={piece.id}>
      {href ? (
        <a className="browse-title" href={href} id={'piece-' + piece.id}>
          {text}
        </a>
      ) : (
        <div className="browse-title">{text}</div>
      )}
      <StandLink id={piece.id} name={piece.name} />
      <PlayButton
        name={piece.name}
        play={() => {
          if (!piece.position && piece.album) {
            const ids = piece.album.tracks.flatMap((tr) =>
              tr.scores.length ? [tr.scores[0][0]] : [],
            );
            openScore(ids[0], true, {
              albumId: piece.album.id,
              ids,
              continuous: true,
              daCapo: piece.album.daCapo,
            });
          } else if (playlist && playlist.list.length > 1) {
            const built = buildOrderedPlaylist(toCandidates(playlist.list), {
              title: playlist.title,
              href: playlist.href,
              startId: piece.id,
            });
            if (built) openScore(built.startId, true, { ...built, mode: undefined }, piece.cue?.at);
            else openScore(piece.id, true, undefined, piece.cue?.at);
          } else openScore(piece.id, true, undefined, piece.cue?.at);
        }}
      />
    </div>
  );
}

function Lead({ piece, note, openScore }: { piece: Piece; note: string; openScore: OpenScore }) {
  const recording = albums.findIndex((a) => a.score === piece.id);
  const playing = useRecords((s) => recording === s.index && s.playing);
  return (
    <section className="browse-lead">
      <a className="browse-title" href={pieceHref(piece)} id={'lead-' + piece.id}>
        {piece.album && <Jacket {...albumArt(piece.album, piece.id)} />}
        <span>
          <span className="browse-kicker">
            <Headphones size={15} aria-hidden />
            {t('先听这一首')}
          </span>
          <strong>{piece.name}</strong>
          <small>
            {[composerName(piece.composer), piece.subtitle].filter(Boolean).join(' · ')}
          </small>
        </span>
      </a>
      {note && <p>{note}</p>}
      <div>
        <Button
          onClick={() => (recording < 0 ? openScore(piece.id, true) : toggleRecord(recording))}
        >
          {playing ? (
            <Pause aria-hidden fill="currentColor" />
          ) : (
            <Play aria-hidden fill="currentColor" />
          )}
          {playing ? t('暂停') : t('播放')}
        </Button>
        <Button
          variant="outline"
          onClick={() => openScore(piece.id, true, { ids: [piece.id], continuous: false })}
        >
          <BookOpen aria-hidden />
          {t('跟谱听')}
        </Button>
      </div>
    </section>
  );
}

const eraMeta = [
  { id: 'baroque', years: '≈ 1600–1750', summary: '巴赫、斯卡拉蒂等复调与键盘名作' as MessageKey },
  {
    id: 'classical',
    years: '≈ 1750–1820',
    summary: '莫扎特、贝多芬奏鸣曲与古典变奏' as MessageKey,
  },
  { id: 'romantic', years: '≈ 1820–1900', summary: '肖邦、舒曼、李斯特的诗意与炫技' as MessageKey },
  { id: 'modern', years: '1900–', summary: '德彪西、萨蒂、拉赫玛尼诺夫的现代音色' as MessageKey },
] as const;

function Themes({
  data,
  openScore,
  preview,
}: {
  data: Catalogue;
  openScore: OpenScore;
  preview?: boolean;
}) {
  return (
    <div className="browse-rows">
      {themes.slice(0, preview ? 4 : undefined).map(([id, title, note]) => {
        const piece = data.byScore.get(id);
        if (!piece?.album) return null;
        return (
          <div className="browse-row" key={id}>
            <a className="browse-title" href={pieceHref(piece)} id={'theme-' + id}>
              <Jacket {...albumArt(piece.album, id)} />
              <span>
                <strong>{t(title)}</strong>
                <small>
                  {composerName(piece.composer)} · {piece.name}
                </small>
                {!preview && <small>{t(note)}</small>}
              </span>
            </a>
            <Button
              size="icon"
              variant="secondary"
              aria-label={t('跟谱听《{0}》', piece.name)}
              onClick={() => openScore(id, true, { ids: [id], continuous: false })}
            >
              <Play fill="currentColor" aria-hidden />
            </Button>
          </div>
        );
      })}
    </div>
  );
}

function Genres({ data, preview }: { data: Catalogue; preview?: boolean }) {
  return (
    <div className={'genre-links' + (preview ? '' : ' genre-full')}>
      {Object.entries(genres)
        .slice(0, preview ? 7 : undefined)
        .map(([id, label]) => {
          const n = data.genreCounts.get(id) ?? 0;
          return (
            <Button key={id} variant="secondary" asChild>
              <a href={'/browse/genre/' + id} id={'genre-' + id}>
                <span>{t(label)}</span>
                {!preview && <small>{t('{0} 首可听', n)}</small>}
              </a>
            </Button>
          );
        })}
      {preview && (
        <Button asChild variant="secondary">
          <a href="/browse/genres">
            {t('更多')}
            <ChevronRight aria-hidden />
          </a>
        </Button>
      )}
    </div>
  );
}

function Eras({ data, compact }: { data: Catalogue; compact?: boolean }) {
  const locale = useLocale();
  const unknownCount = data.periodCounts.get('unknown') ?? 0;
  return (
    <>
      <div className="browse-era-grid">
        {eraMeta.map((era) => {
          const count = data.periodCounts.get(era.id) ?? 0;
          return (
            <a
              key={era.id}
              id={'period-' + era.id}
              className="browse-era-card"
              data-era={era.id}
              href={'/browse/period/' + era.id}
            >
              <span className="browse-era-top">
                <span>{era.years}</span>
                <ArrowUpRight size={15} aria-hidden />
              </span>
              <strong>{t(eras[era.id])}</strong>
              {!compact && <span className="browse-era-desc">{t(era.summary)}</span>}
              <small>{t('{0} 首可听', count.toLocaleString(locale))}</small>
            </a>
          );
        })}
      </div>
      {!compact && unknownCount > 0 && (
        <a id="period-unknown" className="browse-unknown-link" href="/browse/period/unknown">
          {t('查看其余 {0} 首未标注时期曲目', unknownCount.toLocaleString(locale))}
          <ChevronRight size={15} aria-hidden />
        </a>
      )}
    </>
  );
}

function Tools() {
  return (
    <div className="browse-tools">
      <Button variant="outline" asChild>
        <a href="/browse/scores">
          {t('筛选曲谱')}
          <ArrowUpRight aria-hidden />
        </a>
      </Button>
      <Button variant="ghost" asChild>
        <a href="/playlists">
          {t('精选播放列表')}
          <ArrowUpRight aria-hidden />
        </a>
      </Button>
      <Button variant="ghost" asChild>
        <a href="/works">
          {t('完整目录')}
          <ArrowUpRight aria-hidden />
        </a>
      </Button>
      <Button variant="ghost" asChild>
        <a href="/albums">
          {t('全部作品集')}
          <ArrowUpRight aria-hidden />
        </a>
      </Button>
    </div>
  );
}

function Home({ data, openScore }: { data: Catalogue; openScore: OpenScore }) {
  const locale = useLocale();
  const { playlists: featuredPlaylists, totalPlaylists } = useFeaturedPlaylists();
  const {
    startingPlaylist,
    startPlaylist: playPresetPlaylist,
    retryPlaylist,
    playlistError,
    clearPlaylistError,
  } = useCuratedPlaylistStarter(openScore);

  const composerCount = useMemo(
    () =>
      new Set(
        [...data.index.composers.keys(), ...data.pieces.map((p) => p.composer)].map(
          canonicalComposer,
        ),
      ).size,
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
  return (
    <div className="browse-home">
      <header className="browse-hero">
        <div>
          <div className="kicker">
            <i className="press-dot" />
            {t('谱林')}
            <span />
            {t('曲库')}
          </div>
          <h1>{t('曲库')}</h1>
          <p>
            {t(
              '{0} 首可听 · {1} 个作品集 · {2} 位作曲家',
              data.pieces.length.toLocaleString(locale),
              data.index.entries.length.toLocaleString(locale),
              composerCount.toLocaleString(locale),
            )}
          </p>
        </div>
        <div className="browse-hero-actions">
          <Button className="rounded-full" onClick={shuffleAll} disabled={!data.pieces.length}>
            <Shuffle aria-hidden />
            {t('随心漫游')}
          </Button>
          <Button className="rounded-full" variant="outline" asChild>
            <a href="/browse/scores">{t('筛选曲谱')}</a>
          </Button>
        </div>
      </header>
      <section className="browse-playlists-section">
        <Heading href="/playlists" label={t('全部 {0} 个播放列表', totalPlaylists)}>
          {t('精选播放列表')}
        </Heading>
        <PlaylistStarterAlert
          error={playlistError}
          busy={Boolean(startingPlaylist)}
          onRetry={() => void retryPlaylist()}
          onDismiss={clearPlaylistError}
          className="mb-3"
        />
        <div className="browse-playlist-grid">
          {featuredPlaylists.map((playlist) => {
            const title = localizePlaylistText(playlist, 'title', locale);
            const category = playlistCategoryLabel(playlist.category);
            const style = { '--playlist-accent': playlist.accent } as CSSProperties;
            return (
              <article className="browse-playlist-card" style={style} key={playlist.id}>
                <a
                  className="browse-playlist-link"
                  href={playlistHref(playlist.id)}
                  id={'browse-playlist-' + playlist.id}
                >
                  <span className="browse-playlist-stack" aria-hidden="true">
                    {playlist.covers.map((cover) => (
                      <Jacket
                        key={`${cover.albumId}-${cover.title}`}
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
                      <span className="whitespace-nowrap">
                        {t('{0} 首可听', playlist.trackCount)}
                      </span>
                      {' · '}
                      <span className="whitespace-nowrap">
                        {t('约 {0} 分钟', playlist.estimatedMinutes)}
                      </span>
                    </small>
                  </span>
                </a>
                <Button
                  className="browse-playlist-play"
                  variant="secondary"
                  size="icon"
                  disabled={startingPlaylist === playlist.id}
                  aria-label={t('播放《{0}》', title)}
                  onClick={() => void playPresetPlaylist(playlist.id)}
                >
                  {startingPlaylist === playlist.id ? (
                    <LoaderCircle className="spin" aria-hidden />
                  ) : (
                    <Play fill="currentColor" aria-hidden />
                  )}
                </Button>
              </article>
            );
          })}
        </div>
      </section>
      <section>
        <Heading href="/browse/all" label={t('全部曲目')}>
          {t('按体裁')}
        </Heading>
        <Genres data={data} preview />
        <Eras data={data} compact />
        <div className="browse-ways">
          <Button asChild variant="secondary">
            <a href="/composers">
              {t('按作曲家')}
              <ChevronRight aria-hidden />
            </a>
          </Button>
          <Button asChild variant="secondary">
            <a href="/works">
              {t('完整目录')}
              <ChevronRight aria-hidden />
            </a>
          </Button>
          <Button asChild variant="secondary">
            <a href="/albums">
              {t('全部作品集')}
              <ChevronRight aria-hidden />
            </a>
          </Button>
        </div>
      </section>
      <div className="browse-columns">
        <section>
          <Heading href="/browse/sets">{t('整套听')}</Heading>
          <div className="browse-rows">
            {cycles.slice(0, 4).map(([id]) => {
              const album = data.index.cycles.get(id);
              return album && <AlbumRow key={id} album={album} openScore={openScore} />;
            })}
          </div>
        </section>
        <section>
          <Heading href="/browse/themes" label={t('更多主题')}>
            {t('跟着谱听')}
          </Heading>
          <Themes data={data} openScore={openScore} preview />
        </section>
      </div>
    </div>
  );
}

function SearchResults({
  data,
  search,
  clearSearch,
  openScore,
}: {
  data: Catalogue;
  search: string;
  clearSearch?: () => void;
  openScore: OpenScore;
}) {
  const locale = useLocale();
  const chinese = isChineseLocale(locale);
  const deferredSearch = useDeferredValue(search);
  const { result, restart } = useWorks({
    term: search,
    id: 0,
    state: '',
    group: '',
    limit: 120,
    offset: 0,
  });
  const { composers, series, results } = useMemo(
    () => searchCatalogue(data, deferredSearch, result?.rows ?? [], locale),
    [data, deferredSearch, result, locale],
  );
  useEffect(() => {
    if (!result || result.error || !search.trim()) return;
    const timer = window.setTimeout(() => {
      trackCatalogSearched({
        surface: 'browse',
        query: search,
        resultCount: results.length + series.length,
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [search, result, results.length, series.length]);
  const { view, setView, remember } = useBrowseReturn(
    { search, count: 24 },
    t('搜索结果'),
    !!result,
    search,
  );
  const missing =
    !results.length && !series.length
      ? result?.rows.filter((w) => !w.scores.length).slice(0, 5)
      : undefined;
  const limit = view.search === search ? view.count : 24;
  return (
    <section
      onClickCapture={remember}
      className="browse-results"
      data-query={search}
      aria-busy={!result}
    >
      <header className="browse-hero">
        <div>
          <div className="kicker">
            <i className="press-dot" />
            {t('谱林')}
            <span />
            {t('搜索')}
          </div>
          <h1>{t('“{0}”的搜索结果', search)}</h1>
          {result && !result.error && (
            <p>
              {t(
                '{0} 首可听 · {1} 个作品集 · {2} 位作曲家',
                results.length.toLocaleString(locale),
                series.length.toLocaleString(locale),
                composers.length.toLocaleString(locale),
              )}
            </p>
          )}
        </div>
        {clearSearch && (
          <div className="browse-hero-actions">
            <Button variant="outline" className="rounded-full" onClick={clearSearch}>
              <X aria-hidden />
              {t('清除搜索')}
            </Button>
          </div>
        )}
      </header>
      {composers.length > 0 && (
        <section>
          <Heading>{chinese ? t('作曲家') : t('作曲家目录')}</Heading>
          <div className="browse-people">
            {composers.map((c) => (
              <Button key={c} asChild variant="secondary">
                <a href={composerHref(c)}>
                  {composerName(c)}
                  <ChevronRight aria-hidden />
                </a>
              </Button>
            ))}
          </div>
        </section>
      )}
      {!!series.length && (
        <section>
          <Heading>{t('作品集')}</Heading>
          <div className="browse-rows browse-grid">
            {series.map((album) => (
              <AlbumRow key={album.id} album={album} openScore={openScore} />
            ))}
          </div>
        </section>
      )}
      {!result && <LoadingStatus>{t('正在查找作品…')}</LoadingStatus>}
      {result?.error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{t('作品目录加载失败。')}</AlertDescription>
          <AlertActions>
            <Button variant="outline" size="sm" onClick={restart}>
              {t('重试')}
            </Button>
          </AlertActions>
        </Alert>
      )}
      {result && !results.length && !series.length && (
        <Alert variant="info" role="status" className="set-notice">
          <AlertDescription>{t('暂无匹配的可听曲目')}</AlertDescription>
        </Alert>
      )}
      {!!missing?.length && (
        <section className="browse-missing">
          <Heading href="/works" label={t('完整目录')}>
            {t('待补谱')}
          </Heading>
          {missing.map((w) => (
            <a className="browse-row" href={'/works/' + w.id} id={'missing-' + w.id} key={w.id}>
              <span className="browse-title">
                <span>
                  <strong>{chinese && w.cn ? localizeCatalogText(w.cn, locale) : w.title}</strong>
                  <small>
                    {[chinese && w.zh ? localizeCatalogText(w.zh, locale) : w.author, w.opus]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
              </span>
              <ChevronRight size={18} aria-hidden />
            </a>
          ))}
        </section>
      )}
      {!!results.length && (
        <section>
          <Heading>{t('曲目列表')}</Heading>
          <div className="browse-rows browse-grid">
            {results.slice(0, limit).map((p) => (
              <PieceRow key={p.id} piece={p} openScore={openScore} />
            ))}
          </div>
          {results.length > limit && (
            <Button variant="outline" onClick={() => setView({ search, count: limit + 24 })}>
              {t('加载更多')}
            </Button>
          )}
        </section>
      )}
      <Tools />
    </section>
  );
}

function Drop({
  value,
  label,
  options,
  change,
}: {
  value: string;
  label: string;
  options: [string, string][];
  change: (value: string) => void;
}) {
  return (
    <Select aria-label={label} value={value} onValueChange={change}>
      <SelectOption value="">{label}</SelectOption>
      {options.map(([id, text]) => (
        <SelectOption key={id} value={id}>
          {text}
        </SelectOption>
      ))}
    </Select>
  );
}

const batch = 24;
function Browser({
  data,
  pathname,
  openScore,
}: {
  data: Catalogue;
  pathname: string;
  openScore: OpenScore;
}) {
  const sub = browseSubpath(pathname) ?? '';
  const [path, id] = sub ? sub.split('/') : [];
  const genre = path === 'genre' && Object.hasOwn(genres, id) ? id : '';
  const period = path === 'period' && Object.hasOwn(eras, id) ? id : '';
  const sets = path === 'sets';
  const home = !path;
  const title = genre
    ? t(genres[genre])
    : period
      ? t(eras[period])
      : sets
        ? t('整套听')
        : path === 'themes'
          ? t('跟着谱听')
          : path === 'genres'
            ? t('按体裁')
            : path === 'periods'
              ? t('按时期')
              : home
                ? t('曲库')
                : t('全部曲目');
  const { view, setView, remember } = useBrowseReturn(
    { artist: '', genre, period, count: batch, order: '', filters: !genre },
    title,
    true,
    '',
  );
  const { artist, order, count } = view;
  const { pieces, index } = data;
  const locale = useLocale();
  const update = (changes: Partial<typeof view>) => setView({ ...view, count: batch, ...changes });
  const available = useMemo(
    () =>
      pieces.filter(
        (p) =>
          (!view.genre || p.genres.includes(view.genre)) &&
          (!view.period || p.periods.includes(view.period)),
      ),
    [pieces, view.genre, view.period],
  );
  const composers = useMemo(() => {
    void locale;
    const setAlbums = sets ? new Set(data.sets) : undefined;
    return [
      ...new Set(
        available
          .filter((p) => !setAlbums || (p.album && setAlbums.has(p.album)))
          .map((p) => p.composer),
      ),
    ].sort((a, b) => composerName(a).localeCompare(composerName(b)));
  }, [available, data.sets, sets, locale]);
  const collator = useMemo(() => new Intl.Collator(locale, { numeric: true }), [locale]);
  const matches = useMemo(() => {
    void locale;
    const list = inCycleOrder(
      available.filter((p) => !artist || p.composer === artist),
      view.genre,
    );
    if (order)
      list.sort((a, b) =>
        order === 'name'
          ? collator.compare(a.name, b.name)
          : collator.compare(composerName(a.composer), composerName(b.composer)),
      );
    return list;
  }, [available, artist, view.genre, order, collator, locale]);
  const lead = genre && !artist && !view.period && !order ? leads[genre] : undefined;
  const first = useMemo(() => lead && matches.find((p) => p.id === lead[0]), [lead, matches]);
  const related = useMemo(
    () =>
      cycles
        .filter(([, g]) => g === genre)
        .map(([key]) => index.cycles.get(key))
        .filter((a): a is Album => !!a && (!artist || a.composer === artist) && !view.period),
    [genre, index.cycles, artist, view.period],
  );
  const others = useMemo(() => {
    const list = matches.filter((p) => p !== first);
    // Introduce other composers before the rest of a long cycle on genre pages.
    if (first)
      list.sort(
        (a, b) => Number(a.composer === first.composer) - Number(b.composer === first.composer),
      );
    return list;
  }, [matches, first]);
  const complete = useMemo(
    () =>
      sets
        ? data.sets.filter(
            (a) =>
              (!artist || a.composer === artist) &&
              a.tracks.some((track) => {
                const p = data.byScore.get(track.scores[0][0]);
                return (
                  p &&
                  (!view.genre || p.genres.includes(view.genre)) &&
                  (!view.period || p.periods.includes(view.period))
                );
              }),
          )
        : [],
    [sets, data.sets, data.byScore, artist, view.genre, view.period],
  );
  const list = sets ? complete : others;
  const playlistPieces = useMemo(() => (first ? [first, ...others] : others), [first, others]);
  const playlistLabel =
    [
      artist ? composerName(artist) : '',
      view.genre ? t(genres[view.genre]) : '',
      view.period ? t(eras[view.period]) : '',
    ]
      .filter(Boolean)
      .join(' · ') || title;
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
  const more = list.length > count && (
    <Button
      className="browse-more"
      variant="outline"
      onClick={() => setView({ ...view, count: count + batch })}
    >
      {t('加载更多')} · {list.length - count}
    </Button>
  );
  const series = (items: Album[]) => (
    <div className={'browse-rows browse-grid' + (items.length === 1 ? ' browse-grid-single' : '')}>
      {items.map((album) => (
        <AlbumRow key={album.id} album={album} openScore={openScore} />
      ))}
    </div>
  );
  const filters = (
    <div className="browse-filters" id="browse-filters">
      {!genre && (
        <Drop
          value={view.genre}
          label={t('全部体裁')}
          change={(genre) => {
            if (genre) trackCatalogFilter({ dimension: 'genre', value: genre });
            update({ genre, artist: '' });
          }}
          options={Object.entries(genres).map(([k, v]) => [k, t(v)])}
        />
      )}
      {!period && (
        <Drop
          value={view.period}
          label={t('全部时期')}
          change={(period) => {
            if (period) trackCatalogFilter({ dimension: 'period', value: period });
            update({ period, artist: '' });
          }}
          options={Object.entries(eras).map(([k, v]) => [k, t(v)])}
        />
      )}
      <Drop
        value={artist}
        label={t('全部作曲家')}
        change={(artist) => {
          if (artist) trackCatalogFilter({ dimension: 'composer', value: artist });
          update({ artist });
        }}
        options={composers.map((c) => [c, composerName(c)])}
      />
      {!sets && (
        <Drop
          value={order}
          label={t('推荐顺序')}
          change={(order) => update({ order })}
          options={[
            ['name', t('按曲名')],
            ['composer', t('按作曲家')],
          ]}
        />
      )}
    </div>
  );
  return (
    <div onClickCapture={remember}>
      {!home && (
        <>
          <BrowseBack />
          <h1>{title}</h1>
        </>
      )}
      {home ? (
        <Home data={data} openScore={openScore} />
      ) : path === 'genres' ? (
        <Genres data={data} />
      ) : path === 'periods' ? (
        <Eras data={data} />
      ) : path === 'themes' ? (
        <Themes data={data} openScore={openScore} />
      ) : sets ? (
        <>
          {series(cycles.flatMap(([key]) => index.cycles.get(key) ?? []))}
          <Heading href="/albums" label={t('全部作品集')}>
            {t('完整收录')}{' '}
            <small role="status" aria-live="polite" aria-atomic="true">
              {complete.length}
            </small>
          </Heading>
          {filters}
          {series(complete.slice(0, count))}
          {more}
          <LiveStatus
            as="p"
            srOnly={complete.length > 0}
            className={!complete.length ? 'set-notice' : undefined}
          >
            {!complete.length ? t('暂无匹配作品集') : ''}
          </LiveStatus>
        </>
      ) : (
        <>
          {first && lead && <Lead piece={first} note={t(lead[1])} openScore={openScore} />}
          {!!related.length && (
            <section>
              <Heading href="/browse/sets">{t('整套听')}</Heading>
              {series(related)}
            </section>
          )}
          <section>
            <div className="browse-heading">
              <h2>
                {first ? t('更多{0}', title) : t('曲目列表')}{' '}
                <small role="status" aria-live="polite" aria-atomic="true">
                  {others.length}
                </small>
              </h2>
              <div className="browse-list-actions">
                {playlistPieces.length > 1 && (
                  <>
                    <Button size="sm" onClick={playShuffled}>
                      <Shuffle aria-hidden />
                      {t('随机连播')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={playOrdered}>
                      <Play fill="currentColor" aria-hidden />
                      {t('顺序连播')}
                    </Button>
                  </>
                )}
                {genre && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-expanded={view.filters}
                    aria-controls="browse-filters"
                    onClick={() => setView({ ...view, filters: !view.filters })}
                  >
                    {view.filters ? t('收起筛选') : t('筛选')}
                    <ChevronRight aria-hidden />
                  </Button>
                )}
              </div>
            </div>
            {view.filters && filters}
            <div className="browse-rows browse-grid">
              {others.slice(0, count).map((p) => (
                <PieceRow
                  key={p.id}
                  piece={p}
                  openScore={openScore}
                  playlist={{ list: playlistPieces, title: playlistLabel, href: playlistHref }}
                />
              ))}
            </div>
            <LiveStatus
              as="p"
              srOnly={others.length > 0}
              className={!others.length ? 'set-notice' : undefined}
            >
              {!others.length ? t('暂无匹配的可听曲目') : ''}
            </LiveStatus>
            {more}
          </section>
          <Tools />
        </>
      )}
    </div>
  );
}

export default function Browse({ pathname, search, clearSearch, openScore }: Props) {
  const locale = useLocale();
  const { index, failed, retry } = useAlbumIndex();
  const data = useMemo(() => index && piecesFor(index, locale), [index, locale]);
  if (failed)
    return (
      <Alert variant="destructive" className="set-notice">
        <AlertCircle aria-hidden />
        <AlertDescription>{t('作品集加载失败。')}</AlertDescription>
        <AlertActions>
          <Button variant="outline" size="sm" onClick={retry}>
            {t('重试')}
          </Button>
        </AlertActions>
      </Alert>
    );
  if (!data) return <LoadingStatus className="set-notice">{t('正在打开曲库…')}</LoadingStatus>;
  return (
    <section className="set-browser browse" aria-label={t('曲库')}>
      {search ? (
        <SearchResults
          data={data}
          search={search}
          clearSearch={clearSearch}
          openScore={openScore}
        />
      ) : (
        <Browser data={data} pathname={pathname} openScore={openScore} />
      )}
    </section>
  );
}
