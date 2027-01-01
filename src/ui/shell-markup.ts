import { ICONS } from './icons';

export function buildShellMarkup(): string {
  return `
  <div id="top-progress" class="top-progress hidden"></div>
  <div id="smart-notif-banner" class="smart-notif-banner hidden" role="status" aria-live="polite"></div>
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
          </div>
          <p class="brand-sub"><span id="net-dot" class="status-dot"></span><span id="hdr-teacher">جمال خالد قطريب</span></p>
        </div>
      </div>
      <div class="top-actions">
        <button id="btn-quick-lock" class="icon-btn hidden" type="button" onclick="App.lockAppNow()" title="قفل فوري للتطبيق" aria-label="قفل فوري للتطبيق">${ICONS.lock}</button>
        <button id="btn-privacy-blur" class="icon-btn" type="button" onclick="App.togglePrivacyBlur()" title="إخفاء أسماء الطلاب للتصوير" aria-label="إخفاء أسماء الطلاب">👁️</button>
        <button id="btn-focus-top" class="icon-btn" type="button" onclick="App.toggleFocusMode()" title="وضع التركيز" aria-label="وضع التركيز">${ICONS.target}</button>
        <button id="btn-global-search" class="icon-btn" type="button" onclick="App.openGlobalSearch()" title="بحث شامل" aria-label="بحث شامل">${ICONS.search}</button>
        <button id="btn-sync" class="icon-btn" type="button" onclick="App.syncAll(true)" title="مزامنة سحابية" aria-label="مزامنة سحابية">${ICONS.sync}</button>
        <button id="btn-settings-top" class="icon-btn accent" type="button" onclick="App.goTab('settings')" title="الإعدادات" aria-label="الإعدادات">${ICONS.gear}</button>
      </div>
    </div>
    <div id="hdr-date-strip" class="hdr-date-strip">
      <span id="hdr-dual-date">📅 مدرسة التوحيد • لوحة اليوم</span>
      <span id="hdr-live-pill" class="hdr-date-pill">0 اختبار • 0 ورقة • v110.0</span>
    </div>
  </header>

  <main class="shell">
    <div id="ptr-indicator" class="ptr-indicator hidden" aria-live="polite">↓ اسحب للأسفل للتحديث الفوري...</div>
    <div id="ctx-crumb" class="ctx-crumb">
      <div class="ctx-crumb-path" id="ctx-crumb-txt">أنت هنا: <strong>الرئيسية</strong></div>
      <div class="ctx-crumb-acts">
        <button id="btn-ui-mode" class="mode-pill" type="button" onclick="App.toggleUiMode()">الوضع البسيط</button>
        <button id="btn-crumb-home" class="btn btn-outline btn-xs hidden" type="button" onclick="App.goTab('home')">الرئيسية</button>
      </div>
    </div>
    <div id="offline-status-bar" class="bp-bar hidden" style="border-color:var(--accent);margin-bottom:10px;">
      <span id="offline-status-txt" style="font-size:0.76rem;font-weight:800;">✈️ الوضع المحلي (أوفلاين)</span>
      <div style="display:flex;gap:5px;flex-shrink:0;"><button id="btn-sync-queue-mgr" class="btn btn-outline btn-xs" type="button" onclick="App.openSyncQueueManagerModal()">📋 الطابور</button><button id="offline-sync-now-btn" class="btn btn-primary btn-xs hidden" type="button" onclick="App.syncAll(true)">🔄 مزامنة</button></div>
    </div>
    <!-- ==================== 1. الرئيسية (ملخص اليوم ونبض المدرسة — v110.0) ==================== -->
    <section id="page-home" class="page active">
      <div id="judge-banner" class="alert alert-warn hidden">
        <div style="font-weight:900;margin-bottom:4px;">وضع العرض التحكيمي مُفعّل — بياناتك الحقيقية محفوظة بأمان.</div>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleJudgeDemoMode()">إيقاف العرض واستعادة بياناتي</button>
      </div>
      <div id="warn-api" class="alert alert-warn hidden">لم تُدخل مفتاح <strong>Google Gemini API</strong> بعد — افتح <strong>الإعدادات</strong> لإضافته.</div>
      <div id="warn-admin" class="alert alert-bad hidden">أدخل <strong>كلمة مرور المعلم السرية</strong> و<strong>رابط خادم Apps Script</strong> لجلب اختباراتك ونتائجك. <button class="btn btn-outline btn-xs mt-8" type="button" onclick="App.openOnboardingWizard()">فتح معالج الإعداد السريع</button></div>
      <div id="warn-sync-err" class="alert alert-bad hidden"></div>
      <div id="home-smart-brief" class="bp-bar hidden" style="margin-bottom:10px;"></div>

      <!-- 1. Executive Summary Card (Circular Ring + 4 Clickable 2x2 KPIs) -->
      <div id="home-pulse-card" class="card">
        <div class="card-hd">
          <h3 class="card-ttl">☀️ ملخص مدرسة التوحيد ونبض الصف</h3>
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
            <div class="kpi-grid" style="margin-bottom:0;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;">
              <div class="kpi-box-click" onclick="App.goTab('exams');App.setExamsView('bank')"><div class="kpi-v" id="kpi-exams">0</div><div class="kpi-l">الاختبارات</div></div>
              <div class="kpi-box-click" onclick="App.goTab('results');App.setResultsView('papers')"><div class="kpi-v" id="kpi-subs">0</div><div class="kpi-l">أوراق الطلاب</div></div>
              <div class="kpi-box-click" onclick="App.goTab('results');App.setResultsView('analytics')"><div class="kpi-v" id="kpi-avg">0%</div><div class="kpi-l">المتوسط العام</div></div>
              <div class="kpi-box-click" onclick="App.goTab('results');App.quickFilterResultsGrade('top')"><div class="kpi-v" id="kpi-top">0</div><div class="kpi-l">المتفوقون 85%+</div></div>
            </div>
          </div>
        </div>
        <div id="home-goal-bar" class="goal-3d-wrap hidden"></div>
        <div id="home-tier-dist" class="tier-dist-wrap hidden"></div>
        <details id="home-insights-drawer" class="drawer" style="margin-top:10px;margin-bottom:0;">
          <summary><span>${ICONS.bulb} رؤى وتحليلات ذكية للصف (أوفلاين)</span><span class="badge b-primary">مختصر</span></summary>
          <div id="home-insights-panel" class="drawer-body">
            <div id="home-insights-list" class="insight-grid"></div>
          </div>
        </details>
      </div>

      <!-- 1b. Executive Next-Best-Action Card (3-Second Clarity!) -->
      <div id="home-next-action-card" class="home-next-action-card">
        <div class="hna-body">
          <div class="hna-kicker">🧭 القرار التالي الآن</div>
          <div id="home-next-action-txt" class="hna-text">المنظومة جاهزة — ابدأ بإنشاء اختبار أو مزامنة أحدث النتائج.</div>
        </div>
        <button id="home-next-action-btn" class="btn btn-primary btn-xs" type="button" onclick="App.runHomeNextAction()">تنفيذ ↖</button>
      </div>

      <!-- 2. 4 Iconic Colored Quick-Launch Squares -->
      <div id="home-quick-squares" class="home-quick-squares">
        <button class="hq-sq-btn" type="button" onclick="App.quickLaunchExam()">
          <span class="hq-sq-ico sq-green">${ICONS.exam}</span>
          <span class="hq-sq-lbl">اختبار جديد</span>
        </button>
        <button id="btn-home-reports-hd" class="hq-sq-btn" type="button" onclick="App.openVisualReportsStudio('batch')">
          <span class="hq-sq-ico sq-blue">${ICONS.chart}</span>
          <span class="hq-sq-lbl">التقارير HD</span>
        </button>
        <button class="hq-sq-btn" type="button" onclick="App.goTab('results');App.setResultsView('classes')">
          <span class="hq-sq-ico sq-purple">${ICONS.users}</span>
          <span class="hq-sq-lbl">سجل الطلاب</span>
        </button>
        <button class="hq-sq-btn" type="button" onclick="App.goTab('studio')">
          <span class="hq-sq-ico sq-amber">${ICONS.palette}</span>
          <span class="hq-sq-lbl">البطاقات</span>
        </button>
      </div>

      <!-- 3. Priority Now & Top Podium Card -->
      <div id="home-priority-card" class="home-priority-card">
        <div class="card-hd" style="margin-bottom:8px;">
          <h3 class="card-ttl">🎯 أولوية الآن وأوائل الطلاب</h3>
          <div style="display:flex;gap:5px;flex-shrink:0;"><button id="btn-home-leaderboard" class="btn btn-gold btn-xs" type="button" onclick="App.openClassroomLeaderboardModal()">🏆 سبورة الشرف</button><button class="btn btn-outline btn-xs" type="button" onclick="App.openVisualReportsStudio('compare')">التحليل والمقارنة ↖</button></div>
        </div>
        <div id="home-at-risk" class="home-prio-alert hidden"></div>
        <div id="home-top3-wrap" class="podium-mini hidden"></div>
      </div>

      <div id="home-widgets-rack" class="home-widgets-rack hidden"></div>

      <!-- 4. Compact Quick Exam Generator Panel -->
      <div class="hero-panel">
        <div class="hero-top">
          <h2 class="hero-h">توليد اختبار فوري من عنوان أو صورة</h2>
          <span class="badge b-primary" id="home-model-badge">gemini-3.5-flash-lite</span>
        </div>
        <input id="home-topic" class="hero-input" type="text" placeholder="اكتب عنوان الدرس: اجتنبوا السبع الموبقات، الكسور والتناسب..." />
        <input id="home-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
        <div class="grid-2">
          <button class="btn btn-primary btn-sm" type="button" onclick="App.quickLaunchExam()">${ICONS.exam} اختبار 3 مستويات</button>
          <button class="btn btn-gold btn-sm" type="button" onclick="App.goTab('studio')">${ICONS.palette} استوديو البطاقات</button>
        </div>
      </div>

      <!-- 5. 4 Executive Access Tiles (Preserves all E2E button targets) -->
      <div id="home-bento-card" class="bento-launch">
        <button class="bento-tile t-exam" type="button" onclick="App.goTab('exams');App.setExamsView('bank')">
          <span class="bento-ico">${ICONS.books}</span>
          <span class="bento-t">بنك الاختبارات</span>
          <span class="bento-s">تعديل، معاينة، وروابط الطلاب</span>
        </button>
        <button class="bento-tile t-dir" type="button" onclick="App.goTab('results');App.setResultsView('classes')">
          <span class="bento-ico">${ICONS.users}</span>
          <span class="bento-t">الطلاب وكشف 8K</span>
          <span class="bento-s">سجل شامل ودمج الأسماء</span>
        </button>
        <button class="bento-tile t-award" type="button" onclick="App.goTab('results');App.setResultsView('lms')">
          <span class="bento-ico">${ICONS.star}</span>
          <span class="bento-t">الحضور والنجوم</span>
          <span class="bento-s">تحضير يومي وتقرير واتساب</span>
        </button>
        <button class="bento-tile t-studio" type="button" onclick="App.openDemoAwardStudio()">
          <span class="bento-ico">${ICONS.trophy}</span>
          <span class="bento-t">شهادات التوحيد 2027</span>
          <span class="bento-s">بطاقات تكريم ومنصة الشرف</span>
        </button>
      </div>

      <div id="home-recent-card" class="card">
        <div class="card-hd">
          <h3 class="card-ttl">${ICONS.award} أحدث النتائج الواصلة</h3>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.goTab('results')">عرض الكل</button>
        </div>
        <div id="home-recent"></div>
      </div>

      <details id="home-tools-drawer" class="drawer">
        <summary><span>أدوات سريعة (التشخيص، المستويات، واتساب، الإنقاذ)</span><span class="badge b-accent">v110.0</span></summary>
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
            <button id="btn-home-web-research" class="btn btn-primary btn-xs" type="button" onclick="App.openWebResearchModal()">🌐 بحث معرفي موثّق</button>
            <button id="btn-home-dash-cust" class="btn btn-gold btn-xs" type="button" onclick="App.openDashboardCustomizerModal()">🎛️ تخصيص الرئيسية</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleJudgeDemoMode()">وضع التحكيم</button>
          </div>
        </div>
      </details>
    </section>

    <!-- ==================== 2. استوديو البطاقات التعليمية العالمي (v110.0) ==================== -->
    <section id="page-studio" class="page">
      <div class="split-pane">
        <div>
          <div class="cs-topbar">
            <div class="cs-tb-grp">
              <span class="badge b-accent cs-cnt-pill" id="cs-slide-counter">بطاقة 1 / 1</span>
              <button class="btn btn-outline btn-xs cs-ico-sm" type="button" onclick="App.undoCardEdit()" aria-label="تراجع">↩</button>
              <button class="btn btn-outline btn-xs cs-ico-sm" type="button" onclick="App.redoCardEdit()" aria-label="إعادة">↪</button>
              <button id="cs-btn-study-flip" class="btn btn-gold btn-xs" type="button" onclick="App.openCardStudyFlipModal()">🧠 دراسة</button>
            </div>
            <div class="cs-tb-grp">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openCardGalleryModal()">🗂️ المعرض</button>
              <button class="btn btn-primary btn-xs" type="button" onclick="App.saveCurrentCardDeck()">💾 حفظ</button>
            </div>
          </div>

          <div id="cs-sticky-source" class="cs-sticky-source hidden">
            <img id="cs-sticky-thumb" class="cs-sticky-thumb hidden" src="" alt="المصدر المرفق" />
            <span id="cs-sticky-lbl" style="flex:1;font-size:0.74rem;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">📎 ملف مرفق</span>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.hideStickySourceBar()" aria-label="إخفاء الشريط">✕</button>
          </div>
          <div class="cs-stage-frame">
            <div id="cs-stage-host" class="cs-stage-scaler"></div>
          </div>

          <div id="cs-pager" class="cs-pager hidden">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.stepCardSlide(-1)">▶ السابقة</button>
            <span id="cs-pager-lbl" class="muted" style="font-weight:800;">الشريحة 1 من 1</span>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.stepCardSlide(1)">التالية ◀</button>
          </div>
          <div id="cs-slide-thumbs" class="h-strip hidden" style="margin:4px 0;"></div>

          <div id="cs-quick-fmt-strip" class="h-strip" style="margin:6px 0;">
            <button class="chip-btn" data-qfmt="summary" type="button" onclick="App.onCardDesignChange('format','summary')">🧩 ملخص</button>
            <button class="chip-btn" data-qfmt="qa" type="button" onclick="App.onCardDesignChange('format','qa')">❓ سؤال وجواب</button>
            <button class="chip-btn" data-qfmt="mindmap" type="button" onclick="App.onCardDesignChange('format','mindmap')">🗺️ خريطة ذهنية</button>
            <button class="chip-btn" data-qfmt="timeline" type="button" onclick="App.onCardDesignChange('format','timeline')">⏳ خط زمني</button>
            <button class="chip-btn" data-qfmt="compare" type="button" onclick="App.onCardDesignChange('format','compare')">⚖️ مقارنة</button>
          </div>
          <div id="cs-readability-bar" class="cs-readability-bar tone-ok"><span>✅ وضوح قرائي مثالي</span></div>
          <div class="cs-tool-dock">
            <button id="cs-btn-ai" class="cs-tool-btn" type="button" onclick="App.toggleCardPanel('ai')"><span class="cs-tool-ico">${ICONS.spark}</span><span>ذكاء AI</span></button>
            <button id="cs-btn-design" class="cs-tool-btn" type="button" onclick="App.toggleCardPanel('design')"><span class="cs-tool-ico">${ICONS.palette}</span><span>التصميم</span></button>
            <button id="cs-btn-edit" class="cs-tool-btn" type="button" onclick="App.toggleCardPanel('edit')"><span class="cs-tool-ico">${ICONS.edit}</span><span>النصوص</span></button>
            <button id="cs-btn-export" class="cs-tool-btn" type="button" onclick="App.toggleCardPanel('export')"><span class="cs-tool-ico">${ICONS.shareOut}</span><span>تصدير</span></button>
          </div>
        </div>

        <div>
          <!-- Panel 1: AI Generator & Hero Image -->
          <div id="cs-panel-ai" class="card hidden">
            <div class="card-hd">
              <h3 class="card-ttl">✨ إنشاء بطاقات بالذكاء الصنعي</h3>
              <div style="display:flex;gap:5px;">
                <button id="cs-btn-new-clean" class="btn btn-primary btn-xs" type="button" onclick="App.startCleanNewCardDeck()">✨ بطاقة جديدة نظيفة</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCardPanel('')">إغلاق</button>
              </div>
            </div>
            <div class="grid-2">
              <div class="field"><label for="cs-ai-title">عنوان الدرس أو الحكمة</label><input id="cs-ai-title" class="input" type="text" placeholder="مثال: أحكام الذبح، التناسب..." oninput="App.checkCardContextGuard()" /></div>
              <div class="field"><label for="cs-ai-subject">المادة</label><input id="cs-ai-subject" class="input" type="text" placeholder="التربية الإسلامية" /></div>
            </div>
            <div class="field"><div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;"><label for="cs-ai-source" style="margin:0;">نص الدرس أو النقاط (اختياري)</label><button id="cs-btn-clear-src" class="btn btn-danger btn-xs" type="button" onclick="App.clearCardSourceTextOnly()">🧹 مسح النص</button></div><textarea id="cs-ai-source" class="textarea" style="min-height:92px;" placeholder="الصق نص الدرس هنا أو اتركه فارغاً للتوليد من الصورة المرفقة فقط..." oninput="App.onCardSourceInput()"></textarea></div>
            <input id="cs-ai-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
            <div class="grid-2" style="margin-bottom:8px;">
              <button class="btn btn-outline btn-sm" type="button" onclick="document.getElementById('cs-ai-file').click()">📎 إرفاق صورة كتاب / PDF</button>
              <select id="cs-ai-slides" class="select">
                <option value="1" selected>1️⃣ بطاقة واحدة شاملة (تملأ كل ملم)</option>
                <option value="2">2️⃣ بطاقتان متوازنتان</option>
                <option value="3">3️⃣ سلسلة 3 بطاقات</option>
                <option value="4">4️⃣ سلسلة 4 بطاقات</option>
                <option value="5">5️⃣ سلسلة 5 بطاقات</option>
                <option value="6">6️⃣ سلسلة 6 بطاقات</option>
                <option value="0">⚡ تلقائي ذكي حسب طول الدرس</option>
              </select>
            </div>
            <div class="grid-2" style="margin-bottom:8px;">
              <select id="cs-ai-level" class="select">
                <option value="auto" selected>لغة البطاقة: تلقائية</option>
                <option value="L1">🌟 للبراعم (5–8 سنوات بتشكيل)</option>
                <option value="L2">📘 للأشبال (9–11 سنة)</option>
                <option value="L3">🎓 للروّاد (12+ سنة عميقة)</option>
              </select>
              <button id="cs-btn-smart-paste" class="btn btn-outline btn-sm" type="button" onclick="App.smartPasteToCards()">📋 لصق ذكي سريع</button>
            </div>
            <div id="cs-files-chips" class="file-chips"></div>
            <div id="cs-src-mode-bar" class="ex-src-mode-bar" style="margin-bottom:8px;">
              <button class="ex-src-btn" data-cs-smode="files_only" type="button" onclick="App.setCardSourceMode('files_only')">📷 من المرفق فقط</button>
              <button class="ex-src-btn active" data-cs-smode="both" type="button" onclick="App.setCardSourceMode('both')">🔗 دمج المرفق + النص</button>
              <button class="ex-src-btn" data-cs-smode="text_only" type="button" onclick="App.setCardSourceMode('text_only')">📝 من النص فقط</button>
            </div>
            <div id="cs-ctx-guard" class="ex-ctx-guard hidden" style="margin-bottom:8px;"></div>
            <div style="border:1.5px solid var(--border);border-radius:14px;padding:9px;margin-bottom:8px;background:var(--surface-2);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
                <strong style="font-size:0.78rem;">🎯 تحديد نطاق الاستخراج من الملف (دقة 100%)</strong>
                <button id="cs-btn-outline" class="btn btn-gold btn-xs" type="button" onclick="App.extractCardFileOutline()">📑 استخراج فهرس الدروس والفقرات</button>
              </div>
              <div class="grid-2" style="margin-bottom:6px;">
                <input id="cs-sc-lesson" class="input" type="text" placeholder="اسم الدرس أو الفقرة المطلوبة..." oninput="App.updateCardScopeField('lessonOrTopic', this.value)" />
                <select id="cs-sc-mode" class="select" onchange="App.updateCardScopeField('extractionMode', this.value)">
                  <option value="literal" selected>التزام حرفي بالمصدر</option>
                  <option value="summary">تلخيص مركّز من المصدر</option>
                  <option value="qa">استخراج سؤال وجواب</option>
                </select>
              </div>
              <div class="grid-2" style="margin-bottom:6px;">
                <input id="cs-sc-p1" class="input ltr" type="number" min="1" placeholder="من صفحة (اختياري)" oninput="App.updateCardScopeField('pageStart', this.value)" />
                <input id="cs-sc-p2" class="input ltr" type="number" min="1" placeholder="إلى صفحة (اختياري)" oninput="App.updateCardScopeField('pageEnd', this.value)" />
              </div>
              <div class="grid-2" style="margin-bottom:4px;font-size:0.74rem;font-weight:800;">
                <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" checked onchange="App.updateCardScopeField('strictScope', this.checked)" /><span>حصر المحتوى بالنص فقط</span></label>
                <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" onchange="App.updateCardScopeField('vocalizeArabic', this.checked)" /><span>تشكيل الكلمات المهمة</span></label>
              </div>
              <div id="cs-scope-summary" class="muted" style="font-size:0.72rem;font-weight:800;">🎯 التزام حرفي بالمصدر</div>
              <div id="cs-seg-list" class="cs-seg-list hidden"></div>
            </div>
            <div class="grid-2" style="margin-bottom:12px;">
              <button class="btn btn-primary btn-sm" type="button" onclick="App.generateCardsFromAI()">✨ توليد بالذكاء</button>
              <button class="btn btn-outline btn-sm" type="button" onclick="App.buildCardInstantOffline()">⚡ تنسيق فوري محلي</button>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:8px;margin-bottom:8px;">
              <div style="font-weight:900;font-size:0.78rem;margin-bottom:6px;">✨ تحسين البطاقة الحالية فقط:</div>
              <div class="btn-row">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('simplify')">تبسيط</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('vocalize')">تشكيل</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('deepen')">تعميق ومثال</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.rewriteActiveCardAI('qa')">تحويل لسؤال وجواب</button>
                <button id="cs-btn-vocalize-all" class="btn btn-gold btn-xs" type="button" onclick="App.batchVocalizeAllSlides()">✨ تشكيل كل الشرائح</button>
                <button id="cs-btn-mistakes-card" class="btn btn-primary btn-xs" type="button" onclick="App.buildMistakesCardFromResults()">❌←✅ بطاقة أخطاء الصف</button>
              </div>
            </div>
            <div style="border-top:1px solid var(--border);padding-top:10px;">
              <div style="border:1.5px solid var(--accent);border-radius:14px;padding:10px;margin-bottom:10px;background:linear-gradient(135deg,rgba(184,90,20,0.08),rgba(22,163,74,0.06));">
              <div style="font-weight:900;font-size:0.82rem;color:var(--primary);margin-bottom:6px;">🎬 المحرّك الإبداعي الهجين (الفصل الذكي 100%)</div>
              <div class="muted" style="font-size:0.72rem;margin-bottom:7px;">الذكاء يصنع المشهد الفني 3D والإضاءة (بلا ذوات أرواح)، والتطبيق يكتب العربية بدقة تحريرية بلا مربعات جامدة.</div>
              <div class="field" style="margin-bottom:7px;"><select id="cs-hybrid-scene-sel" class="select"></select></div>
              <button id="cs-btn-hybrid-create" class="btn btn-gold btn-block btn-sm" style="margin-bottom:6px;" type="button" onclick="App.generateHybridEditorialCardAI()">✨ اصنع بوستر إبداعي هجين بالذكاء</button>
              <div class="toggle-row" style="margin:0;"><div><span class="t-lbl" style="font-size:0.75rem;">وضع البوستر التحريري (بلا مربعات مسطرة)</span></div><label class="switch"><input id="cs-hybrid-editorial" type="checkbox" onchange="App.toggleHybridEditorialMode(this.checked)" /><span class="slider"></span></label></div>
            </div>
            <div style="font-weight:900;font-size:0.82rem;margin-bottom:8px;">🖼️ صورة إيضاحية نظيفة (إطار علوي آمن بلا تشويش للنص):</div>
              <div class="grid-2" style="margin-bottom:8px;">
                <select id="cs-ai-style" class="select"></select>
                <select id="cs-hero-style" class="select" onchange="App.onCardDesignChange('heroStyle', this.value)">
                  <option value="top_banner" selected>إطار علوي محمي (الأوضح)</option>
                  <option value="subtle_bg">خلفية هادئة معزولة</option>
                </select>
              </div>
              <input id="cs-hero-upload" type="file" accept="image/*" class="hidden" />
              <div class="btn-row">
                <button id="cs-btn-ai-backdrop" class="btn btn-primary btn-xs" type="button" onclick="App.generateCardArtisticBackdropAI()">🎨 خلفية فنية ذكية AI (تملأ البطاقة)</button>
                <button class="btn btn-gold btn-xs" type="button" onclick="App.generateCardHeroAI()">🎨 توليد صورة AI</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('cs-hero-upload').click()">صورة من الهاتف</button>
                <button class="btn btn-danger btn-xs" type="button" onclick="App.clearCardHeroImage()">إزالة الصورة</button>
              </div>
            </div>
          </div>

          <!-- Panel 2: World-Class Themes, Formats, Ratio, Typography & Signature -->
          <div id="cs-panel-design" class="card hidden">
            <div class="card-hd">
              <h3 class="card-ttl">🎨 التصميم والهوية البصرية</h3>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCardPanel('')">إغلاق</button>
            </div>
            <div style="font-weight:800;font-size:0.78rem;color:var(--muted);margin-bottom:6px;">📚 قوالب جاهزة حسب المادة (بضغطة واحدة):</div>
            <div id="cs-subject-tpls" class="h-strip" style="margin-bottom:8px;"></div>
            <div style="font-weight:800;font-size:0.78rem;color:var(--muted);margin-bottom:6px;">نوع البطاقة التعليمية (10 أنماط):</div>
            <div id="cs-fmt-grid" class="cs-fmt-grid"></div>
            <div style="font-weight:800;font-size:0.78rem;color:var(--muted);margin-bottom:6px;">السمة الفنية (16 سمة متباينة WCAG):</div>
            <div id="cs-theme-grid" class="cs-theme-grid"></div>
            <div class="grid-2">
              <div class="field"><label for="cs-ratio">المقاس</label><select id="cs-ratio" class="select" onchange="App.onCardDesignChange('ratio', this.value)"><option value="4:5" selected>4:5 عمودي (ممتاز للجوال)</option><option value="3:4">3:4 إنفوغرافيك تعليمي</option><option value="1:1">1:1 مربع (فيسبوك)</option><option value="9:16">9:16 ستوري عمودي</option><option value="4:3">4:3 أفقي تعليمي</option><option value="16:9">16:9 أفقي عريض</option></select></div>
              <div class="field"><label for="cs-font">الخط العربي</label><select id="cs-font" class="select" onchange="App.onCardDesignChange('font', this.value)"><option value="Cairo" selected>Cairo عصري</option><option value="IBM Plex Sans Arabic">IBM Plex أكاديمي</option><option value="Amiri">Amiri كلاسيكي</option><option value="Tajawal">Tajawal ناعم</option></select></div>
            </div>
            <div class="field"><label for="cs-fscale">حجم الخط (<span id="cs-fscale-lbl">100%</span>)</label><input id="cs-fscale" type="range" min="0.80" max="1.30" step="0.05" value="1" style="width:100%;accent-color:var(--accent);" oninput="App.onCardDesignChange('fontScale', this.value)" /></div>
            <div class="cs-mobile-stack" style="margin-bottom:10px;padding:10px;border-radius:14px;background:var(--surface-2);border:1px solid var(--border);">
              <strong style="font-size:0.80rem;color:var(--primary);">🎛️ محرّر التخطيط والفن والأبعاد المتقدم</strong>
              <div class="field" style="margin:0;"><label for="cs-layout-mode">توزيع المساحة والأعمدة</label>
                <select id="cs-layout-mode" class="select" onchange="App.onCardDesignChange('layoutMode', this.value)">
                  <option value="auto" selected>⚡ تلقائي ذكي (يملأ كل ملم حسب النقاط)</option>
                  <option value="grid2">🧱 شبكة عمودَين (مثالي لـ 6–10 نقاط ببطاقة واحدة)</option>
                  <option value="bento">💎 تخطيط بنتو 3D (نقطة كبرى + شبكة)</option>
                  <option value="stacked">📜 عمود واحد مريح</option>
                </select>
              </div>
              <div class="field" style="margin:0;"><label for="cs-art-frame">الأسلوب الفني والزخرفة (بلا مسطرة جامدة)</label>
                <select id="cs-art-frame" class="select" onchange="App.onCardDesignChange('artFrame', this.value)">
                  <option value="islamic_arch" selected>🕌 أقواس ونجوم أندلسية إسلامية</option>
                  <option value="organic_wave">🌊 أمواج فنية حريرية ناعمة</option>
                  <option value="floating_3d">🧊 بطاقات 3D عائمة بظلال عميقة</option>
                  <option value="royal_gold">👑 إطار مذهّب مزدوج فاخر</option>
                  <option value="editorial">📰 مجلّة تعليمية عصرية</option>
                </select>
              </div>
              <div class="grid-2">
                <div class="field" style="margin:0;"><label for="cs-text-align">محاذاة النص</label><select id="cs-text-align" class="select" onchange="App.onCardDesignChange('textAlign', this.value)"><option value="right" selected>يمين عربي</option><option value="center">توسيط فني</option></select></div>
                <div class="field" style="margin:0;"><label for="cs-bg-opacity">وضوح خلفية AI</label><input id="cs-bg-opacity" type="range" min="0.12" max="0.72" step="0.04" value="0.32" style="width:100%;accent-color:var(--accent);" oninput="App.onCardDesignChange('bgOpacity', this.value)" /></div>
              </div>
              <div class="grid-2">
                <div class="field" style="margin:0;"><label for="cs-pad-scale">كثافة المسافات</label><input id="cs-pad-scale" type="range" min="0.70" max="1.30" step="0.05" value="1" style="width:100%;accent-color:var(--accent);" oninput="App.onCardDesignChange('padScale', this.value)" /></div>
                <div class="field" style="margin:0;"><label for="cs-rad-scale">استدارة الزوايا</label><input id="cs-rad-scale" type="range" min="0.50" max="1.60" step="0.10" value="1" style="width:100%;accent-color:var(--accent);" oninput="App.onCardDesignChange('radiusScale', this.value)" /></div>
              </div>
              <div class="grid-2">
                <div class="field" style="margin:0;"><label for="cs-custom-accent">لون الزينة المخصّص</label><input id="cs-custom-accent" type="color" value="#B85A14" style="width:100%;height:38px;border-radius:10px;border:1px solid var(--border);" oninput="App.onCardDesignChange('customAccent', this.value)" /></div>
                <div class="field" style="margin:0;"><label for="cs-custom-bg">لون الخلفية المخصّص</label><input id="cs-custom-bg" type="color" value="#FBF6EE" style="width:100%;height:38px;border-radius:10px;border:1px solid var(--border);" oninput="App.onCardDesignChange('customBg', this.value)" /></div>
              </div>
              <button id="cs-btn-reset-colors" class="btn btn-outline btn-xs" type="button" onclick="App.resetCustomCardColors()">↩ استعادة ألوان وأبعاد السمة</button>
            </div>
            <div class="toggle-row" style="margin-bottom:8px;">
              <div><span class="t-lbl">🖨️ خلفية بيضاء نقية للطباعة (#FFFFFF)</span><span class="t-sub">تحويل فوري لورقة تعليمية صافية موفّرة للحبر</span></div>
              <label class="switch"><input id="cs-pure-white" type="checkbox" onchange="App.togglePureWhiteCardPrint(this.checked)" /><span class="slider"></span></label>
            </div>
            <div class="toggle-row" style="margin-bottom:8px;">
              <div><span class="t-lbl">❄️ بطاقة زجاجية مثلّجة (3D Frosted)</span><span class="t-sub">ظلال ناعمة وإبراز ضوئي علوي بلا ثِقل</span></div>
              <label class="switch"><input id="cs-frosted-card" type="checkbox" onchange="App.onCardDesignChange('frostedCard', this.checked ? '1' : '0')" /><span class="slider"></span></label>
            </div>
            <div class="toggle-row" style="margin-bottom:8px;">
              <div><span class="t-lbl">إخفاء عدّاد الشريحة (بطاقة 1/1)</span></div>
              <label class="switch"><input id="cs-hide-slide-num" type="checkbox" onchange="App.onCardDesignChange('hideSlideNum', this.checked ? '1' : '0')" /><span class="slider"></span></label>
            </div>
            <div class="grid-2">
              <div class="field"><label for="cs-sign-pos">موضع التوقيع</label><select id="cs-sign-pos" class="select" onchange="App.onCardDesignChange('signPos', this.value)"><option value="left" selected>الزاوية السفلى اليسرى</option><option value="right">الزاوية السفلى اليمنى</option></select></div>
              <div class="field"><label for="cs-qr-exam-sel">رمز QR لاختبار الدرس</label><select id="cs-qr-exam-sel" class="select" onchange="App.onCardDesignChange('linkedExamId', this.value)"><option value="">بدون رمز QR</option></select></div>
            </div>
            <div class="field"><label for="cs-sign-mode">نمط التوقيع السفلي</label><select id="cs-sign-mode" class="select" onchange="App.onCardDesignChange('signMode', this.value)"><option value="school" selected>توقيع المدرسة والمعلم</option><option value="fb_gold">توقيع ذهبي + شعار فيسبوك (الزاوية اليسرى)</option><option value="cam_gold">توقيع ذهبي + شعار كاميرا</option><option value="none">بدون توقيع</option></select></div>
          </div>

          <!-- Panel 3: Direct Text & Slides Editor -->
          <div id="cs-panel-edit" class="card hidden">
            <div class="card-hd">
              <h3 class="card-ttl">✏️ تحرير النصوص والشرائح</h3>
              <div style="display:flex;gap:5px;">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.addCardSlide()">+ شريحة</button>
                <button id="cs-btn-mv-prev" class="btn btn-outline btn-xs" type="button" onclick="App.moveCardSlide(-1)" aria-label="تقديم الشريحة">▶</button>
                <button id="cs-btn-mv-next" class="btn btn-outline btn-xs" type="button" onclick="App.moveCardSlide(1)" aria-label="تأخير الشريحة">◀</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.duplicateCardSlide()">⧉ تكرار</button>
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

          <!-- Panel 4: Crisp 4K / Vector PDF / Deck Export -->
          <div id="cs-panel-export" class="card hidden">
            <div class="card-hd">
              <h3 class="card-ttl">📤 تصدير ومشاركة بأعلى دقة</h3>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleCardPanel('')">إغلاق</button>
            </div>
            <div class="grid-2" style="margin-bottom:8px;">
              <button class="btn btn-success btn-sm" type="button" onclick="App.shareCardPng()">📲 مشاركة البطاقة</button>
              <button class="btn btn-primary btn-sm" type="button" onclick="App.downloadCardPng()">💾 حفظ صورة PNG</button>
            </div>
            <div class="grid-2" style="margin-bottom:8px;">
              <button class="btn btn-gold btn-sm" type="button" onclick="App.exportCardVectorPdf(false)">🖨️ PDF متجه ∞</button>
              <button class="btn btn-outline btn-sm" type="button" onclick="App.shareCardDeckPdf()">📄 كتيّب PDF لكل الشرائح</button>
            </div>
            <div class="grid-2" style="margin-bottom:8px;">
              <button id="cs-btn-exact-preview" class="btn btn-outline btn-sm" type="button" onclick="App.previewCardCanvasExport()">👁️ معاينة الصورة النهائية</button>
              <button id="cs-btn-lesson-bundle" class="btn btn-gold btn-sm" type="button" onclick="App.createLessonBundleFromCardStudio()">📦 حزمة الدرس الكاملة</button>
            </div>
            <button id="cs-btn-share-deck-imgs" class="btn btn-success btn-block btn-sm" style="margin-bottom:8px;" type="button" onclick="App.shareCardDeckBatchImages()">🚀 مشاركة كل الشرائح صوراً دفعة واحدة</button>
            <div class="grid-2" style="margin-bottom:8px;">
              <button class="btn btn-outline btn-sm" type="button" onclick="App.exportCard4UpA4Print()">✂️ 4 بطاقات/ورقة A4</button>
              <button id="cs-btn-to-quiz" class="btn btn-gold btn-sm" type="button" onclick="App.convertCardsToExam()">📝 تحويل لاختبار</button>
            </div>
            <div class="btn-row">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.downloadCardDeckZip()">📦 كل الشرائح ZIP</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.exportCardVectorPdf(true)">🖨️ طباعة الكل متجه</button>
              <button id="cs-btn-worksheet" class="btn btn-outline btn-xs" type="button" onclick="App.exportCardWorksheetPrint()">📝 ورقة نشاط طالب A4</button>
              <button id="cs-btn-copy-social" class="btn btn-outline btn-xs" type="button" onclick="App.copyDeckAsSocialPost()">📋 نسخ نص المنشور</button>
              <button id="cs-btn-deck-json" class="btn btn-outline btn-xs" type="button" onclick="App.exportCardDeckJson()">📦 تصدير JSON</button>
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

        <div id="ex-step-1" class="ex-step1-shell">
          <!-- Top Clean-Start & Custom Recipes Action Strip -->
          <div class="ex-top-action-bar">
            <button id="btn-ex-new-clean" class="btn btn-primary btn-xs" type="button" onclick="App.startCleanNewExam()">✨ اختبار جديد نظيف</button>
            <button id="btn-ex-save-recipe" class="btn btn-outline btn-xs" type="button" onclick="App.saveCustomExamRecipe()">💾 حفظ كوصفة</button>
            <button id="btn-ex-ocr-quiz" class="btn btn-gold btn-xs" type="button" onclick="App.importQuestionsFromExamPhoto()">📷 استيراد ورقة اختبار</button>
          </div>
          <div id="ex-custom-recipes" class="h-strip hidden" style="margin-bottom:6px;"></div>
          <div class="h-strip" style="margin-bottom:8px;">
            <button id="btn-preset-aqeedah" class="chip-btn" type="button" onclick="App.applyExamPreset('aqeedah')">🕌 أصول الدين والتوحيد</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('quick5')">⚡ قصير (5 أسئلة)</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('full10')">📘 شامل (10 أسئلة)</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('multi3')">3 مستويات عمرية</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('islamic')">التربية الإسلامية</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('arabic')">اللغة العربية</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('math')">الرياضيات</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('science')">العلوم</button>
            <button class="chip-btn" type="button" onclick="App.applyExamPreset('strict')">اختبار رسمي صارم</button>
          </div>

          <!-- CARD 1: Clean Source & Attachment Isolation (Kills Stale Context Forever!) -->
          <div class="ex-stage-card">
            <div class="ex-stage-hd">
              <div style="display:flex;align-items:center;gap:7px;">
                <span class="ex-stage-num">1</span>
                <strong style="font-size:0.86rem;">مصدر الاختبار النظيف (صورة / PDF / نص)</strong>
              </div>
              <button id="btn-ex-ocr-preview" class="btn btn-outline btn-xs" type="button" onclick="App.previewExtractedAttachmentText()">🔍 ماذا قرأ الذكاء؟</button>
            </div>
            <input id="ex-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
            <div class="upload-box" onclick="document.getElementById('ex-file').click()">
              <div style="font-weight:900;font-size:0.88rem;">📷 أرفق صور صفحات الدرس أو ملف PDF</div>
              <div class="muted" style="font-size:0.73rem;">استخراج كامل بدقة 8192 توكن + عزل تام عن المسودات القديمة</div>
            </div>
            <div id="ex-files-chips" class="file-chips"></div>

            <!-- Explicit Source Mode Switcher -->
            <div id="ex-src-mode-bar" class="ex-src-mode-bar" role="radiogroup" aria-label="مصدر التوليد">
              <button class="ex-src-btn" data-smode="files_only" type="button" onclick="App.setExamSourceMode('files_only')">📷 من المرفق فقط</button>
              <button class="ex-src-btn active" data-smode="both" type="button" onclick="App.setExamSourceMode('both')">🔗 دمج المرفق + النص</button>
              <button class="ex-src-btn" data-smode="text_only" type="button" onclick="App.setExamSourceMode('text_only')">📝 من النص فقط</button>
            </div>
            <input id="ex-src-mode" type="hidden" value="both" />

            <!-- Real-Time Context Mismatch Guard Banner -->
            <div id="ex-ctx-guard" class="ex-ctx-guard hidden" role="alert"></div>

            <!-- Editable OCR Verification Box -->
            <div id="ex-ocr-preview-wrap" class="ex-ocr-box hidden">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
                <strong style="font-size:0.76rem;color:var(--primary);">📖 النص المستخرج من المرفق (راجع وعدّل قبل التوليد)</strong>
                <div style="display:flex;gap:4px;">
                  <button class="btn btn-primary btn-xs" type="button" onclick="App.applyOcrTextAsLessonSource()">اعتماد كنص الدرس ✓</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('ex-ocr-preview-wrap').classList.add('hidden')">إخفاء</button>
                </div>
              </div>
              <textarea id="ex-ocr-preview" class="textarea" style="min-height:95px;font-size:0.78rem;"></textarea>
            </div>
          </div>

          <!-- CARD 2: Exam Identity & Lesson Text -->
          <div class="ex-stage-card">
            <div class="ex-stage-hd">
              <div style="display:flex;align-items:center;gap:7px;">
                <span class="ex-stage-num">2</span>
                <strong style="font-size:0.86rem;">هوية الاختبار ونص الدرس</strong>
              </div>
              <button id="btn-ex-clear-src" class="btn btn-danger btn-xs" type="button" onclick="App.clearExamSourceTextOnly()">🧹 مسح النص</button>
            </div>
            <div class="field"><label for="ex-title">عنوان الاختبار *</label><input id="ex-title" class="input" type="text" placeholder="مثال: مراجعة شروط لا إله إلا الله" oninput="App.checkExamContextGuard()" /></div>
            <div class="grid-2">
              <div class="field"><label for="ex-subject">المادة</label><input id="ex-subject" class="input" type="text" placeholder="التربية الإسلامية" /></div>
              <div class="field"><label for="ex-grade">الصف / الفئة</label><input id="ex-grade" class="input" type="text" placeholder="جميع الأعمار" /></div>
            </div>
            <div class="field"><label for="ex-source">نص الدرس الحرفي أو التوجيهات *</label><textarea id="ex-source" class="textarea" style="min-height:105px;" placeholder="اكتب نص الدرس هنا أو اتركه فارغاً واختر «من المرفق فقط» عند إرفاق صورة..." oninput="App.checkExamContextGuard()"></textarea></div>
            <div class="field" style="margin-bottom:0;"><label for="ex-passage">فقرة قراءة مشتركة فوق الأسئلة (اختياري)</label><textarea id="ex-passage" class="textarea" style="min-height:52px;"></textarea></div>
          </div>

          <!-- CARD 3: Smart Paid-AI Prompting, 2-Pass Critic & Age Tiers -->
          <div class="ex-stage-card">
            <div class="ex-stage-hd">
              <div style="display:flex;align-items:center;gap:7px;">
                <span class="ex-stage-num">3</span>
                <strong style="font-size:0.86rem;">الصياغة الاحترافية والمستويات</strong>
              </div>
              <span class="badge gold-3d-badge" style="font-size:0.68rem;">محرّك 100 خبير</span>
            </div>

            <div class="toggle-row">
              <div><span class="t-lbl">الالتزام الصارم 100% بنص الدرس (Strict Grounding)</span><span class="t-sub">يمنع التأليف الخارجي ويرفق الدليل النصي sourceQuote لكل سؤال</span></div>
              <label class="switch"><input id="ex-strict" type="checkbox" checked /><span class="slider"></span></label>
            </div>
            <div class="toggle-row">
              <div><span class="t-lbl">توليد 3 مستويات عمرية متدرجة دون تكرار</span><span class="t-sub">المستوى 1 (5–8) • المستوى 2 (9–11) • المستوى 3 (12+)</span></div>
              <label class="switch"><input id="ex-multi" type="checkbox" checked onchange="App.onToggleMultiLevel()" /><span class="slider"></span></label>
            </div>
            <div class="toggle-row" style="margin-bottom:10px;">
              <div><span class="t-lbl">🧠 مراجعة التحرير الذكي ثنائية المرور (2-Pass Critic)</span><span class="t-sub">تستغل Gemini المدفوع لتنقيح المشتتات ومنع الأسئلة الركيكة تلقائياً</span></div>
              <label class="switch"><input id="ex-critic-pass" type="checkbox" /><span class="slider"></span></label>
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
                <label for="ex-qstyle">أسلوب صياغة الأسئلة (8 أنماط)</label>
                <select id="ex-qstyle" class="select">
                  <option value="direct" selected>مباشر مدرسي واضح</option>
                  <option value="memorize">حفظ ونصوص وتعريفات</option>
                  <option value="comprehension">فهم واستيعاب وربط</option>
                  <option value="life">مواقف حياتية واقعية</option>
                  <option value="applied">مسائل وتمارين تطبيقية</option>
                  <option value="evidence">📖 استدلال بآية أو حديث أو دليل</option>
                  <option value="error_fix">🔍 كشف وتصويب الخطأ الشائع</option>
                  <option value="compare">⚖️ مقارنة وتمييز بين المفاهيم</option>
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
            <div id="ex-step1-est" class="step1-est-bar"><span>⏱ المخطّط السريع: 8 أسئلة • ~15 دقيقة</span><span class="badge b-accent">جاهز</span></div>
            <button class="btn btn-gold btn-block" style="margin-bottom:8px;" type="button" onclick="App.generateExamQuestions()">${ICONS.spark} <span id="btn-ex-generate-lbl">توليد أسئلة في صلب الدرس بـ Gemini</span></button>
            <div class="btn-row">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.extractExamConcepts()">خريطة مفاهيم الدرس</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.setExamStep(2)">التحرير اليدوي</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openBulkPasteModal()">لصق أسئلة جاهزة</button>
              <button class="btn btn-danger btn-xs" type="button" onclick="App.confirmClearExamDraft()">مسح المسودة</button>
            </div>
          </div>
        </div>

        <div id="ex-step-2" class="card hidden">
          <div class="card-hd">
            <h3 class="card-ttl">مراجعة الأسئلة (<span id="draft-pts">0</span> درجة)</h3>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              <button id="btn-ex-undo-hist" class="btn btn-outline btn-xs" type="button" onclick="App.undoExamEdit()" aria-label="تراجع">↩</button>
              <button id="btn-ex-redo-hist" class="btn btn-outline btn-xs" type="button" onclick="App.redoExamEdit()" aria-label="إعادة">↪</button>
              <button id="btn-ex-compact-toggle" class="btn btn-outline btn-xs" type="button" onclick="App.toggleCompactExamEditor()">↕️ مضغوط</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openStudentPreviewModal()">معاينة الطالب</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.openPaperExportMenu()">طباعة A4</button>
            </div>
          </div>
          <div id="ex-blueprint-bar" class="bp-bar">
            <span id="ex-bp-summary">0 سؤال • 0 درجة</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <span id="ex-bp-mix" class="muted" style="font-size:0.74rem;">جاهز للبناء</span>
              <button id="btn-ex-to-cards" class="btn btn-gold btn-xs" type="button" onclick="App.convertExamToReviewCards()">🎨 تحويل لبطاقات مراجعة</button>
            </div>
          </div>
          <div id="ex-bloom-bar" class="bloom-bar-card hidden">
            <div class="bloom-bar-hd">
              <span>🧠 مصفوفة بلوم وتوازن الاختبار</span>
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <span id="ex-bloom-verdict" class="badge b-ok">متوازن ✓</span>
                <button id="btn-bloom-deepen" class="btn btn-gold btn-xs" type="button" onclick="App.autoBalanceBloomQuestions()">⚡ تعميق سؤالَين للفهم</button>
              </div>
            </div>
            <div id="ex-bloom-stack" class="bloom-stack"></div>
            <div id="ex-bloom-legend" class="bloom-legend"></div>
          </div>
          <div id="ex-lv-tabs" class="lv-tabs">
            <button type="button" class="lv-btn active" data-lv="L1" onclick="App.switchExamLevel('L1')"><span id="lbl-L1">البراعم 5–8</span><br><span id="cnt-L1">0</span></button>
            <button type="button" class="lv-btn" data-lv="L2" onclick="App.switchExamLevel('L2')"><span id="lbl-L2">الأشبال 9–11</span><br><span id="cnt-L2">0</span></button>
            <button type="button" class="lv-btn" data-lv="L3" onclick="App.switchExamLevel('L3')"><span id="lbl-L3">الروّاد 12+</span><br><span id="cnt-L3">0</span></button>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <button class="btn btn-outline btn-sm" type="button" onclick="App.addManualQuestion()">+ سؤال يدوي</button>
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
                <button id="btn-ex-form-b" class="btn btn-gold btn-xs" type="button" onclick="App.generateParallelFormBUI()">🧬 نموذج (ب) ضد الغش</button>
                <button id="btn-ex-import-prev" class="btn btn-primary btn-xs" type="button" onclick="App.openImportFromPublishedExamModal()">📚 سحب من اختبار سابق</button>
              </div>
            </div>
          </details>
          <div id="ex-audit-bar" class="alert alert-ok" style="margin-bottom:8px;font-size:0.78rem;">توزيع الإجابات: جاهز</div>
          <div id="ex-size-bar" class="muted" style="margin-bottom:8px;font-size:0.74rem;">الحجم السحابي: 0 / 48,000 حرف</div>
          <div id="ex-q-type-chips" class="h-strip hidden" style="margin-bottom:6px;"></div>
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
          <div id="bank-kpi-strip" class="res-kpi-strip" style="margin-bottom:8px;">
            <button id="bank-kpi-all-btn" class="res-kpi-pill" type="button" onclick="App.quickFilterBank('all')"><span>كل الاختبارات</span><strong id="bank-kpi-all">0</strong></button>
            <button id="bank-kpi-act-btn" class="res-kpi-pill" type="button" onclick="App.quickFilterBank('active')"><span>نشطة الآن</span><strong id="bank-kpi-act">0</strong></button>
            <button id="bank-kpi-subs-btn" class="res-kpi-pill" type="button" onclick="App.quickFilterBank('closed')"><span>مغلقة / تسليمات</span><strong id="bank-kpi-subs">0</strong></button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;"><span id="bank-count-lbl" class="muted" style="font-size:0.72rem;font-weight:800;"></span><button id="btn-bank-cumul" class="btn btn-gold btn-xs" type="button" onclick="App.openImportFromPublishedExamModal()">📚 تركيب اختبار تراكمي</button></div>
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
            <button id="btn-qb-export-json" class="btn btn-outline btn-xs" type="button" onclick="App.exportQBankJson()">📦 تصدير البنك JSON</button>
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
        <button id="res-t-analytics" class="seg-btn" type="button" onclick="App.setResultsView('analytics')">التقارير</button>
      </div>

      <div id="res-filter-card" class="card">
        <div class="grid-2" style="margin-bottom:8px;">
          <select id="res-exam-sel" class="select" onchange="App.renderResults()"><option value="">جميع الاختبارات</option></select>
          <input id="res-search" class="input" type="text" placeholder="🔍 بحث باسم الطالب..." oninput="App.renderResultsDebounced()" />
        </div>
        <div id="res-kpi-strip" class="res-kpi-strip" style="margin-bottom:8px;">
          <button id="res-kpi-avg-btn" class="res-kpi-pill" type="button" onclick="App.resetResultsFilters()"><span>المتوسط</span><strong id="res-kpi-avg">0%</strong></button>
          <button id="res-kpi-pass-btn" class="res-kpi-pill" type="button" onclick="App.quickFilterResultsGrade('low')"><span>متابعة</span><strong id="res-kpi-low">0</strong></button>
          <button id="res-kpi-top-btn" class="res-kpi-pill" type="button" onclick="App.quickFilterResultsGrade('top')"><span>متفوّقون 85%+</span><strong id="res-kpi-top">0</strong></button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
          <span id="res-count-lbl" class="muted" style="font-size:0.78rem;font-weight:800;">0 نتيجة</span>
          <span id="res-sync-age" class="muted" style="font-size:0.72rem;font-weight:800;">🕒 بانتظار المزامنة</span>
          <button id="btn-res-reset-flt" class="btn btn-outline btn-xs hidden" type="button" onclick="App.resetResultsFilters()">مسح التصفية ✕</button>
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
          <button class="btn btn-gold btn-sm" type="button" onclick="App.openPodiumHonorRoll()">🏆 منصة الشرف 3D</button>
          <button id="btn-res-reports-hd" class="btn btn-primary btn-sm" type="button" onclick="App.openVisualReportsStudio('batch')">📊 تقارير ومشاركة HD</button>
        </div>
        <div style="margin-bottom:8px;">
          <button class="btn btn-success btn-block btn-xs" type="button" onclick="App.shareResultsWhatsApp()">📲 إرسال تقرير نصي سريع لواتساب</button>
        </div>
        <details id="res-adv-filters-drawer" class="drawer" style="margin-top:0;margin-bottom:8px;">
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

      <div id="res-view-papers">
        <div id="res-mode-bar" class="res-mode-bar" role="tablist" aria-label="طريقة عرض النتائج">
          <button id="res-vm-cards" class="res-mode-btn active" type="button" onclick="App.setResultsDisplayMode('cards')">${ICONS.grid}<span>بطاقات</span></button>
          <button id="res-vm-table" class="res-mode-btn" type="button" onclick="App.setResultsDisplayMode('table')">${ICONS.table}<span>جدول تنفيذي</span></button>
          <button id="res-vm-timeline" class="res-mode-btn" type="button" onclick="App.setResultsDisplayMode('timeline')">${ICONS.timeline}<span>خط زمني</span></button>
        </div>
        <div id="res-list"></div>
      </div>

      <div id="res-view-classes" class="hidden">
        <div class="card">
          <div class="card-hd" style="margin-bottom:10px;">
            <h3 class="card-ttl">سجل الطلاب والتقييم التراكمي</h3>
            <div style="display:flex;align-items:center;gap:5px;"><span id="cls-filtered-cnt" class="muted" style="font-size:0.71rem;font-weight:800;"></span><span id="uni-badge" class="badge b-accent">0 طالب</span></div>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <input id="cls-search" class="input" type="search" placeholder="🔍 بحث باسم الطالب..." oninput="App.renderAutoClasses()" />
            <select id="cls-sort" class="select" onchange="App.renderAutoClasses()">
              <option value="avg" selected>الأعلى معدلاً</option>
              <option value="name">ترتيب أبجدي (أ – ي)</option>
              <option value="count">الأكثر مشاركة</option>
            </select>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <button class="btn btn-primary btn-sm" type="button" onclick="App.openVisualReportsStudio('batch')">📊 تقارير ومشاركة HD</button>
            <button class="btn btn-success btn-sm" type="button" onclick="App.exportCumulativeImage('share')">🖼️ كشف شامل صورة</button>
          </div>
          <div class="cls-util-row" style="margin-bottom:8px;">
            <button id="btn-bulk-phones" class="btn btn-outline btn-xs" type="button" onclick="App.openBulkParentPhonesModal()">📞 أرقام أولياء الأمور</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openLevelPromotionRadar()">📊 رادار الترقية</button>
          </div>
          <details id="cls-tools-drawer" class="drawer" style="margin-top:0;margin-bottom:8px;">
            <summary><span>أدوات إدارة إضافية (PDF، دمج الأسماء، حفظ السحابة)</span><span class="badge b-accent">أدوات</span></summary>
            <div class="drawer-body">
              <div class="grid-2" style="margin-bottom:6px;">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.exportCumulativePdf()">📄 كشف شامل PDF</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.exportCumulativeImage('download')">💾 حفظ الكشف صورة</button>
              </div>
              <div class="grid-2">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.openBatchMergeModal()">🔍 دمج الأسماء المتشابهة</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.pushStudentMetaCloud()">☁️ حفظ بيانات السحابة</button>
              </div>
            </div>
          </details>
          <div id="cls-quick-flt" class="h-strip" style="margin-bottom:8px;">
            <button class="chip-btn active" data-sqf="all" type="button" onclick="App.setStudentQuickFilter('all')">الكل</button>
            <button class="chip-btn" data-sqf="top85" type="button" onclick="App.setStudentQuickFilter('top85')">⭐ متفوّقون 85%+</button>
            <button class="chip-btn" data-sqf="needs_help" type="button" onclick="App.setStudentQuickFilter('needs_help')">⚠️ متابعة</button>
            <button class="chip-btn" data-sqf="no_phone" type="button" onclick="App.setStudentQuickFilter('no_phone')">📵 بلا واتساب</button>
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
            <button id="btn-lms-share-card" class="btn btn-gold btn-xs" type="button" onclick="App.shareAttendanceHonorCard()">🏆 بطاقة شرف الحضور HD</button>
            <button class="btn btn-success btn-xs" type="button" onclick="App.markAllAttendancePresent()">✅ تحضير الجميع</button>
            <button id="btn-lms-mark-abs" class="btn btn-outline btn-xs" type="button" onclick="App.markRemainingAbsent()">🚫 تغييب المتبقي</button>
            <button id="btn-lms-abs-wa" class="btn btn-outline btn-xs" type="button" onclick="App.shareDailyAbsenceAlert()">📢 تنبيه الغياب</button>
            <button class="btn btn-primary btn-xs" type="button" onclick="App.shareAttendanceWhatsApp()">📲 كشف الحضور واتساب</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.exportAttendanceCSV()">📊 تصدير Excel CSV</button>
          </div>
          <div id="lms-top-stars" class="lms-stars-podium hidden"></div>
          <div id="lms-list"></div>
        </div>
      </div>

            <div id="res-view-analytics" class="hidden">
        <!-- Executive Leadership Top Card (203914 Style) -->
        <div id="exec-dash-card" class="card">
          <div class="card-hd" style="margin-bottom:10px;">
            <h3 class="card-ttl">📊 لوحة القيادة التنفيذية والتقارير</h3>
            <span class="badge b-ok">تحديث حي</span>
          </div>
          <div class="exec-export-bar">
            <button id="btn-exec-digest-img" class="btn btn-gold btn-xs" type="button" onclick="App.shareWeeklyDigestCard()">🖼️ بطاقة الملخص HD</button>
            <button id="btn-exec-digest-txt" class="btn btn-primary btn-xs" type="button" onclick="App.shareWeeklyExecutiveDigest()">📲 ملخص الأسبوع</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.exportFullReportsBooklet()">🖨️ كتيّب A4</button>
          </div>
          <div id="an-lv-pills" class="exec-lv-seg" role="tablist" aria-label="تصفية القيادة بالمستوى">
            <button class="exec-lv-btn active" data-an-lv="" type="button" onclick="App.setAnalyticsLevelScope('')">الكل</button>
            <button class="exec-lv-btn" data-an-lv="L1" type="button" onclick="App.setAnalyticsLevelScope('L1')">L1</button>
            <button class="exec-lv-btn" data-an-lv="L2" type="button" onclick="App.setAnalyticsLevelScope('L2')">L2</button>
            <button class="exec-lv-btn" data-an-lv="L3" type="button" onclick="App.setAnalyticsLevelScope('L3')">L3</button>
          </div>
          <div class="kpi-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:0;">
            <div class="kpi-box-click" onclick="App.openVisualReportsStudio('level')"><div class="kpi-l">المتوسط العام</div><div class="kpi-v" id="an-avg">0%</div></div>
            <div class="kpi-box-click" onclick="App.openVisualReportsStudio('all')"><div class="kpi-l">نسبة النجاح</div><div class="kpi-v" id="an-pass">0%</div></div>
            <div class="kpi-box-click" onclick="App.setResultsView('papers')"><div class="kpi-l">أوراق الطلاب</div><div class="kpi-v" id="an-cnt">0</div></div>
            <div class="kpi-box-click" onclick="App.openVisualReportsStudio('compare')"><div class="kpi-l">النزاهة والانضباط</div><div class="kpi-v" id="an-clean">0%</div></div>
          </div>
          <div id="an-stats-rigor" class="stats-rigor-strip hidden"></div>
          <div id="an-quadrant-strip" class="quad-strip hidden"></div>
          <div id="exec-streak-banner" class="streak-banner hidden"></div>
        </div>

        <!-- Quick Reports & Comparisons Pill Hub (203914 Style) -->
        <div id="res-reports-hub" class="card">
          <div class="card-hd" style="margin-bottom:8px;">
            <h3 class="card-ttl">📦 استوديو البطاقات والمشاركة الجماعية (صور حقيقية)</h3>
            <span class="badge b-accent">فردي / جماعي</span>
          </div>
          <div class="rep-hub-grid">
            <button id="rep-hub-student" class="rep-hub-btn" type="button" onclick="App.openVisualReportsStudio('student')"><strong>👤 كل شيء عن طالب</strong><span>تطور 1←4 + شامل + أخطاء</span></button>
            <button id="rep-hub-batch" class="rep-hub-btn rep-hub-accent" type="button" onclick="App.openVisualReportsStudio('batch')"><strong>📦 عدة طلاب دفعة واحدة</strong><span>مشاركة كل الصور معاً</span></button>
            <button id="rep-hub-level" class="rep-hub-btn" type="button" onclick="App.openVisualReportsStudio('level')"><strong>🎯 مستوى مستقل / مقارنة</strong><span>L1 / L2 / L3 + 4 صور</span></button>
            <button id="rep-hub-compare" class="rep-hub-btn" type="button" onclick="App.openVisualReportsStudio('compare')"><strong>⚖️ مقارنات والأكثر تطوّراً</strong><span>طلاب / قبلي ⇄ بعدي / متابعة</span></button>
            <button id="rep-hub-exam" class="rep-hub-btn" type="button" onclick="App.openVisualReportsStudio('exam')"><strong>📝 اختبار والغياب</strong><span>أوائل + أصعب سؤال + غائبون</span></button>
            <button id="rep-hub-all" class="rep-hub-btn" type="button" onclick="App.openVisualReportsStudio('all')"><strong>📚 ألبوم جميع الطلاب</strong><span>صفحات 1، 2، 3... دفعة واحدة</span></button>
            <button id="rep-hub-csv" class="rep-hub-btn" type="button" onclick="App.exportReportsExcelCsv()"><strong>📑 جدول Excel عربي</strong><span>UTF-8 BOM بلا طلاسم</span></button>
            <button id="rep-hub-booklet" class="rep-hub-btn" type="button" onclick="App.exportFullReportsBooklet()"><strong>🖨️ كتيّب تقارير A4</strong><span>طباعة شاملة متعددة الصفحات</span></button>
            <button id="rep-hub-leitner" class="rep-hub-btn" type="button" onclick="App.buildSpacedReviewExam()"><strong>🔁 مراجعة متباعدة (Leitner)</strong><span>اختبار تلقائي لأصعب أخطاء الصف</span></button>
            <button id="rep-hub-att" class="rep-hub-btn" type="button" onclick="App.shareAttendanceHonorCard()"><strong>⭐ شرف الحضور والنجوم</strong><span>بطاقة HD لأبطال المواظبة</span></button>
            <button id="rep-hub-subjects" class="rep-hub-btn" type="button" onclick="App.shareSubjectsBreakdownCard()"><strong>📚 مصفوفة أداء المواد</strong><span>مقارنة كل المواد ببطاقة HD</span></button>
            <button id="rep-hub-term" class="rep-hub-btn rep-hub-accent" type="button" onclick="App.shareTermExecutiveCard()"><strong>🎓 الحصاد الفصلي الشامل</strong><span>ملف فصلي موحّد ببطاقة HD</span></button>
            <button id="rep-hub-leaderboard" class="rep-hub-btn" type="button" onclick="App.openClassroomLeaderboardModal()"><strong>🏆 سبورة الشرف الصفّية</strong><span>عرض تحفيزي آمن للخمسة الأوائل</span></button>
            <button id="rep-hub-sync" class="rep-hub-btn" type="button" onclick="App.syncAll(true)"><strong>🔄 تحديث فوري كامل</strong><span>جلب أحدث النتائج الآن</span></button>
          </div>
        </div>

        <!-- Inline Executive Chart 1: Exams Progression Line Chart (203915 Style!) -->
        <div id="an-trend-card" class="card">
          <div class="card-hd" style="margin-bottom:8px;">
            <h3 class="card-ttl">📈 المسار الزمني لأداء الاختبارات (هدف 85%)</h3>
            <button id="btn-share-trend-chart" class="btn btn-outline btn-xs" type="button" onclick="App.shareAnalyticsChartPng('trend')">📸 PNG</button>
          </div>
          <div class="chart-box exec-chart-frame"><canvas id="an-trend-canvas" width="900" height="360"></canvas></div>
        </div>

        <!-- Inline Executive Chart 2: Levels Comparison & Tiers Chart (203915 Style!) -->
        <div id="an-dist-card" class="card">
          <div class="card-hd" style="margin-bottom:8px;">
            <h3 class="card-ttl">📊 مقارنة المستويات وتوزيع التقديرات</h3>
            <button id="btn-share-dist-chart" class="btn btn-outline btn-xs" type="button" onclick="App.shareAnalyticsChartPng('dist')">📸 PNG</button>
          </div>
          <div class="chart-box exec-chart-frame"><canvas id="an-canvas" width="900" height="380"></canvas></div>
          <div id="an-remedial" class="alert alert-warn hidden" style="margin-top:10px;"></div>
          <div id="psycho-alerts" style="margin-top:10px;"></div>
          <div id="psycho-heatmap" class="mt-10"></div>
          <div id="psycho-filter-bar" class="h-strip" style="margin-top:10px;margin-bottom:4px;">
            <button class="chip-btn active" data-pf="all" type="button" onclick="App.setPsychoFilter('all')">كل الأسئلة</button>
            <button class="chip-btn" data-pf="weak" type="button" onclick="App.setPsychoFilter('weak')">⚠️ صعب / يحتاج مراجعة</button>
            <button class="chip-btn" data-pf="strong" type="button" onclick="App.setPsychoFilter('strong')">✅ ممتاز ومتقن</button>
          </div>
          <div id="psycho-table" class="mt-10"></div>
        </div>
      </div>
    </section>

    <!-- ==================== 5. الإعدادات الكاملة (3 تبويبات كاملة!) ==================== -->
    <section id="page-settings" class="page">
      <!-- Executive 4-Card Admin Hub (203916 Style!) -->
      <div id="set-admin-cards" class="set-admin-grid">
        <button id="set-ac-exams" class="set-admin-card" data-ac-group="exams" type="button" onclick="App.setSettingsView('exams')">
          <strong>🏛️ البنية والاختبارات</strong>
          <span>المستويات، الصفوف، القوالب</span>
        </button>
        <button id="set-ac-exp" class="set-admin-card" data-ac-group="exp" type="button" onclick="App.setSettingsView('exp')">
          <strong>🎨 المظهر والصوت</strong>
          <span>24 سمة، الأيقونات الـ 23، الودجات</span>
        </button>
        <button id="set-ac-look" class="set-admin-card" data-ac-group="look" type="button" onclick="App.setSettingsView('look')">
          <strong>☁️ المزامنة والنسخ</strong>
          <span>JSON، التشفير، السحابة، التخزين</span>
        </button>
        <button id="set-ac-ai" class="set-admin-card active" data-ac-group="ai" type="button" onclick="App.setSettingsView('ai')">
          <strong>🔐 الذكاء والأمان</strong>
          <span>Gemini API، القفل، التشخيص، الفحص</span>
        </button>
      </div>
      <div class="set-search-wrap">
        <div style="display:flex;gap:6px;align-items:center;"><input id="set-search-in" class="input" type="search" placeholder="🔍 ابحث عن أي خيار أو إعداد (مثال: صوت، مستويات، رجوع، شهادة، خط، وقت)..." oninput="App.filterSettingsCards(this.value)" /><button id="set-search-clr" class="btn btn-outline btn-xs hidden" type="button" onclick="App.clearSettingsSearch()" aria-label="مسح البحث">✕</button></div>
      </div>
      <div class="set-tabs-strip">
        <button id="set-t-ai" class="set-tab-pill active" type="button" onclick="App.setSettingsView('ai')">1. الذكاء والربط</button>
        <button id="set-t-exams" class="set-tab-pill" type="button" onclick="App.setSettingsView('exams')">2. الاختبارات والمستويات</button>
        <button id="set-t-studio" class="set-tab-pill" type="button" onclick="App.setSettingsView('studio')">3. الشهادات والتصدير</button>
        <button id="set-t-rosters" class="set-tab-pill" type="button" onclick="App.setSettingsView('rosters')">4. الصفوف والأمان</button>
        <button id="set-t-look" class="set-tab-pill" type="button" onclick="App.setSettingsView('look')">5. المظهر والنسخ</button>
        <button id="set-t-exp" class="set-tab-pill" type="button" onclick="App.setSettingsView('exp')">6. الصوت والتجربة 3D</button>
      </div>

      <!-- TAB 1: الذكاء والربط السحابي -->
      <div id="set-v-ai" class="set-pane">
        <div id="set-sync-live-card" class="card set-card">
          <div class="card-hd" style="margin-bottom:6px;">
            <h3 class="card-ttl">⚡ رادار المزامنة وسرعة السحابة</h3>
            <span id="sync-live-badge" class="badge b-ok">جاهز</span>
          </div>
          <div id="sync-live-meta" class="muted" style="font-size:0.75rem;font-weight:700;margin-bottom:8px;">بانتظار فحص الاتصال أو أول مزامنة...</div>
          <div class="exec-export-bar" style="margin-bottom:0;">
            <button id="btn-quick-sync-ping" class="btn btn-gold btn-xs" type="button" onclick="App.runQuickSyncPing()">⚡ فحص السرعة</button>
            <button class="btn btn-primary btn-xs" type="button" onclick="App.syncAll(true)">🔄 مزامنة كاملة</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.syncResultsOnly()">📥 النتائج فقط</button>
          </div>
        </div>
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
          <div class="card-hd"><h3 class="card-ttl">الإعدادات الافتراضية للبطاقات التشجيعية والشهادات (20 قالباً محلياً)</h3></div>
          <div class="grid-2">
            <div class="field"><label for="set-cert-l1">قالب شهادة المستوى 1 (5–8)</label><select id="set-cert-l1" class="select"><option value="sprout_garden" selected>حديقة البراعم</option><option value="crystal_slab">لوح الكريستال 2027</option><option value="harvard_diploma">وسام التوحيد العاجي</option><option value="royal_laurel">إكليل الغار الملكي</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option><option value="skill_badge">وسام التميّز المهاري</option><option value="royal_marble_gold">الرخام الأبيض والذهب (100 معيار)</option><option value="obsidian_prestige">الأسود الملكي والذهب</option><option value="andalus_emerald_gold">الزمرد الأندلسي والذهب</option><option value="girly_pearl_rose">اللؤلؤ والورود (بناتي)</option><option value="girly_purple_stars">البنفسجي والنجوم (بناتي)</option><option value="girly_floral_pastel">الباستيل والزهور (بناتي)</option><option value="boyish_space_hero">بطل الفضاء (صبياني)</option><option value="boyish_sport_blue">الأزرق الرياضي (صبياني)</option><option value="academic_ivory_seal">الشهادة الرسمية العاجية</option><option value="growth_sprout">شهادة التحسّن والنمو</option><option value="quran_gold_mosque">تاج القرآن والمصحف الذهبي</option><option value="damascus_jasmine_gold">الياسمين الدمشقي والذهب</option><option value="turkish_ottoman_blue">الفيروز العثماني المذهّب</option><option value="sunset_crimson_royal">شفق الياقوت والذهب الملكي</option><option value="kids_balloon_sky">منطاد الطموح والسحاب (براعم)</option><option value="kids_rainbow_star">قوس الإبداع والنجوم (براعم)</option><option value="girly_butterfly_lilac">فراشات الخزامى واللؤلؤ (بناتي)</option><option value="boyish_champion_shield">درع الفارس والأبطال (صبياني)</option></select></div>
            <div class="field"><label for="set-cert-l2">قالب شهادة المستوى 2 (9–11)</label><select id="set-cert-l2" class="select"><option value="crystal_slab" selected>لوح الكريستال 2027</option><option value="sprout_garden">حديقة البراعم</option><option value="harvard_diploma">وسام التوحيد العاجي</option><option value="royal_laurel">إكليل الغار الملكي</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option><option value="titanium_medallion">وسام التيتانيوم</option><option value="royal_marble_gold">الرخام الأبيض والذهب (100 معيار)</option><option value="obsidian_prestige">الأسود الملكي والذهب</option><option value="andalus_emerald_gold">الزمرد الأندلسي والذهب</option><option value="girly_pearl_rose">اللؤلؤ والورود (بناتي)</option><option value="girly_purple_stars">البنفسجي والنجوم (بناتي)</option><option value="girly_floral_pastel">الباستيل والزهور (بناتي)</option><option value="boyish_space_hero">بطل الفضاء (صبياني)</option><option value="boyish_sport_blue">الأزرق الرياضي (صبياني)</option><option value="academic_ivory_seal">الشهادة الرسمية العاجية</option><option value="growth_sprout">شهادة التحسّن والنمو</option><option value="quran_gold_mosque">تاج القرآن والمصحف الذهبي</option><option value="damascus_jasmine_gold">الياسمين الدمشقي والذهب</option><option value="turkish_ottoman_blue">الفيروز العثماني المذهّب</option><option value="sunset_crimson_royal">شفق الياقوت والذهب الملكي</option><option value="kids_balloon_sky">منطاد الطموح والسحاب (براعم)</option><option value="kids_rainbow_star">قوس الإبداع والنجوم (براعم)</option><option value="girly_butterfly_lilac">فراشات الخزامى واللؤلؤ (بناتي)</option><option value="boyish_champion_shield">درع الفارس والأبطال (صبياني)</option></select></div>
          </div>
          <div class="field"><label for="set-export-res">دقة تصدير الصور الافتراضية (الشهادات والكشوف)</label><select id="set-export-res" class="select"><option value="8k" selected>Ultra-HD فائقة (أقصى دقة آمنة)</option><option value="4k">4K احترافية (3840px)</option><option value="2k">Full HD سريعة (2160px)</option></select></div>
          <div class="field"><label for="set-cert-l3">قالب شهادة المستوى 3 (12+)</label><select id="set-cert-l3" class="select"><option value="royal_laurel" selected>إكليل الغار الملكي</option><option value="harvard_diploma">وسام التوحيد العاجي</option><option value="harvard_a4_landscape">شهادة طباعة A4 أفقية</option><option value="crystal_slab">لوح الكريستال 2027</option><option value="titanium_medallion">وسام التيتانيوم</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option><option value="royal_marble_gold">الرخام الأبيض والذهب (100 معيار)</option><option value="obsidian_prestige">الأسود الملكي والذهب</option><option value="andalus_emerald_gold">الزمرد الأندلسي والذهب</option><option value="girly_pearl_rose">اللؤلؤ والورود (بناتي)</option><option value="girly_purple_stars">البنفسجي والنجوم (بناتي)</option><option value="girly_floral_pastel">الباستيل والزهور (بناتي)</option><option value="boyish_space_hero">بطل الفضاء (صبياني)</option><option value="boyish_sport_blue">الأزرق الرياضي (صبياني)</option><option value="academic_ivory_seal">الشهادة الرسمية العاجية</option><option value="growth_sprout">شهادة التحسّن والنمو</option><option value="quran_gold_mosque">تاج القرآن والمصحف الذهبي</option><option value="damascus_jasmine_gold">الياسمين الدمشقي والذهب</option><option value="turkish_ottoman_blue">الفيروز العثماني المذهّب</option><option value="sunset_crimson_royal">شفق الياقوت والذهب الملكي</option><option value="kids_balloon_sky">منطاد الطموح والسحاب (براعم)</option><option value="kids_rainbow_star">قوس الإبداع والنجوم (براعم)</option><option value="girly_butterfly_lilac">فراشات الخزامى واللؤلؤ (بناتي)</option><option value="boyish_champion_shield">درع الفارس والأبطال (صبياني)</option></select></div>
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
          <div class="card-hd"><h3 class="card-ttl">وضع العرض (بسيط / احترافي) والسمات المعمارية (16 سمة فاخرة)</h3></div>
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
              <select id="set-font-sz" class="select" onchange="App.applyDisplayLive()"><option value="sm">صغير</option><option value="md" selected>متوسط</option><option value="lg">كبير</option><option value="comfort">مريح للقراءة (115%)</option></select>
            </div>
          </div>
          <div class="field" style="margin-bottom:10px;">
            <label>صفحة البداية المفضّلة عند فتح التطبيق</label>
            <div id="set-start-tab-pills" class="pill-card-grid" role="group" aria-label="صفحة البداية المفضلة">
              <button type="button" class="pill-card-btn active" data-start-tab="home" onclick="App.setStartTabPref('home')">الرئيسية</button>
              <button type="button" class="pill-card-btn" data-start-tab="studio" onclick="App.setStartTabPref('studio')">البطاقات</button>
              <button type="button" class="pill-card-btn" data-start-tab="exams" onclick="App.setStartTabPref('exams')">الاختبارات</button>
              <button type="button" class="pill-card-btn" data-start-tab="results" onclick="App.setStartTabPref('results')">النتائج</button>
            </div>
          </div>
          <div id="theme-grid" class="theme-grid"></div>
        </div>

        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">النسخ الاحتياطي وتصدير البيانات</h3></div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-success btn-sm" type="button" onclick="App.exportResultsCSV()">تصدير إكسل CSV</button>
            <button class="btn btn-primary btn-sm" type="button" onclick="App.exportBackupJSON()">💾 نسخة كاملة JSON</button>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <button id="btn-bk-personal" class="btn btn-outline btn-xs" type="button" onclick="App.exportBackupMode('personal_data')">📁 البيانات الشخصية فقط</button>
            <button id="btn-bk-settings" class="btn btn-outline btn-xs" type="button" onclick="App.exportBackupMode('settings_only')">⚙️ الإعدادات والسمات فقط</button>
          </div>
          <button id="btn-bk-encrypted" class="btn btn-gold btn-block btn-xs" style="margin-bottom:8px;" type="button" onclick="App.exportEncryptedBackupUI()">🔐 حفظ نسخة مشفّرة بكلمة مرور (AES-256-GCM)</button>
          <div class="grid-2" style="margin-bottom:8px;">
            <button id="btn-export-set-code" class="btn btn-outline btn-xs" type="button" onclick="App.exportPortableSettingsUI()">📲 نسخ رمز نقل الإعدادات (بلا أسرار)</button>
            <button id="btn-import-set-code" class="btn btn-outline btn-xs" type="button" onclick="App.importPortableSettingsUI()">📥 لصق رمز من جهاز آخر</button>
          </div>
          <div class="field" style="margin-bottom:8px;">
            <label for="set-auto-bk-freq">تكرار النسخ الاحتياطي التلقائي المحلي</label>
            <select id="set-auto-bk-freq" class="select" onchange="App.onChangeAutoBackupFreq(this.value)">
              <option value="daily" selected>يومي تلقائي (موصى به)</option>
              <option value="weekly">أسبوعي تلقائي</option>
              <option value="off">إيقاف التلقائي (يدوي فقط)</option>
            </select>
          </div>
          <input id="restore-file" type="file" accept="application/json" class="hidden" />
          <button class="btn btn-outline btn-block btn-sm" type="button" onclick="document.getElementById('restore-file').click()">استعادة نسخة احتياطية JSON</button>
          <div class="toggle-row" style="margin:8px 0;">
            <div><span class="t-lbl">✈️ وضع العمل الأوفلاين الصريح (0 شبكة)</span><span class="t-sub">يوقف محاولات المزامنة لتوفير البطارية أثناء السفر</span></div>
            <label class="switch"><input id="set-explicit-offline" type="checkbox" onchange="App.onToggleExplicitOffline(this.checked)" /><span class="slider"></span></label>
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <button id="btn-sync-results-only" class="btn btn-outline btn-xs" type="button" onclick="App.syncResultsOnly()">⚡ مزامنة النتائج فقط</button>
            <button id="btn-open-queue-set" class="btn btn-outline btn-xs" type="button" onclick="App.openSyncQueueManagerModal()">📋 إدارة طابور المزامنة</button>
          </div>
          <div class="grid-2" style="margin-top:8px;">
            <button id="btn-backup-history"  class="btn btn-gold btn-sm" type="button" onclick="App.openBackupHistoryModal()">🕒 نقاط الأمان المحلية (5)</button>
            <button id="btn-data-health" class="btn btn-outline btn-sm" type="button" onclick="App.openDataIntegrityModal()">🩺 فحص سلامة البيانات</button>
          </div>
          <div id="set-storage-info" class="muted" style="margin:10px 0 8px;font-size:0.76rem;text-align:center;">مساحة التخزين المحلي: جارٍ الحساب...</div>
          <button class="btn btn-danger btn-block btn-xs" type="button" onclick="App.resetPreferencesSafe()">إعادة ضبط التفضيلات للافتراضي (مع حفظ المفاتيح والروابط)</button>
        </div>
      </div>

      <!-- TAB 6: NEON TITAN v4.0 — مركز التحكم الشامل (الصوت، الإشعارات، الاهتزاز، الودجات، 20 أيقونة 3D، الألوان، الحركة) -->
      <div id="set-v-exp" class="set-pane hidden">
        <!-- 0. Real-Time Hardware & Native Android Capabilities Monitor -->
        <div id="exp-hw-card" class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">📱 تشخيص قدرات الجهاز وAndroid الحقيقي</h3><span class="badge b-ok">NEON TITAN v4.0</span></div>
          <div id="exp-hw-diag"></div>
        </div>
        <!-- 1. Audio System -->
        <div id="exp-audio-card" class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">🔊 النظام الصوتي المتقدم (6 حزم + ملف مخصّص)</h3><button class="btn btn-gold btn-xs" type="button" onclick="App.testExperienceSound()">▶ اختبار الصوت</button></div>
          <div class="toggle-row"><div><span class="t-lbl">تفعيل أصوات التنبيه (صامت شرعياً افتراضياً)</span></div><label class="switch"><input id="exp-aud-en" type="checkbox" onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin-top:8px;">
            <div class="field"><label for="exp-aud-pack">حزمة النغمات</label>
              <select id="exp-aud-pack" class="select" onchange="App.onExpControlChange()">
                <option value="classic_warm">الكلاسيكي الدافئ</option>
                <option value="modern_digital">الرقمي العصري</option>
                <option value="calm_edu">الهادئ التربوي</option>
                <option value="festive_gold">الاحتفالي الذهبي</option>
                <option value="academic_crisp">الأكاديمي الرصين</option>
                <option value="nature_soft">الطبيعي اللطيف</option>
              </select>
            </div>
            <div class="field"><label for="exp-aud-vol">مستوى الصوت (<span id="exp-aud-vol-lbl">45%</span>)</label><input id="exp-aud-vol" type="range" min="0.05" max="1" step="0.05" value="0.45" style="width:100%;accent-color:var(--primary);" oninput="App.onExpControlChange()" /></div>
          </div>
          <div class="grid-2" style="font-size:0.74rem;font-weight:800;margin-bottom:8px;">
            <label style="display:flex;align-items:center;gap:6px;"><input id="exp-ac-nav" type="checkbox" checked onchange="App.onExpControlChange()" /><span>صوت التنقل</span></label>
            <label style="display:flex;align-items:center;gap:6px;"><input id="exp-ac-click" type="checkbox" onchange="App.onExpControlChange()" /><span>صوت النقر</span></label>
            <label style="display:flex;align-items:center;gap:6px;"><input id="exp-ac-success" type="checkbox" checked onchange="App.onExpControlChange()" /><span>صوت النجاح</span></label>
            <label style="display:flex;align-items:center;gap:6px;"><input id="exp-ac-warn" type="checkbox" checked onchange="App.onExpControlChange()" /><span>صوت التنبيه</span></label>
            <label style="display:flex;align-items:center;gap:6px;"><input id="exp-ac-error" type="checkbox" checked onchange="App.onExpControlChange()" /><span>صوت الخطأ</span></label>
            <label style="display:flex;align-items:center;gap:6px;"><input id="exp-ac-notif" type="checkbox" checked onchange="App.onExpControlChange()" /><span>صوت الإشعار</span></label>
          </div>
          <input id="exp-custom-audio-file" type="file" accept="audio/*" class="hidden" onchange="App.onUploadCustomAudio(this)" />
          <div class="btn-row">
            <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('exp-custom-audio-file').click()">🔊 استيراد نغمة من الجهاز</button>
            <button class="btn btn-danger btn-xs" type="button" onclick="App.clearCustomAudio()">إزالة المخصّصة</button>
            <span id="exp-custom-audio-lbl" class="muted" style="font-size:0.7rem;">الافتراضي: المولّد الصوتي المحلي</span>
          </div>
        </div>

        <!-- 2. Notification System & Reminders -->
        <div id="exp-notif-card" class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">🔔 مركز الإشعارات والتذكيرات</h3><button class="btn btn-gold btn-xs" type="button" onclick="App.previewExperienceNotification()">👁️ معاينة إشعار</button></div>
          <div id="exp-ntf-status" class="muted" style="font-size:0.73rem;margin-bottom:8px;">جارٍ فحص حالة الإذن...</div>
          <div class="toggle-row"><div><span class="t-lbl">تفعيل إشعارات التطبيق</span></div><label class="switch"><input id="exp-ntf-en" type="checkbox" checked onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار الشريط التفاعلي داخل التطبيق</span></div><label class="switch"><input id="exp-ntf-ban" type="checkbox" checked onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">🌙 ساعات الهدوء الليلية (كتم الصوت والاهتزاز ليلاً)</span></div><label class="switch"><input id="exp-qh-en" type="checkbox" onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin:6px 0 8px;">
            <div class="field" style="margin-bottom:0;"><label for="exp-qh-start">بداية الهدوء (ساعة)</label><input id="exp-qh-start" class="input ltr" type="number" min="0" max="23" value="22" onchange="App.onExpControlChange()" /></div>
            <div class="field" style="margin-bottom:0;"><label for="exp-qh-end">نهاية الهدوء (ساعة)</label><input id="exp-qh-end" class="input ltr" type="number" min="0" max="23" value="7" onchange="App.onExpControlChange()" /></div>
          </div>
          <div id="exp-notif-cats-host" style="margin:8px 0;"></div>
          <div class="btn-row" style="margin:8px 0;">
            <button id="exp-ntf-perm-btn" class="btn btn-primary btn-xs" type="button" onclick="App.requestNotifPermissionUI()">🔓 طلب إذن النظام</button>
            <button id="exp-ntf-os-btn" class="btn btn-outline btn-xs" type="button" onclick="App.openOsNotifSettingsUI()">⚙️ قنوات Android</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openNotifInboxModal()">📥 صندوق الإشعارات (<span id="exp-inbox-cnt">0</span>)</button>
          </div>
          <div style="border-top:1px solid var(--border);padding-top:8px;margin-top:6px;">
            <div style="font-weight:900;font-size:0.78rem;margin-bottom:6px;">⏰ جدولة تذكير سريع:</div>
            <div class="grid-2" style="margin-bottom:6px;">
              <input id="exp-rem-title" class="input" type="text" placeholder="مثال: تصحيح اختبار الصف السادس..." />
              <select id="exp-rem-mins" class="select">
                <option value="1">بعد دقيقة واحدة (اختبار)</option>
                <option value="15" selected>بعد 15 دقيقة</option>
                <option value="30">بعد 30 دقيقة</option>
                <option value="60">بعد ساعة</option>
              </select>
            </div>
            <button class="btn btn-success btn-block btn-xs" type="button" onclick="App.scheduleAppReminder()">+ جدولة التذكير</button>
            <div id="exp-rem-list" style="margin-top:6px;"></div>
          </div>
        </div>

        <!-- 3. Vibration & Haptics -->
        <div id="exp-vib-card" class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">📳 الاهتزاز والاستجابة اللمسية (7 أنماط)</h3><button class="btn btn-gold btn-xs" type="button" onclick="App.testExperienceVibration()">⚡ اختبار الاهتزاز</button></div>
          <div id="exp-vib-cap" class="muted" style="font-size:0.72rem;margin-bottom:8px;"></div>
          <div class="toggle-row"><div><span class="t-lbl">تفعيل الاهتزاز العام</span></div><label class="switch"><input id="exp-vib-en" type="checkbox" checked onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="grid-2" style="font-size:0.74rem;font-weight:800;margin:6px 0 8px;">
            <label style="display:flex;align-items:center;gap:6px;"><input id="exp-vib-int" type="checkbox" checked onchange="App.onExpControlChange()" /><span>اهتزاز التفاعلات</span></label>
            <label style="display:flex;align-items:center;gap:6px;"><input id="exp-vib-ntf" type="checkbox" checked onchange="App.onExpControlChange()" /><span>اهتزاز الإشعارات</span></label>
          </div>
          <div class="grid-2">
            <div class="field"><label for="exp-vib-pat">نمط الاهتزاز</label>
              <select id="exp-vib-pat" class="select" onchange="App.onExpControlChange()">
                <option value="short">نبضة قصيرة (Short)</option>
                <option value="double">نبضتان (Double)</option>
                <option value="triple">ثلاث نبضات (Triple)</option>
                <option value="long">نبضة طويلة (Long)</option>
                <option value="gentle">استجابة ناعمة (Gentle)</option>
                <option value="strong">تنبيه قوي (Strong)</option>
                <option value="custom">نمط مخصّص (ms)</option>
              </select>
            </div>
            <div class="field"><label for="exp-vib-custom">النمط المخصّص (ms)</label><input id="exp-vib-custom" class="input ltr" type="text" value="35,55,35" onchange="App.onExpControlChange()" /></div>
          </div>
          <div id="exp-vib-amp-wrap" class="field" style="margin-bottom:0;"><label for="exp-vib-amp">شدة الاهتزاز للأجهزة الداعمة (<span id="exp-vib-amp-lbl">70%</span>)</label><input id="exp-vib-amp" type="range" min="40" max="255" step="15" value="180" style="width:100%;accent-color:var(--primary);" oninput="App.onExpControlChange()" /></div>
        </div>

        <!-- 4. Live Interactive Widgets -->
        <div id="exp-widget-card" class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">🧩 الودجات التفاعلية للرئيسية (6 أنماط)</h3><span class="badge b-primary">تحديث حي</span></div>
          <div class="muted" style="font-size:0.71rem;margin-bottom:8px;">مدمج تلقائياً 6 ودجات Android أصلية (<code>AppWidgetProvider</code>: مصغّر، تفاعلي، ليلي 3D) يمكنك إضافتها لشاشة هاتفك الرئيسية، بالإضافة لخيار إظهار الودجات داخل التطبيق.</div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار شريط الودجات في الرئيسية</span></div><label class="switch"><input id="exp-wid-en" type="checkbox" onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin-top:8px;">
            <div class="field"><label for="exp-wid-style">نمط التصميم</label>
              <select id="exp-wid-style" class="select" onchange="App.onExpControlChange()">
                <option value="compact">مضغوط (Compact)</option>
                <option value="medium" selected>متوسط متوازن (Medium)</option>
                <option value="large">واسع مفصّل (Large)</option>
                <option value="minimal">بسيط (Minimal)</option>
                <option value="detailed">معلوماتي (Detailed)</option>
                <option value="transparent">شفاف (Transparent)</option>
              </select>
            </div>
            <div class="field"><label for="exp-wid-rad">استدارة الزوايا</label><input id="exp-wid-rad" type="range" min="8" max="28" step="2" value="18" style="width:100%;accent-color:var(--primary);" oninput="App.onExpControlChange()" /></div>
          </div>
          <div id="exp-wid-order" style="margin-top:6px;"></div>
        </div>

        <!-- 5. 20 Distinctive 3D Application Icons -->
        <div id="exp-icons-card" class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">🕌 مكتبة أيقونات التطبيق المتميزة (20 أيقونة 3D)</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.selectAppIconUI('ic_01')">استعادة الأصلية</button></div>
          <div class="muted" style="font-size:0.72rem;margin-bottom:6px;line-height:1.5;">مدمج في APK عشرون <code>activity-alias</code> أصلية: النقر على أي أيقونة أدناه يبدّل الأيقونة الخارجية في Launcher الهاتف مباشرةً دون تكرار (قد يستغرق Launcher بضع ثوانٍ للتحديث)، والأيقونة #1 تبقى مرجع الاستعادة الآمن.</div>
          <div id="exp-icon-gallery" class="icon-gal-grid"></div>
          <input id="set-custom-icon-file" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" onchange="App.onUploadCustomAppIcon(this)" />
          <button class="btn btn-outline btn-block btn-xs" type="button" onclick="document.getElementById('set-custom-icon-file').click()">🖼️ استيراد أيقونة خاصة من الجهاز (PNG/JPG/WebP)</button>
        </div>

        <!-- 6. 3D Depth, Motion, Custom Colors & Presets CRUD -->
        <div id="exp-3d-card" class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">🧊 العمق 3D، الحركة، الألوان، وحفظ السمات</h3></div>
          <div class="field" style="margin-bottom:8px;"><label for="exp-surf-style">نمط تصميم الأسطح (6 لغات بصرية)</label>
            <select id="exp-surf-style" class="select" onchange="App.onExpControlChange()">
              <option value="modern" selected>عصري متوازن (Modern)</option>
              <option value="premium3d">فاخر ثلاثي الأبعاد بحواف ذهبية (Premium 3D)</option>
              <option value="glass">زجاجي مصقول خفيف (Glass)</option>
              <option value="neumorphic">منحوت ناعم (Neumorphic)</option>
              <option value="material">ماتيريال عصري (Material You)</option>
              <option value="flat">مسطّح تحريري نقي (Flat Minimal)</option>
            </select>
          </div>
          <div class="grid-2">
            <div class="field"><label for="exp-depth-3d">عمق التأثير ثلاثي الأبعاد</label>
              <select id="exp-depth-3d" class="select" onchange="App.onExpControlChange()">
                <option value="0">مسطّح (0 — موفّر للطاقة)</option>
                <option value="1">عمق ناعم (1)</option>
                <option value="2" selected>عمق ثلاثي الأبعاد متوازن (2)</option>
                <option value="3">عمق بارز غني (3)</option>
              </select>
            </div>
            <div class="field"><label for="exp-rad-px">استدارة البطاقات</label><input id="exp-rad-px" type="range" min="8" max="26" step="2" value="16" style="width:100%;accent-color:var(--primary);" oninput="App.onExpControlChange()" /></div>
          </div>
          <div class="grid-2">
            <div class="field"><label for="exp-mot-style">نمط انتقال الصفحات</label>
              <select id="exp-mot-style" class="select" onchange="App.onExpControlChange()">
                <option value="slide" selected>انزلاق أفقي RTL</option>
                <option value="vertical">كشف عمودي ناعم</option>
                <option value="fade">تلاشي هادئ</option>
                <option value="none">بدون حركة</option>
              </select>
            </div>
            <div class="field"><label for="exp-mot-speed">سرعة الحركة</label>
              <select id="exp-mot-speed" class="select" onchange="App.onExpControlChange()">
                <option value="fast">سريعة (140ms)</option>
                <option value="normal" selected>متوازنة (220ms)</option>
                <option value="smooth">سلسة (340ms)</option>
              </select>
            </div>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">تقليل الحركة (إمكانية الوصول)</span></div><label class="switch"><input id="exp-red-mot" type="checkbox" onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">⚡ وضع الأداء الفائق الخفيف (إلغاء الظلال والحركة لأقصى سرعة)</span></div><label class="switch"><input id="exp-lite-perf" type="checkbox" onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="toggle-row" style="margin-bottom:6px;"><div><span class="t-lbl">تفعيل الألوان المخصّصة أدناه</span></div><label class="switch"><input id="exp-col-en" type="checkbox" onchange="App.onExpControlChange()" /><span class="slider"></span></label></div>
          <div class="exp-color-row">
            <label class="exp-color-pick"><span>الرئيسي</span><input id="exp-col-pri" type="color" value="#B45309" oninput="App.onExpControlChange()" /></label>
            <label class="exp-color-pick"><span>الإبراز</span><input id="exp-col-acc" type="color" value="#D97706" oninput="App.onExpControlChange()" /></label>
            <label class="exp-color-pick"><span>الخلفية</span><input id="exp-col-bg" type="color" value="#F6EFE2" oninput="App.onExpControlChange()" /></label>
            <label class="exp-color-pick"><span>البطاقات</span><input id="exp-col-surf" type="color" value="#FFFDF8" oninput="App.onExpControlChange()" /></label>
          </div>
          <div id="exp-contrast-warn" class="alert alert-warn hidden" style="font-size:0.74rem;margin-bottom:8px;"></div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-primary btn-xs" type="button" onclick="App.saveCustomThemeUI()">💾 حفظ كسمة مخصّصة</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.exportExperienceJsonUI()">⬇️ تصدير الإعدادات</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('exp-imp-json').click()">⬆️ استيراد</button>
            <button class="btn btn-danger btn-xs" type="button" onclick="App.resetExperienceUI()">↩ افتراضي</button>
          </div>
          <input id="exp-imp-json" type="file" accept="application/json" class="hidden" onchange="App.importExperienceJsonUI(this)" />
          <div id="exp-presets-list"></div>
        </div>
      </div>
    </section>
  </main>

  <nav class="bottom-dock">
    <button type="button" class="dock-btn active" data-tab="home" onclick="App.goTab('home')">${ICONS.home}<span>الرئيسية</span></button>
    <button type="button" class="dock-btn studio-hl" data-tab="studio" onclick="App.goTab('studio')">${ICONS.studio}<span>البطاقات</span></button>
    <button type="button" class="dock-btn" data-tab="exams" onclick="App.goTab('exams')">${ICONS.exam}<span>الاختبارات</span><span id="dock-cnt-exams" class="dock-badge hidden">0</span></button>
    <button type="button" class="dock-btn" data-tab="results" onclick="App.goTab('results')">${ICONS.award}<span>النتائج</span><span id="dock-cnt-results" class="dock-badge hidden">0</span></button>
  </nav>

  <!-- ==================== النوافذ المنبثقة الكاملة ==================== -->
  <div id="modal-award" role="dialog" aria-modal="true" class="modal-bg hidden">
    <div class="modal-sheet">
      <div class="card-hd">
        <h3 class="card-ttl" id="aw-title">استوديو بطاقات التكريم</h3>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-award')">إغلاق</button>
      </div>

      <div id="aw-student-nav" class="aw-student-nav">
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardStudent(-1)" aria-label="الطالب السابق">▶</button>
        <select id="aw-student-pick" class="select" onchange="App.onAwardStudentPick(this.value)">
          <option value="__manual__">✍️ إدخال اسم الطالب والدرجة يدوياً</option>
        </select>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardStudent(1)" aria-label="الطالب التالي">◀</button>
      </div>

      <div class="artboard-viewport" style="margin-bottom:6px;"><div id="aw-artboard-host" class="artboard-scaler"></div></div>
      <div id="aw-layout-status" class="aw-layout-status ok">✅ تخطيط هندسي مضبوط • 0 تداخل • تباين WCAG AAA</div>
      <div class="muted" style="font-size:0.72rem;text-align:center;margin-bottom:8px;">انقر على أي نص فوق الشهادة لتعديله مباشرةً</div>

      <div id="aw-pager" class="pager-row hidden" style="margin-bottom:8px;">
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardPage(-1)">الصفحة السابقة</button>
        <span id="aw-pager-txt" class="muted" style="font-weight:800;">صفحة 1 من 1</span>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardPage(1)">الصفحة التالية</button>
      </div>

      <div id="aw-cat-strip" class="h-strip" style="margin-bottom:6px;"></div>
      <div id="aw-arch-strip" class="h-strip" style="margin-bottom:10px;"></div>

      <div class="grid-2" style="margin-bottom:8px;">
        <button class="btn btn-success btn-sm" type="button" onclick="App.shareAwardPng()">📲 مشاركة PNG</button>
        <button class="btn btn-primary btn-sm" type="button" onclick="App.downloadAwardPng()">💾 حفظ PNG</button>
      </div>
      <div class="grid-2" style="margin-bottom:8px;">
        <div style="border:1.5px solid var(--accent);border-radius:14px;padding:9px;margin-bottom:8px;background:linear-gradient(135deg,rgba(184,90,20,0.08),rgba(22,163,74,0.06));">
        <div style="font-weight:900;font-size:0.78rem;color:var(--primary);margin-bottom:6px;">🎬 المحرّك الإبداعي الهجين للتكريم (مشهد 3D بالذكاء + خط عربي نقي)</div>
        <div class="field" style="margin-bottom:6px;"><select id="aw-hybrid-scene" class="select"></select></div>
        <div class="grid-2">
          <button id="aw-btn-ai-hybrid" class="btn btn-gold btn-xs" type="button" onclick="App.generateHybridAwardSceneAI()">✨ توليد خلفية 3D بالذكاء</button>
          <button id="aw-btn-clear-hybrid" class="btn btn-outline btn-xs" type="button" onclick="App.clearAwardBackdrop()">↩ إزالة الخلفية</button>
        </div>
      </div>
      <button id="aw-btn-free-canvas" class="btn btn-gold btn-sm" type="button" onclick="App.openFreeAwardStudio()">🎨 التصميم الحر (سحب وإفلات)</button>
        <button id="aw-btn-direct-canvas" class="btn btn-outline btn-sm" type="button" onclick="App.exportAwardDirectCanvas()">⚡ تصدير Canvas مباشر</button>
      </div>
      <div class="grid-2" style="margin-bottom:8px;">
        <button id="aw-btn-pin-default" class="btn btn-outline btn-xs" type="button" onclick="App.pinCurrentAwardTemplate()">📌 اعتماد كقالب افتراضي</button>
        <button id="aw-btn-wa-parent" class="btn btn-success btn-xs" type="button" onclick="App.shareCurrentAwardToParent()">📲 إرسال تهنئة لولي الأمر</button>
      </div>
      <div class="grid-2" style="margin-bottom:10px;">
        <button class="btn btn-outline btn-sm" type="button" onclick="App.exportVectorAwardPdf()">🖨️ PDF للطباعة ∞</button>
        <button class="btn btn-outline btn-sm" type="button" onclick="App.openClassroomProjector('award')">📺 عرض السبورة</button>
      </div>

      <details open class="snap-card" style="margin-bottom:8px;">
        <summary style="font-weight:900;font-size:0.82rem;cursor:pointer;">👤 بيانات الطالب والدرجة والمقاس</summary>
        <div id="aw-student-editor" style="margin-top:8px;">
          <div class="grid-2" style="margin-bottom:6px;">
            <input id="aw-st-name" class="input" type="text" placeholder="اسم الطالب..." oninput="App.onAwardDataInput('name')" />
            <input id="aw-exam-title" class="input" type="text" placeholder="اسم الاختبار..." oninput="App.onAwardDataInput('exam')" />
          </div>
          <div class="aw-score-grid">
            <div class="field" style="margin-bottom:0;"><label for="aw-score-val">الدرجة</label><input id="aw-score-val" class="input ltr" type="number" step="0.5" min="0" value="10" oninput="App.onAwardDataInput('score')" /></div>
            <div class="field" style="margin-bottom:0;"><label for="aw-score-max">النهاية</label><input id="aw-score-max" class="input ltr" type="number" step="0.5" min="1" value="10" oninput="App.onAwardDataInput('max')" /></div>
            <div class="field" style="margin-bottom:0;"><label for="aw-score-pct">النسبة %</label><input id="aw-score-pct" class="input ltr" type="number" min="0" max="100" value="100" oninput="App.onAwardDataInput('pct')" /></div>
          </div>
        </div>
        <div class="grid-2" style="margin-top:8px;">
          <select id="aw-ratio" class="select" onchange="App.renderAwardNow()"><option value="1:1" selected>1:1 مربع (واتساب)</option><option value="4:5">4:5 عمودي للجوال</option><option value="a4_land">A4 أفقية للطباعة</option></select>
          <div class="toggle-row" style="margin:0;padding:6px 10px;"><div><span class="t-lbl" style="font-size:0.74rem;">إخفاء الرقم (براعم)</span></div><label class="switch"><input id="aw-hide-score" type="checkbox" onchange="App.toggleAwardHideScore()" /><span class="slider"></span></label></div>
        </div>
        <div class="grid-2" style="margin-top:6px;">
          <div class="toggle-row" style="margin:0;padding:6px 10px;"><div><span class="t-lbl" style="font-size:0.72rem;">طباعة اقتصادية (توفير حبر)</span></div><label class="switch"><input id="aw-eco-print" type="checkbox" onchange="App.toggleAwardEcoPrint()" /><span class="slider"></span></label></div>
          <div class="toggle-row" style="margin:0;padding:6px 10px;"><div><span class="t-lbl" style="font-size:0.72rem;">إخفاء التسلسلي وQR</span></div><label class="switch"><input id="aw-hide-meta" type="checkbox" onchange="App.toggleAwardHideMeta()" /><span class="slider"></span></label></div>
        </div>
      </details>

      <details id="aw-praise-details" class="snap-card" style="margin-bottom:8px;">
        <summary style="font-weight:900;font-size:0.82rem;cursor:pointer;">✍️ العبارة التحفيزية وتخصيص العنوان</summary>
        <div style="margin-top:8px;">
          <select id="aw-praise-sel" class="select" style="margin-bottom:6px;" onchange="App.applyAwardPraisePreset()">
            <option value="">عبارة تربوية ذكية تلقائية (تمدح الجهد وتراعي التذكير والتأنيث)</option>
          </select>
          <div class="btn-row" style="margin-bottom:6px;">
            <button id="aw-tpl-quran" class="btn btn-outline btn-xs" type="button" onclick="App.applyAwardQuickTemplate('quran')">📖 قالب إتمام سورة/جزء</button>
            <button id="aw-tpl-attend" class="btn btn-outline btn-xs" type="button" onclick="App.applyAwardQuickTemplate('attendance')">📅 قالب حضور ومواظبة</button>
            <button id="aw-btn-stress" class="btn btn-outline btn-xs" type="button" onclick="App.runAwardLongNameStressTest()">🧪 اختبار اسم طويل (48 حرفاً)</button>
          </div>
          <div class="grid-2" style="margin-bottom:6px;">
            <input id="aw-custom-title" class="input" type="text" placeholder="عنوان الشهادة (اختياري)..." oninput="App.renderAwardNow()" />
            <input id="aw-custom-sub" class="input" type="text" placeholder="ديباجة الإهداء (اختياري)..." oninput="App.renderAwardNow()" />
          </div>
          <div id="aw-note-wrap" class="field" style="margin-bottom:6px;">
            <input id="aw-note" class="input" type="text" placeholder="عبارة خاصة اختيارية للطالب..." oninput="App.renderAwardNow()" />
          </div>
          <div id="aw-skill-wrap" class="field hidden" style="margin-bottom:0;">
            <select id="aw-skill-sel" class="select" onchange="App.onAwardSkillChange()">
              <option value="نجم التحسّن والتفوّق">وسام: نجم التحسّن والتفوّق</option>
              <option value="وسام النزاهة الكاملة 100%">وسام: النزاهة الكاملة 100%</option>
              <option value="وسام الأدقّ وقتاً وإنجازاً">وسام: الأدقّ وقتاً وإنجازاً</option>
              <option value="وسام المثابرة والمواظبة">وسام: المثابرة والمواظبة</option>
              <option value="شهادة الترقية للمستوى الأعلى">شهادة الترقية للمستوى الأعلى</option>
              <option value="وسام الانطلاق والمحاولة الشجاعة">وسام الانطلاق والمحاولة الشجاعة</option>
            </select>
          </div>
        </div>
      </details>

      <details class="snap-card" style="margin-bottom:0;">
        <summary style="font-weight:900;font-size:0.82rem;cursor:pointer;">⚙️ خيارات متقدمة (الدقة، الخلفية، PDF، فيديو)</summary>
        <div style="margin-top:8px;">
          <input id="aw-bg-picker" type="file" accept="image/*" class="hidden" />
          <div class="grid-2" style="margin-bottom:8px;">
            <select id="aw-export-res" class="select" onchange="App.onChangeExportQuality(this.value)">
              <option value="8k" selected>Ultra-HD أقصى دقة آمنة</option>
              <option value="4k">4K حقيقية (3840px)</option>
              <option value="2k">دقة 2K سريعة (2160px)</option>
            </select>
            <button class="btn btn-outline btn-sm" type="button" onclick="App.shareAwardPdf()">📄 مشاركة PDF</button>
          </div>
          <div class="btn-row">
            <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('aw-bg-picker').click()">🖼️ خلفية من الهاتف</button>
            <button id="aw-bg-clr" class="btn btn-danger btn-xs hidden" type="button" onclick="App.clearAwardBackdrop()">إزالة الخلفية</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.exportAwardReel()">🎬 فيديو Reels</button>
            <button id="aw-btn-batch-list" class="btn btn-primary btn-xs" type="button" onclick="App.openBatchPastedAwardsModal()">📦 توليد جماعي من قائمة أسماء</button>
            <button id="aw-btn-archive" class="btn btn-outline btn-xs" type="button" onclick="App.openAwardArchiveModal()">📜 أرشيف آخر 20 شهادة</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.copyNeonAwardPrompt()">📋 نسخ الوصف</button>
          </div>
        </div>
      </details>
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
  <button id="btn-quick-bolt-fab" class="quick-bolt-fab" type="button" onclick="App.openQuickBoltMenu()" aria-label="إجراءات سريعة">⚡</button>
  <button id="btn-scroll-top" class="scroll-top-fab hidden" type="button" onclick="App.scrollToTopSmooth()" aria-label="العودة للأعلى">↑</button>
  <button id="btn-exit-focus" class="focus-exit-fab hidden" type="button" onclick="App.toggleFocusMode()">✕ إنهاء وضع التركيز</button>
  <div id="toast" class="toast"></div>
`;
}
