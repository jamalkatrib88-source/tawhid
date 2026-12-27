/**
 * ============================================================================
 * الخادم السحابي المعتمد لمنصة اختبارات: مدرسة التوحيد
 * إشراف وتوقيع: جمال خالد قطريب
 * الإصدار: 200.0 — Tawhid OS 2027 (الإنقاذ الميداني دون إنترنت + رادار المراقبة الحي + زمن كل سؤال + حماية سقف الخلية) (تنظيف الجلسات المنتهية + حماية سقف الخلية 50K + إحصاءات السحابة الحية + التوقيت الخادمي + الذاكرة المؤقتة)
 * ============================================================================
 */

const CONFIG = {
  SCHOOL_NAME: 'مدرسة التوحيد',
  TEACHER_SIGNATURE: 'جمال خالد قطريب',
  ADMIN_KEY: 'ضع_كلمة_المرور_السرية_هنا', // ⚠️ استبدل هذا النص بكلمة المرور السرية الخاصة بك قبل الحفظ والنشر
  EXAMS_SHEET: 'الاختبارات',
  RESULTS_SHEET: 'النتائج',
  SESSIONS_SHEET: 'الجلسات',
  AUDIT_SHEET: 'سجل_التدقيق',
  MEDIA_FOLDER_NAME: 'Tawhid_Exams_Media',
  VERSION: '67.1.0'
};

/**
 * دالة تفعيل كافة الأذونات (جسر Gemini + مجلد الصوت والصور في Google Drive)
 * تُشغّل مرة واحدة من زر «▶ تشغيل» في Apps Script عند الحاجة
 */
function authorizeAll() {
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models', {
    muteHttpExceptions: true
  });
  let driveOk = false;
  try {
    getMediaFolder_();
    driveOk = true;
  } catch (e) {
    Logger.log('ملاحظة Drive: ' + e);
  }
  Logger.log('تم تفعيل أذونات مدرسة التوحيد v100 APEX. Gemini HTTP=' + res.getResponseCode() + ' | Drive=' + driveOk);
}

function authorizeRelay() {
  authorizeAll();
}

function getSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let examsSheet = ss.getSheetByName(CONFIG.EXAMS_SHEET);
  if (!examsSheet) {
    examsSheet = ss.insertSheet(CONFIG.EXAMS_SHEET);
    examsSheet.setRightToLeft(true);
    const headers = [
      'معرّف الاختبار', 'عنوان الاختبار', 'المادة', 'الصف',
      'المدة (دقيقة)', 'الحالة', 'إعدادات النزاهة', 'بيانات الأسئلة', 'تاريخ الإنشاء'
    ];
    examsSheet.appendRow(headers);
    styleHeader_(examsSheet, headers.length);
  }

  let resultsSheet = ss.getSheetByName(CONFIG.RESULTS_SHEET);
  if (!resultsSheet) {
    resultsSheet = ss.insertSheet(CONFIG.RESULTS_SHEET);
    resultsSheet.setRightToLeft(true);
    const headers = [
      'معرّف التسليم', 'معرّف الاختبار', 'عنوان الاختبار', 'اسم الطالب',
      'الاسم الموحّد', 'الشعبة/المستوى', 'بصمة الجهاز', 'العلامة',
      'العلامة الكاملة', 'النسبة %', 'التقدير', 'تنبيهات الخروج',
      'الزمن (ثانية)', 'تفاصيل الإجابات', 'وقت التسليم'
    ];
    resultsSheet.appendRow(headers);
    styleHeader_(resultsSheet, headers.length);
  }

  let sessionsSheet = ss.getSheetByName(CONFIG.SESSIONS_SHEET);
  if (!sessionsSheet) {
    sessionsSheet = ss.insertSheet(CONFIG.SESSIONS_SHEET);
    sessionsSheet.setRightToLeft(true);
    const headers = [
      'رمز الجلسة', 'معرّف الاختبار', 'الاسم الموحّد', 'بصمة الجهاز',
      'بدء الخادم (ms)', 'انتهاء الخادم (ms)', 'المستوى', 'الحالة', 'وقت البدء', 'بيانات إضافية'
    ];
    sessionsSheet.appendRow(headers);
    styleHeader_(sessionsSheet, headers.length);
  }

  let auditSheet = ss.getSheetByName(CONFIG.AUDIT_SHEET);
  if (!auditSheet) {
    auditSheet = ss.insertSheet(CONFIG.AUDIT_SHEET);
    auditSheet.setRightToLeft(true);
    const headers = ['الوقت', 'العملية', 'الهدف', 'التفاصيل'];
    auditSheet.appendRow(headers);
    styleHeader_(auditSheet, headers.length);
  }

  return { examsSheet, resultsSheet, sessionsSheet, auditSheet };
}

function styleHeader_(sheet, colCount) {
  const range = sheet.getRange(1, 1, 1, colCount);
  range.setBackground('#0F2942')
       .setFontColor('#FFFFFF')
       .setFontWeight('bold')
       .setHorizontalAlignment('center');
  sheet.setFrozenRows(1);
}

/**
 * حماية ضد حقن معادلات إكسل (Formula Injection) والنصوص الخطرة
 */
function sanitizeCell_(val) {
  const s = String(val === undefined || val === null ? '' : val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
  return s;
}

var __AUDIT_ON__ = true;
function logAudit_(action, target, details) {
  if (!__AUDIT_ON__) return;
  try {
    const { auditSheet } = getSheets_();
    const ts = Utilities.formatDate(new Date(), 'Asia/Damascus', 'yyyy-MM-dd HH:mm:ss');
    auditSheet.appendRow([ts, sanitizeCell_(action), sanitizeCell_(target), sanitizeCell_(details)]);
  } catch (_) {}
}

function capReviewJson_(reviewArr) {
  const raw = JSON.stringify(reviewArr || []);
  if (raw.length <= 45000) return raw;
  const slim = (reviewArr || []).map(function (it) {
    return {
      text: String(it.text || '').slice(0, 140),
      isCorrect: !!it.isCorrect,
      studentAnswer: String(it.studentAnswer || '').slice(0, 100),
      correctAnswer: String(it.correctAnswer || '').slice(0, 100),
      pointsEarned: Number(it.pointsEarned) || 0,
      pointsPossible: Number(it.pointsPossible) || 1,
      skill: String(it.skill || '').slice(0, 40)
    };
  });
  return JSON.stringify(slim).slice(0, 48000);
}

function normalizeArabic_(text) {
  return String(text || '')
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function safeJsonParse_(raw, fallback) {
  try {
    if (raw === undefined || raw === null || raw === '') return fallback;
    const parsed = JSON.parse(String(raw));
    return (parsed !== undefined && parsed !== null) ? parsed : fallback;
  } catch (_) {
    return fallback;
  }
}

function resolveMaxStudentsPerDevice_(antiCheat) {
  const ac = antiCheat || {};
  if (ac.maxStudentsPerDevice !== undefined && ac.maxStudentsPerDevice !== null && ac.maxStudentsPerDevice !== '') {
    const n = Number(ac.maxStudentsPerDevice);
    if (!isNaN(n) && n >= 0) return n;
  }
  if (ac.allowSharedDevice === false) return 1;
  return 10;
}

function parseExamContent_(rawJson) {
  let effectiveRaw = String(rawJson || '');
  if (effectiveRaw.indexOf('DRIVE_JSON:') === 0) {
    try {
      const fid = effectiveRaw.replace('DRIVE_JSON:', '').trim();
      effectiveRaw = DriveApp.getFileById(fid).getBlob().getDataAsString('UTF-8');
    } catch (_) { effectiveRaw = '[]'; }
  }
  const parsed = safeJsonParse_(effectiveRaw, []);
  if (parsed && !Array.isArray(parsed) && parsed.multiLevel === true && Array.isArray(parsed.levels)) {
    return { isMultiLevel: true, levels: parsed.levels, questions: [], passage: parsed.passage || '' };
  }
  if (parsed && !Array.isArray(parsed) && Array.isArray(parsed.questions)) {
    return { isMultiLevel: false, levels: [], questions: parsed.questions, passage: parsed.passage || '' };
  }
  return { isMultiLevel: false, levels: [], questions: Array.isArray(parsed) ? parsed : [], passage: '' };
}

function stripQuestionSecrets_(questions, isPracticeMode) {
  return (questions || []).map(function (q, idx) {
    const type = q.type || 'mcq';
    const out = {
      id: String(q.id || (idx + 1)),
      type: type,
      text: q.text || '',
      options: q.options || [],
      points: Number(q.points) || 1,
      bloom: q.bloom || '',
      skill: q.skill || '',
      imageUrl: q.imageUrl || '',
      audioUrl: q.audioUrl || ''
    };
    if (type === 'order') {
      out.items = Array.isArray(q.items) ? q.items.slice() : (Array.isArray(q.options) ? q.options.slice() : []);
    } else if (type === 'match') {
      const pairs = Array.isArray(q.pairs) ? q.pairs : [];
      out.leftItems = pairs.map(function (p) { return p.left || ''; });
      out.rightItems = pairs.map(function (p) { return p.right || ''; });
    }
    // في وضع التدريب الحر فقط (بدون درجات رسمية)، نرسل مفتاح التغذية الراجعة الفورية للطالب
    if (isPracticeMode === true) {
      out.practiceAnswer = {
        correctIndex: Number(q.correctIndex) || 0,
        correctAnswer: String(q.correctAnswer || ''),
        items: Array.isArray(q.items) ? q.items.slice() : [],
        pairs: Array.isArray(q.pairs) ? q.pairs : [],
        explanation: String(q.explanation || '')
      };
    }
    return out;
  });
}

function detectLevelIdFromLabel_(labelText) {
  const s = String(labelText || '');
  if (s.indexOf('المستوى الأول') !== -1 || s.indexOf('L1') !== -1 || s.indexOf('براعم') !== -1) return 'L1';
  if (s.indexOf('المستوى الثاني') !== -1 || s.indexOf('L2') !== -1 || s.indexOf('أشبال') !== -1) return 'L2';
  if (s.indexOf('المستوى الثالث') !== -1 || s.indexOf('L3') !== -1 || s.indexOf('الروّاد') !== -1) return 'L3';
  return '';
}

function generateShortId_(existingIds) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let attempt = 0; attempt < 100; attempt++) {
    id = 'T';
    for (let i = 0; i < 4; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
    if (existingIds.indexOf(id) === -1) return id;
  }
  return 'T' + String(Date.now()).slice(-5);
}

function getGradeLabel_(percentage) {
  if (percentage >= 95) return 'متفوق بامتياز';
  if (percentage >= 85) return 'ممتاز';
  if (percentage >= 75) return 'جيد جداً';
  if (percentage >= 60) return 'جيد';
  if (percentage >= 50) return 'مقبول';
  return 'يحتاج متابعة';
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function invalidateExamsListCache_() {
  try {
    CacheService.getScriptCache().remove('EXAMS_LIST_V61');
  } catch (_) {}
}

function invalidateExamCache_(examId) {
  try {
    const cache = CacheService.getScriptCache();
    if (examId) cache.remove('EXAM_PUB_' + String(examId).trim().toUpperCase());
  } catch (_) {}
  invalidateExamsListCache_();
}

function normalizeDigits_(str) {
  return String(str || '').replace(/[٠-٩]/g, function (d) {
    return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  }).trim();
}

/**
 * التحقق من كلمة مرور المعلم مع حماية ضد التخمين (Rate Limiting: قفل 10 دقائق بعد 5 محاولات خاطئة)
 */
function verifyAdminWithRateLimit_(key) {
  const propKey = (function () { try { return String(PropertiesService.getScriptProperties().getProperty('TAWHID_ADMIN_KEY') || '').trim(); } catch (_) { return ''; } })();
  const configured = propKey || String(CONFIG.ADMIN_KEY || '').trim();
  if (!configured || configured === 'ضع_كلمة_المرور_السرية_هنا') {
    return { ok: false, message: 'لم يتم تعيين كلمة مرور سرية في Code.gs بعد (السطر 13).' };
  }
  const cache = CacheService.getScriptCache();
  const lockKey = 'ADMIN_LOCKOUT_V2';
  const failKey = 'ADMIN_FAILS_V2';

  if (cache.get(lockKey)) {
    return { ok: false, message: 'تم تعليق محاولات الدخول مؤقتاً لمدة 10 دقائق بسبب تكرار كلمة المرور الخاطئة.' };
  }

  if (String(key || '').trim() === configured) {
    try { cache.remove(failKey); } catch (_) {}
    return { ok: true };
  }

  const fails = (Number(cache.get(failKey)) || 0) + 1;
  cache.put(failKey, String(fails), 600);
  if (fails >= 5) {
    cache.put(lockKey, '1', 600);
    logAudit_('SECURITY_LOCKOUT', 'ADMIN', '5 محاولات دخول خاطئة متتالية');
    return { ok: false, message: 'تم قفل الدخول الإداري لمدة 10 دقائق لحماية حسابك بعد 5 محاولات خاطئة.' };
  }
  return { ok: false, message: 'كلمة مرور المعلم غير صحيحة (محاولة ' + fails + ' من 5).' };
}

/**
 * فحص النافذة الزمنية المجدولة للاختبار (فتح وإغلاق تلقائي)
 */
function checkExamSchedule_(antiCheat) {
  const ac = antiCheat || {};
  const now = Date.now();
  if (ac.openAt) {
    const openMs = Date.parse(ac.openAt);
    if (!isNaN(openMs) && now < openMs) {
      return { ok: false, error: 'NOT_OPEN_YET', message: 'لم يبدأ وقت هذا الاختبار بعد. سيفتح تلقائياً في الموعد المحدد (' + ac.openAt.replace('T', ' ') + ').' };
    }
  }
  if (ac.closeAt) {
    const closeMs = Date.parse(ac.closeAt);
    if (!isNaN(closeMs) && now > closeMs) {
      return { ok: false, error: 'EXAM_CLOSED', message: 'انتهى الموعد المحدد لهذا الاختبار وأُغلق تلقائياً.' };
    }
  }
  return { ok: true };
}

function getMediaFolder_() {
  const it = DriveApp.getFoldersByName(CONFIG.MEDIA_FOLDER_NAME);
  let folder = it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.MEDIA_FOLDER_NAME);
  try {
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (_) {}
  return folder;
}


function checkMaintenanceMode_() {
  try {
    const msg = String(PropertiesService.getScriptProperties().getProperty('MAINTENANCE_MSG') || '').trim();
    if (msg) return { ok: false, error: 'MAINTENANCE', message: msg };
  } catch (_) {}
  return { ok: true };
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || 'ping';

    if (action === 'ping') {
      getSheets_();
      return jsonOut_({
        ok: true, school: CONFIG.SCHOOL_NAME, signature: CONFIG.TEACHER_SIGNATURE,
        version: CONFIG.VERSION, relayReady: true, multiLevelReady: true,
        serverTimerReady: true, cacheReady: true, auditReady: true,
        status: 'خادم مدرسة التوحيد Tawhid OS 2027 (v300 Enterprise) يعمل بكفاءة 100%'
      });
    }
    if (action === 'getExam') { const m = checkMaintenanceMode_(); if (!m.ok) return jsonOut_(m); return handleGetExam_(params.id); }
    if (action === 'checkStudent') return handleCheckStudent_(params.id, params.name, params.device, params.pin);
    return jsonOut_({ ok: false, error: 'UNKNOWN_ACTION', message: 'طلب غير معروف.' });
  } catch (err) {
    return jsonOut_({ ok: false, error: 'SERVER_ERROR', message: 'حدث خطأ مؤقت في الخادم، حاول مجدداً.' });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_({ ok: false, error: 'EMPTY_BODY', message: 'لا توجد بيانات مرسلة.' });
    }
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    __AUDIT_ON__ = (payload.auditEnabled !== false);

    if (action === 'startSession') return handleStartSession_(payload);
    if (action === 'submitExam') return handleSubmitExam_(payload);

    const auth = verifyAdminWithRateLimit_(payload.adminKey);
    if (!auth.ok) {
      return jsonOut_({ ok: false, error: 'UNAUTHORIZED', message: auth.message });
    }

    switch (action) {
      case 'verifyAdmin': {
        const sh = getSheets_();
        return jsonOut_({
          ok: true, school: CONFIG.SCHOOL_NAME, signature: CONFIG.TEACHER_SIGNATURE,
          version: CONFIG.VERSION, relayReady: true, multiLevelReady: true,
          serverTimerReady: true, cacheReady: true, auditReady: true,
          stats: {
            exams: Math.max(0, sh.examsSheet.getLastRow() - 1),
            results: Math.max(0, sh.resultsSheet.getLastRow() - 1),
            sessions: Math.max(0, sh.sessionsSheet.getLastRow() - 1)
          }
        });
      }
      case 'cleanupExpiredSessions': return handleCleanupExpiredSessions_();
      case 'liveMonitor': return handleLiveMonitor_(payload.examId);
      case 'importOfflineSubmission': return handleImportOfflineSubmission_(payload);
      case 'syncDashboard': return handleSyncDashboard_(payload);
      case 'aiListModels': return handleAiListModels_(payload);
      case 'aiGenerate': return handleAiGenerate_(payload);
      case 'uploadMedia': return handleUploadMedia_(payload);
      case 'createExam': return handleCreateExam_(payload);
      case 'updateExam': return handleUpdateExam_(payload);
      case 'listExams': return handleListExams_();
      case 'toggleExam': return handleToggleExam_(payload);
      case 'deleteExam': return handleDeleteExam_(payload);
      case 'getResults': return handleGetResults_(payload.examId);
      case 'deleteResult': return handleDeleteResult_(payload.submissionId);
      case 'regradeResult': return handleRegradeResult_(payload);
      case 'listActiveSessions': return handleListActiveSessions_(payload.examId);
      case 'clearSessions': return handleClearSessions_(payload);
      case 'getAuditLog': return handleGetAuditLog_(payload.limit);
      case 'syncTeacherMeta': return handleSyncTeacherMeta_(payload);
      case 'bulkRegradeExam': return handleBulkRegradeExam_(payload);
      case 'renameStudent': return handleRenameStudent_(payload);
      case 'enableFeedbackAllExams': return handleEnableFeedbackAllExams_();
      case 'healthCheck': return jsonOut_({ ok: true, version: CONFIG.VERSION, ts: Date.now() });
      default: return jsonOut_({ ok: false, error: 'UNKNOWN_ACTION', message: 'أمر غير مدعوم.' });
    }
  } catch (err) {
    return jsonOut_({ ok: false, error: 'SERVER_ERROR', message: String(err) });
  }
}

/**
 * مزامنة سريعة في طلب واحد (الاختبارات + النتائج + عدد الجلسات النشطة)
 */
function handleSyncDashboard_(payload) {
  const opts = payload || {};
  const resultsOnly = opts.mode === 'results_only';
  const sinceMs = opts.sinceTimestamp ? (Date.parse(String(opts.sinceTimestamp)) - 300000) : 0;
  const useDelta = Number.isFinite(sinceMs) && sinceMs > 0;
  const { examsSheet, resultsSheet, sessionsSheet } = getSheets_();
  const examsData = resultsOnly ? [] : examsSheet.getDataRange().getValues();
  const resultsData = resultsSheet.getDataRange().getValues();
  const sessData = resultsOnly ? [] : sessionsSheet.getDataRange().getValues();

  const statsMap = {};
  const results = [];
  for (let j = resultsData.length - 1; j >= 1; j--) {
    const eId = String(resultsData[j][1]).trim().toUpperCase();
    if (!statsMap[eId]) statsMap[eId] = { count: 0, sumPct: 0 };
    statsMap[eId].count += 1;
    statsMap[eId].sumPct += Number(resultsData[j][9]) || 0;

    if (useDelta) {
      const subMs = Date.parse(String(resultsData[j][14] || ''));
      if (Number.isFinite(subMs) && subMs < sinceMs) continue;
    }

    const codeCol = String(resultsData[j][5] || '');
    results.push({
      submissionId: resultsData[j][0], examId: eId, examTitle: resultsData[j][2], studentName: resultsData[j][3],
      studentCode: codeCol, levelId: detectLevelIdFromLabel_(codeCol),
      score: Number(resultsData[j][7]) || 0, totalPoints: Number(resultsData[j][8]) || 0,
      percentage: Number(resultsData[j][9]) || 0, gradeLabel: resultsData[j][10],
      violations: Number(resultsData[j][11]) || 0, timeSpentSec: Number(resultsData[j][12]) || 0,
      review: safeJsonParse_(resultsData[j][13], []), submittedAt: resultsData[j][14]
    });
  }

  let activeSessionsCount = 0;
  const activeByExam = {};
  for (let s = 1; s < sessData.length; s++) {
    if (String(sessData[s][7]) === 'started') {
      activeSessionsCount += 1;
      const seId = String(sessData[s][1]).trim().toUpperCase();
      activeByExam[seId] = (activeByExam[seId] || 0) + 1;
    }
  }

  const exams = [];
  for (let i = examsData.length - 1; i >= 1; i--) {
    const id = String(examsData[i][0]);
    const content = parseExamContent_(examsData[i][7]);
    const totalQs = content.isMultiLevel
      ? content.levels.reduce(function (acc, lv) { return acc + ((lv.questions && lv.questions.length) || 0); }, 0)
      : content.questions.length;
    const st = statsMap[id] || { count: 0, sumPct: 0 };
    exams.push({
      examId: id, title: examsData[i][1], subject: examsData[i][2], grade: examsData[i][3],
      durationMin: Number(examsData[i][4]) || 15, status: examsData[i][5],
      antiCheat: safeJsonParse_(examsData[i][6], {}),
      isMultiLevel: content.isMultiLevel,
      passage: content.passage || '',
      levels: content.levels,
      questions: content.questions,
      questionCount: totalQs,
      createdAt: examsData[i][8],
      submissionsCount: st.count,
      activeSessions: activeByExam[id] || 0,
      averagePercentage: st.count > 0 ? Math.round(st.sumPct / st.count) : 0
    });
  }

  return jsonOut_({
    ok: true,
    version: CONFIG.VERSION,
    relayReady: true,
    serverTimerReady: true,
    activeSessionsCount: activeSessionsCount,
    delta: useDelta,
    resultsOnly: resultsOnly,
    exams: exams,
    results: results
  , serverTimeIso: new Date().toISOString() });
}

function handleAiListModels_(payload) {
  const apiKey = String(payload.geminiKey || PropertiesService.getScriptProperties().getProperty('TAWHID_GEMINI_KEY') || '').trim();
  if (!apiKey) return jsonOut_({ ok: false, message: 'مفتاح Gemini مفقود.' });
  const url = 'https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(apiKey);
  const res = UrlFetchApp.fetch(url, { method: 'get', muteHttpExceptions: true });
  return jsonOut_({ ok: true, httpStatus: res.getResponseCode(), rawText: res.getContentText() });
}

function handleAiGenerate_(payload) {
  const apiKey = String(payload.geminiKey || PropertiesService.getScriptProperties().getProperty('TAWHID_GEMINI_KEY') || '').trim();
  const model = String(payload.model || 'gemini-2.5-flash').trim();
  if (!apiKey) return jsonOut_({ ok: false, message: 'مفتاح Gemini مفقود.' });
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);
  const res = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify(payload.requestBody || {}), muteHttpExceptions: true
  });
  return jsonOut_({ ok: true, httpStatus: res.getResponseCode(), rawText: res.getContentText() });
}

/**
 * رفع صورة سؤال أو تسجيل صوتي بصوت المعلم إلى Google Drive (توفير خلايا Google Sheets)
 */
function handleUploadMedia_(payload) {
  try {
    const b64 = String(payload.base64Data || '').trim();
    const mime = String(payload.mimeType || 'image/jpeg').trim();
    const ext = mime.indexOf('audio') !== -1 ? (mime.indexOf('mp4') !== -1 ? '.m4a' : '.webm') : (mime.indexOf('png') !== -1 ? '.png' : '.jpg');
    const fname = 'tawhid_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6) + ext;
    if (!b64) return jsonOut_({ ok: false, message: 'لا توجد بيانات ملف للرفع.' });

    const bytes = Utilities.base64Decode(b64);
    const blob = Utilities.newBlob(bytes, mime, fname);
    const folder = getMediaFolder_();
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const fileId = file.getId();

    const directUrl = mime.indexOf('image') !== -1
      ? ('https://lh3.googleusercontent.com/d/' + fileId)
      : ('https://drive.google.com/uc?export=download&id=' + fileId);

    logAudit_('UPLOAD_MEDIA', fileId, mime);
    return jsonOut_({ ok: true, fileId: fileId, url: directUrl, mimeType: mime });
  } catch (err) {
    return jsonOut_({
      ok: false,
      message: 'تعذّر الرفع إلى Google Drive. شغّل دالة authorizeAll من Apps Script لمنح إذن Drive ثم أعد النشر: ' + String(err)
    });
  }
}

/**
 * جلب الاختبار للطالب مع التخزين المؤقت الذكي (CacheService 180 ثانية)
 */
function handleGetExam_(examId) {
  const id = String(examId || '').trim().toUpperCase();
  if (!id) return jsonOut_({ ok: false, error: 'MISSING_ID', message: 'رمز الاختبار مفقود.' });

  const cache = CacheService.getScriptCache();
  const cacheKey = 'EXAM_PUB_' + id;
  const cachedRaw = cache.get(cacheKey);
  if (cachedRaw) {
    const cachedObj = safeJsonParse_(cachedRaw, null);
    if (cachedObj && cachedObj.ok && cachedObj.exam) {
      const sched = checkExamSchedule_(cachedObj.exam.antiCheat);
      if (!sched.ok) return jsonOut_(sched);
      return jsonOut_(cachedObj);
    }
  }

  const { examsSheet } = getSheets_();
  const data = examsSheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim().toUpperCase() === id) {
      const status = String(data[i][5]);
      if (status !== 'active') {
        return jsonOut_({ ok: false, error: 'EXAM_CLOSED', message: 'هذا الاختبار مغلق حالياً من قِبل المعلم.' });
      }
      const rawAnti = safeJsonParse_(data[i][6], {});
      const sched = checkExamSchedule_(rawAnti);
      if (!sched.ok) return jsonOut_(sched);

      const maxPerDev = resolveMaxStudentsPerDevice_(rawAnti);
      const publicAntiCheat = {
        maxStudentsPerDevice: maxPerDev,
        allowSharedDevice: maxPerDev !== 1,
        requireTripleName: rawAnti.requireTripleName !== false,
        allowRetake: rawAnti.allowRetake === true,
        practiceMode: rawAnti.practiceMode === true,
        allowBackNav: rawAnti.allowBackNav === true,
        passMark: rawAnti.passMark !== undefined ? Number(rawAnti.passMark) : 60,
        perQuestionSec: Number(rawAnti.perQuestionSec) || 0,
        showWarmup: rawAnti.showWarmup === true,
        shuffleQuestions: rawAnti.shuffleQuestions !== false,
        shuffleOptions: rawAnti.shuffleOptions !== false,
        showTimer: rawAnti.showTimer !== false,
        showPoints: rawAnti.showPoints !== false,
        askSection: rawAnti.askSection === true,
        enableAudioRead: rawAnti.enableAudioRead !== false,
        requiresPin: !!(rawAnti.examPin && String(rawAnti.examPin).trim()),
        drawCount: Number(rawAnti.drawCount) || 0,
        openAt: rawAnti.openAt || '',
        closeAt: rawAnti.closeAt || '',
        maxWarnings: rawAnti.maxWarnings !== undefined ? Number(rawAnti.maxWarnings) : 2,
        hasAllowedList: Array.isArray(rawAnti.allowedNames) && rawAnti.allowedNames.length > 0,
        showScoreToStudent: rawAnti.showScoreToStudent !== false,
        showCardToStudent: rawAnti.showCardToStudent === true,
        showFeedbackAfterSubmit: rawAnti.showFeedbackAfterSubmit !== false,
        showExplanation: rawAnti.showExplanation !== false,
        customEndMessage: rawAnti.customEndMessage || '',
        sanitizeMathSpeech: rawAnti.sanitizeMathSpeech !== false,
        perOptionAudio: rawAnti.perOptionAudio !== false,
        highlightSpoken: rawAnti.highlightSpoken !== false,
        slowSpeechForKids: rawAnti.slowSpeechForKids !== false,
        autoKidsFont: rawAnti.autoKidsFont !== false,
        colorKidsBadges: rawAnti.colorKidsBadges !== false,
        warnInAppBrowser: rawAnti.warnInAppBrowser !== false,
        enableSfx: rawAnti.enableSfx !== false,
        honorPledge: rawAnti.honorPledge === true,
        screenWatermark: rawAnti.screenWatermark === true,
        delayFeedbackUntilClose: rawAnti.delayFeedbackUntilClose === true,
        lockStudentLevelFromRoster: rawAnti.lockStudentLevelFromRoster === true
      };

      const content = parseExamContent_(data[i][7]);
      let outObj = null;
      if (content.isMultiLevel) {
        const safeLevels = content.levels.map(function (lv) {
          return {
            id: lv.id, label: lv.label, ageRange: lv.ageRange || '', badge: lv.badge || '',
            questions: stripQuestionSecrets_(lv.questions, rawAnti.practiceMode === true)
          };
        });
        outObj = {
          ok: true,
          exam: {
            examId: id, school: CONFIG.SCHOOL_NAME, signature: CONFIG.TEACHER_SIGNATURE,
            title: data[i][1], subject: data[i][2], grade: data[i][3],
            durationMin: Number(data[i][4]) || 15, antiCheat: publicAntiCheat,
            isMultiLevel: true, passage: content.passage || '', levels: safeLevels, questions: []
          }
        };
      } else {
        const safeQuestions = stripQuestionSecrets_(content.questions, rawAnti.practiceMode === true);
        outObj = {
          ok: true,
          exam: {
            examId: id, school: CONFIG.SCHOOL_NAME, signature: CONFIG.TEACHER_SIGNATURE,
            title: data[i][1], subject: data[i][2], grade: data[i][3],
            durationMin: Number(data[i][4]) || 15, antiCheat: publicAntiCheat,
            isMultiLevel: false, passage: content.passage || '', levels: [],
            questions: safeQuestions, totalQuestions: safeQuestions.length
          }
        };
      }

      try {
        const serialized = JSON.stringify(outObj);
        if (serialized.length < 95000) cache.put(cacheKey, serialized, 180);
      } catch (_) {}

      return jsonOut_(outObj);
    }
  }
  return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'الاختبار غير موجود، تأكد من الرابط أو الرمز.' });
}

/**
 * التحقق الشامل من الأهلية + PIN + الجلسات النشطة على الهاتف المشترك (إغلاق العيب #4)
 */
function evaluateEligibility_(examId, studentName, deviceToken, antiCheat, resultsRows, sessionsRows, pinGiven) {
  const ac = antiCheat || {};
  const sched = checkExamSchedule_(ac);
  if (!sched.ok) return sched;

  const normName = normalizeArabic_(studentName);
  const dev = String(deviceToken || '').trim();
  const maxPerDev = resolveMaxStudentsPerDevice_(ac);
  const allowRetake = ac.allowRetake === true || ac.practiceMode === true;

  if (studentName) {
    if (ac.examPin && String(ac.examPin).trim()) {
      if (normalizeDigits_(pinGiven) !== normalizeDigits_(ac.examPin)) {
        return { ok: false, error: 'INVALID_PIN', message: 'رمز الحصة (PIN) غير صحيح. اطلبه من المعلم.' };
      }
    }
    if (ac.requireTripleName !== false) {
      const parts = String(studentName).trim().split(/\s+/).filter(Boolean);
      if (parts.length < 3) {
        return { ok: false, error: 'TRIPLE_NAME_REQUIRED', message: 'يرجى كتابة الاسم الثلاثي الكامل (الاسم الأول + اسم الأب + الكنية).' };
      }
    }
    if (Array.isArray(ac.allowedNames) && ac.allowedNames.length > 0) {
      const allowedSet = ac.allowedNames.map(normalizeArabic_).filter(Boolean);
      if (allowedSet.length > 0 && allowedSet.indexOf(normName) === -1) {
        return { ok: false, error: 'NOT_IN_WHITELIST', message: 'عذراً، هذا الاسم غير مدرج في قائمة طلاب الصف المعتمدة. تأكد من كتابة اسمك الثلاثي الصحيح.' };
      }
    }
  }

  let deviceUsedCount = 0;
  const countedNamesForDev = {};

  for (let j = 1; j < resultsRows.length; j++) {
    if (String(resultsRows[j][1]).trim().toUpperCase() === examId) {
      const rowNormName = String(resultsRows[j][4] || '');
      const rowDevice = String(resultsRows[j][6] || '');
      if (!allowRetake && normName && rowNormName === normName) {
        return { ok: false, error: 'ALREADY_SUBMITTED', message: 'عذراً، تم تقديم هذا الاختبار بهذا الاسم الثلاثي مسبقاً ولا يُسمح بالإعادة.' };
      }
      if (dev && rowDevice === dev) {
        deviceUsedCount += 1;
        if (rowNormName) countedNamesForDev[rowNormName] = true;
      }
    }
  }

  // احتساب الجلسات النشطة غير المنتهية من نفس الهاتف لمنع تجاوز الحد بتزامن الدخول
  if (ac.countActiveSessions !== false && Array.isArray(sessionsRows) && dev) {
    const nowMs = Date.now();
    for (let s = 1; s < sessionsRows.length; s++) {
      if (String(sessionsRows[s][1]).trim().toUpperCase() === examId &&
          String(sessionsRows[s][3]) === dev &&
          String(sessionsRows[s][7]) === 'started') {
        const sNorm = String(sessionsRows[s][2] || '');
        const sEnd = Number(sessionsRows[s][5]) || 0;
        if (sEnd > nowMs && sNorm && sNorm !== normName && !countedNamesForDev[sNorm]) {
          deviceUsedCount += 1;
          countedNamesForDev[sNorm] = true;
        }
      }
    }
  }

  if (!allowRetake && maxPerDev > 0 && deviceUsedCount >= maxPerDev) {
    return {
      ok: false,
      error: maxPerDev === 1 ? 'ALREADY_SUBMITTED' : 'DEVICE_LIMIT_REACHED',
      message: maxPerDev === 1
        ? 'عذراً، تم تقديم هذا الاختبار من هذا الهاتف مسبقاً ولا يُسمح بالإعادة.'
        : ('عذراً، وصل هذا الهاتف إلى الحد الأقصى المسموح به (' + maxPerDev + ' طلاب) في هذا الاختبار.')
    };
  }
  return { ok: true, allowed: true, deviceUsedCount: deviceUsedCount, maxPerDevice: maxPerDev };
}

function handleCheckStudent_(examId, studentName, deviceToken, pinGiven) {
  const id = String(examId || '').trim().toUpperCase();
  const { examsSheet, resultsSheet, sessionsSheet } = getSheets_();
  const exams = examsSheet.getDataRange().getValues();
  let antiCheat = null;
  for (let i = 1; i < exams.length; i++) {
    if (String(exams[i][0]).trim().toUpperCase() === id) {
      if (exams[i][5] !== 'active') return jsonOut_({ ok: false, error: 'EXAM_CLOSED', message: 'هذا الاختبار مغلق حالياً.' });
      antiCheat = safeJsonParse_(exams[i][6], {});
      break;
    }
  }
  if (!antiCheat) return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'الاختبار غير موجود.' });
  return jsonOut_(evaluateEligibility_(
    id, String(studentName || '').trim(), deviceToken, antiCheat,
    resultsSheet.getDataRange().getValues(), sessionsSheet.getDataRange().getValues(), pinGiven
  ));
}

/**
 * بدء جلسة اختبار موثّقة بالتوقيت الخادمي والمستوى المقفول (إغلاق العيب #1 و#6)
 */

/**
 * [v67.0 Integrity] قراءة خريطة مستويات الطلاب المعتمدة (levelOverrides) من ورقة بيانات_المعلم
 */
function getStoredLevelOverride_(normName) {
  try {
    const cache = CacheService.getScriptCache();
    const cKey = 'LEVEL_OVERRIDES_CACHE_V671';
    let map = null;
    const cachedRaw = cache.get(cKey);
    if (cachedRaw) {
      map = safeJsonParse_(cachedRaw, null);
    }
    if (!map || typeof map !== 'object') {
      map = {};
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sh = ss.getSheetByName('بيانات_المعلم');
      if (sh) {
        const data = readSheetCols_(sh, 2);
        for (let i = 1; i < data.length; i++) {
          if (String(data[i][0]) === 'levelOverrides') {
            map = safeJsonParse_(data[i][1], {});
            break;
          }
        }
      }
      try {
        const serialized = JSON.stringify(map);
        if (serialized.length < 95000) cache.put(cKey, serialized, 180);
      } catch (_) {}
    }
    const ov = String(map[normName] || '').trim().toUpperCase();
    if (ov === 'L1' || ov === 'L2' || ov === 'L3') return ov;
  } catch (_) {}
  return '';
}

/**
 * [v67.0 Integrity] سحب عشوائي خادمي (Server-Side Draw) يمنع تلاعب المتصفح باختيار الأسئلة السهلة
 */
function pickServerDrawnIds_(examContent, resolvedLevelId, drawCount) {
  const dc = Number(drawCount) || 0;
  if (dc <= 0) return [];
  let qs = examContent.questions || [];
  if (examContent.isMultiLevel && Array.isArray(examContent.levels) && examContent.levels.length > 0) {
    let chosen = null;
    for (let k = 0; k < examContent.levels.length; k++) {
      if (String(examContent.levels[k].id).toUpperCase() === resolvedLevelId) { chosen = examContent.levels[k]; break; }
    }
    if (!chosen) chosen = examContent.levels[0];
    qs = chosen.questions || [];
  }
  if (dc >= qs.length) return [];
  const ids = qs.map(function (q, idx) { return String(q.id || (idx + 1)); });
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
  }
  return ids.slice(0, dc);
}

function handleStartSession_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const examId = String(payload.examId || '').trim().toUpperCase();
    const studentName = String(payload.studentName || '').trim().replace(/\s+/g, ' ');
    const deviceToken = String(payload.deviceToken || '').trim();
    let levelId = String(payload.levelId || '').trim().toUpperCase();
    const pinGiven = String(payload.pin || '').trim();

    const rl = checkStudentRateLimit_(deviceToken); if (!rl.ok) return jsonOut_(rl);
    if (!examId || !studentName) {
      return jsonOut_({ ok: false, error: 'INVALID_DATA', message: 'يرجى كتابة اسم الطالب قبل البدء.' });
    }

    const { examsSheet, resultsSheet, sessionsSheet } = getSheets_();
    const exams = examsSheet.getDataRange().getValues();
    let examRow = null;
    for (let i = 1; i < exams.length; i++) {
      if (String(exams[i][0]).trim().toUpperCase() === examId) { examRow = exams[i]; break; }
    }
    if (!examRow) return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'الاختبار غير موجود.' });
    if (examRow[5] !== 'active') return jsonOut_({ ok: false, error: 'EXAM_CLOSED', message: 'هذا الاختبار مغلق حالياً.' });

    const durationMin = Number(examRow[4]) || 15;
    const antiCheat = safeJsonParse_(examRow[6], {});
    const resultsRows = resultsSheet.getDataRange().getValues();
    const sessRows = sessionsSheet.getDataRange().getValues();
    const check = evaluateEligibility_(examId, studentName, deviceToken, antiCheat, resultsRows, sessRows, pinGiven);
    if (!check.ok) return jsonOut_(check);

    const normName = normalizeArabic_(studentName);
    if (antiCheat.lockStudentLevelFromRoster === true) {
      const forcedLv = getStoredLevelOverride_(normName);
      if (forcedLv) levelId = forcedLv;
    }
    const nowMs = Date.now();
    const isPractice = antiCheat.practiceMode === true;

    // استئناف الجلسة المفتوحة لنفس الطالب (توقيت خادمي + قفل المستوى الأصلي)
    if (!antiCheat.allowRetake && !isPractice) {
      for (let s = sessRows.length - 1; s >= 1; s--) {
        if (String(sessRows[s][1]).trim().toUpperCase() === examId &&
            String(sessRows[s][2]) === normName &&
            String(sessRows[s][7]) === 'started') {
          const origStart = Number(sessRows[s][4]) || nowMs;
          const origEnd = Number(sessRows[s][5]) || (origStart + durationMin * 60000);
          const remSec = Math.max(0, Math.floor((origEnd - nowMs) / 1000));
          if (remSec <= 0) {
            return jsonOut_({
              ok: false,
              error: 'SESSION_EXPIRED',
              message: 'عذراً، انتهى الوقت الأصلي المخصص لجلستك على الخادم. اطلب من المعلم «فك الجلسة» إن انقطع الإنترنت لديك.'
            });
          }
          return jsonOut_({
            ok: true,
            resumed: true,
            sessionToken: String(sessRows[s][0]),
            levelId: String(sessRows[s][6] || '').trim().toUpperCase(),
            serverStartMs: origStart,
            serverEndMs: origEnd,
            serverNowMs: nowMs,
            remainingSec: remSec,
            drawnIds: (safeJsonParse_(sessRows[s][9], {}).drawnIds || [])
          });
        }
      }
    }

    const sessionToken = 'SES_' + Date.now().toString(36).toUpperCase() + '_' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const serverEndMs = nowMs + durationMin * 60 * 1000;
    const startedAtStr = Utilities.formatDate(new Date(nowMs), 'Asia/Damascus', 'yyyy-MM-dd HH:mm:ss');

    const examContent = parseExamContent_(examRow[7]);
    const serverDrawnIds = pickServerDrawnIds_(examContent, levelId, antiCheat.drawCount);
    const extraMetaJson = serverDrawnIds.length ? JSON.stringify({ drawnIds: serverDrawnIds }) : '';

    if (!isPractice) {
      sessionsSheet.appendRow([
        sessionToken, examId, sanitizeCell_(normName), sanitizeCell_(deviceToken),
        nowMs, serverEndMs, levelId, 'started', startedAtStr, extraMetaJson
      ]);
    }

    return jsonOut_({
      ok: true,
      resumed: false,
      sessionToken: sessionToken,
      levelId: levelId,
      serverStartMs: nowMs,
      serverEndMs: serverEndMs,
      serverNowMs: nowMs,
      remainingSec: durationMin * 60,
      drawnIds: serverDrawnIds,
      hmacSeal: computeHmacHex_(sessionToken + '|' + examId + '|' + normName).slice(0, 16)
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * استلام الإجابات والتصحيح الخادمي (يشمل mcq, tf, short, order, match + قفل المستوى + سياسة التأخير)
 */
function handleSubmitExam_(payload) {
  const isDryRun = payload.dryRun === true;
  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    const clientSubmitId = String(payload.clientSubmitId || '').trim().slice(0, 64);
    if (!isDryRun && clientSubmitId) {
      try {
        const cachedResp = CacheService.getScriptCache().get('IDEM_' + clientSubmitId);
        if (cachedResp) return ContentService.createTextOutput(cachedResp).setMimeType(ContentService.MimeType.JSON);
      } catch (_) {}
    }
    if (!isDryRun) {
      lock.waitLock(15000);
      hasLock = true;
    }
    const examId = String(payload.examId || '').trim().toUpperCase();
    const studentName = String(payload.studentName || '').trim().replace(/\s+/g, ' ') || (isDryRun ? 'معاينة المعلم' : '');
    const studentCodeRaw = String(payload.studentCode || '').trim();
    let levelId = String(payload.levelId || '').trim().toUpperCase();
    const deviceToken = String(payload.deviceToken || '').trim();
    const sessionToken = String(payload.sessionToken || '').trim();
    const pinGiven = String(payload.pin || '').trim();
    const answers = payload.answers || {};
    const drawnIds = Array.isArray(payload.drawnIds) ? payload.drawnIds.map(String) : [];
    const questionTimings = (payload.questionTimings && typeof payload.questionTimings === 'object') ? payload.questionTimings : {};
    const violations = Number(payload.violations) || 0;
    const clientTimeSpentSec = Number(payload.timeSpentSec) || 0;

    if (!examId || !studentName) return jsonOut_({ ok: false, error: 'INVALID_DATA', message: 'يرجى كتابة اسم الطالب.' });

    const { examsSheet, resultsSheet, sessionsSheet } = getSheets_();
    const exams = examsSheet.getDataRange().getValues();
    let examRow = null;
    for (let i = 1; i < exams.length; i++) {
      if (String(exams[i][0]).trim().toUpperCase() === examId) { examRow = exams[i]; break; }
    }
    if (!examRow) return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'الاختبار غير موجود.' });
    if (!isDryRun && examRow[5] !== 'active') return jsonOut_({ ok: false, error: 'EXAM_CLOSED', message: 'تم إغلاق الاختبار.' });

    const examTitle = String(examRow[1]);
    const antiCheat = safeJsonParse_(examRow[6], {});
    const content = parseExamContent_(examRow[7]);
    const resultsRows = isDryRun ? [] : resultsSheet.getDataRange().getValues();
    const sessRows = isDryRun ? [] : sessionsSheet.getDataRange().getValues();

    const check = isDryRun
      ? { ok: true, maxPerDevice: 0, deviceUsedCount: 0 }
      : evaluateEligibility_(examId, studentName, deviceToken, antiCheat, resultsRows, sessRows, pinGiven);
    if (!isDryRun && !check.ok) return jsonOut_(check);

    // مطابقة الجلسة وقفل المستوى الأصلي وفحص التأخير الزمني (إغلاق العيب #1 و#2)
    const nowMs = Date.now();
    const normName = normalizeArabic_(studentName);
    let authoritativeTimeSec = clientTimeSpentSec;
    let overtimeSec = 0;

    let matchedSessRow = -1;
    if (sessionToken) {
      for (let s = sessRows.length - 1; s >= 1; s--) {
        if (String(sessRows[s][0]) === sessionToken) { matchedSessRow = s; break; }
      }
    }
    if (matchedSessRow === -1) {
      for (let s = sessRows.length - 1; s >= 1; s--) {
        if (String(sessRows[s][1]).trim().toUpperCase() === examId &&
            String(sessRows[s][2]) === normName &&
            String(sessRows[s][7]) === 'started') {
          matchedSessRow = s;
          break;
        }
      }
    }

    if (!isDryRun && matchedSessRow !== -1) {
      const stMs = Number(sessRows[matchedSessRow][4]) || nowMs;
      const endMs = Number(sessRows[matchedSessRow][5]) || nowMs;
      const lockedLevel = String(sessRows[matchedSessRow][6] || '').trim().toUpperCase();
      if (lockedLevel && antiCheat.lockSessionLevel !== false) levelId = lockedLevel; // فرض المستوى الأصلي للجلسة على الخادم

      authoritativeTimeSec = Math.max(1, Math.round((nowMs - stMs) / 1000));
      if (nowMs > endMs + 45000) {
        overtimeSec = Math.round((nowMs - endMs) / 1000);
      }
      const rejectMin = Number(antiCheat.rejectOvertimeMin) || 0;
      if (rejectMin > 0 && overtimeSec > rejectMin * 60) {
        sessionsSheet.getRange(matchedSessRow + 1, 8).setValue('rejected_overtime_' + overtimeSec + 's');
        return jsonOut_({
          ok: false,
          error: 'OVERTIME_REJECTED',
          message: 'عذراً، تم رفض التسليم لتجاوز الوقت المحدد بأكثر من ' + rejectMin + ' دقيقة.'
        });
      }
      sessionsSheet.getRange(matchedSessRow + 1, 8).setValue(overtimeSec > 0 ? ('overtime_' + overtimeSec + 's') : 'submitted');
    }

    let questions = content.questions;
    let resolvedLevelId = '';
    let resolvedLevelLabel = '';

    if (content.isMultiLevel && content.levels.length > 0) {
      let chosen = null;
      for (let k = 0; k < content.levels.length; k++) {
        if (String(content.levels[k].id).toUpperCase() === levelId) { chosen = content.levels[k]; break; }
      }
      if (!chosen) chosen = content.levels[0];
      questions = chosen.questions || [];
      resolvedLevelId = chosen.id || '';
      resolvedLevelLabel = chosen.label + (chosen.ageRange ? (' (' + chosen.ageRange + ')') : '');
    }

    // [v67.0 Integrity] فرض السحب العشوائي الخادمي المحفوظ في الجلسة (يمنع تلاعب المتصفح)
    const drawCount = Number(antiCheat.drawCount) || 0;
    let effectiveDrawnIds = drawnIds;
    if (!isDryRun && matchedSessRow !== -1 && sessRows[matchedSessRow] && sessRows[matchedSessRow][9]) {
      const sMeta = safeJsonParse_(sessRows[matchedSessRow][9], {});
      if (Array.isArray(sMeta.drawnIds) && sMeta.drawnIds.length > 0) {
        effectiveDrawnIds = sMeta.drawnIds.map(String);
      }
    }
    if (drawCount > 0 && drawCount < questions.length && effectiveDrawnIds.length === drawCount) {
      const drawnSet = {};
      effectiveDrawnIds.forEach(function (d) { drawnSet[String(d)] = true; });
      const filteredQs = questions.filter(function (q, idx) { return drawnSet[String(q.id || (idx + 1))] === true; });
      if (filteredQs.length === drawCount) questions = filteredQs;
    }

    let score = 0;
    let totalPoints = 0;
    const fullReview = [];

    questions.forEach(function (q, idx) {
      const qId = String(q.id || (idx + 1));
      const pts = Number(q.points) || 1;
      totalPoints += pts;

      const studentAns = answers[qId];
      let isCorrect = false, studentDisplay = 'لم يُجب', correctDisplay = '';

      if (q.type === 'short') {
        const expected = normalizeArabic_(q.correctAnswer);
        const given = normalizeArabic_(studentAns);
        const accepted = Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map(normalizeArabic_) : [];
        isCorrect = given !== '' && (isArabicShortAnswerMatch_(given, expected) || accepted.some(function (a) { return isArabicShortAnswerMatch_(given, a); }));
        studentDisplay = studentAns ? String(studentAns) : 'لم يُجب';
        correctDisplay = String(q.correctAnswer || '');
      } else if (q.type === 'order') {
        const expectedArr = Array.isArray(q.items) ? q.items : (Array.isArray(q.options) ? q.options : []);
        const givenArr = Array.isArray(studentAns) ? studentAns : [];
        isCorrect = expectedArr.length > 0 && givenArr.length === expectedArr.length && expectedArr.every(function (v, k) {
          return normalizeArabic_(v) === normalizeArabic_(givenArr[k]);
        });
        studentDisplay = givenArr.length ? givenArr.join(' ← ') : 'لم يُجب';
        correctDisplay = expectedArr.join(' ← ');
      } else if (q.type === 'match') {
        const pairs = Array.isArray(q.pairs) ? q.pairs : [];
        const givenMap = (studentAns && typeof studentAns === 'object') ? studentAns : {};
        isCorrect = pairs.length > 0 && pairs.every(function (p, k) {
          return normalizeArabic_(givenMap[String(k)]) === normalizeArabic_(p.right);
        });
        studentDisplay = pairs.map(function (p, k) { return (p.left || '') + ' = ' + (givenMap[String(k)] || '—'); }).join(' | ');
        correctDisplay = pairs.map(function (p) { return (p.left || '') + ' = ' + (p.right || ''); }).join(' | ');
      } else {
        const expectedIdx = Number(q.correctIndex);
        const givenIdx = (studentAns !== undefined && studentAns !== null && studentAns !== '') ? Number(studentAns) : -1;
        isCorrect = (givenIdx === expectedIdx);
        studentDisplay = (givenIdx >= 0 && q.options && q.options[givenIdx] !== undefined) ? String(q.options[givenIdx]) : 'لم يُجب';
        correctDisplay = (q.options && q.options[expectedIdx] !== undefined) ? String(q.options[expectedIdx]) : '';
      }

      if (isCorrect) score += pts;
      fullReview.push({
        qId: qId, text: q.text, skill: q.skill || '', isCorrect: isCorrect,
        pointsEarned: isCorrect ? pts : 0, pointsPossible: pts,
        timeSec: Number(questionTimings[qId]) || 0,
        studentAnswer: studentDisplay, correctAnswer: correctDisplay, explanation: q.explanation || ''
      });
    });

    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const gradeLabel = getGradeLabel_(percentage);
    const submissionId = 'S' + Date.now().toString(36).toUpperCase();
    const submittedAt = Utilities.formatDate(new Date(nowMs), 'Asia/Damascus', 'yyyy-MM-dd HH:mm:ss');

    let storedCodeCol = resolvedLevelLabel
      ? (studentCodeRaw ? (resolvedLevelLabel + ' | ' + studentCodeRaw) : resolvedLevelLabel)
      : studentCodeRaw;
    if (overtimeSec > 0) {
      storedCodeCol = (storedCodeCol ? (storedCodeCol + ' | ') : '') + 'تأخير زمني +' + overtimeSec + 'ث';
    }
    if (antiCheat.detectFastGuess !== false && questions.length >= 4 && authoritativeTimeSec > 0 && (authoritativeTimeSec / questions.length) < 3) {
      storedCodeCol = (storedCodeCol ? (storedCodeCol + ' | ') : '') + 'تخمين سريع';
    }

    if (!isDryRun && antiCheat.practiceMode !== true) {
      resultsSheet.appendRow([
        submissionId, examId, sanitizeCell_(examTitle), sanitizeCell_(studentName), sanitizeCell_(normName),
        sanitizeCell_(storedCodeCol), sanitizeCell_(deviceToken),
        score, totalPoints, percentage, gradeLabel, violations, authoritativeTimeSec, capReviewJson_(fullReview), submittedAt
      ]);
    }

    const showScore = isDryRun || (antiCheat.practiceMode === true) || (antiCheat.showScoreToStudent !== false);
    const showCard = !isDryRun && showScore && (antiCheat.showCardToStudent === true);
    const closeAtMs = antiCheat.closeAt ? Date.parse(antiCheat.closeAt) : NaN;
    const isFeedbackDelayed = !isDryRun && antiCheat.practiceMode !== true && antiCheat.delayFeedbackUntilClose === true && !isNaN(closeAtMs) && nowMs < closeAtMs;
    const showFeedback = !isFeedbackDelayed && (isDryRun || (antiCheat.practiceMode === true) || (showScore && (antiCheat.showFeedbackAfterSubmit !== false)));
    const showExp = isDryRun || (antiCheat.showExplanation !== false);

    const studentReview = showFeedback
      ? fullReview.map(function (it) {
          return {
            qId: it.qId, text: it.text, isCorrect: it.isCorrect,
            studentAnswer: it.studentAnswer, correctAnswer: it.correctAnswer,
            explanation: showExp ? it.explanation : ''
          };
        })
      : [];

    const maxPerDev = check.maxPerDevice;
    const usedAfter = check.deviceUsedCount + 1;
    const allowAnotherOnDevice = (antiCheat.allowRetake === true) || (antiCheat.practiceMode === true) || (maxPerDev === 0) || (usedAfter < maxPerDev);

    const studentResult = {
      submissionId: submissionId, examId: examId, examTitle: examTitle, studentName: studentName,
      levelId: resolvedLevelId, levelLabel: resolvedLevelLabel,
      submittedAt: submittedAt, school: CONFIG.SCHOOL_NAME, signature: CONFIG.TEACHER_SIGNATURE,
      scoreHidden: !showScore, showCard: showCard, customEndMessage: antiCheat.customEndMessage || '',
      allowAnotherOnDevice: allowAnotherOnDevice, deviceUsedAfter: usedAfter, maxPerDevice: maxPerDev,
      overtimeSec: overtimeSec, practiceMode: antiCheat.practiceMode === true, feedbackDelayedUntil: isFeedbackDelayed ? String(antiCheat.closeAt || '') : '', review: studentReview
    };

    if (showScore) {
      studentResult.score = score;
      studentResult.totalPoints = totalPoints;
      studentResult.percentage = percentage;
      studentResult.gradeLabel = gradeLabel;
    }

    const finalPayloadStr = JSON.stringify({ ok: true, result: studentResult });
    if (!isDryRun && clientSubmitId && finalPayloadStr.length < 95000) {
      try { CacheService.getScriptCache().put('IDEM_' + clientSubmitId, finalPayloadStr, 600); } catch (_) {}
    }
    if (hasLock) { try { SpreadsheetApp.flush(); } catch (_) {} }
    return ContentService.createTextOutput(finalPayloadStr).setMimeType(ContentService.MimeType.JSON);
  } finally {
    if (hasLock) lock.releaseLock();
  }
}


/**
 * [v61.0 Performance] حذف صفوف متعددة دفعة واحدة عبر setValues بدلاً من deleteRow() البطيء داخل الحلقات
 */

/**
 * [v63.0 Performance] قراءة الأعمدة المطلوبة فقط بدلاً من مسح كامل الأعمدة الفارغة في الورقة
 */
function readSheetCols_(sheet, colCount) {
  const lr = sheet.getLastRow();
  if (lr <= 0) return [];
  return sheet.getRange(1, 1, lr, colCount).getValues();
}

function rewriteSheetWithoutRows_(sheet, allData, keepPredicate) {
  if (!allData || allData.length <= 1) return 0;
  const header = allData[0];
  const kept = [];
  let removed = 0;
  for (let i = 1; i < allData.length; i++) {
    if (keepPredicate(allData[i], i)) {
      kept.push(allData[i]);
    } else {
      removed++;
    }
  }
  if (removed > 0) {
    const numCols = header.length;
    sheet.getRange(2, 1, allData.length - 1, numCols).clearContent();
    if (kept.length > 0) {
      sheet.getRange(2, 1, kept.length, numCols).setValues(kept);
    }
  }
  return removed;
}

/**
 * [v61.0 Overflow Guard] حفظ محتوى الاختبار الضخم (>48,000 حرف) في Drive تلقائياً عند الإنشاء أو التعديل
 */
function saveExamContentWithDriveFallback_(examId, serialized, oldRawCell) {
  if (serialized.length <= 48000) return { ok: true, value: serialized };
  try {
    const folder = getMediaFolder_();
    const f = folder.createFile('exam_json_' + examId + '_' + Date.now() + '.json', serialized, MimeType.PLAIN_TEXT);
    // Cleanup old overflow JSON file if replacing
    if (oldRawCell && String(oldRawCell).indexOf('DRIVE_JSON:') === 0) {
      try { DriveApp.getFileById(String(oldRawCell).replace('DRIVE_JSON:', '').trim()).setTrashed(true); } catch (_) {}
    }
    return { ok: true, value: 'DRIVE_JSON:' + f.getId() };
  } catch (_) {
    return { ok: false, error: 'CELL_LIMIT', message: 'حجم الاختبار كبير جداً (>48,000 حرف) وتعذّر حفظه في Google Drive.' };
  }
}

function serializeExamContent_(payload) {
  if (payload.isMultiLevel === true && Array.isArray(payload.levels)) {
    return JSON.stringify({ multiLevel: true, passage: payload.passage || '', levels: payload.levels });
  }
  if (payload.passage) {
    return JSON.stringify({ multiLevel: false, passage: payload.passage, questions: payload.questions || [] });
  }
  return JSON.stringify(payload.questions || []);
}

function handleCreateExam_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const { examsSheet } = getSheets_();
    const data = examsSheet.getDataRange().getValues();
    const existingIds = data.slice(1).map(function (r) { return String(r[0]); });
    const examId = generateShortId_(existingIds);
    const createdAt = Utilities.formatDate(new Date(), 'Asia/Damascus', 'yyyy-MM-dd HH:mm');

    const savedContent = saveExamContentWithDriveFallback_(examId, serializeExamContent_(payload), '');
    if (!savedContent.ok) return jsonOut_(savedContent);
    const serializedExamContent = savedContent.value;
    examsSheet.appendRow([
      examId, sanitizeCell_(payload.title || 'اختبار جديد'), sanitizeCell_(payload.subject || 'عام'),
      sanitizeCell_(payload.grade || ''), Number(payload.durationMin) || 15, 'active',
      JSON.stringify(payload.antiCheat || {
        maxStudentsPerDevice: 10, allowSharedDevice: true, requireTripleName: true,
        allowRetake: false, maxWarnings: 2, shuffleQuestions: true, shuffleOptions: true,
        enableAudioRead: true, showScoreToStudent: true, showCardToStudent: true, showFeedbackAfterSubmit: true
      }),
      serializedExamContent, createdAt
    ]);
    invalidateExamsListCache_();
    logAudit_('CREATE_EXAM', examId, payload.title || '');
    return jsonOut_({ ok: true, examId: examId, createdAt: createdAt });
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateExam_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const examId = String(payload.examId || '').trim().toUpperCase();
    const { examsSheet } = getSheets_();
    const data = examsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim().toUpperCase() === examId) {
        const row = data[i].slice();
        if (payload.title !== undefined) row[1] = sanitizeCell_(payload.title);
        if (payload.subject !== undefined) row[2] = sanitizeCell_(payload.subject);
        if (payload.grade !== undefined) row[3] = sanitizeCell_(payload.grade);
        if (payload.durationMin !== undefined) row[4] = Number(payload.durationMin);
        if (payload.antiCheat !== undefined) row[6] = JSON.stringify(payload.antiCheat);
        if (payload.questions !== undefined || payload.levels !== undefined) {
          const updContent = serializeExamContent_(payload);
          const saved = saveExamContentWithDriveFallback_(examId, updContent, data[i][7]);
          if (!saved.ok) return jsonOut_(saved);
          row[7] = saved.value;
        }
        examsSheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
        invalidateExamCache_(examId);
        try { CacheService.getScriptCache().remove('EXAMS_LIST_V61'); } catch (_) {}
        logAudit_('UPDATE_EXAM', examId, payload.title || '');
        return jsonOut_({ ok: true, examId: examId });
      }
    }
    return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'الاختبار غير موجود.' });
  } finally {
    lock.releaseLock();
  }
}

function handleListExams_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('EXAMS_LIST_V61');
  if (cached) {
    const parsed = safeJsonParse_(cached, null);
    if (parsed && parsed.ok) return jsonOut_(parsed);
  }
  const { examsSheet } = getSheets_();
  const examsData = readSheetCols_(examsSheet, 9);
  const exams = [];
  for (let i = examsData.length - 1; i >= 1; i--) {
    const id = String(examsData[i][0]);
    const content = parseExamContent_(examsData[i][7]);
    const totalQs = content.isMultiLevel
      ? content.levels.reduce(function (acc, lv) { return acc + ((lv.questions && lv.questions.length) || 0); }, 0)
      : content.questions.length;
    exams.push({
      examId: id, title: examsData[i][1], subject: examsData[i][2], grade: examsData[i][3],
      durationMin: Number(examsData[i][4]) || 15, status: examsData[i][5],
      antiCheat: safeJsonParse_(examsData[i][6], {}),
      isMultiLevel: content.isMultiLevel, passage: content.passage || '',
      levels: content.levels, questions: content.questions, questionCount: totalQs,
      createdAt: examsData[i][8]
    });
  }
  const out = { ok: true, exams: exams };
  try {
    const s = JSON.stringify(out);
    if (s.length < 95000) cache.put('EXAMS_LIST_V61', s, 60);
  } catch (_) {}
  return jsonOut_(out);
}

function handleToggleExam_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const examId = String(payload.examId || '').trim().toUpperCase();
    const { examsSheet } = getSheets_();
    const data = examsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim().toUpperCase() === examId) {
        const nextStatus = payload.status || (data[i][5] === 'active' ? 'closed' : 'active');
        examsSheet.getRange(i + 1, 6).setValue(nextStatus);
        invalidateExamCache_(examId);
        logAudit_('TOGGLE_EXAM', examId, nextStatus);
        return jsonOut_({ ok: true, examId: examId, status: nextStatus });
      }
    }
    return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'الاختبار غير موجود.' });
  } finally {
    lock.releaseLock();
  }
}

/**
 * حذف الاختبار مع خيار تنظيف نتائجه المرتبطة وجلساته (إغلاق العيب #3)
 */
function handleDeleteExam_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const examId = String(payload.examId || '').trim().toUpperCase();
    const deleteResults = payload.deleteResults !== false;
    const { examsSheet, resultsSheet, sessionsSheet } = getSheets_();
    const data = examsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim().toUpperCase() === examId) {
        const rawExamJsonToClean = data[i][7];
        examsSheet.deleteRow(i + 1);
        invalidateExamCache_(examId);
        cleanupDriveMediaForExamJson_(rawExamJsonToClean);

        try { CacheService.getScriptCache().remove('EXAMS_LIST_V61'); } catch (_) {}
        const sData = sessionsSheet.getDataRange().getValues();
        rewriteSheetWithoutRows_(sessionsSheet, sData, function (row) {
          return String(row[1]).trim().toUpperCase() !== examId;
        });

        let deletedResCount = 0;
        if (deleteResults) {
          const rData = resultsSheet.getDataRange().getValues();
          deletedResCount = rewriteSheetWithoutRows_(resultsSheet, rData, function (row) {
            return String(row[1]).trim().toUpperCase() !== examId;
          });
        }
        logAudit_('DELETE_EXAM', examId, 'deletedResults=' + deletedResCount);
        return jsonOut_({ ok: true, deleted: examId, deletedResults: deletedResCount });
      }
    }
    return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'الاختبار غير موجود.' });
  } finally {
    lock.releaseLock();
  }
}

function handleGetResults_(filterExamId) {
  const { resultsSheet } = getSheets_();
  const data = resultsSheet.getDataRange().getValues();
  const target = filterExamId ? String(filterExamId).trim().toUpperCase() : '';
  const results = [];
  for (let i = data.length - 1; i >= 1; i--) {
    const eId = String(data[i][1]).trim().toUpperCase();
    if (target && eId !== target) continue;
    const codeCol = String(data[i][5] || '');
    results.push({
      submissionId: data[i][0], examId: eId, examTitle: data[i][2], studentName: data[i][3],
      studentCode: codeCol, levelId: detectLevelIdFromLabel_(codeCol),
      score: Number(data[i][7]) || 0, totalPoints: Number(data[i][8]) || 0,
      percentage: Number(data[i][9]) || 0, gradeLabel: data[i][10],
      violations: Number(data[i][11]) || 0, timeSpentSec: Number(data[i][12]) || 0,
      review: safeJsonParse_(data[i][13], []), submittedAt: data[i][14]
    });
  }
  return jsonOut_({ ok: true, results: results });
}

function handleDeleteResult_(submissionId) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const target = String(submissionId || '').trim();
    const { resultsSheet, sessionsSheet } = getSheets_();
    const data = resultsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === target) {
        const examId = String(data[i][1]).trim().toUpperCase();
        const normName = String(data[i][4] || '');
        const stName = String(data[i][3] || '');
        resultsSheet.deleteRow(i + 1);
        const sData = sessionsSheet.getDataRange().getValues();
        rewriteSheetWithoutRows_(sessionsSheet, sData, function (row) {
          return !(String(row[1]).trim().toUpperCase() === examId && String(row[2]) === normName);
        });
        logAudit_('DELETE_RESULT', target, examId + ' - ' + stName);
        return jsonOut_({ ok: true, deleted: target });
      }
    }
    return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'السجل غير موجود.' });
  } finally {
    lock.releaseLock();
  }
}

/**
 * إعادة تصحيح سؤال يدوياً من تطبيق المعلم (خاصة للإجابات القصيرة) وتحديث العلامة والنسبة والتقدير تلقائياً
 */
function handleRegradeResult_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const subId = String(payload.submissionId || '').trim();
    const qIndex = Number(payload.questionIndex);
    const markCorrect = payload.isCorrect === true;

    const { resultsSheet } = getSheets_();
    const data = resultsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === subId) {
        const review = safeJsonParse_(data[i][13], []);
        if (!Array.isArray(review) || isNaN(qIndex) || qIndex < 0 || qIndex >= review.length) {
          return jsonOut_({ ok: false, message: 'السؤال غير موجود في هذه الورقة.' });
        }
        const item = review[qIndex];
        const ptsPossible = Number(item.pointsPossible) || 1;
        const hasPartial = payload.pointsEarned !== undefined && payload.pointsEarned !== null && !isNaN(Number(payload.pointsEarned));
        const earned = hasPartial
          ? Math.max(0, Math.min(ptsPossible, Math.round(Number(payload.pointsEarned) * 100) / 100))
          : (markCorrect ? ptsPossible : 0);
        item.isCorrect = hasPartial ? (earned >= ptsPossible * 0.5) : markCorrect;
        item.pointsEarned = earned;
        if (payload.teacherNote !== undefined) item.teacherNote = sanitizeCell_(String(payload.teacherNote || '').slice(0, 180));

        let newScore = 0, newTotal = 0;
        review.forEach(function (it) {
          const pp = Number(it.pointsPossible) || 1;
          newTotal += pp;
          if (it.pointsEarned !== undefined && it.pointsEarned !== null && !isNaN(Number(it.pointsEarned))) {
            newScore += Number(it.pointsEarned);
          } else if (it.isCorrect) {
            newScore += pp;
          }
        });
        newScore = Math.round(newScore * 100) / 100;
        const newPct = newTotal > 0 ? Math.round((newScore / newTotal) * 100) : 0;
        const newLabel = getGradeLabel_(newPct);

        resultsSheet.getRange(i + 1, 8, 1, 4).setValues([[newScore, newTotal, newPct, newLabel]]);
        resultsSheet.getRange(i + 1, 14).setValue(capReviewJson_(review));

        try { SpreadsheetApp.flush(); } catch (_) {}
        logAudit_('REGRADE', subId, 'Q#' + (qIndex + 1) + ' -> ' + markCorrect + ' (' + newScore + '/' + newTotal + ')');
        return jsonOut_({
          ok: true, submissionId: subId, score: newScore, totalPoints: newTotal,
          percentage: newPct, gradeLabel: newLabel, review: review
        });
      }
    }
    return jsonOut_({ ok: false, error: 'NOT_FOUND', message: 'الورقة غير موجودة.' });
  } finally {
    lock.releaseLock();
  }
}

/**
 * استعراض الجلسات النشطة أو العالقة حالياً في اختبار معيّن
 */
function handleListActiveSessions_(examId) {
  const target = String(examId || '').trim().toUpperCase();
  const { sessionsSheet } = getSheets_();
  const sData = readSheetCols_(sessionsSheet, 10);
  const nowMs = Date.now();
  const sessions = [];
  for (let s = sData.length - 1; s >= 1; s--) {
    const rowExamId = String(sData[s][1]).trim().toUpperCase();
    if (target && rowExamId !== target) continue;
    if (String(sData[s][7]) !== 'started') continue;
    const endMs = Number(sData[s][5]) || 0;
    sessions.push({
      sessionToken: String(sData[s][0]),
      examId: rowExamId,
      normName: String(sData[s][2] || ''),
      levelId: String(sData[s][6] || ''),
      startedAt: String(sData[s][8] || ''),
      remainingSec: Math.max(0, Math.floor((endMs - nowMs) / 1000)),
      expired: nowMs > endMs
    });
  }
  return jsonOut_({ ok: true, sessions: sessions });
}

function handleClearSessions_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const examId = String(payload.examId || '').trim().toUpperCase();
    const targetName = normalizeArabic_(payload.studentName || '');
    if (!examId) return jsonOut_({ ok: false, error: 'MISSING_ID', message: 'معرّف الاختبار مفقود.' });

    const { sessionsSheet } = getSheets_();
    const sData = sessionsSheet.getDataRange().getValues();
    const clearedCount = rewriteSheetWithoutRows_(sessionsSheet, sData, function (row) {
      const rowExamId = String(row[1]).trim().toUpperCase();
      const rowNormName = String(row[2] || '');
      const rowStatus = String(row[7] || '');
      if (rowExamId !== examId) return true;
      if (targetName) return rowNormName !== targetName;
      return rowStatus !== 'started';
    });
    logAudit_('CLEAR_SESSIONS', examId, 'count=' + clearedCount + (targetName ? (' user=' + targetName) : ''));
    return jsonOut_({ ok: true, examId: examId, clearedCount: clearedCount });
  } finally {
    lock.releaseLock();
  }
}


/**
 * تنظيف الجلسات المنتهية أو الأقدم من 24 ساعة للحفاظ على خفة وسرعة ورقة الجلسات طوال العام الدراسي
 * أعمدة ورقة الجلسات: [0]رمز، [1]معرف، [2]اسم، [3]جهاز، [4]بدء(ms)، [5]انتهاء(ms)، [6]مستوى، [7]حالة
 */
function handleCleanupExpiredSessions_() {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const { sessionsSheet } = getSheets_();
    const data = sessionsSheet.getDataRange().getValues();
    const nowMs = Date.now();
    const removed = rewriteSheetWithoutRows_(sessionsSheet, data, function (row) {
      const startedAtMs = Number(row[4]) || 0;
      const expiresAtMs = Number(row[5]) || 0;
      const status = String(row[7] || '').trim();
      const stale = (status === 'submitted')
        || (expiresAtMs > 0 && nowMs > expiresAtMs + 3600000)
        || (startedAtMs > 0 && nowMs - startedAtMs > 86400000);
      return !stale;
    });
    try {
      const { auditSheet } = getSheets_();
      const aData = auditSheet.getDataRange().getValues();
      if (aData.length > 1001) {
        const keepAudit = aData.slice(aData.length - 1000);
        auditSheet.getRange(2, 1, aData.length - 1, aData[0].length).clearContent();
        auditSheet.getRange(2, 1, keepAudit.length, aData[0].length).setValues(keepAudit);
      }
    } catch (_) {}
    logAudit_('CLEANUP_SESSIONS', 'ALL', 'تنظيف الجلسات المنتهية: ' + removed);
    return jsonOut_({
      ok: true,
      removedCount: removed,
      remainingSessions: Math.max(0, sessionsSheet.getLastRow() - 1)
    });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}


/**
 * 🛰️ رادار المراقبة الحيّة لغرفة الاختبار (جلسات نشطة + إحصاءات فورية + تنبيهات نزاهة + أحدث التسليمات)
 */
function handleLiveMonitor_(examId) {
  const target = String(examId || '').trim().toUpperCase();
  if (!target) return jsonOut_({ ok: false, message: 'معرّف الاختبار مفقود.' });
  const { examsSheet, resultsSheet, sessionsSheet } = getSheets_();
  const examsData = examsSheet.getDataRange().getValues();
  let examTitle = target, examStatus = 'active';
  for (let i = 1; i < examsData.length; i++) {
    if (String(examsData[i][0]).trim().toUpperCase() === target) {
      examTitle = String(examsData[i][1] || target);
      examStatus = String(examsData[i][5] || 'active');
      break;
    }
  }

  const nowMs = Date.now();
  const sData = sessionsSheet.getDataRange().getValues();
  const activeSessions = [];
  for (let s = sData.length - 1; s >= 1; s--) {
    if (String(sData[s][1]).trim().toUpperCase() !== target) continue;
    if (String(sData[s][7]) !== 'started') continue;
    const endMs = Number(sData[s][5]) || 0;
    activeSessions.push({
      normName: String(sData[s][2] || ''),
      levelId: String(sData[s][6] || ''),
      startedAt: String(sData[s][8] || ''),
      remainingSec: Math.max(0, Math.floor((endMs - nowMs) / 1000)),
      expired: nowMs > endMs
    });
  }

  const rData = resultsSheet.getDataRange().getValues();
  let submittedCount = 0, sumPct = 0, violationsCount = 0, fastGuessCount = 0;
  const latestSubmissions = [];
  for (let r = rData.length - 1; r >= 1; r--) {
    if (String(rData[r][1]).trim().toUpperCase() !== target) continue;
    submittedCount++;
    const pct = Number(rData[r][9]) || 0;
    const viol = Number(rData[r][11]) || 0;
    const codeCol = String(rData[r][5] || '');
    sumPct += pct;
    if (viol > 0) violationsCount++;
    if (codeCol.indexOf('تخمين سريع') !== -1) fastGuessCount++;
    if (latestSubmissions.length < 10) {
      latestSubmissions.push({
        studentName: String(rData[r][3] || ''),
        levelId: detectLevelIdFromLabel_(codeCol),
        score: Number(rData[r][7]) || 0,
        totalPoints: Number(rData[r][8]) || 0,
        percentage: pct,
        violations: viol,
        timeSpentSec: Number(rData[r][12]) || 0,
        submittedAt: String(rData[r][14] || '')
      });
    }
  }

  return jsonOut_({
    ok: true,
    examId: target,
    examTitle: examTitle,
    examStatus: examStatus,
    serverTime: Utilities.formatDate(new Date(nowMs), 'Asia/Damascus', 'HH:mm:ss'),
    activeCount: activeSessions.length,
    submittedCount: submittedCount,
    avgPct: submittedCount > 0 ? Math.round(sumPct / submittedCount) : 0,
    violationsCount: violationsCount,
    fastGuessCount: fastGuessCount,
    activeSessions: activeSessions.slice(0, 40),
    latestSubmissions: latestSubmissions
  });
}

/**
 * 📦 استيراد وتصحيح كود الإنقاذ الميداني للطالب (بلا إنترنت) بصلاحية المعلم مع تصحيح خادمي رسمي 100%
 */
function handleImportOfflineSubmission_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const sub = payload.submission || {};
    const examId = String(sub.examId || '').trim().toUpperCase();
    const studentName = String(sub.studentName || '').trim().replace(/\s+/g, ' ');
    const studentCodeRaw = String(sub.studentCode || '').trim();
    const levelId = String(sub.levelId || '').trim().toUpperCase();
    const deviceToken = String(sub.deviceToken || 'OFFLINE_IMPORT').trim();
    const answers = sub.answers || {};
    const drawnIds = Array.isArray(sub.drawnIds) ? sub.drawnIds.map(String) : [];
    const questionTimings = (sub.questionTimings && typeof sub.questionTimings === 'object') ? sub.questionTimings : {};
    const violations = Number(sub.violations) || 0;
    const timeSpentSec = Math.max(1, Number(sub.timeSpentSec) || 60);

    if (!examId || !studentName) {
      return jsonOut_({ ok: false, message: 'بيانات كود الإنقاذ غير مكتملة (الاختبار أو الاسم مفقود).' });
    }

    const { examsSheet, resultsSheet, sessionsSheet } = getSheets_();
    const exams = examsSheet.getDataRange().getValues();
    let examRow = null;
    for (let i = 1; i < exams.length; i++) {
      if (String(exams[i][0]).trim().toUpperCase() === examId) { examRow = exams[i]; break; }
    }
    if (!examRow) return jsonOut_({ ok: false, message: 'الاختبار (' + examId + ') غير موجود في Google Sheets.' });

    const normName = normalizeArabic_(studentName);
    const rData = resultsSheet.getDataRange().getValues();
    for (let r = 1; r < rData.length; r++) {
      if (String(rData[r][1]).trim().toUpperCase() === examId && String(rData[r][4] || '') === normName) {
        return jsonOut_({ ok: false, message: 'الطالب «' + studentName + '» مسجّل بالفعل في نتائج هذا الاختبار.' });
      }
    }

    const examTitle = String(examRow[1]);
    const antiCheat = safeJsonParse_(examRow[6], {});
    const content = parseExamContent_(examRow[7]);
    let questions = content.questions;
    let resolvedLevelId = '', resolvedLevelLabel = '';
    if (content.isMultiLevel && content.levels.length > 0) {
      let chosen = content.levels.find(function (lv) { return String(lv.id).toUpperCase() === levelId; }) || content.levels[0];
      questions = chosen.questions || [];
      resolvedLevelId = chosen.id || '';
      resolvedLevelLabel = chosen.label + (chosen.ageRange ? (' (' + chosen.ageRange + ')') : '');
    }

    const drawCount = Number(antiCheat.drawCount) || 0;
    if (drawCount > 0 && drawCount < questions.length && drawnIds.length === drawCount) {
      const drawnSet = {};
      drawnIds.forEach(function (d) { drawnSet[String(d)] = true; });
      const filteredQs = questions.filter(function (q, idx) { return drawnSet[String(q.id || (idx + 1))] === true; });
      if (filteredQs.length === drawCount) questions = filteredQs;
    }

    let score = 0, totalPoints = 0;
    const fullReview = [];
    questions.forEach(function (q, idx) {
      const qId = String(q.id || (idx + 1));
      const pts = Number(q.points) || 1;
      totalPoints += pts;
      const studentAns = answers[qId];
      let isCorrect = false, studentDisplay = 'لم يُجب', correctDisplay = '';
      if (q.type === 'short') {
        const expected = normalizeArabic_(q.correctAnswer), given = normalizeArabic_(studentAns);
        const accepted = Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map(normalizeArabic_) : [];
        isCorrect = given !== '' && (isArabicShortAnswerMatch_(given, expected) || accepted.some(function (a) { return isArabicShortAnswerMatch_(given, a); }));
        studentDisplay = studentAns ? String(studentAns) : 'لم يُجب';
        correctDisplay = String(q.correctAnswer || '');
      } else if (q.type === 'order') {
        const expectedArr = Array.isArray(q.items) ? q.items : (Array.isArray(q.options) ? q.options : []);
        const givenArr = Array.isArray(studentAns) ? studentAns : [];
        isCorrect = expectedArr.length > 0 && givenArr.length === expectedArr.length && expectedArr.every(function (v, k) {
          return normalizeArabic_(v) === normalizeArabic_(givenArr[k]);
        });
        studentDisplay = givenArr.length ? givenArr.join(' ← ') : 'لم يُجب';
        correctDisplay = expectedArr.join(' ← ');
      } else if (q.type === 'match') {
        const pairs = Array.isArray(q.pairs) ? q.pairs : [];
        const givenMap = (studentAns && typeof studentAns === 'object') ? studentAns : {};
        isCorrect = pairs.length > 0 && pairs.every(function (p, k) {
          return normalizeArabic_(givenMap[String(k)]) === normalizeArabic_(p.right);
        });
        studentDisplay = pairs.map(function (p, k) { return (p.left || '') + ' = ' + (givenMap[String(k)] || '—'); }).join(' | ');
        correctDisplay = pairs.map(function (p) { return (p.left || '') + ' = ' + (p.right || ''); }).join(' | ');
      } else {
        const expectedIdx = Number(q.correctIndex);
        const givenIdx = (studentAns !== undefined && studentAns !== null && studentAns !== '') ? Number(studentAns) : -1;
        isCorrect = (givenIdx === expectedIdx);
        studentDisplay = (givenIdx >= 0 && q.options && q.options[givenIdx] !== undefined) ? String(q.options[givenIdx]) : 'لم يُجب';
        correctDisplay = (q.options && q.options[expectedIdx] !== undefined) ? String(q.options[expectedIdx]) : '';
      }
      if (isCorrect) score += pts;
      fullReview.push({
        qId: qId, text: q.text, skill: q.skill || '', isCorrect: isCorrect,
        pointsEarned: isCorrect ? pts : 0, pointsPossible: pts,
        timeSec: Number(questionTimings[qId]) || 0,
        studentAnswer: studentDisplay, correctAnswer: correctDisplay, explanation: q.explanation || ''
      });
    });

    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const gradeLabel = getGradeLabel_(percentage);
    const submissionId = 'SOFF_' + Date.now().toString(36).toUpperCase();
    const submittedAt = Utilities.formatDate(new Date(), 'Asia/Damascus', 'yyyy-MM-dd HH:mm:ss');
    let storedCodeCol = resolvedLevelLabel
      ? (studentCodeRaw ? (resolvedLevelLabel + ' | ' + studentCodeRaw) : resolvedLevelLabel)
      : studentCodeRaw;
    const givenSeal = String(sub.hmacSeal || '').trim().toUpperCase();
    const expectedSeal = sub.sessionToken ? computeHmacHex_(String(sub.sessionToken) + '|' + examId + '|' + normName).slice(0, 16) : '';
    const sealTag = (givenSeal && expectedSeal && givenSeal === expectedSeal) ? 'إنقاذ موثّق ✓' : 'إنقاذ ميداني';
    storedCodeCol = (storedCodeCol ? (storedCodeCol + ' | ') : '') + sealTag;

    resultsSheet.appendRow([
      submissionId, examId, sanitizeCell_(examTitle), sanitizeCell_(studentName), sanitizeCell_(normName),
      sanitizeCell_(storedCodeCol), sanitizeCell_(deviceToken),
      score, totalPoints, percentage, gradeLabel, violations, timeSpentSec, capReviewJson_(fullReview), submittedAt
    ]);

    // إغلاق أي جلسة عالقة لهذا الطالب إن وُجدت
    const sData = sessionsSheet.getDataRange().getValues();
    if (sData.length > 1) {
      let sChanged = false;
      const stCol = [];
      for (let s = 1; s < sData.length; s++) {
        if (String(sData[s][1]).trim().toUpperCase() === examId && String(sData[s][2] || '') === normName && String(sData[s][7]) === 'started') {
          stCol.push(['submitted_offline']);
          sChanged = true;
        } else {
          stCol.push([sData[s][7]]);
        }
      }
      if (sChanged) sessionsSheet.getRange(2, 8, stCol.length, 1).setValues(stCol);
    }

    logAudit_('OFFLINE_IMPORT', examId, studentName + ' (' + score + '/' + totalPoints + ' • ' + percentage + '%)');
    return jsonOut_({
      ok: true,
      imported: {
        submissionId: submissionId, examId: examId, examTitle: examTitle, studentName: studentName,
        levelId: resolvedLevelId, score: score, totalPoints: totalPoints, percentage: percentage, gradeLabel: gradeLabel
      }
    });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}


/**
 * [2027 Security] احفظ كلمة مرور المعلم في ScriptProperties المشفّرة بدلاً من تركها في نص الكود
 * شغّل هذه الدالة مرة واحدة بعد تعديل القيمة، أو استمر بالاعتماد على CONFIG.ADMIN_KEY
 */
function setSecureAdminKey(newSecretKey) {
  const k = String(newSecretKey || '').trim();
  if (!k || k.length < 6) throw new Error('يجب أن تكون كلمة المرور 6 أحرف على الأقل.');
  PropertiesService.getScriptProperties().setProperty('TAWHID_ADMIN_KEY', k);
  Logger.log('✅ تم حفظ كلمة المرور في ScriptProperties بأمان تام.');
}

/**
 * [2027 Smart Arabic Grading] مسافة ليفنشتاين للتسامح مع خطأ إملائي طفيف (حرف واحد) في الإجابات القصيرة
 */
function levenshteinDistance_(a, b) {
  const s = String(a || ''), t = String(b || '');
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  if (Math.abs(s.length - t.length) > 2) return 3;
  const prev = [], curr = [];
  for (let j = 0; j <= t.length; j++) prev[j] = j;
  for (let i = 1; i <= s.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s.charAt(i - 1) === t.charAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= t.length; j++) prev[j] = curr[j];
  }
  return prev[t.length];
}

function isArabicShortAnswerMatch_(givenNorm, expectedNorm) {
  if (!givenNorm || !expectedNorm) return false;
  if (givenNorm === expectedNorm) return true;
  if (expectedNorm.length >= 4 && givenNorm.length >= 4) {
    return levenshteinDistance_(givenNorm, expectedNorm) <= 1;
  }
  return false;
}

/**
 * [2027 Drive Hygiene] تنظيف تلقائي لصور وتسجيلات الاختبار المحذوف من Google Drive
 */
function cleanupDriveMediaForExamJson_(rawJsonStr) {
  try {
    const str = String(rawJsonStr || '');
    const ids = str.match(/[?&]id=([a-zA-Z0-9_-]{20,})/g) || [];
    const seen = {};
    ids.forEach(function (m) {
      const fid = m.replace(/^[?&]id=/, '');
      if (fid && !seen[fid]) {
        seen[fid] = true;
        try { DriveApp.getFileById(fid).setTrashed(true); } catch (_) {}
      }
    });
  } catch (_) {}
}


/**
 * [v300 Security] حفظ مفتاح Gemini API مشفّراً في خادم Google حتى لا يغادر الهاتف
 */
function setSecureGeminiKey(geminiApiKey) {
  const k = String(geminiApiKey || '').trim();
  if (!k) throw new Error('مفتاح Gemini فارغ.');
  PropertiesService.getScriptProperties().setProperty('TAWHID_GEMINI_KEY', k);
  Logger.log('✅ تم حفظ مفتاح Gemini في ScriptProperties بأمان.');
}

/**
 * [v300 Security] توقيع HMAC-SHA256 خادمي حقيقي لتوثيق أكواد الإنقاذ الميداني
 */
function getHmacSecret_() {
  const props = PropertiesService.getScriptProperties();
  let sec = props.getProperty('TAWHID_HMAC_SECRET');
  if (!sec) {
    sec = Utilities.getUuid() + '_' + Date.now().toString(36);
    props.setProperty('TAWHID_HMAC_SECRET', sec);
  }
  return sec;
}

function computeHmacHex_(message) {
  const raw = Utilities.computeHmacSha256Signature(String(message || ''), getHmacSecret_());
  return raw.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('').toUpperCase();
}

/**
 * [v300 Automation] تثبيت منظّف يومي تلقائي للجلسات المنتهية كل فجر (3 صباحاً)
 */
function installDailyCleanupTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'handleCleanupExpiredSessions_') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('handleCleanupExpiredSessions_').timeBased().everyDays(1).atHour(3).create();
  Logger.log('✅ تم تفعيل التنظيف التلقائي اليومي للجلسات.');
}

/**
 * [v300 Audit Viewer] استعراض أحدث سجلات التدقيق الإداري داخل تطبيق المعلم
 */
function handleGetAuditLog_(limit) {
  const { auditSheet } = getSheets_();
  const data = auditSheet.getDataRange().getValues();
  const cap = Math.min(100, Number(limit) || 40);
  const logs = [];
  for (let i = data.length - 1; i >= 1 && logs.length < cap; i--) {
    logs.push({ time: String(data[i][0]), action: String(data[i][1]), target: String(data[i][2]), details: String(data[i][3]) });
  }
  return jsonOut_({ ok: true, logs: logs });
}

/**
 * [v300 Cloud Rosters & QBank Sync] مزامنة الصفوف المحفوظة وبنك الأسئلة سحابياً حتى لا تضيع عند تغيير الهاتف
 */
function handleSyncTeacherMeta_(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('بيانات_المعلم');
  if (!sh) {
    sh = ss.insertSheet('بيانات_المعلم');
    sh.setRightToLeft(true);
    sh.appendRow(['المفتاح', 'القيمة_JSON', 'آخر_تحديث']);
  }
  const mode = String(payload.mode || 'get');
  const data = sh.getDataRange().getValues();
  if (mode === 'set') {
    const key = String(payload.key || 'rosters');
    const valStr = JSON.stringify(payload.value || []);
    const nowStr = Utilities.formatDate(new Date(), 'Asia/Damascus', 'yyyy-MM-dd HH:mm');
    let updated = false;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === key) {
        sh.getRange(i + 1, 2, 1, 2).setValues([[valStr, nowStr]]);
        updated = true; break;
      }
    }
    if (!updated) sh.appendRow([key, valStr, nowStr]);
    if (key === 'levelOverrides') {
      try { CacheService.getScriptCache().remove('LEVEL_OVERRIDES_CACHE_V671'); } catch (_) {}
    }
    return jsonOut_({ ok: true, saved: key });
  }
  const out = {};
  for (let i = 1; i < data.length; i++) out[String(data[i][0])] = safeJsonParse_(data[i][1], []);
  return jsonOut_({ ok: true, meta: out });
}

/**
 * [v300 Bulk Regrade] إعادة تصحيح جميع أوراق اختبار معيّن دفعة واحدة عند تعديل مفتاح إجابة سؤال
 */
function handleBulkRegradeExam_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const examId = String(payload.examId || '').trim().toUpperCase();
    const targetQText = normalizeArabic_(payload.questionText || '');
    const acceptedNew = normalizeArabic_(payload.newCorrectAnswer || '');
    if (!examId || !targetQText) return jsonOut_({ ok: false, message: 'بيانات إعادة التصحيح غير مكتملة.' });
    const { resultsSheet } = getSheets_();
    const data = resultsSheet.getDataRange().getValues();
    let affected = 0;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][1]).trim().toUpperCase() !== examId) continue;
      const review = safeJsonParse_(data[i][13], []);
      let changed = false;
      review.forEach(function (it) {
        if (normalizeArabic_(it.text) === targetQText) {
          const ok = acceptedNew ? isArabicShortAnswerMatch_(normalizeArabic_(it.studentAnswer), acceptedNew) : true;
          if (it.isCorrect !== ok) {
            it.isCorrect = ok;
            it.pointsEarned = ok ? (Number(it.pointsPossible) || 1) : 0;
            changed = true;
          }
        }
      });
      if (changed) {
        let sc = 0, tot = 0;
        review.forEach(function (it) { const pp = Number(it.pointsPossible) || 1; tot += pp; if (it.isCorrect) sc += (Number(it.pointsEarned) || pp); });
        const pct = tot > 0 ? Math.round((sc / tot) * 100) : 0;
        data[i][7] = sc;
        data[i][8] = tot;
        data[i][9] = pct;
        data[i][10] = getGradeLabel_(pct);
        data[i][13] = capReviewJson_(review);
        affected++;
      }
    }
    if (affected > 0 && data.length > 1) {
      const scoreCols = [];
      const revCol = [];
      for (let k = 1; k < data.length; k++) {
        scoreCols.push([data[k][7], data[k][8], data[k][9], data[k][10]]);
        revCol.push([data[k][13]]);
      }
      resultsSheet.getRange(2, 8, scoreCols.length, 4).setValues(scoreCols);
      resultsSheet.getRange(2, 14, revCol.length, 1).setValues(revCol);
    }
    logAudit_('BULK_REGRADE', examId, 'affected=' + affected);
    return jsonOut_({ ok: true, affectedCount: affected });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}


/**
 * [v4.1 Security] حماية نقاط دخول وتسليم الطلاب ضد هجمات الإغراق (25 طلب/دقيقة لكل جهاز)
 */
function checkStudentRateLimit_(deviceToken) {
  try {
    const dev = String(deviceToken || 'ANON').slice(0, 40);
    const cache = CacheService.getScriptCache();
    const key = 'ST_RL_' + dev;
    const cnt = (Number(cache.get(key)) || 0) + 1;
    cache.put(key, String(cnt), 60);
    if (cnt > 25) return { ok: false, error: 'RATE_LIMITED', message: 'تم رصد طلبات متكررة جداً من هذا الجهاز. انتظر دقيقة واحدة ثم أعد المحاولة.' };
  } catch (_) {}
  return { ok: true };
}


/**
 * تعديل ودمج اسم طالب في جميع الاختبارات والجلسات بعملية ذرية آمنة
 */
function handleRenameStudent_(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const oldRaw = String(payload.oldName || '').trim().replace(/\s+/g, ' ');
    const newRaw = String(payload.newName || '').trim().replace(/\s+/g, ' ');
    if (!oldRaw || !newRaw) {
      return jsonOut_({ ok: false, error: 'INVALID_NAME', message: 'يجب إدخال الاسم القديم والاسم الجديد.' });
    }
    const oldNorm = normalizeArabic_(oldRaw);
    const newNorm = normalizeArabic_(newRaw);
    const { resultsSheet, sessionsSheet } = getSheets_();

    let updatedResults = 0;
    const rData = resultsSheet.getDataRange().getValues();
    if (rData.length > 1) {
      const nameCols = [];
      for (let i = 1; i < rData.length; i++) {
        const rowNorm = normalizeArabic_(rData[i][4] || rData[i][3] || '');
        if (rowNorm === oldNorm) {
          nameCols.push([sanitizeCell_(newRaw), newNorm]);
          updatedResults++;
        } else {
          nameCols.push([rData[i][3], rData[i][4]]);
        }
      }
      if (updatedResults > 0) {
        resultsSheet.getRange(2, 4, nameCols.length, 2).setValues(nameCols);
      }
    }

    let updatedSessions = 0;
    const sData = sessionsSheet.getDataRange().getValues();
    if (sData.length > 1) {
      const sessCol = [];
      for (let s = 1; s < sData.length; s++) {
        const sNorm = normalizeArabic_(sData[s][2] || '');
        if (sNorm === oldNorm) {
          sessCol.push([newNorm]);
          updatedSessions++;
        } else {
          sessCol.push([sData[s][2]]);
        }
      }
      if (updatedSessions > 0) {
        sessionsSheet.getRange(2, 3, sessCol.length, 1).setValues(sessCol);
      }
    }

    try { SpreadsheetApp.flush(); } catch (_) {}
    logAudit_('RENAME_STUDENT', oldRaw, '-> ' + newRaw + ' (results:' + updatedResults + ', sessions:' + updatedSessions + ')');
    return jsonOut_({
      ok: true,
      oldName: oldRaw,
      newName: newRaw,
      updatedResults: updatedResults,
      updatedSessions: updatedSessions
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * تفعيل عرض الأسئلة التي أخطأ فيها الطالب + التوضيح لجميع الاختبارات السابقة دفعة واحدة بـ setValues()
 */
function handleEnableFeedbackAllExams_() {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const { examsSheet } = getSheets_();
    const data = examsSheet.getDataRange().getValues();
    let updated = 0;
    if (data.length > 1) {
      const antiCol = [];
      for (let i = 1; i < data.length; i++) {
        const examId = String(data[i][0] || '').trim().toUpperCase();
        const ac = safeJsonParse_(data[i][6], {});
        if (ac.showFeedbackAfterSubmit !== true || ac.showExplanation !== true) {
          ac.showFeedbackAfterSubmit = true;
          ac.showExplanation = true;
          updated++;
          invalidateExamCache_(examId);
        }
        antiCol.push([JSON.stringify(ac)]);
      }
      if (updated > 0) {
        examsSheet.getRange(2, 7, antiCol.length, 1).setValues(antiCol);
      }
    }
    try { SpreadsheetApp.flush(); } catch (_) {}
    invalidateExamsListCache_();
    logAudit_('ENABLE_FEEDBACK_ALL', 'ALL_EXAMS', 'updated:' + updated);
    return jsonOut_({ ok: true, updated: updated, total: Math.max(0, data.length - 1) });
  } finally {
    lock.releaseLock();
  }
}
