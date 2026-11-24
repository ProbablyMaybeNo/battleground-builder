import { create } from 'zustand';
import { parseRulesPack, type RulesPack } from '../simulation/rulesPacks';
import type { Mechanic } from '../simulation/mechanics';

interface SavedPack {key: string; pack: RulesPack}

const keyOf = (pack: RulesPack) => `${pack.id}@${pack.revision}`;

async function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nexus.rules-packs.v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('packs', { keyPath: 'key' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? Error('Could not open rules pack storage.'));
  });
}

async function accessStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore, done: (result: T) => void, fail: (error: Error) => void) => void): Promise<T> {
  const database = await openStore();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('packs', mode);
      let result: T;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(transaction.error ?? Error('Rules pack storage was interrupted.'));
      transaction.onerror = () => reject(transaction.error ?? Error('Could not save rules pack data.'));
      run(transaction.objectStore('packs'), value => { result = value; }, error => {
        reject(error);
        transaction.abort();
      });
    });
  } finally { database.close(); }
}

interface RulesPacksState {
  packs: RulesPack[];
  loaded: boolean;
  testCheck: {mechanic: Mechanic; pack: RulesPack} | null;
  refresh: () => Promise<void>;
  install: (pack: RulesPack) => Promise<void>;
}

export const useRulesPacks = create<RulesPacksState>(set => ({
  packs: [],
  loaded: false,
  testCheck: null,
  async refresh() {
    const saved = await accessStore<SavedPack[]>('readonly', (store, done) => {
      const request = store.getAll();
      request.onsuccess = () => done(request.result as SavedPack[]);
    });
    set({ packs: saved.map(entry => entry.pack).sort((a, b) => a.name.localeCompare(b.name) || b.revision - a.revision), loaded: true });
  },
  async install(source) {
    const pack = parseRulesPack(JSON.stringify(source));
    const key = keyOf(pack);
    await accessStore<void>('readwrite', (store, done, fail) => {
      const previous = store.get(key);
      previous.onsuccess = () => {
        const existing = previous.result as SavedPack | undefined;
        if (existing && JSON.stringify(existing.pack) !== JSON.stringify(pack)) {
          fail(Error(`${pack.name} revision ${pack.revision} is already installed with different data. Increase the incoming revision.`));
          return;
        }
        if (!existing) store.add({ key, pack } satisfies SavedPack);
        done(undefined);
      };
    });
    await useRulesPacks.getState().refresh();
  },
}));
