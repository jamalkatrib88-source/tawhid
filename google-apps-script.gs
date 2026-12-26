/**
 * سكريبت مزامنة سحابة غوغل (Google Drive) لتطبيق الميزان الذهبي V45.0
 * انسخ هذا الكود في script.google.com ثم انشره كـ Web App (Anyone) والصق الرابط داخل التطبيق.
 */
const ALLOWED_EMAIL = 'jamalkatrib88@gmail.com';
const FOLDER_NAME = 'Mizan_Accounting_Sync';
const FILE_NAME = 'mizan_v45_backup.json';

function getSyncFolder() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    if (String(req.email || '').trim().toLowerCase() !== ALLOWED_EMAIL.toLowerCase()) {
      return jsonOut({ ok: false, error: 'البريد غير مصرح له' });
    }
    const folder = getSyncFolder();
    const action = req.action || 'ping';

    if (action === 'ping') {
      return jsonOut({ ok: true, message: 'متصل بنجاح بحساب غوغل ✓' });
    }
    if (action === 'push') {
      const payloadStr = JSON.stringify(req.payload || {}, null, 2);
      const files = folder.getFilesByName(FILE_NAME);
      if (files.hasNext()) {
        const f = files.next();
        // حفظ نسخة احتياطية سابقة تلقائياً
        folder.createFile('mizan_prev_backup.json', f.getBlob().getDataAsString(), MimeType.PLAIN_TEXT);
        f.setContent(payloadStr);
      } else {
        folder.createFile(FILE_NAME, payloadStr, MimeType.PLAIN_TEXT);
      }
      return jsonOut({ ok: true, updatedAt: new Date().toISOString() });
    }
    if (action === 'pull') {
      const files = folder.getFilesByName(FILE_NAME);
      if (!files.hasNext()) return jsonOut({ ok: true, payload: null });
      const raw = files.next().getBlob().getDataAsString();
      return jsonOut({ ok: true, payload: JSON.parse(raw) });
    }
    return jsonOut({ ok: false, error: 'إجراء غير معروف' });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doGet() {
  return jsonOut({ ok: true, app: 'Mizan Accounting V45.0 Sync' });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
