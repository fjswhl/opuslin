import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Dialog } from 'radix-ui';
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronRight,
  Download,
  LoaderCircle,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  interval,
  pitchRange,
  suggestions,
  transposeEdition,
  type Edition,
  type Transposition,
} from '../../engine/transpose';
import { changedKey, sameChoice, type KeyChoice, type Mode } from '../../engine/modes';
import { ModeControls } from './ModeControls';
import type { ScorePreset } from '../../engine/presets';
import { rememberShift, rememberedShift } from '../../store/scoreKeys';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import './transpose.css';

const VersionPanel = lazy(() => import('./KeyVersions'));
const loadExportPanel = () => import('./ScoreExport');
const ExportPanel = lazy(loadExportPanel);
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
};

const section = {
  key: '调性与改编',
  versions: '我的调性版本',
  save: '保存调性版本',
  export: '导出与分享',
  print: 'PDF 乐谱',
  share: '分享调性链接',
} as const;

function KeyPanel({ panel, state, publishableKey, show, score, title, disabled, apply }: Controls) {
  const { original, semitones, identity } = state;
  const midi = original.piece.scoreMidi;
  const from = interval(midi, 0)!;
  const originalMode: Mode = from.minor ? 'minor' : 'major';
  const [shift, change] = useState(semitones);
  const active = changedKey(state);
  const [mode, setMode] = useState<Mode>(() => state.arrangement?.mode ?? originalMode);
  const [smart, setSmart] = useState<boolean>(() => state.arrangement?.smart ?? true);
  const [remember, setRemember] = useState(() => !active || sameChoice(rememberedShift(identity), state));
  const [error, fail] = useState<false | 'range' | 'score'>(false);
  const [working, setWorking] = useState(false);
  const job = useRef<AbortController | null>(null);
  const header = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = header.current?.closest('.key-panel:not(.key-sheet)');
    if (!el) return;
    // Leave room for the fixed transport when controls or languages change.
    const observer = new ResizeObserver(() => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { low, high } = useMemo(() => pitchRange(original), [original]);
  const { choices, easiest } = useMemo(() => suggestions(midi, low, high), [midi, low, high]);
  const to = interval(midi, shift)!;
  const isModeChanged = from.known && mode !== originalMode;
  const choice: KeyChoice = {
    semitones: shift,
    arrangement: isModeChanged ? { mode, smart } : undefined,
  };
  const changed = !sameChoice(state, choice);
  const saving = working || disabled;
  const back = panel === 'print' || panel === 'share' ? 'export' : 'key';

  useEffect(() => () => job.current?.abort(), []);

  function pickShift(n: number) {
    change(n);
    fail(false);
  }
  function pickMode(m: Mode) {
    setMode(m);
    fail(false);
  }
  function pickSmart(v: boolean) {
    setSmart(v);
    fail(false);
  }

  async function move(next: KeyChoice, persist: boolean | null = remember) {
    if (saving || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setWorking(true);
    fail(false);
    try {
      const target = await transposeEdition(original, next, controller.signal);
      if (controller.signal.aborted) return;
      apply(target, next);
      if (persist !== null) rememberShift(identity, persist ? next : undefined);
      show(null);
    } catch (e) {
      if (!controller.signal.aborted) fail(e instanceof RangeError && next.arrangement ? 'range' : 'score');
    } finally {
      job.current = null;
      if (!controller.signal.aborted) setWorking(false);
    }
  }

  if (!panel) return null;
  const atLimit = (shift === low && low > -12) || (shift === high && high < 12);
  const isApplied = active && !changed;
  const heading = panel === 'key' && !from.known ? t('乐谱移调') : t(section[panel]);

  const preference = identity && (
    <label className="key-remember">
      <Checkbox
        checked={remember}
        onChange={(checked) => {
          if (saving) return;
          setRemember(checked);
          if (!changed && active) rememberShift(identity, checked ? choice : undefined);
        }}
      />
      <span>{t('下次打开这首作品时沿用此调')}</span>
    </label>
  );

  return (
    <>
      <div ref={header} className="key-top">
        {panel !== 'key' && (
          <Button variant="ghost" size="icon" aria-label={t('返回')} onClick={() => show(back)} disabled={working}>
            <ArrowLeft />
          </Button>
        )}
        <Dialog.Title>{heading}</Dialog.Title>
        {panel === 'key' && (
          <Button variant="ghost" className="my-keys" disabled={saving} onClick={() => show('versions')}>
            {t('我的版本')}
            <ChevronRight />
          </Button>
        )}
        <Dialog.Close asChild>
          <Button variant="ghost" size="icon" aria-label={t('关闭')}>
            <X />
          </Button>
        </Dialog.Close>
      </div>
      <Dialog.Description className="sr-only">
        {title} · {t('乐谱、演奏和琴键将同步移调。原谱保留。')}
      </Dialog.Description>
      {panel === 'key' ? (
        <>
          <ModeControls
            {...{
              original,
              from,
              to,
              choices,
              easiest,
              originalMode,
              mode,
              smart,
              isModeChanged,
              isApplied,
              atLimit,
              low,
              preference,
              pickShift,
              pickMode,
              pickSmart,
            }}
            disabled={saving}
          />
          <div className="key-actions key-primary">
            <Button
              disabled={saving || !(shift || active || isModeChanged)}
              variant="ghost"
              onClick={() => {
                if (active) void move({ semitones: 0 });
                else {
                  pickShift(0);
                  setMode(originalMode);
                }
              }}
            >
              <RotateCcw />
              {t('恢复原调')}
            </Button>
            {working ? (
              <Button disabled>
                <LoaderCircle className="spin" />
                {t('正在移调…')}
              </Button>
            ) : isApplied ? (
              <Button disabled={disabled} onClick={() => show('save')}>
                {t('保存版本')}
              </Button>
            ) : (
              <Button id="applyKey" disabled={saving || !changed} onClick={() => move(choice)}>
                {isModeChanged ? t('应用改编') : error ? t('重新移调') : t('应用移调')}
              </Button>
            )}
          </div>
        </>
      ) : (
        <Suspense fallback={<p role="status">{t('正在加载…')}</p>}>
          {panel === 'save' || panel === 'versions' ? (
            <VersionPanel
              {...{ title, state, show, panel, publishableKey }}
              disabled={saving}
              choose={(n) => move(n, null)}
            />
          ) : (
            <ExportPanel {...{ title, state, show, panel, score }} />
          )}
        </Suspense>
      )}
      {working && panel !== 'key' && <p role="status">{t('正在移调…')}</p>}
      {error && (
        <p role="alert">
          {error === 'range'
            ? t('改编后有音符超出 A0–C8，请调整主音。')
            : t('未能生成新谱。已保留当前调性和播放位置。')}
        </p>
      )}
    </>
  );
}

export function TransposeTools(props: Controls) {
  const { panel, show, disabled } = props;
  // A deployment during a long performance can retire this build's chunks
  // before the first export. Warm the module only when a score is open.
  useEffect(() => {
    void loadExportPanel().catch(() => {});
  }, []);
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
      <KeyPanel {...props} />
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
