import { AlertDialog } from 'radix-ui';
import { useId } from 'react';
import { getLocale, t } from '../i18n';
import { helpPath } from '../navigation';
import { Alert, AlertActions, AlertDescription } from './ui/alert';
import { Button } from './ui/button';

export type Usage = {
  used: number;
  capacity: number;
  shared: number;
  shareLimit: number;
  today: number;
  dailyLimit: number;
  closing: number | null;
  processing: number | null;
};

export function PolicyLinks() {
  const base = helpPath(getLocale());
  return (
    <div className="policy-links">
      <a href={base + '#contact'} target="_blank" rel="noreferrer">
        {t('联系与反馈')}
      </a>
      <a href={base + '#privacy'} target="_blank" rel="noreferrer">
        {t('隐私政策')}
      </a>
      <a href={base + '#terms'} target="_blank" rel="noreferrer">
        {t('使用条款')}
      </a>
    </div>
  );
}

export function ConfirmAction({
  label,
  description,
  confirm,
  disabled,
  onConfirm,
}: {
  label: string;
  description: string;
  confirm: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <Button size="sm" variant="outline" disabled={disabled}>
          {label}
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="record-shade" />
        <AlertDialog.Content className="press-dialog cloud-confirm">
          <AlertDialog.Title>{label}</AlertDialog.Title>
          <AlertDialog.Description>{description}</AlertDialog.Description>
          <div>
            <AlertDialog.Cancel asChild>
              <Button variant="outline">{t('取消')}</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant="destructive" onClick={onConfirm}>
                {confirm}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function LibraryUsage({
  usage,
  busy,
  request,
}: {
  usage: Usage;
  busy: boolean;
  request: (close: boolean) => void;
}) {
  const id = useId();
  const mib = 1024 * 1024;
  return (
    <section className="cloud-usage" aria-labelledby={id}>
      <h2 id={id}>{t('云端存储与账号')}</h2>
      <p>
        {t(
          '已用 {0} / {1} MiB，今日新增 {2} / {3}，公开分享 {4} / {5}。',
          (usage.used / mib).toFixed(2),
          usage.capacity / mib,
          usage.today,
          usage.dailyLimit,
          usage.shared,
          usage.shareLimit,
        )}
      </p>
      <p>{t('每日额度按 UTC 零时重置。删除云端作品会释放空间。')}</p>
      {usage.closing ? (
        <Alert variant="warning" role="status">
          <AlertDescription>
            {usage.processing
              ? t('注销处理中，账号和云端数据将被删除。')
              : t('已提交注销申请，公开链接已失效，云端新增已暂停。处理前可撤回申请。')}
          </AlertDescription>
          {!usage.processing && (
            <AlertActions>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => request(false)}>
                {t('撤回注销申请')}
              </Button>
            </AlertActions>
          )}
        </Alert>
      ) : (
        <ConfirmAction
          label={t('申请注销账号')}
          disabled={busy}
          onConfirm={() => request(true)}
          description={t(
            '申请后将立即撤销所有分享并暂停云端新增。维护者会核实并删除账号和云端数据。开始处理前可撤回申请，原分享链接不会恢复。请先备份。',
          )}
          confirm={t('提交注销申请')}
        />
      )}
      <PolicyLinks />
    </section>
  );
}
