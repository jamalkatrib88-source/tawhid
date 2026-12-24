import { appState, esc, getActiveLevelMeta, resolveGradeLabel } from '../core/state';
import type { Question, StudentResult } from '../core/types';
import { triggerBlobDownload, toast } from '../core/native-bridge';

export type ExamPaperStyle = 'royal_official' | 'modern_exec' | 'kids_friendly' | 'bubble_omr';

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

function formatExamDualDate(): string {
  const now = new Date();
  const g = now.toLocaleDateString('ar-SY', { year: 'numeric', month: '2-digit', day: '2-digit' });
  try {
    const h = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { year: 'numeric', month: 'long', day: 'numeric' }).format(now);
    return g + ' م  •  ' + h;
  } catch (_) {
    return g;
  }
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
    toast('لا توجد أسئلة للطباعة.', 'warn');
    return;
  }
  const formA = questions;
  const formB = shuffleCopy(questions);
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
  const totalPts = questions.reduce((s, q) => s + (Number(q.points) || 1), 0);
  const dateStr = formatExamDualDate();
  const schoolLogo = appState.settings.schoolLogoDataUrl
    ? '<img class="emblem" src="' + appState.settings.schoolLogoDataUrl + '" alt="" />'
    : '<div class="emblem-fallback">✦</div>';

  const renderOmrSheet = (label: string, qs: Question[], withAnswers: boolean) => {
    const rows = qs.map((q, idx) => {
      const bubbles = (q.type === 'mcq' || q.type === 'tf')
        ? (q.options || []).map((_, k) =>
            '<span class="bub' + (withAnswers && k === q.correctIndex ? ' filled' : '') + '">' + (letters[k] || String(k + 1)) + '</span>'
          ).join('')
        : '<span class="omr-txt-hint">إجابة مكتوبة على ورقة الأسئلة</span>';
      return '<div class="omr-row"><span class="omr-num">' + (idx + 1) + '</span><div class="omr-bubs">' + bubbles + '</div></div>';
    }).join('');
    return (
      '<section class="sheet omr-sheet">' +
      '<div class="bismillah">بسم الله الرحمن الرحيم</div>' +
      '<header class="ex-hdr">' + schoolLogo +
      '<div class="hdr-mid"><h1>' + esc(appState.settings.schoolName) + ' — ورقة التظليل والإجابة (OMR)</h1>' +
      '<p><strong>' + esc(title) + '</strong> • ' + esc(label) + '</p></div>' +
      '<div class="grade-box"><small>الدرجة</small><strong>..... / ' + totalPts + '</strong></div></header>' +
      '<div class="st-grid"><div>اسم الطالب الثلاثي: .............................................</div><div>الشعبة / المستوى: ......................</div></div>' +
      '<div class="omr-note">ظلّل الدائرة الصحيحة بالكامل بقلم غامق لكل سؤال:</div>' +
      '<div class="omr-grid">' + rows + '</div>' +
      '<footer class="ex-ft"><span>التاريخ: ' + esc(dateStr) + '</span><span>إشراف المعلم: ' + esc(appState.settings.signature) + '</span></footer>' +
      '</section>'
    );
  };

  const renderForm = (label: string, qs: Question[], withAnswers: boolean) => {
    const qItems = qs.map((q, idx) => {
      let bodyHtml = '';
      if (q.type === 'mcq' || q.type === 'tf') {
        bodyHtml =
          '<div class="opts">' +
          (q.options || []).map((o, k) =>
            '<span class="opt' + (withAnswers && k === q.correctIndex ? ' ans' : '') + '">' +
            '<span class="circ">' + (letters[k] || String(k + 1)) + '</span> ' + esc(o) +
            '</span>'
          ).join('') +
          '</div>';
      } else if (q.type === 'short') {
        bodyHtml = withAnswers
          ? ''
          : '<div class="blank-line">الإجابة: ................................................................................................</div>' +
            '<div class="blank-line">........................................................................................................</div>';
      } else if (q.type === 'order') {
        const shown = withAnswers ? (q.items || []) : shuffleCopy(q.items || []);
        bodyHtml =
          '<div class="opts">' +
          shown.map((it, k) => '<span class="opt"><span class="sq">' + (withAnswers ? (k + 1) : '&nbsp;') + '</span> ' + esc(it) + '</span>').join('') +
          '</div>';
      } else if (q.type === 'match') {
        const rights = withAnswers ? (q.pairs || []).map((p) => p.right) : shuffleCopy((q.pairs || []).map((p) => p.right));
        bodyHtml =
          '<div class="match-grid">' +
          (q.pairs || []).map((p, k) =>
            '<div class="m-row"><span><strong>' + (k + 1) + '.</strong> ' + esc(p.left) + '</span><span class="m-arr">⇄</span><span><strong>' + (letters[k] || String(k + 1)) + '.</strong> ' + esc(rights[k] || '') + '</span></div>'
          ).join('') +
          '</div>';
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
        ? '<div class="key">✓ الإجابة المعتمدة: ' + esc(keyTxt) + (q.explanation ? (' — <em>' + esc(q.explanation) + '</em>') : '') + '</div>'
        : '';

      return (
        '<li class="q-item">' +
        '<div class="q-top"><span class="q-num">' + (idx + 1) + '</span><div class="qt">' + esc(q.text) + '</div><span class="q-pts">' + (Number(q.points) || 1) + ' د</span></div>' +
        bodyHtml + ansLine +
        '</li>'
      );
    }).join('');

    const formSheet =
      '<section class="sheet st-' + paperStyle + '">' +
      '<div class="bismillah">بسم الله الرحمن الرحيم</div>' +
      '<header class="ex-hdr">' + schoolLogo +
      '<div class="hdr-mid">' +
      '<h1>' + esc(appState.settings.schoolName) + '</h1>' +
      '<div class="ex-sub">' + esc(title) + ' — <span class="badge-lbl">' + esc(label) + '</span></div>' +
      '<div class="ex-meta-line">المادة: <strong>' + esc(subject || 'عام') + '</strong> • الزمن: <strong>' + durationMin + ' دقيقة</strong> • الأسئلة: <strong>' + qs.length + '</strong> • التاريخ: ' + esc(dateStr) + '</div>' +
      '</div>' +
      '<div class="grade-box"><small>الدرجة</small><strong>' + (withAnswers ? (totalPts + ' / ' + totalPts) : ('..... / ' + totalPts)) + '</strong></div>' +
      '</header>' +
      (!withAnswers
        ? '<div class="st-grid"><div>اسم الطالب الثلاثي: .............................................</div><div>المستوى / الشعبة: ......................</div></div>'
        : '<div class="teacher-banner">🔑 نموذج الإجابة الرسمي والتعليل العلمي — خاص بالمعلم</div>') +
      '<ol class="q-list' + (paperStyle === 'modern_exec' ? ' two-col' : '') + '">' + qItems + '</ol>' +
      '<footer class="ex-ft"><span>مع أطيب الأمنيات بالتوفيق والنجاح والتفوّق</span><span>توقيع المعلم: <strong>' + esc(appState.settings.signature) + '</strong></span></footer>' +
      '</section>';

    return paperStyle === 'bubble_omr' && !withAnswers
      ? formSheet + renderOmrSheet(label, qs, false)
      : formSheet;
  };

  const sheets =
    mode === 'student'
      ? renderForm('ورقة الطالب — نموذج (أ)', formA, false)
      : mode === 'teacher'
        ? renderForm('نموذج الإجابة الرسمي للمعلم', formA, true)
        : renderForm('نموذج (أ)', formA, false) +
          renderForm('نموذج (ب) — أسئلة مخلوطة', formB, false) +
          renderForm('نموذج الإجابة الرسمي للمعلم', formA, true);

  const fontSizeBase = paperStyle === 'kids_friendly' ? '16px' : (paperStyle === 'modern_exec' ? '13px' : '14px');
  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(title) + ' — طباعة A4 احترافية</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Cairo:wght@600;700;800;900&display=swap" rel="stylesheet"/>' +
    '<style>' +
    '@page{size:A4;margin:10mm;}*{box-sizing:border-box;}' +
    'body{font-family:Cairo,Tahoma,sans-serif;font-size:' + fontSizeBase + ';color:#111827;background:#F1F5F9;margin:0;padding:12px;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}' +
    '.pbar{position:sticky;top:0;z-index:20;background:#1E293B;color:#fff;padding:10px 14px;border-radius:12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;}' +
    '.pbar button{padding:8px 18px;border:none;border-radius:10px;background:#D97706;color:#fff;font-family:inherit;font-weight:900;cursor:pointer;}' +
    '.sheet{background:#FFFFFF;page-break-after:always;border:2px solid #9A430B;border-radius:14px;padding:16px 20px;margin:0 auto 18px;max-width:820px;box-shadow:0 8px 26px rgba(0,0,0,0.08);}' +
    '.sheet.st-kids_friendly{border-color:#059669;border-width:3px;border-radius:22px;}' +
    '.bismillah{text-align:center;font-family:Amiri,serif;font-size:16px;font-weight:700;color:#6B310B;margin-bottom:6px;}' +
    '.ex-hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:2.5px solid #B45309;padding-bottom:10px;margin-bottom:10px;}' +
    '.emblem{width:54px;height:54px;border-radius:12px;object-fit:cover;border:1.5px solid #D97706;}' +
    '.emblem-fallback{width:54px;height:54px;border-radius:12px;background:#FEF3C7;color:#B45309;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;border:1.5px solid #D97706;}' +
    '.hdr-mid{flex:1;text-align:center;}h1{margin:0;font-size:19px;font-weight:900;color:#1F2937;}' +
    '.ex-sub{font-size:15px;font-weight:800;color:#9A430B;margin:3px 0;}.badge-lbl{background:#FEF3C7;padding:1px 9px;border-radius:999px;font-size:12px;}' +
    '.ex-meta-line{font-size:11.5px;color:#475569;margin-top:2px;}' +
    '.grade-box{min-width:86px;border:2px solid #0F172A;border-radius:10px;padding:5px 8px;text-align:center;background:#F8FAFC;}' +
    '.grade-box small{display:block;font-size:10px;font-weight:800;color:#475569;}.grade-box strong{font-size:14px;font-weight:900;direction:ltr;display:inline-block;}' +
    '.st-grid{display:grid;grid-template-columns:1.4fr 1fr;gap:10px;padding:8px 12px;border:1.5px dashed #CBD5E1;border-radius:10px;background:#FAF8F4;font-weight:800;font-size:13px;margin-bottom:12px;}' +
    '.teacher-banner{padding:7px 12px;border-radius:10px;background:#ECFDF5;border:1.5px solid #10B981;color:#065F46;font-weight:900;text-align:center;margin-bottom:12px;font-size:13px;}' +
    '.q-list{list-style:none;margin:0;padding:0;}.q-list.two-col{column-count:2;column-gap:16px;}' +
    '.q-item{break-inside:avoid;border:1px solid #E2E8F0;border-radius:11px;padding:9px 11px;margin-bottom:9px;background:#FFFFFF;}' +
    '.st-kids_friendly .q-item{border-width:2px;border-color:#A7F3D0;border-radius:16px;padding:12px 14px;margin-bottom:12px;}' +
    '.q-top{display:flex;align-items:flex-start;gap:8px;margin-bottom:6px;}' +
    '.q-num{width:24px;height:24px;border-radius:7px;background:#9A430B;color:#fff;font-size:12px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}' +
    '.st-kids_friendly .q-num{background:#059669;border-radius:50%;width:28px;height:28px;font-size:14px;}' +
    '.qt{flex:1;font-weight:800;line-height:1.5;}.q-pts{font-size:11px;font-weight:900;color:#64748B;background:#F1F5F9;padding:2px 7px;border-radius:999px;flex-shrink:0;}' +
    '.opts{display:flex;flex-wrap:wrap;gap:10px 16px;padding-right:30px;}' +
    '.opt{display:inline-flex;align-items:center;gap:6px;font-weight:700;}.opt.ans{color:#059669;font-weight:900;}' +
    '.circ{width:20px;height:20px;border-radius:50%;border:1.5px solid #64748B;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;flex-shrink:0;}' +
    '.opt.ans .circ{background:#059669;border-color:#059669;color:#fff;}' +
    '.sq{width:20px;height:20px;border-radius:4px;border:1.5px solid #64748B;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;}' +
    '.blank-line{margin-top:6px;padding-right:30px;color:#64748B;font-size:12.5px;}' +
    '.match-grid{padding-right:30px;display:flex;flex-direction:column;gap:4px;}.m-row{display:flex;gap:12px;align-items:center;}.m-arr{color:#B45309;font-weight:900;}' +
    '.key{margin-top:6px;padding:5px 10px;border-radius:8px;background:#ECFDF5;border-right:4px solid #059669;color:#065F46;font-size:12px;font-weight:800;}' +
    '.ex-ft{margin-top:12px;border-top:1.5px solid #CBD5E1;padding-top:8px;display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#334155;}' +
    '.omr-note{font-size:12.5px;font-weight:800;color:#475569;margin-bottom:10px;}.omr-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;}' +
    '.omr-row{display:flex;align-items:center;gap:10px;padding:6px 10px;border:1px solid #CBD5E1;border-radius:9px;}.omr-num{width:26px;font-weight:900;color:#0F172A;}' +
    '.omr-bubs{display:flex;gap:8px;}.bub{width:24px;height:24px;border-radius:50%;border:1.8px solid #334155;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;}' +
    '.bub.filled{background:#059669;border-color:#059669;color:#fff;}.omr-txt-hint{font-size:11px;color:#64748B;}' +
    '@media print{.pbar{display:none!important;}body{background:#fff;padding:0;}.sheet{box-shadow:none;margin:0;max-width:none;}}' +
    '</style></head><body>' +
    '<div class="pbar"><span>🖨️ ورقة اختبار مدرسة التوحيد الاحترافية A4</span><button type="button" onclick="window.print()">طباعة أو حفظ PDF الآن</button></div>' +
    sheets +
    '</body></html>';

  const suffix = mode === 'student' ? '_نسخة_الطالب' : mode === 'teacher' ? '_نموذج_المعلم' : '_كامل_A4';
  triggerBlobDownload(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    'ورقة_اختبار_' + title.slice(0, 22).replace(/\s+/g, '_') + suffix + '.html'
  );
  toast('✅ تم تصدير ورقة الاختبار A4 الاحترافية بنجاح!', 'ok');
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
