import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { getLocale, t } from '../../i18n';
import { recordHref } from '../../store/listeningHistory';
import { buildFeaturedPicksQueue, usePlaybackStore } from '../../store/playbackStore';
import { albums, clock, seconds } from '../../store/recordPlayer';
import { Button } from '../ui/button';
import { Jacket } from './Artwork';
import { Caption } from './Collection';

declare const __CATALOGUE_TOTALS__: number[];

export default function Picks() {
  const activeScoreId = usePlaybackStore((s) => (s.playing ? s.activePiece?.scoreId : undefined));
  const length = Math.round(albums.reduce((sum, _, id) => sum + seconds(id), 0) / 60);
  const counts = __CATALOGUE_TOTALS__.map((count) => count.toLocaleString(getLocale()));
  return (
    <section className="picks">
      <header>
        <div className="kicker">
          <i className="press-dot" />
          {t('谱林精选 · 01—06')}
        </div>
        <h1>{t('六首钢琴曲，六种听法')}</h1>
        <p>
          {t('精选演奏')}　·　{t('听完约 {0} 分钟', length)}
        </p>
      </header>
      <ol>
        {albums.map((album, index) => {
          const playing = activeScoreId === album.score;
          return (
            <li key={album.score}>
              <a href={recordHref(index)}>
                <Jacket id={index} />
                <span>
                  <Caption index={index} />
                  <span className="pick-note">{t(album.note)}</span>
                </span>
              </a>
              <time>{clock(seconds(index))}</time>
              <Button
                variant="secondary"
                size="icon"
                data-recording={album.score}
                aria-label={t(playing ? '暂停《{0}》' : '播放《{0}》', t(album.title))}
                onClick={() =>
                  usePlaybackStore
                    .getState()
                    .togglePlayPiece(album.score, { queue: buildFeaturedPicksQueue() })
                }
              >
                {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              </Button>
            </li>
          );
        })}
      </ol>
      <div className="picks-catalog">
        <p>{t('目录收录 {0} 部作品，其中 {1} 部可听，共关联 {2} 份谱本。', ...counts)}</p>
        <Button asChild variant="outline">
          <a href="/browse">
            {t('查看全部作品')}
            <ArrowUpRight />
          </a>
        </Button>
      </div>
    </section>
  );
}
