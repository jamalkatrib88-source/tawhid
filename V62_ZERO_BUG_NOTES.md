# Tawhid OS 2027 — الإصدار v62.0 (إغلاق أخطاء الفحص الجنائي العميق لـ v61.0)

1. **إصلاح اختفاء إشعارات التطبيق خلف شاشة القفل والسبورة (`src/styles/components.css`):**
   - رفع `z-index` للفئة `.toast` من `140` إلى `280` لتظهر دائماً فوق شاشة قفل PIN (`200`) والسبورة الصفية (`240`).
2. **إصلاح ثغرة الكاش القديم وآخر الحلقات في الخادم السحابي (`backend/Code_v300_2027.gs` v62.0.0):**
   - دالة `invalidateExamsListCache_()` موحّدة تُستدعى في جميع عمليات تعديل الاختبارات الخمس (Create/Update/Toggle/Delete/EnableFeedbackAll).
   - توحيد `handleCreateExam_` لاستخدام `saveExamContentWithDriveFallback_`، وتحويل آخر حلقات `deleteRow`/`setValue` في `handleDeleteResult_` و`handleSyncTeacherMeta_` و`handleImportOfflineSubmission_` إلى عمليات دفعية `setValues()`، وتقليم `auditSheet` تلقائياً لآخر 1,000 سجل، ودعم الأرقام العربية الهندية (`٠-٩`) في رمز الحصة PIN.
3. **تفعيل الكود المستورد فعلياً وحماية الذكاء والبطارية:**
   - تفعيل `acquireScreenWakeLock()` و`releaseScreenWakeLock()` فعلياً أثناء توليد الاختبار بالذكاء وأثناء عرض السبورة الصفية.
   - تفعيل `recordAppError()` وحفظ قائمة حظر النماذج المعطلة 404 (`tawhid_dead_models_v1`) بشكل دائم لـ 24 ساعة في `gemini-engine.ts`.
   - استبدال `document.execCommand('insertText')` الملغاة بـ Selection/Range API الحديث في `optical-dom-engine.ts`، وتحرير سياق WebGL عبر `WEBGL_lose_context` في `safe-capture.ts`.
   - تحسين `installKeyboardViewportGuard()` ليتحقق من التركيز الفعلي داخل حقل إدخال منعاً لإخفاء الشريط خطأً في وضع تقسيم الشاشة.
   - توسيع تطبيع الأسماء المركّبة العربية (نور الدين، صلاح الدين، زين العابدين، سيف الإسلام) في `student-directory.ts`.
4. **ترقية بوابة الطالب والأمان (`docs/index.html` و`docs/sw.js` v62):**
   - مهلة 6 ثوانٍ لفحص إصدار المعاينة، وتطبيع أرقام PIN العربية الهندية، والتمرير الفوري لأعلى الدرجة والأخطاء عند عرض النتيجة، ودعم `SKIP_WAITING` لتحديث فوري للبوابة، وتعزيز CSP بـ `base-uri 'self'; object-src 'none'`.
