import type { SimpleNote } from '../engine/arpeggio';
import type {
  TranscriberVariant,
  TranscriptionDoneResult,
  TranscriptionTrackMode,
} from '../engine/transcription/client';
import type { PreviewNote, TranscribeSessionItem } from './useTranscribeStore';

export const TRANSCRIBE_DRAFTS_DB = 'pianora-transcribe-drafts';
const DB_VERSION = 1;
const SESSIONS_STORE = 'sessions';
const META_STORE = 'meta';
const META_KEY = 'state';
const MAX_DRAFTS = 8;
const MAX_UNDO_STEPS = 30;

interface StoredTranscribeDraft {
  id: string;
  title: string;
  savedAt: number;
  trackMode: TranscriptionTrackMode;
  result: {
    midiBytes: Uint8Array<ArrayBuffer>;
    midiFileName: string;
    noteCount: number;
    bpm: number;
    elapsedSec: number;
    tokens: number;
    adapter: string;
    variant: TranscriberVariant;
    musicXml?: string;
  };
  notes: PreviewNote[];
  playableNotes: SimpleNote[];
  durationSec: number;
  isMultiInstrument: boolean;
  sheetPages: string[];
  musicXml: string | null;
  proofreadUndo?: Uint8Array<ArrayBuffer>[];
}

interface StoredMeta {
  activeSessionId: string | null;
}

function toArrayBufferBytes(input: Uint8Array): Uint8Array<ArrayBuffer> {
  const buf = new ArrayBuffer(input.byteLength);
  const copy = new Uint8Array(buf);
  copy.set(input);
  return copy;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined' && typeof indexedDB.open === 'function';
}

async function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(TRANSCRIBE_DRAFTS_DB, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
        db.createObjectStore(SESSIONS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open transcribe drafts DB'));
    req.onblocked = () => reject(new Error('Transcribe drafts DB upgrade blocked'));
  });
}

async function runTx<T>(
  stores: string[],
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction) => IDBRequest<T> | void,
): Promise<T | undefined> {
  if (!hasIndexedDb()) return undefined;
  const db = await openDatabase();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let req: IDBRequest<T> | void;
      tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
      tx.onerror = () => reject(tx.error ?? new Error('Transaction error'));
      try {
        req = work(tx);
      } catch (err) {
        tx.abort();
        reject(err);
        return;
      }
      tx.oncomplete = () => resolve(req ? req.result : undefined);
    });
  } finally {
    db.close();
  }
}

function serializeSession(session: TranscribeSessionItem): StoredTranscribeDraft {
  const midiBytes = toArrayBufferBytes(session.result.midiBytes);
  const undo = (session.proofreadUndo ?? []).slice(-MAX_UNDO_STEPS).map(toArrayBufferBytes);
  return {
    id: session.id,
    title: session.title,
    savedAt: session.savedAt ?? Date.now(),
    trackMode: session.trackMode,
    result: {
      midiBytes,
      midiFileName: session.result.midiFile?.name || `${session.title || 'transcription'}.mid`,
      noteCount: session.result.noteCount,
      bpm: session.result.bpm,
      elapsedSec: session.result.elapsedSec,
      tokens: session.result.tokens,
      adapter: session.result.adapter,
      variant: session.result.variant,
      musicXml: session.result.musicXml,
    },
    notes: session.notes,
    playableNotes: session.playableNotes,
    durationSec: session.durationSec,
    isMultiInstrument: session.isMultiInstrument,
    sheetPages: session.sheetPages,
    musicXml: session.musicXml,
    proofreadUndo: undo,
  };
}

function deserializeDraft(draft: StoredTranscribeDraft): TranscribeSessionItem | null {
  if (!draft || typeof draft.id !== 'string' || !draft.result?.midiBytes) return null;
  const midiBytes = toArrayBufferBytes(draft.result.midiBytes);
  const midiFileName = draft.result.midiFileName || `${draft.title || 'transcription'}.mid`;
  const result: TranscriptionDoneResult = {
    midiBytes,
    midiFile: new File([midiBytes], midiFileName, { type: 'audio/midi' }),
    noteCount: draft.result.noteCount,
    bpm: draft.result.bpm,
    elapsedSec: draft.result.elapsedSec,
    tokens: draft.result.tokens,
    adapter: draft.result.adapter,
    variant: draft.result.variant,
    musicXml: draft.result.musicXml,
  };
  const proofreadUndo = Array.isArray(draft.proofreadUndo)
    ? draft.proofreadUndo.slice(-MAX_UNDO_STEPS).map(toArrayBufferBytes)
    : [];
  return {
    id: draft.id,
    title: draft.title,
    savedAt: typeof draft.savedAt === 'number' ? draft.savedAt : Date.now(),
    result,
    trackMode: draft.trackMode,
    notes: Array.isArray(draft.notes) ? draft.notes : [],
    playableNotes: Array.isArray(draft.playableNotes) ? draft.playableNotes : [],
    durationSec: typeof draft.durationSec === 'number' ? draft.durationSec : 0,
    isMultiInstrument: Boolean(draft.isMultiInstrument),
    originalUrl: null,
    sheetPages: Array.isArray(draft.sheetPages) ? draft.sheetPages : [],
    musicXml: typeof draft.musicXml === 'string' ? draft.musicXml : null,
    proofreadUndo,
  };
}

export async function loadTranscribeDrafts(): Promise<{
  sessions: TranscribeSessionItem[];
  activeSessionId: string | null;
}> {
  if (!hasIndexedDb()) return { sessions: [], activeSessionId: null };
  try {
    const db = await openDatabase();
    try {
      const { rows, meta } = await new Promise<{
        rows: StoredTranscribeDraft[];
        meta: StoredMeta | undefined;
      }>((resolve, reject) => {
        const tx = db.transaction([SESSIONS_STORE, META_STORE], 'readonly');
        tx.onabort = () => reject(tx.error ?? new Error('Read aborted'));
        tx.onerror = () => reject(tx.error ?? new Error('Read failed'));
        const rowsReq = tx.objectStore(SESSIONS_STORE).getAll() as IDBRequest<
          StoredTranscribeDraft[]
        >;
        const metaReq = tx.objectStore(META_STORE).get(META_KEY) as IDBRequest<
          StoredMeta | undefined
        >;
        tx.oncomplete = () => resolve({ rows: rowsReq.result ?? [], meta: metaReq.result });
      });
      const sessions = rows
        .map(deserializeDraft)
        .filter((item): item is TranscribeSessionItem => item !== null)
        .sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0))
        .slice(0, MAX_DRAFTS);
      const savedActive = meta?.activeSessionId ?? null;
      const activeSessionId =
        savedActive && sessions.some((item) => item.id === savedActive)
          ? savedActive
          : (sessions[0]?.id ?? null);
      return { sessions, activeSessionId };
    } finally {
      db.close();
    }
  } catch {
    return { sessions: [], activeSessionId: null };
  }
}

export async function saveTranscribeDraft(
  session: TranscribeSessionItem,
  activeSessionId?: string | null,
): Promise<boolean> {
  if (!hasIndexedDb()) return false;
  try {
    const serialized = serializeSession(session);
    await runTx([SESSIONS_STORE, META_STORE], 'readwrite', (tx) => {
      const store = tx.objectStore(SESSIONS_STORE);
      store.put(serialized);
      if (activeSessionId !== undefined) {
        tx.objectStore(META_STORE).put({ activeSessionId } satisfies StoredMeta, META_KEY);
      }
      const allReq = store.getAll() as IDBRequest<StoredTranscribeDraft[]>;
      allReq.onsuccess = () => {
        const rows = (allReq.result ?? []).sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
        for (const stale of rows.slice(MAX_DRAFTS)) {
          store.delete(stale.id);
        }
      };
      return allReq;
    });
    return true;
  } catch {
    return false;
  }
}

export async function setActiveTranscribeDraftId(activeSessionId: string | null): Promise<boolean> {
  if (!hasIndexedDb()) return false;
  try {
    await runTx([META_STORE], 'readwrite', (tx) =>
      tx.objectStore(META_STORE).put({ activeSessionId } satisfies StoredMeta, META_KEY),
    );
    return true;
  } catch {
    return false;
  }
}

export async function clearTranscribeDrafts(): Promise<boolean> {
  if (!hasIndexedDb()) return false;
  try {
    await runTx([SESSIONS_STORE, META_STORE], 'readwrite', (tx) => {
      tx.objectStore(SESSIONS_STORE).clear();
      return tx.objectStore(META_STORE).clear();
    });
    return true;
  } catch {
    return false;
  }
}
