// =========================================================================
// 1B. HYBRID SECURITY ENGINE (NATIVE BIOMETRIC + 9-DOT PATTERN + PIN)
// =========================================================================
let AUTH_IN_PROGRESS = false;
let SHARE_IN_PROGRESS = false;
let LAST_HIDDEN_AT = 0;
let ACTIVE_LOCK_VIEW = "pin"; // "bio" | "pattern" | "pin"
let PATTERN_SETUP_STATE = { step: 1, firstSeq: "", currentSeq: [] };

function isAnyLockEnabled() {
  return !!(PREFS.bioEnabled || (PREFS.patternEnabled && PREFS.patternHash) || (PREFS.pinEnabled && PREFS.pinHash));
}

function getNativeBiometricPlugin() {
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) return null;
  const P = cap.Plugins || {};
  if (P.BiometricAuthNative) return { kind: "aparajita_native", plugin: P.BiometricAuthNative };
  if (P.BiometricAuth) return { kind: "aparajita", plugin: P.BiometricAuth };
  if (P.NativeBiometric) return { kind: "capgo", plugin: P.NativeBiometric };
  return null;
}

async function checkNativeBiometricStatus() {
  const bio = getNativeBiometricPlugin();
  if (!bio) return { supported: false, reason: "متاح داخل تطبيق أندرويد المثبّت فقط" };
  try {
    if (bio.kind === "aparajita_native" || bio.kind === "aparajita") {
      const info = await bio.plugin.checkBiometry();
      const ok = !!(info && (info.isAvailable || info.strongBiometryIsAvailable || info.deviceIsSecure));
      return { supported: ok, info, reason: info && info.reason ? info.reason : "" };
    }
    if (bio.kind === "capgo") {
      const info = await bio.plugin.isAvailable({ useFallback: true });
      return { supported: !!(info && info.isAvailable), info, reason: "" };
    }
  } catch (err) {
    return { supported: false, reason: String(err && err.message ? err.message : err) };
  }
  return { supported: false, reason: "" };
}

async function runNativeBiometricPrompt(reasonText) {
  const bio = getNativeBiometricPlugin();
  if (!bio) throw new Error("BIOMETRIC_NOT_NATIVE");
  AUTH_IN_PROGRESS = true;
  try {
    if (bio.kind === "aparajita_native") {
      await bio.plugin.checkBiometry();
      await bio.plugin.internalAuthenticate({
        reason: reasonText || "التحقق من بصمة الشاشة أو قفل الهاتف",
        allowDeviceCredential: true,
        androidTitle: PREFS.appTitle || "منظومة المكاتب الـ 11",
        androidSubtitle: reasonText || "استخدم بصمة الشاشة أو نمط/رمز قفل الهاتف",
        androidConfirmationRequired: false
      });
      return true;
    }
    if (bio.kind === "aparajita") {
      await bio.plugin.checkBiometry();
      await bio.plugin.authenticate({
        reason: reasonText || "التحقق من بصمة الشاشة أو قفل الهاتف",
        allowDeviceCredential: true,
        androidTitle: PREFS.appTitle || "منظومة المكاتب الـ 11",
        androidSubtitle: reasonText || "استخدم بصمة الشاشة أو نمط/رمز قفل الهاتف",
        androidConfirmationRequired: false
      });
      return true;
    }
    if (bio.kind === "capgo") {
      await bio.plugin.verifyIdentity({
        reason: reasonText || "التحقق من الهوية",
        title: PREFS.appTitle || "منظومة المكاتب الـ 11",
        subtitle: "ضع إصبعك على بصمة الشاشة",
        useFallback: true
      });
      return true;
    }
    throw new Error("BIOMETRIC_UNSUPPORTED");
  } finally {
    setTimeout(() => { AUTH_IN_PROGRESS = false; }, 650);
  }
}

let LOCK_FAIL_COUNT = 0;
let LOCK_UNTIL_TS = 0;

function checkLockoutActive() {
  const now = Date.now();
  if (LOCK_UNTIL_TS > now) {
    const sec = Math.ceil((LOCK_UNTIL_TS - now) / 1000);
    const errEl = document.getElementById("pinErr");
    if (errEl) errEl.textContent = `⏳ محاولات كثيرة — انتظر ${sec} ثانية`;
    return true;
  }
  return false;
}

function registerLockFailure() {
  LOCK_FAIL_COUNT++;
  if (LOCK_FAIL_COUNT >= 5) {
    LOCK_UNTIL_TS = Date.now() + 30000;
    LOCK_FAIL_COUNT = 0;
    const errEl = document.getElementById("pinErr");
    if (errEl) errEl.textContent = "🔒 تم إيقاف المحاولات 30 ثانية لحماية بياناتك";
    logDiag("WARN", "Lockout triggered after 5 failed attempts");
    return true;
  }
  return false;
}

function unlockAppSuccess() {
  LOCK_FAIL_COUNT = 0;
  LOCK_UNTIL_TS = 0;
  PIN_INPUT = "";
  const errEl = document.getElementById("pinErr");
  if (errEl) errEl.textContent = "";
  const ov = document.getElementById("pinOverlay");
  if (ov) ov.classList.remove("show");
  if (!flushPendingWidgetRoute() && !flushPendingNotifRoute()) maybeShowWhatsNew();
}

function renderLockView() {
  const bioBtn = document.getElementById("lockBioBtn");
  const patBox = document.getElementById("lockPatternBox");
  const pinBox = document.getElementById("lockPinBox");
  const subEl = document.getElementById("lockSubtitle");
  const swWrap = document.getElementById("lockSwitchWrap");
  const swBtn = document.getElementById("lockSwitchBtn");

  const hasBio = !!PREFS.bioEnabled;
  const hasPat = !!(PREFS.patternEnabled && PREFS.patternHash);
  const hasPin = !!(PREFS.pinEnabled && PREFS.pinHash);

  if (bioBtn) bioBtn.style.display = hasBio ? "flex" : "none";
  if (patBox) patBox.style.display = (ACTIVE_LOCK_VIEW === "pattern" && hasPat) ? "block" : "none";
  if (pinBox) pinBox.style.display = (ACTIVE_LOCK_VIEW === "pin" && hasPin) ? "block" : "none";

  if (ACTIVE_LOCK_VIEW === "pattern" && hasPat) {
    if (subEl) subEl.textContent = "ارسم نمط القفل (أو استخدم بصمة الشاشة)";
    mountPatternBoard("lockPatternWrap", "lockPatternSvg", "lockPatternGrid", handleLockPatternComplete);
  } else if (ACTIVE_LOCK_VIEW === "pin" && hasPin) {
    if (subEl) subEl.textContent = "أدخل رمز القفل السري للمتابعة";
    renderPinDots();
  } else if (hasBio) {
    if (subEl) subEl.textContent = "اضغط الزر أدناه للفتح ببصمة الشاشة أو قفل الهاتف";
  }

  if (swWrap && swBtn) {
    if (hasPat && hasPin) {
      swWrap.style.display = "block";
      swBtn.textContent = ACTIVE_LOCK_VIEW === "pattern" ? "🔢 التبديل إلى رمز PIN" : "🔗 التبديل إلى نمط النقاط";
    } else {
      swWrap.style.display = "none";
    }
  }
}

function toggleLockAltMethod() {
  if (ACTIVE_LOCK_VIEW === "pattern" && PREFS.pinEnabled && PREFS.pinHash) ACTIVE_LOCK_VIEW = "pin";
  else if (PREFS.patternEnabled && PREFS.patternHash) ACTIVE_LOCK_VIEW = "pattern";
  document.getElementById("pinErr").textContent = "";
  PIN_INPUT = "";
  renderLockView();
}

function lockAppNow(autoPromptBio = true) {
  if (!isAnyLockEnabled()) return;
  PIN_INPUT = "";
  const errEl = document.getElementById("pinErr");
  if (errEl) errEl.textContent = "";

  if (PREFS.patternEnabled && PREFS.patternHash) ACTIVE_LOCK_VIEW = "pattern";
  else if (PREFS.pinEnabled && PREFS.pinHash) ACTIVE_LOCK_VIEW = "pin";
  else ACTIVE_LOCK_VIEW = "bio";

  document.getElementById("pinOverlay").classList.add("show");
  renderLockView();

  if (autoPromptBio && PREFS.bioEnabled && getNativeBiometricPlugin()) {
    setTimeout(() => { triggerBiometricUnlock(); }, 220);
  }
}

async function triggerBiometricUnlock() {
  const errEl = document.getElementById("pinErr");
  if (!getNativeBiometricPlugin()) {
    if (errEl) errEl.textContent = "البصمة تعمل داخل تطبيق أندرويد؛ استخدم النمط أو رمز PIN هنا";
    return;
  }
  try {
    if (errEl) errEl.textContent = "";
    const ok = await runNativeBiometricPrompt("افتح منظومة المكاتب ببصمة الشاشة أو قفل الهاتف");
    if (ok) unlockAppSuccess();
  } catch (err) {
    if (errEl) errEl.textContent = "لم يكتمل التحقق — أعد المحاولة أو استخدم النمط / PIN";
  }
}

function renderPinDots() {
  const len = Math.max(4, PREFS.pinLen || 4);
  const box = document.getElementById("pinDots");
  if (!box) return;
  const count = Math.max(len, PIN_INPUT.length);
  let html = "";
  for (let i = 0; i < count; i++) {
    html += `<span class="pin-dot ${i < PIN_INPUT.length ? 'filled' : ''}"></span>`;
  }
  box.innerHTML = html;
}

function pinPress(d) {
  if (PIN_INPUT.length >= 6) return;
  PIN_INPUT += d;
  document.getElementById("pinErr").textContent = "";
  renderPinDots();
  if (PIN_INPUT.length === (PREFS.pinLen || 4)) {
    setTimeout(pinSubmit, 120);
  }
}

function pinBack() {
  PIN_INPUT = PIN_INPUT.slice(0, -1);
  renderPinDots();
}

function pinClear() {
  PIN_INPUT = "";
  document.getElementById("pinErr").textContent = "";
  renderPinDots();
}

async function pinSubmit() {
  if (checkLockoutActive()) { PIN_INPUT = ""; renderPinDots(); return; }
  if (!PIN_INPUT) return;
  const candidate = PIN_INPUT;
  const ok = await verifySecretAsync(candidate, PREFS.pinHash, "pinHash");
  if (ok) {
    unlockAppSuccess();
  } else {
    hapticTap("error");
    if (!registerLockFailure()) {
      document.getElementById("pinErr").textContent = `✕ الرمز غير صحيح (المحاولة ${LOCK_FAIL_COUNT}/5)`;
    }
    PIN_INPUT = "";
    renderPinDots();
  }
}

// --- 9-DOT INTERACTIVE PATTERN BOARD (TOUCH + MOUSE) ---
const PATTERN_CENTERS = [
  [41, 41], [122, 41], [203, 41],
  [41, 122], [122, 122], [203, 122],
  [41, 203], [122, 203], [203, 203]
];
const PATTERN_MIDPOINTS = {
  "0-2": 1, "2-0": 1, "3-5": 4, "5-3": 4, "6-8": 7, "8-6": 7,
  "0-6": 3, "6-0": 3, "1-7": 4, "7-1": 4, "2-8": 5, "8-2": 5,
  "0-8": 4, "8-0": 4, "2-6": 4, "6-2": 4
};

function mountPatternBoard(wrapId, svgId, gridId, onComplete, strokeColor = "#FBBF24") {
  const wrap = document.getElementById(wrapId);
  const svg = document.getElementById(svgId);
  const grid = document.getElementById(gridId);
  if (!wrap || !svg || !grid) return;

  grid.innerHTML = Array.from({ length: 9 }, (_, i) =>
    `<div class="p-dot" data-idx="${i}"><span class="p-dot-core"></span></div>`
  ).join("");
  svg.innerHTML = "";

  let drawing = false;
  let seq = [];
  let curPt = null;

  function drawLines(isErr = false) {
    const col = isErr ? "#F87171" : strokeColor;
    let lines = "";
    for (let i = 1; i < seq.length; i++) {
      const [x1, y1] = PATTERN_CENTERS[seq[i - 1]];
      const [x2, y2] = PATTERN_CENTERS[seq[i]];
      lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="5" stroke-linecap="round" opacity="0.88"/>`;
    }
    if (drawing && seq.length && curPt) {
      const [lx, ly] = PATTERN_CENTERS[seq[seq.length - 1]];
      lines += `<line x1="${lx}" y1="${ly}" x2="${curPt.x.toFixed(1)}" y2="${curPt.y.toFixed(1)}" stroke="${col}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`;
    }
    svg.innerHTML = lines;
    grid.querySelectorAll(".p-dot").forEach((el, idx) => {
      el.classList.toggle("active", seq.includes(idx));
      el.classList.toggle("err", isErr && seq.includes(idx));
    });
  }

  function addDot(idx) {
    if (seq.includes(idx)) return;
    if (seq.length) {
      const prev = seq[seq.length - 1];
      const mid = PATTERN_MIDPOINTS[`${prev}-${idx}`];
      if (mid !== undefined && !seq.includes(mid)) seq.push(mid);
    }
    seq.push(idx);
  }

  function hitTest(clientX, clientY) {
    const rect = wrap.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 244;
    const y = ((clientY - rect.top) / rect.height) * 244;
    curPt = { x, y };
    for (let i = 0; i < 9; i++) {
      const [cx, cy] = PATTERN_CENTERS[i];
      if (Math.hypot(x - cx, y - cy) <= 30) {
        addDot(i);
        break;
      }
    }
    drawLines(false);
  }

  function onStart(e) {
    e.preventDefault();
    drawing = true;
    seq = [];
    const pt = e.touches ? e.touches[0] : e;
    hitTest(pt.clientX, pt.clientY);
  }

  function onMove(e) {
    if (!drawing) return;
    e.preventDefault();
    const pt = e.touches ? e.touches[0] : e;
    hitTest(pt.clientX, pt.clientY);
  }

  function onEnd() {
    if (!drawing) return;
    drawing = false;
    curPt = null;
    const finalSeq = [...seq];
    drawLines(false);
    if (finalSeq.length > 0) {
      const res = onComplete(finalSeq.join("-"), finalSeq.length);
      if (res === false) {
        drawLines(true);
        setTimeout(() => { seq = []; drawLines(false); }, 550);
      } else {
        setTimeout(() => { seq = []; drawLines(false); }, 250);
      }
    }
  }

  // Replace listeners cleanly by cloning wrap handlers on wrapper properties
  wrap.onpointerdown = onStart;
  wrap.onpointermove = onMove;
  wrap.onpointerup = onEnd;
  wrap.onpointercancel = onEnd;
  wrap.ontouchstart = onStart;
  wrap.ontouchmove = onMove;
  wrap.ontouchend = onEnd;
}

function handleLockPatternComplete(seqStr, len) {
  const errEl = document.getElementById("pinErr");
  if (checkLockoutActive()) return false;
  if (len < 4) {
    if (errEl) errEl.textContent = "اربط 4 نقاط على الأقل";
    return false;
  }
  verifySecretAsync("pat_" + seqStr, PREFS.patternHash, "patternHash").then(ok => {
    if (ok) {
      unlockAppSuccess();
    } else {
      const wrap = document.getElementById("lockPatternWrap");
      if (wrap) {
        wrap.classList.remove("shake");
        void wrap.offsetWidth;
        wrap.classList.add("shake");
      }
      hapticTap("error");
      if (!registerLockFailure() && errEl) {
        errEl.textContent = `✕ النمط غير صحيح (المحاولة ${LOCK_FAIL_COUNT}/5)`;
      }
    }
  });
  return true;
}

// =========================================================================
// 1C. GOOGLE DRIVE CLOUD SYNC ENGINE (APPS SCRIPT MULTI-DEVICE SYNC)
// =========================================================================
let AUTO_SYNC_TIMER = null;
let CLOUD_SYNC_BUSY = false;

function isCloudConfigured() {
  return !!(PREFS.syncUrl && PREFS.syncUrl.trim().startsWith("https://") && PREFS.syncSecret && PREFS.syncSecret.trim().length >= 4 && PREFS.syncEmail && PREFS.syncEmail.includes("@"));
}

function fmtDateTimeAr(ts) {
  if (!ts) return "—";
  const dt = new Date(Number(ts));
  if (isNaN(dt.getTime())) return "—";
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  const hh = String(dt.getHours()).padStart(2, "0");
  const mm = String(dt.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} (${hh}:${mm})`;
}

async function callCloudApi(bodyObj) {
  if (!isCloudConfigured()) throw new Error("NOT_CONFIGURED");
  const payload = {
    ...bodyObj,
    secret: PREFS.syncSecret.trim(),
    email: PREFS.syncEmail.trim().toLowerCase(),
    deviceName: (PREFS.syncDeviceName || "Android").trim()
  };
  const resp = await fetch(PREFS.syncUrl.trim(), {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
    redirect: "follow"
  });
  if (!resp.ok) throw new Error("HTTP_" + resp.status);
  const text = await resp.text();
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error("INVALID_SERVER_RESPONSE"); }
  return data;
}

function buildCloudSyncPayload() {
  return {
    ...DB,
    _prefs: {
      palette: PREFS.palette,
      customPrimary: PREFS.customPrimary,
      customAccent: PREFS.customAccent,
      fontSize: PREFS.fontSize,
      density: PREFS.density,
      defaultMetric: PREFS.defaultMetric,
      appTitle: PREFS.appTitle,
      appSub: PREFS.appSub,
      appIconId: PREFS.appIconId,
      uiStylePreset: PREFS.uiStylePreset,
      barStylePreset: PREFS.barStylePreset,
      cardStylePreset: PREFS.cardStylePreset,
      font3dMode: PREFS.font3dMode,
      fontFamilyKey: PREFS.fontFamilyKey,
      fontScalePct: PREFS.fontScalePct,
      fajrHabitIds: PREFS.fajrHabitIds,
      eveningHabitIds: PREFS.eveningHabitIds,
      hiddenDashTabs: PREFS.hiddenDashTabs,
      pageTransitionEffect: PREFS.pageTransitionEffect,
      swipeEnabled: PREFS.swipeEnabled,
      swipeScope: PREFS.swipeScope,
      swipeDir: PREFS.swipeDir,
      swipeLoop: PREFS.swipeLoop,
      transitionSpeedMs: PREFS.transitionSpeedMs,
      modalStyle3d: PREFS.modalStyle3d,
      pop3dLevel: PREFS.pop3dLevel
    }
  };
}

function mapCloudErrorAr(code) {
  const map = {
    NOT_CONFIGURED: "أكمل إعداد حساب غوغل والرابط وكلمة السر أولاً",
    UNAUTHORIZED: "كلمة السر لا تطابق SECRET_KEY في سكربت غوغل",
    EMAIL_MISMATCH: "البريد الإلكتروني لا يطابق ALLOWED_EMAIL في سكربت غوغل",
    SECRET_NOT_SET: "لم تغيّر كلمة السر الافتراضية داخل Google Apps Script",
    INVALID_SERVER_RESPONSE: "تأكد أن رابط النشر ينتهي بـ /exec وصلاحيته «أي شخص»"
  };
  return map[code] || ("خطأ اتصال بالسحابة: " + code);
}

function saveCloudSyncSettings() {
  const email = (document.getElementById("csEmail").value || "").trim();
  const url = (document.getElementById("csUrl").value || "").trim();
  const secret = (document.getElementById("csSecret").value || "").trim();
  const dev = (document.getElementById("csDevice").value || "").trim() || "هاتفي الأساسي";
  const auto = !!(document.getElementById("csAuto") && document.getElementById("csAuto").checked);

  if (email && !email.includes("@")) { showToast("أدخل بريد Gmail صحيحاً"); return; }
  if (url && !url.startsWith("https://")) { showToast("يجب أن يبدأ الرابط بـ https://"); return; }

  PREFS.syncEmail = email;
  PREFS.syncUrl = url;
  PREFS.syncSecret = secret;
  PREFS.syncDeviceName = dev;
  const encOn = !!(document.getElementById("csEncOn") && document.getElementById("csEncOn").checked);
  const encHint = (document.getElementById("csEncHint") ? document.getElementById("csEncHint").value : "").trim();
  PREFS.syncAuto = auto;
  PREFS.cloudEncryptEnabled = encOn;
  PREFS.cloudEncryptHint = encHint;
  savePrefs();
  if (encOn && !CLOUD_PASS_CACHE) {
    showToast("✓ حُفظت الإعدادات — اضغط «ضبط كلمة مرور الجلسة» للتشفير");
  } else {
    showToast("✓ تم حفظ إعدادات سحابة غوغل");
  }
  render();
}

async function testCloudPing() {
  if (!isCloudConfigured()) { showToast("أدخل بريد غوغل والرابط وكلمة السر واحفظها أولاً"); return; }
  showToast("⏳ جاري فحص الاتصال بسحابة غوغل...");
  try {
    const res = await callCloudApi({ action: "ping" });
    if (!res.ok) {
      PREFS.lastSyncStatus = mapCloudErrorAr(res.error);
      savePrefs();
      showToast("⚠ " + PREFS.lastSyncStatus);
      render();
      return;
    }
    if (!res.exists) {
      PREFS.lastSyncStatus = "متصل بنجاح ✓ — السحابة فارغة وجاهزة لأول رفع";
    } else {
      PREFS.lastSyncStatus = `متصل بنجاح ✓ — آخر رفع: ${fmtDateTimeAr(res.updatedAt)} من (${res.deviceName || 'جهاز'}) • ${res.daysCount || 0} يوماً`;
    }
    savePrefs();
    showToast("✓ الاتصال بسحابة Google Drive سليم 100%");
    render();
  } catch (err) {
    PREFS.lastSyncStatus = mapCloudErrorAr(err.message || err);
    savePrefs();
    showToast("⚠ تعذّر الاتصال — تحقق من الإنترنت والرابط");
    render();
  }
}

async function cloudPushNow(force = false, silent = false) {
  if (!isCloudConfigured()) { if (!silent) showToast("أكمل إعداد سحابة غوغل أولاً"); return false; }
  if (CLOUD_SYNC_BUSY) return false;
  CLOUD_SYNC_BUSY = true;
  if (!silent) showToast("⬆️ جاري الرفع إلى Google Drive...");
  try {
    let pushPayload = buildCloudSyncPayload();
    if (PREFS.cloudEncryptEnabled) {
      if (!CLOUD_PASS_CACHE) {
        CLOUD_SYNC_BUSY = false;
        if (silent) {
          PREFS.lastSyncStatus = "🔒 أدخل كلمة مرور تشفير السحابة لاستكمال الرفع التلقائي";
          savePrefs();
          return false;
        }
        promptSetCloudPassphrase(() => { cloudPushNow(force, false); });
        return false;
      }
      pushPayload = await encryptVaultJSON(pushPayload, CLOUD_PASS_CACHE);
    }
    const nowTs = Math.max(Date.now(), PREFS.localUpdatedAt || 0);
    const res = await callCloudApi({
      action: "push",
      updatedAt: nowTs,
      lastSyncedAt: PREFS.lastSyncedAt || 0,
      force: !!force,
      payload: pushPayload
    });
    if (!res.ok) {
      if (res.error === "CONFLICT") {
        CLOUD_SYNC_BUSY = false;
        if (!silent) openSyncConflictModal(res.cloudUpdatedAt, res.cloudDevice);
        return false;
      }
      PREFS.lastSyncStatus = mapCloudErrorAr(res.error);
      savePrefs();
      if (!silent) showToast("⚠ " + PREFS.lastSyncStatus);
      render();
      return false;
    }
    PREFS.localUpdatedAt = res.updatedAt || nowTs;
    PREFS.lastSyncedAt = res.updatedAt || nowTs;
    PREFS.lastBackupDate = getTodayISO();
    PREFS.lastSyncStatus = `✓ تم الرفع بنجاح: ${fmtDateTimeAr(PREFS.lastSyncedAt)}`;
    savePrefs();
    if (!silent) showToast("☁️ تم حفظ بياناتك على Google Drive بنجاح");
    render();
    return true;
  } catch (err) {
    PREFS.lastSyncStatus = mapCloudErrorAr(err.message || err);
    savePrefs();
    if (!silent) showToast("⚠ فشل الرفع للسحابة — تأكد من الاتصال بالإنترنت");
    render();
    return false;
  } finally {
    CLOUD_SYNC_BUSY = false;
  }
}

async function cloudPullNow(skipConfirm = false) {
  if (!isCloudConfigured()) { showToast("أكمل إعداد سحابة غوغل أولاً"); return false; }
  if (CLOUD_SYNC_BUSY) return false;
  if (!skipConfirm && !(await uiConfirmAsync("سحب أحدث نسخة من Google Drive واستبدال بيانات هذا الهاتف بها؟", { title: "☁️ استعادة من السحابة", okText: "نعم، اسحب الآن" }))) return false;
  CLOUD_SYNC_BUSY = true;
  showToast("⬇️ جاري السحب من Google Drive...");
  try {
    const res = await callCloudApi({ action: "pull" });
    if (!res.ok) {
      PREFS.lastSyncStatus = mapCloudErrorAr(res.error);
      savePrefs();
      showToast("⚠ " + PREFS.lastSyncStatus);
      render();
      return false;
    }
    if (!res.exists || !res.payload) {
      showToast("السحابة فارغة حالياً — اضغط «رفع للسحابة» أولاً");
      return false;
    }
    let pulledObj = res.payload;
    if (isEncryptedEnvelope(pulledObj)) {
      if (CLOUD_PASS_CACHE) {
        try {
          pulledObj = await decryptVaultJSON(pulledObj, CLOUD_PASS_CACHE);
        } catch (decErr) {
          CLOUD_PASS_CACHE = "";
          CLOUD_SYNC_BUSY = false;
          openPassphrasePromptModal(
            "🔐 فك تشفير نسخة السحابة",
            "كلمة مرور الجلسة الحالية لا تطابق هذه النسخة — أدخل كلمة المرور الصحيحة:",
            PREFS.cloudEncryptHint,
            async (pw) => {
              const dec = await decryptVaultJSON(res.payload, pw);
              CLOUD_PASS_CACHE = pw;
              applyImportedJSON(dec);
              const ts2 = res.updatedAt || Date.now();
              PREFS.localUpdatedAt = ts2;
              PREFS.lastSyncedAt = ts2;
              PREFS.lastSyncStatus = `✓ تم السحب وفك التشفير بنجاح من (${res.deviceName || 'سحابة غوغل'}): ${fmtDateTimeAr(ts2)}`;
              savePrefs();
              saveDB(true);
              showToast("✓ تمت استعادة وفك تشفير بياناتك من Google Drive!");
              render();
            }
          );
          return false;
        }
      } else {
        CLOUD_SYNC_BUSY = false;
        openPassphrasePromptModal(
          "🔐 فك تشفير نسخة السحابة",
          "النسخة المحفوظة على Google Drive مشفّرة (AES-256). أدخل كلمة المرور لفك التشفير والاستعادة:",
          PREFS.cloudEncryptHint,
          async (pw) => {
            const dec = await decryptVaultJSON(res.payload, pw);
            CLOUD_PASS_CACHE = pw;
            applyImportedJSON(dec);
            const ts2 = res.updatedAt || Date.now();
            PREFS.localUpdatedAt = ts2;
            PREFS.lastSyncedAt = ts2;
            PREFS.lastSyncStatus = `✓ تم السحب وفك التشفير بنجاح من (${res.deviceName || 'سحابة غوغل'}): ${fmtDateTimeAr(ts2)}`;
            savePrefs();
            saveDB(true);
            showToast("✓ تمت استعادة وفك تشفير بياناتك من Google Drive!");
            render();
          }
        );
        return false;
      }
    }
    applyImportedJSON(pulledObj);
    const ts = res.updatedAt || Date.now();
    PREFS.localUpdatedAt = ts;
    PREFS.lastSyncedAt = ts;
    PREFS.lastSyncStatus = `✓ تم السحب بنجاح من (${res.deviceName || 'سحابة غوغل'}): ${fmtDateTimeAr(ts)}`;
    savePrefs();
    saveDB(true);
    showToast("✓ تمت استعادة أحدث بياناتك من Google Drive!");
    render();
    return true;
  } catch (err) {
    PREFS.lastSyncStatus = mapCloudErrorAr(err.message || err);
    savePrefs();
    showToast("⚠ تعذّر السحب من السحابة — تحقق من الإنترنت");
    render();
    return false;
  } finally {
    CLOUD_SYNC_BUSY = false;
  }
}

function openSyncConflictModal(cloudUpdatedAt, cloudDevice) {
  const localDays = Object.keys(DB.habitLogs || {}).length;
  openEditorModal("⚠️ تعارض بين نسختين — اختر النسخة الأحدث", `
    <div class="shield-box">توجد نسخة أحدث على <b>Google Drive</b> تم رفعها من جهاز آخر. اختر الإجراء الآمن حتى لا تضيع أي بيانات:</div>
    <div class="list-item" style="cursor:default;">
      <b>📱 نسخة هذا الهاتف (${escHtml(PREFS.syncDeviceName)})</b>
      <div class="small-note">آخر تعديل محلي: ${fmtDateTimeAr(PREFS.localUpdatedAt)} • ${localDays} يوم عادات</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>☁️ نسخة سحابة غوغل (${escHtml(cloudDevice || 'جهاز آخر')})</b>
      <div class="small-note">آخر رفع سحابي: ${fmtDateTimeAr(cloudUpdatedAt)}</div>
    </div>
    <div style="display:grid;gap:8px;margin-top:10px;">
      <button class="btn green full" onclick="closeEditorModal();cloudPullNow(true)">⬇️ اعتماد نسخة السحابة (سحبها لهذا الهاتف)</button>
      <button class="btn full" onclick="closeEditorModal();cloudPushNow(true,false)">⬆️ اعتماد نسخة هذا الهاتف (رفعها فوق السحابة)</button>
      <button class="btn secondary full" onclick="closeEditorModal()">إلغاء (مراجعة لاحقاً)</button>
    </div>
  `);
}

async function smartCloudSync() {
  if (!isCloudConfigured()) {
    STATE.tab = "rules"; STATE.rulesSubTab = "cloud"; syncTopbar(); render();
    showToast("أدخل إعدادات سحابة غوغل هنا أولاً");
    return;
  }
  if (CLOUD_SYNC_BUSY) return;
  showToast("🔄 جاري المزامنة الذكية مع سحابة غوغل...");
  try {
    const ping = await callCloudApi({ action: "ping" });
    if (!ping.ok) {
      PREFS.lastSyncStatus = mapCloudErrorAr(ping.error);
      savePrefs();
      showToast("⚠ " + PREFS.lastSyncStatus);
      render();
      return;
    }
    const cloudTs = Number(ping.updatedAt || 0);
    const lastSync = Number(PREFS.lastSyncedAt || 0);
    const localTs = Number(PREFS.localUpdatedAt || 0);
    const localDirty = localTs > lastSync;
    const cloudNewer = ping.exists && cloudTs > lastSync;

    if (!ping.exists) {
      await cloudPushNow(true, false);
    } else if (cloudNewer && localDirty) {
      openSyncConflictModal(cloudTs, ping.deviceName);
    } else if (cloudNewer && !localDirty) {
      await cloudPullNow(true);
    } else if (localDirty && !cloudNewer) {
      await cloudPushNow(false, false);
    } else {
      PREFS.lastSyncStatus = `✓ بياناتك متطابقة ومحدّثة (${fmtDateTimeAr(cloudTs)})`;
      savePrefs();
      showToast("✓ هاتفك وسحابة غوغل متطابقان تماماً");
      render();
    }
  } catch (err) {
    showToast("⚠ تعذّر الاتصال بالسحابة — تحقق من الإنترنت");
  }
}

function quickCloudSyncTap() {
  if (!isCloudConfigured()) {
    STATE.tab = "rules";
    STATE.rulesSubTab = "cloud";
    syncTopbar();
    render();
    return;
  }
  smartCloudSync();
}

function scheduleAutoCloudSync() {
  if (!PREFS.syncAuto || !isCloudConfigured()) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  clearTimeout(AUTO_SYNC_TIMER);
  AUTO_SYNC_TIMER = setTimeout(() => {
    cloudPushNow(false, true);
  }, 4500);
}

