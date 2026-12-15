import { StandLink } from '../music/StandLink';
import { useListReturn } from './useListReturn';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronRight, Disc3, Play, Search } from 'lucide-react';
import { t, useLocale } from '../../i18n';
import type { MessageKey } from '../../i18n/catalog';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { Jacket } from '../records/Artwork';
import { albumArt, useAlbumIndex } from './albumIndex';
import { composerId } from './composerNames';
import { composerHref } from '../../navigation';
import { AlbumLinks } from './AlbumLinks';
import { availability, type Result, type Work, type WorkQuery } from './types';
import './repertoire.css';

const groups = ['钢琴独奏', '独奏改编', '四手联弹', '四手改编', '双钢琴', '双钢琴改编',
  '多钢琴', '多钢琴改编', '钢琴与乐队', '钢琴与乐队改编', '早期键盘', '单手钢琴', '单手改编',
  '其他联弹', '其他联弹改编', '踏板钢琴', '踏板钢琴改编', '玩具钢琴', '玩具钢琴改编'] as const;
const states = { available: '有谱可听', complete: '分曲已齐', partial: '部分收录', missing: '待补谱' } as const;
const pageSize = 24;
type OpenScore = (id: string, play: boolean) => void;
interface Props {
  author?: string;
  search: string;
  id: number;
  preview: boolean;
  changeSearch: (text: string) => void;
  openScore: OpenScore;
}

function useWorks(request: WorkQuery) {
  const worker = useRef<Worker | null>(null);
  const [attempt, retry] = useState(0);
  const [answer, setAnswer] = useState<{ key: string; id: number; value: Result }>();
  const sequence = useRef(0);
  const { term, group, state, offset, limit, id, author } = request;
  // List rows already include the score editions, movements and matched part.
  // Reuse the selected row and keep the same list available when going back.
  const key = JSON.stringify([term, group, state, offset, limit, author, attempt]);
  const cached = answer?.key === key ? answer : undefined;
  const selected = id && cached?.id === 0 ? cached.value.rows.find(w => w.id === id) : undefined;
  const result = selected?.scores.length ? { rows: [selected], total: 1, part: selected.matchedPart ?? 0 }
    : cached?.id === id ? cached.value : undefined;
  const resolved = !!result;
  useEffect(() => {
    const serial = ++sequence.current;
    if (resolved) return;
    function setResult(value: Result) {
      if (sequence.current === serial) setAnswer({ key, id, value });
    }
    const timer = window.setTimeout(() => {
      const failed = () => setResult({ rows: [], total: 0, part: 0, error: true });
      try {
        const current = worker.current ??= new Worker(new URL('./works.worker.ts', import.meta.url), {type:'module'});
        current.onmessage = e => {
          if (e.data.serial === serial) setResult(e.data);
        };
        current.onerror = failed;
        current.postMessage({ serial, term, group, state, offset, limit, id, author });
      } catch { failed(); }
    }, term && !id ? 150 : 0);
    return () => window.clearTimeout(timer);
  }, [term, group, state, offset, limit, id, author, key, resolved]);
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);
  return {result, restart() { worker.current?.terminate(); worker.current = null; retry(n => n + 1); }};
}

function nameOf(w: Work, chinese: boolean) {
  return chinese && w.cn ? w.cn : w.title;
}
function authorOf(w: Work, chinese: boolean) {
  return chinese && w.zh ? w.zh : w.author;
}
function groupTitle(name: string) {
  return groups.includes(name as typeof groups[number]) ? t(name as MessageKey) : name;
}
function Badge({ work }: { work: Work }) {
  const state = availability(work);
  return <span className={'work-badge ' + state}>{t(state === 'linked' ? '有谱可听' : states[state])}</span>;
}

function ScoreButton({ score, openScore }: { score: Work['scores'][number]; openScore: OpenScore }) {
  const chinese = useLocale() === 'zh-CN';
  const [id, name, english] = score;
  return <div className="work-actions">
    <StandLink id={id} name={chinese ? name : english || name} />
    <Button variant="secondary" className="work-play" onClick={() => openScore(id, true)}
    aria-label={t('播放《{0}》', chinese ? name : english || name)}>
    <Play fill="currentColor" aria-hidden />{t('播放')}
    </Button>
  </div>;
}

function Details({ work: w, part, openScore, suggestions }: {
  work: Work; part: number; openScore: OpenScore; suggestions: Result['suggestions'];
}) {
  const chinese = useLocale() === 'zh-CN';
  const [expanded, setExpanded] = useState(false);
  const title = nameOf(w, chinese);
  const { index } = useAlbumIndex(!!w.scores.length);
  const album = index?.byScore.get(w.scores[0]?.[0]);
  const artwork = album && albumArt(album);
  const author = authorOf(w, chinese);
  const source = 'https://imslp.org/wiki/' + encodeURIComponent((w.title+' ('+w.author+')').replaceAll(' ', '_'));
  const missing = w.links.flatMap((ids,i) => ids.length ? [] : [i+1]);
  const issue = new URL('https://github.com/fjswhl/opuslin/issues/new');
  issue.searchParams.set('title', '[IMSLP '+w.id+'] '+w.title.slice(0,100));
  issue.searchParams.set('body', [
    w.author+' · '+w.title.slice(0,160), source, '',
    missing.length ? t('待补谱')+' · '+missing.slice(0,32).join(', ') : '',
    t('分曲、乐章或小节位置'), '', t('版本来源、制谱人和许可链接'), '', t('需要补充或校订的内容'), '',
  ].join('\n'));
  const scores = new Map(w.scores.map(s => [s[0], s]));
  const extras = [...(w.whole ?? []), ...(w.excerpt ?? [])];
  const editions = w.links.length ? extras.map(id => scores.get(id)!) : w.scores;
  const scoreName = (score: Work['scores'][number]) => chinese ? score[1] : score[2] || score[1];
  const visible = expanded ? w.parts : w.parts.slice(0, Math.max(32, part));
  const chosen = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (part > 3) chosen.current?.scrollIntoView({block:'center'});
  }, [part]);
  return <>
    <div className="work-feature">
      <Jacket {...(artwork ?? { albumId: 'work-' + w.id, title: w.author.split(',')[0], subtitle: w.opus.split(';')[0] })} />
      <div>
        <div className="work-byline">
          <a className="composer-link" href={composerHref(album?.composer ?? composerId(w.author))}>
            {author}<ArrowUpRight size={15} aria-hidden/>
          </a>{chinese && w.zh && <span>{w.author}</span>}
        </div>
        <h1>{title}</h1>
        {title !== w.title && <p>{w.title}</p>}
        <div className="repertoire-meta"><Badge work={w}/>{[w.groups.map(groupTitle).join(' / '), w.key, w.year, w.style]
          .filter(Boolean).map((v,i) => <span key={i}>{v}</span>)}</div>
      </div>
    </div>
    {!!w.scores.length && <div className="work-albums"><AlbumLinks scores={w.scores.map(score => score[0])} /></div>}
    <section className="work-body">
      <div className="work-music">
        {!w.scores.length && <>
          <p className="work-quiet">{t('暂未找到可播放的谱本。可以从作品来源查看现有版本。')}</p>
          {!!suggestions?.length && <section className="work-related">
            <h2>{t('相近的可听作品')}</h2>
            {suggestions.map(({id, author, zh, score}) => <div key={id} className="movement">
              <Disc3 className="work-index" aria-hidden />
              <a href={'#works/' + id}><strong>{scoreName(score)}</strong><small>{chinese && zh || author}</small></a>
              <Button size="icon" variant="secondary" aria-label={t('播放《{0}》', scoreName(score))}
                onClick={() => openScore(score[0], true)}><Play fill="currentColor" /></Button>
            </div>)}
          </section>}
        </>}
        {!!w.parts.length && <h2>{t('分曲与乐章')} <small>{w.parts.length}</small></h2>}
        {visible.map((_,i) => {
          const ids = w.links[i] ?? [];
          const name = chinese && w.partNames[i] ? w.partNames[i] : w.parts[i];
          return <div key={i} ref={part === i+1 ? chosen : undefined} className={'movement'+(part === i+1 ? ' chosen' : '')}>
            <span className="work-index">{String(i+1).padStart(2,'0')}</span>
            <div><strong>{name}</strong>
              {name !== w.parts[i] && <small>{w.parts[i]}</small>}
              {ids.length > 1 && ids.map(id => <div key={id} className="edition">
                <span>{scoreName(scores.get(id)!)}</span><ScoreButton openScore={openScore} score={scores.get(id)!}/>
              </div>)}
            </div>
            {ids.length === 1 && <ScoreButton openScore={openScore} score={scores.get(ids[0])!}/>}
            {w.links.length > 0 && !ids.length && <span className="work-badge missing">{t('待补谱')}</span>}
          </div>;
        })}
        {visible.length < w.parts.length &&
          <Button variant="ghost" onClick={() => setExpanded(true)}>{t('展开全部分曲')}</Button>}
        {!!w.supplement?.length && visible.length === w.parts.length &&
          <section className="work-supplement">
            <h2>{t('目录附录')} <small>{w.supplement.length}</small></h2>
            <p>{t('原目录另列的草稿、片段和选曲，未计入曲集编号。')}</p>
            <ul>{w.supplement.map((title, i) => <li key={i}>{title}</li>)}</ul>
          </section>}
        {editions.length > 0 && <>
          <h2>{w.whole && !w.excerpt ? t('全曲谱本') : t('相关谱本')}</h2>
          {editions.map((score,i) => <div className="movement" key={score[0]}>
            <span className="work-index">{String(i+1).padStart(2,'0')}</span>
            <strong>{scoreName(score)}</strong><ScoreButton openScore={openScore} score={score}/>
          </div>)}
        </>}
      </div>
      <aside>
        <h2>{t('作品信息')}</h2>
        <dl>{([['作品编号',w.opus],['其他名称', w.aliases],['编制', w.groups.map(groupTitle).join(' / ')]] as const)
          .map(([label,value]) => value && <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
        <Button variant="outline" asChild><a href={source} target="_blank" rel="noopener noreferrer">
          {t('作品来源')} · IMSLP <ArrowUpRight aria-hidden/></a></Button>
        <Button variant="ghost" asChild><a href={issue.href} target="_blank" rel="noopener noreferrer">
          {t('参与校谱')} · GitHub <ArrowUpRight aria-hidden/></a></Button>
      </aside>
    </section>
  </>;
}

export default function Repertoire({ search, preview, id, changeSearch, openScore, author }: Props) {
  const chinese = useLocale() === 'zh-CN';
  const remember = useListReturn(!!id);
  const [group, setGroup] = useState('');
  const [state, setState] = useState('');
  const [cursor, setCursor] = useState({key:'', offset:0});
  const key = JSON.stringify([group, state, search]);
  const offset = key === cursor.key ? cursor.offset : 0;
  const {result, restart} = useWorks({term: search, id, author, group: preview ? '' : group,
    state:preview ? '' : state, limit:preview ? 3 : pageSize, offset:preview ? 0 : offset});
  const count = result?.total.toLocaleString(chinese ? 'zh-CN' : 'en');
  function clear() { setGroup(''); setState(''); changeSearch(''); setCursor({key:'',offset:0}); }
  function move(delta: number) { setCursor({key, offset:offset+delta}); window.scrollTo(0,0); }
  return <section className={'repertoire'+(preview?' work-preview':'')} aria-label={t('作品目录')}>
    {id ? <Button asChild variant="ghost" className="work-back"><a href="#works"><ArrowLeft/>{t('返回作品目录')}</a></Button>
      : <div className="repertoire-heading">
        <div>{!preview && !author && <div className="kicker"><i className="press-dot"/>OPUSLIN<span/>REPERTOIRE</div>}
          <h2>{t('作品目录')} <small aria-live="polite">{!result?.error && count}</small></h2>
        </div>
        {preview ? <Button asChild variant="ghost"><a href="#works">{t('查看全部')}<ArrowRight/></a></Button> :
          <div className="work-filters">
            <Select aria-label={t('编制')} value={group} onValueChange={setGroup}>
              <SelectOption value="">{t('全部编制')}</SelectOption>
              {groups.map(g => <SelectOption key={g} value={g}>{t(g)}</SelectOption>)}
            </Select>
            <Select aria-label={t('收录状态')} value={state} onValueChange={setState}>
              <SelectOption value="">{t('全部状态')}</SelectOption>
              {Object.entries(states).map(([k,v]) => <SelectOption key={k} value={k}>{t(v)}</SelectOption>)}
            </Select>
          </div>}
      </div>}
    {!id && !preview && !author && <div className="work-suggestions">
      <Button asChild variant="secondary" size="sm"><a className="to-albums" href="#albums">{t('浏览作品集')}<ChevronRight/></a></Button>
      <Search size={15} aria-hidden/>
      {(chinese ? ['肖邦夜曲','月光','BWV 893','德彪西前奏曲'] : ['Chopin Nocturnes','Moonlight','BWV 893','Debussy Préludes']).map(q =>
        <Button key={q} variant="ghost" size="sm" aria-pressed={search===q} onClick={() => changeSearch(q)}>{q}</Button>)}
      {(group || state || search) && <Button size="sm" variant="link" onClick={clear}>{t('清除筛选')}</Button>}
    </div>}
    {!result ? <p role="status" className="work-quiet">{t('正在查找作品…')}</p> :
      result.error ? <div className="work-quiet" role="alert">{t('作品目录加载失败。')} <Button variant="outline" onClick={restart}>{t('重试')}</Button></div> :
      !result.rows.length ? <p role="status" className="work-quiet">{t('暂无匹配作品')}</p> :
      id ? <Details key={id} work={result.rows[0]} part={result.part} suggestions={result.suggestions} openScore={openScore}/> :
      <>
        <div className="work-rows" data-query={search}>
          {result.rows.map(w => <a key={w.id} id={'work-'+w.id} onClick={remember} className="work-row" href={'#works/'+w.id}>
            <span className="work-icon">{w.scores.length ? <Disc3/> : <BookOpen/>}</span>
            <span className="work-name"><strong>{nameOf(w,chinese)}</strong>
              {!!w.matchedPart && <small className="match">{w.matchedPart}. {chinese && w.partNames[w.matchedPart-1] || w.parts[w.matchedPart-1]}</small>}
              <small>{[authorOf(w,chinese),w.opus.split(';')[0]].filter(Boolean).join(' · ')}</small></span>
            <span className="work-group">{groupTitle(w.groups[0])}</span>
            <Badge work={w}/><ChevronRight className="work-next" aria-hidden/>
          </a>)}
        </div>
        {!preview && result.total>pageSize && <div className="work-pages">
          <Button variant="outline" disabled={!offset} onClick={() => move(-pageSize)}><ArrowLeft/>{t('上一页')}</Button>
          <span>{offset+1}–{offset+result.rows.length} / {count}</span>
          <Button variant="outline" disabled={offset+pageSize>=result.total} onClick={() => move(pageSize)}>{t('下一页')}<ArrowRight/></Button>
        </div>}
      </>}
    {!preview && <footer className="work-source">{t('目录资料')} · <a href="https://imslp.org/wiki/Category:For_piano" target="_blank" rel="noreferrer">IMSLP contributors</a>
      {' / '}<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> · {t('Opuslin 整理')}</footer>}
  </section>;
}
