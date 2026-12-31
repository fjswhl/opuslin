import { Dialog } from 'radix-ui';
import { AlertCircle, Disc3, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { t } from '../../i18n';
import { saveRecord } from '../../store/localRecords';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Jacket } from './Artwork';

export function SaveRecord({
  title,
  midi,
  disabled,
  pieceId,
  notation,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
}: {
  title: string;
  midi: () => Uint8Array;
  disabled?: boolean;
  pieceId?: string;
  notation?: () => Promise<Blob | undefined>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const [name, setName] = useState(title);
  const [state, setState] = useState<'ready' | 'saving' | 'saved' | 'error'>('ready');
  const saving = state === 'saving';
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        if (saving) return;
        if (value) {
          setName(title.slice(0, 120));
          setState('ready');
        }
        setOpen(value);
      }}
    >
      {!hideTrigger && (
        <Dialog.Trigger asChild>
          <Button variant="outline" size="sm" className="save-disc" disabled={disabled}>
            <Disc3 />
            {t('收进唱片架')}
          </Button>
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="record-shade" />
        <Dialog.Content
          className="press-dialog"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            if (input.current) {
              event.preventDefault();
              input.current.focus();
              input.current.select();
            }
          }}
        >
          <Dialog.Close asChild>
            <Button variant="ghost" size="icon" aria-label={t('关闭')} disabled={saving}>
              <X />
            </Button>
          </Dialog.Close>
          <Jacket id={4} subtitle="Private recording" />
          {state === 'saved' ? (
            <>
              <Dialog.Title aria-live="polite">{t('已保存到这台设备')}</Dialog.Title>
              <Button asChild>
                <a href="/records" onClick={() => setOpen(false)}>
                  {t('我的音乐')}
                </a>
              </Button>
            </>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (saving || !name.trim() || disabled) return;
                setState('saving');
                try {
                  await saveRecord(
                    name.trim(),
                    midi(),
                    title,
                    pieceId,
                    await notation?.().catch(() => undefined),
                  );
                  setState('saved');
                } catch {
                  setState('error');
                }
              }}
            >
              <Dialog.Title>{t('收进唱片架')}</Dialog.Title>
              <p>
                {notation
                  ? t('保存演奏和可用的谱面，仅保存在本机。')
                  : t('仅在当前浏览器保存这版 MIDI，不会保存原始录音或上传云端。')}
              </p>
              <Input
                ref={input}
                aria-label={t('唱片名称')}
                placeholder={t('唱片名称')}
                value={name}
                maxLength={120}
                disabled={saving}
                onChange={(e) => setName(e.target.value)}
              />
              {state === 'error' && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden />
                  <AlertDescription>
                    {t('本机保存失败，请检查存储空间或下载 MIDI。')}
                  </AlertDescription>
                </Alert>
              )}
              <Button disabled={disabled || saving || !name.trim()} type="submit">
                {saving ? t('正在保存…') : t('保存到本机')}
              </Button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
