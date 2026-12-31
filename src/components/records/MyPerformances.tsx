import { StandLink } from '../music/StandLink';
import { albumArt, useScoreAlbums } from '../repertoire/albumLookup';
import { normalizeSearch, searchTerms } from '../../../catalog/searchText';
import { ensureScoreTitles, hasScoreTitles, localizeScore, scoreSearchNames } from '../../../catalog/search';
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowUpRight, AudioLines, BookOpen, Disc3, Play, Trash2, History } from 'lucide-react';
import { isChineseLocale, t, useLocale, type MessageKey } from '../../i18n';
import { localizeCatalogText } from '../../../catalog/composerLocales';
import { navigate } from '../../navigation';
import { getCachedIndex } from '../../engine/audioCache';
import { unlockPlayback } from '../../engine/playbackContext';
import { composerName } from '../../engine/presets';
import { listRecords, readRecord, removeRecord, type LocalRecord } from '../../store/localRecords';
import { buildFeaturedPicksQueue, usePlaybackStore } from '../../store/playbackStore';
import { useStudioStore } from '../../store/useStudioStore';
import type { AlbumPlayback, PlaybackHandoff } from '../../store/useScoreStore';
import type { HistoryEntry } from '../../store/generationHistory';
import { albums, clock, seconds, useRecords } from '../../store/recordPlayer';
import { AddToSetlistButton, FavoriteButton } from './Collection';
import { SetlistWorkspace, type AvailableWorkOption } from './SetlistWorkspace';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { LiveStatus } from '../ui/live-status';
import { Jacket, Vinyl } from './Artwork';

export default function MyPerformances({
  openScore,
  search,
}: {
  openScore: (
    id: string,
    playOrHandoff?: boolean | PlaybackHandoff,
    playback?: AlbumPlayback,
    startAtScoreTime?: number,
  ) => void;
  search: string;
}) {
  const favorites = useRecords((s) => s.favorites);
  const recent = usePlaybackStore((s) => s.recent);
  const [history, remember] = useState<HistoryEntry[]>([]);
  const [saved, setSaved] = useState<LocalRecord[]>([]);
  const [confirming, setConfirming] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [titlesReady, setTitlesReady] = useState(hasScoreTitles);
  const [activeSetlistId, setActiveSetlistId] = useState<string | null>(null);
  const locale = useLocale();
  const blocked = useStudioStore((s) => s.busy || s.exportingWav);
  const needsTitles =
    favorites.length > 0 ||
    (Boolean(search) && (saved.some((row) => row.pieceId) || history.some((row) => row.pieceId)));
  useEffect(() => {
    if (titlesReady || !needsTitles) return;
    let active = true;
    void ensureScoreTitles()
      .then(() => {
        if (active) setTitlesReady(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [titlesReady, needsTitles]);
  useEffect(() => {
    let canceled = false;
    const refresh = () => {
      void import('../../store/generationHistory')
        .then(({ listGenerations }) => listGenerations())
        .then((items) => {
          if (!canceled) remember(items);
        })
        .catch(() => setError(true));
      void listRecords()
        .then((rows) => {
          if (!canceled) setSaved(rows);
        })
        .catch(() => setError(true));
    };
    void refresh();
    window.addEventListener('pianora:history', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      canceled = true;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pianora:history', refresh);
    };
  }, []);
  async function operate(item: LocalRecord, remove = false) {
    setBusy(true);
    setError(false);
    try {
      if (remove) {
        await removeRecord(item.id);
        setSaved((rows) => rows.filter((row) => row.id !== item.id));
        setConfirming('');
      } else {
        unlockPlayback();
        const record = await readRecord(item.id);
        if (!record) throw new Error();
        useStudioStore
          .getState()
          .openPerformanceMidi(record.bytes, item.title, t('本机唱片'), record.notation, {
            pieceId: item.pieceId,
            autoShowSheet: true,
            returnOrigin: 'records',
            suppressMissingOriginal: true,
          });
        navigate('/studio');
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  const terms = searchTerms(search);
  type Group = {
    key: string;
    id?: string;
    title: string;
    favorite?: (typeof favorites)[number];
    records: LocalRecord[];
    recent: HistoryEntry[];
  };
  const groups = new Map<string, Group>();
  function group(title: string, id?: string): Group {
    const key = id ? 'catalog:' + id : 'local:' + title;
    const entry = groups.get(key) ?? { key, id, title, records: [], recent: [] };
    groups.set(key, entry);
    return entry;
  }
  for (const favorite of favorites) {
    const f = localizeScore(favorite);
    const title = (!isChineseLocale(locale) ? f.displayNameEn || f.nameEn : '') || localizeCatalogText(f.displayName || f.name, locale);
    group(title, f.id).favorite = f;
  }
  for (const row of saved) group(row.work || row.title, row.pieceId).records.push(row);
  for (const row of history) group(row.title, row.pieceId).recent.push(row);
  const scoreIds = [...groups.values()].flatMap((g) => (g.id ? [g.id] : []));
  const scoreAlbums = useScoreAlbums(scoreIds);
  const filtered = [...groups.values()].filter((g) => {
    const haystack = normalizeSearch(
      [
        g.title,
        g.id && scoreSearchNames(g.id),
        ...Object.values(g.favorite ?? {}),
        ...g.records.map((r) => r.title),
        ...g.recent.map((r) => r.title),
      ].join(' '),
    );
    return terms.every((term) => haystack.includes(term));
  });
  const availableWorks: AvailableWorkOption[] = [];
  for (const g of groups.values()) {
    const album = g.id ? scoreAlbums.get(g.id) : undefined;
    const coverIdx = g.id ? albums.findIndex((a) => a.score === g.id) : -1;
    const recording = albums[coverIdx];
    const composer = g.favorite?.composer || album?.composer || recording?.artist;
    if (g.id) {
      availableWorks.push({
        item: {
          kind: 'score',
          id: g.id,
          title: g.favorite?.displayName || g.favorite?.name || g.title,
          titleEn: g.favorite?.displayNameEn || g.favorite?.nameEn,
          composer,
          seconds: coverIdx >= 0 ? seconds(coverIdx) : undefined,
        },
        subtitle: composer ? composerName(composer) : undefined,
      });
    }
    for (const row of g.records) {
      availableWorks.push({
        item: {
          kind: 'local',
          id: row.id,
          title: row.title,
          composer,
          pieceId: row.pieceId,
        },
        subtitle: `${new Date(row.created).toLocaleDateString(locale)} · ${t('本机保存')}`,
      });
    }
  }
  function openLocalRecordById(recordId: string) {
    const found = saved.find((row) => row.id === recordId);
    if (found) void operate(found, false);
    else setError(true);
  }
  const emptyMsg = search ? t('没有符合这些条件的曲谱。') : t('点曲目旁的爱心，把喜欢的作品收进这台设备。');
  return (
    <section className="my-performances">
      {!search && recent.length > 0 && (() => {
        const top = recent[0];
        const topCover = getCachedIndex(top.scoreId);
        const topTitle =
          topCover >= 0
            ? t(albums[topCover].title as MessageKey)
            : !isChineseLocale(locale) && top.titleEn
              ? top.titleEn
              : localizeCatalogText(top.title, locale);
        return (
          <div className="resume-dock" data-count="1" style={{ margin: '0 0 20px' }}>
            <div className="resume-card">
              <Button
                className="resume-piece"
                variant="ghost"
                onClick={() =>
                  openScore(top.scoreId, {
                    play: true,
                    startAtPlaybackTime: top.time,
                    albumPlayback: topCover >= 0 ? buildFeaturedPicksQueue() : undefined,
                  })
                }
              >
                {topCover >= 0 ? (
                  <Jacket id={topCover} />
                ) : (
                  <Jacket scoreId={top.scoreId} title={top.artist || 'Opuslin'} subtitle={topTitle} />
                )}
                <span className="resume-body">
                  <span className="resume-meta">
                    <span className="resume-tag">{t('继续听')}</span>
                    <span className="resume-time">
                      {top.duration && top.duration > 0
                        ? `${clock(top.time)} / ${clock(top.duration)}`
                        : t('已听至 {0}', clock(top.time))}
                    </span>
                  </span>
                  <strong>{topTitle}</strong>
                </span>
                <span className="resume-go" aria-hidden="true"><Play fill="currentColor" /></span>
              </Button>
            </div>
          </div>
        );
      })()}
      {!search && (
        <SetlistWorkspace
          allWorksCount={groups.size}
          availableWorks={availableWorks}
          openScore={openScore}
          openLocalRecord={openLocalRecordById}
          activeSetlistId={activeSetlistId}
          onSelectSetlist={setActiveSetlistId}
        />
      )}
      {(!activeSetlistId || Boolean(search)) && (
        <>
      <div className="shelf-heading">
        <h2>
          <LiveStatus as="span">
            {filtered.length === 1 ? t('1 部作品') : t('{0} 部作品', filtered.length)}
          </LiveStatus>
        </h2>
        {filtered.length > 0 && (
          <Button asChild variant="outline">
            <a href="/studio">
              <Disc3 />
              {t('演奏室')}
            </a>
          </Button>
        )}
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{t('无法读写本机唱片，请检查浏览器存储设置。')}</AlertDescription>
        </Alert>
      )}
      <LiveStatus srOnly>{!filtered.length ? emptyMsg : ''}</LiveStatus>
      {!filtered.length && (
        <div className="empty-records">
          <p>{emptyMsg}</p>
          {!search && (
            <div className="empty-actions">
              <Button asChild>
                <a href="/browse">{t('浏览曲库')}<ArrowUpRight /></a>
              </Button>
              <Button asChild variant="outline">
                <a href="/transcribe"><AudioLines />{t('听音扒谱')}</a>
              </Button>
              <Button asChild variant="outline">
                <a href="/studio"><Disc3 />{t('演奏室')}</a>
              </Button>
            </div>
          )}
        </div>
      )}
      <div className="music-shelf">
        {filtered.map((g) => {
          const album = g.id ? scoreAlbums.get(g.id) : undefined;
          const cover = albums.findIndex((a) => a.score === g.id);
          const recording = albums[cover];
          const composer = g.favorite?.composer || album?.composer || recording?.artist;
          const solo = groups.size === 1 && g.favorite && !g.records.length && !g.recent.length;
          const Cover = solo ? Vinyl : Jacket;
          const art = album ? albumArt(album, g.id)
            : recording ? { id: cover }
            : { title: composer || 'Opuslin', subtitle: g.title, scoreId: g.id };
          return (
            <article key={g.key} className="music-group">
              <header>
                <Cover {...art} />
                <div className="music-caption">
                  <h3>{g.title}</h3>
                  {composer && <p>{composerName(composer)}{recording && <> · {recording.opus}</>}</p>}
                </div>
                {g.favorite ? (
                  <FavoriteButton score={g.favorite} />
                ) : g.id ? (
                  <AddToSetlistButton
                    item={{
                      kind: 'score',
                      id: g.id,
                      title: g.title,
                      composer,
                      seconds: cover >= 0 ? seconds(cover) : undefined,
                    }}
                  />
                ) : null}
                {g.id && (
                  <div className="music-actions">
                    <Button
                      variant="outline"
                      className="favorite-row"
                      disabled={busy || blocked}
                      onClick={() => openScore(g.id!, false)}
                    >
                      <BookOpen />
                      {t('打开作品')}
                    </Button>
                    <StandLink id={g.id} name={g.title} showLabel />
                  </div>
                )}
              </header>
              {g.records.map((row) => (
                <div key={row.id} className="disc-row">
                  <Button variant="ghost" disabled={busy || blocked} onClick={() => operate(row)}>
                    <Disc3 />
                    <span>
                      {row.title}
                      <small>
                        {new Date(row.created).toLocaleDateString(locale)} · {t('本机保存')}
                      </small>
                    </span>
                  </Button>
                  {confirming === row.id ? (
                    <div>
                      <Button variant="ghost" disabled={busy} onClick={() => setConfirming('')}>
                        {t('取消')}
                      </Button>
                      <Button variant="destructive" disabled={busy} onClick={() => operate(row, true)}>
                        {t('删除本机唱片')}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <AddToSetlistButton
                        item={{
                          kind: 'local',
                          id: row.id,
                          title: row.title,
                          composer,
                          pieceId: row.pieceId,
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setConfirming(row.id)}
                        aria-label={t('删除《{0}》', row.title)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {g.recent.map((row) => (
                <div className="disc-row" key={row.id}>
                  <Button
                    variant="ghost"
                    disabled={busy || blocked}
                    onClick={async () => {
                      unlockPlayback();
                      if (await useStudioStore.getState().openGeneration(row.id)) navigate('/studio');
                      else setError(true);
                    }}
                  >
                    <History />
                    <span>
                      {t('已保存的演奏')} · {t('{0} 版', row.count)}
                      <small>{new Date(row.time).toLocaleString(locale)}</small>
                    </span>
                  </Button>
                </div>
              ))}
            </article>
          );
        })}
      </div>
      {history.length > 0 && <p className="muted">{t('此浏览器会保留最近 10 份演奏。')}</p>}
        </>
      )}
    </section>
  );
}
