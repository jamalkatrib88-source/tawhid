import { appState, saveAttendanceOnly } from '../core/state';
import { triggerBlobDownload, toast } from '../core/native-bridge';
import type { PosterSlide, Question } from '../core/types';

export function recordMeritPoint(rosterId: string, studentName: string, delta = 1): void {
  const today = new Date().toISOString().slice(0, 10);
  let rec = appState.attendance.find((a) => a.date === today && a.rosterId === rosterId);
  if (!rec) {
    rec = { date: today, rosterId, present: [], merits: {} };
    appState.attendance.unshift(rec);
  }
  if (!rec.present.includes(studentName)) rec.present.push(studentName);
  rec.merits[studentName] = (rec.merits[studentName] || 0) + delta;
  saveAttendanceOnly();
  toast('تم رصد +' + delta + ' نقطة تميّز للطالب ' + studentName);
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
