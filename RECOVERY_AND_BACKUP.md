# RECOVERY & BACKUP GUIDE — AL-MIZAN V66.0

## 1. Local & Portable Backups (SHA-256 Verified)
- Go to **الإعدادات ← السحابة والفحص ← النسخ الاحتياطي المحصّن**.
- Choose scope: `full` (data + settings), `personal` (library, notes, quotes, progress), or `settings` (theme/preferences without API keys).
- Optional `AES-GCM 256` password encryption protects exported JSON files at rest.
- Before restoring any file, the app recomputes `SHA-256`, validates every record, previews exact counts, and creates a local safety checkpoint first.

## 2. Local Auto-Checkpoints & Disaster Recovery
- Up to 6 rolling checkpoints are kept locally in `IndexedDB` (`daily` / `weekly` / manual).
- If an accidental deletion occurs, tap **تراجع ↩** immediately on the toast or restore from **سجل نقاط الاستعادة المحلية**.
- If the app hits a boot error, **إعادة تشغيل آمنة** resets visual prefs only while preserving `cloudUrl`, `personalNotes`, `readIds`, and `progressMap`.

## 3. Cloud Sync & In-Place Android APK Updates
- Cloud Sync uses the same Google Apps Script URL (`Mizan_Accounting_Sync/mizan_v45_backup.json`). Use **مزامنة ذكية كاشفة للتعارضات** for safe two-way merging without overwriting notes.
- Android in-place updates require matching `appId` (`com.jamal.mizanaccounting`), persistent keystore `signing/mizan-debug.keystore` (`SHA-256: 29:54:31:07...`), and strictly increasing `versionCode` (`66000+`).
