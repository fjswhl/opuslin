import { lazy, Suspense, useRef, useSyncExternalStore } from 'react';
import { Dialog } from 'radix-ui';
import { ArrowUpDown, Download } from 'lucide-react';
import type { Edition, Transposition } from '../../engine/transpose';
import type { KeyChoice } from '../../engine/modes';
import type { ScorePreset } from '../../engine/presets';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { LoadingStatus } from '../ui/loading-status';

const KeyPanel = lazy(() => import('./KeyPanel'));
const small = window.matchMedia('(max-width: 880px), (max-height: 680px)');
function watch(change: () => void) {
  small.addEventListener('change', change);
  return () => small.removeEventListener('change', change);
}

export type Panel = 'key' | 'versions' | 'save' | 'export' | 'share' | 'print' | null;
export interface KeyProps {
  state: Transposition;
  score: ScorePreset | null;
  startOpen: boolean;
  publishableKey: string | null;
  apply: (edition: Edition, choice: KeyChoice) => void;
}
type Controls = KeyProps & {
  title: string;
  disabled: boolean;
  panel: Panel;
  show: (v: Panel) => void;
  hideExport?: boolean;
};

export function TransposeTools(props: Controls) {
  const { panel, show, disabled, hideExport = false } = props;
  const mobile = useSyncExternalStore(watch, () => small.matches);
  const trigger = useRef<HTMLButtonElement>(null);
  const focus = useRef<HTMLElement | null>(null);
  const exporting = panel === 'export' || panel === 'share' || panel === 'print';
  const content = (
    <Dialog.Content
      className={'key-panel' + (mobile ? ' key-sheet' : '')}
      onOpenAutoFocus={(e) => {
        focus.current = document.activeElement as HTMLElement;
        e.preventDefault();
        (e.target as HTMLElement).focus({ preventScroll: true });
      }}
      onCloseAutoFocus={(e) => {
        e.preventDefault();
        const el = focus.current;
        (el?.isConnected && el.closest('.music-desk') ? el : trigger.current)?.focus({ preventScroll: true });
      }}
    >
      <Suspense fallback={<LoadingStatus>{t('正在加载…')}</LoadingStatus>}>
        <KeyPanel {...props} />
      </Suspense>
    </Dialog.Content>
  );
  return (
    <>
      <Button
        ref={trigger}
        variant="ghost"
        className="key-trigger"
        aria-haspopup="dialog"
        aria-expanded={!!panel && !exporting}
        disabled={disabled}
        onClick={() => show(panel === 'key' ? null : 'key')}
      >
        <ArrowUpDown aria-hidden />
        <span>{t('移调')}</span>
      </Button>
      {!hideExport && (
        <Button
          variant="ghost"
          className="key-export"
          aria-haspopup="dialog"
          aria-expanded={exporting}
          disabled={disabled}
          onClick={() => show(exporting ? null : 'export')}
        >
          <Download aria-hidden />
          <span>{t('导出')}</span>
        </Button>
      )}
      <Dialog.Root
        open={!!panel}
        modal={mobile}
        onOpenChange={(v) => {
          if (!v) show(null);
        }}
      >
        {mobile ? (
          <Dialog.Portal>
            <Dialog.Overlay className="key-dim" />
            {content}
          </Dialog.Portal>
        ) : (
          content
        )}
      </Dialog.Root>
    </>
  );
}
