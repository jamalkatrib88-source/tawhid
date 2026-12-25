import { ICONS } from './icons';

export function buildShellMarkup(): string {
  return `
  <div id="top-progress" class="top-progress hidden"></div>
  <div id="app-lock" class="lock-overlay hidden">
    <div class="lock-box">
      <div style="color:var(--accent);margin-bottom:10px;">${ICONS.lock}</div>
      <h2 style="margin:0 0 6px;font-size:1.1rem;font-weight:900;">التطبيق مقفول</h2>
      <p class="muted" style="margin-bottom:14px;">أدخل رمز القفل الشخصي للمتابعة</p>
      <input id="lock-pin-in" class="input ltr" type="password" inputmode="numeric" maxlength="8" placeholder="••••" style="text-align:center;font-size:1.25rem;letter-spacing:4px;margin-bottom:12px;" />
      <button class="btn btn-primary btn-block" style="margin-bottom:8px;" type="button" onclick="App.unlockApp()">فتح التطبيق</button>
      <button class="btn btn-outline btn-block btn-xs" type="button" onclick="App.recoverPinWithCloudKey()">نسيت الرمز؟ فتح بكلمة مرور السحابة</button>
    </div>
  </div>

  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand-grp">
        <div class="brand-emblem">${ICONS.shield}</div>
        <div class="brand-info">
          <div class="brand-title-row">
            <h1 class="brand-title" id="hdr-school">مدرسة التوحيد</h1>
            <span class="ver-pill">v90.0</span>
          </div>
          <p class="brand-sub"><span id="net-dot" class="status-dot"></span><span id="hdr-teacher">جمال خالد قطريب • v90.0</span></p>
        </div>
      </div>
      <div class="top-actions">
        <button id="btn-quick-modes" class="icon-btn accent" type="button" onclick="App.openQuickModes()" title="أوضاع الجلسة السريعة" aria-label="أوضاع الجلسة السريعة">${ICONS.bolt}</button>
        <button id="btn-global-search" class="icon-btn" type="button" onclick="App.openGlobalSearch()" title="بحث شامل" aria-label="بحث شامل">${ICONS.search}</button>
        <button id="btn-sync" class="icon-btn" type="button" onclick="App.syncAll(true)" title="مزامنة سحابية" aria-label="مزامنة سحابية">${ICONS.sync}</button>
        <button id="btn-settings-top" class="icon-btn" type="button" onclick="App.goTab('settings')" title="الإعدادات" aria-label="الإعدادات">${ICONS.gear}</button>
      </div>
    </div>
  </header>

  <main class="shell">
    <div id="offline-status-bar" class="offline-bar hidden" role="status" aria-live="polite">
      <span id="offline-status-txt">📡 وضع العمل دون إنترنت مفعّل</span>
      <button id="offline-sync-now-btn" class="btn btn-primary btn-xs hidden" type="button" onclick="App.triggerPendingSyncNow()">🔄 مزامنة الآن</button>
    </div>
    <div id="ctx-crumb" class="ctx-crumb">
      <div class="ctx-crumb-path" id="ctx-crumb-txt">أنت هنا: <strong>الرئيسية</strong></div>
      <div class="ctx-crumb-acts">
        <button id="btn-ui-mode" class="mode-pill" type="button" onclick="App.toggleUiMode()">الوضع البسيط</button>
        <button id="btn-crumb-home" class="btn btn-outline btn-xs hidden" type="button" onclick="App.goTab('home')">الرئيسية</button>
      </div>
    </div>
  
  <button id="btn-scroll-top" class="scroll-top-fab hidden" type="button" onclick="App.scrollToTopSmooth()" aria-label="العودة للأعلى">↑</button>
  <button id="btn-exit-focus" class="focus-exit-fab hidden" type="button" onclick="App.toggleFocusMode()">↩ إنهاء وضع التركيز</button>

  <!-- Quick Session Modes Modal -->
  <div id="modal-quick-modes" class="modal-bg hidden" onclick="if(event.target===this)App.closeModal('modal-quick-modes')">
    <div class="modal-card">
      <div class="card-hd" style="border-bottom:2px solid var(--border);padding-bottom:10px;margin-bottom:12px;">
        <h3 class="card-ttl">⚡ أوضاع الجلسة السريعة والعرض 3D</h3>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-quick-modes')">إغلاق</button>
      </div>
      <div class="muted" style="font-size:0.75rem;margin-bottom:12px;">مفاتيح فورية لتبديل السمات الـ 20 والحركة والأداء لمدرسة التوحيد بلمسة واحدة.</div>
      <div class="qm-grid">
        <button id="qm-dark" class="qm-tile" type="button" onclick="App.toggleDarkLightQuick()">
          <span class="qm-tile-title">🌙 التبديل لليلي / الفاتح</span>
          <span id="qm-dark-sub" class="qm-tile-sub">تبديل فوري للمظهر</span>
        </button>
        <button id="qm-3d" class="qm-tile on" type="button" onclick="App.toggleUi3dCards()">
          <span class="qm-tile-title">🧊 نوافذ وبطاقات 3D</span>
          <span id="qm-3d-sub" class="qm-tile-sub">طافية نافرة 3D ✓</span>
        </button>
        <button id="qm-perf" class="qm-tile" type="button" onclick="App.togglePerfMode()">
          <span class="qm-tile-title">🚀 وضع الأداء الفائق</span>
          <span id="qm-perf-sub" class="qm-tile-sub">حركة سلسة 60fps</span>
        </button>
        <button id="qm-trans" class="qm-tile on" type="button" onclick="App.cycleUiTransition()">
          <span class="qm-tile-title">🎞️ آثار الانتقال والتمرير</span>
          <span id="qm-trans-sub" class="qm-tile-sub">انزلاق 3D ناعم</span>
        </button>
        <button id="qm-swipe" class="qm-tile on" type="button" onclick="App.toggleSwipeTabs()">
          <span class="qm-tile-title">👆 سحب أفقي بين التبويبات</span>
          <span id="qm-swipe-sub" class="qm-tile-sub">مفعّل ✓</span>
        </button>
        <button id="qm-focus" class="qm-tile" type="button" onclick="App.toggleFocusMode()">
          <span class="qm-tile-title">📖 وضع القراءة والتركيز</span>
          <span id="qm-focus-sub" class="qm-tile-sub">إخفاء الأشرطة للتركيز التام</span>
        </button>
      </div>
      <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:12px;">
        <div style="font-weight:900;font-size:0.8rem;margin-bottom:6px;">🧩 تخصيص أقسام الشاشة الرئيسية (اختياري):</div>
        <div class="dash-pref-grid">
          <button id="dp-quickLaunch" class="qm-tile on" style="padding:8px 10px;" type="button" onclick="App.toggleDashboardSection('quickLaunch')"><span class="qm-tile-title">⚡ بطاقة الإطلاق السريع</span></button>
          <button id="dp-bento" class="qm-tile on" style="padding:8px 10px;" type="button" onclick="App.toggleDashboardSection('bento')"><span class="qm-tile-title">🗂️ البلاطات الأربع</span></button>
          <button id="dp-pulse" class="qm-tile on" style="padding:8px 10px;" type="button" onclick="App.toggleDashboardSection('pulse')"><span class="qm-tile-title">📊 نبض الصف والأوائل</span></button>
          <button id="dp-recent" class="qm-tile on" style="padding:8px 10px;" type="button" onclick="App.toggleDashboardSection('recent')"><span class="qm-tile-title">🕒 أحدث النتائج</span></button>
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
        <span style="font-weight:900;font-size:0.8rem;">🎨 اختيار سريع من 20 سمة 3D حديثة:</span>
        <button class="btn btn-gold btn-xs" type="button" onclick="App.closeModal('modal-quick-modes');App.openAppearanceAndIcons()">🌙 الأيقونات الـ 20</button>
      </div>
      <div id="qm-theme-mini" class="theme-grid" style="max-height:220px;overflow-y:auto;"></div>
    </div>
  </div>

  <!-- ==================== 1. الرئيسية ==================== -->
    <section id="page-home" class="page active">
      <div id="judge-banner" class="alert alert-warn hidden">
        <div style="font-weight:900;margin-bottom:4px;">وضع العرض التحكيمي مُفعّل — بياناتك الحقيقية محفوظة بأمان.</div>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleJudgeDemoMode()">إيقاف العرض واستعادة بياناتي</button>
      </div>
      <div id="warn-api" class="alert alert-warn hidden">لم تُدخل مفتاح <strong>Google Gemini API</strong> بعد — افتح <strong>الإعدادات</strong> لإضافته.</div>
      <div id="warn-admin" class="alert alert-bad hidden">أدخل <strong>كلمة مرور المعلم السرية</strong> و<strong>رابط خادم Apps Script</strong> لجلب اختباراتك ونتائجك. <button class="btn btn-outline btn-xs mt-8" type="button" onclick="App.openOnboardingWizard()">فتح معالج الإعداد السريع</button></div>
      <div id="warn-sync-err" class="alert alert-bad hidden"></div>

      <div id="home-sec-quick" class="hero-panel">
        <div class="hero-top">
          <h2 class="hero-h">إنشاء اختبار جديد بضغطة</h2>
          <span class="badge b-primary" id="home-model-badge">gemini-3.5-flash-lite</span>
        </div>
        <p class="muted">اكتب عنوان الدرس أو صوّر صفحة الكتاب لبدء التوليد المباشر:</p>
        <input id="home-topic" class="hero-input" type="text" placeholder="مثال: اجتنبوا السبع الموبقات، الكسور والتناسب..." />
        <input id="home-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
        <div class="btn-row">
          <button class="btn btn-primary btn-sm" type="button" onclick="App.quickLaunchExam()">${ICONS.exam} اختبار 3 مستويات</button>
          <button class="btn btn-gold btn-sm" type="button" onclick="App.quickLaunchCards()">🎨 استوديو البطاقات</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="App.openWebResearchModal()">🌐 بحث حي بمصادر</button>
        </div>
      </div>

      <div id="home-widgets-rack" class="hw-rack" data-wstyle="medium"></div>

      <div id="home-sec-bento" class="bento-launch">
        <button class="bento-tile t-exam" type="button" onclick="App.goTab('exams');App.setExamsView('bank')">
          <span class="bento-svg">${ICONS.book}</span>
          <span class="bento-t">بنك الاختبارات</span>
          <span class="bento-s">تعديل، معاينة، وروابط الطلاب</span>
        </button>
        <button class="bento-tile t-dir" type="button" onclick="App.goTab('results');App.setResultsView('classes')">
          <span class="bento-svg">${ICONS.users}</span>
          <span class="bento-t">الطلاب وكشف 8K</span>
          <span class="bento-s">سجل شامل ودمج الأسماء</span>
        </button>
        <button class="bento-tile t-award" type="button" onclick="App.goTab('results');App.setResultsView('lms')">
          <span class="bento-svg">${ICONS.star}</span>
          <span class="bento-t">الحضور والنجوم</span>
          <span class="bento-s">تحضير يومي وتقرير واتساب</span>
        </button>
        <button class="bento-tile t-studio" type="button" onclick="App.openDemoAwardStudio()">
          <span class="bento-svg">${ICONS.trophy}</span>
          <span class="bento-t">شهادات هارفارد 2027</span>
          <span class="bento-s">بطاقات تكريم ومنصة الشرف</span>
        </button>
      </div>

      <div id="home-levels-hub" class="card">
        <div class="card-hd">
          <h3 class="card-ttl">✨ منظومة التطوير الشاملة (المستويات 1–4)</h3>
          <span class="badge b-ok" id="home-net-pill">متصل • Offline-First ✓</span>
        </div>
        <div class="l4-hub-grid">
          <button class="l4-hub-tile" type="button" onclick="App.openAppearanceAndIcons()">
            <span class="l4-svg">${ICONS.crescent}</span><span class="l4-hub-title">المظهر 3D والأيقونات</span>
            <span class="l4-hub-sub">20 سمة 3D • 20 أيقونة إسلامية</span>
          </button>
          <button class="l4-hub-tile" type="button" onclick="App.goTab('studio');App.toggleCardPanel('design')">
            <span class="l4-svg">${ICONS.layers}</span><span class="l4-hub-title">البطاقات 100×100</span>
            <span class="l4-hub-sub">100 لون × 100 نمط + محدد الدرس</span>
          </button>
          <button class="l4-hub-tile" type="button" onclick="App.openWebResearchModal()">
            <span class="l4-svg">${ICONS.compass}</span><span class="l4-hub-title">محرك البحث الهجين الموثّق</span>
            <span class="l4-hub-sub">Google Grounding + عمل محلي</span>
          </button>
          <button class="l4-hub-tile" type="button" onclick="App.openBackupHistoryModal()">
            <span class="l4-svg">${ICONS.vault}</span><span class="l4-hub-title">خزنة الأمان والنسخ</span>
            <span class="l4-hub-sub">بصمة Checksum + 5 نقاط استرداد</span>
          </button>
        </div>
        <div class="l4-hub-foot">
          <span>🕒 آخر مزامنة: <strong id="home-last-sync">—</strong></span>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openDataIntegrityModal()">🩺 سلامة البيانات</button>
            <button class="btn btn-gold btn-xs" type="button" onclick="App.openQuickModes()">⚡ أوضاع 3D</button>
          </div>
        </div>
      </div>

      <div id="home-pulse-card" class="card">
        <div class="card-hd">
          <h3 class="card-ttl">📊 نبض الصف وأوائل الطلاب</h3>
          <span class="badge b-ok" id="home-pass-badge">نسبة النجاح: 0%</span>
        </div>
        <div class="pulse-card">
          <div class="pulse-ring-wrap">
            <svg class="pulse-ring-svg" viewBox="0 0 100 100" aria-hidden="true">
              <circle class="pulse-ring-bg" cx="50" cy="50" r="40" />
              <circle id="home-ring-fg" class="pulse-ring-fg" cx="50" cy="50" r="40" stroke-dasharray="251.3" stroke-dashoffset="251.3" />
            </svg>
            <div class="pulse-ring-txt"><b id="home-ring-val">0%</b><span>المتوسط</span></div>
          </div>
          <div class="pulse-info">
            <div class="kpi-grid" style="margin-bottom:0;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">
              <div class="kpi-box" style="padding:8px 4px;"><div class="kpi-v" id="kpi-exams">0</div><div class="kpi-l">الاختبارات</div></div>
              <div class="kpi-box" style="padding:8px 4px;"><div class="kpi-v" id="kpi-subs">0</div><div class="kpi-l">أوراق الطلاب</div></div>
              <div class="kpi-box" style="padding:8px 4px;"><div class="kpi-v" id="kpi-avg">0%</div><div class="kpi-l">المتوسط العام</div></div>
              <div class="kpi-box" style="padding:8px 4px;"><div class="kpi-v" id="kpi-top">0</div><div class="kpi-l">المتفوقون 85%+</div></div>
            </div>
          </div>
        </div>
        <div id="home-top3-wrap" class="podium-mini hidden"></div>
      </div>

      <div id="home-at-risk" class="alert alert-warn hidden"></div>

      <div id="home-sec-recent" class="card">
        <div class="card-hd">
          <h3 class="card-ttl">${ICONS.award} أحدث النتائج الواصلة</h3>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.goTab('results')">عرض الكل</button>
        </div>
        <div id="home-recent"></div>
      </div>

      <details class="drawer">
        <summary><span>أدوات سريعة (التشخيص، المستويات، واتساب، الإنقاذ)</span><span class="badge b-accent">v90.0</span></summary>
        <div class="drawer-body">
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-gold btn-xs" type="button" onclick="App.openLevelPromotionRadar()">📊 رادار المستويات</button>
            <button class="btn btn-success btn-xs" type="button" onclick="App.exportCumulativeImage('share')">🖼️ كشف 8K شامل</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openPodiumHonorRoll()">🥇 منصة الشرف 3D</button>
          </div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openWhatsAppDispatchQueue()">📲 إرسال لأولياء الأمور</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openOfflineImportModal()">استيراد إنقاذ ميداني</button>
          </div>
          <div class="btn-row">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.runSystemHealthCheck()">🩺 فحص المنظومة</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openDiagnosticsModal()">فحص السحابة والـ Latency</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleJudgeDemoMode()">وضع التحكيم</button>
          </div>
        </div>
      </details>
    </section>

    <!-- ==================== 2. استوديو البطاقات التعليمية العالمي (v90.0 — 100 لون × 100 نمط) ==================== -->
    <section id="page-studio" class="page">
      <div id="cs-launch-hub" class="cs-hub-card">
        <div class="card-hd" style="margin-bottom:6px;">
          <strong style="font-size:0.82rem;">📚 استوديو البطاقات التعليمية (اختر طريقة البدء)</strong>
          <button class="btn btn-gold btn-xs" type="button" onclick="App.openFlashcardStudyModeModal()">🧠 وضع الدراسة والقلب</button>
        </div>
        <div class="cs-hub-grid">
          <button class="cs-hub-btn" type="button" onclick="App.studioStartFrom('file')"><span>📎</span><span>من ملف PDF/صورة</span></button>
          <button class="cs-hub-btn" type="button" onclick="App.studioStartFrom('text')"><span>📝</span><span>من نص / فقرة</span></button>
          <button class="cs-hub-btn" type="button" onclick="App.studioStartFrom('ai')"><span>✨</span><span>بمساعدة AI</span></button>
          <button class="cs-hub-btn" type="button" onclick="App.studioStartFrom('template')"><span>🎨</span><span>قالب جاهز (15)</span></button>
          <button class="cs-hub-btn" type="button" onclick="App.studioStartFrom('gallery')"><span>🗂️</span><span>مشاريعي السابقة</span></button>
          <button id="cs-btn-study-mode" class="cs-hub-btn is-study" type="button" onclick="App.studioStartFrom('study')"><span>🧠</span><span>مراجعة SM-2</span></button>
        </div>
      </div>

      <div class="split-pane">
        <div>
          <div class="cs-topbar">
            <div style="display:flex;align-items:center;gap:5px;">
              <span class="badge b-accent" id="cs-slide-counter">بطاقة 1 / 1</span>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.undoCardEdit()" aria-label="تراجع">↩</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.redoCardEdit()" aria-label="إعادة">↪</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCardStageZoom()" aria-label="تكبير المعاينة">🔍</button>
            </div>
            <div style="display:flex;align-items:center;gap:5px;">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.runCardDeckQualityAudit()" title="فحص جودة المحتوى">🩺 جودة</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openCardGalleryModal()">🗂️ المعرض</button>
              <button class="btn btn-primary btn-xs" type="button" onclick="App.saveCurrentCardDeck()">💾 حفظ</button>
            </div>
          </div>

          <div id="cs-wizard-bar" class="cs-wiz-bar">
            <button id="cs-wiz-1" class="cs-wiz-step" type="button" onclick="App.toggleCardPanel('ai')">1. المحتوى والذكاء</button>
            <button id="cs-wiz-2" class="cs-wiz-step" type="button" onclick="App.toggleCardPanel('design')">2. القالب واللون</button>
            <button id="cs-wiz-3" class="cs-wiz-step" type="button" onclick="App.toggleCardPanel('edit')">3. التحرير</button>
            <button id="cs-wiz-4" class="cs-wiz-step" type="button" onclick="App.toggleCardPanel('export')">4. الجودة والتصدير</button>
          </div>

          <div id="cs-mode-bar" class="cs-mode-bar" role="group" aria-label="أوضاع الإنشاء الهجينة">
            <button id="cs-mode-ready_made" class="cs-mode-btn" type="button" onclick="App.setHybridCreationMode('ready_made')"><span>📐</span><span>قالب جاهز</span></button>
            <button id="cs-mode-ai_design" class="cs-mode-btn" type="button" onclick="App.setHybridCreationMode('ai_design')"><span>✨</span><span>تصميم AI</span></button>
            <button id="cs-mode-template_ai" class="cs-mode-btn active" type="button" onclick="App.setHybridCreationMode('template_ai')"><span>🧩</span><span>قالب + AI</span></button>
            <button id="cs-mode-manual_ai" class="cs-mode-btn" type="button" onclick="App.setHybridCreationMode('manual_ai')"><span>✏️</span><span>يدوي + AI</span></button>
          </div>

          <div class="cs-stage-frame">
            <div id="cs-stage-host" class="cs-stage-scaler"></div>
          </div>

          <div id="cs-pager" class="cs-pager hidden">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.stepCardSlide(-1)">▶ السابقة</button>
            <span id="cs-pager-lbl" class="muted" style="font-weight:800;">الشريحة 1 من 1</span>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.stepCardSlide(1)">التالية ◀</button>
          </div>

          <div class="cs-tool-dock">
            <button id="cs-btn-ai" class="cs-tool-btn" type="button" onclick="App.toggleCardPanel('ai')"><span class="cs-tool-ico">✨</span><span>ذكاء AI</span></button>
            <button id="cs-btn-design" class="cs-tool-btn" type="button" onclick="App.toggleCardPanel('design')"><span class="cs-tool-ico">🎨</span><span>100×100</span></button>
            <button id="cs-btn-edit" class="cs-tool-btn" type="button" onclick="App.toggleCardPanel('edit')"><span class="cs-tool-ico">✏️</span><span>النصوص</span></button>
            <button id="cs-btn-export" class="cs-tool-btn" type="button" onclick="App.toggleCardPanel('export')"><span class="cs-tool-ico">📤</span><span>تصدير</span></button>
          </div>
        </div>

        <div>
          <div id="cs-panel-ai" class="card hidden">
            <div class="card-hd">
              <h3 class="card-ttl">✨ إنشاء بطاقات بالذكاء وتحديد الدرس/الفقرة</h3>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCardPanel('')">إغلاق</button>
            </div>

            <div class="grid-2" style="margin-bottom:6px;">
              <div class="field" style="margin-bottom:0;">
                <label for="cs-content-kind">نوع المخرج التعليمي (حوكمة القوالب)</label>
                <select id="cs-content-kind" class="select" onchange="App.onCardContentKindChange(this.value)">
                  <option value="summary" selected>🧩 ملخص دراسي منظم (Summary)</option>
                  <option value="flashcards">❓ بطاقات استرجاع نشط (Flashcards)</option>
                  <option value="infographic">📊 إنفوجرافيك بصري (Infographic)</option>
                  <option value="poster">✨ ملصق تعليمي / حكمة (Poster)</option>
                </select>
              </div>
              <div class="field" style="margin-bottom:0;">
                <label for="cs-difficulty">المستوى المعرفي (Bloom)</label>
                <select id="cs-difficulty" class="select" onchange="App.onCardDifficultyChange(this.value)">
                  <option value="beginner">مبتدئ (تذكّر وفهم)</option>
                  <option value="intermediate" selected>متوسط (فهم وتطبيق)</option>
                  <option value="advanced">متقدم (تحليل وتعليل)</option>
                  <option value="expert">خبير (تقويم وتفكير نقدي)</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="field"><label for="cs-ai-title">عنوان البطاقة أو الدرس</label><input id="cs-ai-title" class="input" type="text" placeholder="مثال: أحكام الذبح، التناسب..." /></div>
              <div class="field"><label for="cs-ai-subject">المادة</label><input id="cs-ai-subject" class="input" type="text" placeholder="التربية الإسلامية" /></div>
            </div>

            <input id="cs-ai-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
            <div class="grid-2" style="margin-bottom:8px;">
              <button class="btn btn-outline btn-sm" type="button" onclick="document.getElementById('cs-ai-file').click()">📎 إرفاق كتاب / PDF / صور</button>
              <button class="btn btn-gold btn-sm" type="button" onclick="App.extractCardFileOutline()">📑 استخراج فهرس الدروس والفقرات</button>
            </div>
            <div id="cs-files-chips" class="file-chips"></div>

            <div class="cs-scope-box">
              <div class="cs-scope-head">
                <span>🎯 تحديد الفقرة أو الدرس المطلوب (بدقة 100%)</span>
                <span id="cs-scope-summary" class="cs-scope-chip">كامل النص أو الملف المرفق</span>
              </div>

              <div class="field" style="margin-bottom:8px;">
                <label for="cs-sc-lesson">اسم الدرس أو الفقرة المطلوبة من الملف (الأساسي)</label>
                <input id="cs-sc-lesson" class="input" type="text" placeholder="مثال: أحكام الذبح، أو: الفقرة الثانية شروط النذر..." oninput="App.updateCardScopeField('lessonOrTopic', this.value)" />
              </div>

              <div id="cs-seg-list" class="cs-seg-list hidden"></div>

              <div class="grid-2">
                <div class="field" style="margin-bottom:6px;">
                  <label for="cs-sc-mode">دقة الاستخراج</label>
                  <select id="cs-sc-mode" class="select" onchange="App.updateCardScopeField('extractionMode', this.value)">
                    <option value="literal" selected>حرفي مقيّد بالفقرة فقط</option>
                    <option value="guided">صياغة تعليمية من الفقرة فقط</option>
                    <option value="bilingual_gloss">شرح مصطلحات الفقرة</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:6px;">
                  <label for="cs-ai-slides">عدد البطاقات</label>
                  <select id="cs-ai-slides" class="select">
                    <option value="1" selected>بطاقة واحدة مركّزة</option>
                    <option value="2">بطاقتان</option>
                    <option value="3">سلسلة 3 بطاقات</option>
                    <option value="5">سلسلة 5 بطاقات</option>
                    <option value="8">سلسلة 8 بطاقات</option>
                    <option value="10">سلسلة 10 بطاقات</option>
                  </select>
                </div>
              </div>

              <div class="toggle-row" style="padding:4px 0;">
                <div><span class="t-lbl">تشكيل الحروف العربية تلقائياً (مثالي للبراعم)</span></div>
                <label class="switch"><input id="cs-sc-voc" type="checkbox" onchange="App.updateCardScopeField('vocalizeArabic', this.checked)" /><span class="slider"></span></label>
              </div>

              <details class="more-actions-drawer">
                <summary><span>⚙️ خيارات تحديد متقدمة (عبارة بداية/نهاية أو صفحة/سطر اختيارياً)</span><span>▾</span></summary>
                <div style="margin-top:8px;">
                  <div class="field" style="margin-bottom:6px;"><label for="cs-sc-book">اسم الكتاب / المرجع</label><input id="cs-sc-book" class="input" type="text" placeholder="مثال: كتاب التربية الإسلامية" oninput="App.updateCardScopeField('bookLabel', this.value)" /></div>
                  <div class="grid-2">
                    <div class="field" style="margin-bottom:6px;"><label for="cs-sc-astart">عبارة البداية</label><input id="cs-sc-astart" class="input" type="text" placeholder="أول كلمات الفقرة..." oninput="App.updateCardScopeField('anchorStart', this.value)" /></div>
                    <div class="field" style="margin-bottom:6px;"><label for="cs-sc-aend">عبارة النهاية</label><input id="cs-sc-aend" class="input" type="text" placeholder="آخر كلمات الفقرة..." oninput="App.updateCardScopeField('anchorEnd', this.value)" /></div>
                  </div>
                  <div class="grid-2">
                    <div class="field" style="margin-bottom:6px;"><label for="cs-sc-pstart">من صفحة (اختياري)</label><input id="cs-sc-pstart" class="input" type="number" min="1" placeholder="اختياري" oninput="App.updateCardScopeField('pageStart', this.value)" /></div>
                    <div class="field" style="margin-bottom:6px;"><label for="cs-sc-pend">إلى صفحة (اختياري)</label><input id="cs-sc-pend" class="input" type="number" min="1" placeholder="اختياري" oninput="App.updateCardScopeField('pageEnd', this.value)" /></div>
                  </div>
                  <div class="grid-2">
                    <div class="field" style="margin-bottom:6px;"><label for="cs-sc-lstart">من سطر (اختياري)</label><input id="cs-sc-lstart" class="input" type="number" min="1" placeholder="اختياري" oninput="App.updateCardScopeField('lineStart', this.value)" /></div>
                    <div class="field" style="margin-bottom:6px;"><label for="cs-sc-lend">إلى سطر (اختياري)</label><input id="cs-sc-lend" class="input" type="number" min="1" placeholder="اختياري" oninput="App.updateCardScopeField('lineEnd', this.value)" /></div>
                  </div>
                </div>
              </details>

              <div id="cs-scope-warnings" class="alert alert-warn hidden" style="margin-top:6px;margin-bottom:4px;"></div>
              <div id="cs-scope-preview" class="cs-line-preview">أرفق ملف كتاب أو الصق النص ثم اضغط «استخراج فهرس الدروس والفقرات» أو اكتب اسم الدرس/الفقرة أعلاه.</div>
            </div>

            <div class="field"><label for="cs-ai-source">أو الصق نص الفقرة / الدرس مباشرةً هنا</label><textarea id="cs-ai-source" class="textarea" placeholder="الصق نص الفقرة أو الدرس هنا لاستخراج فقراته فوراً..."></textarea></div>

            <div class="grid-2" style="margin-bottom:10px;">
              <button class="btn btn-primary btn-sm" type="button" onclick="App.generateScopedCardsFromStudio()">🎯 توليد بالذكاء من المحدد</button>
              <button class="btn btn-outline btn-sm" type="button" onclick="App.buildCardInstantOffline()">⚡ تنسيق فوري محلي</button>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:10px;">
              <div class="card-hd" style="margin-bottom:6px;">
                <strong style="font-size:0.8rem;">🎬 المدير الفني AI وعمليات التصميم الذكية (10 عمليات):</strong>
                <button id="cs-btn-brief" class="btn btn-outline btn-xs" type="button" onclick="App.openCreativeDirectorBriefModal()">📊 تحليل</button>
              </div>
              <div id="cs-ai-actions-grid" class="cs-ai-act-grid">
                <button class="btn btn-gold btn-xs" type="button" onclick="App.runCardAiDesignAction('design_for_me')">✨ صمّمها لي بالذكاء</button>
                <button id="cs-btn-variations" class="btn btn-primary btn-xs" type="button" onclick="App.openDesignVariationsModal()">🔀 مقارنة 3 بدائل مختلفة</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.runCardAiDesignAction('make_professional')">💼 أكثر احترافية</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.runCardAiDesignAction('improve_hierarchy')">📊 تحسين التسلسل البصري</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.runCardAiDesignAction('simplify_layout')">🧘 تبسيط التوزيع</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.runCardAiDesignAction('make_elegant')">👑 أكثر فخامة</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.runCardAiDesignAction('make_colorful')">🌈 أكثر حيوية</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.runCardAiDesignAction('improve_typography')">🔤 تحسين الخطوط فقط</button>
                <button id="cs-btn-fix-ovf" class="btn btn-outline btn-xs" type="button" onclick="App.runCardAiDesignAction('fix_overflow')">📐 إصلاح ازدحام النص</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.runCardAiDesignAction('suggest_colors')">🎨 اقتراح ألوان متناسقة</button>
              </div>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:10px;">
              <div style="font-weight:900;font-size:0.8rem;margin-bottom:6px;">🪄 تطوير البطاقة الحالية بالذكاء بلمسة واحدة:</div>
              <div class="btn-row">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('simplify')">تبسيط</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('deepen')">تعميق ومثال</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('vocalize')">تشكيل كامل</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('kids')">أسلوب براعم</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('qa')">سؤال وجواب</button>
              </div>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:10px;">
              <div style="font-weight:900;font-size:0.8rem;margin-bottom:8px;">🖼️ صورة إيضاحية AI نظيفة (إطار علوي محمي):</div>
              <div class="grid-2" style="margin-bottom:8px;">
                <select id="cs-ai-style" class="select"></select>
                <select id="cs-hero-style" class="select" onchange="App.onCardDesignChange('heroStyle', this.value)">
                  <option value="top_banner" selected>إطار علوي محمي (الأوضح)</option>
                  <option value="subtle_bg">خلفية هادئة معزولة</option>
                </select>
              </div>
              <input id="cs-hero-upload" type="file" accept="image/*" class="hidden" />
              <div class="btn-row">
                <button class="btn btn-gold btn-xs" type="button" onclick="App.generateCardHeroAI()">🎨 توليد صورة AI</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('cs-hero-upload').click()">صورة من الهاتف</button>
                <button class="btn btn-danger btn-xs" type="button" onclick="App.clearCardHeroImage()">إزالة الصورة</button>
              </div>
            </div>
          </div>

          <div id="cs-panel-design" class="card hidden">
            <div class="card-hd">
              <h3 class="card-ttl">🎨 استوديو 100 نمط × 100 لون عالمي</h3>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCardPanel('')">إغلاق</button>
            </div>

            <div class="btn-row" style="margin-bottom:8px;">
              <button class="btn btn-gold btn-xs" type="button" onclick="App.applySmartCardMatch()">✨ اقتراح ذكي</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.randomizeCardStyleAndColor()">🎲 مفاجأة مبهرة</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCurrentCardFavorite()">⭐ حفظ بالمفضلة</button>
            </div>
            <div id="cs-fav-bar" class="cs-fav-bar hidden"></div>
            <div style="font-weight:900;font-size:0.8rem;margin-bottom:5px;">🎓 15 اتجاهاً تعليمياً متخصصاً (حسب نوع المعرفة):</div>
            <div id="cs-study-dirs" class="cs-dir-strip"></div>

            <div class="card-hd" style="margin-bottom:6px;">
              <strong style="font-size:0.82rem;">📐 الأنماط التصميمية (100 نمط)</strong>
              <span id="cs-style-count" class="badge b-primary">100 / 100 نمط</span>
            </div>
            <input id="cs-style-search" class="input" type="search" style="margin-bottom:6px;" placeholder="ابحث في 100 نمط (مقارنة، خريطة، أندلسي، قانون...)" oninput="App.searchCardStyles(this.value)" />
            <div id="cs-style-cats" class="cs-cat-strip"></div>
            <div id="cs-fmt-grid" class="cs-fmt-grid"></div>

            <div class="card-hd" style="margin-bottom:6px;margin-top:6px;">
              <strong style="font-size:0.82rem;">🌈 لوحات الألوان (100 لون)</strong>
              <span id="cs-pal-count" class="badge b-accent">100 / 100 لون</span>
            </div>
            <input id="cs-pal-search" class="input" type="search" style="margin-bottom:6px;" placeholder="ابحث في 100 لون (ذهبي، زمردي، سبورة، سماوي، براعم...)" oninput="App.searchCardPalettes(this.value)" />
            <div id="cs-pal-cats" class="cs-cat-strip"></div>
            <div id="cs-theme-grid" class="cs-theme-grid"></div>

            <div class="grid-2">
              <div class="field"><label for="cs-ratio">المقاس</label><select id="cs-ratio" class="select" onchange="App.onCardDesignChange('ratio', this.value)"><option value="4:5" selected>4:5 عمودي (ممتاز للجوال)</option><option value="1:1">1:1 مربع (فيسبوك)</option><option value="9:16">9:16 ستوري وريلز</option><option value="16:9">16:9 سبورة عرضية</option></select></div>
              <div class="field"><label for="cs-font">الخط العربي</label><select id="cs-font" class="select" onchange="App.onCardDesignChange('font', this.value)"><option value="Cairo" selected>Cairo عصري</option><option value="IBM Plex Sans Arabic">IBM Plex أكاديمي</option><option value="Amiri">Amiri كلاسيكي</option><option value="Tajawal">Tajawal ناعم</option><option value="Aref Ruqaa">Aref Ruqaa خطّي</option></select></div>
            </div>
            <div class="field"><label for="cs-fscale">حجم الخط (<span id="cs-fscale-lbl">100%</span>)</label><input id="cs-fscale" type="range" min="0.80" max="1.30" step="0.05" value="1" style="width:100%;accent-color:var(--accent);" oninput="App.onCardDesignChange('fontScale', this.value)" /></div>
            <div class="field"><label for="cs-sign-mode">نمط التوقيع السفلي</label><select id="cs-sign-mode" class="select" onchange="App.onCardDesignChange('signMode', this.value)"><option value="school" selected>توقيع المدرسة والمعلم</option><option value="fb_gold">توقيع ذهبي + شعار فيسبوك (الزاوية اليسرى)</option><option value="cam_gold">توقيع ذهبي + شعار كاميرا</option><option value="none">بدون توقيع</option></select></div>

            <details id="cs-pro-drawer" class="more-actions-drawer" style="margin-top:8px;">
              <summary><span>🎛️ الوضع الاحترافي V6.1 (الطبقات، الهوية الشخصية، والإصدارات)</span><span>▾</span></summary>
              <div style="margin-top:8px;">
                <div class="btn-row" style="margin-bottom:8px;">
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.copyCardDesignStyle()">📋 نسخ النمط</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.pasteCardDesignStyle()">📌 لصق النمط</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.saveDeckVersionSnapshot()">🕒 حفظ إصدار</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.openDeckVersionsModal()">📜 الإصدارات</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.resetCardOverrides()">↩ ضبط افتراضي</button>
                </div>

                <div class="grid-2" style="margin-bottom:6px;">
                  <div class="field" style="margin-bottom:0;">
                    <label for="cs-pro-align">محاذاة النص</label>
                    <select id="cs-pro-align" class="select" onchange="App.updateCardOverride('textAlign', this.value)">
                      <option value="right" selected>يمين (RTL قياسي)</option>
                      <option value="center">توسيط كامل</option>
                      <option value="left">يسار</option>
                    </select>
                  </div>
                  <div class="field" style="margin-bottom:0;">
                    <label for="cs-pro-shadow">عمق الظلال والطبقات</label>
                    <select id="cs-pro-shadow" class="select" onchange="App.updateCardOverride('shadowDepth', this.value)">
                      <option value="rich" selected>غني متوازن</option>
                      <option value="3d">عميق 3D</option>
                      <option value="soft">ناعم خفيف</option>
                      <option value="none">بدون ظلال</option>
                    </select>
                  </div>
                </div>

                <div class="grid-3" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:6px;">
                  <div class="field" style="margin-bottom:0;"><label for="cs-pro-lh">ارتفاع السطر</label><input id="cs-pro-lh" class="input ltr" type="number" step="0.05" min="1.35" max="1.9" value="1.58" onchange="App.updateCardOverride('lineHeight', this.value)" /></div>
                  <div class="field" style="margin-bottom:0;"><label for="cs-pro-pad">هامش الأمان</label><input id="cs-pro-pad" class="input ltr" type="number" step="4" min="28" max="72" value="48" onchange="App.updateCardOverride('safeMarginPx', this.value)" /></div>
                  <div class="field" style="margin-bottom:0;"><label for="cs-pro-rad">الزوايا px</label><input id="cs-pro-rad" class="input ltr" type="number" step="2" min="6" max="36" value="20" onchange="App.updateCardOverride('radiusPx', this.value)" /></div>
                </div>

                <div class="toggle-row" style="margin-bottom:8px;">
                  <div><span class="t-lbl">إظهار خطوط الشبكة وهوامش الأمان (تُخفى تلقائياً عند التصدير)</span></div>
                  <label class="switch"><input id="cs-pro-guides" type="checkbox" onchange="App.updateCardOverride('showGuides', this.checked)" /><span class="slider"></span></label>
                </div>

                <div style="font-weight:900;font-size:0.76rem;margin-bottom:5px;">📑 لوحة الطبقات (إخفاء / قفل / إعادة ترتيب):</div>
                <div id="cs-layers-list" style="margin-bottom:10px;"></div>

                <div class="card-hd" style="margin-bottom:5px;">
                  <strong style="font-size:0.76rem;">🏛️ هوياتي البصرية الشخصية (Brand Styles):</strong>
                  <button class="btn btn-gold btn-xs" type="button" onclick="App.saveCurrentAsBrandIdentity()">+ حفظ الهوية الحالية</button>
                </div>
                <div id="cs-brands-bar" class="cs-fav-bar"></div>
              </div>
            </details>
          </div>

          <div id="cs-panel-edit" class="card hidden">
            <div class="card-hd">
              <h3 class="card-ttl">✏️ تحرير النصوص والشرائح</h3>
              <div style="display:flex;gap:5px;">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.addCardSlide()">+ شريحة</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.duplicateCardSlide()" title="تكرار الشريحة">⧉ تكرار</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.moveCardSlide(-1)" title="تقديم الشريحة">▶</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.moveCardSlide(1)" title="تأخير الشريحة">◀</button>
                <button class="btn btn-danger btn-xs" type="button" onclick="App.deleteCardSlide()">حذف</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCardPanel('')">إغلاق</button>
              </div>
            </div>
            <div class="muted" style="font-size:0.74rem;margin-bottom:8px;">💡 ضع أي كلمة بين نجمتين <b>*مثل هذا*</b> لإبرازها بلون متباين أنيق.</div>
            <div class="grid-2">
              <div class="field"><label for="cs-ed-subject">المادة</label><input id="cs-ed-subject" class="input" type="text" oninput="App.onCardFieldEdit()" /></div>
              <div class="field"><label for="cs-ed-badge">الوسم العلوي</label><input id="cs-ed-badge" class="input" type="text" oninput="App.onCardFieldEdit()" /></div>
            </div>
            <div class="field"><label for="cs-ed-heading">العنوان الرئيسي</label><input id="cs-ed-heading" class="input" type="text" oninput="App.onCardFieldEdit()" /></div>
            <div class="field"><label for="cs-ed-subtitle">السطر التوضيحي</label><input id="cs-ed-subtitle" class="input" type="text" oninput="App.onCardFieldEdit()" /></div>
            <div class="card-hd" style="margin:6px 0 8px;">
              <strong style="font-size:0.82rem;">النقاط والبطاقات:</strong>
              <button class="btn btn-primary btn-xs" type="button" onclick="App.addCardItem()">+ إضافة نقطة</button>
            </div>
            <div id="cs-ed-items"></div>
            <div class="field"><label for="cs-ed-takeaway">الخلاصة السفلية</label><input id="cs-ed-takeaway" class="input" type="text" oninput="App.onCardFieldEdit()" /></div>
          </div>

          <div id="cs-panel-export" class="card hidden">
            <div class="card-hd">
              <h3 class="card-ttl">📤 تصدير ومشاركة بأعلى دقة</h3>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCardPanel('')">إغلاق</button>
            </div>
            <div class="grid-2" style="margin-bottom:8px;">
              <button class="btn btn-success btn-sm" type="button" onclick="App.shareCardPng()">📲 مشاركة صورة PNG</button>
              <button class="btn btn-primary btn-sm" type="button" onclick="App.downloadCardPng()">💾 حفظ صورة PNG</button>
            </div>
            <div class="grid-2" style="margin-bottom:8px;">
              <button class="btn btn-gold btn-sm" type="button" onclick="App.exportCardVectorPdf(false)">🖨️ PDF متجه ∞</button>
              <button class="btn btn-outline btn-sm" type="button" onclick="App.shareCardDeckPdf()">📄 كتيّب PDF لكل الشرائح</button>
            </div>
            <div class="grid-2" style="margin-bottom:8px;">
              <button id="cs-btn-qa" class="btn btn-outline btn-sm" type="button" onclick="App.runCardDeckQualityAudit()">🩺 فحص جودة البطاقات</button>
              <button id="cs-btn-to-quiz" class="btn btn-gold btn-sm" type="button" onclick="App.convertCardsToExam()">📝 تحويل لاختبار ذكي</button>
            </div>
            <div class="btn-row">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.downloadCardJpeg()">🖼️ حفظ JPEG</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.exportCardPrintPdf('A4')">🖨️ بطاقات A4</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.exportCardPrintPdf('A5')">🖨️ بطاقات A5</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.downloadCardDeckZip()">📦 كل الشرائح ZIP</button>
              <button class="btn btn-primary btn-xs" type="button" onclick="App.saveCurrentCardDeck()">💾 حفظ في المعرض</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== 3. الاختبارات (صانع كامل + المنشورة + البنك) ==================== -->
    <section id="page-exams" class="page">
      <div class="seg c3">
        <button id="ex-tab-create" class="seg-btn active" type="button" onclick="App.setExamsView('create')">صانع جديد</button>
        <button id="ex-tab-bank" class="seg-btn" type="button" onclick="App.setExamsView('bank')">المنشورة (<span id="bank-cnt">0</span>)</button>
        <button id="ex-tab-qbank" class="seg-btn" type="button" onclick="App.setExamsView('qbank')">بنك الأسئلة (<span id="qb-cnt">0</span>)</button>
      </div>

      <div id="ex-view-create">
        <div id="ex-edit-banner" class="alert alert-ok hidden">
          أنت تعدّل الاختبار <strong id="ex-edit-id"></strong> على نفس الرابط القصير.
          <button class="btn btn-outline btn-xs" style="margin-top:6px;" type="button" onclick="App.cancelEditExam()">إلغاء التعديل</button>
        </div>
        <div id="ex-alert" class="alert hidden"></div>

        <div class="stepper">
          <button id="ex-s1-btn" class="step-btn active" type="button" onclick="App.setExamStep(1)"><span class="step-n">1</span><span class="step-l">المصدر</span></button>
          <button id="ex-s2-btn" class="step-btn" type="button" onclick="App.setExamStep(2)"><span class="step-n">2</span><span class="step-l">الأسئلة (<span id="draft-cnt">0</span>)</span></button>
          <button id="ex-s3-btn" class="step-btn" type="button" onclick="App.setExamStep(3)"><span class="step-n">3</span><span class="step-l">النزاهة والنشر</span></button>
        </div>

        <div id="ex-step-1" class="card">
          <div class="h-strip">
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('multi3')">3 مستويات عمرية</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('islamic')">التربية الإسلامية</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('arabic')">اللغة العربية</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('math')">الرياضيات</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('science')">العلوم</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('strict')">اختبار رسمي صارم</button>
          </div>
          <input id="ex-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
          <div class="upload-box" onclick="document.getElementById('ex-file').click()">
            <div style="font-weight:900;font-size:0.9rem;">أرفق صور صفحات الدرس أو ملف PDF</div>
            <div class="muted">استخراج كامل بدقة 8192 توكن + التزام صارم بصلب الدرس</div>
          </div>
          <div id="ex-files-chips" class="file-chips"></div>
          <div class="field"><label for="ex-title">عنوان الاختبار *</label><input id="ex-title" class="input" type="text" placeholder="مثال: مسابقة معالم العقيدة" /></div>
          <div class="grid-2">
            <div class="field"><label for="ex-subject">المادة</label><input id="ex-subject" class="input" type="text" placeholder="التربية الإسلامية" /></div>
            <div class="field"><label for="ex-grade">الصف / الفئة</label><input id="ex-grade" class="input" type="text" placeholder="جميع الأعمار" /></div>
          </div>
          <div class="field"><label for="ex-source">نص الدرس الحرفي أو التوجيهات *</label><textarea id="ex-source" class="textarea" style="min-height:110px;"></textarea></div>
          <div class="field"><label for="ex-passage">فقرة قراءة مشتركة فوق الأسئلة (اختياري)</label><textarea id="ex-passage" class="textarea" style="min-height:56px;"></textarea></div>

          <div class="toggle-row">
            <div><span class="t-lbl">الالتزام الصارم 100% بنص الدرس (Strict Grounding)</span><span class="t-sub">يمنع التأليف الخارجي ويرفق الدليل النصي sourceQuote لكل سؤال</span></div>
            <label class="switch"><input id="ex-strict" type="checkbox" checked /><span class="slider"></span></label>
          </div>
          <div class="toggle-row" style="margin-bottom:10px;">
            <div><span class="t-lbl">توليد 3 مستويات عمرية متدرجة دون تكرار</span><span class="t-sub">المستوى 1 (5–8) • المستوى 2 (9–11) • المستوى 3 (12+)</span></div>
            <label class="switch"><input id="ex-multi" type="checkbox" checked onchange="App.onToggleMultiLevel()" /><span class="slider"></span></label>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="ex-qcount">عدد الأسئلة (من 1 إلى 100)</label>
              <input id="ex-qcount" class="input" inputmode="numeric" type="number" min="1" max="100" value="10" />
            </div>
            <div class="field"><label for="ex-qtypes">أنماط الأسئلة</label><select id="ex-qtypes" class="select"><option value="mixed" selected>متنوع (mcq + tf)</option><option value="mcq">اختيار من متعدد</option><option value="tf">صح أو خطأ</option><option value="full">شامل (+ إجابة قصيرة)</option><option value="interactive">تفاعلي (+ ترتيب ومطابقة)</option></select></div>
          </div>
          <div class="h-strip" style="margin-bottom:10px;">
            <button class="chip-btn" type="button" onclick="App.setQuickQCount(5)">5</button>
            <button class="chip-btn" type="button" onclick="App.setQuickQCount(10)">10</button>
            <button class="chip-btn" type="button" onclick="App.setQuickQCount(12)">12</button>
            <button class="chip-btn" type="button" onclick="App.setQuickQCount(15)">15</button>
            <button class="chip-btn" type="button" onclick="App.setQuickQCount(20)">20</button>
            <button class="chip-btn" type="button" onclick="App.setQuickQCount(25)">25</button>
            <button class="chip-btn" type="button" onclick="App.setQuickQCount(50)">50</button>
            <button class="chip-btn" type="button" onclick="App.setQuickQCount(100)">100</button>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="ex-opt-count">عدد خيارات (اختيار من متعدد)</label>
              <select id="ex-opt-count" class="select">
                <option value="3">3 خيارات (للصغار)</option>
                <option value="4" selected>4 خيارات (قياسي)</option>
                <option value="5">5 خيارات (متقدم)</option>
              </select>
            </div>
            <div class="field">
              <label for="ex-qstyle">أسلوب صياغة الأسئلة</label>
              <select id="ex-qstyle" class="select">
                <option value="direct" selected>مباشر مدرسي واضح</option>
                <option value="life">مواقف حياتية واقعية</option>
                <option value="memorize">حفظ ونصوص وتعريفات</option>
                <option value="comprehension">فهم واستيعاب وربط</option>
                <option value="applied">مسائل وتمارين تطبيقية</option>
              </select>
            </div>
          </div>
          <div class="grid-2 expert-only">
            <div class="field">
              <label for="ex-qlen">طول نص السؤال</label>
              <select id="ex-qlen" class="select">
                <option value="short" selected>قصير ومباشر (الأفضل)</option>
                <option value="medium">متوسط وواضح</option>
                <option value="detailed">موقف قصير (سطران)</option>
              </select>
            </div>
            <div class="field">
              <label for="ex-qdiff">درجة الصعوبة</label>
              <select id="ex-qdiff" class="select">
                <option value="easy">ميسّرة ومشجّعة</option>
                <option value="balanced" selected>متوازنة للصف</option>
                <option value="challenging">تحدٍ للمتفوقين</option>
              </select>
            </div>
          </div>
          <details class="drawer" style="margin-bottom:10px;">
            <summary><span>تخصيص أسماء المستويات (12 حزمة جاهزة) وعدد كل مستوى</span><span class="badge b-primary">مفتوح</span></summary>
            <div class="drawer-body">
              <div class="field">
                <label for="ex-lv-preset">اختر حزمة أسماء جاهزة للمستويات (بدون «الالروّاد»)</label>
                <select id="ex-lv-preset" class="select" onchange="App.applyLevelPreset(this.value)">
                  <option value="pioneers">البراعم / الأشبال / الروّاد (موصى به)</option>
                  <option value="academic">التأسيسي / المتوسط / المتقدم (أكاديمي)</option>
                  <option value="youth">الناشئة / اليافعون / الشباب</option>
                  <option value="mastery">المبتدئ / المتقن / الماهر</option>
                  <option value="light">النور / الضياء / المشكاة (تربوي)</option>
                  <option value="sky">النجوم / الأقمار / الشموس</option>
                  <option value="growth">البذرة / الغرسة / الثمرة</option>
                  <option value="tracks">الأساسي / المعياري / الإثرائي</option>
                  <option value="circles">الحلقة الأولى / الثانية / الثالثة</option>
                  <option value="grades">الصفوف الدنيا / الوسطى / العليا</option>
                  <option value="sections">الشعبة أ / الشعبة ب / الشعبة ج</option>
                  <option value="tiers">الفئة الصغرى / المتوسطة / الكبرى</option>
                </select>
              </div>
              <div class="grid-2">
                <div class="field"><label for="ex-lv1-name">اسم المستوى 1 (5–8)</label><input id="ex-lv1-name" class="input" type="text" oninput="App.syncLevelLabelsFromExam()" /></div>
                <div class="field"><label for="ex-lv1-age">وصف / عمر 1</label><input id="ex-lv1-age" class="input" type="text" oninput="App.syncLevelLabelsFromExam()" /></div>
              </div>
              <div class="grid-2">
                <div class="field"><label for="ex-lv2-name">اسم المستوى 2 (9–11)</label><input id="ex-lv2-name" class="input" type="text" oninput="App.syncLevelLabelsFromExam()" /></div>
                <div class="field"><label for="ex-lv2-age">وصف / عمر 2</label><input id="ex-lv2-age" class="input" type="text" oninput="App.syncLevelLabelsFromExam()" /></div>
              </div>
              <div class="grid-2">
                <div class="field"><label for="ex-lv3-name">اسم المستوى 3 (12+)</label><input id="ex-lv3-name" class="input" type="text" oninput="App.syncLevelLabelsFromExam()" /></div>
                <div class="field"><label for="ex-lv3-age">وصف / عمر 3</label><input id="ex-lv3-age" class="input" type="text" oninput="App.syncLevelLabelsFromExam()" /></div>
              </div>
              <div class="toggle-row" style="margin:6px 0;">
                <div><span class="t-lbl">تحديد عدد أسئلة مختلف لكل مستوى</span></div>
                <label class="switch"><input id="ex-per-lv-en" type="checkbox" onchange="document.getElementById('ex-per-lv-box').classList.toggle('hidden', !this.checked)" /><span class="slider"></span></label>
              </div>
              <div id="ex-per-lv-box" class="hidden" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;">
                <div class="field"><label for="ex-qcnt-l1">عدد م1</label><input id="ex-qcnt-l1" class="input" type="number" min="1" max="100" value="8" /></div>
                <div class="field"><label for="ex-qcnt-l2">عدد م2</label><input id="ex-qcnt-l2" class="input" type="number" min="1" max="100" value="10" /></div>
                <div class="field"><label for="ex-qcnt-l3">عدد م3</label><input id="ex-qcnt-l3" class="input" type="number" min="1" max="100" value="12" /></div>
              </div>
              <div class="toggle-row">
                <div><span class="t-lbl">تشكيل كامل بالحركات إجبارياً لعمر 5–8 سنوات</span></div>
                <label class="switch"><input id="ex-voc-l1" type="checkbox" checked /><span class="slider"></span></label>
              </div>
            </div>
          </details>
          <button class="btn btn-gold btn-block" style="margin-bottom:8px;" type="button" onclick="App.generateExamQuestions()">${ICONS.spark} توليد أسئلة في صلب الدرس بـ Gemini</button>
          <div class="btn-row">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.extractExamConcepts()">خريطة مفاهيم الدرس</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.setExamStep(2)">التحرير اليدوي</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openBulkPasteModal()">لصق أسئلة جاهزة</button>
            <button class="btn btn-danger btn-xs" type="button" onclick="App.confirmClearExamDraft()">مسح المسودة</button>
          </div>
        </div>

        <div id="ex-step-2" class="card hidden">
          <div class="card-hd">
            <h3 class="card-ttl">مراجعة الأسئلة (<span id="draft-pts">0</span> درجة)</h3>
            <div style="display:flex;gap:5px;">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openStudentPreviewModal()">معاينة الطالب</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openPaperExportMenu()">طباعة A4</button>
            </div>
          </div>
          <div id="ex-lv-tabs" class="lv-tabs">
            <button type="button" class="lv-btn active" data-lv="L1" onclick="App.switchExamLevel('L1')"><span id="lbl-L1">البراعم 5–8</span><br><span id="cnt-L1">0</span></button>
            <button type="button" class="lv-btn" data-lv="L2" onclick="App.switchExamLevel('L2')"><span id="lbl-L2">الأشبال 9–11</span><br><span id="cnt-L2">0</span></button>
            <button type="button" class="lv-btn" data-lv="L3" onclick="App.switchExamLevel('L3')"><span id="lbl-L3">الروّاد 12+</span><br><span id="cnt-L3">0</span></button>
          </div>
          <div id="ex-blueprint-bar" class="ex-blueprint">
            <span>📊 مخطط الاختبار: <strong id="ex-bp-summary">0 سؤال • 0 درجة • الزمن المقترح 5 د</strong></span>
            <span id="ex-bp-mix" class="badge b-primary">جاهز للبناء</span>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <button class="btn btn-outline btn-sm" type="button" onclick="App.addManualQuestion()">+ سؤال يدوي</button>
            <button class="btn btn-gold btn-xs" type="button" onclick="App.convertExamToReviewCards()">🎨 تحويل لبطاقات مراجعة</button>
            <button class="btn btn-primary btn-sm" type="button" onclick="App.generateMoreQuestions(5)">+ توليد 5 إضافية</button>
            <button class="btn btn-outline btn-sm" type="button" onclick="App.bulkSetQuestionPoints()">توحيد الدرجة</button>
            <button class="btn btn-gold btn-sm" type="button" onclick="App.openInstantStudentPreview()">👁️ معاينة كطالب</button>
          </div>
          <button id="btn-ex-undo" class="btn btn-outline btn-block btn-xs hidden" style="margin-bottom:8px;" type="button" onclick="App.undoDeletedQuestion()">↩ تراجع عن آخر سؤال محذوف</button>
          <details class="drawer" style="margin-top:0;margin-bottom:10px;">
            <summary><span>أدوات متقدمة (تشكيل، خلط، فحص، CSV، نسخ)</span><span class="badge b-primary">9 أدوات</span></summary>
            <div class="drawer-body">
              <div class="btn-row" style="margin-bottom:7px;">
                <button id="btn-regen-lv" class="btn btn-gold btn-xs" type="button" onclick="App.regenerateActiveLevel()">إعادة توليد المستوى</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.batchDiacritizeLevel()">تشكيل كامل المستوى</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rebalanceActiveLevel()">خلط الإجابات متوازناً</button>
              </div>
              <div class="btn-row" style="margin-bottom:7px;">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.runQualityAudit()">فحص جودة شامل</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.applyIdealExamDuration()">⏱ المدة المثالية</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.copyExamAsPlainText()">📋 نسخ نصياً</button>
              </div>
              <div class="btn-row">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.openCsvImportModal()">استيراد Excel / CSV</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.openCloneAdaptLevelModal()">نسخ وتكييف لمستوى آخر</button>
              </div>
            </div>
          </details>
          <div id="ex-audit-bar" class="alert alert-ok" style="margin-bottom:8px;font-size:0.78rem;">توزيع الإجابات: جاهز</div>
          <div id="ex-size-bar" class="muted" style="margin-bottom:8px;font-size:0.74rem;">الحجم السحابي: 0 / 48,000 حرف</div>
          <div class="grid-2" style="margin-bottom:10px;">
            <input id="ex-q-search" class="input" type="search" placeholder="🔍 ابحث في أسئلة هذا المستوى..." oninput="App.filterEditorQuestions()" />
            <select id="ex-q-type-flt" class="select" onchange="App.filterEditorQuestions()">
              <option value="all">جميع الأنواع</option>
              <option value="mcq">اختيار من متعدد فقط</option>
              <option value="tf">صح أو خطأ فقط</option>
              <option value="short">إجابة قصيرة فقط</option>
              <option value="order">ترتيب فقط</option>
              <option value="match">مطابقة فقط</option>
            </select>
          </div>
          <div id="ex-q-list"></div>
          <div class="btn-row" style="margin-top:12px;">
            <button class="btn btn-outline btn-sm" type="button" onclick="App.setExamStep(1)">رجوع</button>
            <button class="btn btn-primary btn-sm" type="button" onclick="App.setExamStep(3)">التالي: النزاهة والنشر</button>
          </div>
        </div>

        <div id="ex-step-3" class="card hidden">
          <div class="card-hd"><h3 class="card-ttl">النزاهة والضبط الكامل والنشر</h3></div>
          <div class="grid-2">
            <div class="field"><label for="ex-duration">المدة (دقيقة)</label><input id="ex-duration" class="input" inputmode="numeric" type="number" value="15" min="1" max="180" /></div>
            <div class="field"><label for="ac-max-dev">طلاب لكل هاتف</label><select id="ac-max-dev" class="select"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="5">5</option><option value="10" selected>10</option><option value="0">غير محدود</option></select></div>
          </div>
          <div class="field"><label for="ac-roster-sel">تقييد بصف محفوظ من الدفتر (اختياري)</label><select id="ac-roster-sel" class="select" onchange="App.applyRosterToExam()"><option value="">— مفتوح للجميع بالاسم الثلاثي —</option></select></div>
          <div class="grid-2">
            <div class="field"><label for="ac-draw-count">سحب عشوائي (0 = الكل)</label><input id="ac-draw-count" class="input" type="number" value="0" min="0" /></div>
            <div class="field"><label for="ac-reject-over">رفض التأخير (دقيقة، 0=لا)</label><input id="ac-reject-over" class="input" type="number" value="0" min="0" /></div>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار النتيجة للطالب فور التسليم</span></div><label class="switch"><input id="ac-show-score" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار البطاقة داخل صفحة الطالب</span></div><label class="switch"><input id="ac-show-card" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">سؤال تهيئة تجريبي غير محسوب للأطفال</span></div><label class="switch"><input id="ac-warmup" type="checkbox" /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">طلب الشعبة/الصف من الطالب</span></div><label class="switch"><input id="ac-ask-sec" type="checkbox" /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">رصد التخمين السريع (أقل من 3 ثوانٍ/سؤال)</span></div><label class="switch"><input id="ac-fast-guess" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">زر استماع منفرد لكل خيار + تظليل + تبطيء للبراعم</span></div><label class="switch"><input id="ac-kids-audio" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">السماح للطالب بالرجوع للسؤال السابق أثناء الحل</span><span class="t-sub">عند إطفائه يكون الانتقال للأمام فقط</span></div><label class="switch"><input id="ac-allow-back" type="checkbox" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin-bottom:10px;">
            <div class="field"><label for="ac-pass-mark">درجة النجاح المطلوبة (%)</label><select id="ac-pass-mark" class="select"><option value="50">50%</option><option value="60" selected>60%</option><option value="70">70%</option><option value="75">75%</option><option value="80">80%</option></select></div>
            <div class="field"><label for="ac-per-q-sec">مؤقت مستقل لكل سؤال (مسابقات)</label><select id="ac-per-q-sec" class="select"><option value="0" selected>معطّل (مؤقت للاختبار كامل)</option><option value="20">20 ثانية لكل سؤال</option><option value="30">30 ثانية لكل سؤال</option><option value="45">45 ثانية لكل سؤال</option><option value="60">60 ثانية لكل سؤال</option><option value="90">90 ثانية لكل سؤال</option></select></div>
          </div>

          <details class="drawer" style="margin-bottom:14px;">
            <summary><span>إعدادات النزاهة والجدولة المتقدمة</span><span class="badge b-ok">مضبوطة</span></summary>
            <div class="drawer-body">
              <div class="toggle-row"><div><span class="t-lbl">إلزام الاسم الثلاثي الكامل</span></div><label class="switch"><input id="ac-triple" type="checkbox" checked /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">منع إعادة الاختبار لنفس الاسم</span></div><label class="switch"><input id="ac-noretry" type="checkbox" checked /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">خلط ترتيب الأسئلة لكل طالب</span></div><label class="switch"><input id="ac-shuffle" type="checkbox" checked /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">خلط ترتيب الخيارات (أ/ب/ج/د) لكل طالب</span></div><label class="switch"><input id="ac-shuffle-opts" type="checkbox" checked /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">إظهار المؤقت الزمني للطالب</span></div><label class="switch"><input id="ac-show-timer" type="checkbox" checked /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">إظهار درجات كل سؤال للطالب</span></div><label class="switch"><input id="ac-show-points" type="checkbox" checked /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">إظهار الشرح التربوي بعد التسليم</span></div><label class="switch"><input id="ac-show-exp" type="checkbox" checked /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">إظهار الأسئلة التي أخطأ فيها الطالب فور التسليم مع الصحيح والتعليل</span></div><label class="switch"><input id="ac-feedback" type="checkbox" checked /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">وضع التدريب الحر (بلا قفل أو وقت)</span></div><label class="switch"><input id="ac-practice" type="checkbox" /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">🛡️ ميثاق الأمانة والصدق (تعهّد الطالب قبل البدء)</span></div><label class="switch"><input id="ac-pledge" type="checkbox" /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">🔒 علامة مائية خفية باسم الطالب ضد التصوير</span></div><label class="switch"><input id="ac-watermark" type="checkbox" /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">⏳ تأجيل عرض الأخطاء حتى موعد إغلاق الاختبار (منع التسريب)</span></div><label class="switch"><input id="ac-delay-fb" type="checkbox" /><span class="slider"></span></label></div>
              <div class="toggle-row"><div><span class="t-lbl">🎯 قفل مستوى الطالب تلقائياً من سجل المستويات (منع L3 من دخول L1)</span></div><label class="switch"><input id="ac-lock-stu-lv" type="checkbox" /><span class="slider"></span></label></div>
              <div class="grid-2" style="margin-top:8px;">
                <div class="field"><label for="ac-maxwarn">الحد الأقصى للخروج</label><select id="ac-maxwarn" class="select"><option value="1">1</option><option value="2" selected>2</option><option value="3">3</option><option value="0">رصد فقط</option></select></div>
                <div class="field"><label for="ac-pin">رمز الحصة PIN</label><input id="ac-pin" class="input ltr" dir="ltr" inputmode="numeric" autocomplete="off" type="text" maxlength="6" placeholder="اختياري" /></div>
              </div>
              <div class="grid-2">
                <div class="field"><label for="ac-open">فتح تلقائي</label><input id="ac-open" class="input ltr" dir="ltr" type="datetime-local" /></div>
                <div class="field"><label for="ac-close">إغلاق تلقائي</label><input id="ac-close" class="input ltr" dir="ltr" type="datetime-local" /></div>
              </div>
              <div class="field"><label for="ac-end-msg">رسالة ختامية للطالب</label><input id="ac-end-msg" class="input" type="text" placeholder="أحسنت! وصلت ورقتك للأستاذ جمال..." /></div>
              <div class="field"><label for="ac-allowed">أسماء معتمدة فقط (سطر لكل طالب)</label><textarea id="ac-allowed" class="textarea" style="min-height:58px;"></textarea></div>
            </div>
          </details>

          <button class="btn btn-outline btn-block btn-sm" style="margin-bottom:8px;" type="button" onclick="App.openPreFlightModal()">🔍 فحص جاهزية الاختبار قبل النشر (Pre-Flight Check)</button>
          <button class="btn btn-success btn-block" style="margin-bottom:8px;" type="button" onclick="App.publishExam()"><span id="btn-pub-txt">اعتماد ونشر الاختبار وتوليد الرابط والـ QR</span></button>
          <button class="btn btn-outline btn-block btn-sm" type="button" onclick="App.setExamStep(2)">رجوع لمراجعة الأسئلة</button>
        </div>
      </div>

      <div id="ex-view-bank" class="hidden">
        <div class="card">
          <div class="grid-2" style="margin-bottom:0;">
            <input id="bank-search" class="input" type="text" placeholder="بحث بعنوان الاختبار..." oninput="App.renderBankDebounced()" />
            <select id="bank-filter" class="select" onchange="App.renderBank()">
              <option value="all">الحالية (بدون المؤرشف)</option>
              <option value="active">النشطة فقط</option>
              <option value="closed">المغلقة فقط</option>
              <option value="archived">المؤرشفة فقط</option>
            </select>
          </div>
        </div>
        <div id="bank-list"></div>
      </div>

      <div id="ex-view-qbank" class="hidden">
        <div class="card">
          <div class="field" style="margin-bottom:8px;"><input id="qb-search" class="input" type="search" placeholder="🔍 بحث في بنك الأسئلة المصنّف..." oninput="App.renderQBank()" /></div>
          <div class="grid-2" style="margin-bottom:8px;">
            <select id="qb-subj-sel" class="select" onchange="App.renderQBank()"><option value="">جميع المواد</option></select>
            <select id="qb-type-sel" class="select" onchange="App.renderQBank()">
              <option value="all">جميع الأنواع</option>
              <option value="mcq">اختيار من متعدد</option>
              <option value="tf">صح أو خطأ</option>
              <option value="short">إجابة قصيرة</option>
              <option value="order">ترتيب</option>
              <option value="match">مطابقة</option>
            </select>
          </div>
          <div class="btn-row">
            <button class="btn btn-primary btn-xs" type="button" onclick="App.insertFilteredQBank(5)">+ إدراج 5 من المطابق</button>
            <button class="btn btn-gold btn-xs" type="button" onclick="App.insertFilteredQBank(15)">+ إدراج 15 من المطابق</button>
          </div>
        </div>
        <div id="qb-list"></div>
      </div>
    </section>

    <!-- ==================== 4. النتائج والصف الموحّد والقياس السيكومتري ==================== -->
    <section id="page-results" class="page">
      <div class="seg c4">
        <button id="res-t-papers" class="seg-btn active" type="button" onclick="App.setResultsView('papers')">الأوراق</button>
        <button id="res-t-classes" class="seg-btn" type="button" onclick="App.setResultsView('classes')">الطلاب 8K</button>
        <button id="res-t-lms" class="seg-btn" type="button" onclick="App.setResultsView('lms')">الحضور ⭐</button>
        <button id="res-t-analytics" class="seg-btn" type="button" onclick="App.setResultsView('analytics')">التحليل</button>
      </div>

      <div id="res-filter-card" class="card">
        <div class="grid-2" style="margin-bottom:8px;">
          <select id="res-exam-sel" class="select" onchange="App.renderResults()"><option value="">جميع الاختبارات</option></select>
          <input id="res-search" class="input" type="text" placeholder="🔍 بحث باسم الطالب..." oninput="App.renderResultsDebounced()" />
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
          <span id="res-count-lbl" class="muted" style="font-size:0.78rem;font-weight:800;">0 نتيجة</span>
          <button id="btn-res-reset-flt" class="btn btn-outline btn-xs hidden" type="button" onclick="App.resetResultsFilters()">مسح التصفية ✕</button>
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
          <button class="btn btn-gold btn-sm" type="button" onclick="App.openPodiumHonorRoll()">🏆 منصة الشرف 3D</button>
          <button class="btn btn-success btn-sm" type="button" onclick="App.shareResultsWhatsApp()">📲 تقرير واتساب</button>
        </div>
        <details class="drawer" style="margin-top:0;margin-bottom:8px;">
          <summary><span>تصفية متقدمة (المستوى، الترتيب، التقدير، النزاهة)</span><span class="badge b-accent">فلاتر</span></summary>
          <div class="drawer-body">
            <div class="grid-2" style="margin-bottom:8px;">
              <select id="res-lv-sel" class="select" onchange="App.renderResults()">
                <option value="">جميع المستويات</option>
                <option value="L1" id="flt-lv-L1">المستوى 1 (5–8)</option><option value="L2" id="flt-lv-L2">المستوى 2 (9–11)</option><option value="L3" id="flt-lv-L3">المستوى 3 (12+)</option>
              </select>
              <select id="res-sort-sel" class="select" onchange="App.renderResults()">
                <option value="latest">الأحدث تسليماً</option><option value="highest">الأعلى علامة</option><option value="fastest">الأسرع حلاً</option><option value="name">الأبجدي</option>
              </select>
            </div>
            <div class="grid-2">
              <select id="res-grade-sel" class="select" onchange="App.renderResults()">
                <option value="all">جميع التقديرات</option>
                <option value="top">ممتاز (85%+)</option>
                <option value="vgood">جيد جداً (75–84%)</option>
                <option value="good">جيد (60–74%)</option>
                <option value="low">يحتاج متابعة (أقل من 60%)</option>
              </select>
              <select id="res-speed-sel" class="select" onchange="App.renderResults()">
                <option value="all">الزمن والنزاهة: الكل</option>
                <option value="clean">نزيه تماماً (0 خروج)</option>
                <option value="flagged">به تنبيه خروج (1+)</option>
                <option value="fast">حل سريع (أقل من دقيقتين)</option>
                <option value="slow">حل متأنٍ (أكثر من 10 دقائق)</option>
              </select>
            </div>
          </div>
        </details>
        <details class="drawer">
          <summary><span>أدوات المعلم (الغائبين، رادار حي، المتفوقون، إكسل)</span><span class="badge b-primary">5 أدوات</span></summary>
          <div class="drawer-body">
            <div class="btn-row" style="margin-bottom:8px;">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openAbsentModal()">كشف الغائبين</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openLiveRadarFromResults()">رادار القاعة الحي</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.exportResultsCSV()">تصدير إكسل CSV</button>
              <button class="btn btn-primary btn-xs" type="button" onclick="App.exportGradebookA4()">كشف علامات A4</button>
              <button class="btn btn-success btn-xs" type="button" onclick="App.exportCumulativeImage('share')">كشف شامل صورة 8K</button>
              <button class="btn btn-gold btn-xs" type="button" onclick="App.exportCumulativePdf()">كشف شامل PDF</button>
            </div>
            <div class="btn-row">
              <button class="btn btn-primary btn-xs" type="button" onclick="App.openGradeByQuestionModal()">⚡ تصحيح أفقي بالسؤال</button>
              <button class="btn btn-success btn-xs" type="button" onclick="App.openWhatsAppDispatchQueue()">📲 إرسال متتابع لأولياء الأمور</button>
              <button class="btn btn-gold btn-xs" type="button" onclick="App.openLevelPromotionRadar()">📊 رادار المستويات والترقية</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openPerLevelPodiums()">🏆 3 منصات شرف للمستويات</button>
              <button class="btn btn-primary btn-xs" type="button" onclick="App.shareTopStudentsBatchCards()">PDF المتفوقين 85%+</button>
              <button class="btn btn-gold btn-xs" type="button" onclick="App.sharePassingStudentsBatchCards()">PDF الناجحين</button>
              <button class="btn btn-success btn-xs" type="button" onclick="App.exportPassingCardsIndividualPngZip()">📦 صور PNG منفردة (ZIP)</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.export4UpA4CardsPrint()">🖨️ 4 بطاقات في A4</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openOfflineImportModal()">استيراد إنقاذ ميداني</button>
            </div>
          </div>
        </details>
      </div>

      <div id="res-view-papers"><div id="res-list"></div></div>

      <div id="res-view-classes" class="hidden">
        <div class="card">
          <div class="card-hd">
            <h3 class="card-ttl">قاعدة بيانات الطلاب والكشف التراكمي الشامل</h3>
            <span id="uni-badge" class="badge b-accent">0 طالب</span>
          </div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-success btn-sm" type="button" onclick="App.exportCumulativeImage('share')">🖼️ كشف شامل صورة 8K</button>
            <button class="btn btn-primary btn-sm" type="button" onclick="App.exportCumulativePdf()">📄 كشف شامل PDF</button>
          </div>
          <div class="btn-row" style="margin-bottom:10px;">
            <button class="btn btn-gold btn-xs" type="button" onclick="App.exportCumulativeImage('download')">حفظ كشف 8K PNG على الجهاز</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openBatchMergeModal()">🔍 دمج الأسماء المتشابهة تلقائياً</button>
            <button class="btn btn-gold btn-xs" type="button" onclick="App.openLevelPromotionRadar()">📊 رادار المستويات والترقية</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.pushStudentMetaCloud()">☁️ حفظ بيانات الطلاب والمستويات</button>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <input id="cls-search" class="input" type="search" placeholder="🔍 ابحث باسم الطالب (نور، جمال...)" oninput="App.renderAutoClasses()" />
            <select id="cls-sort" class="select" onchange="App.renderAutoClasses()">
              <option value="name" selected>ترتيب أبجدي (أ – ي)</option>
              <option value="avg">الأعلى معدلاً تراكمياً</option>
              <option value="count">الأكثر مشاركة بالاختبارات</option>
            </select>
          </div>
          <div id="cls-typo-banner" class="alert alert-warn hidden" style="margin-bottom:10px;"></div>
          <div class="seg c2" style="margin-bottom:10px;">
            <button id="cls-m-lv" class="seg-btn active" type="button" onclick="App.setClassMode('levels')">3 مستويات عمرية</button>
            <button id="cls-m-uni" class="seg-btn" type="button" onclick="App.setClassMode('unified')">الترتيب الشامل الموحّد</button>
          </div>
          <div id="cls-body"></div>
        </div>
      </div>

      <div id="res-view-lms" class="hidden">
        <div class="card">
          <div class="card-hd">
            <h3 class="card-ttl">⭐ دفتر الحضور اليومي ونجوم التميّز السلوكي</h3>
            <span id="lms-summary-badge" class="badge b-ok">0 حاضر</span>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <div class="field"><label for="lms-date">تاريخ الحصة</label><input id="lms-date" class="input ltr" dir="ltr" type="date" onchange="App.renderAttendanceLms()" /></div>
            <div class="field"><label for="lms-roster-sel">اختر الصف أو القائمة</label><select id="lms-roster-sel" class="select" onchange="App.renderAttendanceLms()"><option value="__auto__">جميع طلاب قاعدة البيانات</option></select></div>
          </div>
          <div class="btn-row" style="margin-bottom:10px;">
            <button class="btn btn-success btn-xs" type="button" onclick="App.markAllAttendancePresent()">✅ تحضير الجميع</button>
            <button class="btn btn-primary btn-xs" type="button" onclick="App.shareAttendanceWhatsApp()">📲 كشف الحضور واتساب</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.exportAttendanceCSV()">📊 تصدير Excel CSV</button>
          </div>
          <div id="lms-list"></div>
        </div>
      </div>

            <div id="res-view-analytics" class="hidden">
        <div class="card">
          <div class="card-hd"><h3 class="card-ttl">التحليل الأكاديمي والسيكومتري المتقدم</h3></div>
          <div class="kpi-grid" style="margin-bottom:8px;">
            <div class="kpi-box"><div class="kpi-v" id="an-cnt">0</div><div class="kpi-l">المشاركون</div></div>
            <div class="kpi-box"><div class="kpi-v" id="an-avg">0%</div><div class="kpi-l">المتوسط</div></div>
            <div class="kpi-box"><div class="kpi-v" id="an-pass">0%</div><div class="kpi-l">النجاح 60%+</div></div>
            <div class="kpi-box"><div class="kpi-v" id="an-clean">0%</div><div class="kpi-l">النزاهة</div></div>
          </div>
          <div class="chart-box"><canvas id="an-canvas" width="900" height="380"></canvas></div>
          <div id="an-remedial" class="alert alert-warn hidden" style="margin-top:10px;"></div>
          <div id="psycho-alerts" style="margin-top:10px;"></div>
          <div id="psycho-heatmap" class="mt-10"></div>
          <div id="psycho-table" class="mt-10"></div>
        </div>
      </div>
    </section>

    <!-- ==================== 5. الإعدادات الكاملة (3 تبويبات كاملة!) ==================== -->
    <section id="page-settings" class="page">
      <div class="set-search-wrap search-clr-wrap">
        <input id="set-search-in" class="input" type="search" placeholder="🔍 ابحث عن أي خيار أو إعداد (مثال: صوت، مستويات، رجوع، شهادة، خط، وقت)..." oninput="App.filterSettingsCards(this.value)" />
        <button id="set-search-clr" class="search-clr-btn hidden" type="button" aria-label="مسح البحث" onclick="App.clearSettingsSearch()">×</button>
      </div>
      <div class="set-tabs-strip">
        <button id="set-t-ai" class="set-tab-pill active" type="button" onclick="App.setSettingsView('ai')">1. الذكاء والربط</button>
        <button id="set-t-exams" class="set-tab-pill" type="button" onclick="App.setSettingsView('exams')">2. الاختبارات والمستويات</button>
        <button id="set-t-studio" class="set-tab-pill" type="button" onclick="App.setSettingsView('studio')">3. الشهادات والتصدير</button>
        <button id="set-t-rosters" class="set-tab-pill" type="button" onclick="App.setSettingsView('rosters')">4. الصفوف والأمان</button>
        <button id="set-t-look" class="set-tab-pill" type="button" onclick="App.setSettingsView('look')">5. المظهر والنسخ</button>
      </div>

      <!-- TAB 1: الذكاء والربط السحابي -->
      <div id="set-v-ai" class="set-pane">
        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">محرك الذكاء الاصطناعي (Gemini)</h3><span id="autosave-pill" class="autosave-pill">تم الحفظ تلقائياً ✓</span></div>
          <div id="ai-diag" class="alert hidden"></div>
          <div class="field"><label for="set-gemini-key">مفتاح Google Gemini API *</label><input id="set-gemini-key" class="input ltr" type="password" placeholder="AIzaSy..." autocomplete="off" /></div>
          <div class="toggle-row" style="margin-bottom:8px;">
            <div><span class="t-lbl">استخدام مفتاح Gemini المحفوظ في الخادم (PropertiesService)</span><span class="t-sub">اختياري — اتركه مطفأً إذا كتبت المفتاح أعلاه</span></div>
            <label class="switch"><input id="set-use-srv-key" type="checkbox" /><span class="slider"></span></label>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="set-conn">مسار الاتصال</label>
              <select id="set-conn" class="select">
                <option value="relay" selected>جسر Google السحابي (بدون VPN)</option>
                <option value="direct">اتصال مباشر</option>
              </select>
            </div>
            <div class="field"><label for="set-model">النموذج المفضّل</label><select id="set-model" class="select"></select></div>
          </div>
          <div class="field"><label for="set-style-notes">ذاكرة أسلوب المعلم في صياغة الأسئلة</label><textarea id="set-style-notes" class="textarea" style="min-height:54px;" placeholder="مثال: ركّز على الوضوح وتجنّب الحشو..."></textarea></div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-primary btn-sm" type="button" onclick="App.saveSettings()">حفظ</button>
            <button class="btn btn-gold btn-sm" type="button" onclick="App.testGeminiKey()">فحص المفتاح</button>
          </div>
          <button class="btn btn-outline btn-block btn-xs" type="button" onclick="App.discoverModels()">جلب كل النماذج المتاحة لمفتاحي (نص + صور)</button>
          <button class="btn btn-primary btn-block btn-xs" style="margin-top:8px;" type="button" onclick="App.runSystemHealthCheck()">فحص صحة المنظومة الشامل (الذكاء + السحابة + البوابة + التخزين)</button>
          <button class="btn btn-outline btn-block btn-xs" style="margin-top:8px;" type="button" onclick="App.clearAiDocumentCache()">⚡ مسح ذاكرة الملفات الذكية (AI Document Cache)</button>
        </div>

        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">الهوية والربط السحابي (الروابط وكلمة المرور)</h3></div>
          <div class="grid-2">
            <div class="field"><label for="set-school">اسم المدرسة</label><input id="set-school" class="input" type="text" /></div>
            <div class="field"><label for="set-sign">توقيع المعلم</label><input id="set-sign" class="input" type="text" /></div>
          </div>
          <div class="field"><label for="set-admin-key">كلمة مرور المعلم السرية *</label><input id="set-admin-key" class="input ltr" type="password" autocomplete="off" /></div>
          <div class="field"><label for="set-script-url">رابط خادم Google Apps Script *</label><input id="set-script-url" class="input ltr" type="url" /></div>
          <div class="field"><label for="set-portal-url">رابط بوابة الطلاب (GitHub Pages) *</label><input id="set-portal-url" class="input ltr" type="url" /></div>
          <div class="btn-row">
            <button class="btn btn-primary btn-sm" type="button" onclick="App.saveSettings()">حفظ ومزامنة</button>
            <button class="btn btn-success btn-sm" type="button" onclick="App.testCloudConnection()">فحص السحابة وجلب النتائج</button>
          </div>
        </div>
      </div>

      <!-- TAB 2: الاختبارات والمستويات وبوابة الطالب -->
      <div id="set-v-exams" class="set-pane hidden">
        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">مكتبة أسماء المستويات العمرية (12 حزمة جاهزة + حر)</h3></div>
          <div class="field">
            <label for="set-lv-preset">اختر حزمة تسمية للمستويات الثلاثة (5–8 / 9–11 / 12+)</label>
            <select id="set-lv-preset" class="select" onchange="App.applyLevelPreset(this.value)">
              <option value="pioneers">البراعم / الأشبال / الروّاد (موصى به)</option>
              <option value="academic">التأسيسي / المتوسط / المتقدم (أكاديمي)</option>
              <option value="youth">الناشئة / اليافعون / الشباب</option>
              <option value="mastery">المبتدئ / المتقن / الماهر</option>
              <option value="light">النور / الضياء / المشكاة (تربوي)</option>
              <option value="sky">النجوم / الأقمار / الشموس</option>
              <option value="growth">البذرة / الغرسة / الثمرة</option>
              <option value="tracks">الأساسي / المعياري / الإثرائي</option>
              <option value="circles">الحلقة الأولى / الثانية / الثالثة</option>
              <option value="grades">الصفوف الدنيا / الوسطى / العليا</option>
              <option value="sections">الشعبة أ / الشعبة ب / الشعبة ج</option>
              <option value="tiers">الفئة الصغرى / المتوسطة / الكبرى</option>
            </select>
          </div>
          <div class="grid-2"><div class="field"><label for="set-lv1-name">المستوى 1 (5–8 سنوات)</label><input id="set-lv1-name" class="input" type="text" /></div><div class="field"><label for="set-lv1-age">وصف / عمر 1</label><input id="set-lv1-age" class="input" type="text" /></div></div>
          <div class="grid-2"><div class="field"><label for="set-lv2-name">المستوى 2 (9–11 سنة)</label><input id="set-lv2-name" class="input" type="text" /></div><div class="field"><label for="set-lv2-age">وصف / عمر 2</label><input id="set-lv2-age" class="input" type="text" /></div></div>
          <div class="grid-2"><div class="field"><label for="set-lv3-name">المستوى 3 (12+ سنة)</label><input id="set-lv3-name" class="input" type="text" /></div><div class="field"><label for="set-lv3-age">وصف / عمر 3</label><input id="set-lv3-age" class="input" type="text" /></div></div>
          <button class="btn btn-primary btn-block btn-sm" type="button" onclick="App.saveSettings()">حفظ وتعميم أسماء المستويات</button>
        </div>

        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">ضبط صياغة الأسئلة والعدد والنوع (افتراضياً)</h3></div>
          <div class="grid-2">
            <div class="field"><label for="set-def-dur">مدة الاختبار الافتراضية (دقيقة)</label><input id="set-def-dur" class="input" type="number" min="3" max="180" value="15" /></div>
            <div class="field"><label for="set-def-qcount">عدد الأسئلة الافتراضي (1–100)</label><input id="set-def-qcount" class="input" type="number" min="1" max="100" value="10" /></div>
          </div>
          <div class="grid-2">
            <div class="field"><label for="set-def-qtypes">نمط الأسئلة الافتراضي</label><select id="set-def-qtypes" class="select"><option value="mixed" selected>متنوع (اختيار + صح/خطأ)</option><option value="mcq">اختيار من متعدد فقط</option><option value="tf">صح أو خطأ فقط</option><option value="full">شامل (+ إجابة قصيرة)</option><option value="interactive">تفاعلي (+ ترتيب ومطابقة)</option></select></div>
            <div class="field"><label for="set-def-optcount">عدد خيارات MCQ</label><select id="set-def-optcount" class="select"><option value="3">3 خيارات</option><option value="4" selected>4 خيارات</option><option value="5">5 خيارات</option></select></div>
          </div>
          <div class="grid-2">
            <div class="field"><label for="set-def-qstyle">أسلوب صياغة الأسئلة</label><select id="set-def-qstyle" class="select"><option value="direct" selected>مباشر مدرسي واضح</option><option value="life">مواقف حياتية واقعية</option><option value="memorize">حفظ ونصوص وتعريفات</option><option value="comprehension">فهم واستيعاب وربط</option><option value="applied">مسائل وتمارين تطبيقية</option></select></div>
            <div class="field"><label for="set-def-qlen">طول السؤال</label><select id="set-def-qlen" class="select"><option value="short" selected>قصير ومباشر</option><option value="medium">متوسط وواضح</option><option value="detailed">موقف قصير (سطران)</option></select></div>
          </div>
          <div class="grid-2">
            <div class="field"><label for="set-def-qdiff">درجة الصعوبة الافتراضية</label><select id="set-def-qdiff" class="select"><option value="easy">ميسّرة ومشجّعة</option><option value="balanced" selected>متوازنة للصف</option><option value="challenging">تحدٍ للمتفوقين</option></select></div>
            <div class="field"><label for="set-def-pass">درجة النجاح الافتراضية (%)</label><select id="set-def-pass" class="select"><option value="50">50%</option><option value="60" selected>60%</option><option value="70">70%</option><option value="75">75%</option><option value="80">80%</option></select></div>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">تشكيل كامل بالحركات لعمر 5–8 سنوات</span></div><label class="switch"><input id="set-def-vocl1" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">الالتزام الصارم بمصدر الدرس (منع الأسئلة الخارجية)</span></div><label class="switch"><input id="set-def-strict" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">خلط ترتيب الأسئلة افتراضياً</span></div><label class="switch"><input id="set-def-shufq" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">خلط ترتيب الخيارات افتراضياً</span></div><label class="switch"><input id="set-def-shufo" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">السماح للطالب بالرجوع للسؤال السابق افتراضياً</span></div><label class="switch"><input id="set-def-back" type="checkbox" /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار المؤقت الزمني للطالب</span></div><label class="switch"><input id="set-def-timer" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار الدرجات والشرح التربوي للطالب</span></div><label class="switch"><input id="set-def-pts" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار الأسئلة التي أخطأ فيها الطالب فور التسليم افتراضياً</span></div><label class="switch"><input id="set-def-feedback" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row" style="margin-bottom:10px;"><div><span class="t-lbl">إظهار البطاقة التشجيعية للطالب افتراضياً</span></div><label class="switch"><input id="set-def-show-card" type="checkbox" checked /><span class="slider"></span></label></div>
          <button class="btn btn-primary btn-block btn-sm" type="button" onclick="App.saveSettings()">حفظ وتطبيق إعدادات الاختبارات</button>
          <button class="btn btn-success btn-block btn-xs" style="margin-top:8px;" type="button" onclick="App.enableFeedbackAllExams()">✅ تفعيل عرض الأسئلة الخاطئة لجميع الاختبارات السابقة في السحابة</button>
        </div>
      </div>

      <!-- TAB 3: الاستوديو والشهادات -->
      <div id="set-v-studio" class="set-pane hidden">
        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">الإعدادات الافتراضية للبطاقات التشجيعية والشهادات (10 قوالب)</h3></div>
          <div class="grid-2">
            <div class="field"><label for="set-cert-l1">قالب شهادة المستوى 1 (5–8)</label><select id="set-cert-l1" class="select"><option value="sprout_garden" selected>حديقة البراعم</option><option value="crystal_slab">لوح الكريستال 2027</option><option value="harvard_diploma">دبلوم هارفارد العاجي</option><option value="royal_laurel">إكليل الغار الملكي</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option><option value="skill_badge">وسام التميّز المهاري</option></select></div>
            <div class="field"><label for="set-cert-l2">قالب شهادة المستوى 2 (9–11)</label><select id="set-cert-l2" class="select"><option value="crystal_slab" selected>لوح الكريستال 2027</option><option value="sprout_garden">حديقة البراعم</option><option value="harvard_diploma">دبلوم هارفارد العاجي</option><option value="royal_laurel">إكليل الغار الملكي</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option><option value="titanium_medallion">وسام التيتانيوم</option></select></div>
          </div>
          <div class="field"><label for="set-export-res">دقة تصدير الصور الافتراضية (الشهادات والكشوف)</label><select id="set-export-res" class="select"><option value="8k" selected>Ultra-HD فائقة (أقصى دقة آمنة)</option><option value="4k">4K احترافية (3840px)</option><option value="2k">Full HD سريعة (2160px)</option></select></div>
          <div class="field"><label for="set-cert-l3">قالب شهادة المستوى 3 (12+)</label><select id="set-cert-l3" class="select"><option value="royal_laurel" selected>إكليل الغار الملكي</option><option value="harvard_diploma">دبلوم هارفارد العاجي</option><option value="harvard_a4_landscape">شهادة طباعة A4 أفقية</option><option value="crystal_slab">لوح الكريستال 2027</option><option value="titanium_medallion">وسام التيتانيوم</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option></select></div>
          <div class="aw-editor-box" style="margin:8px 0 10px;">
            <div style="font-weight:900;font-size:0.8rem;margin-bottom:6px;">🎚️ حدود تصنيف نتائج الاختبارات للبطاقات (قابلة للتعديل)</div>
            <div class="aw-score-grid" style="margin-top:0;margin-bottom:6px;">
              <div class="field" style="margin-bottom:0;"><label for="set-th-perfect">علامة كاملة %</label><input id="set-th-perfect" class="input ltr" type="number" min="95" max="100" value="100" onchange="App.saveSettings()" /></div>
              <div class="field" style="margin-bottom:0;"><label for="set-th-excellence">تفوق متميز %</label><input id="set-th-excellence" class="input ltr" type="number" min="80" max="99" value="90" onchange="App.saveSettings()" /></div>
              <div class="field" style="margin-bottom:0;"><label for="set-th-excellent">أداء ممتاز %</label><input id="set-th-excellent" class="input ltr" type="number" min="70" max="95" value="80" onchange="App.saveSettings()" /></div>
            </div>
            <div class="aw-score-grid" style="margin-top:0;margin-bottom:6px;">
              <div class="field" style="margin-bottom:0;"><label for="set-th-verygood">جيد جداً %</label><input id="set-th-verygood" class="input ltr" type="number" min="60" max="89" value="70" onchange="App.saveSettings()" /></div>
              <div class="field" style="margin-bottom:0;"><label for="set-th-good">أداء جيد %</label><input id="set-th-good" class="input ltr" type="number" min="50" max="79" value="60" onchange="App.saveSettings()" /></div>
              <div class="field" style="margin-bottom:0;"><label for="set-th-goodstart">بداية موفقة %</label><input id="set-th-goodstart" class="input ltr" type="number" min="30" max="69" value="50" onchange="App.saveSettings()" /></div>
            </div>
            <div class="grid-2">
              <div class="field" style="margin-bottom:0;"><label for="set-th-delta">أدنى تحسن لبطاقة التحسن (+%)</label><input id="set-th-delta" class="input ltr" type="number" min="2" max="30" value="5" onchange="App.saveSettings()" /></div>
              <div class="toggle-row" style="padding:4px 0;"><div><span class="t-lbl" style="font-size:0.74rem;">موافقة المعلم قبل الإرسال</span></div><label class="switch"><input id="set-aw-require-approval" type="checkbox" checked onchange="App.saveSettings()" /><span class="slider"></span></label></div>
            </div>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">تاريخ هجري وميلادي مزدوج على الشهادات</span></div><label class="switch"><input id="set-hijri" type="checkbox" checked onchange="App.saveSettings()" /><span class="slider"></span></label></div>
          <div class="toggle-row" style="margin-bottom:10px;"><div><span class="t-lbl">ختم تحقق رقمي QR على الشهادات</span></div><label class="switch"><input id="set-qr-cert" type="checkbox" checked onchange="App.saveSettings()" /><span class="slider"></span></label></div>
          <div style="border-top:1px solid var(--border);padding-top:10px;margin:10px 0;">
            <div style="font-weight:900;font-size:0.84rem;margin-bottom:6px;">تخصيص سلم التقديرات اللفظية (يظهر على الشهادات):</div>
            <div class="grid-2">
              <div class="field"><label for="set-gr-90">تقدير 90% فأعلى</label><input id="set-gr-90" class="input" type="text" value="ممتاز بامتياز" /></div>
              <div class="field"><label for="set-gr-80">تقدير 80% – 89%</label><input id="set-gr-80" class="input" type="text" value="ممتاز" /></div>
            </div>
            <div class="grid-2">
              <div class="field"><label for="set-gr-70">تقدير 70% – 79%</label><input id="set-gr-70" class="input" type="text" value="جيد جداً" /></div>
              <div class="field"><label for="set-gr-60">تقدير النجاح (60%+)</label><input id="set-gr-60" class="input" type="text" value="جيد" /></div>
            </div>
            <div class="field"><label for="set-gr-low">دون درجة النجاح</label><input id="set-gr-low" class="input" type="text" value="يحتاج متابعة" /></div>
          </div>
          <button class="btn btn-primary btn-block btn-sm" type="button" onclick="App.saveSettings()">حفظ إعدادات الشهادات</button>
        </div>
      </div>

      <!-- TAB 4: الصفوف والتوقيع والأمان -->
      <div id="set-v-rosters" class="set-pane hidden">
        <div class="card set-card">
          <div class="card-hd">
            <h3 class="card-ttl">دفتر الصفوف المحفوظة (<span id="ros-cnt">0</span>)</h3>
            <div style="display:flex;gap:5px;"><button class="btn btn-outline btn-xs" type="button" onclick="App.syncRostersCloud()">رفع للسحابة</button><button class="btn btn-primary btn-xs" type="button" onclick="App.pullRostersCloud()">جلب من السحابة</button></div>
          </div>
          <div class="field"><label for="ros-name">اسم الصف أو الحلقة *</label><input id="ros-name" class="input" type="text" placeholder="الصف الرابع أ" /></div>
          <div class="field"><label for="ros-names">أسماء الطلاب (سطر لكل طالب) *</label><textarea id="ros-names" class="textarea" style="min-height:86px;"></textarea></div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button id="btn-save-ros" class="btn btn-primary btn-sm" type="button" onclick="App.saveRoster()">حفظ الصف</button>
            <button class="btn btn-outline btn-sm" type="button" onclick="App.resetRosterForm()">صف جديد</button>
          </div>
          <div id="ros-list"></div>
        </div>

        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">لوحة توقيع المعلم الخطّي الحقيقي (للشهادات والبوستات)</h3></div>
          <div class="sig-pad-wrap"><canvas id="sig-canvas" width="520" height="130" style="touch-action:none;"></canvas></div>
          <div class="btn-row">
            <button class="btn btn-success btn-xs" type="button" onclick="App.saveSignaturePad()">اعتماد التوقيع</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.clearSignaturePad()">مسح اللوح</button>
            <button class="btn btn-danger btn-xs" type="button" onclick="App.clearSavedSignature()">حذف المحفوظ</button>
          </div>
        </div>

        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">الأمان وشعار المدرسة وسجل التدقيق</h3></div>
          <div class="grid-2">
            <div class="field"><label for="set-pin">رمز قفل التطبيق PIN (SHA-256)</label><input id="set-pin" class="input ltr" type="password" inputmode="numeric" maxlength="8" placeholder="اتركه فارغاً لإبقائه بلا قفل" /></div>
            <div class="field">
              <label>شعار المدرسة المخصّص</label>
              <input id="logo-file" type="file" accept="image/*" class="hidden" />
              <div class="btn-row">
                <button class="btn btn-outline btn-sm" type="button" onclick="document.getElementById('logo-file').click()">رفع الشعار</button>
                <button class="btn btn-danger btn-xs" type="button" onclick="App.clearSchoolLogo()">حذف</button>
              </div>
            </div>
          </div>
          <div class="btn-row">
            <button class="btn btn-primary btn-xs" type="button" onclick="App.saveSettings()">حفظ الأمان</button>
            <button class="btn btn-danger btn-xs" type="button" onclick="App.disableAppPin()">إلغاء القفل</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openAuditLogModal()">سجل التدقيق</button>
          </div>
        </div>
      </div>

      <!-- TAB 5: المظهر ووضع العرض والنسخ الاحتياطي -->
      <div id="set-v-look" class="set-pane hidden">
        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">وضع العرض (بسيط / احترافي) والسمات المعمارية (10 سمات)</h3></div>
          <div class="grid-2">
            <div class="field">
              <label for="set-ui-mode">وضع واجهة التطبيق</label>
              <select id="set-ui-mode" class="select" onchange="App.setUiMode(this.value)">
                <option value="simple" selected>الوضع البسيط الواضح (لا يشتت)</option>
                <option value="expert">الوضع الاحترافي الشامل (كل الخيارات)</option>
              </select>
            </div>
            <div class="field">
              <label for="set-font-sz">حجم خط الواجهة</label>
              <select id="set-font-sz" class="select" onchange="App.applyDisplayLive()"><option value="sm">صغير</option><option value="md" selected>متوسط</option><option value="lg">كبير</option></select>
            </div>
          </div>
                    <div id="set-live-preview" class="set-live-prev">
            <div style="font-weight:900;margin-bottom:2px;">👁️ معاينة حيّة للخط والتباين (WCAG AA + BiDi)</div>
            <div style="font-size:0.86rem;">قواعد التجويد و <bdi dir="ltr">Tawhid OS v90.0</bdi> • العلامة: <bdi dir="ltr">19 / 20 (95%)</bdi> — <span class="badge b-ok">ممتاز ✓</span></div>
          </div>
          <div id="theme-grid" class="theme-grid" style="margin-top:10px;"></div>
          <div style="border-top:1px solid var(--border);margin-top:12px;padding-top:10px;">
            <div class="card-hd" style="margin-bottom:8px;">
              <strong style="font-size:0.84rem;">🌙 حزمة الأيقونات الإسلامية والتعليمية (20 أيقونة 3D)</strong>
              <span class="badge b-accent">20 أيقونة نقية ✓</span>
            </div>
            <div class="muted" style="font-size:0.73rem;margin-bottom:8px;">الأيقونة الأولى (هلال ومصحف رملي ذهبي) مُثبّتة كأيقونة أندرويد الخارجية (<code>assets/icon-512.png</code>) وكل الأيقونات الـ 20 متوفرة في <code>public/launcher-icons/</code>. اضغط أي أيقونة لاعتمادها فوراً شعاراً للتطبيق والشهادات:</div>
            <div id="launcher-icon-grid" class="icon-picker-grid"></div>
            <input id="set-custom-icon-file" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" onchange="App.onCustomIconUpload(this)" />
            <div class="btn-row" style="margin-top:8px;">
              <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('set-custom-icon-file').click()">🖼️ استيراد أيقونة خاصة من الجهاز</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.restoreDefaultLauncherIcon()">↩ استعادة الأيقونة الأصلية</button>
            </div>
            <div class="muted" style="font-size:0.7rem;margin-top:6px;line-height:1.5;">ℹ️ ملاحظة أندرويد الصادقة: تبديل الأيقونة هنا يُحدّث فوراً شعار التطبيق الداخلي والشهادات وPWA؛ أما تبديل الأيقونة الخارجية في Launcher أندرويد فيتطلب تعريف <code>activity-alias</code> في ملف <code>AndroidManifest.xml</code> الأصلي أو استبدال <code>assets/icon-512.png</code> قبل بناء الـ APK.</div>
          </div>
        </div>

        <!-- ==================== NEON TITAN v4.0: AUDIO, NOTIFICATIONS, VIBRATION, WIDGETS & CUSTOMIZATION CENTER ==================== -->
        <div id="exp-audio-card" class="card set-card">
          <div class="card-hd">
            <h3 class="card-ttl">🔊 مركز النظام الصوتي (Web Audio + نغمة مخصّصة)</h3>
            <button class="btn btn-gold btn-xs" type="button" onclick="App.testExperienceSound()">▶ اختبار الصوت</button>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">تفعيل أصوات التطبيق الداخلية</span></div><label class="switch"><input id="exp-aud-on" type="checkbox" checked onchange="App.updateExperienceFromUI()" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin-top:6px;">
            <div class="field"><label for="exp-aud-pack">مكتبة النغمات (6 أنماط)</label><select id="exp-aud-pack" class="select" onchange="App.updateExperienceFromUI();App.testExperienceSound()"><option value="crystal">كريستال نقي</option><option value="marimba">ماريمبا دافئ</option><option value="classic">كلاسيكي هادئ</option><option value="soft_chime">رنين ناعم</option><option value="digital">رقمي حديث</option><option value="oud_warm">وتر شرقي دافئ</option></select></div>
            <div class="field"><label for="exp-aud-vol">مستوى الصوت (<span id="exp-aud-vol-lbl">55%</span>)</label><input id="exp-aud-vol" type="range" min="0.1" max="1" step="0.05" value="0.55" style="width:100%;accent-color:var(--primary);" oninput="App.updateExperienceFromUI()" /></div>
          </div>
          <div class="hs-toggle-grid">
            <label class="hs-tog-chip"><span>تفاعل الأزرار</span><input id="exp-aud-click" type="checkbox" onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>أصوات النجاح والتأكيد</span><input id="exp-aud-ok" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>أصوات التنبيه</span><input id="exp-aud-alert" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>أصوات الأخطاء</span><input id="exp-aud-err" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>أصوات التنقل</span><input id="exp-aud-nav" type="checkbox" onchange="App.updateExperienceFromUI()" /></label>
          </div>
          <input id="exp-aud-file" type="file" accept="audio/*" class="hidden" onchange="App.onCustomAudioUpload(this)" />
          <div class="btn-row" style="margin-top:8px;">
            <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('exp-aud-file').click()">🎵 اختيار ملف صوتي من الجهاز</button>
            <button id="exp-aud-clr" class="btn btn-danger btn-xs hidden" type="button" onclick="App.clearCustomAudioFile()">إزالة النغمة المخصّصة</button>
          </div>
          <div id="exp-aud-note" class="muted" style="font-size:0.7rem;margin-top:6px;line-height:1.5;">ℹ️ تعمل الأصوات الداخلية فوراً عبر Web Audio بدون إنترنت وتتوقف تلقائياً عند مغادرة التطبيق لحماية البطارية (التشغيل الصوتي بالخلفية عند قفل الشاشة يتطلب Foreground Service أصلياً في أندرويد).</div>
        </div>

        <div id="exp-notif-card" class="card set-card">
          <div class="card-hd">
            <h3 class="card-ttl">🔔 مركز الإشعارات والتنبيهات</h3>
            <div style="display:flex;gap:5px;">
              <button id="exp-ntf-test-btn" class="btn btn-gold btn-xs" type="button" onclick="App.testExperienceNotification()">🔔 معاينة</button>
              <button id="exp-ntf-inbox-btn" class="btn btn-outline btn-xs" type="button" onclick="App.openNotificationInboxModal()">📥 السجل</button>
            </div>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">تفعيل نظام الإشعارات</span></div><label class="switch"><input id="exp-ntf-on" type="checkbox" checked onchange="App.updateExperienceFromUI()" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin-top:6px;">
            <div class="field"><label for="exp-ntf-mode">طريقة عرض الإشعار</label><select id="exp-ntf-mode" class="select" onchange="App.updateExperienceFromUI()"><option value="banner">شريط إشعار تفاعلي علوي</option><option value="toast">إشعار خفيف أسفل الشاشة</option><option value="system">إشعار النظام (عند منح الإذن)</option></select></div>
            <div class="field"><label>إذن إشعارات النظام</label><button id="exp-ntf-perm-btn" class="btn btn-outline btn-sm btn-block" type="button" onclick="App.requestAppNotificationPermission()">فحص / طلب الإذن</button></div>
          </div>
          <div class="hs-toggle-grid">
            <label class="hs-tog-chip"><span>نتائج الاختبارات</span><input id="exp-ntf-exam" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>حالة المزامنة</span><input id="exp-ntf-sync" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>تنبيهات خزنة الأمان</span><input id="exp-ntf-bk" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>التذكيرات التعليمية</span><input id="exp-ntf-rem" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
          </div>
          <div class="exp-sub-box" style="margin-top:8px;margin-bottom:0;">
            <div style="font-weight:900;font-size:0.76rem;margin-bottom:6px;">⏰ جدولة تذكير تعليمي سريع</div>
            <div class="grid-2" style="margin-bottom:6px;">
              <input id="exp-rem-txt" class="input" type="text" placeholder="مثال: تصحيح اختبار التوحيد..." />
              <select id="exp-rem-min" class="select"><option value="5">بعد 5 دقائق</option><option value="15" selected>بعد 15 دقيقة</option><option value="30">بعد 30 دقيقة</option><option value="60">بعد ساعة</option></select>
            </div>
            <div class="btn-row">
              <button class="btn btn-primary btn-xs" type="button" onclick="App.scheduleAppReminder()">⏰ تفعيل التذكير</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.cancelAppReminder()">إلغاء</button>
            </div>
            <div id="exp-rem-status" class="muted" style="font-size:0.71rem;margin-top:5px;">لا يوجد تذكير مجدول حالياً</div>
          </div>
        </div>

        <div id="exp-vib-card" class="card set-card">
          <div class="card-hd">
            <h3 class="card-ttl">📳 محرك الاهتزاز والاستجابة اللمسية (7 أنماط)</h3>
            <button class="btn btn-gold btn-xs" type="button" onclick="App.testExperienceVibration()">📳 اختبار الآن</button>
          </div>
          <div id="exp-vib-cap" class="muted" style="font-size:0.72rem;margin-bottom:6px;">جارٍ فحص قدرات محرك الاهتزاز...</div>
          <div class="toggle-row"><div><span class="t-lbl">تفعيل الاهتزاز والاستجابة اللمسية</span></div><label class="switch"><input id="exp-vib-on" type="checkbox" checked onchange="App.updateExperienceFromUI()" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin-top:6px;">
            <div class="field"><label for="exp-vib-pat">نمط الاهتزاز</label><select id="exp-vib-pat" class="select" onchange="App.updateExperienceFromUI();App.testExperienceVibration()"><option value="short">نبضة قصيرة</option><option value="double">نبضة مزدوجة</option><option value="triple">نبضة ثلاثية</option><option value="long">نبضة طويلة</option><option value="gentle">لمسة ناعمة</option><option value="strong">تنبيه قوي</option><option value="custom">نمط مخصّص (مللي ثانية)</option></select></div>
            <div class="field"><label for="exp-vib-custom">النمط المخصّص (مثال: 30,60,30)</label><input id="exp-vib-custom" class="input ltr" type="text" value="30,60,30" oninput="App.updateExperienceFromUI()" /></div>
          </div>
          <div class="hs-toggle-grid">
            <label class="hs-tog-chip"><span>اهتزاز التفاعلات</span><input id="exp-vib-int" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>اهتزاز الإشعارات</span><input id="exp-vib-ntf" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>اهتزاز التنبيهات</span><input id="exp-vib-alt" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
          </div>
        </div>

        <div id="exp-widget-card" class="card set-card">
          <div class="card-hd">
            <h3 class="card-ttl">🧩 مركز الودجات التفاعلية الحية (6 أنماط)</h3>
            <span class="badge b-primary">تحديث حي ✓</span>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار شبكة الودجات الحية في الرئيسية</span></div><label class="switch"><input id="exp-wid-on" type="checkbox" checked onchange="App.updateExperienceFromUI()" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin-top:6px;">
            <div class="field"><label for="exp-wid-style">نمط تصميم الودجت</label><select id="exp-wid-style" class="select" onchange="App.updateExperienceFromUI()"><option value="medium" selected>متوسط متوازن (Medium)</option><option value="compact">مضغوط 3 أعمدة (Compact)</option><option value="detailed">مفصّل عريض (Detailed)</option><option value="minimal">هادئ مبسّط (Minimal)</option><option value="transparent">شفّاف أنيق (Transparent)</option><option value="dark">داكن فاخر (Dark)</option><option value="light">فاتح نقي (Light)</option></select></div>
            <div class="field"><label for="exp-wid-rad">انحناء زوايا الودجت (<span id="exp-wid-rad-lbl">18px</span>)</label><input id="exp-wid-rad" type="range" min="8" max="28" step="2" value="18" style="width:100%;accent-color:var(--primary);" oninput="App.updateExperienceFromUI()" /></div>
          </div>
          <div class="hs-toggle-grid">
            <label class="hs-tog-chip"><span>ودجت الاختبارات</span><input id="exp-wid-exam" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>ودجت النتائج والمتوسط</span><input id="exp-wid-res" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>ودجت بطاقات التكريم</span><input id="exp-wid-hon" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>ودجت البطاقات التعليمية</span><input id="exp-wid-crd" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>ودجت المزامنة</span><input id="exp-wid-sync" type="checkbox" checked onchange="App.updateExperienceFromUI()" /></label>
            <label class="hs-tog-chip"><span>ودجت خزنة الأمان</span><input id="exp-wid-bk" type="checkbox" onchange="App.updateExperienceFromUI()" /></label>
          </div>
          <div style="font-weight:900;font-size:0.75rem;margin-top:8px;margin-bottom:4px;">↕️ ترتيب الودجات في الرئيسية:</div><div id="exp-wid-order" class="cs-fav-bar" style="margin-bottom:4px;"></div>
          <div class="muted" style="font-size:0.7rem;margin-top:6px;line-height:1.5;">ℹ️ الودجات أعلاه تعمل تفاعلياً وببيانات حية داخل الشاشة الرئيسية للتطبيق؛ أما إضافة Android Home-Screen AppWidget خارج التطبيق فتتطلب فئة Kotlin <code>AppWidgetProvider</code> داخل مشروع <code>android/</code> الأصلي.</div>
        </div>

        <div id="exp-design-card" class="card set-card">
          <div class="card-hd">
            <h3 class="card-ttl">🎨 محرك التخصيص الشامل: الألوان، الأشكال، 3D والحركة</h3>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.resetExperienceAll()">↩ الافتراضي</button>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">تفعيل ألواني المخصّصة (Primary & Accent)</span></div><label class="switch"><input id="exp-col-on" type="checkbox" onchange="App.updateExperienceFromUI()" /><span class="slider"></span></label></div>
          <div class="exp-color-row">
            <label class="exp-color-pick"><span>اللون الرئيسي</span><input id="exp-col-pri" type="color" value="#9A430B" oninput="App.updateExperienceFromUI()" /></label>
            <label class="exp-color-pick"><span>لون الإبراز (Accent)</span><input id="exp-col-acc" type="color" value="#D97706" oninput="App.updateExperienceFromUI()" /></label>
          </div>
          <div class="grid-2">
            <div class="field"><label for="exp-surf-style">نمط الأسطح</label><select id="exp-surf-style" class="select" onchange="App.updateExperienceFromUI()"><option value="elevated3d" selected>3D نافر فاخر</option><option value="classic">كلاسيكي متزن</option><option value="minimal">مسطّح هادئ (Minimal)</option><option value="neumorphic">ناعم مجسّم (Neumorphic)</option></select></div>
            <div class="field"><label for="exp-depth-3d">عمق التأثير ثلاثي الأبعاد</label><select id="exp-depth-3d" class="select" onchange="App.updateExperienceFromUI()"><option value="rich" selected>غني متوازن</option><option value="ultra">عميق 3D Ultra</option><option value="soft">خفيف ناعم</option><option value="off">إيقاف الظلال 3D</option></select></div>
          </div>
          <div class="field"><label for="exp-rad-px">استدارة الزوايا العامة (<span id="exp-rad-lbl">18px</span>)</label><input id="exp-rad-px" type="range" min="8" max="28" step="2" value="18" style="width:100%;accent-color:var(--primary);" oninput="App.updateExperienceFromUI()" /></div>
          <div class="grid-2">
            <div class="field"><label for="exp-mot-style">نمط انتقال الصفحات</label><select id="exp-mot-style" class="select" onchange="App.updateExperienceFromUI()"><option value="slide_rtl" selected>انزلاق أفقي RTL ذكي</option><option value="vertical">انزلاق عمودي ناعم</option><option value="scale">تكبير متدرّج (Scale)</option><option value="fade">تلاشي هادئ (Fade)</option><option value="none">بدون حركة</option></select></div>
            <div class="field"><label for="exp-mot-speed">سرعة الحركة</label><select id="exp-mot-speed" class="select" onchange="App.updateExperienceFromUI()"><option value="fast">سريعة (140ms)</option><option value="normal" selected>متوازنة (230ms)</option><option value="relaxed">هادئة (340ms)</option></select></div>
          </div>
          <div class="toggle-row" style="margin-bottom:8px;"><div><span class="t-lbl">تقليل الحركة (Reduced Motion للراحة البصرية)</span></div><label class="switch"><input id="exp-mot-red" type="checkbox" onchange="App.updateExperienceFromUI()" /><span class="slider"></span></label></div>
          <div class="btn-row">
            <button class="btn btn-primary btn-xs" type="button" onclick="App.saveCustomThemePresetPrompt()">💾 حفظ كسمة مخصّصة</button>
          </div>
          <div id="exp-presets-bar" class="cs-fav-bar hidden" style="margin-top:8px;"></div>
        </div>

        <div class="card set-card">
          <div class="card-hd">
            <h3 class="card-ttl">🛡️ خزنة النسخ الاحتياطي والاسترداد الآمن</h3>
            <span class="badge b-ok">تحقق Checksum ✓</span>
          </div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-primary btn-xs" type="button" onclick="App.exportBackupJSON('full')">💾 نسخة شاملة كاملة</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.exportBackupJSON('personal_data')">📚 بياناتي فقط</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.exportBackupJSON('settings_only')">⚙️ الإعدادات فقط</button>
            <button class="btn btn-success btn-xs" type="button" onclick="App.exportResultsCSV()">📊 إكسل CSV</button>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <button class="btn btn-outline btn-sm" type="button" onclick="document.getElementById('restore-file').click()">📥 استعادة مع فحص الأمان</button>
            <button class="btn btn-gold btn-sm" type="button" onclick="App.openBackupHistoryModal()">🕒 سجل نقاط الأمان (5)</button>
          </div>
          <button class="btn btn-outline btn-block btn-xs" style="margin-bottom:8px;" type="button" onclick="App.openDataIntegrityModal()">🩺 فحص سلامة البيانات والتخزين المحلي</button>
          <input id="restore-file" type="file" accept="application/json" class="hidden" />
          <div class="field" style="margin-bottom:6px;">
            <label for="set-auto-backup">تكرار نقطة الأمان التلقائية المحلية (IndexedDB)</label>
            <select id="set-auto-backup" class="select" onchange="App.setAutoBackupFreq(this.value)">
              <option value="daily" selected>يومياً تلقائياً (موصى به)</option>
              <option value="weekly">أسبوعياً تلقائياً</option>
              <option value="off">يدوياً فقط</option>
            </select>
          </div>
          <div id="set-storage-info" class="muted" style="margin:8px 0 8px;font-size:0.76rem;text-align:center;">مساحة التخزين المحلي: جارٍ الحساب...</div>
          <button class="btn btn-danger btn-block btn-xs" type="button" onclick="App.resetPreferencesSafe()">إعادة ضبط التفضيلات للافتراضي (مع حفظ المفاتيح والروابط)</button>
        </div>
      </div>
    </section>
  </main>

  <nav class="bottom-dock">
    <button type="button" class="dock-btn active" data-tab="home" onclick="App.goTab('home')">${ICONS.home}<span>الرئيسية</span></button>
    <button type="button" class="dock-btn studio-hl" data-tab="studio" onclick="App.goTab('studio')">${ICONS.studio}<span>البطاقات</span></button>
    <button type="button" class="dock-btn" data-tab="exams" onclick="App.goTab('exams')">${ICONS.exam}<span>الاختبارات</span></button>
    <button type="button" class="dock-btn" data-tab="results" onclick="App.goTab('results')">${ICONS.award}<span>النتائج</span></button>
  </nav>

  <!-- ==================== النوافذ المنبثقة الكاملة ==================== -->
  <div id="modal-award" role="dialog" aria-modal="true" class="modal-bg hidden">
    <div class="hs-modal-sheet">
      <div class="cs-topbar" style="margin-bottom:8px;">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          <h3 class="card-ttl" id="aw-title" style="font-size:0.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">صانع بطاقات التكريم 2027</h3>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
          <button class="btn btn-outline btn-xs" type="button" onclick="App.undoHonorEdit()" aria-label="تراجع">↩ تراجع</button>
          <button class="btn btn-gold btn-xs" type="button" onclick="App.applySmartAwardAI()">✨ ذكي</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-award')" aria-label="إغلاق">إغلاق</button>
        </div>
      </div>

      <div id="aw-launch-hub" class="aw-hub-strip">
        <button class="aw-hub-pill is-primary" type="button" onclick="App.openStructuredAwardOrchestrationModal()">✨ خطة AI المنظّمة</button>
        <button class="aw-hub-pill" type="button" onclick="App.awardHubFocusCategory('perfect')">💯 العلامة الكاملة</button>
        <button class="aw-hub-pill" type="button" onclick="App.awardHubFocusCategory('excellence')">🌟 التفوّق والتميّز</button>
        <button class="aw-hub-pill" type="button" onclick="App.awardHubFocusCategory('improvement')">🚀 التحسّن</button>
        <button class="aw-hub-pill" type="button" onclick="App.awardHubFocusCategory('encourage')">💪 التشجيع</button>
        <button class="aw-hub-pill" type="button" onclick="App.openBatchAwardsStudioModal()">📦 تكريم جماعي</button>
        <button class="aw-hub-pill" type="button" onclick="App.openAwardPersonalTemplatesModal()">⭐ قوالبي المحفوظة</button>
      </div>

      <div id="aw-student-nav" class="aw-student-nav">
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardStudent(-1)" aria-label="الطالب السابق">▶</button>
        <select id="aw-student-pick" class="select" onchange="App.onAwardStudentPick(this.value)">
          <option value="__manual__">✍️ إدخال نتيجة اختبار يدوياً</option>
        </select>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardStudent(1)" aria-label="الطالب التالي">◀</button>
      </div>

      <div class="hs-stage-frame">
        <div id="aw-artboard-host" class="hs-stage-scaler"></div>
      </div>

      <div id="aw-exam-ctx-bar" class="hs-ctx-strip">📊 مرتبطة بنتائج الاختبارات الفعلية</div>

      <div id="aw-pager" class="cs-pager hidden">
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardPage(-1)">الصفحة السابقة</button>
        <span id="aw-pager-txt" class="muted" style="font-weight:800;">صفحة 1 من 1</span>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardPage(1)">الصفحة التالية</button>
      </div>

      <div class="cs-tool-dock">
        <button id="aw-tbtn-ai" class="cs-tool-btn" type="button" onclick="App.setAwardToolTab('ai')"><span class="cs-tool-ico">✨</span><span>ذكاء AI</span></button>
        <button id="aw-tbtn-designs" class="cs-tool-btn active" type="button" onclick="App.setAwardToolTab('designs')"><span class="cs-tool-ico">🎨</span><span>100×100</span></button>
        <button id="aw-tbtn-data" class="cs-tool-btn" type="button" onclick="App.setAwardToolTab('data')"><span class="cs-tool-ico">✏️</span><span>النتيجة والنصوص</span></button>
        <button id="aw-tbtn-export" class="cs-tool-btn" type="button" onclick="App.setAwardToolTab('export')"><span class="cs-tool-ico">📤</span><span>تصدير وسجل</span></button>
      </div>

      <div id="aw-pane-ai" class="card hidden">
        <div class="card-hd">
          <h3 class="card-ttl">✨ الذكاء الاصطناعي لبطاقات نتائج الاختبارات</h3>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.setAwardToolTab('')">إغلاق</button>
        </div>
        <div class="muted" style="font-size:0.74rem;margin-bottom:10px;line-height:1.55;">يقرأ الذكاء النتيجة الرسمية من قاعدة بيانات الاختبارات (دون تعديل أي درجة) ليصمّم لك القالب واللون والشخصية والعبارة الأنسب للطالب.</div>

        <button class="btn btn-gold btn-block btn-sm" style="margin-bottom:10px;" type="button" onclick="App.aiAutoDesignHonorCard()">✨ تصميم بطاقة تكريم كاملة بالذكاء (قالب + لون + عبارة)</button>

        <div class="grid-2" style="margin-bottom:8px;">
          <div class="field" style="margin-bottom:0;">
            <label for="aw-ai-tone">أسلوب العبارة التحفيزية</label>
            <select id="aw-ai-tone" class="select">
              <option value="warm" selected>تحفيزي دافئ (عقلية النمو)</option>
              <option value="formal">رسمي أكاديمي رصين</option>
              <option value="kids">مبسّط ومبهج للبراعم</option>
              <option value="growth">احتفاء بالتحسّن والتطوّر</option>
            </select>
          </div>
          <div class="field" style="margin-bottom:0;">
            <label for="aw-ai-style">أسلوب الرسم التوليدي</label>
            <select id="aw-ai-style" class="select">
              <option value="pixar3d" selected>بيكسار 3D سينمائي</option>
              <option value="disney_story">ديزني قصصي مبهج</option>
              <option value="watercolor">ألوان مائية فنية</option>
              <option value="royal_gold">شعار ملكي ذهبي 3D</option>
              <option value="cosmic_space">فضاء ونجوم متألّقة</option>
              <option value="flat_vector">فيكتور عصري نظيف</option>
            </select>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:8px;">
          <button class="btn btn-primary btn-sm" type="button" onclick="App.generateAwardPraiseAI()">✍️ كتابة عبارة بالذكاء</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="App.generateAwardMascotAI()">🎨 توليد رسم AI 3D</button>
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
          <button class="btn btn-outline btn-sm" type="button" onclick="document.getElementById('aw-bg-picker').click()">🖼️ رفع صورة من الهاتف</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="App.copyNeonAwardPrompt()">📋 نسخ أمر لـ Gemini</button>
        </div>
        <button id="aw-bg-clr" class="btn btn-danger btn-block btn-xs hidden" type="button" onclick="App.clearAwardBackdrop()">🗑️ إزالة الصورة المخصصة والعودة للكرتون المدمج</button>
        <input id="aw-bg-picker" type="file" accept="image/*" class="hidden" />
      </div>

      <div id="aw-pane-designs" class="card">
        <div class="card-hd">
          <h3 class="card-ttl">🎨 استوديو 100 قالب × 100 لون + التحكم الكامل</h3>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.setAwardToolTab('')">إغلاق</button>
        </div>

        <div class="btn-row" style="margin-bottom:8px;">
          <button class="btn btn-gold btn-xs" type="button" onclick="App.applySmartAwardAI()">✨ اقتراح ذكي</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.randomizeAward100x100()">🎲 مفاجأة مبهرة</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleHonorFavorite()">⭐ حفظ بالمفضلة</button>
        </div>
        <div id="aw-fav-bar" class="cs-fav-bar hidden"></div>
        <div style="font-weight:900;font-size:0.8rem;margin-bottom:5px;">🏛️ 20 اتجاهاً فاخراً لشهادات نتائج الاختبارات:</div>
        <div id="aw-directions-strip" class="cs-dir-strip"></div>

        <div class="card-hd" style="margin-bottom:6px;">
          <strong style="font-size:0.82rem;">📐 قوالب نتائج الاختبارات (100 قالب • 10 فئات)</strong>
          <span id="aw-design-count" class="badge b-primary">100 / 100 بطاقة</span>
        </div>
        <input id="aw-design-search" class="input" type="search" style="margin-bottom:6px;" placeholder="ابحث في 100 قالب (علامة كاملة، تفوق، ممتاز، جيد، تحسن، مثابرة...)" oninput="App.searchAwardDesigns100(this.value)" />
        <div id="aw-design-cats" class="cs-cat-strip"></div>
        <div id="aw-designs-grid" class="cs-fmt-grid"></div>

        <div style="font-weight:900;font-size:0.8rem;margin:8px 0 6px;">🦁 الشخصيات الكرتونية التحفيزية (16 شخصية 8K أوفلاين):</div>
        <div id="aw-mascots-strip" class="aw-mascot-strip"></div>

        <div class="card-hd" style="margin-bottom:6px;">
          <strong style="font-size:0.82rem;">🌈 لوحات الألوان (100 لون • WCAG 2.2 AA ✓)</strong>
          <span id="aw-color-count" class="badge b-accent">100 / 100 لون</span>
        </div>
        <input id="aw-color-search" class="input" type="search" style="margin-bottom:6px;" placeholder="ابحث في 100 لون (ذهبي، زمردي، سماوي، سبورة، دافئ...)" oninput="App.searchAwardColors100(this.value)" />
        <div id="aw-color-cats" class="cs-cat-strip"></div>
        <div id="aw-colors-grid" class="cs-theme-grid"></div>

        <div class="grid-2" style="margin-top:8px;">
          <div class="field">
            <label for="aw-ratio">المقاس</label>
            <select id="aw-ratio" class="select" onchange="App.onHonorDesignChange('ratio', this.value)">
              <option value="1:1" selected>1:1 مربع (واتساب/فيسبوك)</option>
              <option value="4:5">4:5 عمودي (ممتاز للجوال)</option>
              <option value="9:16">9:16 ستوري وريلز</option>
              <option value="a4_land">A4 شهادة أفقية للطباعة</option>
            </select>
          </div>
          <div class="field">
            <label for="aw-font">الخط العربي</label>
            <select id="aw-font" class="select" onchange="App.onHonorDesignChange('font', this.value)">
              <option value="Cairo" selected>Cairo عصري</option>
              <option value="IBM Plex Sans Arabic">IBM Plex أكاديمي</option>
              <option value="Amiri">Amiri كلاسيكي</option>
              <option value="Tajawal">Tajawal ناعم</option>
              <option value="Aref Ruqaa">Aref Ruqaa خطّي</option>
            </select>
          </div>
        </div>

        <div class="field">
          <label for="aw-fscale">حجم الخط (<span id="aw-fscale-lbl">100%</span>)</label>
          <div class="hs-scale-row">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.nudgeHonorFontScale(-0.05)" aria-label="تصغير الخط">−</button>
            <input id="aw-fscale" type="range" min="0.80" max="1.30" step="0.05" value="1" oninput="App.onHonorDesignChange('fontScale', this.value)" />
            <button class="btn btn-outline btn-xs" type="button" onclick="App.nudgeHonorFontScale(0.05)" aria-label="تكبير الخط">+</button>
          </div>
        </div>

        <div class="field">
          <label for="aw-sign-mode">نمط التوقيع السفلي</label>
          <select id="aw-sign-mode" class="select" onchange="App.onHonorDesignChange('signMode', this.value)">
            <option value="school" selected>توقيع المدرسة والمعلم</option>
            <option value="fb_gold">توقيع ذهبي + شعار فيسبوك</option>
            <option value="cam_gold">توقيع ذهبي + شعار كاميرا</option>
            <option value="none">بدون توقيع</option>
          </select>
        </div>

        <div style="font-weight:900;font-size:0.79rem;margin-top:8px;">🎛️ إظهار وإخفاء عناصر البطاقة (تحكّم كامل):</div>
        <div class="hs-toggle-grid">
          <label class="hs-tog-chip"><span>إخفاء الرقم (التصنيف فقط)</span><input id="aw-hide-score" type="checkbox" onchange="App.toggleAwardHideScore()" /></label>
          <label class="hs-tog-chip"><span>شريط التقدّم البصري</span><input id="aw-show-meter" type="checkbox" checked onchange="App.onHonorVisToggle('showMeter', this.checked)" /></label>
          <label class="hs-tog-chip"><span>النجوم التقييمية</span><input id="aw-show-stars" type="checkbox" checked onchange="App.onHonorVisToggle('showStars', this.checked)" /></label>
          <label class="hs-tog-chip"><span>الشخصية / الرسم</span><input id="aw-show-mascot" type="checkbox" checked onchange="App.onHonorVisToggle('showMascot', this.checked)" /></label>
          <label class="hs-tog-chip"><span>مقارنة الاختبار السابق</span><input id="aw-show-delta" type="checkbox" checked onchange="App.onHonorVisToggle('showDelta', this.checked)" /></label>
          <label class="hs-tog-chip"><span>عدد الصحيحة والخاطئة</span><input id="aw-show-cw" type="checkbox" checked onchange="App.onHonorVisToggle('showCorrectWrong', this.checked)" /></label>
          <label class="hs-tog-chip"><span>رمز التحقق QR</span><input id="aw-show-qr" type="checkbox" checked onchange="App.onHonorVisToggle('showQr', this.checked)" /></label>
        </div>
      </div>

      <div id="aw-pane-data" class="card hidden">
        <div class="card-hd">
          <h3 class="card-ttl">✏️ تعديل النتيجة والنصوص والبيانات</h3>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.setAwardToolTab('')">إغلاق</button>
        </div>
        <div class="muted" style="font-size:0.73rem;margin-bottom:8px;">💡 ضع أي كلمة في العبارة بين نجمتين <b>*مثل هذا*</b> لإبرازها بلون متباين أنيق.</div>

        <div id="aw-student-editor" class="aw-editor-box">
          <div class="grid-2" style="margin-bottom:6px;">
            <input id="aw-st-name" class="input" type="text" placeholder="اسم الطالب الثلاثي..." oninput="App.onAwardDataInput('name')" />
            <input id="aw-exam-title" class="input" type="text" placeholder="اسم الاختبار..." oninput="App.onAwardDataInput('exam')" />
          </div>
          <div class="grid-2" style="margin-bottom:6px;">
            <input id="aw-subject" class="input" type="text" placeholder="المادة الدراسية..." oninput="App.renderAwardNow()" />
            <input id="aw-grade" class="input" type="text" placeholder="الصف / المستوى..." oninput="App.renderAwardNow()" />
          </div>
          <div class="aw-score-grid">
            <div class="field" style="margin-bottom:0;"><label for="aw-score-val">الدرجة</label><input id="aw-score-val" class="input ltr" type="number" step="0.5" min="0" value="10" oninput="App.onAwardDataInput('score')" /></div>
            <div class="field" style="margin-bottom:0;"><label for="aw-score-max">الكلية</label><input id="aw-score-max" class="input ltr" type="number" step="0.5" min="1" value="10" oninput="App.onAwardDataInput('max')" /></div>
            <div class="field" style="margin-bottom:0;"><label for="aw-score-pct">النسبة %</label><input id="aw-score-pct" class="input ltr" type="number" min="0" max="100" value="100" oninput="App.onAwardDataInput('pct')" /></div>
          </div>
        </div>

        <div class="field" style="margin-bottom:8px;">
          <label for="aw-praise-sel">مكتبة عبارات نتائج الاختبارات الجاهزة</label>
          <select id="aw-praise-sel" class="select" onchange="App.applyAwardPraisePreset()">
            <option value="">✨ عبارة تلقائية ذكية حسب نتيجة الاختبار</option>
            <option value="علامة كاملة! أنت *نجم متألق*!">💯 100%: علامة كاملة! أنت نجم متألق!</option>
            <option value="*إنجاز مذهل*، تستحق الفخر!">💯 100%: إنجاز مذهل، تستحق الفخر!</option>
            <option value="أبدعت وأثبت أنك *قادر على التميز*!">💯 100%: أبدعت وأثبت أنك قادر على التميز!</option>
            <option value="*تفوق رائع*، استمر في الإبداع!">🌟 90–99%: تفوق رائع، استمر في الإبداع!</option>
            <option value="أنت *قريب جداً من القمة*!">🌟 90–99%: أنت قريب جداً من القمة!</option>
            <option value="نتيجة *تستحق التصفيق*!">🌟 90–99%: نتيجة تستحق التصفيق!</option>
            <option value="*أداء ممتاز*، واصل تقدمك!">🏅 80–89%: أداء ممتاز، واصل تقدمك!</option>
            <option value="أنت تتقدم *بخطوات رائعة*!">🏅 80–89%: أنت تتقدم بخطوات رائعة!</option>
            <option value="*عمل مميز*، أحسنت!">🏅 80–89%: عمل مميز، أحسنت!</option>
            <option value="أحسنت، أنت تسير في *الاتجاه الصحيح*!">📈 70–79%: أحسنت، أنت تسير في الاتجاه الصحيح!</option>
            <option value="لديك *إمكانيات رائعة*!">📈 70–79%: لديك إمكانيات رائعة!</option>
            <option value="واصل التدريب وستصل إلى *الأفضل*!">📈 70–79%: واصل التدريب وستصل إلى الأفضل!</option>
            <option value="نتيجة جيدة، تستطيع *تحقيق المزيد*!">✅ 60–69%: نتيجة جيدة، تستطيع تحقيق المزيد!</option>
            <option value="كل اختبار *فرصة جديدة* للتقدم!">✅ 60–69%: كل اختبار فرصة جديدة للتقدم!</option>
            <option value="استمر، فأنت *قادر على التحسن*!">✅ 60–69%: استمر، فأنت قادر على التحسن!</option>
            <option value="*بداية موفقة*، والقادم أجمل!">🌱 50–59%: بداية موفقة، والقادم أجمل!</option>
            <option value="لا تتوقف، فكل محاولة *تعلم جديد*!">🌱 50–59%: لا تتوقف، فكل محاولة تعلم جديد!</option>
            <option value="ثق بنفسك، أنت *تستطيع التقدم*!">🌱 50–59%: ثق بنفسك، أنت تستطيع التقدم!</option>
            <option value="لا بأس، التعلم *رحلة من المحاولات*!">💪 &lt;50%: لا بأس، التعلم رحلة من المحاولات!</option>
            <option value="كل خطأ يساعدك على *التعلم*!">💪 &lt;50%: كل خطأ يساعدك على التعلم!</option>
            <option value="حاول مرة أخرى، نحن *نؤمن بقدرتك*!">💪 &lt;50%: حاول مرة أخرى، نحن نؤمن بقدرتك!</option>
            <option value="اليوم نتعلم، وغداً *نتقدم*!">💪 &lt;50%: اليوم نتعلم، وغداً نتقدم!</option>
            <option value="رائع! لقد *تحسنت* عن المرة السابقة!">🚀 تحسن: رائع! لقد تحسنت عن المرة السابقة!</option>
            <option value="تقدمك *يستحق الاحتفال*!">🚀 تحسن: تقدمك يستحق الاحتفال!</option>
            <option value="أنت تثبت أن *الاجتهاد يصنع الفرق*!">🚀 تحسن: أنت تثبت أن الاجتهاد يصنع الفرق!</option>
          </select>
        </div>

        <div id="aw-note-wrap" class="field" style="margin-bottom:8px;">
          <label for="aw-note">العبارة التشجيعية (اتركه فارغاً للعبارة التلقائية)</label>
          <input id="aw-note" class="input" type="text" placeholder="اكتب عبارتك أو عدّلها هنا..." oninput="App.renderAwardNow()" />
        </div>
        <div class="grid-2" style="margin-bottom:6px;">
          <input id="aw-custom-title" class="input" type="text" placeholder="عنوان البطاقة (اختياري)..." oninput="App.renderAwardNow()" />
          <input id="aw-custom-sub" class="input" type="text" placeholder="ديباجة الإهداء (اختياري)..." oninput="App.renderAwardNow()" />
        </div>
        <div class="grid-2" style="margin-bottom:6px;">
          <input id="aw-date" class="input" type="text" placeholder="تاريخ الاختبار..." oninput="App.renderAwardNow()" />
          <input id="aw-school-ov" class="input" type="text" placeholder="اسم المدرسة (اختياري)..." oninput="App.renderAwardNow()" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <input id="aw-teacher-ov" class="input" type="text" placeholder="اسم المعلم / التوقيع (اختياري)..." oninput="App.renderAwardNow()" />
        </div>
        <div id="aw-skill-wrap" class="field hidden"><select id="aw-skill-sel" class="select" onchange="App.onAwardSkillChange()"><option value="وسام نتيجة الاختبار">وسام نتيجة الاختبار</option></select></div>
        <div id="aw-cat-strip" class="hidden"><div id="aw-arch-strip"></div></div>
      </div>

      <div id="aw-pane-export" class="card hidden">
        <div class="card-hd">
          <h3 class="card-ttl">📤 الاعتماد، سجل الإنجازات، والتصدير 8K</h3>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.setAwardToolTab('')">إغلاق</button>
        </div>

        <div class="toggle-row" style="margin-bottom:10px;padding:8px 11px;border-radius:14px;background:var(--accent-soft);border:1.5px solid var(--primary);">
          <div><span class="t-lbl">✓ اعتماد المعلم للبطاقة قبل الإرسال والمشاركة</span></div>
          <label class="switch"><input id="aw-teacher-approved" type="checkbox" /><span class="slider"></span></label>
        </div>

        <div class="grid-2" style="margin-bottom:8px;">
          <button id="aw-btn-qa" class="btn btn-outline btn-sm" type="button" onclick="App.runActiveAwardQualityAudit()">🩺 فحص جودة البطاقة</button>
          <button id="aw-btn-batch" class="btn btn-gold btn-sm" type="button" onclick="App.openBatchAwardsStudioModal()">📦 تكريم جماعي مدقّق</button>
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
          <button class="btn btn-primary btn-sm" type="button" onclick="App.saveCurrentAwardRecord()">💾 حفظ بسجل إنجازات الطالب</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="App.openAwardAchievementHistory()">📜 سجل إنجازات الطلاب</button>
        </div>

        <div class="grid-2" style="margin-bottom:8px;">
          <select id="aw-export-res" class="select" onchange="App.onChangeExportQuality(this.value)">
            <option value="8k" selected>Ultra-HD أقصى دقة آمنة</option>
            <option value="4k">4K حقيقية (3840px)</option>
            <option value="2k">دقة 2K سريعة (2160px)</option>
          </select>
          <button class="btn btn-success btn-sm" type="button" onclick="App.shareAwardPng()">📲 مشاركة PNG 8K</button>
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
          <button class="btn btn-primary btn-sm" type="button" onclick="App.downloadAwardPng()">💾 حفظ PNG 8K</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="App.shareAwardPdf()">📄 مشاركة PDF</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-outline btn-xs" type="button" onclick="App.exportVectorAwardPdf()">🖨️ طباعة PDF متجه ∞</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.exportAwardReel()">🎬 فيديو Reels</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.downloadAwardJpeg()">🖼️ حفظ JPEG</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.saveCurrentAwardAsPersonalTemplate()">⭐ حفظ كقالب شخصي</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.openClassroomProjector('award')">📽️ السبورة</button>
        </div>
      </div>
    </div>
  </div>

  <div id="modal-qr" role="dialog" aria-modal="true" class="modal-bg center hidden">
    <div class="modal-sheet" style="max-width:420px;text-align:center;">
      <div class="card-hd"><h3 class="card-ttl" id="qr-title">رابط ورمز QR للاختبار</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-qr')">إغلاق</button></div>
      <div class="qr-frame"><canvas id="qr-canvas" width="210" height="210"></canvas></div>
      <input id="qr-link" class="input ltr" type="text" readonly style="text-align:center;font-size:0.78rem;margin-bottom:10px;" />
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" type="button" onclick="App.copyQrLink()">نسخ الرابط</button>
        <button class="btn btn-success btn-sm" type="button" onclick="App.shareQrInvite()">مشاركة واتساب</button>
      </div>
    </div>
  </div>

  <div id="modal-bulk" role="dialog" aria-modal="true" class="modal-bg hidden">
    <div class="modal-sheet">
      <div class="card-hd"><h3 class="card-ttl">لصق أسئلة جاهزة</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-bulk')">إغلاق</button></div>
      <p class="muted" style="margin-bottom:8px;">ضع نجمة * أمام الإجابة الصحيحة وافصل بين كل سؤالين بسطر فارغ:</p>
      <textarea id="bulk-txt" class="textarea" style="min-height:150px;" placeholder="ما أول أركان الإسلام؟&#10;* الشهادتان&#10;الصيام&#10;الزكاة&#10;الحج"></textarea>
      <button class="btn btn-primary btn-block" style="margin-top:10px;" type="button" onclick="App.importBulkQuestions()">استيراد الأسئلة</button>
    </div>
  </div>

  <div id="modal-offline" role="dialog" aria-modal="true" class="modal-bg hidden">
    <div class="modal-sheet">
      <div class="card-hd"><h3 class="card-ttl">استيراد أكواد الإنقاذ الميداني</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-offline')">إغلاق</button></div>
      <p class="muted" style="margin-bottom:8px;">الصق كود <code>TAWHID_OFFLINE_V1:...</code> لتصحيحه رسمياً على الخادم:</p>
      <textarea id="offline-txt" class="textarea ltr" style="min-height:120px;font-size:0.78rem;" placeholder="TAWHID_OFFLINE_V1:..."></textarea>
      <div id="offline-log" class="alert hidden" style="margin-top:8px;"></div>
      <button class="btn btn-success btn-block" style="margin-top:8px;" type="button" onclick="App.processOfflineImport()">تحقق وصحّح وسجّل في السحابة</button>
    </div>
  </div>

  <div id="modal-confirm" role="dialog" aria-modal="true" class="modal-bg center hidden">
    <div class="modal-sheet" style="max-width:390px;text-align:center;">
      <h3 class="card-ttl" id="cf-title" style="justify-content:center;margin-bottom:8px;">تأكيد</h3>
      <p class="muted" id="cf-msg" style="margin-bottom:15px;"></p>
      <div class="btn-row">
        <button class="btn btn-outline" type="button" id="cf-no">إلغاء</button>
        <button class="btn btn-danger" type="button" id="cf-yes">تأكيد</button>
      </div>
    </div>
  </div>

  <div id="modal-prompt" role="dialog" aria-modal="true" class="modal-bg center hidden">
    <div class="modal-sheet" style="max-width:410px;text-align:center;">
      <h3 class="card-ttl" id="pr-title" style="justify-content:center;margin-bottom:8px;">إدخال قيمة</h3>
      <p class="muted" id="pr-msg" style="margin-bottom:12px;"></p>
      <input id="pr-input" class="input" type="text" style="margin-bottom:14px;text-align:center;" />
      <div class="btn-row">
        <button class="btn btn-outline" type="button" id="pr-no">إلغاء</button>
        <button class="btn btn-primary" type="button" id="pr-yes">حفظ</button>
      </div>
    </div>
  </div>

  <div id="modal-sheet" role="dialog" aria-modal="true" class="modal-bg hidden">
    <div class="modal-sheet">
      <div class="card-hd"><h3 class="card-ttl" id="ms-title">التفاصيل</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.closeSheetModal()">إغلاق</button></div>
      <div id="ms-body"></div>
    </div>
  </div>

  
  <div id="modal-projector" class="projector-bg hidden">
    <div class="projector-bar">
      <strong id="proj-lbl">وضع السبورة الصفّية</strong>
      <div class="flex-gap-5">
        <button class="btn btn-danger btn-xs" type="button" onclick="App.closeModal('modal-projector')">إغلاق (Esc)</button>
      </div>
    </div>
    <div class="projector-canvas"><img id="proj-img" alt="عرض السبورة" /></div>
  </div>

  <div id="busy" class="busy-bg hidden"><div class="busy-card"><div class="spinner"></div><p id="busy-msg" style="margin:0;font-weight:800;font-size:0.88rem;">جارٍ التنفيذ...</p></div></div>
  <div id="toast" class="toast"></div>
  <div id="smart-notif-banner" class="smart-notif-banner hidden" role="status" aria-live="polite"></div>
`;
}
