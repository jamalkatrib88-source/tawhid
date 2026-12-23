import { idbDelete, idbGet, idbGetAll, idbPut, openIDB } from './idb';
import { recordAppError } from './error-log';

export type StoreKey =
  | 'exams'
  | 'results'
  | 'rosters'
  | 'qBank'
  | 'attendance'
  | 'levelOverrides'
  | 'discoveredModels'
  | 'offlineQueue'
  | 'examDraft'
  | 'studentProfiles'
  | 'waDispatched';

const IDB_KEY_PREFIX = 'store_';
const LS_FALLBACK_MAX_CHARS = 240_000;
const AI_CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000;

interface KvRecord<T = unknown> {
  key: string;
  value: T;
  updatedAt: number;
}

const writeChains: Record<string, Promise<void>> = {};

export function persistCollectionAsync<T>(
  storeKey: StoreKey,
  legacyLsKey: string,
  value: T
): void {
  const prev = writeChains[storeKey] || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(async () => {
      const ok = await idbPut<KvRecord<T>>('kv', {
        key: IDB_KEY_PREFIX + storeKey,
        value,
        updatedAt: Date.now()
      });

      try {
        const serialized = JSON.stringify(value);
        if (serialized.length <= LS_FALLBACK_MAX_CHARS) {
          localStorage.setItem(legacyLsKey, serialized);
        } else if (ok) {
          localStorage.removeItem(legacyLsKey);
        }
      } catch (err) {
        if (ok) {
          try { localStorage.removeItem(legacyLsKey); } catch (_) {}
        } else {
          recordAppError('storage.ls', err);
        }
      }
    });
  writeChains[storeKey] = next;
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
  } catch (err) {
    recordAppError('storage.load', err);
  }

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
  } catch (err) {
    recordAppError('storage.migrate', err);
  }

  return fallback;
}

export async function purgeExpiredAiCache(): Promise<number> {
  let purged = 0;
  try {
    await openIDB();
    const allKv = await idbGetAll<{ key: string; createdAt?: number }>('kv');
    const now = Date.now();
    for (const item of allKv) {
      if (
        item.key &&
        (item.key.startsWith('ai_doc_') || item.key.startsWith('ai_scan_')) &&
        item.createdAt &&
        now - item.createdAt > AI_CACHE_TTL_MS
      ) {
        await idbDelete('kv', item.key);
        purged++;
      }
    }
  } catch (err) {
    recordAppError('storage.gc', err);
  }
  return purged;
}

export async function getStorageUsageSummary(): Promise<{
  idbKeys: number;
  idbEstKB: number;
  lsEstKB: number;
  docCacheCount: number;
  persisted: boolean;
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
  let persisted = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persisted === 'function') {
      persisted = await navigator.storage.persisted();
    }
  } catch (_) {}

  try {
    await openIDB();
    const allKv = await idbGetAll<{ key: string; value?: unknown }>('kv');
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
    docCacheCount,
    persisted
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
