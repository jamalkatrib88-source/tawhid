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
          <h1 class="brand-title" id="hdr-school">مدرسة التوحيد</h1>
          <p class="brand-sub"><span id="net-dot" class="status-dot"></span><span id="hdr-teacher">جمال خالد قطريب • v67.1</span></p>
        </div>
      </div>
      <div class="top-actions">
        <button id="btn-global-search" class="icon-btn" type="button" onclick="App.openGlobalSearch()" title="بحث شامل" aria-label="بحث شامل">${ICONS.search}</button>
        <button id="btn-sync" class="icon-btn" type="button" onclick="App.syncAll(true)" title="مزامنة سحابية" aria-label="مزامنة سحابية">${ICONS.sync}</button>
        <button id="btn-settings-top" class="icon-btn accent" type="button" onclick="App.goTab('settings')" title="الإعدادات" aria-label="الإعدادات">${ICONS.gear}</button>
      </div>
    </div>
  </header>

  <main class="shell">
    <div id="ctx-crumb" class="ctx-crumb">
      <div class="ctx-crumb-path" id="ctx-crumb-txt">أنت هنا: <strong>الرئيسية</strong></div>
      <div class="ctx-crumb-acts">
        <button id="btn-ui-mode" class="mode-pill" type="button" onclick="App.toggleUiMode()">الوضع البسيط</button>
        <button id="btn-crumb-home" class="btn btn-outline btn-xs hidden" type="button" onclick="App.goTab('home')">الرئيسية</button>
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

      <div class="hero-panel">
        <div class="hero-top">
          <h2 class="hero-h">ماذا نُنتج لطلابنا اليوم؟</h2>
          <span class="badge b-primary" id="home-model-badge">gemini-3.5-flash-lite</span>
        </div>
        <p class="muted">اكتب عنوان الدرس أو صوّر صفحة الكتاب وابدأ الإنتاج بضغطة واحدة:</p>
        <input id="home-topic" class="hero-input" type="text" placeholder="مثال: اجتنبوا السبع الموبقات، الطاقة الشمسية..." />
        <input id="home-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
        <div class="btn-row" style="margin-bottom:8px;">
          <button class="btn btn-gold btn-sm" type="button" onclick="App.quickLaunchStudio()">${ICONS.spark} الاستوديو 3D</button>
          <button class="btn btn-primary btn-sm" type="button" onclick="App.quickLaunchExam()">${ICONS.exam} اختبار 3 مستويات</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('home-file').click()">إرفاق صورة درس / PDF</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.openDemoAwardStudio()">شهادات هارفارد 2027</button>
        </div>
      </div>

      <div class="bento-launch">
        <button class="bento-tile t-studio" type="button" onclick="App.goTab('studio')">
          <span class="bento-ico">🎨</span>
          <span class="bento-t">الاستوديو الذكي 8K</span>
          <span class="bento-s">ارفع صفحة كتاب ← بطاقات ومخططات و14 قالباً</span>
        </button>
        <button class="bento-tile t-exam" type="button" onclick="App.goTab('exams')">
          <span class="bento-ico">📝</span>
          <span class="bento-t">صانع الاختبار (3 مستويات)</span>
          <span class="bento-s">5–8 / 9–11 / 12+ • حتى 100 سؤال ومراجعة الأخطاء</span>
        </button>
        <button class="bento-tile t-dir" type="button" onclick="App.goTab('results');App.setResultsView('classes')">
          <span class="bento-ico">👥</span>
          <span class="bento-t">قاعدة الطلاب وكشف 8K</span>
          <span class="bento-s">ترتيب أبجدي، تصحيح/دمج الأسماء، وكشف شامل</span>
        </button>
        <button class="bento-tile t-award" type="button" onclick="App.goTab('results');App.setResultsView('lms')">
          <span class="bento-ico">⭐</span>
          <span class="bento-t">الحضور ونجوم التميّز</span>
          <span class="bento-s">رصد يومي سريع + نجوم سلوكية + كشف واتساب</span>
        </button>
      </div>

      <div id="home-pulse-card" class="card">
        <div class="card-hd">
          <h3 class="card-ttl">📊 نبض الصف الحي وأوائل الطلاب</h3>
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
            <div class="kpi-grid" style="margin-bottom:0;grid-template-columns:repeat(2,1fr);gap:6px;">
              <div class="kpi-box" style="padding:8px 4px;"><div class="kpi-v" id="kpi-exams">0</div><div class="kpi-l">الاختبارات</div></div>
              <div class="kpi-box" style="padding:8px 4px;"><div class="kpi-v" id="kpi-subs">0</div><div class="kpi-l">أوراق الطلاب</div></div>
              <div class="kpi-box" style="padding:8px 4px;"><div class="kpi-v" id="kpi-avg">0%</div><div class="kpi-l">المتوسط العام</div></div>
              <div class="kpi-box" style="padding:8px 4px;"><div class="kpi-v" id="kpi-top">0</div><div class="kpi-l">المتفوقون 85%+</div></div>
            </div>
          </div>
        </div>
        <div id="home-top3-wrap" class="podium-mini hidden"></div>
      </div>

      <div class="btn-row" style="margin-bottom:10px;">
        <button class="btn btn-gold btn-xs" type="button" onclick="App.launchFullLessonSuite()">✨ حزمة الدرس الكاملة (بوستر + اختبار)</button>
        <button class="btn btn-success btn-xs" type="button" onclick="App.exportCumulativeImage('share')">🖼️ كشف 8K شامل</button>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.runSystemHealthCheck()">🩺 فحص المنظومة</button>
      </div>

      <div id="home-at-risk" class="alert alert-warn hidden"></div>

      <div class="card">
        <div class="card-hd">
          <h3 class="card-ttl">${ICONS.award} أحدث النتائج الواصلة</h3>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.goTab('results')">عرض الكل</button>
        </div>
        <div id="home-recent"></div>
      </div>

      <details class="drawer">
        <summary><span>أدوات المسابقة والإنقاذ والتشخيص</span><span class="badge b-accent">v67.1 Final Stable</span></summary>
        <div class="drawer-body">
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleJudgeDemoMode()">تفعيل / إيقاف وضع التحكيم</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openDiagnosticsModal()">فحص الصحة والـ Latency</button>
          </div>
          <div class="btn-row">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openOfflineImportModal()">استيراد كود إنقاذ ميداني</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.loadDemoPosterSample()">تجربة السبع الموبقات (7 بطاقات)</button>
          </div>
        </div>
      </details>
    </section>

    <!-- ==================== 2. الاستوديو البصري 3.1 ==================== -->
    <section id="page-studio" class="page">
      <div id="st-mode-seg" class="seg c2">
        <button id="st-mode-create" class="seg-btn active" type="button" onclick="App.setStudioArea('create')">${ICONS.studio} مساحة الإبداع</button>
        <button id="st-mode-gallery" class="seg-btn" type="button" onclick="App.setStudioArea('gallery')">مشاريعي (<span id="gal-count">0</span>)</button>
      </div>

      <div id="studio-area-gallery" class="hidden">
        <div class="card">
          <div class="card-hd">
            <h3 class="card-ttl">معرض أعمالك المحفوظة (IndexedDB)</h3>
            <button class="btn btn-gold btn-xs" type="button" onclick="App.startNewPosterProject()">مشروع جديد</button>
          </div>
          <div id="gallery-list" class="gallery-grid"></div>
        </div>
      </div>

      <div id="studio-area-create">
        <div id="studio-alert" class="alert hidden"></div>
        <div id="st-stepper" class="stepper">
          <button id="st-s1-btn" class="step-btn active" type="button" onclick="App.setStudioStep(1)"><span class="step-n">1</span><span class="step-l">الفكرة والمصدر</span></button>
          <button id="st-s2-btn" class="step-btn" type="button" onclick="App.setStudioStep(2)"><span class="step-n">2</span><span class="step-l">الإخراج 3D</span></button>
          <button id="st-s3-btn" class="step-btn" type="button" onclick="App.setStudioStep(3)"><span class="step-n">3</span><span class="step-l">المسرح والتصدير</span></button>
        </div>

        <div id="studio-step-1" class="card">
          <div class="card-hd">
            <h3 class="card-ttl">${ICONS.edit} إنشاء بطاقات وبوسترات تعليمية ذكية</h3>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.loadDemoPosterSample()">مثال السبع الموبقات</button>
          </div>

          <input id="st-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
          <div style="background:var(--surface-2);border:1.5px dashed var(--primary);border-radius:16px;padding:12px;margin-bottom:10px;">
            <div style="font-weight:900;font-size:0.86rem;margin-bottom:4px;">1. ارفع صورة صفحة كتاب أو ملف PDF (تعبئة تلقائية بالكامل)</div>
            <p class="muted" style="margin:0 0 8px;font-size:0.76rem;">لن تضطر لكتابة العنوان أو المادة يدوياً — سيقرأ الذكاء الملف ويكتشف الدروس بداخله تلقائياً لتختار الدرس المطلوب فقط.</p>
            <div class="btn-row">
              <button class="btn btn-primary btn-sm" type="button" onclick="document.getElementById('st-file').click()">📎 رفع صورة كتاب / PDF</button>
              <button class="btn btn-gold btn-xs" type="button" onclick="App.scanStudioFilesWithAI()">✨ تحليل الملف واكتشاف الدروس</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.importFromExamToStudio()">استيراد من الصانع</button>
            </div>
            <div id="st-files-chips" class="file-chips" style="margin-top:8px;"></div>
            <div id="st-detected-wrap" class="hidden" style="margin-top:8px;border-top:1px dashed var(--border);padding-top:8px;">
              <div style="font-weight:800;font-size:0.78rem;margin-bottom:6px;color:var(--accent);">الدروس المكتشفة داخل الملف (اضغط لاختيار الدرس المطلوب فقط):</div>
              <div id="st-detected-lessons" class="h-strip" style="flex-wrap:wrap;"></div>
            </div>
          </div>

          <div class="field" style="margin-bottom:8px;">
            <label for="st-focus-prompt">2. ماذا تريد استخراجه تحديداً من الملف أو الدرس؟ (اختياري)</label>
            <textarea id="st-focus-prompt" class="textarea" style="min-height:64px;" placeholder="مثال: استخرج فقط درس القسمة في الصفحة 14 — أو: اشرح الدرس بمقارنة واضحة وأمثلة عملية — أو: خطوات الحل فقط بدون التمارين..."></textarea>
          </div>
          <div class="h-strip" style="margin-bottom:10px;">
            <button class="chip-btn" type="button" onclick="App.setStudioFocusPreset('خطوات متسلسلة بأسهم وأمثلة واضحة')">➔ خطوات بأسهم</button>
            <button class="chip-btn" type="button" onclick="App.setStudioFocusPreset('مقارنة بصرية واضحة بين المفهومين مع أمثلة')">⇄ مقارنة VS</button>
            <button class="chip-btn" type="button" onclick="App.setStudioFocusPreset('خريطة مفاهيم مركزية تجمع الفروع والأقسام')">🕸️ خريطة مفاهيم</button>
            <button class="chip-btn" type="button" onclick="App.setStudioFocusPreset('أسباب ونتائج أو قاعدة ومثال تطبيقي')">⇐ قاعدة ومثال</button>
            <button class="chip-btn" type="button" onclick="App.setStudioFocusPreset('تعريفات ومصطلحات أساسية فقط')">📖 تعريفات فقط</button>
            <button class="chip-btn" type="button" onclick="App.setStudioFocusPreset('أمثلة تطبيقية محلولة خطوة بخطوة')">🧮 أمثلة محلولة</button>
          </div>

          <div class="seg c2" style="margin-bottom:10px;">
            <button id="st-out-single" class="seg-btn active" type="button" onclick="App.setStudioOutMode('single')">بوستر شامل 4K</button>
            <button id="st-out-carousel" class="seg-btn" type="button" onclick="App.setStudioOutMode('carousel')">سلسلة شرائح ذكية</button>
          </div>
          <div class="field" style="margin-bottom:10px;">
            <label for="st-slide-count">عدد صفحات / شرائح السلسلة (عند اختيار سلسلة شرائح)</label>
            <select id="st-slide-count" class="select">
              <option value="per_item" selected>صفحة مستقلة لكل محور (الأوضح والأكبر خطاً)</option>
              <option value="auto">توزيع تلقائي ذكي (2–3 نقاط بكل شريحة)</option>
              <option value="4">4 شرائح مركّزة</option>
              <option value="6">6 شرائح تعليمية</option>
              <option value="8">8 شرائح تفصيلية</option>
              <option value="10">10 شرائح موسّعة</option>
            </select>
          </div>

          <div class="btn-row" style="margin-bottom:10px;">
            <button class="btn btn-gold" type="button" onclick="App.generatePosterWithAI()">${ICONS.spark} توليد البطاقات بالذكاء فوراً</button>
            <button class="btn btn-primary" type="button" onclick="App.setStudioStep(2)">تخصيص القالب أولاً ←</button>
          </div>

          <details class="drawer" style="margin-bottom:8px;">
            <summary><span>تعبئة أو تعديل يدوي (اختياري — يُعبّأ تلقائياً من الملف)</span><span class="badge b-primary">تلقائي</span></summary>
            <div class="drawer-body">
              <div class="field"><label for="st-title">عنوان الدرس (يُستخرج تلقائياً عند رفع ملف)</label><input id="st-title" class="input" type="text" placeholder="مثال: اجتنبوا السبع الموبقات" /></div>
              <div class="grid-2">
                <div class="field"><label for="st-subject">المادة (تلقائي)</label><input id="st-subject" class="input" type="text" placeholder="التربية الإسلامية" /></div>
                <div class="field"><label for="st-grade">الصف / الفئة (تلقائي)</label><input id="st-grade" class="input" type="text" placeholder="جميع المستويات" /></div>
              </div>
              <div class="field"><label for="st-text">نص إضافي أو نقاط مكتوبة يدوياً (اختياري)</label><textarea id="st-text" class="textarea" style="min-height:90px;"></textarea></div>
            </div>
          </details>
          <button class="btn btn-danger btn-block btn-xs" type="button" onclick="App.startNewPosterProject()">تفريغ المشروع والبدء من جديد</button>
        </div>

        <div id="studio-step-2" class="hidden">
          <div class="card">
            <div class="card-hd"><h3 class="card-ttl">${ICONS.palette} 10 أنظمة تصميم عالمية عصرية (Optical DOM/CSS/SVG -> 4K)</h3><span class="badge b-accent">1–10 عناصر</span></div>
            <div id="st-arch-grid" class="arch-grid"></div>
            <div class="btn-row" style="margin-bottom:8px;">
              <button class="btn btn-gold" type="button" onclick="App.generatePosterWithAI()">${ICONS.spark} إخراج ذكي بـ Gemini</button>
              <button class="btn btn-primary" type="button" onclick="App.generatePosterInstant()">تصميم فوري بلا نت</button>
            </div>
            <div class="btn-row">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.runAIArtDirector()">وكيل المخرج الفني (3 أفكار 3D)</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.applyDirectAI3DBackdrop()">توليد خلفية 3D مباشرة</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.copyNeonScenePrompt()">نسخ لـ Gemini Neon</button>
            </div>
          </div>
          <button class="btn btn-outline btn-block btn-sm" type="button" onclick="App.setStudioStep(1)">رجوع لتعديل الموضوع</button>
        </div>

        <div id="studio-step-3" class="hidden split-pane">
          <div class="card">
            <div class="st-stage-toolbar">
              <div class="flex-gap-5">
                <button class="btn btn-outline btn-xs" type="button" onclick="App.setStudioStep(2)">الأسلوب</button>
                <span class="badge b-accent" id="st-counter">1 من 1</span>
              </div>
              <div class="flex-gap-5">
                <button id="btn-undo" class="icon-btn" style="width:32px;height:32px;" type="button" onclick="App.studioUndo()" title="تراجع" aria-label="تراجع">${ICONS.undo}</button>
                <button id="btn-redo" class="icon-btn" style="width:32px;height:32px;" type="button" onclick="App.studioRedo()" title="إعادة" aria-label="إعادة">${ICONS.redo}</button>
                <button id="btn-st-projector" class="btn btn-outline btn-xs" type="button" onclick="App.openClassroomProjector('studio')">السبورة</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.openZoomModal()">300%</button>
              </div>
            </div>
            <div id="st-pager" class="pager-row hidden">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.stepPosterSlide(-1)">السابقة</button>
              <span id="st-pager-lbl" class="muted">شريحة 1</span>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.stepPosterSlide(1)">التالية</button>
            </div>
            <div class="btn-row" style="margin-bottom:8px;">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.movePosterSlide(-1)">◀ تقديم الشريحة</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.movePosterSlide(1)">تأخير الشريحة ▶</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.duplicatePosterSlide()">نسخ الشريحة</button>
            </div>
            <div id="st-dots" class="dots-bar hidden"></div>
            <div id="st-quick-worlds" class="st-quick-worlds"></div><div id="st-diagram-strip" class="h-strip" style="margin-bottom:8px;"></div>
            <div class="quick-stage-bar"><div class="quick-ratio-grp"><button class="btn btn-outline btn-xs" type="button" onclick="App.setStudioRatioQuick('1:1')">1:1 مربع</button><button class="btn btn-outline btn-xs" type="button" onclick="App.setStudioRatioQuick('4:5')">4:5 عمودي</button><button class="btn btn-outline btn-xs" type="button" onclick="App.setStudioRatioQuick('9:16')">9:16 ستوري</button><button class="btn btn-outline btn-xs" type="button" onclick="App.setStudioRatioQuick('16:9')">16:9 سبورة</button></div><div style="display:flex;gap:4px;"><button class="btn btn-outline btn-xs" type="button" onclick="App.nudgeStudioFontScale(-0.08)">A-</button><button class="btn btn-outline btn-xs" type="button" onclick="App.nudgeStudioFontScale(0.08)">A+</button></div></div><div id="st-stage-wrap" class="artboard-viewport"><div id="st-artboard-host" class="artboard-scaler"></div></div><div class="muted" style="font-size:0.72rem;text-align:center;margin-bottom:8px;">انقر على أي نص داخل التصميم لتعديله مباشرةً</div>
            <div class="grid-2" style="margin-bottom:8px;">
              <select id="st-export-res" class="select" onchange="App.onChangeExportQuality(this.value)">
                <option value="8k" selected>دقة فائقة Ultra-HD (أقصى دقة آمنة للجهاز)</option>
                <option value="4k">دقة 4K حقيقية فائقة الوضوح (3840px)</option>
                <option value="2k">دقة التصدير: Full HD سريعة (2160px)</option>
              </select>
              <button class="btn btn-success btn-sm" type="button" onclick="App.sharePosterPng()">مشاركة صورة 8K</button>
            </div>
            <div class="btn-row" style="margin-bottom:8px;">
              <button class="btn btn-primary btn-sm" type="button" onclick="App.sharePosterPdf(false)">مشاركة PDF (0% ضغط)</button>
              <button class="btn btn-gold btn-sm" type="button" onclick="App.downloadPosterPng()">حفظ PNG 8K</button>
            </div>
            <div class="stage-dock">
              <button id="dock-edit" class="dock-tool" type="button" onclick="App.toggleStudioDrawer('edit')">${ICONS.edit}<span>النصوص</span></button>
              <button id="dock-style" class="dock-tool" type="button" onclick="App.toggleStudioDrawer('style')">${ICONS.palette}<span>المقاس و3D</span></button>
              <button class="btn btn-gold btn-xs" type="button" onclick="App.openAI4GridStudio()">🎨 4 بدائل AI</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.remixPosterDesignDNA()">🎲 خلطة</button>
              <button class="dock-tool" type="button" onclick="App.saveProjectToGallery()">${ICONS.spark}<span>حفظ بالمعرض</span></button>
            </div>
            <details class="drawer">
              <summary><span>خيارات تصدير وتحويل إضافية</span><span class="badge b-primary">PDF / ZIP / Flashcards</span></summary>
              <div class="drawer-body">
                <div class="btn-row" style="margin-bottom:8px;">
                  <button class="btn btn-success btn-xs" type="button" onclick="App.exportVectorPosterPdf(false)">🖨️ PDF متجه للطباعة ∞</button>
                  <button class="btn btn-gold btn-xs" type="button" onclick="App.exportStudioReel()">فيديو Reels متحرك</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.exportStudioFlashcards()">بطاقات استذكار تفاعلية</button>
                  <button class="btn btn-primary btn-xs" type="button" onclick="App.convertPosterToExam()">تحويل البوستر إلى اختبار فوري</button>
                </div>
                <div id="st-multi-row" class="btn-row hidden" style="margin-bottom:8px;">
                  <button class="btn btn-primary btn-xs" type="button" onclick="App.sharePosterPdf(true)">كتيّب PDF لكل الشرائح</button>
                  <button class="btn btn-success btn-xs" type="button" onclick="App.exportVectorPosterPdf(true)">🖨️ كتيّب PDF متجه ∞</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.downloadPosterZip()">ملف ZIP لكل الشرائح</button>
                </div>
                <div class="btn-row">
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.sendStudioToExam()">تحويل الدرس لاختبار 3 مستويات</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.exportLessonBundle()">تصدير حزمة .tawhid.json</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.setStudioStep(2)">تغيير الأسلوب</button>
                </div>
              </div>
            </details>
          </div>

          <div>
            <div id="st-drawer-director" class="card hidden">
              <div class="card-hd"><h3 class="card-ttl">وكيل المخرج الفني السينمائي</h3></div>
              <div id="st-director-box"></div>
            </div>
            <div id="st-drawer-edit" class="card hidden">
              <div class="card-hd">
                <h3 class="card-ttl">تحرير الشريحة والبطاقات</h3>
                <div style="display:flex;gap:5px;">
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.addPosterSlide()">+ شريحة</button>
                  <button class="btn btn-danger btn-xs" type="button" onclick="App.deletePosterSlide()">حذف</button>
                </div>
              </div>
              <div class="grid-2">
                <div class="field"><label for="pe-tag">الوسم</label><input id="pe-tag" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
                <div class="field"><label for="pe-stat">العدد</label><input id="pe-stat" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
              </div>
              <div class="field"><label for="pe-heading">العنوان</label><input id="pe-heading" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
              <div class="field"><label for="pe-subtitle">التمهيد</label><input id="pe-subtitle" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
              <div class="card-hd" style="margin:6px 0 8px;">
                <strong style="font-size:0.82rem;">البطاقات والنقاط:</strong>
                <button class="btn btn-primary btn-xs" type="button" onclick="App.addPosterBlock()">+ بطاقة</button>
              </div>
              <div id="pe-blocks-wrap"></div>
              <div class="field"><label for="pe-takeaway">الخلاصة</label><input id="pe-takeaway" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
            </div>
            <div id="st-drawer-style" class="card hidden">
              <div class="card-hd"><h3 class="card-ttl">المقاس والخط والخلفية 3D</h3></div>
              <div class="grid-2">
                <div class="field"><label for="st-ratio">المقاس</label><select id="st-ratio" class="select" onchange="App.scheduleStudioRender()"><option value="1:1">1:1 مربع</option><option value="4:5" selected>4:5 عمودي</option><option value="2:3">2:3 إنفوغرافيك</option><option value="9:16">9:16 ستوري</option><option value="16:9">16:9 عرضي</option></select></div>
                <div class="field"><label for="st-font">الخط العربي</label><select id="st-font" class="select" onchange="App.scheduleStudioRender()"><option value="Cairo" selected>Cairo</option><option value="IBM Plex Sans Arabic">IBM Plex Arabic</option><option value="Tajawal">Tajawal</option><option value="Amiri">Amiri</option><option value="Reem Kufi">Reem Kufi</option></select></div>
              </div>
              <div class="grid-2">
                <div class="field"><label for="st-arch-sel">معمارية الرسم</label><select id="st-arch-sel" class="select" onchange="App.onSelectArchDropdown()"><option value="keynote_3d">ستيج Apple Keynote 3D</option><option value="swiss_editorial">مونوغراف سويسري (Pentagram)</option><option value="visual_explainer">إنفوغرافيك علمي (Kurzgesagt)</option><option value="arabic_editorial">إنفوغرافيك تحريري عربي</option><option value="heritage_gold">المخطوطة الذهبية التراثية</option><option value="visual_roadmap">المسار البصري والعقد</option><option value="bento_modern">شبكة Bento العصرية (Apple)</option><option value="minimal_pastel">باستيل تعليمي هادئ</option><option value="bold_typo">تايبوغرافي جريء (المجلة)</option><option value="dark_neon_pro">نيون احترافي داكن</option><option value="infographic_ribbon">أشرطة الإنفوغرافيك الملوّنة</option><option value="chalkboard_pro">السبورة الصفية الذكية</option><option value="disney_story">عالم الحكاية الملهمة (ديزني)</option><option value="adobe_fluid">الموجة الإبداعية السائلة (أدوبي)</option></select></div>
                <div class="field"><label for="st-scrim">تعتيم الخلفية</label><select id="st-scrim" class="select" onchange="App.scheduleStudioRender()"><option value="0.55">خفيف 55%</option><option value="0.7" selected>متوازن 70%</option><option value="0.85">عميق 85%</option></select></div>
              </div>
              <div class="field"><label for="st-fscale">حجم خطوط البوستر (<span id="st-fscale-lbl">100%</span>)</label><input id="st-fscale" type="range" min="0.80" max="1.50" step="0.04" value="1" style="width:100%;accent-color:var(--accent);" oninput="App.onStudioFontScale(this.value)" /></div>
              <div class="field"><label for="st-visual-sel">الرسم التوضيحي الشارح للدرس (SVG)</label><select id="st-visual-sel" class="select" onchange="App.setSlideVisualSchematic(this.value)"><option value="auto" selected>رسم توضيحي تلقائي للدرس</option><option value="process">سلسلة خطوات بأسهم ➔</option><option value="cycle">دورة دائرية متصلة ↻</option><option value="balance">ميزان مقارنة وتوازن ⚖</option><option value="pyramid">هرم مراتب وتصنيف ▲</option><option value="tree">شجرة تفرّع وأقسام 🌿</option><option value="timeline">خط زمني متسلسل ⏳</option><option value="spotlight">مفهوم محوري وإشعاع 💡</option><option value="shield_warn">درع وقاية وتحذير 🛡</option><option value="none">بدون رسم علوي (تكبير النص أكثر)</option></select></div>
                            <div class="field">
                <label>عجلة الهوية اللونية الحرّة (Brand Mood Wheel)</label>
                <div class="mood-strip">
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#38BDF8,#F5C451);" onclick="App.setBrandMood('#38BDF8','#F5C451')" title="كوبالت وذهب"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#34D399,#FDE68A);" onclick="App.setBrandMood('#34D399','#FDE68A')" title="زمردي"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#F43F5E,#FBBF24);" onclick="App.setBrandMood('#F43F5E','#FBBF24')" title="قرمزي وثائقي"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#A78BFA,#38BDF8);" onclick="App.setBrandMood('#A78BFA','#38BDF8')" title="بنفسجي نيون"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#FB923C,#FDE047);" onclick="App.setBrandMood('#FB923C','#FDE047')" title="عنبر مشرق"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#0F766E,#F59E0B);" onclick="App.setBrandMood('#0F766E','#F59E0B')" title="أكاديمي زمردي"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#1D4ED8,#38BDF8);" onclick="App.setBrandMood('#1D4ED8','#38BDF8')" title="أزرق ملكي"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#BE123C,#FDE68A);" onclick="App.setBrandMood('#BE123C','#FDE68A')" title="هارفارد ملكي"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#06B6D4,#A855F7);" onclick="App.setBrandMood('#06B6D4','#A855F7')" title="سيان وبنفسجي"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#84CC16,#22D3EE);" onclick="App.setBrandMood('#84CC16','#22D3EE')" title="ليموني مشرق"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#EC4899,#F97316);" onclick="App.setBrandMood('#EC4899','#F97316')" title="غروب إبداعي"></button>
                  <button type="button" class="mood-dot" style="background:linear-gradient(135deg,#D4A037,#FFF5CC);" onclick="App.setBrandMood('#D4A037','#FFF5CC')" title="ذهب فاخر"></button>
                  <input id="st-col-pri" type="color" value="#38BDF8" style="width:32px;height:32px;border:none;border-radius:50%;cursor:pointer;background:transparent;" oninput="App.onCustomMoodPick()" title="لون رئيسي"/>
                  <input id="st-col-acc" type="color" value="#F5C451" style="width:32px;height:32px;border:none;border-radius:50%;cursor:pointer;background:transparent;" oninput="App.onCustomMoodPick()" title="لون البؤرة"/>
                  <button type="button" class="btn btn-outline btn-xs" onclick="App.setBrandMood('','')">افتراضي</button>
                </div>
              </div>
              <div style="border-top:1px solid var(--border);padding-top:8px;margin:8px 0;">
                <div style="font-weight:800;font-size:0.8rem;margin-bottom:6px;">التحكم بإظهار/إخفاء عناصر البوستر:</div>
                <div class="toggle-row"><div><span class="t-lbl">إظهار ترويسة المدرسة ورقم الشريحة</span></div><label class="switch"><input id="st-vis-header" type="checkbox" checked onchange="App.toggleStudioElement('showHeader', this.checked)" /><span class="slider"></span></label></div>
                <div class="toggle-row"><div><span class="t-lbl">إظهار صندوق عدّاد المحاور</span></div><label class="switch"><input id="st-vis-stat" type="checkbox" checked onchange="App.toggleStudioElement('showStatBox', this.checked)" /><span class="slider"></span></label></div>
                <div class="toggle-row"><div><span class="t-lbl">إظهار شريط تحدّي التذكّر السفلي</span></div><label class="switch"><input id="st-vis-takeaway" type="checkbox" checked onchange="App.toggleStudioElement('showTakeaway', this.checked)" /><span class="slider"></span></label></div>
                <div class="toggle-row"><div><span class="t-lbl">إظهار سطر التوقيع والمادة</span></div><label class="switch"><input id="st-vis-sign" type="checkbox" checked onchange="App.toggleStudioElement('showSignature', this.checked)" /><span class="slider"></span></label></div>
              </div>
              <div style="border-top:1px solid var(--border);padding-top:8px;margin:8px 0;">
                <div class="card-hd" style="margin-bottom:6px;">
                  <span style="font-weight:800;font-size:0.8rem;">قوالب الهوية المحفوظة (Brand Presets):</span>
                  <button class="btn btn-primary btn-xs" type="button" onclick="App.saveCurrentStudioPreset()">+ حفظ التنسيق الحالي</button>
                </div>
                <div id="st-presets-strip" class="h-strip"></div>
              </div>
              <input id="st-bg-picker" type="file" accept="image/*" class="hidden" />
              <div style="border-top:1px solid var(--border);padding-top:10px;margin:10px 0;">
                <div class="card-hd" style="margin-bottom:8px;">
                  <span style="font-weight:900;font-size:0.84rem;color:var(--accent);">✨ المحرك الإبداعي اللامحدود (Design DNA v65)</span>
                  <button class="btn btn-gold btn-xs" type="button" onclick="App.remixPosterDesignDNA()">🎲 خلطة إبداعية</button>
                </div>
                <div class="grid-2">
                  <div class="field"><label for="st-title-font">خط العنوان الفني</label><select id="st-title-font" class="select" onchange="App.setSlideCreativeProp('titleFont', this.value)"><option value="">نفس خط النص</option><option value="Aref Ruqaa">رقعة (Aref Ruqaa)</option><option value="Amiri">أميري كلاسيكي (Amiri)</option><option value="Reem Kufi">كوفي هندسي (Reem Kufi)</option><option value="Cairo">كايرو جريء (Cairo)</option><option value="Tajawal">تجوال ناعم (Tajawal)</option></select></div>
                  <div class="field"><label for="st-text-fx">تأثير العنوان 3D</label><select id="st-text-fx" class="select" onchange="App.setSlideCreativeProp('textFx', this.value)"><option value="none">نظيف بدون تأثير</option><option value="gold3d">ذهب ملكي 3D</option><option value="chrome">كروم فضي مصقول</option><option value="neon">نيون متوهج</option><option value="glass">زجاج مصنفر</option><option value="extrude">بروز 3D عميق</option><option value="mural">جدارية فنية</option><option value="outline">مفرّغ بحدود ذهبية</option></select></div>
                </div>
                <div class="grid-2">
                  <div class="field"><label for="st-light-fx">الإضاءة والجو</label><select id="st-light-fx" class="select" onchange="App.setSlideCreativeProp('lightingFx', this.value)"><option value="none">افتراضي</option><option value="rim">إضاءة حواف Rim Light</option><option value="godrays">أشعة شمس مائلة</option><option value="bokeh">بوكيه ذهبي ناعم</option><option value="aurora">موجة أورورا ضوئية</option><option value="gold_dust">غبار ذهبي متوهج</option><option value="grain">حبيبات فيلم 35mm</option></select></div>
                  <div class="field"><label for="st-card-mat">خامة البطاقات</label><select id="st-card-mat" class="select" onchange="App.setSlideCreativeProp('cardMaterial', this.value)"><option value="default">افتراضي القالب</option><option value="glass">زجاج مصنفر</option><option value="clay">طين 3D ناعم</option><option value="paper">ورق فاخر دافئ</option><option value="metal">معدن ذهبي داكن</option><option value="outline">إطار ذهبي شفاف</option><option value="borderless">بلا إطار (تحريري)</option></select></div>
                </div>
                <div class="grid-2">
                  <div class="field"><label for="st-photo-lut">معالجة ألوان الصورة</label><select id="st-photo-lut" class="select" onchange="App.setSlideCreativeProp('photoLut', this.value)"><option value="none">طبيعي</option><option value="warm_gold">ذهبي دافئ</option><option value="crimson_luxe">قرمزي فاخر</option><option value="cinema_teal">سينمائي عميق</option><option value="bright_pop">مشرق نابض</option><option value="pastel_soft">باستيل ناعم</option><option value="noir_gold">أسود وذهب درامي</option></select></div>
                  <div class="field"><label for="st-scrim-mode">نمط التعتيم الذكي</label><select id="st-scrim-mode" class="select" onchange="App.setSlideCreativeProp('scrimMode', this.value)"><option value="smart_local">موضعي ذكي (يحفظ السطوع)</option><option value="vignette">تعتيم حواف سينمائي</option><option value="full">تعتيم شامل</option><option value="none">بدون تعتيم (سطوع 100%)</option></select></div>
                </div>
                <div class="grid-2">
                  <div class="field"><label for="st-bg-focus">بؤرة صورة الخلفية</label><select id="st-bg-focus" class="select" onchange="App.setSlideCreativeProp('bgFocusY', this.value)"><option value="center">الوسط</option><option value="top">الأعلى</option><option value="bottom">الأسفل</option></select></div>
                  <div class="field"><label for="st-brand-sig">توقيع الزاوية السفلى اليسرى</label><select id="st-brand-sig" class="select" onchange="App.setSlideCreativeProp('brandSignatureMode', this.value)"><option value="school">تذييل المدرسة فقط</option><option value="fb_gold">توقيع ذهبي + شعار فيسبوك</option><option value="camera_gold">توقيع ذهبي + شعار كاميرا</option></select></div>
                </div>
                <div class="muted" style="font-size:0.72rem;margin-bottom:8px;">💡 تلميح: ضع أي كلمة بين نجمتين <b>*مثل هذا*</b> في العنوان لتلوينها بالذهب المضيء تلقائياً!</div>
                <div class="btn-row" style="margin-bottom:8px;">
                  <button class="btn btn-primary btn-xs" type="button" onclick="App.addFreePosterLayer()">+ طبقة شارة حرة</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.clearFreePosterLayers()">مسح الطبقات</button>
                  <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleStudioSafeGuides()">خطوط أمان ريلز</button>
                </div>
                <div class="btn-row" style="margin-bottom:8px;">
                  <button class="btn btn-success btn-xs" type="button" onclick="App.exportPosterMultiRatioPack()">📐 تصدير 3 مقاسات ZIP</button>
                  <button class="btn btn-gold btn-xs" type="button" onclick="App.exportPosterWhatsAppSticker()">🏷️ ملصق واتساب 512</button>
                </div>
              </div>
              <div class="btn-row">
                <button class="btn btn-gold btn-xs" type="button" onclick="App.openAI4GridStudio()">🎨 4 بدائل AI (20 أسلوب)</button>
                <button class="btn btn-primary btn-xs" type="button" onclick="App.applyDirectAI3DBackdrop()">توليد 3D سريع</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('st-bg-picker').click()">صورة من الهاتف</button>
                <button class="btn btn-danger btn-xs" type="button" onclick="App.clearStudioBgImage()">إزالة الخلفية</button>
              </div>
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
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.addManualQuestion()">+ سؤال يدوي</button>
            <button class="btn btn-primary btn-xs" type="button" onclick="App.generateMoreQuestions(5)">+ توليد 5 إضافية</button>
            <button id="btn-regen-lv" class="btn btn-gold btn-xs" type="button" onclick="App.regenerateActiveLevel()">إعادة توليد المستوى</button>
          </div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.rebalanceActiveLevel()">خلط الإجابات متوازناً</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.bulkSetQuestionPoints()">توحيد الدرجة</button>
            <button class="btn btn-gold btn-xs" type="button" onclick="App.openInstantStudentPreview()">👁️ معاينة كطالب</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.applyIdealExamDuration()">⏱ المدة المثالية</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.runQualityAudit()">فحص شامل</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.copyExamAsPlainText()">📋 نسخ الاختبار نصياً</button>
          </div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.batchDiacritizeLevel()">تشكيل كامل المستوى دفعة واحدة</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openCsvImportModal()">استيراد Excel / CSV</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openCloneAdaptLevelModal()">نسخ وتكييف لمستوى آخر</button>
            <button id="btn-ex-undo" class="btn btn-outline btn-xs hidden" type="button" onclick="App.undoDeletedQuestion()">تراجع عن آخر حذف</button>
          </div>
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
        <div class="field" style="margin-bottom:8px;"><select id="res-exam-sel" class="select" onchange="App.renderResults()"><option value="">جميع الاختبارات</option></select></div>
        <div class="grid-2" style="margin-bottom:8px;">
          <select id="res-lv-sel" class="select" onchange="App.renderResults()">
            <option value="">جميع المستويات</option>
            <option value="L1" id="flt-lv-L1">المستوى 1 (5–8)</option><option value="L2" id="flt-lv-L2">المستوى 2 (9–11)</option><option value="L3" id="flt-lv-L3">المستوى 3 (12+)</option>
          </select>
          <select id="res-sort-sel" class="select" onchange="App.renderResults()">
            <option value="latest">الأحدث تسليماً</option><option value="highest">الأعلى علامة</option><option value="fastest">الأسرع حلاً</option><option value="name">الأبجدي</option>
          </select>
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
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
        <div class="field" style="margin-bottom:6px;"><input id="res-search" class="input" type="text" placeholder="بحث باسم الطالب..." oninput="App.renderResultsDebounced()" /></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px;"><span id="res-count-lbl" class="muted" style="font-size:0.76rem;font-weight:800;">0 نتيجة</span><button id="btn-res-reset-flt" class="btn btn-outline btn-xs hidden" type="button" onclick="App.resetResultsFilters()">مسح التصفية ✕</button></div>
        <div class="btn-row">
          <button class="btn btn-gold btn-sm" type="button" onclick="App.openPodiumHonorRoll()">منصة الشرف 3D</button>
          <button class="btn btn-success btn-sm" type="button" onclick="App.shareResultsWhatsApp()">تقرير واتساب مخصّص</button>
        </div>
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
      <div class="set-search-wrap">
        <input id="set-search-in" class="input" type="search" placeholder="🔍 ابحث عن أي خيار أو إعداد (مثال: صوت، مستويات، رجوع، شهادة، خط، وقت)..." oninput="App.filterSettingsCards(this.value)" />
      </div>
      <div class="set-tabs-strip">
        <button id="set-t-ai" class="set-tab-pill active" type="button" onclick="App.setSettingsView('ai')">1. الذكاء والربط</button>
        <button id="set-t-exams" class="set-tab-pill" type="button" onclick="App.setSettingsView('exams')">2. الاختبارات والمستويات</button>
        <button id="set-t-studio" class="set-tab-pill" type="button" onclick="App.setSettingsView('studio')">3. الاستوديو والشهادات</button>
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
          <div class="card-hd"><h3 class="card-ttl">الإعدادات الافتراضية لاستوديو البوستات (14 نظاماً)</h3></div>
          <div class="grid-2">
            <div class="field"><label for="set-def-slides">عدد صفحات السلسلة الافتراضي</label><select id="set-def-slides" class="select"><option value="per_item" selected>صفحة لكل محور</option><option value="auto">تلقائي ذكي</option><option value="4">4 شرائح</option><option value="6">6 شرائح</option><option value="8">8 شرائح</option><option value="10">10 شرائح</option></select></div>
            <div class="field"><label for="set-def-ratio">المقاس الافتراضي للبوستر</label><select id="set-def-ratio" class="select"><option value="1:1">1:1 مربع</option><option value="4:5" selected>4:5 عمودي</option><option value="2:3">2:3 إنفوغرافيك</option><option value="9:16">9:16 ستوري</option><option value="16:9">16:9 عرضي</option></select></div>
          </div>
          <div class="grid-2">
            <div class="field"><label for="set-def-font">الخط العربي الافتراضي</label><select id="set-def-font" class="select"><option value="Cairo" selected>Cairo</option><option value="IBM Plex Sans Arabic">IBM Plex Arabic</option><option value="Tajawal">Tajawal</option><option value="Amiri">Amiri</option><option value="Reem Kufi">Reem Kufi</option></select></div>
            <div class="field"><label for="set-def-arch">نظام التصميم الافتراضي</label><select id="set-def-arch" class="select"><option value="swiss_editorial" selected>مونوغراف سويسري</option><option value="bento_modern">شبكة Bento العصرية</option><option value="keynote_3d">ستيج Apple Keynote 3D</option><option value="minimal_pastel">باستيل تعليمي هادئ</option><option value="visual_explainer">إنفوغرافيك علمي</option><option value="arabic_editorial">تحريري عربي</option><option value="heritage_gold">المخطوطة الذهبية</option><option value="visual_roadmap">المسار البصري</option><option value="bold_typo">تايبوغرافي جريء</option><option value="dark_neon_pro">نيون احترافي داكن</option><option value="infographic_ribbon">أشرطة الإنفوغرافيك الملوّنة</option><option value="chalkboard_pro">السبورة الصفية الذكية</option><option value="disney_story">عالم الحكاية الملهمة (ديزني)</option><option value="adobe_fluid">الموجة الإبداعية السائلة (أدوبي)</option></select></div>
          </div>
          <div class="field"><label for="set-export-res">دقة تصدير الصور الافتراضية (البوستات والشهادات والكشوف)</label><select id="set-export-res" class="select"><option value="8k" selected>Ultra-HD فائقة (أقصى دقة آمنة بدون تشويه)</option><option value="4k">4K احترافية (3840px)</option><option value="2k">Full HD سريعة (2160px)</option></select></div>
          <button class="btn btn-primary btn-block btn-sm" type="button" onclick="App.saveSettings()">حفظ إعدادات الاستوديو</button>
        </div>

        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">الإعدادات الافتراضية للبطاقات التشجيعية والشهادات (10 قوالب)</h3></div>
          <div class="grid-2">
            <div class="field"><label for="set-cert-l1">قالب شهادة المستوى 1 (5–8)</label><select id="set-cert-l1" class="select"><option value="sprout_garden" selected>حديقة البراعم</option><option value="crystal_slab">لوح الكريستال 2027</option><option value="harvard_diploma">دبلوم هارفارد العاجي</option><option value="royal_laurel">إكليل الغار الملكي</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option><option value="skill_badge">وسام التميّز المهاري</option></select></div>
            <div class="field"><label for="set-cert-l2">قالب شهادة المستوى 2 (9–11)</label><select id="set-cert-l2" class="select"><option value="crystal_slab" selected>لوح الكريستال 2027</option><option value="sprout_garden">حديقة البراعم</option><option value="harvard_diploma">دبلوم هارفارد العاجي</option><option value="royal_laurel">إكليل الغار الملكي</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option><option value="titanium_medallion">وسام التيتانيوم</option></select></div>
          </div>
          <div class="field"><label for="set-cert-l3">قالب شهادة المستوى 3 (12+)</label><select id="set-cert-l3" class="select"><option value="royal_laurel" selected>إكليل الغار الملكي</option><option value="harvard_diploma">دبلوم هارفارد العاجي</option><option value="harvard_a4_landscape">شهادة طباعة A4 أفقية</option><option value="crystal_slab">لوح الكريستال 2027</option><option value="titanium_medallion">وسام التيتانيوم</option><option value="neon_champion">وسام البطل الرقمي</option><option value="minimal_nordic">المينيمال الأوروبي</option></select></div>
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
          <div id="theme-grid" class="theme-grid"></div>
        </div>

        <div class="card set-card">
          <div class="card-hd"><h3 class="card-ttl">النسخ الاحتياطي وتصدير البيانات</h3></div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="btn btn-success btn-sm" type="button" onclick="App.exportResultsCSV()">تصدير إكسل CSV</button>
            <button class="btn btn-outline btn-sm" type="button" onclick="App.exportBackupJSON()">حفظ نسخة احتياطية JSON</button>
          </div>
          <input id="restore-file" type="file" accept="application/json" class="hidden" />
          <button class="btn btn-outline btn-block btn-sm" type="button" onclick="document.getElementById('restore-file').click()">استعادة نسخة احتياطية JSON</button>
          <div id="set-storage-info" class="muted" style="margin:10px 0 8px;font-size:0.76rem;text-align:center;">مساحة التخزين المحلي: جارٍ الحساب...</div>
          <button class="btn btn-danger btn-block btn-xs" type="button" onclick="App.resetPreferencesSafe()">إعادة ضبط التفضيلات للافتراضي (مع حفظ المفاتيح والروابط)</button>
        </div>
      </div>
    </section>
  </main>

  <nav class="bottom-dock">
    <button type="button" class="dock-btn active" data-tab="home" onclick="App.goTab('home')">${ICONS.home}<span>الرئيسية</span></button>
    <button type="button" class="dock-btn studio-hl" data-tab="studio" onclick="App.goTab('studio')">${ICONS.studio}<span>الاستوديو</span></button>
    <button type="button" class="dock-btn" data-tab="exams" onclick="App.goTab('exams')">${ICONS.exam}<span>الاختبارات</span></button>
    <button type="button" class="dock-btn" data-tab="results" onclick="App.goTab('results')">${ICONS.award}<span>النتائج</span></button>
  </nav>

  <!-- ==================== النوافذ المنبثقة الكاملة ==================== -->
  <div id="modal-award" role="dialog" aria-modal="true" class="modal-bg hidden">
    <div class="modal-sheet">
      <div class="card-hd"><h3 class="card-ttl" id="aw-title">استوديو بطاقات التكريم 2027</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-award')">إغلاق</button></div>
      <div id="aw-arch-strip" class="h-strip"></div>
      <div class="grid-2" style="margin-bottom:8px;">
        <select id="aw-ratio" class="select" onchange="App.renderAwardNow()"><option value="1:1" selected>1:1 مربع</option><option value="4:5">4:5 عمودي</option></select>
        <select id="aw-praise-sel" class="select" onchange="App.applyAwardPraisePreset()">
          <option value="">عبارة تحفيزية ذكية (تلقائية)</option>
          <option value="ما شاء الله! همّة عالية وإتقان راسخ يبعث على الفخر، نفع الله بك وبعلمك.">امتياز: همّة عالية</option>
          <option value="أداء متميّز يدل على اجتهاد واعٍ ومثابرة طيبة، بارك الله في خطواتك.">ممتاز: اجتهاد ومثابرة</option>
          <option value="بداية طيبة وخطوة موفّقة؛ بمراجعة هادئة للنقاط البسيطة ستصل للقمة بإذن الله.">تشجيع هادئ ومتزن</option>
        </select>
      </div>
      <div class="grid-2" style="margin-bottom:8px;"><input id="aw-custom-title" class="input" type="text" placeholder="عنوان الشهادة (اختياري)..." oninput="App.renderAwardNow()" /><input id="aw-custom-sub" class="input" type="text" placeholder="ديباجة الإهداء (اختياري)..." oninput="App.renderAwardNow()" /></div>
      <div id="aw-note-wrap" class="field" style="margin-bottom:8px;"><input id="aw-note" class="input" type="text" placeholder="عبارة خاصة اختيارية للطالب..." oninput="App.renderAwardNow()" /></div>
      <div class="toggle-row" style="margin-bottom:8px;"><div><span class="t-lbl">إخفاء الرقم وإظهار التقدير فقط (مناسب للبراعم)</span></div><label class="switch"><input id="aw-hide-score" type="checkbox" onchange="App.toggleAwardHideScore()" /><span class="slider"></span></label></div>
      <div id="aw-pager" class="pager-row hidden">
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardPage(-1)">الصفحة السابقة</button>
        <span id="aw-pager-txt" class="muted" style="font-weight:800;">صفحة 1 من 1</span>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.stepAwardPage(1)">الصفحة التالية</button>
      </div>
            <div id="aw-skill-wrap" class="field hidden mb-8">
        <select id="aw-skill-sel" class="select" onchange="App.onAwardSkillChange()">
          <option value="نجم التحسّن والتفوّق">وسام: نجم التحسّن والتفوّق</option>
          <option value="وسام النزاهة الكاملة 100%">وسام: النزاهة الكاملة 100%</option>
          <option value="وسام الأدقّ وقتاً وإنجازاً">وسام: الأدقّ وقتاً وإنجازاً</option>
          <option value="وسام المثابرة والمواظبة">وسام: المثابرة والمواظبة</option>
          <option value="نجم التحسّن الأكبر 🚀">وسام: نجم التحسّن الأكبر 🚀</option>
          <option value="وسام الالتزام والحضور الكامل ⭐">وسام: الالتزام والحضور الكامل ⭐</option>
          <option value="شهادة الترقية للمستوى الأعلى 🏆">شهادة الترقية للمستوى الأعلى 🏆</option>
          <option value="وسام التشجيع والمحاولة الشجاعة 🌱">وسام التشجيع (بدون درجة) 🌱</option>
        </select>
      </div>
      <div class="artboard-viewport"><div id="aw-artboard-host" class="artboard-scaler"></div></div>
      <div class="muted mb-8" style="font-size:0.72rem;text-align:center;">انقر على أي نص داخل الشهادة لتعديله مباشرةً</div>
      <input id="aw-bg-picker" type="file" accept="image/*" class="hidden" />
      <div class="grid-2" style="margin-bottom:8px;">
        <select id="aw-export-res" class="select" onchange="App.onChangeExportQuality(this.value)">
          <option value="8k" selected>Ultra-HD أقصى دقة آمنة</option>
          <option value="4k">4K حقيقية (3840px)</option>
          <option value="2k">دقة 2K سريعة (2160px)</option>
        </select>
        <button class="btn btn-success btn-sm" type="button" onclick="App.shareAwardPng()">مشاركة PNG 8K</button>
      </div>
      <div class="btn-row" style="margin-bottom:8px;">
        <button class="btn btn-primary btn-sm" type="button" onclick="App.shareAwardPdf()">مشاركة PDF (0% ضغط)</button>
        <button class="btn btn-gold btn-sm" type="button" onclick="App.downloadAwardPng()">حفظ PNG 8K</button>
      </div>
      <div class="btn-row">
        <button class="btn btn-success btn-xs" type="button" onclick="App.exportVectorAwardPdf()">🖨️ PDF متجه ∞</button>
        <button class="btn btn-gold btn-xs" type="button" onclick="App.exportAwardReel()">فيديو Reels</button>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.openClassroomProjector('award')">السبورة</button>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.downloadAwardPng()">حفظ PNG</button>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.copyNeonAwardPrompt()">نسخ لـ Gemini Neon</button>
        <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('aw-bg-picker').click()">خلفية من الهاتف</button>
        <button id="aw-bg-clr" class="btn btn-danger btn-xs hidden" type="button" onclick="App.clearAwardBackdrop()">إزالة الخلفية</button>
      </div>
    </div>
  </div>

  <div id="modal-zoom" role="dialog" aria-modal="true" class="modal-bg center hidden">
    <div class="zoom-sheet">
      <div class="card-hd" style="margin-bottom:8px;"><h3 class="card-ttl" style="color:#FFFFFF;">فاحص الوضوح 300%</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-zoom')">إغلاق</button></div>
      <div class="btn-row" style="margin-bottom:8px;">
        <button class="btn btn-outline btn-xs" type="button" onclick="App.setZoomPct(100)">100%</button>
        <button class="btn btn-gold btn-xs" type="button" onclick="App.setZoomPct(200)">200%</button>
        <button class="btn btn-primary btn-xs" type="button" onclick="App.setZoomPct(300)">300%</button>
      </div>
      <div class="zoom-view"><img id="zoom-img" alt="تكبير التصميم" style="width:100%;" /></div>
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
        <button class="btn btn-outline btn-xs" type="button" onclick="App.projectorStep(-1)">السابقة</button>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.projectorStep(1)">التالية</button>
        <button class="btn btn-danger btn-xs" type="button" onclick="App.closeModal('modal-projector')">إغلاق (Esc)</button>
      </div>
    </div>
    <div class="projector-canvas"><img id="proj-img" alt="عرض السبورة" /></div>
  </div>

  <div id="busy" class="busy-bg hidden"><div class="busy-card"><div class="spinner"></div><p id="busy-msg" style="margin:0;font-weight:800;font-size:0.88rem;">جارٍ التنفيذ...</p></div></div>
  <div id="toast" class="toast"></div>
`;
}
