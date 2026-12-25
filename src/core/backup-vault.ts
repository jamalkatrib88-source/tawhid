import {
  appState, DEFAULTS, saveAttendanceOnly, saveExamsCache, saveLevelOverridesOnly,
  saveQBankOnly, saveResultsCache, saveRostersOnly, saveSettingsOnly,
  saveStudentProfilesOnly, saveWaDispatchedOnly
} from './state';
import { idbGet, idbPut } from './idb';
import { toast, triggerBlobDownload } from './native-bridge';
import type { EduCardDeck } from '../cards/card-types';

export type BackupScopeMode = 'full' | 'personal_data' | 'settings_only';
export type AutoBackupFreq = 'off' | 'daily' | 'weekly';

export interface BackupPayloadV76 {
  schema: 'tawhid-os-backup-v2';
  version: string;
  scope: BackupScopeMode;
  exportedAt: string;
  integrityHash: string;
  counts: {
    exams: number;
    results: number;
    rosters: number;
    qBank: number;
    attendance: number;
    cardGallery: number;
  };
  settings?: Record<string, unknown>;
  exams?: unknown[];
  results?: unknown[];
  rosters?: unknown[];
  qBank?: unknown[];
  levelOverrides?: Record<string, string>;
  attendance?: unknown[];
  studentProfiles?: Record<string, unknown>;
  waDispatched?: Record<string, unknown>;
  cardGallery?: EduCardDeck[];
  cardDraft?: EduCardDeck;
  cardFavorites?: Array<{ id: string; styleId: string; paletteId: string; label: string }>;
  honorAchievementLog?: unknown[];
  honorFavorites?: unknown[];
}

export interface LocalBackupSnapshot {
  id: string;
  reason: string;
  createdAt: string;
  scope: BackupScopeMode;
  counts: BackupPayloadV76['counts'];
  payload: BackupPayloadV76;
}

export interface BackupValidationReport {
  valid: boolean;
  warnings: string[];
  errors: string[];
  checksumStatus: 'verified' | 'legacy_no_checksum' | 'mismatch';
  scope: BackupScopeMode;
  version: string;
  exportedAt: string;
  counts: BackupPayloadV76['counts'];
}

const SNAPSHOTS_IDB_KEY = 'tawhid_backup_snapshots_v1';
const LAST_AUTO_BK_LS_KEY = 'tawhid_last_auto_backup_ms_v1';
const MAX_LOCAL_SNAPSHOTS = 5;

export function computeIntegrityHash(obj: Record<string, unknown>): string {
  const clone: Record<string, unknown> = { ...obj };
  delete clone.integrityHash;
  const raw = JSON.stringify(clone);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (c + (i & 255));
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + '-' + h2.toString(16).padStart(8, '0');
}

export function buildVerifiedBackupPayload(
  scope: BackupScopeMode,
  cardsSnap: {
    gallery: EduCardDeck[];
    draft: EduCardDeck;
    favorites: Array<{ id: string; styleId: string; paletteId: string; label: string }>;
    honorAchievementLog?: unknown[];
    honorFavorites?: unknown[];
  }
): BackupPayloadV76 {
  const safeSettings = { ...appState.settings, geminiKey: '', adminKey: '', ...(scope === 'settings_only' ? { pinHash: '' } : {}) } as unknown as Record<string, unknown>;
  const includeSettings = scope === 'full' || scope === 'settings_only';
  const includeData = scope === 'full' || scope === 'personal_data';

  const base: BackupPayloadV76 = {
    schema: 'tawhid-os-backup-v2',
    version: '85.0',
    scope,
    exportedAt: new Date().toISOString(),
    integrityHash: '',
    counts: {
      exams: includeData ? appState.exams.length : 0,
      results: includeData ? appState.results.length : 0,
      rosters: includeData ? appState.rosters.length : 0,
      qBank: includeData ? appState.qBank.length : 0,
      attendance: includeData ? appState.attendance.length : 0,
      cardGallery: includeData ? cardsSnap.gallery.length : 0
    }
  };

  if (includeSettings) {
    base.settings = safeSettings;
    base.cardFavorites = cardsSnap.favorites;
    if (Array.isArray(cardsSnap.honorFavorites)) base.honorFavorites = cardsSnap.honorFavorites;
  }
  if (includeData) {
    base.exams = appState.exams;
    base.results = appState.results;
    base.rosters = appState.rosters;
    base.qBank = appState.qBank;
    base.levelOverrides = appState.levelOverrides;
    base.attendance = appState.attendance;
    base.studentProfiles = appState.studentProfiles as unknown as Record<string, unknown>;
    base.waDispatched = appState.waDispatched as unknown as Record<string, unknown>;
    base.cardGallery = cardsSnap.gallery;
    base.cardDraft = cardsSnap.draft;
    if (Array.isArray(cardsSnap.honorAchievementLog)) base.honorAchievementLog = cardsSnap.honorAchievementLog;
  }

  base.integrityHash = computeIntegrityHash(base as unknown as Record<string, unknown>);
  return base;
}

export function validateBackupObject(raw: unknown): BackupValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const emptyCounts = { exams: 0, results: 0, rosters: 0, qBank: 0, attendance: 0, cardGallery: 0 };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      warnings,
      errors: ['الملف ليس بصيغة نسخة احتياطية صالحة (JSON Object).'],
      checksumStatus: 'mismatch',
      scope: 'full',
      version: 'غير معروف',
      exportedAt: '—',
      counts: emptyCounts
    };
  }

  const p = raw as Record<string, unknown>;
  const hasAnyDomain =
    Boolean(p.settings) ||
    Array.isArray(p.exams) ||
    Array.isArray(p.results) ||
    Array.isArray(p.cardGallery) ||
    Boolean(p.cardDraft);

  if (!hasAnyDomain) {
    errors.push('الملف لا يحتوي على أي بيانات معروفة لمدرسة التوحيد.');
  }

  let checksumStatus: BackupValidationReport['checksumStatus'] = 'legacy_no_checksum';
  if (typeof p.integrityHash === 'string' && p.integrityHash.trim()) {
    const expected = computeIntegrityHash(p);
    if (expected === p.integrityHash.trim()) {
      checksumStatus = 'verified';
    } else {
      checksumStatus = 'mismatch';
      errors.push('فشل فحص سلامة البصمة الرقمية (Checksum) — قد يكون الملف تالفاً أو مُعدّلاً يدوياً.');
    }
  } else {
    warnings.push('نسخة احتياطية من إصدار أقدم (بدون بصمة تحقق رقمية) — يمكن استعادتها بأمان بعد المعاينة.');
  }

  const rawScope = String(p.scope || 'full');
  const scope: BackupScopeMode =
    rawScope === 'personal_data' || rawScope === 'settings_only' ? rawScope : 'full';

  const counts = {
    exams: Array.isArray(p.exams) ? p.exams.length : 0,
    results: Array.isArray(p.results) ? p.results.length : 0,
    rosters: Array.isArray(p.rosters) ? p.rosters.length : 0,
    qBank: Array.isArray(p.qBank) ? p.qBank.length : 0,
    attendance: Array.isArray(p.attendance) ? p.attendance.length : 0,
    cardGallery: Array.isArray(p.cardGallery) ? p.cardGallery.length : 0
  };

  return {
    valid: errors.length === 0,
    warnings,
    errors,
    checksumStatus,
    scope,
    version: String(p.version || 'إصدار سابق'),
    exportedAt: String(p.exportedAt || 'غير محدد'),
    counts
  };
}

export async function listLocalBackupSnapshots(): Promise<LocalBackupSnapshot[]> {
  try {
    const rec = await idbGet<{ key: string; list?: LocalBackupSnapshot[] }>('kv', SNAPSHOTS_IDB_KEY);
    return Array.isArray(rec?.list) ? rec.list : [];
  } catch (_) {
    return [];
  }
}

export async function saveLocalBackupSnapshot(
  reason: string,
  cardsSnap: {
    gallery: EduCardDeck[];
    draft: EduCardDeck;
    favorites: Array<{ id: string; styleId: string; paletteId: string; label: string }>;
    honorAchievementLog?: unknown[];
    honorFavorites?: unknown[];
  }
): Promise<LocalBackupSnapshot> {
  const payload = buildVerifiedBackupPayload('full', cardsSnap);
  const snap: LocalBackupSnapshot = {
    id: 'SNAP_' + Date.now().toString(36),
    reason,
    createdAt: payload.exportedAt,
    scope: 'full',
    counts: payload.counts,
    payload
  };
  const existing = await listLocalBackupSnapshots();
  const next = [snap, ...existing].slice(0, MAX_LOCAL_SNAPSHOTS);
  await idbPut('kv', { key: SNAPSHOTS_IDB_KEY, list: next, updatedAt: Date.now() });
  return snap;
}

export async function maybeRunAutoBackupSnapshot(
  cardsSnapProvider: () => Promise<{
    gallery: EduCardDeck[];
    draft: EduCardDeck;
    favorites: Array<{ id: string; styleId: string; paletteId: string; label: string }>;
    honorAchievementLog?: unknown[];
    honorFavorites?: unknown[];
  }>
): Promise<void> {
  const freq: AutoBackupFreq = appState.settings.autoBackupFreq || 'daily';
  if (freq === 'off') return;
  const intervalMs = freq === 'weekly' ? 7 * 86400000 : 86400000;
  try {
    const lastMs = Number(localStorage.getItem(LAST_AUTO_BK_LS_KEY) || 0);
    if (Date.now() - lastMs < intervalMs) return;
    const cardsSnap = await cardsSnapProvider();
    await saveLocalBackupSnapshot(freq === 'weekly' ? 'نسخة تلقائية أسبوعية' : 'نسخة تلقائية يومية', cardsSnap);
    localStorage.setItem(LAST_AUTO_BK_LS_KEY, String(Date.now()));
  } catch (_) {}
}

export function downloadVerifiedBackupFile(payload: BackupPayloadV76): void {
  const scopeTag = payload.scope === 'personal_data' ? 'Data' : (payload.scope === 'settings_only' ? 'Settings' : 'Full');
  const json = JSON.stringify(payload, null, 2);
  triggerBlobDownload(
    new Blob([json], { type: 'application/json;charset=utf-8;' }),
    'Tawhid_' + scopeTag + '_Backup_v85_' + Date.now() + '.json'
  );
  toast('✅ تم حفظ النسخة الاحتياطية الموثّقة ببصمة السلامة (' + scopeTag + ')!', 'ok');
}

export async function applyValidatedBackupRestore(
  raw: Record<string, unknown>,
  restoreCardsFn: (d: {
    gallery?: EduCardDeck[];
    draft?: EduCardDeck;
    favorites?: Array<{ id: string; styleId: string; paletteId: string; label: string }>;
  }) => Promise<void>
): Promise<void> {
  if (raw.settings && typeof raw.settings === 'object') {
    appState.settings = {
      ...DEFAULTS,
      ...(raw.settings as Record<string, unknown>),
      geminiKey: appState.settings.geminiKey || '',
      adminKey: appState.settings.adminKey || ''
    } as typeof appState.settings;
    saveSettingsOnly();
  }
  if (Array.isArray(raw.exams)) { appState.exams = raw.exams as typeof appState.exams; saveExamsCache(); }
  if (Array.isArray(raw.results)) { appState.results = raw.results as typeof appState.results; saveResultsCache(); }
  if (Array.isArray(raw.rosters)) { appState.rosters = raw.rosters as typeof appState.rosters; saveRostersOnly(); }
  if (Array.isArray(raw.qBank)) { appState.qBank = raw.qBank as typeof appState.qBank; saveQBankOnly(); }
  if (raw.levelOverrides && typeof raw.levelOverrides === 'object') {
    appState.levelOverrides = raw.levelOverrides as typeof appState.levelOverrides;
    saveLevelOverridesOnly();
  }
  if (Array.isArray(raw.attendance)) {
    appState.attendance = raw.attendance as typeof appState.attendance;
    saveAttendanceOnly();
  }
  if (raw.studentProfiles && typeof raw.studentProfiles === 'object') {
    appState.studentProfiles = raw.studentProfiles as typeof appState.studentProfiles;
    saveStudentProfilesOnly();
  }
  if (raw.waDispatched && typeof raw.waDispatched === 'object') {
    appState.waDispatched = raw.waDispatched as typeof appState.waDispatched;
    saveWaDispatchedOnly();
  }
  if (Array.isArray(raw.cardGallery) || raw.cardDraft || Array.isArray(raw.cardFavorites)) {
    await restoreCardsFn({
      gallery: raw.cardGallery as EduCardDeck[] | undefined,
      draft: raw.cardDraft as EduCardDeck | undefined,
      favorites: raw.cardFavorites as Array<{ id: string; styleId: string; paletteId: string; label: string }> | undefined
    });
  }
}
