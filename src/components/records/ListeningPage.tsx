import { useId } from 'react';
import { ArrowUpRight, Feather } from 'lucide-react';
import { getLocale, showsLocalizedComposer, t } from '../../i18n';
import { composerHref, type ReturnPage } from '../../navigation';
import { recordRoute } from '../../store/listeningHistory';
import { albums, clock, seconds, useRecords } from '../../store/recordPlayer';
import type { PlaybackHandoff } from '../../store/useScoreStore';
import { PieceHeading } from '../music/PieceHeading';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

/**
 * Fallback & compatibility wrapper for `/listen/*`:
 * Valid `/listen/:score/v1/` routes render directly through unified `Workspace` (`ScoreSidebar` + `MusicDesk`)
 * in `App.tsx`; this component handles invalid `/listen/` slugs and direct component-level compatibility.
 */
export default function Listening({
  openScore,
}: {
  openScore: (id: string, handoff?: boolean | PlaybackHandoff) => void;
  returnTo: ReturnPage;
  returnHref: string;
}) {
  const id = useRecords((s) => s.index);
  const album = albums[id] ?? albums[0];
  const listeningNoteHeadingId = useId();

  if (
    location.pathname.startsWith('/listen/') &&
    recordRoute(location.pathname, location.search).index < 0
  ) {
    return (
      <Card className="studio-empty grid items-center text-center" role="alert">
        <h1>{t('找不到这版演奏。')}</h1>
        <div className="studio-empty-actions">
          <Button asChild>
            <a href="/">{t('返回唱片馆')}</a>
          </Button>
          <Button asChild variant="outline">
            <a href="/picks">{t('精选演奏')}</a>
          </Button>
        </div>
      </Card>
    );
  }

  const artistName = showsLocalizedComposer(getLocale()) ? t(album.composer) : album.artist;
  const composerLink = album.composerSlug ? (
    <a className="composer-link" href={composerHref(album.composerSlug)}>
      {artistName}
      <ArrowUpRight size={14} aria-hidden />
    </a>
  ) : (
    artistName
  );
  const fullTitle = `${t(album.title)} · ${album.opus}`;

  return (
    <div className="piece-page">
      <section className="music-desk listening-desk-view">
        <div className="piece-identity">
          <PieceHeading cover={id} priority artist={composerLink} title={fullTitle}>
            <div className="piece-meta">
              <span>{clock(seconds(id))}</span>
            </div>
          </PieceHeading>
          <div className="piece-options">
            <Button variant="ghost" onClick={() => openScore(album.score, { play: true })}>
              {t('打开作品')}
            </Button>
          </div>
          {album.note && (
            <section
              className="piece-below piece-listening-note"
              aria-labelledby={listeningNoteHeadingId}
            >
              <h2 id={listeningNoteHeadingId} className="piece-listening-note-title">
                <Feather size={14} aria-hidden="true" />
                <span>{t('聆听导赏')}</span>
              </h2>
              <p>{t(album.note)}</p>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
