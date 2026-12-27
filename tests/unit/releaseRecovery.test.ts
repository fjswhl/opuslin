import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isChunkLoadError,
  isReleaseStale,
  markReleaseStale,
  markUserNavigation,
  recoverFromStaleRelease,
  resetReleaseRecoveryForTest,
  wasRecentUserAction,
} from '@/lib/releaseRecovery';

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('releaseRecovery', () => {
  beforeEach(() => {
    resetReleaseRecoveryForTest();
  });

  describe('isChunkLoadError', () => {
    it('recognizes Chromium, WebKit, Firefox, and Vite dynamic import / CSS preload failures', () => {
      const samples: unknown[] = [
        new TypeError(
          'Failed to fetch dynamically imported module: https://opuslin.uk/assets/Browse-abc123.js',
        ),
        new TypeError('Importing a module script failed.'),
        new TypeError(
          'error loading dynamically imported module: https://opuslin.uk/assets/Playlists-def456.js',
        ),
        new Error('Unable to preload CSS for /assets/Browse-abc123.css'),
        Object.assign(new Error('Loading chunk 42 failed.'), { name: 'ChunkLoadError' }),
        new TypeError('Failed to load module script: Expected a JavaScript-or-Wasm module script'),
      ];
      for (const sample of samples) {
        expect(isChunkLoadError(sample)).toBe(true);
      }
    });

    it('ignores unrelated runtime or API errors', () => {
      expect(isChunkLoadError(null)).toBe(false);
      expect(isChunkLoadError(undefined)).toBe(false);
      expect(isChunkLoadError(new Error('Catalog HTTP 500'))).toBe(false);
      expect(isChunkLoadError(new TypeError('Cannot read properties of undefined'))).toBe(false);
    });
  });

  describe('recoverFromStaleRelease', () => {
    it('reloads once on stale release and blocks repeat reloads within the 15s cooldown window', () => {
      const storage = memoryStorage();
      const reload = vi.fn();

      expect(
        recoverFromStaleRelease({
          online: true,
          storage,
          now: 100_000,
          currentUrl: '/browse',
          reload,
        }),
      ).toBe(true);
      expect(reload).toHaveBeenCalledTimes(1);
      expect(isReleaseStale()).toBe(true);

      // Simulate freshly reloaded tab hitting another chunk failure 3 seconds later -> must NOT loop
      resetReleaseRecoveryForTest();
      expect(
        recoverFromStaleRelease({
          online: true,
          storage,
          now: 103_000,
          currentUrl: '/browse',
          reload,
        }),
      ).toBe(false);
      expect(reload).toHaveBeenCalledTimes(1);

      // After the 15s cooldown expires, recovery is allowed again
      expect(
        recoverFromStaleRelease({
          online: true,
          storage,
          now: 116_000,
          currentUrl: '/browse',
          reload,
        }),
      ).toBe(true);
      expect(reload).toHaveBeenCalledTimes(2);
    });

    it('uses target navigation when destination differs from current URL', () => {
      const storage = memoryStorage();
      const navigate = vi.fn();
      const reload = vi.fn();

      expect(
        recoverFromStaleRelease({
          online: true,
          storage,
          now: 50_000,
          currentUrl: '/',
          targetUrl: '/playlists/classical-essentials',
          navigate,
          reload,
        }),
      ).toBe(true);
      expect(navigate).toHaveBeenCalledWith('/playlists/classical-essentials');
      expect(reload).not.toHaveBeenCalled();
    });

    it('refuses to auto-reload when offline or when storage cannot persist the loop guard', () => {
      const reload = vi.fn();
      expect(
        recoverFromStaleRelease({
          online: false,
          storage: memoryStorage(),
          now: 50_000,
          currentUrl: '/browse',
          reload,
        }),
      ).toBe(false);
      expect(
        recoverFromStaleRelease({
          online: true,
          storage: null,
          now: 50_000,
          currentUrl: '/browse',
          reload,
        }),
      ).toBe(false);
      const brokenStorage = {
        ...memoryStorage(),
        setItem() {
          throw new Error('QuotaExceededError');
        },
      };
      expect(
        recoverFromStaleRelease({
          online: true,
          storage: brokenStorage,
          now: 50_000,
          currentUrl: '/browse',
          reload,
        }),
      ).toBe(false);
      expect(reload).not.toHaveBeenCalled();
    });
  });

  describe('stale & recent user action tracking', () => {
    it('tracks release staleness and recent user interaction window cleanly', () => {
      expect(isReleaseStale()).toBe(false);
      markReleaseStale();
      expect(isReleaseStale()).toBe(true);

      markUserNavigation(10_000);
      expect(wasRecentUserAction(14_000)).toBe(true);
      expect(wasRecentUserAction(20_000)).toBe(false);
    });
  });
});
