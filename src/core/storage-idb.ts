import { idbDelete, idbGet, idbGetAll, idbPut, openIDB } from './idb';

export type StoreKey =
  | 'exams'
  | 'results'
  | 'rosters'
  | 'qBank'
  | 'attendance'
  | 'levelOverrides'
  | 'discoveredModels'
  | 'offlineQueue'
  | 'examDraft';

const IDB_KEY_PREFIX = 'store_';
const LS_FALLBACK_MAX_CHARS = 240_000; // Keep localStorage lean (~480KB max per key) to never hit the 5MB Android ceiling

interface KvRecord<T = unknown> {
  key: string;
  value: T;
  updatedAt: number;
}

export function persistCollectionAsync<T>(
  storeKey: StoreKey,
  legacyLsKey: string,
  value: T
): void {
  // Primary durable storage: IndexedDB (hundreds of MB, non-blocking)
  void idbPut<KvRecord<T>>('kv', {
    key: IDB_KEY_PREFIX + storeKey,
    value,
    updatedAt: Date.now()
  });

  // Lightweight localStorage mirror ONLY if small; otherwise clear heavy legacy copy to protect the 5MB quota
  try {
    const serialized = JSON.stringify(value);
    if (serialized.length <= LS_FALLBACK_MAX_CHARS) {
      localStorage.setItem(legacyLsKey, serialized);
    } else {
      localStorage.removeItem(legacyLsKey);
    }
  } catch (_) {
    try {
      localStorage.removeItem(legacyLsKey);
    } catch (_) {}
  }
}

export async function loadCollectionWithMigration<T>(
  storeKey: StoreKey,
  legacyLsKey: string,
  fallback: T
): Promise<T> {
  try {
    const rec = await idbGet<KvRecord<T>>('kv', IDB_KEY_PREFIX + storeKey);
    if (rec && rec.value !== undefined && rec.value !== null) {
      return rec.value;
    }
  } catch (_) {}

  // Seamless one-time migration from legacy localStorage -> IndexedDB
  try {
    const raw = localStorage.getItem(legacyLsKey);
    if (raw) {
      const parsed = JSON.parse(raw) as T;
      if (parsed !== undefined && parsed !== null) {
        void idbPut<KvRecord<T>>('kv', {
          key: IDB_KEY_PREFIX + storeKey,
          value: parsed,
          updatedAt: Date.now()
        });
        return parsed;
      }
    }
  } catch (_) {}

  return fallback;
}

export async function getStorageUsageSummary(): Promise<{
  idbKeys: number;
  idbEstKB: number;
  lsEstKB: number;
  docCacheCount: number;
}> {
  let lsBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      lsBytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
    }
  } catch (_) {}

  let idbKeys = 0;
  let idbBytes = 0;
  let docCacheCount = 0;
  try {
    await openIDB();
    const allKv = await idbGetAll<{ key: string; value?: unknown; dataUrl?: string }>('kv');
    idbKeys = allKv.length;
    allKv.forEach((item) => {
      if (item.key.startsWith('ai_doc_') || item.key.startsWith('ai_scan_')) docCacheCount++;
      try {
        idbBytes += JSON.stringify(item).length * 2;
      } catch (_) {}
    });
  } catch (_) {}

  return {
    idbKeys,
    idbEstKB: Math.round(idbBytes / 1024),
    lsEstKB: Math.round(lsBytes / 1024),
    docCacheCount
  };
}

export async function clearIdbKeysByPrefix(prefix: string): Promise<number> {
  let removed = 0;
  try {
    const allKv = await idbGetAll<{ key: string }>('kv');
    for (const item of allKv) {
      if (item.key && item.key.startsWith(prefix)) {
        await idbDelete('kv', item.key);
        removed++;
      }
    }
  } catch (_) {}
  return removed;
}
