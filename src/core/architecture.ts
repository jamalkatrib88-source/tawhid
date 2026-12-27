import { idbGet, idbPut } from './idb';
import { recordAppError } from './error-log';
import type { ExamRecord, ReviewItem, StudentProfileMeta, StudentResult } from './types';

export const APP_SCHEMA_VERSION = 83;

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
  awardArchive: 'tawhid_award_archive_v1',
  cardGallery: 'edu_card_gallery_v1',
  cardDraft: 'edu_card_draft_v1',
  cardTrash: 'edu_card_trash_v1',
  expSettings: 'neon_titan_exp_v4',
  expInbox: 'neon_titan_inbox_v4',
  expPresets: 'neon_titan_presets_v4',
  expReminders: 'neon_titan_reminders_v4',
  backupSnapshots: 'tawhid_local_snapshots_v1',
  autoBackupDay: 'tawhid_auto_snap_day_v1',
  autoBackupFreq: 'tawhid_auto_backup_freq_v1',
  lastExternalBackupTs: 'tawhid_last_ext_backup_v1',
  softTrashExams: 'tawhid_soft_trash_exams_v1',
  deadLetterQueue: 'tawhid_dlq_v1',
  lastSyncIso: 'tawhid_last_sync_iso_v1',
  explicitOfflineMode: 'tawhid_explicit_offline_v1',
  dashPrefs: 'tawhid_dash_prefs_v1'
} as const;

/**
 * Canonical Arabic text normalizer (Single Source of Truth):
 * Strips Arabic diacritics/tatweel, unifies alef/taa marbuta/alef maqsura, normalizes spaces.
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
 * Phase 12: Deterministic stable unique Student ID (FNV-1a 32-bit hash over normalized key).
 * Preserves full backward compatibility with legacy name-keyed records while decoupling relations from display names.
 */
export function computeStableStudentId(name: string): string {
  const key = normAr(name) || 'student';
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'STU_' + (h >>> 0).toString(36).toUpperCase().padStart(6, '0');
}

/**
 * Phases 11-19: Non-destructive relational hydration.
 * Attaches stable studentId to every student profile & attempt/result without altering any historical score or deleting any record.
 */
export function ensureRelationalStudentIds(
  results: StudentResult[],
  profiles: Record<string, StudentProfileMeta>
): { linkedResults: number; createdProfiles: number } {
  let linkedResults = 0;
  let createdProfiles = 0;
  Object.keys(profiles).forEach((k) => {
    const p = profiles[k];
    if (p && !p.studentId) {
      p.studentId = computeStableStudentId(k);
    }
  });
  results.forEach((r) => {
    if (!r || !r.studentName) return;
    const key = normAr(r.studentName);
    if (!key) return;
    let prof = profiles[key];
    if (!prof) {
      prof = { studentId: computeStableStudentId(key) };
      profiles[key] = prof;
      createdProfiles++;
    } else if (!prof.studentId) {
      prof.studentId = computeStableStudentId(key);
    }
    if (!r.studentId) {
      r.studentId = prof.studentId;
      linkedResults++;
    }
  });
  return { linkedResults, createdProfiles };
}

export interface RelationalAuditReport {
  totalStudents: number;
  totalExams: number;
  totalResults: number;
  linkedResultsCount: number;
  orphanExamResults: number;
  duplicateSubmissionIds: number;
  missingAttemptReviews: number;
  integrityPct: number;
}

/**
 * Phases 17 & 20: Referential Integrity & Post-Migration Audit.
 */
export function auditRelationalIntegrity(
  exams: ExamRecord[],
  results: StudentResult[],
  profiles: Record<string, StudentProfileMeta>
): RelationalAuditReport {
  const examIds = new Set(exams.map((e) => String(e.examId || '').trim().toUpperCase()));
  const seenSubs = new Set<string>();
  let orphanExamResults = 0;
  let duplicateSubmissionIds = 0;
  let linkedResultsCount = 0;
  let missingAttemptReviews = 0;

  results.forEach((r) => {
    const sid = String(r.submissionId || '');
    if (sid) {
      if (seenSubs.has(sid)) duplicateSubmissionIds++;
      else seenSubs.add(sid);
    }
    if (r.studentId) linkedResultsCount++;
    const eid = String(r.examId || '').trim().toUpperCase();
    if (eid && examIds.size > 0 && !examIds.has(eid)) orphanExamResults++;
    if (!Array.isArray(r.review) || r.review.length === 0) missingAttemptReviews++;
  });

  const totalResults = results.length;
  const studentSet = new Set<string>(Object.keys(profiles));
  results.forEach((r) => { const k = normAr(r.studentName); if (k) studentSet.add(k); });

  const issues = duplicateSubmissionIds + orphanExamResults;
  const integrityPct = totalResults === 0
    ? 100
    : Math.max(0, Math.round(((totalResults - Math.min(totalResults, issues)) / totalResults) * 100));

  return {
    totalStudents: studentSet.size,
    totalExams: exams.length,
    totalResults,
    linkedResultsCount,
    orphanExamResults,
    duplicateSubmissionIds,
    missingAttemptReviews,
    integrityPct
  };
}

/**
 * Phase 37: Unified Grading & Score Engine (Single Source of Truth).
 * Handles full/partial credit, custom question weights, unanswered questions, and safe rounding.
 */
export function computeUnifiedAttemptScore(
  review: ReviewItem[] | undefined,
  fallbackScore = 0,
  fallbackTotal = 10
): { score: number; totalPoints: number; percentage: number; answeredCount: number; totalQuestions: number } {
  if (!Array.isArray(review) || review.length === 0) {
    const tot = Math.max(1, Number(fallbackTotal) || 10);
    const sc = Math.max(0, Math.min(tot, Number(fallbackScore) || 0));
    const pct = Math.max(0, Math.min(100, Math.round((sc / tot) * 100)));
    return { score: Number(sc.toFixed(2)), totalPoints: Number(tot.toFixed(2)), percentage: pct, answeredCount: 0, totalQuestions: 0 };
  }
  let score = 0;
  let totalPoints = 0;
  let answeredCount = 0;
  review.forEach((item) => {
    const pts = Math.max(0, Number(item.pointsPossible) || 1);
    totalPoints += pts;
    if (item.studentAnswer && String(item.studentAnswer).trim() !== '' && item.studentAnswer !== '—') {
      answeredCount++;
    }
    const hasEarned = item.pointsEarned !== undefined && Number.isFinite(Number(item.pointsEarned));
    const earned = hasEarned
      ? Math.max(0, Math.min(pts, Number(item.pointsEarned)))
      : (item.isCorrect ? pts : 0);
    score += earned;
  });
  const safeTotal = Math.max(1, totalPoints);
  const pct = Math.max(0, Math.min(100, Math.round((score / safeTotal) * 100)));
  return {
    score: Number(score.toFixed(2)),
    totalPoints: Number(safeTotal.toFixed(2)),
    percentage: pct,
    answeredCount,
    totalQuestions: review.length
  };
}

/**
 * Non-destructive IndexedDB Schema Version Tracker (Phase 19).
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
 * Boot Storage Self-Heal (Phase 9 & 46): Repairs corrupted JSON arrays without touching valid records.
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
 * Typed Pub/Sub Event Bus (Phase 7 & 8).
 */
export type AppEventTopic = 'exams' | 'results' | 'rosters' | 'settings' | 'experience' | 'cards' | 'awards' | 'sync';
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

export function makeBtn(label: string, cls: string, fn: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ' + cls;
  b.textContent = label;
  b.onclick = fn;
  return b;
}

/**
 * Tab & Panel Error Boundary (Phase 9): Isolates UI exceptions to a single container.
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
