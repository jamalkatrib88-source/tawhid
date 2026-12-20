const IDB_NAME = 'TawhidOS2027_DB';
const IDB_VER = 1;
let dbHandle: IDBDatabase | null = null;

export function isIDBReady(): boolean {
  return dbHandle !== null;
}

export function openIDB(): Promise<IDBDatabase | null> {
  if (dbHandle) return Promise.resolve(dbHandle);
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') { resolve(null); return; }
      const req = indexedDB.open(IDB_NAME, IDB_VER);
      req.onupgradeneeded = (ev) => {
        const db = (ev.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
      };
      req.onsuccess = (ev) => { dbHandle = (ev.target as IDBOpenDBRequest).result; resolve(dbHandle); };
      req.onerror = () => resolve(null);
    } catch (_) { resolve(null); }
  });
}

export async function idbPut<T>(storeName: 'projects' | 'kv', value: T): Promise<boolean> {
  const db = await openIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) { resolve(false); }
  });
}

export async function idbGet<T>(storeName: 'projects' | 'kv', key: string): Promise<T | null> {
  const db = await openIDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const r = tx.objectStore(storeName).get(key);
      r.onsuccess = () => resolve((r.result as T) || null);
      r.onerror = () => resolve(null);
    } catch (_) { resolve(null); }
  });
}

export async function idbGetAll<T>(storeName: 'projects' | 'kv'): Promise<T[]> {
  const db = await openIDB();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const r = tx.objectStore(storeName).getAll();
      r.onsuccess = () => resolve(Array.isArray(r.result) ? (r.result as T[]) : []);
      r.onerror = () => resolve([]);
    } catch (_) { resolve([]); }
  });
}

export async function idbDelete(storeName: 'projects' | 'kv', key: string): Promise<boolean> {
  const db = await openIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) { resolve(false); }
  });
}
