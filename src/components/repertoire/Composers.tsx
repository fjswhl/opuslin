import { genres, inCycleOrder, trackGenres } from './browseIndex';
import { BrowseBack } from './browseReturn';
import { useComposerAlbums } from './composerReturn';
import { formatComposersUrl, parseComposersQuery, type ComposerOrder } from './catalogQuery';
import { useListReturn } from './useListReturn';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Disc3,
  Play,
  Search,
  Shuffle,
} from 'lucide-react';
import { label, useScores, type ComposerCatalogue } from '../../engine/presets';
import { buildOrderedPlaylist, buildShuffledPlaylist } from '../../engine/playlist';
import type { OpenScore } from './types';
import { isChineseLocale, t, useLocale, type MessageKey } from '../../i18n';
import { composerHref, replaceUrl } from '../../navigation';
import { buildBreadcrumbLd, CANONICAL_ORIGIN, usePageSeo } from '../../lib/seo';
import { Jacket } from '../records/Artwork';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { LoadingStatus } from '../ui/loading-status';
import { Select, SelectOption } from '../ui/select';
import {
  albumArt,
  albumHref,
  albumSize,
  albumTitle,
  albumSearchTerms,
  searchable,
  searchTerms,
  trackTitle,
  useAlbumIndex,
  type Album,
} from './albumIndex';
import { canonicalComposer, catalogueAuthor, composerNames } from './composerNames';
import { editionSearchNames, matchSong } from '../../../catalog/search';
import './albums.css';
import './composers.css';

const Repertoire = lazy(() => import('./Repertoire'));

interface Props {
  id: string;
  catalogue: ComposerCatalogue;
  search: string;
  preview: boolean;
  openScore: OpenScore;
}
interface Piece {
  id: string;
  name: string;
  album?: Album;
  searchable: string;
  genres?: string[];
}
type Bookshelf = Map<string, Album[]>;

function Directory({
  shelves,
  search,
  preview,
  selected,
  catalogue,
}: {
  shelves: Bookshelf;
  search: string;
  preview: boolean;
  selected: string;
  catalogue: ComposerCatalogue;
}) {
  const locale = useLocale();
  const chinese = isChineseLocale(locale);
  const isList = !preview && !selected;
  const initial = useRef<ReturnType<typeof parseComposersQuery> | null>(null);
  if (!initial.current)
    initial.current = isList
      ? parseComposersQuery(location.search)
      : { order: 'size', count: 24, search: '' };
  const [order, sort] = useState<ComposerOrder>(initial.current.order);
  const [page, show] = useState(() => ({
    key: initial.current!.order + '/' + search,
    count: initial.current!.count,
  }));
  const syncedSearch = useRef<string | null>(isList ? location.search : null);

  if (!isList) {
    syncedSearch.current = null;
  } else if (location.pathname === '/composers' && syncedSearch.current !== location.search) {
    const parsed = parseComposersQuery(location.search);
    syncedSearch.current = location.search;
    sort(parsed.order);
    show({ key: parsed.order + '/' + search, count: parsed.count });
  }

  const key = order + '/' + search;
  const limit = preview ? 3 : page.key === key ? page.count : 24;
  const rows = useMemo(() => {
    if (selected) return [];
    // The live catalogue also includes scores released outside a collection.
    const counts = new Map(catalogue.items.map((c) => [canonicalComposer(c.composer), c.pieces]));
    const ids = new Set([...shelves.keys(), ...counts.keys()]);
    const terms = searchTerms(search);
    const data = [...ids].flatMap((id) => {
      const { full, localized, aliases, short } = composerNames(id, locale);
      const names = searchTerms([id, full, ...aliases, short].join(' '));
      if (!terms.every((word) => names.some((part) => part.startsWith(word)))) return [];
      const albums = shelves.get(id);
      const count = albums ? albums.reduce((n, a) => n + albumSize(a), 0) : counts.get(id)!;
      return [{ id, name: localized || short, full, count, cover: albums?.[0] }];
    });
    const collate = new Intl.Collator(locale, { sensitivity: 'base' });
    return data.sort(
      (a, b) => (order === 'size' && b.count - a.count) || collate.compare(a.name, b.name),
    );
  }, [selected, shelves, catalogue.items, search, order, locale]);
  const remember = useListReturn(!!selected, rows.length > 0);
  useEffect(() => {
    if (!isList || location.pathname !== '/composers') return;
    const nextUrl = formatComposersUrl({ order, count: limit, search });
    const qIndex = nextUrl.indexOf('?');
    syncedSearch.current = qIndex < 0 ? '' : nextUrl.slice(qIndex);
    replaceUrl(nextUrl);
  }, [isList, order, limit, search]);
  if (selected || (preview && !rows.length)) return null;
  const Heading = preview ? 'h2' : 'h1';
  return (
    <section className={'set-browser composer-directory' + (preview ? ' set-preview' : '')}>
      <div className="set-top">
        <div>
          {!preview && (
            <div className="kicker">
              <i className="press-dot" />
              OPUSLIN
              <span />
              COMPOSERS
            </div>
          )}
          <Heading>
            {chinese ? t('作曲家') : t('作曲家目录')}{' '}
            <small aria-live="polite">{rows.length}</small>
          </Heading>
        </div>
        {preview ? (
          <Button asChild variant="ghost">
            <a href="/composers">
              {t('全部作曲家')}
              <ArrowRight />
            </a>
          </Button>
        ) : (
          <Select
            aria-label={t('作曲家排序')}
            value={order}
            onValueChange={(v) => sort(v === 'name' ? 'name' : 'size')}
          >
            <SelectOption value="size">{t('按收录曲数')}</SelectOption>
            <SelectOption value="name">{t('按姓名')}</SelectOption>
          </Select>
        )}
      </div>
      <div className="composer-grid">
        {rows.slice(0, limit).map(({ id, name, full, cover, count }) => (
          <a
            key={id}
            id={'composer-' + id}
            href={composerHref(id)}
            className="composer-card"
            onClick={remember}
          >
            <span className="composer-thumb">
              <Jacket {...(cover ? albumArt(cover) : { title: full, subtitle: 'Opuslin' })} />
            </span>
            <span>
              <strong>{name}</strong>
              {name !== full && <em>{full}</em>}
              <small>{t('{0} 首可听', count)}</small>
            </span>
            <ChevronRight size={16} aria-hidden />
          </a>
        ))}
      </div>
      {!preview && rows.length > limit && (
        <Button
          variant="outline"
          className="composer-more"
          onClick={() => show({ key, count: limit + 24 })}
        >
          {t('更多作曲家')}
        </Button>
      )}
      {!preview && !rows.length && !catalogue.loading && !catalogue.error && (
        <Alert variant="info" role="status" className="set-notice">
          <AlertDescription>{t('暂无匹配作曲家')}</AlertDescription>
        </Alert>
      )}
      {!preview && catalogue.error && (
        <Button variant="ghost" onClick={catalogue.more}>
          {t('重试')}
        </Button>
      )}
    </section>
  );
}

function ComposerPage({
  id,
  albums,
  tracks,
  openScore,
  more,
}: {
  id: string;
  albums: Album[];
  tracks: Piece[];
  openScore: Props['openScore'];
  more?: () => void;
}) {
  const locale = useLocale();
  const chinese = isChineseLocale(locale);
  const { localized, full } = composerNames(id, locale);
  const author = catalogueAuthor(id);
  const [catalogue, view] = useState(false);
  const {
    albumLimit,
    expand,
    trackLimit,
    extend,
    query,
    search,
    genre,
    setGenre,
    shelf,
    openAlbum,
  } = useComposerAlbums(id);
  const terms = albumSearchTerms(query);
  const song = matchSong(query);
  const availableGenres = new Set(tracks.flatMap((track) => track.genres ?? []));
  const series = albums.find((album) => album.cycle)?.cycle;
  const matches = inCycleOrder(
    tracks.filter(
      (track) =>
        (!genre || track.genres?.includes(genre)) &&
        (song?.(track.id) ?? terms.every((word) => track.searchable.includes(word))),
    ),
    genre,
  );
  const name = localized || full;
  const canonicalPath = composerHref(id);
  usePageSeo(
    location.pathname,
    {
      title: chinese
        ? `${name}${name !== full ? ` (${full})` : ''} · 钢琴作品与免费乐谱 | Opuslin`
        : `${name} · Piano Scores & Recordings | Opuslin`,
      description: chinese
        ? `在 Opuslin 谱林免费聆听${name}的 ${tracks.length} 首钢琴作品${albums.length ? `（${albums.length} 套作品集）` : ''}，支持实时跟谱与和声显示。`
        : `Listen to ${tracks.length} playable piano pieces${albums.length ? ` across ${albums.length} albums` : ''} by ${full} free on Opuslin with synchronized scores.`,
      canonicalPath,
      ogType: 'profile',
      ...(tracks.length === 0 ? { robots: 'noindex, follow' } : {}),
      ldJson: tracks.length
        ? {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'ProfilePage',
                url: CANONICAL_ORIGIN + canonicalPath,
                name,
                mainEntity: {
                  '@type': 'Person',
                  name: full,
                  ...(name !== full ? { alternateName: name } : {}),
                  jobTitle: 'Composer',
                  url: CANONICAL_ORIGIN + canonicalPath,
                },
              },
              buildBreadcrumbLd([
                ['Opuslin', '/'],
                [t('作曲家'), '/composers'],
                [name, canonicalPath],
              ]),
            ],
          }
        : null,
    },
    `${id}:${locale}:${tracks.length}:${albums.length}`,
  );
  const showWorks = !!author && (catalogue || !tracks.length);
  const activePool = matches.length ? matches : tracks;
  const playlistLabel =
    genre && Object.hasOwn(genres, genre) ? `${name} · ${t(genres[genre])}` : name;
  function playComposerShuffled() {
    if (activePool.length <= 1) {
      if (activePool[0]) openScore(activePool[0].id, true);
      return;
    }
    const built = buildShuffledPlaylist(
      activePool.map((track) => ({
        id: track.id,
        title: track.name,
        subtitle: track.album ? albumTitle(track.album, locale) : name,
        composer: id,
      })),
      {
        title: playlistLabel,
        href: composerHref(id),
        maxSize: 80,
        diversifyComposers: false,
      },
    );
    if (built) openScore(built.startId, true, built);
  }
  function playComposerTrack(trackId: string) {
    if (matches.length <= 1) {
      openScore(trackId, true);
      return;
    }
    const built = buildOrderedPlaylist(
      matches.map((track) => ({
        id: track.id,
        title: track.name,
        subtitle: track.album ? albumTitle(track.album, locale) : name,
        composer: id,
      })),
      {
        title: playlistLabel,
        href: composerHref(id),
        maxSize: 100,
        startId: trackId,
      },
    );
    if (built) openScore(built.startId, true, { ...built, mode: undefined });
    else openScore(trackId, true);
  }
  return (
    <article className="composer-page">
      <header className="composer-hero">
        <div className="composer-intro">
          <div className="kicker">
            <i className="press-dot" />
            OPUSLIN
            <span />
            COMPOSER
          </div>
          <h1>{name}</h1>
          {name !== full && <p lang="en">{full}</p>}
          {!!tracks.length && (
            <div className="composer-stats">
              <Disc3 size={16} aria-hidden />
              {t('{0} 首可听', tracks.length)}
              {!!albums.length && (
                <> · {albums.length === 1 ? t('1 个作品集') : t('{0} 个作品集', albums.length)}</>
              )}
            </div>
          )}
          {!!tracks.length && (
            <div className="set-actions">
              <Button onClick={playComposerShuffled}>
                {activePool.length > 1 ? (
                  <Shuffle aria-hidden />
                ) : (
                  <Play fill="currentColor" aria-hidden />
                )}
                {activePool.length > 1 ? t('随机连播') : t('播放')}
              </Button>
              {author && (
                <Button variant="outline" aria-pressed={catalogue} onClick={() => view(!catalogue)}>
                  <BookOpen aria-hidden />
                  {catalogue ? t('返回曲目') : t('作品目录')}
                </Button>
              )}
            </div>
          )}
        </div>
        {!!albums.length && (
          <div className="composer-covers" aria-hidden>
            {albums.slice(0, 3).map((a) => (
              <Jacket key={a.id} {...albumArt(a)} />
            ))}
          </div>
        )}
      </header>
      {showWorks ? (
        <Suspense fallback={<LoadingStatus>{t('正在查找作品…')}</LoadingStatus>}>
          <Repertoire
            author={author}
            id={0}
            search=""
            changeSearch={() => {}}
            openScore={openScore}
            preview={false}
          />
        </Suspense>
      ) : (
        <>
          {!!albums.length && (
            <section className="composer-albums" data-expanded={albumLimit > 5}>
              <div className="composer-heading">
                <h2>{chinese ? t('作品集') : t('作品集与专辑')}</h2>
                {series && (
                  <Button variant="secondary" asChild>
                    <a
                      href={albumHref(series)}
                      id={'composer-set-' + series.id}
                      onClick={openAlbum}
                    >
                      {t(series.name as MessageKey)}
                      <ArrowRight aria-hidden />
                    </a>
                  </Button>
                )}
                {albums.length > albumLimit && (
                  <Button variant="ghost" onClick={() => expand(albumLimit + 10)}>
                    {t('更多作品集')}
                    <ArrowRight aria-hidden />
                  </Button>
                )}
              </div>
              <div className="set-grid" ref={shelf}>
                {albums.slice(0, albumLimit).map((a) => (
                  <a
                    className="set-card"
                    key={a.id}
                    id={'composer-album-' + a.id}
                    href={albumHref(a)}
                    onClick={openAlbum}
                  >
                    <Jacket {...albumArt(a)} />
                    <strong>{albumTitle(a, locale)}</strong>
                    <small>{t('{0} 首可听', albumSize(a))}</small>
                  </a>
                ))}
              </div>
            </section>
          )}
          <section className="composer-tracks">
            <div className="composer-heading">
              <h2>{t('曲目列表')}</h2>
              {availableGenres.size > 1 && (
                <Select
                  aria-label={t('体裁')}
                  value={genre}
                  onValueChange={(value) => {
                    setGenre(value);
                    extend(12);
                  }}
                >
                  <SelectOption value="">{t('全部体裁')}</SelectOption>
                  {Object.entries(genres)
                    .filter(([key]) => availableGenres.has(key))
                    .map(([key, label]) => (
                      <SelectOption key={key} value={key}>
                        {t(label)}
                      </SelectOption>
                    ))}
                </Select>
              )}
              {tracks.length > 12 && (
                <div className="composer-search">
                  <Search size={16} aria-hidden />
                  <Input
                    type="search"
                    aria-label={t('查找这位作曲家的曲目')}
                    placeholder={t('查找这位作曲家的曲目')}
                    value={query}
                    onChange={(e) => {
                      search(e.target.value);
                      extend(12);
                    }}
                  />
                </div>
              )}
            </div>
            {matches.slice(0, trackLimit).map(({ id, name, album }, i) => (
              <div className="composer-track" key={id}>
                <span className="set-pos">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{name}</strong>
                  {album && (
                    <a id={'composer-track-' + id} href={albumHref(album)} onClick={openAlbum}>
                      {albumTitle(album, chinese)}
                    </a>
                  )}
                </div>
                <Button
                  className="set-play"
                  variant="secondary"
                  data-score={id}
                  aria-label={t('播放《{0}》', name)}
                  onClick={() => playComposerTrack(id)}
                >
                  <Play fill="currentColor" aria-hidden />
                  <span>{t('播放')}</span>
                </Button>
              </div>
            ))}
            {!matches.length && (
              <Alert variant="info" role="status" className="set-notice">
                <AlertDescription>{t('没有符合这些条件的曲谱。')}</AlertDescription>
              </Alert>
            )}
            {(matches.length > trackLimit || more) && (
              <Button
                variant="outline"
                className="composer-more"
                onClick={() => (matches.length > trackLimit ? extend(trackLimit + 24) : more?.())}
              >
                {t('更多曲目')}
              </Button>
            )}
          </section>
        </>
      )}
    </article>
  );
}

function Standalone({ id, openScore }: Pick<Props, 'id' | 'openScore'>) {
  const scores = useScores(id);
  if (scores.error)
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden />
        <AlertDescription>{t('作曲家加载失败。')}</AlertDescription>
        <AlertActions>
          <Button variant="outline" size="sm" onClick={scores.more}>
            {t('重试')}
          </Button>
        </AlertActions>
      </Alert>
    );
  if (!scores.items.length && scores.loading)
    return <LoadingStatus>{t('正在打开曲库…')}</LoadingStatus>;
  if (!scores.items.length && !catalogueAuthor(id))
    return (
      <Alert variant="info" role="status" className="set-notice">
        <AlertDescription>{t('找不到这位作曲家。')}</AlertDescription>
      </Alert>
    );
  const tracks = scores.items.map((score) => {
    const name = label(score, 'displayName') || label(score, 'name');
    return { id: score.id, name, searchable: searchable([name, score.name, score.nameEn]) };
  });
  return (
    <ComposerPage
      id={id}
      openScore={openScore}
      albums={[]}
      tracks={tracks}
      more={scores.next !== null ? scores.more : undefined}
    />
  );
}

function Profile({
  id,
  albums,
  openScore,
}: Pick<Props, 'id' | 'openScore'> & { albums?: Album[] }) {
  const locale = useLocale();
  if (!albums && !id.startsWith('@')) return <Standalone id={id} openScore={openScore} />;
  const tracks = (albums ?? []).flatMap((album) =>
    album.tracks.flatMap((track) => {
      if (!track.scores.length) return [];
      const name = trackTitle(track, locale);
      return [
        {
          id: track.scores[0][0],
          name,
          album,
          genres: trackGenres(album, track),
          searchable: searchable([
            track.name,
            track.en,
            album.name,
            album.en,
            ...track.scores.flatMap(editionSearchNames),
          ]),
        },
      ];
    }),
  );
  return <ComposerPage id={id} openScore={openScore} albums={albums ?? []} tracks={tracks} />;
}

export default function Composers({ id: requested, search, preview, openScore, catalogue }: Props) {
  const id = canonicalComposer(requested);
  const { index, failed, retry } = useAlbumIndex();
  const shelves = useMemo(() => {
    const rows: Bookshelf = new Map();
    for (const { album } of index?.entries ?? []) {
      const key = canonicalComposer(album.composer);
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key)!.push(album);
    }
    return rows;
  }, [index]);
  if (!index && !failed)
    return preview ? null : <LoadingStatus>{t('正在打开曲库…')}</LoadingStatus>;
  if (failed)
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden />
        <AlertDescription>{t('作品集加载失败。')}</AlertDescription>
        <AlertActions>
          <Button variant="outline" size="sm" onClick={retry}>
            {t('重试')}
          </Button>
        </AlertActions>
      </Alert>
    );
  return (
    <>
      <Directory
        shelves={shelves}
        search={search}
        preview={preview}
        selected={id}
        catalogue={catalogue}
      />
      {id && (
        <section className="set-browser composer-detail">
          {history.state?.browseOrigin ? (
            <BrowseBack />
          ) : (
            <Button variant="ghost" asChild>
              <a className="composer-back" href="/composers">
                <ArrowLeft />
                {t('返回作曲家目录')}
              </a>
            </Button>
          )}
          <Profile key={id} id={id} albums={shelves.get(id)} openScore={openScore} />
        </section>
      )}
    </>
  );
}
