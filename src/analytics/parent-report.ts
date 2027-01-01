import { appState, DEFAULTS, $, esc, getActiveLevelMeta, normAr, resolveGradeLabel, saveWaDispatchedOnly } from '../core/state';
import { copyText, setBusy, shareBase64File, sharePlainText, toast } from '../core/native-bridge';
import { roundRect } from '../studio/renderer';
import { utf8ToBase64 } from '../core/crypto-qr';
import { buildCumulativeDirectory } from './student-directory';
import { computeStudentStabilityIndex } from './psychometrics';
import { computeRequiredNextExamScore } from './smart-insights';
import { formatDualDate } from '../awards/certificate-engine';
import type { StudentResult } from '../core/types';

function makeBtn(label: string, cls: string, fn: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ' + cls;
  b.textContent = label;
  b.onclick = fn;
  return b;
}

export function cleanWhatsAppPhone(rawPhone?: string): string {
  const digits = String(rawPhone || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d+]/g, '');
  if (!digits) return '';
  let d = digits.replace(/^\+/, '').replace(/^00/, '');
  if (/^09\d{8}$/.test(d)) d = '963' + d.slice(1);
  return d.length >= 9 ? d : '';
}

export function buildDetailedParentMessage(r: StudentResult): string {
  const norm = normAr(r.studentName);
  const prof = appState.studentProfiles[norm];
  const isF = prof?.gender === 'f';
  const greeting = prof?.parentName
    ? 'السلام عليكم ورحمة الله وبركاته، الأخ الكريم ' + prof.parentName
    : 'السلام عليكم ورحمة الله وبركاته';
  const stuWord = isF ? 'الطالبة' : 'الطالب';
  const wrongs = (Array.isArray(r.review) ? r.review : []).filter((it) => !it.isCorrect);

  let mistakesBlock = '';
  if (!wrongs.length) {
    mistakesBlock = isF
      ? '\n🌟 أداء متكامل بلا أي خطأ، بارك الله فيها ونفع بعلمها.'
      : '\n🌟 أداء متكامل بلا أي خطأ، بارك الله فيه ونفع بعلمه.';
  } else {
    const topW = wrongs.slice(0, 5);
    const linesW = topW.map((w, idx) => {
      const qTxt = String(w.text || '').trim().slice(0, 78);
      const sAns = String(w.studentAnswer || 'لم يُجب').trim().slice(0, 48);
      const cAns = String(w.correctAnswer || '').trim().slice(0, 58);
      const exp = w.explanation ? (' (' + String(w.explanation).trim().slice(0, 65) + ')') : '';
      return (idx + 1) + ') ' + qTxt + '\n   ❌ إجابة ' + stuWord + ': ' + sAns + (cAns ? ('\n   ✔️ الصحيح: ' + cAns + exp) : '');
    });
    mistakesBlock =
      '\n\n📌 *نقاط المراجعة المنزلية (' + wrongs.length + (wrongs.length > 5 ? ' — أبرز 5 أخطاء' : '') + '):*\n' +
      linesW.join('\n');
  }

  return (
    greeting +
    '\n*تقرير متابعة — ' + appState.settings.schoolName + '*' +
    '\n' + stuWord + ': *' + r.studentName + '*' +
    '\nالاختبار: ' + r.examTitle +
    '\nالنتيجة: *' + r.score + '/' + r.totalPoints + ' (' + r.percentage + '% — ' + (r.gradeLabel || '') + ')*' +
    mistakesBlock +
    '\n\nإشراف: ' + appState.settings.signature
  );
}

export function shareParentReport(r: StudentResult): void {
  const msg = buildDetailedParentMessage(r);
  const norm = normAr(r.studentName);
  const phone = cleanWhatsAppPhone(appState.studentProfiles[norm]?.parentPhone);
  const dispatchKey = (r.examId || 'EX') + '|' + norm;
  appState.waDispatched[dispatchKey] = new Date().toISOString().slice(0, 16).replace('T', ' ');
  saveWaDispatchedOnly();

  if (phone) {
    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(msg), '_blank', 'noopener,noreferrer');
    toast('✅ تم فتح محادثة ولي الأمر مباشرةً وتوثيق الإرسال.');
    return;
  }
  void sharePlainText('تقرير: ' + r.studentName, msg);
}

export async function shareStudentMistakesCard(r: StudentResult): Promise<void> {
  const wrongs = (Array.isArray(r.review) ? r.review : []).filter((it) => !it.isCorrect);
  if (!wrongs.length) {
    toast('🌟 هذا الطالب لم يخطئ في أي سؤال! يمكنك مشاركة بطاقة تكريمه.');
    return;
  }
  setBusy(true, 'جارٍ تصميم بطاقة مراجعة أخطاء الطالب (PNG)...');
  const cv = document.createElement('canvas');
  try {
    const shown = wrongs.slice(0, 6);
    const W = 1080;
    const rowH = 192;
    const H = Math.max(1150, 340 + shown.length * rowH + 110);
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    if (!ctx) { setBusy(false); return; }

    ctx.fillStyle = '#071124';
    ctx.fillRect(0, 0, W, H);
    const gr = ctx.createLinearGradient(0, 0, W, 270);
    gr.addColorStop(0, '#7F1D1D');
    gr.addColorStop(1, '#0F2942');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, 270);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FDE68A';
    ctx.font = '900 28px Cairo, sans-serif';
    ctx.fillText(appState.settings.schoolName + ' • خطة إتقان الأخطاء', W - 56, 76);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px Cairo, sans-serif';
    ctx.fillText(String(r.studentName || '').slice(0, 34), W - 56, 146);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '700 26px Cairo, sans-serif';
    ctx.fillText(
      String(r.examTitle || '').slice(0, 42) + ' • النتيجة: ' + r.score + '/' + r.totalPoints + ' (' + r.percentage + '%)',
      W - 56,
      204
    );

    let y = 304;
    shown.forEach((w, idx) => {
      roundRect(ctx, 48, y, W - 96, rowH - 18, 22);
      ctx.fillStyle = '#0F1C36';
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 196, 81, 0.42)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '900 26px Cairo, sans-serif';
      const qLine = (idx + 1) + '. ' + String(w.text || '').trim().slice(0, 62);
      ctx.fillText(qLine, W - 76, y + 48);

      ctx.fillStyle = '#FCA5A5';
      ctx.font = '800 23px Cairo, sans-serif';
      ctx.fillText('❌ إجابة الطالب: ' + String(w.studentAnswer || 'لم يُجب').slice(0, 56), W - 76, y + 96);

      ctx.fillStyle = '#6EE7B7';
      ctx.font = '900 24px Cairo, sans-serif';
      ctx.fillText('✔️ الإجابة الصحيحة: ' + String(w.correctAnswer || '—').slice(0, 56), W - 76, y + 142);

      y += rowH;
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5C451';
    ctx.font = '800 24px Cairo, sans-serif';
    ctx.fillText('إشراف وتوقيع: ' + appState.settings.signature + (wrongs.length > 6 ? (' • (+' + (wrongs.length - 6) + ' أخطاء إضافية)') : ''), W / 2, H - 46);

    const dataUrl = cv.toDataURL('image/png');
    setBusy(false);
    await shareBase64File(
      'أخطاء_' + String(r.studentName || 'طالب').replace(/\s+/g, '_') + '.png',
      (dataUrl.split(',')[1] || ''),
      'image/png',
      'خطة مراجعة: ' + r.studentName,
      '📌 خطة إتقان أخطاء ' + r.studentName + ' (' + r.examTitle + ')'
    );
  } finally {
    cv.width = 0; cv.height = 0;
    setBusy(false);
  }
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines: number
): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

export async function shareParentVisualReport(r: StudentResult): Promise<void> {
  setBusy(true, 'جارٍ تصميم بطاقة تقرير الأخطاء المصوّر لولي الأمر...');
  try {
    const W = 1080, H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d')!;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0B1F3A');
    bg.addColorStop(0.27, '#12305A');
    bg.addColorStop(0.271, '#F8FAFC');
    bg.addColorStop(1, '#EFF4F9');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    ctx.fillStyle = '#F5C451';
    ctx.font = '800 30px Cairo, sans-serif';
    ctx.fillText(appState.settings.schoolName || DEFAULTS.schoolName, W / 2, 74);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px Cairo, sans-serif';
    ctx.fillText('بطاقة متابعة الأداء والأخطاء لولي الأمر', W / 2, 138);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 26px Cairo, sans-serif';
    ctx.fillText('الاختبار: ' + String(r.examTitle || '').slice(0, 48), W / 2, 194);

    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 56, 236, W - 112, 224, 28);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();

    const pct = Number(r.percentage) || 0;
    const badgeCol = pct >= 85 ? '#059669' : pct >= 60 ? '#2563EB' : '#DC2626';

    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748B';
    ctx.font = '700 24px Cairo, sans-serif';
    ctx.fillText('الطالب:', W - 96, 294);
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 40px Cairo, sans-serif';
    ctx.fillText(String(r.studentName || '').slice(0, 32), W - 96, 352);

    ctx.fillStyle = '#475569';
    ctx.font = '700 24px Cairo, sans-serif';
    const mm = Math.floor((Number(r.timeSpentSec) || 0) / 60);
    const ss = (Number(r.timeSpentSec) || 0) % 60;
    ctx.fillText(
      'التقدير: ' + resolveGradeLabel(pct, r.gradeLabel) + '  •  الزمن: ' + mm + 'د ' + ss + 'ث',
      W - 96,
      412
    );

    ctx.fillStyle = badgeCol;
    roundRect(ctx, 88, 274, 230, 148, 22);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 54px Cairo, sans-serif';
    ctx.fillText(pct + '%', 203, 344);
    ctx.font = '800 26px Cairo, sans-serif';
    ctx.fillText(r.score + ' / ' + r.totalPoints, 203, 392);

    const wrongs = (Array.isArray(r.review) ? r.review : []).filter((it) => !it.isCorrect);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0B1F3A';
    ctx.font = '900 32px Cairo, sans-serif';
    ctx.fillText(
      wrongs.length
        ? 'أهم نقاط المراجعة المنزلية (' + Math.min(3, wrongs.length) + ' من ' + wrongs.length + ' أخطاء):'
        : 'تقرير الإتقان الكامل:',
      W - 64,
      526
    );

    let y = 556;
    if (!wrongs.length) {
      ctx.fillStyle = '#ECFDF5';
      roundRect(ctx, 56, y, W - 112, 240, 24);
      ctx.fill();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#065F46';
      ctx.font = '900 40px Cairo, sans-serif';
      ctx.fillText('🌟 أداء متكامل بلا أي خطأ (100%)', W / 2, y + 106);
      ctx.font = '700 28px Cairo, sans-serif';
      ctx.fillText('بارك الله في اجتهاد الطالب واهتمام الأسرة الكريمة.', W / 2, y + 168);
    } else {
      wrongs.slice(0, 3).forEach((w, idx) => {
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, 56, y, W - 112, 198, 22);
        ctx.fill();
        ctx.strokeStyle = '#FECACA';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'right';
        ctx.fillStyle = '#0F172A';
        ctx.font = '800 25px Cairo, sans-serif';
        const qLines = wrapCanvasLines(ctx, idx + 1 + '. ' + String(w.text || ''), W - 170, 2);
        qLines.forEach((ln, li) => ctx.fillText(ln, W - 86, y + 44 + li * 34));

        ctx.fillStyle = '#DC2626';
        ctx.font = '700 22px Cairo, sans-serif';
        ctx.fillText('إجابة الطالب: ' + String(w.studentAnswer || 'لم يُجب').slice(0, 52), W - 86, y + 126);

        ctx.fillStyle = '#059669';
        ctx.font = '800 23px Cairo, sans-serif';
        ctx.fillText('الإجابة الصحيحة: ' + String(w.correctAnswer || '—').slice(0, 52), W - 86, y + 168);

        y += 218;
      });
    }

    ctx.fillStyle = '#0B1F3A';
    roundRect(ctx, 56, H - 120, W - 112, 74, 18);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F5C451';
    ctx.font = '800 24px Cairo, sans-serif';
    ctx.fillText('إشراف المعلم: ' + (appState.settings.signature || DEFAULTS.signature), W - 86, H - 74);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 22px Cairo, sans-serif';
    ctx.fillText(new Date().toLocaleDateString('ar-SY'), 86, H - 74);

    const dataUrl = cv.toDataURL('image/png');
    cv.width = 0; cv.height = 0;
    setBusy(false);
    await shareBase64File(
      'تقرير_' + String(r.studentName || 'طالب').slice(0, 18).replace(/\s+/g, '_') + '.png',
      (dataUrl.split(',')[1] || ''),
      'image/png',
      'تقرير متابعة: ' + r.studentName,
      'بطاقة متابعة الأداء والأخطاء — ' + r.studentName
    );
  } catch (_) {
    setBusy(false);
    toast('تعذّر إنشاء بطاقة التقرير المصوّر.');
  }
}

export function openCustomWhatsAppReportModal(list: StudentResult[]): void {
  if (!list.length) {
    toast('لا توجد نتائج في التصفية الحالية.');
    return;
  }
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = 'تخصيص تقرير واتساب للنتائج';
  b.innerHTML = '';

  const ranked = list
    .slice()
    .sort((a, b2) => b2.percentage - a.percentage || (a.timeSpentSec || 9999) - (b2.timeSpentSec || 9999));
  const passMark = Number(appState.settings.defaultPassMark || 60);

  const scopeWrap = document.createElement('div');
  scopeWrap.className = 'field';
  scopeWrap.innerHTML = '<label>من يشملهم التقرير؟</label>';
  const scopeSel = document.createElement('select');
  scopeSel.className = 'select';
  scopeSel.innerHTML =
    '<option value="all">جميع الطلاب (' + ranked.length + ')</option>' +
    '<option value="top3">الأوائل فقط (أفضل 3)</option>' +
    '<option value="top5">لوحة الشرف (أفضل 5)</option>' +
    '<option value="top10">أفضل 10 طلاب</option>' +
    '<option value="passing">الناجحون فقط (' + passMark + '%+)</option>';
  scopeWrap.appendChild(scopeSel);

  const mkToggle = (lbl: string, def: boolean) => {
    const row = document.createElement('div');
    row.className = 'toggle-row';
    const inp = document.createElement('input');
    inp.type = 'checkbox';
    inp.checked = def;
    row.innerHTML = '<div><span class="t-lbl">' + lbl + '</span></div>';
    const sw = document.createElement('label');
    sw.className = 'switch';
    sw.append(inp, Object.assign(document.createElement('span'), { className: 'slider' }));
    row.appendChild(sw);
    return { row, inp };
  };
  const tScore = mkToggle('إظهار الدرجة (مثال: 9/10)', true);
  const tPct = mkToggle('إظهار النسبة المئوية (%)', true);
  const tLv = mkToggle('إظهار اسم المستوى', false);
  const tSign = mkToggle('إظهار توقيع المعلم في الخاتمة', true);
  const tPrivacyLow = mkToggle('🔒 إخفاء الدرجات الأقل من النجاح (حماية الخصوصية بالمجموعة)', false);
  const tFirstOnly = mkToggle('🔒 إظهار الاسم الأول واسم الأب فقط (بدون الكنية)', false);

  const previewTa = document.createElement('textarea');
  previewTa.className = 'textarea';
  previewTa.style.cssText = 'min-height:150px;margin:10px 0;font-size:0.82rem;';

  const rebuildText = () => {
    const sc = scopeSel.value;
    const sub =
      sc === 'top3'
        ? ranked.slice(0, 3)
        : sc === 'top5'
          ? ranked.slice(0, 5)
          : sc === 'top10'
            ? ranked.slice(0, 10)
            : sc === 'passing'
              ? ranked.filter((r) => (Number(r.percentage) || 0) >= passMark)
              : ranked.slice(0, 50);
    const metas = getActiveLevelMeta();
    const lvName = (id?: string) => metas.find((m) => m.id === id)?.label || '';
    const exId = $<HTMLSelectElement>('res-exam-sel')?.value || '';
    const exObj = appState.exams.find((e) => e.examId === exId);
    const headerTitle = exObj ? 'نتائج: ' + exObj.title : 'ملخص النتائج';
    const lines = [
      '*' + appState.settings.schoolName + '* — ' + headerTitle,
      'عدد الطلاب: ' + sub.length,
      '━━━━━━━━━━━━'
    ];
    sub.forEach((r, i) => {
      const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : i + 1 + '. ';
      const parts: string[] = [];
      const hideLow = tPrivacyLow.inp.checked && (Number(r.percentage) || 0) < passMark;
      if (!hideLow) {
        if (tScore.inp.checked) parts.push(r.score + '/' + r.totalPoints);
        if (tPct.inp.checked) parts.push('(' + r.percentage + '%)');
      } else {
        parts.push('(تقرير خاص لولي الأمر)');
      }
      if (tLv.inp.checked && r.levelId) parts.push('[' + lvName(r.levelId) + ']');
      const dispNm = tFirstOnly.inp.checked ? String(r.studentName || '').trim().split(/\s+/).slice(0, 2).join(' ') : r.studentName;
      lines.push(medal + '*' + dispNm + '*' + (parts.length ? ': ' + parts.join(' ') : ''));
    });
    if (tSign.inp.checked) lines.push('━━━━━━━━━━━━', 'إشراف: ' + appState.settings.signature);
    previewTa.value = lines.join('\n');
  };

  scopeSel.onchange = rebuildText;
  [tScore.inp, tPct.inp, tLv.inp, tSign.inp, tPrivacyLow.inp, tFirstOnly.inp].forEach((c) => {
    c.onchange = rebuildText;
  });
  rebuildText();

  const actRow = document.createElement('div');
  actRow.className = 'btn-row';
  actRow.append(
    makeBtn('مشاركة عبر واتساب 📲', 'btn-success btn-sm', () => {
      $('modal-sheet')?.classList.add('hidden');
      void sharePlainText('نتائج ' + appState.settings.schoolName, previewTa.value);
    }),
    makeBtn('نسخ التقرير 📋', 'btn-outline btn-sm', () =>
      void copyText(previewTa.value, 'تم نسخ التقرير المخصّص.')
    )
  );
  b.append(scopeWrap, tScore.row, tPct.row, tLv.row, tSign.row, tPrivacyLow.row, tFirstOnly.row, previewTa, actRow);
  $('modal-sheet')?.classList.remove('hidden');
}

export function openWhatsAppDispatchQueue(list: StudentResult[]): void {
  if (!list.length) {
    toast('لا توجد نتائج في التصفية الحالية.');
    return;
  }
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '📲 مساعد الإرسال الجماعي لأولياء الأمور (' + list.length + ')';

  const draw = () => {
    b.innerHTML = '';
    const sentCount = list.filter((r) => Boolean(appState.waDispatched[(r.examId || 'EX') + '|' + normAr(r.studentName)])).length;
    const summary = document.createElement('div');
    summary.className = 'alert ' + (sentCount === list.length ? 'alert-ok' : 'alert-warn');
    summary.innerHTML = 'تم الإرسال لـ <strong>' + sentCount + ' من ' + list.length + '</strong> ولي أمر (' + Math.round((sentCount / list.length) * 100) + '%) — اضغط «إرسال» لكل طالب وسيتم توثيقه تلقائياً.';
    b.appendChild(summary);

    const nextPending = list.find((r) => !appState.waDispatched[(r.examId || 'EX') + '|' + normAr(r.studentName)]);
    if (nextPending) {
      const topBtn = makeBtn('🚀 إرسال للتالي مباشرة: ' + nextPending.studentName, 'btn-success btn-block btn-sm', () => {
        shareParentReport(nextPending);
        draw();
      });
      topBtn.style.marginBottom = '10px';
      b.appendChild(topBtn);
    }

    list.forEach((r, idx) => {
      const norm = normAr(r.studentName);
      const dk = (r.examId || 'EX') + '|' + norm;
      const sentAt = appState.waDispatched[dk];
      const phone = cleanWhatsAppPhone(appState.studentProfiles[norm]?.parentPhone);
      const wrongsCnt = (Array.isArray(r.review) ? r.review : []).filter((it) => !it.isCorrect).length;

      const card = document.createElement('div');
      card.className = 'q-card';
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;">' +
        '<strong style="font-size:0.84rem;">' + (idx + 1) + '. ' + esc(r.studentName) + '</strong>' +
        '<span class="badge ' + (sentAt ? 'b-ok' : 'b-warn') + '">' + (sentAt ? 'تم الإرسال ✓' : 'لم يُرسل') + '</span></div>' +
        '<div class="muted" style="font-size:0.74rem;margin-bottom:7px;">' + r.score + '/' + r.totalPoints + ' (' + r.percentage + '%) • الأخطاء: ' + wrongsCnt + (phone ? ' • 📱 رقم مسجّل' : ' • بدون رقم مباشر') + '</div>';

      const br = document.createElement('div');
      br.className = 'btn-row';
      br.append(
        makeBtn(phone ? 'واتساب مباشر 📲' : 'مشاركة التقرير 📲', sentAt ? 'btn-outline btn-xs' : 'btn-success btn-xs', () => {
          shareParentReport(r);
          draw();
        }),
        makeBtn('🔗 رابط المتابعة', 'btn-primary btn-xs', () => {
          appState.waDispatched[dk] = new Date().toISOString().slice(0, 10);
          saveWaDispatchedOnly();
          shareParentLongitudinalLink(r.studentName, 'share');
          draw();
        }),
        makeBtn('بطاقة الأخطاء PNG', 'btn-gold btn-xs', () => void shareStudentMistakesCard(r))
      );
      card.appendChild(br);
      b.appendChild(card);
    });
  };
  draw();
  $('modal-sheet')?.classList.remove('hidden');
}

/**
 * v98.0 Read-Only Longitudinal Parent Portal Link Builder:
 * Encodes ONLY this single student's summary, exam trajectory, attendance & stars
 * into a URL-safe compact snapshot token (?parent_card=...) opened by docs/index.html.
 * Zero access to admin keys, teacher settings, or any other student!
 */
export function buildParentLongitudinalPortalUrl(studentName: string): string {
  const norm = normAr(studentName);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const rankIdx = allDir.findIndex((x) => x.norm === norm);
  const entry = rankIdx >= 0 ? allDir[rankIdx] : null;
  const histDesc = (appState.results || []).filter((r) => normAr(r.studentName) === norm);
  const histChrono = histDesc.slice().reverse().slice(-8);

  let pres = 0, abs = 0, merits = 0;
  (appState.attendance || []).forEach((rec) => {
    if (rec.present?.some((x) => normAr(x) === norm)) pres++;
    if (rec.absent?.some((x) => normAr(x) === norm)) abs++;
    Object.entries(rec.merits || {}).forEach(([k, v]) => {
      if (normAr(k) === norm) merits += Number(v) || 0;
    });
  });

  const lvId = entry?.levelId || appState.levelOverrides[norm] || 'L2';
  const lvLabel = getActiveLevelMeta().find((m) => m.id === lvId)?.label || lvId;
  const avg = entry?.avgPct ?? (histChrono.length ? Math.round(histChrono.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / histChrono.length) : 0);
  const prof = appState.studentProfiles[norm] || {};
  const pctsAll = histDesc.map((r) => Number(r.percentage) || 0);
  const sim = computeRequiredNextExamScore(pctsAll, Number(appState.settings.defaultPassMark || 60));
  const stab = computeStudentStabilityIndex(studentName, appState.results);
  const byPct = histDesc.slice().sort((a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0));
  const bestEx = byPct[0];
  const focusEx = byPct.length >= 2 ? byPct[byPct.length - 1] : null;

  const payload = {
    v: 2,
    sc: String(appState.settings.schoolName || DEFAULTS.schoolName).slice(0, 40),
    sg: String(appState.settings.signature || DEFAULTS.signature).slice(0, 36),
    dt: formatDualDate().slice(0, 44),
    nm: String(studentName || '').slice(0, 42),
    lv: String(lvLabel).slice(0, 32),
    av: avg,
    gr: resolveGradeLabel(avg).slice(0, 24),
    rk: rankIdx >= 0 ? (rankIdx + 1) : 0,
    ts: allDir.length,
    pr: pres,
    ab: abs,
    mr: merits,
    st: String(stab.labelAr || '').slice(0, 30),
    gl: String(sim.summaryAr || '').replace(/<[^>]+>/g, '').slice(0, 84),
    bs: bestEx ? (String(bestEx.examTitle || '').slice(0, 24) + ' (' + Math.round(Number(bestEx.percentage) || 0) + '%)') : '',
    ws: focusEx ? (String(focusEx.examTitle || '').slice(0, 24) + ' (' + Math.round(Number(focusEx.percentage) || 0) + '%)') : '',
    nt: String(prof.note || '').slice(0, 120),
    ex: histChrono.map((r) => [
      String(r.examTitle || 'اختبار').slice(0, 34),
      Number(r.score) || 0,
      Number(r.totalPoints) || 10,
      Math.round(Number(r.percentage) || 0)
    ])
  };

  const b64Url = utf8ToBase64(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  let base = String(appState.settings.portalUrl || DEFAULTS.portalUrl).trim();
  if (!base.endsWith('/')) base += '/';
  return base + '?parent_card=' + b64Url;
}

export function shareParentLongitudinalLink(studentName: string, mode: 'share' | 'copy' = 'share'): void {
  const url = buildParentLongitudinalPortalUrl(studentName);
  if (mode === 'copy') {
    void copyText(url, '✅ تم نسخ رابط متابعة ولي الأمر (مقروء فقط لهذا الطالب).');
    return;
  }
  const norm = normAr(studentName);
  const prof = appState.studentProfiles[norm];
  const phone = cleanWhatsAppPhone(prof?.parentPhone);
  const greet = prof?.parentName ? ('السلام عليكم ' + prof.parentName + ' الكريم،') : 'السلام عليكم ولي أمر الطالب الكريم،';
  const msg =
    greet + '\n' +
    'نضع بين أيديكم رابط المتابعة التراكمية الحية لابنكم/ابنتكم *' + studentName + '* في *' + (appState.settings.schoolName || DEFAULTS.schoolName) + '* (يعرض المسار عبر الاختبارات والحضور ونجوم التميّز):\n\n' +
    url + '\n\n' +
    'إشراف: ' + (appState.settings.signature || DEFAULTS.signature);

  if (phone) {
    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(msg), '_blank', 'noopener,noreferrer');
    toast('✅ تم فتح واتساب ولي الأمر مع رابط المتابعة الطولية!', 'ok');
  } else {
    void sharePlainText('رابط متابعة الطالب: ' + studentName, msg);
  }
}
