# Tawhid OS 2027 — الإصدار v61.0 (إغلاق الأخطاء الحرجة من التدقيق الجنائي)

1. **إصلاحات الخادم السحابي (`backend/Code_v300_2027.gs` v61.0.0):**
   - دعم تفريغ الاختبارات الضخمة إلى Google Drive (`DRIVE_JSON:`) داخل `handleUpdateExam_` (يغلق خطأ `CELL_LIMIT`).
   - استبدال اسم النموذج الوهمي `'gemini-4-neon'` بـ `'gemini-2.5-flash'`.
   - تحويل `handleListExams_` إلى قراءة خفيفة مخزّنة مؤقتاً (`CacheService` 60 ثانية) بدل سحب كامل جدول النتائج.
   - تحويل `handleBulkRegradeExam_` و`handleRegradeResult_` و`handleDeleteExam_` و`handleClearSessions_` و`handleCleanupExpiredSessions_` إلى عمليات دفعية سريعة `setValues()` بدون حلقات `deleteRow()` أو `setValue()`.
   - توحيد التسامح الإملائي (`isArabicShortAnswerMatch_`) في تصحيح الإنقاذ الميداني `handleImportOfflineSubmission_`.
2. **ترقية بوابة الطالب (`docs/index.html` & `docs/sw.js` v61):**
   - مصافحة إصدار حية في وضع معاينة المعلم تنبّه فوراً باللون الأحمر إذا كان الخادم السحابي أقدم من v60.
   - إظهار سبب الخطأ الحقيقي عند فشل التصحيح الحي `dryRun` بدلاً من الرسالة الثابتة.
   - شريط إشعار فوري عند توفر تحديث جديد في Service Worker مع زر «تحديث الآن».
   - استبدال `innerHTML` في شريط تنبيه الأخطاء بـ `createElement`/`textContent`.
3. **إصلاحات التطبيق والواجهة والرسوم:**
   - إخفاء الشريط السفلي `.bottom-dock` تلقائياً عند فتح لوحة مفاتيح أندرويد (`visualViewport`).
   - تفريد معرّفات تدرجات SVG الـ 17 في `disney-adobe-art.ts` لمنع تعارض الألوان عند الطباعة الجماعية.
   - حظر مؤقت (24 ساعة) لنماذج Gemini التي تعيد HTTP 404 في `gemini-engine.ts`.
   - تفريغ تلقائي لطابور العمليات المعلّقة (`offlineQueue`) فور عودة الإنترنت + دعم `WakeLock`.
   - إصلاح الأزرار الـ 4 المفقودة `type="button"` وإضافة `aria-label` لجميع أزرار الأيقونات وتوثيق `README.md`.
