import type { CaptureResult, PostHog } from 'posthog-js';

export type RouteGroup =
  | 'discover'
  | 'browse'
  | 'picks'
  | 'listen'
  | 'works'
  | 'albums'
  | 'composers'
  | 'editor'
  | 'studio'
  | 'stand'
  | 'key'
  | 'transcribe'
  | 'identify'
  | 'records'
  | 'profile'
  | 'about'
  | 'other';

export type SizeBucket = '<100KB' | '100KB-1MB' | '>1MB';
export type DurationBucket = '<1s' | '1-3s' | '3-10s' | '10-30s' | '>30s';
export type ResultCountBucket = '0' | '1-5' | '6-20' | '20+';

const SHARE_ROUTE_RE = /(\/(?:studio|p)\/)[0-9a-f]{32}(?![0-9a-f])/gi;
const SAFE_QUERY_PARAMS = new Set([
  't',
  'composer',
  'collection',
  'genre',
  'period',
  'view',
  'goal',
]);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const MAX_SESSION_EXCEPTIONS = 10;

export type QueuedAnalyticsCommand =
  | { type: 'capture'; event: string; properties?: Record<string, unknown> }
  | { type: 'pageview'; pathname: string; href: string }
  | { type: 'search'; surface: string; query: string; resultCount: number }
  | { type: 'identify'; userId: string }
  | { type: 'reset' }
  | { type: 'locale'; locale: string };

let client: PostHog | null = null;
let loading = false;
let initialized = false;
let currentLocale = 'zh-CN';
let signedIn = false;
let identifiedHash: string | null = null;
let lastTrackedPath: string | null = null;
let sessionExceptions = 0;

export function sanitizePathname(pathname: string): string {
  return pathname.replace(SHARE_ROUTE_RE, '$1:share');
}

export function sanitizeUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    u.pathname = sanitizePathname(u.pathname);
    for (const key of [...u.searchParams.keys()]) {
      if (!SAFE_QUERY_PARAMS.has(key)) u.searchParams.delete(key);
    }
    if (u.hash && SHARE_ROUTE_RE.test(u.hash)) {
      u.hash = u.hash.replace(SHARE_ROUTE_RE, '$1:share');
    }
    SHARE_ROUTE_RE.lastIndex = 0;
    return u.toString();
  } catch {
    return sanitizePathname(rawUrl);
  }
}

export function sanitizeTextForException(text: string): string {
  return text
    .replace(SHARE_ROUTE_RE, '$1:share')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [token]')
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[email]')
    .replace(
      /(?:file:\/\/\/[^\s)'"]+|[A-Za-z]:\\[^\s)'"]+|\/(?:Users|home)\/[^\s)'"]+)/g,
      '[path]',
    );
}

export function sanitizeSearchQuery(raw: string): string | undefined {
  const normalized = raw.trim().replace(/\s+/g, ' ');
  if (!normalized || normalized.includes('@') || /https?:\/\//i.test(normalized)) return undefined;
  return normalized.slice(0, 40);
}

export function routeGroupFromPath(pathname: string): RouteGroup {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/library' || clean === '/index.html') return 'discover';
  if (clean === '/browse' || clean.startsWith('/browse/')) return 'browse';
  if (clean === '/picks') return 'picks';
  if (clean === '/listen' || clean.startsWith('/listen/')) return 'listen';
  if (clean === '/works' || clean.startsWith('/works/')) return 'works';
  if (clean === '/albums' || clean.startsWith('/albums/')) return 'albums';
  if (clean === '/composers' || clean.startsWith('/composers/')) return 'composers';
  if (clean === '/editor' || clean.startsWith('/editor/')) return 'editor';
  if (clean === '/studio' || clean.startsWith('/studio/')) return 'studio';
  if (clean === '/stand' || clean.startsWith('/stand/')) return 'stand';
  if (clean.startsWith('/key/')) return 'key';
  if (clean === '/transcribe') return 'transcribe';
  if (clean === '/identify') return 'identify';
  if (clean === '/records') return 'records';
  if (clean === '/profile') return 'profile';
  if (clean === '/about') return 'about';
  return 'other';
}

export function sizeBucket(bytes: number): SizeBucket {
  if (!Number.isFinite(bytes) || bytes < 100 * 1024) return '<100KB';
  if (bytes < 1024 * 1024) return '100KB-1MB';
  return '>1MB';
}

export function durationBucket(ms: number): DurationBucket {
  if (!Number.isFinite(ms) || ms < 1000) return '<1s';
  if (ms < 3000) return '1-3s';
  if (ms < 10000) return '3-10s';
  if (ms < 30000) return '10-30s';
  return '>30s';
}

export function resultCountBucket(count: number): ResultCountBucket {
  if (!Number.isFinite(count) || count <= 0) return '0';
  if (count <= 5) return '1-5';
  if (count <= 20) return '6-20';
  return '20+';
}

export function sanitizeEvent(event: CaptureResult | null): CaptureResult | null {
  if (!event) return null;
  const props = event.properties;
  if (props) {
    for (const key of ['$current_url', '$referrer', '$initial_current_url', '$initial_referrer']) {
      if (typeof props[key] === 'string') props[key] = sanitizeUrl(props[key]);
    }
    for (const key of ['$pathname', '$initial_pathname']) {
      if (typeof props[key] === 'string') props[key] = sanitizePathname(props[key]);
    }
    if (event.event === '$exception' && Array.isArray(props.$exception_list)) {
      for (const item of props.$exception_list as Array<Record<string, unknown>>) {
        if (typeof item.value === 'string') item.value = sanitizeTextForException(item.value);
        const stack = item.stacktrace as { frames?: Array<Record<string, unknown>> } | undefined;
        if (Array.isArray(stack?.frames)) {
          for (const frame of stack.frames) {
            if (typeof frame.filename === 'string')
              frame.filename = sanitizeTextForException(frame.filename);
            if (typeof frame.abs_path === 'string')
              frame.abs_path = sanitizeTextForException(frame.abs_path);
          }
        }
      }
    }
  }
  return event;
}

export function isPrivacyOptedOut(
  nav: Navigator | undefined = typeof navigator !== 'undefined' ? navigator : undefined,
): boolean {
  if (!nav) return true;
  if (nav.doNotTrack === '1') return true;
  if ((nav as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true)
    return true;
  if (nav.webdriver === true) return true;
  return false;
}

export function shouldEnableAnalytics(
  key = import.meta.env.VITE_POSTHOG_KEY,
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
  devOverride = import.meta.env.VITE_POSTHOG_DEV === '1',
  nav: Navigator | undefined = typeof navigator !== 'undefined' ? navigator : undefined,
): boolean {
  if (!key || !key.startsWith('phc_')) return false;
  if (!hostname) return false;
  if (!devOverride && LOCAL_HOSTS.has(hostname)) return false;
  if (isPrivacyOptedOut(nav)) return false;
  return true;
}

export async function hashUserId(userId: string): Promise<string | null> {
  if (!userId || typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const bytes = new TextEncoder().encode('opuslin:ph:v1:' + userId);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    return 'u_' + hex.slice(0, 32);
  } catch {
    return null;
  }
}

function captureErrorSafe(error: unknown, source: 'window_error' | 'unhandled_rejection') {
  if (!client || sessionExceptions >= MAX_SESSION_EXCEPTIONS) return;
  sessionExceptions += 1;
  const err =
    error instanceof Error
      ? error
      : new Error(
          sanitizeTextForException(
            typeof error === 'string' ? error : String(error ?? 'Unknown error'),
          ),
        );
  try {
    client.captureException(err, { error_source: source });
  } catch {
    // ignore
  }
}

export async function dispatchCommand(cmd: QueuedAnalyticsCommand) {
  if (!client) return;
  try {
    if (cmd.type === 'locale') {
      currentLocale = cmd.locale;
      client.register({ locale: cmd.locale });
      return;
    }
    if (cmd.type === 'pageview') {
      const safePath = sanitizePathname(cmd.pathname || '/');
      if (safePath === lastTrackedPath) return;
      lastTrackedPath = safePath;
      client.capture('$pageview', {
        $pathname: safePath,
        $current_url: sanitizeUrl(cmd.href),
        route_group: routeGroupFromPath(safePath),
      });
      return;
    }
    if (cmd.type === 'search') {
      const cleaned = sanitizeSearchQuery(cmd.query);
      if (!cleaned) return;
      client.capture('catalog_searched', {
        surface: cmd.surface,
        query: cleaned,
        result_count_bucket: resultCountBucket(cmd.resultCount),
        has_results: cmd.resultCount > 0,
      });
      return;
    }
    if (cmd.type === 'identify') {
      signedIn = true;
      const hashed = await hashUserId(cmd.userId);
      if (!hashed || hashed === identifiedHash) return;
      identifiedHash = hashed;
      client.identify(hashed);
      client.register({ is_signed_in: true });
      return;
    }
    if (cmd.type === 'reset') {
      if (!signedIn && !identifiedHash) return;
      signedIn = false;
      identifiedHash = null;
      client.reset();
      client.register({ is_signed_in: false });
      return;
    }
    if (cmd.type === 'capture') {
      const cleaned: Record<string, unknown> = {};
      if (cmd.properties) {
        for (const [k, v] of Object.entries(cmd.properties)) {
          if (v === undefined) continue;
          if (k === '_bytes' && typeof v === 'number') cleaned.size_bucket = sizeBucket(v);
          else if (k === '_durationMs' && typeof v === 'number')
            cleaned.duration_bucket = durationBucket(v);
          else cleaned[k] = v;
        }
      }
      client.capture(cmd.event, cleaned);
    }
  } catch {
    // Analytics must never interrupt playback or UI.
  }
}

export async function bootRuntime(
  locale: string,
  pending: QueuedAnalyticsCommand[],
): Promise<typeof dispatchCommand | null> {
  currentLocale = locale;
  if (client) return dispatchCommand;
  if (loading || !shouldEnableAnalytics()) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  loading = true;
  try {
    const mod = await import('posthog-js/no-external');
    const ph = mod.default;
    ph.init(import.meta.env.VITE_POSTHOG_KEY!, {
      api_host: '/api/pulse',
      ui_host: 'https://us.posthog.com',
      persistence: 'localStorage',
      person_profiles: 'identified_only',
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      advanced_disable_feature_flags: true,
      advanced_disable_flags: true,
      capture_exceptions: false,
      respect_dnt: true,
      request_batching: true,
      request_queue_config: { flush_interval_ms: 5000 },
      before_send: sanitizeEvent,
    });
    const standalone =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;
    ph.register({
      app_host: typeof window !== 'undefined' ? window.location.hostname : '',
      locale: currentLocale,
      display_mode: standalone ? 'standalone' : 'browser',
      has_webgpu: typeof navigator !== 'undefined' && 'gpu' in navigator,
      is_signed_in: signedIn,
      app_release: import.meta.env.VITE_APP_RELEASE || 'dev',
    });
    client = ph;
    if (!initialized && typeof window !== 'undefined') {
      initialized = true;
      window.addEventListener('error', (event) => {
        if (event.error || event.message)
          captureErrorSafe(event.error ?? event.message, 'window_error');
      });
      window.addEventListener('unhandledrejection', (event) => {
        captureErrorSafe(event.reason, 'unhandled_rejection');
      });
      window.addEventListener('appinstalled', () => {
        void dispatchCommand({
          type: 'capture',
          event: 'pwa_installed',
          properties: { app_host: window.location.hostname },
        });
      });
    }
    while (pending.length) {
      const next = pending.shift();
      if (next) await dispatchCommand(next);
    }
    return dispatchCommand;
  } catch {
    return null;
  } finally {
    loading = false;
  }
}
