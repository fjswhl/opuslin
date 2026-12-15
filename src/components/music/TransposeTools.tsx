import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Dialog } from 'radix-ui';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Check,
  ChevronRight,
  Download,
  Info,
  LoaderCircle,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  interval,
  pitchRange,
  suggestions,
  transposeEdition,
  type Edition,
  type Interval,
  type Transposition,
} from '../../engine/transpose';
import { changedKey, sameChoice, type KeyChoice, type Arrangement } from '../../engine/modes';
import { ModeControls } from './ModeControls';
import type { ScorePreset } from '../../engine/presets';
import { rememberShift, rememberedShift } from '../../store/scoreKeys';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectOption } from '../ui/select';
import { describeKey, offset } from './keyLabels';
import './transpose.css';

const VersionPanel = lazy(() => import('./KeyVersions'));
const ExportPanel = lazy(() => import('./ScoreExport'));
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

// Keep both tonics on one treble staff, crossing C in the chosen direction.
function staffDegree(by: Interval) {
  if (!by.known) return 0;
  const letter = 'CDEFGAB'.indexOf(by.tonic[0]);
  return ((letter - by.steps + 14) % 7) + by.steps;
}

export function Signature({
  by,
  highlight = false,
  raised = staffDegree(by) < 0,
}: {
  by: Interval;
  highlight?: boolean;
  raised?: boolean;
}) {
  const flat = by.key < 0;
  const marks = flat ? [32, 20, 36, 24, 40, 28, 44] : [16, 28, 12, 24, 36, 20, 32];
  const y = 56 - (staffDegree(by) + (raised ? 7 : 0)) * 4;
  const x = Math.abs(by.key) > 5 ? 110 : 97;
  return (
    <svg className="key-staff" viewBox="0 0 126 68" aria-hidden>
      <path d="M3 16H123 M3 24H123 M3 32H123 M3 40H123 M3 48H123" stroke="var(--ink-3)" strokeWidth=".85" />
      <text x="9" y="48">
        &#xe050;
      </text>
      {by.known &&
        marks.slice(0, Math.abs(by.key)).map((pos, i) => (
          <text key={i} x={36 + i * 8.5} y={pos + 16}>
            {flat ? '\ue260' : '\ue262'}
          </text>
        ))}
      {by.known && (
        <g color={highlight ? 'var(--red)' : 'var(--ink)'}>
          {y <= 8 && <path d={'M' + (x - 9) + ' 8h18'} stroke="var(--ink)" strokeWidth="1.2" />}
          {y === 56 && <path d={'M' + (x - 9) + ' 56h18'} stroke="var(--ink)" strokeWidth="1.2" />}
          <ellipse fill="currentColor" cx={x} cy={y} rx="5.7" ry="3.75" transform={'rotate(-21 ' + x + ' ' + y + ')'} />
          <path
            d={y >= 36 ? 'M' + (x + 5) + ' ' + (y - 1) + 'v-26' : 'M' + (x - 5) + ' ' + (y + 1) + 'v26'}
            stroke="currentColor"
            strokeWidth="1.25"
          />
        </g>
      )}
    </svg>
  );
}

function label(by: Interval) {
  if (!by.known) return describeKey(by);
  return describeKey(by) + ' · ' + (by.semitones ? offset(by.semitones) : t('原调'));
}
const section = {
  key: '乐谱移调',
  versions: '我的调性版本',
  save: '保存调性版本',
  export: '导出与分享',
  print: 'PDF 乐谱',
  share: '分享调性链接',
} as const;

function KeyPanel({ panel, state, publishableKey, show, score, title, disabled, apply }: Controls) {
  const { original, semitones, identity } = state;
  const midi = original.piece.scoreMidi;
  const [shift, change] = useState(semitones);
  const active = changedKey(state);
  const [arranging, setArranging] = useState(!!state.arrangement);
  const [settings, setSettings] = useState<Arrangement>(
    () =>
      state.arrangement ?? { mode: midi.header.keySignatures[0]?.scale === 'minor' ? 'major' : 'minor', smart: true },
  );
  const [remember, setRemember] = useState(() => !active || sameChoice(rememberedShift(identity), state));
  const [error, fail] = useState<false | 'range' | 'score'>(false);
  const [working, setWorking] = useState(false);
  const job = useRef<AbortController | null>(null);
  const header = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = header.current?.closest('.key-panel:not(.key-sheet)');
    if (!el) return;
    // Leave room for the fixed transport when tabs or languages change.
    const observer = new ResizeObserver(() => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { low, high } = useMemo(() => pitchRange(original), [original]);
  const { choices, easiest } = useMemo(() => suggestions(midi, low, high), [midi, low, high]);
  const from = interval(midi, 0)!;
  const to = interval(midi, shift)!;
  const choice: KeyChoice = { semitones: shift, arrangement: arranging && from.known ? settings : undefined };
  const changed = !sameChoice(state, choice);
  const saving = working || disabled;
  const back = panel === 'print' || panel === 'share' ? 'export' : 'key';

  useEffect(() => () => job.current?.abort(), []);
  function pick(n: number) {
    change(n);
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
  const actions = active && !changed;
  return (
    <>
      <div ref={header} className="key-top">
        {panel !== 'key' && (
          <Button variant="ghost" size="icon" aria-label={t('返回')} onClick={() => show(back)} disabled={working}>
            <ArrowLeft />
          </Button>
        )}
        <Dialog.Title>{t(section[panel])}</Dialog.Title>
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
          <div className="key-tabs" role="group" aria-label={t('调性工具')}>
            <Button
              size="sm"
              variant="ghost"
              aria-pressed={!arranging}
              disabled={saving}
              onClick={() => {
                setArranging(false);
                fail(false);
              }}
            >
              {t('半音移调')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              id="arrangeMode"
              aria-pressed={arranging}
              disabled={saving}
              onClick={() => {
                setArranging(true);
                fail(false);
              }}
            >
              {t('调式改编')}
            </Button>
          </div>
          {arranging ? (
            from.known ? (
              <ModeControls
                {...{ original, from, to, choices }}
                arrangement={settings}
                disabled={saving}
                change={(n, a) => {
                  pick(n);
                  setSettings(a);
                }}
              />
            ) : (
              <p className="key-note">
                <Info />
                {t('这份谱未标明原调。请先在源文件中标注大小调，也可以使用半音移调。')}
              </p>
            )
          ) : (
            <>
              <div className="key-compare">
                <div>
                  <span>{t('原调')}</span>
                  <Signature by={from} raised={staffDegree(to) < 0} />
                  <strong>{from.known ? describeKey(from) : t('未标调')}</strong>
                </div>
                <ArrowRight aria-hidden />
                <div>
                  <span>{t('目标调性')}</span>
                  <Signature by={to} highlight={shift !== 0} />
                  <Select
                    aria-label={t('目标调性')}
                    id="targetKey"
                    value={shift}
                    disabled={saving}
                    valueLabel={describeKey(to)}
                    wrapperClassName="key-choice"
                    onValueChange={(v) => pick(Number(v))}
                  >
                    {choices.map((v) => (
                      <SelectOption key={v.semitones} value={v.semitones}>
                        {label(v)}
                      </SelectOption>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="key-step">
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={t('降低半音')}
                  onClick={() => pick(shift - 1)}
                  disabled={saving || !choices.some((v) => v.semitones === shift - 1)}
                >
                  <Minus />
                </Button>
                <output aria-live="polite">
                  <b>{offset(shift)}</b> {t('个半音')}
                </output>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={t('升高半音')}
                  onClick={() => pick(shift + 1)}
                  disabled={saving || !choices.some((v) => v.semitones === shift + 1)}
                >
                  <Plus />
                </Button>
              </div>
              {atLimit && (
                <p role="status" className="key-note">
                  <Info />
                  {shift === low ? t('再降将低于钢琴最低音 A0。') : t('再升将超出钢琴最高音 C8。')}
                </p>
              )}
              {easiest.length > 0 && (
                <div className="key-suggestions">
                  <h3>{t('推荐易读调性')}</h3>
                  <span>{t('按调号和移调幅度推荐')}</span>
                  <div>
                    {easiest.map((v) => (
                      <Button
                        variant="surface"
                        key={v.semitones}
                        aria-pressed={v.semitones === shift}
                        disabled={saving}
                        onClick={() => pick(v.semitones)}
                      >
                        <strong>{describeKey(v)}</strong>
                        <small>
                          {!v.key ? t('无升降号') : t(v.key > 0 ? '{0} 个升号' : '{0} 个降号', Math.abs(v.key))} ·{' '}
                          {offset(v.semitones)}
                        </small>
                        {v.semitones === shift && <Check aria-hidden />}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
          {identity && (!arranging || from.known) && (
            <label className="key-remember">
              <Checkbox
                checked={remember}
                onChange={(checked) => {
                  if (saving) return;
                  setRemember(checked);
                  if (!changed && active) rememberShift(identity, checked ? choice : undefined);
                }}
              />
              {t('下次打开这首作品时沿用此调')}
            </label>
          )}
          <div className="key-actions">
            <Button
              disabled={saving || !(shift || active || arranging)}
              variant="ghost"
              onClick={() => {
                if (active) void move({ semitones: 0 });
                else {
                  pick(0);
                  setArranging(false);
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
            ) : actions ? (
              <>
                <Button disabled={disabled} variant="outline" onClick={() => show('save')}>
                  {t('保存版本')}
                </Button>
                <Button onClick={() => show('export')}>{t('导出与分享')}</Button>
              </>
            ) : (
              <Button
                id="applyKey"
                disabled={saving || !changed || (arranging && !from.known)}
                onClick={() => move(choice)}
              >
                {arranging ? t('应用改编') : error ? t('重新移调') : t('应用移调')}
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
  const { panel, show, state, disabled } = props;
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
        aria-pressed={changedKey(state)}
        disabled={disabled}
        onClick={() => show(panel === 'key' ? null : 'key')}
      >
        <ArrowUpDown aria-hidden />
        <span>
          {t('移调')}
          {state.semitones ? ' ' + offset(state.semitones) : ''}
        </span>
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
