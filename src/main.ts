import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';

import {
  appState, AWARD_ARCHS, DEFAULTS, LEVEL_META, THEMES, $, esc, loadAllLocal,
  saveExamsCache, saveQBankOnly, saveResultsCache, saveSettingsOnly
} from './core/state';
import { hashPin, buildPdfUint8FromJpegPages, dataUrlToUint8, uint8ToBase64Chunked } from './core/crypto-qr';
import { idbGet, isIDBReady } from './core/idb';
import { cloudPost, flushOfflineQueue, pingCloudLatency } from './core/cloud-adapter';
import { bindAndroidBackButton, exitAndroidApp, haptic, setBusy, shareBase64File, showAlert, syncStatusBar, toast } from './core/native-bridge';
import { callGeminiSmart } from './ai/gemini-engine';
import { auditQuestionsQuality, generateGroundedExam, normalizeQuestion, transformSingleQuestion } from './ai/exam-generator';
import {
  applyDirectAI3DBackdrop, bindStudioTouchGestures, clearStudioBgImage, copyNeonScenePrompt,
  downloadPosterPng, downloadPosterZip, generatePosterInstant, generatePosterWithAI,
  loadDemoPosterSample, loadSavedProjects, refreshStudioStage, renderPosterArchCards,
  resetSlideOffsets, runAIArtDirector, saveProjectToGallery, scheduleStudioRender,
  setStudioArea, setStudioBackdropDataUrl, setStudioOutMode, setStudioStep, sharePosterPdf,
  sharePosterPng, studioRedo, studioUndo, toggleStudioDrawer
} from './studio/studio-controller';
import { clearSavedSignature, clearSignaturePad, initSignaturePad, saveSignatureFromPad } from './awards/signature-pad';
import { drawCertificateCanvas } from './awards/certificate-engine';
import { toggleTeacherVoiceRecording, uploadQuestionImageToDrive } from './exams/media-uploader';
import { exportPrintablePaperExam } from './exams/paper-exporter';
import { computePsychometrics, detectAtRiskStudents, detectCollusionPairs } from './analytics/psychometrics';
import { exportSpacedFlashcardsHtml } from './lms/flashcards';
import { buildShellMarkup } from './ui/shell-markup';
import type { LevelId, PosterArchId, StudentResult } from './core/types';

function applyThemeAndHeader(): void {
  const th = THEMES.find((t) => t.id === appState.settings.theme) || THEMES[0];
  document.body.setAttribute('data-theme', th.id);
  document.body.setAttribute('data-font', appState.settings.fontSize || 'md');
  const hs = $('hdr-school'); if (hs) hs.textContent = appState.settings.schoolName || DEFAULTS.schoolName;
  const ht = $('hdr-teacher'); if (ht) ht.textContent = (appState.settings.signature || DEFAULTS.signature) + ' • 2027';
  const hm = $('home-model-badge'); if (hm) hm.textContent = appState.settings.lastWorkingModel || appState.settings.geminiModel;
  syncStatusBar(th.status, th.id === 'harvard-ivory' || th.id === 'daylight-pure');
  $('warn-api')?.classList.toggle('hidden', !!appState.settings.geminiKey || appState.settings.useServerGeminiKey);
  $('warn-admin')?.classList.toggle('hidden', !!appState.settings.adminKey);
  renderThemeGrid();
}

function renderThemeGrid(): void {
  const g = $('theme-grid'); if (!g) return; g.innerHTML = '';
  THEMES.forEach((t) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'theme-opt' + (appState.settings.theme === t.id ? ' active' : '');
    b.innerHTML = '<span class="t-dot" style="background:' + t.dot + ';"></span><span>' + t.name + '</span>';
    b.onclick = () => { haptic(); appState.settings.theme = t.id; saveSettingsOnly(); applyThemeAndHeader(); toast('السمة: ' + t.name); };
    g.appendChild(b);
  });
}

function goTab(tabId: string): void {
  haptic();
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  $('page-' + tabId)?.classList.add('active');
  document.querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tabId));
  if (tabId === 'results' && appState.resultsView === 'analytics') renderPsychometricsView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeModal(id: string): void { $(id)?.classList.add('hidden'); }

function activeQRef() {
  return appState.isMultiLevel ? appState.draftLevels[appState.activeLevel] : appState.draftQuestions;
}

function renderAllData(): void {
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
  setT('kpi-exams', String(appState.exams.length));
  setT('bank-cnt', String(appState.exams.length));
  setT('qb-cnt', String(appState.qBank.length));
  setT('kpi-subs', String(appState.results.length));
  const avg = appState.results.length ? Math.round(appState.results.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / appState.results.length) : 0;
  setT('kpi-avg', avg + '%');
  setT('kpi-top', String(appState.results.filter((r) => r.percentage >= 85).length));

  const risks = detectAtRiskStudents(appState.results);
  const riskBox = $('home-at-risk');
  if (riskBox) {
    if (risks.length) {
      riskBox.innerHTML = '<strong>تنبيه متابعة مبكّر:</strong> ' + esc(risks[0].studentName) + ' تراجع من ' + risks[0].prevPct + '% إلى ' + risks[0].latestPct + '%.';
      riskBox.classList.remove('hidden');
    } else riskBox.classList.add('hidden');
  }

  const rec = $('home-recent');
  if (rec) {
    rec.innerHTML = appState.results.length ? '' : '<div class="empty">لا توجد أوراق طلاب بعد — فعّل وضع التحكيم للتجربة أو انشر اختبارك الأول.</div>';
    appState.results.slice(0, 4).forEach((r) => rec.appendChild(buildResultRow(r)));
  }
  const rl = $('res-list');
  if (rl) {
    rl.innerHTML = appState.results.length ? '' : '<div class="card empty">لا توجد نتائج بعد.</div>';
    appState.results.slice(0, 60).forEach((r) => rl.appendChild(buildResultRow(r)));
  }
  const bl = $('bank-list');
  if (bl) {
    bl.innerHTML = appState.exams.length ? '' : '<div class="card empty">لا توجد اختبارات منشورة بعد.</div>';
    appState.exams.forEach((ex) => {
      const c = document.createElement('div'); c.className = 'item-card';
      c.innerHTML = '<div class="item-top"><h4 class="item-t">' + esc(ex.title) + '</h4><span class="badge ' + (ex.status === 'active' ? 'b-ok' : 'b-bad') + '">' + (ex.status === 'active' ? 'نشط' : 'مغلق') + '</span></div>' +
        '<div class="meta-row"><span class="meta-pill">' + esc(ex.subject || 'عام') + '</span><span class="meta-pill">' + (ex.submissionsCount || 0) + ' طالب</span></div>';
      bl.appendChild(c);
    });
  }
  renderPsychometricsView();
}

function buildResultRow(r: StudentResult): HTMLElement {
  const c = document.createElement('div'); c.className = 'item-card';
  c.innerHTML = '<div class="item-top"><div><h4 class="item-t">' + esc(r.studentName) + '</h4><p class="muted">' + esc(r.examTitle) + '</p></div><span class="badge ' + (r.percentage >= 85 ? 'b-ok' : 'b-accent') + '">' + r.score + '/' + r.totalPoints + ' (' + r.percentage + '%)</span></div>';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-gold btn-xs'; b.textContent = 'إصدار شهادة 2027 (QR + هجري)';
  b.onclick = () => openAwardModal(r);
  c.appendChild(b);
  return c;
}

function renderPsychometricsView(): void {
  const alertsEl = $('psycho-alerts'), tblEl = $('psycho-table');
  if (!alertsEl || !tblEl) return;
  const items = computePsychometrics(appState.results);
  const coll = detectCollusionPairs(appState.results);
  alertsEl.innerHTML = coll.length
    ? '<div class="alert alert-bad">رصد تشابه أخطاء متزامن: ' + esc(coll[0].studentA) + ' و' + esc(coll[0].studentB) + ' (' + coll[0].sharedErrors + ' أخطاء متطابقة خلال ' + coll[0].timeDiffSec + ' ث).</div>'
    : '';
  if (!items.length) { tblEl.innerHTML = '<div class="empty">ستظهر مؤشرات الصعوبة (p) والتمييز (D) وتحليل المشتتات فور وصول نتائج.</div>'; return; }
  tblEl.innerHTML = items.slice(0, 12).map((it) =>
    '<div class="q-card"><div style="font-weight:900;margin-bottom:5px;">' + esc(it.text.slice(0, 82)) + '</div>' +
    '<div class="meta-row" style="margin:0;"><span class="meta-pill">الصعوبة p=' + it.difficultyP + '</span><span class="meta-pill">التمييز D=' + it.discriminationD + '</span><span class="meta-pill">الخطأ الأشيع: ' + esc(it.topWrongAnswer) + '</span><span class="badge ' + (it.verdict === 'ممتاز' ? 'b-ok' : (it.verdict === 'مقبول' ? 'b-primary' : 'b-bad')) + '">' + it.verdict + '</span></div></div>'
  ).join('');
}

function renderQuestionsEditor(): void {
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
  setT('cnt-L1', String(appState.draftLevels.L1.length));
  setT('cnt-L2', String(appState.draftLevels.L2.length));
  setT('cnt-L3', String(appState.draftLevels.L3.length));
  const tot = appState.isMultiLevel ? (appState.draftLevels.L1.length + appState.draftLevels.L2.length + appState.draftLevels.L3.length) : appState.draftQuestions.length;
  setT('draft-cnt', String(tot));
  const arr = activeQRef();
  setT('draft-pts', String(arr.reduce((s, q) => s + (Number(q.points) || 1), 0)));

  const wrap = $('ex-q-list'); if (!wrap) return; wrap.innerHTML = '';
  if (!arr.length) { wrap.innerHTML = '<div class="empty">لا توجد أسئلة بعد — ولّد بـ Gemini أو أضف سؤالاً يدوياً.</div>'; return; }

  arr.forEach((q, idx) => {
    const card = document.createElement('div'); card.className = 'q-card';
    if (q.sourceQuote) {
      const qp = document.createElement('div'); qp.className = 'quote-pill';
      qp.textContent = 'الدليل من نص الدرس: ' + q.sourceQuote;
      card.appendChild(qp);
    }
    const hd = document.createElement('div'); hd.className = 'card-hd'; hd.style.marginBottom = '8px';
    hd.innerHTML = '<span class="badge b-primary">سؤال ' + (idx + 1) + ' • ' + esc(q.bloom) + '</span>';
    const ops = document.createElement('div'); ops.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;';
    const mk = (lbl: string, cls: string, fn: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = lbl; b.onclick = fn; return b; };
    ops.append(
      mk('تشكيل', 'btn-outline btn-xs', () => void runTransformQ(idx, 'diacritize')),
      mk('استبدال', 'btn-outline btn-xs', () => void runTransformQ(idx, 'replace')),
      mk('صورة', 'btn-outline btn-xs', () => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = async () => { if (inp.files?.[0]) { q.imageUrl = await uploadQuestionImageToDrive(inp.files[0]); renderQuestionsEditor(); } };
        inp.click();
      }),
      mk(q.audioUrl ? 'صوت ✓' : 'تسجيل صوت', 'btn-outline btn-xs', () => void toggleTeacherVoiceRecording((u) => { q.audioUrl = u; renderQuestionsEditor(); })),
      mk('حذف', 'btn-danger btn-xs', () => { arr.splice(idx, 1); renderQuestionsEditor(); })
    );
    hd.appendChild(ops); card.appendChild(hd);

    // Math Toolbar
    const mbar = document.createElement('div'); mbar.className = 'math-bar';
    [['كسر', 'frac(1,2)'], ['جذر', 'sqrt(16)'], ['تربيع', '^2'], ['×', ' × '], ['÷', ' ÷ '], ['π', 'π']].forEach(([l, tok]) => {
      const k = document.createElement('button'); k.type = 'button'; k.className = 'math-key'; k.textContent = l;
      k.onclick = () => { q.text = (q.text || '') + ' ' + tok; renderQuestionsEditor(); };
      mbar.appendChild(k);
    });
    card.appendChild(mbar);

    const ta = document.createElement('textarea'); ta.className = 'textarea'; ta.style.cssText = 'min-height:54px;margin-bottom:7px;'; ta.value = q.text;
    ta.oninput = () => { q.text = ta.value; }; card.appendChild(ta);

    if (q.type === 'short') {
      const ans = document.createElement('input'); ans.className = 'input'; ans.style.marginBottom = '6px'; ans.placeholder = 'الإجابة الصحيحة'; ans.value = q.correctAnswer;
      ans.oninput = () => { q.correctAnswer = ans.value; };
      const acc = document.createElement('input'); acc.className = 'input'; acc.style.marginBottom = '6px'; acc.placeholder = 'إجابات بديلة مقبولة (مفصولة بفاصلة)'; acc.value = (q.acceptedAnswers || []).join(', ');
      acc.oninput = () => { q.acceptedAnswers = acc.value.split(/[,،]/).map((s) => s.trim()).filter(Boolean); };
      card.append(ans, acc);
    } else if (q.type === 'mcq' || q.type === 'tf') {
      (q.options || []).forEach((o, oi) => {
        const row = document.createElement('div'); row.className = 'opt-row';
        const rad = document.createElement('input'); rad.type = 'radio'; rad.name = 'qc_' + q.id; rad.className = 'opt-radio'; rad.checked = q.correctIndex === oi;
        rad.onchange = () => { q.correctIndex = oi; };
        const inp = document.createElement('input'); inp.className = 'input'; inp.value = o;
        inp.oninput = () => { q.options[oi] = inp.value; };
        row.append(rad, inp); card.appendChild(row);
      });
    }

    const exp = document.createElement('input'); exp.className = 'input'; exp.placeholder = 'الشرح التربوي للإجابة (يظهر في المراجعة)'; exp.value = q.explanation || '';
    exp.oninput = () => { q.explanation = exp.value; }; card.appendChild(exp);
    wrap.appendChild(card);
  });
}

async function runTransformQ(idx: number, mode: 'diacritize' | 'deeper' | 'simpler' | 'replace'): Promise<void> {
  const arr = activeQRef(), q = arr[idx]; if (!q) return;
  setBusy(true, 'جارٍ تحسين السؤال...');
  try {
    arr[idx] = await transformSingleQuestion(q, mode, ($<HTMLTextAreaElement>('ex-source')?.value) || '');
    renderQuestionsEditor(); toast('تم تحديث السؤال.');
  } catch (err) { toast((err as Error).message); }
  finally { setBusy(false); }
}

function openAwardModal(r: StudentResult): void {
  appState.awardMode = 'single'; appState.awardTarget = r;
  appState.awardArch = r.levelId === 'L1' ? 'sprout_garden' : 'crystal_slab';
  const tit = $('aw-title'); if (tit) tit.textContent = 'بطاقة تكريم: ' + r.studentName;
  const strip = $('aw-arch-strip');
  if (strip) {
    strip.innerHTML = '';
    AWARD_ARCHS.filter((a) => a.id !== 'podium_honor').forEach((a) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'chip-btn' + (appState.awardArch === a.id ? ' active' : ''); b.textContent = a.name;
      b.onclick = () => { appState.awardArch = a.id; openAwardModal(r); };
      strip.appendChild(b);
    });
  }
  renderAwardNow();
  $('modal-award')?.classList.remove('hidden');
}

function renderAwardNow(): void {
  if (!appState.awardTarget) return;
  const ratio = ($<HTMLSelectElement>('aw-ratio')?.value) || '1:1';
  const out = drawCertificateCanvas(appState.awardTarget as StudentResult, appState.awardArch, ratio, 1.4, 'image/png');
  appState.awardDataUrl = out.dataUrl;
  const img = $<HTMLImageElement>('aw-img'); if (img) img.src = out.dataUrl;
}

async function syncAll(showMsg: boolean): Promise<void> {
  if (navigator.onLine === false) { if (showMsg) toast('الهاتف غير متصل بالإنترنت.'); return; }
  await flushOfflineQueue();
  if (!appState.settings.adminKey && !showMsg) return;
  $('btn-sync')?.classList.add('spinning');
  try {
    const dash = await cloudPost({ action: 'syncDashboard' }, 24000);
    appState.exams = Array.isArray(dash.exams) ? (dash.exams as typeof appState.exams) : [];
    appState.results = Array.isArray(dash.results) ? (dash.results as typeof appState.results) : [];
    saveExamsCache(); saveResultsCache(); renderAllData();
    if (showMsg) toast('تمت المزامنة السحابية.');
  } catch (err) { if (showMsg) toast((err as Error).message); }
  finally { $('btn-sync')?.classList.remove('spinning'); }
}

const AppFacade = {
  goTab, closeModal, syncAll,
  unlockApp: async () => {
    const h = await hashPin(($<HTMLInputElement>('lock-pin-in')?.value || '').trim());
    if (h === appState.settings.appPinHash) { $('app-lock')?.classList.add('hidden'); toast('أهلاً بك.'); }
    else toast('رمز القفل غير صحيح.');
  },
  disableAppPin: () => { appState.settings.appPinHash = ''; saveSettingsOnly(); toast('تم إلغاء القفل.'); },
  openGlobalSearch: () => {
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = 'البحث الشامل الفوري';
    b.innerHTML = '<input id="g-q" class="input" type="text" placeholder="ابحث عن طالب، اختبار، أو مشروع..." style="margin-bottom:10px;" /><div id="g-res"></div>';
    $('modal-sheet')?.classList.remove('hidden');
    const inp = $<HTMLInputElement>('g-q');
    if (inp) {
      inp.focus();
      inp.oninput = () => {
        const q = inp.value.trim().toLowerCase(), box = $('g-res'); if (!box) return;
        const hits: string[] = [];
        appState.results.filter((r) => r.studentName.toLowerCase().includes(q)).slice(0, 5).forEach((r) => hits.push('طالب: ' + r.studentName + ' (' + r.percentage + '%)'));
        appState.exams.filter((e) => e.title.toLowerCase().includes(q)).slice(0, 5).forEach((e) => hits.push('اختبار: ' + e.title));
        appState.savedProjects.filter((p) => p.title.toLowerCase().includes(q)).slice(0, 5).forEach((p) => hits.push('مشروع: ' + p.title));
        box.innerHTML = hits.length ? hits.map((h) => '<div class="st-row">' + esc(h) + '</div>').join('') : '<div class="muted">لا توجد نتائج مطابقة.</div>';
      };
    }
  },
  openDiagnosticsModal: async () => {
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = 'تشخيص صحة المنظومة والـ Latency';
    b.innerHTML = '<div class="muted">جارٍ قياس زمن استجابة السحابة...</div>';
    $('modal-sheet')?.classList.remove('hidden');
    const p = await pingCloudLatency();
    b.innerHTML =
      '<div class="st-row"><span>اتصال الخادم السحابي</span><span class="badge ' + (p.ok ? 'b-ok' : 'b-bad') + '">' + (p.ok ? (p.latencyMs + ' ms • v' + p.version) : 'غير متصل') + '</span></div>' +
      '<div class="st-row"><span>قاعدة IndexedDB</span><span class="badge ' + (isIDBReady() ? 'b-ok' : 'b-warn') + '">' + (isIDBReady() ? 'نشطة' : 'متاحة') + '</span></div>' +
      '<div class="st-row"><span>أخطاء وقت التشغيل</span><span class="badge ' + (appState.runtimeErrors.length === 0 ? 'b-ok' : 'b-bad') + '">' + appState.runtimeErrors.length + '</span></div>';
  },
  quickLaunchStudio: () => {
    const topic = ($<HTMLInputElement>('home-topic')?.value || '').trim();
    goTab('studio'); setStudioArea('create');
    if (topic) { const st = $<HTMLInputElement>('st-title'); if (st) st.value = topic; setStudioStep(2); }
    else setStudioStep(1);
  },
  quickLaunchExam: () => {
    const topic = ($<HTMLInputElement>('home-topic')?.value || '').trim();
    goTab('exams');
    if (topic) { const et = $<HTMLInputElement>('ex-title'); if (et) et.value = topic; }
  },
  openDemoAwardStudio: () => openAwardModal({
    submissionId: 'TW27DEMO', examId: 'DEMO', examTitle: 'مسابقة معالم العقيدة والتوحيد',
    studentName: 'خالد جمال قطريب', levelId: 'L1', score: 10, totalPoints: 10, percentage: 100,
    gradeLabel: 'متفوق بامتياز', violations: 0, timeSpentSec: 185, submittedAt: '2026-12-20', review: []
  }),
  toggleJudgeDemoMode: () => {
    if (!appState.judgeDemoActive) {
      appState.realSnapshot = { exams: JSON.parse(JSON.stringify(appState.exams)), results: JSON.parse(JSON.stringify(appState.results)) };
      appState.judgeDemoActive = true;
      appState.exams = [{ examId: 'DEMO1', title: 'مسابقة اجتنبوا السبع الموبقات', subject: 'التربية الإسلامية', grade: 'جميع المستويات', durationMin: 15, status: 'active', isMultiLevel: true, questionCount: 15, submissionsCount: 4, antiCheat: {} }];
      appState.results = [
        { submissionId: 'D1', examId: 'DEMO1', examTitle: 'مسابقة اجتنبوا السبع الموبقات', studentName: 'خالد جمال قطريب', levelId: 'L1', score: 10, totalPoints: 10, percentage: 100, gradeLabel: 'متفوق بامتياز', violations: 0, timeSpentSec: 170, submittedAt: '2026-12-20 10:00:00', review: [{ text: 'ما أول السبع الموبقات؟', isCorrect: true, studentAnswer: 'الشرك بالله', timeSec: 12 }] },
        { submissionId: 'D2', examId: 'DEMO1', examTitle: 'مسابقة اجتنبوا السبع الموبقات', studentName: 'إبراهيم جمال قطريب', levelId: 'L2', score: 9, totalPoints: 10, percentage: 90, gradeLabel: 'ممتاز', violations: 0, timeSpentSec: 210, submittedAt: '2026-12-20 10:02:00', review: [{ text: 'ما أول السبع الموبقات؟', isCorrect: true, studentAnswer: 'الشرك بالله', timeSec: 15 }] },
        { submissionId: 'D3', examId: 'DEMO1', examTitle: 'مسابقة اجتنبوا السبع الموبقات', studentName: 'عمر محمد السالم', levelId: 'L1', score: 6, totalPoints: 10, percentage: 60, gradeLabel: 'جيد', violations: 0, timeSpentSec: 250, submittedAt: '2026-12-20 10:04:00', review: [{ text: 'ما أول السبع الموبقات؟', isCorrect: false, studentAnswer: 'السحر', timeSec: 18 }] }
      ];
      $('judge-banner')?.classList.remove('hidden');
      renderAllData(); toast('تم تفعيل وضع التحكيم.');
    } else {
      appState.judgeDemoActive = false;
      if (appState.realSnapshot) { appState.exams = appState.realSnapshot.exams; appState.results = appState.realSnapshot.results; appState.realSnapshot = null; }
      $('judge-banner')?.classList.add('hidden');
      renderAllData(); toast('تمت استعادة بياناتك.');
    }
  },
  // Studio exports
  setStudioArea, setStudioStep, setStudioOutMode, loadDemoPosterSample: () => { goTab('studio'); setStudioArea('create'); loadDemoPosterSample(); },
  generatePosterInstant, generatePosterWithAI, runAIArtDirector, applyDirectAI3DBackdrop, copyNeonScenePrompt,
  studioUndo, studioRedo, resetSlideOffsets, toggleStudioDrawer, saveProjectToGallery, scheduleStudioRender,
  clearStudioBgImage, sharePosterPng, downloadPosterPng, sharePosterPdf, downloadPosterZip,
  stepPosterSlide: (d: number) => { const n = appState.studioSlideIdx + d; if (n >= 0 && n < appState.studioSlides.length) { appState.studioSlideIdx = n; void refreshStudioStage(); } },
  onSelectArchDropdown: () => { const v = $<HTMLSelectElement>('st-arch-sel')?.value as PosterArchId | undefined; if (v) appState.studioArch = v; scheduleStudioRender(); },
  onSlideFieldInput: () => {
    const sl = appState.studioSlides[appState.studioSlideIdx]; if (!sl) return;
    sl.tag = $<HTMLInputElement>('pe-tag')?.value || ''; sl.heroStat = $<HTMLInputElement>('pe-stat')?.value || '';
    sl.heading = $<HTMLInputElement>('pe-heading')?.value || ''; sl.subtitle = $<HTMLInputElement>('pe-subtitle')?.value || '';
    sl.takeaway = $<HTMLInputElement>('pe-takeaway')?.value || ''; scheduleStudioRender();
  },
  exportStudioFlashcards: () => exportSpacedFlashcardsHtml($<HTMLInputElement>('st-title')?.value || 'درس', appState.studioSlides),
  // Exams exports
  setExamsView: (v: 'create' | 'bank' | 'qbank') => {
    appState.examsView = v;
    (['create', 'bank', 'qbank'] as const).forEach((k) => { $('ex-tab-' + k)?.classList.toggle('active', k === v); $('ex-view-' + k)?.classList.toggle('hidden', k !== v); });
  },
  setExamStep: (n: number) => {
    appState.examStep = Math.max(1, Math.min(3, n));
    [1, 2, 3].forEach((k) => { $('ex-step-' + k)?.classList.toggle('hidden', k !== appState.examStep); $('ex-s' + k + '-btn')?.classList.toggle('active', k === appState.examStep); });
  },
  onToggleMultiLevel: () => { appState.isMultiLevel = Boolean($<HTMLInputElement>('ex-multi')?.checked); $('ex-lv-tabs')?.classList.toggle('hidden', !appState.isMultiLevel); renderQuestionsEditor(); },
  switchExamLevel: (lv: LevelId) => { appState.activeLevel = lv; document.querySelectorAll('.lv-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-lv') === lv)); renderQuestionsEditor(); },
  addManualQuestion: () => { activeQRef().push(normalizeQuestion({ type: 'mcq', text: '', options: ['', '', '', ''] }, activeQRef().length)); renderQuestionsEditor(); },
  runQualityAudit: () => {
    const w = auditQuestionsQuality(activeQRef(), appState.isMultiLevel ? appState.activeLevel : undefined);
    showAlert('ex-alert', w.length ? 'warn' : 'ok', w.length ? w.join('\n') : 'جميع الأسئلة اجتازت فحص الصياغة والتشكيل بنجاح 100%.');
  },
  generateExamQuestions: async () => {
    showAlert('ex-alert', '', '');
    const src = ($<HTMLTextAreaElement>('ex-source')?.value || '').trim();
    if (!appState.examFiles.length && src.length < 10) { toast('أرفق ملفاً أو اكتب نص الدرس أولاً.'); return; }
    setBusy(true, 'جارٍ توليد أسئلة ملتزمة بصلب الدرس (دقة 8192 توكن)...');
    try {
      const out = await generateGroundedExam({
        title: ($<HTMLInputElement>('ex-title')?.value || '').trim(),
        subject: ($<HTMLInputElement>('ex-subject')?.value || '').trim(),
        grade: ($<HTMLInputElement>('ex-grade')?.value || '').trim(),
        sourceText: src,
        passage: ($<HTMLTextAreaElement>('ex-passage')?.value || '').trim(),
        files: appState.examFiles,
        isMultiLevel: appState.isMultiLevel,
        qCount: Number($<HTMLSelectElement>('ex-qcount')?.value || 8),
        qTypes: $<HTMLSelectElement>('ex-qtypes')?.value || 'mixed',
        strictGrounding: Boolean($<HTMLInputElement>('ex-strict')?.checked),
        onProgress: (m) => setBusy(true, m)
      });
      if (out.levels) appState.draftLevels = out.levels;
      if (out.questions) appState.draftQuestions = out.questions;
      renderQuestionsEditor();
      AppFacade.setExamStep(2);
      showAlert('ex-alert', 'ok', 'تم التوليد بالتزام كامل بنص الدرس عبر (' + out.model + ') مع إرفاق الدليل النصي لكل سؤال.');
    } catch (err) { showAlert('ex-alert', 'bad', (err as Error).message); }
    finally { setBusy(false); }
  },
  exportPaperExam: () => exportPrintablePaperExam($<HTMLInputElement>('ex-title')?.value || 'اختبار', $<HTMLInputElement>('ex-subject')?.value || 'عام', Number($<HTMLInputElement>('ex-duration')?.value || 15), activeQRef()),
  publishExam: async () => {
    const title = ($<HTMLInputElement>('ex-title')?.value || '').trim();
    if (!title) { toast('اكتب عنوان الاختبار.'); return; }
    const ac = {
      maxStudentsPerDevice: Number($<HTMLSelectElement>('ac-max-dev')?.value || 10),
      drawCount: Number($<HTMLInputElement>('ac-draw-count')?.value || 0),
      rejectOvertimeMin: Number($<HTMLInputElement>('ac-reject-over')?.value || 0),
      showWarmup: Boolean($<HTMLInputElement>('ac-warmup')?.checked),
      askSection: Boolean($<HTMLInputElement>('ac-ask-sec')?.checked),
      detectFastGuess: Boolean($<HTMLInputElement>('ac-fast-guess')?.checked),
      perOptionAudio: Boolean($<HTMLInputElement>('ac-kids-audio')?.checked),
      highlightSpoken: Boolean($<HTMLInputElement>('ac-kids-audio')?.checked),
      slowSpeechForKids: Boolean($<HTMLInputElement>('ac-kids-audio')?.checked),
      autoKidsFont: true, colorKidsBadges: true, sanitizeMathSpeech: true, warnInAppBrowser: true, enableSfx: true,
      lockSessionLevel: true, countActiveSessions: true,
      showScoreToStudent: Boolean($<HTMLInputElement>('ac-show-score')?.checked),
      showFeedbackAfterSubmit: Boolean($<HTMLInputElement>('ac-feedback')?.checked),
      examPin: ($<HTMLInputElement>('ac-pin')?.value || '').trim(),
      maxWarnings: Number($<HTMLSelectElement>('ac-maxwarn')?.value || 2)
    };
    const payload = {
      action: 'createExam', title, subject: $<HTMLInputElement>('ex-subject')?.value || 'عام',
      grade: $<HTMLInputElement>('ex-grade')?.value || '', durationMin: Number($<HTMLInputElement>('ex-duration')?.value || 15),
      passage: $<HTMLTextAreaElement>('ex-passage')?.value || '', antiCheat: ac,
      isMultiLevel: appState.isMultiLevel,
      levels: appState.isMultiLevel ? LEVEL_META.map((m) => ({ ...m, questions: appState.draftLevels[m.id] })).filter((l) => l.questions.length > 0) : [],
      questions: appState.isMultiLevel ? [] : appState.draftQuestions
    };
    setBusy(true, 'جارٍ النشر على السحابة...');
    try {
      const res = await cloudPost(payload, 30000);
      await syncAll(false);
      toast('تم نشر الاختبار بنجاح! الرمز: ' + String(res.examId || ''));
    } catch (err) { toast((err as Error).message); }
    finally { setBusy(false); }
  },
  // Results & Awards
  setResultsView: (v: 'papers' | 'analytics' | 'classes') => {
    appState.resultsView = v;
    (['papers', 'analytics', 'classes'] as const).forEach((k) => { $('res-t-' + k)?.classList.toggle('active', k === v); $('res-view-' + k)?.classList.toggle('hidden', k !== v); });
    if (v === 'analytics') renderPsychometricsView();
  },
  renderAwardNow,
  toggleAwardHideScore: () => { appState.awardHideScore = Boolean($<HTMLInputElement>('aw-hide-score')?.checked); renderAwardNow(); },
  shareAwardPng: async () => { if (appState.awardDataUrl) await shareBase64File('Tawhid_Cert.png', appState.awardDataUrl.split(',')[1], 'image/png', appState.settings.schoolName, 'شهادة تقدير'); },
  shareAwardPdf: async () => {
    if (!appState.awardTarget) return;
    const out = drawCertificateCanvas(appState.awardTarget as StudentResult, appState.awardArch, $<HTMLSelectElement>('aw-ratio')?.value || '1:1', 2.0, 'image/jpeg');
    const pdf = buildPdfUint8FromJpegPages([{ bytes: dataUrlToUint8(out.dataUrl), w: out.W, h: out.H }]);
    await shareBase64File('Tawhid_Cert_2027.pdf', uint8ToBase64Chunked(pdf), 'application/pdf', appState.settings.schoolName, 'شهادة PDF بلا ضغط');
  },
  // Settings & Signature Pad
  saveSettings: async () => {
    appState.settings.geminiKey = ($<HTMLInputElement>('set-gemini-key')?.value || '').trim();
    appState.settings.useServerGeminiKey = Boolean($<HTMLInputElement>('set-use-srv-key')?.checked);
    appState.settings.schoolName = ($<HTMLInputElement>('set-school')?.value || '').trim() || DEFAULTS.schoolName;
    appState.settings.signature = ($<HTMLInputElement>('set-sign')?.value || '').trim() || DEFAULTS.signature;
    appState.settings.adminKey = ($<HTMLInputElement>('set-admin-key')?.value || '').trim();
    appState.settings.teacherStyleNotes = ($<HTMLTextAreaElement>('set-style-notes')?.value || '').trim();
    const p = ($<HTMLInputElement>('set-pin')?.value || '').trim();
    if (p) appState.settings.appPinHash = await hashPin(p);
    saveSettingsOnly(); applyThemeAndHeader(); toast('تم حفظ الإعدادات.');
  },
  testGeminiKey: async () => {
    await AppFacade.saveSettings();
    setBusy(true, 'جارٍ فحص مفتاح Gemini...');
    try {
      const r = await callGeminiSmart([{ text: 'أجب بكلمة: جاهز' }], { isJson: false, maxTokens: 64, timeoutMs: 25000 });
      showAlert('ai-diag', 'ok', 'المفتاح يعمل بكفاءة مع ' + r.model);
    } catch (err) { showAlert('ai-diag', 'bad', (err as Error).message); }
    finally { setBusy(false); }
  },
  saveSignaturePad: () => saveSignatureFromPad(),
  clearSignaturePad: () => clearSignaturePad(),
  clearSavedSignature: () => clearSavedSignature(),
  // Backwards-compatible QA exports
  openVisualJourneyCard: () => AppFacade.openDemoAwardStudio(),
  shareTopStudentsBatchCards: () => AppFacade.shareAwardPdf()
};

(window as unknown as { App: typeof AppFacade }).App = AppFacade;

async function boot(): Promise<void> {
  const root = $('app-root');
  if (root) root.innerHTML = buildShellMarkup();

  window.addEventListener('error', (e) => appState.runtimeErrors.push(String(e.message || e)));
  loadAllLocal();
  applyThemeAndHeader();

  // Populate settings inputs
  const setV = (id: string, v: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = v; };
  setV('set-gemini-key', appState.settings.geminiKey);
  setV('set-school', appState.settings.schoolName);
  setV('set-sign', appState.settings.signature);
  setV('set-admin-key', appState.settings.adminKey);
  setV('set-style-notes', appState.settings.teacherStyleNotes);
  const srvChk = $<HTMLInputElement>('set-use-srv-key'); if (srvChk) srvChk.checked = appState.settings.useServerGeminiKey;

  if (appState.settings.signatureDataUrl) {
    const im = new Image(); im.onload = () => { appState.cachedSigImg = im; }; im.src = appState.settings.signatureDataUrl;
  }
  if (appState.settings.appPinHash) $('app-lock')?.classList.remove('hidden');

  initSignaturePad();
  bindStudioTouchGestures();
  renderPosterArchCards();
  renderAllData();
  await loadSavedProjects();

  const sb = await idbGet<{ key: string; dataUrl: string }>('kv', 'studio_bg');
  if (sb?.dataUrl) await setStudioBackdropDataUrl(sb.dataUrl);


  $<HTMLInputElement>('ex-file')?.addEventListener('change', async (e) => {
    const files = Array.from((e.target as HTMLInputElement).files || []);
    if (!files.length) return;
    setBusy(true, 'جارٍ تجهيز المرفقات للاختبار...');
    try {
      for (const f of files) {
        const b64 = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result || '').split(',')[1] || '');
          r.onerror = rej;
          r.readAsDataURL(f);
        });
        appState.examFiles.push({ name: f.name, mimeType: f.type || 'image/jpeg', data: b64, sizeKB: Math.round(f.size / 1024) });
      }
      const box = $('ex-files-chips');
      if (box) {
        box.innerHTML = '';
        appState.examFiles.forEach((f, idx) => {
          const d = document.createElement('div'); d.className = 'file-chip';
          d.innerHTML = '<span>' + esc(f.name) + ' (' + f.sizeKB + ' KB)</span>';
          const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'btn btn-danger btn-xs'; rm.textContent = 'حذف';
          rm.onclick = () => { appState.examFiles.splice(idx, 1); d.remove(); };
          d.appendChild(rm); box.appendChild(d);
        });
      }
      toast('تم تجهيز ' + appState.examFiles.length + ' ملف للاختبار.');
    } finally { setBusy(false); (e.target as HTMLInputElement).value = ''; }
  });

  $<HTMLInputElement>('st-bg-picker')?.addEventListener('change', (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = async () => { await setStudioBackdropDataUrl(String(r.result || '')); await refreshStudioStage(); toast('تم دمج المشهد واستخراج لوحة الألوان تلقائياً!'); };
    r.readAsDataURL(f);
  });

  bindAndroidBackButton(() => {
    const open = Array.from(document.querySelectorAll('.modal-bg:not(.hidden)'));
    if (open.length) { open[open.length - 1].classList.add('hidden'); return; }
    if (!$('page-home')?.classList.contains('active')) { goTab('home'); return; }
    exitAndroidApp();
  });

  void syncAll(false);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { void boot(); });
else void boot();
