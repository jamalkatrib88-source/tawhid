import { appState } from './state';
import { getRecentErrors } from './error-log';
import { getOfflineStatusSnapshot } from './offline-manager';
import { listLocalBackupSnapshots } from './backup-vault';
import { countSuspiciousLegacyResults } from '../analytics/student-directory';
import { getStorageUsageSummary } from './storage-idb';

export interface DataIntegrityReport {
  checkedAtIso: string;
  healthy: boolean;
  examsCount: number;
  duplicateExamIds: number;
  resultsCount: number;
  suspiciousLegacyResults: number;
  outOfRangePercentages: number;
  pendingSyncMutations: number;
  localSnapshotsCount: number;
  recentErrorsCount: number;
  storageSummary: string;
  online: boolean;
  notes: string[];
}

/**
 * Pure non-destructive data integrity & operational health scanner.
 * Never exposes student PII, API keys, or passwords.
 */
export async function runDataIntegrityHealthAudit(): Promise<DataIntegrityReport> {
  const seenExamIds = new Set<string>();
  let duplicateExamIds = 0;
  (appState.exams || []).forEach((ex) => {
    const id = String(ex?.examId || '').trim();
    if (!id) return;
    if (seenExamIds.has(id)) duplicateExamIds++;
    else seenExamIds.add(id);
  });

  const results = appState.results || [];
  const suspiciousLegacyResults = countSuspiciousLegacyResults(results);
  let outOfRangePercentages = 0;
  results.forEach((r) => {
    const p = Number(r?.percentage);
    if (!Number.isFinite(p) || p < 0 || p > 100) outOfRangePercentages++;
  });

  const off = getOfflineStatusSnapshot();
  const snaps = await listLocalBackupSnapshots();
  const errs = getRecentErrors();
  let storageSummary = 'غير متاح';
  try {
    const su = await getStorageUsageSummary();
    storageSummary =
      'IndexedDB: ' + su.idbEstKB + ' KB (' + su.idbKeys + ' سجل) • احتياطي: ' + su.lsEstKB + ' KB' +
      (su.persisted ? ' • تخزين دائم ✓' : '');
  } catch (_) {
    storageSummary = 'غير متاح';
  }

  const notes: string[] = [];
  if (duplicateExamIds > 0) notes.push('تم رصد ' + duplicateExamIds + ' معرّف اختبار مكرر.');
  if (suspiciousLegacyResults > 0) notes.push('درع السجلات القديمة يعزل تلقائياً ' + suspiciousLegacyResults + ' صفاً تجريبياً عن الكشف التراكمي.');
  if (outOfRangePercentages > 0) notes.push('يوجد ' + outOfRangePercentages + ' نتيجة بنسبة مئوية خارج النطاق (0–100).');
  if (off.pendingCount > 0) notes.push('يوجد ' + off.pendingCount + ' عملية معلّقة بانتظار المزامنة.');
  if (!snaps.length) notes.push('لم تُحفظ نقطة أمان محلية بعد — يُنصح بإنشاء أول نقطة من خزنة النسخ.');
  if (!notes.length) notes.push('جميع الفحوص الهيكلية سليمة ومتّسقة 100% ✓');

  return {
    checkedAtIso: new Date().toISOString(),
    healthy: duplicateExamIds === 0 && outOfRangePercentages === 0 && errs.length === 0,
    examsCount: (appState.exams || []).length,
    duplicateExamIds,
    resultsCount: results.length,
    suspiciousLegacyResults,
    outOfRangePercentages,
    pendingSyncMutations: off.pendingCount,
    localSnapshotsCount: snaps.length,
    recentErrorsCount: errs.length,
    storageSummary,
    online: off.online,
    notes
  };
}
