import { Dialog } from 'radix-ui';
import { lazy, Suspense, useState } from 'react';
import { ArrowLeft, ArrowUpDown, ArrowUpRight, AudioLines, BookOpen, Download, X } from 'lucide-react';
import '../music/transpose.css';
import { defaultModel, modelNames } from '../../engine/performance/types';
import { getLocale, showsLocalizedComposer, t } from '../../i18n';
import { composerHref, pageTitles, type ReturnPage } from '../../navigation';
import { recordRoute } from '../../store/listeningHistory';
import { albumInfo, albums, clock, seconds, useRecords } from '../../store/recordPlayer';
import { useScoreStore } from '../../store/useScoreStore';
import { StandLink } from '../music/StandLink';
import { useAlbumIndex } from '../repertoire/albumIndex';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Vinyl } from './Artwork';
import { FavoriteButton } from './Collection';
import { RecordButton, returnToResults } from './Listening';
import { ShareRecord } from './ShareRecord';

const RecordSheet = lazy(() => import('./RecordSheet'));
const downloads = import.meta.glob<string>('../../assets/records/full/*.mid', {
  eager: true, query: '?url&no-inline', import: 'default',
});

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
  const album = albums[id];
  const [sheet, setSheet] = useState(true);
  const composer = useAlbumIndex().index?.byScore.get(album.score)?.composer;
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
          <Dialog.Root key={album.score}>
            <Dialog.Trigger asChild><Button variant="ghost" className="record-key"><ArrowUpDown />{t('移调')}</Button></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="key-dim" />
              <Dialog.Content className="record-key-box">
                <div className="key-top"><Dialog.Title>{t('移调这首作品')}</Dialog.Title>
                  <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label={t('关闭')}><X /></Button></Dialog.Close>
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
          <ShareRecord key={id} index={id} />
          <Button variant="ghost" asChild>
            <a aria-label={t('下载 MIDI')} href={downloads['../../assets/records/full/' + album.score + '.mid']} download={album.score + '.mid'}>
              <Download />
              <span>{t('下载 MIDI')}</span>
            </a>
          </Button>
        </div>
      </div>
      <div className="listening-record">
        <Vinyl id={id} priority />
        <div className="record-info">
          <div className="kicker">
            <AudioLines />
            {modelNames[defaultModel]}　/　{album.opus}<span className="take-time">/　{clock(seconds(id))}</span>
          </div>
          <h1>{t(album.title)}</h1>
          <p>{composer ? <a className="composer-link" href={composerHref(composer)}>{credit}</a> : credit}</p>
          <div className="album-actions">
            <RecordButton />
            <FavoriteButton score={albumInfo(id)} />
            <Button variant="ghost" aria-label={t('随奏谱')} aria-pressed={sheet} onClick={() => setSheet(!sheet)}>
              <BookOpen />
              <span>{t('随奏谱')}</span>
            </Button>
            <StandLink mode="record" id={album.score} />
            <Button variant="outline" className="open-edition" aria-label={t('打开作品')} title={t('打开作品')}
              onClick={() => openScore(album.score)}>
              <span>{t('打开作品')}</span>
              <ArrowUpRight />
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
