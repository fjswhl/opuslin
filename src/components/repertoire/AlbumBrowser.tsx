import { albumPart, genres, trackGenres } from './browseIndex';
import { AlbumPage, Count } from './AlbumPage';
import { BrowseBack } from './browseReturn';
import { albumOrigin, returnToComposer } from './composerReturn';
import { useListReturn } from './useListReturn';
import { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, ChevronRight, X } from 'lucide-react';
import { composerName } from '../../engine/presets';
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
  changeSearch: (term: string) => void;
  preview: boolean;
  openScore: (id: string, play: boolean, playback?: AlbumPlayback) => void;
}
const pageSize = 20;

export default function AlbumBrowser({ id, search, changeSearch, preview, openScore }: Props) {
  const locale = useLocale();
  const { index, failed, retry } = useAlbumIndex();
  const [genre, setGenre] = useState('');
  const [artist, setArtist] = useState('');
  const [position, setPosition] = useState({ key: '', offset: 0 });
  const key = JSON.stringify([artist, genre, search]);
  const offset = position.key === key && !preview ? position.offset : 0;
  const matches = useMemo(
    () =>
      index
        ? matchAlbums(index, search, artist).filter(
            (a) => !genre || a.tracks.some((tr) => trackGenres(a, tr).includes(genre)),
          )
        : [],
    [index, search, artist, genre],
  );
  const composers = useMemo(
    () =>
      index
        ? [...index.composers].sort(([a], [b]) =>
            composerName(a).localeCompare(composerName(b), locale),
          )
        : [],
    [index, locale],
  );
  const remember = useListReturn(!!id);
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
            key={location.pathname + location.search}
            album={album}
            openScore={openScore}
            part={albumPart(album, id, new URLSearchParams(location.search))}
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
              OPUSLIN
              <span />
              ALBUMS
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
