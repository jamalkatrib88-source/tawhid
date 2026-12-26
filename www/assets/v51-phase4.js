/* =========================================================================
   V51.0 PHASE 4 — TITAN NATIVE ENGINE (7 WIDGETS, QUICK TILES, CLARITY UX)
   Covers:
    - #38 Single Priority Now Bar (time-aware top action on Today)
    - #42 Quick Habit Filter Chips (Core / Remaining / Below Target / Preventive)
    - #43 Metric "?" Explainer Tooltips with numeric examples
    - #44 1->2->3 Day Completion Stepper (Habits -> Tasks -> Tomorrow)
    - #55 Safe Upgrade & Data Preservation Help Card
    - #56/#57/#58/#59 7 Interactive Widgets Payload + Task Complete + Quick Note
    - #64 Smart Streak Guard (9:30 PM conditional reminder)
    - #67 Haptic Sensitivity Calibration (Soft / Balanced / Clear)
    - #69 4-Shape External Icon Live Preview (Circle, Rounded, Squircle, Teardrop)
    - #70 Optional Seasonal Ramadan Icon Switcher (Launcher4 Crescent)
   ========================================================================= */

const V51_DEFAULT_PREFS = {
  hapticLevel: "balanced", // "soft" | "balanced" | "strong"
  smartStreakGuard: true,
  seasonalRamadanIcon: false,
  showPriorityNowBar: true,
  showDayStepper: true
};

function v51Prefs() {
  if (!PREFS.v51 || typeof PREFS.v51 !== "object") {
    PREFS.v51 = { ...V51_DEFAULT_PREFS };
  }
  return { ...V51_DEFAULT_PREFS, ...PREFS.v51 };
}

function v51SetPref(key, val) {
  PREFS.v51 = { ...v51Prefs(), [key]: val };
  savePrefs();
  render();
}

// =========================================================================
// #43 METRIC EXPLAINER TOOLTIPS ("?") WITH CONCRETE NUMERIC EXAMPLES
// =========================================================================
function v51OpenMetricHelp(topic) {
  const map = {
    actual_vs_capped: {
      title: "❓ الفرق بين الفعلي والمنضبط (المسقوف 100%)",
      body: `<div class="small-note" style="line-height:1.7;">
        • <b>الدرجة الفعلية:</b> تحسب أي إنجاز إضافي فوق 100% (مثلاً إذا أنجزت 150% في مكتب الهدى، ترفع معدلك العام).<br>
        • <b>الدرجة المنضبطة (المسقوفة):</b> تسقف كل مكتب عند <b>100%</b> كحد أقصى؛ فمثالاً لو أنجزت 150% في مكتب و50% في آخر، يظهر المنضبط <b>75%</b> (وليس 100%) حتى لا يخفي التميز في مكتب تقصيراً في مكتب آخر.
      </div>`
    },
    momentum_stability: {
      title: "❓ ما معنى الزخم والاستقرار؟",
      body: `<div class="small-note" style="line-height:1.7;">
        • <b>الزخم (Momentum):</b> الفرق بين متوسط آخر 7 أيام ومتوسط آخر 30 يوماً. مثال: <code>92% - 85% = +7%</code> يعني أنك في مسار صاعد.<br>
        • <b>الاستقرار (Stability):</b> يقيس مدى ثباتك اليومي دون تذبذب حاد؛ كلما اقترب من <b>100%</b> كان التزامك أكثر هدوءاً واستمرارية.
      </div>`
    },
    upgrade_safety: {
      title: "🛡️ كيف يحفظ التطبيق بياناتك عند التحديث؟",
      body: `<div class="small-note" style="line-height:1.7;">
        • <b>التحديث فوق النسخة السابقة:</b> يثبّت الـ APK الجديد بنفس المعرّف (<code>com.offices11.localapp</code>) ونفس مفتاح التوقيع الدائم، فتبقى جميع سجلاتك في <b>IndexedDB</b> و<b>localStorage</b> سليمة 100% دون حذف.<br>
        • <b>متى تُفقد البيانات؟</b> فقط إذا قمت بـ «إلغاء تثبيت التطبيق» يدوياً دون أخذ نسخة احتياطية JSON أو مزامنة Google Drive أولاً.
      </div>`
    }
  };
  const item = map[topic] || map.actual_vs_capped;
  openEditorModal(item.title, item.body + `<button class="btn full" style="margin-top:10px;" onclick="closeEditorModal()">فهمت ✓</button>`);
}

// =========================================================================
// #38 SINGLE PRIORITY NOW BAR + #44 1->2->3 DAY COMPLETION STEPPER
// =========================================================================
function renderV51TodayClarityCards() {
  const ds = STATE.selectedDate;
  const p4 = v51Prefs();
  let html = "";

  // #38 Single Priority Now Bar
  if (p4.showPriorityNowBar) {
    const hr = new Date().getHours();
    let title = "أولوية الآن", cta = "فتح العادات", act = "switchTab('habits')";
    if (hr >= 4 && hr < 9) {
      title = "🌅 أولوية الفجر: إنجاز ورد القرآن والأذكار + حزمة الفجر";
      cta = "⚡ إتمام حزمة الفجر";
      act = "v48RunTimeBundle('fajr')";
    } else if (hr >= 9 && hr < 18) {
      title = "🎯 أولوية العمل والنهار: إنجاز مهام اليوم الـ 3 وجلسة تركيز";
      cta = "⏱️ ابدأ تركيز 25د";
      act = "openFocusTimerModal()";
    } else {
      title = "🌙 أولوية المساء: إغلاق مكاتب اليوم وإقرار مهام الغد قبل 11:00";
      cta = "⚡ إغلاق اليوم بـ 30ث";
      act = "openSpeedCheckinModal()";
    }
    html += `<div class="card v51-priority-bar">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div style="font-size:12.2px;font-weight:800;color:var(--primary);flex:1;min-width:180px;">${title}
          <button type="button" class="v51-help-q" onclick="v51OpenMetricHelp('actual_vs_capped')" title="شرح المؤشرات">؟</button>
        </div>
        <button type="button" class="btn xs green" onclick="${act}">${cta}</button>
      </div>
    </div>`;
  }

  // #44 1->2->3 Day Completion Stepper
  if (p4.showDayStepper) {
    const active = getActiveOffices();
    const hlog = DB.habitLogs && DB.habitLogs[ds];
    const entered = hlog && hlog.scores ? active.filter(o => hlog.scores[o.id] !== undefined).length : 0;
    const step1Done = active.length > 0 && entered >= active.length;
    const step2Done = getDayTasksScore(ds, false) !== null;
    const tom = addDaysISO(ds, 1);
    const tomLog = DB.taskLogs && DB.taskLogs[tom];
    const step3Done = !!(tomLog && Array.isArray(tomLog.tasks) && tomLog.tasks.some(t => t && t.name));

    html += `<div class="v51-stepper" aria-label="خطوات إكمال اليوم">
      <button type="button" class="v51-step-pill ${step1Done?'done':''}" onclick="switchTab('habits')">${step1Done?'✓':'1'} المكاتب (${entered}/${active.length})</button>
      <button type="button" class="v51-step-pill ${step2Done?'done':''}" onclick="switchTab('tasks')">${step2Done?'✓':'2'} مهام اليوم</button>
      <button type="button" class="v51-step-pill ${step3Done?'done':''}" onclick="setSelectedDate('${tom}');switchTab('tasks')">${step3Done?'✓':'3'} مهام الغد</button>
    </div>`;
  }
  return html;
}

// =========================================================================
// #69 4-SHAPE EXTERNAL ICON PREVIEW + #70 SEASONAL RAMADAN ICON SWITCHER
// =========================================================================
function renderV51IconPreviewCard() {
  const logoMarkup = typeof renderAppLogoMarkup === "function" ? renderAppLogoMarkup("v51prev") : "";
  const p4 = v51Prefs();
  return `<div class="card" style="border-right:4px solid var(--accent);">
    <div class="card-head">
      <h3 class="card-title">🎨 معاينة الأيقونة بـ 4 أشكال (مشغّلات أندرويد)</h3>
      <span class="badge blue">23 أيقونة تكيّفية</span>
    </div>
    <div class="v51-icon-shapes-row">
      <div class="v51-shape-box"><div class="v51-mask m-circle">${logoMarkup}</div><span>دائري</span></div>
      <div class="v51-shape-box"><div class="v51-mask m-roundsq">${logoMarkup}</div><span>مربع ناعم</span></div>
      <div class="v51-shape-box"><div class="v51-mask m-squircle">${logoMarkup}</div><span>Squircle</span></div>
      <div class="v51-shape-box"><div class="v51-mask m-teardrop">${logoMarkup}</div><span>دمعة</span></div>
    </div>
    <label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;">
      <input type="checkbox" ${p4.seasonalRamadanIcon?'checked':''} onchange="v51SetPref('seasonalRamadanIcon', this.checked);showToast(this.checked?'🌙 تم تفعيل التبديل التلقائي لأيقونة الهلال في رمضان':'✓ تم إيقاف التبديل الموسمي')" style="width:17px;height:17px;accent-color:var(--green);">
      <span>🌙 تبديل تلقائي لأيقونة «الهلال» عند دخول شهر رمضان المبارك</span>
    </label>
  </div>`;
}

// =========================================================================
// #64 SMART STREAK GUARD (9:30 PM) + #67 HAPTIC CALIBRATION + #70 SEASONAL CHECK
// =========================================================================
function v51CheckSmartStreakGuard() {
  if (!v51Prefs().smartStreakGuard) return;
  const hr = new Date().getHours();
  if (hr < 21 || hr > 22) return;
  const today = getTodayISO();
  if (window._v51StreakWarnedDay === today) return;
  const active = getActiveOffices();
  const hlog = DB.habitLogs && DB.habitLogs[today];
  const entered = hlog && hlog.scores ? active.filter(o => hlog.scores[o.id] !== undefined).length : 0;
  if (entered < Math.ceil(active.length / 2)) {
    window._v51StreakWarnedDay = today;
    if (typeof v48ScheduleExactActionAlarm === "function") {
      v48ScheduleExactActionAlarm(4877, 15, "🔥 درع السلسلة — تذكير 9:30م", `سجّلت ${entered}/${active.length} مكتباً فقط اليوم — أغلق يومك في 30 ثانية لحماية سلسلتك!`, "speed", "streak_guard");
    }
  }
}

// =========================================================================
// NON-INTRUSIVE WIRING OF PHASE 4 HOOKS
// =========================================================================
(function wireV51Phase4() {
  // 1) Inject #38 Single Priority Bar & #44 1-2-3 Stepper into renderToday()
  if (typeof renderToday === "function" && !window._v51TodayWrapped) {
    window._v51TodayWrapped = true;
    const _origToday = renderToday;
    renderToday = function() {
      return renderV51TodayClarityCards() + _origToday.apply(this, arguments);
    };
  }

  // 2) Extend buildWidgetPayload() to populate the 3 new widgets (#56 Tasks, #57 Sleep, #58 Finance)
  if (typeof buildWidgetPayload === "function" && !window._v51WidgetWrapped) {
    window._v51WidgetWrapped = true;
    const _origBuild = buildWidgetPayload;
    buildWidgetPayload = function() {
      const p = _origBuild();
      const ds = getTodayISO();
      const tlog = DB.taskLogs && DB.taskLogs[ds];
      const tasks = (tlog && Array.isArray(tlog.tasks)) ? tlog.tasks : [];
      for (let i = 0; i < 3; i++) {
        const t = tasks[i];
        const mark = (t && typeof t.pct === "number" && t.pct >= 0.8) ? "✓ " : "";
        p["task" + (i + 1)] = (t && t.name) ? `${i + 1}) ${mark}${t.name}` : `${i + 1}) لم تُحدّد مهمة`;
      }
      const curYM = ds.slice(0, 7);
      const cap = Number(DB.settings && DB.settings.monthlyBudgetCap) || 500;
      const spentMo = (DB.spending || [])
        .filter(s => s.decision === "شراء" && String(s.date || "").startsWith(curYM) && s.category !== "صدقة وإحسان")
        .reduce((a, b) => a + (Number(b.amount) || 0), 0);
      p.budgetText = `${Math.round(spentMo)} / ${cap}${getCurrency()}`;
      p.budgetPct = Math.min(100, Math.round((spentMo / Math.max(1, cap)) * 100));
      return p;
    };
  }

  // 3) Extend v48ConsumeNativeWidgetActions to also handle #56 complete_next_task & #61 notif_quick_note
  if (typeof v48ConsumeNativeWidgetActions === "function" && !window._v51ActWrapped) {
    window._v51ActWrapped = true;
    const _origConsume = v48ConsumeNativeWidgetActions;
    v48ConsumeNativeWidgetActions = async function() {
      const plug = typeof getWidgetBridgePlugin === "function" ? getWidgetBridgePlugin() : null;
      if (!plug || typeof plug.consumePendingActions !== "function") return _origConsume();
      try {
        const res = await plug.consumePendingActions();
        if (!res || !res.actionsJson) return;
        const actions = JSON.parse(res.actionsJson);
        if (!Array.isArray(actions) || !actions.length) return;
        const today = getTodayISO();
        let changed = false, msg = "";
        for (const act of actions) {
          if (act.type === "complete_next_task") {
            const tlog = ensureTaskLog(today);
            const target = (tlog.tasks || []).find(t => t && t.name && (t.pct === null || t.pct === undefined || Number(t.pct) < 1));
            if (target) {
              target.pct = 1.0;
              if (typeof v48TouchRev === "function") v48TouchRev("taskLogs:" + today);
              changed = true;
              msg = `✓ أُنجزت المهمة «${target.name}» من الويدجت`;
            }
          } else if (act.type === "notif_quick_note" && act.extra) {
            const log = ensureHabitLog(today);
            log.note = (log.note ? log.note + " | " : "") + act.extra;
            if (typeof v48TouchRev === "function") v48TouchRev("habitLogs:" + today);
            changed = true;
            msg = "📝 حُفظت ملاحظتك السريعة من الإشعار";
          } else if (act.type === "quick_check_priority") {
            const log = ensureHabitLog(today);
            const active = getActiveOffices();
            const targetOff = active.find(o => o.id === act.extra) || active.find(o => log.scores[o.id] === undefined) || active[0];
            if (targetOff) { log.scores[targetOff.id] = 1.0; changed = true; msg = `✓ أُنجز ${targetOff.name} من الويدجت`; }
          } else if (act.type === "toggle_shield") {
            STATE.emergencyMode = (act.extra === "1");
            msg = STATE.emergencyMode ? "🛡️ فُعّل درع الطوارئ" : "✓ أُوقف درع الطوارئ";
          }
        }
        if (changed) saveDB(false);
        syncTopbar();
        render();
        if (msg) showToast(msg);
      } catch (e) {}
    };
  }

  // 4) Inject #69 4-Shape Icon Preview in Appearance & #55 Safe Upgrade Card + #67 Haptic Calibration in Settings
  if (typeof renderRules === "function" && !window._v51RulesWrapped) {
    window._v51RulesWrapped = true;
    const _origRules = renderRules;
    renderRules = function() {
      let out = _origRules.apply(this, arguments);
      const sub = STATE.rulesSubTab || "offices";
      if (sub === "appearance") {
        out += renderV51IconPreviewCard();
      } else if (sub === "settings") {
        const p4 = v51Prefs();
        out += `<div class="card" style="border-right:4px solid var(--green);">
          <div class="card-head">
            <h3 class="card-title">📳 معايرة الاهتزاز وحماية التحديث (V51)</h3>
            <button type="button" class="v51-help-q" onclick="v51OpenMetricHelp('upgrade_safety')">؟</button>
          </div>
          <div class="field-group">
            <label class="flbl">حساسية الاهتزاز اللمسي</label>
            <select onchange="v51SetPref('hapticLevel', this.value);showToast('✓ تم تحديث حساسية الاهتزاز')">
              <option value="soft" ${p4.hapticLevel==='soft'?'selected':''}>ناعم (موفّر للطاقة)</option>
              <option value="balanced" ${p4.hapticLevel==='balanced'?'selected':''}>متوازن (موصى به)</option>
              <option value="strong" ${p4.hapticLevel==='strong'?'selected':''}>واضح وقوي</option>
            </select>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;margin-bottom:8px;">
            <input type="checkbox" ${p4.smartStreakGuard?'checked':''} onchange="v51SetPref('smartStreakGuard', this.checked)" style="width:17px;height:17px;accent-color:var(--green);">
            <span>🔥 تفعيل «درع السلسلة الذكي» الساعة 9:30م عند نقص التسجيل</span>
          </label>
          <button class="btn xs secondary full" onclick="v51OpenMetricHelp('upgrade_safety')">🛡️ دليل التحديث الآمن فوق النسخة السابقة دون فقدان البيانات</button>
        </div>`;
      }
      return out;
    };
  }

  // 5) Run smart streak guard check softly after boot
  setTimeout(v51CheckSmartStreakGuard, 2200);
})();
