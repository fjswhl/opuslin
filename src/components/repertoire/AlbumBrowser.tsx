import { StandLink } from '../music/StandLink';
import { albumOrigin, returnToComposer } from './composerReturn';
import { useListReturn } from './useListReturn';
import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Disc3, Play, X } from 'lucide-react';
import { composerName } from '../../engine/presets';
import { composerHref } from '../../navigation';
import type { AlbumPlayback } from '../../store/useScoreStore';
import { t, useLocale } from '../../i18n';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { Jacket } from '../records/Artwork';
import {
  albumArt, albumHref, albumSize, albumTitle, matchAlbums, scoreTitle, trackTitle, useAlbumIndex,
  type Album, type Edition,
} from './albumIndex';
import './albums.css';

interface Props {
  id: string;
  search: string;
  changeSearch: (term: string) => void;
  preview: boolean;
  openScore: (id: string, play: boolean, playback?: AlbumPlayback) => void;
}
const pageSize = 20;

function Count({album}: {album: Album}) {
  const available = albumSize(album);
  return album.tracked && available < album.tracks.length
    ? <span className="set-partial">{t('已收录 {0} / {1} 首', available, album.tracks.length)}</span>
    : <span>{t('{0} 首可听', available)}</span>;
}

function AlbumPage({ album, openScore }: { album: Album; openScore: Props['openScore'] }) {
  const chinese = useLocale() === 'zh-CN';
  const [versions, setVersions] = useState<Record<number,string>>({});
  const tracks = album.tracks.map((track, i) => ({
    ...track, selected: track.scores.find(s => s[0] === versions[i]) ?? track.scores.at(0),
  }));
  const playable = tracks.flatMap(track => track.selected ? [track.selected[0]] : []);
  const pages = new Set(tracks.map(track => track.page));
  const common = pages.size === 1 && tracks[0].page;
  const title = albumTitle(album, chinese);
  function play(score: Edition) {
    openScore(score[0], true, { albumId: album.id, ids: playable, continuous: false });
  }
  return <article className="set-detail">
    <header className="set-cover">
      <Jacket {...albumArt(album)}/>
      <div className="set-description">
        <div>
          <div className="set-artist"><a className="composer-link" href={composerHref(album.composer)}>
            {composerName(album.composer)}<ArrowRight size={15} aria-hidden/>
          </a></div>
          <h1>{title}</h1>
          {chinese && album.en && album.en !== title && <p lang="en">{album.en}</p>}
          <div className="set-count"><Disc3 size={16} aria-hidden/><Count album={album}/></div>
        </div>
        <div className="set-actions">
          <Button onClick={() => openScore(playable[0], true, {
            albumId: album.id, ids: playable, continuous: true,
            daCapo: album.daCapo && playable.length === tracks.length,
          })} disabled={!playable.length}>
            <Play fill="currentColor" aria-hidden/>{t(playable.length > 1 ? '顺序播放' : '播放')}
          </Button>
          {[...(album.whole ?? []), ...(album.excerpt ?? [])].map(score => (
            <div className="set-whole" key={score[0]}>
              <Button variant="outline" title={scoreTitle(score, chinese)} onClick={() => openScore(score[0], true)}>
                <Play aria-hidden/>{t(album.excerpt?.includes(score) ? '播放主题节选' : '播放全曲谱本')}
              </Button>
              <StandLink id={score[0]} name={scoreTitle(score, chinese)} />
            </div>
          ))}
          {album.cycle && <Button asChild variant="outline"><a href={albumHref(album.cycle)}>
            <Disc3 aria-hidden/>{chinese ? album.cycle.name : album.cycle.en}</a></Button>}
          {!!common && <Button asChild variant="outline"><a href={'#works/'+common}>
            <BookOpen aria-hidden/>{t('查看作品资料')}</a></Button>}
        </div>
      </div>
    </header>
    <h2>{t('曲目列表')}</h2>
    <ol className="set-tracks">
      {tracks.map((track, i) => {
        const {selected, scores, page} = track;
        const notice = selected && track.notices?.[selected[0]];
        const name = trackTitle(track, chinese);
        const extra = track.en && track.en !== name ? track.en : '';
        return <li key={scores[0]?.[0] ?? 'gap-'+page+'-'+i} className={!selected ? 'set-gap' : ''}>
          <span className="set-pos">{String(i+1).padStart(2,'0')}</span>
          <div className="set-name">
            <div>
              <strong>{name}</strong>
              {extra && <small>{extra}</small>}
              {notice && <small>
                {notice.join(' · ')}
                {notice[1].startsWith('CC BY-NC') && ' · ' + t('仅限非商业用途')}
              </small>}
            </div>
            {scores.length > 1 && selected &&
              <Select wrapperClassName="set-versions" aria-label={t('《{0}》的谱本', name)} value={selected[0]}
                onValueChange={id => setVersions(old => ({...old,[i]:id}))}>
                {scores.map(s => <SelectOption key={s[0]} value={s[0]}>{scoreTitle(s, chinese)}</SelectOption>)}
              </Select>}
          </div>
          <div className="set-controls">
            {page && !common && <Button asChild variant="ghost" size="icon"><a href={'#works/'+page}
              aria-label={t('查看《{0}》的作品资料', name)} title={t('查看作品资料')}><BookOpen aria-hidden/></a></Button>}
            {selected && <StandLink id={selected[0]} name={name} />}
            {selected
              ? <Button className="set-play" aria-label={t('播放《{0}》', name)} variant="secondary" onClick={() => play(selected)}>
                  <Play fill="currentColor" aria-hidden/><span>{t('播放')}</span>
                </Button>
              : <span className="set-partial">{t('待补谱')}</span>}
          </div>
        </li>;
      })}
    </ol>
  </article>;
}

export default function AlbumBrowser({id, search, changeSearch, preview, openScore}: Props) {
  const chinese = useLocale() === 'zh-CN';
  const {index, failed, retry} = useAlbumIndex();
  const [artist, setArtist] = useState('');
  const [position, setPosition] = useState({key:'',offset:0});
  const key = JSON.stringify([artist, search]);
  const offset = position.key === key && !preview ? position.offset : 0;
  const matches = useMemo(() => index ? matchAlbums(index,search,artist) : [], [index,search,artist]);
  const composers = useMemo(() => index ? [...index.composers].sort(([a],[b]) =>
    composerName(a).localeCompare(composerName(b), chinese ? 'zh-CN' : 'en')) : [], [index,chinese]);
  const remember = useListReturn(!!id);
  function move(delta: number) {
    setPosition({key, offset:offset+delta});
    window.scrollTo(0,0);
  }
  if (failed) return <div className="set-notice" role="alert">{t('作品集加载失败。')}
    <Button variant="outline" onClick={retry}>{t('重试')}</Button></div>;
  if (!index) return preview ? null : <p className="set-notice" role="status" aria-busy="true">{t('正在打开曲库…')}</p>;
  if (id) {
    const album = index.byId.get(id);
    const origin = albumOrigin(id);
    return <section className="set-browser">
      <Button asChild variant="ghost">
        <a href={origin?.href ?? '#albums'} className="set-back" onClick={origin ? returnToComposer : undefined}>
          <ArrowLeft aria-hidden/>{origin ? t('返回{0}主页', composerName(origin.composer)) : t('返回作品集')}
        </a>
      </Button>
      {album ? <AlbumPage key={id} album={album} openScore={openScore}/> :
        <p className="set-notice" role="status">{t('找不到这个作品集。')}</p>}
    </section>;
  }
  if (preview && !matches.length) return null;
  return <section aria-label={t('作品集与专辑')} className={'set-browser'+(preview?' set-preview':'')}>
    <div className="set-top">
      <div>
        {!preview && <div className="kicker"><i className="press-dot"/>OPUSLIN<span/>ALBUMS</div>}
        <h2>{t('作品集与专辑')} <small aria-live="polite">{matches.length}</small></h2>
      </div>
      {preview ? <Button variant="ghost" asChild><a href="#albums">{t('查看全部作品集')}<ArrowRight/></a></Button>
        : <div className="set-filters">
            {(artist || search) && <Button variant="ghost" onClick={() => {
              setArtist(''); changeSearch(''); setPosition({key:'',offset:0});
            }}><X aria-hidden/>{t('清除筛选')}</Button>}
            <Select aria-label={t('作曲家')} value={artist} onValueChange={setArtist}>
              <SelectOption value="">{t('全部作曲家')}</SelectOption>
              {composers.map(([name,n]) =>
                <SelectOption key={name} value={name}>{composerName(name)} ({n})</SelectOption>)}
            </Select>
          </div>}
    </div>
    {!matches.length && <p role="status" className="set-notice">{t('暂无匹配作品集')}</p>}
    <div className="set-grid" data-query={search}>
      {matches.slice(offset,offset+(preview ? 3 : pageSize)).map(album =>
        <a id={'set-'+album.id} className="set-card" key={album.id} href={albumHref(album)}
          onClick={remember}>
          <Jacket {...albumArt(album)}/>
          <div>
            <strong>{albumTitle(album, chinese)}</strong>
            <small>{composerName(album.composer)} · <Count album={album}/></small>
          </div>
          {preview && <ChevronRight aria-hidden/>}
        </a>)}
    </div>
    {!preview && matches.length > pageSize && <div className="set-pages">
      <Button variant="outline" disabled={!offset} onClick={() => move(-pageSize)}><ArrowLeft/>{t('上一页')}</Button>
      <span>{offset+1}–{Math.min(matches.length,offset+pageSize)} / {matches.length}</span>
      <Button variant="outline" disabled={offset+pageSize>=matches.length} onClick={() => move(pageSize)}>{t('下一页')}<ArrowRight/></Button>
    </div>}
  </section>;
}
