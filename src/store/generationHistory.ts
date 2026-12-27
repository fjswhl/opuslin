import { staffByMidi } from '../engine/scoreStructure';
import { holdsByScore, type WrittenHold } from '../engine/performance/holds';
import type { Midi } from '@tonejs/midi';
import { display } from '../i18n';
import type { RubatoStyleId } from '../engine/performance/rubatoStyles';
import type { StudioState, TakeRecord } from './useStudioStore';

const stores = ['entries', 'sessions', 'pages'];
const limit = 10;

export interface HistoryEntry {
  id: number;
  pieceId?: string;
  time: number;
  title: string;
  model: TakeRecord['model'];
  rubatoStyleId?: RubatoStyleId;
  seed: number;
  count: number;
  duration: number;
}

type Session = Pick<
  StudioState,
  | 'writtenChords'
  | 'scoreNotes'
  | 'scoreDuration'
  | 'rawAnnotations'
  | 'midiNotation'
  | 'totalBars'
  | 'arpMs'
> & {
  staves?: [string, number][];
  holds?: WrittenHold[];
  ornaments?: StudioState['ornaments'];
  mixer: Pick<StudioState, 'activeTimbreId' | 'activeHallId' | 'reverbWet' | 'resonanceAmount'> & {
    customFile?: File;
  };
  pieceId?: string;
  performanceTitle: string;
  performanceSource: File;
  score: ReturnType<Midi['toJSON']>;
  takes: TakeRecord[];
  activeTakeId: string;
  stages: StudioState['stages'];
};

function hasIndexedDb(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && typeof indexedDB.open === 'function';
  } catch {
    return false;
  }
}

async function database(): Promise<IDBDatabase> {
  if (!hasIndexedDb()) {
    throw new Error('IndexedDB unavailable');
  }
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open('pianora-generations', 1);
    } catch (err) {
      reject(err);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('entries')) {
        db.createObjectStore('entries', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('sessions')) {
        db.createObjectStore('sessions');
      }
      if (!db.objectStoreNames.contains('pages')) {
        db.createObjectStore('pages');
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open generation history DB'));
    request.onblocked = () => reject(new Error('Database upgrade blocked'));
  });
}

async function transaction<T>(
  names: string[],
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction) => IDBRequest<T>,
) {
  const db = await database();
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
        tx = db.transaction(names, mode);
      } catch (err) {
        fail(err);
        return;
      }
      tx.onabort = () => fail(tx.error ?? new Error('Transaction aborted'));
      tx.onerror = () => fail(tx.error ?? new Error('Transaction error'));
      let result: IDBRequest<T>;
      try {
        result = work(tx);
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
        resolve(result.result);
      };
    });
  } finally {
    db.close();
  }
}

export async function listGenerations(): Promise<HistoryEntry[]> {
  const entries = await transaction(['entries'], 'readonly', (tx) =>
    tx.objectStore('entries').getAll(),
  );
  return entries.reverse();
}

export function getGeneration(id: number): Promise<Session | undefined> {
  return transaction(['sessions'], 'readonly', (tx) => tx.objectStore('sessions').get(id));
}

export function getGenerationPages(id: number): Promise<string[] | undefined> {
  return transaction(['pages'], 'readonly', (tx) => tx.objectStore('pages').get(id));
}

export function storeGenerationPages(id: number, pages: string[]) {
  return transaction(['entries', 'pages'], 'readwrite', (tx) => {
    const entry = tx.objectStore('entries').count(id);
    entry.onsuccess = () => {
      if (entry.result) tx.objectStore('pages').put(pages, id);
    };
    return entry;
  });
}

export async function rememberGeneration(state: StudioState, takes: TakeRecord[]) {
  if (!state.scoreMidi || !state.performanceSource || !takes.length) return;
  const take = takes.find((item) => item.id === state.activeTakeId) ?? takes[0];
  const title = display(state.performanceTitle);
  const staves = staffByMidi.get(state.scoreMidi);
  const snapshot: Session = {
    staves: staves ? Array.from(staves) : undefined,
    holds: holdsByScore.get(state.scoreMidi),
    mixer: {
      activeTimbreId: state.activeTimbreId,
      activeHallId: state.activeHallId,
      reverbWet: state.reverbWet,
      resonanceAmount: state.resonanceAmount,
      customFile: state.customTimbres.find((item) => item.id === state.activeTimbreId)?.file,
    },
    pieceId: state.pieceId,
    performanceTitle: title,
    performanceSource: state.performanceSource,
    score: state.scoreMidi.toJSON(),
    ornaments: state.ornaments,
    writtenChords: state.writtenChords,
    scoreNotes: state.scoreNotes,
    scoreDuration: state.scoreDuration,
    rawAnnotations: state.rawAnnotations,
    midiNotation: state.midiNotation,
    totalBars: state.totalBars,
    arpMs: state.arpMs,
    takes: takes.map((item) => ({
      ...item,
      label: display(item.label),
      subtitle: display(item.subtitle),
    })),
    activeTakeId: take.id,
    stages: Object.fromEntries(
      Object.entries(state.stages).map(([key, stage]) => [
        key,
        { ...stage, stat: display(stage.stat) },
      ]),
    ) as Session['stages'],
  };
  const key = await transaction(stores, 'readwrite', (tx) => {
    const entries = tx.objectStore('entries');
    const added = entries.add({
      pieceId: state.pieceId,
      time: Date.now(),
      title,
      model: take.model,
      rubatoStyleId: take.model === 'rubato' ? take.rubatoStyleId : undefined,
      seed: take.seed,
      count: takes.length,
      duration: take.restoredDuration,
    });
    added.onsuccess = () => {
      tx.objectStore('sessions').put(snapshot, added.result);
      const keys = entries.getAllKeys();
      keys.onsuccess = () => {
        for (const old of keys.result.slice(0, -limit)) {
          for (const name of stores) tx.objectStore(name).delete(old);
        }
      };
    };
    return added;
  });
  // The listening view already requests these pages. MIDI engraving is opt-in.
  if (!state.midiNotation && state.loadSheetPages) {
    void state
      .loadSheetPages()
      .then((pages) => storeGenerationPages(Number(key), pages))
      .catch(() => {});
  }
}

// Old cloud entries contain only the final MIDI. Titles and seeds can collide;
// only an identical MIDI export proves which local take supplied this score.
export async function recoverNotation(bytes: Uint8Array, title: string) {
  const { finalTakeMidi } = await import('../engine/takeMidi');
  const { Midi } = await import('@tonejs/midi');
  const { captureNotation } = await import('../engine/savedNotation');
  const { readFollowScore } = await import('../engine/followScore');
  const { isDirectScoreFile, parseDirectScoreFile } = await import('../engine/scoreImport');
  for (const entry of await listGenerations()) {
    if (entry.title !== title) continue;
    const session = await getGeneration(entry.id);
    if (!session?.performanceSource) continue;
    const midi = new Midi();
    midi.fromJSON(session.score);
    const take = session.takes.find((take) => {
      const candidate = finalTakeMidi(take);
      return candidate.length === bytes.length && candidate.every((v, i) => v === bytes[i]);
    });
    if (!take) continue;
    const file = session.performanceSource;
    const load = async () => {
      const pages = await getGenerationPages(entry.id);
      if (pages?.length && readFollowScore(pages).rows.length) return pages;
      if (isDirectScoreFile(file.name)) {
        const { importedSheetLoader } = await import('../engine/importedSheet');
        return importedSheetLoader(await parseDirectScoreFile(file))();
      }
      const { lilypondEngine } = await import('../engine/instances');
      return lilypondEngine.sheetLoader(await file.text())();
    };
    return captureNotation(
      load,
      midi,
      take.restoredNotes,
      session.writtenChords,
      session.totalBars,
      !!session.midiNotation,
    );
  }
}
