// Explicit local saves have no account dependency and never evict generated history.
// Keep the MIDI out of the listing so opening the shelf doesn't load every recording.
export type LocalRecord = { id: string; title: string; created: number };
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
export async function saveRecord(title: string, bytes: Uint8Array) {
  const id = crypto.randomUUID();
  await run('readwrite', (tx) => {
    tx.objectStore('titles').add({ id, title, created: Date.now() });
    return tx.objectStore('midi').add(bytes, id);
  });
}
export async function listRecords() {
  const rows = await run<LocalRecord[]>('readonly', (tx) => tx.objectStore('titles').getAll());
  return rows.sort((a, b) => b.created - a.created);
}
export const readRecord = (id: string) =>
  run<Uint8Array<ArrayBuffer> | undefined>('readonly', (tx) => tx.objectStore('midi').get(id));
export const removeRecord = (id: string) =>
  run('readwrite', (tx) => {
    tx.objectStore('titles').delete(id);
    return tx.objectStore('midi').delete(id);
  });
