import type { StudioState } from './useStudioStore';

type LocalAudio = { bytes: Uint8Array<ArrayBuffer>; sheet?: Blob };
export async function recordSheet(studio: StudioState) {
  const { scoreMidi, loadSheetPages, writtenChords, totalBars, midiNotation, savedNotation } =
    studio;
  if (!scoreMidi || !loadSheetPages || (!studio.performanceSource && !savedNotation)) return;
  const take = studio.takes.find((t) => t.id === studio.activeTakeId);
  const { captureNotation, packNotation } = await import('../engine/savedNotation');
  if (savedNotation && take?.scoreClock === savedNotation.clock) return packNotation(savedNotation);
  const notes = studio.getActiveTrackData().notes;
  const notation = await captureNotation(
    loadSheetPages,
    scoreMidi,
    notes,
    writtenChords,
    totalBars,
    !!midiNotation,
  );
  return packNotation(notation);
}

// Explicit local saves have no account dependency and never evict generated history.
// Keep the MIDI out of the listing so opening the shelf doesn't load every recording.
export type LocalRecord = {
  id: string;
  title: string;
  created: number;
  pieceId?: string;
  work?: string;
};
function hasIndexedDb(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && typeof indexedDB.open === 'function';
  } catch {
    return false;
  }
}

async function run<T>(mode: IDBTransactionMode, work: (tx: IDBTransaction) => IDBRequest<T>) {
  if (!hasIndexedDb()) {
    throw new Error('IndexedDB unavailable');
  }
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open('pianora-records', 1);
    } catch (err) {
      reject(err);
      return;
    }
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains('titles')) {
        database.createObjectStore('titles', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('midi')) {
        database.createObjectStore('midi');
      }
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to open local records DB'));
    req.onblocked = () => reject(new Error('Local records DB upgrade blocked'));
    req.onsuccess = () => {
      const database = req.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      let settled = false;
      const fail = (err: unknown) => {
        if (settled) return;
        settled = true;
        reject(err);
      };
      let tx: IDBTransaction;
      try {
        tx = db.transaction(['titles', 'midi'], mode);
      } catch (err) {
        fail(err);
        return;
      }
      tx.onabort = () => fail(tx.error ?? new Error('Local records transaction aborted'));
      tx.onerror = () => fail(tx.error ?? new Error('Local records transaction error'));
      let request: IDBRequest<T>;
      try {
        request = work(tx);
      } catch (err) {
        try {
          tx.abort();
        } catch {
          /* Already aborting */
        }
        fail(err);
        return;
      }
      tx.oncomplete = () => {
        if (settled) return;
        settled = true;
        resolve(request.result);
      };
    });
  } finally {
    db.close();
  }
}
export async function saveRecord(
  title: string,
  bytes: Uint8Array,
  work?: string,
  pieceId?: string,
  sheet?: Blob,
) {
  const id = crypto.randomUUID();
  await run('readwrite', (tx) => {
    tx.objectStore('titles').add({ id, title, created: Date.now(), work, pieceId });
    return tx.objectStore('midi').add(sheet ? { bytes, sheet } : bytes, id);
  });
  return id;
}
export async function listRecords() {
  const rows = await run<LocalRecord[]>('readonly', (tx) => tx.objectStore('titles').getAll());
  return rows.sort((a, b) => b.created - a.created);
}
export async function readRecord(id: string) {
  const data = await run<LocalAudio | Uint8Array<ArrayBuffer> | undefined>('readonly', (tx) =>
    tx.objectStore('midi').get(id),
  );
  if (!data) return;
  // Original local records stored just the MIDI byte array.
  const { bytes, sheet } = data instanceof Uint8Array ? { bytes: data, sheet: undefined } : data;
  const notation = sheet
    ? await import('../engine/savedNotation')
        .then(({ unpackNotation }) => unpackNotation(new Response(sheet)))
        .catch(() => undefined)
    : undefined;
  return { bytes, notation };
}
export const removeRecord = (id: string) =>
  run('readwrite', (tx) => {
    tx.objectStore('titles').delete(id);
    return tx.objectStore('midi').delete(id);
  });
