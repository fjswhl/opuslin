import { StandLink } from '../music/StandLink';
import { albumArt, useAlbumIndex } from '../repertoire/albumIndex';
import { normalizeSearch, searchTerms } from '../../../catalog/search';
import { useEffect, useState } from 'react';
import { BookOpen, Disc3, Trash2, History } from 'lucide-react';
import { t, useLocale } from '../../i18n';
import { listRecords, readRecord, removeRecord, type LocalRecord } from '../../store/localRecords';
import { useStudioStore } from '../../store/useStudioStore';
import { listGenerations, type HistoryEntry } from '../../store/generationHistory';
import { albums, useRecords } from '../../store/recordPlayer';
import { FavoriteButton } from './Collection';
import { Button } from '../ui/button';
import { Jacket } from './Artwork';

export default function MyPerformances({
  openScore,
  search,
}: {
  openScore: (id: string) => void;
  search: string;
}) {
  const favorites = useRecords((s) => s.favorites);
  const [history, remember] = useState<HistoryEntry[]>([]);
  const [saved, setSaved] = useState<LocalRecord[]>([]);
  const [confirming, setConfirming] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const locale = useLocale();
  const blocked = useStudioStore((s) => s.busy || s.liveActive || s.exportingWav);
  useEffect(() => {
    let canceled = false;
    const refresh = () => {
      void listGenerations()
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
        const record = await readRecord(item.id);
        if (!record) throw new Error();
        useStudioStore
          .getState()
          .openPerformanceMidi(record.bytes, item.title, t('本机唱片'), record.notation, {
            pieceId: item.pieceId,
            autoShowSheet: true,
            isTranscribed: true,
          });
        location.hash = 'studio';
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
  for (const f of favorites)
    group((locale === 'en' ? f.displayNameEn || f.nameEn : '') || f.displayName || f.name, f.id).favorite = f;
  for (const row of saved) group(row.work || row.title, row.pieceId).records.push(row);
  for (const row of history) group(row.title, row.pieceId).recent.push(row);
  const {index} = useAlbumIndex([...groups.values()].some(group => !!group.id));
  const filtered = [...groups.values()].filter((g) => {
    const haystack = normalizeSearch(
      [
        g.title,
        ...Object.values(g.favorite ?? {}),
        ...g.records.map((r) => r.title),
        ...g.recent.map((r) => r.title),
      ].join(' '),
    );
    return terms.every((term) => haystack.includes(term));
  });
  return (
    <section className="my-performances">
      <div className="shelf-heading">
        <h2>
          {t('乐曲版本')} · {filtered.length}
        </h2>
        <Button asChild variant="outline">
          <a href="#studio">
            <Disc3 />
            {t('演奏室')}
          </a>
        </Button>
      </div>
      {error && <p role="alert">{t('无法读写本机唱片，请检查浏览器存储设置。')}</p>}
      {!filtered.length && (
        <p className="empty-records">
          {search ? t('没有符合这些条件的曲谱。') : t('点曲目旁的爱心，把喜欢的作品收进这台设备。')}
        </p>
      )}
      <div className="music-shelf">
        {filtered.map((g) => {
          const album = g.id && index?.byScore.get(g.id);
          const cover = albums.findIndex((a) => a.score === g.id);
          return (
            <article key={g.key} className="music-group">
              <header>
                <Jacket {...(album ? albumArt(album, g.id) : {id: cover === -1 ? 4 : cover})} />
                <h3>{g.title}</h3>
                {g.id && <StandLink id={g.id} name={g.title} />}
                {g.favorite && <FavoriteButton score={g.favorite} />}
                {g.id && (
                  <Button
                    variant="outline"
                    className="favorite-row"
                    disabled={busy || blocked}
                    onClick={() => openScore(g.id!)}
                  >
                    <BookOpen />
                    {t('打开作品')}
                  </Button>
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
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setConfirming(row.id)}
                      aria-label={t('删除《{0}》', row.title)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
              ))}
              {g.recent.map((row) => (
                <div className="disc-row" key={row.id}>
                  <Button
                    variant="ghost"
                    disabled={busy || blocked}
                    onClick={async () => {
                      if (await useStudioStore.getState().openGeneration(row.id)) location.hash = 'studio';
                      else setError(true);
                    }}
                  >
                    <History />
                    <span>
                      {t('最近生成')} · {t('{0} 版', row.count)}
                      <small>{new Date(row.time).toLocaleString(locale)}</small>
                    </span>
                  </Button>
                </div>
              ))}
            </article>
          );
        })}
      </div>
      {history.length > 0 && <p className="muted">{t('此浏览器会保留最近 10 次生成。')}</p>}
    </section>
  );
}
