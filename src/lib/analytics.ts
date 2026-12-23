import type { QueuedAnalyticsCommand } from './analyticsRuntime';

export type PieceSource =
  | 'discover'
  | 'browse'
  | 'album'
  | 'playlist'
  | 'work'
  | 'composer'
  | 'search'
  | 'shared_link'
  | 'cloud_library'
  | 'local_import'
  | 'direct_url';

export type PlaybackMode =
  | 'recording'
  | 'rubato'
  | 'virtuosonet'
  | 'original'
  | 'pianoflow'
  | 'pianist'
  | 'dexter';

export type StartupBucket = 'fast' | 'normal' | 'delayed' | 'slow';

const MAX_QUEUE = 25;
let dispatch: ((cmd: QueuedAnalyticsCommand) => Promise<void>) | null = null;
let booted = false;
let localeState = 'zh-CN';
const queue: QueuedAnalyticsCommand[] = [];

function enabled(): boolean {
  const key = import.meta.env.VITE_POSTHOG_KEY;
  if (!key || !key.startsWith('phc_') || typeof window === 'undefined') return false;
  const host = window.location.hostname;
  if (import.meta.env.VITE_POSTHOG_DEV !== '1' && (host === 'localhost' || host === '127.0.0.1' || host === '[::1]')) {
    return false;
  }
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack !== '1' && nav.globalPrivacyControl !== true && nav.webdriver !== true;
}

function send(cmd: QueuedAnalyticsCommand) {
  if (!enabled()) return;
  if (dispatch) {
    void dispatch(cmd);
    return;
  }
  if (queue.length >= MAX_QUEUE) queue.shift();
  queue.push(cmd);
}

function loadRuntime() {
  if (!enabled() || dispatch || navigator.onLine === false) return;
  void import('./analyticsRuntime')
    .then((m) => m.bootRuntime(localeState, queue))
    .then((fn) => {
      if (fn) dispatch = fn;
    })
    .catch(() => {});
}

export function initAnalytics(locale: string) {
  localeState = locale;
  if (booted || !enabled()) return;
  booted = true;
  const schedule = () => {
    const win = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
    if (typeof win.requestIdleCallback === 'function') win.requestIdleCallback(loadRuntime, { timeout: 2500 });
    else window.setTimeout(loadRuntime, 1500);
  };
  if (navigator.onLine === false) window.addEventListener('online', schedule, { once: true });
  else schedule();
}

export const setAnalyticsLocale = (locale: string) => {
  localeState = locale;
  send({ type: 'locale', locale });
};

export const trackPageview = (pathname: string) =>
  send({ type: 'pageview', pathname, href: typeof window !== 'undefined' ? window.location.href : pathname });

export const trackPieceOpened = (p: {
  source: PieceSource;
  isPublic: boolean;
  scoreId?: string;
  composer?: string;
  format?: string;
}) =>
  send({
    type: 'capture',
    event: 'piece_opened',
    properties: {
      source: p.source,
      is_public: p.isPublic,
      score_id: p.isPublic ? p.scoreId : undefined,
      composer: p.isPublic ? p.composer : undefined,
      format: p.format,
    },
  });

export const trackPlaybackStarted = (p: {
  mode: PlaybackMode;
  startupBucket: StartupBucket;
  isPublic: boolean;
  scoreId?: string;
}) =>
  send({
    type: 'capture',
    event: 'playback_started',
    properties: {
      mode: p.mode,
      startup_bucket: p.startupBucket,
      is_public: p.isPublic,
      score_id: p.isPublic ? p.scoreId : undefined,
    },
  });

export const trackPlaybackFailed = (p: {
  mode: PlaybackMode;
  reason: 'timeout' | 'audio_error' | 'model_fallback' | 'compile_error';
}) => send({ type: 'capture', event: 'playback_failed', properties: p });

export const trackPlaybackMilestone = (p: {
  milestone: '30s' | 'completed';
  mode: PlaybackMode;
  isPublic: boolean;
  scoreId?: string;
}) =>
  send({
    type: 'capture',
    event: 'playback_milestone',
    properties: {
      milestone: p.milestone,
      mode: p.mode,
      is_public: p.isPublic,
      score_id: p.isPublic ? p.scoreId : undefined,
    },
  });

export const trackCatalogSearched = (p: {
  surface: 'discover' | 'browse' | 'composers' | 'albums' | 'works';
  query: string;
  resultCount: number;
}) => send({ type: 'search', surface: p.surface, query: p.query, resultCount: p.resultCount });

export const trackCatalogFilter = (p: {
  dimension: 'genre' | 'period' | 'composer' | 'goal' | 'view';
  value: string;
}) => {
  if (p.value) send({ type: 'capture', event: 'catalog_filter_applied', properties: p });
};

export const trackMissingScoreClicked = (p: { workId?: string | number; composer?: string }) =>
  send({
    type: 'capture',
    event: 'missing_score_clicked',
    properties: { work_id: p.workId !== undefined ? String(p.workId) : undefined, composer: p.composer },
  });

export const trackStandOpened = (p: { entry: 'player' | 'direct_url'; isPublic: boolean }) =>
  send({ type: 'capture', event: 'stand_opened', properties: { entry: p.entry, is_public: p.isPublic } });

export const trackKeyTransformed = (p: {
  type: 'transpose' | 'mode_change';
  semitones?: number;
  targetMode?: string;
  method?: 'smart' | 'standard';
}) =>
  send({
    type: 'capture',
    event: 'key_transformed',
    properties: { type: p.type, semitones: p.semitones, target_mode: p.targetMode, method: p.method },
  });

export const trackPerformanceGenerated = (p: {
  model: 'rubato' | 'virtuosonet' | 'pianoflow' | 'pianist' | 'dexter';
  trigger: 'auto' | 'manual';
  editMode?: string;
  outcome: 'success' | 'fallback' | 'error';
  durationMs?: number;
}) =>
  send({
    type: 'capture',
    event: 'performance_generated',
    properties: {
      model: p.model,
      trigger: p.trigger,
      edit_mode: p.editMode,
      outcome: p.outcome,
      _durationMs: p.durationMs,
    },
  });

export const trackTranscription = (
  stage: 'started' | 'completed',
  p: { tool: 'transcribe' | 'identify'; inputType: 'file' | 'mic'; model?: string; outcome?: 'success' | 'error' },
) =>
  send({
    type: 'capture',
    event: stage === 'started' ? 'transcription_started' : 'transcription_completed',
    properties: { tool: p.tool, input_type: p.inputType, model: p.model, outcome: p.outcome },
  });

export const trackLocalFileImported = (p: { format: string; bytes: number }) =>
  send({
    type: 'capture',
    event: 'local_file_imported',
    properties: { format: p.format.toLowerCase(), _bytes: p.bytes },
  });

export const trackScoreExported = (format: 'midi' | 'wav' | 'pdf' | 'musicxml' | 'original') =>
  send({ type: 'capture', event: 'score_exported', properties: { format } });

export const trackShareCreated = (shareType: 'public_timestamp' | 'public_key' | 'private_performance') =>
  send({ type: 'capture', event: 'share_created', properties: { share_type: shareType } });

export const trackGuestGateShown = (action: 'render' | 'transcribe') =>
  send({ type: 'capture', event: 'guest_gate_shown', properties: { action } });

export const trackAuthCompleted = (entry: 'guest_gate' | 'profile' | 'save_library') =>
  send({ type: 'capture', event: 'auth_completed', properties: { entry } });

export const trackCloudItemSaved = (p: {
  itemType: 'score' | 'performance' | 'key_version';
  outcome: 'success' | 'quota_limit' | 'error';
}) =>
  send({ type: 'capture', event: 'cloud_item_saved', properties: { item_type: p.itemType, outcome: p.outcome } });

export const trackAccountClosure = (action: 'requested' | 'withdrawn') =>
  send({ type: 'capture', event: 'account_closure_requested', properties: { action } });

export const trackAssetDownload = (p: {
  assetGroup: 'rubato' | 'virtuosonet' | 'pianoflow' | 'pianist' | 'dexter' | 'soundfont' | 'lilypond';
  fromCache: boolean;
  outcome: 'success' | 'timeout' | 'error';
  durationMs?: number;
}) =>
  send({
    type: 'capture',
    event: 'asset_download_completed',
    properties: {
      asset_group: p.assetGroup,
      from_cache: p.fromCache,
      outcome: p.outcome,
      _durationMs: p.durationMs,
    },
  });

export const identifySignedInUser = (userId: string) => {
  if (userId) send({ type: 'identify', userId });
};

export const resetSignedInUser = () => send({ type: 'reset' });
