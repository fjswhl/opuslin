import { Dialog } from 'radix-ui';
import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  ArrowUpRight,
  FileMusic,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import '../music/transpose.css';
import { getLocale, showsLocalizedComposer, t } from '../../i18n';
import { composerHref, pageTitles, standRoute, type ReturnPage } from '../../navigation';
import { recordRoute } from '../../store/listeningHistory';
import { albumInfo, albums, clock, seconds, toggleRecord, useRecords } from '../../store/recordPlayer';
import { useScoreStore } from '../../store/useScoreStore';
import { StandLink } from '../music/StandLink';
import { useAlbumIndex } from '../repertoire/albumIndex';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Vinyl } from './Artwork';
import { FavoriteButton } from './Collection';
import { InlineRecordTimeline, PlaybackModeButton, RecordButton, returnToResults } from './Listening';
import { ShareRecord } from './ShareRecord';

const RecordSheet = lazy(() => import('./RecordSheet'));

export default function Listening({
  openScore,
  returnTo,
  returnHref,
}: {
  openScore: (id: string) => void;
  returnTo: ReturnPage;
  returnHref: string;
}) {
  const id = useRecords((s) => s.index);
  const failed = useRecords((s) => s.failed);
  const mode = useScoreStore((s) => s.playbackMode);
  const album = albums[id];
  const [sheet, setSheet] = useState(true);
  const composer = useAlbumIndex().index?.byScore.get(album.score)?.composer;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.code !== 'Space' ||
        e.defaultPrevented ||
        standRoute() ||
        (e.target as HTMLElement)?.closest('button,input,textarea,a,summary,[role=listbox],[role=option],[contenteditable]')
      ) return;
      e.preventDefault();
      toggleRecord();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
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
  const credit = album.artist + (showsLocalizedComposer(getLocale()) ? '　·　' + t(album.composer) : '');

  function step(direction: -1 | 1) {
    if (mode === 'shuffle' && albums.length > 1) {
      let pick = id;
      while (pick === id) pick = Math.floor(Math.random() * albums.length);
      useRecords.getState().play(pick);
      return;
    }
    useRecords.getState().play((id + direction + albums.length) % albums.length);
  }

  return (
    <section className="listening-view" data-sheet={sheet}>
      <div className="listen-nav">
        <Button variant="ghost" asChild>
          <a href={returnHref} onClick={returnToResults}>
            <ArrowLeft />
            {t(returnTo === 'library' ? '返回唱片馆' : returnTo === 'composers' ? '作曲家目录' : pageTitles[returnTo])}
          </a>
        </Button>
        <div className="listen-tools">
          <ShareRecord key={id} index={id} />
        </div>
      </div>
      <div className="listening-record">
        <Vinyl id={id} priority />
        <div className="record-info">
          <div className="kicker">
            <i className="press-dot" />
            {album.opus}<span className="take-time">/　{clock(seconds(id))}</span>
          </div>
          <div className="record-heading-stack" title={t(album.title)}>
            <h1>{t(album.title)}</h1>
            <p>{composer ? <a className="composer-link" href={composerHref(composer)}>{credit}</a> : credit}</p>
          </div>
          {failed && (
            <p className="inline-play-error" role="alert">
              {t('播放中断，请检查网络。频繁切歌后可等一分钟重试。')}
              <Button size="sm" variant="outline" onClick={() => useRecords.getState().play()}>{t('重试')}</Button>
            </p>
          )}
          <InlineRecordTimeline />
          <div className="piece-play listen-play" data-album="true" role="group" aria-label={t('播放控制')}>
            <PlaybackModeButton />
            <Button
              className="album-skip"
              size="icon"
              variant="ghost"
              aria-label={t('上一首')}
              title={t('上一首')}
              onClick={() => step(-1)}
            >
              <SkipBack aria-hidden fill="currentColor" />
            </Button>
            <RecordButton className="piece-toggle" />
            <Button
              className="album-skip"
              size="icon"
              variant="ghost"
              aria-label={t('下一首')}
              title={t('下一首')}
              onClick={() => step(1)}
            >
              <SkipForward aria-hidden fill="currentColor" />
            </Button>
            <FavoriteButton score={albumInfo(id)} />
          </div>
          <div className="piece-options listen-options" role="group" aria-label={t('演奏工具')}>
            <Button
              className="listen-sheet-toggle"
              variant="ghost"
              aria-label={t('随奏谱')}
              aria-pressed={sheet}
              onClick={() => setSheet(!sheet)}
            >
              <FileMusic aria-hidden />
              <span>{t('随奏谱')}</span>
            </Button>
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
                      <Button variant="ghost" size="icon" aria-label={t('关闭')}><X /></Button>
                    </Dialog.Close>
                  </div>
                  <Dialog.Description>{t('精选录音保留原调。打开作品后，可以同步调整乐谱、演奏和琴键。')}</Dialog.Description>
                  <div className="key-actions">
                    <Dialog.Close asChild><Button variant="ghost">{t('继续听原版')}</Button></Dialog.Close>
                    <Button onClick={() => {
                      openScore(album.score);
                      useScoreStore.setState({ openTranspose: true });
                    }}>{t('打开作品并移调')}<ArrowUpRight /></Button>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <Button
              variant="ghost"
              className="open-edition"
              aria-label={t('换风格')}
              title={t('风格与移调')}
              onClick={() => openScore(album.score)}
            >
              <SlidersHorizontal aria-hidden />
              <span>{t('换风格')}</span>
            </Button>
          </div>
        </div>
      </div>
      {sheet && (
        <Suspense fallback={<p role="progressbar" aria-busy="true">{t('正在准备随奏谱…')}</p>}>
          <RecordSheet key={album.score} id={id} />
        </Suspense>
      )}
      <p className="record-credit">
        {'source' in album
          ? <a href={album.source} target="_blank" rel="noreferrer">{album.credit}</a>
          : <>Mutopia · {album.credit}</>}
        {'shareAlike' in album && (
          <> · <a href={`https://creativecommons.org/licenses/by-sa/${album.shareAlike}/`} target="_blank" rel="noreferrer">
            CC BY-SA {album.shareAlike}
          </a></>
        )}
      </p>
    </section>
  );
}
