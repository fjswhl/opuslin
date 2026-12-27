const RELOAD_GUARD_KEY = 'opuslin.releaseReload.v1';
const RELOAD_COOLDOWN_MS = 15_000;
const RECENT_ACTION_WINDOW_MS = 8_000;

let releaseStale = false;
let reloading = false;
let lastUserActionAt = 0;
let installed = false;

const CHUNK_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  /Unable to preload CSS for/i,
  /Loading(?: CSS)? chunk [\w-]+ failed/i,
  /ChunkLoadError/i,
  /Expected a JavaScript(?:-or-Wasm)? module script/i,
  /Failed to load module script/i,
];

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  if (
    typeof error === 'object' &&
    'name' in error &&
    (error as { name?: unknown }).name === 'ChunkLoadError'
  ) {
    return true;
  }
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'string'
        ? error
        : typeof error === 'object' && 'message' in error
          ? String((error as { message?: unknown }).message ?? '')
          : String(error);
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export function markReleaseStale(): void {
  releaseStale = true;
}

export function isReleaseStale(): boolean {
  return releaseStale;
}

export function markUserNavigation(now = Date.now()): void {
  lastUserActionAt = now;
}

export function wasRecentUserAction(now = Date.now()): boolean {
  return now - lastUserActionAt <= RECENT_ACTION_WINDOW_MS;
}

export interface RecoveryOptions {
  targetUrl?: string;
  now?: number;
  online?: boolean;
  storage?: Storage | null;
  navigate?: (url: string) => void;
  reload?: () => void;
  currentUrl?: string;
}

function defaultStorage(): Storage | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

/**
 * Recover an open tab running an older release by reloading once into the
 * current (or requested) URL. Protected by a sessionStorage cooldown so an
 * offline state, blocked script, or broken deploy can never cause a reload loop.
 */
export function recoverFromStaleRelease(options: RecoveryOptions = {}): boolean {
  if (reloading) return true;
  const online = options.online ?? (typeof navigator !== 'undefined' ? navigator.onLine : true);
  if (!online) return false;

  const storage = options.storage !== undefined ? options.storage : defaultStorage();
  if (!storage) return false;

  const now = options.now ?? Date.now();
  const current =
    options.currentUrl ??
    (typeof location !== 'undefined' ? location.pathname + location.search : '/');
  const destination = options.targetUrl ?? current;

  try {
    const raw = storage.getItem(RELOAD_GUARD_KEY);
    if (raw) {
      const prev = JSON.parse(raw) as { at?: number };
      if (typeof prev.at === 'number' && now - prev.at >= 0 && now - prev.at < RELOAD_COOLDOWN_MS) {
        return false;
      }
    }
    storage.setItem(RELOAD_GUARD_KEY, JSON.stringify({ url: destination, at: now }));
  } catch {
    // If storage writes fail (quota or strict private mode), avoid risking a reload loop.
    return false;
  }

  releaseStale = true;
  reloading = true;
  try {
    if (destination !== current) {
      if (options.navigate) options.navigate(destination);
      else location.assign(destination);
    } else if (options.reload) {
      options.reload();
    } else {
      location.reload();
    }
    return true;
  } catch {
    reloading = false;
    return false;
  }
}

export function installReleaseRecovery(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const touch = () => markUserNavigation();
  window.addEventListener('pointerdown', touch, { capture: true, passive: true });
  window.addEventListener('keydown', touch, { capture: true, passive: true });
  window.addEventListener('vite:preloadError', (event) => {
    markReleaseStale();
    // Only auto-reload when the user actively navigated or interacted recently,
    // so silent background prefetch/warmup never interrupts active playback.
    if (wasRecentUserAction() && recoverFromStaleRelease()) {
      event.preventDefault();
    }
  });
}

export function resetReleaseRecoveryForTest(): void {
  releaseStale = false;
  reloading = false;
  lastUserActionAt = 0;
}
