import { useRef, useState } from 'react';
import { Popover } from 'radix-ui';
import { Check, Copy, Share2, X } from 'lucide-react';
import { albums, clock, currentTime, seconds } from '../../store/recordPlayer';
import { publicRecord } from '../../store/listeningHistory';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';

export function ShareRecord({index}: {index: number}) {
  const [at, setAt] = useState(0);
  const [include, setInclude] = useState(false);
  const [copied, setCopied] = useState<'yes' | 'manual'>();
  const link = useRef<HTMLInputElement>(null);
  const url = publicRecord(index, include ? at : undefined);
  const album = albums[index];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied('yes');
    } catch {
      link.current?.focus();
      link.current?.select();
      setCopied('manual');
    }
  }

  return <Popover.Root onOpenChange={open => {
    if (open) {
      setAt(Math.max(0, Math.floor(Math.min(currentTime(), seconds(index) - 1))));
      setInclude(false);
      setCopied(undefined);
    }
  }}>
    <Popover.Trigger asChild>
      <Button className="share-record" variant="ghost" aria-label={t('分享演奏')}>
        <Share2 /><span>{t('分享')}</span>
      </Button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content className="record-share" align="end" sideOffset={8} collisionPadding={12}
        aria-label={t('分享演奏')}>
        <div>
          <strong>{t(album.title)}</strong>
          <Popover.Close asChild><Button size="icon" variant="ghost" aria-label={t('关闭')}><X /></Button></Popover.Close>
        </div>
        <small>{album.artist} · {album.opus}</small>
        <label><Checkbox checked={include} onChange={next => { setInclude(next); setCopied(undefined); }} />
          {t('从 {0} 开始', clock(at))}</label>
        <Input ref={link} value={url} aria-label={t('演奏链接')} readOnly onFocus={event => event.target.select()} />
        <div role="status">
          {copied === 'manual' && <small>{t('请手动复制已选中的链接。')}</small>}
          <Button onClick={copy}>
            {copied === 'yes' ? <><Check />{t('已复制')}</> : <><Copy />{t('复制链接')}</>}
          </Button>
        </div>
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>;
}
