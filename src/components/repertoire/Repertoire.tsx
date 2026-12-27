import { StandLink } from '../music/StandLink';
import { useListReturn } from './useListReturn';
import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Disc3,
  Play,
  Search,
} from 'lucide-react';
import { isChineseLocale, t, useLocale, type Locale } from '../../i18n';
import { localizeCatalogText, localizedComposerName } from '../../../catalog/composerLocales';
import { groups, groupTitle, WorkInfo } from './WorkInfo';
import { AlbumPage } from './AlbumPage';
import { BrowseBack } from './browseReturn';
import type { OpenScore } from './types';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { LoadingStatus } from '../ui/loading-status';
import { Select, SelectOption } from '../ui/select';
import { Jacket } from '../records/Artwork';
import { albumArt, useAlbumIndex } from './albumIndex';
import { composerId } from './composerNames';
import { composerHref, replaceUrl, workPart } from '../../navigation';
import { formatWorksUrl, parseWorksQuery, WORK_STATES } from './catalogQuery';
import { buildBreadcrumbLd, CANONICAL_ORIGIN, usePageSeo } from '../../lib/seo';
import { AlbumLinks } from './AlbumLinks';
import { useWorks } from './useWorks';
import { availability, type Result, type Work } from './types';
import './repertoire.css';

const states = WORK_STATES;
const pageSize = 24;
interface Props {
  author?: string;
  search: string;
  id: number;
  preview: boolean;
  changeSearch: (text: string) => void;
  openScore: OpenScore;
}

function nameOf(w: Work, locale: Locale) {
  return isChineseLocale(locale) && w.cn ? localizeCatalogText(w.cn, locale) : w.title;
}
function authorOf(w: Work, locale: Locale) {
  const id = composerId(w.author);
  const localized = localizedComposerName(id, locale);
  if (localized) return localized;
  return isChineseLocale(locale) && w.zh ? localizeCatalogText(w.zh, locale) : w.author;
}
const WORK_SUGGESTIONS: Record<Locale, readonly string[]> = {
  'zh-CN': ['肖邦夜曲', '月光', 'BWV 893', '德彪西前奏曲'],
  'zh-TW': ['蕭邦夜曲', '月光', 'BWV 893', '德布西前奏曲'],
  en: ['Chopin Nocturnes', 'Moonlight', 'BWV 893', 'Debussy Préludes'],
  ja: ['ショパン ノクターン', '月光', 'BWV 893', 'ドビュッシー 前奏曲'],
  ko: ['쇼팽 녹턴', '월광', 'BWV 893', '드뷔시 전주곡'],
  de: ['Chopin Nocturnes', 'Mondschein', 'BWV 893', 'Debussy Préludes'],
  fr: ['Chopin Nocturnes', 'Clair de lune', 'BWV 893', 'Debussy Préludes'],
};
function Badge({ work }: { work: Work }) {
  const state = availability(work);
  return (
    <span className={'work-badge ' + state}>
      {t(state === 'linked' ? '有谱可听' : states[state])}
    </span>
  );
}

function ScoreButton({
  score,
  openScore,
}: {
  score: Work['scores'][number];
  openScore: OpenScore;
}) {
  const locale = useLocale();
  const chinese = isChineseLocale(locale);
  const [id, name, english] = score;
  const displayName = chinese ? localizeCatalogText(name, locale) : english || name;
  return (
    <div className="work-actions">
      <StandLink id={id} name={displayName} />
      <Button
        variant="secondary"
        className="work-play"
        aria-label={t('播放《{0}》', displayName)}
        onClick={() => openScore(id, true)}
      >
        <Play fill="currentColor" aria-hidden />
        <span>{t('播放')}</span>
        <span className="sr-only"> {displayName}</span>
      </Button>
    </div>
  );
}

function Details({
  work: w,
  part,
  openScore,
  suggestions,
}: {
  work: Work;
  part: number;
  openScore: OpenScore;
  suggestions: Result['suggestions'];
}) {
  const locale = useLocale();
  const chinese = isChineseLocale(locale);
  const [expanded, setExpanded] = useState(false);
  const title = nameOf(w, locale);
  const { index, failed } = useAlbumIndex(!!w.scores.length);
  const album = index?.byScore.get(w.scores[0]?.[0]);
  const artwork = album && albumArt(album);
  const author = authorOf(w, locale);
  const workPath = `/works/${w.id}`;
  const collapsesToAlbum =
    !w.cues &&
    Boolean(album) &&
    Boolean(album?.tracks.every((track) => track.page === w.id)) &&
    (!w.links.length || w.links.length === album!.tracks.length) &&
    w.scores.every(([id]) => index?.byScore.get(id) === album);
  const workFacts = [w.opus, w.key, w.year, w.style].filter(Boolean).join(' · ');
  usePageSeo(
    collapsesToAlbum ? null : workPath,
    {
      title: `${title} · ${author} | Opuslin`,
      description: chinese
        ? `在 Opuslin 谱林查看${author}《${title}》${workFacts ? `（${workFacts}）` : ''}，${w.scores.length ? `已收录 ${w.scores.length} 份可听钢琴乐谱，支持实时跟谱与和声显示。` : '古典钢琴作品目录资料。'}`
        : `${w.title}${workFacts ? ` (${workFacts})` : ''} by ${w.author} on Opuslin.${w.scores.length ? ` ${w.scores.length} playable piano editions with synchronized sheet music.` : ''}`,
      canonicalPath: workPath,
      ogType: w.scores.length ? 'music.song' : 'website',
      ...(w.scores.length === 0 ? { robots: 'noindex, follow' } : {}),
      ldJson: w.scores.length
        ? {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'MusicComposition',
                url: CANONICAL_ORIGIN + workPath,
                name: w.title,
                ...(w.cn ? { alternateName: w.cn } : {}),
                ...(w.opus ? { identifier: w.opus } : {}),
                ...(w.key ? { musicalKey: w.key } : {}),
                ...(w.year ? { dateCreated: w.year } : {}),
                composer: {
                  '@type': 'Person',
                  name: w.author,
                  ...(author !== w.author ? { alternateName: author } : {}),
                },
              },
              buildBreadcrumbLd([
                ['Opuslin', '/'],
                [t('作品目录'), '/works'],
                [title, workPath],
              ]),
            ],
          }
        : null,
    },
    `${w.id}:${locale}:${w.scores.length}:${collapsesToAlbum}`,
  );
  const scores = new Map(w.scores.map((s) => [s[0], s]));
  const extras = [...(w.whole ?? []), ...(w.excerpt ?? [])];
  const editions = w.links.length ? extras.map((id) => scores.get(id)!) : w.scores;
  const scoreName = (score: Work['scores'][number]) =>
    chinese ? localizeCatalogText(score[1], locale) : score[2] || score[1];
  const visible = expanded ? w.parts : w.parts.slice(0, Math.max(32, part));
  const chosen = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (part > 3) chosen.current?.scrollIntoView({ block: 'center' });
  }, [part]);
  if (w.scores.length && !index && !failed)
    return <LoadingStatus>{t('正在打开曲库…')}</LoadingStatus>;
  // Only collapse equivalent works. Multi-work volumes and individual
  // references to an excerpt keep their own catalogue pages.
  if (
    !w.cues &&
    album &&
    album.tracks.every((track) => track.page === w.id) &&
    (!w.links.length || w.links.length === album.tracks.length) &&
    w.scores.every(([id]) => index?.byScore.get(id) === album)
  ) {
    return (
      <div className="set-browser">
        <AlbumPage album={album} openScore={openScore} work={w} part={part} />
      </div>
    );
  }
  return (
    <>
      <div className="work-feature">
        <Jacket
          {...(artwork ?? {
            albumId: 'work-' + w.id,
            title: w.author.split(',')[0],
            subtitle: w.opus.split(';')[0],
          })}
        />
        <div>
          <div className="work-byline">
            <a
              className="composer-link"
              href={composerHref(album?.composer ?? composerId(w.author))}
            >
              {author}
              <ArrowUpRight size={15} aria-hidden />
            </a>
            {author !== w.author && <span>{w.author}</span>}
          </div>
          <h1>{title}</h1>
          {title !== w.title && <p>{w.title}</p>}
          <div className="repertoire-meta">
            <Badge work={w} />
            {[w.groups.map(groupTitle).join(' / '), w.key, w.year, w.style]
              .filter(Boolean)
              .map((v) => (
                <span key={v}>{v}</span>
              ))}
          </div>
        </div>
      </div>
      {!!w.scores.length && (
        <div className="work-albums">
          <AlbumLinks scores={w.scores.map((score) => score[0])} />
        </div>
      )}
      <section className="work-body">
        <div className="work-music">
          {!w.scores.length && (
            <>
              <p className="work-quiet">
                {t('暂未找到可播放的谱本。可以从作品来源查看现有版本。')}
              </p>
              {!!suggestions?.length && (
                <section className="work-related">
                  <h2>{t('相近的可听作品')}</h2>
                  {suggestions.map(({ id, author, zh, score }) => (
                    <div key={id} className="movement">
                      <Disc3 className="work-index" aria-hidden />
                      <a href={'/works/' + id}>
                        <strong>{scoreName(score)}</strong>
                        <small>
                          {localizedComposerName(composerId(author), locale) ||
                            (chinese && zh ? localizeCatalogText(zh, locale) : author)}
                        </small>
                      </a>
                      <Button
                        size="icon"
                        variant="secondary"
                        aria-label={t('播放《{0}》', scoreName(score))}
                        onClick={() => openScore(score[0], true)}
                      >
                        <Play fill="currentColor" />
                      </Button>
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
          {!!w.parts.length && (
            <h2>
              {t('分曲与乐章')} <small>{w.parts.length}</small>
            </h2>
          )}
          {visible
            .map((_, idx) => idx)
            .map((i) => {
              const ids = w.links[i] ?? [];
              const cue = w.cues?.[i];
              const name =
                chinese && w.partNames[i]
                  ? localizeCatalogText(w.partNames[i], locale)
                  : w.parts[i];
              return (
                <div
                  key={`part-${i + 1}`}
                  ref={part === i + 1 ? chosen : undefined}
                  className={'movement' + (part === i + 1 ? ' chosen' : '')}
                >
                  <span className="work-index">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <strong>{name}</strong>
                    {name !== w.parts[i] && <small>{w.parts[i]}</small>}
                    {ids.length > 1 &&
                      ids.map((id) => (
                        <div key={id} className="edition">
                          <span>{scoreName(scores.get(id)!)}</span>
                          <ScoreButton openScore={openScore} score={scores.get(id)!} />
                        </div>
                      ))}
                  </div>
                  {ids.length === 1 && (
                    <ScoreButton openScore={openScore} score={scores.get(ids[0])!} />
                  )}
                  {cue && (
                    <Button
                      variant="secondary"
                      className="work-play"
                      onClick={() => openScore(w.scores[0][0], true, undefined, cue.at)}
                    >
                      <Play fill="currentColor" aria-hidden />
                      <span>{t('播放')}</span>
                      <span className="sr-only"> {name}</span>
                    </Button>
                  )}
                  {w.links.length > 0 && !ids.length && (
                    <span className="work-badge missing">{t('待补谱')}</span>
                  )}
                </div>
              );
            })}
          {visible.length < w.parts.length && (
            <Button variant="ghost" onClick={() => setExpanded(true)}>
              {t('展开全部分曲')}
            </Button>
          )}
          {!!w.supplement?.length && visible.length === w.parts.length && (
            <section className="work-supplement">
              <h2>
                {t('目录附录')} <small>{w.supplement.length}</small>
              </h2>
              <p>{t('原目录另列的草稿、片段和选曲，未计入曲集编号。')}</p>
              <ul>
                {w.supplement.map((title) => (
                  <li key={title}>{title}</li>
                ))}
              </ul>
            </section>
          )}
          {editions.length > 0 && (
            <>
              <h2>{w.cues || (w.whole && !w.excerpt) ? t('全曲谱本') : t('相关谱本')}</h2>
              {editions.map((score, i) => (
                <div className="movement" key={score[0]}>
                  <span className="work-index">{String(i + 1).padStart(2, '0')}</span>
                  <strong>{scoreName(score)}</strong>
                  <ScoreButton openScore={openScore} score={score} />
                </div>
              ))}
            </>
          )}
        </div>
        <WorkInfo work={w} supplement={false} />
      </section>
    </>
  );
}

export default function Repertoire({
  search,
  preview,
  id,
  changeSearch,
  openScore,
  author,
}: Props) {
  const locale = useLocale();
  const isList = !preview && !id && !author;
  const initial = useRef<ReturnType<typeof parseWorksQuery> | null>(null);
  if (!initial.current)
    initial.current = isList
      ? parseWorksQuery(location.search)
      : { group: '', state: '', offset: 0, search: '' };
  const [group, setGroup] = useState(initial.current.group);
  const [state, setState] = useState(initial.current.state);
  const [cursor, setCursor] = useState(() => ({
    key: JSON.stringify([initial.current!.group, initial.current!.state, search]),
    offset: initial.current!.offset,
  }));
  const syncedSearch = useRef<string | null>(isList ? location.search : null);

  if (!isList) {
    syncedSearch.current = null;
  } else if (location.pathname === '/works' && syncedSearch.current !== location.search) {
    const parsed = parseWorksQuery(location.search);
    syncedSearch.current = location.search;
    setGroup(parsed.group);
    setState(parsed.state);
    setCursor({ key: JSON.stringify([parsed.group, parsed.state, search]), offset: parsed.offset });
  }

  const key = JSON.stringify([group, state, search]);
  const offset = key === cursor.key ? cursor.offset : 0;
  const { result, restart } = useWorks({
    term: search,
    id,
    author,
    group: preview ? '' : group,
    state: preview ? '' : state,
    limit: preview ? 3 : pageSize,
    offset: preview ? 0 : offset,
  });
  const remember = useListReturn(!!id, Boolean(result && !result.error && result.rows.length > 0));
  const part = workPart();
  const count = result?.total.toLocaleString(locale);
  useEffect(() => {
    if (isList && result && !result.error && offset > 0 && offset >= result.total) {
      setCursor({ key, offset: 0 });
    }
  }, [isList, result, offset, key]);
  useEffect(() => {
    if (!isList || location.pathname !== '/works') return;
    const nextUrl = formatWorksUrl({ group, state, offset, search });
    const qIndex = nextUrl.indexOf('?');
    syncedSearch.current = qIndex < 0 ? '' : nextUrl.slice(qIndex);
    replaceUrl(nextUrl);
  }, [isList, group, state, offset, search]);
  function clear() {
    setGroup('');
    setState('');
    changeSearch('');
    setCursor({ key: '', offset: 0 });
  }
  function move(delta: number) {
    setCursor({ key, offset: offset + delta });
    window.scrollTo(0, 0);
  }
  const Heading = preview || author ? 'h2' : 'h1';
  return (
    <section className={'repertoire' + (preview ? ' work-preview' : '')} aria-label={t('作品目录')}>
      {!id && !preview && !author && <BrowseBack />}
      {id && history.state?.browseOrigin ? (
        <BrowseBack />
      ) : id ? (
        <Button asChild variant="ghost" className="work-back">
          <a href="/works">
            <ArrowLeft />
            {t('返回作品目录')}
          </a>
        </Button>
      ) : (
        <div className="repertoire-heading">
          <div>
            {!preview && !author && (
              <div className="kicker">
                <i className="press-dot" />
                OPUSLIN
                <span />
                REPERTOIRE
              </div>
            )}
            <Heading>
              {t('作品目录')} <small aria-live="polite">{!result?.error && count}</small>
            </Heading>
          </div>
          {preview ? (
            <Button asChild variant="ghost">
              <a href="/works">
                {t('查看全部')}
                <ArrowRight />
              </a>
            </Button>
          ) : (
            <div className="work-filters">
              <Select aria-label={t('编制')} value={group} onValueChange={setGroup}>
                <SelectOption value="">{t('全部编制')}</SelectOption>
                {groups.map((g) => (
                  <SelectOption key={g} value={g}>
                    {t(g)}
                  </SelectOption>
                ))}
              </Select>
              <Select aria-label={t('收录状态')} value={state} onValueChange={setState}>
                <SelectOption value="">{t('全部状态')}</SelectOption>
                {Object.entries(states).map(([k, v]) => (
                  <SelectOption key={k} value={k}>
                    {t(v)}
                  </SelectOption>
                ))}
              </Select>
            </div>
          )}
        </div>
      )}
      {!id && !preview && !author && (
        <div className="work-suggestions">
          <Button asChild variant="secondary" size="sm">
            <a className="to-albums" href="/albums">
              {t('浏览作品集')}
              <ChevronRight />
            </a>
          </Button>
          <Search size={15} aria-hidden />
          {WORK_SUGGESTIONS[locale].map((q) => (
            <Button
              key={q}
              variant="ghost"
              size="sm"
              aria-pressed={search === q}
              onClick={() => changeSearch(q)}
            >
              {q}
            </Button>
          ))}
          {(group || state || search) && (
            <Button size="sm" variant="link" onClick={clear}>
              {t('清除筛选')}
            </Button>
          )}
        </div>
      )}
      {!result ? (
        <div className="work-loading" aria-busy="true">
          <LoadingStatus className="work-quiet">{t('正在查找作品…')}</LoadingStatus>
          <div className="work-rows work-skeletons" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((slot) => (
              <div key={slot} className="work-row work-skeleton">
                <span className="work-icon" />
                <span className="work-name">
                  <i />
                  <i className="short" />
                </span>
                <span className="work-group">
                  <i />
                </span>
                <span className="work-badge missing">&nbsp;</span>
                <span />
              </div>
            ))}
          </div>
        </div>
      ) : result.error ? (
        <Alert variant="destructive" className="work-quiet">
          <AlertCircle aria-hidden />
          <AlertDescription>{t('作品目录加载失败。')}</AlertDescription>
          <AlertActions>
            <Button variant="outline" size="sm" onClick={restart}>
              {t('重试')}
            </Button>
          </AlertActions>
        </Alert>
      ) : !result.rows.length ? (
        <Alert variant="info" role="status" className="work-quiet">
          <AlertDescription>{t('暂无匹配作品')}</AlertDescription>
        </Alert>
      ) : id ? (
        <Details
          key={id}
          work={result.rows[0]}
          part={result.rows[0].cues?.[part - 1] ? part : result.part}
          suggestions={result.suggestions}
          openScore={openScore}
        />
      ) : (
        <>
          <div className="work-rows" data-query={search}>
            {result.rows.map((w) => (
              <a
                key={w.id}
                id={'work-' + w.id}
                onClick={remember}
                className="work-row"
                href={'/works/' + w.id + (w.cues && w.matchedPart ? '?part=' + w.matchedPart : '')}
              >
                <span className="work-icon">{w.scores.length ? <Disc3 /> : <BookOpen />}</span>
                <span className="work-name">
                  <strong>{nameOf(w, locale)}</strong>
                  {!!w.matchedPart && (
                    <small className="match">
                      {w.matchedPart}.{' '}
                      {isChineseLocale(locale) && w.partNames[w.matchedPart - 1]
                        ? localizeCatalogText(w.partNames[w.matchedPart - 1], locale)
                        : w.parts[w.matchedPart - 1]}
                    </small>
                  )}
                  <small>
                    {[authorOf(w, locale), w.opus.split(';')[0]].filter(Boolean).join(' · ')}
                  </small>
                </span>
                <span className="work-group">{groupTitle(w.groups[0])}</span>
                <Badge work={w} />
                <ChevronRight className="work-next" aria-hidden />
              </a>
            ))}
          </div>
          {!preview && result.total > pageSize && (
            <div className="work-pages">
              <Button variant="outline" disabled={!offset} onClick={() => move(-pageSize)}>
                <ArrowLeft />
                {t('上一页')}
              </Button>
              <span>
                {offset + 1}–{offset + result.rows.length} / {count}
              </span>
              <Button
                variant="outline"
                disabled={offset + pageSize >= result.total}
                onClick={() => move(pageSize)}
              >
                {t('下一页')}
                <ArrowRight />
              </Button>
            </div>
          )}
        </>
      )}
      {!preview && (
        <footer className="work-source">
          {t('目录资料')} ·{' '}
          <a href="https://imslp.org/wiki/Category:For_piano" target="_blank" rel="noreferrer">
            IMSLP contributors
          </a>
          {' / '}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>{' '}
          · {t('Opuslin 整理')}
        </footer>
      )}
    </section>
  );
}
