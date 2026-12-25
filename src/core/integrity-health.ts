import { appState } from './state';
import { getRecentErrors } from './error-log';
import { getStorageUsageSummary } from './storage-idb';
import { listLocalBackupSnapshots } from './backup-vault';
import { isSuspiciousLegacyResult } from '../analytics/student-directory';

export interface DataIntegrityReport {
  healthy: boolean;
  examsCount: number;
  duplicateExamIds: number;
  resultsCount: number;
  suspiciousLegacyResults: number;
  pendingSyncMutations: number;
  localSnapshotsCount: number;
  recentErrorsCount: number;
  storageSummary: string;
  notes: string[];
}

export async function runDataIntegrityHealthAudit(): Promise<DataIntegrityReport> {
  const seenExamIds = new Set<string>();
  let duplicateExamIds = 0;
  (appState.exams || []).forEach((ex) => {
    const id = String(ex?.examId || '').trim();
    if (!id) return;
    if (seenExamIds.has(id)) duplicateExamIds++;
    else seenExamIds.add(id);
  });

  const suspiciousLegacyResults = (appState.results || []).filter((r) => isSuspiciousLegacyResult(r)).length;
  const pendingSyncMutations = (appState.offlineQueue || []).length;
  const [snaps, storage] = await Promise.all([listLocalBackupSnapshots(), getStorageUsageSummary()]);
  const recentErrorsCount = getRecentErrors().length;

  const notes: string[] = [];
  if (duplicateExamIds > 0) notes.push('تم رصد ' + duplicateExamIds + ' معرف اختبار مكرر.');
  if (suspiciousLegacyResults > 0) notes.push('يوجد ' + suspiciousLegacyResults + ' سجل قديم غير مكتمل (معزول تلقائياً عن كشف العلامات).');
  if (pendingSyncMutations > 0) notes.push('توجد ' + pendingSyncMutations + ' عملية بانتظار المزامنة السحابية.');
  if (!snaps.length) notes.push('يُنصح بحفظ نقطة أمان محلية في خزنة النسخ الاحتياطي.');
  if (!notes.length) notes.push('جميع السجلات المحلية متّسقة وسليمة 100%.');

  return {
    healthy: duplicateExamIds === 0 && recentErrorsCount === 0,
    examsCount: (appState.exams || []).length,
    duplicateExamIds,
    resultsCount: (appState.results || []).length,
    suspiciousLegacyResults,
    pendingSyncMutations,
    localSnapshotsCount: snaps.length,
    recentErrorsCount,
    storageSummary: 'IndexedDB: ' + storage.idbEstKB + ' KB (' + storage.idbKeys + ' سجل)',
    notes
  };
}
