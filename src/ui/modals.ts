import { appState, $, esc } from '../core/state';
import { acquireScreenWakeLock, toast } from '../core/native-bridge';
import { captureOpticalCertificate } from '../awards/optical-certificate';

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

export function bindKeyboardShortcuts(handlers: {
  onSearch: () => void;
  onUndo: () => void;
  onCloseTopModal: () => void;
  onSwitchTab?: (tabId: string) => void;
  onQuickSave?: () => void;
}): void {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'k') {
      e.preventDefault();
      handlers.onSearch();
    } else if ((e.ctrlKey || e.metaKey) && k === 's' && handlers.onQuickSave) {
      e.preventDefault();
      handlers.onQuickSave();
    } else if (e.altKey && handlers.onSwitchTab && ['1', '2', '3', '4', '5'].includes(e.key)) {
      e.preventDefault();
      const map: Record<string, string> = { '1': 'home', '2': 'studio', '3': 'exams', '4': 'results', '5': 'settings' };
      handlers.onSwitchTab(map[e.key]);
    } else if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !document.activeElement?.getAttribute('contenteditable')) {
        e.preventDefault();
        handlers.onUndo();
      }
    } else if (e.key === 'Escape') {
      handlers.onCloseTopModal();
    }
  });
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
  openWebResearch?: (initialQuery?: string) => void;
  openBackupHistory?: () => void;
  openQuickModes?: () => void;
}): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = 'لوحة الأوامر والبحث الشامل (Ctrl+K)';
  b.innerHTML = '';
  const inp = document.createElement('input');
  inp.id = 'g-q';
  inp.className = 'input mb-10';
  inp.type = 'text';
  inp.placeholder = 'ابحث عن طالب، اختبار، مشروع، أو أمر سريع...';
  const box = document.createElement('div');
  b.append(inp, box);
  $('modal-sheet')?.classList.remove('hidden');

  const quickCmds: Array<{ label: string; run: () => void }> = [
    ...(actions.openWebResearch ? [{ label: '🌐 بحث ذكي حي في الإنترنت (بمصادر موثّقة)', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openWebResearch?.(inp.value.trim()); } }] : []),
    ...(actions.openBackupHistory ? [{ label: '🛡️ خزنة النسخ الاحتياطية ونقاط الأمان المحلية', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openBackupHistory?.(); } }] : []),
    ...(actions.openQuickModes ? [{ label: '⚡ أوضاع الجلسة السريعة وتخصيص لوحة الرئيسية', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openQuickModes?.(); } }] : []),
    { label: 'أمر سريع: إنشاء اختبار 3 مستويات جديد', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.goTab('exams'); } },
    { label: 'أمر سريع: قاعدة بيانات الطلاب وتصحيح/دمج الأسماء', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openStudentDirectory?.(); } },
    { label: 'أمر سريع: تصدير الكشف التراكمي الشامل صورة 8K', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.exportCumulative8K?.(); } },
    { label: 'أمر سريع: عرض منصة الشرف 3D للأوائل', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openPodium(); } },
    { label: 'أمر سريع: استوديو الشهادات والأوسمة المهارية', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openAwardDemo(); } },
    { label: 'أمر سريع: تبديل الوضع البسيط / الوضع الاحترافي', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.toggleUiMode?.(); } },
    { label: 'أمر سريع: فحص صحة المنظومة والسحابة', run: () => { $('modal-sheet')?.classList.add('hidden'); actions.openDiagnostics(); } }
  ];

  const renderMatches = () => {
    const q = inp.value.trim().toLowerCase();
    box.innerHTML = '';
    quickCmds.filter((c) => !q || c.label.toLowerCase().includes(q)).forEach((c) => {
      const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
      row.innerHTML = '<span><strong>' + esc(c.label) + '</strong></span><span class="badge b-primary">تنفيذ</span>';
      row.onclick = c.run; box.appendChild(row);
    });
    if (q) {
      appState.results.filter((r) => r.studentName.toLowerCase().includes(q)).slice(0, 6).forEach((r) => {
        const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
        row.innerHTML = '<span>طالب: <strong>' + esc(r.studentName) + '</strong></span><span class="badge b-ok">' + r.percentage + '%</span>';
        row.onclick = () => { $('modal-sheet')?.classList.add('hidden'); actions.openStudentProfile?.(r.studentName); };
        box.appendChild(row);
      });
      appState.exams.filter((e) => e.title.toLowerCase().includes(q)).slice(0, 5).forEach((e) => {
        const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
        row.innerHTML = '<span>اختبار: <strong>' + esc(e.title) + '</strong></span><span class="badge b-accent">' + (e.submissionsCount || 0) + '</span>';
        row.onclick = () => { $('modal-sheet')?.classList.add('hidden'); actions.openExamResults?.(e.examId); };
        box.appendChild(row);
      });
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
