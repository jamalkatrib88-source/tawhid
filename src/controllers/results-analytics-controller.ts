import {
  appState, $, esc, getActiveLevelMeta, normAr,
  saveAttendanceOnly, saveLevelOverridesOnly, saveQueueOnly,
  saveResultsCache, saveRostersOnly, saveStudentProfilesOnly
} from '../core/state';
import { makeBtn } from '../core/architecture';
import { recordAppError } from '../core/error-log';
import { cloudPost } from '../core/cloud-adapter';
import { haptic, setBusy, toast } from '../core/native-bridge';
import { askConfirmAsync, askPrompt } from '../ui/dialogs';
import { normalizeQuestion } from '../ai/exam-generator';
import { roundRect } from '../studio/renderer';
import { cleanWhatsAppPhone, shareParentReport, shareParentVisualReport, shareStudentMistakesCard } from '../analytics/parent-report';
import { buildSkillsHeatmap, computePsychometrics, describePsychometricForTeacher, detectCollusionPairs } from '../analytics/psychometrics';
import { buildCumulativeDirectory, detectNearDuplicateStudents } from '../analytics/student-directory';
import { getOrCreateAttendance, getStudentAttendanceStatus, recordMeritPoint, setStudentAttendanceStatus, type AttendanceStatus } from '../lms/attendance';
import type { LevelId, StudentResult } from '../core/types';

export interface ResultsAnalyticsDeps {
  getFilteredResults: () => StudentResult[];
  renderAllData: () => void;
  syncAll: (showMsg: boolean) => Promise<void>;
  closeModal: (id: string) => void;
  openVisualJourneyCard: (studentName: string) => void;
  exportStudentTranscript8K: (studentName: string) => Promise<void>;
  openExamEditorStep2: () => void;
  renderQuestionsEditor: () => void;
  openBatchMergeModal: () => void;
}

let resDeps: ResultsAnalyticsDeps = {
  getFilteredResults: () => [],
  renderAllData: () => {},
  syncAll: async () => {},
  closeModal: () => {},
  openVisualJourneyCard: () => {},
  exportStudentTranscript8K: async () => {},
  openExamEditorStep2: () => {},
  renderQuestionsEditor: () => {},
  openBatchMergeModal: () => {}
};

export function bindResultsAnalyticsDeps(deps: ResultsAnalyticsDeps): void {
  resDeps = deps;
}

export function openPaperModal(r: StudentResult, errorsOnly = false): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  const filtered = resDeps.getFilteredResults();
  const curIdx = filtered.findIndex((x) => x.submissionId === r.submissionId);
  const allRev = Array.isArray(r.review) ? r.review : [];
  const wrongsCnt = allRev.filter((x) => !x.isCorrect).length;

  t.textContent = 'ورقة الطالب: ' + r.studentName + (curIdx !== -1 ? (' (' + (curIdx + 1) + '/' + filtered.length + ')') : '');
  b.innerHTML = '';

  // Sticky Top Navigation + Quick Actions Bar
  const navRow = document.createElement('div');
  navRow.className = 'btn-row';
  navRow.style.marginBottom = '8px';
  if (curIdx > 0) {
    navRow.appendChild(makeBtn('▶ الطالب السابق', 'btn-outline btn-xs', () => openPaperModal(filtered[curIdx - 1], errorsOnly)));
  }
  if (curIdx !== -1 && curIdx < filtered.length - 1) {
    navRow.appendChild(makeBtn('الطالب التالي ◀', 'btn-primary btn-xs', () => openPaperModal(filtered[curIdx + 1], errorsOnly)));
  }
  navRow.appendChild(
    makeBtn(errorsOnly ? 'عرض كل الأسئلة (' + allRev.length + ')' : 'الأخطاء فقط (' + wrongsCnt + ')', errorsOnly ? 'btn-gold btn-xs' : 'btn-outline btn-xs', () => openPaperModal(r, !errorsOnly))
  );
  navRow.appendChild(makeBtn('📌 بطاقة الأخطاء PNG', 'btn-gold btn-xs', () => void shareStudentMistakesCard(r)));
  navRow.appendChild(makeBtn('📲 واتساب ولي الأمر', 'btn-success btn-xs', () => shareParentReport(r)));
  b.appendChild(navRow);

  const summary = document.createElement('div');
  summary.className = 'alert ' + (r.percentage >= 60 ? 'alert-ok' : 'alert-bad');
  summary.textContent =
    'الدرجة: ' + r.score + '/' + r.totalPoints + ' (' + r.percentage + '%) • الأخطاء: ' + wrongsCnt + ' • تنبيهات الخروج: ' + (r.violations || 0);
  b.appendChild(summary);

  const itemsToDraw = allRev.map((it, idx) => ({ it, idx })).filter((x) => !errorsOnly || !x.it.isCorrect);
  if (!itemsToDraw.length) {
    const empty = document.createElement('div');
    empty.className = 'alert alert-ok';
    empty.textContent = '🌟 لا توجد أي أخطاء في هذه الورقة!';
    b.appendChild(empty);
  }

  itemsToDraw.forEach(({ it, idx }) => {
    const d = document.createElement('div'); d.className = 'q-card';
    const pp = Number(it.pointsPossible) || 1;
    const pe = it.pointsEarned !== undefined ? Number(it.pointsEarned) : (it.isCorrect ? pp : 0);
    const tSec = Number(it.timeSec) || 0;
    const timeBadge = tSec > 0
      ? '<span class="badge ' + (tSec <= 2 ? 'b-bad' : 'b-primary') + '" style="font-size:0.7rem;">⏱ ' + tSec + 'ث</span>'
      : '';

    d.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px;">' +
      '<div style="font-weight:900;">' + (idx + 1) + '. ' + esc(it.text) + '</div>' + timeBadge + '</div>' +
      '<div style="font-size:0.8rem;font-weight:800;color:' + (it.isCorrect ? 'var(--success)' : 'var(--danger)') + ';">إجابة الطالب: ' + esc(it.studentAnswer) + ' (' + pe + '/' + pp + ')</div>' +
      (!it.isCorrect && it.correctAnswer ? '<div class="muted" style="margin-top:3px;">الصحيح: ' + esc(it.correctAnswer) + '</div>' : '') +
      (it.teacherNote ? '<div class="muted" style="margin-top:3px;color:var(--accent);">📝 ملاحظة المعلم: ' + esc(it.teacherNote) + '</div>' : '');

    const ctrlRow = document.createElement('div');
    ctrlRow.className = 'btn-row';
    ctrlRow.style.marginTop = '8px';

    ctrlRow.appendChild(makeBtn(it.isCorrect ? 'تعديل إلى خطأ' : 'احتساب كصحيح', 'btn-outline btn-xs', async () => {
      const keepY = b.scrollTop;
      setBusy(true, 'جارٍ التعديل...');
      try {
        const res = await cloudPost({ action: 'regradeResult', submissionId: r.submissionId, questionIndex: idx, isCorrect: !it.isCorrect });
        Object.assign(r, { score: res.score, totalPoints: res.totalPoints, percentage: res.percentage, gradeLabel: res.gradeLabel, review: res.review });
        saveResultsCache(); resDeps.renderAllData(); openPaperModal(r, errorsOnly);
        b.scrollTop = keepY;
        toast('تم تحديث الدرجة ✓');
      } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
    }));

    // Partial credit button (0..pp step 0.5)
    ctrlRow.appendChild(makeBtn('درجة جزئية', 'btn-outline btn-xs', async () => {
      const raw = await askPrompt({
        title: 'درجة جزئية للسؤال #' + (idx + 1),
        message: 'أدخل الدرجة المستحقة من 0 إلى ' + pp + ' (مثال: 0.5 أو ' + (pp / 2) + '):',
        defaultValue: String(pe),
        inputType: 'text',
        okText: 'اعتماد الدرجة'
      });
      if (raw === null) return;
      const normRaw = raw.replace(/[٠-٩]/g, (ch) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)));
      const numPts = Math.max(0, Math.min(pp, Number(normRaw) || 0));
      setBusy(true, 'جارٍ حفظ الدرجة الجزئية...');
      try {
        const res = await cloudPost({
          action: 'regradeResult', submissionId: r.submissionId, questionIndex: idx,
          isCorrect: numPts >= pp * 0.5, pointsEarned: numPts
        });
        Object.assign(r, { score: res.score, totalPoints: res.totalPoints, percentage: res.percentage, gradeLabel: res.gradeLabel, review: res.review });
        saveResultsCache(); resDeps.renderAllData(); openPaperModal(r, errorsOnly);
        toast('تم حفظ الدرجة الجزئية (' + numPts + '/' + pp + ') ✓');
      } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
    }));

    // 1-Click Bulk Regrade across ALL students in this exam!
    if (!it.isCorrect && it.studentAnswer && it.studentAnswer !== 'لم يُجب') {
      ctrlRow.appendChild(makeBtn('⚡ اعتماد للجميع', 'btn-gold btn-xs', async () => {
        const ok = await askConfirmAsync(
          'اعتماد الإجابة لجميع طلاب الاختبار',
          'هل تريد اعتماد إجابة «' + it.studentAnswer + '» كإجابة صحيحة لجميع طلاب هذا الاختبار وتحديث علاماتهم في Google Sheets؟',
          'نعم، صحّح للجميع ⚡'
        );
        if (!ok) return;
        setBusy(true, 'جارٍ إعادة التصحيح الجماعي السريع...');
        try {
          const out = await cloudPost({
            action: 'bulkRegradeExam',
            examId: r.examId,
            questionText: it.text,
            newCorrectAnswer: it.studentAnswer
          }, 30000);
          toast('✅ تم تحديث أوراق ' + (Number(out.affectedCount) || 0) + ' طالب في السحابة — جارٍ المزامنة...');
          await resDeps.syncAll(true);
        } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
      }));
    }

    d.appendChild(ctrlRow);
    b.appendChild(d);
  });
  $('modal-sheet')?.classList.remove('hidden');
}

export function buildSparklineSvg(pctsDesc: number[]): string {
  const vals = pctsDesc.slice(0, 12).reverse();
  if (vals.length < 2) return '';
  const W = 320, H = 74, pad = 12;
  const pts = vals.map((v, i) => {
    const x = pad + (i / Math.max(1, vals.length - 1)) * (W - pad * 2);
    const y = H - pad - (Math.max(0, Math.min(100, v)) / 100) * (H - pad * 2);
    return x.toFixed(1) + ',' + y.toFixed(1);
  });
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:74px;background:var(--surface-2);border-radius:12px;margin-bottom:10px;border:1px solid var(--border);" aria-hidden="true">' +
    '<polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(' ') + '" />' +
    vals.map((v, i) => {
      const [cx, cy] = pts[i].split(',');
      return '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="' + (v >= 85 ? '#10B981' : v >= 60 ? '#38BDF8' : '#F43F5E') + '" />';
    }).join('') +
    '</svg>'
  );
}

export function openStudentProfile(studentName: string): void {
  const norm = normAr(studentName);
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm);
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = 'ملف الطالب الشامل: ' + studentName;
  b.innerHTML = '';

  const pcts = hist.map((r) => Number(r.percentage) || 0);
  const avg = hist.length ? Math.round(pcts.reduce((s, v) => s + v, 0) / hist.length) : 0;
  const best = hist.length ? Math.max(...pcts) : 0;
  const low = hist.length ? Math.min(...pcts) : 0;

  // Attendance & merits summary across all attendance records
  let presDays = 0, absDays = 0, meritPts = 0;
  appState.attendance.forEach((rec) => {
    if (rec.present?.some((x) => normAr(x) === norm)) presDays++;
    if (rec.absent?.some((x) => normAr(x) === norm)) absDays++;
    Object.entries(rec.merits || {}).forEach(([k, v]) => { if (normAr(k) === norm) meritPts += Number(v) || 0; });
  });

  const sumBox = document.createElement('div');
  sumBox.className = 'alert alert-ok';
  sumBox.innerHTML =
    'الاختبارات: <strong>' + hist.length + '</strong> • المعدل: <strong>' + avg + '%</strong> • الأعلى: ' + best + '% • الأدنى: ' + low + '%<br>' +
    'الحضور: <strong>' + presDays + '</strong> يوم • الغياب: ' + absDays + ' • نجوم التميّز: <strong>' + meritPts + ' ⭐</strong>';
  b.appendChild(sumBox);

  if (pcts.length >= 2) {
    const spDiv = document.createElement('div');
    spDiv.innerHTML = buildSparklineSvg(pcts);
    b.appendChild(spDiv);
  }

  // Editable Student Profile Meta Card (Gender + Parent Phone + Parent Name + Teacher Note)
  const prof = appState.studentProfiles[norm] || {};
  const metaCard = document.createElement('div');
  metaCard.className = 'q-card';
  metaCard.style.marginBottom = '10px';
  metaCard.innerHTML =
    '<div style="font-weight:900;font-size:0.82rem;margin-bottom:8px;color:var(--accent);">👤 بطاقة بيانات الطالب وولي الأمر</div>' +
    '<div class="grid-2">' +
    '<div class="field"><label>الجنس (لضبط صيغة الشهادات)</label><select id="sp-gender" class="select"><option value="m"' + (prof.gender !== 'f' ? ' selected' : '') + '>طالب (مذكر)</option><option value="f"' + (prof.gender === 'f' ? ' selected' : '') + '>طالبة (مؤنث)</option></select></div>' +
    '<div class="field"><label>رقم واتساب ولي الأمر</label><input id="sp-phone" class="input ltr" dir="ltr" inputmode="tel" type="text" placeholder="09xxxxxxxx أو +963..." value="' + esc(prof.parentPhone || '') + '" /></div>' +
    '</div>' +
    '<div class="grid-2">' +
    '<div class="field"><label>اسم ولي الأمر (للتحية)</label><input id="sp-pname" class="input" type="text" placeholder="مثال: أبو خالد" value="' + esc(prof.parentName || '') + '" /></div>' +
    '<div class="field"><label>ملاحظة تربوية للمعلم</label><input id="sp-note" class="input" type="text" placeholder="ملاحظة سرية..." value="' + esc(prof.note || '') + '" /></div>' +
    '</div>';
  const saveMetaRow = document.createElement('div');
  saveMetaRow.className = 'btn-row';
  saveMetaRow.appendChild(makeBtn('💾 حفظ بيانات الطالب', 'btn-primary btn-xs', () => {
    const g = ($<HTMLSelectElement>('sp-gender')?.value === 'f' ? 'f' : 'm') as 'm' | 'f';
    const ph = ($<HTMLInputElement>('sp-phone')?.value || '').trim();
    const pn = ($<HTMLInputElement>('sp-pname')?.value || '').trim();
    const nt = ($<HTMLInputElement>('sp-note')?.value || '').trim();
    appState.studentProfiles[norm] = { ...prof, gender: g, parentPhone: ph, parentName: pn, note: nt };
    saveStudentProfilesOnly();
    toast('✅ تم حفظ بيانات الطالب (' + (g === 'f' ? 'طالبة' : 'طالب') + (ph ? ' + رقم واتساب' : '') + ').');
  }));
  const cleanPh = cleanWhatsAppPhone(prof.parentPhone);
  if (cleanPh && hist.length) {
    saveMetaRow.appendChild(makeBtn('📲 واتساب مباشر لولي الأمر', 'btn-success btn-xs', () => shareParentReport(hist[0])));
  }
  metaCard.appendChild(saveMetaRow);
  b.appendChild(metaCard);

  const rowBtns = document.createElement('div'); rowBtns.className = 'btn-row'; rowBtns.style.marginBottom = '10px';
  rowBtns.append(
    makeBtn('مسار التطور', 'btn-gold btn-xs', () => { resDeps.closeModal('modal-sheet'); resDeps.openVisualJourneyCard(studentName); }),
    makeBtn('تعديل / دمج الاسم', 'btn-primary btn-xs', () => openRenameStudentModal(studentName)),
    makeBtn('🎯 تقوية من أخطائه', 'btn-danger btn-xs', () => { resDeps.closeModal('modal-sheet'); buildStudentPersonalRemedialExam(studentName); }),
    makeBtn('📜 المحصّلة 8K', 'btn-gold btn-xs', () => { resDeps.closeModal('modal-sheet'); void resDeps.exportStudentTranscript8K(studentName); }),
    makeBtn('+1 تميّز ⭐', 'btn-success btn-xs', () => { recordMeritPoint('general', studentName, 1); openStudentProfile(studentName); })
  );
  if (hist.length) {
    rowBtns.append(
      makeBtn('تقرير مصوّر لولي الأمر', 'btn-outline btn-xs', () => { resDeps.closeModal('modal-sheet'); void shareParentVisualReport(hist[0]); }),
      makeBtn('📌 بطاقة الأخطاء PNG', 'btn-outline btn-xs', () => { resDeps.closeModal('modal-sheet'); void shareStudentMistakesCard(hist[0]); })
    );
  }
  b.appendChild(rowBtns);

  if (!hist.length) {
    const emp = document.createElement('div'); emp.className = 'empty'; emp.textContent = 'لا توجد اختبارات مسجلة لهذا الطالب بعد.';
    b.appendChild(emp);
  } else {
    hist.forEach((h) => {
      const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
      row.innerHTML = '<span>' + esc(h.examTitle) + '</span><span class="badge b-primary">' + h.score + '/' + h.totalPoints + ' (' + h.percentage + '%)</span>';
      row.onclick = () => openPaperModal(h);
      b.appendChild(row);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

export function buildStudentPersonalRemedialExam(studentName: string): void {
  const norm = normAr(studentName);
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm);
  const seenQ = new Set<string>();
  const wrongs: Array<{ text: string; correctAnswer: string; explanation: string }> = [];
  hist.forEach((r) => {
    (Array.isArray(r.review) ? r.review : []).forEach((it) => {
      if (!it.isCorrect && it.text) {
        const k = normAr(it.text);
        if (!seenQ.has(k)) {
          seenQ.add(k);
          wrongs.push({ text: it.text, correctAnswer: it.correctAnswer || '', explanation: it.explanation || '' });
        }
      }
    });
  });
  if (!wrongs.length) { toast('🌟 هذا الطالب لا توجد لديه أخطاء مسجلة لبناء اختبار تقوية.'); return; }
  appState.isMultiLevel = false;
  appState.editingExamId = null;
  appState.draftQuestions = wrongs.slice(0, 15).map((w, i) => normalizeQuestion({
    type: 'short',
    text: w.text,
    correctAnswer: w.correctAnswer,
    explanation: w.explanation || 'سؤال تقوية مخصّص من أخطاء الطالب السابقة.',
    points: 1
  }, i, 'REM'));
  resDeps.openExamEditorStep2();
  const tit = $<HTMLInputElement>('ex-title');
  if (tit) tit.value = 'تقوية فردية: ' + studentName;
  const prac = $<HTMLInputElement>('ac-practice');
  if (prac) prac.checked = true;
  resDeps.renderQuestionsEditor();
  toast('🎯 تم بناء اختبار تقوية مخصّص من ' + appState.draftQuestions.length + ' سؤالاً أخطأ بها ' + studentName + '!');
}

export function openRenameStudentModal(oldName: string, suggestedTarget = ''): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  const allRows = buildCumulativeDirectory(appState.results, 'name', '');
  const curRow = allRows.find((r) => normAr(r.displayName) === normAr(oldName));
  const subCount = curRow ? curRow.submissions.length : 0;

  t.textContent = 'تعديل وتوحيد اسم الطالب في قاعدة البيانات';
  b.innerHTML =
    '<div class="alert alert-ok" style="margin-bottom:10px;">' +
    'الاسم الحالي: <strong>' + esc(oldName) + '</strong> (' + subCount + ' اختبار مسجّل)<br>' +
    '<span class="muted">عند التصحيح أو اختيار اسم موجود، ستندمج جميع اختبارات وعلامات الطالب تلقائياً في قاعدة البيانات السحابية والمحلية.</span>' +
    '</div>';

  const f1 = document.createElement('div'); f1.className = 'field';
  f1.innerHTML = '<label>الاسم الصحيح الجديد (تعديل الحرف الخطأ)</label>';
  const inp = document.createElement('input'); inp.className = 'input'; inp.type = 'text';
  inp.value = suggestedTarget || oldName;
  inp.placeholder = 'اكتب الاسم الصحيح كاملاً...';
  f1.appendChild(inp);

  const others = allRows.filter((r) => normAr(r.displayName) !== normAr(oldName));
  const f2 = document.createElement('div'); f2.className = 'field';
  f2.innerHTML = '<label>أو اختر اسماً موجوداً لدمج السجل معه مباشرة</label>';
  const sel = document.createElement('select'); sel.className = 'select';
  sel.innerHTML = '<option value="">— إبقاء ما كتبته أعلاه —</option>';
  others.forEach((o) => {
    const opt = document.createElement('option');
    opt.value = o.displayName;
    opt.textContent = o.displayName + ' (' + o.examCount + ' اختبار • ' + o.avgPct + '%)';
    if (suggestedTarget && normAr(o.displayName) === normAr(suggestedTarget)) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.onchange = () => { if (sel.value) inp.value = sel.value; };
  f2.appendChild(sel);

  const saveBtn = makeBtn('حفظ وتوحيد الاسم في قاعدة البيانات ✓', 'btn-primary btn-block', async () => {
    const newName = inp.value.trim();
    if (!newName || newName.length < 2) { toast('اكتب اسماً صحيحاً أولاً.'); return; }
    resDeps.closeModal('modal-sheet');
    await renameAndMergeStudent(oldName, newName);
  });
  saveBtn.style.marginTop = '10px';
  b.append(f1, f2, saveBtn);
  $('modal-sheet')?.classList.remove('hidden');
}

export async function renameAndMergeStudent(oldName: string, newName: string): Promise<void> {
  const oldNorm = normAr(oldName);
  const newNorm = normAr(newName);
  if (!oldNorm || !newNorm) return;

  setBusy(true, 'جارٍ تعديل وتوحيد اسم الطالب في قاعدة البيانات...');
  let cloudSynced = false;
  try {
    if (navigator.onLine !== false && String(appState.settings.adminKey || '').trim()) {
      await cloudPost({ action: 'renameStudent', oldName, newName }, 25000);
      cloudSynced = true;
    }
  } catch (err) {
    recordAppError('renameStudent', err);
    appState.offlineQueue.push({ id: 'rn_' + Date.now(), payload: { action: 'renameStudent', oldName, newName }, createdAt: Date.now() });
    saveQueueOnly();
    toast('تم التحديث والدمج محلياً وسيتم إرساله للسحابة تلقائياً فور توفر الإنترنت.');
  }

  let localUpdated = 0;
  appState.results.forEach((r) => {
    if (normAr(r.studentName) === oldNorm) {
      r.studentName = newName;
      localUpdated++;
    }
  });
  if (appState.levelOverrides[oldNorm]) {
    appState.levelOverrides[newNorm] = appState.levelOverrides[oldNorm];
    if (oldNorm !== newNorm) delete appState.levelOverrides[oldNorm];
    saveLevelOverridesOnly();
  }
  appState.rosters.forEach((ros) => {
    let changed = false;
    ros.names = ros.names.map((nm) => {
      if (normAr(nm) === oldNorm) { changed = true; return newName; }
      return nm;
    });
    if (changed) {
      const seen = new Set<string>();
      ros.names = ros.names.filter((nm) => { const k = normAr(nm); if (seen.has(k)) return false; seen.add(k); return true; });
    }
  });

  // Merge attendance records & merits too!
  let attChanged = false;
  appState.attendance.forEach((rec) => {
    const swapList = (arr?: string[]) => {
      if (!Array.isArray(arr)) return arr;
      let ch = false;
      const mapped = arr.map((nm) => { if (normAr(nm) === oldNorm) { ch = true; return newName; } return nm; });
      if (ch) {
        attChanged = true;
        const s = new Set<string>();
        return mapped.filter((nm) => { const k = normAr(nm); if (s.has(k)) return false; s.add(k); return true; });
      }
      return arr;
    };
    rec.present = swapList(rec.present) || [];
    rec.absent = swapList(rec.absent) || [];
    rec.late = swapList(rec.late) || [];
    if (rec.merits) {
      Object.keys(rec.merits).forEach((k) => {
        if (normAr(k) === oldNorm && k !== newName) {
          rec.merits[newName] = (rec.merits[newName] || 0) + (Number(rec.merits[k]) || 0);
          delete rec.merits[k];
          attChanged = true;
        }
      });
    }
  });
  if (attChanged) saveAttendanceOnly();

  // Merge studentProfiles & record oldName in aliases
  if (appState.studentProfiles[oldNorm] || oldNorm !== newNorm) {
    const oldP = appState.studentProfiles[oldNorm] || {};
    const newP = appState.studentProfiles[newNorm] || {};
    const aliases = Array.from(new Set([...(newP.aliases || []), ...(oldP.aliases || []), oldName]));
    appState.studentProfiles[newNorm] = {
      gender: newP.gender || oldP.gender,
      parentPhone: newP.parentPhone || oldP.parentPhone,
      parentName: newP.parentName || oldP.parentName,
      note: newP.note || oldP.note,
      aliases
    };
    if (oldNorm !== newNorm) delete appState.studentProfiles[oldNorm];
    saveStudentProfilesOnly();
  }

  saveResultsCache();
  saveRostersOnly();
  resDeps.renderAllData();
  setBusy(false);
  toast(
    (cloudSynced ? '✅ تم التعديل والدمج في السحابة والهاتف (' : '✅ تم التعديل والدمج محلياً (') +
    localUpdated + ' سجل): «' + newName + '»'
  );
}

export function renderAutoClasses(): void {
  const sortBy = (($<HTMLSelectElement>('cls-sort')?.value) as 'name' | 'avg' | 'count') || 'name';
  const searchQ = ($<HTMLInputElement>('cls-search')?.value || '').trim();
  const allUnfiltered = buildCumulativeDirectory(appState.results, sortBy, '');
  const all = searchQ ? buildCumulativeDirectory(appState.results, sortBy, searchQ) : allUnfiltered;

  const ub = $('uni-badge'); if (ub) ub.textContent = allUnfiltered.length + ' طالب فريد';

  // Smart Fuzzy Typo Detector Banner
  const typoBox = $('cls-typo-banner');
  if (typoBox) {
    const typos = detectNearDuplicateStudents(allUnfiltered);
    if (typos.length) {
      const top = typos[0];
      typoBox.innerHTML = '';
      const txt = document.createElement('div');
      txt.style.cssText = 'font-weight:800;font-size:0.8rem;margin-bottom:6px;';
      txt.innerHTML = '⚠️ اشتباه خطأ إملائي (' + esc(top.reason) + '): <strong>' + esc(top.a.displayName) + '</strong> ⇄ <strong>' + esc(top.b.displayName) + '</strong>' +
        (typos.length > 1 ? (' (+ ' + (typos.length - 1) + ' تشابه آخر)') : '');
      const actRow = document.createElement('div'); actRow.className = 'btn-row';
      actRow.append(
        makeBtn('دمج في «' + top.a.displayName.slice(0, 18) + '»', 'btn-primary btn-xs', () => openRenameStudentModal(top.b.displayName, top.a.displayName)),
        makeBtn('دمج في «' + top.b.displayName.slice(0, 18) + '»', 'btn-outline btn-xs', () => openRenameStudentModal(top.a.displayName, top.b.displayName)),
        makeBtn('كل التشابهات (' + typos.length + ')', 'btn-gold btn-xs', () => resDeps.openBatchMergeModal())
      );
      typoBox.append(txt, actRow);
      typoBox.classList.remove('hidden');
    } else {
      typoBox.classList.add('hidden');
    }
  }

  const body = $('cls-body'); if (!body) return; body.innerHTML = '';
  if (!all.length) { body.innerHTML = '<div class="empty">سيتم فرز وترتيب الطلاب تلقائياً فور وصول نتائجهم.</div>'; return; }

  const buildRowEl = (s: typeof all[number], idx: number, withLevelSelect: boolean) => {
    const r = document.createElement('div'); r.className = 'st-row';
    r.style.cssText = 'flex-wrap:wrap;gap:6px;';
    const left = document.createElement('div');
    left.style.cssText = 'flex:1;min-width:150px;cursor:pointer;';
    left.innerHTML =
      '<div style="font-weight:900;font-size:0.85rem;">' + (idx + 1) + '. ' + esc(s.displayName) + '</div>' +
      '<div class="muted" style="font-size:0.74rem;">' + s.examCount + ' اختبار • المحصلة: ' + s.totalScore + '/' + s.totalMax + '</div>';
    left.onclick = () => openStudentProfile(s.displayName);

    const right = document.createElement('div');
    right.style.cssText = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;';
    const bdg = document.createElement('span');
    bdg.className = 'badge ' + (s.avgPct >= 85 ? 'b-ok' : (s.avgPct >= 60 ? 'b-accent' : 'b-bad'));
    bdg.textContent = s.avgPct + '%';
    right.appendChild(bdg);

    if (withLevelSelect) {
      const sel = document.createElement('select'); sel.className = 'select'; sel.style.cssText = 'width:auto;padding:3px 6px;font-size:0.7rem;';
      sel.innerHTML = getActiveLevelMeta().map((m) => '<option value="' + m.id + '">' + esc(m.label) + '</option>').join('');
      sel.value = s.levelId;
      sel.onchange = () => {
        appState.levelOverrides[s.norm] = sel.value as LevelId;
        saveLevelOverridesOnly();
        renderAutoClasses(); toast('تم نقل الطالب للمستوى المختار.');
      };
      right.appendChild(sel);
    }

    right.appendChild(makeBtn('تعديل / دمج', 'btn-outline btn-xs', () => openRenameStudentModal(s.displayName)));
    r.append(left, right);
    return r;
  };

  if (appState.classMode === 'unified') {
    const g = document.createElement('div'); g.className = 'class-group';
    g.innerHTML = '<div style="font-weight:900;margin-bottom:8px;">الترتيب الشامل الموحّد (' + all.length + ' طالب)</div>';
    all.forEach((s, i) => g.appendChild(buildRowEl(s, i, false)));
    body.appendChild(g);
  } else {
    getActiveLevelMeta().map((m) => [m.id, m.label + ' (' + m.ageRange + ')'] as [LevelId, string]).forEach(([lid, tit]) => {
      const sub = all.filter((s) => s.levelId === lid);
      const g = document.createElement('div'); g.className = 'class-group';
      g.innerHTML = '<div style="font-weight:900;margin-bottom:8px;">' + esc(tit) + ' (' + sub.length + ')</div>';
      if (!sub.length) g.innerHTML += '<div class="muted">لا يوجد طلاب في هذا المستوى.</div>';
      else sub.forEach((s, i) => g.appendChild(buildRowEl(s, i, true)));
      body.appendChild(g);
    });
  }
}

export function renderAnalyticsView(): void {
  const list = resDeps.getFilteredResults(), n = list.length;
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
  setT('an-cnt', String(n));
  setT('an-avg', (n ? Math.round(list.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / n) : 0) + '%');
  setT('an-pass', (n ? Math.round((list.filter((r) => r.percentage >= 60).length / n) * 100) : 0) + '%');
  setT('an-clean', (n ? Math.round((list.filter((r) => (Number(r.violations) || 0) === 0).length / n) * 100) : 0) + '%');

  const cv = $<HTMLCanvasElement>('an-canvas');
  if (cv) {
    const ctx = cv.getContext('2d')!, W = cv.width, H = cv.height;
    ctx.fillStyle = '#0A1326'; ctx.fillRect(0, 0, W, H);
    const buckets = [
      { lbl: 'ممتاز 85%+', col: '#10B981', v: list.filter((r) => r.percentage >= 85).length },
      { lbl: 'جيد جداً',   col: '#38BDF8', v: list.filter((r) => r.percentage >= 75 && r.percentage < 85).length },
      { lbl: 'جيد 60%+',   col: '#F5C451', v: list.filter((r) => r.percentage >= 60 && r.percentage < 75).length },
      { lbl: 'متابعة',     col: '#F43F5E', v: list.filter((r) => r.percentage < 60).length }
    ];
    const maxV = Math.max(1, ...buckets.map((b) => b.v));
    ctx.direction = 'rtl'; ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC'; ctx.font = '900 24px Cairo, sans-serif';
    ctx.fillText('توزيع درجات الطلاب', W / 2, 42);
    buckets.forEach((b, i) => {
      const bw = 130, gap = 64, x = 90 + i * (bw + gap), bh = Math.round((b.v / maxV) * 210), y = 300 - bh;
      ctx.fillStyle = b.col; roundRect(ctx, x, y, bw, Math.max(12, bh), 14); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 24px Cairo, sans-serif'; ctx.fillText(String(b.v), x + bw / 2, y - 12);
      ctx.fillStyle = '#94A3B8'; ctx.font = '700 18px Cairo, sans-serif'; ctx.fillText(b.lbl, x + bw / 2, 340);
    });
  }

  const items = computePsychometrics(list);
  const weak = items.filter((it) => it.difficultyP < 0.6).map((it) => ({ text: it.text, pct: Math.round(it.difficultyP * 100) }));
  appState.lastWeakQuestions = weak;
  const rem = $('an-remedial');
  if (rem) {
    if (weak.length) {
      rem.innerHTML = '<strong>توصية علاجية:</strong> أكثر من 40% أخطأوا في «' + esc(weak[0].text.slice(0, 65)) + '» (' + weak[0].pct + '%).<div class="btn-row mt-8"><button class="btn btn-primary btn-xs" type="button" onclick="App.buildRemedialExam()">🎯 بناء اختبار علاجي للأخطاء</button></div>';
      rem.classList.remove('hidden');
    } else rem.classList.add('hidden');
  }

  const alertsEl = $('psycho-alerts'), tblEl = $('psycho-table');
  const coll = detectCollusionPairs(list);
  if (alertsEl) {
    alertsEl.innerHTML = coll.length
      ? '<div class="alert alert-bad">رصد تشابه أخطاء متزامن: ' + esc(coll[0].studentA) + ' و' + esc(coll[0].studentB) + ' (' + coll[0].sharedErrors + ' أخطاء متطابقة خلال ' + coll[0].timeDiffSec + ' ث).</div>'
      : '';
  }
  const hmEl = $('psycho-heatmap');
  if (hmEl) {
    const hm = buildSkillsHeatmap(list);
    if (hm.skills.length && hm.rows.length) {
      hmEl.innerHTML =
        '<div style="font-weight:900;font-size:0.84rem;margin-bottom:6px;">الخريطة الحرارية لإتقان المهارات (طلاب × مهارات)</div>' +
        '<div class="heatmap-wrap"><table class="hm-table"><thead><tr><th>الطالب</th>' +
        hm.skills.map((s) => '<th>' + esc(s) + '</th>').join('') +
        '</tr></thead><tbody>' +
        hm.rows.map((row) =>
          '<tr><td class="hm-name">' + esc(row.studentName.slice(0, 18)) + '</td>' +
          row.scores.map((sc) => sc === null ? '<td>—</td>' : ('<td class="' + (sc >= 80 ? 'hm-ok' : (sc >= 50 ? 'hm-mid' : 'hm-bad')) + '">' + sc + '%</td>')).join('') +
          '</tr>'
        ).join('') + '</tbody></table></div>';
    } else hmEl.innerHTML = '';
  }

  if (tblEl) {
    tblEl.innerHTML = items.length
      ? items.slice(0, 10).map((it) =>
          '<div class="q-card"><div style="font-weight:900;margin-bottom:4px;">' + esc(it.text.slice(0, 82)) + '</div>' +
          '<div class="muted mb-6">' + esc(describePsychometricForTeacher(it)) + '</div>' +
          '<div class="meta-row" style="margin:0;"><span class="meta-pill">الإتقان ' + Math.round(it.difficultyP * 100) + '%</span><span class="meta-pill">التمييز D=' + it.discriminationD + '</span><span class="meta-pill">الخطأ الأشيع: ' + esc(it.topWrongAnswer) + '</span><span class="badge ' + (it.verdict === 'ممتاز' ? 'b-ok' : (it.verdict === 'مقبول' ? 'b-primary' : 'b-bad')) + '">' + it.verdict + '</span></div></div>'
        ).join('')
      : '<div class="empty">ستظهر الخريطة الحرارية والتوصيات التربوية فور وصول نتائج.</div>';
  }
}

export function getLmsRosterContext(): { dateStr: string; rosterId: string; rosterName: string; names: string[] } {
  const dateEl = $<HTMLInputElement>('lms-date');
  const today = new Date().toISOString().slice(0, 10);
  if (dateEl && !dateEl.value) dateEl.value = today;
  const dateStr = (dateEl?.value || '').trim() || today;

  const sel = $<HTMLSelectElement>('lms-roster-sel');
  const rosterId = sel?.value || '__auto__';
  if (rosterId !== '__auto__') {
    const ros = appState.rosters.find((r) => r.id === rosterId);
    if (ros) return { dateStr, rosterId: ros.id, rosterName: ros.name, names: ros.names.slice() };
  }
  const dir = buildCumulativeDirectory(appState.results, 'name', '');
  return {
    dateStr,
    rosterId: '__auto__',
    rosterName: 'جميع طلاب قاعدة البيانات',
    names: dir.map((d) => d.displayName)
  };
}

export function renderAttendanceLms(): void {
  const sel = $<HTMLSelectElement>('lms-roster-sel');
  if (sel) {
    const prev = sel.value || '__auto__';
    sel.innerHTML = '<option value="__auto__">جميع طلاب قاعدة البيانات</option>';
    appState.rosters.forEach((r) => {
      const o = document.createElement('option');
      o.value = r.id;
      o.textContent = r.name + ' (' + r.names.length + ' طالب)';
      sel.appendChild(o);
    });
    if (prev === '__auto__' || appState.rosters.some((r) => r.id === prev)) sel.value = prev;
  }

  const { dateStr, rosterId, names } = getLmsRosterContext();
  const rec = getOrCreateAttendance(dateStr, rosterId);
  const badge = $('lms-summary-badge');
  const pCount = names.filter((n) => rec.present.includes(n)).length;
  const aCount = names.filter((n) => (rec.absent || []).includes(n)).length;
  const lCount = names.filter((n) => (rec.late || []).includes(n)).length;
  if (badge) badge.textContent = pCount + ' حاضر • ' + lCount + ' متأخر • ' + aCount + ' غائب';

  const wrap = $('lms-list');
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!names.length) {
    wrap.innerHTML = '<div class="empty">لا يوجد طلاب بعد — أضف صفاً من الإعدادات ← الصفوف، أو انتظر وصول نتائج الطلاب لتظهر تلقائياً هنا.</div>';
    return;
  }

  names.forEach((nm, idx) => {
    const status = getStudentAttendanceStatus(rec, nm);
    const stars = rec.merits[nm] || 0;
    const row = document.createElement('div');
    row.className = 'st-row';
    row.style.cssText = 'flex-wrap:wrap;gap:6px;';

    const left = document.createElement('div');
    left.style.cssText = 'flex:1;min-width:130px;font-weight:800;font-size:0.84rem;cursor:pointer;';
    left.textContent = (idx + 1) + '. ' + nm;
    left.onclick = () => openStudentProfile(nm);

    const ctrls = document.createElement('div');
    ctrls.className = 'att-pill-grp';

    const mkAtt = (lbl: string, stVal: AttendanceStatus, cls: string) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'att-btn' + (status === stVal ? (' ' + cls) : '');
      b.textContent = lbl;
      b.onclick = () => {
        haptic();
        setStudentAttendanceStatus(dateStr, rosterId, nm, stVal);
        renderAttendanceLms();
      };
      return b;
    };

    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = 'att-star-btn';
    starBtn.textContent = '⭐ ' + stars + ' +1';
    starBtn.onclick = () => {
      haptic();
      recordMeritPoint(rosterId, nm, 1, dateStr);
      renderAttendanceLms();
    };

    ctrls.append(
      mkAtt('حاضر', 'present', 'st-present'),
      mkAtt('متأخر', 'late', 'st-late'),
      mkAtt('غائب', 'absent', 'st-absent'),
      starBtn
    );
    row.append(left, ctrls);
    wrap.appendChild(row);
  });
}

