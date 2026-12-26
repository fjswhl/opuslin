import { Dialog } from 'radix-ui';
import { Suspense, useCallback, useId, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ArrowUpRight,
  Feather,
  ListMusic,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import '../music/transpose.css';
import { getLocale, showsLocalizedComposer, t } from '../../i18n';
import { composerHref, type ReturnPage } from '../../navigation';
import { recordRoute } from '../../store/listeningHistory';
import { albums, clock, currentTime, seconds, useRecords } from '../../store/recordPlayer';
import type { PlaybackHandoff } from '../../store/useScoreStore';
import { PieceHeading } from '../music/PieceHeading';
import { StandLink } from '../music/StandLink';
import { useAlbumIndex } from '../repertoire/albumIndex';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Select, SelectOption } from '../ui/select';
import { lazyWithRecovery } from '../../routes';
import { ShareRecord } from './ShareRecord';

const RecordSheet = lazyWithRecovery(() => import('./RecordSheet'));

export default function Listening({
  openScore,
}: {
  openScore: (id: string, handoff?: boolean | PlaybackHandoff) => void;
  returnTo: ReturnPage;
  returnHref: string;
}) {
  const id = useRecords((s) => s.index);
  const album = albums[id];
  const [barCount, setBarCount] = useState(0);
  const scoreTimeRef = useRef<(() => number) | null>(null);
  const listeningNoteHeadingId = useId();
  const composer = useAlbumIndex().index?.byScore.get(album.score)?.composer;
  const handleBars = useCallback((count: number) => setBarCount(count), []);
  const registerScoreTime = useCallback((resolver: (() => number) | null) => {
    scoreTimeRef.current = resolver;
  }, []);
  const openInEditor = useCallback(
    (options?: { openTranspose?: boolean; scoreTime?: number }) => {
      const play = useRecords.getState().playing;
      const startAtScoreTime = options?.scoreTime ?? scoreTimeRef.current?.() ?? currentTime();
      openScore(album.score, {
        play,
        startAtScoreTime,
        openTranspose: options?.openTranspose,
      });
    },
    [album.score, openScore],
  );

  if (location.pathname.startsWith('/listen/') && recordRoute(location.pathname, location.search).index < 0)
    return (
      <Card className="studio-empty grid items-center text-center" role="alert">
        <h1>{t('找不到这版演奏。')}</h1>
        <div className="studio-empty-actions">
          <Button asChild><a href="/">{t('返回唱片馆')}</a></Button>
          <Button asChild variant="outline"><a href="/picks">{t('精选演奏')}</a></Button>
        </div>
      </Card>
    );

  const artistName = showsLocalizedComposer(getLocale()) ? t(album.composer) : album.artist;
  const composerLink = composer ? (
    <a className="composer-link" href={composerHref(composer)}>
      {artistName}
      <ArrowUpRight size={14} aria-hidden />
    </a>
  ) : (
    artistName
  );
  const license = 'shareAlike' in album ? `CC BY-SA ${album.shareAlike}` : '';
  const licenseUrl = 'shareAlike' in album
    ? `https://creativecommons.org/licenses/by-sa/${album.shareAlike}/`
    : '';
  const sourceUrl = 'source' in album ? album.source : 'https://www.mutopiaproject.org/';
  const byline = (
    <span className="piece-credits">
      {composerLink}
      <span className="piece-credit-badges">
        <a href={sourceUrl} target="_blank" rel="noreferrer">{album.credit}</a>
        {license && (
          <a href={licenseUrl} target="_blank" rel="noreferrer">{license}</a>
        )}
      </span>
    </span>
  );

  const pad = (n: number) => String(n).padStart(2, '0');
  const fullTitle = `${t(album.title)} · ${album.opus}`;

  return (
    <div className="piece-page">
      <section className="music-desk listening-desk-view">
        <div className="piece-identity">
          <PieceHeading
            cover={id}
            priority
            artist={byline}
            title={fullTitle}
          >
            <div className="piece-meta">
              <span>
                {clock(seconds(id))}
                {barCount > 0 ? ` · ${t('{0} 小节', barCount)}` : ''}
              </span>
            </div>
          </PieceHeading>
          <div className="piece-album">
            <Button asChild variant="ghost" className="album-link">
              <a href="/picks">
                <ListMusic aria-hidden />
                <span>{t('精选演奏')}</span>
                <ArrowUpRight aria-hidden />
              </a>
            </Button>
            <Select
              id="albumTrack"
              aria-label={t('切换播放列表曲目')}
              title={t('切换播放列表曲目')}
              value={String(id)}
              wrapperClassName="album-picker"
              onValueChange={(value) => useRecords.getState().play(Number(value))}
              valueLabel={`${pad(id + 1)} / ${pad(albums.length)}`}
            >
              {albums.map((item, idx) => (
                <SelectOption value={String(idx)} key={item.score}>
                  {pad(idx + 1)}　{t(item.title)} · {item.opus}
                </SelectOption>
              ))}
            </Select>
          </div>
          <div className="piece-options listen-options" role="group" aria-label={t('演奏工具')}>
            <StandLink mode="record" id={album.score} />
            <Dialog.Root key={album.score}>
              <Dialog.Trigger asChild>
                <Button variant="ghost" className="record-key">
                  <ArrowUpDown aria-hidden />
                  <span>{t('移调')}</span>
                </Button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="key-dim" />
                <Dialog.Content className="record-key-box">
                  <div className="key-top">
                    <Dialog.Title>{t('移调这首作品')}</Dialog.Title>
                    <Dialog.Close asChild>
                      <Button size="icon" variant="ghost" aria-label={t('关闭')}>
                        <X />
                      </Button>
                    </Dialog.Close>
                  </div>
                  <Dialog.Description>
                    {t('精选录音保留原调。打开作品后，可以同步调整乐谱、演奏和琴键。')}
                  </Dialog.Description>
                  <div className="key-actions">
                    <Dialog.Close asChild>
                      <Button variant="ghost">{t('继续听原版')}</Button>
                    </Dialog.Close>
                    <Button
                      onClick={() => openInEditor({ openTranspose: true })}
                    >
                      {t('打开作品并移调')}
                      <ArrowUpRight aria-hidden />
                    </Button>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <Button
              variant="ghost"
              className="open-edition"
              aria-label={t('换风格')}
              title={t('风格与移调')}
              onClick={() => openInEditor()}
            >
              <SlidersHorizontal aria-hidden />
              <span>{t('换风格')}</span>
            </Button>
            <ShareRecord key={id} index={id} />
          </div>
          {album.note && (
            <section className="piece-below piece-listening-note" aria-labelledby={listeningNoteHeadingId}>
              <h2 id={listeningNoteHeadingId} className="piece-listening-note-title">
                <Feather size={14} aria-hidden="true" />
                <span>{t('聆听导赏')}</span>
              </h2>
              <p>{t(album.note)}</p>
            </section>
          )}
        </div>
        <Suspense
          fallback={
            <div className="desk-reader" data-expanded="false" aria-hidden="true">
              <div className="score-book">
                <div className="score-binding" />
                <div className="score-ribbon" />
                <div className="score-book-heading">
                  <span className="score-book-title">{t(album.title)}</span>
                </div>
                <div className="preparing-score" />
              </div>
            </div>
          }
        >
          <RecordSheet
            key={id}
            id={id}
            onSwitchStyle={(scoreTime) => openInEditor({ scoreTime })}
            onScoreTimeResolver={registerScoreTime}
            onBars={handleBars}
          />
        </Suspense>
      </section>
    </div>
  );
}
