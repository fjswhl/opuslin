import { normalizeSearch, searchTerms } from '../../../catalog/search';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Disc3, Trash2 } from 'lucide-react';
import { t, useLocale } from '../../i18n';
import { listRecords, readRecord, removeRecord, type LocalRecord } from '../../store/localRecords';
import { useStudioStore } from '../../store/useStudioStore';
import { RecentGenerations } from '../RecentGenerations';
import { Button } from '../ui/button';
import { Jacket } from './Artwork';

export default function MyPerformances({ connected, search }: { connected: boolean; search: string }) {
  const [saved, setSaved] = useState<LocalRecord[]>([]);
  const [confirming, setConfirming] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const locale = useLocale();
  const blocked = useStudioStore((s) => s.busy || s.liveActive || s.exportingWav);
  useEffect(() => {
    let canceled = false;
    const refresh = () =>
      listRecords()
        .then((rows) => {
          if (!canceled) setSaved(rows);
        })
        .catch(() => setError(true));
    void refresh();
    window.addEventListener('focus', refresh);
    return () => {
      canceled = true;
      window.removeEventListener('focus', refresh);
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
        const bytes = await readRecord(item.id);
        if (!bytes) throw new Error();
        useStudioStore.getState().openPerformanceMidi(bytes, item.title, t('本机唱片'), undefined, {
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
  const rows = saved.filter((row) => terms.every((word) => normalizeSearch(row.title).includes(word)));
  return (
    <section className="my-performances">
      <div className="shelf-heading">
        <h2>
          {t('本机唱片')} · {rows.length}
        </h2>
        {connected && (
          <Button variant="outline" asChild>
            <a href="#profile">
              {t('个人中心')}
              <ArrowUpRight />
            </a>
          </Button>
        )}
      </div>
      {error && <p role="alert">{t('无法读写本机唱片，请检查浏览器存储设置。')}</p>}
      {!rows.length && (
        <p className="empty-records">
          {search
            ? t('没有符合这些条件的曲谱。')
            : t('在演奏室或扒谱结果中选「收进唱片架」，即可在这里重听。')}
        </p>
      )}
      {rows.map((row) => (
        <div key={row.id} className="disc-row">
          <Button variant="ghost" disabled={busy || blocked} onClick={() => operate(row)}>
            <Jacket id={4} subtitle="Private recording" />
            <span>
              {row.title}
              <small>{new Date(row.created).toLocaleDateString(locale)} · MIDI</small>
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
      <Button asChild variant="outline">
        <a href="#studio">
          <Disc3 />
          {t('演奏室')}
        </a>
      </Button>
      <RecentGenerations hasSession={false} search={search} />
    </section>
  );
}
