import { ConfirmAction, LibraryUsage, PolicyLinks, type Usage } from './AccountControls';
import { Jacket, Vinyl } from './records/Artwork';
import {
  message,
  errorText,
  display,
  type DisplayText,
  LocalizedError,
  t,
  getLocale,
  useLocale,
  type Locale,
} from '../i18n';
import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Download,
  FileMusic,
  LibraryBig,
  Link2,
  LockKeyhole,
  LogOut,
  MoreHorizontal,
  Unlink,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import {
  captureNotation,
  packNotation,
  unpackNotation,
  notationFromSource,
} from '../engine/savedNotation';
import { Alert, AlertActions, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { LoadingStatus } from './ui/loading-status';
import { LiveStatus } from './ui/live-status';
import { keyVersion } from '../store/scoreKeys';
import { navigate as navigateRoute } from '../navigation';
import { useScoreStore } from '../store/useScoreStore';
import {
  identifySignedInUser,
  resetSignedInUser,
  trackAccountClosure,
  trackAuthCompleted,
  trackCloudItemSaved,
  trackPieceOpened,
  trackShareCreated,
} from '../lib/analytics';

import { ClerkFailed, ClerkProvider, SignIn, useAuth, useClerk, useUser } from '@clerk/react';

type ClerkLocalization = typeof import('@clerk/localizations/zh-CN').zhCN;

const clerkLocaleLoaders: Partial<Record<Locale, () => Promise<ClerkLocalization>>> = {
  'zh-CN': () => import('@clerk/localizations/zh-CN').then((m) => m.zhCN),
  'zh-TW': () => import('@clerk/localizations/zh-TW').then((m) => m.zhTW),
  ja: () => import('@clerk/localizations/ja-JP').then((m) => m.jaJP),
  ko: () => import('@clerk/localizations/ko-KR').then((m) => m.koKR),
  de: () => import('@clerk/localizations/de-DE').then((m) => m.deDE),
  fr: () => import('@clerk/localizations/fr-FR').then((m) => m.frFR),
};
const clerkLocaleCache: Partial<Record<Locale, ClerkLocalization>> = {};
interface Item {
  created_at: number;
  id: string;
  title: string;
  filename: string;
  has_performance: number;
  has_audio: number;
  take_label: string | null;
  share_id: string | null;
}
interface Draft {
  title: string;
  source?: File;
  notation?: Blob;
  performance?: Uint8Array<ArrayBuffer>;
  takeLabel?: string;
}
type Intent = 'editor' | 'studio';

type GetToken = () => Promise<string | null>;
export async function api(
  getToken: GetToken,
  path: string,
  body?: FormData | Blob,
  method = body ? 'POST' : 'GET',
  optional = false,
) {
  const token = await getToken();
  if (!token) throw new LocalizedError('登录已过期，请重新打开我的曲库并登录。');
  const response = await fetch('/api/' + path, {
    method,
    body,
    headers: { 'Accept-Language': getLocale(), Authorization: 'Bearer ' + token },
  });
  if (optional && response.status === 404) return response;
  if (!response.ok) {
    if (response.status === 401) throw new LocalizedError('登录已过期，请重新打开我的曲库并登录。');
    if (response.status === 429) throw new LocalizedError('操作过于频繁，请在一分钟后重试。');
    if (response.status === 413) throw new LocalizedError('文件过大，请减小文件后重试。');
    const { code } = await response.json().catch(() => ({}));
    if (code === 'library_limit')
      throw new LocalizedError('云端空间或今日新增额度已用完，请前往个人中心查看。');
    if (code === 'share_limit')
      throw new LocalizedError('公开分享数量已达上限，请先撤销其他分享。');
    if (code === 'closing') throw new LocalizedError('已申请注销账号，暂时无法保存或分享。');
    if (code === 'paused' || response.status === 503)
      throw new LocalizedError('云端服务暂时不可用，请稍后重试。');
    throw new LocalizedError('请求未完成，请重试。');
  }
  return response;
}

async function currentDraft(intent: Intent): Promise<Draft> {
  if (intent === 'editor') {
    const { originalFile, lyCode, selectedPresetId, loading } = useScoreStore.getState();
    if (loading || (!originalFile && !lyCode.trim())) throw new LocalizedError('请先打开乐谱。');
    const title =
      originalFile?.name.replace(/\.[^.]+$/, '') ||
      lyCode.match(/^\s*title\s*=\s*"([^"\n]+)"/m)?.[1] ||
      selectedPresetId;
    return { title, source: originalFile ?? new File([lyCode], selectedPresetId + '.ly') };
  }
  const { useStudioStore } = await import('../store/useStudioStore');
  const s = useStudioStore.getState();
  const take = s.takes.find((item) => item.id === s.activeTakeId);
  if (!take || s.busy) throw new LocalizedError('请先完成演奏生成。');
  const original = take.scoreBytes && s.activeTrack === 'score';
  const performance = new Uint8Array(s.activeMidi(original ? 'score' : 'final_restored'));
  const notation =
    s.savedNotation ??
    (s.performanceSource && s.loadSheetPages && s.scoreMidi
      ? await captureNotation(
          s.loadSheetPages,
          s.scoreMidi,
          original ? s.scoreNotes : take.restoredNotes,
          s.writtenChords,
          s.totalBars,
          !!s.midiNotation,
        )
      : null);
  return {
    title: display(s.performanceTitle),
    performance,
    notation: notation ? await packNotation(notation) : undefined,
    takeLabel: original ? t('原谱演奏') : display(take.label),
  };
}

// Keep Clerk's completion redirect inside the workspace so authentication preserves the selected take.
const completed = '?opuslin-clerk=complete';
function navigate(to: string) {
  const url = new URL(to, location.href);
  if (
    url.origin === location.origin &&
    url.pathname === '/' &&
    (url.search === completed || url.search === '?pianora-clerk=complete')
  )
    return;
  location.assign(url.href);
}

export function AccountProvider({
  publishableKey,
  children,
  recovery,
}: {
  publishableKey: string;
  children: ReactNode;
  recovery?: ReactNode;
}) {
  const locale = useLocale();
  const [base, setBase] = useState<ClerkLocalization | undefined>(() => clerkLocaleCache[locale]);
  useEffect(() => {
    const load = clerkLocaleLoaders[locale];
    if (!load) {
      setBase(undefined);
      return;
    }
    if (clerkLocaleCache[locale]) {
      setBase(clerkLocaleCache[locale]);
      return;
    }
    let active = true;
    void load()
      .then((loc) => {
        clerkLocaleCache[locale] = loc;
        if (active) setBase(loc);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [locale]);
  const localization = {
    ...base,
    signIn: {
      ...base?.signIn,
      start: { ...base?.signIn?.start, title: t('登录 Opuslin'), titleCombined: t('登录 Opuslin') },
    },
    signUp: {
      ...base?.signUp,
      start: { ...base?.signUp?.start, subtitle: 'Opuslin', subtitleCombined: 'Opuslin' },
    },
  };
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      localization={localization}
      routerPush={navigate}
      routerReplace={navigate}
      signInForceRedirectUrl={'/' + completed}
      signUpForceRedirectUrl={'/' + completed}
    >
      <ClerkFailed>
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{t('请求未完成，请重试。')}</AlertDescription>
          {recovery && <AlertActions>{recovery}</AlertActions>}
        </Alert>
      </ClerkFailed>
      {children}
    </ClerkProvider>
  );
}

export function Login() {
  useEffect(
    () => () => {
      // Strip any internal `#/...` fragment left behind by Clerk's hash-routed dialog.
      if (location.hash.startsWith('#/')) {
        history.replaceState(history.state, '', location.pathname + location.search);
      }
    },
    [],
  );
  return (
    <div className="login-with-policy">
      <SignIn
        routing="hash"
        withSignUp
        oauthFlow="popup"
        appearance={{
          variables: { colorPrimary: '#ab3018', borderRadius: '8px' },
          elements: {
            rootBox: { maxWidth: '100%' },
            cardBox: { maxWidth: '100%', boxShadow: 'none', border: '1px solid #e5dacb' },
          },
        }}
      />
      <PolicyLinks />
    </div>
  );
}

function LoginDialog({ close, title }: { close: () => void; title: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const closed = useRef(false);
  const dismiss = () => {
    if (closed.current) return;
    closed.current = true;
    close();
  };
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.setAttribute('closedby', 'any');
    if (!dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      className="save-login"
      ref={ref}
      aria-label={title}
      onCancel={dismiss}
      onClose={dismiss}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') ref.current?.close();
      }}
    >
      <header>
        <strong>{title}</strong>
        <button type="button" aria-label={t('关闭')} onClick={() => ref.current?.close()}>
          <X size={18} />
        </button>
      </header>
      <Login />
    </dialog>
  );
}

type TrialProps = { finish: (signedIn: boolean) => void };
export function TrialSignIn({ publishableKey, finish }: TrialProps & { publishableKey: string }) {
  return (
    <AccountProvider
      publishableKey={publishableKey}
      recovery={<Button onClick={() => finish(false)}>{t('关闭')}</Button>}
    >
      <TrialCheck finish={finish} />
    </AccountProvider>
  );
}
function TrialCheck({ finish }: TrialProps) {
  const { isLoaded, userId } = useAuth();
  useEffect(() => {
    if (isLoaded && userId) {
      void identifySignedInUser(userId);
      finish(true);
    }
  }, [isLoaded, userId, finish]);
  if (!isLoaded) return <LoadingStatus>{t('检查登录状态…')}</LoadingStatus>;
  return userId ? null : (
    <LoginDialog
      title={t('今日的游客体验已用完。登录后可继续，或在 UTC 零时后重试。')}
      close={() => finish(false)}
    />
  );
}

type SaveProps = { intent: Intent; finish: (saved: boolean, error?: DisplayText) => void };
export function SaveRequest({ publishableKey, ...props }: SaveProps & { publishableKey: string }) {
  return (
    <AccountProvider
      publishableKey={publishableKey}
      recovery={
        <Button variant="outline" size="sm" onClick={() => props.finish(false)}>
          {t('关闭')}
        </Button>
      }
    >
      <SaveDraft {...props} />
    </AccountProvider>
  );
}

function SaveDraft({ intent, finish }: SaveProps) {
  const { getToken, isLoaded, userId } = useAuth();
  const [draft, setDraft] = useState<Draft | null>(null);
  const sawGuest = useRef(false);
  const callback = useRef(finish);
  callback.current = finish;
  useEffect(() => {
    if (isLoaded && !userId) sawGuest.current = true;
    if (isLoaded && userId) {
      void identifySignedInUser(userId);
      if (sawGuest.current) {
        sawGuest.current = false;
        trackAuthCompleted('save_library');
      }
    }
  }, [isLoaded, userId]);
  useEffect(() => {
    let active = true;
    currentDraft(intent)
      .then((value) => {
        if (active) setDraft(value);
      })
      .catch((err) => {
        if (active) callback.current(false, errorText(err));
      });
    return () => {
      active = false;
    };
  }, [intent]);
  const submitted = useRef<Promise<Response> | null>(null);
  useEffect(() => {
    if (!draft || !isLoaded || !userId) return;
    let active = true;
    const form = new FormData();
    form.set('title', draft.title);
    if (draft.source) form.set('source', draft.source);
    if (draft.notation) form.set('notation', draft.notation, 'notation.gz');
    if (draft.performance) {
      form.set(
        'performance',
        new Blob([draft.performance], { type: 'audio/midi' }),
        'performance.mid',
      );
      form.set('take_label', draft.takeLabel ?? '');
    }
    submitted.current ??= api(getToken, 'library', form);
    submitted.current
      .then(() => {
        trackCloudItemSaved({
          itemType: intent === 'studio' ? 'performance' : 'score',
          outcome: 'success',
        });
        if (active) callback.current(true);
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : '';
        trackCloudItemSaved({
          itemType: intent === 'studio' ? 'performance' : 'score',
          outcome: msg.includes('额度') || msg.includes('limit') ? 'quota_limit' : 'error',
        });
        if (active) callback.current(false, errorText(err));
      });
    return () => {
      active = false;
    };
  }, [draft, isLoaded, userId, getToken, intent]);
  return isLoaded && !userId && draft ? (
    <LoginDialog title={t('登录后将保存《{0}》。', draft.title)} close={() => finish(false)} />
  ) : null;
}

export default function AccountLibrary({
  publishableKey,
  search = '',
  embedded = false,
}: {
  publishableKey: string;
  search?: string;
  embedded?: boolean;
}) {
  return (
    <AccountProvider publishableKey={publishableKey}>
      <Profile search={search} embedded={embedded} />
    </AccountProvider>
  );
}

function Profile({ search, embedded }: { search: string; embedded: boolean }) {
  const { isLoaded, userId } = useAuth();
  const sawGuest = useRef(false);
  useEffect(() => {
    if (isLoaded && !userId) sawGuest.current = true;
    if (isLoaded && userId) {
      void identifySignedInUser(userId);
      if (sawGuest.current) {
        sawGuest.current = false;
        trackAuthCompleted('profile');
      }
    }
  }, [isLoaded, userId]);
  if (!isLoaded) return <LoadingStatus>{t('正在打开曲库…')}</LoadingStatus>;
  if (userId) return <PrivateLibrary key={userId} search={search} embedded={embedded} />;
  const Heading = embedded ? 'h2' : 'h1';
  return (
    <section className="profile-page profile-guest">
      <Card className="guest-cover grid">
        <Vinyl id={4} subtitle="Personal collection" />
        <Heading>{t('个人中心')}</Heading>
        <p>{t('登录后，在这里打开保存的乐谱和演奏，管理分享链接。')}</p>
      </Card>
      <Card className="profile-signin grid">
        <Login />
      </Card>
    </section>
  );
}

function PrivateLibrary({ search, embedded }: { search: string; embedded: boolean }) {
  const { getToken } = useAuth();
  const { signOut } = useClerk();
  const { user } = useUser();
  const mounted = useRef(false);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState<'all' | 'scores' | 'takes' | 'shared'>('all');
  const [status, setStatus] = useState<DisplayText>('');
  const [error, setError] = useState<DisplayText>('');
  const [usage, setUsage] = useState<Usage>();
  const updateUsage = async () => setUsage(await (await api(getToken, 'library/usage')).json());
  const refresh = async () => {
    const [list, stats] = await Promise.all([
      api(getToken, 'library').then((r) => r.json()),
      api(getToken, 'library/usage').then((r) => r.json()),
    ]);
    setItems(list);
    setUsage(stats);
  };
  const requestClosure = (close: boolean) =>
    void run(async () => {
      await api(getToken, 'library/closure', undefined, close ? 'POST' : 'DELETE');
      trackAccountClosure(close ? 'requested' : 'withdrawn');
      await refresh();
      if (!close) setStatus(() => message('已撤回注销申请，原分享链接不会恢复。'));
    });
  const remove = (item: Item) =>
    void run(async () => {
      await api(getToken, 'library/' + item.id, undefined, 'DELETE');
      setItems((list) => list.filter((row) => row.id !== item.id));
      setStatus(() => message('已删除云端作品并撤销关联分享。'));
      await updateUsage();
    });
  const initLoadRef = useRef(() => {
    void run(refresh);
  });
  initLoadRef.current = () => {
    void run(refresh);
  };
  useEffect(() => {
    mounted.current = true;
    initLoadRef.current();
    return () => {
      mounted.current = false;
    };
  }, []);
  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await work();
    } catch (e) {
      setError(() => errorText(e) || message('操作失败，请重试。'));
    } finally {
      setBusy(false);
    }
  }
  async function openPerformance(item: Item) {
    const path = 'library/' + item.id;
    const [response, sheet, { useStudioStore }] = await Promise.all([
      api(getToken, path + '/performance'),
      api(getToken, path + '/notation', undefined, 'GET', true),
      import('../store/useStudioStore'),
    ]);
    const bytes = new Uint8Array(await response.arrayBuffer());
    let notation = sheet.ok ? await unpackNotation(sheet) : undefined;
    if (!notation) {
      const { recoverNotation } = await import('../store/generationHistory');
      notation = await recoverNotation(bytes, item.title).catch(() => undefined);
      if (!notation && item.filename) {
        const { Midi } = await import('@tonejs/midi');
        const source = await api(getToken, path + '/source', undefined, 'GET', true);
        if (source.ok)
          notation = await notationFromSource(
            new File([await source.blob()], item.filename),
            new Midi(bytes),
          ).catch(() => undefined);
      }
      if (notation && !item.has_audio) {
        // Preserve the existing item and its public link when recovering an older take.
        void packNotation(notation)
          .then((blob) => api(getToken, path + '/notation', blob, 'PUT'))
          .catch(() => {});
      }
    }
    if (!mounted.current) return;
    trackPieceOpened({ source: 'cloud_library', isPublic: false, format: 'mid' });
    useStudioStore.getState().openPerformanceMidi(bytes, item.title, item.take_label, notation);
    navigateRoute('/studio');
  }
  async function share(item: Item, method: 'POST' | 'DELETE') {
    const { share_id } = await (
      await api(getToken, 'library/' + item.id + '/share', undefined, method)
    ).json();
    if (method === 'POST' && share_id) trackShareCreated('private_performance');
    setItems((rows) => rows.map((row) => (row.id === item.id ? { ...row, share_id } : row)));
    await updateUsage();
    setStatus(() => message(share_id ? '有链接的人都可以试听这版演奏。' : '已取消公开分享。'));
  }
  async function openScore(item: Item) {
    const key = !item.has_performance ? keyVersion(item.take_label) : null;
    if (key?.identity.startsWith('catalog:')) {
      const scoreId = key.identity.slice(8);
      trackPieceOpened({ source: 'cloud_library', isPublic: true, scoreId });
      void useScoreStore.getState().selectPreset(scoreId, false, undefined, undefined, key);
      navigateRoute('/editor');
      return;
    }
    const file = new File(
      [await (await api(getToken, 'library/' + item.id + '/source')).blob()],
      item.filename,
    );
    if (!mounted.current) return;
    if (!(await useScoreStore.getState().importFile(file, key ?? undefined)))
      throw new LocalizedError('无法打开这份乐谱。');
    if (mounted.current) navigateRoute('/editor');
  }
  async function download(item: Item) {
    const blob = await (await api(getToken, 'library/' + item.id + '/performance')).blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = item.title + '.mid';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const filters = [
    { key: 'all', label: t('全部作品'), rows: items },
    { key: 'scores', label: t('乐谱'), rows: items.filter((item) => item.filename) },
    { key: 'takes', label: t('演奏'), rows: items.filter((item) => item.has_performance) },
    { key: 'shared', label: t('已分享'), rows: items.filter((item) => item.share_id) },
  ] as const;
  const activeFilter = filters.find((f) => f.key === filter)!;
  const filtered = activeFilter.rows;
  const visible = filtered.filter((item) =>
    [item.title, item.filename, item.take_label]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const collectionAnnouncement =
    busy || error
      ? ''
      : !visible.length
        ? items.length
          ? t('暂无此类作品')
          : t('曲库里还没有作品')
        : `${activeFilter.label} · ${visible.length === 1 ? t('1 部作品') : t('{0} 部作品', visible.length)}`;
  const date = new Intl.DateTimeFormat(getLocale(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const name = user?.fullName || user?.username || t('个人中心');
  const initial = Array.from(
    user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || 'P',
  )[0];
  const Heading = embedded ? 'h2' : 'h1';
  return (
    <section className="profile-page">
      <Card asChild className="profile-cover">
        <header>
          <div className="profile-monogram" aria-hidden="true">
            {initial.toUpperCase()}
          </div>
          <div className="profile-identity">
            <Heading>{name}</Heading>
            <p title={user?.primaryEmailAddress?.emailAddress}>
              {user?.primaryEmailAddress?.emailAddress}
            </p>
          </div>
          <Button
            variant="outline"
            className="profile-signout"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                resetSignedInUser();
                await signOut({ redirectUrl: '/profile' });
              })
            }
          >
            <LogOut />
            {t('退出登录')}
          </Button>
        </header>
      </Card>
      <Card asChild className="profile-collection">
        <section aria-labelledby="collection-title">
          <header>
            <h2 id="collection-title">{t('我的曲库')}</h2>
          </header>
          <div className="seg collection-filters">
            {filters.map((f) => (
              <button
                type="button"
                key={f.key}
                aria-pressed={filter === f.key}
                aria-label={f.key === 'takes' ? t('仅看演奏') : f.label}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
                <span>{f.rows.length}</span>
              </button>
            ))}
          </div>
          {status && (
            <Alert variant="info" role="status" className="profile-message">
              <AlertDescription>{display(status)}</AlertDescription>
            </Alert>
          )}
          {error && (
            <Alert variant="destructive" className="profile-message">
              <AlertCircle aria-hidden />
              <AlertDescription>{display(error)}</AlertDescription>
              <AlertActions>
                <Button variant="outline" size="sm" onClick={() => void run(refresh)}>
                  {t('重试')}
                </Button>
              </AlertActions>
            </Alert>
          )}
          {busy && !items.length && <LoadingStatus>{t('正在打开曲库…')}</LoadingStatus>}
          <LiveStatus srOnly>{collectionAnnouncement}</LiveStatus>
          {!busy && !error && !visible.length && (
            <div className="collection-empty" role="status">
              <LibraryBig size={30} />
              <h3>{items.length ? t('暂无此类作品') : t('曲库里还没有作品')}</h3>
              {!items.length && (
                <a href="/editor">
                  {t('打开作品')} <ArrowUpRight size={16} />
                </a>
              )}
            </div>
          )}
          <ul className="collection-list">
            {visible.map((item) => {
              const performance = Boolean(item.has_performance);
              return (
                <li key={item.id}>
                  <div className="work-main">
                    <div
                      aria-hidden="true"
                      className={'work-cover ' + (performance ? 'disc-cover' : 'score-cover')}
                    >
                      {performance ? <Jacket id={4} subtitle="Performance" /> : <FileMusic />}
                    </div>
                    <div className="work-info">
                      <div className="work-meta">
                        {performance ? t('演奏') : t('乐谱')}
                        <span>·</span>
                        <time dateTime={new Date(item.created_at).toISOString()}>
                          {date.format(item.created_at)}
                        </time>
                      </div>
                      <h3>{item.title}</h3>
                      <small>
                        {!performance && keyVersion(item.take_label)
                          ? t('调性版本')
                          : item.take_label || item.filename}
                      </small>
                    </div>
                    <span className="work-visibility">
                      {item.share_id ? <Link2 size={14} /> : <LockKeyhole size={14} />}
                      {item.share_id ? t('已分享') : t('仅自己可见')}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="work-open"
                      disabled={busy}
                      onClick={() =>
                        void run(() => (performance ? openPerformance(item) : openScore(item)))
                      }
                    >
                      {performance ? t('打开演奏') : t('打开乐谱')}
                      <ArrowUpRight />
                    </Button>
                  </div>
                  <details className="work-options">
                    <summary>
                      <MoreHorizontal size={17} />
                      {t('作品操作')}
                    </summary>
                    <div>
                      {performance && (
                        <>
                          {item.filename && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busy}
                              onClick={() => void run(() => openScore(item))}
                            >
                              <BookOpen size={15} />
                              {t('打开乐谱')}
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() => void run(() => download(item))}
                          >
                            <Download size={15} />
                            {t('下载 MIDI')}
                          </Button>
                          {item.share_id ? (
                            <>
                              <Button asChild variant="secondary" size="sm">
                                <a href={'/p/' + item.share_id} target="_blank" rel="noreferrer">
                                  {t('打开分享页')}
                                  <ArrowUpRight size={15} />
                                </a>
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={busy}
                                onClick={() =>
                                  void run(async () => {
                                    await navigator.clipboard.writeText(
                                      location.origin + '/p/' + item.share_id,
                                    );
                                    setStatus(() => message('已复制分享链接。'));
                                  })
                                }
                              >
                                <Link2 size={15} />
                                {t('复制链接')}
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={busy}
                                onClick={() => void run(() => share(item, 'DELETE'))}
                              >
                                <Unlink size={15} />
                                {t('取消公开分享')}
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busy || Boolean(usage?.closing)}
                              onClick={() => void run(() => share(item, 'POST'))}
                            >
                              <Link2 size={15} />
                              {t('公开分享演奏')}
                            </Button>
                          )}
                          {!item.has_audio && (
                            <small>
                              {t('公开后，持链接者可试听、下载 MIDI，并查看已保存的谱面。')}
                            </small>
                          )}
                        </>
                      )}
                      <ConfirmAction
                        label={t('删除云端作品')}
                        disabled={busy}
                        onConfirm={() => remove(item)}
                        description={t(
                          '将永久删除云端的《{0}》及其附件，并撤销相关分享。本机副本不受影响。',
                          item.title,
                        )}
                        confirm={t('永久删除')}
                      />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      </Card>
      {usage && <LibraryUsage usage={usage} busy={busy} request={requestClosure} />}
    </section>
  );
}
