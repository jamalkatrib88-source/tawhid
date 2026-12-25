import { appState, $, esc } from '../core/state';
import { acquireScreenWakeLock, toast } from '../core/native-bridge';
import { captureOpticalCertificate } from '../awards/optical-certificate';
import { interpretNaturalArabicQuery } from '../analytics/smart-insights';

export function setTopProgress(on: boolean): void {
  $('top-progress')?.classList.toggle('hidden', !on);
}

export function renderHomeSkeleton(): void {
  const rec = $('home-recent');
  if (!rec || appState.results.length > 0) return;
  rec.innerHTML =
    '<div class="skel-card"><div class="skel-line w60"></div><div class="skel-line w85"></div><div class="skel-line w40"></div></div>' +
    '<div class="skel-card"><div class="skel-line w60"></div><div class="skel-line w85"></div><div class="skel-line w40"></div></div>';
}

function normSearchAr(s: string): string {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}

export function bindKeyboardShortcuts(handlers: {
  onSearch: () => void;
  onUndo: () => void;
  onRedo?: () => void;
  onQuickSave?: () => void;
  onSwitchTab?: (tabId: string) => void;
  onCloseTopModal: () => void;
}): void {
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const tag = (document.activeElement?.tagName || '').toUpperCase();
    const editing = tag === 'INPUT' || tag === 'TEXTAREA' || Boolean(document.activeElement?.getAttribute('contenteditable'));
    if ((e.ctrlKey || e.metaKey) && key === 'k') {
      e.preventDefault();
      handlers.onSearch();
    } else if ((e.ctrlKey || e.metaKey) && key === 's') {
      e.preventDefault();
      handlers.onQuickSave?.();
    } else if ((e.ctrlKey || e.metaKey) && (key === 'y' || (key === 'z' && e.shiftKey))) {
      if (!editing) {
        e.preventDefault();
        handlers.onRedo?.();
      }
    } else if ((e.ctrlKey || e.metaKey) && key === 'z' && !e.shiftKey) {
      if (!editing) {
        e.preventDefault();
        handlers.onUndo();
      }
    } else if (e.altKey && !e.ctrlKey && !e.metaKey && (['1', '2', '3', '4', '5'].includes(e.key) || ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code))) {
      const map: Record<string, string> = { '1': 'home', '2': 'studio', '3': 'exams', '4': 'results', '5': 'settings', Digit1: 'home', Digit2: 'studio', Digit3: 'exams', Digit4: 'results', Digit5: 'settings' };
      e.preventDefault();
      handlers.onSwitchTab?.(map[e.key] || map[e.code]);
    } else if (e.key === 'Escape') {
      handlers.onCloseTopModal();
    }
  });
}


const SEARCH_HIST_KEY = 'tawhid_search_hist_v1';
function loadSearchHistory(): string[] {
  try {
    const arr = JSON.parse(localStorage.getItem(SEARCH_HIST_KEY) || '[]') as unknown;
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 6) : [];
  } catch (_) {
    return [];
  }
}
function saveSearchHistoryTerm(term: string): void {
  const t = String(term || '').trim().slice(0, 40);
  if (t.length < 2) return;
  try {
    const prev = loadSearchHistory().filter((x) => x !== t);
    localStorage.setItem(SEARCH_HIST_KEY, JSON.stringify([t, ...prev].slice(0, 6)));
  } catch (_) {}
}

export function openCommandPalette(actions: {
  goTab: (t: string) => void;
  openAwardDemo: () => void;
  openPodium: () => void;
  openDiagnostics: () => void;
  openStudentDirectory?: () => void;
  exportCumulative8K?: () => void;
  toggleUiMode?: () => void;
  openStudentProfile?: (name: string) => void;
  openExamResults?: (examId: string) => void;
  openExperienceCenter?: () => void;
  openBackupVault?: () => void;
  toggleFocus?: () => void;
  openWebResearch?: (initialQuery?: string) => void;
  openDashCustomizer?: () => void;
}): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = 'لوحة الأوامر والبحث الشامل (Ctrl+K)';
  b.innerHTML = '';
  const inp = document.createElement('input');
  inp.id = 'g-q';
  inp.className = 'input mb-10';
  inp.type = 'text';
  inp.placeholder = 'اسأل بالعربية: «المتفوقين»، «تحت 60»، «خروج»، «ملخص» أو ابحث عن طالب...';
  const box = document.createElement('div');
  b.append(inp, box);
  $('modal-sheet')?.classList.remove('hidden');

  const quickCmds: Array<{ label: string; run: () => void }> = [
    { label: 'أمر سريع: إنشاء اختبار 3 مستويات جديد', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.goTab('exams'); } },
    { label: 'أمر سريع: قاعدة بيانات الطلاب وتصحيح/دمج الأسماء', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openStudentDirectory?.(); } },
    { label: 'أمر سريع: تصدير الكشف التراكمي الشامل صورة 8K', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.exportCumulative8K?.(); } },
    { label: 'أمر سريع: عرض منصة الشرف 3D للأوائل', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openPodium(); } },
    { label: 'أمر سريع: استوديو الشهادات والأوسمة المهارية', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openAwardDemo(); } },
    { label: 'أمر سريع: تبديل الوضع البسيط / الوضع الاحترافي', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.toggleUiMode?.(); } },
    { label: 'أمر سريع: استوديو البطاقات التعليمية (16 سمة × 8 أنماط)', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.goTab('studio'); } },
    { label: 'أمر سريع: مركز الصوت والودجات والأيقونات 3D', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openExperienceCenter?.(); } },
    { label: 'أمر سريع: خزنة نقاط الأمان والنسخ الاحتياطي', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openBackupVault?.(); } },
    { label: 'أمر سريع: بحث معرفي موثّق عبر الإنترنت (بالمصادر)', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openWebResearch?.(); } },
    { label: 'أمر سريع: تخصيص أقسام الشاشة الرئيسية', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openDashCustomizer?.(); } },
    { label: 'أمر سريع: تبديل وضع التركيز الصافي', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.toggleFocus?.(); } },
    { label: 'أمر سريع: فحص صحة المنظومة والسحابة', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openDiagnostics(); } }
  ];

  const renderMatches = () => {
    const rawQ = inp.value.trim();
    const q = normSearchAr(rawQ);
    box.innerHTML = '';

    if (!q) {
      const sugWrap = document.createElement('div');
      sugWrap.className = 'h-strip';
      sugWrap.style.marginBottom = '8px';
      ['المتفوقين 85%+', 'تحت درجة النجاح', 'أوراق بها خروج', 'ملخص الأداء'].forEach((sq) => {
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'chip-btn';
        sb.textContent = sq;
        sb.onclick = () => { inp.value = sq; renderMatches(); };
        sugWrap.appendChild(sb);
      });
      box.appendChild(sugWrap);

      const hist = loadSearchHistory();
      if (hist.length) {
        const hWrap = document.createElement('div');
        hWrap.className = 'h-strip';
        hWrap.style.marginBottom = '8px';
        hist.forEach((h) => {
          const ch = document.createElement('button');
          ch.type = 'button';
          ch.className = 'chip-btn';
          ch.textContent = '🕒 ' + h;
          ch.onclick = () => { inp.value = h; renderMatches(); };
          hWrap.appendChild(ch);
        });
        const clr = document.createElement('button');
        clr.type = 'button';
        clr.className = 'chip-btn';
        clr.textContent = '✕ مسح السجل';
        clr.onclick = () => { try { localStorage.removeItem(SEARCH_HIST_KEY); } catch (_) {} renderMatches(); };
        hWrap.appendChild(clr);
        box.appendChild(hWrap);
      }
    }

    let matchCount = 0;
    quickCmds.filter((c) => !q || normSearchAr(c.label).includes(q)).forEach((c) => {
      matchCount++;
      const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
      row.innerHTML = '<span><strong>' + esc(c.label) + '</strong></span><span class="badge b-primary">أمر</span>';
      row.onclick = () => { if (rawQ) saveSearchHistoryTerm(rawQ); c.run(); };
      box.appendChild(row);
    });
    if (q) {
      const passMark = Number(appState.settings.defaultPassMark || 60);
      const nlAns = interpretNaturalArabicQuery(rawQ, appState.exams || [], appState.results || [], passMark);
      if (nlAns) {
        matchCount++;
        const card = document.createElement('div');
        card.className = 'cmd-ai-card';
        card.innerHTML =
          '<div class="cmd-ai-hd"><span>' + esc(nlAns.headline) + '</span><span class="badge b-primary">تحليل ذكي محلي</span></div>' +
          '<div class="cmd-ai-sub">' + esc(nlAns.explanation) + '</div>';
        nlAns.matches.slice(0, 5).forEach((mr) => {
          const rRow = document.createElement('div');
          rRow.className = 'st-row';
          rRow.style.cursor = 'pointer';
          rRow.style.marginTop = '5px';
          rRow.innerHTML = '<span><strong>' + esc(mr.studentName) + '</strong> <small class="muted">(' + esc(mr.examTitle) + ')</small></span><span class="badge ' + ((Number(mr.percentage) || 0) >= passMark ? 'b-ok' : 'b-warn') + '">' + mr.percentage + '%</span>';
          rRow.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.openStudentProfile?.(mr.studentName); };
          card.appendChild(rRow);
        });
        box.appendChild(card);
      }

      appState.results.filter((r) => normSearchAr(r.studentName).includes(q)).slice(0, 6).forEach((r) => {
        matchCount++;
        const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
        row.innerHTML = '<span>[طالب محلي] <strong>' + esc(r.studentName) + '</strong></span><span class="badge b-ok">' + r.percentage + '%</span>';
        row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.openStudentProfile?.(r.studentName); };
        box.appendChild(row);
      });
      appState.exams.filter((e) => normSearchAr(e.title).includes(q)).slice(0, 5).forEach((e) => {
        matchCount++;
        const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
        row.innerHTML = '<span>[اختبار محلي] <strong>' + esc(e.title) + '</strong></span><span class="badge b-accent">' + (e.submissionsCount || 0) + '</span>';
        row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.openExamResults?.(e.examId); };
        box.appendChild(row);
      });
      (appState.rosters || []).filter((ro) => normSearchAr(ro.name).includes(q) || (ro.students || []).some((s) => normSearchAr(s).includes(q))).slice(0, 4).forEach((ro) => {
        matchCount++;
        const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
        row.innerHTML = '<span>[صف محلي] <strong>' + esc(ro.name) + '</strong></span><span class="badge b-primary">' + (ro.students || []).length + ' طالب</span>';
        row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.goTab('settings'); };
        box.appendChild(row);
      });
      (appState.qBank || []).filter((qb) => normSearchAr(qb.text).includes(q) || normSearchAr(qb.subject || '').includes(q)).slice(0, 4).forEach((qb) => {
        matchCount++;
        const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
        row.innerHTML = '<span>[بنك الأسئلة] <strong>' + esc(qb.text.slice(0, 56)) + '</strong></span><span class="badge b-warn">' + esc(qb.subject || 'سؤال') + '</span>';
        row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.goTab('exams'); };
        box.appendChild(row);
      });
      if (matchCount === 0) {
        box.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: 'لا توجد نتائج محلية مطابقة لـ «' + rawQ + '».' }));
      }
      if (actions.openWebResearch && rawQ.length >= 3) {
        const webRow = document.createElement('div');
        webRow.className = 'st-row';
        webRow.style.cursor = 'pointer';
        webRow.style.marginTop = '8px';
        webRow.innerHTML = '<span>بحث عبر الإنترنت بالمصادر عن: <strong>' + esc(rawQ.slice(0, 42)) + '</strong></span><span class="badge b-accent">بحث إنترنت حي</span>';
        webRow.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.openWebResearch?.(rawQ); };
        box.appendChild(webRow);
      }
    }
  };
  renderMatches();
  inp.focus();
  inp.oninput = renderMatches;
}

export function openOnboardingWizard(onGoSettings: () => void): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = 'معالج الإعداد السريع (3 خطوات)';
  const hasApi = !!appState.settings.geminiKey || appState.settings.useServerGeminiKey;
  const hasAdmin = !!appState.settings.adminKey;
  b.innerHTML =
    '<div class="q-card"><strong>1. مفتاح Google Gemini API:</strong> <span class="badge ' + (hasApi ? 'b-ok' : 'b-warn') + '">' + (hasApi ? 'مُفعّل ✓' : 'مطلوب للذكاء') + '</span><p class="muted mt-8">يتيح توليد الأسئلة الملتزمة بصلب الدرس وتشكيلها وتدقيقها آلياً.</p></div>' +
    '<div class="q-card"><strong>2. كلمة مرور المعلم السرية ورابط Apps Script:</strong> <span class="badge ' + (hasAdmin ? 'b-ok' : 'b-bad') + '">' + (hasAdmin ? 'متصل ✓' : 'مطلوب للسحابة') + '</span><p class="muted mt-8">يجلب كل اختباراتك ونتائج طلابك من جدول Google Sheets تلقائياً.</p></div>' +
    '<div class="q-card"><strong>3. توقيعك الخطّي وهوية المدرسة:</strong> <span class="badge ' + (appState.settings.signatureDataUrl ? 'b-ok' : 'b-primary') + '">' + (appState.settings.signatureDataUrl ? 'محفوظ ✓' : 'اختياري') + '</span><p class="muted mt-8">يُطبع توقيعك الحقيقي على جميع الشهادات والبطاقات التشجيعية تلقائياً.</p></div>';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn btn-primary btn-block';
  btn.textContent = 'الانتقال للإعدادات وإتمام الربط الآن';
  btn.onclick = () => { $('modal-sheet')?.classList.add('hidden'); onGoSettings(); };
  b.appendChild(btn);
  $('modal-sheet')?.classList.remove('hidden');
}

export async function openClassroomProjector(_source: 'award' = 'award'): Promise<void> {
  const bg = $('modal-projector'), img = $<HTMLImageElement>('proj-img'), lbl = $('proj-lbl');
  if (!bg || !img) return;
  setTopProgress(true);
  try {
    if (!appState.awardTarget) { toast('افتح شهادة أو منصة شرف أولاً.'); return; }
    const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
    const out = await captureOpticalCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage, 'image/png', 1.6);
    img.src = out.dataUrl;
    if (lbl) lbl.textContent = 'عرض السبورة الصفّية — التكريم ومنصة الشرف';
    bg.classList.remove('hidden');
    void acquireScreenWakeLock();
  } finally {
    setTopProgress(false);
  }
}
