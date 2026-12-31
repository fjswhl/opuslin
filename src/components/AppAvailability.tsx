import { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { t } from '../i18n';
import { markReleaseStale } from '../lib/releaseRecovery';
import { Alert, AlertDescription } from './ui/alert';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
let pending: InstallEvent | undefined;
const changed = () => window.dispatchEvent(new Event('pianora:availability'));

function requestDurableStorage() {
  const storage = navigator.storage;
  if (storage?.persist)
    void storage
      .persisted()
      .then((granted) => granted || storage.persist())
      .catch(() => {});
}

interface ConnectionInfo {
  saveData?: boolean;
}
function shouldWarmPwa(): boolean {
  if (!navigator.onLine) return false;
  const connection = (navigator as Navigator & { connection?: ConnectionInfo }).connection;
  return !connection?.saveData;
}

const SW_UPDATE_INTERVAL_MS = 15 * 60_000;
let pwaStarted = false;

export function startPwa() {
  if (pwaStarted || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  pwaStarted = true;
  let warmupScheduled = false;
  function scheduleWarmup() {
    if (warmupScheduled || !shouldWarmPwa()) return;
    warmupScheduled = true;
    const trigger = () => {
      warmupScheduled = false;
      if (!shouldWarmPwa()) return;
      navigator.serviceWorker.controller?.postMessage({ type: 'pianora:warm' });
    };
    const runWhenIdle = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => trigger(), { timeout: 5_000 });
      } else {
        setTimeout(trigger, 1_500);
      }
    };
    if (document.readyState === 'complete') runWhenIdle();
    else window.addEventListener('load', runWhenIdle, { once: true });
  }
  if (location.search === '?pianora-upgrade')
    history.replaceState(history.state, '', location.pathname + location.hash);
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    pending = event as InstallEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    pending = undefined;
    requestDurableStorage();
    changed();
  });
  if (
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone
  ) {
    window.addEventListener('click', requestDurableStorage, { once: true });
  }
  // Detect live deployments replacing an active worker so the next transition
  // to an unloaded route reloads cleanly into the new release's chunks.
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) markReleaseStale();
    else hadController = true;
    window.dispatchEvent(new CustomEvent('pianora:sw-updated'));
    const cover = document.querySelector<HTMLImageElement>('.single-sleeve img');
    if (cover?.src?.startsWith(location.origin))
      void fetch(cover.src, { priority: 'low' }).catch(() => {});
    scheduleWarmup();
  });
  // A direct score visit can fetch the edition and soundfont manifest before
  // installation finishes. An older worker also misses new hashed modules.
  const firstInstall = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener(
    'controllerchange',
    () => {
      const scorePage = /^\/(stand|editor|studio)(\/|$)/.test(location.pathname);
      if (!firstInstall && !scorePage) return;
      const takeover = performance.now();
      const seen = new Set<string>();
      function replay(entry: PerformanceEntry) {
        if (entry.startTime > takeover || seen.has(entry.name)) return;
        const url = new URL(entry.name, location.href);
        if (url.origin !== location.origin) return;
        const catalog =
          /^\/api\/catalog\/(composers|collections|scores|playlists|sets|guides)(\/|$)/.test(
            url.pathname,
          );
        const score =
          scorePage &&
          !url.search &&
          (/^\/assets\/[^/]+\.(js|css|woff2|mid|expression-[\w-]+\.json|(compact|wide|sync|take)-[\w-]+\.bin)$/.test(
            url.pathname,
          ) ||
            /^\/assets\/(piano-(attacks|keys)-[\w-]+\.bin|albums-[\w-]+\.json|paper-[\w-]+\.png)$/.test(
              url.pathname,
            ) ||
            /^\/api\/catalog\/files\/[a-f0-9]{64}\.(ly|mid|midi|musicxml|xml|mxl)$/.test(
              url.pathname,
            ) ||
            /^\/(audio|spessa|irs)\/[^/]+\.(js|wav)$/.test(url.pathname));
        if (!catalog && !score) return;
        seen.add(entry.name);
        void fetch(url, { priority: 'low' }).catch(() => {});
      }
      performance.getEntriesByType('resource').forEach(replay);
      // Requests in flight at takeover are only reported when they finish.
      if (!('PerformanceObserver' in window)) return;
      const observer = new PerformanceObserver((list) => list.getEntries().forEach(replay));
      observer.observe({ entryTypes: ['resource'] });
      setTimeout(() => observer.disconnect(), 30_000);
    },
    { once: true },
  );
  void navigator.serviceWorker.ready
    .then(() => {
      if (navigator.serviceWorker.controller) scheduleWarmup();
    })
    .catch(() => {});
  void navigator.serviceWorker
    .register('/sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      // Navigation already has fresh HTML. Stage its offline assets even in a
      // long-lived browser that throttles automatic worker update checks.
      if (navigator.serviceWorker.controller && navigator.onLine) void reg.update().catch(() => {});
      let lastCheck = Date.now();
      const checkForUpdate = (force = false) => {
        if (!navigator.onLine) return;
        const now = Date.now();
        if (!force && now - lastCheck < SW_UPDATE_INTERVAL_MS) return;
        lastCheck = now;
        void reg.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForUpdate();
      });
      window.addEventListener('online', () => {
        checkForUpdate(true);
      });
      window.setInterval(() => {
        if (document.visibilityState === 'visible') checkForUpdate();
      }, SW_UPDATE_INTERVAL_MS);
    })
    .catch(() => {});
}

export function AppAvailability({ online }: { online: boolean }) {
  const [, update] = useState(0);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const refresh = () => update((n) => n + 1);
    window.addEventListener('pianora:availability', refresh);
    return () => window.removeEventListener('pianora:availability', refresh);
  }, []);
  const standalone =
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone;
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  async function install() {
    const event = pending;
    if (!event) {
      setHelp((open) => !open);
      return;
    }
    pending = undefined;
    changed();
    try {
      await event.prompt();
      await event.userChoice;
    } catch {
      /* Browser dismissed the sheet. */
    }
  }
  return (
    <>
      {!online && (
        <a className="pwa-offline" href="/studio">
          <WifiOff size={15} />
          {t('离线 · 最近演奏')}
        </a>
      )}
      {import.meta.env.PROD && !standalone && (pending || ios) && (
        <div className="pwa-install">
          <button
            type="button"
            onClick={install}
            aria-expanded={ios && !pending ? help : undefined}
          >
            <Download size={15} />
            {t('安装 Opuslin')}
          </button>
          {help && (
            <Alert variant="info" role="status">
              <AlertDescription>{t('在浏览器的分享菜单中选择“添加到主屏幕”。')}</AlertDescription>
            </Alert>
          )}
        </div>
      )}
    </>
  );
}
