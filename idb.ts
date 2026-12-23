import { recordAppError } from './error-log';

const IDB_NAME = 'TawhidOS2027_DB';
const IDB_VER = 1;
let dbHandle: IDBDatabase | null = null;
let persistRequested = false;

export function isIDBReady(): boolean {
  return dbHandle !== null;
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (persistRequested) return true;
  persistRequested = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      const already = typeof navigator.storage.persisted === 'function' ? await navigator.storage.persisted() : false;
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch (err) {
    recordAppError('idb.persist', err);
  }
  return false;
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
      req.onblocked = () => {
        recordAppError('idb.open', 'IndexedDB open blocked by another tab/connection');
        resolve(null);
      };
      req.onsuccess = (ev) => {
        dbHandle = (ev.target as IDBOpenDBRequest).result;
        dbHandle.onversionchange = () => {
          try { dbHandle?.close(); } catch (_) {}
          dbHandle = null;
        };
        void requestPersistentStorage();
        resolve(dbHandle);
      };
      req.onerror = () => {
        recordAppError('idb.open', req.error || 'IndexedDB open error');
        resolve(null);
      };
    } catch (err) {
      recordAppError('idb.open', err);
      resolve(null);
    }
  });
}

function resetStaleHandle(err: unknown): boolean {
  const name = (err as { name?: string })?.name || '';
  if (name === 'InvalidStateError' || String(err).includes('closing') || String(err).includes('closed')) {
    try { dbHandle?.close(); } catch (_) {}
    dbHandle = null;
    return true;
  }
  return false;
}

export async function idbPut<T>(storeName: 'projects' | 'kv', value: T, retry = true): Promise<boolean> {
  const db = await openIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => {
        recordAppError('idb.put', tx.error || 'Write failed');
        resolve(false);
      };
      tx.onabort = () => {
        recordAppError('idb.put', tx.error || 'Write aborted');
        resolve(false);
      };
    } catch (err) {
      if (retry && resetStaleHandle(err)) {
        void idbPut(storeName, value, false).then(resolve);
        return;
      }
      recordAppError('idb.put', err);
      resolve(false);
    }
  });
}

export async function idbGet<T>(storeName: 'projects' | 'kv', key: string, retry = true): Promise<T | null> {
  const db = await openIDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const r = tx.objectStore(storeName).get(key);
      r.onsuccess = () => resolve((r.result as T) || null);
      r.onerror = () => resolve(null);
    } catch (err) {
      if (retry && resetStaleHandle(err)) {
        void idbGet<T>(storeName, key, false).then(resolve);
        return;
      }
      recordAppError('idb.get', err);
      resolve(null);
    }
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
    } catch (err) {
      recordAppError('idb.getAll', err);
      resolve([]);
    }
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
    } catch (err) {
      recordAppError('idb.delete', err);
      resolve(false);
    }
  });
}
