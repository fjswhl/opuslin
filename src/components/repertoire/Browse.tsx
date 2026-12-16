import { useMemo, type ReactNode } from 'react';
import { ArrowUpRight, BookOpen, ChevronRight, Headphones, Pause, Play } from 'lucide-react';
import { t, useLocale } from '../../i18n';
import { composerName } from '../../engine/presets';
import { composerHref } from '../../navigation';
import { albums, toggleRecord, useRecords } from '../../store/recordPlayer';
import type { AlbumPlayback } from '../../store/useScoreStore';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { Jacket } from '../records/Artwork';
import { AlbumCover } from './AlbumCover';
import { StandLink } from '../music/StandLink';
import { albumArt, albumHref, albumSize, albumTitle, useAlbumIndex, type Album } from './albumIndex';
import { cycles, eras, genres, inCycleOrder, leads, pieceHref, piecesFor, searchCatalogue, themes, type Catalogue, type Piece } from './browseIndex';
import { BrowseBack, useBrowseReturn } from './browseReturn';
import { useWorks } from './useWorks';
import './albums.css';
import './browse.css';

type OpenScore = (id: string, play: boolean, queue?: AlbumPlayback) => void;
interface Props {
  hash: string;
  search: string;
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

function AlbumRow({album, openScore}: {album: Album; openScore: OpenScore}) {
  const chinese = useLocale() === 'zh-CN';
  const title = composerName(album.composer) + ' · ' + albumTitle(album, chinese);
  const caption = album.id === 'chopin-nocturnes' ? t('从 Op. 9 到遗作') :
    album.id.endsWith('-sonatas') ? t('共 {0} 个乐章', album.tracks.length) : t('{0} 首可听', albumSize(album));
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

function PieceRow({piece, openScore}: {piece: Piece; openScore: OpenScore}) {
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
      } else openScore(piece.id, true);
    }}/>
  </div>;
}

function Lead({piece, note, openScore}: {piece: Piece; note: string; openScore: OpenScore}) {
  const recording = albums.findIndex(a => a.score === piece.id);
  const playing = useRecords(s => recording === s.index && s.playing);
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
      <Button onClick={() => recording < 0 ? openScore(piece.id, true) : toggleRecord(recording)}>
        {playing ? <Pause aria-hidden fill="currentColor"/> : <Play aria-hidden fill="currentColor"/>}
        {playing ? t('暂停') : t('播放')}
      </Button>
      <Button variant="outline" onClick={() => openScore(piece.id, true, {ids:[piece.id], continuous:false})}>
        <BookOpen aria-hidden/>{t('跟谱听')}
      </Button>
    </div>
  </section>;
}

function Themes({data, openScore, preview}: {data: Catalogue; openScore: OpenScore; preview?: boolean}) {
  return <div className="browse-rows">
    {themes.slice(0, preview ? 2 : undefined).map(([id, title, note]) => {
      const piece = data.byScore.get(id);
      if (!piece?.album) return null;
      return <div className="browse-row" key={id}>
        <a className="browse-title" href={pieceHref(piece)} id={'theme-'+id}>
          <Jacket {...albumArt(piece.album,id)}/>
          <span><strong>{t(title)}</strong><small>{composerName(piece.composer)} · {piece.name}</small>
            {!preview && <small>{t(note)}</small>}
          </span>
        </a>
        <Button size="icon" variant="secondary" aria-label={t('跟谱听《{0}》', piece.name)}
          onClick={() => openScore(id, true, {ids:[id], continuous:false})}>
          <Play fill="currentColor" aria-hidden/>
        </Button>
      </div>;
    })}
  </div>;
}

function Genres({preview}: {preview?: boolean}) {
  return <div className="genre-links">
    {Object.entries(genres).slice(0,preview ? 7 : undefined).map(([id, label]) =>
      <Button key={id} variant="secondary" asChild><a href={'#browse/genre/'+id} id={'genre-'+id}>{t(label)}</a></Button>)}
    {preview && <Button asChild variant="secondary"><a href="#browse/genres">{t('更多')}<ChevronRight aria-hidden/></a></Button>}
  </div>;
}

function Tools() {
  return <div className="browse-tools">
    <Button variant="outline" asChild><a href="#browse/scores">{t('筛选曲谱')}<ArrowUpRight aria-hidden/></a></Button>
    <Button variant="ghost" asChild><a href="#works">{t('完整目录')}<ArrowUpRight aria-hidden/></a></Button>
    <Button variant="ghost" asChild><a href="#albums">{t('全部作品集')}<ArrowUpRight aria-hidden/></a></Button>
  </div>;
}

function Home({data, openScore}: {data: Catalogue; openScore: OpenScore}) {
  return <div className="browse-home">
    <section>
      <Heading href="#browse/all" label={t('全部曲目')}>{t('按体裁')}</Heading>
      <Genres preview/>
      <div className="browse-ways">
        <Button asChild variant="secondary"><a href="#composers">{t('按作曲家')}<ChevronRight aria-hidden/></a></Button>
        <Button asChild variant="secondary"><a href="#browse/periods">{t('按时期')}<ChevronRight aria-hidden/></a></Button>
      </div>
    </section>
    <div className="browse-columns">
      <section>
        <Heading href="#browse/sets">{t('整套听')}</Heading>
        <div className="browse-rows">{cycles.slice(0,2).map(([id]) => {
          const album = data.index.cycles.get(id);
          return album && <AlbumRow key={id} album={album} openScore={openScore}/>;
        })}</div>
      </section>
      <section>
        <Heading href="#browse/themes" label={t('更多主题')}>{t('跟着谱听')}</Heading>
        <Themes data={data} openScore={openScore} preview/>
      </section>
    </div>
    <Tools/>
  </div>;
}

function SearchResults({data, search, openScore}: {data: Catalogue; search: string; openScore: OpenScore}) {
  const chinese = useLocale() === 'zh-CN';
  const {result, restart} = useWorks({term:search, id:0, state:'', group:'', limit:120, offset:0});
  const {composers, series, results} = useMemo(() => searchCatalogue(data, search, result?.rows ?? [], chinese),
    [data, search, result, chinese]);
  const {view, setView, remember} = useBrowseReturn({search, count:24}, t('搜索结果'), !!result, search);
  const missing = !results.length && !series.length ? result?.rows.filter(w => !w.scores.length).slice(0,5) : undefined;
  const limit = view.search === search ? view.count : 24;
  return <section onClickCapture={remember} className="browse-results" data-query={search} aria-busy={!result}>
    <Heading>{t('搜索结果')}</Heading>
    {composers.length > 0 && <div className="browse-people">
      {composers.map(c => <Button key={c} asChild variant="secondary">
        <a href={composerHref(c)}>{composerName(c)}<ChevronRight aria-hidden/></a>
      </Button>)}
    </div>}
    {!!series.length && <div className="browse-rows browse-grid">{series.map(album =>
      <AlbumRow key={album.id} album={album} openScore={openScore}/>)}</div>}
    {!result && <p role="status">{t('正在查找作品…')}</p>}
    {result?.error && <p role="alert">{t('作品目录加载失败。')} <Button variant="outline" onClick={restart}>{t('重试')}</Button></p>}
    {result && !results.length && !series.length && <p className="set-notice" role="status">{t('暂无匹配的可听曲目')}</p>}
    {!!missing?.length && <section className="browse-missing">
      <Heading href="#works" label={t('完整目录')}>{t('待补谱')}</Heading>
      {missing.map(w => <a className="browse-row" href={'#works/' + w.id} id={'missing-' + w.id} key={w.id}>
        <span className="browse-title"><span><strong>{chinese && w.cn || w.title}</strong>
          <small>{[chinese && w.zh || w.author, w.opus].filter(Boolean).join(' · ')}</small>
        </span></span><ChevronRight size={18} aria-hidden/>
      </a>)}
    </section>}
    <div className="browse-rows browse-grid">
      {results.slice(0,limit).map(p => <PieceRow key={p.id} piece={p} openScore={openScore}/>)}
    </div>
    {results.length > limit && <Button variant="outline" onClick={() => setView({search, count:limit+24})}>{t('加载更多')}</Button>}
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
function Browser({data, hash, openScore}: {data: Catalogue; hash: string; openScore: OpenScore}) {
  const [,path, id] = hash.split('/');
  const genre = path === 'genre' && Object.hasOwn(genres, id) ? id : '';
  const period = path === 'period' && Object.hasOwn(eras, id) ? id : '';
  const sets = path === 'sets';
  const home = !path;
  const title = genre ? t(genres[genre]) : period ? t(eras[period]) : sets ? t('整套听') :
    path === 'themes' ? t('跟着谱听') : path === 'genres' ? t('按体裁') :
    path === 'periods' ? t('按时期') : home ? t('曲库') : t('全部曲目');
  const {view, setView, remember} = useBrowseReturn(
    {artist:'', genre, period, count:batch, order:'', filters:!genre}, title, true, '');
  const {artist, order, count} = view;
  const {pieces, index} = data;
  const update = (changes: Partial<typeof view>) => setView({...view, count:batch, ...changes});
  const available = pieces.filter(p => (!view.genre || p.genres.includes(view.genre)) &&
    (!view.period || p.periods.includes(view.period)));
  const setAlbums = sets ? new Set(data.sets) : undefined;
  const composers = [...new Set(available.filter(p => !setAlbums || p.album && setAlbums.has(p.album)).map(p => p.composer))].sort((a,b) => composerName(a).localeCompare(composerName(b)));
  const matches = inCycleOrder(available.filter(p => !artist || p.composer === artist), view.genre);
  const chinese = useLocale() === 'zh-CN';
  const collator = new Intl.Collator(chinese ? 'zh-CN' : 'en', {numeric:true});
  if (order) matches.sort((a,b) => order === 'name' ? collator.compare(a.name, b.name) :
    collator.compare(composerName(a.composer), composerName(b.composer)));
  const lead = genre && !artist && !view.period && !order ? leads[genre] : undefined;
  const first = lead && matches.find(p => p.id === lead[0]);
  const related = cycles.filter(([,g]) => g === genre).map(([key]) => index.cycles.get(key))
    .filter((a): a is Album => !!a && (!artist || a.composer === artist) && !view.period);
  const others = matches.filter(p => p !== first);
  // Introduce other composers before the rest of a long cycle on genre pages.
  if (first) others.sort((a,b) => Number(a.composer === first.composer) - Number(b.composer === first.composer));
  const complete = sets ? data.sets.filter(a => (!artist || a.composer === artist) &&
    a.tracks.some(track => {
      const p = data.byScore.get(track.scores[0][0]);
      return p && (!view.genre || p.genres.includes(view.genre)) && (!view.period || p.periods.includes(view.period));
    })) : [];
  const list = sets ? complete : others;
  const more = list.length > count && <Button className="browse-more" variant="outline"
    onClick={() => setView({...view, count:count+batch})}>{t('加载更多')} · {list.length-count}</Button>;
  const series = (items: Album[]) => <div className="browse-rows browse-grid">{items.map(album =>
    <AlbumRow key={album.id} album={album} openScore={openScore}/>)}</div>;
  const filters = <div className="browse-filters" id="browse-filters">
    {!genre && <Drop value={view.genre} label={t('全部体裁')} change={genre => update({genre, artist:''})}
      options={Object.entries(genres).map(([k,v]) => [k,t(v)])}/>}
    {!period && <Drop value={view.period} label={t('全部时期')} change={period => update({period, artist:''})}
      options={Object.entries(eras).map(([k,v]) => [k,t(v)])}/>}
    <Drop value={artist} label={t('全部作曲家')} change={artist => update({artist})}
      options={composers.map(c => [c,composerName(c)])}/>
    {!sets && <Drop value={order} label={t('推荐顺序')} change={order => update({order})}
      options={[['name',t('按曲名')],['composer',t('按作曲家')]]}/>}
  </div>;
  return <div onClickCapture={remember}>
    {!home && <><BrowseBack/><h1>{title}</h1></>}
    {home ? <Home data={data} openScore={openScore}/> :
      path === 'genres' ? <Genres/> :
      path === 'periods' ? <div className="browse-periods">{Object.entries(eras).map(([key,label]) =>
        <Button key={key} asChild variant="secondary"><a id={'period-'+key} href={'#browse/period/'+key}>
          {t(label)}<small>{t('{0} 首可听', pieces.filter(p => p.periods.includes(key)).length)}</small><ChevronRight aria-hidden/>
        </a></Button>)}</div> :
      path === 'themes' ? <Themes data={data} openScore={openScore}/> :
      sets ? <>
        {series(cycles.flatMap(([key]) => index.cycles.get(key) ?? []))}
        <Heading href="#albums" label={t('全部作品集')}>{t('完整收录')} <small>{complete.length}</small></Heading>
        {filters}
        {series(complete.slice(0,count))}{more}
        {!complete.length && <p role="status" className="set-notice">{t('暂无匹配作品集')}</p>}
      </> :
      <>
        {first && lead && <Lead piece={first} note={t(lead[1])} openScore={openScore}/>}
        {!!related.length && <section><Heading href="#browse/sets">{t('整套听')}</Heading>{series(related)}</section>}
        <section>
          <div className="browse-heading">
            <h2>{first ? t('更多{0}', title) : t('曲目列表')} <small>{others.length}</small></h2>
            {genre && <Button variant="ghost" size="sm" aria-expanded={view.filters} aria-controls="browse-filters"
              onClick={() => setView({...view, filters:!view.filters})}>
              {view.filters ? t('收起筛选') : t('筛选')}<ChevronRight aria-hidden/>
            </Button>}
          </div>
          {view.filters && filters}
          <div className="browse-rows browse-grid">{others.slice(0,count).map(p =>
            <PieceRow key={p.id} piece={p} openScore={openScore}/>)}</div>
          {!others.length && <p role="status" className="set-notice">{t('暂无匹配的可听曲目')}</p>}
          {more}
        </section>
        <Tools/>
      </>}
  </div>;
}

export default function Browse({hash, search, openScore}: Props) {
  const chinese = useLocale() === 'zh-CN';
  const {index, failed, retry} = useAlbumIndex();
  const data = useMemo(() => index && piecesFor(index,chinese), [index,chinese]);
  if (failed) return <div role="alert" className="set-notice">{t('作品集加载失败。')}
    <Button variant="outline" onClick={retry}>{t('重试')}</Button></div>;
  if (!data) return <p role="status" className="set-notice" aria-busy="true">{t('正在打开曲库…')}</p>;
  return <section className="set-browser browse" aria-label={t('曲库')}>
    {search ? <SearchResults data={data} search={search} openScore={openScore}/> :
      <Browser data={data} hash={hash} openScore={openScore}/>}
  </section>;
}
