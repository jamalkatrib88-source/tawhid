import { ICONS } from './icons';

export function buildShellMarkup(): string {
  return `
  <div id="app-lock" class="lock-overlay hidden">
    <div class="lock-box">
      <div style="color:var(--accent);margin-bottom:10px;">${ICONS.lock}</div>
      <h2 style="margin:0 0 6px;font-size:1.1rem;font-weight:900;">التطبيق مقفول</h2>
      <p class="muted" style="margin-bottom:14px;">أدخل رمز القفل الشخصي للمتابعة</p>
      <input id="lock-pin-in" class="input ltr" type="password" inputmode="numeric" maxlength="8" placeholder="••••" style="text-align:center;font-size:1.25rem;letter-spacing:4px;margin-bottom:12px;" />
      <button class="btn btn-primary btn-block" type="button" onclick="App.unlockApp()">فتح التطبيق</button>
    </div>
  </div>

  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand-grp">
        <div class="brand-emblem">${ICONS.shield}</div>
        <div class="brand-info">
          <h1 class="brand-title" id="hdr-school">مدرسة التوحيد</h1>
          <p class="brand-sub"><span id="net-dot" class="status-dot"></span><span id="hdr-teacher">جمال خالد قطريب • 2027</span></p>
        </div>
      </div>
      <div class="top-actions">
        <button id="btn-global-search" class="icon-btn" type="button" onclick="App.openGlobalSearch()" title="بحث شامل">${ICONS.search}</button>
        <button id="btn-sync" class="icon-btn" type="button" onclick="App.syncAll(true)" title="مزامنة سحابية">${ICONS.sync}</button>
        <button id="btn-settings-top" class="icon-btn accent" type="button" onclick="App.goTab('settings')" title="الإعدادات">${ICONS.gear}</button>
      </div>
    </div>
  </header>

  <main class="shell">
    <!-- 1. الرئيسية -->
    <section id="page-home" class="page active">
      <div id="judge-banner" class="alert alert-warn hidden">
        <div style="font-weight:900;margin-bottom:4px;">وضع العرض التحكيمي مُفعّل — بياناتك الحقيقية محفوظة بأمان.</div>
        <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleJudgeDemoMode()">إيقاف العرض واستعادة بياناتي</button>
      </div>
      <div id="warn-api" class="alert alert-warn hidden">لم تُدخل مفتاح <strong>Google Gemini API</strong> بعد — افتح <strong>الإعدادات</strong> لإضافته.</div>
      <div id="warn-admin" class="alert alert-bad hidden">أدخل <strong>كلمة مرور المعلم السرية</strong> في <strong>الإعدادات</strong> لتفعيل السحابة.</div>

      <div class="hero-panel">
        <div class="hero-top">
          <h2 class="hero-h">ماذا نُنتج لطلابنا اليوم؟</h2>
          <span class="badge b-primary" id="home-model-badge">gemini-3.5-flash-lite</span>
        </div>
        <p class="muted">اكتب موضوع الدرس أو أرفق صفحة الكتاب للانطلاق الفوري:</p>
        <input id="home-topic" class="hero-input" type="text" placeholder="مثال: اجتنبوا السبع الموبقات، الطاقة الشمسية..." />
        <div class="btn-row" style="margin-bottom:8px;">
          <button class="btn btn-gold btn-sm" type="button" onclick="App.quickLaunchStudio()">${ICONS.spark} الاستوديو 3D</button>
          <button class="btn btn-primary btn-sm" type="button" onclick="App.quickLaunchExam()">${ICONS.exam} اختبار 3 مستويات</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-outline btn-xs" type="button" onclick="App.loadDemoPosterSample()">تجربة السبع الموبقات (7 بطاقات)</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.openDemoAwardStudio()">شهادات هارفارد 2027</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-v" id="kpi-exams">0</div><div class="kpi-l">الاختبارات</div></div>
        <div class="kpi-box"><div class="kpi-v" id="kpi-subs">0</div><div class="kpi-l">أوراق الطلاب</div></div>
        <div class="kpi-box"><div class="kpi-v" id="kpi-avg">0%</div><div class="kpi-l">متوسط التحصيل</div></div>
        <div class="kpi-box"><div class="kpi-v" id="kpi-top">0</div><div class="kpi-l">المتفوقون 85%+</div></div>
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
        <summary><span>أدوات التحكيم والتشخيص السحابي</span><span class="badge b-accent">v3.0 Modular</span></summary>
        <div class="drawer-body">
          <div class="btn-row">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.toggleJudgeDemoMode()">وضع التحكيم التجريبي</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.openDiagnosticsModal()">فحص الصحة والـ Latency</button>
          </div>
        </div>
      </details>
    </section>

    <!-- 2. الاستوديو البصري 3.0 -->
    <section id="page-studio" class="page">
      <div class="seg c2">
        <button id="st-mode-create" class="seg-btn active" type="button" onclick="App.setStudioArea('create')">${ICONS.studio} مساحة الإبداع</button>
        <button id="st-mode-gallery" class="seg-btn" type="button" onclick="App.setStudioArea('gallery')">مشاريعي (<span id="gal-count">0</span>)</button>
      </div>

      <div id="studio-area-gallery" class="hidden">
        <div class="card"><div class="card-hd"><h3 class="card-ttl">معرض أعمالك (IndexedDB)</h3></div><div id="gallery-list" class="gallery-grid"></div></div>
      </div>

      <div id="studio-area-create">
        <div id="studio-alert" class="alert hidden"></div>
        <div class="stepper">
          <button id="st-s1-btn" class="step-btn active" type="button" onclick="App.setStudioStep(1)"><span class="step-n">1</span><span class="step-l">الفكرة</span></button>
          <button id="st-s2-btn" class="step-btn" type="button" onclick="App.setStudioStep(2)"><span class="step-n">2</span><span class="step-l">الإخراج 3D</span></button>
          <button id="st-s3-btn" class="step-btn" type="button" onclick="App.setStudioStep(3)"><span class="step-n">3</span><span class="step-l">المسرح</span></button>
        </div>

        <div id="studio-step-1" class="card">
          <div class="card-hd">
            <h3 class="card-ttl">${ICONS.edit} موضوع البوستر والإنفوغرافيك</h3>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.loadDemoPosterSample()">مثال السبع الموبقات</button>
          </div>
          <div class="field"><label for="st-title">عنوان الدرس *</label><input id="st-title" class="input" type="text" placeholder="مثال: اجتنبوا السبع الموبقات" /></div>
          <div class="field"><label for="st-subject">المادة</label><input id="st-subject" class="input" type="text" placeholder="التربية الإسلامية" /></div>
          <div class="field"><label for="st-text">النص / النقاط (يدعم حتى 10 عناصر دون حذف)</label><textarea id="st-text" class="textarea" style="min-height:118px;"></textarea></div>
          <div class="seg c2" style="margin-bottom:10px;">
            <button id="st-out-single" class="seg-btn active" type="button" onclick="App.setStudioOutMode('single')">بوستر شامل 4K</button>
            <button id="st-out-carousel" class="seg-btn" type="button" onclick="App.setStudioOutMode('carousel')">سلسلة شرائح ذكية</button>
          </div>
          <button class="btn btn-primary btn-block" type="button" onclick="App.setStudioStep(2)">التالي: اختيار البنية الإبداعية والمخرج الفني</button>
        </div>

        <div id="studio-step-2" class="hidden">
          <div class="card">
            <div class="card-hd"><h3 class="card-ttl">${ICONS.palette} 8 معماريات إنفوغرافيك حقيقية</h3><span class="badge b-accent">1–10 عناصر</span></div>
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
        </div>

        <div id="studio-step-3" class="hidden split-pane">
          <div class="card">
            <div class="card-hd" style="margin-bottom:8px;">
              <h3 class="card-ttl">${ICONS.studio} المعاينة التفاعلية (<span id="st-counter">1 من 1</span>)</h3>
              <div style="display:flex;gap:5px;">
                <button id="btn-undo" class="icon-btn" style="width:32px;height:32px;" type="button" onclick="App.studioUndo()" title="تراجع">${ICONS.undo}</button>
                <button id="btn-redo" class="icon-btn" style="width:32px;height:32px;" type="button" onclick="App.studioRedo()" title="إعادة">${ICONS.redo}</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="App.resetSlideOffsets()">توسيط</button>
              </div>
            </div>
            <div id="st-pager" class="pager-row hidden">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.stepPosterSlide(-1)">السابقة</button>
              <span id="st-pager-lbl" class="muted">شريحة 1</span>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.stepPosterSlide(1)">التالية</button>
            </div>
            <div id="st-dots" class="dots-bar hidden"></div>
            <div id="st-stage-wrap" class="stage-wrap" title="اسحب بالإصبع لضبط موضع التكوين"><img id="st-preview-img" alt="معاينة التصميم" /></div>
            <div class="btn-row" style="margin-bottom:8px;">
              <button class="btn btn-primary btn-sm" type="button" onclick="App.sharePosterPdf(false)">مشاركة PDF (0% ضغط)</button>
              <button class="btn btn-success btn-sm" type="button" onclick="App.sharePosterPng()">مشاركة صورة 4K</button>
            </div>
            <div class="stage-dock">
              <button id="dock-edit" class="dock-tool" type="button" onclick="App.toggleStudioDrawer('edit')">${ICONS.edit}<span>النصوص</span></button>
              <button id="dock-style" class="dock-tool" type="button" onclick="App.toggleStudioDrawer('style')">${ICONS.palette}<span>المقاس و3D</span></button>
              <button class="dock-tool" type="button" onclick="App.saveProjectToGallery()">${ICONS.spark}<span>حفظ</span></button>
            </div>
            <div class="btn-row">
              <button class="btn btn-outline btn-xs" type="button" onclick="App.exportStudioFlashcards()">تصدير بطاقات استذكار</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="App.downloadPosterPng()">حفظ PNG</button>
              <button id="st-multi-row" class="btn btn-outline btn-xs hidden" type="button" onclick="App.downloadPosterZip()">ZIP كل الشرائح</button>
            </div>
          </div>

          <div>
            <div id="st-drawer-director" class="card hidden">
              <div class="card-hd"><h3 class="card-ttl">وكيل المخرج الفني السينمائي</h3></div>
              <div id="st-director-box"></div>
            </div>
            <div id="st-drawer-edit" class="card hidden">
              <div class="card-hd"><h3 class="card-ttl">تحرير النصوص والبطاقات</h3></div>
              <div class="grid-2">
                <div class="field"><label for="pe-tag">الوسم</label><input id="pe-tag" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
                <div class="field"><label for="pe-stat">العدد</label><input id="pe-stat" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
              </div>
              <div class="field"><label for="pe-heading">العنوان</label><input id="pe-heading" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
              <div class="field"><label for="pe-subtitle">التمهيد</label><input id="pe-subtitle" class="input" type="text" oninput="App.onSlideFieldInput()" /></div>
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
                <div class="field"><label for="st-arch-sel">معمارية الرسم</label><select id="st-arch-sel" class="select" onchange="App.onSelectArchDropdown()"><option value="cobalt_2027">كوبالت نيون 2027</option><option value="editorial_bento">مجلة Bento</option><option value="mindmap_radial">خريطة ذهنية شعاعية</option><option value="comparison_pro">مقارنة ثنائية</option><option value="pyramid_hierarchy">هرم تدريجي</option><option value="prism_pillars">منشور ضوئي 3D</option><option value="harvard_folio">مرجع عاجي هارفارد</option><option value="timeline_arc">مسار زمني</option></select></div>
                <div class="field"><label for="st-scrim">تعتيم الخلفية</label><select id="st-scrim" class="select" onchange="App.scheduleStudioRender()"><option value="0.55">خفيف 55%</option><option value="0.7" selected>متوازن 70%</option><option value="0.85">عميق 85%</option></select></div>
              </div>
              <input id="st-bg-picker" type="file" accept="image/*" class="hidden" />
              <div class="btn-row">
                <button class="btn btn-gold btn-xs" type="button" onclick="App.applyDirectAI3DBackdrop()">توليد 3D بالذكاء</button>
                <button class="btn btn-outline btn-xs" type="button" onclick="document.getElementById('st-bg-picker').click()">صورة من الهاتف</button>
                <button class="btn btn-danger btn-xs" type="button" onclick="App.clearStudioBgImage()">إزالة الخلفية</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. الاختبارات (Strict Grounding + All 16 Restored Settings + Media/Voice + Printable A4!) -->
    <section id="page-exams" class="page">
      <div class="seg c3">
        <button id="ex-tab-create" class="seg-btn active" type="button" onclick="App.setExamsView('create')">صانع جديد</button>
        <button id="ex-tab-bank" class="seg-btn" type="button" onclick="App.setExamsView('bank')">المنشورة (<span id="bank-cnt">0</span>)</button>
        <button id="ex-tab-qbank" class="seg-btn" type="button" onclick="App.setExamsView('qbank')">البنك (<span id="qb-cnt">0</span>)</button>
      </div>

      <div id="ex-view-create">
        <div id="ex-alert" class="alert hidden"></div>
        <div class="stepper">
          <button id="ex-s1-btn" class="step-btn active" type="button" onclick="App.setExamStep(1)"><span class="step-n">1</span><span class="step-l">المصدر</span></button>
          <button id="ex-s2-btn" class="step-btn" type="button" onclick="App.setExamStep(2)"><span class="step-n">2</span><span class="step-l">الأسئلة (<span id="draft-cnt">0</span>)</span></button>
          <button id="ex-s3-btn" class="step-btn" type="button" onclick="App.setExamStep(3)"><span class="step-n">3</span><span class="step-l">النزاهة والنشر</span></button>
        </div>

        <div id="ex-step-1" class="card">
          <input id="ex-file" type="file" accept="image/*,application/pdf" multiple class="hidden" />
          <div class="upload-box" onclick="document.getElementById('ex-file').click()">
            <div style="font-weight:900;font-size:0.9rem;">أرفق صور صفحات الدرس أو ملف PDF</div>
            <div class="muted">استخراج كامل بدقة 8192 توكن (إصلاح بتر السطرين) + التزام صارم بصلب الدرس</div>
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
            <div><span class="t-lbl">توليد 3 مستويات عمرية متدرجة دون تكرار</span><span class="t-sub">براعم (5–8) • أشبال (9–11) • فرسان (12+)</span></div>
            <label class="switch"><input id="ex-multi" type="checkbox" checked onchange="App.onToggleMultiLevel()" /><span class="slider"></span></label>
          </div>

          <div class="grid-2">
            <div class="field"><label for="ex-qcount">أسئلة لكل مستوى</label><select id="ex-qcount" class="select"><option value="5">5</option><option value="6">6</option><option value="8" selected>8</option><option value="10">10</option></select></div>
            <div class="field"><label for="ex-qtypes">أنماط الأسئلة</label><select id="ex-qtypes" class="select"><option value="mixed" selected>متنوع (mcq + tf)</option><option value="mcq">اختيار من متعدد</option><option value="tf">صح أو خطأ</option><option value="full">شامل (+ إجابة قصيرة)</option><option value="interactive">تفاعلي (+ ترتيب ومطابقة)</option></select></div>
          </div>
          <button class="btn btn-gold btn-block" type="button" onclick="App.generateExamQuestions()">${ICONS.spark} توليد أسئلة في صلب الدرس بـ Gemini</button>
        </div>

        <div id="ex-step-2" class="card hidden">
          <div class="card-hd">
            <h3 class="card-ttl">مراجعة الأسئلة (<span id="draft-pts">0</span> درجة)</h3>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.exportPaperExam()">طباعة A4 (أ + ب + الحل)</button>
          </div>
          <div id="ex-lv-tabs" class="lv-tabs">
            <button type="button" class="lv-btn active" data-lv="L1" onclick="App.switchExamLevel('L1')">براعم 5–8<br><span id="cnt-L1">0</span></button>
            <button type="button" class="lv-btn" data-lv="L2" onclick="App.switchExamLevel('L2')">أشبال 9–11<br><span id="cnt-L2">0</span></button>
            <button type="button" class="lv-btn" data-lv="L3" onclick="App.switchExamLevel('L3')">فرسان 12+<br><span id="cnt-L3">0</span></button>
          </div>
          <div class="btn-row" style="margin-bottom:10px;">
            <button class="btn btn-outline btn-xs" type="button" onclick="App.addManualQuestion()">+ سؤال يدوي</button>
            <button class="btn btn-outline btn-xs" type="button" onclick="App.runQualityAudit()">فحص التشكيل والصعوبة</button>
          </div>
          <div id="ex-q-list"></div>
          <div class="btn-row" style="margin-top:12px;">
            <button class="btn btn-outline btn-sm" type="button" onclick="App.setExamStep(1)">رجوع</button>
            <button class="btn btn-primary btn-sm" type="button" onclick="App.setExamStep(3)">التالي: النزاهة والنشر</button>
          </div>
        </div>

        <div id="ex-step-3" class="card hidden">
          <div class="card-hd"><h3 class="card-ttl">النزاهة والضبط الكامل (تشمل الـ 16 ميزة المستعادة)</h3></div>
          <div class="grid-2">
            <div class="field"><label for="ex-duration">المدة (دقيقة)</label><input id="ex-duration" class="input" type="number" value="15" min="1" max="180" /></div>
            <div class="field"><label for="ac-max-dev">طلاب لكل هاتف</label><select id="ac-max-dev" class="select"><option value="1">1</option><option value="3">3</option><option value="10" selected>10</option><option value="0">غير محدود</option></select></div>
          </div>
          <div class="grid-2">
            <div class="field"><label for="ac-draw-count">سحب عشوائي (0 = الكل)</label><input id="ac-draw-count" class="input" type="number" value="0" min="0" /></div>
            <div class="field"><label for="ac-reject-over">رفض التأخير (دقيقة، 0=لا)</label><input id="ac-reject-over" class="input" type="number" value="0" min="0" /></div>
          </div>
          <div class="toggle-row"><div><span class="t-lbl">سؤال تهيئة تجريبي غير محسوب للأطفال</span></div><label class="switch"><input id="ac-warmup" type="checkbox" /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">طلب الشعبة/الصف من الطالب</span></div><label class="switch"><input id="ac-ask-sec" type="checkbox" /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">رصد التخمين السريع (أقل من 3 ثوانٍ/سؤال)</span></div><label class="switch"><input id="ac-fast-guess" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">زر استماع منفرد لكل خيار + تظليل المقروء + تبطيء للبراعم</span></div><label class="switch"><input id="ac-kids-audio" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار النتيجة للطالب فور التسليم</span></div><label class="switch"><input id="ac-show-score" type="checkbox" checked /><span class="slider"></span></label></div>
          <div class="toggle-row"><div><span class="t-lbl">إظهار مراجعة الإجابات والشرح بعد التسليم</span></div><label class="switch"><input id="ac-feedback" type="checkbox" /><span class="slider"></span></label></div>
          <div class="grid-2" style="margin-top:8px;">
            <div class="field"><label for="ac-pin">رمز الحصة PIN</label><input id="ac-pin" class="input ltr" type="text" maxlength="6" /></div>
            <div class="field"><label for="ac-maxwarn">الحد الأقصى للخروج</label><select id="ac-maxwarn" class="select"><option value="1">1</option><option value="2" selected>2</option><option value="3">3</option><option value="0">رصد فقط</option></select></div>
          </div>
          <button class="btn btn-success btn-block" type="button" onclick="App.publishExam()">اعتماد ونشر الاختبار وتوليد الرابط والـ QR</button>
        </div>
      </div>

      <div id="ex-view-bank" class="hidden"><div id="bank-list"></div></div>
      <div id="ex-view-qbank" class="hidden"><div id="qb-list"></div></div>
    </section>

    <!-- 4. النتائج والقياس السيكومتري -->
    <section id="page-results" class="page">
      <div class="seg c3">
        <button id="res-t-papers" class="seg-btn active" type="button" onclick="App.setResultsView('papers')">الأوراق</button>
        <button id="res-t-analytics" class="seg-btn" type="button" onclick="App.setResultsView('analytics')">السيكومتري</button>
        <button id="res-t-classes" class="seg-btn" type="button" onclick="App.setResultsView('classes')">الصفوف</button>
      </div>
      <div id="res-view-papers"><div id="res-list"></div></div>
      <div id="res-view-analytics" class="hidden">
        <div class="card">
          <div class="card-hd"><h3 class="card-ttl">التحليل السيكومتري المتقدم (Difficulty p + Discrimination D)</h3></div>
          <div id="psycho-alerts"></div>
          <div id="psycho-table"></div>
        </div>
      </div>
      <div id="res-view-classes" class="hidden"><div id="cls-body" class="card"></div></div>
    </section>

    <!-- 5. الإعدادات والتوقيع الخطي والهوية -->
    <section id="page-settings" class="page">
      <div class="card">
        <div class="card-hd"><h3 class="card-ttl">الذكاء الاصطناعي والسحابة المشفّرة</h3></div>
        <div id="ai-diag" class="alert hidden"></div>
        <div class="field"><label for="set-gemini-key">مفتاح Google Gemini API</label><input id="set-gemini-key" class="input ltr" type="password" placeholder="AIzaSy..." /></div>
        <div class="toggle-row" style="margin-bottom:8px;">
          <div><span class="t-lbl">استخدام مفتاح Gemini المحفوظ في الخادم (PropertiesService)</span><span class="t-sub">لا يرسل المفتاح من الهاتف أصلاً — أعلى معيار أمان</span></div>
          <label class="switch"><input id="set-use-srv-key" type="checkbox" /><span class="slider"></span></label>
        </div>
        <div class="grid-2">
          <div class="field"><label for="set-school">اسم المدرسة</label><input id="set-school" class="input" type="text" /></div>
          <div class="field"><label for="set-sign">توقيع المعلم</label><input id="set-sign" class="input" type="text" /></div>
        </div>
        <div class="field"><label for="set-admin-key">كلمة مرور المعلم السرية</label><input id="set-admin-key" class="input ltr" type="password" /></div>
        <div class="field"><label for="set-style-notes">ذاكرة أسلوب المعلم في صياغة الأسئلة</label><textarea id="set-style-notes" class="textarea" style="min-height:56px;" placeholder="مثال: ركّز على الاستدلال بالآيات وتجنب الحشو..."></textarea></div>
        <div class="btn-row">
          <button class="btn btn-primary btn-sm" type="button" onclick="App.saveSettings()">حفظ الإعدادات</button>
          <button class="btn btn-gold btn-sm" type="button" onclick="App.testGeminiKey()">فحص Gemini</button>
        </div>
      </div>

      <div class="card">
        <div class="card-hd"><h3 class="card-ttl">لوحة توقيع المعلم الخطّي الحقيقي (تُطبع على الشهادات والبوستات)</h3></div>
        <div class="sig-pad-wrap"><canvas id="sig-canvas" width="520" height="140"></canvas></div>
        <div class="btn-row">
          <button class="btn btn-success btn-xs" type="button" onclick="App.saveSignaturePad()">اعتماد التوقيع</button>
          <button class="btn btn-outline btn-xs" type="button" onclick="App.clearSignaturePad()">مسح اللوح</button>
          <button class="btn btn-danger btn-xs" type="button" onclick="App.clearSavedSignature()">حذف التوقيع المحفوظ</button>
        </div>
      </div>

      <div class="card">
        <div class="card-hd"><h3 class="card-ttl">السمات المعمارية (2027) والأمان</h3></div>
        <div id="theme-grid" class="theme-grid" style="margin-bottom:12px;"></div>
        <div class="field"><label for="set-pin">رمز قفل التطبيق PIN (SHA-256)</label><input id="set-pin" class="input ltr" type="password" inputmode="numeric" maxlength="8" placeholder="اتركه فارغاً لإبقائه بلا قفل" /></div>
        <div class="btn-row">
          <button class="btn btn-primary btn-xs" type="button" onclick="App.saveSettings()">حفظ القفل</button>
          <button class="btn btn-danger btn-xs" type="button" onclick="App.disableAppPin()">إلغاء القفل</button>
        </div>
      </div>
    </section>
  </main>

  <nav class="bottom-dock">
    <button class="dock-btn active" data-tab="home" onclick="App.goTab('home')">${ICONS.home}<span>الرئيسية</span></button>
    <button class="dock-btn studio-hl" data-tab="studio" onclick="App.goTab('studio')">${ICONS.studio}<span>الاستوديو</span></button>
    <button class="dock-btn" data-tab="exams" onclick="App.goTab('exams')">${ICONS.exam}<span>الاختبارات</span></button>
    <button class="dock-btn" data-tab="results" onclick="App.goTab('results')">${ICONS.award}<span>النتائج</span></button>
  </nav>

  <!-- نافذة بطاقات التكريم 2027 -->
  <div id="modal-award" class="modal-bg hidden">
    <div class="modal-sheet">
      <div class="card-hd"><h3 class="card-ttl" id="aw-title">بطاقة التكريم 2027</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-award')">إغلاق</button></div>
      <div id="aw-arch-strip" class="h-strip"></div>
      <div class="grid-2" style="margin-bottom:8px;">
        <select id="aw-ratio" class="select" onchange="App.renderAwardNow()"><option value="1:1" selected>1:1 مربع</option><option value="4:5">4:5 عمودي</option></select>
        <input id="aw-note" class="input" type="text" placeholder="عبارة خاصة للطالب..." oninput="App.renderAwardNow()" />
      </div>
      <div class="toggle-row" style="margin-bottom:8px;"><div><span class="t-lbl">إخفاء الرقم وإظهار التقدير فقط (مناسب للبراعم)</span></div><label class="switch"><input id="aw-hide-score" type="checkbox" onchange="App.toggleAwardHideScore()" /><span class="slider"></span></label></div>
      <div class="stage-wrap"><img id="aw-img" alt="معاينة الشهادة" /></div>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" type="button" onclick="App.shareAwardPdf()">مشاركة PDF</button>
        <button class="btn btn-success btn-sm" type="button" onclick="App.shareAwardPng()">مشاركة PNG</button>
      </div>
    </div>
  </div>

  <!-- نافذة عامة مرنة (البحث الشامل / التشخيص / QR) -->
  <div id="modal-sheet" class="modal-bg hidden">
    <div class="modal-sheet">
      <div class="card-hd"><h3 class="card-ttl" id="ms-title">التفاصيل</h3><button class="btn btn-outline btn-xs" type="button" onclick="App.closeModal('modal-sheet')">إغلاق</button></div>
      <div id="ms-body"></div>
    </div>
  </div>

  <div id="busy" class="busy-bg hidden"><div class="busy-card"><div class="spinner"></div><p id="busy-msg" style="margin:0;font-weight:800;font-size:0.88rem;">جارٍ التنفيذ...</p></div></div>
  <div id="toast" class="toast"></div>
`;
}
