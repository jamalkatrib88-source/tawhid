import { appState, esc } from '../core/state';
import type { Question } from '../core/types';
import { triggerBlobDownload, toast } from '../core/native-bridge';

function shuffleCopy<T>(arr: T[]): T[] {
  const c = arr.slice();
  for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  return c;
}

export function exportPrintablePaperExam(title: string, subject: string, durationMin: number, questions: Question[]): void {
  if (!questions.length) { toast('لا توجد أسئلة للطباعة.'); return; }
  const formA = questions;
  const formB = shuffleCopy(questions);

  const renderForm = (label: string, qs: Question[], withAnswers: boolean) =>
    '<section class="sheet"><header><h1>' + esc(appState.settings.schoolName) + ' — ' + esc(label) + '</h1>' +
    '<p><strong>' + esc(title) + '</strong> • المادة: ' + esc(subject || 'عام') + ' • المدة: ' + durationMin + ' دقيقة</p>' +
    (!withAnswers ? '<div class="st-meta">اسم الطالب: ........................................ &nbsp;&nbsp; الشعبة: ............ &nbsp;&nbsp; الدرجة: ..... / ' + qs.reduce((s, q) => s + q.points, 0) + '</div>' : '') +
    '</header><ol>' +
    qs.map((q) => {
      const optsHtml = (q.options || []).map((o, k) =>
        '<span class="opt' + (withAnswers && k === q.correctIndex ? ' ans' : '') + '">' + ['أ', 'ب', 'ج', 'د'][k] + ') ' + esc(o) + '</span>'
      ).join('');
      const ansLine = withAnswers
        ? '<div class="key">الإجابة المعتمدة: ' + esc(q.type === 'short' ? q.correctAnswer : (q.options[q.correctIndex] || '')) + (q.explanation ? (' — ' + esc(q.explanation)) : '') + '</div>'
        : '';
      return '<li><div class="qt">' + esc(q.text) + ' <small>(' + q.points + ' د)</small></div><div class="opts">' + optsHtml + '</div>' + ansLine + '</li>';
    }).join('') +
    '</ol><footer>إشراف المعلم: ' + esc(appState.settings.signature) + '</footer></section>';

  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(title) + '</title>' +
    '<style>@page{size:A4;margin:14mm;}body{font-family:Cairo,Tahoma,sans-serif;color:#111;margin:0;padding:12px;}' +
    '.sheet{page-break-after:always;border:1.5px solid #222;border-radius:10px;padding:18px 20px;margin-bottom:20px;}' +
    'header{border-bottom:2px solid #0B1F3A;padding-bottom:8px;margin-bottom:14px;text-align:center;}h1{margin:0 0 4px;font-size:20px;}' +
    '.st-meta{margin-top:10px;font-size:13px;font-weight:700;text-align:right;}ol{padding-right:20px;}li{margin-bottom:12px;break-inside:avoid;}' +
    '.qt{font-weight:800;margin-bottom:5px;}.opts{display:flex;flex-wrap:wrap;gap:14px;font-size:13px;}.ans{color:#059669;font-weight:900;text-decoration:underline;}' +
    '.key{margin-top:4px;font-size:12px;color:#059669;font-weight:700;}footer{margin-top:16px;border-top:1px solid #ccc;padding-top:6px;text-align:left;font-weight:700;font-size:12px;}' +
    '</style></head><body>' +
    renderForm('نموذج (أ)', formA, false) +
    renderForm('نموذج (ب) — أسئلة مخلوطة', formB, false) +
    renderForm('نموذج الإجابة الرسمي للمعلم', formA, true) +
    '</body></html>';

  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'ورقة_اختبار_' + title.slice(0, 24).replace(/\s+/g, '_') + '.html');
  toast('تم تصدير ورقة الطباعة A4 (نموذج أ + نموذج ب + نموذج الإجابة للمعلم).');
}
