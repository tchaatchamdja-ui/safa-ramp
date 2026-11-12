// Stockage local hors-ligne (IndexedDB) : inspections et données de référence
const DB_NAME = 'safa-terrain';
const DB_VERSION = 1;
let dbPromise;

function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('inspections')) db.createObjectStore('inspections', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const req = fn(s);
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export const db = {
  listInspections: async () => {
    const all = await tx('inspections', 'readonly', (s) => s.getAll());
    return (all || []).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  },
  getInspection: (id) => tx('inspections', 'readonly', (s) => s.get(id)),
  saveInspection: (insp) => tx('inspections', 'readwrite', (s) => s.put({ ...insp, updatedAt: new Date().toISOString() })),
  deleteInspection: (id) => tx('inspections', 'readwrite', (s) => s.delete(id)),
  get: (key) => tx('kv', 'readonly', (s) => s.get(key)),
  set: (key, value) => tx('kv', 'readwrite', (s) => s.put(value, key)),
  del: (key) => tx('kv', 'readwrite', (s) => s.delete(key))
};
