# Tawhid OS 2027 — الإصدار v76.0 (ULTIMATE LEVEL 4: النضج الهندسي الكامل)

- **التوافق للتحديث المباشر:** `appId: "com.tawhid.exams"` ثابت بالكامل دون الحاجة لحذف النسخة السابقة.
- **أمن السجلات (PART 5):** تنقيح تلقائي (`sanitizeDiagnosticText`) لمفاتيح Gemini API و`adminKey` ورموز Bearer قبل حفظ أي سجل خطأ.
- **حماية الإغلاق المفاجئ (PART 2):** تفريغ فوري لمسودتي الاختبار والبطاقات عند `pagehide` و`visibilitychange`.
- **فحص سلامة البيانات والتشغيل الذاتي (PART 3 & 11):** وحدة `integrity-health.ts` غير المدمّرة ونافذة «🩺 فحص سلامة البيانات والتخزين المحلي».
- **العمل دون إنترنت أولاً (PILLAR 4):** `public/sw.js` + `public/manifest.json` + `offline-manager.ts` + شريط حالة غير مزعج وحماية تعارض المزامنة في `syncAll`.
- **خزنة النسخ الاحتياطي الموثّقة (PILLAR 5 & PART 4):** `backup-vault.ts` ببصمة سلامة `integrityHash` و3 أوضاع تصدير و5 نقاط أمان تلقائية ونقطة استرداد إلزامية قبل أي استعادة.
- **ذكاء الإنترنت الحي (PILLAR 3 & PART 8):** `web-research.ts` عبر أداة `google_search` الرسمية بمصادر موثّقة وتحويل مباشر إلى بطاقة تعليمية.
- **6 أيقونات خارجية 3D متميزة:** مثبّتة في `assets/icon-512.png` و`assets/icon-1024.png` و`assets/launcher-icons/`.
