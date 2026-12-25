import {
  appState, DEFAULTS, saveAttendanceOnly, saveExamsCache, saveLevelOverridesOnly,
  saveQBankOnly, saveResultsCache, saveRostersOnly, saveSettingsOnly,
  saveStudentProfilesOnly, saveWaDispatchedOnly
} from './state';
import { idbGet, idbPut } from './idb';
import { triggerBlobDownload, toast } from './native-bridge';
import type { ExamRecord, Roster, Settings, StudentProfileMeta, StudentResult } from './types';

export type BackupExportMode = 'full' | 'personal_data' | 'settings_only';
export type AutoBackupFreq = 'off' | 'daily' | 'weekly';

export interface VerifiedBackupPayload {
  schema: 'tawhid-vault-v1' | 'tawhid-vault-v2';
  mode?: BackupExportMode;
  version: string;
  exportedAt: string;
  checksum: string;
  data: {
    settings?: Settings;
    exams?: ExamRecord[];
    results?: StudentResult[];
    rosters?: Roster[];
    qBank?: typeof appState.qBank;
    levelOverrides?: typeof appState.levelOverrides;
    attendance?: typeof appState.attendance;
    studentProfiles?: Record<string, StudentProfileMeta>;
    waDispatched?: typeof appState.waDispatched;
    cardGallery?: unknown[];
    cardDraft?: unknown;
    experienceCfg?: unknown;
    experiencePresets?: unknown[];
  };
}

export interface LocalBackupSnapshot {
  id: string;
  reason: string;
  createdAt: number;
  counts: { exams: number; results: number; rosters: number; cards?: number };
  payload: VerifiedBackupPayload;
}

export interface TrashedExamEntry {
  id: string;
  deletedAt: number;
  exam: ExamRecord;
  relatedResults: StudentResult[];
}

const SNAPSHOTS_KEY = 'tawhid_local_snapshots_v1';
const AUTO_SNAP_TS_KEY = 'tawhid_auto_snap_day_v1';
const AUTO_FREQ_KEY = 'tawhid_auto_backup_freq_v1';
const SOFT_TRASH_KEY = 'tawhid_soft_trash_exams_v1';

export function computeIntegrityHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).toUpperCase();
}

export function buildVerifiedBackupPayload(): VerifiedBackupPayload {
  const safeSettings: Settings = { ...appState.settings, geminiKey: '', adminKey: '', appPinHash: '' };
  const data = {
    settings: safeSettings,
    exams: appState.exams,
    results: appState.results,
    rosters: appState.rosters,
    qBank: appState.qBank,
    levelOverrides: appState.levelOverrides,
    attendance: appState.attendance,
    studentProfiles: appState.studentProfiles,
    waDispatched: appState.waDispatched
  };
  const checksum = computeIntegrityHash(JSON.stringify(data));
  return {
    schema: 'tawhid-vault-v1',
    mode: 'full',
    version: '75.0',
    exportedAt: new Date().toISOString(),
    checksum,
    data
  };
}

export async function buildVerifiedBackupPayloadAsync(mode: BackupExportMode = 'full'): Promise<VerifiedBackupPayload> {
  const safeSettings: Settings = { ...appState.settings, geminiKey: '', adminKey: '', appPinHash: '' };
  let cardGallery: unknown[] = [];
  let cardDraft: unknown = undefined;
  let experienceCfg: unknown = undefined;
  let experiencePresets: unknown[] = [];
  try {
    if (mode !== 'settings_only') {
      const cg = await idbGet<{ key: string; list?: unknown[] }>('kv', 'edu_card_gallery_v1');
      if (Array.isArray(cg?.list)) cardGallery = cg.list;
      const cd = await idbGet<{ key: string; deck?: unknown }>('kv', 'edu_card_draft_v1');
      if (cd?.deck) cardDraft = cd.deck;
    }
    if (mode !== 'personal_data') {
      const ec = await idbGet<{ key: string; cfg?: unknown }>('kv', 'neon_titan_exp_v4');
      if (ec?.cfg) experienceCfg = ec.cfg;
      const ep = await idbGet<{ key: string; list?: unknown[] }>('kv', 'neon_titan_presets_v4');
      if (Array.isArray(ep?.list)) experiencePresets = ep.list;
    }
  } catch (_) {}

  const data: VerifiedBackupPayload['data'] =
    mode === 'settings_only'
      ? { settings: safeSettings, experienceCfg, experiencePresets }
      : mode === 'personal_data'
        ? {
            exams: appState.exams,
            results: appState.results,
            rosters: appState.rosters,
            qBank: appState.qBank,
            levelOverrides: appState.levelOverrides,
            attendance: appState.attendance,
            studentProfiles: appState.studentProfiles,
            waDispatched: appState.waDispatched,
            cardGallery,
            cardDraft
          }
        : {
            settings: safeSettings,
            exams: appState.exams,
            results: appState.results,
            rosters: appState.rosters,
            qBank: appState.qBank,
            levelOverrides: appState.levelOverrides,
            attendance: appState.attendance,
            studentProfiles: appState.studentProfiles,
            waDispatched: appState.waDispatched,
            cardGallery,
            cardDraft,
            experienceCfg,
            experiencePresets
          };

  const checksum = computeIntegrityHash(JSON.stringify(data));
  return {
    schema: 'tawhid-vault-v2',
    mode,
    version: '75.0',
    exportedAt: new Date().toISOString(),
    checksum,
    data
  };
}

export function validateBackupObject(parsed: unknown): {
  valid: boolean;
  checksumOk: boolean;
  mode: BackupExportMode;
  counts: { exams: number; results: number; rosters: number; cards: number };
  error?: string;
} {
  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, checksumOk: false, mode: 'full', counts: { exams: 0, results: 0, rosters: 0, cards: 0 }, error: 'ملف غير صالح.' };
  }
  const obj = parsed as Record<string, unknown>;
  if (typeof obj.schema === 'string' && obj.schema.startsWith('tawhid-vault-') && obj.schema !== 'tawhid-vault-v1' && obj.schema !== 'tawhid-vault-v2') {
    return { valid: false, checksumOk: false, mode: 'full', counts: { exams: 0, results: 0, rosters: 0, cards: 0 }, error: 'إصدار النسخة الاحتياطية غير مدعوم (' + obj.schema + ') — حدّث التطبيق أولاً.' };
  }
  const isVault = obj.schema === 'tawhid-vault-v1' || obj.schema === 'tawhid-vault-v2';
  const mode = (obj.mode === 'personal_data' || obj.mode === 'settings_only' ? obj.mode : 'full') as BackupExportMode;
  const data = (isVault && obj.data && typeof obj.data === 'object')
    ? (obj.data as Record<string, unknown>)
    : obj;
  const exams = Array.isArray(data.exams) ? data.exams.length : 0;
  const results = Array.isArray(data.results) ? data.results.length : 0;
  const rosters = Array.isArray(data.rosters) ? data.rosters.length : 0;
  const cards = Array.isArray(data.cardGallery) ? data.cardGallery.length : 0;
  let checksumOk = true;
  if (isVault && typeof obj.checksum === 'string') {
    checksumOk = computeIntegrityHash(JSON.stringify(data)) === obj.checksum;
  }
  if (!checksumOk) {
    return { valid: false, checksumOk: false, mode, counts: { exams, results, rosters, cards }, error: 'البصمة الرقمية للنسخة لا تطابق المحتوى (ملف تالف أو معدّل).' };
  }
  return { valid: true, checksumOk, mode, counts: { exams, results, rosters, cards } };
}

export async function getAutoBackupFreq(): Promise<AutoBackupFreq> {
  try {
    const rec = await idbGet<{ key: string; freq?: AutoBackupFreq }>('kv', AUTO_FREQ_KEY);
    if (rec?.freq === 'off' || rec?.freq === 'weekly') return rec.freq;
  } catch (_) {}
  return 'daily';
}

export async function setAutoBackupFreq(freq: AutoBackupFreq): Promise<void> {
  await idbPut('kv', { key: AUTO_FREQ_KEY, freq, updatedAt: Date.now() }).catch(() => {});
}

export async function listLocalBackupSnapshots(): Promise<LocalBackupSnapshot[]> {
  try {
    const rec = await idbGet<{ key: string; list?: LocalBackupSnapshot[] }>('kv', SNAPSHOTS_KEY);
    return Array.isArray(rec?.list) ? rec.list : [];
  } catch (_) {
    return [];
  }
}

export async function saveLocalBackupSnapshot(reason: string): Promise<LocalBackupSnapshot> {
  const payload = await buildVerifiedBackupPayloadAsync('full');
  const snap: LocalBackupSnapshot = {
    id: 'SNAP_' + Date.now().toString(36),
    reason,
    createdAt: Date.now(),
    counts: {
      exams: Array.isArray(payload.data.exams) ? payload.data.exams.length : 0,
      results: Array.isArray(payload.data.results) ? payload.data.results.length : 0,
      rosters: Array.isArray(payload.data.rosters) ? payload.data.rosters.length : 0,
      cards: Array.isArray(payload.data.cardGallery) ? payload.data.cardGallery.length : 0
    },
    payload
  };
  const cur = await listLocalBackupSnapshots();
  const next = [snap, ...cur].slice(0, 6);
  await idbPut('kv', { key: SNAPSHOTS_KEY, list: next, updatedAt: Date.now() }).catch(() => {});
  return snap;
}

export async function maybeRunDailyAutoSnapshot(): Promise<boolean> {
  if (!appState.exams.length && !appState.results.length) return false;
  const freq = await getAutoBackupFreq();
  if (freq === 'off') return false;
  const now = Date.now();
  const minGapMs = freq === 'weekly' ? 7 * 86400000 : 20 * 3600000;
  try {
    const rec = await idbGet<{ key: string; ts?: number }>('kv', AUTO_SNAP_TS_KEY);
    if (rec?.ts && now - rec.ts < minGapMs) return false;
    const tag = new Date().toISOString().slice(0, 10);
    await saveLocalBackupSnapshot('نقطة أمان تلقائية (' + (freq === 'weekly' ? 'أسبوعية ' : 'يومية ') + tag + ')');
    await idbPut('kv', { key: AUTO_SNAP_TS_KEY, ts: now, updatedAt: now });
    return true;
  } catch (_) {
    return false;
  }
}

export async function listDeletedExamsTrash(): Promise<TrashedExamEntry[]> {
  try {
    const rec = await idbGet<{ key: string; list?: TrashedExamEntry[] }>('kv', SOFT_TRASH_KEY);
    return Array.isArray(rec?.list) ? rec.list : [];
  } catch (_) {
    return [];
  }
}

export async function archiveDeletedExamToTrash(exam: ExamRecord, relatedResults: StudentResult[]): Promise<void> {
  const cur = await listDeletedExamsTrash();
  const entry: TrashedExamEntry = {
    id: 'TR_' + Date.now().toString(36),
    deletedAt: Date.now(),
    exam: JSON.parse(JSON.stringify(exam)) as ExamRecord,
    relatedResults: JSON.parse(JSON.stringify(relatedResults || [])) as StudentResult[]
  };
  const next = [entry, ...cur.filter((x) => x.exam.examId !== exam.examId)].slice(0, 15);
  await idbPut('kv', { key: SOFT_TRASH_KEY, list: next, updatedAt: Date.now() }).catch(() => {});
}

export async function restoreDeletedExamFromTrash(trashId: string): Promise<TrashedExamEntry | null> {
  const cur = await listDeletedExamsTrash();
  const found = cur.find((x) => x.id === trashId);
  if (!found) return null;
  if (!appState.exams.some((e) => e.examId === found.exam.examId)) {
    appState.exams.unshift(found.exam);
    saveExamsCache();
  }
  const existingSubIds = new Set(appState.results.map((r) => r.submissionId));
  found.relatedResults.forEach((r) => {
    if (!existingSubIds.has(r.submissionId)) appState.results.push(r);
  });
  saveResultsCache();
  const rem = cur.filter((x) => x.id !== trashId);
  await idbPut('kv', { key: SOFT_TRASH_KEY, list: rem, updatedAt: Date.now() }).catch(() => {});
  return found;
}

export async function applyValidatedBackupRestore(parsed: Record<string, unknown>): Promise<void> {
  const isVault = parsed.schema === 'tawhid-vault-v1' || parsed.schema === 'tawhid-vault-v2';
  const data = (isVault && parsed.data && typeof parsed.data === 'object')
    ? (parsed.data as Record<string, unknown>)
    : parsed;
  if (data.settings && typeof data.settings === 'object') {
    appState.settings = {
      ...DEFAULTS,
      ...(data.settings as Partial<Settings>),
      geminiKey: appState.settings.geminiKey || '',
      adminKey: appState.settings.adminKey || '',
      appPinHash: appState.settings.appPinHash || ''
    };
    saveSettingsOnly();
  }
  if (Array.isArray(data.exams)) { appState.exams = data.exams as ExamRecord[]; saveExamsCache(); }
  if (Array.isArray(data.results)) { appState.results = data.results as StudentResult[]; saveResultsCache(); }
  if (Array.isArray(data.rosters)) { appState.rosters = data.rosters as Roster[]; saveRostersOnly(); }
  if (Array.isArray(data.qBank)) { appState.qBank = data.qBank as typeof appState.qBank; saveQBankOnly(); }
  if (data.levelOverrides && typeof data.levelOverrides === 'object') { appState.levelOverrides = data.levelOverrides as typeof appState.levelOverrides; saveLevelOverridesOnly(); }
  if (Array.isArray(data.attendance)) { appState.attendance = data.attendance as typeof appState.attendance; saveAttendanceOnly(); }
  if (data.studentProfiles && typeof data.studentProfiles === 'object') { appState.studentProfiles = data.studentProfiles as Record<string, StudentProfileMeta>; saveStudentProfilesOnly(); }
  if (data.waDispatched && typeof data.waDispatched === 'object') { appState.waDispatched = data.waDispatched as typeof appState.waDispatched; saveWaDispatchedOnly(); }

  try {
    if (Array.isArray(data.cardGallery)) {
      await idbPut('kv', { key: 'edu_card_gallery_v1', list: data.cardGallery.slice(0, 30), updatedAt: Date.now() });
    }
    if (data.cardDraft && typeof data.cardDraft === 'object') {
      await idbPut('kv', { key: 'edu_card_draft_v1', deck: data.cardDraft, updatedAt: Date.now() });
    }
    if (data.experienceCfg && typeof data.experienceCfg === 'object') {
      await idbPut('kv', { key: 'neon_titan_exp_v4', cfg: data.experienceCfg, updatedAt: Date.now() });
    }
    if (Array.isArray(data.experiencePresets)) {
      await idbPut('kv', { key: 'neon_titan_presets_v4', list: data.experiencePresets.slice(0, 15), updatedAt: Date.now() });
    }
  } catch (_) {}
}

export async function downloadVerifiedBackupFile(payload?: VerifiedBackupPayload, mode: BackupExportMode = 'full'): Promise<void> {
  const p = payload || (await buildVerifiedBackupPayloadAsync(mode));
  const tag = mode === 'personal_data' ? 'PersonalData' : (mode === 'settings_only' ? 'SettingsOnly' : 'FullVault');
  const json = JSON.stringify(p, null, 2);
  triggerBlobDownload(new Blob([json], { type: 'application/json;charset=utf-8;' }), 'Tawhid_' + tag + '_v75_' + Date.now() + '.json');
  const lbl = mode === 'personal_data' ? 'نسخة البيانات الشخصية فقط' : (mode === 'settings_only' ? 'نسخة الإعدادات والسمات فقط (بدون أسرار)' : 'النسخة الاحتياطية الكاملة');
  toast('✅ تم تنزيل ' + lbl + ' موثّقة بالبصمة الرقمية!', 'ok');
}

export interface BackupSelfTestResult {
  ok: boolean;
  checksumVerified: boolean;
  tamperRejected: boolean;
  secretsStripped: boolean;
}

export async function runBackupIntegritySelfTest(): Promise<BackupSelfTestResult> {
  try {
    const payload = await buildVerifiedBackupPayloadAsync('full');
    const serialized = JSON.stringify(payload);
    const parsed = JSON.parse(serialized) as VerifiedBackupPayload;
    const validRep = validateBackupObject(parsed);
    const checksumVerified = Boolean(validRep.valid && validRep.checksumOk);

    const tampered = JSON.parse(serialized) as VerifiedBackupPayload;
    tampered.checksum = '00000000DEADBEEF';
    const tamperRep = validateBackupObject(tampered);
    const tamperRejected = !tamperRep.valid && !tamperRep.checksumOk;

    const s = parsed.data.settings;
    const secretsStripped = Boolean(!s || (!s.geminiKey && !s.adminKey && !s.appPinHash));

    return {
      ok: checksumVerified && tamperRejected && secretsStripped,
      checksumVerified,
      tamperRejected,
      secretsStripped
    };
  } catch (_) {
    return { ok: false, checksumVerified: false, tamperRejected: false, secretsStripped: false };
  }
}
