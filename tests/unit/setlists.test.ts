import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SETLISTS_STORAGE_KEY,
  readSetlists,
  setlistScoreIds,
  useSetlists,
  watchSetlists,
  type SetlistItemRef,
} from '@/store/setlists';
import { standHref, standRoute } from '@/navigation';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

const sampleScoreA: SetlistItemRef = {
  kind: 'score',
  id: 'debussy_clair_de_lune',
  title: '月光',
  titleEn: 'Clair de lune',
  composer: 'Debussy',
  seconds: 245,
};

const sampleScoreB: SetlistItemRef = {
  kind: 'score',
  id: 'chopin_op9_2',
  title: '降E大调夜曲',
  titleEn: 'Nocturne in E-flat, Op. 9 No. 2',
  composer: 'Chopin',
  seconds: 272,
};

const sampleLocal: SetlistItemRef = {
  kind: 'local',
  id: 'local-take-1',
  title: 'Recital run-through',
  composer: 'Beethoven',
  pieceId: 'beethoven_moonlight_1',
};

describe('local-first setlists store', () => {
  const originalLocalStorage = globalThis.localStorage;
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const storage = createMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
    useSetlists.setState({ setlists: [], storageError: false, createOpen: false });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: originalLocalStorage, configurable: true, writable: true });
    if (originalWindow !== undefined) {
      Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true, writable: true });
    }
    vi.restoreAllMocks();
  });

  it('creates, renames, deletes setlists and persists to pianora.setlists.v1 without touching favorites', () => {
    localStorage.setItem('pianora.favoriteScores.v1', JSON.stringify([{ id: 'bach_bwv846', name: 'Prelude', composer: 'Bach' }]));

    const created = useSetlists.getState().createSetlist('  Spring Recital  ');
    expect(created).not.toBeNull();
    expect(created!.name).toBe('Spring Recital');
    expect(created!.createdAt).toBeGreaterThan(0);
    expect(created!.updatedAt).toBe(created!.createdAt);

    expect(readSetlists()).toHaveLength(1);
    expect(readSetlists()[0].name).toBe('Spring Recital');

    expect(useSetlists.getState().renameSetlist(created!.id, 'Autumn Recital')).toBe(true);
    expect(readSetlists()[0].name).toBe('Autumn Recital');
    expect(useSetlists.getState().renameSetlist(created!.id, '   ')).toBe(false);

    useSetlists.getState().deleteSetlist(created!.id);
    expect(readSetlists()).toEqual([]);

    // Existing favorites remain intact
    expect(JSON.parse(localStorage.getItem('pianora.favoriteScores.v1') || '[]')).toHaveLength(1);
  });

  it('adds catalog scores and local recordings, deduplicates, reorders, and extracts Stand score IDs', () => {
    const sl = useSetlists.getState().createSetlist('Practice')!;
    expect(useSetlists.getState().addItem(sl.id, sampleScoreA)).toBe(true);
    expect(useSetlists.getState().addItem(sl.id, sampleScoreA)).toBe(false); // deduped
    expect(useSetlists.getState().addItem(sl.id, sampleScoreB)).toBe(true);
    expect(useSetlists.getState().addItem(sl.id, sampleLocal)).toBe(true);

    let items = useSetlists.getState().setlists[0].items;
    expect(items.map((x) => x.id)).toEqual(['debussy_clair_de_lune', 'chopin_op9_2', 'local-take-1']);
    expect(setlistScoreIds(useSetlists.getState().setlists[0])).toEqual([
      'debussy_clair_de_lune',
      'chopin_op9_2',
      'beethoven_moonlight_1',
    ]);

    // Move up / down
    useSetlists.getState().moveItem(sl.id, 1, -1);
    items = useSetlists.getState().setlists[0].items;
    expect(items.map((x) => x.id)).toEqual(['chopin_op9_2', 'debussy_clair_de_lune', 'local-take-1']);

    // Drag-and-drop reorder
    useSetlists.getState().reorderItems(sl.id, 2, 0);
    items = useSetlists.getState().setlists[0].items;
    expect(items.map((x) => x.id)).toEqual(['local-take-1', 'chopin_op9_2', 'debussy_clair_de_lune']);

    // Out-of-bounds move is a no-op
    useSetlists.getState().moveItem(sl.id, 0, -1);
    expect(useSetlists.getState().setlists[0].items.map((x) => x.id)).toEqual([
      'local-take-1',
      'chopin_op9_2',
      'debussy_clair_de_lune',
    ]);

    // Remove item
    useSetlists.getState().removeItem(sl.id, 'score', 'chopin_op9_2');
    expect(useSetlists.getState().setlists[0].items.map((x) => x.id)).toEqual([
      'local-take-1',
      'debussy_clair_de_lune',
    ]);
  });

  it('clones a curated playlist into an editable local setlist', () => {
    const cloned = useSetlists.getState().clonePlaylist('Late Night Nocturnes', [sampleScoreA, sampleScoreB, sampleScoreA]);
    expect(cloned).not.toBeNull();
    expect(cloned!.items).toHaveLength(2);
    expect(readSetlists()[0].name).toBe('Late Night Nocturnes');
  });

  it('synchronizes across tabs on window storage events', () => {
    const listeners = new Set<(event: StorageEvent) => void>();
    Object.defineProperty(globalThis, 'window', {
      value: {
        addEventListener: (_type: string, fn: (event: StorageEvent) => void) => listeners.add(fn),
        removeEventListener: (_type: string, fn: (event: StorageEvent) => void) => listeners.delete(fn),
      },
      configurable: true,
      writable: true,
    });

    const stop = watchSetlists();
    const remote = [{ id: 'tab-2', name: 'Synced Recital', items: [sampleScoreA], createdAt: 10, updatedAt: 10 }];
    localStorage.setItem(SETLISTS_STORAGE_KEY, JSON.stringify(remote));
    for (const fn of listeners) fn({ key: SETLISTS_STORAGE_KEY } as StorageEvent);

    expect(useSetlists.getState().setlists).toHaveLength(1);
    expect(useSetlists.getState().setlists[0].name).toBe('Synced Recital');

    stop();
    expect(listeners.size).toBe(0);
  });

  it('handles storage quota/private-browsing errors gracefully without crashing', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    const created = useSetlists.getState().createSetlist('Offline List');
    expect(created).not.toBeNull();
    expect(useSetlists.getState().storageError).toBe(true);
    useSetlists.getState().clearStorageError();
    expect(useSetlists.getState().storageError).toBe(false);
  });

  it('builds and parses standHref and standRoute with optional setlist query parameter', () => {
    expect(standHref('bach_bwv846', 'score')).toBe('/stand/score/bach_bwv846');
    expect(standHref('bach_bwv846', 'score', 'recital-1')).toBe('/stand/score/bach_bwv846?setlist=recital-1');

    expect(standRoute('/stand/score/bach_bwv846', '')).toEqual({ mode: 'score', id: 'bach_bwv846' });
    expect(standRoute('/stand/score/bach_bwv846', '?setlist=recital-1')).toEqual({
      mode: 'score',
      id: 'bach_bwv846',
      setlistId: 'recital-1',
    });
  });
});
