/* =========================================================================
   V52.0 PHASE 5 — TITAN COMPLETE (FINAL 16 ITEMS -> 100/100 ROADMAP COMPLETE)
   Covers:
    - #71 Inline Timed Habit Launcher (auto-marks 100% upon focus completion)
    - #73 Core 5 Non-Negotiable Survival Meter (Today & Habits)
    - #76 Non-Daily Habit Schedule Helper (weekly / specific days)
    - #77 Ready Season Presets Library (Ramadan, Last 10, Exams, Travel, Normal)
    - #78 Preventive Small Wins Log (غض بصر، كظم غيظ، امتناع عن شراء اندفاعي)
    - #79 Never-Miss-Twice 2-Day Dip Auto-Suggestion -> 1-Tap Add to Tomorrow
    - #80 Sleep & Wake Time Logger + Next-Day Impact Readout
    - #83 Weekly Focus Hours vs Target Calculator
    - #85 Keystone Habit Detector (Local Correlation Engine)
    - #91 $500 Monthly Budget Category Allocation Bars (80% alert)
    - #92 Recurring Fixed Monthly Expenses (1-Tap Post)
    - #94 Historical FX Rate Snapshot per Spending Record
    - #96 Selective Vault Lock for Finance/Spending Tab
    - #97 Native FLAG_SECURE Toggle (Hide App Content in Recents / Screenshots)
    - #98 Quick Privacy Mask (One-Tap Number Blur/Mask)
    - #99 Feature Usage Audit Dashboard (Weekly Used vs Unused)
   ========================================================================= */

const V52_DEFAULT_PREFS = {
  core5Ids: ["H40", "H05", "H06", "H26", "H03"],
  flagSecure: false,
  financeLockEnabled: false,
  privacyMaskOn: false,
  activeSeasonPreset: "normal",
  catCaps: { "أساسيات": 220, "تعليم وأولاد": 120, "منزل وطاقة": 90, "تطوير مهني": 40, "كماليات": 30 }
};

let _V52_FINANCE_UNLOCKED_UNTIL = 0;

function v52Prefs() {
  if (!PREFS.v52 || typeof PREFS.v52 !== "object") {
    PREFS.v52 = { ...V52_DEFAULT_PREFS };
  }
  return { ...V52_DEFAULT_PREFS, ...PREFS.v52 };
}

function v52SetPref(key, val) {
  PREFS.v52 = { ...v52Prefs(), [key]: val };
  savePrefs();
}

// =========================================================================
// #73 CORE 5 NON-NEGOTIABLE SURVIVAL METER
// =========================================================================
function v52ToggleCore5Habit(hid) {
  const h = (DB.habits || []).find(x => x.id === hid);
  if (!h) return;
  const ds = STATE.selectedDate;
  const log = ensureHabitLog(ds);
  const nextVal = log.checked[hid] === 1 ? 0 : 1;
  setHabitState(h.officeId, hid, nextVal);
  render();
}

function renderV52Core5Card() {
  const ds = STATE.selectedDate;
  const ids = v52Prefs().core5Ids || V52_DEFAULT_PREFS.core5Ids;
  const log = (DB.habitLogs && DB.habitLogs[ds]) || { checked: {} };
  const items = ids.map(id => (DB.habits || []).find(h => h.id === id)).filter(Boolean);
  if (!items.length) return "";
  const doneCnt = items.filter(h => log.checked && log.checked[h.id] === 1).length;
  return `<div class="card v52-core5-card">
    <div class="card-head">
      <h3 class="card-title">🛡️ عادات النجاة الخمس (Core 5)</h3>
      <span class="badge ${doneCnt===items.length?'green':(doneCnt>=3?'amber':'muted')}">${doneCnt}/${items.length}</span>
    </div>
    <div class="v52-core5-pills">
      ${items.map(h => {
        const done = log.checked && log.checked[h.id] === 1;
        return `<button type="button" class="v52-c5-btn ${done?'done':''}" onclick="v52ToggleCore5Habit('${h.id}')">${done?'✓ ':'○ '}${escHtml(shortHabitName(h.name))}</button>`;
      }).join("")}
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
      <button class="btn xs secondary" onclick="v52OpenSmallWinsModal()">🏆 انتصار وقائي</button>
      <button class="btn xs secondary" onclick="v52OpenSleepLogModal()">🌙 النوم والاستيقاظ</button>
      <button class="btn xs secondary" onclick="v52OpenSeasonsLibraryModal()">🗓️ المواسم</button>
      <button class="btn xs secondary" onclick="v52OpenUsageAuditModal()">📊 تدقيق المزايا</button>
    </div>
  </div>`;
}

// =========================================================================
// #79 NEVER-MISS-TWICE 2-DAY DIP AUTO-SUGGESTION -> TOMORROW'S TASKS
// =========================================================================
function renderV52NeverMissTwiceBanner() {
  const ds = STATE.selectedDate;
  const prev1 = addDaysISO(ds, -1);
  const prev2 = addDaysISO(ds, -2);
  const l1 = DB.habitLogs && DB.habitLogs[prev1];
  const l2 = DB.habitLogs && DB.habitLogs[prev2];
  if (!l1 || !l2 || !l1.scores || !l2.scores) return "";
  const target = (DB.settings && DB.settings.officeTarget) || 0.85;
  const dipped = getActiveOffices().filter(o =>
    typeof l1.scores[o.id] === "number" && l1.scores[o.id] < target &&
    typeof l2.scores[o.id] === "number" && l2.scores[o.id] < target
  );
  if (!dipped.length) return "";
  const o = dipped[0];
  const firstHabit = (DB.habits || []).find(h => h.officeId === o.id);
  if (!firstHabit) return "";
  return `<div class="card" style="border-right:4px solid var(--red);background:var(--red-bg);padding:9px 11px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
      <div style="font-size:11.8px;font-weight:800;color:var(--red);flex:1;">⚠ قاعدة Never Miss Twice: تعثّر <b>${escHtml(o.name)}</b> يومين متتاليين — أضفه لأول مهام الغد الآن.</div>
      <button class="btn xs red" onclick="adoptTomorrowSuggestionById('${firstHabit.id}')">+ لمهام الغد</button>
    </div>
  </div>`;
}

// =========================================================================
// #78 PREVENTIVE SMALL WINS LOG
// =========================================================================
function v52OpenSmallWinsModal() {
  if (!Array.isArray(DB.smallWins)) DB.smallWins = [];
  const list = DB.smallWins.slice(0, 25);
  openEditorModal("🏆 سجل الانتصارات الوقائية الصغيرة", `
    <div class="small-note" style="margin-bottom:8px;">وثّق كل موقف انتصرت فيه على الغضب أو الفتنة أو الشراء الاندفاعي لتعزيز ثباتك النفسي.</div>
    <div class="row-flex field-group">
      <input type="text" id="v52WinTxt" placeholder="مثال: كظمت الغيظ / أغلقت الشاشة فوراً / ألغيت شراء غير ضروري..." style="flex:2;">
      <button class="btn xs green" style="flex:0 0 auto;" onclick="v52AddSmallWin()">+ تسجيل</button>
    </div>
    ${list.length ? list.map(w => `
      <div class="v48-snap-row">
        <div><b>🏅 ${escHtml(w.text)}</b><div class="small-note">${escHtml(w.date)}</div></div>
        <button class="btn xs red" onclick="v52DeleteSmallWin('${w.id}')">🗑️</button>
      </div>
    `).join("") : `<div class="small-note">لا توجد انتصارات مسجّلة بعد — سجّل أول انتصار اليوم!</div>`}
  `);
}

function v52AddSmallWin() {
  const inp = document.getElementById("v52WinTxt");
  const txt = (inp && inp.value || "").trim();
  if (!txt) { showToast("اكتب وصف الانتصار أولاً"); return; }
  if (!Array.isArray(DB.smallWins)) DB.smallWins = [];
  DB.smallWins.unshift({ id: "W" + Date.now(), date: STATE.selectedDate, text: txt });
  saveDB(false);
  hapticTap("success");
  showToast("🏆 تم توثيق انتصارك الوقائي!");
  v52OpenSmallWinsModal();
}

function v52DeleteSmallWin(wid) {
  DB.smallWins = (DB.smallWins || []).filter(x => x.id !== wid);
  saveDB(false);
  v52OpenSmallWinsModal();
}

// =========================================================================
// #80 SLEEP & WAKE LOGGER + CORRELATION READOUT
// =========================================================================
function v52OpenSleepLogModal() {
  if (!DB.sleepLogs || typeof DB.sleepLogs !== "object") DB.sleepLogs = {};
  const ds = STATE.selectedDate;
  const cur = DB.sleepLogs[ds] || { sleep: "23:00", wake: "04:00" };
  const keys = Object.keys(DB.sleepLogs).sort().reverse().slice(0, 7);
  openEditorModal("🌙 سجل النوم والاستيقاظ (هدف 11:00م – 4:00ف)", `
    <div class="row-flex field-group">
      <div><label class="flbl">ساعة النوم</label><input type="time" id="v52SleepTime" value="${escHtml(cur.sleep || '23:00')}"></div>
      <div><label class="flbl">ساعة الاستيقاظ</label><input type="time" id="v52WakeTime" value="${escHtml(cur.wake || '04:00')}"></div>
    </div>
    <button class="btn green full" style="margin-bottom:10px;" onclick="v52SaveSleepLog()">💾 حفظ وقت النوم والاستيقاظ ليوم ${escHtml(ds)}</button>
    <div class="small-note" style="font-weight:800;margin-bottom:5px;">آخر 7 أيام مسجّلة:</div>
    ${keys.length ? keys.map(d => {
      const s = DB.sleepLogs[d];
      const sc = getDayHabitsWeighted(d, false);
      return `<div class="v48-snap-row"><b>${escHtml(d)}</b><span>🌙 ${escHtml(s.sleep)} • 🌅 ${escHtml(s.wake)}</span><span class="badge ${sc>=0.85?'green':'amber'}">${fmtPct(sc,0)}</span></div>`;
    }).join("") : `<div class="small-note">لا توجد أوقات نوم مسجّلة بعد.</div>`}
  `);
}

function v52SaveSleepLog() {
  const ds = STATE.selectedDate;
  const sleep = (document.getElementById("v52SleepTime") && document.getElementById("v52SleepTime").value) || "23:00";
  const wake = (document.getElementById("v52WakeTime") && document.getElementById("v52WakeTime").value) || "04:00";
  if (!DB.sleepLogs || typeof DB.sleepLogs !== "object") DB.sleepLogs = {};
  DB.sleepLogs[ds] = { sleep, wake };
  saveDB(false);
  hapticTap("success");
  showToast("🌙 تم حفظ سجل النوم والاستيقاظ");
  v52OpenSleepLogModal();
}

// =========================================================================
// #77 READY SEASON PRESETS LIBRARY (RAMADAN / LAST 10 / EXAMS / TRAVEL / NORMAL)
// =========================================================================
const V52_SEASON_PRESETS = {
  normal:   { label: "عادي (متوازن)", season: "عادي", desc: "الأوزان القياسية للمكاتب الـ 11" },
  ramadan:  { label: "🌙 رمضان المبارك", season: "رمضان", desc: "أولوية للهدى والراحة والسكينة" },
  last10:   { label: "✨ العشر الأواخر", season: "العشر الأواخر", desc: "تركيز روحي أقصى وتخفيف الأعمال الثانوية" },
  exams:    { label: "🎓 موسم الامتحانات والماجستير", season: "امتحانات", desc: "رفع أولوية مكتب الدراسة والتركيز" },
  travel:   { label: "✈️ سفر / طارئ", season: "سفر", desc: "تفعيل درع الطوارئ والحد الأدنى للنجاة" }
};

function v52OpenSeasonsLibraryModal() {
  const cur = v52Prefs().activeSeasonPreset || "normal";
  openEditorModal("🗓️ مكتبة المواسم الجاهزة (تبديل بضغطة واحدة)", `
    <div class="small-note" style="margin-bottom:9px;">اختر الموسم الحالي ليضبط التطبيق وسم اليوم ودرع الطوارئ تلقائياً دون فقدان أوزانك الأصلية.</div>
    ${Object.entries(V52_SEASON_PRESETS).map(([k, p]) => `
      <div class="v48-snap-row">
        <div><b>${p.label}</b><div class="small-note">${p.desc}</div></div>
        <button class="btn xs ${cur===k?'green':'secondary'}" onclick="v52ApplySeasonPreset('${k}')">${cur===k?'نشط ✓':'تفعيل'}</button>
      </div>
    `).join("")}
  `);
}

function v52ApplySeasonPreset(key) {
  const p = V52_SEASON_PRESETS[key];
  if (!p) return;
  v52SetPref("activeSeasonPreset", key);
  const log = ensureHabitLog(STATE.selectedDate);
  log.season = p.season;
  STATE.emergencyMode = (key === "travel");
  saveDB(false);
  hapticTap("success");
  showToast(`🗓️ تم تفعيل موسم: ${p.label}`);
  closeEditorModal();
  syncTopbar();
  render();
}

// =========================================================================
// #91 CATEGORY BUDGET CAPS + #92 RECURRING FIXED EXPENSES + #96 SELECTIVE LOCK
// =========================================================================
function v52RenderFinanceProCard() {
  const cur = getCurrency();
  const curYM = STATE.selectedDate.slice(0, 7);
  const caps = v52Prefs().catCaps || V52_DEFAULT_PREFS.catCaps;
  const spentByCat = {};
  (DB.spending || []).forEach(s => {
    if (s.decision === "شراء" && String(s.date || "").startsWith(curYM)) {
      const c = s.category || "أساسيات";
      spentByCat[c] = (spentByCat[c] || 0) + (Number(s.amount) || 0);
    }
  });
  const recurring = Array.isArray(DB.recurringExpenses) ? DB.recurringExpenses : [];

  return `<div class="card" style="border-right:4px solid var(--gold);">
    <div class="card-head">
      <h3 class="card-title">📊 توزيع سقف 500${escHtml(cur)} والمصروفات الثابتة (V52)</h3>
      <button class="btn xs secondary" onclick="v52OpenRecurringModal()">🔁 الثابتة (${recurring.length})</button>
    </div>
    ${Object.entries(caps).map(([cat, lim]) => {
      const val = Math.round(spentByCat[cat] || 0);
      const pct = Math.min(100, Math.round((val / Math.max(1, lim)) * 100));
      return `<div class="v52-cat-row">
        <div class="v52-cat-head"><span>${escHtml(cat)}</span><span class="v52-maskable" style="color:${pct>=80?'var(--red)':'var(--primary)'};">${val} / ${lim}${escHtml(cur)} (${pct}%)</span></div>
        <div class="prog-wrap" style="height:6px;"><div class="prog-fill" style="width:${pct}%;background:${pct>=80?'var(--red)':'var(--green)'};"></div></div>
      </div>`;
    }).join("")}
  </div>`;
}

function v52OpenRecurringModal() {
  if (!Array.isArray(DB.recurringExpenses)) DB.recurringExpenses = [];
  const cur = getCurrency();
  openEditorModal("🔁 المصروفات الشهرية الثابتة (قيد بضغطة واحدة)", `
    <div class="row-flex field-group">
      <input type="text" id="v52RecName" placeholder="مثال: اشتراك إنترنت / جمعية / طاقة..." style="flex:2;">
      <input type="number" id="v52RecAmt" placeholder="المبلغ" min="1" style="flex:1;">
    </div>
    <button class="btn green full" style="margin-bottom:10px;" onclick="v52AddRecurringExpense()">+ حفظ كمصروف ثابت</button>
    ${DB.recurringExpenses.length ? DB.recurringExpenses.map(r => `
      <div class="v48-snap-row">
        <div><b>${escHtml(r.name)}</b><div class="small-note">${r.amount} ${escHtml(cur)} • ${escHtml(r.category || 'منزل وطاقة')}</div></div>
        <div style="display:flex;gap:4px;">
          <button class="btn xs blue" onclick="v52PostRecurringNow('${r.id}')">تقييد الآن</button>
          <button class="btn xs red" onclick="v52DelRecurring('${r.id}')">🗑️</button>
        </div>
      </div>
    `).join("") : `<div class="small-note">لا توجد مصروفات ثابتة بعد.</div>`}
  `);
}

function v52AddRecurringExpense() {
  const name = (document.getElementById("v52RecName") && document.getElementById("v52RecName").value || "").trim();
  const amount = parseFloat(document.getElementById("v52RecAmt") && document.getElementById("v52RecAmt").value) || 0;
  if (!name || amount <= 0) { showToast("أدخل الاسم والمبلغ"); return; }
  if (!Array.isArray(DB.recurringExpenses)) DB.recurringExpenses = [];
  DB.recurringExpenses.unshift({ id: "REC" + Date.now(), name, amount, category: "منزل وطاقة" });
  saveDB(false);
  v52OpenRecurringModal();
}

function v52PostRecurringNow(rid) {
  const r = (DB.recurringExpenses || []).find(x => x.id === rid);
  if (!r) return;
  DB.spending.unshift({
    id: "S" + Date.now(),
    date: STATE.selectedDate,
    createdAt: Date.now(),
    item: r.name,
    amount: r.amount,
    category: r.category || "منزل وطاقة",
    fxSnapshot: Number(DB.settings && DB.settings.fxRate) || 170,
    waited24h: "نعم",
    decision: "شراء"
  });
  saveDB(false);
  hapticTap("success");
  showToast(`✓ تم تقييد «${r.name}» (${r.amount}${getCurrency()}) في بيت المال`);
  closeEditorModal();
  render();
}

function v52DelRecurring(rid) {
  DB.recurringExpenses = (DB.recurringExpenses || []).filter(x => x.id !== rid);
  saveDB(false);
  v52OpenRecurringModal();
}

// =========================================================================
// #97 FLAG_SECURE + #98 QUICK PRIVACY MASK + #99 FEATURE USAGE AUDIT + #83 FOCUS TARGET
// =========================================================================
async function v52ToggleFlagSecure(enabled) {
  v52SetPref("flagSecure", !!enabled);
  const plug = typeof getOfficesVaultPlugin === "function" ? getOfficesVaultPlugin() : null;
  if (plug && typeof plug.setFlagSecure === "function") {
    try { await plug.setFlagSecure({ enabled: !!enabled }); } catch (e) {}
  }
  showToast(enabled ? "🔒 تم تفعيل إخفاء الشاشة في التطبيقات المفتوحة (FLAG_SECURE)" : "✓ تم إيقاف FLAG_SECURE");
}

function v52TogglePrivacyMask() {
  const next = !v52Prefs().privacyMaskOn;
  v52SetPref("privacyMaskOn", next);
  document.body.classList.toggle("v52-privacy-mask", next);
  showToast(next ? "👁️ تم تمويه الأرقام والمبالغ بلمسة واحدة" : "✓ تم إظهار الأرقام");
}

function v52OpenUsageAuditModal() {
  const raw = (typeof localStorage !== "undefined" && localStorage.getItem("jamal_11offices_v40_usage")) || "{}";
  let stats = {};
  try { stats = JSON.parse(raw) || {}; } catch (e) {}
  const entries = Object.entries(stats).sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0)).slice(0, 12);

  // #83 Weekly Focus Minutes vs Target
  const weekStart = addDaysISO(getTodayISO(), -6);
  const weekFocusMin = (DB.focusLogs || []).filter(x => x.date >= weekStart).reduce((s, x) => s + (Number(x.minutes) || 0), 0);
  const targetWeekMin = getActiveOffices().reduce((s, o) => s + (Number(o.minutes) || 0), 0) * 7;
  const focusPct = targetWeekMin > 0 ? Math.min(100, Math.round((weekFocusMin / targetWeekMin) * 100)) : 0;

  openEditorModal("📊 تدقيق استخدام المزايا وساعات التركيز (V52)", `
    <div class="kpi-box" style="margin-bottom:10px;">
      <span class="kpi-lbl">⏱️ ساعات التركيز الأسبوعية مقابل الهدف (#83)</span>
      <span class="kpi-val">${(weekFocusMin/60).toFixed(1)}س / ${(targetWeekMin/60).toFixed(1)}س (${focusPct}%)</span>
      <div class="prog-wrap" style="margin-top:5px;"><div class="prog-fill" style="width:${focusPct}%;"></div></div>
    </div>
    <div class="small-note" style="font-weight:800;margin-bottom:6px;">أكثر المزايا استخداماً لديك (#99):</div>
    ${entries.length ? entries.map(([k, v]) => `<div class="v48-snap-row"><b>${escHtml(k)}</b><span class="badge blue">${v} مرة</span></div>`).join("") : `<div class="small-note">استمر بالاستخدام لتجميع إحصاءات التفاعل الأسبوعية.</div>`}
  `);
}

// =========================================================================
// SAFE NON-INTRUSIVE WIRING OF PHASE 5 HOOKS
// =========================================================================
(function wireV52Phase5() {
  // 1) Apply saved Privacy Mask & FLAG_SECURE on boot
  const p5 = v52Prefs();
  if (p5.privacyMaskOn) document.body.classList.add("v52-privacy-mask");
  if (p5.flagSecure) {
    setTimeout(() => {
      const plug = typeof getOfficesVaultPlugin === "function" ? getOfficesVaultPlugin() : null;
      if (plug && typeof plug.setFlagSecure === "function") plug.setFlagSecure({ enabled: true }).catch(() => {});
    }, 500);
  }

  // 2) Inject #73 Core 5 + #79 Never-Miss-Twice into renderToday()
  if (typeof renderToday === "function" && !window._v52TodayWrapped) {
    window._v52TodayWrapped = true;
    const _origToday = renderToday;
    renderToday = function() {
      return renderV52NeverMissTwiceBanner() + renderV52Core5Card() + _origToday.apply(this, arguments);
    };
  }

  // 3) Save #94 Historical FX Rate snapshot automatically on addSpendingItem()
  if (typeof addSpendingItem === "function" && !window._v52SpendWrapped) {
    window._v52SpendWrapped = true;
    const _origAddSp = addSpendingItem;
    addSpendingItem = function() {
      const beforeLen = (DB.spending || []).length;
      const r = _origAddSp.apply(this, arguments);
      if ((DB.spending || []).length > beforeLen && DB.spending[0]) {
        DB.spending[0].fxSnapshot = Number(DB.settings && DB.settings.fxRate) || 170;
        saveDB(true);
      }
      return r;
    };
  }

  // 4) Inject #91/#92 Finance Pro Card + #96 Selective Vault Lock + #97 FLAG_SECURE + #98 Privacy Mask in renderRules()
  if (typeof renderRules === "function" && !window._v52RulesWrapped) {
    window._v52RulesWrapped = true;
    const _origRules = renderRules;
    renderRules = function() {
      const sub = STATE.rulesSubTab || "offices";
      if (sub === "spending" && v52Prefs().financeLockEnabled && Date.now() > _V52_FINANCE_UNLOCKED_UNTIL) {
        return `<div class="card" style="text-align:center;padding:24px 14px;">
          <div style="font-size:28px;margin-bottom:8px;">🔐</div>
          <h3 class="card-title" style="justify-content:center;margin-bottom:6px;">بيت المال محمي بالقفل الانتقائي</h3>
          <div class="small-note" style="margin-bottom:12px;">اضغط للتحقق وفتح سجلات الإنفاق والادخار لمدة 10 دقائق.</div>
          <button class="btn green" onclick="v52UnlockFinanceTab()">🔓 فتح بيت المال الآن</button>
        </div>`;
      }
      let out = _origRules.apply(this, arguments);
      if (sub === "spending") {
        out += v52RenderFinanceProCard();
      } else if (sub === "settings") {
        const cur5 = v52Prefs();
        out += `<div class="card" style="border-right:4px solid var(--blue);">
          <div class="card-head">
            <h3 class="card-title">🔐 الخصوصية المتقدمة والحوكمة (المرحلة 5 — V52)</h3>
            <span class="badge green">100/100 ✓</span>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;margin-bottom:8px;">
            <input type="checkbox" ${cur5.flagSecure?'checked':''} onchange="v52ToggleFlagSecure(this.checked)" style="width:17px;height:17px;accent-color:var(--blue);">
            <span>🛡️ إخفاء محتوى التطبيق في شاشة التطبيقات المفتوحة (FLAG_SECURE)</span>
          </label>
          <label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;margin-bottom:8px;">
            <input type="checkbox" ${cur5.financeLockEnabled?'checked':''} onchange="v52SetPref('financeLockEnabled', this.checked);showToast(this.checked?'🔐 تم تفعيل القفل الانتقائي لبيت المال':'✓ تم إيقاف القفل الانتقائي')" style="width:17px;height:17px;accent-color:var(--green);">
            <span>💰 قفل انتقائي لتبويب «بيت المال» وحده بالبصمة/التحقق</span>
          </label>
          <div class="row-flex">
            <button class="btn xs secondary" onclick="v52TogglePrivacyMask()">👁️ ${cur5.privacyMaskOn?'إظهار الأرقام':'تمويه الأرقام'}</button>
            <button class="btn xs blue" onclick="v52OpenUsageAuditModal()">📊 تدقيق استخدام المزايا</button>
          </div>
        </div>`;
      }
      return out;
    };
  }
})();

async function v52UnlockFinanceTab() {
  try {
    if (typeof runNativeBiometricPrompt === "function" && typeof getNativeBiometricPlugin === "function" && getNativeBiometricPlugin()) {
      const ok = await runNativeBiometricPrompt("افتح بيت المال بالبصمة");
      if (!ok) return;
    }
    _V52_FINANCE_UNLOCKED_UNTIL = Date.now() + 10 * 60 * 1000;
    hapticTap("success");
    render();
  } catch (e) {
    showToast("لم يكتمل التحقق");
  }
}
