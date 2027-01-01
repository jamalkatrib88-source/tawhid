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
    uiPrefs?: {
      collapsibles?: string;
      pinnedAwardArch?: string;
      savedSearches?: string;
      startTab?: string;
    };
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
    version: '111.0',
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

  const uiPrefs = {
    collapsibles: typeof localStorage !== 'undefined' ? (localStorage.getItem('tawhid_collapsibles_v1') || '') : '',
    pinnedAwardArch: typeof localStorage !== 'undefined' ? (localStorage.getItem('tawhid_default_award_arch_v1') || '') : '',
    savedSearches: typeof localStorage !== 'undefined' ? (localStorage.getItem('tawhid_saved_searches_v1') || '') : '',
    startTab: typeof localStorage !== 'undefined' ? (localStorage.getItem('tawhid_start_tab_v1') || '') : ''
  };

  const data: VerifiedBackupPayload['data'] =
    mode === 'settings_only'
      ? { settings: safeSettings, experienceCfg, experiencePresets, uiPrefs }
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
            experiencePresets,
            uiPrefs
          };

  const checksum = computeIntegrityHash(JSON.stringify(data));
  return {
    schema: 'tawhid-vault-v2',
    mode,
    version: '111.0',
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
    if (data.uiPrefs && typeof data.uiPrefs === 'object' && typeof localStorage !== 'undefined') {
      const up = data.uiPrefs as Record<string, unknown>;
      if (typeof up.collapsibles === 'string' && up.collapsibles) localStorage.setItem('tawhid_collapsibles_v1', up.collapsibles);
      if (typeof up.pinnedAwardArch === 'string' && up.pinnedAwardArch) localStorage.setItem('tawhid_default_award_arch_v1', up.pinnedAwardArch);
      if (typeof up.savedSearches === 'string' && up.savedSearches) localStorage.setItem('tawhid_saved_searches_v1', up.savedSearches);
      if (typeof up.startTab === 'string' && up.startTab) localStorage.setItem('tawhid_start_tab_v1', up.startTab);
    }
  } catch (_) {}
}

export async function downloadVerifiedBackupFile(payload?: VerifiedBackupPayload, mode: BackupExportMode = 'full'): Promise<void> {
  const p = payload || (await buildVerifiedBackupPayloadAsync(mode));
  const tag = mode === 'personal_data' ? 'PersonalData' : (mode === 'settings_only' ? 'SettingsOnly' : 'FullVault');
  const json = JSON.stringify(p, null, 2);
  triggerBlobDownload(new Blob([json], { type: 'application/json;charset=utf-8;' }), 'Tawhid_' + tag + '_v111_' + Date.now() + '.json');
  const lbl = mode === 'personal_data' ? 'نسخة البيانات الشخصية فقط' : (mode === 'settings_only' ? 'نسخة الإعدادات والسمات فقط (بدون أسرار)' : 'النسخة الاحتياطية الكاملة');
  await recordExternalBackupExport();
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

const LAST_EXT_BACKUP_KEY = 'tawhid_last_ext_backup_v1';

export interface EncryptedBackupEnvelope {
  schema: 'tawhid-vault-enc-v1';
  alg: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  saltB64: string;
  ivB64: string;
  cipherB64: string;
  exportedAt: string;
}

function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function isEncryptedBackupEnvelope(obj: unknown): obj is EncryptedBackupEnvelope {
  return Boolean(
    obj &&
    typeof obj === 'object' &&
    (obj as Record<string, unknown>).schema === 'tawhid-vault-enc-v1' &&
    typeof (obj as Record<string, unknown>).cipherB64 === 'string'
  );
}

export async function encryptBackupPayload(payload: VerifiedBackupPayload, passphrase: string): Promise<EncryptedBackupEnvelope> {
  const pass = String(passphrase || '').trim();
  if (pass.length < 4) throw new Error('كلمة مرور التشفير يجب أن تكون 4 أحرف على الأقل.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const iterations = 120000;
  const key = await deriveAesKey(pass, salt, iterations);
  const plain = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, key, plain);
  return {
    schema: 'tawhid-vault-enc-v1',
    alg: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations,
    saltB64: bytesToB64(salt),
    ivB64: bytesToB64(iv),
    cipherB64: bytesToB64(new Uint8Array(cipherBuf)),
    exportedAt: new Date().toISOString()
  };
}

export async function decryptBackupEnvelope(env: EncryptedBackupEnvelope, passphrase: string): Promise<VerifiedBackupPayload> {
  const pass = String(passphrase || '').trim();
  if (!pass) throw new Error('أدخل كلمة مرور فك التشفير.');
  const salt = b64ToBytes(env.saltB64);
  const iv = b64ToBytes(env.ivB64);
  const cipher = b64ToBytes(env.cipherB64);
  const key = await deriveAesKey(pass, salt, env.iterations || 120000);
  try {
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, key, cipher as unknown as BufferSource);
    return JSON.parse(new TextDecoder().decode(plainBuf)) as VerifiedBackupPayload;
  } catch (_) {
    throw new Error('كلمة مرور فك التشفير غير صحيحة أو الملف تالف.');
  }
}

export async function recordExternalBackupExport(): Promise<void> {
  await idbPut('kv', { key: LAST_EXT_BACKUP_KEY, ts: Date.now(), updatedAt: Date.now() }).catch(() => {});
}

export async function isMonthlyBackupReminderDue(): Promise<boolean> {
  if (!appState.exams.length && !appState.results.length) return false;
  try {
    const rec = await idbGet<{ key: string; ts?: number }>('kv', LAST_EXT_BACKUP_KEY);
    if (!rec?.ts) return false;
    return Date.now() - rec.ts > 30 * 86400000;
  } catch (_) {
    return false;
  }
}

export async function downloadEncryptedBackupFile(passphrase: string): Promise<void> {
  const payload = await buildVerifiedBackupPayloadAsync('full');
  const encEnv = await encryptBackupPayload(payload, passphrase);
  triggerBlobDownload(
    new Blob([JSON.stringify(encEnv, null, 2)], { type: 'application/json;charset=utf-8;' }),
    'Tawhid_EncryptedVault_v111_' + Date.now() + '.json'
  );
  await recordExternalBackupExport();
  toast('🔐 تم تنزيل النسخة الاحتياطية المشفّرة (AES-256-GCM) بنجاح!', 'ok');
}

export function computeBackupDiffSummary(parsed: Record<string, unknown>): {
  newExams: number;
  newResults: number;
  newRosters: number;
  incomingCards: number;
} {
  const isVault = parsed.schema === 'tawhid-vault-v1' || parsed.schema === 'tawhid-vault-v2';
  const data = (isVault && parsed.data && typeof parsed.data === 'object')
    ? (parsed.data as Record<string, unknown>)
    : parsed;
  const exIds = new Set(appState.exams.map((e) => e.examId));
  const subIds = new Set(appState.results.map((r) => r.submissionId));
  const rosIds = new Set(appState.rosters.map((r) => r.id));
  const incExams = Array.isArray(data.exams) ? (data.exams as ExamRecord[]) : [];
  const incRes = Array.isArray(data.results) ? (data.results as StudentResult[]) : [];
  const incRos = Array.isArray(data.rosters) ? (data.rosters as Roster[]) : [];
  const incCards = Array.isArray(data.cardGallery) ? data.cardGallery.length : 0;
  return {
    newExams: incExams.filter((e) => e?.examId && !exIds.has(e.examId)).length,
    newResults: incRes.filter((r) => r?.submissionId && !subIds.has(r.submissionId)).length,
    newRosters: incRos.filter((r) => r?.id && !rosIds.has(r.id)).length,
    incomingCards: incCards
  };
}

export async function applyMergeBackupRestore(parsed: Record<string, unknown>): Promise<{ addedExams: number; addedResults: number; addedRosters: number }> {
  const isVault = parsed.schema === 'tawhid-vault-v1' || parsed.schema === 'tawhid-vault-v2';
  const data = (isVault && parsed.data && typeof parsed.data === 'object')
    ? (parsed.data as Record<string, unknown>)
    : parsed;

  let addedExams = 0;
  let addedResults = 0;
  let addedRosters = 0;

  if (Array.isArray(data.exams)) {
    const seen = new Set(appState.exams.map((e) => e.examId));
    (data.exams as ExamRecord[]).forEach((e) => {
      if (e?.examId && !seen.has(e.examId)) { appState.exams.push(e); seen.add(e.examId); addedExams++; }
    });
    if (addedExams) saveExamsCache();
  }
  if (Array.isArray(data.results)) {
    const seen = new Set(appState.results.map((r) => r.submissionId));
    (data.results as StudentResult[]).forEach((r) => {
      if (r?.submissionId && !seen.has(r.submissionId)) { appState.results.push(r); seen.add(r.submissionId); addedResults++; }
    });
    if (addedResults) saveResultsCache();
  }
  if (Array.isArray(data.rosters)) {
    const seen = new Set(appState.rosters.map((r) => r.id));
    (data.rosters as Roster[]).forEach((r) => {
      if (r?.id && !seen.has(r.id)) { appState.rosters.push(r); seen.add(r.id); addedRosters++; }
    });
    if (addedRosters) saveRostersOnly();
  }
  if (Array.isArray(data.qBank)) {
    const seenQ = new Set(appState.qBank.map((q) => q.text));
    let qAdded = false;
    (data.qBank as typeof appState.qBank).forEach((q) => {
      if (q?.text && !seenQ.has(q.text)) { appState.qBank.push(q); seenQ.add(q.text); qAdded = true; }
    });
    if (qAdded) saveQBankOnly();
  }
  if (data.studentProfiles && typeof data.studentProfiles === 'object') {
    appState.studentProfiles = { ...(data.studentProfiles as Record<string, StudentProfileMeta>), ...appState.studentProfiles };
    saveStudentProfilesOnly();
  }
  if (Array.isArray(data.cardGallery)) {
    try {
      const cur = await idbGet<{ key: string; list?: Array<{ id?: string }> }>('kv', 'edu_card_gallery_v1');
      const existing = Array.isArray(cur?.list) ? cur.list : [];
      const seenC = new Set(existing.map((c) => c?.id));
      const merged = [...existing];
      (data.cardGallery as Array<{ id?: string }>).forEach((c) => {
        if (c?.id && !seenC.has(c.id)) { merged.push(c); seenC.add(c.id); }
      });
      await idbPut('kv', { key: 'edu_card_gallery_v1', list: merged.slice(0, 30), updatedAt: Date.now() });
    } catch (_) {}
  }

  return { addedExams, addedResults, addedRosters };
}
