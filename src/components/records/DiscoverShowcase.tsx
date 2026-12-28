import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  ChevronRight,
  LoaderCircle,
  Mic,
  Play,
  Plus,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import showcase from '../../../catalog/works/discover-showcase.json';
import { composerName } from '../../engine/presets';
import { t, useLocale } from '../../i18n';
import type { MessageKey } from '../../i18n/catalog';
import { composerHref, playlistHref } from '../../navigation';
import type { AlbumPlayback } from '../../store/useScoreStore';
import {
  guideHref,
  localizeGuideText,
  localizeSetText,
  setHref,
} from '../repertoire/editorialCatalog';
import {
  useCuratedSetStarter,
  useFeaturedGuides,
  useFeaturedSets,
} from '../repertoire/useEditorialDiscovery';
import {
  localizePlaylistText,
  playlistCategoryLabel,
} from '../repertoire/playlistCatalog';
import {
  useCuratedPlaylistStarter,
  useFeaturedPlaylists,
  useRandomLibraryStarter,
} from '../repertoire/usePlaylistDiscovery';
import { PlaylistStarterAlert } from '../repertoire/PlaylistStarterAlert';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Jacket } from './Artwork';
import HolidayEgg, { isChristmasEggActive } from './HolidayEgg';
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
    label: '巴洛克时期' as MessageKey,
    summary: '巴赫、斯卡拉蒂等复调与键盘名作' as MessageKey,
  },
  {
    id: 'classical',
    years: '≈ 1750–1820',
    label: '古典时期' as MessageKey,
    summary: '莫扎特、贝多芬奏鸣曲与古典变奏' as MessageKey,
  },
  {
    id: 'romantic',
    years: '≈ 1820–1900',
    label: '浪漫时期' as MessageKey,
    summary: '肖邦、舒曼、李斯特的诗意与炫技' as MessageKey,
  },
  {
    id: 'modern',
    years: '1900–',
    label: '1900 年以来' as MessageKey,
    summary: '德彪西、萨蒂、拉赫玛尼诺夫的现代音色' as MessageKey,
  },
] as const;

const quickGenres: readonly [string, MessageKey][] = [
  ['nocturne', '体裁：夜曲'],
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
  const { playlists, totalPlaylists } = useFeaturedPlaylists();
  const { sets: featuredSets } = useFeaturedSets();
  const { guides: featuredGuides } = useFeaturedGuides();
  const {
    startingPlaylist,
    startPlaylist: startCuratedPlaylist,
    retryPlaylist,
    playlistError,
    clearPlaylistError,
  } = useCuratedPlaylistStarter(openScore);
  const {
    startingSet,
    startSet,
    retrySet,
    setError,
    clearSetError,
  } = useCuratedSetStarter(openScore);
  const {
    roaming,
    startRandomLibrary,
    roamError,
    clearRoamError,
  } = useRandomLibraryStarter(openScore);

  function clearPlaybackErrors() {
    clearPlaylistError();
    clearSetError();
    clearRoamError();
  }

  async function playCuratedPlaylist(playlistId: string) {
    clearPlaybackErrors();
    await startCuratedPlaylist(playlistId);
  }

  async function retryCuratedPlaylist() {
    clearSetError();
    clearRoamError();
    await retryPlaylist();
  }

  async function playCuratedSet(setId: string, albumId: string) {
    clearPlaybackErrors();
    await startSet(setId, albumId);
  }

  async function retryCuratedSet() {
    clearPlaylistError();
    clearRoamError();
    await retrySet();
  }

  async function startRandomAll() {
    clearPlaybackErrors();
    await startRandomLibrary();
  }
  const [christmas, setChristmas] = useState(() => isChristmasEggActive());
  const [holidaySlot, setHolidaySlot] = useState<HTMLElement | null>(() =>
    typeof document !== 'undefined' ? document.getElementById('discover-holiday-slot') : null,
  );
  useEffect(() => {
    if (!holidaySlot) setHolidaySlot(document.getElementById('discover-holiday-slot'));
    const timer = window.setInterval(() => setChristmas(isChristmasEggActive()), 60000);
    return () => clearInterval(timer);
  }, [holidaySlot]);

  const holidayCard = christmas ? <HolidayEgg openScore={openScore} /> : null;

  return (
    <div className="discover-magazine">
      {holidayCard && (holidaySlot ? createPortal(holidayCard, holidaySlot) : holidayCard)}
      <section
        className="discover-section discover-playlists"
        aria-labelledby="discover-playlists-heading"
      >
        <div className="discover-section-head">
          <div>
            <div className="kicker">
              <i className="press-dot" />
              {t('精选歌单')}
            </div>
            <h2 id="discover-playlists-heading">
              <a className="picks-link" href="/playlists">
                {t('精选播放列表')} <ArrowUpRight aria-hidden />
              </a>
            </h2>
            <p className="discover-section-lead">
              {t('按心情、场景与风格编排的钢琴歌单，一键连播、随时跟谱')}
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <a href="/playlists">
              {t('全部 {0} 个播放列表', totalPlaylists)}
              <ChevronRight aria-hidden />
            </a>
          </Button>
        </div>
        <PlaylistStarterAlert
          error={playlistError}
          busy={Boolean(startingPlaylist)}
          onRetry={() => void retryCuratedPlaylist()}
          onDismiss={clearPlaylistError}
          className="mb-4"
        />
        <div className="discover-playlist-grid">
          {playlists.map((playlist) => {
            const title = localizePlaylistText(playlist, 'title', locale);
            const tagline = localizePlaylistText(playlist, 'tagline', locale);
            const category = playlistCategoryLabel(playlist.category);
            const cardStyle = { '--playlist-accent': playlist.accent } as CSSProperties;
            return (
              <article className="discover-playlist-card" style={cardStyle} key={playlist.id}>
                <a className="discover-playlist-link" href={playlistHref(playlist.id)}>
                  <div className="discover-playlist-top">
                    <span className="discover-playlist-stack" aria-hidden="true">
                      {playlist.covers.map((cover, i) => (
                        <Jacket
                          key={cover.albumId + '-' + i}
                          albumId={cover.albumId}
                          art={cover.art as EditionArt}
                          title={cover.title}
                          subtitle={cover.subtitle}
                        />
                      ))}
                    </span>
                    <div className="discover-playlist-head">
                      <span className="discover-playlist-cat">
                        <span className="discover-playlist-dot" aria-hidden="true" />
                        <span>{category}</span>
                      </span>
                      <strong>{title}</strong>
                    </div>
                  </div>
                  <p className="discover-playlist-tagline">{tagline}</p>
                  <div className="discover-playlist-meta">
                    <span className="whitespace-nowrap">{t('{0} 首可听', playlist.trackCount)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">
                      {t('约 {0} 分钟', playlist.estimatedMinutes)}
                    </span>
                  </div>
                </a>
                <Button
                  className="discover-playlist-play"
                  variant="secondary"
                  size="icon"
                  disabled={startingPlaylist === playlist.id}
                  aria-label={t('播放《{0}》', title)}
                  onClick={() => void playCuratedPlaylist(playlist.id)}
                >
                  {startingPlaylist === playlist.id ? (
                    <LoaderCircle className="spin" aria-hidden />
                  ) : (
                    <Play fill="currentColor" aria-hidden />
                  )}
                </Button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="discover-section discover-guides" aria-labelledby="discover-guides-heading">
        <div className="discover-section-head">
          <div>
            <div className="kicker">
              <i className="press-dot" />
              {t('看见乐谱')}
            </div>
            <h2 id="discover-guides-heading">{t('跟着谱听')}</h2>
            <p className="discover-section-lead">
              {t('在乐谱与和声中，听懂决定性的几小节')}
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <a href="/browse/themes">
              {t('更多主题')}
              <ChevronRight aria-hidden />
            </a>
          </Button>
        </div>
        <div className="guide-grid">
          {featuredGuides.map((guide, idx) => {
            const pieceName = localizeGuideText(guide, 'piece', locale);
            const title = localizeGuideText(guide, 'title', locale);
            const note = localizeGuideText(guide, 'note', locale);
            return (
              <article className="guide-card" key={guide.id}>
                <a className="guide-main" href={guideHref(guide)}>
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
                    <strong>{title}</strong>
                    <span className="guide-note">{note}</span>
                  </span>
                </a>
                <div className="guide-actions">
                  <Button
                    className="guide-play"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      clearPlaybackErrors();
                      openScore(guide.scoreId, true, { ids: [guide.scoreId], continuous: false });
                    }}
                  >
                    <BookOpen aria-hidden />
                    {t('跟谱听')}
                    <span className="sr-only"> {pieceName}</span>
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
              {t('完整套曲')}
            </div>
            <h2 id="discover-cycles-heading">{t('整套听')}</h2>
            <p className="discover-section-lead">
              {t('按原出版顺序连播整套名作')}
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <a href="/browse/sets">
              {t('查看全部')}
              <ChevronRight aria-hidden />
            </a>
          </Button>
        </div>
        {setError && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle aria-hidden />
            <AlertDescription>{t('作品集加载失败。')}</AlertDescription>
            <AlertActions>
              <Button
                variant="outline"
                size="sm"
                disabled={Boolean(startingSet)}
                onClick={() => void retryCuratedSet()}
              >
                {t('重试')}
              </Button>
              <Button variant="ghost" size="sm" onClick={clearSetError}>
                {t('关闭')}
              </Button>
            </AlertActions>
          </Alert>
        )}
        <div className="cycle-shelf">
          {featuredSets.map((set) => {
            const composer = composerName(set.composer);
            const title = localizeSetText(set, 'title', locale);
            const caption = localizeSetText(set, 'caption', locale);
            return (
              <article className="cycle-card" key={set.id}>
                <a className="cycle-link" href={setHref(set)}>
                  <span
                    className="cycle-stack"
                    data-count={set.covers.length}
                    aria-hidden="true"
                  >
                    {set.covers.map((cover, i) => (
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
                  disabled={startingSet === set.id}
                  aria-label={t('播放整套《{0} · {1}》', composer, title)}
                  onClick={() => void playCuratedSet(set.id, set.albumId)}
                >
                  {startingSet === set.id ? (
                    <LoaderCircle className="spin" aria-hidden />
                  ) : (
                    <Play fill="currentColor" aria-hidden />
                  )}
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
              {t('钢琴档案馆')}
            </div>
            <h2 id="discover-archive-heading">
              <a className="picks-link" href="/browse">
                {t('曲库')} <ArrowUpRight aria-hidden />
              </a>
            </h2>
            <p className="discover-section-lead">
              {t(
                '收录 {0} 部作品 · {1} 首可听 · {2} 位作曲家',
                __CATALOGUE_TOTALS__[0].toLocaleString(locale),
                showcase.stats.playablePieces.toLocaleString(locale),
                showcase.stats.composers.toLocaleString(locale),
              )}
            </p>
          </div>
          <div className="discover-head-actions">
            <Button
              variant="secondary"
              size="sm"
              disabled={roaming}
              onClick={() => void startRandomAll()}
            >
              {roaming ? <LoaderCircle className="spin" aria-hidden /> : <Shuffle aria-hidden />}
              {t('随机听全库')}
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href="/browse">
                {t('浏览曲库')}
                <ChevronRight aria-hidden />
              </a>
            </Button>
          </div>
        </div>
        {Boolean(roamError) && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle aria-hidden />
            <AlertDescription>{t('作品目录加载失败。')}</AlertDescription>
            <AlertActions>
              <Button
                variant="outline"
                size="sm"
                disabled={roaming}
                onClick={() => void startRandomAll()}
              >
                {t('重试')}
              </Button>
              <Button variant="ghost" size="sm" onClick={clearRoamError}>
                {t('关闭')}
              </Button>
            </AlertActions>
          </Alert>
        )}

        <div className="discover-subblock">
          <div className="discover-subhead">
            <h3>{t('四个时期的钢琴声')}</h3>
            <Button asChild variant="ghost" size="sm">
              <a href="/browse/periods">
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
                  href={'/browse/period/' + era.id}
                >
                  <span className="era-top">
                    <span className="era-years">{era.years}</span>
                    <ArrowUpRight className="era-arrow" aria-hidden />
                  </span>
                  <strong>{t(era.label)}</strong>
                  <span className="era-summary">{t(era.summary)}</span>
                  <small>{countText}</small>
                </a>
              );
            })}
          </div>
        </div>

        <div className="discover-subblock">
          <div className="discover-subhead">
            <h3>{t('代表作曲家')}</h3>
            <Button asChild variant="ghost" size="sm">
              <a href="/composers">
                {t('全部 {0} 位作曲家', showcase.stats.composers.toLocaleString(locale))}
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
                  <strong>{composerName(composer.id)}</strong>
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
          <span className="discover-genres-label">{t('按体裁快速进入')}</span>
          <div className="discover-genres-list">
            {quickGenres.map(([id, label]) => (
              <Button key={id} asChild variant="secondary" size="sm">
                <a href={'/browse/genre/' + id}>{t(label)}</a>
              </Button>
            ))}
            <Button asChild variant="ghost" size="sm">
              <a href="/browse/genres">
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
              {t('演奏台与工具')}
            </div>
            <h3>{t('带上你的乐谱，或从录音开始')}</h3>
            <p>
              {t('在浏览器中免费导入自己的乐谱、听音识别钢琴曲目，或从录音自动提取乐谱。')}
            </p>
          </div>
          <div className="workshop-actions">
            <Button disabled={pipelineBusy} onClick={importScore}>
              <Plus aria-hidden />
              {t('导入一份乐谱')}
            </Button>
            <Button asChild variant="outline">
              <a href="/identify">
                <Mic aria-hidden />
                {t('听音识曲')}
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href="/transcribe">
                <AudioLines aria-hidden />
                {t('从录音制谱')}
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href="/browse/scores">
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
