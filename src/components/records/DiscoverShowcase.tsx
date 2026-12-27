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
  localizePlaylistText,
  playlistCategoryLabel,
} from '../repertoire/playlistCatalog';
import {
  useCuratedPlaylistStarter,
  useFeaturedPlaylists,
  useRandomLibraryStarter,
} from '../repertoire/usePlaylistDiscovery';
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
  const [startingCycle, setStartingCycle] = useState('');
  const [failedCycleId, setFailedCycleId] = useState<string | null>(null);
  const [failedPlaylistId, setFailedPlaylistId] = useState<string | null>(null);
  const { playlists, totalPlaylists } = useFeaturedPlaylists();
  const {
    startingPlaylist,
    startPlaylist: startCuratedPlaylist,
    playlistError,
    clearPlaylistError,
  } = useCuratedPlaylistStarter(openScore);
  const {
    roaming,
    startRandomLibrary,
    roamError,
    clearRoamError,
  } = useRandomLibraryStarter(openScore);

  function clearPlaybackErrors() {
    clearPlaylistError();
    setFailedPlaylistId(null);
    setFailedCycleId(null);
    clearRoamError();
  }

  async function playCuratedPlaylist(playlistId: string) {
    clearPlaybackErrors();
    setFailedPlaylistId(playlistId);
    await startCuratedPlaylist(playlistId);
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

  async function playCycle(cycleId: string) {
    setStartingCycle(cycleId);
    clearPlaybackErrors();
    try {
      const { loadAlbumIndex } = await import('../repertoire/albumIndex');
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
    } catch {
      setFailedCycleId(cycleId);
    } finally {
      setStartingCycle((current) => (current === cycleId ? '' : current));
    }
  }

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
              CURATED PLAYLISTS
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
        {Boolean(playlistError) && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle aria-hidden />
            <AlertDescription>{t('播放列表加载失败。')}</AlertDescription>
            <AlertActions>
              {failedPlaylistId && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={Boolean(startingPlaylist)}
                  onClick={() => void playCuratedPlaylist(failedPlaylistId)}
                >
                  {t('重试')}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  clearPlaylistError();
                  setFailedPlaylistId(null);
                }}
              >
                {t('关闭')}
              </Button>
            </AlertActions>
          </Alert>
        )}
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
              SEE THE MUSIC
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
          {showcase.guides.map((guide, idx) => {
            const pieceName = t(guide.pieceZh as MessageKey);
            return (
              <article className="guide-card" key={guide.scoreId}>
                <a
                  className="guide-main"
                  href={'/albums/' + guide.albumId + '?track=' + guide.position}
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
              COMPLETE CYCLES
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
        {failedCycleId && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle aria-hidden />
            <AlertDescription>{t('作品集加载失败。')}</AlertDescription>
            <AlertActions>
              <Button
                variant="outline"
                size="sm"
                disabled={startingCycle === failedCycleId}
                onClick={() => void playCycle(failedCycleId)}
              >
                {t('重试')}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setFailedCycleId(null)}>
                {t('关闭')}
              </Button>
            </AlertActions>
          </Alert>
        )}
        <div className="cycle-shelf">
          {showcase.cycles.map((cycle) => {
            const composer = composerName(cycle.composer);
            const title = t(cycle.name as MessageKey);
            const caption =
              cycle.id === 'chopin-nocturnes'
                ? t('从 Op. 9 到遗作')
                : cycle.id.endsWith('-sonatas')
                  ? t('{0} 辑 · {1} 乐章', cycle.volumes, cycle.tracks)
                  : t('{0} 辑 · {1} 首', cycle.volumes, cycle.tracks);
            return (
              <article className="cycle-card" key={cycle.id}>
                <a className="cycle-link" href={'/albums/' + cycle.id}>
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
                  aria-label={t('播放整套《{0} · {1}》', composer, title)}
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
