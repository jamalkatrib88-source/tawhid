# Tawhid OS 2027 — الإصدار v74.0 (ELITE LEVEL 2: إعادة الهندسة والأداء والتجربة الفاخرة)

1. **توافق التحديث التام فوق النسخة السابقة:** الإبقاء الحرفي على `appId: "com.tawhid.exams"` في `capacitor.config.json`.
2. **6 أيقونات خارجية 3D متميزة:** تثبيت `01_royal_gold_3d.png` في `assets/icon-512.png` و`assets/icon-1024.png` مع 5 بدائل جاهزة ومعرض اختيار فوري داخل الإعدادات.
3. **أداء فائق في استوديو البطاقات 100×100:** تفعيل التخزين المؤقت (`Memoization` + `DocumentFragment`) في `renderCardDesignSwatches()` لمنع إعادة بناء 200 زر مع كل تعديل، مما يقلل تخصيصات DOM بنحو ~95%.
4. **سير عمل شخصي أسرع:** مفضلة التوليفات (`⭐ حفظ بالمفضلة` في IndexedDB)، تكرار وترتيب الشرائح (`duplicateCardSlide`, `moveCardSlide`)، تحويل أسئلة الاختبار إلى بطاقات مراجعة بضغطة واحدة (`convertExamToReviewCards`)، وتمرير عنوان الدرس من الرئيسية إلى البطاقات (`quickLaunchCards`).
5. **تغذية بصرية دلالية وإتاحة (Accessibility):** نظام إشعارات `Toast` ملوّن حسب النوع (`ok/err/warn/info`) مع `role="status/alert"` و`aria-live`، وحالات `:focus-visible` و`:disabled`، وإزالة وميض الإقلاع الداكن (Zero-FOUC).
6. **موثوقية الذكاء وسلامة البيانات:** تهدئة ذكية لـ `HTTP 429` مع نماذج عالية الحصة (`gemini-2.5-flash-lite/flash`)، درع تلقائي ضد السجلات القديمة المعطوبة (`isSuspiciousLegacyResult`)، ونسخ احتياطي واستعادة شاملة لمعرض ومفضلة ومسودة البطاقات.
