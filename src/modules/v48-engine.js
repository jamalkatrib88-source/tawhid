/* =========================================================================
   V48.0 PHASE 1 — TITAN CORE ENGINE (TRACKS 1–4 + STABILITY & FEATURE FLAGS)
   Zero-breaking-change modular runtime layered cleanly over V47 baseline.
   ========================================================================= */
const V48_BOOT_T0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
const V48_DEFAULT_FLAGS = {
  radar: true,
  finance24h: true,
  rolloverPrompt: true,
  dawnEveningBundles: true,
  ambientFocusAudio: true,
  zenMode: false,
  warmNightAuto: false
};

function v48Flags() {
  if (!PREFS.v48Flags || typeof PREFS.v48Flags !== "object") {
    PREFS.v48Flags = { ...V48_DEFAULT_FLAGS };
  }
  return { ...V48_DEFAULT_FLAGS, ...PREFS.v48Flags };
}

function v48ToggleFlag(flagKey) {
  const cur = v48Flags();
  PREFS.v48Flags = { ...cur, [flagKey]: !cur[flagKey] };
  savePrefs();
  v48ApplyVisualModes();
  render();
  if (document.getElementById("v48FlagsBody")) openV48FeatureFlagsModal();
}

function v48ApplyVisualModes() {
  const fl = v48Flags();
  document.documentElement.setAttribute("data-zen", fl.zenMode ? "on" : "off");
  const hr = new Date().getHours();
  const warmOn = !!PREFS.warmNightManual || (fl.warmNightAuto && (hr >= 22 || hr < 5));
  document.documentElement.setAttribute("data-warm-night", warmOn ? "on" : "off");
  if (!document.getElementById("v48WarmFilterOverlay")) {
    const ov = document.createElement("div");
    ov.id = "v48WarmFilterOverlay";
    document.body.appendChild(ov);
  }
}

function v48ToggleWarmNightManual() {
  PREFS.warmNightManual = !PREFS.warmNightManual;
  savePrefs();
  v48ApplyVisualModes();
  showToast(PREFS.warmNightManual ? "🌙 تم تفعيل فلتر القراءة الليلية الدافئة" : "☀️ تم إيقاف الفلتر الليلي الدافئ");
}

// =========================================================================
// TRACK 1: STARTUP SELF-CHECK (#9) + WRITE MUTEX (#7) + FEATURE FLAGS (#100)
// =========================================================================
function v48StartupSelfCheck() {
  let fixes = 0;
  if (DB && DB.habitLogs && typeof DB.habitLogs === "object") {
    for (const d of Object.keys(DB.habitLogs)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { delete DB.habitLogs[d]; fixes++; continue; }
      const sc = DB.habitLogs[d] && DB.habitLogs[d].scores;
      if (sc && typeof sc === "object") {
        for (const oid of Object.keys(sc)) {
          const val = sc[oid];
          if (typeof val === "number" && (Number.isNaN(val) || !Number.isFinite(val) || val < 0)) {
            delete sc[oid];
            fixes++;
          }
        }
      }
    }
  }
  const bootMs = Math.round((((typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now()) - V48_BOOT_T0));
  window._V48_BOOT_MS = bootMs;
  if (typeof logDiag === "function") {
    logDiag("BOOT", `V48.0 Phase 1 ready in ${bootMs}ms • Self-check fixes: ${fixes}`);
  }
  if (fixes > 0 && typeof saveDB === "function") saveDB(true);
}

function openV48FeatureFlagsModal() {
  const fl = v48Flags();
  const rows = [
    ["radar", "🧠 رادار التنبؤ السلوكي", "تحليل خطر انقطاع السلسلة وأسباب التراجع على شاشة اليوم"],
    ["finance24h", "💰 بطاقة حسم 24 ساعة في بيت المال", "تنبيه تلقائي للبنود المؤجلة وتحويلها للادخار بضغطة واحدة"],
    ["rolloverPrompt", "🔁 ترحيل مهام الأمس غير المكتملة", "بطاقة صباحية لترحيل مهام الأمس أو نقلها للـ Backlog"],
    ["dawnEveningBundles", "⚡ حزمة الفجر / المساء بضغطة واحدة", "إتمام مجموعة عادات الفجر أو المساء دفعة واحدة"],
    ["ambientFocusAudio", "🌧️ صوت محيطي هادئ في المؤقت", "مطر ناعم مولّد محلياً عبر Web Audio دون ملفات إضافية"],
    ["zenMode", "🧘 وضع الواجهة الهادئة (Zen Mode)", "إخفاء الشارات والعناصر الثانوية لتقليل التشتت"],
    ["warmNightAuto", "🌙 فلتر القراءة الدافئة تلقائياً بعد 10م", "حماية العين قبل موعد النوم 11:00"]
  ];
  openEditorModal("🎛️ إدارة المزايا والاستقرار (Feature Flags)", `
    <div id="v48FlagsBody">
      <div class="small-note" style="margin-bottom:9px;">زمن الإقلاع المسجّل: <b>${window._V48_BOOT_MS || 0}ms</b> • فعّل أو عطّل أي ميزة متقدمة هنا فوراً دون المساس ببياناتك.</div>
      ${rows.map(([k, title, desc]) => `
        <label class="v48-snap-row" style="cursor:pointer;">
          <div><b>${title}</b><div class="small-note">${desc}</div></div>
          <input type="checkbox" ${fl[k] ? "checked" : ""} onchange="v48ToggleFlag('${k}')" style="width:19px;height:19px;accent-color:var(--green);flex-shrink:0;">
        </label>
      `).join("")}
      <div class="divider"></div>
      <div style="display:grid;gap:7px;">
        <button class="btn blue full" onclick="v48OpenBatteryHelper()">🔋 استثناء البطارية (مهم لهواتف Redmi/Xiaomi)</button>
        <button class="btn secondary full" onclick="openWeeklyFridayBriefModal()">📋 توليد تقرير الجمعة التنفيذي الآن</button>
      </div>
    </div>
  `);
}

// =========================================================================
// TRACK 2: MULTI-STORE INDEXEDDB v2 + 30-DAY SNAPSHOTS + DELTA SYNC
// =========================================================================
const V48_IDB_NAME = "jamal_11offices_v2_structured";
const V48_IDB_VER = 1;
let _V48_IDB_PROMISE = null;
let _V48_WRITE_BUSY = false;
const V48_STORE_STATUS = { ready: false, snapshots: 0, lastSnapDate: "", deltaMerges: 0 };

function openV48StructuredIDB() {
  if (_V48_IDB_PROMISE) return _V48_IDB_PROMISE;
  _V48_IDB_PROMISE = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("NO_IDB")); return; }
    const req = indexedDB.open(V48_IDB_NAME, V48_IDB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("habitLogs")) db.createObjectStore("habitLogs", { keyPath: "date" });
      if (!db.objectStoreNames.contains("taskLogs")) db.createObjectStore("taskLogs", { keyPath: "date" });
      if (!db.objectStoreNames.contains("spending")) db.createObjectStore("spending", { keyPath: "id" });
      if (!db.objectStoreNames.contains("focusLogs")) db.createObjectStore("focusLogs", { keyPath: "id" });
      if (!db.objectStoreNames.contains("snapshots")) db.createObjectStore("snapshots", { keyPath: "id" });
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => { _V48_IDB_PROMISE = null; };
      V48_STORE_STATUS.ready = true;
      resolve(db);
    };
    req.onerror = () => { _V48_IDB_PROMISE = null; reject(req.error || new Error("V48_IDB_ERR")); };
  });
  return _V48_IDB_PROMISE;
}

function v48TouchRev(recordKey) {
  if (!DB._revLog || typeof DB._revLog !== "object") DB._revLog = {};
  DB._revLog[recordKey] = Date.now();
}

async function v48SyncStructuredStoresAsync() {
  if (_V48_WRITE_BUSY) return;
  _V48_WRITE_BUSY = true;
  try {
    const idb = await openV48StructuredIDB();
    const today = typeof getTodayISO === "function" ? getTodayISO() : "";
    await new Promise((resolve, reject) => {
      const tx = idb.transaction(["habitLogs", "taskLogs", "spending", "focusLogs", "meta"], "readwrite");
      const curD = (typeof STATE !== "undefined" && STATE.selectedDate) ? STATE.selectedDate : today;
      if (DB.habitLogs && DB.habitLogs[curD]) tx.objectStore("habitLogs").put({ date: curD, ...DB.habitLogs[curD], _ts: Date.now() });
      if (DB.taskLogs && DB.taskLogs[curD]) tx.objectStore("taskLogs").put({ date: curD, ...DB.taskLogs[curD], _ts: Date.now() });
      for (const s of (DB.spending || []).slice(0, 25)) if (s && s.id) tx.objectStore("spending").put(s);
      for (const f of (DB.focusLogs || []).slice(0, 25)) if (f && f.id) tx.objectStore("focusLogs").put(f);
      tx.objectStore("meta").put({ key: "stats", updatedAt: Date.now(), ver: APP_VERSION, habitDays: Object.keys(DB.habitLogs || {}).length });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    v48CaptureDailySnapshot(false);
  } catch (e) {
  } finally {
    _V48_WRITE_BUSY = false;
  }
}

async function v48Sha256Short(text) {
  try {
    if (window.crypto && window.crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
    }
  } catch (e) {}
  return String(text.length);
}

async function v48CaptureDailySnapshot(forceManual = false) {
  try {
    const idb = await openV48StructuredIDB();
    const today = getTodayISO();
    const snapId = forceManual ? ("manual_" + Date.now()) : ("daily_" + today);

    const allSnaps = await new Promise((resolve) => {
      const tx = idb.transaction("snapshots", "readonly");
      const req = tx.objectStore("snapshots").getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });

    if (!forceManual && allSnaps.some(x => x.id === snapId)) {
      V48_STORE_STATUS.snapshots = allSnaps.length;
      V48_STORE_STATUS.lastSnapDate = today;
      return;
    }

    const payloadStr = JSON.stringify(DB);
    const sha = await v48Sha256Short(payloadStr);
    const snapObj = {
      id: snapId, date: today, createdAt: Date.now(), manual: !!forceManual,
      habitDays: Object.keys(DB.habitLogs || {}).length,
      taskDays: Object.keys(DB.taskLogs || {}).length,
      spendingCount: (DB.spending || []).length,
      bytes: payloadStr.length, sha, payload: payloadStr
    };

    await new Promise((resolve, reject) => {
      const tx = idb.transaction("snapshots", "readwrite");
      const st = tx.objectStore("snapshots");
      st.put(snapObj);
      const combined = [...allSnaps.filter(x => x.id !== snapId), snapObj].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      for (const old of combined.slice(30)) st.delete(old.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    V48_STORE_STATUS.snapshots = Math.min(30, allSnaps.filter(x => x.id !== snapId).length + 1);
    V48_STORE_STATUS.lastSnapDate = today;
    if (forceManual) {
      hapticTap("success");
      showToast("📸 تم حفظ لقطة استرجاع موثّقة (SHA-256) داخل الخزنة الزمنية");
      if (document.getElementById("v48SnapListBox")) openSnapshotVaultModal();
    }
  } catch (e) {}
}

async function openSnapshotVaultModal() {
  try {
    const idb = await openV48StructuredIDB();
    const snaps = await new Promise((resolve) => {
      const tx = idb.transaction("snapshots", "readonly");
      const req = tx.objectStore("snapshots").getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      req.onerror = () => resolve([]);
    });
    const totalSnapKb = (snaps.reduce((s, x) => s + (x.bytes || 0), 0) / 1024).toFixed(0);
    const listHtml = snaps.length ? snaps.map(s => `
      <div class="v48-snap-row">
        <div>
          <b>${s.manual ? "📌 لقطة يدوية" : "📅 لقطة يومية"} • ${escHtml(s.date)}</b>
          <div class="small-note">${fmtDateTimeAr(s.createdAt)} • ${s.habitDays} يوم • ${(s.bytes / 1024).toFixed(1)}KB ${s.sha ? "• #" + escHtml(s.sha.slice(0, 6)) : ""}</div>
        </div>
        <button class="btn xs blue" onclick="v48RestoreSnapshotById('${escHtml(s.id)}')">استعادة ↩️</button>
      </div>
    `).join("") : `<div class="small-note">لا توجد لقطات بعد — اضغط الزر أدناه لإنشاء أول لقطة الآن.</div>`;

    openEditorModal("🕰️ خزنة الاسترجاع الزمني (آخر 30 لقطة)", `
      <div class="small-note" style="margin-bottom:9px;">المساحة المستخدمة للّقطات: <b>${totalSnapKb} KB</b> (${snaps.length}/30 لقطة) داخل IndexedDB المهيكل.</div>
      <button class="btn green full" style="margin-bottom:10px;" onclick="v48CaptureDailySnapshot(true)">📸 أخذ لقطة استرجاع فورية الآن</button>
      <div id="v48SnapListBox">${listHtml}</div>
    `);
  } catch (e) {
    showToast("⚠ تعذّر فتح خزنة اللقطات الزمنية");
  }
}

async function v48RestoreSnapshotById(snapId) {
  uiConfirm("هل تريد استعادة هذه اللقطة الزمنية؟ (سيتم أخذ لقطة أمان تلقائية من وضعك الحالي قبل الاستعادة)", async () => {
    try {
      await v48CaptureDailySnapshot(true);
      const idb = await openV48StructuredIDB();
      const snap = await new Promise((resolve) => {
        const tx = idb.transaction("snapshots", "readonly");
        const req = tx.objectStore("snapshots").get(snapId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (!snap || !snap.payload) { showToast("⚠ اللقطة غير موجودة"); return; }
      if (snap.sha) {
        const checkSha = await v48Sha256Short(snap.payload);
        if (checkSha !== snap.sha) { showToast("⚠ فشل تحقق سلامة SHA-256 للقطة"); return; }
      }
      DB = hydrateDB(JSON.parse(snap.payload));
      saveDB();
      closeEditorModal();
      hapticTap("success");
      showToast("✓ تمت استعادة اللقطة الزمنية بعد التحقق من سلامتها!");
      render();
    } catch (e) {
      showToast("⚠ فشل استعادة اللقطة");
    }
  }, { title: "🕰️ استعادة لقطة زمنية", okText: "نعم، استعادة", danger: false });
}

function v48MergeDeltaPayloads(localDB, remoteDB) {
  const out = JSON.parse(JSON.stringify(localDB || {}));
  const rem = remoteDB || {};
  const audit = [];
  const localRev = (localDB && localDB._revLog) || {};
  const remoteRev = (rem && rem._revLog) || {};
  const mergedRev = { ...localRev };

  out.habitLogs = out.habitLogs || {};
  for (const [date, rLog] of Object.entries(rem.habitLogs || {})) {
    const lLog = out.habitLogs[date];
    const key = "habitLogs:" + date;
    const lTs = Number(localRev[key] || 0);
    const rTs = Number(remoteRev[key] || 0);
    if (!lLog) {
      out.habitLogs[date] = JSON.parse(JSON.stringify(rLog));
      mergedRev[key] = Math.max(lTs, rTs, Date.now());
      audit.push({ key, action: "pull_new" });
    } else if (rTs > lTs) {
      out.habitLogs[date] = { ...lLog, ...JSON.parse(JSON.stringify(rLog)), scores: { ...(lLog.scores || {}), ...(rLog.scores || {}) }, checked: { ...(lLog.checked || {}), ...(rLog.checked || {}) } };
      mergedRev[key] = rTs;
      audit.push({ key, action: "merge_remote_newer" });
    } else if (rTs === lTs) {
      out.habitLogs[date] = { ...rLog, ...lLog, scores: { ...(rLog.scores || {}), ...(lLog.scores || {}) }, checked: { ...(rLog.checked || {}), ...(lLog.checked || {}) } };
    }
  }

  out.taskLogs = out.taskLogs || {};
  for (const [date, rTLog] of Object.entries(rem.taskLogs || {})) {
    const key = "taskLogs:" + date;
    const lTs = Number(localRev[key] || 0);
    const rTs = Number(remoteRev[key] || 0);
    if (!out.taskLogs[date]) {
      out.taskLogs[date] = JSON.parse(JSON.stringify(rTLog));
      mergedRev[key] = Math.max(lTs, rTs, Date.now());
      audit.push({ key, action: "pull_new" });
    } else if (rTs > lTs) {
      out.taskLogs[date] = JSON.parse(JSON.stringify(rTLog));
      mergedRev[key] = rTs;
      audit.push({ key, action: "merge_remote_newer" });
    }
  }

  for (const arrField of ["spending", "focusLogs", "savingsGoals", "taskBacklog"]) {
    const lArr = Array.isArray(out[arrField]) ? out[arrField] : [];
    const rArr = Array.isArray(rem[arrField]) ? rem[arrField] : [];
    const byId = new Map();
    lArr.forEach(item => { if (item && item.id) byId.set(item.id, item); });
    rArr.forEach(rItem => {
      if (!rItem || !rItem.id) return;
      const key = arrField + ":" + rItem.id;
      const ex = byId.get(rItem.id);
      if (!ex) {
        byId.set(rItem.id, JSON.parse(JSON.stringify(rItem)));
        mergedRev[key] = Number(remoteRev[key] || Date.now());
        audit.push({ key, action: "pull_new" });
      } else if (Number(remoteRev[key] || 0) > Number(localRev[key] || 0)) {
        byId.set(rItem.id, JSON.parse(JSON.stringify(rItem)));
        mergedRev[key] = Number(remoteRev[key]);
        audit.push({ key, action: "merge_remote_newer" });
      }
    });
    out[arrField] = Array.from(byId.values());
  }

  out._revLog = mergedRev;
  return { merged: out, changesApplied: audit.length, audit };
}

async function v48SmartDeltaMergeNow() {
  if (typeof isCloudConfigured !== "function" || !isCloudConfigured()) {
    showToast("أكمل إعداد سحابة Google Drive أولاً");
    return;
  }
  showToast("🔀 جاري الدمج التفاضلي الذكي بين الهاتف والسحابة...");
  try {
    const res = await callCloudApi({ action: "pull" });
    if (!res || !res.ok || !res.exists || !res.payload) { await cloudPushNow(true, false); return; }
    let remObj = res.payload;
    if (typeof isEncryptedEnvelope === "function" && isEncryptedEnvelope(remObj)) {
      if (!CLOUD_PASS_CACHE) {
        showToast("🔐 أدخل كلمة مرور التشفير أولاً من تبويب السحابة");
        promptSetCloudPassphrase(() => v48SmartDeltaMergeNow());
        return;
      }
      remObj = await decryptVaultJSON(remObj, CLOUD_PASS_CACHE);
    }
    const { merged, changesApplied } = v48MergeDeltaPayloads(DB, remObj);
    DB = hydrateDB(merged);
    saveDB(false);
    V48_STORE_STATUS.deltaMerges++;
    await cloudPushNow(true, true);
    PREFS.lastSyncStatus = `✓ دمج تفاضلي ذكي ناجح (${changesApplied} سجل مُدمج) — ${fmtDateTimeAr(Date.now())}`;
    savePrefs();
    hapticTap("success");
    showToast(`🔀 تم الدمج التفاضلي دون فقدان أي تعديل (${changesApplied} سجل)`);
    render();
  } catch (e) {
    showToast("⚠ تعذّر الدمج التفاضلي — تحقق من الإنترنت");
  }
}

// =========================================================================
// TRACK 3: NATIVE FOCUS SERVICE, EXACT ALARMS, ZERO-OPEN WIDGETS & BATTERY HELPER
// =========================================================================
function getOfficesFocusPlugin() {
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) return null;
  return (cap.Plugins && cap.Plugins.OfficesFocus) || null;
}

function v48StartNativeFocusService(durationSec, officeName) {
  const plug = getOfficesFocusPlugin();
  if (!plug || typeof plug.startFocusService !== "function") return;
  plug.startFocusService({ durationSec: Math.max(5, Math.round(durationSec || 1500)), officeName: officeName || "جلسة تركيز — المكاتب 11" }).catch(() => {});
}

function v48PauseNativeFocusService() {
  const plug = getOfficesFocusPlugin();
  if (!plug || typeof plug.pauseFocusService !== "function") return;
  plug.pauseFocusService().catch(() => {});
}

function v48StopNativeFocusService() {
  const plug = getOfficesFocusPlugin();
  if (!plug || typeof plug.stopFocusService !== "function") return;
  plug.stopFocusService().catch(() => {});
}

function v48ScheduleExactActionAlarm(id, delaySec, title, body, route, tag) {
  const plug = getOfficesFocusPlugin();
  if (!plug || typeof plug.scheduleExactAlarm !== "function") return false;
  plug.scheduleExactAlarm({ id: Number(id) || 4801, delaySec: Math.max(5, Math.round(delaySec || 60)), title: title || "منظومة المكاتب 11", body: body || "", route: route || "today", tag: tag || "" }).catch(() => {});
  return true;
}

function v48OpenBatteryHelper() {
  const plug = getOfficesFocusPlugin();
  if (plug && typeof plug.openBatterySettings === "function") {
    plug.openBatterySettings().then(r => {
      showToast(r && r.alreadyIgnoring ? "✓ التطبيق مستثنى بالفعل من قيود البطارية!" : "🔋 اختر «بلا قيود / No restrictions» لضمان دقة المنبّهات");
    }).catch(() => {});
  } else {
    showToast("🔋 على هاتفك: الإعدادات ← التطبيقات ← ملف المتابعة ← البطارية ← بلا قيود");
  }
}

function v48TestExactActionableNotification() {
  const ok = v48ScheduleExactActionAlarm(4899, 8, "⚡ اختبار الإشعار التفاعلي (V48)", "اضغط «✓ تم التنفيذ» أو «⏰ تأجيل 30د» مباشرة من الإشعار!", "today", "test_action");
  if (ok) { hapticTap("success"); showToast("🔔 سيصل إشعار تفاعلي دقيق خلال 8 ثوانٍ"); }
  else showToast("ℹ️ الإشعارات التفاعلية الدقيقة تعمل داخل تطبيق أندرويد المثبّت");
}

async function v48ConsumeNativeWidgetActions() {
  const plug = typeof getWidgetBridgePlugin === "function" ? getWidgetBridgePlugin() : null;
  if (!plug || typeof plug.consumePendingActions !== "function") return;
  try {
    const res = await plug.consumePendingActions();
    if (!res || !res.actionsJson) return;
    const actions = JSON.parse(res.actionsJson);
    if (!Array.isArray(actions) || !actions.length) return;
    const today = getTodayISO();
    let changed = false, msg = "";
    for (const act of actions) {
      if (act.type === "quick_check_priority") {
        const log = ensureHabitLog(today);
        const active = getActiveOffices();
        const targetOff = active.find(o => o.id === act.extra) || active.find(o => log.scores[o.id] === undefined) || active[0];
        if (targetOff) { log.scores[targetOff.id] = 1.0; v48TouchRev("habitLogs:" + today); changed = true; msg = `✓ أُنجز ${targetOff.name} من الويدجت`; }
      } else if (act.type === "toggle_shield") {
        STATE.emergencyMode = (act.extra === "1");
        msg = STATE.emergencyMode ? "🛡️ فُعّل درع الطوارئ من الشاشة" : "✓ أُوقف درع الطوارئ";
      } else if (act.type === "focus_done") {
        const mins = Math.max(1, parseInt(act.extra, 10) || 25);
        if (!Array.isArray(DB.focusLogs)) DB.focusLogs = [];
        const fid = "F" + Date.now();
        DB.focusLogs.unshift({ id: fid, date: today, officeId: FOCUS_TIMER.officeId || (DB.offices[0] && DB.offices[0].id) || "", minutes: mins, note: "جلسة خلفية مكتملة" });
        v48TouchRev("focusLogs:" + fid);
        changed = true;
        msg = `⏱️ حُفظت جلسة تركيز ${mins}د من الخلفية`;
      } else if (act.type === "notif_done" && act.extra && act.extra.startsWith("spend:")) {
        v48CancelAndTransferToSavings(act.extra.slice(6), true);
        msg = "💰 حُسم بند 24 ساعة وحُوّل للادخار";
      }
    }
    if (changed) saveDB(false);
    syncTopbar();
    render();
    if (msg) showToast(msg);
  } catch (e) {}
}

// =========================================================================
// TRACK 4: PREDICTIVE RADAR, VOICE NLP, 24H FINANCE, ROLLOVER, FRIDAY BRIEF, AMBIENT SOUND
// =========================================================================
function v48AnalyzeFriction(capped = false) {
  const target = DB.settings.officeTarget ?? 0.85;
  const offices = getActiveOffices();
  const logs = DB.habitLogs || {};
  const dates = Object.keys(logs).filter(d => getDayHabitsWeighted(d, capped) !== null).sort();

  const triggers = [];
  for (const o of offices) {
    const afterDip = [], afterGood = [];
    for (let i = 0; i < dates.length - 1; i++) {
      const sc = logs[dates[i]] && logs[dates[i]].scores ? logs[dates[i]].scores[o.id] : null;
      if (typeof sc !== "number") continue;
      const nextOverall = getDayHabitsWeighted(dates[i + 1], capped);
      if (nextOverall === null) continue;
      if (sc < target) afterDip.push(nextOverall);
      else afterGood.push(nextOverall);
    }
    if (afterDip.length >= 2 && afterGood.length >= 2) {
      const avgDip = afterDip.reduce((a, b) => a + b, 0) / afterDip.length;
      const avgGood = afterGood.reduce((a, b) => a + b, 0) / afterGood.length;
      const drop = avgGood - avgDip;
      if (drop >= 0.04) triggers.push({ officeId: o.id, officeName: o.name, icon: o.icon || "📌", dipSamples: afterDip.length, avgAfterGood: avgGood, avgAfterDip: avgDip, drop });
    }
  }
  triggers.sort((a, b) => b.drop - a.drop);

  const dowBuckets = Array.from({ length: 7 }, () => []);
  dates.forEach(d => { const v = getDayHabitsWeighted(d, capped); if (v !== null) dowBuckets[parseISO(d).getDay()].push(v); });
  const weakestDow = dowBuckets.map((arr, dow) => ({ dow, label: AR_DAYS[dow], count: arr.length, avg: arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 9 })).filter(x => x.count >= 2).sort((a, b) => a.avg - b.avg)[0] || null;

  const todayISO = STATE.selectedDate || getTodayISO();
  const tLog = logs[todayISO];
  const enteredToday = tLog ? offices.filter(o => tLog.scores && tLog.scores[o.id] !== undefined).length : 0;
  const todayScore = tLog ? getDayHabitsWeighted(todayISO, capped) : null;
  const hr = new Date().getHours();
  const last3 = dates.slice(-3).map(d => getDayHabitsWeighted(d, capped));
  const avgLast3 = last3.length ? last3.reduce((a, b) => a + b, 0) / last3.length : 1;

  let riskScore = 10;
  if (enteredToday === 0) riskScore += (hr >= 18 ? 48 : 28);
  else if (enteredToday < Math.ceil(offices.length / 2)) riskScore += (hr >= 20 ? 30 : 15);
  if (todayScore !== null && todayScore < target) riskScore += 26;
  if (avgLast3 < target) riskScore += 20;
  riskScore = Math.max(0, Math.min(100, riskScore));

  return { sampleDays: dates.length, topTriggers: triggers.slice(0, 2), weakestDow, riskScore, riskLevel: riskScore >= 65 ? "high" : (riskScore >= 35 ? "medium" : "low"), enteredToday, totalOffices: offices.length };
}

function renderV48PredictiveRadarCard() {
  if (!v48Flags().radar) return "";
  const f = v48AnalyzeFriction(STATE.metricMode === "capped");
  const riskCol = f.riskLevel === "high" ? "var(--red)" : (f.riskLevel === "medium" ? "var(--gold)" : "var(--green)");
  const riskTxt = f.riskLevel === "high" ? "مرتفع ⚠" : (f.riskLevel === "medium" ? "متوسط" : "آمن ✓");
  const tomDow = parseISO(addDaysISO(STATE.selectedDate, 1)).getDay();
  const tomWarn = f.weakestDow && f.weakestDow.dow === tomDow;
  const isFajrTime = new Date().getHours() < 12;

  return `<div class="card v48-radar-card risk-${f.riskLevel}">
    <div class="card-head">
      <h3 class="card-title">🧠 رادار التنبؤ السلوكي الاستباقي</h3>
      <span class="badge ${f.riskLevel==='high'?'red':(f.riskLevel==='medium'?'amber':'green')}">خطر السلسلة: ${f.riskScore}% (${riskTxt})</span>
    </div>
    <div class="v48-risk-bar"><div class="v48-risk-fill" style="width:${f.riskScore}%;background:${riskCol};"></div></div>
    ${f.topTriggers.length ? f.topTriggers.map(tr => `
      <div class="v48-trigger-row">
        <b>${tr.icon} مُحرّك التأثير (${escHtml(tr.officeName)}):</b> في <b>${tr.dipSamples}</b> مرة تراجع فيها هذا المكتب، هبط متوسط اليوم التالي من <b>${fmtPct(tr.avgAfterGood,0)}</b> إلى <b style="color:var(--red);">${fmtPct(tr.avgAfterDip,0)}</b> (<span class="bidi-ltr">-${(tr.drop*100).toFixed(0)}%</span>).
      </div>
    `).join("") : `<div class="small-note" style="margin-bottom:6px;">استمر بالتسجيل لتوسيع عينة التنبؤ (${f.sampleDays} يوماً مسجلاً).</div>`}
    ${tomWarn ? `<div class="v48-trigger-row" style="border-right:3px solid var(--gold);">📅 <b>تنبيه مبكر للغد (${f.weakestDow.label}):</b> تاريخياً هو أضعف أيام الأسبوع (${fmtPct(f.weakestDow.avg,0)}) — جهّز درع الطوارئ أو خفّف المهام الليلة.</div>` : ""}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
      <button class="btn xs green" onclick="openVoiceCheckinModal()">🎙️ تسجيل صوتي</button>
      ${v48Flags().dawnEveningBundles ? `<button class="btn xs blue" onclick="v48RunTimeBundle('${isFajrTime?'fajr':'evening'}')">⚡ ${isFajrTime?'إتمام حزمة الفجر':'إتمام حزمة المساء'}</button>` : ""}
      <button class="btn xs secondary" onclick="openQuickMonthJumpModal()">📅 تقويم سريع</button>
      <button class="btn xs secondary" onclick="openWeeklyFridayBriefModal()">📋 ملخص الجمعة</button>
    </div>
  </div>`;
}

// --- One-Tap Dawn / Evening Habit Bundle (#48) ---
function v48RunTimeBundle(kind) {
  const ids = kind === "fajr" ? (PREFS.fajrHabitIds || ["H05","H06","H07","H09","H40"]) : (PREFS.eveningHabitIds || ["H01","H02","H03","H04"]);
  const ds = STATE.selectedDate;
  const log = ensureHabitLog(ds);
  const touchedOffices = new Set();
  let count = 0;
  for (const hid of ids) {
    const h = DB.habits.find(x => x.id === hid);
    if (!h) continue;
    log.checked[h.id] = 1;
    touchedOffices.add(h.officeId);
    count++;
  }
  for (const oid of touchedOffices) {
    const oHabits = DB.habits.filter(x => x.officeId === oid);
    let sum = 0;
    oHabits.forEach(h => { if (typeof log.checked[h.id] === "number") sum += h.weight * log.checked[h.id]; });
    log.scores[oid] = Math.round(sum * 1000) / 1000;
  }
  v48TouchRev("habitLogs:" + ds);
  saveDB(false);
  hapticTap("success");
  showToast(`⚡ تم تعليم ${count} عادات في ${kind === "fajr" ? "حزمة الفجر" : "حزمة المساء"} بنجاح!`);
  render();
}

// --- Smart Rollover Card for Yesterday's Unfinished Tasks (#81) ---
function renderV48SmartRolloverCard(ds) {
  if (!v48Flags().rolloverPrompt || ds !== getTodayISO()) return "";
  if (window._v48DismissedRollover === ds) return "";
  const yest = addDaysISO(ds, -1);
  const yLog = DB.taskLogs && DB.taskLogs[yest];
  if (!yLog || !Array.isArray(yLog.tasks)) return "";
  const unfinished = yLog.tasks.filter(t => t && t.name && (t.pct === null || t.pct === undefined || Number(t.pct) < 0.75));
  if (!unfinished.length) return "";
  const todayLog = DB.taskLogs && DB.taskLogs[ds];
  const todayNames = new Set(((todayLog && todayLog.tasks) || []).map(t => t && t.name).filter(Boolean));
  const candidates = unfinished.filter(t => !todayNames.has(t.name));
  if (!candidates.length) return "";
  const first = candidates[0];
  return `<div class="card v48-rollover-card">
    <div class="card-head">
      <h3 class="card-title">🔁 ترحيل ذكي من مهام الأمس (${candidates.length})</h3>
      <button class="btn xs secondary" onclick="window._v48DismissedRollover='${ds}';render()">إخفاء</button>
    </div>
    <div style="font-size:12px;margin-bottom:8px;">لم تكتمل مهمة الأمس: <b>«${escHtml(first.name)}»</b> — هل ترحّلها لمهام اليوم أم تنقلها لصندوق الانتظار (Backlog)؟</div>
    <div class="row-flex">
      <button class="btn xs blue" onclick="v48RolloverTaskToToday('${jsEscAttr(first.name)}')">📥 ترحيل لليوم</button>
      <button class="btn xs secondary" onclick="v48RolloverTaskToBacklog('${jsEscAttr(first.name)}')">🗂️ نقل للـ Backlog</button>
    </div>
  </div>`;
}

function v48RolloverTaskToToday(name) {
  const ds = getTodayISO();
  const tlog = ensureTaskLog(ds);
  const maxT = getMaxTasks();
  const emptyIdx = tlog.tasks.slice(0, maxT).findIndex(t => !t.name);
  if (emptyIdx === -1) { showToast(`مهام اليوم (${maxT}) ممتلئة — يمكنك نقلها للـ Backlog`); return; }
  tlog.tasks[emptyIdx].name = name;
  v48TouchRev("taskLogs:" + ds);
  saveDB(false);
  hapticTap("success");
  showToast("✓ تم ترحيل المهمة إلى مهام اليوم");
  render();
}

function v48RolloverTaskToBacklog(name) {
  if (!Array.isArray(DB.taskBacklog)) DB.taskBacklog = [];
  const bid = "B" + Date.now();
  DB.taskBacklog.unshift({ id: bid, name, createdAt: Date.now() });
  v48TouchRev("taskBacklog:" + bid);
  window._v48DismissedRollover = getTodayISO();
  saveDB(false);
  showToast("🗂️ نُقلت المهمة إلى صندوق الانتظار (Backlog)");
  render();
}

// --- Quick Monthly Calendar Jump (#53) ---
function openQuickMonthJumpModal(ymOverride) {
  const curDs = STATE.selectedDate || getTodayISO();
  const ym = ymOverride || curDs.slice(0, 7);
  const [y, m] = ym.split("-").map(Number);
  const firstDow = new Date(y, m - 1, 1).getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const prevYm = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const nextYm = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;

  let cells = AR_DAYS.map(d => `<div class="small-note" style="text-align:center;font-weight:800;">${d.slice(0, 3)}</div>`).join("");
  for (let i = 0; i < firstDow; i++) cells += `<div></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const sc = getDayHabitsWeighted(iso, STATE.metricMode === "capped");
    const cls = sc === null ? "" : (sc >= 0.85 ? "has-hi" : (sc >= 0.65 ? "has-mid" : "has-lo"));
    cells += `<button type="button" class="v48-cal-day ${iso === curDs ? 'sel' : ''} ${cls}" onclick="closeEditorModal();setSelectedDate('${iso}')">${d}</button>`;
  }

  openEditorModal("📅 القفز السريع للتاريخ", `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
      <button class="btn xs secondary" onclick="openQuickMonthJumpModal('${prevYm}')">▶ السابق</button>
      <b>${AR_MONTHS[m - 1]} ${y}</b>
      <button class="btn xs secondary" onclick="openQuickMonthJumpModal('${nextYm}')">التالي ◀</button>
    </div>
    <div class="v48-cal-grid">${cells}</div>
    <button class="btn green full" style="margin-top:10px;" onclick="closeEditorModal();goToday()">العودة لليوم (${getTodayISO()})</button>
  `);
}

// --- Weekly Executive Friday Brief (#84) ---
function openWeeklyFridayBriefModal() {
  const A = computeAnalytics(STATE.metricMode, "7");
  const fin = v48EvalFinance24h();
  const cur = getCurrency();
  const bestOff = A.sortedByPerf[0];
  const weakOff = A.sortedByPerf[A.sortedByPerf.length - 1];
  const topBlocker = Object.entries(A.blockerCounts || {}).sort((a, b) => b[1] - a[1])[0];
  const weekFocusMin = (DB.focusLogs || []).filter(x => x.date >= addDaysISO(getTodayISO(), -6)).reduce((s, x) => s + (Number(x.minutes) || 0), 0);

  const briefText = [
    `📋 تقرير الجمعة التنفيذي — ${getTodayISO()}`,
    `• متوسط آخر 7 أيام: ${fmtPct(A.avg7, 1)} | الزخم: ${A.momentum >= 0 ? "+" : ""}${(A.momentum * 100).toFixed(1)}%`,
    `• السلسلة الحالية: ${A.curStreak} يوماً | الاستقرار: ${fmtPct(A.stability, 0)}`,
    bestOff ? `• 🏆 أقوى مكتب: ${bestOff.name} (${fmtPct(bestOff.a7 || bestOff.avg, 0)})` : "",
    weakOff ? `• 🎯 أولوية الأسبوع القادم: ${weakOff.name} (${fmtPct(weakOff.a7 || weakOff.avg, 0)})` : "",
    topBlocker ? `• ⚠ أكثر عائق تكرّر: ${topBlocker[0]} (${topBlocker[1]} مرات)` : "• ✓ لا توجد عوائق متكررة مسجلة",
    `• ⏱️ دقائق التركيز (7 أيام): ${weekFocusMin} دقيقة`,
    `• 💰 الوفر المالي (قاعدة 24 ساعة): ${fin.savedMonth.toFixed(0)}${cur} هذا الشهر | ${fin.savedYear.toFixed(0)}${cur} هذا العام`
  ].filter(Boolean).join("\n");

  window._V48_LAST_BRIEF = briefText;
  openEditorModal("📋 تقرير الجمعة التنفيذي (ملخص أسبوعي)", `
    <div class="report-pre">${escHtml(briefText)}</div>
    <div class="row-flex">
      <button class="btn green" onclick="v48CopyFridayBrief()">📋 نسخ التقرير</button>
      <button class="btn secondary" onclick="closeEditorModal()">إغلاق</button>
    </div>
  `);
}

// --- Built-in Soft Ambient Sound Generator for Focus Timer (#66) ---
let V48_AMBIENT_CTX = null;
let V48_AMBIENT_NODE = null;
let V48_AMBIENT_ON = false;

function v48ToggleFocusAmbientSound() {
  if (V48_AMBIENT_ON) {
    try { if (V48_AMBIENT_NODE) V48_AMBIENT_NODE.disconnect(); if (V48_AMBIENT_CTX) V48_AMBIENT_CTX.close(); } catch (e) {}
    V48_AMBIENT_CTX = null; V48_AMBIENT_NODE = null; V48_AMBIENT_ON = false;
    showToast("🔇 تم إيقاف الصوت المحيطي الهادئ");
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { showToast("الصوت المحيطي غير مدعوم على هذا المتصفح"); return; }
    const ctx = new AC();
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.02 * white) / 1.02;
      last = data[i];
      data[i] *= 0.25;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    V48_AMBIENT_CTX = ctx;
    V48_AMBIENT_NODE = gain;
    V48_AMBIENT_ON = true;
    showToast("🌧️ تم تشغيل صوت المطر الهادئ للتركيز");
  } catch (e) {
    showToast("⚠ تعذّر تشغيل الصوت المحيطي");
  }
}

// --- Offline Arabic Voice Check-in NLP (#88) ---
let V48_VOICE_REC = null;
let V48_VOICE_LISTENING = false;
let V48_VOICE_PARSED = [];

function v48NormalizeAr(text) {
  return String(text || "").replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
}

function v48ParseArabicVoice(transcript) {
  const norm = v48NormalizeAr(transcript);
  const actions = [];
  if (!norm) return actions;

  const spendMatch = norm.match(/(?:صرف|انفاق|اشتريت|شراء|مبلغ)\s+(\d+(?:\.\d+)?)\s*(?:دولار|\$|ليره|ل\.س)?\s*([^\d،,.]+)?/);
  if (spendMatch) {
    const amount = parseFloat(spendMatch[1]);
    const rest = (spendMatch[2] || "").trim();
    const isCancel = /الغاء|الغي|توفير/.test(norm);
    const isDefer = /تاجيل|اجل|24/.test(norm);
    const decision = isCancel ? "إلغاء" : (isDefer ? "تأجيل" : "شراء");
    const cleanItem = rest.replace(/(?:تاجيل|الغاء|شراء|توفير)/g, "").trim() || "بند صوتي";
    if (amount > 0) actions.push({ type: "spending", item: cleanItem, amount, decision, checked: true });
  }

  const clauses = norm.split(/[،,.\n]|(?=\bو?(?:تعثرت|قصرت|فشلت|لم انجز|ما انجزت|نصف|نص|اتممت|انجزت|خلصت|ممتاز)\b)/g).map(s => s.trim()).filter(Boolean);
  const seen = new Set();
  for (const cl of clauses) {
    let val = 1.0, label = "تم 100%";
    if (/تعثرت|قصرت|فشلت|لم انجز|ما انجزت|صفر|0%/.test(cl)) { val = 0.0; label = "تعثر 0%"; }
    else if (/نصف|نص|جزئي|50%/.test(cl)) { val = 0.5; label = "جزئي 50%"; }
    else if (/فوق|مضاعف|125%|150%/.test(cl)) { val = 1.25; label = "متميز 125%"; }

    for (const o of getActiveOffices()) {
      const fullNorm = v48NormalizeAr(o.name);
      const shortNorm = fullNorm.replace(/^(?:مكتب|بيت|دائره)\s+/, "");
      if (shortNorm.length >= 3 && (cl.includes(fullNorm) || cl.includes(shortNorm))) {
        if (!seen.has(o.id)) {
          seen.add(o.id);
          actions.push({ type: "office_score", officeId: o.id, officeName: o.name, icon: o.icon || "📌", score: val, label, checked: true });
        }
      }
    }
  }
  return actions;
}

function openVoiceCheckinModal() {
  V48_VOICE_PARSED = [];
  const hasSpeech = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  openEditorModal("🎙️ التسجيل الصوتي السريع (عربي محلي)", `
    <div class="v48-voice-box">
      <button type="button" class="v48-mic-btn" id="v48MicBtn" onclick="v48ToggleVoiceRec()">🎙️</button>
      <div id="v48MicStatus" class="small-note" style="margin-top:8px;font-weight:700;">${hasSpeech ? "اضغط الميكروفون وتحدث بجملة طبيعية (أو استخدم ميكروفون لوحة المفاتيح دون إنترنت)" : "استخدم ميكروفون لوحة مفاتيح أندرويد (Gboard) في الحقل أدناه للإملاء دون إنترنت"}</div>
    </div>
    <div class="field-group">
      <label class="flbl">الجملة (مثال: أتممت الهدى والراحة، نصف الدراسة، تعثرت في النشر، صرف 10 دولار تأجيل)</label>
      <textarea id="v48VoiceInput" placeholder="تحدث أو اكتب هنا..." oninput="v48UpdateVoicePreview()"></textarea>
    </div>
    <div id="v48VoicePreviewBox" style="margin-bottom:10px;"></div>
    <button class="btn green full" id="v48ApplyVoiceBtn" style="display:none;" onclick="v48ApplyVoiceActions()">✓ اعتماد وحفظ البنود المحدّدة</button>
  `);
}

function v48ToggleVoiceRec() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast("اضغط داخل المربع النصي واستخدم زر الميكروفون في لوحة مفاتيح الهاتف"); const ta = document.getElementById("v48VoiceInput"); if (ta) ta.focus(); return; }
  if (V48_VOICE_LISTENING && V48_VOICE_REC) { try { V48_VOICE_REC.stop(); } catch (e) {} return; }
  try {
    V48_VOICE_REC = new SR();
    V48_VOICE_REC.lang = "ar-SA";
    V48_VOICE_REC.continuous = false;
    V48_VOICE_REC.interimResults = true;
    const btn = document.getElementById("v48MicBtn");
    const st = document.getElementById("v48MicStatus");
    V48_VOICE_REC.onstart = () => { V48_VOICE_LISTENING = true; if (btn) btn.classList.add("listening"); if (st) st.textContent = "🔴 أستمع الآن... انطق إنجازاتك أو مشترياتك"; };
    V48_VOICE_REC.onresult = (ev) => {
      let txt = "";
      for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript + " ";
      const ta = document.getElementById("v48VoiceInput");
      if (ta) { ta.value = txt.trim(); v48UpdateVoicePreview(); }
    };
    V48_VOICE_REC.onerror = () => { if (st) st.textContent = "ℹ استخدم ميكروفون لوحة المفاتيح أدناه للإملاء السريع"; };
    V48_VOICE_REC.onend = () => { V48_VOICE_LISTENING = false; if (btn) btn.classList.remove("listening"); if (st) st.textContent = "✓ انتهى الاستماع — راجع البنود ثم اضغط اعتماد"; };
    V48_VOICE_REC.start();
  } catch (e) { showToast("استخدم ميكروفون لوحة المفاتيح للإملاء"); }
}

function v48UpdateVoicePreview() {
  const ta = document.getElementById("v48VoiceInput");
  const box = document.getElementById("v48VoicePreviewBox");
  const btn = document.getElementById("v48ApplyVoiceBtn");
  if (!ta || !box) return;
  V48_VOICE_PARSED = v48ParseArabicVoice(ta.value);
  if (!V48_VOICE_PARSED.length) {
    box.innerHTML = ta.value.trim() ? `<div class="small-note">اذكر اسم مكتب مثل: التنظيم، الهدى، السكينة، الدراسة، الراحة، النشر...</div>` : "";
    if (btn) btn.style.display = "none";
    return;
  }
  box.innerHTML = `<div class="small-note" style="font-weight:800;margin-bottom:5px;">معاينة قبل الحفظ (${V48_VOICE_PARSED.length}):</div>` +
    V48_VOICE_PARSED.map((a, idx) => `
      <label class="v48-snap-row" style="cursor:pointer;">
        <span style="display:flex;align-items:center;gap:7px;">
          <input type="checkbox" ${a.checked ? "checked" : ""} onchange="V48_VOICE_PARSED[${idx}].checked=this.checked" style="width:17px;height:17px;accent-color:var(--green);">
          ${a.type === "office_score" ? `<b>${a.icon} ${escHtml(a.officeName)}</b>` : `<b>💰 إنفاق: ${escHtml(a.item)} (${a.amount}${escHtml(getCurrency())})</b>`}
        </span>
        <span class="badge ${a.type==='spending'?'amber':(a.score>=1?'green':(a.score>0?'amber':'red'))}">${escHtml(a.type === "office_score" ? a.label : a.decision)}</span>
      </label>
    `).join("");
  if (btn) btn.style.display = "inline-flex";
}

function v48ApplyVoiceActions() {
  const chosen = V48_VOICE_PARSED.filter(x => x.checked);
  if (!chosen.length) { showToast("اختر بنداً واحداً على الأقل"); return; }
  const ds = STATE.selectedDate;
  const log = ensureHabitLog(ds);
  let offCnt = 0, spCnt = 0;
  for (const a of chosen) {
    if (a.type === "office_score") {
      log.scores[a.officeId] = a.score;
      v48TouchRev("habitLogs:" + ds);
      offCnt++;
    } else if (a.type === "spending") {
      const spObj = { id: "S" + Date.now() + Math.floor(Math.random() * 99), date: ds, createdAt: Date.now(), item: a.item, amount: a.amount, category: "أساسيات", waited24h: a.decision === "تأجيل" ? "لا" : "نعم", decision: a.decision };
      DB.spending.unshift(spObj);
      v48TouchRev("spending:" + spObj.id);
      if (spObj.decision === "تأجيل") {
        if (typeof scheduleSpend24hNotif === "function") scheduleSpend24hNotif(spObj);
        v48ScheduleExactActionAlarm(4850 + (DB.spending.length % 40), 24 * 3600, "💰 انتهت مهلة 24 ساعة في بيت المال", `هل ما زلت تحتاج «${spObj.item}» (${spObj.amount}${getCurrency()}) أم نحوله لصندوق الادخار؟`, "spending", "spend:" + spObj.id);
      }
      spCnt++;
    }
  }
  saveDB(false);
  closeEditorModal();
  hapticTap("success");
  showToast(`✓ تم حفظ ${offCnt ? offCnt + " مكاتب" : ""}${offCnt && spCnt ? " + " : ""}${spCnt ? spCnt + " إنفاق" : ""} بنجاح!`);
  render();
}

// --- Proactive 24-Hour Smart Finance (#93) ---
function v48EvalFinance24h() {
  const nowMs = Date.now();
  const ym = (STATE.selectedDate || getTodayISO()).slice(0, 7);
  const yr = ym.slice(0, 4);
  const mature = [], waiting = [];
  let savedMonth = 0, savedYear = 0, savedTotal = 0;
  for (const s of (DB.spending || [])) {
    const amt = Number(s.amount) || 0;
    if (s.decision === "إلغاء") {
      savedTotal += amt;
      if (String(s.date || "").startsWith(ym)) savedMonth += amt;
      if (String(s.date || "").startsWith(yr)) savedYear += amt;
    } else if (s.decision === "تأجيل") {
      const created = Number(s.createdAt) || parseISO(s.date || getTodayISO()).getTime();
      if ((nowMs - created) >= 24 * 3600 * 1000) mature.push(s);
      else waiting.push(s);
    }
  }
  return { mature, waiting, savedMonth, savedYear, savedTotal };
}

function v48CancelAndTransferToSavings(sid, silent = false) {
  const s = (DB.spending || []).find(x => x.id === sid);
  if (!s) return;
  s.decision = "إلغاء"; s.waited24h = "نعم"; s.transferredToSavings = true;
  v48TouchRev("spending:" + s.id);
  if (typeof cancelSpend24hNotif === "function") cancelSpend24hNotif(sid);
  const cur = getCurrency();
  let goalName = "";
  if (Array.isArray(DB.savingsGoals) && DB.savingsGoals.length > 0) {
    DB.savingsGoals[0].saved = Math.round(((Number(DB.savingsGoals[0].saved) || 0) + (Number(s.amount) || 0)) * 100) / 100;
    v48TouchRev("savingsGoals:" + DB.savingsGoals[0].id);
    goalName = DB.savingsGoals[0].name;
  } else {
    const autoGoal = { id: "SG_AUTO_" + Date.now(), name: "صندوق الوفر من قاعدة 24 ساعة", target: 500, saved: Number(s.amount) || 0 };
    DB.savingsGoals = [autoGoal];
    v48TouchRev("savingsGoals:" + autoGoal.id);
    goalName = autoGoal.name;
  }
  saveDB(false);
  if (!silent) {
    hapticTap("success");
    if (typeof playNeonSound === "function") playNeonSound("confirm");
    showToast(`💰 أُضيف ${s.amount}${cur} تلقائياً إلى «${goalName}»!`);
    render();
  }
}

function renderV48Finance24hBanner() {
  if (!v48Flags().finance24h) return "";
  const fin = v48EvalFinance24h();
  if (!fin.mature.length) return "";
  const cur = getCurrency();
  const top = fin.mature[0];
  return `<div class="card v48-fin24-banner">
    <div class="card-head">
      <h3 class="card-title">💰 قرار 24 ساعة جاهز (${fin.mature.length})</h3>
      <span class="badge green">وفرك هذا العام: ${fin.savedYear.toFixed(0)}${escHtml(cur)}</span>
    </div>
    <div style="font-size:12.5px;margin-bottom:8px;">مرّت 24 ساعة على <b>«${escHtml(top.item)}»</b> (<b>${top.amount} ${escHtml(cur)}</b>) — هل ما زلت تحتاجه فعلاً أم نحوله لصندوق الادخار؟</div>
    <div class="row-flex">
      <button class="btn xs green" onclick="v48CancelAndTransferToSavings('${escHtml(top.id)}')">💰 إلغاء وتحويل للادخار</button>
      <button class="btn xs secondary" onclick="resolveDeferredSpending('${escHtml(top.id)}','شراء')">🛒 إتمام الشراء</button>
    </div>
  </div>`;
}

// =========================================================================
// SAFE NON-INTRUSIVE LIFECYCLE HOOKS & ERROR BOUNDARY (#2)
// =========================================================================
(function wireV48Hooks() {
  // 1) Wrap render() in per-tab Error Boundary so a single view glitch never crashes the whole app
  if (typeof render === "function" && !window._v48RenderWrapped) {
    window._v48RenderWrapped = true;
    const _origRender = render;
    render = function() {
      try {
        return _origRender.apply(this, arguments);
      } catch (err) {
        if (typeof logDiag === "function") logDiag("ERR_BOUNDARY", `${STATE.tab}: ${err && err.message ? err.message : err}`);
        const mv = document.getElementById("mainView");
        if (mv) {
          mv.innerHTML = `<div class="card" style="border-right:4px solid var(--red);">
            <div class="card-head"><h3 class="card-title">🛡️ حماية الاستقرار — تم عزل خطأ عرض مؤقت</h3></div>
            <div class="small-note" style="margin-bottom:9px;">بياناتك سليمة ومحفوظة 100%. يمكنك العودة لشاشة اليوم أو إعادة المحاولة.</div>
            <div class="row-flex">
              <button class="btn green" onclick="switchTab('today',null,true)">العودة لشاشة اليوم</button>
              <button class="btn secondary" onclick="render()">إعادة المحاولة</button>
            </div>
          </div>`;
        }
      }
    };
  }

  // 2) Wrap saveDB -> structured IndexedDB v2 + revLog
  if (typeof saveDB === "function" && !window._v48SaveWrapped) {
    window._v48SaveWrapped = true;
    const _origSaveDB = saveDB;
    saveDB = function(skipTimestamp = false) {
      if (!skipTimestamp && typeof STATE !== "undefined" && STATE.selectedDate) {
        v48TouchRev("habitLogs:" + STATE.selectedDate);
        v48TouchRev("taskLogs:" + STATE.selectedDate);
      }
      _origSaveDB(skipTimestamp);
      v48SyncStructuredStoresAsync();
    };
  }

  // 3) Wrap Focus Timer -> native foreground service + optional ambient sound stop
  if (typeof startFocusTimer === "function" && !window._v48FocusWrapped) {
    window._v48FocusWrapped = true;
    const _origStart = startFocusTimer, _origPause = pauseFocusTimer, _origReset = resetFocusTimer, _origComplete = completeFocusSession;
    startFocusTimer = function() {
      _origStart();
      if (FOCUS_TIMER.mode === "countdown") {
        const off = DB.offices.find(o => o.id === FOCUS_TIMER.officeId);
        v48StartNativeFocusService(getFocusDisplaySec(), off ? ((off.icon || "") + " " + off.name) : "جلسة تركيز");
      }
    };
    pauseFocusTimer = function() { _origPause(); v48PauseNativeFocusService(); };
    resetFocusTimer = function(forceNow) { _origReset(forceNow); if (!FOCUS_TIMER.running) v48StopNativeFocusService(); };
    completeFocusSession = function(mins) {
      v48StopNativeFocusService();
      if (V48_AMBIENT_ON) v48ToggleFocusAmbientSound();
      _origComplete(mins);
    };
  }

  // 4) Wrap scheduleSpend24hNotif -> exact native alarm with inline buttons
  if (typeof scheduleSpend24hNotif === "function" && !window._v48SpendWrapped) {
    window._v48SpendWrapped = true;
    const _origSpendNotif = scheduleSpend24hNotif;
    scheduleSpend24hNotif = async function(spObj) {
      await _origSpendNotif(spObj);
      if (spObj && spObj.decision === "تأجيل") {
        const nid = typeof deterministicNotifId === "function" ? deterministicNotifId(spObj.id) : 4850;
        v48ScheduleExactActionAlarm(nid, 24 * 3600, "💰 انتهت مهلة 24 ساعة في بيت المال", `احسم قرارك في «${spObj.item}» (${spObj.amount}${getCurrency()}): إلغاء وتوفير أم شراء؟`, "spending", "spend:" + spObj.id);
      }
    };
  }

  // 5) Wrap buildWidgetPayload -> pass topOfficeId & emergencyShieldActive
  if (typeof buildWidgetPayload === "function" && !window._v48WidgetWrapped) {
    window._v48WidgetWrapped = true;
    const _origBuildW = buildWidgetPayload;
    buildWidgetPayload = function() {
      const p = _origBuildW();
      const A = computeAnalytics(STATE.metricMode, "all");
      p.topOfficeId = (A.sortedByPriority && A.sortedByPriority[0]) ? A.sortedByPriority[0].id : "";
      p.emergencyShieldActive = !!STATE.emergencyMode;
      return p;
    };
  }

  // 6) Support dynamic shortcut route "voice"
  if (typeof handleWidgetRouteAction === "function" && !window._v48RouteWrapped) {
    window._v48RouteWrapped = true;
    const _origRoute = handleWidgetRouteAction;
    handleWidgetRouteAction = function(route) {
      if (route === "voice") { openVoiceCheckinModal(); return; }
      return _origRoute.apply(this, arguments);
    };
  }

  // 7) Run startup self-check, visual modes, and drain pending widget actions
  v48ApplyVisualModes();
  v48StartupSelfCheck();
  setTimeout(() => { v48ConsumeNativeWidgetActions(); v48CaptureDailySnapshot(false); }, 650);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { v48ApplyVisualModes(); v48ConsumeNativeWidgetActions(); }
  });
})();

function v48CopyFridayBrief() {
  const txt = window._V48_LAST_BRIEF || "";
  if (!txt) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => showToast("✓ تم نسخ التقرير التنفيذي")).catch(() => showToast("⚠ تعذّر النسخ"));
  } else {
    showToast("✓ التقرير جاهز للنسخ من المربع أعلاه");
  }
}
