import { useState } from 'react';
import {
  ArrowUpRight,
  AudioLines,
  BookOpen,
  ChevronRight,
  Mic,
  Play,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import showcase from '../../../catalog/works/discover-showcase.json';
import { composerName } from '../../engine/presets';
import { t, useLocale } from '../../i18n';
import type { MessageKey } from '../../i18n/catalog';
import { composerHref } from '../../navigation';
import type { AlbumPlayback } from '../../store/useScoreStore';
import { loadAlbumIndex } from '../repertoire/albumIndex';
import { Button } from '../ui/button';
import { Jacket } from './Artwork';
import type { EditionArt } from './coverDesign';
import './discover.css';

declare const __CATALOGUE_TOTALS__: number[];

interface Props {
  openScore: (id: string, play?: boolean, playback?: AlbumPlayback) => void;
  importScore: () => void;
  pipelineBusy: boolean;
}

const eraSpecs = [
  {
    id: 'baroque',
    years: '≈ 1600–1750',
    label: '巴洛克时期',
    zh: '巴赫、斯卡拉蒂等复调与键盘名作',
    en: 'Bach, Scarlatti and Baroque keyboard works',
  },
  {
    id: 'classical',
    years: '≈ 1750–1820',
    label: '古典时期',
    zh: '莫扎特、贝多芬奏鸣曲与古典变奏',
    en: 'Mozart, Beethoven and Classical sonatas',
  },
  {
    id: 'romantic',
    years: '≈ 1820–1900',
    label: '浪漫时期',
    zh: '肖邦、舒曼、李斯特的诗意与炫技',
    en: 'Chopin, Schumann, Liszt and Romantic miniatures',
  },
  {
    id: 'modern',
    years: '1900–',
    label: '1900 年以来',
    zh: '德彪西、萨蒂、拉赫玛尼诺夫的现代音色',
    en: 'Debussy, Satie, Rachmaninoff and modern colour',
  },
] as const;

const quickGenres: readonly [string, MessageKey][] = [
  ['nocturne', '夜曲'],
  ['sonata', '奏鸣曲'],
  ['prelude', '前奏曲'],
  ['study', '练习曲'],
  ['waltz', '圆舞曲'],
  ['impromptu', '即兴曲'],
  ['suite', '组曲'],
  ['variation', '变奏曲'],
];

export default function DiscoverShowcase({ openScore, importScore, pipelineBusy }: Props) {
  const locale = useLocale();
  const chinese = locale === 'zh-CN';
  const bi = (zh: string, en: string) => (chinese ? zh : en);
  const [startingCycle, setStartingCycle] = useState('');

  async function playCycle(cycleId: string) {
    setStartingCycle(cycleId);
    try {
      const index = await loadAlbumIndex();
      const album = index.cycles.get(cycleId);
      if (!album) return;
      const ids = album.tracks.flatMap((track) => (track.scores.length ? [track.scores[0][0]] : []));
      if (ids.length) {
        openScore(ids[0], true, {
          albumId: album.id,
          ids,
          continuous: true,
          daCapo: album.daCapo,
        });
      }
    } finally {
      setStartingCycle((current) => (current === cycleId ? '' : current));
    }
  }

  return (
    <div className="discover-magazine">
      <section className="discover-section discover-guides" aria-labelledby="discover-guides-heading">
        <div className="discover-section-head">
          <div>
            <div className="kicker">
              <i className="press-dot" />
              SEE THE MUSIC
            </div>
            <h2 id="discover-guides-heading">{t('跟着谱听')}</h2>
            <p className="discover-section-lead">
              {bi(
                '在乐谱与和声中，听懂决定性的几小节',
                'Follow the notation and harmony through the passages that make each piece sing',
              )}
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <a href="#browse/themes">
              {t('更多主题')}
              <ChevronRight aria-hidden />
            </a>
          </Button>
        </div>
        <div className="guide-grid">
          {showcase.guides.map((guide, idx) => {
            const pieceName = chinese ? guide.pieceZh : guide.pieceEn;
            return (
              <article className="guide-card" key={guide.scoreId}>
                <a
                  className="guide-main"
                  href={'#albums/' + guide.albumId + '?track=' + guide.position}
                >
                  <Jacket
                    albumId={guide.cover.albumId}
                    art={guide.cover.art as EditionArt}
                    title={guide.cover.title}
                    subtitle={guide.cover.subtitle}
                  />
                  <span className="guide-copy">
                    <span className="guide-eyebrow">
                      <b>{String(idx + 1).padStart(2, '0')}</b>
                      <span>
                        {composerName(guide.composer)} · {pieceName}
                      </span>
                    </span>
                    <strong>{t(guide.title as MessageKey)}</strong>
                    <span className="guide-note">{t(guide.note as MessageKey)}</span>
                  </span>
                </a>
                <div className="guide-actions">
                  <Button
                    className="guide-play"
                    variant="secondary"
                    size="sm"
                    aria-label={t('跟谱听《{0}》', pieceName)}
                    onClick={() =>
                      openScore(guide.scoreId, true, { ids: [guide.scoreId], continuous: false })
                    }
                  >
                    <BookOpen aria-hidden />
                    {t('跟谱听')}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="discover-section discover-cycles" aria-labelledby="discover-cycles-heading">
        <div className="discover-section-head">
          <div>
            <div className="kicker">
              <i className="press-dot" />
              COMPLETE CYCLES
            </div>
            <h2 id="discover-cycles-heading">{t('整套听')}</h2>
            <p className="discover-section-lead">
              {bi('按原出版顺序连播整套名作', 'Complete sets played continuously in published order')}
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <a href="#browse/sets">
              {t('查看全部')}
              <ChevronRight aria-hidden />
            </a>
          </Button>
        </div>
        <div className="cycle-shelf">
          {showcase.cycles.map((cycle) => {
            const composer = composerName(cycle.composer);
            const title = chinese ? cycle.name : cycle.en;
            const caption =
              cycle.id === 'chopin-nocturnes'
                ? t('从 Op. 9 到遗作')
                : cycle.id.endsWith('-sonatas')
                  ? bi(`${cycle.volumes} 辑 · ${cycle.tracks} 乐章`, `${cycle.volumes} volumes · ${cycle.tracks} movements`)
                  : bi(`${cycle.volumes} 辑 · ${cycle.tracks} 首`, `${cycle.volumes} volumes · ${cycle.tracks} pieces`);
            return (
              <article className="cycle-card" key={cycle.id}>
                <a className="cycle-link" href={'#albums/' + cycle.id}>
                  <span
                    className="cycle-stack"
                    data-count={cycle.covers.length}
                    aria-hidden="true"
                  >
                    {cycle.covers.map((cover, i) => (
                      <Jacket
                        key={cover.albumId + '-' + i}
                        albumId={cover.albumId}
                        art={cover.art as EditionArt}
                        title={cover.title}
                        subtitle={cover.subtitle}
                      />
                    ))}
                  </span>
                  <span className="cycle-meta">
                    <span className="cycle-artist">{composer}</span>
                    <strong>{title}</strong>
                    <small>{caption}</small>
                  </span>
                </a>
                <Button
                  className="cycle-play"
                  variant="secondary"
                  size="icon"
                  disabled={startingCycle === cycle.id}
                  aria-label={bi(
                    `播放整套《${composer} · ${title}》`,
                    `Play complete ${composer} · ${title}`,
                  )}
                  onClick={() => void playCycle(cycle.id)}
                >
                  <Play fill="currentColor" aria-hidden />
                </Button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="discover-section discover-browse" aria-labelledby="discover-archive-heading">
        <div className="discover-section-head">
          <div>
            <div className="kicker">
              <i className="press-dot" />
              THE ARCHIVE
            </div>
            <h2 id="discover-archive-heading">
              <a className="picks-link" href="#browse">
                {t('曲库')} <ArrowUpRight aria-hidden />
              </a>
            </h2>
            <p className="discover-section-lead">
              {bi(
                `收录 ${__CATALOGUE_TOTALS__[0].toLocaleString(locale)} 部作品 · ${showcase.stats.playablePieces.toLocaleString(locale)} 首可听 · ${showcase.stats.composers.toLocaleString(locale)} 位作曲家`,
                `${__CATALOGUE_TOTALS__[0].toLocaleString(locale)} works · ${showcase.stats.playablePieces.toLocaleString(locale)} playable pieces · ${showcase.stats.composers.toLocaleString(locale)} composers`,
              )}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <a href="#browse">
              {t('浏览曲库')}
              <ChevronRight aria-hidden />
            </a>
          </Button>
        </div>

        <div className="discover-subblock">
          <div className="discover-subhead">
            <h3>{bi('四个时期的钢琴声', 'Four eras of piano repertoire')}</h3>
            <Button asChild variant="ghost" size="sm">
              <a href="#browse/periods">
                {t('按时期')}
                <ChevronRight aria-hidden />
              </a>
            </Button>
          </div>
          <div className="era-grid">
            {eraSpecs.map((era) => {
              const countText = t('{0} 首可听', showcase.eras[era.id].toLocaleString(locale));
              return (
                <a
                  key={era.id}
                  className="era-card"
                  data-era={era.id}
                  href={'#browse/period/' + era.id}
                  aria-label={bi(`浏览${t(era.label)}，${countText}`, `Browse ${t(era.label)}, ${countText}`)}
                >
                  <span className="era-top">
                    <span className="era-years">{era.years}</span>
                    <ArrowUpRight className="era-arrow" aria-hidden />
                  </span>
                  <strong>{t(era.label)}</strong>
                  <span className="era-summary">{bi(era.zh, era.en)}</span>
                  <small>{countText}</small>
                </a>
              );
            })}
          </div>
        </div>

        <div className="discover-subblock">
          <div className="discover-subhead">
            <h3>{bi('代表作曲家', 'Featured composers')}</h3>
            <Button asChild variant="ghost" size="sm">
              <a href="#composers">
                {bi(
                  `全部 ${showcase.stats.composers.toLocaleString(locale)} 位作曲家`,
                  `All ${showcase.stats.composers.toLocaleString(locale)} composers`,
                )}
                <ChevronRight aria-hidden />
              </a>
            </Button>
          </div>
          <div className="cabinet-grid">
            {showcase.composers.map((composer) => (
              <a
                key={composer.id}
                className="cabinet-card"
                href={composerHref(composer.id)}
              >
                <span className="cabinet-thumb">
                  <Jacket
                    albumId={composer.cover.albumId}
                    art={composer.cover.art as EditionArt}
                    title={composer.cover.title}
                    subtitle={composer.cover.subtitle}
                  />
                </span>
                <span className="cabinet-info">
                  <strong>{chinese ? composer.zh : composer.id}</strong>
                  <em>{composer.full}</em>
                  <small>
                    {t('{0} 首可听', composer.pieces)} · {t('{0} 个作品集', composer.albums)}
                  </small>
                </span>
                <ChevronRight size={16} aria-hidden />
              </a>
            ))}
          </div>
        </div>

        <div className="discover-genres-bar">
          <span className="discover-genres-label">{bi('按体裁快速进入', 'Explore by form')}</span>
          <div className="discover-genres-list">
            {quickGenres.map(([id, label]) => (
              <Button key={id} asChild variant="secondary" size="sm">
                <a href={'#browse/genre/' + id}>{t(label)}</a>
              </Button>
            ))}
            <Button asChild variant="ghost" size="sm">
              <a href="#browse/genres">
                {t('全部体裁')}
                <ChevronRight aria-hidden />
              </a>
            </Button>
          </div>
        </div>

        <div className="discover-workshop">
          <div className="workshop-copy">
            <div className="kicker">
              <i className="press-dot" />
              {bi('演奏台与工具', 'Studio & tools')}
            </div>
            <h3>{bi('带上你的乐谱，或从录音开始', 'Bring your own score, or start from a recording')}</h3>
            <p>
              {bi(
                '在浏览器中直接导入乐谱生成演奏、从钢琴录音提取乐谱，或按调性与难度精确筛选曲库。',
                'Import a score to render an expressive performance in your browser, transcribe a piano recording, or filter the catalogue by key and difficulty.',
              )}
            </p>
          </div>
          <div className="workshop-actions">
            <Button disabled={pipelineBusy} onClick={importScore}>
              <Plus aria-hidden />
              {bi('导入一份乐谱', 'Import a score')}
            </Button>
            <Button asChild variant="outline">
              <a href="#identify">
                <Mic aria-hidden />
                {t('听音识曲')}
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href="#transcribe">
                <AudioLines aria-hidden />
                {t('从录音制谱')}
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href="#browse/scores">
                <SlidersHorizontal aria-hidden />
                {t('筛选曲谱')}
              </a>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
