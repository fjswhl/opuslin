import { AlertCircle, ArrowUpRight } from 'lucide-react';
import { t } from '../../i18n';
import type { MessageKey } from '../../i18n/catalog';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { LoadingStatus } from '../ui/loading-status';
import type { Work } from './types';
import { useWorks } from './useWorks';
import { trackMissingScoreClicked } from '../../lib/analytics';

export const groups = [
  '钢琴独奏',
  '独奏改编',
  '四手联弹',
  '四手改编',
  '双钢琴',
  '双钢琴改编',
  '多钢琴',
  '多钢琴改编',
  '钢琴与乐队',
  '钢琴与乐队改编',
  '早期键盘',
  '单手钢琴',
  '单手改编',
  '其他联弹',
  '其他联弹改编',
  '踏板钢琴',
  '踏板钢琴改编',
  '玩具钢琴',
  '玩具钢琴改编',
] as const;

export function groupTitle(name: string) {
  return groups.includes(name as (typeof groups)[number]) ? t(name as MessageKey) : name;
}

export function WorkInfo({ work: w, supplement = true }: { work: Work; supplement?: boolean }) {
  const source =
    'https://imslp.org/wiki/' +
    encodeURIComponent((w.title + ' (' + w.author + ')').replaceAll(' ', '_'));
  const missing = w.links.flatMap((ids, i) => (ids.length ? [] : [i + 1]));
  const issue = new URL('https://github.com/fjswhl/opuslin/issues/new');
  issue.searchParams.set('title', '[IMSLP ' + w.id + '] ' + w.title.slice(0, 100));
  issue.searchParams.set(
    'body',
    [
      w.author + ' · ' + w.title.slice(0, 160),
      source,
      '',
      missing.length ? t('待补谱') + ' · ' + missing.slice(0, 32).join(', ') : '',
      t('分曲、乐章或小节位置'),
      '',
      t('版本来源、制谱人和许可链接'),
      '',
      t('需要补充或校订的内容'),
      '',
    ].join('\n'),
  );
  return (
    <aside>
      <h2>{t('作品信息')}</h2>
      <dl>
        {(
          [
            ['作品编号', w.opus],
            ['调性', w.key],
            ['创作年份', w.year],
            ['时期', w.style],
            ['其他名称', w.aliases],
            ['编制', w.groups.map(groupTitle).join(' / ')],
          ] as const
        ).map(
          ([label, value]) =>
            value && (
              <div key={label}>
                <dt>{t(label)}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
      {supplement && w.supplement?.length ? (
        <div>
          <h3>{t('目录附录')}</h3>
          <ul>
            {w.supplement.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <Button variant="outline" asChild>
        <a href={source} target="_blank" rel="noopener noreferrer">
          {t('作品来源')} · IMSLP <ArrowUpRight aria-hidden />
        </a>
      </Button>
      <Button variant="ghost" asChild>
        <a
          href={issue.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackMissingScoreClicked({ workId: w.id, composer: w.author })}
        >
          {t('参与校谱')} · GitHub <ArrowUpRight aria-hidden />
        </a>
      </Button>
    </aside>
  );
}

export function LoadWorkInfo({ id }: { id: number }) {
  const { result, restart } = useWorks({
    id,
    term: '',
    author: '',
    group: '',
    state: '',
    limit: 1,
    offset: 0,
  });
  if (!result) return <LoadingStatus>{t('正在查找作品…')}</LoadingStatus>;
  if (result.error)
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden />
        <AlertDescription>{t('作品目录加载失败。')}</AlertDescription>
        <AlertActions>
          <Button variant="outline" size="sm" onClick={restart}>
            {t('重试')}
          </Button>
        </AlertActions>
      </Alert>
    );
  return result.rows[0] ? <WorkInfo work={result.rows[0]} /> : <p>{t('暂无匹配作品')}</p>;
}
