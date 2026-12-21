# Tawhid OS 2027 — الإصدار v64.0 (قفزة العرض 60fps وثبات الذاكرة وعدم الانهيار)

1. **إغلاق تسرب الذاكرة الرسومية VRAM نهائياً (`0` ألواح Canvas متروكة):**
   - تصفير أبعاد جميع ألواح `Canvas` المؤقتة الـ 10 المتبقية (`cv.width = 0; cv.height = 0`) في `parent-report.ts`، `student-directory.ts`، `certificate-engine.ts`، `renderer.ts`، `safe-capture.ts`، و`main.ts`.
   - إضافة قفل تسلسلي `captureMutex` في `safe-capture.ts` لمنع تصادم عمليات التصدير المتزامنة وتضاعف الـ VRAM.
2. **ثبات العرض وسلاسة 60fps على هواتف أندرويد وiPhone (`layout.css`, `components.css`, `optical-certificate.ts`):**
   - تفعيل `min-height: 100dvh` و`overscroll-behavior-y: contain` و`scrollbar-gutter: stable` و`content-visibility: auto` لبطاقات الأسئلة والنتائج (تمرير أسرع 5×).
   - رفع الخطوط المجهرية (`0.62–0.68rem`) إلى `0.74–0.75rem`، وتفعيل `tabular-nums` للأرقام و`text-wrap: balance` للعناوين و`:focus-visible` و`@media print` والوضع الأفقي المضغوط، وإلغاء `transition: all`.
   - ربط `ResizeObserver` مُدار في `mountLiveCertificate` لتتجاوب الشهادات تلقائياً مع تدوير الهاتف، مع تنظيف أي عقدة `sandbox` قديمة.
3. **ثبات التشغيل وعدم التجميد والاسترداد التلقائي (`idb.ts`, `main.ts`):**
   - تعافٍ ذاتي لـ `IndexedDB` عند `InvalidStateError` بعد نوم الهاتف (`resetStaleHandle` وإعادة فتح ومحاولة تلقائية).
   - شاشة **وضع الاسترداد الآمن (Safe-Mode Recovery)** حول `boot()` لمنع الشاشة السوداء عند أي تلف في الكاش المحلي.
   - إدراج استراحة إطار (`requestAnimationFrame`) مع عدّاد حي (`1/25`) في تصدير الشهادات الجماعي لمنع تحذير تجميد أندرويد (ANR).
4. **بوابة الطالب والخادم السحابي (`docs/` v64 و`Code_v300_2027.gs` v64.0.0):**
   - إضافة `env(safe-area-inset-top/bottom)` و`100dvh` و`overscroll-behavior` و`font-size: max(16px, 1rem)` لمنع التكبير القسري في iOS، وترقية مسوّدة الرسم `#scratch-cv` بـ `setPointerCapture` ومنحنيات ناعمة، وإغلاق تسرب مؤقت `state.gaugeTimer`، وتنظيف كاش `sw.js` (`v64`).
   - إضافة مفتاح منع التكرار الذري **`clientSubmitId` (Idempotency Key)** في `handleSubmitExam_`، واستدعاء `SpreadsheetApp.flush()` قبل تحرير القفل، ودعم وضع الصيانة الاختياري `MAINTENANCE_MSG`، ورفع اختبارات الوحدة إلى **26 اختباراً**.
