import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearTranscribeDrafts,
  loadTranscribeDrafts,
  saveTranscribeDraft,
  setActiveTranscribeDraftId,
  TRANSCRIBE_DRAFTS_DB,
} from '@/store/transcribeDrafts';
import type { TranscribeSessionItem } from '@/store/useTranscribeStore';

function makeMidiBytes(pitch = 60, bars = 4): Uint8Array<ArrayBuffer> {
  const midi = new Midi();
  midi.header.setTempo(120);
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] });
  const track = midi.addTrack();
  for (let b = 0; b < bars; b++) {
    track.addNote({ midi: pitch + b, time: b * 2, duration: 1.5, velocity: 0.8 });
  }
  const raw = midi.toArray();
  const buf = new ArrayBuffer(raw.byteLength);
  const bytes = new Uint8Array(buf);
  bytes.set(raw);
  return bytes;
}

function makeSession(index: number, savedAt: number, undoCount = 0): TranscribeSessionItem {
  const midiBytes = makeMidiBytes(60 + (index % 12));
  return {
    id: `tx_${index}`,
    title: `Piece ${index}`,
    savedAt,
    result: {
      midiBytes,
      midiFile: new File([midiBytes], `piece-${index}.mid`, { type: 'audio/midi' }),
      noteCount: 4,
      bpm: 120,
      elapsedSec: 1.2,
      tokens: 20,
      adapter: 'mock',
      variant: 'piano',
    },
    trackMode: 'piano_only',
    notes: [{ index: 0, pitch: 60, start: 0, end: 1.5, instrument: 'acoustic_piano' }],
    playableNotes: [{ p: 60, s: 0, d: 1.5, v: 100 }],
    durationSec: 8,
    isMultiInstrument: false,
    originalUrl: `blob:raw-audio-${index}`,
    sheetPages: [`<svg data-piece="${index}"></svg>`],
    musicXml: `<score-partwise data-piece="${index}"></score-partwise>`,
    proofreadUndo: Array.from({ length: undoCount }, (_, k) => makeMidiBytes(50 + k)),
  };
}

function createFakeIndexedDb() {
  const databases = new Map<string, Map<string, Map<unknown, unknown>>>();

  function makeReq<T>(result: T) {
    const req: {
      result: T;
      error: Error | null;
      onsuccess: ((ev?: unknown) => void) | null;
      onerror: ((ev?: unknown) => void) | null;
      onupgradeneeded: ((ev?: unknown) => void) | null;
      onblocked: ((ev?: unknown) => void) | null;
    } = {
      result,
      error: null,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
      onblocked: null,
    };
    return req;
  }

  return {
    databases,
    open(name: string) {
      const req = makeReq<unknown>(null);
      queueMicrotask(() => {
        const existed = databases.has(name);
        if (!existed) databases.set(name, new Map());
        const stores = databases.get(name)!;
        const db = {
          objectStoreNames: {
            contains: (storeName: string) => stores.has(storeName),
          },
          createObjectStore: (storeName: string) => {
            if (!stores.has(storeName)) stores.set(storeName, new Map());
            return {};
          },
          close: () => {},
          transaction: (_storeNames: string[], _mode: IDBTransactionMode) => {
            const tx: {
              oncomplete: (() => void) | null;
              onabort: (() => void) | null;
              onerror: (() => void) | null;
              error: Error | null;
              abort: () => void;
              objectStore: (storeName: string) => Record<string, unknown>;
            } = {
              oncomplete: null,
              onabort: null,
              onerror: null,
              error: null,
              abort: () => {},
              objectStore: (storeName: string) => {
                const map = stores.get(storeName) ?? new Map();
                stores.set(storeName, map);
                return {
                  put: (value: { id?: string }, key?: unknown) => {
                    const k = key !== undefined ? key : value.id;
                    map.set(k, value);
                    const r = makeReq(k);
                    queueMicrotask(() => r.onsuccess?.());
                    return r;
                  },
                  get: (key: unknown) => {
                    const r = makeReq(map.get(key));
                    queueMicrotask(() => r.onsuccess?.());
                    return r;
                  },
                  getAll: () => {
                    const r = makeReq(Array.from(map.values()));
                    queueMicrotask(() => r.onsuccess?.());
                    return r;
                  },
                  delete: (key: unknown) => {
                    map.delete(key);
                    const r = makeReq(undefined);
                    queueMicrotask(() => r.onsuccess?.());
                    return r;
                  },
                  clear: () => {
                    map.clear();
                    const r = makeReq(undefined);
                    queueMicrotask(() => r.onsuccess?.());
                    return r;
                  },
                };
              },
            };
            queueMicrotask(() => {
              queueMicrotask(() => tx.oncomplete?.());
            });
            return tx;
          },
        };
        req.result = db;
        if (!existed) req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  };
}

describe('transcribeDrafts IndexedDB storage', () => {
  const originalIndexedDb = globalThis.indexedDB;

  beforeEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      writable: true,
      value: createFakeIndexedDb(),
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      writable: true,
      value: originalIndexedDb,
    });
  });

  it('persists sessions with proofreadUndo, strips originalUrl, caps at 8, and restores activeSessionId', async () => {
    for (let i = 1; i <= 10; i++) {
      const ok = await saveTranscribeDraft(
        makeSession(i, 1000 + i * 100, i === 10 ? 3 : 0),
        `tx_${i}`,
      );
      expect(ok).toBe(true);
    }

    await setActiveTranscribeDraftId('tx_9');
    const loaded = await loadTranscribeDrafts();

    expect(loaded.sessions).toHaveLength(8);
    expect(loaded.sessions[0].id).toBe('tx_10');
    expect(loaded.sessions[7].id).toBe('tx_3');
    expect(loaded.activeSessionId).toBe('tx_9');
    expect(loaded.sessions[0].originalUrl).toBeNull();
    expect(loaded.sessions[0].proofreadUndo).toHaveLength(3);
    expect(loaded.sessions[0].musicXml).toBe('<score-partwise data-piece="10"></score-partwise>');
    expect(loaded.sessions[0].sheetPages).toEqual(['<svg data-piece="10"></svg>']);
    expect(loaded.sessions[0].result.midiFile.name).toBe('piece-10.mid');

    const dbMap = (globalThis.indexedDB as unknown as ReturnType<typeof createFakeIndexedDb>)
      .databases;
    expect(dbMap.has(TRANSCRIBE_DRAFTS_DB)).toBe(true);

    expect(await clearTranscribeDrafts()).toBe(true);
    const afterClear = await loadTranscribeDrafts();
    expect(afterClear.sessions).toEqual([]);
    expect(afterClear.activeSessionId).toBeNull();
  });

  it('degrades gracefully when indexedDB is blocked in private browsing mode', async () => {
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      writable: true,
      value: {
        open: () => {
          throw new Error('SecurityError: IndexedDB disabled');
        },
      },
    });

    expect(await saveTranscribeDraft(makeSession(1, Date.now()), 'tx_1')).toBe(false);
    expect(await setActiveTranscribeDraftId('tx_1')).toBe(false);
    expect(await clearTranscribeDrafts()).toBe(false);
    expect(await loadTranscribeDrafts()).toEqual({ sessions: [], activeSessionId: null });
  });
});

vi.mock('@/engine/instances', () => ({
  lilypondEngine: { sheetLoader: vi.fn(() => async () => []) },
  pianoPlayer: {
    ready: true,
    activePresetId: 'default',
    stop: vi.fn(),
    pause: vi.fn(),
    seek: vi.fn(),
    play: vi.fn(async () => undefined),
    setTrack: vi.fn(),
    getCurrentTime: vi.fn(() => 0),
    loadPreset: vi.fn(async () => ({ desc: 'Grand' })),
    isPlaying: false,
  },
}));

vi.mock('@/engine/presets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/engine/presets')>();
  return {
    ...actual,
    getPreset: vi.fn(async (id: string) => ({
      id,
      name: 'Nocturne Op. 9 No. 2',
      title: 'Nocturne Op. 9 No. 2',
      composer: 'Chopin',
      file: `${id}.mid`,
      url: `/scores/${id}.mid`,
    })),
  };
});

vi.mock('@/engine/piece', () => ({
  preparePiece: vi.fn(async () => {
    const scoreMidi = new Midi(makeMidiBytes(60, 8));
    return {
      scoreMidi,
      ornaments: [],
      writtenChords: [],
      rawAnnotations: [],
      loadPages: async () => ['<svg></svg>'],
    };
  }),
}));

vi.mock('@/navigation', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/navigation')>();
  return {
    ...actual,
    currentPage: vi.fn(() => 'studio'),
  };
});

vi.mock('@/store/useScoreStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/store/useScoreStore')>();
  return {
    ...actual,
    loadPresetSource: vi.fn(async () => ({
      lyCode: '\\version "2.24.0" { c4 }',
      importedScore: null,
      originalFile: null,
    })),
  };
});

describe('useStudioStore.openPresetInStudio bar-aware handoff', () => {
  it('loads the preset into Studio, resolves measureNumber to bar start time, seeks, and starts playback', async () => {
    const { useScoreStore } = await import('@/store/useScoreStore');
    const { useStudioStore } = await import('@/store/useStudioStore');
    const seekSpy = vi.spyOn(useStudioStore.getState(), 'seekTo');
    const playFromSpy = vi
      .spyOn(useStudioStore.getState(), 'playFrom')
      .mockImplementation(() => {});

    // 4/4 at 120 BPM => 2.0s per bar. Bar 4 (1-indexed) starts at 6.0s.
    const ok = await useStudioStore.getState().openPresetInStudio('chopin_nocturne_9_2', 4);
    const { display } = await import('@/i18n');
    expect(display(useStudioStore.getState().errorMsg)).toBe('');
    expect(ok).toBe(true);
    expect(useStudioStore.getState().pieceId).toBe('chopin_nocturne_9_2');
    expect(useStudioStore.getState().takes).toHaveLength(1);
    expect(useScoreStore.getState().selectedPresetId).toBe('chopin_nocturne_9_2');
    expect(seekSpy).toHaveBeenCalledWith(6);
    expect(playFromSpy).toHaveBeenCalledWith(6);

    seekSpy.mockRestore();
    playFromSpy.mockRestore();
  });
});
