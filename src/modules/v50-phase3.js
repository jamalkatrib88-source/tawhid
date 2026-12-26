/* =========================================================================
   V50.0 PHASE 3 — TITAN VAULT ENGINE (DATA, GZIP, KEYSTORE, DIFF & CLARITY)
   Covers:
    - #5  Schema Migrations Registry (v1.4 -> v1.5 -> v2.0)
    - #24 OfficesStoreDAO (IndexedDB v2 SQL-like indexed query layer)
    - #26 Wi-Fi-Only Smart Cloud Sync Guard
    - #27 Native gzip Compression / Decompression (CompressionStream)
    - #29 Periodic Auto-Export to Documents/Offices11 (Capacitor Filesystem)
    - #30 Visual Diff Comparison Modal before Restore
    - #31 Rolling Weekly Cloud Snapshots Metadata
    - #32 Smart Partial Month Merge Import
    - #33 AndroidKeyStore Hardware Vault Bridge (OfficesVaultPlugin)
    - #34 Annual Archive Tool (Freeze Completed Year)
    - #37 Admin 4-Card Quick Hub
    - #41 Curated 5 Recommended Themes Bar
   ========================================================================= */

const V50_SCHEMA_VERSION = "2.0";
const V50_DEFAULT_PREFS = {
  wifiOnlySync: false,
  gzipCloudSync: true,
  autoDocsBackup: true,
  lastDocsBackupDate: "",
  hardwareVaultSaved: false
};

function v50Prefs() {
  if (!PREFS.v50 || typeof PREFS.v50 !== "object") {
    PREFS.v50 = { ...V50_DEFAULT_PREFS };
  }
  return { ...V50_DEFAULT_PREFS, ...PREFS.v50 };
}

function v50SetPref(key, val) {
  PREFS.v50 = { ...v50Prefs(), [key]: val };
  savePrefs();
}

// =========================================================================
// #5 SCHEMA MIGRATIONS REGISTRY (v1.4 -> v1.5 -> v2.0)
// =========================================================================
function v50RunSchemaMigrations() {
  if (!DB || typeof DB !== "object") return;
  const curVer = String(DB.schemaVersion || "1.4");
  if (curVer === V50_SCHEMA_VERSION) return;

  // Capture safety snapshot before mutating schema
  if (typeof v48CaptureDailySnapshot === "function") {
    v48CaptureDailySnapshot(false);
  }
  const applied = [];
  if (curVer < "1.5") {
    if (!DB._revLog || typeof DB._revLog !== "object") DB._revLog = {};
    if (!Array.isArray(DB.focusLogs)) DB.focusLogs = [];
    if (!Array.isArray(DB.savingsGoals)) DB.savingsGoals = [];
    applied.push("1.4->1.5");
  }
  if (curVer < "2.0") {
    if (!DB.archivedYears || typeof DB.archivedYears !== "object") DB.archivedYears = {};
    if (!Array.isArray(DB.weeklySnapshotsMeta)) DB.weeklySnapshotsMeta = [];
    DB.schemaVersion = V50_SCHEMA_VERSION;
    applied.push("1.5->2.0");
  }
  if (applied.length) {
    if (typeof logDiag === "function") logDiag("MIGRATE", "Schema upgraded: " + applied.join(", "));
    if (typeof saveDB === "function") saveDB(true);
  }
}

// =========================================================================
// #24 SQL-LIKE INDEXED DAO OVER STRUCTURED INDEXEDDB
// =========================================================================
const OfficesStoreDAO = {
  async queryHabitRange(startISO, endISO) {
    try {
      const idb = await openV48StructuredIDB();
      return await new Promise((resolve) => {
        const tx = idb.transaction("habitLogs", "readonly");
        const range = IDBKeyRange.bound(startISO, endISO);
        const req = tx.objectStore("habitLogs").getAll(range);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch (e) {
      return Object.entries(DB.habitLogs || {})
        .filter(([d]) => d >= startISO && d <= endISO)
        .map(([date, val]) => ({ date, ...val }));
    }
  },
  async countRecords() {
    return {
      habitDays: Object.keys(DB.habitLogs || {}).length,
      taskDays: Object.keys(DB.taskLogs || {}).length,
      spending: (DB.spending || []).length,
      focus: (DB.focusLogs || []).length,
      archivedYears: Object.keys(DB.archivedYears || {}).length
    };
  }
};

// =========================================================================
// #27 NATIVE GZIP COMPRESSION / DECOMPRESSION (CompressionStream)
// =========================================================================
function v50HasGzipSupport() {
  return typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";
}

async function v50GzipToBase64(textStr) {
  if (!v50HasGzipSupport()) return null;
  const stream = new Blob([textStr]).stream().pipeThrough(new CompressionStream("gzip"));
  const buf = await new Response(stream).arrayBuffer();
  const u8 = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  }
  return {
    b64: btoa(bin),
    rawBytes: textStr.length,
    gzBytes: u8.length,
    ratioPct: Math.max(1, Math.round((1 - u8.length / Math.max(1, textStr.length)) * 100))
  };
}

async function v50GunzipFromBase64(b64) {
  if (!v50HasGzipSupport()) throw new Error("GZIP_UNSUPPORTED");
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).text();
}

async function v50ExportCompressedBackup() {
  const payload = typeof buildCloudSyncPayload === "function" ? buildCloudSyncPayload() : DB;
  const rawStr = JSON.stringify(payload);
  const gz = await v50GzipToBase64(rawStr);
  if (!gz) {
    showToast("المتصفح لا يدعم gzip — سيتم التصدير بصيغة JSON العادية");
    if (typeof exportJSON === "function") return exportJSON();
    return;
  }
  const envelope = JSON.stringify({
    format: "offices11_gzip_v50",
    ver: APP_VERSION,
    date: getTodayISO(),
    rawBytes: gz.rawBytes,
    gzBytes: gz.gzBytes,
    data: gz.b64
  });
  PREFS.lastBackupDate = getTodayISO();
  savePrefs();
  if (typeof saveOrShareFile === "function") {
    await saveOrShareFile(
      envelope,
      `Offices11_${APP_VERSION_SHORT}_Compact_${getTodayISO()}.off11gz.json`,
      "application/json;charset=utf-8",
      `نسخة مضغوطة (توفير ${gz.ratioPct}% من الحجم)`
    );
  }
  showToast(`🗜️ تم ضغط النسخة بنسبة ${gz.ratioPct}% (${(gz.gzBytes/1024).toFixed(1)}KB بدل ${(gz.rawBytes/1024).toFixed(1)}KB)`);
}

// =========================================================================
// #26 WI-FI ONLY SYNC GUARD
// =========================================================================
function v50IsWifiConnected() {
  const conn = navigator && (navigator.connection || navigator.mozConnection || navigator.webkitConnection);
  if (!conn) return true; // If API unavailable, do not block user
  if (conn.type) return conn.type === "wifi" || conn.type === "ethernet";
  return true;
}

// =========================================================================
// #29 PERIODIC AUTO-EXPORT TO Documents/Offices11 (ANDROID FILESYSTEM)
// =========================================================================
async function v50ExportToDocumentsAuto(manual = false) {
  const cap = window.Capacitor;
  const fsPlug = cap && cap.Plugins && cap.Plugins.Filesystem;
  if (!fsPlug || typeof fsPlug.writeFile !== "function") {
    if (manual) showToast("📁 التصدير التلقائي لمجلد Documents يعمل داخل تطبيق أندرويد المثبّت");
    return false;
  }
  const today = getTodayISO();
  if (!manual) {
    if (!v50Prefs().autoDocsBackup) return false;
    if (v50Prefs().lastDocsBackupDate === today) return false;
  }
  try {
    const payload = typeof buildCloudSyncPayload === "function" ? buildCloudSyncPayload() : DB;
    await fsPlug.writeFile({
      path: "Offices11/auto_backup_latest.json",
      data: JSON.stringify(payload),
      directory: "DOCUMENTS",
      encoding: "utf8",
      recursive: true
    });
    v50SetPref("lastDocsBackupDate", today);
    if (typeof logDiag === "function") logDiag("DOCS_BK", "Saved Documents/Offices11/auto_backup_latest.json");
    if (manual) {
      hapticTap("success");
      showToast("📁 تم حفظ النسخة في مجلد Documents/Offices11 بنجاح ✓");
    }
    return true;
  } catch (e) {
    if (manual) showToast("⚠ تعذّر الكتابة في Documents — استخدم زر المشاركة JSON");
    return false;
  }
}

// =========================================================================
// #33 ANDROID KEYSTORE HARDWARE VAULT BRIDGE (OfficesVaultPlugin)
// =========================================================================
function getOfficesVaultPlugin() {
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) return null;
  return (cap.Plugins && cap.Plugins.OfficesVault) || null;
}

async function v50SavePassToHardwareVault() {
  const plug = getOfficesVaultPlugin();
  if (!plug || typeof plug.storeSecret !== "function") {
    showToast("🔐 خزنة Android Keystore تعمل داخل تطبيق أندرويد المثبّت فقط");
    return;
  }
  if (!CLOUD_PASS_CACHE) {
    showToast("أدخل كلمة مرور التشفير أولاً من زر «ضبط كلمة مرور الجلسة»");
    return;
  }
  try {
    await plug.storeSecret({ key: "cloud_pass", value: CLOUD_PASS_CACHE });
    v50SetPref("hardwareVaultSaved", true);
    hapticTap("success");
    showToast("🔐 تم حفظ كلمة المرور داخل شريحة Android Keystore بأمان ✓");
    render();
  } catch (e) {
    showToast("⚠ تعذّر الحفظ في Android Keystore");
  }
}

async function v50UnlockPassFromHardwareVault(silent = false) {
  const plug = getOfficesVaultPlugin();
  if (!plug || typeof plug.retrieveSecret !== "function") return false;
  try {
    const res = await plug.retrieveSecret({ key: "cloud_pass" });
    if (res && res.found && res.value) {
      CLOUD_PASS_CACHE = res.value;
      if (!silent) {
        hapticTap("success");
        showToast("🔓 تم استرجاع مفتاح التشفير من Android Keystore تلقائياً ✓");
        render();
      }
      return true;
    }
  } catch (e) {}
  return false;
}

// =========================================================================
// #30 VISUAL DIFF COMPARISON BEFORE RESTORE + #32 PARTIAL MONTH MERGE
// =========================================================================
function v50ComputeVisualDiff(localDB, incDB) {
  const lH = (localDB && localDB.habitLogs) || {};
  const rH = (incDB && incDB.habitLogs) || {};
  const lT = (localDB && localDB.taskLogs) || {};
  const rT = (incDB && incDB.taskLogs) || {};
  const lSpIds = new Set(((localDB && localDB.spending) || []).map(x => x && x.id));
  const rSp = (incDB && incDB.spending) || [];

  let newHabitDays = 0, overlapHabitDays = 0, newTaskDays = 0, newSpending = 0;
  for (const d of Object.keys(rH)) {
    if (!lH[d]) newHabitDays++;
    else overlapHabitDays++;
  }
  for (const d of Object.keys(rT)) {
    if (!lT[d]) newTaskDays++;
  }
  for (const s of rSp) {
    if (s && s.id && !lSpIds.has(s.id)) newSpending++;
  }
  const months = [...new Set([...Object.keys(rH), ...Object.keys(rT)].map(d => d.slice(0, 7)))].sort().reverse();
  return { newHabitDays, overlapHabitDays, newTaskDays, newSpending, totalRemoteDays: Object.keys(rH).length, months };
}

let _V50_PENDING_MERGE_OBJ = null;

function v50OpenPartialMergeModal() {
  openEditorModal("🧩 استيراد ودمج جزئي مع مقارنة بصرية (Visual Diff)", `
    <div class="small-note" style="margin-bottom:9px;">اختر ملف نسخة احتياطية (JSON عادي أو مضغوط <code>.off11gz.json</code>) لمعاينة الفروقات الدقيقة ودمج شهر واحد أو السجلات الجديدة فقط دون مسح بقية بياناتك.</div>
    <input type="file" id="v50PartialFile" accept=".json,application/json" onchange="v50InspectMergeFile(event)" style="margin-bottom:10px;">
    <div id="v50DiffPreviewHost"></div>
  `);
}

async function v50InspectMergeFile(evt) {
  const file = evt && evt.target && evt.target.files && evt.target.files[0];
  if (!file) return;
  const host = document.getElementById("v50DiffPreviewHost");
  try {
    let txt = await file.text();
    let parsed = JSON.parse(txt);
    if (parsed && parsed.format === "offices11_gzip_v50" && parsed.data) {
      const gunzipped = await v50GunzipFromBase64(parsed.data);
      parsed = JSON.parse(gunzipped);
    }
    if (!parsed || typeof parsed !== "object" || (!parsed.habitLogs && !parsed.taskLogs && !parsed.spending)) {
      if (host) host.innerHTML = `<div class="enc-warn-box">⚠ الملف غير صالح أو لا يحتوي على سجلات منظومة المكاتب.</div>`;
      return;
    }
    _V50_PENDING_MERGE_OBJ = parsed;
    const diff = v50ComputeVisualDiff(DB, parsed);
    if (host) {
      host.innerHTML = `
        <div class="v50-diff-grid">
          <div class="v50-diff-box"><span>أيام عادات جديدة</span><b style="color:var(--green);">+${diff.newHabitDays}</b></div>
          <div class="v50-diff-box"><span>أيام مشتركة</span><b>${diff.overlapHabitDays}</b></div>
          <div class="v50-diff-box"><span>أيام مهام جديدة</span><b style="color:var(--blue);">+${diff.newTaskDays}</b></div>
          <div class="v50-diff-box"><span>بنود إنفاق جديدة</span><b style="color:var(--accent);">+${diff.newSpending}</b></div>
        </div>
        <div class="field-group">
          <label class="flbl">نطاق الدمج الجزئي</label>
          <select id="v50MergeScope">
            <option value="ALL">دمج كل السجلات الجديدة فقط (آمن — لا يحذف شيئاً)</option>
            ${diff.months.map(m => `<option value="${escHtml(m)}">دمج شهر ${escHtml(m)} فقط</option>`).join("")}
          </select>
        </div>
        <button class="btn green full" onclick="v50ExecutePartialMerge()">✓ اعتماد الدمج الآن</button>
      `;
    }
  } catch (e) {
    if (host) host.innerHTML = `<div class="enc-warn-box">⚠ تعذّرت قراءة الملف: ${escHtml(e && e.message ? e.message : e)}</div>`;
  }
}

function v50ExecutePartialMerge() {
  if (!_V50_PENDING_MERGE_OBJ) return;
  const scope = (document.getElementById("v50MergeScope") && document.getElementById("v50MergeScope").value) || "ALL";
  const src = _V50_PENDING_MERGE_OBJ;
  captureUndoSnapshot("دمج جزئي (" + scope + ")");
  let added = 0;

  for (const [d, log] of Object.entries(src.habitLogs || {})) {
    if (scope !== "ALL" && !d.startsWith(scope)) continue;
    if (!DB.habitLogs[d]) { DB.habitLogs[d] = JSON.parse(JSON.stringify(log)); added++; }
  }
  for (const [d, tlog] of Object.entries(src.taskLogs || {})) {
    if (scope !== "ALL" && !d.startsWith(scope)) continue;
    if (!DB.taskLogs[d]) { DB.taskLogs[d] = JSON.parse(JSON.stringify(tlog)); added++; }
  }
  const exSp = new Set((DB.spending || []).map(x => x && x.id));
  for (const s of (src.spending || [])) {
    if (!s || !s.id || exSp.has(s.id)) continue;
    if (scope !== "ALL" && !String(s.date || "").startsWith(scope)) continue;
    DB.spending.push(JSON.parse(JSON.stringify(s)));
    added++;
  }

  _V50_PENDING_MERGE_OBJ = null;
  saveDB(false);
  closeEditorModal();
  hapticTap("success");
  showUndoToast(`🧩 تم دمج ${added} سجل جديد بنجاح (${scope === "ALL" ? "كامل" : scope})`);
  render();
}

// =========================================================================
// #34 ANNUAL ARCHIVE TOOL (FREEZE COMPLETED YEAR)
// =========================================================================
function v50OpenAnnualArchiveModal() {
  const curYear = getTodayISO().slice(0, 4);
  const years = [...new Set(Object.keys(DB.habitLogs || {}).map(d => d.slice(0, 4)))].sort().reverse();
  const archived = DB.archivedYears || {};
  openEditorModal("📦 أرشفة السنوات المنتهية (Annual Archive)", `
    <div class="small-note" style="margin-bottom:9px;">صدّر سجل أي سنة منتهية كملف أرشيف مستقل مع حفظ ملخصها الإحصائي داخل التطبيق لتبقى قاعدة البيانات خفيفة وسريعة لسنوات طويلة.</div>
    ${years.map(yr => {
      const cnt = Object.keys(DB.habitLogs || {}).filter(d => d.startsWith(yr)).length;
      const isCur = yr === curYear;
      return `<div class="v48-snap-row">
        <div>
          <b>سنة ${yr} ${isCur ? '<span class="badge blue">الحالية</span>' : ''}</b>
          <div class="small-note">${cnt} يوم عادات مسجّل${archived[yr] ? ' • مؤرشفة سابقاً ✓' : ''}</div>
        </div>
        <button class="btn xs secondary" onclick="v50ExportYearArchive('${yr}')">📤 تصدير أرشيف</button>
      </div>`;
    }).join("") || `<div class="small-note">لا توجد سنوات مسجّلة بعد.</div>`}
  `);
}

async function v50ExportYearArchive(yr) {
  const hLogs = {}, tLogs = {};
  Object.entries(DB.habitLogs || {}).forEach(([d, v]) => { if (d.startsWith(yr)) hLogs[d] = v; });
  Object.entries(DB.taskLogs || {}).forEach(([d, v]) => { if (d.startsWith(yr)) tLogs[d] = v; });
  const sp = (DB.spending || []).filter(s => String(s.date || "").startsWith(yr));
  const vals = Object.keys(hLogs).map(d => getDayHabitsWeighted(d, false)).filter(v => v !== null);
  const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : 0;

  if (!DB.archivedYears || typeof DB.archivedYears !== "object") DB.archivedYears = {};
  DB.archivedYears[yr] = { archivedAt: Date.now(), days: Object.keys(hLogs).length, avgHabits: Math.round(avg * 1000) / 1000, spendingCount: sp.length };
  saveDB(true);

  const archiveJson = JSON.stringify({ archiveYear: yr, exportedAt: getTodayISO(), summary: DB.archivedYears[yr], habitLogs: hLogs, taskLogs: tLogs, spending: sp }, null, 2);
  if (typeof saveOrShareFile === "function") {
    await saveOrShareFile(archiveJson, `Offices11_Archive_${yr}.json`, "application/json;charset=utf-8", `أرشيف سنة ${yr}`);
  }
  showToast(`📦 تم تصدير أرشيف سنة ${yr} (${Object.keys(hLogs).length} يوماً)`);
  v50OpenAnnualArchiveModal();
}

// =========================================================================
// #37 ADMIN 4-CARD QUICK HUB + #41 CURATED 5 THEMES BAR
// =========================================================================
function v50ApplyCuratedTheme(presetKey, darkMode) {
  PREFS.autoTheme = false;
  PREFS.theme = darkMode ? "dark" : "light";
  PREFS.uiStylePreset = presetKey;
  savePrefs();
  hapticTap("light");
  showToast("🎨 تم تطبيق الثيم المُوصى به");
  render();
}

function renderV50Admin4CardHub() {
  const sub = STATE.rulesSubTab || "offices";
  const g1 = ["offices", "habits", "rules", "lists", "logs", "spending", "proposals"].includes(sub);
  const g2 = ["appearance", "audio_hub"].includes(sub);
  const g3 = ["cloud", "sync"].includes(sub);
  const g4 = ["settings"].includes(sub);
  return `<div class="v50-admin-hub" aria-label="مركز الإدارة الموحّد">
    <button type="button" class="v50-hub-card ${g1?'active':''}" onclick="STATE.rulesSubTab='offices';render()">
      <b>🏛️ البنية والمنظومة</b>
      <span>المكاتب، العادات، القواعد، بيت المال</span>
    </button>
    <button type="button" class="v50-hub-card ${g2?'active':''}" onclick="STATE.rulesSubTab='appearance';render()">
      <b>🎨 المظهر والصوت</b>
      <span>الثيمات، الأيقونات الـ 23، الودجات</span>
    </button>
    <button type="button" class="v50-hub-card ${g3?'active':''}" onclick="STATE.rulesSubTab='sync';render()">
      <b>☁️ المزامنة والنسخ</b>
      <span>gzip، الدمج الجزئي، Google Drive</span>
    </button>
    <button type="button" class="v50-hub-card ${g4?'active':''}" onclick="STATE.rulesSubTab='settings';render()">
      <b>🔐 الأمان والتشخيص</b>
      <span>القفل، Keystore، الإعدادات، الفحص</span>
    </button>
  </div>`;
}

function renderV50CuratedThemesBar() {
  const cur = PREFS.uiStylePreset || "studio_196023_2";
  const items = [
    ["studio_196023_2", false, "استوديو", "#059669"],
    ["lt3d_sand_gold", false, "الرملي", "#D97706"],
    ["lt3d_sky_glass", false, "السماوي", "#0284C7"],
    ["dark_amber_glass", true, "العنبري", "#EA580C"],
    ["navy_glass", true, "الكحلي", "#1E3A8A"]
  ];
  return `<div class="v50-curated-bar">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <b style="font-size:12px;color:var(--primary);">⭐ الثيمات الـ 5 المُوصى بها (أعلى وضوح وتباين)</b>
      <span class="badge green">WCAG AA</span>
    </div>
    <div class="v50-curated-grid">
      ${items.map(([k, dk, lbl, col]) => `
        <button type="button" class="v50-cur-btn ${cur===k?'active':''}" onclick="v50ApplyCuratedTheme('${k}', ${dk})">
          <span class="v50-cur-dot" style="background:${col};"></span>
          <span>${lbl}</span>
        </button>
      `).join("")}
    </div>
  </div>`;
}

// =========================================================================
// SAFE NON-INTRUSIVE WIRING OF PHASE 3 HOOKS
// =========================================================================
(function wireV50Phase3() {
  // 1) Run schema migrations on startup
  v50RunSchemaMigrations();

  // 2) Wrap scheduleAutoCloudSync with #26 Wi-Fi-Only guard
  if (typeof scheduleAutoCloudSync === "function" && !window._v50WifiWrapped) {
    window._v50WifiWrapped = true;
    const _origAutoSync = scheduleAutoCloudSync;
    scheduleAutoCloudSync = function() {
      if (v50Prefs().wifiOnlySync && !v50IsWifiConnected()) {
        if (typeof logDiag === "function") logDiag("SYNC_WIFI", "Deferred auto-sync until Wi-Fi is available");
        return;
      }
      return _origAutoSync.apply(this, arguments);
    };
  }

  // 3) Auto-unlock cloud passphrase from AndroidKeyStore if stored (#33)
  if (PREFS.cloudEncryptEnabled && v50Prefs().hardwareVaultSaved && !CLOUD_PASS_CACHE) {
    setTimeout(() => v50UnlockPassFromHardwareVault(true), 700);
  }

  // 4) Periodic daily auto-export to Documents/Offices11 on Android (#29)
  setTimeout(() => v50ExportToDocumentsAuto(false), 3500);

  // 5) Enhance renderRules with #37 Admin 4-Card Hub, #41 Curated 5 Themes, #27 gzip, #29 Docs, #30/#32 Partial Merge, #33 Keystore, #34 Annual Archive, #26 Wi-Fi Sync
  if (typeof renderRules === "function" && !window._v50RulesWrapped) {
    window._v50RulesWrapped = true;
    const _origRenderRules = renderRules;
    renderRules = function() {
      let out = _origRenderRules.apply(this, arguments);
      const sub = STATE.rulesSubTab || "offices";
      out = renderV50Admin4CardHub() + out;
      if (sub === "appearance") {
        out = out.replace('<div class="card">', renderV50CuratedThemesBar() + '<div class="card">');
      } else if (sub === "sync") {
        const p3 = v50Prefs();
        const extraSyncCard = `<div class="card" style="border-right:4px solid var(--green);">
          <div class="card-head">
            <h3 class="card-title">🗜️ خزنة البيانات المتقدمة (المرحلة 3 — V50)</h3>
            <span class="badge green">Schema v${escHtml(DB.schemaVersion || "2.0")}</span>
          </div>
          <div style="display:grid;gap:8px;">
            <button class="btn green full" onclick="v50ExportCompressedBackup()">🗜️ تصدير نسخة مضغوطة بـ gzip (توفير ~85% من الحجم)</button>
            <button class="btn blue full" onclick="v50OpenPartialMergeModal()">🧩 استيراد ودمج جزئي + مقارنة بصرية (Visual Diff)</button>
            <div class="row-flex">
              <button class="btn secondary" onclick="v50ExportToDocumentsAuto(true)">📁 حفظ في Documents</button>
              <button class="btn secondary" onclick="v50OpenAnnualArchiveModal()">📦 أرشفة سنة منتهية</button>
            </div>
            <label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;margin-top:2px;">
              <input type="checkbox" ${p3.autoDocsBackup?'checked':''} onchange="v50SetPref('autoDocsBackup', this.checked)" style="width:17px;height:17px;accent-color:var(--green);">
              <span>نسخ تلقائي يومي إلى مجلد Documents/Offices11 (آخر حفظ: ${escHtml(p3.lastDocsBackupDate || '—')})</span>
            </label>
          </div>
        </div>`;
        out += extraSyncCard;
      } else if (sub === "cloud") {
        const p3 = v50Prefs();
        const extraCloudCard = `<div class="card" style="border-right:4px solid var(--blue);">
          <div class="card-head">
            <h3 class="card-title">🔐 حماية السحابة وشريحة Keystore (V50)</h3>
            <span class="badge ${p3.hardwareVaultSaved?'green':'muted'}">${p3.hardwareVaultSaved?'مفتاح محفوظ في Keystore ✓':'غير محفوظ'}</span>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12.2px;cursor:pointer;margin-bottom:9px;">
            <input type="checkbox" ${p3.wifiOnlySync?'checked':''} onchange="v50SetPref('wifiOnlySync', this.checked);showToast(this.checked?'📶 المزامنة التلقائية عبر Wi-Fi فقط':'✓ المزامنة التلقائية على كل الشبكات')" style="width:18px;height:18px;accent-color:var(--blue);">
            <span>📶 مزامنة خلفية ذكية عبر Wi-Fi فقط (لتوفير بيانات الهاتف)</span>
          </label>
          <div class="row-flex">
            <button class="btn xs green" onclick="v50SavePassToHardwareVault()">🔐 حفظ المفتاح في Android Keystore</button>
            <button class="btn xs secondary" onclick="v50UnlockPassFromHardwareVault(false)">🔓 استرجاع من Keystore</button>
          </div>
        </div>`;
        out += extraCloudCard;
      }
      return out;
    };
  }
})();
