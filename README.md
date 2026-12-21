# مدرسة التوحيد — Tawhid OS 2027 (v61.0)

منظومة تعليمية متكاملة للمعلم والطالب تعمل كتطبيق أندرويد (Capacitor APK) وبوابة ويب للطلاب (GitHub Pages) مع خادم سحابي على Google Apps Script وGoogle Sheets.

## المتطلبات التقنية
- Node.js 22+
- Java 17 (لبناء حزمة أندرويد APK عبر Capacitor/Gradle)
- حساب Google Sheets + Apps Script للنشر السحابي

## الأوامر الأساسية
- `npm run typecheck` — فحص TypeScript الصارم (`tsc --noEmit`)
- `npm run build` — بناء حزمة الإنتاج داخل `www/`
- `npm test` — تشغيل اختبارات الوحدة الـ 18 وفحص بوابة الطالب والخادم السحابي
- `npm run test:e2e` — تشغيل اختبارات المتصفح الحقيقي Playwright

## تحديث الخادم السحابي (Google Apps Script)
1. انسخ محتوى `backend/Code_v300_2027.gs` إلى `Code.gs` في مشروع Apps Script.
2. ضع كلمة المرور السرية في `CONFIG.ADMIN_KEY` أو عبر دالة `setSecureAdminKey`.
3. احفظ ثم اختر: **Deploy → Manage deployments → Edit (✏️) → Version: New version → Deploy**.
