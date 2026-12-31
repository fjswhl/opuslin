import { StandLink } from './music/StandLink';
import { FavoriteButton } from './records/Collection';
import { useAlbumIndex } from './repertoire/albumIndex';
import { inCycleOrder } from './repertoire/browseIndex';
import { AlbumLinks } from './repertoire/AlbumLinks';
import { composerHref, replaceUrl } from '../navigation';
import { CatalogFilters, facetLabel } from './discovery/Discovery';
import { formatScoresUrl, parseScoresQuery } from './repertoire/catalogQuery';
import { useListReturn } from './repertoire/useListReturn';
import { scoreFilter } from '../../catalog/filterScores';
import type { Dimension, Selections } from '../../catalog/discovery';
import { getLocale, isChineseLocale, t } from '../i18n';
import { useState, useEffect, useRef } from 'react';
import { ChevronRight, ArrowUpRight } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import {
  bundledScores,
  useScores,
  useCollections,
  composerName,
  label,
  type ComposerCatalogue,
} from '../engine/presets';

const primaryComposers = [
  '周杰伦',
  '林俊杰',
  'Bach',
  'Mozart',
  'Beethoven',
  'Schumann',
  'Liszt',
  'Debussy',
  'Satie',
  'Scarlatti',
  'Chopin',
  'Brahms',
  'Tchaikovsky',
  'Burgmüller',
  'Pianora',
];

export default function Library({
  openScore,
  search,
  clearSearch,
  composers,
}: {
  openScore: (id: string) => void;
  search: string;
  clearSearch?: () => void;
  composers: ComposerCatalogue;
}) {
  const initial = useRef<ReturnType<typeof parseScoresQuery> | null>(null);
  if (!initial.current) initial.current = parseScoresQuery(location.search);
  const [composer, setComposer] = useState(initial.current.composer);
  const [collection, setCollection] = useState(initial.current.collection);
  const [selected, setSelected] = useState<Selections>(initial.current.selected);
  const [pages, setPages] = useState(initial.current.pages);
  const [term, setTerm] = useState(() => search.trim());
  const syncedSearch = useRef<string | null>(location.search);

  if (location.pathname === '/browse/scores' && syncedSearch.current !== location.search) {
    const parsed = parseScoresQuery(location.search);
    syncedSearch.current = location.search;
    setComposer(parsed.composer);
    setCollection(parsed.collection);
    setSelected(parsed.selected);
    setPages(parsed.pages);
  }

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === term) return;
    if (!trimmed) {
      setTerm('');
      setPages(1);
      return;
    }
    const timer = window.setTimeout(() => {
      setTerm(trimmed);
      setPages(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [search, term]);
  const filtered = Object.keys(selected).length > 0 || !!composer;
  function select(d: Dimension, value: string) {
    setPages(1);
    setSelected((previous) => {
      const next = { ...previous };
      if (value) next[d] = value;
      else delete next[d];
      return next;
    });
  }
  function reset() {
    setSelected({});
    setComposer('');
    setCollection('');
    setPages(1);
  }
  const collections = useCollections(composer);
  const scores = useScores(composer, collection, selected, term, pages);
  function chooseComposer(value: string) {
    setCollection('');
    setComposer(value);
    setPages(1);
  }
  function chooseCollection(value: string) {
    setCollection(value);
    setPages(1);
  }
  useEffect(() => {
    if (!scores.loading && !scores.error && scores.pages && scores.pages !== pages) {
      setPages(scores.pages);
    }
  }, [scores.loading, scores.error, scores.pages, pages]);
  useEffect(() => {
    if (location.pathname !== '/browse/scores') return;
    const nextUrl = formatScoresUrl({ composer, collection, selected, term, pages });
    const qIndex = nextUrl.indexOf('?');
    syncedSearch.current = qIndex < 0 ? '' : nextUrl.slice(qIndex);
    replaceUrl(nextUrl);
  }, [composer, collection, selected, term, pages]);
  // Built-in editions are absent from the online catalogue. Apply the same
  // predicates locally without changing the API cursor or the online IDs.
  const match = scoreFilter(selected, term);
  const included = bundledScores.filter(
    (p) =>
      (!composer || p.composer === composer) &&
      (!collection || p.collection === collection) &&
      match({ ...p, title: p.title ?? null, aliases: p.nameEn, collection: p.collection ?? '' }),
  );
  const { index } = useAlbumIndex(!!selected.genre);
  const combined = [...scores.items, ...included];
  const items =
    selected.genre && index
      ? inCycleOrder(
          combined.map((score) => ({
            id: score.id,
            album: index.byScore.get(score.id),
            score,
          })),
          selected.genre,
        ).map((p) => p.score)
      : combined;
  const counts = new Map(composers.items.map((c) => [c.composer, c.pieces]));
  const volumes = new Map(collections.items.map((c) => [c.collection, c.pieces]));
  for (const p of bundledScores) {
    counts.set(p.composer, (counts.get(p.composer) ?? 0) + 1);
    if (p.composer === composer && p.collection)
      volumes.set(p.collection, (volumes.get(p.collection) ?? 0) + 1);
  }
  const hasComposer = composer ? counts.has(composer) : false;
  const hasCollection = collection ? volumes.has(collection) : false;
  useEffect(() => {
    if (
      composer &&
      !composers.loading &&
      !composers.error &&
      composers.items.length > 0 &&
      !hasComposer
    ) {
      setComposer('');
      setCollection('');
      setPages(1);
    }
  }, [composer, composers.loading, composers.error, composers.items.length, hasComposer]);
  useEffect(() => {
    if (composer && collection && !collections.loading && !collections.error && !hasCollection) {
      setCollection('');
      setPages(1);
    }
  }, [composer, collection, collections.loading, collections.error, hasCollection]);
  const remember = useListReturn(false, !scores.loading && items.length > 0);
  const orderedComposers = [
    ...primaryComposers.filter((id) => counts.has(id)),
    ...[...counts.keys()].filter((id) => !primaryComposers.includes(id)),
  ];
  const total = term || Object.keys(selected).length ? scores.total : composers.total;
  const count =
    !term && !Object.keys(selected).length && composer
      ? collection
        ? volumes.get(collection)
        : counts.get(composer)
      : total === undefined
        ? undefined
        : total + included.length;
  const heading =
    [
      collection || composerName(composer),
      facetLabel('period', selected.period),
      facetLabel('genre', selected.genre),
    ]
      .filter(Boolean)
      .join(' · ') || t('精选曲谱');
  return (
    <div className="library">
      <fieldset className="themes" aria-label={t('主题歌单')}>
        {(
          [
            ['genre', 'nocturne', '夜晚聆听'],
            ['level', 'intro', '适合初学者'],
            ['duration', 'short', '3 分钟以内'],
          ] as const
        ).map(([key, value, title]) => (
          <Button
            key={key}
            variant="outline"
            aria-pressed={selected[key] === value}
            onClick={() => {
              setCollection('');
              setComposer('');
              setPages(1);
              setSelected(selected[key] === value ? {} : { [key]: value });
            }}
          >
            {t(title)}
          </Button>
        ))}
      </fieldset>
      <Card asChild className="shelf">
        <section>
          <CatalogFilters
            selected={selected}
            filtered={filtered}
            select={select}
            clear={reset}
            composer={{
              label: '作曲家',
              id: 'catalogComposer',
              value: composer,
              onChange: chooseComposer,
              options: orderedComposers.map((id) => ({
                value: id,
                text: composerName(id) + ' (' + counts.get(id) + ')',
              })),
              retry: composers.error ? composers.more : undefined,
            }}
            collection={
              composer
                ? {
                    label: '作品集',
                    value: collection,
                    onChange: chooseCollection,
                    options: [...volumes].map(([value, n]) => ({
                      value,
                      text: value + ' (' + n + ')',
                    })),
                    disabled: collections.loading && !collections.items.length,
                    retry: collections.error ? collections.more : undefined,
                  }
                : undefined
            }
          />
          <header>
            <div className="shelf-title">
              <h2>{heading}</h2>
              <span aria-live="polite">
                {count === undefined ? '…' : count === 1 ? t('1 部作品') : t('{0} 部作品', count)}
              </span>
            </div>
            {collection && <AlbumLinks composer={composer} collection={collection} />}
            {composer && (
              <Button asChild variant="ghost">
                <a href={composerHref(composer)}>
                  {t('作曲家主页')}
                  <ArrowUpRight aria-hidden />
                </a>
              </Button>
            )}
            {!filtered && !term && (
              <div className="catalog-starter">
                <span>{t('初次体验 · 月光小品')}</span>
                <Button size="sm" variant="secondary" onClick={() => openScore('short_etude')}>
                  {t('打开乐谱')}
                  <ArrowUpRight aria-hidden="true" />
                </Button>
              </div>
            )}
          </header>
          <div className="score-grid" aria-busy={scores.loading}>
            {items.map((p) => {
              const zh = isChineseLocale(getLocale());
              const name = label(p, 'displayName') || label(p, 'name');
              const credit = label(p, 'credit') || composerName(p.composer);
              const headingText = zh ? name : p.title || name;
              const subText = p.scoreType
                ? credit
                : zh
                  ? p.title && p.title !== name
                    ? p.title + ' · ' + credit
                    : credit
                  : name !== headingText
                    ? name + ' · ' + credit
                    : credit;
              return (
                <div key={p.id} className="catalog-row">
                  <Button
                    id={'score-' + p.id}
                    variant="ghost"
                    className="score-card grid w-full justify-items-stretch h-auto whitespace-normal font-normal"
                    data-source={bundledScores.includes(p) ? 'bundled' : 'online'}
                    data-score={p.id}
                    onClick={(e) => {
                      remember(e);
                      openScore(p.id);
                    }}
                  >
                    <span className="catalogue-no whitespace-nowrap">
                      {bundledScores.includes(p) ? t('内置') : String(p.number).padStart(3, '0')}
                    </span>
                    <span className="min-w-0">
                      <span className="score-card-title">{headingText}</span>
                      <span className="score-card-subtitle">{subText}</span>
                    </span>
                    <span className="type">
                      {p.scoreType ? label(p, 'subtitle') : t('钢琴独奏')}
                    </span>
                    <span className="bars">
                      {(p.bars ?? 0) > 0 ? `${p.bars} ${t('小节')}` : ''}
                    </span>
                    <span className="go" aria-hidden="true">
                      <ChevronRight />
                    </span>
                  </Button>
                  <StandLink id={p.id} name={name} />
                  <FavoriteButton score={p} />
                </div>
              );
            })}
          </div>
          <div className="sr-only" role="status" aria-live="polite">
            {scores.loading
              ? t('正在读取曲谱目录…')
              : !scores.error && !items.length
                ? t('没有符合这些条件的曲谱。')
                : ''}
          </div>
          {!scores.loading && !scores.error && !items.length && (
            <div className="library-empty">
              <p>{t('没有符合这些条件的曲谱。')}</p>
              {(filtered || (term && clearSearch)) && (
                <div className="library-empty-actions">
                  {filtered && (
                    <Button size="sm" variant="outline" onClick={reset}>
                      {t('清除筛选')}
                    </Button>
                  )}
                  {term && clearSearch && (
                    <Button size="sm" variant="outline" onClick={clearSearch}>
                      {t('清除搜索')}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
          {scores.loading && (
            <div className="library-skeleton" aria-hidden="true">
              {[0, 1, 2, 3].map((row) => (
                <div className="library-skeleton-row" key={row}>
                  <i />
                  <span>
                    <i />
                    <i className="short" />
                  </span>
                  <i />
                </div>
              ))}
            </div>
          )}
          <div className="shelf-more">
            {(scores.next !== null || scores.error) && (
              <Button size="sm" variant="outline" disabled={scores.loading} onClick={scores.more}>
                {scores.error ? t('重试') : t('更多曲谱')}
              </Button>
            )}
          </div>
        </section>
      </Card>

      {!Object.keys(selected).length && composer === '林俊杰' && (
        <p className="library-note">
          <a href="/presets/mandopop/林俊杰 - 江南（前奏）.pdf" target="_blank" rel="noreferrer">
            {t('林俊杰《江南》前奏 · Sheen 改编 · 查看 4 小节 PDF ↗')}
          </a>
        </p>
      )}
    </div>
  );
}
