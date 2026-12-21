import { appState, DEFAULTS, $, getActiveLevelMeta, resolveGradeLabel } from '../core/state';
import { copyText, setBusy, shareBase64File, sharePlainText, toast } from '../core/native-bridge';
import { roundRect } from '../studio/renderer';
import type { StudentResult } from '../core/types';

function makeBtn(label: string, cls: string, fn: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ' + cls;
  b.textContent = label;
  b.onclick = fn;
  return b;
}

export function shareParentReport(r: StudentResult): void {
  const wrongs = (Array.isArray(r.review) ? r.review : []).filter((it) => !it.isCorrect);
  const note = wrongs.length
    ? '\nنقطة للمراجعة المنزلية: ' + String(wrongs[0].text || '').slice(0, 70)
    : '\nأداء متكامل بلا أي خطأ، بارك الله فيه.';
  const msg =
    'السلام عليكم ورحمة الله وبركاته\n*تقرير متابعة — ' +
    appState.settings.schoolName +
    '*\nالطالب: *' +
    r.studentName +
    '*\nالاختبار: ' +
    r.examTitle +
    '\nالنتيجة: *' +
    r.score +
    '/' +
    r.totalPoints +
    ' (' +
    r.percentage +
    '% — ' +
    (r.gradeLabel || '') +
    ')*' +
    note +
    '\n\nإشراف: ' +
    appState.settings.signature;
  void sharePlainText('تقرير: ' + r.studentName, msg);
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
    setBusy(false);
    await shareBase64File(
      'تقرير_' + String(r.studentName || 'طالب').slice(0, 18).replace(/\s+/g, '_') + '.png',
      dataUrl.split(',')[1],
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
      if (tScore.inp.checked) parts.push(r.score + '/' + r.totalPoints);
      if (tPct.inp.checked) parts.push('(' + r.percentage + '%)');
      if (tLv.inp.checked && r.levelId) parts.push('[' + lvName(r.levelId) + ']');
      lines.push(medal + '*' + r.studentName + '*' + (parts.length ? ': ' + parts.join(' ') : ''));
    });
    if (tSign.inp.checked) lines.push('━━━━━━━━━━━━', 'إشراف: ' + appState.settings.signature);
    previewTa.value = lines.join('\n');
  };

  scopeSel.onchange = rebuildText;
  [tScore.inp, tPct.inp, tLv.inp, tSign.inp].forEach((c) => {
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
  b.append(scopeWrap, tScore.row, tPct.row, tLv.row, tSign.row, previewTa, actRow);
  $('modal-sheet')?.classList.remove('hidden');
}
