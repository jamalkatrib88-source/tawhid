import { formatDualDate } from '../awards/certificate-engine';
import { appState, esc, getActiveLevelMeta, resolveGradeLabel } from '../core/state';
import type { Question, StudentResult } from '../core/types';
import { triggerBlobDownload, toast } from '../core/native-bridge';

function secureRandIndex(maxExclusive: number): number {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] % maxExclusive;
    }
  } catch (_) {}
  return Math.floor(Math.random() * maxExclusive);
}

function shuffleCopy<T>(arr: T[]): T[] {
  const c = arr.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = secureRandIndex(i + 1);
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

export type ExamPaperStyle = 'royal_official' | 'modern_exec' | 'kids_friendly' | 'bubble_omr' | 'two_up_compact';

function renderOmrSheet(title: string, qs: Question[]): string {
  const letters = ['أ', 'ب', 'ج', 'د'];
  return (
    '<section class="sheet omr-sheet"><header><h1>ورقة التظليل الضوئي (OMR) — ' + esc(appState.settings.schoolName) + '</h1>' +
    '<p><strong>' + esc(title) + '</strong> • ظلّل الدائرة الصحيحة بالكامل بقلم غامق</p>' +
    '<div class="st-meta">الاسم الثلاثي: ........................................ &nbsp;&nbsp; الصف: ............ &nbsp;&nbsp; الدرجة: .....</div></header>' +
    '<div class="omr-grid">' +
    qs.map((_, idx) =>
      '<div class="omr-row"><span class="omr-num">' + (idx + 1) + '</span>' +
      letters.map((l) => '<span class="omr-bub">' + l + '</span>').join('') +
      '</div>'
    ).join('') +
    '</div></section>'
  );
}

export function exportPrintablePaperExam(
  title: string,
  subject: string,
  durationMin: number,
  questions: Question[],
  mode: 'both' | 'student' | 'teacher' = 'both',
  paperStyle: ExamPaperStyle = 'royal_official'
): void {
  if (!questions.length) {
    toast('لا توجد أسئلة للطباعة.');
    return;
  }
  const formA = questions;
  const formB = shuffleCopy(questions);
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];

  const styleCls = 'ps-' + paperStyle;
  const renderForm = (label: string, qs: Question[], withAnswers: boolean) =>
    '<section class="sheet ' + styleCls + '"><header>' +
    '<div style="text-align:center;font-weight:900;font-size:13px;margin-bottom:4px;">بسم الله الرحمن الرحيم</div>' +
    '<h1>' + esc(appState.settings.schoolName) + ' — ' + esc(label) + '</h1>' +
    '<p><strong>' + esc(title) + '</strong> • المادة: ' + esc(subject || 'عام') + ' • المدة: ' + durationMin + ' دقيقة • عدد الأسئلة: ' + qs.length + '</p>' +
    (!withAnswers
      ? '<div class="st-meta">اسم الطالب: ........................................ &nbsp;&nbsp; الشعبة: ............ &nbsp;&nbsp; الدرجة: ..... / ' + qs.reduce((s, q) => s + q.points, 0) + '</div>'
      : '') +
    '</header><ol>' +
    qs.map((q) => {
      let bodyHtml = '';
      if (q.type === 'mcq' || q.type === 'tf') {
        bodyHtml = '<div class="opts">' + (q.options || []).map((o, k) =>
          '<span class="opt' + (withAnswers && k === q.correctIndex ? ' ans' : '') + '">' + (letters[k] || String(k + 1)) + ') ' + esc(o) + '</span>'
        ).join('') + '</div>';
      } else if (q.type === 'short') {
        bodyHtml = withAnswers ? '' : '<div class="blank-line">الإجابة: ........................................................................</div>';
      } else if (q.type === 'order') {
        const shown = withAnswers ? (q.items || []) : shuffleCopy(q.items || []);
        bodyHtml = '<div class="opts">' + shown.map((it, k) => '<span class="opt">[' + (withAnswers ? (k + 1) : ' ') + '] ' + esc(it) + '</span>').join('') + '</div>';
      } else if (q.type === 'match') {
        const rights = withAnswers ? (q.pairs || []).map((p) => p.right) : shuffleCopy((q.pairs || []).map((p) => p.right));
        bodyHtml = '<div class="match-grid">' + (q.pairs || []).map((p, k) =>
          '<div>' + (k + 1) + '. ' + esc(p.left) + ' &nbsp;&nbsp; ⇄ &nbsp;&nbsp; ' + esc(rights[k] || '') + '</div>'
        ).join('') + '</div>';
      }

      const keyTxt =
        q.type === 'short'
          ? (q.correctAnswer || (q.acceptedAnswers || []).join(' / '))
          : q.type === 'order'
            ? (q.items || []).join(' ← ')
            : q.type === 'match'
              ? (q.pairs || []).map((p) => p.left + ' = ' + p.right).join(' | ')
              : (q.options[q.correctIndex] || '');

      const ansLine = withAnswers
        ? '<div class="key">الإجابة المعتمدة: ' + esc(keyTxt) + (q.explanation ? (' — ' + esc(q.explanation)) : '') + '</div>'
        : '';
      return '<li><div class="qt">' + esc(q.text) + ' <small>(' + q.points + ' د)</small></div>' + bodyHtml + ansLine + '</li>';
    }).join('') +
    '</ol><footer>إشراف المعلم: ' + esc(appState.settings.signature) + '</footer></section>';

  const sheets =
    paperStyle === 'two_up_compact' && mode !== 'teacher'
      ? '<div class="two-up-page">' +
          renderForm('النسخة 1 — ورقة الطالب', formA, false) +
          '<div class="cut-line">✂ ──────────────────── خط القص ──────────────────── ✂</div>' +
          renderForm('النسخة 2 — ورقة الطالب', formA, false) +
        '</div>' +
        (mode === 'both' ? renderForm('نموذج الإجابة الرسمي للمعلم', formA, true) : '')
      : mode === 'student'
        ? renderForm('ورقة الطالب — نموذج (أ)', formA, false)
        : mode === 'teacher'
          ? renderForm('نموذج الإجابة الرسمي للمعلم', formA, true)
          : renderForm('نموذج (أ)', formA, false) +
            renderForm('نموذج (ب) — أسئلة مخلوطة', formB, false) +
            renderForm('نموذج الإجابة الرسمي للمعلم', formA, true);

  const omrExtra = paperStyle === 'bubble_omr' ? renderOmrSheet(title, formA) : '';
  const styleExtraCss =
    '.ps-modern_exec ol{column-count:2;column-gap:22px;}' +
    '.ps-kids_friendly{font-size:17px!important;}.ps-kids_friendly li{border:2px solid #F59E0B;border-radius:14px;padding:12px;}' +
    '.omr-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;}' +
    '.omr-row{display:flex;align-items:center;gap:6px;padding:6px 8px;border:1px solid #CBD5E1;border-radius:8px;}' +
    '.omr-num{font-weight:900;min-width:22px;}' +
    '.omr-bub{width:22px;height:22px;border-radius:50%;border:1.5px solid #0F172A;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;}' +
    '.two-up-page{page-break-after:always;display:flex;flex-direction:column;gap:8px;}' +
    '.two-up-page .sheet{page-break-after:auto!important;margin-bottom:0!important;padding:10px 14px!important;font-size:12px;}' +
    '.two-up-page h1{font-size:15px!important;}.two-up-page li{margin-bottom:6px!important;}' +
    '.cut-line{text-align:center;font-size:11px;color:#64748B;letter-spacing:1px;padding:2px 0;}';
  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(title) + '</title>' +
    '<style>@page{size:A4;margin:14mm;}body{font-family:Cairo,Tahoma,sans-serif;color:#111;margin:0;padding:12px;}' +
    '.sheet{page-break-after:always;border:1.5px solid #222;border-radius:10px;padding:18px 20px;margin-bottom:20px;}' +
    'header{border-bottom:2px solid #0B1F3A;padding-bottom:8px;margin-bottom:14px;text-align:center;}h1{margin:0 0 4px;font-size:20px;}' +
    '.st-meta{margin-top:10px;font-size:13px;font-weight:700;text-align:right;}ol{padding-right:20px;}li{margin-bottom:12px;break-inside:avoid;}' +
    '.qt{font-weight:800;margin-bottom:5px;}.opts{display:flex;flex-wrap:wrap;gap:14px;font-size:13px;}.ans{color:#059669;font-weight:900;text-decoration:underline;}' +
    '.blank-line{margin-top:6px;font-size:13px;color:#444;}.match-grid{font-size:13px;line-height:1.8;}' +
    '.key{margin-top:4px;font-size:12px;color:#059669;font-weight:700;}footer{margin-top:16px;border-top:1px solid #ccc;padding-top:6px;text-align:left;font-weight:700;font-size:12px;}' +
    '' + styleExtraCss + '</style></head><body>' +
    sheets +
    '' + omrExtra + '</body></html>';

  const suffix = mode === 'student' ? '_نسخة_الطالب' : mode === 'teacher' ? '_نموذج_المعلم' : '_كامل_A4';
  triggerBlobDownload(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    'ورقة_اختبار_' + title.slice(0, 22).replace(/\s+/g, '_') + suffix + '.html'
  );
  toast(
    mode === 'student'
      ? 'تم تصدير نسخة الطالب A4 (بدون حل).'
      : mode === 'teacher'
        ? 'تم تصدير نموذج الإجابة الرسمي للمعلم A4.'
        : 'تم تصدير ورقة الطباعة A4 (نموذج أ + نموذج ب + نموذج الإجابة للمعلم).'
  );
}


export function exportGradebookSheet(title: string, results: StudentResult[]): void {
  if (!results.length) {
    toast('لا توجد نتائج لتصدير كشف العلامات.');
    return;
  }
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const sorted = results.slice().sort((a, b) => (b.percentage - a.percentage) || ((a.timeSpentSec || 9999) - (b.timeSpentSec || 9999)));
  const n = sorted.length;
  const avg = Math.round(sorted.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / n);
  const passed = sorted.filter((r) => (Number(r.percentage) || 0) >= passMark).length;
  const passRate = Math.round((passed / n) * 100);
  const topPct = sorted[0]?.percentage || 0;
  const metas = getActiveLevelMeta();
  const lvLabel = (id?: string) => metas.find((m) => m.id === id)?.label || (id || '—');
  const today = new Date().toLocaleDateString('ar-SY', { year: 'numeric', month: 'long', day: 'numeric' });

  const rowsHtml = sorted.map((r, i) => {
    const pct = Number(r.percentage) || 0;
    const isPass = pct >= passMark;
    const mm = Math.floor((Number(r.timeSpentSec) || 0) / 60);
    const ss = (Number(r.timeSpentSec) || 0) % 60;
    const viol = Number(r.violations) || 0;
    return '<tr>' +
      '<td>' + (i + 1) + '</td>' +
      '<td class="nm">' + esc(r.studentName) + '</td>' +
      '<td>' + esc(lvLabel(r.levelId)) + '</td>' +
      '<td><strong>' + r.score + ' / ' + r.totalPoints + '</strong></td>' +
      '<td><strong>' + pct + '%</strong></td>' +
      '<td>' + esc(resolveGradeLabel(pct, r.gradeLabel)) + '</td>' +
      '<td>' + mm + 'د ' + ss + 'ث</td>' +
      '<td>' + (viol === 0 ? 'نزيه' : (viol + ' خروج')) + '</td>' +
      '<td class="' + (isPass ? 'ok' : 'bad') + '">' + (isPass ? 'ناجح' : 'متابعة') + '</td>' +
      '</tr>';
  }).join('');

  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>كشف علامات — ' + esc(title) + '</title>' +
    '<style>@page{size:A4;margin:12mm;}body{font-family:Cairo,Tahoma,sans-serif;color:#111;margin:0;padding:14px;background:#fff;}' +
    '.top-bar{display:flex;justify-content:space-between;align-items:center;border-bottom:2.5px solid #0B1F3A;padding-bottom:10px;margin-bottom:14px;}' +
    '.top-bar h1{margin:0;font-size:20px;color:#0B1F3A;}.top-bar p{margin:4px 0 0;font-size:13px;color:#475569;}' +
    '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;}' +
    '.kpi{border:1px solid #CBD5E1;border-radius:8px;padding:8px;text-align:center;background:#F8FAFC;}' +
    '.kpi b{display:block;font-size:18px;color:#0B1F3A;}.kpi span{font-size:11px;color:#64748B;}' +
    'table{width:100%;border-collapse:collapse;font-size:12px;}th,td{border:1px solid #CBD5E1;padding:6px 7px;text-align:center;}' +
    'th{background:#0B1F3A;color:#fff;font-weight:800;}td.nm{text-align:right;font-weight:800;}tr:nth-child(even){background:#F8FAFC;}' +
    '.ok{color:#059669;font-weight:900;}.bad{color:#DC2626;font-weight:900;}' +
    'footer{margin-top:18px;display:flex;justify-content:space-between;border-top:1.5px solid #CBD5E1;padding-top:10px;font-size:13px;font-weight:800;}' +
    '.no-print{margin-bottom:12px;text-align:center;}@media print{.no-print{display:none;}}' +
    '</style></head><body>' +
    '<div class="no-print"><button onclick="window.print()" style="padding:9px 22px;background:#0B1F3A;color:#fff;border:none;border-radius:8px;font-family:inherit;font-weight:800;cursor:pointer;">🖨️ طباعة كشف العلامات / حفظ PDF</button></div>' +
    '<div class="top-bar"><div><h1>' + esc(appState.settings.schoolName) + ' — كشف العلامات الرسمي</h1>' +
    '<p>الاختبار: <strong>' + esc(title) + '</strong> • التاريخ: ' + esc(today) + ' • درجة النجاح: ' + passMark + '%</p></div>' +
    '<div style="font-weight:900;color:#0B1F3A;">إصدار ٢٠٢٧</div></div>' +
    '<div class="kpis">' +
    '<div class="kpi"><b>' + n + '</b><span>عدد الطلاب</span></div>' +
    '<div class="kpi"><b>' + avg + '%</b><span>المتوسط العام</span></div>' +
    '<div class="kpi"><b>' + passRate + '%</b><span>نسبة النجاح (' + passed + '/' + n + ')</span></div>' +
    '<div class="kpi"><b>' + topPct + '%</b><span>أعلى نسبة</span></div>' +
    '</div>' +
    '<table><thead><tr><th>#</th><th>اسم الطالب</th><th>المستوى</th><th>الدرجة</th><th>النسبة</th><th>التقدير</th><th>الزمن</th><th>النزاهة</th><th>الحالة</th></tr></thead><tbody>' +
    rowsHtml +
    '</tbody></table>' +
    '<footer><span>توقيع المعلم: ' + esc(appState.settings.signature) + '</span><span>ختم المدرسة: ........................</span></footer>' +
    '</body></html>';

  triggerBlobDownload(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    'كشف_علامات_' + title.slice(0, 22).replace(/\s+/g, '_') + '_A4.html'
  );
  toast('تم تصدير كشف العلامات الصفّي الرسمي A4 بنجاح.');
}

/**
 * v106.0 Clean RTL Microsoft Word (.doc) Export (opens directly in MS Word / LibreOffice / Google Docs!)
 */
export function exportExamAsWordDoc(
  title: string,
  subject: string,
  durationMin: number,
  questions: Question[]
): void {
  if (!questions.length) { toast('لا توجد أسئلة لتصديرها إلى Word.'); return; }
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
  const totalPts = questions.reduce((s, q) => s + (Number(q.points) || 1), 0);
  const qRows = questions.map((q, i) => {
    let body = '';
    if (q.type === 'mcq' || q.type === 'tf') {
      body = '<p style="margin:4px 18px 8px;">' + (q.options || []).map((o, k) => (letters[k] || String(k + 1)) + ') ' + esc(o)).join(' &nbsp;&nbsp;&nbsp; ') + '</p>';
    } else if (q.type === 'order') {
      body = '<p style="margin:4px 18px 8px;">رتّب ما يلي: ' + (q.items || []).map((it) => '[ ' + esc(it) + ' ]').join(' — ') + '</p>';
    } else if (q.type === 'match') {
      body = '<p style="margin:4px 18px 8px;">' + (q.pairs || []).map((p, k) => (k + 1) + '. ' + esc(p.left) + ' ⇄ ..........').join('<br/>') + '</p>';
    } else {
      body = '<p style="margin:4px 18px 10px;">الإجابة: ...........................................................................</p>';
    }
    return '<div style="margin-bottom:10px;"><p style="margin:0;font-weight:bold;">' + (i + 1) + '. ' + esc(q.text) + ' <span style="font-weight:normal;color:#475569;">(' + (q.points || 1) + ' د)</span></p>' + body + '</div>';
  }).join('');

  const keyRows = questions.map((q, i) => {
    const ans = q.type === 'short' ? (q.correctAnswer || '—')
      : q.type === 'order' ? (q.items || []).join(' ← ')
      : q.type === 'match' ? (q.pairs || []).map((p) => p.left + ' = ' + p.right).join(' | ')
      : (q.options?.[q.correctIndex] || '—');
    return '<tr><td style="border:1px solid #94A3B8;padding:4px 8px;text-align:center;">' + (i + 1) + '</td><td style="border:1px solid #94A3B8;padding:4px 8px;">' + esc(ans) + '</td><td style="border:1px solid #94A3B8;padding:4px 8px;">' + esc(q.explanation || '—') + '</td></tr>';
  }).join('');

  const docHtml =
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title></head>' +
    '<body style="font-family:Arial,Tahoma,sans-serif;direction:rtl;text-align:right;color:#0F172A;line-height:1.6;">' +
    '<p style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 6px;">بسم الله الرحمن الرحيم</p>' +
    '<table style="width:100%;border-collapse:collapse;margin-bottom:14px;"><tr>' +
      '<td style="border:1px solid #334155;padding:6px 10px;"><strong>' + esc(appState.settings.schoolName) + '</strong><br/>المادة: ' + esc(subject || 'عام') + '</td>' +
      '<td style="border:1px solid #334155;padding:6px 10px;text-align:center;"><strong>' + esc(title) + '</strong><br/>المدة: ' + durationMin + ' دقيقة • الدرجة: ' + totalPts + '</td>' +
      '<td style="border:1px solid #334155;padding:6px 10px;">اسم الطالب: .........................<br/>التاريخ: ' + esc(formatDualDate()) + '</td>' +
    '</tr></table>' +
    qRows +
    '<br style="page-break-before:always;"/>' +
    '<h3 style="margin:0 0 8px;">🔑 مفتاح الإجابة للمعلم — ' + esc(title) + '</h3>' +
    '<table style="width:100%;border-collapse:collapse;font-size:11pt;"><thead><tr style="background:#F1F5F9;"><th style="border:1px solid #94A3B8;padding:5px;">#</th><th style="border:1px solid #94A3B8;padding:5px;">الإجابة الصحيحة</th><th style="border:1px solid #94A3B8;padding:5px;">التعليل</th></tr></thead><tbody>' + keyRows + '</tbody></table>' +
    '<p style="margin-top:16px;text-align:left;font-weight:bold;">إشراف: ' + esc(appState.settings.signature) + '</p></body></html>';

  triggerBlobDownload(new Blob(['\uFEFF' + docHtml], { type: 'application/msword;charset=utf-8' }), 'Tawhid_Exam_' + Date.now() + '.doc');
  toast('📘 تم تصدير الاختبار كملف Word (.doc) عربي RTL قابل للتعديل!', 'ok');
}

/**
 * v106.0 Annotated Post-Exam Study Booklet (Questions + Answers + Explanations + Source Quotes)
 */
export function exportAnnotatedStudyBooklet(
  title: string,
  subject: string,
  questions: Question[]
): void {
  if (!questions.length) { toast('لا توجد أسئلة لتصدير كتيّب المراجعة.'); return; }
  const cardsHtml = questions.map((q, i) => {
    const ans = q.type === 'short' ? (q.correctAnswer || '—')
      : q.type === 'order' ? (q.items || []).join(' ← ')
      : q.type === 'match' ? (q.pairs || []).map((p) => p.left + ' ⇄ ' + p.right).join(' • ')
      : (q.options?.[q.correctIndex] || '—');
    return '<div class="sb-q">' +
      '<div class="sb-qt">' + (i + 1) + '. ' + esc(q.text) + '</div>' +
      '<div class="sb-ans">✔️ الإجابة الصحيحة: ' + esc(ans) + '</div>' +
      (q.explanation ? '<div class="sb-exp">💡 الشرح التربوي: ' + esc(q.explanation) + '</div>' : '') +
      (q.sourceQuote ? '<div class="sb-src">📖 الدليل من الدرس: ' + esc(q.sourceQuote) + '</div>' : '') +
    '</div>';
  }).join('');

  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>كتيّب المراجعة المشروح — ' + esc(title) + '</title><style>' +
    '@page{size:A4 portrait;margin:12mm;}body{font-family:Cairo,Tahoma,sans-serif;background:#FBF6EE;color:#2A180B;margin:0;padding:18px;line-height:1.65;}' +
    '.sb-wrap{max-width:780px;margin:0 auto;background:#FFFFFF;border:1.5px solid #D97706;border-radius:18px;padding:22px;}' +
    '.sb-hd{background:linear-gradient(135deg,#8B3F0C,#C96A1B);color:#FFF;padding:16px;border-radius:14px;text-align:center;margin-bottom:16px;border-bottom:4px solid #16A34A;}' +
    '.sb-q{border:1px solid #E2D6C1;border-radius:12px;padding:12px 14px;margin-bottom:10px;page-break-inside:avoid;}' +
    '.sb-qt{font-weight:900;font-size:15px;margin-bottom:6px;}' +
    '.sb-ans{font-weight:800;color:#15803D;font-size:14px;margin-bottom:4px;}' +
    '.sb-exp{font-size:13px;color:#475569;margin-bottom:3px;}' +
    '.sb-src{font-size:12px;color:#92400E;background:#FFFBEB;padding:4px 8px;border-radius:8px;display:inline-block;margin-top:3px;}' +
    '.no-print{text-align:left;margin-bottom:10px;}@media print{.no-print{display:none!important;}body{background:#FFF;padding:0;}.sb-wrap{border:none;padding:0;}}' +
    '</style></head><body><div class="sb-wrap">' +
    '<div class="no-print"><button type="button" onclick="window.print()" style="padding:8px 16px;font-family:inherit;font-weight:900;background:#15803D;color:#fff;border:none;border-radius:10px;cursor:pointer;">🖨️ طباعة / حفظ PDF للطلاب</button></div>' +
    '<div class="sb-hd"><div style="font-size:13px;opacity:0.9;">' + esc(appState.settings.schoolName) + ' • ' + esc(subject || 'مراجعة') + '</div><h1 style="margin:4px 0 0;font-size:21px;">📖 كتيّب المراجعة المشروح: ' + esc(title) + '</h1></div>' +
    cardsHtml +
    '<div style="text-align:center;color:#7C5C3E;font-size:13px;font-weight:800;margin-top:14px;">إشراف: ' + esc(appState.settings.signature) + ' • ' + esc(formatDualDate()) + '</div>' +
    '</div></body></html>';

  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8;' }), 'كتيب_المراجعة_المشروح_' + Date.now() + '.html');
  toast('📖 تم تصدير كتيّب المراجعة المشروح (السؤال + الإجابة + التعليل + الدليل) للطلاب!', 'ok');
}
