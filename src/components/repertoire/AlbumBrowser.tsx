import { albumPart, genres, trackGenres } from './browseIndex';
import { AlbumPage, Count } from './AlbumPage';
import { BrowseBack } from './browseReturn';
import { albumOrigin, returnToComposer } from './composerReturn';
import { formatAlbumsUrl, parseAlbumsQuery } from './catalogQuery';
import { useListReturn } from './useListReturn';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, ChevronRight, X } from 'lucide-react';
import { composerName } from '../../engine/presets';
import { replaceUrl } from '../../navigation';
import type { AlbumPlayback } from '../../store/useScoreStore';
import { t, useLocale } from '../../i18n';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { LoadingStatus } from '../ui/loading-status';
import { Select, SelectOption } from '../ui/select';
import { Jacket } from '../records/Artwork';
import { albumArt, albumHref, albumTitle, matchAlbums, useAlbumIndex } from './albumIndex';
import './albums.css';

interface Props {
  id: string;
  search: string;
  routeUrl?: string;
  changeSearch: (term: string) => void;
  preview: boolean;
  openScore: (id: string, play: boolean, playback?: AlbumPlayback) => void;
}
const pageSize = 20;

export default function AlbumBrowser({
  id,
  search,
  routeUrl,
  changeSearch,
  preview,
  openScore,
}: Props) {
  const locale = useLocale();
  const { index, failed, retry } = useAlbumIndex();
  const isList = !preview && !id;
  const initial = useRef<ReturnType<typeof parseAlbumsQuery> | null>(null);
  if (!initial.current)
    initial.current = isList
      ? parseAlbumsQuery(location.search)
      : { genre: '', artist: '', offset: 0, search: '' };
  const [genre, setGenre] = useState(initial.current.genre);
  const [artist, setArtist] = useState(initial.current.artist);
  const [position, setPosition] = useState(() => ({
    key: JSON.stringify([initial.current!.artist, initial.current!.genre, search]),
    offset: initial.current!.offset,
  }));
  const syncedSearch = useRef<string | null>(isList ? location.search : null);

  if (!isList) {
    syncedSearch.current = null;
  } else if (location.pathname === '/albums' && syncedSearch.current !== location.search) {
    const parsed = parseAlbumsQuery(location.search);
    syncedSearch.current = location.search;
    setGenre(parsed.genre);
    setArtist(parsed.artist);
    setPosition({
      key: JSON.stringify([parsed.artist, parsed.genre, search]),
      offset: parsed.offset,
    });
  }

  const key = JSON.stringify([artist, genre, search]);
  const rawOffset = position.key === key && !preview ? position.offset : 0;
  const matches = useMemo(
    () =>
      index
        ? matchAlbums(index, search, artist).filter(
            (a) => !genre || a.tracks.some((tr) => trackGenres(a, tr).includes(genre)),
          )
        : [],
    [index, search, artist, genre],
  );
  const offset = index && rawOffset >= matches.length ? 0 : rawOffset;
  const composers = useMemo(
    () =>
      index
        ? [...index.composers].sort(([a], [b]) =>
            composerName(a).localeCompare(composerName(b), locale),
          )
        : [],
    [index, locale],
  );
  const remember = useListReturn(!!id, Boolean(index));

  useEffect(() => {
    if (!isList || !index) return;
    if (artist && !index.composers.has(artist)) {
      setArtist('');
      setPosition({ key: '', offset: 0 });
    }
  }, [isList, index, artist]);

  useEffect(() => {
    if (!isList || location.pathname !== '/albums') return;
    const nextUrl = formatAlbumsUrl({ genre, artist, offset, search });
    const qIndex = nextUrl.indexOf('?');
    syncedSearch.current = qIndex < 0 ? '' : nextUrl.slice(qIndex);
    replaceUrl(nextUrl);
  }, [isList, genre, artist, offset, search]);
  function move(delta: number) {
    setPosition({ key, offset: offset + delta });
    window.scrollTo(0, 0);
  }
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
  if (!index)
    return preview ? null : (
      <LoadingStatus className="set-notice">{t('正在打开曲库…')}</LoadingStatus>
    );
  if (id) {
    const album = index.byId.get(id);
    const origin = albumOrigin(id);
    const stableUrl = routeUrl ?? location.pathname + location.search;
    const qIndex = stableUrl.indexOf('?');
    const stableSearch = qIndex < 0 ? '' : stableUrl.slice(qIndex);
    return (
      <section className="set-browser">
        {origin ? (
          <Button asChild variant="ghost">
            <a href={origin.href} className="set-back" onClick={returnToComposer}>
              <ArrowLeft aria-hidden />
              {t('返回{0}主页', composerName(origin.composer))}
            </a>
          </Button>
        ) : (
          <BrowseBack fallback="/albums" label="返回作品集" />
        )}
        {album ? (
          <AlbumPage
            key={stableUrl}
            album={album}
            openScore={openScore}
            part={albumPart(album, id, new URLSearchParams(stableSearch))}
          />
        ) : (
          <Alert variant="info" role="status" className="set-notice">
            <AlertDescription>{t('找不到这个作品集。')}</AlertDescription>
          </Alert>
        )}
      </section>
    );
  }
  if (preview && !matches.length) return null;
  const Heading = preview ? 'h2' : 'h1';
  return (
    <section
      aria-label={t('作品集与专辑')}
      className={'set-browser' + (preview ? ' set-preview' : '')}
    >
      {!preview && <BrowseBack />}
      <div className="set-top">
        <div>
          {!preview && (
            <div className="kicker">
              <i className="press-dot" />
              {t('谱林')}
              <span />
              {t('作品集')}
            </div>
          )}
          <Heading>
            {t('作品集与专辑')} <small aria-live="polite">{matches.length}</small>
          </Heading>
        </div>
        {preview ? (
          <Button variant="ghost" asChild>
            <a href="/albums">
              {t('查看全部作品集')}
              <ArrowRight />
            </a>
          </Button>
        ) : (
          <div className="set-filters">
            {(artist || genre || search) && (
              <Button
                variant="ghost"
                onClick={() => {
                  setArtist('');
                  setGenre('');
                  changeSearch('');
                  setPosition({ key: '', offset: 0 });
                }}
              >
                <X aria-hidden />
                {t('清除筛选')}
              </Button>
            )}
            <Select aria-label={t('体裁')} value={genre} onValueChange={setGenre}>
              <SelectOption value="">{t('全部体裁')}</SelectOption>
              {Object.entries(genres).map(([key, label]) => (
                <SelectOption key={key} value={key}>
                  {t(label)}
                </SelectOption>
              ))}
            </Select>
            <Select aria-label={t('作曲家')} value={artist} onValueChange={setArtist}>
              <SelectOption value="">{t('全部作曲家')}</SelectOption>
              {composers.map(([name, n]) => (
                <SelectOption key={name} value={name}>
                  {composerName(name)} ({n})
                </SelectOption>
              ))}
            </Select>
          </div>
        )}
      </div>
      {!matches.length && (
        <Alert variant="info" role="status" className="set-notice">
          <AlertDescription>{t('暂无匹配作品集')}</AlertDescription>
        </Alert>
      )}
      <div className="set-grid" data-query={search}>
        {matches.slice(offset, offset + (preview ? 3 : pageSize)).map((album) => (
          <a
            id={'set-' + album.id}
            className="set-card"
            key={album.id}
            href={albumHref(album)}
            onClick={remember}
          >
            <Jacket {...albumArt(album)} />
            <div>
              <strong>{albumTitle(album, locale)}</strong>
              <small>
                {composerName(album.composer)} · <Count album={album} />
              </small>
            </div>
            {preview && <ChevronRight aria-hidden />}
          </a>
        ))}
      </div>
      {!preview && matches.length > pageSize && (
        <div className="set-pages">
          <Button variant="outline" disabled={!offset} onClick={() => move(-pageSize)}>
            <ArrowLeft />
            {t('上一页')}
          </Button>
          <span>
            {offset + 1}–{Math.min(matches.length, offset + pageSize)} / {matches.length}
          </span>
          <Button
            variant="outline"
            disabled={offset + pageSize >= matches.length}
            onClick={() => move(pageSize)}
          >
            {t('下一页')}
            <ArrowRight />
          </Button>
        </div>
      )}
    </section>
  );
}
