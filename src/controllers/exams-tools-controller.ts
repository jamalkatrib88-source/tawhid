import {
  appState, $, esc, normAr, debounce,
  saveExamsCache, saveQBankOnly, saveRostersOnly
} from '../core/state';
import { makeBtn } from '../core/architecture';
import { buildQrMatrix } from '../core/crypto-qr';
import { cloudPost } from '../core/cloud-adapter';
import { setBusy, sharePlainText, toast } from '../core/native-bridge';
import { askConfirm } from '../ui/dialogs';
import { normalizeQuestion } from '../ai/exam-generator';
import type { ExamRecord, Question } from '../core/types';

export interface ExamsToolsDeps {
  buildExamLink: (id: string) => string;
  buildInviteMsg: (ex: ExamRecord) => string;
  openExamResultsTab: () => void;
  loadExamForEdit: (ex: ExamRecord, dup: boolean) => void;
  deleteExam: (ex: ExamRecord) => void;
  activeQRef: () => Question[];
  openExamEditorStep2: () => void;
  stopLiveRadar: () => void;
}

let etDeps: ExamsToolsDeps = {
  buildExamLink: (id) => id,
  buildInviteMsg: (ex) => ex.title,
  openExamResultsTab: () => {},
  loadExamForEdit: () => {},
  deleteExam: () => {},
  activeQRef: () => [],
  openExamEditorStep2: () => {},
  stopLiveRadar: () => {}
};

export function bindExamsToolsDeps(deps: ExamsToolsDeps): void {
  etDeps = deps;
}

export function formatMathPreviewHtml(raw: string): string {
  return esc(raw || '')
    .replace(/frac\(([^,()]+),([^()]+)\)/gi, '<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 4px;line-height:1.1;"><span style="border-bottom:1.5px solid currentColor;padding:0 4px;">$1</span><span>$2</span></span>')
    .replace(/sqrt\(([^()]+)\)/gi, '√($1)')
    .replace(/\^([0-9+\-]+)/g, '<sup>$1</sup>');
}

export function speakQuestionPreview(q: { text: string; options?: string[] }): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast('القراءة الصوتية غير مدعومة في هذا المتصفح.');
      return;
    }
    window.speechSynthesis.cancel();
    const parts = [q.text, ...(q.options || [])]
      .map((s) => String(s || '').replace(/\*\*/g, '').trim())
      .filter(Boolean)
      .join(' ... ');
    const u = new SpeechSynthesisUtterance(parts);
    u.lang = 'ar-SA';
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
    toast('🔊 جارٍ اختبار قراءة السؤال...');
  } catch (_) {
    toast('تعذّر تشغيل القراءة الصوتية.');
  }
}

export function renderExamOverviewSheet(title: string, sections: Array<{ heading: string; list: import('./core/types').Question[] }>, livePreviewUrl?: string): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = title;
  let showAns = true;

  const draw = () => {
    b.innerHTML = '';
    const bar = document.createElement('div');
    bar.className = 'btn-row';
    bar.style.marginBottom = '10px';
    bar.appendChild(
      makeBtn(showAns ? 'إخفاء الإجابات الصحيحة' : 'إظهار الإجابات الصحيحة', 'btn-outline btn-xs', () => {
        showAns = !showAns;
        draw();
      })
    );
    if (livePreviewUrl) {
      bar.appendChild(
        makeBtn('تجربة حية كطالب (بدون حفظ)', 'btn-primary btn-xs', () => {
          window.open(livePreviewUrl, '_blank', 'noopener,noreferrer');
        })
      );
    }
    b.appendChild(bar);

    const totalQ = sections.reduce((s, sec) => s + sec.list.length, 0);
    if (!totalQ) {
      b.innerHTML += '<div class="empty">لا توجد أسئلة للمعاينة.</div>';
      return;
    }

    const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
    sections.forEach((sec) => {
      if (!sec.list.length) return;
      const sh = document.createElement('div');
      sh.style.cssText = 'font-weight:900;color:var(--accent);margin:10px 0 6px;padding:6px 10px;border-radius:10px;background:var(--surface-2);';
      sh.textContent = sec.heading + ' (' + sec.list.length + ' سؤال)';
      b.appendChild(sh);

      sec.list.forEach((q, i) => {
        const d = document.createElement('div'); d.className = 'q-card';
        let optsHtml = '';
        if (q.type === 'mcq' || q.type === 'tf') {
          optsHtml = (q.options || []).map((o, k) => {
            const isOk = showAns && k === q.correctIndex;
            return '<div class="muted" style="margin-bottom:3px;font-weight:' + (isOk ? '900' : '600') + ';color:' + (isOk ? 'var(--success)' : 'var(--muted)') + ';">' +
              (letters[k] || String(k + 1)) + ') ' + esc(o) + (isOk ? ' ✓' : '') + '</div>';
          }).join('');
        } else if (q.type === 'short') {
          optsHtml = showAns ? '<div style="color:var(--success);font-weight:800;">الإجابة: ' + esc(q.correctAnswer || (q.acceptedAnswers || []).join(' / ')) + '</div>' : '<div class="muted">إجابة قصيرة يكتبها الطالب</div>';
        } else if (q.type === 'order') {
          optsHtml = '<div class="muted">الترتيب الصحيح: ' + esc((q.items || []).join(' ← ')) + '</div>';
        } else if (q.type === 'match') {
          optsHtml = (q.pairs || []).map((p) => '<div class="muted">' + esc(p.left) + ' ⇄ ' + esc(p.right) + '</div>').join('');
        }
        d.innerHTML =
          '<div style="font-weight:900;margin-bottom:6px;">' + (i + 1) + '. ' + esc(q.text) + ' <span class="badge b-primary" style="font-size:0.68rem;">' + (q.points || 1) + ' د</span></div>' +
          optsHtml +
          (showAns && q.explanation ? '<div class="muted" style="margin-top:5px;font-size:0.78rem;border-top:1px dashed var(--border);padding-top:4px;">التعليل: ' + esc(q.explanation) + '</div>' : '');
        b.appendChild(d);
      });
    });
  };

  draw();
  $('modal-sheet')?.classList.remove('hidden');
}

export function renderBank(): void {
  const q = ($<HTMLInputElement>('bank-search')?.value || '').trim().toLowerCase();
  const flt = $<HTMLSelectElement>('bank-filter')?.value || 'all';
  const wrap = $('bank-list'); if (!wrap) return; wrap.innerHTML = '';
  const list = appState.exams.filter((ex) => (flt === 'all' ? ex.status !== 'archived' : ex.status === flt) && (!q || String(ex.title).toLowerCase().includes(q)));
  if (!list.length) { wrap.innerHTML = '<div class="card empty">لا توجد اختبارات منشورة مطابقة.</div>'; return; }
  list.forEach((ex) => {
    const card = document.createElement('div'); card.className = 'item-card';
    const isAct = ex.status === 'active', url = etDeps.buildExamLink(ex.examId);
    card.innerHTML = '<div class="item-top"><h4 class="item-t">' + esc(ex.title) + '</h4><span class="badge ' + (isAct ? 'b-ok' : 'b-bad') + '">' + (isAct ? 'نشط' : (ex.status === 'archived' ? 'مؤرشف' : 'مغلق')) + '</span></div>' +
      '<div class="meta-row"><span class="meta-pill">' + (ex.isMultiLevel ? '3 مستويات' : (ex.questionCount + ' سؤال')) + '</span><span class="meta-pill">' + esc(ex.subject || 'عام') + '</span><span class="meta-pill">' + (ex.durationMin || 15) + ' د</span><span class="meta-pill">' + (ex.submissionsCount || 0) + ' طالب</span></div>';
    const row = document.createElement('div'); row.className = 'btn-row';
    row.append(
      makeBtn('دعوة واتساب', 'btn-success btn-xs', () => void sharePlainText(ex.title, etDeps.buildInviteMsg(ex))),
      makeBtn('تجربة كطالب', 'btn-primary btn-xs', () => window.open(url + '&preview=teacher', '_blank', 'noopener,noreferrer')),
      makeBtn('النتائج', 'btn-gold btn-xs', () => { const s = $<HTMLSelectElement>('res-exam-sel'); if (s) s.value = ex.examId; etDeps.openExamResultsTab(); }),
      makeBtn('تعديل', 'btn-outline btn-xs', () => etDeps.loadExamForEdit(ex, false))
    );
    const det = document.createElement('details'); det.className = 'more-actions-drawer';
    det.innerHTML = '<summary><span>المزيد من أدوات الإدارة (معاينة، QR، رادار، نسخ، حذف)</span><span>▾</span></summary>';
    const rowMore = document.createElement('div'); rowMore.className = 'btn-row';
    rowMore.append(
      makeBtn('معاينة الأسئلة', 'btn-outline btn-xs', () => {
        const secs = ex.isMultiLevel && Array.isArray(ex.levels) && ex.levels.length
          ? ex.levels.map((lv) => ({ heading: lv.label + (lv.ageRange ? ' (' + lv.ageRange + ')' : ''), list: lv.questions || [] }))
          : [{ heading: ex.title, list: ex.questions || [] }];
        renderExamOverviewSheet('مراجعة: ' + ex.title, secs, url + '&preview=teacher');
      }),
      makeBtn('QR', 'btn-outline btn-xs', () => openQrModal(ex.title, url, ex)),
      makeBtn('رادار حي', 'btn-primary btn-xs', () => openLiveRadar(ex.examId, ex.title)),
      makeBtn(isAct ? 'إغلاق' : 'فتح', 'btn-outline btn-xs', () => void toggleExam(ex)),
      makeBtn('نسخ', 'btn-outline btn-xs', () => etDeps.loadExamForEdit(ex, true)),
      makeBtn(ex.status === 'archived' ? 'إلغاء أرشفة' : 'أرشفة', 'btn-outline btn-xs', () => void archiveExam(ex)),
      makeBtn('فك جلسة', 'btn-outline btn-xs', () => clearExamSessionsPrompt(ex)),
      makeBtn('حذف', 'btn-danger btn-xs', () => etDeps.deleteExam(ex))
    );
    det.appendChild(rowMore);
    card.append(row, det); wrap.appendChild(card);
  });
}
export const renderBankDebounced = debounce(renderBank, 140);

export async function toggleExam(ex: ExamRecord): Promise<void> {
  setBusy(true, 'جارٍ التحديث...');
  try {
    const next: 'active' | 'closed' = ex.status === 'active' ? 'closed' : 'active';
    await cloudPost({ action: 'toggleExam', examId: ex.examId, status: next });
    ex.status = next; saveExamsCache(); renderBank(); toast(next === 'active' ? 'تم فتح الاختبار.' : 'تم إغلاق الاختبار.');
  } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
}

export function clearExamSessionsPrompt(ex: ExamRecord): void {
  askConfirm('فك الجلسات العالقة', 'فك الجلسات العالقة في «' + ex.title + '» لتمكين الطلاب المنقطعين من الدخول؟', 'فك الجلسات', async () => {
    setBusy(true, 'جارٍ فك الجلسات...');
    try {
      const res = await cloudPost({ action: 'clearSessions', examId: ex.examId, studentName: '' });
      toast('تم فك ' + Number(res.clearedCount || 0) + ' جلسة عالقة.');
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  });
}

export async function archiveExam(ex: ExamRecord): Promise<void> {
  setBusy(true, 'جارٍ تحديث الحالة...');
  try {
    const next: 'archived' | 'closed' = ex.status === 'archived' ? 'closed' : 'archived';
    await cloudPost({ action: 'toggleExam', examId: ex.examId, status: next });
    ex.status = next; saveExamsCache(); renderBank(); toast(next === 'archived' ? 'تمت أرشفة الاختبار.' : 'تم استرجاع الاختبار من الأرشيف.');
  } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
}

export function getFilteredQBank() {
  const q = normAr($<HTMLInputElement>('qb-search')?.value || '');
  const subj = $<HTMLSelectElement>('qb-subj-sel')?.value || '';
  const qtype = $<HTMLSelectElement>('qb-type-sel')?.value || 'all';
  return appState.qBank.filter((it) => {
    if (subj && (it.subject || 'عام') !== subj) return false;
    if (qtype !== 'all' && it.type !== qtype) return false;
    if (q && !normAr(it.text + ' ' + (it.subject || '') + ' ' + (it.unit || '')).includes(q)) return false;
    return true;
  });
}

export function renderQBank(): void {
  const subjSel = $<HTMLSelectElement>('qb-subj-sel');
  if (subjSel) {
    const prev = subjSel.value;
    const subjs = Array.from(new Set(appState.qBank.map((x) => (x.subject || 'عام').trim()).filter(Boolean))).sort();
    subjSel.innerHTML = '<option value="">جميع المواد (' + appState.qBank.length + ')</option>';
    subjs.forEach((s) => {
      const o = document.createElement('option');
      o.value = s;
      o.textContent = s + ' (' + appState.qBank.filter((x) => (x.subject || 'عام').trim() === s).length + ')';
      subjSel.appendChild(o);
    });
    if (subjs.includes(prev)) subjSel.value = prev;
  }

  const wrap = $('qb-list'); if (!wrap) return; wrap.innerHTML = '';
  const list = getFilteredQBank();
  if (!list.length) { wrap.innerHTML = '<div class="card empty">لا توجد أسئلة مطابقة في بنك الأسئلة — اضغط «للبنك» فوق أي سؤال لحفظه.</div>'; return; }
  const typeNames: Record<string, string> = { mcq: 'اختيار', tf: 'صح/خطأ', short: 'قصير', order: 'ترتيب', match: 'مطابقة' };
  list.slice(0, 60).forEach((it) => {
    const d = document.createElement('div'); d.className = 'item-card';
    d.innerHTML =
      '<div class="meta-row" style="margin-bottom:6px;">' +
      '<span class="meta-pill">' + esc(it.subject || 'عام') + '</span>' +
      '<span class="meta-pill">' + esc(typeNames[it.type] || it.type) + '</span>' +
      (it.unit ? '<span class="meta-pill">' + esc(it.unit.slice(0, 22)) + '</span>' : '') +
      '<span class="meta-pill">' + (it.points || 1) + ' د</span>' +
      '</div>' +
      '<div style="font-weight:800;margin-bottom:8px;font-size:0.84rem;">' + esc(it.text) + '</div>';
    const r = document.createElement('div'); r.className = 'btn-row';
    r.append(
      makeBtn('إدراج في الصانع', 'btn-primary btn-xs', () => { etDeps.activeQRef().push(normalizeQuestion(it, etDeps.activeQRef().length, 'QB')); etDeps.openExamEditorStep2(); toast('تم الإدراج.'); }),
      makeBtn('حذف', 'btn-danger btn-xs', () => {
        const realIdx = appState.qBank.indexOf(it);
        if (realIdx >= 0) appState.qBank.splice(realIdx, 1);
        saveQBankOnly(); renderQBank();
        const c = $('qb-cnt'); if (c) c.textContent = String(appState.qBank.length);
      })
    );
    d.appendChild(r); wrap.appendChild(d);
  });
}

export function openQrModal(title: string, url: string, exObj: ExamRecord): void {
  appState.qrExamObj = exObj;
  const qt = $('qr-title'), ql = $<HTMLInputElement>('qr-link');
  if (qt) qt.textContent = title || 'رمز QR للاختبار';
  if (ql) ql.value = url;
  const cv = $<HTMLCanvasElement>('qr-canvas');
  if (cv) {
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cv.width, cv.height);
    try {
      const mat = buildQrMatrix(url), N = mat.length, cell = Math.floor(cv.width / (N + 4));
      const off = Math.floor((cv.width - cell * N) / 2);
      ctx.fillStyle = '#060B16';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (mat[r][c]) ctx.fillRect(off + c * cell, off + r * cell, cell, cell);
    } catch (_) {}
  }
  $('modal-qr')?.classList.remove('hidden');
}

export function openLiveRadar(examId: string, title: string): void {
  appState.radarExamId = examId;
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = 'رادار القاعة الحي — ' + (title || examId);
  b.innerHTML = '<div class="empty">جارٍ الاتصال بالخادم...</div>';
  $('modal-sheet')?.classList.remove('hidden');
  void refreshLiveRadar();
  etDeps.stopLiveRadar();
  appState.radarTimer = window.setInterval(() => { void refreshLiveRadar(); }, 12000);
}

export async function refreshLiveRadar(): Promise<void> {
  if (!appState.radarExamId) return;
  const b = $('ms-body'); if (!b) return;
  try {
    const d = await cloudPost({ action: 'liveMonitor', examId: appState.radarExamId }, 18000);
    const active = (Array.isArray(d.activeSessions) ? d.activeSessions : []) as Array<{ normName: string; expired: boolean; remainingSec: number }>;
    const subs = (Array.isArray(d.latestSubmissions) ? d.latestSubmissions : []) as Array<{ studentName: string; percentage: number }>;
    b.innerHTML = '<div class="alert alert-ok">آخر تحديث: ' + esc(d.serverTime || '') + ' • النشطون: ' + Number(d.activeCount || 0) + ' • المسلّمون: ' + Number(d.submittedCount || 0) + ' • المتوسط: ' + Number(d.avgPct || 0) + '%</div>' +
      '<h4 style="margin:8px 0 6px;font-size:0.86rem;">قيد الحل الآن (' + active.length + ')</h4>' +
      (active.length ? active.map((s) => '<div class="st-row"><span>' + esc(s.normName) + '</span><span class="badge ' + (s.expired ? 'b-bad' : 'b-ok') + '">' + (s.expired ? 'منتهٍ' : (Math.floor(s.remainingSec / 60) + 'د')) + '</span></div>').join('') : '<div class="muted" style="margin-bottom:10px;">لا توجد جلسات نشطة حالياً.</div>') +
      '<h4 style="margin:10px 0 6px;font-size:0.86rem;">أحدث التسليمات</h4>' +
      (subs.map((x) => '<div class="st-row"><span>' + esc(x.studentName) + '</span><span class="badge b-primary">' + x.percentage + '%</span></div>').join('') || '<div class="muted">لا توجد تسليمات بعد.</div>');
  } catch (err) { b.innerHTML = '<div class="alert alert-bad">' + esc((err as Error).message) + '</div>'; }
}

// ================= Rosters & All Data Render =================
export function renderRosters(): void {
  const rc = $('ros-cnt'); if (rc) rc.textContent = String(appState.rosters.length);
  const sel = $<HTMLSelectElement>('ac-roster-sel');
  if (sel) {
    sel.innerHTML = '<option value="">— مفتوح للجميع بالاسم الثلاثي —</option>';
    appState.rosters.forEach((r) => { const o = document.createElement('option'); o.value = r.id; o.textContent = r.name + ' (' + r.names.length + ' طالب)'; sel.appendChild(o); });
  }
  const wrap = $('ros-list'); if (!wrap) return; wrap.innerHTML = '';
  if (!appState.rosters.length) { wrap.innerHTML = '<div class="muted">لا توجد صفوف محفوظة بعد.</div>'; return; }
  appState.rosters.forEach((ros) => {
    const d = document.createElement('div'); d.className = 'st-row';
    d.innerHTML = '<span><strong>' + esc(ros.name) + '</strong> (' + ros.names.length + ' طالب)</span>';
    const acts = document.createElement('div'); acts.style.cssText = 'display:flex;gap:5px;';
    acts.append(
      makeBtn('تعديل', 'btn-outline btn-xs', () => {
        appState.editingRosterId = ros.id;
        const rn = $<HTMLInputElement>('ros-name'), rns = $<HTMLTextAreaElement>('ros-names'), bs = $('btn-save-ros');
        if (rn) rn.value = ros.name; if (rns) rns.value = ros.names.join('\n'); if (bs) bs.textContent = 'حفظ التعديل';
      }),
      makeBtn('حذف', 'btn-danger btn-xs', () => { appState.rosters = appState.rosters.filter((x) => x.id !== ros.id); saveRostersOnly(); renderRosters(); })
    );
    d.appendChild(acts); wrap.appendChild(d);
  });
}



export async function exportAwardReelLazy(dataUrls: string[], filePrefix: string): Promise<void> {
  const mod = await import('../studio/reel-exporter');
  await mod.exportAnimatedStoryReel(dataUrls, filePrefix);
}
