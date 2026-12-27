import { normalizeSearch, searchTerms } from '../../catalog/searchText';
import { useEffect, useState } from 'react';
import { ArrowUpRight, History } from 'lucide-react';
import { display, t, useLocale } from '../i18n';
import { navigate } from '../navigation';
import { formatTakeModelLabel } from '../engine/performance/rubatoStyles';
import type { HistoryEntry } from '../store/generationHistory';
import { fmtTime, useStudioStore } from '../store/useStudioStore';
import { Alert, AlertDescription } from './ui/alert';
import { LoadingStatus } from './ui/loading-status';

export function RecentGenerations({
  hasSession,
  search = '',
}: {
  hasSession: boolean;
  search?: string;
}) {
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(!hasSession);
  const locale = useLocale();
  const disabled = useStudioStore((s) => s.busy || s.exportingWav);
  const warning = useStudioStore((s) => s.historyWarning);
  const openGeneration = useStudioStore((s) => s.openGeneration);
  useEffect(() => {
    void open;
    let revision = 0;
    async function refresh() {
      const request = ++revision;
      try {
        const { listGenerations } = await import('../store/generationHistory');
        const rows = await listGenerations();
        if (request === revision) {
          setEntries(rows);
          setFailed(false);
        }
      } catch {
        if (request === revision) setFailed(true);
      }
    }
    void refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('pianora:history', refresh);
    return () => {
      revision++;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pianora:history', refresh);
    };
  }, [open]);
  const terms = searchTerms(search);
  const matches = entries?.filter((entry) =>
    terms.every((word) => normalizeSearch(entry.title).includes(word)),
  );
  const dates = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <div className="recent-generations">
      <details className="disclosure" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>
          <History size={17} aria-hidden="true" />
          {t('最近生成')}
          {matches && matches.length > 0 && <small>{matches.length} / 10</small>}
        </summary>
        {failed ? (
          <Alert variant="warning" role="status">
            <AlertDescription>{t('无法读取此浏览器的生成记录。')}</AlertDescription>
          </Alert>
        ) : !matches ? (
          <LoadingStatus>{t('正在读取生成记录…')}</LoadingStatus>
        ) : !matches.length ? (
          <p>{search ? t('没有符合这些条件的曲谱。') : t('这台设备还没有生成记录。')}</p>
        ) : (
          <>
            <p>{t('此浏览器会保留最近 10 次生成。')}</p>
            <ul>
              {matches.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={async () => {
                      if (await openGeneration(entry.id)) {
                        setOpen(false);
                        navigate('/studio');
                        window.scrollTo(0, 0);
                      } else {
                        const { listGenerations } = await import('../store/generationHistory');
                        setEntries(await listGenerations().catch(() => entries));
                      }
                    }}
                  >
                    <span>
                      <strong>{entry.title}</strong>
                      <small>
                        {formatTakeModelLabel(entry.model, entry.rubatoStyleId, t)} · Seed{' '}
                        {entry.seed} · {fmtTime(entry.duration)} · {t('{0} 版', entry.count)}
                      </small>
                    </span>
                    <time dateTime={new Date(entry.time).toISOString()}>
                      {dates.format(entry.time)}
                    </time>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </details>
      {warning && (
        <Alert variant="warning" role="status">
          <AlertDescription>{display(warning)}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
