import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'opuslin.harmony.prefs';

export interface HarmonyPreferences {
  showHarmony: boolean;
  degrees: boolean;
}

const DEFAULT_PREFS: HarmonyPreferences = {
  showHarmony: false,
  degrees: false,
};

const listeners = new Set<() => void>();
let fallbackPrefs: HarmonyPreferences = DEFAULT_PREFS;
let cachedRaw: string | null | undefined;
let cachedSnapshot: HarmonyPreferences = DEFAULT_PREFS;

function parsePrefs(raw: string | null): HarmonyPreferences {
  if (!raw) return DEFAULT_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<HarmonyPreferences> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PREFS;
    return {
      showHarmony: parsed.showHarmony === true,
      degrees: parsed.degrees === true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function getSnapshot(): HarmonyPreferences {
  let raw: string | null = null;
  try {
    raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
  } catch {
    return fallbackPrefs;
  }
  if (raw === cachedRaw) return cachedSnapshot;
  cachedRaw = raw;
  cachedSnapshot = parsePrefs(raw);
  fallbackPrefs = cachedSnapshot;
  return cachedSnapshot;
}

function writePrefs(next: HarmonyPreferences) {
  fallbackPrefs = next;
  const serialized = JSON.stringify(next);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedSnapshot = next;
    } else {
      cachedRaw = serialized;
      cachedSnapshot = next;
    }
  } catch {
    /* Storage may be disabled in private browsing; keep in-memory state. */
    cachedRaw = undefined;
    cachedSnapshot = next;
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

export function useHarmonyPreferences() {
  const prefs = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_PREFS);

  const setShowHarmony = useCallback((value: boolean | ((prev: boolean) => boolean)) => {
    const current = getSnapshot();
    const next = typeof value === 'function' ? value(current.showHarmony) : value;
    if (next === current.showHarmony) return;
    writePrefs({ ...current, showHarmony: next });
  }, []);

  const setDegrees = useCallback((value: boolean | ((prev: boolean) => boolean)) => {
    const current = getSnapshot();
    const next = typeof value === 'function' ? value(current.degrees) : value;
    if (next === current.degrees) return;
    writePrefs({ ...current, degrees: next });
  }, []);

  const toggleHarmony = useCallback(() => {
    setShowHarmony((prev) => !prev);
  }, [setShowHarmony]);

  const toggleDegrees = useCallback(() => {
    setDegrees((prev) => !prev);
  }, [setDegrees]);

  return {
    showHarmony: prefs.showHarmony,
    degrees: prefs.degrees,
    setShowHarmony,
    setDegrees,
    toggleHarmony,
    toggleDegrees,
  };
}
