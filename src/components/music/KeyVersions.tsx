import { useAuth } from '@clerk/react';
import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpenText,
  Check,
  ChevronRight,
  CloudCheck,
  LockKeyhole,
  Plus,
} from 'lucide-react';
import { AccountProvider, Login, api } from '../AccountLibrary';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { LoadingStatus } from '../ui/loading-status';
import { display, errorText, message, t, type DisplayText } from '../../i18n';
import { interval, type Transposition } from '../../engine/transpose';
import { changedKey, sameChoice, targetInterval, type KeyChoice } from '../../engine/modes';
import { keyVersion, versionLabel, type KeyVersion } from '../../store/scoreKeys';
import { describeKey, keyLabel, methodName, offset } from './keyLabels';
import { identifySignedInUser, trackCloudItemSaved } from '../../lib/analytics';
import { KeyName, Signature } from './KeySignature';
import type { Panel } from './TransposeTools';

type Props = {
  title: string;
  state: Transposition;
  panel: 'versions' | 'save';
  show: (p: Panel) => void;
  disabled: boolean;
  choose: (n: KeyChoice) => void;
};
type Row = { id: string; take_label: string | null; has_performance: number };

export default function KeyVersions({
  publishableKey,
  ...props
}: Props & { publishableKey: string | null }) {
  if (!publishableKey || !navigator.onLine)
    return <p className="key-note">{t('连接云端曲库后即可保存和打开调性版本。')}</p>;
  return (
    <AccountProvider publishableKey={publishableKey}>
      <Library {...props} />
    </AccountProvider>
  );
}

function Library(props: Props) {
  const { isLoaded, userId } = useAuth();
  const [login, setLogin] = useState(false);
  useEffect(() => {
    if (isLoaded && userId) void identifySignedInUser(userId);
  }, [isLoaded, userId]);
  if (!isLoaded) return <LoadingStatus>{t('检查登录状态…')}</LoadingStatus>;
  if (userId) return <PrivateVersions key={userId} {...props} />;
  if (login)
    return (
      <div className="key-login">
        <Login />
      </div>
    );
  return (
    <>
      <p>{t('登录后可以保存多个调性版本，在手机和电脑上接着用。')}</p>
      <p className="key-note">{t('本机移调、记住调性和导出乐谱都无需登录。')}</p>
      <div className="key-actions">
        <Button variant="ghost" onClick={() => props.show('key')}>
          {t('暂不登录')}
        </Button>
        <Button onClick={() => setLogin(true)}>{t('登录')}</Button>
      </div>
    </>
  );
}

function PrivateVersions({ state, panel, title, show, choose, disabled }: Props) {
  const { getToken } = useAuth();
  const { identity, original, semitones } = state;
  const [list, setList] = useState<(KeyVersion & { id: string })[]>();
  const [error, fail] = useState<DisplayText>('');
  const [pending, saving] = useState(false);
  const [name, rename] = useState(keyLabel(state));
  const [saved, done] = useState(false);
  const [attempt, retry] = useState(0);
  const midi = original.piece.scoreMidi;
  const savingHere = useRef(false);
  useEffect(() => {
    savingHere.current = panel === 'save';
    return () => {
      savingHere.current = false;
    };
  }, [panel]);
  useEffect(() => {
    void attempt;
    if (panel !== 'versions') return;
    let canceled = false;
    fail('');
    api(getToken, 'library')
      .then((response) => response.json())
      .then((rows: Row[]) => {
        if (!canceled)
          setList(
            rows.flatMap((row) => {
              const version = !row.has_performance && keyVersion(row.take_label);
              return version && version.identity === identity ? [{ ...version, id: row.id }] : [];
            }),
          );
      })
      .catch((e) => {
        if (!canceled) fail(() => errorText(e) || message('请求未完成，请重试。'));
      });
    return () => {
      canceled = true;
    };
  }, [getToken, identity, panel, attempt]);
  async function save() {
    if (pending || !identity || !name.trim() || !changedKey(state)) return;
    saving(true);
    fail('');
    const form = new FormData();
    const key = keyLabel(state);
    const label = name.trim() === key ? key : name.trim() + ' · ' + key;
    const suffix =
      ' · ' +
      label +
      ' (' +
      offset(semitones) +
      ')' +
      (state.arrangement ? ' · ' + methodName(state.arrangement) : '');
    form.set('title', title.slice(0, 200 - suffix.length) + suffix);
    // Save the untouched source alongside a reversible offset. The existing
    // private library owns access checks, quota enforcement and erasure.
    form.set('source', original.source);
    form.set(
      'take_label',
      versionLabel({ identity, semitones, arrangement: state.arrangement, name: name.trim() }),
    );
    try {
      const response = await api(getToken, 'library', form);
      if (!(await response.json()).ready) throw Error('Not ready');
      trackCloudItemSaved({ itemType: 'key_version', outcome: 'success' });
      if (!savingHere.current) return;
      done(true);
      setList(undefined);
      show('versions');
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      trackCloudItemSaved({
        itemType: 'key_version',
        outcome: msg.includes('额度') || msg.includes('limit') ? 'quota_limit' : 'error',
      });
      if (savingHere.current) fail(() => errorText(e) || message('请求未完成，请重试。'));
    } finally {
      saving(false);
    }
  }
  const version = (id: string, choice: KeyChoice, heading: string) => {
    const { semitones: shift, arrangement } = choice;
    const selected = sameChoice(state, choice);
    const by = interval(midi, shift);
    if (!by) return null;
    return (
      <Button
        key={id}
        className="key-row"
        variant="ghost"
        disabled={disabled || pending}
        aria-pressed={selected}
        onClick={() => (selected ? show(null) : choose(choice))}
      >
        <BookOpenText />
        <span>
          <b>{heading}</b>
          <small>
            {describeKey(targetInterval(by, arrangement), arrangement)} ·{' '}
            {arrangement
              ? methodName(arrangement)
              : shift
                ? t('{0} 个半音', offset(shift))
                : t('原调')}
          </small>
        </span>
        {selected ? <Check /> : <ChevronRight />}
      </Button>
    );
  };
  return (
    <>
      {panel === 'versions' ? (
        <>
          <p className="key-caption">
            {title} · {t('仅自己可见')}
          </p>
          {version('original', { semitones: 0 }, t('原始乐谱'))}
          {!list && !error && <LoadingStatus>{t('正在打开曲库…')}</LoadingStatus>}
          {list?.map((v) => version(v.id, v, v.name))}
          {list && !list.length && <p className="key-note">{t('移调后可保存第一个版本。')}</p>}
          {saved && (
            <Alert variant="info" role="status" className="key-note">
              <CloudCheck aria-hidden />
              <AlertDescription>{t('已保存到「我的音乐」，可跨设备使用。')}</AlertDescription>
            </Alert>
          )}
          {changedKey(state) && (
            <Button className="key-wide" disabled={disabled} onClick={() => show('save')}>
              <Plus />
              {t('另存当前调性')}
            </Button>
          )}
        </>
      ) : (
        <>
          <div className="key-summary">
            <div>
              <b>
                <KeyName text={keyLabel(state)} />
              </b>
              {state.arrangement
                ? methodName(state.arrangement)
                : t('{0} 个半音', offset(semitones))}
            </div>
            <Signature
              by={targetInterval(interval(midi, semitones)!, state.arrangement)}
              highlight
            />
          </div>
          <label htmlFor="versionName">
            {t('版本名称')}
            <Input
              id="versionName"
              value={name}
              maxLength={48}
              onChange={(e) => rename(e.target.value)}
              disabled={pending}
            />
          </label>
          <p className="key-caption">
            {identity.startsWith('file:')
              ? t('保存时会将原始文件和移调设置上传到你的私有曲库。')
              : t('保存到「我的音乐」，原始乐谱保持不变。')}
          </p>
          <hr />
          <div className="key-between">
            <span className="key-remember">
              <LockKeyhole size={15} />
              {t('仅自己可见')}
            </span>
            <Button disabled={pending || !name.trim() || !identity} onClick={save}>
              {pending ? t('正在保存…') : t('保存版本')}
            </Button>
          </div>
        </>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{display(error)}</AlertDescription>
          {panel === 'versions' && (
            <AlertActions>
              <Button variant="outline" size="sm" onClick={() => retry((i) => i + 1)}>
                {t('重试')}
              </Button>
            </AlertActions>
          )}
        </Alert>
      )}
    </>
  );
}
