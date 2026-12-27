import { appState, $, esc, normAr } from '../core/state';
import { idbGet } from '../core/idb';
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
  return normAr(s);
}

/**
 * Hybrid Arabic Lexical Scorer (BM25-inspired multi-term token matching + exact/prefix boost).
 * Ranks local students, exams, rosters & question bank by genuine Arabic relevance.
 */
export function scoreArabicHybridMatch(rawQuery: string, targetText: string): number {
  const q = normSearchAr(rawQuery);
  const t = normSearchAr(targetText);
  if (!q || !t) return 0;
  if (t === q) return 100;
  if (t.startsWith(q)) return 88;
  if (t.includes(q)) return 74;
  const qTokens = q.split(/\s+/).filter((w) => w.length >= 2);
  if (!qTokens.length) return 0;
  const tTokens = t.split(/\s+/).filter(Boolean);
  let matched = 0;
  let exactBonus = 0;
  qTokens.forEach((qt) => {
    if (tTokens.some((tt) => tt === qt)) { matched++; exactBonus += 6; }
    else if (tTokens.some((tt) => tt.startsWith(qt) || tt.includes(qt))) { matched++; }
  });
  if (matched === 0) return 0;
  const coverage = matched / qTokens.length;
  return Math.min(70, Math.round(coverage * 56 + exactBonus));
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

const SAVED_SEARCH_KEY = 'tawhid_saved_searches_v1';

function loadSavedSearches(): string[] {
  try {
    const arr = JSON.parse(localStorage.getItem(SAVED_SEARCH_KEY) || '[]');
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string' && x.trim()).slice(0, 6) : [];
  } catch (_) { return []; }
}

function toggleSavedSearchTerm(term: string): boolean {
  const clean = term.trim().slice(0, 40);
  if (!clean) return false;
  const cur = loadSavedSearches();
  const exists = cur.includes(clean);
  const next = exists ? cur.filter((x) => x !== clean) : [clean, ...cur].slice(0, 6);
  try { localStorage.setItem(SAVED_SEARCH_KEY, JSON.stringify(next)); } catch (_) {}
  return !exists;
}

export function highlightArabicMatch(text: string, rawQuery: string): string {
  const safe = esc(text || '');
  const terms = String(rawQuery || '').trim().split(/\s+/).filter((w) => w.length >= 2);
  if (!terms.length) return safe;
  let out = safe;
  terms.slice(0, 4).forEach((term) => {
    const escapedTerm = esc(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      out = out.replace(new RegExp('(' + escapedTerm + ')', 'gi'), '<mark class="cmd-hl">$1</mark>');
    } catch (_) {}
  });
  return out;
}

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
  let cachedCards: Array<{ id?: string; title?: string; subject?: string }> = [];
  void idbGet<{ key: string; list?: Array<{ id?: string; title?: string; subject?: string }> }>('kv', 'edu_card_gallery_v1').then((rec) => { if (rec && Array.isArray(rec.list)) cachedCards = rec.list; }).catch(() => {});
  type CommandSearchScope = 'all' | 'students' | 'exams' | 'rosters' | 'qbank' | 'cards';
  let activeScope: CommandSearchScope = 'all';
  const scopeStrip = document.createElement('div');
  scopeStrip.id = 'g-scope-strip';
  scopeStrip.className = 'h-strip';
  scopeStrip.style.marginBottom = '8px';
  const scopes: Array<{ id: CommandSearchScope; label: string }> = [
    { id: 'all', label: 'الكل' },
    { id: 'students', label: 'الطلاب' },
    { id: 'exams', label: 'الاختبارات' },
    { id: 'rosters', label: 'الصفوف' },
    { id: 'qbank', label: 'بنك الأسئلة' },
    { id: 'cards', label: 'البطاقات' }
  ];
  const drawScopeChips = () => {
    scopeStrip.innerHTML = '';
    scopes.forEach((sc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (activeScope === sc.id ? ' active' : '');
      btn.textContent = sc.label;
      btn.onclick = () => { activeScope = sc.id; drawScopeChips(); renderMatches(); };
      scopeStrip.appendChild(btn);
    });
  };
  const box = document.createElement('div');
  b.append(inp, scopeStrip, box);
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

      const saved = loadSavedSearches();
      if (saved.length) {
        const svWrap = document.createElement('div');
        svWrap.className = 'h-strip';
        svWrap.style.marginBottom = '8px';
        saved.forEach((sv) => {
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'chip-btn active';
          sb.textContent = '📌 ' + sv;
          sb.onclick = () => { inp.value = sv; renderMatches(); };
          svWrap.appendChild(sb);
        });
        box.appendChild(svWrap);
      }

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
      const pinBar = document.createElement('div');
      pinBar.style.cssText = 'display:flex;justify-content:flex-end;margin-bottom:6px;';
      const isPinned = loadSavedSearches().includes(rawQ);
      const pinBtn = document.createElement('button');
      pinBtn.id = 'g-pin-search-btn';
      pinBtn.type = 'button';
      pinBtn.className = 'btn btn-outline btn-xs';
      pinBtn.textContent = isPinned ? '📌 إزالة من المحفوظات' : '📌 حفظ هذا البحث';
      pinBtn.onclick = () => { toggleSavedSearchTerm(rawQ); renderMatches(); };
      pinBar.appendChild(pinBtn);
      box.appendChild(pinBar);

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

      if (activeScope === 'all' || activeScope === 'students') {
        appState.results
          .map((r) => ({ r, sc: scoreArabicHybridMatch(rawQ, r.studentName + ' ' + r.examTitle) }))
          .filter((x) => x.sc > 0)
          .sort((a, b) => b.sc - a.sc)
          .slice(0, 6)
          .forEach(({ r, sc }) => {
            matchCount++;
            const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
            row.innerHTML = '<span>[طالب محلي] <strong>' + highlightArabicMatch(r.studentName, rawQ) + '</strong> <small class="muted">(' + sc + '%)</small></span><span class="badge b-ok">' + r.percentage + '%</span>';
            row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.openStudentProfile?.(r.studentName); };
            box.appendChild(row);
          });
      }
      if (activeScope === 'all' || activeScope === 'exams') {
        appState.exams
          .map((e) => ({ e, sc: scoreArabicHybridMatch(rawQ, e.title + ' ' + (e.subject || '')) }))
          .filter((x) => x.sc > 0)
          .sort((a, b) => b.sc - a.sc)
          .slice(0, 5)
          .forEach(({ e }) => {
            matchCount++;
            const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
            row.innerHTML = '<span>[اختبار محلي] <strong>' + highlightArabicMatch(e.title, rawQ) + '</strong></span><span class="badge b-accent">' + (e.submissionsCount || 0) + '</span>';
            row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.openExamResults?.(e.examId); };
            box.appendChild(row);
          });
      }
      if (activeScope === 'all' || activeScope === 'rosters') {
        (appState.rosters || [])
          .map((ro) => ({ ro, sc: scoreArabicHybridMatch(rawQ, ro.name + ' ' + (ro.names || []).join(' ')) }))
          .filter((x) => x.sc > 0)
          .sort((a, b) => b.sc - a.sc)
          .slice(0, 4)
          .forEach(({ ro }) => {
            matchCount++;
            const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
            row.innerHTML = '<span>[صف محلي] <strong>' + esc(ro.name) + '</strong></span><span class="badge b-primary">' + (ro.names || []).length + ' طالب</span>';
            row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.goTab('settings'); };
            box.appendChild(row);
          });
      }
      if (activeScope === 'all' || activeScope === 'qbank') {
        (appState.qBank || [])
          .map((qb) => ({ qb, sc: scoreArabicHybridMatch(rawQ, qb.text + ' ' + (qb.subject || '')) }))
          .filter((x) => x.sc > 0)
          .sort((a, b) => b.sc - a.sc)
          .slice(0, 4)
          .forEach(({ qb }) => {
            matchCount++;
            const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
            row.innerHTML = '<span>[بنك الأسئلة] <strong>' + esc(qb.text.slice(0, 56)) + '</strong></span><span class="badge b-warn">' + esc(qb.subject || 'سؤال') + '</span>';
            row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.goTab('exams'); };
            box.appendChild(row);
          });
      }
      if (activeScope === 'all' || activeScope === 'cards') {
        cachedCards
          .map((cd) => ({ cd, sc: scoreArabicHybridMatch(rawQ, (cd.title || '') + ' ' + (cd.subject || '')) }))
          .filter((x) => x.sc > 0)
          .sort((a, b) => b.sc - a.sc)
          .slice(0, 4)
          .forEach(({ cd }) => {
            matchCount++;
            const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
            row.innerHTML = '<span>[بطاقة تعليمية] <strong>' + highlightArabicMatch(cd.title || 'بطاقة', rawQ) + '</strong></span><span class="badge b-primary">' + esc(cd.subject || 'استوديو') + '</span>';
            row.onclick = () => { saveSearchHistoryTerm(rawQ); $('modal-sheet')?.classList.add('hidden'); actions.goTab('studio'); };
            box.appendChild(row);
          });
      }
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
  drawScopeChips();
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
