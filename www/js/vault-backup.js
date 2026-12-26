/* منظومة الحفظ والنسخ الاحتياطي والتحقق التشفيري AL-MIZAN V65.0 (Pillar 5):
   - بصمة سلامة SHA-256 لكل نسخة احتياطية لكشف أي تلف قبل الاستعادة
   - 3 نطاقات تصدير واضحة: (1) نسخة كاملة  (2) بياناتي المعرفية فقط  (3) الإعدادات فقط (بدون مفاتيح API!)
   - نقاط استعادة تلقائية محلية (حتى 6 لقطات متجددة داخل IndexedDB بدون أي ترحيل مدمر للقاعدة)
   - استعادة آمنة بإنشاء لقطة أمان قبل أي استعادة + فحص توافق الإصدار + تنظيف الكاش المؤقت بأمان */
window.GoldVault = (() => {
  'use strict';

  const { STORES, put, get, getAll, del, CryptoBox } = window.GoldCore;
  const SNAP_PREFIX = 'vault_snap::';
  const AUTO_CFG_KEY = 'mizan_v65_autobackup_cfg';
  const MAX_SNAPSHOTS = 6;

  async function computeSha256Hex(str) {
    const s = String(str || '');
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch {}
    // Fallback deterministic FNV-1a 64-bit-like hex if WebCrypto unavailable
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 2246822519) >>> 0;
    }
    return 'fnv-' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  function getAutoConfig() {
    try {
      const raw = localStorage.getItem(AUTO_CFG_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return { freq: parsed.freq || 'daily', lastAutoTs: Number(parsed.lastAutoTs) || 0 };
    } catch { return { freq: 'daily', lastAutoTs: 0 }; }
  }

  function saveAutoConfig(patch = {}) {
    const next = { ...getAutoConfig(), ...patch };
    try { localStorage.setItem(AUTO_CFG_KEY, JSON.stringify(next)); } catch {}
    return next;
  }

  function sanitizePrefsForExport(prefs, scope) {
    const p = { ...(prefs || {}) };
    if (scope === 'settings') {
    
  // المرحلة 4 (V85.0): تصدير BibTeX / RIS واستعادة مرجع واحد من نسخة احتياطية
  function exportLibraryBibTeX(articles = []) {
    return (articles || []).map((a, idx) => {
      const key = `mizan_${String(a.id || idx + 1).replace(/[^A-Za-z0-9_]/g, '_')}`;
      const yr = String(a.year || '2026').replace(/[^0-9]/g, '') || '2026';
      const title = String(a.title || 'Untitled').replace(/[{}]/g, '');
      const author = String(a.author || 'AL-MIZAN').replace(/[{}]/g, '');
      return `@book{${key},\n  title={${title}},\n  author={${author}},\n  year={${yr}}\n}`;
    }).join('\n\n');
  }
  function exportLibraryRIS(articles = []) {
    return (articles || []).map((a) => [
      'TY  - BOOK',
      `TI  - ${String(a.title || 'Untitled')}`,
      `AU  - ${String(a.author || 'AL-MIZAN')}`,
      `PY  - ${String(a.year || '2026')}`,
      'ER  - '
    ].join('\n')).join('\n\n');
  }
  function extractSingleArticleFromBackup(payload, docId) {
    const d = (payload && payload.data) || payload || {};
    const list = Array.isArray(d.savedArticles) ? d.savedArticles : [];
    return list.find((x) => x && x.id === docId) || null;
  }

  return {
    exportLibraryBibTeX, exportLibraryRIS, extractSingleArticleFromBackup,
        theme: p.theme || '', font: p.font || 'font-naskh', fontSize: p.fontSize || 18,
        lineHeight: p.lineHeight || 1.95, selectedIcon: p.selectedIcon || 'icon-01.png',
        autoSlowNumbers: p.autoSlowNumbers !== false,
        cloudEmail: p.cloudEmail || '', cloudUrl: p.cloudUrl || '',
        pinnedShortcuts: Array.isArray(p.pinnedShortcuts) ? p.pinnedShortcuts : undefined
      };
    }
    if (scope === 'personal') {
      return {
        readIds: Array.isArray(p.readIds) ? p.readIds : [],
        personalNotes: { ...(p.personalNotes || {}) },
        progressMap: { ...(p.progressMap || {}) },
        sm2DueMap: { ...(p.sm2DueMap || {}) },
        scrollPositions: { ...(p.scrollPositions || {}) },
        readingSeconds: Number(p.readingSeconds) || 0,
        listeningSeconds: Number(p.listeningSeconds) || 0
      };
    }
    return p;
  }

  async function buildPortableBackup({ scope = 'full', prefs, savedArticles = [], bookmarksList = [], excerptsList = [], password = '' }) {
    const cleanPrefs = sanitizePrefsForExport(prefs, scope);
    const expPrefs = window.GoldExperience ? window.GoldExperience.getPrefs() : null;
    const studioCfg = window.GoldStudio ? window.GoldStudio.getConfig() : null;
    const customPresets = window.GoldStudio ? window.GoldStudio.getCustomPresets() : [];
    const knowledgeTree = window.GoldEncyclopedia ? window.GoldEncyclopedia.getTree() : null;
    const paraHighlights = window.GoldEncyclopedia ? window.GoldEncyclopedia.getAllHighlightsBackup() : null;
    const dataBlock = scope === 'settings'
      ? { prefs: cleanPrefs, experiencePrefs: expPrefs, studioCfg, customPresets }
      : {
          prefs: cleanPrefs,
          experiencePrefs: expPrefs,
          studioCfg,
          customPresets,
          knowledgeTree,
          paraHighlights,
          savedArticles: (savedArticles || []).map((a) => ({ ...a })),
          bookmarksList: (bookmarksList || []).map((b) => ({ ...b })),
          excerptsList: (excerptsList || []).map((e) => ({ ...e }))
        };

    const canonicalJson = JSON.stringify(dataBlock);
    const hash = await computeSha256Hex(canonicalJson);

    const envelope = {
      app: 'AL-MIZAN',
      schemaVersion: 65,
      scope,
      exportedAt: new Date().toISOString(),
      integrity: { algo: hash.startsWith('fnv-') ? 'FNV64' : 'SHA-256', hash },
      counts: {
        saved: (dataBlock.savedArticles || []).length,
        bookmarks: (dataBlock.bookmarksList || []).length,
        excerpts: (dataBlock.excerptsList || []).length,
        notes: Object.values((cleanPrefs && cleanPrefs.personalNotes) || {}).filter(Boolean).length
      },
      data: dataBlock
    };

    const rawText = JSON.stringify(envelope, null, 2);
    if (password && password.trim()) {
      return await CryptoBox.encryptText(rawText, password.trim());
    }
    return rawText;
  }

  // فحص شامل للنسخة الاحتياطية (الصيغة، التشفير، توافق الإصدار، وبصمة SHA-256) قبل لمس أي بيانات!
  async function inspectBackupPayload(rawText, askPasswordFn) {
    let parsed;
    try { parsed = JSON.parse(String(rawText || '')); }
    catch { throw new Error('الملف تالف أو ليس ملف JSON صالحاً.'); }

    if (parsed && parsed.encrypted) {
      const pass = typeof askPasswordFn === 'function' ? await askPasswordFn() : null;
      if (!pass) throw new Error('تم إلغاء فك التشفير.');
      try {
        parsed = JSON.parse(await CryptoBox.decryptText(parsed, pass));
      } catch {
        throw new Error('كلمة سر فك التشفير غير صحيحة أو الملف معطوب.');
      }
    }

    if (!parsed || typeof parsed !== 'object') throw new Error('بنية النسخة الاحتياطية غير صالحة.');

    // دعم كل من الصيغة الجديدة (V65 envelope) والصيغ السابقة (V45-V64) بتوافق كامل!
    let dataBlock = null;
    let checksumStatus = 'legacy_no_hash';
    let scope = 'full';
    let schemaVersion = 64;
    let exportedAt = parsed.exportedAt || '';

    if (parsed.schemaVersion && parsed.data && typeof parsed.data === 'object') {
      schemaVersion = Number(parsed.schemaVersion) || 65;
      if (schemaVersion > 70) throw new Error(`إصدار النسخة (${schemaVersion}) أحدث من هذا التطبيق.`);
      scope = parsed.scope || 'full';
      dataBlock = parsed.data;
      if (parsed.integrity && parsed.integrity.hash) {
        const recalc = await computeSha256Hex(JSON.stringify(dataBlock));
        if (recalc !== parsed.integrity.hash) {
          checksumStatus = 'corrupted';
          throw new Error('فشل التحقق التشفيري (SHA-256): الملف معدّل أو تالف — تم رفض الاستعادة لحماية بياناتك.');
        }
        checksumStatus = 'verified';
      }
    } else if (parsed.savedArticles || parsed.prefs || parsed.bookmarksList || parsed.excerptsList) {
      dataBlock = {
        prefs: parsed.prefs || null,
        savedArticles: Array.isArray(parsed.savedArticles) ? parsed.savedArticles : [],
        bookmarksList: Array.isArray(parsed.bookmarksList) ? parsed.bookmarksList : [],
        excerptsList: Array.isArray(parsed.excerptsList) ? parsed.excerptsList : []
      };
    } else {
      throw new Error('هذا الملف لا يحتوي على بيانات تطبيق الميزان.');
    }

    // تنقية والتحقق الصارم من سلامة كل سجل قبل الاستعادة (يرفض السجلات المعطوبة بدون إفساد باقي النسخة!)
    const validateBackupRecords = (arr, reqField) => {
      if (!Array.isArray(arr)) return { valid: [], skipped: 0 };
      const valid = [];
      let skipped = 0;
      for (const item of arr) {
        if (item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim() && typeof item[reqField] === 'string' && item[reqField].trim()) {
          valid.push(item);
        } else {
          skipped++;
        }
      }
      return { valid, skipped };
    };

    const sVal = validateBackupRecords(dataBlock.savedArticles, 'title');
    const bVal = validateBackupRecords(dataBlock.bookmarksList, 'articleId');
    const eVal = validateBackupRecords(dataBlock.excerptsList, 'text');
    const cleanData = {
      ...dataBlock,
      savedArticles: sVal.valid,
      bookmarksList: bVal.valid,
      excerptsList: eVal.valid
    };

    const counts = {
      saved: sVal.valid.length,
      bookmarks: bVal.valid.length,
      excerpts: eVal.valid.length,
      skippedCorrupt: sVal.skipped + bVal.skipped + eVal.skipped,
      notes: Object.values((cleanData.prefs && cleanData.prefs.personalNotes) || {}).filter(Boolean).length
    };

    return { scope, schemaVersion, exportedAt, checksumStatus, counts, data: cleanData };
  }

  // حفظ نقطة استعادة محلية تلقائية (Checkpoint) داخل IndexedDB مع تدوير آخر 6 لقطات
  async function createLocalCheckpoint({ reason = 'لقطة تلقائية', prefs, savedArticles = [], bookmarksList = [], excerptsList = [] }) {
    const ts = Date.now();
    const key = `${SNAP_PREFIX}${ts}`;
    const snap = {
      key,
      isVaultSnapshot: true,
      ts,
      reason,
      counts: {
        saved: (savedArticles || []).length,
        bookmarks: (bookmarksList || []).length,
        excerpts: (excerptsList || []).length,
        notes: Object.values((prefs && prefs.personalNotes) || {}).filter(Boolean).length
      },
      data: {
        prefs: sanitizePrefsForExport(prefs, 'full'),
        savedArticles: (savedArticles || []).map((a) => ({ ...a })),
        bookmarksList: (bookmarksList || []).map((b) => ({ ...b })),
        excerptsList: (excerptsList || []).map((e) => ({ ...e }))
      },
      updatedAt: ts
    };
    await put(STORES.AI_CACHE, snap);

    // تدوير اللقطات القديمة (الاحتفاظ بأحدث MAX_SNAPSHOTS فقط)
    const all = await listLocalCheckpoints();
    for (const old of all.slice(MAX_SNAPSHOTS)) {
      await del(STORES.AI_CACHE, old.key).catch(() => {});
    }
    return snap;
  }

  async function listLocalCheckpoints() {
    const all = await getAll(STORES.AI_CACHE).catch(() => []);
    return all
      .filter((x) => x && typeof x.key === 'string' && x.key.startsWith(SNAP_PREFIX))
      .sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }

  async function getLocalCheckpoint(key) {
    return await get(STORES.AI_CACHE, key).catch(() => null);
  }

  async function deleteLocalCheckpoint(key) {
    await del(STORES.AI_CACHE, key);
  }

  async function maybeRunScheduledAutoCheckpoint(stateProvider) {
    const cfg = getAutoConfig();
    if (cfg.freq === 'off') return false;
    const intervalMs = cfg.freq === 'weekly' ? 7 * 86400000 : 86400000;
    if (Date.now() - cfg.lastAutoTs < intervalMs) return false;
    const st = stateProvider();
    const hasMeaningfulData = (st.savedArticles && st.savedArticles.length) ||
      (st.bookmarksList && st.bookmarksList.length) ||
      (st.excerptsList && st.excerptsList.length) ||
      Object.keys((st.prefs && st.prefs.personalNotes) || {}).length > 0;
    if (!hasMeaningfulData) return false;
    await createLocalCheckpoint({ reason: cfg.freq === 'weekly' ? 'نسخة أسبوعية تلقائية' : 'نسخة يومية تلقائية', ...st });
    saveAutoConfig({ lastAutoTs: Date.now() });
    return true;
  }

  async function getStorageHealth() {
    const [saved, rawFiles, bms, excs, sc, ac] = await Promise.all([
      getAll(STORES.SAVED).catch(() => []),
      getAll(STORES.RAW_FILES).catch(() => []),
      getAll(STORES.BOOKMARKS).catch(() => []),
      getAll(STORES.EXCERPTS).catch(() => []),
      getAll(STORES.SEARCH_CACHE).catch(() => []),
      getAll(STORES.AI_CACHE).catch(() => [])
    ]);
    const snaps = ac.filter((x) => x && typeof x.key === 'string' && x.key.startsWith(SNAP_PREFIX));
    const trashItems = ac.filter((x) => x && typeof x.key === 'string' && x.key.startsWith(TRASH_PREFIX));
    const disposableAiCache = Math.max(0, ac.length - snaps.length - trashItems.length);
    let usageMB = null, quotaMB = null;
    try {
      if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        if (est && typeof est.usage === 'number') usageMB = (est.usage / 1048576).toFixed(2);
        if (est && typeof est.quota === 'number') quotaMB = (est.quota / 1048576).toFixed(0);
      }
    } catch {}
    return {
      savedCount: saved.length,
      rawPdfCount: rawFiles.length,
      bookmarksCount: bms.length,
      excerptsCount: excs.length,
      checkpointsCount: snaps.length,
      cacheCount: sc.length + disposableAiCache,
      usageMB,
      quotaMB
    };
  }

  // تنظيف الكاش المؤقت فقط (لا يمس أي كتاب محفوظ أو ملاحظة أو اقتباس أو نقطة استعادة أبداً!)

  // ==================== سلة المحذوفات المؤقتة 7 أيام (7-Day Soft-Delete Recycle Bin — البند 90) ====================
  const TRASH_PREFIX = 'trash_v71::';
  const TRASH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

  async function moveToTrash({ storeName, item, label = '' }) {
    if (!storeName || !item) return null;
    const now = Date.now();
    const rec = {
      key: `${TRASH_PREFIX}${now}_${Math.random().toString(36).slice(2, 6)}`,
      isTrashItem: true,
      storeName,
      item,
      label: String(label || item.title || item.label || item.articleTitle || 'عنصر محذوف').slice(0, 90),
      deletedAt: now,
      expiresAt: now + TRASH_TTL_MS,
      updatedAt: now
    };
    await put(STORES.AI_CACHE, rec);
    return rec;
  }

  async function listTrash() {
    const now = Date.now();
    const all = await getAll(STORES.AI_CACHE).catch(() => []);
    const active = [];
    for (const r of all) {
      if (!r || typeof r.key !== 'string' || !r.key.startsWith(TRASH_PREFIX)) continue;
      if (r.expiresAt && r.expiresAt <= now) {
        await del(STORES.AI_CACHE, r.key).catch(() => {});
      } else {
        active.push(r);
      }
    }
    return active.sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0));
  }

  async function restoreFromTrash(trashKey) {
    const rec = await get(STORES.AI_CACHE, trashKey).catch(() => null);
    if (!rec || !rec.storeName || !rec.item) return false;
    await put(rec.storeName, rec.item);
    await del(STORES.AI_CACHE, trashKey).catch(() => {});
    return true;
  }

  async function emptyTrash() {
    const items = await listTrash();
    for (const it of items) await del(STORES.AI_CACHE, it.key).catch(() => {});
    return items.length;
  }

  async function clearDisposableCacheSafely() {
    const [sc, ac] = await Promise.all([
      getAll(STORES.SEARCH_CACHE).catch(() => []),
      getAll(STORES.AI_CACHE).catch(() => [])
    ]);
    let removed = 0;
    for (const r of sc) { if (r && r.key) { await del(STORES.SEARCH_CACHE, r.key).catch(() => {}); removed++; } }
    for (const r of ac) {
      if (r && r.key && !String(r.key).startsWith(SNAP_PREFIX) && !String(r.key).startsWith(TRASH_PREFIX) && !String(r.key).startsWith('trans_v4_')) {
        await del(STORES.AI_CACHE, r.key).catch(() => {});
        removed++;
      }
    }
    if (window.GoldAcademic && window.GoldAcademic.clearMemoryCache) window.GoldAcademic.clearMemoryCache();
    return removed;
  }


  // #96 مدير المساحة التفصيلي: يحسب الحجم الحقيقي لكل مخزن ولكل ملف PDF أصلي ويتيح تحرير الأصل الثنائي دون فقدان النص والملاحظات
  function approxBytes(arr) {
    try { return new Blob([JSON.stringify(arr || [])]).size; } catch { return 0; }
  }

  async function getDetailedStorageBreakdown() {
    const [saved, rawFiles, bms, excs, sc, ac] = await Promise.all([
      getAll(STORES.SAVED).catch(() => []),
      getAll(STORES.RAW_FILES).catch(() => []),
      getAll(STORES.BOOKMARKS).catch(() => []),
      getAll(STORES.EXCERPTS).catch(() => []),
      getAll(STORES.SEARCH_CACHE).catch(() => []),
      getAll(STORES.AI_CACHE).catch(() => [])
    ]);
    const rawTotalBytes = rawFiles.reduce((s, r) => s + (Number(r && r.size) || (r && r.data ? r.data.byteLength : 0) || 0), 0);
    const savedBytes = approxBytes(saved);
    const cacheBytes = approxBytes(sc) + approxBytes(ac);
    const notesBytes = approxBytes(bms) + approxBytes(excs);
    const largestRaw = [...rawFiles]
      .map((r) => ({ id: r.id, name: r.name || 'ملف أصلي', sizeBytes: Number(r.size) || (r.data ? r.data.byteLength : 0) || 0, fsPath: r.fsPath || '' }))
      .sort((a, b) => b.sizeBytes - a.sizeBytes)
      .slice(0, 8);
    return {
      rawCount: rawFiles.length,
      rawMB: (rawTotalBytes / 1048576).toFixed(2),
      savedMB: (savedBytes / 1048576).toFixed(2),
      cacheMB: (cacheBytes / 1048576).toFixed(2),
      notesMB: (notesBytes / 1048576).toFixed(2),
      totalMB: ((rawTotalBytes + savedBytes + cacheBytes + notesBytes) / 1048576).toFixed(2),
      largestRaw
    };
  }

  async function deleteRawBinaryKeepText(rawId) {
    if (!rawId) return false;
    const rec = await get(STORES.RAW_FILES, rawId).catch(() => null);
    if (rec && rec.fsPath && NativeBinFS) {
      await NativeBinFS.removeBinary(rec.fsPath).catch(() => {});
    }
    await del(STORES.RAW_FILES, rawId);
    return true;
  }


  // #5 محوّل تخزين ثنائي تدريجي على نظام ملفات أندرويد (@capacitor/filesystem) مع عودة شفافة 100% إلى IndexedDB
  const NativeBinFS = (() => {
    const DIR = 'mizan_raw';
    function getFs() {
      const cap = window.Capacitor;
      return (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() && cap.Plugins && cap.Plugins.Filesystem)
        ? cap.Plugins.Filesystem : null;
    }
    function abToBase64(buf) {
      const u8 = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
      return btoa(bin);
    }
    function base64ToAb(b64) {
      const bin = atob(String(b64 || ''));
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8.buffer;
    }
    return {
      isAvailable: () => Boolean(getFs()),
      async writeBinary(id, arrayBuffer) {
        const fs = getFs();
        if (!fs || !arrayBuffer) return null;
        const safeId = String(id || '').replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${DIR}/${safeId}.bin`;
        await fs.writeFile({ path, data: abToBase64(arrayBuffer), directory: 'DATA', recursive: true });
        return path;
      },
      async readBinary(fsPath) {
        const fs = getFs();
        if (!fs || !fsPath) return null;
        const res = await fs.readFile({ path: fsPath, directory: 'DATA' });
        return (res && res.data) ? base64ToAb(res.data) : null;
      },
      async removeBinary(fsPath) {
        const fs = getFs();
        if (!fs || !fsPath) return false;
        await fs.deleteFile({ path: fsPath, directory: 'DATA' }).catch(() => {});
        return true;
      }
    };
  })();

  return {
    NativeBinFS, computeSha256Hex, getDetailedStorageBreakdown, deleteRawBinaryKeepText,
    getAutoConfig,
    saveAutoConfig,
    buildPortableBackup,
    inspectBackupPayload,
    createLocalCheckpoint,
    listLocalCheckpoints,
    getLocalCheckpoint,
    deleteLocalCheckpoint,
    maybeRunScheduledAutoCheckpoint,
    getStorageHealth,
    clearDisposableCacheSafely,
    moveToTrash,
    listTrash,
    restoreFromTrash,
    emptyTrash
  };
})();
