import { create } from 'zustand';
import type { FollowScore } from '../engine/followScore';

export type HighlightColor = 'amber' | 'rose' | 'sky' | 'sage';
export type AnnotationTool = 'select' | 'fingering' | 'highlight' | 'note';
export type FingeringDigit = '1' | '2' | '3' | '4' | '5';

export const FINGERING_DIGITS: readonly FingeringDigit[] = ['1', '2', '3', '4', '5'];
export const HIGHLIGHT_COLORS: readonly HighlightColor[] = ['amber', 'rose', 'sky', 'sage'];

export const HIGHLIGHT_SWATCHES: Record<HighlightColor, { fill: string; stroke: string; labelKey: string }> = {
  amber: { fill: '#f5b83d', stroke: '#c7840b', labelKey: '琥珀黄' },
  rose: { fill: '#e06c64', stroke: '#b83f37', labelKey: '珊瑚红' },
  sky: { fill: '#5ca4e6', stroke: '#2a72b8', labelKey: '晴空蓝' },
  sage: { fill: '#5fb384', stroke: '#2d8254', labelKey: '青苔绿' },
};

export interface BaseAnnotation {
  id: string;
  measure: number;
  updatedAt: number;
}

export interface FingeringAnnotation extends BaseAnnotation {
  kind: 'fingering';
  digit: FingeringDigit;
  x: number;
  y: number;
}

export interface BarHighlightAnnotation extends BaseAnnotation {
  kind: 'highlight';
  color: HighlightColor;
}

export interface NoteAnnotation extends BaseAnnotation {
  kind: 'note';
  text: string;
  x: number;
  y: number;
}

export type ScoreAnnotation =
  | FingeringAnnotation
  | BarHighlightAnnotation
  | NoteAnnotation;

export interface ScoreAnnotationDocument {
  version: 1;
  scoreKey: string;
  updatedAt: number;
  items: ScoreAnnotation[];
}

export type ScoreMeasureBounds = Pick<FollowScore['measures'][number], 'number' | 'left' | 'right'>;
export type ScoreSystemBounds = Pick<FollowScore['rows'][number], 'top' | 'bottom'>;

export const MAX_NOTE_LENGTH = 80;
export const MAX_ANNOTATIONS_PER_SCORE = 500;
const MAX_HISTORY = 50;
const VISIBILITY_KEY = 'opuslin.stand.annotations.visible';
const DB_NAME = 'opuslin-annotations';
const STORE_NAME = 'scores';

export const SCORE_KEY_PATTERN = /^(?:catalog:[\w-]{1,128}|file:[a-f0-9]{64})$/;

export function isValidScoreKey(value: unknown): value is string {
  return typeof value === 'string' && SCORE_KEY_PATTERN.test(value);
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function measureLocalToSvg(
  measure: ScoreMeasureBounds,
  row: ScoreSystemBounds,
  x: number,
  y: number,
): { svgX: number; svgY: number } {
  const width = Math.max(0.001, measure.right - measure.left);
  const height = Math.max(0.001, row.bottom - row.top);
  return {
    svgX: measure.left + clamp(x, 0, 1) * width,
    svgY: row.top + clamp(y, -0.35, 1.35) * height,
  };
}

export function svgPointToMeasureLocal(
  svgX: number,
  svgY: number,
  measures: readonly ScoreMeasureBounds[],
  row: ScoreSystemBounds,
): { measure: number; x: number; y: number } | null {
  if (!measures.length) return null;
  let target = measures.find((m) => svgX >= m.left && svgX <= m.right);
  if (!target) {
    let bestDist = Infinity;
    for (const m of measures) {
      const dist = svgX < m.left ? m.left - svgX : svgX - m.right;
      if (dist < bestDist) {
        bestDist = dist;
        target = m;
      }
    }
  }
  if (!target) return null;
  const width = Math.max(0.001, target.right - target.left);
  const height = Math.max(0.001, row.bottom - row.top);
  return {
    measure: target.number,
    x: Number(clamp((svgX - target.left) / width, 0.04, 0.96).toFixed(4)),
    y: Number(clamp((svgY - row.top) / height, -0.35, 1.35).toFixed(4)),
  };
}

export function createAnnotationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'ann-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export function emptyAnnotationDocument(scoreKey: string): ScoreAnnotationDocument {
  return {
    version: 1,
    scoreKey,
    updatedAt: 0,
    items: [],
  };
}

function isHighlightColor(value: unknown): value is HighlightColor {
  return typeof value === 'string' && (HIGHLIGHT_COLORS as readonly string[]).includes(value);
}

function isFingeringDigit(value: unknown): value is FingeringDigit {
  return typeof value === 'string' && (FINGERING_DIGITS as readonly string[]).includes(value);
}

export function sanitizeAnnotationItem(raw: unknown): ScoreAnnotation | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const id = typeof rec.id === 'string' && rec.id.trim().length > 0 && rec.id.length <= 64 ? rec.id.trim() : null;
  const measure = typeof rec.measure === 'number' && Number.isInteger(rec.measure) && rec.measure >= 0 ? rec.measure : null;
  const updatedAt = typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt) && rec.updatedAt >= 0
    ? Math.floor(rec.updatedAt)
    : 0;
  if (!id || measure === null) return null;

  if (rec.kind === 'fingering') {
    if (!isFingeringDigit(rec.digit)) return null;
    if (typeof rec.x !== 'number' || typeof rec.y !== 'number') return null;
    return {
      id,
      kind: 'fingering',
      measure,
      digit: rec.digit,
      x: Number(clamp(rec.x, 0, 1).toFixed(4)),
      y: Number(clamp(rec.y, -0.35, 1.35).toFixed(4)),
      updatedAt,
    };
  }
  if (rec.kind === 'highlight') {
    if (!isHighlightColor(rec.color)) return null;
    return {
      id,
      kind: 'highlight',
      measure,
      color: rec.color,
      updatedAt,
    };
  }
  if (rec.kind === 'note') {
    if (typeof rec.text !== 'string') return null;
    const text = rec.text.trim().slice(0, MAX_NOTE_LENGTH);
    if (!text) return null;
    if (typeof rec.x !== 'number' || typeof rec.y !== 'number') return null;
    return {
      id,
      kind: 'note',
      measure,
      text,
      x: Number(clamp(rec.x, 0, 1).toFixed(4)),
      y: Number(clamp(rec.y, -0.35, 1.35).toFixed(4)),
      updatedAt,
    };
  }
  return null;
}

export function sanitizeAnnotationDocument(raw: unknown, scoreKey: string): ScoreAnnotationDocument {
  if (!raw || typeof raw !== 'object') return emptyAnnotationDocument(scoreKey);
  const rec = raw as Record<string, unknown>;
  const rawItems = Array.isArray(rec.items) ? rec.items : [];
  const seenIds = new Set<string>();
  const highlightByMeasure = new Map<number, BarHighlightAnnotation>();
  const items: ScoreAnnotation[] = [];

  for (const entry of rawItems) {
    if (items.length >= MAX_ANNOTATIONS_PER_SCORE) break;
    const item = sanitizeAnnotationItem(entry);
    if (!item || seenIds.has(item.id)) continue;
    if (item.kind === 'highlight') {
      const prev = highlightByMeasure.get(item.measure);
      if (prev) {
        if (item.updatedAt >= prev.updatedAt) {
          const idx = items.indexOf(prev);
          if (idx >= 0) items[idx] = item;
          highlightByMeasure.set(item.measure, item);
          seenIds.add(item.id);
        }
        continue;
      }
      highlightByMeasure.set(item.measure, item);
    }
    seenIds.add(item.id);
    items.push(item);
  }

  const updatedAt = typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt) && rec.updatedAt >= 0
    ? Math.floor(rec.updatedAt)
    : items.reduce((max, item) => Math.max(max, item.updatedAt), 0);

  return {
    version: 1,
    scoreKey,
    updatedAt,
    items,
  };
}

export function mergeAnnotationDocuments(
  local: ScoreAnnotationDocument,
  remote: ScoreAnnotationDocument,
): ScoreAnnotationDocument {
  const scoreKey = local.scoreKey || remote.scoreKey;
  if (local.updatedAt === 0) return sanitizeAnnotationDocument(remote, scoreKey);
  if (remote.updatedAt === 0) return sanitizeAnnotationDocument(local, scoreKey);
  // Last-writer-wins at document level when one side cleared or edited more recently,
  // while combining distinct ids if both have edits within the same sync window.
  const newer = remote.updatedAt > local.updatedAt ? remote : local;
  const older = remote.updatedAt > local.updatedAt ? local : remote;
  if (newer.items.length === 0) {
    return sanitizeAnnotationDocument(newer, scoreKey);
  }
  const byId = new Map<string, ScoreAnnotation>();
  for (const item of older.items) byId.set(item.id, item);
  for (const item of newer.items) {
    const existing = byId.get(item.id);
    if (!existing || item.updatedAt >= existing.updatedAt) {
      byId.set(item.id, item);
    }
  }
  return sanitizeAnnotationDocument(
    {
      version: 1,
      scoreKey,
      updatedAt: Math.max(local.updatedAt, remote.updatedAt),
      items: Array.from(byId.values()),
    },
    scoreKey,
  );
}

export interface AnnotationHistory {
  past: ScoreAnnotation[][];
  present: ScoreAnnotation[];
  future: ScoreAnnotation[][];
}

export function createAnnotationHistory(initial: ScoreAnnotation[] = []): AnnotationHistory {
  return { past: [], present: initial, future: [] };
}

export function pushAnnotationHistory(
  history: AnnotationHistory,
  next: ScoreAnnotation[],
): AnnotationHistory {
  const past = [...history.past, history.present];
  if (past.length > MAX_HISTORY) past.shift();
  return { past, present: next, future: [] };
}

export function undoAnnotationHistory(history: AnnotationHistory): AnnotationHistory {
  if (!history.past.length) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future].slice(0, MAX_HISTORY),
  };
}

export function redoAnnotationHistory(history: AnnotationHistory): AnnotationHistory {
  if (!history.future.length) return history;
  const [next, ...rest] = history.future;
  return {
    past: [...history.past, history.present].slice(-MAX_HISTORY),
    present: next,
    future: rest,
  };
}

function openAnnotationDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'scoreKey' });
        }
      };
      req.onerror = () => resolve(null);
      req.onsuccess = () => resolve(req.result);
    } catch {
      resolve(null);
    }
  });
}

export async function readLocalAnnotations(scoreKey: string): Promise<ScoreAnnotationDocument> {
  if (!scoreKey) return emptyAnnotationDocument(scoreKey);
  const db = await openAnnotationDb();
  if (!db) return emptyAnnotationDocument(scoreKey);
  try {
    const raw = await new Promise<unknown>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(scoreKey);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    });
    return sanitizeAnnotationDocument(raw, scoreKey);
  } catch {
    return emptyAnnotationDocument(scoreKey);
  } finally {
    db.close();
  }
}

export async function writeLocalAnnotations(doc: ScoreAnnotationDocument): Promise<boolean> {
  if (!doc.scoreKey) return false;
  const clean = sanitizeAnnotationDocument(doc, doc.scoreKey);
  const db = await openAnnotationDb();
  if (!db) return false;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (clean.items.length === 0 && clean.updatedAt === 0) {
        store.delete(clean.scoreKey);
      } else {
        store.put(clean);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  } finally {
    db.close();
  }
}

function readInitialVisibility(): boolean {
  try {
    const raw = localStorage.getItem(VISIBILITY_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

interface ScoreAnnotationsState {
  visible: boolean;
  docs: Record<string, ScoreAnnotationDocument>;
  loaded: Record<string, boolean>;
  setVisible: (visible: boolean) => void;
  toggleVisible: () => void;
  loadScore: (scoreKey: string) => Promise<ScoreAnnotationDocument>;
  saveScore: (scoreKey: string, items: ScoreAnnotation[], updatedAt?: number) => Promise<ScoreAnnotationDocument>;
  replaceScore: (doc: ScoreAnnotationDocument) => Promise<ScoreAnnotationDocument>;
}

export const useScoreAnnotationsStore = create<ScoreAnnotationsState>((set, get) => ({
  visible: readInitialVisibility(),
  docs: {},
  loaded: {},
  setVisible: (visible) => {
    try {
      localStorage.setItem(VISIBILITY_KEY, String(visible));
    } catch { /* Private browsing may disable localStorage. */ }
    set({ visible });
  },
  toggleVisible: () => {
    const next = !get().visible;
    get().setVisible(next);
  },
  loadScore: async (scoreKey) => {
    if (!scoreKey) return emptyAnnotationDocument('');
    const doc = await readLocalAnnotations(scoreKey);
    set((state) => ({
      docs: { ...state.docs, [scoreKey]: doc },
      loaded: { ...state.loaded, [scoreKey]: true },
    }));
    return doc;
  },
  saveScore: async (scoreKey, items, updatedAt = Date.now()) => {
    const doc = sanitizeAnnotationDocument(
      { version: 1, scoreKey, updatedAt, items },
      scoreKey,
    );
    set((state) => ({
      docs: { ...state.docs, [scoreKey]: doc },
      loaded: { ...state.loaded, [scoreKey]: true },
    }));
    if (scoreKey) {
      await writeLocalAnnotations(doc);
    }
    return doc;
  },
  replaceScore: async (incoming) => {
    const doc = sanitizeAnnotationDocument(incoming, incoming.scoreKey);
    set((state) => ({
      docs: { ...state.docs, [doc.scoreKey]: doc },
      loaded: { ...state.loaded, [doc.scoreKey]: true },
    }));
    if (doc.scoreKey) {
      await writeLocalAnnotations(doc);
    }
    return doc;
  },
}));
