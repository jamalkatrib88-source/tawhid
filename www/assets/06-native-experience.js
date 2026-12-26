// --- V49.0 ON-DEMAND LAZY CHUNK LOADER (#13) ---
const _V49_CHUNK_MAP = {
  charts: "assets/chunk-charts.js",
  xlsx: "assets/chunk-xlsx.js"
};
const _V49_LOADED_CHUNKS = {};
const _V49_CHUNK_PROMISES = {};

function v49LoadChunk(chunkKey) {
  if (_V49_LOADED_CHUNKS[chunkKey]) return Promise.resolve(true);
  if (_V49_CHUNK_PROMISES[chunkKey]) return _V49_CHUNK_PROMISES[chunkKey];
  const src = _V49_CHUNK_MAP[chunkKey];
  if (!src) return Promise.resolve(false);
  _V49_CHUNK_PROMISES[chunkKey] = new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = () => { _V49_LOADED_CHUNKS[chunkKey] = true; resolve(true); };
    s.onerror = () => { delete _V49_CHUNK_PROMISES[chunkKey]; resolve(false); };
    document.head.appendChild(s);
  });
  return _V49_CHUNK_PROMISES[chunkKey];
}

if (typeof window.renderDashboard !== "function") {
  window.renderDashboard = function() {
    v49LoadChunk("charts").then((ok) => {
      if (ok && typeof window.renderDashboard === "function" && window._V49_CHARTS_READY) render();
    });
    return `<div class="card" style="text-align:center;padding:24px 14px;">
      <div style="font-size:22px;margin-bottom:6px;">📊</div>
      <div style="font-weight:800;color:var(--primary);">جاري تحميل محرك الرسوم البيانية...</div>
      <div class="small-note" style="margin-top:4px;">تحميل كسول لتسريع إقلاع التطبيق</div>
    </div>`;
  };
}
if (typeof window.exportToXLSX !== "function") {
  window.exportToXLSX = async function() {
    showToast("⏳ جاري تحميل محرك تصدير Excel...");
    const ok = await v49LoadChunk("xlsx");
    if (ok && window._V49_XLSX_READY) return window.exportToXLSX();
    showToast("⚠ تعذّر تحميل محرك Excel");
  };
}
if (typeof window.exportToExcelXML !== "function") {
  window.exportToExcelXML = async function() {
    const ok = await v49LoadChunk("xlsx");
    if (ok && window._V49_XLSX_READY) return window.exportToExcelXML();
  };
}

// =========================================================================
// 12. MAIN RENDER & INIT
// =========================================================================
function updateMenuAlertDot() {
  const menuDot = document.getElementById("menuAlertDot");
  if (!menuDot) return;
  const cloudDirty = isCloudConfigured() && PREFS.localUpdatedAt > (PREFS.lastSyncedAt || 0);
  const blurOn = document.body.classList.contains("privacy-blur");
  menuDot.classList.toggle("show", cloudDirty || STATE.emergencyMode || blurOn);
}

function updateTopProgressBar() {
  const fill = document.getElementById("topProgFill");
  if (!fill) return;
  const active = getActiveOffices();
  const hlog = DB.habitLogs[STATE.selectedDate];
  const entered = hlog ? active.filter(o => hlog.scores && hlog.scores[o.id] !== undefined).length : 0;
  fill.style.width = Math.round((entered / Math.max(1, active.length)) * 100) + "%";
}



const FONT_FAMILIES_V33 = {
  cairo: { label: "1) كايرو (عصري متوازن)", stack: '"Cairo", "Noto Sans Arabic", Tahoma, Arial, sans-serif', gf: "Cairo:wght@500;700;800;900" },
  tajawal: { label: "2) تجوال (ناعم للجوال)", stack: '"Tajawal", "Cairo", "Noto Sans Arabic", sans-serif', gf: "Tajawal:wght@500;700;800" },
  ibm_arabic: { label: "3) IBM عربي (دقيق للمحاسبة)", stack: '"IBM Plex Sans Arabic", "Cairo", Tahoma, sans-serif', gf: "IBM+Plex+Sans+Arabic:wght@500;600;700" },
  noto_kufi: { label: "4) نوتو كوفي (هندسي قوي)", stack: '"Noto Kufi Arabic", "Cairo", sans-serif', gf: "Noto+Kufi+Arabic:wght@500;700;800" },
  almarai: { label: "5) المراعي (سريع القراءة)", stack: '"Almarai", "Cairo", sans-serif', gf: "Almarai:wght@400;700;800" },
  readex_pro: { label: "6) ريدكس برو (مودرن مستدير)", stack: '"Readex Pro", "Cairo", sans-serif', gf: "Readex+Pro:wght@500;600;700" },
  alexandria: { label: "7) الإسكندرية (هندسي أنيق)", stack: '"Alexandria", "Cairo", sans-serif', gf: "Alexandria:wght@500;700;800" },
  rubik: { label: "8) روبيك عربي (عريض عصري)", stack: '"Rubik", "Cairo", sans-serif', gf: "Rubik:wght@500;700;800" },
  vazirmatn: { label: "9) وزيرمتن (واضح ونظيف)", stack: '"Vazirmatn", "Cairo", sans-serif', gf: "Vazirmatn:wght@500;700;800" },
  changa: { label: "10) تشانجا (عناوين مجسّمة)", stack: '"Changa", "Cairo", sans-serif', gf: "Changa:wght@500;700;800" },
  el_messiri: { label: "11) المسيري (كلاسيكي فني)", stack: '"El Messiri", "Cairo", sans-serif', gf: "El+Messiri:wght@500;700" },
  amiri: { label: "12) أميري (نسخ تراثي فخم)", stack: '"Amiri", "Cairo", serif', gf: "Amiri:wght@400;700" },
  noto_naskh: { label: "13) نوتو نسخ (طباعي رسمي)", stack: '"Noto Naskh Arabic", "Cairo", serif', gf: "Noto+Naskh+Arabic:wght@500;700" },
  lateef: { label: "14) لطيف (نسخ خفيف هادئ)", stack: '"Lateef", "Cairo", serif', gf: "Lateef:wght@400;700" },
  scheherazade: { label: "15) شهرزاد (نسخ عريض)", stack: '"Scheherazade New", "Cairo", serif', gf: "Scheherazade+New:wght@400;700" },
  lemonada: { label: "16) ليمونادة (مستدير حيوي)", stack: '"Lemonada", "Cairo", cursive', gf: "Lemonada:wght@500;700" },
  lalezar: { label: "17) لاله زار (عريض جريء 3D)", stack: '"Lalezar", "Cairo", sans-serif', gf: "Lalezar" },
  aref_ruqaa: { label: "18) عارف رقعة (رقعة فنية)", stack: '"Aref Ruqaa", "Cairo", serif', gf: "Aref+Ruqaa:wght@400;700" },
  marhey: { label: "19) مرحي (يدوي مبهج)", stack: '"Marhey", "Cairo", cursive', gf: "Marhey:wght@500;700" },
  system_clean: { label: "20) خط النظام المدمج (أوفلاين)", stack: '"Noto Sans Arabic", "Roboto", "Segoe UI", Tahoma, Arial, sans-serif', gf: "" }
};

const LOADED_FONTS_V37 = new Set(["cairo", "tajawal", "ibm_arabic", "noto_kufi", "system_clean"]);
function ensureGoogleFontLoaded(fontKey) {
  const fObj = FONT_FAMILIES_V33[fontKey];
  if (!fObj || !fObj.gf || LOADED_FONTS_V37.has(fontKey)) return;
  LOADED_FONTS_V37.add(fontKey);
  try {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=" + fObj.gf + "&display=swap";
    document.head.appendChild(link);
  } catch (e) {}
}

const THEME_BLOCK_PRESETS_V33 = {
  studio_196023_2: {
    title: "استوديو الزمرد والمشمش (الافتراضي)",
    desc: "بطاقة قيادة زمردية داكنة + بطاقات بيضاء 3D + لمسات مشمشية",
    palette: "studio_196023_2", theme: "light",
    fontFamilyKey: "cairo", fontScalePct: 100, lineHeightVal: 1.58, letterSpacingEm: 0,
    cardRadiusPx: 22, glossLevelPct: 45, depth3dPct: 60
  },
  clay_pastel: {
    title: "طيني باستيل دافئ 3D",
    desc: "خلفية رملية هادئة + بطاقات طينية بارزة بألوان باستيل متعددة",
    palette: "terracotta_3d", theme: "light",
    fontFamilyKey: "tajawal", fontScalePct: 100, lineHeightVal: 1.60, letterSpacingEm: 0,
    cardRadiusPx: 24, glossLevelPct: 40, depth3dPct: 55
  },
  dark_amber_glass: {
    title: "زجاجي ليلي عنبري 3D",
    desc: "خلفية ليلية دافئة + بطاقات داكنة 3D وأزرار عنبرية متوهجة",
    palette: "gold", theme: "dark",
    fontFamilyKey: "ibm_arabic", fontScalePct: 100, lineHeightVal: 1.58, letterSpacingEm: 0,
    cardRadiusPx: 20, glossLevelPct: 50, depth3dPct: 65
  },
  navy_glass: {
    title: "الكحلي الليلي الزجاجي 3D",
    desc: "خلفية كحلية عميقة + تباين أبيض ناصع ولمسة ذهبية بارزة",
    palette: "navy", theme: "dark",
    fontFamilyKey: "cairo", fontScalePct: 100, lineHeightVal: 1.58, letterSpacingEm: 0,
    cardRadiusPx: 20, glossLevelPct: 45, depth3dPct: 60
  },
  botanical_moss: {
    title: "الأخضر الغابي النحاسي 3D",
    desc: "خلفية غابية داكنة هادئة + أزرار نحاسية دافئة مريحة ليلاً",
    palette: "olive", theme: "dark",
    fontFamilyKey: "cairo", fontScalePct: 100, lineHeightVal: 1.58, letterSpacingEm: 0,
    cardRadiusPx: 20, glossLevelPct: 35, depth3dPct: 55
  },
  classic_palette: {
    title: "الوضع المرن (الألوان الحرة / AMOLED)",
    desc: "يتبع أي لوحة ألوان أو لون مخصّص مع دعم النهاري والليلي وAMOLED",
    palette: "gold", theme: null,
    fontFamilyKey: "cairo", fontScalePct: 100, lineHeightVal: 1.58, letterSpacingEm: 0,
    cardRadiusPx: 18, glossLevelPct: 30, depth3dPct: 45
  }
};

const QUICK_DISPLAY_PROFILES_SAFE = {
  balanced_pro: {
    label: "⚖️ متوازن واضح",
    apply: () => {
      Object.assign(PREFS, {
        fontScalePct: 100, lineHeightVal: 1.58, letterSpacingEm: 0, cardRadiusPx: 20,
        glossLevelPct: 35, glassOpacityPct: 94, depth3dPct: 45, borderOpacityPct: 22,
        borderWidthPx: 1, cardPadPx: 13, topBarOpacityPct: 96, navBarOpacityPct: 95,
        blurStrengthPx: 12, motionSpeedMs: 180, textContrastBoostPct: 100, shadowSpreadPct: 35
      });
    }
  },
  glass_3d: {
    label: "✨ زجاجي 3D غامر",
    apply: () => {
      Object.assign(PREFS, {
        fontScalePct: 102, lineHeightVal: 1.60, letterSpacingEm: 0, cardRadiusPx: 24,
        glossLevelPct: 70, glassOpacityPct: 84, depth3dPct: 80, borderOpacityPct: 30,
        borderWidthPx: 1.5, cardPadPx: 14, topBarOpacityPct: 92, navBarOpacityPct: 92,
        blurStrengthPx: 18, motionSpeedMs: 210, textContrastBoostPct: 102, shadowSpreadPct: 60
      });
    }
  },
  reading_easy: {
    label: "📖 مريح للقراءة",
    apply: () => {
      Object.assign(PREFS, {
        fontScalePct: 112, lineHeightVal: 1.75, letterSpacingEm: 0.01, cardRadiusPx: 18,
        glossLevelPct: 15, glassOpacityPct: 98, depth3dPct: 25, borderOpacityPct: 18,
        borderWidthPx: 1, cardPadPx: 15, topBarOpacityPct: 98, navBarOpacityPct: 98,
        blurStrengthPx: 6, motionSpeedMs: 150, textContrastBoostPct: 104, shadowSpreadPct: 20
      });
    }
  },
  fast_flat: {
    label: "⚡ بسيط وسريع",
    apply: () => {
      Object.assign(PREFS, {
        fontScalePct: 96, lineHeightVal: 1.50, letterSpacingEm: 0, cardRadiusPx: 12,
        glossLevelPct: 0, glassOpacityPct: 100, depth3dPct: 10, borderOpacityPct: 20,
        borderWidthPx: 1, cardPadPx: 11, topBarOpacityPct: 100, navBarOpacityPct: 100,
        blurStrengthPx: 0, motionSpeedMs: 90, textContrastBoostPct: 100, shadowSpreadPct: 0
      });
    }
  }
};

function applyQuickDisplayProfileSafe(k) {
  const p = QUICK_DISPLAY_PROFILES_SAFE[k];
  if (!p) return;
  p.apply();
  savePrefs();
  showToast("تم تطبيق: " + p.label);
  render();
}

function applyFullDisplayStudioVars() {
  try {
    const root = document.documentElement;
    const fKey = PREFS.fontFamilyKey || "cairo";
    const fObj = (typeof FONT_FAMILIES_V33 !== "undefined" && FONT_FAMILIES_V33[fKey]) ? FONT_FAMILIES_V33[fKey] : { stack: '"Cairo", Tahoma, Arial, sans-serif' };
    const scale = Math.max(78, Math.min(140, Number(PREFS.fontScalePct) || 100));
    const basePx = (14 * scale) / 100;
    const lh = Math.max(1.25, Math.min(2.1, Number(PREFS.lineHeightVal) || 1.58));
    const ls = Math.max(-0.04, Math.min(0.12, Number(PREFS.letterSpacingEm) || 0));
    const rad = Math.max(6, Math.min(34, Number(PREFS.cardRadiusPx) || 20));
    const gloss = Math.max(0, Math.min(100, Number(PREFS.glossLevelPct ?? 35))) / 100;
    const d3d = Math.max(0, Math.min(100, Number(PREFS.depth3dPct ?? 55))) / 100;
    const bWidth = Math.max(0, Math.min(3.5, Number(PREFS.borderWidthPx ?? 1)));
    const cPad = Math.max(6, Math.min(24, Number(PREFS.cardPadPx ?? 13)));
    const blurPx = Math.max(0, Math.min(26, Number(PREFS.blurStrengthPx ?? 12)));
    const motMs = Math.max(0, Math.min(500, Number(PREFS.motionSpeedMs ?? 180)));
    const cBoost = Math.max(85, Math.min(120, Number(PREFS.textContrastBoostPct ?? 100))) / 100;
    const shSpread = Math.max(0, Math.min(100, Number(PREFS.shadowSpreadPct ?? 35))) / 100;

    root.style.setProperty("--font-stack", fObj.stack);
    root.style.setProperty("--base-font", basePx.toFixed(2) + "px");
    root.style.setProperty("--line-h", lh.toFixed(2));
    root.style.setProperty("--letter-sp", ls.toFixed(3) + "em");
    root.style.setProperty("--radius", rad + "px");
    root.style.setProperty("--card-pad", cPad + "px");
    root.style.setProperty("--gloss-a", (gloss * 0.42).toFixed(3));
    root.style.setProperty("--border-w", bWidth.toFixed(1) + "px");
    root.style.setProperty("--blur-px", blurPx + "px");
    root.style.setProperty("--motion-ms", motMs + "ms");
    root.style.setProperty("--text-bright", cBoost.toFixed(2));
    root.setAttribute("data-contrast-boost", Math.abs(cBoost - 1) > 0.01 ? "on" : "off");
    root.style.setProperty("--shadow-spread", (shSpread * 6).toFixed(1) + "px");
    root.style.setProperty("--depth-3d-y", (3 + d3d * 15).toFixed(1) + "px");
    root.style.setProperty("--depth-3d-blur", (10 + d3d * 24).toFixed(1) + "px");
    root.style.setProperty("--depth-3d-a", (0.05 + d3d * 0.16).toFixed(3));

    const wkEl = document.getElementById("v24WeekStrip");
    if (wkEl) wkEl.style.display = (PREFS.showWeekStrip === false) ? "none" : "";
    const hjEl = document.getElementById("hijriBar");
    if (hjEl) hjEl.style.display = (PREFS.showHijriBar === false) ? "none" : "";
    const tpEl = document.querySelector(".top-prog-track");
    if (tpEl) tpEl.style.display = (PREFS.showTopProgress === false) ? "none" : "";
    const fabEl = document.getElementById("v24TopFab");
    if (fabEl && PREFS.showTopFab === false) fabEl.classList.remove("show");
    const qdEl = document.querySelector(".quick-dock");
    if (qdEl) qdEl.style.display = (PREFS.showQuickDock === false) ? "none" : "";
  } catch (e) {}
}

function applyCompleteThemeBlock(blockId) {
  const b = THEME_BLOCK_PRESETS_V33[blockId];
  if (!b) return;
  PREFS.uiStylePreset = blockId;
  if (b.palette) PREFS.palette = b.palette;
  if (b.theme) { PREFS.autoTheme = false; PREFS.theme = b.theme; }
  // Preserve user's chosen 3D Nav Bar style instead of overwriting with legacy barStyle
  PREFS.fontFamilyKey = b.fontFamilyKey;
  PREFS.fontScalePct = b.fontScalePct;
  PREFS.lineHeightVal = b.lineHeightVal;
  PREFS.letterSpacingEm = b.letterSpacingEm;
  PREFS.cardRadiusPx = b.cardRadiusPx;
  PREFS.glossLevelPct = b.glossLevelPct;
  PREFS.glassOpacityPct = Math.max(82, b.glassOpacityPct || 94);
  PREFS.depth3dPct = b.depth3dPct;
  PREFS.borderWidthPx = 1;
  PREFS.textContrastBoostPct = 100;
  savePrefs();
  hapticTap("medium");
  showToast("🎭 تم تطبيق الكتلة الكاملة: " + b.title);
  render();
}

function resetDisplayStudioDefaults() {
  Object.assign(PREFS, {
    fontFamilyKey: "cairo",
    fontScalePct: 100,
    lineHeightVal: 1.58,
    letterSpacingEm: 0,
    cardRadiusPx: 20,
    glossLevelPct: 35,
    glassOpacityPct: 88,
    depth3dPct: 55,
    borderOpacityPct: 22,
    borderWidthPx: 1,
    cardPadPx: 13,
    topBarOpacityPct: 96,
    navBarOpacityPct: 95,
    blurStrengthPx: 12,
    motionSpeedMs: 180,
    textContrastBoostPct: 100,
    cardSheenAngleDeg: 145,
    shadowSpreadPct: 35,
    showWeekStrip: true,
    showHijriBar: true,
    showTopProgress: true,
    showTopFab: true,
    showQuickDock: true,
    uiStylePreset: "lt3d_porcelain_emerald",
    barStylePreset: "nav3d_floating_pill",
    cardStylePreset: "card3d_soft_clay",
    font3dMode: "headings",
    modalStyle3d: "floating_3d",
    pop3dLevel: "strong",
    pageTransitionEffect: "ribbon",
    swipeEnabled: true,
    swipeScope: "pages",
    swipeDir: "rtl_natural",
    swipeLoop: true,
    transitionSpeedMs: 260
  });
  savePrefs();
  showToast("↺ تمت إعادة ضبط كل مؤشرات العرض إلى الافتراضي");
  render();
}

function applyLight3DTheme(themeId) {
  const lt = LIGHT_THEMES_3D_V37[themeId];
  if (!lt) return;
  PREFS.autoTheme = false;
  PREFS.theme = "light";
  PREFS.amoled = false;
  PREFS.uiStylePreset = themeId;
  savePrefs();
  hapticTap("light");
  showToast("✨ تم تفعيل السمة: " + lt.title);
  render();
}

let _LAST_RENDER_TAB = null;
function render() {
  const el = document.getElementById("mainView");
  if (!el) return;
  const sameTab = (_LAST_RENDER_TAB === STATE.tab);
  const prevScrollY = sameTab ? (window.scrollY || window.pageYOffset || 0) : 0;
  _LAST_RENDER_TAB = STATE.tab;
  try {
    if (STATE.tab === "today") el.innerHTML = renderToday();
    else if (STATE.tab === "habits") el.innerHTML = renderHabits();
    else if (STATE.tab === "tasks") el.innerHTML = renderTasks();
    else if (STATE.tab === "dashboard") el.innerHTML = renderDashboard();
    else if (STATE.tab === "rules") el.innerHTML = renderRules();
    else el.innerHTML = renderToday();
  } catch (err) {
    logDiag("RENDER_ERR", String(err && err.message ? err.message : err));
    el.innerHTML = `<div class="card" style="border-right:4px solid var(--red);">
      <div class="card-head"><h3 class="card-title">⚠️ تعذّر عرض المحتوى بالكامل</h3></div>
      <div class="small-note" style="margin-bottom:8px;direction:ltr;word-break:break-word;">${escHtml(err && err.message ? err.message : String(err))}</div>
      <div class="row-flex">
        <button class="btn xs green" onclick="STATE.tab='today';syncTopbar();render()">العودة لليوم</button>
        <button class="btn xs secondary" onclick="location.reload()">🔄 إعادة تحميل</button>
      </div>
    </div>`;
  }
  try { applyFullDisplayStudioVars(); } catch (e) {}
  try { updateTopProgressBar(); } catch (e) {}
  try { updateMenuAlertDot(); } catch (e) {}
  if (sameTab && prevScrollY > 0) { try { window.scrollTo(0, prevScrollY); } catch (e) {} }
}

function runDataIntegrityCheck() {
  let fixed = 0;
  const issues = [];
  const validOfficeIds = new Set(DB.offices.map(o => o.id));
  const isoRe = /^\d{4}-\d{2}-\d{2}$/;

  // 1. Validate offices weights
  DB.offices.forEach(o => {
    if (typeof o.weight !== "number" || isNaN(o.weight) || o.weight <= 0) {
      o.weight = 0.05; fixed++; issues.push(`إصلاح وزن غير صالح للمكتب ${o.name}`);
    }
  });

  // 2. Validate habitLogs dates & NaN scores
  Object.keys(DB.habitLogs || {}).forEach(d => {
    if (!isoRe.test(d)) {
      delete DB.habitLogs[d]; fixed++; issues.push(`حذف تاريخ غير صالح في العادات: ${d}`); return;
    }
    const log = DB.habitLogs[d];
    if (!log || typeof log !== "object") { delete DB.habitLogs[d]; fixed++; return; }
    if (!log.scores || typeof log.scores !== "object") log.scores = {};
    Object.keys(log.scores).forEach(oid => {
      const val = log.scores[oid];
      if (val !== "exempt" && (typeof val !== "number" || isNaN(val) || val < 0)) {
        delete log.scores[oid]; fixed++; issues.push(`تنظيف قيمة شاذة (${d} / ${oid})`);
      }
    });
  });

  // 3. Validate taskLogs
  Object.keys(DB.taskLogs || {}).forEach(d => {
    if (!isoRe.test(d)) { delete DB.taskLogs[d]; fixed++; issues.push(`حذف تاريخ غير صالح في المهام: ${d}`); return; }
    const tl = DB.taskLogs[d];
    if (tl && Array.isArray(tl.tasks)) {
      tl.tasks.forEach(t => {
        if (t.pct !== null && t.pct !== undefined && (typeof t.pct !== "number" || isNaN(t.pct))) {
          t.pct = null; fixed++; issues.push(`تنظيف نسبة مهمة شاذة في ${d}`);
        }
      });
    }
  });

  // 4. Validate spending & focusLogs
  if (Array.isArray(DB.spending)) {
    DB.spending.forEach(s => {
      if (typeof s.amount !== "number" || isNaN(s.amount)) { s.amount = Number(s.amount) || 0; fixed++; }
    });
  }
  if (!Array.isArray(DB.focusLogs)) { DB.focusLogs = []; fixed++; }
  DB.focusLogs.forEach(fl => {
    if (typeof fl.minutes !== "number" || isNaN(fl.minutes) || fl.minutes < 1) { fl.minutes = 1; fixed++; }
  });

  // 5. Check orphaned habits
  const orphanHabits = DB.habits.filter(h => !validOfficeIds.has(h.officeId)).length;
  if (orphanHabits > 0) issues.push(`تنبيه: توجد ${orphanHabits} عادة مرتبطة بمكتب محذوف`);

  if (fixed > 0) saveDB();
  logDiag("CHECK", `Integrity check finished: ${fixed} fixed, ${issues.length} notes`);

  const hDays = Object.keys(DB.habitLogs).length;
  const tDays = Object.keys(DB.taskLogs).length;
  openEditorModal("🔍 نتيجة فحص صحة قاعدة البيانات", `
    <div class="kpi-grid" style="margin-bottom:10px;">
      <div class="kpi-box"><span class="kpi-lbl">الحالة العامة</span><span class="kpi-val" style="color:var(--green);">${fixed === 0 ? 'سليمة 100% ✓' : 'تم الإصلاح ✓'}</span></div>
      <div class="kpi-box"><span class="kpi-lbl">عناصر أُصلحت</span><span class="kpi-val">${fixed}</span></div>
    </div>
    <div class="small-note" style="margin-bottom:8px;">المكاتب: ${DB.offices.length} • العادات: ${DB.habits.length} • القواعد: ${DB.rules.length} • أيام العادات: ${hDays} • أيام المهام: ${tDays} • جلسات التركيز: ${(DB.focusLogs||[]).length}</div>
    ${issues.length ? issues.slice(0, 12).map(x => `<div class="list-item" style="cursor:default;font-size:12px;">• ${escHtml(x)}</div>`).join("") : `<div class="shield-box">✓ لم يُعثر على أي قيم تالفة (NaN) أو تواريخ مشوّهة في قاعدة بياناتك.</div>`}
  `);
}

let LAST_BACK_PRESS_AT = 0;
function setupAndroidBackButton() {
  const cap = window.Capacitor;
  if (!cap || !cap.Plugins || !cap.Plugins.App || typeof cap.Plugins.App.addListener !== "function") return;
  try {
    cap.Plugins.App.addListener("backButton", () => {
      const pinOv = document.getElementById("pinOverlay");
      if (pinOv && pinOv.classList.contains("show")) return;

      const edMod = document.getElementById("editorModal");
      if (edMod && edMod.classList.contains("show")) { closeEditorModal(); return; }

      const pkMod = document.getElementById("pickerModal");
      if (pkMod && pkMod.classList.contains("show")) { closePicker(); return; }

      if (STATE.tab !== "today") {
        switchTab("today");
        return;
      }

      const now = Date.now();
      if (now - LAST_BACK_PRESS_AT < 2000) {
        if (typeof cap.Plugins.App.exitApp === "function") cap.Plugins.App.exitApp();
      } else {
        LAST_BACK_PRESS_AT = now;
        showToast("اضغط رجوع مرة أخرى للخروج من التطبيق");
      }
    });
    logDiag("INIT", "Android backButton handler attached");
  } catch (e) {
    logDiag("WARN", "backButton attach failed: " + e.message);
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    LAST_HIDDEN_AT = Date.now();
    saveFocusTimerState();
  } else if (document.visibilityState === "visible") {
    reconcileFocusTimerNow();
    updateOfflineIndicator();
    syncNativeWidgetSummary(false);
    checkPendingWidgetRoute();
    const awayMs = LAST_HIDDEN_AT ? (Date.now() - LAST_HIDDEN_AT) : 0;
    if (isAnyLockEnabled() && PREFS.lockOnResume && !AUTH_IN_PROGRESS && !SHARE_IN_PROGRESS && awayMs >= ((PREFS.lockTimeoutSec ?? 5) * 1000)) {
      lockAppNow(true);
    }
  }
});


// =========================================================================
// V19.0 EXPERIENCE HELPERS: QUICK MENU, WHAT'S NEW, QUICK SPENDING,
// INTERACTIVE CHART TOOLTIPS, RTL SWIPE NAV & SWIPE-DOWN MODALS
// =========================================================================
function jsEscAttr(str) {
  return String(str === null || str === undefined ? "" : str)
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/"/g, "&quot;")
    .replace(/\r|\n/g, " ");
}

function showChartTip(title, detail) {
  const el = document.getElementById("chartTipPill");
  if (!el) return;
  el.textContent = `${title}${detail ? ' — ' + detail : ''}`;
  el.classList.add("show");
  clearTimeout(window._chartTipTimer);
  window._chartTipTimer = setTimeout(() => el.classList.remove("show"), 3200);
}

function openQuickMenuModal() {
  const blurOn = document.body.classList.contains("privacy-blur");
  const isDark = getEffectiveDarkMode();
  const cfg = isCloudConfigured();
  const dirty = cfg && PREFS.localUpdatedAt > (PREFS.lastSyncedAt || 0);

  openEditorModal("⚡ أوضاع الجلسة السريعة", `
    <div class="small-note" style="margin-bottom:9px;">مفاتيح تشغيل لحظية للجلسة الحالية فقط — أما كافة الإعدادات والتخصيص والنسخ فمكانها الموحّد هو تبويب <b>«⚙️ الإدارة»</b> بالأسفل.</div>
    <div class="qm-grid">
      <button type="button" class="qm-item" onclick="PREFS.autoTheme=false;toggleTheme();openQuickMenuModal()">
        <b>${isDark ? '☀️ التبديل للنهاري' : '🌙 التبديل لليلي'}</b>
        <span>${PREFS.amoled && isDark ? 'وضع AMOLED نشط' : 'تبديل فوري للمظهر'}</span>
      </button>
      <button type="button" class="qm-item ${STATE.emergencyMode?'active':''}" onclick="toggleEmergency();openQuickMenuModal()">
        <b>🛡️ درع الطوارئ</b>
        <span>${STATE.emergencyMode ? 'نشط الآن (الحد الأدنى)' : 'متوقف — اضغط للتفعيل'}</span>
      </button>
      <button type="button" class="qm-item ${blurOn?'active':''}" onclick="togglePrivacyBlur();openQuickMenuModal()">
        <b>👁️ وضع الخصوصية</b>
        <span>${blurOn ? 'مفعّل (تمويه نشط)' : 'متوقف — اضغط للتمويه'}</span>
      </button>
      <button type="button" class="qm-item" onclick="closeEditorModal();openVoiceCheckinModal()">
        <b>🎙️ تسجيل صوتي سريع</b>
        <span>إملاء عربي ذكي للعادات والإنفاق</span>
      </button>
      <button type="button" class="qm-item" onclick="closeEditorModal();openV48FeatureFlagsModal()">
        <b>🎛️ مزايا المرحلة 1 والبطارية</b>
        <span>Feature Flags + استثناء Xiaomi/Redmi</span>
      </button>
      <button type="button" class="qm-item ${PREFS.warmNightManual?'active':''}" onclick="v48ToggleWarmNightManual();openQuickMenuModal()">
        <b>🌙 فلتر القراءة الدافئة</b>
        <span>${PREFS.warmNightManual ? 'نشط الآن لحماية العين' : 'تخفيف الضوء الأزرق ليلاً'}</span>
      </button>
      <button type="button" class="qm-item" onclick="closeEditorModal();v48TestExactActionableNotification()">
        <b>🔔 إشعار تفاعلي دقيق</b>
        <span>اختبار زري تنفيذ وتأجيل 30د</span>
      </button>
      <button type="button" class="qm-item ${PREFS.ultraPerfMode?'active':''}" onclick="PREFS.ultraPerfMode=!PREFS.ultraPerfMode;savePrefs();showToast(PREFS.ultraPerfMode?'🚀 تم تفعيل وضع الأداء الفائق وتوفير البطارية':'✨ تم إيقاف وضع الأداء الفائق');openQuickMenuModal()">
        <b>🚀 وضع الأداء الفائق</b>
        <span>${PREFS.ultraPerfMode ? 'مفعّل (60fps + توفير بطارية)' : 'تعطيل الظلال والتغبيش للسلاسة'}</span>
      </button>
      <button type="button" class="qm-item ${(PREFS.modalStyle3d||'floating_3d')==='floating_3d'?'active':''}" onclick="toggleModalStyle3D();openQuickMenuModal()">
        <b>🧊 نوافذ 3D نافرة</b>
        <span>${(PREFS.modalStyle3d||'floating_3d')==='floating_3d' ? 'طافية نافرة 3D ✓' : 'درج سفلي 3D'}</span>
      </button>
      <button type="button" class="qm-item ${PREFS.swipeEnabled!==false?'active':''}" onclick="openInteractiveNavPrefsModal()">
        <b>🎞️ آثار الانتقال والتمرير (12)</b>
        <span>${escHtml(getTransitionLabelV42(PREFS.pageTransitionEffect || 'ribbon'))}</span>
      </button>
      ${isAnyLockEnabled() ? `
        <button type="button" class="qm-item" onclick="closeEditorModal();lockAppNow(true)">
          <b>🔒 قفل التطبيق الآن</b>
          <span>إغلاق فوري للجلسة</span>
        </button>
      ` : ""}
      ${cfg ? `
        <button type="button" class="qm-item ${dirty?'active':''}" onclick="closeEditorModal();smartCloudSync()">
          <b>☁️ مزامنة فورية الآن</b>
          <span>${dirty ? 'تعديلات بانتظار الرفع' : 'متزامن ومحدّث ✓'}</span>
        </button>
      ` : ""}
    </div>
  `);
}

function openQuickSpendingModal() {
  const cur = getCurrency();
  const fx = Number(DB.settings.fxRate) || 170;
  const fxLbl = DB.settings.fxLabel || "ل.س";
  openEditorModal("💰 تسجيل سريع في بيت المال", `
    <div class="field-group"><label class="flbl">اسم البند / المشتريات</label><input type="text" id="qsItem" placeholder="مثال: قرطاسية، قهوة، مستلزمات..."></div>
    <div class="row-flex field-group">
      <div><label class="flbl">المبلغ</label><input type="number" id="qsAmt" min="0.1" step="0.5" placeholder="0"></div>
      <div><label class="flbl">العملة</label><select id="qsCurMode"><option value="base">${escHtml(cur)}</option><option value="local">${escHtml(fxLbl)} (÷${fx})</option></select></div>
    </div>
    <div class="row-flex field-group">
      <div><label class="flbl">التصنيف</label><select id="qsCat">${SPENDING_CATS.map(c => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join("")}</select></div>
      <div><label class="flbl">القرار</label><select id="qsDec"><option value="تأجيل">تأجيل (عدّاد 24س)</option><option value="إلغاء">إلغاء (توفير)</option><option value="شراء">شراء</option></select></div>
    </div>
    <button class="btn green full" onclick="saveQuickSpendingItem()">💾 حفظ البند الآن</button>
  `);
  setTimeout(() => { const i = document.getElementById("qsItem"); if (i) i.focus(); }, 60);
}

function saveQuickSpendingItem() {
  if (!guardDoubleTap("quickSpend")) return;
  const item = (document.getElementById("qsItem").value || "").trim();
  const rawAmt = parseFloat(document.getElementById("qsAmt").value) || 0;
  const curMode = document.getElementById("qsCurMode").value;
  const category = document.getElementById("qsCat").value;
  const decision = document.getElementById("qsDec").value;
  if (!item || rawAmt <= 0) { showToast("أدخل اسم البند ومبلغاً أكبر من صفر"); return; }
  const fx = Number(DB.settings.fxRate) || 170;
  const amount = curMode === "local" ? Math.round((rawAmt / fx) * 100) / 100 : rawAmt;
  const _qsNew = {
    id: "S" + Date.now(),
    date: STATE.selectedDate,
    createdAt: Date.now(),
    item, amount, category,
    waited24h: decision === "تأجيل" ? "لا" : "نعم",
    decision
  };
  DB.spending.unshift(_qsNew);
  saveDB();
  scheduleSpend24hNotif(_qsNew);
  hapticTap("success");
  closeEditorModal();
  showToast(`✓ سُجّل «${item}» (${amount} ${getCurrency()})`);
  render();
}

function openWhatsNewModal() {
  PREFS.lastSeenVersion = APP_VERSION;
  savePrefs();
  openEditorModal(`✨ الجديد في ${APP_VERSION} (${APP_VERSION_NAME})`, `
    <div class="shield-box" style="background:var(--green-bg);border-color:var(--green);">
      <b>إصدار <span class="bidi-ltr">${APP_VERSION} — ${APP_BUILD_DATE}</span></b><br>
      جميع بياناتك وسجلاتك السابقة وتخصيصاتك محفوظة تلقائياً دون أي تغيير في مكان التخزين.
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V47.0 — NEON TITAN v4.0 Android Experience Revolution</b>
      <div class="small-note">• <b>محرك الصوت الأصلي (NeonAudioHaptics):</b> 6 نغمات WAV مدمجة في أندرويد مع AudioFocus، تحكم بمستوى الصوت والتكرار، فحص وضع الصامت وDND والبلوتوث والسماعات، واستيراد نغمة معاينة.<br>• <b>قنوات إشعارات مُرقّمة الإصدار:</b> تغيير نغمة واهتزاز وأهمية كل فئة يعمل فعلياً على Android 8+ مع حذف القنوات القديمة تلقائياً ورابط مباشر لإعدادات القناة في النظام.<br>• <b>محرك الاهتزاز الذكي:</b> فحص تلقائي لقدرات الهزّاز (VibratorManager / hasAmplitudeControl)، 7 أنماط جاهزة + نمط مخصص وفصل اهتزاز اللمس عن الإشعارات.<br>• <b>ثورة الودجات الـ 4 + Boot Recovery:</b> ويدجت مصغّر (2×1)، متوسط (4×2)، تفصيلي (4×3)، وزجاجي شفاف، بـ 5 سمات وتحديث تلقائي بعد إعادة تشغيل الهاتف.<br>• <b>إصلاح الأيقونات الخارجية الـ 23 بالكامل:</b> توليد كل الأيقونات الـ 23 كـ Adaptive Icons + استعادة الافتراضية + تثبيت صورة مخصصة كاختصار.<br>• <b>مركز الألوان والقوالب:</b> 11 رمز لون قابل للتخصيص + حفظ/تكرار/تسمية/تصدير القوالب + وضع تقليل الحركة (Reduce Motion).</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V46.0 — الأيقونات المتجهة الدقيقة + محرك البحث الهجين العربي + العرض الشبكي 3D</b>
      <div class="small-note">• <b>أيقونات متجهة دقيقة موحّدة (2px SVG):</b> ترقية شريط التنقل السفلي، أزرار الترويسة، وشريط الإجراءات السريعة بأيقونات متجهة متناسقة عالية الدقة.<br>• <b>محرك بحث هجين عربي (BM25 + تطبيع عربي + شبكة مفاهيم):</b> يفهرس كامل السجلات الـ 11 محلياً مع توحيد الهمزات والتاء المربوطة، شارات المصدر والموثوقية، كشف التكرار، واختبار دقة حيّ (Benchmark) يقارن V45 بـ V46.<br>• <b>أوامر ذكية باللغة العربية بموافقة صريحة:</b> اكتب في البحث «أضعف مكتب» أو «أضف للوارد ...» أو «سجّل مصروف 15 ...» أو «شغّل مؤقت 25» مع معاينة وموافقة قبل أي تعديل.<br>• <b>وضع عرض شبكي 3D سريع في العادات + استجابة للأجهزة اللوحية + دعم reduced-motion.</b></div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V45.0 — نظام التصميم المعياري 3D + التفاعل الشامل + إزالة التكرارات</b>
      <div class="small-note">• <b>إصلاح جذري لتعارض تدرّجات SVG:</b> عزل معرّفات التدرجات تلقائياً لكل أيقونة في الترويسة وشاشة القفل والمعرض لمنع أي تشوّه بصري على Android WebView.<br>• <b>توحيد وتنقية السمات والأيقونات:</b> إزالة السمات المكررة وحماية شريط التنقل 3D المختار عند تبديل السمات، مع تقسيم استوديو الأيقونات إلى (الشعار الداخلي 3D | أيقونة شاشة الهاتف) بمنصّة معاينة حية 3D.<br>• <b>نظام تصميم 3D معياري كامل (HIG / Material 3):</b> أبعاد لمس مريحة (38–44px)، عمق 3D موحّد لكل الأزرار والبطاقات والكبسولات، وتنظيم «الانتقال والضبط» في 4 أقسام أنيقة.<br>• <b>كل عنصر تفاعلي 100%:</b> حلقة المكتب وشارة السلسلة وقاعدة اليوم، بطاقة موجّه المهام، مقارنة الفترتين، الأرقام القياسية، ومعالم الإنجاز — جميعها تفاعلية بنقرة واحدة مع تنظيف 6 متغيرات CSS ميتة.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V44.0 — إعادة هندسة العرض والصفحات الخمس وفق المعايير العالمية</b>
      <div class="small-note">• <b>ترويسة ذكية حسب السياق:</b> تُطوى أشرطة التاريخ والأسبوع تلقائياً في «القيادة» و«الإدارة» لتوفير ~135px إضافية للرسوم والإعدادات.<br>• <b>صفحة «اليوم» بلا تكرار ولا تشتّت:</b> دمج الأولوية والنبض في بطاقة تنفيذية واحدة، وطيّ «المقترحات» و«المراجعة الأسبوعية» تلقائياً خارج وقتها مع بقائها بضغطة واحدة.<br>• <b>صفحة «العادات» و«المهام» أوضح وأسرع:</b> شريط إنجاز يومي حيّ + أرقام حية داخل فلاتر العادات + إخفاء حقول الخطوات الفرعية حتى الحاجة + فصل زر التصفير بأمان.<br>• <b>صفحة «القيادة» و«الإدارة» بلغة عربية نقية:</b> توحيد عناوين البطاقات (إزالة الترقيم المكسور 1–18)، إزالة المصطلحات التقنية وأسماء الملفات المسرّبة، وتحديث أسماء التصدير.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V43.0 Gold Master — تدقيق شامل للأداء والسلاسة والتباين والأمان</b>
      <div class="small-note">• <b>تسريع التمرير وتقليل استهلاك البطارية:</b> إزالة تغبيش GPU المكرّر عن البطاقات، تعطيل فلتر الصفحة الخامل افتراضياً، وإلغاء وميض البطاقات عند كل نقرة.<br>• <b>تباين مثالي 100%:</b> إصلاح تباين بطاقات بطاقة الجاهزية في السمة الافتراضية، وحل تعارض الوضع الليلي التلقائي مع السمات الفاتحة 3D.<br>• <b>سلاسة مثالية للشريط الحيّ 1:1:</b> حماية القوائم القابلة للتمرير الأفقي، تمييز فوري للشريط السفلي، وتفعيل طبقة 3D أثناء السحب فقط.<br>• <b>اكتمال النسخ الاحتياطي ونظافة الكود:</b> حفظ واستعادة كامل إعدادات V40–V43، قفل تمرير الخلفية عند فتح النوافذ 3D، وصفر دوال مكررة أو معرّفات ناقصة.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V42.0 — تمرير حيّ 1:1 كشريط واحد متصل + 12 أثر انتقال صفحات 3D</b>
      <div class="small-note">• <b>سحب حيّ 1:1 مع إصبعك (Live ViewPager Ribbon):</b> أثناء سحبك لأي صفحة، يبقى حرف الصفحة الحالية ظاهراً وملاصقاً لحرف الصفحة التالية لحظة بلحظة كأن الصفحات الخمس شريط واحد متصل، مع إمكانية التراجع قبل الإفلات.<br>• <b>12 أثر انتقال صفحات تفاعلي:</b> شريط متصل • مكعب 3D خارجي • مكعب 3D داخلي • تقليب كتاب 3D • تكديس بطاقات • زووم كاروسيل • طيّ أكورديون • عجلة ومروحة • تداخل عمق Parallax • غلاف 3D Coverflow • باب 3D دوّار • انسياب وتلاشي.<br>• <b>شريط دائري مفتوح (Looping):</b> الانتقال بسلاسة من آخر صفحة (الإدارة) إلى الأولى (اليوم) وبالعكس، مع زر معاينة فورية وتحكم بالسرعة.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V41.0 — التفاعل الشامل + التمرير الموحّد + النوافذ والملخصات 3D النافرة</b>
      <div class="small-note">• <b>نوافذ وملخصات نافرة 3D طافية</b> مع عمق ثلاثي الأبعاد، حركة انبثاق مرنة، وإمكانية التبديل بين النافذة 3D الطافية والدرج السفلي.<br>• <b>تفاعل وارتباط كامل في كل الشاشات:</b> اضغط على أي مؤشر KPI أو سلسلة أو زخم أو نبض ذكي أو مكتب ليفتح لك نافذة 3D تفاعلية أو ينقلك مباشرة للشاشة المرتبطة.<br>• <b>محرك تمرير موحّد وذكي</b> (إصلاح تعارض التمرير المزدوج القديم) مع مؤشر حي أثناء السحب، حركة انزلاق 3D، وخيارات كاملة (الصفحات الـ 5 / + التبويبات الفرعية / من الحواف / اتجاه السحب).<br>• <b>ملخص ختام اليوم والتقرير التنفيذي التفاعليان 3D</b> بأزرار وبطاقات مكاتب قابلة للنقر الفوري.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V40.0 — الذكاء السلوكي الشخصي وأوضاع الوقت والتقارير العميقة</b>
      <div class="small-note">• <b>أوضاع الوقت الذكية (الفجر / المساء)</b> في شاشة اليوم لتسجيل عاداتك الصباحية أو المسائية خلال 20 ثانية مع تخصيص كامل.<br>• <b>محرك «السبب والنتيجة» الشخصي</b> في لوحة القيادة لقياس أثر أي مكتب أو عادة (مثل النوم قبل 11) على إنجاز اليوم التالي بالأرقام الحقيقية ومستوى الثقة.<br>• <b>تقرير شهري/سنوي قابل للطباعة (A4 PDF بعمود واحد)</b> يجمع متوسط المكاتب الـ 11، دروس الأرشيف الأسبوعي، الإنفاق مقابل سقف 500$، وأكثر العوائق تكراراً.<br>• <b>عدّاد استخدام محلي صامت (30 يوماً)</b> في الحوكمة والأمان لتطبيق قاعدة 80/20 وإخفاء التبويبات غير المستخدمة.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V39.0 — ترقية المحرك الأساسي (السرعة + IndexedDB + CSS أنظف)</b>
      <div class="small-note">• ترقية <b>IndexedDB</b> إلى محرك التخزين الدائم الأساسي (سعة مئات الميجابايت لـ 5+ سنوات دون خوف من سقف 5MB).<br>• تفعيل <b>التحديث الجزئي الفوري</b> لبطاقات المكاتب عند تسجيل العادات وفتح/طي المكاتب (بلا إعادة بناء للشاشة أو وميض).<br>• تنظيف 17 سمة CSS قديمة غير مستخدمة وتقليص مئات قواعد <code>!important</code> لتسريع العرض.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V38.0 — الأداء والاستقرار والذكاء اليومي (نسخة الثبات)</b>
      <div class="small-note">• استبدال جميع نوافذ التأكيد (19 نافذة) بنافذة عربية موحّدة أنيقة مع زر تراجع.<br>• وضع «🚀 الأداء الفائق وتوفير البطارية» لتعطيل التغبيش والظلال الثقيلة بنقرة واحدة.<br>• حفظ موضع التمرير تلقائياً + حفظ متدرج سلس للملاحظات + فحص سلامة النسخ الاحتياطية.<br>• تنبيه حماية السلسلة المسائي الذكي + أرشيف الدروس والتركيز للمراجعات الأسبوعية.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ جديد V37.0 — استوديو 20×5 ثلاثي الأبعاد</b>
      <div class="small-note">• 20 أيقونة SVG ثلاثية الأبعاد فورية أوفلاين + 20 سمة مودرن فاتحة 3D.<br>• 20 شكل ثلاثي الأبعاد لشريط التنقل السفلي (ثابت دائماً) + 20 شكل للبطاقات والنوافذ.<br>• 20 خطاً عربياً بتحميل ذكي عند الطلب + 3 درجات لتجسيم الخط 3D (عادي / عناوين وأرقام / شامل).</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>★ أبرز تحديثات V36.0 (الهيكلة النظيفة واستقرار السمات)</b>
      <div class="small-note">• توحيد الإعدادات في تبويب «⚙️ الإدارة» فقط بـ 3 مجموعات منظّمة، وتحويل زر «⚡» العلوي لأوضاع الجلسة الفورية.<br>• إصلاح تبويب «🌱 المقترحة» بالكامل وإزالة أشرطة التنقل المكررة من كل الورقات.<br>• فك تعارض CSS للسمات والوضع الليلي وAMOLED مع ثبات كامل لشريط التنقل السفلي.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>1) ترقية محرّك الإشعارات الأصلي (قنوات + فتح مباشر)</b>
      <div class="small-note">4 قنوات إشعارات مخصّصة على أندرويد (الفجر، المساء، التركيز، بيت المال)، وفحص إذن المنبّه الدقيق مع زر إعدادات مباشر، وفتح التبويب المناسب فور النقر على الإشعار.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>2) التقويم الهجري المزدوج (أم القرى)</b>
      <div class="small-note">عرض التاريخ الهجري بجانب الميلادي مع ضبط فرق الرؤية الشرعية (-2 إلى +2 يوم)، وشارات الأيام البيض ورمضان، وتحليل أداء الأشهر الهجرية في لوحة القيادة.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>3) تشفير اختياري للنسخ والسحابة (<span class="bidi-ltr">AES-256-GCM</span>)</b>
      <div class="small-note">تصدير واستيراد ودمج ملفات احتياطية مشفّرة بكلمة مرور مع تشفير اختياري لرفع Google Drive، وبقاء النسخ القديمة غير المشفّرة عاملة دون انقطاع.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>4) بطاقة إنجاز مصوّرة (<span class="bidi-ltr">PNG</span> — <span class="bidi-ltr">1:1</span> / <span class="bidi-ltr">9:16</span>)</b>
      <div class="small-note">صمّم وشارك بطاقة إنجاز يومية أو أسبوعية أو شهرية بألوان التطبيق دون كشف الملاحظات الخاصة أو المبالغ المالية.</div>
    </div>
    <div class="list-item" style="cursor:default;">
      <b>5) محرك التطبيق المتكامل (<span class="bidi-ltr">V27.0 Full Engine Pro</span>)</b>
      <div class="small-note">ملخص ختام اليوم ونسخ التقرير اليومي السريع، فاحص ومعاينة النسخ الاحتياطية قبل الدمج أو الاستبدال، تحليلات متكاملة، ومؤقت تركيز مع الحفاظ على مفاتيح التخزين نفسها.</div>
    </div>
    <button class="btn green full" style="margin-top:6px;" onclick="closeEditorModal();hapticTap('success')">ابدأ الاستكشاف ✓</button>
  `);
}

function maybeShowWhatsNew() {
  if (PREFS.lastSeenVersion === APP_VERSION) return;
  const ov = document.getElementById("pinOverlay");
  if (ov && ov.classList.contains("show")) return;
  setTimeout(() => {
    const ed = document.getElementById("editorModal");
    if (ed && ed.classList.contains("show")) return;
    openWhatsNewModal();
  }, 450);
}

function setupSwipeNavigation() {
  if (typeof initUnifiedSwipeEngineV41 === 'function') initUnifiedSwipeEngineV41();
}

function setupSheetSwipeDismiss() {
  document.querySelectorAll(".sheet-handle-zone").forEach(zone => {
    let startY = 0, curDy = 0, dragging = false;
    const sheet = zone.closest(".modal-sheet");
    if (!sheet) return;
    zone.addEventListener("touchstart", e => {
      if (!e.touches || !e.touches.length) return;
      startY = e.touches[0].clientY;
      curDy = 0;
      dragging = true;
      sheet.style.transition = "none";
    }, { passive: true });
    zone.addEventListener("touchmove", e => {
      if (!dragging || !e.touches || !e.touches.length) return;
      curDy = Math.max(0, e.touches[0].clientY - startY);
      sheet.style.transform = `translateY(${curDy}px)`;
    }, { passive: true });
    zone.addEventListener("touchend", () => {
      if (!dragging) return;
      dragging = false;
      sheet.style.transition = "transform 0.18s ease";
      if (curDy > 72) {
        sheet.style.transform = "";
        if (zone.dataset.dismiss === "picker") closePicker();
        else closeEditorModal();
      } else {
        sheet.style.transform = "";
      }
    }, { passive: true });
  });
}


// =========================================================================
// V20.0 NATIVE ANDROID BRIDGE: STATUS BAR, HAPTICS & LOCAL NOTIFICATIONS
// =========================================================================
function getCapPlugins() {
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) return null;
  return cap.Plugins || {};
}

function getNativeStatusBarPlugin() {
  const P = getCapPlugins();
  return (P && P.StatusBar) ? P.StatusBar : null;
}

function getNativeHapticsPlugin() {
  const P = getCapPlugins();
  return (P && P.Haptics) ? P.Haptics : null;
}

function getLocalNotifPlugin() {
  const P = getCapPlugins();
  return (P && P.LocalNotifications) ? P.LocalNotifications : null;
}

function isHexLight(hex) {
  let c = String(hex || "#4A2C00").replace("#", "");
  if (c.length === 3) c = c.split("").map(x => x + x).join("");
  if (c.length !== 6) return false;
  const n = parseInt(c, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 175;
}

function syncNativeStatusBar(topHex) {
  const sb = getNativeStatusBarPlugin();
  if (!sb) return;
  try {
    // Official Capacitor docs: 'DARK' = light text for dark bg; 'LIGHT' = dark text for light bg
    const styleVal = isHexLight(topHex) ? "LIGHT" : "DARK";
    if (typeof sb.setStyle === "function") sb.setStyle({ style: styleVal }).catch(() => {});
    // Works on Android <=14; safely ignored on Android 15+/16+ edge-to-edge
    if (typeof sb.setBackgroundColor === "function") sb.setBackgroundColor({ color: topHex }).catch(() => {});
  } catch (e) {}
}

function hapticTap(kind = "light") {
  if (PREFS.hapticsEnabled === false) return;
  const isAlert = (kind === "error" || kind === "warning");
  const isConfirm = (kind === "success");
  if (isAlert && PREFS.vibAlertOn === false) return;
  if (!isAlert && !isConfirm && PREFS.vibTouchOn === false) return;

  if (PREFS.audioMasterOn !== false) {
    if (kind === "error" && PREFS.audioErrorOn !== false) playNeonSound("error");
    else if (kind === "success" && PREFS.audioConfirmOn !== false) playNeonSound("confirm");
    else if (kind === "light" && PREFS.audioUiClicks === true) playNeonSound("ui");
  }

  const patId = isAlert ? (PREFS.vibAlertPattern || "strong")
    : (isConfirm ? (PREFS.vibConfirmPattern || "double") : (PREFS.vibTouchPattern || "gentle"));
  const cat = isAlert ? "alarm" : "touch";
  playNeonVibration(cat, patId, kind);
}

function deterministicNotifId(str) {
  let h = 5381;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) ^ s.charCodeAt(i);
  }
  return 2000 + (Math.abs(h) % 900000);
}

function parseTimeHHMM(val, defH, defM) {
  const m = String(val || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { hour: defH, minute: defM };
  const h = Math.min(23, Math.max(0, parseInt(m[1], 10)));
  const mn = Math.min(59, Math.max(0, parseInt(m[2], 10)));
  return { hour: h, minute: mn };
}

async function ensureNotifPermission() {
  const ln = getLocalNotifPlugin();
  if (!ln) return { ok: false, reason: "الإشعارات تعمل داخل تطبيق أندرويد المثبّت فقط" };
  try {
    let perm = await ln.checkPermissions();
    if (!perm || perm.display !== "granted") {
      perm = await ln.requestPermissions();
    }
    if (perm && perm.display === "granted") return { ok: true };
    return { ok: false, reason: "يرجى السماح بصلاحية الإشعارات من إعدادات الهاتف" };
  } catch (e) {
    return { ok: false, reason: String(e && e.message ? e.message : e) };
  }
}

let LAST_NOTIF_PENDING_INFO = "";

async function refreshPendingNotifCount() {
  const ln = getLocalNotifPlugin();
  if (!ln) { LAST_NOTIF_PENDING_INFO = "وضع المتصفح"; return; }
  try {
    const res = await ln.getPending();
    const cnt = (res && Array.isArray(res.notifications)) ? res.notifications.length : 0;
    LAST_NOTIF_PENDING_INFO = `مجدوَل: ${cnt} إشعار`;
    const badge = document.getElementById("notifPendingBadge");
    if (badge) badge.textContent = LAST_NOTIF_PENDING_INFO;
  } catch (e) {
    LAST_NOTIF_PENDING_INFO = "جاهز للجدولة";
  }
}

const NOTIF_CHANNELS_READY = new Set();
let LAST_EXACT_ALARM_STATUS = "unknown";
let PENDING_NOTIF_ROUTE = "";
let NOTIF_LISTENER_BOUND = false;

const ACTIVE_CHANNEL_IDS = {};

function computeChannelVersionTag(soundName, vibOn, vibPat, imp) {
  const s = `${soundName || "default"}_${vibOn ? "v1" : "v0"}_${vibPat || "double"}_i${imp || 4}`;
  return s.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 32);
}

async function ensureNotifChannels(forceRebuild = false) {
  const neon = getNeonAudioPlugin();
  const ln = getLocalNotifPlugin();
  const imp = Math.max(2, Math.min(4, Number(PREFS.notifImportance) || 4));
  const vibPat = PREFS.vibConfirmPattern || "double";
  const defs = [
    {
      baseId: "off11_fajr", name: "انطلاقة الفجر",
      description: "تذكير يومي بورد الفجر والقرآن",
      importance: imp,
      soundName: PREFS.audioMasterOn === false ? "silent" : (PREFS.audioToneFajr || "off11_fajr_melody"),
      enableVibration: PREFS.hapticsEnabled !== false && PREFS.vibNotifOn !== false && PREFS.notifFajrVib !== false,
      vibrationPattern: vibPat
    },
    {
      baseId: "off11_evening", name: "مهام الغد والمراجعة",
      description: "التخطيط المسائي والمراجعة الأسبوعية",
      importance: imp,
      soundName: PREFS.audioMasterOn === false ? "silent" : (PREFS.audioToneEvening || "off11_bell_crystal"),
      enableVibration: PREFS.hapticsEnabled !== false && PREFS.vibNotifOn !== false && PREFS.notifEveningVib !== false,
      vibrationPattern: vibPat
    },
    {
      baseId: "off11_focus", name: "مؤقت التركيز",
      description: "تنبيه انتهاء جلسة التركيز والاستراحة",
      importance: Math.min(4, imp),
      soundName: (PREFS.audioMasterOn === false || PREFS.focusSilent) ? "silent" : (PREFS.audioToneFocus || "off11_alert_focus"),
      enableVibration: PREFS.hapticsEnabled !== false && PREFS.vibAlertOn !== false && PREFS.notifFocusVib !== false,
      vibrationPattern: PREFS.vibAlertPattern || "strong"
    },
    {
      baseId: "off11_finance", name: "بيت المال (24 ساعة)",
      description: "تنبيه انتهاء مهلة التأجيل قبل الشراء",
      importance: imp,
      soundName: PREFS.audioMasterOn === false ? "silent" : (PREFS.audioToneFinance || "off11_chime_warm"),
      enableVibration: PREFS.hapticsEnabled !== false && PREFS.vibNotifOn !== false && PREFS.notifFinanceVib !== false,
      vibrationPattern: vibPat
    }
  ];

  for (const ch of defs) {
    const vTag = computeChannelVersionTag(ch.soundName, ch.enableVibration, ch.vibrationPattern, ch.importance);
    const fullId = `${ch.baseId}_${vTag}`;
    if (!forceRebuild && ACTIVE_CHANNEL_IDS[ch.baseId] === fullId && NOTIF_CHANNELS_READY.has(fullId)) continue;
    if (neon && typeof neon.createVersionedChannel === "function") {
      try {
        const res = await neon.createVersionedChannel({
          baseId: ch.baseId, versionTag: vTag, name: ch.name, description: ch.description,
          importance: ch.importance, soundName: ch.soundName,
          enableVibration: ch.enableVibration, vibrationPattern: ch.vibrationPattern
        });
        const createdId = (res && res.channelId) || fullId;
        ACTIVE_CHANNEL_IDS[ch.baseId] = createdId;
        NOTIF_CHANNELS_READY.add(createdId);
        continue;
      } catch (e) {
        logDiag("WARN", "Versioned channel fallback: " + ch.baseId);
      }
    }
    if (ln && typeof ln.createChannel === "function") {
      try {
        await ln.createChannel({
          id: ch.baseId, name: ch.name, description: ch.description,
          importance: ch.importance, visibility: 1, vibration: ch.enableVibration
        });
        ACTIVE_CHANNEL_IDS[ch.baseId] = ch.baseId;
        NOTIF_CHANNELS_READY.add(ch.baseId);
      } catch (e) {
        logDiag("WARN", "Channel create failed: " + ch.baseId);
      }
    }
  }
}

function maybeChannelOpt(chId) {
  const actual = ACTIVE_CHANNEL_IDS[chId] || chId;
  return NOTIF_CHANNELS_READY.has(actual) ? { channelId: actual } : {};
}

async function refreshExactAlarmStatus() {
  const ln = getLocalNotifPlugin();
  if (!ln || typeof ln.checkExactNotificationSetting !== "function") {
    LAST_EXACT_ALARM_STATUS = "unknown";
    return;
  }
  try {
    const res = await ln.checkExactNotificationSetting();
    LAST_EXACT_ALARM_STATUS = (res && res.exact_alarm === "granted") ? "granted" : "denied";
    const badge = document.getElementById("exactAlarmBadge");
    if (badge) {
      badge.className = "badge " + (LAST_EXACT_ALARM_STATUS === "granted" ? "green" : "amber");
      badge.textContent = LAST_EXACT_ALARM_STATUS === "granted" ? "ممنوح ✓" : "تقريبي (يُنصح بتفعيله)";
    }
  } catch (e) {
    LAST_EXACT_ALARM_STATUS = "unknown";
  }
}

async function openExactAlarmSettings() {
  const ln = getLocalNotifPlugin();
  if (!ln || typeof ln.changeExactNotificationSetting !== "function") {
    showToast("إعدادات المنبّه الدقيق متاحة داخل تطبيق أندرويد فقط");
    return;
  }
  try {
    const res = await ln.changeExactNotificationSetting();
    LAST_EXACT_ALARM_STATUS = (res && res.exact_alarm === "granted") ? "granted" : "denied";
    await refreshExactAlarmStatus();
    if (LAST_EXACT_ALARM_STATUS === "granted") showToast("✓ إذن المنبّه الدقيق مفعّل");
    else showToast("فعّل «المنبّهات والتذكيرات» للتوقيت الدقيق");
  } catch (e) {
    showToast("⚠ تعذّر فتح إعدادات المنبّه الدقيق");
  }
}

function routeFromNotification(route) {
  if (!route) return;
  const ov = document.getElementById("pinOverlay");
  if (ov && ov.classList.contains("show")) {
    PENDING_NOTIF_ROUTE = route;
    return;
  }
  closeEditorModal();
  if (route === "habits") {
    STATE.selectedDate = getTodayISO();
    switchTab("habits");
  } else if (route === "tasks") {
    STATE.selectedDate = addDaysISO(getTodayISO(), 1);
    switchTab("tasks");
  } else if (route === "review") {
    STATE.selectedDate = getTodayISO();
    switchTab("today");
  } else if (route === "focus") {
    openFocusTimerModal();
  } else if (route === "spending") {
    STATE.tab = "rules";
    STATE.rulesSubTab = "spending";
    syncTopbar();
    render();
  } else {
    switchTab("today");
  }
}

function flushPendingNotifRoute() {
  if (!PENDING_NOTIF_ROUTE) return false;
  const r = PENDING_NOTIF_ROUTE;
  PENDING_NOTIF_ROUTE = "";
  setTimeout(() => routeFromNotification(r), 120);
  return true;
}

function setupNotifActionListener() {
  if (NOTIF_LISTENER_BOUND) return;
  const ln = getLocalNotifPlugin();
  if (!ln || typeof ln.addListener !== "function") return;
  NOTIF_LISTENER_BOUND = true;
  try {
    ln.addListener("localNotificationActionPerformed", (ev) => {
      try {
        const route = ev && ev.notification && ev.notification.extra ? ev.notification.extra.route : "";
        if (route) {
          logDiag("NOTIF_TAP", "Opened route: " + route);
          routeFromNotification(route);
        }
      } catch (e) {}
    });
  } catch (e) {
    NOTIF_LISTENER_BOUND = false;
  }
}

async function saveAndScheduleNotifications(fromUi) {
  if (fromUi) {
    const getC = id => !!(document.getElementById(id) && document.getElementById(id).checked);
    const getV = (id, def) => (document.getElementById(id) && document.getElementById(id).value) || def;
    PREFS.notifEnabled = getC("ntfMaster");
    PREFS.notifFajrOn = getC("ntfFajrOn");
    PREFS.notifFajrTime = getV("ntfFajrTime", "04:30");
    PREFS.notifEveningOn = getC("ntfEvenOn");
    PREFS.notifEveningTime = getV("ntfEvenTime", "22:45");
    PREFS.notifReviewOn = getC("ntfRevOn");
    PREFS.notifReviewTime = getV("ntfRevTime", "15:00");
    PREFS.notifSpend24hOn = getC("ntfSp24On");
    PREFS.notifFocusDoneOn = getC("ntfFocusOn");
    savePrefs();
  }

  const ln = getLocalNotifPlugin();
  if (!ln) {
    if (fromUi) showToast("✓ حُفظت الإعدادات (التنبيه الفعلي يعمل داخل تطبيق أندرويد V21)");
    return;
  }

  try { await ln.cancel({ notifications: [{ id: 1001 }, { id: 1002 }, { id: 1003 }] }); } catch (e) {}

  if (!PREFS.notifEnabled) {
    if (fromUi) showToast("🔕 تم إيقاف التذكيرات اليومية");
    refreshPendingNotifCount();
    return;
  }

  const perm = await ensureNotifPermission();
  if (!perm.ok) {
    if (fromUi) showToast("⚠ " + perm.reason);
    return;
  }

  await ensureNotifChannels();

  const items = [];
  if (PREFS.notifFajrOn) {
    const t = parseTimeHHMM(PREFS.notifFajrTime, 4, 30);
    items.push({
      id: 1001,
      title: "🌅 انطلاقة الفجر — منظومة المكاتب",
      body: "افتح يومك بورد القرآن ونية الإخلاص في أهم مكتب اليوم.",
      ...maybeChannelOpt("off11_fajr"),
      extra: { route: "habits" },
      schedule: { on: { hour: t.hour, minute: t.minute }, repeats: true, allowWhileIdle: true }
    });
  }
  if (PREFS.notifEveningOn) {
    const t = parseTimeHHMM(PREFS.notifEveningTime, 22, 45);
    items.push({
      id: 1002,
      title: "🌙 إغلاق اليوم وإقرار مهام الغد",
      body: "سجّل عادات اليوم في 30 ثانية وثبّت مهام الغد (الحد الأقصى: " + getMaxTasks() + ").",
      ...maybeChannelOpt("off11_evening"),
      extra: { route: "tasks" },
      schedule: { on: { hour: t.hour, minute: t.minute }, repeats: true, allowWhileIdle: true }
    });
  }
  if (PREFS.notifReviewOn) {
    const t = parseTimeHHMM(PREFS.notifReviewTime, 15, 0);
    const revDayJs = getReviewDay();
    const capWeekday = revDayJs + 1;
    items.push({
      id: 1003,
      title: "🕌 المراجعة الأسبوعية (" + AR_DAYS[revDayJs] + ")",
      body: "راجع أضعف مكتب، أسباب تعثّر المهام، واكتب درس الأسبوع.",
      ...maybeChannelOpt("off11_evening"),
      extra: { route: "review" },
      schedule: { on: { weekday: capWeekday, hour: t.hour, minute: t.minute }, repeats: true, allowWhileIdle: true }
    });
  }

  try {
    if (items.length) await ln.schedule({ notifications: items });
    logDiag("NOTIF", `V21 scheduled ${items.length} recurring notifications`);
    hapticTap("success");
    if (fromUi) showToast(`🔔 تمت جدولة ${items.length} تذكيرات بنجاح!`);
  } catch (e) {
    logDiag("WARN", "Notif schedule failed: " + String(e && e.message ? e.message : e));
    if (fromUi) showToast("⚠ تعذّرت الجدولة — راجع أذونات الإشعارات");
  }
  refreshPendingNotifCount();
  refreshExactAlarmStatus();
}

async function sendTestNotification5s() {
  const ln = getLocalNotifPlugin();
  if (!ln) { showToast("الإشعار التجريبي يعمل داخل تطبيق أندرويد V21 فقط"); return; }
  const perm = await ensureNotifPermission();
  if (!perm.ok) { showToast("⚠ " + perm.reason); return; }
  await ensureNotifChannels();
  try {
    await ln.schedule({
      notifications: [{
        id: 1998,
        title: "✅ اختبار إشعارات V21 (فتح مباشر)",
        body: "اضغط هذا الإشعار لفتح تبويب العادات مباشرة.",
        ...maybeChannelOpt("off11_focus"),
        extra: { route: "habits" },
        schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }
      }]
    });
    hapticTap("medium");
    showToast("🔔 سيصل إشعار تجريبي خلال 5 ثوانٍ...");
  } catch (e) {
    showToast("⚠ تعذّر إرسال الإشعار التجريبي");
  }
}

async function cancelAllScheduledNotifs() {
  const ln = getLocalNotifPlugin();
  PREFS.notifEnabled = false;
  savePrefs();
  if (ln) {
    try {
      if (typeof ln.cancelAll === "function") await ln.cancelAll();
      else {
        const p = await ln.getPending();
        if (p && p.notifications && p.notifications.length) {
          await ln.cancel({ notifications: p.notifications.map(n => ({ id: n.id })) });
        }
      }
    } catch (e) {}
  }
  hapticTap("warning");
  showToast("🔕 تم إلغاء جميع الإشعارات المجدولة");
  refreshPendingNotifCount();
  render();
}

async function scheduleSpend24hNotif(spObj) {
  if (!spObj || spObj.decision !== "تأجيل") return;
  if (!PREFS.notifEnabled || !PREFS.notifSpend24hOn) return;
  const ln = getLocalNotifPlugin();
  if (!ln) return;
  await ensureNotifChannels();
  try {
    const id = deterministicNotifId(spObj.id);
    const fireAt = new Date((Number(spObj.createdAt) || Date.now()) + 24 * 3600 * 1000);
    await ln.schedule({
      notifications: [{
        id,
        title: "💰 انتهت مهلة 24 ساعة في بيت المال",
        body: `احسم قرارك في «${spObj.item}» (${spObj.amount}${getCurrency()}): إلغاء وتوفير أم شراء؟`,
        ...maybeChannelOpt("off11_finance"),
        extra: { route: "spending" },
        schedule: { at: fireAt, allowWhileIdle: true }
      }]
    });
  } catch (e) {}
}

async function cancelSpend24hNotif(sid) {
  const ln = getLocalNotifPlugin();
  if (!ln) return;
  try { await ln.cancel({ notifications: [{ id: deterministicNotifId(sid) }] }); } catch (e) {}
}

async function scheduleFocusDoneNotif(remainSec) {
  if (!PREFS.notifEnabled || !PREFS.notifFocusDoneOn) return;
  if (!remainSec || remainSec < 5) return;
  const ln = getLocalNotifPlugin();
  if (!ln) return;
  await ensureNotifChannels();
  try {
    await ln.cancel({ notifications: [{ id: 1999 }] }).catch(() => {});
    const off = DB.offices.find(o => o.id === FOCUS_TIMER.officeId);
    const isBreak = FOCUS_TIMER.phase === "break";
    await ln.schedule({
      notifications: [{
        id: 1999,
        title: isBreak ? "☕ انتهت استراحة التركيز" : "🌟 اكتملت جلسة التركيز!",
        body: isBreak ? "حان وقت العودة للجولة القادمة." : `أتممت جلستك${off ? ' في ' + off.name : ''} — اضغط لتعليم العادة.`,
        ...maybeChannelOpt("off11_focus"),
        extra: { route: "focus" },
        schedule: { at: new Date(Date.now() + remainSec * 1000), allowWhileIdle: true }
      }]
    });
  } catch (e) {}
}

async function cancelFocusDoneNotif() {
  const ln = getLocalNotifPlugin();
  if (!ln) return;
  try { await ln.cancel({ notifications: [{ id: 1999 }] }); } catch (e) {}
}

function toggleHapticsPref(checked) {
  PREFS.hapticsEnabled = !!checked;
  savePrefs();
  if (PREFS.hapticsEnabled) hapticTap("medium");
  showToast(PREFS.hapticsEnabled ? "📳 تم تفعيل الاهتزاز الخفيف" : "تم إيقاف الاهتزاز الخفيف");
}


// =========================================================================
// 11. V21.0: DUAL HIJRI CALENDAR (UMM AL-QURA) + SEASON TAGS
// =========================================================================
const HIJRI_MONTHS = ["محرّم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوّال","ذو القعدة","ذو الحجة"];

function getHijriInfo(isoDate) {
  try {
    if (!isoDate || typeof Intl === "undefined" || !Intl.DateTimeFormat) return null;
    const offset = Math.max(-2, Math.min(2, Number(PREFS.hijriOffset) || 0));
    const adj = offset ? addDaysISO(isoDate, offset) : isoDate;
    const parts = adj.split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
    const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
      timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric"
    });
    const fp = fmt.formatToParts(dt);
    const getP = t => parseInt((fp.find(x => x.type === t) || {}).value || "0", 10);
    const day = getP("day");
    const month = getP("month");
    const year = getP("year");
    if (!day || !month || !year || month < 1 || month > 12) return null;
    const monthName = HIJRI_MONTHS[month - 1];
    let tag = "";
    if (month === 9 && day >= 21) tag = "🌙 العشر الأواخر";
    else if (month === 9) tag = "🌙 رمضان";
    else if (month === 12 && day >= 1 && day <= 10) tag = "🕋 عشر ذي الحجة";
    else if (day === 13 || day === 14 || day === 15) tag = "🌕 الأيام البيض";
    return {
      day, month, year, monthName,
      ym: `${year}-${String(month).padStart(2, "0")}`,
      short: `${day} ${monthName}`,
      label: `${day} ${monthName} ${year} هـ`,
      tag
    };
  } catch (e) {
    return null;
  }
}

function updateHijriBar() {
  const el = document.getElementById("hijriBar");
  if (!el) return;
  if (PREFS.showHijri === false) {
    el.style.display = "none";
    return;
  }
  const hi = getHijriInfo(STATE.selectedDate);
  if (!hi) {
    el.style.display = "none";
    return;
  }
  el.style.display = "flex";
  el.innerHTML = `<span>🗓️ ${escHtml(hi.label)}</span>${hi.tag ? `<span class="hijri-tag">${escHtml(hi.tag)}</span>` : ""}`;
}

function toggleShowHijriPref(checked) {
  PREFS.showHijri = !!checked;
  savePrefs();
  updateHijriBar();
  syncNativeWidgetSummary(true);
  showToast(PREFS.showHijri ? "🗓️ تم إظهار التاريخ الهجري" : "تم إخفاء التاريخ الهجري");
}

function setHijriOffsetPref(offset) {
  const v = Math.max(-2, Math.min(2, parseInt(offset, 10) || 0));
  PREFS.hijriOffset = v;
  savePrefs();
  updateHijriBar();
  syncNativeWidgetSummary(true);
  showToast(`✓ تعديل الهجري: ${v > 0 ? "+" + v : v} يوم`);
  const ed = document.getElementById("editorModal");
  if (ed && ed.classList.contains("show") && (document.getElementById("editorTitle").textContent || "").includes("الهجري")) {
    openHijriInfoModal();
  } else {
    render();
  }
}

function openHijriInfoModal() {
  const hi = getHijriInfo(STATE.selectedDate);
  const off = Number(PREFS.hijriOffset) || 0;
  openEditorModal("🌙 التقويم الهجري المزدوج", `
    <div class="kpi-box" style="text-align:center;margin-bottom:10px;">
      <span class="kpi-lbl">الميلادي: ${escHtml(getArDay(STATE.selectedDate))} ${escHtml(STATE.selectedDate)}</span>
      <span class="kpi-val" style="font-size:1.25em;">${hi ? escHtml(hi.label) : "غير متاح"}</span>
      ${hi && hi.tag ? `<span class="badge green" style="margin:4px auto 0;">${escHtml(hi.tag)}</span>` : ""}
    </div>
    <div class="small-note" style="margin-bottom:8px;">يعتمد التطبيق تقويم <b>أم القرى</b> (<span class="bidi-ltr">islamic-umalqura</span>). إذا اختلف إعلان الهلال في منطقتك، اضبط فرق الرؤية الشرعية هنا:</div>
    <div class="chips" style="justify-content:center;margin-bottom:12px;">
      ${[-2,-1,0,1,2].map(d => `<button class="chip ${off===d?'active':''}" onclick="setHijriOffsetPref(${d})">${d===0?'مطابق لأم القرى':(d>0?'+'+d+' يوم':d+' يوم')}</button>`).join("")}
    </div>
    <label class="notif-toggle" style="margin-bottom:10px;">
      <input type="checkbox" ${PREFS.showHijri!==false?'checked':''} onchange="toggleShowHijriPref(this.checked)">
      <span>إظهار الشريط الهجري أعلى التطبيق</span>
    </label>
    <button class="btn secondary full" onclick="closeEditorModal()">إغلاق</button>
  `);
}

function computeHijriMonthlyStats(A, capped) {
  const dates = (A && A.filtHabitDates) ? A.filtHabitDates : [];
  const map = {};
  dates.forEach(d => {
    const hi = getHijriInfo(d);
    if (!hi) return;
    const v = getDayHabitsWeighted(d, capped);
    if (v === null) return;
    if (!map[hi.ym]) map[hi.ym] = { ym: hi.ym, label: `${hi.monthName} ${hi.year}`, sum: 0, days: 0 };
    map[hi.ym].sum += v;
    map[hi.ym].days++;
  });
  return Object.values(map).map(x => ({
    ym: x.ym, label: x.label, days: x.days, avg: x.days ? (x.sum / x.days) : 0
  })).sort((a, b) => b.avg - a.avg);
}

// =========================================================================
// 12. V21.0: CLIENT-SIDE AES-256-GCM ENCRYPTION VAULT (PBKDF2 100K)
// =========================================================================
let CLOUD_PASS_CACHE = "";

function base64ToUint8(b64) {
  const bin = atob(String(b64 || ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function isEncryptedEnvelope(obj) {
  return !!(obj && typeof obj === "object" && obj.__enc === "OFF11_AES256GCM_V1" && typeof obj.salt === "string" && typeof obj.iv === "string" && typeof obj.ct === "string");
}

async function deriveAesGcmKey(passphrase, saltBytes, iters) {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    "raw", enc.encode(String(passphrase)), "PBKDF2", false, ["deriveKey"]
  );
  return window.crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: saltBytes, iterations: iters || PBKDF2_ITERS, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptVaultJSON(obj, passphrase, hintText) {
  if (!window.crypto || !window.crypto.subtle) throw new Error("WEB_CRYPTO_UNAVAILABLE");
  const pw = String(passphrase || "");
  if (pw.length < 4) throw new Error("PASS_TOO_SHORT");
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  window.crypto.getRandomValues(salt);
  window.crypto.getRandomValues(iv);
  const key = await deriveAesGcmKey(pw, salt, PBKDF2_ITERS);
  const plaintext = new TextEncoder().encode(JSON.stringify(obj));
  const cipherBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return {
    __enc: "OFF11_AES256GCM_V1",
    kdf: "PBKDF2-SHA256",
    iters: PBKDF2_ITERS,
    salt: bytesToHex(salt),
    iv: bytesToHex(iv),
    ct: uint8ToBase64(new Uint8Array(cipherBuf)),
    hint: String(hintText || "").slice(0, 80),
    createdAt: Date.now()
  };
}

async function decryptVaultJSON(envelope, passphrase) {
  if (!isEncryptedEnvelope(envelope)) throw new Error("NOT_ENCRYPTED");
  if (!window.crypto || !window.crypto.subtle) throw new Error("WEB_CRYPTO_UNAVAILABLE");
  const salt = hexToBytes(envelope.salt);
  const iv = hexToBytes(envelope.iv);
  const ct = base64ToUint8(envelope.ct);
  const key = await deriveAesGcmKey(String(passphrase || ""), salt, envelope.iters || PBKDF2_ITERS);
  let plainBuf;
  try {
    plainBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  } catch (e) {
    throw new Error("WRONG_PASSWORD_OR_CORRUPTED");
  }
  const text = new TextDecoder().decode(new Uint8Array(plainBuf));
  return JSON.parse(text);
}

let _PASS_PROMPT_HANDLER = null;

function openPassphrasePromptModal(title, desc, hint, onDecryptAsync) {
  _PASS_PROMPT_HANDLER = onDecryptAsync;
  openEditorModal(title, `
    <div class="small-note" style="margin-bottom:8px;">${escHtml(desc)}</div>
    ${hint ? `<div class="shield-box" style="margin-bottom:8px;">💡 <b>تلميح:</b> ${escHtml(hint)}</div>` : ""}
    <div class="field-group">
      <label class="flbl">كلمة مرور فك التشفير</label>
      <input type="password" id="vaultDecPw" placeholder="أدخل كلمة المرور..." autocomplete="off">
    </div>
    <div id="vaultDecErr" class="small-note" style="color:var(--red);font-weight:700;min-height:18px;margin-bottom:6px;"></div>
    <button class="btn green full" onclick="submitPassphrasePrompt()">🔓 فك التشفير والمتابعة</button>
  `);
  setTimeout(() => { const inp = document.getElementById("vaultDecPw"); if (inp) inp.focus(); }, 60);
}

async function submitPassphrasePrompt() {
  const pw = (document.getElementById("vaultDecPw") ? document.getElementById("vaultDecPw").value : "");
  const errEl = document.getElementById("vaultDecErr");
  if (!pw) { if (errEl) errEl.textContent = "أدخل كلمة المرور أولاً"; return; }
  if (!_PASS_PROMPT_HANDLER) return;
  try {
    if (errEl) errEl.textContent = "⏳ جاري فك التشفير...";
    await _PASS_PROMPT_HANDLER(pw);
    closeEditorModal();
    _PASS_PROMPT_HANDLER = null;
  } catch (e) {
    hapticTap("error");
    if (errEl) errEl.textContent = "✕ كلمة المرور غير صحيحة أو الملف تالف";
  }
}

function openExportEncryptedModal() {
  openEditorModal("🔐 تصدير نسخة احتياطية مشفّرة (AES-256)", `
    <div class="enc-warn-box">⚠️ مهم جداً: احتفظ بكلمة المرور في مكان آمن. لا توجد طريقة لاستعادة الملف المشفّر إذا نُسيت كلمة المرور.</div>
    <div class="field-group">
      <label class="flbl">كلمة المرور (4 أحرف على الأقل — يُفضّل 8+)</label>
      <input type="password" id="encExpPw1" placeholder="أدخل كلمة مرور قوية..." autocomplete="new-password">
    </div>
    <div class="field-group">
      <label class="flbl">تأكيد كلمة المرور</label>
      <input type="password" id="encExpPw2" placeholder="أعد كتابة كلمة المرور..." autocomplete="new-password">
    </div>
    <div class="field-group">
      <label class="flbl">تلميح اختياري يُحفظ داخل الغلاف (لا تكتب كلمة المرور نفسها)</label>
      <input type="text" id="encExpHint" placeholder="مثال: اسم مكان أو سنة مفضلة">
    </div>
    <button class="btn full" style="background:#5B21B6;color:#FFFDF7;" onclick="confirmExportEncryptedJSON()">🔐 تشفير وتصدير الملف (.json)</button>
  `);
}

async function confirmExportEncryptedJSON() {
  const pw1 = (document.getElementById("encExpPw1") ? document.getElementById("encExpPw1").value : "");
  const pw2 = (document.getElementById("encExpPw2") ? document.getElementById("encExpPw2").value : "");
  const hint = (document.getElementById("encExpHint") ? document.getElementById("encExpHint").value : "").trim();
  if (pw1.length < 4) { showToast("كلمة المرور يجب أن تكون 4 أحرف على الأقل"); return; }
  if (pw1 !== pw2) { showToast("كلمتا المرور غير متطابقتين"); return; }
  try {
    showToast("⏳ جاري التشفير بـ AES-256-GCM...");
    const env = await encryptVaultJSON(buildCloudSyncPayload(), pw1, hint);
    const content = JSON.stringify(env, null, 2);
    PREFS.lastBackupDate = getTodayISO();
    savePrefs();
    closeEditorModal();
    await saveOrShareFile(
      content,
      `Offices11_V21_Encrypted_${getTodayISO()}.json`,
      "application/json;charset=utf-8",
      "نسخة احتياطية مشفّرة AES-256"
    );
    logDiag("VAULT", "Exported AES-256-GCM encrypted backup");
  } catch (e) {
    hapticTap("error");
    showToast("⚠ تعذّر التشفير في هذا المتصفح");
  }
}

let _CLOUD_PW_AFTER = null;

function toggleCloudEncryptPref(checked) {
  PREFS.cloudEncryptEnabled = !!checked;
  savePrefs();
  if (PREFS.cloudEncryptEnabled && !CLOUD_PASS_CACHE) {
    showToast("اضبط كلمة مرور الجلسة أدناه قبل الرفع إلى السحابة");
  } else {
    showToast(PREFS.cloudEncryptEnabled ? "🔐 تم تفعيل تشفير السحابة (AES-256)" : "تم إيقاف تشفير السحابة");
  }
}

function promptSetCloudPassphrase(afterCb) {
  _CLOUD_PW_AFTER = typeof afterCb === "function" ? afterCb : null;
  openEditorModal("🔑 كلمة مرور تشفير السحابة (للجلسة)", `
    <div class="enc-warn-box">تُحفَظ كلمة المرور في الذاكرة المؤقتة أثناء فتح التطبيق فقط ولا تُكتب داخل التخزين الدائم.</div>
    <div class="field-group">
      <label class="flbl">كلمة مرور تشفير Google Drive</label>
      <input type="password" id="csSessionPw" placeholder="أدخل كلمة المرور..." autocomplete="off">
    </div>
    <button class="btn green full" onclick="confirmSetCloudPassphrase()">✓ حفظ للجلسة الحالية والمتابعة</button>
  `);
  setTimeout(() => { const el = document.getElementById("csSessionPw"); if (el) el.focus(); }, 60);
}

function confirmSetCloudPassphrase() {
  const pw = (document.getElementById("csSessionPw") ? document.getElementById("csSessionPw").value : "");
  if (pw.length < 4) { showToast("كلمة المرور يجب أن تكون 4 أحرف على الأقل"); return; }
  CLOUD_PASS_CACHE = pw;
  const cb = _CLOUD_PW_AFTER;
  _CLOUD_PW_AFTER = null;
  closeEditorModal();
  showToast("✓ تم ضبط كلمة مرور التشفير لهذه الجلسة");
  render();
  if (cb) cb();
}

// =========================================================================
// 13. V21.0: SHAREABLE ACHIEVEMENT CARD GENERATOR (PNG 1:1 & 9:16)
// =========================================================================
const ACH_CARD_STATE = {
  range: "7",       // "today" | "7" | "30" | "all"
  ratio: "1:1",     // "1:1" | "9:16"
  hideNames: false
};

function drawRoundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function getAchCardPalette() {
  const p = THEME_PALETTES[PREFS.palette] || THEME_PALETTES.gold;
  if (PREFS.palette === "custom") {
    const cp = PREFS.customPrimary || "#4A2C00";
    const ca = PREFS.customAccent || "#B45309";
    return { bg1: shadeHex(cp, -25), bg2: cp, accent: shadeHex(ca, 28), glow: ca, cardBg: "rgba(255,253,247,0.10)" };
  }
  return { bg1: p.darkTop1, bg2: p.top1, accent: p.darkPrimary, glow: p.gold, cardBg: "rgba(255,253,247,0.09)" };
}

function renderAchievementCardCanvas() {
  const canvas = document.getElementById("achCardCanvas");
  if (!canvas) return;
  const isStory = ACH_CARD_STATE.ratio === "9:16";
  const W = 1080;
  const H = isStory ? 1920 : 1080;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const pal = getAchCardPalette();

  const ds = getTodayISO();
  const hi = getHijriInfo(ds);
  const range = ACH_CARD_STATE.range;
  const capped = STATE.metricMode === "capped";
  const A = computeAnalytics(STATE.metricMode, range === "today" ? "7" : range);
  const todayHab = getDayHabitsWeighted(ds, capped);
  const todayTsk = getDayTasksScore(ds, capped);
  const mainScore = range === "today" ? (todayHab !== null ? todayHab : 0) : A.avgHabitsWeighted;
  const mainLabel = range === "today" ? "إنجاز اليوم" : (range === "7" ? "آخر 7 أيام" : (range === "30" ? "آخر 30 يوماً" : "المسار التراكمي"));
  const tasksVal = range === "today" ? todayTsk : A.avgTasks;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, pal.bg1);
  grad.addColorStop(0.58, pal.bg2);
  grad.addColorStop(1, "#0B0A08");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Decorative radial glow behind ring
  const glowY = isStory ? 560 : 375;
  const radG = ctx.createRadialGradient(W / 2, glowY, 40, W / 2, glowY, 420);
  radG.addColorStop(0, pal.glow + "44");
  radG.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = radG;
  ctx.fillRect(0, 0, W, H);

  // Outer sleek frame
  ctx.strokeStyle = pal.accent + "55";
  ctx.lineWidth = 4;
  drawRoundRectPath(ctx, 40, 40, W - 80, H - 80, 48);
  ctx.stroke();

  const fontStack = '"Cairo", "Noto Sans Arabic", "Roboto", "Segoe UI", Tahoma, sans-serif';
  try { ctx.direction = "rtl"; } catch (e) {}

  // Top Header
  const topY = isStory ? 135 : 108;
  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFDF7";
  ctx.font = `800 ${isStory ? 54 : 46}px ${fontStack}`;
  ctx.fillText(PREFS.appTitle || "منظومة المكاتب الـ 11", W / 2, topY);

  ctx.fillStyle = pal.accent;
  ctx.font = `700 ${isStory ? 30 : 25}px ${fontStack}`;
  const dateLine = hi ? `${getArDay(ds)} ${ds}  •  ${hi.label}` : `${getArDay(ds)} ${ds}`;
  ctx.fillText(dateLine, W / 2, topY + (isStory ? 52 : 44));

  // Range pill
  const pillW = 280, pillH = 52;
  const pillY = topY + (isStory ? 84 : 68);
  ctx.fillStyle = pal.accent + "2E";
  ctx.strokeStyle = pal.accent + "99";
  ctx.lineWidth = 2.5;
  drawRoundRectPath(ctx, (W - pillW) / 2, pillY, pillW, pillH, 26);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#FEF3C7";
  ctx.font = `800 26px ${fontStack}`;
  ctx.fillText(mainLabel, W / 2, pillY + 35);

  // Hero Ring
  const ringR = isStory ? 205 : 148;
  const ringThick = isStory ? 32 : 26;
  const ringCX = W / 2;
  const ringCY = isStory ? 565 : 405;
  const clamped = Math.max(0, Math.min(1, mainScore));

  ctx.beginPath();
  ctx.arc(ringCX, ringCY, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,253,247,0.14)";
  ctx.lineWidth = ringThick;
  ctx.stroke();

  const startAng = -Math.PI / 2;
  const endAng = startAng + Math.PI * 2 * clamped;
  ctx.beginPath();
  ctx.arc(ringCX, ringCY, ringR, startAng, endAng);
  ctx.strokeStyle = mainScore >= 1 ? "#4ADE80" : (mainScore >= 0.85 ? pal.accent : "#F87171");
  ctx.lineWidth = ringThick;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.fillStyle = "#FFFDF7";
  ctx.font = `900 ${isStory ? 112 : 84}px ${fontStack}`;
  ctx.fillText(`${Math.round(mainScore * 100)}%`, ringCX, ringCY + (isStory ? 26 : 18));

  ctx.fillStyle = "rgba(255,253,247,0.78)";
  ctx.font = `700 ${isStory ? 28 : 22}px ${fontStack}`;
  ctx.fillText(capped ? "منضبط (≤100%)" : "فعلي (شامل البونص)", ringCX, ringCY + (isStory ? 74 : 58));

  // 4 KPI Cards (2x2 grid)
  const kpis = [
    { lbl: "🔥 السلسلة النشطة", val: `${A.curStreak} يوم` },
    { lbl: "📊 المؤشر الموحّد", val: fmtPct(A.unifiedScore, 1) },
    { lbl: "🎯 إنجاز المهام", val: fmtPct(tasksVal, 0) },
    { lbl: "⚖️ الاستقرار", val: fmtPct(A.stability, 0) }
  ];
  const gridX = 86, gridW = W - 172, gap = 22;
  const boxW = (gridW - gap) / 2;
  const boxH = isStory ? 168 : 112;
  const gridY = isStory ? 865 : 596;

  kpis.forEach((k, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = gridX + col * (boxW + gap);
    const by = gridY + row * (boxH + gap);
    ctx.fillStyle = pal.cardBg;
    ctx.strokeStyle = "rgba(255,253,247,0.16)";
    ctx.lineWidth = 2;
    drawRoundRectPath(ctx, bx, by, boxW, boxH, 24);
    ctx.fill(); ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,253,247,0.74)";
    ctx.font = `700 ${isStory ? 26 : 21}px ${fontStack}`;
    ctx.fillText(k.lbl, bx + boxW / 2, by + (isStory ? 56 : 40));
    ctx.fillStyle = pal.accent;
    ctx.font = `900 ${isStory ? 48 : 38}px ${fontStack}`;
    ctx.fillText(k.val, bx + boxW / 2, by + (isStory ? 124 : 88));
  });

  // Top 3 Offices (privacy-aware)
  const listStartY = isStory ? 1275 : 865;
  if (!ACH_CARD_STATE.hideNames && A.sortedByPerf.length) {
    const showN = isStory ? 3 : 2;
    const topOff = A.sortedByPerf.slice(0, showN);
    const cardH = isStory ? 380 : 122;
    ctx.fillStyle = pal.cardBg;
    ctx.strokeStyle = "rgba(255,253,247,0.14)";
    drawRoundRectPath(ctx, gridX, listStartY, gridW, cardH, 26);
    ctx.fill(); ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = pal.accent;
    ctx.font = `800 ${isStory ? 30 : 21}px ${fontStack}`;
    ctx.fillText("🏆 أعلى المكاتب أداءً", W / 2, listStartY + (isStory ? 54 : 33));

    topOff.forEach((o, idx) => {
      const ry = listStartY + (isStory ? (108 + idx * 92) : (58 + idx * 31));
      ctx.textAlign = "right";
      ctx.fillStyle = "#FFFDF7";
      ctx.font = `700 ${isStory ? 28 : 19}px ${fontStack}`;
      ctx.fillText(`${o.icon || "📌"} ${o.name}`, gridX + gridW - 30, ry);

      ctx.textAlign = "left";
      ctx.fillStyle = "#4ADE80";
      ctx.font = `800 ${isStory ? 28 : 19}px ${fontStack}`;
      ctx.fillText(fmtPct(o.avg, 0), gridX + 30, ry);

      const barX = gridX + 120, barW = gridW - 380, barH = isStory ? 14 : 8;
      const barY = ry - (isStory ? 12 : 9);
      ctx.fillStyle = "rgba(255,253,247,0.14)";
      drawRoundRectPath(ctx, barX, barY, barW, barH, 8);
      ctx.fill();
      ctx.fillStyle = "#4ADE80";
      drawRoundRectPath(ctx, barX, barY, Math.max(12, barW * Math.min(1, o.avg)), barH, 8);
      ctx.fill();
    });
  }

  // Footer
  const footY = H - (isStory ? 110 : 58);
  const sig = (PREFS.cardSignature || "").trim();
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,253,247,0.55)";
  ctx.font = `700 ${isStory ? 24 : 18}px ${fontStack}`;
  ctx.fillText(`${APP_VERSION} • بطاقة إنجاز خاصة دون ملاحظات أو مبالغ`, W - 82, footY);
  if (sig) {
    ctx.textAlign = "left";
    ctx.fillStyle = pal.accent;
    ctx.font = `700 ${isStory ? 28 : 20}px ${fontStack}`;
    ctx.fillText(sig, 82, footY);
  }
}

function saveAchievementCardSig(val) {
  PREFS.cardSignature = String(val || "").slice(0, 40);
  savePrefs();
  renderAchievementCardCanvas();
}

function openAchievementCardModal() {
  openEditorModal("🖼️ بطاقة إنجاز مصوّرة (PNG)", `
    <div class="seg" style="margin-bottom:8px;">
      ${[["today","اليوم"],["7","7أ"],["30","30ي"],["all","شامل"]].map(([k,l]) => `<button class="${ACH_CARD_STATE.range===k?'active':''}" onclick="ACH_CARD_STATE.range='${k}';openAchievementCardModal()">${l}</button>`).join("")}
    </div>
    <div class="seg" style="margin-bottom:8px;">
      <button class="${ACH_CARD_STATE.ratio==='1:1'?'active':''}" onclick="ACH_CARD_STATE.ratio='1:1';openAchievementCardModal()">مربع 1:1</button>
      <button class="${ACH_CARD_STATE.ratio==='9:16'?'active':''}" onclick="ACH_CARD_STATE.ratio='9:16';openAchievementCardModal()">ستوري 9:16</button>
    </div>
    <div class="ach-canvas-wrap"><canvas id="achCardCanvas"></canvas></div>
    <label class="notif-toggle" style="margin-bottom:7px;">
      <input type="checkbox" ${ACH_CARD_STATE.hideNames?'checked':''} onchange="ACH_CARD_STATE.hideNames=this.checked;renderAchievementCardCanvas()">
      <span>إخفاء أسماء المكاتب (أرقام فقط للخصوصية)</span>
    </label>
    <div class="field-group">
      <label class="flbl">توقيع أسفل البطاقة (اختياري)</label>
      <input type="text" value="${escHtml(PREFS.cardSignature||'')}" placeholder="اسمك أو توقيعك (اختياري)" oninput="saveAchievementCardSig(this.value)">
    </div>
    <button class="btn green full" onclick="shareAchievementCardPng()">💾 حفظ ومشاركة البطاقة (PNG)</button>
  `);
  const drawNow = () => renderAchievementCardCanvas();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(drawNow).catch(drawNow);
  }
  setTimeout(drawNow, 50);
}

async function shareAchievementCardPng() {
  renderAchievementCardCanvas();
  const canvas = document.getElementById("achCardCanvas");
  if (!canvas) { showToast("تعذّر توليد الصورة"); return; }
  try {
    const dataUrl = canvas.toDataURL("image/png");
    const b64 = dataUrl.split(",")[1];
    const bytes = base64ToUint8(b64);
    const ratioTag = ACH_CARD_STATE.ratio === "9:16" ? "Story" : "Square";
    await saveOrShareBinaryFile(
      bytes,
      `Offices11_${ratioTag}_${getTodayISO()}.png`,
      "image/png",
      "مشاركة بطاقة الإنجاز — منظومة المكاتب",
      "✓ تم تجهيز بطاقة الإنجاز (PNG)",
      "⚠ تعذّر حفظ بطاقة الإنجاز PNG"
    );
  } catch (e) {
    hapticTap("error");
    showToast("⚠ تعذّر تصدير صورة PNG");
  }
}



// =========================================================================
// 14. V21.5: NATIVE ANDROID HOME SCREEN WIDGET BRIDGE
// =========================================================================
let WIDGET_SYNC_TIMER = null;
let LAST_WIDGET_SIG = "";
let LAST_WIDGET_COUNT = 0;
let WIDGET_LISTENER_BOUND = false;
let PENDING_WIDGET_ROUTE = "";
let LAST_WIDGET_ROUTE_AT = 0;
let LAST_WIDGET_ROUTE_VAL = "";

function getWidgetBridgePlugin() {
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) return null;
  return (cap.Plugins && cap.Plugins.WidgetBridge) ? cap.Plugins.WidgetBridge : null;
}

function buildWidgetPayload() {
  const ds = getTodayISO();
  const capped = STATE.metricMode === "capped";
  const activeOffices = getActiveOffices();
  const hlog = DB.habitLogs[ds];
  const enteredCount = hlog ? activeOffices.filter(o => hlog.scores && hlog.scores[o.id] !== undefined).length : 0;
  const todayHabits = getDayHabitsWeighted(ds, capped);
  const todayTasks = getDayTasksScore(ds, capped);
  const todayFocusMin = (DB.focusLogs || []).filter(x => x.date === ds).reduce((s, x) => s + (Number(x.minutes) || 0), 0);
  const pct = todayHabits !== null ? Math.round(todayHabits * 100) : -1;
  const pctText = todayHabits !== null ? (pct + "%") : "—";
  const tasksText = todayTasks !== null ? (Math.round(todayTasks * 100) + "%") : "—";
  const focusText = todayFocusMin + "د";
  const A = computeAnalytics(STATE.metricMode, "all");
  const hi = (PREFS.showHijri !== false) ? getHijriInfo(ds) : null;
  const hijri = hi ? (hi.short + (hi.tag ? " • " + hi.tag : "")) : "";
  const topP = A.sortedByPriority[0];
  const topOffice = topP
    ? `🎯 الأولوية: ${(topP.icon ? topP.icon + " " : "") + topP.name}`
    : "افتح التطبيق للتسجيل اليومي";
  return {
    title: PREFS.appTitle || "منظومة المكاتب الـ 11",
    pct, pctText, tasksText, focusText,
    entered: `${enteredCount}/${activeOffices.length} مكتب`,
    streak: `🔥 ${A.curStreak}ي`,
    hijri, topOffice,
    widgetTheme: PREFS.widgetTheme || "dark_amber",
    widgetShowHijri: PREFS.widgetShowHijri !== false,
    widgetShowPriority: PREFS.widgetShowPriority !== false,
    widgetShowButtons: PREFS.widgetShowButtons !== false
  };
}

function updateWidgetStatusBadgeUI() {
  const badge = document.getElementById("widgetStatusBadge");
  if (!badge) return;
  const plug = getWidgetBridgePlugin();
  if (!plug) {
    badge.className = "badge muted";
    badge.textContent = "وضع المتصفح";
  } else {
    badge.className = "badge green";
    badge.textContent = "متاح ✓ • مضاف: " + LAST_WIDGET_COUNT;
  }
}

function syncNativeWidgetSummary(force = false) {
  const plug = getWidgetBridgePlugin();
  if (!plug || typeof plug.updateSummary !== "function") return;
  clearTimeout(WIDGET_SYNC_TIMER);
  WIDGET_SYNC_TIMER = setTimeout(async () => {
    try {
      const payload = buildWidgetPayload();
      const sig = JSON.stringify(payload);
      if (!force && sig === LAST_WIDGET_SIG) return;
      LAST_WIDGET_SIG = sig;
      const res = await plug.updateSummary(payload);
      if (res && typeof res.count === "number") {
        LAST_WIDGET_COUNT = res.count;
        updateWidgetStatusBadgeUI();
      }
    } catch (e) {
      logDiag("WARN", "Widget update failed: " + String(e && e.message ? e.message : e));
    }
  }, force ? 20 : 200);
}

async function refreshWidgetStatus(showFeedback = false) {
  const plug = getWidgetBridgePlugin();
  if (!plug) {
    if (showFeedback) showToast("الويدجت يعمل داخل تطبيق أندرويد المثبّت فقط");
    return;
  }
  try {
    if (typeof plug.getWidgetCount === "function") {
      const info = await plug.getWidgetCount();
      if (info && typeof info.count === "number") {
        LAST_WIDGET_COUNT = info.count;
        NEON_WIDGET_BREAKDOWN = { count: info.count, medium: info.medium || 0, compact: info.compact || 0, large: info.large || 0, glass: info.glass || 0 };
      }
    }
    syncNativeWidgetSummary(true);
    updateWidgetStatusBadgeUI();
    if (showFeedback) {
      hapticTap("success");
      showToast(LAST_WIDGET_COUNT > 0
        ? `✓ تم تحديث ${LAST_WIDGET_COUNT} ويدجت على الشاشة الرئيسية`
        : "✓ جاهز — أضف الويدجت للشاشة الرئيسية أولاً");
    }
  } catch (e) {
    if (showFeedback) showToast("⚠ تعذّر تحديث حالة الويدجت");
  }
}

async function requestPinHomeWidget(widgetType = "medium") {
  const plug = getWidgetBridgePlugin();
  if (!plug || typeof plug.requestPin !== "function") {
    showToast("إضافة الويدجت تعمل داخل تطبيق أندرويد المثبّت فقط");
    return;
  }
  syncNativeWidgetSummary(true);
  try {
    const res = await plug.requestPin({ widgetType });
    if (res && res.supported && res.requested) {
      hapticTap("success");
      const names = { compact: "المصغّر (2×1)", medium: "المتوسط (4×2)", large: "التفصيلي (4×3)", glass: "الزجاجي الشفاف" };
      showToast(`📌 ظهرت نافذة تأكيد إضافة الويدجت ${names[widgetType] || ""}`);
      setTimeout(() => refreshWidgetStatus(false), 2500);
    } else {
      showToast("اضغط مطوّلاً على الشاشة الرئيسية ← التطبيقات المصغّرة ← اختر أحد ودجات «ملف المتابعة» الـ 4");
    }
  } catch (e) {
    showToast("اضغط مطوّلاً على الشاشة الرئيسية ← التطبيقات المصغّرة لإضافة الويدجت");
  }
}

function routeFromWidget(route) {
  if (!route) return;
  const r = String(route).trim().toLowerCase();
  const now = Date.now();
  if (r === LAST_WIDGET_ROUTE_VAL && (now - LAST_WIDGET_ROUTE_AT) < 700) return;
  LAST_WIDGET_ROUTE_VAL = r;
  LAST_WIDGET_ROUTE_AT = now;

  const ov = document.getElementById("pinOverlay");
  if (ov && ov.classList.contains("show")) {
    PENDING_WIDGET_ROUTE = r;
    return;
  }
  closeEditorModal();
  if (r === "speed") {
    STATE.selectedDate = getTodayISO();
    switchTab("habits");
    setTimeout(() => openSpeedCheckinModal(), 120);
  } else if (r === "focus") {
    openFocusTimerModal();
  } else if (r === "tasks") {
    STATE.selectedDate = getTodayISO();
    switchTab("tasks");
  } else {
    STATE.selectedDate = getTodayISO();
    switchTab("today");
  }
}

function flushPendingWidgetRoute() {
  if (!PENDING_WIDGET_ROUTE) return false;
  const r = PENDING_WIDGET_ROUTE;
  PENDING_WIDGET_ROUTE = "";
  setTimeout(() => routeFromWidget(r), 140);
  return true;
}

async function checkPendingWidgetRoute() {
  const plug = getWidgetBridgePlugin();
  if (!plug || typeof plug.consumePendingRoute !== "function") return;
  try {
    const res = await plug.consumePendingRoute();
    if (res && res.route) {
      logDiag("WIDGET_TAP", "Route: " + res.route);
      routeFromWidget(res.route);
    }
  } catch (e) {}
}

function setupWidgetListener() {
  if (WIDGET_LISTENER_BOUND) return;
  const plug = getWidgetBridgePlugin();
  if (!plug || typeof plug.addListener !== "function") return;
  WIDGET_LISTENER_BOUND = true;
  try {
    plug.addListener("widgetRoute", (ev) => {
      try {
        if (ev && ev.route) {
          if (typeof plug.consumePendingRoute === "function") {
            plug.consumePendingRoute().catch(() => {});
          }
          logDiag("WIDGET_EVT", "Route: " + ev.route);
          routeFromWidget(ev.route);
        }
      } catch (e) {}
    });
  } catch (e) {
    WIDGET_LISTENER_BOUND = false;
  }
}



// =========================================================================
// 15. V24.0 QUANTUM UI REVOLUTION HELPERS
// =========================================================================
function getDynamicGreeting() {
  const h = new Date().getHours();
  if (h >= 3 && h < 6) return "🌅 وقت الفجر المبارك — ابدأ بقوة";
  if (h >= 6 && h < 12) return "☀️ صباح النشاط والانضباط";
  if (h >= 12 && h < 16) return "🌤️ ظهيرة متوازنة — حافظ على وتيرتك";
  if (h >= 16 && h < 19) return "🌇 مساء الإنجاز والمراجعة";
  if (h >= 19 && h < 23) return "🌙 ليل السكينة وإقرار مهام الغد";
  return "✨ وقت الهدوء والنوم المبكر";
}

function renderV24HeaderExtras() {
  const gEl = document.getElementById("v24GreetText");
  if (gEl) gEl.textContent = getDynamicGreeting();

  const stEl = document.getElementById("v24StreakPill");
  if (stEl) {
    try {
      const A = computeAnalytics(STATE.metricMode, "all");
      stEl.textContent = `🔥 ${A.curStreak} يوم`;
    } catch (e) {}
  }

  const ws = document.getElementById("v24WeekStrip");
  if (!ws) return;
  const todayISO = getTodayISO();
  const sel = STATE.selectedDate || todayISO;
  const target = (DB.settings && DB.settings.officeTarget) || 0.85;
  const capped = STATE.metricMode === "capped";

  const dow = parseISO(sel).getDay(); // 0=Sun..6=Sat
  const diffFromSat = (dow + 1) % 7;
  const satISO = addDaysISO(sel, -diffFromSat);

  let html = "";
  for (let i = 0; i < 7; i++) {
    const ds = addDaysISO(satISO, i);
    const v = getDayHabitsWeighted(ds, capped);
    const dotCls = v === null ? "" : (v >= target ? "hi" : (v >= 0.70 ? "mid" : "lo"));
    const isSel = ds === sel;
    const isTod = ds === todayISO;
    const dName = AR_DAYS[parseISO(ds).getDay()].slice(0, 3);
    const dNum = parseInt(ds.slice(8), 10);
    html += `<button type="button" class="wk-day ${isSel?'selected':''} ${isTod?'today':''}" onclick="setSelectedDate('${ds}')">
      <span class="wk-d-name">${dName}</span>
      <span class="wk-d-num">${dNum}</span>
      <span class="wk-d-dot ${dotCls}"></span>
    </button>`;
  }
  ws.innerHTML = html;
}

window.addEventListener("scroll", () => {
  const fab = document.getElementById("v24TopFab");
  if (fab) fab.classList.toggle("show", window.scrollY > 360);
}, { passive: true });



// =========================================================================
// 16. V25.0 BACKUP INSPECTOR & PRE-RESTORE DIFF PREVIEW ENGINE
// =========================================================================
let PENDING_INSPECT_OBJ = null;

function summarizeBackupObject(obj) {
  const hKeys = Object.keys((obj && obj.habitLogs) || {}).sort();
  const tKeys = Object.keys((obj && obj.taskLogs) || {}).sort();
  const oCnt = Array.isArray(obj && obj.offices) ? obj.offices.length : 0;
  const habCnt = Array.isArray(obj && obj.habits) ? obj.habits.length : 0;
  const rulCnt = Array.isArray(obj && obj.rules) ? obj.rules.length : 0;
  const spCnt = Array.isArray(obj && obj.spending) ? obj.spending.length : 0;
  const fCnt = Array.isArray(obj && obj.focusLogs) ? obj.focusLogs.length : 0;
  const sgCnt = Array.isArray(obj && obj.savingsGoals) ? obj.savingsGoals.length : 0;
  return {
    schema: (obj && obj.schemaVersion) || "—",
    oCnt, habCnt, rulCnt, spCnt, fCnt, sgCnt,
    hCount: hKeys.length,
    tCount: tKeys.length,
    hMin: hKeys[0] || "—",
    hMax: hKeys[hKeys.length - 1] || "—",
    newDaysAdded: hKeys.filter(d => !DB.habitLogs || !DB.habitLogs[d]).length,
    newTaskDaysAdded: tKeys.filter(d => !DB.taskLogs || !DB.taskLogs[d]).length
  };
}

function renderBackupInspectionCard(obj, fileLabel) {
  PENDING_INSPECT_OBJ = obj;
  const s = summarizeBackupObject(obj);
  const curH = Object.keys(DB.habitLogs || {}).length;
  const box = document.getElementById("bkInspectResult");
  if (!box) return;
  box.innerHTML = `
    <div class="bk-preview-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
        <b>📋 تقرير فحص النسخة: ${escHtml(fileLabel || 'ملف JSON')}</b>
        <span class="badge green">سليم ✓</span>
      </div>
      <div class="bk-diff-line"><span>إصدار المخطط (Schema)</span><span class="bidi-ltr"><b>${escHtml(s.schema)}</b></span></div>
      <div class="bk-diff-line"><span>المكاتب / العادات / القواعد</span><b>${s.oCnt} / ${s.habCnt} / ${s.rulCnt}</b></div>
      <div class="bk-diff-line"><span>أيام العادات في الملف</span><b>${s.hCount} يوماً (${escHtml(s.hMin)} ← ${escHtml(s.hMax)})</b></div>
      <div class="bk-diff-line"><span>أيام إضافية غير موجودة حالياً</span><span class="badge blue">+${s.newDaysAdded} يوم عادات • +${s.newTaskDaysAdded} مهام</span></div>
      <div class="bk-diff-line"><span>الإنفاق / التركيز / أهداف الادخار</span><b>${s.spCnt} / ${s.fCnt} / ${s.sgCnt}</b></div>
      <div class="bk-diff-line"><span>مقارنة مع الحالي</span><b>الملف (${s.hCount}ي) مقابل الحالي (${curH}ي)</b></div>
      <div style="display:grid;gap:7px;margin-top:10px;">
        <button class="btn green full" onclick="confirmInspectedMerge()">🔀 دمج ذكي (إضافة الجديد وحفظ أيامك الحالية)</button>
        <button class="btn red full" onclick="confirmInspectedReplace()">📂 استبدال كامل لقاعدة البيانات بالملف</button>
      </div>
    </div>
  `;
}

function confirmInspectedMerge() {
  if (!PENDING_INSPECT_OBJ) return;
  const obj = PENDING_INSPECT_OBJ;
  PENDING_INSPECT_OBJ = null;
  closeEditorModal();
  executeSmartMergeObject(obj);
}

function confirmInspectedReplace() {
  if (!PENDING_INSPECT_OBJ) return;
  const obj = PENDING_INSPECT_OBJ;
  uiConfirm("سيتم استبدال قاعدة البيانات الحالية بالكامل بمحتوى الملف المعاين (يمكنك التراجع فوراً عبر زر التراجع). هل أنت متأكد؟", () => {
    PENDING_INSPECT_OBJ = null;
    try {
      applyImportedJSON(obj);
      hapticTap("success");
      showUndoToast("✓ تمت الاستعادة الكاملة بنجاح بعد المعاينة!");
      render();
    } catch (e) {
      showToast("⚠ تعذّر تطبيق الملف: " + (e && e.message ? e.message : "ملف غير صالح"));
    }
  }, { title: "⚠️ تأكيد الاستبدال الكامل", okText: "نعم، استبدل البيانات" });
}

function inspectBackupFileChange(evt) {
  const file = evt.target.files && evt.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (isEncryptedEnvelope(parsed)) {
        openPassphrasePromptModal(
          "🔐 فك تشفير الملف للمعاينة",
          "هذا الملف مشفّر (AES-256). أدخل كلمة المرور لفحص محتواه قبل الدمج أو الاستبدال:",
          parsed.hint || "",
          async (pw) => {
            const dec = await decryptVaultJSON(parsed, pw);
            if (!dec || !Array.isArray(dec.offices) || !Array.isArray(dec.habits) || !dec.habitLogs) {
              throw new Error("invalid");
            }
            openBackupInspectorModal();
            renderBackupInspectionCard(dec, file.name + " (مشفّر)");
          }
        );
        return;
      }
      if (!parsed || !Array.isArray(parsed.offices) || !Array.isArray(parsed.habits) || !parsed.habitLogs) {
        throw new Error("invalid");
      }
      renderBackupInspectionCard(parsed, file.name);
    } catch (err) {
      hapticTap("error");
      showToast("⚠ الملف غير صالح أو تالف");
    }
  };
  reader.readAsText(file);
  evt.target.value = "";
}

function inspectPastedBackupText() {
  const raw = (document.getElementById("bkInspectText") ? document.getElementById("bkInspectText").value : "").trim();
  if (!raw) { showToast("الصق نص JSON أولاً"); return; }
  try {
    const parsed = JSON.parse(raw);
    if (isEncryptedEnvelope(parsed)) {
      openPassphrasePromptModal(
        "🔐 فك تشفير النص للمعاينة",
        "النص مشفّر (AES-256). أدخل كلمة المرور لمعاينته:",
        parsed.hint || "",
        async (pw) => {
          const dec = await decryptVaultJSON(parsed, pw);
          if (!dec || !Array.isArray(dec.offices) || !Array.isArray(dec.habits) || !dec.habitLogs) throw new Error("invalid");
          openBackupInspectorModal();
          renderBackupInspectionCard(dec, "نص مشفّر ملصوق");
        }
      );
      return;
    }
    if (!parsed || !Array.isArray(parsed.offices) || !Array.isArray(parsed.habits) || !parsed.habitLogs) throw new Error("invalid");
    renderBackupInspectionCard(parsed, "نص JSON ملصوق");
  } catch (err) {
    showToast("⚠ نص JSON غير صالح");
  }
}

function openBackupInspectorModal() {
  openEditorModal("🔬 فاحص ومعاينة النسخ الاحتياطية", `
    <div class="small-note" style="margin-bottom:8px;">افحص محتوى ملف أو نص نسخة احتياطية (عادية أو مشفّرة) وقارن أيامه وسجلاته قبل اختيار «دمج ذكي» أو «استبدال كامل».</div>
    <label class="btn blue full" style="cursor:pointer;margin-bottom:9px;">
      📂 اختيار ملف نسخة احتياطية (.json) للفحص
      <input type="file" accept=".json,application/json" style="display:none;" onchange="inspectBackupFileChange(event)">
    </label>
    <div class="field-group">
      <label class="flbl">أو الصق نص JSON هنا لفحصه:</label>
      <textarea id="bkInspectText" style="min-height:86px;direction:ltr;font-size:11px;" placeholder='{"schemaVersion": "1.4", ...}'></textarea>
      <button class="btn sm secondary" style="margin-top:6px;" onclick="inspectPastedBackupText()">🔍 فحص النص الملصوق</button>
    </div>
    <div id="bkInspectResult"></div>
  `);
}



// =========================================================================
// 17. V27.0 END-OF-DAY SUMMARY & QUICK COPY ENGINE
// =========================================================================
function buildTodaySummaryText() {
  const ds = STATE.selectedDate;
  const capped = STATE.metricMode === "capped";
  const hVal = getDayHabitsWeighted(ds, capped);
  const tVal = getDayTasksScore(ds, capped);
  const activeOffices = getActiveOffices();
  const hlog = DB.habitLogs[ds] || {};
  const entered = activeOffices.filter(o => hlog.scores && hlog.scores[o.id] !== undefined).length;
  const focusMin = (DB.focusLogs || []).filter(x => x.date === ds).reduce((s, x) => s + (Number(x.minutes) || 0), 0);
  const maxT = getMaxTasks();
  const tlog = DB.taskLogs[ds] || { tasks: [] };
  const tasksLine = (tlog.tasks || []).slice(0, maxT)
    .filter(t => (t.name || "").trim())
    .map(t => `• ${shortHabitName(t.name)}: ${typeof t.pct === "number" ? Math.round(t.pct * 100) + "%" : "—"}`)
    .join("\n");

  return [
    `📌 ملخص يوم ${getArDay(ds)} (${ds}) — ${PREFS.appTitle || "منظومة المكاتب الـ 11"}`,
    `• العادات المرجّحة: ${fmtPct(hVal, 1)} (${entered}/${activeOffices.length} مكتب)`,
    `• إنجاز المهام: ${fmtPct(tVal, 0)}`,
    `• وقت التركيز: ${focusMin} دقيقة`,
    tasksLine ? `المهام:\n${tasksLine}` : "",
    hlog.note ? `الملاحظة: ${hlog.note}` : ""
  ].filter(Boolean).join("\n");
}

async function copyTodaySummaryText() {
  const txt = buildTodaySummaryText();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(txt);
      showToast("📋 تم نسخ ملخص اليوم للحافظة");
      return;
    }
  } catch (e) {}
  try {
    const ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.focus(); ta.select();
    document.execCommand("copy"); ta.remove();
    showToast("📋 تم نسخ ملخص اليوم للحافظة");
  } catch (e) {
    showToast("⚠ تعذّر نسخ الملخص");
  }
}

function openEndOfDaySummaryModal() {
  const ds = STATE.selectedDate;
  const txt = buildTodaySummaryText();
  const capped = STATE.metricMode === "capped";
  const hScore = getDayHabitsWeighted(ds, capped);
  const tScore = getDayTasksScore(ds, capped);
  const hlog = DB.habitLogs[ds] || { scores: {} };
  const active = getActiveOffices();
  const missingOffices = active.filter(o => !hlog.scores || hlog.scores[o.id] === undefined);
  const lowOffices = active.filter(o => hlog.scores && typeof hlog.scores[o.id] === "number" && hlog.scores[o.id] < (DB.settings.officeTarget || 0.85));
  const fMin = (DB.focusLogs || []).filter(x => x.date === ds).reduce((a, b) => a + (Number(b.minutes) || 0), 0);
  const daySpend = (DB.spending || []).filter(s => s.date === ds && s.decision === "شراء").reduce((a, b) => a + (Number(b.amount) || 0), 0);
  const cur = getCurrency();

  openEditorModal("📋 ملخص ختام اليوم التفاعلي (" + shortDate(ds) + ")", `
    <div class="v41-sum-grid">
      <button type="button" class="v41-sum-tile v41-tap" onclick="closeEditorModal();switchTab('habits')">
        <span class="v41-tap-hint">↖</span>
        <span class="st-l">✅ إنجاز العادات</span>
        <span class="st-v" style="color:${hScore!==null && hScore>=0.85?'var(--green)':'var(--amber)'};">${fmtPct(hScore, 0)}</span>
        <span class="st-s">${active.length - missingOffices.length}/${active.length} مكتب ← افتح</span>
      </button>
      <button type="button" class="v41-sum-tile v41-tap" onclick="closeEditorModal();switchTab('tasks')">
        <span class="v41-tap-hint">↖</span>
        <span class="st-l">🎯 إنجاز المهام</span>
        <span class="st-v" style="color:var(--blue);">${fmtPct(tScore, 0)}</span>
        <span class="st-s">تقييم وترحيل ← افتح</span>
      </button>
      <button type="button" class="v41-sum-tile v41-tap" onclick="openFocusTimerModal()">
        <span class="v41-tap-hint">↖</span>
        <span class="st-l">⏱️ دقائق التركيز</span>
        <span class="st-v">${fMin}د</span>
        <span class="st-s">بدء جلسة جديدة ←</span>
      </button>
      <button type="button" class="v41-sum-tile v41-tap" onclick="closeEditorModal();jumpToAdmin('spending')">
        <span class="v41-tap-hint">↖</span>
        <span class="st-l">💰 إنفاق اليوم</span>
        <span class="st-v">${daySpend.toFixed(0)} ${escHtml(cur)}</span>
        <span class="st-s">بيت المال ← افتح</span>
      </button>
    </div>

    ${missingOffices.length ? `
      <div class="small-note" style="font-weight:800;color:var(--amber);margin-bottom:5px;">⏳ مكاتب لم تُسجَّل بعد (اضغط لأي مكتب للتسجيل الفوري):</div>
      <div class="v41-link-bar">
        ${missingOffices.map(o => `<button type="button" class="v41-pill-btn" onclick="openOfficeQuickPopup3D('${o.id}')">${escHtml(o.icon||'📌')} ${escHtml(o.name)} ↖</button>`).join("")}
      </div>
    ` : `<div class="shield-box" style="background:var(--green-bg);border-color:var(--green);color:var(--green);font-weight:800;">🌟 أتممت تسجيل جميع المكاتب النشطة لهذا اليوم!</div>`}

    ${lowOffices.length ? `
      <div class="small-note" style="font-weight:800;color:var(--red);margin-bottom:5px;">🔧 مكاتب دون الهدف اليوم:</div>
      <div class="v41-link-bar">
        ${lowOffices.map(o => `<button type="button" class="v41-pill-btn" onclick="openOfficeQuickPopup3D('${o.id}')">${escHtml(o.icon||'📌')} ${escHtml(o.name)} (${fmtPct(hlog.scores[o.id],0)}) ↖</button>`).join("")}
      </div>
    ` : ""}

    <details style="margin:8px 0 10px;">
      <summary style="cursor:pointer;font-size:12px;font-weight:800;color:var(--primary);padding:6px 0;">📄 عرض النص الكامل الجاهز للنسخ</summary>
      <div class="report-pre" style="margin-top:6px;">${escHtml(txt)}</div>
    </details>

    <div class="row-flex" style="margin-bottom:7px;">
      <button class="btn green" onclick="copyTodaySummaryText()">📋 نسخ الملخص</button>
      <button class="btn blue" onclick="closeEditorModal();rolloverIncompleteTasks()">↪️ ترحيل غير المكتمل</button>
    </div>
    <div class="row-flex">
      <button class="btn secondary sm" onclick="openPrintableReportModal()">🖨️ تقرير A4 PDF</button>
      <button class="btn secondary sm" onclick="openAchievementCardModal()">🖼️ بطاقة PNG</button>
    </div>
  `);
}



// =========================================================================
// 18. V28.0 APPLIED ENGINE ACTIONS (CORE HABITS & REMAINING TASKS)
// =========================================================================
function completeAllCoreHabitsForDay() {
  const ds = STATE.selectedDate;
  const log = ensureHabitLog(ds);
  const coreHabits = DB.habits.filter(h => h.tier === "أساسي");
  if (!coreHabits.length) {
    showToast("لا توجد عادات مصنّفة كـ «أساسي»");
    return;
  }
  captureUndoSnapshot("إتمام العادات الأساسية ليوم " + ds);
  coreHabits.forEach(h => {
    log.checked[h.id] = 1;
  });
  const touchedOffices = new Set(coreHabits.map(h => h.officeId));
  touchedOffices.forEach(oid => {
    const oHabits = DB.habits.filter(x => x.officeId === oid);
    let sum = 0;
    oHabits.forEach(x => {
      const v = log.checked[x.id];
      if (typeof v === "number") sum += (x.weight || 0) * v;
    });
    log.scores[oid] = Math.round(sum * 1000) / 1000;
  });
  saveDB();
  hapticTap("success");
  showUndoToast(`★ تم إتمام ${coreHabits.length} عادة أساسية لليوم`);
  render();
}

function completeRemainingTasksForDay() {
  const ds = STATE.selectedDate;
  const maxT = getMaxTasks();
  const tlog = ensureTaskLog(ds);
  let updated = 0;
  (tlog.tasks || []).slice(0, maxT).forEach(t => {
    if ((t.name || "").trim() && (t.pct === null || t.pct === undefined || t.pct < 1)) {
      t.pct = 1;
      updated++;
    }
  });
  if (!updated) {
    showToast("✓ جميع المهام المخططة مكتملة بالفعل");
    return;
  }
  saveDB();
  hapticTap("success");
  showToast(`✓ تم تحديث ${updated} مهمة إلى 100%`);
  render();
}



// =========================================================================
// 19. V28.1 INDEXEDDB MIRROR & RECOVERY LAYER (NON-INTRUSIVE)
// =========================================================================
const IDB_NAME = "jamal_11offices_idb";
const IDB_STORE = "kv";
const IDB_META_KEY = "__v39_idb_meta";
let _IDB_CONN_PROMISE = null;
const IDB_ENGINE_STATE = { ready: false, mode: "init", bytes: 0, updatedAt: 0, lastError: "" };

function openOfficesIDB() {
  if (_IDB_CONN_PROMISE) return _IDB_CONN_PROMISE;
  _IDB_CONN_PROMISE = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      IDB_ENGINE_STATE.mode = "unsupported";
      reject(new Error("NO_IDB"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => { _IDB_CONN_PROMISE = null; };
      db.onversionchange = () => { try { db.close(); } catch (e) {} _IDB_CONN_PROMISE = null; };
      IDB_ENGINE_STATE.ready = true;
      resolve(db);
    };
    req.onerror = () => {
      _IDB_CONN_PROMISE = null;
      IDB_ENGINE_STATE.lastError = String(req.error || "IDB_OPEN_ERR");
      reject(req.error || new Error("IDB_OPEN_ERR"));
    };
  });
  return _IDB_CONN_PROMISE;
}

async function idbGetKey(key) {
  const db = await openOfficesIDB();
  return new Promise((resolve) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const r = tx.objectStore(IDB_STORE).get(key);
    r.onsuccess = () => resolve(r.result !== undefined ? r.result : null);
    r.onerror = () => resolve(null);
  });
}

async function mirrorToOfficesIDB(key, valStr) {
  try {
    const db = await openOfficesIDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(valStr, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch (e) {
    IDB_ENGINE_STATE.lastError = String(e && e.message ? e.message : e);
    return false;
  }
}

async function persistPrimaryIDB(dbJson, updatedAt, warnIfFailed = false) {
  const byteLen = typeof Blob !== "undefined" ? new Blob([dbJson]).size : dbJson.length;
  const meta = JSON.stringify({ updatedAt: updatedAt || Date.now(), bytes: byteLen, ver: APP_VERSION });
  try {
    const db = await openOfficesIDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const st = tx.objectStore(IDB_STORE);
      st.put(dbJson, STORAGE_KEY);
      st.put(meta, IDB_META_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    IDB_ENGINE_STATE.ready = true;
    IDB_ENGINE_STATE.mode = warnIfFailed ? "idb_only" : "primary_synced";
    IDB_ENGINE_STATE.bytes = byteLen;
    IDB_ENGINE_STATE.updatedAt = updatedAt || Date.now();
    IDB_ENGINE_STATE.lastError = "";
    return true;
  } catch (e) {
    IDB_ENGINE_STATE.lastError = String(e && e.message ? e.message : e);
    if (warnIfFailed) showToast("⚠ تعذّر الحفظ المحلي — استخدم النسخ الاحتياطي JSON");
    return false;
  }
}

async function bootstrapPrimaryIDB() {
  try {
    const [savedDbStr, savedPrefsStr, savedMetaStr] = await Promise.all([
      idbGetKey(STORAGE_KEY),
      idbGetKey(PREFS_KEY),
      idbGetKey(IDB_META_KEY)
    ]);
    const localDbStr = localStorage.getItem(STORAGE_KEY);
    const idbMeta = savedMetaStr ? JSON.parse(savedMetaStr) : null;
    const idbTs = (idbMeta && Number(idbMeta.updatedAt)) || 0;
    const localTs = Number(PREFS.localUpdatedAt || 0);

    // Hydrate from IndexedDB if localStorage is missing OR IndexedDB holds a newer commit
    if (savedDbStr && (!localDbStr || idbTs > localTs)) {
      const parsed = JSON.parse(savedDbStr);
      if (parsed && Array.isArray(parsed.offices) && Array.isArray(parsed.habits)) {
        DB = hydrateDB(parsed);
        DB_REV++;
        ANALYTICS_CACHE.clear();
        try { localStorage.setItem(STORAGE_KEY, savedDbStr); } catch (e2) {}
        if (savedPrefsStr) {
          try {
            PREFS = { ...PREFS, ...JSON.parse(savedPrefsStr) };
            localStorage.setItem(PREFS_KEY, savedPrefsStr);
          } catch (e3) {}
        }
        IDB_ENGINE_STATE.mode = "primary_synced";
        IDB_ENGINE_STATE.bytes = (idbMeta && idbMeta.bytes) || savedDbStr.length;
        IDB_ENGINE_STATE.updatedAt = idbTs || Date.now();
        applyPrefs();
        syncTopbar();
        render();
        logDiag("IDB", localDbStr ? "Hydrated newer state from IndexedDB primary store" : "Recovered DB & PREFS from IndexedDB primary store");
        if (!localDbStr) showToast("✓ تمت استعادة بياناتك تلقائياً من IndexedDB");
        return;
      }
    }
    // Otherwise migrate/sync current live DB into IndexedDB immediately
    const liveDbStr = localDbStr || JSON.stringify(DB);
    const livePrefsStr = localStorage.getItem(PREFS_KEY) || JSON.stringify(PREFS);
    await persistPrimaryIDB(liveDbStr, localTs || Date.now(), false);
    await mirrorToOfficesIDB(PREFS_KEY, livePrefsStr);
  } catch (e) {
    IDB_ENGINE_STATE.lastError = String(e && e.message ? e.message : e);
  }
}

(function hookIDBPrimaryEngine() {
  bootstrapPrimaryIDB();
})();


// =========================================================================
// 20. V28.2 RENDER FOCUS PRESERVATION & FRAME-SAFE RENDERING
// =========================================================================
let _RENDER_RAF_ID = null;

function renderKeepFocus(inputId) {
  const activeEl = document.activeElement;
  const targetId = inputId || (activeEl && activeEl.id ? activeEl.id : "");
  const selStart = activeEl && typeof activeEl.selectionStart === "number" ? activeEl.selectionStart : null;
  const selEnd = activeEl && typeof activeEl.selectionEnd === "number" ? activeEl.selectionEnd : null;
  render();
  if (targetId) {
    const nextEl = document.getElementById(targetId);
    if (nextEl && typeof nextEl.focus === "function") {
      try {
        nextEl.focus({ preventScroll: true });
        if (selStart !== null && selEnd !== null && typeof nextEl.setSelectionRange === "function") {
          nextEl.setSelectionRange(selStart, selEnd);
        }
      } catch (e) {
        try { nextEl.focus(); } catch (e2) {}
      }
    }
  }
}

function scheduleRenderFrame() {
  if (typeof requestAnimationFrame === "undefined") { render(); return; }
  if (_RENDER_RAF_ID !== null) cancelAnimationFrame(_RENDER_RAF_ID);
  _RENDER_RAF_ID = requestAnimationFrame(() => {
    _RENDER_RAF_ID = null;
    render();
  });
}



// =========================================================================
// 21. V28.3 RESTORE SAFETY SNAPSHOT & SYNC GUARD LAYER
// =========================================================================
const SAFETY_RESTORE_KEY = "jamal_11offices_v12_pre_restore_safety";

function capturePreRestoreSafetySnapshot(reasonLabel) {
  try {
    const snapObj = {
      savedAt: Date.now(),
      reason: reasonLabel || "قبل الاستعادة",
      dbRaw: localStorage.getItem(STORAGE_KEY) || JSON.stringify(DB),
      prefsRaw: localStorage.getItem(PREFS_KEY) || JSON.stringify(PREFS)
    };
    const rawStr = JSON.stringify(snapObj);
    localStorage.setItem(SAFETY_RESTORE_KEY, rawStr);
    if (typeof mirrorToOfficesIDB === "function") {
      mirrorToOfficesIDB(SAFETY_RESTORE_KEY, rawStr);
    }
    logDiag("SAFETY", "Captured pre-restore snapshot: " + (reasonLabel || ""));
    return true;
  } catch (e) {
    return false;
  }
}

function rollbackFromPreRestoreSafety() {
  try {
    const rawStr = localStorage.getItem(SAFETY_RESTORE_KEY);
    if (!rawStr) { showToast("لا توجد لقطة أمان محفوظة قبل الاستعادة"); return false; }
    const snapObj = JSON.parse(rawStr);
    if (!snapObj || !snapObj.dbRaw) { showToast("لقطة الأمان غير صالحة"); return false; }
    localStorage.setItem(STORAGE_KEY, snapObj.dbRaw);
    DB = hydrateDB(JSON.parse(snapObj.dbRaw));
    if (snapObj.prefsRaw) {
      localStorage.setItem(PREFS_KEY, snapObj.prefsRaw);
      PREFS = { ...PREFS, ...JSON.parse(snapObj.prefsRaw) };
    }
    if (typeof mirrorToOfficesIDB === "function") {
      mirrorToOfficesIDB(STORAGE_KEY, snapObj.dbRaw);
      if (snapObj.prefsRaw) mirrorToOfficesIDB(PREFS_KEY, snapObj.prefsRaw);
    }
    applyPrefs();
    render();
    logDiag("SAFETY", "Rolled back from pre-restore snapshot");
    showToast("↩️ تمت استعادة النسخة السابقة قبل الاستبدال بنجاح");
    return true;
  } catch (e) {
    showToast("⚠ تعذّر التراجع إلى لقطة الأمان");
    return false;
  }
}

function guardedApplyImportedJSON(obj, sourceLabel) {
  capturePreRestoreSafetySnapshot(sourceLabel || "استيراد بيانات");
  applyImportedJSON(obj);
  saveDB();
  if (typeof mirrorToOfficesIDB === "function") {
    try { mirrorToOfficesIDB(STORAGE_KEY, localStorage.getItem(STORAGE_KEY) || ""); } catch (e) {}
  }
  showUndoToast("✓ تم الاستبدال مع حفظ لقطة أمان قبل التغيير");
  render();
}



// =========================================================================
// 22. V28.4 SAFE HELPER & RUNTIME INTEGRITY CHECK
// =========================================================================
function safeById(id) {
  return document.getElementById(id) || null;
}

function getRuntimeHealthSummary() {
  return {
    version: APP_VERSION,
    officesCount: Array.isArray(DB.offices) ? DB.offices.length : 0,
    habitsCount: Array.isArray(DB.habits) ? DB.habits.length : 0,
    habitDays: DB.habitLogs ? Object.keys(DB.habitLogs).length : 0,
    taskDays: DB.taskLogs ? Object.keys(DB.taskLogs).length : 0
  };
}



// =========================================================================
// 23. V28.5 GUARDED RENDER WRAPPER
// =========================================================================
function safeRender() {
  try {
    render();
  } catch (err) {
    const msg = String((err && err.message) || err || "Render error");
    if (typeof logDiag === "function") logDiag("ERR", "safeRender: " + msg);
    const b = safeById("globalErrBanner");
    const m = safeById("globalErrMsg");
    if (b && m) { m.textContent = msg; b.classList.add("show"); }
  }
}



// =========================================================================
// 24. V28.6 SAFE STORAGE READ/WRITE HELPERS
// =========================================================================
function safeStorageGet(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? v : fallback;
  } catch (e) {
    return fallback;
  }
}

function safeStorageSet(key, val) {
  try {
    localStorage.setItem(key, String(val));
    return true;
  } catch (e) {
    return false;
  }
}



// =========================================================================
// 25. V28.7 SAFE JSON PARSER & ISO DATE VALIDATOR
// =========================================================================
function safeJsonParse(rawStr, fallback = null) {
  if (typeof rawStr !== "string" || !rawStr.trim()) return fallback;
  try {
    return JSON.parse(rawStr);
  } catch (e) {
    return fallback;
  }
}

function isValidDateISO(ds) {
  if (typeof ds !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(ds)) return false;
  const [y, m, d] = ds.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}



// =========================================================================
// 26. V28.8 DEEP LINK & HASH / QUERY ROUTE ENGINE
// =========================================================================
const VALID_TABS = ["today", "habits", "tasks", "dashboard", "rules"];

function parseRouteParams() {
  const params = new URLSearchParams();
  const h = String(window.location.hash || "").replace(/^#/, "");
  if (h) {
    if (h.includes("=")) {
      new URLSearchParams(h).forEach((v, k) => params.set(k, v));
    } else if (VALID_TABS.includes(h.trim())) {
      params.set("tab", h.trim());
    }
  }
  if (window.location.search) {
    new URLSearchParams(window.location.search).forEach((v, k) => {
      if (!params.has(k)) params.set(k, v);
    });
  }
  return params;
}

function applyDeepLinkRoute(shouldRender = true) {
  const p = parseRouteParams();
  let changed = false;
  const tab = (p.get("tab") || "").trim();
  if (tab && VALID_TABS.includes(tab)) {
    STATE.tab = tab;
    changed = true;
  }
  const ds = (p.get("date") || "").trim();
  if (ds && isValidDateISO(ds)) {
    STATE.selectedDate = ds;
    changed = true;
  }
  const oid = (p.get("office") || "").trim();
  if (oid && Array.isArray(DB.offices) && DB.offices.some(o => o.id === oid)) {
    STATE.openOfficeId = oid;
    if (!tab) STATE.tab = "habits";
    changed = true;
  }
  const dsub = (p.get("dash") || "").trim();
  if (dsub) {
    STATE.dashSubTab = dsub;
    changed = true;
  }
  if (changed) {
    syncTopbar();
    if (shouldRender) safeRender();
  }
  return changed;
}

function buildDeepLinkURL(extra = {}) {
  const p = new URLSearchParams();
  p.set("tab", extra.tab || STATE.tab || "today");
  if (extra.date || STATE.selectedDate) p.set("date", extra.date || STATE.selectedDate);
  if (extra.office || STATE.openOfficeId) p.set("office", extra.office || STATE.openOfficeId);
  const base = String(window.location.href || "").split("#")[0];
  return `${base}#${p.toString()}`;
}

window.addEventListener("hashchange", () => {
  applyDeepLinkRoute(true);
});



// =========================================================================
// 27. V29.0 UNIFIED MODAL CONFIRM, SWIPE TABS & A11Y ENHANCEMENTS
// =========================================================================
function uiConfirm(message, onConfirm, opts = {}) {
  const title = opts.title || "⚠️ تأكيد الإجراء";
  const okText = opts.okText || "نعم، تأكيد";
  const cancelText = opts.cancelText || "إلغاء";
  const danger = opts.danger !== false;
  window._v29PendingConfirm = onConfirm;
  window._v29PendingCancel = opts.onCancel || null;
  openEditorModal(title, `
    <div class="ui-confirm-box">
      <div class="ui-confirm-msg" style="white-space:pre-line;">${escHtml(message)}</div>
      <div class="row-flex">
        <button type="button" class="btn ${danger ? 'red' : 'green'}" id="v29ConfirmOkBtn">${escHtml(okText)}</button>
        <button type="button" class="btn secondary" id="v29ConfirmCancelBtn">${escHtml(cancelText)}</button>
      </div>
    </div>
  `);
  const okBtn = safeById("v29ConfirmOkBtn");
  const cancelBtn = safeById("v29ConfirmCancelBtn");
  if (okBtn) {
    okBtn.onclick = () => {
      const fn = window._v29PendingConfirm;
      window._v29PendingConfirm = null;
      window._v29PendingCancel = null;
      closeEditorModal();
      if (typeof fn === "function") fn();
    };
  }
  if (cancelBtn) {
    cancelBtn.onclick = () => {
      const cfn = window._v29PendingCancel;
      window._v29PendingConfirm = null;
      window._v29PendingCancel = null;
      closeEditorModal();
      if (typeof cfn === "function") cfn();
    };
  }
}

function uiConfirmAsync(message, opts = {}) {
  return new Promise((resolve) => {
    uiConfirm(message, () => resolve(true), { ...opts, onCancel: () => resolve(false) });
  });
}

(function setupV29A11yAria() {
  document.querySelectorAll(".nav-item").forEach(btn => {
    if (!btn.getAttribute("aria-label")) {
      const lbl = (btn.textContent || "").trim();
      if (lbl) btn.setAttribute("aria-label", lbl);
    }
  });
})();



// =========================================================================
// 28. V29.1 ROUTE HASH SYNC & SAFE NAVIGATION WRAPPER
// =========================================================================
function syncRouteHash(replace = true) {
  try {
    const p = new URLSearchParams();
    p.set("tab", STATE.tab || "today");
    if (STATE.selectedDate) p.set("date", STATE.selectedDate);
    if (STATE.openOfficeId) p.set("office", STATE.openOfficeId);
    const nextHash = "#" + p.toString();
    if (window.location.hash !== nextHash) {
      if (replace && window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState(null, "", nextHash);
      } else {
        window.location.hash = nextHash;
      }
    }
  } catch (e) {}
}



// =========================================================================
// 29. V29.2 ESCAPE KEY MODAL DISMISS & DEEP-LINK CLIPBOARD HELPER
// =========================================================================
function copyCurrentDeepLink() {
  const link = buildDeepLinkURL();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(() => {
        showToast("🔗 تم نسخ رابط الحالة الحالية");
      }).catch(() => {
        showToast("🔗 الرابط: " + link);
      });
      return;
    }
  } catch (e) {}
  showToast("🔗 الرابط: " + link);
}

document.addEventListener("keydown", (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && String(ev.key || "").toLowerCase() === "k") {
    ev.preventDefault();
    openGlobalSearchModal();
    return;
  }
  const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
  if (ev.key === "/" && tag !== "input" && tag !== "textarea" && tag !== "select") {
    ev.preventDefault();
    openGlobalSearchModal();
    return;
  }
  if (ev.key === "Escape") {
    const ed = safeById("editorModal");
    const pk = safeById("pickerModal");
    if (ed && ed.classList.contains("show")) {
      window._v29PendingConfirm = null;
      closeEditorModal();
    } else if (pk && pk.classList.contains("show")) {
      closePicker();
    }
  }
});



// =========================================================================
// 30. V29.3 SAFE RENDER & QUICK DEEP-LINK NAVIGATION HELPERS
// =========================================================================
function jumpToRoute(opts = {}) {
  if (opts.tab && VALID_TABS.includes(opts.tab)) {
    STATE.tab = opts.tab;
  }
  if (opts.date && isValidDateISO(opts.date)) {
    STATE.selectedDate = opts.date;
  }
  if (opts.office !== undefined) {
    STATE.openOfficeId = opts.office || null;
  }
  syncTopbar();
  safeRender();
  window.scrollTo({ top: 0, behavior: "instant" });
}



// =========================================================================
// 31. V29.4 QUICK DATE PRESETS & STATE INTEGRITY GUARD
// =========================================================================
function jumpToRelativeDay(offsetDays) {
  const base = getTodayISO();
  const target = addDaysISO(base, Number(offsetDays) || 0);
  setSelectedDate(target);
}

function ensureStateValid() {
  if (!STATE.tab || !VALID_TABS.includes(STATE.tab)) STATE.tab = "today";
  if (!STATE.selectedDate || !isValidDateISO(STATE.selectedDate)) STATE.selectedDate = getTodayISO();
}



// =========================================================================
// 32. V29.5 SAFE STORAGE READINESS & VERSION READOUT HELPER
// =========================================================================
function isStorageAvailable() {
  try {
    const k = "__off11_st_probe__";
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return true;
  } catch (e) {
    return false;
  }
}

function getVersionSummary() {
  return `${APP_VERSION} (${APP_VERSION_NAME}) — ${APP_BUILD_DATE}`;
}



// =========================================================================
// 33. V29.6 MODAL FOCUS HELPER & CLEAN STATE RESET
// =========================================================================
function focusModalInput(id) {
  setTimeout(() => {
    const el = safeById(id);
    if (el && typeof el.focus === "function") el.focus();
  }, 50);
}

function resetTransientUIState() {
  window._v29PendingConfirm = null;
  STATE.pickerSlotIdx = null;
}



// =========================================================================
// 34. V29.7 DAY COMPLETION SUMMARY HELPER
// =========================================================================
function getDayCompletionSummary(ds) {
  const targetDate = ds || STATE.selectedDate || getTodayISO();
  const active = getActiveOffices();
  const hlog = DB.habitLogs && DB.habitLogs[targetDate];
  const loggedOffices = hlog && hlog.scores
    ? active.filter(o => hlog.scores[o.id] !== undefined).length
    : 0;
  return {
    date: targetDate,
    loggedOffices,
    totalOffices: active.length
  };
}



// =========================================================================
// 35. V29.8 SAFE PREFS PATCH HELPER
// =========================================================================
function patchPrefs(patchObj) {
  if (!patchObj || typeof patchObj !== "object") return false;
  Object.assign(PREFS, patchObj);
  savePrefs();
  return true;
}



// =========================================================================
// 36. V29.9 RECORDED DAY CHECK HELPER
// =========================================================================
function hasRecordedHabitsOnDate(ds) {
  const key = ds || STATE.selectedDate || getTodayISO();
  const log = DB.habitLogs && DB.habitLogs[key];
  return !!(log && log.scores && Object.keys(log.scores).length > 0);
}



// =========================================================================
// 37. V30.0 ICONS, SHAPES, TYPOGRAPHY, ARROWS & DEEP LINK HUB
// =========================================================================
const V30_ROUTE_MAP = {
  "today": { tab: "today", label: "اليوم", icon: "🧭" },
  "habits": { tab: "habits", label: "العادات", icon: "✅" },
  "tasks": { tab: "tasks", label: "المهام", icon: "🎯" },
  "dashboard": { tab: "dashboard", label: "القيادة", icon: "📊" },
  "rules": { tab: "rules", subTab: "offices", label: "المكاتب", icon: "🏛️" },
  "spending": { tab: "rules", subTab: "spending", label: "الإنفاق الذكي", icon: "💰" },
  "cloud": { tab: "rules", subTab: "cloud", label: "المزامنة السحابية", icon: "☁️" },
  "appearance": { tab: "rules", subTab: "appearance", label: "المظهر والأيقونات", icon: "🎨" },
  "settings": { tab: "rules", subTab: "settings", label: "الإعدادات", icon: "⚙️" }
};

function navigateDeepLink(routeKey, opts = {}) {
  const r = V30_ROUTE_MAP[routeKey];
  if (!r) return false;
  if (opts.date) STATE.selectedDate = opts.date;
  if (opts.officeId) STATE.openOfficeId = opts.officeId;
  STATE.tab = r.tab;
  if (r.subTab) STATE.rulesSubTab = r.subTab;
  if (typeof syncTopbar === "function") syncTopbar();
  if (typeof render === "function") render();
  window.scrollTo({ top: 0, behavior: "instant" });
  return true;
}

function renderDeepLinkChip(routeKey, customText, opts = {}) {
  const r = V30_ROUTE_MAP[routeKey] || { label: routeKey, icon: "🔗" };
  const safeKey = escHtml(routeKey);
  const safeDate = escHtml(opts.date || "");
  const safeOff = escHtml(opts.officeId || "");
  const lbl = escHtml(customText || r.label);
  return `<button type="button" class="v30-link-chip" onclick="navigateDeepLink('${safeKey}',{date:'${safeDate}',officeId:'${safeOff}'})"><span>${r.icon}</span><span>${lbl}</span><span class="v30-arw fwd" aria-hidden="true"></span></button>`;
}







// =========================================================================
// 40. V30.5 MODAL GLASS POLISH, SCROLL PROGRESS & 3D ICON ENHANCER
// =========================================================================
function splitModalTitleIcon(rawTitle) {
  const txt = String(rawTitle || "تعديل").trim();
  const match = txt.match(/^([\p{Emoji_Presentation}\p{Extended_Pictographic}]+(?:️)?)\s*(.*)$/u);
  if (match) {
    return { icon: match[1], label: (match[2] || txt).trim() };
  }
  return { icon: "✦", label: txt };
}

function attachModalScrollTracker(sheet) {
  if (!sheet) return;
  let bar = sheet.querySelector(".v30-modal-scroll-track");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "v30-modal-scroll-track";
    bar.innerHTML = `<div class="v30-modal-scroll-fill"></div>`;
    const handle = sheet.querySelector(".sheet-handle-zone");
    if (handle && handle.nextSibling) {
      sheet.insertBefore(bar, handle.nextSibling);
    } else {
      sheet.prepend(bar);
    }
  }
  const fill = bar.querySelector(".v30-modal-scroll-fill");
  const updateFill = () => {
    const maxScroll = Math.max(1, sheet.scrollHeight - sheet.clientHeight);
    const pct = Math.max(0, Math.min(100, (sheet.scrollTop / maxScroll) * 100));
    if (fill) fill.style.width = (maxScroll <= 2 ? 100 : pct).toFixed(1) + "%";
  };
  sheet.onscroll = updateFill;
  setTimeout(updateFill, 60);
}



// =========================================================================
// 26. V40.0 PERSONAL BEHAVIORAL INTELLIGENCE, TIME MODES, USAGE AUDIT & A4 PDF
// =========================================================================
const USAGE_TELEMETRY_KEY = "jamal_11offices_v40_usage";
const USAGE_LABELS_V40 = {
  "tab:today": "🧭 شاشة اليوم",
  "tab:habits": "✅ ورقة العادات",
  "tab:tasks": "🎯 المهام اليومية",
  "tab:dashboard": "📊 لوحة القيادة",
  "tab:rules": "⚙️ الإدارة والنظام",
  "dash:timeline": "📈 القيادة ← المسار الزمني",
  "dash:cause": "🧠 القيادة ← السبب والنتيجة",
  "dash:offices": "🏛️ القيادة ← تطور المكاتب",
  "dash:balance": "⚖️ القيادة ← التوازن والسنة",
  "dash:finance": "💰 القيادة ← المال والتركيز",
  "dash:tasks": "🎯 القيادة ← المهام والمحاكي",
  "dash:all": "📋 القيادة ← عرض الكل",
  "tool:speed_checkin": "⚡ التسجيل السريع 30ث",
  "tool:focus_timer": "⏱️ مؤقت التركيز",
  "tool:backlog": "📥 صندوق وارد المهام",
  "tool:search": "🔍 البحث الشامل",
  "tool:weekly_archive": "📜 أرشيف المراجعة الأسبوعية",
  "tool:exec_report": "📄 الملخص النصي الجاهز",
  "tool:print_pdf": "🖨️ التقرير الشهري/السنوي PDF",
  "tool:time_fajr": "🌅 وضع الفجر السريع",
  "tool:time_evening": "🌙 وضع المساء السريع"
};

function loadUsageStoreV40() {
  try {
    const raw = localStorage.getItem(USAGE_TELEMETRY_KEY);
    if (raw) {
      const obj = JSON.parse(raw);
      if (obj && typeof obj === "object" && obj.daily) return obj;
    }
  } catch (e) {}
  return { firstDate: getTodayISO(), daily: {} };
}

function recordLocalUsage(key) {
  if (!key) return;
  try {
    const store = loadUsageStoreV40();
    const today = getTodayISO();
    if (!store.firstDate) store.firstDate = today;
    if (!store.daily[today]) store.daily[today] = {};
    store.daily[today][key] = (store.daily[today][key] || 0) + 1;
    // Prune days older than 30 days
    const cutoff = addDaysISO(today, -30);
    Object.keys(store.daily).forEach(d => {
      if (d < cutoff) delete store.daily[d];
    });
    localStorage.setItem(USAGE_TELEMETRY_KEY, JSON.stringify(store));
  } catch (e) {}
}

function getUsageSummary30d() {
  const store = loadUsageStoreV40();
  const today = getTodayISO();
  const cutoff = addDaysISO(today, -30);
  const totals = {};
  let activeDays = 0;
  let grandTotal = 0;
  Object.keys(store.daily || {}).forEach(d => {
    if (d < cutoff) return;
    activeDays++;
    const dayObj = store.daily[d] || {};
    Object.entries(dayObj).forEach(([k, v]) => {
      const n = Number(v) || 0;
      totals[k] = (totals[k] || 0) + n;
      grandTotal += n;
    });
  });
  const allKeys = Object.keys(USAGE_LABELS_V40);
  const rows = allKeys.map(k => ({
    key: k,
    label: USAGE_LABELS_V40[k],
    count: totals[k] || 0
  })).sort((a, b) => b.count - a.count);
  return {
    firstDate: store.firstDate || today,
    activeDays,
    grandTotal,
    used: rows.filter(r => r.count > 0),
    unused: rows.filter(r => r.count === 0)
  };
}

function selectDashSubTab(k) {
  STATE.dashSubTab = k;
  recordLocalUsage("dash:" + k);
  render();
}

function toggleHiddenDashTab(dashKey) {
  if (!Array.isArray(PREFS.hiddenDashTabs)) PREFS.hiddenDashTabs = [];
  const idx = PREFS.hiddenDashTabs.indexOf(dashKey);
  if (idx === -1) PREFS.hiddenDashTabs.push(dashKey);
  else PREFS.hiddenDashTabs.splice(idx, 1);
  if (STATE.dashSubTab === dashKey && PREFS.hiddenDashTabs.includes(dashKey)) {
    STATE.dashSubTab = "timeline";
  }
  savePrefs();
  openUsageAuditModal();
  render();
}

function resetUsageCounterV40() {
  uiConfirm("تصفير عدّاد الاستخدام المحلي للـ 30 يوماً؟ (لن تتأثر أي بيانات عادات أو مهام)", () => {
    try { localStorage.removeItem(USAGE_TELEMETRY_KEY); } catch (e) {}
    showToast("↺ تم تصفير عدّاد الاستخدام المحلي");
    openUsageAuditModal();
  }, { title: "↺ تصفير عدّاد الاستخدام", okText: "تصفير" });
}

function openUsageAuditModal() {
  const S = getUsageSummary30d();
  const maxCnt = S.used.length ? Math.max(1, S.used[0].count) : 1;
  const hiddenDash = Array.isArray(PREFS.hiddenDashTabs) ? PREFS.hiddenDashTabs : [];
  const prunableDash = [
    ["timeline", "📈 المسار الزمني"],
    ["cause", "🧠 السبب والنتيجة"],
    ["offices", "🏛️ تطور المكاتب"],
    ["balance", "⚖️ التوازن والسنة"],
    ["finance", "💰 المال والتركيز"],
    ["tasks", "🎯 المهام والمحاكي"]
  ];

  openEditorModal("📊 تدقيق الاستخدام المحلي (30 يوماً)", `
    <div class="kpi-grid" style="margin-bottom:10px;">
      <div class="kpi-box">
        <span class="kpi-lbl">إجمالي التفاعلات المسجّلة</span>
        <span class="kpi-val">${S.grandTotal}</span>
        <span class="kpi-sub">منذ ${escHtml(S.firstDate)} (${S.activeDays} يوم نشط)</span>
      </div>
      <div class="kpi-box">
        <span class="kpi-lbl">أدوات مستخدمة / مهملة</span>
        <span class="kpi-val">${S.used.length} / ${S.unused.length}</span>
        <span class="kpi-sub">محلي 100% على هاتفك</span>
      </div>
    </div>

    <div class="small-note" style="font-weight:800;color:var(--primary);margin-bottom:6px;">🔥 الأكثر استخداماً (قاعدة 80/20):</div>
    ${S.used.length ? S.used.slice(0, 10).map(r => `
      <div style="margin-bottom:7px;">
        <div style="display:flex;justify-content:space-between;font-size:12px;">
          <b>${escHtml(r.label)}</b>
          <span class="badge green">${r.count} مرة</span>
        </div>
        <div class="v40-usage-bar"><div class="v40-usage-fill" style="width:${Math.max(8, Math.round((r.count/maxCnt)*100))}%"></div></div>
      </div>
    `).join("") : `<div class="small-note" style="margin-bottom:8px;">العدّاد بدأ التسجيل للتو — استخدم التطبيق بشكل طبيعي وستظهر إحصاءاتك هنا تلقائياً.</div>`}

    <div class="divider"></div>
    <div class="small-note" style="font-weight:800;color:var(--amber);margin-bottom:6px;">🧹 لم تُفتح خلال آخر 30 يوماً (${S.unused.length}):</div>
    ${S.unused.length ? `<div class="chips" style="margin-bottom:10px;">
      ${S.unused.map(r => `<span class="badge muted">${escHtml(r.label)}</span>`).join("")}
    </div>` : `<div class="small-note" style="margin-bottom:10px;color:var(--green);">✓ ممتاز! تستخدم جميع الأدوات النشطة.</div>`}

    <div class="divider"></div>
    <div class="small-note" style="font-weight:800;color:var(--primary);margin-bottom:6px;">✂️ تقليم تبويبات لوحة القيادة (إظهار / إخفاء قابل للعكس):</div>
    <div class="chips" style="margin-bottom:12px;">
      ${prunableDash.map(([k, lbl]) => {
        const isHid = hiddenDash.includes(k);
        return `<button type="button" class="chip ${isHid ? '' : 'green active'}" onclick="toggleHiddenDashTab('${k}')">${isHid ? '👁️‍🗨️ مخفي: ' : '✓ ظاهر: '}${lbl}</button>`;
      }).join("")}
    </div>
    <div class="row-flex">
      <button class="btn xs red" onclick="resetUsageCounterV40()">↺ تصفير العدّاد</button>
      <button class="btn xs secondary" onclick="closeEditorModal()">إغلاق</button>
    </div>
  `);
}

// =========================================================================
// A) SMART TIME MODES (وضع الفجر / وضع المساء — 20-SECOND CHECK-IN)
// =========================================================================
function getResolvedTimeWindow() {
  const mode = STATE.timeWindowMode || "auto";
  if (mode === "fajr" || mode === "evening" || mode === "off") return mode;
  const hr = new Date().getHours();
  if (hr >= 3 && hr < 10) return "fajr";
  if (hr >= 19 || hr < 3) return "evening";
  return "off";
}

function setTimeWindowMode(mode) {
  STATE.timeWindowMode = mode;
  if (mode === "fajr") recordLocalUsage("tool:time_fajr");
  else if (mode === "evening") recordLocalUsage("tool:time_evening");
  hapticTap("light");
  render();
}

function getTimeWindowHabits(winKey) {
  const rawIds = winKey === "fajr"
    ? (Array.isArray(PREFS.fajrHabitIds) && PREFS.fajrHabitIds.length ? PREFS.fajrHabitIds : ["H05","H06","H07","H09","H40"])
    : (Array.isArray(PREFS.eveningHabitIds) && PREFS.eveningHabitIds.length ? PREFS.eveningHabitIds : ["H01","H02","H03","H04"]);
  const hMap = {};
  DB.habits.forEach(h => hMap[h.id] = h);
  return rawIds.map(id => hMap[id]).filter(Boolean);
}

function setTimeWindowHabit(officeId, habitId, val) {
  const ds = STATE.selectedDate;
  const log = ensureHabitLog(ds);
  log.checked[habitId] = val;
  const oHabits = DB.habits.filter(h => h.officeId === officeId);
  let sum = 0;
  oHabits.forEach(h => {
    const v = log.checked[h.id];
    if (typeof v === "number") sum += (h.weight || 0) * v;
  });
  log.scores[officeId] = Math.round(sum * 1000) / 1000;
  saveDB();
  hapticTap(val === 0 ? "warning" : "light");
  render();
}

function completeAllTimeWindowHabits(winKey) {
  const list = getTimeWindowHabits(winKey);
  if (!list.length) return;
  const ds = STATE.selectedDate;
  captureUndoSnapshot(winKey === "fajr" ? "إتمام عادات وضع الفجر" : "إتمام عادات وضع المساء");
  const log = ensureHabitLog(ds);
  const touched = new Set();
  list.forEach(h => {
    log.checked[h.id] = 1;
    touched.add(h.officeId);
  });
  touched.forEach(oid => {
    const oHabits = DB.habits.filter(x => x.officeId === oid);
    let sum = 0;
    oHabits.forEach(x => {
      const v = log.checked[x.id];
      if (typeof v === "number") sum += (x.weight || 0) * v;
    });
    log.scores[oid] = Math.round(sum * 1000) / 1000;
  });
  saveDB();
  hapticTap("success");
  showUndoToast(winKey === "fajr" ? "🌅 تم إتمام كل عادات الفجر بنجاح!" : "🌙 تم إتمام كل عادات المساء بنجاح!");
  render();
}

function renderSmartTimeModeCard(ds) {
  const activeWin = getResolvedTimeWindow();
  const modeSel = STATE.timeWindowMode || "auto";
  const defSeason = (DB.lists && DB.lists.seasons && DB.lists.seasons[0]) || "عادي";
  const log = DB.habitLogs[ds] || { scores: {}, checked: {}, note: "", season: defSeason };
  const oMap = {};
  DB.offices.forEach(o => oMap[o.id] = o);

  let body = "";
  if (activeWin === "fajr" || activeWin === "evening") {
    const list = getTimeWindowHabits(activeWin);
    const doneCnt = list.filter(h => log.checked && log.checked[h.id] === 1).length;
    const isFajr = (activeWin === "fajr");
    body = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin:8px 0 7px;flex-wrap:wrap;">
        <span class="small-note" style="font-weight:700;color:var(--primary);">${isFajr ? '🌅 نافذة الفجر (4:00 – 8:00): سجّل عادات البداية في 20 ثانية' : '🌙 نافذة المساء (9:00 – 11:00): إغلاق اليوم والتخطيط للغد'}</span>
        <span class="badge ${doneCnt===list.length && list.length?'green':'amber'}">${doneCnt}/${list.length} منجز</span>
      </div>
      ${list.map(h => {
        const hv = log.checked ? log.checked[h.id] : undefined;
        const off = oMap[h.officeId];
        const cls = hv === 1 ? "st-done" : (hv === 0.5 ? "st-half" : (hv === 0 ? "st-miss" : ""));
        return `<div class="v40-tw-item ${cls}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:6px;">
            <div style="font-size:12.5px;font-weight:800;">${off ? escHtml(off.icon || '📌') + ' ' : ''}${escHtml(shortHabitName(h.name))}</div>
            <span class="badge muted">${fmtPct(h.weight, 0)}</span>
          </div>
          <div class="habit-btns">
            <button class="hbtn v1 ${hv===1?'active':''}" onclick="setTimeWindowHabit('${h.officeId}','${h.id}',1)">✓ تم</button>
            <button class="hbtn v05 ${hv===0.5?'active':''}" onclick="setTimeWindowHabit('${h.officeId}','${h.id}',0.5)">½ نصف</button>
            <button class="hbtn v0 ${hv===0?'active':''}" onclick="setTimeWindowHabit('${h.officeId}','${h.id}',0)">✕ لم يتم</button>
          </div>
        </div>`;
      }).join("")}
      <div class="row-flex" style="margin-top:6px;">
        <button class="btn xs green" onclick="completeAllTimeWindowHabits('${activeWin}')">✓ إتمام كل عادات ${isFajr?'الفجر':'المساء'}</button>
        <button class="btn xs secondary" onclick="openTimeWindowConfigModal()">⚙️ تخصيص القائمة</button>
      </div>
    `;
  } else {
    body = `<div class="small-note" style="margin-top:6px;">الوضع الذكي مطوي في منتصف النهار لتقليل التشتت — اضغط <b>🌅 الفجر</b> أو <b>🌙 المساء</b> في أي وقت للتسجيل السريع خلال 20 ثانية.</div>`;
  }

  return `<div class="card v40-tw-card">
    <div class="card-head" style="margin-bottom:7px;">
      <h3 class="card-title">⏰ وضع الوقت الذكي (الفجر / المساء)</h3>
      <span class="badge muted">${modeSel==='auto' ? (activeWin==='fajr'?'تلقائي: فجر':(activeWin==='evening'?'تلقائي: مساء':'تلقائي: مطوي')) : (activeWin==='fajr'?'فجر':(activeWin==='evening'?'مساء':'مطوي'))}</span>
    </div>
    <div class="seg">
      <button class="${activeWin==='fajr' && modeSel!=='auto' ? 'active' : (modeSel==='auto' && activeWin==='fajr' ? 'active' : '')}" onclick="setTimeWindowMode('fajr')">🌅 الفجر</button>
      <button class="${activeWin==='evening' && modeSel!=='auto' ? 'active' : (modeSel==='auto' && activeWin==='evening' ? 'active' : '')}" onclick="setTimeWindowMode('evening')">🌙 المساء</button>
      <button class="${modeSel==='auto' && activeWin==='off' ? 'active' : (modeSel==='off' ? 'active' : '')}" onclick="setTimeWindowMode('off')">طي</button>
    </div>
    ${body}
  </div>`;
}

function openTimeWindowConfigModal() {
  const fSet = new Set(Array.isArray(PREFS.fajrHabitIds) ? PREFS.fajrHabitIds : ["H05","H06","H07","H09","H40"]);
  const eSet = new Set(Array.isArray(PREFS.eveningHabitIds) ? PREFS.eveningHabitIds : ["H01","H02","H03","H04"]);
  const oMap = {};
  DB.offices.forEach(o => oMap[o.id] = o);

  openEditorModal("⏰ تخصيص عادات وضع الفجر والمساء", `
    <div class="small-note" style="margin-bottom:8px;">حدّد العادات التي تريد ظهورها في بطاقة التسجيل السريع (20 ثانية) صباحاً ومساءً:</div>
    ${DB.habits.map(h => {
      const off = oMap[h.officeId];
      return `<div class="list-item" style="cursor:default;padding:7px 9px;">
        <div style="font-size:12px;font-weight:800;margin-bottom:5px;">${off ? escHtml(off.icon || '📌') + ' ' : ''}${escHtml(shortHabitName(h.name))}</div>
        <div style="display:flex;gap:12px;font-size:11.5px;">
          <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
            <input type="checkbox" class="v40-cfg-fajr" value="${h.id}" ${fSet.has(h.id)?'checked':''} style="width:16px;height:16px;accent-color:var(--gold);">
            <span>🌅 الفجر</span>
          </label>
          <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
            <input type="checkbox" class="v40-cfg-eve" value="${h.id}" ${eSet.has(h.id)?'checked':''} style="width:16px;height:16px;accent-color:var(--blue);">
            <span>🌙 المساء</span>
          </label>
        </div>
      </div>`;
    }).join("")}
    <button class="btn green full" style="margin-top:8px;" onclick="saveTimeWindowConfig()">💾 حفظ اختيارات الفجر والمساء</button>
  `);
}

function saveTimeWindowConfig() {
  const fIds = [...document.querySelectorAll(".v40-cfg-fajr:checked")].map(el => el.value);
  const eIds = [...document.querySelectorAll(".v40-cfg-eve:checked")].map(el => el.value);
  PREFS.fajrHabitIds = fIds.length ? fIds : ["H05","H06","H07","H09","H40"];
  PREFS.eveningHabitIds = eIds.length ? eIds : ["H01","H02","H03","H04"];
  savePrefs();
  closeEditorModal();
  showToast(`✓ حُفظت قائمة الفجر (${PREFS.fajrHabitIds.length}) والمساء (${PREFS.eveningHabitIds.length})`);
  render();
}

// =========================================================================
// B) PERSONAL CAUSE & EFFECT ENGINE (محرك السبب والنتيجة — RULE-IMPACT ANALYZER)
// =========================================================================
function evaluateCauseEffectTarget(targetKey, lagMode, capped) {
  const allDates = Object.keys(DB.habitLogs || {})
    .filter(d => getDayHabitsWeighted(d, capped) !== null)
    .sort();
  const target = DB.settings.officeTarget ?? 0.85;
  const isHabit = targetKey.startsWith("H:");
  const id = targetKey.slice(2);
  const weights = getNormalizedOfficeWeights();

  const onVals = [];
  const offVals = [];
  let label = "";

  if (isHabit) {
    const h = DB.habits.find(x => x.id === id);
    if (!h) return null;
    label = h.name;
    allDates.forEach(d => {
      const log = DB.habitLogs[d];
      if (!log || !log.checked || log.checked[id] === undefined) return;
      const done = log.checked[id] >= 1;
      const outcomeDate = lagMode === "nextDay" ? addDaysISO(d, 1) : d;
      const outcome = getDayHabitsWeighted(outcomeDate, capped);
      if (outcome === null) return;
      if (done) onVals.push(outcome);
      else offVals.push(outcome);
    });
  } else {
    const o = DB.offices.find(x => x.id === id);
    if (!o) return null;
    label = (o.icon ? o.icon + " " : "") + o.name;
    allDates.forEach(d => {
      const sc = getDayOfficeScore(d, id, capped);
      if (sc === null) return;
      const hit = sc >= (lagMode === "sameDayOthers" ? 1.0 : target);
      let outcome = null;
      if (lagMode === "nextDay") {
        outcome = getDayHabitsWeighted(addDaysISO(d, 1), capped);
      } else {
        // Same-day score of the OTHER 10 offices (removes self-overlap bias!)
        const log = DB.habitLogs[d];
        let num = 0, den = 0;
        DB.offices.forEach(ox => {
          if (ox.id === id) return;
          const v = log && log.scores ? log.scores[ox.id] : null;
          if (typeof v === "number") {
            const val = capped ? Math.min(1, v) : v;
            const w = weights[ox.id] || 0;
            if (w > 0) { num += val * w; den += w; }
          }
        });
        outcome = den > 0 ? (num / den) : null;
      }
      if (outcome === null) return;
      if (hit) onVals.push(outcome);
      else offVals.push(outcome);
    });
  }

  const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
  const onAvg = avg(onVals);
  const offAvg = avg(offVals);
  const minN = Math.min(onVals.length, offVals.length);
  const delta = (onAvg !== null && offAvg !== null) ? (onAvg - offAvg) : null;
  const conf = minN >= 15 ? { txt: "ثقة عالية", cls: "green" }
    : (minN >= 6 ? { txt: "ثقة متوسطة", cls: "amber" } : { txt: "عينة أولية", cls: "muted" });

  return {
    key: targetKey,
    isHabit,
    id,
    label,
    onAvg,
    offAvg,
    onN: onVals.length,
    offN: offVals.length,
    minN,
    delta,
    conf
  };
}

function renderCauseEffectSection(A, capped) {
  const lagMode = STATE.ceLagMode || "nextDay";
  const activeOffices = getActiveOffices();
  if (!STATE.ceTargetKey || (!STATE.ceTargetKey.startsWith("O:") && !STATE.ceTargetKey.startsWith("H:"))) {
    STATE.ceTargetKey = activeOffices[0] ? ("O:" + activeOffices[0].id) : "O:O01";
  }

  // Rank all active offices by real impact delta
  const officeImpacts = activeOffices
    .map(o => evaluateCauseEffectTarget("O:" + o.id, lagMode, capped))
    .filter(x => x && x.delta !== null && x.minN >= 3)
    .sort((a, b) => b.delta - a.delta);

  // Also check habit-level rules with at least 2 observations on each side
  const habitImpacts = DB.habits
    .map(h => evaluateCauseEffectTarget("H:" + h.id, lagMode, capped))
    .filter(x => x && x.delta !== null && x.minN >= 2)
    .sort((a, b) => b.delta - a.delta);

  const selectedRes = evaluateCauseEffectTarget(STATE.ceTargetKey, lagMode, capped);
  const lagDesc = lagMode === "nextDay"
    ? "يقيس أثر تحقيق العادة/المكتب اليوم (T) على متوسط إنجازك العام في اليوم التالي (T+1)."
    : "يقيس أثر تحقيق المكتب اليوم على متوسط أداء بقية المكاتب الـ 10 في نفس اليوم (مع عزل المكتب نفسه لمنع التحيّز).";

  return `<div class="card" style="border-right:4px solid var(--accent);">
    <div class="card-head">
      <h3 class="card-title">🧠 محرك «السبب والنتيجة» الشخصي</h3>
      <span class="badge blue">Rule-Impact</span>
    </div>
    <div class="small-note" style="margin-bottom:8px;">${lagDesc}</div>

    <div class="seg" style="margin-bottom:9px;">
      <button class="${lagMode==='nextDay'?'active':''}" onclick="STATE.ceLagMode='nextDay';render()">⏭️ أثر اليوم على الغد (T+1)</button>
      <button class="${lagMode==='sameDayOthers'?'active':''}" onclick="STATE.ceLagMode='sameDayOthers';render()">🔗 أثره على بقية المكاتب</button>
    </div>

    <div class="field-group">
      <label class="flbl">اختبر أي مكتب أو عادة من سجلك الحقيقي:</label>
      <select onchange="STATE.ceTargetKey=this.value;render()">
        <optgroup label="🏛️ المكاتب النشطة (بيانات فورية)">
          ${activeOffices.map(o => `<option value="O:${o.id}" ${STATE.ceTargetKey==='O:'+o.id?'selected':''}>${escHtml((o.icon||'📌')+' '+o.name)}</option>`).join("")}
        </optgroup>
        <optgroup label="✅ العادات التفصيلية (تتراكم مع تسجيلك اليومي)">
          ${DB.habits.map(h => `<option value="H:${h.id}" ${STATE.ceTargetKey==='H:'+h.id?'selected':''}>${escHtml(shortHabitName(h.name))}</option>`).join("")}
        </optgroup>
      </select>
    </div>

    ${selectedRes && selectedRes.delta !== null ? `
      <div class="v40-ce-card" style="border-color:var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <b>${escHtml(shortHabitName(selectedRes.label))}</b>
          <span class="badge ${selectedRes.conf.cls}">${selectedRes.conf.txt} (n=${selectedRes.onN}/${selectedRes.offN})</span>
        </div>
        <div class="small-note" style="color:var(--text);line-height:1.65;">
          عند تحقيقها (<b>${selectedRes.onN} يوم</b>): بلغ متوسط ${lagMode==='nextDay'?'اليوم التالي':'بقية المكاتب'} <b style="color:var(--green);">${fmtPct(selectedRes.onAvg, 1)}</b>،
          مقابل <b style="color:var(--red);">${fmtPct(selectedRes.offAvg, 1)}</b> عند التقصير (<b>${selectedRes.offN} يوم</b>)
          — بفارق صافي <b style="color:${selectedRes.delta>=0?'var(--green)':'var(--red)'};">${selectedRes.delta>=0?'+':''}${fmtPct(selectedRes.delta, 1)}</b>.
        </div>
        <div class="v40-ce-bar-row">
          <span style="min-width:68px;">عند التحقق</span>
          <div class="v40-ce-bar-track"><div class="v40-ce-bar-fill" style="width:${Math.min(100, Math.round(selectedRes.onAvg*80))}%;background:var(--green);"></div></div>
          <b>${fmtPct(selectedRes.onAvg, 0)}</b>
        </div>
        <div class="v40-ce-bar-row">
          <span style="min-width:68px;">عند التقصير</span>
          <div class="v40-ce-bar-track"><div class="v40-ce-bar-fill" style="width:${Math.min(100, Math.round(selectedRes.offAvg*80))}%;background:var(--red);"></div></div>
          <b>${fmtPct(selectedRes.offAvg, 0)}</b>
        </div>
      </div>
    ` : `
      <div class="shield-box">
        لا توجد عينة مقارنة كافية لهذا العنصر حالياً (يحتاج تسجيل أيام «تحقّق» وأيام «لم يتحقق»).
        ${selectedRes ? `<br>الحالي: تحقّق (${selectedRes.onN} يوم) • تقصير (${selectedRes.offN} يوم).` : ""}
      </div>
    `}

    <div class="divider"></div>
    <div style="font-weight:800;font-size:12.5px;margin-bottom:6px;">🏆 أقوى 3 روافع سلوكية من سجلك (الأعلى أثراً إيجابياً):</div>
    ${officeImpacts.length ? officeImpacts.slice(0, 3).map((x, idx) => `
      <div class="v40-ce-card" onclick="STATE.ceTargetKey='${x.key}';render()" style="cursor:pointer;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <b>${idx + 1}. ${escHtml(x.label)}</b>
          <span class="badge ${x.delta>=0?'green':'red'}">${x.delta>=0?'+':''}${fmtPct(x.delta, 1)}</span>
        </div>
        <div class="small-note" style="margin-top:3px;">
          متوسط عند الالتزام: <b>${fmtPct(x.onAvg, 0)}</b> (${x.onN}ي) مقابل <b>${fmtPct(x.offAvg, 0)}</b> (${x.offN}ي) • <span class="badge ${x.conf.cls}">${x.conf.txt}</span>
        </div>
      </div>
    `).join("") : `<div class="small-note">سجّل مزيداً من الأيام لتفعيل الترتيب التلقائي للروافع السلوكية.</div>`}

    ${habitImpacts.length ? `
      <div class="divider"></div>
      <div style="font-weight:800;font-size:12.5px;margin-bottom:6px;">🔎 أبرز العادات التفصيلية المقاسة (مثل النوم قبل 11 والاستيقاظ 4):</div>
      ${habitImpacts.slice(0, 4).map(x => `
        <div class="v40-ce-card" onclick="STATE.ceTargetKey='${x.key}';render()" style="cursor:pointer;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <b>${escHtml(shortHabitName(x.label))}</b>
            <span class="badge ${x.delta>=0?'green':'red'}">${x.delta>=0?'+':''}${fmtPct(x.delta, 1)}</span>
          </div>
          <div class="small-note" style="margin-top:3px;">
            تم: <b>${fmtPct(x.onAvg, 0)}</b> (${x.onN}ي) • لم يتم: <b>${fmtPct(x.offAvg, 0)}</b> (${x.offN}ي) • ${x.conf.txt}
          </div>
        </div>
      `).join("")}
    ` : `<div class="small-note" style="margin-top:6px;">💡 ملاحظة منهجية: كلما سجّلت عاداتك التفصيلية (خاصة عبر <b>وضع الفجر/المساء</b> أو <b>ورقة العادات</b>)، يبدأ المحرك تلقائياً بحساب أثر كل عادة فردية مثل «النوم قبل 11» على إنجاز الغد.</div>`}
  </div>`;
}

// =========================================================================
// C) SINGLE-COLUMN PRINTABLE MONTHLY & ANNUAL REPORT (A4 PDF)
// =========================================================================
function openPrintableReportModal() {
  recordLocalUsage("tool:print_pdf");
  const allDates = Object.keys(DB.habitLogs || {}).sort();
  const months = [...new Set(allDates.map(d => d.slice(0, 7)))].sort((a, b) => b.localeCompare(a));
  const years = [...new Set(allDates.map(d => d.slice(0, 4)))].sort((a, b) => b.localeCompare(a));
  if (!months.length) months.push(getTodayISO().slice(0, 7));
  if (!years.length) years.push(getTodayISO().slice(0, 4));

  openEditorModal("🖨️ تقرير شهري / سنوي قابل للطباعة (A4 PDF)", `
    <div class="small-note" style="margin-bottom:9px;">
      يُنشئ تقريراً نظيفاً <b>بعمود واحد</b> مهيّأ للطباعة أو الحفظ كـ <b>PDF</b>، يجمع: متوسط المكاتب الـ 11، دروس الأرشيف الأسبوعي، الإنفاق الذكي مقابل السقف الشهري، وأكثر العوائق تكراراً.
    </div>
    <div class="field-group">
      <label class="flbl">نوع التقرير</label>
      <select id="v40RepScope" onchange="togglePrintScopeSelects()">
        <option value="month">📅 تقرير شهري مفصّل</option>
        <option value="year">🗓️ تقرير سنوي شامل</option>
      </select>
    </div>
    <div class="field-group" id="v40RepMonthWrap">
      <label class="flbl">اختر الشهر</label>
      <select id="v40RepMonth">
        ${months.map(ym => {
          const [y, m] = ym.split("-").map(Number);
          return `<option value="${ym}">${AR_MONTHS[m-1] || ym} ${y} (${ym})</option>`;
        }).join("")}
      </select>
    </div>
    <div class="field-group" id="v40RepYearWrap" style="display:none;">
      <label class="flbl">اختر السنة</label>
      <select id="v40RepYear">
        ${years.map(y => `<option value="${y}">سنة ${y}</option>`).join("")}
      </select>
    </div>
    <div class="row-flex" style="margin-top:10px;">
      <button class="btn blue" onclick="launchPrintableReport()">🖨️ طباعة / حفظ PDF</button>
      <button class="btn secondary" onclick="previewPrintableReportInModal()">👁️ معاينة هنا</button>
    </div>
    <div id="v40RepPreviewBox" style="margin-top:10px;"></div>
  `);
}

function togglePrintScopeSelects() {
  const sc = document.getElementById("v40RepScope").value;
  document.getElementById("v40RepMonthWrap").style.display = sc === "month" ? "block" : "none";
  document.getElementById("v40RepYearWrap").style.display = sc === "year" ? "block" : "none";
}

function buildSingleColumnReportHTML(scope, periodKey) {
  const capped = (STATE.metricMode === "capped");
  const cur = getCurrency();
  const target = DB.settings.officeTarget ?? 0.85;
  const hw = DB.settings.habitsWeight ?? 0.7;
  const tw = DB.settings.tasksWeight ?? 0.3;
  const matchFn = d => (d || "").startsWith(periodKey);

  const hDates = Object.keys(DB.habitLogs || {}).filter(d => matchFn(d) && getDayHabitsWeighted(d, capped) !== null).sort();
  const tDates = Object.keys(DB.taskLogs || {}).filter(d => matchFn(d) && getDayTasksScore(d, capped) !== null).sort();
  const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  const hAvg = hDates.length ? avg(hDates.map(d => getDayHabitsWeighted(d, capped))) : 0;
  const tAvg = tDates.length ? avg(tDates.map(d => getDayTasksScore(d, capped))) : 0;
  const uni = hDates.length ? (tDates.length ? hw * hAvg + tw * tAvg : hAvg) : 0;

  // 11 Offices breakdown
  const officeRows = getActiveOffices().map(o => {
    const vals = hDates.map(d => getDayOfficeScore(d, o.id, capped)).filter(v => v !== null);
    const oa = vals.length ? avg(vals) : null;
    return { o, avg: oa, days: vals.length };
  }).sort((a, b) => (b.avg || 0) - (a.avg || 0));

  // Weekly archive lessons in this period
  const weeklyEntries = Object.keys(DB.weeklyNotes || {})
    .filter(matchFn)
    .sort()
    .map(d => ({ d, ...(DB.weeklyNotes[d] || {}) }))
    .filter(x => (x.lesson && x.lesson.trim()) || (x.nextFocus && x.nextFocus.trim()));

  // Spending vs Cap
  const spList = (DB.spending || []).filter(s => matchFn(s.date));
  const spentTotal = spList.filter(s => s.decision === "شراء" && s.category !== "صدقة وإحسان").reduce((a, b) => a + (Number(b.amount) || 0), 0);
  const savedTotal = spList.filter(s => s.decision === "إلغاء").reduce((a, b) => a + (Number(b.amount) || 0), 0);
  const deferredTotal = spList.filter(s => s.decision === "تأجيل").reduce((a, b) => a + (Number(b.amount) || 0), 0);
  const monthsCovered = scope === "month" ? 1 : Math.max(1, new Set(hDates.map(d => d.slice(0, 7))).size);
  const budgetCap = (Number(DB.settings.monthlyBudgetCap) || 500) * monthsCovered;

  // Blockers frequency
  const firstBlocker = (DB.lists && DB.lists.blockers && DB.lists.blockers[0]) || "إنجاز ممتاز بلا عائق";
  const bCounts = {};
  tDates.forEach(d => {
    const bl = DB.taskLogs[d] && DB.taskLogs[d].blocker;
    if (bl && bl !== firstBlocker) bCounts[bl] = (bCounts[bl] || 0) + 1;
  });
  const topBlockers = Object.entries(bCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Focus minutes
  const focusMin = (DB.focusLogs || []).filter(f => matchFn(f.date)).reduce((a, b) => a + (Number(b.minutes) || 0), 0);

  // Top Cause-Effect lever overall
  const topLever = getActiveOffices()
    .map(o => evaluateCauseEffectTarget("O:" + o.id, "nextDay", capped))
    .filter(x => x && x.delta !== null && x.minN >= 3)
    .sort((a, b) => b.delta - a.delta)[0] || null;

  const periodTitle = scope === "month"
    ? (() => { const [y, m] = periodKey.split("-").map(Number); return `التقرير الشهري — ${AR_MONTHS[m-1] || periodKey} ${y}`; })()
    : `التقرير السنوي الشامل — سنة ${periodKey}`;

  return `
    <div style="font-family:'Cairo',Tahoma,Arial,sans-serif;direction:rtl;text-align:right;color:#111827;background:#FFFFFF;padding:18px;border:1px solid #E5E7EB;border-radius:14px;">
      <div class="v40-p-sec" style="border-bottom:2.5px solid #B45309;padding-bottom:10px;margin-bottom:14px;">
        <div style="font-size:19px;font-weight:900;color:#4A2C00;">${escHtml(PREFS.appTitle || 'منظومة المكاتب الـ 11')}</div>
        <div style="font-size:14.5px;font-weight:800;color:#B45309;margin-top:2px;">${escHtml(periodTitle)}</div>
        <div style="font-size:11.5px;color:#6B7280;margin-top:3px;">تاريخ الإصدار: ${getTodayISO()} • الوضع: ${capped ? 'منضبط ≤100%' : 'فعلي ★'} • أيام مرصودة: ${hDates.length}</div>
      </div>

      <div class="v40-p-sec" style="margin-bottom:14px;">
        <div style="font-size:14px;font-weight:900;color:#4A2C00;margin-bottom:6px;">1) الملخص التنفيذي للفترة</div>
        <div style="background:#FAF4E6;border:1px solid #E7D5B8;border-radius:10px;padding:10px 12px;font-size:12.5px;line-height:1.85;">
          • <b>المؤشر الموحّد:</b> ${fmtPct(uni, 1)}<br>
          • <b>متوسط العادات المرجّح:</b> ${fmtPct(hAvg, 1)} (${hDates.length} يوماً)<br>
          • <b>متوسط المهام اليومية:</b> ${fmtPct(tAvg, 1)} (${tDates.length} يوماً)<br>
          • <b>إجمالي وقت التركيز العميق:</b> ${focusMin} دقيقة
          ${topLever ? `<br>• <b>أقوى رافعة سلوكية (السبب والنتيجة):</b> الالتزام بـ ${escHtml(topLever.label)} يرفع إنجاز اليوم التالي بفارق <b>+${fmtPct(topLever.delta, 1)}</b>` : ""}
        </div>
      </div>

      <div class="v40-p-sec" style="margin-bottom:14px;">
        <div style="font-size:14px;font-weight:900;color:#4A2C00;margin-bottom:6px;">2) أداء المكاتب النشطة (مقارنة بهدف ${fmtPct(target, 0)})</div>
        ${officeRows.map(r => {
          const pctW = r.avg !== null ? Math.min(100, Math.round(r.avg * 100)) : 0;
          const col = r.avg === null ? "#9CA3AF" : (r.avg >= 1 ? "#15803D" : (r.avg >= target ? "#D97706" : "#DC2626"));
          return `<div style="padding:6px 0;border-bottom:1px dashed #E5E7EB;">
            <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;">
              <span>${escHtml((r.o.icon || '📌') + ' ' + r.o.name)} <span style="font-size:11px;color:#6B7280;">(${r.days}ي)</span></span>
              <span style="color:${col};font-weight:900;">${r.avg !== null ? fmtPct(r.avg, 1) : '—'}</span>
            </div>
            <div style="height:6px;background:#F3F4F6;border-radius:99px;margin-top:4px;overflow:hidden;">
              <div style="height:100%;width:${pctW}%;background:${col};"></div>
            </div>
          </div>`;
        }).join("")}
      </div>

      <div class="v40-p-sec" style="margin-bottom:14px;">
        <div style="font-size:14px;font-weight:900;color:#4A2C00;margin-bottom:6px;">3) الإنفاق الذكي مقابل السقف المحدد</div>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;font-size:12.5px;line-height:1.85;">
          • <b>المصروف الفعلي (شراء):</b> ${spentTotal.toFixed(0)} ${escHtml(cur)} من أصل سقف ${budgetCap.toFixed(0)} ${escHtml(cur)} (${Math.round((spentTotal/Math.max(1,budgetCap))*100)}%)<br>
          • <b>المبلغ الموفّر بقرار «إلغاء»:</b> <b style="color:#15803D;">${savedTotal.toFixed(0)} ${escHtml(cur)}</b><br>
          • <b>قرارات قيد التأجيل (24 ساعة):</b> ${deferredTotal.toFixed(0)} ${escHtml(cur)} (${spList.length} قراراً مسجّلاً)
        </div>
      </div>

      <div class="v40-p-sec" style="margin-bottom:14px;">
        <div style="font-size:14px;font-weight:900;color:#4A2C00;margin-bottom:6px;">4) أكثر العوائق تكراراً</div>
        ${topBlockers.length ? `<div style="font-size:12.5px;line-height:1.85;">
          ${topBlockers.map(([b, c], i) => `<div>${i+1}. <b>${escHtml(b)}</b> — تكرر <b>${c}</b> مرة</div>`).join("")}
        </div>` : `<div style="font-size:12px;color:#6B7280;">لا توجد عوائق مسجّلة في هذه الفترة.</div>`}
      </div>

      <div class="v40-p-sec">
        <div style="font-size:14px;font-weight:900;color:#4A2C00;margin-bottom:6px;">5) دروس أرشيف المراجعة الأسبوعية</div>
        ${weeklyEntries.length ? weeklyEntries.map(w => `
          <div style="padding:7px 9px;background:#FFFDF7;border:1px solid #E7D5B8;border-radius:9px;margin-bottom:6px;font-size:12px;line-height:1.65;">
            <b>📅 ${escHtml(w.d)}</b><br>
            ${w.lesson ? `• <b>الدرس:</b> ${escHtml(w.lesson)}<br>` : ""}
            ${w.nextFocus ? `• <b>تركيز الأسبوع التالي:</b> ${escHtml(w.nextFocus)}` : ""}
          </div>
        `).join("") : `<div style="font-size:12px;color:#6B7280;">لم تُسجَّل دروس في أرشيف المراجعة الأسبوعية خلال هذه الفترة.</div>`}
      </div>
    </div>
  `;
}

function getSelectedPrintReportArgs() {
  const sc = (document.getElementById("v40RepScope") && document.getElementById("v40RepScope").value) || "month";
  const key = sc === "month"
    ? ((document.getElementById("v40RepMonth") && document.getElementById("v40RepMonth").value) || getTodayISO().slice(0, 7))
    : ((document.getElementById("v40RepYear") && document.getElementById("v40RepYear").value) || getTodayISO().slice(0, 4));
  return { sc, key };
}

function previewPrintableReportInModal() {
  const { sc, key } = getSelectedPrintReportArgs();
  const box = document.getElementById("v40RepPreviewBox");
  if (box) box.innerHTML = buildSingleColumnReportHTML(sc, key);
}

function launchPrintableReport() {
  const { sc, key } = getSelectedPrintReportArgs();
  const reportHtml = buildSingleColumnReportHTML(sc, key);
  const stOpen = "<st" + "yle>";
  const stClose = "</st" + "yle>";
  try {
    const w = window.open("", "_blank");
    if (w) {
      w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>تقرير ${escHtml(key)} — ${escHtml(PREFS.appTitle)}</title>` +
        stOpen + `@page{size:A4 portrait;margin:14mm;}body{margin:0;padding:12px;background:#fff;font-family:Tahoma,Arial,sans-serif;}.v40-p-sec{break-inside:avoid;}` + stClose +
        `</head><body>${reportHtml}</body></html>`);
      w.document.close();
      setTimeout(() => { try { w.print(); } catch (e) {} }, 320);
      return;
    }
  } catch (e) {}
  // Fallback for Android WebView / Capacitor where window.open may be blocked
  const host = document.getElementById("v40PrintHost");
  if (host) {
    host.innerHTML = reportHtml;
    document.body.classList.add("v40-printing-report");
    setTimeout(() => {
      try { window.print(); } catch (e) { showToast("اعرض المعاينة هنا أو افتح في متصفح لحفظ PDF"); }
      setTimeout(() => { document.body.classList.remove("v40-printing-report"); }, 900);
    }, 120);
  }
}



// =========================================================================
// 27. V41.0 UNIFIED FLUID SWIPE ENGINE, CROSS-LINKING & 3D POP-OUT INSPECTORS
// =========================================================================
let _V41_SWIPE_BOUND = false;

function toggleModalStyle3D() {
  PREFS.modalStyle3d = (PREFS.modalStyle3d || "floating_3d") === "floating_3d" ? "sheet_3d" : "floating_3d";
  savePrefs();
  showToast(PREFS.modalStyle3d === "floating_3d" ? "🧊 تم تفعيل النوافذ الثلاثية الأبعاد النافرة" : "⬇️ تم التبديل للدرج السفلي 3D");
}

const PAGE_TRANSITIONS_V42 = [
  { id: "ribbon",     icon: "🎞️", name: "شريط متصل 1:1",     desc: "الصفحتان ملتصقتان حرفاً بحرف كشريط واحد" },
  { id: "cube_out",   icon: "🧊", name: "مكعب 3D خارجي",     desc: "دوران مجسّم 3D بارز من الحافة الفاصلة" },
  { id: "cube_in",    icon: "🏛️", name: "مكعب 3D داخلي",     desc: "دوران ثلاثي الأبعاد كغرفة محيطة" },
  { id: "book_flip",  icon: "📖", name: "تقليب كتاب 3D",     desc: "تُقلَب الصفحة الحالية لتكشف التالية تحتها" },
  { id: "card_stack", icon: "🃏", name: "تكديس بطاقات",      desc: "الحالية تتراجع للعمق والجديدة تنزلق فوقها" },
  { id: "zoom_out",   icon: "🔍", name: "زووم كاروسيل",      desc: "تصغير ناعم أثناء التمرير وتكبير عند الثبات" },
  { id: "accordion",  icon: "🪗", name: "طيّ أكورديون",      desc: "طيّ أفقي للصفحة الحالية وفرد للجديدة" },
  { id: "fan_wheel",  icon: "🎡", name: "عجلة ومروحة",       desc: "تأرجح مقوّس مائل ثلاثي الإحساس" },
  { id: "parallax",   icon: "🌄", name: "تداخل عمق Parallax", desc: "سرعتان متدرجتان بحافة ظل فاصلة" },
  { id: "coverflow",  icon: "💿", name: "غلاف 3D Coverflow", desc: "ميلان ثلاثي الأبعاد بعمق Z كألبوم" },
  { id: "door_swing", icon: "🚪", name: "باب 3D دوّار",      desc: "انفتاح جانبي 3D حول المفصل" },
  { id: "glide_fade", icon: "✨", name: "انسياب وتلاشي",     desc: "انزلاق هادئ مع تلاشي وتكبير خفيف" }
];

function getTransitionLabelV42(id) {
  const f = PAGE_TRANSITIONS_V42.find(x => x.id === id);
  return f ? `${f.icon} ${f.name}` : "🎞️ شريط متصل 1:1";
}

function selectPageTransitionV42(fxId, reopenModal = true) {
  PREFS.pageTransitionEffect = fxId;
  PREFS.swipeEnabled = true;
  savePrefs();
  hapticTap("light");
  showToast("✓ أثر الانتقال: " + getTransitionLabelV42(fxId));
  if (reopenModal) openInteractiveNavPrefsModal();
  else render();
}

function previewPageTransitionLiveV42() {
  closeEditorModal();
  const order = ["today", "habits", "tasks", "dashboard", "rules"];
  const curIdx = Math.max(0, order.indexOf(STATE.tab));
  const nextTab = order[(curIdx + 1) % order.length];
  const dirMode = PREFS.swipeDir || "rtl_natural";
  const dragDir = dirMode === "rtl_natural" ? 1 : -1;
  setTimeout(() => {
    animateTabSwitchV42(nextTab, dragDir);
  }, 160);
}

function openInteractiveNavPrefsModal() {
  const curFx = PREFS.pageTransitionEffect || "ribbon";
  const loopOn = PREFS.swipeLoop !== false;
  const spd = Number(PREFS.transitionSpeedMs) || 260;

  openEditorModal("🎞️ آثار انتقال الصفحات والتمرير 1:1", `
    <div class="small-note" style="margin-bottom:8px;">اسحب بإصبعك أفقياً في أي شاشة لترى الصفحة الحالية والصفحة التالية تتحركان معاً لحظة بلحظة 1:1 — اختر الأثر المفضّل من 12 أثراً:</div>

    <div class="v42-fx-grid">
      ${PAGE_TRANSITIONS_V42.map(fx => `
        <button type="button" class="v42-fx-tile ${curFx===fx.id?'active':''}" onclick="selectPageTransitionV42('${fx.id}', true)">
          <span class="v42-fx-name">${fx.icon} ${fx.name}</span>
          <span class="v42-fx-desc">${fx.desc}</span>
        </button>
      `).join("")}
    </div>

    <button type="button" class="btn green full" style="margin-bottom:10px;" onclick="previewPageTransitionLiveV42()">▶️ معاينة الأثر المختار حيّاً الآن</button>

    <div class="field-group">
      <label class="flbl">استمرارية الشريط (التفاف دائري)</label>
      <div class="seg">
        <button class="${loopOn?'active':''}" onclick="PREFS.swipeLoop=true;savePrefs();openInteractiveNavPrefsModal()">🔁 شريط دائري متصل (الإدارة ↔ اليوم)</button>
        <button class="${!loopOn?'active':''}" onclick="PREFS.swipeLoop=false;savePrefs();openInteractiveNavPrefsModal()">⏹️ يتوقف عند الطرفين</button>
      </div>
    </div>

    <div class="field-group">
      <label class="flbl">سرعة إكمال الانتقال</label>
      <div class="seg">
        <button class="${spd<=200?'active':''}" onclick="PREFS.transitionSpeedMs=190;savePrefs();openInteractiveNavPrefsModal()">⚡ سريع</button>
        <button class="${spd>200 && spd<=310?'active':''}" onclick="PREFS.transitionSpeedMs=260;savePrefs();openInteractiveNavPrefsModal()">⚖️ متوازن</button>
        <button class="${spd>310?'active':''}" onclick="PREFS.transitionSpeedMs=380;savePrefs();openInteractiveNavPrefsModal()">🎬 سينمائي</button>
      </div>
    </div>

    <div class="field-group">
      <label class="flbl">نطاق التمرير الأفقي</label>
      <div class="seg">
        <button class="${PREFS.swipeEnabled!==false && (PREFS.swipeScope||'pages')==='pages'?'active':''}" onclick="PREFS.swipeEnabled=true;PREFS.swipeScope='pages';savePrefs();openInteractiveNavPrefsModal()">الصفحات الـ 5</button>
        <button class="${PREFS.swipeEnabled!==false && PREFS.swipeScope==='subtabs'?'active':''}" onclick="PREFS.swipeEnabled=true;PREFS.swipeScope='subtabs';savePrefs();openInteractiveNavPrefsModal()">+ الفرعية</button>
        <button class="${PREFS.swipeEnabled!==false && PREFS.swipeScope==='edge'?'active':''}" onclick="PREFS.swipeEnabled=true;PREFS.swipeScope='edge';savePrefs();openInteractiveNavPrefsModal()">الحواف فقط</button>
        <button class="${PREFS.swipeEnabled===false?'active':''}" onclick="PREFS.swipeEnabled=false;savePrefs();openInteractiveNavPrefsModal()">إيقاف</button>
      </div>
    </div>

    <div class="field-group">
      <label class="flbl">اتجاه السحب بين الصفحات</label>
      <div class="seg">
        <button class="${(PREFS.swipeDir||'rtl_natural')==='rtl_natural'?'active':''}" onclick="PREFS.swipeDir='rtl_natural';savePrefs();openInteractiveNavPrefsModal()">→ سحب لليمين = التالي</button>
        <button class="${PREFS.swipeDir==='classic'?'active':''}" onclick="PREFS.swipeDir='classic';savePrefs();openInteractiveNavPrefsModal()">← سحب لليسار = التالي</button>
      </div>
    </div>

    <div class="field-group">
      <label class="flbl">نمط النوافذ المنبثقة وبروز الـ 3D</label>
      <div class="seg">
        <button class="${(PREFS.modalStyle3d||'floating_3d')==='floating_3d'?'active':''}" onclick="PREFS.modalStyle3d='floating_3d';savePrefs();openInteractiveNavPrefsModal()">🧊 نافذة 3D طافية</button>
        <button class="${PREFS.modalStyle3d==='sheet_3d'?'active':''}" onclick="PREFS.modalStyle3d='sheet_3d';savePrefs();openInteractiveNavPrefsModal()">⬇️ درج سفلي</button>
      </div>
    </div>
  `);
}

function jumpToDash(subKey) {
  STATE.dashSubTab = subKey || "timeline";
  if (typeof recordLocalUsage === "function") recordLocalUsage("dash:" + STATE.dashSubTab);
  switchTab("dashboard");
}

function jumpToCauseEffect(targetKey) {
  STATE.ceTargetKey = targetKey;
  STATE.dashSubTab = "cause";
  if (typeof recordLocalUsage === "function") recordLocalUsage("dash:cause");
  switchTab("dashboard");
}

function jumpToAdmin(subKey) {
  STATE.rulesSubTab = subKey || "offices";
  switchTab("rules");
}

function jumpToOfficeInHabits(officeId) {
  STATE.openOfficeId = officeId;
  STATE.habitFilter = "all";
  closeEditorModal();
  switchTab("habits");
  setTimeout(() => {
    const el = document.getElementById("officeCard_" + officeId);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 120);
}

function openOfficeQuickPopup3D(officeId) {
  const o = DB.offices.find(x => x.id === officeId);
  if (!o) return;
  const ds = STATE.selectedDate;
  const A = computeAnalytics(STATE.metricMode, "all");
  const st = A.officeStats.find(x => x.id === officeId);
  const log = DB.habitLogs[ds] || { scores: {}, checked: {} };
  const score = log.scores ? log.scores[officeId] : undefined;
  const oHabits = DB.habits.filter(h => h.officeId === officeId);
  const doneH = oHabits.filter(h => log.checked && log.checked[h.id] === 1).length;
  const scoreTxt = score === "exempt" ? "معفى" : (typeof score === "number" ? fmtPct(score, 0) : "غير مسجّل");

  openEditorModal(`${o.icon || '📌'} ${o.name} — بطاقة تفاعلية 3D`, `
    <div class="v41-sum-grid">
      <div class="v41-sum-tile" style="cursor:default;">
        <span class="st-l">إنجاز اليوم (${shortDate(ds)})</span>
        <span class="st-v" style="color:${typeof score==='number' && score>=0.85?'var(--green)':'var(--amber)'};">${scoreTxt}</span>
        <span class="st-s">${doneH}/${oHabits.length} عادة تفصيلية</span>
      </div>
      <div class="v41-sum-tile" style="cursor:default;">
        <span class="st-l">المتوسط / آخر 7 أيام</span>
        <span class="st-v">${st ? fmtPct(st.avg, 0) : '—'}</span>
        <span class="st-s">7أ: ${st ? fmtPct(st.a7, 0) : '—'} • 🔥 ${st ? st.oStreak : 0}ي</span>
      </div>
    </div>

    <div class="shield-box" style="margin-bottom:9px;">
      <b>⏰ الإشارة:</b> ${escHtml(o.cue)}<br>
      <b>🛡️ درع الطوارئ:</b> ${escHtml(o.shield)}
    </div>

    <div class="small-note" style="font-weight:800;margin-bottom:5px;">⚡ تسجيل فوري لليوم دون مغادرة شاشتك:</div>
    <div class="chips" style="margin-bottom:10px;">
      <button type="button" class="chip green active" onclick="quickOfficeAction3D('${o.id}','all')">✓ الكل 100%</button>
      <button type="button" class="chip active" onclick="quickOfficeAction3D('${o.id}','core')">★ الأساسيات</button>
      <button type="button" class="chip" onclick="quickOfficeAction3D('${o.id}',0.75)">75%</button>
      <button type="button" class="chip" onclick="quickOfficeAction3D('${o.id}',0.5)">50%</button>
      <button type="button" class="chip" onclick="quickOfficeAction3D('${o.id}','exempt')">معفى</button>
    </div>

    <div class="row-flex" style="margin-bottom:7px;">
      <button class="btn green sm" onclick="jumpToOfficeInHabits('${o.id}')">✅ فتح في العادات</button>
      <button class="btn blue sm" onclick="closeEditorModal();openFocusTimerModal('${o.id}')">⏱️ جلسة تركيز</button>
    </div>
    <div class="row-flex">
      <button class="btn secondary sm" onclick="closeEditorModal();jumpToCauseEffect('O:${o.id}')">🧠 أثره (السبب والنتيجة)</button>
      <button class="btn secondary sm" onclick="closeEditorModal();STATE.chartOffice1='${o.id}';jumpToDash('offices')">📈 منحنى تطوره</button>
    </div>
  `);
}

function quickOfficeAction3D(officeId, action) {
  if (action === "all") completeAllOfficeHabits(officeId);
  else if (action === "core") completeCoreOfficeHabits(officeId);
  else setOfficeDirectScore(officeId, action);
  render();
  openOfficeQuickPopup3D(officeId);
}

function openStreakInspector3D() {
  const A = computeAnalytics(STATE.metricMode, "all");
  const capped = STATE.metricMode === "capped";
  const thresh = DB.settings.streakThreshold ?? 0.80;
  const endD = getTodayISO();
  const days14 = [];
  for (let i = 13; i >= 0; i--) {
    const d = addDaysISO(endD, -i);
    const v = getDayHabitsWeighted(d, capped);
    days14.push({ d, v });
  }
  const topSt = [...A.officeStats].filter(o => o.status === "نشط").sort((a, b) => b.oStreak - a.oStreak).slice(0, 4);

  openEditorModal("🔥 فاحص السلسلة والاستمرارية 3D", `
    <div class="v41-sum-grid">
      <div class="v41-sum-tile" style="cursor:default;">
        <span class="st-l">السلسلة النشطة الآن</span>
        <span class="st-v" style="color:var(--green);">${A.curStreak} يوم</span>
        <span class="st-s">العتبة: ≥${fmtPct(thresh, 0)}</span>
      </div>
      <div class="v41-sum-tile" style="cursor:default;">
        <span class="st-l">أفضل سلسلة تاريخية</span>
        <span class="st-v" style="color:var(--accent);">${A.bestStreak} يوم</span>
        <span class="st-s">الاستقرار 30ي: ${fmtPct(A.stability, 0)}</span>
      </div>
    </div>

    <div class="small-note" style="font-weight:800;margin-bottom:5px;">📅 آخر 14 يوماً (اضغط لأي يوم للانتقال إليه):</div>
    <div class="hm-grid" style="margin-bottom:10px;">
      ${days14.map(x => {
        const bg = x.v === null ? "var(--card-alt)" : (x.v >= 1 ? "#15803D" : (x.v >= thresh ? "#34D399" : (x.v >= 0.65 ? "#F59E0B" : "#DC2626")));
        const fg = x.v === null ? "var(--muted)" : "#FFFFFF";
        return `<div class="hm-cell v41-tap" style="background:${bg};color:${fg};" onclick="closeEditorModal();setSelectedDate('${x.d}');switchTab('habits')">
          <span class="hm-d">${shortDate(x.d)}</span>
          <span class="hm-v">${x.v !== null ? Math.round(x.v*100)+'%' : '—'}</span>
        </div>`;
      }).join("")}
    </div>

    <div class="small-note" style="font-weight:800;margin-bottom:5px;">🏆 أطول سلاسل المكاتب (اضغط للمعاينة):</div>
    <div class="v41-link-bar">
      ${topSt.map(o => `<button type="button" class="v41-pill-btn" onclick="openOfficeQuickPopup3D('${o.id}')">${escHtml(o.icon||'📌')} ${escHtml(o.name)}: 🔥${o.oStreak}ي ↖</button>`).join("")}
    </div>

    <div class="row-flex" style="margin-top:8px;">
      <button class="btn green sm" onclick="closeEditorModal();switchTab('habits')">✅ تسجيل اليوم</button>
      <button class="btn blue sm" onclick="closeEditorModal();jumpToDash('balance')">⚖️ تقويم السنة</button>
    </div>
  `);
}

function openUnifiedInspector3D() {
  const A = computeAnalytics(STATE.metricMode, STATE.periodFilter);
  const hw = DB.settings.habitsWeight ?? 0.7;
  const tw = DB.settings.tasksWeight ?? 0.3;
  const hContrib = hw * A.avgHabitsWeighted;
  const tContrib = tw * A.avgTasks;

  openEditorModal("🧭 تفكيك المؤشر الموحّد والاستقرار 3D", `
    <div class="v41-sum-grid">
      <button type="button" class="v41-sum-tile v41-tap" onclick="closeEditorModal();jumpToDash('offices')">
        <span class="v41-tap-hint">↖</span>
        <span class="st-l">مساهمة العادات (${Math.round(hw*100)}%)</span>
        <span class="st-v" style="color:var(--green);">${fmtPct(hContrib, 1)}</span>
        <span class="st-s">متوسط العادات: ${fmtPct(A.avgHabitsWeighted, 1)}</span>
      </button>
      <button type="button" class="v41-sum-tile v41-tap" onclick="closeEditorModal();switchTab('tasks')">
        <span class="v41-tap-hint">↖</span>
        <span class="st-l">مساهمة المهام (${Math.round(tw*100)}%)</span>
        <span class="st-v" style="color:var(--blue);">${fmtPct(tContrib, 1)}</span>
        <span class="st-s">متوسط المهام: ${fmtPct(A.avgTasks, 1)}</span>
      </button>
    </div>
    <div class="v40-ce-card" style="text-align:center;">
      <div class="small-note">المؤشر الموحّد النهائي = العادات + المهام</div>
      <div style="font-size:26px;font-weight:900;color:var(--primary);margin:3px 0;">${fmtPct(A.unifiedScore, 1)}</div>
      <div class="small-note">الاستقرار 30ي: <b>${fmtPct(A.stability, 0)}</b> • فجوة التوازن: <b>${fmtPct(A.balanceGap, 1)}</b> • الزخم: <b>${A.momentum>=0?'+':''}${fmtPct(A.momentum, 1)}</b></div>
    </div>
    <div class="row-flex" style="margin-top:8px;">
      <button class="btn blue sm" onclick="closeEditorModal();jumpToDash('cause')">🧠 محرك السبب والنتيجة</button>
      <button class="btn secondary sm" onclick="closeEditorModal();jumpToAdmin('settings')">⚙️ تعديل الأوزان</button>
    </div>
  `);
}

// =========================================================================
// V42.0 TRUE 1:1 LIVE RIBBON VIEWPAGER & 12-EFFECT PHYSICS ENGINE
// =========================================================================
let _V42_ANIMATING = false;
let _V42_RAF_ID = 0;

function renderTabRawHtmlV42(tabKey) {
  let raw = "";
  try {
    if (tabKey === "today") raw = renderToday();
    else if (tabKey === "habits") raw = renderHabits();
    else if (tabKey === "tasks") raw = renderTasks();
    else if (tabKey === "dashboard") raw = renderDashboard();
    else if (tabKey === "rules") raw = renderRules();
    else raw = renderToday();
  } catch (e) {
    raw = "";
  }
  // Neutralize duplicate element IDs in the live preview pane
  return raw.replace(/\bid="([^"]+)"/g, 'data-v42id="$1"');
}

function getStageNeighborTopV42() {
  const stage = document.getElementById("v42Stage");
  if (!stage) return 0;
  const stRect = stage.getBoundingClientRect();
  const tb = document.querySelector(".topbar");
  const tbBot = tb ? tb.getBoundingClientRect().bottom : 0;
  return Math.max(0, Math.round(tbBot - stRect.top));
}

function resetStageStylesV42() {
  const stage = document.getElementById("v42Stage");
  const cur = document.getElementById("mainView");
  const nxt = document.getElementById("v42NeighborPane");
  if (stage) stage.classList.remove("v42-dragging");
  if (cur) {
    cur.style.transform = "";
    cur.style.transformOrigin = "";
    cur.style.opacity = "";
    cur.style.zIndex = "";
    cur.style.filter = "";
    cur.style.boxShadow = "";
  }
  if (nxt) {
    nxt.style.display = "none";
    nxt.style.transform = "";
    nxt.style.transformOrigin = "";
    nxt.style.opacity = "";
    nxt.style.zIndex = "";
    nxt.style.top = "0px";
    nxt.style.boxShadow = "";
    nxt.innerHTML = "";
  }
}

function applyPageTransitionFrameV42(cur, nxt, pRaw, dir, effect, W) {
  const p = Math.max(0, Math.min(1, pRaw));
  const fx = effect || "ribbon";
  cur.style.transformOrigin = "center center";
  nxt.style.transformOrigin = "center center";
  cur.style.zIndex = "2";
  nxt.style.zIndex = "3";
  cur.style.opacity = "1";
  nxt.style.opacity = "1";
  cur.style.boxShadow = "";
  nxt.style.boxShadow = "";

  if (fx === "cube_out") {
    cur.style.transformOrigin = dir > 0 ? "0% 50%" : "100% 50%";
    nxt.style.transformOrigin = dir > 0 ? "100% 50%" : "0% 50%";
    cur.style.transform = `translate3d(${(dir * p * W).toFixed(1)}px, 0, 0) rotateY(${(dir * p * 78).toFixed(2)}deg)`;
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W).toFixed(1)}px, 0, 0) rotateY(${(dir * (p - 1) * 78).toFixed(2)}deg)`;
    cur.style.opacity = (1 - p * 0.24).toFixed(3);
    nxt.style.opacity = (0.76 + p * 0.24).toFixed(3);
  } else if (fx === "cube_in") {
    cur.style.transformOrigin = dir > 0 ? "0% 50%" : "100% 50%";
    nxt.style.transformOrigin = dir > 0 ? "100% 50%" : "0% 50%";
    cur.style.transform = `translate3d(${(dir * p * W).toFixed(1)}px, 0, 0) rotateY(${(-dir * p * 72).toFixed(2)}deg)`;
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W).toFixed(1)}px, 0, 0) rotateY(${(-dir * (p - 1) * 72).toFixed(2)}deg)`;
    cur.style.opacity = (1 - p * 0.2).toFixed(3);
    nxt.style.opacity = (0.8 + p * 0.2).toFixed(3);
  } else if (fx === "book_flip") {
    cur.style.zIndex = "4";
    nxt.style.zIndex = "2";
    cur.style.transformOrigin = dir > 0 ? "100% 50%" : "0% 50%";
    cur.style.transform = `rotateY(${(dir * p * 102).toFixed(2)}deg)`;
    cur.style.opacity = Math.max(0, 1 - p * 1.12).toFixed(3);
    cur.style.boxShadow = dir > 0 ? "-14px 0 32px rgba(0,0,0,0.28)" : "14px 0 32px rgba(0,0,0,0.28)";
    const sc = 0.92 + 0.08 * p;
    nxt.style.transform = `scale(${sc.toFixed(3)})`;
    nxt.style.opacity = (0.55 + 0.45 * p).toFixed(3);
  } else if (fx === "card_stack") {
    const sc = 1 - 0.12 * p;
    cur.style.zIndex = "2";
    nxt.style.zIndex = "4";
    cur.style.transform = `translate3d(${(dir * p * W * 0.16).toFixed(1)}px, 0, 0) scale(${sc.toFixed(3)})`;
    cur.style.opacity = (1 - 0.42 * p).toFixed(3);
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W).toFixed(1)}px, 0, 0)`;
    nxt.style.boxShadow = dir > 0 ? "14px 0 36px rgba(0,0,0,0.34)" : "-14px 0 36px rgba(0,0,0,0.34)";
  } else if (fx === "zoom_out") {
    const sc = 1 - 0.14 * Math.sin(p * Math.PI);
    cur.style.transform = `translate3d(${(dir * p * W).toFixed(1)}px, 0, 0) scale(${sc.toFixed(3)})`;
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W).toFixed(1)}px, 0, 0) scale(${sc.toFixed(3)})`;
    cur.style.opacity = (1 - 0.22 * p).toFixed(3);
    nxt.style.opacity = (0.78 + 0.22 * p).toFixed(3);
  } else if (fx === "accordion") {
    cur.style.transformOrigin = dir > 0 ? "100% 50%" : "0% 50%";
    nxt.style.transformOrigin = dir > 0 ? "0% 50%" : "100% 50%";
    cur.style.transform = `scaleX(${Math.max(0.01, 1 - p).toFixed(3)})`;
    nxt.style.transform = `scaleX(${Math.max(0.01, p).toFixed(3)})`;
    cur.style.opacity = (1 - 0.18 * p).toFixed(3);
    nxt.style.opacity = (0.82 + 0.18 * p).toFixed(3);
  } else if (fx === "fan_wheel") {
    cur.style.transformOrigin = "50% 135%";
    nxt.style.transformOrigin = "50% 135%";
    cur.style.transform = `translate3d(${(dir * p * W * 0.58).toFixed(1)}px, 0, 0) rotateZ(${(dir * p * 26).toFixed(2)}deg)`;
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W * 0.58).toFixed(1)}px, 0, 0) rotateZ(${(dir * (p - 1) * 26).toFixed(2)}deg)`;
    cur.style.opacity = (1 - 0.28 * p).toFixed(3);
    nxt.style.opacity = (0.72 + 0.28 * p).toFixed(3);
  } else if (fx === "parallax") {
    cur.style.zIndex = "2";
    nxt.style.zIndex = "4";
    cur.style.transform = `translate3d(${(dir * p * W * 0.42).toFixed(1)}px, 0, 0)`;
    cur.style.opacity = (1 - 0.34 * p).toFixed(3);
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W).toFixed(1)}px, 0, 0)`;
    nxt.style.boxShadow = dir > 0 ? "10px 0 28px rgba(0,0,0,0.28)" : "-10px 0 28px rgba(0,0,0,0.28)";
  } else if (fx === "coverflow") {
    const cSc = 1 - 0.15 * p;
    const nSc = 0.85 + 0.15 * p;
    cur.style.transform = `translate3d(${(dir * p * W * 0.86).toFixed(1)}px, 0, ${(-110 * p).toFixed(1)}px) rotateY(${(-dir * p * 44).toFixed(2)}deg) scale(${cSc.toFixed(3)})`;
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W * 0.86).toFixed(1)}px, 0, ${(-110 * (1 - p)).toFixed(1)}px) rotateY(${(-dir * (p - 1) * 44).toFixed(2)}deg) scale(${nSc.toFixed(3)})`;
    cur.style.opacity = (1 - 0.32 * p).toFixed(3);
    nxt.style.opacity = (0.68 + 0.32 * p).toFixed(3);
  } else if (fx === "door_swing") {
    cur.style.transformOrigin = dir > 0 ? "100% 50%" : "0% 50%";
    nxt.style.transformOrigin = dir > 0 ? "0% 50%" : "100% 50%";
    cur.style.transform = `translate3d(${(dir * p * W * 0.28).toFixed(1)}px, 0, 0) rotateY(${(-dir * p * 82).toFixed(2)}deg)`;
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W * 0.28).toFixed(1)}px, 0, 0) rotateY(${(dir * (1 - p) * 82).toFixed(2)}deg)`;
    cur.style.opacity = (1 - p).toFixed(3);
    nxt.style.opacity = p.toFixed(3);
  } else if (fx === "glide_fade") {
    cur.style.transform = `translate3d(${(dir * p * W * 0.45).toFixed(1)}px, 0, 0) scale(${(1 - 0.06 * p).toFixed(3)})`;
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W * 0.45).toFixed(1)}px, 0, 0) scale(${(0.94 + 0.06 * p).toFixed(3)})`;
    cur.style.opacity = (1 - p).toFixed(3);
    nxt.style.opacity = p.toFixed(3);
  } else {
    // Default "ribbon": true edge-to-edge glued continuous carousel ribbon
    cur.style.transform = `translate3d(${(dir * p * W).toFixed(1)}px, 0, 0)`;
    nxt.style.transform = `translate3d(${(dir * (p - 1) * W).toFixed(1)}px, 0, 0)`;
    nxt.style.boxShadow = dir > 0 ? "8px 0 22px rgba(0,0,0,0.18)" : "-8px 0 22px rgba(0,0,0,0.18)";
  }
}

function animateStageProgressV42(fromP, toP, dir, effect, durationMs, onDone) {
  if (_V42_RAF_ID) cancelAnimationFrame(_V42_RAF_ID);
  const stage = document.getElementById("v42Stage");
  const cur = document.getElementById("mainView");
  const nxt = document.getElementById("v42NeighborPane");
  if (!stage || !cur || !nxt) { _V42_ANIMATING = false; if (onDone) onDone(); return; }

  _V42_ANIMATING = true;
  const W = Math.max(260, stage.clientWidth || window.innerWidth || 380);
  const dur = Math.max(90, durationMs || Number(PREFS.transitionSpeedMs) || 260);
  const t0 = performance.now();

  function stepFrame(now) {
    const rawT = Math.min(1, (now - t0) / dur);
    // Smooth cubic ease-out
    const ease = 1 - Math.pow(1 - rawT, 3);
    const curP = fromP + (toP - fromP) * ease;
    applyPageTransitionFrameV42(cur, nxt, curP, dir, effect, W);
    if (rawT < 1) {
      _V42_RAF_ID = requestAnimationFrame(stepFrame);
    } else {
      _V42_RAF_ID = 0;
      _V42_ANIMATING = false;
      if (onDone) onDone();
    }
  }
  _V42_RAF_ID = requestAnimationFrame(stepFrame);
}

function animateTabSwitchV42(targetTab, dragDir) {
  if (_V42_ANIMATING) {
    if (_V42_RAF_ID) cancelAnimationFrame(_V42_RAF_ID);
    _V42_ANIMATING = false;
    resetStageStylesV42();
  }
  const stage = document.getElementById("v42Stage");
  const cur = document.getElementById("mainView");
  const nxt = document.getElementById("v42NeighborPane");
  const fx = PREFS.pageTransitionEffect || "ribbon";
  if (!stage || !cur || !nxt) {
    STATE.tab = targetTab;
    if (typeof recordLocalUsage === "function") recordLocalUsage("tab:" + targetTab);
    syncTopbar(); render();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  nxt.innerHTML = renderTabRawHtmlV42(targetTab);
  nxt.style.top = getStageNeighborTopV42() + "px";
  nxt.style.display = "block";
  stage.classList.add("v42-dragging");

  const W = Math.max(260, stage.clientWidth || window.innerWidth || 380);
  applyPageTransitionFrameV42(cur, nxt, 0, dragDir, fx, W);

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === targetTab);
  });
  const dur = Math.max(150, Number(PREFS.transitionSpeedMs) || 260);
  animateStageProgressV42(0, 1, dragDir, fx, dur, () => {
    STATE.tab = targetTab;
    if (typeof recordLocalUsage === "function") recordLocalUsage("tab:" + targetTab);
    resetStageStylesV42();
    syncTopbar();
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
}

function initUnifiedSwipeEngineV41() {
  if (_V41_SWIPE_BOUND) return;
  _V41_SWIPE_BOUND = true;

  const TAB_ORDER = ["today", "habits", "tasks", "dashboard", "rules"];
  const TAB_LABELS = { today: "🧭 اليوم", habits: "✅ العادات", tasks: "🎯 المهام", dashboard: "📊 القيادة", rules: "⚙️ الإدارة" };
  const DASH_SUBS = ["timeline", "cause", "offices", "balance", "finance", "tasks"];
  const DASH_SUB_LABELS = { timeline: "📈 المسار", cause: "🧠 السبب والنتيجة", offices: "🏛️ المكاتب", balance: "⚖️ التوازن", finance: "💰 المال", tasks: "🎯 المهام" };

  let pill = document.getElementById("v41SwipePill");
  if (!pill) {
    pill = document.createElement("div");
    pill.id = "v41SwipePill";
    pill.className = "v41-swipe-pill";
    pill.innerHTML = `<span id="v41SwipeTxt"></span><div class="v41-swipe-prog"><div class="v41-swipe-prog-fill" id="v41SwipeFill"></div></div><div class="v42-swipe-dots" id="v42SwipeDots"></div>`;
    document.body.appendChild(pill);
  }
  const pillTxt = document.getElementById("v41SwipeTxt");
  const pillFill = document.getElementById("v41SwipeFill");
  const pillDots = document.getElementById("v42SwipeDots");

  let sx = 0, sy = 0, startTs = 0;
  let tracking = false, activeMove = false;
  let loadedTargetKey = "", loadedTargetObj = null;
  let lastP = 0, lastDir = 1;

  function resolveSwipeTarget(step) {
    const scope = PREFS.swipeScope || "pages";
    if (scope === "subtabs" && STATE.tab === "dashboard") {
      const hidden = Array.isArray(PREFS.hiddenDashTabs) ? PREFS.hiddenDashTabs : [];
      const vis = DASH_SUBS.filter(k => !hidden.includes(k));
      const si = vis.indexOf(STATE.dashSubTab);
      if (si !== -1 && si + step >= 0 && si + step < vis.length) {
        const nextSub = vis[si + step];
        return { kind: "dashSub", key: nextSub, label: DASH_SUB_LABELS[nextSub] || nextSub };
      }
    }
    const idx = TAB_ORDER.indexOf(STATE.tab);
    if (idx === -1) return null;
    const loopOn = (PREFS.swipeLoop !== false);
    let ni = idx + step;
    if (loopOn) {
      ni = (ni + TAB_ORDER.length) % TAB_ORDER.length;
    } else if (ni < 0 || ni >= TAB_ORDER.length) {
      return null;
    }
    const nextTab = TAB_ORDER[ni];
    return { kind: "tab", key: nextTab, label: TAB_LABELS[nextTab] || nextTab, idx: ni, curIdx: idx };
  }

  function updatePillDots(curIdx, tgtIdx) {
    if (!pillDots) return;
    if (curIdx === undefined || tgtIdx === undefined) { pillDots.innerHTML = ""; return; }
    pillDots.innerHTML = TAB_ORDER.map((_, i) => `<span class="v42-sdot ${i===tgtIdx?'tgt':(i===curIdx?'cur':'')}"></span>`).join("");
  }

  document.addEventListener("touchstart", (e) => {
    if (_V42_ANIMATING || PREFS.swipeEnabled === false) { tracking = false; return; }
    if (!e.touches || e.touches.length !== 1) { tracking = false; return; }
    const t = e.target;
    if (document.body.classList.contains("v43-modal-open") || !t || t.closest(".modal-bg.show, .pin-overlay.show, .pattern-wrap, .svg-wrap, .mat14-wrap, .chips, .week-strip, .yr-cal-grid, .report-pre, .habit-row, [data-no-tab-swipe], input, textarea, select")) {
      tracking = false;
      return;
    }
    let scanEl = t;
    while (scanEl && scanEl !== document.body) {
      if (scanEl.scrollWidth > scanEl.clientWidth + 6) {
        const ovX = window.getComputedStyle(scanEl).overflowX;
        if (ovX === "auto" || ovX === "scroll") { tracking = false; return; }
      }
      scanEl = scanEl.parentElement;
    }
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    startTs = performance.now();
    const scope = PREFS.swipeScope || "pages";
    if (scope === "edge") {
      const vw = window.innerWidth || 400;
      if (sx > 44 && sx < vw - 44) { tracking = false; return; }
    }
    tracking = true;
    activeMove = false;
    loadedTargetKey = "";
    loadedTargetObj = null;
    lastP = 0;
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!tracking || !e.touches || !e.touches.length) return;
    const dx = e.touches[0].clientX - sx;
    const dy = e.touches[0].clientY - sy;

    if (!activeMove) {
      if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) {
        tracking = false;
        return;
      }
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        activeMove = true;
      } else {
        return;
      }
    }

    // Lock vertical scroll cleanly while dragging horizontally
    if (e.cancelable) e.preventDefault();

    const dir = dx >= 0 ? 1 : -1;
    const dirMode = PREFS.swipeDir || "rtl_natural";
    const step = dirMode === "rtl_natural" ? (dx >= 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
    const target = resolveSwipeTarget(step);

    const stage = document.getElementById("v42Stage");
    const cur = document.getElementById("mainView");
    const nxt = document.getElementById("v42NeighborPane");
    const W = Math.max(260, (stage && stage.clientWidth) || window.innerWidth || 380);
    const fx = PREFS.ultraPerfMode ? "ribbon" : (PREFS.pageTransitionEffect || "ribbon");

    if (!target) {
      pill.classList.remove("show");
      if (cur) cur.style.transform = `translate3d(${(dx * 0.16).toFixed(1)}px, 0, 0)`;
      if (nxt) nxt.style.display = "none";
      loadedTargetObj = null;
      lastP = 0;
      return;
    }

    const p = Math.min(1, Math.abs(dx) / W);
    lastP = p;
    lastDir = dir;
    loadedTargetObj = target;

    // Live 1:1 Neighbor Pane Rendering (only once per drag direction!)
    if (target.kind === "tab" && stage && cur && nxt) {
      if (loadedTargetKey !== target.key) {
        loadedTargetKey = target.key;
        nxt.innerHTML = renderTabRawHtmlV42(target.key);
        nxt.style.top = getStageNeighborTopV42() + "px";
        nxt.style.display = "block";
        stage.classList.add("v42-dragging");
      }
      applyPageTransitionFrameV42(cur, nxt, p, dir, fx, W);
    } else if (target.kind === "dashSub" && cur) {
      const pull = Math.max(-40, Math.min(40, dx * 0.35));
      cur.style.transform = `translate3d(${pull.toFixed(1)}px, 0, 0)`;
    }

    // Live indicator pill
    const pctVis = Math.min(100, Math.round((p / 0.28) * 100));
    if (pillTxt) pillTxt.textContent = (dx > 0 ? "→ " : "← ") + target.label;
    if (pillFill) pillFill.style.width = pctVis + "%";
    updatePillDots(target.curIdx, target.idx);
    pill.style.right = dx > 0 ? "12px" : "auto";
    pill.style.left = dx < 0 ? "12px" : "auto";
    pill.classList.add("show");
  }, { passive: false });

  function finishOrCancelDrag(endClientX) {
    pill.classList.remove("show");
    if (!tracking || !activeMove) {
      tracking = false; activeMove = false;
      return;
    }
    tracking = false;
    activeMove = false;

    const dx = endClientX - sx;
    const dt = Math.max(16, performance.now() - startTs);
    const velocity = Math.abs(dx) / dt; // px/ms
    const target = loadedTargetObj;
    const fx = PREFS.ultraPerfMode ? "ribbon" : (PREFS.pageTransitionEffect || "ribbon");
    const baseDur = Number(PREFS.transitionSpeedMs) || 260;

    if (!target) {
      resetStageStylesV42();
      return;
    }

    const shouldCommit = (lastP >= 0.26) || (Math.abs(dx) >= 44 && velocity >= 0.38);

    if (target.kind === "dashSub") {
      const cur = document.getElementById("mainView");
      if (cur) cur.style.transform = "";
      if (shouldCommit) {
        selectDashSubTab(target.key);
        hapticTap("light");
      }
      return;
    }

    if (shouldCommit) {
      document.querySelectorAll(".nav-item").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.tab === target.key);
      });
      const remDur = Math.max(110, Math.round(baseDur * (1 - lastP * 0.6)));
      hapticTap("light");
      animateStageProgressV42(lastP, 1, lastDir, fx, remDur, () => {
        STATE.tab = target.key;
        if (typeof recordLocalUsage === "function") recordLocalUsage("tab:" + target.key);
        resetStageStylesV42();
        syncTopbar();
        render();
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    } else {
      const backDur = Math.max(110, Math.round(baseDur * 0.65));
      animateStageProgressV42(lastP, 0, lastDir, fx, backDur, () => {
        resetStageStylesV42();
      });
    }
  }

  document.addEventListener("touchend", (e) => {
    const x = (e.changedTouches && e.changedTouches.length) ? e.changedTouches[0].clientX : sx;
    finishOrCancelDrag(x);
  }, { passive: true });

  document.addEventListener("touchcancel", () => {
    tracking = false; activeMove = false;
    pill.classList.remove("show");
    resetStageStylesV42();
  }, { passive: true });
}


// =========================================================================
// V47.0 NEON TITAN v4.0 — NATIVE AUDIO, VERSIONED NOTIFICATIONS, HAPTICS,
// 4-WIDGET STUDIO, 23-ICON LAUNCHER RECOVERY & 11-TOKEN COLOR PRESETS ENGINE
// =========================================================================
const NEON_TONES = [
  { id: "off11_chime_warm", label: "🎵 رنين دافئ (افتراضي)" },
  { id: "off11_bell_crystal", label: "🔔 جرس بلوري نقي" },
  { id: "off11_pulse_soft", label: "✨ نبضة لمسية ناعمة" },
  { id: "off11_alert_focus", label: "⏱️ تنبيه إنجاز التركيز" },
  { id: "off11_fajr_melody", label: "🌅 نغمة انطلاقة الفجر" },
  { id: "off11_error_low", label: "⚠️ نغمة تحذير منخفضة" },
  { id: "default", label: "📱 نغمة النظام الافتراضية" },
  { id: "silent", label: "🔇 صامت بدون صوت" }
];

const NEON_VIB_PATTERNS = [
  { id: "gentle", label: "ناعم (Gentle)", ms: [0, 22] },
  { id: "short", label: "نبضة قصيرة (Short)", ms: [0, 35] },
  { id: "double", label: "نبضتان (Double)", ms: [0, 45, 55, 55] },
  { id: "triple", label: "ثلاث نبضات (Triple)", ms: [0, 40, 45, 40, 45, 65] },
  { id: "long", label: "نبضة طويلة (Long)", ms: [0, 260] },
  { id: "strong", label: "تنبيه قوي (Strong)", ms: [0, 110, 60, 140] },
  { id: "heartbeat", label: "نبض مزدوج (Heartbeat)", ms: [0, 45, 70, 90, 180, 45, 70, 90] },
  { id: "custom", label: "مخصّص (Custom ms)", ms: [0, 45, 60, 90] }
];

let NEON_AUDIO_STATUS = null;
let NEON_VIB_CAPS = { hasVibrator: true, hasAmplitudeControl: false, apiLevel: 0, nativeChecked: false };
let NEON_ACTIVE_HTML_AUDIO = null;
let NEON_WIDGET_BREAKDOWN = { count: 0, medium: 0, compact: 0, large: 0, glass: 0 };

function getNeonAudioPlugin() {
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) return null;
  const P = cap.Plugins || {};
  return P.NeonAudioHaptics || null;
}

async function refreshNativeAudioAndVibCaps(showFeedback = false) {
  const plug = getNeonAudioPlugin();
  if (!plug) {
    NEON_AUDIO_STATUS = {
      ringerMode: "browser", musicVolume: 10, maxMusicVolume: 15,
      notificationVolume: 5, maxNotificationVolume: 7,
      dndActive: false, bluetoothConnected: false, wiredHeadset: false, apiLevel: 0
    };
    NEON_VIB_CAPS = {
      hasVibrator: !!(typeof navigator !== "undefined" && typeof navigator.vibrate === "function"),
      hasAmplitudeControl: false, apiLevel: 0, nativeChecked: false
    };
    if (showFeedback) showToast("وضع المتصفح: الفحص الكامل للصوت والهزّاز يعمل داخل تطبيق أندرويد");
    return;
  }
  try {
    if (typeof plug.getAudioStatus === "function") NEON_AUDIO_STATUS = await plug.getAudioStatus();
    if (typeof plug.getVibratorCapabilities === "function") {
      const vc = await plug.getVibratorCapabilities();
      NEON_VIB_CAPS = { ...vc, nativeChecked: true };
    }
    if (showFeedback) { showToast("✓ تم تحديث حالة الصوت والهزّاز من نظام أندرويد"); render(); }
  } catch (e) {
    logDiag("WARN", "Audio/Vib cap check failed: " + String(e && e.message ? e.message : e));
  }
}

function parseCustomVibTimings(str) {
  const parts = String(str || "0,45,60,90").split(/[\s,،]+/).map(x => parseInt(x, 10)).filter(n => !isNaN(n) && n >= 0 && n <= 1500);
  if (parts.length < 2) return [0, 45, 60, 90];
  return parts.slice(0, 12);
}

function playWebAudioSynthTone(toneId, vol01) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const map = {
      off11_chime_warm: [[523.25, 0, 0.32], [659.25, 0.14, 0.34], [783.99, 0.28, 0.45]],
      off11_bell_crystal: [[880, 0, 0.48], [1174.66, 0.16, 0.52]],
      off11_pulse_soft: [[622.25, 0, 0.12]],
      off11_alert_focus: [[698.46, 0, 0.24], [880, 0.22, 0.30], [1046.5, 0.44, 0.44]],
      off11_fajr_melody: [[440, 0, 0.36], [554.37, 0.2, 0.38], [659.25, 0.4, 0.42], [880, 0.62, 0.58]],
      off11_error_low: [[240, 0, 0.14], [185, 0.13, 0.20]]
    };
    const seq = map[toneId] || map.off11_chime_warm;
    const gainVal = Math.max(0.02, Math.min(0.45, (vol01 || 0.85) * 0.22));
    let maxEnd = 0.5;
    seq.forEach(([freq, st, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainVal, ctx.currentTime + st);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + st + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + st);
      osc.stop(ctx.currentTime + st + dur + 0.02);
      maxEnd = Math.max(maxEnd, st + dur + 0.08);
    });
    setTimeout(() => { try { ctx.close(); } catch (e) {} }, Math.ceil(maxEnd * 1000) + 120);
  } catch (e) {}
}

async function playNeonSound(category = "confirm", overrideTone = "") {
  if (PREFS.audioMasterOn === false) return { played: false, reason: "MASTER_OFF" };
  let toneId = overrideTone;
  if (!toneId) {
    if (category === "focus") toneId = PREFS.audioToneFocus || "off11_alert_focus";
    else if (category === "fajr") toneId = PREFS.audioToneFajr || "off11_fajr_melody";
    else if (category === "evening") toneId = PREFS.audioToneEvening || "off11_bell_crystal";
    else if (category === "finance") toneId = PREFS.audioToneFinance || "off11_chime_warm";
    else if (category === "error") toneId = PREFS.audioToneError || "off11_error_low";
    else if (category === "ui") toneId = "off11_pulse_soft";
    else toneId = PREFS.audioToneConfirm || "off11_chime_warm";
  }
  if (toneId === "silent") return { played: false, reason: "TONE_SILENT" };

  const vol = Math.max(0, Math.min(1, (Number(PREFS.audioVolumePct) || 85) / 100));
  const reps = category === "focus" ? Math.max(1, Math.min(3, Number(PREFS.audioRepeatCount) || 1)) : 1;

  if (toneId === "custom_user" && PREFS.audioCustomToneDataUrl) {
    try {
      stopNeonAudio();
      const aud = new Audio(PREFS.audioCustomToneDataUrl);
      aud.volume = vol;
      NEON_ACTIVE_HTML_AUDIO = aud;
      await aud.play();
      return { played: true, toneId: "custom_user" };
    } catch (e) { toneId = "off11_chime_warm"; }
  }

  const resolvedTone = toneId === "default" ? "off11_chime_warm" : toneId;
  const plug = getNeonAudioPlugin();
  if (plug && typeof plug.playTone === "function") {
    try {
      const usage = (category === "focus") ? "alarm" : ((category === "fajr" || category === "evening" || category === "finance") ? "notification" : "sonification");
      const res = await plug.playTone({ toneId: resolvedTone, volume: vol, respectSilent: PREFS.audioRespectSilent !== false, usage });
      if (reps > 1 && res && res.played) {
        for (let r = 1; r < reps; r++) {
          setTimeout(() => { plug.playTone({ toneId: resolvedTone, volume: vol, respectSilent: PREFS.audioRespectSilent !== false, usage }).catch(() => {}); }, r * 1150);
        }
      }
      return res || { played: true };
    } catch (e) {
      logDiag("WARN", "Native playTone fallback: " + String(e && e.message ? e.message : e));
    }
  }
  playWebAudioSynthTone(resolvedTone, vol);
  return { played: true, toneId: resolvedTone, mode: "webaudio" };
}

async function previewNeonTone(toneId) {
  const res = await playNeonSound("preview", toneId);
  if (res && res.played === false && res.reason === "RINGER_SILENT_OR_VIBRATE") {
    showToast("🔇 الهاتف في وضع الصامت/الاهتزاز — النظام يمنع تشغيل الصوت حالياً");
  } else if (res && res.played === false && res.reason === "MASTER_OFF") {
    showToast("🔇 أصوات التطبيق معطّلة من المفتاح الرئيسي أعلاه");
  }
}

function stopNeonAudio() {
  if (NEON_ACTIVE_HTML_AUDIO) {
    try { NEON_ACTIVE_HTML_AUDIO.pause(); NEON_ACTIVE_HTML_AUDIO.currentTime = 0; } catch (e) {}
    NEON_ACTIVE_HTML_AUDIO = null;
  }
  const plug = getNeonAudioPlugin();
  if (plug && typeof plug.stopAllAudio === "function") plug.stopAllAudio().catch(() => {});
}

function importCustomAudioFile(ev) {
  const file = ev && ev.target && ev.target.files && ev.target.files[0];
  if (!file) return;
  if (!file.type || !file.type.startsWith("audio/")) { showToast("⚠ اختر ملفاً صوتياً صالحاً (MP3 / WAV / OGG / M4A)"); return; }
  if (file.size > 1500000) { showToast("⚠ حجم الملف الصوتي كبير (الحد الأقصى 1.5 ميغابايت)"); return; }
  const reader = new FileReader();
  reader.onload = () => {
    PREFS.audioCustomToneDataUrl = String(reader.result || "");
    PREFS.audioCustomToneName = file.name.slice(0, 40);
    PREFS.audioToneFocus = "custom_user";
    savePrefs();
    showToast("✓ تم استيراد النغمة المخصّصة للتشغيل داخل التطبيق");
    render();
  };
  reader.onerror = () => showToast("⚠ تعذّرت قراءة الملف الصوتي");
  reader.readAsDataURL(file);
}

function resetNeonAudioDefaults() {
  PREFS.audioMasterOn = true; PREFS.audioUiClicks = false; PREFS.audioConfirmOn = true;
  PREFS.audioErrorOn = true; PREFS.audioFocusOn = true; PREFS.audioRespectSilent = true;
  PREFS.audioVolumePct = 85; PREFS.audioRepeatCount = 1;
  PREFS.audioToneConfirm = "off11_chime_warm"; PREFS.audioToneFocus = "off11_alert_focus";
  PREFS.audioToneFajr = "off11_fajr_melody"; PREFS.audioToneEvening = "off11_bell_crystal";
  PREFS.audioToneFinance = "off11_chime_warm"; PREFS.audioToneError = "off11_error_low";
  PREFS.audioCustomToneDataUrl = ""; PREFS.audioCustomToneName = "";
  savePrefs(); ensureNotifChannels(true);
  showToast("↺ تمت استعادة إعدادات الصوت الافتراضية"); render();
}

function playNeonVibration(category = "touch", patternId = "short", legacyKind = "light") {
  if (PREFS.hapticsEnabled === false) return;
  const plug = getNeonAudioPlugin();
  const customTimings = patternId === "custom" ? parseCustomVibTimings(PREFS.vibCustomTimings) : null;
  if (plug && typeof plug.vibratePattern === "function") {
    const opts = { patternId, category };
    if (customTimings) opts.customTimings = customTimings;
    if (NEON_VIB_CAPS.hasAmplitudeControl) opts.amplitude = Math.max(1, Math.min(255, Number(PREFS.vibAmplitude) || 180));
    plug.vibratePattern(opts).catch(() => {});
    return;
  }
  const hp = getNativeHapticsPlugin();
  if (hp) {
    try {
      if (legacyKind === "success" || legacyKind === "warning" || legacyKind === "error") hp.notification({ type: legacyKind.toUpperCase() }).catch(() => {});
      else hp.impact({ style: (patternId === "strong" || patternId === "long") ? "HEAVY" : (patternId === "double" ? "MEDIUM" : "LIGHT") }).catch(() => {});
      return;
    } catch (e) {}
  }
  try {
    if (navigator.vibrate) {
      const def = NEON_VIB_PATTERNS.find(p => p.id === patternId);
      navigator.vibrate(customTimings || (def ? def.ms : [0, 35]));
    }
  } catch (e) {}
}

function resetNeonVibDefaults() {
  PREFS.hapticsEnabled = true; PREFS.vibTouchOn = true; PREFS.vibNotifOn = true; PREFS.vibAlertOn = true;
  PREFS.vibTouchPattern = "gentle"; PREFS.vibConfirmPattern = "double"; PREFS.vibAlertPattern = "strong";
  PREFS.vibCustomTimings = "0,45,60,90"; PREFS.vibAmplitude = 180;
  savePrefs(); showToast("↺ تمت استعادة إعدادات الاهتزاز الافتراضية"); render();
}

async function openAndroidChannelSettings(baseId = "") {
  const plug = getNeonAudioPlugin();
  if (!plug || typeof plug.openChannelSettings !== "function") { showToast("إعدادات قنوات أندرويد متاحة داخل التطبيق المثبّت فقط"); return; }
  const actualId = baseId ? (ACTIVE_CHANNEL_IDS[baseId] || baseId) : "";
  try { await plug.openChannelSettings({ channelId: actualId }); }
  catch (e) { showToast("افتح إعدادات الهاتف ← التطبيقات ← ملف المتابعة ← الإشعارات"); }
}

function previewNotificationBanner(title, body, toneCategory = "fajr") {
  const el = document.getElementById("v47NotifBanner");
  if (el) {
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:3px;"><b style="font-size:12.5px;color:var(--primary);">${escHtml(title)}</b><span class="badge green">معاينة الآن</span></div><div class="small-note" style="color:var(--text);">${escHtml(body)}</div>`;
    el.classList.add("show");
    clearTimeout(window._v47BannerT);
    window._v47BannerT = setTimeout(() => el.classList.remove("show"), 3600);
  }
  playNeonSound(toneCategory);
  if (PREFS.vibNotifOn !== false) playNeonVibration("notification", PREFS.vibConfirmPattern || "double");
}

function resetNotifDefaultsV47() {
  PREFS.notifFajrOn = true; PREFS.notifFajrTime = "04:30";
  PREFS.notifEveningOn = true; PREFS.notifEveningTime = "22:45";
  PREFS.notifReviewOn = true; PREFS.notifReviewTime = "15:00";
  PREFS.notifSpend24hOn = true; PREFS.notifFocusDoneOn = true;
  PREFS.notifFajrVib = true; PREFS.notifEveningVib = true; PREFS.notifFocusVib = true; PREFS.notifFinanceVib = true;
  PREFS.notifImportance = 4; PREFS.notifInAppBanner = true;
  savePrefs(); ensureNotifChannels(true);
  showToast("↺ تمت استعادة إعدادات الإشعارات الافتراضية"); render();
}

async function resetHomeLauncherDefault() {
  const plug = getLauncherSwitchPlugin();
  if (!plug) {
    PREFS.activeLauncherAlias = "Launcher1";
    if (PREFS.syncInternalWithLauncher) { PREFS.appIconId = "badge11"; PREFS.customLogoDataUrl = ""; PREFS.appTitle = "المكاتب 11"; }
    savePrefs(); showToast("↺ تمت استعادة الأيقونة الأصلية (معاينة داخلية)"); render();
    return;
  }
  const ok = await uiConfirmAsync("استعادة أيقونة التطبيق الأصلية «المكاتب 11» على الشاشة الرئيسية؟", { title: "↺ استعادة الأيقونة الأصلية", okText: "نعم، استعد" });
  if (!ok) return;
  try {
    if (typeof plug.resetDefault === "function") await plug.resetDefault();
    else await plug.setAlias({ alias: "Launcher1" });
    PREFS.activeLauncherAlias = "Launcher1";
    savePrefs(); showToast("✓ تمت استعادة الأيقونة الأصلية بنجاح"); render();
  } catch (e) { showToast("⚠ تعذّرت استعادة الأيقونة: " + String(e && e.message ? e.message : e)); }
}

function pinCustomIconAsShortcut(ev) {
  const file = ev && ev.target && ev.target.files && ev.target.files[0];
  if (!file) return;
  if (!file.type || !/^image\/(png|jpeg|webp)$/.test(file.type)) { showToast("⚠ اختر صورة PNG أو JPG أو WebP فقط"); return; }
  if (file.size > 4000000) { showToast("⚠ حجم الصورة كبير جداً (الحد الأقصى 4 ميغابايت)"); return; }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = async () => {
      if (img.width < 64 || img.height < 64) { showToast("⚠ دقة الصورة منخفضة جداً (64×64 على الأقل)"); return; }
      const pngPack = (typeof v49CompressLogoCanvas === "function") ? v49CompressLogoCanvas(img, true) : null;
      const webpPack = (typeof v49CompressLogoCanvas === "function") ? v49CompressLogoCanvas(img, false) : null;
      const cvs = document.createElement("canvas");
      cvs.width = 256; cvs.height = 256;
      const minSide = Math.min(img.width, img.height);
      cvs.getContext("2d").drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, 256, 256);
      const dataUrl = pngPack ? pngPack.dataUrl : cvs.toDataURL("image/png");
      PREFS.customLogoDataUrl = webpPack ? webpPack.dataUrl : dataUrl; savePrefs();
      const plug = getLauncherSwitchPlugin();
      if (plug && typeof plug.pinCustomIconShortcut === "function") {
        try {
          const res = await plug.pinCustomIconShortcut({ label: PREFS.appTitle || "المكاتب 11", base64Png: dataUrl });
          if (res && res.supported && res.pinned) showToast("📌 ظهرت نافذة تثبيت الاختصار بصورتك المخصّصة على الشاشة الرئيسية!");
          else showToast("✓ حُفظت الصورة داخلياً (مشغّل الهاتف لا يدعم تثبيت الاختصارات البرمجية)");
        } catch (e) { showToast("✓ حُفظت الصورة كشعار داخلي — تعذّر التثبيت الخارجي"); }
      } else {
        showToast("✓ تم اعتماد صورتك كشعار داخلي (تثبيت الاختصار الخارجي يعمل داخل أندرويد)");
      }
      render();
    };
    img.onerror = () => showToast("⚠ ملف الصورة تالف أو غير صالح");
    img.src = String(reader.result || "");
  };
  reader.readAsDataURL(file);
}

const V47_COLOR_TOKENS_META = [
  ["primary", "اللون الرئيسي"], ["accent", "اللون الثانوي"], ["bg", "لون الخلفية"], ["card", "لون البطاقات"],
  ["cardAlt", "لون البطاقات الفرعية"], ["text", "لون النصوص"], ["muted", "النص الثانوي"], ["border", "لون الحدود"],
  ["green", "لون الإنجاز"], ["red", "لون التنبيه"], ["blue", "لون المؤشرات"]
];

function getCurrentComputedHex(cssVar, fallback) {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
    if (/^#[0-9a-fA-F]{6}$/.test(v)) return v;
  } catch (e) {}
  return fallback;
}

function setCustomColorToken(key, hexVal) {
  if (!PREFS.customTokens || typeof PREFS.customTokens !== "object") PREFS.customTokens = {};
  PREFS.customTokens[key] = hexVal;
  PREFS.customTokensEnabled = true;
  PREFS.uiStylePreset = "classic_palette";
  savePrefs();
}

function resetCustomColorTokens() {
  PREFS.customTokensEnabled = false; PREFS.customTokens = {};
  savePrefs(); showToast("↺ تمت استعادة رموز الألوان الافتراضية للسمة"); render();
}

function captureCurrentThemeSnapshot(name) {
  return {
    id: "TP_" + Date.now(), name: String(name || "قالب مخصص").trim().slice(0, 36), createdAt: getTodayISO(),
    data: {
      theme: PREFS.theme, palette: PREFS.palette, uiStylePreset: PREFS.uiStylePreset,
      barStylePreset: PREFS.barStylePreset, cardStylePreset: PREFS.cardStylePreset,
      font3dMode: PREFS.font3dMode, fontFamilyKey: PREFS.fontFamilyKey, fontScalePct: PREFS.fontScalePct,
      cardRadiusPx: PREFS.cardRadiusPx, depth3dPct: PREFS.depth3dPct,
      customTokensEnabled: !!PREFS.customTokensEnabled, customTokens: JSON.parse(JSON.stringify(PREFS.customTokens || {}))
    }
  };
}

function saveNewThemePreset() {
  const inp = document.getElementById("v47PresetNameInp");
  const name = (inp && inp.value || "").trim() || ("قالب " + ((PREFS.savedThemePresets || []).length + 1));
  if (!Array.isArray(PREFS.savedThemePresets)) PREFS.savedThemePresets = [];
  PREFS.savedThemePresets.unshift(captureCurrentThemeSnapshot(name));
  savePrefs(); hapticTap("success"); showToast(`✓ تم حفظ القالب «${name}»`); render();
}

function applySavedThemePreset(pid) {
  const item = (PREFS.savedThemePresets || []).find(x => x.id === pid);
  if (!item || !item.data) return;
  Object.assign(PREFS, JSON.parse(JSON.stringify(item.data)));
  savePrefs(); hapticTap("success"); showToast(`🎨 تم تطبيق القالب «${item.name}»`); render();
}

function duplicateSavedThemePreset(pid) {
  const item = (PREFS.savedThemePresets || []).find(x => x.id === pid);
  if (!item) return;
  const copy = JSON.parse(JSON.stringify(item));
  copy.id = "TP_" + Date.now();
  copy.name = (item.name + " (نسخة)").slice(0, 36);
  PREFS.savedThemePresets.unshift(copy);
  savePrefs(); showToast("📋 تم تكرار القالب"); render();
}

function renameSavedThemePreset(pid) {
  const item = (PREFS.savedThemePresets || []).find(x => x.id === pid);
  if (!item) return;
  openEditorModal("✏️ إعادة تسمية القالب", `
    <div class="field-group"><label class="flbl">الاسم الجديد</label><input type="text" id="v47RenPresetInp" value="${escHtml(item.name)}" maxlength="36"></div>
    <button type="button" class="btn green full" onclick="commitRenameThemePreset('${pid}')">💾 حفظ الاسم</button>
  `);
}

function commitRenameThemePreset(pid) {
  const v = (document.getElementById("v47RenPresetInp").value || "").trim();
  if (!v) return;
  const it = (PREFS.savedThemePresets || []).find(x => x.id === pid);
  if (it) { it.name = v; savePrefs(); closeEditorModal(); showToast("✓ تم تغيير الاسم"); render(); }
}

function deleteSavedThemePreset(pid) {
  const item = (PREFS.savedThemePresets || []).find(x => x.id === pid);
  if (!item) return;
  uiConfirm(`حذف القالب المحفوظ «${item.name}»؟`, () => {
    PREFS.savedThemePresets = (PREFS.savedThemePresets || []).filter(x => x.id !== pid);
    savePrefs(); showToast("🗑️ تم حذف القالب"); render();
  }, { title: "🗑️ حذف قالب تصميم", okText: "نعم، احذف" });
}

function exportThemePrefsJson() {
  const snap = captureCurrentThemeSnapshot(PREFS.appTitle || "تخصيصاتي");
  const text = JSON.stringify({ _off11ThemeExport: "v47", preset: snap }, null, 2);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast("📋 تم نسخ إعدادات التصميم JSON للحافظة")).catch(() => showToast("تعذّر النسخ التلقائي"));
  } else {
    openEditorModal("📤 تصدير إعدادات التصميم", `<textarea rows="8" style="direction:ltr;">${escHtml(text)}</textarea>`);
  }
}

function openImportThemePrefsModal() {
  openEditorModal("📥 استيراد إعدادات تصميم JSON", `
    <div class="small-note" style="margin-bottom:8px;">الصق كود JSON المصدّر سابقاً لاستعادة القالب والألوان بأمان:</div>
    <textarea id="v47ImpThemeTa" rows="7" style="direction:ltr;" placeholder='{"_off11ThemeExport":"v47",...}'></textarea>
    <button type="button" class="btn green full" style="margin-top:8px;" onclick="runImportThemePrefsJson()">📥 استيراد وتطبيق</button>
  `);
}

function runImportThemePrefsJson() {
  try {
    const raw = (document.getElementById("v47ImpThemeTa").value || "").trim();
    const obj = JSON.parse(raw);
    if (!obj || obj._off11ThemeExport !== "v47" || !obj.preset || !obj.preset.data) { showToast("⚠ صيغة ملف التصميم غير صالحة"); return; }
    if (!Array.isArray(PREFS.savedThemePresets)) PREFS.savedThemePresets = [];
    const imported = obj.preset; imported.id = "TP_" + Date.now();
    PREFS.savedThemePresets.unshift(imported);
    Object.assign(PREFS, imported.data);
    savePrefs(); closeEditorModal(); showToast("✓ تم استيراد القالب وتطبيقه بنجاح"); render();
  } catch (e) { showToast("⚠ خطأ في قراءة JSON — تأكد من اكتمال النص"); }
}

function renderColorsAndPresetsStudio() {
  const isDark = getEffectiveDarkMode();
  const presets = PREFS.savedThemePresets || [];
  return `<div class="card" style="border-right:4px solid var(--accent);">
    <div class="card-head">
      <h3 class="card-title">🌈 محرك الألوان الشامل (11 رمز لون)</h3>
      <button type="button" class="btn xs secondary" onclick="toggleTheme()">${isDark ? '☀️ نهاري' : '🌙 ليلي'}</button>
    </div>
    <label class="notif-toggle" style="margin-bottom:9px;">
      <input type="checkbox" ${PREFS.customTokensEnabled?'checked':''} onchange="PREFS.customTokensEnabled=this.checked;if(this.checked)PREFS.uiStylePreset='classic_palette';savePrefs();render()">
      <span>تفعيل تخصيص رموز الألوان الـ 11 (يُطبّق بتناسق على كل الشاشات)</span>
    </label>
    <div class="v47-color-grid">
      ${V47_COLOR_TOKENS_META.map(([k, lbl]) => {
        const cssMap = { primary:"--primary", accent:"--accent", bg:"--bg", card:"--card", cardAlt:"--card-alt", text:"--text", muted:"--muted", border:"--border", green:"--green", red:"--red", blue:"--blue" };
        const val = (PREFS.customTokens && PREFS.customTokens[k]) || getCurrentComputedHex(cssMap[k], "#B45309");
        return `<div class="v47-color-item"><span>${lbl}</span><input type="color" value="${escHtml(val)}" onchange="setCustomColorToken('${k}',this.value)"></div>`;
      }).join("")}
    </div>
    <button type="button" class="btn xs secondary full" onclick="resetCustomColorTokens()">↺ استعادة ألوان السمة الافتراضية</button>
  </div>
  <div class="card" style="border-right:4px solid var(--green);">
    <div class="card-head">
      <h3 class="card-title">💾 القوالب المحفوظة (Custom Presets)</h3>
      <span class="badge green">${presets.length} محفوظ</span>
    </div>
    <div class="row-flex" style="margin-bottom:9px;">
      <input type="text" id="v47PresetNameInp" placeholder="اسم القالب الجديد (مثال: وضع الفجر الهادئ)..." style="flex:3;">
      <button type="button" class="btn sm green" style="flex:1;" onclick="saveNewThemePreset()">💾 حفظ</button>
    </div>
    ${presets.length ? presets.map(pr => `
      <div class="list-item" style="cursor:default;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <b>🎨 ${escHtml(pr.name)}</b><span class="small-note">${escHtml(pr.createdAt || "")}</span>
        </div>
        <div class="item-actions">
          <button type="button" class="btn xs green" onclick="applySavedThemePreset('${pr.id}')">✓ تطبيق</button>
          <button type="button" class="btn xs secondary" onclick="duplicateSavedThemePreset('${pr.id}')">📋 تكرار</button>
          <button type="button" class="btn xs secondary" onclick="renameSavedThemePreset('${pr.id}')">✏️ تسمية</button>
          <button type="button" class="btn xs red" onclick="deleteSavedThemePreset('${pr.id}')">🗑️</button>
        </div>
      </div>
    `).join("") : `<div class="small-note" style="margin-bottom:8px;">لم تحفظ قوالب مخصصة بعد — خصّص الألوان والبطاقات واضغط «حفظ».</div>`}
    <div class="row-flex" style="margin-top:8px;">
      <button type="button" class="btn xs secondary" onclick="exportThemePrefsJson()">📤 تصدير JSON</button>
      <button type="button" class="btn xs secondary" onclick="openImportThemePrefsModal()">📥 استيراد JSON</button>
    </div>
  </div>`;
}

function renderNeonAudioHapticsWidgetHub() {
  const hTab = STATE.audioHubTab || "audio";
  const isNative = !!getNeonAudioPlugin();
  const st = NEON_AUDIO_STATUS || {};
  const ringerAr = st.ringerMode === "silent" ? "🔇 صامت" : (st.ringerMode === "vibrate" ? "📳 اهتزاز فقط" : (st.ringerMode === "normal" ? "🔊 عادي" : "متصفح"));

  let html = `<div class="card" style="border-right:4px solid var(--accent);">
    <div class="card-head" style="margin-bottom:8px;">
      <h3 class="card-title">🔊 مركز الصوت والإشعارات والاهتزاز والودجات</h3>
      <span class="badge ${isNative?'green':'blue'}">${isNative ? 'أندرويد أصلي ✓' : 'وضع المعاينة'}</span>
    </div>
    <div class="v47-panel-tabs">
      <button type="button" class="v47-pt-btn ${hTab==='audio'?'active':''}" onclick="STATE.audioHubTab='audio';render()">🎵 النظام الصوتي</button>
      <button type="button" class="v47-pt-btn ${hTab==='notifs'?'active':''}" onclick="STATE.audioHubTab='notifs';render()">🔔 الإشعارات والقنوات</button>
      <button type="button" class="v47-pt-btn ${hTab==='vib'?'active':''}" onclick="STATE.audioHubTab='vib';render()">📳 الاهتزاز واللمس</button>
      <button type="button" class="v47-pt-btn ${hTab==='widgets'?'active':''}" onclick="STATE.audioHubTab='widgets';render()">🧩 استوديو الودجات (4)</button>
    </div>
  </div>`;

  if (hTab === "audio") {
    const toneOptions = (sel, allowCustom = false) => {
      const list = [...NEON_TONES];
      if (allowCustom && PREFS.audioCustomToneDataUrl) list.unshift({ id: "custom_user", label: "📂 نغمتي: " + (PREFS.audioCustomToneName || "ملف مخصص") });
      return list.map(t => `<option value="${t.id}" ${sel===t.id?'selected':''}>${escHtml(t.label)}</option>`).join("");
    };
    const vol = Number(PREFS.audioVolumePct ?? 85);
    const rep = Number(PREFS.audioRepeatCount || 1);

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🩺 تشخيص صوت النظام الفعلي</h3>
        <button type="button" class="btn xs secondary" onclick="refreshNativeAudioAndVibCaps(true)">🔄 فحص الآن</button>
      </div>
      <div class="v47-status-grid">
        <div class="v47-stat-chip"><span>وضع الرنين</span><b>${ringerAr}</b></div>
        <div class="v47-stat-chip"><span>عدم الإزعاج (DND)</span><b>${st.dndActive ? '⛔ نشط (قد يكتم الصوت)' : '✓ غير مفعّل'}</b></div>
        <div class="v47-stat-chip"><span>صوت الوسائط / الإشعار</span><b class="bidi-ltr">${st.musicVolume ?? '—'}/${st.maxMusicVolume ?? '—'} • ${st.notificationVolume ?? '—'}/${st.maxNotificationVolume ?? '—'}</b></div>
        <div class="v47-stat-chip"><span>الإخراج الصوتي</span><b>${st.bluetoothConnected ? '🎧 بلوتوث' : (st.wiredHeadset ? '🎧 سماعة سلكية' : '🔊 مكبّر الهاتف')}</b></div>
      </div>
      ${(st.ringerMode === "silent" || st.ringerMode === "vibrate" || st.dndActive) ? `<div class="shield-box">⚠ النظام حالياً في وضع صامت أو عدم إزعاج؛ يحترم التطبيق إعدادات أندرويد ولا يتجاوزها. ارفع صوت الإشعارات من أزرار الهاتف لسماع التنبيهات.</div>` : ""}
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">🎛️ التحكم الشامل بالأصوات</h3>
        <button type="button" class="btn xs secondary" onclick="resetNeonAudioDefaults()">↺ افتراضي</button>
      </div>
      <label class="notif-toggle" style="margin-bottom:7px;"><input type="checkbox" ${PREFS.audioMasterOn!==false?'checked':''} onchange="PREFS.audioMasterOn=this.checked;savePrefs();ensureNotifChannels(true);render()"><span><b>تفعيل أصوات التطبيق (المفتاح الرئيسي)</b></span></label>
      <label class="notif-toggle" style="margin-bottom:6px;"><input type="checkbox" ${PREFS.audioConfirmOn!==false?'checked':''} onchange="PREFS.audioConfirmOn=this.checked;savePrefs()"><span>أصوات التأكيد والنجاح</span></label>
      <label class="notif-toggle" style="margin-bottom:6px;"><input type="checkbox" ${PREFS.audioFocusOn!==false?'checked':''} onchange="PREFS.audioFocusOn=this.checked;savePrefs();ensureNotifChannels(true)"><span>صوت انتهاء مؤقت التركيز</span></label>
      <label class="notif-toggle" style="margin-bottom:6px;"><input type="checkbox" ${PREFS.audioErrorOn!==false?'checked':''} onchange="PREFS.audioErrorOn=this.checked;savePrefs()"><span>أصوات التنبيه بالأخطاء</span></label>
      <label class="notif-toggle" style="margin-bottom:6px;"><input type="checkbox" ${PREFS.audioUiClicks===true?'checked':''} onchange="PREFS.audioUiClicks=this.checked;savePrefs()"><span>نقرة خفيفة عند التفاعل مع الأزرار (اختياري)</span></label>
      <label class="notif-toggle" style="margin-bottom:10px;"><input type="checkbox" ${PREFS.audioRespectSilent!==false?'checked':''} onchange="PREFS.audioRespectSilent=this.checked;savePrefs()"><span>احترام وضع الصامت والاهتزاز في الهاتف تلقائياً</span></label>

      <div class="field-group">
        <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>مستوى الصوت الداخلي</span><span id="v47VolLbl">${vol}%</span></div>
        <input type="range" min="10" max="100" step="5" value="${vol}" oninput="PREFS.audioVolumePct=Number(this.value);savePrefs();var l=document.getElementById('v47VolLbl');if(l)l.textContent=this.value+'%';">
      </div>
      <label class="flbl">تكرار نغمة انتهاء التركيز</label>
      <div class="seg" style="margin-bottom:10px;">
        ${[1,2,3].map(r => `<button type="button" class="${rep===r?'active':''}" onclick="PREFS.audioRepeatCount=${r};savePrefs();render()">${r} ${r===1?'مرة':'مرات'}</button>`).join("")}
      </div>

      <div class="divider"></div>
      <div style="font-weight:800;font-size:12px;margin-bottom:6px;color:var(--primary);">🎼 اختيار النغمة حسب نوع الحدث (مع استعراض فوري)</div>
      ${[
        ["audioToneConfirm", "تأكيد الإنجاز", false],
        ["audioToneFocus", "مؤقت التركيز", true],
        ["audioToneFajr", "إشعار الفجر", false],
        ["audioToneEvening", "إشعار المساء والمراجعة", false],
        ["audioToneFinance", "إشعار بيت المال (24س)", false],
        ["audioToneError", "تنبيه الأخطاء", false]
      ].map(([pk, lbl, allowC]) => `
        <div class="v47-tone-row">
          <span style="font-size:11.5px;font-weight:700;min-width:94px;">${lbl}</span>
          <select onchange="PREFS.${pk}=this.value;savePrefs();ensureNotifChannels(true)">${toneOptions(PREFS[pk], allowC)}</select>
          <button type="button" class="btn xs secondary" onclick="previewNeonTone(PREFS.${pk})">▶</button>
        </div>
      `).join("")}

      <div class="divider"></div>
      <div class="row-flex">
        <label class="btn xs blue" style="cursor:pointer;">
          📂 استيراد نغمة من الجهاز
          <input type="file" accept="audio/*" style="display:none;" onchange="importCustomAudioFile(event)">
        </label>
        <button type="button" class="btn xs red" onclick="stopNeonAudio();showToast('⏹ تم إيقاف الصوت')">⏹ إيقاف الصوت</button>
      </div>
    </div>`;
  } else if (hTab === "notifs") {
    const imp = Number(PREFS.notifImportance || 4);
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🔔 مركز الإشعارات والقنوات المُرقّمة</h3>
        <button type="button" class="btn xs secondary" onclick="resetNotifDefaultsV47()">↺ افتراضي</button>
      </div>
      <div class="small-note" style="margin-bottom:9px;">كل تغيير في الصوت أو الاهتزاز أو الأهمية يُنشئ قناة أندرويد جديدة مُرقّمة الإصدار ويحذف القناة القديمة تلقائياً (تجاوزاً لقيد ثبات القنوات في Android 8+).</div>

      <label class="notif-toggle" style="margin-bottom:8px;">
        <input type="checkbox" ${PREFS.notifEnabled?'checked':''} onchange="PREFS.notifEnabled=this.checked;savePrefs();saveAndScheduleNotifications(false);render()">
        <span><b>تفعيل الإشعارات المجدولة (الفجر / المساء / المراجعة)</b></span>
      </label>
      <label class="notif-toggle" style="margin-bottom:9px;">
        <input type="checkbox" ${PREFS.notifInAppBanner!==false?'checked':''} onchange="PREFS.notifInAppBanner=this.checked;savePrefs()">
        <span>عرض لافتة إشعار أنيقة داخل التطبيق عند التجربة والتنبيه</span>
      </label>

      <label class="flbl">مستوى أهمية قنوات الإشعارات (Android Importance)</label>
      <div class="seg" style="margin-bottom:10px;">
        <button type="button" class="${imp===4?'active':''}" onclick="PREFS.notifImportance=4;savePrefs();ensureNotifChannels(true);render()">عالية (منبثق + صوت)</button>
        <button type="button" class="${imp===3?'active':''}" onclick="PREFS.notifImportance=3;savePrefs();ensureNotifChannels(true);render()">متوسطة (صوت)</button>
        <button type="button" class="${imp===2?'active':''}" onclick="PREFS.notifImportance=2;savePrefs();ensureNotifChannels(true);render()">منخفضة (هادئ)</button>
      </div>

      <div class="divider"></div>
      <div style="font-weight:800;font-size:12px;margin-bottom:6px;color:var(--primary);">📳 تحكم الاهتزاز المستقل لكل فئة إشعارات</div>
      ${[
        ["notifFajrVib", "🌅 اهتزاز قناة الفجر", "off11_fajr"],
        ["notifEveningVib", "🌙 اهتزاز قناة المساء والمراجعة", "off11_evening"],
        ["notifFocusVib", "⏱️ اهتزاز قناة مؤقت التركيز", "off11_focus"],
        ["notifFinanceVib", "💰 اهتزاز قناة بيت المال (24س)", "off11_finance"]
      ].map(([pk, lbl, cid]) => `
        <div class="v47-tone-row">
          <label class="notif-toggle"><input type="checkbox" ${PREFS[pk]!==false?'checked':''} onchange="PREFS.${pk}=this.checked;savePrefs();ensureNotifChannels(true)"><span>${lbl}</span></label>
          <button type="button" class="btn xs secondary" onclick="openAndroidChannelSettings('${cid}')">⚙️ القناة</button>
        </div>
      `).join("")}

      <div class="divider"></div>
      <div class="row-flex" style="margin-bottom:7px;">
        <button type="button" class="btn green sm" onclick="ensureNotifChannels(true).then(()=>saveAndScheduleNotifications(false)).then(()=>showToast('✓ تم تحديث القنوات وإعادة الجدولة'))">🔄 تطبيق وجدولة</button>
        <button type="button" class="btn blue sm" onclick="previewNotificationBanner('🌅 معاينة إشعار الفجر','اضغط هنا لفتح العادات مباشرة (مرتبط بالقناة المُرقّمة)','fajr')">👁️ معاينة لافتة</button>
      </div>
      <div class="row-flex">
        <button type="button" class="btn secondary sm" onclick="sendTestNotification5s()">🧪 إشعار حقيقي (5ث)</button>
        <button type="button" class="btn secondary sm" onclick="openAndroidChannelSettings('')">⚙️ إعدادات النظام</button>
      </div>
    </div>`;
  } else if (hTab === "vib") {
    const hasVib = NEON_VIB_CAPS.hasVibrator;
    const hasAmp = NEON_VIB_CAPS.hasAmplitudeControl;
    const patOpts = (sel) => NEON_VIB_PATTERNS.map(p => `<option value="${p.id}" ${sel===p.id?'selected':''}>${escHtml(p.label)}</option>`).join("");

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">📳 محرك الاهتزاز والاستجابة اللمسية</h3>
        <button type="button" class="btn xs secondary" onclick="resetNeonVibDefaults()">↺ افتراضي</button>
      </div>
      <div class="v47-status-grid">
        <div class="v47-stat-chip"><span>محرك الاهتزاز</span><b>${hasVib ? '✓ متوفر في الجهاز' : '⛔ غير متوفر'}</b></div>
        <div class="v47-stat-chip"><span>التحكم بالشدة (Amplitude)</span><b>${hasAmp ? '✓ مدعوم عتادياً' : 'ثابت (قيد العتاد/النظام)'}</b></div>
      </div>

      <label class="notif-toggle" style="margin-bottom:7px;"><input type="checkbox" ${PREFS.hapticsEnabled!==false?'checked':''} onchange="PREFS.hapticsEnabled=this.checked;savePrefs();render()"><span><b>تفعيل الاهتزاز العام في التطبيق</b></span></label>
      <label class="notif-toggle" style="margin-bottom:6px;"><input type="checkbox" ${PREFS.vibTouchOn!==false?'checked':''} onchange="PREFS.vibTouchOn=this.checked;savePrefs()"><span>اهتزاز التفاعلات والأزرار داخل التطبيق</span></label>
      <label class="notif-toggle" style="margin-bottom:6px;"><input type="checkbox" ${PREFS.vibNotifOn!==false?'checked':''} onchange="PREFS.vibNotifOn=this.checked;savePrefs();ensureNotifChannels(true)"><span>اهتزاز الإشعارات المجدولة</span></label>
      <label class="notif-toggle" style="margin-bottom:10px;"><input type="checkbox" ${PREFS.vibAlertOn!==false?'checked':''} onchange="PREFS.vibAlertOn=this.checked;savePrefs();ensureNotifChannels(true)"><span>اهتزاز التنبيهات القوية ومؤقت التركيز</span></label>

      ${hasAmp ? `<div class="field-group">
        <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>شدة محرك الاهتزاز (1–255)</span><span id="v47AmpLbl">${Number(PREFS.vibAmplitude||180)}</span></div>
        <input type="range" min="30" max="255" step="15" value="${Number(PREFS.vibAmplitude||180)}" oninput="PREFS.vibAmplitude=Number(this.value);savePrefs();var l=document.getElementById('v47AmpLbl');if(l)l.textContent=this.value;">
      </div>` : `<div class="small-note" style="margin-bottom:9px;">ملاحظة: لا يُعرض شريط شدة المحرك لأن الجهاز الحالي أو المتصفح لا يتيح واجهة <code>hasAmplitudeControl</code>.</div>`}

      <div class="v47-tone-row">
        <span style="font-size:11.5px;font-weight:700;min-width:96px;">نمط اللمس</span>
        <select onchange="PREFS.vibTouchPattern=this.value;savePrefs()">${patOpts(PREFS.vibTouchPattern || "gentle")}</select>
        <button type="button" class="btn xs secondary" onclick="playNeonVibration('touch', PREFS.vibTouchPattern||'gentle')">اختبار</button>
      </div>
      <div class="v47-tone-row">
        <span style="font-size:11.5px;font-weight:700;min-width:96px;">نمط الإشعار/التأكيد</span>
        <select onchange="PREFS.vibConfirmPattern=this.value;savePrefs();ensureNotifChannels(true)">${patOpts(PREFS.vibConfirmPattern || "double")}</select>
        <button type="button" class="btn xs secondary" onclick="playNeonVibration('notification', PREFS.vibConfirmPattern||'double')">اختبار</button>
      </div>
      <div class="v47-tone-row">
        <span style="font-size:11.5px;font-weight:700;min-width:96px;">نمط التنبيه القوي</span>
        <select onchange="PREFS.vibAlertPattern=this.value;savePrefs();ensureNotifChannels(true)">${patOpts(PREFS.vibAlertPattern || "strong")}</select>
        <button type="button" class="btn xs secondary" onclick="playNeonVibration('alarm', PREFS.vibAlertPattern||'strong')">اختبار</button>
      </div>

      <div class="field-group" style="margin-top:9px;">
        <label class="flbl">نمط مخصّص بالمللي ثانية (تأخير، اهتزاز، توقف، اهتزاز...)</label>
        <div class="row-flex">
          <input type="text" style="flex:3;direction:ltr;" value="${escHtml(PREFS.vibCustomTimings || '0,45,60,90')}" onchange="PREFS.vibCustomTimings=this.value;savePrefs()">
          <button type="button" class="btn xs green" style="flex:1;" onclick="playNeonVibration('alarm','custom')">▶ تجربة</button>
        </div>
      </div>
    </div>`;
  } else {
    const wt = PREFS.widgetTheme || "dark_amber";
    const wp = buildWidgetPayload();
    const wThemes = [
      ["dark_amber", "عنبري داكن"], ["emerald", "زمردي"],
      ["navy", "كحلي"], ["light", "فاتح عاجي"], ["glass", "زجاجي شفاف"]
    ];
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🧩 تخصيص الودجات الأربعة (Android Home Widgets)</h3>
        <button type="button" class="btn xs secondary" onclick="refreshWidgetStatus(true)">🔄 مزامنة الآن</button>
      </div>
      <div class="small-note" style="margin-bottom:8px;">التحديث يتم فوراً عند كل تعديل للبيانات أو الإعدادات + استعادة تلقائية بعد إعادة تشغيل الهاتف (<code>OfficesBootReceiver</code>)، دون استنزاف البطارية.</div>

      <label class="flbl">سمة خلفية الودجت</label>
      <div class="chips" style="margin-bottom:9px;">
        ${wThemes.map(([k, lbl]) => `<button type="button" class="chip ${wt===k?'active':''}" onclick="PREFS.widgetTheme='${k}';savePrefs();syncNativeWidgetSummary(true);render()">${lbl}</button>`).join("")}
      </div>
      <label class="notif-toggle" style="margin-bottom:5px;"><input type="checkbox" ${PREFS.widgetShowHijri!==false?'checked':''} onchange="PREFS.widgetShowHijri=this.checked;savePrefs();syncNativeWidgetSummary(true);render()"><span>إظهار التاريخ الهجري في الودجت</span></label>
      <label class="notif-toggle" style="margin-bottom:5px;"><input type="checkbox" ${PREFS.widgetShowPriority!==false?'checked':''} onchange="PREFS.widgetShowPriority=this.checked;savePrefs();syncNativeWidgetSummary(true);render()"><span>إظهار سطر «الأولوية الأعلى اليوم»</span></label>
      <label class="notif-toggle" style="margin-bottom:10px;"><input type="checkbox" ${PREFS.widgetShowButtons!==false?'checked':''} onchange="PREFS.widgetShowButtons=this.checked;savePrefs();syncNativeWidgetSummary(true);render()"><span>إظهار أزرار التشغيل السريع (تسجيل 30ث / تركيز / المهام)</span></label>

      <div class="v47-widget-card">
        <div style="display:flex;justify-content:space-between;align-items:center;"><b>1) الويدجت المصغّر (2×1 Compact)</b><span class="badge muted">مضاف: ${NEON_WIDGET_BREAKDOWN.compact || 0}</span></div>
        <div class="v47-widget-mock w-${wt}" style="display:flex;align-items:center;justify-content:space-between;">
          <div><div style="font-size:20px;font-weight:900;">${escHtml(wp.pctText)}</div><div style="font-size:10.5px;opacity:0.85;">${escHtml(wp.entered)} • ${escHtml(wp.streak)}</div></div>
          <span style="background:#15803D;color:#fff;padding:7px 10px;border-radius:10px;font-weight:900;">⚡</span>
        </div>
        <button type="button" class="btn xs green full" onclick="requestPinHomeWidget('compact')">📌 إضافة المصغّر للشاشة الرئيسية</button>
      </div>

      <div class="v47-widget-card">
        <div style="display:flex;justify-content:space-between;align-items:center;"><b>2) الويدجت المتوسط المتوازن (4×2 Medium)</b><span class="badge muted">مضاف: ${NEON_WIDGET_BREAKDOWN.medium || 0}</span></div>
        <div class="v47-widget-mock w-${wt}">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;"><span>${escHtml(wp.title)}</span><span>${escHtml(wp.streak)}</span></div>
          ${PREFS.widgetShowHijri!==false && wp.hijri ? `<div style="font-size:10px;opacity:0.8;">${escHtml(wp.hijri)}</div>` : ""}
          <div style="font-size:20px;font-weight:900;margin:3px 0;">${escHtml(wp.pctText)} <span style="font-size:11px;font-weight:600;opacity:0.85;">${escHtml(wp.entered)}</span></div>
          ${PREFS.widgetShowPriority!==false ? `<div style="font-size:10.5px;opacity:0.9;">${escHtml(wp.topOffice)}</div>` : ""}
        </div>
        <button type="button" class="btn xs green full" onclick="requestPinHomeWidget('medium')">📌 إضافة المتوسط للشاشة الرئيسية</button>
      </div>

      <div class="v47-widget-card">
        <div style="display:flex;justify-content:space-between;align-items:center;"><b>3) الويدجت التفصيلي الكبير (4×3 Large)</b><span class="badge muted">مضاف: ${NEON_WIDGET_BREAKDOWN.large || 0}</span></div>
        <div class="v47-widget-mock w-${wt}">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;"><span>${escHtml(wp.title)}</span><span>${escHtml(wp.streak)}</span></div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0;text-align:center;">
            <div><div style="font-size:9.5px;opacity:0.75;">العادات</div><b style="font-size:15px;">${escHtml(wp.pctText)}</b></div>
            <div><div style="font-size:9.5px;opacity:0.75;">المهام</div><b style="font-size:15px;">${escHtml(wp.tasksText)}</b></div>
            <div><div style="font-size:9.5px;opacity:0.75;">التركيز</div><b style="font-size:15px;">${escHtml(wp.focusText)}</b></div>
          </div>
          ${PREFS.widgetShowButtons!==false ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;font-size:10px;text-align:center;"><span style="background:#15803D;color:#fff;padding:4px;border-radius:8px;">⚡ 30ث</span><span style="background:#B45309;color:#fff;padding:4px;border-radius:8px;">⏱️ تركيز</span><span style="background:#1D4ED8;color:#fff;padding:4px;border-radius:8px;">🎯 المهام</span></div>` : ""}
        </div>
        <button type="button" class="btn xs green full" onclick="requestPinHomeWidget('large')">📌 إضافة الكبير للشاشة الرئيسية</button>
      </div>

      <div class="v47-widget-card">
        <div style="display:flex;justify-content:space-between;align-items:center;"><b>4) الويدجت الزجاجي الشفاف (4×2 Glass)</b><span class="badge muted">مضاف: ${NEON_WIDGET_BREAKDOWN.glass || 0}</span></div>
        <div class="v47-widget-mock w-glass">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;"><span>${escHtml(wp.title)}</span><span>${escHtml(wp.streak)}</span></div>
          <div style="font-size:19px;font-weight:900;margin-top:3px;">${escHtml(wp.pctText)}</div>
        </div>
        <button type="button" class="btn xs blue full" onclick="requestPinHomeWidget('glass')">📌 إضافة الزجاجي الشفاف للشاشة الرئيسية</button>
      </div>
    </div>`;
  }
  return html;
}

(function init() {
  applyPrefs();
  syncTopbar();
  loadFocusTimerState();
  applyDeepLinkRoute(false);
  updateOfflineIndicator();
  setupAndroidBackButton();
  setupSwipeNavigation();
  setupSheetSwipeDismiss();
  setupNotifActionListener();
  setupWidgetListener();
  refreshNativeAudioAndVibCaps(false);
  refreshWidgetStatus(false);
  checkPendingWidgetRoute();
  ensureNotifChannels().then(() => {
    refreshPendingNotifCount();
    refreshExactAlarmStatus();
    if (PREFS.notifEnabled && getLocalNotifPlugin()) saveAndScheduleNotifications(false);
  });
  recordLocalUsage("tab:" + STATE.tab);
  render();
  refreshActiveLauncherAlias();
  logDiag("INIT", `${APP_VERSION} ${APP_VERSION_NAME} booted cleanly`);
  if (isAnyLockEnabled()) {
    lockAppNow(true);
  } else {
    maybeShowWhatsNew();
  }
})();
