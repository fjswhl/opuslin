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
async function run<T>(mode: IDBTransactionMode, work: (tx: IDBTransaction) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('pianora-records', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('titles', { keyPath: 'id' });
      req.result.createObjectStore('midi');
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['titles', 'midi'], mode);
      tx.onabort = () => reject(tx.error);
      let request: IDBRequest<T>;
      try {
        request = work(tx);
      } catch (err) {
        tx.abort();
        reject(err);
        return;
      }
      tx.oncomplete = () => resolve(request.result);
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
