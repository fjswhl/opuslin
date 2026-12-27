import { useLayoutEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Disc3,
  Play,
  Shuffle,
} from 'lucide-react';
import { shuffleArray } from '../../engine/playlist';
import { composerName } from '../../engine/presets';
import { composerHref } from '../../navigation';
import { buildBreadcrumbLd, CANONICAL_ORIGIN, usePageSeo } from '../../lib/seo';
import type { AlbumPlayback } from '../../store/useScoreStore';
import { isChineseLocale, t, useLocale, type MessageKey } from '../../i18n';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { AlbumCover } from './AlbumCover';
import { useBrowseReturn } from './browseReturn';
import { StandLink } from '../music/StandLink';
import { WorkInfo, LoadWorkInfo } from './WorkInfo';
import type { Work } from './types';
import {
  albumHref,
  albumSize,
  albumTitle,
  scoreTitle,
  trackTitle,
  type Album,
  type Edition,
} from './albumIndex';
import './albums.css';

export function Count({ album }: { album: Album }) {
  const available = albumSize(album);
  if (
    album.id.endsWith('-sonatas') ||
    (album.cycle?.id.endsWith('-sonatas') && available === album.tracks.length)
  )
    return <span>{t('共 {0} 个乐章', available)}</span>;
  return album.tracked && available < album.tracks.length ? (
    <span className="set-partial">{t('已收录 {0} / {1} 首', available, album.tracks.length)}</span>
  ) : (
    <span>{t('{0} 首可听', available)}</span>
  );
}

interface Props {
  album: Album;
  openScore: (id: string, play: boolean, playback?: AlbumPlayback) => void;
  work?: Work;
  part?: number;
}

export function AlbumPage({ album, openScore, work, part = 0 }: Props) {
  const locale = useLocale();
  const chinese = isChineseLocale(locale);
  const [expanded, expand] = useState(false);
  const [chosen, choose] = useState(part);
  const [versions, setVersions] = useState<Record<number, string>>({});
  const tracks = album.tracks.map((track, i) => ({
    ...track,
    selected: track.scores.find((s) => s[0] === versions[i]) ?? track.scores.at(0),
  }));
  const playable = tracks.flatMap((track) => (track.selected ? [track.selected[0]] : []));
  const pages = new Set(tracks.map((track) => track.page));
  const common = pages.size === 1 && tracks[0].page;
  const title = albumTitle(album, locale);
  const artistName = composerName(album.composer);
  const albumCanonical = albumHref(album);
  const composerPath = composerHref(album.composer);
  usePageSeo(
    work ? `/works/${work.id}` : location.pathname,
    {
      title: `${title} · ${artistName} | Opuslin`,
      description: chinese
        ? `在 Opuslin 谱林免费聆听${artistName}作品集《${title}》，包含 ${playable.length} 首可听钢琴乐谱，支持顺序播放、实时跟谱与和声显示。`
        : `Listen to ${album.en || album.name} by ${artistName} on Opuslin — ${playable.length} playable piano scores with synchronized sheet music and harmony.`,
      canonicalPath: work ? `/works/${work.id}` : albumCanonical,
      ogType: 'music.album',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'MusicAlbum',
            url: CANONICAL_ORIGIN + (work ? `/works/${work.id}` : albumCanonical),
            name: album.en || album.name,
            ...(album.name && album.name !== album.en ? { alternateName: album.name } : {}),
            numTracks: playable.length,
            byArtist: { '@type': 'Person', name: artistName, url: CANONICAL_ORIGIN + composerPath },
          },
          buildBreadcrumbLd([
            ['Opuslin', '/'],
            [t('作品集'), '/albums'],
            [artistName, composerPath],
            [title, work ? `/works/${work.id}` : albumCanonical],
          ]),
        ],
      },
    },
    `${work?.id ?? album.id}:${locale}:${playable.length}`,
  );
  const { remember } = useBrowseReturn(null, title, true, '');
  const groups = tracks.flatMap(({ source }, i) =>
    source && tracks[i - 1]?.source !== source ? [{ source, start: i + 1 }] : [],
  );
  const sonata = album.cycle?.id.endsWith('-sonatas');
  const parent = album.cycle;
  const jump = (n: number) => {
    const row = document.getElementById('set-track-' + n);
    if (!row) return;
    row.scrollIntoView({ block: 'center' });
    row.focus({ preventScroll: true });
  };
  useLayoutEffect(() => {
    if (part <= 0) return;
    const row = document.getElementById('set-track-' + part);
    if (!row) return;
    row.scrollIntoView({ block: 'center' });
    row.focus({ preventScroll: true });
  }, [part]);
  function play(score: Edition) {
    openScore(score[0], true, {
      albumId: album.id,
      ids: playable,
      continuous: true,
      daCapo: album.daCapo && playable.length === tracks.length,
    });
  }
  function playShuffledAlbum() {
    if (!playable.length) return;
    const order = shuffleArray(playable);
    openScore(order[0], true, {
      albumId: album.id,
      ids: playable,
      continuous: true,
      mode: 'shuffle',
      shuffleOrder: order,
    });
  }
  return (
    <article className="set-detail" onClickCapture={remember}>
      <header className="set-cover">
        <AlbumCover album={album} />
        <div className="set-description">
          <div>
            <div className="set-artist">
              <a className="composer-link" href={composerHref(album.composer)}>
                {composerName(album.composer)}
                <ArrowRight size={15} aria-hidden />
              </a>
            </div>
            <h1>{title}</h1>
            {chinese && album.en && album.en !== title && <p lang="en">{album.en}</p>}
            <div className="set-count">
              <Disc3 size={16} aria-hidden />
              <Count album={album} />
            </div>
          </div>
          <div className="set-actions">
            <Button
              onClick={() =>
                openScore(playable[0], true, {
                  albumId: album.id,
                  ids: playable,
                  continuous: true,
                  mode: 'sequential',
                  daCapo: album.daCapo && playable.length === tracks.length,
                })
              }
              disabled={!playable.length}
            >
              <Play fill="currentColor" aria-hidden />
              {t(playable.length > 1 ? '顺序播放' : '播放')}
            </Button>
            {playable.length > 1 && (
              <Button variant="outline" onClick={playShuffledAlbum}>
                <Shuffle aria-hidden />
                {t('随机播放')}
              </Button>
            )}
            {groups.length ? (
              <Select
                aria-label={t('按作品号定位')}
                value=""
                valueLabel={t('按作品号定位')}
                onValueChange={(value) => {
                  choose(Number(value));
                  requestAnimationFrame(() => jump(Number(value)));
                }}
              >
                <SelectOption value="" hidden>
                  {t('按作品号定位')}
                </SelectOption>
                {groups.map(({ source, start }) => (
                  <SelectOption value={start} key={source.id}>
                    {albumTitle(source, locale)}
                  </SelectOption>
                ))}
              </Select>
            ) : (
              <Button
                variant="outline"
                disabled={!playable.length}
                onClick={() =>
                  openScore(tracks[chosen - 1]?.selected?.[0] ?? playable[0], true, {
                    albumId: album.id,
                    ids: playable,
                    continuous: false,
                  })
                }
              >
                <BookOpen aria-hidden />
                {t('跟谱听')}
              </Button>
            )}
            {[...(album.whole ?? []), ...(album.excerpt ?? [])].map((score) => (
              <div className="set-whole" key={score[0]}>
                <Button
                  variant="outline"
                  title={scoreTitle(score, locale)}
                  onClick={() => openScore(score[0], true)}
                >
                  <Play aria-hidden />
                  {t(album.excerpt?.includes(score) ? '播放主题节选' : '播放全曲谱本')}
                </Button>
                <StandLink id={score[0]} name={scoreTitle(score, locale)} />
              </div>
            ))}
          </div>
        </div>
      </header>
      {album.id === 'beethoven-moonlight' && (
        <p className="set-note">
          {t('第一乐章开头，先听绵延的三连音。旋律进入后，留意三连音是否还在继续。')}
        </p>
      )}
      {!groups.length && <h2>{t(sonata ? '乐章' : '曲目列表')}</h2>}
      <ol className="set-tracks">
        {tracks.map((track, i) => {
          const { selected, scores, page } = track;
          const notice = selected && track.notices?.[selected[0]];
          const name = trackTitle(track, locale);
          const group =
            track.source && tracks[i - 1]?.source !== track.source ? track.source : null;
          const extra = [track.label?.replace(/ ·$/, ''), track.en !== name && track.en]
            .filter(Boolean)
            .join(' · ');
          return (
            <li
              key={scores[0]?.[0] ?? 'gap-' + page + '-' + i}
              id={'set-track-' + (i + 1)}
              tabIndex={-1}
              className={!selected ? 'set-gap' : chosen === i + 1 ? 'chosen' : ''}
            >
              {group && (
                <a className="set-group" href={albumHref(group)}>
                  <strong>{albumTitle(group, locale)}</strong>
                  <ChevronRight size={16} aria-hidden />
                </a>
              )}
              <span className="set-pos">{String(i + 1).padStart(2, '0')}</span>
              <div className="set-name">
                <div>
                  <strong>{name}</strong>
                  {extra && <small>{extra}</small>}
                  {notice && (
                    <small>
                      {notice.join(' · ')}
                      {notice[1].startsWith('CC BY-NC') && ' · ' + t('仅限非商业用途')}
                    </small>
                  )}
                </div>
                {scores.length > 1 && selected && (
                  <Select
                    wrapperClassName="set-versions"
                    aria-label={t('《{0}》的谱本', name)}
                    value={selected[0]}
                    onValueChange={(id) => setVersions((old) => ({ ...old, [i]: id }))}
                  >
                    {scores.map((s) => (
                      <SelectOption key={s[0]} value={s[0]}>
                        {scoreTitle(s, locale)}
                      </SelectOption>
                    ))}
                  </Select>
                )}
              </div>
              <div className="set-controls">
                {page && !common && !track.source && (
                  <Button asChild variant="ghost" size="icon">
                    <a
                      href={'/works/' + page}
                      aria-label={t('查看《{0}》的作品资料', name)}
                      title={t('查看作品资料')}
                    >
                      <BookOpen aria-hidden />
                    </a>
                  </Button>
                )}
                {selected && <StandLink id={selected[0]} name={name} />}
                {selected ? (
                  <Button
                    className="set-play"
                    variant="secondary"
                    aria-label={t('播放《{0}》', name)}
                    onClick={() => play(selected)}
                  >
                    <Play fill="currentColor" aria-hidden />
                    <span>{t('播放')}</span>
                    <span className="sr-only"> {name}</span>
                  </Button>
                ) : (
                  <span className="set-partial">{t('待补谱')}</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {!!common && (
        <section className="set-info">
          <Button
            variant="ghost"
            aria-expanded={expanded}
            aria-controls="set-catalogue"
            onClick={() => expand(!expanded)}
          >
            {t('作品资料与谱本来源')}
            <ChevronDown aria-hidden />
          </Button>
          <div id="set-catalogue" hidden={!expanded}>
            {expanded && (work ? <WorkInfo work={work} /> : <LoadWorkInfo id={common} />)}
          </div>
        </section>
      )}
      {parent && (
        <Button asChild variant="ghost" className="set-parent">
          <a href={albumHref(parent)}>
            {t(
              '收录于《{0}》',
              composerName(album.composer) + ' · ' + t(parent.name as MessageKey),
            )}
            <ChevronRight aria-hidden />
          </a>
        </Button>
      )}
    </article>
  );
}
