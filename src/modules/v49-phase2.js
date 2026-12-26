/* =========================================================================
   V49.0 PHASE 2 — TITAN FLOW RUNTIME ENGINE (20 PERFORMANCE & UX UPGRADES)
   Covers:
    - #13 Idle Prefetch for Lazy Chunks (chunk-charts.js)
    - #14 Web Worker Off-Thread Heavy Analytics Bridge
    - #15 Progressive Virtual List Auto-Loader (IntersectionObserver)
    - #17 Dynamic 450ms Text Debounce + #50 Unsaved-Text Guard & Auto-Flush
    - #18 Background Pause Engine (visibilitychange)
    - #19 Auto Low-Battery Saver (<20% via Battery API)
    - #20 Active-Scroll Repaint Guard
    - #21 Automatic Canvas Image Compressor (256x256 WebP/PNG <= 40KB)
    - #46 Zero-Conflict Swipe-to-Mark Gesture on .habit-row
    - #47 Customizable Floating Action Button (+ FAB)
    - #49 Automatic Per-Tab & Modal Scroll Restoration
    - #52/#54 Extended 6-Second Undo Toast & Smart Tiered Confirmation
   ========================================================================= */

const V49_DEFAULT_PREFS = {
  swipeToMark: true,
  autoBatterySaver: true,
  scrollRestore: true,
  fabAction: "speed" // "speed" | "voice" | "focus" | "spending" | "calendar" | "hidden"
};

function v49Prefs() {
  if (!PREFS.v49 || typeof PREFS.v49 !== "object") {
    PREFS.v49 = { ...V49_DEFAULT_PREFS };
  }
  return { ...V49_DEFAULT_PREFS, ...PREFS.v49 };
}

function v49SetPref(key, val) {
  PREFS.v49 = { ...v49Prefs(), [key]: val };
  savePrefs();
  v49UpdateFabUI();
  if (document.getElementById("v48FlagsBody") && typeof openV48FeatureFlagsModal === "function") {
    openV48FeatureFlagsModal();
  }
}

// =========================================================================
// #21 AUTOMATIC CANVAS IMAGE COMPRESSOR (256x256 WebP/PNG <= 40KB)
// =========================================================================
function v49CompressLogoCanvas(img, forcePng = false) {
  const maxBytes = (typeof OFF11_CONST !== "undefined" && OFF11_CONST.IMAGE_MAX_BYTES) || 40960;
  const maxDim = (typeof OFF11_CONST !== "undefined" && OFF11_CONST.IMAGE_MAX_DIM) || 256;
  const minSide = Math.min(img.width || maxDim, img.height || maxDim);
  const sx = Math.max(0, ((img.width || minSide) - minSide) / 2);
  const sy = Math.max(0, ((img.height || minSide) - minSide) / 2);

  function renderAt(dim, mime, qual) {
    const c = document.createElement("canvas");
    c.width = dim; c.height = dim;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, dim, dim);
    const dataUrl = qual !== undefined ? c.toDataURL(mime, qual) : c.toDataURL(mime);
    const bytes = Math.round((dataUrl.length * 3) / 4);
    return { dataUrl, bytes, kb: Math.max(1, Math.round(bytes / 1024)), dim, mime };
  }

  if (!forcePng) {
    // Prefer WebP with iterative quality downscale so stored logo stays <= 40KB
    for (const q of [0.82, 0.68, 0.54, 0.42]) {
      const res = renderAt(maxDim, "image/webp", q);
      if (res.dataUrl.startsWith("data:image/webp") && res.bytes <= maxBytes) return res;
    }
    const smallerWebp = renderAt(192, "image/webp", 0.6);
    if (smallerWebp.dataUrl.startsWith("data:image/webp") && smallerWebp.bytes <= maxBytes) return smallerWebp;
  }

  // PNG path (required for Android ShortcutManager or if WebP unsupported)
  for (const dim of [maxDim, 192, 144, 128]) {
    const res = renderAt(dim, "image/png");
    if (res.bytes <= maxBytes || dim === 128) return res;
  }
  return renderAt(128, "image/png");
}

// =========================================================================
// #14 DEDICATED WEB WORKER ANALYTICS ENGINE (WITH SAFE FALLBACK)
// =========================================================================
let _V49_WORKER = null;
let _V49_WORKER_TIMER = null;
const V49_WORKER_STATE = { supported: false, active: false, lastRev: 0, lastResult: null };

function v49InitAnalyticsWorker() {
  if (typeof Worker === "undefined" || _V49_WORKER) return;
  try {
    _V49_WORKER = new Worker("assets/analytics-worker.js");
    V49_WORKER_STATE.supported = true;
    _V49_WORKER.onmessage = (ev) => {
      const d = ev && ev.data;
      if (d && d.type === "RESULT_HEAVY") {
        V49_WORKER_STATE.active = true;
        V49_WORKER_STATE.lastRev = d.rev;
        V49_WORKER_STATE.lastResult = d;
        if (typeof logDiag === "function") {
          logDiag("WORKER", `Background analytics rev=${d.rev} (${d.totalDays}d) ready`);
        }
      }
    };
    _V49_WORKER.onerror = () => {
      V49_WORKER_STATE.supported = false;
      try { _V49_WORKER.terminate(); } catch (e) {}
      _V49_WORKER = null;
    };
  } catch (e) {
    V49_WORKER_STATE.supported = false;
  }
}

function v49ScheduleWorkerCompute() {
  if (!_V49_WORKER || document.hidden) return;
  if (V49_WORKER_STATE.lastRev === DB_REV) return;
  clearTimeout(_V49_WORKER_TIMER);
  _V49_WORKER_TIMER = setTimeout(() => {
    if (!_V49_WORKER || document.hidden) return;
    try {
      _V49_WORKER.postMessage({
        type: "COMPUTE_HEAVY",
        rev: DB_REV,
        offices: DB.offices || [],
        habitLogs: DB.habitLogs || {},
        capped: STATE.metricMode === "capped",
        target: (DB.settings && DB.settings.officeTarget) || 0.85
      });
    } catch (e) {}
  }, 400);
}

// =========================================================================
// #15 PROGRESSIVE VIRTUAL LIST AUTO-LOADER (INTERSECTION OBSERVER)
// =========================================================================
let _V49_VLOAD_OBS = null;
function v49ObserveVirtualLoaders() {
  if (typeof IntersectionObserver === "undefined") return;
  if (_V49_VLOAD_OBS) { try { _V49_VLOAD_OBS.disconnect(); } catch (e) {} }
  const btns = document.querySelectorAll(".v49-vload-btn");
  if (!btns.length) return;
  _V49_VLOAD_OBS = new IntersectionObserver((entries) => {
    for (const ent of entries) {
      if (ent.isIntersecting) {
        const kind = ent.target.getAttribute("data-vload");
        const step = (typeof OFF11_CONST !== "undefined" && OFF11_CONST.VIRTUAL_PAGE_SIZE) || 35;
        if (kind === "logs") STATE.logsWindowLimit = (STATE.logsWindowLimit || step) + step;
        else if (kind === "spending") STATE.spendingWindowLimit = (STATE.spendingWindowLimit || step) + step;
        else continue;
        _V49_VLOAD_OBS.disconnect();
        const savedY = window.scrollY;
        render();
        requestAnimationFrame(() => window.scrollTo(0, savedY));
        break;
      }
    }
  }, { rootMargin: "140px" });
  btns.forEach(b => _V49_VLOAD_OBS.observe(b));
}

// =========================================================================
// #17 & #50 UNSAVED-TEXT GUARD + LIVE SAVE PILL + AUTO-FLUSH
// =========================================================================
let _V49_TEXT_DIRTY = false;
let _V49_SAVE_PILL_T = null;

function v49ShowSavePill(txt, autoHideMs = 1400) {
  let pill = document.getElementById("v49SavePill");
  if (!pill) {
    pill = document.createElement("div");
    pill.id = "v49SavePill";
    pill.className = "v49-save-pill";
    document.body.appendChild(pill);
  }
  pill.textContent = txt;
  pill.classList.add("show");
  clearTimeout(_V49_SAVE_PILL_T);
  if (autoHideMs > 0) {
    _V49_SAVE_PILL_T = setTimeout(() => pill.classList.remove("show"), autoHideMs);
  }
}

function v49MarkTextDirty() {
  _V49_TEXT_DIRTY = true;
  v49ShowSavePill("⏳ جاري الحفظ...", 0);
}

function v49FlushDirtyTextIfAny(showNotice = false) {
  if (!_V49_TEXT_DIRTY) return;
  _V49_TEXT_DIRTY = false;
  if (typeof saveDB === "function") saveDB(false);
  v49ShowSavePill(showNotice ? "✓ تم حفظ ملاحظاتك تلقائياً" : "✓ حُفظ", 1400);
}

// =========================================================================
// #46 ZERO-CONFLICT SWIPE-TO-MARK GESTURE ON .habit-row
// =========================================================================
function v49InitSwipeToMark() {
  if (window._v49SwipeMarkBound) return;
  window._v49SwipeMarkBound = true;
  let activeRow = null, sx = 0, sy = 0, dx = 0, lockedAxis = "";

  document.addEventListener("touchstart", (e) => {
    if (!v49Prefs().swipeToMark || !e.touches || e.touches.length !== 1) return;
    const row = e.target && e.target.closest ? e.target.closest(".habit-row[data-oid][data-hid]") : null;
    if (!row || (e.target.closest && e.target.closest("button, input, textarea"))) { activeRow = null; return; }
    activeRow = row;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    dx = 0;
    lockedAxis = "";
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!activeRow || !e.touches || e.touches.length !== 1) return;
    const curDx = e.touches[0].clientX - sx;
    const curDy = e.touches[0].clientY - sy;
    if (!lockedAxis) {
      if (Math.abs(curDx) < 12 && Math.abs(curDy) < 12) return;
      lockedAxis = Math.abs(curDx) > Math.abs(curDy) * 1.25 ? "x" : "y";
      if (lockedAxis === "y") { activeRow = null; return; }
      activeRow.classList.add("v49-swiping");
    }
    dx = Math.max(-88, Math.min(88, curDx));
    activeRow.style.transform = `translateX(${dx}px)`;
    activeRow.classList.toggle("v49-swipe-right", dx >= 32);
    activeRow.classList.toggle("v49-swipe-left", dx <= -32);
  }, { passive: true });

  function finishSwipe() {
    if (!activeRow) return;
    const row = activeRow;
    const finalDx = dx;
    activeRow = null;
    row.classList.remove("v49-swiping", "v49-swipe-right", "v49-swipe-left");
    row.style.transform = "";

    const oid = row.getAttribute("data-oid");
    const hid = row.getAttribute("data-hid");
    const curVal = row.getAttribute("data-hval");
    if (!oid || !hid) return;

    if (finalDx >= 58) {
      setHabitState(oid, hid, 1);
      showToast("✓ تم تعليم العادة (100%) بالسحب");
    } else if (finalDx <= -58) {
      const nextVal = (curVal === "0.5") ? 0 : 0.5;
      setHabitState(oid, hid, nextVal);
      showToast(nextVal === 0.5 ? "½ تم تعليم العادة (جزئي 50%) بالسحب" : "✕ تم تعليم العادة (لم يتم) بالسحب");
    }
  }
  document.addEventListener("touchend", finishSwipe, { passive: true });
  document.addEventListener("touchcancel", finishSwipe, { passive: true });
}

// =========================================================================
// #47 CUSTOMIZABLE FLOATING ACTION BUTTON (+ FAB)
// =========================================================================
const V49_FAB_CATALOG = {
  speed:    { ico: "⚡", title: "تسجيل سريع 30ث", run: () => typeof openSpeedCheckinModal === "function" && openSpeedCheckinModal() },
  voice:    { ico: "🎙️", title: "تسجيل صوتي عربي", run: () => typeof openVoiceCheckinModal === "function" && openVoiceCheckinModal() },
  focus:    { ico: "⏱️", title: "مؤقت التركيز", run: () => typeof openFocusTimerModal === "function" && openFocusTimerModal() },
  spending: { ico: "💰", title: "إضافة بند إنفاق", run: () => { if (typeof openQuickSpendModal === "function") openQuickSpendModal(); else { STATE.tab = "rules"; STATE.rulesSubTab = "spending"; syncTopbar(); render(); } } },
  calendar: { ico: "📅", title: "القفز للتاريخ", run: () => typeof openQuickMonthJumpModal === "function" && openQuickMonthJumpModal() },
  hidden:   { ico: "", title: "مخفي", run: () => {} }
};

function v49UpdateFabUI() {
  let fab = document.getElementById("v49CustomFab");
  if (!fab) {
    fab = document.createElement("button");
    fab.id = "v49CustomFab";
    fab.type = "button";
    fab.className = "v49-fab";
    fab.onclick = () => {
      const cfg = V49_FAB_CATALOG[v49Prefs().fabAction || "speed"] || V49_FAB_CATALOG.speed;
      if (typeof hapticTap === "function") hapticTap("light");
      cfg.run();
    };
    document.body.appendChild(fab);
  }
  const actKey = v49Prefs().fabAction || "speed";
  const cfg = V49_FAB_CATALOG[actKey] || V49_FAB_CATALOG.speed;
  fab.classList.toggle("hidden", actKey === "hidden");
  fab.textContent = cfg.ico || "+";
  fab.title = cfg.title;
  fab.setAttribute("aria-label", cfg.title);
}

// =========================================================================
// #49 AUTOMATIC SCROLL RESTORATION (PER-TAB & MODALS)
// =========================================================================
const _V49_TAB_SCROLL = {};
let _V49_MODAL_SCROLL_Y = 0;

// =========================================================================
// #18 BACKGROUND PAUSE + #19 AUTO LOW-BATTERY + #20 ACTIVE SCROLL GUARD
// =========================================================================
function v49InitPowerAndScrollGuards() {
  // #18 Background pause
  document.addEventListener("visibilitychange", () => {
    document.documentElement.setAttribute("data-bg-paused", document.hidden ? "on" : "off");
    if (document.hidden) v49FlushDirtyTextIfAny(false);
    else v49ScheduleWorkerCompute();
  });

  // #20 Lightweight scroll repaint guard
  let scrT = null;
  window.addEventListener("scroll", () => {
    if (!document.body.classList.contains("v49-scrolling")) {
      document.body.classList.add("v49-scrolling");
    }
    clearTimeout(scrT);
    scrT = setTimeout(() => document.body.classList.remove("v49-scrolling"), 140);
  }, { passive: true });

  // #19 Automatic Low-Battery Saver (<20% not charging)
  if (navigator && typeof navigator.getBattery === "function") {
    navigator.getBattery().then((bat) => {
      function checkBat() {
        const low = v49Prefs().autoBatterySaver && !bat.charging && bat.level <= 0.20;
        document.documentElement.setAttribute("data-low-battery", low ? "on" : "off");
      }
      checkBat();
      bat.addEventListener("levelchange", checkBat);
      bat.addEventListener("chargingchange", checkBat);
    }).catch(() => {});
  }
}

// =========================================================================
// WIRING V49 HOOKS CLEANLY OVER EXISTING LIFECYCLE
// =========================================================================
(function wireV49Phase2() {
  // 1) Wrap switchTab -> flush unsaved text (#50) + save/restore per-tab scroll (#49)
  if (typeof switchTab === "function" && !window._v49TabWrapped) {
    window._v49TabWrapped = true;
    const _origSwitchTab = switchTab;
    switchTab = function(tab, slideDir, skipAnim) {
      v49FlushDirtyTextIfAny(true);
      if (STATE && STATE.tab) _V49_TAB_SCROLL[STATE.tab] = window.scrollY || 0;
      const res = _origSwitchTab.apply(this, arguments);
      if (v49Prefs().scrollRestore && _V49_TAB_SCROLL[tab] > 0) {
        const targetY = _V49_TAB_SCROLL[tab];
        setTimeout(() => window.scrollTo({ top: targetY, behavior: "instant" }), 40);
      }
      return res;
    };
  }

  // 2) Wrap openEditorModal / closeEditorModal -> scroll restoration (#49) + flush dirty text (#50)
  if (typeof openEditorModal === "function" && !window._v49ModalWrapped) {
    window._v49ModalWrapped = true;
    const _origOpen = openEditorModal;
    const _origClose = closeEditorModal;
    openEditorModal = function() {
      _V49_MODAL_SCROLL_Y = window.scrollY || 0;
      return _origOpen.apply(this, arguments);
    };
    closeEditorModal = function() {
      v49FlushDirtyTextIfAny(false);
      const r = _origClose.apply(this, arguments);
      if (v49Prefs().scrollRestore && _V49_MODAL_SCROLL_Y > 0) {
        const y = _V49_MODAL_SCROLL_Y;
        requestAnimationFrame(() => window.scrollTo(0, y));
      }
      return r;
    };
  }

  // 3) Wrap saveDB -> clear dirty text indicator (#50) + trigger background Worker (#14)
  if (typeof saveDB === "function" && !window._v49SaveWrapped) {
    window._v49SaveWrapped = true;
    const _origSave = saveDB;
    saveDB = function(skipTimestamp = false) {
      const wasDirty = _V49_TEXT_DIRTY;
      _V49_TEXT_DIRTY = false;
      const r = _origSave.apply(this, arguments);
      if (wasDirty) v49ShowSavePill("✓ حُفظ", 1100);
      v49ScheduleWorkerCompute();
      return r;
    };
  }

  // 4) Wrap render -> re-attach IntersectionObserver for virtual lists (#15)
  if (typeof render === "function" && !window._v49RenderWrapped) {
    window._v49RenderWrapped = true;
    const _origRender = render;
    render = function() {
      const r = _origRender.apply(this, arguments);
      requestAnimationFrame(v49ObserveVirtualLoaders);
      return r;
    };
  }

  // 5) Wrap v48RunTimeBundle -> 6-second Undo Toast (#52)
  if (typeof v48RunTimeBundle === "function" && !window._v49BundleWrapped) {
    window._v49BundleWrapped = true;
    const _origBundle = v48RunTimeBundle;
    v48RunTimeBundle = function(kind) {
      if (typeof captureUndoSnapshot === "function") captureUndoSnapshot(kind === "fajr" ? "حزمة الفجر" : "حزمة المساء");
      const r = _origBundle.apply(this, arguments);
      if (typeof showUndoToast === "function") showUndoToast(`⚡ تم إتمام ${kind === "fajr" ? "حزمة الفجر" : "حزمة المساء"} بنجاح!`);
      return r;
    };
  }

  // 6) Extend Feature Flags modal with Phase 2 controls (Swipe-to-Mark, Custom FAB, Auto Battery Saver, Scroll Restore)
  if (typeof openV48FeatureFlagsModal === "function" && !window._v49FlagsWrapped) {
    window._v49FlagsWrapped = true;
    const _origFlagsModal = openV48FeatureFlagsModal;
    openV48FeatureFlagsModal = function() {
      _origFlagsModal();
      const body = document.getElementById("v48FlagsBody");
      if (!body) return;
      const p2 = v49Prefs();
      const workerBadge = V49_WORKER_STATE.supported ? "Web Worker نشط ✓" : "وضع الخيط المباشر";
      const extra = document.createElement("div");
      extra.innerHTML = `
        <div class="divider"></div>
        <div class="v44-sec-head"><span>⚡ مزايا المرحلة 2 (V49.0 — الأداء والتنقل بيد واحدة)</span><span class="badge blue">${workerBadge}</span></div>
        <label class="v48-snap-row" style="cursor:pointer;">
          <div><b>👆 السحب الأفقي للتعليم (Swipe-to-Mark)</b><div class="small-note">اسحب العادة يميناً (تم 100%) أو يساراً (جزئي/تعثر) دون تعارض مع التبويبات</div></div>
          <input type="checkbox" ${p2.swipeToMark ? "checked" : ""} onchange="v49SetPref('swipeToMark', this.checked)" style="width:19px;height:19px;accent-color:var(--green);flex-shrink:0;">
        </label>
        <label class="v48-snap-row" style="cursor:pointer;">
          <div><b>🔋 توفير طاقة تلقائي عند بطارية أقل من 20%</b><div class="small-note">يخفّف الظلال والحركات تلقائياً لحماية البطارية</div></div>
          <input type="checkbox" ${p2.autoBatterySaver ? "checked" : ""} onchange="v49SetPref('autoBatterySaver', this.checked)" style="width:19px;height:19px;accent-color:var(--green);flex-shrink:0;">
        </label>
        <label class="v48-snap-row" style="cursor:pointer;">
          <div><b>📍 استعادة تلقائية لموضع التمرير</b><div class="small-note">تذكّر مكانك في كل تبويب وعند إغلاق النوافذ</div></div>
          <input type="checkbox" ${p2.scrollRestore ? "checked" : ""} onchange="v49SetPref('scrollRestore', this.checked)" style="width:19px;height:19px;accent-color:var(--green);flex-shrink:0;">
        </label>
        <div class="v48-snap-row" style="flex-direction:column;align-items:stretch;gap:5px;">
          <b>➕ تخصيص الزر العائم السريع (أسفل اليمين)</b>
          <select onchange="v49SetPref('fabAction', this.value)" style="padding:7px 9px;font-size:12px;">
            <option value="speed" ${p2.fabAction==='speed'?'selected':''}>⚡ تسجيل سريع 30ث</option>
            <option value="voice" ${p2.fabAction==='voice'?'selected':''}>🎙️ تسجيل صوتي عربي</option>
            <option value="focus" ${p2.fabAction==='focus'?'selected':''}>⏱️ مؤقت التركيز</option>
            <option value="spending" ${p2.fabAction==='spending'?'selected':''}>💰 إضافة بند إنفاق</option>
            <option value="calendar" ${p2.fabAction==='calendar'?'selected':''}>📅 القفز للتاريخ</option>
            <option value="hidden" ${p2.fabAction==='hidden'?'selected':''}>إخفاء الزر العائم</option>
          </select>
        </div>
      `;
      body.appendChild(extra);
    };
  }

  // 7) Flush dirty text on blur of any textarea
  document.addEventListener("focusout", (e) => {
    if (e.target && e.target.tagName === "TEXTAREA" && _V49_TEXT_DIRTY) {
      v49FlushDirtyTextIfAny(false);
    }
  });

  // 8) Boot Phase 2 subsystems
  v49InitSwipeToMark();
  v49UpdateFabUI();
  v49InitPowerAndScrollGuards();
  v49InitAnalyticsWorker();
  v49ScheduleWorkerCompute();

  // #13 Idle Prefetch of Dashboard Charts Chunk after initial paint (zero startup penalty!)
  const idleFn = window.requestIdleCallback || ((cb) => setTimeout(cb, 1800));
  idleFn(() => {
    if (typeof v49LoadChunk === "function" && !document.hidden) {
      v49LoadChunk("charts");
    }
  });
})();
