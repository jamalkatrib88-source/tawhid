import {
  appState, DEFAULTS, saveAttendanceOnly, saveExamsCache, saveLevelOverridesOnly,
  saveQBankOnly, saveResultsCache, saveRostersOnly, saveSettingsOnly,
  saveStudentProfilesOnly, saveWaDispatchedOnly
} from './state';
import { idbGet, idbPut } from './idb';
import { triggerBlobDownload, toast } from './native-bridge';
import type { ExamRecord, Roster, Settings, StudentProfileMeta, StudentResult } from './types';

export interface VerifiedBackupPayload {
  schema: 'tawhid-vault-v1';
  version: string;
  exportedAt: string;
  checksum: string;
  data: {
    settings: Settings;
    exams: ExamRecord[];
    results: StudentResult[];
    rosters: Roster[];
    qBank: typeof appState.qBank;
    levelOverrides: typeof appState.levelOverrides;
    attendance: typeof appState.attendance;
    studentProfiles: Record<string, StudentProfileMeta>;
    waDispatched: typeof appState.waDispatched;
  };
}

export interface LocalBackupSnapshot {
  id: string;
  reason: string;
  createdAt: number;
  counts: { exams: number; results: number; rosters: number };
  payload: VerifiedBackupPayload;
}

const SNAPSHOTS_KEY = 'tawhid_local_snapshots_v1';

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
  const safeSettings: Settings = { ...appState.settings, geminiKey: '', adminKey: '' };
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
    version: '70.0',
    exportedAt: new Date().toISOString(),
    checksum,
    data
  };
}

export function validateBackupObject(parsed: unknown): {
  valid: boolean;
  checksumOk: boolean;
  counts: { exams: number; results: number; rosters: number };
  error?: string;
} {
  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, checksumOk: false, counts: { exams: 0, results: 0, rosters: 0 }, error: 'ملف غير صالح.' };
  }
  const obj = parsed as Record<string, unknown>;
  const data = (obj.schema === 'tawhid-vault-v1' && obj.data && typeof obj.data === 'object')
    ? (obj.data as Record<string, unknown>)
    : obj;
  const exams = Array.isArray(data.exams) ? data.exams.length : 0;
  const results = Array.isArray(data.results) ? data.results.length : 0;
  const rosters = Array.isArray(data.rosters) ? data.rosters.length : 0;
  let checksumOk = true;
  if (obj.schema === 'tawhid-vault-v1' && typeof obj.checksum === 'string') {
    checksumOk = computeIntegrityHash(JSON.stringify(data)) === obj.checksum;
  }
  if (!checksumOk) {
    return { valid: false, checksumOk: false, counts: { exams, results, rosters }, error: 'البصمة الرقمية للنسخة لا تطابق المحتوى (ملف تالف أو معدّل).' };
  }
  return { valid: true, checksumOk, counts: { exams, results, rosters } };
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
  const payload = buildVerifiedBackupPayload();
  const snap: LocalBackupSnapshot = {
    id: 'SNAP_' + Date.now().toString(36),
    reason,
    createdAt: Date.now(),
    counts: {
      exams: payload.data.exams.length,
      results: payload.data.results.length,
      rosters: payload.data.rosters.length
    },
    payload
  };
  const cur = await listLocalBackupSnapshots();
  const next = [snap, ...cur].slice(0, 5);
  await idbPut('kv', { key: SNAPSHOTS_KEY, list: next, updatedAt: Date.now() }).catch(() => {});
  return snap;
}

export async function applyValidatedBackupRestore(parsed: Record<string, unknown>): Promise<void> {
  const data = (parsed.schema === 'tawhid-vault-v1' && parsed.data && typeof parsed.data === 'object')
    ? (parsed.data as Record<string, unknown>)
    : parsed;
  if (data.settings && typeof data.settings === 'object') {
    appState.settings = {
      ...DEFAULTS,
      ...(data.settings as Partial<Settings>),
      geminiKey: appState.settings.geminiKey || '',
      adminKey: appState.settings.adminKey || ''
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
}

export function downloadVerifiedBackupFile(payload?: VerifiedBackupPayload): void {
  const p = payload || buildVerifiedBackupPayload();
  const json = JSON.stringify(p, null, 2);
  triggerBlobDownload(new Blob([json], { type: 'application/json;charset=utf-8;' }), 'Tawhid_Vault_v70_' + Date.now() + '.json');
  toast('✅ تم تنزيل النسخة الاحتياطية الموثّقة بالبصمة الرقمية!', 'ok');
}
