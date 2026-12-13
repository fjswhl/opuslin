import { FavoriteButton } from './records/Collection';
import { AlbumLinks } from './repertoire/AlbumLinks';
import { useRecords } from '../store/recordPlayer';
import { CatalogFilters, LibraryViews, PracticeGoals, facetLabel, type Mode } from './discovery/Discovery';
import { StudyClips } from './discovery/StudyClips';
import type { Dimension, Selections } from '../../catalog/discovery';
import { t } from '../i18n';
import { Fragment, useState, useEffect } from 'react';
import { ChevronRight, ArrowUpRight } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { useScores, useComposers, useCollections, composerName, label } from '../engine/presets';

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

export function Library({ openScore, search }: { openScore: (id: string) => void; search: string }) {
  const [composer, setComposer] = useState('');
  const [collection, setCollection] = useState('');
  const [mode, setMode] = useState<Mode>('browse');
  const [goal, setGoal] = useState('');
  const [selected, setSelected] = useState<Selections>({});
  const [term, setTerm] = useState(search);
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 220);
    return () => clearTimeout(timer);
  }, [search]);
  function stopStudy() {
    const current = useRecords.getState();
    if (current.practice && current.playing) current.pause();
  }
  const browsing = mode === 'browse';
  const practice = mode === 'practice';
  const filtered = Object.keys(selected).length > 0 || !!composer;
  function select(d: Dimension, value: string) {
    stopStudy();
    setSelected((previous) => {
      const next = { ...previous };
      if (value) next[d] = value;
      else delete next[d];
      return next;
    });
  }
  function reset() {
    stopStudy();
    setSelected({});
    setComposer('');
    setCollection('');
  }
  const collections = useCollections(composer);
  const scores = useScores(
    browsing ? composer : '',
    browsing ? collection : '',
    browsing ? selected : practice && goal ? { goal } : {},
    browsing ? '' : mode,
    term,
  );
  function chooseComposer(value: string) {
    stopStudy();
    setCollection('');
    setComposer(value);
  }
  const composers = useComposers();
  const counts = new Map(composers.items.map((c) => [c.composer, c.pieces]));
  const orderedComposers = [
    ...primaryComposers.filter((id) => counts.has(id)),
    ...composers.items.map((entry) => entry.composer).filter((id) => !primaryComposers.includes(id)),
  ];
  const count =
    term || !browsing || Object.keys(selected).length
      ? scores.total
      : collection
        ? collections.items.find((c) => c.collection === collection)?.pieces
        : composer
          ? counts.get(composer)
          : composers.total;
  const browseHeading =
    [
      collection || composerName(composer),
      facetLabel('period', selected.period),
      facetLabel('genre', selected.genre),
    ]
      .filter(Boolean)
      .join(' · ') || t('精选曲谱');
  const heading = browsing
    ? browseHeading
    : practice
      ? facetLabel('goal', goal) || t('练习片段')
      : t('同一句，三种收尾');

  return (
    <div className="library">
      {browsing&&<div className="themes" role="group" aria-label={t('主题歌单')}>
        <Button asChild variant="secondary"><a href="#works">{t('作品目录')}<ChevronRight /></a></Button>
        <Button asChild variant="secondary"><a href="#albums">{t('作品集')}<ChevronRight /></a></Button>
        {([['genre','nocturne','夜晚聆听'],['level','intro','适合初学者'],['duration','short','3 分钟以内']] as const).map(([key,value,title])=>
          <Button key={key} variant="outline" aria-pressed={selected[key]===value}
            onClick={()=>{stopStudy();setCollection('');setComposer('');setSelected(selected[key]===value?{}:{[key]:value})}}>{t(title)}</Button>)}
      </div>}
      <LibraryViews
        mode={mode}
        change={(next) => {
          stopStudy();
          setMode(next);
        }}
      />
      <Card asChild className="shelf">
        <section>
          {browsing && (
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
                      onChange: (value) => {
                        stopStudy();
                        setCollection(value);
                      },
                      options: collections.items.map((c) => ({
                        value: c.collection,
                        text: c.collection + ' (' + c.pieces + ')',
                      })),
                      disabled: collections.loading && !collections.items.length,
                      retry: collections.error ? collections.more : undefined,
                    }
                  : undefined
              }
            />
          )}
          {practice && (
            <PracticeGoals
              value={goal}
              choose={(value) => {
                stopStudy();
                setGoal(value);
              }}
            />
          )}
          <header>
            <div className="shelf-title">
              <h2>{heading}</h2>
              <span aria-live="polite">
                {count === undefined ? '…' : count === 1 ? t('1 部作品') : t('{0} 部作品', count)}
              </span>
            </div>
            {browsing && collection && <AlbumLinks composer={composer} collection={collection} />}
            {browsing && !filtered && !term && (
              <div className="catalog-starter">
                <span>{t('初次体验 · 月光小品')}</span>
                <Button size="sm" variant="secondary" onClick={() => openScore('short_etude')}>
                  {t('打开乐谱')}
                  <ArrowUpRight aria-hidden="true" />
                </Button>
              </div>
            )}
          </header>
          {mode === 'compare' && (
            <p className="comparison-note">{t('听巴赫怎样回到主和弦。切换三个版本，比较句尾放慢的位置。')}</p>
          )}
          <div className="score-grid" aria-busy={scores.loading}>
            {scores.items.map((p) => {
              const name = label(p, 'displayName') || label(p, 'name');
              const credit = label(p, 'credit') || composerName(p.composer);
              return (
                <Fragment key={p.id}>
                  <div className="catalog-row">
                    <button className="score-card" onClick={() => openScore(p.id)}>
                      <span className="catalogue-no">{String(p.number).padStart(3, '0')}</span>
                      <span>
                        <h3>{p.title || label(p, 'name')}</h3>
                        <p>{p.scoreType ? credit : name + ' · ' + credit}</p>
                      </span>
                      <span className="type">{p.scoreType ? label(p, 'subtitle') : t('钢琴独奏')}</span>
                      <span className="bars">{(p.bars ?? 0) > 0 ? `${p.bars} ${t('小节')}` : ''}</span>
                      <span className="go" aria-hidden="true">
                        <ChevronRight />
                      </span>
                    </button>
                    <FavoriteButton score={p} />
                  </div>
                  {(!browsing || selected.goal) && (
                    <StudyClips
                      score={p.id}
                      goal={browsing ? selected.goal : practice ? goal : undefined}
                      compare={mode === 'compare'}
                    />
                  )}
                </Fragment>
              );
            })}
          </div>
          {!scores.loading && !scores.error && !scores.items.length && (
            <p className="discovery-empty" role="status">
              {t('没有符合这些条件的曲谱。')}
            </p>
          )}
          {scores.loading && (
            <p role="status" className="muted" style={{ padding: '12px 0' }}>
              {t('正在读取曲谱目录…')}
            </p>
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

      {browsing && !Object.keys(selected).length && (composer === '' || composer === '林俊杰') && (
        <p className="library-note">
          <a href="/presets/mandopop/林俊杰 - 江南（前奏）.pdf" target="_blank" rel="noreferrer">
            {t('林俊杰《江南》前奏 · Sheen 改编 · 查看 4 小节 PDF ↗')}
          </a>
        </p>
      )}
    </div>
  );
}
