import { appState, $, esc, normAr, saveSettingsOnly, saveStudentProfilesOnly, saveWaDispatchedOnly } from './state';
import { toast } from './native-bridge';
import type { AwardArchId, StudentResult } from './types';

const COLLAPSE_KEY = 'tawhid_collapsibles_v1';
const DEFAULT_AWARD_ARCH_KEY = 'tawhid_default_award_arch_v1';

export type StudentQuickFilter = 'all' | 'top85' | 'needs_help' | 'no_phone';

export interface StudentTrendBadge {
  direction: 'up' | 'down' | 'flat' | 'single';
  symbol: string;
  label: string;
  delta: number;
}

export function loadCollapsibleStates(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(COLLAPSE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch (_) {
    return {};
  }
}

export function setCollapsibleState(key: string, open: boolean): void {
  const cur = loadCollapsibleStates();
  cur[key] = open;
  try {
    localStorage.setItem(COLLAPSE_KEY, JSON.stringify(cur));
  } catch (_) {}
}

/**
 * Unified persistent collapsible binder:
 * Restores saved open/closed state AND attaches a single idempotent toggle listener using the EXACT same key.
 */
export function bindPersistentCollapsibles(pairs: Array<[string, string]>): void {
  const states = loadCollapsibleStates();
  pairs.forEach(([elId, key]) => {
    const el = $(elId) as HTMLDetailsElement | null;
    if (!el) return;
    if (typeof states[key] === 'boolean') {
      el.open = states[key];
    }
    if (el.dataset.collapseBound !== '1') {
      el.dataset.collapseBound = '1';
      el.addEventListener('toggle', () => setCollapsibleState(key, el.open));
    }
  });
}

export function computeStudentTrend(studentName: string, results: StudentResult[]): StudentTrendBadge {
  const key = normAr(studentName);
  const matching = (results || [])
    .filter((r) => normAr(r.studentName) === key)
    .map((r) => Number(r.percentage) || 0);
  if (matching.length < 2) {
    return { direction: 'single', symbol: '•', label: 'اختبار واحد', delta: 0 };
  }
  const latest = matching[0];
  const prev = matching[1];
  const delta = Math.round(latest - prev);
  if (delta >= 5) return { direction: 'up', symbol: '↗', label: '+' + delta + '%', delta };
  if (delta <= -5) return { direction: 'down', symbol: '↘', label: delta + '%', delta };
  return { direction: 'flat', symbol: '→', label: 'مستقر', delta };
}

/**
 * Uses the exact canonical waDispatched key format shared with parent-report.ts: `(examId || 'EX') + '|' + normAr(studentName)`.
 */
export function markParentReportSent(studentName: string, examId: string): string {
  const stamp = new Date().toISOString().slice(0, 10);
  const k = (examId || 'EX') + '|' + normAr(studentName);
  appState.waDispatched[k] = stamp;
  saveWaDispatchedOnly();
  return stamp;
}

export function getParentReportSentStamp(studentName: string, examId?: string): string {
  const norm = normAr(studentName);
  if (!norm) return '';
  if (examId) {
    const direct = appState.waDispatched?.[(examId || 'EX') + '|' + norm];
    if (direct) return direct;
  }
  const suffix = '|' + norm;
  let latest = '';
  Object.entries(appState.waDispatched || {}).forEach(([k, v]) => {
    if (k.endsWith(suffix) && v && v > latest) latest = v;
  });
  return latest;
}

function normalizeArabicDigits(raw: string): string {
  return String(raw || '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

/**
 * Bulk parent WhatsApp phone importer:
 * Supports hyphenated/spaced international numbers (e.g. "أحمد خالد - +963-944-123456"), CSV, tabs, pipes & Arabic digits.
 */
export function importParentPhonesBulk(rawText: string): { updated: number; skipped: number } {
  const lines = normalizeArabicDigits(rawText).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let updated = 0;
  let skipped = 0;
  lines.forEach((line) => {
    const phoneMatch = line.match(/(\+?\d[\d\s\-]{6,20}\d)\s*$/);
    if (!phoneMatch) {
      skipped++;
      return;
    }
    const rawPhone = phoneMatch[1];
    const phone = rawPhone.replace(/[^\d+]/g, '');
    const namePart = line.slice(0, phoneMatch.index).replace(/[\s,،|\t\-:：]+$/g, '').trim();
    const norm = normAr(namePart);
    if (!norm || phone.length < 7) {
      skipped++;
      return;
    }
    const existing = appState.studentProfiles[norm] || {};
    appState.studentProfiles[norm] = { ...existing, parentPhone: phone };
    updated++;
  });
  if (updated > 0) saveStudentProfilesOnly();
  return { updated, skipped };
}

export function pinDefaultAwardArch(archId: AwardArchId): void {
  try {
    localStorage.setItem(DEFAULT_AWARD_ARCH_KEY, archId);
  } catch (_) {}
  appState.settings.defaultCertL1 = archId;
  appState.settings.defaultCertL2 = archId;
  appState.settings.defaultCertL3 = archId;
  saveSettingsOnly();
  toast('📌 تم اعتماد هذا القالب كافتراضي لجميع الشهادات الجديدة ✓', 'ok');
}

export function getPinnedDefaultAwardArch(): AwardArchId | '' {
  try {
    return (localStorage.getItem(DEFAULT_AWARD_ARCH_KEY) || '') as AwardArchId | '';
  } catch (_) {
    return '';
  }
}

export function buildCompactStudentMetaHtml(phone?: string, sentStamp?: string): string {
  const chips: string[] = [];
  if (phone) chips.push('<span class="meta-pill-soft">واتساب ✓</span>');
  if (sentStamp) chips.push('<span class="meta-pill-soft">أُرسل ' + esc(sentStamp.slice(0, 10)) + '</span>');
  return chips.length ? '<div class="meta-row" style="margin-top:4px;gap:4px;">' + chips.join('') + '</div>' : '';
}

const WORKSPACE_PREF_KEY = 'tawhid_workspace_prefs_v1';

export interface WorkspacePrefs {
  lastResultsView?: 'papers' | 'classes' | 'analytics' | 'lms';
  lastResultsMode?: 'cards' | 'table' | 'timeline';
  lastReportTab?: string;
}

export function loadWorkspacePrefs(): WorkspacePrefs {
  try {
    const raw = localStorage.getItem(WORKSPACE_PREF_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as WorkspacePrefs) : {};
  } catch (_) {
    return {};
  }
}

export function saveWorkspacePrefs(patch: Partial<WorkspacePrefs>): void {
  try {
    const cur = loadWorkspacePrefs();
    localStorage.setItem(WORKSPACE_PREF_KEY, JSON.stringify({ ...cur, ...patch }));
  } catch (_) {}
}

export function formatSyncFreshnessAr(isoStr: string, offline: boolean): string {
  if (offline) return '✈️ أوفلاين (بيانات محلية)';
  if (!isoStr) return '🕒 بانتظار أول مزامنة';
  const ts = Date.parse(isoStr);
  if (!Number.isFinite(ts)) return '🕒 محدّث محلياً';
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 45) return '🟢 محدّث الآن';
  const mins = Math.round(diffSec / 60);
  if (mins < 60) return '🕒 آخر تحديث: منذ ' + mins + ' د';
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return '🕒 آخر تحديث: منذ ' + hrs + ' س';
  return '🕒 آخر تحديث: ' + new Date(ts).toLocaleDateString('ar-SY');
}
