import { DOMParser } from 'linkedom';

if (typeof globalThis.DOMParser === 'undefined') {
  globalThis.DOMParser = DOMParser as unknown as typeof globalThis.DOMParser;
}

if (typeof globalThis.location === 'undefined') {
  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    writable: true,
    value: new URL('https://opuslin.uk/'),
  });
}

// Node 25+ defines a warning-throwing localStorage getter unless --localstorage-file is set.
// Provide an isolated in-memory Storage in unit tests so modules reading preferences work cleanly.
function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  writable: true,
  value: createMemoryStorage(),
});
