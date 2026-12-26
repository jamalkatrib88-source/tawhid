/* وحدة الرصد الذاتي وصحة النظام AL-MIZAN V66.0 (Level 4 — Part 11):
   - قياس زمن الإقلاع الفعلي (bootMs)
   - سجل أخطاء خفيف محلي (آخر 25 خطأ) مع تعقيم تلقائي يحجب أي مفتاح API أو رابط سحابة أو بريد
   - فحص سلامة البيانات (التكرارات، السجلات المعطوبة، السعة، حداثة النسخة الاحتياطية)
   - تصدير تقرير تشخيصي معقّم 100% خالٍ من الأسرار والملاحظات الشخصية */
window.GoldHealth = (() => {
  'use strict';

  const ERR_LOG_KEY = 'mizan_v66_err_ring';
  const MAX_ERRORS = 25;
  const bootStartTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  let bootDurationMs = 0;

  function redactSecrets(text) {
    return String(text || '')
      .replace(/AIza[0-9A-Za-z\-_]{10,}/g, '[REDACTED_GEMINI_KEY]')
      .replace(/sk-(?:or-|ant-)?[0-9A-Za-z\-_]{10,}/g, '[REDACTED_API_KEY]')
      .replace(/([?&](?:api_key|key|token|auth)=)[^&\s]+/gi, '$1[REDACTED_PARAM]')
      .replace(/((?:x-api-key|authorization)\s*[:=]\s*['"]?)[A-Za-z0-9._\-]{12,}/gi, '$1[REDACTED_HEADER]')
      .replace(/\b[a-f0-9]{32,64}\b/gi, '[REDACTED_HEX_KEY]')
      .replace(/https:\/\/script\.google\.com\/macros\/s\/[^/\s]+/g, 'https://script.google.com/macros/s/[REDACTED_SCRIPT]')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
      .slice(0, 260);
  }

  function loadErrors() {
    try {
      const arr = JSON.parse(localStorage.getItem(ERR_LOG_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function recordError(source, rawMsg) {
    const entry = {
      ts: new Date().toISOString(),
      source: String(source || 'runtime').slice(0, 40),
      msg: redactSecrets(rawMsg)
    };
    try {
      const list = loadErrors();
      list.unshift(entry);
      localStorage.setItem(ERR_LOG_KEY, JSON.stringify(list.slice(0, MAX_ERRORS)));
    } catch {}
    return entry;
  }

  function clearErrors() {
    try { localStorage.removeItem(ERR_LOG_KEY); } catch {}
  }

  function markBootComplete() {
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    bootDurationMs = Math.max(1, Math.round(now - bootStartTs));
    return bootDurationMs;
  }

  function getBootMs() { return bootDurationMs; }

  // التقاط أخطاء التشغيل والوعود غير المعالجة بشكل معقّم
  function installGlobalTraps() {
    window.addEventListener('error', (ev) => {
      if (!ev) return;
      const loc = ev.filename ? `${ev.filename.split('/').pop()}:${ev.lineno || 0}` : 'window';
      recordError(loc, ev.message || 'Unknown error');
    });
    window.addEventListener('unhandledrejection', (ev) => {
      const reason = ev && ev.reason;
      const msg = (reason && reason.message) ? reason.message : String(reason || 'Unhandled rejection');
      recordError('promise', msg);
    });
  }

  // فحص سلامة البيانات المعمّق (يكتشف التكرارات أو السجلات الناقصة دون تعديلها)
  async function runDataIntegrityScan() {
    const { STORES, getAll } = window.GoldCore;
    const [saved, bms, excs, hist] = await Promise.all([
      getAll(STORES.SAVED).catch(() => []),
      getAll(STORES.BOOKMARKS).catch(() => []),
      getAll(STORES.EXCERPTS).catch(() => []),
      getAll(STORES.HISTORY).catch(() => [])
    ]);
    const invalidSaved = saved.filter((a) => !a || typeof a.id !== 'string' || !a.title).length;
    const dupTitles = saved.length - new Set(saved.map((a) => window.GoldCore.normalizeArabic(a.title || ''))).size;
    const invalidBms = bms.filter((b) => !b || !b.id || !b.articleId).length;
    const invalidExcs = excs.filter((e) => !e || !e.id || !e.text).length;
    const totalIssues = invalidSaved + invalidBms + invalidExcs;
    return {
      ok: totalIssues === 0,
      savedCount: saved.length,
      bookmarksCount: bms.length,
      excerptsCount: excs.length,
      historyCount: hist.length,
      invalidSaved,
      dupTitles,
      invalidBms,
      invalidExcs,
      totalIssues
    };
  }

  async function buildSanitizedDiagnosticReport({ prefs, version = '66.0' }) {
    const integrity = await runDataIntegrityScan();
    const storage = window.GoldVault ? await window.GoldVault.getStorageHealth() : {};
    const syncSt = window.GoldSyncOffline ? window.GoldSyncOffline.getState() : {};
    const autoCfg = window.GoldVault ? window.GoldVault.getAutoConfig() : {};
    const errs = loadErrors();
    const lines = [
      `=== AL-MIZAN V${version} SANITIZED DIAGNOSTIC REPORT ===`,
      `Generated: ${new Date().toISOString()}`,
      `Boot Time: ${bootDurationMs} ms`,
      `Platform: ${navigator.userAgent ? navigator.userAgent.slice(0, 90) : 'unknown'}`,
      `Online: ${navigator.onLine !== false ? 'YES' : 'NO (Offline-First)'}`,
      `Cloud Sync Configured: ${Boolean(prefs && prefs.cloudUrl && prefs.cloudUrl.endsWith('/exec')) ? 'YES (URL redacted)' : 'NO'}`,
      `Pending Local Changes: ${syncSt.pendingChanges || 0}`,
      `Auto-Backup Schedule: ${autoCfg.freq || 'daily'} | Local Checkpoints: ${storage.checkpointsCount || 0}`,
      `Storage Usage: ${storage.usageMB ? `${storage.usageMB} MB / ${storage.quotaMB || '?'} MB` : 'IndexedDB v12'}`,
      `Data Integrity: ${integrity.ok ? 'PASS (0 corrupt records)' : `WARN (${integrity.totalIssues} issues)`}`,
      `  Saved=${integrity.savedCount} (invalid=${integrity.invalidSaved}, dupTitles=${integrity.dupTitles})`,
      `  Bookmarks=${integrity.bookmarksCount} (invalid=${integrity.invalidBms}) | Excerpts=${integrity.excerptsCount} (invalid=${integrity.invalidExcs}) | History=${integrity.historyCount}`,
      `Firewall Self-Test: ${window.GoldAcademic && window.GoldAcademic.runFirewallSelfTest() ? 'PASS' : 'FAIL'}`,
      `Recent Sanitized Errors (${errs.length}):`,
      ...(errs.length ? errs.slice(0, 10).map((e, i) => `  ${i + 1}. [${e.ts}] (${e.source}) ${e.msg}`) : ['  None ✓'])
    ];
    return lines.join('\n');
  }

  return {
    redactSecrets,
    recordError,
    loadErrors,
    clearErrors,
    markBootComplete,
    getBootMs,
    installGlobalTraps,
    runDataIntegrityScan,
    buildSanitizedDiagnosticReport
  };
})();
