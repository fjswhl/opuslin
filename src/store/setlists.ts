import { create } from 'zustand';

export const SETLISTS_STORAGE_KEY = 'pianora.setlists.v1';

export type SetlistItemKind = 'score' | 'local';

export interface SetlistItemRef {
  kind: SetlistItemKind;
  id: string;
  title: string;
  titleEn?: string;
  composer?: string;
  seconds?: number;
  pieceId?: string;
}

export interface Setlist {
  id: string;
  name: string;
  items: SetlistItemRef[];
  createdAt: number;
  updatedAt: number;
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'sl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function sanitizeItem(raw: unknown): SetlistItemRef | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const kind = r.kind === 'local' ? 'local' : r.kind === 'score' ? 'score' : null;
  if (!kind || typeof r.id !== 'string' || !r.id || typeof r.title !== 'string' || !r.title) return null;
  const item: SetlistItemRef = { kind, id: r.id, title: r.title };
  if (typeof r.titleEn === 'string' && r.titleEn) item.titleEn = r.titleEn;
  if (typeof r.composer === 'string' && r.composer) item.composer = r.composer;
  if (typeof r.seconds === 'number' && Number.isFinite(r.seconds) && r.seconds > 0) item.seconds = r.seconds;
  if (typeof r.pieceId === 'string' && r.pieceId) item.pieceId = r.pieceId;
  return item;
}

export function readSetlists(): Setlist[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(SETLISTS_STORAGE_KEY) || '[]');
    if (!Array.isArray(data)) return [];
    const out: Setlist[] = [];
    for (const row of data) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      if (typeof r.id !== 'string' || !r.id || typeof r.name !== 'string' || !r.name.trim()) continue;
      const items = Array.isArray(r.items)
        ? r.items.map(sanitizeItem).filter((item): item is SetlistItemRef => item !== null)
        : [];
      const createdAt = typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? r.createdAt : Date.now();
      const updatedAt = typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : createdAt;
      out.push({ id: r.id, name: r.name.trim(), items, createdAt, updatedAt });
    }
    return out;
  } catch {
    return [];
  }
}

function persist(setlists: Setlist[]): boolean {
  try {
    localStorage.setItem(SETLISTS_STORAGE_KEY, JSON.stringify(setlists));
    return false;
  } catch {
    return true;
  }
}

function dedupeItems(items: readonly SetlistItemRef[]): SetlistItemRef[] {
  const seen = new Set<string>();
  const out: SetlistItemRef[] = [];
  for (const raw of items) {
    const item = sanitizeItem(raw);
    if (!item) continue;
    const key = item.kind + ':' + item.id;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export function setlistScoreIds(setlist: Pick<Setlist, 'items'>): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of setlist.items) {
    const scoreId = item.kind === 'score' ? item.id : item.pieceId;
    if (!scoreId || seen.has(scoreId)) continue;
    seen.add(scoreId);
    ids.push(scoreId);
  }
  return ids;
}

interface SetlistsState {
  setlists: Setlist[];
  storageError: boolean;
  createOpen: boolean;
  clearStorageError: () => void;
  setCreateOpen: (open: boolean) => void;
  createSetlist: (name: string, items?: readonly SetlistItemRef[]) => Setlist | null;
  renameSetlist: (id: string, name: string) => boolean;
  deleteSetlist: (id: string) => void;
  addItem: (setlistId: string, item: SetlistItemRef) => boolean;
  removeItem: (setlistId: string, kind: SetlistItemKind, itemId: string) => void;
  reorderItems: (setlistId: string, fromIndex: number, toIndex: number) => void;
  moveItem: (setlistId: string, index: number, delta: -1 | 1) => void;
  clonePlaylist: (name: string, items: readonly SetlistItemRef[]) => Setlist | null;
}

export const useSetlists = create<SetlistsState>((set, get) => ({
  setlists: readSetlists(),
  storageError: false,
  createOpen: false,
  clearStorageError: () => set({ storageError: false }),
  setCreateOpen: (createOpen) => set({ createOpen }),
  createSetlist: (rawName, items = []) => {
    const name = rawName.trim();
    if (!name) return null;
    const now = Date.now();
    const created: Setlist = {
      id: makeId(),
      name,
      items: dedupeItems(items),
      createdAt: now,
      updatedAt: now,
    };
    const next = [created, ...get().setlists];
    set({ setlists: next, storageError: persist(next) });
    return created;
  },
  renameSetlist: (id, rawName) => {
    const name = rawName.trim();
    if (!name) return false;
    const prev = get().setlists;
    if (!prev.some((s) => s.id === id)) return false;
    const now = Date.now();
    const next = prev.map((s) => (s.id === id ? { ...s, name, updatedAt: now } : s));
    set({ setlists: next, storageError: persist(next) });
    return true;
  },
  deleteSetlist: (id) => {
    const next = get().setlists.filter((s) => s.id !== id);
    set({ setlists: next, storageError: persist(next) });
  },
  addItem: (setlistId, rawItem) => {
    const item = sanitizeItem(rawItem);
    if (!item) return false;
    const prev = get().setlists;
    const target = prev.find((s) => s.id === setlistId);
    if (!target) return false;
    if (target.items.some((x) => x.kind === item.kind && x.id === item.id)) return false;
    const now = Date.now();
    const next = prev.map((s) =>
      s.id === setlistId ? { ...s, items: [...s.items, item], updatedAt: now } : s,
    );
    set({ setlists: next, storageError: persist(next) });
    return true;
  },
  removeItem: (setlistId, kind, itemId) => {
    const now = Date.now();
    const next = get().setlists.map((s) =>
      s.id === setlistId
        ? { ...s, items: s.items.filter((x) => !(x.kind === kind && x.id === itemId)), updatedAt: now }
        : s,
    );
    set({ setlists: next, storageError: persist(next) });
  },
  reorderItems: (setlistId, fromIndex, toIndex) => {
    const prev = get().setlists;
    const target = prev.find((s) => s.id === setlistId);
    if (!target) return;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= target.items.length ||
      toIndex >= target.items.length
    ) {
      return;
    }
    const items = target.items.slice();
    const [moved] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, moved);
    const now = Date.now();
    const next = prev.map((s) => (s.id === setlistId ? { ...s, items, updatedAt: now } : s));
    set({ setlists: next, storageError: persist(next) });
  },
  moveItem: (setlistId, index, delta) => {
    get().reorderItems(setlistId, index, index + delta);
  },
  clonePlaylist: (name, items) => get().createSetlist(name, items),
}));

export function watchSetlists() {
  const sync = (event: StorageEvent) => {
    if (event.key === SETLISTS_STORAGE_KEY || event.key === null) {
      useSetlists.setState({ setlists: readSetlists(), storageError: false });
    }
  };
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}
