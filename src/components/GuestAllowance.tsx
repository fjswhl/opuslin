import { lazy, Suspense, useCallback, useState } from 'react';
import { t } from '../i18n';
import { trackAuthCompleted, trackGuestGateShown } from '../lib/analytics';
import { Alert, AlertDescription } from './ui/alert';
import { LoadingStatus } from './ui/loading-status';

const TrialSignIn = lazy(() =>
  import('./AccountLibrary').then((m) => ({ default: m.TrialSignIn })),
);
const fallback = new Map<string, string>();

// These actions run on the device. The local counter is a product preference,
// independent of the server limits that protect downloads and cloud storage.
export function useGuestAllowance(action: 'render' | 'transcribe', publishableKey: string | null) {
  const [checking, setChecking] = useState(false);
  const [member, setMember] = useState(false);
  const [notice, setNotice] = useState(false);
  const finish = useCallback((signedIn: boolean) => {
    if (signedIn) trackAuthCompleted('guest_gate');
    setChecking(false);
    setMember(signedIn);
    setNotice(signedIn);
  }, []);
  function allow() {
    setNotice(false);
    if (!publishableKey || member || !navigator.onLine) return true;
    const key = 'opuslin.guest.' + action;
    const day = Math.floor(Date.now() / 86400000);
    let previous = fallback.get(key);
    try {
      previous = localStorage.getItem(key) ?? previous;
    } catch {
      /* session only */
    }
    const [last, count] = (previous || '').split('/').map(Number);
    const used = last === day && Number.isFinite(count) ? count : 0;
    if (used >= 3) {
      trackGuestGateShown(action);
      setChecking(true);
      return false;
    }
    const entry = day + '/' + (used + 1);
    fallback.set(key, entry);
    try {
      localStorage.setItem(key, entry);
    } catch {
      /* session only */
    }
    return true;
  }
  const hint =
    action === 'render'
      ? t('游客每天可手动生成 3 次演奏，完整听曲和跟谱不限次数。')
      : t('游客每天可开始 3 次扒谱。录音在本机处理。');
  const gate = publishableKey && (
    <>
      {notice && (
        <Alert variant="info" role="status" className="trial-note">
          <AlertDescription>{t('已登录，请再次点击开始。')}</AlertDescription>
        </Alert>
      )}
      {checking && (
        <Suspense fallback={<LoadingStatus>{t('检查登录状态…')}</LoadingStatus>}>
          <TrialSignIn publishableKey={publishableKey} finish={finish} />
        </Suspense>
      )}
    </>
  );
  return { allow, gate, hint: publishableKey && !member ? hint : undefined };
}
