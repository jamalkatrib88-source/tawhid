import { appState, saveExamsCache, saveResultsCache } from './state';
import { getRecentErrors } from './error-log';
import { getStorageUsageSummary } from './storage-idb';
import { listLocalBackupSnapshots, runBackupIntegritySelfTest, saveLocalBackupSnapshot } from './backup-vault';
import { listDeadLetterMutations } from './cloud-adapter';
import { isSuspiciousLegacyResult } from '../analytics/student-directory';

export interface DataIntegrityReport {
  healthy: boolean;
  examsCount: number;
  duplicateExamIds: number;
  resultsCount: number;
  duplicateSubmissionIds: number;
  invalidScoresCount: number;
  orphanedResultsCount: number;
  suspiciousLegacyResults: number;
  pendingSyncMutations: number;
  dlqCount: number;
  localSnapshotsCount: number;
  backupSelfTestOk: boolean;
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

  const seenSubIds = new Set<string>();
  let duplicateSubmissionIds = 0;
  let invalidScoresCount = 0;
  let orphanedResultsCount = 0;
  (appState.results || []).forEach((r) => {
    const sid = String(r?.submissionId || '').trim();
    if (sid) {
      if (seenSubIds.has(sid)) duplicateSubmissionIds++;
      else seenSubIds.add(sid);
    }
    const sc = Number(r?.score);
    const tot = Number(r?.totalPoints);
    const pct = Number(r?.percentage);
    if (!Number.isFinite(sc) || !Number.isFinite(tot) || !Number.isFinite(pct) || sc < 0 || tot <= 0 || pct < 0 || pct > 100) {
      invalidScoresCount++;
    }
    if (seenExamIds.size > 0 && r?.examId && !seenExamIds.has(String(r.examId))) {
      orphanedResultsCount++;
    }
  });

  const suspiciousLegacyResults = (appState.results || []).filter((r) => isSuspiciousLegacyResult(r)).length;
  const pendingSyncMutations = (appState.offlineQueue || []).length;
  const [snaps, storage, dlq, selfTest] = await Promise.all([
    listLocalBackupSnapshots(),
    getStorageUsageSummary(),
    listDeadLetterMutations(),
    runBackupIntegritySelfTest()
  ]);
  const dlqCount = dlq.length;
  const recentErrorsCount = getRecentErrors().length;

  const notes: string[] = [];
  if (duplicateExamIds > 0) notes.push('تم رصد ' + duplicateExamIds + ' معرف اختبار مكرر.');
  if (duplicateSubmissionIds > 0) notes.push('تم رصد ' + duplicateSubmissionIds + ' ورقة طالب مكررة.');
  if (invalidScoresCount > 0) notes.push('تم رصد ' + invalidScoresCount + ' سجل بدرجة أو نسبة غير قياسية.');
  if (orphanedResultsCount > 0) notes.push('يوجد ' + orphanedResultsCount + ' نتيجة مرتبطة باختبار محذوف أو غير محمّل.');
  if (suspiciousLegacyResults > 0) notes.push('يوجد ' + suspiciousLegacyResults + ' سجل قديم غير مكتمل (معزول تلقائياً عن كشف العلامات).');
  if (pendingSyncMutations > 0) notes.push('توجد ' + pendingSyncMutations + ' عملية بانتظار المزامنة السحابية.');
  if (dlqCount > 0) notes.push('يوجد ' + dlqCount + ' عملية متعثرة محفوظة بأمان في الحجر المحلي (DLQ) ويمكن إعادة محاولتها.');
  if (!selfTest.ok) notes.push('فشل الاختبار الذاتي المعزول لخزنة النسخ الاحتياطي.');
  if (!snaps.length) notes.push('يُنصح بحفظ نقطة أمان محلية في خزنة النسخ الاحتياطي.');
  if (!notes.length) notes.push('جميع السجلات المحلية واختبار الخزنة الذاتي متّسقة وسليمة ✓');

  return {
    healthy: duplicateExamIds === 0 && duplicateSubmissionIds === 0 && dlqCount === 0 && selfTest.ok && recentErrorsCount === 0,
    examsCount: (appState.exams || []).length,
    duplicateExamIds,
    resultsCount: (appState.results || []).length,
    duplicateSubmissionIds,
    invalidScoresCount,
    orphanedResultsCount,
    suspiciousLegacyResults,
    pendingSyncMutations,
    dlqCount,
    localSnapshotsCount: snaps.length,
    backupSelfTestOk: selfTest.ok,
    recentErrorsCount,
    storageSummary: 'IndexedDB: ' + storage.idbEstKB + ' KB (' + storage.idbKeys + ' سجل) • دائم: ' + (storage.persisted ? 'نعم' : 'تلقائي'),
    notes
  };
}

export async function safeDeduplicateLocalRecords(): Promise<{ removedExams: number; removedResults: number }> {
  await saveLocalBackupSnapshot('أمان تلقائي قبل إزالة التكرارات');
  const seenEx = new Set<string>();
  const cleanEx = (appState.exams || []).filter((e) => {
    const id = String(e?.examId || '').trim();
    if (!id) return true;
    if (seenEx.has(id)) return false;
    seenEx.add(id);
    return true;
  });
  const removedExams = (appState.exams || []).length - cleanEx.length;
  if (removedExams > 0) {
    appState.exams = cleanEx;
    saveExamsCache();
  }

  const seenSub = new Set<string>();
  const cleanRes = (appState.results || []).filter((r) => {
    const id = String(r?.submissionId || '').trim();
    if (!id) return true;
    if (seenSub.has(id)) return false;
    seenSub.add(id);
    return true;
  });
  const removedResults = (appState.results || []).length - cleanRes.length;
  if (removedResults > 0) {
    appState.results = cleanRes;
    saveResultsCache();
  }
  return { removedExams, removedResults };
}
