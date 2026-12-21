import { appState, saveAttendanceOnly } from '../core/state';
import { sharePlainText, triggerBlobDownload, toast } from '../core/native-bridge';
import type { AttendanceRecord, PosterSlide, Question } from '../core/types';

export type AttendanceStatus = 'present' | 'absent' | 'late';

export function getOrCreateAttendance(dateStr: string, rosterId: string): AttendanceRecord {
  let rec = appState.attendance.find((a) => a.date === dateStr && a.rosterId === rosterId);
  if (!rec) {
    rec = { date: dateStr, rosterId, present: [], absent: [], late: [], merits: {} };
    appState.attendance.unshift(rec);
  }
  if (!Array.isArray(rec.present)) rec.present = [];
  if (!Array.isArray(rec.absent)) rec.absent = [];
  if (!Array.isArray(rec.late)) rec.late = [];
  if (!rec.merits || typeof rec.merits !== 'object') rec.merits = {};
  return rec;
}

export function getStudentAttendanceStatus(rec: AttendanceRecord, studentName: string): AttendanceStatus | '' {
  if (rec.present?.includes(studentName)) return 'present';
  if (rec.late?.includes(studentName)) return 'late';
  if (rec.absent?.includes(studentName)) return 'absent';
  return '';
}

export function setStudentAttendanceStatus(
  dateStr: string,
  rosterId: string,
  studentName: string,
  status: AttendanceStatus
): void {
  const rec = getOrCreateAttendance(dateStr, rosterId);
  rec.present = rec.present.filter((x) => x !== studentName);
  rec.absent = (rec.absent || []).filter((x) => x !== studentName);
  rec.late = (rec.late || []).filter((x) => x !== studentName);
  if (status === 'present') rec.present.push(studentName);
  else if (status === 'late') rec.late.push(studentName);
  else rec.absent.push(studentName);
  saveAttendanceOnly();
}

export function recordMeritPoint(rosterId: string, studentName: string, delta = 1, dateStr?: string): void {
  const d = dateStr || new Date().toISOString().slice(0, 10);
  const rec = getOrCreateAttendance(d, rosterId);
  if (!rec.present.includes(studentName) && !(rec.late || []).includes(studentName)) {
    rec.present.push(studentName);
  }
  rec.merits[studentName] = Math.max(0, (rec.merits[studentName] || 0) + delta);
  saveAttendanceOnly();
  toast((delta >= 0 ? 'تم رصد +' + delta : 'تم خصم ' + Math.abs(delta)) + ' نجمة تميّز للطالب ' + studentName);
}

export function shareAttendanceReportWhatsApp(dateStr: string, rosterName: string, rosterId: string, names: string[]): void {
  const rec = getOrCreateAttendance(dateStr, rosterId);
  const present = names.filter((n) => rec.present.includes(n));
  const late = names.filter((n) => (rec.late || []).includes(n));
  const absent = names.filter((n) => (rec.absent || []).includes(n));
  const stars = names
    .map((n) => ({ n, m: rec.merits[n] || 0 }))
    .filter((x) => x.m > 0)
    .sort((a, b) => b.m - a.m);

  const lines = [
    '*' + appState.settings.schoolName + '* — كشف الحضور والتميّز اليومي',
    'التاريخ: ' + dateStr + ' | الصف: ' + rosterName,
    '━━━━━━━━━━━━',
    '✅ الحضور: ' + present.length + ' | ⏰ المتأخرون: ' + late.length + ' | ❌ الغياب: ' + absent.length
  ];
  if (absent.length) {
    lines.push('', '*قائمة الغائبين:*');
    absent.forEach((n, i) => lines.push((i + 1) + '. ' + n));
  }
  if (stars.length) {
    lines.push('', '*⭐ نجوم التميّز السلوكي والمشاركة:*');
    stars.slice(0, 15).forEach((s) => lines.push('⭐ ' + s.n + ' (' + s.m + ')'));
  }
  lines.push('━━━━━━━━━━━━', 'إشراف: ' + appState.settings.signature);
  void sharePlainText('الحضور اليومي — ' + dateStr, lines.join('\n'));
}

export function exportAttendanceCsvFile(dateStr: string, rosterName: string, rosterId: string, names: string[]): void {
  const rec = getOrCreateAttendance(dateStr, rosterId);
  const rows = [['التاريخ', 'الصف', 'اسم الطالب', 'الحالة', 'نجوم التميّز'].join(',')];
  const labelMap: Record<string, string> = { present: 'حاضر', late: 'متأخر', absent: 'غائب', '': 'غير مرصود' };
  const safe = (v: unknown) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  names.forEach((n) => {
    const st = getStudentAttendanceStatus(rec, n);
    rows.push([dateStr, rosterName, n, labelMap[st], rec.merits[n] || 0].map(safe).join(','));
  });
  const csv = '\uFEFF' + rows.join('\n');
  triggerBlobDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'الحضور_' + dateStr + '.csv');
  toast('تم تصدير كشف الحضور والنجوم بصيغة Excel CSV.');
}

export function exportTawhidLessonBundle(title: string, subject: string, slides: PosterSlide[], questions: Question[]): void {
  const bundle = {
    format: 'TAWHID_BUNDLE_V1',
    exportedAt: new Date().toISOString(),
    school: appState.settings.schoolName,
    teacher: appState.settings.signature,
    title, subject, slides, questions
  };
  triggerBlobDownload(
    new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }),
    (title || 'lesson').slice(0, 26).replace(/\s+/g, '_') + '.tawhid.json'
  );
  toast('تم تصدير حزمة الدرس الكاملة (.tawhid.json) لمشاركتها مع المعلمين.');
}
