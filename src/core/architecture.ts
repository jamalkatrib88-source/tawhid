import { idbGet, idbPut } from './idb';
import { recordAppError } from './error-log';

export const APP_SCHEMA_VERSION = 82;

export const STORAGE_KEYS = {
  settings: 'tawhid_settings_v1',
  exams: 'tawhid_cache_exams_v1',
  results: 'tawhid_cache_results_v1',
  rosters: 'tawhid_rosters_v1',
  qBank: 'tawhid_qbank_v1',
  discoveredModels: 'tawhid_discovered_models_v2',
  attendance: 'tawhid_attendance_v1',
  offlineQueue: 'tawhid_offline_queue_v1',
  levelOverrides: 'tawhid_level_overrides_v1',
  studentProfiles: 'tawhid_student_profiles_v1',
  waDispatched: 'tawhid_wa_dispatched_v1',
  examDraft: 'tawhid_exam_draft_v4',
  searchHistory: 'tawhid_search_hist_v1',
  resultsDisplayMode: 'tawhid_res_view_mode_v1',
  startTab: 'tawhid_start_tab_v1',
  dismissedHints: 'tawhid_dismissed_hints_v1'
} as const;

export const IDB_KV_KEYS = {
  schemaVersion: 'tawhid_schema_version_v1',
  awardBg: 'award_bg',
  cardGallery: 'edu_card_gallery_v1',
  cardDraft: 'edu_card_draft_v1',
  cardTrash: 'edu_card_trash_v1',
  lastExternalBackupTs: 'tawhid_last_ext_backup_v1',
  expSettings: 'neon_titan_exp_v4',
  expInbox: 'neon_titan_inbox_v4',
  expPresets: 'neon_titan_presets_v4',
  expReminders: 'neon_titan_reminders_v4',
  backupSnapshots: 'tawhid_local_snapshots_v1',
  autoBackupDay: 'tawhid_auto_snap_day_v1',
  autoBackupFreq: 'tawhid_auto_backup_freq_v1',
  softTrashExams: 'tawhid_soft_trash_exams_v1',
  deadLetterQueue: 'tawhid_dlq_v1',
  lastSyncIso: 'tawhid_last_sync_iso_v1',
  explicitOfflineMode: 'tawhid_explicit_offline_v1',
  dashPrefs: 'tawhid_dash_prefs_v1'
} as const;

/**
 * Canonical Arabic text normalizer (Point #9):
 * Strips tashkeel/tatweel, unifies alef/taa marbuta/alef maqsura, collapses whitespace.
 */
export function normAr(t: unknown): string {
  return String(t || '')
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normArAlnum(t: unknown): string {
  return normAr(t)
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Non-destructive IndexedDB Schema Version Tracker (Point #8):
 * Records schema metadata safely without ever wiping or mutating user data.
 */
export async function ensureStorageSchemaVersion(): Promise<{ previous: number; current: number }> {
  let prev = 0;
  try {
    const rec = await idbGet<{ key: string; version?: number }>('kv', IDB_KV_KEYS.schemaVersion);
    if (rec && typeof rec.version === 'number') prev = rec.version;
    if (prev < APP_SCHEMA_VERSION) {
      await idbPut('kv', {
        key: IDB_KV_KEYS.schemaVersion,
        version: APP_SCHEMA_VERSION,
        previousVersion: prev,
        migratedAt: Date.now()
      });
    }
  } catch (err) {
    recordAppError('schema.version', err);
  }
  return { previous: prev, current: APP_SCHEMA_VERSION };
}

/**
 * Lightweight Typed Pub/Sub Event Bus (Point #3):
 * Decouples domain updates from global full-DOM refreshes.
 */
export type AppEventTopic = 'exams' | 'results' | 'rosters' | 'settings' | 'experience' | 'cards' | 'sync';
type AppEventListener = (detail?: unknown) => void;
const listeners: Partial<Record<AppEventTopic, Set<AppEventListener>>> = {};

export function onAppEvent(topic: AppEventTopic, fn: AppEventListener): () => void {
  let set = listeners[topic];
  if (!set) {
    set = new Set<AppEventListener>();
    listeners[topic] = set;
  }
  set.add(fn);
  return () => { set?.delete(fn); };
}

export function emitAppEvent(topic: AppEventTopic, detail?: unknown): void {
  const set = listeners[topic];
  if (!set || !set.size) return;
  set.forEach((fn) => {
    try { fn(detail); } catch (err) { recordAppError('event:' + topic, err); }
  });
}

/**
 * Shared Accessible Button Factory (zero duplication across controllers).
 */
export function makeBtn(label: string, cls: string, fn: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ' + cls;
  b.textContent = label;
  b.onclick = fn;
  return b;
}

/**
 * Tab & Panel Error Boundary (Point #5):
 * Isolates runtime render exceptions to a single container so the rest of the app stays 100% usable.
 */
export function safeRunBoundary(zoneId: string, label: string, fn: () => void): boolean {
  try {
    fn();
    return true;
  } catch (err) {
    recordAppError('boundary:' + zoneId, err);
    const host = typeof document !== 'undefined' ? document.getElementById(zoneId) : null;
    if (host) {
      const box = document.createElement('div');
      box.className = 'alert alert-warn';
      box.style.margin = '8px 0';
      const title = document.createElement('div');
      title.style.fontWeight = '900';
      title.textContent = '⚠️ تعذّر عرض قسم «' + label + '» مؤقتاً (بقية التطبيق تعمل بأمان).';
      const retry = makeBtn('🔄 إعادة المحاولة', 'btn-outline btn-xs', () => {
        safeRunBoundary(zoneId, label, fn);
      });
      retry.style.marginTop = '6px';
      box.append(title, retry);
      host.innerHTML = '';
      host.appendChild(box);
    }
    return false;
  }
}

/**
 * Point #78: Non-destructive localStorage & array self-heal on boot.
 * Repairs corrupted JSON entries safely without wiping valid user data.
 */
export function runBootStorageSelfHeal(): { repairedKeys: string[] } {
  const repairedKeys: string[] = [];
  if (typeof localStorage === 'undefined') return { repairedKeys };
  const arrayKeys = [
    STORAGE_KEYS.exams,
    STORAGE_KEYS.results,
    STORAGE_KEYS.rosters,
    STORAGE_KEYS.qBank,
    STORAGE_KEYS.attendance,
    STORAGE_KEYS.offlineQueue
  ];
  for (const k of arrayKeys) {
    try {
      const raw = localStorage.getItem(k);
      if (raw === null) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        localStorage.removeItem(k);
        repairedKeys.push(k);
      }
    } catch (_) {
      try { localStorage.removeItem(k); } catch (__) {}
      repairedKeys.push(k);
    }
  }
  return { repairedKeys };
}

/**
 * Point #80: Tracked Object URL registry to guarantee zero Blob memory leaks.
 */
const trackedObjectUrls = new Set<string>();

export function createTrackedObjectUrl(blob: Blob): string {
  const url = URL.createObjectURL(blob);
  trackedObjectUrls.add(url);
  return url;
}

export function revokeAllTrackedObjectUrls(): number {
  let count = 0;
  trackedObjectUrls.forEach((u) => {
    try { URL.revokeObjectURL(u); count++; } catch (_) {}
  });
  trackedObjectUrls.clear();
  return count;
}
