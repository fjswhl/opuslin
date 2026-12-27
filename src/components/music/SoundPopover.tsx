import { lazy, Suspense, useState } from 'react';
import { Popover } from 'radix-ui';
import { ArrowUpRight, AudioLines, X } from 'lucide-react';
import { display, t } from '../../i18n';
import { useStudioStore } from '../../store/useStudioStore';
import { Button } from '../ui/button';

const SoundFields = lazy(() =>
  import('../TransportBar').then((m) => ({ default: m.SoundFields })),
);

export function SoundPopover({ disabled = false }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const pianoStatus = useStudioStore((s) => s.pianoStatus);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button
          className="sound-trigger"
          variant="ghost"
          disabled={disabled}
          aria-label={t('声音设置')}
        >
          <AudioLines aria-hidden />
          <span>{t('声音')}</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="sound-popover"
          side="bottom"
          align="start"
          alignOffset={-58}
          sideOffset={6}
          collisionPadding={{ top: 12, right: 12, bottom: 84, left: 12 }}
          aria-label={t('声音设置')}
        >
          <div className="sound-popover-head">
            <strong>{t('声音与声场')}</strong>
            <Popover.Close asChild>
              <Button size="icon" variant="ghost" aria-label={t('关闭')}>
                <X />
              </Button>
            </Popover.Close>
          </div>
          <Suspense fallback={null}>
            <SoundFields pianoStatus={display(pianoStatus)} compact idPrefix="editor-" />
          </Suspense>
          <div className="sound-popover-foot">
            <a href="/studio" onClick={() => setOpen(false)}>
              {t('打开演奏室')}
              <ArrowUpRight size={14} aria-hidden />
            </a>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
