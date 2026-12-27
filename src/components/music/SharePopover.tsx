import { useRef, useState } from 'react';
import { Popover } from 'radix-ui';
import { Check, Copy, Share2, X } from 'lucide-react';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { trackShareCreated } from '../../lib/analytics';

const formatClock = (s: number) =>
  Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export interface SharePopoverProps {
  title: string;
  subtitle?: string;
  getTime: () => number;
  duration: number;
  buildUrl: (opts: { time?: number; includeKey: boolean }) => string;
  keyOptionLabel?: string;
}

export function SharePopover({
  title,
  subtitle,
  getTime,
  duration,
  buildUrl,
  keyOptionLabel,
}: SharePopoverProps) {
  const [at, setAt] = useState(0);
  const [includeTime, setIncludeTime] = useState(false);
  const [includeKey, setIncludeKey] = useState(true);
  const [copied, setCopied] = useState<'yes' | 'manual'>();
  const link = useRef<HTMLInputElement>(null);
  const url = buildUrl({
    time: includeTime ? at : undefined,
    includeKey: Boolean(keyOptionLabel && includeKey),
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied('yes');
      trackShareCreated(Boolean(keyOptionLabel && includeKey) ? 'public_key' : 'public_timestamp');
    } catch {
      link.current?.focus();
      link.current?.select();
      setCopied('manual');
    }
  }

  return (
    <Popover.Root
      onOpenChange={(open) => {
        if (open) {
          const max = Math.max(0, duration - 1);
          setAt(Math.max(0, Math.floor(Math.min(getTime(), max))));
          setIncludeTime(false);
          setIncludeKey(true);
          setCopied(undefined);
        }
      }}
    >
      <Popover.Trigger asChild>
        <Button className="share-record" variant="ghost" aria-label={t('分享演奏')}>
          <Share2 aria-hidden />
          <span>{t('分享')}</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="record-share"
          side="bottom"
          align="end"
          sideOffset={6}
          collisionPadding={{ top: 12, right: 12, bottom: 84, left: 12 }}
          aria-label={t('分享演奏')}
        >
          <div>
            <strong>{title}</strong>
            <Popover.Close asChild>
              <Button size="icon" variant="ghost" aria-label={t('关闭')}>
                <X />
              </Button>
            </Popover.Close>
          </div>
          {subtitle && <small>{subtitle}</small>}
          <label htmlFor="shareIncludeTime">
            <Checkbox
              id="shareIncludeTime"
              checked={includeTime}
              onChange={(next) => {
                setIncludeTime(next);
                setCopied(undefined);
              }}
            />
            <span>{t('从 {0} 开始', formatClock(at))}</span>
          </label>
          {keyOptionLabel && (
            <label htmlFor="shareIncludeKey">
              <Checkbox
                id="shareIncludeKey"
                checked={includeKey}
                onChange={(next) => {
                  setIncludeKey(next);
                  setCopied(undefined);
                }}
              />
              <span>{keyOptionLabel}</span>
            </label>
          )}
          <div className="record-share-link">
            <Input
              ref={link}
              value={url}
              aria-label={t('演奏链接')}
              readOnly
              onFocus={(event) => event.target.select()}
            />
            <div className="record-share-actions" role="status">
              {copied === 'manual' && <small>{t('请手动复制已选中的链接。')}</small>}
              <Button onClick={copy}>
                {copied === 'yes' ? (
                  <>
                    <Check aria-hidden />
                    {t('已复制')}
                  </>
                ) : (
                  <>
                    <Copy aria-hidden />
                    {t('复制链接')}
                  </>
                )}
              </Button>
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
